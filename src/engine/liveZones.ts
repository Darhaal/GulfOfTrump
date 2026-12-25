import type { CurrencyZone, GameState } from "./types";

// Which currency zone a country is in, apart from what zones do (engine/zones.ts): that file reads the republics and the
// figures, and deals.ts, which the figures' own imports reach, cannot wait for them.

/** The zones in use (none ended). */
export const liveZones = (state: Pick<GameState, "zones">): CurrencyZone[] => (state.zones ?? []).filter((z) => !z.end);

/** The live zone a country's money is in, if any. */
export const zoneOf = (state: Pick<GameState, "zones">, tag: string): CurrencyZone | undefined => liveZones(state).find((z) => z.members.includes(tag));
