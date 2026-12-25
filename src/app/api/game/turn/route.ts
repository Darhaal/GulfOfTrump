import { asksForActs } from "@/engine/acts";
import { HomeSchema, mergeStages, StorySchema, WorldSchema, type HomePart, type StoryPart, type WorldPart } from "@/engine/outcome";
import { scenarioOf } from "@/engine/scenarios";
import { DECISION_STAGES, DecisionsCarrySchema, kindOf, parseDecision, stageFields, TURN_STAGES, type DecisionParts, type DecisionStage, type TurnStage } from "@/engine/stages";
import { capText, type StageLog } from "@/engine/turnLog";
import { scriptedNow, scriptedStage, type WrittenPart } from "@/engine/tutorial";
import type { GameState, Locale } from "@/engine/types";
import { addUsage, type Usage } from "@/server/chatgpt/responses";
import { playerCities } from "@/server/cities";
import { wantsDemo } from "@/server/demo";
import { engine } from "@/server/engineThread";
import { AiError } from "@/server/errors";
import { rejectNonLocal } from "@/server/guard";
import { completeJson } from "@/server/llm";
import { loadMapIndex } from "@/server/maps";
import { badRequest, MAX_ORDERS, readGameRequest, readOrders } from "@/server/requests";
import { ndjsonResponse } from "@/server/stream";
import { captureTextRequest } from "@/server/textCapture";
import { storyDraft } from "@/lib/partialStory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// A turn may take up to five minutes (docs/master-and-engine-plan.md, round 7); a stage asked twice, with room.
export const maxDuration = 600;

/** The headline of a turn whose text could not be written twice in a row: the period's first news, else this. */
const PERIOD_PASSED: Record<Locale, string> = { en: "The period passed", ru: "Период прошёл", uk: "Період минув" };

/** The story of a turn whose text failed twice: the period's news as they are, no verdicts (round 7). */
function fallbackText(world: WorldPart, locale: Locale): StoryPart {
  const headline = world.events[0]?.title ?? PERIOD_PASSED[locale];
  const narrative = world.events.map((e) => [e.title, e.body].filter(Boolean).join(". ")).join("\n\n") || headline;
  return { headline, narrative, verdicts: [], paper: { articles: [] }, dropped: 0 };
}

/** A written turn (engine/tutorial.ts) keeps its answers by the three old parts; a stage takes its own fields of one. */
function writtenFor(state: GameState, stage: TurnStage, orders: string[], locale: Locale): Record<string, unknown> {
  const whole = scriptedStage(state, (kindOf(stage) === "text" ? "story" : kindOf(stage)) as WrittenPart, orders, locale);
  const own = new Set(stageFields(stage));
  return Object.fromEntries(Object.entries(whole).filter(([k]) => own.has(k)));
}

/**
 * Resolves one turn, in stages by meaning (engine/stages.ts). The server is stateless: the client sends the state,
 * its orders and the stage it wants – the plan's decision stages side by side, then "text" with the decisions that
 * came back – and gets each stage's answer checked against its schema, with the stage's log. The text request
 * settles the turn: it sanitizes the decisions together, tells them, and returns the three checked parts the client
 * applies with the same engine function the tests use. Without a stage the server plays the whole turn.
 *
 * A stage that fails is asked once more; failing again, it lands empty – the engine's own assessment decides that
 * part – and the turn goes on, its log marked (round 7). An answer that could not be read was already asked again
 * by completeJson; an error that no retry mends (not signed in, the plan's limit) fails the turn as before, and so
 * does a model on this computer that ran out of time (local_too_slow) or of memory (local_no_memory).
 */
