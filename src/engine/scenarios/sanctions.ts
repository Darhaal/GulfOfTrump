import type { Sanction } from "../types";

/**
 * Sanctions in force before a date: facts of the world a game starts in, the same in both modes, laid at setup
 * (engine/setup.ts) for every scenario whose start falls between `since` and `until`, among the countries it has. Each
 * row carries its source. Measures that came and went before any start date are left out.
 */
export interface StartSanction {
  by: readonly string[];
  against: string;
  scope: Sanction["scope"];
  since: string;
  until?: string;
  /** Where the measure is recorded. */
  source: string;
  /**
   * The cause it answered (Sanction.answers), so the cause rules weigh it as one imposed in play (relations.ts
   * sanctionCause, aggression.ts lapseSanctions). None for a measure of the sender's own quarrel.
   */
  answers?: Sanction["answers"];
}

/** The members of the European Union when it adopted its measures of July 2014, Britain among them. */
const EU_2014 = [
  "austria", "belgium", "bulgaria", "croatia", "cyprus", "czechia", "denmark", "estonia", "finland", "france", "germany", "greece", "hungary", "ireland",
  "italy", "latvia", "lithuania", "luxembourg", "malta", "netherlands", "poland", "portugal", "romania", "slovakia", "slovenia", "spain", "sweden", "uk",
];

/** The members of the European Community when it adopted its embargo on Iraq in August 1990. */
const EC_1990 = ["belgium", "denmark", "france", "germany", "greece", "ireland", "italy", "luxembourg", "netherlands", "portugal", "spain", "uk"];
/** The members of the European Union in 1998, when it adopted its measures against Yugoslavia. */
const EU_1998 = [...EC_1990, "austria", "finland", "sweden"];

/**
 * Left out on purpose: Switzerland, which took measures against getting round the EU's sanctions and none of its own
 * (Federal Council, 27 August 2014); New Zealand, which barred some persons from travel and froze nothing (MFAT, 2014).
 */
/*
 * The causes the rows answered (StartSanction.answers):
 * - the nuclear tests at Pokhran on 11 May 1998 and at Chagai on 28 May 1998 (the determinations and statements cited);
 *   before them the Pressler cut-off of 1 October 1990, when the President declined to certify Pakistan;
 * - Cuba's revolutionary government, in power from 1 January 1959: the Helms-Burton Act (1996, sec. 204–205) ties the end of
 *   the embargo to a transition government;
 * - North Korea's attack on the South (1950); from 2011 the regime's nuclear and missile programmes, Executive Order 13570
 *   carrying out Security Council Resolutions 1718 (2006) and 1874 (2009);
 * - Libya's terror: Executive Order 12543 answered the Rome and Vienna airport attacks of 27 December 1985, and Lockerbie
 *   (21 December 1988) kept the measures on;
 * - Iraq's invasion of Kuwait on 2 August 1990 (Resolution 661);
 * - the governments themselves: Iran's Islamic Republic (11 February 1979) – Executive Order 12959 on its support for
 *   terror and its pursuit of weapons of mass destruction; Burma's military government (the coup of 18 September 1988) –
 *   Executive Order 13047 on its repression of the democratic opposition; Sudan's (the coup of 30 June 1989) – Executive
 *   Order 13067 on its support for terror;
 * - Belgrade's repression in Kosovo, the latest crime before the 1999 start the massacre at Račak on 15 January 1999;
 * - Russia's seizure of Crimea and its war in eastern Ukraine (2014).
 * Russia's food ban of August 2014 answered the sanctions, a quarrel of its own: it has none.
 */
