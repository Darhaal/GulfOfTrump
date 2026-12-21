// A short biography for every person of scripts/portraits/people.json, in Russian, Ukrainian and English: the lead of the
// person's Wikipedia article in that language, found through the person's Wikidata item (its `qid`), cut to one or two
// paragraphs. Where a language has no article the person has none in it: the game master writes the rest in play.
//
//   node scripts/bios/build.mjs                       every person, the three languages
//   node scripts/bios/build.mjs --langs en --limit 40 a trial
//   node scripts/bios/build.mjs --max 480             the most characters of a biography (default 480)
//   node scripts/bios/build.mjs --retidy              the cleaning of ./text.mjs and the ./corrections.json applied again to the built files, with no network
//   node scripts/bios/build.mjs --recut               the leads cut again from the cached answers (after a change to cut() in ./text.mjs), with no network
//                                                      at all: a lead whose answer is not cached stays as it is; --dry lists the changes without writing
//
// Writes public/data/people-bios.<lang>.json, an object by person id: [the text, the article's title]. The article's address is
// https://<lang>.wikipedia.org/wiki/<title> (src/lib/wikiBios.ts builds it), shown under the text. The Ukrainian file also gets the
// hand translations of scripts/bios/translated.uk.json for people with no Ukrainian article: [text, title, "ru" | "en"]; and, for people with no lead
// in any of the three, those of scripts/bios/translated.other.json, made from their article in another language (a third element: its code). The text is Wikipedia's, under
// CC BY-SA 4.0 (public/data/people-bios.LICENSE.md): trimmed to whole sentences, and cleaned in ./text.mjs of what a game card should not
// show – stress marks, bracketed pronunciations (IPA) and their labels, "listen" links – and with – for —, as the game writes its dashes.
//
// Politeness: one request at a time, a pause between them, a generic User-Agent, a back-off on 429 and server errors. Every answer
// is kept in scripts/.cache/bios/ (git-ignored), so a stopped run goes on where it was and a second run asks for nothing.
// Only Wikidata's and Wikipedia's API text is fetched.
//
// A person whose Wikidata item links, on purpose, to a redirect (the badge Q70893996) may have no article of their own: the redirect can
// lead to the page of a post ("Chief of Staff of the Armed Forces (Egypt)"). Such a link is listed after a run, and a lead that
// turned out to be a post's is dropped in ./exclusions.json (the person has no lead in that language; the game master writes the rest).

import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { cut, tidy } from "./text.mjs";
import { wikidataLine } from "./wikidata.mjs";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const PEOPLE = path.join(ROOT, "scripts/portraits/people.json");
const OUT = path.join(ROOT, "public/data");
const CACHE = path.join(ROOT, "scripts/.cache/bios");
const LANGS = ["ru", "uk", "en"];
const USER_AGENT = "bio-fetch/1.0 (a one-time pass over Wikipedia leads for a strategy game's portrait cards)";
const PAUSE_MS = 250;

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const langs = option("langs", LANGS.join(",")).split(",").filter((l) => LANGS.includes(l));
const limit = Number(option("limit", "0")) || Infinity;
const MAX = Number(option("max", "480"));
const RECUT = args.includes("--recut");
const DRY = args.includes("--dry");

mkdirSync(CACHE, { recursive: true });
mkdirSync(OUT, { recursive: true });

// ---- corrections: a fact Wikipedia has wrong in a lead (an impossible year, say), put right once it is checked against another source.
// ./corrections.json is a list of { id, lang, from, to, source }: in that person's lead of that language the text `from` becomes `to`;
// `source` is the page the right value was read on. Applied to the built leads (also by --retidy), never to the hand translations.
const CORRECTIONS = path.join(import.meta.dirname, "corrections.json");
function applyCorrections(bios, lang) {
  let n = 0;
  if (!existsSync(CORRECTIONS)) return n;
  for (const c of JSON.parse(readFileSync(CORRECTIONS, "utf8"))) {
    const entry = c.lang === lang ? bios[c.id] : undefined;
    if (!entry || entry.length > 2 || !entry[0].includes(c.from)) continue;
    bios[c.id] = [entry[0].replace(c.from, c.to), entry[1]];
    n++;
  }
  return n;
}

