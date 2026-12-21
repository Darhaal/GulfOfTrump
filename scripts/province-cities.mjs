// The cities the province panel names ("Largest city") that neither cities.json nor towns.json holds: Natural Earth gives a province
// the largest place inside it, and a place of 8,000 people (Moengo) or one GeoNames spells another way (Douma, Ar Rutbah) is in neither
// file. They get their Russian and Ukrainian names here, in the order of the other files: Natural Earth's own NAME_RU and NAME_UK, then,
// where those are missing or in the wrong letters, the spelling by the language of the place's country (scripts/translit.mjs).
//
// Natural Earth's names are checked against that spelling (`disagrees`): where the first consonant or most of the consonants differ, Wikidata
// is asked for the item of that English name within 60 km of the place, and its label replaces Natural Earth's when it agrees with the
// spelling and is the same word but for one consonant (Кука – Куча, Насон – Расон): a label that is another word is usually another item
// of the name (Andorra the country for Андорра-ла-Велья, Puebla and Querétaro the states for their cities), not a better name for this
// one. The spelling itself never replaces a name: where it disagrees with a name that Natural Earth and Wikidata both give, the name
// is mostly the place's present one (Natural Earth's Актау for Mangyshlak, Ичжоу for Hami, Гирин for Jilin), which the spelling of the
// Latin name would undo. What is known to be wrong and that no source puts right is in `CORRECTIONS`, each with its source.
//
// A record is a town's, [name, x, y, 0, 0, ru, uk], so the client reads it as it reads towns.json (src/components/map/cities.ts
// townNamed); x and y are the PROVINCE's centre (`at` on the map file), not the city's, so the lookup by name and nearness cannot
// miss a city that stands far from the centre of a large province.

import { geoDistance } from "d3-geo";
import { transliterate, ukrainian } from "./translit.mjs";

/** Farther than about 600 km it is another place of the same name (the same bound as src/components/map/cities.ts). */
const SAME_PLACE = 0.1;

/** A name the Russian or Ukrainian map may print: Cyrillic, and no Latin letter but a Roman numeral. */
const cyrillic = (name) => typeof name === "string" && /[Ѐ-ӿ]/.test(name) && !/[A-Za-z]/.test(name.replace(/\b[IVXLC]+\b/g, ""));
const russian = (name) => cyrillic(name) && !/[іїєґ]/.test(name);
const ukrainianName = (name) => cyrillic(name) && !/[ыэёъ]/.test(name);

/**
 * Names Natural Earth and Wikidata give that are not the language's own, by "English name|ISO country": [Russian, Ukrainian], null
 * where the name stays. Each is a title of the language's Wikipedia or a label of Wikidata's item.
 */
export const CORRECTIONS = {
  // ru.wikipedia.org/wiki/Расон (the special city of North Korea; Wikidata's Russian label of Q221734 says «Насон»), its Ukrainian label is «Расон».
  "Rason|KP": ["Расон", "Расон"],
  // ru.wikipedia.org/wiki/Мунго_(Суринам) is the Russian name and stays; the Ukrainian label of Wikidata's Q24226 is «Мунґо» (g is ґ in a foreign name).
  "Moengo|SR": [null, "Мунґо"],
};

/** The sounds of a Cyrillic word that a transcription may write several ways, made one letter (г х к; the sibilants; labials; dentals). */
const FOLD = { г: "к", х: "к", ц: "с", з: "с", ч: "с", ш: "с", ж: "с", щ: "с", б: "п", в: "п", ф: "п", д: "т" };

/** A word's consonants, by sound, doubled ones one: the part of a transcription the languages agree on. */
function skeleton(word) {
  return word
    .toLowerCase()
    .replace(/[аеёиоуыэюяьъйіїє'’\s-]/g, "")
    .replace(/./g, (c) => FOLD[c] ?? c)
    .replace(/(.)\1+/g, "$1");
}

function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j += 1) d[0][j] = j;
  for (let i = 1; i <= a.length; i += 1)
    for (let j = 1; j <= b.length; j += 1) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** A name and a spelling of the same Latin name that disagree: the first consonant differs, or more than two of five consonants do. */
export function disagrees(name, spelled) {
  const a = skeleton(name);
  const b = skeleton(spelled);
  if (!a && !b) return false;
  return (a[0] ?? "") !== (b[0] ?? "") || distance(a, b) / Math.max(a.length, b.length) > 0.4;
}

/** The record of `list` (towns [name, x, y …] or cities {n, x, y}) of that name nearest the point, if within the bound. */
function nearest(list, name, at, nameOf, pointOf) {
  let best;
  let gap = Infinity;
  for (const item of list) {
    if (nameOf(item) !== name) continue;
    const [x, y] = pointOf(item);
    const d = geoDistance([x, y], at);
    if (d < gap) [best, gap] = [item, d];
  }
  return gap < SAME_PLACE ? best : undefined;
}

/** Wikidata's Russian and Ukrainian labels of the item of an English name within 60 km of a point ({} where there is none). */
async function wikidataAt(name, [x, y], ask) {
  const query = `SELECT ?ru ?uk WHERE { SERVICE wikibase:around { ?item wdt:P625 ?loc . bd:serviceParam wikibase:center "Point(${x} ${y})"^^geo:wktLiteral . bd:serviceParam wikibase:radius "60" . } ?item rdfs:label ${JSON.stringify(name)}@en . OPTIONAL { ?item rdfs:label ?ru FILTER(LANG(?ru) = "ru") } OPTIONAL { ?item rdfs:label ?uk FILTER(LANG(?uk) = "uk") } } LIMIT 10`;
  const answer = await ask(query);
  const clean = (s) => s?.replace(/\s*\([^)]*\)/g, "").split(",")[0].trim();
  const out = {};
  for (const b of answer.results.bindings) {
    const ru = clean(b.ru?.value);
    const uk = clean(b.uk?.value);
    if (russian(ru)) out.ru ??= ru;
    if (ukrainianName(uk)) out.uk ??= uk;
  }
  return out;
}

