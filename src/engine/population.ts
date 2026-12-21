import { byYear } from "./doctrine";
import { countsFor } from "./holding";
import { monthsAtLeast, roundTurn, shortTurn } from "./turnTime";
import type { PopulationChange } from "./population.schema";
import type { AppliedChange, GameState, MapRegion, RegionState } from "./types";

/**
 * People move with the game. Every province starts with the map's figure
 * for the start date and grows by its country's natural pace for the era
 * (MapRegion.gr). Fighting inside a province drives people out; the model
 * reports the rest of a period's losses — war dead, famine, epidemics,
 * repression, deportations — and refugees, who leave for another country
 * or the world beyond the map. People are the workforce, the taxpayers and
 * the conscripts: a country's economic base is its people times their
 * income (economy.ts), and its GDP follows that base as land and people
 * change hands.
 */

export type { PopulationChange } from "./population.schema";

/** People in a province now, thousands. */
export const peopleIn = (region: RegionState | undefined, map: Pick<MapRegion, "pop"> | undefined): number => region?.pop ?? map?.pop ?? 0;

/**
 * The share of the people of ground a front crosses who flee ahead of it, by the means of their era – roads and rail, then
 * trains and cars – from history's points, each a whole country's share within weeks, much of it never crossed, so the
 * lower reading for ground the front crossed:
 * - 1914, Belgium: "approximately 1.4 million Belgians, about a fifth of the total population, left their country"
 *   (Pirenne in Kossmann, The Low Countries 1780–1940, p. 523; en.wikipedia.org/wiki/
 *   Belgian_refugees_in_the_Netherlands_during_the_First_World_War, oldid 1320738915);
 * - 1940, France: "eight to ten million", "near a quarter of the French population of the time", in May and June
 *   (fr.wikipedia.org/wiki/Exode_de_1940_en_France, oldid 241657230);
 * - 2022, Ukraine: "nearly one-quarter" of its people displaced by 20 March, 24 days in, "nearly 10 million people
 *   displaced within and outside Ukraine" by 21 March (en.wikipedia.org/wiki/Ukrainian_refugee_crisis, oldid 1390458544):
 *   once there were cars, the means stopped raising it.
 */
const FLIGHT_BY_ERA: [number, number][] = [
  [1914, 1 / 5],
  [1940, 1 / 4],
  [2022, 1 / 4],
];
/** The share of the people of ground a front crosses who flee ahead of it by their era's means (FLIGHT_BY_ERA), before their fear of the invader (engine/civilians.ts flightShare). */
export const flightMeans = (year: number) => byYear(FLIGHT_BY_ERA, year);
/** How long the line on the Western Front stood, months: trenches from the Aisne, 13–28 September 1914 (en.wikipedia.org/wiki/First_Battle_of_the_Aisne, oldid 1370619076), to the armistice of 11 November 1918. */
const WESTERN_FRONT_MONTHS = 50;
/**
 * The share of a province's people that fighting inside it drives out a month (engine/civilians.ts records them as the
 * war's): a line that stands drives out the people a passing front does (`flightMeans`) over the life of the longest line
 * that stood, the Western Front's – the front passing as slowly as a fiftieth of the province a month. Without a year,
 * France's of 1940.
 */
export const frontLossPerMonth = (year?: number) => flightMeans(year ?? 1940) / WESTERN_FRONT_MONTHS;
/** A turn's losses for one country cannot exceed this share of its people per month, nor a quarter of them in all. */
const MAX_LOSS_PER_MONTH = 0.04;
const MAX_LOSS = 0.25;

/**
 * What the engine does not count itself – a famine, an epidemic, an
 * earthquake, the story's own terror – may take of a country's people in a
 * period: a part at once and a part a month. The worst on record stay under
 * it (Ireland in 1847, India in the autumn of 1918, Haiti in 2010).
 */
