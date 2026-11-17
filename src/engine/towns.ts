import { geoBounds, geoContains } from "d3-geo";
import { feature } from "topojson-client";
import type { ProvinceTopology } from "./provinces";
import type { MapRegion } from "./types";

/**
 * Towns inside provinces. A front runs through a contested province along
 * the towns each side holds: the game master names them, the engine keeps
 * the names it knows, the map gives each town the land nearest to it.
 * Big cities come from public/maps/cities.json, the rest from towns.json
 * (GeoNames, 15 000 people and more).
 */

export interface Town {
  /** English name, as the map files have it: the key the game state uses. */
  n: string;
  ru?: string;
  uk?: string;
  /** [longitude, latitude]. */
  at: [number, number];
  /** People today, thousands. */
  pop: number;
}

/** A city of cities.json: the fields the towns need. */
export interface CitySource {
  n: string;
  ru?: string;
  uk?: string;
  x: number;
  y: number;
  p50: number;
  p90: number;
  p20: number;
  /** Its country today, ISO 3166 alpha-3 (as Natural Earth's adm0_a3 mostly is). */
  a?: string;
}

/** What nameCities reads of a province, and writes on it. */
type CityRegion = Partial<Pick<MapRegion, "name" | "adm0" | "area" | "city" | "cityRu" | "cityUk" | "at" | "cities">>;

/**
 * Puts each province's largest city's Russian and Ukrainian names on its
 * record, from the map's cities: the orders the engine reads itself – a
 * strike, a withdrawal, a deportation – name a city in the player's own
 * language, and the map knew it in English alone ("по Варшаве" found
 * nothing: Warsaw is the city of the Masovian Voivodeship). Of namesakes,
 * the one nearest the province's centre. And puts every city of the list on
 * the province it lies in (placeCities). In place; safe to run again.
 */
export function nameCities(regions: Record<string, CityRegion>, cities: readonly CitySource[]): void {
  const byName = new Map<string, Pick<CitySource, "n" | "ru" | "uk" | "x" | "y">[]>();
  for (const c of cities) {
    if (!c.ru && !c.uk) continue;
    const list = byName.get(c.n);
    if (list) list.push(c);
    else byName.set(c.n, [c]);
  }
  for (const r of Object.values(regions)) {
    const named = r.city ? byName.get(r.city) : undefined;
    if (!named?.length) continue;
    const at = r.at;
    const c = named.length === 1 || !at ? named[0] : [...named].sort((a, b) => (a.x - at[0]) ** 2 + (a.y - at[1]) ** 2 - ((b.x - at[0]) ** 2 + (b.y - at[1]) ** 2))[0];
    if (c.ru) r.cityRu = c.ru;
    if (c.uk) r.cityUk = c.uk;
  }
  placeCities(regions, cities);
}

/** A city near a province named after it, or whose largest city it is – within this many of the province's breadths of its centre – lies in it. */
const NAMESAKE_REACH = 3;
/** The narrowest breadth a province is measured by, degrees: a city state's centre is its city. */
const NARROWEST = 0.05;

/**
 * Puts each city of the list on the province it lies in, the biggest first:
 * for the orders that name a city which is not its province's largest. From a
 * review of 16 November 2026: a strike "on Norfolk" fell on the province of
 * Nebraska called Norfolk, after its town of 24,000, and not on the naval
 * port of a million in Virginia, a city of the province of Virginia Beach
 * (engine/whereabouts.ts cityPlacesNamed).
 *
 * The index keeps no outlines, so a city's province is found by the centres:
 * a province of its own country whose largest city it is, or failing that one
 * named after it, when near (Moscow is the city's province, not the oblast
 * around it that bears its name); else the province of its country whose centre is nearest,
 * measured in the province's own breadth (a city at the edge of a large
 * province is nearer its centre than that of a small neighbour). Of the
 * 3,661 cities of cities.json inside a province of each of the four maps,
 * 3,556 or 3,557 are put where the outlines put them, and nearly all the
 * rest in a neighbour of the same country (checked against the outlines
 * with d3-geo, 16 November 2026). Some 20–30 ms over a whole map in Node.
 */
