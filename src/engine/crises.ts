import { colonialOf } from "./colonialLand";
import { type Accounts, blackMarketPremium, type CapCause, DEFAULT_YEARS, deficitOf, haircutBounds, homeDeficit } from "./economy";
import { shortOf } from "./energy";
import { provisionBooks, provisionOf, worstProvision } from "./provision";
import { governmentSeats, loyaltyOf } from "./politics";
import { ownProtests } from "./unrest";
import { PILLARS } from "./types";
import { peopleIn } from "./population";
import type { Economy, GameState, MapRegion, ScenarioId } from "./types";
import { DEFAULT_HELD } from "./held";

/**
 * Crises: the numbers that should hurt. The engine reads them off the state
 * (debt, deficit, prices, jobs, reserves, shortages, the street, plots,
 * sanctions, occupation, the army's call-up), shows them to the player,
 * makes some of them bite by itself (interest on debt, emergency borrowing,
 * money printing, a ceiling on growth, a floor under unrest) and tells the
 * game master that the turn must deal with the rest.
 */

export const CRISIS_KINDS = [
  "debt",
  "default",
  "deficit",
  "inflation",
  "unemployment",
  "recession",
  "reserves",
  "shortage",
  "provision",
  "queues",
  "upkeep",
  "power",
  "manpower",
  "sanctions",
  "occupation",
  "unrest",
  "street",
  "plot",
  "minority",
  "army",
  "police",
  "security",
  "elites",
] as const;
export type CrisisKind = (typeof CRISIS_KINDS)[number];

export interface Crisis {
  kind: CrisisKind;
  level: "warning" | "critical";
  /** The number behind it: % of GDP, % a year, /100… */
  value: number;
  /** Names behind it: the resources short, the protest's stage. */
  detail?: string;
}

const round = (v: number, digits = 1) => Math.round(v * 10 ** digits) / 10 ** digits;

/**
 * Interest a state pays on its debt, % a year: the era's rate and more as the
 * debt passes 90% of GDP. A trusted borrower — big reserves, steady prices —
 * pays far less, as Japan or Switzerland do.
 */
const BASE_RATE: Record<ScenarioId, number> = { "1914": 3.5, "1933": 4, "1939": 3.5, "1950": 3, "1957": 3.5, "1964": 4.5, "1973": 4.5, "1979": 4.5, "1991": 6, "1999": 5.5, "2014": 3, "2022": 2.5 };
export function interestRate(e: Pick<Economy, "debt" | "gdp" | "reserves" | "inflation">, era: ScenarioId): number {
  const gdp = Math.max(0.01, e.gdp);
  const ratio = (e.debt / gdp) * 100;
  const trusted = e.reserves / gdp >= 0.1 && e.inflation < 10;
  const rate = BASE_RATE[era] * (trusted ? 0.4 : 1) + 0.03 * Math.max(0, ratio - 90) * (trusted ? 0.2 : 1);
  return round(Math.min(15, rate), 2);
}

type Owing = Pick<Economy, "debt" | "gdp" | "reserves" | "inflation"> & Partial<Pick<Economy, "foreignDebt" | "defaulted" | "defaults">>;

/**
 * A default the state began the game in (its record's: Economy.defaulted with no default of the game's own) is a
 * default on what it owes abroad: it pays no interest on that part and its lenders abroad lend it nothing, while those
 * at home go on lending – Germany, in default on its foreign bonds from 1933, borrowed at home through the war, as states
 * in external default commonly do (Reinhart and Rogoff, This Time Is Different, 2009, ch. 7).
 */
export const inheritedDefault = (e: Partial<Pick<Economy, "defaulted" | "defaults">>) => Boolean(e.defaulted) && !(e.defaults ?? 0);

/** The share of the debt owed at home, 0 to 1 (Economy.foreignDebt). */
const homeShare = (e: Pick<Economy, "debt"> & Partial<Pick<Economy, "foreignDebt">>) =>
  e.debt > 0 ? 1 - Math.min(1, Math.max(0, (e.foreignDebt ?? 0) / e.debt)) : 1;

