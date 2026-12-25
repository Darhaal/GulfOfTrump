import { z } from "zod";
import { loseSoldiers } from "./army";
import { capitalOf, capitalsIn } from "./capitals";
import { ownShares } from "./colonialLand";
import { occupiedShare, occupiedShares } from "./crises";
import { payOffBudget } from "./economy";
import { cutTo, surrenderArms } from "./arsenal";
import { takeCaptives } from "./captivity";
import { addYears, lostShares } from "./abroad";
import { addStep, yearOf } from "./calendar";
import { roll } from "./dice";
import { armisticeClaims, landNamed, takeAcross, type LandMoved } from "./armisticeClaims";
import { atWarNow, endArmisticesOf, endsByAge, endWar, unsigned } from "./foreign";
import { governs } from "./governs";
import { agreedSplit } from "./occupation";
import { peopleIn } from "./population";
import { allied, landHolders, powers, remember, tieOf } from "./relations";
import { CLAIMS, claimCovers } from "./scenarios/claims";
import { intentionsOf } from "./scenarios/intentions";
import { silentTaker } from "./silentTerms";
import { en } from "./text";
import { LINE_MARGIN, onTheLine } from "./warGoal";
import { BROKEN, readState, willToFight, type Reading } from "./warMeans";
import { COLLAPSING } from "./will";
import { decisiveness, disarmBounds, disarmTerms, disarmText, HEAVY_KINDS, type Disarm, type DisarmProposal } from "./treatyTerms";
import type { Alliance, AppliedChange, GameState, MapRegion, PeaceOffer, PeaceTerms, Plan, War, WeaponKind } from "./types";
import { PEACE_TERMS } from "./types";
import { clamp, round1 } from "./num";

/**
 * How wars end. A war ends by terms when a side's will breaks
 * (engine/warMeans.ts seekTerms), by the game master's peace, or here, when
 * a side has nothing left to fight with:
 *
 * - a government that holds no land goes into exile while something keeps
 *   it in the war: allies still fighting for it, a host that shelters it,
 *   soldiers who escaped, resistance at home. Its standing (0–100) rises with
 *   that support and fades without it; at nothing it gives up.
 * - with neither allies nor a host, a government with no land capitulates at
 *   once: it leaves its wars on the winner's terms (what the enemy holds of
 *   its land, the enemy keeps) and dissolves, out of its blocs; the country
 *   can come back as a movement or a provisional government
 *   (engine/provisional.ts).
 * - a war whose side has nobody left is over.
 *
 * An army whose country is overrun is mostly lost with it: when its
 * government goes into exile or gives up, a tenth of its soldiers escape
 * (ESCAPED; its ships and aircraft more), most of the rest are taken
 * prisoner – on the war's record – and the winner takes half of the weapons
 * left behind; a government that is gone keeps no army budget. Land its
 * friends hold – co-belligerents, allies, its host – goes back to it, and
 * the government comes home with it rather than giving up: no friend annexes
 * what it freed.
 *
 * The player's own government is never made to give up: in exile, its orders
 * decide (engine/unrest.ts). When the player's enemy collapses – in exile,
 * its will broken, most of its land lost, or having asked for terms – the
 * player may dictate the peace: annex, set up a government, restore the old
 * one, demilitarise, take reparations; the game master proposes them in
 * `peaceTerms` and the engine applies them.
 *
 * `warOutlook` reads a war for the panel and the game master: each side's
 * state (holding, collapsing, in exile, broken), what would end the war and
 * how close each is. Pure and deterministic.
 */

const YEAR_MS = 365.25 * 86400000;
const yearsBetween = (from: string, to: string) => Math.max(0, (Date.parse(to) - Date.parse(from)) / YEAR_MS);
/** A soldier's pay, $bn per thousand soldiers a year, to three significant digits (three decimals made it 0: Poland in 1940 paid some $0.00004bn). */
const soldierPay = (v: number) => Number(v.toPrecision(3));

/** What each kind of support is worth to a government in exile, out of 100. */
export const EXILE_WEIGHTS = { allies: 40, army: 25, host: 20, resistance: 15 } as const;
/** Soldiers abroad, thousands, that make a whole army in the field. */
const ARMY_FULL = 20;
/** Average resistance at home at which it counts in full. */
const RESIST_FULL = 40;
/** Support at which a government in exile holds its standing; above it the standing grows, below it fades this many points a year for each point short. */
export const EXILE_HOLD = 50;
const EXILE_PACE = 8;
/** Standing below which a government in exile at war with the player asks it for terms. */
const OFFER_STANDING = 30;
/** Will to fight under which a side is collapsing, close to breaking. */
const WEAK_WILL = 30;
/** How long a request for terms stands: a month at least, or one turn of a longer step. */
const OFFER_MONTHS = 1;
/**
 * A government the engine plays that holds CORNERED_SHARE % of its own people or less in a war between states, for
 * CORNERED_MONTHS, gives up the fight (the PM's W4, 23 November): alone, it asks for peace on the winners' terms; with
 * allies fighting for it or a host, it goes into exile on the strip it holds, its army fighting on at its patron's expense
 * (Belgium on the Yser 1914–18, Serbia overrun in 1915 and fighting on from Corfu and Salonika) – Azerbaijan held five per
 * cent of its people for three and a half years on half its GDP in arms.
 */
const CORNERED_SHARE = 10;
/** With its capital in enemy hands it gives up from half its people, when it is alone (France in 1940); with allies it fights on, as China after Nanking. */
const CAPITAL_LOST_SHARE = 50;
const CORNERED_MONTHS = 3;
/** A government in exile on a strip of its land comes home when it holds this share of its people again (%), or its capital. */
const EXILE_RETURN = 20;
/**
 * Trust (−100–100) from which a state at war with no one shelters a government in exile: a friendly neutral, as Britain
 * took in Haile Selassie in 1936 (the PM's exile fix, 23 November).
 */
const HOST_TRUST = 30;
/** Years a government in exile carries on without a refuge before it gives up. */
const EXILE_ALONE_YEARS = 2;

export const inWar = (w: Pick<War, "attackers" | "defenders">, tag: string) => w.attackers.includes(tag) || w.defenders.includes(tag);
const sideOf = (w: Pick<War, "attackers" | "defenders">, tag: string) => (w.attackers.includes(tag) ? w.attackers : w.defenders.includes(tag) ? w.defenders : null);
export const otherSide = (w: Pick<War, "attackers" | "defenders">, tag: string) => (w.attackers.includes(tag) ? w.defenders : w.defenders.includes(tag) ? w.attackers : []);

/** Countries that hold or fight in a province: who controls it, and who contests it. */
export function holdingLand(state: Pick<GameState, "regions">): Set<string> {
  const out = new Set<string>();
  for (const id in state.regions) {
    const r = state.regions[id];
    out.add(r.controller);
    if (r.contested) out.add(r.contested);
  }
  return out;
}

/** Whether a country has held land in play: it still owns some, its people resist, or the record shows land taken from it. */
export function hadLand(state: Pick<GameState, "regions" | "chronicle">, tag: string, applied: AppliedChange[] = []): boolean {
  for (const r of Object.values(state.regions)) if (r.owner === tag || r.resistance?.of === tag) return true;
  const taken = (c: AppliedChange) => (c.kind === "annex" || c.kind === "occupy") && c.from === tag;
  return applied.some(taken) || state.chronicle.some((e) => e.applied.some(taken));
}

/** When a country lost the last of its land, by the record: this turn's changes first, then the chronicle from the latest. */
export function landlessSince(state: Pick<GameState, "chronicle">, tag: string, applied: AppliedChange[], now: string): string {
  const taken = (c: AppliedChange) => (c.kind === "annex" || c.kind === "occupy") && c.from === tag;
  if (applied.some(taken)) return now;
  for (let i = state.chronicle.length - 1; i >= 0; i--) if (state.chronicle[i].applied.some(taken)) return state.chronicle[i].to;
  return now;
}

/** Whether a government has pledged to guard another (a "protect" aim). */
const protects = (state: Pick<GameState, "countries">, guard: string, ward: string) => Boolean(state.countries[guard]?.course?.aims.some((a) => a.kind === "protect" && a.target === ward));

/** What keeps a government without land in the war, each part 0–1, and the total out of 100. */
export interface ExileSupport {
  allies: number;
  army: number;
  host: number;
  resistance: number;
  total: number;
  /**
   * Allies fighting for it: bound to it by a military alliance or a pledge, fighting the war that was begun over it, or
   * fighting those who hold its land in a war of their own (`coBelligerents`).
   */
  allyTags: string[];
  hostTag?: string;
}

type SupportState = Pick<GameState, "countries" | "regions" | "wars" | "alliances"> & Partial<Pick<GameState, "chronicle">>;

/**
 * The states a country's enemies (`enemies`) attacked too, in a war it is not in and not under a truce: defending against
 * the same aggressor, they keep its cause alive and may shelter its government. The Dutch government went to London on
 * 13 May 1940 and the Norwegian on 7 June, to the power already at war with Germany, neither of them allied to Britain
 * before (en.wikipedia.org/wiki/Dutch_government-in-exile, /Norwegian_government-in-exile); before, a Netherlands overrun
 * in its own war with Germany had no one fighting for it and asked Germany for peace on its terms (a 1939 statistics run,
 * August 1940). Those who attacked its enemy themselves are not its cause: Japan at Khalkhin Gol kept no Pole abroad.
 */
function coBelligerents(state: Pick<GameState, "wars">, tag: string, enemies: ReadonlySet<string>): Set<string> {
  const out = new Set<string>();
  for (const w of state.wars) {
    if (w.truce || inWar(w, tag) || !w.attackers.some((e) => enemies.has(e))) continue;
    for (const a of w.defenders) if (a !== tag && !enemies.has(a)) out.add(a);
  }
  return out;
}

/**
 * The government that would shelter a government in exile: one that fights on
 * its side or its enemies (coBelligerents), is its ally or pledged to guard it, or a friendly state at war
 * with no one (HOST_TRUST) – never one at war with it or allied to its
 * enemies, and one that stands free itself: not cornered, and with the map its
 * capital its own and most of its people with it. The one it has keeps it
 * while it may.
 */
export function exileHost(state: SupportState, tag: string, holders = holdingLand(state), power = powers(state), current?: string, map?: Record<string, MapRegion> | null): string | undefined {
  const enemies = new Set(state.wars.flatMap((w) => otherSide(w, tag)));
  const friends = new Set([...state.wars.flatMap((w) => sideOf(w, tag) ?? []), ...coBelligerents(state, tag, enemies)]);
  const neutralFriend = (h: string) => !state.wars.some((w) => !w.truce && inWar(w, h)) && tieOf(state, h, tag).trust >= HOST_TRUST;
  const free = (h: string) => {
    if (state.countries[h]?.cornered) return false;
    if (!map) return true;
    const capital = capitalOf(state, h, map).id;
    return (!capital || state.regions[capital]?.controller === h) && occupiedShare(state, h, map) < CAPITAL_LOST_SHARE;
  };
  const eligible = (h: string) => {
    const c = state.countries[h];
    if (!c || h === tag || c.dormant || c.exile || !holders.has(h) || enemies.has(h)) return false;
    if ([...enemies].some((e) => allied(state, h, e))) return false;
    return (friends.has(h) || allied(state, h, tag) || protects(state, h, tag) || neutralFriend(h)) && free(h);
  };
  if (current && eligible(current)) return current;
  let best: string | undefined;
  let score = -Infinity;
  for (const h of Object.keys(state.countries).sort()) {
    if (!eligible(h)) continue;
    const tie = tieOf(state, h, tag);
    const s = (friends.has(h) ? 30 : 0) + (allied(state, h, tag) ? 30 : 0) + (protects(state, h, tag) ? 20 : 0) + 30 * (power.get(h) ?? 0) + 0.2 * tie.trust + 0.1 * tie.near;
    if (s > score) {
      score = s;
      best = h;
    }
  }
  return best;
}

