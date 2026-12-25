import { grainArriving, grainBooks, type GrainBook } from "./deals";
import { extractionOf, goodsLine, leanOf, researchGoods } from "./development";
import { colonyLand } from "./colonialLand";
import { type Accounts, budgetColonies, hold, type Holdings, nationalAccounts, noHoldings, reserveNorm, socialNormOf } from "./economy";
import { shortOf } from "./energy";
import { capitalOf } from "./capitals";
import { armyBread, FARM_FULL, GOODS_TAKEN, HARVEST_TAKEN, strainOf } from "./mobilisation";
import { countsFor } from "./occupation";
import { peopleIn } from "./population";
import { sanctionCuts } from "./trade";
import { aheadOf, harvestBonus, medicineBonus, yearFraction } from "./researchEffects";
import type { ResourceType } from "./resources";
import type { GameState, MapRegion } from "./types";
import { clamp } from "./num";
import { DEFAULT_HELD } from "./held";
import { at as tableAt, profileOf } from "./societyTables";

/**
 * How well a country's people are supplied: food, energy – fuel and
 * electricity – for their homes, everyday goods, housing and medicine, each as a share of what they
 * need, with what causes a shortfall. Read off what the game already keeps —
 * the land and its harvest, the strategic resources, trade and its cuts, the
 * budget's social spending, the war and the occupation — so it needs no
 * state of its own. A shortfall is a crisis for the player (engine/crises.ts)
 * and wears down the support of governments abroad (engine/abroad.ts).
 */

export const PROVISION_KINDS = ["food", "energy", "goods", "housing", "medicine"] as const;
export type ProvisionKind = (typeof PROVISION_KINDS)[number];

export const PROVISION_CAUSES = [
  "harvest",
  "imports",
  "deals",
  "stores",
  // Light industry past its usual share holds the goods up, heavy industry past it pulls them down (engine/industry.ts).
  "light",
  "heavy",
  "blockade",
  "broke",
  "shortage",
  "occupation",
  "war",
  "warEconomy",
  "mobilisation",
  "inflation",
  "recession",
  "austerity",
  "upkeep",
  "research",
  "industry",
  "power",
] as const;
export type ProvisionCause = (typeof PROVISION_CAUSES)[number];

export interface ProvisionLine {
  kind: ProvisionKind;
  /** % of need, 5–100. */
  level: number;
  /** What holds it up or pulls it down, the main one first. */
  causes: ProvisionCause[];
  /** Of the causes, those that hold it up. */
  up: ProvisionCause[];
}

export interface Provision {
  lines: ProvisionLine[];
  /** The lines weighted by how much each matters to people, %. */
  overall: number;
}

/**
 * The month, 1–12, by whose end the temperate north has its grain in; the south's comes six months on (as engine/season.ts
 * turns its seasons). Germany called up in the first days of August 1914 and took its farms' best hands at the harvest
 * (Deutsches Historisches Museum, LeMO, "Die Lebensmittelversorgung") [est.].
 */
const HARVEST_MONTH = 8;

/**
 * How much of a mobilisation's full toll on the harvest (engine/mobilisation.ts HARVEST_TAKEN) the harvest its people eat
 * now bears, 0–1, from the months it has kept its people under arms and the date. A harvest bears it by the part of its
 * year – sown after the last harvest, gathered at this one – spent under arms, and each harvest after more, as the hands,
 * the horses and the fertiliser it lost go on missing: each year under arms by the harvest takes half of what is left of
 * the full toll [est.]. Fitted on Germany, which called up in August 1914 with that year's harvest gathered: its harvest
 * of 1915 came in almost 20% below 1914's (LeMO, "Die Lebensmittelversorgung", B. Asmuss,
 * www.dhm.de/lemo/kapitel/erster-weltkrieg/alltagsleben/lebensmittelversorgung, read 14 December 2026), half the full
 * toll, and by 1918 its grain was 36% below 1914's and its potatoes 44% below 1913's (LeMO, "Versorgung"), against the
 * 37.5% the fourth harvest bears. France's wheat, out of sample: 70% of 1913's in 1915, 64% in 1916, 42% in the wet 1917
 * and 71% in 1918, with its north under occupation (the NBER Macrohistory Database,
 * fred.stlouisfed.org series A0112AFRA393NNBR, read 14 December 2026). The invaded north lost some 7.7 million quintals of
 * wheat, about 9% of the 1913 crop (the Minister of Agriculture's estimate, from a search snippet of E. Théry, Journal de
 * la Société de statistique de Paris 56 (1915), pp. 230–244, not read in the source); on the rest the loss was 23.5% in
 * 1915, 29.6% in 1916 and 22.5% in 1918, against the toll's 14%, 27% and some 32% [est.] in a 1914 game: a provisional
 * check, 1917 left out as weather, which the game does not have.
 */
