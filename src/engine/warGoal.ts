import { daysBetween } from "./calendar";
import type { GameState, MapRegion, War } from "./types";
import { DEFAULT_HELD } from "./held";

/**
 * Whether a side holds land of its enemies' its war is for, and all of it (War.goal, goalHeld). A side whose goal names no
 * land of theirs only defends its own and has none to keep. A province the finer map cuts in parts is read whole with `map`.
 */
export function goalWon(state: Pick<GameState, "regions">, war: Pick<War, "goal" | "attackers" | "defenders">, side: readonly string[], map?: Record<string, MapRegion> | null): boolean {
  if (!war.goal) return false;
  const enemy = war.attackers.includes(side[0]) ? war.defenders : war.attackers;
  return Object.entries(state.regions).some(([id, r]) => enemy.includes(r.owner) && side.includes(r.controller) && goalAt(war, side, id, map?.[id]) > 0) && goalHeld(state, war, side, map);
}

/**
 * Whether a peace `by` offers its enemy is one on the line, each keeping what it holds, rather than a request for terms that
 * hands the asker's gains back: `by` holds more of the enemy's land than the enemy holds of its own (`lost`: abroad.ts
 * lostShares), or all its war is for, however few live there. Karabakh, all that Armenia fights for in the 1991 start, has
 * 186 of Azerbaijan's 7,270 thousand people (public/maps/world_1994.json): by the people alone, Armenia's own peace gave
 * it back.
 */
export function onTheLine(state: Pick<GameState, "regions">, war: War | undefined, lost: ReadonlyMap<string, number>, by: string, enemy: string, map?: Record<string, MapRegion> | null): boolean {
  if ((lost.get(enemy) ?? 0) > (lost.get(by) ?? 0) + LINE_MARGIN) return true;
  return Boolean(war) && goalWon(state, war!, war!.attackers.includes(by) ? war!.attackers : war!.defenders, map);
}

/**
 * The lead on the map, a share of its home people one side has lost beyond what the other has of its own, from which a war is
 * no longer level. A war that ends about where it stood has no victor: Korea's armistice of 1953 left the North some 1,500
 * square miles smaller (US Army Center of Military History, The Korean War: Years of Stalemate) of the 46,540 it has
 * (en.wikipedia.org/wiki/North_Korea), 3 per cent of its land.
 */
export const LINE_MARGIN = 0.03;

/**
 * What a side of a war means to hold of a province, % of its people (War.goal): 100 in a war without a goal; else the most
 * any member's goal names for it – by its id, or by the standard province it lies in on a finer map (engine/refine.ts) –
 * and 0 where none names it: there the side only defends. A member without a goal of its own fights for its side's aims,
 * not for all of the enemy's land: the Atlantic Charter of 14 August 1941 forswore "aggrandizement, territorial or other",
 * and the Paris treaties of 1947 moved only claimed land (Bessarabia, Karelia, the Dodecanese). Belgrade fought in Croatia
 * in 1991 for the land the Serb autonomous regions had declared, not for Croatia (scenarios/1991.ts).
 */
export function goalAt(war: Pick<War, "goal">, side: readonly string[], id: string, region?: Pick<MapRegion, "was">): number {
  const goal = war.goal;
  if (!goal) return 100;
  let most = 0;
  for (const tag of side) {
    const g = goal[tag];
    if (!g) continue;
    most = Math.max(most, g[id] ?? (region?.was !== undefined ? (g[region.was] ?? 0) : 0));
  }
  return Math.min(100, most);
}

/**
 * Months after which a side that only defends, the enemy off all its land, has thrown it back rather than not yet met
 * it: the shortest of the border wars from the first clash to the enemy thrown back. Lake Khasan, 29 July to 11 August
 * 1938, and Zhenbao (Damansky), 2 to 15 March 1969, took under a fortnight; the Sino-Indian war a month (20 October to
 * 21 November 1962); Kargil, the intruders found on 3 May 1999 and gone by 26 July, under three months; Khalkhin Gol,
 * 11 May to Zhukov's offensive ending on 31 August 1939, three and a half.
 * (en.wikipedia.org/wiki/Battle_of_Lake_Khasan, /Sino-Soviet_border_conflict, /Sino-Indian_War, /Kargil_War,
 * /Battles_of_Khalkhin_Gol)
 */
