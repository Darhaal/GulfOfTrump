import { scenarioOf } from "@/engine/scenarios";
import { SETUP_PARTS, type SetupBatchPart } from "@/engine/setupBatch";
import { rejectNonLocal } from "@/server/guard";
import { wantsDemo } from "@/server/demo";
import { loadMapIndex } from "@/server/maps";
import { badRequest, readGameRequest } from "@/server/requests";
import { askForces, askGovernment, askPeople } from "@/server/setupBatch";
import { ndjsonResponse } from "@/server/stream";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * One part of a new game's start (engine/setupBatch.ts), asked on the loading
 * screen of a country with no prerendered start: the government; then the
 * forces and the people, side by side. The answer comes back as the model
 * wrote it, read by its schema; the browser applies it with the engine's
 * functions (engine/prerender.ts), as it applies a prerendered start.
 */
export async function POST(request: Request) {
  const rejected = rejectNonLocal(request);
  if (rejected) return rejected;
  const demo = wantsDemo(request);
  const parsed = await readGameRequest(request);
  if (parsed instanceof Response) return parsed;
  const { state, locale, model, body } = parsed;
  const part = body.part as SetupBatchPart;
  if (!SETUP_PARTS.includes(part)) return badRequest("Unknown part of the start.");
  if (part !== "government" && !state.officials?.length) return badRequest("The government comes first.");
  return ndjsonResponse(request, async ({ signal, progress }) => {
    let chars = 0;
    const o = { model, demo, signal, onDelta: (delta: string) => progress((chars += delta.length)) };
    if (part === "government") return { government: await askGovernment(state, locale, o) };
    if (part === "forces") return { forces: (await askForces(state, await loadMapIndex(scenarioOf(state).map), locale, o)).reply };
    return { people: await askPeople(state, locale, o) };
  });
}
