import { z } from "zod";
import { yearsBetween } from "./abroad";
import type { Delivery } from "./arsenal";
import { roll } from "./dice";
import { payOffBudget } from "./economy";
import { roundTurn, turnChance, turnFloor } from "./turnTime";
import { isNeutral } from "./neutrality";
import { homeFront } from "./politics";
import { addTension, allied, greatPowers, pacted, remember, tieOf, warBetween } from "./relations";
import type { Aid, AidEnd, AidOrigin, AppliedChange, GameState, War } from "./types";

/**
 * Aid to a country at war, as a deed of its own. A government stands by a
 * country at war with money and arms that the engine sends every turn while
 * the war lasts – not a promise in the story, but a line in the books:
 *
 * - the player's government begins, changes or stops its own by order (the
 *   game master's "aid"), within what its economy can give;
 * - the computer governments begin theirs for an ally, a friend, a kindred
 *   regime or against a rival, as far as they look abroad and their trouble
 *   at home lets them; the strong who answer an act of aggression with arms
 *   begin theirs as the world's answer (engine/aggression.ts);
 * - the money goes into the receiver's reserves and is paid outside the
 *   giver's budget (borrowed where its reserves fall short); the arms leave
 *   the giver's stores, the oldest first, and reach the receiver as far as
 *   the blockade lets them (engine/arsenal.ts routeShare);
 * - the receiver remembers it, the enemy takes it as siding against it; it
 *   counts among the receiver's backers in every crisis and war plan
 *   (engine/standoffs.ts);
 * - it ends with the war, by the player's order, when politics at home or a
 *   cooled tie turn the giver away, when the giver turns on the receiver or
 *   sides with its enemy, or when the giver is broke.
 *
 * Pure and seeded: the dice come from the game's seed, the turn and the pair.
 */

/** The largest share of its GDP a year the player's government can give, in money and in arms each. */
export const AID_ORDER_MAX = 0.05;
/** At most this share of the receiver's own GDP a year arrives as aid from everyone together. */
export const AID_CAP = 0.3;
/** A computer government's aid as a share of its GDP a year, before its stake and will (America gave Ukraine about 0.2%). */
const AID_SHARE = 0.002;
/** Of a computer government's aid, the share in arms; the rest is money. */
const ARMS_SHARE = 0.7;
/** Lines a computer government keeps, and lines one receiver gets from computer governments. */
const MAX_GIVEN = 4;
const MAX_RECEIVED = 5;
/** The least stake that moves a government to give. */
const MIN_STAKE = 0.4;
/** How readily governments of each era gave in kind: little before Lend-Lease. */
const ERA: Record<string, number> = { "1914": 0.5, "1933": 0.6, "1939": 0.8 };

const round3 = (v: number) => Math.round(v * 1000) / 1000;
const round2 = (v: number) => Math.round(v * 100) / 100;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const live = (state: Pick<GameState, "wars">) => state.wars.filter((w) => !w.truce);
const civil = (state: Pick<GameState, "civilWars">, war: string) => (state.civilWars ?? []).some((cw) => !cw.end && cw.war === war);
/** The side of a war a country fights on, if any. */
const sideIn = (w: War, tag: string) => (w.attackers.includes(tag) ? w.attackers : w.defenders.includes(tag) ? w.defenders : undefined);
const enemiesIn = (w: War, tag: string) => (w.attackers.includes(tag) ? w.defenders : w.defenders.includes(tag) ? w.attackers : []);

/** The open lines. */
export const aidLines = (state: Pick<GameState, "aid">): Aid[] => state.aid ?? [];

/** Who sends a country aid against an enemy. */
export function aidTo(state: Pick<GameState, "aid">, tag: string, enemy: string): string[] {
  return [...new Set(aidLines(state).filter((a) => a.to === tag && a.against === enemy).map((a) => a.by))];
}

/** A government able to give at all: a state with an economy, at home, not neutral by treaty. */
function canGive(state: GameState, tag: string): boolean {
  const c = state.countries[tag];
  return Boolean(c?.economy && !c.dormant && !c.exile && !isNeutral(state, tag));
}

/** Whether a line can stand: both still there, at war with the enemy, the giver neither fighting the receiver nor allied to its enemy. */
function why(state: GameState, a: Aid): AidEnd | undefined {
  const to = state.countries[a.to];
  if (!to?.economy || to.dormant || !state.countries[a.by]?.economy || state.countries[a.by].dormant) return "gone";
  if (warBetween(state, a.by, a.to) || allied(state, a.by, a.against) || a.by === a.against) return "enemy";
  if (!live(state).some((w) => enemiesIn(w, a.to).includes(a.against))) return "peace";
  return undefined;
}

