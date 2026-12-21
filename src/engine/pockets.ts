import { yearOf } from "./calendar";
import { AIR_KM, countOf, levelOf } from "./forces";
import { peopleIn } from "./population";
import { distanceKm } from "./provinces";
import type { GameState, MapRegion, WarPocket } from "./types";

/**
 * Pockets: the land a side holds that the front has cut off from the main body of its land – Kiev's in September 1941,
 * the Sixth Army's at Stalingrad from November 1942. A piece of a side's land is a pocket only where its enemies hold all
 * the land around it and no fleet of its own keeps its coast open: a piece next to a neutral, or on a sea the side
 * commands (Tobruk in 1941), is not cut off, nor an island with no land of anyone's next to it. The main body is the
 * piece where most of the side's people live.
 *
 * How long a pocket holds is a result, not a constant (PM, 5 December 2026): its stores – the army's own and the food of
 * the towns inside – burn at its need less what its side's transports fly in. Once they are gone it fights at what the
 * air brings (engine/fronts.ts supply), and the front that takes its ground takes its men (engine/warLosses.ts).
 */

/**
 * Kilograms a soldier cut off needs a day – food, fuel, ammunition. Demyansk 1942: 270 t a day for about 100,000 men
 * (oldid 1370615479); Stalingrad 1942: 750 t for about 330,000 (oldid 1388520882); Khe Sanh 1968: about 19,000 t flown in
 * over the 78 days of the siege for about 6,000 Marines – 14,356 t by the USAF, 4,661 t by the 1st Marine Aircraft Wing
 * (oldid 1386435188). Between them it grows by the same factor each year, as the guns' and the vehicles' appetite did;
 * before 1942 and after 1968 the nearest figure: no source either side.
 */
const NEED_KG: [[number, number], [number, number]] = [
  [1942, 2.5],
  [1968, 40],
];
const needKg = (year: number) => {
  const [[y0, v0], [y1, v1]] = NEED_KG;
  return v0 * (v1 / v0) ** Math.min(1, Math.max(0, (year - y0) / (y1 - y0)));
};

/**
 * Days of its own stocks a cut-off army holds. Fitted, not sourced as such: the Sixth Army, its ring closed on 23 November
 * 1942 with 105 of the 750 t a day it needed flown in, was starving by Winter Storm on 12 December (oldid 1388520882) –
 * its stocks and what little food was left in the ruins lasted under 19 days with some 88% of its need unmet (the need
 * as pocketNeed reads it): some 15 days of its own.
 */
const ARMY_DAYS = 15;

/** Days a town's food lasts its people under siege (engine/civilians.ts STORES, three months), shared with the soldiers. */
const TOWN_DAYS = 3 * 30.44;

/** Kilocalories a day: a soldier's field ration and a whole people's need a head (engine/mobilisation.ts). */
const RATION_KCAL = 3300;
const HEAD_KCAL = 2100;

/**
 * Tonnes a transport flies into a pocket a day with the sky its own. Fitted between Germany's two airlifts of 1942, with
 * the transports the game gives Germany then (about 1,700 in January and 1,900 in July, seed stats-1939-0) and its share
 * of the sky against the Soviet Union's: Demyansk took its 270 t a day from part of the fleet over a quiet sky (oldid
 * 1370615479), Stalingrad 105 t from all of it (oldid 1388520882). At this figure the first gets some 60% of its need,
 * the second some 24%: each within a factor of two. Demyansk's sorties carried 1.68 t each (24,303 t in 14,455): a sortie
 * a transport every week or so.
 */
const LIFT_T = 0.23;

/** A side's fleet against its enemies': ships weighed by their technology (as engine/civilians.ts weighs them for a siege). */
export function commandsSea(state: Pick<GameState, "countries" | "date">, side: readonly string[], enemy: readonly string[]): boolean {
  const fleet = (tag: string) => {
    const s = state.countries[tag]?.arsenal?.stock?.ships;
    return s ? s.n * 2 ** (levelOf(s, "ships", yearOf(state.date), 2) - 2) : 0;
  };
  return side.reduce((s, t) => s + fleet(t), 0) > enemy.reduce((s, t) => s + fleet(t), 0);
}

