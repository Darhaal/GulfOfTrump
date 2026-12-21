import { lostShares } from "./abroad";
import { classFloor, voicedMood } from "./classes";
import { countryCrises, crisisWeight, oneShelf, unrestFloor, type Crisis, type CrisisKind } from "./crises";
import { type Accounts, nationalAccounts } from "./economy";
import { peopleByCountry, strainOf, strainUnrest } from "./mobilisation";
import { regimeNow } from "./role";
import type { GameState, Loyalty, MapRegion, RegimeKind } from "./types";
import { PILLARS } from "./types";
import { weariFloor } from "./warMeans";

/**
 * The floors under the player's unrest, taken together. Four of the engine's
 * readings each say how restless the people are bound to be, whatever the
 * game master writes: the crises' hardship (read from the turn's start), the
 * war's weariness, the classes' anger and the mobilisation's strain. They do
 * not stack – unrest is held at the highest of them – and they are applied
 * in one step at the end of the turn's politics (engine/outcome.ts), after
 * every move of the game master and of the engine, so no minister's calm,
 * medal or parade undoes one of them while another stands. The game master
 * reads them in a line, with why.
 */

export interface Floors {
  crises: number;
  war: number;
  classes: number;
  strain: number;
}

/** The highest of the floors: what unrest is held at, at the least. */
export const floorOf = (f: Floors): number => Math.max(f.crises, f.war, f.classes, f.strain);

/** Unrest no lower than the floors, in place. */
export function holdUnrest(next: Pick<GameState, "politics">, f: Floors): void {
  const floor = floorOf(f);
  if (next.politics && next.politics.unrest < floor) next.politics = { ...next.politics, unrest: floor };
}

/** The player's crises, from the state as it stands (the turn's start, when the turn applies). */
export function playerCrises(state: GameState, map: Record<string, MapRegion>, accounts?: Accounts, neighbors?: Record<string, string[]> | null): Crisis[] {
  const world = accounts ? undefined : nationalAccounts(state, map);
  return countryCrises(state, state.player, { accounts: accounts ?? world!.get(state.player), world, map, neighbors });
}

/** The crises' floor, from the state as it stands (the turn's start, when the turn applies). */
export function crisesFloor(state: GameState, map: Record<string, MapRegion>, accounts?: Accounts, neighbors?: Record<string, string[]> | null): number {
  return unrestFloor(playerCrises(state, map, accounts, neighbors));
}

/** How much steadier a kind of state holds its people by itself, points of stability – as abroad (engine/abroad.ts stabilityTarget). */
const REGIME_CALM: Record<RegimeKind, number> = { democracy: 10, limited: 0, party: 8, autocracy: 5, military: -5 };
/** The crises unrest itself makes – the street's mood, the pillars it shakes, the plots and a lost majority – which are not its causes. */
const OF_UNREST = new Set<CrisisKind>(["unrest", "plot", "minority", "army", "police", "security", "elites"]);
/** Points of unrest a union's centre is spared once all of its nations still inside are settled. */
const NATIONS_CALM = 12;

/**
 * The share of a union's people, of those still inside it, whose republics are settled: let go, or signed to the centre's
 * offer and not declared. 0 for a country that is no union's centre. The movements stirring are already in a date's unrest
 * at its start (the Soviet Union of 1991 at 56, every republic sovereign or declared), so it is their settling that counts.
 */
function settled(state: Pick<GameState, "unions">, tag: string): number {
  const u = state.unions?.find((x) => x.union === tag && !x.end);
  const live = u?.republics.filter((r) => !r.end) ?? [];
  const all = live.reduce((s, r) => s + r.people, 0);
  if (!all) return 0;
  const calm = live.filter((r) => r.released || (r.signed && r.stage !== "independence"));
  return calm.reduce((s, r) => s + r.people, 0) / all;
}

/**
 * The unrest the player's country's causes hold it at, 0–100: where a government's stability heads abroad
 * (engine/abroad.ts stabilityTarget), turned round – the kind of state, the government's support, the land lost, and the
 * crises of the economy, the supply, the war and the street, a critical one 8 points and a warning 3 – and at a union's
 * centre less as its nations settle, by a signed treaty or let go. The crises unrest itself makes are not its causes. The
 * game master's unrest moves toward it and past it only on a shock (engine/politics.ts boundUnrest). At their start the
 * dates' countries stand within a few points of it: the Soviet Union of 1991 at 57 with 56, the United States at 30 with
 * 23, Germany of 1933 at 48 with 44. From the PM's review of 16 November: the game master took a reforming Soviet Union's
 * unrest from 64 to 77 in four months while its inflation fell from 78% to 48%.
 */
