import type { Locale, Localized, Text } from "./types";

/**
 * The dash rule of the model's texts. Asked for short dashes only, it sometimes put one inside a word as well
 * («6–я», «Северо–Западное», Ben–Gal in the prerendered starts of 1979, 1991 and 2014): a hyphen stays a hyphen.
 */
export const DASHES = "Use the short dash (–) only between words and in ranges, never the long one (—); a hyphen inside a word or a name stays a hyphen (-), as in 6-я, Северо-Западное, Ben-Gal.";

const vowel = /^[aeiou]/i;
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * A person's background without the word that makes them up. Asked to invent deputies where the record of a date is
 * thin, the model once wrote it into the text ("A fictional career analyst, he …", «Вымышленный аналитик …», «Вигаданий
 * …» in the prerendered starts of 1979, 1991, 1999 and 2022): the game never tells the player a person is invented.
 * "Invented" goes only after an article, where it describes the person – "he invented a fuse" stays.
 */
export function unfictional(text: string): string {
  return text
    .replace(/\b([Aa])n? (?:fictional|fictitious|invented|made-up) (?=(\p{L}))/gu, (_, a: string, next: string) => `${a}${vowel.test(next) ? "n" : ""} `)
    .replace(/(^|[.!?…]\s+)(?:Fictional|Fictitious) (\p{L})/gu, (_, start: string, next: string) => start + upper(next))
    .replace(/\b(?:fictional|fictitious) (?=\p{L})/gu, "")
    .replace(/(^|[.!?…]\s+)(?:Вымышленн|Выдуманн|Вигадан)\p{L}* (\p{L})/gu, (_, start: string, next: string) => start + upper(next))
    .replace(/(^|[^\p{L}])(?:вымышленн|выдуманн|вигадан)\p{L}* (?=\p{L})/gu, "$1");
}

/**
 * A trait's first words that are names and keep their capital in English: places, peoples, faiths and doctrines named
 * after people ("Moscow-oriented", "Orthodox", "Atlanticist"); in Russian and Ukrainian only places do.
 */
const NAMED =
  /^(?:moscow|kremlin|washington|beijing|peking|london|paris|berlin|kyiv|kiev|tehran|belgrade|ankara|warsaw|brussels|atlanticist|marx|lenin|stalin|mao|trotsk|tito|kemal|gaull|peron|thatcher|reagan|christian|catholic|orthodox|protestant|muslim|islam|jew|zion|buddh|hindu|shia|shii|sunni|confucian|arab|slav|soviet|western|eastern|american|british|english|french|german|russian|chinese|japanese|ukrainian|polish|serb|croat|albanian|macedonian|turkish|kurdish|persian|iranian|iraqi|israeli|afghan|pashtun|pakistani|indian|korean|vietnamese|cuban|lithuanian|latvian|estonian|belarus|moldovan|romanian|georgian|armenian|azerbaijani|kazakh|european|asian|african|latin|balkan|baltic|nordic|yugoslav|austrian|hungarian|czech|slovak|bulgarian|greek|italian|spanish|dutch|swiss|swedish|finnish|irish|scottish|canadian|mexican|egyptian|syrian|saudi|libyan|bosnian|montenegrin|sloven|kosovar|chechen|tatar|tibetan|москв|кремл|вашингтон|пекин|лондон|париж|берлин|киев|київ|тегеран|белград|бєлград|анкар|варшав|брюссел)/i;

/**
 * A trait as the game keeps it: a word of character, small like the rest of the line («скрытный», not «Скрытный») – the
 * model and the prerendered starts capitalise some and not others. An abbreviation (NATO-minded, КГБ) or a name the
 * trait begins with keeps its capital.
 */
export function traitCase(trait: string): string {
  const t = trait.trim();
  const first = t.split(/[\s\-–]/)[0];
  if (first.length < 2 || /\p{Lu}/u.test(first.slice(1)) || NAMED.test(first)) return t;
  return t.charAt(0).toLocaleLowerCase() + t.slice(1);
}

/** A person's traits as they enter the game – from the model's answers and the prerendered starts alike: four at most. */
export const traitsOf = (traits: readonly string[]): string[] => traits.slice(0, 4).map(traitCase);

/** The string for a locale, whether the text was authored in three or written in one. */
export function tr(text: Text | undefined, locale: Locale): string {
  if (text === undefined) return "";
  return typeof text === "string" ? text : text[locale] || text.en;
}

/** English, for the model. */
export function en(text: Text | undefined): string {
  return tr(text, "en");
}

/** The same string in every locale — for names that are not translated. */
export function same(value: string): Localized {
  return { ru: value, uk: value, en: value };
}

/** "united-states-virgin-islands" -> "United States Virgin Islands". */
export function titleCase(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

/** Lowercase ASCII words joined by dashes, as region ids and country tags are. */
export function slug(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
