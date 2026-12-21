import { PLANNED_START } from "./scenarios/planned";
import type { GameState, UnionMovements } from "./types";
import { round2 } from "./num";

/**
 * How planned the economies are, and what moves them. A leaf module: the
 * society, the classes, industry and the prices all read it.
 *
 * The date's table (engine/scenarios/planned.ts) is where a game starts; from
 * there the state keeps each economy's plan (`GameState.planned`), and what the
 * governments do moves it – a market course frees part of a plan, a union's
 * heirs take the union's – rather than the year or the words of a government's
 * name. From the PM's review of 16 November (R3, H5).
 */

/** The share of a plan's prices a union's economic reform frees when it begins (the Soviet price reform of April 1991). */
export const REFORM_FREED = 0.6;
/**
 * The share of what its plan still held a government's market course frees when it begins, where the government is not
 * the party that ran the plan – a new one after its collapse, shock therapy: Gaidar's freeing of 2 January 1992 left some
 * tenth to a sixth of prices held (bread, milk, fuel, rents), Balcerowicz's of 1 January 1990 about as much. A
 * calibration: Russia's jump out of its overhang then comes near the +245% of January 1992 (Goskomstat) – the PM's
 * answer of 22 November.
 */
export const MARKET_FREED = 0.85;
/**
 * A party that stays in power frees its prices by degrees instead (the PM's answer of 23 November): two tracks, the plan's
 * quotas at its prices and what lies past them at the market's, the plan's share easing toward what the party keeps –
 * the commanding heights, the land, the banks. China's plan held some nine tenths of its prices in 1979 and half in
 * 1991, about two fifths since (scenarios/planned.ts; B. Naughton, Growing Out of the Plan, 1995: the share of retail
 * sales at state-fixed prices fell from 97% in 1978 to some 30% in 1990). The rate: PARTY_EASE a year of what lies
 * above PARTY_FLOOR, 0.9 to 0.5 in twelve years. It comes after A4's administrative rise: a party with a plan takes the
 * market road only under a new leader or once its rise of prices failed (engine/policies.ts marketRoadOpen).
 */
export const PARTY_FLOOR = 0.4;
export const PARTY_EASE = 0.134;

const round4 = (v: number) => Math.round(v * 10000) / 10000;


type PlanState = Pick<GameState, "countries" | "scenarioId"> & {
  /** The player's country; missing in the economy's narrower state, where no tag matches it. */
  player?: GameState["player"];
  easing?: GameState["easing"];
  politics?: GameState["politics"];
  unions?: readonly Pick<UnionMovements, "union" | "reform" | "end">[];
  planned?: GameState["planned"];
};

/** Every economy's plan as the game keeps it: the save's, else the date's table (a new game, a save from before it). */
export function plansOf(state: Pick<GameState, "scenarioId"> & { planned?: GameState["planned"] }): Record<string, number> {
  return state.planned ?? { ...(PLANNED_START[state.scenarioId] ?? {}) };
}

/**
 * How planned a country's economy is, 0 (a market) to 1 (planned as the
 * Soviet states planned theirs). A union whose economic reform has begun has
 * freed REFORM_FREED of what its plan held. The player's economic law, when
 * its laws are known, and the union's reform are two accounts of one reform
 * act, so they do not stack: the lower of the two – planned, the reform's
 * share; mixed, 0.4 with the reform or without it; market, nothing (the PM's
 * brief of 16 November: «mixed» and the reform begun made 0.16, prices 84%
 * free). Any other economy: its own plan as the game keeps it, the reform's
 * share of it.
 */
export function plannedness(state: PlanState, tag: string): number {
  const reformed = state.unions?.some((u) => u.union === tag && u.reform && !u.end) ? 1 - REFORM_FREED : 1;
  if (tag === state.player) {
    const law = state.politics?.laws?.economy;
    if (law === "planned") return reformed;
    if (law === "mixed") return Math.min(0.4, reformed);
    if (law === "market") return 0;
  }
  const own = state.planned ? (state.planned[tag] ?? 0) : (PLANNED_START[state.scenarioId]?.[tag] ?? 0);
  return round2(own * reformed);
}

/**
 * A government other than the player's sets out on a market course (engine/policies.ts). The party that ran the plan,
 * still in power, frees it by degrees (PARTY_EASE toward PARTY_FLOOR, easePlans, China after 1979); any other
 * government – a new one after the old regime fell – frees MARKET_FREED of what its plan still held at once (Russia in
 * 1992, Poland in 1990). Not a union's centre: its market course is the union's economic reform (engine/republics.ts
 * castUnions), which plannedness counts already.
 */
export function freeMarket(next: GameState, tag: string): void {
  if (next.unions?.some((u) => u.union === tag && !u.end)) return;
  const planned = plansOf(next);
  const was = planned[tag] ?? 0;
  if (was <= 0) return;
  if (next.countries[tag]?.domestic?.regime === "party") {
    if (was > PARTY_FLOOR) next.easing = { ...next.easing, [tag]: next.easing?.[tag] ?? next.date };
    return;
  }
  next.planned = { ...planned, [tag]: round2(was * (1 - MARKET_FREED)) };
  if (next.easing?.[tag]) {
    const rest = { ...next.easing };
    delete rest[tag];
    next.easing = Object.keys(rest).length ? rest : undefined;
  }
}

/**
 * A party's market course eases its plan each turn (freeMarket): PARTY_EASE a year of what lies above PARTY_FLOOR, while
 * the party holds power. Its fall ends the course – the new government's own decides – and so does the floor reached.
 * Mutates `next`.
 */
export function easePlans(next: GameState, years: number): void {
  if (!next.easing || years <= 0) return;
  const planned = { ...plansOf(next) };
  const easing: Record<string, string> = {};
  for (const [tag, since] of Object.entries(next.easing)) {
    const c = next.countries[tag];
    const was = planned[tag] ?? 0;
    if (!c || c.dormant || tag === next.player || c.domestic?.regime !== "party" || was <= PARTY_FLOOR + 0.005) continue;
    planned[tag] = round4(PARTY_FLOOR + (was - PARTY_FLOOR) * Math.exp(-PARTY_EASE * years));
    easing[tag] = since;
  }
  next.planned = planned;
  next.easing = Object.keys(easing).length ? easing : undefined;
}

/**
 * Republics that leave a union, or inherit it, take its plan as it stands: its reform, or the player's law where it was the
 * player's. Writes a copy: a save mended in place shares its record with the save it was read from (union.ts
 * mendBrokenUnions; from the PM's review of 16 November, L1).
 */
export function planAsUnion(next: GameState, union: string, tags: Iterable<string>): void {
  const value = plannedness(next, union);
  const planned = { ...plansOf(next) };
  let changed = false;
  for (const tag of tags) {
    if (tag === union || planned[tag] === value) continue;
    planned[tag] = value;
    changed = true;
  }
  if (changed || !next.planned) next.planned = planned;
}
