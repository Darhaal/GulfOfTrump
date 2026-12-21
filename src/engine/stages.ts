import { z } from "zod";
import { addStep } from "./calendar";
import { MAX_TURN_ORDERS } from "./turnLimits";
import {
  applyOutcome,
  HOME_FIELDS,
  HomeSchema,
  mergeStages,
  sanitizeHome,
  sanitizeStory,
  sanitizeWorld,
  setsPlayerArmy,
  STORY_FIELDS,
  StorySchema,
  WORLD_FIELDS,
  WorldSchema,
  type HomePart,
  type Outcome,
  type RawHome,
  type RawWorld,
  type SanitizeOptions,
  type StoryPart,
  type WorldPart,
} from "./outcome";
import type { StageLog } from "./turnLog";
import type { Paper } from "./paper";
import type { ChronicleEntry, GameState, MapIndex, OrderVerdict } from "./types";

/**
 * A turn written in stages by meaning (docs/master-and-engine-plan.md, round
 * 3): first the decisions, side by side, each a request of its own with only
 * its part of the world and its own rules (engine/stagePrompts.ts), then one
 * text that tells what was decided.
 *
 * The decisions:
 * - army – the player's wars: its fronts, losses, truces and peace;
 * - orders – the player's acts abroad: treaties, blocs, summits, envoys, a war it declares;
 * - world, world-2…world-4 – the other governments, by region on a busy turn, each answering its hot spots;
 * - home – the player's economy and politics on a quiet turn, or politics and economy apart on a busy one.
 *
 * Then text – the headline, the narrative and a verdict on every order, written from the decisions as the engine
 * checked them, so what the story tells is what happens.
 *
 * A decision stage's answer comes back checked against its schema only (raw): the world's answers are sanitized
 * together, once, when the text is asked for, since the engine's own front moves are counted from every transfer
 * the turn makes (outcome.ts sanitizeWorld). The text request merges the raw parts, sanitizes them against the
 * state before the turn, tells them, and returns the three checked parts that become one outcome for applyOutcome.
 * Nothing is applied until then; the engine's dice are drawn from the state before the turn, so every stage reads
 * the same dice. A turn cancelled or cut off keeps the parts that landed (PendingTurn); asked again for the same
 * state and orders, it requests only what is missing.
 */
export const WORLD_STAGES = ["world", "world-2", "world-3", "world-4"] as const;
export const DECISION_STAGES = ["army", "orders", ...WORLD_STAGES, "home", "politics", "economy"] as const;
export type DecisionStage = (typeof DECISION_STAGES)[number];
export const TURN_STAGES = [...DECISION_STAGES, "text"] as const;
export type TurnStage = (typeof TURN_STAGES)[number];

/** Which of the engine's three parts a stage writes, and so which schema and sanitizer read it. */
export type StageKind = "world" | "home" | "text";
export const kindOf = (stage: TurnStage): StageKind => (stage === "text" ? "text" : stage === "home" || stage === "politics" || stage === "economy" ? "home" : "world");

/** Home split on a busy turn: the politics, and the money with the industry. */
const POLITICS_FIELDS = ["politics", "ministries", "officials", "cabinet", "opposition", "figure", "bills", "acts", "protests", "fates", "overthrow", "prisoners", "honours"] as const;
const ECONOMY_FIELDS = ["economy", "trade", "funds", "aid", "space", "energy", "atom", "sport", "arms"] as const;
/** The world's fields each kind of world stage answers with: the player's wars, the player's acts abroad, the others. */
const ARMY_FIELDS = ["events", "transfers", "warsEnded", "truces", "trucesEnded", "warLosses", "peaceTerms", "provisional", "clients", "garrisons", "arms", "decisions"] as const;
const ORDERS_FIELDS = ["events", "warsStarted", "warsJoined", "alliancesFormed", "alliancesJoined", "alliancesLeft", "invitations", "summits", "summitsHeld", "sessions", "envoys", "delegation", "sanctions", "recognition", "exileHost", "truces", "peaceTerms"] as const;

