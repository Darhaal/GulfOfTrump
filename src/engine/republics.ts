import { z } from "zod";
import { addYears, yearsBetween } from "./abroad";
import { addStep, advance, turnDays } from "./calendar";
import { fixed, roll } from "./dice";
import { dealCeiling, STEP_YEARS } from "./economy";
import { weekShare } from "./turnTime";
import { governs } from "./figures";
import { peopleIn } from "./population";
import { REPUBLIC_SEEDS, type RepublicSeed } from "./scenarios/unions";
import { en } from "./text";
import type { UnionChoice } from "./decisions";
import { UNION_OFFERS } from "./types";
import type { AppliedChange, GameState, MapRegion, RepublicChange, RepublicStage, UnionMovements, UnionOffer, UnionRepublic } from "./types";
import { isUnionRepublic, nationOf, splitByNations } from "./union";
import { clamp, round1 } from "./num";

/**
 * A union of many nations comes apart, or holds, by its republics' national
 * movements – in both modes, whoever plays. Each republic's movement grows
 * with the centre's weakness (an economy falling and prices running away, a
 * state that no longer holds together, a war, republics already gone), with
 * its own nation's strength, and with every republic that has left or
 * declared before it – the largest nation most of all, which sees no union
 * worth keeping once the others go. It climbs to sovereignty, then to a
 * declaration of independence with a day to leave (a referendum, talks); on
 * that day the republic leaves with its own land and its part of the army
 * (engine/union.ts leaveUnion), and when the largest nation leaves the union
 * is no more: every republic takes its land and the largest the rest
 * (splitByNations, inheritUnion).
 *
 * The centre can hold the union, but only by reform, and only in time: a new
 * union treaty (a federation of sovereign republics) or a confederation (the
 * republics keep most powers) satisfies the moderate republics in proportion
 * to how moderate they are – the talks take months, and a republic that has
 * declared signs only once its people's push falls well back; economic reform
 * gives hope after half a year and costs before; letting the most determined
 * republics go takes their pull off the rest. Force holds a republic for a
 * period at best, and the outrage it leaves pushes every republic further
 * and weakens the centre: a crackdown alone hastens the end.
 *
 * In the historical mode each republic's movement leans toward history's
 * days (scenarios/unions.ts) – its declaration and its leaving – a little
 * earlier when the centre is weaker than history's and later when stronger,
 * and the centre's reforms push back on it as in the free mode; a republic
 * history kept in the union stays unless the centre all but collapses.
 *
 * Everything is decided by seeded dice from the state before the turn
 * (castUnions), so the game master is told what the period brings and the
 * browser that applies the turn comes to the same. The land moves as the
 * union's own transfers (unionTransfers) through the same path a line of the
 * game master takes.
 */

/**
 * A drift's value to a thousandth, so a short turn's small step is kept rather than rounded away each turn: one week, seven
 * days and twenty-eight turns of six hours move it alike (the PM's review of 19 November).
 */
const thousandth = (value: number) => Math.round(value * 1000) / 1000;
const addDays = (date: string, days: number) => addYears(date, days / 365.25);

/** Push at which a republic declares its sovereignty, and its independence. */
export const SOVEREIGNTY = 40;
export const DECLARE = 70;
/** A republic that declared leaves on its day while its people push at least this hard; below WITHDRAW it takes the declaration back. */
const LEAVE = 60;
const WITHDRAW = 55;
/**
 * How uncertain the talks' end is: a republic signs by a chance that is even with the whole offer weighed at its bar
 * (WITHDRAW, or DECLARE for one that has not declared), and falls off over SIGN_SPREAD points of push either side – three
 * in four four points under it, one in four four points over. From the PM's probe of 16 November: decided at a sharp
 * line, a confederation and reform saved the Union in six games of eight, by Ukraine's signature a point under it.
 */
const SIGN_SPREAD = 4;
/**
 * How much of the whole offer a republic counts on at the talks' end: half of it on paper, the rest as far as the centre
 * can keep its word (keepOf) – an offer from a centre in collapse is worth half. From the same probe: a centre at a
 * weakness of 0.6 won Ukraine's signature as surely as a sound one.
 */
const TRUSTED = (keep: number) => 0.5 + 0.5 * keep;
/** Nationalism of a republic the calendar does not know. */
const NATIONALISM = 0.5;
/**
 * The share of a union's people that must be gone before its core nation – the most people of several republics – declares
 * independence of its own: Russia declared nothing in August 1991 and ended the Union in December, once Ukraine had gone.
 * Less after the centre's force, nothing once the outrage reaches CORE_OUTRAGE: its own leaders turn on a centre that sheds
 * blood (Yeltsin on the tank in August 1991, his pact with the Baltic states after Vilnius in January).
 */
const CORE_GONE = 0.1;
const CORE_OUTRAGE = 40;
/**
 * How hard the outrage at the centre's force pushes a republic, a point of push for a point of outrage: the others' fear
 * and anger a third, the core nation's whole – it is its own army and its own leaders the centre spends. From the live run
 * of 16 November: at a third the core waited out a force campaign, and the Union ended later than under a passive centre.
 */
const OUTRAGE_PUSH = 0.3;
const CORE_OUTRAGE_PUSH = 1;
/**
 * The core nation's terms – Yeltsin's in 1991: Russia's own budget and taxes, its laws above the union's, its resources –
 * accepted by the player's centre. While the centre holds together and sheds no blood (dealHold) they are worth
 * DEAL_WORTH points of the core's push, the core waits for DEAL_GONE of the union's people to go instead of CORE_GONE, and
 * a union without its second nation is still worth keeping to it ("no union without Ukraine" weighs DEAL_SPLIT, not 3.5);
 * all of it fades back as the centre fails, so a centre in collapse keeps the core no longer than without the terms.
 * The price: DEAL_REVENUE of the centre's revenue, the core's taxes its own for as long as the terms stand (holdDealRevenue),
 * and a grip looser by DEAL_GRIP.
 * From the Junior's live run of 16 November: a confederation, reform and four republics let go, Ukraine gone before the
 * talks ended, and Russia refused and ended the Union – the lever history's centre had, and the game lacked.
 */
const DEAL_WORTH = 30;
const DEAL_GONE = 0.3;
const DEAL_SPLIT = 1.5;
const DEAL_REVENUE = 0.25;
const DEAL_GRIP = 0.04;
/** The share of the union's people gone at which the core's terms hold it no longer: a union with little more than the core left is not worth its taxes to it. */
const DEAL_LOST = 0.6;
/**
 * How far the core's terms still hold it, 0–1: wholly while the centre's weakness is below half, nothing as it collapses,
 * once its outrage reaches CORE_OUTRAGE, or once DEAL_LOST of the union's people have gone. From the PM's order of
 * 16 November: the terms alone kept five Unions of five for a year, too sure for a centre in crisis.
 */
const dealHold = (weakness: number, outrage: number, gone: number) => clamp((1 - weakness) / 0.5, 0, 1) * Math.max(0, 1 - outrage / CORE_OUTRAGE) * clamp(1 - gone / DEAL_LOST, 0, 1);
/**
 * The centre's revenue under its core nation's terms, held to the share of its output it kept when it accepted them: the
 * core's taxes stay the core's, whatever the game master's figure or a tax order says. A save from before the share was kept
 * takes the share it has now. From the PM's review of 16 November: the terms cost a quarter of the revenue once, and the
 * next turn's figure or an order to raise taxes brought it back, so the terms bought the core's push for one turn's money.
 */
