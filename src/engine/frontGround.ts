import { colonyLand } from "./colonialLand";
import { liveGarrisons } from "./garrisons";
import { peopleIn } from "./population";
import { distanceKm, islandOf, seaGapKm, seaReach, seaRouteKm, seaStraight, STRAIT_KM } from "./provinces";
import { alliesOf } from "./relations";
import type { GameState, MapIndex, MapRegion } from "./types";

/**
 * The ground the fronts' means stand on (engine/warMeans.ts frontMeans): each country's home, the land a side marches
 * through, the ports its ships sail from and the lanes they take past the straits an enemy denies, the airfields it holds.
 * It rests on who holds the land and who fights whom, not on the armies' numbers, so a turn that reads its fronts twice –
 * for the advance with the call-up under way and for the losses without it – reads its ground once.
 */

type GroundIndex = Pick<MapIndex, "neighbors"> & Partial<Pick<MapIndex, "regions" | "coasts">>;
type GroundState = Pick<GameState, "regions" | "wars"> & Partial<Pick<GameState, "date" | "alliances" | "garrisons" | "colonies">>;
/** A country's home: its provinces, where they lie, those outside its colonies, and where its people live among them. */
type Home = { ids: string[]; at: [number, number][]; metro: [number, number][]; centre: [number, number] | null };

/**
 * A strait an army crosses as it would a river, on improvised craft: as wide as the crossings that were made, in map
 * kilometres, shore to shore – the map's coasts are coarser than the narrows, so a narrow strait reads some kilometres to
 * some tens wider than it is (by real narrows instead: docs/todo.md). On the map Messina is 5.8 km (3.1 km at its narrowest; Operation Baytown, 3 September
 * 1943, en.wikipedia.org/wiki/Strait_of_Messina), Kerch 13.3 km (3.1–4.5 km at the narrows; the Kerch–Eltigen landings of
 * November 1943, en.wikipedia.org/wiki/Kerch_Strait), the Qiongzhou Strait 24.3 km (about 11 nautical miles at its
 * narrowest), crossed by the PLA on some 2,000 junks in March–April 1950 (en.wikipedia.org/wiki/Battle_of_Hainan_Island;
 * all read 12 December 2026), and the Kanmon Strait between Honshu and Kyushu, under a kilometre, 25.5 km. The Strait of
 * Dover, 33.0 km on the map, is not one: Sea Lion's barges for it were judged unworkable, and it is crossed only by
 * lift. The bound lies between the two, past the map's widest narrows and short of Dover.
 */
export const STRAIT_LINK_KM = 30;

/** The straits of each map, found once: the provinces across a strait from each (STRAIT_LINK_KM, shore to shore); and its coastal provinces by cells. */
const STRAITS = new WeakMap<object, Map<string, string[]>>();
const GRIDS = new WeakMap<object, Map<string, string[]>>();

/** The provinces an army crosses to from a province as if by land: across a narrow strait, shore to shore; without the shores, centre to centre within STRAIT_KM. */
export function straitsOf(index: Pick<MapIndex, "neighbors"> & Partial<Pick<MapIndex, "regions" | "coasts">>, id: string): string[] {
  const map = index.regions;
  const p = map?.[id];
  if (!map || !p?.at || !p.coastal) return [];
  const key = (index.coasts ?? index.neighbors) as object;
  let known = STRAITS.get(key);
  if (!known) STRAITS.set(key, (known = new Map()));
  const had = known.get(id);
  if (had) return had;
  // Coastal provinces by cells of four degrees, built once per map.
  let grid = GRIDS.get(map);
  if (!grid) {
    grid = new Map();
    for (const [q, r] of Object.entries(map)) {
      if (!r.at || !r.coastal) continue;
      const k = `${Math.floor(r.at[0] / 4)},${Math.floor(r.at[1] / 4)}`;
      (grid.get(k) ?? grid.set(k, []).get(k)!).push(q);
    }
    GRIDS.set(map, grid);
  }
  const out: string[] = [];
  const radius = (r: MapRegion) => Math.sqrt(Math.max(1, r.area) / Math.PI);
  const cx = Math.floor(p.at[0] / 4);
  const cy = Math.floor(p.at[1] / 4);
  const near: string[] = [];
  for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) near.push(...(grid.get(`${cx + dx},${cy + dy}`) ?? []));
  for (const q of near) {
    const r = map[q];
    if (q === id || !r.at || !r.coastal) continue;
    const centres = distanceKm(p.at, r.at);
    if (!index.coasts) {
      if (centres <= STRAIT_KM) out.push(q);
      continue;
    }
    // Shores that cannot come within the strait's width are not measured point by point.
    if (centres - 2.5 * (radius(p) + radius(r)) > STRAIT_LINK_KM) continue;
    if (!(index.neighbors[id] ?? []).includes(q) && seaGapKm(index as MapIndex, id, q) <= STRAIT_LINK_KM) out.push(q);
  }
  known.set(id, out);
  return out;
}