/**
 * What a government has at stake in a country's war against an enemy, 0–1.5:
 * an ally, a protégé, a friend, a kindred regime, the enemy a rival; a pact
 * or a friendship with the enemy holds it back. Only a great power looks
 * across the world; a smaller one cares for its allies and its neighbourhood.
 */
export function aidStake(state: GameState, great: Set<string>, g: string, to: string, against: string): { stake: number; origin: Exclude<AidOrigin, "order" | "case"> } {
  const toward = tieOf(state, g, to);
  const enemy = tieOf(state, g, against);
  const regime = (tag: string) => state.countries[tag]?.domestic?.regime;
  let ally = 0;
  if (allied(state, g, to)) ally = 1;
  const guard = state.countries[g]?.course?.aims.find((x) => x.kind === "protect" && x.target === to);
  if (guard) ally = Math.max(ally, clamp(0.6 + guard.weight / 100, 0, 1));
  let friend = toward.trust >= 40 ? 0.5 : toward.trust >= 20 ? 0.3 : 0;
  // Kindred regimes stand together where they know each other at all (one-party states are not all of one camp).
  const known = state.countries[g]?.course?.ties[to];
  if (known && regime(g) === "party" && regime(to) === "party" && toward.trust >= 0) friend = Math.max(friend, 0.4);
  if (regime(g) === "democracy" && regime(to) === "democracy" && toward.trust >= 10) friend = Math.max(friend, 0.25);
  // A rival's enemy is armed by a great power anywhere, by a smaller one only against a neighbour it fears.
  const big = great.has(g);
  const rival = (big || enemy.near >= 60) && (enemy.trust <= -30 || enemy.tension >= 50 || (big && great.has(against) && enemy.trust <= -15)) ? 0.4 : 0;
  // A smaller government stands by an ally anywhere, by a friend only in its own part of the world and among the
  // countries it keeps an eye on (a tie of its own: engine/relations.ts keeps the salient ones).
  if (!big && !ally && (!known || known.near < 40)) friend = 0;
  let stake = Math.max(ally, friend) + rival;
  if (pacted(state, g, against)) stake *= 0.5;
  if (enemy.trust >= 40) stake *= 0.3;
  const origin = ally >= Math.max(friend, rival) && ally > 0 ? "ally" : friend >= rival ? "friend" : "rival";
  return { stake: round2(clamp(stake, 0, 1.5)), origin };
}

/** A government's will to give abroad, 0.2–1: how far it looks abroad and its trouble at home. */
function willOf(state: GameState, tag: string): number {
  const c = state.countries[tag];
  return clamp(clamp((c?.course?.reach ?? 50) / 50, 0.2, 1) * (1 - 0.5 * homeFront(state, tag).trouble), 0.2, 1);
}

/** The war a receiver fights against an enemy. */
const warOf = (state: GameState, to: string, against: string) => live(state).find((w) => enemiesIn(w, to).includes(against));

/** Begins a line (or renews the giver's line to the same receiver) and tells it: the receiver remembers, the enemy takes it ill. Mutates `next`. */
export function beginAid(next: GameState, line: Omit<Aid, "id" | "since" | "war"> & { war?: string }, applied: AppliedChange[], ctx: { turn: number; to: string }): Aid | undefined {
  const war = line.war ?? warOf(next, line.to, line.against)?.id;
  if (!war || line.by === line.to || (line.money <= 0 && line.arms <= 0)) return undefined;
  const lines = (next.aid ??= []);
  const had = lines.find((a) => a.by === line.by && a.to === line.to);
  if (had) {
    const moved = Math.abs(had.money - line.money) + Math.abs(had.arms - line.arms) >= 0.01;
    Object.assign(had, { money: round3(line.money), arms: round3(line.arms), against: line.against, war, ...(line.case ? { case: line.case } : {}) });
    if (moved) applied.push({ kind: "aid", by: had.by, to: had.to, war, change: "changed", money: had.money, arms: had.arms, origin: had.origin, ...(had.case ? { case: had.case } : {}) });
    return had;
  }
  const a: Aid = { id: `a${ctx.turn}-${line.by}-${line.to}`, by: line.by, to: line.to, against: line.against, war, money: round3(line.money), arms: round3(line.arms), since: ctx.to, origin: line.origin, ...(line.case ? { case: line.case } : {}) };
  lines.push(a);
  remember(next, a.to, a.by, "aided", 12, ctx.to);
  remember(next, a.against, a.by, "joined-enemy", -8, ctx.to);
  addTension(next, a.against, a.by, 8);
  applied.push({ kind: "aid", by: a.by, to: a.to, war, change: "began", money: a.money, arms: a.arms, origin: a.origin, ...(a.case ? { case: a.case } : {}) });
  return a;
}