export async function POST(request: Request) {
  const rejected = rejectNonLocal(request);
  if (rejected) return rejected;
  const demo = wantsDemo(request);
  const parsed = await readGameRequest(request);
  if (parsed instanceof Response) return parsed;
  const { state, locale, model, body } = parsed;
  const orders = readOrders(body.orders);
  if (!orders) return badRequest(`Orders must be a list of up to ${MAX_ORDERS} short strings.`);
  if (body.stage !== undefined && !TURN_STAGES.includes(body.stage as TurnStage)) return badRequest("Unknown stage.");
  const stage = body.stage as TurnStage | undefined;
  const carried = body.decisions === undefined ? undefined : DecisionsCarrySchema.safeParse(body.decisions);
  if (carried && !carried.success) return badRequest("The decisions are malformed.");
  if (stage === "text" && !carried) return badRequest("The text needs the decisions.");
  // A development server started with GOT_TEXT_STAGE=1 keeps the text request for scripts/text-stage.mjs.
  if (stage === "text") await captureTextRequest(request, { state, orders, decisions: body.decisions, locale, ...(model ? { model } : {}) });

  // An order may rename one of the player's cities by any of its names. The rest of the engine's work, with its own map
  // index, is done in the jobs (server/engineJobs.ts).
  const cities = asksForActs(orders) ? await playerCities(state, await loadMapIndex(scenarioOf(state).map)) : [];
  // The tutorial's first turns are written in advance (engine/tutorial.ts): no model, no account.
  // Recording those answers (tests/record-demo.test.ts) asks the game master itself – only on a server started for it
  // (GOT_RECORD_DEMO=1), never in a packaged build: it spends the player's plan on a turn that is written.
  const recording = body.record === true && process.env.GOT_RECORD_DEMO === "1";
  const written = scriptedNow(state) && !recording;
  return ndjsonResponse(request, async ({ signal, progress, partial }) => {
    let chars = 0;
    // The model and the tokens the turn took, for the player's own telemetry (counts only).
    let usage: Usage = {};
    // The text's answer as it is written: its headline and narrative go out with the progress (lib/partialStory.ts).
    let told = "";

    /** One stage asked, and asked once more if it fails; null when both tries failed. */
    const ask = async <T>(s: TurnStage, schema: Parameters<typeof completeJson<T>>[1], settled?: { world: WorldPart; home: HomePart }): Promise<{ value: T | null; log: StageLog }> => {
      const scripted = written ? JSON.stringify(writtenFor(state, s, orders, locale)) : undefined;
      // A written turn needs no prompt: building one reads every war and front, seconds on the tutorial's state – and half
      // a minute in a large war, so it is worked out off the server's thread (server/engineThread.ts).
      const { instructions, prompt, spots } = scripted === undefined ? await engine({ op: "prompt", state, stage: s, orders, locale, ...(settled ? { settled } : {}) }) : { instructions: "", prompt: "", spots: undefined };
      const log: StageLog = { stage: s, startedAt: new Date().toISOString(), ms: 0, tries: [], instructions: capText(instructions), prompt: capText(prompt), answer: "", ...(spots ? { spots } : {}) };
      const started = Date.now();
      for (let attempt = 0; attempt < 2; attempt++) {
        let answer = "";
        // A text asked again is drafted afresh: the first try's headline and verdicts are not this one's.
        if (s === "text") told = "";
        let judged = false;
        const begun = Date.now();
        const onDelta = (delta: string) => {
          answer += delta;
          if (s === "text") {
            told += delta;
            // The verdicts, written first, go to the client checked as soon as their list closes: it applies the turn with them (engine/stages.ts bringAhead).
            if (!judged && delta.includes("]")) {
              const raw = storyDraft(told).verdicts;
              if (raw) {
                judged = true;
                void engine({ op: "verdicts", state, raw, orders, cities, locale }).then(
                  (verdicts) => partial({ verdicts }),
                  () => {},
                );
              }
            }
            progress((chars += delta.length), () => storyDraft(told));
          } else progress((chars += delta.length));
        };
        try {
          const value = await completeJson(
            {
              model,
              demo,
              locale,
              instructions,
              input: [{ role: "user", content: prompt }],
              signal,
              onDelta,
              onUsage: (u) => {
                usage = addUsage(usage, u);
                log.model = u.model ?? log.model;
                log.input = (log.input ?? 0) + (u.input ?? 0);
                log.output = (log.output ?? 0) + (u.output ?? 0);
              },
              onNote: (note) => (log.notes ??= []).push(note),
              scripted,
              label: `turn:${s}`,
            },
            schema,
          );
          log.tries.push({ ms: Date.now() - begun });
          log.answer = capText(answer);
          log.ms = Date.now() - started;
          return { value, log };
        } catch (error) {
          if (signal.aborted) throw error;
          log.tries.push({ ms: Date.now() - begun, error: error instanceof Error ? error.message : String(error) });
          log.answer = capText(answer);
          if (s === "text") told = "";
          // Not signed in, the plan's limit: no second try mends it, and the turn fails as before.
          if (error instanceof AiError && !error.retryable && error.code !== "invalid_answer") throw error;
          // Nor a model on this computer that went quiet or never began: asked again, it is another wait as long, and
          // the next stages would wait the same (11 Dec 2026: a stage asked again after it ran out of time, its second
          // answer lost past the cap). The player is told at once and tries again when they choose (GameClient).
          // Nor one that had no memory for it: the second try would load the same model into the same computer.
          if (error instanceof AiError && (error.code === "local_too_slow" || error.code === "local_no_memory")) throw error;
          // An answer that could not be read was already asked again (server/llm.ts completeJson).
          if (error instanceof AiError && error.code === "invalid_answer") break;
        }
      }
      log.fallback = true;
      log.ms = Date.now() - started;
      return { value: null, log };
    };

    /** A decision stage's answer, its own fields checked; empty when it failed twice. */
    const decide = async (s: DecisionStage) => {
      const { value, log } = await ask<Record<string, unknown>>(s, (kindOf(s) === "home" ? HomeSchema : WorldSchema) as Parameters<typeof completeJson<Record<string, unknown>>>[1]);
      return { stage: s, raw: parseDecision(s, value ?? {}), ...(value ? {} : { fallback: true }), log };
    };
    /** The decisions sanitized together and told: the turn settled. */
    const settle = async (parts: DecisionParts) => {
      const { world, home } = await engine({ op: "settle", state, parts, orders, cities, locale });
      // The decisions go to the client at once: it applies them with the text's verdicts while the story is written (engine/stages.ts bringAhead).
      partial({ settled: { world, home } });
      const { value, log } = await ask("text", StorySchema, { world, home });
      const text = value ? await engine({ op: "story", state, raw: value, orders, cities, locale }) : fallbackText(world, locale);
      return { settled: { text, world, home }, ...(value ? {} : { fallback: true }), log };
    };

    // A recording keeps the model's own answer beside the checked part, to play it back later through the same sanitizer.
    if (recording && stage) {
      if (stage === "text") {
        const { world, home } = await engine({ op: "settle", state, parts: readCarried(carried!.data), orders, cities, locale });
        const { value } = await ask<Record<string, unknown>>("text", StorySchema as Parameters<typeof completeJson<Record<string, unknown>>>[1], { world, home });
        return { stage, raw: value, usage };
      }
      const { log, ...rest } = await decide(stage);
      return { ...rest, log: { ...log, answer: "" }, usage };
    }
    if (stage === "text") return { stage, ...(await settle(readCarried(carried!.data))), usage };
    if (stage) return { ...(await decide(stage)), usage };
    // The whole turn here: the plan's decisions side by side, then the text.
    const decided = await Promise.all((await engine({ op: "plan", state })).map(decide));
    const parts: DecisionParts = Object.fromEntries(decided.map((d) => [d.stage, d.raw]));
    const { settled, log } = await settle(parts);
    return { outcome: mergeStages(settled.text, settled.world, settled.home), usage, log: [...decided.map((d) => d.log), log] };
  });
}

/** The decisions a text request brought, each read again through its stage's schema. */
function readCarried(carried: Partial<Record<DecisionStage, Record<string, unknown>>>): DecisionParts {
  return Object.fromEntries(DECISION_STAGES.filter((s) => carried[s]).map((s) => [s, parseDecision(s, carried[s])]));
}
