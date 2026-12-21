import { addDays } from "./calendar";
import { roll } from "./dice";
import { HOUSE_VOTES } from "./scenarios/houseVotes";
import { REGIMES } from "./scenarios/regimes";
import type { Executive, HouseKind, Parliament, PartyStance, RegimeKind, ScenarioId } from "./types";
import { round1 } from "./num";

/**
 * How a country votes. A parliament is not shared out by the parties'
 * support everywhere: who sits in it follows from how its members are
 * chosen, and the engine counts the seats by that.
 *
 * - `single`: one official list. Every seat is the ruling bloc's – the
 *   party and the parties it tolerates beside it; nobody else sits. The
 *   vote is a ritual and changes nothing (the Soviet Union, the Reich after
 *   1933, China).
 * - `appointed`: the rulers name the members (a junta's council, an
 *   autocrat's chamber). Every seat is theirs.
 * - `majoritarian`: one member a district, and the party ahead there takes
 *   the seat (the United States, Britain, France, India). Each district
 *   leans its own way, the same at every election of a game, so safe seats
 *   stay safe, the swing seats decide, a few points of the vote turn many
 *   seats, and a small party spread over the country wins next to nothing.
 * - `proportional`: party lists, shared out by D'Hondt above the threshold
 *   (Weimar, Italy, Israel, the Netherlands).
 * - `mixed`: half the seats in districts, half by lists (Russia from 1993,
 *   Ukraine, Japan from 1994).
 *
 * Where the vote is managed (a "limited" regime, or the law says so) the
 * ruling party's people also carry the districts they would have lost
 * narrowly (ADMIN).
 *
 * The executive stands apart from the house in a presidential republic: the
 * president is elected by the people on a day of their own, in one round or
 * two, and an election of the house changes its seats and nothing else – a
 * president can face a house the opposition holds. Elsewhere the government
 * is the house's: it falls when its parties lose their majority there.
 *
 * Which country votes how is a table by years (below), true to history in
 * broad strokes; a country it does not list follows its regime. The game
 * master may name the system of a house the table does not know.
 */

export type ElectoralSystem = Extract<HouseKind, "proportional" | "majoritarian" | "mixed">;
const OPEN_SYSTEMS: readonly HouseKind[] = ["proportional", "majoritarian", "mixed"];
export const isElectoral = (kind: HouseKind | undefined): kind is ElectoralSystem => kind !== undefined && OPEN_SYSTEMS.includes(kind);

type Span = [from: number, to: number];
/** "tag" (always), "tag@1947" (since), "tag@-1993" (until), "tag@1958-1985". */
function spans(list: string): Map<string, Span[]> {
  const out = new Map<string, Span[]>();
  for (const entry of list.trim().split(/\s+/)) {
    const [tag, years = ""] = entry.split("@");
    const [from, to] = years.includes("-") ? years.split("-") : [years, ""];
    const span: Span = [from ? Number(from) : -Infinity, to ? Number(to) : Infinity];
    out.set(tag, [...(out.get(tag) ?? []), span]);
  }
  return out;
}
const within = (table: Map<string, Span[]>, tag: string, year: number) => (table.get(tag) ?? []).some(([from, to]) => year >= from && year <= to);

