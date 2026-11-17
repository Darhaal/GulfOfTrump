import { neighbors as topoNeighbors } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import { countryColor } from "./colors";
import { countsFor } from "./occupation";
import { peopleIn } from "./population";
import { countryName } from "./names";
import { titleCase } from "./text";
import type { GameState, Locale, MapIndex, MapRegion, RegionState, Scenario } from "./types";
import { nameProvinces } from "./provinceNames";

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

/** How far apart (centre to centre) two provinces may be for an army to cross between them by sea: a strait, not an ocean. */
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

/** Provinces by id and who borders whom, from the map's shared arcs; and each coastal province's shore, for the straits between them. */
export function buildMapIndex(topology: ProvinceTopology): MapIndex {
  const geometries = topology.objects.regions.geometries;
  // The names Natural Earth lacks in Russian and Ukrainian, on the map's own records, so the drawing reads them too.
  nameProvinces(geometries.map((g) => g.properties as MapRegion));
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
  let coasts: Record<string, [number, number][]> | undefined;
  return {
    regions,
    neighbors,
    get coasts() {
      if (!coasts && source) {
        coasts = shores(source);
        source = null;
      }
      return coasts;
    },
  };
}

/**
 * The points of each province's shore: the vertices of the arcs no other
 * province shares (a border runs along a shared arc, a coast along one of
 * its own). The map is simplified, so a shore is a few dozen points at most;
 * enough to measure a strait to some tens of kilometres.
 */
function shores(topology: ProvinceTopology): Record<string, [number, number][]> {
  const arcs = (topology.arcs ?? []) as [number, number][][];
  const t = topology.transform;
  // Only a shore's arcs are decoded, once: a border's are shared and never read here.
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
  const rings = (g: (typeof topology.objects.regions.geometries)[number]): number[][] =>
    g.type === "Polygon" ? (g.arcs as number[][]) : g.type === "MultiPolygon" ? (g.arcs as number[][][]).flat() : [];
  const uses = new Uint32Array(arcs.length);
  for (const g of topology.objects.regions.geometries) for (const ring of rings(g)) for (const a of ring) uses[a < 0 ? ~a : a] += 1;
  const out: Record<string, [number, number][]> = {};
  for (const g of topology.objects.regions.geometries) {
    const points: [number, number][] = [];
    for (const ring of rings(g))
      for (const a of ring) {
        const i = a < 0 ? ~a : a;
        if (uses[i] === 1) for (const p of decode(i)) points.push(p);
      }
    if (points.length) out[(g.properties as MapRegion).id] = points;
  }
  return out;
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
      next.countries = { ...next.countries, [owner]: { tag: owner, name: countryName(owner) ?? titleCase(owner), color: countryColor(owner) } };
    }
  }
  return next;
}
