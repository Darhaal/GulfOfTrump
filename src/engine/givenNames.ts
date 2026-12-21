import { z } from "zod";
import { yearOf } from "./calendar";
import { longestFor, scriptShare, wrongLanguage } from "./language";
import { findKnown } from "./people";
import { LANGUAGE } from "./prompts";
import { DASHES } from "./text";
import type { ChronicleEntry, GameState, Locale, Localized } from "./types";
import { modelNames, type Met, type NameKind, type NameMap } from "./namesKept";

/**
 * The names the game master gives and the game keeps – parties, people, posts, wars, blocs, and the titles of protests,
 * plots, laws and decrees – in the languages known.
 * A name is written once, in the language the game was played in, and kept as it was written; a player who reads the
 * game in another language sees it through this map, by the name as it was written: the language it was given in
 * (stamped when it first appears) and those it was translated into when the player asked (POST /api/game/names). A save
 * never has a name rewritten, so ids and old chronicle rows stay as they are: a row names a party by the same string,
 * and shows through the same map. A name the data spells in three languages – a known person (engine/people.ts), a
 * country, war or bloc the engine named, a party of a prerendered start – takes the data's spelling and is never asked.
 */
export { ENGINE_PLOT_IDS, NAME_KINDS, modelNames, shownName, stampFromData, type Met, type NameKind, type NameMap } from "./namesKept";

/**
 * The language a text's letters show, when they show one (engine/language.ts): Latin is English; in Cyrillic, the
 * letters only one of Russian and Ukrainian has. A name is read letter by letter; a turn's prose by the bounds a text is.
 */
function lettersSay(text: string, long = false): Locale | undefined {
  const min = long ? undefined : 1;
  const least = long ? undefined : 1;
  const latin = scriptShare(text, "en", min);
  if (latin === null) return undefined;
  if (latin >= 0.5) return "en";
  if (wrongLanguage(text, "uk", min, least)) return "ru";
  if (wrongLanguage(text, "ru", min, least)) return "uk";
  return undefined;
}

/** The language a turn was played in: stamped, or in a save from before, what its prose shows. */
const entryLanguage = (entry: ChronicleEntry | undefined): Locale | undefined => entry && (entry.lang ?? lettersSay(`${entry.headline}\n${entry.narrative}`, true));

/** The language a game was played in: stamped at its start, or in a save from before, what its latest turn's prose shows. */
function gameLanguage(state: GameState): Locale | undefined {
  if (state.lang) return state.lang;
  for (let i = state.chronicle.length - 1; i >= 0; i--) {
    const lang = entryLanguage(state.chronicle[i]);
    if (lang) return lang;
  }
  return undefined;
}

/** A known person's name in the languages the people data spells it (engine/people.ts): the data's spelling wins. */
function knownSpellings(name: string, year?: number): Partial<Localized> | null {
  // Every word of the name theirs, and alive in the game's year (people.ts findKnown).
  const known = findKnown(name, year);
  if (!known) return null;
  return { en: known.name.en, ...(known.name.ru ? { ru: known.name.ru } : {}), ...(known.name.uk ? { uk: known.name.uk } : {}) };
}

/** Whether the parts of the game that hold names are the same objects: nothing named anew. */
const sameNamed = (a: GameState, b: GameState) =>
  a.chronicle === b.chronicle &&
  a.politics === b.politics &&
  a.officials === b.officials &&
  a.deputies === b.deputies &&
  a.wars === b.wars &&
  a.alliances === b.alliances &&
  a.countries === b.countries &&
  a.protests === b.protests &&
  a.bills === b.bills;

/**
 * The game after a change, with the names it did not have before written down in the language they were given in – the
 * game's language unless a name's own letters say another (a slip of a small model, or a foreign name kept as it is) –
 * and a known person's in every language the people data spells. The turns it added record the language too. A name
 * the game had before keeps what it had: in a save from before names were kept, it stays unwritten and is told by its
 * letters or by its turn (namesToTranslate).
 */
export function stampNames(before: GameState | null, after: GameState, locale: Locale): GameState {
  if (before && (before.id !== after.id || sameNamed(before, after))) return after;
  const had = before ? modelNames(before) : new Map<string, Met>();
  const names: NameMap = { ...after.names };
  let added = false;
  for (const [name, { kind }] of modelNames(after)) {
    if (had.has(name) || names[name]) continue;
    const known = kind === "person" ? knownSpellings(name, yearOf(after.date)) : null;
    names[name] = { [lettersSay(name) ?? locale]: name, ...known };
    added = true;
  }
  const from = before?.chronicle.length ?? 0;
  const dated = after.chronicle.some((e, i) => i >= from && !e.lang);
  if (!added && !dated) return after;
  return {
    ...after,
    ...(added ? { names } : {}),
    ...(dated ? { chronicle: after.chronicle.map((e, i) => (i >= from && !e.lang ? { ...e, lang: locale } : e)) } : {}),
  };
}

/** The language a kept name was given in, when it was written down (stampNames): the entry that is the name itself. */
const givenIn = (name: string, entry: Partial<Localized>): Locale | undefined => (Object.keys(entry) as Locale[]).find((l) => entry[l] === name);

/**
 * The names the player reads in another language than `locale`, with their kind: those not yet in `locale` whose
 * language – as written down, else their own letters, else the turn that named them, else the game's – is another. A
 * Russian or Ukrainian name with none of the letters that tell them apart is told by its turn's prose, which has them.
 */