/** Houses elected in districts, one member each: by plurality, in two rounds, or by a vote that works much the same. */
const DISTRICTS = spans(
  "usa uk canada australia new-zealand@-1995 south-africa@-1993 india pakistan bangladesh sri-lanka@-1977 nepal@-2007 myanmar malaysia singapore philippines thailand@-1996 japan@-1993 france@-1918 france@1928-1939 france@1958-1985 france@1988 germany@-1918 italy@-1918 russia@-1917 ussr byelarus belarus ukraine@1991-1997 persia iran egypt@-2011 syria ethiopia kenya uganda tanzania zambia zimbabwe ghana nigeria sierra-leone gambia malawi botswana jamaica trinidad-and-tobago bahamas barbados belize papua-new-guinea fiji cuba@-1958 haiti liberia",
);
/** Houses elected half in districts and half by lists, counted apart. */
const MIXED = spans(
  "russia@1993-2006 russia@2016 ukraine@1998-2005 ukraine@2012 japan@1994 south-korea taiwan@1992 lithuania@1992 hungary@1990 italy@1994-2005 italy@2018 mexico venezuela@1993 thailand@1997 georgia@1992 armenia@1995-2016 kazakhstan@1999-2006 kyrgyzstan@1995-2006 tajikistan@2000 azerbaijan@1995-2001 albania@1992-2008 croatia@1992-1999 senegal egypt@2012",
);
/** Houses filled from one official list on these years though the country's regime is counted otherwise then: the Supreme Soviet to its end. */
const ONE_LIST = spans("ussr@-1991");
/** Republics where a president elected by the people heads the executive. */
const PRESIDENTIAL = spans(
  "usa mexico brazil@-1929 brazil@1945-1963 brazil@1985 argentina chile colombia peru venezuela bolivia ecuador paraguay uruguay costa-rica panama honduras guatemala el-salvador nicaragua dominican-republic cuba@-1958 haiti philippines@1935 south-korea@1948 taiwan@1996 indonesia@2004 france@1962 russia@1991 ukraine@1991 byelarus@1994 belarus@1994 kazakhstan@1991 uzbekistan@1991 turkmenistan@1991 kyrgyzstan@1991 tajikistan@1991 azerbaijan@1991 georgia@1991-2012 armenia@1991-2017 moldova@1991-1999 turkey@2018 egypt@1956 syria@1971 nigeria@1979 ghana@1979 kenya@1964 zambia@1964 tanzania@1962 uganda zimbabwe@1987 liberia sierra-leone@1971 senegal@1960 ivory-coast@1960 cameroon@1960 gabon@1961 congo dr-congo@1960 angola@1992 mozambique@1990 namibia@1990 sri-lanka@1978 afghanistan@2004",
);
/** Presidents elected in one round, by the most votes (or by electors that follow them); the rest go to a second round between the first two. */
const ONE_ROUND = spans(
  "usa mexico philippines south-korea taiwan venezuela honduras panama paraguay dominican-republic@-1993 colombia@-1990 peru@-1978 brazil@-1963 chile@-1972 argentina@-1993 uruguay@-1996 bolivia@-2008 kenya@-2009 zambia@-2015 tanzania cameroon gabon nigeria@-1978 uganda@-1994 sri-lanka",
);
/**
 * Years between a president's elections where they are not five: "tag:years", with the years it held after an @.
 * Bolivia's four until the vote of 1997 (https://es.wikipedia.org/wiki/Elecciones_generales_de_Bolivia_de_1997), Chile's
 * four from the vote of 2005 (https://en.wikipedia.org/wiki/2005%E2%80%9306_Chilean_general_election: the reform of
 * September 2005 "reduced the term from six years"), Uruguay's four until 1966 (votes of 1962 and 1966).
 */
const PRESIDENT_TERM = spans(
  "usa:4 colombia:4 costa-rica:4 honduras:4 bolivia:4@-1996 uruguay:4@-1965 ecuador:4 brazil:4@1994 argentina:4@1995 argentina:6@-1994 chile:4@2005 chile:6@-2004 russia:4@-2011 russia:6@2012 mexico:6 philippines:6@1987 philippines:4@-1986 france:7@-2001 venezuela:6@1999 kazakhstan:7@-2021 egypt:6 syria:7 nigeria:4 ghana:4 taiwan:4",
);
/**
 * Years between elections of the house by the constitution where they are not the regime's usual (USUAL_TERM): "tag:years",
 * with the years of the vote that elected it after an @. The longest a house sits; it can be dissolved sooner. Each row
 * gives its source. Not here for want of one: Czechoslovakia's six years of 1920 and Poland's five of 1921, El Salvador's
 * two before 1983, Armenia's four of 1995–2003 and Bosnia's two of 1996–2000 (the votes' own dates show them, no source
 * gives the term). A house elected with the president and not listed here takes his term (houseTermOf): the Philippine
 * House of 1946–1972 his four, Kenya's, Zambia's and Tanzania's his five.
 */
