import type { Locale } from "@/engine/types";

/**
 * Notes for the hint ladder (owner, 27 November 2026): what a place, event,
 * body or weapon is, and who a person is, in two or three sentences, for the
 * words the paintings' summaries and the notes themselves mark as
 * `[[id|words]]`, and for the speakers of the loading screen's quotes. A note
 * may mark other notes, the history's topics (i18n/history.ts) and the
 * glossary's terms, so a hint opens hints of its own (components/ui/Term.tsx),
 * as in Crusader Kings 3.
 *
 * They are fetched apart from the page, when the first hint that needs them
 * opens – two modules per language:
 * - `notes/` – places, events, bodies, weapons, and the people the
 *   paintings name, by a kebab-case id (`luftwaffe`, `tahrir-square`; a
 *   person by their id in public/data/people.json where they have one); what
 *   a topic of the history already explains is marked by the topic's id;
 * - `bios/` – the quotes' speakers, a short biography each, by their
 *   `person` id in scripts/quotes/quotes.json.
 * No id repeats across the two, a topic's or a glossary term's (tests/notes.test.ts).
 */

/** A note: its heading (a person's name with their years) and its text. */
export type Note = readonly [title: string, text: string];
export type Notes = Readonly<Record<string, Note>>;

type Module = Promise<{ default: Notes }>;

const SOURCES: Record<Locale, () => [Module, Module]> = {
  ru: () => [import("./notes/ru"), import("./bios/ru")],
  uk: () => [import("./notes/uk"), import("./bios/uk")],
  en: () => [import("./notes/en"), import("./bios/en")],
};

const loaded = new Map<Locale, Promise<Notes>>();

/** All the notes and biographies in a language, fetched once. */
export function loadNotes(locale: Locale): Promise<Notes> {
  let notes = loaded.get(locale);
  if (!notes) {
    notes = Promise.all(SOURCES[locale]()).then(([places, people]) => ({ ...places.default, ...people.default }));
    loaded.set(locale, notes);
  }
  return notes;
}
