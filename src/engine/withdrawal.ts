import { addYears } from "./abroad";
import { governs } from "./governs";
import { cededIn, leavingIn, unreadLand } from "./leaveOrders";
import { en } from "./text";
import { inWar, leaveWar, otherSide, sidesLine } from "./warEnd";
import { callsIt, CAPITAL, fullName, LAND, likeName, partOfName, saysName, TITLE, wordOfName } from "./warOrders";
import { liveEnemies, orderFor, ownSide, sidesNamed, warsOf } from "./warSides";
import type { AppliedChange, GameState, MapRegion, RegionState, War } from "./types";
import { compassOf, modernLand, placesNamed, soundsLike } from "./whereabouts";

/**
 * A government's order to take its troops out of another country's land it
 * holds, and one to hand land over to an enemy. The engine reads them itself
 * and moves the land at the period's end: it is the government's own to
 * decide, and nothing else returned the provinces. From a long game of 1991:
 * a truce with Kazakhstan on the third turn, an order to withdraw on the
 * fourteenth, and on the fifteenth "a thousand dead under occupation" in
 * Kazakhstan – the provinces were still held.
 *
 * What an order says is read clause by clause (engine/leaveOrders.ts); here
 * its land is found on the map. Only for a player who governs. One that sets
 * a condition is not carried out, and the game master is told so.
 *
 * Each such order is the player's to confirm (engine/warWord.ts; PM, 22
 * December 2026): no province is handed over without its yes, whether the war
 * goes on after it or not. Without one the order is carried out in no part:
 * the land stays held, and the war goes on.
 *
 * An army that leaves all it held of its enemies in a war has stopped
 * fighting it, or the front would march back in the next month by itself.
 * Where nothing is then left to fight over on the ground – neither side
 * holds or fights in the other's land – the war falls silent for a year (a
 * ceasefire): the other side has what it fought for. Where the player's
 * allies still fight it, the war is theirs and goes on: the player leaves
 * it, as it does by leaving the ally's land it fought for (Kabul's, 1989).
 * Where the enemy still holds the player's own land, nothing is
 * settled: the war goes on, and peace is to be made as any other. Leaving
 * one province of several is a move in a war that goes on.
 */

/** How long the guns stay silent after an army has left all it held, years. */
const SILENCE_YEARS = 1;

type Regions = Record<string, MapRegion> | null | undefined;

/** A withdrawal the engine reads in the orders: the order's number, whose land it is, and the provinces given back. */
export interface Withdrawal {
  order: number;
  from: string;
  regions: string[];
  /** The order leaves all the player held of that country: what the period's fighting adds is given back too. */
  whole: boolean;
}

/** Land of its own the player's order hands to an enemy. */
export interface Cession {
  order: number;
  to: string;
  regions: string[];
}

/** What the orders say of leaving land. */
interface LandOrders {
  cast: Withdrawal[];
  ceded: Cession[];
  /** The orders that speak of it and cannot be carried out by their words, and the land they name. */
  open: { order: number; land: string[] }[];
  /**
   * The land an order gives back by the peace it asks for, which is that peace's to return, and the land it speaks of leaving in
   * words that are not followed: told to the player where no act of the order returns it (engine/warWord.ts undoneOrders).
   */
  spoken: { order: number; land: string[] }[];
  /** The land an order hands to the government it sets up: it passes with the founding, and back to the enemy by no line of the answer. */
  founding: ReadonlySet<string>;
}

/** The countries whose land the player holds. */
const ownersHeld = (state: GameState) => [...new Set(Object.values(state.regions).flatMap((r) => (r.controller === state.player && r.owner !== state.player ? [r.owner] : [])))].sort();
const heldOf = (state: Pick<GameState, "regions">, player: string, of: string) => Object.keys(state.regions).filter((id) => state.regions[id].controller === player && state.regions[id].owner === of);