const HOUSE_TERM = spans(
  [
    "usa:2", // https://en.wikipedia.org/wiki/United_States_House_of_Representatives – two-year terms
    "argentina:2@-1947 argentina:2@1950", // https://en.wikipedia.org/wiki/Argentine_Chamber_of_Deputies – half the chamber elected every two years
    // The house of 1948 sat to the general elections of the constitution of 1949, their winners to take office "entre abril y
    // junio de 1952" (https://es.wikipedia.org/wiki/Elecciones_legislativas_de_Argentina_de_1951 – "se estableció un plazo
    // transitorio hasta la realización de nuevas elecciones generales"): the four years of its deputies, no renewal of 1950.
    "argentina:4@1948-1949",
    "mexico:2@-1933 mexico:3@1934", // https://en.wikipedia.org/wiki/Chamber_of_Deputies_(Mexico) – three years; "Before 1933, terms lasted two years"
    "philippines:3@-1940", // https://en.wikipedia.org/wiki/National_Assembly_of_the_Philippines – the assembly of 1935 "elected every three years"
    "philippines:3@1987", // https://en.wikipedia.org/wiki/House_of_Representatives_of_the_Philippines – three-year terms since 1987
    "australia:3", // https://en.wikipedia.org/wiki/Australian_House_of_Representatives – three years at most
    "new-zealand:3", // https://en.wikipedia.org/wiki/New_Zealand_Parliament – a three-year term
    "el-salvador:3", // https://es.wikipedia.org/wiki/Asamblea_Legislativa_de_El_Salvador – "Los diputados son elegidos cada tres años"
    "chile:4", // https://en.wikipedia.org/wiki/2005%E2%80%9306_Chilean_general_election – "Deputies serve for a period of four years"
    "guatemala:4", // https://en.wikipedia.org/wiki/Elections_in_Guatemala – the Congress "elected for a four-year term"
    "uruguay:4@-1965", // https://en.wikipedia.org/wiki/1962_Uruguayan_general_election – 25 November 1962, four years before the next (27 November 1966)
    "uruguay:5@1966", // https://en.wikipedia.org/wiki/Elections_in_Uruguay – the chamber "elected for a five-year term", by the constitution voted in 1966
    "paraguay:5@1967", // https://en.wikipedia.org/wiki/Elections_in_Paraguay – the chamber "elected for a five-year term"
    "bolivia:4@-1996 bolivia:5@1997", // https://es.wikipedia.org/wiki/Elecciones_generales_de_Bolivia_de_1997 – the term "se ampliaba de cuatro a cinco años" for deputies
    "colombia:2@-1969", // https://en.wikipedia.org/wiki/1968_Colombian_parliamentary_election – "the last occasion on which mid-term elections were held for the Chamber"
    "peru:5@1980", // https://en.wikipedia.org/wiki/Congress_of_the_Republic_of_Peru – five-year terms
    "venezuela:5@1958", // https://en.wikipedia.org/wiki/Elections_in_Venezuela – "All deputies serve five-year terms"
    "uk:7@-1910", // https://en.wikipedia.org/wiki/Septennial_Act_1715 – seven years
    "uk:5@1911", // https://en.wikipedia.org/wiki/Parliament_Act_1911 – cut from seven years to five
    "canada:5", // https://en.wikipedia.org/wiki/House_of_Commons_of_Canada – five years at most
    "india:5", // https://en.wikipedia.org/wiki/Lok_Sabha – five years
    "pakistan:5", // https://en.wikipedia.org/wiki/National_Assembly_of_Pakistan – five years
    "bangladesh:5", // https://en.wikipedia.org/wiki/Jatiya_Sangsad – "Members are elected for a term of five years"
    "malaysia:5", // https://en.wikipedia.org/wiki/Dewan_Rakyat – "Each Dewan Rakyat lasts for a maximum of five years"
    "singapore:5", // https://en.wikipedia.org/wiki/Parliament_of_Singapore – "a maximum term of five years"
    "south-africa:5@1994", // https://en.wikipedia.org/wiki/National_Assembly_of_South_Africa – five years
    "egypt:5@2014", // https://en.wikipedia.org/wiki/House_of_Representatives_(Egypt) – five years
    "italy:5@1948", // https://en.wikipedia.org/wiki/Chamber_of_Deputies_(Italy) – five years
    "germany:3@-1887 germany:5@1888-1918", // https://en.wikipedia.org/wiki/Reichstag_(German_Empire) – three years, five from 1888
    "france:5@1946", // https://en.wikipedia.org/wiki/French_Constitution_of_27_October_1946 – the Assembly "elected to a five-year term"; the Fifth Republic's too: https://en.wikipedia.org/wiki/National_Assembly_(France)
    "estonia:3@-1937", // https://en.wikipedia.org/wiki/Riigikogu – under the 1920 constitution "elected for a three-year term"
    "latvia:3@-1997", // https://en.wikipedia.org/wiki/Constitution_of_Latvia – "In 1997 ... prolonging their terms of office from 3 to 4 years"
    "lithuania:3@-1927", // https://en.wikipedia.org/wiki/Seimas – under the 1922 constitution "elected to a three-year term"; the constitution of 1928 after
    "sweden:3@1970-1993", // https://en.wikipedia.org/wiki/Elections_in_Sweden – "From 1970 to 1994, terms were three years"
    "norway:3@-1935", // https://de.wikipedia.org/wiki/Parlamentswahl_in_Norwegen_1936 – three years after 1933; that Storting made the term four (1938)
    "finland:3@-1953", // https://fi.wikipedia.org/wiki/Eduskuntavaalit – "Vaalikautta pidennettiin vuodella vaalien 1954 jälkeen" (a year longer from the vote of 1954)
    "switzerland:3@-1930", // https://de.wikipedia.org/wiki/Schweizer_Parlamentswahlen_1928 – "dauerte drei Jahre bis Oktober 1931"; the 1931 one four
    "russia:5@-1917", // https://en.wikipedia.org/wiki/State_Duma_(Russian_Empire) – a five-year term
    "russia:4@1994-2010 russia:5@2011", // https://en.wikipedia.org/wiki/State_Duma – "since the 2011 elections the term length is 5 years" (four from the vote of 1995)
    "ukraine:4@1994-2005 ukraine:5@2006", // https://uk.wikipedia.org/wiki/%D0%92%D0%B5%D1%80%D1%85%D0%BE%D0%B2%D0%BD%D0%B0_%D0%A0%D0%B0%D0%B4%D0%B0_%D0%A3%D0%BA%D1%80%D0%B0%D1%97%D0%BD%D0%B8 – five years, four before
    "taiwan:3@-2007", // https://de.wikipedia.org/wiki/Legislativ-Yuan – the Yuan of 1995 "mit einer Amtszeit von drei Jahren"; four since 2008
    "turkey:5@1982-2010 turkey:4@2011-2017", // https://en.wikipedia.org/wiki/2007_Turkish_constitutional_referendum – "parliamentary elections every four years instead of five"
    "turkey:5@2018", // https://en.wikipedia.org/wiki/Elections_in_Turkey – "The parliamentary elections are held every five years"
    "belgium:5@2014", // https://en.wikipedia.org/wiki/2014_Belgian_federal_election – the vote "will from now on coincide with the European elections", five years apart
    "austria:5@2008", // https://de.wikipedia.org/wiki/Nationalratswahl_in_%C3%96sterreich_2008 – "Die Legislaturperiode betrug erstmals fünf Jahre"
    "ireland:5@1992", // https://en.wikipedia.org/wiki/D%C3%A1il_%C3%89ireann – "an earlier maximum of five years is set by the Electoral Act 1992"
    "sri-lanka:5@-1971", // https://en.wikipedia.org/wiki/Constitution_of_Sri_Lanka – under the Soulbury constitution "the term of the House was five years"
    "sri-lanka:6@1977-2014", // https://en.wikipedia.org/wiki/Constitution_of_Sri_Lanka – the 1978 constitution's parliament of six years
    "sri-lanka:5@2015", // https://en.wikipedia.org/wiki/Parliament_of_Sri_Lanka – five years
    "iraq:4@2005", // https://en.wikipedia.org/wiki/Council_of_Representatives_of_Iraq – "325 members elected for four years"
    "kuwait:4@1963", // https://en.wikipedia.org/wiki/National_Assembly_(Kuwait) – deputies "serve four-year terms"
    "belarus:4@1996-2023", // https://en.wikipedia.org/wiki/House_of_Representatives_(Belarus) – "110 deputies elected to four year terms"; five for the house of 2024
    "yugoslavia:4@1992-2002", // https://en.wikipedia.org/wiki/Constitution_of_the_Federal_Republic_of_Yugoslavia – "Members of the federal parliament were elected in direct elections, every four years"
    "south-korea:4@1950-1971", // https://ko.wikipedia.org/wiki/%EB%8C%80%ED%95%9C%EB%AF%BC%EA%B5%AD_%EC%A0%9C%ED%97%8C_%ED%97%8C%EB%B2%95 – the constitution of 1948, "의원의 임기는 4년이다(제33조)"; "The National Assembly's term is four years": https://en.wikipedia.org/wiki/National_Assembly_(South_Korea)
  ].join(" "),
);
/** Years between elections of the house where the constitution's count is not in the table: four, five where the vote is managed. */
export const USUAL_TERM: Partial<Record<RegimeKind, number>> = { democracy: 4, limited: 5 };

