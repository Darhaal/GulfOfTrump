import type { Aim, GameState, ResearchDirection, Strategy, StrategyKind } from "./types";

/**
 * What a country's strategies (engine/strategy.ts) ask of the rest of the
 * engine, read off the strategies as they are kept: the aims they put into
 * every government's course, how they weigh on a plan of war, on the yards,
 * on the atomic work, on how a neighbour is seen. A leaf module – nothing
 * but the types – so the courses, the plans, the arsenals and the atom can
 * read it without the strategies' own imports.
 */

/**
 * How a strategy is kept. A line is held for as long as the state stands
 * (neutrality, an empire, a rival in check): it is never done, only held,
 * threatened or failing. A goal ends when it is reached (land taken back, a
 * coast, an income). A project goes by stages, and what a state may do for
 * it depends on the stage (a nation under one flag, the bomb).
 */
export type StrategyNature = "standing" | "finite" | "staged";

export const NATURE: Record<StrategyKind, StrategyNature> = {
  reunify: "staged",
  deterrent: "staged",
  reclaim: "finite",
  unite: "finite",
  expansion: "finite",
  sea: "finite",
  industry: "finite",
  straits: "standing",
  survival: "standing",
  contain: "standing",
  neutrality: "standing",
  sphere: "standing",
  empire: "standing",
  autarky: "standing",
};

/** A strategy's place in what a country wants: something to reach, a line to keep, or how it means to live. */
export type StrategyRole = "goal" | "stance" | "economy";

export const ROLE: Record<StrategyKind, StrategyRole> = {
  reunify: "goal",
  reclaim: "goal",
  unite: "goal",
  expansion: "goal",
  straits: "goal",
  deterrent: "goal",
  sea: "goal",
  survival: "stance",
  contain: "stance",
  neutrality: "stance",
  sphere: "stance",
  empire: "stance",
  industry: "economy",
  autarky: "economy",
};

/**
 * The stages of a project, in order. A nation under one flag: the forces to
 * do it (an army that outweighs the other half's and, over a sea, the ships
 * to carry it), then the other half left without a great power behind it,
 * then the taking. The bomb: the atomic programme's own stages
 * (engine/atom.ts).
 */
export const STAGES: Partial<Record<StrategyKind, readonly string[]>> = {
  reunify: ["forces", "isolate", "take"],
  deterrent: ["reactor", "material", "device", "test"],
};

/** A country's strategies weigh by their place: the first is what it will pay most for. */
const PRIORITY = [1, 0.6, 0.35];
export const weightAt = (index: number): number => PRIORITY[Math.min(Math.max(0, index), PRIORITY.length - 1)];

/** How a line kept by being held stands, from its measure: at 60 and over it holds, under 30 it is failing. */
export type Standing = "held" | "threatened" | "failing";
export const HELD = 60;
export const FAILING = 30;
export const standingOf = (progress: number): Standing => (progress >= HELD ? "held" : progress >= FAILING ? "threatened" : "failing");

/** What a card calls each: the first goal is the main one. */
export type StrategyLabel = "main" | "goal" | "stance" | "economy";
export function labelOf(strategies: readonly Strategy[], index: number): StrategyLabel {
  const role = ROLE[strategies[index].kind];
  if (role !== "goal") return role;
  return strategies.findIndex((s) => ROLE[s.kind] === "goal") === index ? "main" : "goal";
}

/** Whether a strategy means land taken by force from its target, as it stands now. */
export function seeksForce(s: Strategy): boolean {
  if (!s.target) return false;
  if (s.kind === "reunify" || s.kind === "reclaim" || s.kind === "unite" || s.kind === "expansion" || s.kind === "sea") return true;
  // The straits: passage is enough while it is free; closed or in doubt, the holder's land is the aim.
  return s.kind === "straits" && s.progress < HELD;
}

/** How much each of these holds a government back from a war of its own choosing, at full weight. */
const PEACE: Partial<Record<StrategyKind, number>> = { neutrality: 0.8, survival: 0.4, industry: 0.4, autarky: 0.2 };

/** A line already lost holds nobody back: a neutral at war is not kept out of it by its neutrality. */
const wantsPeace = (s: Strategy): number => (NATURE[s.kind] === "standing" && s.progress < FAILING ? 0 : (PEACE[s.kind] ?? 0));

/** Two strategies no state holds at once: who stays out of the world's quarrels keeps no rival in check and takes no neighbour's land. */
const CLASH: [StrategyKind, StrategyKind][] = [
  ["neutrality", "contain"],
  ["neutrality", "sphere"],
  ["neutrality", "expansion"],
  ["neutrality", "unite"],
  ["neutrality", "straits"],
  ["neutrality", "sea"],
  ["industry", "autarky"],
];
export const clashes = (a: StrategyKind, b: StrategyKind): boolean => CLASH.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** Money to the army, and money to the works: asked for at once, they pull apart. */
const ARMS: readonly StrategyKind[] = ["reunify", "reclaim", "unite", "expansion", "contain", "survival", "empire"];
const WORKS: readonly StrategyKind[] = ["industry", "autarky"];