/** Ends a line and tells it. Mutates `next`. */
function endAid(next: GameState, a: Aid, how: AidEnd, applied: AppliedChange[]): void {
  next.aid = aidLines(next).filter((x) => x !== a);
  applied.push({ kind: "aid", by: a.by, to: a.to, war: a.war, change: "ended", why: how, origin: a.origin, ...(a.case ? { case: a.case } : {}) });
  // Dropped for politics, the receiver feels let down.
  if (how === "politics") remember(next, a.to, a.by, "stood-aside", -5, next.date, false);
}

// ---------------------------------------------------------------------------
// The player's orders

const tag = z.string().trim().min(1).max(80);

/** The game master's "aid": the player's government begins, changes or stops its aid to a country at war. */
export const aidField = z
  .array(
    z.object({
      to: tag,
      // The enemy it is given against; the receiver's main enemy when left out.
      against: tag.optional().catch(undefined),
      // $bn a year.
      money: z.number().finite().catch(0).default(0),
      arms: z.number().finite().catch(0).default(0),
      stop: z.boolean().catch(false).default(false),
    }),
  )
  .max(8)
  .catch([])
  .default([]);

export type RawAid = z.infer<typeof aidField>[number];

/** The receiver's main enemy: the strongest it fights, by output. */
function mainEnemy(state: GameState, to: string): string | undefined {
  const foes = [...new Set(live(state).flatMap((w) => enemiesIn(w, to)))];
  return foes.sort((a, b) => (state.countries[b]?.economy?.gdp ?? 0) - (state.countries[a]?.economy?.gdp ?? 0) || a.localeCompare(b))[0];
}

/** The player's orders that point at a country at war the player does not fight, within what its economy can give. */
export function keepAid(state: GameState, raw: RawAid[]): RawAid[] {
  const me = state.player;
  const gdp = state.countries[me]?.economy?.gdp ?? 0;
  const out: RawAid[] = [];
  for (const r of raw) {
    if (r.to === me || !state.countries[r.to]?.economy || out.some((o) => o.to === r.to)) continue;
    if (r.stop) {
      if (aidLines(state).some((a) => a.by === me && a.to === r.to)) out.push({ to: r.to, money: 0, arms: 0, stop: true });
      continue;
    }
    if (!gdp || warBetween(state, me, r.to)) continue;
    const against = r.against && live(state).some((w) => enemiesIn(w, r.to).includes(r.against!)) ? r.against : mainEnemy(state, r.to);
    if (!against || against === me || allied(state, me, against)) continue;
    const money = round3(clamp(r.money, 0, AID_ORDER_MAX * gdp));
    const arms = round3(clamp(r.arms, 0, AID_ORDER_MAX * gdp));
    if (money + arms < 0.001) continue;
    out.push({ to: r.to, against, money, arms, stop: false });
  }
  return out;
}

/** The player's orders carried out: lines begun, changed or stopped. Mutates `next`. */
export function applyAidOrders(next: GameState, orders: RawAid[], applied: AppliedChange[], ctx: { turn: number; to: string }): void {
  for (const o of orders) {
    const had = aidLines(next).find((a) => a.by === next.player && a.to === o.to);
    if (o.stop) {
      if (had) endAid(next, had, "order", applied);
      continue;
    }
    if (o.against) beginAid(next, { by: next.player, to: o.to, against: o.against, money: o.money, arms: o.arms, origin: "order" }, applied, ctx);
  }
}

// ---------------------------------------------------------------------------
// What is sent every turn

/**
 * The turn's aid sent: the money moves at once (paid outside the giver's
 * budget, into the receiver's reserves); the arms come back as deliveries
 * from the giver's stores, for engine/arsenal.ts to route and hand over. All
 * aid to one receiver stays within AID_CAP of its output. Mutates `next`.
 */