/** A table entry "tag:n" read as the number for the year, if any. */
function numberAt(table: Map<string, Span[]>, tag: string, year: number): number | undefined {
  for (const [key, list] of table) {
    const [name, n] = key.split(":");
    if (name === tag && list.some(([from, to]) => year >= from && year <= to)) return Number(n);
  }
  return undefined;
}

/** Whether the table knows how a country's house is chosen on a year; where it does not, the game master's word is taken. */
export const knownSystem = (tag: string, year: number): boolean => within(DISTRICTS, tag, year) || within(MIXED, tag, year) || within(ONE_LIST, tag, year);

/** How a free or managed vote for the house is held in a country on a year. */
export function electoralSystem(tag: string, year: number): ElectoralSystem {
  if (within(MIXED, tag, year)) return "mixed";
  return within(DISTRICTS, tag, year) ? "majoritarian" : "proportional";
}

/** How the regime fills a house, whatever the electoral law: one list under a ruling party, by appointment where nobody votes; null where a vote decides. */
export const closedKind = (regime: RegimeKind): HouseKind | null => (regime === "party" ? "single" : regime === "autocracy" || regime === "military" ? "appointed" : null);

/** How the house that sits in a country on a year was filled, when nothing else says. */
export function houseKindAt(tag: string, year: number, regime: RegimeKind): HouseKind {
  if (within(ONE_LIST, tag, year)) return "single";
  return closedKind(regime) ?? electoralSystem(tag, year);
}