/**
 * Where a country's strategies pull against each other, by their places in
 * its list: one that wants land by force and one that wants peace (the war
 * is the less likely the higher the peaceful one stands), or the army's
 * money and industry's (each gets its share by its place).
 */
export function tensions(strategies: readonly Strategy[] | undefined): { a: number; b: number; over: "peace" | "money" }[] {
  const out: { a: number; b: number; over: "peace" | "money" }[] = [];
  const list = strategies ?? [];
  for (let a = 0; a < list.length; a++) {
    for (let b = a + 1; b < list.length; b++) {
      const [x, y] = [list[a], list[b]];
      if ((seeksForce(x) && wantsPeace(y) > 0) || (seeksForce(y) && wantsPeace(x) > 0)) out.push({ a, b, over: "peace" });
      else if ((ARMS.includes(x.kind) && WORKS.includes(y.kind)) || (ARMS.includes(y.kind) && WORKS.includes(x.kind))) out.push({ a, b, over: "money" });
    }
  }
  return out;
}

/**
 * The aims a country's strategies put into every government's course
 * (engine/relations.ts refreshCourses): what it is after for decades does
 * not leave with a cabinet. A claim to take land back weighs what its ground
 * does (`ground`: the land of its own the target holds, or the fading claim
 * on land ceded by a peace, engine/relations.ts settledClaim) – nothing once
 * the ground is gone; a nation's reunion keeps its weight. Each is marked as
 * the strategy's own (Aim.strategy): it stands while the strategy does and is
 * never a reason to choose it again.
 */
export function strategyAims(strategies: readonly Strategy[] | undefined, ground?: (target: string) => number): Aim[] {
  const out: Aim[] = [];
  for (const s of strategies ?? []) {
    if (!s.target) continue;
    if (s.kind === "reunify") out.push({ kind: "reclaim", target: s.target, weight: 85, seeded: true, strategy: true });
    else if (s.kind === "reclaim") {
      const weight = ground?.(s.target) ?? 0;
      if (weight > 0) out.push({ kind: "reclaim", target: s.target, weight, seeded: true, strategy: true });
    }
    else if (s.kind === "unite" || s.kind === "expansion") out.push({ kind: "expand", target: s.target, weight: 70, seeded: true, strategy: true });
    else if (s.kind === "straits" && seeksForce(s)) out.push({ kind: "expand", target: s.target, weight: 60, seeded: true, strategy: true });
    else if (s.kind === "sea") out.push({ kind: "expand", target: s.target, weight: 45, seeded: true, strategy: true });
    else if (s.kind === "contain") out.push({ kind: "security", target: s.target, weight: 70, seeded: true, strategy: true });
  }
  return out;
}

/**
 * How a country's strategies weigh on a war of its own choosing against
 * `target` (engine/intentions.ts): the rate of the plan is multiplied by
 * this. Nothing where a project against the target is still gathering its
 * forces – a state does not start what it knows it cannot finish. More
 * where the target is what it is after, by that strategy's place. Less for
 * every strategy that wants peace, by its place: fully where it stands
 * above the one that wants the war, by half where it stands below.
 */
export function warWill(strategies: readonly Strategy[] | undefined, target: string): number {
  const list = strategies ?? [];
  if (!list.length) return 1;
  let force = 0;
  for (const [i, s] of list.entries()) {
    if (s.target !== target || !seeksForce(s)) continue;
    if (s.kind === "reunify" && (s.stage ?? 0) === 0) return 0;
    force = Math.max(force, weightAt(i));
  }
  let will = force > 0 ? 1 + 0.5 * force : 1;
  for (const [i, s] of list.entries()) {
    const brake = wantsPeace(s);
    if (!brake) continue;
    const w = weightAt(i);
    will *= 1 - brake * w * (force >= w ? 0.5 : 1);
  }
  return Math.max(0.05, will);
}

/** Whether it stays out of others' wars and blocs by choice, while that line holds at all. */
export const keepsOut = (strategies: readonly Strategy[] | undefined): boolean => (strategies ?? []).some((s) => s.kind === "neutrality" && s.progress >= FAILING);

/**
 * How much more hostile a country's strategies make another look to it
 * (engine/relations.ts): the rival it holds in check, and the great power
 * that stands behind what it wants.
 */
export function strategyHostility(strategies: readonly Strategy[] | undefined, other: string): number {
  let h = 0;
  for (const [i, s] of (strategies ?? []).entries()) {
    if (s.kind === "contain" && s.target === other) h += 0.3 * weightAt(i);
    if (s.guard === other) h += 0.25 * weightAt(i);
  }
  return h;
}

/** How much a country's strategies alarm the one they aim at: an aim held for decades is no secret. */
export function strategyMenace(strategies: readonly Strategy[] | undefined, against: string): number {
  let h = 0;
  for (const [i, s] of (strategies ?? []).entries()) if (s.target === against && seeksForce(s)) h = Math.max(h, 0.3 * weightAt(i));
  return h;
}

/** A following of its own: how much it makes of another great power's following, by its place. */
export function sphereWeight(strategies: readonly Strategy[] | undefined): number {
  const i = (strategies ?? []).findIndex((s) => s.kind === "sphere");
  return i < 0 ? 0 : 0.15 * weightAt(i);
}

