/**
 * The debt a government defaults at, share of its GDP: two lines, one for the debt it owes in money it cannot print
 * (Economy.foreignDebt) and one for all its debt, each lower the worse its record of paying. Pure: no fetch, no storage,
 * no React.
 *
 * Reinhart, Rogoff and Savastano ("Debt Intolerance", Brookings Papers on Economic Activity 2003; NBER w9908 abstract,
 * https://www.nber.org/papers/w9908) find "'safe' external debt-to-GNP thresholds for debt intolerant countries are low,
 * perhaps as low as 15 percent in some cases", depending "on a country's default and inflation history", and that history
 * matters "for many years into the future" (https://www.brookings.edu/articles/debt-intolerance/). Debt owed at home in
 * the state's own money is carried far higher: 26 episodes of public debt above 90% of GDP in 22 advanced economies since
 * 1800 lasted 23 years on average, most of them paid (Reinhart, Reinhart and Rogoff, NBER Digest, August 2012,
 * https://www.nber.org/digest/aug12/debt-overhangs-past-and-present). The record is Reinhart and Rogoff's table of
 * spells (scenarios/defaultSpells.ts) up to the date's start, and the game's own defaults after it.
 */
import { yearOf } from "./calendar";
import { DEFAULT_SPELLS, LATER_FROM, LATER_ONLY, type Spell } from "./scenarios/defaultSpells";
import type { Economy, ScenarioId } from "./types";
import { clamp, round2 } from "./num";

const yearsBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / (365.25 * 86400000);

/**
 * The line for debt owed in foreign money, share of GDP: 1.0 for a clean record, 0.5 for a serial defaulter, between
 * them for a record no table holds. Reinhart, Rogoff and Savastano, "Debt Intolerance" (NBER Working Paper 9908, 2003):
 * middle-income states defaulted on external debt of 70.6% of GNP on average, 1970–2001 (table 3, p. 16; Argentina 2001
 * at 53.3%, Mexico 1982 at 46.7%, Russia 1998 at 58.5%); more than half of the defaults came below 60% of GNP and only
 * 13% above 100% (table 4, p. 17). The serial line sits where half of them had come, the clean one where nearly all had.
 */
export const FOREIGN_LINE = { clean: 1, serial: 0.5 } as const;
/**
 * The line for all the debt of a state that prints its own money: three years of GDP for a clean record – Japan carries
 * some two and a half – two for a serial defaulter (an estimate: RRS give no line for debt at home).
 */
export const HOME_LINE = { clean: 3, serial: 2 } as const;
/**
 * The line for all the debt of a member of a currency zone, which cannot print its money (engine/zones.ts): Greece
 * defaulted in 2012 at some 1.7 years of GDP (the PM's figure) – an estimate.
 */
export const ZONE_LINE = 1.5;
/** The bounds of either line. */
export const LINE_BOUNDS: [number, number] = [0.3, 3];
/** The year before which money was gold – a debt at home in it could not be printed away: Bretton Woods's end of the war. */
export const GOLD_UNTIL = 1945;
/**
 * Spells of default that make a serial defaulter: "more than two default spells or episodes" (Reinhart et al. 2003, as
 * VoxEU puts it: Meyer, Reinhart, Trebesch and von Luckner, 30 March 2021,
 * https://cepr.org/voxeu/columns/external-sovereign-debt-restructurings-delay-and-replay).
 */
export const SERIAL_SPELLS = 3;
/**
 * Years in which a record's weight halves once a default is cured: twice the average spell of default since the Second
 * World War, 7.9 years (VoxEU above), so that a country two spells clean is trusted about as one with half the record – a
 * calibration; RRS say only that history counts "for many years".
 */
export const RECORD_HALF_LIFE = 20;
/**
 * The share of public debt owed in foreign money where the engine holds no figure (Economy.foreignDebt seeded only for
 * the great debtors): about a third of it owed abroad – "domestic debt accounts for almost two-thirds of total public
 * debt" in 64 countries (Reinhart and Rogoff, "The Forgotten History of Domestic Debt", NBER w13946,
 * https://www.nber.org/papers/w13946) – times the share of what it owes abroad in foreign money, Eichengreen, Hausmann and
 * Panizza's original sin (OSIN3, 1999–2001, https://en.wikipedia.org/wiki/Original_sin_(economics)): 0.08 for the
 * financial centres, 0.09 for the euro's members, 0.72 for the other rich, 0.93 for the rest. Their figures are of
 * 1993–2001, kept for the other eras – an estimate ("original sin" has endured since, as the title of Eichengreen,
 * Hausmann and Panizza's 2022 follow-up has it). Reinhart and Rogoff's debt-to-GDP workbooks (scenarios/publicDebt.ts)
 * do not replace it for 1914–1964: they give the total only, with no split into domestic and external debt for those
 * years; Russia's external series in them (1815–1916) is the one exception, left out so that no country stands alone
 * on a different footing.
 */
export const EXTERNAL_SHARE = 1 / 3;
export const ORIGINAL_SIN = { centre: 0.08, zone: 0.09, rich: 0.72, other: 0.93 } as const;
/** The financial centres of the original-sin study. */
const CENTRES = new Set(["usa", "uk", "japan", "switzerland"]);

/** A country's record of defaults on a date: spells begun before it (the table's and the game's) and years since the last ended. */
export interface DefaultRecord {
  spells: number;
  /** The year the last spell began, none without one. */
  lastYear?: number;
  /** Years since the last spell ended, 0 while it lasts; none without one. */
  since?: number;
  /** Whether the tables hold the country on the date: one they do not hold starts at the middle. */
  known: boolean;
}