/** What an army is taken out of that is no land, whatever its capital letter: "from NATO command", "from the exercises". */
const NO_LAND = /^(?:nato$|нато$|un$|оон$|eu$|ес$|єс$|csto$|одкб$|league|лиг[аиу]|ліг[аиу]|alliance|альянс|pact$|пакт|command|командован|exercise|man(?:o?eu|eu)v|учени|навчан|ман[её]вр|mission|мисси|місі|training|duty|service)/;
/** Whether a phrase may name a land: by a capital letter, or by a word for one. «Из окружения» is no place, and no order to give land back. */
const placeLike = (phrase: string) => !phrase.split(/\s+/).some((w) => NO_LAND.test(w.toLowerCase())) && phrase.split(/\s+/).some((w) => /^\p{Lu}/u.test(w) || LAND.test(w.toLowerCase()) || /^(?:occup|оккуп|окуп|занят|захва|зайня|загарб)/.test(w.toLowerCase()));

/** A part of a country, by no name: "the coast of France". */
const A_PART = /^(?:coast|shore|outskirt|suburb|half$|parts?$|побереж|берег|окраин|част[ьи]$|половин|узбереж|околиц|частин)/;
/** What is held of a country, and no part of that: "the occupied part of Ukraine", "the parts of Ukraine we hold". */
const HELD_PART = /^(?:occup|conquer|captur|seized$|taken$|held$|оккуп|захва|занят|завоев|окуп|загарб|зайня|захоп|завой)/;
const PIECES = /^(?:parts?$|half$|част|половин)/;
/** One region of it, by its adjective in small letters: «из херсонской области украины». */
const OF_REGION = /(?:ск|цк|зьк|ськ)(?:ой|ого|ому|ом|ій|ої)$/;
const REGION = /^(?:област|кра[йяюе]|район|губерн|округ|воевод|воєвод)/;

/**
 * The countries a phrase names, of those that own land: by a name ("Poland") or by their people's, of land ("Soviet territory").
 * `whole`: it means all of them, with no word beside it that makes it a place in one: a capital, another name ("Russian Poland"),
 * a point of the compass ("Eastern Poland"), a part. `beside`: those other words.
 */
function countriesNamed(state: GameState, phrase: string, tags: readonly string[]): { said: string[]; whole: boolean; byName: boolean; beside: string[]; part: boolean } {
  const words = phrase.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
  const low = (w: string) => w.toLowerCase().replaceAll("ё", "е");
  const its = (t: string) => words.filter((w) => fullName(phrase, t).includes(low(w)) || (!CAPITAL.test(low(w)) && partOfName(state, w, t)));
  const called = tags.filter((t) => callsIt(state, phrase, t) && its(t).length > 0);
  // "South Sudan" is not Sudan too, nor Nigeria Niger, nor Russia the Soviet Union where both are in play.
  const said = called.filter((t) => !called.some((x) => x !== t && its(t).every((w) => its(x).includes(w)) && (its(x).length > its(t).length || its(t).every((w) => likeName(state, w, x) > likeName(state, w, t)))));
  const byName = said.every((t) => saysName(state, phrase, t) || fullName(phrase, t).length > 0);
  const beside = words.filter((w) => !said.some((t) => its(t).includes(w)) && !TITLE.test(low(w)));
  const held = (j: number) => PIECES.test(low(beside[j])) && (beside.slice(0, j).some((w) => HELD_PART.test(low(w))) || (beside.some((w) => /^(?:we|мы|ми)$/.test(low(w))) && !beside.some((w) => LAND.test(low(w)))));
  const part = beside.some((w, j) => (A_PART.test(low(w)) && !held(j)) || (OF_REGION.test(w) && REGION.test(low(beside[j + 1] ?? ""))));
  return { said, byName, beside, part, whole: said.length > 0 && !part && beside.every((w) => LAND.test(low(w)) || (byName && !/^\p{Lu}/u.test(w) && !compassOf(low(w)))) };
}

/**
 * The provinces a phrase names. A country's name is all that country owns, as the game has it (PM, 22 December 2026): the map
 * finds names by today's borders, and by likeness – «из Польши» was half of the Poland of 1939, and Saint-Pol in France besides.
 * Those count where the name is no country of the game – "Russia" of 1941 is a part of the Soviet Union –, and then only in the
 * country the phrase speaks of, where it does: "the Kharkiv region of Ukraine" is Kharkiv's.
 */