export function harvestToll(months: number, date: string, lat: number): number {
  const month = lat < 0 ? ((HARVEST_MONTH + 5) % 12) + 1 : HARVEST_MONTH;
  const now = Number(date.slice(5, 7)) - 1 + (Number(date.slice(8, 10)) - 1) / 30;
  // Months since the last harvest was in (the end of its month).
  const since = (now - month + 12) % 12;
  const years = Math.max(0, months - since) / 12;
  return 1 - 2 ** -years;
}

/** How much each need weighs in the overall figure. */
const WEIGHTS: Record<ProvisionKind, number> = { food: 0.35, energy: 0.2, goods: 0.15, housing: 0.15, medicine: 0.15 };
/** Fuels that heat homes and run transport. */
const FUELS: ResourceType[] = ["coal", "gas", "oil"];
/** Resources everyday goods are made of. */
const METALS: ResourceType[] = ["iron", "copper", "nickel", "tin", "bauxite", "rubber"];
/** How much of the energy line a shortage of electricity takes, for each share of demand unmet. */
const POWER_WEIGHT = 0.7;
/** The causes that hold a line up, where they are named: the rest pull it down. */
const SUPPORTS: ProvisionCause[] = ["harvest", "imports", "deals", "stores", "industry", "light"];


/** A country's land as its provision reads it: its people, those under someone else's guns, the provinces a front runs through, and its own soil and colonies by their income (economy.ts Holdings). */
interface ProvisionLand {
  people: number;
  held: number;
  front: number;
  holdings: Holdings;
}

/** The books every country's provision is read from, worked out once for the world. */
export interface ProvisionBooks {
  accounts: Map<string, Accounts>;
  grain: Map<string, GrainBook>;
  land: Map<string, ProvisionLand>;
  /** The share of each country's imports that sanctions alone cut (engine/trade.ts): a cut beyond it is a blockade's. Worked out when first asked for. */
  sanctioned: () => Map<string, number>;
  /** The land each holder rules over the sea from its metropole (landOverseas), booked with its colonies; empty without the map's borders. */
  overseas: ReadonlySet<string>;
  /** The share of the workers on its own soil who farm, %, by country (engine/societyTables.ts): what a mobilisation takes of its harvest. Worked out when first asked for. */
  farming: () => Map<string, number>;
}

type ProvisionState = Pick<GameState, "countries" | "regions" | "scenarioId" | "date" | "wars"> &
  Partial<Pick<GameState, "player" | "deals" | "politics" | "research" | "energy" | "colonies" | "alliances" | "sanctions" | "society">>;

/**
 * The books for the world. With the map's borders, the land a country rules over the sea from its metropole is booked
 * apart from its own soil (landOverseas); without them – older callers – only the colonies are.
 */
export function provisionBooks(state: ProvisionState, map: Record<string, MapRegion>, known?: Map<string, Accounts>, neighbors: Record<string, string[]> | null = null): ProvisionBooks {
  // The colonies, read once for every book below.
  const colonies = colonyLand(state, map);
  const budgeted = budgetColonies(state, map, colonies);
  const accounts = known ?? nationalAccounts(state, map, colonies);
  let cuts: Map<string, number> | undefined;
  const sanctioned = () => (cuts ??= state.sanctions?.length && state.alliances ? sanctionCuts({ ...state, alliances: state.alliances, sanctions: state.sanctions }, map) : new Map<string, number>());
  const overseas = neighbors ? landOverseas(state, map, neighbors) : new Set<string>();
  let farms: Map<string, number> | undefined;
  const farming = () => (farms ??= homeFarming(state, map, overseas, budgeted));
  return { accounts, grain: grainBooks(state, map, overseas, colonies), land: provisionLand(state, map, budgeted), sanctioned, overseas, farming };
}