/** How the next vote for a house is held: by the regime where it leaves no choice, else by the house's own system, or the country's when the house was filled without a vote. */
export function nextHouseKind(house: Pick<Parliament, "system"> | undefined, tag: string, year: number, regime: RegimeKind): HouseKind {
  return closedKind(regime) ?? (isElectoral(house?.system) ? house.system : electoralSystem(tag, year));
}

/** Who heads the executive of a country on a year: a president elected apart from the house, where the people elect one and votes count at all. */
export function executiveAt(tag: string, year: number, regime: RegimeKind): Executive {
  return (regime === "democracy" || regime === "limited") && within(PRESIDENTIAL, tag, year) ? "presidential" : "parliamentary";
}

/** Whether a president elected apart heads the executive: the politics' word where they give one, else the table by country and year. */
export const underPresident = (executive: Executive | undefined, tag: string, year: number, regime: RegimeKind): boolean =>
  (executive ?? executiveAt(tag, year, regime)) === "presidential";

/** Whether a president is elected in two rounds there. */
export const twoRounds = (tag: string, year: number): boolean => !within(ONE_ROUND, tag, year);
/** Years between a president's elections. */
export const presidentTerm = (tag: string, year: number): number => numberAt(PRESIDENT_TERM, tag, year) ?? 5;
/** Years between elections of the house on a year, where the country has its own count. */
export const houseTerm = (tag: string, year: number): number | undefined => numberAt(HOUSE_TERM, tag, year);

/** The house's last vote before the start date by the date's record (scenarios/houseVotes.ts), and its next where a term after it would not find it. */
export function houseVoteOnRecord(era: ScenarioId | undefined, tag: string | undefined): { last: string; next?: string; suspended?: true } | undefined {
  const row = era && tag ? HOUSE_VOTES[era]?.[tag] : undefined;
  return row ? { last: row[0], ...(row[1] === "suspended" ? { suspended: true as const } : row[1] ? { next: row[1] } : {}) } : undefined;
}

/**
 * Years between elections of the house elected on a year: the constitution's (HOUSE_TERM), else the date's table of
 * elections where the house's decides who governs – a president's elsewhere – else the president's term where the
 * house is elected with him, else the rhythm of its last two votes, where known, else the regime's usual.
 */
