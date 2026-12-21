import type { Locale } from "@/engine/types";
import { MESSAGES, type Messages } from "./messages";

/**
 * The interface's strings as the server and the tests have them: every language at once, in hand from the first line.
 * The browser's own way is ./tables.browser.ts, which the bundler puts in this module's place there (next.config.ts,
 * `turbopack.resolveAlias`): it fetches a language when it is first shown. The two export the same names.
 */

/** A language's strings; in the browser, those of the last language shown while this one is on its way. */
export const tableOf = (locale: Locale): Messages | undefined => MESSAGES[locale];

/** Whether a language's strings are in hand. */
export const hasMessages = (locale: Locale): boolean => locale in MESSAGES;

/** The language the page reads in now: the one asked for where its strings are in hand. */
export const shownLocale = (locale: Locale): Locale => locale;

/** The last language whose strings arrived: here none ever has to, so none. */
export const lastShown = (): Locale | undefined => undefined;

// Settled from the start, and marked so for React's `use`, which then reads it without waiting.
const READY: Promise<void> = Object.assign(Promise.resolve(), { status: "fulfilled" as const, value: undefined });

/** Fetches a language's strings, a date page's or all of them, where they are not in hand: here they always are. */
export const loadMessages = (locale: Locale, all = false): Promise<void> => (hasMessages(locale) || all ? READY : READY);

/** Tells a listener when a language's strings arrive: here none ever has to. */
export const onMessages = (listener: () => void): (() => void) => {
  void listener;
  return () => {};
};
