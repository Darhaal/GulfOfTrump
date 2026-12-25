import { z } from "zod";
import { addStep, daysBetween } from "./calendar";
import { colonyLand } from "./colonialLand";
import { roll } from "./dice";
import { defaultedLately, stillLent } from "./crises";
import { type Accounts, countArmsBill, defaultLineOf, formatMoney, holdingsOf, IMPORT_COVER, IMPORTS, nationalAccounts, richAtHome, type WorldScale } from "./economy";
import { clamp, exact } from "./num";
import { BARRELS_PER_TONNE } from "./units";
import { countryName } from "./names";
import { BEHIND_TAKES, countsFor, heldBehind } from "./occupation";
import { peopleIn } from "./population";
import { addTension, allied, remember, tieOf } from "./relations";
import type { ResourceType } from "./resources";
import { same } from "./text";
import { countryCentres, distanceKm } from "./trade";
import { zoneOf } from "./liveZones";
import type { AppliedChange, DealBreach, DealCondition, DealTerms, Economy, GameState, Localized, MapRegion, RegionState, ScenarioId, TradeDeal, TradeGood } from "./types";

/**
 * Trade deals: contracts of the player's government with another to sell or
 * buy a good for a few years at an agreed price. Each turn the market offers
 * some — buyers short of what the country has in surplus (grain from its
 * fields, oil, coal, metals from its mines), sellers of what it lacks, arms
 * dealers when it is at war — which the player signs, turns down, or
 * bargains over; the player can also propose a deal of its own or reopen one
 * in force (the talks and the other side's answers: engine/negotiation.ts).
 * A signed deal brings or costs hard currency every turn (or adds to what
 * the buyer owes, on credit, or is paid in goods), refills the stores of a
 * resource bought and shows in the trade books. Deliveries fall short under
 * a blockade, sanctions or a shortage at the seller's, and a deal cut below
 * most of its volume two turns running breaks. A deal binds both sides: its
 * partner's trust grows while it runs, and tearing it up costs it. The game
 * master hears of all of it.
 */

export const TRADE_GOODS = ["grain", "oil", "gas", "coal", "metals", "uranium", "arms"] as const;

const METALS: ResourceType[] = ["iron", "copper", "nickel", "tin", "bauxite"];

/** Below this, $bn a year, a surplus or a lack is not worth a contract: less in the far smaller economies of the world wars. */
export const MIN_TRADE: Record<ScenarioId, number> = { "1914": 0.02, "1933": 0.025, "1939": 0.03, "1950": 0.03, "1957": 0.035, "1964": 0.04, "1973": 0.05, "1979": 0.06, "1991": 0.08, "1999": 0.08, "2014": 0.08, "2022": 0.08 };
/** The smallest contract offered, $bn a year. */
export const smallest = (era: ScenarioId) => Math.max(0.01, round(MIN_TRADE[era] * 0.6));
/** Offers on the market each turn. */
const MAX_OFFERS = 6;
/** New contracts a government can negotiate in one turn: signed offers, talks and its own proposals together. */
export const MAX_NEW_DEALS = 3;
/** Most a country spends on arms from abroad a year, as a share of its GDP. */
export const ARMS_SHARE = 0.04;
/** Most of its GDP an arms maker sells by contract a year. */
export const ARMS_SALES = 0.004;
/** A good the country does not lack can still be bought for stores, up to this share of GDP a year. */
export const STOCKPILE_SHARE = 0.01;
/** Delivered below this share of the volume, a deal is cut short; two turns running and it breaks. */
const STRAIN = 0.6;
/** A shortfall this small the stores cover. */
const SLACK = 0.9;
/**
 * Share of a deal's yearly value that moves the reserves (the rest is the ordinary flow of trade). For arms it is what the
 * seller's treasury keeps: the rest paid for making them; the buyer pays the whole price (`settleDeals`).
 */
const RESERVE_SHARE = 0.2;

/** Value of the world's grain harvest as a share of world output, by era. */
const GRAIN_MARKET: Record<ScenarioId, number> = { "1914": 0.05, "1933": 0.04, "1939": 0.035, "1950": 0.03, "1957": 0.026, "1964": 0.022, "1973": 0.02, "1979": 0.017, "1991": 0.012, "1999": 0.01, "2014": 0.011, "2022": 0.01 };
/** How yields and grain eaten per head grow with income. */
const YIELD = 0.3;
const APPETITE = 0.25;
/**
 * How much of a harvest is the land's doing; the rest is the hands that work
 * it. A crowded country farms what it has more closely – Germany in 1939 grew
 * four fifths of what it ate on land that by its area alone would feed a
 * third of its people, Egypt and India feed far more from their plains than
 * their hectares say – and an empty one cannot till all it owns.
 */
const LAND_SHARE = 0.3;
/**
 * Where the map's terrain reads a country's farmland far from the land it
 * tills, by how many times, by modern country: the FAO's arable land and
 * permanent cropland as shares of the land (the World Bank's series
 * AG.LND.ARBL.ZS and AG.LND.CROP.ZS for 2019–2020, checked on 13 November
 * 2026) against the map's reading. No more than sixfold; Spain, Iran,
 * Algeria and Morocco stand lower than their hectares say, for what dry
 * land yields; Taiwan, which the series leaves out, by its own count.
 * The map calls all of Japan, Korea and Taiwan plains, a third of India
 * mountains, Spain hills, Indonesia and Ceylon jungle, and gives Nepal and
 * Switzerland no valleys. Only where the two are far apart and the harvest
 * read from the map was far from the country's own: the great exporters,
 * whose harvest reads right, are left to the map.
 */
const TILLED: Record<string, number> = {
  // Less than the map says.
  JPN: 0.3,
  KOR: 0.4,
  TWN: 0.5,
  IRQ: 0.55,
  KEN: 0.55,
  TZA: 0.4,
  YEM: 0.3,
  VEN: 0.3,
  ZMB: 0.3,
  ZWE: 0.3,
  AGO: 0.2,
  MOZ: 0.25,
  MDG: 0.15,
  SOM: 0.15,
  // More than the map says.
  UKR: 1.7,
  EGY: 1.9,
  THA: 2,
  VNM: 2,
  ESP: 2,
  IRN: 2,
  AFG: 2.4,
  PAK: 2.4,
  ETH: 2.5,
  ROU: 2.7,
  IND: 3,
  PER: 4,
  DZA: 5,
  MAR: 5,
  CHE: 6,
  IDN: 6,
  LKA: 6,
  NPL: 6,
};
/** How much a km² of each terrain can grow, before fertility. */
const FARMLAND: Record<string, number> = { plains: 1, hills: 0.55, forest: 0.25, wetlands: 0.2, jungle: 0.15, mountains: 0.08, desert: 0.02, tundra: 0 };

/** How much distance puts buyers off, by good: pipelines and coal stay near, grain and uranium go anywhere by sea. */
export const REACH: Record<TradeGood, number> = { gas: 1.6, coal: 1.1, oil: 0.9, metals: 0.9, grain: 0.8, uranium: 0.3, arms: 0.3 };

/** The big arms makers of each era, the only ones that sell arms by the contract. */
export const ARMOURERS: Record<ScenarioId, string[]> = {
  "1914": ["germany", "uk", "france", "usa", "austria-hungary", "russia", "italy", "japan"],
  // Germany's armourers were barred by Versailles and sold through Dutch and Swedish fronts.
  "1933": ["uk", "france", "usa", "czechoslovakia", "italy", "sweden", "belgium", "japan", "ussr"],
  "1939": ["usa", "uk", "germany", "france", "ussr", "italy", "japan", "czechoslovakia", "sweden"],
  "1950": ["usa", "ussr", "uk", "france", "czechoslovakia", "sweden", "belgium"],
  "1957": ["usa", "ussr", "uk", "france", "czechoslovakia", "sweden", "belgium", "italy"],
  "1964": ["usa", "ussr", "uk", "france", "west-germany", "czechoslovakia", "china", "sweden", "italy", "belgium"],
  "1973": ["usa", "ussr", "france", "uk", "west-germany", "czechoslovakia", "china", "italy", "sweden", "israel", "belgium"],
  "1979": ["usa", "ussr", "france", "uk", "west-germany", "czechoslovakia", "china", "italy", "israel", "sweden", "brazil"],
  "1991": ["usa", "ussr", "russia", "france", "uk", "china", "germany", "italy", "israel", "czechoslovakia", "sweden"],
  "1999": ["usa", "russia", "france", "uk", "germany", "china", "israel", "italy", "sweden", "ukraine", "netherlands"],
  "2014": ["usa", "russia", "france", "china", "germany", "italy", "uk", "spain", "israel", "ukraine", "sweden", "czechia"],
  "2022": ["usa", "russia", "france", "china", "germany", "italy", "uk", "spain", "south-korea", "israel", "turkey", "poland", "sweden", "czechia"],
};

/** Prices of the day for the volumes on a contract: $ per tonne (barrel for oil, 1000 m³ for gas, kg for uranium). */
const PRICES: Record<ScenarioId, Partial<Record<TradeGood, number>>> = {
  "1914": { grain: 30, oil: 0.8, coal: 2.5, metals: 3 },
  // Wheat and copper at the Depression's lowest, oil at under a dollar.
  "1933": { grain: 18, oil: 0.9, gas: 12, coal: 3, metals: 3 },
  "1939": { grain: 22, oil: 1.1, gas: 15, coal: 3.5, metals: 4 },
  "1950": { grain: 85, oil: 2.5, gas: 5, coal: 8, metals: 8, uranium: 20 },
  "1957": { grain: 75, oil: 2.1, gas: 7, coal: 9, metals: 9, uranium: 19 },
  "1964": { grain: 65, oil: 1.8, gas: 10, coal: 9, metals: 10, uranium: 17 },
  // October 1973: the posted price is raised from $3 to $5.12 on the 16th; wheat dear after the Soviet purchases of 1972.
  "1973": { grain: 160, oil: 3.5, gas: 25, coal: 12, metals: 18, uranium: 18 },
  // December 1979: oil above thirty dollars after Iran's revolution, uranium near its peak.
  "1979": { grain: 160, oil: 30, gas: 80, coal: 35, metals: 30, uranium: 110 },
  "1991": { grain: 110, oil: 20, gas: 90, coal: 40, metals: 30, uranium: 25 },
  "1999": { grain: 110, oil: 17.5, gas: 70, coal: 30, metals: 25, uranium: 26 },
  "2014": { grain: 240, oil: 100, gas: 400, coal: 80, metals: 110, uranium: 75 },
  "2022": { grain: 330, oil: 95, gas: 600, coal: 250, metals: 120, uranium: 110 },
};

