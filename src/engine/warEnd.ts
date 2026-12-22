import { z } from "zod";
import { loseSoldiers } from "./army";
import { capitalOf } from "./capitals";
import { occupiedShare, occupiedShares } from "./crises";
import { payOffBudget } from "./economy";
import { cutTo, surrenderArms } from "./arsenal";
import { takeCaptives } from "./captivity";
import { addYears, lostShares } from "./abroad";
import { addStep, yearOf } from "./calendar";
import { roll } from "./dice";
import { endWar } from "./foreign";
import { agreedSplit } from "./occupation";
import { allied, landHolders, powers, remember, tieOf } from "./relations";
import { TUTORIAL_START } from "./scenarios";
import { CLAIMS, claimCovers } from "./scenarios/claims";
import { SCRIPTED_TURNS } from "./scenarios/tutorial";
import { en } from "./text";
import { BROKEN, readState, willToFight, type Reading } from "./warMeans";
import { decisiveness, disarmBounds, disarmTerms, disarmText, HEAVY_KINDS, type Disarm, type DisarmProposal } from "./treatyTerms";
import type { Alliance, AppliedChange, GameState, MapRegion, PeaceOffer, PeaceTerms, War, WeaponKind } from "./types";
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
/** A share of its own land lost from which a side is collapsing. */
const COLLAPSING = 0.6;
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

const inWar = (w: Pick<War, "attackers" | "defenders">, tag: string) => w.attackers.includes(tag) || w.defenders.includes(tag);
const sideOf = (w: Pick<War, "attackers" | "defenders">, tag: string) => (w.attackers.includes(tag) ? w.attackers : w.defenders.includes(tag) ? w.defenders : null);
const otherSide = (w: Pick<War, "attackers" | "defenders">, tag: string) => (w.attackers.includes(tag) ? w.defenders : w.defenders.includes(tag) ? w.attackers : []);