export const START_SANCTIONS: readonly StartSanction[] = [
  // The answers to India's and Pakistan's nuclear tests of May 1998, to the acts that ended them. Aid, credit and arms,
  // not trade: sectoral. Australia's suspension of defence ties and aid (Senate Foreign Affairs, Defence and Trade
  // References Committee, "Australia's response to nuclear tests in South Asia", ch. 6) is left out: the day it ended
  // is not recorded in a source at hand.
  {
    by: ["usa"],
    against: "india",
    scope: "sectoral",
    since: "1998-05-13",
    until: "2001-09-22",
    source: "Presidential Determination 98-22 of 13 May 1998 under the Glenn Amendment (AECA sec. 102(b)): aid, arms sales, credit; eased by the India-Pakistan Relief Act (1998) and the waiver of 27 October 1999; all waived by Presidential Determination 2001-28 of 22 September 2001",
    answers: { incident: "1998-05-11" },
  },
  {
    by: ["usa"],
    against: "pakistan",
    scope: "sectoral",
    since: "1990-10-01",
    until: "1998-05-30",
    source: "Military aid and sales barred under the Pressler Amendment from October 1990, when the President declined to certify that Pakistan had no nuclear explosive device",
    answers: { incident: "1990-10-01" },
  },
  {
    by: ["usa"],
    against: "pakistan",
    scope: "sectoral",
    since: "1998-05-30",
    until: "2001-09-22",
    source: "The Glenn Amendment sanctions of Presidential Determination 98-25 (30 May 1998) on top of Pressler's; all waived by Presidential Determination 2001-28 of 22 September 2001",
    answers: { incident: "1998-05-28" },
  },
  {
    by: ["japan"],
    against: "india",
    scope: "sectoral",
    since: "1998-05-14",
    until: "2001-10-26",
    source: "New grant aid and yen loans frozen in May 1998, humanitarian aid exempt; ended by the Chief Cabinet Secretary's statement of 26 October 2001 (japan.kantei.go.jp/tyokan/2001/1026danwa_e.html)",
    answers: { incident: "1998-05-11" },
  },
  {
    by: ["japan"],
    against: "pakistan",
    scope: "sectoral",
    since: "1998-05-29",
    until: "2001-10-26",
    source: "New grant aid and yen loans frozen in May 1998, humanitarian aid exempt; ended by the Chief Cabinet Secretary's statement of 26 October 2001 (japan.kantei.go.jp/tyokan/2001/1026danwa_e.html)",
    answers: { incident: "1998-05-28" },
  },
  {
    by: ["canada"],
    against: "india",
    scope: "sectoral",
    since: "1998-05-13",
    until: "2001-03-27",
    source: "Military and nuclear exports barred and non-humanitarian aid cut after the tests of May 1998; lifted as Foreign Minister John Manley announced by 27 March 2001 (SANDNet Weekly Update, 27 March 2001; Manley in the House of Commons, 5 October 2001)",
    answers: { incident: "1998-05-11" },
  },
  {
    by: ["canada"],
    against: "pakistan",
    scope: "sectoral",
    since: "1998-05-28",
    until: "2001-10-01",
    source: "Military and nuclear exports barred and non-humanitarian aid cut after the tests of May 1998; almost all lifted on 1 October 2001 (Dawn, 1 October 2001; Manley in the House of Commons, 5 October 2001)",
    answers: { incident: "1998-05-28" },
  },
  // The United States' embargoes and the European measures of the 1990s, each to the act that ended it: Libya's by
  // Executive Order 13357 (20 September 2004), Iraq's by Security Council Resolution 1483 (22 May 2003, OFAC's general
  // licence of the next day; Council Regulation (EC) No 1210/2003 of 7 July 2003), Sudan's on 12 October 2017 (Executive
  // Order 13761), Yugoslavia's by Executive Order 13192 (17 January 2001) and Council Regulation (EC) No 2488/2000 (10
  // November 2000). The Security Council's own measures bind every member; only the national acts are laid here.
  {
    by: ["usa"],
    against: "cuba",
    scope: "full",
    since: "1962-02-07",
    source: "Proclamation 3447 of 3 February 1962 (embargo on all trade with Cuba); Cuban Assets Control Regulations, 31 CFR 515 (1963)",
    answers: { regime: "1959-01-01" },
  },
  {
    by: ["usa"],
    against: "north-korea",
    scope: "full",
    since: "1950-12-17",
    until: "2000-06-19",
    source: "Foreign Assets Control Regulations, 31 CFR 500, under the Trading with the Enemy Act (17 December 1950); eased on 19 June 2000 (65 FR 38165)",
    answers: { victim: "south-korea" },
  },
  {
    by: ["usa"],
    against: "north-korea",
    scope: "full",
    since: "2011-04-18",
    source: "Executive Order 13570 of 18 April 2011 (all imports from North Korea banned); exports under licence only (15 CFR 746.4)",
    answers: { regime: "1948-09-09" },
  },
  {
    by: ["usa"],
    against: "libya",
    scope: "full",
    since: "1986-02-01",
    until: "2004-09-20",
    source: "Executive Order 12543 of 7 January 1986 (all trade banned from 1 February 1986); Libyan Sanctions Regulations, 31 CFR 550",
    answers: { incident: "1985-12-27" },
  },
  {
    by: ["usa"],
    against: "iraq",
    scope: "full",
    since: "1990-08-09",
    until: "2003-05-23",
    source: "Executive Order 12724 of 9 August 1990, carrying out Security Council Resolution 661 (6 August 1990); Iraqi Sanctions Regulations, 31 CFR 575",
    answers: { victim: "kuwait" },
  },
  {
    by: EC_1990,
    against: "iraq",
    scope: "full",
    since: "1990-08-08",
    until: "2003-07-07",
    source: "Council Regulation (EEC) No 2340/90 of 8 August 1990, carrying out Security Council Resolution 661",
    answers: { victim: "kuwait" },
  },
  {
    by: ["usa"],
    against: "iran",
    scope: "full",
    since: "1995-05-06",
    source: "Executive Order 12959 of 6 May 1995 (all trade and investment banned); Iranian Transactions Regulations, 31 CFR 560",
    answers: { regime: "1979-02-11" },
  },
  {
    by: ["usa"],
    against: "myanmar",
    scope: "sectoral",
    since: "1997-05-21",
    until: "2012-07-11",
    source: "Executive Order 13047 of 20 May 1997 (new investment in Burma banned); suspended by OFAC General License 17 of 11 July 2012",
    answers: { regime: "1988-09-18" },
  },
  {
    by: ["usa"],
    against: "sudan",
    scope: "full",
    since: "1997-11-03",
    until: "2017-10-12",
    source: "Executive Order 13067 of 3 November 1997 (all trade banned, the government's property blocked); Sudanese Sanctions Regulations, 31 CFR 538",
    answers: { regime: "1989-06-30" },
  },
  {
    by: ["usa"],
    against: "yugoslavia",
    scope: "sectoral",
    since: "1998-06-09",
    until: "2001-01-17",
    source: "Executive Order 13088 of 9 June 1998 (the governments' property in the United States blocked, new investment in Serbia banned)",
    answers: { atrocity: "1999-01-15" },
  },
  {
    by: EU_1998,
    against: "yugoslavia",
    scope: "sectoral",
    since: "1998-06-22",
    until: "2000-11-10",
    source: "Council Regulation (EC) No 1295/98 of 22 June 1998 (funds frozen, new investment in Serbia banned) and No 1901/98 of 7 September 1998 (flight ban)",
    answers: { atrocity: "1999-01-15" },
  },
  {
    by: EU_2014,
    against: "russia",
    scope: "sectoral",
    since: "2014-07-31",
    source: "Council Decision 2014/512/CFSP of 31 July 2014 (capital markets, arms, dual-use goods, oil technology), renewed every six months",
    answers: { victim: "ukraine" },
  },
  {
    by: ["usa"],
    against: "russia",
    scope: "sectoral",
    since: "2014-03-20",
    source: "Executive Order 13662 of 20 March 2014 and OFAC's Sectoral Sanctions Identifications List (Directives 1–4, July–September 2014)",
    answers: { victim: "ukraine" },
  },
  {
    by: ["canada"],
    against: "russia",
    scope: "sectoral",
    since: "2014-03-17",
    source: "Special Economic Measures (Russia) Regulations, SOR/2014-58 of 17 March 2014",
    answers: { victim: "ukraine" },
  },
  {
    by: ["japan"],
    against: "russia",
    scope: "sectoral",
    since: "2014-09-24",
    source: "Cabinet decision of 24 September 2014: Russian state banks barred from issuing securities in Japan, arms and dual-use exports restricted",
    answers: { victim: "ukraine" },
  },
  {
    by: ["australia"],
    against: "russia",
    scope: "sectoral",
    since: "2014-09-01",
    source: "Autonomous Sanctions Amendment (Russia) of 1 September 2014: arms, oil and gas exploration, capital markets",
    answers: { victim: "ukraine" },
  },
  {
    by: ["norway", "iceland", "albania", "montenegro"],
    against: "russia",
    scope: "sectoral",
    since: "2014-08-15",
    source: "Aligned with Council Decision 2014/512/CFSP (EU High Representative's declarations on alignment, 2014); Norway's regulation of 15 August 2014",
    answers: { victim: "ukraine" },
  },
  ...[...EU_2014, "usa", "canada", "australia", "norway"].map((tag) => ({
    by: ["russia"],
    against: tag,
    scope: "sectoral" as const,
    since: "2014-08-06",
    source: "Presidential Decree No. 560 of 6 August 2014: food imports banned from the EU, the USA, Canada, Australia and Norway",
  })),
];

/** The sanctions in force on a start date among the countries a game has. */
export function startSanctions(date: string, has: (tag: string) => boolean): Sanction[] {
  const out: Sanction[] = [];
  for (const row of START_SANCTIONS) {
    if (row.since > date || (row.until && row.until <= date) || !has(row.against)) continue;
    for (const by of row.by) if (by !== row.against && has(by) && !out.some((s) => s.by === by && s.against === row.against)) out.push({ by, against: row.against, scope: row.scope, since: row.since, ...(row.answers ? { answers: row.answers } : {}) });
  }
  return out;
}
