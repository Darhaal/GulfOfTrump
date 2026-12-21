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
    let c = named[0];
    if (named.length > 1 && at) {
      // The first of the nearest, as a stable sort by the distance put it first.
      let least = (c.x - at[0]) ** 2 + (c.y - at[1]) ** 2;
      for (let i = 1; i < named.length; i++) {
        const d = (named[i].x - at[0]) ** 2 + (named[i].y - at[1]) ** 2;
        if (d < least) {
          c = named[i];
          least = d;
        }
      }
    }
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
 * with d3-geo, 16 November 2026).
 *
 * Run whenever a map opens, so it is kept cheap (speed 2, 23 November 2026):
 * the centres are flat arrays, each country's in a row of its own, and the
 * distance is worked out in the loop, not by a function for each city –
 * the same sums in the same order, so each city goes where it went before.
 */
function placeCities(regions: Record<string, CityRegion>, cities: readonly CitySource[]): void {
  const records = Object.values(regions);
  const n = records.length;
  // Each province's centre and breadth squared (the area of a circle as large, degrees), by its place in `records`.
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  const r2s = new Float64Array(n);
  const all: number[] = [];
  const byCountry = new Map<string, number[]>();
  const byName = new Map<string, Namesake[]>();
  // Only a name some city bears finds a namesake: the provinces' other names are not kept (some 8,500 a map, 3,100 kept).
  const cityNames = new Set<string>();
  for (const c of cities) cityNames.add(c.n);
  const named = (name: string, p: Namesake) => {
    const list = byName.get(name);
    if (list) list.push(p);
    else byName.set(name, [p]);
  };
  for (let i = 0; i < n; i++) {
    const r = records[i];
    if (!r.at) continue;
    xs[i] = r.at[0];
    ys[i] = r.at[1];
    r2s[i] = Math.max(NARROWEST ** 2, (r.area ?? 0) / Math.PI / 111 ** 2);
    all.push(i);
    if (r.adm0) {
      const list = byCountry.get(r.adm0);
      if (list) list.push(i);
      else byCountry.set(r.adm0, [i]);
    }
    // The province by its name, then by its largest city's when that is another.
    if (r.name && cityNames.has(r.name)) named(r.name, { i, adm0: r.adm0, largest: r.city === r.name });
    if (r.city && r.city !== r.name && cityNames.has(r.city)) named(r.city, { i, adm0: r.adm0, largest: true });
  }
  const rows = new Map<string, Centres>();
  for (const [adm0, list] of byCountry) rows.set(adm0, centresOf(list, xs, ys, r2s));
  const everywhere = centresOf(all, xs, ys, r2s);
  const reach = NAMESAKE_REACH ** 2;
  const placed: (City[] | undefined)[] = new Array(n);
  for (const c of cities) {
    const k = Math.cos((c.y * Math.PI) / 180);
    const cx = c.x;
    const cy = c.y;
    // How far the city is from a province's centre, in that province's breadths, squared: ((x - cx) * k) ** 2 + (y - cy) ** 2, over r2.
    let best = -1;
    let least = Infinity;
    // The nearest namesake, where its largest city is this one; then where only its name is.
    const namesakes = byName.get(c.n);
    if (namesakes) {
      for (let pass = 0; pass < 2 && best < 0; pass++) {
        const largest = pass === 0;
        for (const p of namesakes) {
          if (p.largest !== largest || p.adm0 !== c.a) continue;
          const d = (((xs[p.i] - cx) * k) ** 2 + (ys[p.i] - cy) ** 2) / r2s[p.i];
          if (d <= reach && d < least) {
            best = p.i;
            least = d;
          }
        }
      }
    }
    if (best < 0) {
      const row = (c.a && rows.get(c.a)) || everywhere;
      const { x, y, r2, at } = row;
      for (let j = 0; j < at.length; j++) {
        const d = (((x[j] - cx) * k) ** 2 + (y[j] - cy) ** 2) / r2[j];
        if (d < least) {
          best = at[j];
          least = d;
        }
      }
    }
    if (best < 0) continue;
    // People today, as the towns count them (mergePlaces); the fields in the same order as ever.
    const city = { n: c.n } as City;
    if (c.ru) city.ru = c.ru;
    if (c.uk) city.uk = c.uk;
    city.pop = Math.max(c.p20 || 0, c.p90 || 0, c.p50 || 0);
    const list = placed[best];
    if (list) list.push(city);
    else placed[best] = [city];
  }
  for (let i = 0; i < n; i++) {
    const r = records[i];
    const list = placed[i];
    if (list) r.cities = list.length > 1 ? list.sort(biggestFirst) : list;
    else delete r.cities;
  }
}

type City = NonNullable<MapRegion["cities"]>[number];

/** A province by one of its names: its place in the records, its country, and whether the name is its largest city's. */
interface Namesake {
  i: number;
  adm0?: string;
  largest: boolean;
}

/** Provinces' centres in a row: their places in the records, centres and breadths squared. */
interface Centres {
  at: Int32Array;
  x: Float64Array;
  y: Float64Array;
  r2: Float64Array;
}

function centresOf(list: readonly number[], xs: Float64Array, ys: Float64Array, r2s: Float64Array): Centres {
  const row: Centres = { at: Int32Array.from(list), x: new Float64Array(list.length), y: new Float64Array(list.length), r2: new Float64Array(list.length) };
  for (let j = 0; j < list.length; j++) {
    row.x[j] = xs[list[j]];
    row.y[j] = ys[list[j]];
    row.r2[j] = r2s[list[j]];
  }
  return row;
}

/** A province's cities, the biggest first, namesakes of a size by name. */
const biggestFirst = (a: City, b: City) => b.pop - a.pop || a.n.localeCompare(b.n);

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
