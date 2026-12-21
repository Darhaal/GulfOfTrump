import { parentPort } from "node:worker_threads";
import { runEngineJob, type EngineJob } from "./engineJobs";

/**
 * A worker thread that works out the engine's jobs for the turn's requests (server/engineThread.ts), so the server's own
 * thread stays free to answer and to keep each stream alive while a long turn is worked out. One job at a time; the
 * engine's own module data (the map index, the known people) is loaded once per worker and kept.
 */
parentPort?.on("message", (message: { id: number; job: EngineJob }) => {
  runEngineJob(message.job).then(
    (value) => parentPort?.postMessage({ id: message.id, ok: true, value }),
    (error: unknown) => parentPort?.postMessage({ id: message.id, ok: false, error: error instanceof Error ? (error.stack ?? error.message) : String(error) }),
  );
});
