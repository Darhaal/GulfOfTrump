import { z } from "zod";
import { ANSWER_CHARS, clipAnswer } from "@/engine/advisors";
import { buildRewritePrompt, readRewrite, REWRITE_INSTRUCTIONS, RewriteSchema, toRewrite } from "@/engine/language";
import { MAX_REWRITE, textsToRewrite } from "@/engine/otherTexts";
import { wantsDemo } from "@/server/demo";
import { rejectNonLocal } from "@/server/guard";
import { completeJson } from "@/server/llm";
import { badRequest, readGameRequest } from "@/server/requests";
import { ndjsonResponse } from "@/server/stream";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** The texts another request wrote: a minister's answer is the longest of them (engine/advisors.ts), and one written again is cut to the same length, so it can be sent once more. */
const TextsSchema = z.array(z.string().min(1).max(ANSWER_CHARS)).min(1).max(MAX_REWRITE);

/**
 * Texts that came out in another language than the game's, written again in it (engine/language.ts), when the player
 * asks: a turn's, taken from the turn in the state, or the texts another request wrote (engine/otherTexts.ts) – a
 * biography, an answer, the cabinet, the candidates the dialog keeps – sent as they stand. Only those that do read in
 * another language are asked for, and the answer gives back only those, each now in the game's: by its id in the turn,
 * or by the text it replaces.
 */
export async function POST(request: Request) {
  const rejected = rejectNonLocal(request);
  if (rejected) return rejected;
  const demo = wantsDemo(request);
  const parsed = await readGameRequest(request);
  if (parsed instanceof Response) return parsed;
  const { state, locale, model, body } = parsed;
  const sent = body.texts === undefined ? null : TextsSchema.safeParse(body.texts);
  if (sent && !sent.success) return badRequest("Those are not texts to write again.");
  const entry = typeof body.turn === "number" ? state.chronicle.find((e) => e.turn === body.turn) : undefined;
  if (!sent && !entry) return badRequest("Unknown turn.");
  const asked = sent ? textsToRewrite(sent.data, locale) : toRewrite(entry!, locale);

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
    const texts = readRewrite(asked, reply.texts, locale);
    return { texts: sent ? Object.fromEntries(Object.entries(texts).map(([id, text]) => [asked[id], clipAnswer(text)])) : texts };
  });
}
