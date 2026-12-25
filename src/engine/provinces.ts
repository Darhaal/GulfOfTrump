import { neighbors as topoNeighbors } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import { countryColor } from "./colors";
import { countsFor } from "./holding";
import { peopleIn } from "./population";
import { countryName } from "./names";
import { titleCase } from "./text";
import type { GameState, Locale, MapIndex, MapRegion, RegionState, Scenario } from "./types";
import { nameProvinces } from "./provinceNames";
import { groundProvinces } from "./provinceTerrain";
import { keepNeighbours } from "./mapNeighbours";

export type ProvinceTopology = Topology<{ regions: GeometryCollection<MapRegion> }>;

/**
 * The owner tag of a province at the scenario's start: the finest correction
 * wins — the province itself (on a finer map, the standard province it lies
 * in), then its modern country, then the historical polygon it lies in, then
 * that polygon's owner as the map names it.
 */
export function startingOwner(scenario: Scenario, region: Pick<MapRegion, "id" | "hist" | "owner" | "adm0" | "was">): string {
  return (
    scenario.provinceOwners?.[region.id] ??
    (region.was !== undefined ? scenario.provinceOwners?.[region.was] : undefined) ??
    scenario.modernOwners?.[region.adm0] ??
    scenario.owners[region.hist] ??
    scenario.aliases[region.owner] ??
    region.owner
  );
}

/** The province's name in a locale, falling back to its English name. */
export function provinceName(region: Pick<MapRegion, "name" | "ru" | "uk">, locale: Locale): string {
  if (locale === "ru" && region.ru) return region.ru;
  if (locale === "uk" && region.uk) return region.uk;
  return region.name;
}

/** People per km² on the start date. */
export function populationDensity(region: Pick<MapRegion, "pop" | "area"> | undefined): number {
  if (!region?.pop || !region.area) return 0;
  return (region.pop * 1000) / region.area;
}

export const RAIL_LEVELS = ["none", "sparse", "moderate", "dense"] as const;
export type RailLevel = (typeof RAIL_LEVELS)[number];

/** How well a province is served by railways: km of main line per 1,000 km². */
export function railLevel(region: Pick<MapRegion, "rail" | "area"> | undefined): RailLevel {
  if (!region?.rail || !region.area) return "none";
  const density = (region.rail * 1000) / region.area;
  return density >= 40 ? "dense" : density >= 15 ? "moderate" : "sparse";
}

/** Each country's people now, thousands: its own provinces and those the front has left behind in its hands (engine/occupation.ts). */
export function peopleByOwner(regions: Record<string, RegionState>, index: MapIndex | null | undefined): Map<string, number> {
  const out = new Map<string, number>();
  if (!index) return out;
  for (const id of Object.keys(regions)) {
    const r = regions[id];
    const by = countsFor(r);
    out.set(by, (out.get(by) ?? 0) + peopleIn(r, index.regions[id]));
  }
  return out;
}