/** How many provinces into the enemy's land an army fighting its way forward from its own still counts as linked by land. Unsourced – see docs/todo.md, transport reach. */
const LINK_HOPS = 3;

const CENTRES = new WeakMap<object, { bands: Map<number, [string, [number, number]][]>; near: Map<string, string[]> }>();
/** The provinces whose centres lie within `km` of a province's: geometry alone, kept for the map. */
function nearCentres(map: Record<string, MapRegion>, id: string, km: number): string[] {
  let of = CENTRES.get(map);
  if (!of) {
    of = { bands: new Map(), near: new Map() };
    for (const [x, p] of Object.entries(map)) {
      if (!p.at) continue;
      const lat = Math.floor(p.at[1]);
      const row = of.bands.get(lat);
      if (row) row.push([x, p.at]);
      else of.bands.set(lat, [[x, p.at]]);
    }
    CENTRES.set(map, of);
  }
  const key = `${id}|${km}`;
  let out = of.near.get(key);
  if (out) return out;
  out = [];
  const at = map[id]?.at;
  const dLat = km / 111;
  if (at)
    for (let lat = Math.floor(at[1] - dLat); lat <= Math.floor(at[1] + dLat); lat++)
      for (const [x, f] of of.bands.get(lat) ?? []) if (Math.abs(f[1] - at[1]) <= dLat && distanceKm(f, at) <= km) out.push(x);
  of.near.set(key, out);
  return out;
}

/** A row of a reading kept by two keys, begun when first asked for. */
const rowOf = <V,>(m: Map<string, Map<string, V>>, key: string): Map<string, V> => {
  let row = m.get(key);
  if (!row) m.set(key, (row = new Map()));
  return row;
};

const GROUNDS = new WeakMap<object, WeakMap<object, { stands: string; ground: Ground }[]>>();
export type Ground = ReturnType<typeof makeGround>;
/**
 * A state's ground, kept for as long as its land is: made again once anything it rests on has changed – who owns, holds and
 * contests each province and its people, the wars' sides, the alliances, the garrisons, the colonies, the day, the air
 * forces' weight (`airs`, by country) or their fighters' `radius`, km. Compared by what they say, not by the objects.
 */
export function groundOf(state: GroundState, index: GroundIndex, airs: ReadonlyMap<string, number>, radius: number): Ground {
  const land: string[] = [];
  for (const id in state.regions) {
    const r = state.regions[id];
    land.push(`${r.owner},${r.controller},${r.contested ?? ""},${r.pop ?? ""}`);
  }
  const wars = state.wars.map((w) => [w.attackers, w.defenders, Boolean(w.truce)]);
  const stands = JSON.stringify([state.date, radius, [...airs], wars, state.alliances, state.garrisons, state.colonies, land.join(";")]);
  let byLand = GROUNDS.get(index);
  if (!byLand) GROUNDS.set(index, (byLand = new WeakMap()));
  let known = byLand.get(state.regions);
  if (!known) byLand.set(state.regions, (known = []));
  let had = known.find((k) => k.stands === stands);
  if (!had) {
    // Its own copy of all but the land, which the comparison above vouches for: it reads them later, for the next asker too.
    const { date, regions, wars: fought, alliances, garrisons, colonies } = state;
    had = { stands, ground: makeGround({ date, regions, ...structuredClone({ wars: fought, alliances, garrisons, colonies }) }, index, airs, radius) };
    // The two last: a turn asks for no more at once.
    known.splice(0, known.length - 1);
    known.push(had);
  }
  return had.ground;
}