/**
 * What keeps a government without land fighting: allies at war for it with those who hold its land, a host, its soldiers
 * abroad, resistance at home.
 */
export function exileSupport(state: SupportState, tag: string, holders = holdingLand(state), power = powers(state), map?: Record<string, MapRegion> | null): ExileSupport {
  // Who holds its land, or the land taken from it where its people resist: the enemies its allies must still be fighting.
  const occupiers = new Set<string>();
  for (const r of Object.values(state.regions)) if (r.controller !== tag && (r.owner === tag || r.resistance?.of === tag)) occupiers.add(r.controller);
  // With none on the map, those who annexed its land and keep it, by the record.
  if (!occupiers.size) {
    for (const e of state.chronicle ?? []) for (const c of e.applied) if (c.kind === "annex" && c.from === tag && state.regions[c.region]?.owner === c.to) occupiers.add(c.to);
  }
  const allyTags = new Set<string>();
  for (const w of state.wars) {
    const side = sideOf(w, tag);
    if (!side || w.truce) continue;
    // A war that is not with those who hold its land does not keep its cause alive (with none on record, any of its wars).
    if (occupiers.size && !otherSide(w, tag).some((e) => occupiers.has(e))) continue;
    // The war begun over it: its first member on its side.
    const over = side[0] === tag;
    for (const a of side) {
      if (a === tag || !holders.has(a) || state.countries[a]?.exile || state.countries[a]?.dormant) continue;
      if (over || allied(state, tag, a) || protects(state, a, tag)) allyTags.add(a);
    }
  }
  if (occupiers.size) {
    for (const a of coBelligerents(state, tag, occupiers)) if (holders.has(a) && !state.countries[a]?.exile && !state.countries[a]?.dormant) allyTags.add(a);
  }
  // Allies fighting for it count in full while one is still standing: what matters is that someone fights on.
  const allies = allyTags.size ? 1 : 0;
  const hostTag = exileHost(state, tag, holders, power, state.countries[tag]?.exile?.host, map);
  const host = hostTag ? 1 : 0;
  // Soldiers who escaped fight on only where a host or allies give them somewhere to stand.
  const troops = state.countries[tag]?.economy?.troops ?? 0;
  const army = host || allies ? clamp(troops / ARMY_FULL, 0, 1) : 0;
  let levels = 0;
  let n = 0;
  for (const r of Object.values(state.regions)) {
    if (r.resistance?.of !== tag || r.resistance.level < 1 || r.controller === tag) continue;
    levels += r.resistance.level;
    n += 1;
  }
  const resistance = n ? clamp(levels / n / RESIST_FULL, 0, 1) : 0;
  const total = Math.round(EXILE_WEIGHTS.allies * allies + EXILE_WEIGHTS.army * army + EXILE_WEIGHTS.host * host + EXILE_WEIGHTS.resistance * resistance);
  return { allies: round1(allies), army: round1(army), host, resistance: round1(resistance), total, allyTags: [...allyTags].sort(), ...(hostTag ? { hostTag } : {}) };
}

/** How a government in exile's standing moves a year with its support: it holds at EXILE_HOLD, grows above, fades below. */
export const exileTrend = (total: number) => (total - EXILE_HOLD) * EXILE_PACE;
/** Where a government's standing starts when it loses its last province. */
export const exileStart = (total: number) => clamp(50 + total / 2, 0, 100);
/** Months until a fading government in exile gives up, or undefined while it holds. */
export function monthsLeft(standing: number, total: number): number | undefined {
  const trend = exileTrend(total);
  if (trend >= 0) return undefined;
  return Math.max(0, Math.ceil((standing / -trend) * 12));
}

/** The country that takes most of a government's land: the enemy holding most of it, or of its people's land, else its strongest enemy. */
export function mainOccupier(state: Pick<GameState, "regions" | "countries" | "wars" | "chronicle">, tag: string, enemies: Set<string>): string | undefined {
  const count = new Map<string, number>();
  const add = (t: string) => enemies.has(t) && count.set(t, (count.get(t) ?? 0) + 1);
  for (const r of Object.values(state.regions)) if (r.owner === tag && r.controller !== tag) add(r.controller);
  if (!count.size) for (const r of Object.values(state.regions)) if (r.resistance?.of === tag) add(r.controller);
  if (!count.size) {
    for (const e of state.chronicle) for (const c of e.applied) if (c.kind === "annex" && c.from === tag && state.regions[c.region]?.owner === c.to) add(c.to);
  }
  if (count.size) return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
  const power = powers(state);
  return [...enemies].sort((a, b) => (power.get(b) ?? 0) - (power.get(a) ?? 0) || a.localeCompare(b))[0];
}

/** Of an overrun army, the share of its soldiers that escape abroad with their government; of the rest, the share taken prisoner (the others fell in the last battles or went home). */
export const ESCAPED = 0.1;
const SURRENDERED = 0.7;
/** The share of each kind of weapon that escapes with them: ships sail and aircraft fly to a friendly shore. */
const ESCAPED_ARMS: Partial<Record<WeaponKind, number>> = { ships: 0.6, aircraft: 0.3 };

/**
 * An army whose country is overrun: a tenth of its soldiers escape, most of
 * the rest are taken prisoner – on the beaten country's record in its war
 * with the winner, and held in the winner's camps (engine/captivity.ts) – and the winner takes half of the weapons left behind,
 * the rest destroyed. Mutates `next`.
 */
export function routArmy(next: GameState, tag: string, winner: string | undefined, applied: AppliedChange[]): void {
  const troops = next.countries[tag]?.economy?.troops ?? 0;
  if (troops > 0) {
    const lost = troops * (1 - ESCAPED);
    const war = next.wars.find((w) => inWar(w, tag) && (!winner || otherSide(w, tag).includes(winner))) ?? next.wars.find((w) => inWar(w, tag));
    const prisoners = Math.round(lost * SURRENDERED * 1000) / 1000;
    if (war && prisoners > 0) {
      const had = war.losses?.[tag] ?? { killed: 0, wounded: 0 };
      const last = had.last?.turn === next.turn ? had.last : { turn: next.turn, killed: 0, wounded: 0 };
      const r3 = (n: number) => Math.round(n * 1000) / 1000;
      war.losses = { ...war.losses, [tag]: { ...had, captured: r3((had.captured ?? 0) + prisoners), last: { ...last, captured: r3((last.captured ?? 0) + prisoners) } } };
      // They are held by the winner, or by the enemies there in proportion to their soldiers (engine/captivity.ts).
      takeCaptives(next, war, tag, prisoners, next.date, winner && otherSide(war, tag).includes(winner) ? winner : undefined);
    }
    loseSoldiers(next, tag, lost);
  }
  surrenderArms(next, tag, winner, (kind) => ESCAPED_ARMS[kind] ?? ESCAPED, applied);
}

/** A government's friends: those fighting at its side in any of its wars, its allies, its host and those pledged to guard it – never one at war with it. */
function friendsOf(state: Pick<GameState, "countries" | "wars" | "alliances">, tag: string): Set<string> {
  const out = new Set<string>(state.wars.flatMap((w) => sideOf(w, tag) ?? []));
  for (const c of Object.values(state.countries)) if (allied(state, c.tag, tag) || protects(state, c.tag, tag)) out.add(c.tag);
  const host = state.countries[tag]?.exile?.host;
  if (host) out.add(host);
  for (const w of state.wars) for (const e of otherSide(w, tag)) out.delete(e);
  out.delete(tag);
  return out;
}

/**
 * A government's land its friends hold goes back to it – a liberation – where
 * no one not at war with it still fights in the province. Returns whether any
 * did: the government holds land again. Mutates `next`.
 */
export function homecoming(next: GameState, tag: string, applied: AppliedChange[]): boolean {
  const friends = friendsOf(next, tag);
  if (!friends.size) return false;
  const enemies = new Set(next.wars.flatMap((w) => otherSide(w, tag)));
  let back = false;
  const held = Object.keys(next.regions).filter((id) => next.regions[id].owner === tag && next.regions[id].controller !== tag && friends.has(next.regions[id].controller));
  for (const id of held.sort((a, b) => a.localeCompare(b))) {
    const r = next.regions[id];
    if (r.contested && !enemies.has(r.contested)) continue;
    applied.push({ kind: "liberate", region: id, from: r.controller, to: tag });
    r.controller = tag;
    delete r.behind;
    back = true;
  }
  return back;
}

/** Whether either side of a war holds or fights in the other's land. */
function landAtStake(state: Pick<GameState, "regions">, war: Pick<War, "attackers" | "defenders">): boolean {
  const a = new Set(war.attackers);
  const d = new Set(war.defenders);
  const by = (side: Set<string>, r: GameState["regions"][string]) => side.has(r.controller) || (r.contested !== undefined && side.has(r.contested));
  return Object.values(state.regions).some((r) => (a.has(r.owner) && by(d, r)) || (d.has(r.owner) && by(a, r)));
}

/**
 * A country leaves one war; a side left with nobody ends it. So does the
 * leaving of the country the war was begun over (the first on its side),
 * while the guns are silent and neither side holds anything of the other's:
 * those who joined for it have nothing left to fight for. From a long game
 * of 1939: a lasting peace with Poland, and the German-Polish war stayed on
 * the panel under its truce, Britain and France in it.
 *
 * The side left standing has won: the land it holds across the armistices of
 * those who left before is settled by its titles (engine/armisticeClaims.ts;
 * `map` tells a leaver's own nation), and the rest goes back.
 */
export function leaveWar(next: GameState, war: War, tag: string, applied: AppliedChange[], map?: Record<string, MapRegion> | null): void {
  const live = next.wars.find((w) => w.id === war.id);
  if (!live) return;
  const over = live.attackers[0] === tag || live.defenders[0] === tag;
  // Its weight on its side, for the will of the allies it leaves to fight on (engine/warMeans.ts ALLY_GONE): its soldiers'
  // share of the side's. A year's record is kept.
  const side = live.attackers.includes(tag) ? live.attackers : live.defenders.includes(tag) ? live.defenders : [];
  const troops = (t: string) => next.countries[t]?.economy?.troops ?? 0;
  const all = side.reduce((s, t) => s + troops(t), 0);
  if (side.length > 1 && all > 0) {
    const kept = (live.left ?? []).filter((l) => yearsBetween(l.date, next.date) < 1);
    live.left = [...kept, { tag, side: side === live.attackers ? "attackers" : "defenders", share: Math.round((troops(tag) / all) * 100) / 100, date: next.date }];
  }
  live.attackers = live.attackers.filter((t) => t !== tag);
  live.defenders = live.defenders.filter((t) => t !== tag);
  if (live.offers) {
    live.offers = live.offers.filter((o) => o.by !== tag);
    if (!live.offers.length) delete live.offers;
  }
  const emptied = !live.attackers.length || !live.defenders.length;
  if (emptied) takeAcross(next, armisticeClaims(next, live, (h) => live.attackers.includes(h) || live.defenders.includes(h), map), applied);
  if (emptied || (over && live.truce && !landAtStake(next, live))) endWar(next, live, applied);
}

/** The land a war's winners hold of a beaten country passes to them for good – to a government a winner set up for that country's people, if it has one. */
export function annexHeld(next: GameState, tag: string, winners: Set<string>, applied: AppliedChange[]): void {
  for (const [id, r] of Object.entries(next.regions).sort((a, b) => a[0].localeCompare(b[0]))) {
    if (r.owner !== tag || r.controller === tag || !winners.has(r.controller)) continue;
    // Never the beaten government itself: a client that fought its own patron and lost (Rwanda, set up by DR Congo, at
    // war with it again) is no government the patron sets up for its land.
    const client = clientFor(next, r.controller, tag);
    const to = client && client !== tag ? client : r.controller;
    applied.push({ kind: "annex", region: id, from: tag, to });
    r.owner = to;
    r.controller = to;
    delete r.behind;
    // An insurgency that fought on the winning side and holds the land (Abkhazia after Georgia's defeat) is a state
    // from now on, as at a peace (intentions.ts): a dormant country owns no land.
    if (next.countries[to]?.dormant) delete next.countries[to].dormant;
  }
}