export function holdDealRevenue(next: GameState): void {
  const u = next.unions?.find((x) => x.union === next.player && x.deal && !x.end);
  const c = u && next.countries[u.union];
  const e = c?.economy;
  if (!u || !c || !e || e.gdp <= 0) return;
  const take = dealCeiling(next, u.union);
  if (take === undefined) return;
  if (u.dealTake === undefined) next.unions = next.unions!.map((x) => (x === u ? { ...x, dealTake: take } : x));
  const ceiling = Math.round(e.gdp * take * 100) / 100;
  if (e.budget.revenue > ceiling) next.countries[u.union] = { ...c, economy: { ...e, budget: { ...e.budget, revenue: ceiling } } };
}

/** A union's core nation: the most people of more than two republics. */
const coreOf = (u: Pick<UnionMovements, "republics">) => (u.republics.length > 2 ? [...u.republics].sort((a, b) => b.people - a.people || a.tag.localeCompare(b.tag))[0] : undefined);

const historical = (state: Pick<GameState, "mode">) => state.mode === "historical";

/**
 * Whether a centre has gone its own way from history's: offered a confederation instead of the new union treaty, begun the
 * economic reform, or accepted its core nation's terms – none of which history's Soviet centre did. The player's centre that
 * has is no longer bound by history's days of declaration in the historical mode: its republics follow their push as in the
 * free mode. From the PM's re-probe of 16 November: on 12 August 1991, a week before a coup that had not happened, a centre
 * with all three still lost Ukraine on history's 24 August.
 */
const ownWay = (u: Pick<UnionMovements, "offer" | "reform" | "deal">) => u.offer?.kind === "confederation" || Boolean(u.reform) || Boolean(u.deal);

/** The calendar's word on a republic, for the game's date. */
function seedOf(state: Pick<GameState, "scenarioId">, tag: string): RepublicSeed | undefined {
  return REPUBLIC_SEEDS[state.scenarioId]?.find((s) => s.tag === tag);
}

export const nationalismOf = (state: Pick<GameState, "scenarioId">, tag: string) => seedOf(state, tag)?.nationalism ?? NATIONALISM;

/** The map the engine reads the unions from. */
export interface UnionMap {
  regions: Record<string, MapRegion>;
}

/** Every union of many nations on the map, with its republics still waiting without land and their people, thousands. */
function findUnions(state: GameState, map: UnionMap): Map<string, Map<string, number>> {
  const out = new Map<string, Map<string, number>>();
  const waiting = new Set(Object.keys(state.countries).filter((tag) => state.countries[tag].dormant && isUnionRepublic(state.countries[tag])));
  if (!waiting.size) return out;
  const nations = new Map<string, Map<string, number>>();
  for (const [id, r] of Object.entries(state.regions)) {
    const tag = nationOf(state.countries, map.regions[id]);
    if (!tag || tag === r.owner) continue;
    const of = nations.get(r.owner) ?? nations.set(r.owner, new Map()).get(r.owner)!;
    of.set(tag, (of.get(tag) ?? 0) + peopleIn(r, map.regions[id]));
  }
  for (const [owner, of] of nations) {
    if (of.size < 2 || state.countries[owner]?.dormant) continue;
    const republics = new Map([...of].filter(([tag]) => waiting.has(tag)));
    if (republics.size) out.set(owner, republics);
  }
  return out;
}

/** A republic's record on the day the game first reads it: its movement by its nation's strength, a declaration history made before stands. */
function startRepublic(state: GameState, tag: string, people: number): UnionRepublic {
  const seed = seedOf(state, tag);
  const spread = (fixed(`republic:${state.seed ?? state.id}:${tag}`) - 0.5) * 10;
  const declared = Boolean(seed?.declared && seed.declared < state.date);
  // A republic history found at the brink on the start's day starts at the push its seed gives that start (on 19 August
  // 1991 the coup had put Ukraine five days from its declaration). Any other that history saw declare after the day had
  // not declared: it stands below the bar – on 12 August Ukraine was a sovereign republic weighing the Union Treaty – and
  // the game's dice and the centre's course decide from there. From the PM's review: a fixed window of days decided this.
  const given = seed?.start?.[state.date];
  const pressure = round1(
    given !== undefined
      ? clamp(given + spread, 5, 100)
      : Math.min(clamp(30 + 60 * (seed?.nationalism ?? NATIONALISM) + spread, 5, 95), seed?.declared && !declared ? DECLARE - 5 : 100),
  );
  const stage: RepublicStage = declared ? "independence" : pressure >= SOVEREIGNTY ? "sovereignty" : "union";
  const due = declared ? leaveDay(state, seed, state.date, "start") : undefined;
  return { tag, people: Math.round(people), pressure: declared ? Math.max(pressure, DECLARE) : pressure, stage, since: state.date, ...(due ? { due } : {}) };
}

/**
 * The day a republic that declares leaves: history's in the historical mode, moved a little by the game's dice; else a
 * referendum and talks some months away – weeks for the largest nation, which has no one to ask.
 */
function leaveDay(state: Pick<GameState, "seed" | "id" | "mode" | "date">, seed: RepublicSeed | undefined, declared: string, key: string, largest = false): string {
  const dice = fixed(`republic-day:${state.seed ?? state.id}:${seed?.tag ?? key}:${declared}`);
  if (historical(state) && seed?.left) {
    const day = addDays(seed.left, Math.round((dice - 0.4) * 20));
    return day > declared ? day : addDays(declared, 7);
  }
  return addDays(declared, largest ? 14 + dice * 21 : 30 + dice * 60);
}

/** The unions of a game: as the save keeps them, else read from the map (a new game's first turn, a save from before them). */
export function unionsOf(state: GameState, map: UnionMap | null): UnionMovements[] {
  if (state.unions || !map) return state.unions ?? [];
  const list: UnionMovements[] = [];
  for (const [union, republics] of findUnions(state, map)) {
    list.push({ union, outrage: 0, republics: [...republics].sort((a, b) => a[0].localeCompare(b[0])).map(([tag, people]) => startRepublic(state, tag, people)) });
  }
  // On the game's first turn the centre's weakness that day is kept: history's days are reckoned from it (castUnions).
  if (state.turn === 1) for (const u of list) u.weaknessTrend = u.startWeakness = Math.round(centreWeakness(state, u) * 1000) / 1000;
  return list;
}

/** What prices take of a centre's strength: a fifth by 90% a year, on by the order of magnitude to two fifths at 900% (PM's R6). */
const pricesWeakness = (inflation: number) => (inflation <= 90 ? clamp((inflation - 10) / 400, 0, 0.2) : Math.min(0.4, 0.2 + 0.2 * Math.log10(inflation / 90)));