export function namesToTranslate(state: GameState, locale: Locale): Map<string, NameKind> {
  const asked = new Map<string, NameKind>();
  const game = gameLanguage(state);
  for (const [name, { kind, entry }] of modelNames(state)) {
    const kept = state.names?.[name];
    if (kept?.[locale]) continue;
    const own = (kept && givenIn(name, kept)) ?? lettersSay(name) ?? (entry !== undefined ? entryLanguage(state.chronicle[entry]) : undefined) ?? game;
    if (own && own !== locale) asked.set(name, kind);
  }
  return asked;
}

/** The known people among the names asked, as the people data spells them in `locale`: never asked of the model. */
export function knownNames(asked: Record<string, NameKind>, locale: Locale, year?: number): Record<string, string> {
  const spelled: Record<string, string> = {};
  for (const [name, kind] of Object.entries(asked)) {
    const known = kind === "person" ? knownSpellings(name, year)?.[locale] : undefined;
    if (known) spelled[name] = known;
  }
  return spelled;
}

/**
 * The names shown in `locale` other than as given, by what the reader sees: the name as given, for the hover that tells
 * where a translated name came from (components/game/GameClient.tsx).
 */
export function givenByShown(names: NameMap | undefined, locale: Locale): Map<string, string> {
  const out = new Map<string, string>();
  for (const [given, spelled] of Object.entries(names ?? {})) {
    const shown = spelled[locale];
    if (shown && shown !== given) out.set(shown, given);
  }
  return out;
}

/**
 * The game with the translations into `locale` written down beside each name. A name never written down gets the
 * language its letters show too, when they show one, so the next language asks only for what is missing. Only the map
 * changes: the name the game keeps stays as it was given.
 */
export function withNames(state: GameState, locale: Locale, translated: Record<string, string>): GameState {
  const entries = Object.entries(translated);
  if (!entries.length) return state;
  const names: NameMap = { ...state.names };
  for (const [name, text] of entries) {
    const entry: Partial<Localized> = { ...names[name] };
    const own = names[name] ? undefined : lettersSay(name);
    if (own && own !== locale) entry[own] = name;
    entry[locale] = text;
    names[name] = entry;
  }
  return { ...state, names };
}

/**
 * The most names one request asks: a sanity bound on its size, not a figure the player meets, to keep one answer of a
 * small local model short. A game with more is asked again for the rest.
 */
export const MAX_NAMES = 80;
/** The longest name a request carries: a body's full name runs well under it. */
export const MAX_NAME_CHARS = 200;

export const NAMES_INSTRUCTIONS = (locale: Locale) => `You translate names from Gulf of Trump, an alternate-history grand strategy game, into ${LANGUAGE[locale]}: people, parties, bodies, posts, ideologies, wars and blocs that the game master named in another language, and the titles of protests, plots, laws and decrees.
- People as the press of that language wrote them then. Parties, bodies, posts, wars and blocs by the names that language knew them by; one it never knew, translated word for word. A title as that language's press would title it, with its names put the same way.
- A name only: no explanation, no quotes, no brackets. Abbreviations as that language writes them. ${DASHES}
- Answer every id given, each with its name in ${LANGUAGE[locale]}.
Answer with ONE JSON object and nothing else:
{ "names": { "id": "string" } }`;

export const NamesSchema = z.object({ names: z.record(z.string(), z.string()).catch({}).default({}) });

/** The names asked, each under a short id with its kind. */
export function namesAsked(names: Record<string, NameKind>): Record<string, { name: string; kind: NameKind }> {
  return Object.fromEntries(Object.entries(names).map(([name, kind], i) => [`n${i + 1}`, { name, kind }]));
}

/** The names to translate, one a line: its id, its kind and the name as a JSON string. */
export const buildNamesPrompt = (asked: Record<string, { name: string; kind: NameKind }>) =>
  ["NAMES (id (kind): name):", ...Object.entries(asked).map(([id, a]) => `${id} (${a.kind}): ${JSON.stringify(a.name)}`)].join("\n");

/**
 * An answer's names as they may stand, by the name they translate: only ids that were asked, each in `locale`, without
 * quotes, and no longer than the name it stands for allows (language.ts longestFor). Anything else is dropped, and the
 * name is shown as it was given.
 */
export function readNames(asked: Record<string, { name: string; kind: NameKind }>, reply: Record<string, string>, locale: Locale): Record<string, string> {
  const kept: Record<string, string> = {};
  for (const [id, raw] of Object.entries(reply)) {
    const name = asked[id]?.name;
    // Quotes round the whole name come off; a name's own quotes stay (Ліга «Земля і хліб»).
    const text = typeof raw === "string" ? raw.trim().replace(/^"([^"]*)"$/, "$1").replace(/^«([^«»]*)»$/, "$1").trim() : "";
    if (name === undefined || !text || text.length > longestFor(name) || wrongLanguage(text, locale, 1, 1)) continue;
    kept[name] = text;
  }
  return kept;
}

/**
 * How many of the asked ids an answer still being written has given a whole name: an id whose string has closed. The
 * button counts them while a slow model writes (two minutes for thirty names on a 4B model on a CPU, 12 Dec 2026).
 */
export function namesAnswered(written: string, asked: Record<string, unknown>): number {
  const ids = new Set<string>();
  for (const match of written.matchAll(/"(n\d+)"\s*:\s*"(?:[^"\\]|\\.)*"/g)) if (match[1] in asked) ids.add(match[1]);
  return ids.size;
}