/**
 * The share of the workers on each country's own soil who farm, %: its modern countries' tables for the year, weighed by
 * their people, as far as the game's programmes moved them (engine/society.ts shift). Colonies and land over the sea left
 * out: a mobilisation takes the metropole's harvest.
 */
function homeFarming(state: Pick<GameState, "regions" | "date"> & Partial<Pick<GameState, "colonies" | "society">>, map: Record<string, MapRegion>, overseas: ReadonlySet<string>, colonial: ReadonlySet<string>): Map<string, number> {
  const year = yearFraction(state.date);
  const share = new Map<string, number>();
  const people = new Map<string, number>();
  for (const [id, r] of Object.entries(state.regions)) {
    const p = map[id];
    if (!p || r.controller !== r.owner || colonial.has(id) || overseas.has(id)) continue;
    const n = peopleIn(r, p);
    if (n <= 0) continue;
    people.set(r.owner, (people.get(r.owner) ?? 0) + n);
    share.set(r.owner, (share.get(r.owner) ?? 0) + n * tableAt(profileOf(p).farm, year));
  }
  const out = new Map<string, number>();
  for (const [tag, n] of people) out.set(tag, clamp((share.get(tag) ?? 0) / n + (state.society?.[tag]?.shift?.farm ?? 0), 0.5, 92));
  return out;
}

/**
 * The land a country rules – its own or held – that its metropole cannot reach by land, only through land it or its side
 * in its wars holds, a neutral's no road for its grain. The metropole is the modern country of its heart, the province of
 * most output (as engine/colonialLand.ts colonyLand finds it): for Japan in 1939 the home islands, so Korea, Taiwan and
 * Manchuria, near enough that the calendar keeps them as its own soil, lie over the sea with the part of China it holds
 * (Karafuto's border with the Soviet half of Sakhalin no way round). Its harvest feeds its own people first and the
 * metropole only over the sea, as a colony's does (engine/deals.ts grainBooks), so a blockade starves the metropole of it
 * and not them.
 */
export function landOverseas(state: Pick<GameState, "regions" | "wars">, map: Record<string, MapRegion>, neighbors: Record<string, string[]>): Set<string> {
  const heart = new Map<string, { id: string; adm0: string; weight: number }>();
  const ruled = new Map<string, string[]>();
  for (const [id, r] of Object.entries(state.regions)) {
    const p = map[id];
    if (!p) continue;
    const weight = (peopleIn(r, p) || 1) * (p.inc ?? 1);
    const h = heart.get(r.owner);
    if (!h || weight > h.weight || (weight === h.weight && id < h.id)) heart.set(r.owner, { id, adm0: p.adm0, weight });
    (ruled.get(r.controller) ?? ruled.set(r.controller, []).get(r.controller)!).push(id);
  }
  const out = new Set<string>();
  for (const [tag, ids] of ruled) {
    const home = heart.get(tag)?.adm0;
    // Only a ruler of land outside its metropole's modern country has any over the sea.
    if (ids.every((id) => map[id].adm0 === home)) continue;
    // Its side in its wars, a ceasefire or not.
    const side = new Set([tag]);
    for (const w of state.wars) {
      if (w.attackers.includes(tag)) for (const t of w.attackers) side.add(t);
      else if (w.defenders.includes(tag)) for (const t of w.defenders) side.add(t);
    }
    const reached = new Set(ids.filter((id) => state.regions[id].owner === tag && map[id].adm0 === home));
    const queue = [...reached];
    while (queue.length) {
      for (const n of neighbors[queue.pop()!] ?? []) {
        const r = state.regions[n];
        if (!r || reached.has(n) || !side.has(r.controller)) continue;
        reached.add(n);
        queue.push(n);
      }
    }
    for (const id of ids) if (!reached.has(id)) out.add(id);
  }
  return out;
}