/** The weapons `by` took from `from` this turn (the report's captures, a surrender's among them), by kind; none: undefined. */
function capturedFrom(applied: readonly AppliedChange[], by: string, from: string): Partial<Record<WeaponKind, number>> | undefined {
  const out: Partial<Record<WeaponKind, number>> = {};
  for (const c of applied) if (c.kind === "captured" && c.by === by && c.from === from) out[c.arms] = (out[c.arms] ?? 0) + c.n;
  return Object.keys(out).length ? out : undefined;
}

/**
 * The powers whose armies stood on a government's land by its leave: the one that set it up (Client.patron), the garrison
 * of a bloc it is in (Alliance.garrison: Japan's Kwantung Army in Manchukuo), and foreign garrisons there (engine/garrisons.ts).
 */
function armiesOn(state: GameState, tag: string): string[] {
  const out = new Set<string>();
  const patron = state.countries[tag]?.client?.patron;
  if (patron) out.add(patron);
  for (const a of state.alliances) if (a.garrison && a.members.includes(tag)) out.add(a.garrison);
  for (const g of state.garrisons ?? []) if (g.in === tag) out.add(g.by);
  out.delete(tag);
  return [...out].sort();
}

/**
 * What a power holding a beaten government's land passes on with it to a claimant (handover.ts withdrawAfterHandover): of
 * the weapons it took this turn from each source – the government, and the powers whose armies stood on its land – the
 * share of what it held of that source's and the government's land that is the claimant's. The Kwantung Army's arms were
 * Japan's and Manchukuo's land China's; two claimants of one beaten government share what was taken there. The arsenal
 * keeps no place for weapons: the land held is the only measure of where they stood. None: undefined.
 */
function passedArms(was: readonly { id: string; owner: string; controller: string }[], applied: readonly AppliedChange[], by: string, from: string, sources: readonly string[], claimed: (id: string) => boolean): Partial<Record<WeaponKind, number>> | undefined {
  const here = was.filter((r) => r.owner === from && r.controller === by && claimed(r.id)).length;
  if (!here) return undefined;
  const out: Partial<Record<WeaponKind, number>> = {};
  for (const source of sources) {
    const taken = capturedFrom(applied, by, source);
    if (!taken) continue;
    const all = was.filter((r) => r.controller === by && (r.owner === from || r.owner === source)).length;
    for (const [kind, n] of Object.entries(taken) as [WeaponKind, number][]) {
      const passed = Math.round((n * here) / all);
      if (passed >= 1) out[kind] = (out[kind] ?? 0) + passed;
    }
  }
  return Object.keys(out).length ? out : undefined;
}

/**
 * Land a beaten government took from another state that still claims it (engine/scenarios/claims.ts) goes back to
 * that state: a state carved out of the claimant returns all its land when it is gone, whoever beat it; land ceded
 * under a treaty returns at a defeat the claimant fought in (`winners`), as the winners' terms gave it. A province the
 * beaten government still held passes to the claimant whole. One another power holds stays in its hands on the
 * claimant's land – the Red Army stayed in Manchuria for eight months after Japan's surrender – and, when the two are
 * at peace, until that power goes home (engine/handover.ts withdrawAfterHandover).
 */
export function restoreClaims(next: GameState, tag: string, winners: ReadonlySet<string>, date: string, applied: AppliedChange[]): void {
  const at = (a: string, b: string) => next.wars.some((w) => (w.attackers.includes(a) && w.defenders.includes(b)) || (w.attackers.includes(b) && w.defenders.includes(a)));
  const claims = (CLAIMS[next.scenarioId] ?? []).filter((c) => c.from === tag && c.by !== tag && next.countries[c.by] && !next.countries[c.by].dormant && !(c.regions && !winners.has(c.by)));
  if (!claims.length) return;
  // The land as it stood before any of it changes hands, and the armies that stood on it: what a power holding it passes
  // on is weighed by them (passedArms).
  const was = Object.entries(next.regions).map(([id, r]) => ({ id, owner: r.owner, controller: r.controller }));
  const sources = [tag, ...armiesOn(next, tag)];
  for (const claim of claims) {
    const to = claim.by;
    for (const [id, r] of Object.entries(next.regions).sort((a, b) => a[0].localeCompare(b[0]))) {
      if (r.owner !== tag || !claimCovers(claim, id)) continue;
      applied.push({ kind: "annex", region: id, from: tag, to });
      r.owner = to;
      if (r.controller === tag || r.controller === to) {
        r.controller = to;
        delete r.behind;
      } else if (!at(r.controller, to)) {
        // Held at peace now, no longer behind a front: the war that left it there is over (a mark kept would read as
        // land taken in a war still fought – engine/occupation.ts).
        delete r.behind;
        if (!next.handovers?.some((h) => h.by === r.controller && h.to === to)) {
          // With its share of what that power took there this turn – the beaten government's arms at its surrender
          // (arsenal.ts surrenderArms) and its patron's – to pass on with the land when it goes (passedArms).
          const holder = r.controller;
          const arms = passedArms(was, applied, holder, tag, sources.filter((s) => s !== holder && s !== to), (x) => claims.some((c) => c.by === to && claimCovers(c, x)));
          next.handovers = [...(next.handovers ?? []), { by: r.controller, to, since: date, ...(arms ? { arms } : {}) }];
        }
      }
      if (r.contested === to) {
        delete r.contested;
        delete r.held;
        delete r.taken;
      }
    }
  }
}

/** A government a holder set up for a country's people, if it has one (engine/provisional.ts). */
export function clientFor(state: Pick<GameState, "countries">, patron: string, of: string): string | undefined {
  return Object.values(state.countries).find((c) => c.client?.patron === patron && (c.client.of === of || c.tag === of) && !c.dormant)?.tag;
}

/**
 * A government that is gone: no longer at war, out of its blocs, its plans dropped, and owning nothing – whoever
 * holds what was left of its land keeps it (a dormant country owns no land: tests/support/invariants.ts). The country
 * may come back as a movement or a provisional government.
 */
export function dissolve(next: GameState, tag: string, ctx: { turn: number; to: string }, applied: AppliedChange[]): void {
  const c = next.countries[tag];
  if (!c) return;
  c.dormant = true;
  delete c.exile;
  delete c.client;
  // A government that is gone pays for no army.
  if (c.economy) c.economy = { ...c.economy, budget: { ...c.economy.budget, army: 0 } };
  // After it is dormant, so that the land never passes back to it as a government set up for its own people (clientFor).
  // A state carved out of another gives that one back its land first.
  restoreClaims(next, tag, new Set(), ctx.to, applied);
  annexHeld(next, tag, new Set(Object.values(next.regions).filter((r) => r.owner === tag && r.controller !== tag).map((r) => r.controller)), applied);
  for (const a of next.alliances) {
    if (!a.members.includes(tag)) continue;
    const before = [...a.members];
    a.members = a.members.filter((m) => m !== tag);
    if (a.members.length < 2 && before.length >= 2) applied.push({ kind: "alliance-ended", alliance: a.id, name: a.name, members: before });
  }
  next.alliances = next.alliances.filter((a) => a.members.length >= 2);
  for (const p of next.plans ?? []) if (!p.end && (p.by === tag || p.target === tag)) p.end = { date: ctx.to, turn: ctx.turn, how: "failed", why: "target-gone" };
}

/** Hooks the provisional governments lend the end of a war (engine/provisional.ts), passed in to keep the two apart. */
export interface SettleHooks {
  /** An occupier abroad sets up a government of the beaten country's own instead of annexing it; true when it did. */
  install?: (next: GameState, tag: string, patron: string, ctx: { turn: number; to: string }, applied: AppliedChange[]) => boolean;
}

/**
 * A government gives up: it leaves every war on the winners' terms – what
 * they hold of its land they keep, or a winner abroad sets up a government
 * of its own there – and, unless such a government takes its place, it
 * dissolves.
 */
export function capitulate(next: GameState, tag: string, ctx: { turn: number; to: string; why: "alone" | "faded" | "peace"; map?: Record<string, MapRegion> | null }, applied: AppliedChange[], hooks: SettleHooks = {}): void {
  const wars = next.wars.filter((w) => inWar(w, tag));
  const enemies = new Set(wars.flatMap((w) => otherSide(w, tag)));
  const winner = mainOccupier(next, tag, enemies);
  applied.push({ kind: "capitulation", country: tag, ...(winner ? { to: winner } : {}), why: ctx.why });
  // Its army lays down its arms – unless it was routed already, when the government went into exile.
  if (!next.countries[tag]?.exile) routArmy(next, tag, winner, applied);
  // What it took from a state that claims it back returns first, whatever government it keeps – before any is set up, so a
  // power holding that land hands it over in its time rather than to a government it sets up there: in a 1939 historical
  // run (seed 0, 1949) the Red Army set up one in Manchukuo, which the Republic of China's claim emptied in the same turn,
  // and Manchuria passed to the Republic at once instead of by the Red Army's hand-over (restoreClaims).
  restoreClaims(next, tag, enemies, ctx.to, applied);
  // A war's other enemies keep what they hold; the main one may put a government of the country's own in what is left.
  const installed = Boolean(winner && hooks.install?.(next, tag, winner, ctx, applied));
  annexHeld(next, tag, installed && winner ? new Set([...enemies].filter((e) => e !== winner)) : enemies, applied);
  for (const w of wars) leaveWar(next, w, tag, applied, ctx.map);
  // A government that is gone owns nothing: whoever holds what was left of its land keeps it (dissolve). One whose war's
  // end gave it land of its own back – held across an armistice by an enemy already out of the war – is home on it.
  if (!installed && !Object.values(next.regions).some((r) => r.owner === tag && r.controller === tag)) dissolve(next, tag, ctx, applied);
  else delete next.countries[tag].exile;
  // The winners remember the peace it made.
  for (const e of enemies) remember(next, tag, e, "made-peace", 5, ctx.to, false);
}

/** What a plan of peace tells of the offer it makes: a ceasefire of history's calendar, and what moved the asker (offerKind). */
type Made = Pick<PeaceOffer, "ceasefire" | "cause" | "leaves" | "separate">;
const madeBy = (state: GameState, plan: Plan): Made => ({
  ...(historyCeasefire(state, plan.id) ? { ceasefire: true } : {}),
  cause: plan.cause,
  ...(plan.leaves ? { leaves: plan.leaves } : {}),
  ...(plan.separate ? { separate: true } : {}),
});

/**
 * What the player's enemies offer it in a war: the offers that stand (War.offers), and the ultimatums their plans put to it
 * for this turn – for passage, or with all their war is for in hand (engine/intentions.ts openPlans) –, which stand from
 * the next one if its orders leave them. Read only when stored, an order that accepted one in the turn it was on the table
 * was a surrender: the enemy kept the land it stood on (review of 22 December 2026).
 */
export function offersIn(state: GameState, war: War): PeaceOffer[] {
  const stored = war.offers ?? [];
  const tabled = (state.plans ?? []).filter((p) => p.kind === "peace" && !p.end && p.stage === "action" && p.war === war.id && p.target === state.player && !stored.some((o) => o.by === p.by));
  return [...stored, ...tabled.map((p): PeaceOffer => ({ by: p.by, since: p.moved, until: addStep(state.date, state.step, state.hour), terms: "annex", ...madeBy(state, p) }))];
}