export function regionsNamed(state: GameState, phrase: string, map: Regions): string[] {
  const landed = [...new Set(Object.values(state.regions).map((r) => r.owner))].filter((t) => t !== state.player && state.countries[t]).sort();
  const { said, whole, byName, beside, part } = countriesNamed(state, phrase, landed);
  const ofIts = (ids: readonly string[]) => ids.filter((id) => state.regions[id] && said.includes(state.regions[id].owner));
  const placed = (text: string) => {
    const ids = placesNamed(text, state, map, null);
    const others = map ? soundsLike(text, ids, map) : new Set<string>();
    return ids.filter((id) => !others.has(id));
  };
  if (whole) {
    // The name of a nation of today for the country it was in; where the player holds nothing of it, that country is meant.
    const modern = byName || !map ? [] : ofIts(modernLand(phrase, map, said));
    return modern.some((id) => state.regions[id].controller === state.player) ? modern : ofIts(Object.keys(state.regions));
  }
  const place = beside.some((w) => /^\p{Lu}/u.test(w) && !compassOf(w.toLowerCase()));
  if (said.length && (place || (part && !beside.some((w) => compassOf(w.toLowerCase()))))) {
    // By its name alone: "the coast of France" is no land the map knows – and not the Ivory Coast –, so it is told of, and stays.
    const name = beside.filter((w) => !A_PART.test(w.toLowerCase()) && !LAND.test(w.toLowerCase())).join(" ");
    const inside = name ? ofIts(placed(name)) : [];
    if (inside.length || !place) return inside;
  }
  const found = placed(phrase);
  const theirs = found.filter((id) => callsIt(state, phrase, state.regions[id].owner));
  return theirs.length ? theirs : found;
}