/** How weak a union's centre is, 0–1: its economy (a reform's first cost is there, in the prices it frees), its order, a war, the republics gone; a confederation's looser grip, force's lost legitimacy. */
export function centreWeakness(state: GameState, u: UnionMovements): number {
  const c = state.countries[u.union];
  if (!c) return 1;
  const e = c.economy;
  const economy = e ? clamp(-e.growth / 30, 0, 0.3) + pricesWeakness(e.inflation) : 0.2;
  const order = u.union === state.player ? clamp(((state.politics?.unrest ?? 40) - 30) / 100, 0, 0.3) : clamp((60 - (c.domestic?.stability ?? 50)) / 100, 0, 0.3);
  const all = u.republics.reduce((n, r) => n + r.people, 0) || 1;
  const gone = u.republics.filter((r) => r.end).reduce((n, r) => n + r.people, 0) / all;
  const republics = new Set(u.republics.map((r) => r.tag));
  // A war abroad, not a rising on its own land: history's days already hold those (Chechnya's of the autumn of 1991).
  const risings = new Set((state.civilWars ?? []).filter((cw) => !cw.end && cw.of === u.union).map((cw) => cw.war));
  const war = state.wars.some((w) => {
    if (risings.has(w.id)) return false;
    const sides = [...w.attackers, ...w.defenders];
    return sides.includes(u.union) && sides.some((t) => t !== u.union && !republics.has(t) && !state.countries[t]?.dormant);
  });
  const released = Math.min(0.1, 0.03 * u.republics.filter((r) => r.released && !r.end).length);
  return clamp(economy + order + 0.5 * gone + (war ? 0.1 : 0) + (u.offer?.kind === "confederation" ? 0.08 : 0) + (u.deal ? DEAL_GRIP : 0) + u.outrage / 400 - released, 0, 1);
}

/**
 * History's day for a union's republic – its declaration or its leaving – moved by how much weaker or stronger the centre is
 * than history's: 0.6, or the centre's on the game's first day if it was weaker then (a start on 19 August 1991 finds it so).
 * The weakness it is given is the lasting one (UnionMovements.weaknessTrend), not the turn's.
 * A centre the player governs moves it either way; the computer's only brings it forward, never past history's day (PM's
 * decision of 16 November: the computer's centre that let two republics go on the putsch's first morning grew "stronger" by
 * it and put every day of history later).
 */
function historyDay(day: string, weakness: number, u: Pick<UnionMovements, "startWeakness">, governed: boolean): string {
  const shift = weakness - Math.max(0.6, u.startWeakness ?? 0.6);
  return addDays(day, Math.round(-90 * (governed ? shift : Math.max(0, shift))));
}

/** What an offer gives a republic, points of its push: more the more moderate its nation, a confederation more than a treaty. */
const offerWorth = (kind: UnionOffer, nationalism: number) => (kind === "treaty" ? 30 * (1 - nationalism) : 60 * (1 - nationalism) + 8);

/** What reform gives: its promise at once, hope of better times after half a year. */
const reformWorth = (u: Pick<UnionMovements, "reform">, from: string) => (!u.reform ? 0 : yearsBetween(u.reform, from) >= 0.5 ? 8 : 4);

/**
 * How much the centre's offer and reform hold a republic in, points of its push: an offer three-quarters while it is
 * talked over, wholly once signed and more, nothing to a republic that refused it.
 */
function satisfaction(u: Pick<UnionMovements, "offer" | "reform">, signed: boolean, nationalism: number, from: string, keep = 1): number {
  let s = reformWorth(u, from);
  if (u.offer) {
    const base = offerWorth(u.offer.kind, nationalism);
    s += signed ? (base + 10) * keep : u.offer.signed ? 0 : 0.75 * base;
  }
  return s;
}

/**
 * How far a signed treaty still binds, 0–1: wholly while the centre holds together, less the deeper it fails, nothing at a
 * weakness of 0.9. A union saved by a treaty stands while it is governed – the economy brought back, order kept – and comes
 * apart again under a centre that fails its side, as the CIS's treaties did. From the PM's horizon check of 16 November: a
 * signature held a republic at any push, so a saved union stood with no risk at all.
 */
const keepOf = (weakness: number) => clamp((0.9 - weakness) / 0.5, 0, 1);
/** Points a year a signed treaty calms a republic's movement by while the centre keeps its word. */
const CALM = 12;

/** The share of the union's republics' people that have gone or declared, by how: gone wholly, declared most, let go peacefully least. */
function waveOf(u: UnionMovements, tag: string): number {
  const all = u.republics.reduce((n, r) => n + r.people, 0) || 1;
  let w = 0;
  for (const r of u.republics) {
    if (r.tag === tag) continue;
    w += r.people * (r.released ? 0.3 : r.end ? 1 : r.stage === "independence" ? 0.6 : 0);
  }
  return w / all;
}

/** The provinces of each nation the union holds. */
function heldByNation(state: GameState, union: string, map: UnionMap): Map<string, number> {
  const count = new Map<string, number>();
  for (const [id, r] of Object.entries(state.regions)) {
    if (r.owner !== union) continue;
    const tag = nationOf(state.countries, map.regions[id]);
    if (tag && tag !== union) count.set(tag, (count.get(tag) ?? 0) + 1);
  }
  return count;
}

/**
 * Whether a republic at war with its union, or one that gave in to it, is kept from leaving on its day (the PM's rule for
 * the dormant republics of 1991). One that capitulated to the union and fights it no more does not leave by the calendar,
 * even let go before. One at war with it leaves only holding most of its own land, by its people, unless the centre let it
 * go: Croatia leaves on 8 October 1991 holding most of its land; a Croatia the army has overrun leaves on a later day, if
 * it takes its land back.
 */
function keptByWar(state: GameState, union: string, tag: string, map: UnionMap, released: boolean): boolean {
  const fighting = state.wars.some((w) => (w.attackers.includes(union) && w.defenders.includes(tag)) || (w.attackers.includes(tag) && w.defenders.includes(union)));
  if (!fighting) return (state.annals ?? []).some((a) => a.kind === "capitulation" && a.country === tag && (!a.to || a.to === union));
  if (released) return false;
  let own = 0;
  let held = 0;
  for (const [id, r] of Object.entries(state.regions)) {
    if (r.owner !== union || nationOf(state.countries, map.regions[id]) !== tag) continue;
    const people = peopleIn(r, map.regions[id]);
    const share = r.contested ? (r.held ?? 33) / 100 : 0;
    own += people;
    held += people * (r.controller === tag ? 1 - share : r.contested === tag ? share : 0);
  }
  return !own || held < own / 2;
}

/** The union's largest nation: the republic with the most of its land, as splitByNations has it. */
const largestOf = (held: Map<string, number>) => [...held].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];

/** What one union does in the coming period: decided before the turn, told to the game master, carried out after it. */
export interface UnionMove {
  union: string;
  weakness: number;
  outrage: number;
  offer?: UnionMovements["offer"];
  reform?: string;
  /** The centre's lasting weakness, as history's days read it this turn (UnionMovements.weaknessTrend). */
  trend?: number;
  /** Each live republic's push, stage and day, and what happens to it. */
  republics: {
    tag: string;
    pressure: number;
    stage: RepublicStage;
    since: string;
    due?: string;
    released?: boolean;
    signed?: boolean;
    leaves?: string;
    events: { change: RepublicChange; date: string }[];
    /** Where history's days rule another government's republic this period, what history did: its declaration (or its staying) and its leaving. The master's word does not move them (engine/decisions.ts). */
    history?: { declare?: string; leave?: string };
  }[];
  /** The centre's own steps. */
  events: { change: RepublicChange; date: string; offer?: UnionOffer }[];
  /** Its largest nation leaves this period: the union's end, on this day. */
  ends?: string;
  /** Its land is gone, or it is: the record is closed. */
  gone?: boolean;
}

