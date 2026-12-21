import { yearOf } from "@/engine/calendar";
import { buildNamesPrompt, knownNames, MAX_NAME_CHARS, MAX_NAMES, NAME_KINDS, namesAnswered, namesAsked, NAMES_INSTRUCTIONS, NamesSchema, readNames, type NameKind } from "@/engine/givenNames";
import { wantsDemo } from "@/server/demo";
import { rejectNonLocal } from "@/server/guard";
import { completeJson } from "@/server/llm";
import { badRequest, readGameRequest } from "@/server/requests";
import { ndjsonResponse } from "@/server/stream";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * The names a game keeps in another language than the player's, put into it when the player asks
 * (engine/givenNames.ts). The client sends the names, since the server sees only the recent chronicle; a known person
 * takes the people data's spelling and is never asked of the model. The answer gives back, by the name it translates,
 * only names that were asked, each now in the player's language, for the client to write beside them.
 */
export async function POST(request: Request) {
  const rejected = rejectNonLocal(request);
  if (rejected) return rejected;
  const demo = wantsDemo(request);
  const parsed = await readGameRequest(request);
  if (parsed instanceof Response) return parsed;
  const { state, locale, model, body } = parsed;
  const sent = body.names;
  if (!sent || typeof sent !== "object" || Array.isArray(sent)) return badRequest("Expected the names to translate.");
  const entries = Object.entries(sent as Record<string, unknown>);
  if (entries.length > MAX_NAMES) return badRequest("Too many names.");
  const names: Record<string, NameKind> = {};
  for (const [name, kind] of entries) {
    if (!name.trim() || name.length > MAX_NAME_CHARS || !NAME_KINDS.includes(kind as NameKind)) return badRequest("Malformed names.");
    names[name] = kind as NameKind;
  }
  const known = knownNames(names, locale, yearOf(state.date));
  const asked = namesAsked(Object.fromEntries(Object.entries(names).filter(([name]) => !(name in known))));

  return ndjsonResponse(request, async ({ signal, progress, partial }) => {
    if (!Object.keys(asked).length) return { names: known };
    // The names done so far – the known ones at once, then each the model has written – for the button to count.
    const ready = Object.keys(known).length;
    let written = "";
    let done = 0;
    const counted = (n: number) => {
      if (n > done) partial({ done: (done = n) });
    };
    counted(ready);
    const reply = await completeJson(
      {
        label: "names",
        model,
        demo,
        locale,
        instructions: NAMES_INSTRUCTIONS(locale),
        input: [{ role: "user", content: buildNamesPrompt(asked) }],
        signal,
        onDelta: (delta) => {
          written += delta;
          progress(written.length);
          counted(ready + namesAnswered(written, asked));
        },
      },
      NamesSchema,
    );
    return { names: { ...known, ...readNames(asked, reply.names, locale) } };
  });
}
