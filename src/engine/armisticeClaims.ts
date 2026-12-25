import { claimsOf } from "./annals";
import { acrossArmistice, atWarNow } from "./foreign";
import { CLAIMS, claimCovers } from "./scenarios/claims";
import { silentTaker } from "./silentTerms";
import type { AppliedChange, GameState, MapRegion, War } from "./types";
import { goalAt } from "./warGoal";

/** A province that changes owner at a peace. */
export interface LandMoved {
  id: string;
  from: string;
  to: string;
}

/**
 * Whether a country has a title to a province of another's: its own war goal names it (War.goal), the date's claims do
 * (scenarios/claims.ts), or it ceded it and claims it back (annals.ts claimsOf). What a member of a side takes at a peace
 * (intentions.ts peaceSettlement).
 */
export function landNamed(state: GameState, war: Pick<War, "goal">, map?: Record<string, MapRegion> | null): (tag: string, id: string, owner: string) => boolean {
  const ceded = claimsOf(state);
  return (tag, id, owner) =>
    (Boolean(war.goal?.[tag]) && goalAt(war, [tag], id, map?.[id]) > 0) ||
    (CLAIMS[state.scenarioId] ?? []).some((c) => c.by === tag && c.from === owner && claimCovers(c, id)) ||
    ceded.some((c) => c.by === tag && c.from === owner && c.regions.includes(id));
}

/**
 * What the general peace takes of the land held across its members' armistices (War.armistices): a member that left a war by
 * an armistice signed nothing away, and the peace that ends the war settles what its enemies hold of its land. `claims`
 * tells whether a holder may claim: one on the side that won, or one that keeps the line it holds. It gets
 * - what it has a title to (landNamed), or an ally of its side has: Korea, both sides' goal in 1950;
 * - in a war fought without goals, the leaver's land outside its own nation, by the rule for a loser still in the war
 *   (silentTerms.ts). The treaties after the armistices were drawn so: Lausanne (24 July 1923, art. 16) had Turkey renounce
 *   what lay beyond its frontiers – Syria, Iraq, Palestine, held since Mudros – while the Allies left Constantinople and
 *   Anatolia; Paris (10 February 1947) took Libya, Eritrea and the Dodecanese from Italy, and gave Italy itself back
 *   (en.wikipedia.org/wiki/Treaty_of_Lausanne, /Paris_Peace_Treaties,_1947).
 * The rest goes back to its owner as the war ends (foreign.ts endWar): France's north, held since Compiègne, whoever wins.
 * Land the leaver holds of its old enemies' goes back always. A civil war's allies take none of the country (peaceSettlement).
 */
export function armisticeClaims(state: GameState, war: War, claims: (holder: string) => boolean, map?: Record<string, MapRegion> | null): LandMoved[] {
  if (!war.armistices?.length || (state.civilWars ?? []).some((c) => !c.end && c.war === war.id)) return [];
  const named = landNamed(state, war, map);
  const silent = silentTaker(state, war, map);
  const out: LandMoved[] = [];
  for (const a of war.armistices) {
    for (const id of a.land) {
      const r = state.regions[id];
      if (!r || r.owner !== a.tag || !acrossArmistice(a, r) || !claims(r.controller) || atWarNow(state, r.controller, r.owner)) continue;
      const side = war.attackers.includes(r.controller) ? war.attackers : war.defenders;
      const to = named(r.controller, id, a.tag) ? r.controller : (side.find((m) => m !== r.controller && m !== a.tag && named(m, id, a.tag)) ?? silent(id, a.tag, r.controller, side, true));
      if (to) out.push({ id, from: a.tag, to });
    }
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

/** Hands over what a general peace takes of the land across its armistices (armisticeClaims), before the war's end gives back the rest. In place. */
export function takeAcross(next: GameState, moved: readonly LandMoved[], applied: AppliedChange[]): void {
  for (const c of moved) {
    const r = next.regions[c.id];
    applied.push({ kind: "annex", region: c.id, from: c.from, to: c.to });
    r.owner = c.to;
    r.controller = c.to;
    delete r.behind;
    // A rising that held it is a state from now on, as at any peace (intentions.ts carryOut).
    if (next.countries[c.to]?.dormant) delete next.countries[c.to].dormant;
  }
}
