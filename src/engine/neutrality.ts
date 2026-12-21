import { enemiesOf, isMilitary, nextInLine, warBetween } from "./relations";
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

/**
 * Whether a neutral may arm a side while it stays out, by history's day (NeutralSeed.aidFrom) in the historical mode:
 * America's Lend-Lease from 11 March 1941 (https://en.wikipedia.org/wiki/Lend-Lease). In the free mode a neutral gives
 * to the victim of an attacker that threatens it as the next in line (relations.ts nextInLine), for its own reasons –
 * Sweden and Finland, Russia's outnumbered neighbours, armed Ukraine within days of the invasion (the decisions
 * scenarios/intentions.ts NEUTRAL dates); otherwise it gives none until war or an alliance ends its neutrality.
 */
export function neutralGives(state: NeutralReader, tag: string, against?: string): boolean {
  if (state.mode !== "historical") return Boolean(against && nextInLine(state, tag, against));
  const seed = NEUTRAL[state.scenarioId]?.find((s) => s.tag === tag);
  return Boolean(seed?.aidFrom && state.date >= seed.aidFrom);
}

/**
 * Whether a neutral is barred by its own law from arming either side yet: one with a day it began to (America before
 * Lend-Lease), not before that day. Other neutrals answer an aggression as any state may – Sweden armed Finland in the
 * Winter War while staying out of it (https://en.wikipedia.org/wiki/Sweden_during_World_War_II).
 */
export function armsBarred(state: NeutralReader, tag: string, against?: string): boolean {
  if (refusesAid(state, tag)) return true;
  if (ARMS_LAWS.some((l) => l.tag === tag && l.from <= state.date && !(l.until && l.until <= state.date))) return true;
  const seed = NEUTRAL[state.scenarioId]?.find((s) => s.tag === tag);
  return Boolean(seed?.aidFrom) && isNeutral(state, tag) && !neutralGives(state, tag, against);
}

/**
 * A state's own law that barred it from arming a party to a war, neutral or not, from and until a day, each with its source:
 * it may still give money (engine/aid.ts).
 */
const ARMS_LAWS: readonly { tag: string; from: string; until?: string; source: string }[] = [
  {
    tag: "japan",
    from: "2014-04-01",
    // Japan sent Ukraine helmets, vests and money from 2022, no weapons, and first eased the rules in December 2023 for
    // licensed Patriot missiles returned to the United States, not for Ukraine.
    source: "Three Principles on Transfer of Defense Equipment and Technology, Cabinet decision of 1 April 2014: no transfer to a party to a conflict",
  },
];

/**
 * Governments that declared they would arm no side of the war at hand and give it no aid of their own, and held to it,
 * from and until a day, each with its source. They give no line and their members' vote for a body's does not count
 * (engine/aid.ts canGive); humanitarian help is not aid here.
 */
const REFUSALS: readonly { tag: string; from: string; until?: string; source: string }[] = [
  {
    tag: "hungary",
    from: "2022-02-28",
    // Kiel's tracker records almost nothing from Hungary but humanitarian help through 2023.
    source: "Hungary's government, 28 February 2022 (Foreign Minister Péter Szijjártó): no weapons for Ukraine and no transit of them across Hungary",
  },
];

/** Whether a government refuses aid of its own to any side (REFUSALS). */
export function refusesAid(state: NeutralReader, tag: string): boolean {
  return REFUSALS.some((r) => r.tag === tag && r.from <= state.date && !(r.until && r.until <= state.date));
}

/**
 * How much less often a government chooses a war on a neutral – to answer an incident or for an aim of its own – than on
 * another state of the same weight: a neutral's land is the world's concern and its violation brings others in (Belgium in
 * 1914), and Germany's plans against Switzerland (Tannenbaum, 1940) stayed on paper. A war history's calendar holds is not
 * braked (engine/incidents.ts, engine/intentions.ts).
 */
export const NEUTRAL_TARGET = 0.2;

/** The neutral states of the moment: the honest brokers a crisis may turn to (engine/standoffs.ts mediatorOf). */
export function neutralsNow(state: NeutralReader): string[] {
  return (NEUTRAL[state.scenarioId] ?? []).map((s) => s.tag).filter((tag) => isNeutral(state, tag));
}

/** Whether a country holds any of a neutral's land: the only enemy a neutral plans a war on. */
export function onItsSoil(state: Pick<GameState, "regions">, neutral: string, enemy: string): boolean {
  return Object.values(state.regions).some((r) => r.owner === neutral && (r.controller === enemy || r.contested === enemy));
}
