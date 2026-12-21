import type { z } from "zod";
import { seatFigure } from "@/engine/figures";
import { OfficialsSetupSchema, startOfficials } from "@/engine/government";
import { electoralAtStart } from "@/engine/parliament";
import { PoliticsSetupSchema, startPolitics } from "@/engine/politics";
import { buildPoliticsPrompt, SETUP_INSTRUCTIONS, type SetupPart } from "@/engine/prompts";
import { withSpaceHead } from "@/engine/space";
import { wantsDemo } from "@/server/demo";
import { rejectNonLocal } from "@/server/guard";
import { completeJson } from "@/server/llm";
import { readGameRequest } from "@/server/requests";
import { ndjsonResponse } from "@/server/stream";
import { seatOf } from "@/engine/people";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * The player's domestic politics and the people of the government,
 * described once by the game master for the country and date — both in one
 * request, or whichever the save still lacks.
 */
export async function POST(request: Request) {
  const rejected = rejectNonLocal(request);
  if (rejected) return rejected;
  const demo = wantsDemo(request);
  const parsed = await readGameRequest(request);
  if (parsed instanceof Response) return parsed;
  const { state, locale, model, body } = parsed;
  const asked = Array.isArray(body.parts) ? body.parts.filter((p): p is SetupPart => p === "politics" || p === "officials") : [];
  const parts: SetupPart[] = asked.length ? [...new Set(asked)] : ["politics"];
  const withPolitics = parts.includes("politics");
  const withOfficials = parts.includes("officials");
  const schema = (withPolitics ? (withOfficials ? PoliticsSetupSchema.extend({ officials: OfficialsSetupSchema.shape.officials }) : PoliticsSetupSchema) : OfficialsSetupSchema) as unknown as z.ZodType<Record<string, unknown>>;

  return ndjsonResponse(request, async ({ signal, progress }) => {
    let chars = 0;
    const raw = await completeJson(
      {
        label: "politics",
        model,
        demo,
        locale,
        instructions: SETUP_INSTRUCTIONS(locale, parts),
        input: [{ role: "user", content: buildPoliticsPrompt(state) }],
        signal,
        onDelta: (delta) => progress((chars += delta.length)),
      },
      schema,
    );
    // How the country votes is the engine's table before the game master's word, and a parliament named without its members is seated (engine/parliament.ts).
    const politics = withPolitics ? electoralAtStart({ ...state, politics: startPolitics(raw as never, state.date) }).politics : undefined;
    return {
      ...(politics ? { politics } : {}),
      // The player's minister holds their own post (engine/figures.ts); the head of the space programme is history's where the game master left the post out (engine/space.ts).
      ...(withOfficials ? { officials: seatFigure(withSpaceHead(startOfficials(raw as never, state.date, seatOf(state)), state, locale), state) } : {}),
    };
  });
}