const DEFENDED_MONTHS = 0.4;

/**
 * Whether a member fights a war only for a piece of its enemies' land (War.goal): it has a goal, and none of its own land
 * is in their hands. One fighting them off its own soil fights for all of it, whatever its goal names past it: China's
 * army stood at some 3.8 million in 1939 and 5.7 million in 1945 for a war on its own land, Manchuria its aim beyond it
 * (scenarios/1939.ts). A total war's footing is not for a war for a piece (engine/mobilisation.ts totalWarArmy).
 */
export function forAPiece(state: Partial<Pick<GameState, "regions">>, war: Pick<War, "goal" | "attackers" | "defenders">, tag: string): boolean {
  if (!war.goal?.[tag]) return false;
  const theirs = war.attackers.includes(tag) ? war.defenders : war.attackers;
  for (const r of Object.values(state.regions ?? {})) {
    if (r.owner === tag && (theirs.includes(r.controller) || (r.contested !== undefined && theirs.includes(r.contested)))) return false;
  }
  return true;
}

/**
 * Whether a side holds all its war's goal names for it (War.goal): every province named, at the share of its people it
 * fights for. Never for a side with a member that fights for all of the enemy's land, nor for a war without a goal. A
 * side whose goal names nothing only defends: it has what it fought for once the enemy holds and contests none of its
 * land and it stands on the enemy's, or the war is past its first fortnight (DEFENDED_MONTHS) – the ceasefire of
 * 16 September 1939 followed Zhukov's offensive (en.wikipedia.org/wiki/Battles_of_Khalkhin_Gol).
 * A province the finer map cuts in parts (engine/refine.ts) is named by its standard id: with `map` every part of it is
 * read, at the share named for the whole, as goalAt does; without it only the part that keeps the id.
 */
export function goalHeld(state: Pick<GameState, "regions"> & Partial<Pick<GameState, "date">>, war: Pick<War, "goal"> & Partial<Pick<War, "attackers" | "defenders" | "since">>, side: readonly string[], map?: Record<string, MapRegion> | null): boolean {
  // The side's aims are its members' goals; a member without one fights for theirs (goalAt).
  const named = new Map<string, number>();
  let any = false;
  for (const tag of side) {
    const g = war.goal?.[tag];
    if (!g) continue;
    any = true;
    for (const [id, share] of Object.entries(g)) named.set(id, Math.max(named.get(id) ?? 0, share));
  }
  if (!any) return false;
  if (!named.size) {
    const other = war.attackers?.includes(side[0]) ? war.defenders : war.attackers;
    if (!other?.length) return false;
    let past = false;
    for (const r of Object.values(state.regions)) {
      const enemyOn = other.includes(r.controller) || (r.contested !== undefined && other.includes(r.contested));
      if (side.includes(r.owner) && enemyOn) return false;
      if (other.includes(r.owner) && (side.includes(r.controller) || (r.contested !== undefined && side.includes(r.contested)))) past = true;
    }
    return past || Boolean(state.date && war.since && daysBetween(war.since, state.date) >= DEFENDED_MONTHS * 30.44);
  }
  const parts = map ? Object.keys(map).flatMap((id): [string, number][] => (map[id].was !== undefined && !named.has(id) && named.has(map[id].was!) ? [[id, named.get(map[id].was!)!]] : [])) : [];
  for (const [id, share] of [...named, ...parts]) {
    const r = state.regions[id];
    if (!r || share <= 0) continue;
    const ours = side.includes(r.controller);
    const theirs = r.contested !== undefined && !side.includes(r.contested);
    const held = ours ? (theirs ? 100 - (r.held ?? DEFAULT_HELD) : 100) : r.contested !== undefined && side.includes(r.contested) ? (r.held ?? DEFAULT_HELD) : 0;
    if (held < share) return false;
  }
  return true;
}
