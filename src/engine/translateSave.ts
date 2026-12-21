import { LANGUAGE } from "./prompts";
import type { GameState, Locale, Localized } from "./types";

/**
 * A played game put into another language (src/lib/played.ts): the game is
 * played once in English on the owner's plan, then its words are translated,
 * so the three files tell the same game – the same moves, dice and map – in
 * Russian and Ukrainian (scripts/translate-save.mjs through the dev-only
 * /api/dev/translate-save).
 *
 * Only what the game master and the player wrote is translated: the
 * chronicle, letters, ministers' words, the cabinet's names and posts, party
 * and war names. Ids, tags, dates, enums and the engine's own data (the
 * countries and provinces, which the interface names from the scenario in
 * every language) stay as they are. Names come from the game's own
 * three-language data first – the scenario's countries, the date's
 * prerendered start, the record of known people – and only the rest is asked.
 */

/** Parts of the state the engine fills from its own data and the interface names in each language. */
const ENGINE_PARTS: ReadonlySet<string> = new Set([
  "countries",
  "regions",
  "alliances",
  "garrisons",
  "armyOrders",
  "placeNames",
  "inventions",
  "cabinetWeek",
  "cabinetShape",
  "partyEmblems",
  "partyImages",
  "partyColours",
  "portraitImages",
  "envoys",
  "delegation",
  "delegationInPerson",
  "budgetSet",
  "colonies",
]);

/**
 * Keys whose strings are ids, tags, dates or enums wherever they appear. Not "members": an alliance's are tags, which
 * ID_LIKE keeps, but a cabinet plot's are people by name (engine/intrigue.ts plotOf), translated as the officials' names are.
 */
const ID_KEYS: ReadonlySet<string> = new Set([
  "id",
  "seed",
  "scenarioId",
  "variant",
  "player",
  "mode",
  "step",
  "kind",
  "type",
  "status",
  "date",
  "from",
  "to",
  "createdAt",
  "updatedAt",
  "country",
  "countries",
  "tag",
  "owner",
  "controller",
  "holder",
  "contested",
  "side",
  "attacker",
  "attackers",
  "defender",
  "defenders",
  "participants",
  "portrait",
  "emblem",
  "color",
  "colour",
  "image",
  "model",
  "advisor",
  "ministry",
  "role",
  "region",
  "regions",
  "province",
  "agenda",
  "gender",
  "adm0",
]);

/** Records kept by an order's text (engine/orderMeta.ts): their keys are the orders, translated as the orders are. */
const BY_ORDER: ReadonlySet<string> = new Set(["orderMeta"]);

/** Keys whose strings are words for the reader even when they are one lowercase word ("cautious"). */
const WORD_KEYS: ReadonlySet<string> = new Set(["traits", "manner", "faction", "headline", "note", "summary", "text", "body"]);