/** A side's share of the sky against its enemies, 0–1: aircraft weighed by their technology, as commandsSea weighs ships. */
export function skyShare(state: Pick<GameState, "countries" | "date">, side: readonly string[], enemy: readonly string[]): number {
  const year = yearOf(state.date);
  const air = (tags: readonly string[]) =>
    tags.reduce((sum, tag) => {
      const s = state.countries[tag]?.arsenal?.stock?.aircraft;
      return sum + (s ? s.n * 2 ** (levelOf(s, "aircraft", year, 2) - 2) : 0);
    }, 0);
  const mine = air(side);
  const theirs = air(enemy);
  return mine + theirs > 0 ? mine / (mine + theirs) : 0;
}

/** A side's pockets in a war, each a list of provinces: its land cut off from its main body, ringed by its enemies, its coast closed. */
export function pocketPieces(
  state: Pick<GameState, "regions" | "countries" | "date">,
  map: Record<string, MapRegion>,
  neighbors: Record<string, string[]>,
  side: readonly string[],
  enemy: readonly string[],
): string[][] {
  const ours = (id: string) => side.includes(state.regions[id]?.controller ?? "");
  const held = Object.keys(state.regions).filter((id) => map[id] && ours(id));
  const part = new Map<string, number>();
  const pieces: string[][] = [];
  for (const id of held) {
    if (part.has(id)) continue;
    const piece = [id];
    part.set(id, pieces.length);
    for (let i = 0; i < piece.length; i++)
      for (const n of neighbors[piece[i]] ?? [])
        if (!part.has(n) && map[n] && ours(n)) {
          part.set(n, pieces.length);
          piece.push(n);
        }
    pieces.push(piece);
  }
  if (pieces.length < 2) return [];
  const people = pieces.map((p) => p.reduce((s, id) => s + peopleIn(state.regions[id], map[id]), 0));
  const main = people.indexOf(Math.max(...people));
  const open = commandsSea(state, side, enemy);
  return pieces.filter((piece, i) => {
    if (i === main) return false;
    // The land around it: none is an island, cut off by the sea and not by a front.
    const around = new Set(piece.flatMap((id) => (neighbors[id] ?? []).filter((n) => map[n] && state.regions[n] && part.get(n) !== i)));
    const ringed = around.size > 0 && [...around].every((n) => enemy.includes(state.regions[n].controller));
    return ringed && !(open && piece.some((id) => map[id].coastal));
  });
}

/** The provinces of a side's pockets in a war. */
export function pocketsOf(
  state: Pick<GameState, "regions" | "countries" | "date">,
  map: Record<string, MapRegion>,
  neighbors: Record<string, string[]>,
  side: readonly string[],
  enemy: readonly string[],
): Set<string> {
  return new Set(pocketPieces(state, map, neighbors, side, enemy).flat());
}

/** Tonnes a day a pocket of `men` thousand soldiers needs in `year`. */
export const pocketNeed = (men: number, year: number) => men * needKg(year);

/** The days a pocket's stores last when it is cut off: the army's own, and the towns' food inside shared with its people. */
export const pocketStores = (men: number, people: number) => ARMY_DAYS + (TOWN_DAYS * people) / Math.max(1e-9, people + men);

/**
 * Kilograms of food a soldier eats a day: the German field ration at most 1,698 g (TM-E 30-451, Handbook on German
 * Military Forces, March 1945, ch. VI sec. IV, lonesentry.com/manuals/tme30/ch6sec4.html); a German soldier's of 1914,
 * 1,465 g, was much the same (strategypage.com/cic/docs/cic58b.asp, daily ration requirements of an army corps).
 */
const RATION_KG = 1.698;

/**
 * The share of a cut-off soldier's need (NEED_KG, by year) that is food: the ration against all he needs, fuel,
 * ammunition and parts the rest – some two-thirds at Demyansk and Stalingrad in 1942, a twenty-fourth at Khe Sanh in 1968,
 * as the guns' and the vehicles' appetite grew.
 */
export const foodShare = (year: number) => Math.min(1, RATION_KG / needKg(year));

/**
 * Of its need, the share a pocket's own land feeds: the harvest that fed its people, shared with its soldiers at a field
 * ration's kilocalories against a head's – food only (foodShare): no harvest fuels a tank or fills a shell. Italian East
 * Africa, cut off from supplies from the first day of Italy's war, held out from 10 June 1940 to 27 November 1941 while
 * its fuel and spare parts ran out, Amba Alagi falling in May 1941 and Gondar in November (oldid 1388893653); the Sixth
 * Army, in the ruins of a city, starved in three weeks.
 */
