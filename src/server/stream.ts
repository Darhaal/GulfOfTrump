import "server-only";
import type { StoryDraft } from "@/lib/partialStory";
import { AiError } from "./errors";
import { withActivity } from "./activity";
import { LOCAL_START_MS } from "./providers";
import { activeProvider } from "./providers/keys";

export type StreamEvent =
  | { type: "progress"; chars: number; story?: StoryDraft }
  | { type: "partial"; [key: string]: unknown }
  | { type: "alive"; uncapped?: true }
  | { type: "done"; [key: string]: unknown }
  | { type: "error"; code: string; message: string; retryable: boolean; resetsAt?: number };

/**
 * A newline-delimited JSON response: progress events while the model writes,
 * then one `done` or `error`. The client shows the progress so a minute-long
 * turn does not look frozen; a turn's story stage sends the story written so
 * far with it (lib/partialStory.ts), read only when an event goes out.
 * Aborting the request aborts the model call. While the model thinks and
 * nothing is written, an `alive` line goes out every HEARTBEAT_MS, so the
 * client can tell a slow answer from a dead connection (lib/api.ts).
 */
export const HEARTBEAT_MS = 15_000;

/**
 * The longest a stream may run, whatever its work waits on. The heartbeat
 * keeps a stream alive for as long as the work runs, and the client's
 * watchdog (lib/api.ts STALL_MS) catches only silence, so a stage stuck
 * anywhere but the model's own fetch – which has its six-minute TIMEOUT_MS
 * (server/chatgpt/responses.ts) – kept the player waiting for good: in a live
 * run a turn stage hung for some twenty minutes, until the page was reloaded
 * (16 Nov 2026). Every stream asks for one checked answer (server/llm.ts
 * completeJson): the first answer and at most one repair round, two
 * completions, each tried up to three times when the service fails for a
 * moment before writing anything (BACKOFF_MS, chatgpt/recovery.ts) – six
 * requests at most. Those failures come quickly, so the longest honest stream
 * is two TIMEOUT_MS and their pauses; the cap is a minute more. Past it the
 * work is aborted, the player gets the retryable `timeout` error, and a result
 * that comes later is dropped. The whole turn without a stage (story, then
 * world and home: four completions) has the same cap; the app always asks by
 * stage.
 */
export const STAGE_CAP_MS = 13 * 60_000;
/**
 * A model on this computer has no fixed cap: while it writes, a stage takes as long as it takes – on a CPU half an
 * hour, and the fixed cap of 49 minutes this replaced dropped an answer that came 20 s past it (a turn on qwen3.5:4b,
 * 11 Dec 2026). What stops it is silence: each of its requests stops after LOCAL_START_MS without a first byte and
 * LOCAL_IDLE_MS without another (providers/index.ts); this catches a stage stuck anywhere else, the reason
 * STAGE_CAP_MS exists – nothing heard from the model for one LOCAL_START_MS, as a new request may take to begin, and
 * a minute more.
 */
export const LOCAL_STAGE_IDLE_MS = LOCAL_START_MS + 60_000;

/** Whether the game master plays on a model on this computer now; any doubt is the ordinary cap. */
const localNow = () => activeProvider().then((api) => api?.id === "local", () => false);

export function ndjsonResponse(
  request: Request,
  run: (helpers: { signal: AbortSignal; progress: (chars: number, story?: () => StoryDraft) => void; partial: (part: Record<string, unknown>) => void }) => Promise<Record<string, unknown>>,
): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: StreamEvent) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          // The client went away; nothing to tell.
        }
      };
      let last = 0;
      const progress = (chars: number, story?: () => StoryDraft) => {
        // At most a few updates a second.
        if (chars - last < 200) return;
        last = chars;
        const draft = story?.();
        send({ type: "progress", chars, ...(draft && Object.keys(draft).length ? { story: draft } : {}) });
      };
      // A part of the result ready before the rest, sent at once: the turn's decisions settled for the text (api/game/turn).
      const partial = (part: Record<string, unknown>) => send({ type: "partial", ...part });
      // At the cap the stream ends in a timeout first, then the work is told to stop; what it returns after that is dropped.
      const local = await localNow();
      // The client gives a stream up a minute past its own cap (lib/api.ts STREAM_CAP_MS): told first there is none. Every
      // stream says it is alive as it opens: the client's silence is counted from its request, and a request that waited
      // behind other work began with its time half spent (19 Dec 2026).
      send(local ? { type: "alive", uncapped: true } : { type: "alive" });
      const cap = new AbortController();
      let stop: (error: AiError) => void = () => {};
      const capped = new Promise<never>((_, reject) => {
        stop = (error) => {
          reject(error);
          cap.abort();
        };
      });
      const work = withActivity(() => run({ signal: AbortSignal.any([request.signal, cap.signal]), progress, partial }));
      const beat = setInterval(() => {
        send({ type: "alive" });
        if (local && Date.now() - work.last() > LOCAL_STAGE_IDLE_MS) stop(new AiError("local_too_slow", "The model on this computer did not answer in time.", true));
      }, HEARTBEAT_MS);
      // The beat alone keeps no process alive.
      (beat as { unref?: () => void }).unref?.();
      const capTimer = local ? undefined : setTimeout(() => stop(new AiError("timeout", "The game master took too long. Try again.", true)), STAGE_CAP_MS);
      (capTimer as { unref?: () => void } | undefined)?.unref?.();
      try {
        const result = await Promise.race([work.result, capped]);
        send({ type: "done", ...result });
      } catch (error) {
        const e = error instanceof AiError ? error : new AiError("internal_error", "Something went wrong on the game server.", true);
        if (!(error instanceof AiError)) console.error(error);
        // The code and status only, never the message's details: a failed stage's cause shows in the server's log (a turn's
        // four stages failed within seconds as "took too long" in December 2026 and nothing said why).
        else if (e.code !== "cancelled") console.warn(`[game master] stream ended in ${e.code}${e.status ? ` (${e.status})` : ""}`);
        send({ type: "error", code: e.code, message: e.message, retryable: e.retryable, ...(e.resetsAt !== undefined ? { resetsAt: e.resetsAt } : {}) });
      } finally {
        clearInterval(beat);
        clearTimeout(capTimer);
        try {
          controller.close();
        } catch {
          // already closed
        }
      }
    },
  });
  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}
