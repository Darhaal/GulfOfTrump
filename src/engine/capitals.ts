import { peopleIn } from "./population";
import { distanceKm } from "./provinces";
import type { CountryState, GameState, MapRegion } from "./types";

/**
 * Where a country is ruled from: the atomic powers' capitals, which their
 * red lines are drawn around (engine/nuclear.ts), and the colonial powers',
 * whose heartland sends the army over the sea to their colonies
 * (engine/warMeans.ts `core`). A leaf module, so both import it.
 */

/** Capitals, [longitude, latitude]: the province nearest is the capital's; any other country's is the province of most output. */
const CAPITALS: Record<string, [number, number]> = {
  ussr: [37.6, 55.75],
  russia: [37.6, 55.75],
  usa: [-77.0, 38.9],
  uk: [-0.1, 51.5],
  france: [2.35, 48.85],
  china: [116.4, 39.9],
  india: [77.2, 28.6],
  pakistan: [73.05, 33.7],
  israel: [35.2, 31.8],
  "north-korea": [125.75, 39.0],
  "south-africa": [28.2, -25.75],
  // The colonial powers whose land overseas could outweigh their own soil in output (Java against Holland).
  netherlands: [4.9, 52.37],
  belgium: [4.35, 50.85],
  portugal: [-9.14, 38.72],
};
/**
 * The seats a government at war went to when its capital fell or stood in danger, where history named one:
 * - China: Chungking, the wartime capital, from 20 November 1937, when the National Government announced its move up the
 *   Yangtze (en.wikipedia.org/wiki/Chongqing#Republic_of_China);
 * - the Soviet Union: Kuibyshev, where the government and the embassies were sent on 15 October 1941
 *   (en.wikipedia.org/wiki/Samara#Soviet_period);
 * - France: Bordeaux, where the government went on 2 September 1914 and again on 14 June 1940, the day Paris fell
 *   (en.wikipedia.org/wiki/Bordeaux#History).
 */
const WARTIME: Record<string, [number, number]> = {
  china: [106.55, 29.56],
  ussr: [50.1, 53.2],
  france: [-0.58, 44.84],
};

type Seated = Pick<GameState, "regions"> & { countries?: Record<string, Pick<CountryState, "capital" | "seat">> };

/** Its capital in peace: the date's (CountryState.capital) or today's. */
const homeOf = (state: Seated, tag: string) => state.countries?.[tag]?.capital ?? CAPITALS[tag];
/** Where it is ruled from now: its seat while its capital is lost, else its capital. */
const cityOf = (state: Seated, tag: string) => state.countries?.[tag]?.seat ?? homeOf(state, tag);


/** The capital's province lies within this distance of its city, km. */
const CAPITAL_KM = 300;

/** The capital's province: the one nearest the capital's city, else the one of most output. */
export function capitalOf(
  state: Seated,
  tag: string,
  map: Record<string, MapRegion> | null | undefined,
  /** Its provinces, in the order of the state's, where the caller has them: the same choice without reading every province. */
  own?: readonly string[],
): { id?: string; at?: [number, number] } {
  const city = cityOf(state, tag);
  let best: string | undefined;
  let bestKm = Infinity;
  let top: string | undefined;
  let most = -1;
  for (const id of own ?? Object.keys(state.regions)) {
    const r = state.regions[id];
    if (r?.owner !== tag) continue;
    const m = map?.[id];
    const out = peopleIn(r, m) * (m?.inc ?? 3000);
    if (out > most || (out === most && top !== undefined && id < top)) {
      most = out;
      top = id;
    }
    if (city && m?.at) {
      const km = distanceKm(city, m.at);
      if (km < bestKm) {
        bestKm = km;
        best = id;
      }
    }
  }
  const id = best && bestKm <= CAPITAL_KM ? best : top;
  return { id, at: (best && bestKm <= CAPITAL_KM ? city : undefined) ?? (id ? map?.[id]?.at : undefined) };
}

/**
 * capitalOf over a state read many times: its provinces sorted by owner once, and each country's capital found once, when
 * first asked for. For as long as the state's land and its countries' capitals stay as they are.
 */
export function capitalsIn(state: Seated, map: Record<string, MapRegion> | null | undefined): (tag: string) => { id?: string; at?: [number, number] } {
  let owned: Map<string, string[]> | undefined;
  const found = new Map<string, { id?: string; at?: [number, number] }>();
  return (tag) => {
    let capital = found.get(tag);
    if (capital) return capital;
    if (!owned) {
      owned = new Map();
      for (const id in state.regions) {
        const { owner } = state.regions[id];
        const ids = owned.get(owner);
        if (ids) ids.push(id);
        else owned.set(owner, [id]);
      }
    }
    found.set(tag, (capital = capitalOf(state, tag, map, owned.get(tag) ?? [])));
    return capital;
  };
}

/**
 * The land about a country's capital: its own provinces whose centre lies within CAPITAL_KM of where it is ruled from, the
 * capital's province among them. An enemy holding or fighting in it fights for the government, not for a border
 * (engine/economy.ts warStakes): Kyiv's approaches in 2022, Seoul's in 1950.
 */