/**
 * What stops a metropole's ships from its own colonies: a blockade, not the
 * sanctions of others – no fleet enforces those on an empire's own lanes. The
 * cut beyond what sanctions alone explain is the blockade's.
 */
function blockadeOf(cut: number, books: ProvisionBooks, tag: string): number {
  return cut > 0 && cut > (books.sanctioned().get(tag) ?? 0) + 0.01 ? cut : 0;
}

/**
 * How the people of a metropole's colonies are fed, 0–100, where it rules
 * any: their own fields first, then what comes in over the sea while the sea
 * is open and the metropole can pay. Their hunger is their own (the famine
 * of the war's toll, engine/civilians.ts), not read off the metropole's
 * table.
 */
export function colonialFood(state: ProvisionState, tag: string, books: ProvisionBooks): number | undefined {
  const g = books.grain.get(tag);
  const e = state.countries[tag]?.economy;
  if (!g?.home || !e) return undefined;
  const need = g.need - g.home.need;
  if (need <= 0) return undefined;
  // What an occupier takes of the land it holds there leaves first (engine/deals.ts grainBooks).
  const own = (g.harvest - g.home.harvest - (g.taken ?? 0)) / need;
  if (own >= 1) return 100;
  const cut = blockadeOf(clamp(e.tradeCut, 0, 1), books, tag);
  const broke = e.reserves / Math.max(0.01, e.gdp) < 0.01;
  return Math.round(clamp(own + (1 - own) * (1 - cut) * (broke ? 0.6 : 1), 0.05, 1) * 100);
}

/**
 * Every country's land in one pass over the provinces, so a turn that reads
 * every country's provision walks the map once. Land the front has left
 * behind is its captor's to feed (engine/occupation.ts).
 */
function provisionLand(state: Pick<GameState, "regions" | "scenarioId"> & Partial<Pick<GameState, "colonies" | "date">>, map: Record<string, MapRegion>, colonial: ReadonlySet<string>): Map<string, ProvisionLand> {
  const out = new Map<string, ProvisionLand>();
  for (const id of Object.keys(state.regions)) {
    const r = state.regions[id];
    const tag = countsFor(r);
    let land = out.get(tag);
    if (!land) out.set(tag, (land = { people: 0, held: 0, front: 0, holdings: noHoldings() }));
    const p = map[id];
    const n = peopleIn(r, p);
    land.people += n;
    hold(land.holdings, p ?? { adm0: "" }, n, colonial.has(id), state.scenarioId);
    if (r.controller !== tag) land.held += r.contested === tag ? (n * (100 - (r.held ?? DEFAULT_HELD))) / 100 : n;
    else if (r.contested) {
      land.held += (n * (r.held ?? DEFAULT_HELD)) / 100;
      land.front += 1;
    }
  }
  return out;
}

/** In a war that is not under a truce. */
function fighting(state: ProvisionState, tag: string): boolean {
  return state.wars.some((w) => (w.attackers.includes(tag) || w.defenders.includes(tag)) && !(w.truce && w.truce.until > state.date));
}

