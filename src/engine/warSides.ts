import { inWar, otherSide } from "./warEnd";
import { callsIt, oneName, partOfName, wordOfName, type Camp, type Naming } from "./warOrders";
import type { GameState, MapRegion, War } from "./types";
import { placesNamed } from "./whereabouts";

/** The sides of the player's wars, and how an order speaks of them: for the readers of the orders (warOrders.ts, leaveOrders.ts). */

/** Who fought under the names of the world wars' camps. */
const CAMPS: Record<Camp, readonly string[]> = { allies: ["uk", "france", "usa"], axis: ["germany", "italy", "japan"] };

export const warsOf = (state: GameState): War[] => state.wars.filter((w) => inWar(w, state.player));
export const ownSide = (w: War, tag: string) => (w.attackers.includes(tag) ? w.attackers : w.defenders);
/** A war's enemies of the player that are in play. */
export const liveEnemies = (state: GameState, war: War) => otherSide(war, state.player).filter((t) => state.countries[t] && !state.countries[t].dormant);

/** Words of a war that name neither it nor a place: "End the long war in Vietnam". */
const OF_IT = /^(?:the|a|an|this|that|our|long|bloody|whole|of|in|on|over|with|against|for|to|at|в|во|на|за|с|со|из|у|від|з|із|зі|проти|против|эту|цю|война|войну|войны|війна|війну|війни)$/;

export interface SidesNamed {
  /** The player's enemies in all its wars. */
  enemies: string[];
  foe: Naming;
  own: Naming;
}

/**
 * The player's enemies in all its wars, and how a text names them and the player's own country. `beside`: other countries whose land
 * it holds. With the map, whether the land a text names is held of an enemy too: "Make peace with Egypt and return the Sinai".
 */
export function sidesNamed(state: GameState, beside: readonly string[] = [], map?: Record<string, MapRegion> | null): SidesNamed {
  const mine = warsOf(state);
  const enemies = [...new Set(mine.flatMap((w) => otherSide(w, state.player)))];
  const friends = new Set([state.player, ...mine.flatMap((w) => ownSide(w, state.player))]);
  const naming = (tags: readonly string[]): Naming => ({ who: (text) => tags.filter((t) => callsIt(state, text, t)), part: (word) => tags.some((t) => partOfName(state, word, t) || callsIt(state, word, t)) });
  // "The Allies" are the enemy to Germany, and Poland's own friends.
  const camps = (Object.keys(CAMPS) as Camp[]).filter((c) => CAMPS[c].some((t) => enemies.includes(t)) && !CAMPS[c].some((t) => friends.has(t)));
  // "The war in Vietnam": every word is of the war's name, or of a country that fights in it.
  const war = (text: string) => {
    const words = (text.match(/[\p{L}\p{N}'’-]+/gu) ?? []).filter((w) => !OF_IT.test(w.toLowerCase()));
    if (!words.length) return [];
    const meant = mine.filter((w) => words.every((word) => wordOfName(w.name, word) || [...w.attackers, ...w.defenders].some((t) => t !== state.player && partOfName(state, word, t))));
    return [...new Set(meant.flatMap((w) => otherSide(w, state.player)))];
  };
  const holds = (text: string) => {
    const named = placesNamed(text, state, map, null).map((id) => state.regions[id]);
    return named.length > 0 && named.every((r) => r.controller === state.player && enemies.includes(r.owner));
  };
  return { enemies, foe: { ...naming([...new Set([...enemies, ...beside])]), camps, war, ...(map ? { holds } : {}) }, own: naming([state.player]) };
}

/** An order with the joins inside the names of the player's country and of others taken out ("Bosnia and Herzegovina"), for the readers. */
export const orderFor = (state: GameState, order: string, tags: readonly string[]) => oneName(state, order, [state.player, ...tags]);
