/**
 * How many ministers give their view after a turn (./reports.ts), apart from the reports themselves: Settings reads
 * these from the menu, which must not carry the ministries, the economy and the crises the reports import
 * (tests/site-engine.test.ts).
 */

/** How many ministers give their view after a turn on their own; the others wait to be asked. */
export const VOICES_PER_TURN = 3;

/** The most ministers the player may have report after a turn on their own (Settings); the default is VOICES_PER_TURN. */
export const MAX_VOICES = 5;

/** How many ministers report after a turn, from the player's setting: "" (not chosen) for the default, else 0 to MAX_VOICES. */
export function voicesFrom(setting: string): number {
  return /^\d$/.test(setting) && Number(setting) <= MAX_VOICES ? Number(setting) : VOICES_PER_TURN;
}