/** The fields a stage's answer may hold (its shape in the instructions shows only these). */
export function stageFields(stage: TurnStage): readonly string[] {
  if (stage === "text") return STORY_FIELDS;
  if (stage === "home") return HOME_FIELDS;
  if (stage === "politics") return POLITICS_FIELDS;
  if (stage === "economy") return ECONOMY_FIELDS;
  if (stage === "army") return ARMY_FIELDS;
  if (stage === "orders") return ORDERS_FIELDS;
  return WORLD_FIELDS;
}

/** What a turn asks of the master: its decision stages, then the text. */
export interface TurnPlan {
  decisions: DecisionStage[];
}

/** From this many wars in the world, home is asked in two requests (politics, the economy) even at peace. */
const BUSY_WARS = 3;

/**
 * The stages a turn needs: a quiet turn 3–4 requests (orders, the world, home, the text), a world war up to 9.
 * `groups` is how many regional requests the world takes once the briefing gives its hot spots by region; until
 * then the world is one request – split without regions, the requests would only repeat each other.
 */
export function turnPlan(state: Pick<GameState, "player" | "wars">, groups?: number): TurnPlan {
  const wars = state.wars;
  const atWar = wars.some((w) => w.attackers.includes(state.player) || w.defenders.includes(state.player));
  const worlds = Math.max(1, Math.min(WORLD_STAGES.length, groups ?? 1));
  const busy = atWar || wars.length >= BUSY_WARS;
  return {
    decisions: [...(atWar ? (["army"] as const) : []), "orders", ...WORLD_STAGES.slice(0, worlds), ...(busy ? (["politics", "economy"] as const) : (["home"] as const))],
  };
}

/** The raw answers of the decision stages that landed, each checked against its kind's schema. */
export type DecisionParts = Partial<Record<DecisionStage, RawWorld | RawHome>>;

/** The checked parts of a turn: the decisions as they landed, then the text with the world and home it settled. */
export interface StageParts {
  decisions: DecisionParts;
  settled?: { text: StoryPart; world: WorldPart; home: HomePart };
}

export const noParts = (): StageParts => ({ decisions: {} });

/** A decision stage's answer checked against its kind's schema, its own fields only. */
export function parseDecision(stage: DecisionStage, raw: unknown): RawWorld | RawHome {
  const own = new Set(stageFields(stage));
  const fields = raw && typeof raw === "object" ? Object.fromEntries(Object.entries(raw).filter(([k]) => own.has(k))) : {};
  return kindOf(stage) === "home" ? HomeSchema.parse(fields) : WorldSchema.parse(fields);
}

