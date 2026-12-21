import { clamp } from "./num";
import { tieOf } from "./relations";
import type { GameState, RegionState, War } from "./types";

/**
 * Land a war has left behind. A province its owner's enemy took is fought
 * over while the front runs through it or beside it. Once the front has moved
 * on – the province is no longer contested, and no province around it is held
 * or contested by the owner's side of that war – it is the captor's until a
 * peace decides: its people, the most of its output and taxes, and some of its
 * call-up count for the captor, while its owner stays recorded for the peace
 * talks and for the game master. A peace returns it or, by annexation, gives
 * it for good (engine/outcome.ts). Land held without a war between holder and
 * owner – a scenario's standing occupation – stays its owner's, as before.
 *
 * The status is kept on the province (RegionState.behind) at the end of every
 * turn, where the map's neighbours are at hand, so the economy and the people
 * can read it without them.
 */

/** The share of a province's output its captor takes once the front has left it behind (own land yields all of it; a front, less). */
export const BEHIND_TAKES = 0.6;

/**
 * The share of a captured province's people the captor can call up: volunteers and the conscripted few, not a nation.
 * Against the captor's own: Germany called up 18.2M of its 79,375,281 (22.9%; Overmans, census of May 1939,
 * en.wikipedia.org/wiki/German_casualties_in_World_War_II), but of the lands it annexed and conscripted from August 1942
 * Alsace-Lorraine gave 136,000 of 1,874,014 (7.3%, the same source and the land's 1910 census,
 * en.wikipedia.org/wiki/Alsace-Lorraine), Luxembourg about 12,000 of some 300,000 (4%,
 * en.wikipedia.org/wiki/Luxembourg_in_World_War_II): a third and a sixth of the German share, a quarter between them.
 */
export const BEHIND_CALL_UP = 0.25;

/**
 * The countries that own land. One that holds land and owns none – a rising's fighters on their own ground, a republic
 * holding its land while still formally its union's (Croatia before 8 October 1991), a state's rebels – has what it
 * holds for its base: its soldiers come from all of it, at the front or behind it (engine/economy.ts nationalAccounts,
 * frontsAtHome).
 */
export function landOwners(regions: Record<string, Pick<RegionState, "owner">>): Set<string> {
  const out = new Set<string>();
  for (const id in regions) out.add(regions[id].owner);
  return out;
}

/** The sides of a war in which `captor` and `owner` fight each other: the captor's side and the owner's. */
function sidesOf(wars: readonly Pick<War, "attackers" | "defenders">[], captor: string, owner: string): [Set<string>, Set<string>] | null {
  for (const w of wars) {
    if (w.attackers.includes(captor) && w.defenders.includes(owner)) return [new Set(w.attackers), new Set(w.defenders)];
    if (w.defenders.includes(captor) && w.attackers.includes(owner)) return [new Set(w.defenders), new Set(w.attackers)];
  }
  return null;
}

/**
 * Whether the front has left a province behind: held by an enemy of its owner
 * in a war between them, not contested, and with no neighbour held or
 * contested by the owner's side of that war.
 */
export function behindFront(state: Pick<GameState, "regions" | "wars">, neighbors: Record<string, string[]>, id: string): boolean {
  const r = state.regions[id];
  if (!r || r.controller === r.owner || r.contested) return false;
  const sides = sidesOf(state.wars, r.controller, r.owner);
  if (!sides) return false;
  const enemy = sides[1];
  return !(neighbors[id] ?? []).some((n) => {
    const x = state.regions[n];
    return x !== undefined && (enemy.has(x.controller) || (x.contested !== undefined && enemy.has(x.contested)));
  });
}

/**
 * Whether a standing settlement divides a province between its holder and the side holding the rest (Alliance.splits):
 * then each holds its part by the agreement, not by a front, and no peace or freeze clears it (foreign.ts endWar,
 * freezeWar) – Oslo II's Area C in the West Bank from 28 September 1995. The settlement gone, the line is a front again.
 */
export function agreedSplit(state: Partial<Pick<GameState, "alliances">>, id: string, a: string, b: string): boolean {
  return (state.alliances ?? []).some((x) => x.splits?.includes(id) && x.members.includes(a) && x.members.includes(b));
}

/**
 * A front with no war behind it ends: a side still fighting in a province
 * whose holder it is not at war with withdraws. A peace hands a province back
 * to its owner while a third country, at war with the old holder only, still
 * fights in it (the 1939 statistics runs: the Soviet Union went on fighting
 * in Slovakia's Prešov once the German–Polish peace had returned it to
 * Slovakia). Returns the provinces left, with who withdrew.
 */
export function clearOrphanFronts(state: Pick<GameState, "regions" | "wars"> & Partial<Pick<GameState, "alliances">>): { id: string; by: string; holder: string }[] {
  const out: { id: string; by: string; holder: string }[] = [];
  for (const [id, r] of Object.entries(state.regions)) {
    if (!r.contested) continue;
    const by = r.contested;
    if (state.wars.some((w) => (w.attackers.includes(by) && w.defenders.includes(r.controller)) || (w.defenders.includes(by) && w.attackers.includes(r.controller)))) continue;
    // A line drawn by agreement is no front: Area C stays Israel's part of the West Bank with no war (agreedSplit).
    if (agreedSplit(state, id, by, r.controller)) continue;
    out.push({ id, by, holder: r.controller });
    delete r.contested;
    delete r.held;
    delete r.taken;
  }
  return out;
}

/**
 * Co-belligerents: on one side of a war, or at war with the same enemy in wars of their own (France and the Netherlands,
 * each against Germany: France took Dutch Limburg back from Germany and kept it past both peaces).
 */
