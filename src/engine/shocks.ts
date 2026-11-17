/**
 * The turn's shocks to the player's country: real events the engine knows
 * that move a country's numbers fast – a coup, a massacre, a nuclear strike,
 * the capital lost, prices freed from a plan, the leader's death. The engine
 * holds the game master's figures for unrest, party support, protests,
 * inflation and unemployment in bands around their causes; on a turn with a
 * shock the bands widen by SHOCK_WIDEN. Calm cannot be ordered and chaos
 * cannot be invented, but a real shock still jumps. From the PM's order of
 * 16 November, after the Junior's live run where the game master's mood alone
 * set a Soviet Union's inflation and unrest, and so its end.
 */

export type ShockKind = "coup" | "massacre" | "nuclear" | "capital" | "freed" | "death";

/** How much wider the bands are on a turn of a shock. */
export const SHOCK_WIDEN = 3;
/** A massacre: this many thousand dead in the period's mass crimes, or this many killed by the troops putting down a crowd. */
const MASSACRE_DEAD = 1;
const MASSACRE_KILLED = 100;

export interface ShockSigns {
  /** The leader died this period (engine/fate.ts). */
  death?: boolean;
  /** A coup or revolution is reported against the government (engine/unrest.ts overthrow). */
  overthrow?: boolean;
  /** Thousands dead in the period's mass crimes (engine/repressions.ts). */
  crimeDead?: number;
  /** People killed by the troops putting down a crowd this period. */
  crackdownKilled?: number;
  /** A nuclear strike by the country or on it this period (engine/atom.ts, engine/nuclear.ts). */
  nuclear?: boolean;
  /** The capital's province taken from it this period. */
  capital?: boolean;
  /** Prices freed from a plan this period: the economic law moved away from it, or a union's economic reform began. */
  freed?: boolean;
}

/** The shocks of a turn, from what the engine knows of it. */
export function turnShocks(s: ShockSigns): ShockKind[] {
  const out: ShockKind[] = [];
  if (s.overthrow) out.push("coup");
  if ((s.crimeDead ?? 0) >= MASSACRE_DEAD || (s.crackdownKilled ?? 0) >= MASSACRE_KILLED) out.push("massacre");
  if (s.nuclear) out.push("nuclear");
  if (s.capital) out.push("capital");
  if (s.freed) out.push("freed");
  if (s.death) out.push("death");
  return out;
}

/** How much wider the bands are this turn: SHOCK_WIDEN with any shock, else as they are. */
export const widenOf = (shocks: readonly ShockKind[]): number => (shocks.length ? SHOCK_WIDEN : 1);