/** The year a date's game starts: its id. */
const startYear = (scenarioId: ScenarioId) => Number(scenarioId);

/**
 * The record on a date: Reinhart and Rogoff's spells begun before the game's start – a spell still on at the start counts
 * as ended there, for what came after it is the game's own – and the game's defaults (Economy.defaults, lastDefault).
 */
export function recordOf(tag: string, scenarioId: ScenarioId, date: string, e: Pick<Economy, "defaults" | "lastDefault" | "defaulted">): DefaultRecord {
  const year = yearOf(date);
  const start = startYear(scenarioId);
  const table: Spell[] | undefined = DEFAULT_SPELLS[tag];
  const before = (table ?? []).filter(([from]) => from < start);
  let since: number | undefined;
  for (const [, to] of before) {
    const gone = Math.max(0, year - (to !== null && to < start ? to : start));
    since = since === undefined ? gone : Math.min(since, gone);
  }
  const own = e.defaults ?? 0;
  if (own > 0) {
    const last = e.defaulted ? 0 : e.lastDefault ? Math.max(0, yearsBetween(e.lastDefault, date)) : 0;
    since = since === undefined ? last : Math.min(since, last);
  }
  const lastYear = before.length ? before[before.length - 1][0] : undefined;
  // A country only the later database holds is known from its first year alone.
  const known = table !== undefined && !(LATER_ONLY.has(tag) && start < LATER_FROM);
  return { spells: before.length + own, ...(lastYear !== undefined ? { lastYear } : {}), ...(since !== undefined ? { since } : {}), known };
}

/**
 * The day a spell of the table still on at the date's start began, `YYYY-01-01`: such a state starts the game in default
 * (Economy.defaulted), its debt at the start the debt it is not paying – Germany in 1933, Poland in 1991. It leaves
 * default by the engine's rule, not on the table's later year. None when no spell is on.
 */
export function defaultAtStart(tag: string, scenarioId: ScenarioId): string | undefined {
  const start = startYear(scenarioId);
  const on = (DEFAULT_SPELLS[tag] ?? []).filter(([from, to]) => from < start && (to === null || to >= start)).pop();
  return on ? `${on[0]}-01-01` : undefined;
}

/** How serial a record is, 0 (clean) to 1: spells over SERIAL_SPELLS, faded by RECORD_HALF_LIFE; the middle where none is known. */
/**
 * Whether a state ended a spell of default in the `years` before the date's start: the debt it starts with is what the
 * restructuring left it, which its lenders had just agreed to carry (Brady deals for Venezuela and Morocco in 1990).
 */
export function restructuredBefore(tag: string, scenarioId: ScenarioId, years: number): boolean {
  const start = startYear(scenarioId);
  return (DEFAULT_SPELLS[tag] ?? []).some(([from, to]) => from < start && to !== null && to < start && start - to <= years);
}

export function serialOf(r: DefaultRecord): number {
  const weight = Math.min(1, r.spells / SERIAL_SPELLS) * 0.5 ** ((r.since ?? 0) / RECORD_HALF_LIFE);
  return r.known ? clamp(weight, 0, 1) : clamp(Math.max(0.5, weight), 0, 1);
}

const between = (line: { clean: number; serial: number }, s: number) => line.clean + (line.serial - line.clean) * s;

/** The two lines a state defaults at, share of GDP: for its debt in foreign money and for all its debt. */
export function defaultLines(input: { tag: string; scenarioId: ScenarioId; date: string; zone: boolean; e: Pick<Economy, "defaults" | "lastDefault" | "defaulted"> }): { foreign: number; all: number; serial: number } {
  const s = serialOf(recordOf(input.tag, input.scenarioId, input.date, input.e));
  const foreign = clamp(between(FOREIGN_LINE, s), LINE_BOUNDS[0], LINE_BOUNDS[1]);
  const home = between(HOME_LINE, s);
  // Before GOLD_UNTIL a debt at home was owed in gold, which no press makes: the record puts its line between the home
  // line, which a clean record keeps – Britain carried "around 200% of GDP" after the Napoleonic wars
  // (https://en.wikipedia.org/wiki/United_Kingdom_national_debt) and 194% in 1933 (ECONOMY_SEEDS) without default – and
  // the foreign line, which a serial defaulter's falls to.
  const all = yearOf(input.date) < GOLD_UNTIL ? home + (foreign - home) * s : input.zone ? ZONE_LINE : home;
  return { foreign: round2(foreign), all: round2(clamp(all, LINE_BOUNDS[0], LINE_BOUNDS[1])), serial: round2(s) };
}

/** The share of a state's debt owed in foreign money: the engine's figure where it holds one, else original sin's. */
export function foreignShare(input: { tag: string; zone: boolean; rich: boolean; e: Pick<Economy, "debt" | "foreignDebt"> }): number {
  const { e } = input;
  if (e.foreignDebt !== undefined) return e.debt > 0 ? clamp(e.foreignDebt / e.debt, 0, 1) : 0;
  const sin = CENTRES.has(input.tag) ? ORIGINAL_SIN.centre : input.zone ? ORIGINAL_SIN.zone : input.rich ? ORIGINAL_SIN.rich : ORIGINAL_SIN.other;
  return EXTERNAL_SHARE * sin;
}

/** The most the state can owe before a default, share of GDP: the lower of its two lines, within LINE_BOUNDS. */
export function lineOf(share: number, lines: { foreign: number; all: number }): number {
  return round2(clamp(share > 0 ? Math.min(lines.all, lines.foreign / share) : lines.all, LINE_BOUNDS[0], LINE_BOUNDS[1]));
}