/** Debt service, $bn a year: none on what a state owes abroad in a default it began in (inheritedDefault). */
export const interestOf = (e: Owing, era: ScenarioId) =>
  round(((inheritedDefault(e) ? e.debt * homeShare(e) : e.debt) * interestRate(e, era)) / 100, 2);

/** Above the first number a warning, above the second a crisis (below, for the falling ones). */
const LIMITS: Record<Exclude<CrisisKind, "default" | "shortage" | "provision" | "upkeep" | "power" | "street" | "minority" | "army" | "police" | "security" | "elites">, [number, number]> = {
  debt: [90, 150],
  deficit: [6, 12],
  inflation: [15, 50],
  // The money overhang a plan's held prices leave, % of GDP (Economy.overhang): the Soviet 1990–91 stood at 20–25%.
  queues: [5, 15],
  unemployment: [12, 20],
  recession: [3, 8],
  reserves: [2, 0.5],
  manpower: [80, 95],
  sanctions: [20, 50],
  occupation: [10, 30],
  unrest: [50, 70],
  plot: [50, 70],
};

/**
 * How much harder a crisis of prices bites the higher they run: by the order of magnitude past the crisis line – half as
 * much again at 160% a year, twice at 500%, at most two and a half times (from 1,600%). Weighs it in unrest, stability and
 * the floor under unrest; the other crises weigh one. From the PM's review of 16 November (R6): 60% and 2,500% a year
 * were the same crisis.
 */
const PRICES_BITE_MAX = 2.5;
/**
 * Under held prices a shortage of goods (provision) and money with nothing to buy (queues) are the same empty shelves, seen
 * from output and from money: what unrest, support and stability read counts them once, the worse of the two (the PM's
 * review of 19 November). Free prices have no queues, so a shortage – of war, blockade or harvest – stands alone as before.
 */
export function oneShelf<C extends Pick<Crisis, "kind" | "level">>(crises: readonly C[]): C[] {
  const queues = crises.find((c) => c.kind === "queues");
  const short = crises.find((c) => c.kind === "provision");
  if (!queues || !short) return [...crises];
  const lesser = short.level === "critical" || queues.level !== "critical" ? queues : short;
  return crises.filter((c) => c !== lesser);
}

export function crisisWeight(c: Pick<Crisis, "kind" | "level" | "value">): number {
  if (c.kind !== "inflation" || c.level !== "critical") return 1;
  return Math.min(PRICES_BITE_MAX, 1 + Math.log10(Math.max(1, c.value / LIMITS.inflation[1])));
}

/** Growth points a year runaway prices take for every tenfold past 100% a year: −3 at 100%, −7 at 1,000% (Russia 1992, −14.5% at 2,500%; Brazil 1990, −4.3% at 2,900%). */
const HYPER_CAP = 4;

/** How run down the state is, % (neglect), for a warning and a crisis. */
const UPKEEP = [15, 40] as const;
/** The share of the demand for electricity that went unmet, %, for a warning and a crisis (engine/energy.ts). */
const POWER = [5, 15] as const;
/** Resources gone without – imports cut off with the stores empty – as a share of GDP, %: past it a crisis, below it a warning. */
const SHORTAGE_CRISIS = 2;

/** Years from one day to another. */
const yearsBetween = (from: string, to: string) => Math.max(0, (Date.parse(to) - Date.parse(from)) / (365.25 * 86_400_000));

/** Whether a government defaulted within the years lenders remember it (Economy.defaultYears, economy.ts exclusionYears). */
export const defaultedLately = (e: Pick<Economy, "defaulted" | "defaultYears">, date: string | undefined) =>
  Boolean(e.defaulted && date && yearsBetween(e.defaulted, date) <= (e.defaultYears ?? DEFAULT_YEARS));

/**
 * Share of a country's own people living under someone else's control, %: of its own soil, a colony's land left out
 * (a movement holding a colony's provinces is a colonial war, not an occupation of the country: engine/colonialLand.ts).
 */
