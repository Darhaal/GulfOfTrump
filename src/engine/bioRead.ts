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