/** Great-circle distance in km between two [lon, lat] points. */
export function distanceKm(a: [number, number], b: [number, number]): number {
  const rad = Math.PI / 180;
  const dLat = (b[1] - a[1]) * rad;
  const dLon = (b[0] - a[0]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * How far apart (centre to centre) two provinces may be for an army to cross between them by sea: a strait, not an ocean.
 * A bound [est.], not a sourced figure. Coasts further apart are linked only straight from a port across open sea
 * (`seaRouteKm`), so mid-ocean islands lie off the shore graph's courses (docs/todo.md, the shore graph's open ocean).
 */
export const STRAIT_KM = 400;

/**
 * The provinces of `country` an occupation of "all of it" by `occupier` can
 * reach: it spreads from where the occupier already stands (provinces it
 * holds, fights in or borders) through the country's own land and across
 * straits. Overseas possessions — Greenland for Denmark, the Indies for the
 * Netherlands — stay out. With no foothold at all (a landing), it starts from
 * the country's province nearest to the occupier that a landing can reach
 * (see withinReach), and takes nothing when none can be. Returns null when
 * the map has no province centres to measure with.
 */
export function reachableProvinces(state: Pick<GameState, "regions">, index: MapIndex, country: string, occupier: string): string[] | null {
  const own = Object.keys(state.regions).filter((id) => state.regions[id].owner === country);
  const at = (id: string) => index.regions[id]?.at;
  if (!own.length || own.some((id) => !at(id))) return null;
  const mine = new Set(own);
  const heldBy = (id: string) => state.regions[id]?.controller === occupier;
  let seeds = own.filter((id) => heldBy(id) || state.regions[id].contested === occupier || (index.neighbors[id] ?? []).some(heldBy));
  if (!seeds.length) {
    const bases = Object.keys(state.regions).filter((id) => heldBy(id) && at(id));
    if (!bases.length) return null;
    const side = new Set([occupier]);
    const landings = own.filter((id) => withinReach(state, index, id, side));
    if (!landings.length) return [];
    let best = landings[0];
    let bestKm = Infinity;
    for (const id of landings) {
      for (const base of bases) {
        const km = distanceKm(at(id)!, at(base)!);
        if (km < bestKm) {
          bestKm = km;
          best = id;
        }
      }
    }
    seeds = [best];
  }
  const reached = new Set(seeds);
  const queue = [...seeds];
  while (queue.length) {
    const id = queue.shift()!;
    for (const next of own) {
      if (reached.has(next)) continue;
      const linked = (index.neighbors[id] ?? []).includes(next) || distanceKm(at(id)!, at(next)!) <= STRAIT_KM;
      if (linked && mine.has(next)) {
        reached.add(next);
        queue.push(next);
      }
    }
  }
  return own.filter((id) => reached.has(id));
}

/** How far a landing may cross from a coast its side holds, coast to coast: a sea, not an ocean. */
export const LANDING_KM = 2000;

/** About how far apart two provinces' coasts lie: centre to centre, less the radius of a circle of each one's area. */
function coastGapKm(a: MapRegion, b: MapRegion): number {
  const radius = (p: MapRegion) => Math.sqrt(Math.max(0, p.area) / Math.PI);
  return Math.max(0, distanceKm(a.at!, b.at!) - radius(a) - radius(b));
}

/**
 * Whether troops of a side (a country with its co-belligerents and allies)
 * can get to one province this period: they hold or fight in it or a
 * province next to it; they stand across a strait from it (STRAIT_KM, as for
 * a whole country); or it lies on a coast within LANDING_KM of a coast they
 * hold — Luzon from Taiwan. A province the map gives
 * no centre for is taken as reachable: there is nothing to measure.
 */
export function withinReach(state: Pick<GameState, "regions">, index: MapIndex, id: string, side: ReadonlySet<string>): boolean {
  const stands = (r: string) => {
    const region = state.regions[r];
    return Boolean(region) && (side.has(region.controller) || (region.contested !== undefined && side.has(region.contested)));
  };
  if (stands(id) || (index.neighbors[id] ?? []).some(stands)) return true;
  const target = index.regions[id];
  if (!target?.at) return true;
  for (const base of Object.keys(state.regions)) {
    const from = index.regions[base];
    if (!from?.at || !stands(base)) continue;
    if (distanceKm(target.at, from.at) <= STRAIT_KM) return true;
    if (target.coastal && from.coastal && coastGapKm(target, from) <= LANDING_KM) return true;
  }
  return false;
}

/** "340k", "1.2M", "38M" — thousands of people, short. */
export function formatPopulation(thousands: number): string {
  if (thousands < 1) return "<1k";
  if (thousands < 1000) return `${Math.round(thousands)}k`;
  const millions = thousands / 1000;
  return `${millions < 10 ? Math.round(millions * 10) / 10 : Math.round(millions)}M`;
}

/**
 * A region id in a chronicle entry: a province, or — in a game started before
 * provinces — a whole-country region whose id is usually a country tag.
 */
/**
 * A city of a province by its English name, in the given language: the province's largest city, or another of the
 * map's cities that lies in it (engine/towns.ts nameCities); the English name where the map knows it in no other.
 */
export function cityLabel(id: string, city: string, index: MapIndex | null, locale: Locale): string {
  const province = index?.regions[id];
  if (locale === "en" || !province) return city;
  if (province.city === city) return (locale === "ru" ? province.cityRu : province.cityUk) ?? city;
  const known = province.cities?.find((c) => c.n === city);
  return (locale === "ru" ? known?.ru : known?.uk) ?? city;
}

/** On a finer map, the standard province a part lies in, by name (its `was`, engine/refine.ts): Nebraska for Nebraska's Norfolk; none for a standard province. */
export function withinLabel(id: string, index: MapIndex | null, locale: Locale): string | undefined {
  const was = index?.regions[id]?.was;
  return was && was !== id ? regionLabel(was, index, locale) : undefined;
}

export function regionLabel(id: string, index: MapIndex | null, locale: Locale): string {
  const province = index?.regions[id];
  if (province) return provinceName(province, locale);
  const country = countryName(id);
  return country ? country[locale] : titleCase(id);
}

export { neighboursOf } from "./mapNeighbours";

/** A map's whole index by its record of its provinces – the shores with it: a reader given only the provinces and who borders whom (engine/outcome.ts applyOutcome) measures a strait as the plan measured it. */
const INDEXES = new WeakMap<object, MapIndex>();
export const mapIndexOf = (regions: object): MapIndex | undefined => INDEXES.get(regions);

/** Provinces by id and who borders whom, from the map's shared arcs; and each coastal province's shore, for the straits between them. */
export function buildMapIndex(topology: ProvinceTopology): MapIndex {
  const geometries = topology.objects.regions.geometries;
  // The names Natural Earth lacks in Russian and Ukrainian, on the map's own records, so the drawing reads them too; and
  // the ground where the map's is wrong for the war (engine/provinceTerrain.ts).
  nameProvinces(geometries.map((g) => g.properties as MapRegion));
  groundProvinces(geometries.map((g) => g.properties as MapRegion));
  const ids = geometries.map((g) => (g.properties as MapRegion).id);
  const regions: Record<string, MapRegion> = {};
  geometries.forEach((g) => {
    regions[(g.properties as MapRegion).id] = g.properties as MapRegion;
  });
  const adjacency = topoNeighbors(geometries as never) as number[][];
  const neighbors: Record<string, string[]> = {};
  adjacency.forEach((list, i) => {
    neighbors[ids[i]] = list.map((j) => ids[j]);
  });
  // The shores only when first read (the straits of a war at sea): a date's page never reads them. One object every time,
  // since a reader keys its own counts on it (engine/warMeans.ts).
  let source: ProvinceTopology | null = topology;
  let read: Shores | undefined;
  const shore = () => {
    if (!read && source) {
      read = shores(source);
      source = null;
    }
    return read;
  };
  keepNeighbours(regions, neighbors);
  const index: MapIndex = {
    regions,
    neighbors,
    get coasts() {
      return shore()?.points;
    },
    get sea() {
      return shore()?.sea;
    },
  };
  INDEXES.set(regions, index);
  return index;
}

type Shores = { points: Record<string, [number, number][]>; sea: NonNullable<MapIndex["sea"]> };

/**
 * The points of each province's shore: the vertices of the arcs no other
 * province shares (a border runs along a shared arc, a coast along one of
 * its own). The map is simplified, so a shore is a few dozen points at most;
 * enough to measure a strait to some tens of kilometres. With them, the sea
 * as a fleet sails it (MapIndex.sea): each shore arc as a line, for whether a
 * course crosses land; and the coasts of the sea apart from a lake's – the
 * shore arcs joined end to end into rings, a ring round land a coast of the
 * sea, a ring round water a lake's shore (the Caspian, Como) – with the
 * provinces next to each other along them.
 */
function shores(topology: ProvinceTopology): Shores {
  const arcs = (topology.arcs ?? []) as [number, number][][];
  const t = topology.transform;
  // Only a shore's arcs are decoded, once: a border's are shared and never read here, but for one ring's winding.
  const decoded: ([number, number][] | undefined)[] = new Array(arcs.length);
  const decode = (i: number): [number, number][] => {
    let points = decoded[i];
    if (points) return points;
    const arc = arcs[i];
    if (!t) points = arc.map(([x, y]) => [x, y] as [number, number]);
    else {
      let x = 0;
      let y = 0;
      points = arc.map(([dx, dy]) => {
        x += dx;
        y += dy;
        return [x * t.scale[0] + t.translate[0], y * t.scale[1] + t.translate[1]] as [number, number];
      });
    }
    return (decoded[i] = points);
  };
  const geometries = topology.objects.regions.geometries;
  const polygons = (g: (typeof geometries)[number]): number[][][] => (g.type === "Polygon" ? [g.arcs as number[][]] : g.type === "MultiPolygon" ? (g.arcs as number[][][]) : []);
  const uses = new Uint32Array(arcs.length);
  for (const g of geometries) for (const poly of polygons(g)) for (const ring of poly) for (const a of ring) uses[a < 0 ? ~a : a] += 1;
  // An arc as its ring runs it: reversed where the ring takes it backwards.
  const run = (a: number) => (a < 0 ? [...decode(~a)].reverse() : decode(a));
  const area = (points: [number, number][]) => {
    let sum = 0;
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      sum += x1 * y2 - x2 * y1;
    }
    return sum / 2;
  };
  const points: Record<string, [number, number][]> = {};
  const lines: [number, number][][] = [];
  const runs: { id: string; points: [number, number][] }[] = [];
  // The winding of a ring round land: the largest province's outer ring.
  let landSign = 1;
  let largest = -1;
  for (const g of geometries) {
    const id = (g.properties as MapRegion).id;
    const mine: [number, number][] = [];
    for (const poly of polygons(g))
      for (const ring of poly)
        for (const a of ring) {
          const i = a < 0 ? ~a : a;
          if (uses[i] !== 1) continue;
          const arc = decode(i);
          for (const p of arc) mine.push(p);
          if (arc.length > 1) {
            lines.push(arc);
            runs.push({ id, points: run(a) });
          }
        }
    if (mine.length) points[id] = mine;
    const km2 = (g.properties as MapRegion).area ?? 0;
    const outer = polygons(g)[0]?.[0];
    if (outer && km2 > largest) {
      const a = area(outer.flatMap(run));
      if (a !== 0) {
        largest = km2;
        landSign = Math.sign(a);
      }
    }
  }
  // The shore arcs joined end to end, as the provinces' rings run them: the land always on the same hand.
  const key = (p: [number, number]) => `${p[0]},${p[1]}`;
  const from = new Map<string, number[]>();
  runs.forEach((r, i) => {
    const k = key(r.points[0]);
    (from.get(k) ?? from.set(k, []).get(k)!).push(i);
  });
  const done = new Uint8Array(runs.length);
  const shores: Record<string, [number, number][]> = {};
  const along: Record<string, string[]> = {};
  const link = (a: string, b: string) => {
    if (a === b) return;
    if (!(along[a] ??= []).includes(b)) along[a].push(b);
    if (!(along[b] ??= []).includes(a)) along[b].push(a);
  };
  for (let s = 0; s < runs.length; s++) {
    if (done[s]) continue;
    const loop: number[] = [];
    let i = s;
    while (!done[i]) {
      done[i] = 1;
      loop.push(i);
      const end = runs[i].points[runs[i].points.length - 1];
      const next = (from.get(key(end)) ?? []).find((j) => !done[j] || j === s);
      if (next === undefined || next === s) break;
      i = next;
    }
    const ring = loop.flatMap((j) => runs[j].points);
    const closed = key(runs[loop[loop.length - 1]].points.at(-1)!) === key(runs[s].points[0]);
    // A closed ring round water is a lake's shore; a ring round land, or one the map leaves open, the sea's.
    if (closed && Math.sign(area(ring)) !== landSign) continue;
    for (let k = 0; k < loop.length; k++) {
      const r = runs[loop[k]];
      for (const p of r.points) (shores[r.id] ??= []).push(p);
      if (k + 1 < loop.length || closed) link(r.id, runs[loop[(k + 1) % loop.length]].id);
    }
  }
  return { points, sea: { lines, shores, along } };
}

