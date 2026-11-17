import { APP_VERSION, FIRST_RELEASE } from "@/constants/app";
import { formatDate } from "@/engine/calendar";
import { SCENARIO_ORDER } from "@/engine/scenarios/titles";
import { MAX_TURN_ORDERS } from "@/engine/turnLimits";
import type { Locale } from "@/engine/types";
import type { MessageKey } from "@/i18n/messages";
import { translate } from "@/i18n/translate";

/**
 * What the game is in one sentence, and its facts in a few lines: the words
 * the About page, the front page's first question, llms.txt and the
 * structured data share, so search engines and AI answers meet one story
 * told the same way everywhere (the owner approved the sentence on
 * 15 Nov 2026). The numbers come from the game where it keeps them; the
 * map's "about 6,300" and the sentence's "12 … (1914–2022)" are checked
 * against the maps and the dates by tests/facts.test.ts.
 */
export const FACTS = ["dates", "map", "turn", "master", "platforms", "languages", "price", "version"] as const;
export type FactId = (typeof FACTS)[number];

/** A day as the site writes it: "1 September 1939", "1 сентября 1939", without the year's "г." or "р.". */
export const plainDate = (date: string, locale: Locale) => formatDate(date, locale).replace(/\s(?:г|р)\.$/, "");

/** The game in one sentence, in a language. */
export const definition = (locale: Locale) => translate(locale, "site.definition");

/** The facts in a language, label and value, in their order. */
export function siteFacts(locale: Locale): { id: FactId; label: string; value: string }[] {
  const vars = {
    n: SCENARIO_ORDER.length,
    first: SCENARIO_ORDER[0],
    last: SCENARIO_ORDER[SCENARIO_ORDER.length - 1],
    orders: MAX_TURN_ORDERS,
    version: `${APP_VERSION} ${translate(locale, "app.stage")}`,
    released: plainDate(FIRST_RELEASE, locale),
  };
  return FACTS.map((id) => ({
    id,
    label: translate(locale, `facts.${id}.label` as MessageKey),
    value: translate(locale, `facts.${id}` as MessageKey, vars),
  }));
}
