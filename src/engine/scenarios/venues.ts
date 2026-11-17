import type { Text } from "../types";

/**
 * Where a mediator holds a conference (engine/mediation.ts): its capital as it
 * was in the year, or the city it lends for talks (Geneva for Switzerland).
 * By country tag, each city from the year it became the seat; a country left
 * out holds its conference without a city named.
 */

const L = (en: string, ru: string, uk: string): Text => ({ en, ru, uk });

/** The cities, by id. */
export const VENUE_NAMES: Record<string, Text> = {
  "abu-dhabi": L("Abu Dhabi", "Абу-Даби", "Абу-Дабі"),
  "addis-ababa": L("Addis Ababa", "Аддис-Абеба", "Аддис-Абеба"),
  algiers: L("Algiers", "Алжир", "Алжир"),
  almaty: L("Almaty", "Алма-Ата", "Алмати"),
  ankara: L("Ankara", "Анкара", "Анкара"),
  ashgabat: L("Ashgabat", "Ашхабад", "Ашгабат"),
  astana: L("Astana", "Астана", "Астана"),
  belgrade: L("Belgrade", "Белград", "Белград"),
  berlin: L("Berlin", "Берлин", "Берлін"),
  brussels: L("Brussels", "Брюссель", "Брюссель"),
  chisinau: L("Chișinău", "Кишинёв", "Кишинів"),
  copenhagen: L("Copenhagen", "Копенгаген", "Копенгаген"),
  dublin: L("Dublin", "Дублин", "Дублін"),
  "east-berlin": L("East Berlin", "Восточный Берлин", "Східний Берлін"),
  bonn: L("Bonn", "Бонн", "Бонн"),
  brasilia: L("Brasília", "Бразилиа", "Бразиліа"),
  "buenos-aires": L("Buenos Aires", "Буэнос-Айрес", "Буенос-Айрес"),
  cairo: L("Cairo", "Каир", "Каїр"),
  canberra: L("Canberra", "Канберра", "Канберра"),
  chongqing: L("Chongqing", "Чунцин", "Чунцин"),
  constantinople: L("Constantinople", "Константинополь", "Константинополь"),
  doha: L("Doha", "Доха", "Доха"),
  geneva: L("Geneva", "Женева", "Женева"),
  helsinki: L("Helsinki", "Хельсинки", "Гельсінкі"),
  islamabad: L("Islamabad", "Исламабад", "Ісламабад"),
  jakarta: L("Jakarta", "Джакарта", "Джакарта"),
  jerusalem: L("Jerusalem", "Иерусалим", "Єрусалим"),
  karachi: L("Karachi", "Карачи", "Карачі"),
  london: L("London", "Лондон", "Лондон"),
  luxembourg: L("Luxembourg", "Люксембург", "Люксембург"),
  madrid: L("Madrid", "Мадрид", "Мадрид"),
  "mexico-city": L("Mexico City", "Мехико", "Мехіко"),
  moscow: L("Moscow", "Москва", "Москва"),
  nanjing: L("Nanjing", "Нанкин", "Нанкін"),
  "new-delhi": L("New Delhi", "Нью-Дели", "Нью-Делі"),
  oslo: L("Oslo", "Осло", "Осло"),
  ottawa: L("Ottawa", "Оттава", "Оттава"),
  paris: L("Paris", "Париж", "Париж"),
  beijing: L("Beijing", "Пекин", "Пекін"),
  "saint-petersburg": L("Saint Petersburg", "Санкт-Петербург", "Санкт-Петербург"),
  pretoria: L("Pretoria", "Претория", "Преторія"),
  "rio-de-janeiro": L("Rio de Janeiro", "Рио-де-Жанейро", "Ріо-де-Жанейро"),
  riyadh: L("Riyadh", "Эр-Рияд", "Ер-Ріяд"),
  rome: L("Rome", "Рим", "Рим"),
  "san-jose": L("San José", "Сан-Хосе", "Сан-Хосе"),
  seoul: L("Seoul", "Сеул", "Сеул"),
  stockholm: L("Stockholm", "Стокгольм", "Стокгольм"),
  taipei: L("Taipei", "Тайбэй", "Тайбей"),
  tehran: L("Tehran", "Тегеран", "Тегеран"),
  "the-hague": L("The Hague", "Гаага", "Гаага"),
  tokyo: L("Tokyo", "Токио", "Токіо"),
  vienna: L("Vienna", "Вена", "Відень"),
  warsaw: L("Warsaw", "Варшава", "Варшава"),
  washington: L("Washington", "Вашингтон", "Вашингтон"),
};

/** Each country's seat for talks, from the year given (the first entry from the start of time). */
const SEATS: Record<string, [number, string][]> = {
  algeria: [[0, "algiers"]],
  argentina: [[0, "buenos-aires"]],
  australia: [[0, "canberra"]],
  austria: [[0, "vienna"]],
  "austria-hungary": [[0, "vienna"]],
  belgium: [[0, "brussels"]],
  brazil: [
    [0, "rio-de-janeiro"],
    [1960, "brasilia"],
  ],
  canada: [[0, "ottawa"]],
  china: [
    [0, "beijing"],
    [1928, "nanjing"],
    [1938, "chongqing"],
    [1946, "nanjing"],
    [1949, "beijing"],
  ],
  "costa-rica": [[0, "san-jose"]],
  denmark: [[0, "copenhagen"]],
  "east-germany": [[0, "east-berlin"]],
  egypt: [[0, "cairo"]],
  ethiopia: [[0, "addis-ababa"]],
  finland: [[0, "helsinki"]],
  france: [[0, "paris"]],
  germany: [[0, "berlin"]],
  india: [[0, "new-delhi"]],
  indonesia: [[0, "jakarta"]],
  iran: [[0, "tehran"]],
  ireland: [[0, "dublin"]],
  israel: [[0, "jerusalem"]],
  italy: [[0, "rome"]],
  japan: [[0, "tokyo"]],
  kazakhstan: [
    [0, "almaty"],
    [1997, "astana"],
  ],
  luxembourg: [[0, "luxembourg"]],
  mexico: [[0, "mexico-city"]],
  moldova: [[0, "chisinau"]],
  netherlands: [[0, "the-hague"]],
  norway: [[0, "oslo"]],
  "ottoman-empire": [[0, "constantinople"]],
  pakistan: [
    [0, "karachi"],
    [1967, "islamabad"],
  ],
  poland: [[0, "warsaw"]],
  qatar: [[0, "doha"]],
  russia: [
    [0, "saint-petersburg"],
    [1918, "moscow"],
  ],
  "saudi-arabia": [[0, "riyadh"]],
  serbia: [[0, "belgrade"]],
  "south-africa": [[0, "pretoria"]],
  "south-korea": [[0, "seoul"]],
  spain: [[0, "madrid"]],
  sweden: [[0, "stockholm"]],
  switzerland: [[0, "geneva"]],
  taiwan: [[0, "taipei"]],
  turkey: [[0, "ankara"]],
  turkmenistan: [[0, "ashgabat"]],
  uae: [[0, "abu-dhabi"]],
  uk: [[0, "london"]],
  usa: [[0, "washington"]],
  ussr: [[0, "moscow"]],
  "west-germany": [[0, "bonn"]],
  yugoslavia: [[0, "belgrade"]],
};

/** The city a country holds talks in, in a year, if the table knows it. */
export function seatOf(tag: string, year: number): string | undefined {
  let out: string | undefined;
  for (const [from, id] of SEATS[tag] ?? []) if (year >= from) out = id;
  return out;
}
