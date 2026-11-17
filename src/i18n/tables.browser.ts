import type { Locale } from "@/engine/types";
import type { Messages } from "./messages/en";

/**
 * The interface's strings in the browser: only the languages it has shown. The three languages travelled together in
 * one script of 875 KB, two thirds of it never read; each is now a script of its own, fetched when first shown. Put
 * in the place of ./tables.ts for the browser by the bundler (next.config.ts, `turbopack.resolveAlias`); the two
 * export the same names.
 */
const tables: Partial<Record<Locale, Messages>> = {};
const loading: Partial<Record<Locale, Promise<void>>> = {};
const listeners = new Set<() => void>();
let last: Locale | undefined;

const FILES: Record<Locale, () => Promise<Messages>> = {
  en: () => import("./messages/en").then((m) => m.en),
  ru: () => import("./messages/ru").then((m) => m.ru),
  uk: () => import("./messages/uk").then((m) => m.uk),
};

/** A language's strings; those of the last language shown while this one is on its way. */
export const tableOf = (locale: Locale): Messages | undefined => tables[locale] ?? (last ? tables[last] : undefined);

/** Whether a language's strings are in hand. */
export const hasMessages = (locale: Locale): boolean => Boolean(tables[locale]);

/** The language the page reads in now: the one asked for where its strings are in hand, else the last shown. */
export const shownLocale = (locale: Locale): Locale => (tables[locale] || !last ? locale : last);

/** The last language whose strings arrived; none before the first. */
export const lastShown = (): Locale | undefined => last;

/** Fetches a language's strings, once; settled when they are in hand. */
export function loadMessages(locale: Locale): Promise<void> {
  return (loading[locale] ??= FILES[locale]().then(
    (table) => {
      tables[locale] = table;
      last = locale;
      for (const listener of listeners) listener();
    },
    (error) => {
      // A failed fetch may be tried again.
      delete loading[locale];
      throw error;
    },
  ));
}

/** Tells a listener when a language's strings arrive. */
export function onMessages(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