/** A field's items said twice by two stages count once; the first stage's transfer of a province wins. */
function mergeRaw<T extends Record<string, unknown>>(parts: T[]): T {
  const out: Record<string, unknown> = {};
  for (const part of parts) {
    for (const [key, value] of Object.entries(part)) {
      const had = out[key];
      if (had === undefined) out[key] = value;
      else if (Array.isArray(had) && Array.isArray(value)) out[key] = [...had, ...value];
      else if (had && value && typeof had === "object" && typeof value === "object" && !Array.isArray(had)) out[key] = mergeRaw([had as Record<string, unknown>, value as Record<string, unknown>]);
    }
  }
  for (const [key, value] of Object.entries(out)) {
    if (!Array.isArray(value)) continue;
    const seen = new Set<string>();
    out[key] = value.filter((item) => {
      const id = key === "transfers" && item && typeof item === "object" && "region" in item && item.region ? `region:${String(item.region)}` : JSON.stringify(item);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }
  return out as T;
}

/** The decision stages' answers in the plan's order, merged by kind: one raw world and one raw home. */
export function mergeDecisions(parts: DecisionParts): { world: RawWorld; home: RawHome } {
  const of = (kind: StageKind) => DECISION_STAGES.filter((s) => kindOf(s) === kind && parts[s]).map((s) => parts[s]!);
  return { world: mergeRaw([WorldSchema.parse({}), ...of("world")] as RawWorld[]), home: mergeRaw([HomeSchema.parse({}), ...of("home")] as RawHome[]) };
}

/** The decisions sanitized together against the state before the turn: what the engine will apply. */
export function settleDecisions(state: GameState, parts: DecisionParts, options: SanitizeOptions = {}): { world: WorldPart; home: HomePart } {
  const merged = mergeDecisions(parts);
  // The fronts' armies over the turn's days call up the player's reserves only where its home answer leaves its army alone.
  const home = sanitizeHome(state, merged.home, options);
  return { world: sanitizeWorld(state, merged.world, { ...options, playerArmy: setsPlayerArmy(state, home.economy) }), home };
}

/** The text's answer, checked. */
export const sanitizeText = (state: GameState, raw: unknown, options: SanitizeOptions = {}): StoryPart => sanitizeStory(state, StorySchema.parse(raw), options);

/** The stages still to write, in order: the plan's decisions that have not landed, then the text. */
export const missingStages = (parts: StageParts, plan: TurnPlan): TurnStage[] =>
  parts.settled ? [] : [...plan.decisions.filter((s) => !parts.decisions[s]), "text"];

/** The three areas the report shows a stage under while it is written (components/game/TurnReport.tsx). */
export type TurnArea = "story" | "world" | "home";
export function pendingAreas(stages: TurnStage[]): TurnArea[] {
  const areas = new Set(stages.map((s) => (kindOf(s) === "text" ? "story" : kindOf(s))));
  return (["story", "world", "home"] as const).filter((a) => areas.has(a));
}

/** The whole outcome once the text has settled the turn; null before. */
export const completeOutcome = (parts: StageParts): Outcome | null => (parts.settled ? mergeStages(parts.settled.text, parts.settled.world, parts.settled.home) : null);

/** The decisions a text request brings, checked: objects by stage; a stage the plan cannot hold is left out when read. */
export const DecisionsCarrySchema = z.record(z.string(), z.record(z.string(), z.unknown()));

/** A decision stage's answer from the server: its raw part, checked against its schema, and the stage's log. */
export interface DecisionAnswer {
  stage: DecisionStage;
  raw: RawWorld | RawHome;
  /** Both tries failed: the part is empty and the engine's assessment decides it (round 7). */
  fallback?: boolean;
  log: StageLog;
}

/** The text's answer: the turn settled – the story, and the world and home as the engine checked them. */
export interface TextAnswer {
  stage: "text";
  settled: NonNullable<StageParts["settled"]>;
  fallback?: boolean;
  log: StageLog;
}

/** The verdicts a turn's report may show: one per order at most. */
export const VerdictsSchema = z.array(z.object({ n: z.number().int(), result: z.enum(["success", "partial", "failed"]), note: z.string().max(300).default("") })).max(MAX_TURN_ORDERS);

/**
 * The turn's report before it is applied: the world's news as the decisions land, then the story once the text
 * is in. What changed and the economy come with the turn itself.
 */
export function previewEntry(
  state: Pick<GameState, "turn" | "date" | "step"> & Partial<Pick<GameState, "hour">>,
  orders: string[],
  parts: StageParts,
  ahead?: ChronicleEntry | null,
  draft?: { headline?: string; narrative?: string; paper?: Paper },
): ChronicleEntry {
  const text = parts.settled?.text;
  const events = parts.settled ? parts.settled.world.events : DECISION_STAGES.flatMap((s) => (kindOf(s) === "world" ? ((parts.decisions[s] as RawWorld | undefined)?.events ?? []) : []));
  const verdicts: OrderVerdict[] = text?.verdicts ?? [];
  // The paper as the text writes it, page by page (round 8); settled, the checked one.
  const paper = text?.paper ?? draft?.paper;
  return {
    turn: state.turn,
    from: state.date,
    to: addStep(state.date, state.step, state.hour),
    orders,
    ...(verdicts.length ? { verdicts } : {}),
    headline: text?.headline ?? draft?.headline ?? "",
    narrative: text?.narrative ?? draft?.narrative ?? "",
    events,
    ...(paper && (paper.articles.length || paper.secret) ? { paper } : {}),
    // The decisions applied ahead of the text (aheadEntry): the turn's changes and figures while the paper is written.
    applied: ahead?.applied ?? [],
    ...(ahead?.economy ? { economy: ahead.economy } : {}),
    ...(ahead?.borders ? { borders: ahead.borders } : {}),
    ...(ahead?.sectors ? { sectors: ahead.sectors } : {}),
  };
}

/**
 * The turn applied ahead of its story (docs/master-and-engine-plan.md, round 8): the decisions the server settled for
 * the text, and the text's verdicts once they are written – the first thing it writes – put through the same
 * mergeStages → applyOutcome as the whole turn. Nothing else the text writes changes the state, so once the verdicts are
 * in this is the turn's own state (tests/paper.test.ts), and it becomes the turn when the text lands (toldTurn): the
 * figures on the paper are the game's.
 */
export interface AheadTurn {
  state: GameState;
  entry: ChronicleEntry;
  world: WorldPart;
  home: HomePart;
  verdicts: OrderVerdict[];
}

/** The decisions settled for the text, and the verdicts so far, applied on the state before the turn. */
export function aheadTurn(state: GameState, orders: string[], settled: { world: WorldPart; home: HomePart }, verdicts: OrderVerdict[], index: MapIndex | null | undefined, now: Date): AheadTurn | null {
  const story: StoryPart = { headline: "", narrative: "", verdicts, paper: { articles: [] }, dropped: 0 };
  const next = applyOutcome(state, mergeStages(story, settled.world, settled.home), orders, now, index?.regions ?? null, index?.neighbors ?? null);
  const entry = next.chronicle.at(-1);
  return entry ? { state: next, entry, world: settled.world, home: settled.home, verdicts } : null;
}

/** The text's verdicts as the stream has them, checked the way its whole answer is (outcome.ts sanitizeStory), on the server, with its options; null when they do not read. */
export function draftVerdicts(state: GameState, raw: unknown[], options: SanitizeOptions): OrderVerdict[] | null {
  const read = StorySchema.safeParse({ headline: "-", narrative: "-", orders: raw });
  return read.success ? sanitizeStory(state, read.data, options).verdicts : null;
}

/**
 * The turn as it lands: the state applied ahead, with the text's story on its report, when it was applied from the same
 * settled parts and verdicts; null when not (a text asked again, verdicts that did not read), and the whole outcome is
 * applied instead.
 */
export function toldTurn(ahead: AheadTurn | null, settled: StageParts["settled"]): GameState | null {
  if (!ahead || !settled) return null;
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  if (!same(ahead.verdicts, settled.text.verdicts) || !same(ahead.world, settled.world) || !same(ahead.home, settled.home)) return null;
  const { paper, headline, narrative } = settled.text;
  const entry: ChronicleEntry = { ...ahead.entry, headline, narrative, ...(paper?.articles.length || paper?.secret ? { paper } : {}) };
  return { ...ahead.state, chronicle: [...ahead.state.chronicle.slice(0, -1), entry] };
}

/** A turn under way: the parts that landed, for the state and orders they were written for. */
export interface PendingTurn {
  key: string;
  turn: number;
  parts: StageParts;
}

/**
 * The fingerprint of a turn's request: the state (whatever the order of its
 * keys, without the moment it was saved), the orders and the language. Parts
 * written for one fingerprint are never used for another, so a change made
 * after a cancelled turn starts it afresh.
 */
export function turnKey(state: GameState, orders: string[], locale: string): string {
  let hash = 0x811c9dc5;
  const feed = (text: string) => {
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
  };
  const walk = (value: unknown): void => {
    if (value === null || typeof value !== "object") {
      feed(JSON.stringify(value) ?? "u");
      return;
    }
    if (Array.isArray(value)) {
      feed("[");
      for (const v of value) {
        walk(v);
        feed(",");
      }
      feed("]");
      return;
    }
    feed("{");
    for (const k of Object.keys(value).sort()) {
      const v = (value as Record<string, unknown>)[k];
      if (v === undefined || k === "updatedAt" || k === "draft") continue;
      feed(k);
      feed(":");
      walk(v);
      feed(",");
    }
    feed("}");
  };
  walk(state);
  feed(JSON.stringify(orders));
  feed(locale);
  return `${state.id}:${state.turn}:${(hash >>> 0).toString(36)}`;
}

/** The pending turn for this request, kept if its fingerprint matches and it has the new shape, else a fresh one. */
export function pendingFor(pending: PendingTurn | null | undefined, key: string, turn: number): PendingTurn {
  return pending && pending.key === key && pending.parts && "decisions" in pending.parts ? pending : { key, turn, parts: noParts() };
}