export function houseTermOf(tag: string, year: number, regime: RegimeKind, opts: { era?: ScenarioId; presidential?: boolean; rhythm?: number } = {}): number {
  const listed = opts.era && !opts.presidential ? REGIMES[opts.era]?.elections[tag]?.[1] : undefined;
  const withPresident = opts.presidential && votesWithPresident(tag, year) ? presidentTerm(tag, year) : undefined;
  return houseTerm(tag, year) ?? listed ?? withPresident ?? opts.rhythm ?? USUAL_TERM[regime] ?? 4;
}

/**
 * The next election some years after a vote on a day, the house's or the president's: whole years to the calendar day
 * (a 29 February on the 28th), or to the day the law sets by a rule (lawDay: America's Tuesday in November for both,
 * France's Sunday for both, the Rada's and the Duma's Sunday for the house); a part of a year by the day.
 */
export function houseVoteAfter(tag: string, date: string, years: number, office: "house" | "president" = "house"): string {
  if (!Number.isInteger(years)) return addDays(date, Math.round(years * 365.25));
  const from = Number(date.slice(0, 4));
  const year = from + years;
  const same = `${String(year).padStart(4, "0")}-${date.slice(5) === "02-29" ? "02-28" : date.slice(5)}`;
  return lawDay(tag, date, year, office, same) ?? same;
}

const weekday = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();
/**
 * The Rada's first sitting, when its powers begin, by the vote that elected it: "Term 23 November 2007 – 12 December
 * 2012" (https://en.wikipedia.org/wiki/6th_Ukrainian_Verkhovna_Rada), "It first met ... on December 12, 2012"
 * (https://en.wikipedia.org/wiki/7th_Ukrainian_Verkhovna_Rada), "having begun its term on 27 November 2014"
 * (https://en.wikipedia.org/wiki/8th_Ukrainian_Verkhovna_Rada), "having begun its term on 29 August 2019"
 * (https://en.wikipedia.org/wiki/9th_Ukrainian_Verkhovna_Rada).
 */
const RADA_SITTINGS: Record<string, string> = { "2007-09-30": "2007-11-23", "2012-10-28": "2012-12-12", "2014-10-26": "2014-11-27", "2019-07-21": "2019-08-29" };
/** Days from a Rada's vote to its first sitting where RADA_SITTINGS has none: 54, 45, 32 and 39 for those four. */
const RADA_SITS = 45;
/** The day of the month of its n-th Sunday, or its last for n = -1. */
function sunday(y: number, m: number, n: number): number {
  if (n > 0) return 1 + ((7 - weekday(y, m, 1)) % 7) + (n - 1) * 7;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return last - weekday(y, m, last);
}

/**
 * A regular vote's day where the law sets it by a rule rather than by a term from the last vote (`date`):
 * - America, the president and the House: the Tuesday after the first Monday of November (2 U.S.C. § 7, 3 U.S.C. § 1);
 * - Ukraine's Rada elected since 2006, with its five years (HOUSE_TERM): the last Sunday of October of the fifth year of
 *   its powers – "According to Article 77 of the Constitution, regular elections to the Verkhovna Rada ... take place on
 *   the last Sunday of October of the fifth year of parliamentary powers ... would have taken place on 29 October 2023"
 *   (https://en.wikipedia.org/wiki/Next_Ukrainian_parliamentary_election). The powers run from the first sitting
 *   (RADA_SITTINGS, else RADA_SITS days after the vote): the fourth year's October where its last Sunday falls past four
 *   years from the sitting, else the fifth's (2019 → 2023, 2012 → 2017, 2014 → 2019, 2007 → 2012);
 * - Russia's Duma elected since 2011, with its five years: the single voting day of a Duma year, the third Sunday of
 *   September – "ЕДГ в год выборов в Госдуму проходит ... в третье воскресенье сентября"
 *   (https://ru.wikipedia.org/wiki/%D0%94%D0%B5%D0%BD%D1%8C_%D0%B3%D0%BE%D0%BB%D0%BE%D1%81%D0%BE%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F);
 *   the vote of 2016 "brought forward from 4 December" (https://en.wikipedia.org/wiki/2016_Russian_legislative_election).
 * - France, both offices: a Sunday, the first on or after the calendar day – "Le scrutin a lieu sur un seul jour, un
 *   dimanche" (https://fr.wikipedia.org/wiki/Proc%C3%A9dures_%C3%A9lectorales_fran%C3%A7aises).
 * Not here for want of a source at hand: the Rada's last Sunday of March before 2006.
 */
