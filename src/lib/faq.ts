import { dateCard, SCENARIO_ORDER } from "@/engine/scenarios";
import type { Locale } from "@/engine/types";
import type { MessageKey } from "@/i18n/messages";
import { translate } from "@/i18n/translate";
import { definition as gameDefinition, plainDate } from "./facts";

export { plainDate };

/**
 * The questions on the demo's front page, in their order. The page shows
 * them and its structured data (lib/seo.ts faqJsonLd) repeats the same words,
 * as search engines require of an FAQ.
 */
export const FAQ = ["what", "dates", "free", "browser", "languages", "goal"] as const;

/**
 * The questions and answers in a language; the dates answer lists the dates from their cards (engine/scenarios/catalogue.ts:
 * the front page fetches no date for it), and "what is it" opens with the game's definition, the same words as About,
 * llms.txt and the structured data (lib/facts.ts).
 */
export function faqEntries(locale: Locale): { id: (typeof FAQ)[number]; question: string; answer: string }[] {
  const dates = SCENARIO_ORDER.map((id) => {
    const s = dateCard(id);
    return `${plainDate(s.startDate, locale)} (${s.title[locale]})`;
  }).join(", ");
  const definition = gameDefinition(locale);
  return FAQ.map((id) => ({
    id,
    question: translate(locale, `home.faq.${id}.q` as MessageKey),
    answer: translate(locale, `home.faq.${id}.a` as MessageKey, { dates, definition }),
  }));
}
