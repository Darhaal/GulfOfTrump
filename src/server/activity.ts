import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";

/**
 * When a stream's work last heard from the model: every byte a model on this computer sends, thinking and answer
 * alike, notes it (providers/index.ts). The stream (server/stream.ts) runs its work inside `withActivity` and reads
 * the time back to tell a stage that is still being written from one that went quiet – no route passes anything on.
 */
const store = new AsyncLocalStorage<{ at: number }>();

export function withActivity<T>(run: () => Promise<T>): { last: () => number; result: Promise<T> } {
  const mark = { at: Date.now() };
  return { last: () => mark.at, result: store.run(mark, run) };
}

/** A byte came from the model: the stream this work belongs to, if any, hears of it. */
export function noteActivity(): void {
  const mark = store.getStore();
  if (mark) mark.at = Date.now();
}