export function aboutCapital(
  state: Seated,
  tag: string,
  map: Record<string, MapRegion> | null | undefined,
  own?: readonly string[],
  capital = capitalOf(state, tag, map, own),
): Set<string> {
  const { id, at } = capital;
  const out = new Set<string>(id ? [id] : []);
  if (!at) return out;
  for (const rid of own ?? Object.keys(state.regions)) {
    const m = map?.[rid];
    if (state.regions[rid]?.owner === tag && m?.at && distanceKm(at, m.at) <= CAPITAL_KM) out.add(rid);
  }
  return out;
}

/** capitalOf for each of these countries, in one pass over the provinces: the same choices in the same order. */
export function capitalsOf(state: Seated, tags: Iterable<string>, map: Record<string, MapRegion> | null | undefined): Map<string, { id?: string; at?: [number, number] }> {
  const pick = new Map<string, { city?: [number, number]; best?: string; bestKm: number; top?: string; most: number }>();
  for (const tag of tags) pick.set(tag, { city: cityOf(state, tag), bestKm: Infinity, most: -1 });
  for (const id in state.regions) {
    const r = state.regions[id];
    const p = pick.get(r.owner);
    if (!p) continue;
    const m = map?.[id];
    const out = peopleIn(r, m) * (m?.inc ?? 3000);
    if (out > p.most || (out === p.most && p.top !== undefined && id < p.top)) {
      p.most = out;
      p.top = id;
    }
    if (p.city && m?.at) {
      const km = distanceKm(p.city, m.at);
      if (km < p.bestKm) {
        p.bestKm = km;
        p.best = id;
      }
    }
  }
  const outMap = new Map<string, { id?: string; at?: [number, number] }>();
  for (const [tag, p] of pick) {
    const near = p.best && p.bestKm <= CAPITAL_KM;
    const id = near ? p.best : p.top;
    outMap.set(tag, { id, at: (near ? p.city : undefined) ?? (id ? map?.[id]?.at : undefined) });
  }
  return outMap;
}

const NEAREST = new WeakMap<Record<string, MapRegion>, Map<string, string | undefined>>();
/** The province nearest a city within CAPITAL_KM, whoever owns it now: geometry alone, measured once a city and kept for the map. */
function provinceAt(map: Record<string, MapRegion>, city: [number, number]): string | undefined {
  let known = NEAREST.get(map);
  if (!known) NEAREST.set(map, (known = new Map()));
  const key = city.join();
  if (!known.has(key)) known.set(key, nearestTo(map, city));
  return known.get(key);
}
function nearestTo(map: Record<string, MapRegion>, city: [number, number]): string | undefined {
  let best: string | undefined;
  let bestKm = CAPITAL_KM;
  for (const [id, m] of Object.entries(map)) {
    if (!m.at) continue;
    const km = distanceKm(city, m.at);
    if (km < bestKm || (km === bestKm && best !== undefined && id < best)) {
      best = id;
      bestKm = km;
    }
  }
  return best;
}

/**
 * Governments move their seat by the war (PM, 3 December 2026): one whose capital – or the seat it went to – is held
 * by another moves to the city it holds that can carry the state, its wartime seat where history named one (WARTIME),
 * else its province of most output; it goes back to its capital once it holds it again. Only for a government with a
 * fixed capital (CAPITALS or the date's); any other is ruled from its province of most output, wherever that is. A
 * movement that wins its war keeps its own seat, and moves it by the same rule. Returns the moves. Mutates `next`.
 */
export function moveSeats(next: Pick<GameState, "regions" | "countries">, map: Record<string, MapRegion>): { country: string; to: [number, number] | null }[] {
  const moves: { country: string; to: [number, number] | null }[] = [];
  const holds = (tag: string, id: string | undefined) => Boolean(id && next.regions[id]?.controller === tag && next.regions[id]?.owner === tag);
  for (const tag of Object.keys(next.countries).sort()) {
    const c = next.countries[tag];
    const home = homeOf(next, tag);
    if (!c || c.dormant || (!home && !c.seat)) continue;
    const homeId = home ? provinceAt(map, home) : undefined;
    if (c.seat && home && holds(tag, homeId)) {
      delete c.seat;
      moves.push({ country: tag, to: null });
      continue;
    }
    const now = cityOf(next, tag);
    if (!now || holds(tag, provinceAt(map, now))) continue;
    const wartime = WARTIME[tag];
    let to: [number, number] | undefined = wartime && wartime !== now && holds(tag, provinceAt(map, wartime)) ? wartime : undefined;
    if (!to) {
      let most = -1;
      for (const [id, r] of Object.entries(next.regions)) {
        const m = map[id];
        if (r.owner !== tag || r.controller !== tag || !m?.at) continue;
        const out = peopleIn(r, m) * (m.inc ?? 3000);
        if (out > most) {
          most = out;
          to = m.at;
        }
      }
    }
    if (!to) continue;
    c.seat = [to[0], to[1]];
    moves.push({ country: tag, to: c.seat });
  }
  return moves;
}
