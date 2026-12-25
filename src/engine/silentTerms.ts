import { capitalOf } from "./capitals";
import { ownShares } from "./colonialLand";
import { CAPITAL_PROVINCES, modernState } from "./scenarios/capitalProvinces";
import type { GameState, MapRegion, War } from "./types";
import { goalAt } from "./warGoal";
import { cannotFightOn, readState, willToFight, type Reading } from "./warMeans";
import { BROKEN, COLLAPSING } from "./will";

/**
 * Land the terms of a general peace are silent about (PM, 22 December 2026): one rule for a loser still in the war
 * (intentions.ts peaceSettlement), one that left it by an armistice (armisticeClaims.ts) and one the player dictates to
 * (warEnd.ts applyPeaceTerms). A beaten country keeps its own nation's land and gives up what it ruled beyond it, as in 1919:
 *
 * - Versailles, art. 119: Germany renounced "all her rights and titles over her oversea possessions", and Samoa, New Guinea,
 *   the islands north of the equator and Togoland went as mandates to the powers that had occupied them – New Zealand,
 *   Australia, Japan, Britain and France (history.state.gov/historicaldocuments/frus1919Parisv13/ch13subch1,
 *   en.wikipedia.org/wiki/German_colonial_empire);
 * - Lausanne, art. 16: Turkey renounced "all rights and title whatsoever" to the lands outside its frontiers – Syria, Iraq,
 *   Palestine (en.wikisource.org/wiki/Treaty_of_Lausanne/Part_I);
 * - Brest-Litovsk, art. III: the lands west of the line "will no longer be under her sovereignty", their future for Germany and
 *   Austria-Hungary, who held them, to settle (avalon.law.yale.edu/20th_century/bl34.asp).
 *
 * It takes a beaten country: Britain gave France's colonies back at Amiens (1802, art. III: en.wikisource.org/wiki/Treaty_of_Amiens),
 * as neither had beaten the other. Land the losers hold of the winners' is not in it: Denmark, Norway and the Dutch Indies
 * were freed in 1945. Nor is a war fought for goals (War.goal): what no goal names goes back.
 */

/** The people of a province are its owner's own from half of them up: a majority. */
const OWN_LAND = 0.5;

/** The modern country a government's capital lies in: its nation, with that country's dependencies (modernState). */
const nationsOf = (state: GameState, map: Record<string, MapRegion>) => {
  const read = new Map<string, string | undefined>();
  return (tag: string): string | undefined => {
    if (!read.has(tag)) {
      const seat = capitalOf(state, tag, map).id;
      read.set(tag, seat ? modernState(map[seat]?.adm0) : undefined);
    }
    return read.get(tag);
  };
};

/**
 * Whether a country's province lies outside its own nation, the modern country its capital is in: over the sea, a colony or
 * other land whose people are not its own (colonialLand.ts ownShares); or, on its own landmass, a nation it rules whole – the
 * capital of that modern country is its own too. Vienna ruled Prague, Petersburg Riga and Constantinople Damascus. A strip of
 * a neighbour's country counts as its own: the modern borders are those of 1945, and Versailles left Germany Breslau and East
 * Prussia (art. 27–28: avalon.law.yale.edu/imt/partii.asp), in Poland and Russia today. Named misses: Posen, Transylvania,
 * Eupen and Galicia read as such strips too, and go only to a side with a goal or a claim there.
 */
