import type { Locale } from "@/engine/types";
import type { MessageKey } from "./messages";
import { tableOf } from "@/i18n/tables";

/**
 * An interface string in a language, its `{name}` placeholders filled. Kept
 * apart from useI18n (a client module) so the server can use it too: page
 * titles and descriptions, the structured data of a page. The strings come
 * from i18n/tables: all three languages on the server, the one shown in the
 * browser.
 */
export function translate(locale: Locale, key: MessageKey, vars?: Record<string, string | number>): string {
  let text: string = tableOf(locale)?.[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) text = text.replaceAll(`{${k}}`, shown(locale, v));
  return text;
}

/**
 * A value as the language writes it: a fraction with the language's decimal mark («1,5» in Russian and Ukrainian),
 * whole numbers (years, turns, counts) as they are.
 */
function shown(locale: Locale, v: string | number): string {
  return typeof v === "number" && !Number.isInteger(v) ? v.toLocaleString(locale, { maximumFractionDigits: 3, useGrouping: false }) : String(v);
}
