import type { DateOrderTexts } from "@/i18n/dateOrders";
import type { Entry, TermId } from "@/i18n/glossary";
import type { HistoryTexts } from "@/i18n/history";

/** One language's share of the content modules (i18n/content.ts): the browser fetches only the languages it shows. */
export interface Content {
  /** Leaders by the English line the scenario gives; none in English, where that line is the name (i18n/leaders.ts). */
  leaders: Readonly<Record<string, string>>;
  /** The game's terms (i18n/glossary.ts). */
  glossary: Readonly<Record<TermId, Entry>>;
  /** The dates' example orders (i18n/dateOrders.ts). */
  dateOrders: DateOrderTexts;
  /** The dates' summaries and who-is-who, and the explainers of what is new (i18n/history.ts). */
  history: HistoryTexts;
}