export const landFeeds = (men: number, people: number, year: number) => (foodShare(year) * people * HEAD_KCAL) / Math.max(1e-9, people * HEAD_KCAL + men * RATION_KCAL);

/**
 * How well a pocket fights, 0–1: its fuel and ammunition go with its stores – the land's harvest feeds its men but fires
 * no gun – down to what the air brings once they are gone. Italian East Africa, cut off from June 1940, beat the British
 * at Keren until March 1941 and was down to its mountain holds by May, its fuel and spare parts spent (oldid 1388893653);
 * the Sixth Army fought at Stalingrad while its stores lasted and starved within weeks.
 */
export function pocketStrength(p: Pick<WarPocket, "stores" | "fed" | "air" | "full">): number {
  const air = p.air ?? p.fed;
  if (p.stores <= 0) return air;
  return p.full ? air + (1 - air) * Math.min(1, p.stores / p.full) : 1;
}

/** Tonnes a day a side's transports fly into its pockets `km` from its main body, by its share of the sky. */
export function airLift(state: Pick<GameState, "countries" | "date">, side: readonly string[], enemy: readonly string[], km: number): number {
  const year = yearOf(state.date);
  const transports = side.reduce((s, tag) => s + countOf(state.countries[tag]?.arsenal?.stock, "transport", year), 0);
  return (transports * LIFT_T * skyShare(state, side, enemy)) / (1 + km / AIR_KM);
}

/** A pocket after the moves, with the thousands of its side's soldiers in it (engine/warLosses.ts warExchange). */
export interface PocketMen {
  side: "attackers" | "defenders";
  at: string[];
  men: number;
}

/**
 * The pockets' clock for a period of `days`: each pocket of each war after the moves, its stores carried from the pocket
 * it grew out of or, new, full; its lift the side's, shared among its pockets by their men and cut by the way from its
 * main body; burnt by the need the lift leaves unmet. A pocket closed this period starts burning the next. Mutates
 * `next.wars`.
 */
export function clockPockets(next: GameState, map: Record<string, MapRegion>, found: Map<string, PocketMen[]>, days: number): void {
  const year = yearOf(next.date);
  for (const war of next.wars) {
    const list = found.get(war.id) ?? [];
    if (!list.length) {
      delete war.pockets;
      continue;
    }
    const had = war.pockets ?? [];
    const out: WarPocket[] = [];
    for (const side of ["attackers", "defenders"] as const) {
      const mine = list.filter((p) => p.side === side);
      if (!mine.length) continue;
      const tags = war[side];
      const enemy = side === "attackers" ? war.defenders : war.attackers;
      const men = mine.reduce((s, p) => s + p.men, 0);
      // The way from the main body: the nearest of the side's provinces outside its pockets to each pocket.
      const cut = new Set(mine.flatMap((p) => p.at));
      const home = Object.entries(next.regions).filter(([id, r]) => map[id]?.at && tags.includes(r.controller) && !cut.has(id)).map(([id]) => map[id].at!);
      for (const p of mine) {
        const centre = p.at.map((id) => map[id]?.at).find(Boolean);
        const km = centre && home.length ? Math.min(...home.map((h) => distanceKm(centre, h))) : AIR_KM;
        const need = pocketNeed(p.men, year);
        const lift = men > 0 ? (airLift(next, tags, enemy, km) * p.men) / men : 0;
        const people = p.at.reduce((s, id) => s + peopleIn(next.regions[id], map[id]), 0);
        // What the air brings, or what the land feeds, whichever is more.
        const was = had.find((o) => o.side === side && o.at.some((id) => p.at.includes(id)));
        // A pocket with no men counted in it this period keeps what it had: its stores spent are not refilled by its emptiness.
        const air = need > 0 ? Math.min(1, lift / need) : (was?.air ?? was?.fed ?? 1);
        const fed = need > 0 ? Math.min(1, Math.max(air, landFeeds(p.men, people, year))) : (was?.fed ?? 1);
        const full = was ? (was.full ?? was.stores) : pocketStores(p.men, people);
        const stores = was ? Math.max(0, was.stores - days * (1 - fed)) : full;
        out.push({ side, at: p.at, since: was?.since ?? next.date, stores: Math.round(stores * 10) / 10, fed: Math.round(fed * 1000) / 1000, air: Math.round(air * 1000) / 1000, full: Math.round(full * 10) / 10 });
      }
    }
    if (out.length) war.pockets = out;
    else delete war.pockets;
  }
}
