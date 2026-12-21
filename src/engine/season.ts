import { capitalOf } from "./capitals";
import { addDays, yearOf } from "./calendar";
import type { GameState, MapIndex, MapRegion } from "./types";

/**
 * When a staff can open a campaign of manoeuvre on a front, by the front's own climate rather than one calendar for the
 * world: a hard winter at high latitudes, the monsoon in the wet tropics, neither in the deserts or the temperate middle
 * latitudes. engine/scenarios/efforts.ts waits for it before a planned campaign opens in a free game.
 *
 * - Fall Gelb, ordered for 12 November 1939, was put off some thirty times for the weather until 10 May 1940 (Frieser,
 *   The Blitzkrieg Legend): a hard winter on a front at about 50°N, for an army of its era on foreign soil.
 * - The Falklands landing of 21 May 1982 at 51.7°S came in the southern November – an army of the all-weather era
 *   (helicopters, radar, aircraft that fly in any weather) is held back by the deep winter alone.
 * - The Red Army opened its winter offensives at home – Moscow on 5 December 1941, Uranus at Stalingrad on 19 November
 *   1942 – and abroad from a capital of hard winters (Vistula–Oder, 12 January 1945): an army fighting for its own land,
 *   or raised where the winters are hard, fights in them.
 * - The Chinese offensives in Korea (November 1950 – January 1951, 37–40°N), Compass in the Western Desert (December
 *   1940), El Alamein (October–November 1942) and Desert Storm (January 1991, about 29°N) were fought in the middle
 *   latitudes or the desert: no season closes there.
 * - In Burma the monsoon, mid-May to October, closed the campaigns and both sides fought in the dry season, November to
 *   May (Slim, Defeat into Victory); India waited out the monsoon of 1971 and struck in December (Manekshaw's advice of
 *   April 1971). The monsoon closes it for armies of every era.
 */

/** Latitude, either side of the equator, from which a front has a winter hard enough to close it [est.]: the Western Front of 1939–40 at 48–52°N, against Korea's 37–40°N that was fought through its winters. */
export const WINTER_LAT = 45;
/** Latitude of the capital from which an army is raised where the winters are hard and fights in them [est.]: Moscow 55.8°N, Helsinki 60.2°N; Berlin (52.5°N) and Paris did not. */
export const COLD_HOME_LAT = 55;
/** Latitude, either side of the equator, within which a front that is not desert has a monsoon [est.]: the Burma front lay between 16°N (Rangoon) and 25°N (Imphal, Myitkyina). */
export const WET_LAT = 26;
/** The year from which armies fly, land and supply in any weather but the deep winter's [est.]: the end of the Second World War, its radar, helicopters and all-weather aircraft. */
export const ALL_WEATHER_YEAR = 1945;

/** The months, 1–12, a season closes in the northern hemisphere (the southern's six months on). */
const WINTER_MONTHS = { early: [11, 12, 1, 2, 3], late: [12, 1, 2] };
const MONSOON_MONTHS = [6, 7, 8, 9, 10];

/** A front's climate as a staff weighs it. */
export interface FrontClimate {
  /** The front's mean latitude, degrees, south negative. */
  lat: number;
  /** Most of the front is not desert. */
  green: boolean;
  /** The army fights for its own land: most of the front is its own. */
  home: boolean;
  /** The army is raised where the winters are hard (its capital at COLD_HOME_LAT or more). */
  cold: boolean;
}

/** The months, 1–12, in which a campaign cannot open on a front of this climate in `year`. */
export function closedMonths(c: FrontClimate, year: number): number[] {
  const south = c.lat < 0;
  const shift = (m: number) => (south ? ((m + 5) % 12) + 1 : m);
  const lat = Math.abs(c.lat);
  if (lat < WET_LAT) return c.green ? MONSOON_MONTHS.map(shift) : [];
  if (lat < WINTER_LAT || c.home || c.cold) return [];
  return (year < ALL_WEATHER_YEAR ? WINTER_MONTHS.early : WINTER_MONTHS.late).map(shift);
}

/** The first day on or after `date` on which a campaign can open on a front of this climate: `date` itself where no season closes it. */
export function seasonOpens(date: string, c: FrontClimate | undefined): string {
  if (!c) return date;
  let day = date;
  for (let i = 0; i < 12; i++) {
    const closed = closedMonths(c, yearOf(day));
    const month = Number(day.slice(5, 7));
    if (!closed.includes(month)) return day;
    // The first of the next month.
    day = addDays(`${day.slice(0, 7)}-01`, 32).slice(0, 7) + "-01";
  }
  return day;
}

/**
 * The climate of the front between `tag` and `enemies`: the provinces they hold that border land `tag` holds – all they
 * hold where none does (a front across the sea) – and whose land it is. Undefined without the map.
 */
export function frontClimate(state: Pick<GameState, "regions">, index: Pick<MapIndex, "neighbors"> & Partial<Pick<MapIndex, "regions">>, tag: string, enemies: readonly string[]): FrontClimate | undefined {
  const map = index.regions;
  if (!map) return undefined;
  const foe = new Set(enemies);
  const held: string[] = [];
  const border: string[] = [];
  for (const [id, r] of Object.entries(state.regions)) {
    if (!foe.has(r.controller)) continue;
    held.push(id);
    if (r.contested === tag || (index.neighbors[id] ?? []).some((n) => state.regions[n]?.controller === tag)) border.push(id);
  }
  const front = border.length ? border : held;
  let lat = 0;
  let n = 0;
  let desert = 0;
  let own = 0;
  for (const id of front) {
    const p: MapRegion | undefined = map[id];
    if (!p?.at) continue;
    lat += p.at[1];
    n++;
    if (p.terrain === "desert") desert++;
    if (state.regions[id].owner === tag) own++;
  }
  if (!n) return undefined;
  const capital = capitalOf(state, tag, map).at;
  return { lat: lat / n, green: desert * 2 < n, home: own * 2 > n, cold: capital !== undefined && Math.abs(capital[1]) >= COLD_HOME_LAT };
}