/** The largest landmass counted as an island, in provinces: Taiwan, Malta, Cyprus, Hainan, Sicily – not Britain or Honshu. */
export const ISLAND_PROVINCES = 10;

/** Each map's landmasses: the provinces joined by land, found once. */
const LANDMASSES = new WeakMap<object, Map<string, string[]>>();

/** The island a province lies on (the provinces joined to it by land), when it has no more than ISLAND_PROVINCES; null on a mainland. */
export function islandOf(index: Pick<MapIndex, "neighbors">, id: string): string[] | null {
  let masses = LANDMASSES.get(index.neighbors);
  if (!masses) LANDMASSES.set(index.neighbors, (masses = new Map()));
  let mass = masses.get(id);
  if (!mass) {
    const seen = new Set([id]);
    const queue = [id];
    while (queue.length && seen.size <= ISLAND_PROVINCES + 1) {
      const x = queue.pop()!;
      for (const y of index.neighbors[x] ?? []) {
        if (seen.has(y)) continue;
        seen.add(y);
        queue.push(y);
      }
    }
    mass = [...seen];
    if (mass.length <= ISLAND_PROVINCES) for (const x of mass) masses.set(x, mass);
    else masses.set(id, mass);
  }
  return mass.length <= ISLAND_PROVINCES ? mass : null;
}

