import { z } from "zod";
import { ARMY_INSTRUCTIONS, buildArmyPrompt } from "./armyPrompts";
import { BIO_INSTRUCTIONS, BioSchema, buildBioPrompt } from "./bios";
import { ADVISOR_POST, ADVISORS, type AdvisorId } from "./cabinet";
import { DEPUTIES_INSTRUCTIONS } from "./deputyPrompts";
import { officialAt, officialLine } from "./government";
import { ministryOpen, ministryPersona } from "./ministries";
import { leaderOf, samePerson } from "./people";
import { buildPoliticsPrompt, LANGUAGE, SETUP_INSTRUCTIONS } from "./prompts";
export { ForcesSetupSchema, GovernmentSetupSchema, type ForcesReply, type GovernmentReply } from "./prerender";
import { SPEECH_INSTRUCTIONS, SpeechSchema } from "./speech";
import { DASHES, en } from "./text";
import type { GameState, Locale, MapIndex } from "./types";

/**
 * Everything a game needs before its first turn, asked for in three requests
 * rather than thirty: the government (the parties and the cabinet, the same
 * request as /api/game/politics), the forces (the army's organisation and
 * every ministry's deputies) and the people (the biography and the way of
 * speaking of the leader and each minister). Each request is the lazy ones'
 * own instructions and messages put together, and each part of the answer is
 * read by the lazy request's own schema; the engine applies it with the same
 * functions (engine/prerender.ts). The prerendered starts are made of the
 * same three requests with every text written in the three languages at
 * once (THREE_LANGUAGES, scripts/prerender.mjs).
 */

/** The parts of a game's start, in the order they are asked: the forces and the people need the government's names. */
export const SETUP_PARTS = ["government", "forces", "people"] as const;
export type SetupBatchPart = (typeof SETUP_PARTS)[number];

const ANSWER = "\nAnswer with ONE JSON object and nothing else:\n";
/** A lazy request's rules, without its answer's shape. */
const rulesOf = (instructions: string) => instructions.split(ANSWER)[0].trim();

// --- The government: the politics request with the cabinet, as it is. ---

export const GOVERNMENT_INSTRUCTIONS = (locale: Locale) => SETUP_INSTRUCTIONS(locale, ["politics", "officials"]);
export const buildGovernmentPrompt = (state: GameState) => buildPoliticsPrompt(state);

// --- The forces: the army's organisation and the deputies of every open ministry. ---

/** The ministries whose deputies are named at the start: every open one with a minister. */
export const deputyMinistries = (state: GameState): AdvisorId[] => ADVISORS.filter((m) => ministryOpen(state, m) && officialAt(state, ADVISOR_POST[m]));

export const FORCES_INSTRUCTIONS = (locale: Locale) => {
  const deputies = rulesOf(DEPUTIES_INSTRUCTIONS(locale)).replace("Name the deputies of one ministry of the player's government", "Name the deputies of each ministry listed under MINISTRIES");
  return `Two tasks in one answer, for the player's country on the date given.

TASK 1 – THE ARMED FORCES (the message's part FOR TASK 1).
${rulesOf(ARMY_INSTRUCTIONS(locale))}

TASK 2 – THE DEPUTIES (the message's part FOR TASK 2).
${deputies}
- Every ministry listed gets its own list, keyed by the ministry's id in brackets; a person is the deputy of one ministry only.
${ANSWER.trim()}
{ "formations": [{ "name": "string", "kind": "front|army|corps|fleet|air|reserve", "divisions": 0, "commander": "string", "character": "string", "theatre": "string", "provinces": ["id"], "note": "string" }], "deputies": { "ministry id": [{ "name": "string", "title": "string", "traits": ["string"], "manner": "string", "competence": 3, "loyalty": 3, "faction": "string", "bio": "string" }] } }`;
};

export function buildForcesPrompt(state: GameState, index: Pick<MapIndex, "regions" | "neighbors">, ministries: readonly AdvisorId[]): string {
  return [
    "=== FOR TASK 1 ===",
    buildArmyPrompt(state, index),
    "",
    "=== FOR TASK 2 ===",
    buildPoliticsPrompt(state, ministries),
    "",
    "MINISTRIES:",
    ...ministries.map((m) => {
      const chief = officialAt(state, ADVISOR_POST[m]);
      return `- [${m}] ${ministryPersona(state, m)} Its minister: ${chief ? officialLine(chief) : "the post is empty"}.`;
    }),
    "",
    "THE GOVERNMENT:",
    (state.officials ?? []).map((o) => `- ${officialLine(o)}`).join("\n") || "- not named yet",
  ].join("\n");
}

// --- The people: the leader and the ministers, their lives and their ways of speaking. ---

/** Who gets a biography and a way of speaking at the start: the leader first, then each member of the government, once. */
export function startPeople(state: GameState): string[] {
  const names: string[] = [];
  const add = (name: string | undefined) => {
    if (name && !names.some((n) => samePerson(n, name))) names.push(name);
  };
  add(leaderOf(state, state.player)?.name);
  for (const o of state.officials ?? []) add(o.name);
  return names;
}