/**
 * Names for the cities of the maps' provinces that cities.json and towns.json leave in Latin.
 * @param regions  the `properties` of every region of the map files ({ city, at: [x, y] })
 * @param cities   cities.json
 * @param towns    the towns of towns.json
 * @param places   the features of Natural Earth's populated places
 * @param ask      asks Wikidata's query service one query (an answer as SPARQL JSON); without it Natural Earth's names are not checked
 * @returns        { records: towns-shaped records, sorted; changed: what the check and `CORRECTIONS` put right, [city, from, to, why] }
 */
export async function provinceCityNames(regions, cities, towns, places, ask = null) {
  const byName = new Map();
  for (const f of places) byName.set(f.properties.NAME, [...(byName.get(f.properties.NAME) ?? []), f]);
  const out = new Map();
  const changed = [];
  const asked = new Map();
  for (const region of regions) {
    const { city, at } = region;
    if (!city || !Array.isArray(at)) continue;
    const key = `${city}|${at.join(",")}`;
    if (out.has(key)) continue;
    // What the panel finds first: the city of cities.json by that name near the province, then the town.
    const inCities = nearest(cities, city, at, (c) => c.n, (c) => [c.x, c.y]);
    if (inCities && russian(inCities.ru) && ukrainianName(inCities.uk)) continue;
    const inTowns = nearest(towns, city, at, (t) => t[0], (t) => [t[1], t[2]]);
    if (inTowns && russian(inTowns[5]) && ukrainianName(inTowns[6])) continue;
    // The Natural Earth place of that name nearest the province, wherever it stands in it.
    let place;
    let gap = Infinity;
    for (const f of byName.get(city) ?? []) {
      const d = geoDistance(f.geometry.coordinates, at);
      if (d < gap) [place, gap] = [f, d];
    }
    const p = place?.properties ?? {};
    let ru = russian(p.NAME_RU) ? p.NAME_RU : null;
    let uk = ukrainianName(p.NAME_UK) ? p.NAME_UK : null;
    if (ru && !uk) uk = ukrainianName(ukrainian(ru)) ? ukrainian(ru) : null;
    const spelled = transliterate(city, p.ISO_A2 ?? "");
    if (!ru || !uk) {
      if (!spelled) throw new Error(`province city ${city} cannot be spelled in Cyrillic`);
      ru ??= spelled.ru;
      uk ??= ru === spelled.ru ? spelled.uk : ukrainian(ru);
    }
    const put = (language, to, why) => {
      const from = language === "ru" ? ru : uk;
      if (!to || to === from) return;
      changed.push([city, `${language} ${from}`, `${language} ${to}`, why]);
      if (language === "ru") ru = to;
      else uk = to;
    };
    // A name that disagrees with the spelling is asked of Wikidata, by the place; its label is taken where it agrees with the spelling.
    if (ask && spelled && place && (disagrees(ru, spelled.ru) || disagrees(uk, spelled.uk))) {
      const id = `${city}|${place.geometry.coordinates.join(",")}`;
      if (!asked.has(id)) asked.set(id, await wikidataAt(city, place.geometry.coordinates, ask));
      const label = asked.get(id);
      const typo = (a, b) => distance(skeleton(a), skeleton(b)) <= 1;
      if (label.ru && disagrees(ru, spelled.ru) && !disagrees(label.ru, spelled.ru) && typo(label.ru, ru)) put("ru", label.ru, "Wikidata");
      if (label.uk && disagrees(uk, spelled.uk) && !disagrees(label.uk, spelled.uk) && typo(label.uk, uk)) put("uk", label.uk, "Wikidata");
    }
    const fixed = CORRECTIONS[`${city}|${p.ISO_A2}`];
    if (fixed) {
      put("ru", fixed[0], "known");
      put("uk", fixed[1], "known");
    }
    out.set(key, [city, at[0], at[1], 0, 0, ru, uk]);
  }
  const records = [...out.values()].sort((a, b) => a[0].localeCompare(b[0]) || a[1] - b[1] || a[2] - b[2]);
  return { records, changed };
}
