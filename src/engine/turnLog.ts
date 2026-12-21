import type { Correction } from "./briefing";
import type { DecisionStage, TurnStage } from "./stages";

/**
 * The turn's log (docs/master-and-engine-plan.md, round 6): everything needed to understand a turn afterwards –
 * each stage's request and answer, its tries and how long they took, the tokens, the notes on answers that did
 * not fit, and a stage the engine's assessment had to decide. The save carries it (lib/saveFile.ts) and
 * scripts/read-log.mjs boils it down for the team. Never in it: tokens, keys or account data – only the game's
 * own text and counts.
 */

/** One try at a stage. */
export interface StageTry {
  ms: number;
  /** Why the try failed, as the player's error says it (never a token or an address). */
  error?: string;
}

export interface StageLog {
  stage: TurnStage;
  startedAt: string;
  ms: number;
  model?: string;
  input?: number;
  output?: number;
  tries: StageTry[];
  /** Notes on the answers that did not fit their schema or could not be read (server/answerLog.ts). */
  notes?: string[];
  /** Both tries failed: the engine's assessment decides this part and the turn goes on (round 7). */
  fallback?: boolean;
  instructions: string;
  prompt: string;
  /** The model's last answer as it came. */
  answer: string;
  /** The briefing's hot spots this stage was asked to decide (engine/briefingPrompt.ts); its lines are in the prompt. */
  spots?: string[];
}

export interface TurnLog {
  turn: number;
  date: string;
  orders: string[];
  plan: DecisionStage[];
  /** The game's seed: with the turn, the engine's dice of this turn (engine/dice.ts roll). */
  seed?: string;
  /** The last turn's corrections of the master's answers, as this turn's briefing carried them (engine/briefing.ts). */
  corrections?: Correction[];
  stages: StageLog[];
  startedAt: string;
  ms?: number;
}

/** A log text longer than this is cut, with a note of how much was cut: a log is read, not replayed. */
const TEXT_CAP = 200_000;

export const capText = (text: string, cap = TEXT_CAP): string => (text.length > cap ? `${text.slice(0, cap)}\n[… ${text.length - cap} characters cut]` : text);

/** The model, tokens and time of a turn's stages together. */
export function turnTotals(log: Pick<TurnLog, "stages">): { requests: number; tries: number; input: number; output: number; ms: number; fallbacks: number; notes: number } {
  return log.stages.reduce(
    (t, s) => ({
      requests: t.requests + 1,
      tries: t.tries + s.tries.length,
      input: t.input + (s.input ?? 0),
      output: t.output + (s.output ?? 0),
      ms: Math.max(t.ms, s.ms),
      fallbacks: t.fallbacks + (s.fallback ? 1 : 0),
      notes: t.notes + (s.notes?.length ?? 0),
    }),
    { requests: 0, tries: 0, input: 0, output: 0, ms: 0, fallbacks: 0, notes: 0 },
  );
}
