/**
 * What an older save's contested province counts as held by the other side,
 * %: about a third. A leaf module, so the map's drawing reads it without the
 * turn's machinery (engine/outcome.ts re-exports it).
 */
export const DEFAULT_HELD = 30;

/** A contest's share beyond which the province falls, and below which its attacker is driven out (engine/fronts.ts, engine/outcome.ts). */
export const FALLS = 95;
