import "server-only";
import type { StoryDraft } from "@/lib/partialStory";
import { AiError } from "./errors";

export type StreamEvent =
  | { type: "progress"; chars: number; story?: StoryDraft }
  | { type: "alive" }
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

export function ndjsonResponse(
  request: Request,
  run: (helpers: { signal: AbortSignal; progress: (chars: number, story?: () => StoryDraft) => void }) => Promise<Record<string, unknown>>,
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
        send({ type: "progress", chars, ...(draft && (draft.headline || draft.narrative) ? { story: draft } : {}) });
      };
      const beat = setInterval(() => send({ type: "alive" }), HEARTBEAT_MS);
      // The beat alone keeps no process alive.
      (beat as { unref?: () => void }).unref?.();
      // At the cap the stream ends in a timeout first, then the work is told to stop; what it returns after that is dropped.
      const cap = new AbortController();
      let capTimer: ReturnType<typeof setTimeout> | undefined;
      const capped = new Promise<never>((_, reject) => {
        capTimer = setTimeout(() => {
          reject(new AiError("timeout", "The game master took too long. Try again.", true));
          cap.abort();
        }, STAGE_CAP_MS);
        (capTimer as { unref?: () => void }).unref?.();
      });
      try {
        const result = await Promise.race([run({ signal: AbortSignal.any([request.signal, cap.signal]), progress }), capped]);
        send({ type: "done", ...result });
      } catch (error) {
        const e = error instanceof AiError ? error : new AiError("internal_error", "Something went wrong on the game server.", true);
        if (!(error instanceof AiError)) console.error(error);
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