/**
 * The period's unions, decided by the game's dice from the state before the
 * turn: the list as it stands (read from the map when the save has none) and
 * what each union and republic does.
 */
export function castUnions(state: GameState, map: UnionMap | null, choices?: ReadonlyMap<string, UnionChoice>): { unions: UnionMovements[]; moves: UnionMove[] } {
  if (!map) return { unions: state.unions ?? [], moves: [] };
  const unions = unionsOf(state, map);
  const from = state.date;
  const end = advance(from, state.hour ?? 0, state.step);
  const to = end.date;
  // The days the turn covers for history's days: a turn shorter than a day takes a day once it covers part of it.
  const days = turnDays(state);
  const years = STEP_YEARS[state.step];
  const game = state.seed ?? state.id;
  const moves: UnionMove[] = [];
  for (const u of unions) {
    if (u.end) continue;
    const country = state.countries[u.union];
    if (!country || country.dormant || !Object.values(state.regions).some((r) => r.owner === u.union)) {
      moves.push({ union: u.union, weakness: 1, outrage: u.outrage, republics: [], events: [], gone: true });
      continue;
    }
    const dice = (key: string) => roll(game, state.turn, `union:${u.union}:${key}`);
    const player = u.union === state.player && governs(state);
    // History's days read the centre's weakness a month behind, updated once a turn before either of them is reckoned (PM's
    // decision of 17 November: the putsch's unrest of one day put Estonia's and Latvia's days a day early).
    const now = centreWeakness(state, u);
    const prev = u.weaknessTrend ?? now;
    const trend = Math.round((prev + (now - prev) * (1 - Math.exp(-(years * 365) / 30))) * 1e6) / 1e6;
    const move: UnionMove = { union: u.union, weakness: 0, outrage: thousandth(u.outrage * Math.pow(0.5, years / 0.5)), offer: u.offer, reform: u.reform, trend, republics: [], events: [] };
    // A republic whose land the union no longer holds – taken in a war, by rebels, by the game master – has nothing to leave with.
    const held = heldByNation(state, u.union, map);
    const live = u.republics.filter((r) => !r.end && state.countries[r.tag]?.dormant && held.has(r.tag));
    // The share of the union's people already gone.
    const all = u.republics.reduce((sum, r) => sum + r.people, 0) || 1;
    const gone = u.republics.filter((r) => r.end).reduce((sum, r) => sum + r.people, 0) / all;

    // The centre's course for the period: the player's orders since the last turn, else its own answer.
    let force = new Set(live.filter((r) => r.force).map((r) => r.tag));
    const release = new Set(live.filter((r) => r.released || r.release).map((r) => r.tag));
    if (player) {
      if (u.asked === "none" && u.offer) {
        move.offer = undefined;
      } else if (u.asked && u.asked !== "none" && u.offer?.kind !== u.asked) {
        // The talks count from the order's day, the last turn's end (the R2 run of 16 November: counted from this period's
        // end, they ran a turn past what the order promised, and the republics declared that turn left before them).
        move.offer = { kind: u.asked, since: from, due: addDays(from, u.asked === "treaty" ? 30 + dice("talks") * 60 : 15 + dice("talks") * 45) };
        move.events.push({ change: "offered", date: from, offer: u.asked });
      }
    } else {
      // The AI's centre: a treaty when the republics stir, a confederation only once some have gone, the most determined
      // let go when it can hold them no longer, force only by a hard regime that still holds together.
      const weakness = now;
      const regime = country.domestic?.regime ?? "limited";
      const hard = regime === "autocracy" || regime === "party" || regime === "military";
      if (!u.offer && live.some((r) => r.pressure >= SOVEREIGNTY && nationalismOf(state, r.tag) < 0.8)) {
        move.offer = { kind: "treaty", since: from, due: addDays(to, 30 + dice("talks") * 60) };
        move.events.push({ change: "offered", date: from, offer: "treaty" });
      } else if (u.offer?.kind === "treaty" && gone >= 0.1 && weakness >= 0.5) {
        move.offer = { kind: "confederation", since: from, due: addDays(to, 15 + dice("talks") * 45) };
        move.events.push({ change: "offered", date: from, offer: "confederation" });
      }
      // In the historical mode a republic that history saw leave is let go no earlier than that day (Lithuania, Latvia and
      // Estonia on 6 September 1991, Georgia with the Union's end), moved as its declaration is.
      const leftBy = (tag: string) => {
        const left = historical(state) ? seedOf(state, tag)?.left : undefined;
        return !left || historyDay(left, trend, u, false) <= days.to;
      };
      // Not one whose land its army holds in a war with it, or that gave in to it: that one it can still hold.
      if (weakness >= 0.6) for (const r of live) if (r.stage === "independence" && r.pressure >= 85 && leftBy(r.tag) && !keptByWar(state, u.union, r.tag, map, false)) release.add(r.tag);
      force = new Set();
      if (hard && weakness < 0.45 && (country.domestic?.stability ?? 50) >= 35) {
        const target = live.filter((r) => r.stage === "independence" && !release.has(r.tag)).sort((a, b) => b.pressure - a.pressure)[0];
        if (target) force.add(target.tag);
      }
      const market = country.programmes?.find((p) => p.kind === "market");
      if (market && !u.reform) move.reform = market.since;
    }
    move.outrage = thousandth(clamp(move.outrage + [...force].reduce((n, tag) => n + (live.find((r) => r.tag === tag)?.stage === "independence" ? 20 : 10), 0), 0, 100));
    const course: UnionMovements = { ...u, offer: move.offer, reform: move.reform, outrage: move.outrage };
    const weakness = centreWeakness(state, course);
    move.weakness = round1(weakness * 100) / 100;
    const largest = largestOf(held);
    const core = coreOf(u)?.tag;
    const signing = Boolean(move.offer && !move.offer.signed && move.offer.due <= days.to);
    const talks = move.offer && !move.offer.signed ? move.offer : undefined;
    const keep = keepOf(weakness);
    // With a quarter of its people gone the largest nation sees little union worth keeping, whatever is offered ("no union
    // without Ukraine"); a seventh gone halves what an offer holds it by. In the historical mode a centre the player does not govern tries what history's tried, and fails as it did: its offers
    // hold no republic history saw leave.
    // The core's terms, as far as the centre still keeps them (DEAL_WORTH).
    const dealt = u.deal ? dealHold(weakness, move.outrage, gone) : 0;
    const terms = DEAL_WORTH * dealt;
    const split = 3.5 - (3.5 - DEAL_SPLIT) * dealt;
    const waits = CORE_GONE + (DEAL_GONE - CORE_GONE) * dealt;
    const offerHolds = (tag: string) => (player || !historical(state) || !seedOf(state, tag)?.declared ? (tag === largest ? clamp(1 - split * gone, 0, 1) : 1) : 0);

    for (const r of live) {
      const seed = seedOf(state, r.tag);
      const n = seed?.nationalism ?? NATIONALISM;
      const wave = waveOf(course, r.tag);
      const mine = r.tag === state.player && governs(state);
      // The game master's word on another government's republic (engine/decisions.ts): declare now, leave now, or hold back.
      const choice = mine ? undefined : choices?.get(r.tag);
      // A signature holds while the offer it was given to stands.
      const signed = Boolean(r.signed && move.offer && u.offer && move.offer.since === u.offer.since);
      const rm: UnionMove["republics"][number] = { tag: r.tag, pressure: r.pressure, stage: r.stage, since: r.since, due: r.due, released: release.has(r.tag), signed, events: [] };
      const event = (change: RepublicChange, date = to) => rm.events.push({ change, date });
      if (force.has(r.tag)) event("crackdown", from);
      const holds = offerHolds(r.tag);
      let growth = 40 * n * weakness + (r.tag === largest ? 120 : 20) * wave * n - 15 * (1 - weakness) * (1 - n);
      // A treaty the centre keeps dampens the movement and, with order and bread, wears it down; one it fails does neither.
      if (rm.signed) growth = (growth > 0 ? growth * (1 - 0.6 * holds * keep) : growth) - CALM * holds * keep * (1 - weakness);
      let pressure = clamp(r.pressure + growth * years - (force.has(r.tag) ? 10 : 0), 0, 100);
      let planned: string | undefined;
      // History's day still past the turn's end: the people's own pressure does not declare yet (`wait`).
      let wait = false;
      if (historical(state) && !(player && ownWay(course))) {
        if (seed?.declared) {
          // History's day, earlier when the centre is weaker than history's (historyDay), later when stronger only for a
          // centre the player governs.
          planned = historyDay(seed.declared, trend, u, player);
          const ahead = yearsBetween(days.to, planned);
          pressure = Math.max(pressure, ahead > 0 ? DECLARE - 1 - 60 * ahead : DECLARE + 6);
          wait = ahead > 0;
        } else if (weakness < 0.85) pressure = Math.min(pressure, DECLARE - 5);
      }
      // History's days rule another government's republic in the historical mode: its declaration's day (or its staying in the
      // union) while the centre follows history's course, as above, and its day of leaving (leaveDay).
      if (!mine && historical(state)) {
        const declare = !(player && ownWay(course)) && (seed?.declared || weakness < 0.85) ? (seed?.declared ? `it declared on ${seed.declared}` : "it stayed in the union") : undefined;
        const leave = seed?.left ? `it left on ${seed.left}` : undefined;
        if (declare || leave) rm.history = { ...(declare ? { declare } : {}), ...(leave ? { leave } : {}) };
      }
      rm.pressure = thousandth(pressure);
      const anger = (r.tag === core ? CORE_OUTRAGE_PUSH : OUTRAGE_PUSH) * move.outrage;
      const kept = r.tag === core ? terms : 0;
      // Not before history's day: while it lies past the turn, the pressure counts no higher than just short of a declaration –
      // the pressure itself is kept for its day and for the talks – and the anger the centre's force stirs still adds to the push,
      // so a crackdown can bring the day forward.
      const push = (wait ? Math.min(rm.pressure, DECLARE - 1) : rm.pressure) - satisfaction(course, Boolean(rm.signed), n, from, keep) * holds - kept + anger;

      // The talks end: those whose people the whole offer holds sign it, a declaration taken back with the signature.
      if (signing && !rm.released && !rm.signed && mine) {
        // The player's government signs by its orders, and is not made to sign or refuse by its people's push.
        if (r.sign) {
          rm.signed = true;
          if (rm.stage === "independence") {
            rm.stage = "sovereignty";
            delete rm.due;
            event("withdrawn", move.offer!.due);
          }
          event("signed", move.offer!.due);
        }
      } else if (signing && !rm.released && !rm.signed) {
        const full = rm.pressure - (offerWorth(move.offer!.kind, n) + reformWorth(course, from)) * holds * TRUSTED(keep) - kept + anger;
        const bar = rm.stage === "independence" ? WITHDRAW : DECLARE;
        if (dice(`sign:${r.tag}`) < 1 / (1 + Math.exp((full - bar) / SIGN_SPREAD))) {
          rm.signed = true;
          if (rm.stage === "independence") {
            rm.stage = "sovereignty";
            delete rm.due;
            event("withdrawn", move.offer!.due);
          }
          event("signed", move.offer!.due);
        } else event("refused", move.offer!.due);
      }

      if (rm.released && !r.released) {
        event("released", from);
        if (rm.stage !== "independence") {
          rm.stage = "independence";
          rm.due = addDays(to, 15 + dice(`release:${r.tag}`) * 45);
        }
      } else if (rm.stage === "union" && push >= SOVEREIGNTY) {
        rm.stage = "sovereignty";
        event("sovereignty");
      }
      // The player's republic declares only by its government's orders (the live run of 16 November: the engine declared Ukraine for a player who gave none).
      if (rm.stage !== "independence" && (mine ? Boolean(r.declare) : choice === "declare" || (choice !== "wait" && push >= DECLARE && (r.tag !== core || gone >= waits * Math.max(0, 1 - move.outrage / CORE_OUTRAGE))))) {
        // History's day when it falls in the period (at once when it has passed), else a day of the period by the dice.
        const date = planned && planned <= days.to ? (planned > days.from ? planned : from) : addDays(from, Math.round(dice(`declare:${r.tag}`) * Math.max(1, yearsBetween(from, to) * 365)));
        rm.stage = "independence";
        rm.pressure = round1(Math.max(rm.pressure, DECLARE));
        rm.due = leaveDay(state, seed, date, r.tag, r.tag === largest);
        event("declared", date);
      } else if (rm.stage === "independence" && !rm.released && !mine && choice !== "leave" && push < WITHDRAW && !rm.events.some((e) => e.change === "withdrawn")) {
        rm.stage = "sovereignty";
        delete rm.due;
        event("withdrawn");
      }
      // While talks are open, a republic the whole offer could still win waits for their end to leave, its day set after
      // them (Ukraine's referendum of 1 December 1991, after the talks on the new union); at their end it signs or leaves by
      // its push (WITHDRAW, LEAVE). From the Junior's R2 run of 16 November: a republic that declared as the talks began
      // left a fortnight before their end, and the largest nation followed it out.
      if (talks && rm.stage === "independence" && rm.due && rm.due <= talks.due && !rm.released && !rm.signed && !mine) {
        const full = rm.pressure - (offerWorth(talks.kind, n) + reformWorth(course, from)) * holds * TRUSTED(keep) - kept + anger;
        if (full < LEAVE) rm.due = addDays(talks.due, 1 + Math.round(dice(`wait:${r.tag}`) * 20));
      }
      // Told to leave now, it takes its day within the period; told to hold back, it lets this period's day pass.
      if (rm.stage === "independence" && choice === "leave" && (!rm.due || rm.due > days.to)) rm.due = days.to;
      if (rm.stage === "independence" && choice === "wait" && rm.due && rm.due <= days.to) rm.due = addStep(to, state.step, end.hour);
      // A republic told to hold back does not leave this period, even where its day stays within a turn shorter than a day.
      if (rm.stage === "independence" && rm.due && rm.due <= days.to && choice !== "wait") {
        // Its day: it leaves while its people still push for it; force may hold it a period, less the weaker the centre and the more it has used.
        // Held a turn of a week or more by these odds; a shorter turn, so that it is held a week as often (engine/turnTime.ts).
        const holds = clamp(0.9 * (1 - weakness) - move.outrage / 200, 0, 0.85);
        const held = (force.has(r.tag) && !rm.released && dice(`hold:${r.tag}`) < holds ** weekShare(STEP_YEARS[state.step])) || keptByWar(state, u.union, r.tag, map, Boolean(rm.released));
        if (held) {
          rm.due = addStep(to, state.step, end.hour);
          event("held");
        } else if (rm.released || push >= LEAVE || mine || choice === "leave") {
          rm.leaves = rm.due > from ? rm.due : from;
          event("left", rm.leaves);
          if (r.tag === largest) move.ends = rm.leaves;
        }
      }
      if (rm.stage !== r.stage) rm.since = rm.events.at(-1)?.date ?? to;
      move.republics.push(rm);
    }
    if (move.offer && signing) move.offer = { ...move.offer, signed: move.offer.due };
    moves.push(move);
  }
  return { unions, moves };
}