/** A request for terms to the player's government, standing for a month or a turn, whichever is longer. */
function offer(next: GameState, war: War, by: string, terms: PeaceTerms, to: string, made: Made = {}): PeaceOffer {
  const month = addStep(to, "month");
  const turn = addStep(to, next.step, next.hour);
  const until = OFFER_MONTHS && month > turn ? month : turn;
  const o: PeaceOffer = { by, since: to, until, terms, ...made };
  war.offers = [...(war.offers ?? []).filter((x) => x.by !== by), o];
  return o;
}

/** An enemy's offer of peace put to the player, to stand until it answers or it lapses, and the report's line of it, by what the offer is (offerKind). */
function putToPlayer(next: GameState, war: War, by: string, to: string, made: Made, map?: Record<string, MapRegion> | null): AppliedChange {
  const kind = offerKind(next, war, offer(next, war, by, "annex", to, made), map);
  return { kind: "offer", war: war.id, name: war.name, by, terms: "annex", ...(kind === "truce" ? { ceasefire: true } : kind === "terms" ? {} : { how: kind }) };
}

/**
 * The peace an ally of the player's made with the enemy in the war they fight side by side (engine/intentions.ts carryOut), put to
 * the player: its ally signs for itself, and the player, who governs, for its own country. On the asker's own terms where the
 * enemy asked for it.
 */
export function offerBeside(next: GameState, war: War, enemy: string, plan: Plan, to: string, map: Record<string, MapRegion> | null | undefined, applied: AppliedChange[]): void {
  applied.push(putToPlayer(next, war, enemy, to, plan.by === enemy ? madeBy(next, plan) : { cause: plan.cause }, map));
}

/**
 * The turn's end of wars, once the borders are settled: requests for terms
 * that lapse, those the player's enemies made this turn (a peace plan the
 * player's orders did not answer stands as a request), and every government
 * without land judged – home again with a province or its capital, in exile
 * while something keeps it fighting, given up when nothing does or its
 * standing is gone. Exile takes a war with allies fighting those who hold its
 * land and a refuge abroad (exileHost): a land annexed without a war sends no
 * one abroad (Austria in 1938). It ends when no ally fights them any more –
 * the world has made its peace with the loss – or after EXILE_ALONE_YEARS
 * without a refuge. Mutates `next`.
 */
export function settleWars(next: GameState, ctx: { turn: number; to: string; days?: { from: string; to: string }; years: number; map?: Record<string, MapRegion> | null }, applied: AppliedChange[], hooks: SettleHooks = {}): void {
  // Requests for terms that ran out unanswered.
  for (const w of next.wars) {
    if (!w.offers) continue;
    for (const o of w.offers.filter((x) => x.until <= (ctx.days ?? ctx).to)) applied.push({ kind: "offer", war: w.id, name: w.name, by: o.by, terms: o.terms, change: "lapsed" });
    w.offers = w.offers.filter((x) => x.until > (ctx.days ?? ctx).to && inWar(w, x.by));
    if (!w.offers.length) delete w.offers;
  }
  // A peace the player's enemy asked for this turn, which the plan left refused for the player to decide: it stands as a request.
  // Where the player does not govern, the country's government has answered it itself (intentions.ts peaceChance).
  for (let i = 0; governs(next) && i < applied.length; i++) {
    const c = applied[i];
    if (c.kind !== "plan-end" || c.type !== "peace" || c.target !== next.player || c.why !== "refused") continue;
    const plan = (next.plans ?? []).find((p) => p.id === c.plan);
    const war = next.wars.find((w) => w.id === plan?.war);
    if (!war || !inWar(war, c.by) || !inWar(war, next.player)) continue;
    // A ceasefire of history's calendar (24 October 1973) is one on the line held, not a beaten side suing: from a game as
    // Egypt, "Israel asks Cairo for terms" in the second week of the October war. A peace of the calendar's – Belgrade's of
    // June 1999, Kosovo left – is a peace. What moved the asker is kept with its offer: it decides what the offer is (offerKind).
    applied[i] = putToPlayer(next, war, c.by, ctx.to, plan ? madeBy(next, plan) : {}, ctx.map);
  }
  // A ceasefire the player never agreed to, old enough to have frozen another's war: at each year it is carried on, the enemy
  // asks for the player's own word on it (engine/foreign.ts unsigned).
  for (const c of [...applied]) {
    const war = c.kind === "truce" && c.prolonged ? next.wars.find((w) => w.id === c.war) : undefined;
    if (!war || war.offers?.length || !unsigned(next, war) || !endsByAge(next, war, ctx.to)) continue;
    const enemies = otherSide(war, next.player).filter((t) => next.countries[t] && !next.countries[t].dormant);
    if (enemies.length) applied.push(putToPlayer(next, war, strongest(next, enemies), ctx.to, { ceasefire: true }, ctx.map));
  }

  const power = powers(next, landHolders(next));
  // Who holds land, every country's occupied share and the capitals: counted in one pass and again only once the loop has
  // changed land or wars – whatever changes them here (a homecoming, a peace sued for, a capitulation, a dissolution)
  // records it in `applied`. Counted once for the whole loop, the holders missed Pomerania, handed back by Germany's own
  // peace in the turn: Poland gave up as a country without land and was gone with a province of its own (1939 historical,
  // January 1944).
  let holding: Set<string> | undefined;
  let holdingAt = -1;
  const holders = () => {
    if (!holding || holdingAt !== applied.length) {
      holding = holdingLand(next);
      holdingAt = applied.length;
    }
    return holding;
  };
  let shares: Map<string, number> | undefined;
  let sharesAt = -1;
  let seats: ReturnType<typeof capitalsIn> | undefined;
  let seatsAt = -1;
  const seatOf = (tag: string) => {
    if (!seats || seatsAt !== applied.length) {
      seats = capitalsIn(next, ctx.map);
      seatsAt = applied.length;
    }
    return seats(tag).id;
  };
  const occupied = (tag: string, map: Record<string, MapRegion>) => {
    if (!shares || sharesAt !== applied.length) {
      shares = occupiedShares(next, map);
      sharesAt = applied.length;
    }
    return shares.get(tag) ?? 0;
  };
  for (const tag of Object.keys(next.countries).sort()) {
    if (tag === next.player) continue;
    const c = next.countries[tag];
    if (!c || c.dormant) continue;
    // What its friends hold of its land comes back to it: it is home again, not given up.
    if (!holders().has(tag)) homecoming(next, tag, applied);
    // A government still on some of its land: home, cornered (CORNERED_SHARE) or in exile on a strip of it.
    const strip = holders().has(tag);
    if (strip) {
      const left = ctx.map ? 100 - occupied(tag, ctx.map) : 100;
      if (!c.exile) {
        const due = corneredDue(next, tag, left, ctx, seatOf);
        if (!due) continue;
        const support = exileSupport(next, tag, holders(), power, ctx.map);
        if (!support.allies) {
          // A ceasefire in all its wars settles nothing, as for a government abroad below: it waits on its strip, its dates
          // kept, until the truce ends in a peace or is broken. Before, Belgium on the Yser asked Germany for peace in
          // November 1917 in a 1914 historical run, its one war under a truce while Britain and France fought Germany in theirs.
          if (interstateWars(next, tag).every((w) => w.truce)) continue;
          delete c.cornered;
          sueForPeace(next, tag, ctx, applied);
          continue;
        }
        // With friends it fights on from what it holds, its dates kept; only a strip of a tenth or less sends the government
        // abroad, and only to a refuge: with nowhere to go it fights on at home.
        if (due === "capital" || !support.hostTag) continue;
        delete c.cornered;
        const e = c.economy;
        const pay = e && e.troops > 0 ? soldierPay(e.budget.army / e.troops) : 0;
        c.exile = { since: ctx.to, standing: round1(exileStart(support.total)), ...(pay > 0 ? { pay } : {}), ...(support.hostTag ? { host: support.hostTag } : {}) };
        applied.push({ kind: "exile", country: tag, ...(support.hostTag ? { host: support.hostTag } : {}) });
        continue;
      }
      // Its capital in peace, not a seat it moved to on what it still holds abroad: the Dutch government stayed in London to
      // 1945, though the Indies were its own to 1942. Before, a seat at Batavia brought it home from exile the next month.
      const capital = ctx.map ? capitalOf({ regions: next.regions, countries: { [tag]: { capital: c.capital } } }, tag, ctx.map).id : undefined;
      if (left > EXILE_RETURN || (capital && next.regions[capital]?.controller === tag) || !interstateWars(next, tag).length) {
        delete c.exile;
        delete c.cornered;
        applied.push({ kind: "return", country: tag });
        continue;
      }
    } else delete c.cornered;
    const wars = next.wars.filter((w) => inWar(w, tag));
    if (!wars.length) {
      // A government in exile whose wars are over has nothing left to carry on for.
      if (c.exile) {
        applied.push({ kind: "capitulation", country: tag, why: "peace" });
        dissolve(next, tag, ctx, applied);
      }
      continue;
    }
    if (!c.exile && !hadLand(next, tag, applied)) continue;
    const support = exileSupport(next, tag, holders(), power, ctx.map);
    // A ceasefire in all its wars settles nothing: its allies are not fighting, but they have not made their peace with the
    // loss either. It waits, neither giving up nor going abroad, until the truce ends in a peace or is broken – a Poland
    // wholly occupied under a truce gave itself up on the spot.
    if (!support.allies && wars.every((w) => w.truce)) continue;
    // No ally fights those who hold its land (or none ever did), or it has no refuge to go to: on a strip of its own it asks
    // for peace and keeps it; with nothing it gives up and is gone.
    if (!support.allies || (!c.exile && !support.hostTag)) {
      if (strip) sueForPeace(next, tag, ctx, applied);
      else capitulate(next, tag, { ...ctx, why: "alone" }, applied, hooks);
      continue;
    }
    // Without a refuge it carries on EXILE_ALONE_YEARS at most.
    const alone = support.hostTag ? undefined : (c.exile?.alone ?? ctx.to);
    if (alone && yearsBetween(alone, ctx.to) >= EXILE_ALONE_YEARS - 0.01) {
      if (strip) sueForPeace(next, tag, ctx, applied);
      else capitulate(next, tag, { ...ctx, why: "faded" }, applied, hooks);
      continue;
    }
    const trend = exileTrend(support.total);
    const since = c.exile?.since ?? landlessSince(next, tag, applied, ctx.to);
    // A government with no standing on record (just exiled, or from a save before it) is judged for all the time it has been without land.
    const standing = clamp(c.exile?.standing !== undefined ? c.exile.standing + trend * ctx.years : exileStart(support.total) + trend * yearsBetween(since, ctx.to), 0, 100);
    if (standing <= 0) {
      if (strip) sueForPeace(next, tag, ctx, applied);
      else capitulate(next, tag, { ...ctx, why: "faded" }, applied, hooks);
      continue;
    }
    const fresh = !c.exile;
    // What each soldier cost before the country was overrun: its patron pays for those who escaped (payExileArmies).
    const was = c.economy;
    const pay = fresh && was && was.troops > 0 ? soldierPay(was.budget.army / was.troops) : c.exile?.pay;
    c.exile = { ...c.exile, since, standing: round1(standing), ...(pay && pay > 0 ? { pay } : {}) };
    if (support.hostTag) {
      c.exile.host = support.hostTag;
      delete c.exile.alone;
    } else {
      delete c.exile.host;
      c.exile.alone = alone;
    }
    if (fresh) {
      applied.push({ kind: "exile", country: tag, ...(support.hostTag ? { host: support.hostTag } : {}) });
      // Its country overrun, its army is mostly lost: what escaped fights on from abroad.
      routArmy(next, tag, mainOccupier(next, tag, new Set(wars.flatMap((w) => otherSide(w, tag)))), applied);
    }
    // Fading and at war with the player, it asks for terms – once.
    const theirs = wars.find((w) => otherSide(w, tag).includes(next.player));
    if (theirs && standing < OFFER_STANDING && trend < 0 && !c.exile.offered && !theirs.offers?.some((o) => o.by === tag)) {
      offer(next, theirs, tag, "annex", ctx.to);
      c.exile.offered = ctx.to;
      applied.push({ kind: "offer", war: theirs.id, name: theirs.name, by: tag, terms: "annex" });
    }
  }
  leaveLandAbroad(next, applied);
}

