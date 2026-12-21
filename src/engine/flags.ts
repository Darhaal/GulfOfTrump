import { FLAG_CODES } from "./flagCodes";
import type { ScenarioId } from "./types";

/**
 * Which flag a country flies on a scenario's date: today's (an ISO code, a
 * file in public/flags) or one drawn in the game for a state that no longer
 * exists or whose flag has changed since (src/components/Flag.tsx). For
 * Germany in 1939 the game shows the black, white and red tricolour, as
 * strategy games usually do.
 */
export const DRAWN_FLAGS = [
  "ussr",
  "german-tricolour",
  "austria-hungary",
  "ottoman",
  "china-1912",
  "persia",
  "siam",
  "yugoslavia-kingdom",
  "yugoslavia",
  "belarus-1991",
  "ethiopia-empire",
  "south-africa-1928",
  "red-ensign",
  "egypt-kingdom",
  "northern-cyprus",
  "south-vietnam",
  "viet-cong",
  "gdr",
  "uar",
  "fry",
  "taliban",
  "syria-two-stars",
  "rojava",
  "serb-krajina",
  "south-yemen",
  "isil",
  "sdf",
  "tigray",
  "unita",
  "ltte",
  "farc",
  "spla",
  "ruf",
  "mexico-1914",
  "albania-1914",
  "northern-epirus",
  "ccp",
] as const;
export type DrawnFlag = (typeof DRAWN_FLAGS)[number];

export type FlagRef = { kind: "iso"; code: string } | { kind: "drawn"; id: DrawnFlag };

const ERA: Partial<Record<ScenarioId, Record<string, string>>> = {
  "1914": {
    germany: "german-tricolour",
    "austria-hungary": "austria-hungary",
    ottoman: "ottoman",
    china: "china-1912",
    persia: "persia",
    siam: "siam",
    ethiopia: "ethiopia-empire",
    canada: "red-ensign",
    "south-africa": "red-ensign",
    // The tricolour with the eagle of 1893–1916; the Constitutionalists and the Zapatistas fought under it too.
    mexico: "mexico-1914",
    constitutionalists: "mexico-1914",
    zapatistas: "mexico-1914",
    // Prince Wilhelm's flag: the eagle with a star above it. The rebels raised the Ottoman flag.
    albania: "albania-1914",
    "albanian-rebels": "ottoman",
    "northern-epirus": "northern-epirus",
  },
  // On 30 January 1933 the Republic's black, red and gold still flies; the black, white and red comes back on 12 March.
  "1933": {
    germany: "de",
    ussr: "ussr",
    china: "tw",
    yugoslavia: "yugoslavia-kingdom",
    iran: "persia",
    ethiopia: "ethiopia-empire",
    canada: "red-ensign",
    "south-africa": "south-africa-1928",
    egypt: "egypt-kingdom",
  },
  "1939": {
    germany: "german-tricolour",
    ussr: "ussr",
    // The Republic of China's flag is the one Taiwan flies today.
    china: "tw",
    yugoslavia: "yugoslavia-kingdom",
    iran: "persia",
    ethiopia: "ethiopia-empire",
    canada: "red-ensign",
    "south-africa": "south-africa-1928",
    egypt: "egypt-kingdom",
    // The party had no one flag until 1942; the red flag with the hammer and sickle stands for its base areas.
    ccp: "ccp",
  },
  "1950": {
    ussr: "ussr",
    "west-germany": "de",
    // The GDR flew the plain black, red and gold until 1959.
    "east-germany": "de",
    china: "cn",
    taiwan: "tw",
    yugoslavia: "yugoslavia",
    iran: "persia",
    ethiopia: "ethiopia-empire",
    canada: "red-ensign",
    "south-africa": "south-africa-1928",
    egypt: "egypt-kingdom",
    vietnam: "south-vietnam",
    "viet-minh": "vn",
    ceylon: "lk",
  },
  "1957": {
    ussr: "ussr",
    "west-germany": "de",
    "east-germany": "de",
    china: "cn",
    taiwan: "tw",
    yugoslavia: "yugoslavia",
    iran: "persia",
    ethiopia: "ethiopia-empire",
    canada: "red-ensign",
    "south-africa": "south-africa-1928",
    "south-vietnam": "south-vietnam",
    "north-vietnam": "vn",
    ceylon: "lk",
    // The FLN's flag became Algeria's.
    fln: "dz",
  },
  "1964": {
    ussr: "ussr",
    "west-germany": "de",
    "east-germany": "gdr",
    china: "cn",
    taiwan: "tw",
    yugoslavia: "yugoslavia",
    iran: "persia",
    ethiopia: "ethiopia-empire",
    canada: "red-ensign",
    "south-africa": "south-africa-1928",
    egypt: "uar",
    "south-vietnam": "south-vietnam",
    "north-vietnam": "vn",
    "viet-cong": "viet-cong",
    ceylon: "lk",
  },
  "1973": {
    ussr: "ussr",
    "west-germany": "de",
    "east-germany": "gdr",
    china: "cn",
    taiwan: "tw",
    yugoslavia: "yugoslavia",
    iran: "persia",
    ethiopia: "ethiopia-empire",
    "south-africa": "south-africa-1928",
    "south-vietnam": "south-vietnam",
    "north-vietnam": "vn",
    "viet-cong": "viet-cong",
  },
  "1979": {
    ussr: "ussr",
    "west-germany": "de",
    "east-germany": "gdr",
    china: "cn",
    taiwan: "tw",
    yugoslavia: "yugoslavia",
    "south-africa": "south-africa-1928",
    unita: "unita",
  },
  // The Serb autonomous regions in Croatia flew the plain Serb tricolour.
  "1991": { ussr: "ussr", yugoslavia: "yugoslavia", byelarus: "belarus-1991", "northern-cyprus": "northern-cyprus", "sao-krajina": "serb-krajina", "sao-sbws": "serb-krajina" },
  "1999": { yugoslavia: "fry", "northern-cyprus": "northern-cyprus", kosovo: "al", afghanistan: "taliban", "northern-alliance": "af", unita: "unita", ltte: "ltte", farc: "farc", spla: "spla", ruf: "ruf" },
  // Syria's government flew the red, white and black with two green stars; the opposition raised the independence flag, which is the one Syria flies today ("sy"); the Kurds' tricolour; ISIL's black standard; the Taliban's white banner.
  "2014": { "northern-cyprus": "northern-cyprus", syria: "syria-two-stars", "syrian-opposition": "sy", rojava: "rojava", isil: "isil", taliban: "taliban" },
  // The STC flies the flag of South Yemen; the SNA the opposition's independence flag ("sy"); the LNA flies Libya's flag. No flag is drawn for the Houthis (their slogan on a cloth) and HTS: their designs were not settled in a source.
  "2022": { "northern-cyprus": "northern-cyprus", syria: "syria-two-stars", "syrian-national-army": "sy", stc: "south-yemen", sdf: "sdf", tigray: "tigray", lna: "ly" },
};

export function flagOf(tag: string, scenario: ScenarioId): FlagRef | null {
  const pick = ERA[scenario]?.[tag];
  if (pick) return (DRAWN_FLAGS as readonly string[]).includes(pick) ? { kind: "drawn", id: pick as DrawnFlag } : { kind: "iso", code: pick };
  const code = FLAG_CODES[tag];
  return code ? { kind: "iso", code } : null;
}