/** The unit a good's volume is counted in. */
export const UNITS: Partial<Record<TradeGood, "mt" | "mbbl" | "bcm" | "t">> = { grain: "mt", coal: "mt", metals: "mt", oil: "mbbl", gas: "bcm", uranium: "t" };

/**
 * A good's yearly volume on a contract in its unit (millions of tonnes,
 * millions of barrels, bcm, tonnes). With the world's scale a resource is
 * counted the way the resource ledger counts it, so a contract and the
 * surplus it comes from read in the same tonnes; otherwise at the day's prices.
 */
export function volumeOf(good: TradeGood, value: number, era: ScenarioId, world?: WorldScale): number | null {
  const type = good as ResourceType;
  const perPoint = world?.perPoint[type];
  const pointPrice = world?.price[type];
  let v: number;
  if (perPoint && pointPrice && (good === "oil" || good === "gas" || good === "coal" || good === "uranium")) {
    const units = (value / pointPrice) * perPoint;
    v = good === "oil" ? (units * BARRELS_PER_TONNE) / 1e6 : good === "gas" ? units / 1e9 : good === "uranium" ? units : units / 1e6;
  } else {
    const price = PRICES[era][good];
    if (!price) return null;
    const units = (value * 1e9) / price;
    v = good === "gas" ? units / 1e6 : good === "uranium" ? units / 1000 : units / 1e6;
  }
  return v >= 10 ? Math.round(v) : Math.round(v * 10) / 10;
}

export interface TradeOffer {
  id: string;
  partner: string;
  good: TradeGood;
  /** What the player does: sells to the partner, or buys from it. */
  side: "sell" | "buy";
  /** $bn a year. */
  value: number;
  /** Price against the market, %. */
  premium: number;
  years: number;
  /** The partner's surplus or lack of the good, $bn a year: why it wants the deal. */
  need: number;
}

/** The step contracts for goods other than arms are counted in, $bn a year. */
export const TRADE_STEP = 0.01;

/**
 * The step contracts for arms are counted in, $bn a year: a ten-thousandth of the buyer's GDP rounded down to a power of
 * ten, never over the step of other goods. The ten-thousandth is our choice, not a figure from a source: it leaves the
 * want of a country at peace, 0.3% of its GDP (negotiation.ts `appraise`), thirty steps or more, so that every buyer can order.
 * In one step for all, a country of under $1.7bn ordered nothing: 47 of the 71 of September 1939.
 */
export const orderStep = (gdp: number) => Math.min(TRADE_STEP, Number((10 ** Math.floor(Math.log10(Math.max(0.01, gdp) * 1e-4) + 1e-9)).toPrecision(1)));

/** The step a contract is counted in: for arms, by the economy that buys them. */
export const stepOf = (state: Pick<GameState, "countries" | "player">, d: Pick<TradeDeal, "good" | "side" | "partner">) =>
  d.good === "arms" ? orderStep(state.countries[d.side === "sell" ? d.partner : state.player]?.economy?.gdp ?? 0) : TRADE_STEP;

/** A sum on its step, with none of the binary dust a product of steps leaves. */
export const onStep = (v: number, step: number) => exact(Math.round(v / step) * step);

export const round = (v: number, digits = 2) => Math.round(v * 10 ** digits) / 10 ** digits;