export function occupiedShare(state: Pick<GameState, "regions"> & Partial<Pick<GameState, "colonies" | "wars">>, tag: string, map: Record<string, MapRegion>): number {
  const colonial = colonialOf(state, map).land;
  let own = 0;
  let held = 0;
  for (const id of Object.keys(state.regions)) {
    const r = state.regions[id];
    if (r.owner !== tag || colonial.has(id)) continue;
    const n = peopleIn(r, map[id]);
    own += n;
    if (r.controller !== tag) held += r.contested === tag ? (n * (100 - (r.held ?? DEFAULT_HELD))) / 100 : n;
    else if (r.contested) held += (n * (r.held ?? DEFAULT_HELD)) / 100;
  }
  return own > 0 ? round((held / own) * 100) : 0;
}

/** occupiedShare for every country at once, in one pass over the provinces: the same sums in the same order, so the same shares. */
export function occupiedShares(state: Pick<GameState, "regions"> & Partial<Pick<GameState, "colonies" | "wars">>, map: Record<string, MapRegion>): Map<string, number> {
  const colonial = colonialOf(state, map).land;
  const sums = new Map<string, { own: number; held: number }>();
  for (const id of Object.keys(state.regions)) {
    const r = state.regions[id];
    if (colonial.has(id)) continue;
    const tag = r.owner;
    let s = sums.get(tag);
    if (!s) sums.set(tag, (s = { own: 0, held: 0 }));
    const n = peopleIn(r, map[id]);
    s.own += n;
    if (r.controller !== tag) s.held += r.contested === tag ? (n * (100 - (r.held ?? DEFAULT_HELD))) / 100 : n;
    else if (r.contested) s.held += (n * (r.held ?? DEFAULT_HELD)) / 100;
  }
  return new Map([...sums].map(([tag, s]) => [tag, s.own > 0 ? round((s.held / s.own) * 100) : 0]));
}

/**
 * A country's crises, the worst first. The economy for every country; the
 * street, plots and parliament for the player, whose politics the game keeps.
 * `world`: every country's accounts of this state, where they are counted
 * already – the people's provision is read off them, not counted again.
 */
