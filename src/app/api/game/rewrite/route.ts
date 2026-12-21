import { buildRewritePrompt, readRewrite, REWRITE_INSTRUCTIONS, RewriteSchema, toRewrite } from "@/engine/language";
import { wantsDemo } from "@/server/demo";
import { rejectNonLocal } from "@/server/guard";
import { completeJson } from "@/server/llm";
import { badRequest, readGameRequest } from "@/server/requests";
import { ndjsonResponse } from "@/server/stream";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

/**
 * A turn's texts that came out in another script than the game's language, written again in it (engine/language.ts),
 * when the player asks. The texts are taken from the turn in the state, never from the request; the answer gives back
 * only those asked, each now in the game's language, for the client to put in place.
 */
export async function POST(request: Request) {
  const rejected = rejectNonLocal(request);
  if (rejected) return rejected;
  const demo = wantsDemo(request);
  const parsed = await readGameRequest(request);
  if (parsed instanceof Response) return parsed;
  const { state, locale, model, body } = parsed;
  const entry = typeof body.turn === "number" ? state.chronicle.find((e) => e.turn === body.turn) : undefined;
  if (!entry) return badRequest("Unknown turn.");
  const asked = toRewrite(entry, locale);

  return ndjsonResponse(request, async ({ signal, progress }) => {
    if (!Object.keys(asked).length) return { texts: {} };
    let chars = 0;
    const reply = await completeJson(
      {
        label: "rewrite",
        model,
        demo,
        locale,
        instructions: REWRITE_INSTRUCTIONS(locale),
        input: [{ role: "user", content: buildRewritePrompt(asked) }],
        signal,
        onDelta: (delta) => progress((chars += delta.length)),
      },
      RewriteSchema,
    );
    return { texts: readRewrite(asked, reply.texts, locale) };
  });
}
