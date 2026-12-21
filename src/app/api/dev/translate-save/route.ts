import { readFile } from "node:fs/promises";
import path from "node:path";
import { findAllKnown, findKnown, samePerson } from "@/engine/people";
import { parseGameState } from "@/engine/schema";
import { getScenario, isScenarioId } from "@/engine/scenarios";
import { FillSchema, buildFillPrompt } from "@/engine/setupBatch";
import { en } from "@/engine/text";
import { glossaryFor, localizedTexts, saveTexts, shortDashes, TRANSLATE_INSTRUCTIONS, translatedSave } from "@/engine/translateSave";
import type { GameState, Localized } from "@/engine/types";
import { openSave, sealSave } from "@/lib/saveFile";
import type { Usage } from "@/server/chatgpt/responses";
import { rejectNonLocal } from "@/server/guard";
import { completeJson } from "@/server/llm";
import { loadPeople } from "@/server/people";
import { ndjsonResponse } from "@/server/stream";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 800;

/**
 * Putting a played game into Russian and Ukrainian on the owner's own plan
 * (engine/translateSave.ts), for scripts/translate-save.mjs. Open only on
 * this computer, only in a development server started with GOT_PRERENDER=1,
 * as /api/dev/prerender is; a production build never answers it.
 *
 *   { action: "texts", save }            the texts to translate, those the game's own data already names, for review
 *   { action: "translate", save, texts } one request: these texts in the two languages
 *   { action: "build", save, done }      the three files, sealed, from the translations gathered
 */
const closed = (request: Request) =>
  rejectNonLocal(request) ?? (process.env.NODE_ENV === "development" && process.env.GOT_PRERENDER === "1" ? null : new Response("Not found", { status: 404 }));

type Done = Record<string, { ru: string; uk: string }>;

async function opened(save: unknown): Promise<GameState | null> {
  if (typeof save !== "string") return null;
  const state = parseGameState(await openSave(save).catch(() => null));
  return state && isScenarioId(state.scenarioId) && getScenario(state.scenarioId).countries[state.player] ? state : null;
}

/** The game's own names in three languages: its date's countries, the prerendered start of its country, the known people. */
async function ownNames(state: GameState): Promise<Map<string, Localized>> {
  const scenario = getScenario(state.scenarioId);
  const names = localizedTexts(Object.values(scenario.countries).map((c) => c.name));
  const file = path.join(process.cwd(), "public", "prerender", state.scenarioId, `${state.player}.json`);
  const prerender = await readFile(file, "utf8").then(JSON.parse, () => null);
  if (prerender) localizedTexts(prerender, names);
  return names;
}

/** A text that is only a known person's name, in the three languages the record has. */
function personNamed(text: string, year: number): Localized | null {
  if (text.length > 60 || /[.!?;:]/.test(text)) return null;
  const known = findKnown(text, year);
  if (!known?.name.ru || !known.name.uk) return null;
  return samePerson(text, known.name.en) ? { en: text, ru: known.name.ru, uk: known.name.uk } : null;
}

export async function POST(request: Request) {
  const refused = closed(request);
  if (refused) return refused;
  const body = (await request.json().catch(() => null)) as { action?: unknown; save?: unknown; texts?: unknown; done?: unknown; model?: unknown } | null;
  const state = await opened(body?.save);
  if (!state) return Response.json({ error: "Not a save of a known date and country." }, { status: 400 });
  await loadPeople();
  const year = Number(state.date.slice(0, 4));
  const names = await ownNames(state);
  const known = (text: string) => names.get(text.trim()) ?? personNamed(text, year);

  if (body?.action === "texts") {
    const { texts, paths, kept } = saveTexts(state);
    const named = texts.filter((t) => known(t));
    return Response.json({ texts: texts.filter((t) => !known(t)), named: named.length, paths, kept });
  }

  if (body?.action === "translate") {
    const texts = Array.isArray(body.texts) ? body.texts.filter((t): t is string => typeof t === "string" && t.trim() !== "") : [];
    if (!texts.length) return Response.json({ error: "No texts." }, { status: 400 });
    const model = typeof body.model === "string" && body.model ? body.model : undefined;
    return ndjsonResponse(request, async ({ signal, progress }) => {
      const scenario = getScenario(state.scenarioId);
      // The names the texts use: the game's own, and every known person they mention.
      const people = new Map<string, Localized>();
      for (const p of findAllKnown(texts.join("\n"), year)) if (p.name.ru && p.name.uk) people.set(p.name.en, { en: p.name.en, ru: p.name.ru, uk: p.name.uk });
      const glossary = [...glossaryFor(texts, names), ...[...people.values()].filter((p) => !names.has(p.en))];
      const ids = texts.map((_, i) => `t${i + 1}`);
      let chars = 0;
      let usage: Usage | null = null;
      const answer = await completeJson(
        {
          label: "dev:translate-save",
          model,
          locale: "ru",
          instructions: TRANSLATE_INSTRUCTIONS(en(scenario.countries[state.player].name) || state.player, state.chronicle[0]?.from ?? scenario.startDate, glossary),
          input: [{ role: "user", content: buildFillPrompt(Object.fromEntries(texts.map((t, i) => [ids[i], t]))) }],
          signal,
          onDelta: (d) => progress((chars += d.length)),
          onUsage: (u) => (usage = u),
        },
        FillSchema,
      );
      const done: Done = {};
      const refusedTexts: string[] = [];
      texts.forEach((t, i) => {
        const got = answer.texts[ids[i]];
        // A translation is taken only where its English is the text asked: a list slipped by one is refused, not used.
        if (got && got.en.trim() === t.trim() && got.ru.trim() && got.uk.trim()) done[t] = { ru: shortDashes(got.ru.trim()), uk: shortDashes(got.uk.trim()) };
        else refusedTexts.push(t);
      });
      return { done, refused: refusedTexts, glossary: glossary.length, usage };
    });
  }

  if (body?.action === "build") {
    const done = (typeof body.done === "object" && body.done !== null ? body.done : {}) as Done;
    const lookup = (locale: "ru" | "uk") => (text: string) => known(text)?.[locale] ?? done[text]?.[locale];
    // A played game is known by its seed in every language and in every copy (lib/played.ts).
    const base: GameState = { ...state, seed: state.seed ?? state.id };
    const files: Record<string, string> = {};
    const missing: Record<string, string[]> = {};
    for (const locale of ["en", "ru", "uk"] as const) {
      const made = translatedSave(base, locale, locale === "en" ? () => undefined : lookup(locale));
      const checked = parseGameState(JSON.parse(JSON.stringify(made.state)));
      if (!checked) return Response.json({ error: `The ${locale} save does not pass the schema.` }, { status: 500 });
      missing[locale] = made.missing;
      files[locale] = await sealSave(checked);
    }
    return Response.json({ files, missing, id: base.id, scenario: base.scenarioId, player: base.player, from: base.chronicle[0]?.from, to: base.date, turn: base.turn, title: base.title ?? null });
  }

  return Response.json({ error: "Unknown action." }, { status: 400 });
}
