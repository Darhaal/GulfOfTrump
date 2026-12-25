import { personFor } from "./people";
import type { BioNote, GameState, Locale } from "./types";

/**
 * Reading the biographies kept in a save: what a portrait's card shows (components/game/PersonBio.tsx), on a date's page
 * as in a game. Kept out of engine/bios.ts, which writes them and checks the model's answer with zod, so a page that only
 * shows portraits goes without the schema library. engine/bios.ts exports these too.
 */

/** Who a biography is about: a person known to the portrait data by their id, anyone else by their name. */
export const bioKey = (state: Pick<GameState, "date">, name: string): string => personFor(name, Number(state.date.slice(0, 4))).id;

/** The biography of a person in a language, if it has been written. */
export const bioOf = (state: Pick<GameState, "bios" | "date">, name: string, locale: Locale): string | undefined => state.bios?.[bioKey(state, name)]?.[locale];

/** The notes written with a person's biography in a language, if any. */
export const bioNotesOf = (state: Pick<GameState, "bioNotes" | "date">, name: string, locale: Locale): readonly BioNote[] | undefined =>
  state.bioNotes?.[bioKey(state, name)]?.[locale];

/** `[[id]]` or `[[id|words]]`, read as i18n/glossary.ts reads them (its REF); the engine keeps no glossary of its own. */
const MARK = /\[\[([A-Za-z][A-Za-z0-9-]*)(?:\|([^\]]*))?\]\]/g;

type Part = { text: string; id?: undefined } | { id: string; words?: string };

/** A text cut into its plain runs and its marks, in order. */
export function partsOf(text: string): Part[] {
  const parts: Part[] = [];
  let at = 0;
  for (const m of text.matchAll(MARK)) {
    if (m.index > at) parts.push({ text: text.slice(at, m.index) });
    parts.push({ id: m[1], words: m[2] });
    at = m.index + m[0].length;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts;
}

/** What a mark reads as: its words, else its id as words. */
export const wordsOf = (p: { id: string; words?: string }) => p.words?.trim() || p.id.replaceAll("-", " ");

/** A biography or a note as it reads, its marks taken out: for a prompt (engine/speech.ts) and for counting its length. */
export function plainBio(text: string): string {
  return partsOf(text)
    .map((p) => (p.id === undefined ? p.text : wordsOf(p)))
    .join("");
}
