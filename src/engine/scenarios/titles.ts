import type { Localized, ScenarioId, StartVariant } from "../types";

/** The dates in the order the game offers them. */
export const SCENARIO_ORDER: ScenarioId[] = ["1914", "1933", "1939", "1950", "1957", "1964", "1973", "1979", "1991", "1999", "2014", "2022"];

/**
 * Each date's name. Here rather than in its scenario, which takes it from
 * here, so a page that only names and links the dates – every public page's
 * footer (components/SiteFooter.tsx) – does not load their worlds.
 */
export const SCENARIO_TITLES: Record<ScenarioId, Localized> = {
  "1914": {
    ru: "Выстрел в Сараеве",
    uk: "Постріл у Сараєві",
    en: "The Shot at Sarajevo",
  },
  "1933": {
    ru: "Гитлер приходит к власти",
    uk: "Гітлер приходить до влади",
    en: "Hitler Comes to Power",
  },
  "1939": {
    ru: "Вторжение в Польшу",
    uk: "Вторгнення в Польщу",
    en: "The Invasion of Poland",
  },
  "1950": {
    ru: "Корейская война",
    uk: "Корейська війна",
    en: "The Korean War",
  },
  "1957": {
    ru: "Космическая гонка",
    uk: "Космічні перегони",
    en: "The Space Race",
  },
  "1964": {
    ru: "Тонкинский инцидент",
    uk: "Тонкінський інцидент",
    en: "The Gulf of Tonkin",
  },
  "1973": {
    ru: "Война Судного дня",
    uk: "Війна Судного дня",
    en: "The Yom Kippur War",
  },
  "1979": {
    ru: "Ввод войск в Афганистан",
    uk: "Введення військ в Афганістан",
    en: "Into Afghanistan",
  },
  "1991": {
    ru: "Августовский путч",
    uk: "Серпневий путч",
    en: "The August Coup",
  },
  "1999": {
    ru: "Бомбардировки Югославии",
    uk: "Бомбардування Югославії",
    en: "NATO Bombs Yugoslavia",
  },
  "2014": {
    ru: "Евромайдан",
    uk: "Євромайдан",
    en: "Euromaidan",
  },
  "2022": {
    ru: "Вторжение в Украину",
    uk: "Вторгнення в Україну",
    en: "The Invasion of Ukraine",
  },
};

/** Where a new game of a date and start is set up: `/new/1939`, or `/new/1939/eve`; `/new/2022/tutorial` starts the tutorial at once. */
export function newGamePath(id: ScenarioId, variant?: StartVariant | null): string {
  return variant ? `/new/${id}/${variant}` : `/new/${id}`;
}
