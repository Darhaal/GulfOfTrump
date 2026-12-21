import "server-only";
import { availableParallelism } from "node:os";
import { Worker } from "node:worker_threads";
import { runEngineJob, type EngineAnswers, type EngineJob } from "./engineJobs";

/**
 * The engine's work for a turn's requests, off the server's own thread (19 Dec 2026, release blocker): a 3- or 6-month
 * turn of 1914 in 1915 blocked the event loop for a minute and more – a stage's prompt 15–30 s, the text's settled
 * decisions and its prompt ~58 s back to back, five decision stages queued behind each other – so no stream could say
 * "alive" (server/stream.ts HEARTBEAT_MS) and the player's browser gave the turn up as a lost connection after STALL_MS
 * (lib/api.ts). In a worker the server's thread stays free: every stream beats, other requests are answered, and two
 * stages work at once on two cores.
 *
 * Up to WORKERS threads, started when a job comes and closed after IDLE_MS without one, so a game left open keeps no
 * engine copies in memory. Where a worker cannot run – the tests, which load no bundle, or a worker that fails to start or
 * dies – the jobs run here, on the server's thread, one at a time with the streams' beats between them.
 */

/** At most two engine threads: a 1914 index and state copy are some hundreds of megabytes each, and two cores halve a turn's five stages. */
const WORKERS = Math.max(1, Math.min(2, availableParallelism() - 1));
/** A worker with no job this long is closed (a turn's stages come within seconds of each other). */
const IDLE_MS = 3 * 60_000;

interface Pending {
  job: EngineJob;
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
}

interface Slot {
  worker: Worker;
  busy: Pending | null;
  idle?: ReturnType<typeof setTimeout>;
  /** Closed on purpose (idle): its exit is no failure. */
  closing?: boolean;
  gone?: boolean;
}

interface Pool {
  slots: Slot[];
  /** Jobs waiting for a worker. */
  queue: Pending[];
  ids: number;
  /** No worker can run: the jobs go to the server's own thread. */
  off: boolean;
  /** Jobs waiting for the server's own thread, and whether it is working them. */
  here: Pending[];
  draining: boolean;
}

const kept = globalThis as { __gotEngineJobs?: Pool };
const pool = (kept.__gotEngineJobs ??= { slots: [], queue: [], ids: 0, off: false, here: [], draining: false });

/** In the tests, when asked (GOT_ENGINE_INLINE=1), or once a worker failed: the server's own thread. */
const inline = () => pool.off || process.env.VITEST !== undefined || process.env.GOT_ENGINE_INLINE === "1";

/** Works one engine job out, on a worker thread where one can run. */
export function engine<J extends EngineJob>(job: J): Promise<EngineAnswers[J["op"]]> {
  return new Promise<unknown>((resolve, reject) => {
    const pending: Pending = { job, resolve, reject };
    if (inline()) here(pending);
    else {
      pool.queue.push(pending);
      pump();
    }
  }) as Promise<EngineAnswers[J["op"]]>;
}

/**
 * A job for the server's own thread. They go one at a time, and between two the loop turns once – the timers that came
 * due (each waiting stream's beat), then the waiting I/O (new requests, lines to send) – so a stream is silent no longer
 * than the one job in front of it. Jobs started together, each on a timer of its own, would run back to back in one
 * timers phase: five stages of 1915 went some five minutes without a beat that way (19 Dec 2026). The tests, on fake
 * timers, run each job at once.
 */
function here(pending: Pending): void {
  if (process.env.VITEST !== undefined) {
    runEngineJob(pending.job).then(pending.resolve, pending.reject);
    return;
  }
  pool.here.push(pending);
  if (!pool.draining) void drain();
}

async function drain(): Promise<void> {
  pool.draining = true;
  try {
    for (let next = pool.here.shift(); next; next = pool.here.shift()) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      await new Promise((resolve) => setImmediate(resolve));
      await runEngineJob(next.job).then(next.resolve, next.reject);
    }
  } finally {
    pool.draining = false;
  }
}

function pump(): void {
  while (pool.queue.length) {
    if (inline()) {
      for (const p of pool.queue.splice(0)) here(p);
      return;
    }
    const slot = pool.slots.find((s) => !s.busy && !s.closing) ?? (pool.slots.length < WORKERS ? start() : null);
    if (!slot) return;
    send(slot, pool.queue.shift()!);
  }
}

function send(slot: Slot, next: Pending): void {
  clearTimeout(slot.idle);
  slot.busy = next;
  const id = ++pool.ids;
  const listener = (message: { id: number; ok: boolean; value?: unknown; error?: string }) => {
    if (message.id !== id) return;
    slot.worker.off("message", listener);
    slot.busy = null;
    if (message.ok) next.resolve(message.value);
    else next.reject(new Error(message.error ?? "The engine's worker failed."));
    rest(slot);
    pump();
  };
  slot.worker.on("message", listener);
  slot.worker.postMessage({ id, job: next.job });
}

/** A new worker; null when none can start (then the jobs run on the server's thread from now on). */
function start(): Slot | null {
  let worker: Worker;
  try {
    worker = new Worker(new URL("./engineWorker.ts", import.meta.url));
  } catch (error) {
    give(error);
    return null;
  }
  worker.unref();
  const slot: Slot = { worker, busy: null };
  pool.slots.push(slot);
  const lost = (error: Error | null) => {
    if (slot.gone) return;
    slot.gone = true;
    pool.slots = pool.slots.filter((s) => s !== slot);
    clearTimeout(slot.idle);
    const job = slot.busy;
    slot.busy = null;
    // A worker that died: what it held runs here, and the engine stays on the server's thread from now on.
    if (error && !slot.closing) give(error);
    if (job) here(job);
    pump();
  };
  worker.on("error", lost);
  worker.on("exit", (code) => lost(code === 0 ? null : new Error(`The engine's worker exited with code ${code}.`)));
  return slot;
}

/** Closes a worker that stays without a job for IDLE_MS. */
function rest(slot: Slot): void {
  clearTimeout(slot.idle);
  slot.idle = setTimeout(() => {
    if (slot.busy) return;
    slot.closing = true;
    void slot.worker.terminate();
  }, IDLE_MS);
  (slot.idle as { unref?: () => void }).unref?.();
}

/** A worker that cannot start or run: the engine's jobs go back to the server's thread, said once in the log. */
function give(error: Error | unknown): void {
  if (pool.off) return;
  pool.off = true;
  console.warn(`[engine] no worker thread, the turn is worked out on the server's own thread: ${error instanceof Error ? error.message : String(error)}`);
}
