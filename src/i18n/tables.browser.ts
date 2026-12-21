import type { Locale } from "@/engine/types";
import { loadContent } from "@/i18n/content";
import type { Messages } from "./messages/en";

/**
 * The interface's strings in the browser: only the languages it has shown, and of each only what its pages want. The
 * three languages travelled together in one script of 875 KB, two thirds of it never read; each became a script of its
 * own, and each is now two: the strings the site's pages show (./messages/date, a fifth of them), which come first,
 * with the language's content (the leaders, the terms, the dates' orders: i18n/content.browser.ts), and the rest
 * (./messages/<lang>.ts). Every page but the game is drawn with the first alone and fetches the rest when it warms the
 * game or takes a save out; the game asks for the whole language (i18n/routeLocale.tsx, i18n/pageStrings.ts), and from
 * then on every language comes whole. Put in the
 * place of ./tables.ts for the browser by the bundler (next.config.ts, `turbopack.resolveAlias`); the two export the
 * same names.
 */
type Part = "date" | "rest";

const tables: Partial<Record<Locale, Messages>> = {};
const parts: Partial<Record<`${Locale}:${Part}`, Promise<void>>> = {};
const wanted: Partial<Record<`${Locale}:${"date" | "whole"}`, Promise<void>>> = {};
const got = new Set<`${Locale}:${Part}`>();
const listeners = new Set<() => void>();
let last: Locale | undefined;
/** Whether a page has asked for every string: then each language is in hand only once all of it is. */
let whole = false;

const FILES: Record<Locale, Record<Part, () => Promise<Partial<Messages>>>> = {
  // The site pages' strings come in one script with the language's content (./first/en.ts), which loadContent takes too.
  en: { date: () => Promise.all([import("./first/en"), loadContent("en")]).then(([m]) => m.enDate), rest: () => import("./messages/en").then((m) => m.en) },
  ru: { date: () => Promise.all([import("./first/ru"), loadContent("ru")]).then(([m]) => m.ruDate), rest: () => import("./messages/ru").then((m) => m.ru) },
  uk: { date: () => Promise.all([import("./first/uk"), loadContent("uk")]).then(([m]) => m.ukDate), rest: () => import("./messages/uk").then((m) => m.uk) },
};

function fetchPart(locale: Locale, part: Part): Promise<void> {
  const id = `${locale}:${part}` as const;
  return (parts[id] ??= FILES[locale][part]().then(
    (table) => {
      tables[locale] = { ...tables[locale], ...table } as Messages;
      got.add(id);
      if (part === "date") last = locale;
      for (const listener of listeners) listener();
    },
    (error) => {
      // A failed fetch may be tried again.
      delete parts[id];
      throw error;
    },
  ));
}

/** A language's strings, as many as have come; those of the last language shown while this one is on its way. */
export const tableOf = (locale: Locale): Messages | undefined => tables[locale] ?? (last ? tables[last] : undefined);

/** Whether a language's strings are in hand: the site pages', and the rest too once a page has asked for them. */
export const hasMessages = (locale: Locale): boolean => got.has(`${locale}:date`) && (!whole || got.has(`${locale}:rest`));

/** The language the page reads in now: the one asked for where its strings are in hand, else the last shown. */
export const shownLocale = (locale: Locale): Locale => (hasMessages(locale) || !last ? locale : last);

/** The last language whose strings arrived; none before the first. */
export const lastShown = (): Locale | undefined => last;

/**
 * Fetches a language's strings, once: the site pages' alone, or all of them when `all` is asked or a page asked for them
 * before. Settled when they are in hand; the same promise each time it is asked, as React's `use` wants.
 */
export function loadMessages(locale: Locale, all = false): Promise<void> {
  if (all) whole = true;
  const id = `${locale}:${whole ? "whole" : "date"}` as const;
  const known = wanted[id];
  if (known) return known;
  const asked = whole ? Promise.all([fetchPart(locale, "date"), fetchPart(locale, "rest")]).then(() => undefined) : fetchPart(locale, "date");
  wanted[id] = asked;
  // A failed fetch may be tried again.
  asked.catch(() => {
    if (wanted[id] === asked) delete wanted[id];
  });
  return asked;
}

/** Tells a listener when a language's strings arrive. */
export function onMessages(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