export function unrestCauses(state: GameState, crises: readonly Crisis[], map: Record<string, MapRegion>): number {
  const parties = state.politics?.parties ?? [];
  const government = parties.filter((p) => p.status === "ruling" || p.status === "coalition").reduce((s, p) => s + (p.support ?? 0), 0);
  const lost = lostShares(state, map).get(state.player) ?? 0;
  let steady = 60 + REGIME_CALM[regimeNow(state)] + 0.4 * ((government || 50) - 50) - 60 * lost;
  for (const c of oneShelf(crises)) if (!OF_UNREST.has(c.kind)) steady -= (c.level === "critical" ? 8 : 3) * crisisWeight(c);
  return Math.round(Math.min(95, Math.max(5, 100 - steady - NATIONS_CALM * settled(state, state.player))));
}

/** The floors as the state stands now, for the game master: those the coming turn will hold unrest to, as far as they read today. */
export function floorsNow(state: GameState, map: Record<string, MapRegion>, accounts?: Accounts, neighbors?: Record<string, string[]> | null): Floors {
  const people = peopleByCountry(state, map).get(state.player) ?? 0;
  const strain = strainOf(state, state.player, people)?.strain ?? 0;
  const classes = state.society?.[state.player]?.classes;
  return {
    crises: crisesFloor(state, map, accounts, neighbors),
    war: weariFloor(state, map),
    classes: classes ? classFloor(voicedMood(classes)) : 0,
    strain: strainUnrest(strain, regimeNow(state)),
  };
}

/**
 * The floors in a line for the game master, with whose moves are the engine's
 * own: what the repressions, the cabinet and parliament move it has already
 * counted. Nothing when no floor stands.
 */
export function floorLine(state: GameState, map: Record<string, MapRegion>, accounts?: Accounts, neighbors?: Record<string, string[]> | null): string[] {
  if (!state.politics) return [];
  const f = floorsNow(state, map, accounts, neighbors);
  const floor = floorOf(f);
  const parts = [f.crises ? `the crises' hardship ${f.crises}` : "", f.war ? `war-weariness ${f.war}` : "", f.classes ? `the classes' anger ${f.classes}` : "", f.strain ? `the mobilisation's strain ${f.strain}` : ""].filter(Boolean);
  const causes = unrestCauses(state, playerCrises(state, map, accounts, neighbors), map);
  return [
    ...(floor > 0 ? [`UNREST FLOOR ${floor} (the engine holds unrest no lower, whatever you write; the highest of: ${parts.join(", ")}) – an unrest below it is raised to it.`] : []),
    `UNREST'S CAUSES ${causes} (the kind of state, the government's support, land lost, the economy's, the supply's, the war's and the street's crises${state.unions?.some((u) => u.union === state.player && !u.end) ? ", less as the union's nations settle – signed to the treaty or let go" : ""}): unrest ${state.politics.unrest} moves toward it by a step at most, eases toward it when above, and climbs past it only on a shock – a coup, a massacre, a nuclear strike, the capital lost, prices freed, the leader's death. Tell the mood that way.`,
    "THE ENGINE'S OWN MOVES: the unrest and the pillars' loyalty that repressions and crimes, the cabinet's leaks, purges and foiled plots, a postponed election and a lost vote of confidence bring are applied by the engine – give politics.unrest and politics.loyalty for the period's other events only, never again for these.",
  ];
}

/** The most a pillar's loyalty moves in a turn, the game master's moves and the engine's together. */
export const MAX_TURN_SWING = 20;

/** Each pillar held within MAX_TURN_SWING of where the turn began. In place. */
export function capSwing(before: Pick<GameState, "politics">, next: Pick<GameState, "politics">, was: Loyalty | undefined): void {
  if (!next.politics?.loyalty || !before.politics || !was) return;
  const now = next.politics.loyalty;
  const capped = Object.fromEntries(PILLARS.map((k) => [k, Math.max(was[k] - MAX_TURN_SWING, Math.min(was[k] + MAX_TURN_SWING, now[k]))])) as Loyalty;
  if (PILLARS.some((k) => capped[k] !== now[k])) next.politics = { ...next.politics, loyalty: capped };
}
