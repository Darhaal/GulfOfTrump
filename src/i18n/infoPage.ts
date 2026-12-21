import type { ScenarioId } from "@/engine/types";

/**
 * The shape of the site's prose pages – how the AI game master works, how
 * to play, the download, the questions – rendered by
 * components/about/InfoPage.tsx and described to search engines by
 * lib/seo.ts infoJsonLd. Each page's text lives in its own file in three
 * languages; the server page resolves it for its address's language and
 * hands the client plain data, so no page loads the scenarios to show prose.
 *
 * A question is a heading answered in its first sentence, the form AI search
 * engines quote; every question on a page goes into its FAQPage.
 */

export type InfoIcon = "store" | "download" | "itch" | "code" | "globe" | "phone";

export type InfoBlock =
  /** Numbered steps, each with a screenshot from public/screens or none. */
  | { kind: "steps"; title: string; items: { title: string; body: string; image?: string; alt?: string }[] }
  /** Questions and answers; `folded` shows each as a line that opens (and counts as faq_open in GA4). */
  | { kind: "questions"; title?: string; folded?: boolean; items: InfoQuestion[] }
  /** A short list: tips, or examples set off as quotes. */
  | { kind: "list"; title: string; items: string[]; quotes?: boolean }
  /** Ways to get the game, each a card with its link. */
  | { kind: "options"; title: string; items: { title: string; body: string; href: string; cta: string; icon: InfoIcon }[] }
  /** Links to other pages of the site, in its language, or out of it (an address with its scheme). */
  | { kind: "links"; title?: string; items: { label: string; href: string }[] }
  /** Texts to copy whole: a label, the text and a button. */
  | { kind: "texts"; title: string; copy: string; copied: string; items: { label: string; text: string }[] }
  /** Pictures to download, each opening at full size. */
  | { kind: "gallery"; title: string; note: string; items: { src: string; alt: string; width: number; height: number }[] }
  /** The game's facts (lib/facts.ts). */
  | { kind: "facts" }
  /** Versions, newest first: each its day, its main features and its own page if it has one. */
  | { kind: "releases"; title: string; more: string; items: { version: string; title: string; date: string; features: string[]; href?: string }[] }
  /** What is new: a card for each change, its name and a sentence. */
  | { kind: "features"; title: string; items: { title: string; body: string }[] }
  /** A tour of the game's parts, each a large screenshot from public/screens, its name and two or three lines, under an anchor (`id`) the main page links to. */
  | { kind: "tour"; title: string; items: { id: string; title: string; body: string; image: string }[] }
  /** On a touch screen only: send the download page's link to the computer (components/PhoneHandoff.tsx). */
  | { kind: "handoff" }
  /** One line for the author's support page (SUPPORT_URL), shown only once it is set: voluntary, it unlocks nothing. */
  | { kind: "support"; text: string; link: string }
  /** The dates, each a card with its scene, its key countries, an order to try and its starts. */
  | { kind: "dates"; countriesLabel: string; orderLabel: string; /** The link from a card's summary to the whole of it on the date's page. */ more: string; items: InfoDate[] };

export interface InfoDate {
  id: ScenarioId;
  year: number;
  title: string;
  /** The day itself, written out. */
  date: string;
  tagline: string;
  /** The first sentences of the date's history (i18n/history.ts); its page has the whole of it, with who is who. */
  summary?: string;
  countries: string[];
  order?: { by: string; text: string };
  /** The day itself first, then the week before; each its label, its day written out and its page. */
  starts: { label: string; date: string; href: string }[];
}

export interface InfoPageContent {
  /** The page's address without its language, e.g. "/how-to-play". */
  path: string;
  title: string;
  /** The search result's line under the title, and the page's description in its structured data. */
  description: string;
  /** Opens the page with the game in one sentence (lib/facts.ts). */
  definition?: boolean;
  lead: string;
  /** A version's page: the day it came out (ISO), which makes it an Article. */
  published?: string;
  blocks: InfoBlock[];
  /** The closing card with the Store and the installer. */
  cta?: { title: string; body: string };
}

/** A question and its answer's paragraphs; `support` ends the answer with the support link under these words. */
export interface InfoQuestion {
  id?: string;
  q: string;
  a: string[];
  support?: string;
}

/** Every question on a page, in order: what its FAQPage repeats. */
export function pageQuestions(content: InfoPageContent): InfoQuestion[] {
  return content.blocks.flatMap((b) => (b.kind === "questions" ? b.items : []));
}
