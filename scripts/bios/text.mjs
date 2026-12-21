// The text rules of scripts/bios/build.mjs, apart so tests/portrait-bios.test.ts can run them: a Wikipedia lead is tidied (the
// marks and bracketed pronunciations a game card should not show are taken out, the dashes made short) and cut to whole sentences.
// Nothing is reworded: what is left is Wikipedia's own words.

/**
 * IPA letters no ordinary word of these languages is spelled with, and the stress, length and tie marks. The schwa (ə, U+0259) is left
 * out on purpose: Azerbaijani and Tatar names ("Heydər") are spelled with it.
 */
const IPA_CHAR = /[\u0250-\u0258\u025a-\u02b8\u02c8\u02cc\u02d0\u02e0-\u02e4\u0361]/;

/** The words that say "pronounced" (no language needed), lower case. */
const SAYS = new Set(["pronunciation", "pronounced", "ipa", "мфа", "произношение", "произносится", "вимова", "вимовляється", "вимов.", "вим.", "произн."]);

/** The language names English Wikipedia puts before a pronunciation, lower case; the first of two-word labels like "Brazilian Portuguese". */
const LANGUAGES = new Set([
  "french", "german", "italian", "spanish", "portuguese", "brazilian", "european", "latin", "american", "polish", "romanian", "vietnamese",
  "swedish", "finland", "finnish", "indonesian", "turkish", "lithuanian", "latvian", "albanian", "hungarian", "tagalog", "dutch", "arabic",
  "hindi", "hindustani", "czech", "slovak", "slovene", "croatian", "serbian", "serbo-croatian", "afrikaans", "malayalam", "norwegian", "danish",
  "icelandic", "breton", "sicilian", "estonian", "kinyarwanda", "gujarati", "marathi", "galician", "swahili", "yoruba", "persian", "swazi",
  "telugu", "catalan", "malay", "bengali", "ukrainian", "russian", "japanese", "thai", "korean", "chinese", "greek", "hebrew", "urdu", "tamil",
  "welsh", "irish", "scottish", "gaelic", "basque", "georgian", "armenian", "azerbaijani", "kazakh", "uzbek", "mongolian", "burmese", "khmer",
]);