/**
 * About how much sea lies between two provinces, km: the shortest distance
 * between their shores where the map has them, else centre to centre less
 * the radius of a circle of each one's area. 0 for neighbours by land.
 */
export function seaGapKm(index: Pick<MapIndex, "regions" | "coasts" | "neighbors">, a: string, b: string): number {
  if (a === b || (index.neighbors[a] ?? []).includes(b)) return 0;
  const pa = index.regions[a];
  const pb = index.regions[b];
  if (!pa?.at || !pb?.at) return Infinity;
  const sa = index.coasts?.[a];
  const sb = index.coasts?.[b];
  if (!sa?.length || !sb?.length) return coastGapKm(pa, pb);
  // Two shores too far apart for any of their points to come close are measured once, by their centres.
  const centres = distanceKm(pa.at, pb.at);
  const reach = (p: MapRegion) => 2.5 * Math.sqrt(Math.max(1, p.area) / Math.PI);
  if (centres - reach(pa) - reach(pb) > 3000) return coastGapKm(pa, pb);
  let best = Infinity;
  for (const p of sa) for (const q of sb) best = Math.min(best, distanceKm(p, q));
  return best;
}

/** The side of a grid cell of shore lines and ports, degrees. */
const SEA_CELL = 2;
/** How near its ends a course may touch a shore: it leaves one coast and comes to another, km. */
const SEA_END_KM = 3;
type Point = [number, number];
type SeaGrid = {
  /** Shore segments by cell, x1, y1, x2, y2 each. */
  lines: Map<number, number[]>;
  /** Coastal provinces by the cells their shores lie in. */
  ports: Map<number, string[]>;
  /** Each coastal province's courses to the others, found when first sailed from. */
  hops: Map<string, { to: string; km: number }[]>;
  /** Straight crossings' lengths by the shore sailed from, then by the shore sailed to (`straightKm`). */
  straight: Map<string, Map<string, number>>;
};
const SEA_GRIDS = new WeakMap<object, SeaGrid>();
const cellOf = (x: number, y: number) => Math.floor((y + 90) / SEA_CELL) * 1000 + Math.floor((x + 180) / SEA_CELL);
function seaGrid(index: Pick<MapIndex, "regions" | "sea">): SeaGrid | null {
  const known = SEA_GRIDS.get(index.regions);
  if (known) return known;
  const sea = index.sea;
  if (!sea) return null;
  const lines = new Map<number, number[]>();
  for (const line of sea.lines)
    for (let i = 1; i < line.length; i++) {
      const [x1, y1] = line[i - 1];
      const [x2, y2] = line[i];
      if (Math.abs(x2 - x1) > 180) continue;
      for (let cx = Math.floor((Math.min(x1, x2) + 180) / SEA_CELL); cx <= Math.floor((Math.max(x1, x2) + 180) / SEA_CELL); cx++)
        for (let cy = Math.floor((Math.min(y1, y2) + 90) / SEA_CELL); cy <= Math.floor((Math.max(y1, y2) + 90) / SEA_CELL); cy++) {
          const key = cy * 1000 + cx;
          (lines.get(key) ?? lines.set(key, []).get(key)!).push(x1, y1, x2, y2);
        }
    }
  const ports = new Map<number, string[]>();
  for (const [id, points] of Object.entries(sea.shores)) {
    const cells = new Set(points.map(([x, y]) => cellOf(x, y)));
    for (const key of cells) (ports.get(key) ?? ports.set(key, []).get(key)!).push(id);
  }
  const grid = { lines, ports, hops: new Map(), straight: new Map() };
  SEA_GRIDS.set(index.regions, grid);
  return grid;
}