export function sendAid(next: GameState, years: number): Delivery[] {
  const lines = aidLines(next).filter((a) => !why(next, a));
  if (!lines.length || years <= 0) return [];
  const load = new Map<string, number>();
  for (const a of lines) load.set(a.to, (load.get(a.to) ?? 0) + a.money + a.arms);
  const out: Delivery[] = [];
  for (const a of lines) {
    const to = next.countries[a.to].economy!;
    const from = next.countries[a.by].economy!;
    const total = load.get(a.to) ?? 0;
    const scale = total > 0 ? Math.min(1, (AID_CAP * to.gdp) / total) : 0;
    const money = round3(a.money * scale * years);
    const arms = round3(a.arms * scale * years);
    if (money >= 0.001) {
      payOffBudget(from, money, years);
      to.reserves = round2(to.reserves + money);
    }
    if (arms >= 0.001) out.push({ from: a.by, to: a.to, money: arms, fromStock: true });
    a.sent = round3((a.sent ?? 0) + money + arms);
    // A friend in need keeps being remembered, a little every year.
    // A point a turn at least; a turn shorter than a week, its part of a week's, a whole one by the dice (engine/turnTime.ts).
    remember(next, a.to, a.by, "aided", roundTurn(Math.max(turnFloor(1, years), 4 * years), years, roll(next.seed ?? next.id, next.turn, `aid:remember:${a.by}:${a.to}`)), next.date, false);
  }
  return out;
}

// ---------------------------------------------------------------------------
// The computer governments

/**
 * The world's aid after a turn: lines whose war is over or whose giver turned
 * end; computer governments drop theirs when trouble at home or a cooled tie
 * turn them away, or when they are broke; and they begin new ones for the
 * countries at war they stand by. Mutates `next`.
 */
export function reviewAid(next: GameState, ctx: { turn: number; to: string; years: number; power: Map<string, number> }, applied: AppliedChange[]): void {
  const dice = (key: string) => roll(next.seed ?? next.id, ctx.turn, key);
  const chance = (rate: number) => 1 - Math.exp(-Math.max(0, rate) * ctx.years);
  const great = greatPowers(ctx.power);

  // Lines that can no longer stand, and computer governments' second thoughts.
  for (const a of [...aidLines(next)]) {
    const gone = why(next, a);
    if (gone) {
      endAid(next, a, gone, applied);
      continue;
    }
    if (a.by === next.player) continue;
    const e = next.countries[a.by].economy!;
    if (e.reserves <= 0 && e.debt > 1.5 * e.gdp) {
      endAid(next, a, "broke", applied);
      continue;
    }
    const { stake } = aidStake(next, great, a.by, a.to, a.against);
    const firm = stake + (a.origin === "case" ? 0.3 : 0);
    const trouble = homeFront(next, a.by).trouble;
    const rate = (trouble >= 0.4 ? 0.6 * trouble : 0) + (firm < 0.25 ? 0.6 : 0) + (yearsBetween(a.since, ctx.to) >= 1 && willOf(next, a.by) < 0.3 ? 0.3 : 0);
    if (rate > 0 && dice(`aid:end:${a.by}:${a.to}`) < chance(rate)) endAid(next, a, "politics", applied);
  }

  // New lines: for every country at war, the governments that stand by it.
  const given = new Map<string, number>();
  const received = new Map<string, number>();
  for (const a of aidLines(next)) {
    if (a.by === next.player) continue;
    given.set(a.by, (given.get(a.by) ?? 0) + 1);
    received.set(a.to, (received.get(a.to) ?? 0) + 1);
  }
  const era = ERA[next.scenarioId] ?? 1;
  const givers = Object.keys(next.countries)
    .filter((g) => g !== next.player && next.countries[g].course && canGive(next, g) && (ctx.power.get(g) ?? 0) >= 0.02)
    .sort();
  for (const w of [...live(next)].sort((a, b) => a.id.localeCompare(b.id))) {
    if (civil(next, w.id)) continue;
    for (const to of [...w.attackers, ...w.defenders].sort()) {
      const receiver = next.countries[to];
      if (!receiver?.economy || receiver.dormant || (received.get(to) ?? 0) >= MAX_RECEIVED) continue;
      const against = [...enemiesIn(w, to)].sort((a, b) => (next.countries[b]?.economy?.gdp ?? 0) - (next.countries[a]?.economy?.gdp ?? 0) || a.localeCompare(b))[0];
      if (!against) continue;
      for (const g of givers) {
        if (g === to || g === against || (given.get(g) ?? 0) >= MAX_GIVEN || (received.get(to) ?? 0) >= MAX_RECEIVED) continue;
        if (aidLines(next).some((a) => a.by === g && a.to === to)) continue;
        // Not one who fights the receiver or is bound to its enemy; one who fights beside it gives only to a weaker partner.
        if (enemiesIn(w, g).length || warBetween(next, g, to) || allied(next, g, against)) continue;
        const own = next.countries[g].economy!;
        if (sideIn(w, g) && own.gdp < 2 * receiver.economy.gdp) continue;
        if (own.gdp < 0.5 * receiver.economy.gdp) continue;
        // A smaller government with a war of its own keeps what it has for it.
        if (!great.has(g) && !sideIn(w, g) && live(next).some((x) => sideIn(x, g) && !civil(next, x.id))) continue;
        const { stake, origin } = aidStake(next, great, g, to, against);
        if (stake < MIN_STAKE) continue;
        const will = willOf(next, g);
        // A year's odds: an ally or a close friend with its will intact gives within months (America to Ukraine within days), a lukewarm one within a year or two.
        const rate = era * (0.3 + 4 * stake * will) * (1 - 0.6 * homeFront(next, g).trouble);
        // An ally or a guardian with its will intact does not wait for the year's odds: in a turn or two, however short the turns
        // (the Soviet airlift to Egypt and Syria began on the fourth day of the October war, the American one to Israel on the ninth –
        // by a week's odds of the year's rate, a war of three weeks ended before either).
        const atOnce = stake >= 0.9 && will >= 0.6 ? 0.6 * era : 0;
        if (dice(`aid:open:${g}:${to}:${w.id}`) >= Math.max(chance(rate), turnChance(atOnce, ctx.years))) continue;
        const size = AID_SHARE * stake * will * own.gdp;
        // Less than ten million a year is a gesture, not a line.
        if (size < 0.01) continue;
        const line = beginAid(next, { by: g, to, against, war: w.id, money: size * (1 - ARMS_SHARE), arms: size * ARMS_SHARE, origin }, applied, ctx);
        if (!line) continue;
        given.set(g, (given.get(g) ?? 0) + 1);
        received.set(to, (received.get(to) ?? 0) + 1);
      }
    }
  }
}