/**
 * The land the period's unions give up, as the game master's own lines would:
 * a republic that leaves takes its nation's land (`leaves`); a union whose
 * largest nation leaves comes apart along all of them (`ends`).
 */
export function unionTransfers(state: GameState, cast: { moves: UnionMove[] }, map: Record<string, MapRegion> | null): { region: string; to: string; mode: "liberate"; leaves?: string; ends?: string }[] {
  if (!map) return [];
  const out: { region: string; to: string; mode: "liberate"; leaves?: string; ends?: string }[] = [];
  for (const m of cast.moves) {
    if (m.gone) continue;
    const ids = Object.keys(state.regions).filter((id) => state.regions[id].owner === m.union);
    if (m.ends) {
      // The largest nation's leaving ends it, whoever else leaves the same day: from a force run of 16 November, Armenia's
      // day was Russia's too, Armenia's land alone was split off, and the Union without Russia lived on two months.
      const end = m.republics
        .filter((r) => r.leaves === m.ends && r.events.some((e) => e.change === "left"))
        .map((r) => ({ tag: r.tag, split: splitByNations(state, map, m.union, r.tag, ids) }))
        .find((s) => s.split?.ends);
      if (end) {
        for (const [region, to] of end.split!.moves) out.push({ region, to: state.countries[to] ? to : end.tag, mode: "liberate", ends: m.union });
        continue;
      }
      // The largest nation leaving last, with no other nation's land left to the union, ends it all the same: its land is the
      // union's last, and the union is no more – not a country with no land and its debt (PM's decision of 16 November; from a
      // putsch on six-hour turns, Russia left a month after the rest and the Soviet Union lived on with nothing).
      const last = m.republics.find((r) => r.leaves === m.ends && r.events.some((e) => e.change === "left"));
      const alone = (tag: string) => ids.every((id) => {
        const nation = nationOf(state.countries, map[id]);
        return !nation || nation === m.union || nation === tag;
      });
      if (last && ids.length && alone(last.tag)) {
        for (const id of ids) out.push({ region: id, to: last.tag, mode: "liberate", ends: m.union });
        continue;
      }
    }
    for (const r of m.republics) {
      if (!r.leaves) continue;
      for (const id of ids) if (nationOf(state.countries, map[id]) === r.tag) out.push({ region: id, to: r.tag, mode: "liberate", leaves: m.union });
    }
  }
  return out;
}