/** A country's people's provision now, or null for a country without an economy or people. */
export function provisionOf(state: ProvisionState, tag: string, map: Record<string, MapRegion>, books: ProvisionBooks = provisionBooks(state, map)): Provision | null {
  const country = state.countries[tag];
  const e = country?.economy;
  if (!e) return null;
  // The land: how many of its people live under someone else's guns or on a front, and how rich it is.
  const { people, held, front, holdings } = books.land.get(tag) ?? { people: 0, held: 0, front: 0, holdings: noHoldings() };
  if (people <= 0) return null;
  const occupied = held / people;
  const atWar = fighting(state, tag);
  const atHome = atWar && (front > 0 || occupied > 0.01);
  const a = books.accounts.get(tag);
  const gdp = Math.max(0.01, e.gdp);
  const cut = clamp(e.tradeCut, 0, 1);
  const broke = e.reserves / gdp < 0.01;
  // Welfare against what its people expect: a rich country's on its own soil, a poor one's in its colonies.
  const social = e.budget.social / gdp / Math.max(0.001, socialNormOf(state.scenarioId, holdings));
  // A long mobilisation: the men missing from the fields and the factories (engine/mobilisation.ts).
  const strained = strainOf(state, tag, people);
  const strain = (strained?.strain ?? 0) / 100;

  const lines: ProvisionLine[] = [];
  const line = (kind: ProvisionKind, value: number, causes: ProvisionCause[], up: ProvisionCause[] = causes.filter((c) => SUPPORTS.includes(c))) =>
    lines.push({ kind, level: Math.round(clamp(value, 0.05, 1) * 100), causes, up });
  // The player's farming and medical research, ahead of the world or behind it (engine/researchEffects.ts).
  const researched = tag === state.player && state.research?.tech;
  const harvest = researched ? harvestBonus(state) : 0;
  const cure = researched ? medicineBonus(state) : 0;

  // Everyday goods, read before the food: what the farmers' money buys is what they sell the towns for (below).
  const goods = goodsLine({
    army: e.budget.army / gdp,
    inflation: e.inflation,
    cut,
    growth: e.growth,
    metalsLacking: a ? a.shortages.filter((t) => METALS.includes(t)).length : 0,
    broke,
    factories: e.factories ?? 0,
    research: researched ? researchGoods(aheadOf(state, "industry")) : 0,
    reserves: e.reserves / gdp,
    reserveNorm: reserveNorm(state.scenarioId),
    lean: leanOf(e),
  });
  // The factories short of hands under a long mobilisation make less for the people.
  const goodsLevel = strain >= 0.1 ? goods.level - GOODS_TAKEN * strain : goods.level;

  // Food: the harvest of the land it holds, and imports for the rest while they can come in and be paid for.
  {
    const causes: ProvisionCause[] = [];
    let food = 1;
    // What its own fields grow beyond its people's need in a year without the mobilisation's toll, a share of the need: the
    // grain that went to the towns and abroad.
    let spare = 0;
    // A long mobilisation takes its harvest, the more the more of its people farm (engine/mobilisation.ts HARVEST_TAKEN);
    // what imports can still fill of it, they do. It takes the harvests grown under it, not the one in the barns when the
    // call-up came, and the more the longer the hands, the horses and the fertiliser stay gone (harvestToll).
    const toll = strain >= 0.1 ? harvestToll(strained?.months ?? 0, state.date, capitalOf(state, tag, map).at?.[1] ?? 0) : 0;
    const taken = toll > 0 ? HARVEST_TAKEN * Math.min(1, (books.farming().get(tag) ?? FARM_FULL) / FARM_FULL) * strain * toll : 0;
    const g = books.grain.get(tag);
    if (g && g.need > 0) {
      // A metropole eats from its own soil: what its colonies grow feeds them first (engine/deals.ts grainBooks).
      const at = g.home && g.home.need > 0 ? g.home : g;
      const own = (at.harvest * (1 + harvest) * (1 - taken)) / at.need;
      spare = Math.max(0, (at.harvest * (1 + harvest)) / at.need - 1);
      if (own >= 1) causes.push("harvest");
      else {
        const gap = 1 - own;
        // What its colonies have to spare comes over the sea like any import, but is not bought with foreign money.
        // An occupier's share of the land it holds there is shipped whatever its people lack.
        const taken = g.taken ?? 0;
        const shipped = g.home ? clamp((taken + Math.max(0, g.harvest - g.home.harvest - taken - (g.need - g.home.need))) / at.need, 0, gap) : 0;
        // The colonies' ships are stopped by a blockade; what is bought abroad by sanctions too.
        const imported = shipped * (1 - blockadeOf(cut, books, tag)) + (gap - shipped) * (broke ? 0.6 : 1) * (1 - cut);
        const contracted = g.price > 0 ? grainArriving(state, tag) / (at.need * g.price) : 0;
        const bought = Math.min(gap - imported, contracted);
        food = own + imported + bought;
        if (own >= 0.5) causes.push("harvest");
        if (imported > 0.05) causes.push("imports");
        if (bought > 0.02) causes.push("deals");
        if (cut > 0.05) causes.unshift("blockade");
        if (broke) causes.unshift("broke");
      }
      if (Math.abs(harvest) >= 0.02 && own < 1.2) causes.push("research");
    }
    if (occupied > 0.05) {
      causes.unshift("occupation");
    }
    if (atHome) {
      food -= 0.05;
      causes.unshift("war");
    }
    if (taken >= 0.02) causes.push("mobilisation");
    // The towns' bread. Those who do not farm eat what the farmers sell them, and at war a peasant sells for what his money
    // buys: with the factories turned to the army and the money to paper, he keeps the grain, feeds his stock and waits for
    // a better price. Russia's towns went hungry in the winter of 1916/17 on a harvest that no longer went abroad: the
    // Petrograd and Moscow districts received 29% of the grain planned for them from December 1916 to April 1917, the
    // shortfall four fifths for want of grain to load and a tenth for want of wagons, and the requisition of December 1916
    // brought in 170 of the 772 million poods asked (ru.wikipedia.org "Февральская революция", after S. Nefedov and the
    // Ministry of Agriculture's returns; en.wikipedia.org "Russia in World War I": "surpluses that they could neither sell
    // nor trade"). So the share of the farmers' grain kept from the towns is the share of what money bought that it buys no
    // more (development.ts goodsLine, 1 in peace), the more the more of the people farm their own land (societyTables'
    // farm share). It is kept, at most, from what the land grows beyond the people's need in a year of peace: in a land short of grain what there is
    // fetches the towns' price – Germany's towns lived on rations of 1,000 to 1,560 kcal in 1917 and a black market
    // (en.wikipedia.org "Turnip Winter") – and that shortage is the harvest's, counted above. A planned economy takes the
    // harvest by its quotas, not by the market.
    const planned = tag === state.player ? state.politics?.laws?.economy === "planned" : country.domestic?.regime === "party";
    if (atWar && !planned && spare > 0) {
      const farm = clamp((books.farming().get(tag) ?? 0) / 100, 0, 1);
      const kept = Math.min(spare, (1 - farm) * farm * (1 - clamp(goodsLevel, 0, 1)));
      if (kept >= 0.005) {
        food -= kept;
        const why = goods.causes.find((c) => !goods.up.includes(c));
        if (kept >= 0.02 && why && !causes.includes(why)) causes.push(why);
      }
    }
    // The army's bread: the men under arms past the peace's eat more than they did at home (engine/mobilisation.ts).
    const bread = armyBread(e.troops, people, state.date);
    if (bread >= 0.005) {
      food -= bread;
      if (!causes.includes("mobilisation")) causes.push("mobilisation");
    }
    line("food", food, causes, causes.filter((c) => SUPPORTS.includes(c) || (c === "research" && harvest > 0)));
  }

  // Energy for homes and transport: own coal, gas and oil, imports while they come, the stores while they last.
  {
    const causes: ProvisionCause[] = [];
    let need = 0;
    let got = 0;
    let stored = false;
    let short = false;
    let bought = false;
    for (const f of FUELS) {
      const n = a?.need[f] ?? 0;
      if (!n) continue;
      const own = Math.min(1, (a?.production[f] ?? 0) / n);
      const rest = 1 - own;
      let covered = own + rest * (1 - cut) * (broke ? 0.6 : 1);
      if (rest > 0.05) bought = true;
      if (rest > 0 && cut > 0) {
        if (a?.shortages.includes(f)) short = true;
        else if ((e.stocks[f] ?? 3) > 0) {
          covered = own + rest;
          stored = true;
        }
      }
      need += n;
      got += n * covered;
    }
    let energy = need > 0 ? got / need : 1;
    // Mines and wells worked harder by industry spending and policies (engine/development.ts).
    const dug = FUELS.some((f) => (a?.production[f] ?? 0) > 0);
    if (short) causes.push("shortage");
    if (stored) causes.push("stores");
    if (cut > 0.05) causes.push("blockade");
    if (broke) causes.push("broke");
    if (bought && !causes.length) causes.push("imports");
    if (dug && need > 0 && extractionOf(e) >= 1.02) causes.push("industry");
    // Electricity the plants could not give over the last turn: dark flats, cold radiators, trams that stand (engine/energy.ts).
    const power = shortOf(state, tag);
    if (power >= 0.02) {
      energy -= POWER_WEIGHT * power;
      causes.unshift("power");
    }
    if (atHome) {
      energy -= 0.05;
      causes.unshift("war");
    }
    line("energy", energy, causes);
  }

  // Everyday goods: what is left once the army has taken its share, prices allow and the metals are there, held up by the
  // factories industry spending built, the industry research lead and imports (engine/development.ts).
  if (strain >= 0.1) line("goods", goodsLevel, [...goods.causes, "mobilisation"], goods.up);
  else line("goods", goodsLevel, goods.causes, goods.up);

  // Housing: homes lost to the war and the occupation, and what the state spends on its people.
  {
    const causes: ProvisionCause[] = [];
    let housing = 1;
    if (occupied > 0.01) {
      housing -= occupied * 0.6;
      causes.push("occupation");
    }
    if (atHome) {
      housing -= 0.05 + Math.min(0.1, front * 0.01);
      causes.push("war");
    }
    if (social < 1) {
      housing -= (1 - social) * 0.2;
      if (social < 0.8) causes.push("austerity");
    }
    if (e.growth < -5) {
      housing -= 0.05;
      causes.push("recession");
    }
    // Housing offices, utilities and repairs the "other" line pays for, run down when it is kept low (engine/economy.ts).
    if ((e.neglect ?? 0) >= 0.05) {
      housing -= 0.25 * e.neglect!;
      causes.push("upkeep");
    }
    line("housing", housing, causes);
  }

  // Medicine: hospitals the state pays for, medicines that come from abroad, and the wounded of a war.
  {
    const causes: ProvisionCause[] = [];
    let medicine = 0.75 + 0.25 * Math.min(1, social) + cure;
    if (social < 0.8) causes.push("austerity");
    if (Math.abs(cure) >= 0.02) causes.push("research");
    if (cut > 0.05) {
      medicine -= cut * 0.25;
      causes.push("blockade");
    }
    if (atWar) {
      medicine -= atHome ? 0.1 : 0.05;
      causes.unshift("war");
    }
    if (e.inflation > 50) {
      medicine -= 0.1;
      causes.push("inflation");
    }
    line("medicine", medicine, causes, cure > 0 && causes.includes("research") ? ["research"] : []);
  }

  const overall = Math.round(lines.reduce((s, l) => s + WEIGHTS[l.kind] * l.level, 0));
  return { lines, overall };
}