// ---- exclusions: a lead that is not the person's (the page of a post, say), left out. ./exclusions.json is a list of
// { id, lang, reason, source }: that person has no lead of that language, whatever Wikipedia's link says. Never applied to the
// hand translations.
const EXCLUSIONS = path.join(import.meta.dirname, "exclusions.json");
function applyExclusions(bios, lang) {
  let n = 0;
  if (!existsSync(EXCLUSIONS)) return n;
  for (const c of JSON.parse(readFileSync(EXCLUSIONS, "utf8"))) {
    if (c.lang !== lang || !bios[c.id] || bios[c.id].length > 2) continue;
    delete bios[c.id];
    n++;
  }
  return n;
}

// ---- --retidy: after a change to ./text.mjs, apply it to the leads already built, without asking Wikipedia again. A lead left with
// less than 40 characters (one that was only markup) is dropped; the hand translations are not touched (they are not Wikipedia's markup).
if (args.includes("--retidy")) {
  for (const lang of LANGS) {
    const file = path.join(OUT, `people-bios.${lang}.json`);
    const bios = JSON.parse(readFileSync(file, "utf8"));
    let changed = 0;
    let dropped = 0;
    for (const [id, entry] of Object.entries(bios)) {
      if (entry.length > 2) continue;
      const text = tidy(entry[0]);
      if (text === entry[0]) continue;
      if (text.length < 40) {
        delete bios[id];
        dropped++;
      } else bios[id] = [text, entry[1]];
      changed++;
    }
    const corrected = applyCorrections(bios, lang);
    const excluded = applyExclusions(bios, lang);
    writeFileSync(file, JSON.stringify(bios));
    console.log(`${lang}: ${changed} leads tidied again, ${dropped} dropped, ${corrected} corrected, ${excluded} excluded`);
  }
  process.exit(0);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let requests = 0;

/** One API answer, from the cache or the network (one at a time, politely); with --recut from the cache only, {} where it has none. */
let notCached = 0;
async function api(url) {
  const file = path.join(CACHE, `${createHash("sha1").update(url).digest("hex")}.json`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  if (RECUT) {
    notCached++;
    console.log(`  not cached: ${decodeURIComponent(url).replace(/^https:\/\//, "").slice(0, 150)}`);
    return {};
  }
  for (let attempt = 0; attempt < 8; attempt++) {
    await sleep(PAUSE_MS);
    requests++;
    let response;
    try {
      response = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
    } catch {
      await sleep(2000 * (attempt + 1));
      continue;
    }
    if (response.status === 429 || response.status >= 500) {
      const wait = Number(response.headers.get("retry-after")) || 5 * (attempt + 1);
      console.log(`  ${response.status}, waiting ${wait}s`);
      await sleep(wait * 1000);
      continue;
    }
    if (!response.ok) throw new Error(`${response.status} ${url.slice(0, 120)}`);
    const text = await response.text();
    writeFileSync(file, text);
    return JSON.parse(text);
  }
  throw new Error("gave up on " + url.slice(0, 120));
}

const chunks = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, (i + 1) * n));

// ---- the people and their articles

// The people are batched in the order they were first seen (kept in the cache): a person added to people.json later joins
// the end, so every earlier batch is still a cache hit and a rebuild asks only for the new ones.
const ORDER = path.join(CACHE, "order.json");
const seen = existsSync(ORDER) ? JSON.parse(readFileSync(ORDER, "utf8")) : [];
const rank = new Map(seen.map((id, i) => [id, i]));
const everyone = JSON.parse(readFileSync(PEOPLE, "utf8")).filter((p) => p.qid);
for (const p of everyone) if (!rank.has(p.id)) rank.set(p.id, rank.size);
writeFileSync(ORDER, JSON.stringify([...rank.keys()]));
const people = everyone.sort((a, b) => rank.get(a.id) - rank.get(b.id)).slice(0, limit === Infinity ? undefined : limit);
console.log(`${people.length} people, languages ${langs.join(", ")}`);

