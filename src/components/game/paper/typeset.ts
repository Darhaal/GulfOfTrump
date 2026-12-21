/**
 * The paper's typesetting (owner, 1 December: «переносы сделай красивые»). Every string the paper prints goes
 * through this one small typographer, in Russian, Ukrainian and English alike. A line never ends on a short word or
 * starts with a dash, and a figure never parts from its unit. The browser does the rest: `hyphens: auto` with the
 * paper's `lang`, `text-wrap: pretty` for paragraphs and `balance` for headlines.
 */
const NBSP = " ";

/** A spaced dash stays with the word before it: «Польша – страна», never a line opening on «–». */
const DASH = / ([–—-]) /g;
/** Words of one or two letters (prepositions, conjunctions, particles: в, с, и, на, по, за, у, і, to, of, a) keep to the next word. */
const SHORT = /(?<=^|[\s(«„"“‘'])(\p{L}{1,2}) (?=\S|$)/gu;
/** A number keeps to its unit or the word it counts: «5,2 %», «30 тысяч», «22 сентября», «3 танка». */
const UNIT = /(\d) (?=[%‰$€£]|\p{L})/gu;
/** Groups of thousands: «30 000». */
const THOUSANDS = /(\d) (?=\d{3}(?!\d))/g;
/** A sign before a number: «№ 3», «$ 5». */
const SIGN = /([№§$€£]) (?=\d)/g;
/** A minus or a plus before a currency: «−$1 млрд» never breaks after the «−». */
const SIGNED = /([−+])(?=[$€£])/g;
/** A word joiner: no break, no space. */
const JOIN = "⁠";

/**
 * A string set for the paper: no-break spaces where a line must not break. In a justified column the short words stay
 * free (`justified`): a browser hyphenates no word glued to another by a no-break space, so «в ближайшие» could only
 * move whole and leave a hole in the line before it, and a justified column needs its hyphens more than a short word
 * needs the next one.
 */
export function typeset(text: string, justified = false): string {
  const set = text.replace(DASH, `${NBSP}$1 `);
  return (justified ? set : set.replace(SHORT, `$1${NBSP}`)).replace(UNIT, `$1${NBSP}`).replace(THOUSANDS, `$1${NBSP}`).replace(SIGN, `$1${NBSP}`).replace(SIGNED, `$1${JOIN}`);
}

/** The units a figure may carry, in the three languages: shares, points, money, thousands. */
const UNITS = [
  "п\\.\\s?п\\.",
  "п\\.",
  "pp",
  "pts?",
  "млн",
  "млрд",
  "трлн",
  "тыс\\.",
  "тис\\.",
  "тысяч\\p{L}*",
  "тисяч\\p{L}*",
  "миллион\\p{L}*",
  "миллиард\\p{L}*",
  "мільйон\\p{L}*",
  "мільярд\\p{L}*",
  "million\\p{L}*",
  "billion\\p{L}*",
  "thousand\\p{L}*",
  "bn",
].join("|");

/**
 * A figure: a sign, a currency, the digits with their groups and decimals, and a unit. Not inside a word or a name
 * («Т-34», «Ju 87»).
 */
const FIGURE = new RegExp(`(?<![\\p{L}\\d\\-–.,/])(?:[+−]\\u2060?\\s?)?(?:[$€£]\\s?)?\\d+(?:\\s\\d{3})*(?:[.,]\\d+)?(?:\/\\d+)?(?:\\s?[%‰]|\\s(?:${UNITS})(?!\\p{L}))?`, "gu");
const MONTHS = [
  "январ", "феврал", "март", "апрел", "ма[йя]", "июн", "июл", "август", "сентябр", "октябр", "ноябр", "декабр",
  "січ", "лют", "берез", "квіт", "трав", "черв", "лип", "серп", "верес", "жовт", "листопад", "груд",
  "jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec",
].join("|");
/** A day before its month: «22 сентября». */
const DAY_THEN_MONTH = new RegExp(`^\\s(?:${MONTHS})`, "iu");
/** A day after its month: «September 22». */
const MONTH_THEN_DAY = new RegExp(`(?:${MONTHS})\\p{L}*\\.?\\s$`, "iu");
/** A year: «1939», «в 1939 году» – unless it counts something after it: «1200 солдат». */
const YEAR = /^(1[0-9]|20|21)\d\d$/;
const COUNTS = /^\s\p{L}/u;
const YEAR_WORD = /^\s(?:год|г\.|рок|рік|year)/iu;

/** A run of text and whether it is a figure the paper sets in semi-bold. */
export interface TypePart {
  text: string;
  figure: boolean;
}

/**
 * The figures in a text (owner, 1 December: «это газета, но игра»): losses, prices and shares stand out in semi-bold.
 * Years, days of a month, ordinals («7-я») and numbers in names stay plain.
 */
export function figureParts(text: string): TypePart[] {
  const parts: TypePart[] = [];
  let last = 0;
  for (const m of text.matchAll(FIGURE)) {
    const at = m.index ?? 0;
    const found = m[0];
    const after = text.slice(at + found.length, at + found.length + 12);
    const before = text.slice(Math.max(0, at - 14), at);
    const bare = /^\d+$/.test(found);
    const plain =
      (bare && YEAR.test(found) && (!COUNTS.test(after) || YEAR_WORD.test(after))) ||
      (bare && Number(found) <= 31 && (DAY_THEN_MONTH.test(after) || MONTH_THEN_DAY.test(before))) ||
      /^[-–]\p{L}/u.test(after) ||
      /№\s?$/.test(before);
    if (plain) continue;
    if (at > last) parts.push({ text: text.slice(last, at), figure: false });
    parts.push({ text: found, figure: true });
    last = at + found.length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), figure: false });
  return parts;
}