/** The worst-supplied need, the one a crisis names. */
export function worstProvision(p: Provision): ProvisionLine {
  return p.lines.reduce((w, l) => (l.level < w.level ? l : w));
}

/**
 * "food 95%, energy 80% (blockade; held up by stores), …" — for the game
 * master, with the levers the engine moves goods and stores by while the
 * goods are short, so the story promises nothing the engine will not do.
 */
export function describeProvision(p: Provision): string {
  const causes = (l: ProvisionLine) => {
    const down = l.causes.filter((c) => !l.up.includes(c));
    const parts = [down.join(", "), l.up.length ? `held up by ${l.up.join(", ")}` : ""].filter(Boolean);
    return l.level < 100 && parts.length ? ` (${parts.join("; ")})` : "";
  };
  const short = p.lines.some((l) => l.kind === "goods" && l.level < 100);
  return [
    `- the people's provision, % of need: ${p.lines.map((l) => `${l.kind} ${l.level}%${causes(l)}`).join("; ")}; overall ${p.overall}%`,
    ...(short ? [PROVISION_LEVERS] : []),
  ].join("\n");
}

/** What moves goods and stores in the engine, in a line. */
const PROVISION_LEVERS =
  "- provision levers in the engine: goods rise only with a smaller army share, industry spending past the era's share or industry/infrastructure policies (over months), an industry research lead and imports while reserves last; resource stores refill only when output passes need (industry effort raises it slowly, at most 30% in a decade) or by contract";