/** Whether a course from one shore point to another keeps to the sea: it crosses no shore on its way. */
function openSea(grid: SeaGrid, p: Point, q: Point): boolean {
  // Across the antimeridian the shorter way round: the course runs on past ±180°, each cell read back in its own longitude.
  let dx = q[0] - p[0];
  if (dx > 180) dx -= 360;
  else if (dx < -180) dx += 360;
  const dy = q[1] - p[1];
  const wrap = (x: number) => ((((x + 180) % 360) + 360) % 360) - 180;
  const km = distanceKm(p, q);
  if (km <= 2 * SEA_END_KM) return true;
  const end = SEA_END_KM / km;
  // The cells along the course, a quarter of a cell at a time.
  const steps = Math.max(1, Math.ceil((4 * Math.max(Math.abs(dx), Math.abs(dy))) / SEA_CELL));
  const seen = new Set<number>();
  for (let s = 0; s <= steps; s++) {
    const x = p[0] + (dx * s) / steps;
    const key = cellOf(wrap(x), p[1] + (dy * s) / steps);
    if (seen.has(key)) continue;
    seen.add(key);
    const segs = grid.lines.get(key);
    if (!segs) continue;
    const shift = x - wrap(x);
    for (let i = 0; i < segs.length; i += 4) {
      const ex = segs[i + 2] - segs[i];
      const ey = segs[i + 3] - segs[i + 1];
      const den = dx * ey - dy * ex;
      if (den === 0) continue;
      const wx = segs[i] + shift - p[0];
      const wy = segs[i + 1] - p[1];
      const t = (wx * ey - wy * ex) / den;
      const u = (wx * dy - wy * dx) / den;
      if (t > end && t < 1 - end && u >= 0 && u <= 1) return false;
    }
  }
  // Crossing no shore, the course lies all at sea or all on land, coast to coast across a peninsula: its middle tells.
  return atSea(grid, wrap(p[0] + dx / 2), p[1] + dy / 2);
}

