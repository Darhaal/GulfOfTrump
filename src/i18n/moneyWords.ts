// The game's alone: useI18n.ts is loaded by every page of the site, and these words' strings are not in the pages' part.
import type { Locale } from "@/engine/types";
import type { MessageKey } from "./messages";
import { translate } from "./translate";

/**
 * A year's amount in full words, under a field whose number is in billions: "$3 trillion a year", "$40 million a
 * year". The word takes the plural form of the number as it is shown.
 */
export function moneyWords(locale: Locale, billions: number): string {
  // Rounded as the field rounds it (engine/economy.ts budgetFigure) before the unit is chosen: 999.999 is a trillion.
  const exact = Math.abs(billions);
  const places = exact < 1 ? 10_000 : 100;
  const abs = Math.round(exact * places) / places;
  const [unit, value]: [string, number] = abs >= 1000 ? ["trillion", abs / 1000] : abs >= 1 || abs === 0 ? ["billion", abs] : ["million", abs * 1000];
  // A trillion to three decimals, so that billions typed into the field show.
  const decimals = unit === "trillion" ? 3 : 2;
  const shown = Math.round(value * 10 ** decimals) / 10 ** decimals;
  const form = new Intl.PluralRules(locale).select(shown);
  const amount = translate(locale, `unit.words.${unit}.${form}` as MessageKey, { n: shown.toLocaleString(locale, { maximumFractionDigits: decimals }) });
  return translate(locale, "unit.words.aYear", { amount });
}