/**
 * A government gone into exile keeps no garrison in a country it is not at war with: what its army still held there – across
 * an armistice, the owner out of the war – goes back to the owner, and a fight the owner is not in ends there with it. The
 * land of an enemy it holds as its army fights on (the Free French in the Fezzan, 1943). Austria-Hungary, overrun by Russia
 * and gone abroad, held Serbia's provinces for months after Serbia had left the war (1914 free, seeds 0 and 1); in 1918 its
 * occupation of Serbia ended with it (en.wikipedia.org/wiki/Austro-Hungarian_occupation_of_Serbia). Mutates `next`.
 */
function leaveLandAbroad(next: GameState, applied: AppliedChange[]): void {
  const abroad = new Set(Object.values(next.countries).flatMap((c) => (c.exile && !c.dormant ? [c.tag] : [])));
  if (!abroad.size) return;
  for (const [id, r] of Object.entries(next.regions).sort((a, b) => a[0].localeCompare(b[0]))) {
    if (r.owner === r.controller || !abroad.has(r.controller)) continue;
    const owner = next.countries[r.owner];
    if (!owner || owner.dormant || atWarNow(next, r.controller, r.owner)) continue;
    applied.push({ kind: "liberate", region: id, from: r.controller, to: r.owner });
    r.controller = r.owner;
    delete r.behind;
    if (r.contested && !atWarNow(next, r.contested, r.owner)) {
      delete r.contested;
      delete r.held;
      delete r.taken;
    }
  }
}

/** A country's wars with other states – its civil wars end by their own rules (engine/civilWar.ts). */
function interstateWars(state: Pick<GameState, "wars" | "civilWars">, tag: string): War[] {
  const civil = new Set((state.civilWars ?? []).filter((cw) => !cw.end).map((cw) => cw.war));
  return state.wars.filter((w) => inWar(w, tag) && !civil.has(w.id));
}

/**
 * Whether a government the engine plays has been cornered long enough to give up (CORNERED_MONTHS): "tenth" when it has
 * held CORNERED_SHARE of its people or less, "capital" when its capital is in enemy hands and it holds CAPITAL_LOST_SHARE
 * or less; keeps the dates in Country.cornered and clears them when it is not cornered.
 */
function corneredDue(next: GameState, tag: string, left: number, ctx: { to: string; map?: Record<string, MapRegion> | null }, seatOf: (tag: string) => string | undefined): "tenth" | "capital" | null {
  const c = next.countries[tag];
  if (!c || !ctx.map || !interstateWars(next, tag).length) {
    if (c) delete c.cornered;
    return null;
  }
  const capital = seatOf(tag);
  const capitalLost = Boolean(capital && next.regions[capital] && next.regions[capital].controller !== tag);
  const was = c.cornered ?? {};
  const now: { tenth?: string; capital?: string } = {};
  if (left <= CORNERED_SHARE) now.tenth = was.tenth ?? ctx.to;
  if (capitalLost && left <= CAPITAL_LOST_SHARE) now.capital = was.capital ?? ctx.to;
  if (now.tenth || now.capital) c.cornered = now;
  else delete c.cornered;
  // Three monthly turns are three months, though February's make 89 days.
  const long = (since?: string) => Boolean(since && yearsBetween(since, ctx.to) >= (CORNERED_MONTHS - 0.1) / 12);
  return long(now.tenth) ? "tenth" : long(now.capital) ? "capital" : null;
}

/**
 * A separate peace between two sides (`between`): what one holds of the other's land goes back to its owner, and no one
 * fights on in a province between them. The fight is read against the holder the peace finds, before the hand-back: read
 * after it, the owner's own army fighting the leaver in a province it got back stayed on as a side contesting its own
 * holder (a 1914 statistics run: Belgium's separate peace of November 1917 left a province of German East Africa held by
 * Germany and contested by it). A line drawn by agreement outlives a separate peace too (occupation.ts agreedSplit), and
 * the province stays split along it.
 */
function separatePeace(next: GameState, between: (a: string, b: string) => boolean): void {
  for (const [id, region] of Object.entries(next.regions)) {
    if (region.contested && between(region.contested, region.controller) && !agreedSplit(next, id, region.contested, region.controller)) {
      delete region.contested;
      delete region.held;
      delete region.taken;
    }
    if (region.controller !== region.owner && between(region.owner, region.controller) && region.contested !== region.owner) {
      region.controller = region.owner;
      delete region.behind;
    }
  }
}

/**
 * The land between a country leaving a war and that war's other side, once the peace's terms have moved what they move:
 * what it holds of its enemies' goes back to them, and no one fights on in a province between them (separatePeace), as
 * Germany's troops left the French and Belgian land they held under the armistice of 11 November 1918
 * (en.wikipedia.org/wiki/Armistice_of_11_November_1918). An enemy it still fights in another war keeps its front there.
 * One that left the war before by an armistice is on neither side: the land held across it goes back too (endArmisticesOf).
 */
function partLand(next: GameState, war: War, leaver: string): void {
  const apart = new Set(otherSide(war, leaver).filter((t) => !next.wars.some((w) => w.id !== war.id && inWar(w, leaver) && otherSide(w, leaver).includes(t))));
  separatePeace(next, (a, b) => (a === leaver && apart.has(b)) || (b === leaver && apart.has(a)));
  endArmisticesOf(next, war, leaver);
}

/**
 * A cornered government with nobody to fight for it asks for peace on the winners' terms (the PM's W4): each enemy keeps
 * what it holds of its land, its wars with other states end, and what it still holds stays its own.
 */
function sueForPeace(next: GameState, tag: string, ctx: { to: string; map?: Record<string, MapRegion> | null }, applied: AppliedChange[]): void {
  const wars = interstateWars(next, tag);
  const enemies = new Set(wars.flatMap((w) => otherSide(w, tag)));
  const winner = mainOccupier(next, tag, enemies);
  for (const w of wars) {
    const theirs = otherSide(w, tag);
    const by = winner && theirs.includes(winner) ? winner : theirs[0];
    if (by) applied.push({ kind: "terms", war: w.id, name: w.name, by, with: tag, terms: "annex" });
  }
  annexHeld(next, tag, enemies, applied);
  // What it held of its enemies' land goes back to them, and no one fights on in a province between them (as playerPeace).
  separatePeace(next, (a, b) => (a === tag && enemies.has(b)) || (b === tag && enemies.has(a)));
  for (const w of wars) leaveWar(next, w, tag, applied, ctx.map);
  const c = next.countries[tag];
  if (c) {
    delete c.exile;
    delete c.cornered;
  }
  for (const e of enemies) remember(next, tag, e, "made-peace", 5, ctx.to, false);
}

/**
 * How fast an army in exile that nobody pays melts away, a year: half of the unpaid part deserts in a year (the PM's W4,
 * 23 November – no soldiers for free).
 */
const DESERT_HALF = 1;

/**
 * Each government in exile the engine plays has its soldiers paid by its patron – its host, else the strongest of the
 * computer allies fighting for it – outside the patron's budget lines, from its reserves and loans (economy.ts
 * payOffBudget). With no such patron it pays them from its own reserves – the gold it took abroad (Poland's and
 * Norway's in 1940) and what the player's aid puts there (engine/aid.ts) – and the part it cannot pay deserts (DESERT_HALF).
 */
export function payExileArmies(next: GameState, years: number): void {
  const holders = holdingLand(next);
  const power = powers(next, landHolders(next));
  for (const tag of Object.keys(next.countries).sort()) {
    const c = next.countries[tag];
    const e = c?.economy;
    if (tag === next.player || !c?.exile?.pay || !e || e.troops <= 0 || c.dormant) continue;
    const support = exileSupport(next, tag, holders, power);
    // Never the player's government: what it pays its allies its own orders decide.
    const allies = [...support.allyTags].filter((t) => t !== next.player).sort((a, b) => (power.get(b) ?? 0) - (power.get(a) ?? 0) || a.localeCompare(b));
    const patron = support.hostTag && support.hostTag !== next.player ? support.hostTag : allies[0];
    const pe = patron ? next.countries[patron]?.economy : undefined;
    const owed = c.exile.pay * e.troops * years;
    if (pe) {
      payOffBudget(pe, owed, years);
      continue;
    }
    const paid = Math.min(Math.max(0, e.reserves), owed);
    e.reserves = Math.round((e.reserves - paid) * 100) / 100;
    const unpaid = owed > 0 ? 1 - paid / owed : 0;
    if (unpaid > 0) loseSoldiers(next, tag, e.troops * unpaid * (1 - 0.5 ** (years / DESERT_HALF)));
  }
}

// --- The player's peace on terms ---

const shortText = z.string().trim().max(300);
const tag = z.string().trim().min(1).max(80);

/** The peace the player's orders dictated (merged into OutcomeSchema as `peaceTerms`). */
export const peaceTermsField = z
  .array(
    z.object({
      war: shortText.min(1),
      // The enemy that makes peace.
      with: tag,
      terms: z.enum(PEACE_TERMS).catch("annex"),
      // For a government set up: its name and leader.
      name: shortText.optional(),
      leader: shortText.optional(),
      // A demilitarisation's terms, inside the bounds the prompt gives (engine/treatyTerms.ts): its years, the soldiers
      // it keeps (thousands), the share of heavy weapons it keeps, the kinds banned.
      years: z.number().finite().optional().catch(undefined),
      army: z.number().finite().nonnegative().optional().catch(undefined),
      heavy: z.number().finite().optional().catch(undefined),
      ban: z.array(z.enum(HEAVY_KINDS)).max(HEAVY_KINDS.length).optional().catch(undefined),
    }),
  )
  .max(4)
  .default([]);

/** A peace the player dictated, as the engine kept it; a demilitarisation with the terms it allows (none from an answer before them: the harshest the peace bears). */
export type PeaceTermsEntry = { war: string; with: string; terms: PeaceTerms; name?: string; leader?: string; disarm?: Disarm };

/** The soldiers, people and decisiveness a demilitarisation of `enemy` is bounded by (engine/treatyTerms.ts). */
function disarmBasis(state: GameState, enemy: string, reading: Reading): { d: number; troops: number; people: number } {
  const p = reading.people.get(enemy);
  return { d: decisiveness(p?.lost ?? 0, willToFight(state, enemy, null, reading)), troops: state.countries[enemy]?.economy?.troops ?? 0, people: p?.people ?? 0 };
}

/** The demilitarisation of `enemy` the game master proposed, inside what the peace allows. */
function disarmOf(state: GameState, enemy: string, proposal: DisarmProposal, reading: Reading): Disarm {
  const b = disarmBasis(state, enemy, reading);
  return disarmTerms(proposal, b.d, b.troops, b.people);
}

/** Whether a plan is a ceasefire of history's calendar (PlanSeed.ceasefire), read from the date's seeds: a save keeps the plan alone. */
export function historyCeasefire(state: Pick<GameState, "scenarioId" | "variant">, plan: string): boolean {
  const seeds = intentionsOf(state.scenarioId, state.variant);
  return [...seeds.live, ...seeds.dated, ...(seeds.follow ?? [])].some((s) => s.ceasefire && `seed-${s.id}` === plan);
}

