/**
 * A common currency several states issue: a union's money its heirs keep at its end – the rouble zone of 1992–93. Every
 * member's printing goes into the common money and every member has its prices (engine/economy.ts advanceEconomies);
 * the core's freed prices draw goods out of a member that still holds its own, which follows the core or defends its
 * market and leaves; a member leaves with money of its own by a roll on its state or by an order, and the core's leaving
 * ends the zone. Only a union's break-up founds one (the PM's A2 b, 21 November): a currency union entered by treaty is
 * not this. Pure: no fetch, no storage, no React.
 */
import { roll } from "./dice";
import { DIS_LINKS, UNION_BREAK } from "./economy";
import { plannedness, plansOf } from "./plan";
import { nationalismOf } from "./republics";
import type { CurrencyZone, GameState } from "./types";

/**
 * How fast a member leaves with money of its own: EXIT_RATE × its nation's nationalism to the EXIT_POWER, a year – the
 * core too, whose leaving ends the zone. Calibrations to the rouble zone's three dates: Estonia's kroon in June 1992
 * (nationalism 0.95, some six months after the Union's end), Ukraine's karbovanets in November 1992 (0.75, eleven months)
 * and Russia's new roubles of July 1993, which ended the zone (0.6, nineteen months); the less national members stayed
 * until the core left (Belarus, Kazakhstan).
 */
const EXIT_RATE = 1.58;
const EXIT_POWER = 2.5;
/**
 * How fast a member whose prices the core's freeing leaves held decides, a year: half of them within some eight days.
 * A calibration: Russia freed its prices on 2 January 1992, Kazakhstan on the 6th, Ukraine on the 10th, Belarus within
 * the month.
 */
const FOLLOW_RATE = 30;
/**
 * The share of those decisions that defend the member's market instead – coupons or money of its own, the zone left –
 * at most, for the most national: most followed (Ukraine freed its prices and brought in coupons the same day). A
 * calibration.
 */
const DEFEND_SHARE = 0.5;
/**
 * The goods the core's free prices draw out of a member that still holds its own: a share of the member's GDP a year for
 * the whole gap between their plans, money left with nothing to buy (Economy.overhang). A calibration: the queues of a
 * month are a critical crisis.
 */
export const OUTFLOW = 1;

const gdpOf = (state: Pick<GameState, "countries">, tag: string) => Math.max(0, state.countries[tag]?.economy?.gdp ?? 0);

/**
 * The supply links a money border breaks (economy.ts DIS_LINKS, UNION_BREAK; the PM's A2 c of 21 November): a union's end
 * breaks only UNION_BREAK of its heirs' links, the rest held while they paid in one money. Each heir loses, for every other
 * heir it now pays across a border, that heir's share of the union's market (`whole`, the heirs' output), so in sum it loses
 * what its union's end would have broken at once. `lost`: those shares, by heir. In place.
 */
function breakLinks(next: GameState, lost: ReadonlyMap<string, number>): void {
  let countries = next.countries;
  for (const [tag, share] of lost) {
    const c = countries[tag];
    const add = DIS_LINKS * (1 - UNION_BREAK) * Math.min(1, Math.max(0, share));
    if (!c?.economy || add < 0.00005) continue;
    if (countries === next.countries) countries = { ...countries };
    countries[tag] = { ...c, economy: { ...c.economy, disorder: Math.round(((c.economy.disorder ?? 0) + add) * 10000) / 10000 } };
  }
  next.countries = countries;
}

/**
 * A zone's members that leave it this turn – `stay`, who used its money, and `members`, who still do – pay the others across
 * a border: a leaver every member that was, one that stays every leaver (breakLinks). The zone's end leaves no members.
 */
function divide(next: GameState, z: CurrencyZone, stay: readonly string[], members: readonly string[]): void {
  const leaving = stay.filter((t) => !members.includes(t));
  if (!leaving.length) return;
  const whole = [...new Set([...z.members, ...(z.left ?? []).map((l) => l.tag)])].reduce((n, t) => n + gdpOf(next, t), 0);
  if (whole <= 0) return;
  const was = stay.reduce((n, t) => n + gdpOf(next, t), 0);
  const out = leaving.reduce((n, t) => n + gdpOf(next, t), 0);
  const lost = new Map<string, number>();
  for (const t of leaving) lost.set(t, (was - gdpOf(next, t)) / whole);
  for (const t of members) lost.set(t, out / whole);
  breakLinks(next, lost);
}

/** The zones in use (none ended). */
export const liveZones = (state: Pick<GameState, "zones">): CurrencyZone[] => (state.zones ?? []).filter((z) => !z.end);

