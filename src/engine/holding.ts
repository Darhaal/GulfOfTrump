import type { RegionState } from "./types";

/**
 * Whom a province counts for, on its own: the map's index and the people read it (engine/provinces.ts,
 * engine/population.ts), and a date's page draws its map with them. Kept out of engine/occupation.ts, which reads the
 * relations between countries and through them the rest of the engine, so the page's first load goes without the game's
 * rules (components/pick/PickClient.tsx). engine/occupation.ts tells when the front leaves a province behind.
 */

/** The country a province counts for now: its owner, or the captor holding it behind the front until peace. */
export const countsFor = (r: Pick<RegionState, "owner" | "controller" | "behind" | "contested">): string =>
  r.behind && r.controller !== r.owner && !r.contested ? r.controller : r.owner;

/** Whether a province counts for its captor rather than its owner. */
export const heldBehind = (r: Pick<RegionState, "owner" | "controller" | "behind" | "contested">): boolean => countsFor(r) !== r.owner;