export function countryCrises(state: GameState, tag: string, ctx: { accounts?: Accounts; world?: Map<string, Accounts>; map?: Record<string, MapRegion> | null; neighbors?: Record<string, string[]> | null } = {}): Crisis[] {
  const e = state.countries[tag]?.economy;
  const out: Crisis[] = [];
  if (!e) return out;
  const up = (kind: keyof typeof LIMITS, value: number, detail?: string) => {
    const [warn, crit] = LIMITS[kind];
    if (value >= crit) out.push({ kind, level: "critical", value: round(value), ...(detail ? { detail } : {}) });
    else if (value >= warn) out.push({ kind, level: "warning", value: round(value), ...(detail ? { detail } : {}) });
  };
  const gdp = Math.max(0.01, e.gdp);
  const interest = interestOf(e, state.scenarioId);
  up("debt", (e.debt / gdp) * 100);
  // A default lately: lenders lend nothing, the deficit the reserves cannot meet is printed.
  if (defaultedLately(e, state.date)) out.push({ kind: "default", level: "critical", value: round((e.debt / gdp) * 100), detail: e.defaulted });
  // The deficit with its interest and what was paid outside the budget's lines (economy.ts payOffBudget).
  up("deficit", (deficitOf(e, interest) / gdp) * 100);
  up("inflation", e.inflation);
  // Money with nothing to buy at the plan's held prices: queues, empty shelves and a black market (economy.ts).
  up("queues", (e.overhang ?? 0) * 100);
  up("unemployment", e.unemployment);
  up("recession", -e.growth);
  // Reserves fall: a crisis when they run low while something drains them (a deficit, sanctions), not for a poor state that never had any.
  const reserves = (e.reserves / gdp) * 100;
  const drained = deficitOf(e, interest) / gdp > 0.03 || e.tradeCut > 0;
  if (!drained) {
    // nothing pulls them down
  } else if (reserves <= LIMITS.reserves[1]) out.push({ kind: "reserves", level: "critical", value: round(reserves) });
  else if (reserves <= LIMITS.reserves[0]) out.push({ kind: "reserves", level: "warning", value: round(reserves) });
  // Short of what is cut off with the stores empty: a crisis as deep as the value gone without (gold, a store of value, aside).
  if (ctx.accounts?.shortages.length) {
    const share = (ctx.accounts.goneWithout / gdp) * 100;
    out.push({ kind: "shortage", level: share >= SHORTAGE_CRISIS ? "critical" : "warning", value: round(share), detail: ctx.accounts.shortages.join(", ") });
  }
  // The people going short of food, fuel, goods, homes or medicine (engine/provision.ts).
  if (ctx.map) {
    const supply = provisionOf(state, tag, ctx.map, provisionBooks(state, ctx.map, ctx.world, ctx.neighbors));
    if (supply) {
      const worst = worstProvision(supply);
      const critical = supply.overall < 70 || worst.level < 50;
      if (critical || supply.overall < 85 || worst.level < 70) out.push({ kind: "provision", level: critical ? "critical" : "warning", value: worst.level, detail: worst.kind });
    }
  }
  // The state's administration, police and roads run down by an "other" line kept below its usual share (engine/economy.ts).
  const neglect = (e.neglect ?? 0) * 100;
  if (neglect >= UPKEEP[1]) out.push({ kind: "upkeep", level: "critical", value: round(neglect) });
  else if (neglect >= UPKEEP[0]) out.push({ kind: "upkeep", level: "warning", value: round(neglect) });
  // The plants could not meet the demand for electricity over the last turn (engine/energy.ts).
  const power = shortOf(state, tag) * 100;
  if (power >= POWER[1]) out.push({ kind: "power", level: "critical", value: round(power) });
  else if (power >= POWER[0]) out.push({ kind: "power", level: "warning", value: round(power) });
  if (ctx.accounts && ctx.accounts.mobilisable > 0) up("manpower", (e.troops / ctx.accounts.mobilisable) * 100);
  up("sanctions", e.tradeCut * 100);
  if (ctx.map) up("occupation", occupiedShare(state, tag, ctx.map));

  if (tag === state.player) {
    if (state.politics) {
      up("unrest", state.politics.unrest);
      const plot = Math.max(0, ...state.politics.plots.filter((p) => p.known).map((p) => p.strength));
      up("plot", plot);
      const house = state.politics.parliament;
      if (house && governmentSeats(state.politics) < Math.floor(house.seats / 2) + 1) out.push({ kind: "minority", level: "warning", value: governmentSeats(state.politics) });
      // Pillars that waver: below 40 they may refuse orders, below 25 they defect.
      const loyalty = loyaltyOf(state.politics);
      for (const k of PILLARS) {
        if (loyalty[k] < 25) out.push({ kind: k, level: "critical", value: loyalty[k] });
        else if (loyalty[k] < 40) out.push({ kind: k, level: "warning", value: loyalty[k] });
      }
    }
    const stages = ownProtests(state.protests, state.player).map((p) => p.stage);
    if (stages.includes("uprising")) out.push({ kind: "street", level: "critical", value: stages.length, detail: "uprising" });
    else if (stages.includes("riot")) out.push({ kind: "street", level: "warning", value: stages.length, detail: "riot" });
  }
  return out.sort((a, b) => (a.level === b.level ? 0 : a.level === "critical" ? -1 : 1));
}

/** Of its GDP, what lenders lend a year a government with no reserves to speak of; past this debt, share of GDP, nothing. */
const BROKE_LENDING = 0.1;
export const CREDIT_LIMIT = 1.5;