/**
 * Whether a point lies at sea or on a lake, not on land: a line from it due north crosses the shores an even number of
 * times (each shore a ring round land or round water, the map's cut at the antimeridian closing those it splits).
 */
function atSea(grid: SeaGrid, x: number, y: number): boolean {
  const cx = Math.floor((x + 180) / SEA_CELL);
  let crossings = 0;
  for (let cy = Math.floor((y + 90) / SEA_CELL); cy * SEA_CELL - 90 < 90; cy++) {
    const segs = grid.lines.get(cy * 1000 + cx);
    if (!segs) continue;
    const top = (cy + 1) * SEA_CELL - 90;
    const bottom = cy * SEA_CELL - 90;
    for (let i = 0; i < segs.length; i += 4) {
      const x1 = segs[i];
      const x2 = segs[i + 2];
      // Half-open in longitude, so a line through a vertex counts it once.
      if (!(x1 <= x !== x2 <= x)) continue;
      const yc = segs[i + 1] + ((x - x1) * (segs[i + 3] - segs[i + 1])) / (x2 - x1);
      // Each crossing in the cell it lies in: a segment is filed in every cell it spans.
      if (yc > y && yc >= bottom && yc < top) crossings += 1;
    }
  }
  return crossings % 2 === 0;
}

/** The nearest points of two provinces' shores and the sea between them, km. */
function nearestShores(coasts: Record<string, Point[]>, a: string, b: string): { p: Point; q: Point; km: number } | null {
  const sa = coasts[a];
  const sb = coasts[b];
  if (!sa?.length || !sb?.length) return null;
  // On a flat projection about the two shores (a few multiplications a pair), then measured on the globe.
  const k = Math.cos(((sa[0][1] + sb[0][1]) * Math.PI) / 360);
  let p = sa[0];
  let q = sb[0];
  let flat = Infinity;
  for (const a of sa)
    for (const b of sb) {
      let dx = Math.abs(a[0] - b[0]);
      if (dx > 180) dx = 360 - dx;
      const f = (dx * k) ** 2 + (a[1] - b[1]) ** 2;
      if (f < flat) {
        flat = f;
        p = a;
        q = b;
      }
    }
  return { p, q, km: distanceKm(p, q) };
}