/** The live zone a country's money is in, if any. */
export const zoneOf = (state: Pick<GameState, "zones">, tag: string): CurrencyZone | undefined => liveZones(state).find((z) => z.members.includes(tag));

const chance = (rate: number, years: number) => 1 - Math.exp(-rate * Math.max(0, years));

/**
 * A union that ended this turn leaves its money to its heirs: the republics of it that are awake with an economy – those
 * that left before it ended too, still on its money – with the successor as the core. None for fewer than two, or with no
 * successor: then the heirs' money divides them at once, and the links their union's end left break with it (divide).
 * In place.
 */
export function foundZone(state: GameState, next: GameState, union: string, core: string | undefined, date: string): void {
  if (next.zones?.some((z) => z.union === union)) return;
  const u = state.unions?.find((x) => x.union === union);
  if (!u) return;
  const tags = [...new Set([...(core ? [core] : []), ...u.republics.map((r) => r.tag)])];
  const members = tags.filter((t) => t !== union && next.countries[t]?.economy && !next.countries[t].dormant);
  if (members.length < 2) return;
  const zone: CurrencyZone = { union, core: core ?? "", members, since: date };
  if (!core || !members.includes(core)) {
    divide(next, zone, members, []);
    return;
  }
  next.zones = [...(next.zones ?? []), zone];
}

/** What a turn's zones give the books: the goods drawn out of members with held prices, and who shares whose money. */
export interface ZoneBooks {
  /** A share of GDP a year added to a member's money overhang (OUTFLOW). */
  outflow: Map<string, number>;
  /** Each live zone's members, as they stand for the turn's books. */
  members: string[][];
}

/**
 * A zone's turn, before the books: members that leave – by an order ("currency": "own" in their economy entry) or a roll
 * on their nation (EXIT_RATE) –, the core's leaving ending the zone; and members whose prices the core's freeing leaves
 * held decide (FOLLOW_RATE): they defend their market and leave (DEFEND_SHARE), or follow – their plan falls to the
 * core's, so they print their deficit into the common money (economy.ts Economy.unbanked). The player's money and prices are
 * its own law: it leaves and decides by its orders. Writes next.zones and next.planned. In place.
 */
export function zoneTurn(state: GameState, next: GameState, own: ReadonlySet<string>, years: number, date: string): ZoneBooks {
  const books: ZoneBooks = { outflow: new Map(), members: [] };
  if (!next.zones?.some((z) => !z.end)) return books;
  const game = state.seed ?? state.id ?? "";
  const turn = state.turn ?? 0;
  const pull = (tag: string) => EXIT_RATE * nationalismOf(state, tag) ** EXIT_POWER;
  next.zones = next.zones.map((z) => {
    if (z.end) return z;
    const left = [...(z.left ?? [])];
    const go = (tag: string, how: "own" | "coupons") => left.push({ tag, date, how });
    const stay = z.members.filter((t) => next.countries[t]?.economy && !next.countries[t].dormant);
    for (const t of z.members) if (!stay.includes(t)) go(t, "own");
    // The core leaves, and the zone ends with it.
    if (!stay.includes(z.core) || own.has(z.core) || (z.core !== next.player && roll(game, turn, `zone:exit:${z.union}:${z.core}`) < chance(pull(z.core), years))) {
      for (const t of stay) if (t !== z.core) go(t, "own");
      if (stay.includes(z.core)) go(z.core, "own");
      divide(next, z, stay, []);
      return { ...z, members: [], left, end: date };
    }
    const members = [z.core];
    const core = plannedness(next, z.core);
    for (const t of stay) {
      if (t === z.core) continue;
      if (own.has(t) || (t !== next.player && roll(game, turn, `zone:exit:${z.union}:${t}`) < chance(pull(t), years))) {
        go(t, "own");
        continue;
      }
      const held = plannedness(next, t) - core;
      if (held > 0.01 && t !== next.player && roll(game, turn, `zone:follow:${z.union}:${t}`) < chance(FOLLOW_RATE, years)) {
        if (roll(game, turn, `zone:defend:${z.union}:${t}`) < DEFEND_SHARE * nationalismOf(state, t) ** EXIT_POWER) {
          go(t, "coupons");
          continue;
        }
        next.planned = { ...plansOf(next), [t]: core };
      }
      members.push(t);
      const still = plannedness(next, t) - core;
      if (still > 0.01) books.outflow.set(t, OUTFLOW * still);
    }
    if (members.length < 2) {
      for (const t of members) go(t, "own");
      divide(next, z, stay, []);
      return { ...z, members: [], left, end: date };
    }
    // Who left this turn pays the rest across a border: the links the union's end left break (divide).
    divide(next, z, stay, members);
    books.members.push(members);
    return { ...z, members, ...(left.length ? { left } : {}) };
  });
  return books;
}
