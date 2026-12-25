/** The small number helpers the engine's modules share. */

/** `v` kept within `lo`..`hi`; with `lo` above `hi`, `hi`. */
export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Rounded to one decimal place. */
export const round1 = (v: number): number => Math.round(v * 10) / 10;

/** Rounded to two decimal places. */
export const round2 = (v: number): number => Math.round(v * 100) / 100;

/** Rounded to three decimal places. */
export const round3 = (v: number): number => Math.round(v * 1000) / 1000;

/** A payment's sum, to ten figures: the books' six (economy.ts `money`) are steps of $0.1bn on a debt of $30 trillion, more than a week of a contract. */
export const exact = (v: number) => Number(v.toPrecision(10));