/**
 * The share of a war's deficit lent at home, by the country's income a head at home against the frontier's (economy.ts
 * homeIncomes, 0–1: its own provinces' incomes, an empire's colonies left out); the rest is printed – what the central
 * bank takes: its notes, its advances, the bills it discounts. One measure for the anchors, for the printing's pull on
 * prices (economy.ts PRINT_PULL, calibrated on Russia's central-bank credit of 1992) and for what the bank is owed
 * (Economy.owedBank); short paper held by banks, firms and the public is lent. Each anchor at the country's income at
 * home as the engine reads it on the start of its war:
 * - China (0.043 on the 1939 start): of the Nationalists' deficit from July 1937 to December 1945, bank credit covered
 *   C$1,255 billion, securities sold to the public 8 and savings schemes 10, sales of gold 93 (A. N. Young, China's
 *   Wartime Finance and Inflation, 1937–1945, 1965) – some 0.013 lent at home. Sums of nominal dollars, so the inflated
 *   late years weigh most: the share in 1937–39 was higher. Read from a quoted excerpt of Young's table, its number not
 *   checked; a yearly split, deflated, would set the anchor better.
 * - Japan (0.232, 1939): the Bank of Japan's notes grew 2.6 times from 1937 to 1941, to some ¥5.9 billion (¥17.7 billion
 *   in 1944, three times 1941's; Ma, "The 'internal financing mechanism' and (hyper)inflation in the wartime Japanese
 *   Empire", Financial History Review), some ¥3.6 billion against new bonds of ¥2.23 billion in 1937 rising to ¥10.19
 *   billion in 1941 (Ministry of Finance, as tabled by Chuo University) – about ¥25 billion over 1938–41, the years
 *   between read off a steady growth – so some 0.86 lent: the banks, the Deposit Bureau's postal savings and the savings
 *   campaigns bought back what the bank underwrote.
 * - Germany (0.488, 1914): of the war's rise in debt, 74,842 million marks funded and 24,900 million floating, of which
 *   12,550 million monetized by the Reichsbank (Ritschl, Germany's Economy at War, tabled in "War Finance (Germany)",
 *   1914-1918-online) – 0.874.
 * - Britain (0.716, 1914): ways-and-means advances, the Bank of England's, 8.3% of the war's rise in internal debt;
 *   Treasury bills (17.2%) and the long loans held outside it (Higgins, NBER,
 *   https://www.nber.org/system/files/chapters/c5171/c5171.pdf) – 0.917.
 * Above Britain the line runs on to WAR_LENDING.max, Britain's second war: of £13,975 million borrowed from September 1939
 * to December 1944, extra-budgetary official funds £818 million and £408 million abroad, the rest from savers, banks and
 * the market (HC Deb 16 January 1945 c50W) – some 0.94 of the home borrowing. America (1, 1941–45) checks it: the Federal
 * Reserve's government securities rose from $2.22 billion to $23.71 billion (FRED M14069USM144NNBR) against a debt rising
 * from $55 billion to $253 billion (NBER c5876) – 0.89. Russia's war is the miss: the line lends it some 0.86, while its
 * bonds of 1914–16 (8 billion roubles, about 30% of the war budget), 7.8 billion of short bills that firms had to take and
 * notes grown five- to sixfold (S. G. Marks, "War Finance (Russian Empire)", 1914-1918-online, 2014) make some two-thirds –
 * its bills "functioned in the economy like paper money". Below China the share falls to none. The game master's war
 * loans come in as before.
 */
export const WAR_LENDING = { anchors: [[0.043, 0.013], [0.232, 0.86], [0.488, 0.874], [0.716, 0.917]] as [number, number][], max: 0.94 } as const;
export function warLending(income: number): number {
  const a = WAR_LENDING.anchors;
  if (income <= a[0][0]) return Math.max(0, (a[0][1] * income) / a[0][0]);
  const i = Math.max(0, a.findIndex(([x], k) => k > 0 && income <= x) - 1);
  const [[x0, y0], [x1, y1]] = i >= 0 && income <= a[a.length - 1][0] ? [a[i], a[i + 1]] : [a[a.length - 2], a[a.length - 1]];
  return Math.min(WAR_LENDING.max, Math.max(0, y0 + ((income - x0) * (y1 - y0)) / (x1 - x0)));
}

/** What lenders give a government in a year whatever it asks, share of GDP: without end while it has reserves (crisisLimits). */
const marketLending = (e: Economy): number => {
  const gdp = Math.max(0.01, e.gdp);
  return e.reserves / gdp < 0.01 ? (e.debt / gdp >= CREDIT_LIMIT ? 0 : BROKE_LENDING) : Infinity;
};

/**
 * What lenders would still give a government beyond its own deficit, share of GDP a year, by the rules its books are kept
 * by (crisisLimits): nothing after a default while they stay away – the home lenders of a default it began in take its own
 * deficit, not a bill from abroad – and nothing past CREDIT_LIMIT with its reserves gone.
 */
export function stillLent(e: Economy, era: ScenarioId, date: string): number {
  if (defaultedLately(e, date)) return 0;
  return Math.max(0, marketLending(e) - Math.max(0, deficitOf(e, interestOf(e, era)) / Math.max(0.01, e.gdp)));
}