/**
 * The period's unions carried out on the state after the turn: each
 * republic's push, stage and day, the centre's offer and force, the record of
 * every step, the republics gone and the unions ended, and the orders' words
 * kept for the next period.
 */
export function applyUnions(
  before: GameState,
  next: GameState,
  cast: { unions: UnionMovements[]; moves: UnionMove[] },
  ctx: { turn: number; to: string; words?: UnionWords },
  applied: AppliedChange[],
): void {
  if (!cast.unions.length) return;
  const byUnion = new Map(cast.moves.map((m) => [m.union, m]));
  const list: UnionMovements[] = cast.unions.map((u) => ({ ...u, republics: u.republics.map((r) => ({ ...r })) }));
  for (const u of list) {
    const m = byUnion.get(u.union);
    if (!m) continue;
    delete u.asked;
    const note = (country: string, change: RepublicChange, extra: { offer?: UnionOffer; due?: string } = {}) => applied.push({ kind: "republic", union: u.union, country, change, ...extra });
    if (m.gone) {
      u.end = { date: before.date, turn: ctx.turn };
      for (const r of u.republics) if (!r.end) r.end = { date: before.date, turn: ctx.turn, how: "gone" };
      continue;
    }
    u.outrage = m.outrage;
    if (m.trend !== undefined) u.weaknessTrend = m.trend;
    if (m.offer) u.offer = m.offer;
    else delete u.offer;
    if (m.reform) u.reform = m.reform;
    for (const e of m.events) note(u.union, e.change, e.offer ? { offer: e.offer } : {});
    const ended = next.countries[u.union]?.dormant || !Object.values(next.regions).some((r) => r.owner === u.union);
    for (const r of u.republics) {
      const rm = m.republics.find((x) => x.tag === r.tag);
      if (r.end || !rm) {
        // A republic the game master freed outside the engine, or whose land the union lost, is gone from the union's way.
        if (!r.end) r.end = { date: ctx.to, turn: ctx.turn, how: "gone" };
        continue;
      }
      r.pressure = rm.pressure;
      r.stage = rm.stage;
      r.since = rm.since;
      if (rm.due) r.due = rm.due;
      else delete r.due;
      if (rm.released) r.released = true;
      if (rm.signed) r.signed = true;
      else delete r.signed;
      delete r.release;
      delete r.force;
      delete r.declare;
      if (rm.signed || !m.offer) delete r.sign;
      for (const e of rm.events) note(r.tag, e.change, e.change === "declared" && rm.due ? { due: rm.due } : {});
      // Gone with its land: by its own leaving, by the union's end, or by a line of the game master's outside the engine.
      if (!next.countries[r.tag]?.dormant || ended) r.end = { date: rm.leaves ?? ctx.to, turn: ctx.turn, how: rm.leaves && !m.ends ? "left" : ended ? "union-end" : "gone" };
    }
    if (ended) u.end = { date: m.ends ?? ctx.to, turn: ctx.turn };
  }
  // The player's words in this turn's orders, acted on from the next turn (castUnions).
  const w = ctx.words;
  if (w && governs(next)) {
    const mine = list.find((u) => !u.end && u.union === next.player);
    if (mine) {
      if (w.offer) mine.asked = w.offer;
      if (w.reform && !mine.reform) {
        mine.reform = ctx.to;
        applied.push({ kind: "republic", union: mine.union, country: mine.union, change: "reform" });
      }
      // The core's terms: its taxes are its own from now on.
      const core = coreOf(mine);
      if (w.deal && !mine.deal && core && !core.end) {
        mine.deal = ctx.to;
        applied.push({ kind: "republic", union: mine.union, country: core.tag, change: "deal" });
        const c = next.countries[mine.union];
        if (c?.economy) {
          const revenue = Math.round(c.economy.budget.revenue * (1 - DEAL_REVENUE) * 100) / 100;
          next.countries[mine.union] = { ...c, economy: { ...c.economy, budget: { ...c.economy.budget, revenue } } };
          if (c.economy.gdp > 0) mine.dealTake = Math.round((revenue / c.economy.gdp) * 10_000) / 10_000;
        }
      }
      for (const r of mine.republics) {
        if (r.end) continue;
        if (w.release.includes(r.tag) && !r.released) r.release = true;
        else if (w.force.includes(r.tag) && !r.released) r.force = true;
      }
    }
    if (w.declare) for (const u of list) for (const r of u.republics) if (!r.end && r.tag === next.player && next.countries[r.tag]?.dormant) r.declare = true;
    if (w.sign) for (const u of list) for (const r of u.republics) if (!r.end && u.offer && r.tag === next.player && next.countries[r.tag]?.dormant) r.sign = true;
  }
  next.unions = list;
}