/**
 * The share of some countries' home people, their colonies aside (colonialLand.ts ownShares), that `by` holds. Where none of
 * their provinces has people on record they are counted by their number, as abroad.ts lostShares does. A colony is told from
 * home by the map: without it only a colonial war's land is.
 */
function homeLost(state: GameState, of: readonly string[], by: readonly string[], own: (id: string) => number, map?: Record<string, MapRegion> | null): number {
  let [people, lost, land, taken] = [0, 0, 0, 0];
  for (const [id, r] of Object.entries(state.regions)) {
    if (!of.includes(r.owner)) continue;
    const home = own(id);
    if (home <= 0) continue;
    const n = peopleIn(r, map?.[id]) * home;
    people += n;
    land += home;
    if (by.includes(r.controller)) {
      lost += n;
      taken += home;
    }
  }
  return people > 0 ? lost / people : land > 0 ? taken / land : 0;
}

/**
 * Whether an asker is beaten on the map: its whole side, its allies included, has lost more of its home people to the war's
 * other side than that side has to it, by LINE_MARGIN, and so has the asker itself. By the two countries alone Hanoi in 1964,
 * unbeaten and holding much of the South, was level with Washington and took any terms; by the sides alone Britain in July
 * 1940, no soldier on its soil, would answer for France's defeat.
 */
function beatenOnMap(state: GameState, war: War, asker: string, map?: Record<string, MapRegion> | null): boolean {
  const [theirs, ours] = war.attackers.includes(asker) ? [war.attackers, war.defenders] : [war.defenders, war.attackers];
  const own = ownShares(state, map);
  const level = homeLost(state, ours, theirs, own, map) + LINE_MARGIN;
  return homeLost(state, theirs, ours, own, map) > level && homeLost(state, [asker], ours, own, map) > level;
}

/**
 * What an enemy's standing offer is: a request for terms, which the player may answer with its own (canDictate); or an offer
 * of a side that is not beaten, taken only as it was made (engine/peaceOffers.ts) – a peace, settled as one between two
 * governments the engine plays (engine/intentions.ts peaceSettlement), peace for its army's passage, or a ceasefire. A side
 * that holds all it went to war for, or wants its army let through, makes its offer as an ultimatum; any other asks for terms
 * only when it is beaten on the map (beatenOnMap), has no land left, or is a member at the end of its means asking for itself
 * alone. The engine's offers all rest on the land each holds ("annex"): an asker that names other terms asks for those.
 */
export type OfferKind = "terms" | "peace" | "passage" | "truce";

export function offerKind(state: GameState, war: War, o: PeaceOffer, map?: Record<string, MapRegion> | null): OfferKind {
  if (o.ceasefire) return "truce";
  if (o.cause === "passage") return "passage";
  if (o.cause === "claim") return "peace";
  if (o.terms !== "annex" || o.separate || state.countries[o.by]?.exile) return "terms";
  return beatenOnMap(state, war, o.by, map) ? "terms" : "peace";
}

/** An enemy's offer that stands to be taken as it was made, and what it is. */
export interface StandingOffer {
  offer: PeaceOffer;
  kind: Exclude<OfferKind, "terms">;
}

/** The offers of the player's enemies in a war that stand to be taken as they were made, by a player who governs. */
export function standingOffers(state: GameState, war: War, map?: Record<string, MapRegion> | null): StandingOffer[] {
  if (!governs(state) || !inWar(war, state.player)) return [];
  const enemies = otherSide(war, state.player);
  return offersIn(state, war).flatMap((offer) => {
    const kind = enemies.includes(offer.by) && !state.countries[offer.by]?.dormant ? offerKind(state, war, offer, map) : "terms";
    return kind === "terms" ? [] : [{ offer, kind }];
  });
}

/** Why the player may dictate the peace to an enemy, if it may: in exile, its will broken, most of its home land lost, or a request for terms standing. */
export type DictateWhy = "exile" | "broken" | "collapsing" | "offer";

export function canDictate(state: GameState, war: War, enemy: string, map?: Record<string, MapRegion> | null, reading: Reading = readState(state, map), holders = holdingLand(state)): DictateWhy | null {
  if (!inWar(war, state.player) || !otherSide(war, state.player).includes(enemy) || !state.countries[enemy] || state.countries[enemy].dormant) return null;
  const asks = offersIn(state, war).find((o) => o.by === enemy);
  if (asks && offerKind(state, war, asks, map) === "terms") return "offer";
  if (!holders.has(enemy)) return "exile";
  if ((reading.people.get(enemy)?.home ?? 0) >= COLLAPSING) return "collapsing";
  if (enemy !== state.player && willToFight(state, enemy, map, reading) < BROKEN) return "broken";
  return null;
}

/** The will to fight at which a people refuses to give back what it holds of the enemy's land, and the span below it to a yes (engine/intentions.ts LINE_WILL). */
const HOLD_WILL = 60;
const HOLD_SPAN = 40;
/** The enemy's answer to a peace or a truce the player asks of it (peaceAsked). */
export interface PeaceAnswer {
  enemy: string;
  /** Whether it takes a peace, and by what chance. */
  agrees: boolean;
  chance: number;
  /** Whether it takes a truce. */
  truce: boolean;
  /** The player may dictate to it (canDictate). */
  beaten?: true;
  /** It is not the one that answers for its side: a peace with it takes it alone out of the war, and the others fight on. */
  alone?: true;
  /** Its own offer stands: the peace it takes is that one, as it was made (engine/peaceOffers.ts takeOffer), on the player's word (engine/warWord.ts confirmedEnds). */
  offer?: "peace" | "passage";
}

/**
 * Whether the enemy takes the peace (or the truce) the player asks of it in their war, by the engine's dice cast before the
 * turn. An enemy the player may dictate to takes it; one whose own offer of peace stands takes that peace and no other, and
 * one that proposed a ceasefire takes the ceasefire; otherwise the war's strongest enemy weighs it as a government weighs any
 * peace offered to it (engine/intentions.ts peaceChance): a dove, a government turned inward or seeking peace itself more
 * readily, one losing its own land more readily still. A peace gives back what each holds of the other's land, so an enemy
 * ahead on the map gives its gains back only as its will to fight wanes – not while its people fight on. An enemy that began
 * the war counts as ahead until it falls behind on the map: it went to war for what a white peace does not give (the B live
 * run of 16 November: Germany, a week into its invasion of Poland, took a white peace by a chance of 0.31). Null where the
 * player is not in the war or has no enemy left. From the audit of 16 November: any war of the player ended when the answer
 * said so, the winner unasked.
 *
 * `of` is the enemy the player asks, by the name in its order (review of 22 December 2026: a peace asked of Slovakia was made
 * with Germany). The strongest answers for its whole side; any other for itself, by its own will and dice, and leaves the war
 * alone.
 */
export function peaceAsked(state: GameState, war: War, map?: Record<string, MapRegion> | null, reading: Reading = readState(state, map), holders = holdingLand(state), lost = lostShares(state), of?: string): PeaceAnswer | null {
  if (!inWar(war, state.player)) return null;
  const enemies = otherSide(war, state.player).filter((t) => state.countries[t] && !state.countries[t].dormant);
  if (!enemies.length || (of && !enemies.includes(of))) return null;
  const beaten = (of ? [of] : enemies).find((t) => canDictate(state, war, t, map, reading, holders));
  if (beaten) return { enemy: beaten, agrees: true, chance: 1, truce: true, beaten: true };
  const first = strongest(state, enemies);
  const enemy = of ?? first;
  const alone = enemy === first ? {} : { alone: true as const };
  const course = state.countries[enemy].course;
  const own = (state.plans ?? []).some((p) => !p.end && p.kind === "peace" && p.by === enemy && p.war === war.id);
  const base = 0.25 + (1 - (course?.hawk ?? 50) / 100) * 0.4 + ((course?.reach ?? 50) < 35 ? 0.2 : 0) + (own ? 0.4 : 0);
  const mine = lost.get(state.player) ?? 0;
  const theirs = lost.get(enemy) ?? 0;
  const ahead = onTheLine(state, war, lost, enemy, state.player, map) || (war.attackers.includes(enemy) && theirs <= mine + LINE_MARGIN);
  const chance = ahead
    ? Math.min(0.95, Math.max(0.02, base * Math.min(1, Math.max(0, (HOLD_WILL - willToFight(state, enemy, map, reading)) / HOLD_SPAN))))
    : Math.min(0.95, Math.max(0.05, base + (lost.get(enemy) ?? 0)));
  const agrees = roll(state.seed ?? state.id, state.turn, `peace:asked:${war.id}${enemy === first ? "" : `:${enemy}`}`) < chance;
  const offers = standingOffers(state, war, map);
  const truce = agrees || offers.some((o) => o.kind === "truce" && (!of || o.offer.by === of));
  const made = offers.find((o) => o.kind !== "truce" && o.offer.by === enemy);
  if (made && made.kind !== "truce") return { enemy, agrees: true, chance: 1, truce, offer: made.kind, ...alone };
  return { enemy, agrees, chance, truce, ...alone };
}

/** A war's sides in one line: the same line, the same war as far as who fights it goes. */
export const sidesLine = (w: Pick<War, "attackers" | "defenders">) => [w.attackers, w.defenders].map((side) => [...side].sort().join("+")).join(" v ");

/** The strongest of a war's side by its output: who answers for it in a peace. */
export function strongest(state: GameState, side: readonly string[]): string {
  const gdp = (t: string) => state.countries[t]?.economy?.gdp ?? 0;
  return [...side].sort((a, b) => gdp(b) - gdp(a) || a.localeCompare(b))[0];
}

/**
 * The player's peace with one enemy (peaceAsked) in a war of coalitions: the one whose side fights on without it leaves –
 * the beaten enemy, or one that answers for itself alone (peaceAsked); else the player, where its allies fight on (a separate peace, Russia's at Brest-Litovsk) – and the land
 * between the one who leaves and the side it fought goes back unless this turn's treaty annexed it. A player that fights
 * alone makes peace with the whole side: the strongest enemy answers for it (peaceAsked), and its allies follow it, as
 * Germany's three allies signed at Brest-Litovsk with it – Slovakia does not fight Poland on after Germany's peace. From the
 * B live run of 16 November: Poland's peace with Germany in September 1939 ended Britain's and France's war with Germany too.
 */
export function playerPeace(next: GameState, war: War, player: string, asked: { enemy: string; beaten?: true; alone?: true }, applied: AppliedChange[], map?: Record<string, MapRegion> | null): void {
  const live = next.wars.find((w) => w.id === war.id);
  if (!live) return;
  const fighting = (t: string) => Boolean(next.countries[t]) && !next.countries[t].dormant;
  const allies = (live.attackers.includes(player) ? live.attackers : live.defenders).filter((t) => t !== player && fighting(t));
  const leaver = asked.beaten || asked.alone ? asked.enemy : allies.length ? player : undefined;
  if (!leaver) {
    endWar(next, live, applied);
    return;
  }
  const foes = new Set(otherSide(live, leaver));
  separatePeace(next, (a, b) => (a === leaver && foes.has(b)) || (b === leaver && foes.has(a)));
  endArmisticesOf(next, live, leaver);
  leaveWar(next, live, leaver, applied, map);
  if (next.wars.some((w) => w.id === live.id)) applied.push({ kind: "peace", war: live.id, name: live.name, sides: [player, asked.enemy] });
}

/**
 * The player gives in: what the war's enemies hold of its land they keep (annexHeld), what it holds of theirs goes back
 * (partLand), and the player leaves the war – which ends it if the player fought alone, while allies who fight on go on
 * without it (leaveWar).
 */
export function yieldWar(next: GameState, war: War, tag: string, applied: AppliedChange[], map?: Record<string, MapRegion> | null): void {
  const live = next.wars.find((w) => w.id === war.id);
  if (!live || !inWar(live, tag)) return;
  annexHeld(next, tag, new Set(otherSide(live, tag)), applied);
  partLand(next, live, tag);
  leaveWar(next, live, tag, applied, map);
  if (next.wars.some((w) => w.id === live.id)) applied.push({ kind: "peace", war: live.id, name: live.name, sides: [tag] });
}

