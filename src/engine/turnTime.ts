/**
 * Turns shorter than a week (an hour, six hours, a day, three days): the one
 * balance rule. A week and longer stay exactly as they are; a shorter turn
 * gets the week's values pro rata, so a week played as seven day turns or
 * twenty-eight turns of six hours comes out like one week's turn:
 * - a floor or cap on a turn's length or size: the week's value times the
 *   turn's share of a week (`weekShare`, `turnFloor`);
 * - a chance per turn the turn's length does not scale: the chance that it
 *   comes once in a week, spread over the week's turns (`turnChance`);
 * - an amount rounded each turn that a short turn would round away: rounded
 *   up or down by the game's dice, so over many turns nothing is lost or
 *   gained (`roundTurn`).
 * Pure: no imports from the rest of the engine, so any module can use it.
 */

/** A week, in years. */
export const WEEK_YEARS = 7 / 365;

/** A week, in months. */
export const WEEK_MONTHS = WEEK_YEARS * 12;

/** Whether a turn of so many years is shorter than a week (a little slack for the sums of floating point). */
export const shortTurn = (years: number): boolean => years < WEEK_YEARS * (1 - 1e-9);

/** The share of a week a turn of so many years is, below a week; a week and longer, 1. */
export const weekShare = (years: number): number => (shortTurn(years) ? years / WEEK_YEARS : 1);

/**
 * A turn's months held to at least `least` months: on a week's turn and longer as ever (`Math.max(least, months)`); below a
 * week, what a week's turn holds pro rata – a floor of a quarter of a month makes a turn of six hours count a quarter of a
 * month's part of a week, not a quarter of a month.
 */
export function monthsAtLeast(months: number, least: number): number {
  return shortTurn(months / 12) ? Math.max(least, WEEK_MONTHS) * (months / WEEK_MONTHS) : Math.max(least, months);
}

/**
 * A chance a month has (`p`), for a turn of so many months – the fronts' breakthroughs, probes and landings, which take the
 * month as their period: a month and longer, a month's worth for each month the turn holds, at most `cap`; below a month, the
 * chance that makes it come as often in a month of such turns as in one month's turn – 1 − (1 − p)^(months). A weekly game
 * then breaks through as often a month as a monthly one, not once a week at a month's odds.
 */
export function monthChance(p: number, months: number, cap = 0.95): number {
  if (months >= 1 - 1e-9) return Math.min(cap, months * p);
  return 1 - (1 - Math.min(cap, Math.max(0, p))) ** months;
}

/** A floor or cap a week's turn has (`value`), for a turn of so many years: below a week, pro rata. */
export const turnFloor = (value: number, years: number): number => value * weekShare(years);

/**
 * A chance a turn has whatever its length (`p`, a week's and longer as it is): below a week, the chance that makes it come
 * once in a week as often as a week's turn does – 1 − (1 − p)^(share of a week).
 */
export function turnChance(p: number, years: number): number {
  if (!shortTurn(years)) return p;
  const q = Math.min(1, Math.max(0, p));
  return 1 - (1 - q) ** (years / WEEK_YEARS);
}

/**
 * `x` rounded to `unit` (1 for whole numbers, 0.1 for tenths): as ever on a week's turn and longer; below a week up or down by
 * the roll `r` in [0, 1), as far as the remainder goes, so a small change is kept on the average rather than lost each turn.
 */
export function roundTurn(x: number, years: number, r: number, unit = 1): number {
  if (!shortTurn(years)) return Math.round(x / unit) * unit;
  const n = x / unit;
  const floor = Math.floor(n);
  const v = (floor + (r < n - floor ? 1 : 0)) * unit;
  // Tenths and the like stay clean of floating point's tails.
  return unit < 1 ? Math.round(v * 1e6) / 1e6 : v;
}
