// Russian and Ukrainian names of the ports of public/maps/transport.json. Natural Earth names its ports only in English, and most of
// them are towns of its own populated places list or of GeoNames' towns (towns.json), which have both names: a port takes the name
// of the place of the same name within half a degree. A port with no such place (a harbour, a terminal) is spelled out in Cyrillic
// by the language of the country it lies in, that of the nearest populated place (scripts/translit.mjs).

import { transliterate } from "./translit.mjs";

/** A name's letters only, without accents, case or marks: how two spellings of a place are the same. */
const plain = (name) => name.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g, "");
const CYRILLIC = /[Ѐ-ӿ]/;
const LATIN = /[A-Za-z]/;
const NEAR = 0.5;
const COUNTRY_REACH = 3;

/** Is the name one a Russian or Ukrainian map may print: Cyrillic, no Latin letter. */
const spelled = (name) => typeof name === "string" && CYRILLIC.test(name) && !LATIN.test(name);

/**
 * The names of ports, in order: { ru, uk, from } where `from` is "place" (a Natural Earth place), "town" (a town of
 * towns.json) or "spelled". `ports` are { name, x, y }; `places` Natural Earth's populated places { name, names, x, y, ru, uk, country }
 * (`names` the other English spellings); `towns` the rows of towns.json: [name, x, y, population, seat, ru, uk].
 */
export function portNames(ports, places, towns) {
  const cell = (x, y) => `${Math.floor(x)},${Math.floor(y)}`;
  const index = new Map();
  const add = (key, entry) => {
    const list = index.get(key) ?? [];
    list.push(entry);
    index.set(key, list);
  };
  for (const p of places) for (const n of new Set([p.name, ...(p.names ?? [])])) add(plain(n), { ...p, from: "place" });
  for (const [name, x, y, , , ru, uk] of towns) add(plain(name), { x, y, ru, uk, from: "town" });
  const grid = new Map();
  for (const p of places) {
    const key = cell(p.x, p.y);
    grid.set(key, [...(grid.get(key) ?? []), p]);
  }
  const countryAt = (x, y) => {
    let best;
    let gap = COUNTRY_REACH ** 2;
    const reach = Math.ceil(COUNTRY_REACH);
    for (let dx = -reach; dx <= reach; dx += 1) {
      for (let dy = -reach; dy <= reach; dy += 1) {
        for (const p of grid.get(cell(x + dx, y + dy)) ?? []) {
          const d = (p.x - x) ** 2 + (p.y - y) ** 2;
          if (d < gap && p.country) [best, gap] = [p.country, d];
        }
      }
    }
    return best;
  };
  return ports.map(({ name, x, y }) => {
    let found;
    let gap = Infinity;
    for (const candidate of index.get(plain(name)) ?? []) {
      const d = Math.max(Math.abs(candidate.x - x), Math.abs(candidate.y - y));
      // A Natural Earth place is preferred to a town of the same distance (its names are its own, not GeoNames').
      if (d < NEAR && spelled(candidate.ru) && spelled(candidate.uk) && (d < gap || (d === gap && candidate.from === "place"))) [found, gap] = [candidate, d];
    }
    if (found) return { ru: found.ru, uk: found.uk, from: found.from };
    const done = transliterate(name, countryAt(x, y) ?? "");
    if (!done) throw new Error(`port ${name} cannot be spelled in Cyrillic`);
    return { ...done, from: "spelled" };
  });
}
