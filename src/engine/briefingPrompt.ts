import type { Briefing, Correction, HotSpot } from "./briefing";
import { kindOf, stageFields, turnPlan, WORLD_STAGES, type DecisionStage, type TurnPlan } from "./stages";
import type { GameMode, GameState } from "./types";

/**
 * The master's side of the briefing (engine/briefing.ts; agreed by Ivan and John on 30 November 2026): which decision
 * stage answers which hot spot, how the briefing reads in its prompt, and which of the last turn's corrections it hears.
 * The engine counts and prices, the master chooses, the engine applies the choice within bounds.
 */

/**
 * Most hot spots one request carries, the heaviest and the new first; the rest take the engine's assessment. About 25
 * spots of five lines each keep a request's briefing near 3,000 tokens (agreed with Ivan, 30 November: "~25 a request").
 */
export const SPOTS_PER_REQUEST = 25;

/** New spots first, then the standing ones; within each, the heavier first (plan idea 5). */
export const spotOrder = (a: HotSpot, b: HotSpot) => Number(b.new) - Number(a.new) || b.weight - a.weight || a.id.localeCompare(b.id);

/** The state a turn's plan and its spots' stages are read from: the wars, and the plans behind the plan spots. */
type Planned = Pick<GameState, "player" | "wars"> & Partial<Pick<GameState, "plans">>;

/**
 * A spot in one of the player's wars, which the army stage answers when the player is at war: a peace in it (a civil
 * war too), a government making ready to attack the player, or one about to join a war the player fights, on either
 * side – what it decides moves the player's fronts (engine/briefing.ts planSpot, peaceSpot).
 */
function ownWar(state: Planned, spot: HotSpot): boolean {
  const fights = (id: string | undefined) => {
    const war = id ? state.wars.find((w) => w.id === id) : undefined;
    return Boolean(war && (war.attackers.includes(state.player) || war.defenders.includes(state.player)));
  };
  if (!state.wars.some((w) => fights(w.id))) return false;
  if (spot.id.startsWith("war:")) return fights(spot.id.slice(4));
  if (!spot.id.startsWith("plan:")) return false;
  const plan = state.plans?.find((p) => p.id === spot.id.slice(5));
  return Boolean(plan && ((plan.kind === "war" && plan.target === state.player) || (plan.kind === "join" && fights(plan.war))));
}

/**
 * The spots the master answers: not the player's own, which its orders decide (engine/briefing.ts `own`). A vote and a
 * coup abroad are asked since they carry their odds (Ivan's 0ec64ad5; the PM's gate lifted, 30 November 2026).
 */
const theirs = (briefing: Briefing) => briefing.spots.filter((s) => !s.own);

/** How many regional requests the world's spots need: one per SPOTS_PER_REQUEST, one to four. */
export function worldGroups(state: Planned, briefing: Briefing): number {
  const world = theirs(briefing).filter((s) => !ownWar(state, s)).length;
  return Math.max(1, Math.min(WORLD_STAGES.length, Math.ceil(world / SPOTS_PER_REQUEST)));
}

/** The turn's stages, the world split by the briefing's regions. The client and the server plan the same way. */
export const planTurn = (state: Planned, briefing: Briefing): TurnPlan => turnPlan(state, worldGroups(state, briefing));

/** Each decision stage's spots, and how many of its spots were left to the engine's assessment. */
export interface StageSpots {
  spots: Partial<Record<DecisionStage, HotSpot[]>>;
  left: Partial<Record<DecisionStage, number>>;
}

/**
 * Who answers which spot: the player's wars (their peace, an attack on the player, a government joining them) go to the army stage when there is one; the rest to the world's
 * requests, a region whole where it fits (a front's two sides in one request), its heaviest region to the lightest
 * request; a region larger than one request is cut in pieces first. Each request keeps SPOTS_PER_REQUEST at most.
 */
export function spotsByStage(state: Planned, briefing: Briefing, plan: TurnPlan): StageSpots {
  const worlds = plan.decisions.filter((s) => (WORLD_STAGES as readonly string[]).includes(s));
  const army = plan.decisions.includes("army");
  const spots: StageSpots["spots"] = {};
  const left: StageSpots["left"] = {};
  const take = (stage: DecisionStage, list: HotSpot[]) => {
    const all = [...(spots[stage] ?? []), ...list].sort(spotOrder);
    spots[stage] = all.slice(0, SPOTS_PER_REQUEST);
    if (all.length > SPOTS_PER_REQUEST) left[stage] = all.length - SPOTS_PER_REQUEST;
  };
  const answered = theirs(briefing);
  const others = answered.filter((s) => !(army && ownWar(state, s)));
  if (army) take("army", answered.filter((s) => ownWar(state, s)));
  if (!worlds.length) return { spots, left };
  // A region whole where it fits, in pieces where it does not; the largest piece first, to the request with the fewest.
  const byRegion = new Map<string, HotSpot[]>();
  for (const s of [...others].sort(spotOrder)) byRegion.set(s.region, [...(byRegion.get(s.region) ?? []), s]);
  const pieces = [...byRegion.values()]
    .flatMap((list) => Array.from({ length: Math.ceil(list.length / SPOTS_PER_REQUEST) }, (_, i) => list.slice(i * SPOTS_PER_REQUEST, (i + 1) * SPOTS_PER_REQUEST)))
    .sort((a, b) => b.reduce((n, s) => n + s.weight, 0) - a.reduce((n, s) => n + s.weight, 0) || b.length - a.length);
  const load = new Map<DecisionStage, number>(worlds.map((w) => [w, 0]));
  for (const piece of pieces) {
    const room = worlds.filter((w) => load.get(w)! + piece.length <= SPOTS_PER_REQUEST);
    const to = (room.length ? room : worlds).reduce((a, b) => (load.get(b)! < load.get(a)! ? b : a));
    load.set(to, load.get(to)! + piece.length);
    take(to, piece);
  }
  return { spots, left };
}