/** qid -> { ru: title, uk: title, en: title }, from Wikidata's sitelinks, fifty items to a request. */
const titles = new Map();
const redirectLinks = []; // [qid, lang, title] of the sitelinks to a redirect on purpose
let done = 0;
for (const batch of chunks(people, 50)) {
  const ids = batch.map((p) => p.qid).join("|");
  const sites = langs.map((l) => `${l}wiki`).join("|");
  const data = await api(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids}&props=sitelinks&sitefilter=${sites}&format=json`);
  for (const [qid, entity] of Object.entries(data.entities ?? {})) {
    const links = entity.sitelinks ?? {};
    const own = {};
    for (const l of langs) {
      if (links[`${l}wiki`]?.title) own[l] = links[`${l}wiki`].title;
      if (links[`${l}wiki`]?.badges?.includes("Q70893996")) redirectLinks.push([qid, l, links[`${l}wiki`].title]);
    }
    titles.set(qid, own);
  }
  done += batch.length;
  if (done % 500 < 50) console.log(`  sitelinks ${done}/${people.length}`);
}

// ---- the leads (the text rules are in ./text.mjs)

const result = Object.fromEntries(langs.map((l) => [l, {}]));
// Leads that --recut cut again to nothing (a lead that was only a name and dates): the old one is dropped.
const emptied = Object.fromEntries(langs.map((lang) => [lang, new Set()]));

for (const lang of langs) {
  const wanted = people.map((p) => [p.id, titles.get(p.qid)?.[lang]]).filter(([, t]) => t);
  console.log(`${lang}: ${wanted.length} articles`);
  let n = 0;
  for (const batch of chunks(wanted, 20)) {
    const query = batch.map(([, t]) => encodeURIComponent(t)).join("|");
    const data = await api(`https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&exlimit=20&redirects=1&format=json&formatversion=2&titles=${query}`);
    const q = data.query ?? {};
    const moved = new Map();
    for (const x of q.normalized ?? []) moved.set(x.from, x.to);
    for (const x of q.redirects ?? []) moved.set(x.from, x.to);
    const pages = new Map((q.pages ?? []).map((pg) => [pg.title, pg]));
    for (const [id, title] of batch) {
      let at = title;
      for (let i = 0; i < 4 && moved.has(at); i++) at = moved.get(at);
      const page = pages.get(at);
      const text = page && !page.missing && typeof page.extract === "string" ? cut(page.extract, MAX) : "";
      if (text.length >= 40) result[lang][id] = [text, page.title];
      else if (page && !page.missing && typeof page.extract === "string") emptied[lang].add(id);
    }
    n += batch.length;
    if (n % 400 < 20) console.log(`  ${lang} ${n}/${wanted.length}`);
  }
}

// ---- the hand translations: a person with no Ukrainian article keeps a Ukrainian lead translated from the Russian or English one,
// [text, title, language of that article] (public/data/people-bios.LICENSE.md); a Ukrainian article, once there is one, wins.

const TRANSLATED = path.join(import.meta.dirname, "translated.uk.json");
if (langs.includes("uk") && existsSync(TRANSLATED)) {
  const known = new Set(people.map((p) => p.id));
  let added = 0;
  for (const [id, entry] of Object.entries(JSON.parse(readFileSync(TRANSLATED, "utf8")))) {
    if (known.has(id) && !result.uk[id]) {
      result.uk[id] = entry;
      added++;
    }
  }
  console.log(`uk: ${added} translated leads added`);
}

// ---- a person with no lead in any of the three languages, whose own-language article (Korean, Japanese, French …) is translated by hand
// into all three: scripts/bios/translated.other.json, { id: { from, title, ru, uk, en } } – `from` is the language of the article, `title`
// its title there. Each language's file gets [text, title, from]; a real article lead in that language wins, as for the Ukrainian ones.
const OTHER = path.join(import.meta.dirname, "translated.other.json");
if (existsSync(OTHER)) {
  const known = new Set(people.map((p) => p.id));
  const added = Object.fromEntries(langs.map((l) => [l, 0]));
  for (const [id, entry] of Object.entries(JSON.parse(readFileSync(OTHER, "utf8")))) {
    if (!known.has(id)) continue;
    for (const lang of langs) {
      if (result[lang][id] || typeof entry[lang] !== "string") continue;
      result[lang][id] = [entry[lang], entry.title, entry.from];
      added[lang]++;
    }
  }
  console.log(`translated from another language's article: ${langs.map((l) => `${l} ${added[l]}`).join(", ")}`);
}