function lawDay(tag: string, date: string, year: number, office: "house" | "president", same: string): string | undefined {
  const from = Number(date.slice(0, 4));
  const on = (m: number, d: number) => `${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  if (tag === "usa") return on(11, 1 + ((8 - weekday(year, 11, 1)) % 7) + 1);
  if (tag === "france") {
    const w = new Date(`${same}T00:00:00Z`).getUTCDay();
    return w ? addDays(same, 7 - w) : same;
  }
  if (office !== "house") return undefined;
  if (tag === "ukraine" && from >= 2006 && year > from) {
    const october = (y: number) => `${y}-10-${String(sunday(y, 10, -1)).padStart(2, "0")}`;
    const sitting = RADA_SITTINGS[date] ?? addDays(date, RADA_SITS);
    const fourth = october(from + 4);
    return fourth > `${Number(sitting.slice(0, 4)) + 4}${sitting.slice(4)}` ? fourth : october(from + 5);
  }
  if (tag === "russia" && from >= 2011) return on(9, sunday(year, 9, 3));
  return undefined;
}

/** Houses elected on the president's day wherever both fall due, so their calendar is his. */
const WITH_PRESIDENT = spans(
  "usa mexico philippines@1946-1972 philippines@1987 brazil@1994 argentina@1983 chile@2005 uruguay paraguay@1989 bolivia costa-rica honduras guatemala peru@1980 venezuela@1958-1993 ecuador@1979 panama@1994 nicaragua@1990 kenya@1992 ghana@1992 zambia@1991 tanzania@1995 taiwan@2012",
);
/** Whether a country elects its house on its president's day, on a year. */
export const votesWithPresident = (tag: string, year: number): boolean => within(WITH_PRESIDENT, tag, year);

/**
 * Seats shared out by the D'Hondt method among the parties above the
 * threshold (all of them if none clears it).
 */
export function allocateSeats(shares: { id: string; share: number }[], total: number, threshold = 5): Map<string, number> {
  const above = shares.filter((s) => s.share >= threshold && s.share > 0);
  const pool = above.length ? above : shares.filter((s) => s.share > 0);
  const out = new Map(shares.map((s) => [s.id, 0]));
  if (!pool.length) return out;
  for (let i = 0; i < total; i++) {
    let best = pool[0];
    let quotient = -1;
    for (const s of pool) {
      const q = s.share / ((out.get(s.id) ?? 0) + 1);
      if (q > quotient) {
        quotient = q;
        best = s;
      }
    }
    out.set(best.id, (out.get(best.id) ?? 0) + 1);
  }
  return out;
}

/**
 * How far a party's vote in one district strays from its vote in the
 * country: with 0.42 two parties near each other follow history's cube law
 * (a lead of three points in votes gives some 54% of the seats, fifteen
 * points some 70%), and a party of 5% carries almost no district.
 */
const SPREAD = 0.42;
/** What the administration adds to the ruling bloc's vote in every district where the vote is managed. */
const ADMIN = 0.3;

/** A district's lean to a party: a standard normal draw fixed by the game, the district and the party (Box–Muller), the same at every election. */
function lean(seed: string, district: number, party: string): number {
  const u = Math.max(1e-9, roll(seed, 0, `district:${district}:${party}:a`));
  const v = roll(seed, 0, `district:${district}:${party}:b`);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** A party standing in an election: its share of the vote, and whether it is of the ruling bloc. */
export interface Contender {
  id: string;
  share: number;
  bloc?: boolean;
}

/** Seats won district by district: `seats` districts from `from` on, each taken by the party ahead in it. */
export function districtSeats(contenders: Contender[], seats: number, ctx: { seed: string; managed?: boolean; from?: number }): Map<string, number> {
  const out = new Map(contenders.map((c) => [c.id, 0]));
  const standing = contenders.filter((c) => c.share > 0);
  if (!standing.length) return out;
  for (let i = 0; i < seats; i++) {
    const district = (ctx.from ?? 0) + i;
    let best = standing[0];
    let most = -1;
    for (const c of standing) {
      const votes = c.share * Math.exp(SPREAD * lean(ctx.seed, district, c.id)) * (ctx.managed && c.bloc ? 1 + ADMIN : 1);
      if (votes > most) {
        most = votes;
        best = c;
      }
    }
    out.set(best.id, (out.get(best.id) ?? 0) + 1);
  }
  return out;
}

/** The seats of a house of `kind` after a vote with these shares: every contender's count, none for those left out. */
export function shareOut(kind: HouseKind, house: Pick<Parliament, "seats" | "threshold">, contenders: Contender[], ctx: { seed: string; managed?: boolean }): Map<string, number> {
  const none = new Map(contenders.map((c) => [c.id, 0]));
  if (kind === "single" || kind === "appointed") {
    // One list, or the rulers' pick: the bloc's parties share the house among themselves, and nobody else sits.
    const bloc = contenders.filter((c) => c.bloc && c.share > 0);
    return new Map([...none, ...allocateSeats(bloc, house.seats, 0)]);
  }
  if (kind === "proportional") return new Map([...none, ...allocateSeats(contenders, house.seats, house.threshold ?? 5)]);
  if (kind === "majoritarian") return districtSeats(contenders, house.seats, ctx);
  const inDistricts = Math.floor(house.seats / 2);
  const districts = districtSeats(contenders, inDistricts, ctx);
  const lists = allocateSeats(contenders, house.seats - inDistricts, house.threshold ?? 5);
  return new Map(contenders.map((c) => [c.id, (districts.get(c.id) ?? 0) + (lists.get(c.id) ?? 0)]));
}

/** A candidate for president: the party that fields them, its share of the vote and where it stands. */
export interface Candidate {
  id: string;
  share: number;
  stance: PartyStance;
}

/** Of a beaten candidate's voters, those who vote again in the second round. */
const TURNOUT_AGAIN = 0.8;

const distance = (a: PartyStance, b: PartyStance) => Math.hypot(a.economy - b.economy, a.freedom - b.freedom, a.nation - b.nation);

/**
 * A president elected: the first round by the candidates' shares; where the
 * country votes in two rounds and nobody has half, a second between the
 * first two, the beaten candidates' voters going to whichever stands nearer
 * their ideas (some stay at home). The rounds as counted, and who won.
 */
export function presidentialVote(candidates: Candidate[], runoff: boolean): { rounds: { id: string; share: number }[][]; winner: string } | null {
  const standing = candidates.filter((c) => c.share > 0);
  const total = standing.reduce((n, c) => n + c.share, 0);
  if (!standing.length || total <= 0) return null;
  const first = standing.map((c) => ({ ...c, share: (c.share / total) * 100 })).sort((a, b) => b.share - a.share || a.id.localeCompare(b.id));
  const rounds = [first.map((c) => ({ id: c.id, share: round1(c.share) }))];
  if (!runoff || first.length < 3 || first[0].share >= 50) return { rounds, winner: first[0].id };
  const [a, b, ...rest] = first;
  let forA = a.share;
  let forB = b.share;
  for (const c of rest) {
    const toA = distance(c.stance, a.stance);
    const toB = distance(c.stance, b.stance);
    const nearA = toA + toB > 0 ? toB / (toA + toB) : 0.5;
    forA += c.share * TURNOUT_AGAIN * nearA;
    forB += c.share * TURNOUT_AGAIN * (1 - nearA);
  }
  const second = [
    { id: a.id, share: round1((forA / (forA + forB)) * 100) },
    { id: b.id, share: round1((forB / (forA + forB)) * 100) },
  ].sort((x, y) => y.share - x.share || (x.id === a.id ? -1 : 1));
  rounds.push(second);
  return { rounds, winner: second[0].id };
}

/** A house's kind in a few words, for the game master. */
export const HOUSE_KIND_WORDS: Record<HouseKind, string> = {
  single: "filled from one official list: every seat is the ruling bloc's, and a vote for it changes nothing",
  appointed: "its members named by the rulers",
  majoritarian: "elected in single-member districts: the party ahead in a district takes its seat",
  proportional: "elected by party lists, in proportion to the vote",
  mixed: "elected half in districts and half by party lists",
};
