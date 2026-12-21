#!/usr/bin/env node
/**
 * Puts a played game (src/lib/played.ts), played once in English, into
 * Russian and Ukrainian through a local server signed in to ChatGPT, so the
 * three files tell the same game (engine/translateSave.ts). The owner's plan
 * pays for it: the texts go in batches, and what each batch brought back is
 * kept in a cache file, so a stopped run goes on where it stopped.
 *
 *   GOT_PRERENDER=1 npx next dev -p 3031        (no GOT_MOCK_AI)
 *   node scripts/translate-save.mjs 1957-ussr --from <the English save> --dry   what would be asked, nothing asked
 *   node scripts/translate-save.mjs 1957-ussr --from <the English save>         translate, write public/played/1957-ussr.{en,ru,uk}.gotsave
 *
 * Options: --port 3031, --model <slug>, --from <file> (default
 * public/played/<game>.en.gotsave), --cache <file> (default in the system's
 * temporary folder), --batch 6000 (characters of English a request),
 * --allow-missing (write even if some text stayed English).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  if (i < 0) return fallback;
  const [value] = args.splice(i, 2).slice(1);
  return value;
};
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  if (i >= 0) args.splice(i, 1);
  return i >= 0;
};
const port = option("port", "3031");
const model = option("model", undefined);
const limit = Number(option("batch", "6000"));
const dry = flag("dry");
const allowMissing = flag("allow-missing");
const game = args[0];
if (!game || !/^\d{4}-[a-z-]+$/.test(game)) {
  console.error("Usage: node scripts/translate-save.mjs <date-country> [--from file] [--dry]");
  process.exit(1);
}
const from = option("from", path.join("public", "played", `${game}.en.gotsave`));
const cacheFile = option("cache", path.join(os.tmpdir(), `got-translate-${game}.json`));
const url = `http://127.0.0.1:${port}/api/dev/translate-save`;
const save = readFileSync(from, "utf8").trim();

async function post(body) {
  const response = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ save, model, ...body }) });
  if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}: ${await response.text()}`);
  if (!response.headers.get("content-type")?.includes("ndjson")) return response.json();
  let result = null;
  let rest = "";
  const decoder = new TextDecoder();
  for await (const chunk of response.body) {
    rest += decoder.decode(chunk, { stream: true });
    let nl;
    while ((nl = rest.indexOf("\n")) >= 0) {
      const line = rest.slice(0, nl).trim();
      rest = rest.slice(nl + 1);
      if (!line) continue;
      const event = JSON.parse(line);
      if (event.type === "progress") process.stdout.write(".");
      else if (event.type === "done") result = event;
      else if (event.type === "error") throw new Error(`${event.code}: ${event.message}`);
    }
  }
  if (!result) throw new Error("The stream ended without a result.");
  return result;
}

const batchesOf = (texts, size) => {
  const out = [];
  let current = [];
  let chars = 0;
  for (const t of texts) {
    if (current.length && chars + t.length > size) {
      out.push(current);
      current = [];
      chars = 0;
    }
    current.push(t);
    chars += t.length;
  }
  if (current.length) out.push(current);
  return out;
};

const { texts, named, paths, kept } = await post({ action: "texts" });
const chars = texts.reduce((n, t) => n + t.length, 0);
console.log(`${game}: ${texts.length} texts to ask (${chars} characters of English), ${named} named from the game's own data`);
if (dry) {
  console.log("\nTranslated, by where they are:");
  for (const [at, n] of Object.entries(paths).sort()) console.log(`  ${at}  ×${n}`);
  console.log("\nKept as ids by their key (check none is words):");
  for (const [at, t] of Object.entries(kept).sort()) console.log(`  ${at}  ${JSON.stringify(t)}`);
  process.exit(0);
}

const done = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, "utf8")) : {};
const keep = () => writeFileSync(cacheFile, `${JSON.stringify(done, null, 1)}\n`);
// Twice at most: the batches, then what an answer left out, one by one in smaller batches.
for (const size of [limit, Math.max(800, Math.floor(limit / 4))]) {
  const left = texts.filter((t) => !done[t]);
  if (!left.length) break;
  const all = batchesOf(left, size);
  for (const [i, batch] of all.entries()) {
    const started = Date.now();
    process.stdout.write(`batch ${i + 1}/${all.length} (${batch.length} texts) `);
    try {
      const result = await post({ action: "translate", texts: batch });
      Object.assign(done, result.done);
      keep();
      console.log(` ${Object.keys(result.done).length} done, ${result.refused.length} refused, ${result.glossary} names, ${Math.round((Date.now() - started) / 1000)} s`);
    } catch (e) {
      console.log(` failed: ${e.message}`);
    }
  }
}

const built = await post({ action: "build", done });
const missing = Object.entries(built.missing).filter(([, m]) => m.length);
for (const [locale, m] of missing) console.log(`${locale}: ${m.length} texts stayed English, e.g. ${JSON.stringify(m[0]).slice(0, 100)}`);
if (missing.length && !allowMissing) {
  console.error("Nothing written: run again (the cache keeps what is done), or pass --allow-missing.");
  process.exit(1);
}
for (const [locale, sealed] of Object.entries(built.files)) writeFileSync(path.join("public", "played", `${game}.${locale}.gotsave`), `${sealed}\n`);
console.log(`Written public/played/${game}.{en,ru,uk}.gotsave`);
console.log(`For src/lib/played.ts: id "${built.id}", scenarioId "${built.scenario}", player "${built.player}", from "${built.from}", to "${built.to}", turn ${built.turn}`);