const UNCOUNTED_AT_ONCE = 0.005;
const UNCOUNTED_PER_MONTH = 0.0025;
/** The game master's whole toll may be this many times what the engine counted of the period's fighting, crimes and strikes. */
const OVER_COUNTED = 3;

const round = (v: number) => (v >= 100 ? Math.round(v) : Math.round(v * 10) / 10);

/**
 * The game master's dead for a country, in thousands, held to the period:
 * to the country's people and to what the engine itself counted there
 * (`counted`, thousands). A figure beyond anything the period could cost is
 * not a judgement to trim but a slip of units – people written where
 * thousands were asked, "80,000" for a story's "tens of thousands": from a
 * game of 2022, twelve million Russians and eight million Britons dead in a
 * quarter the story gave tens of thousands. It is read as people; and held
 * to the bound if it is beyond it even so.
 */
export function plausibleDeaths(deaths: number, people: number, months: number, counted = 0): number {
  const bound = Math.max(OVER_COUNTED * counted, counted + people * (UNCOUNTED_AT_ONCE + UNCOUNTED_PER_MONTH * monthsAtLeast(months, 0.25)));
  if (deaths <= bound) return deaths;
  return Math.min(deaths / 1000, bound);
}

/**
 * Natural growth over a period, everywhere: each province by its country's
 * pace for the era, plus `bonus` percentage points a year for its owner (the
 * player's medicine, engine/researchEffects.ts). Changes `regions` in place.
 */
export function growPopulation(
  regions: Record<string, RegionState>,
  map: Record<string, MapRegion>,
  years: number,
  bonus: (owner: string) => number = () => 0,
  dice?: (key: string) => number,
): void {
  for (const [id, r] of Object.entries(regions)) {
    const p = map[id];
    if (!p) continue;
    r.pop = roundPeople(Math.max(0, peopleIn(r, p) * (1 + ((p.gr ?? 0) + bonus(r.owner)) / 100) ** years), years, dice, `grow:${id}`);
  }
}

/**
 * People rounded as the game keeps them (`round`): on a turn shorter than a week, up or down by the dice for `key`, so a few
 * hours' growth or loss is not rounded away each turn (engine/turnTime.ts).
 */
function roundPeople(v: number, years: number, dice: ((key: string) => number) | undefined, key: string): number {
  if (!dice || !shortTurn(years)) return round(v);
  return roundTurn(v, years, dice(key), v >= 100 ? 1 : 0.1);
}

/**
 * A period's losses: people driven out of contested provinces where the two
 * sides fight (a line of contact between sides at peace, an eve's, is quiet),
 * then the model's dead and refugees, limited to what a country could lose in
 * the period. The dead the engine already took this period (`taken`, by
 * country: the war's civilians, engine/civilians.ts; its soldiers, takeDead;
 * mass crimes, engine/repressions.ts; nuclear strikes, engine/atom.ts) are
 * part of the model's deaths, not on top of them. `fighting` says whether two
 * sides fight now – not under a truce, whose line stays quiet. Changes
 * `regions` in place and logs the losses for the report.
 */
