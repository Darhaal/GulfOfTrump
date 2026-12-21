import { buildSuggestPrompt, changesNumbers, cleanSuggestions, readSuggestRequest, SUGGEST_INSTRUCTIONS, SuggestSchema, type SuggestReply } from "@/engine/suggest";
import { wantsDemo } from "@/server/demo";
import { rejectNonLocal } from "@/server/guard";
import { completeJson } from "@/server/llm";
import { activeProvider } from "@/server/providers/keys";
import { badRequest, readGameRequest } from "@/server/requests";
import { ndjsonResponse } from "@/server/stream";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** Names to choose from for a rename by order, or an order drafted in the style of a decree (engine/suggest.ts). */
export async function POST(request: Request) {
  const rejected = rejectNonLocal(request);
  if (rejected) return rejected;
  const demo = wantsDemo(request);
  const parsed = await readGameRequest(request);
  if (parsed instanceof Response) return parsed;
  const { state, locale, model, body } = parsed;
  const ask = readSuggestRequest(body);
  if (!ask) return badRequest("Unknown or malformed suggestion request.");

  return ndjsonResponse(request, async ({ signal, progress }) => {
    let chars = 0;
    const reply = await completeJson(
      {
        label: "suggest",
        model,
        demo,
        locale,
        instructions: SUGGEST_INSTRUCTIONS(ask, locale),
        input: [{ role: "user", content: buildSuggestPrompt(state, ask) }],
        signal,
        onDelta: (delta) => progress((chars += delta.length)),
      },
      SuggestSchema,
    );
    // A model on this computer may change a name or a number: the page says so under its versions.
    const local = !demo && (await activeProvider().then((api) => api?.id === "local", () => false));
    const options = cleanSuggestions(reply.options, ask, locale);
    // Nothing left because the versions changed the player's numbers: the page says so, not "nothing new".
    const numbersChanged = !options.length && changesNumbers(reply.options, ask);
    const answer: SuggestReply = { options, ...(local ? { local: true } : {}), ...(numbersChanged ? { numbersChanged: true } : {}) };
    return answer;
  });
}
