import { z } from "zod";
import { plainBio } from "./bioRead";
import { clipView } from "./reports";
import { LANGUAGE } from "./prompts";
import { DASHES } from "./text";
import type { ChronicleEntry, GameState, Locale } from "./types";
import { mixedWords, unclear, wrongLanguage } from "./letters";
import { inOther, marksOf, mixes } from "./otherTexts";

/**
 * The game's language in what the game master writes (11 Dec 2026: qwen3.5:4b, a model on the player's computer, wrote
 * a Russian game's whole newspaper in English). A small model follows what it read last, so a model on this computer
 * reads the language rule at both ends of a request (server/llm.ts); and a finished turn whose texts came out mostly
 * in another script tells the player so, with a way to have them written again in the game's language – never asked
 * again by itself: at about four tokens a second that would cost the player twenty minutes they did not choose.
 */

/** The rule in the language's own words, then what it covers: JSON keys and anything a rule asks in English stay. */
export const LANGUAGE_RULE: Record<Locale, string> = { ru: "Пиши по-русски.", uk: "Пиши українською.", en: "Write in English." };

/** The rule as a request carries it, at the start of its instructions and at the end of its prompt. */
export const languageRule = (locale: Locale) =>
  `${LANGUAGE_RULE[locale]} (Every text the player reads is in ${LANGUAGE[locale]}; JSON keys, ids, tags and anything a rule asks in English stay as the rules say.)`;

export { MIN_LETTERS, mixedWords, scriptShare, wrongLanguage } from "./letters";

/** The texts of a turn's entry the game master wrote, by id: the story, its paper and events, and the ministers' reports. */
export function entryTexts(entry: ChronicleEntry): Record<string, string> {
  const texts: Record<string, string> = {};
  const put = (id: string, text: string | undefined) => {
    if (text?.trim()) texts[id] = text;
  };
  put("headline", entry.headline);
  put("narrative", entry.narrative);
  for (const v of entry.verdicts ?? []) put(`verdict.${v.n}`, v.note);
  entry.paper?.articles.forEach((a, i) => {
    put(`article.${i}.headline`, a.headline);
    put(`article.${i}.body`, a.body);
  });
  entry.paper?.abroad?.forEach((q, i) => {
    put(`abroad.${i}.source`, q.source);
    put(`abroad.${i}.text`, q.text);
  });
  put("market", entry.paper?.market);
  put("secret", entry.paper?.secret?.text);
  // The turn's events: the paper prints them on its world page (components/game/paper/build.ts).
  entry.events?.forEach((e, i) => {
    put(`event.${i}.title`, e.title);
    put(`event.${i}.body`, e.body);
  });
  for (const r of entry.reports ?? []) put(`report.${r.ministry}`, r.text);
  return texts;
}

/** The entry reads in another language than the game's, taken as a whole: the player is told, with a way to rewrite it. */
export const entryInOtherLanguage = (entry: ChronicleEntry, locale: Locale): boolean => wrongLanguage(Object.values(entryTexts(entry)).join("\n"), locale);

/**
 * What the player is told of a finished turn's language: "whole" – it reads in another language than the game's;
 * "words" – it reads in the game's, but some of its words mix the scripts (mixedWords); null – nothing to write again.
 * Either way the texts are written again in one request, and only when the player asks.
 */
export function turnLanguage(entry: ChronicleEntry, locale: Locale): "whole" | "words" | null {
  if (entryInOtherLanguage(entry, locale)) return "whole";
  return Object.values(entryTexts(entry)).some((text) => mixedWords(text).length > 0) ? "words" : null;
}

/** The entry's texts to write again: each that is itself in the other language, however short, or may be, and each with a word that mixes the scripts. */
export function toRewrite(entry: ChronicleEntry, locale: Locale): Record<string, string> {
  const whole = entryInOtherLanguage(entry, locale);
  return Object.fromEntries(
    Object.entries(entryTexts(entry)).filter(([, text]) => wrongLanguage(text, locale, 1, 1) || mixedWords(text).length > 0 || (whole && unclear(text, locale))),
  );
}

export const REWRITE_INSTRUCTIONS = (locale: Locale) => `You write again a few texts of Gulf of Trump, an alternate-history grand strategy game, in ${LANGUAGE[locale]}: they were written in another language by mistake, or have words that mix Latin and Cyrillic letters.
- The same meaning and the same facts: every name, number and date kept, nothing added and nothing left out.
- Names of people, places, parties and bodies as the press of that language writes them. Keep the register and about the length. ${DASHES}
- Every word in one script: a word that mixes Latin and Cyrillic letters (such as "Купяansk") is written whole, as that language writes it.
- A mark in a text, [[id|words]], stays where it is: the brackets and the id as they are, only its words written again.
- Answer every id given, each with its text in ${LANGUAGE[locale]}.
Answer with ONE JSON object and nothing else:
{ "texts": { "id": "string" } }`;