export function fightsBeside(state: Pick<GameState, "wars">, a: string, b: string): boolean {
  if (state.wars.some((w) => (w.attackers.includes(a) && w.attackers.includes(b)) || (w.defenders.includes(a) && w.defenders.includes(b)))) return true;
  const enemies = (x: string) => new Set(state.wars.flatMap((w) => (w.attackers.includes(x) ? w.defenders : w.defenders.includes(x) ? w.attackers : [])));
  const theirs = enemies(b);
  return [...enemies(a)].some((x) => theirs.has(x));
}

/**
 * Whether a holder of an owner's land at peace with it hands that land back for fighting beside it (returnToAllies): a
 * co-belligerent that acts on its own. A government that does not yet act on its own keeps what it holds, as the
 * Communists' base areas in China beside the Nationalists against Japan.
 */
export function handsBack(state: Pick<GameState, "wars" | "countries">, holder: string, owner: string): boolean {
  return fightsBeside(state, holder, owner) && !state.countries[holder]?.dormant;
}

/**
 * An ally's land taken back from the enemy goes back to its ally: a province
 * held by a country fighting on the same side as its owner, in a war the
 * owner wages too, returns to the owner – a liberation. Without it, a
 * country that drove the enemy out of a co-belligerent's province kept it,
 * and held another government's land with no war between them (the 1939
 * statistics runs: the Soviet Union and Germany in Slovakia's Prešov, taken
 * back from Poland). A government in exile takes its land back as any other,
 * and comes home with it (engine/warEnd.ts settleWars) – Germany held a
 * Finnish province it freed for years once Finland's government had gone
 * into exile. A government that is gone or a movement without land takes
 * nothing back, nor an owner that is not at war with the side still fighting
 * in the province. Nor does a movement without land of its own hand back
 * what it governs beside its owner: the Southern Transitional Council's Aden,
 * on the Yemeni government's side against the Houthis, went to the government
 * on the first turn of 2022. And land a state took this turn from an enemy
 * (`before`: the regions at the turn's start) goes back to an owner it is at
 * peace with and fights no war beside: it has no war to hold that land by, as
 * the game master's takings (engine/outcome.ts). A 1914 statistics run left
 * Liège with France for good once Belgium's war had frozen in 1919 and France,
 * still fighting Germany, drove the Germans out in 1920. A fight the owner is
 * not in ends there with it. Returns the provinces handed back, with who held
 * them.
 */
export function returnToAllies(state: Pick<GameState, "regions" | "wars" | "countries">, before?: Readonly<Record<string, Pick<RegionState, "controller">>>): { id: string; from: string }[] {
  const at = (a: string, b: string) => state.wars.some((w) => (w.attackers.includes(a) && w.defenders.includes(b)) || (w.attackers.includes(b) && w.defenders.includes(a)));
  const together = (a: string, b: string) => fightsBeside(state, a, b);
  const out: { id: string; from: string }[] = [];
  for (const [id, r] of Object.entries(state.regions)) {
    if (r.controller === r.owner) continue;
    const owner = state.countries[r.owner];
    if (!owner || owner.dormant || at(r.controller, r.owner)) continue;
    if (together(r.controller, r.owner)) {
      if (!handsBack(state, r.controller, r.owner) || (r.contested && !at(r.contested, r.owner))) continue;
    } else {
      const was = before?.[id]?.controller;
      if (!was || was === r.controller || was === r.owner || !at(was, r.controller)) continue;
      if (r.contested && !at(r.contested, r.owner)) {
        delete r.contested;
        delete r.held;
        delete r.taken;
      }
    }
    out.push({ id, from: r.controller });
    r.controller = r.owner;
    delete r.behind;
  }
  return out;
}

/**
 * Marks the provinces the front has left behind this turn and clears the mark
 * where the front came back, the war ended or the owner retook the land.
 * Returns the provinces newly left behind, for the turn's report.
 */
export function markBehind(regions: Record<string, RegionState>, wars: readonly War[], neighbors: Record<string, string[]>): string[] {
  const state = { regions, wars: wars as War[] };
  const now = new Set(Object.keys(regions).filter((id) => behindFront(state, neighbors, id)));
  const fresh: string[] = [];
  for (const [id, r] of Object.entries(regions)) {
    if (now.has(id)) {
      if (!r.behind) fresh.push(id);
      r.behind = true;
    } else if (r.behind) delete r.behind;
  }
  return fresh;
}

// Whom a province counts for: its owner, or the captor holding it behind the front until peace (engine/holding.ts, which
// the map's index reads without this file's relations).
export { countsFor, heldBehind } from "./holding";

/**
 * Months an army holding a friendly government's land after the war that brought it there stays before it goes home,
 * from the warmest terms between the two to the coldest: the Red Army left Finnmark four and a half months after the
 * war in Europe ended (25 September 1945), Manchuria eight months after Japan's surrender (3 May 1946; the treaty of
 * 14 August 1945 had said three), northern Iran eight (May 1946, two months past the day the 1942 treaty set) and
 * Bornholm eleven (5 April 1946). Where a power falls in the bound by its trust in the land's government is an
 * estimate.
 */
export const STAY_MONTHS = { least: 4.5, most: 11 };

/** How long a power stays on land that passed to a friendly government while it held it, months. */
export function stayMonths(state: Pick<GameState, "countries" | "alliances" | "wars">, by: string, to: string): number {
  const warmth = clamp((tieOf(state, by, to).trust + 50) / 100, 0, 1);
  return STAY_MONTHS.most - (STAY_MONTHS.most - STAY_MONTHS.least) * warmth;
}

