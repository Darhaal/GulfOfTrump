import type { Locale } from "@/engine/types";
import type { Content } from "./langContent/types";

export type { Content };

/**
 * The content modules' texts in the browser: only the languages it has shown. The leaders, the terms and the dates'
 * orders travelled in all three languages with every page that shows them; each language is now a script of its own,
 * fetched with that language's interface strings (i18n/tables.browser.ts), so the page is first drawn with both in
 * hand. Put in the place of ./content.ts for the browser by the bundler (next.config.ts, `turbopack.resolveAlias`); the
 * two export the same names.
 */
const tables: Partial<Record<Locale, Content>> = {};
const loading: Partial<Record<Locale, Promise<void>>> = {};
let last: Locale | undefined;

// With the site pages' strings, in one script (./first/en.ts): the strings' loader asks for the same module.
const FILES: Record<Locale, () => Promise<Content>> = {
  en: () => import("./first/en").then((m) => m.content),
  ru: () => import("./first/ru").then((m) => m.content),
  uk: () => import("./first/uk").then((m) => m.content),
};

/** Before any language has come: nothing (a page waits for its language before it is drawn, i18n/routeLocale.tsx). */
const NONE: Content = { leaders: {}, glossary: {} as Content["glossary"], dateOrders: {} as Content["dateOrders"], history: { dates: {}, topics: {} } as unknown as Content["history"] };

/** A language's texts; those of the last language shown while this one is on its way, as with the interface strings. */
export const contentOf = (locale: Locale): Content => tables[locale] ?? (last ? tables[last] : undefined) ?? NONE;

/** Fetches a language's texts, once; settled when they are in hand. */
export function loadContent(locale: Locale): Promise<void> {
  return (loading[locale] ??= FILES[locale]().then(
    (content) => {
      tables[locale] = content;
      last = locale;
    },
    (error) => {
      // A failed fetch may be tried again.
      delete loading[locale];
      throw error;
    },
  ));
}