/**
 * How far a fleet sails from the nearest of some coastal provinces to another, km: straight across where open sea lies
 * between their shores, else along the coasts – from Germany's North Sea ports to Corsica round Iberia, not across France,
 * from the Adriatic round the heel of Italy; and from coast to coast where they stand off each other across a strait or a
 * gulf no wider than STRAIT_KM. Infinity where no course reaches it; the gap between the shores (`seaGapKm`) for an
 * index with no shores to sail by. `blocked`: coasts a course may end at but not sail on past – a strait the enemy denies.
 */
export function seaRouteKm(index: Pick<MapIndex, "regions" | "coasts" | "sea" | "neighbors">, from: readonly string[], to: string, blocked?: (id: string) => boolean): number {
  const target = index.regions[to];
  if (!target?.at || !from.length) return Infinity;
  const grid = seaGrid(index);
  const sea = index.sea;
  const radius = (p: MapRegion) => 2.5 * Math.sqrt(Math.max(1, p.area) / Math.PI);
  const ranked = from
    .filter((q) => index.regions[q]?.at)
    .map((q) => ({ q, d: distanceKm(target.at!, index.regions[q].at!) - radius(target) - radius(index.regions[q]) }))
    .sort((x, y) => x.d - y.d);
  if (!grid || !sea) {
    let gap = Infinity;
    for (const { q, d } of ranked) {
      if (d > gap) break;
      gap = Math.min(gap, seaGapKm(index, q, to));
    }
    return gap;
  }
  const shores = sea.shores;
  if (!shores[to]) return Infinity;
  // Straight across, from the nearest shores first.
  let straight = Infinity;
  for (const { q, d } of ranked) {
    if (d > straight) break;
    if (q === to || (index.neighbors[q] ?? []).includes(to)) return 0;
    const km = straightKm(grid, shores, q, to);
    if (km < straight) straight = km;
  }
  if (straight < Infinity) return straight;
  // Along the coasts: from province to province along the sea's shore, and across the narrows, nearest to the target first.
  const centre = (id: string) => index.regions[id]?.at;
  const hopsOf = (id: string) => seaHops(index, grid, id);
  const best = new Map<string, number>();
  const open: { id: string; g: number; f: number }[] = [];
  const goal = target.at;
  const push = (id: string, g: number) => {
    if (g >= (best.get(id) ?? Infinity)) return;
    best.set(id, g);
    const c = centre(id);
    open.push({ id, g, f: g + (c ? distanceKm(c, goal) : 0) });
  };
  // A route starts at its port's shore and ends at the target's: half of each one's breadth off the centres' sum.
  for (const { q } of ranked) if (shores[q]) push(q, -radius(index.regions[q]) / 2.5);
  while (open.length) {
    let k = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[k].f) k = i;
    const { id, g } = open[k];
    open[k] = open[open.length - 1];
    open.pop();
    if (g > (best.get(id) ?? Infinity)) continue;
    if (id === to) return Math.max(0, g - radius(target) / 2.5);
    if (blocked?.(id)) continue;
    for (const h of hopsOf(id)) push(h.to, g + h.km);
  }
  return Infinity;
}

/** The straight crossing between two shore provinces over open sea, km, or Infinity: geometry alone, cached on the grid. */
function straightKm(grid: SeaGrid, shores: NonNullable<MapIndex["sea"]>["shores"], from: string, to: string): number {
  let row = grid.straight.get(from);
  if (!row) grid.straight.set(from, (row = new Map()));
  let km = row.get(to);
  if (km === undefined) {
    const n = nearestShores(shores, from, to);
    km = n && openSea(grid, n.p, n.q) ? n.km : Infinity;
    row.set(to, km);
  }
  return km;
}

/**
 * Whether a course from `from` reaches `to` straight across open sea, or `to` is one of them or beside one – the first
 * thing `seaRouteKm` tries, without its distances. Undefined without a sea grid.
 */