const TOKEN = /([\p{L}\p{M}.'’-]+)\s*$/u;

/**
 * How many characters before a bracketed pronunciation are its label ("French: ", "Brazilian Portuguese pronunciation: ", "фр. вимова: ",
 * "Німецька: ", ", pronounced "), or 0 when there is none. A label is the word before a colon, with the words that make it one – a
 * pronunciation word, a language name, a lower-case word, an abbreviation with a dot – and never a name: "Ludwig Beck Німецька: [" loses
 * "Німецька: " only.
 */
function labelLength(before) {
  // "pronounced [", "МФА [": no colon.
  const bare = /(,\s*|\s|\()([\p{L}.]+)\s*$/u.exec(before);
  const colon = /([\p{L}\p{M}.'’-]+):\s*$/u.exec(before);
  // (an opening bracket before the word stays)
  if (!colon) return bare && SAYS.has(bare[2].toLowerCase()) ? before.length - bare.index - (bare[1] === "(" ? 1 : 0) : 0;
  let start = colon.index;
  const keyword = SAYS.has(colon[1].toLowerCase());
  for (let i = 0; i < 3; i++) {
    const t = TOKEN.exec(before.slice(0, start).trimEnd());
    if (!t) break;
    const word = t[1];
    const low = word.toLowerCase();
    const afterDelimiter = /[(;,]\s*$/.test(before.slice(0, before.slice(0, start).trimEnd().length - word.length));
    // A lower-case word or an abbreviation joins the label; so does a language name; a capital word only right after a delimiter, in front of a pronunciation word.
    const joins = low === word || /^\p{L}{1,5}\.$/u.test(word) || LANGUAGES.has(low) || (keyword && afterDelimiter);
    if (!joins) break;
    start = before.slice(0, start).trimEnd().length - word.length;
  }
  return before.length - start;
}

/** Brackets and slashes that hold a pronunciation, and the label before each, taken out. */
function dropPronunciations(text) {
  const group = /\[([^\]\n]{1,160})\]|\/([^/\n]{1,80})\//g;
  let out = "";
  let last = 0;
  let m;
  while ((m = group.exec(text))) {
    const content = m[1] ?? m[2];
    const before = text.slice(Math.max(last, m.index - 80), m.index);
    const label = labelLength(before);
    const ipa = IPA_CHAR.test(content);
    // Letters only (plain-spelled pronunciation): taken out only after a label.
    const plain = label > 0 && /^[\p{L}\p{M}'’ .-]+$/u.test(content);
    if (!ipa && !plain) {
      // Not one: try again from the next character, so a slash that closes nothing does not hide the next pair.
      group.lastIndex = m.index + 1;
      continue;
    }
    out += text.slice(last, m.index - label);
    last = m.index + m[0].length;
  }
  return out + text.slice(last);
}

/** Between two delimiters, a stretch of words ("(исп. Plutarco Elías Calles, pluˈtarko eˈli.as ˈkaʎes; 25 сентября"). */
const SEGMENT = /([(;,]\s*)([^;,()[\]\n]{2,100})(?=[;,)])/g;

/** A word spelled in IPA with no brackets round it: a stress or length mark, or two IPA letters; never a Cyrillic word. */
const isIpaWord = (word) => !/\p{Script=Cyrillic}/u.test(word) && (/[\u{2c8}\u{2cc}\u{2d0}\u{361}]/u.test(word) || (word.match(new RegExp(IPA_CHAR.source, "gu")) ?? []).length >= 2);

/** The bare IPA words of a stretch dropped (the rest of it, a name next to them, stays). */
const withoutBareIpa = (whole, delimiter, segment) => {
  const words = segment.split(/\s+/).filter(Boolean);
  const kept = words.filter((w) => !isIpaWord(w));
  return kept.length === words.length ? whole : delimiter + kept.join(" ");
};

/** The label a pronunciation left behind when only its sounds were dropped: "(pronounced; born 1947)", "произношение: МФА:;". */
const DANGLING = /(?<![\p{L}-])(?:(?:pronounced|pronunciation|IPA|МФА|произношение|произносится|вимова|вимовляється)(?:\s+(?:як|как))?\s*:?\s*)+(?=[;,)])/giu;

/** The abbreviations of a language's name that open the foreign form of a name in a lead: "(англ. …", "(нем. …", "(ивр. …". */
const LANGUAGE_LABEL = "(?:англ|нем|нім|фр|исп|ісп|итал|італ|лат|пол|укр|рус|рос|швед|фин|фін|норв|дат|нидерл|нід|греч|грец|яп|кит|араб|ивр|івр|перс|тур|порт|чеш|венг|угор|рум|болг|серб|хорв|лит|эст|ест|груз|арм|кор|вьет|в'єт|тайск|тай|исл|осман|кхмер|бел|біл|нар|род|н)";
const OPENS_WITH_LABEL = new RegExp(`^\\(\\s*(?:${LANGUAGE_LABEL}\\.|\\p{Lu}\\p{Ll}+(?: \\p{Lu}\\p{Ll}+)?:)`, "u");
const LABEL_IN_TEXT = new RegExp(`(?<=\\s)${LANGUAGE_LABEL}\\.(?=\\s)`, "u");

/**
 * Brackets Wikipedia's plain text leaves unbalanced where it dropped a foreign name or a template: "(араб. X); 1892 – 1970) –" closed
 * too early, "Паркинсон англ. Cecil; 1931 – 2016) –" never opened, "(рум. X; 1854 – 1925, Бузэу – румынский" never closed. Each is
 * mended where the text itself shows the place; a stray "{" or "}", an empty "(пол.);" label and a bracket opened inside a bracket
 * on a date ("Hsieh); (род. 1946)") go. Anything else stays as it is.
 */
function mendBrackets(line) {
  const depthAt = (t, at) => t.slice(0, at).split("(").length - t.slice(0, at).split(")").length;
  let text = line
    .replace(/[{}]/g, "")
    .replace(/,?\s*МФА\s*\(\p{L}{2,8}\.\)/gu, "")
    .replace(/\(\s*;\s*/g, "(")
    .replace(/\(\p{L}{2,8}\.\)\s*;\s*/gu, "(")
    .replace(/([;,])\s*\((?=\s*(?:\d|нар\.|нар\s|род\.|born\b|н\.))/gu, (m, sign, at, whole) =>
      whole.split("(").length > whole.split(")").length && depthAt(whole, at) > 0 ? `${sign === "," ? ";" : sign} ` : m,
    );
  for (let round = 0; round < 3; round++) {
    const stack = [];
    let stray = -1;
    const early = []; // a ")" that closed a foreign name's bracket in front of "; 1892" or ", род.": the candidates for "closed too early"
    for (let i = 0; i < text.length; i++) {
      if (text[i] === "(") stack.push(i);
      else if (text[i] === ")") {
        const open = stack.pop();
        if (open === undefined) {
          stray = i;
          break;
        }
        if (OPENS_WITH_LABEL.test(text.slice(open)) && /^\)\s*[;,]\s/.test(text.slice(i))) early.push(i);
      }
    }
    if (stray >= 0) {
      if (early.length) {
        const at = early.at(-1);
        text = text.slice(0, at) + text.slice(at + 1);
        continue;
      }
      // Else the bracket was never opened: it opens at the language label ("англ.", "исл.") or, after a bare name, at the first ";".
      const head = text.slice(0, stray);
      const label = LABEL_IN_TEXT.exec(head.slice(0, 200));
      const bare = /^[^.;(),]{3,60}(?=; )/u.exec(head);
      if (label) text = `${text.slice(0, label.index).replace(/[\s,;]+$/, "")} (${text.slice(label.index)}`;
      else if (bare) text = `${bare[0]} (${text.slice(bare[0].length + 2)}`;
      else text = text.slice(0, stray) + text.slice(stray + 1); // no place for it to open: the stray ")" goes
      continue;
    }
    if (stack.length) {
      // The bracket of a name and dates never closed: it closes in front of the dash that begins the description ("… – румынский", or "…1958) – Папа").
      let open = 0;
      let fixed = false;
      for (let i = 0; i < text.length && !fixed; i++) {
        if (text[i] === "(") open++;
        else if (text[i] === ")") open--;
        else if (open > 0 && text.startsWith(" \u2013 ", i) && (/^\p{Ll}/u.test(text.slice(i + 3)) || (text[i - 1] === ")" && /^\p{Lu}/u.test(text.slice(i + 3))))) {
          text = `${text.slice(0, i)})${text.slice(i)}`;
          fixed = true;
        }
      }
      if (!fixed) {
        // Else it closes where the description begins ("…, is a politician") or, at the latest, where its sentence stops.
        const verb = /,\s+(?=(?:is|was)\s+(?:a|an|the)\b)/.exec(text);
        const stop = sentenceEnds(text).find((e) => e > stack.at(-1));
        if (verb && depthAt(text, verb.index) > 0) text = `${text.slice(0, verb.index)})${text.slice(verb.index + 1)}`;
        else if (stop && text[stop - 1] === ".") text = `${text.slice(0, stop - 1)})${text.slice(stop - 1)}`;
        else break;
      }
      continue;
    }
    break;
  }
  return text;
}

/**
 * Quotation marks Wikipedia's text leaves unpaired: "«Громадяни»»" (the closing mark twice), a straight quote that opens a «quotation»,
 * a “ or „ closed with a straight one ("Hunger Chancellor\"", „Charlie").
 */
function mendQuotes(line) {
  let text = line;
  const count = (c) => text.split(c).length - 1;
  if (count("\u00bb") > count("\u00ab")) text = text.replace(/\u00bb\u00bb/g, "\u00bb");
  if (count("\u00bb") > count("\u00ab")) text = text.replace(/(^|[\s(])"(?=\p{L})/u, "$1\u00ab");
  return text.replace(/([\u201c\u201e][^\u201c\u201d\u201e"\n]{1,60})"/gu, (_, head) => `${head}${head[0] === "\u201e" ? "\u201c" : "\u201d"}`);
}

/** A lead's text tidied: no stress marks, no pronunciations, short dashes, no marks left over where they were. */
export const tidy = (text) =>
  tidyMarks(text)
    .split("\n")
    .map((line) => mendQuotes(mendBrackets(line)))
    .join("\n");

const tidyMarks = (text) =>
  dropPronunciations(
    text
      .replace(/\u2014/g, "\u2013")
      .replace(/\[\[/g, "[")
      // A stress mark (combining acute) after a Cyrillic letter, or after a Latin one inside a Cyrillic word; the precomposed letters (é, ѓ) stay.
      .replace(/(?<=\p{Script=Cyrillic})([A-Za-z])\u{301}/gu, "$1")
      .replace(/([A-Za-z])\u{301}(?=\p{Script=Cyrillic})/gu, "$1")
      .replace(/(?<=\p{Script=Cyrillic})\u{301}+/gu, "")
      .replace(/[\u00ad\u200b]/g, ""),
  )
    .replace(SEGMENT, withoutBareIpa)
    .replace(DANGLING, "")
    // Markup that came through with the extract: a stray "</noinclude>" or "</link>", an infobox parameter ("|Наступник=",
    // "|box_width=", "|ім’я при народженні= |роки_діяльності=") and the "}}" that closed a template before the first sentence.
    .replace(/<\/?(?:noinclude|includeonly|onlyinclude|link|ref|span|small|sup|sub|br|div|nowiki)\b[^>]*>/gi, "")
    .replace(/\|[^\n=|]{1,80}=[^\n|]*/g, "")
    .replace(/^[}\s]+/, "")
    // Machine-readable leftovers of Wikipedia's infoboxes: "1959(19590205)", "1931[…]", "[⇨]", "[джерело?]".
    .replace(/\((?:\d{8}|\d{4}-\d{2}-\d{2}|\d{4}\p{L}+\d{1,2})\)/gu, "")
    // A year said twice: "1948(1948)".
    .replace(/\b(\d{4})\(\1\)/g, "$1")
    .replace(/\[(?:\u{2026}|\u{21e8}|джерело\?|уточнить|уточнити|прояснить|прояснити)\]/gu, "")
    // The "listen" link next to a pronunciation.
    .replace(/\s*\(\s*(?:слушать|прослушать|прослухати|слухати|listen)\s*\)/gi, "")
    // Punctuation left side by side where a pronunciation was: the last one stays.
    .replace(/[;,](?:\s*[;,])+/g, (run) => run.slice(-1))
    // A stripped pronunciation guide leaves "( UB-duul kə-LAHM; 15 October": the respelling goes, the dates stay.
    .replace(/\(\s+[^;()\d]{2,60};\s*/g, "(")
    .replace(/\(\s*[;,]\s*/g, "(")
    // "(US also; Russian: …": the English pronunciations were dropped, the label stayed.
    .replace(/\((?:(?:US|UK|AU|Brit\.?|Canadian|Australian)\s+)?also\s*[;,]\s*/g, "(")
    .replace(/\(\s*[;,]?\s*\)/g, "")
    .replace(/\s*[;,]\s*\)/g, ")")
    .replace(/\(\s+/g, "(")
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/ ([,.;:!?)])/g, "$1")
    // A paragraph that held only markup leaves a blank line behind.
    .replace(/\n[ \t]*(?=\n)/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

/** The sentence ends in a text: a full stop, a question or an exclamation mark, then a space or the end. */
export function sentenceEnds(text) {
  const ends = [];
  for (const m of text.matchAll(/[.!?…][»"”')]*(?=\s|$)/g)) {
    const end = m.index + m[0].length;
    // A sentence goes on after a stop when a lowercase letter follows: "в 1938–1939 гг. являлся", "14 жовтня 2018 р. папа", "2 Nov. and".
    const next = text.slice(end).trimStart()[0];
    if (next && /\p{Ll}/u.test(next)) continue;
    // Not "Jr.", an initial ("J. R."), or a short abbreviation: the word before the stop is a capital letter or two, or "St", "Mr".
    const before = text.slice(Math.max(0, m.index - 4), m.index);
    if (/(^|[\s("\u00ab\u201c\u201e])([A-ZА-ЯІЇЄҐ]|St|Mr|Dr|Jr|Sr|Mrs|Ms|г|т|д|н|св|им|тыс|млн|млрд)$/.test(before)) continue;
    // Nor a stop inside a «quotation» or a [link] that closes later: a sentence is not cut in the middle of what somebody said.
    const upto = text.slice(0, m.index);
    if (upto.split("\u00ab").length > upto.split("\u00bb").length && text.indexOf("\u00bb", end) !== -1) continue;
    if (upto.split("[").length > upto.split("]").length && text.indexOf("]", end) !== -1) continue;
    // Nor a stop inside a bracket that closes later: "(швед. Väinö Alfred Thomasson, фін. Väinö Alfred Tanner, рос. Вяйнё Таннер)".
    const opened = text.slice(0, m.index).split("(").length - text.slice(0, m.index).split(")").length;
    if (opened > 0 && text.indexOf(")", end) !== -1) continue;
    // Nor a dotted initialism ("J.P.", "U.S.", "D.C."): "…the corporation J.P. Morgan", "…commander, U.S. Army".
    if (/(?:^|[\s(])(?:\p{Lu}\.){2,}$/u.test(text.slice(0, m.index + 1))) continue;
    ends.push(end);
  }
  return ends;
}

/**
 * A first sentence too long to keep whole, cut where a clause ends (a comma, a semicolon or a dash) before `max`, never inside a
 * bracket or a «quotation», and marked with an ellipsis, so that a card never stops in the middle of a name.
 */
function clauseCut(text, max) {
  let head = text.slice(0, max);
  const stop = Math.max(head.lastIndexOf(", "), head.lastIndexOf("; "), head.lastIndexOf(" – "));
  head = head.slice(0, stop > max * 0.4 ? stop : Math.max(head.lastIndexOf(" "), 0));
  const open = (s, a, b) => s.split(a).length > s.split(b).length;
  while (head.length > 0 && (open(head, "(", ")") || open(head, "«", "»") || open(head, "[", "]"))) {
    const at = Math.max(open(head, "(", ")") ? head.lastIndexOf("(") : -1, open(head, "«", "»") ? head.lastIndexOf("«") : -1, open(head, "[", "]") ? head.lastIndexOf("[") : -1);
    head = head.slice(0, at).trimEnd();
  }
  return `${head.replace(/[\s,;:–-]+$/u, "")}…`;
}

/**
 * Wikipedia's plain-text extracts break a line inside a sentence now and then ("…Верховного Совета СССР 1-го, 2-го,\n3-го и 4-го
 * созывов"): a line is joined to the next when it does not end a sentence, or when the next one starts in lowercase.
 */
function joinBrokenLines(text) {
  const out = [];
  for (const line of text.split("\n")) {
    const prev = out.at(-1)?.trim() ?? "";
    const here = line.trim();
    const markup = /^[|{}<=]/;
    if (prev && here && !markup.test(prev) && !markup.test(here) && (!/[.!?…»"”')\]]$/.test(prev) || /^\p{Ll}/u.test(here))) out[out.length - 1] = `${prev} ${here}`;
    else if (prev && here && !markup.test(prev) && /^[,;)]/.test(here)) out[out.length - 1] = `${prev}${here}`;
    else out.push(line);
  }
  return out.join("\n");
}

/**
 * A lead that Wikipedia's extract itself leaves hanging ("…33-й президент Аргентины (1958–1962),", "…Верховного Совета:") goes back to
 * its last whole sentence, or loses the dangling mark; a lead that was only a name and dates ("… 1930) –") says nothing, so it is empty.
 */
function closeDangling(text) {
  if (!/[,;:–-]$/.test(text)) return text;
  const last = sentenceEnds(text).filter((e) => e < text.length).at(-1);
  if (last && last >= 40) return text.slice(0, last).trim();
  const stripped = text.replace(/[\s,;:–-]+$/, "");
  return /[–-]$/.test(text) && stripped.endsWith(")") ? "" : stripped;
}

/** A lead cut to one or two paragraphs of at most `max` characters, at a sentence end. */
export function cut(extract, max) {
  return closeDangling(cutLead(extract, max));
}

function cutLead(extract, max) {
  const paragraphs = joinBrokenLines(
    extract
      // A pronunciation Wikipedia broke over two paragraphs (an IPA tie letter, then a blank line, inside the brackets) is made one again, so it can be taken out whole.
      .replace(/\[[^\]]{0,200}\]/g, (m) => (IPA_CHAR.test(m) ? m.replace(/\s*\n+\s*/g, "") : m))
      // A wiki link Wikipedia broke over two lines ("[[Act of the Re-Establishment\n|re-establishment of the State]]") is its label.
      .replace(/\[\[[^\]|\n]*\n\|([^\]\n]*)\]\]/g, "$1")
      // A bracket opened at the end of a paragraph goes on in the next one ("born Nguyễn Phúc Vĩnh Thụy (" + "chữ Hán: …").
      .replace(/\(\s*\n+\s*/g, "("),
  )
    .split(/\n+/)
    .map(tidy)
    // A paragraph that is only a template remnant ("=", "|") is not text.
    .filter((p) => p.length > 0 && !/^[=|\s]+$/.test(p));
  if (!paragraphs.length) return "";
  let text = paragraphs[0];
  // A short first paragraph takes the second as well, if both fit.
  if (text.length < max * 0.4 && paragraphs[1] && text.length + 2 + paragraphs[1].length <= max) text = `${text}\n\n${paragraphs[1]}`;
  if (text.length <= max) return text;
  const ends = sentenceEnds(text);
  const fits = ends.filter((e) => e <= max);
  // Whole sentences up to the limit; if the first sentence alone is longer, that sentence (not cut in the middle of a fact) up to
  // two thirds as much again (800 for 480, the most a card's lead may be); a longer one is cut at a clause, with an ellipsis.
  if (fits.length) return text.slice(0, fits.at(-1)).trim();
  const first = ends.find((e) => e > max);
  return first && first <= Math.round((max * 5) / 3) ? text.slice(0, first).trim() : clauseCut(text, max);
}