export function landOrders(state: GameState, orders: readonly string[], map: Regions): LandOrders {
  const founding = new Set<string>();
  const out: LandOrders = { cast: [], ceded: [], open: [], spoken: [], founding };
  if (!map || !orders.length || !governs(state) || (state.defeat && !state.defeat.continued)) return out;
  const player = state.player;
  const owners = ownersHeld(state);
  const wars = warsOf(state);
  const enemies = new Set(wars.flatMap((w) => liveEnemies(state, w)));
  const allies = new Set(wars.flatMap((w) => ownSide(w, player)).filter((t) => t !== player && !enemies.has(t)));
  // A war whose enemies are no government in play is still left by leaving the ally's land: the USSR's in Afghanistan, 1979.
  if (!owners.length && !enemies.size && !allies.size) return out;
  const { enemies: foes, foe, own } = sidesNamed(state, owners, map);
  const known = new Set([player, ...foes, ...owners]);
  const others = Object.keys(state.countries).filter((t) => !known.has(t) && !state.countries[t].dormant);
  const another = (text: string) => text !== "" && others.some((t) => callsIt(state, text, t));
  const places = (phrases: readonly string[]) => [...new Set(phrases.flatMap((p) => regionsNamed(state, p, map)))];
  /** Some provinces with the pieces a finer map cuts out of them: who leaves Crimea leaves Kerch, and who keeps it keeps Kerch. */
  const pieces = (ids: readonly string[]) => {
    const named = new Set(ids);
    return ids.length ? [...ids, ...Object.keys(map).filter((id) => !named.has(id) && state.regions[id] && named.has(map[id].was ?? ""))] : [];
  };
  /**
   * Whether phrases mean a country and not a place in it: by its name, or by most of its provinces. An army leaves an ally's
   * war by leaving the ally; "Withdraw our troops from Seoul to Pusan" is a move beside it.
   */
  const country = (t: string, phrases: readonly string[], land: readonly string[]) =>
    phrases.some((p) => {
      const names = p.split(/\s+/).filter((w) => /^\p{Lu}/u.test(w));
      return saysName(state, p, t) || (names.length > 0 && names.every((w) => wordOfName(state.countries[t]?.name, w)));
    }) || land.filter((id) => state.regions[id].owner === t).length * 2 > Object.values(state.regions).filter((r) => r.owner === t).length;

  orders.forEach((order, i) => {
    const n = i + 1;
    const text = orderFor(state, order, [...foes, ...owners]);
    const byOwner = new Map<string, Set<string>>();
    const add = (id: string) => {
      const { owner } = state.regions[id];
      (byOwner.get(owner) ?? byOwner.set(owner, new Set()).get(owner)!).add(id);
    };
    const held = (id: string) => state.regions[id].controller === player && state.regions[id].owner !== player;
    /** Whose land the order names, held or not: an enemy the player holds nothing of, an ally it fights beside. */
    const named = new Set<string>();
    const open = new Set<string>();
    let unclear = false;

    for (const l of leavingIn(text, foe, own, another)) {
      const from = places(l.from);
      // "From Kupiansk, but keep Kharkiv": the piece named by itself is no part of what is kept.
      const kept = new Set(pieces(places(l.but)).filter((id) => !from.includes(id) || map[id].was === undefined || from.includes(map[id].was!)));
      const its = l.its?.length ? l.its : l.its && (l.held || owners.length === 1) ? owners : [];
      const land = [...pieces(from), ...its.flatMap((t) => heldOf(state, player, t))].filter((id) => !kept.has(id));
      const leaves = land.filter(held);
      // An enemy the player holds nothing of there is left by its own name, as an ally is: "from Pomerania to the Vistula" leaves no war.
      const of = [...new Set(land.map((id) => state.regions[id].owner))].filter((t) => (enemies.has(t) && leaves.some((id) => state.regions[id].owner === t)) || ((enemies.has(t) || allies.has(t)) && country(t, l.from, land)));
      // Its words are plain and the land is not, or they hang on something: told to the player, where it is an army that leaves a land.
      const lost = !land.length && owners.length > 0 && (Boolean(l.its) || (l.troops && (!l.from.length || l.from.some(placeLike))));
      // "The 40th Army" is all there is in an ally's land, and a part of what holds an enemy's.
      if (l.one && (leaves.length || !of.some((t) => allies.has(t)))) continue;
      // A country named whose land is not found by these words, "from the French coast": it stays, whatever else is left beside it.
      for (const p of l.from) {
        const at = places([p]);
        const unfound = foe.who(p).filter((t) => !at.some((id) => state.regions[id].owner === t) && (!at.length || heldOf(state, player, t).length > 0));
        if (unfound.length) unclear = true;
        for (const id of unfound.flatMap((t) => heldOf(state, player, t))) open.add(id);
      }
      if (lost || (l.open && (leaves.length > 0 || (l.troops && of.length > 0)))) {
        unclear = true;
        for (const id of leaves) open.add(id);
        continue;
      }
      if (l.open) continue;
      for (const id of leaves) add(id);
      // "Leave Afghanistan" is of the whole country, whoever is told to go.
      for (const t of l.troops || leaves.length ? [...of, ...its] : of.filter((x) => country(x, l.from, land))) named.add(t);
    }

    const ceded = new Map<string, Set<string>>();
    const spoken = new Set<string>();
    for (const c of cededIn(text, foe, own, another)) {
      if (c.founding) {
        for (const id of (c.to.length ? c.to : owners).flatMap((t) => heldOf(state, player, t))) founding.add(id);
        continue;
      }
      const said = c.all ? [] : places([c.what]);
      const land = pieces(said);
      const mine = said.filter((id) => state.regions[id].owner === player && (c.to.length > 0 || !c.regain));
      // To have back what another holds of the player's, and not to give: «Вернуть Карелию».
      if (c.regain && !c.to.length && (c.all ? Object.values(state.regions).some((r) => r.owner === player && r.controller !== player) : land.some((id) => state.regions[id].owner === player))) continue;
      // Nobody is named: whose the land is, the map says.
      const whose = c.to.length ? c.to : owners;
      const back = c.all ? whose.flatMap((t) => heldOf(state, player, t)) : land.filter((id) => held(id) && whose.includes(state.regions[id].owner));
      // Held of another than the one it is given to.
      const astray = back.length || mine.length ? [] : land.filter(held);
      const [to, ...more] = c.to.filter((t) => enemies.has(t));
      if (c.byPeace) {
        for (const id of back) spoken.add(id);
        continue;
      }
      // Its own land to nobody by name, or to two at once: who gets it is not said. Nor is it plain that land is given back which the
      // player holds only a part of: «Вернуть Донбасс».
      const unsaid = mine.length > 0 && enemies.size > 0 && (c.to.length ? more.length > 0 : true);
      const partly = c.regain && !c.to.length && back.length > 0 && !c.all && land.some((id) => !held(id));
      if (astray.length || unsaid || partly || (c.open && (back.length || (to && mine.length)))) {
        unclear = true;
        for (const id of [...back, ...mine, ...astray]) open.add(id);
        continue;
      }
      if (c.open) continue;
      // Its own land given back to an enemy is left, as by a withdrawal – or by the peace the same order asks of that enemy: "Make
      // peace with Egypt and return the Sinai" is one act, and a peace refused gives nothing back.
      for (const id of back) {
        if (c.peace && (!c.peace.length || c.peace.includes(state.regions[id].owner))) spoken.add(id);
        else add(id);
      }
      if (to) for (const id of mine) (ceded.get(to) ?? ceded.set(to, new Set()).get(to)!).add(id);
    }

    // The rest of what is said of leaving land, in no words that are followed.
    for (const id of pieces(places(unreadLand(text, foe)))) if (held(id) && !byOwner.get(state.regions[id].owner)?.has(id)) spoken.add(id);
    if (spoken.size) out.spoken.push({ order: n, land: [...spoken].sort() });

    for (const [from, ids] of [...byOwner].sort((a, b) => a[0].localeCompare(b[0]))) out.cast.push({ order: n, from, regions: [...ids].sort(), whole: ids.size >= heldOf(state, player, from).length });
    // An enemy the player holds nothing of – a war at sea and in the air, or fights in its provinces without a town held:
    // its troops leave all the same, and the war falls silent as after any whole withdrawal. From a long game of 1939:
    // "all troops withdrawn from Norway", and the war stayed open for thirteen months with nothing on the ground. And the
    // ally whose war it is: the Soviet troops of 1979 hold no province of Afghanistan, and leave its war by leaving it.
    for (const from of [...named].sort()) if (!byOwner.has(from) && !heldOf(state, player, from).length) out.cast.push({ order: n, from, regions: [], whole: true });
    for (const [to, ids] of [...ceded].sort((a, b) => a[0].localeCompare(b[0]))) out.ceded.push({ order: n, to, regions: [...ids].sort() });
    if (unclear) out.open.push({ order: n, land: [...open].sort() });
  });
  return out;
}