/** A steady pseudo-random number in [0, 1) for a key, so offers stay put within a turn. */
function hash(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

/** A country's grain: what its land grows and what its people eat, in the same units, and the world price of a unit in $bn. */
export interface GrainBook {
  harvest: number;
  need: number;
  price: number;
  /** A metropole's own soil apart from the colonies it rules (engine/colonialLand.ts): what is grown and eaten at home. */
  home?: { harvest: number; need: number };
  /**
   * What an occupier takes of the harvest of the land it holds over the sea, behind the front (BEHIND_TAKES, as from
   * land behind the front overland, engine/occupation.ts): shipped to the metropole whatever the people there lack.
   * Its colonies and the land it owns over the sea feed themselves first.
   */
  taken?: number;
}

/** The part of a country's state the grain books read. */
type GrainState = Pick<GameState, "countries" | "regions" | "scenarioId"> & Partial<Pick<GameState, "colonies" | "date">>;

/** Each country's surplus (+) or lack (−) of grain, $bn a year: harvest against mouths to feed. */
export function grainBalances(state: GrainState, map: Record<string, MapRegion>): Map<string, number> {
  const out = new Map<string, number>();
  for (const [tag, g] of grainBooks(state, map)) out.set(tag, round((g.harvest - g.need) * g.price));
  return out;
}

/**
 * Every country's harvest and the grain its people eat. Land grows by its
 * area, fertility and terrain and by the hands on it (LAND_SHARE), more where
 * farmers are richer, for whoever holds it; people eat by their number, more
 * where they are richer. The world eats what it grows. The colonies a
 * metropole rules, and the land it rules overseas (`overseas`), are a field of
 * their own, apart from its own soil: what they grow feeds them first, and
 * reaches the metropole over the sea. Of the land it only holds there, behind
 * the front, the occupier takes its share first (`taken`), as from land
 * behind the front overland: its people eat what is left.
 */
export function grainBooks(state: GrainState, map: Record<string, MapRegion>, overseas?: ReadonlySet<string>, colonial: ReadonlySet<string> = colonyLand(state, map)): Map<string, GrainBook> {
  const COLONIES = "|colonies";
  const HELD = "|held";
  // Land ruled over the sea from the metropole (engine/provision.ts landOverseas) is booked with the colonies: it feeds its
  // own people first and the metropole only over the sea. The part of it held behind the front, owned by another, is a
  // field of its own, the occupier's share of which is taken first.
  const field = (tag: string, id: string, r: RegionState) =>
    overseas?.has(id) && r.owner !== tag && heldBehind(r) ? tag + HELD : (colonial.has(id) && r.owner === tag) || overseas?.has(id) ? tag + COLONIES : tag;
  // Mouths by the country they count for, at home and in its colonies; hands and land by who holds the province.
  const people = new Map<string, number>();
  const away = new Map<string, number>();
  const hands = new Map<string, number>();
  const land = new Map<string, number>();
  for (const id of Object.keys(state.regions)) {
    const r = state.regions[id];
    const p = map[id];
    if (!p) continue;
    const n = peopleIn(r, p);
    const by = countsFor(r);
    people.set(by, (people.get(by) ?? 0) + n);
    if ((colonial.has(id) && r.owner === by) || (overseas?.has(id) && r.controller === by)) away.set(by, (away.get(by) ?? 0) + n);
    const k = field(r.controller, id, r);
    hands.set(k, (hands.get(k) ?? 0) + n);
    land.set(k, (land.get(k) ?? 0) + p.area * (p.fertility / 100) ** 2 * (FARMLAND[p.terrain] ?? 0.2) * (TILLED[p.adm0] ?? 1));
  }
  // Income per head, $: richer farmers get more from a field, richer people eat (and feed their herds) more grain.
  const income = (tag: string) => {
    const n = people.get(tag) ?? 0;
    return Math.max(300, n > 0 ? ((state.countries[tag]?.economy?.gdp ?? 0) * 1e6) / n : 0);
  };
  const harvest = new Map<string, number>();
  const grownAway = new Map<string, number>();
  const taken = new Map<string, number>();
  let worldHarvest = 0;
  for (const [k, l] of land) {
    const held = k.endsWith(HELD);
    const away = held || k.endsWith(COLONIES);
    const tag = held ? k.slice(0, -HELD.length) : away ? k.slice(0, -COLONIES.length) : k;
    const n = hands.get(k) ?? 0;
    const h = l > 0 && n > 0 ? l ** LAND_SHARE * n ** (1 - LAND_SHARE) * income(tag) ** YIELD : 0;
    harvest.set(tag, (harvest.get(tag) ?? 0) + h);
    if (away) grownAway.set(tag, (grownAway.get(tag) ?? 0) + h);
    if (held) taken.set(tag, (taken.get(tag) ?? 0) + h * BEHIND_TAKES);
    worldHarvest += h;
  }
  const appetite = new Map<string, number>();
  let worldAppetite = 0;
  for (const [tag, n] of people) {
    const w = n * income(tag) ** APPETITE;
    appetite.set(tag, w);
    worldAppetite += w;
  }
  let worldGdp = 0;
  for (const c of Object.values(state.countries)) worldGdp += c.economy?.gdp ?? 0;
  const price = worldHarvest > 0 ? (worldGdp * GRAIN_MARKET[state.scenarioId]) / worldHarvest : 0;
  const out = new Map<string, GrainBook>();
  for (const tag of Object.keys(state.countries)) {
    const need = worldAppetite > 0 ? (worldHarvest * (appetite.get(tag) ?? 0)) / worldAppetite : 0;
    const book: GrainBook = { harvest: harvest.get(tag) ?? 0, need, price };
    const n = people.get(tag) ?? 0;
    const far = away.get(tag) ?? 0;
    if (far > 0 && far < n) {
      book.home = { harvest: book.harvest - (grownAway.get(tag) ?? 0), need: (need * (n - far)) / n };
      if (taken.get(tag)) book.taken = taken.get(tag);
    }
    out.set(tag, book);
  }
  return out;
}

/** Surplus (+) or lack (−) of one good for a country, $bn a year. Arms are judged separately. */
export function balanceOf(good: TradeGood, a: Accounts | undefined, grain: number): number {
  if (good === "grain") return grain;
  if (!a) return 0;
  if (good === "metals") return METALS.reduce((s, t) => s + (a.trade[t] ?? 0), 0);
  if (good === "arms") return 0;
  return a.trade[good as ResourceType] ?? 0;
}

/** Whether two governments can sign anything: not at war, not under full sanctions either way. */
export function canTrade(state: Pick<GameState, "wars" | "sanctions">, a: string, b: string): boolean {
  for (const w of state.wars) {
    if (w.truce) continue;
    if ((w.attackers.includes(a) && w.defenders.includes(b)) || (w.attackers.includes(b) && w.defenders.includes(a))) return false;
  }
  return !(state.sanctions ?? []).some((s) => s.scope === "full" && ((s.by === a && s.against === b) || (s.by === b && s.against === a)));
}

/** Countries a country fights, truces aside. */
export function foesOf(state: Pick<GameState, "wars">, tag: string): Set<string> {
  const out = new Set<string>();
  for (const w of state.wars) {
    if (w.truce) continue;
    if (w.attackers.includes(tag)) w.defenders.forEach((t) => out.add(t));
    if (w.defenders.includes(tag)) w.attackers.forEach((t) => out.add(t));
  }
  return out;
}
const enemiesOf = foesOf;

export const open = (d: TradeDeal) => d.status === "active" || d.status === "proposed";

/** $bn a year already under contract (in force or on the table) for a good, one way; with one partner if named; one deal left out. */
export function committed(deals: TradeDeal[], good: TradeGood, side: "sell" | "buy", partner?: string, except?: string): number {
  return deals.filter((d) => open(d) && d.id !== except && d.good === good && d.side === side && (!partner || d.partner === partner)).reduce((s, d) => s + d.value, 0);
}

/** What a contract can be paid with in kind: not weapons, which settleDeals sends only as what a contract is for. */
export const PAY_GOODS: readonly TradeGood[] = TRADE_GOODS.filter((g) => g !== "arms");

/**
 * $bn a year of a good a country has promised as payment for arms, in force or on the table, but by the contract named,
 * when its own terms are being changed: what settleDeals takes for them. Not part of spareGood, which fills the stores
 * those contracts draw on.
 */
export function goodsPromised(state: Pick<GameState, "player" | "deals">, tag: string, good: TradeGood, except?: string): number {
  return (state.deals ?? []).reduce((n, d) => {
    if (!open(d) || d.id === except || d.good !== "arms" || (d.side === "sell" ? d.partner : state.player) !== tag) return n;
    // A contract reopened stands on its old terms while the partner's counter waits, and may be signed on the new ones.
    const counter = d.talking ? d.rounds?.at(-1)?.terms : undefined;
    return n + Math.max(...(counter ? [d, counter] : [d]).map((t) => (t.pay === "goods" && t.payGood === good ? t.value * (1 + t.premium / 100) : 0)));
  }, 0);
}

/** New contracts the player can still make this turn: deals signed this turn and talks under way count alike. */
export function dealsLeft(state: Pick<GameState, "deals" | "turn">): number {
  const made = (state.deals ?? []).filter((d) => d.turn === state.turn && open(d)).length;
  return Math.max(0, MAX_NEW_DEALS - made);
}

/** A deal in force by which the player sells or buys a good from one partner alone. */
export function exclusiveWith(state: Pick<GameState, "deals">, good: TradeGood, side: "sell" | "buy"): string | undefined {
  return (state.deals ?? []).find((d) => d.status === "active" && d.good === good && d.side === side && d.conditions?.some((c) => c.kind === "exclusivity" && c.by === "player"))?.partner;
}

/** The books a deal is judged by, worked out once: every country's accounts and grain. */
export interface TradeBooksNow {
  accounts: Map<string, Accounts>;
  grain: Map<string, number>;
}

export function booksNow(state: GameState, map: Record<string, MapRegion>): TradeBooksNow {
  return { accounts: nationalAccounts(state, map), grain: grainBalances(state, map) };
}

/** Whether the player's government makes arms to sell by contract. */
export const makesArms = (state: Pick<GameState, "scenarioId">, tag: string) => ARMOURERS[state.scenarioId].includes(tag);

/**
 * How much more of a good the player can contract, $bn a year: a surplus to
 * sell or a lack to buy, less what is already under contract (but the deal
 * named, when its own terms are being changed) and, of a good to sell, what is
 * promised as payment for arms; arms up to a share of GDP,
 * and sold only by an arms maker; a good it does not lack, a little for its
 * stores. Nothing to anyone else of a good the player has promised one
 * partner alone.
 */
export function capacity(state: GameState, map: Record<string, MapRegion> | null, good: TradeGood, side: "sell" | "buy", books?: TradeBooksNow, except?: string): number {
  const gdp = state.countries[state.player]?.economy?.gdp ?? 0;
  const deals = state.deals ?? [];
  const exclusive = exclusiveWith(state, good, side);
  if (exclusive && exclusive !== deals.find((d) => d.id === except)?.partner) return 0;
  if (good === "arms") return side === "buy" ? onStep(Math.max(0, gdp * ARMS_SHARE - committed(deals, "arms", "buy", undefined, except)), orderStep(gdp)) : makesArms(state, state.player) ? round(Math.max(0, gdp * ARMS_SALES - committed(deals, "arms", "sell", undefined, except))) : 0;
  const b = books ?? (map ? booksNow(state, map) : null);
  if (!b) return 0;
  const balance = balanceOf(good, b.accounts.get(state.player), b.grain.get(state.player) ?? 0);
  const room = side === "sell" ? Math.max(0, balance) : Math.max(-balance, gdp * STOCKPILE_SHARE);
  const paid = side === "sell" ? goodsPromised(state, state.player, good, except) : 0;
  return round(Math.max(0, room - committed(deals, good, side, undefined, except) - paid));
}

/**
 * This turn's offers to the player: buyers of its surpluses, sellers of
 * what it lacks, and arms when it fights. The same within a turn; a deal
 * signed, proposed or turned down takes its offer off the market.
 */
export function tradeOffers(state: GameState, map: Record<string, MapRegion>): TradeOffer[] {
  const player = state.player;
  const mine = state.countries[player]?.economy;
  if (!mine || !Object.values(state.regions).some((r) => r.owner === player) || !dealsLeft(state)) return [];
  const accounts = nationalAccounts(state, map);
  const grain = grainBalances(state, map);
  const at = countryCentres(state, map);
  const deals = state.deals ?? [];
  const min = MIN_TRADE[state.scenarioId];
  const taken = (partner: string, good: TradeGood, side: "sell" | "buy") =>
    deals.some((d) => d.good === good && d.side === side && (d.partner === partner || (d.status === "declined" && d.turn === state.turn && d.partner === partner)) && (open(d) || d.status === "declined"));
  // At war, the enemy and whoever shares a bloc with it are no partners.
  const enemies = enemiesOf(state, player);
  const blocs = state.alliances.filter((b) => b.members.length < 60);
  const sides = new Set(blocs.filter((b) => b.members.some((m) => enemies.has(m))).flatMap((b) => b.members));
  const partners = Object.values(state.countries).filter(
    (c) => c.tag !== player && !c.dormant && (c.economy?.gdp ?? 0) > 0 && at.has(c.tag) && canTrade(state, player, c.tag) && !enemies.has(c.tag) && !sides.has(c.tag),
  );
  const far = (tag: string) => Math.max(500, at.has(player) ? distanceKm(at.get(player)!, at.get(tag)!) : 3000);
  const offers: TradeOffer[] = [];
  const key = (side: string, good: string, tag: string) => `${state.turn}-${side}-${good}-${tag}`;

  // What is left once the contracts already made are counted, on both sides.
  const mineOf = (good: TradeGood) => {
    const b = balanceOf(good, accounts.get(player), grain.get(player) ?? 0);
    return b > 0 ? Math.max(0, b - committed(deals, good, "sell") - goodsPromised(state, player, good)) : Math.min(0, b + committed(deals, good, "buy"));
  };
  const theirs = (good: TradeGood, tag: string) => {
    const b = balanceOf(good, accounts.get(tag), grain.get(tag) ?? 0);
    return b < 0 ? Math.min(0, b + committed(deals, good, "sell", tag)) : Math.max(0, b - committed(deals, good, "buy", tag));
  };
  const offer = (side: "sell" | "buy", good: TradeGood, have: number) => {
    // A good promised to one partner alone is offered to no one else.
    if (exclusiveWith(state, good, side)) return;
    // The partner who wants it most, nearer and keener first, with a little luck of the turn.
    let best: { tag: string; score: number; need: number } | null = null;
    for (const c of partners) {
      const need = theirs(good, c.tag);
      // Too small a need for a contract worth signing.
      if (Math.abs(need) < Math.max(min, Math.abs(have) * 0.08) || (side === "sell" ? need > 0 : need < 0)) continue;
      if (taken(c.tag, good, side)) continue;
      // A partner already offering something this turn is less likely to offer again.
      const again = offers.some((o) => o.partner === c.tag) ? 0.4 : 1;
      const score = (Math.abs(need) ** 0.5 / far(c.tag) ** REACH[good]) * (0.6 + 0.8 * hash(key(side, good, c.tag))) * again;
      if (!best || score > best.score) best = { tag: c.tag, score, need };
    }
    if (!best) return;
    const value = round(Math.max(smallest(state.scenarioId), Math.min(Math.abs(have) * 0.5, Math.abs(best.need) * 0.45)), 2);
    const luck = hash(key("terms", good, best.tag));
    offers.push({
      id: `offer-${key(side, good, best.tag)}`,
      partner: best.tag,
      good,
      side,
      value,
      // A keen buyer pays over the market, a keen seller gives a discount.
      premium: Math.round((luck - 0.4) * 20) * (side === "sell" ? 1 : -1),
      years: 1 + Math.floor(luck * 3),
      need: round(best.need),
    });
  };

  const goods = TRADE_GOODS.filter((g) => g !== "arms").map((g) => ({ g, have: mineOf(g) }));
  for (const { g, have } of goods.filter((x) => x.have > min).sort((a, b) => b.have - a.have).slice(0, 4)) offer("sell", g, have);
  for (const { g, have } of goods.filter((x) => x.have < -min).sort((a, b) => a.have - b.have).slice(0, 2)) offer("buy", g, have);

  // At war: arms from the big economies that are not on the other side.
  const armsRoom = mine.gdp * ARMS_SHARE - committed(deals, "arms", "buy");
  const armsStep = orderStep(mine.gdp);
  if (enemies.size && armsRoom >= armsStep) {
    const friends = new Set(blocs.filter((b) => b.members.includes(player)).flatMap((b) => b.members));
    const sanctioners = new Set((state.sanctions ?? []).filter((s) => enemies.has(s.against)).map((s) => s.by));
    // Whoever shares a bloc with the enemy will not arm its victim; members of blocs the enemy is not in are its rivals.
    const rivals = new Set(blocs.filter((b) => (b.kind ?? "alliance") === "alliance" && !b.members.some((m) => enemies.has(m))).flatMap((b) => b.members));
    const armourers = new Set(ARMOURERS[state.scenarioId]);
    const sellers = partners
      .filter((c) => armourers.has(c.tag) && !enemies.has(c.tag) && !sides.has(c.tag) && !taken(c.tag, "arms", "buy"))
      .map((c) => ({ c, score: c.economy!.gdp * (friends.has(c.tag) || sanctioners.has(c.tag) ? 4 : rivals.has(c.tag) ? 3 : 1) * (0.6 + 0.8 * hash(key("buy", "arms", c.tag))) }))
      .sort((a, b) => b.score - a.score);
    const seller = sellers[0]?.c;
    if (seller) {
      const luck = hash(key("terms", "arms", seller.tag));
      offers.push({
        id: `offer-${key("buy", "arms", seller.tag)}`,
        partner: seller.tag,
        good: "arms",
        side: "buy",
        value: Math.max(armsStep, onStep(Math.min(armsRoom * 0.6, seller.economy!.gdp * 0.002), armsStep)),
        premium: Math.round(luck * 15),
        years: 1 + Math.floor(luck * 2),
        need: 0,
      });
    }
  }
  return offers.filter((o) => o.good === "arms" || o.value >= min / 2).slice(0, MAX_OFFERS);
}

/** What the player can sell or must buy, $bn a year, biggest first. */
export function tradePosition(state: GameState, map: Record<string, MapRegion>): { good: TradeGood; balance: number; contracted: number }[] {
  const a = nationalAccounts(state, map).get(state.player);
  const grain = grainBalances(state, map).get(state.player) ?? 0;
  const deals = state.deals ?? [];
  return TRADE_GOODS.filter((g) => g !== "arms")
    .map((good) => {
      const balance = round(balanceOf(good, a, grain));
      const contracted = balance >= 0 ? committed(deals, good, "sell") + goodsPromised(state, state.player, good) : committed(deals, good, "buy");
      return { good, balance, contracted: round(contracted) };
    })
    .filter((x) => Math.abs(x.balance) >= MIN_TRADE[state.scenarioId])
    .sort((a, b) => b.balance - a.balance);
}

/** A date some whole years on. */
export function yearsFrom(from: string, n: number): string {
  let d = from;
  for (let i = 0; i < n; i++) d = addStep(d, "year");
  return d;
}
const years = yearsFrom;

/** The terms alone of a deal or an offer, money and no conditions left out. */
export function termsOf(t: DealTerms): DealTerms {
  return {
    value: t.value,
    premium: t.premium,
    years: t.years,
    ...(t.pay && t.pay !== "money" ? { pay: t.pay } : {}),
    ...(t.pay === "goods" && t.payGood ? { payGood: t.payGood } : {}),
    ...(t.conditions?.length ? { conditions: t.conditions.map((c) => ({ kind: c.kind, by: c.by })) } : {}),
  };
}

/** A deal put on the table this turn, with the terms given. */
export function tableDeal(state: Pick<GameState, "turn" | "date">, o: Pick<TradeOffer, "partner" | "good" | "side"> & DealTerms, origin: TradeDeal["origin"]): TradeDeal {
  return {
    id: `deal-${state.turn}-${o.side}-${o.good}-${o.partner}`,
    partner: o.partner,
    good: o.good,
    side: o.side,
    ...termsOf(o),
    since: state.date,
    until: years(state.date, o.years),
    status: "proposed",
    origin,
    turn: state.turn,
  };
}

/** The player signs an offer the market has now (looked up again, so a stale or repeated click does nothing): in force at once. */
export function signOffer(state: GameState, id: string, map: Record<string, MapRegion>, now = new Date()): GameState {
  const offer = tradeOffers(state, map).find((o) => o.id === id);
  if (!offer) return state;
  const deal: TradeDeal = { ...tableDeal(state, offer, "offer"), status: "active" };
  return { ...state, deals: [...(state.deals ?? []).filter((d) => d.id !== deal.id), deal], updatedAt: now.toISOString() };
}

/** The player turns an offer down; it leaves the market for this turn. */
export function declineOffer(state: GameState, offer: TradeOffer, now = new Date()): GameState {
  const deal: TradeDeal = { ...tableDeal(state, offer, "player"), status: "declined" };
  return { ...state, deals: [...(state.deals ?? []), deal], updatedAt: now.toISOString() };
}

/**
 * A proposal of the player's put on the table as it stands, cut to what the
 * country can deliver, with no answer yet. The talks (engine/negotiation.ts)
 * answer at once; a proposal left like this (a save from before the talks)
 * gets the engine's answer when the turn is played.
 */
export function proposeDeal(state: GameState, terms: Pick<TradeOffer, "partner" | "good" | "side"> & DealTerms, map: Record<string, MapRegion>, now = new Date()): GameState {
  const mine = state.countries[state.player]?.economy;
  if (!mine || !state.countries[terms.partner] || terms.partner === state.player || !dealsLeft(state)) return state;
  const room = capacity(state, map, terms.good, terms.side);
  const step = stepOf(state, terms);
  if (room < step) return state;
  const deal = tableDeal(
    state,
    {
      ...terms,
      value: onStep(clamp(terms.value, step, room), step),
      premium: Math.round(clamp(terms.premium, -50, 50)),
      years: Math.round(clamp(terms.years, 1, 10)),
    },
    "player",
  );
  return { ...state, deals: [...(state.deals ?? []).filter((d) => d.id !== deal.id), deal], updatedAt: now.toISOString() };
}

/** The player withdraws a proposal or tears up a deal in force: the partner remembers it when the turn is played. */
export function cancelDeal(state: GameState, id: string, now = new Date()): GameState {
  const deals = (state.deals ?? []).flatMap((d) => {
    if (d.id !== id) return [d];
    if (d.status !== "active") return [];
    const ended: TradeDeal = { ...d, status: "ended", note: "cancelled" };
    delete ended.talking;
    return [ended];
  });
  return { ...state, deals, updatedAt: now.toISOString() };
}

/** The model's notes on the turn's deals and news of broken ones; its verdicts on proposals count only for a save from before the talks played without the map. */
export const dealsField = z
  .array(z.object({ deal: z.string().trim().min(1).max(120), status: z.enum(["accepted", "rejected", "broken"]), note: z.string().trim().max(400).default("") }))
  .max(12)
  .default([]);

/**
 * How much a deal binds its two sides, 0–100: what it is worth against the
 * partner's economy, for how long, and the political terms it carries. A
 * long gas contract with a small neighbour binds it closely; a year of grain
 * sold to a great power hardly at all.
 */
export function bindingOf(state: Pick<GameState, "countries">, d: Pick<TradeDeal, "partner" | "value" | "years" | "conditions">): number {
  const gdp = Math.max(0.01, state.countries[d.partner]?.economy?.gdp ?? 0);
  const political = (d.conditions ?? []).filter((c) => c.kind !== "exclusivity" && c.kind !== "technology").length;
  return Math.round(clamp((d.value / gdp) * 1500 * clamp(d.years / 5, 0.4, 1.6) + 8 * political, 0, 100));
}

/** The offers the player made in a deal's talks. */
export const playerRounds = (d: Pick<TradeDeal, "rounds">) => (d.rounds ?? []).filter((r) => r.by === "player").length;

/** Whether a partner the game master says broke a deal had a cause the engine sees: deliveries cut, sanctions between them, distrust, a new government, or the land that made the good lost. */
function causeToBreak(next: GameState, d: TradeDeal, books: TradeBooksNow | null): boolean {
  if (d.strain) return true;
  const player = next.player;
  if ((next.sanctions ?? []).some((s) => (s.by === d.partner && s.against === player) || (s.by === player && s.against === d.partner))) return true;
  if (tieOf(next, d.partner, player).trust <= -20) return true;
  const course = next.countries[d.partner]?.course;
  if (course && course.set.how !== "start" && course.set.date > d.since) return true;
  // A partner that sells and has lost what it sold from.
  if (books && d.side === "buy" && d.good !== "arms") {
    const left = balanceOf(d.good, books.accounts.get(d.partner), books.grain.get(d.partner) ?? 0);
    if (left < STRAIN * committed(next.deals ?? [], d.good, "buy", d.partner)) return true;
  }
  return false;
}

/** The name of a treaty of mutual assistance a deal's terms found. */
function treatyName(state: GameState, a: string, b: string): Localized {
  const names = (tag: string): Localized => {
    const n = state.countries[tag]?.name;
    if (n && typeof n !== "string") return n;
    return countryName(tag) ?? same(n ?? tag);
  };
  const x = names(a);
  const y = names(b);
  return { en: `${x.en}–${y.en} Treaty of Mutual Assistance`, ru: `${x.ru} – ${y.ru}: договор о взаимной помощи`, uk: `${x.uk} – ${y.uk}: договір про взаємну допомогу` };
}

/** A deal that ends takes the alliance its terms founded with it. */
function endAlliance(next: GameState, d: TradeDeal, applied: AppliedChange[]): void {
  if (!d.alliance) return;
  const a = next.alliances.find((x) => x.id === d.alliance);
  if (!a) return;
  next.alliances = next.alliances.filter((x) => x !== a);
  applied.push({ kind: "alliance-ended", alliance: a.id, name: a.name, members: [...a.members] });
}

/** Money taken off what a government owes abroad, and off its whole debt with it. */
function lessDebt(e: Economy, sum: number): void {
  e.debt = exact(Math.max(0, e.debt - sum));
  // What it owed the seller was owed abroad (Economy.foreignDebt): it goes with the debt.
  if (e.foreignDebt !== undefined) e.foreignDebt = exact(Math.max(0, Math.min(e.debt, e.foreignDebt - sum)));
}

/**
 * What a buyer on credit owes comes due when the deal ends. A buyer lenders still trust borrows it elsewhere and pays the
 * seller; what they will not lend (crises.ts stillLent) it pays from its reserves above three months of imports; the rest is
 * told in the chronicle, held against a player who did not pay, and stands as arrears (Economy.arrears), still a part of its
 * debt, until it is paid (settleDeals). Between two at war nothing is paid: all of it waits as arrears for the peace
 * (`arrearsOf`; Treaty of Versailles, art. 296: debts whose payment the war suspended were settled after it). With one of
 * the governments `gone` all of it is lost. With one of them a union that ended this turn it `waits` as arrears too, untold:
 * its heirs take the debt or the claim with the rest of its money (engine/union.ts inheritUnionMoney). A player that could
 * not pay has not failed to: nothing is told of a debt to a seller that is no more, or to one at war with it, unless the
 * player is among the attackers of that war.
 * `economies`: the books of a turn already kept, which replace the countries' own.
 */
function settleOwed(next: GameState, d: TradeDeal, applied: AppliedChange[], to: string, how: { gone?: boolean; waits?: boolean; economies?: Record<string, Economy> } = {}): void {
  if (!d.owed) return;
  const seller = d.side === "sell" ? next.player : d.partner;
  const buyer = d.side === "sell" ? d.partner : next.player;
  const books = (tag: string) => (how.economies ? how.economies[tag] : undefined) ?? next.countries[tag]?.economy;
  const s = books(seller);
  const b = books(buyer);
  const pays = b && !how.gone && !how.waits && !foesOf(next, buyer).has(seller);
  const lent = pays ? Math.min(d.owed, stillLent(b, next.scenarioId, next.date) * Math.max(0.01, b.gdp)) : 0;
  const cash = pays ? Math.min(d.owed - lent, spareReserves(b, next.scenarioId)) : 0;
  const lost = d.owed - lent - cash;
  // The dust of the sums, not a loss: half a million dollars at most, a hundredth of a small debt.
  const dust = lost < Math.min(0.0005, 0.01 * d.owed);
  if (b) {
    b.reserves = exact(b.reserves - cash);
    lessDebt(b, how.gone || dust ? cash + lost : cash);
    if (!how.gone && !dust) b.arrears = { ...b.arrears, [seller]: exact((b.arrears?.[seller] ?? 0) + lost) };
  }
  if (s) s.reserves = exact(s.reserves + lent + cash);
  if (dust || how.waits) return;
  const attacked = () => next.wars.some((w) => !w.truce && w.attackers.includes(buyer) && w.defenders.includes(seller));
  if (buyer === next.player && (how.gone || (foesOf(next, buyer).has(seller) && !attacked()))) return;
  applied.push({ kind: "deal", partner: d.partner, good: d.good, side: d.side, value: d.value, change: "unpaid", owed: exact(lost) });
  if (buyer === next.player && !how.gone) remember(next, d.partner, next.player, "broke-deal", -(5 + bindingOf(next, d) / 3), to);
}

/**
 * A turn for the deals: the talks of the turn told (signed, refused, lapsed,
 * renegotiated), the terms of a deal just signed put in force (a treaty of
 * mutual assistance among them), deals torn up by the player remembered by
 * the partner, deals made impossible by war and full sanctions broken,
 * deals the game master says the partner broke broken if the engine sees a
 * cause. A deal that runs out this turn stays for its last deliveries: it
 * closes with them (settleDeals). Every change goes into the chronicle. A proposal from before the talks (an old save) that the engine
 * could not answer takes the model's verdict, as it used to. `ended`: the unions that ended this turn (engine/union.ts).
 */
export function applyDeals(next: GameState, changes: z.infer<typeof dealsField>, ctx: { turn: number; to: string; from?: string; books?: TradeBooksNow | null; ended?: ReadonlySet<string> }, applied: AppliedChange[]): void {
  const list: TradeDeal[] = [];
  const player = next.player;
  for (const d of next.deals ?? []) {
    const answer = changes.find((c) => c.deal === d.id);
    const note = answer?.note || undefined;
    const talked = (d.rounds ?? []).some((r) => r.turn === ctx.turn);
    const rounds = playerRounds(d);
    const record = (change: Extract<AppliedChange, { kind: "deal" }>["change"], extra: Partial<Extract<AppliedChange, { kind: "deal" }>> = {}) =>
      applied.push({ kind: "deal", partner: d.partner, good: d.good, side: d.side, value: d.value, change, ...(note ? { note } : {}), ...extra });
    if (d.status === "broken") continue;
    if (d.status === "ended") {
      if (d.note === "cancelled") {
        record("cancelled");
        remember(next, d.partner, player, "broke-deal", -(5 + bindingOf(next, d) / 3), ctx.to);
        settleOwed(next, d, applied, ctx.to);
        endAlliance(next, d, applied);
      }
      continue;
    }
    if (d.status === "declined") {
      // Talks the partner ended are news; an offer passed over, or talks the player left, are not.
      const last = d.rounds?.at(-1);
      if (talked && last?.by === "player" && last.answer === "refused") record("rejected", { reason: last.reason, rounds });
      continue;
    }
    const partnerGone = !next.countries[d.partner] || next.countries[d.partner].dormant || !next.countries[d.partner].economy;
    if (d.status === "proposed") {
      if (d.rounds?.length) {
        // The partner's counter left unanswered lapses with the turn.
        record("lapsed", { rounds });
        continue;
      }
      // A proposal from before the talks: the model's verdict, as it used to be.
      if (answer?.status === "accepted" && !partnerGone && canTrade(next, player, d.partner)) {
        list.push({ ...d, status: "active", since: ctx.to, until: years(ctx.to, d.years), note });
        record("signed");
      } else if (answer?.status === "rejected" || partnerGone || d.turn < ctx.turn) record("rejected");
      else list.push(d);
      continue;
    }
    if (ctx.ended?.has(player)) {
      // The player's own union ended, and its contracts with it (union.ts endPlayerUnion); what they left owed passes to its heirs.
      settleOwed(next, d, applied, ctx.to, { waits: true });
      endAlliance(next, d, applied);
      continue;
    }
    const war = Boolean(next.wars.some((w) => !w.truce && ((w.attackers.includes(player) && w.defenders.includes(d.partner)) || (w.attackers.includes(d.partner) && w.defenders.includes(player)))));
    if (partnerGone || !canTrade(next, player, d.partner)) {
      record("broken", { by: "partner", ...(war ? { cause: "war" as const } : partnerGone ? {} : { cause: "sanctions" as const }) });
      settleOwed(next, d, applied, ctx.to, ctx.ended?.has(d.partner) ? { waits: true } : { gone: partnerGone });
      endAlliance(next, d, applied);
      continue;
    }
    if (answer?.status === "broken" && causeToBreak(next, d, ctx.books ?? null)) {
      record("broken", { by: "partner", ...(d.strain ? { cause: d.strain.cause } : {}) });
      settleOwed(next, d, applied, ctx.to);
      endAlliance(next, d, applied);
      continue;
    }
    const fresh = ctx.from !== undefined ? d.since === ctx.from : d.turn === ctx.turn;
    const kept: TradeDeal = { ...d };
    delete kept.talking;
    if (fresh) {
      record("signed", rounds ? { rounds } : {});
      // A deal signed brings the governments closer, the more for the political terms it carries; a treaty of mutual assistance among them is founded.
      const political = (d.conditions ?? []).filter((c) => c.kind !== "exclusivity" && c.kind !== "technology").length;
      remember(next, d.partner, player, "aided", 2 + 3 * political, ctx.to, false);
      if (d.conditions?.some((c) => c.kind === "alliance") && !allied(next, player, d.partner)) {
        const id = `a${ctx.turn}-t-${d.partner}`;
        const name = treatyName(next, player, d.partner);
        next.alliances.push({ id, name, members: [player, d.partner], since: ctx.to, kind: "alliance", until: d.until, founder: player });
        applied.push({ kind: "alliance", alliance: id, name, members: [player, d.partner] });
        kept.alliance = id;
      }
    } else if (talked && d.rounds?.at(-1)?.answer === "accepted") record("renegotiated", { rounds });
    list.push(kept);
  }
  next.deals = list;
  if (!list.length) delete next.deals;
}

/** What the turn's deliveries depend on beyond the books: blockades, the land routes, and where to tell what went short. */
export interface DealSettling {
  /** Share of each country's trade by sea that blockade and raiders cut this period (engine/forces.ts seaCuts). */
  blockade?: Map<string, number>;
  /** Whether two countries trade overland, out of a blockade's reach. */
  overland?: (a: string, b: string) => boolean;
  /** The most money a buyer's contracts for arms from a seller can turn into weapons, $bn, under a treaty that limits it (engine/arsenal.ts treatyRoom). */
  room?: (from: string, to: string) => number;
  /** The turn's chronicle: deliveries cut short and deals broken go into it. Without it nothing is recorded or broken. */
  applied?: AppliedChange[];
  seed?: string;
  turn?: number;
  to?: string;
  /** The turn's days (calendar.ts turnDays): a deal that runs out within them delivers up to its last day and closes. */
  days?: { from: string; to: string };
  /** The unions that ended this turn: what they owe or are owed waits for their heirs (engine/union.ts inheritUnionMoney). */
  ended?: ReadonlySet<string>;
}

/** The reserves a government can spend abroad, $bn: those above the three months of imports it keeps (economy.ts IMPORT_COVER). */
const spareReserves = (e: Economy, era: ScenarioId) => Math.max(0, e.reserves - IMPORT_COVER * IMPORTS[era] * e.gdp);

/**
 * The money a government can find for arms abroad over `years`, $bn: its reserves above the three months of imports it
 * keeps (economy.ts IMPORT_COVER), and what lenders still give it beyond its own deficit (crises.ts stillLent), no
 * further than the debt it would default at (engine/debtLine.ts). In default it has its reserves alone, less what it is
 * behind on (Economy.arrears), which they pay first. The seller's own credit (creditCover) and payment in goods ask no
 * lender, and are not counted here.
 */
export function armsMoney(state: GameState, tag: string, map: Record<string, MapRegion> | null, years = 1, e: Economy | undefined = state.countries[tag]?.economy): number {
  return e && e.gdp > 0 ? Math.max(0, spareReserves(e, state.scenarioId) - arrearsOf(state, tag, e)) + armsLoans(state, tag, map, years, e) : 0;
}

/** What the player can still find a year for one more contract for arms of so many years, $bn: `armsMoney` over the term, less what its others take in money. */
export function armsMoneyLeft(state: GameState, map: Record<string, MapRegion> | null, years: number, except?: string): number {
  const others = (state.deals ?? []).filter((d) => d.status === "active" && d.good === "arms" && d.side === "buy" && (d.pay ?? "money") === "money" && d.id !== except);
  return Math.max(0, armsMoney(state, state.player, map, years) / years - others.reduce((n, d) => n + d.value * (1 + d.premium / 100), 0));
}

/** The part of `armsMoney` lenders give, past the $bn they have `given` it already this turn. */
function armsLoans(state: GameState, tag: string, map: Record<string, MapRegion> | null, years: number, e: Economy, given = 0): number {
  // Its contracts for arms are what this money is for: what they took last turn is no deficit here (Economy.armsBill).
  const lent = stillLent({ ...e, offBudget: Math.max(0, (e.offBudget ?? 0) - (e.armsBill ?? 0)) }, state.scenarioId, state.date) * years * e.gdp - given;
  if (!(lent > 0)) return 0;
  const rich = () => {
    const h = map ? holdingsOf(state, map, tag).get(tag) : undefined;
    return h ? richAtHome(h) : false;
  };
  return Math.min(lent, Math.max(0, defaultLineOf(state, tag, e, e.debt, Boolean(zoneOf(state, tag)), rich) * e.gdp - e.debt));
}

/** What a country has to spare of a good a year, $bn, past what its contracts already sell of it: what it can pay for arms with. */
export function spareGood(state: Pick<GameState, "player" | "deals">, books: Pick<TradeBooksNow, "accounts" | "grain">, tag: string, good: TradeGood): number {
  const sells = (d: TradeDeal) => d.status === "active" && d.good === good && (d.side === "sell" ? state.player : d.partner) === tag;
  const sold = (state.deals ?? []).filter(sells).reduce((n, d) => n + d.value, 0);
  return Math.max(0, balanceOf(good, books.accounts.get(tag), books.grain.get(tag) ?? 0) - sold);
}

/**
 * $bn a government is behind on for goods it took on credit, all its sellers together (Economy.arrears), but those it is at
 * war with. A debt to an enemy waits for the peace: the Treaty of Versailles forbade paying one otherwise than through
 * clearing offices, which settled after the war the debts due before it and those "suspended on account of the declaration
 * of war" (article 296, avalon.law.yale.edu/imt/partx.asp). It cannot be paid (canTrade), and no other seller holds it
 * against the debtor; at the peace it is owed as before.
 */
export function arrearsOf(state: Pick<GameState, "wars">, tag: string, e: Pick<Economy, "arrears">): number {
  if (!e.arrears) return 0;
  const enemies = foesOf(state, tag);
  return Object.entries(e.arrears).reduce((n, [to, sum]) => (enemies.has(to) ? n : n + sum), 0);
}

/** Whether a seller gives the player no credit on its name alone: in default, or behind on what it bought on credit. */
const noName = (state: Pick<GameState, "wars" | "player" | "date">, e: Economy) => defaultedLately(e, state.date) || arrearsOf(state, state.player, e) > 0;

/** Goods a seller takes for a debt: the accounts' own. Not grain, which feeds a country by its contracts in force (grainArriving). */
const PLEDGED = TRADE_GOODS.filter((g) => g !== "arms" && g !== "grain");

/** What a country lacks of a good a year, $bn, past what its contracts with the player already bring it. */
const lackOf = (state: Pick<GameState, "player" | "deals">, accounts: Map<string, Accounts>, tag: string, good: TradeGood) =>
  Math.max(0, -balanceOf(good, accounts.get(tag), 0) - committed(state.deals ?? [], good, tag === state.player ? "buy" : "sell", tag === state.player ? undefined : tag));

/**
 * The most the player can owe a seller on credit over a contract of so many years, $bn; without end while its name is good.
 * A seller lent nothing on the name of a government that had not paid: America's Johnson Act of April 1934 forbade loans to
 * governments in default on their debts to it, Soviet Russia among them by its Attorney General's opinion of 5 May 1934
 * (en.wikipedia.org/wiki/Johnson_Act, oldid 1375548049), and its Neutrality Act of 1939 sold arms to those at war for cash
 * (/Cash_and_carry_(World_War_II), oldid 1369053584). Germany did lend the Soviet Union 200 million Reichsmarks on 19 August
 * 1939, against goods it lacked: "the credit will be liquidated by Soviet raw materials", and it was "a condition from the
 * beginning" that 180 million of them come in the first two years (K. Schnurre's memorandum of 29 August 1939, Nazi-Soviet
 * Relations; avalon.law.yale.edu/20th_century/ns059.asp). So a government in default, or behind on such a debt, is lent what
 * its reserves above three months of imports and the goods the seller lacks cover, less what it owes and has promised
 * already; one it has not paid lends it nothing. The goods go to the seller while the contract runs (settleDeals), and count
 * without the share of their price that sold abroad they would bring the reserves (RESERVE_SHARE), which are counted already.
 */
export function creditCover(state: GameState, books: Pick<TradeBooksNow, "accounts" | "grain">, seller: string, years: number, except?: string, e: Economy | undefined = state.countries[state.player]?.economy): number {
  if (!e) return 0;
  if (!noName(state, e)) return Infinity;
  if (e.arrears?.[seller]) return 0;
  const spare = (g: TradeGood) => Math.max(0, spareGood(state, books, state.player, g) - goodsPromised(state, state.player, g, except));
  const goods = PLEDGED.reduce((n, g) => n + Math.min(spare(g), lackOf(state, books.accounts, seller, g)), 0);
  const promised = (state.deals ?? []).reduce((n, d) => {
    if (d.status !== "active" || d.side !== "buy") return n;
    const left = d.id === except ? 0 : (d.value * priceShare(d) * Math.max(0, daysBetween(state.date, d.until))) / 365.25;
    // What it owes already counts however the rest is paid now: a contract on credit may have been reopened on other terms.
    return n + (d.owed ?? 0) + (d.pay === "credit" || ((d.pay ?? "money") === "money" && d.good === "arms") ? left : 0);
  }, 0);
  return Math.max(0, spareReserves(e, state.scenarioId) + goods * (1 - RESERVE_SHARE) * years - arrearsOf(state, state.player, e) - promised);
}

/** What a contract costs its buyer's government of the goods' value: arms their whole price, any other good its reserves' part (RESERVE_SHARE). */
export const priceShare = (d: Pick<TradeDeal, "good" | "premium">) => (d.good === "arms" ? 1 : RESERVE_SHARE) * (1 + d.premium / 100);

/**
 * The grain a country's deals in force bring it a year, $bn at the market's price: bought, or taken as payment, as far as
 * it got through last turn (TradeDeal.strain).
 */
export function grainArriving(state: Partial<Pick<GameState, "player" | "deals">>, tag: string): number {
  return (state.deals ?? []).reduce((n, d) => {
    if (d.status !== "active") return n;
    const buyer = d.side === "sell" ? d.partner : state.player;
    const seller = d.side === "sell" ? state.player : d.partner;
    if (d.good === "grain" && buyer === tag) return n + d.value * (d.strain?.share ?? 1);
    if (d.pay === "goods" && d.payGood === "grain" && seller === tag) return n + d.value * (1 + d.premium / 100) * (d.strain?.share ?? 1);
    return n;
  }, 0);
}

/** The share of a deal delivered over the turn, and what held it back most: a blockade of either side's sea trade, sanctions between them, the player's shortage of what it sells. */
export function deliveryOf(
  state: Pick<GameState, "player" | "sanctions">,
  d: TradeDeal,
  ctx: { blockade?: Map<string, number>; overland?: (a: string, b: string) => boolean; shortage?: (seller: string, good: TradeGood) => number },
): { share: number; cause?: DealBreach; by?: "player" | "partner" } {
  const seller = d.side === "sell" ? state.player : d.partner;
  const buyer = d.side === "sell" ? d.partner : state.player;
  const side = (tag: string): "player" | "partner" => (tag === state.player ? "player" : "partner");
  let share = 1;
  let worst = 1;
  let cause: DealBreach | undefined;
  let by: "player" | "partner" | undefined;
  const cut = (factor: number, why: DealBreach, who: string) => {
    if (factor >= 0.999) return;
    share *= factor;
    if (factor < worst) {
      worst = factor;
      cause = why;
      by = side(who);
    }
  };
  if (ctx.blockade && !ctx.overland?.(seller, buyer)) {
    const s = ctx.blockade.get(seller) ?? 0;
    const b = ctx.blockade.get(buyer) ?? 0;
    cut(1 - Math.max(s, b), "blockade", s >= b ? seller : buyer);
  }
  const sanction = (state.sanctions ?? []).find((s) => s.scope === "partial" && ((s.by === seller && s.against === buyer) || (s.by === buyer && s.against === seller)));
  if (sanction) cut(0.5, "sanctions", sanction.by);
  if (ctx.shortage && seller === state.player && d.good !== "arms") cut(ctx.shortage(seller, d.good), "shortage", seller);
  return { share: round(share, 3), ...(cause ? { cause, by } : {}) };
}

/**
 * The money and goods of the deals in force over a turn: the seller's
 * reserves gain what the buyer's lose (on credit the buyer owes it instead,
 * and pays when the deal ends, as far as it can: settleOwed; paid in goods,
 * the goods go to the seller's stores or its people's food), a resource bought refills the buyer's
 * stores in proportion to the lack it covers – all of it as far as the
 * goods got through. A strategic resource the national accounts already
 * trade (economy.ts nationalAccounts: the seller's surplus is exported and
 * paid for there, the buyer's lack imported and paid for there) is not paid
 * for twice: within those flows a deal moves only its premium, and the full
 * price only for the volume beyond them (`counted`); grain and arms are
 * outside the accounts. Arms are newly made for the buyer, so it pays the
 * whole price of what got through, while the seller keeps only its share
 * (RESERVE_SHARE), the rest having paid for making them. Money comes out of
 * the reserves armsMoney counts, never the three months of imports, and the
 * rest is borrowed. On credit the seller pays the makers now and is owed
 * the whole price, so a buyer that defaults costs it money. In goods the
 * buyer's government takes them from its own producers for the whole price,
 * and no more arms come than the goods it has to spare pay for. A player in
 * default, or behind on a debt, is sent on credit what its reserves and the
 * goods its seller lacks cover (creditCover), and those goods go to the
 * seller from the first year. What anyone is behind on (Economy.arrears) is
 * paid before anything new, as at a contract's end: with what lenders still
 * give, from the reserves above three months of imports, then in the goods the
 * seller lacks; it is lost with either government. What a contract reopened
 * owed already falls due on its old day (TradeDeal.dues). A deal
 * delivered below most of its volume is cut short; two turns running,
 * it breaks – a contract for arms ships nothing that turn, and nothing is
 * paid for it – and a partner the player failed remembers it. A deal that
 * runs out this turn delivers up to its last day, then closes. A deal in
 * force draws its partner closer. Returns the arms that got through, by
 * seller and buyer, $bn over the turn: what is paid for is what is
 * delivered (engine/arsenal.ts Delivery).
 */
export function settleDeals(state: GameState, economies: Record<string, Economy>, span: number, map: Record<string, MapRegion> | null, ctx: DealSettling = {}): { from: string; to: string; money: number }[] {
  const shipped: { from: string; to: string; money: number }[] = [];
  const active = (state.deals ?? []).filter((d) => d.status === "active");
  if (!active.length && !Object.values(economies).some((e) => e.arrears)) return shipped;
  const accounts = map ? nationalAccounts(state, map) : null;
  const grain = map && active.some((d) => (d.good === "grain" && d.side === "sell") || (d.good === "arms" && d.payGood === "grain")) ? grainBalances(state, map) : null;
  // What the player has to deliver of each good it sells, against what it has.
  const sold = new Map<TradeGood, number>();
  for (const d of active) if (d.side === "sell") sold.set(d.good, (sold.get(d.good) ?? 0) + d.value);
  const shortage = accounts
    ? (seller: string, good: TradeGood) => {
        const total = sold.get(good) ?? 0;
        const have = balanceOf(good, accounts.get(seller), grain?.get(seller) ?? 0);
        return total > 0 && have < total * SLACK ? clamp(Math.max(0, have) / total, 0, 1) : 1;
      }
    : undefined;
  // What the player buys of each good, against its lack.
  const bought = new Map<TradeGood, number>();
  for (const d of active) if (d.side === "buy") bought.set(d.good, (bought.get(d.good) ?? 0) + d.value);
  /** Of a deal's volume, the share the accounts already trade for one side: within its surplus (selling) or its lack (buying). */
  const counted = (tag: string, d: TradeDeal, selling: boolean): number => {
    if (!accounts || d.good === "grain" || d.good === "arms") return 0;
    const flow = balanceOf(d.good, accounts.get(tag), 0) * (selling ? 1 : -1);
    const total = tag === state.player ? ((selling ? sold : bought).get(d.good) ?? d.value) : d.value;
    return total > 0 ? clamp(flow / total, 0, 1) : 0;
  };
  // A payer pays from its reserves, no more of them than `most`, and borrows the rest: at the split its debt has between its
  // own money and foreign money (Economy.foreignDebt), or, for what it pays its own people, in its own.
  const charge = (payer: Economy | undefined, owes: number, most = Infinity, home = false) => {
    if (!payer) return;
    const paid = owes <= 0 ? owes : Math.max(0, Math.min(payer.reserves, owes, most));
    const abroad = !home && payer.debt > 0 ? Math.min(1, Math.max(0, (payer.foreignDebt ?? 0) / payer.debt)) : 0;
    payer.reserves = exact(payer.reserves - paid);
    payer.debt = exact(payer.debt + (owes - paid));
    if (abroad > 0) payer.foreignDebt = exact((payer.foreignDebt ?? 0) + (owes - paid) * abroad);
  };
  // What each buyer can find for arms this turn (`armsMoney`): its spare reserves as they stand, and what lenders have left to give.
  const loans = new Map<string, number>();
  // What lenders gave this turn to pay debts past their day.
  const relent = new Map<string, number>();
  const purse = (tag: string) => {
    const e = economies[tag];
    if (!loans.has(tag)) loans.set(tag, armsLoans(state, tag, map, span, e, relent.get(tag)));
    return { spare: spareReserves(e, state.scenarioId), lent: loans.get(tag)! };
  };
  // What each country has left of a good to pay for arms with, $bn a year (spareGood).
  const larder = new Map<string, number>();
  const stock = (tag: string, good: TradeGood) => {
    const key = `${tag}:${good}`;
    if (!larder.has(key)) larder.set(key, accounts ? spareGood(state, { accounts, grain: grain ?? new Map() }, tag, good) : Infinity);
    return larder.get(key)!;
  };
  // A debt worked off in goods, $bn of it paid this turn: what the debtor has to spare of the goods its creditor lacks. Its
  // government buys them from its own producers, as in a contract paid in goods (below). The creditor's sells them to its
  // own industry, which its accounts have buy them abroad (economy.ts nationalAccounts): it has their whole price, the part
  // the import took of its reserves back in them, the rest at home, where it borrowed to pay the makers of what it sold.
  const workOff = (from: string, to: string, owed: number): number => {
    if (!accounts || !(span > 0) || !economies[from] || !economies[to] || !canTrade(state, from, to)) return 0;
    const open = ctx.blockade && !ctx.overland?.(from, to) ? 1 - Math.max(ctx.blockade.get(from) ?? 0, ctx.blockade.get(to) ?? 0) : 1;
    let paid = 0;
    for (const g of PLEDGED) {
      const sum = Math.min(owed - paid, Math.min(stock(from, g), lackOf(state, accounts, to, g)) * span * open);
      if (!(sum > 0)) continue;
      lessDebt(economies[from], sum);
      charge(economies[from], sum, sum * RESERVE_SHARE, true);
      const c = economies[to];
      const home = Math.min(c.debt, sum * (1 - RESERVE_SHARE));
      c.debt = exact(c.debt - home);
      if (c.foreignDebt !== undefined) c.foreignDebt = Math.min(c.debt, c.foreignDebt);
      c.reserves = exact(c.reserves + sum - home);
      larder.set(`${from}:${g}`, Math.max(0, stock(from, g) - sum / span));
      paid += sum;
    }
    return paid;
  };
  /** Paid off what a contract owes, the part due soonest first. */
  const repay = (d: TradeDeal, sum: number) => {
    d.owed = exact(Math.max(0, (d.owed ?? 0) - sum));
    if (!d.dues) return;
    let paid = sum;
    d.dues = [...d.dues]
      .sort((a, b) => (a.on < b.on ? -1 : 1))
      .map((x) => {
        const off = Math.min(x.sum, paid);
        paid -= off;
        return { ...x, sum: exact(x.sum - off) };
      })
      .filter((x) => x.sum > 0);
    if (!d.dues.length) delete d.dues;
  };
  const gone = (tag: string) => !economies[tag] || !state.countries[tag] || Boolean(state.countries[tag].dormant);
  // What a government is behind on is paid before anything new; a default of its own cuts it with the rest of its debt.
  for (const [tag, e] of Object.entries(economies)) {
    if (!e.arrears) continue;
    const left: Record<string, number> = {};
    // What lenders give it over the turn, by the rule a contract's end is paid by (settleOwed).
    let lends = span > 0 ? stillLent(e, state.scenarioId, state.date) * span * Math.max(0.01, e.gdp) : 0;
    for (const [to, was] of Object.entries(e.arrears)) {
      let owed = was * (1 - (e.writtenOff ?? 0));
      if (!ctx.ended?.has(tag) && !ctx.ended?.has(to)) {
        // With its debtor or its creditor gone the claim is lost, as in a contract in force (applyDeals): off the debt too.
        if (gone(tag) || gone(to)) {
          lessDebt(e, owed);
          continue;
        }
        if (canTrade(state, tag, to)) {
          // Borrowed from others to pay this one: its debt is as large as it was.
          const lent = Math.min(owed, lends);
          lends -= lent;
          relent.set(tag, (relent.get(tag) ?? 0) + lent);
          const cash = Math.min(owed - lent, spareReserves(e, state.scenarioId));
          e.reserves = exact(e.reserves - cash);
          lessDebt(e, cash);
          economies[to].reserves = exact(economies[to].reserves + lent + cash);
          owed -= lent + cash;
          owed -= workOff(tag, to, owed);
        }
      }
      if (owed > 1e-6) left[to] = exact(owed);
    }
    if (Object.keys(left).length) e.arrears = left;
    else delete e.arrears;
  }
  const closed = new Set<TradeDeal>();
  for (const d of active) {
    // A contract signed while weapons could be named as payment in kind is paid in money: none were ever sent for it.
    if (d.pay === "goods" && d.payGood === "arms") {
      delete d.pay;
      delete d.payGood;
    }
    const seller = d.side === "sell" ? state.player : d.partner;
    const buyer = d.side === "sell" ? d.partner : state.player;
    const arms = d.good === "arms";
    // A default of the buyer's this turn cuts what it owes the seller like the rest of its debt (Economy.writtenOff).
    const cut = economies[buyer]?.writtenOff;
    if (d.owed && cut && ctx.applied) {
      ctx.applied.push({ kind: "deal", partner: d.partner, good: d.good, side: d.side, value: d.value, change: "defaulted", owed: exact(d.owed * cut) });
      d.owed = exact(d.owed * (1 - cut));
      if (d.dues) d.dues = d.dues.map((x) => ({ ...x, sum: exact(x.sum * (1 - cut)) }));
    }
    // The part of the turn the deal is in force for: up to its last day.
    const days = ctx.days ? daysBetween(ctx.days.from, ctx.days.to) : 0;
    const ending = Boolean(ctx.days && d.until <= ctx.days.to);
    const time = ending && days > 0 ? span * clamp(daysBetween(ctx.days!.from, d.until) / days, 0, 1) : span;
    const got = deliveryOf(state, d, { blockade: ctx.blockade, overland: ctx.overland, shortage });
    // Arms go no further than the buyer can pay: the money it has or is lent, or the goods it has to spare.
    const price = 1 + d.premium / 100;
    const short = (paid: number, cause: DealBreach) => {
      if (!(paid < 0.999)) return;
      if (!got.cause || paid < got.share) Object.assign(got, { cause, by: buyer === state.player ? "player" : "partner" });
      got.share *= paid;
    };
    if (arms && ctx.room && time > 0 && got.share > 0) {
      // Weapons a treaty forbids the buyer are neither made nor paid for.
      const taken = shipped.reduce((n, x) => (x.to === buyer ? n + x.money : n), 0);
      short(Math.max(0, ctx.room(seller, buyer) - taken) / (d.value * time * got.share), "treaty");
    }
    if (arms && economies[buyer] && time > 0 && got.share > 0) {
      if ((d.pay ?? "money") === "money") {
        const { spare, lent } = purse(buyer);
        short((spare + lent) / (d.value * time * got.share * price), "funds");
      } else if (d.pay === "goods" && d.payGood) short(stock(buyer, d.payGood) / (d.value * got.share * price), "shortage");
    }
    // A seller sends a player without a good name no more on credit than its reserves and goods cover (creditCover).
    const onCredit = d.pay === "credit" ? economies[buyer] : undefined;
    const pledged = Boolean(onCredit && buyer === state.player && noName(state, onCredit));
    if (pledged && time > 0 && got.share > 0) {
      const left = ctx.days ? Math.max(0, daysBetween(ctx.days.from, d.until)) / 365.25 : d.years;
      const cover = creditCover(state, { accounts: accounts ?? new Map(), grain: grain ?? new Map() }, seller, left, d.id, onCredit);
      short(cover / (d.value * time * got.share * priceShare(d)), "funds");
    }
    // Cut short a second turn running, the deal breaks this turn (below).
    const breaking = !ending && Boolean(ctx.applied && got.cause) && got.share < STRAIN && (d.strain?.turns ?? 0) >= 1;
    // A contract for arms that breaks ships nothing, and nothing is paid for it.
    const through = arms && breaking ? 0 : got.share;
    // The value that got through over the turn at the market's price, and what the seller and the buyer have of its price.
    const value = d.value * time * through;
    const premium = d.premium / 100;
    const earned = value * RESERVE_SHARE * (premium + 1 - counted(seller, d, true));
    const owes = value * (arms ? 1 : RESERVE_SHARE) * (premium + 1 - counted(buyer, d, false));
    if (arms && value > 0) shipped.push({ from: seller, to: buyer, money: value });
    const pay = d.pay ?? "money";
    // Bought for money or on credit, arms are paid for abroad, from reserves or by whoever lends: nothing of it is printed.
    if (arms && economies[buyer]) countArmsBill(economies[buyer], owes, span, pay !== "goods");
    if (pay === "money") {
      if (economies[seller]) economies[seller].reserves = exact(Math.max(0, economies[seller].reserves + earned));
      if (arms && economies[buyer]) {
        const { spare, lent } = purse(buyer);
        charge(economies[buyer], owes, spare);
        loans.set(buyer, Math.max(0, lent - Math.max(0, owes - spare)));
      } else charge(economies[buyer], owes);
    } else if (pay === "credit") {
      // On credit the buyer owes it and the seller is paid when the deal has run: one sum for both, so the claim and the debt move together.
      // It owes the seller, abroad, in money it cannot print (Economy.foreignDebt).
      const credited = economies[buyer];
      if (credited) {
        credited.debt = exact(Math.max(0, credited.debt + owes));
        credited.foreignDebt = exact(Math.max(0, Math.min(credited.debt, (credited.foreignDebt ?? 0) + owes)));
      }
      if (ctx.applied) d.owed = exact(Math.max(0, (d.owed ?? 0) + owes));
      // The makers of arms are paid as they deliver, by the seller's government.
      if (arms && economies[seller]) {
        charge(economies[seller], owes - earned, spareReserves(economies[seller], state.scenarioId), true);
        countArmsBill(economies[seller], owes - earned, span);
      }
    } else if (d.payGood) {
      // The goods are worth the deal's whole price, less what the accounts already paid the seller.
      const worth = value * (premium + 1 - counted(seller, d, true));
      refill(economies[seller], accounts?.get(seller), d.payGood, Math.max(0, worth) / Math.max(time, 1e-6), time);
      if (arms && owes > 0) {
        // The buyer's government pays its own producers for the goods. Its accounts have already sold them abroad, all but
        // grain, and put RESERVE_SHARE of the price in its reserves (economy.ts nationalAccounts): that comes out of them.
        charge(economies[buyer], owes, d.payGood === "grain" ? 0 : owes * RESERVE_SHARE, true);
        larder.set(`${buyer}:${d.payGood}`, Math.max(0, stock(buyer, d.payGood) - d.value * through * price));
      }
    }
    refill(economies[buyer], accounts?.get(buyer), d.good, d.value * got.share, time);

    if (!ctx.applied) continue;
    // Lent against its goods, a player without a good name hands them over from the first year, however the contract is paid
    // now it was reopened.
    if (d.owed && buyer === state.player && economies[buyer] && noName(state, economies[buyer])) repay(d, workOff(buyer, seller, d.owed));
    const record = (change: "strained" | "broken", extra: Partial<Extract<AppliedChange, { kind: "deal" }>>) =>
      ctx.applied!.push({ kind: "deal", partner: d.partner, good: d.good, side: d.side, value: d.value, change, ...extra });
    if (got.share >= 0.98 || !got.cause) delete d.strain;
    else {
      const low = got.share < STRAIN;
      const turns = low ? (d.strain?.turns ?? 0) + 1 : 0;
      const before = d.strain;
      d.strain = { cause: got.cause, by: got.by!, share: round(got.share), turns };
      if (low && turns >= 2 && !ending) {
        // Cut short two turns running: the deal breaks. A partner the player failed by its own shortage remembers it.
        d.status = "broken";
        d.note = got.cause;
        closed.add(d);
        record("broken", { cause: got.cause, by: got.by, share: round(got.share) });
        if (got.by === "player" && got.cause === "shortage") remember(state, d.partner, state.player, "broke-deal", -(3 + bindingOf(state, d) / 5), ctx.to ?? state.date);
        settleOwed(state, d, ctx.applied, ctx.to ?? state.date, { economies });
        endAlliance(state, d, ctx.applied);
        continue;
      }
      if (!before || before.cause !== got.cause || (low && !before.turns)) record("strained", { cause: got.cause, by: got.by, share: round(got.share) });
    }
    if (ending) {
      ctx.applied.push({ kind: "deal", partner: d.partner, good: d.good, side: d.side, value: d.value, change: "ended" });
      settleOwed(state, d, ctx.applied, ctx.to ?? state.date, { economies });
      endAlliance(state, d, ctx.applied);
      closed.add(d);
      continue;
    }
    // What the contract owed when it was reopened falls due on its old day.
    const due = ctx.days ? (d.dues ?? []).filter((x) => x.on <= ctx.days!.to) : [];
    if (due.length) {
      const sum = Math.min(d.owed ?? 0, due.reduce((n, x) => n + x.sum, 0));
      settleOwed(state, { ...d, owed: sum }, ctx.applied, ctx.to ?? state.date, { economies });
      repay(d, sum);
    }
    // A deal in force draws the partner closer, by how much it binds it.
    if (ctx.seed !== undefined && ctx.turn !== undefined && roll(ctx.seed, ctx.turn, `bind:${d.id}`) < (bindingOf(state, d) / 100) * 6 * span * got.share) {
      remember(state, d.partner, state.player, "aided", 1, ctx.to ?? state.date, false);
      addTension(state, d.partner, state.player, -1);
    }
  }
  if (closed.size) {
    state.deals = (state.deals ?? []).filter((d) => !closed.has(d));
    if (!state.deals.length) delete state.deals;
  }
  return shipped;
}

/** A resource bought refills the buyer's stores in proportion to the lack it covers: metals every metal, each by its lack. */
function refill(store: Economy | undefined, a: Accounts | undefined, good: TradeGood, value: number, span: number): void {
  const types: ResourceType[] = good === "metals" ? METALS : good === "oil" || good === "gas" || good === "coal" || good === "uranium" ? [good] : [];
  // The lack at the day's price, unrounded: bauxite's is worth less than a cent of a billion, and still empties a store.
  const short = (t: ResourceType) => Math.max(0, (a?.need[t] ?? 0) - (a?.production[t] ?? 0)) * (a?.world?.price[t] ?? 0);
  const lacking = types.filter((t) => short(t) > 0);
  const lack = lacking.reduce((s, t) => s + short(t), 0);
  if (store && lack > 0) for (const t of lacking) store.stocks[t] = round(clamp((store.stocks[t] ?? 3) + (value / lack) * span * 12, 0, 12), 1);
}

/** A political term in words: who grants it to whom. */
const CONDITION_LINE: Record<DealCondition["kind"], (by: string, to: string) => string> = {
  recognition: (by, to) => `${by} recognises ${to}'s government and borders`,
  votes: (by, to) => `${by} votes with ${to} at the world body`,
  base: (by, to) => `${by} lets ${to} station forces on its soil`,
  alliance: (by, to) => `${by} and ${to} sign a treaty of mutual assistance`,
  technology: (by, to) => `${by} shares its technology with ${to}`,
  exclusivity: (by, to) => `${by} deals in this good with ${to} alone`,
};

/** A deal's terms for the game master: value, price, term, payment and conditions. */
export function termsLine(state: Pick<GameState, "player">, d: DealTerms & Pick<TradeDeal, "partner" | "good">): string {
  const pay = d.pay === "credit" ? " | on credit, paid when it ends" : d.pay === "goods" && d.payGood ? ` | paid in ${d.payGood}` : "";
  const conditions = (d.conditions ?? []).map((c) => (c.by === "player" ? CONDITION_LINE[c.kind](state.player, d.partner) : CONDITION_LINE[c.kind](d.partner, state.player)));
  return `$${d.value}bn a year | price ${d.premium >= 0 ? "+" : ""}${d.premium}% to the market | ${d.years} years${pay}${conditions.length ? ` | terms: ${conditions.join("; ")}` : ""}`;
}

/** The deals, the turn's talks and proposals for the game master. */
export function describeDeals(state: GameState, world?: WorldScale): string[] {
  const all = state.deals ?? [];
  const deals = all.filter(open);
  const talks = all.filter((d) => (d.rounds ?? []).some((r) => r.turn === state.turn));
  const behind = Object.entries(state.countries[state.player]?.economy?.arrears ?? {});
  if (!deals.length && !talks.length && !behind.length) return [];
  const what = (d: TradeDeal) => {
    const volume = volumeOf(d.good, d.value, state.scenarioId, world);
    const unit = UNITS[d.good];
    const amount = volume !== null && unit ? ` (about ${volume} ${{ mt: "million tonnes", mbbl: "million barrels", bcm: "bcm", t: "tonnes" }[unit]} a year)` : "";
    return `${d.side === "sell" ? "sells" : "buys"} ${d.good}${amount} | ${d.side === "sell" ? "to" : "from"} ${d.partner}`;
  };
  const line = (d: TradeDeal) => {
    const binding = bindingOf(state, d);
    const strain = d.strain ? ` | DELIVERED ${Math.round(d.strain.share * 100)}% last period (${d.strain.cause}, at the ${d.strain.by === "player" ? "player's" : "partner's"} end)` : "";
    return `- ${d.id} | ${what(d)} | ${termsLine(state, d)}${d.status === "active" ? ` | until ${d.until}` : ""}${binding >= 25 ? ` | binds them${binding >= 60 ? " closely" : ""}` : ""}${strain}`;
  };
  const offerLine = (d: TradeDeal, r: NonNullable<TradeDeal["rounds"]>[number]) =>
    // The answer to an offer is the other side's: the partner's to the player's offers (with its reason), the player's to the partner's counters.
    `${r.by === "player" ? state.player : d.partner} offered ${termsLine(state, { ...r.terms, partner: d.partner, good: d.good })}${r.answer ? ` -> ${r.by === "player" ? d.partner : state.player} ${r.answer}${r.by === "player" && r.reason ? ` (${r.reason})` : ""}` : ""}`;
  const outcome = (d: TradeDeal) =>
    d.status === "active" ? (d.rounds?.at(-1)?.answer === "accepted" ? (d.turn === state.turn ? "SIGNED" : "RENEGOTIATED, in force on the new terms") : d.talking ? "still talking; the deal stands as it was" : "the deal stands as it was") : d.status === "declined" ? (d.rounds?.at(-1)?.by === "player" && d.rounds.at(-1)?.answer === "refused" ? "REFUSED" : "the player left the talks") : "the partner's counter awaits the player";
  const active = deals.filter((d) => d.status === "active");
  const legacy = deals.filter((d) => d.status === "proposed" && !d.rounds?.length);
  return [
    ...(active.length ? ["", "PLAYER'S TRADE DEALS IN FORCE (id | what | partner | value | price | term | payment and terms):", ...active.map(line)] : []),
    ...(behind.length ? ["", `PLAYER'S UNPAID DEBTS for goods taken on credit (every seller knows of them; one to an enemy waits for the peace): ${behind.map(([tag, sum]) => `${tag} ${formatMoney(sum)}${foesOf(state, state.player).has(tag) ? " (enemy)" : ""}`).join(", ")}`] : []),
    ...(talks.length
      ? [
          "",
          "PLAYER'S TRADE TALKS THIS PERIOD (the engine's dice gave each answer: show them, in the partner's voice where it fits):",
          ...talks.map((d) => `- ${d.id} | ${what(d)} | ${(d.rounds ?? []).filter((r) => r.turn === state.turn).map((r) => offerLine(d, r)).join("; ")} | ${outcome(d)}`),
        ]
      : []),
    ...(legacy.length ? ["", "PLAYER'S TRADE PROPOSALS awaiting the partner's answer this turn (the engine answers them; give the partner's reason in note):", ...legacy.map(line)] : []),
  ];
}
