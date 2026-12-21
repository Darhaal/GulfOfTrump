import { localize } from "@/engine/localize";
import { applyGovernment, filledTree, GovernmentSetupSchema, keptTree, misreadings, plainTexts, PRERENDER_VERSION, untranslated, type PrerenderFile } from "@/engine/prerender";
import { knownName, samePerson } from "@/engine/people";
import { promptsFingerprint, schemasFingerprint } from "@/engine/prerenderVersion";
import { getScenario, isScenarioId, SCENARIO_ORDER } from "@/engine/scenarios";
import { createGame } from "@/engine/setup";
import { en } from "@/engine/text";
import type { Localized } from "@/engine/types";
import type { Usage } from "@/server/chatgpt/responses";
import { rejectNonLocal } from "@/server/guard";
import { loadMapIndex } from "@/server/maps";
import { loadPeople } from "@/server/people";
import { askFill, askThreeLanguages, type AskOptions } from "@/server/setupBatch";
import { ndjsonResponse } from "@/server/stream";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 800;

/**
 * Making a prerendered start (engine/prerender.ts) on the owner's own plan,
 * for scripts/prerender.mjs: the start's three requests with every text in
 * English, Russian and Ukrainian at once, and – only when an answer left
 * some text in one language – a short request that fills them in. Open only
 * on this computer and only when the server was started with
 * GOT_PRERENDER=1; nowhere else does it exist.
 */
const closed = (request: Request) => rejectNonLocal(request) ?? (process.env.GOT_PRERENDER === "1" ? null : new Response("Not found", { status: 404 }));

/** The featured countries of each date's main start – what the script makes by default – and the fingerprints a file made now carries. */
export async function GET(request: Request) {
  const refused = closed(request);
  if (refused) return refused;
  return Response.json({ dates: Object.fromEntries(SCENARIO_ORDER.map((id) => [id, getScenario(id).featured])), schemas: schemasFingerprint(), prompts: promptsFingerprint() });
}

interface Call {
  label: string;
  answers: number;
  input: number;
  output: number;
  ms: number;
  model?: string;
}

const isText = (v: unknown): v is Localized => typeof v === "object" && v !== null && typeof (v as Localized).en === "string";

export async function POST(request: Request) {
  const refused = closed(request);
  if (refused) return refused;
  const body = (await request.json().catch(() => null)) as { scenario?: unknown; country?: unknown; model?: unknown } | null;
  const id = body?.scenario;
  const tag = typeof body?.country === "string" ? body.country : "";
  if (!isScenarioId(id) || !getScenario(id).countries[tag]) return Response.json({ error: "Unknown date or country." }, { status: 400 });
  const model = typeof body?.model === "string" && body.model ? body.model : undefined;
  await loadPeople();
  return ndjsonResponse(request, async ({ signal, progress }) => {
    const made = new Date();
    const scenario = getScenario(id);
    const index = await loadMapIndex(scenario.map);
    const begun = createGame(scenario, Object.values(index.regions), tag, made, "en");
    const calls: Call[] = [];
    let chars = 0;
    const options = (label: string): AskOptions => {
      const call: Call = { label, answers: 0, input: 0, output: 0, ms: 0 };
      const started = Date.now();
      calls.push(call);
      return {
        model,
        signal,
        onDelta: (d) => progress((chars += d.length)),
        onUsage: (u: Usage) => {
          call.answers += 1;
          call.input += u.input ?? 0;
          call.output += u.output ?? 0;
          call.model = u.model ?? call.model;
          call.ms = Date.now() - started;
        },
      };
    };

    // The government first, in English as the engine reads it, so the forces and the people are asked about its names.
    const government = keptTree((await askThreeLanguages("government", begun, index, options("government"))).reply);
    const english = GovernmentSetupSchema.parse(localize(government, "en"));
    const state = applyGovernment(begun, english, "en");
    const [forcesAsked, peopleAsked] = await Promise.all([askThreeLanguages("forces", state, index, options("forces")), askThreeLanguages("people", state, index, options("people"))]);
    const forces = keptTree(forcesAsked.reply);

    // Each person by name in the three languages: as the cabinet names them, or as the record does.
    const officials = ((government as { officials?: unknown[] }).officials ?? []).map((o) => (o as { name?: unknown }).name).filter(isText);
    const names = peopleAsked.names ?? [];
    const listed = ((keptTree(peopleAsked.reply) as { people?: unknown[] }).people ?? []) as { n?: unknown; bio?: unknown; speech?: unknown }[];
    const seen = new Set<number>();
    const people = listed.flatMap((p) => {
      const n = typeof p.n === "number" ? p.n : 0;
      const name = names[n - 1];
      if (!name || seen.has(n)) return [];
      seen.add(n);
      const named = officials.find((o) => samePerson(o.en, name)) ?? { en: name, ru: knownName(name, "ru"), uk: knownName(name, "uk") };
      return [{ name: named, bio: p.bio, speech: p.speech }];
    });

    // A text left in one language is put into the other two by a short request that gives each English back.
    let parts = { government, forces, people: people as unknown };
    const plain = [...plainTexts(parts)];
    let filled = 0;
    if (plain.length) {
      const ids = plain.map((_, i) => `t${i + 1}`);
      const answer = await askFill(Object.fromEntries(plain.map((t, i) => [ids[i], t])), en(scenario.countries[tag].name) || tag, scenario.startDate, options("fill"));
      const fills = new Map<string, Localized>();
      plain.forEach((t, i) => {
        const got = answer.texts[ids[i]];
        // A translation is taken only where its English is the text asked: a list slipped by one is refused, not used.
        if (got && got.en.trim() === t.trim() && got.ru.trim() && got.uk.trim()) fills.set(t, { en: t, ru: got.ru.replaceAll("—", "–").trim(), uk: got.uk.replaceAll("—", "–").trim() });
      });
      filled = fills.size;
      parts = { government: filledTree(government, (t) => fills.get(t)), forces: filledTree(forces, (t) => fills.get(t)), people: filledTree(people, (t) => fills.get(t)) };
    }

    const file: PrerenderFile = {
      version: PRERENDER_VERSION,
      scenario: id,
      country: tag,
      date: begun.date,
      model: calls.find((c) => c.model)?.model ?? model ?? "",
      made: made.toISOString(),
      schemas: schemasFingerprint(),
      prompts: promptsFingerprint(),
      ...parts,
    };
    const problems = [...misreadings("government", file.government), ...misreadings("forces", file.forces), ...misreadings("people", file.people)];
    return {
      file,
      stats: { calls, plain: plain.length, filled, untranslated: untranslated(parts).length, problems, ms: Date.now() - made.getTime(), ministries: forcesAsked.ministries?.length ?? 0, people: people.length, asked: names.length },
    };
  });
}
