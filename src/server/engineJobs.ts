import type { CityName } from "@/engine/acts";
import { briefTurn } from "@/engine/briefing";
import { planTurn } from "@/engine/briefingPrompt";
import { sanitizeStory, type HomePart, type RawStory, type StoryPart, type WorldPart } from "@/engine/outcome";
import { scenarioOf } from "@/engine/scenarios";
import { stageRequest } from "@/engine/stagePrompts";
import { draftVerdicts, settleDecisions, type DecisionParts, type DecisionStage, type TurnStage } from "@/engine/stages";
import type { GameState, Locale, OrderVerdict } from "@/engine/types";
import { loadMapIndex } from "./maps";
import { loadPeople } from "./people";

/**
 * The engine's work for one turn's request (app/api/game/turn), as jobs a worker thread can take (server/engineThread.ts):
 * each carries the state and what it reads, and answers with plain data. A long turn in a large war works out for half a
 * minute and more (19 Dec 2026, 1914 in 1915: a stage's prompt 15–30 s, the settled decisions 30 s), and run on the
 * server's own thread that work kept the stream from saying it was alive, so the player's connection was taken for lost.
 */
export type EngineJob =
  | { op: "prompt"; state: GameState; stage: TurnStage; orders: string[]; locale: Locale; settled?: { world: WorldPart; home: HomePart } }
  | { op: "plan"; state: GameState }
  | { op: "settle"; state: GameState; parts: DecisionParts; orders: string[]; cities: CityName[]; locale: Locale }
  | { op: "story"; state: GameState; raw: RawStory; orders: string[]; cities: CityName[]; locale: Locale }
  | { op: "verdicts"; state: GameState; raw: unknown[]; orders: string[]; cities: CityName[]; locale: Locale };

/** What each job answers. */
export interface EngineAnswers {
  prompt: { instructions: string; prompt: string; spots?: string[] };
  plan: DecisionStage[];
  settle: { world: WorldPart; home: HomePart };
  story: StoryPart;
  verdicts: OrderVerdict[] | null;
}

/** Runs one job here, on whichever thread calls it: the worker's, or the server's own when there is no worker. */
export async function runEngineJob<J extends EngineJob>(job: J): Promise<EngineAnswers[J["op"]]> {
  await loadPeople();
  const index = await loadMapIndex(scenarioOf(job.state).map);
  return answer(job, index) as EngineAnswers[J["op"]];
}

function answer(job: EngineJob, index: Awaited<ReturnType<typeof loadMapIndex>>): EngineAnswers[EngineJob["op"]] {
  switch (job.op) {
    case "prompt":
      return stageRequest(job.stage, job.state, job.orders, index, job.locale, job.settled);
    case "plan":
      // The plan reads no option lines, so the briefing skips their prices (the provision books, ~0.1–0.3 s at 1939).
      return planTurn(job.state, briefTurn(job.state, index.regions, { prices: false })).decisions;
    case "settle":
      return settleDecisions(job.state, job.parts, { orders: job.orders, index, cities: job.cities, locale: job.locale });
    case "story":
      return sanitizeStory(job.state, job.raw, { orders: job.orders, index, cities: job.cities, locale: job.locale });
    case "verdicts":
      return draftVerdicts(job.state, job.raw, { orders: job.orders, index, cities: job.cities, locale: job.locale });
  }
}
