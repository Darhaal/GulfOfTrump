import { formatDate, yearOf } from "@/engine/calendar";
import { getScenario, newGamePath, SCENARIO_ORDER, startsOf } from "@/engine/scenarios";
import type { Locale } from "@/engine/types";
import { nameOn } from "@/lib/dateFacts";
import { dateOrders } from "./dateOrders";
import { dateHistory } from "./history";
import type { InfoPageContent } from "./infoPage";
import { translate } from "./translate";

/**
 * The page "Dates and scenarios" (/dates), in three languages
 * (i18n/infoPage.ts): the twelve dates from the scenarios themselves – each
 * with its scene, its day, its tagline, the first sentences of its history
 * (i18n/history.ts, the rest on its page), its key countries, an order to try
 * (i18n/dateOrders.ts) and its starts, the day itself and the week before.
 * Every date's page links back to it in its breadcrumb (lib/seo.ts).
 */
const TEXT: Record<Locale, {
  description: string;
  lead: string;
  countries: string;
  order: string;
  more: string;
  links: [string, string];
  cta: { title: string; body: string };
}> = {
  en: {
    description: "The twelve dates of Gulf of Trump, 1914 to 2022: the moment, its key countries, an order to try, and two ways in – the day itself or a week before.",
    lead: "Each date starts on its day or a week before, and every country on the map is playable. Pick one to read its briefing and begin.",
    countries: "Key countries",
    order: "An order to try",
    more: "More on the day",
    links: ["How to play", "Questions"],
    cta: { title: "Play any of them for real", body: "Free for Windows 10 and 11: the Microsoft Store or the installer. You need a ChatGPT account or an API key." },
  },
  ru: {
    description: "Двенадцать дат Gulf of Trump с 1914 по 2022 год: момент, главные страны, приказ для пробы и два входа – в сам день или за неделю до него.",
    lead: "Каждая дата начинается в свой день или за неделю до него, и играть можно за любую страну на карте. Выберите дату, чтобы прочитать брифинг и начать.",
    countries: "Главные страны",
    order: "Приказ для пробы",
    more: "Подробнее о дне",
    links: ["Как играть", "Вопросы"],
    cta: { title: "Сыграйте любую по-настоящему", body: "Бесплатно для Windows 10 и 11: Microsoft Store или установщик. Нужен аккаунт ChatGPT или API-ключ." },
  },
  uk: {
    description: "Дванадцять дат Gulf of Trump з 1914 по 2022 рік: момент, головні країни, наказ для спроби й два входи – в сам день або за тиждень до нього.",
    lead: "Кожна дата починається у свій день або за тиждень до нього, і грати можна за будь-яку країну на мапі. Оберіть дату, щоб прочитати брифінг і почати.",
    countries: "Головні країни",
    order: "Наказ для спроби",
    more: "Докладніше про день",
    links: ["Як грати", "Запитання"],
    cta: { title: "Зіграйте будь-яку по-справжньому", body: "Безкоштовно для Windows 10 і 11: Microsoft Store або інсталятор. Потрібен акаунт ChatGPT або API-ключ." },
  },
};

export function datesPage(locale: Locale): InfoPageContent {
  const c = TEXT[locale];
  const items = SCENARIO_ORDER.map((id) => {
    const s = getScenario(id);
    const order = dateOrders(id, locale)[0];
    // The day itself first; the week before after it; the tutorial is not a start to pick here.
    const starts = startsOf(id)
      .filter((v) => !v || !getScenario(id, v).player)
      .sort((a, b) => (a ? 1 : 0) - (b ? 1 : 0))
      .map((v) => ({
        label: translate(locale, v ? "start.eve" : "start.day"),
        date: formatDate(getScenario(id, v).startDate, locale),
        href: newGamePath(id, v),
      }));
    return {
      id,
      year: yearOf(s.startDate),
      title: s.title[locale],
      date: formatDate(s.startDate, locale),
      tagline: s.tagline[locale],
      // The history's first two sentences: what happens on the day; "more" leads to the rest on the date's page.
      summary: dateHistory(id, locale).summary.slice(0, 2).join(" "),
      countries: s.featured.slice(0, 6).flatMap((tag) => nameOn(s, tag)?.[locale] ?? []),
      order: order && { by: nameOn(s, order.by)?.[locale] ?? order.by, text: order.order },
      starts,
    };
  });
  return {
    path: "/dates",
    title: translate(locale, "nav.dates"),
    description: c.description,
    lead: c.lead,
    blocks: [
      { kind: "dates", countriesLabel: c.countries, orderLabel: c.order, more: c.more, items },
      {
        kind: "links",
        items: [
          { label: c.links[0], href: "/how-to-play" },
          { label: c.links[1], href: "/faq" },
        ],
      },
    ],
    cta: c.cta,
  };
}
