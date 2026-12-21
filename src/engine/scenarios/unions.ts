import type { ScenarioId } from "../types";

/**
 * The republics of the dates' unions as history found them (engine/republics.ts):
 * how strong each national movement was, and in the historical mode the days
 * it declared independence and left. The free mode reads only the movements'
 * strength; the days are a tendency of the historical mode, moved by the
 * state of the union, never a script.
 */
export interface RepublicSeed {
  tag: string;
  /**
   * How strong its national movement is on the date, 0–1: roughly the share
   * of its people ready to leave given the chance (the referendums of 1991:
   * the Baltic states, Georgia, Armenia and Moldova boycotted the Union's of
   * March; Central Asia voted 93–98% to keep it; Ukraine 70% for a renewed
   * union, 90% for independence in December).
   */
  nationalism: number;
  /** History's day it declared independence. */
  declared?: string;
  /** History's day it left: recognised by the centre, its referendum, or the union's end. */
  left?: string;
  /**
   * Its push on a start's day, by the start's date, where history found it at the brink of a declaration it had not made
   * (engine/republics.ts startRepublic). Without one, a republic that history saw declare after the day starts below
   * the bar, and the game's dice and the centre's course decide from there.
   */
  start?: Record<string, number>;
}

const USSR_1991: RepublicSeed[] = [
  { tag: "lithuania", nationalism: 1, declared: "1990-03-11", left: "1991-09-06" },
  // On 19 August 1991, the coup's first day, Estonia and Latvia declared within two days while it still ran; Ukraine's
  // Rada voted 346 to 1 on the 24th and Moldova followed on the 27th. On the eve of 12 August all four were sovereign
  // republics weighing the Union Treaty.
  { tag: "latvia", nationalism: 0.95, declared: "1991-08-21", left: "1991-09-06", start: { "1991-08-19": 87 } },
  { tag: "estonia", nationalism: 0.95, declared: "1991-08-20", left: "1991-09-06", start: { "1991-08-19": 87 } },
  { tag: "georgia", nationalism: 0.95, declared: "1991-04-09", left: "1991-12-26" },
  { tag: "armenia", nationalism: 0.85, declared: "1991-09-23", left: "1991-12-26" },
  { tag: "moldova", nationalism: 0.8, declared: "1991-08-27", left: "1991-12-26", start: { "1991-08-19": 74 } },
  { tag: "ukraine", nationalism: 0.75, declared: "1991-08-24", left: "1991-12-02", start: { "1991-08-19": 75 } },
  { tag: "azerbaijan", nationalism: 0.7, declared: "1991-08-30", left: "1991-12-26" },
  // Yeltsin's Russia, sovereign since June 1990, ended the Union with Ukraine and Byelorussia at Belovezha.
  { tag: "russia", nationalism: 0.6, declared: "1991-12-08", left: "1991-12-26" },
  { tag: "byelarus", nationalism: 0.4, declared: "1991-08-25", left: "1991-12-26" },
  { tag: "uzbekistan", nationalism: 0.4, declared: "1991-08-31", left: "1991-12-26" },
  { tag: "kyrgyzstan", nationalism: 0.35, declared: "1991-08-31", left: "1991-12-26" },
  { tag: "tajikistan", nationalism: 0.35, declared: "1991-09-09", left: "1991-12-26" },
  { tag: "turkmenistan", nationalism: 0.3, declared: "1991-10-27", left: "1991-12-26" },
  { tag: "kazakhstan", nationalism: 0.3, declared: "1991-12-16", left: "1991-12-26" },
];

const YUGOSLAVIA_1991: RepublicSeed[] = [
  // The Brioni moratorium on their declarations of June ran out on 8 October.
  { tag: "slovenia", nationalism: 1, declared: "1991-06-25", left: "1991-10-08" },
  { tag: "croatia", nationalism: 0.95, declared: "1991-06-25", left: "1991-10-08" },
  { tag: "macedonia", nationalism: 0.7, declared: "1991-09-08", left: "1991-11-17" },
  { tag: "bosnia-and-herzegovina", nationalism: 0.6, declared: "1992-03-03", left: "1992-04-06" },
  // Serbia and Montenegro stayed together as the Federal Republic of Yugoslavia, the 1999 date's.
  { tag: "montenegro", nationalism: 0.25 },
  { tag: "serbia", nationalism: 0.25 },
];

const YUGOSLAVIA_1999: RepublicSeed[] = [
  // Đukanović's Montenegro drifted from Belgrade; its referendum of 21 May 2006 took it out.
  { tag: "montenegro", nationalism: 0.55, declared: "2006-06-03", left: "2006-06-03" },
];

/**
 * The unions' republics by their union, on every date: a republic's nation under its union is the union's republic
 * (engine/republics.ts), never a national movement of its own (engine/movements.ts), on the dates before the union has
 * them in play as well.
 */
export const UNION_REPUBLICS: Readonly<Record<string, readonly string[]>> = {
  ussr: USSR_1991.map((s) => s.tag),
  yugoslavia: [...new Set([...YUGOSLAVIA_1991, ...YUGOSLAVIA_1999].map((s) => s.tag))],
};

export const REPUBLIC_SEEDS: Partial<Record<ScenarioId, RepublicSeed[]>> = { "1991": [...USSR_1991, ...YUGOSLAVIA_1991], "1999": YUGOSLAVIA_1999 };
