import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { GameState, Locale } from "@/engine/types";
import { homeDir } from "./chatgpt/store";

/**
 * A turn's text request kept as it came, so scripts/text-stage.mjs can ask the text stage again from it: one turn's
 * state, orders and settled decisions, without the hours a model on a CPU takes to settle them again (a turn on
 * qwen3.5:4b ran ~4 h in December 2026, its text ~20–25 min of it). Only in a development server started with
 * GOT_TEXT_STAGE=1; nowhere else is anything written. The file holds the game as the client sent it and the model's
 * slug – a state carries no key or token. The script's own requests are not kept again (TEXT_REPLAY_HEADER).
 */
export const textStageOn = (): boolean => process.env.NODE_ENV === "development" && process.env.GOT_TEXT_STAGE === "1";

/** Sent by scripts/text-stage.mjs: a replay is not kept over the request it replays. */
export const TEXT_REPLAY_HEADER = "x-got-text-replay";

export const textCaptureDir = (): string => path.join(homeDir(), "text-stage");

type Capture = { state: GameState; orders: string[]; decisions: unknown; locale: Locale; model?: string };

/** The request kept as <home>/text-stage/<game>-turn<n>.json; a later text request of the same turn replaces it. */
export async function captureTextRequest(request: Request, capture: Capture): Promise<void> {
  if (!textStageOn() || request.headers.get(TEXT_REPLAY_HEADER) === "1") return;
  try {
    const dir = textCaptureDir();
    await mkdir(dir, { recursive: true });
    const file = path.join(dir, `${capture.state.id.replace(/[^\w-]/g, "")}-turn${capture.state.turn}.json`);
    await writeFile(file, JSON.stringify({ capturedAt: new Date().toISOString(), ...capture }));
    console.info(`[text stage] kept the text request: ${file}`);
  } catch (error) {
    // A file that could not be written costs the turn nothing.
    console.warn(`[text stage] could not keep the text request: ${(error as Error).message}`);
  }
}
