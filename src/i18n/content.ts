import type { Locale } from "@/engine/types";
import { content as en } from "./langContent/en";
import { content as ru } from "./langContent/ru";
import type { Content } from "./langContent/types";
import { content as uk } from "./langContent/uk";

export type { Content };

/**
 * The content modules' texts by language: the leaders (i18n/leaders.ts), the game's terms (i18n/glossary.ts) and the
 * dates' example orders (i18n/dateOrders.ts). On the server and in the tests every language is in hand. The browser
 * gets content.browser.ts in its place (next.config.ts, `turbopack.resolveAlias`), which fetches a language together
 * with its interface strings (i18n/tables.browser.ts); the two export the same names.
 */
const ALL: Record<Locale, Content> = { en, ru, uk };

/** A language's texts. */
export const contentOf = (locale: Locale): Content => ALL[locale];

/** Fetches a language's texts: here every language is in hand already. */
export function loadContent(locale: Locale): Promise<void> {
  void locale;
  return Promise.resolve();
}
