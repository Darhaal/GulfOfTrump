import type { ScenarioId } from "../types";

/**
 * Who flew the newest generation of combat aircraft on a start date, and who built it (engine/forces.ts LEVEL_YEARS:
 * supersonic jets on the start of 1964, the fifth generation on that of 2022).
 *
 * A start not listed here keeps the era's mix for everyone. On a listed start a country not named has none of the newest
 * generation, and builds the one below until its own military research takes its next step (engine/arsenal.ts
 * buildLevel) or it buys from a country that builds the newest.
 *
 * `since`: the year a generation was in that country's own service at home. `builds`: its factories made it by the
 * start, of its own design or the whole airframe under licence. Assembling a bought aircraft (the F-35 lines in Italy and
 * Japan) is not counted, and buying abroad is not building.
 */
export interface Flyer {
  since: number;
  builds?: true;
  source: string;
}

const flyer = (since: number, page: string): Flyer => ({ since, source: `https://en.wikipedia.org/wiki/${page}` });
const builder = (since: number, page: string): Flyer => ({ ...flyer(since, page), builds: true });

const MIG19 = "Mikoyan-Gurevich_MiG-19";
const MIG21_OPERATORS = "List_of_Mikoyan-Gurevich_MiG-21_operators";
const F100 = "North_American_F-100_Super_Sabre";
const F104 = "Lockheed_F-104_Starfighter";
const F104_OPERATORS = "List_of_Lockheed_F-104_Starfighter_operators";
const F35_OPERATORS = "Lockheed_Martin_F-35_Lightning_II_operators";
const F35_PROCUREMENT = "Lockheed_Martin_F-35_Lightning_II_procurement";

export const NEWEST_AIRCRAFT: Partial<Record<ScenarioId, Record<string, Flyer>>> = {
  // Supersonic combat aircraft in service by 2 August 1964.
  "1964": {
    usa: builder(1954, F100),
    ussr: builder(1955, MIG19),
    uk: builder(1960, "English_Electric_Lightning"),
    france: builder(1958, "Dassault_Super_Myst%C3%A8re"),
    china: builder(1958, "Shenyang_J-6"),
    sweden: builder(1960, "Saab_35_Draken"),
    czechoslovakia: builder(1958, MIG19),
    "west-germany": builder(1961, F104),
    canada: builder(1962, "Canadair_CF-104_Starfighter"),
    netherlands: builder(1962, "Royal_Netherlands_Air_and_Space_Force"),
    japan: builder(1962, F104_OPERATORS),
    italy: builder(1963, F104_OPERATORS),
    belgium: builder(1963, F104_OPERATORS),
    australia: builder(1964, "Dassault_Mirage_III_Australian_procurement"),
    poland: flyer(1957, MIG19),
    israel: flyer(1958, "Dassault_Super_Myst%C3%A8re"),
    romania: flyer(1958, MIG19),
    bulgaria: flyer(1958, MIG19),
    taiwan: flyer(1958, F100),
    hungary: flyer(1959, MIG19),
    denmark: flyer(1959, F100),
    albania: flyer(1959, "Albanian_Air_Force"),
    iraq: flyer(1959, "Iraqi_Air_Force"),
    // The page says "early 1960s".
    egypt: flyer(1961, MIG19),
    cuba: flyer(1961, MIG19),
    indonesia: flyer(1961, MIG19),
    pakistan: flyer(1961, F104),
    "east-germany": flyer(1962, MIG21_OPERATORS),
    "south-africa": flyer(1962, "Dassault_Mirage_III"),
    yugoslavia: flyer(1962, "Mikoyan-Gurevich_MiG-21"),
    finland: flyer(1963, MIG21_OPERATORS),
    india: flyer(1963, MIG21_OPERATORS),
    "north-korea": flyer(1963, MIG21_OPERATORS),
    norway: flyer(1963, F104_OPERATORS),
    turkey: flyer(1963, F104_OPERATORS),
    syria: flyer(1963, "Syrian_Air_Force"),
    greece: flyer(1964, F104_OPERATORS),
    afghanistan: flyer(1964, MIG19),
  },
  // Fifth-generation fighters based at home by 24 February 2022.
  "2022": {
    usa: builder(2005, "Lockheed_Martin_F-22_Raptor"),
    china: builder(2017, "Chengdu_J-20"),
    russia: builder(2020, "Sukhoi_Su-57"),
    israel: flyer(2016, F35_OPERATORS),
    italy: flyer(2016, "Amendola_Air_Base"),
    norway: flyer(2017, F35_PROCUREMENT),
    uk: flyer(2018, F35_OPERATORS),
    australia: flyer(2018, F35_PROCUREMENT),
    "south-korea": flyer(2019, F35_OPERATORS),
    netherlands: flyer(2019, "Leeuwarden_Air_Base"),
    japan: flyer(2020, "301st_Tactical_Fighter_Squadron_(JASDF)"),
  },
};