export function ruledLand(state: GameState, map: Record<string, MapRegion>, nation = nationsOf(state, map)): (tag: string, id: string) => boolean {
  let own: ((id: string) => number) | undefined;
  const rules = new Map<string, boolean>();
  const rulesWhole = (tag: string, country: string): boolean => {
    const key = `${tag} ${country}`;
    let whole = rules.get(key);
    if (whole === undefined) {
      const seat = CAPITAL_PROVINCES[country];
      // The finer map cuts some capitals' provinces in parts (MapRegion.was).
      whole = seat !== undefined && (state.regions[seat] ? state.regions[seat].owner === tag : Object.entries(state.regions).some(([id, r]) => r.owner === tag && map[id]?.was === seat));
      rules.set(key, whole);
    }
    return whole;
  };
  return (tag, id) => {
    const country = modernState(map[id]?.adm0);
    const home = nation(tag);
    if (country === undefined || home === undefined || country === home) return false;
    return rulesWhole(tag, country) || (own ??= ownShares(state, map))(id) < OWN_LAND;
  };
}

/**
 * Whether a country is beaten in its war with `enemies`, and not only behind: it holds no land, most of its home land is in
 * others' hands (COLLAPSING), its will to fight is broken (BROKEN), or its army is (warMeans.ts cannotFightOn). These are the
 * marks by which the player may dictate a peace (warEnd.ts canDictate) and a government signs away its own soil; the lead that
 * makes a war no longer level (warGoal.ts LINE_MARGIN, 3% of a people) is not one: it decides who asks for a peace on the
 * line, and costs nobody a colony or a nation.
 */
export function beaten(state: GameState, tag: string, enemies: readonly string[], map: Record<string, MapRegion>, reading: Reading = readState(state, map)): boolean {
  if (!Object.values(state.regions).some((r) => r.controller === tag)) return true;
  if ((reading.people.get(tag)?.home ?? 0) >= COLLAPSING || willToFight(state, tag, map, reading) < BROKEN) return true;
  return cannotFightOn(state, tag, enemies, map, null, reading) !== undefined;
}

/**
 * Who gets a province the terms are silent about, held by one of `side` as the peace is made, or none: it goes back to its
 * owner. In a war without goals, land outside a beaten owner's nation (ruledLand) goes
 * - to the holder's ally whose own nation it is: Austria recognised the Czecho-Slovak State (Saint-Germain, art. 53:
 *   en.wikisource.org/wiki/Treaty_of_Peace_between_the_Allied_and_Associated_Powers_and_Austria/Part_III). A government in
 *   exile is one, its land its own by law;
 * - to a rising in arms against the same owner, whose war is for that land (civilWar.ts fightForLand);
 * - to the holder.
 * With every member of the holder's side beaten too, nobody won, and it goes back. `left`: the owner is out of the war by an
 * armistice, which only a government without hope or means asks for (intentions.ts), and is not weighed again.
 */
export function silentTaker(state: GameState, war: War, map: Record<string, MapRegion> | null | undefined): (id: string, owner: string, holder: string, side: readonly string[], left?: boolean) => string | undefined {
  if (war.goal || !map) return () => undefined;
  const nation = nationsOf(state, map);
  const ruled = ruledLand(state, map, nation);
  let reading: Reading | undefined;
  const known = new Map<string, boolean>();
  const isBeaten = (tag: string, enemies: readonly string[]) => {
    if (!known.has(tag)) known.set(tag, beaten(state, tag, enemies, map, (reading ??= readState(state, map))));
    return known.get(tag)!;
  };
  const risings = (state.civilWars ?? []).flatMap((c) => {
    const w = c.end ? undefined : state.wars.find((x) => x.id === c.war);
    return w?.goal ? [{ of: c.of, rebels: c.rebels, war: w }] : [];
  });
  return (id, owner, holder, side, left = false) => {
    if (!ruled(owner, id)) return undefined;
    if (!left) {
      const other = war.attackers.includes(holder) ? war.defenders : war.attackers;
      if (!isBeaten(owner, side) || side.every((t) => isBeaten(t, other))) return undefined;
    }
    const country = modernState(map[id].adm0);
    if (nation(holder) === country) return holder;
    return side.find((t) => t !== holder && t !== owner && nation(t) === country) ?? risings.find((r) => r.of === owner && goalAt(r.war, [r.rebels], id, map[id]) > 0)?.rebels ?? holder;
  };
}