function makeGround(state: GroundState, index: GroundIndex, airs: ReadonlyMap<string, number>, radius: number) {
  const map = index.regions ?? null;
  const airTag = (tag: string) => airs.get(tag) ?? 0;
  // The provinces in the state's order and who holds each, side by side, for the readings that walk over them all.
  const ids = Object.keys(state.regions);
  const holders = ids.map((id) => state.regions[id].controller);
  // A side in the keys of every reading kept below: a short name for its members joined, since a coalition's thirty members
  // in full made each key hundreds of letters long. By the list itself first (a side's list is read many times over),
  // checked by its length.
  const names = new Map<string, string>();
  const nameOf = (joined: string, kind: string) => {
    let k = names.get(joined);
    if (k === undefined) names.set(joined, (k = `${kind}${names.size}`));
    return k;
  };
  const keptBySide = <T,>(read: (side: readonly string[]) => T) => {
    const known = new WeakMap<readonly string[], { n: number; k: T }>();
    return (side: readonly string[]): T => {
      const had = known.get(side);
      if (had && had.n === side.length) return had.k;
      const k = read(side);
      known.set(side, { n: side.length, k });
      return k;
    };
  };
  /** A side by its members whatever their order. */
  const keyOf = keptBySide((side) => nameOf(`=${[...side].sort().join("+")}`, "s"));
  /** A side by its members in the order given. */
  const joinOf = keptBySide((side) => nameOf(side.join("+"), "j"));
  // Each country's home: the provinces it owns and holds, and where its people live among them – every country's in one
  // pass over the map, the first time one is asked for. Where its people live is its core land's people, its colonies
  // aside (engine/colonialLand.ts colonyLand): Britain raised and supplied its army of 1914 from Britain, and India's
  // people put its centre in the Arabian Sea, 3,000 km from the Channel; with no core land, all of its land.
  // `metro`: its provinces outside its colonies (engine/colonialLand.ts), where its own airfields are.
  let homes: Map<string, Home> | null = null;
  let colonies: ReadonlySet<string> = new Set();
  const NO_HOME: Home = { ids: [], at: [], metro: [], centre: null };
  const homeOf = (tag: string): Home => {
    if (!homes) {
      if (map) colonies = colonyLand(state, map);
      const sums = new Map<string, Home & { x: number; y: number; w: number; ax: number; ay: number; aw: number }>();
      for (const [id, r] of Object.entries(state.regions)) {
        const p = map?.[id];
        if (r.owner !== r.controller || !p?.at) continue;
        let h = sums.get(r.owner);
        if (!h) sums.set(r.owner, (h = { ids: [], at: [], metro: [], centre: null, x: 0, y: 0, w: 0, ax: 0, ay: 0, aw: 0 }));
        h.ids.push(id);
        h.at.push(p.at);
        const k = Math.max(1, peopleIn(r, p));
        h.ax += p.at[0] * k;
        h.ay += p.at[1] * k;
        h.aw += k;
        if (colonies.has(id)) continue;
        h.metro.push(p.at);
        h.x += p.at[0] * k;
        h.y += p.at[1] * k;
        h.w += k;
      }
      const centre = (h: { x: number; y: number; w: number; ax: number; ay: number; aw: number }): [number, number] | null =>
        h.w > 0 ? [h.x / h.w, h.y / h.w] : h.aw > 0 ? [h.ax / h.aw, h.ay / h.aw] : null;
      homes = new Map([...sums].map(([t, h]) => [t, { ids: h.ids, at: h.at, metro: h.metro.length ? h.metro : h.at, centre: centre(h) }]));
    }
    return homes.get(tag) ?? NO_HOME;
  };
  /** Whether a province a country owns and holds is of its `metro`. */
  const isMetro = (tag: string, id: string): boolean => homeOf(tag).metro === homeOf(tag).at || !colonies.has(id);
  // The straits an army crosses as if by land (STRAIT_LINK_KM, shore to shore on the map).
  const across = (id: string): string[] => (state.regions[id] ? straitsOf(index, id).filter((q) => state.regions[q]) : []);
  // Each side's friends: its members and their allies.
  const friendsOf = new Map<string, Set<string>>();
  const friends = (side: string[]) => {
    const key = keyOf(side);
    let set = friendsOf.get(key);
    if (!set) {
      set = new Set<string>(side);
      const { alliances } = state;
      if (alliances) for (const t of side) for (const x of alliesOf({ alliances }, t)) set.add(x);
      friendsOf.set(key, set);
    }
    return set;
  };
  // The land a side's troops can march through, over land and across straits – its own, its members' and their allies' – in
  // connected parts, so each member's home is linked to a front or not.
  // Read once for each set of friends (`friends`): sides of other members with the same friends march through the same land.
  const parts = new Map<string, Map<string, number>>();
  const partsByFriends = new Map<string, Map<string, number>>();
  const partsOf = (side: string[]) => {
    const key = keyOf(side);
    let label = parts.get(key);
    if (label) return label;
    const mine = friends(side);
    const together = [...mine].sort().join("+");
    label = partsByFriends.get(together);
    if (label) {
      parts.set(key, label);
      return label;
    }
    label = new Map<string, number>();
    let n = 0;
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      if (!mine.has(holders[i]) || label.has(id)) continue;
      n += 1;
      label.set(id, n);
      const queue = [id];
      while (queue.length) {
        const x = queue.pop()!;
        for (const y of [...(index.neighbors[x] ?? []), ...across(x)]) {
          if (label.has(y) || !state.regions[y] || !mine.has(state.regions[y].controller)) continue;
          label.set(y, n);
          queue.push(y);
        }
      }
    }
    parts.set(key, label);
    partsByFriends.set(together, label);
    return label;
  };
  /**
   * The parts of a side's land a member's home lies in: where its people live, and its land on any mainland – but not an
   * island it holds far from them (Malta for Britain, Hainan for the Nationalists), whose garrison is kept by the sea.
   */
  const homeLabels = new Map<string, Set<number | undefined>>();
  /** The part of a side's land where most of a member's people live. */
  const mainPart = (tag: string, label: Map<string, number>) => {
    const people = new Map<number | undefined, number>();
    for (const h of homeOf(tag).ids) people.set(label.get(h), (people.get(label.get(h)) ?? 0) + Math.max(1, peopleIn(state.regions[h], map?.[h])));
    return [...people].sort((a, b) => b[1] - a[1])[0]?.[0];
  };
  const homeParts = (tag: string, side: string[], label: Map<string, number>) => {
    const key = `${tag}|${keyOf(side)}`;
    let set = homeLabels.get(key);
    if (set) return set;
    const main = mainPart(tag, label);
    // Only home its side holds: an occupied home province is no part of the side's land, and links nothing.
    set = new Set(homeOf(tag).ids.filter((h) => label.has(h) && (label.get(h) === main || !islandOf(index, h))).map((h) => label.get(h)));
    homeLabels.set(key, set);
    return set;
  };
  /**
   * Whether a member's troops reach a province by land or across a strait from home, through land its side holds:
   * next to it, or fighting their way in from it, up to LINK_HOPS provinces into the enemy's land.
   */
  const links = new Map<string, boolean>();
  // Members whose homes lie in the same parts of the same land are linked to the same provinces: read once for them all.
  const partKeys = new WeakMap<Set<number | undefined>, string>();
  const vias = new WeakMap<Map<string, number>, Map<string, boolean>>();
  const linkedTo = (tag: string, id: string, side: string[]) => {
    const key = `${tag}|${keyOf(side)}|${id}`;
    let v = links.get(key);
    if (v === undefined) {
      const label = partsOf(side);
      const mine = homeParts(tag, side, label);
      let pk = partKeys.get(mine);
      if (pk === undefined) partKeys.set(mine, (pk = [...mine].map(String).sort().join(",")));
      let byLabel = vias.get(label);
      if (!byLabel) vias.set(label, (byLabel = new Map()));
      const via = `${pk}|${id}`;
      v = byLabel.get(via);
      if (v === undefined) byLabel.set(via, (v = linkedVia(id, mine, label)));
      links.set(key, v);
    }
    return v;
  };
  /** A province and those round it, ring by ring over land, within LINK_HOPS: the same for every side. */
  const rings = new Map<string, string[][]>();
  const ringsOf = (id: string) => {
    let out = rings.get(id);
    if (out) return out;
    out = [[id]];
    const seen = new Set([id]);
    while (out.length < LINK_HOPS) {
      const next: string[] = [];
      for (const x of out[out.length - 1])
        for (const y of index.neighbors[x] ?? []) {
          if (seen.has(y) || !state.regions[y]) continue;
          seen.add(y);
          next.push(y);
        }
      if (!next.length) break;
      out.push(next);
    }
    rings.set(id, out);
    return out;
  };
  /** The provinces a link to one may start from (`linkedVia`): it, those next to it or across a strait, and those next to its rings. */
  const linkRings = new Map<string, string[]>();
  const linkRing = (id: string) => {
    let out = linkRings.get(id);
    if (!out) linkRings.set(id, (out = [...new Set([id, ...(index.neighbors[id] ?? []), ...across(id), ...ringsOf(id).slice(1).flatMap((ring) => ring.flatMap((y) => index.neighbors[y] ?? []))])]));
    return out;
  };
  /** Whether troops reach a province by land or across a strait from these parts of a side's land (`linkedTo`). */
  const linkedVia = (id: string, mine: Set<number | undefined>, label: Map<string, number>) => {
    for (const x of linkRing(id)) if (mine.has(label.get(x))) return true;
    return false;
  };
  /** Whether a side holds the province or land within LINK_HOPS of it by land: a port and a foothold its ships can sail into, not a hostile shore. */
  const footholds = new Map<string, boolean>();
  const heldNear = (side: string[], id: string) => {
    const key = `${keyOf(side)}|${id}`;
    let held = footholds.get(key);
    if (held !== undefined) return held;
    const mine = friends(side);
    held = ringsOf(id).some((ring) => ring.some((x) => mine.has(state.regions[x]?.controller ?? "")));
    footholds.set(key, held);
    return held;
  };
  const distances = new Map<string, number>();
  /** The distance from home: halfway between its nearest province and where its people live – an army is raised and supplied from the whole country. */
  const fromHome = (tag: string, id: string, metro = false): number | null => {
    const at = map?.[id]?.at;
    const home = homeOf(tag);
    const points = metro ? home.metro : home.at;
    if (!at || !points.length || !home.centre) return null;
    const key = `${tag}:${id}${metro ? ":metro" : ""}`;
    const known = distances.get(key);
    if (known !== undefined) return known;
    // The nearest province is found on a flat projection around the front (a few multiplications each), then measured on the globe.
    const k0 = Math.cos((at[1] * Math.PI) / 180);
    let best = points[0];
    let flat = Infinity;
    for (const h of points) {
      let dx = Math.abs(h[0] - at[0]);
      if (dx > 180) dx = 360 - dx;
      const f = (dx * k0) ** 2 + (h[1] - at[1]) ** 2;
      if (f < flat) {
        flat = f;
        best = h;
      }
    }
    const d = 0.5 * distanceKm(at, best) + 0.5 * distanceKm(at, home.centre);
    distances.set(key, d);
    return d;
  };
  const camps = new Map<string, [string[], string[]]>();
  /**
   * A side with its friends and its enemies over every war its members fight, as a war comes in pieces: the fleets that
   * keep a sea lane open or shut it are all of theirs, not one war's alone. Germany's army in western France in 1941 met
   * the Royal Navy on the sea whichever of its wars it fought France in (`ported`, `kept`, `reach`, `crossing`).
   */
  const widely = (side: string[], enemy: string[]): [string[], string[]] => {
    const key = `${keyOf(side)}|${keyOf(enemy)}`;
    let camp = camps.get(key);
    if (camp) return camp;
    const allies: Set<string> = new Set(side);
    const foes: Set<string> = new Set(enemy);
    for (const w of state.wars) {
      if (w.truce) continue;
      for (const [a, b] of [
        [w.attackers, w.defenders],
        [w.defenders, w.attackers],
      ])
        if (a.some((t) => side.includes(t))) {
          a.forEach((t) => allies.add(t));
          b.forEach((t) => foes.add(t));
        }
    }
    // In one order whoever asks, so that what is summed over a camp and kept for it is the same to the last bit.
    camp = [[...allies].sort(), [...foes].sort()];
    camps.set(key, camp);
    return camp;
  };
  /** Whether a province has a coast of the sea, not of a lake or of a gap in the map (MapIndex sea.shores), where the map has one. */
  const seaside = (id: string) => (sea?.shores ? Boolean(sea.shores[id]) : Boolean(map?.[id]?.coastal));
  /** Each side's ports on a mainland: the parts of its land (`partsOf`) with a province by the sea it holds uncontested. */
  const portLabels = new Map<string, Set<number | undefined>>();
  /**
   * The port an army lands at to reach a province over land: its side's coast in the province's land nearest home – the BEF
   * landed at Calais and Boulogne for Flanders, not on the Flemish coast the Germans held. Land with no port of its own –
   * a pocket cut off, whose shore if it has one is fought over, or an island (`kept`) – is reached from the port it is
   * fought into from, the nearest home of those its side's land runs to it from (`linkedVia`, as `ported` asks); with none
   * near, over its own shore nearest home; with no shore either, it is its own landing. So is, as yet, a province its side
   * does not hold: an attack inland is read at its target, not at the port behind it. Each reads its own whichever province
   * is read first.
   */
  const landings = new WeakMap<Map<string, number>, Map<string, { at: string; km: number } | null>>();
  const landedAt = (tag: string, id: string, label: Map<string, number>): string => {
    const part = label.get(id);
    const from = homeOf(tag).centre;
    if (part === undefined || !from) return id;
    let known = landings.get(label);
    if (!known) landings.set(label, (known = new Map()));
    const memo = known;
    const port = memo.get(`${tag}|${part}`);
    if (port) return port.at;
    const once = (key: string, find: () => { at: string; km: number } | null) => {
      let v = memo.get(key);
      if (v === undefined) memo.set(key, (v = find()));
      return v;
    };
    // A part's coast nearest home: its ports, held whole on a mainland, or any shore.
    const coast = (n: number, whole: boolean) =>
      once(`${tag}|${n}${whole ? "" : "|shore"}`, () => {
        let best: { at: string; km: number } | null = null;
        for (const [y, m] of label) {
          const at = map?.[y]?.at;
          if (m !== n || !at || !seaside(y) || (whole && (state.regions[y]?.contested || islandOf(index, y)))) continue;
          const km = distanceKm(from, at);
          if (!best || km < best.km) best = { at: y, km };
        }
        return best;
      });
    const own = coast(part, true);
    if (own) return own.at;
    const over = once(`${tag}|from|${id}`, () => {
      let best: { at: string; km: number } | null = null;
      // The parts a link to it may start from (`linkedVia`).
      for (const n of new Set(linkRing(id).map((x) => label.get(x)))) {
        const there = n === undefined ? null : coast(n, true);
        if (there && (!best || there.km < best.km)) best = there;
      }
      return best;
    });
    return (over ?? coast(part, false))?.at ?? id;
  };
  const portsOf = (side: string[], label: Map<string, number>) => {
    const key = keyOf(side);
    let set = portLabels.get(key);
    if (set) return set;
    set = new Set();
    for (const [x, n] of label) {
      const r = state.regions[x];
      if (seaside(x) && !r?.contested && !islandOf(index, x)) set.add(n);
    }
    portLabels.set(key, set);
    return set;
  };
  const sea = (index as Partial<Pick<MapIndex, "sea">>).sea;
  // Kept by course (`courseOf`) or by member, side, enemy and ports, then by province.
  const denials = new Map<string, Map<string, boolean>>();
  const lanes = new Map<string, Map<string, boolean>>();
  /** The shores a list of ports reaches (`seaReach`), by the ports and the course. */
  const reached = new Map<string, Set<string> | undefined>();
  // A country's ports at home, and the shores its ships reach from them past no strait at all: the same in every camp.
  const homePorts = new Map<string, string[]>();
  const straitless = new Map<string, Map<string, boolean>>();
  const openTo = (tag: string, at: string, shores: Record<string, unknown>): boolean => {
    const row = rowOf(straitless, tag);
    let v = row.get(at);
    if (v !== undefined) return v;
    let ports = homePorts.get(tag);
    if (!ports) homePorts.set(tag, (ports = homeOf(tag).ids.filter((x) => shores[x])));
    row.set(at, (v = sailsTo(ports, at, (x) => straitsOf(index, x).length > 0, "b")));
    return v;
  };
  /**
   * A camp's air based within the era's fighter radius of a strait (`denied`). Its ships reach a field on its side's land by
   * a course that passes no strait at all: whose air holds a strait is not read from the straits it holds. So it reads the
   * camp and the strait alone, and is kept for every enemy.
   */
  const basedAir = new Map<string, number>();
  const based = (camp: string[], id: string): number => {
    const memo = `${keyOf(camp)}|${id}`;
    let air = basedAir.get(memo);
    if (air === undefined) basedAir.set(memo, (air = basedOf(camp, id)));
    return air;
  };
  const basedOf = (camp: string[], id: string): number => {
    if (!map?.[id]?.at) return 0;
    const shores = sea?.shores;
    const { homes: atHome, held } = roundOf(id);
    // One port takes in its ships for every field inland on a stretch of its side's land (`landedAt`): one of them stands for
    // all. On a stretch with no port of its own each field has its own landing.
    let label: Map<string, number> | undefined;
    const inland = new Map<number | string | undefined, string>();
    const landed = (t: string): boolean => {
      if (!label) {
        label = partsOf(camp);
        const ports = portsOf(camp, label);
        for (const h of camp)
          for (const x of held.get(h)?.inland ?? []) {
            const part = ports.has(label.get(x)) ? label.get(x) : x;
            if (!inland.has(part)) inland.set(part, x);
          }
      }
      if (!shores) return inland.size > 0;
      for (const x of inland.values()) {
        const at = landedAt(t, x, label);
        if (!shores[at] || openTo(t, at, shores)) return true;
      }
      const row = rowOf(straitless, t);
      return camp.some((h) => held.get(h)?.coast.some((x) => row.get(x) ?? openTo(t, x, shores)));
    };
    return camp.reduce((sum, t) => (airTag(t) && (atHome.has(t) || held.has(t) || landed(t)) ? sum + airTag(t) : sum), 0);
  };
  /**
   * The fields within the era's fighter radius of a province, by who holds them, on the coast and inland; and the countries
   * whose air is based there at home, or in the land of a country that hosts their garrison (engine/garrisons.ts): the same
   * for every camp.
   */
  const rounds = new Map<string, { homes: Set<string>; held: Map<string, { coast: string[]; inland: string[] }> }>();
  const roundOf = (id: string) => {
    let round = rounds.get(id);
    if (round) return round;
    round = { homes: new Set(), held: new Map() };
    for (const x of nearCentres(map!, id, radius)) {
      const r = state.regions[x];
      if (!r) continue;
      const by = r.controller ?? r.owner;
      let fields = round.held.get(by);
      if (!fields) round.held.set(by, (fields = { coast: [], inland: [] }));
      (sea?.shores?.[x] ? fields.coast : fields.inland).push(x);
      if (r.owner === r.controller && isMetro(r.owner, x)) round.homes.add(r.owner);
    }
    for (const g of liveGarrisons(state)) if (round.held.has(g.in)) round.homes.add(g.by);
    rounds.set(id, round);
    return round;
  };
  /**
   * Whether an enemy denies a strait to a side's fleets: it holds a shore of it, or its air within the era's fighter radius
   * outweighs the side's there by day – air where it is based: its own land, land it holds, and its side's land its ships
   * reach, and the land of a country that hosts its garrison (the USAAF in Britain in 1944, the Luftwaffe in Norway from
   * April 1940, the Far East Air Forces at Taegu, and at Itazuke in occupied Japan, in 1950) – the Belts and the Sound under German air in 1939–45, the
   * Dardanelles under Ottoman guns in 1915. The Royal Navy sent only submarines into the Baltic in both wars (PM,
   * 13 December 2026). Open water is never denied: fleets sail past an enemy's coast.
   */
  const denied = (side: string[], enemy: string[], id: string): boolean => {
    const across = straitsOf(index, id);
    if (!across.length) return false;
    // The camps and whose shores the strait's are: the same for every side with the same friends in its wars (`widely`).
    const row = rowOf(denials, courseOf(side, enemy));
    let v = row.get(id);
    if (v !== undefined) return v;
    v = false;
    if ([id, ...across].some((x) => enemy.includes(state.regions[x]?.controller ?? ""))) v = true;
    else {
      const [allies, foes] = widely(side, enemy);
      v = based(foes, id) > based(allies, id);
    }
    row.set(id, v);
    return v;
  };
  const courses = new Map<string, string>();
  /** What a strait's denial rests on (`denied`): the enemy, whose shores deny it, and the two camps, whose air does. */
  const courseOf = (side: string[], enemy: string[]): string => {
    const pair = `${keyOf(side)}|${keyOf(enemy)}`;
    let c = courses.get(pair);
    if (c === undefined) {
      const [allies, foes] = widely(side, enemy);
      courses.set(pair, (c = `${keyOf(enemy)}|${keyOf(allies)}|${keyOf(foes)}`));
    }
    return c;
  };
  /**
   * The ports a member's ships sail from: its home's own, or (`joined`, for an army it carries) every port its side holds
   * on land its army marches to from home (`partsOf`) – the Afrika Korps went by rail to Naples and sailed for Tripoli in
   * Italian ships from February 1941 (en.wikipedia.org/wiki/Afrika_Korps).
   */
  const portLists = new Map<string, string[]>();
  const portsFor = (tag: string, side: string[], shores: Record<string, unknown>, joined: boolean) => {
    const key = `${tag}|${keyOf(side)}|${joined ? 1 : 0}`;
    let list = portLists.get(key);
    if (!list) portLists.set(key, (list = portsOfTag(tag, side, shores, joined)));
    return list;
  };
  const portsOfTag = (tag: string, side: string[], shores: Record<string, unknown>, joined: boolean) => {
    const held = (x: string) => !!shores[x] && side.includes(state.regions[x]?.controller ?? "");
    const home = homeOf(tag).ids;
    if (!joined) return home.filter(held);
    const label = partsOf(side);
    const parts = new Set(home.map((x) => label.get(x)).filter((n) => n !== undefined));
    return Object.keys(shores).filter((x) => parts.has(label.get(x) ?? -1) && held(x));
  };
  // Whether a list of ports (`portsFor`, kept for the build) reaches a shore straight across open sea, by shore.
  // By the ports themselves, sorted: any one of them that crosses will do.
  const portKeys = new WeakMap<string[], string>();
  const portKey = (ports: string[]) => {
    let pk = portKeys.get(ports);
    if (pk === undefined) portKeys.set(ports, (pk = nameOf([...ports].sort().join(","), "p")));
    return pk;
  };
  const straights = new Map<string, Map<string, boolean | undefined>>();
  const straightFrom = (ports: string[], at: string) => {
    const pk = portKey(ports);
    let m = straights.get(pk);
    if (!m) straights.set(pk, (m = new Map()));
    if (m.has(at)) return m.get(at);
    const v = seaStraight(index as MapIndex, ports, at);
    m.set(at, v);
    return v;
  };
  // The shores a list of ports reaches with the same straits shut (`course`: `courseOf`, or "b" for every strait), whoever's
  // ports they are: read once by the ports themselves.
  const sailsTo = (ports: string[], at: string, blocked: (id: string) => boolean, course: string): boolean => {
    if (ports.includes(at)) return true;
    // Straight across open sea from a port (`seaRouteKm` with every shore blocked tries that crossing alone).
    if (straightFrom(ports, at) ?? seaRouteKm(index as MapIndex, ports, at, () => true) < Infinity) return true;
    const by = `${portKey(ports)}|${course}`;
    if (!reached.has(by)) reached.set(by, seaReach(index as MapIndex, ports, blocked));
    const set = reached.get(by);
    return set ? set.has(at) : seaRouteKm(index as MapIndex, ports, at, blocked) < Infinity;
  };
  /**
   * Whether a member's fleets reach a province's coast, or the port its side lands at for it inland (`landedAt`): a course
   * from its own ports (provinces.ts seaRouteKm) that passes no strait its enemy denies (`denied`) – a denied strait's own
   * shore is reached, as the Allies landed at Gallipoli, but not sailed past.
   */
  const sails = (tag: string, side: string[], enemy: string[], id: string, joined = false): boolean => {
    const shores = sea?.shores;
    if (!shores) return true;
    const row = rowOf(lanes, `${tag}|${keyOf(side)}|${keyOf(enemy)}${joined ? "|j" : ""}`);
    let v = row.get(id);
    if (v !== undefined) return v;
    const at = shores[id] ? id : landedAt(tag, id, partsOf(side));
    if (!shores[at]) v = true;
    else if (at !== id && row.has(at)) v = row.get(at)!;
    else v = sailsTo(portsFor(tag, side, shores, joined), at, (x) => denied(side, enemy, x), courseOf(side, enemy));
    row.set(id, v);
    if (at !== id && shores[at]) row.set(at, v);
    return v;
  };
  const fields = new Map<string, { id: string; at: [number, number] }[]>();
  const fieldsOf = (side: string[]) => {
    const key = keyOf(side);
    let f = fields.get(key);
    if (!f) {
      f = [];
      for (let i = 0; i < ids.length; i++) {
        const at = map?.[ids[i]]?.at;
        if (at && side.includes(holders[i])) f.push({ id: ids[i], at });
      }
      fields.set(key, f);
    }
    return f;
  };
  // A side's fields by degree of latitude as their places in its list (`fieldsOf`), for `forward`.
  const rows = new Map<string, Map<number, number[]>>();
  const nearby = new Map<string, { id: string; at: [number, number] }[]>();
  const nearFields = (side: string[], lat: number, dLat: number) => {
    const key = keyOf(side);
    const list = fieldsOf(side);
    let b = rows.get(key);
    if (!b) {
      b = new Map();
      list.forEach((f, i) => {
        const k = Math.floor(f.at[1]);
        const row = b!.get(k);
        if (row) row.push(i);
        else b!.set(k, [i]);
      });
      rows.set(key, b);
    }
    const lo = Math.floor(lat - dLat);
    const hi = Math.floor(lat + dLat);
    const near = `${key}|${lo}|${hi}`;
    let found = nearby.get(near);
    if (found) return found;
    const out: number[] = [];
    for (let k = lo; k <= hi; k++) for (const i of b.get(k) ?? []) out.push(i);
    // In the list's own order, as a walk over all of it meets them.
    nearby.set(near, (found = out.sort((x, y) => x - y).map((i) => list[i])));
    return found;
  };
  const within = new Map<string, { id: string; at: [number, number] }[]>();
  /** The side's fields within `km` of a province, in their list's order. */
  const fieldsNear = (side: string[], id: string, km: number) => {
    const key = `${keyOf(side)}|${id}|${km}`;
    let list = within.get(key);
    if (list) return list;
    const at = map?.[id]?.at;
    const dLat = km / 111;
    list = at ? nearFields(side, at[1], dLat).filter((f) => !(Math.abs(f.at[1] - at[1]) > dLat || distanceKm(f.at, at) > km)) : [];
    within.set(key, list);
    return list;
  };
  return { keyOf, joinOf, airTag, homeOf, across, friends, partsOf, mainPart, homeParts, linkedTo, linkedVia, heldNear, fromHome, widely, landedAt, portsOf, sails, fieldsNear };
}