/**
 * The lines of a save from before them (step 55): the arms each giver of an
 * open aggression case sent its victim from its stores, at the share of its
 * GDP the case's gravity gave, split between the victims it armed.
 */
export function aidFromCases(state: GameState): Aid[] {
  const open = (state.aggressions ?? []).filter((c) => !c.closed && c.aid?.length && warBetween(state, c.by, c.against));
  const load = new Map<string, number>();
  for (const c of open) for (const g of c.aid!) load.set(g, (load.get(g) ?? 0) + 1);
  const out: Aid[] = [];
  for (const c of open) {
    for (const g of c.aid!) {
      const e = state.countries[g]?.economy;
      if (!e || g === c.against || warBetween(state, g, c.against) || out.some((a) => a.by === g && a.to === c.against)) continue;
      const war = warBetween(state, c.by, c.against)!;
      out.push({ id: `a${state.turn}-${g}-${c.against}`, by: g, to: c.against, against: c.by, war: war.id, money: 0, arms: round3((AID_SHARE * e.gdp * Math.min(1.5, c.weight)) / (load.get(g) ?? 1)), since: c.date, origin: "case", case: c.id });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// For the game master

/**
 * The aid that flows for the game master, in one line: the largest lines,
 * the player's own first, with what each sends a year. Already decided and
 * applied every turn.
 */
export function describeAid(state: GameState, name: (tag: string) => string, money: (bn: number) => string): string[] {
  const lines = [...aidLines(state)].sort((a, b) => Number(b.by === state.player || b.to === state.player) - Number(a.by === state.player || a.to === state.player) || b.money + b.arms - (a.money + a.arms));
  if (!lines.length) return [];
  const shown = lines.slice(0, 12).map((a) => {
    const what = [a.arms > 0 ? `${money(a.arms)} a year in arms` : "", a.money > 0 ? `${money(a.money)} a year in money` : ""].filter(Boolean).join(" and ");
    return `${name(a.by)} [${a.by}] → ${name(a.to)} [${a.to}] against ${name(a.against)}: ${what} (since ${a.since}${a.by === state.player ? ", the player's order" : ""})`;
  });
  const more = lines.length > shown.length ? ` +${lines.length - shown.length} smaller` : "";
  return [`AID TO COUNTRIES AT WAR (the engine sends it every turn – money into the receiver's reserves, arms from the giver's stores; tell it where it matters, put none of it in your answer except the player's own orders in "aid"): ${shown.join("; ")}${more}`];
}