/** The withdrawals the government's orders give in so many words: the land they name that the player holds and another owns. */
export const castWithdrawals = (state: GameState, orders: readonly string[], map: Regions): Withdrawal[] => landOrders(state, orders, map).cast;

/** Withdrawals carried out together: each leaves the whole of a country's land where all of them do. */
export const together = (state: GameState, given: readonly Withdrawal[]): Withdrawal[] =>
  given.map((w) => ({ ...w, whole: new Set(given.filter((x) => x.from === w.from).flatMap((x) => x.regions)).size >= heldOf(state, state.player, w.from).length }));

/** What leaving an enemy's land makes of a war: the player is out of it and its allies fight on, or the guns fall silent. */
export type LeavingEnds = "leave" | "silence";

/** Whether a withdrawal is from the land of a war's enemies, or of the allies the player fights it beside. */
export const ofWar = (war: War, player: string, w: Withdrawal) => otherSide(war, player).includes(w.from) || ownSide(war, player).some((t) => t !== player && t === w.from);

/**
 * What becomes of a war of the player's once its army has left the land `given` back: null where the war goes on – it still
 * holds or fights in other land of that war's enemies, or an enemy stands on its own soil. Asked of the state as the orders
 * are given, for the question the player is put, and at the period's end, for what the engine does by the answer.
 */