function placeCities(regions: Record<string, CityRegion>, cities: readonly CitySource[]): void {
  interface Centre {
    id: string;
    x: number;
    y: number;
    /** The province's breadth squared, degrees: the area of a circle as large. */
    r2: number;
  }
  const all: Centre[] = [];
  const byCountry = new Map<string, Centre[]>();
  const byName = new Map<string, (Centre & { adm0?: string; largest: boolean })[]>();
  for (const [id, r] of Object.entries(regions)) {
    if (!r.at) continue;
    const c = { id, x: r.at[0], y: r.at[1], r2: Math.max(NARROWEST ** 2, (r.area ?? 0) / Math.PI / 111 ** 2) };
    all.push(c);
    if (r.adm0) (byCountry.get(r.adm0) ?? byCountry.set(r.adm0, []).get(r.adm0)!).push(c);
    for (const name of new Set([r.name, r.city])) if (name) (byName.get(name) ?? byName.set(name, []).get(name)!).push({ ...c, adm0: r.adm0, largest: r.city === name });
  }
  const placed = new Map<string, NonNullable<MapRegion["cities"]>>();
  for (const c of cities) {
    const k = Math.cos((c.y * Math.PI) / 180);
    // How far the city is from a province's centre, in that province's breadths, squared.
    const far = (p: Centre) => (((p.x - c.x) * k) ** 2 + (p.y - c.y) ** 2) / p.r2;
    let best: Centre | undefined;
    let least = Infinity;
    // The nearest namesake, where its largest city is this one; then where only its name is.
    for (const largest of [true, false]) {
      for (const p of byName.get(c.n) ?? []) {
        const d = far(p);
        if (p.largest === largest && p.adm0 === c.a && d <= NAMESAKE_REACH ** 2 && d < least) [best, least] = [p, d];
      }
      if (best) break;
    }
    if (!best) {
      for (const p of (c.a && byCountry.get(c.a)) || all) {
        const d = far(p);
        if (d < least) [best, least] = [p, d];
      }
    }
    if (!best) continue;
    // People today, as the towns count them (mergePlaces).
    const city = { n: c.n, ...(c.ru ? { ru: c.ru } : {}), ...(c.uk ? { uk: c.uk } : {}), pop: Math.max(c.p20 || 0, c.p90 || 0, c.p50 || 0) };
    (placed.get(best.id) ?? placed.set(best.id, []).get(best.id)!).push(city);
  }
  for (const [id, r] of Object.entries(regions)) {
    const list = placed.get(id);
    if (list) r.cities = list.sort((a, b) => b.pop - a.pop || a.n.localeCompare(b.n));
    else delete r.cities;
  }
}

/** A town of towns.json: [name, x, y, people today in thousands, seat, ru?, uk?]. */
export type TownSource = [string, number, number, number, 0 | 1, (string | 0)?, (string | 0)?];

/** A place as the list keeps it, its fields in the same order as ever. */
function place(n: string, ru: string | 0 | undefined, uk: string | 0 | undefined, x: number, y: number, pop: number): Town {
  const t: Town = { n } as Town;
  if (ru) t.ru = ru;
  if (uk) t.uk = uk;
  t.at = [x, y];
  t.pop = pop;
  return t;
}

/** A town within this many degrees of a city, and no bigger, is that city. */
const SAME_PLACE = 0.08;
/** A tenth-of-a-degree cell as one number: longitude and latitude in tenths, offset to stay positive. */
const cellKey = (ix: number, iy: number) => (ix + 2000) * 4096 + (iy + 1000);

/**
 * Cities and towns as one list, a town that is also a city counted once.
 * Run whenever a map opens, over some 25,000 towns: the cells are numbers
 * and nothing is built for a town but the town itself (four times faster
 * than with string keys and arrays for each town's neighbours; the list is
 * the same, place for place).
 */
export function mergePlaces(cities: CitySource[], towns: TownSource[]): Town[] {
  const out: Town[] = new Array(cities.length);
  // Cities by tenth-of-a-degree cells, to find a town that is one of them.
  const grid = new Map<number, Town[]>();
  for (let i = 0; i < cities.length; i++) {
    const c = cities[i];
    const t = place(c.n, c.ru, c.uk, c.x, c.y, Math.max(c.p20, c.p90, c.p50));
    out[i] = t;
    const k = cellKey(Math.round(c.x * 10), Math.round(c.y * 10));
    const list = grid.get(k);
    if (list) list.push(t);
    else grid.set(k, [t]);
  }
  for (const [n, x, y, pop, , ru, uk] of towns) {
    let same = false;
    // The cells around the town, rounded as they always were, so that the same towns are kept.
    for (let dx = -1; dx <= 1 && !same; dx++) {
      const ix = Math.round((x + dx / 10) * 10);
      for (let dy = -1; dy <= 1 && !same; dy++) {
        const list = grid.get(cellKey(ix, Math.round((y + dy / 10) * 10)));
        if (!list) continue;
        for (const c of list) {
          if (Math.abs(c.at[0] - x) < SAME_PLACE && Math.abs(c.at[1] - y) < SAME_PLACE && (c.n === n || c.pop >= pop)) {
            same = true;
            break;
          }
        }
      }
    }
    if (!same) out.push(place(n, ru, uk, x, y, pop));
  }
  return out;
}