/**
 * The stage that hears a correction of the last turn: the one that answers its spot this turn, else the stage it came
 * from (a drop of other governments' lines is the world's, engine/outcome.ts keeper), else the first that writes its
 * field (the player's wars, then its acts abroad), else the world. The text hears none: the story never says what the
 * engine refused (round 3).
 */
function correctionStage(c: Correction, plan: TurnPlan, held: Map<string, DecisionStage>): DecisionStage {
  if (c.spot && held.has(c.spot)) return held.get(c.spot)!;
  const from = plan.decisions.find((s) => s === c.stage);
  if (from) return from;
  if (c.field) {
    const writer = plan.decisions.find((s) => stageFields(s).includes(c.field!));
    if (writer) return writer;
  }
  if (c.stage && kindOf(c.stage as DecisionStage) === "home") return plan.decisions.find((s) => kindOf(s) === "home") ?? "world";
  return "world";
}

/** The last turn's corrections one stage hears. */
export function correctionsFor(stage: DecisionStage, briefing: Briefing, plan: TurnPlan, assigned: StageSpots): Correction[] {
  const held = new Map<string, DecisionStage>();
  for (const [s, list] of Object.entries(assigned.spots) as [DecisionStage, HotSpot[]][]) for (const spot of list) held.set(spot.id, s);
  return briefing.corrections.filter((c) => correctionStage(c, plan, held) === stage);
}

/** One spot's figures a choice may set, "share 0–40". */
const bounds = (b?: Record<string, [number, number]>) => (b && Object.keys(b).length ? ` (figures: ${Object.entries(b).map(([k, [lo, hi]]) => `${k} ${lo}–${hi}`).join(", ")})` : "");

/** One hot spot as the master reads it: who decides, the state and trend, the priced options, the engine's pick. */
function describeSpot(spot: HotSpot): string[] {
  return [
    `- ${spot.new ? "[new] " : ""}${spot.id} | ${spot.decides} decides | ${spot.region}`,
    ...spot.state.map((l) => `  ${l}`),
    `  options: ${spot.options.map((o) => `${o.id} – ${o.line}${bounds(o.bounds)}`).join(" | ")}`,
    `  engine's assessment: ${spot.assessment.option} – ${spot.assessment.why}`,
    ...(spot.leader ? [`  leader: ${spot.leader}`] : []),
    // Where history holds the spot to its day the engine cuts any other choice (engine/decisions.ts), in either mode: an
    // eve's war is held in a free game too. So the master hears it wherever it is set, and need not answer it.
    ...(spot.history ? [`  held by history (${spot.history}): the engine's pick stands`] : []),
  ];
}

/**
 * The briefing in one decision stage's prompt: its hot spots (new first), how many more the engine decides, how far the
 * world has left history, and what the engine changed of the last turn's answers and why. Nothing when it has none.
 * How far the world has left history goes, on history's course, to the world's first request, which writes the world's
 * events, and to every request that answers spots, since each leans on history's choice only where the world still
 * follows it (BRIEFING_RULE).
 */
export function describeBriefing(state: Pick<GameState, "mode">, stage: DecisionStage, briefing: Briefing, assigned: StageSpots, corrections: Correction[]): string[] {
  const mode = state.mode ?? "historical";
  const spots = assigned.spots[stage] ?? [];
  const left = assigned.left[stage] ?? 0;
  const lines: string[] = [];
  if (spots.length) {
    lines.push("", "HOT SPOTS – choices other governments make this period, the new first (spot | who decides | region):", ...spots.flatMap((s) => describeSpot(s)));
    if (left) lines.push(`- ${left} more spots of less weight take the engine's assessment this period.`);
  }
  if (mode === "historical" && briefing.divergence && (stage === "world" || spots.length)) {
    lines.push("", `HOW FAR THE WORLD HAS LEFT HISTORY: ${briefing.divergence.score}/100`, ...briefing.divergence.lines.map((l) => `- ${l}`));
  }
  if (corrections.length) {
    lines.push(
      "",
      "LAST PERIOD'S CORRECTIONS – what the engine changed of your answers and why; do not propose them again:",
      ...corrections.map((c) => `- ${[c.spot, c.field].filter(Boolean).join(" ") || "answer"}: ${c.what} – ${c.why}`),
    );
  }
  return lines;
}

/** The rule for a stage that has hot spots: decide as that government would, one decision per spot, with its cause. */
export const BRIEFING_RULE = (mode: GameMode) =>
  `- HOT SPOTS below are the choices other governments face this period, counted and priced by the engine. Decide each as that government would – its leader, its means, the moment${mode === "historical" ? ", and history's own choice where the player has not changed the situation" : ""}. Answer every spot in "decisions": an option's id, or "own" with its figures inside the bounds given, and the cause in one sentence. The engine applies the choice: tell it in the news where it matters, and do not write it again in other fields. A spot you leave out takes the engine's assessment; leave out one held by history.`;

/** The answer's line for the decisions. */
export const DECISIONS_SHAPE = `"decisions": [{ "spot": "spot-id", "option": "option-id|own", "figures": { "name": 0 }, "cause": "one sentence" }]`;