// ---- a person with no article in any language: a line of what Wikidata states (scripts/bios/wikidata.json, rendered by ./wikidata.mjs),
// [text, the Wikidata item's id, "wikidata"] – not a lead, shown with a link to the item and CC0, not Wikipedia's licence. A real lead wins.
const WIKIDATA = path.join(import.meta.dirname, "wikidata.json");
if (existsSync(WIKIDATA)) {
  const facts = JSON.parse(readFileSync(WIKIDATA, "utf8"));
  const added = Object.fromEntries(langs.map((l) => [l, 0]));
  for (const person of people) {
    if (!facts.people[person.id]) continue;
    for (const lang of langs) {
      if (result[lang][person.id]) continue;
      result[lang][person.id] = [wikidataLine(facts, person.id, lang, person.name?.[lang] ?? person.name?.en ?? person.id), facts.people[person.id].qid, "wikidata"];
      added[lang]++;
    }
  }
  console.log(`built from Wikidata: ${langs.map((l) => `${l} ${added[l]}`).join(", ")}`);
}

const byQid = new Map(people.map((p) => [p.qid, p.id]));
for (const [qid, lang, title] of redirectLinks) {
  const id = byQid.get(qid);
  console.log(`  redirect sitelink: ${id} ${lang} "${title}" -> "${result[lang]?.[id]?.[1] ?? "no lead"}" (a post's page is dropped in exclusions.json)`);
}

for (const lang of langs) {
  const file = path.join(OUT, `people-bios.${lang}.json`);
  // --recut keeps every lead it could not cut again (no cached answer), and puts the new cut over the rest.
  const built = RECUT && existsSync(file) ? { ...JSON.parse(readFileSync(file, "utf8")), ...result[lang] } : result[lang];
  if (RECUT) for (const id of emptied[lang]) if (!result[lang][id]) delete built[id];
  applyCorrections(built, lang);
  applyExclusions(built, lang);
  const sorted = Object.fromEntries(Object.entries(built).sort(([a], [b]) => (a < b ? -1 : 1)));
  if (RECUT) {
    const before = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
    const changed = Object.keys(sorted).filter((id) => JSON.stringify(sorted[id]) !== JSON.stringify(before[id]));
    console.log(`${lang}: ${changed.length} leads cut again${DRY ? " (dry run, nothing written)" : ""}: ${changed.join(" ")}`);
    if (DRY) continue;
  }
  writeFileSync(file, JSON.stringify(sorted));
  const size = Buffer.byteLength(JSON.stringify(sorted));
  console.log(`${lang}: ${Object.keys(sorted).length} of ${people.length} people, ${(size / 1e6).toFixed(2)} MB -> ${path.relative(ROOT, file)}`);
}
console.log(RECUT ? `${notCached} answers not cached, no request made` : `${requests} requests`);