/**
 * What the crises do by themselves this turn, on top of the game master's
 * figures: growth no higher than a crisis allows (and which crisis), and the
 * share of GDP a year printed – the deficit lenders will not lend. A
 * government with no reserves to speak of is lent a tenth of its GDP a year
 * while its debt is below one and a half years of GDP, nothing past it; one
 * that defaulted lately, nothing at all (Economy.defaultYears), save at home in a default it began in. The
 * player's books and every other government's alike. A shortage caps
 * nothing: it is a loss of level, as deep as what it cuts off (economy.ts). At war (`war`), lenders at home take only
 * part of the war's own deficit – its army's spending past the peacetime share (`extra`, share of GDP) – by the country's
 * income against the frontier's (warLending), whatever is left in the treasury: savers at home are not the lenders an
 * empty treasury runs out of: the war loans and bills of 1914–18 were taken by the public and the banks while the Bank of
 * England's own advances stayed some twelfth of the rise (Higgins, NBER c5171) – as far as their will to fight holds (`trust`,
 * economy.ts compliance). The reserves above their floor (`spare`, share of GDP a year) pay before anything is printed. The
 * rest of its deficit is lent as in peace.
 */
export function crisisLimits(before: Economy, _accounts: Accounts | undefined, era: ScenarioId, date?: string, war?: { income: number; extra: number; spare?: number; trust?: number }): { growthCap?: number; capBy?: CapCause; printed: number; fromReserves?: number } {
  const gdp = Math.max(0.01, before.gdp);
  const deficit = homeDeficit(before, interestOf(before, era)) / gdp;
  const broke = before.reserves / gdp < 0.01;
  const caps: [number, CapCause][] = [];
  if (before.inflation >= 100) caps.push([round(-3 - HYPER_CAP * Math.log10(before.inflation / 100)), "inflation"]);
  else if (before.inflation >= 50) caps.push([0, "inflation"]);
  if (before.debt / gdp >= CREDIT_LIMIT && broke) caps.push([0, "debt"]);
  const cap = caps.sort((a, b) => a[0] - b[0])[0];
  // In a default it began in, the home part of its deficit is still lent (inheritedDefault).
  // At war, savers at home lend long for only part of the war's deficit (warLending); the rest is printed.
  const warPart = war ? Math.min(Math.max(0, deficit), Math.max(0, war.extra)) : 0;
  const lenders = marketLending(before);
  const borrowed = war ? Math.min(lenders, Math.max(0, deficit) - warPart) + warPart * warLending(war.income) * (war.trust ?? 1) : lenders;
  // What would be printed, the reserves above their floor pay first (`fromReserves`, drawn by the books).
  const fromReserves = war ? Math.min(Math.max(0, war.spare ?? 0), Math.max(0, deficit - borrowed)) : 0;
  const open = borrowed + fromReserves;
  const lent = defaultedLately(before, date) ? (inheritedDefault(before) ? Math.min(open, deficit * homeShare(before)) : 0) : open;
  const printed = deficit > lent ? round(deficit - lent, 4) : 0;
  return { ...(cap ? { growthCap: cap[0], capBy: cap[1] } : {}), printed, ...(fromReserves > 0 ? { fromReserves: round(fromReserves, 4) } : {}) };
}

/**
 * Crises that one cause brings on together, counted once at the worst of them: the supply (a shortage of resources, of
 * electricity, and the people's provision that both lower), the slump (a recession and the jobs it takes), the money (the
 * debt, a default and the reserves it drains). The floors of the crises, the strain and the classes are combined by the
 * larger elsewhere (outcome.ts, mobilisation.ts, societyRecord.ts).
 */
const CAUSES: Partial<Record<CrisisKind, string>> = {
  shortage: "supply",
  provision: "supply",
  queues: "supply",
  power: "supply",
  recession: "slump",
  unemployment: "slump",
  debt: "money",
  default: "money",
  reserves: "money",
  inflation: "prices",
  occupation: "war",
  upkeep: "state",
};