/** The enemies the player may dictate the peace to now, by war. */
export function dictable(state: GameState, map?: Record<string, MapRegion> | null): { war: War; enemy: string; why: DictateWhy }[] {
  const reading = readState(state, map);
  const holders = holdingLand(state);
  const out: { war: War; enemy: string; why: DictateWhy }[] = [];
  for (const w of state.wars) {
    if (!inWar(w, state.player)) continue;
    for (const e of otherSide(w, state.player)) {
      const why = canDictate(state, w, e, map, reading, holders);
      if (why) out.push({ war: w, enemy: e, why });
    }
  }
  return out;
}

/** The peace terms an answer gave, kept only where the player is at war with that enemy and may dictate to it; one per enemy. */
export function sanitizePeaceTerms(
  state: GameState,
  raw: z.infer<typeof peaceTermsField>,
  findWar: (key: string) => War | undefined,
  // Whether the player may set up a government in a country (engine/provisional.ts), for terms that do.
  canSetUp: (tag: string) => boolean = () => true,
  map?: Record<string, MapRegion> | null,
): { terms: PeaceTermsEntry[]; dropped: number } {
  const reading = readState(state, map);
  const holders = holdingLand(state);
  const out: PeaceTermsEntry[] = [];
  let dropped = 0;
  for (const t of raw) {
    const war = findWar(t.war) ?? state.wars.find((w) => inWar(w, t.with) && otherSide(w, state.player).includes(t.with));
    if (!war || out.some((x) => x.with === t.with) || !canDictate(state, war, t.with, map, reading, holders)) {
      dropped += 1;
      continue;
    }
    // A government is set up in land the player's side holds. Holding too little of the country, a protectorate is a treaty
    // that disarms it and binds it: from a long game of 1939, Denmark's peace dictated after the troops had left was dropped,
    // and the war stayed open under a story of a protectorate.
    if (t.terms === "government" && !canSetUp(t.with)) {
      out.push({ war: war.id, with: t.with, terms: "demilitarise", disarm: disarmOf(state, t.with, t, reading) });
      continue;
    }
    out.push({
      war: war.id,
      with: t.with,
      terms: t.terms,
      ...(t.name ? { name: t.name } : {}),
      ...(t.leader ? { leader: t.leader } : {}),
      ...(t.terms === "demilitarise" ? { disarm: disarmOf(state, t.with, t, reading) } : {}),
    });
  }
  return { terms: out, dropped };
}

/** Reparations: a share of the beaten country's yearly output, paid at the peace. */
const REPARATIONS = 0.25;

/** Land a war's winners hold of a beaten country goes back to it. */
function giveBack(next: GameState, tag: string, winners: Set<string>, applied: AppliedChange[]): void {
  for (const [id, r] of Object.entries(next.regions).sort((a, b) => a[0].localeCompare(b[0]))) {
    if (r.owner !== tag || r.controller === tag || !winners.has(r.controller)) continue;
    applied.push({ kind: "liberate", region: id, from: r.controller, to: tag });
    r.controller = tag;
    delete r.behind;
    delete r.resistance;
  }
}

/**
 * What a peace that disarms a country or makes it pay does with its land the winners hold (PM, 22 December 2026): Versailles
 * did both and took the colonies too. Land the terms are silent about goes by the one rule of a general peace
 * (silentTerms.ts) – a beaten country's colonies and the nations it rules stay with those who have a goal or a claim there, or
 * whose nation it is, or who hold it – and the rest goes back to it (giveBack). The panel and the game master are told which
 * land before the peace is made (peaceOffers.ts termsOutcome). Without the map all of it goes back.
 */
function keepSilent(next: GameState, war: War, tag: string, winners: Set<string>, map: Record<string, MapRegion> | null | undefined, applied: AppliedChange[]): void {
  const side = otherSide(war, tag);
  const silent = silentTaker(next, war, map);
  const named = landNamed(next, war, map);
  const kept: LandMoved[] = [];
  for (const [id, r] of Object.entries(next.regions).sort((a, b) => a[0].localeCompare(b[0]))) {
    if (r.owner !== tag || r.controller === tag || !winners.has(r.controller)) continue;
    const taker = silent(id, tag, r.controller, side);
    if (taker) kept.push({ id, from: tag, to: named(r.controller, id, tag) ? r.controller : (side.find((t) => named(t, id, tag)) ?? taker) });
  }
  takeAcross(next, kept, applied);
}

/** Hooks for the peace on terms: setting up a government (engine/provisional.ts). */
export interface TermsHooks {
  setUp: (next: GameState, entry: { country: string; by: string; name?: string; leader?: string; land: "now" | "gradual" }, ctx: { turn: number; to: string }, applied: AppliedChange[]) => string | null;
}

/**
 * The player's peace with one enemy on the terms it dictated: the enemy
 * leaves the war (a side with nobody left ends it) and the terms take
 * effect – the land the player's side holds annexed, a government set up in
 * it, or given back, with the enemy disarmed or paying reparations. On any
 * terms the enemy gives back what it still holds of the player's side
 * (partLand).
 */
export function applyPeaceTerms(next: GameState, t: PeaceTermsEntry, ctx: { turn: number; to: string; map?: Record<string, MapRegion> | null }, applied: AppliedChange[], hooks: TermsHooks): void {
  const war = next.wars.find((w) => w.id === t.war);
  if (!war || !inWar(war, t.with) || !inWar(war, next.player)) return;
  const winners = new Set(otherSide(war, t.with));
  const enemy = next.countries[t.with];
  applied.push({ kind: "terms", war: war.id, name: war.name, by: next.player, with: t.with, terms: t.terms });
  switch (t.terms) {
    case "annex":
      annexHeld(next, t.with, winners, applied);
      break;
    case "government": {
      // The player's government sets one up in what it holds; its allies keep what they hold.
      hooks.setUp(next, { country: t.with, by: next.player, name: t.name, leader: t.leader, land: "now" }, ctx, applied);
      annexHeld(next, t.with, new Set([...winners].filter((w) => w !== next.player)), applied);
      break;
    }
    case "restore":
      giveBack(next, t.with, winners, applied);
      remember(next, t.with, next.player, "made-peace", 20, ctx.to);
      break;
    case "demilitarise": {
      // What it keeps: the game master's terms inside what the peace allows, or the harshest the peace bears; the caps
      // hold while the treaty stands (engine/treatyTerms.ts, engine/economy.ts limitsOn).
      const terms = t.disarm ?? disarmOf(next, t.with, {}, readState(next));
      keepSilent(next, war, t.with, winners, ctx.map, applied);
      giveBack(next, t.with, winners, applied);
      const limits: NonNullable<Alliance["limits"]> = { of: t.with };
      if (terms.army !== undefined) {
        limits.troops = terms.army;
        if (enemy?.economy && enemy.economy.troops > terms.army) enemy.economy = { ...enemy.economy, troops: terms.army };
      }
      const stock = enemy?.arsenal?.stock;
      const had = new Set(HEAVY_KINDS.filter((k) => (stock?.[k]?.n ?? 0) > 0));
      const year = yearOf(ctx.to);
      const arms: Partial<Record<WeaponKind, number>> = {};
      for (const k of HEAVY_KINDS) {
        const share = terms.heavy[k];
        if (share === undefined) continue;
        const now = stock?.[k];
        const kept = Math.round((now?.n ?? 0) * share);
        arms[k] = kept;
        if (stock && now) stock[k] = cutTo(now, k, kept, year);
      }
      if (Object.keys(arms).length) limits.arms = arms;
      next.alliances.push({
        id: `a${ctx.turn}-dm-${t.with}`,
        name: { ru: "Договор о демилитаризации", uk: "Договір про демілітаризацію", en: "Demilitarisation treaty" },
        members: [next.player, t.with],
        since: ctx.to,
        kind: "pact",
        until: addYears(ctx.to, terms.years),
        terms: disarmText(terms, (k) => had.has(k)),
        founder: next.player,
        limits,
      });
      break;
    }
    case "reparations": {
      keepSilent(next, war, t.with, winners, ctx.map, applied);
      giveBack(next, t.with, winners, applied);
      const payer = enemy?.economy;
      const payee = next.countries[next.player]?.economy;
      if (payer && payee) {
        const amount = Math.round(payer.gdp * REPARATIONS * 1000) / 1000;
        const fromReserves = Math.min(payer.reserves, amount);
        enemy.economy = { ...payer, reserves: Math.round((payer.reserves - fromReserves) * 1000) / 1000, debt: Math.round((payer.debt + amount - fromReserves) * 1000) / 1000 };
        next.countries[next.player].economy = { ...payee, reserves: Math.round((payee.reserves + amount) * 1000) / 1000 };
        applied.push({ kind: "funds", from: t.with, to: next.player, amount, type: "reparations" });
      }
      break;
    }
  }
  partLand(next, war, t.with);
  leaveWar(next, war, t.with, applied, ctx.map);
  // Beaten and left with no land, the old government is gone – unless the new one took its place.
  const c = next.countries[t.with];
  if (c && !c.dormant && !c.client && !holdingLand(next).has(t.with) && !next.wars.some((w) => inWar(w, t.with))) dissolve(next, t.with, ctx, applied);
}

// --- What the panel and the game master read ---

export type SideState = "holding" | "collapsing" | "exile" | "broken";

export interface SideOutlook {
  side: "attackers" | "defenders";
  /** Its strongest member, whose peace ends the war. */
  principal: string;
  state: SideState;
  /** The principal's will to fight, 0–100; under BROKEN it seeks terms. */
  will: number;
  /** Provinces of its own land the side still holds, of all it owns. */
  holds: number;
  owns: number;
  /** The provinces a side with no land of its own holds (rebels: the owner stays the country they rose against). */
  controls?: number;
  /** Share of its own land the enemy holds, 0–1. */
  lost: number;
  /** Members still holding land. */
  standing: number;
  /** The principal's government in exile: its standing, support and months left while it fades. */
  exile?: ExileView;
  /** A member's request for terms to the player stands. */
  offer?: PeaceOffer;
  /** Members other than the principal that are not simply holding: in exile, broken, collapsing. */
  members: { tag: string; state: SideState; exile?: ExileView }[];
}

/** A government in exile as the panel reads it. */
export interface ExileView {
  tag: string;
  standing: number;
  support: ExileSupport;
  /** Months until it gives up, while it fades. */
  months?: number;
}

export type EndKind = "terms" | "offer" | "exile" | "will" | "land" | "allies" | "none";

/** What would end a war, and how close it is: 0 far off, 1 at hand. */
export interface WarEnd {
  kind: EndKind;
  /** The side that would give in. */
  side: "attackers" | "defenders";
  tag: string;
  near: number;
  /** Will points above the threshold, provinces left, months left, allies at war. */
  value?: number;
}

export interface WarOutlook {
  sides: [SideOutlook, SideOutlook];
  ends: WarEnd[];
  /** The likeliest way it ends; "none" when no end is in sight. */
  likely: WarEnd;
}

/**
 * A war read for the panel and the game master: each side's state, what
 * would end it (its principal's will under the threshold, its last
 * provinces, its allies leaving, its government in exile giving up, a
 * request for terms answered) and how close each is.
 */