export const RewriteSchema = z.object({ texts: z.record(z.string(), z.string()).catch({}).default({}) });

export const buildRewritePrompt = (texts: Record<string, string>) => ["TEXTS (id: text):", ...Object.entries(texts).map(([id, t]) => `${id}: ${JSON.stringify(t)}`)].join("\n");

/**
 * How long a rewritten text or a translated name may run against the one it replaces: a sanity bound against a model
 * that runs on, not a figure the player meets. Set above what the game's own strings show, the same key in English and
 * in Russian or Ukrainian (11 Dec 2026, 959 pairs of 40 characters or more in English): the Russian runs 0.98 the
 * English at the median, 1.35 at the 99th percentile and 1.73 at most; the Ukrainian 0.96, 1.39 and 1.63. A short
 * string runs past 1.75 times its English by at most 17 characters (change.national.vote.no, 25 → 61). Between Russian
 * and Ukrainian, or into English, a text runs about as long or shorter.
 */
const LONGER = 1.75;
const ROOM = 20;
/** The most a text that replaces `before` may run (LONGER, ROOM). */
export const longestFor = (before: string): number => Math.ceil(before.length * LONGER) + ROOM;

/**
 * A rewritten biography's marks are whole, and only those it had, so each still opens its own note. It may come without
 * some of them: a text in the player's language with fewer hints is worth more than one in another with all, and the
 * notes nothing opens any more go with them (otherTexts.ts bioWith).
 */
const marksStand = (before: string, text: string): boolean => {
  const had = marksOf(before);
  const has = marksOf(text);
  return has !== null && has.every((id) => had?.includes(id));
};

/**
 * An answer's texts as they may stand: only ids that were asked, each now in the game's language, its words each in one
 * script, its marks whole, and no longer than the text it replaces allows. Anything else is dropped, and its text stays
 * as it was.
 */
export function readRewrite(asked: Record<string, string>, texts: Record<string, string>, locale: Locale): Record<string, string> {
  const kept: Record<string, string> = {};
  for (const [id, raw] of Object.entries(texts)) {
    const before = asked[id];
    const text = typeof raw === "string" ? raw.trim() : "";
    if (before === undefined || !text || inOther(text, locale) || mixes(text) || !marksStand(before, text)) continue;
    // A text with marks is taken whole or not at all: cut, it could end inside one.
    if (text.includes("[[") && plainBio(text).length > longestFor(plainBio(before))) continue;
    kept[id] = text.includes("[[") ? text : text.slice(0, longestFor(before));
  }
  return kept;
}

/** The entry with its rewritten texts in place; a report keeps its one paragraph (reports.ts clipView). */
export function withTexts(entry: ChronicleEntry, texts: Record<string, string>): ChronicleEntry {
  const at = (id: string, before: string) => texts[id] ?? before;
  const paper = entry.paper && {
    ...entry.paper,
    articles: entry.paper.articles.map((a, i) => ({ ...a, headline: at(`article.${i}.headline`, a.headline), body: at(`article.${i}.body`, a.body) })),
    ...(entry.paper.abroad ? { abroad: entry.paper.abroad.map((q, i) => ({ ...q, source: at(`abroad.${i}.source`, q.source), text: at(`abroad.${i}.text`, q.text) })) } : {}),
    ...(entry.paper.market ? { market: at("market", entry.paper.market) } : {}),
    ...(entry.paper.secret ? { secret: { ...entry.paper.secret, text: at("secret", entry.paper.secret.text) } } : {}),
  };
  return {
    ...entry,
    headline: at("headline", entry.headline),
    narrative: at("narrative", entry.narrative),
    ...(entry.verdicts ? { verdicts: entry.verdicts.map((v) => ({ ...v, note: at(`verdict.${v.n}`, v.note) })) } : {}),
    ...(paper ? { paper } : {}),
    ...(entry.events ? { events: entry.events.map((e, i) => ({ ...e, title: at(`event.${i}.title`, e.title), body: at(`event.${i}.body`, e.body) })) } : {}),
    ...(entry.reports ? { reports: entry.reports.map((r) => (texts[`report.${r.ministry}`] ? { ...r, text: clipView(texts[`report.${r.ministry}`]) } : r)) } : {}),
  };
}

/**
 * The game with a turn's texts written again, each only where the one it was written for still stands: a turn taken back
 * and played again has texts of its own under the same number.
 */
export function turnWith(state: GameState, turn: number, asked: Record<string, string>, texts: Record<string, string>): GameState {
  const entry = state.chronicle.find((e) => e.turn === turn);
  if (!entry) return state;
  const now = entryTexts(entry);
  const fits = Object.fromEntries(Object.entries(texts).filter(([id]) => asked[id] !== undefined && now[id] === asked[id]));
  return Object.keys(fits).length ? { ...state, chronicle: state.chronicle.map((e) => (e === entry ? withTexts(e, fits) : e)) } : state;
}