/** The player's union, live: for the game master and the orders. */
export function playerUnion(state: GameState, map: UnionMap | null): UnionMovements | undefined {
  return unionsOf(state, map).find((u) => !u.end && u.union === state.player);
}

/** The republic the player governs, still inside its union. */
export function playerRepublic(state: GameState, map: UnionMap | null): { union: UnionMovements; republic: UnionRepublic } | undefined {
  for (const u of unionsOf(state, map)) {
    if (u.end) continue;
    const republic = u.republics.find((r) => !r.end && r.tag === state.player);
    if (republic) return { union: u, republic };
  }
  return undefined;
}

/** What the world stage may answer for the player's union or republic: the course its orders set. */
export const unionField = z
  .object({
    offer: z.enum([...UNION_OFFERS, "none"]).optional(),
    reform: z.boolean().optional(),
    deal: z.boolean().optional(),
    release: z.array(z.string().trim().min(1).max(80)).max(20).catch([]).default([]),
    force: z.array(z.string().trim().min(1).max(80)).max(20).catch([]).default([]),
    declare: z.boolean().optional(),
    sign: z.boolean().optional(),
    dissolve: z.boolean().optional(),
  })
  .optional()
  .catch(undefined);

export interface UnionWords {
  offer?: UnionOffer | "none";
  reform?: boolean;
  /** The player's centre accepts its core nation's terms (DEAL_WORTH). */
  deal?: boolean;
  release: string[];
  force: string[];
  declare?: boolean;
  /** The player's republic signs the centre's offer when the talks end. */
  sign?: boolean;
  /** The player's centre dissolves the union by its orders, this period: every republic takes its own land (dissolveTransfers). */
  dissolve?: boolean;
}

/** An order that dissolves a union, in so many words. */
const DISSOLVE = /dissol|disband|распуст|упраздн|ликвидир|розпуст|ліквідув/i;

/** The orders' words for the player's own union or republic only, republics found by tag or name; a dissolution only where an order of the turn names one. */
export function sanitizeUnionWords(state: GameState, raw: z.infer<typeof unionField>, map: UnionMap | null, name: (tag: string) => string[] = () => [], orders: readonly string[] = []): UnionWords | undefined {
  if (!raw || !governs(state)) return undefined;
  const union = playerUnion(state, map);
  const republic = playerRepublic(state, map);
  if (!union && !republic) return undefined;
  const find = (words: string[]) => {
    if (!union) return [];
    const out: string[] = [];
    for (const word of words) {
      const key = word.trim().toLowerCase();
      const r = union.republics.find((x) => !x.end && (x.tag === key || name(x.tag).some((n) => n.toLowerCase() === key)));
      if (r && !out.includes(r.tag)) out.push(r.tag);
    }
    return out;
  };
  const words: UnionWords = {
    ...(union && raw.offer ? { offer: raw.offer } : {}),
    ...(union && raw.reform ? { reform: true } : {}),
    ...(union && raw.deal ? { deal: true } : {}),
    release: find(raw.release),
    force: find(raw.force),
    ...(republic && raw.declare ? { declare: true } : {}),
    ...(republic && raw.sign && !raw.declare ? { sign: true } : {}),
    ...(union && raw.dissolve && orders.some((o) => DISSOLVE.test(o)) ? { dissolve: true } : {}),
  };
  return words.offer || words.reform || words.deal || words.release.length || words.force.length || words.declare || words.sign || words.dissolve ? words : undefined;
}

/** The player's centre dissolves its union by its orders: every republic takes its own land at once and the union ends, as by its largest nation's leave (engine/union.ts splitByNations). */
export function dissolveTransfers(state: GameState, map: Record<string, MapRegion> | null, union: string): { region: string; to: string; mode: "liberate"; ends: string }[] {
  if (!map) return [];
  const ids = Object.keys(state.regions).filter((id) => state.regions[id].owner === union);
  const largest = largestOf(heldByNation(state, union, { regions: map }));
  const split = largest ? splitByNations(state, map, union, largest, ids) : null;
  if (!split?.ends) return [];
  return [...split.moves].map(([region, to]) => ({ region, to: state.countries[to] ? to : largest!, mode: "liberate" as const, ends: union }));
}

/**
 * The model's own lines that take a union's republic out of it or end the union, kept only where the engine has a cause: the
 * republic has declared independence or left already (UNION REPUBLICS), the player's centre lets it go or dissolves the union
 * by its orders, or the player's republic declares by its orders. Fighting (occupy, contest) is the fronts'. A union's end
 * written for a largest nation that has not declared lets those that have go with their land, and the union stands. From the
 * PM's review of 16 November: in a live game the model ended the Soviet Union by itself on the fifth turn.
 */
export function gateUnionLines<T extends { region: string; to: string; mode: string; leaves?: string; ends?: string }>(
  state: GameState,
  map: UnionMap | null,
  transfers: T[],
  words: UnionWords | undefined,
  choices?: ReadonlyMap<string, UnionChoice>,
): { kept: T[]; dropped: number } {
  if (!map || !transfers.length) return { kept: transfers, dropped: 0 };
  const unions = unionsOf(state, map).filter((u) => !u.end && state.countries[u.union] && !state.countries[u.union].dormant);
  if (!unions.length) return { kept: transfers, dropped: 0 };
  // A peaceful line from a union to one of its republics of land not that republic's own nation (markUnionLeaves marks only
  // its own) is the same step out of the union.
  const unionOf = (t: T) => {
    if (t.ends || t.leaves) return t.ends ?? t.leaves;
    const owner = state.regions[t.region]?.owner;
    return owner && unions.some((u) => u.union === owner && u.republics.some((r) => r.tag === t.to)) ? owner : undefined;
  };
  // The mechanic's own word: a republic that has declared or left, or declares or leaves this period by the same dice the turn
  // applies (castUnions); a push past DECLARE that a signed treaty holds back is no declaration.
  const cast = castUnions(state, map, choices).moves;
  const declared = (union: string, tag: string) => {
    const r = unions.find((u) => u.union === union)?.republics.find((x) => x.tag === tag);
    const m = cast.find((x) => x.union === union)?.republics.find((x) => x.tag === tag);
    return Boolean(r && (r.end || r.stage === "independence" || m?.stage === "independence" || m?.leaves));
  };
  const centre = (union: string) => governs(state) && state.player === union;
  const ordered = (union: string, tag: string) => (centre(union) && (words?.release ?? []).includes(tag)) || (governs(state) && state.player === tag && Boolean(words?.declare));
  const ends = new Map<string, boolean>();
  const kept: T[] = [];
  let dropped = 0;
  for (const t of transfers) {
    const union = unionOf(t);
    if (!union || t.mode === "occupy" || t.mode === "contest" || (centre(union) && words?.dissolve)) {
      kept.push(t);
      continue;
    }
    if (t.ends) {
      let whole = ends.get(union);
      if (whole === undefined) {
        const largest = largestOf(heldByNation(state, union, map));
        ends.set(union, (whole = Boolean(largest && (declared(union, largest) || ordered(union, largest)))));
      }
      if (whole) kept.push(t);
      else if (declared(union, t.to) || ordered(union, t.to)) {
        const leave = { ...t, leaves: union };
        delete leave.ends;
        kept.push(leave);
      } else dropped += 1;
      continue;
    }
    if (declared(union, t.to) || ordered(union, t.to)) kept.push(t);
    else dropped += 1;
  }
  return { kept, dropped };
}