/**
 * Each province's towns, biggest first. A town belongs to the province whose
 * outline contains it. Only the provinces asked for are worked out (the ones
 * a front runs through), each once.
 */
export function townIndex(topology: ProvinceTopology, places: Town[]): (province: string) => Town[] {
  const features = (feature(topology as never, topology.objects.regions as never) as unknown as { features: { properties: { id: string } }[] }).features;
  const byId = new Map(features.map((f) => [f.properties.id, f]));
  const cache = new Map<string, Town[]>();
  return (province) => {
    const known = cache.get(province);
    if (known) return known;
    const f = byId.get(province);
    if (!f) return [];
    const [[w, s], [e, n]] = geoBounds(f as never);
    // A province across the antimeridian wraps round.
    const across = w > e;
    const list = places
      .filter(({ at: [x, y] }) => y >= s && y <= n && (across ? x >= w || x <= e : x >= w && x <= e) && geoContains(f as never, [x, y]))
      .sort((a, b) => b.pop - a.pop);
    cache.set(province, list);
    return list;
  };
}

/** A town of the province by any of its names, as its English name. */
export function matchTown(towns: Town[], name: string): string | undefined {
  const key = name.trim().toLowerCase().replace(/[’']/g, "");
  const norm = (s?: string) => s?.toLowerCase().replace(/[’']/g, "");
  return towns.find((t) => norm(t.n) === key || norm(t.ru) === key || norm(t.uk) === key)?.n;
}

/** What a town weighs on the front: a city stands for more land than a town, though not in proportion to its people. */
const weight = (t: Town) => Math.sqrt(Math.max(1, t.pop));

/** The weight of the towns named among a province's towns, %. */
export function townShare(towns: Town[], taken: string[]): number {
  const total = towns.reduce((s, t) => s + weight(t), 0);
  if (!total) return 0;
  const held = towns.filter((t) => taken.includes(t.n)).reduce((s, t) => s + weight(t), 0);
  return Math.round((held / total) * 100);
}

/**
 * The towns the attacker holds after its towns' weight moved to `share` %
 * without the game master naming them: it keeps what it held and takes the
 * towns nearest those next (nearest its own side when it holds none), or
 * gives up its farthest-forward towns first.
 */
export function adjustTaken(towns: Town[], taken: string[], share: number, centre: [number, number], toward: [number, number]): string[] {
  if (!towns.length) return [];
  const dir = [toward[0] - centre[0], toward[1] - centre[1]];
  const len = Math.hypot(dir[0], dir[1]) || 1;
  // Nearest the attacker's side first.
  const order = [...towns].sort((a, b) => ((b.at[0] - a.at[0]) * dir[0]) / len + ((b.at[1] - a.at[1]) * dir[1]) / len);
  let held = order.filter((t) => taken.includes(t.n)).map((t) => t.n);
  // An advance goes on from the towns it holds: the nearest of them falls next.
  const from = towns.filter((t) => taken.includes(t.n));
  const gap = (t: Town) => (from.length ? Math.min(...from.map((h) => Math.hypot(h.at[0] - t.at[0], h.at[1] - t.at[1]))) : 0);
  const advance = from.length ? [...towns].sort((a, b) => gap(a) - gap(b)) : order;
  const target = Math.max(0, Math.min(100, share));
  if (townShare(towns, held) < target) {
    for (const t of advance) {
      if (townShare(towns, held) >= target) break;
      // Taking a town that overshoots by more than it closes is left for later.
      if (held.includes(t.n)) continue;
      const after = townShare(towns, [...held, t.n]);
      if (after - target > target - townShare(towns, held)) continue;
      held = [...held, t.n];
    }
  } else {
    for (const t of [...order].reverse()) {
      if (townShare(towns, held) <= target) break;
      if (!held.includes(t.n)) continue;
      const after = townShare(towns, held.filter((n) => n !== t.n));
      if (target - after > townShare(towns, held) - target) continue;
      held = held.filter((n) => n !== t.n);
    }
  }
  return held;
}

/**
 * Moves a value on one scale (a province's land, %) by a change on another
 * (its town folk, %), in proportion to what is left to gain or to lose:
 * taking half of what the holder still had takes about half of its land.
 */
export function carry(before: number, after: number, base: number): number {
  const v = after >= before ? base + (100 - base) * (before >= 100 ? 0 : (after - before) / (100 - before)) : before <= 0 ? base : (base * after) / before;
  return Math.max(0, Math.min(100, v));
}
