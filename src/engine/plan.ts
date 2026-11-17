import { PLANNED_START } from "./scenarios/planned";
import type { GameState, UnionMovements } from "./types";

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

/** The share of a plan's prices a reform frees when it begins (the Soviet price reform of April 1991, Gaidar's of January 1992). */
export const REFORM_FREED = 0.6;

const round2 = (v: number) => Math.round(v * 100) / 100;

type PlanState = Pick<GameState, "countries" | "player" | "scenarioId"> & {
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
 * A government other than the player's sets out on a market course (engine/policies.ts): it frees REFORM_FREED of what
 * its plan still held. Not a union's centre: its market course is the union's economic reform (engine/republics.ts
 * castUnions), which plannedness counts already.
 */
export function freeMarket(next: GameState, tag: string): void {
  if (next.unions?.some((u) => u.union === tag && !u.end)) return;
  const planned = plansOf(next);
  const was = planned[tag] ?? 0;
  if (was <= 0) return;
  next.planned = { ...planned, [tag]: round2(was * (1 - REFORM_FREED)) };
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