const STAGE_EN: Record<RepublicStage, string> = { union: "inside the union", sovereignty: "sovereignty declared", independence: "independence declared" };

/**
 * The game master's part: what the engine decided for the unions this period,
 * the republics' standing, the days history set that are coming, and the
 * player's own union or republic waiting for its orders.
 */
export function describeUnions(state: GameState, name: (tag: string) => string, map: UnionMap | null): string[] {
  if (!map) return [];
  const { unions, moves } = castUnions(state, map);
  const live = moves.filter((m) => !m.gone);
  if (!live.length) return [];
  const label = (tag: string) => `${name(tag)} [${tag}]`;
  const lines = [
    "",
    "UNION REPUBLICS (the engine's, already decided: each republic's push to leave, its declarations and its day to leave, and the union's end; tell what THIS PERIOD brings as it is – a republic declares, leaves, or the union ends in the story only when a line of THIS PERIOD says so, on its day – never on history's own day from memory, and never transfer a republic's land or end the union yourself: the engine does, and drops such a line unless that republic has declared independence (\"independence declared\" below) or left, the player's centre lets it go or dissolves the union by its orders (\"union\": \"release\" / \"dissolve\"), or the player's republic declares by its orders; fighting goes by occupy or contest as in any war):",
  ];
  for (const m of live) {
    const u = unions.find((x) => x.union === m.union)!;
    const now: string[] = [];
    for (const e of m.events) {
      if (e.change === "offered") now.push(e.offer === "confederation" ? `${label(m.union)} offers its republics a confederation – they would keep most powers` : `${label(m.union)} offers its republics a new union treaty – a federation of sovereign republics`);
    }
    for (const r of m.republics) {
      for (const e of r.events) {
        if (e.change === "crackdown") now.push(`${label(m.union)} uses force against the movement in ${label(r.tag)}: troops, arrests, the security services`);
        else if (e.change === "sovereignty") now.push(`${label(r.tag)} declares its sovereignty: its laws above the union's`);
        else if (e.change === "declared") now.push(`${label(r.tag)} declares independence on ${e.date}${r.due ? `; it is to leave on ${r.due}` : ""}`);
        else if (e.change === "withdrawn") now.push(`${label(r.tag)} takes back its declaration of independence`);
        else if (e.change === "released") now.push(`${label(m.union)} agrees to let ${label(r.tag)} go`);
        else if (e.change === "held") now.push(`${label(m.union)} holds ${label(r.tag)} by force for now: troops and the security services keep its government from leaving`);
        else if (e.change === "signed") now.push(`${label(r.tag)} signs the ${m.offer?.kind === "confederation" ? "confederation" : "union treaty"} on ${e.date}`);
        else if (e.change === "refused") now.push(`${label(r.tag)} refuses to sign`);
        else if (e.change === "left" && !m.ends) now.push(`${label(r.tag)} leaves ${label(m.union)} on ${e.date} with its own land and its part of the army`);
      }
    }
    if (m.ends) now.push(`${label(m.union)} comes to an end on ${m.ends}: every republic takes its own land, the largest the rest and the union's seat abroad`);
    const standing = m.republics
      .filter((r) => !r.leaves)
      .map((r) => `${label(r.tag)} ${Math.round(r.pressure)}, ${STAGE_EN[r.stage]}${r.signed ? ", signed" : ""}${r.released ? ", let go" : ""}${r.due ? `, to leave ${r.due}` : ""}`)
      .join("; ");
    lines.push(`- ${en(state.countries[m.union]?.name) || m.union} [${m.union}] (the centre's weakness ${Math.round(m.weakness * 100)}/100${m.offer ? `; on the table: ${m.offer.kind === "confederation" ? "a confederation" : "a new union treaty"}${m.offer.signed ? `, signed ${m.offer.signed}` : `, talks until ${m.offer.due}`}` : ""}${u.reform ? "; economic reform under way" : ""}${u.deal ? `; ${label(coreOf(u)?.tag ?? m.union)}'s terms accepted ${u.deal}: its own budget and taxes, its laws first${u.dealTake ? ` – the centre's revenue at most ${Math.round(u.dealTake * 1000) / 10}% of its output` : ""}` : ""}${m.outrage >= 10 ? `; outrage at the force used ${Math.round(m.outrage)}/100` : ""}):`);
    if (now.length) lines.push(`  THIS PERIOD: ${now.join("; ")}.`);
    lines.push(`  REPUBLICS (push to leave 0–100, stage): ${standing}.`);
    const own = m.union === state.player && governs(state) && ownWay({ ...u, offer: m.offer, reform: m.reform });
    if (historical(state) && own) lines.push("  HISTORY'S DAYS no longer come on their own: the centre has gone its own way – a confederation, the economic reform or its core nation's terms – and each republic now leaves or stays by its own push.");
    else if (historical(state)) {
      const coming = m.republics
        .filter((r) => !r.leaves && seedOf(state, r.tag)?.declared && seedOf(state, r.tag)!.declared! > state.date)
        .map((r) => `${name(r.tag)} ${seedOf(state, r.tag)!.declared}`)
        .slice(0, 6);
      if (coming.length) lines.push(`  COMING (history's days of declaration, a tendency – none has happened yet, and the centre's reforms may change them): ${coming.join("; ")}.`);
    }
    if (m.union === state.player && governs(state)) {
      lines.push(
        `  THE PLAYER'S UNION: its orders may offer a new union treaty or a confederation (or withdraw the offer), begin economic reform, let named republics go, or hold named republics by force, accept its core nation's terms ("deal": true – ${label(coreOf(u)?.tag ?? m.union)}'s own budget and taxes, its laws above the union's, its resources), or dissolve the union at once ("dissolve": true – every republic takes its own land). A treaty or confederation holds the moderate republics only after months of talks; reform gives hope after half a year; the core's terms keep it in past the others' going while the centre holds together and sheds no blood, for a quarter of the centre's revenue and a looser grip; force holds a republic a period at best and pushes every other further, the core nation hardest. Write what the orders decide in "union".`,
      );
    }
  }
  const mine = playerRepublic(state, map);
  if (mine && governs(state))
    lines.push(
      `- THE PLAYER'S REPUBLIC: ${label(mine.republic.tag)} inside ${label(mine.union.union)}, push ${Math.round(mine.republic.pressure)}, ${STAGE_EN[mine.republic.stage]}. Its orders may declare independence ("union": { "declare": true }); it then leaves on its day, unless the centre holds it. While the centre's offer is on the table they may sign it ("union": { "sign": true }). Without its orders its government neither declares, signs nor refuses: however hard its people push, they push its government – in the street and in the press – never in its place.`,
    );
  return lines;
}