/** What each strategy leans a country's research on, at full weight: the fields its laboratories are told to serve first. */
const LEANS: Partial<Record<StrategyKind, Partial<Record<ResearchDirection, number>>>> = {
  industry: { industry: 0.15, communications: 0.05 },
  autarky: { industry: 0.1, agriculture: 0.1 },
  deterrent: { strategic: 0.15, science: 0.05 },
  survival: { military: 0.05, strategic: 0.05 },
  contain: { military: 0.08 },
  reunify: { military: 0.08 },
  reclaim: { military: 0.05 },
  unite: { military: 0.05 },
  expansion: { military: 0.08 },
};

/** The pace of a country's knowledge in a direction, multiplied by what its strategies lean on (engine/technology.ts). */
export function researchLean(strategies: readonly Strategy[] | undefined, direction: ResearchDirection): number {
  let lean = 1;
  for (const [i, s] of (strategies ?? []).entries()) lean += (LEANS[s.kind]?.[direction] ?? 0) * weightAt(i);
  return lean;
}

/** The yards' share of the arms money, multiplied: ships laid down for a goal over the sea (engine/arsenal.ts production). */
export const shipsPush = (strategies: readonly Strategy[] | undefined): number => 1 + (strategies ?? []).reduce((sum, s) => sum + (s.effort?.ships ?? 0), 0);

/** The atomic programme's pace, multiplied: the bomb as a strategy, or as a regime's insurance (engine/atom.ts atomRate). */
export function atomPush(strategies: readonly Strategy[] | undefined): number {
  let push = 1;
  for (const [i, s] of (strategies ?? []).entries()) {
    if (s.kind === "deterrent") push += 0.25 * weightAt(i);
    if (s.kind === "survival") push += 0.1 * weightAt(i);
  }
  return push;
}

/** The Bosphorus and the Dardanelles on the map: both shores of the one, and the other. */
export const STRAITS = ["tr-istanbul", "tr-istanbul-p2", "tr-canakkale"];

export interface Known {
  kind: StrategyKind;
  target?: string;
  /** The provinces it is about. */
  where?: string[];
  /** Or the target's provinces that lie in these countries of today: a nation's kin under another state. */
  lands?: string[];
}

/**
 * What the map and the books cannot say and history can: the strategies a date's country is known by, most pressing
 * first. Russia had coasts enough and wanted the Straits open to its grain and its fleet; Serbia wanted the South
 * Slavs of the Habsburg lands, not a strip of them; Vienna and the Porte fought first of all to stay whole; the
 * United States of 1914 and 1939 kept out of Europe's quarrels by choice, not by treaty. Added to what the engine
 * reads off the world, ahead of it – a short list, not a strategy written for every country.
 */
export const KNOWN: Partial<Record<string, Record<string, Known[]>>> = {
  "1914": {
    russia: [{ kind: "straits", target: "ottoman", where: STRAITS }],
    serbia: [{ kind: "unite", target: "austria-hungary", lands: ["BIH", "HRV", "SVN", "SRB", "MNE"] }],
    "austria-hungary": [{ kind: "survival" }, { kind: "contain", target: "serbia" }],
    ottoman: [{ kind: "survival" }],
    usa: [{ kind: "neutrality" }],
  },
  "1933": { usa: [{ kind: "neutrality" }], ussr: [{ kind: "industry" }], germany: [{ kind: "autarky" }], japan: [{ kind: "autarky" }] },
  "1939": {
    usa: [{ kind: "neutrality" }],
    germany: [{ kind: "expansion", target: "ussr" }, { kind: "autarky" }],
    japan: [{ kind: "autarky" }],
    ussr: [{ kind: "industry" }],
    france: [{ kind: "contain", target: "germany" }],
  },
  "2022": { iran: [{ kind: "survival" }], "north-korea": [{ kind: "survival" }] },
};

/** Whether history's own table gave the country this strategy: such a one is not dropped because the world no longer reads it. */
export const isKnown = (state: Pick<GameState, "scenarioId">, tag: string, s: Pick<Strategy, "kind" | "how">): boolean => s.how === "start" && Boolean(KNOWN[state.scenarioId]?.[tag]?.some((k) => k.kind === s.kind));

/**
 * Whether a strategy still stands for the turn's aims and war plans: an expansion only while a government of the country
 * wants the land of its own accord – an expand aim of its course, not one a strategy wrote – or history's table gave it.
 * A peace or a new regime clears that aim at once (engine/relations.ts learnFromTurn, newGovernments); the strategy
 * itself ends at the turn's close (engine/strategy.ts advanceStrategies), and until then neither its echo in the course
 * (relations.ts refreshCourses) nor its weight on a war (intentions.ts warWill) outlives the aim.
 */
export function wantedStill(state: Pick<GameState, "scenarioId">, tag: string, s: Pick<Strategy, "kind" | "how" | "target">, aims: readonly Aim[]): boolean {
  return s.kind !== "expansion" || isKnown(state, tag, s) || aims.some((a) => a.kind === "expand" && a.target === s.target && !a.strategy);
}