/** How restless the people are bound to be with these crises, whatever the game master says: a floor under unrest. */
export function unrestFloor(crises: Crisis[]): number {
  const worst = new Map<string, number>();
  for (const c of crises) {
    const cause = CAUSES[c.kind];
    if (!cause) continue;
    worst.set(cause, Math.max(worst.get(cause) ?? 0, (c.level === "critical" ? 12 : 5) * crisisWeight(c)));
  }
  return Math.min(85, [...worst.values()].reduce((s, v) => s + v, 0));
}

/** A crisis in the game master's words. */
export function describeCrisis(c: Crisis, era: ScenarioId, e?: Economy): string {
  const lvl = c.level === "critical" ? "CRITICAL" : "warning";
  switch (c.kind) {
    case "debt":
      return `${lvl}: debt ${c.value}% of GDP${e ? `, interest ${interestRate(e, era)}% a year ($${interestOf(e, era)}bn) – lenders ask more each turn; past 150% with no reserves they lend nothing and the deficit is printed, past 300% the state defaults${(() => {
        const cut = haircutBounds(e.debt, e.gdp);
        return ` – should it default this period, give "haircut" in its economy entry: the share of the debt written off, ${Math.round(cut.lo * 100)}–${Math.round(cut.hi * 100)}% now (the deeper the debt, the deeper the cut), ${Math.round(cut.mid * 100)}% where you give none`;
      })()}` : ""}`;
    case "default":
      return `${lvl}: the state defaulted on its debt on ${c.detail} – written down, now ${c.value}% of GDP; for ${e?.defaultYears ?? DEFAULT_YEARS} years from then lenders lend nothing (two at most once the IMF, the World Bank or a government lends to it), so a deficit the reserves cannot meet is printed and prices climb`;
    case "deficit":
      return `${lvl}: budget deficit ${c.value}% of GDP a year, interest and spending outside the budget included`;
    case "inflation":
      return `${lvl}: inflation ${c.value}% a year — wages and savings melt`;
    case "unemployment":
      return `${lvl}: unemployment ${c.value}%`;
    case "recession":
      return `${lvl}: the economy shrinks ${c.value}% a year`;
    case "reserves":
      return `${lvl}: reserves down to ${c.value}% of GDP — imports and the currency at risk`;
    case "shortage":
      return `${lvl}: shortage of ${c.detail} – imports cut off and the stores empty, ${c.value}% of GDP a year gone without: industry and the army go without that share, and output and prices suffer with it`;
    case "provision":
      return `${lvl}: the people go short of ${c.detail} (${c.value}% of need) — queues, rationing and anger`;
    case "queues":
      return `${lvl}: money with nothing to buy – the plan's held prices leave savings of ${c.value}% of GDP that find no goods: queues and empty shelves, goods hoarded and bartered, a black market asking some ${Math.round(blackMarketPremium(c.value / 100) * 100)}% over the state's prices; it lasts while prices are held and the deficit is printed, and a freeing of prices lets it out in one jump of prices`;
    case "upkeep":
      return `${lvl}: the state is run down (${c.value}%) – the "other" line, its administration, police, courts and roads, kept below its usual share: offices and police fail, roads and power decay, growth and order suffer until it is restored`;
    case "power":
      return `${lvl}: ${c.value}% of the demand for electricity goes unmet – blackouts and rationed power, factories idle, homes cold and dark: output falls and anger rises until plants are built or their fuel comes back`;
    case "manpower":
      return `${lvl}: ${c.value}% of those who can be called up are already in uniform`;
    case "sanctions":
      return `${lvl}: sanctions and blockade cut ${c.value}% of imports`;
    case "occupation":
      return `${lvl}: ${c.value}% of the country's people live under enemy control`;
    case "unrest":
      return `${lvl}: unrest ${c.value}/100`;
    case "street":
      return `${lvl}: ${c.detail === "uprising" ? "an uprising" : "riots"} in the streets`;
    case "plot":
      return `${lvl}: a known plot at ${c.value}% strength`;
    case "minority":
      return `warning: the government has no majority in parliament (${c.value} seats)`;
    case "army":
    case "police":
    case "security":
    case "elites":
      return `${lvl}: the ${c.kind === "security" ? "security services" : c.kind} wavers, loyalty ${c.value}/100 — ${c.value < 25 ? "it may defect or switch sides" : "orders to use force may be refused"}`;
  }
}
