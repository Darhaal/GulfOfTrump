import type { Locale, ScenarioId } from "@/engine/types";
import { contentOf } from "@/i18n/content";

/**
 * Three orders a player might give on each date, each by the country that
 * gives it: the date's page shows them as examples of what the game takes
 * (components/pick/DateFacts.tsx). Each works on both of the date's starts,
 * the week before and the day itself. The orders' texts are in
 * i18n/dateOrders/en.ts, ru.ts and uk.ts, in the order of their givers here;
 * the browser fetches only the language it shows (i18n/content.ts).
 */
export interface DateOrder {
  by: string;
  order: string;
}

/** Each date's three orders in one language, in the order of their givers. */
export type DateOrderTexts = Readonly<Record<ScenarioId, readonly [string, string, string]>>;

/** Who gives each date's three orders. */
export const DATE_ORDER_GIVERS: Readonly<Record<ScenarioId, readonly [string, string, string]>> = {
  "1914": ["serbia", "germany", "russia"],
  "1933": ["poland", "ussr", "usa"],
  "1939": ["poland", "france", "ussr"],
  "1950": ["south-korea", "usa", "ussr"],
  "1957": ["usa", "ussr", "uk"],
  "1964": ["usa", "north-vietnam", "south-vietnam"],
  "1973": ["israel", "egypt", "saudi-arabia"],
  "1979": ["ussr", "usa", "iran"],
  "1991": ["ussr", "russia", "ukraine"],
  "1999": ["yugoslavia", "russia", "usa"],
  "2014": ["ukraine", "russia", "poland"],
  "2022": ["ukraine", "russia", "usa"],
};

/** A date's three orders in the language, each with the country that gives it. */
export function dateOrders(id: ScenarioId, locale: Locale): DateOrder[] {
  const texts = contentOf(locale).dateOrders[id];
  return texts ? DATE_ORDER_GIVERS[id].map((by, i) => ({ by, order: texts[i] })) : [];
}
