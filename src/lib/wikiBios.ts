import type { Locale } from "@/engine/types";

/**
 * A short biography for every person of the portraits: the lead of their Wikipedia article in the player's language, cut to a
 * paragraph or two (scripts/bios/build.mjs writes it from Wikidata's sitelinks to public/data/people-bios.<locale>.json).
 * The text is Wikipedia's, under CC BY-SA 4.0 (public/data/people-bios.LICENSE.md): the card shows «Wikipedia» and the
 * licence under it, each a link, and the article's address is built from its title. A person with no article in a language
 * has no entry: the game master writes their card in play.
 */

/**
 * A person's lead in one language, by person id: the text (paragraphs apart by a blank line) and the article's title.
 * `from` is the Wikipedia language code of that article when the text is a translation of it (a person with no article in this
 * language, translated from the Russian or English one – scripts/bios/translated.uk.json – or, with no lead in any of the three
 * languages, from the article in their own language: "ko", "fr", "tr" … – scripts/bios/translated.other.json); without it the article
 * is in this language. A person with no article in any language has, instead, a line of what Wikidata states about them
 * (scripts/bios/wikidata.json): `from` is "wikidata" and the title is their Wikidata item's id – it is no lead, and no Wikipedia text.
 */
export type WikiBios = Readonly<Record<string, readonly [text: string, title: string, from?: string]>>;

/** The address of an article in a language's Wikipedia (`lang` is the Wikipedia's code, which is the player's language or the article's own). */
export const wikiUrl = (lang: string, title: string): string => `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;

/** The address of a Wikidata item, by its id ("Q42"): where a line built from Wikidata (`from` is "wikidata") links, its title being the id. */
export const wikidataUrl = (qid: string): string => `https://www.wikidata.org/wiki/${encodeURIComponent(qid)}`;

/** The licence of a line built from Wikidata: its data is public domain. */
export const WIKIDATA_LICENCE = { name: "CC0 1.0", url: "https://creativecommons.org/publicdomain/zero/1.0/" } as const;

/** The licence of the text, with its address. */
export const WIKI_LICENCE = { name: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" } as const;

/** What each language's file holds, once asked for: one fetch a language, kept; a file that did not come is asked for again next time. */
const files = new Map<Locale, Promise<WikiBios | null>>();

/** The leads in a language, fetched once; null if the file could not be had. */
export function loadWikiBios(locale: Locale): Promise<WikiBios | null> {
  let file = files.get(locale);
  if (!file) {
    file = fetch(`/data/people-bios.${locale}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<WikiBios>) : null))
      .catch(() => null);
    files.set(locale, file);
    void file.then((bios) => {
      if (!bios) files.delete(locale);
    });
  }
  return file;
}