/** Countries that hold or fight in a province: who controls it, and who contests it. */
export function holdingLand(state: Pick<GameState, "regions">): Set<string> {
  const out = new Set<string>();
  for (const r of Object.values(state.regions)) {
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
  for (const [id, r] of Object.entries(next.regions).sort((a, b) => a[0].localeCompare(b[0]))) {
    if (r.owner !== tag || r.controller === tag || !friends.has(r.controller)) continue;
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
 */
export function leaveWar(next: GameState, war: War, tag: string, applied: AppliedChange[]): void {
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
  if (!live.attackers.length || !live.defenders.length || (over && live.truce && !landAtStake(next, live))) endWar(next, live, applied);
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
export function capitulate(next: GameState, tag: string, ctx: { turn: number; to: string; why: "alone" | "faded" | "peace" }, applied: AppliedChange[], hooks: SettleHooks = {}): void {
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
  for (const w of wars) leaveWar(next, w, tag, applied);
  // A government that is gone owns nothing: whoever holds what was left of its land keeps it (dissolve).
  if (!installed) dissolve(next, tag, ctx, applied);
  else delete next.countries[tag].exile;
  // The winners remember the peace it made.
  for (const e of enemies) remember(next, tag, e, "made-peace", 5, ctx.to, false);
}

/** A request for terms to the player's government, standing for a month or a turn, whichever is longer. */
function offer(next: GameState, war: War, by: string, terms: PeaceTerms, to: string, ceasefire = false): PeaceOffer {
  const month = addStep(to, "month");
  const turn = addStep(to, next.step, next.hour);
  const until = OFFER_MONTHS && month > turn ? month : turn;
  const o: PeaceOffer = { by, since: to, until, terms, ...(ceasefire ? { ceasefire: true } : {}) };
  war.offers = [...(war.offers ?? []).filter((x) => x.by !== by), o];
  return o;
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
  for (let i = 0; i < applied.length; i++) {
    const c = applied[i];
    if (c.kind !== "plan-end" || c.type !== "peace" || c.target !== next.player || c.why !== "refused") continue;
    const plan = (next.plans ?? []).find((p) => p.id === c.plan);
    const war = next.wars.find((w) => w.id === plan?.war);
    if (!war || !inWar(war, c.by) || !inWar(war, next.player)) continue;
    // A peace history's calendar set (the ceasefire of 24 October 1973) is a ceasefire proposed on the line held, not a beaten side suing:
    // from a game as Egypt, "Israel asks Cairo for terms" in the second week of the October war.
    const ceasefire = Boolean(plan?.due);
    offer(next, war, c.by, "annex", ctx.to, ceasefire);
    applied[i] = { kind: "offer", war: war.id, name: war.name, by: c.by, terms: "annex", ...(ceasefire ? { ceasefire: true } : {}) };
  }

  const holders = holdingLand(next);
  const power = powers(next, landHolders(next));
  // Every country's occupied share, counted in one pass and again only once the loop has changed land or wars: whatever
  // changes them here (a homecoming, a peace sued for, a capitulation, a dissolution) records it in `applied`.
  let shares: Map<string, number> | undefined;
  let sharesAt = -1;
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
    if (!holders.has(tag) && homecoming(next, tag, applied)) holders.add(tag);
    // A government still on some of its land: home, cornered (CORNERED_SHARE) or in exile on a strip of it.
    const strip = holders.has(tag);
    if (strip) {
      const left = ctx.map ? 100 - occupied(tag, ctx.map) : 100;
      if (!c.exile) {
        const due = corneredDue(next, tag, left, ctx);
        if (!due) continue;
        const support = exileSupport(next, tag, holders, power, ctx.map);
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
    const support = exileSupport(next, tag, holders, power, ctx.map);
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
function corneredDue(next: GameState, tag: string, left: number, ctx: { to: string; map?: Record<string, MapRegion> | null }): "tenth" | "capital" | null {
  const c = next.countries[tag];
  if (!c || !ctx.map || !interstateWars(next, tag).length) {
    if (c) delete c.cornered;
    return null;
  }
  const capital = capitalOf(next, tag, ctx.map).id;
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
 * A cornered government with nobody to fight for it asks for peace on the winners' terms (the PM's W4): each enemy keeps
 * what it holds of its land, its wars with other states end, and what it still holds stays its own.
 */
function sueForPeace(next: GameState, tag: string, ctx: { to: string }, applied: AppliedChange[]): void {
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
  for (const w of wars) leaveWar(next, w, tag, applied);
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

/** Why the player may dictate the peace to an enemy, if it may: in exile, its will broken, most of its land lost, or a request for terms standing. */
export type DictateWhy = "exile" | "broken" | "collapsing" | "offer";

export function canDictate(state: GameState, war: War, enemy: string, reading: Reading = readState(state), holders = holdingLand(state)): DictateWhy | null {
  if (!inWar(war, state.player) || !otherSide(war, state.player).includes(enemy) || !state.countries[enemy] || state.countries[enemy].dormant) return null;
  if (war.offers?.some((o) => o.by === enemy)) return "offer";
  if (!holders.has(enemy)) return "exile";
  if ((reading.people.get(enemy)?.lost ?? 0) >= COLLAPSING) return "collapsing";
  if (enemy !== state.player && willToFight(state, enemy, null, reading) < BROKEN) return "broken";
  return null;
}

/** The will to fight at which a people refuses to give back what it holds of the enemy's land, and the span below it to a yes (engine/intentions.ts LINE_WILL). */
const HOLD_WILL = 60;
const HOLD_SPAN = 40;
/** How much more of the player's people the enemy must hold than it lost of its own to be ahead on the map. */
const AHEAD = 0.03;

/**
 * Whether the enemy takes the peace (or the truce) the player asks of it in their war, by the engine's dice cast before the
 * turn. An enemy the player may dictate to takes it; otherwise the war's strongest enemy weighs it as a government weighs any
 * peace offered to it (engine/intentions.ts peaceChance): a dove, a government turned inward or seeking peace itself more
 * readily, one losing its own land more readily still. A peace gives back what each holds of the other's land, so an enemy
 * ahead on the map gives its gains back only as its will to fight wanes – not while its people fight on. An enemy that began
 * the war counts as ahead until it falls behind on the map: it went to war for what a white peace does not give (the B live
 * run of 16 November: Germany, a week into its invasion of Poland, took a white peace by a chance of 0.31). Null where the
 * player is not in the war or has no enemy left. From the audit of 16 November: any war of the player ended when the answer
 * said so, the winner unasked.
 */
export function peaceAsked(state: GameState, war: War, reading: Reading = readState(state), holders = holdingLand(state), lost = lostShares(state)): { enemy: string; agrees: boolean; chance: number; beaten?: true } | null {
  if (!inWar(war, state.player)) return null;
  const enemies = otherSide(war, state.player).filter((t) => state.countries[t] && !state.countries[t].dormant);
  if (!enemies.length) return null;
  const beaten = enemies.find((t) => canDictate(state, war, t, reading, holders));
  if (beaten) return { enemy: beaten, agrees: true, chance: 1, beaten: true };
  const gdp = (t: string) => state.countries[t]?.economy?.gdp ?? 0;
  const enemy = [...enemies].sort((a, b) => gdp(b) - gdp(a) || a.localeCompare(b))[0];
  const course = state.countries[enemy].course;
  const own = (state.plans ?? []).some((p) => !p.end && p.kind === "peace" && p.by === enemy && p.war === war.id);
  const base = 0.25 + (1 - (course?.hawk ?? 50) / 100) * 0.4 + ((course?.reach ?? 50) < 35 ? 0.2 : 0) + (own ? 0.4 : 0);
  const mine = lost.get(state.player) ?? 0;
  const theirs = lost.get(enemy) ?? 0;
  const ahead = mine > theirs + AHEAD || (war.attackers.includes(enemy) && theirs <= mine + AHEAD);
  const chance = ahead
    ? Math.min(0.95, Math.max(0.02, base * Math.min(1, Math.max(0, (HOLD_WILL - willToFight(state, enemy, null, reading)) / HOLD_SPAN))))
    : Math.min(0.95, Math.max(0.05, base + (lost.get(enemy) ?? 0)));
  return { enemy, agrees: roll(state.seed ?? state.id, state.turn, `peace:asked:${war.id}`) < chance, chance };
}

/**
 * The player's peace with one enemy (peaceAsked) in a war of coalitions: the one whose side fights on without it leaves –
 * the beaten enemy; else the player, where its allies fight on (a separate peace, Russia's at Brest-Litovsk) – and the land
 * between the one who leaves and the side it fought goes back unless this turn's treaty annexed it. A player that fights
 * alone makes peace with the whole side: the strongest enemy answers for it (peaceAsked), and its allies follow it, as
 * Germany's three allies signed at Brest-Litovsk with it – Slovakia does not fight Poland on after Germany's peace. From the
 * B live run of 16 November: Poland's peace with Germany in September 1939 ended Britain's and France's war with Germany too.
 */
export function playerPeace(next: GameState, war: War, player: string, asked: { enemy: string; beaten?: true }, applied: AppliedChange[]): void {
  const live = next.wars.find((w) => w.id === war.id);
  if (!live) return;
  const fighting = (t: string) => Boolean(next.countries[t]) && !next.countries[t].dormant;
  const allies = (live.attackers.includes(player) ? live.attackers : live.defenders).filter((t) => t !== player && fighting(t));
  const leaver = asked.beaten ? asked.enemy : allies.length ? player : undefined;
  if (!leaver) {
    endWar(next, live, applied);
    return;
  }
  const foes = new Set(otherSide(live, leaver));
  separatePeace(next, (a, b) => (a === leaver && foes.has(b)) || (b === leaver && foes.has(a)));
  leaveWar(next, live, leaver, applied);
  if (next.wars.some((w) => w.id === live.id)) applied.push({ kind: "peace", war: live.id, name: live.name, sides: [player, asked.enemy] });
}

const wordSet = (words: string): ReadonlySet<string> => new Set(words.split(/\s+/).filter(Boolean));
/** Verbs of giving in, by who they need: an order or an infinitive stands bare; "we" is in the ending; or a subject is named. */
const YIELD_BARE = wordSet("surrender capitulate капитулировать сдаться сдатся сдаваться капітулювати здатися здатись здаватися");
const YIELD_WE = wordSet("капитулируем сдаемся сдадимся капітулюємо здаємося здаємось здамося");
const YIELD_NAMED = wordSet("surrenders capitulates surrendering capitulating капитулирует сдается капітулює");
const YIELD_NOUN = wordSet("surrender capitulation капитуляция капитуляцию капитуляции капітуляція капітуляцію капітуляції");
/** The orders that make a capitulation the government's own act: "announce our surrender", «подписать капитуляцию». */
const YIELD_ACT = wordSet("announce declare proclaim sign offer подписать подписываем объявить объявляем провозгласить заявить согласиться підписати підписуємо оголосити оголошуємо проголосити заявити погодитися");
/** Words that change nothing about who gives in or how. */
const PLAIN = wordSet(`please now then so just simply immediately finally today unconditionally fully completely formally officially peacefully at once ok okay honourably honorably
  немедленно сейчас сегодня срочно безоговорочно полностью просто официально пожалуйста наконец все уже тогда сразу
  негайно зараз сьогодні терміново беззастережно безумовно повністю офіційно будь ласка нарешті вже тоді одразу`);
/** The player's government as the subject, and what stands between it and the verb. */
const SUBJECT = wordSet("we we'll we're we've i our my government cabinet мы я наше наша нашей нашему правительство правительству кабинет ми наш нашого нашій уряд уряду кабінет");
const HOMELAND = wordSet("country nation state страна стране государство государству країна країні держава державі");
const HOMELAND_OURS = wordSet("our my наша нашей наше нашему нашій");
const BETWEEN = wordSet(`the will shall must should have has to are is am decided agree agreed ready want choose forced let us let's time that
  должны должно должна вынуждены вынуждено вынуждена готовы готово согласны решили решило решаем надо нужно придется пора время давайте будем хотим что
  мусимо мусить повинні повинен повинна змушені змушений готові готовий згодні вирішили вирішив треба потрібно доведеться час будемо хочемо що`);
/** The enemy without a name, as one gives in to it, and the pronouns that may stand for it. */
const THEM = wordSet("them him their his its им ими ними ему их его їм їхні їх нього йому його");
const FOE = wordSet(`enemy enemy's enemies invader invaders invader's aggressor aggressors aggressor's occupiers allies axis entente coalition victors
  врагу врагом врагам врагами врага противнику противником противника агрессору агрессором агрессора захватчикам захватчиками оккупантам оккупантами союзникам союзниками победителю победителям победителя вражеские
  ворогу ворогові ворогом ворогам ворогами ворога супротивнику супротивником супротивника противникові агресору агресором агресора загарбникам загарбниками окупантам окупантами союзниками переможцю переможця ворожі`);
const NEGATED = wordSet("no not never none nobody nothing не нет ни никогда никому ничего нікому ніколи ні немає нічого жодних");
const CONDITION = wordSet("if unless until when after если когда пока после якщо коли поки після доки щойно");
const OTHERWISE = wordSet("or или либо або чи");
const JOINED = wordSet("and but then и а но й і та але");
/** What is handed over instead of the war: a surrender of these is none of the country's. */
const HANDED = wordSet("weapons arms guns city town port province provinces region regions land territory territories island islands colony colonies fleet ships оружие город провинцию провинции области земли территории територію території зброю місто провінцію провінції");
/** The start of an order put to another: what follows it in the sentence is asked of that other. */
const ASKED = /^(?:demand|requir|insist|force$|forced$|forcing$|mak|compel|tell|ask|call|urg|expect|wait|order|convinc|persuad|press|warn|offer|propos|threat|command|треб|потреб|застав|принуд|вынуд|прика|сказ|передат|призв|призыв|прос|попрос|ждать|ждем|убед|предлож|вимаг|змус|примус|нака|закли|чека|перекон|запропон)/;
/** Orders that end the fighting, after which a bare "surrender" is still the government's own. */
const ENDING = /^(?:stop|cease|end$|halt|lay$|withdraw|recall|retreat|pull|disband|evacuat|прекра|останов|законч|слож|отвест|отозв|отступ|вывест|распуст|эвак|припин|зупин|закінч|склас|відвест|відклик|відступ|вивест|розпуст|евак)/;
const TELLING = /^(?:announc|declar|tell|inform|notif|сообщ|объяв|заяв|повідом|оголос)/;
const TOLD = wordSet("that to the world people them him enemy allies all что миру народу врагу противнику всем що світу ворогу всім");
/** Peoples, capitals and short names of the powers, which the names of their countries do not cover (names). */
const CALLED: Record<string, RegExp> = {
  germany: /^(?:german|nazi|reich|berlin|нацист|рейх|берлин|немц|немец|берлін|німц|німец|німеч|герман|фрн$|фрг$)/,
  ussr: /^(?:ussr$|soviet|moscow|kremlin|совет|москв|кремл|радян|ссср$|срср$)/,
  russia: /^(?:moscow|kremlin|москв|кремл|русск)/,
  usa: /^(?:usa$|america|washington|сша$|америк|вашингтон)/,
  uk: /^(?:uk$|brit|великобр|london|англи|англі|брит|лондон)/,
  france: /^(?:french|paris|франц|париж)/,
  japan: /^(?:japan|tokyo|япон|токио|токіо)/,
  china: /^(?:chinese|beijing|peking|китай|пекин|пекін|кнр$)/,
  italy: /^(?:italian|rome$|итал|рим$|риму$|римом$|італ)/,
};
/** Terms that are a deal's, not a war's. */
const DEALING = /^(?:loan|credit|deal|trad|contract|grain|gas$|oil$|price|leas|bank|imf|кредит|займ|сделк|торг|контракт|зерн|газ|нефт|цен|аренд|банк|мвф|позик|угод|наф|цін|оренд)/;
const TERMS = wordSet("terms условия умови");
const TAKING = wordSet("accept accepts accepting принять принимаем примем прийняти приймаємо приймемо");
/** Whose or what terms end a war: the enemy's (FOE), or those of peace, of a surrender, of an ultimatum. */
const OF_PEACE = wordSet("peace surrender capitulation ultimatum armistice treaty of for the a an all harsh hard any мира мирные мирного капитуляции сдачи ультиматума перемирия договора миру мирні капітуляції здачі ультиматуму перемир'я договору");

interface OrderWord {
  raw: string;
  low: string;
}

/**
 * The enemies an order gives in to, or null where it gives in to nobody. Giving in ends a war for good, and an order not
 * read as one costs a turn, so this lists what gives in, not what does not (PM, 21 December 2026): the player's own
 * government surrenders or capitulates – a bare order, or "we", "our government", the country's name before the verb – or it
 * accepts terms that are the enemy's or a peace's. Read clause by clause: "Demand Germany's surrender", "We will never
 * surrender", "Order the militias to surrender their weapons" and "Accept the terms of the IMF loan" give nothing in.
 * `foe` and `own` tell whether a text names an enemy, or the player's country.
 */
export function givesIn(order: string, foe: (text: string) => boolean, own: (text: string) => boolean): string[] {
  const out: string[] = [];
  // Words quoted are another's, unless the whole order is; "U.S." is one word.
  const text = order
    .trim()
    .replace(/^["«“„']+([^"«»“”„]*)["»”“']+[.!]*$/u, "$1")
    .replace(/["«“„][^"»”“]*["»”“]/gu, " , ")
    .replace(/(?:\p{L}\.){2,}/gu, (m) => m.replaceAll(".", ""));
  for (const sentence of text.match(/[^.!?;\n]+[.!?;\n]*/gu) ?? []) {
    if (sentence.includes("?")) continue;
    // The clauses of the sentence, each with the word or mark that joins it to the one before.
    const clauses: { words: OrderWord[]; by: string }[] = [{ words: [], by: "" }];
    for (const m of sentence.matchAll(/[\p{L}\p{N}]+(?:['’ʼ-][\p{L}\p{N}]+)*|[,:()–—]|\s-\s/gu)) {
      const raw = m[0];
      const low = raw.toLowerCase().replaceAll("ё", "е").replace(/[’ʼ]/g, "'");
      const mark = !/[\p{L}\p{N}]/u.test(raw);
      if (mark || JOINED.has(low) || OTHERWISE.has(low)) {
        const last = clauses[clauses.length - 1];
        // A comma before "or" is one join, the word's.
        if (!last.words.length) last.by = mark ? last.by : low;
        else clauses.push({ words: [], by: low });
      } else clauses[clauses.length - 1].words.push({ raw, low });
    }
    if (clauses.some((c) => c.words.some((w) => CONDITION.has(w.low)))) continue;
    clauses.forEach((c, i) => {
      const next = clauses[i + 1];
      // "Surrender or die" is said to another; "Surrender – never" is a refusal.
      if (next && (OTHERWISE.has(next.by) || /^(?:never|no|никогда|нет|ніколи|ні)$/.test(next.words[0]?.low ?? ""))) return;
      const how = clauseYields(c.words, foe, own);
      if (!how) return;
      if (how !== "own") {
        // A verb with no subject is this government's only where nothing before it in the sentence puts it to another.
        const before = clauses.slice(0, i).filter((x) => x.words.length);
        if (before.some((x) => x.words.some((w) => NEGATED.has(w.low) || ASKED.test(w.low)))) return;
        // "They" are the enemy where the sentence opens with them, or has spoken of the war or of the enemy.
        if (how === "them" && before.length && !before.some((x) => x.words.some((w) => FOE.has(w.low) || /^(?:war$|fight|войн|війн)/.test(w.low)) || foe(x.words.map((w) => w.raw).join(" ")))) return;
        if (how === "bare" && (c.by === ":" || !before.every((x) => ENDING.test(x.words[0].low) || x.words.every((w) => PLAIN.has(w.low))))) return;
      }
      out.push(c.words.map((w) => w.raw).join(" ") + (next?.words.length === 1 ? ` ${next.words[0].raw}` : ""));
    });
  }
  return out;
}

/** How a clause gives in: with the player's side as its subject, to an enemy it names or to "them", or by a bare verb; null where it does not. */
function clauseYields(words: readonly OrderWord[], foe: (text: string) => boolean, own: (text: string) => boolean): "own" | "to" | "them" | "bare" | null {
  const raw = (list: readonly OrderWord[]) => list.map((w) => w.raw).join(" ");
  if (words.some((w) => NEGATED.has(w.low))) return null;
  /** Whether the words before the verb leave it to the player's government, and whether they name it. */
  const lead = (head: readonly OrderWord[]): "own" | "bare" | null => {
    let rest = head;
    // "Tell Germany that we surrender": who is told is not who gives in.
    const we = rest.findIndex((w) => SUBJECT.has(w.low));
    if (we > 0 && TELLING.test(rest[0].low)) {
      const told = rest.slice(1, we).filter((w) => !TOLD.has(w.low));
      if (told.length && !(told.length <= 3 && foe(raw(told)))) return null;
      rest = rest.slice(we);
    }
    const others = rest.filter((w) => !SUBJECT.has(w.low) && !BETWEEN.has(w.low) && !PLAIN.has(w.low) && !HOMELAND.has(w.low));
    if (rest.some((w) => HOMELAND.has(w.low)) && !rest.some((w) => HOMELAND_OURS.has(w.low))) return null;
    // The country's name and nothing else: without any word of it the name is gone ("the Polish garrison" is not Poland).
    if (others.length) return others.length <= 4 && own(raw(others)) && !foe(raw(others)) && others.every((w) => !own(raw(others.filter((x) => x !== w)))) ? "own" : null;
    return rest.some((w) => SUBJECT.has(w.low)) ? "own" : "bare";
  };
  /** Whether what follows the verb is the enemy, a reason or nothing at all. */
  const toFoe = (list: readonly OrderWord[]) =>
    !list.length || list.length > 8 || list.some((w) => /^(?:in|в|у|за|до|під|под)$/.test(w.low)) ? null : list.some((w) => FOE.has(w.low)) || foe(raw(list)) ? "to" : list.some((w) => THEM.has(w.low)) ? "them" : null;
  const tail = (after: readonly OrderWord[], dative: boolean): "to" | "them" | "bare" | null => {
    const rest = after.filter((w) => !PLAIN.has(w.low));
    if (!rest.length) return "bare";
    if (rest.some((w) => HANDED.has(w.low))) return null;
    const [first, second] = [rest[0].low, rest[1]?.low ?? ""];
    if ((first === "without" || first === "без") && rest.length <= 4) return "bare";
    if (first === "to" && /^(?:save|avoid|spare|end|stop|prevent|protect)$/.test(second)) return "bare";
    if (first === "to" || first === "перед" || (first === "on" && rest.some((w) => TERMS.has(w.low))) || (first === "на" && /^(?:условиях|милость|умовах|ласку)$/.test(second))) return toFoe(rest.slice(1));
    return dative ? toFoe(rest) : null;
  };
  const joined = (head: "own" | "bare" | null, after: "to" | "them" | "bare" | null) => (head && after ? (head === "own" ? "own" : after) : null);

  for (let i = 0; i < words.length; i++) {
    const { low } = words[i];
    const giveIn = (low === "give" || low === "gives" || low === "giving") && words[i + 1]?.low === "in";
    const bare = YIELD_BARE.has(low) || (giveIn && low === "give");
    const named = YIELD_NAMED.has(low) || (giveIn && low !== "give");
    if (bare || named || YIELD_WE.has(low)) {
      const head = lead(words.slice(0, i));
      const after = tail(words.slice(i + (giveIn ? 2 : 1)), /^(?:сда|зда)/.test(low));
      // "The surrender" is a thing, and a verb in the third person needs its subject.
      const article = i > 0 && /^(?:the|our|my)$/.test(words[i - 1].low);
      const by = YIELD_WE.has(low) && head ? "own" : named && head !== "own" ? null : head;
      const how = article ? null : joined(by, after);
      if (how) return how;
    }
    if (YIELD_NOUN.has(low)) {
      // "Announce our surrender", «подписать капитуляцию», «капитуляция перед Германией»; "the surrender of Germany" is not.
      const act = words.findIndex((w) => YIELD_ACT.has(w.low));
      const dets = words.slice(act + 1, i).map((w) => w.low);
      const ours = dets.some((w) => /^(?:our|нашу|нашей|нашої|свою|своей|свій)$/.test(w));
      const plain = dets.every((w) => /^(?:our|a|an|unconditional|full|total|formal|о|об|на|про|нашу|нашей|нашої|свою|своей|безоговорочную|безоговорочной|полную|полной|беззастережну|безумовну|повну)$/.test(w));
      if (act < 0 ? i === 0 && !YIELD_BARE.has(low) : act < i && plain && (words[act].low !== "offer" || ours)) {
        const how = joined(lead(words.slice(0, Math.max(0, act))), tail(words.slice(i + 1), false));
        if (how) return how;
      }
    }
    if (TAKING.has(low)) {
      const at = words.findIndex((w, j) => j > i && TERMS.has(w.low));
      const head = lead(words.slice(0, i));
      if (at < 0 || !head) continue;
      const about = words.filter((w, j) => j > i && j !== at && !PLAIN.has(w.low));
      const others = about.filter((w) => !OF_PEACE.has(w.low) && !FOE.has(w.low) && !THEM.has(w.low));
      const enemy = others.length > 0 && others.length <= 4 && foe(raw(others));
      const peace = about.some((w) => /^(?:peace|surrender|capitulation|ultimatum|armistice|мир|капитул|сдач|ультимат|перемир|капітул|здач)/.test(w.low));
      const surrender = about.some((w) => /^(?:surrender|capitul|капитул|сдач|капітул|здач)/.test(w.low));
      // The terms of Germany's surrender are the ones it signs.
      if (others.some((w) => DEALING.test(w.low)) || (others.length > 0 && !enemy) || (enemy && surrender)) continue;
      const whose = enemy || about.some((w) => FOE.has(w.low)) ? "to" : about.some((w) => THEM.has(w.low)) ? "them" : peace ? "bare" : null;
      if (whose) return head === "own" ? "own" : whose;
    }
  }
  return null;
}

/** Whether a text names a country: by its names (`names`), by a name too short for them (США, КНР), or as its people and its capital are called. */
function callsIt(state: GameState, text: string, tag: string, names: (text: string, tag: string) => boolean): boolean {
  if (names(text, tag)) return true;
  const split = (x: string) => x.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const words = split(text);
  const low = words.map((w) => w.toLowerCase().replaceAll("ё", "е"));
  const name = state.countries[tag]?.name;
  const short = (typeof name === "string" ? [name] : Object.values(name ?? {})).map((n) => split(String(n).toLowerCase())).some((n) => n.length > 0 && n.every((w) => w.length < 4 && low.includes(w)));
  if (short || (tag === "usa" && words.includes("US"))) return true;
  if (CALLED[tag] && low.some((w) => CALLED[tag].test(w))) return true;
  return low.some((w) => /^(?:rebel|insurg|повстан|мятеж|бунт|заколот)/.test(w)) && (state.civilWars ?? []).some((c) => !c.end && c.rebels === tag);
}

/**
 * The player's wars its orders give up in (givesIn): a peace on the enemy's terms, which the enemy always takes (yieldWar). An
 * order to give in names the enemy where the player fights several wars, and needs none where it fights one. From the PM's guardrail of
 * 16 November: since a peace now needs the enemy's word (peaceAsked), the player can always end a war by yielding. None in the
 * tutorial's written weeks, whose story has the country fight on and answers a surrender with a refusal (engine/tutorial.ts
 * scriptedNow): the yield ended the war there under the written story.
 */
export function capitulations(state: GameState, orders: readonly string[], names: (text: string, tag: string) => boolean): War[] {
  if (state.variant === TUTORIAL_START.variant && state.turn <= SCRIPTED_TURNS.length) return [];
  const mine = state.wars.filter((w) => inWar(w, state.player));
  if (!mine.length) return [];
  const calls = (text: string, tag: string) => callsIt(state, text, tag, names);
  const enemies = [...new Set(mine.flatMap((w) => otherSide(w, state.player)))];
  const said = orders.flatMap((o) => givesIn(o, (text) => enemies.some((t) => calls(text, t)), (text) => calls(text, state.player)));
  if (!said.length) return [];
  if (mine.length === 1) return mine;
  return mine.filter((w) => otherSide(w, state.player).some((t) => said.some((clause) => calls(clause, t))));
}

/**
 * The player gives in: what the war's enemies hold of its land they keep (annexHeld), and the player leaves the war – which
 * ends it if the player fought alone, while allies who fight on go on without it (leaveWar).
 */
export function yieldWar(next: GameState, war: War, tag: string, applied: AppliedChange[]): void {
  const live = next.wars.find((w) => w.id === war.id);
  if (!live || !inWar(live, tag)) return;
  annexHeld(next, tag, new Set(otherSide(live, tag)), applied);
  leaveWar(next, live, tag, applied);
  if (next.wars.some((w) => w.id === live.id)) applied.push({ kind: "peace", war: live.id, name: live.name, sides: [tag] });
}

/** The enemies the player may dictate the peace to now, by war. */
export function dictable(state: GameState): { war: War; enemy: string; why: DictateWhy }[] {
  const reading = readState(state);
  const holders = holdingLand(state);
  const out: { war: War; enemy: string; why: DictateWhy }[] = [];
  for (const w of state.wars) {
    if (!inWar(w, state.player)) continue;
    for (const e of otherSide(w, state.player)) {
      const why = canDictate(state, w, e, reading, holders);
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
): { terms: PeaceTermsEntry[]; dropped: number } {
  const reading = readState(state);
  const holders = holdingLand(state);
  const out: PeaceTermsEntry[] = [];
  let dropped = 0;
  for (const t of raw) {
    const war = findWar(t.war) ?? state.wars.find((w) => inWar(w, t.with) && otherSide(w, state.player).includes(t.with));
    if (!war || out.some((x) => x.with === t.with) || !canDictate(state, war, t.with, reading, holders)) {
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

/** Hooks for the peace on terms: setting up a government (engine/provisional.ts). */
export interface TermsHooks {
  setUp: (next: GameState, entry: { country: string; by: string; name?: string; leader?: string; land: "now" | "gradual" }, ctx: { turn: number; to: string }, applied: AppliedChange[]) => string | null;
}

/**
 * The player's peace with one enemy on the terms it dictated: the enemy
 * leaves the war (a side with nobody left ends it) and the terms take
 * effect – the land the player's side holds annexed, a government set up in
 * it, or given back, with the enemy disarmed or paying reparations.
 */
export function applyPeaceTerms(next: GameState, t: PeaceTermsEntry, ctx: { turn: number; to: string }, applied: AppliedChange[], hooks: TermsHooks): void {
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
  leaveWar(next, war, t.with, applied);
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

export type EndKind = "terms" | "exile" | "will" | "land" | "allies" | "none";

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
    const o = owned.get(t);
    const lost = o?.owns ? 1 - o.holds / o.owns : 0;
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
    const offer = war.offers?.find((o) => side.includes(o.by));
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
    if (s.offer) ends.push({ kind: "terms", side: s.side, tag: s.offer.by, near: 0.95 });
    if (s.exile) {
      const months = s.exile.months;
      ends.push({ kind: "exile", side: s.side, tag: s.exile.tag, near: months === undefined ? 0.1 : clamp(1 - months / 24, 0.3, 0.98), ...(months !== undefined ? { value: months } : {}) });
    }
    if (s.principal !== state.player && s.state !== "exile") ends.push({ kind: "will", side: s.side, tag: s.principal, near: clamp(1 - (s.will - BROKEN) / 50, 0, 0.97), value: Math.max(0, s.will - BROKEN) });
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
    return `${s.side === "attackers" ? "A" : "D"} ${s.state} (${lead} will ${Math.round(s.will)}, holds ${s.holds} of ${s.owns} own provinces)`;
  };
  const end = (e: WarEnd) => {
    switch (e.kind) {
      case "terms":
        return `${name(e.tag)} has asked for terms`;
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

/** The player's peace on terms for the game master: the enemies it may dictate to and the requests for terms that stand. */
export function describeSettlement(state: GameState): string[] {
  const list = dictable(state);
  const name = (t: string) => `${en(state.countries[t]?.name ?? t)} [${t}]`;
  const lines: string[] = [];
  // The enemy's answer to a peace the orders may ask, decided before the turn: the story tells it as it is.
  const reading = readState(state);
  const holders = holdingLand(state);
  const lost = lostShares(state);
  const asked = state.wars.flatMap((w) => {
    const a = list.some((d) => d.war.id === w.id) ? null : peaceAsked(state, w, reading, holders, lost);
    return a ? [`- ${name(a.enemy)} in ${w.id}: ${a.agrees ? "would take a peace or a truce" : "refuses a peace or a truce – the war goes on"}`] : [];
  });
  if (asked.length)
    lines.push(
      "",
      `PEACE ASKED OF THE ENEMY (the engine's, already decided: if the orders ask for peace or a truce in a war below, this is the enemy's answer; give "warsEnded" or "truces" only where it would take it, and tell a refusal as a refusal. In a war of several on a side the peace is the player's and that enemy's alone: the player leaves the war while its allies fight on; where the player fights alone, the war ends for the enemy's whole side, its allies following it – the engine does it; tell it so):`,
      ...asked,
      `- Orders that give in (the player's own government surrenders, capitulates or accepts the enemy's terms; with several wars, in the one whose enemy the order names) the enemy always takes: the player is out of the war (allies may fight on) and the enemy keeps the player's land it holds – the engine does it, leave it out of "warsEnded"; tell it as a capitulation. No other order gives in: one that demands or accepts another's surrender, refuses to surrender, has units give up their weapons or takes a loan's or a deal's terms leaves the war going on.`,
    );
  if (!list.length) return lines;
  const why: Record<DictateWhy, string> = { exile: "its government holds no land", broken: "its will to fight has broken", collapsing: "most of its land is lost", offer: "it has asked for terms" };
  return [
    ...lines,
    "",
    `TERMS THE PLAYER MAY DICTATE (if the orders make peace with one of these, give it in "peaceTerms": ${PEACE_TERMS.join("|")}; the engine applies them):`,
    ...list.map((d) => {
      const o = d.war.offers?.find((x) => x.by === d.enemy);
      return `- ${name(d.enemy)} in ${d.war.id}: ${o?.ceasefire ? "it has proposed a ceasefire on the line held – not beaten, and it will not take harsher terms" : why[d.why]}${o ? ` (since ${o.since}, until ${o.until})` : ""}; ${disarmLine(state, d.enemy, reading)}`;
    }),
  ];
}
