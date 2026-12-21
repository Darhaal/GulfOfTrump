import { LOCALES, type Locale, type Localized } from "./types";

/**
 * Authored data in three languages: any text in it may be a Localized
 * ({ en, ru, uk }) in place of a string, however deep. The tutorial's written
 * cabinet (scenarios/tutorial.ts) and the prerendered starts
 * (engine/prerender.ts) are kept this way, and picked into one language
 * before the same schemas read them as they read the model's answer.
 */

/** A text in the three languages, and nothing else. */
export const isLocalized = (value: unknown): value is Localized =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  Object.keys(value).length === LOCALES.length &&
  LOCALES.every((l) => typeof (value as Record<string, unknown>)[l] === "string");

/** Authored data in one language: every three-language text in it, however deep, picked. */
export function localize(value: unknown, locale: Locale): unknown {
  if (isLocalized(value)) return value[locale];
  if (Array.isArray(value)) return value.map((v) => localize(v, locale));
  if (typeof value === "object" && value !== null) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, localize(v, locale)]));
  return value;
}