export function leavingEnds(state: Pick<GameState, "regions">, war: War, player: string, given: readonly Withdrawal[] = []): LeavingEnds | null {
  const mine = ownSide(war, player);
  const theirs = otherSide(war, player);
  const gone = (id: string, r: RegionState) => given.some((w) => w.from === r.owner && (w.whole || w.regions.includes(id)));
  const regions = Object.entries(state.regions);
  const at = (r: RegionState, side: readonly string[]) => side.includes(r.controller) || (r.contested !== undefined && side.includes(r.contested));
  if (regions.some(([id, r]) => theirs.includes(r.owner) && at(r, [player]) && !gone(id, r))) return null;
  // The enemy still on the player's own soil: nothing is settled by leaving theirs.
  if (regions.some(([, r]) => r.owner === player && at(r, theirs))) return null;
  // Allies who still hold the enemy's land, or have the enemy on theirs: the war is theirs then, and the player is out of it.
  // So it is where the player leaves the land of the ally it fought for.
  const allies = mine.filter((t) => t !== player);
  if (given.some((w) => allies.includes(w.from))) return "leave";
  return regions.some(([, r]) => (theirs.includes(r.owner) && at(r, allies)) || (allies.includes(r.owner) && at(r, theirs))) ? "leave" : "silence";
}

/** A war that withdrawals end for the player: who fights on each side, and what becomes of it. */
export interface WarLeft {
  war: War;
  sides: string;
  act: LeavingEnds;
}

/** The wars some withdrawals, carried out together, end for the player. None under a truce: the guns are silent already, and the troops only move. */
export function warsLeft(state: GameState, given: readonly Withdrawal[]): WarLeft[] {
  const all = together(state, given);
  return warsOf(state).flatMap((war) => {
    const by = all.filter((w) => ofWar(war, state.player, w));
    if (!by.length || (war.truce && war.truce.until > state.date)) return [];
    const act = leavingEnds(state, war, state.player, by);
    return act ? [{ war, sides: sidesLine(war), act }] : [];
  });
}

/** The withdrawals of a turn once the player has answered for them (engine/warWord.ts agreedWithdrawals). */
export interface WithdrawalsGiven {
  /** Those carried out. */
  cast: Withdrawal[];
  /** The wars they end by the player's yes, as it was shown. */
  ends: WarLeft[];
  /** Those not carried out, by the orders' numbers: the player said no (`asked`), or nothing at all. */
  held: HeldBack[];
}
export interface HeldBack {
  /** The war it is of, if the player fights its land's owner. */
  war?: War;
  orders: number[];
  asked: boolean;
  /** Whose land it is, and the provinces that stay held. */
  from?: string;
  land?: string[];
  /** The order itself. */
  text?: string;
}

/**
 * The land goes back to its owner once the period's borders are settled,
 * where the player still holds it – and with a whole withdrawal what the
 * period's fighting took, and the fights the player's army began there. A
 * war the player has confirmed the end of ends as it was shown, or goes on
 * where that has changed by now, and the report says so; it says so too of
 * an order left undone for want of an answer. An enemy that has left it by
 * the player's own word this turn (`gone`, by the war) is no such change. In
 * place; `to` is the period's end.
 */
