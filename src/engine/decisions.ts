import { briefTurn } from "./briefing";
import { addStep } from "./calendar";
import { governs } from "./governs";
import { castPlans, planEndText, type PlanChoice } from "./intentions";
import type { Decision } from "./outcome";
import { neighboursOf } from "./provinces";
import type { Correction, GameState, MapRegion } from "./types";

/**
 * The game master's choices at the turn's hot spots (engine/briefing.ts), as the engine's dice take them. The master answers
 * a spot with one of the options the engine priced; the engine checks the answer against the briefing it gave and casts
 * the turn's dice with each choice in place of its own on that spot (engine/intentions.ts castPlans, engine/abroad.ts
 * castAbroad, engine/republics.ts castUnions). A choice that is the engine's own pick changes nothing; a spot the master
 * leaves out keeps the dice. What the engine cannot take comes back next turn as a correction with its reason.
 */

/** A coup abroad that fails, takes power or splits the army. */
export type CoupChoice = "holds" | "falls" | "splits";
/** A vote abroad kept or lost by the government, or put off where the war puts it off. */
export type VoteChoice = "keep" | "lose" | "postpone";
/** A union's republic declares its independence, leaves, or holds back this period. */
export type UnionChoice = "declare" | "leave" | "wait";

/** The choices of a turn by what the dice cast: a plan's id; a government abroad, for its coup and its vote; a republic. */
export interface Choices {
  plans: Map<string, PlanChoice>;
  coups: Map<string, CoupChoice>;
  votes: Map<string, VoteChoice>;
  unions: Map<string, UnionChoice>;
}

/** What the engine takes of the master's decisions this turn, and what it cut. */
export interface Decided {
  choices: Choices;
  corrections: Correction[];
}

const PLAN_CHOICES: readonly string[] = ["go", "stand-down", "hold", "seek-peace", "fight-on", "accept", "refuse"] satisfies PlanChoice[];
const COUP_CHOICES: readonly string[] = ["holds", "falls", "splits"] satisfies CoupChoice[];
const VOTE_CHOICES: readonly string[] = ["keep", "lose", "postpone"] satisfies VoteChoice[];
const UNION_CHOICES: readonly string[] = ["declare", "leave", "wait"] satisfies UnionChoice[];

/** No choices: the dice decide every spot. */
export const noChoices = (): Choices => ({ plans: new Map(), coups: new Map(), votes: new Map(), unions: new Map() });

/**
 * The master's decisions checked against the turn's briefing. A decision stands when it names a spot of this turn that
 * another government decides and one of that spot's options; the first for each spot counts. A decision that is the
 * engine's own pick changes nothing and is not answered. Cut, with its reason: a second decision for a spot, a spot the
 * briefing does not name or that is the player's own, an option the spot does not offer, and a choice where history's
 * days rule the spot (its `history`). Figures are cut where a spot sets none; the choice stands. A plan's choice the
 * engine's bounds leave without effect this period stands too, and the master is told why nothing moved.
 */
export function decide(state: GameState, decisions: readonly Decision[], map: Record<string, MapRegion> | null, stage?: string): Decided {
  const choices = noChoices();
  const corrections: Correction[] = [];
  if (!decisions.length) return { choices, corrections };
  // The spots, their options and the engine's picks: the options' prices are the master's to read, not the check's.
  const spots = new Map(briefTurn(state, map, { prices: false }).spots.map((s) => [s.id, s]));
  const seen = new Set<string>();
  const byPlan = new Map<string, Decision>();
  const cut = (d: Decision, why: string) => corrections.push({ turn: state.turn, ...(stage ? { stage } : {}), spot: d.spot, what: `${d.spot}: ${d.option}`, why });
  for (const d of decisions) {
    if (seen.has(d.spot)) {
      cut(d, "a second decision for the same spot: the first stands");
      continue;
    }
    seen.add(d.spot);
    const s = spots.get(d.spot);
    if (!s) {
      cut(d, "no such spot this turn: the engine's dice decide what happens there");
      continue;
    }
    if (s.own || (s.decides === state.player && governs(state))) {
      cut(d, "the player's own choice: the player's orders decide it");
      continue;
    }
    if (!s.options.some((o) => o.id === d.option)) {
      cut(d, `not one of the spot's options (${s.options.map((o) => o.id).join(", ")}): the engine's pick stands, ${s.assessment.option}`);
      continue;
    }
    // The engine's own pick: its dice already cast it, and nothing changes.
    if (d.option === s.assessment.option) continue;
    if (s.history) {
      cut(d, `history's day holds (${s.history}): the engine's pick stands, ${s.assessment.option}`);
      continue;
    }
    if (d.figures && Object.keys(d.figures).length) cut(d, "this spot takes no figures: the choice stands without them");
    if (s.plan && PLAN_CHOICES.includes(d.option)) {
      choices.plans.set(s.plan, d.option as PlanChoice);
      byPlan.set(s.plan, d);
    } else if (s.kind === "government" && s.id.startsWith("coup:") && COUP_CHOICES.includes(d.option)) choices.coups.set(s.decides, d.option as CoupChoice);
    else if (s.kind === "government" && VOTE_CHOICES.includes(d.option)) choices.votes.set(s.decides, d.option as VoteChoice);
    else if (s.kind === "republic" && UNION_CHOICES.includes(d.option)) choices.unions.set(s.decides, d.option as UnionChoice);
  }
  if (choices.plans.size) {
    // With the map's borders, as the turn casts them (engine/outcome.ts).
    const neighbors = map && neighboursOf(map);
    const dice = new Map(castPlans(state, undefined, { neighbors }).map((m) => [m.plan, m]));
    const to = addStep(state.date, state.step, state.hour);
    for (const m of castPlans(state, choices.plans, { neighbors })) {
      const d = byPlan.get(m.plan);
      if (!d || JSON.stringify(dice.get(m.plan)) !== JSON.stringify(m)) continue;
      cut(
        d,
        m.end
          ? `the plan ends this period whatever the choice: ${planEndText(m.end.why)}`
          : m.passed.at(-1)?.date === to
            ? "the plan reaches its stage only on the period's last day – the choice can move it next turn – and keeps the dice's course"
            : "the plan cannot move so this period – a stage's least time has not run, or the engine holds it back – and keeps the dice's course",
      );
    }
  }
  return { choices, corrections };
}
