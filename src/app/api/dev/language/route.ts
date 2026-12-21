import { entryInOtherLanguage, entryTexts, mixedWords, toRewrite, wrongLanguage } from "@/engine/language";
import { applyOutcome, mergeStages, type HomePart, type StoryPart, type WorldPart } from "@/engine/outcome";
import { scenarioOf } from "@/engine/scenarios";
import { rejectNonLocal } from "@/server/guard";
import { loadMapIndex } from "@/server/maps";
import { badRequest, readGameRequest, readOrders } from "@/server/requests";
import { textStageOn } from "@/server/textCapture";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The language of a turn's entry, for scripts/text-stage.mjs: the text stage's answer and the decisions it was written
 * from, applied to the state they came with, and the entry read as the game reads it (engine/language.ts) – each text
 * in the other language, whether the player would be offered a rewrite, and which texts that rewrite would ask for.
 * Only on this computer, only in a development server started with GOT_TEXT_STAGE=1; elsewhere it does not exist.
 */
const closed = (request: Request) => rejectNonLocal(request) ?? (textStageOn() ? null : new Response("Not found", { status: 404 }));

const count = (text: string, letters: RegExp) => text.match(letters)?.length ?? 0;
const LETTERS = { cyrillic: /\p{Script=Cyrillic}/gu, latin: /\p{Script=Latin}/gu, ru: /[ыэъё]/giu, uk: /[іїєґ]/giu };

type Settled = { text: StoryPart; world: WorldPart; home: HomePart };
const isPart = (value: unknown) => !!value && typeof value === "object" && !Array.isArray(value);

export async function POST(request: Request) {
  const refused = closed(request);
  if (refused) return refused;
  const parsed = await readGameRequest(request);
  if (parsed instanceof Response) return parsed;
  const { state, locale, body } = parsed;
  const orders = readOrders(body.orders);
  if (!orders) return badRequest("Orders must be a list of short strings.");
  const settled = body.settled as Partial<Settled> | undefined;
  if (!settled || !isPart(settled.text) || !isPart(settled.world) || !isPart(settled.home)) return badRequest("The settled turn (text, world, home) is missing.");

  const index = await loadMapIndex(scenarioOf(state).map);
  const { text, world, home } = settled as Settled;
  const next = applyOutcome(state, mergeStages(text, world, home), orders, new Date(), index.regions, index.neighbors);
  const entry = next.chronicle.at(-1);
  if (!entry) return badRequest("The turn left no chronicle entry.");
  const texts = entryTexts(entry);
  const all = Object.values(texts).join("\n");
  return Response.json({
    locale,
    texts: Object.keys(texts).length,
    letters: Object.fromEntries(Object.entries(LETTERS).map(([k, re]) => [k, count(all, re)])),
    otherLanguage: entryInOtherLanguage(entry, locale),
    wrong: Object.entries(texts)
      .filter(([, t]) => wrongLanguage(t, locale))
      .map(([id, t]) => ({ id, start: t.slice(0, 80) })),
    // Words that mix the Latin and Cyrillic scripts («Купяansk»): always a slip, offered for a rewrite.
    mixed: Object.entries(texts)
      .map(([id, t]) => ({ id, words: mixedWords(t) }))
      .filter((m) => m.words.length > 0),
    rewrite: Object.keys(toRewrite(entry, locale)),
  });
}