export function losePopulation(
  regions: Record<string, RegionState>,
  map: Record<string, MapRegion>,
  changes: PopulationChange[],
  years: number,
  applied: AppliedChange[],
  // Whether a contested province's war is fought, or the part of the turn it was (engine/warLosses.ts warSpan).
  fighting: (a: string, b: string) => number | boolean = () => true,
  taken: ReadonlyMap<string, number> = new Map(),
  dice?: (key: string) => number,
  // The year, for the share a line that stands drives out a month (`frontLossPerMonth`).
  year?: number,
): void {
  const months = years * 12;
  const loss = frontLossPerMonth(year);
  for (const [id, r] of Object.entries(regions)) {
    const share = r.contested && map[id] ? fighting(r.contested, r.controller) : false;
    if (share) r.pop = roundPeople(Math.max(0, peopleIn(r, map[id]) * (1 - loss * months * (share === true ? 1 : share))), years, dice, `front:${id}`);
  }

  const byOwner = new Map<string, string[]>();
  for (const [id, r] of Object.entries(regions)) {
    if (!map[id]) continue;
    byOwner.set(r.owner, [...(byOwner.get(r.owner) ?? []), id]);
  }
  const now = (id: string) => peopleIn(regions[id], map[id]);
  const total = (ids: string[]) => ids.reduce((s, id) => s + now(id), 0);

  for (const c of changes) {
    const ids = byOwner.get(c.country);
    if (!ids?.length) continue;
    const people = total(ids);
    if (people <= 0) continue;
    const cap = people * Math.min(MAX_LOSS, MAX_LOSS_PER_MONTH * monthsAtLeast(months, 0.25));
    // The dead the engine took have left their provinces already: the model's figure counts them among its own,
    // and is first held to what the period could cost (plausibleDeaths).
    const counted = taken.get(c.country) ?? 0;
    const reported = Math.max(0, plausibleDeaths(c.deaths, people + counted, months, counted) - counted);
    const scale = reported + c.refugees > cap ? cap / (reported + c.refugees) : 1;
    const deaths = reported * scale;
    const refugees = c.refugees * scale;
    if (deaths + refugees <= 0) continue;
    // War falls hardest where the fighting is: contested and occupied provinces count three times.
    const weight = (id: string) => now(id) * (regions[id].contested || regions[id].controller !== regions[id].owner ? 3 : 1);
    const weights = ids.reduce((s, id) => s + weight(id), 0);
    for (const id of ids) {
      const share = weights > 0 ? weight(id) / weights : 0;
      regions[id].pop = round(Math.max(0, now(id) - (deaths + refugees) * share));
    }
    const host = c.to && c.to !== c.country ? byOwner.get(c.to) : undefined;
    if (host?.length && refugees > 0) {
      const hostPeople = total(host);
      for (const id of host) {
        const share = hostPeople > 0 ? now(id) / hostPeople : 1 / host.length;
        regions[id].pop = round(now(id) + refugees * share);
      }
    }
    applied.push({
      kind: "population",
      country: c.country,
      deaths: Math.round(deaths),
      refugees: Math.round(refugees),
      ...(host?.length && refugees > 0 ? { to: c.to } : {}),
      cause: c.cause,
    });
  }
}

/**
 * The soldiers a war killed leave their country's people once: from the
 * provinces it owns, by their people (an army is called up from the whole
 * country). The game master's deaths are then read net of them
 * (losePopulation's `taken`). Changes `regions` in place.
 */
export function takeDead(regions: Record<string, RegionState>, map: Record<string, MapRegion>, dead: ReadonlyMap<string, number>): void {
  if (!dead.size) return;
  const byOwner = new Map<string, string[]>();
  for (const [id, r] of Object.entries(regions)) if (map[id] && dead.has(r.owner)) (byOwner.get(r.owner) ?? byOwner.set(r.owner, []).get(r.owner)!).push(id);
  for (const [tag, n] of dead) {
    const ids = byOwner.get(tag);
    if (!ids?.length || !(n > 0)) continue;
    const people = ids.reduce((s, id) => s + peopleIn(regions[id], map[id]), 0);
    if (people <= 0) continue;
    const share = Math.min(1, n / people);
    for (const id of ids) regions[id].pop = round(Math.max(0, peopleIn(regions[id], map[id]) * (1 - share)));
  }
}

/** A country's people now, thousands: in the provinces it owns and those the front has left behind in its hands (engine/occupation.ts). */
export function peopleOf(state: Pick<GameState, "regions">, map: Record<string, MapRegion> | null | undefined, tag: string): number {
  if (!map) return 0;
  let n = 0;
  for (const [id, r] of Object.entries(state.regions)) if (countsFor(r) === tag) n += peopleIn(r, map[id]);
  return n;
}