export const PeopleSetupSchema = z.object({
  people: z
    .array(z.object({ n: z.number().int().min(1), bio: BioSchema.shape.bio, speech: SpeechSchema }))
    .max(40)
    .default([]),
});
export type PeopleReply = z.infer<typeof PeopleSetupSchema>;

export const PEOPLE_INSTRUCTIONS = (locale: Locale, startDate: string, date: string) => `Two things for each person listed under PEOPLE, by their number: a short biography ("bio") and how they speak ("speech").

THE BIOGRAPHY
${rulesOf(BIO_INSTRUCTIONS(locale, startDate))}

THE WAY OF SPEAKING
${rulesOf(SPEECH_INSTRUCTIONS(locale, date))}
- Every person listed gets an entry; write each one's own, not a shared one.
${ANSWER.trim()}
{ "people": [{ "n": 1, "bio": "string", "speech": { "register": "string", "phrases": ["string"], "argues": "string", "avoids": "string", "tics": "string" } }] }`;

/** The lines of the biography request about one person, without the country and date said once above them. */
const personLines = (state: GameState, name: string, startDate: string) =>
  buildBioPrompt(state, name, startDate)
    .split("\n")
    .filter((l) => l && !l.startsWith("COUNTRY:") && !l.startsWith("THE GAME BEGINS ON:") && !l.startsWith("Write the biography"));

export function buildPeoplePrompt(state: GameState, names: readonly string[], startDate: string): string {
  const country = state.countries[state.player];
  return [
    `COUNTRY: ${(country && en(country.name)) || state.player}`,
    `THE GAME BEGINS ON: ${startDate}; the story is now at ${state.date}.`,
    "",
    "PEOPLE:",
    ...names.flatMap((name, i) => [`${i + 1}.`, ...personLines(state, name, startDate).map((l) => `   ${l}`)]),
  ].join("\n");
}

/** The people's answer by name: an entry numbered past the list, or a second one for the same person, is left out. */
export function peopleByName(reply: PeopleReply, names: readonly string[]): { name: string; bio: string; speech: z.infer<typeof SpeechSchema> }[] {
  const seen = new Set<number>();
  return reply.people.flatMap((p) => {
    const name = names[p.n - 1];
    if (!name || seen.has(p.n)) return [];
    seen.add(p.n);
    return [{ name, bio: p.bio, speech: p.speech }];
  });
}

// --- The three languages of a prerendered start (scripts/prerender.mjs). ---

/**
 * Added to a request's English rules for a prerendered start: every text in
 * the three languages at once, where it is written, so no list of texts has
 * to be matched up with its translation afterwards.
 */
export const THREE_LANGUAGES = `
THREE LANGUAGES. This answer is kept in English, Russian and Ukrainian at once. Wherever the rules above ask for a text in English – a name, a title, a regime, an ideology, an abbreviation, a trait, a manner, a faction, a biography, a theatre, a note, a way of speaking, a turn of phrase – write instead an object { "en": "…", "ru": "…", "uk": "…" }: the same text in each language, as people of that language wrote it then (Leonid Brezhnev: Леонид Брежнев / Леонід Брежнєв; CPSU: КПСС / КПРС). A list of texts is a list of such objects. A person, party or body is written the same way everywhere in the answer. Russian and Ukrainian run longer than English: keep each language as short as the English, within the length the rules give the text. Everything else stays as the shape shows it: ids, kinds, statuses, laws, numbers, dates, colours, tags, province ids and the keys of lists.`;

/** A request's instructions for a prerendered start: its English rules and the three-language rule before its answer's shape. */
export function inThreeLanguages(instructions: string): string {
  const [rules, shape] = instructions.split(ANSWER);
  return `${rules.trim()}
${THREE_LANGUAGES.trim()}${ANSWER}${shape}`;
}

/** Texts a three-language answer left in one language, to be put into the other two: each answer gives the English back, so a slip is seen. */
export const FILL_INSTRUCTIONS = (country: string, date: string) => `You translate a few texts of Gulf of Trump, an alternate-history grand strategy game, about ${country} on ${date}, from English into ${LANGUAGE.ru} and ${LANGUAGE.uk}.
- Names of people as the press of each language wrote them then; parties, bodies, posts and formations by the names each language knew them by.
- Keep the meaning, the register and about the length. ${DASHES}
- For each id, copy its English text into "en" as it is, then write "ru" and "uk".
${ANSWER.trim()}
{ "texts": { "id": { "en": "string", "ru": "string", "uk": "string" } } }`;

export const FillSchema = z.object({ texts: z.record(z.string(), z.object({ en: z.string(), ru: z.string(), uk: z.string() })).default({}) });

export const buildFillPrompt = (texts: Record<string, string>) => ["TEXTS (id: English):", ...Object.entries(texts).map(([id, t]) => `${id}: ${JSON.stringify(t)}`)].join("\n");