export function warOutlook(state: GameState, war: War, map?: Record<string, MapRegion> | null, reading: Reading = readState(state, map)): WarOutlook {
  const holders = holdingLand(state);
  const power = powers(state, landHolders(state));
  const principal = (side: string[]) => [...side].sort((a, b) => (power.get(b) ?? 0) - (power.get(a) ?? 0) || a.localeCompare(b))[0] ?? side[0];
  const owned = new Map<string, { owns: number; holds: number }>();
  for (const r of Object.values(state.regions)) {
    const o = owned.get(r.owner) ?? { owns: 0, holds: 0 };
    o.owns += 1;
    if (r.controller === r.owner) o.holds += 1;
    owned.set(r.owner, o);
  }
  const controlled = new Map<string, number>();
  for (const r of Object.values(state.regions)) controlled.set(r.controller, (controlled.get(r.controller) ?? 0) + 1);
  /** One member: its state, and its government in exile if it has one. */
  const member = (t: string): { state: SideState; will: number; exile?: ExileView } => {
    const c = state.countries[t];
    const will = willToFight(state, t, map, reading);
    const landless = !holders.has(t);
    let exile: ExileView | undefined;
    if (landless && t !== state.player && c && !c.dormant) {
      const support = exileSupport(state, t, holders, power, map);
      const standing = c.exile?.standing ?? exileStart(support.total);
      // No ally fighting for it: it gives up at the turn's end; without a refuge, when its years alone run out.
      const alone = support.hostTag ? undefined : (c.exile?.alone ?? state.date);
      const rest = !support.allies ? 0 : alone ? Math.max(0, Math.ceil((EXILE_ALONE_YEARS - yearsBetween(alone, state.date)) * 12)) : undefined;
      const fade = monthsLeft(standing, support.total);
      const months = rest === undefined ? fade : fade === undefined ? rest : Math.min(rest, fade);
      exile = { tag: t, standing: Math.round(standing), support, ...(months !== undefined ? { months } : {}) };
    }
    const lost = reading.people.get(t)?.home ?? 0;
    const st: SideState = landless || c?.exile ? "exile" : will < BROKEN ? "broken" : lost >= COLLAPSING || will < WEAK_WILL ? "collapsing" : "holding";
    return { state: st, will, ...(exile ? { exile } : {}) };
  };
  const read = (key: "attackers" | "defenders"): SideOutlook => {
    const side = war[key];
    const lead = principal(side);
    let owns = 0;
    let holds = 0;
    for (const t of side) {
      owns += owned.get(t)?.owns ?? 0;
      holds += owned.get(t)?.holds ?? 0;
    }
    const lost = owns ? 1 - holds / owns : 0;
    const head = member(lead);
    const offer = offersIn(state, war).find((o) => side.includes(o.by));
    const others = side
      .filter((t) => t !== lead)
      .map((t) => ({ tag: t, ...member(t) }))
      .filter((m) => m.state !== "holding")
      .map(({ tag: t, state: st, exile }) => ({ tag: t, state: st, ...(exile ? { exile } : {}) }));
    return {
      side: key,
      principal: lead,
      state: head.state,
      will: head.will,
      holds,
      owns,
      ...(owns ? {} : { controls: side.reduce((n, t) => n + (controlled.get(t) ?? 0), 0) }),
      lost: Math.round(lost * 100) / 100,
      standing: side.filter((t) => holders.has(t)).length,
      ...(head.exile ? { exile: head.exile } : {}),
      ...(offer ? { offer } : {}),
      members: others,
    };
  };
  const sides: [SideOutlook, SideOutlook] = [read("attackers"), read("defenders")];
  const ends: WarEnd[] = [];
  for (const s of sides) {
    if (s.offer) ends.push({ kind: offerKind(state, war, s.offer, map) === "terms" ? "terms" : "offer", side: s.side, tag: s.offer.by, near: 0.95 });
    if (s.exile) {
      const months = s.exile.months;
      ends.push({ kind: "exile", side: s.side, tag: s.exile.tag, near: months === undefined ? 0.1 : clamp(1 - months / 24, 0.3, 0.98), ...(months !== undefined ? { value: months } : {}) });
    }
    if (s.principal !== state.player && s.state !== "exile") ends.push({ kind: "will", side: s.side, tag: s.principal, near: clamp(1 - (s.will - BROKEN) / 50, 0, 0.97), value: s.will < BROKEN ? 0 : Math.max(1, Math.round(s.will) - BROKEN) });
    if (s.owns && s.holds > 0) ends.push({ kind: "land", side: s.side, tag: s.principal, near: s.holds <= 3 ? clamp(0.75 + 0.05 * (3 - s.holds), 0, 0.9) : clamp(s.lost * 0.8, 0, 0.75), value: s.holds });
    const others = war[s.side].filter((t) => t !== s.principal && holders.has(t)).length;
    if (others > 0) ends.push({ kind: "allies", side: s.side, tag: s.principal, near: 0.15, value: others });
  }
  ends.sort((a, b) => b.near - a.near);
  const likely = ends[0] && ends[0].near >= 0.35 ? ends[0] : { kind: "none" as const, side: sides[0].side, tag: sides[0].principal, near: 0 };
  return { sides, ends, likely };
}

/** A war's outlook in one line for the game master. */
export function outlookLine(o: WarOutlook, name: (tag: string) => string = (t) => t): string {
  const side = (s: SideOutlook) => {
    const lead = name(s.principal);
    if (s.exile) return `${s.side === "attackers" ? "A" : "D"} in exile (${lead}: standing ${s.exile.standing}, support ${s.exile.support.total}${s.exile.months !== undefined ? `, gives up in about ${s.exile.months} months` : ", holding on"})`;
    return `${s.side === "attackers" ? "A" : "D"} ${s.state} (${lead} will ${Math.round(s.will)}, ${s.controls === undefined ? `holds ${s.holds} of ${s.owns} own provinces` : `holds ${s.controls} provinces, none of them its own`})`;
  };
  const end = (e: WarEnd) => {
    switch (e.kind) {
      case "terms":
        return `${name(e.tag)} has asked for terms`;
      case "offer":
        return `the player accepts the peace or the ceasefire ${name(e.tag)} has offered`;
      case "exile":
        return `${name(e.tag)}'s government in exile gives up${e.value !== undefined ? ` (about ${e.value} months)` : ""}`;
      case "will":
        return `${name(e.tag)}'s will breaks (${e.value} points above ${BROKEN})`;
      case "land":
        return `${name(e.tag)}'s side loses its last provinces (${e.value} left)`;
      case "allies":
        return `${name(e.tag)}'s allies leave`;
      default:
        return "no end in sight";
    }
  };
  return `outlook: ${o.sides.map(side).join("; ")}; likely to end when ${end(o.likely)}`;
}

/** What a demilitarisation of `enemy` may hold it to now, for the game master: "demilitarise within: years 4–41, army 120–800 thousand (800 = no cap), heavy weapons kept 0.1–1 of each kind …". */
function disarmLine(state: GameState, enemy: string, reading: Reading): string {
  const { d, troops, people } = disarmBasis(state, enemy, reading);
  const b = disarmBounds(d, troops, people);
  const r = (v: number) => Math.round(v * 10) / 10;
  return `demilitarise within: years ${r(b.years.min)}–${r(b.years.max)}, army ${r(b.army.min)}–${r(b.army.max)} thousand (${r(b.army.max)} = no cap), heavy weapons kept ${Math.round(b.heavy.min * 100) / 100}–1 of each kind (1 = no cap), any kind may be banned; what is left out, the harshest of these`;
}

/** Who takes an enemy's standing offer: the player, asked before the turn (engine/warWord.ts), and never the answer. */
const BY_WORD = `The engine makes this peace and moves its land once the player has confirmed that its orders take it (told with the orders): never give the war in "warsEnded" for it, nor "transfers". It refuses any other peace`;
/** An enemy's standing offer for the game master, by its kind (offerKind). */
const OFFER_EN: Record<Exclude<OfferKind, "terms">, string> = {
  peace: `not beaten, it has offered peace. ${BY_WORD}`,
  passage: `not beaten, it has offered to end the war for its army's passage: its troops stay in the player's country under an alliance. ${BY_WORD}`,
  truce: `not beaten, it has proposed a ceasefire on the line held. The engine makes it once the player has confirmed that its orders take it (told with the orders): a truce the player has not confirmed is dropped. It takes no harsher terms`,
};

/**
 * The player's peace on terms for the game master: the enemies it may dictate to and the requests for terms that stand.
 * `land` tells what a standing offer does to the land, read from the settlement itself (engine/peaceOffers.ts describePeace),
 * and `kept` what the winners keep under terms that disarm an enemy or make it pay.
 */
export function describeSettlement(
  state: GameState,
  map?: Record<string, MapRegion> | null,
  land: (war: War, offer: StandingOffer) => string = () => "",
  kept: (war: War, enemy: string) => string = () => "",
): string[] {
  const list = dictable(state, map);
  const name = (t: string) => `${en(state.countries[t]?.name ?? t)} [${t}]`;
  const lines: string[] = [];
  // The enemy's answer to a peace the orders may ask, decided before the turn: the story tells it as it is.
  const reading = readState(state, map);
  const holders = holdingLand(state);
  const lost = lostShares(state);
  const asked = state.wars.flatMap((w) => {
    const own = standingOffers(state, w, map).map((o) => `- ${name(o.offer.by)} in ${w.id}: ${OFFER_EN[o.kind]} (since ${o.offer.since}, until ${o.offer.until})${land(w, o)}`);
    // Where another enemy of that war is beaten, the peace the orders may ask is the player's to dictate, below; the offer stands beside it.
    const a = list.some((d) => d.war.id === w.id) ? null : peaceAsked(state, w, map, reading, holders, lost);
    if (!a) return own;
    if (a.offer) return [...own, `- ${name(a.enemy)} in ${w.id}: ${a.truce ? "would take a truce instead" : "refuses a truce instead"}`];
    if (own.length) return [...own, `- ${name(a.enemy)} in ${w.id}: ${a.agrees ? "would take a lasting peace too" : "refuses a lasting peace"}`];
    return [`- ${name(a.enemy)} in ${w.id}: ${a.agrees ? "would take a peace or a truce" : "refuses a peace or a truce – the war goes on"}`];
  });
  if (asked.length)
    lines.push(
      "",
      `PEACE ASKED OF THE ENEMY (the engine's, already decided: if the orders ask for peace or a truce in a war below, this is the enemy's answer; give "warsEnded" or "truces" only where it would take it and the orders, or what was signed in this turn's talks, ask for it – the engine drops a peace the player never asked for – and tell a refusal as a refusal. In a war of several on a side the peace is the player's and that enemy's alone: the player leaves the war while its allies fight on; where the player fights alone, the war ends for the enemy's whole side, its allies following it – the engine does it; tell it so):`,
      ...asked,
      `- The player gives in, or takes an offer above, only by its own word: the engine asks it before the turn, and what it answered is told with the orders. A surrender it confirmed the enemy always takes: the player is out of the war (allies may fight on) and the enemy keeps the player's land it holds – the engine does it, leave it out of "warsEnded"; tell it as a capitulation. An offer it confirmed the engine makes as it was offered; tell it as that peace or that ceasefire, not as a capitulation. Without that word no order gives in, whatever it says of a surrender or of terms, and the war goes on.`,
    );
  if (!list.length) return lines;
  const why: Record<DictateWhy, string> = { exile: "its government holds no land", broken: "its will to fight has broken", collapsing: "most of its home land is lost", offer: "it has asked for terms" };
  return [
    ...lines,
    "",
    `TERMS THE PLAYER MAY DICTATE (if the orders make peace with one of these, give it in "peaceTerms": ${PEACE_TERMS.join("|")}; the engine applies them):`,
    ...list.map((d) => {
      const o = d.why === "offer" ? d.war.offers?.find((x) => x.by === d.enemy) : undefined;
      return `- ${name(d.enemy)} in ${d.war.id}: ${why[d.why]}${o ? ` (since ${o.since}, until ${o.until})` : ""}; ${disarmLine(state, d.enemy, reading)}${kept(d.war, d.enemy)}`;
    }),
  ];
}
