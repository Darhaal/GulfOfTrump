import { enemiesOf, isMilitary, warBetween } from "./relations";
import { NEUTRAL, type NeutralSeed } from "./scenarios/intentions";
import type { GameState } from "./types";

/**
 * Neutral states (scenarios/intentions.ts NEUTRAL): Switzerland always,
 * Sweden, Ireland, Austria from 1955, Finland in the Cold War and the rest
 * as each date had them. A neutral is offered no bloc and plans none, is
 * called into no war by treaty or opportunity and joins none as a vulture,
 * and plans a war only on an attacker on its soil; it still sanctions and
 * votes at the world body (Switzerland joined the sanctions of 2022).
 * Neutrality ends when the state is drawn into a war or joins a military
 * alliance – by history's plan, or under a grave alarm of its own
 * (engine/intentions.ts). The player's government keeps its own alignment.
 *
 * A neutrality a date saw begin or end did so on history's day, in the
 * historical mode only (the PM's review H4): it begins for a government free
 * to proclaim it – standing on its own, not a republic waiting inside its
 * union, nor in exile – while the powers it `needs` are at peace with each
 * other (Austria's four); it ends on its day while the enemy it was given up
 * `against` still fights (Turkey's of 1945). In the free mode such days are
 * not the world's: a state neutral on the start date stays so until war or an
 * alliance ends it, one that was not does not become so.
 */

type NeutralReader = Pick<GameState, "scenarioId" | "date" | "player" | "alliances" | "wars" | "mode" | "countries">;

/** Whether a neutrality a date saw begin or end holds now, by its days and the state of the world. */
function bySeed(state: NeutralReader, seed: NeutralSeed): boolean {
  const historical = state.mode === "historical";
  if (seed.from) {
    if (!historical || state.date < seed.from) return false;
    const c = state.countries[seed.tag];
    if (!c || c.dormant || c.exile) return false;
    const needs = seed.needs ?? [];
    if (needs.some((a, i) => needs.slice(i + 1).some((b) => warBetween(state, a, b)))) return false;
  }
  if (seed.until && historical && state.date >= seed.until && (!seed.against || enemiesOf(state, seed.against).size > 0)) return false;
  return true;
}

/** Whether a government is neutral now. */
export function isNeutral(state: NeutralReader, tag: string): boolean {
  if (tag === state.player) return false;
  const seed = NEUTRAL[state.scenarioId]?.find((s) => s.tag === tag);
  if (!seed || !bySeed(state, seed)) return false;
  // A neutral at war is a belligerent; one in a military alliance has given its neutrality up.
  if (enemiesOf(state, tag).size > 0) return false;
  return !state.alliances.some((a) => isMilitary(a) && a.members.includes(tag));
}

/** The neutral states of the moment: the honest brokers a crisis may turn to (engine/standoffs.ts mediatorOf). */
export function neutralsNow(state: NeutralReader): string[] {
  return (NEUTRAL[state.scenarioId] ?? []).map((s) => s.tag).filter((tag) => isNeutral(state, tag));
}

/** Whether a country holds any of a neutral's land: the only enemy a neutral plans a war on. */
export function onItsSoil(state: Pick<GameState, "regions">, neutral: string, enemy: string): boolean {
  return Object.values(state.regions).some((r) => r.owner === neutral && (r.controller === enemy || r.contested === enemy));
}
