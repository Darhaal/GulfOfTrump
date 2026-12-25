import type { Locale } from "./types";

/**
 * How a text's letters show its language (engine/language.ts): its script, the letters only Russian or only Ukrainian
 * has, and words that mix the scripts. Light on purpose: the site's pages reach it through the engine's checks
 * (engine/fieldLanguage.ts), and nothing here may bring the prompts or the reports with it.
 */

/** The script each language is written in. */
const SCRIPT: Record<Locale, "cyrillic" | "latin"> = { ru: "cyrillic", uk: "cyrillic", en: "latin" };
const CYRILLIC = /\p{Script=Cyrillic}/gu;
const LATIN = /\p{Script=Latin}/gu;

/**
 * Fewer letters than this tell nothing: a name or a product title weighs too much. Measured on the game's own Russian
 * and Ukrainian strings (src/i18n/messages, 11 Dec 2026, ~4,400 keys each): among those of 40 letters or more one list
 * of product names is over half Latin (facts.platforms, 0.54); among those of 100 or more none reaches a third (0.30 RU,
 * 0.31 UK). A turn's story and paper run to thousands of letters.
 */
export const MIN_LETTERS = 100;

/**
 * "Most of the text": the share of letters in the language's script below which the text is taken as written in the
 * other. Our Russian and Ukrainian strings of 100 letters or more keep 0.69 or more in their own script (above), and a
 * text in the wrong script has next to none of the right one's (none in the 11 Dec paper written in English), so half
 * leaves a wide margin either way.
 */
export const MOST = 0.5;

/**
 * Russian and Ukrainian share the script: they are told apart by the letters only one of them has. Per 100 Cyrillic
 * letters of the game's own strings: 2.68 of ы э ъ ё in Russian and none of і ї є ґ; 7.92 of і ї є ґ in Ukrainian and
 * none of ы э ъ ё. A text is in the other language when the other's letters outnumber its own and there are at least
 * OTHER_LEAST of them: a name such as «Київ» in a Russian text is one. None of our ~4,400 strings in either language
 * fails it.
 */
export const OWN_LETTERS: Partial<Record<Locale, RegExp>> = { ru: /[ыэъё]/giu, uk: /[іїєґ]/giu };
const OTHER_LEAST = 2;
export const count = (text: string, letters: RegExp | undefined) => (letters ? (text.match(letters)?.length ?? 0) : 0);

/**
 * The share of a text's letters in its language's script, among Cyrillic and Latin ones (the scripts the game's
 * languages use); null when the text has too few for the share to mean anything.
 */
export function scriptShare(text: string, locale: Locale, min = MIN_LETTERS): number | null {
  const cyrillic = text.match(CYRILLIC)?.length ?? 0;
  const latin = text.match(LATIN)?.length ?? 0;
  const letters = cyrillic + latin;
  if (letters < min || letters === 0) return null;
  return (SCRIPT[locale] === "cyrillic" ? cyrillic : latin) / letters;
}

/**
 * A text written in another language than the game's: most of its letters in the other script (a Russian or Ukrainian
 * text in Latin letters, an English one in Cyrillic), or, in Russian and Ukrainian, the other language's own letters
 * outnumbering this one's. A name or a quote in another script or language inside a text passes. `min` and `least` are
 * lowered for one text of a turn already found in the other language.
 */
export function wrongLanguage(text: string, locale: Locale, min = MIN_LETTERS, least = OTHER_LEAST): boolean {
  const share = scriptShare(text, locale, min);
  if (share === null) return false;
  if (share < MOST) return true;
  const other = count(text, OWN_LETTERS[locale === "ru" ? "uk" : locale === "uk" ? "ru" : "en"]);
  return other >= least && other > count(text, OWN_LETTERS[locale]);
}

/** A word: a run of letters and their marks; a hyphen, an apostrophe or a digit ends it («IT-компания» is two). */
const WORD = /[\p{L}\p{M}]+/gu;
const HAS_CYRILLIC = /\p{Script=Cyrillic}/u;
/** The plain Latin letters: an accented one in a Ukrainian word is a stress mark («Катрíн»), not a slip. */
const HAS_LATIN = /[A-Za-z]/;

/**
 * The words of a text whose letters mix the Cyrillic and the Latin script: «Купяansk» for Купянск (qwen3.5:4b,
 * 18 Dec 2026), or a Latin «a» inside a Russian word. A name or a quote keeps one script, so such a word is always a
 * slip, however short the text and whatever the game's language. Counted on 18 Dec 2026: none in the game's Russian
 * and Ukrainian strings (src/i18n/messages, ~3,400 each), its scenarios' (~840 each) or the recorded ChatGPT answers
 * (scenarios/tutorialRecorded.ts, ~470 texts each); 16 in ~27,000 Wikipedia biographies, each a typo there.
 */
export const mixedWords = (text: string): string[] => (text.match(WORD) ?? []).filter((word) => HAS_CYRILLIC.test(word) && HAS_LATIN.test(word));

/**
 * A Russian or Ukrainian text with none of its own language's letters: a short headline such as «Сербская оборона под
 * угрозой» may be in either, so in a turn found in the other language it is written again too (12 Dec 2026, a
 * Ukrainian game's paper kept two Russian headlines after a rewrite).
 */
export const unclear = (text: string, locale: Locale): boolean =>
  OWN_LETTERS[locale] !== undefined && (scriptShare(text, locale, 1) ?? 0) >= MOST && count(text, OWN_LETTERS[locale]) === 0;
