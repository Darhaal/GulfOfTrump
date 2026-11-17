import { figuresOn } from "./figures";
import { knownById } from "./people";
import { VENUE_NAMES, seatOf } from "./scenarios/venues";
import { lensOf, mediatorOf } from "./standoffs";
import { en } from "./text";
import type { GameState, Plan, ScenarioId } from "./types";

/**
 * Mediation as a step of its own. A mediator (engine/standoffs.ts mediatorOf:
 * a great power, a bloc's leader or a neutral state neither side distrusts,
 * standing by neither)
 * already brings crisis talks about and makes the other side readier to
 * accept; now it shows. When talks that would defuse a crisis open, or a
 * government at war asks for peace, the mediator is named on the plan with
 * its envoy – its foreign minister of the date, while still in office – and
 * the city of the conference, its own seat or the one it lends for talks
 * (scenarios/venues.ts). The envoy shuttles while the plan is prepared; the
 * conference meets when it reaches action, and the accord or the peace is
 * signed there. It changes no odds: the talks' and the peace's dice are the
 * same as before, and the player's own talks and peace stay the player's.
 */

/** How many years after the start date the foreign minister of that date is taken to be still in office. */
const ENVOY_YEARS = 3;

/** Talks opened to defuse a crisis: their origin is the war plan, not an incident ("i12-1") or an act of aggression ("g12-1"). */
const crisisTalks = (p: Pick<Plan, "kind" | "origin">) => p.kind === "talks" && Boolean(p.origin) && !/^[ig]\d/.test(p.origin!);

/** The mediator's envoy: its foreign minister of the start date, alive and within a few years of it. */
export function envoyOf(state: Pick<GameState, "scenarioId" | "date">, tag: string): string | undefined {
  const year = Number(state.date.slice(0, 4));
  if (!Number.isFinite(year) || year - Number(state.scenarioId) >= ENVOY_YEARS) return undefined;
  for (const person of figuresOn(state.scenarioId as ScenarioId, tag, "foreign")) {
    const known = knownById(person.id);
    if (known && (known.died === undefined || known.died >= year)) return person.id;
  }
  return undefined;
}

/**
 * Names the mediator, its envoy and the conference's city on talks that would
 * defuse a crisis or on a request for peace between two computer governments.
 * Mutates the plan; a fresh lens, so the turn's cached reading of the world is
 * not taken earlier than it would be.
 */
export function mediate(state: GameState, plan: Plan, power?: Map<string, number>): void {
  if (plan.mediator || !plan.target || plan.by === state.player || plan.target === state.player) return;
  if (!crisisTalks(plan) && plan.kind !== "peace") return;
  if (plan.kind === "peace" && (state.civilWars ?? []).some((cw) => !cw.end && cw.war === plan.war)) return;
  const m = mediatorOf(lensOf(state, power), plan.by, plan.target);
  if (!m) return;
  plan.mediator = m.tag;
  const envoy = envoyOf(state, m.tag);
  if (envoy) plan.envoy = envoy;
  const venue = seatOf(m.tag, Number(state.date.slice(0, 4)));
  if (venue) plan.venue = venue;
}

/** The mediations under way, for the game master: who brokers between whom, the envoy, the city. Already applied. */
export function describeMediation(state: GameState, name: (tag: string) => string): string[] {
  const live = (state.plans ?? []).filter((p) => !p.end && p.mediator && p.target);
  if (!live.length) return [];
  const lines = live.slice(0, 8).map((p) => {
    const envoy = p.envoy ? knownById(p.envoy)?.name.en : undefined;
    const city = p.venue ? en(VENUE_NAMES[p.venue]) : undefined;
    const what = p.kind === "peace" ? "peace" : "talks to end the crisis";
    return `${name(p.mediator!)} [${p.mediator}] mediates ${what} between ${name(p.by)} [${p.by}] and ${name(p.target!)} [${p.target}]${envoy ? `, its envoy ${envoy} shuttling between them` : ""}${city ? `; the conference would meet in ${city}` : ""}`;
  });
  return [`MEDIATION (the engine decides whether the talks succeed; tell the envoys' shuttles and the conference where it matters): ${lines.join("; ")}`];
}