export function applyWithdrawals(next: GameState, player: string, given: WithdrawalsGiven, applied: AppliedChange[], to: string, gone?: ReadonlyMap<string, ReadonlySet<string>>): void {
  for (const w of given.cast) {
    const ids = w.whole ? Object.keys(next.regions).filter((id) => next.regions[id].owner === w.from && (next.regions[id].controller === player || next.regions[id].contested === player)) : w.regions;
    for (const id of ids) {
      const r = next.regions[id];
      if (!r || r.owner !== w.from) continue;
      if (r.controller === player) {
        r.controller = r.owner;
        delete r.behind;
        delete r.contested;
        delete r.held;
        delete r.taken;
        applied.push({ kind: "liberate", region: id, from: player, to: r.owner });
      } else if (r.contested === player && w.whole) {
        delete r.contested;
        delete r.held;
        delete r.taken;
        applied.push({ kind: "repel", region: id, by: player, holder: r.controller, settled: true });
      }
    }
  }
  for (const end of given.ends) {
    // The war as it stands now, if the player is still fighting it. A ceasefire taken this turn has silenced the guns already;
    // it takes nobody out of the war, as the player's yes to leaving it does.
    const war = next.wars.find((w) => w.id === end.war.id && inWar(w, player) && (end.act === "leave" || !(w.truce && w.truce.until > to)));
    if (!war) continue;
    const out = gone?.get(war.id);
    const still = (side: readonly string[]) => side.filter((t) => !out?.has(t));
    const sides = out?.size ? sidesLine({ attackers: still(end.war.attackers), defenders: still(end.war.defenders) }) : end.sides;
    const joined = sidesLine(war) !== sides;
    if (joined || leavingEnds(next, war, player, given.cast) !== end.act) {
      applied.push({ kind: "word-void", war: war.id, name: war.name, withdrawal: "left", why: joined ? "sides" : "land" });
    } else if (end.act === "leave") {
      leaveWar(next, war, player, applied);
      applied.push({ kind: "peace", war: war.id, name: war.name, sides: [player] });
    } else {
      war.truce = { until: addYears(to, SILENCE_YEARS) };
      applied.push({ kind: "truce", war: war.id, name: war.name, until: war.truce.until });
    }
  }
  const told = new Set<string>();
  for (const { war: was, asked, text, from } of given.held) {
    if (asked) continue;
    const war = was && next.wars.find((w) => w.id === was.id && inWar(w, player));
    if (war && !told.has(war.id)) applied.push({ kind: "word-void", war: war.id, name: war.name, withdrawal: "unanswered" });
    else if (!was && text) applied.push({ kind: "order-undone", order: text, why: "unanswered", ...(from ? { with: from } : {}) });
    if (war) told.add(war.id);
  }
}

/** For the game master: the withdrawals are decided, and the land is its owner's again when the period ends; or an order for one is none. */
export function describeWithdrawals(state: GameState, given: WithdrawalsGiven): string[] {
  const { cast, ends, held } = given;
  const name = (tag: string) => en(state.countries[tag]?.name) || tag;
  const fights = (tag: string) => state.wars.some((w) => inWar(w, state.player) && otherSide(w, state.player).includes(tag) && !ends.some((e) => e.war.id === w.id));
  return [
    ...(cast.length
      ? [
          "",
          "WITHDRAWALS THIS PERIOD (ordered by the government, decided and carried out by the engine – tell them as facts, never as refused, delayed or partial):",
          ...cast.map((w) => `- [order ${w.order}] ${w.regions.length ? `the player's troops leave the ${w.regions.length} province${w.regions.length === 1 ? "" : "s"} of ${name(w.from)} [${w.from}] they held: the land is ${name(w.from)}'s own again by the period's end, and nobody dies under occupation there after it` : `the player holds no land of ${name(w.from)} [${w.from}]: its forces fighting there stand down`}${fights(w.from) ? "; the war with it goes on" : ""}. Give no "transfers" for it.`),
          ...ends.map((e) => `- ${e.war.id}: the player has left all it held in this war, and has confirmed what that means: ${e.act === "leave" ? "it is out of the war, which its allies fight on" : "the war falls silent for a year, with no peace signed"}. The engine does it: leave the war out of "warsEnded" and "truces".`),
        ]
      : []),
    ...(held.length
      ? [
          "",
          "ORDERS TO WITHDRAW THAT ARE NOT CARRIED OUT (they give land back or take the player out of a war, and only its own yes does that):",
          ...held.map((h) => `- [${h.orders.length > 1 ? "orders" : "order"} ${h.orders.join(", ")}] ${h.war?.id ?? `${name(h.from ?? "")} [${h.from}]`}: ${h.asked ? `the player was asked and does not mean to leave this ${h.war ? "war" : "land"}: judge the order as it is written, but it is no withdrawal` : "the player has not confirmed it: tell that the troops have stayed"}. The land stays held${h.war ? ", the war goes on" : ""}: give none of it back.`),
        ]
      : []),
  ];
}