export function seaStraight(index: Pick<MapIndex, "regions" | "sea" | "neighbors">, from: readonly string[], to: string): boolean | undefined {
  const grid = seaGrid(index);
  const shores = index.sea?.shores;
  if (!grid || !shores) return undefined;
  if (!index.regions[to]?.at || !shores[to]) return false;
  for (const q of from) {
    if (!index.regions[q]?.at) continue;
    if (q === to || (index.neighbors[q] ?? []).includes(to) || straightKm(grid, shores, q, to) < Infinity) return true;
  }
  return false;
}

/** A shore province's hops by sea: along its sea's shore, and across the narrows (`seaRouteKm`), cached on the grid. */
function seaHops(index: Pick<MapIndex, "regions" | "sea">, grid: SeaGrid, id: string): { to: string; km: number }[] {
  const sea = index.sea!;
  const shores = sea.shores;
  const centre = (x: string) => index.regions[x]?.at;
  const radius = (p: MapRegion) => 2.5 * Math.sqrt(Math.max(1, p.area) / Math.PI);
  let out = grid.hops.get(id);
  if (out) return out;
  out = [];
  const at = centre(id);
  const own = shores[id];
  if (at && own) {
    for (const n of sea.along[id] ?? []) {
      const c = centre(n);
      if (c) out.push({ to: n, km: distanceKm(at, c) });
    }
    const near = new Set<string>();
    const span = Math.ceil(STRAIT_KM / 111 / SEA_CELL) + 1;
    for (const key of new Set(own.map(([x, y]) => cellOf(x, y))))
      for (let dy = -span; dy <= span; dy++) for (let dx = -span; dx <= span; dx++) for (const p of grid.ports.get(key + dy * 1000 + dx) ?? []) near.add(p);
    near.delete(id);
    for (const n of sea.along[id] ?? []) near.delete(n);
    for (const n of [...near].sort()) {
      const c = centre(n);
      if (!c || distanceKm(at, c) - radius(index.regions[id]) - radius(index.regions[n]) > STRAIT_KM) continue;
      const h = nearestShores(shores, id, n);
      if (h && h.km <= STRAIT_KM && openSea(grid, h.p, h.q)) out.push({ to: n, km: Math.max(h.km, distanceKm(at, c)) });
    }
  }
  grid.hops.set(id, out);
  return out;
}

/**
 * The shore provinces a course by sea reaches from `from` without sailing on past a `blocked` one (it is reached, not
 * passed): `seaRouteKm`'s coastal search run once for every target. Undefined without a sea grid. The straight crossing
 * `seaRouteKm` tries first is the caller's (`seaStraight`).
 */
export function seaReach(index: Pick<MapIndex, "regions" | "sea">, from: readonly string[], blocked?: (id: string) => boolean): Set<string> | undefined {
  const grid = seaGrid(index);
  const shores = index.sea?.shores;
  if (!grid || !shores) return undefined;
  const seen = new Set<string>();
  const stack: string[] = [];
  for (const q of from) if (shores[q] && index.regions[q]?.at && !seen.has(q)) { seen.add(q); stack.push(q); }
  while (stack.length) {
    const id = stack.pop()!;
    if (blocked?.(id)) continue;
    for (const h of seaHops(index, grid, id)) if (!seen.has(h.to)) { seen.add(h.to); stack.push(h.to); }
  }
  return seen;
}

/**
 * A version-1 save had one region per historical country, keyed by the
 * polygon id that every province now records as `hist`. Each province takes
 * the owner and holder its old region had, so a game keeps its borders.
 */
export function migrateToProvinces(state: GameState, scenario: Scenario, mapRegions: MapRegion[]): GameState {
  const old = state.regions as Record<string, RegionState>;
  if ((state as { schema: number }).schema === 2) return state;
  const regions: Record<string, RegionState> = {};
  for (const province of mapRegions) {
    const previous = old[province.hist];
    const owner = previous?.owner ?? startingOwner(scenario, province);
    regions[province.id] = { owner, controller: previous?.controller ?? owner };
  }
  const next: GameState = { ...state, schema: 2, regions };
  // A country that only existed as a map owner keeps its record; one that
  // newly appears through a province correction gets added like at a start.
  for (const { owner } of Object.values(regions)) {
    if (!next.countries[owner]) {
      next.countries = { ...next.countries, [owner]: { tag: owner, name: countryName(owner) ?? titleCase(owner), color: countryColor(owner, next.scenarioId) } };
    }
  }
  return next;
}