/** An id, a tag or an enum: one lowercase token. */
const ID_LIKE = /^[a-z0-9]+(?:[-_|:.][a-z0-9]+)*$/;
const LETTER = /\p{L}/u;
const NOT_WORDS = /^(?:https?:|data:|\/|#[0-9a-f]{3,8}$)/i;

const plain = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
/** A text already in the three languages. */
const isLocalized = (v: Record<string, unknown>) => typeof v.en === "string" && (typeof v.ru === "string" || typeof v.uk === "string");
/** A record by language ({ en: … }), as the biographies and speech are kept: each file keeps its own language only. */
const isByLanguage = (v: Record<string, unknown>) => "en" in v && Object.keys(v).every((k) => k === "en" || k === "ru" || k === "uk");

/** Whether a string at this key is words for the reader. */
function isWords(key: string, text: string): boolean {
  if (!LETTER.test(text) || ID_KEYS.has(key) || NOT_WORDS.test(text)) return false;
  return WORD_KEYS.has(key) || !ID_LIKE.test(text);
}

/** Each string of a value with its key, path and whether it is words; the engine's parts left out. */
function walk(value: unknown, key: string, at: string, seen: (text: string, key: string, at: string) => void, top = false): void {
  if (typeof value === "string") return seen(value, key, at);
  if (Array.isArray(value)) return value.forEach((v) => walk(v, key, `${at}[]`, seen));
  if (!plain(value) || isLocalized(value)) return;
  if (isByLanguage(value)) return walk(value.en, key, `${at}.en`, seen);
  for (const [k, v] of Object.entries(value)) {
    if (top && ENGINE_PARTS.has(k)) continue;
    if (BY_ORDER.has(k) && plain(v)) {
      for (const [order, meta] of Object.entries(v)) {
        seen(order, "orders", `${at}.${k}.(order)`);
        walk(meta, k, `${at}.${k}.{}`, seen);
      }
    } else walk(v, k, `${at}.${k}`, seen);
  }
}

/** A path with its records' ids folded, for the dry run's review: `.diplomacy.{}[].text`. */
const shapeOf = (at: string) =>
  at.replace(/\.(diplomacy|advice|bios|bioNotes|speechProfiles|deputyAdvice)\.[^.[]+/g, ".$1.{}").replace(/\.[^.[]*[-|:\d][^.[]*/g, ".{}");

/**
 * The texts of a save to translate, each once; and, for review before anything is asked, how many were found at each
 * path, and the strings with spaces that were left as ids by their key (a key wrongly taken for an id shows there).
 */
export function saveTexts(state: GameState): { texts: string[]; paths: Record<string, number>; kept: Record<string, string> } {
  const texts = new Set<string>();
  const paths: Record<string, number> = {};
  const kept: Record<string, string> = {};
  walk(
    state,
    "",
    "",
    (text, key, at) => {
      const shape = shapeOf(at);
      if (isWords(key, text)) {
        texts.add(text);
        paths[shape] = (paths[shape] ?? 0) + 1;
      } else if (/\p{L}\s+\p{L}/u.test(text)) kept[shape] ??= text.slice(0, 80);
    },
    true,
  );
  return { texts: [...texts], paths, kept };
}

/** Dashes the player reads are short. */
export const shortDashes = (text: string): string => text.replaceAll("—", "–");

/**
 * The save with its words in another language: each text through `lookup` (the English kept where it has none, and
 * listed in `missing`), records by language given that language, every long dash shortened. With "en" it is the save
 * itself with its dashes shortened. Ids, numbers and the engine's parts are untouched.
 */
export function translatedSave(state: GameState, locale: Locale, lookup: (text: string) => string | undefined): { state: GameState; missing: string[] } {
  const missing = new Set<string>();
  const put = (text: string) => {
    if (locale === "en") return shortDashes(text);
    const got = lookup(text);
    if (got === undefined) missing.add(text);
    return shortDashes(got ?? text);
  };
  const copy = (value: unknown, key: string, top = false): unknown => {
    if (typeof value === "string") return isWords(key, value) ? put(value) : value;
    if (Array.isArray(value)) return value.map((v) => copy(v, key));
    if (!plain(value) || isLocalized(value)) return value;
    // A file is in one language, as a game played in it is: its records by language keep that language only.
    if (isByLanguage(value)) return { [locale]: locale !== "en" && value[locale] !== undefined ? value[locale] : copy(value.en, key) };
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => {
        if (top && ENGINE_PARTS.has(k)) return [k, v];
        // An order's record follows the order: the same text, translated the same way.
        if (BY_ORDER.has(k) && plain(v)) return [k, Object.fromEntries(Object.entries(v).map(([order, meta]) => [isWords("orders", order) ? put(order) : order, copy(meta, k)]))];
        return [k, copy(v, k)];
      }),
    );
  };
  return { state: copy(state, "", true) as GameState, missing: [...missing] };
}

/** Every text in the three languages a value holds (a prerendered start, the scenario's countries), by its English. */
export function localizedTexts(value: unknown, into = new Map<string, Localized>()): Map<string, Localized> {
  if (Array.isArray(value)) value.forEach((v) => localizedTexts(v, into));
  else if (plain(value)) {
    if (typeof value.en === "string" && typeof value.ru === "string" && typeof value.uk === "string") {
      const en = value.en.trim();
      if (en && value.ru.trim() && value.uk.trim() && !into.has(en)) into.set(en, { en, ru: shortDashes(value.ru.trim()), uk: shortDashes(value.uk.trim()) });
    } else for (const v of Object.values(value)) localizedTexts(v, into);
  }
  return into;
}

/** The names a batch's texts use, from the game's own data, for the request's glossary: only those that appear in it. */
export function glossaryFor(texts: readonly string[], names: ReadonlyMap<string, Localized>): Localized[] {
  const joined = texts.join("\n");
  return [...names.values()].filter((n) => n.en.length > 2 && n.en.length <= 60 && joined.includes(n.en));
}

/** Batches of texts of at most `limit` characters of English (a longer text alone), so an answer lands whole. */
export function batches(texts: readonly string[], limit = 6000): string[][] {
  const out: string[][] = [];
  let current: string[] = [];
  let size = 0;
  for (const t of texts) {
    if (current.length && size + t.length > limit) {
      out.push(current);
      current = [];
      size = 0;
    }
    current.push(t);
    size += t.length;
  }
  if (current.length) out.push(current);
  return out;
}

/** The request that translates a played game's texts; each answer gives the English back, so a slip is seen. */
export const TRANSLATE_INSTRUCTIONS = (country: string, date: string, glossary: readonly Localized[]) =>
  `You translate the texts of a played game of Gulf of Trump, an alternate-history grand strategy game, played as ${country} from ${date}, from English into ${LANGUAGE.ru} and ${LANGUAGE.uk}.
- They are the game's chronicle and news, letters between governments, ministers' reports and the player's orders. Write them as a good newspaper of each language would, keeping the meaning, the register, the paragraphs and about the length.
- Names of people as the press of each language wrote them then; countries, parties, bodies, posts, places and formations by the names each language knew them by.${
    glossary.length ? `\n- Where these names appear, use these forms (English = ${LANGUAGE.ru} = ${LANGUAGE.uk}):\n${glossary.map((g) => `  ${g.en} = ${g.ru} = ${g.uk}`).join("\n")}` : ""
  }
- Keep numbers, dates, markup, brackets and ids exactly as they are. Use short dashes (–), never long ones (—).
- For each id, copy its English text into "en" exactly as it is, then write "ru" and "uk".
Answer with JSON only:
{ "texts": { "id": { "en": "string", "ru": "string", "uk": "string" } } }`;
