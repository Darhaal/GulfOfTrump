import { armsRoom } from "./arsenal";
import { yearOf } from "./calendar";
import { setCalled, volunteerArmy } from "./army";
import { roll } from "./dice";
import { roundTurn, shortTurn, turnFloor, weekShare } from "./turnTime";
import { colonialOf, colonyLand } from "./colonialLand";
import { peopleIn } from "./population";
import { yearFraction } from "./researchEffects";
import { REGIMES } from "./scenarios/regimes";
import { getScenario } from "./scenarios";
import { startingOwner } from "./provinces";
import { EXTERNAL_PPG } from "./scenarios/externalDebt";
import { START_DEBT } from "./scenarios/publicDebt";
import { REPUBLIC_SEEDS } from "./scenarios/unions";
import { UNRECOGNISED } from "./scenarios/unrecognised";
import { literacyAtStart, literacyNow } from "./societyTables";
import { programmeShift, PROGRAMMES } from "./programmes";
import { crisisLimits, interestOf, occupiedShare, occupiedShares } from "./crises";
import { defaultAtStart, defaultLines, foreignShare, HOME_LINE, LINE_BOUNDS, lineOf, restructuredBefore } from "./debtLine";
import { aboutCapital, capitalOf, capitalsOf } from "./capitals";
import { plannedness } from "./plan";
import { advanceDevelopment, buildYears, effortOf, EXTRACTION_MAX, extractionOf, FACTORIES_BOUNDS, GOODS_VALUE, goodsLine, LEAN_MAX, leanOf, researchGoods, splitGrowth, tiltOf } from "./development";
import { BOMB_MAX, bombing } from "./forces";
import { callUpFactor } from "./laws";
import { DEFAULT_HELD } from "./held";
import { BEHIND_CALL_UP, BEHIND_TAKES, countsFor, heldBehind, landOwners } from "./occupation";
import { shortOf, uraniumCall } from "./energy";
import { fightsIn, garrisonShare, liveGarrisons } from "./garrisons";
import { alliesGap, enemyAtDoor, homeBorders, MOBILISATION_LOSS, mobilisationLoss, neutralDoors, peaceBuildUp, refillCut, rivalsOf, strainOf, trainedReserves, warCallUpParts, totalWarArmy, warFronts } from "./mobilisation";
import { landContacts } from "./relations";
import { DOLLAR, PRICES } from "./prices";
import { goalAt } from "./warGoal";
import { activeResources, linearOutput, RESOURCE_TYPES, type ResourceType } from "./resources";
import { researchEffortOf } from "./researchEffort";
import type { Budget, Economy, EconomyFigures, GameState, MapRegion, OutputLosses, RegimeKind, RegionState, ScenarioId, TimeStep, War, WeaponKind } from "./types";
import { unitsPerPoint } from "./units";
import { clamp } from "./num";

/**
 * The economy of every country: GDP, budget, debt, reserves, prices, jobs,
 * the army, and the strategic resources it produces, needs, stores and
 * trades. Money is in billions of US dollars of the day. The model proposes
 * changes each turn (see `EconomyChange`); the engine limits them, keeps the
 * books (deficits add to debt, trade moves reserves, a cut-off empties the
 * stores) and grows GDP. Start values come from each province's income today
 * scaled back to the date, with hand-set figures for the main countries.
 */

const round = (value: number, digits = 1) => Math.round(value * 10 ** digits) / 10 ** digits;

/**
 * A budget line as it is set and read, $bn: to ten million from a billion up, to a hundred thousand below. One precision
 * for the player's field, the words under it and what is kept (22 December 2026: a small country's army read 0 and became 0).
 */
export const budgetFigure = (billions: number) => round(billions, Math.abs(billions) < 1 ? 4 : 2);
/**
 * Growth, inflation and unemployment kept to three decimals; shown to one.
 * Kept to one, a weekly turn's drift (a hundredth of the gap, or less) was
 * rounded away: growth five points off its trend, inflation five off calm and
 * unemployment thirteen off normal never moved in a weekly game.
 */
const rate = (value: number) => round(value, 3);
/** A rate as the game master reads it, to one decimal. */
export const rateText = (value: number) => String(round(value, 1));
/**
 * Money in $bn kept to six significant figures: a fixed number of decimals
 * froze small economies, whose monthly growth was smaller than the last digit,
 * and gave the small states of 1914 no social budget at all.
 */
export const money = (value: number) => (value === 0 || !Number.isFinite(value) ? 0 : Number(value.toPrecision(6)));

/** Years in one turn. */
/**
 * What weapons and works cost a planned economy, in dollars, against a market one: it pays its factories in its own money.
 * The factor the arsenal has used for weapons (engine/arsenal.ts production); the space programme's sites take it too.
 */
export const PLANNED_PRICE = 0.6;
export function plannedPrice(state: Pick<GameState, "countries" | "player" | "politics">, tag: string): number {
  const planned = tag === state.player ? state.politics?.laws?.economy === "planned" : state.countries[tag]?.domestic?.regime === "party";
  return planned ? PLANNED_PRICE : 1;
}

export const STEP_YEARS: Record<TimeStep, number> = { hour: 1 / 8760, hours6: 6 / 8760, day: 1 / 365, days3: 3 / 365, week: 7 / 365, month: 1 / 12, quarter: 0.25, half: 0.5, year: 1 };

interface Era {
  /** GDP per person in dollars of the day, from today's (2019) income of the province. */
  perCapita: (income: number) => number;
  /** Tax take as a share of GDP, for rich and poor countries. */
  revenue: [number, number];
  /** Social spending as a share of GDP, for rich and poor countries. */
  social: [number, number];
  industry: number;
  army: number;
  /** Soldiers per person in peacetime. */
  troops: number;
  /** Most of the population that can be put in uniform. */
  mobilise: number;
  debt: number;
  reserves: number;
  inflation: number;
  unemployment: number;
  /** Growth a peaceful economy drifts back to, % a year. */
  trend: number;
  /** World market value of each resource as a share of world GDP: its world output at the day's price. */
  markets: Record<ResourceType, number>;
  /**
   * How a country's use of resources follows its income: use per person
   * grows with income per person to this power (1: in step with GDP, 0: the
   * same for everyone). Poor countries burn more per dollar than rich ones.
   */
  use: number;
}

const pre1914 = (income: number) => clamp(0.5 * (income / 2000) ** -0.35, 0.1, 0.6);

const ERAS: Record<ScenarioId, Era> = {
  "1914": {
    perCapita: (income) => income * pre1914(income) * 0.04,
    revenue: [0.1, 0.06],
    social: [0.015, 0.005],
    industry: 0.01,
    army: 0.035,
    troops: 0.007,
    mobilise: 0.12,
    debt: 0.4,
    reserves: 0.05,
    inflation: 1,
    unemployment: 5,
    trend: 2,
    markets: { oil: 0.0021, gas: 0.0004, coal: 0.018, iron: 0.0035, copper: 0.0018, gold: 0.0025, nickel: 0.00014, tin: 0.0007, bauxite: 0.000015, rubber: 0.0012, uranium: 0 },
    use: 1,
  },
  "1933": {
    // The depth of the Depression: dollars of 1933, about two-thirds of 1939's output a head (the US at some $450).
    perCapita: (income) => income * pre1914(income) * 1.35 * 0.053 * 0.66,
    revenue: [0.18, 0.09],
    social: [0.04, 0.008],
    industry: 0.025,
    army: 0.03,
    troops: 0.006,
    mobilise: 0.14,
    debt: 0.6,
    reserves: 0.06,
    inflation: 0,
    unemployment: 15,
    trend: 3,
    markets: { oil: 0.004, gas: 0.0008, coal: 0.013, iron: 0.0016, copper: 0.0008, gold: 0.0045, nickel: 0.00015, tin: 0.0004, bauxite: 0.00003, rubber: 0.0004, uranium: 0 },
    use: 1,
  },
  "1939": {
    perCapita: (income) => income * pre1914(income) * 1.35 * 0.053,
    revenue: [0.22, 0.1],
    social: [0.05, 0.01],
    industry: 0.03,
    army: 0.04,
    troops: 0.008,
    mobilise: 0.15,
    debt: 0.5,
    reserves: 0.05,
    inflation: 2,
    unemployment: 8,
    trend: 3,
    markets: { oil: 0.005, gas: 0.001, coal: 0.012, iron: 0.002, copper: 0.0013, gold: 0.0032, nickel: 0.00022, tin: 0.0005, bauxite: 0.00005, rubber: 0.0009, uranium: 0 },
    use: 1,
  },
  "1950": {
    // Dollars of 1950: the US at about $2,000 a head, Western Europe far behind it (PER_CAPITA).
    perCapita: (income) => income * 0.028,
    revenue: [0.25, 0.1],
    social: [0.08, 0.02],
    industry: 0.04,
    army: 0.05,
    troops: 0.008,
    mobilise: 0.15,
    debt: 0.6,
    reserves: 0.08,
    inflation: 3,
    unemployment: 4,
    trend: 5,
    markets: { oil: 0.008, gas: 0.0008, coal: 0.0105, iron: 0.0017, copper: 0.001, gold: 0.0009, nickel: 0.00014, tin: 0.0003, bauxite: 0.00003, rubber: 0.0018, uranium: 0.0001 },
    use: 1,
  },
  "1957": {
    // Between the two: the US at about $2,600 a head, Western Europe and Japan growing fast.
    perCapita: (income) => income * 0.039,
    revenue: [0.27, 0.11],
    social: [0.09, 0.025],
    industry: 0.04,
    army: 0.06,
    troops: 0.008,
    mobilise: 0.15,
    debt: 0.5,
    reserves: 0.08,
    inflation: 3,
    unemployment: 4,
    trend: 5,
    markets: { oil: 0.0085, gas: 0.0016, coal: 0.01, iron: 0.002, copper: 0.0014, gold: 0.00075, nickel: 0.0002, tin: 0.0003, bauxite: 0.00007, rubber: 0.0014, uranium: 0.00015 },
    use: 0.95,
  },
  "1964": {
    perCapita: (income) => income * 0.055,
    revenue: [0.28, 0.12],
    social: [0.1, 0.03],
    industry: 0.04,
    army: 0.06,
    troops: 0.008,
    mobilise: 0.15,
    debt: 0.45,
    reserves: 0.08,
    inflation: 3,
    unemployment: 4,
    trend: 5,
    markets: { oil: 0.0087, gas: 0.0026, coal: 0.0094, iron: 0.0024, copper: 0.0017, gold: 0.00064, nickel: 0.0003, tin: 0.0003, bauxite: 0.00012, rubber: 0.001, uranium: 0.0002 },
    use: 0.9,
  },
  "1973": {
    // A third of the way from 1964 to 1991 (provinceIncome): the US at about $6,700 a head; oil still at three dollars a barrel before the embargo.
    perCapita: (income) => income * 0.055 ** (2 / 3) * (0.15 + 0.3 * Math.min(1, income / 30000)) ** (1 / 3),
    revenue: [0.3, 0.14],
    social: [0.13, 0.03],
    industry: 0.04,
    army: 0.05,
    troops: 0.007,
    mobilise: 0.14,
    debt: 0.4,
    reserves: 0.08,
    inflation: 7,
    unemployment: 4,
    trend: 5,
    markets: { oil: 0.012, gas: 0.004, coal: 0.0085, iron: 0.0018, copper: 0.0017, gold: 0.001, nickel: 0.0003, tin: 0.00012, bauxite: 0.00012, rubber: 0.0006, uranium: 0.00008 },
    use: 0.85,
  },
  "1979": {
    // Five-ninths of the way from 1964 to 1991: the US at about $11,600 a head, oil at thirty dollars after Iran's revolution.
    perCapita: (income) => income * 0.055 ** (4 / 9) * (0.15 + 0.3 * Math.min(1, income / 30000)) ** (5 / 9),
    revenue: [0.32, 0.16],
    social: [0.16, 0.035],
    industry: 0.04,
    army: 0.045,
    troops: 0.0065,
    mobilise: 0.13,
    debt: 0.45,
    reserves: 0.08,
    inflation: 10,
    unemployment: 6,
    trend: 3.5,
    markets: { oil: 0.045, gas: 0.01, coal: 0.011, iron: 0.002, copper: 0.0014, gold: 0.0015, nickel: 0.0003, tin: 0.0002, bauxite: 0.00012, rubber: 0.0004, uranium: 0.0003 },
    use: 0.82,
  },
  "1991": {
    perCapita: (income) => income * (0.15 + 0.3 * Math.min(1, income / 30000)),
    revenue: [0.33, 0.18],
    social: [0.18, 0.04],
    industry: 0.04,
    army: 0.03,
    troops: 0.006,
    mobilise: 0.12,
    debt: 0.5,
    reserves: 0.08,
    inflation: 5,
    unemployment: 7,
    trend: 3,
    markets: { oil: 0.02, gas: 0.008, coal: 0.0075, iron: 0.0012, copper: 0.00085, gold: 0.001, nickel: 0.0003, tin: 0.00004, bauxite: 0.00011, rubber: 0.0002, uranium: 0.0001 },
    use: 0.8,
  },
  "1999": {
    perCapita: (income) => income * (0.2 + 0.35 * Math.min(1, income / 40000)),
    revenue: [0.36, 0.2],
    social: [0.2, 0.05],
    industry: 0.04,
    army: 0.022,
    troops: 0.005,
    mobilise: 0.1,
    debt: 0.6,
    reserves: 0.12,
    inflation: 4,
    unemployment: 8,
    trend: 3,
    markets: { oil: 0.014, gas: 0.005, coal: 0.004, iron: 0.0008, copper: 0.0006, gold: 0.0007, nickel: 0.0002, tin: 0.00004, bauxite: 0.0001, rubber: 0.0003, uranium: 0.00003 },
    use: 0.75,
  },
  "2014": {
    perCapita: (income) => income * 0.95,
    revenue: [0.35, 0.2],
    social: [0.2, 0.05],
    industry: 0.04,
    army: 0.018,
    troops: 0.004,
    mobilise: 0.1,
    debt: 0.65,
    reserves: 0.15,
    inflation: 3,
    unemployment: 7,
    trend: 3,
    markets: { oil: 0.035, gas: 0.012, coal: 0.008, iron: 0.0035, copper: 0.0016, gold: 0.0016, nickel: 0.0004, tin: 0.000075, bauxite: 0.00012, rubber: 0.0004, uranium: 0.00007 },
    use: 0.7,
  },
  "2022": {
    perCapita: (income) => income * 1.05 * 1.15,
    revenue: [0.35, 0.2],
    social: [0.2, 0.05],
    industry: 0.04,
    army: 0.02,
    troops: 0.004,
    mobilise: 0.1,
    debt: 0.7,
    reserves: 0.15,
    inflation: 7,
    unemployment: 6,
    trend: 2.5,
    markets: { oil: 0.03, gas: 0.015, coal: 0.01, iron: 0.004, copper: 0.0019, gold: 0.0017, nickel: 0.0006, tin: 0.00009, bauxite: 0.00016, rubber: 0.00022, uranium: 0.00006 },
    use: 0.7,
  },
};

/**
 * Countries whose growth since the date makes today's income a poor guide:
 * GDP per person in dollars of the day, by modern country (Natural Earth
 * adm0_a3).
 */
const PER_CAPITA: Record<string, Partial<Record<ScenarioId, number>>> = {
  // Before the hryvnia, rouble and lira fell in 2014–2015.
  BLR: { "2014": 7900, "1950": 400, "1964": 800, "1999": 1200 },
  KAZ: { "2014": 13600, "1950": 350, "1964": 700, "1999": 1100 },
  TUR: { "2014": 12500, "1950": 170, "1964": 300 },
  CHN: { "1914": 25, "1939": 30, "1991": 330, "1950": 50, "1964": 85, "1999": 870 },
  // Macau: the World Bank's GDP a head in current dollars (FRED, PCAGDPMOA646NWDB) for 1991 and 1999; its series begins
  // in 1982, so 1979 is Hong Kong's of 1979 ($4,569) at Macau's ratio to it in 1982 (0.73) – an estimate.
  MAC: { "1979": 3340, "1991": 10700, "1999": 15300 },
  TWN: { "1914": 31, "1939": 70, "1991": 9000, "1950": 90, "1964": 180, "1999": 13000 },
  JPN: { "1914": 60, "1939": 160, "1991": 29000, "1950": 150, "1964": 850, "1999": 34000 },
  KOR: { "1914": 30, "1939": 50, "1991": 7500, "1950": 70, "1964": 110, "1999": 9600 },
  PRK: { "1914": 30, "1939": 50, "1991": 1000, "1950": 60, "1964": 150, "1999": 450 },
  IND: { "1991": 310, "1950": 60, "1964": 100 },
  PAK: { "1991": 400, "1950": 70, "1964": 90 },
  BGD: { "1991": 280, "1950": 50, "1964": 70 },
  IDN: { "1914": 30, "1939": 40, "1991": 600, "1950": 60, "1964": 70, "1999": 680 },
  VNM: { "1914": 25, "1939": 30, "1991": 140, "1950": 50, "1964": 90, "1999": 370 },
  THA: { "1991": 1700, "1950": 80, "1964": 120 },
  MYS: { "1991": 2700, "1950": 300, "1964": 300 },
  DEU: { "1991": 23000, "1950": 450, "1964": 1800 },
  AUT: { "1991": 22000, "1950": 380, "1964": 1200 },
  ITA: { "1991": 21000, "1950": 330, "1964": 1100 },
  BRA: { "1991": 3000, "2014": 12100, "1950": 230, "1964": 260, "1999": 3400 },
  RUS: { "1914": 100, "1939": 220, "1991": 3500, "2014": 15500, "1950": 700, "1964": 1300, "1999": 1350 },
  UKR: { "1914": 70, "1939": 120, "1991": 1500, "2014": 4000, "1950": 500, "1964": 1000, "1999": 640 },
  SAU: { "1914": 15, "1939": 20, "1950": 200, "1964": 450 },
  ARE: { "1914": 15, "1939": 20 },
  QAT: { "1914": 15, "1939": 20 },
  KWT: { "1914": 15, "1939": 20, "1991": 8000, "1950": 400, "1964": 3500 },
  BHR: { "1914": 15, "1939": 25 },
  OMN: { "1914": 15, "1939": 20 },
  // The Cold War dates: Europe and Japan still far behind America, the East at its own (overvalued) rates; 1999 after the crises in Asia, Russia and Brazil.
  PHL: { "1950": 140, "1964": 170 },
  MMR: { "1950": 50, "1964": 70, "1999": 200 },
  LKA: { "1950": 120, "1964": 140 },
  GBR: { "1950": 720, "1964": 1750 },
  FRA: { "1950": 650, "1964": 1900 },
  ESP: { "1950": 250, "1964": 600 },
  PRT: { "1950": 220, "1964": 400 },
  GRC: { "1950": 210, "1964": 650 },
  NLD: { "1950": 500, "1964": 1500 },
  BEL: { "1950": 750, "1964": 1700 },
  SWE: { "1950": 950, "1964": 2600 },
  CHE: { "1950": 1000, "1964": 2500 },
  NOR: { "1950": 750, "1964": 2000 },
  DNK: { "1950": 800, "1964": 2100 },
  FIN: { "1950": 550, "1964": 1700 },
  IRL: { "1950": 450, "1964": 900 },
  CAN: { "1950": 1400, "1964": 2600 },
  AUS: { "1950": 900, "1964": 2000 },
  NZL: { "1950": 1100, "1964": 2000 },
  ARG: { "1950": 460, "1964": 900, "1999": 7700 },
  URY: { "1950": 450, "1964": 700 },
  VEN: { "1950": 520, "1964": 900, "1999": 4100 },
  CHL: { "1950": 300, "1964": 600 },
  MEX: { "1950": 300, "1964": 450, "1999": 5000 },
  COL: { "1950": 250, "1964": 300 },
  PER: { "1950": 170, "1964": 300 },
  CUB: { "1950": 300, "1964": 500 },
  ISR: { "1950": 450, "1964": 1200 },
  ZAF: { "1950": 280, "1964": 550 },
  EGY: { "1950": 120, "1964": 160 },
  IRN: { "1950": 120, "1964": 230 },
  IRQ: { "1950": 120, "1964": 250, "1999": 900 },
  LBY: { "1950": 40, "1964": 600 },
  UZB: { "1950": 250, "1964": 500 },
  GEO: { "1950": 350, "1964": 700 },
  ARM: { "1950": 300, "1964": 650 },
  AZE: { "1950": 350, "1964": 650 },
  EST: { "1950": 550, "1964": 1100 },
  LVA: { "1950": 550, "1964": 1100 },
  LTU: { "1950": 450, "1964": 1000 },
  MDA: { "1950": 300, "1964": 600 },
  KGZ: { "1950": 220, "1964": 450 },
  TJK: { "1950": 200, "1964": 400 },
  TKM: { "1950": 250, "1964": 500 },
  POL: { "1950": 350, "1964": 800 },
  CZE: { "1950": 650, "1964": 1300 },
  SVK: { "1950": 400, "1964": 1000 },
  HUN: { "1950": 400, "1964": 900 },
  ROU: { "1950": 250, "1964": 600 },
  BGR: { "1950": 250, "1964": 600 },
  ALB: { "1950": 120, "1964": 250 },
  SRB: { "1950": 220, "1964": 450, "1999": 1500 },
  HRV: { "1950": 300, "1964": 600 },
  SVN: { "1950": 450, "1964": 900 },
  BIH: { "1950": 160, "1964": 350 },
  MKD: { "1950": 150, "1964": 350 },
  MNE: { "1950": 150, "1964": 350, "1999": 1700 },
  KOS: { "1950": 100, "1964": 200, "1999": 400 },
};

/**
 * 1973 and 1979 where the path from 1964 to 1991 misleads: the oil states
 * before and after the price rose fivefold, Japan, Western Europe and Brazil
 * at the floating dollar's rates, Israel at war's cost (dollars of the day).
 */
const SEVENTIES: Record<string, Partial<Record<ScenarioId, number>>> = {
  SAU: { "1973": 2200, "1979": 9500 },
  KWT: { "1973": 6500, "1979": 18000 },
  ARE: { "1973": 9000, "1979": 25000 },
  QAT: { "1973": 9000, "1979": 25000 },
  BHR: { "1973": 2000, "1979": 6000 },
  OMN: { "1973": 600, "1979": 3000 },
  LBY: { "1973": 2400, "1979": 8000 },
  IRQ: { "1973": 500, "1979": 2500 },
  IRN: { "1973": 800, "1979": 2200 },
  VEN: { "1973": 1500, "1979": 3800 },
  NGA: { "1973": 250, "1979": 800 },
  JPN: { "1973": 3800, "1979": 8800 },
  DEU: { "1973": 5000, "1979": 11000 },
  FRA: { "1973": 4700, "1979": 10000 },
  GBR: { "1973": 3400, "1979": 7800 },
  ITA: { "1973": 2700, "1979": 6000 },
  NLD: { "1973": 4700, "1979": 10500 },
  BEL: { "1973": 4900, "1979": 11000 },
  SWE: { "1973": 6300, "1979": 12500 },
  CHE: { "1973": 7000, "1979": 16000 },
  AUT: { "1973": 3900, "1979": 9000 },
  ESP: { "1973": 1900, "1979": 5300 },
  CAN: { "1973": 6000, "1979": 10000 },
  AUS: { "1973": 5100, "1979": 9800 },
  ISR: { "1973": 3500, "1979": 5000 },
  BRA: { "1973": 900, "1979": 1900 },
};
for (const [code, values] of Object.entries(SEVENTIES)) PER_CAPITA[code] = { ...PER_CAPITA[code], ...values };

/** 1933 where the Depression struck harder or softer than the world's: dollars of 1933. */
const DEPRESSION: Record<string, number> = { CHN: 25, TWN: 55, JPN: 140, KOR: 45, PRK: 45, IDN: 35, VNM: 28, RUS: 180, UKR: 90, SAU: 15, ARE: 15, QAT: 15, KWT: 15, BHR: 20, OMN: 15 };
for (const [code, value] of Object.entries(DEPRESSION)) PER_CAPITA[code] = { ...PER_CAPITA[code], "1933": value };

/**
 * The colonies before 1946, whose income today says little of theirs then: GDP a head by the Maddison Project Database
 * 2023 (Bolt and van Zanden; 2011 international dollars, read from Our World in Data's table of it for 1913, 1933, 1938
 * and 1950), for 1913, 1933 and 1938. Pakistan and Bangladesh take British India's. Estimates where Maddison has no
 * figure: Algeria, Egypt and Morocco lie on the straight line of the logarithm from 1913 to 1950, which misses the slump
 * of 1933; the Congo, with nothing before 1950, stands to Nigeria as it did then (909 to 1,200).
 */
export const MADDISON: Record<string, [number, number, number]> = {
  IND: [1073, 1116, 1065],
  PAK: [1073, 1116, 1065],
  BGD: [1073, 1116, 1065],
  DZA: [1854, 2022, 2066],
  EGY: [1674, 1550, 1520],
  MAR: [1132, 1668, 1838],
  COD: [753, 676, 816],
  NGA: [994, 892, 1077],
  GHA: [1272, 1713, 1820],
  KEN: [718, 1153, 1127],
  PHL: [1575, 2181, 2295],
  MYS: [1289, 2790, 2515],
  LKA: [1967, 1833, 1953],
};

/**
 * Maddison's dollars in dollars of the day, a date: the rate the figures set by hand for Korea, Taiwan, Indonesia and
 * Vietnam give, each within 15% of it (Taiwan's of 1914, which had no source, is Maddison's at it) – a poor land's
 * prices then lay further below a rich one's than Maddison's dollars of 2011 show.
 */
export const MADDISON_RATE: Partial<Record<ScenarioId, number>> = { "1914": 0.024, "1933": 0.026, "1939": 0.027 };
for (const [code, figures] of Object.entries(MADDISON)) {
  const row = { ...PER_CAPITA[code] };
  (["1914", "1933", "1939"] as const).forEach((date, i) => (row[date] ??= Math.round(figures[i] * MADDISON_RATE[date]!)));
  PER_CAPITA[code] = row;
}

/**
 * Europe and the lands its settlers made, 1914 to 1939, whose income today misleads most – Ireland's, Norway's or
 * Finland's of today read back to 1913 gave them more than Germany's, Argentina's half of it: GDP a head by the Maddison
 * Project Database 2023 (Bolt and van Zanden; 2011 international dollars, read from Our World in Data's table of it) for
 * 1913, 1933 and 1938, in dollars of the day by EUROPE_PRICES. Russia keeps its own. A land takes the figure of the
 * country it lay in through the year measured, not of today's: Albania's of 1933 is $1,476. The Database has none for
 * Albania in 1938: its 1933 figure is carried forward by its neighbours' growth from 1933 to 1938 – Yugoslavia's
 * $1,683 to $1,991 (+18.3%) and Greece's $3,818 to $4,267 (+11.8%), a mean of +15.0% – to $1,698: a farming Balkan
 * economy like theirs, not Italy's industry (+10.3%, $4,514 to $4,981), though Rome lent to it.
 *
 * Czechoslovakia is one figure for the Czech and Slovak lands: $4,068 in 1933 and $4,594 in 1938 (Our World in Data, as
 * below). In 1939 the Protectorate, the Sudetenland, Slovakia and the south Hungary took in November 1938 take it alike –
 * all of them Czechoslovakia's through most of the year it measures. Today's income had put them at $312–355 a head in
 * 1939 against the Database's $235.
 *
 * Yugoslavia is one figure for all its lands – the Database gives it whole, under its historical countries, with no
 * split by republic: $1,683 in 1933 and $1,991 in 1938 (Our World in Data, "GDP per capita", Maddison Project Database
 * 2023, read 4 December 2026). Today's income read back had made it as rich a head as Hungary in 1939 (Slovenia's and
 * Croatia's of today), where the Database puts it at under half. Its lands of 1913 lay in Serbia, Montenegro and
 * Austria-Hungary, and keep theirs. Bessarabia (Moldova's code), Romania's from 1918 to 1940, takes Romania's figure on
 * both dates, and the strip beyond the Dniester, Soviet then, with it; today's income had put it at twice Romania's,
 * though it was the poorest of the kingdom's lands.
 */
export const EUROPE_MADDISON: Record<string, [number | null, number | null, number | null]> = {
  GBR: [8212, 8411, 9988],
  DEU: [5815, 5668, 7960],
  FRA: [5555, 6757, 7119],
  ITA: [4057, 4514, 4981],
  AUT: [5523, 4516, 5673],
  HUN: [3344, 3784, 4232],
  CHE: [8172, 10009, 9609],
  BEL: [6727, 7461, 7702],
  NLD: [6454, 7900, 8368],
  DNK: [6236, 8434, 9185],
  SWE: [4581, 6429, 7812],
  NOR: [4415, 5633, 6794],
  FIN: [3365, 4307, 5721],
  IRL: [4361, 4463, 4865],
  ESP: [3063, 3686, 2633],
  PRT: [1992, 2761, 2785],
  GRC: [1876, 3818, 4267],
  BGR: [1812, 2077, 2389],
  ROU: [1755, 1423, 1604],
  MDA: [null, 1423, 1604],
  SRB: [null, 1683, 1991],
  HRV: [null, 1683, 1991],
  SVN: [null, 1683, 1991],
  BIH: [null, 1683, 1991],
  MKD: [null, 1683, 1991],
  MNE: [null, 1683, 1991],
  KOS: [null, 1683, 1991],
  CZE: [null, 4068, 4594],
  SVK: [null, 4068, 4594],
  POL: [2772, 2534, 3478],
  ALB: [1293, 1476, 1698],
  CAN: [7088, 5372, 7246],
  AUS: [8220, 7718, 9382],
  NZL: [8212, 7294, 10300],
  ARG: [6052, 5772, 6491],
  URY: [4838, 4112, 5273],
  CHL: [4836, 3618, 5070],
  ZAF: [1835, 2268, 3118],
};
/** Maddison's America at the dates, and the engine's own (its provinces' incomes, people-weighted): Johnston and Williamson's $406, $455 and $672 a head (MeasuringWorth, nominal GDP over population, 1913, 1933 and 1938) within 5%. */
const MADDISON_USA = [10108, 8048, 10526];
const ENGINE_USA = [386, 455, 690];
/**
 * Maddison's dollars in dollars of the day for a land of Europe: America's of the day at the land's real income against
 * America's, its prices lower the poorer it is – by that ratio to EUROPE_PRICES. A poor land's prices lay further below a
 * rich one's at the exchanges of the day than in Maddison's dollars of 2011 (the Penn effect; L. Prados de la Escosura,
 * "International Comparisons of Real Product, 1820–1990", Explorations in Economic History 37, 2000). The power is fitted
 * through the origin to 1913's figures at the day's exchange: Britain's £56.74 a head (MeasuringWorth, UK GDP) at
 * $4.8665, Germany's net product of 48,480 million marks (W. Hoffmann, 1965, German History in Documents and Images) –
 * these two alone give 0.4 to 0.6, the net product falling short of GDP – and the hand figures for Japan, Korea,
 * Indonesia, Vietnam and China (PER_CAPITA) with them 0.26: 0.3 between. A land with its own GDP of the day keeps it.
 */
const EUROPE_PRICES = 0.3;
const europeDay = (maddison: number, i: number) => Math.round(ENGINE_USA[i] * (maddison / MADDISON_USA[i]) ** (1 + EUROPE_PRICES));
/**
 * Britain's GDP of the day: MeasuringWorth's £56.74, £91.60 and £114.84 a head for 1913, 1933 and 1938 (UK GDP, nominal,
 * over population) at $4.8665, $4.24 and $4.89 to the pound (MeasuringWorth, dollar–pound exchange rate).
 */
PER_CAPITA.GBR = { ...PER_CAPITA.GBR, "1914": 276, "1933": 388, "1939": 562 };
for (const [code, figures] of Object.entries(EUROPE_MADDISON)) {
  const row = { ...PER_CAPITA[code] };
  (["1914", "1933", "1939"] as const).forEach((date, i) => {
    const m = figures[i];
    if (m !== null) row[date] ??= europeDay(m, i);
  });
  PER_CAPITA[code] = row;
}

/** Dates that lie between two others on the same path: the earlier, the later, and how far along, by years. */
const BETWEEN: Partial<Record<ScenarioId, [ScenarioId, ScenarioId, number]>> = { "1973": ["1964", "1991", 1 / 3], "1979": ["1964", "1991", 5 / 9] };

/** What a scenario sets by hand for a country on its start date; shares are of GDP. */
interface EconomySeed {
  gdp?: number;
  troops?: number;
  army?: number;
  revenue?: number;
  debt?: number;
  inflation?: number;
  unemployment?: number;
  growth?: number;
  /** The money overhang on the date, share of GDP (Economy.overhang): only where a study measured it, with its source; else none. */
  overhang?: number;
  /** The debt owed abroad in foreign money on the date, share of GDP (Economy.foreignDebt): the great debtors, with sources; others take the World Bank's (scenarios/externalDebt.ts). */
  foreign?: number;
  /**
   * Its army in peacetime, share of GDP (Economy.armyNorm), where neither the date's figure nor the era's usual share is
   * right: the standing army a state at war on the date keeps through a truce and after the war, with its source. Without
   * it a fighter on the date goes back to the era's share – Saudi Arabia's 7% would fall to 2% in the truce of 2022.
   */
  norm?: number;
  /**
   * The army a general mobilisation brings it to, thousands, with its source, where the era's share of a conscription's
   * classes is not right: an army with no conscription's classes behind it – a volunteer army's reserves and territorials –
   * or one whose conscription has run fewer years than the era's reserves assume (Germany's of 1939, back since 1935). It
   * stands in for the trained reserves the engine counts from a conscription's classes (engine/mobilisation.ts
   * trainedReserves); the classes a war's conscription trains later are not in it.
   */
  trained?: number;
}

/**
 * The revenue of France, Belgium, the Netherlands and Portugal while they held colonies, Britain's debt for 1933 and
 * 1950, and Japan's and West Germany's for 1950 (14% and 18%, read 12 December 2026): the central government's, share of
 * the metropole's own GDP, from the IMF's Public Finances in Modern History (its DataMapper pages,
 * imf.org/external/datamapper/rev@FPP and d@FPP), the date's year – 1913 for 1914. France's of 1939 is not in it and stays
 * a guess.
 */
export const ECONOMY_SEEDS: Record<ScenarioId, Record<string, EconomySeed>> = {
  "1914": {
    germany: { troops: 800, army: 0.04, growth: 3 },
    // Trained: the Army's active and reserve troops, first and second line reservists that were never on active duty
    // included, estimated at 5,962,396 in 1913, of whom some 1.3 million were the peacetime army; the war mobilisation of
    // 1914 brought it to 4.5 million (Imperial Russian Army, Wikipedia, oldid 1382299248). The literacy rule
    // (engine/mobilisation.ts UNTRAINED) reads 6.3 million reservists from its people, more than its books held.
    russia: { troops: 1400, trained: 4562, army: 0.05, growth: 4 },
    france: { troops: 900, army: 0.045, revenue: 0.103, growth: 2 },
    belgium: { revenue: 0.094 },
    netherlands: { revenue: 0.091 },
    portugal: { revenue: 0.076 },
    // Revenue: £198.2 million in 1913–14, Ireland's with it (Hansard, HC Deb 11 May 1914 vol 62 c731W), $0.96 billion at
    // the gold parity of $4.8665 to the pound – 7.9% of the United Kingdom's own output, £2,503 million at market prices
    // (Bank of England, A Millennium of Macroeconomic Data, FRED NGDPMPUKA); the colonies' taxes are theirs.
    // Trained: regulars and reserves "at least on paper" almost 700,000 in August 1914 (British Army during World War I,
    // Wikipedia; Long Long Trail's table has 733,514 men from the United Kingdom in the army that month) – no conscript
    // classes behind them: the rest came as volunteers and, from 1916, conscripts (engine/mobilisation.ts RAISE).
    uk: { troops: 400, trained: 700, army: 0.035, revenue: 0.079, growth: 2 },
    china: { troops: 500, army: 0.03, debt: 0.3, growth: 1 },
    // Trained: 3.35 million men, the first call-up of the reserves and the 1914 recruits with them, gathered after war was
    // declared, against 36,000 officers and 414,000 NCOs and troops in July 1914 (Austro-Hungarian Army, Wikipedia, oldid
    // 1388820879). Its yearly intake was 0.29% of its people against Germany's 0.47% (ibid.): what filled the call were the
    // Ersatz reserve's short-trained men and the Landsturm, which the literacy rule does not count (engine/mobilisation.ts
    // UNTRAINED: 2.0 million).
    "austria-hungary": { troops: 450, trained: 2900, army: 0.03, growth: 2 },
    italy: { troops: 300, army: 0.035, growth: 2 },
    ottoman: { troops: 300, army: 0.05, growth: 1 },
    // Trained: the Army about 200,000 in April 1917, 80,000 of them the National Guard (National Archives, Prologue, fall
    // 1998, "Military Service in World War One") – no conscript classes: the draft of May 1917 raised the rest.
    usa: { troops: 100, trained: 200, army: 0.007, growth: 3 },
    japan: { troops: 250, army: 0.06, growth: 3 },
    // Trained: Serbia mobilised 420,597 men in 1914 and Montenegro about 50,000 (Serbian campaign (1914), Wikipedia, oldid
    // 1380584682, its infobox) – veterans of the Balkan Wars of 1912–13 and every class to 45; the literacy rule
    // (engine/mobilisation.ts UNTRAINED) reads fewer than the 200,000 Serbia starts with, and so no call-up at all.
    serbia: { troops: 200, trained: 421, army: 0.06, debt: 0.5, growth: 2 },
    montenegro: { trained: 50 },
    mexico: { troops: 80 },
    constitutionalists: { troops: 55, army: 0.4, growth: 0.05 },
    zapatistas: { troops: 20, army: 0.3, growth: 0 },
    albania: { troops: 3 },
    "albanian-rebels": { troops: 5, army: 0.5, growth: 0 },
    "northern-epirus": { troops: 5, army: 0.5, growth: 0 },
  },
  // January 1933: the Depression's trough – a quarter of America's workforce and nearly a third of Germany's idle; the Reichswehr held at 100,000.
  "1933": {
    germany: { troops: 100, army: 0.01, revenue: 0.2, unemployment: 30, inflation: -2, growth: 2 },
    usa: { troops: 135, army: 0.012, unemployment: 25, inflation: -5, growth: -2 },
    uk: { troops: 340, army: 0.025, revenue: 0.2, debt: 1.94, unemployment: 21, inflation: -2, growth: 1 },
    france: { troops: 650, army: 0.04, revenue: 0.189, unemployment: 5, inflation: -3, growth: -1 },
    belgium: { revenue: 0.21 },
    netherlands: { revenue: 0.093 },
    portugal: { revenue: 0.089 },
    ussr: { troops: 900, army: 0.06, revenue: 0.4, debt: 0.1, unemployment: 0, growth: 3 },
    italy: { troops: 400, army: 0.05, unemployment: 10, growth: 0 },
    japan: { troops: 300, army: 0.05, inflation: 2, growth: 6 },
    poland: { troops: 300, army: 0.07, unemployment: 15, growth: -2 },
    czechoslovakia: { troops: 150, army: 0.03, unemployment: 15 },
    austria: { troops: 22, army: 0.01, unemployment: 25 },
    spain: { troops: 120, army: 0.03, unemployment: 12 },
    china: { troops: 2000, army: 0.08, debt: 0.3, growth: 0 },
    manchukuo: { troops: 100, army: 0.06 },
    // Iceland kept no army, only the coast guard's two ships [est.].
    iceland: { troops: 0, army: 0.003 },
    "chinese-soviet-republic": { troops: 100, army: 0.4, growth: 0 },
    bolivia: { troops: 60, army: 0.25, growth: -5 },
    paraguay: { troops: 40, army: 0.3 },
    peru: { troops: 20, army: 0.06 },
    colombia: { troops: 15, army: 0.05 },
  },
  "1939": {
    // The Wehrmacht had 4.5 million soldiers when the war began – conscription back only since 1935, after the Versailles
    // years with none, so fewer classes trained than the era's share gives (6.1 million) – and 9 million in 1943 (bpb,
    // Vogel and Lieb, "Die Wehrmacht: Struktur, Entwicklung, Einsatz", 18 November 2025).
    germany: { troops: 2700, trained: 4500, army: 0.23, revenue: 0.3, unemployment: 0.5, growth: 5 },
    ussr: { troops: 2000, army: 0.15, revenue: 0.4, debt: 0.1, unemployment: 0, growth: 4 },
    // The Army: 892,697 regulars and Territorials in September 1939, 1,065,000 on 3 September with the regular reserve of
    // 173,700 called up, and no trained classes behind them – conscription began in May, and the first 34,500 militiamen
    // were still in training (en.wikipedia, "British Army during the Second World War"; "Territorial Army (United
    // Kingdom)").
    uk: { troops: 900, trained: 1065, army: 0.12, revenue: 0.15, unemployment: 6, growth: 3 },
    // Revenue: an estimate – no HTML source gives 1938's (the IMF's series stops at 1937, 10.7%). Its general mobilisation
    // put five million men in uniform, 2,274,000 with the armies and 2,224,000 at home, of whom 700,000 were sent back to
    // work in industry and 250,000 on the land (Vesnier, ONAC Maine-et-Loire, p. 6, in fr.wikipedia "Mobilisation
    // française de 1939", read 12 December 2026): some 3.55 million soldiers. Its universal service trained the classes
    // (engine/army.ts classShare); the men the war economy kept at work the engine does not send back, so the count is
    // the soldiers'.
    france: { troops: 2700, trained: 3548, army: 0.09, revenue: 0.15, debt: 1.3, unemployment: 3, growth: 2 },
    belgium: { revenue: 0.174 },
    // Mobilised on 28 August 1939, all its forces: an army of about 280,000 at home, which held to May 1940 (German invasion
    // of the Netherlands), and the KNIL's regulars in the Indies, about 1,000 officers and 34,000 men (Royal Netherlands East
    // Indies Army; both en.wikipedia, read 12 December 2026) – its trained men, not the era's share of the Indies' people
    // (616,000).
    netherlands: { troops: 315, trained: 315, revenue: 0.101 },
    portugal: { revenue: 0.085 },
    // Trained: a militia army, more than the era's share of a conscription's classes gives – 430,000 soldiers reported on
    // the mobilisation of 2 September 1939, beside 200,000 of the auxiliary service (Library Am Guisanplatz, big.admin.ch,
    // "80 year anniversary of the 1939 mobilisation", read 12 December 2026).
    switzerland: { trained: 430 },
    poland: { troops: 1300, army: 0.08, debt: 0.3, growth: 3 },
    italy: { troops: 1600, army: 0.1, growth: 2 },
    japan: { troops: 1700, army: 0.22, inflation: 6, growth: 4 },
    // Trained: 174,079 enlisted men of the Regular Army, 199,491 of the National Guard and 104,575 Reserve officers in
    // mid-1939, and next to no enlisted reserve – no draft since 1918 (Watson, Chief of Staff: Prewar Plans and
    // Preparations, 1950, ch. VI): the draft of 1940 raised the rest (engine/mobilisation.ts RAISE).
    usa: { troops: 330, trained: 480, army: 0.015, unemployment: 17, growth: 8 },
    // The Dominions' trained reserves: their regulars and part-time militias, no conscript classes behind them – Canada's
    // Permanent Force of 4,169 (March 1939) and Non-Permanent Active Militia of 51,418 (end of 1938) (Canada in World War
    // II, Wikipedia, after Stacey); Australia's "permanent cadre of 3,000 men and 80,000 part-time militiamen"
    // (Australia in World War II, Wikipedia); South Africa's 5,353 regulars and 14,631 of the Active Citizen Force
    // (Military history of South Africa during World War II, Wikipedia); New Zealand's Regular Force of 100 officers and
    // 478 other ranks (McClymont, To Greece, 1959, ch. 1) and some 14,600 Territorials that July, as its papers reported.
    canada: { trained: 56 },
    australia: { trained: 83 },
    "south-africa": { trained: 20 },
    "new-zealand": { trained: 15 },
    // A state that collected little: its budget some 8.8% of GDP in 1936, its best year, and the ports that gave 80% of
    // the customs – over 40% of its revenue – lost by early 1939 (Modern Asian Studies, "Unmaking the Chinese Nationalist
    // State: Administrative Reform among Fiscal Collapse, 1937–1945", as its summary gives them): some 5% [est.]. Its
    // draft follows that reach (engine/mobilisation.ts draftPace). Its army took 40–50% of the budget in the 1930s (A.
    // Tooze, Chartbook #26, 2021; Ch'i, Nationalist China at War, 1982: 40–45% of cash spending) and some 70% at war (a
    // US aid paper, as a search gives it), the budget's rise past its revenue printed: some 6% of GDP [est.: 8.8% times
    // seven tenths], where 25% once stood unsourced – more than Japan spent, from a fifth of its taxes.
    china: { troops: 2500, revenue: 0.05, army: 0.06, debt: 0.3, inflation: 30, growth: -3 },
    // Manchukuo's own army: 111,000 men at its founding in 1932, some 170,000–220,000 by 1945 [est.: between, near the first].
    manchukuo: { troops: 110, army: 0.06 },
    iceland: { troops: 0, army: 0.003 },
    ccp: { troops: 150, army: 0.4, growth: 0.1 },
  },
  "1950": {
    usa: { troops: 1460, army: 0.05, unemployment: 5.3, inflation: 1, growth: 8 },
    ussr: { troops: 2900, army: 0.17, revenue: 0.4, debt: 0.1, unemployment: 0, growth: 8 },
    // Debt: some £26 billion, over twice the year's output.
    uk: { troops: 690, army: 0.066, revenue: 0.33, debt: 2.17, unemployment: 1.5, growth: 3 },
    france: { troops: 600, army: 0.06, revenue: 0.186, inflation: 10, growth: 6 },
    belgium: { revenue: 0.209 },
    netherlands: { revenue: 0.248 },
    // Salazar's budgets were small: a tenth of Portugal's output.
    portugal: { revenue: 0.09 },
    china: { troops: 5000, army: 0.08, debt: 0.05, inflation: 20, growth: 15 },
    taiwan: { troops: 600, army: 0.15, inflation: 50, growth: 5 },
    "north-korea": { troops: 135, army: 0.2, growth: 5 },
    "south-korea": { troops: 98, army: 0.05, inflation: 40, growth: 0 },
    japan: { troops: 10, army: 0.002, debt: 0.14, inflation: 15, growth: 11 },
    "west-germany": { troops: 10, army: 0, debt: 0.18, unemployment: 10, growth: 16 },
    "east-germany": { troops: 50, army: 0.02, growth: 12 },
    yugoslavia: { troops: 400, army: 0.15, growth: 2 },
    india: { troops: 400, army: 0.02, growth: 3 },
    "viet-minh": { troops: 120, army: 0.3, growth: 0 },
    vietnam: { troops: 50, army: 0.08, growth: 0 },
  },
  // October 1957: the Cold War's dearest years in arms, Algeria at war, Europe and Japan growing fast, America sliding into recession.
  "1957": {
    usa: { troops: 2800, army: 0.1, debt: 0.6, unemployment: 4.3, inflation: 3.3, growth: 2 },
    ussr: { troops: 3900, army: 0.13, revenue: 0.4, debt: 0.05, unemployment: 0, growth: 7 },
    uk: { troops: 700, army: 0.07, revenue: 0.32, debt: 1.3, unemployment: 1.4, growth: 2 },
    france: { troops: 1000, army: 0.075, revenue: 0.191, debt: 0.35, inflation: 4, growth: 6 },
    belgium: { revenue: 0.183 },
    netherlands: { revenue: 0.215 },
    portugal: { revenue: 0.104 },
    china: { troops: 2500, army: 0.06, debt: 0.02, growth: 5 },
    taiwan: { troops: 600, army: 0.12, growth: 7 },
    "west-germany": { troops: 120, army: 0.04, debt: 0.2, unemployment: 3.5, growth: 6 },
    "east-germany": { troops: 90, army: 0.03, growth: 7 },
    japan: { troops: 200, army: 0.013, growth: 8 },
    india: { troops: 450, army: 0.02, growth: 4 },
    pakistan: { troops: 200, army: 0.04 },
    egypt: { troops: 100, army: 0.08 },
    israel: { troops: 50, army: 0.08 },
    syria: { troops: 50, army: 0.06 },
    turkey: { troops: 500, army: 0.05 },
    hungary: { troops: 50, army: 0.02, growth: 2 },
    "south-korea": { troops: 650, army: 0.05, inflation: 20, growth: 8 },
    "north-korea": { troops: 350, army: 0.12 },
    "north-vietnam": { troops: 250, army: 0.12 },
    "south-vietnam": { troops: 150, army: 0.08 },
    indonesia: { troops: 200, army: 0.05, inflation: 15 },
    fln: { troops: 40, army: 0.3, growth: 0 },
    "malayan-communists": { troops: 2, army: 0.3, growth: 0 },
    "july-26-movement": { troops: 0.3, army: 0.3, growth: 0 },
  },
  "1964": {
    usa: { troops: 2690, army: 0.085, unemployment: 5.2, inflation: 1.3, growth: 5.8 },
    ussr: { troops: 3300, army: 0.12, revenue: 0.4, debt: 0.05, unemployment: 0, growth: 5 },
    china: { troops: 2900, army: 0.06, debt: 0.02, growth: 15 },
    uk: { troops: 425, army: 0.06, unemployment: 1.7, growth: 5 },
    france: { troops: 600, army: 0.05, growth: 6 },
    "west-germany": { troops: 430, army: 0.045, unemployment: 0.7, growth: 6.7 },
    "east-germany": { troops: 120, army: 0.04, growth: 4 },
    japan: { troops: 246, army: 0.01, growth: 11 },
    "north-vietnam": { troops: 250, army: 0.15, growth: 5 },
    "south-vietnam": { troops: 514, army: 0.12, inflation: 5, growth: 3 },
    "viet-cong": { troops: 100, army: 0.3, growth: 0 },
    laos: { troops: 60, army: 0.15 },
    "pathet-lao": { troops: 20, army: 0.3 },
    india: { troops: 870, army: 0.035, growth: 7 },
    pakistan: { troops: 250, army: 0.045 },
    indonesia: { troops: 350, army: 0.06, inflation: 110, growth: 3 },
    "south-korea": { troops: 600, army: 0.05, inflation: 30, growth: 9 },
    "north-korea": { troops: 370, army: 0.15 },
    taiwan: { troops: 600, army: 0.09, growth: 12 },
    israel: { troops: 50, army: 0.08 },
    egypt: { troops: 180, army: 0.09 },
    cuba: { troops: 100, army: 0.06 },
    portugal: { revenue: 0.119 },
  },
  // October 1973: the long boom's last year – inflation rising everywhere, the Middle East armed as never before (Israel and Egypt at a fifth of GDP).
  "1973": {
    usa: { troops: 2250, army: 0.06, debt: 0.33, unemployment: 4.8, inflation: 6.2, growth: 5.6 },
    ussr: { troops: 4000, army: 0.12, revenue: 0.4, debt: 0.05, unemployment: 0, growth: 4 },
    uk: { troops: 360, army: 0.05, debt: 0.55, unemployment: 2.6, inflation: 9, growth: 6 },
    france: { troops: 500, army: 0.035, debt: 0.2, inflation: 7, growth: 5.5 },
    "west-germany": { troops: 475, army: 0.035, debt: 0.18, unemployment: 1.2, inflation: 7, growth: 4.7 },
    "east-germany": { troops: 140, army: 0.05, growth: 5 },
    japan: { troops: 233, army: 0.009, inflation: 11, growth: 8 },
    china: { troops: 2900, army: 0.07, debt: 0.02, growth: 7 },
    // Israel called up its reserves on the morning of 6 October: some 375,000 under arms within two days.
    israel: { troops: 375, army: 0.3, inflation: 20, growth: 6 },
    egypt: { troops: 300, army: 0.2, inflation: 5 },
    syria: { troops: 130, army: 0.15 },
    iraq: { troops: 100, army: 0.1 },
    jordan: { troops: 70, army: 0.15 },
    "saudi-arabia": { troops: 40, army: 0.08 },
    iran: { troops: 210, army: 0.08, growth: 10 },
    turkey: { troops: 455, army: 0.04 },
    greece: { troops: 160, army: 0.045 },
    "north-vietnam": { troops: 570, army: 0.25, growth: 3 },
    "south-vietnam": { troops: 1100, army: 0.25, inflation: 30, growth: -2 },
    "viet-cong": { troops: 100, army: 0.3, growth: 0 },
    cambodia: { troops: 200, army: 0.4, inflation: 100, growth: -15 },
    "khmer-rouge": { troops: 60, army: 0.4, growth: 0 },
    laos: { troops: 60, army: 0.2 },
    "pathet-lao": { troops: 35, army: 0.3 },
    india: { troops: 950, army: 0.03, inflation: 18, growth: 3 },
    pakistan: { troops: 400, army: 0.06, inflation: 20 },
    "north-korea": { troops: 470, army: 0.15 },
    "south-korea": { troops: 630, army: 0.045, growth: 14 },
    taiwan: { troops: 500, army: 0.08, growth: 12 },
    portugal: { troops: 220, army: 0.07, revenue: 0.203, inflation: 13, growth: 11 },
    mpla: { troops: 5, army: 0.3, growth: 0 },
    frelimo: { troops: 10, army: 0.3, growth: 0 },
    paigc: { troops: 7, army: 0.3, growth: 0 },
    rhodesia: { troops: 10, army: 0.05 },
    zanu: { troops: 2, army: 0.3, growth: 0 },
    ethiopia: { troops: 45, army: 0.03 },
    eplf: { troops: 10, army: 0.3, growth: 0 },
    chile: { troops: 75, army: 0.04, inflation: 500, growth: -5 },
  },
  // December 1979: the second oil shock – inflation in double figures in the West, Iran in revolution, the Soviet Union's growth slowing.
  "1979": {
    usa: { troops: 2030, army: 0.048, debt: 0.32, unemployment: 6, inflation: 11.3, growth: 3.2 },
    ussr: { troops: 4400, army: 0.13, revenue: 0.4, debt: 0.05, unemployment: 0, growth: 2, foreign: 0.02 }, // about $17bn abroad (OECD, BIS)
    uk: { troops: 320, army: 0.047, debt: 0.45, unemployment: 5.3, inflation: 13.4, growth: 3.7 },
    france: { troops: 500, army: 0.039, debt: 0.2, unemployment: 6, inflation: 10.8, growth: 3.2 },
    "west-germany": { troops: 495, army: 0.033, debt: 0.3, unemployment: 3.2, inflation: 4, growth: 4.2 },
    japan: { troops: 240, army: 0.009, debt: 0.4, inflation: 3.6, growth: 5.5 },
    china: { troops: 4300, army: 0.08, debt: 0.02, inflation: 2, growth: 7.6 },
    afghanistan: { troops: 70, army: 0.1, growth: -5 },
    mujahideen: { troops: 40, army: 0.3, growth: 0 },
    iran: { troops: 240, army: 0.06, inflation: 11, growth: -10 },
    iraq: { troops: 220, army: 0.1, growth: 8 },
    israel: { troops: 165, army: 0.24, inflation: 110, growth: 4 },
    egypt: { troops: 395, army: 0.12, inflation: 10, growth: 6, foreign: 0.8 }, // about $15bn abroad (World Bank)
    syria: { troops: 230, army: 0.15 },
    "saudi-arabia": { troops: 45, army: 0.12 },
    turkey: { troops: 566, army: 0.045, inflation: 60, growth: -0.5, foreign: 0.25 }, // about $15bn abroad (World Bank)
    vietnam: { troops: 1000, army: 0.2, growth: -2 },
    cambodia: { troops: 30, army: 0.2, growth: -10 },
    "khmer-rouge": { troops: 30, army: 0.4, growth: 0 },
    india: { troops: 1100, army: 0.03, inflation: 15, growth: -5, foreign: 0.12 }, // about $17bn abroad (World Bank)
    pakistan: { troops: 430, army: 0.06, inflation: 9 },
    "north-korea": { troops: 650, army: 0.15 },
    "south-korea": { troops: 600, army: 0.05, inflation: 18, growth: 7, foreign: 0.35 }, // about $20bn abroad (World Bank)
    taiwan: { troops: 450, army: 0.07, growth: 8 },
    ethiopia: { troops: 250, army: 0.1 },
    eplf: { troops: 20, army: 0.3, growth: 0 },
    somalia: { troops: 50, army: 0.1 },
    angola: { troops: 40, army: 0.15 },
    unita: { troops: 15, army: 0.3, growth: 0 },
    morocco: { troops: 117, army: 0.07, foreign: 0.5 }, // about $8bn abroad (World Bank)
    polisario: { troops: 5, army: 0.3, growth: 0 },
    rhodesia: { troops: 30, army: 0.1, growth: -2 },
    zanu: { troops: 20, army: 0.3, growth: 0 },
    // Debt owed abroad in foreign money, end of 1979, share of GDP, rounded to 0.05 – a calibration: World Bank, World Debt
    // Tables and International Debt Statistics (external debt stocks, % of GNI, DT.DOD.DECT.GN.ZS, 1979–80); for the
    // Comecon states the gross debt in convertible currencies (OECD and BIS, Statistics on External Indebtedness) over GDP
    // at the time. The debt crisis of 1982 grew out of it (the PM's answer of 22 November).
    brazil: { foreign: 0.25 }, // about $55bn
    mexico: { foreign: 0.3 }, // about $40bn
    argentina: { foreign: 0.25 }, // about $19bn
    venezuela: { foreign: 0.35 }, // about $24bn
    chile: { foreign: 0.4 }, // about $9bn
    peru: { foreign: 0.5 }, // about $9bn
    colombia: { foreign: 0.2 }, // about $6bn
    ecuador: { foreign: 0.35 }, // about $4bn
    bolivia: { foreign: 0.6 }, // about $2.5bn
    poland: { foreign: 0.3 }, // about $23bn in convertible currencies
    yugoslavia: { foreign: 0.25 }, // about $15bn
    hungary: { foreign: 0.35 }, // about $7.5bn
    romania: { foreign: 0.15 }, // about $7bn
    "east-germany": { troops: 160, army: 0.06, growth: 4, foreign: 0.1 }, // about $10bn
    bulgaria: { foreign: 0.2 }, // about $4bn
    philippines: { foreign: 0.4 }, // about $13bn
    indonesia: { foreign: 0.3 }, // about $18bn
    algeria: { foreign: 0.45 }, // about $18bn
    nigeria: { foreign: 0.1 }, // about $6bn
  },
  "1991": {
    // The overhang: some 20–25% of GDP, the households' savings the held prices left with nothing to buy (IMF, World Bank,
    // OECD and EBRD, A Study of the Soviet Economy, 1991).
    // Its debt abroad, some $67bn in convertible currencies at the end of 1991 (IMF, World Bank, OECD and EBRD, A Study of
    // the Soviet Economy; Vneshekonombank), which Russia took over whole: a calibration.
    ussr: { gdp: 1000, troops: 3400, army: 0.15, debt: 0.4, inflation: 90, unemployment: 2, growth: -5, overhang: 0.22, foreign: 0.07 },
    usa: { troops: 2000, army: 0.047, debt: 0.6, unemployment: 6.8, inflation: 4.2, growth: 0 },
    japan: { troops: 240, army: 0.01, debt: 0.6, unemployment: 2.1, growth: 3.4 },
    germany: { troops: 450, army: 0.02, debt: 0.4, unemployment: 6, growth: 5 },
    uk: { troops: 300, army: 0.04, debt: 0.33, unemployment: 8.5, inflation: 7.5, growth: -1 },
    france: { troops: 450, army: 0.035, debt: 0.36, unemployment: 9, growth: 1 },
    // The JNA in 1991 (M. Brekalo, I. Lukić and Đ. Jurčević, "Uloga JNA-a u velikosrpskom projektu", Diacovensia 28(4),
    // 2020, pp. 567–590, at p. 569, after Danas of 2 July 1991 and the IISS Military Balance 1990–91): the ground army
    // 138,000 (93,000 of them conscripts), the navy 10,000 (4,400 conscripts), 78,600 officers and NCOs; reserves of
    // 510,000 (ground 440,000, navy 43,000, air force and air defence 27,000); the republics' Territorial Defence
    // 1.5 million, not the JNA's. Under arms 180,000 as before (the paper gives no air force figure, nor whether its
    // cadre is inside the branches); trained, those and the 510,000 reserves.
    yugoslavia: { troops: 180, trained: 690, army: 0.06, inflation: 120, growth: -10, foreign: 0.2 }, // about $16bn abroad (World Bank)
    // The republics that hold their land while still formally Yugoslavia's and Ethiopia's (scenarios/1991.ts), by their
    // forces on the date. Croatia: the National Guard's 8,000 active and 40,000 reserve troops of July 1991
    // (https://en.wikipedia.org/wiki/Croatian_National_Guard). Slovenia: the Territorial Defence's 16,000 at the outset of
    // the Ten-Day War, some 35,000 at its end (https://www.gov.si/en/registries/projects/30-years-of-slovenias-independence/30-years-ago/videos/);
    // the lower figure, the June call-up not counted with the war over. Eritrea: the EPLF's fighters, almost 3% of its some
    // three million people (https://www.africa.upenn.edu/Country_Specific/erit_demob.html).
    croatia: { troops: 48 },
    slovenia: { troops: 16 },
    eritrea: { troops: 90 },
    // The wars of the date beside the republics'. Afghanistan: the republic's forces "up to 170,000 (1991)", the army alone
    // 150,000 in 1990, Dostum's militia 40,000 of them (https://en.wikipedia.org/wiki/Afghan_Civil_War_(1989%E2%80%931992));
    // the mujahideen: none found for the day, an estimate (their attack on Jalalabad in 1989 brought 10,000 men of three
    // parties). Somalia: no figure found for the USC's fighters nor the SNF's, both estimates. Cambodia: the army's main and
    // provincial forces "more than 40,000" in 1987 (https://en.wikipedia.org/wiki/Cambodian_People%27s_Armed_Forces); the
    // three insurgent factions together "between 55,000 and 75,000" combatants, "impossible to gauge with any precision"
    // (the same article), the Khmer Rouge's part an estimate. Angola: the Bicesse Accords were to demobilise "the 152,000
    // active fighters" of the two sides (https://en.wikipedia.org/wiki/Bicesse_Accords), the split an estimate (UNITA 52, the
    // government 100). Rwanda: the 5,000-man army of 1990 "rapidly expanded ... to some 30,000 by 1992"
    // (https://en.wikipedia.org/wiki/Rwandan_Armed_Forces), 15 an estimate between the two.
    afghanistan: { troops: 170 },
    mujahideen: { troops: 100, army: 0.3, growth: 0 },
    somalia: { troops: 25 },
    snf: { troops: 5, army: 0.3, growth: 0 },
    cambodia: { troops: 40 },
    "khmer-rouge": { troops: 35, army: 0.3, growth: 0 },
    angola: { troops: 100 },
    unita: { troops: 52, army: 0.3, growth: 0 },
    rwanda: { troops: 15 },
    // Liberia: the interim government "lacking any troops" (HRW World Report 1992): 2 is an estimate, and the army's remnant
    // in its bases in Monrovia (the AFL) was not under it; the NPFL's fighters none found, an estimate; ECOMOG's some 4,000 (First Liberian Civil War) are an ally's.
    // Mozambique: the government side "123,000" in the infobox of https://en.wikipedia.org/wiki/Mozambican_Civil_War, undated and
    // likely counting allies: an upper bound.
    liberia: { troops: 2 },
    npfl: { troops: 15, army: 0.3, growth: 0 },
    mozambique: { troops: 123 },
    // The Serb autonomous regions in Croatia (scenarios/1991.ts, SAO_SIDES_1991), their police and Territorial Defence, by
    // the same rule as Croatia's: the active and the reserve. SAO Krajina: the Krajina police had about 7,000 men in July
    // 1991 with about 20,000 in reserve (https://sh.wikipedia.org/wiki/Republika_Srpska_Krajina, citing Western
    // researchers); the TO its government made its armed force on 1 August was raised from the same men, its zones formed
    // by the 20th, so it adds no count. A range of 7–27 thousand on the date, the reserve's 27 here. SAO Eastern Slavonia:
    // its TO had about 4,500 men in November 1991 (ICTY, Šešelj, prosecution's final trial brief, IT-03-67:
    // https://ucr.irmct.org/LegalRef/CMSDocStore/Public/English/Notice/NotIndexable/IT-03-67/MSC6804R0000236540.pdf, seen in a
    // search excerpt); under Hadžić since 26 June and still forming, it had fewer on 19 August, and no
    // count of that day nor of its police was found: at most 4.5 thousand on the date, the November count here.
    "sao-krajina": { troops: 27, army: 0.3, growth: 0 },
    "sao-sbws": { troops: 4.5, army: 0.3, growth: 0 },
    india: { troops: 1300, army: 0.03, debt: 0.5, inflation: 13, growth: 1, foreign: 0.3 }, // about $85bn abroad (World Bank)
    iraq: { troops: 400, army: 0.2, inflation: 50, growth: -30 },
    // Debt owed abroad in foreign money, end of 1991, share of GDP, rounded to 0.05 – a calibration: World Bank, World Debt
    // Tables 1992–93 and International Debt Statistics (external debt stocks, % of GNI, DT.DOD.DECT.GN.ZS, 1991); for the
    // former Comecon states the gross debt in convertible currencies over GDP at the time (the PM's answer of 22 November).
    poland: { foreign: 0.65 }, // about $53bn, before the Paris Club's halving
    czechoslovakia: { foreign: 0.25 }, // about $9bn
    hungary: { foreign: 0.65 }, // about $23bn
    bulgaria: { foreign: 0.9 }, // about $12bn, over its GDP of 1990
    romania: { foreign: 0.05 }, // about $2bn, the rest repaid by 1989
    brazil: { foreign: 0.3 }, // about $124bn
    mexico: { foreign: 0.35 }, // about $114bn
    argentina: { foreign: 0.35 }, // about $65bn
    venezuela: { foreign: 0.6 }, // about $34bn
    chile: { foreign: 0.5 }, // about $17bn
    peru: { foreign: 0.6 }, // about $21bn
    colombia: { foreign: 0.4 }, // about $17bn
    ecuador: { foreign: 1 }, // about $12bn
    bolivia: { foreign: 0.75 }, // about $4bn
    indonesia: { foreign: 0.65 }, // about $80bn
    philippines: { foreign: 0.7 }, // about $32bn
    turkey: { foreign: 0.35 }, // about $50bn
    egypt: { foreign: 0.9 }, // about $40bn, after the Paris Club's first relief
    morocco: { foreign: 0.75 }, // about $21bn
    algeria: { foreign: 0.6 }, // about $28bn
    nigeria: { foreign: 1 }, // about $34bn
    china: { troops: 3000, army: 0.03, debt: 0.15, inflation: 3, growth: 9, foreign: 0.15 }, // about $60bn abroad (World Bank)
  },
  "1999": {
    // The Palestinian Authority: "by 1996 … more than 35,000 security officers on its payroll" (https://en.wikipedia.org/wiki/Palestinian_Security_Services).
    palestine: { troops: 35 },
    yugoslavia: { troops: 110, army: 0.06, inflation: 45, unemployment: 27, growth: 2 },
    usa: { troops: 1385, army: 0.03, debt: 0.62, inflation: 2.2, unemployment: 4.2, growth: 4.5 },
    // Debt owed abroad in foreign money, 1999, share of GNI, rounded to 0.05 – as for 1979 and 1991: World Bank,
    // International Debt Statistics (external debt stocks, DT.DOD.DECT.GN.ZS and DT.DOD.DECT.CD, 1999,
    // https://api.worldbank.org, read 30 November 2026). Russia's: 95.7%, $180bn, its GDP in dollars halved by the
    // rouble's fall of August 1998 (67.8% at the end of 1998).
    russia: { troops: 1200, army: 0.03, debt: 0.9, inflation: 85, unemployment: 13, growth: 1, foreign: 0.95 },
    china: { troops: 2500, army: 0.02, inflation: -1.4, growth: 7.6 },
    germany: { troops: 330, army: 0.015, debt: 0.61, unemployment: 10.5, inflation: 0.6, growth: 2 },
    uk: { troops: 212, army: 0.025, debt: 0.43, unemployment: 6, growth: 3 },
    france: { troops: 317, army: 0.027, debt: 0.59, unemployment: 11.5, growth: 3.4 },
    italy: { troops: 265, army: 0.02, debt: 1.13, unemployment: 11.3, growth: 1.6 },
    japan: { troops: 236, army: 0.01, debt: 1.3, inflation: -0.3, growth: 0 },
    india: { troops: 1175, army: 0.03, debt: 0.7, inflation: 5, growth: 6 },
    pakistan: { troops: 590, army: 0.05, growth: 4 },
    ukraine: { troops: 310, army: 0.03, inflation: 22, growth: -0.2 },
    turkey: { troops: 640, army: 0.045, inflation: 65 },
    greece: { troops: 165, army: 0.048 },
    // The South Caucasus in March 1999, active forces as counted for everyone else (the IISS's, not the paramilitary): the
    // World Bank's "Armed forces personnel, total" (MS.MIL.TOTL.P1, from the IISS, paramilitary included) gives Armenia
    // 54,400 and Azerbaijan 87,150 for 1998; less the paramilitary of the 2014 split (4,300 and 15,000, below) that is
    // about 50 and 72 (an estimate). Artsakh's Defence Army: no figure found for 1999; the IISS put it at 18,000 to 20,000
    // and said it stayed there (The Military Balance 2016, Eurasianet, 6 April 2016), ARAG at 18,000–20,000 in 2008
    // (en.wikipedia, Nagorno-Karabakh conflict), so 18 is an estimate.
    armenia: { troops: 50 },
    azerbaijan: { troops: 72 },
    artsakh: { troops: 18 },
    israel: { troops: 175, army: 0.085 },
    iraq: { troops: 430, army: 0.1, inflation: 130, growth: 0 },
    "north-korea": { troops: 1080, army: 0.25, growth: 0 },
    "south-korea": { troops: 690, army: 0.028, growth: 10 },
    taiwan: { troops: 376, army: 0.03 },
    indonesia: { inflation: 20, growth: 0.8 },
    brazil: { inflation: 8, growth: 0.5 },
    argentina: { growth: -3.4, foreign: 0.55 }, // 55.0% of GNI, $152bn abroad (World Bank, as for Russia above)
    croatia: { troops: 60, army: 0.05 },
    "bosnia-and-herzegovina": { troops: 40, army: 0.05 },
    albania: { troops: 50, army: 0.03 },
    macedonia: { troops: 16, army: 0.025 },
    // The KLA in March 1999: 15,000–20,000 (Wikipedia, Kosovo War); western analysts' 35,000, all but 7,000 of them
    // part-time (International Crisis Group, 12 March 1999). Its fighters, no arsenal: a dormant country is given none.
    kosovo: { troops: 15, army: 0.3 },
    montenegro: { troops: 15, army: 0.05 },
    angola: { troops: 100 },
    unita: { troops: 45, army: 0.3, growth: 0 },
    "sri-lanka": { troops: 115 },
    ltte: { troops: 12, army: 0.4, growth: 0 },
    colombia: { troops: 130 },
    farc: { troops: 16, army: 0.4, growth: 0 },
    sudan: { troops: 90 },
    spla: { troops: 25, army: 0.3, growth: 0 },
    "sierra-leone": { troops: 4 },
    ruf: { troops: 20, army: 0.5, growth: 0 },
    // Somalia in 1999: no government and no army since January 1991, the army "disbanded" and its elements "reconstituted as
    // clan militias and irregular regional forces" (https://www.globalsecurity.org/military/world/somalia/military.htm); the
    // Transitional National Government's efforts to raise one after 2000 failed (Al Jazeera's country profile, 7 May 2005:
    // https://www.aljazeera.com/news/2005/5/7/somalia-country-profile). The largest faction, Aideed's Somali National
    // Alliance, "from around 5,000 to 10,000" at its height (https://en.wikipedia.org/wiki/Somali_National_Alliance): 10 an
    // estimate for the militias of the factions in the south (the default was 51; Somaliland's 12).
    somalia: { troops: 10 },
  },
  "2014": {
    ukraine: { troops: 130, army: 0.01, debt: 0.4, inflation: 0.5, unemployment: 7.3, growth: 0 },
    russia: { troops: 845, army: 0.035, debt: 0.13, inflation: 6.5, unemployment: 5.5, growth: 1.3 },
    // Syria in January 2014 (Wikipedia infoboxes, undated unless said): the Syrian Armed Forces "~180,000-182,000" active; the Free Syrian Army 75,000 in mid-2012 and 87,000 in May 2013, the rebels about 100,000 in September 2013,
    // a tenth of them al-Qaida's (UPI); the YPG 76,000 (a 2017 estimate: fewer in 2014, 30 is an estimate); no figure found for ISIL in January 2014 (12 is an estimate).
    syria: { troops: 180 },
    "syrian-opposition": { troops: 90, army: 0.3, growth: 0 },
    isil: { troops: 12, army: 0.3, growth: 0 },
    rojava: { troops: 30, army: 0.3, growth: 0 },
    // Yemen in January 2014: the army "66,700 total, 30,000 soldiers in-theatre" (Wikipedia, Houthi insurgency in Yemen, infobox), split by the revolution of 2011; no figure found for the Houthis (25 is an estimate: enough to take Amran in July).
    yemen: { troops: 67 },
    houthis: { troops: 25, army: 0.3, growth: 0 },
    // Palestine: the Authority's forces in the West Bank, "eight services and nearly 30,000 armed personnel" (The Washington
    // Institute, 2 April 2018, https://www.washingtoninstitute.org/policy-analysis/evolution-palestinian-authority-security-forces);
    // Hamas: "about 17,000 military employees in Gaza, including policemen" in November 2014
    // (https://en.wikipedia.org/wiki/Palestinian_Security_Services).
    palestine: { troops: 30 },
    hamas: { troops: 17, army: 0.3, growth: 0 },
    // Afghanistan in January 2014 (the start-wars draft for Afghanistan, part 3.4, fe5e9190): the security forces' target of 352,000 (CRS, 2 January 2014), the
    // strength on the day not read: 330 an estimate inside it. The Taliban: 60,000, the "tentative estimate" of the Taliban insurgency
    // article's infobox for the whole war, the Haqqani network counted in, Hezb-e Islami and al-Qaeda not; US officials told NBC News of
    // "about 20,000" in 2014 (https://www.nbcnews.com/news/world/numbers-afghanistan-are-not-good-n842651).
    afghanistan: { troops: 330 },
    taliban: { troops: 60, army: 0.3, growth: 0 },
    // Somalia's federal army: 16,780 on the biometric register by the end of August 2015, "20,000-strong" by 2016
    // (https://www.globalsecurity.org/military/world/somalia/personnel.htm), "approximately 22,000" by the Wilson Center
    // (https://www.wilsoncenter.org/blog-post/one-somalia-one-army-building-an-effective-somali-national-security-force,
    // undated), ghost soldiers on the rolls; the strength on the day not read: 15 an estimate below them.
    somalia: { troops: 15 },
    // Al-Shabaab: "about 5,000 members", a UN monitoring group's estimate (VOA, 3 March 2014:
    // https://www.globalsecurity.org/military/library/news/2014/03/mil-140303-voa02.htm); the State Department's "several
    // thousand members, including a small cadre of foreign fighters" (Country Reports on Terrorism 2014:
    // https://www.refworld.org/node/105468).
    "al-shabaab": { troops: 5, army: 0.3, growth: 0 },
    usa: { troops: 1400, army: 0.035, debt: 1.03, inflation: 1.5, unemployment: 6.7, growth: 2 },
    china: { troops: 2300, army: 0.02, debt: 0.4, inflation: 2.5, unemployment: 4.1, growth: 7.5 },
    germany: { troops: 185, army: 0.012, debt: 0.77, inflation: 1.4, unemployment: 5, growth: 0.5 },
    uk: { troops: 160, army: 0.023, debt: 0.85, inflation: 2.5, unemployment: 7.2, growth: 2 },
    france: { troops: 220, army: 0.022, debt: 0.93, inflation: 1, unemployment: 10, growth: 0.5 },
    poland: { troops: 100, army: 0.018, debt: 0.56, inflation: 0.9, unemployment: 10, growth: 1.7 },
    belarus: { troops: 48, army: 0.012, debt: 0.4, inflation: 18, growth: 1 },
    turkey: { troops: 400, army: 0.022, debt: 0.36, inflation: 7.5, growth: 4 },
    // The South Caucasus: Armenia 44,800 and Azerbaijan 66,950 active (IISS; en.wikipedia, Nagorno-Karabakh conflict),
    // the World Bank's totals with the paramilitary 49,100 and 81,950 for 2014; Artsakh's Defence Army 18,000 to 20,000
    // (the IISS, The Military Balance 2016, via Eurasianet, 6 April 2016; ARAG in 2008), counted apart from Armenia's –
    // the two "totaling up to 65,000" (en.wikipedia) – though more than half of it were citizens of Armenia in 2008
    // (Blandy, ibid.).
    armenia: { troops: 45 },
    azerbaijan: { troops: 67 },
    artsakh: { troops: 18 },
    japan: { troops: 247, army: 0.01, debt: 2.4, inflation: 0.4, growth: 1.5 },
    india: { troops: 1325, army: 0.025, debt: 0.67, inflation: 9.5, growth: 6 },
    iran: { troops: 520, army: 0.025, inflation: 35, growth: -1 },
    "north-korea": { troops: 1190, army: 0.2, growth: 1 },
    "south-korea": { troops: 650, army: 0.026, debt: 0.36, growth: 3 },
    "saudi-arabia": { troops: 230, army: 0.09, debt: 0.03, growth: 3 },
  },
  "2022": {
    russia: { troops: 1000, army: 0.04, debt: 0.17, inflation: 9, unemployment: 4, growth: 2 },
    ukraine: { troops: 250, army: 0.04, debt: 0.5, inflation: 10, unemployment: 9, growth: 3 },
    // The South Caucasus after the war of 2020: the World Bank's totals with the paramilitary (from the IISS) are Armenia
    // 47,000 and Azerbaijan 82,000 for 2020, the last year given; less the paramilitary of the 2014 split (4,300 and
    // 15,000) that is about 43 and 67 (an estimate).
    armenia: { troops: 43 },
    azerbaijan: { troops: 67 },
    usa: { troops: 1350, army: 0.035, debt: 1.2, inflation: 7.5, unemployment: 3.8, growth: 2 },
    // Yemen: the Giants Brigades count with the government on the day (Shabwah is its). The Yemeni Armed Forces 66,700 (Wikipedia infobox, undated) with the Giants "20,000 - 30,000" make about 90; the Houthis' own records claim
    // more than 200,000 fighters and a UN estimate of 2024 is 350,000, with the warning that the registers carry reserve and absent names (Al-Monitor, Al Jazeera): 200 is the bottom of the claim; the STC: no count found (an estimate).
    yemen: { troops: 90 },
    houthis: { troops: 200, army: 0.3, growth: 0 },
    // No `norm` for the STC: it publishes no budget and was paid by the UAE; no estimate of its spending as a share of GDP found.
    stc: { troops: 40, army: 0.3, growth: 0 },
    // Syria: no 2022 figure for the army; the SDF's 60,000 to 75,000 (2017), HTS's 7,000 to 10,000 (EUAA 2021), the SNA's 35,000 to 80,000 (EUAA 2021).
    syria: { troops: 150, army: 0.15 },
    sdf: { troops: 60, army: 0.3, growth: 0 },
    hts: { troops: 12, army: 0.3, growth: 0 },
    // Palestine: "nearly 30,000" in the West Bank (The Washington Institute, 2018, as in 2014); Hamas: the Qassam Brigades "20,000
    // to 25,000 members" (the CIA World Factbook, in
    // https://www.aljazeera.com/news/2023/10/26/who-are-qassam-armed-resistance-in-gaza), the bottom taken.
    palestine: { troops: 30 },
    hamas: { troops: 20, army: 0.3, growth: 0 },
    "syrian-national-army": { troops: 40, army: 0.3, growth: 0 },
    // Libya: the LNA "25,000 (2018) / 85,000+ (2020)" (Wikipedia infobox); the Government of National Unity's army has no figure in its article (an estimate).
    libya: { troops: 40, army: 0.3, growth: 0 },
    lna: { troops: 40, army: 0.3, growth: 0 },
    // Somalia's federal army: 24,000 by a senior official's count (Heritage Institute, Structural Impediments to Security,
    // April 2021: https://heritageinstitute.org/wp-content/uploads/2021/04/Structural-Impediments-to-Security-April-10-Final-1.pdf),
    // ghost soldiers on the rolls (16,780 on the biometric register in 2015, as for 2014); the federal and state leaders set a
    // goal of 30,000 or more only in March 2023 (VOA: https://www.globalsecurity.org/military/library/news/2023/03/mil-230319-voa01.htm).
    // 20 an estimate below the official count, as 2014's 15.
    somalia: { troops: 20 },
    // Tigray: the TDF "250,000-270,000" (Wikipedia infobox, its own figure; 250,000 in October 2022) against outside estimates from 100,000, so 150 is the lower middle; the Ethiopian National Defense Force 162,000 active (infobox, 2026);
    // the Eritrean Defence Forces 350,000 with conscripts (infobox), of which only part is in Tigray (an estimate).
    ethiopia: { troops: 150 },
    eritrea: { troops: 150 },
    tigray: { troops: 150, army: 0.3, growth: 0 },
    china: { troops: 2000, army: 0.017, debt: 0.75, inflation: 2, unemployment: 5.5, growth: 4 },
    germany: { troops: 183, army: 0.013, debt: 0.67, inflation: 7, unemployment: 3, growth: 1.5 },
    uk: { troops: 150, army: 0.022, debt: 1, inflation: 8, unemployment: 3.8, growth: 3 },
    france: { troops: 205, army: 0.019, debt: 1.12, inflation: 5, unemployment: 7.3, growth: 2.5 },
    poland: { troops: 115, army: 0.022, debt: 0.5, inflation: 13, growth: 5 },
    belarus: { troops: 48, army: 0.012, debt: 0.4, inflation: 10 },
    turkey: { troops: 355, army: 0.018, debt: 0.4, inflation: 70, growth: 5 },
    india: { troops: 1450, army: 0.025, debt: 0.84, inflation: 6.7, growth: 7 },
    japan: { troops: 247, army: 0.01, debt: 2.6, inflation: 2, growth: 1 },
    iran: { troops: 610, army: 0.025, inflation: 40, growth: 3 },
    israel: { troops: 170, army: 0.045, debt: 0.6, growth: 5 },
    "north-korea": { troops: 1280, army: 0.2, growth: -1 },
    "south-korea": { troops: 500, army: 0.027, debt: 0.5, growth: 2.6 },
    // Its army through the truce: 7.4% of GDP in 2022, $75.0bn (SIPRI Military Expenditure Database; fact sheet April 2023,
    // https://www.sipri.org/sites/default/files/2023-04/2304_fs_milex_2022.pdf).
    "saudi-arabia": { troops: 250, army: 0.07, debt: 0.25, growth: 7, norm: 0.074 },
    taiwan: { troops: 170, army: 0.024, debt: 0.3, growth: 3 },
  },
};

/**
 * Modern countries whose land lay in several states on the interwar dates: Ukraine's in Poland (Galicia, Volhynia),
 * Romania (Northern Bukovina), Czechoslovakia and Hungary (Transcarpathia) and the Soviet Union; Belarus's in Poland and
 * the Soviet Union; Lithuania's Vilnius region in Poland. A province of them takes the figure of the state the era's map
 * puts it in (MapRegion.owner) where that state has one of the Maddison Project's (EUROPE_MADDISON); the Soviet and
 * Lithuanian land keeps its own. One rule of the map, so a province keeps its income when it changes hands. The map of
 * 1938 serves 1933 too, and two pieces read by it, not by the state they lay in, each a figure near the right one:
 * Transcarpathia's west, Hungarian from the Vienna Award of November 1938, reads Hungarian in 1933, when it was
 * Czechoslovakia's (right in 1939); and the west of Kamianets-Podilskyi, in Poland on both dates, reads Romanian on both.
 */
const SPLIT_LANDS = new Set(["UKR", "BLR", "LTU"]);
/** The states of the interwar map whose figure a split land takes, by the code their row in EUROPE_MADDISON is under. */
const HELD_BY: Record<string, string> = { poland: "POL", romania: "ROU", hungary: "HUN", czechoslovakia: "CZE" };

/** GDP per person of a province on a date, in dollars of the day. */
export function provinceIncome(region: Pick<MapRegion, "inc" | "adm0"> & Partial<Pick<MapRegion, "owner">>, era: ScenarioId): number {
  if ((era === "1933" || era === "1939") && region.owner && SPLIT_LANDS.has(region.adm0)) {
    const code = HELD_BY[region.owner];
    const held = code ? PER_CAPITA[code]?.[era] : undefined;
    if (held !== undefined) return held;
  }
  const fixed = PER_CAPITA[region.adm0]?.[era];
  if (fixed !== undefined) return fixed;
  // 1957 lies halfway between the two Cold War dates: their figures' geometric mean, where both have one.
  const [a, b] = [PER_CAPITA[region.adm0]?.["1950"], PER_CAPITA[region.adm0]?.["1964"]];
  if (era === "1957" && a !== undefined && b !== undefined) return Math.round(Math.sqrt(a * b));
  // 1973 and 1979 lie on the path from 1964 to 1991: the geometric mean of the two dates' figures, weighted by the years.
  const between = BETWEEN[era];
  if (between) {
    const [from, to, t] = between;
    const at = (date: ScenarioId) => PER_CAPITA[region.adm0]?.[date] ?? ERAS[date].perCapita(region.inc ?? 3000);
    return Math.round(at(from) ** (1 - t) * at(to) ** t);
  }
  return ERAS[era].perCapita(region.inc ?? 3000);
}

/** The share of GDP a government of the era spent on its people, in a rich country or a poor one. */
export const socialNorm = (era: ScenarioId, rich: boolean) => ERAS[era].social[rich ? 0 : 1];
/** The reserves a state of the era held, as a share of GDP. */
export const reserveNorm = (era: ScenarioId) => ERAS[era].reserves;
/** The debt an era's governments carried as a matter of course, share of GDP: past it a careful minister of the economy runs no deficit (engine/ministers.ts). */
export const debtNorm = (era: ScenarioId) => ERAS[era].debt;
/** The share of its people an era's country could put in uniform at most (Accounts.mobilisable, before the call-up law). */
export const mobiliseNorm = (era: ScenarioId) => ERAS[era].mobilise;
/** The era's usual army budget, a share of output. */
export const armyNorm = (era: ScenarioId) => ERAS[era].army;
/** The army a government raises from so many thousand people and so much output: the era's usual soldiers and army budget, as a new country starts (startingEconomy). */
/**
 * The most the treaties in force let a country keep under arms: soldiers (thousands) and each heavy kind, the least of
 * the demilitarisations it is bound by (Alliance.limits, engine/treatyTerms.ts); null where none binds it. A treaty
 * it has left, or one run out, binds it no more.
 */
export function limitsOn(state: Partial<Pick<GameState, "alliances">>, tag: string): { troops?: number; arms: Partial<Record<WeaponKind, number>> } | null {
  let out: { troops?: number; arms: Partial<Record<WeaponKind, number>> } | null = null;
  for (const a of state.alliances ?? []) {
    const l = a.limits;
    if (!l || l.of !== tag || !a.members.includes(tag)) continue;
    out ??= { arms: {} };
    if (l.troops !== undefined) out.troops = Math.min(out.troops ?? Infinity, l.troops);
    for (const [k, n] of Object.entries(l.arms ?? {}) as [WeaponKind, number][]) out.arms[k] = Math.min(out.arms[k] ?? Infinity, n);
  }
  return out;
}

export const raisedArmy = (people: number, gdp: number, era: ScenarioId) => ({ troops: Math.round(Math.max(0, people) * ERAS[era].troops), army: money(Math.max(0, gdp) * ERAS[era].army) });

/** Today's (2019) income per person above which a country counts as rich, as the starting budget judges it. */
export const RICH_INCOME = 20000;

/**
 * What a country's land is made of, for the rates its budget runs at: its people and how rich they are today, on all its
 * land and on its own soil, and the output (people times income) of its own soil and of its colonies
 * (engine/colonialLand.ts colonyLand). One rule at the start and every turn after it: a colony pays a poor country's
 * taxes, keeps a poor country's army and welfare and owes none of the metropole's debt; the metropole's own figures
 * (ECONOMY_SEEDS), and whether it counts as rich, are its own soil's. Britain in 1939 took a fifth of its output in
 * taxes, India's government a tenth of India's; the shares of the date's figures are Britain's, not the Empire's.
 */
export interface Holdings {
  people: number;
  richness: number;
  homePeople: number;
  homeRichness: number;
  /** Output of its own soil and of its colonies, people (thousands) times dollars a head. */
  home: number;
  colonies: number;
}

export const noHoldings = (): Holdings => ({ people: 0, richness: 0, homePeople: 0, homeRichness: 0, home: 0, colonies: 0 });

/** Counts a province of `n` thousand people into a country's holdings. Mutates `h`. */
export function hold(h: Holdings, p: Pick<MapRegion, "inc" | "adm0">, n: number, colonial: boolean, era: ScenarioId): void {
  const richness = n * (p.inc ?? 3000);
  const value = n * provinceIncome(p, era);
  h.people += n;
  h.richness += richness;
  if (colonial) h.colonies += value;
  else {
    h.home += value;
    h.homePeople += n;
    h.homeRichness += richness;
  }
}

/** The share of a country's output its colonies make, 0–1. */
export const colonialShare = (h: Holdings) => (h.home + h.colonies > 0 ? h.colonies / (h.home + h.colonies) : 0);
/** Whether a country counts as rich: by its own soil's income today, or by all its land's when it has no soil of its own. */
export const richAtHome = (h: Holdings) => (h.homePeople > 0 ? h.homeRichness / h.homePeople : h.people > 0 ? h.richness / h.people : 0) >= RICH_INCOME;
/** A colony's shares of its output on a date: a poor country's taxes and welfare and the era's usual army in peacetime. */
export const colonialRates = (era: ScenarioId) => ({ revenue: ERAS[era].revenue[1], social: ERAS[era].social[1], army: ERAS[era].army });
/**
 * A share of the whole output: the country's own rate on its own soil and a colony's in its colonies, never more than
 * its own – Pakistan's peacetime army of 1957 took less of its output than the era's usual share.
 */
export const withColonies = (own: number, colony: number, h: Holdings) => own + (Math.min(own, colony) - own) * colonialShare(h);
/**
 * Above this share of its output in colonies the blend tells little of the own soil's rate: a point of the whole is four
 * on its own soil, and with its home occupied (the Netherlands of 1940) nothing at all.
 */
export const BLEND_TRUSTED = 0.75;
/**
 * The own soil's rate and the colonies' behind a share of the whole output (withColonies), the colonies' share of it `s`;
 * past BLEND_TRUSTED, `prior` – the rate its own soil started with (ownSoilRates) – rather than the blend's inverse.
 */
export function ownAndColony(share: number, colony: number, s: number, prior?: number): [number, number] {
  if (prior !== undefined && s > BLEND_TRUSTED) return [Math.max(prior, colony), Math.min(prior, colony)];
  const own = s < 0.999 ? (share - colony * s) / (1 - s) : share;
  return own >= colony ? [own, colony] : [share, share];
}
/** A country's debt on a date's start, share of its own soil's GDP, where a figure is held: the seed's own, else Reinhart and Rogoff's (scenarios/publicDebt.ts). */
export const startDebtOf = (era: ScenarioId, tag: string): number | undefined => ECONOMY_SEEDS[era][tag]?.debt ?? START_DEBT[era]?.[tag];
/** The shares of its own soil's output a country starts with on a date: the date's figures, or the era's for a rich or a poor country. */
export function ownSoilRates(era: ScenarioId, tag: string, rich: boolean): { revenue: number; social: number; army: number } {
  const seed = ECONOMY_SEEDS[era][tag];
  return { revenue: seed?.revenue ?? ERAS[era].revenue[rich ? 0 : 1], social: socialNorm(era, rich), army: seed?.army ?? ERAS[era].army };
}
/** The share of GDP a government spends on its people as a matter of course: its own soil's norm and a poor country's in its colonies. */
export const socialNormOf = (era: ScenarioId, h: Holdings) => withColonies(socialNorm(era, richAtHome(h)), socialNorm(era, false), h);

/**
 * States whose figures are the whole state's, the land the colonies' calendar has as their colony with it: they kept
 * one budget for it – Pakistan for its East until 1971, the Federation of Rhodesia and Nyasaland and Rhodesia after it
 * for theirs. Their colonies count as their own soil for the budget's rates (Holdings).
 */
const ONE_BUDGET: ReadonlySet<string> = new Set(["pakistan", "rhodesia"]);

/** The provinces whose output a colony's rates apply to (Holdings): the colonies (colonyLand), the one-budget states' left out. */
/**
 * Land left out of the rule by its modern country: Macau kept a budget of its own and Lisbon took nothing of it; with
 * some 400,000 people at about Portugal's income a head in 1991 ($10,707 by the World Bank, Portugal's $9,030 by the
 * IMF's World Economic Outlook) it made about a
 * twentieth of Portugal's output, counted in Portugal's own figures rather than pulling them down to a colony's.
 */
const ONE_BUDGET_LAND: ReadonlySet<string> = new Set(["MAC"]);

export function budgetColonies(state: Pick<GameState, "regions"> & Partial<Pick<GameState, "colonies" | "date">>, map: Record<string, MapRegion>, colonies: ReadonlySet<string> = colonyLand(state, map)): Set<string> {
  const land = new Set<string>();
  for (const id of colonies) if (!ONE_BUDGET.has(state.regions[id]?.owner ?? "") && !ONE_BUDGET_LAND.has(map[id]?.adm0 ?? "")) land.add(id);
  return land;
}

/** Every country's holdings, by who counts the land (engine/occupation.ts countsFor), colonies by budgetColonies. */
export function holdingsOf(state: Pick<GameState, "regions" | "scenarioId"> & Partial<Pick<GameState, "colonies" | "date">>, map: Record<string, MapRegion>, only?: string): Map<string, Holdings> {
  const colonial = budgetColonies(state, map);
  const out = new Map<string, Holdings>();
  for (const id of Object.keys(state.regions)) {
    const r = state.regions[id];
    const p = map[id];
    const tag = countsFor(r);
    if (!p || (only && tag !== only)) continue;
    const h = out.get(tag) ?? out.set(tag, noHoldings()).get(tag)!;
    hold(h, p, peopleIn(r, p), colonial.has(id), state.scenarioId);
  }
  return out;
}

/** Total spending a year: the army line less its arms money no plant at home could spend (Economy.armsIdle). */
export const spending = (e: Economy) => e.budget.army - Math.min(Math.max(0, e.armsIdle ?? 0), Math.max(0, e.budget.army)) + e.budget.industry + e.budget.social + e.budget.other;
/** Revenue minus spending: negative is a deficit. */
export const balance = (e: Economy) => e.budget.revenue - spending(e);

/**
 * The deficit, a share of GDP, within which a government that decides to rearm pays for more arms and soldiers (the
 * armament policy, engine/policies.ts). Rearmament on credit is history: Germany's Mefo bills paid some 12 billion
 * Reichsmarks of it in 1934–38 outside the budget (en.wikipedia.org/wiki/Mefo_bills), and Britain's Defence Loans Act
 * let it borrow up to £400 million for it over five years from 1937 (HC Deb 18 February 1937, vol. 320, cc1397–413).
 * The army that grows by itself against rivals (engine/mobilisation.ts peaceBuildUp) is paid out of a surplus only.
 */
export const ARMS_DEFICIT = 0.05;

/**
 * Money a government pays outside its budget's lines – a joint project, the Games, warheads, a launch site: from its
 * reserves, the rest borrowed, and counted in the deficit the crises, the economy minister, the panel and prices read
 * (Economy.offBudget, $bn a year over the turn of `years`). Mutates `e`.
 */
export function payOffBudget(e: Economy, cost: number, years: number): void {
  if (!(cost > 0)) return;
  const paid = Math.min(cost, Math.max(0, e.reserves));
  e.reserves = Math.round((e.reserves - paid) * 100) / 100;
  e.debt = Math.round((e.debt + cost - paid) * 100) / 100;
  e.offBudget = money((e.offBudget ?? 0) + aYear(cost, years));
}

/** A turn's cost as $bn a year: spread over a week at least; a turn shorter than a week, its own part of a week's (engine/turnTime.ts). */
const aYear = (cost: number, years: number) => cost / Math.max(turnFloor(1 / 52, years), years);

/**
 * What a contract for arms cost a government over the turn (engine/deals.ts, which moves the money): counted with what it
 * pays outside the budget, and apart, so that what it can still find for arms is not cut twice (armsMoney). `abroad`: paid
 * to a seller abroad, from reserves or on credit; it is in the deficit, but asks for no printing and adds nothing to what is
 * bought at home (Economy.armsAbroad, crises.ts homeDeficit). Mutates `e`.
 */
export function countArmsBill(e: Economy, cost: number, years: number, abroad = false): void {
  if (!(cost > 0)) return;
  e.offBudget = money((e.offBudget ?? 0) + aYear(cost, years));
  e.armsBill = money((e.armsBill ?? 0) + aYear(cost, years));
  if (abroad) e.armsAbroad = money((e.armsAbroad ?? 0) + aYear(cost, years));
}

/** The deficit a government runs, $bn a year: spending past revenue, the interest on its debt and what it paid outside the budget. */
export const deficitOf = (e: Economy, interest: number) => -balance(e) + interest + (e.offBudget ?? 0);
/**
 * The part of it that prices feel, $bn a year: without the arms bought abroad, which its reserves, its lenders or the seller
 * have already paid for (engine/deals.ts settleDeals). Printing that sum too would pay for them twice.
 */
export const homeDeficit = (e: Economy, interest: number) => deficitOf(e, interest) - (e.armsAbroad ?? 0);

/** The holdings of the provinces a country owns as it starts: the map's people, its colonies among them (Holdings). */
export function startingHoldings(provinces: MapRegion[], era: ScenarioId, colonial: ReadonlySet<string> = new Set()): Holdings {
  const h = noHoldings();
  for (const p of provinces) hold(h, p, p.pop ?? 0, colonial.has(p.id), era);
  return h;
}

/** The army in peacetime a country starts with, share of GDP: the date's figure on its own soil, the era's in its colonies. */
export const startingArmyShare = (era: ScenarioId, seed: EconomySeed | undefined, h: Holdings) => withColonies(seed?.army ?? ERAS[era].army, ERAS[era].army, h);

/**
 * A country's starting economy, from the provinces it owns and the scenario's figures; `colonial`, the provinces among
 * them that are its colonies (colonyLand): the date's shares of GDP are its own soil's (Holdings).
 */
export function startingEconomy(provinces: MapRegion[], era: ScenarioId, seed: EconomySeed = {}, colonial: ReadonlySet<string> = new Set()): Economy {
  const e = ERAS[era];
  const h = startingHoldings(provinces, era, colonial);
  const gdp = seed.gdp ?? Math.max(0.05, ((h.home + h.colonies) * 1000) / 1e9);
  // Rich countries tax and spend more on their people.
  const rich = richAtHome(h);
  const revenue = gdp * withColonies(seed.revenue ?? e.revenue[rich ? 0 : 1], colonialRates(era).revenue, h);
  const army = gdp * startingArmyShare(era, seed, h);
  const social = gdp * socialNormOf(era, h);
  const industry = gdp * e.industry;
  // The rest of the budget runs a small deficit, as most governments did; the state's running costs keep their floor
  // however little it collects (OTHER_FLOOR: China's of 1939 collected some 5% of GDP).
  const other = Math.max(revenue * OTHER_OF_REVENUE, gdp * OTHER_FLOOR(era), revenue * 1.03 - army - social - industry);
  // The debt is the metropole's: its own soil's output carries it, the colonies none of it.
  const home = gdp * (1 - colonialShare(h));
  return {
    gdp: money(gdp),
    growth: seed.growth ?? e.trend,
    inflation: seed.inflation ?? e.inflation,
    unemployment: seed.unemployment ?? e.unemployment,
    budget: { revenue: money(revenue), army: money(army), industry: money(industry), social: money(social), other: money(other) },
    debt: money(home * Math.max(seed.debt ?? e.debt, seed.foreign ?? 0)),
    ...(seed.foreign ? { foreignDebt: money(home * seed.foreign) } : {}),
    reserves: money(gdp * e.reserves),
    troops: Math.round(seed.troops ?? h.people * e.troops),
    tradeCut: 0,
    stocks: {},
    ...(seed.overhang ? { overhang: seed.overhang } : {}),
  };
}

/**
 * The countries that are no more: dormant, with no province they own, hold or fight for. A movement in arms, a republic or
 * a state without recognition that stands on its land is dormant too, and is not one of them; nor is a republic still in
 * its union, which wakes with the union's economy (union.ts wakeRepublics); before a game's first union record, any
 * republic of the date's unions.
 */
export function goneCountries(state: Pick<GameState, "countries" | "regions"> & Partial<Pick<GameState, "unions" | "scenarioId">>): Set<string> {
  const gone = new Set(Object.keys(state.countries).filter((tag) => state.countries[tag].dormant));
  if (!gone.size) return gone;
  if (state.unions) for (const u of state.unions) if (!u.end) for (const r of u.republics) if (!r.end) gone.delete(r.tag);
  if (!state.unions && state.scenarioId) for (const r of REPUBLIC_SEEDS[state.scenarioId] ?? []) gone.delete(r.tag);
  for (const r of Object.values(state.regions)) {
    gone.delete(r.owner);
    gone.delete(r.controller);
    if (r.contested) gone.delete(r.contested);
  }
  return gone;
}

const pick = <K extends keyof Economy>(e: Economy, keys: readonly K[]) => Object.fromEntries(keys.filter((k) => e[k] !== undefined).map((k) => [k, e[k]])) as unknown as Pick<Economy, K>;
/** What a country that comes back keeps of its closed books: what it owes and is owed, its treasure, its soldiers, its plants, and what each piece of its land is worth (followLand). */
const OWN_BOOKS = [
  "worth", "earned", "debt", "foreignDebt", "owedBank", "lent", "burnt", "arrears", "defaulted", "defaultYears", "defaults", "lastDefault", "lineFloor", "reserves",
  "troops", "called", "raised", "calledSince", "armyNorm", "stocks", "land", "factories", "extraction", "researchEffort",
] as const satisfies readonly (keyof Economy)[];
/** What goes with the money of the country its land comes from: the level of prices, the taxes' lag behind it, the money its controls hold back and those controls, the flight from it. */
const MONEY_BOOKS = ["prices", "pricesBack", "collected", "taxBase", "untaxed", "overhang", "controls", "controlsKnown", "unbanked", "soft", "memory", "fled", "shock"] as const satisfies readonly (keyof Economy)[];

/**
 * New books for the countries of `gone` that have land again – freed, restored, risen –, once the economies have followed
 * the land. The books of the country that fell closed on its last day (advanceEconomies), at the prices of that day, or of
 * the hyperinflation it fell in; it does not open them again. Its output is what its land brought it (followLand); it goes
 * on in the money of the country most of that land came from, with that country's prices, growth and jobless, its shares of
 * taxes and spending – a colony's at a colony's rates (Holdings; `colonies`, the turn's start's) – and the era's usual army. What it owes and holds and its soldiers are its own. A side of a civil war
 * begun this turn has new books already (civilWar.ts startCivilWar) and is not in `gone`. In place.
 */
export function foundBooks(state: Pick<GameState, "regions"> & Partial<Pick<GameState, "civilWars">>, next: Pick<GameState, "countries" | "regions" | "scenarioId"> & Partial<Pick<GameState, "civilWars">>, map: Record<string, MapRegion>, gone: ReadonlySet<string>, colonies: ReadonlySet<string> = new Set()): void {
  if (!gone.size) return;
  const standing = new Set(Object.values(next.regions).flatMap((r) => [r.owner, r.controller, ...(r.contested ? [r.contested] : [])]));
  const era = next.scenarioId;
  for (const tag of gone) {
    if (!standing.has(tag)) continue;
    const old = next.countries[tag]?.economy;
    if (!old) continue;
    // Whose land it was when the turn began, by its people and their income.
    const given = new Map<string, number>();
    const colonial = new Map<string, number>();
    for (const [id, r] of Object.entries(next.regions)) {
      const p = map[id];
      const was = state.regions[id]?.owner;
      if (!p || !was || (r.owner !== tag && r.controller !== tag && r.contested !== tag)) continue;
      const e = next.countries[was]?.economy;
      // A government in exile keeps no books to take after (advanceEconomies).
      if (was === tag || !e || e.gdp <= 0 || next.countries[was].exile) continue;
      const value = peopleIn(r, p) * provinceIncome(p, era);
      given.set(was, (given.get(was) ?? 0) + value);
      if (colonies.has(id)) colonial.set(was, (colonial.get(was) ?? 0) + value);
    }
    const giver = [...given].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
    const from = giver ? next.countries[giver].economy! : startingEconomy([], era);
    const gdp = money(Math.max(0.05, old.gdp));
    const line = (key: keyof Budget) => money((Math.max(0, from.budget[key]) * gdp) / from.gdp);
    // A colony paid and got a poor country's share, not its metropole's (followLand).
    const part = giver && given.get(giver)! > 0 ? (colonial.get(giver) ?? 0) / given.get(giver)! : 0;
    const poor = colonialRates(era);
    const lined = (key: "revenue" | "social") => money(line(key) * (1 - part) + Math.min(line(key), poor[key] * gdp) * part);
    // The era's usual army, or its own if that is larger, at most what a government that lost land may keep (followLand).
    const army = Math.max(raisedArmy(0, gdp, era).army, Math.min(Math.max(0, old.budget.army), LANDLESS_ARMY * gdp));
    next.countries[tag].economy = {
      gdp,
      growth: from.growth,
      inflation: from.inflation,
      unemployment: from.unemployment,
      tradeCut: 0,
      budget: { revenue: lined("revenue"), army: money(army), industry: line("industry"), social: lined("social"), other: line("other") },
      ...pick(old, OWN_BOOKS),
      ...pick(from, MONEY_BOOKS),
    };
  }
}

/** Gives every country without an economy one, from the land it owns now (new games and older saves). */
export function seedEconomies<T extends Pick<GameState, "countries" | "regions" | "scenarioId"> & Partial<Pick<GameState, "wars" | "date" | "player" | "colonies">>>(state: T, regions: Record<string, MapRegion>): T {
  const missing = Object.keys(state.countries).filter((tag) => !state.countries[tag].economy);
  if (!missing.length) return state;
  const owned = provincesByOwner(state.regions, regions);
  const colonial = budgetColonies(state, regions);
  const countries = { ...state.countries };
  for (const tag of missing) {
    // The debt owed abroad: the seed's own figure, else the World Bank's public external debt (scenarios/externalDebt.ts);
    // all its debt: the seed's own, else Reinhart and Rogoff's (scenarios/publicDebt.ts), else the era's.
    const own = ECONOMY_SEEDS[state.scenarioId][tag];
    const ppg = EXTERNAL_PPG[state.scenarioId]?.[tag];
    const debt = startDebtOf(state.scenarioId, tag);
    const seed = { ...own, ...(own?.foreign === undefined && ppg !== undefined ? { foreign: ppg } : {}), ...(debt !== undefined ? { debt } : {}) };
    // A state without recognition owns nothing its claimant has let go: its economy is the land it holds (scenarios/unrecognised.ts).
    const unrecognised = UNRECOGNISED[state.scenarioId]?.find((u) => u.tag === tag);
    const provinces = owned.get(tag) ?? (unrecognised ? heldOnly(state.regions, regions, tag) : []);
    const economy = startingEconomy(provinces, state.scenarioId, seed, colonial);
    // The share of its budget its patron pays: spending above its own taxes, the patron's money closing the gap (engine/recognition.ts).
    const aid = unrecognised?.aid ?? 0;
    if (aid > 0) {
      const scale = 1 / (1 - Math.min(0.8, aid));
      for (const line of ["army", "industry", "social", "other"] as const) economy.budget[line] = money(economy.budget[line] * scale);
    }
    // Its army in peacetime (Economy.armyNorm): the date's own figure on its own soil and the era's in its colonies, or the
    // era's usual share for one at war on the date, whose figure is a war's – Bolivia's Chaco army took a quarter of its
    // output in 1933; the date's own peacetime share where the data gives it (EconomySeed.norm).
    const norm = seed?.norm ?? (fighting(state, tag) ? ERAS[state.scenarioId].army : startingArmyShare(state.scenarioId, seed, startingHoldings(provinces, state.scenarioId, colonial)));
    // A state in a spell of default on the date's start begins in it (engine/debtLine.ts defaultAtStart), with no haircut:
    // the debt it starts with is the debt it is not paying. Its lenders stay away from the start as after any default.
    const owing = defaultAtStart(tag, state.scenarioId);
    const inDefault = owing ? { defaulted: state.date ?? owing, lastDefault: owing } : {};
    // One just out of a restructuring starts with the debt its lenders agreed to: its line is no lower than that.
    const floor = !owing && economy.gdp > 0 && restructuredBefore(tag, state.scenarioId, DEFAULT_YEARS) ? { lineFloor: economy.debt / economy.gdp } : {};
    countries[tag] = { ...countries[tag], economy: { ...economy, armyNorm: norm, ...inDefault, ...floor } };
  }
  return { ...state, countries };
}

/** A country's army in peacetime, share of GDP (Economy.armyNorm); a save from before it: the date's figure or the era's. */
export const armyNormOf = (e: Economy, era: ScenarioId, tag: string) => e.armyNorm ?? ECONOMY_SEEDS[era][tag]?.norm ?? ECONOMY_SEEDS[era][tag]?.army ?? ERAS[era].army;
/** The era's usual army, share of GDP. */
export const usualArmy = (era: ScenarioId) => ERAS[era].army;

/** Share of a province's output its owner keeps under someone else's occupation, and the share the occupier takes. */
const OWNER_UNDER_OCCUPATION = 0.3;
const OCCUPIER_TAKES = 0.4;

/**
 * Who draws on a province's output: its owner in full; under occupation on a
 * front a part to the owner and a part to the occupier; once the front has
 * left it behind, the captor alone, less than from its own land
 * (engine/occupation.ts). The rest is lost.
 */
export function outputShares(r: RegionState): [string, number][] {
  if (r.controller === r.owner) return [[r.owner, 1]];
  if (heldBehind(r)) return [[r.controller, BEHIND_TAKES]];
  return [[r.owner, OWNER_UNDER_OCCUPATION], [r.controller, OCCUPIER_TAKES]];
}

/** The least output a country's books show, $bn: what one with no land starts with (startingEconomy) and what the loss of all its land leaves (followLand). A floor, not a measure. */
const LEAST_GDP = 0.05;
/** The most the floor's books have grown to since: a country under it may still stand on the floor, one over it does not. */
const FLOOR_GROWN = 4 * LEAST_GDP;
/** Figures kept of a province's worth (Economy.worth). GDP moves by the whole sum and is itself kept to six; only a later move reads the mark, a two-thousandth off at most, and own land back at its old rate reads exactly 1. */
const WORTH_FIGURES = 4;
/**
 * A captor that makes less than this of a province, against what its owner makes of its own land, never counted it: rebels
 * and states that hold land as a date begins have an economy of no land (startingEconomy), hundreds of times below their
 * owner's. Set between those and what countries make of land of the same people and income, which differs a few times.
 */
const UNCOUNTED = 0.05;

/**
 * GDP follows land and people, and land carries its own money. A country's
 * GDP is divided over the land it draws on (outputShares) by people, income
 * and what each province is worth in its books (Economy.worth), which gives
 * the money of a unit of its own land. A province that changes hands leaves
 * each side that drew on it with the money that side drew, and enters the
 * new books at the worth that keeps it: neither side's other land is
 * revalued, so poor land taken and lost again takes away what it brought,
 * and own land lost and won back brings what it took. An annexation carries
 * it whole to the new owner, an occupation leaves a part to the owner and
 * gives a part to the occupier, and people lost to war, famine or flight
 * take their share with them. So the world's GDP moves only by the shares
 * an occupation wastes or gives back and by the people lost, and nobody
 * loses more than it has; a country left with next to no land has books at
 * the floor, of which its land makes only a share (Economy.earned), and the
 * land it lost comes back at that land's rate, not the floor's. While it is held, land grows and shrinks with its
 * holder's economy. (At the average rate of a country's own land and what
 * it had taken, as before 1.0.10, a state that lost its rich land and then
 * the poor land it had captured came back with twice what it had: Germany
 * of 1947 at thirteen times the United States, in one 1939 game.) Taxes
 * follow GDP. A colony's output carries a colony's taxes, welfare and army
 * in peacetime, a poor country's share of it, and the metropole's own soil
 * the rest (Holdings): India leaving takes India's taxes with it, not a
 * share of Britain's. `before` is the start of the turn with the period's
 * natural growth applied; `colonial`, the colonies (colonyLand) before and
 * after the turn; `exiles`, the governments whose budget is their soldiers'
 * pay (advanceEconomies), in exile as the turn began or still;
 * `economies` (already advanced) change in place, except the GDP of
 * countries that did not exist before the turn: those keep their first
 * books (startingEconomy).
 */
export function followLand(
  before: Record<string, RegionState>,
  after: Record<string, RegionState>,
  map: Record<string, MapRegion>,
  era: ScenarioId,
  economies: Record<string, Economy>,
  existed: (tag: string) => boolean,
  colonial: { before: ReadonlySet<string>; after: ReadonlySet<string> } = { before: new Set(), after: new Set() },
  exiles: ReadonlySet<string> = new Set(),
): void {
  const value = (r: RegionState, p: MapRegion) => peopleIn(r, p) * provinceIncome(p, era);
  // The land each country draws on at the start, in units of its own land; `only`, the provinces counted.
  const landOf = (weight: (tag: string, id: string, r: RegionState) => number | undefined, only?: ReadonlySet<string>) => {
    const land = new Map<string, number>();
    for (const [id, r] of Object.entries(before)) {
      const p = map[id];
      if (!p || (only && !only.has(id))) continue;
      for (const [tag, share] of outputShares(r)) {
        const w = weight(tag, id, r);
        if (w !== undefined) land.set(tag, (land.get(tag) ?? 0) + value(r, p) * share * w);
      }
    }
    return land;
  };
  // The share of a country's books its land makes: less than all of them only on the floor (Economy.earned). In a save from
  // before that was kept – its captors keep books and have none of its land marked in them – one down there with next to none
  // of it in its hands has no rate that can be read, now or on a later turn, when this one has marked its captors' land.
  const earning = new Map<string, number>();
  const earns = (tag: string) => {
    const read = earning.get(tag);
    if (read !== undefined) return read;
    const e = economies[tag];
    let share = e?.earned ?? 1;
    if (e && e.earned === undefined && e.gdp <= FLOOR_GROWN) {
      let own = 0;
      let left = 0;
      let known = false;
      let unmarked = false;
      for (const [id, r] of Object.entries(before)) {
        const p = map[id];
        if (!p || r.owner !== tag) continue;
        const v = value(r, p);
        own += v;
        const captor = r.controller !== tag ? economies[r.controller] : undefined;
        if (captor?.worth?.[id] !== undefined) known = true;
        else if (captor) unmarked = true;
        left += v * (outputShares(r).find(([t]) => t === tag)?.[1] ?? 0);
      }
      if (unmarked && !known && left < own * UNCOUNTED) share = e.earned = 0;
    }
    earning.set(tag, share);
    return share;
  };
  const per = (land: ReadonlyMap<string, number>, tag: string) => {
    const b = land.get(tag) ?? 0;
    return b > 0 && economies[tag] ? (economies[tag].gdp * earns(tag)) / b : 0;
  };
  // A holder's land with no mark – a save from before the marks, a date that starts with land occupied – is taken at its
  // owner's rate against the holder's, both read off the land whose worth is known: a weight, not a sum of money.
  const marked = (tag: string, id: string, r: RegionState): number | undefined => economies[tag]?.worth?.[id] ?? (tag === r.owner ? 1 : undefined);
  const known = landOf(marked);
  const worth = (tag: string, id: string, r: RegionState): number => {
    const kept = marked(tag, id, r);
    if (kept !== undefined) return kept;
    const its = per(known, r.owner);
    const ours = per(known, tag);
    return its > 0 && ours > 0 ? its / ours : 1;
  };
  const base = landOf(worth);
  const overseas = landOf(worth, colonial.before);
  const rate = (tag: string) => per(base, tag);
  const delta = new Map<string, number>();
  const add = (tag: string, v: number) => delta.set(tag, (delta.get(tag) ?? 0) + v);
  // The shares of output each country's land carries in taxes, welfare and a peacetime army – on its own soil and in a
  // colony (withColonies): its own soil's the share that leaves the whole what it is, a colony's a poor country's.
  const poor = colonialRates(era);
  type Rates = typeof poor;
  const carried = new Map<string, { home: Rates; colony: Rates } | null>();
  // Whether a country's own soil – held or not – counts as rich (richAtHome), for the rates it started with.
  const richSoil = (tag: string) => {
    let people = 0;
    let richness = 0;
    for (const [id, r] of Object.entries(before)) {
      const p = map[id];
      if (!p || r.owner !== tag || colonial.before.has(id)) continue;
      const n = peopleIn(r, p);
      people += n;
      richness += n * (p.inc ?? 3000);
    }
    return people > 0 && richness / people >= RICH_INCOME;
  };
  const carriedBy = (tag: string) => {
    if (carried.has(tag)) return carried.get(tag)!;
    const e = economies[tag];
    const b = base.get(tag) ?? 0;
    const s = b > 0 ? (overseas.get(tag) ?? 0) / b : 0;
    let rates: { home: Rates; colony: Rates } | null = null;
    if (e) {
      const gdp = Math.max(0.01, e.gdp);
      // Its own soil mostly lost or occupied: the rates it started with, which its own soil pays again when it comes back.
      const prior = s > BLEND_TRUSTED ? ownSoilRates(era, tag, richSoil(tag)) : undefined;
      const [revenue, social, army] = [
        ownAndColony(e.budget.revenue / gdp, poor.revenue, s, prior?.revenue),
        ownAndColony(e.budget.social / gdp, poor.social, s, prior?.social),
        ownAndColony(armyNormOf(e, era, tag), poor.army, s, prior?.army),
      ];
      rates = { home: { revenue: revenue[0], social: social[0], army: army[0] }, colony: { revenue: revenue[1], social: social[1], army: army[1] } };
    }
    carried.set(tag, rates);
    return rates;
  };
  // What each country's taxes, welfare and peacetime army gain and lose with the land, where a colony moves.
  const lines = new Map<string, { revenue: number; social: number; army: number; colony: boolean }>();
  const carry = (tag: string, v: number, isColony: boolean) => {
    const rates = carriedBy(tag);
    if (!rates) return;
    const l = lines.get(tag) ?? lines.set(tag, { revenue: 0, social: 0, army: 0, colony: false }).get(tag)!;
    const r = isColony ? rates.colony : rates.home;
    l.revenue += v * r.revenue;
    l.social += v * r.social;
    l.army += v * r.army;
    if (isColony && v !== 0) l.colony = true;
  };
  // The level of prices the taxes were assessed on over the level now (collection): 1 where no lag is kept.
  const lagOf = (e: Economy) => (e.pricesBack === undefined ? 1 : e.pricesBack / Math.max(1e-9, e.prices ?? 100));
  // What land won brings of its owner's money: the overhang, a share of the output it carries, the level of prices and the
  // taxes' lag behind it, and the share of a deficit no market at home lends yet and how soft its budget is – a union's
  // heirs take its rouble's (Economy.overhang, prices, pricesBack, unbanked, soft, untaxed).
  // Its own land come back weighs with its own.
  const inflow = new Map<string, { value: number; foreign: boolean; overhang: number; prices: number; lag: number; unbanked: number; soft: number; untaxed: number }>();
  // The countries whose land changed hands, not only its people; the money of a unit of each province to mark in a
  // country's books, once every rate is read; and all each country draws on after the turn, with the colonies' part of it.
  const changed = new Set<string>();
  const marks: { tag: string; id: string; unit: number; own: boolean }[] = [];
  const drawn = new Map<string, { land: number; money: number; colonies: number }>();
  for (const [id, r] of Object.entries(after)) {
    const p = map[id];
    const old = before[id];
    if (!p || !old) continue;
    const had = outputShares(old);
    const has = outputShares(r);
    const moved = had.length !== has.length || had.some(([tag, share], i) => has[i][0] !== tag || has[i][1] !== share);
    // The money of a unit of its output in each side's books, and what all of it makes when it changes hands: what its owner
    // makes of it while it draws on it; with the front past it, what its captor does, unless the captor's books never
    // counted it (UNCOUNTED); else its owner's rate.
    const units = new Map(had.map(([tag]) => [tag, worth(tag, id, old) * rate(tag)] as const));
    const its = rate(old.owner);
    const made = Math.max(0, ...[...units].filter(([tag]) => tag !== old.owner).map(([, unit]) => unit));
    const whole = units.get(old.owner) || (made > its * UNCOUNTED ? made : its);
    if (!(whole > 0)) continue;
    const was = new Map(had.map(([tag, share]) => [tag, value(old, p) * share * units.get(tag)!] as const));
    for (const [tag, v] of was) {
      add(tag, -v);
      carry(tag, -v, colonial.before.has(id));
      if (!moved) continue;
      changed.add(tag);
      delete economies[tag]?.worth?.[id];
    }
    for (const [tag, share] of has) {
      // Land that did not change hands stays at what each side makes of it: only its people move its money.
      const unit = moved ? whole : units.get(tag)!;
      const v = value(r, p) * share * unit;
      add(tag, v);
      carry(tag, v, colonial.after.has(id));
      const all = drawn.get(tag) ?? drawn.set(tag, { land: 0, money: 0, colonies: 0 }).get(tag)!;
      all.land += value(r, p) * share;
      all.money += v;
      if (colonial.after.has(id)) all.colonies += v;
      if (moved) changed.add(tag);
      if (moved || marked(tag, id, r) === undefined) marks.push({ tag, id, unit, own: tag === r.owner });
      const won = v - (was.get(tag) ?? 0);
      const from = economies[old.owner];
      if (won <= 0 || !from) continue;
      const f = inflow.get(tag) ?? inflow.set(tag, { value: 0, foreign: false, overhang: 0, prices: 0, lag: 0, unbanked: 0, soft: 0, untaxed: 0 }).get(tag)!;
      f.value += won;
      if (tag !== old.owner) f.foreign = true;
      f.overhang += won * (from.overhang ?? 0);
      f.prices += won * (from.prices ?? 100);
      f.lag += won * lagOf(from);
      f.unbanked += won * (from.unbanked ?? 0);
      f.soft += won * (from.soft ?? 0);
      f.untaxed += won * (from.untaxed ?? 0);
    }
  }
  // Every rate is read from the books as they stood: the marks come first, the GDPs after them. A country that drew on
  // nothing takes the mean of what it gets for its own land's rate: only the ratios between its provinces count.
  for (const { tag, id, unit, own } of marks) {
    const e = economies[tag];
    const all = drawn.get(tag);
    const its = rate(tag) || (all && all.land > 0 ? all.money / all.land : 0);
    if (!e || !(its > 0) || !(unit > 0)) continue;
    const w = Number((unit / its).toPrecision(WORTH_FIGURES));
    // A holder's is written at 1 too: a missing one is read off its owner's rate.
    if (!own || w !== 1) (e.worth ??= {})[id] = w;
  }
  for (const tag of changed) {
    const e = economies[tag];
    if (e?.worth && !Object.keys(e.worth).length) delete e.worth;
  }
  for (const [tag, d] of delta) {
    const e = economies[tag];
    // The people's drift alone is left out under a five-hundredth in a turn; land that changed hands is always booked, however
    // small beside the country: a province is a thousandth of a great power and a tenth of the state it came from.
    if (!e || !existed(tag) || d === 0 || (!changed.has(tag) && Math.abs(d) < e.gdp * 0.002)) continue;
    // The money its land made. One that drew on none has only the floor below, which gives way to what its land brings.
    const held = rate(tag) > 0 ? e.gdp * earns(tag) : 0;
    const gdp = Math.max(LEAST_GDP, held + d);
    if (held + d < LEAST_GDP) e.earned = Number((Math.max(0, held + d) / LEAST_GDP).toPrecision(6));
    else delete e.earned;
    const ratio = gdp / e.gdp;
    const f = inflow.get(tag);
    if (f?.foreign) {
      const all = held + f.value;
      const overhang = ((e.overhang ?? 0) * held + f.overhang) / all;
      if (overhang >= 0.0005) e.overhang = round(overhang, 4);
      else delete e.overhang;
      // The level and the taxes' lag behind it move together, the lag as the share of the taxes it costs each land
      // (collection). The level alone blended, a sound money that took hyperinflated land lost its own taxes to a rise of
      // prices it never had.
      const lag = (lagOf(e) * held + f.lag) / all;
      e.prices = Number((((e.prices ?? 100) * held + f.prices) / all).toPrecision(6));
      if (e.pricesBack !== undefined || lag !== 1) e.pricesBack = Number((e.prices * lag).toPrecision(6));
      const unbanked = ((e.unbanked ?? 0) * held + f.unbanked) / all;
      if (unbanked >= 0.005) e.unbanked = round(unbanked, 3);
      else delete e.unbanked;
      const soft = ((e.soft ?? 0) * held + f.soft) / all;
      if (soft >= 0.005) e.soft = round(soft, 3);
      else delete e.soft;
      const untaxed = ((e.untaxed ?? 0) * held + f.untaxed) / all;
      if (untaxed >= 0.005) e.untaxed = round(untaxed, 3);
      else delete e.untaxed;
    }
    const l = lines.get(tag);
    // What it had of its own when it drew on land: nothing of a budget kept on the floor.
    const kept = e.gdp > 0 ? held / e.gdp : 0;
    const home = ratio > 1 && exiles.has(tag);
    const soil = l?.colony && gdp <= LEAST_GDP ? carriedBy(tag)?.home : undefined;
    e.gdp = money(gdp);
    // The schools, pensions, roads and offices of land lost are no longer paid for, nor those of land won paid by nobody;
    // the army stays what it is, but never more than half of what is left: a government that has lost its land does not
    // borrow for an army it cannot use. Without this a state that lost most of its land kept its whole civil budget on a
    // fraction of its taxes, and printed money for decades.
    for (const line of ["industry", "other"] as const) e.budget[line] = money(e.budget[line] * ratio);
    // A colony won or lost carries its own peacetime army, as it does its taxes; and so does the home that comes back to it.
    if (l?.colony && gdp > LEAST_GDP) e.armyNorm = round(Math.max(0, (armyNormOf(e, era, tag) * held + l.army) / gdp), 4);
    if (home) {
      // Its soil pays and costs again what it did as the game began, its colonies what a poor country's does, and the rest is
      // a first budget's (startingEconomy). Its soldiers' pay scaled to its land would be taxes of several times its output.
      const first = ownSoilRates(era, tag, richSoil(tag));
      const all = drawn.get(tag);
      const part = all && all.money > 0 ? all.colonies / all.money : 0;
      const share = (own: number, colony: number) => own * (1 - part) + Math.min(own, colony) * part;
      const revenue = gdp * share(first.revenue, poor.revenue);
      const social = gdp * share(first.social, poor.social);
      const industry = gdp * ERAS[era].industry;
      e.budget = {
        ...e.budget,
        revenue: money(revenue),
        social: money(social),
        industry: money(industry),
        other: money(Math.max(revenue * OTHER_OF_REVENUE, gdp * OTHER_FLOOR(era), revenue * 1.03 - e.budget.army - social - industry)),
      };
    } else if (l?.colony && gdp > LEAST_GDP) {
      // A colony won or lost: its own taxes and welfare with it (Holdings).
      e.budget.revenue = money(Math.max(0, e.budget.revenue * kept + l.revenue));
      e.budget.social = money(Math.max(0, e.budget.social * kept + l.social));
    } else if (soil) {
      // With the last of its land gone, its shares on the floor are its own soil's, by which that comes back, or what it had
      // raised them to: those of what it held last were its colonies' where its home fell first, and a Belgium freed before
      // its Congo went on at the Congo's.
      e.budget.revenue = money(Math.max(soil.revenue * gdp, e.budget.revenue * ratio));
      e.budget.social = money(Math.max(soil.social * gdp, e.budget.social * ratio));
      e.armyNorm = round(Math.max(soil.army, armyNormOf(e, era, tag)), 4);
    } else {
      e.budget.revenue = money(e.budget.revenue * ratio);
      e.budget.social = money(e.budget.social * ratio);
    }
    if (ratio < 1) e.budget.army = money(Math.min(e.budget.army, LANDLESS_ARMY * gdp));
  }
}

/** The most of its output a government that has lost land keeps spending on its army. */
const LANDLESS_ARMY = 0.5;

/** What a country produces, needs and trades this year, derived from the map and the economies. */
export interface Accounts {
  /** People in the provinces it owns, and in those the front has left behind in its hands, thousands. */
  population: number;
  /** Most it could put in uniform, thousands. */
  mobilisable: number;
  /** The trained reserves a general mobilisation calls up, thousands: from the people of its own soil, colonies and captured land left out, fewer where fewer can read (engine/mobilisation.ts trainedReserves). */
  trained: number;
  /** Most of the people of its own soil, colonies and captured land left out and land whose people resist it at captured land's share (occupation.ts BEHIND_CALL_UP), it could put in uniform, thousands: what it raises for its allies' doors and a total war's footing from (engine/mobilisation.ts alliesGap, totalWarArmy). */
  homeMobilisable: number;
  /**
   * The people of the land it owned at the start and holds still, counted as its people at home are (homeMobilisable's
   * land, before the era's share), thousands, and that land's share of the output of all it owns (province income times
   * people): what a soldier costs is read off its own people's output, not the conquered's (warFooting). Without land of its
   * start (a new state), none: its people at home stand for it.
   */
  soil?: { people: number; share: number };
  /** The share of a draft's usual pace its state can reach, 0–1: its revenue's share of GDP against a rich state's of the era (engine/mobilisation.ts draftPace). */
  reach: number;
  production: Partial<Record<ResourceType, number>>;
  need: Partial<Record<ResourceType, number>>;
  /** Surplus (+) or lack (−) of each resource, $bn a year at the day's prices. */
  trade: Partial<Record<ResourceType, number>>;
  /** $bn a year sold abroad and bought abroad (imports actually obtained). */
  exports: number;
  imports: number;
  /** $bn a year of resources it must buy abroad, before any cut. */
  importNeed: number;
  /** $bn a year of resources cut off with their stores empty: what the economy goes without (gold, a store of value, aside). */
  goneWithout: number;
  /** Resources it goes short of: imports cut and the stores empty (gold aside). */
  shortages: ResourceType[];
  /** The value (people times income) of the land it holds of its own: its resource appetites go with it (Economy.land). */
  held: number;
  /** The world's scale, the same for every country: real units a year per point, and $bn a year per point. */
  world?: WorldScale;
}

export interface WorldScale {
  perPoint: Partial<Record<ResourceType, number>>;
  price: Partial<Record<ResourceType, number>>;
}

/** The resources industry works up, which countries use in the same proportion. */
const METALS: ResourceType[] = ["iron", "copper", "nickel", "tin", "bauxite", "rubber"];

/**
 * How much more (or less) of a resource a country uses than its income,
 * people and own fields suggest, where the difference is large on a start
 * date: China's coal and metals, Korea's heavy industry, the gas of
 * Ukraine and Iran, Britain's thrift with oil before the war. Tuned so the
 * main users come out near their real consumption. "metals" covers iron,
 * copper, nickel, tin, bauxite and rubber.
 */
const USE: Record<ScenarioId, Record<string, Partial<Record<ResourceType | "metals", number>>>> = {
  "1914": {
    usa: { oil: 1.75, iron: 1.7 },
    uk: { oil: 0.45, coal: 0.75 },
    germany: { oil: 0.4, iron: 3 },
    "austria-hungary": { oil: 0.5 },
    france: { oil: 0.3 },
    russia: { coal: 0.6, iron: 0.6 },
    canada: { coal: 1.9 },
    china: { coal: 0.4 },
    italy: { coal: 0.4 },
    belgium: { iron: 3 },
  },
  "1933": {
    usa: { oil: 1.8 },
    uk: { oil: 0.4, iron: 0.6 },
    germany: { oil: 0.35, iron: 1.4 },
    france: { oil: 0.5 },
    italy: { oil: 0.3, coal: 0.5 },
    japan: { oil: 0.6 },
    canada: { oil: 1.5, coal: 1.7 },
    ussr: { iron: 1.5 },
    poland: { coal: 0.75 },
  },
  "1939": {
    usa: { oil: 1.75 },
    uk: { oil: 0.4, iron: 0.6 },
    germany: { oil: 0.35, iron: 1.7 },
    france: { oil: 0.5 },
    italy: { oil: 0.3, coal: 0.5 },
    japan: { oil: 0.6 },
    canada: { oil: 1.5, coal: 1.7 },
    ussr: { iron: 1.7 },
    poland: { coal: 0.75 },
  },
  "1950": {
    usa: { oil: 1.9, iron: 1.6 },
    uk: { oil: 0.5, coal: 0.9 },
    ussr: { oil: 0.6, iron: 1.6 },
    "west-germany": { coal: 1.4, iron: 1.8 },
    china: { coal: 0.5 },
    japan: { oil: 0.3 },
    canada: { oil: 1.5, coal: 1.3 },
  },
  "1957": {
    usa: { oil: 1.75, iron: 1.35 },
    uk: { oil: 0.55, coal: 0.9 },
    ussr: { oil: 0.7, coal: 1.15, iron: 1.8 },
    "west-germany": { coal: 1.3, iron: 1.7 },
    china: { coal: 0.6 },
    japan: { oil: 0.4 },
    canada: { oil: 1.5, coal: 1.2 },
  },
  "1964": {
    usa: { oil: 1.6, iron: 1.1 },
    ussr: { coal: 1.3, iron: 2 },
    japan: { oil: 1.2, iron: 2.5 },
    "west-germany": { coal: 1.2, iron: 1.6 },
    china: { coal: 1.6 },
    uk: { coal: 1.1 },
    canada: { oil: 1.3 },
    france: { coal: 0.8 },
  },
  "1973": {
    usa: { oil: 1.6, iron: 0.8 },
    ussr: { oil: 1.2, gas: 1.2, coal: 1.3, iron: 2.5 },
    japan: { oil: 1.6, iron: 2.5 },
    "west-germany": { coal: 1.1, iron: 1.5 },
    china: { coal: 1.6, iron: 2 },
    uk: { coal: 1 },
    canada: { oil: 1.3 },
    france: { coal: 0.8 },
  },
  "1979": {
    usa: { oil: 1.5, iron: 0.6 },
    ussr: { oil: 1.3, gas: 1.3, coal: 1.3, metals: 2, iron: 3 },
    japan: { oil: 1.4, iron: 2.3 },
    "west-germany": { coal: 1.1, iron: 1.3 },
    china: { coal: 1.6, metals: 2, iron: 2.5 },
    uk: { coal: 0.9 },
    "south-korea": { oil: 1.3, metals: 1.8 },
  },
  "1991": {
    ussr: { oil: 1.6, gas: 1.4, metals: 3, iron: 4.6 },
    china: { coal: 1.6, metals: 3, iron: 4 },
    japan: { gas: 0.4, coal: 0.5 },
    usa: { iron: 0.3, metals: 0.6 },
    uk: { oil: 0.65 },
    "saudi-arabia": { oil: 0.4 },
    australia: { coal: 0.55 },
    yugoslavia: { coal: 2.7 },
    romania: { gas: 2 },
    france: { gas: 0.7 },
    india: { iron: 2.3 },
    "south-korea": { oil: 1.5, metals: 2.5 },
    brazil: { iron: 1.7 },
  },
  "1999": {
    russia: { oil: 1.4, gas: 1.5, metals: 2.5, iron: 3.5 },
    china: { coal: 1.6, metals: 2.8, iron: 3.5 },
    japan: { gas: 0.5, coal: 0.6 },
    usa: { iron: 0.25, metals: 0.55 },
    "south-korea": { oil: 2, metals: 2.3, iron: 2 },
    ukraine: { gas: 3, iron: 8 },
    india: { iron: 2 },
    brazil: { iron: 1.7 },
    uk: { oil: 0.65 },
    yugoslavia: { coal: 2.5 },
  },
  "2014": {
    usa: { iron: 0.15, metals: 0.45 },
    china: { gas: 0.45, coal: 1.45, metals: 2.6, iron: 3 },
    japan: { oil: 1.5, gas: 1.6, iron: 1.3 },
    russia: { oil: 0.7, iron: 1.6 },
    "south-korea": { oil: 2.3, gas: 2, coal: 2.5, metals: 1.8, iron: 2 },
    iran: { gas: 1.8 },
    mexico: { gas: 1.5 },
    "united-arab-emirates": { gas: 1.8 },
    italy: { gas: 2 },
    india: { gas: 0.45 },
    ukraine: { gas: 2.8, iron: 9 },
    belarus: { gas: 10 },
    australia: { coal: 0.35 },
    indonesia: { coal: 0.25 },
    germany: { iron: 0.6 },
  },
  "2022": {
    usa: { coal: 0.5, iron: 0.15, metals: 0.4 },
    china: { coal: 1.35, gas: 0.75, metals: 3, iron: 2.9 },
    india: { coal: 1.5, gas: 0.45 },
    russia: { coal: 0.75, iron: 1.6 },
    "south-korea": { oil: 2.5, gas: 1.9, coal: 2.5, metals: 1.8 },
    indonesia: { coal: 0.3 },
    australia: { coal: 0.3 },
    turkey: { coal: 1.7 },
    vietnam: { coal: 1.8 },
    uk: { oil: 0.7 },
    iran: { gas: 1.7, iron: 2.2 },
    mexico: { gas: 1.7 },
    italy: { gas: 1.9 },
    "united-arab-emirates": { gas: 1.8 },
    ukraine: { gas: 1.8, iron: 8 },
    belarus: { gas: 10 },
    germany: { iron: 0.5 },
  },
};

/**
 * A country's weight in the world's use of a resource, before its people and income. A heavy appetite was the land's
 * that justified it – Ukraine's iron the Donbas's and Kryvyi Rih's steel towns – so its excess over 1 goes with that
 * land: scaled by `kept`, the share of the land's value it held when the books began that it still holds.
 */
function intensity(era: ScenarioId, tag: string, type: ResourceType, kept = 1): number {
  const k = USE[era][tag];
  const factor = k?.[type] ?? (METALS.includes(type) ? k?.metals : undefined) ?? 1;
  return factor > 1 ? 1 + (factor - 1) * clamp(kept, 0, 1) : factor;
}

/** Of the land a country held when its books began (Economy.land), the share it still holds. */
const keptLand = (e: Pick<Economy, "land"> | undefined, a: Pick<Accounts, "held"> | undefined) => (e?.land && a ? clamp(a.held / e.land, 0, 1) : 1);

/** Months of need the stores refill by in a year while the imports come; a cut slows it in proportion. */
const REFILL = 3;

/**
 * Share of a resource's use that stays where it is dug: coal and gas travel
 * badly and their producers burn them at home, oil less so; metals and
 * uranium go wherever industry and reactors are. A country's own fields
 * count even when an enemy holds them, so an occupation leaves the need behind.
 */
const HOME: Partial<Record<ResourceType, number>> = { coal: 0.6, gas: 0.5, oil: 0.25 };

/** Stores are counted in months of need, up to this many. */
export const MAX_STOCK_MONTHS = 12;
/** Months in store before anything is known. */
export const DEFAULT_STOCK_MONTHS = 3;

/**
 * Every country's resources and trade. A province yields its points squared
 * (output on a straight scale), so a country's share of the world's output
 * is close to its real share. The world's output is used by people, more of
 * it the richer they are (the era's `use`), partly where it is dug (`HOME`),
 * and more or less where a country leans on a resource (`USE`); uranium by
 * reactors (engine/energy.ts). What a country produces beyond its need is
 * exported, what it lacks is imported — unless its imports are cut, and then
 * it lives off its stores.
 */
/** Each province's owner on its scenario's first day (provinces.ts startingOwner), read once a scenario: the soil is read every turn. */
const STARTED = new WeakMap<object, Map<string, string>>();
function startedBy(scenario: Parameters<typeof startingOwner>[0], p: MapRegion): string {
  let owners = STARTED.get(scenario);
  if (!owners) STARTED.set(scenario, (owners = new Map()));
  let owner = owners.get(p.id);
  if (owner === undefined) owners.set(p.id, (owner = startingOwner(scenario, p)));
  return owner;
}

export function nationalAccounts(
  state: Pick<GameState, "countries" | "regions" | "scenarioId" | "date"> & Partial<Pick<GameState, "player" | "politics" | "energy" | "wars" | "colonies" | "society" | "variant">>,
  regions: Record<string, MapRegion>,
  // What it raises for its allies' doors comes from its own soil only: past the colonies the save keeps, those the calendar
  // still has (a new game's first turn) and the land it owns far over the sea (engine/colonialLand.ts colonyLand).
  overseas: ReadonlySet<string> = colonyLand(state, regions),
): Map<string, Accounts> {
  const era = ERAS[state.scenarioId];
  const year = yearOf(state.date);
  const out = new Map<string, Accounts>();
  const get = (tag: string) => {
    let a = out.get(tag);
    if (!a) {
      a = { population: 0, mobilisable: 0, trained: 0, homeMobilisable: 0, reach: 1, production: {}, need: {}, trade: {}, exports: 0, imports: 0, importNeed: 0, goneWithout: 0, shortages: [], held: 0 };
      out.set(tag, a);
    }
    return a;
  };
  const world: Partial<Record<ResourceType, number>> = {};
  // Output of the land each country owns, whoever holds it, or holds behind the front until a peace (engine/occupation.ts).
  const owned = new Map<string, Partial<Record<ResourceType, number>>>();
  // People of captured land behind the front: counted as the captor's, few of them called up.
  const captured = new Map<string, number>();
  // A holder that owns no land: the people of all it holds, at the front or behind it, its base (engine/occupation.ts landOwners).
  const landed = landOwners(state.regions);
  const base = new Map<string, number>();
  // How hard each holder works its mines and wells (engine/development.ts): what it digs past the land's own output is
  // counted in the world's too, so the world's need still equals its output.
  const worked = new Map<string, number>();
  for (const [tag, c] of Object.entries(state.countries)) if (c.economy?.extraction) worked.set(tag, extractionOf(c.economy));
  // The people of each country's own soil, colonies and captured land left out, and how many of them read: its reserves.
  const colonial = colonialOf(state, regions).land;
  const own = new Map<string, number>();
  const scenario = getScenario(state.scenarioId, state.variant);
  const soil = new Map<string, { people: number; start: number; all: number }>();
  const home = new Map<string, number>();
  const homeRead = new Map<string, number>();
  const readOf = new Map<string, number>();
  for (const id of Object.keys(state.regions)) {
    const r = state.regions[id];
    const p = regions[id];
    if (!p) continue;
    const by = countsFor(r);
    const n = peopleIn(r, p);
    get(by).population += n;
    // A land whose people resist the state that took it (RegionState.resistance) gives few soldiers, as captured land does,
    // until they come to accept it.
    const foreign = Boolean(r.resistance && r.resistance.of !== by);
    const started = by === r.owner && n > 0 && startedBy(scenario, p) === by;
    if (by === r.owner && n > 0) {
      const s = soil.get(by) ?? soil.set(by, { people: 0, start: 0, all: 0 }).get(by)!;
      const w = n * provinceIncome(p, state.scenarioId);
      s.all += w;
      if (started) s.start += w;
    }
    if (by === r.owner && !colonial.has(id) && n > 0) {
      let l = readOf.get(p.adm0);
      if (l === undefined) readOf.set(p.adm0, (l = literacyAtStart(p, state.scenarioId)));
      home.set(by, (home.get(by) ?? 0) + n);
      homeRead.set(by, (homeRead.get(by) ?? 0) + n * l);
      // Only the land it holds: not a province the enemy holds that the front has not yet left behind (still its own,
      // RegionState.behind unset) – Japan's half of Shandong in 1939 – and of a province the front runs through only the
      // part it holds (RegionState.held is the other side's).
      const kept = r.controller !== by ? 0 : r.contested ? 1 - (r.held ?? DEFAULT_HELD) / 100 : 1;
      if (!overseas.has(id)) own.set(by, (own.get(by) ?? 0) + (foreign ? n * BEHIND_CALL_UP : n) * kept);
      if (!overseas.has(id) && started) soil.get(by)!.people += (foreign ? n * BEHIND_CALL_UP : n) * kept;
    }
    if (by !== r.owner || foreign) captured.set(by, (captured.get(by) ?? 0) + n);
    // Its share of a province the front runs through, either side of it: the Communists' 30% of Hebei in 1939.
    const theirs = r.contested ? (r.held ?? DEFAULT_HELD) / 100 : 0;
    if (!landed.has(r.controller)) base.set(r.controller, (base.get(r.controller) ?? 0) + n * (1 - theirs));
    if (r.contested && !landed.has(r.contested)) base.set(r.contested, (base.get(r.contested) ?? 0) + n * theirs);
    if (r.controller === by) get(by).held += n * provinceIncome(p, state.scenarioId);
    for (const { type, output } of activeResources(p, year)) {
      const held = get(r.controller);
      const amount = linearOutput(output);
      const dug = amount * (worked.get(r.controller) ?? 1);
      held.production[type] = (held.production[type] ?? 0) + dug;
      world[type] = (world[type] ?? 0) + dug;
      const own = owned.get(by) ?? {};
      own[type] = (own[type] ?? 0) + amount;
      owned.set(by, own);
    }
  }
  let worldGdp = 0;
  for (const c of Object.values(state.countries)) worldGdp += c.economy?.gdp ?? 0;
  // Each country's call on the world's output: its people weighted by income per head,
  // its own fields for the part used where it is dug, and how heavily it leans on the resource.
  const weight = new Map<string, number>();
  let weights = 0;
  for (const [tag, c] of Object.entries(state.countries)) {
    const people = out.get(tag)?.population ?? 0;
    if (!c.economy || people <= 0) continue;
    const w = c.economy.gdp ** era.use * people ** (1 - era.use);
    weight.set(tag, w);
    weights += w;
  }
  const callOf = (tag: string, type: ResourceType) => {
    // Uranium by the reactors and bombs (engine/energy.ts): the start date's, moved by the reactors built and lost since.
    if (type === "uranium") return uraniumCall(state, tag);
    const home = HOME[type] ?? 0;
    const total = world[type] ?? 0;
    if (!weights || !total) return 0;
    return intensity(state.scenarioId, tag, type, keptLand(state.countries[tag]?.economy, out.get(tag))) * ((1 - home) * ((weight.get(tag) ?? 0) / weights) + home * ((owned.get(tag)?.[type] ?? 0) / total));
  };
  const calls: Partial<Record<ResourceType, number>> = {};
  for (const [tag, c] of Object.entries(state.countries)) {
    if (!c.economy) continue;
    for (const type of RESOURCE_TYPES) calls[type] = (calls[type] ?? 0) + callOf(tag, type);
  }
  for (const [tag, c] of Object.entries(state.countries)) {
    const a = get(tag);
    // The player's call-up law widens or narrows the reserve; captured land gives few soldiers. A holder that owns no land
    // calls up the people of all it holds at that share – volunteers, no conscription's books: Croatia's 4.8 million
    // give some 120,000, against the 155,772 of its army in mid-January 1992, a state by then (Marijan 2012a, p. 119).
    const callable = landed.has(tag) ? a.population - (captured.get(tag) ?? 0) * (1 - BEHIND_CALL_UP) : (base.get(tag) ?? 0) * BEHIND_CALL_UP;
    a.mobilisable = Math.round(callable * era.mobilise * (tag === state.player ? callUpFactor(state.politics?.laws) : 1));
    const people = home.get(tag) ?? 0;
    const literate = people > 0 ? literacyNow((homeRead.get(tag) ?? 0) / people, Math.max(0, year - Number(state.scenarioId)), state.society?.[tag]?.shift?.literate ?? 0) : 0;
    a.trained = ECONOMY_SEEDS[state.scenarioId][tag]?.trained ?? Math.round(trainedReserves(people, era.mobilise, literate, year, tag));
    a.homeMobilisable = Math.round((own.get(tag) ?? 0) * era.mobilise);
    const s = soil.get(tag);
    if (s && s.people > 0 && s.all > 0) a.soil = { people: s.people, share: s.start / s.all };
    else delete a.soil;
    a.reach = fiscalReach(state, tag);
    if (!c.economy || worldGdp <= 0) continue;
    for (const type of RESOURCE_TYPES) {
      const total = world[type] ?? 0;
      if (!total) continue;
      const call = calls[type] ?? 0;
      const need = call > 0 ? (total * callOf(tag, type)) / call : 0;
      a.need[type] = round(need, 3);
      const price = (worldGdp * era.markets[type]) / total;
      const surplus = (a.production[type] ?? 0) - need;
      a.trade[type] = round(surplus * price, 2);
      if (surplus > 0) a.exports += surplus * price;
      else if (surplus < 0) {
        const lack = -surplus * price;
        const cut = c.economy.tradeCut;
        a.importNeed += lack;
        a.imports += lack * (1 - cut);
        // Short only of what is cut off once the stores are empty, and only of that share: a cut of a tenth costs a little,
        // a blockade a lot. Gold is a store of value, not an input: its lack stops no factory.
        if (cut > 0 && type !== "gold" && (c.economy.stocks[type] ?? DEFAULT_STOCK_MONTHS) <= 0) {
          a.shortages.push(type);
          a.goneWithout += lack * cut;
        }
      }
    }
    a.exports = round(a.exports, 2);
    a.imports = round(a.imports, 2);
    a.importNeed = round(a.importNeed, 2);
    a.goneWithout = round(a.goneWithout, 3);
  }
  // One scale for the world: points as real amounts, and the day's price of a point.
  const price: Partial<Record<ResourceType, number>> = {};
  for (const type of RESOURCE_TYPES) if (world[type] && worldGdp > 0) price[type] = (worldGdp * era.markets[type]) / world[type]!;
  const scale: WorldScale = { perPoint: unitsPerPoint(state.scenarioId, world), price };
  for (const a of out.values()) a.world = scale;
  return out;
}

/** A change the model proposes for one country this turn. */
export interface EconomyChange {
  country: string;
  /** Real growth, % a year over the period. */
  growth?: number;
  inflation?: number;
  unemployment?: number;
  /** New budget levels, $bn a year. */
  revenue?: number;
  army?: number;
  industry?: number;
  social?: number;
  other?: number;
  /** Change in soldiers, thousands: mobilisation up, losses and demobilisation down. */
  troops?: number;
  /** Loans raised (+) or repaid (−) beyond the budget, $bn. */
  borrow?: number;
  /** Share of imports cut off by blockade, sanctions or war, 0–1. */
  tradeCut?: number;
  /** The central bank's credit to loss-making enterprises: held "tight" (none printed) or let run "soft" (Economy.tight). */
  credit?: "tight" | "soft";
  /** If the state defaults this period: the share of its debt written off, % (haircutBounds clamps it). */
  haircut?: number;
  /** Money of its own: a member of a currency zone leaves it (engine/zones.ts). */
  currency?: "own";
}

/**
 * Limits a proposed change to what the country can do: no budget line more than triples in a turn, taxes stay below
 * 70% of GDP. With the era (the game master's answer), the "other" line is cut no lower than half its usual share in
 * one go, nor by more than a quarter at once below it: the state's upkeep is not every order's purse.
 */
/**
 * The share of its output a union's centre may still collect while its core nation's terms stand (engine/republics.ts):
 * the take it had when it accepted them, or for a save from before that was kept, its take now. Undefined without terms.
 * From the PM's review of 16 November (R4b): the ceiling holds where revenue is decided – the budget, the turn's
 * books – not only on the closing figure.
 */
export function dealCeiling(state: Pick<GameState, "countries"> & Partial<Pick<GameState, "unions">>, tag: string): number | undefined {
  const u = state.unions?.find((x) => x.union === tag && x.deal && !x.end);
  const e = state.countries[tag]?.economy;
  if (!u || !e || e.gdp <= 0) return undefined;
  return u.dealTake ?? Math.round((e.budget.revenue / e.gdp) * 10_000) / 10_000;
}

/** The figures an answer sets as new values – the rates and the budget's lines – rather than adds (troops, borrowing). */
const SET_FIGURES = ["growth", "inflation", "unemployment", "revenue", "army", "industry", "social", "other"] as const;

/**
 * The game master's figures on a turn shorter than a week: each it sets moves toward its value by the turn's part of a week of
 * the gap, the limits after that as on any turn. A rate is a year's and the game master restates it every turn, so six hours
 * must not swing it as a week would (PM's decision of 16 November: a putsch on six-hour turns took the Soviet growth from −5%
 * to 0 in its first six hours, and the centre's weakness with it). Rounded as limitChange keeps them – rates to tenths, lines to
 * hundredths – up or down by `dice`, so an hour's step is kept on the average rather than rounded away. A week and longer: the
 * figures as they are.
 */
export function towardOnShortTurn(change: EconomyChange, current: Economy, years: number, dice: (key: string) => number): EconomyChange {
  if (!shortTurn(years)) return change;
  const share = weekShare(years);
  const now: Record<(typeof SET_FIGURES)[number], number> = { growth: current.growth, inflation: current.inflation, unemployment: current.unemployment, ...current.budget };
  const out: EconomyChange = { ...change };
  for (const k of SET_FIGURES) {
    const v = out[k];
    if (v !== undefined) out[k] = roundTurn(now[k] + (v - now[k]) * share, years, dice(k), k === "growth" || k === "inflation" || k === "unemployment" ? 0.1 : 0.01);
  }
  return out;
}

/** The budget's lines: money, all in $bn a year. */
const BUDGET_LINES = ["revenue", "army", "industry", "social", "other"] as const;

/**
 * A budget line a model gave in the wrong unit, back in $bn: 3 for a revenue of 3,000 is three trillion, 40 for one of 0.04
 * is forty million. A player's taxes of $3,000 bn became $3 bn on the next turn that way (GitHub issue 3, 20 November 2026).
 * A figure is read so only when a thousand times more, or less, puts it within a third and three times the line as it stands
 * – the same three times a turn may move a line up (limitChange) – and no order of a turn leaves less than a hundredth of a line.
 * None at all stays none. For a model's answers alone: what the player types is taken as typed.
 */
export function budgetInBillions<T extends Partial<Budget>>(change: T, current: Economy): T {
  const out = { ...change };
  for (const line of BUDGET_LINES) {
    const v = out[line];
    const now = current.budget[line];
    if (!v || !(v > 0) || !(now > 0)) continue;
    const meant = [v * 1000, v / 1000].find((x) => x >= now / 3 && x <= now * 3);
    if (meant !== undefined) (out as Partial<Budget>)[line] = meant;
  }
  return out;
}

export function limitChange(change: EconomyChange, current: Economy, era?: ScenarioId, revenueShare?: number, years?: number): EconomyChange {
  const out: EconomyChange = { country: change.country };
  // What a turn may move: a line to three times itself and three hundredths of GDP, the army by 50,000 (and down to none), borrowing
  // by 30% of GDP (and repaying all the reserves); a turn shorter than a week, its part of a week's either way (engine/turnTime.ts;
  // `years` missing, as a week).
  const share = years === undefined ? 1 : turnFloor(1, years);
  const level = (value: number | undefined, now: number, cap: number) =>
    value === undefined ? undefined : budgetFigure(clamp(value, 0, Math.min(cap, now + (now * 2 + current.gdp * 0.03) * share)));
  if (change.growth !== undefined) out.growth = round(clamp(change.growth, -40, 30));
  if (change.inflation !== undefined) out.inflation = round(clamp(change.inflation, -20, 5000));
  if (change.unemployment !== undefined) out.unemployment = round(clamp(change.unemployment, 0, 60));
  out.revenue = level(change.revenue, current.budget.revenue, current.gdp * Math.min(0.7, revenueShare ?? 0.7));
  out.army = level(change.army, current.budget.army, current.gdp * 0.8);
  out.industry = level(change.industry, current.budget.industry, current.gdp * 0.5);
  out.social = level(change.social, current.budget.social, current.gdp * 0.5);
  out.other = limitOther(level(change.other, current.budget.other, current.gdp * 0.5), current, era);
  if (change.troops !== undefined) out.troops = Math.round(clamp(change.troops, -current.troops * share, 50000 * share));
  if (change.borrow !== undefined) out.borrow = round(clamp(change.borrow, -current.reserves * share, current.gdp * 0.3 * share), 2);
  if (change.tradeCut !== undefined) out.tradeCut = round(clamp(change.tradeCut, 0, 1), 2);
  if (change.credit === "tight" || change.credit === "soft") out.credit = change.credit;
  if (change.currency === "own") out.currency = "own";
  if (change.haircut !== undefined) out.haircut = round(clamp(change.haircut, 0, 100));
  for (const key of Object.keys(out) as (keyof EconomyChange)[]) if (out[key] === undefined) delete out[key];
  return out;
}

/** Share of a budget's army line that pays, feeds and equips the soldiers, so it follows their number. */
const PAY_SHARE = 0.5;
/**
 * The most a turn's call-up multiplies the soldiers the army line pays for: past it a war is paid by its war footing, not
 * by multiplying a line that paid next to no one. Belgium, its army lost under an occupation, multiplied its army line
 * 1,700 times calling up 50,000 men in 1929 and defaulted on it. Germany's call-up of 1914, some four times its army in a
 * month, stays within it.
 */
const PAY_RISE_MAX = 4;
/** Of the people, the share who work or look for work: soldiers called up leave it. */
const WORKFORCE = 0.45;
/** Of a deficit with its interest, the share met from the reserves while they last above their floor; the rest is borrowed. */
const RESERVE_SHARE = 0.25;
/** The band the reserves settle in, as shares of the era's normal holdings: drawn no lower for a deficit, pulled back above it. */
const RESERVE_FLOOR = 0.5;
const RESERVE_CEILING = 2;
/** Of a deficit and interest, the share of GDP a government abroad lets run before it trims, unless its debt is past 90% of GDP. */
const TOLERATED_DEFICIT = 0.03;
/** Prices settle back to no more than this once nothing pushes them, % a year: a date's surge (2022's) does not last forever. */
const CALM_INFLATION = 4;
/**
 * The reserves a government keeps before it defaults, years of imports: it pays its debt from them down to some three
 * months of imports – the IMF's rule of thumb (IMF, Assessing Reserve Adequacy, 2011) – and defaults only below it (the
 * PM's A4 (b), 22 November).
 */
export const IMPORT_COVER = 0.25;
/**
 * Imports of goods and services, share of GDP, the world's on each date: half of its trade (World Bank, World
 * Development Indicators, trade % of GDP, from 1960); before it, near the openness M. Klasing and P. Milionis measured
 * ("Quantifying the evolution of world trade, 1870–1949", Journal of International Economics 92, 2014). The imports a
 * date's governments keep reserves against (IMPORT_COVER).
 */
export const IMPORTS: Record<ScenarioId, number> = {
  "1914": 0.14,
  "1933": 0.09,
  "1939": 0.09,
  "1950": 0.08,
  "1957": 0.11,
  "1964": 0.12,
  "1973": 0.15,
  "1979": 0.19,
  "1991": 0.19,
  "1999": 0.24,
  "2014": 0.29,
  "2022": 0.31,
};
/**
 * The debt a state defaults at, share of its GDP (engine/debtLine.ts): by what it owes abroad, its currency zone and its
 * record, and no lower than the debt a restructuring just before the start left it (Economy.lineFloor). Below the lowest
 * line no state defaults, and the line is not worked out. `rich` is asked only when it is.
 */
export function defaultLineOf(state: Pick<GameState, "scenarioId" | "date">, tag: string, e: Economy, debt: number, zone: boolean, rich: () => boolean): number {
  const own =
    debt > LINE_BOUNDS[0] * e.gdp
      ? lineOf(foreignShare({ tag, zone, rich: rich(), e: { debt, foreignDebt: e.foreignDebt } }), defaultLines({ tag, scenarioId: state.scenarioId, date: state.date, zone, e }))
      : LINE_BOUNDS[1];
  return e.lineFloor !== undefined && !(e.defaults ?? 0) ? Math.max(own, e.lineFloor) : own;
}
/** Years after a default in which lenders lend nothing, for a save from before `defaultYears`. */
export const DEFAULT_YEARS = 3;
/**
 * Years after a default in which lenders lend nothing (a deficit the reserves cannot meet is printed), from its haircut,
 * the share of the debt written off. Cruces and Trebesch's 180 restructurings of 1970–2010 ("Haircuts and the cost of
 * sovereign default", VoxEU, https://cepr.org/voxeu/columns/haircuts-and-cost-sovereign-default): defaulters with mild
 * haircuts "often regain access to new capital just one year after the crisis"; a haircut 30 points deeper halves the
 * yearly chance of coming back; past a 60% haircut, the chance of still being shut out after ten years exceeds a half. A
 * line through those: half a year at a 12.5% haircut, ten at 60%, two more for each ten points past it, within
 * EXCLUSION_BOUNDS. It fits Uruguay's 10% of 2003 (back within the year) and Argentina's 77% of 2005 (13 years against
 * the real eleven, back in 2016, https://en.wikipedia.org/wiki/Argentine_debt_restructuring); the average 37% gives 5.4
 * years, about Ecuador's after its exchange of 2000 (its own haircut not read). Official
 * money shortens it: Greece, written down in 2012 with the EU and the IMF behind it, was back in two years
 * (OFFICIAL_YEARS, engine/funds.ts).
 */
export function exclusionYears(haircut: number): number {
  return Math.round(clamp(0.2 * (haircut * 100) - 2, EXCLUSION_BOUNDS[0], EXCLUSION_BOUNDS[1]) * 10) / 10;
}
/** The bounds of the exclusion: half a year (Uruguay) to fifteen (Argentina's eleven and the tail Cruces and Trebesch found). */
export const EXCLUSION_BOUNDS: [number, number] = [0.5, 15];
/** The most years lenders stay away once official lenders – the IMF, the World Bank, a government – lend to a defaulter: Greece's two. */
export const OFFICIAL_YEARS = 2;
/**
 * The haircut a default may make, the share of the debt written off in present value: Cruces and Trebesch's average is
 * 37%, "some restructurings imply investor losses of only about 10 or 20%, while other cases show haircuts of 50%, or even
 * 90%" – Uruguay's of 2003 10%, Argentina's of 2005 77% (VoxEU above); the bounds keep their usual tenth to three
 * quarters. The deeper the debt past the line it defaults at (engine/debtLine.ts lineOf), the deeper the cut: the middle moves 30 points
 * for each doubling of that overhang – a calibration – and the game master proposes inside 20 points either side of it.
 */
export const HAIRCUT_BOUNDS: [number, number] = [0.1, 0.75];
export function haircutBounds(debt: number, gdp: number, line: number = HOME_LINE.clean): { lo: number; hi: number; mid: number } {
  const overhang = Math.max(1, debt / Math.max(1e-6, line * gdp));
  const mid = clamp(0.37 + 0.3 * Math.log2(overhang), HAIRCUT_BOUNDS[0], HAIRCUT_BOUNDS[1]);
  const r = (v: number) => Math.round(v * 100) / 100;
  return { lo: r(Math.max(HAIRCUT_BOUNDS[0], mid - 0.2)), hi: r(Math.min(HAIRCUT_BOUNDS[1], mid + 0.2)), mid: r(mid) };
}
/** Points a year prices rise while a deficit is printed, for each point of GDP printed, and the most. */
const PRINT_RISE = 0.8;
const PRINT_MAX_RISE = 40;
/** The pull a deficit borrowed puts on prices is bounded: past four points of GDP it approaches this many points. */
const DEFICIT_PULL = 40;
/** The pull on prices of a shortage that cuts off all the resources it must import. */
const SHORTAGE_PULL = 10;
/**
 * A deficit printed pulls prices up by this many points a year for each point of GDP, at a calm level of prices – money
 * is about a quarter of GDP, so a tenth of GDP printed is two-fifths more money – and the more the higher prices already
 * run: people flee money they expect to lose (×1 at calm prices, ×2 at 100%, ×3 at 200%), which is how printing turns
 * into hyperinflation while it lasts.
 */
const PRINT_PULL = 4;
/**
 * The most of its output a year a government can print and still buy with it, share of GDP: the peak of the inflation
 * tax. People flee money the faster the more is printed (PRINT_PULL's multiplier), so past 1/PRINT_PULL (a quarter) prices
 * would have no steady rate at all; just under it they settle near a thousand per cent a year. What a deficit asks past
 * it is not paid – the army and the offices go without (unpaid, below). A calibration of the engine's own formula to
 * Russia's 1992 (the PM's answer of 22 November); the real world's take, some tenth of GDP at most (P. Cagan, 1956), is
 * not the same measure. Printing past the peak, a true hyperinflation, comes only where people have learned to flee the
 * money (Economy.fled, fledNow).
 */
export const SEIGNIORAGE_MAX = 0.22;
/**
 * A hyperinflation is earned (Economy.fled): people who have lived through years of prices running away learn to spend
 * money the day they get it, and a government that still asks past the peak of the inflation tax prints it all the same
 * – it buys no more with it (the unpaid share is still cut), but the money printed runs into prices, which have no steady
 * rate past it (PRINT_PULL). Every hyperinflation of the century came out of such years: Cagan's seven of 1920–46
 * (P. Cagan, "The Monetary Dynamics of Hyperinflation", 1956: prices rising past 50% a month) among them Greece in
 * 1944 and Hungary in 1945–46 (August 1945 to July 1946) after years of war; China's from October 1947 to March 1948
 * (Cagan's definition, NBER w8930) after a decade of war prices. Learned from prices rising past FLED_FROM a year,
 * fully at FLED_FULL – 15% a month, where Dornbusch, Sturzenegger and Wolf (Brookings Papers 1990:2) begin "extreme
 * inflation" – in about FLED_LEARN. Forgotten slowly, and only once prices have calmed:
 * - Lived inflation weighs on what people expect for decades: in Malmendier and Nagel's estimate ("Learning from
 *   Inflation Experiences", QJE 131(1), 2016, pp. 53–87) the weights fall about linearly back to a person's birth, so for an
 *   adult of some forty-five the prices of twenty years back count half as much as this year's – FLED_FORGET, the half-life.
 * - Nothing is forgotten inside the band of inertia: the money fled from comes back only once inflation falls below the
 *   band's lower edge (Guidotti and Rodríguez, "Dollarization in Latin America: Gresham's Law in Reverse?", IMF Staff
 *   Papers 39(3), 1992, pp. 518–544) – here FLIGHT_FROM, where people stop spending money at once.
 */
const FLED_FROM = 100;
const FLED_FULL = 435;
const FLED_LEARN = 1;
const FLED_FORGET = 20;
/** How far people have learned to flee money after a turn of `years` at `inflation` % a year (Economy.fled). */
export function fledNow(was: number, inflation: number, years: number): number {
  const target = clamp((Math.log1p(Math.max(0, inflation) / 100) - Math.log1p(FLED_FROM / 100)) / (Math.log1p(FLED_FULL / 100) - Math.log1p(FLED_FROM / 100)), 0, 1);
  const forgets = inflation < FLIGHT_FROM;
  const now = target > was ? was + (target - was) * (1 - Math.exp(-years / FLED_LEARN)) : forgets ? Math.max(target, was * 0.5 ** (years / FLED_FORGET)) : was;
  return now < 0.01 ? 0 : round(now, 3);
}

/**
 * When a government the engine plays can no longer pay for more soldiers (the PM's W2, 23 November): it prints at the
 * peak of the inflation tax (CALL_UP_PRINTING of SEIGNIORAGE_MAX), or its prices rise past CALL_UP_INFLATION a year.
 * It calls up no more then, unless the war is for its existence: the enemy holds more than CALL_UP_EXISTENTIAL of its
 * people (crises.ts occupiedShare) or its capital.
 */
const CALL_UP_PRINTING = 0.9;
const CALL_UP_INFLATION = 100;
const CALL_UP_EXISTENTIAL = 100 / 3;

/** Whether a government cannot pay for more soldiers and its war is not one for its existence (CALL_UP_PRINTING). */
export function cannotPayCallUp(state: Pick<GameState, "regions">, tag: string, e: Pick<Economy, "printed" | "inflation">, map: Record<string, MapRegion> | null): boolean {
  if ((e.printed ?? 0) < CALL_UP_PRINTING * SEIGNIORAGE_MAX && e.inflation <= CALL_UP_INFLATION) return false;
  if (!map) return true;
  if (occupiedShare(state, tag, map) > CALL_UP_EXISTENTIAL) return false;
  const capital = capitalOf(state, tag, map).id;
  return !(capital && state.regions[capital] && state.regions[capital].controller !== tag);
}
/**
 * The money people keep at free prices, share of GDP: freed, the overhang (Economy.overhang) is spent and prices rise until
 * what people keep buys the goods – a jump of the overhang let out over this. A tenth: the Soviet overhang the joint study
 * measured, some 20–25% of GDP, let out at once comes to Russia's January 1992 (+245% in a month).
 */
const MONEY_KEPT = 0.1;
/**
 * What the jump costs people: savings burnt, a one-off push of unrest, points for each e-fold of prices (+170%), at most
 * JUMP_UNREST_MAX – bounded, so a reform that ends the queues can still save a failing state (the PM's answer of 19 November).
 */
const JUMP_UNREST = 6;
const JUMP_UNREST_MAX = 10;

/** What the black market asks over a plan's held prices while an overhang stands, share: the jump a freeing would let out. */
export const blackMarketPremium = (overhang: number | undefined) => Math.max(0, overhang ?? 0) / MONEY_KEPT;
/** The part of a year whose rise people read into a freeing's jump of prices (the jump remembered): a calibration, a third. */
const JUMP_MEMORY = 1 / 3;
/**
 * A remembered jump is expectations (T. Sargent, "The Ends of Four Big Inflations", 1982): once the budget prints nothing
 * and its deficit is closed, people stop expecting prices to go on rising and the rate falls to its causes within weeks.
 * The rate's excess over its causes (in log terms) halves in MEMORY_HALF of a year. Calibrated to Poland's 1990 – 80% in
 * January, 24% in February, 4% in March, the budget in surplus (GUS): the month after the jump's turn carries about a
 * quarter of its excess. The PM's answer of 22 November.
 */
const MEMORY_HALF = 0.5 / 12;
/** A deficit closed, share of GDP: no more than this, the budget prints next to nothing (MEMORY_HALF). */
const DEFICIT_CLOSED = 0.01;

/**
 * An administrative rise of prices: a party regime with acute queues raises the prices it still sets in one step instead of
 * freeing them (engine/policies.ts) – the Soviet Union's meat and butter by 25–30% in June 1962, Poland's food in December
 * 1970 and the 60% planned in June 1976 (withdrawn the next day after Radom and Ursus), and again in July 1980. The rise
 * takes ADMIN_SHARE of the overhang over the money people keep (MONEY_KEPT), between ADMIN_MIN and ADMIN_MAX of the level
 * of prices, and the overhang is less by what it took. Its jump is not remembered: the state still sets the prices. The
 * PM's answer of 22 November: consumer prices +20–60%; ADMIN_SHARE is a calibration.
 */
const ADMIN_SHARE = 0.2;
const ADMIN_MIN = 0.2;
const ADMIN_MAX = 0.6;

/** The rise of the level of prices an administrative rise makes, share (ADMIN_SHARE): none without an overhang. */
export function adminRise(overhang: number | undefined): number {
  const o = Math.max(0, overhang ?? 0);
  return o > 0 ? Math.round(clamp((ADMIN_SHARE * o) / MONEY_KEPT, ADMIN_MIN, Math.min(ADMIN_MAX, o / MONEY_KEPT)) * 1000) / 1000 : 0;
}

/**
 * How fast a market to borrow in grows once a plan is gone: the share of the deficit it cannot borrow at home halves in
 * UNBANKED_HALF years. What counts is the market's depth, not its first issue: Russia sold its first treasury bills (GKO)
 * in May 1993, but they covered a small part of the deficit in 1993–94; the central bank printed most of it until the law
 * of April 1995 forbade its direct credits to the budget, and Ukraine's printed its deficit until 1995–96 (the PM's A4
 * round 4, 23 November).
 */
const UNBANKED_HALF = 2.5;

/**
 * Controls over prices in a war (Economy.controls): price ceilings, rationing and subsidies hold down the war's pull on
 * prices – its borrowed and printed deficit, the trade it lost, the goods gone short – and what is printed into the held
 * prices stays with people who find nothing to buy (the overhang). Who can hold them is read off the state, from the US
 * Bureau of Labor Statistics' survey of the war (Wartime Prices, Price Control, and Rationing in Foreign Countries,
 * Bulletin 851, 1945, https://fraser.stlouisfed.org/title/wartime-prices-price-control-rationing-foreign-countries-4317):
 * - a state's reach over its markets, by its income at home (homeIncomes) – a stand-in for the offices, records and
 *   shops that a government can rule prices through: none at Italy's of 1939 (0.378 of America's, EUROPE_MADDISON),
 *   whose committees and rationing failed – the cost of living of 50 cities from 102 in 1939 to 162 by June 1942 – or
 *   below, as in Japan (0.23), where "government efforts at control of supplies and prices had not been successful",
 *   Greece (0.31) and China; in full from Germany's of 1939 (0.696), whose price stop held, as Britain's (0.815) and
 *   America's did – Britain's official cost of living rose 31.6% from August 1939 to June 1945 while wholesale prices
 *   rose 73.4%. In the Great War the same line gives Germany a third of the reach (0.488 in 1914), France and Austria a
 *   quarter (0.459, 0.456), Britain all of it (0.716), Italy (0.306) and Russia (0.259) none: Germany's maximum prices
 *   held its official index while its black markets grew, Britain's food controls held from 1917, Vienna went hungry
 *   and Russia's fixed grain prices of 1916 emptied its towns' markets;
 * - how hard it enforces them, by its regime: CONTROL_HOLD of the pull where elections can be lost, CONTROL_HOLD_RULED
 *   where they cannot – Germany's price stop of 16 October 1936 was "rigorously enforced throughout the war", 3,975
 *   Berlin shopkeepers convicted in March 1941 alone, its official index rising "relatively slight[ly]";
 * - and only where its government still rules: the share of its people an enemy holds is out of its reach (France's
 *   cost of living stood at 260 at the end of 1943 against 100 in August 1939).
 * The two holds are calibrations of the engine's 1939 start (historical mode, seed ch1) to two of those figures, both
 * official indices – the black markets' prices, which the ceilings held down only on paper, are not the engine's:
 * CONTROL_HOLD to Britain's cost of living, +31.6% from August 1939 to June 1945 (the engine read +25% at 0.85),
 * CONTROL_HOLD_RULED to Germany's, 104.5 in December 1941 against 100 in August 1939 (Bulletin 851, table 1; the engine
 * read +11% at 0.95). A ceiling holds every price, so the calm drift too. America's rise, +28% from August 1939 to
 * January 1945 (BLS consumer price index), is read low: some 10% of it came in 1941, before it was at war or had
 * ceilings – the pull of rearmament and Lend-Lease in a country at peace, which the engine does not read.
 * Controls over a whole market are learned at war (controlsKnownNow): the First World War's began with maximum prices for
 * some goods – Germany's for bread grain from 28 October 1914, its bread cards from January 1915 – and grew towards the
 * food of all: Germany's War Food Office of May 1916, Britain's Ministry of Food of December 1916, its rationing of sugar
 * from January 1918 and of meat and fats by April. They never reached the general ceilings of the Second (H. Rockoff,
 * "Price and Wage Controls in Four Wartime Periods", Journal of Economic History 41, 1981), whose governments began from
 * what the First had taught them – Britain's Food (Defence Plans) Department of 1936 drew up its ministry and ration
 * books before the war. CONTROL_LEARN, the half of a market learned in three years of war, reads that path: some two
 * fifths by the end of 1916, as the food offices came, three fifths by the armistice, Britain's foods rationed but not
 * its clothes or rents.
 * Controls take hold within months (CONTROL_TAKE): Britain's Prices of Goods Act of 16 November 1939, ten weeks into the
 * war; America's General Maximum Price Regulation of 28 April 1942, under five months after Pearl Harbor. After the
 * peace a government lifts them as fast as the prices they let out allow (LIFT_JUMP) and keeps rationing while goods
 * are short: with little money held America lifted nearly all by November 1946, its prices up 8.3% in 1946 and 14.4%
 * in 1947 (BLS consumer price index, annual averages 19.5 and 22.3 against 18.0 in 1945); Britain, its overhang and
 * its shortage of dollars large, rationed to 1954; Western Germany kept its stop until the reform of June 1948. The lifting lets the overhang out as a freeing does (MONEY_KEPT) – Britain's prices rose by some two fifths
 * from 1945 to 1951. A money reform that cancels the overhang (Germany's of 20 June 1948) is not modelled.
 */
export const CONTROL_REACH: [number, number] = [0.378, 0.696];
export const CONTROL_HOLD = 0.81;
export const CONTROL_HOLD_RULED = 0.97;
export const CONTROL_LEARN = 3;
const CONTROL_TAKE = 0.25;
/** Starts before any state had run controls over a whole market: their governments learn them in their wars. */
const CONTROLS_UNKNOWN_AT: ScenarioId[] = ["1914"];
/** How much of a whole market a government knows how to hold after `years`: learned at war, half the rest in CONTROL_LEARN; kept in peace. */
export function controlsKnownNow(was: number, atWar: boolean, years: number): number {
  const w = clamp(was, 0, 1);
  return atWar ? round(1 - (1 - w) * 0.5 ** (Math.max(0, years) / CONTROL_LEARN), 3) : w;
}
/**
 * Price stops in force in peace, [from, to]: Germany's of 16 October 1936, "rigorously enforced" (Bulletin 851), kept in
 * the Western zones until the currency reform of 20 June 1948, when Erhard freed most prices
 * (en.wikipedia.org/wiki/Deutsche_Mark#Introduction). A state under one holds its prices as at war, from its first turn.
 */
const PRICE_STOPS: Record<string, [string, string]> = { germany: ["1936-10-16", "1948-06-20"] };
const priceStop = (tag: string, date: string) => Boolean(PRICE_STOPS[tag] && date >= PRICE_STOPS[tag][0] && date < PRICE_STOPS[tag][1]);
/** The rise of prices a year a government lets out of its overhang as it lifts its controls: America's of 1947. */
const LIFT_JUMP = 0.144;
/** The share of a war's pull on prices a government at war could hold down this turn, before its controls take hold (warControls). */
export function controlReach(home: number, regime: string | undefined, occupied: number, known = 1): number {
  const reach = clamp((home - CONTROL_REACH[0]) / (CONTROL_REACH[1] - CONTROL_REACH[0]), 0, 1);
  const hold = regime === "democracy" || regime === "limited" || regime === undefined ? CONTROL_HOLD : CONTROL_HOLD_RULED;
  return round(reach * hold * clamp(1 - occupied, 0, 1) * clamp(known, 0, 1), 3);
}
/**
 * The controls a government holds after `years`: toward what it could hold at war by CONTROL_TAKE; past it – the peace –
 * lifted as far as the overhang let out stays within LIFT_JUMP a year, and not while goods are short (`short`, 0–1).
 */
export function warControls(was: number, reach: number, years: number, held = { overhang: 0, short: 0 }): number {
  const w = Math.max(0, was);
  const t = Math.max(0, years);
  const next =
    reach >= w
      ? reach + (w - reach) * 0.5 ** (t / CONTROL_TAKE)
      : w - (w - reach) * Math.min(1, (LIFT_JUMP * MONEY_KEPT * t) / Math.max(1e-6, held.overhang)) * clamp(1 - held.short, 0, 1);
  return next < 0.005 ? 0 : round(next, 3);
}
/** The pace a year at which prices move towards their causes when they run calm: half the way in a year. */
const DRIFT_CALM = 0.5;
/**
 * The flight from money: past FLIGHT_FROM % a year people expect prices to keep running and spend their money at once, so
 * prices follow their causes faster – FLIGHT_SLOPE more of the way a year for every hundred points over – both up, while the
 * presses run, and down, once they stop and prices are free (Germany in November 1923, Poland in 1990). Calibrations, after
 * Cagan's finding that expectations adapt the faster the higher inflation runs (P. Cagan, The Monetary Dynamics of
 * Hyperinflation, 1956).
 */
const FLIGHT_FROM = 30;
const FLIGHT_SLOPE = 1.5;

/** The pace a year at which prices move towards their causes, by how fast they run now (DRIFT_CALM, the flight from money). */
export const driftPace = (inflation: number) => DRIFT_CALM + (FLIGHT_SLOPE * Math.max(0, inflation - FLIGHT_FROM)) / 100;

/**
 * The soft budget constraint (J. Kornai, Economics of Shortage, 1980): an economy out of a plan whose central bank still
 * lends its loss-making enterprises prints, while output falls, SOFT_CREDIT of GDP a year for every share of output lost a
 * year, as far as the constraint is still soft (Economy.soft) and its prices are open – a plan's own budget carries its
 * losses. A calibration, not a measured ratio: in Russia's 1992 money creation financed directed credits to enterprises
 * rather than the budget's narrow deficit (W. Easterly and P. Vieira da Cunha, Financing the Storm: Macroeconomic Crisis in
 * Russia, 1992–93, World Bank Policy Research Working Paper 1240, 1994), and the overdue debts of industry, some 23% of GDP
 * by July 1992, were netted by September with the central bank's credit (Acta Slavica Iaponica 17, Hokkaido University).
 * The credit is the share of GDP a year printed for a whole plan dropped, not for the fall of output: large in 1992, less in
 * 1993, the agrarian credits and the northern deliveries in 1994, banned by law in April 1995 (the PM's answer of 22
 * November). A calibration: Russia, its plan dropped by 0.85 in January 1992, prints some 0.13 of GDP a year then.
 */
export const SOFT_CREDIT = 0.15;

/**
 * The free rider of a common money (engine/zones.ts): a member that prints into it feels only its share of the zone's
 * output of the inflation its own printing makes, so it restrains itself less – it issues share^−FREE_POWER times what it
 * would alone, at most FREE_CAP times; a core with most of the zone's output restrains itself almost as one country. J.
 * Sachs and D. Lipton, "Remaining steps to a market-based monetary system in Russia", in A. Åslund and R. Layard (eds),
 * Changing the Economic System in Russia (1993): the rouble zone's fifteen issuers of credit, each with the incentive to
 * issue, the inflation shared; Ukraine's national bank lent freely in 1992 (inflation about 2,000% that year, about
 * 10,000% in 1993 on its own money). No measured figure for the propensity: both constants are calibrations.
 */
const FREE_POWER = 0.5;
const FREE_CAP = 3;

/** How many times what it would issue alone a member of a common money issues, by its share of the zone's output (1 alone). */
export function freeRide(share: number | undefined): number {
  if (share === undefined || share >= 1) return 1;
  return Math.min(FREE_CAP, Math.max(0.001, share) ** -FREE_POWER);
}

/**
 * The half-life of a soft budget left to itself, years: the enterprises' debts of 1992 were netted once (July–September,
 * Acta Slavica Iaponica 17) and did not grow again by themselves, so the constraint hardens even unheld. About a year: the
 * central bank's credits of 1992 halved in 1993 and were gone by 1995 (the PM's answer of 22 November).
 */
const SOFT_HALF = 1;

/**
 * The soft credit a year, a share of GDP, printed for loss-making enterprises (SOFT_CREDIT); none while credit is held
 * tight. Inside a plan it is the enterprises' bank money, which the plan lets them turn into cash only for the wages it
 * allows (two monetary circuits: J. Kornai, The Socialist System, 1992), so it becomes money to spend only in the share
 * of the plan dropped – the constraint still soft (Economy.soft, at least the plan's share, fading by SOFT_HALF) past the
 * plan that still stands, whatever output does. A plan that stands, whole or in part, spends none of it (the PM's A4 (a)
 * and (c), 22 November).
 */
export function softCredit(e: Pick<Economy, "soft" | "tight">, planned = 0): number {
  if (e.tight) return 0;
  return SOFT_CREDIT * Math.max(0, clamp(e.soft ?? 0, 0, 1) - clamp(planned, 0, 1));
}

/**
 * What of a budget's spending reaches people as money to spend – pay and transfers – rather than enterprises' accounts.
 * A plan keeps two circuits of money (J. Kornai, The Socialist System: The Political Economy of Communism, 1992, ch.
 * 8): enterprises are paid in bank money they turn into cash only for the wages the plan allows, so what a plan prints
 * of its deficit builds an overhang of people's money only as far as the budget pays people. The social line pays
 * people (pensions, allowances, the pay of teachers and doctors); the army's and the offices' lines pay their people
 * CASH_SHARE of what they spend and buy the rest from enterprises; the industry line pays enterprises. CASH_SHARE is a
 * calibration near the personnel share of NATO members' defence spending, a third to a half in the 2010s (NATO, Defence
 * Expenditure of NATO Countries), taken for the offices too.
 */
const CASH_SHARE = 0.4;

/** The share of a budget's spending paid to people as money to spend (CASH_SHARE), the rest to enterprises. */
export function paidToPeople(b: Budget): number {
  const spent = Math.max(0, b.army) + Math.max(0, b.industry) + Math.max(0, b.social) + Math.max(0, b.other);
  return spent > 0 ? clamp((Math.max(0, b.social) + CASH_SHARE * (Math.max(0, b.army) + Math.max(0, b.other))) / spent, 0, 1) : 0;
}

/**
 * The Olivera–Tanzi effect (J. Olivera, "Money, prices and fiscal lags", Banca Nazionale del Lavoro Quarterly Review
 * 20, 1967; V. Tanzi, "Inflation, Lags in Collection, and the Real Value of Tax Revenue", IMF Staff Papers 24(1),
 * 1977): taxes are assessed on one month's prices and paid some TAX_LAG months later, so inflation eats their real
 * value – revenue times the level of prices then over the level now (Economy.pricesBack). A standing inflation keeps its
 * toll; a one-off jump costs one lag, not the months its memory lasts. Two months, the PM's A4 (c) of 22 November.
 */
const TAX_LAG = 2;
/**
 * A weak state collects less (the PM's A4 (c), 22 November). A run-down administration (Economy.neglect) misses taxes: the
 * "other" line cut, the offices decay, less comes in, the deficit grows – Russia's loop of 1992–94. A state falling apart
 * (stability below STABLE_TAXES) loses its hold on the taxes too – Somalia's of 1990; above it a war or unrest does not
 * stop the taxes coming in (the PM's A4 round 3, 23 November: Kenya, Senegal, Malaysia or Morocco knew no hyperinflation).
 * Collection falls by TAX_NEGLECT at a state wholly run down, by TAX_UNSTABLE at no stability at all, never below
 * COLLECTED_MIN. Broken supply links are not counted here: they already take their output (OutputLosses.links).
 */
const TAX_NEGLECT = 0.5;
const TAX_UNSTABLE = 0.3;
const STABLE_TAXES = 20;
const COLLECTED_MIN = 0.4;
/**
 * The lost tax handle (V. Tanzi and G. Tsibouris, "Fiscal Reform over Ten Years of Transition", IMF Working Paper 00/113,
 * 2000): a plan collected its taxes by itself – the state's enterprises' turnover and profits taxes, withheld by the
 * state bank as they were paid. The share of the plan dropped (Economy.untaxed) falls out of the taxes until a tax
 * service is built for it, half of it in HANDLE_HALF years: revenue in the CIS fell by 10–15% of GDP in the first years,
 * less in Central Europe, whose plans were smaller and whose tax services came sooner. HANDLE_LOSS of the taxes a whole
 * plan dropped brought; a calibration to Russia's bands of 1993–95 (the PM's A4 round 3).
 */
const HANDLE_LOSS = 0.4;
const HANDLE_HALF = 3;

/**
 * The real share of the taxes assessed that is collected: by the prices' rise over the lag (TAX_LAG), the administration's
 * run-down, a plan's dropped share with no tax service yet (HANDLE_LOSS) and a state falling apart (TAX_NEGLECT,
 * TAX_UNSTABLE), or a people at war whose will to fight is gone (`will`, compliance). Stability 0–100: the government's
 * abroad, the player's 100 less its unrest.
 */
export function collection(e: Pick<Economy, "prices" | "pricesBack" | "neglect" | "untaxed">, stability = 100, will?: number): number {
  const now = Math.max(1e-9, e.prices ?? 100);
  const back = e.pricesBack ?? now;
  // A people whose will to fight is gone evades the taxes of its war as a state falling apart loses them (compliance).
  const slip = Math.max(clamp((STABLE_TAXES - stability) / STABLE_TAXES, 0, 1), 1 - compliance(will));
  const kept = 1 - TAX_NEGLECT * clamp(e.neglect ?? 0, 0, 1) - HANDLE_LOSS * clamp(e.untaxed ?? 0, 0, 1) - TAX_UNSTABLE * slip;
  return clamp(kept, COLLECTED_MIN, 1) * clamp(back / now, 0, 1);
}

/** How firm a state's hold is, 0–100, for its taxes (collection): the government's stability abroad, the player's 100 less its unrest. */
function holdOf(state: Pick<GameState, "countries"> & Partial<Pick<GameState, "player" | "politics">>, tag: string): number {
  if (tag === state.player) return 100 - clamp(state.politics?.unrest ?? 0, 0, 100);
  return clamp(state.countries[tag]?.domestic?.stability ?? 100, 0, 100);
}

/**
 * Moves the revenue by the change in the share of the taxes collected (collection) since the share it held (`was`), and
 * keeps the share it now holds (Economy.collected): a standing toll stays, one that eases gives the taxes back.
 */
function recollect(e: Economy, was: number, stability: number, will?: number): void {
  const now = collection(e, stability, will);
  if (was > 0 && Math.abs(now / was - 1) > 1e-9) e.budget.revenue = money((e.budget.revenue * now) / was);
  if (now < 0.9999) e.collected = round(now, 4);
  else delete e.collected;
}

/**
 * The level of prices TAX_LAG months before a turn's end (Economy.pricesBack), carried from turn to turn: on a turn longer
 * than the lag, inside it – the jump at its start, the rate after; on a shorter one, between where it stood and the level
 * of the turn's start. Exact under a steady rate whatever the turns' lengths.
 */
export function pricesBack(before: Pick<Economy, "prices" | "pricesBack">, now: number, years: number, jump = 0): number {
  const lag = TAX_LAG / 12;
  const was = Math.max(1e-9, before.prices ?? 100);
  const back = Math.max(1e-9, before.pricesBack ?? was);
  if (years <= 0) return back;
  if (years >= lag) {
    const jumped = was * (1 + Math.max(0, jump));
    return jumped * (Math.max(1e-9, now) / jumped) ** ((years - lag) / years);
  }
  return back * (was / back) ** (years / lag);
}

/**
 * The fastest prices the engine lets run, % a year: a year of the fastest month on record, Hungary's July of 1946, prices
 * up 4.19 × 10^16 % (S. Hanke and N. Krus, "World Hyperinflations", Cato Working Paper 8, 2012; the figure as the American
 * Numismatic Society quotes it, numismatics.org/times-of-hyperinflation). A deficit printed past a quarter of GDP while
 * people flee the money multiplies the rate every turn (PRINT_PULL), with no end of its own.
 */
export const INFLATION_MOST = (4.19e14 ** 12 - 1) * 100;
/**
 * The level of prices past which the money is counted anew, and the size it is brought back to: technical bounds, no
 * figures of history. A number holds up to 1.8 × 10^308; a year at INFLATION_MOST multiplies the level by some 10^175, so
 * a level under 10^100 never leaves it.
 */
const LEVEL_MOST = 1e100;
const LEVEL_DIGITS = 50;

/**
 * New money for old: a level of prices past LEVEL_MOST loses its zeros, and the level the taxes were assessed on
 * (Economy.pricesBack) the same ones, as Hungary's forint and Germany's Rentenmark struck them off. The books read only
 * the ratio of the two and of one turn's level to the last (collection, the debts in its own money), so nothing else moves.
 * Left to grow, the level became infinite, which a save cannot hold: a game that no longer opened.
 */
export function redenominate(e: Pick<Economy, "prices" | "pricesBack">): void {
  if (e.prices === undefined || !(e.prices > LEVEL_MOST)) return;
  const zeros = 10 ** (Math.floor(Math.log10(e.prices)) - LEVEL_DIGITS);
  e.prices = Number((e.prices / zeros).toPrecision(6));
  if (e.pricesBack !== undefined) e.pricesBack = Number((e.pricesBack / zeros).toPrecision(6));
}

/**
 * What the taxes would bring at the share collected on the economy's first day (Economy.taxBase): the revenue the state's
 * upkeep is measured by. A scenario's revenue is what was collected that year, so on the first day it is the revenue;
 * taxes lost to inflation, arrears or a dropped plan since open a deficit, not a cut (the PM's A4 (c) and round 3).
 */
export function structuralRevenue(e: Pick<Economy, "budget" | "collected" | "taxBase">): number {
  return (e.budget.revenue * (e.taxBase ?? 1)) / Math.max(COLLECTED_MIN / 10, e.collected ?? 1);
}

/** The unrest, points, a one-off jump of prices brings (Economy.jump): none without an overhang let out. */
export function jumpUnrest(jump: number | undefined): number {
  return jump && jump > 0 ? Math.round(Math.min(JUMP_UNREST_MAX, JUMP_UNREST * Math.log(1 + jump)) * 10) / 10 : 0;
}
/**
 * The bounds of the game master's inflation around its causes (pricesCauses): no lower than half of them, no higher than
 * half again and fifteen points over; a figure already outside is pulled in by HOLD_PULL, as growth's is.
 */
const PRICES_LOW = 0.5;
const PRICES_HIGH = 1.5;
const PRICES_ROOM = 15;
/** How fast prices may calm at most: 28% of the rate a month, 63% a quarter (Poland's 1990, Russia's 1995). */
const PRICES_FALL = 4;
/** How far the game master's unemployment may stray from the engine's (jobs following growth, the draft, the men home), points below and above; a figure outside is pulled in by HOLD_PULL. */
const JOBS_BELOW = 2;
const JOBS_ABOVE = 3;
/** The surplus, as a share of GDP, a government abroad with little debt keeps before it gives the rest back. */
const SURPLUS_KEPT = 0.02;
/** Most of a year's GDP the trade in strategic resources moves the reserves by, before the share that reaches them. */
const TRADE_HELD = 0.25;
/** Of the gap between unemployment and the era's usual level, the share that closes in a year. */
const UNEMPLOYMENT_RETURN = 0.2;
/**
 * Growth points a doubling of the industry budget past the era's usual share
 * of GDP buys, and the most it can (factories, roads and power take years to
 * build and pay back less the more there are); cut below the usual share, the
 * points lost per halving and the most that can be lost. Calibrated on the
 * policies (programmes.ts: 0.8% of GDP more for industry, half a point).
 */
const INVEST_GAIN = 1.2;
const INVEST_MAX = 2;
const INVEST_LOSS = 1;
const INVEST_MAX_LOSS = 1.5;
/** Taxes past the era's usual take for a rich country by this share of GDP start to hold growth back, by this many points per point of GDP. */
const TAX_ROOM = 0.05;
const TAX_DRAG = 0.08;
/**
 * A war on a country's own soil: the share of output it holds the economy
 * below its level while the fronts are there, by the share of its people on
 * them, and the most. The output of occupied land and of the people who flee
 * is already lost to it (followLand); this is the rest – bridges, railways,
 * factories and fields near the front. The blow is hardest when the war
 * arrives; an economy then learns to work around a front that stands, and
 * keeps three tenths of the gap while it stands (Ukraine shrank by a third in
 * 2022 and grew again in 2023). A level, not a toll on growth: a toll of
 * points a year compounded for as long as the front stood.
 */
const HOME_WAR = 0.02;
/** The share of its people on the front from which a war counts fully as fought at home: a skirmish in one far colony is not. */
const HOME_WAR_FULL = 0.05;
const HOME_WAR_FRONT = 0.25;
const HOME_WAR_MAX = 0.1;
const HOME_WAR_KEPT = 0.3;
/** Years over which the rest of the war's toll fades as the economy adapts (to a third in about nine months). */
const HOME_WAR_ADAPT = 0.75;
/** The share of output a shortage of electricity takes for each share of the demand unmet: a third of it missing, about an eighth of output. */
const POWER_LOSS = 0.4;
/** Trade cut off – imports gone without, exports lost – takes its value from output, up to this share of it. */
const TRADE_LOSS_MAX = 0.3;
/** Strategic bombing holds output below its level by up to this many years of the share it takes a year; repaired once it stops (repairYears). */
const BOMB_LEVEL = 3;
/**
 * Years to repair nine tenths of the output bombing took, once it stops: from a quarter of a year for light damage to five for
 * the heaviest. A judgement drawn from what was seen, not a measurement: the Ploesti refineries of Operation Tidal Wave, August
 * 1943, which lost 46% of the year's production, were all back in full production within three months; Serbia's GDP fell 18% in
 * the bombing of 1999 and first recovered in 2001; West Germany, bombed and dismantled, stood at 124% of its 1936 output by
 * September 1950, five years on, with the Allied controls of the first years in that time; Ukraine's power stations hit since
 * 2022 are repaired in weeks, a part of the units in nine to eighteen months. The sources are in the repair table of the task's
 * notes (side-session-notes/p2-bounds-table.md); there is no systematic series, so the bounds are wide.
 */
const REPAIR_T90: [number, number] = [0.25, 5];
/** The loss of level that counts as heavy damage: the most the engine's bombing can hold output down (BOMB_LEVEL years of BOMB_MAX), below the 18% the Serbian GDP lost in 1999. Below it the repair time is nearer the low end, at it the high. */
const REPAIR_HEAVY = BOMB_LEVEL * BOMB_MAX;
/** Repair is quicker in later eras (mobile repair crews, spare parts, stocks of the day): the time before 1945, 1945–1990 and from 1991 against the first. A judgement. */
const REPAIR_ERA: [number, number, number] = [1, 0.8, 0.6];
/** A heavy industry past the usual has the plants and the steel at hand: the most (at the most lean) it shortens the time, and a light one lengthens it. A judgement. */
const REPAIR_LEAN = 0.25;

/**
 * The time constant, years, with which bombing's loss of level (`damage`, the share of output) is repaired once the bombing
 * stops: the time to repair nine tenths (REPAIR_T90) over ln 10. Light damage is repaired the faster; so is the economy of a
 * later era and one heavy in industry (`lean`). Without a year the first era's.
 */
export function repairYears(damage: number, year?: number, lean = 0): number {
  const [lo, hi] = REPAIR_T90;
  const era = year === undefined ? REPAIR_ERA[0] : REPAIR_ERA[year < 1945 ? 0 : year < 1991 ? 1 : 2];
  const t90 = (lo + (hi - lo) * clamp(damage / REPAIR_HEAVY, 0, 1)) * era * (1 - (REPAIR_LEAN * clamp(lean, -LEAN_MAX, LEAN_MAX)) / LEAN_MAX);
  return clamp(t90, lo, hi) / Math.LN10;
}
/**
 * Queues, hoarding and barter while a money overhang stands take this share of output for each share of GDP it holds, at
 * most QUEUE_LOSS_MAX: some 2% at the Soviet 22%.
 */
const QUEUE_LOSS = 0.1;
const QUEUE_LOSS_MAX = 0.05;
/** All the losses of level together take no more than this share of output. */
const LOSSES_MAX = 0.6;
/** Plants under construction take about this share of the industry line in an ordinary year; what they take past it is not invested elsewhere. */
const PLANTS_USUAL = 0.15;
/**
 * The shares of the army and industry budgets that go to research at the era's usual effort (engine/research.ts): the
 * industry line's is spent there, not again on factories. Not real R&D figures but a calibration that keeps history's
 * pace and the dates of the bomb and the rockets at the era's usual budget; a country's own effort scales them
 * (engine/researchEffort.ts).
 */
export const RESEARCH_POOL = { army: 0.2, industry: 0.3 };
/** Share of GDP a soldier called up from work takes with him, against his share of the workforce: the army pays him, but he no longer makes anything. */
const DRAFT_COST = 0.4;

/**
 * What a change in soldiers from `from` to `e.troops` does to output: men called up from work no longer make anything –
 * output falls by their share of the workforce, less those the draft takes from among the jobless – and men sent home in
 * peace go back to work where there are jobs for them; those a war takes do not come back. The labour of the men under
 * arms is charged here once; a long mobilisation's strain takes only the rest (engine/mobilisation.ts). One path for
 * every call-up: the game master's and the engine's. Mutates `e` (GDP and taxes).
 */
export function draftOutput(e: Economy, from: number, ctx: { population: number; unemployment: number; normal: number; atWar: boolean }): void {
  const workforce = ctx.population * WORKFORCE;
  if (workforce <= 0) return;
  const jobless = (Math.max(0, ctx.unemployment - ctx.normal / 2) / 100) * workforce;
  const fromWork = Math.max(0, e.troops - from - jobless);
  const home = ctx.atWar || ctx.unemployment > ctx.normal ? 0 : Math.max(0, from - e.troops);
  const ratio = clamp(1 - (DRAFT_COST * (fromWork - home)) / workforce, 0.7, 1.1);
  if (ratio === 1) return;
  e.gdp = money(e.gdp * ratio);
  e.budget.revenue = money(e.budget.revenue * ratio);
}
/** How far the game master's growth may stray from what the engine's causes give, points below and above: past them it would count again what the land lost already takes. */
const GROWTH_BELOW = 10;
const GROWTH_ABOVE = 6;
/** How fast a growth already outside those bounds is pulled into them while the game master holds it there, a year: 63% of the way in six months. */
const HOLD_PULL = 2;
/** The army's share of GDP a government abroad moves to in a war fought on its own soil (at least), and against the era's usual share in a war abroad. */
const WAR_FOOTING_HOME = 0.1;
const WAR_FOOTING_HOME_ERA = 3;
const WAR_FOOTING_ABROAD_ERA = 1.5;
/**
 * What a soldier under arms costs a state at war, kept, armed and supplied, in its GDP per head at the day's prices: past
 * the limited footing above, a war that takes a large share of the people into uniform takes as large a share of the
 * output (warFooting). A total war is paid by the men it calls up, not by a cap on the budget. Military outlays' share
 * of GDP over the share of the people in uniform, both world wars alike, every share at the day's prices – the budget
 * the engine keeps pays the day's:
 * - Britain's defence spending reached 40.8% of GDP in 1915–16 (M. Ellison, T. J. Sargent and A. Scott, "Funding the
 *   Great War and the Beginning of the End for British Hegemony", ch. 2 of E. Dabla-Norris (ed.), Debt and Entanglements
 *   Between the Wars, IMF, 2019; ora.ox.ac.uk/objects/uuid:b5afb02e-5290-41d9-84e3-310a47c05419); the Treasury spent
 *   £2,198m in 1916–17 against £573m of revenue (1914-1918-online, War Finance (Great Britain and Ireland)), with some
 *   2.5–3 million in uniform of 46 million: 40.8 / 6 ≈ 6.8.
 * - In 1943 military outlays were over half of national income in the United Kingdom, near half in the United States
 *   and about two thirds in Germany and the USSR, at current prices (Harrison, The Economics of World War II, 1998);
 *   Britain had some 3.8 million men in its three services that November (US staff estimate, Cairo, ibiblio
 *   USA-WD-Strategic2 appendix A) and 4.69 million men with 0.45 million women on VE Day (HC Deb 3 December 1946) of 48
 *   million people: 52 / 8.7 ≈ 6.
 * - A small army stays near the limited footing: America's 3.55 million in uniform in 1953, 2.2% of its people, cost
 *   14.2% of GDP (OMB, Historical Tables, table 3.1 – before 1960 on OMB's own estimate of GDP): 14.2 / 2.2 ≈ 6.4.
 * The same in both wars, so one figure, whichever year the game began; the lower of the two. A war's own figure follows
 * the soldiers the engine calls up, not these.
 */
const SOLDIER_WAR_COST = 6;
/**
 * The least a head consumes, dollars of 2019 a year: the World Bank's extreme poverty line, $2.15 a day at 2017
 * purchasing-power prices ("Fact Sheet: An Adjustment to Global Poverty Lines", worldbank.org, 2022), carried to 2019's by
 * the US CPI-U (255.657 against 245.120, BLS annual averages). The income it is set against is the engine's: a province's
 * GDP a head in dollars of the start date (PER_CAPITA, provinceIncome), the country's output grown since, and deflated to
 * 2019's by the US CPI of the start date (engine/prices.ts PRICES) and the dollar's inflation since (DOLLAR). Those are
 * the day's dollars, not purchasing power: a poor country's income reads lower than its PPP, so its ceiling binds a little
 * early. A war takes at most what its people's output leaves above the line: the poorer powers could not cut their
 * people's consumption as far, and Japan's and Germany's three quarters of output by 1944 ended in economic collapse
 * (M. Harrison, "The economics of World War II: an overview", in The Economics of World War II, 1998, ch. 1, pp. 9–10).
 * Japan's home income of 1939 (some $2,400) leaves two thirds; Britain's (some $17,000) 95%.
 */
const SUBSISTENCE = (2.15 * 365 * 255.657) / 245.12;
/**
 * How far a war for everything pushes its people's consumption below that line, at most: to four fifths of it. Japan's
 * people ate some 2,000 calories a head a day before Pearl Harbor and some 1,680 by the summer of 1945 (US Strategic Bombing
 * Survey, Summary Report (Pacific War), 1946, as 6thbombgroup.com reprints it), against the 2,100 a ration is planned on
 * (WFP and UNHCR's planning figure): 0.8. Past the line the people go hungry (Economy.hunger: famine, the will to fight).
 */
const HUNGER_FLOOR = 0.8;
/**
 * The most of its GDP a war can take, 0–1: what its home income per head (dollars of 2019) leaves above its people's
 * consumption – subsistence, or less as the stakes rise toward a war for everything (HUNGER_FLOOR).
 */
export function warCeiling(income: number, stakes = 0): number {
  const floor = SUBSISTENCE * (1 - (1 - HUNGER_FLOOR) * clamp(stakes, 0, 1));
  return income > 0 ? clamp(1 - floor / income, 0, 1) : 0;
}
/**
 * How a poor country's prices fall below America's as its income does: the exponent of the Penn effect, the price level
 * against the income gap, ln(PPP / market) = PRICE_LEVEL × ln(America's income / its own). Fit through the origin to the
 * World Bank's GDP per head of 1999, at market rates and at purchasing power (current international $), for Eritrea
 * ($308 / $1,582), Ethiopia ($120 / $458), India ($442 / $2,009), Indonesia ($671 / $4,484), China ($873 / $2,654), Iraq
 * ($1,617 / $9,533), Pakistan ($454 / $2,529), Egypt ($1,344 / $5,432) and Brazil ($3,480 / $8,612), against America's
 * $34,514 (World Bank WDI, as indexmundi.com/facts tables them): 0.36, Ethiopia's the lowest (0.24), Indonesia's the
 * highest (0.48).
 */
const PRICE_LEVEL = 0.36;
/**
 * Its income at purchasing power, the measure SUBSISTENCE is drawn in: the market income raised by how much cheaper its
 * goods are than America's (PRICE_LEVEL), against `reference`, America's income of the day in the same dollars; one
 * as rich or richer is unchanged. Without it the war ceiling of the poorest states was none: Eritrea's $308 a head in
 * 1999, some $470 of 2019, lay below the line while it spent 34.4% of its GDP on its army, Ethiopia 9.5% on $120 (SIPRI,
 * as the World Bank's MS.MIL.XPND.GD.ZS tables it). At parity, against America's $52,964 of 2019, Eritrea's ceiling at
 * stakes of one is 0.75 (0.73 at its measured parity) and Ethiopia's 0.54 – above its measured parity's 0.07, the line
 * running over Ethiopia's prices: both now hold the shares they spent.
 */
export function atParity(income: number, reference: number): number {
  return income > 0 && reference > income ? income * (reference / income) ** PRICE_LEVEL : income;
}
/** How far its people's consumption falls below subsistence, 0–1, when the war takes `share` of its output at home income `income`. */
export function hungerOf(income: number, share: number): number {
  return income > 0 ? clamp(1 - (income * (1 - share)) / SUBSISTENCE, 0, 1) : 0;
}
/** A war footing for the soldiers under arms: their cost (SOLDIER_WAR_COST) by their share of the people at home, within the war's ceiling (warCeiling). */
export function warFooting(troops: number, people: number, ceiling = 1): number {
  if (people <= 0 || troops <= 0) return 0;
  return Math.min(ceiling, (SOLDIER_WAR_COST * troops) / people);
}
/**
 * What a soldier's pay, food and keep cost at war, in his country's GDP per head at home: the half of his whole cost
 * (SOLDIER_WAR_COST) the arms do not take – the engine's own split of a war budget (engine/arsenal.ts PROCUREMENT), so it
 * follows each country's income [est.]. The army's money past it buys weapons (Economy.upkeep).
 */
const UPKEEP = SOLDIER_WAR_COST / 2;

/**
 * What a war is worth to a country, 0–1: the commitment its war budget follows (the share of its war ceiling it asks,
 * advanceEconomies) – what losing it would cost or what winning it would take, whichever is the more.
 * - Losing: the share of its people its enemies' aims would take (War.goal; all where a side fights for all of its land),
 *   times the odds against it – or, where it is greater, the enemy on its soil (the front's share of its people, against
 *   HOME_WAR_FULL). Not where the war is fought: America in 1942–44, attacked and fighting for all, asks as much as the
 *   odds say.
 * - Winning: the share of its enemies' people its own side's aims name (in a war without a goal, the share it has taken),
 *   times the same odds – what taking it asks against their means. Japan's war in China for the occupied provinces under its clients, against a state that reached little of
 *   its people's output, asked little; America's for all of the Axis much.
 * The odds are its enemies' means against its own side's: their output by how far each state reaches into it (fiscalReach),
 * size having decided the war ("the economically larger coalition won", Harrison 1998, ch. 1, p. 9) – the larger
 * coalition's output was its larger reach too. A member fighting a war that is not its own brings what it commits to it,
 * not all it has, and a patron's aid counts for the side it is given to (`brings`). A war for a few border provinces asks little, one for its whole land
 * against a stronger coalition nearly all; as the war turns against it the odds, and what it asks, rise – Japan's 43% of
 * GDP in 1943 to 76% in 1944 (ibid., table 1-8, p. 35).
 */
export function warStakes(
  state: Pick<GameState, "wars" | "countries" | "regions" | "scenarioId"> & Partial<Pick<GameState, "garrisons" | "aid">>,
  regions: Record<string, MapRegion>,
  tag: string,
  atHome: number,
  /** Each owner's land and people, read once for all the countries of a turn (filled on first need). */
  lands: Map<string, { list: [string, number][]; people: number }> = new Map(),
  /** The enemies at its heartland's door, by how near their capitals are (engine/mobilisation.ts homeBorders); none read without the map's neighbours. */
  doors?: ReadonlyMap<string, number>,
  /** Each owner's provinces, every one of them in the state's order, read once for all the countries of a turn (filled on first need). */
  places: Map<string, string[]> = new Map(),
): number {
  const fights = state.wars.filter((w) => !w.truce && (w.attackers.includes(tag) || w.defenders.includes(tag)));
  if (!fights.length) return 0;
  // Each owner's land, read only for a war whose sides name what they fight for (War.goal).
  const landOf = (owner: string) => {
    if (!lands.size) {
      for (const [id, r] of Object.entries(state.regions)) {
        const m = regions[id];
        if (!m) continue;
        const n = peopleIn(r, m);
        if (n <= 0) continue;
        const l = lands.get(r.owner) ?? lands.set(r.owner, { list: [], people: 0 }).get(r.owner)!;
        l.list.push([id, n]);
        l.people += n;
      }
      // An empty map stays empty only where no one owns any land.
      if (!lands.size) lands.set("", { list: [], people: 0 });
    }
    return lands.get(owner) ?? { list: [], people: 0 };
  };
  // The share of the given owners' people in the land a side holds: the provinces it controls, and its part of those it
  // contests.
  const heldBy = (owners: readonly string[], side: readonly string[]) => {
    let all = 0;
    let lost = 0;
    for (const o of owners) {
      const land = landOf(o);
      all += land.people;
      for (const [id, n] of land.list) {
        const r = state.regions[id];
        const part = (r.held ?? 33) / 100;
        if (side.includes(r.controller)) lost += n * (r.contested && !side.includes(r.contested) ? 1 - part : 1);
        else if (r.contested && side.includes(r.contested)) lost += n * part;
      }
    }
    return all > 0 ? lost / all : 0;
  };
  // The share of the given owners' people a side's aims name: all of it in a war without a goal; in one whose other side
  // names its goal, a side naming none fights for all of the enemy's land as far as the fronts go (warGoal.ts goalAt), but
  // means only to hold its own – what winning takes asks nothing of it (`defends`). What losing to an enemy that names no
  // goal costs is the land already lost to it (`unnamed`, heldBy): Indonesia, retaking its Kalimantan from Malaysia, did
  // not fight for all of its land (the PM's rule of 5 December). What winning a war in which no side names a goal takes
  // is, the same way, the enemy's land already taken: Egypt's war of 1967, untouched at home, did not ask a third of its
  // output for all of Israel.
  const named = (w: War, side: readonly string[], owners: readonly string[], defends = 1, unnamed = 1) => {
    if (!w.goal) return unnamed;
    if (side.some((t) => !w.goal![t])) return Math.min(defends, unnamed);
    let all = 0;
    let taken = 0;
    for (const o of owners) {
      const land = landOf(o);
      all += land.people;
      for (const [id, n] of land.list) taken += (n * goalAt(w, side, id, regions[id])) / 100;
    }
    return all > 0 ? taken / all : 0;
  };
  // Whether an enemy side fights for the government: it holds or fights in the land about the capital (aboutCapital), or
  // its goal names the capital's province – Kyiv in 2022, Seoul in 1950, Kuwait City in 1990. Losing then costs the state,
  // whatever land it has lost so far. Short of that, an enemy at the heartland's door – its army could march on the
  // capital – stakes it as far as their capitals are near (homeBorders): Germany's against Poland, North Korea's against
  // the South. A border war across the sea – Malaysia's in Kalimantan, Java's land untouched – costs what it has taken
  // (the PM's refinement of 5 December).
  let about: Set<string> | undefined;
  let capital: string | undefined;
  const forCapital = (w: War, side: readonly string[]) => {
    if (!about) {
      if (!places.size) {
        for (const [id, r] of Object.entries(state.regions)) (places.get(r.owner) ?? places.set(r.owner, []).get(r.owner)!).push(id);
        if (!places.size) places.set("", []);
      }
      const own = places.get(tag) ?? [];
      const seat = capitalOf(state, tag, regions, own);
      about = aboutCapital(state, tag, regions, own, seat);
      capital = seat.id;
    }
    for (const id of about) {
      const r = state.regions[id];
      if (r && (side.includes(r.controller) || (r.contested !== undefined && side.includes(r.contested)))) return true;
    }
    return !!capital && !!w.goal && side.every((t) => w.goal![t]) && goalAt(w, side, capital, regions[capital]) > 0;
  };
  const foes = new Set<string>();
  const friends = new Set<string>([tag]);
  // The wars each member fights beside the state or against it, and the members whose war each is (`brings`).
  const warsOf = new Map<string, War[]>();
  const own = new Set<string>([tag]);
  let losing = 0;
  let winning = 0;
  for (const w of fights) {
    const mine = w.attackers.includes(tag) ? w.attackers : w.defenders;
    const theirs = mine === w.attackers ? w.defenders : w.attackers;
    for (const t of mine) friends.add(t);
    for (const t of theirs) foes.add(t);
    for (const t of [...w.attackers, ...w.defenders]) warsOf.set(t, [...(warsOf.get(t) ?? []), w]);
    for (const t of [w.attackers[0], w.defenders[0]]) if (t) own.add(t);
    for (const t of w.attackers) if (!own.has(t) && heldBy([t], w.defenders) > 0) own.add(t);
    for (const t of w.defenders) if (!own.has(t) && heldBy([t], w.attackers) > 0) own.add(t);
    if (losing < 1) losing = Math.max(losing, forCapital(w, theirs) ? 1 : named(w, theirs, [tag], 1, Math.max(heldBy([tag], theirs), ...theirs.map((t) => doors?.get(t) ?? 0))));
    if (winning < 1) winning = Math.max(winning, named(w, mine, theirs, 0, heldBy(theirs, mine)));
  }
  // What a member brings to the odds (the PM's rule of 5 December). The state itself, a war's first attacker or defender,
  // and a member whose land the enemy holds or contests: all they could command, their output at their reach. Any other
  // member what it commits to these wars: the money it spends on its army past its peacetime share (armyNormOf), shared
  // among the wars it fights, or the share of its army its garrisons in them are of what it could command, whichever is
  // more. The United States did not put its whole economy behind the South in Korea: its defence rose from 5% of GDP in
  // 1950 to 14% in 1953, the war one part of that (OMB, Historical Tables, table 3.1).
  const wars = (t: string) => state.wars.filter((w) => !w.truce && (w.attackers.includes(t) || w.defenders.includes(t))).length || 1;
  const garrisons = liveGarrisons(state);
  const brings = (t: string) => {
    const e = state.countries[t]?.economy;
    if (!e) return 0;
    const all = Math.max(0, e.gdp) * fiscalReach(state, t);
    if (own.has(t)) return all;
    const ws = warsOf.get(t) ?? [];
    const money = (Math.max(0, e.budget.army - armyNormOf(e, state.scenarioId, t) * e.gdp) * ws.length) / wars(t);
    const posted = Math.min(1, garrisons.reduce((s, g) => s + (g.by === t && ws.some((w) => fightsIn(g, w)) ? garrisonShare(state, g) : 0), 0));
    return Math.min(all, Math.max(money, all * posted));
  };
  // A patron's aid, money and arms, counts for the side it is given to in these wars: the Soviet Union's and China's supply
  // kept the North fighting in 1950–53 (engine/aid.ts).
  const ids = new Set(fights.map((w) => w.id));
  const aidTo = (side: Set<string>) => (state.aid ?? []).reduce((s, x) => s + (ids.has(x.war) && side.has(x.to) ? Math.max(0, x.money) + Math.max(0, x.arms) : 0), 0);
  const means = (side: Set<string>) => [...side].reduce((s, t) => s + brings(t), 0) + aidTo(side);
  const them = means(foes);
  const us = means(friends);
  const odds = them + us > 0 ? them / (them + us) : 0;
  return clamp(Math.max(losing * Math.max(odds, Math.min(1, atHome / HOME_WAR_FULL)), winning * odds), 0, 1);
}
/** Of a war's rise in the army budget, the share raised in war taxes; the rest is borrowed. */
const WAR_TAXES = 0.3;
/**
 * The will to fight (engine/warMeans.ts willToFight, 0–100) at and above which a people at war pays its taxes and lends
 * to its war in full; below it they lend as far as their will goes, half at the will its principal weighs asking for terms
 * at (warMeans.ts BROKEN, 25), and evade their taxes as a state falling apart loses them (collection, TAX_UNSTABLE) [est.]:
 * Russia's of 1917, its government's standing gone with the February Revolution, raised its war on notes printed, the
 * peasants holding back grain and taxes alike, while Germany's of 1918 paid and lent into the autumn
 * (en.wikipedia.org/wiki/Russian_Provisional_Government). What is not lent is printed (crises.ts crisisLimits).
 */
const WILL_PAYS = 50;
/** The share of its war loans a people at war lends, and of its taxes it pays as far as TAX_UNSTABLE reaches, at this will to fight (WILL_PAYS). */
export function compliance(will: number | undefined): number {
  return will === undefined ? 1 : clamp(will / WILL_PAYS, 0, 1);
}
/** How fast the army budget goes to a war footing and back, a year: 86% of the way in half a year, whatever the turn's length. */
const WAR_PACE = 4;
/** How fast a government at peace brings its army back to its peacetime share (Economy.armyNorm), a year: 78% of the way in a year. */
const NORM_PACE = 1.5;
/** How near its peacetime share an army counts as back at it (Economy.demobilise ends). */
const NORM_REACHED = 0.05;

/** In a war that is not under a truce. */
function fighting(state: Partial<Pick<GameState, "wars" | "date">>, tag: string): boolean {
  return (state.wars ?? []).some((w) => (w.attackers.includes(tag) || w.defenders.includes(tag)) && !(w.truce && state.date && w.truce.until > state.date));
}

/**
 * Share of each country's own people whose province is a front or under an
 * enemy's guns – where its war is fought at home. Land the front has left
 * behind in an enemy's hands has left the country's economy (followLand) and
 * counts no more.
 */
export function frontsAtHome(regions: Record<string, RegionState>, map: Record<string, MapRegion>, colonial?: ReadonlySet<string>): Map<string, number> {
  const people = new Map<string, number>();
  const front = new Map<string, number>();
  const landed = landOwners(regions);
  for (const [id, r] of Object.entries(regions)) {
    const p = map[id];
    if (!p) continue;
    // A holder that owns no land has the land it holds or fights in for its soil (engine/occupation.ts landOwners).
    for (const tag of r.contested ? [r.controller, r.contested] : [r.controller]) {
      if (landed.has(tag)) continue;
      const n = peopleIn(r, p);
      people.set(tag, (people.get(tag) ?? 0) + n);
      if (r.contested) front.set(tag, (front.get(tag) ?? 0) + n);
    }
    // A colony's land is not the metropole's own soil: a colonial war there is a war away (engine/colonialLand.ts).
    if (heldBehind(r) || colonial?.has(id)) continue;
    const n = peopleIn(r, p);
    people.set(r.owner, (people.get(r.owner) ?? 0) + n);
    if (r.contested || r.controller !== r.owner) front.set(r.owner, (front.get(r.owner) ?? 0) + n);
  }
  const out = new Map<string, number>();
  for (const [tag, n] of front) {
    const all = people.get(tag) ?? 0;
    if (all > 0 && n > 0) out.set(tag, n / all);
  }
  return out;
}

/**
 * A holder that owns no land, fighting beside the government whose land it holds against a common enemy, is at war at
 * home as that government is: its recruits are that country's villages behind the enemy's lines, wherever its own front
 * runs. The Communists' Eighth Route and New Fourth Armies grew from some 40,000 in 1937 to about half a million in 1940
 * with no Japanese front at Yan'an (Van Slyke, in The Cambridge History of China, vol. 13, 1986). Raises `fronts` in place.
 */
export function besideItsCountry(state: Pick<GameState, "regions"> & Partial<Pick<GameState, "wars">>, fronts: Map<string, number>, landed: ReadonlySet<string>): void {
  const wars = state.wars ?? [];
  if (!wars.length) return;
  const sides = (a: string): [string[], string[]][] => wars.flatMap((w): [string[], string[]][] => (w.attackers.includes(a) ? [[w.attackers, w.defenders]] : w.defenders.includes(a) ? [[w.defenders, w.attackers]] : []));
  // The country whose land each such holder holds most of.
  const held = new Map<string, Map<string, number>>();
  for (const r of Object.values(state.regions)) {
    for (const h of r.contested ? [r.controller, r.contested] : [r.controller]) {
      if (landed.has(h) || h === r.owner) continue;
      const by = held.get(h) ?? held.set(h, new Map()).get(h)!;
      by.set(r.owner, (by.get(r.owner) ?? 0) + 1);
    }
  }
  for (const [h, by] of held) {
    const country = [...by].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
    const theirs = country ? fronts.get(country) : undefined;
    if (!country || !theirs || theirs <= (fronts.get(h) ?? 0)) continue;
    const mine = sides(h);
    const its = sides(country);
    if (mine.some(([, foe]) => foe.includes(country))) continue;
    const foes = new Set(its.flatMap(([, foe]) => foe));
    if (mine.some(([, foe]) => foe.some((x) => foes.has(x)))) fronts.set(h, theirs);
  }
}

/** What drives a country's growth, points a year: the engine's causes, which the game master may move within bounds. */
export interface GrowthCauses {
  /** The era's trend. */
  trend: number;
  /** Policies at work (programmes.ts). */
  policies: number;
  /** The industry budget against the era's usual share. */
  investment: number;
  /** Taxes past the era's usual take. */
  taxes: number;
  /** The state's upkeep run down by an "other" line kept below its usual share. */
  upkeep: number;
  /** What holds output below its level, % of it (Economy.losses, Economy.strained): not points a year, a gap kept while its cause stands. */
  losses: GrowthLosses;
  /** A crisis that caps growth whatever its causes say (engine/crises.ts crisisLimits): the cap, points a year, and the crisis. */
  cap?: { value: number; by: CapCause };
}

/** The losses of level, % of output. */
export interface GrowthLosses {
  /** Queues, hoarding and barter while a money overhang stands. */
  queues: number;
  /** Trade cut off: imports gone without, exports lost to sanctions. */
  trade: number;
  /** A war on the country's own soil. */
  war: number;
  /** Electricity it went without (engine/energy.ts). */
  power: number;
  /** Strategic bombing. */
  bombing: number;
  /** Supply links a plan's end or a union's break-up broke (disorganise). */
  links: number;
  /** A long mobilisation's strain (engine/mobilisation.ts). */
  strain: number;
}

/** The crises that cap growth. */
export type CapCause = "inflation" | "debt";

/**
 * What the budget's industry line and taxes do to growth, points a year; what policies add to the industry line is theirs
 * (programmes.ts) and not counted twice. Power plants are investment like any other, so the whole line counts here; it is
 * the consumer factories and the mines that do not get what the plants took (industryInvested). The line's split between
 * heavy and light industry is in its investment (engine/industry.ts): money tilted to heavy industry builds more, to light
 * industry less (`split`).
 */
export function budgetGrowth(e: Pick<Economy, "gdp" | "budget"> & Partial<Pick<Economy, "tilt">>, era: ScenarioId, policyIndustry = 0): { investment: number; taxes: number; split: number } {
  const E = ERAS[era];
  const gdp = Math.max(0.01, e.gdp);
  const ratio = Math.max(0, e.budget.industry / gdp - policyIndustry) / E.industry;
  const investment = ratio >= 1 ? Math.min(INVEST_MAX, INVEST_GAIN * Math.log2(ratio)) : Math.max(-INVEST_MAX_LOSS, INVEST_LOSS * Math.log2(Math.max(ratio, 1 / 8)));
  const taxes = Math.max(0, e.budget.revenue / gdp - E.revenue[0] - TAX_ROOM) * 100 * TAX_DRAG;
  const split = splitGrowth(tiltOf(e), ratio);
  return { investment: round(investment + split, 2), taxes: round(taxes, 2), split };
}

// --- the state's upkeep: the "other" line ------------------------------------

/** The era's floor for the state's running costs, share of GDP: a little under what the leanest of its usual budgets (a poor country's) leaves for them. */
const OTHER_FLOOR = (era: ScenarioId) => 0.12 * ERAS[era].revenue[1];
/** The state's running costs take at least this share of what it collects: every starting budget leaves them that much. */
const OTHER_OF_REVENUE = 0.15;
/** Points of growth a state run down to nothing costs a year: roads, power lines and offices decaying, permits and courts stalled. */
const UPKEEP_DRAG = 2.5;
/** Years over which the "other" line kept low wears the state down (the time constant), and over which restoring it mends it. */
const NEGLECT_YEARS = 1.5;
const MEND_YEARS = 1;
/** One answer may take the "other" line no lower than this share of its usual level, nor cut more than this share of it at once. */
const OTHER_TURN_FLOOR = 0.5;
const OTHER_TURN_CUT = 0.25;

/** What one ministry the government created adds to the state's usual running costs, and what one it closed saves (its work goes elsewhere). */
export const MINISTRY_UPKEEP = 0.02;
export const MINISTRY_SAVING = 0.015;

/**
 * How the player's cabinet weighs on the "other" line's usual share: each ministry created adds its offices, staff and
 * buildings, each standard one closed saves a little less than it cost (engine/ministries.ts). Other countries, and the
 * standard eight, are the usual.
 */
export function cabinetUpkeep(state: Partial<Pick<GameState, "cabinetShape" | "player">>, tag: string): number {
  if (tag !== state.player || !state.cabinetShape) return 1;
  const created = state.cabinetShape.created?.length ?? 0;
  const closed = state.cabinetShape.closed?.length ?? 0;
  return Math.max(0.8, 1 + MINISTRY_UPKEEP * created - MINISTRY_SAVING * closed);
}

/**
 * The usual share of GDP for the "other" line – the administration, police,
 * courts, roads and the state's upkeep: a seventh of what the government's
 * taxes would bring all collected (structuralRevenue: taxes lost to inflation
 * or arrears open a deficit, they do not shrink the state – the PM's A4 (c)),
 * never less than the era's floor, and more for a cabinet with ministries of
 * its own making (cabinetUpkeep). Above it more brings little; below it the
 * state runs down.
 */
export function otherNorm(e: Pick<Economy, "gdp" | "budget" | "war" | "collected" | "taxBase">, era: ScenarioId, cabinet = 1): number {
  // War taxes are raised for the war (Economy.war), not for the offices.
  const collected = Math.max(0, structuralRevenue(e) - WAR_TAXES * (e.war ?? 0));
  return Math.max(OTHER_FLOOR(era), (OTHER_OF_REVENUE * collected) / Math.max(0.01, e.gdp)) * cabinet;
}

/** A line within a tenth of its usual share is the usual: war taxes or a deficit closed by taxes do not run the state down. */
const OTHER_GRACE = 0.9;

/** How far the "other" line falls short of its usual share, 0–1: none within a tenth of it, about half at half of it, all at nothing. */
export function otherShortfall(e: Pick<Economy, "gdp" | "budget" | "war" | "collected" | "taxBase">, era: ScenarioId, cabinet = 1): number {
  return clamp(1 - e.budget.other / Math.max(0.01, e.gdp) / otherNorm(e, era, cabinet) / OTHER_GRACE, 0, 1);
}

/** The state's run-down after `years`: towards the shortfall – deeper the further and the longer the line is cut – and mended, a little faster, as it is restored. */
export function advanceNeglect(was: number, shortfall: number, years: number): number {
  const tau = shortfall > was ? NEGLECT_YEARS : MEND_YEARS;
  const next = was + (shortfall - was) * (1 - Math.exp(-Math.max(0, years) / tau));
  return next < 0.001 ? 0 : round(next, 4);
}

/** What a run-down state costs growth, points a year (none or negative). */
export const upkeepDrag = (neglect = 0) => -round(UPKEEP_DRAG * clamp(neglect, 0, 1), 2);

/** Holds one answer's cut of the "other" line: never below half its usual level in one go, nor more than a quarter of it at once below that level. */
function limitOther(value: number | undefined, current: Economy, era: ScenarioId | undefined): number | undefined {
  if (value === undefined || !era) return value;
  const norm = otherNorm(current, era) * current.gdp;
  if (value >= norm) return value;
  return budgetFigure(Math.max(value, Math.min(current.budget.other, Math.max(norm * OTHER_TURN_FLOOR, current.budget.other * (1 - OTHER_TURN_CUT)))));
}

/**
 * The shares of GDP the budget is judged against, for the panel's hints: the
 * era's usual industry line, the social line the people's provision is
 * measured by (a rich country's or a poor one's, as engine/provision.ts
 * judges it), and the tax take past which growth is held back.
 */
export function budgetNorms(state: Pick<GameState, "regions" | "scenarioId"> & Partial<Pick<GameState, "countries" | "cabinetShape" | "player" | "colonies" | "date">>, tag: string, map: Record<string, MapRegion> | null): { industry: number; social: number; taxes: number; other: number } {
  const E = ERAS[state.scenarioId];
  // A colony's welfare is a poor country's, the metropole's own soil's its own (Holdings).
  const held = (map ? holdingsOf(state, map, tag).get(tag) : undefined) ?? noHoldings();
  const e = state.countries?.[tag]?.economy;
  return { industry: E.industry, social: socialNormOf(state.scenarioId, held), taxes: E.revenue[0] + TAX_ROOM, other: e ? otherNorm(e, state.scenarioId, cabinetUpkeep(state, tag)) : OTHER_FLOOR(state.scenarioId) };
}

/** The share of GDP the policies at work add to the industry line (engine/programmes.ts). */
function policyIndustry(country: Pick<GameState["countries"][string], "programmes">, date: string): number {
  return (country.programmes ?? []).reduce((s, p) => s + (p.until > date ? (p.lines?.industry ?? 0) : 0), 0);
}

/** A war on soil whose `share` of the people live on a front, fought for `years`: the share of output it holds back. */
export function homeWarLoss(share: number, years = 0): number {
  if (share <= 0.003) return 0;
  return Math.min(HOME_WAR_MAX, HOME_WAR * Math.min(1, share / HOME_WAR_FULL) + HOME_WAR_FRONT * share) * (HOME_WAR_KEPT + (1 - HOME_WAR_KEPT) * Math.exp(-Math.max(0, years) / HOME_WAR_ADAPT));
}

/**
 * The transformational recession (O. Blanchard and M. Kremer, "Disorganization", QJE 112(4), 1997): when a plan's
 * coordination ends, or a union's common market breaks, supply links break before new ones form, and output falls for
 * two or three years – Poland in 1990–91 (about −7% and −7%), Czechoslovakia in 1991 (about −11%), Russia in 1992–94
 * (−14.5%, −8.7%, −12.7%; EBRD Transition Report 1994–95), its plan's end first and the rouble zone's later. A break is
 * felt as it comes: what is broken builds into a loss
 * of level over about BUILD and mends with a half-life of HALF, faster with every trade deal (REBUILD). A plan restored
 * leaves no market to disorganise. A gradual freeing – China's and Vietnam's dual track – breaks the same in sum, but a
 * part mends before the next is broken, so the bottom is shallower; its price is the overhang the plan still builds.
 *
 * DIS_PLAN: the loss in store for a whole plan dropped at once. A calibration to Poland's 1990, a plan of some nine
 * tenths dropped in January (Balcerowicz): about −7% that year, the queues let out besides – some 0.52 of the store is felt
 * in the first year, 0.56 by the second, the bottom.
 */
export const DIS_PLAN = 0.2;
/**
 * DIS_LINKS: the loss in store when a union's market breaks, for an heir that traded only within it; each heir by the share
 * of the union's output that was not its own – a small republic leaned on the union's market more than its core. The
 * market breaks in two steps (UNION_BREAK). A calibration, as ranges, to the paths of Russia in 1992–94 and of Ukraine,
 * Belarus and Kazakhstan in 1992–93 (World Bank and EBRD series): the heirs fall later than Russia, which falls again in
 * 1993–94 (the PM's answer of 21 November). With the zone ended in mid-1993, a silent game master: Russia −15.6%, −9.6%,
 * −2.2% in 1992–94 (history −14.5%, −8.7%, −12.7%); Ukraine, Belarus and Kazakhstan −15% to −21% in 1992 (about −5% to
 * −10%: their plan's end and the zone's prices weigh there, not links) and −12% to −14% in 1993 (−8% to −14%).
 */
export const DIS_LINKS = 0.2;
/**
 * UNION_BREAK: the share of a union's market its end breaks. The rest held while its heirs paid in one money, and broke
 * when the money divided them: a member leaving the currency zone, or its end (engine/zones.ts) – Ukraine's trade with
 * Russia fell with the karbovanets of November 1992, Belarus's and Kazakhstan's with Russia's new roubles of July 1993. A
 * calibration.
 */
export const UNION_BREAK = 0.2;
/** BUILD: years over which a break is felt (an e-folding): the bottom comes some a year and a half after it. A calibration. */
const BUILD = 1;
/** HALF: the half-life of a loss of links once felt, years: Poland grew again from 1992; a calibration to it. */
const HALF = 2;
/**
 * REBUILD: how fast a trade deal mends broken links, a year, for a partner as big as the country or bigger (the deal's
 * gain, engine/policies.ts: much from a big partner, little from a small one): a full one doubles the pace of mending.
 * A deal with a former member of one's union counts FORMER times: the links to mend are with it (Poland's and the Baltic
 * states' turn to the West mended theirs with new partners). Calibrations.
 */
const REBUILD = Math.LN2 / HALF;
const FORMER = 2;
/** The deepest loss of links in store, felt and to come: the deepest transition falls without a war (Ukraine, Moldova). A calibration. */
const LINKS_MAX = 0.5;
/** A player's contract (state.deals) weighs as a whole partner when its value is this share of the player's output a year. A calibration. */
const DEAL_FULL = 0.1;

/** Links broken and their loss, as a country carries them from turn to turn (Economy.disorder, OutputLosses.links). */
export interface Links {
  /** Felt: the loss of level, share of output. */
  links: number;
  /** In store: broken, not yet felt. */
  pending: number;
}

/**
 * A turn of the transformational recession: the plan dropped this turn (`plan`, the share of prices that left the plan)
 * and a share taken back (`restored`, with `planned`, the plan after it) start or end breaks; `rebuild` is the trade deals'
 * weight (rebuildOf). Exact for any turn's length: what is in store is felt at 1/BUILD a year, the felt mends at
 * ln 2/HALF, both faster by the deals.
 */
export function disorganise(was: Links, cause: { plan?: number; restored?: number; planned?: number; rebuild?: number }, years: number): Links {
  const planned = clamp(cause.planned ?? 0, 0, 1);
  const restored = clamp(cause.restored ?? 0, 0, 1);
  // A plan taken back leaves less market to disorganise: the broken links go with the share of prices it holds again.
  const keep = restored > 0 ? clamp((1 - planned) / Math.max(0.01, 1 - planned + restored), 0, 1) : 1;
  const links = Math.max(0, was.links) * keep;
  const pending = Math.min(Math.max(0, was.pending) * keep + DIS_PLAN * clamp(cause.plan ?? 0, 0, 1), Math.max(0, LINKS_MAX - links));
  const y = Math.max(0, years);
  const a = 1 / BUILD;
  const b = Math.LN2 / HALF;
  const r = REBUILD * Math.max(0, cause.rebuild ?? 0);
  const felt = links * Math.exp(-(b + r) * y) + ((pending * a) / (a - b)) * (Math.exp(-(b + r) * y) - Math.exp(-(a + r) * y));
  const keepUp = (v: number) => (v < 0.0005 ? 0 : round(v, 4));
  return { links: keepUp(felt), pending: keepUp(pending * Math.exp(-(a + r) * y)) };
}

/**
 * The trade deals' weight in mending broken links: each trade agreement in force by its gain against the most a deal
 * gives (engine/policies.ts, the partner's size against the country's), the player's contracts by their value against
 * DEAL_FULL of its output; a former member of one of its unions counts FORMER times.
 */
export function rebuildOf(state: Pick<GameState, "countries" | "date"> & Partial<Pick<GameState, "unions" | "deals" | "player">>, tag: string): number {
  const c = state.countries[tag];
  if (!c?.economy) return 0;
  const unions = (state.unions ?? []).map((u) => new Set([u.union, ...u.republics.map((r) => r.tag)]));
  const weigh = (partner: string) => (unions.some((u) => u.has(tag) && u.has(partner)) ? FORMER : 1);
  const most = Math.max(0.01, PROGRAMMES.trade.growth);
  let sum = 0;
  for (const p of c.programmes ?? []) if (p.kind === "trade" && p.until > state.date && p.with) sum += clamp((p.gain ?? 0) / most, 0, 1) * weigh(p.with);
  if (tag === state.player && c.economy.gdp > 0)
    for (const d of state.deals ?? []) if (d.status === "active") sum += clamp(d.value / (DEAL_FULL * c.economy.gdp), 0, 1) * weigh(d.partner);
  return round(sum, 3);
}

/** The losses of level together, as one share of output: each takes its share of what the others leave. */
export function lossOf(losses: OutputLosses | undefined): number {
  if (!losses) return 0;
  const left = (["queues", "power", "trade", "war", "bombing", "links"] as const).reduce((k, key) => k * (1 - clamp(losses[key] ?? 0, 0, 1)), 1);
  return Math.min(LOSSES_MAX, 1 - left);
}

/** What the output of a country lost to every standing cause comes to, share of what it would make: the levels and the mobilisation's strain. */
export const heldDown = (e: Pick<Economy, "losses" | "strained">) => 1 - (1 - lossOf(e.losses)) * (1 - (e.strained ?? 0));

/**
 * The losses of level a country's standing causes hold it at now: the shortage of electricity over the last turn, trade
 * cut off (`trade`, $bn a year: imports gone without once the stores are empty, exports lost), the war on its own soil,
 * and strategic bombing (`bombed`, the share of output it takes a year), which wears the economy down towards three years
 * of it while it lasts and is repaired once it stops, in a time that follows the damage, the era and the industry (repairYears).
 */
export function outputLosses(
  was: OutputLosses | undefined,
  ctx: { short: number; trade: number; potential: number; atHome: number; warYears: number; bombed: number; years: number; overhang?: number; links?: number; year?: number; lean?: number },
): OutputLosses {
  const out: OutputLosses = {};
  const set = (key: keyof OutputLosses, v: number) => {
    if (v >= 0.0005) out[key] = round(v, 4);
  };
  set("queues", Math.min(QUEUE_LOSS_MAX, QUEUE_LOSS * Math.max(0, ctx.overhang ?? 0)));
  set("power", POWER_LOSS * clamp(ctx.short, 0, 1));
  set("trade", Math.min(TRADE_LOSS_MAX, ctx.potential > 0 ? Math.max(0, ctx.trade) / ctx.potential : 0));
  set("war", homeWarLoss(ctx.atHome, ctx.warYears));
  set("links", Math.max(0, ctx.links ?? 0));
  const bombedWas = was?.bombing ?? 0;
  const target = BOMB_LEVEL * Math.max(0, ctx.bombed);
  set("bombing", target >= bombedWas ? bombedWas + Math.min(target - bombedWas, ctx.bombed * ctx.years) : bombedWas - (bombedWas - target) * (1 - Math.exp(-ctx.years / repairYears(bombedWas, ctx.year, ctx.lean))));
  return out;
}

/**
 * The industry line as the consumer factories and the mines read it (engine/development.ts), $bn a year: the line is spent
 * once – the research pool takes its share (RESEARCH_POOL, engine/research.ts), the plants under construction what they
 * took over the last turn (`plants`, engine/energy.ts), and the rest builds factories and works the mines. Read against the
 * era's usual line, whose research share and ordinary plants (about a seventh of it, the world's GDP-weighted median) are
 * part of the usual too, so only the plants' spending past their usual share comes off.
 */
export function industryInvested(industry: number, plants = 0, effort = 1): number {
  const line = Math.max(0, industry);
  // A country that puts more than its era's usual into research takes it out of the factories (engine/researchEffort.ts).
  const research = Math.min(1, RESEARCH_POOL.industry * Math.max(0, effort)) * line;
  const built = Math.max(PLANTS_USUAL * line, Math.max(0, plants));
  const rest = Math.max(0, line - research - built);
  // As a line of the usual shape: the rest scaled back up by the share the usual line leaves for it.
  return rest / (1 - RESEARCH_POOL.industry - PLANTS_USUAL);
}

/** Years from one day to another. */
const yearsBetween = (from: string, to: string) => Math.max(0, (Date.parse(to) - Date.parse(from)) / (365.25 * 86_400_000));

/** Years since the oldest war a country is fighting began, on `date`. */
function yearsAtWar(state: Partial<Pick<GameState, "wars">>, tag: string, date: string): number {
  const since = (state.wars ?? []).filter((w) => w.attackers.includes(tag) || w.defenders.includes(tag)).map((w) => w.since).sort()[0];
  return since ? Math.max(0, (Date.parse(date) - Date.parse(since)) / (365.25 * 86_400_000)) : 0;
}

// --- the trend each economy drifts to --------------------------------------

/** Growth of income per head at the frontier – the richest large economies – by era, % a year. */
const FRONTIER: [number, number][] = [
  [1914, 1.3],
  [1939, 1.6],
  [1950, 2.3],
  [1964, 2.6],
  [1975, 1.9],
  [1991, 1.8],
  [1999, 1.9],
  [2014, 1.3],
  [2022, 1.2],
];
/** A table of years read in a year: straight between its years, held beyond them (the world's pace is the calendar's, whatever date the game began on). */
function byYear(table: [number, number][], year: number): number {
  if (year <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [y1, v1] = table[i];
    if (year <= y1) {
      const [y0, v0] = table[i - 1];
      return v0 + ((v1 - v0) * (year - y0)) / (y1 - y0);
    }
  }
  return table[table.length - 1][1];
}
/**
 * Points of growth for each step of e between a country's income per head and the frontier's, at full capability
 * (conditional convergence, about 2% of the log gap a year): strongest in the post-war boom, when Europe and Japan
 * rebuilt and copied, weaker once most of the world could read and the gaps that remained were institutions'.
 */
const CATCH_UP: [number, number][] = [
  [1914, 1.5],
  [1939, 1.5],
  [1950, 2.2],
  [1964, 2],
  [1975, 1.4],
  [1991, 1.1],
  [1999, 1.2],
  [2014, 1.2],
  [2022, 1.1],
];
/** The gap a rich country does not close: catching up starts below two thirds of the frontier's income. */
const CLUB = Math.log(1.5);
const CATCH_UP_MAX = 6;
/** A large economy sets the frontier, a small oil state does not: thousands of people. */
const FRONTIER_PEOPLE = 10_000;
/** The trend's bounds, % a year: a country's drift is never a boom or a collapse of its own. */
const TREND_BOUNDS = [-3, 11] as const;
/** How well a kind of government turns a gap into growth: planned economies did well in the 1950s, badly by the 1980s. */
const REGIME_CAPABILITY: Record<RegimeKind, number> = { democracy: 1, limited: 0.85, party: 0.85, autocracy: 0.75, military: 0.75 };
const PARTY_ERA: [number, number][] = [
  [1914, 0.8],
  [1939, 0.9],
  [1950, 0.9],
  [1964, 0.8],
  [1975, 0.7],
  [1991, 0.6],
  [1999, 0.85],
];

/** How a country was governed on the start date, by the date's table (engine/abroad.ts regimeAtStart, read here without politics): the player's, which keeps no politics abroad. */
function regimeOnDate(era: ScenarioId, tag: string): RegimeKind {
  const table = REGIMES[era];
  for (const kind of ["democracy", "limited", "party", "military"] as const) if (table[kind].split(/\s+/).includes(tag)) return kind;
  return "autocracy";
}

/** What the trends of a turn read once: each country's people, their literacy on the start date and their natural growth; the frontier's income per head. */
export interface TrendBasis {
  people: Map<string, number>;
  literate: Map<string, number>;
  growth: Map<string, number>;
  frontier: number;
}

/** One pass over the provinces: people by the country that counts them, with the start's literacy and the map's natural growth. */
export function trendBasis(state: Pick<GameState, "countries" | "regions" | "scenarioId">, map: Record<string, MapRegion>): TrendBasis {
  const people = new Map<string, number>();
  const literate = new Map<string, number>();
  const growth = new Map<string, number>();
  const known = new Map<string, number>();
  for (const [id, r] of Object.entries(state.regions)) {
    const p = map[id];
    if (!p) continue;
    const n = peopleIn(r, p);
    if (n <= 0) continue;
    const tag = countsFor(r);
    let l = known.get(p.adm0);
    if (l === undefined) known.set(p.adm0, (l = literacyAtStart(p, state.scenarioId)));
    people.set(tag, (people.get(tag) ?? 0) + n);
    literate.set(tag, (literate.get(tag) ?? 0) + n * l);
    growth.set(tag, (growth.get(tag) ?? 0) + n * (p.gr ?? 0));
  }
  let frontier = 0;
  for (const [tag, n] of people) {
    literate.set(tag, (literate.get(tag) ?? 0) / n);
    growth.set(tag, (growth.get(tag) ?? 0) / n);
    const gdp = state.countries[tag]?.economy?.gdp ?? 0;
    if (n >= FRONTIER_PEOPLE && gdp > 0) frontier = Math.max(frontier, gdp / n);
  }
  return { people, literate, growth, frontier };
}

/** A country's trend and what it is made of, % a year. */
export interface Trend {
  trend: number;
  /** The frontier's growth of income per head. */
  frontier: number;
  /** Catching up with the frontier, as far as the country's capability allows. */
  catchUp: number;
  /** Its people's natural growth, the map's pace moved by its demography (engine/society.ts). */
  people: number;
  /** How much of its gap it can turn into growth, 0–1.2: schooling, government, stability, openness, peace. */
  capability: number;
  /** Its income per head against the frontier's, 0–1. */
  income: number;
}

/**
 * Income a head at home against the frontier's, 0–1: the people-weighted income (provinceIncome) of a country's provinces
 * in the modern country its capital lies in (engine/capitals.ts), against the highest such of a state with
 * FRONTIER_PEOPLE or more there. An empire's own income, not its colonies' average: Britain's of 1939 near America's, where
 * the average over all its people, India's among them, is an eighth of it (countryTrend's income). What a war's lenders at
 * home answer to (crises.ts warLending), and its controls over prices (warControls).
 */
export function homeIncomes(state: Pick<GameState, "regions" | "countries" | "scenarioId">, map: Record<string, MapRegion>): Map<string, number> {
  const tags = Object.keys(state.countries).filter((t) => state.countries[t]?.economy);
  const capitals = capitalsOf(state, tags, map);
  const home = new Map<string, string>();
  for (const [tag, c] of capitals) if (c.id && map[c.id]) home.set(tag, map[c.id].adm0);
  const sums = new Map<string, { people: number; income: number }>();
  for (const [id, r] of Object.entries(state.regions)) {
    const m = map[id];
    if (!m || home.get(r.owner) !== m.adm0) continue;
    const n = peopleIn(r, m);
    if (n <= 0) continue;
    const s = sums.get(r.owner) ?? sums.set(r.owner, { people: 0, income: 0 }).get(r.owner)!;
    s.people += n;
    s.income += n * provinceIncome(m, state.scenarioId);
  }
  let frontier = 0;
  for (const s of sums.values()) if (s.people >= FRONTIER_PEOPLE) frontier = Math.max(frontier, s.income / s.people);
  const out = new Map<string, number>();
  if (frontier <= 0) return out;
  for (const [tag, s] of sums) out.set(tag, round(clamp(s.income / s.people / frontier, 0.001, 1), 3));
  return out;
}

/**
 * The growth a country's economy drifts to: the frontier's growth of income
 * per head, plus catching up – one to two points (by era) for each step of e
 * between its income per head and two thirds of the frontier's, at most six – times what
 * it can make of the gap (literacy past 30%, its kind of government, its
 * stability, trade open or cut, peace or a war at home), plus its people's
 * natural growth. Japan, West Germany and Italy of 1950 or South Korea of
 * 1964 catch up fast; a country that cannot read, an unstable, closed or
 * war-torn one lags; a rich one grows at the frontier's pace.
 */
export function countryTrend(
  state: Pick<GameState, "countries" | "scenarioId" | "date"> & Partial<Pick<GameState, "player" | "politics" | "society" | "wars">>,
  tag: string,
  basis: TrendBasis,
  ctx: { exportCut?: number; atHome?: number } = {},
): Trend {
  const era = state.scenarioId;
  const country = state.countries[tag];
  const e = country?.economy;
  const n = basis.people.get(tag) ?? 0;
  const year = yearFraction(state.date);
  const frontier = round(byYear(FRONTIER, year), 2);
  if (!e || n <= 0 || basis.frontier <= 0) return { trend: ERAS[era].trend, frontier, catchUp: 0, people: 0, capability: 0, income: 1 };
  const income = clamp(e.gdp / n / basis.frontier, 0.001, 1);
  const years = Math.max(0, year - Number(era));
  const literate = literacyNow(basis.literate.get(tag) ?? 50, years, state.society?.[tag]?.shift?.literate ?? 0);
  const regime = country.domestic?.regime ?? regimeOnDate(era, tag);
  const stability = country.domestic?.stability ?? (tag === state.player && state.politics ? 100 - state.politics.unrest : 60);
  const atWar = fighting(state, tag);
  const human = clamp((literate - 30) / 65, 0, 1) ** 1.5;
  const governed = REGIME_CAPABILITY[regime] * (regime === "party" ? byYear(PARTY_ERA, year) / 0.85 : 1);
  const steady = clamp(0.4 + stability / 100, 0.5, 1.2);
  const open = clamp(1 - 0.8 * e.tradeCut, 0.3, 1) * (1 - 0.5 * clamp(ctx.exportCut ?? 0, 0, 1));
  const peace = atWar ? 0.85 * clamp(1 - 3 * (ctx.atHome ?? 0), 0.2, 1) : 1;
  const capability = round(human * governed * steady * open * peace, 2);
  const catchUp = round(clamp(byYear(CATCH_UP, year) * capability * Math.max(0, -Math.log(income) - CLUB), 0, CATCH_UP_MAX), 2);
  const people = round(clamp((basis.growth.get(tag) ?? 0) + (state.society?.[tag]?.drift ?? 0), -2, 4), 2);
  return { trend: round(clamp(frontier + catchUp + people, TREND_BOUNDS[0], TREND_BOUNDS[1]), 2), frontier, catchUp, people, capability, income: round(income, 3) };
}

/**
 * The engine's causes of a country's growth now, for the panel and the game
 * master: the trend, its policies, its industry budget and taxes, the
 * state's upkeep; beside them what holds its output below its level – trade
 * cut off, the war at home, a shortage of electricity, bombing, the strain
 * of a long mobilisation – as they stood after the last turn; and a
 * crisis's cap over them all.
 */
export function growthCauses(
  state: Pick<GameState, "countries" | "regions" | "scenarioId" | "date"> & Partial<Pick<GameState, "player" | "wars" | "politics" | "sanctions" | "society" | "energy">>,
  tag: string,
  map: Record<string, MapRegion> | null,
  accounts?: Accounts,
  exportCut = 0,
): GrowthCauses | null {
  const country = state.countries[tag];
  const e = country?.economy;
  if (!e) return null;
  const { investment, taxes } = budgetGrowth(e, state.scenarioId, policyIndustry(country, state.date));
  // A colony's land is not the metropole's home (engine/colonialLand.ts): a colonial war is fought abroad.
  const share = map && fighting(state, tag) ? (frontsAtHome(state.regions, map, colonialOf(state, map).land).get(tag) ?? 0) : 0;
  const pct = (v: number | undefined) => round((v ?? 0) * 100, 1);
  const limits = crisisLimits(e, accounts, state.scenarioId, state.date);
  return {
    trend: map ? countryTrend(state, tag, trendBasis(state, map), { exportCut, atHome: share }).trend : ERAS[state.scenarioId].trend,
    policies: programmeShift(country, state.date).growth,
    investment,
    taxes: -taxes,
    upkeep: upkeepDrag(e.neglect),
    losses: { queues: pct(e.losses?.queues), trade: pct(e.losses?.trade), war: pct(e.losses?.war), power: pct(e.losses?.power), bombing: pct(e.losses?.bombing), links: pct(e.losses?.links), strain: pct(e.strained) },
    ...(limits.growthCap !== undefined && limits.capBy ? { cap: { value: limits.growthCap, by: limits.capBy } } : {}),
  };
}

/**
 * How far a country's state reaches, 0–1: the revenue it collects, share of GDP, against a rich state's of the era – the
 * offices, registers and police that tax are those that call men up (engine/mobilisation.ts draftPace). It moves as collection does when a state collapses or reforms.
 */
export function fiscalReach(state: Pick<GameState, "countries" | "scenarioId">, tag: string): number {
  const e = state.countries[tag]?.economy;
  return e && e.gdp > 0 ? Math.min(1, Math.max(0, e.budget.revenue / e.gdp / ERAS[state.scenarioId].revenue[0])) : 1;
}

/**
 * The most soldiers a country can add to its army of `troops` thousand, thousands: no more than are left of the people it
 * could put in uniform (Accounts.mobilisable), a demilitarisation's limit (limitsOn) and the men it can arm
 * (engine/arsenal.ts armsRoom). What the turn's call-up is held to, and what the briefing prices a war's call-up by.
 */
export function callUpRoom(state: Pick<GameState, "countries" | "scenarioId"> & Partial<Pick<GameState, "alliances">>, tag: string, troops: number, mobilisable: number | undefined): number {
  const cap = limitsOn(state, tag)?.troops;
  return Math.min(mobilisable !== undefined ? Math.max(0, mobilisable - troops) : Infinity, cap === undefined ? Infinity : Math.max(0, cap - troops), armsRoom(state, tag));
}

/**
 * The trained reserves a country really has for a call to its allies' line (engine/mobilisation.ts CallContext.reservists),
 * thousands: the scenario's count where it gives one, else its trained classes (Accounts.trained) unless its army is one of
 * volunteers, which keeps none on paper (engine/army.ts volunteerArmy). What the turn's call-up and the briefing's price read.
 */
export function reservistsOf(state: Pick<GameState, "scenarioId" | "date">, tag: string, a: Pick<Accounts, "trained"> | undefined): number {
  return a && (ECONOMY_SEEDS[state.scenarioId]?.[tag]?.trained !== undefined || !volunteerArmy(tag, yearOf(state.date))) ? a.trained : 0;
}

/** The state the economy reads (advanceEconomies). */
type EconomyState = Pick<GameState, "countries" | "regions" | "scenarioId" | "date"> & Partial<Pick<GameState, "player" | "wars" | "politics" | "research" | "society" | "energy" | "seed" | "id" | "turn" | "alliances" | "plans" | "garrisons" | "variant" | "aid" | "unions">>;

/**
 * What the economy reads once a turn for its governments' war call-ups (engineCallUp): each country's accounts, how much
 * of its land the enemy fights on, the owners of land, who could march onto whose soil (a general mobilisation's weight)
 * and whose land touches whose (a total war's footing across the sea).
 */
export interface CallUpWorld {
  regions: Record<string, MapRegion> | null;
  accounts: Map<string, Accounts> | null;
  fronts: Map<string, number>;
  landed: Set<string>;
  borders: ReturnType<typeof homeBorders> | null;
  contacts: Set<string> | null;
}

/** The context of the turn's call-ups, as the economy reads it at the turn's start (advanceEconomies). */
export function callUpWorld(
  state: EconomyState,
  regions: Record<string, MapRegion> | null,
  neighbors: Record<string, string[]> | null,
  accounts = regions ? nationalAccounts(state, regions) : null,
  colonialLand = regions ? colonialOf(state, regions).land : null,
): CallUpWorld {
  const fronts = regions && colonialLand ? frontsAtHome(state.regions, regions, colonialLand) : new Map<string, number>();
  const landed = landOwners(state.regions);
  besideItsCountry(state, fronts, landed);
  // Who could march onto whose soil: what a general mobilisation weighs.
  const borders = regions && neighbors && colonialLand && state.wars?.length ? homeBorders({ regions: state.regions, wars: state.wars }, regions, neighbors, colonialLand) : null;
  // Whose land touches whose: what a total war's footing reads across the sea (engine/mobilisation.ts totalWarArmy).
  const contacts = borders && neighbors ? landContacts(state, neighbors) : null;
  return { regions, accounts, fronts, landed, borders, contacts };
}

/**
 * A government's war call-up by so many years from the turn's start (engine/mobilisation.ts warCallUpParts), in the
 * economy's context: the enemy at its door, its share of its allies' gap with none there (alliesGap), a total war's
 * footing (totalWarArmy), whether it can pay and refill its army – read once, for any span. The economy's call-up at the
 * turn's end is this, and so are the men a turn's fronts fight with over its days (engine/turnArmies.ts).
 */
export function engineCallUp(
  state: EconomyState,
  tag: string,
  a: Accounts,
  world: CallUpWorld,
  will: number | undefined,
  /** At no war, the belligerents it fears at its door (engine/mobilisation.ts neutralDoors): armed neutrality. */
  neutral?: ReadonlyMap<string, number>,
): (years: number) => { total: number; recruits: number } {
  const before = state.countries[tag]?.economy;
  if (!before) return () => ({ total: 0, recruits: 0 });
  const { regions, accounts, borders, contacts } = world;
  const atWar = fighting(state, tag);
  const atHome = atWar ? (world.fronts.get(tag) ?? 0) : 0;
  const ordered = state.countries[tag]?.mobilising;
  const callState = { countries: state.countries, wars: state.wars ?? [], date: state.date, regions: state.regions, garrisons: state.garrisons };
  // With no enemy at its door, its share of what its allies at theirs lack (engine/mobilisation.ts alliesGap).
  const overseas = atWar && borders && regions && !enemyAtDoor(callState, tag, borders.get(tag)) ? alliesGap(callState, tag, borders, regions, accounts ?? undefined, state.player) : 0;
  // The reserves it really has for that: the scenario's count, else none on paper for an army of volunteers.
  const reservists = reservistsOf(state, tag, a);
  // A total war's footing: an army as large as its enemies' (engine/mobilisation.ts totalWarArmy). The player's government
  // drafts for one only by its orders: the engine calls up its reserves against the enemy at its door or on its soil.
  const footing = atWar && contacts && tag !== state.player ? totalWarArmy(callState, tag, contacts, enemyAtDoor(callState, tag, borders?.get(tag)), a.homeMobilisable) : 0;
  const unpaid = (atWar || !!neutral?.size) && cannotPayCallUp(state, tag, before, regions);
  const cut = atWar && refillCut(state, tag, will);
  return (years) =>
    warCallUpParts(callState, tag, {
      atWar,
      atHome,
      mobilisable: a.mobilisable,
      years,
      trained: a.trained,
      borders: borders?.get(tag),
      reserves: accounts ?? undefined,
      unpaid,
      cut,
      holder: !world.landed.has(tag),
      mobilising: ordered !== undefined && ordered <= state.date,
      overseas,
      footing,
      pool: a.homeMobilisable,
      reach: a.reach,
      reservists,
      neutral,
    });
}

/**
 * Moves every economy forward by one turn of `years`. The model's changes
 * land first (troops limited by who is left to call up, growth within
 * bounds of the engine's causes); what it leaves alone, the engine moves by
 * cause:
 * - growth drifts back towards the era's trend, more with industry
 *   spending past the era's usual share and less with taxes far past its
 *   usual take or a state run down; a crisis caps it whatever the model says;
 * - standing causes hold output below its level while they last and give it
 *   back as they go (Economy.losses): trade cut off, a shortage of
 *   electricity, a war on the country's own soil, strategic bombing – levels,
 *   not tolls on growth that compound for as long as the cause stands;
 * - men called up from work take their share of output with them, and men
 *   sent home in peace bring it back where there are jobs;
 * - a government abroad at war raises its army budget to a war footing,
 *   and gives the rise back after the peace;
 * - inflation drifts back towards the era's norm, held up by a deficit (its
 *   pull bounded), cut imports and a shortage as deep as it is, and driven up
 *   by a deficit printed as far as it is printed;
 * - unemployment follows growth against the trend and output lost or given
 *   back by the standing causes, and falls as men are called up;
 * - a bigger army costs more: half its budget follows the number of soldiers;
 * - a blockade the model reported fades once the country is at peace, never
 *   below the sanctions in force;
 * - GDP grows with real growth and the dollar, an untouched budget keeps its
 *   share of GDP, and a government abroad with a deficit it cannot carry
 *   trims spending and raises taxes;
 * - the interest on the debt is paid every turn; a deficit with it is met
 *   partly from the reserves while they stand above half the era's normal
 *   holdings, the rest borrowed – or printed, as far as lenders will not lend
 *   (crises.ts crisisLimits: a government without reserves past a tenth of
 *   GDP a year or past one and a half years of GDP in debt, and anyone for
 *   some years after a default); a surplus pays down half of what is owed and
 *   puts the rest by; the trade in strategic resources moves the reserves,
 *   and the rest of the economy pulls them back into a band of half to twice
 *   the era's normal holdings (less so when trade is cut); what the reserves
 *   cannot cover is borrowed; debt past three years of GDP is defaulted on,
 *   the player's as any other's;
 * - goods bought abroad for the people are paid from the reserves
 *   (engine/development.ts goodsLine);
 * - the consumer factories and the mines worked harder move with the
 *   industry line, less what the plants under construction took past their
 *   usual share, the policies that build and the research lead
 *   (engine/development.ts);
 * - a country whose imports are cut lives off its stores, which refill by
 *   the imports that still come.
 * Pure; returns the new economies by country.
 */
export function advanceEconomies(
  state: EconomyState,
  changes: EconomyChange[],
  years: number,
  regions: Record<string, MapRegion> | null,
  /** Imports cut off by sanctions (engine/trade.ts), on top of what the model reports. */
  cuts: Map<string, number> = new Map(),
  /** Share of exports sanctions take away (engine/trade.ts). */
  exportCuts: Map<string, number> = new Map(),
  /** The map's neighbours: who could march onto whose soil, for the general mobilisation (engine/mobilisation.ts). */
  neighbors: Record<string, string[]> | null = null,
  /**
   * What the prices answer besides the books: how planned each economy is, 0–1, how much of a plan this turn freed
   * (engine/plan.ts plannedness) – the overhang's jump – and how far each plan fell this turn whatever the account of it,
   * the game master's first account of the player's laws too (the market to borrow in it leaves without); and how much
   * wider the bands on the game master's figures are this turn for a country a shock struck (engine/shocks.ts).
   */
  prices: {
    planned?: ReadonlyMap<string, number>;
    freed?: ReadonlyMap<string, number>;
    dropped?: ReadonlyMap<string, number>;
    widen?: ReadonlyMap<string, number>;
    /** A currency zone's members, by zone (engine/zones.ts): they print into one money and share its prices. */
    zones?: readonly (readonly string[])[];
    /** Goods the core's free prices draw out of a zone member that still holds its own, a share of GDP a year (zones.ts OUTFLOW). */
    outflow?: ReadonlyMap<string, number>;
    /** The share of prices a government took back into its plan this turn (disorganise). */
    restored?: ReadonlyMap<string, number>;
    /** Governments whose union's economic reform began this turn: a revision of prices the state still sets, its jump not remembered (JUMP_MEMORY). */
    unionReform?: ReadonlySet<string>;
    /** Administrative rises of prices this turn, the rise of the level each makes (adminRise; engine/policies.ts). */
    raised?: ReadonlyMap<string, number>;
  } = {},
  /** What the books take in at most: the share of its output a centre under its core nation's terms may collect (dealCeiling). */
  books: {
    revenueCap?: ReadonlyMap<string, number>;
    /** Each warring country's will to fight, 0–100 (engine/warMeans.ts willToFight): how far its people pay and lend (compliance). */
    will?: ReadonlyMap<string, number>;
    /** What each country's plants can make of arms this turn, $bn a year (engine/plants.ts ownArms cap): null, no plants read. */
    arms?: (tag: string) => number | null;
    /** The countries that were no more when the turn began and still are (goneCountries): their books stay closed. Missing, read from the state. */
    gone?: ReadonlySet<string>;
  } = {},
  /** The imports the engine itself cut before the turn (sanctions, the war at sea): counted afresh each turn, never carried. */
  engineCuts: { cutBefore?: ReadonlyMap<string, number> } = {},
): Record<string, Economy> {
  const era = ERAS[state.scenarioId];
  const accounts = regions ? nationalAccounts(state, regions) : null;
  // The start date, from which home incomes deflate to dollars of 2019 (warCeiling).
  const startDate = getScenario(state.scenarioId, state.variant).startDate;
  // Dollars of the day to dollars of 2019, and America's income a head in them: the yardstick of parity (atParity).
  const deflator = PRICES[state.scenarioId] * (1 + DOLLAR[state.scenarioId] / 100) ** yearsBetween(startDate, state.date);
  const usAccounts = accounts?.get("usa");
  const usPeople = usAccounts?.soil ? usAccounts.soil.people : (usAccounts?.homeMobilisable ?? 0) / era.mobilise;
  const usGdp = state.countries.usa?.economy?.gdp ?? 0;
  const parity = usPeople > 0 ? (usGdp * 1e6 * (usAccounts?.soil?.share ?? 1)) / usPeople / deflator : 0;
  // Each warring country's will to fight, how far its people pay and lend (compliance).
  const wills = books.will;
  // Each owner's land and people, for what the enemies' aims would take (warStakes): read once, if a war asks.
  const lands = new Map<string, { list: [string, number][]; people: number }>();
  const places = new Map<string, string[]>();
  const colonialLand = regions ? colonialOf(state, regions).land : null;
  // Where the enemy fights on each country's land, whose land is whose, who could march onto whose soil (callUpWorld).
  const world = callUpWorld(state, regions, neighbors, accounts, colonialLand);
  const { fronts, landed, borders } = world;
  // Every country's rivals, and the rivals at the door of each government the engine plays: what its standing army
  // grows toward in peace (engine/mobilisation.ts peaceBuildUp).
  const rivals = new Map<string, Map<string, "hold" | "attack">>();
  for (const tag of Object.keys(state.countries)) {
    const r = rivalsOf(state, tag);
    if (r.size) rivals.set(tag, r);
  }
  const rivalPairs = new Map<string, Set<string>>();
  for (const [tag, r] of rivals) if (tag !== state.player) rivalPairs.set(tag, new Set(r.keys()));
  // Each country's strength in battle and military allies, read once a turn for the build-up's shares.
  const powers = new Map<string, number>();
  const allied = new Map<string, ReadonlySet<string>>();
  const rivalDoors = regions && neighbors && colonialLand && rivalPairs.size ? homeBorders({ regions: state.regions, wars: state.wars ?? [] }, regions, neighbors, colonialLand, rivalPairs) : null;
  // Where each war is fought: what a country at no war measures the danger at its door by (armed neutrality, neutralDoors).
  const warAt = rivalDoors && regions && neighbors && state.wars?.length ? warFronts({ regions: state.regions, wars: state.wars }, regions, neighbors) : null;
  const basis = regions ? trendBasis(state, regions) : null;
  const byCountry = new Map(changes.map((c) => [c.country, c]));
  const strained = { countries: state.countries, wars: state.wars ?? [], date: state.date };
  // Strategic bombing's share of output a year (engine/forces.ts), against each country's people.
  const people = new Map<string, { people: number }>();
  for (const [tag, a] of accounts ?? []) people.set(tag, { people: a.population });
  const bombed = state.wars?.length ? bombing({ countries: state.countries, wars: state.wars, date: state.date }, accounts ? people : undefined) : new Map<string, number>();
  const out: Record<string, Economy> = {};
  // A country that fell this turn closes its books at the turn's end: its last output is what its land carries to the
  // others (followLand), its last prices what a union's heirs take (union.ts wakeRepublics).
  const gone = books.gone ?? goneCountries(state);
  // A currency zone's printing: what its members printed into open prices last turn, over the zone's output – every
  // member's printing is the common money's (engine/zones.ts).
  const pool = new Map<string, number>();
  // Each member's share of the zone's output: the share of the inflation its own printing makes that it feels (freeRide).
  const zoneShare = new Map<string, number>();
  // Income at home against the frontier's (homeIncomes), counted once and only when a country fights.
  let homes: Map<string, number> | undefined;
  // The share of each country's people an enemy holds (crises.ts occupiedShares), counted once and only when controls are read.
  let held: Map<string, number> | undefined;
  const occupied = () => (held ??= regions ? occupiedShares(state, regions) : new Map());
  const homeIncome = (tag: string) => (homes ??= regions ? homeIncomes(state, regions) : new Map()).get(tag) ?? 1;
  // Whether a country's own soil is rich (richAtHome), counted once and only when a debt nears its line.
  let holdings: Map<string, Holdings> | null | undefined;
  const richHome = (tag: string) => {
    if (holdings === undefined) holdings = regions ? holdingsOf(state, regions) : null;
    const h = holdings?.get(tag);
    return h ? richAtHome(h) : false;
  };
  for (const members of prices.zones ?? []) {
    const books = members.map((t) => state.countries[t]?.economy).filter((x): x is Economy => Boolean(x));
    const all = books.reduce((n, x) => n + Math.max(0, x.gdp), 0);
    if (all <= 0) continue;
    const printed = books.reduce((n, x) => n + Math.max(0, x.gdp) * (x.printed ?? 0), 0) / all;
    for (const t of members) pool.set(t, printed);
    for (const t of members) zoneShare.set(t, Math.max(0, state.countries[t]?.economy?.gdp ?? 0) / all);
  }
  for (const [tag, country] of Object.entries(state.countries)) {
    const before = country.economy;
    if (!before) continue;
    const change = byCountry.get(tag) ?? { country: tag };
    const e: Economy = structuredClone(before);
    delete e.shock;
    delete e.war;
    // What is paid outside the budget's lines is counted afresh each turn by those who pay it (payOffBudget).
    delete e.offBudget;
    delete e.armsBill;
    delete e.armsAbroad;
    // What a default wrote off is told for its own turn: one more turn of it would cut the deals' debts again (deals.ts).
    delete e.writtenOff;
    // A country that is no more keeps no books: no taxes, no printing, no growth, no default. They lie as its last day left
    // them, what it owed and held with them, until it has land again (foundBooks). Before, a state conquered whole went on
    // printing for what it had promised on an output of nothing, and its prices ran past any number a save can hold.
    if (gone.has(tag)) {
      delete e.printed;
      delete e.jump;
      out[tag] = e;
      continue;
    }
    // A government in exile the engine plays keeps no books of its own (the PM's W4, 23 November): no taxes, no printing,
    // no call-ups, its debt and gold as they were; its soldiers' pay is its whole budget, and its patron pays it
    // (engine/warEnd.ts payExileArmies) – Belgium's army held the Yser from 1914 to 1918 on its allies' money.
    if (country.exile && tag !== state.player) {
      const upkeep = money((country.exile.pay ?? 0) * Math.max(0, e.troops));
      e.budget = { revenue: upkeep, army: upkeep, industry: 0, social: 0, other: 0 };
      delete e.printed;
      // A jump of prices of its last turn at home unsettled its people then, not every turn since (jumpUnrest).
      delete e.jump;
      out[tag] = e;
      continue;
    }
    const a = accounts?.get(tag);
    const atWar = fighting(state, tag);
    const atHome = atWar ? (fronts.get(tag) ?? 0) : 0;
    const gdpBefore = Math.max(0.01, before.gdp);

    // A blockade or war cut the model reported lasts while the country fights, then fades by half a year; sanctions in force
    // stay. What the engine cut itself (sanctions, the war at sea) it counts afresh each turn and never carries: a blockade
    // lifts when the sea opens or the blockading fleet's war ends.
    const reported = before.tradeCut > (engineCuts.cutBefore?.get(tag) ?? 0) + 0.005 ? before.tradeCut : 0;
    const carried = change.tradeCut ?? (atWar ? reported : before.tradeCut * 0.5 ** years);
    e.tradeCut = Math.max(carried < 0.02 ? 0 : round(carried, 2), cuts.get(tag) ?? 0);

    // What sanctions and cut imports take from the economy: exports lost (half of them sold elsewhere at a discount) and the
    // imports gone without once the stores are empty – a level of output while they last (outputLosses).
    const exportCut = exportCuts.get(tag) ?? 0;
    const lostExports = a ? a.exports * exportCut * 0.5 : 0;

    // Growth drifts towards the country's own trend (countryTrend: the frontier, catching up, its people), moved by the
    // policies at work (engine/programmes.ts) and by the budget: industry spending past the era's usual share builds, taxes
    // far past its usual take hold back, and a state whose administration, police and roads were run down by an "other"
    // line kept low grows less (upkeepDrag). A save from before the losses of level carried the war's toll in its growth
    // (Economy.shock): it is taken out before the drift.
    const shift = programmeShift(country, state.date).growth;
    const budgeted = budgetGrowth(before, state.scenarioId, policyIndustry(country, state.date));
    const steady = before.growth - (before.shock ?? 0);
    const trended = basis ? countryTrend(state, tag, basis, { exportCut, atHome }) : undefined;
    const trend = trended ? trended.trend : era.trend;
    const target = trend + shift + budgeted.investment - budgeted.taxes + upkeepDrag(before.neglect);
    const drifted = steady + (target - steady) * Math.min(1, years) * 0.5;
    // The game master's figure is taken within bounds of the engine's causes – no more than ten points below them or six
    // above: a country losing land has lost that output already (followLand), and a growth of −40% written every week on
    // top of it took it twice. The bounds stand on the causes, not on last turn's figure, so no answer can walk the growth
    // down (or up) turn by turn; a figure already outside them (a date's slump or boom) may be held, but it is pulled in.
    const held = steady + (target - steady) * (1 - Math.exp(-HOLD_PULL * years));
    const low = Math.min(target - GROWTH_BELOW, held);
    const high = Math.max(target + GROWTH_ABOVE, held);
    e.growth = rate(change.growth !== undefined ? clamp(change.growth, low, high) : drifted);

    // At war the reserves held when the war began stay the currency's cushion: only what comes in above them – aid, loans
    // abroad – pays the war's deficit before the printing press. Ukraine's central bank bought UAH 400 billion of war bonds
    // from 8 March to 31 December 2022 while its reserves stood near their pre-war level (USD 28.5 billion at the end of
    // 2022), and stopped in 2023 as some USD 43 billion of aid came in and its reserves rose to USD 40.5 billion (National
    // Bank of Ukraine, Annual Reports 2022 and 2023: bank.gov.ua/en/news/all/richniy-zvit-nbu-za-2022-rik-zberejennya-
    // makrofinansovoyi-stabilnosti-ta-doviri-gromadyan-popri--bezpretsedentni-viprobuvannya-viynoyu,
    // /richniy-zvit-natsionalnogo-banku-za-2023-rik-vid-strategiyi-vijivannya-do-strategiyi-vidnovlennya).
    if (atWar) e.warReserves ??= before.reserves;
    else delete e.warReserves;
    const cushion = Math.max(gdpBefore * era.reserves * RESERVE_FLOOR, e.warReserves ?? 0);
    // Crises bite whatever the game master says: no growth through hyperinflation or a debt crisis, and prices driven up
    // while the deficit is printed. A shortage is a loss of level (the trade cut off), not a cap besides.
    const limits = crisisLimits(
      before,
      a,
      state.scenarioId,
      state.date,
      atWar ? { income: homeIncome(tag), trust: compliance(wills?.get(tag)), extra: before.budget.army / Math.max(0.01, before.gdp) - armyNormOf(before, state.scenarioId, tag), spare: Math.max(0, before.reserves - cushion) / gdpBefore / Math.max(years, 1 / 365) } : undefined,
    );
    if (limits.growthCap !== undefined) e.growth = Math.min(e.growth, limits.growthCap);

    // Prices follow their causes: the era's calm, a deficit – a pull that approaches forty points however deep it goes –
    // imports cut off, a shortage as deep as the share of the needed imports it cuts off, and a deficit printed into open
    // prices. A deficit lenders will not fund is printed (crisisLimits), and a planned economy, with no market to borrow in at
    // home, prints as much of its deficit as it is planned, less what it borrows abroad this turn – but the plan holds its
    // prices, so only the unplanned share of what it prints reaches them; the rest is the money overhang (below). Printing
    // into open prices compounds as people flee money (PRINT_PULL). Without the game master's figure prices drift halfway to their causes in a year; his figure is taken within
    // bounds of them, as growth's is (PRICES_LOW, PRICES_HIGH), and one already outside – a date's surge – may be held but is
    // pulled in. From the Junior's live run of 16 November: a Soviet Union whose inflation the game master took from 90% to
    // 215% in four months, unbounded, while it drove the centre's weakness. Stabilisation works through the causes: a deficit
    // cut, credits from abroad, the presses stopped.
    // Supply links a plan's end or a union's break-up broke (disorganise).
    const linksWas = before.losses?.links ?? 0;
    const linksNow =
      linksWas > 0 || (before.disorder ?? 0) > 0 || (prices.dropped?.get(tag) ?? 0) > 0 || (prices.freed?.get(tag) ?? 0) > 0
        ? disorganise(
            { links: linksWas, pending: before.disorder ?? 0 },
            {
              plan: Math.max(clamp(prices.freed?.get(tag) ?? 0, 0, 1), clamp(prices.dropped?.get(tag) ?? 0, 0, 1)),
              restored: prices.restored?.get(tag) ?? 0,
              planned: prices.planned?.get(tag) ?? 0,
              rebuild: rebuildOf(state, tag),
            },
            years,
          )
        : { links: 0, pending: 0 };
    let jump = 0;
    // Where prices are pulled this turn, and the deficit past the peak of the inflation tax that nobody pays (SEIGNIORAGE_MAX).
    let causesNow = Infinity;
    let unpaid = 0;
    {
      const deficit = Math.max(0, homeDeficit(before, interestOf(before, state.scenarioId)) / gdpBefore);
      const planned = clamp(prices.planned?.get(tag) ?? 0, 0, 1);
      const freed = clamp(prices.freed?.get(tag) ?? 0, 0, 1);
      // An economy out of a plan has no market to borrow in at home on the plan's last day: it prints the share of its deficit
      // the plan held, less what it borrows abroad, the share fading as a market grows (Economy.unbanked, UNBANKED_HALF).
      const dropped = Math.max(freed, clamp(prices.dropped?.get(tag) ?? 0, 0, 1));
      const unbanked = Math.max(dropped > 0 ? planned + dropped : 0, (before.unbanked ?? 0) * 0.5 ** (years / UNBANKED_HALF));
      const printed = Math.max(limits.printed, Math.max(planned, unbanked) * Math.max(0, deficit - Math.max(0, change.borrow ?? 0) / gdpBefore));
      const open = printed * (1 - planned);
      // The soft budget a plan leaves (softCredit): the central bank lends loss-making enterprises outside the budget and
      // prints it, until the government holds credit tight; the constraint fades by its own half-life (SOFT_HALF), held tight
      // or not. The PM's A2 (a) and (c), 21 November, and A4 (c), 22 November.
      const tight = change.credit === "tight" ? true : change.credit === "soft" ? false : Boolean(before.tight);
      const soft = Math.max(planned, (before.soft ?? 0) * 0.5 ** (years / SOFT_HALF));
      const quasi = softCredit({ soft, tight }, planned);
      const lent = Math.max(0, deficit - open) * 100;
      const pull = lent > 4 ? DEFICIT_PULL * (1 - Math.exp(-(lent - 4) / DEFICIT_PULL)) : 0;
      const short = a && a.importNeed > 0 ? clamp(a.goneWithout / a.importNeed, 0, 1) : 0;
      // In a currency zone the printing that drives prices is the zone's, every member's into the common money.
      // A zone's member feels only its share of the inflation its own printing makes: it issues more than it would alone
      // (freeRide), unless it holds credit tight.
      // Printing buys no more than the peak of the inflation tax (SEIGNIORAGE_MAX): the budget's deficit first, then the soft
      // credit; the budget's deficit past it goes unpaid, cut from the army and the offices before the books (below).
      const budgetPrinted = Math.min(open, SEIGNIORAGE_MAX);
      unpaid = open - budgetPrinted;
      const own = Math.min(SEIGNIORAGE_MAX, (budgetPrinted + Math.min(quasi, SEIGNIORAGE_MAX - budgetPrinted)) * (tight ? 1 : freeRide(zoneShare.get(tag))));
      // Where people have learned to flee money (Economy.fled), the deficit past the peak is printed all the same, into prices.
      const fled = (before.fled ?? 0) * unpaid;
      const printing = PRINT_PULL * ((pool.get(tag) ?? own) + fled) * 100 * (1 + Math.max(0, before.inflation) / 100);
      // Controls in a war hold its prices (warControls): the calm drift a price stop freezes, the war's pull and the printing.
      const controlsWere = Math.max(0, before.controls ?? 0);
      const stopped = priceStop(tag, state.date);
      // What it knows of controls: learned at war (controlsKnownNow), from none at a start before any state had run them.
      const known = controlsKnownNow(before.controlsKnown ?? (CONTROLS_UNKNOWN_AT.includes(state.scenarioId) ? 0 : 1), atWar, years);
      if (known < 1) e.controlsKnown = known;
      else delete e.controlsKnown;
      const controls = atWar || stopped || controlsWere > 0 ? warControls(stopped && before.controls === undefined ? 1 : controlsWere, atWar || stopped ? controlReach(homeIncome(tag), state.countries[tag]?.domestic?.regime, (occupied().get(tag) ?? 0) / 100, stopped ? 1 : known) : 0, years, { overhang: Math.max(0, before.overhang ?? 0), short }) : 0;
      const causes = (Math.min(era.inflation, CALM_INFLATION) + pull + e.tradeCut * 15 + SHORTAGE_PULL * short + printing) * (1 - controls);
      causesNow = causes;
      // Prices move towards their causes at the calm pace, faster the faster they already run (driftPace).
      const share = Math.min(1, years * driftPace(before.inflation));
      const drifted = before.inflation + (causes - before.inflation) * share;
      // The band: no lower than half the causes, nor falling faster than PRICES_FALL – people expect yesterday's prices a
      // while – and no higher than half as much again as the causes and PRICES_ROOM, the room wider on a turn of a shock
      // (engine/shocks.ts); a figure already above may be held, pulled in by HOLD_PULL, so the causes gone calm prices
      // within months. The drift keeps to the band too.
      const held = before.inflation + (causes - before.inflation) * (1 - Math.exp(-HOLD_PULL * years));
      const widen = prices.widen?.get(tag) ?? 1;
      // What people expect holds prices up only where no ceiling holds them (Economy.controls).
      const low = Math.max(Math.min(causes * PRICES_LOW, held, drifted), before.inflation * Math.exp(-PRICES_FALL * years) * (1 - controls));
      const high = Math.max(causes * PRICES_HIGH + PRICES_ROOM * widen, held, low);
      e.inflation = rate(clamp(change.inflation ?? drifted, low, high));
      // A jump still remembered fades fast once the budget prints nothing and its deficit is closed (MEMORY_HALF): the rate's
      // excess over its causes, in log terms, halves in a fortnight. A deficit still printed keeps the ordinary pace.
      if ((before.memory ?? 0) > 0 && limits.printed <= 0 && deficit <= DEFICIT_CLOSED) {
        const base = Math.log(1 + Math.max(0, causes) / 100);
        const now = Math.log(1 + Math.max(0, before.inflation) / 100);
        e.inflation = rate(Math.min(e.inflation, (Math.exp(base + Math.max(0, now - base) * 0.5 ** (years / MEMORY_HALF)) - 1) * 100));
      }

      // The money overhang (Economy.overhang): what a plan prints of its deficit into its held prices stays with people who
      // find nothing to buy, as far as the budget pays people (paidToPeople) – what it pays enterprises stays in their
      // bank accounts, the plan's other circuit of money (the PM's A4 (a)) – its share taken up as output grows and
      // prices rise (and swelled as output falls). A freeing of
      // prices lets out the share of the overhang under the part of the plan it freed – all of it once nothing is held – and
      // prices jump at once, whatever the turn's length, until the money people keep at free prices buys the goods
      // (MONEY_KEPT); the rate a year after is the causes' alone, the deficit now printed into open prices. No plan, no
      // overhang: the PM's brief of 19 November.
      const was = Math.max(0, before.overhang ?? 0);
      // Controls lifted after a war free the overhang they held as a freeing of the plan does.
      const lifted = Math.max(0, controlsWere - controls);
      const holding = planned + controls;
      const freedOut = was * (holding > 0 ? clamp((freed + lifted) / (holding + freed + lifted), 0, 1) : 1);
      // An administrative rise (adminRise) takes its share of what the freeing left, its jump not remembered.
      const raisedOut = Math.min(was - freedOut, Math.max(0, prices.raised?.get(tag) ?? 0) * MONEY_KEPT);
      const letOut = freedOut + raisedOut;
      jump = letOut / MONEY_KEPT;
      // A freeing's jump is remembered – a market course's, the player's law's, a zone's member following its core: people
      // who saw prices let go expect them to go on rising as fast for a while, the jump read as the rise of the next
      // JUMP_MEMORY of a year. It sets the rate's floor on the jump's turn alone; the ordinary drift and the flight from money
      // take it from there. Russia's prices rose 245% in January 1992 and 10–38% a month for the rest of the year
      // (Goskomstat); Ukraine, following it, ran its own spiral to some 10,000% in 1993. A union's reform is not: the state
      // still sets the prices it revised – the Soviet reform of April 1991 – and starts no spiral of expectations (the PM's
      // answers of 22 November).
      const remembered = prices.unionReform?.has(tag) ? 0 : freedOut / MONEY_KEPT;
      if (remembered > 0) {
        e.memory = rate(((1 + remembered) ** (1 / JUMP_MEMORY) - 1) * 100);
        e.inflation = Math.max(e.inflation, e.memory);
      }
      // The memory ends once prices run within their causes' band again.
      if (e.memory !== undefined && e.inflation <= causes * PRICES_HIGH + PRICES_ROOM * widen) delete e.memory;
      const flight = fledNow(before.fled ?? 0, e.inflation, years);
      if (flight > 0) e.fled = flight;
      else delete e.fled;
      const nominal = (Math.max(0.05, 1 + e.growth / 100) * Math.max(0.5, 1 + e.inflation / 100)) ** years;
      // Goods the core's free prices draw out of a zone member that holds its own leave its money with nothing to buy.
      const drawn = planned > 0 ? Math.max(0, prices.outflow?.get(tag) ?? 0) * years : 0;
      const overhang = (was - letOut) / nominal + (printed * planned + open * controls) * paidToPeople(before.budget) * years + drawn;
      if (controls > 0) e.controls = controls;
      else delete e.controls;
      if (overhang >= 0.0005) e.overhang = round(overhang, 4);
      else delete e.overhang;
      if (unbanked > planned + 0.005) e.unbanked = round(unbanked, 3);
      else delete e.unbanked;
      if (soft >= 0.005) e.soft = round(soft, 3);
      else delete e.soft;
      // The plan's share dropped, its taxes no longer withheld, until a tax service collects them (collection, HANDLE_HALF).
      const untaxed = Math.min(1 - planned, (before.untaxed ?? 0) * 0.5 ** (years / HANDLE_HALF) + dropped);
      if (untaxed >= 0.005) e.untaxed = round(untaxed, 3);
      else delete e.untaxed;
      if (tight) e.tight = true;
      else delete e.tight;
      if (own >= 0.0005) e.printed = round(own, 4);
      else delete e.printed;
    }
    // A deficit printed drives prices up as far as it is printed: eight points a year for a tenth of GDP – up to where its
    // causes pull them, never holding a rate above them: a hyperinflation's rate held while a little was still printed
    // froze Serbia at 437,000% for years after its war (the PM's review of 22 November).
    if (limits.printed > 0) e.inflation = Math.max(e.inflation, rate(Math.min(before.inflation + Math.min(PRINT_MAX_RISE, PRINT_RISE * limits.printed * 100) * years, causesNow)));
    e.inflation = Math.min(e.inflation, INFLATION_MOST);
    // The level of prices: the turn's rate and the jump out of the overhang (Economy.prices, Economy.jump).
    if (jump >= 0.001) e.jump = round(jump, 3);
    else delete e.jump;
    e.prices = Number(((before.prices ?? 100) * (1 + jump) * Math.max(0.5, 1 + e.inflation / 100) ** years).toPrecision(6));
    e.pricesBack = Number(pricesBack(before, e.prices, years, jump).toPrecision(6));

    // In dollars, a country's own inflation is offset by its currency falling;
    // what it does to people is the model's to judge (growth, stability).
    const nominal = Math.max(0.05, (1 + e.growth / 100) * (1 + DOLLAR[state.scenarioId] / 100)) ** years;
    const gdp = before.gdp * nominal;
    for (const key of ["revenue", "army", "industry", "social", "other"] as const) {
      e.budget[key] = money(change[key] ?? before.budget[key] * nominal);
    }
    e.gdp = money(gdp);

    // Standing causes hold output below its level while they last (outputLosses): the GDP and the taxes move by the change
    // in the gap, so a cause that stands keeps it and growth returns to the trend, and one that goes gives it back. The trade
    // cut off is measured against the output without the gap, not as a larger share of a smaller economy each turn.
    const losses = outputLosses(before.losses, {
      short: shortOf(state, tag),
      trade: lostExports + (a?.goneWithout ?? 0),
      potential: gdpBefore / (1 - lossOf(before.losses)),
      atHome,
      warYears: yearsAtWar(state, tag, state.date),
      bombed: bombed.get(tag) ?? 0,
      years,
      overhang: e.overhang,
      links: linksNow.links,
      year: yearFraction(state.date),
      lean: leanOf(before),
    });
    if (linksNow.pending > 0) e.disorder = linksNow.pending;
    else delete e.disorder;
    const levelRatio = (1 - lossOf(losses)) / (1 - lossOf(before.losses));
    if (Math.abs(levelRatio - 1) > 1e-9) {
      e.gdp = money(e.gdp * levelRatio);
      e.budget.revenue = money(e.budget.revenue * levelRatio);
    }
    if (Object.keys(losses).length) e.losses = losses;
    else delete e.losses;
    // Taxes lag prices, and broken links leave arrears and barter (collection): the revenue moves by the change in what
    // is collected, as it does by the level of output, so a standing inflation keeps its toll and one that calms gives
    // it back.
    // The economy's first turn (no price level kept yet) takes its revenue as collected at the share it starts with
    // (Economy.taxBase): a scenario's figures are what was collected, so no deficit opens that the figures do not have.
    const hold = holdOf(state, tag);
    const will = wills?.get(tag);
    const first = before.pricesBack === undefined;
    const base = first ? collection(before, hold, will) : 1;
    if (first && base < 0.9999) e.taxBase = round(base, 4);
    recollect(e, first ? base : (before.collected ?? 1), hold, will);

    // Soldiers: no more than are left to call up, a third of them a month at most. A government the model leaves alone
    // calls up its reserves at war with an enemy that could overrun it, or as the enemy comes onto its soil, and sends them
    // home after the peace (engine/mobilisation.ts). The player's too, where the answer leaves its army alone: played on
    // the offline game master, which writes no call-up, a France at war with Germany from 3 August 1914 stood at 888,000 at
    // the end of the month, its reserves never called (Liza's freeze game of 19 December 2026). Its orders still decide a
    // total war's draft and an ally's share (engineCallUp), and a troops line in the answer, a demobilisation too, stands
    // as written.
    const callState = { countries: state.countries, wars: state.wars ?? [], date: state.date, regions: state.regions, garrisons: state.garrisons };
    const ordered = state.countries[tag]?.mobilising;
    // At no war, the belligerents it fears at its door whose war is fought near it (engine/mobilisation.ts neutralDoors).
    const neutral = !atWar && warAt && regions && tag !== state.player && landed.has(tag) ? neutralDoors({ ...callState, alliances: state.alliances }, tag, rivalDoors?.get(tag), warAt, regions) : undefined;
    // Its call-up, at war with an enemy that could overrun it, for its allies' line or a total war's footing, or at no war
    // against a belligerent it fears at its door (engineCallUp).
    const callUp = change.troops === undefined && a ? engineCallUp(state, tag, a, world, will, neutral)(years) : { total: 0, recruits: 0 };
    const engineCall = callUp.total;
    // When the call-up adds nothing – at peace, or at war with no enemy at its door – its standing army grows toward what
    // its rivals at its door ask for, as fast as the draft, its cadres, its budget and its room allow (peaceBuildUp).
    const buildUp =
      rivalDoors && tag !== state.player && change.troops === undefined && a && engineCall <= 0 && landed.has(tag) && (!atWar || !enemyAtDoor(callState, tag, borders?.get(tag))) && !cannotPayCallUp(state, tag, before, regions)
        ? peaceBuildUp({ ...callState, alliances: state.alliances }, tag, {
            years,
            pool: a.homeMobilisable,
            reach: a.reach,
            trained: a.trained,
            rivals,
            doors: rivalDoors,
            room: callUpRoom(state, tag, before.troops, a.mobilisable),
            // The soldiers whose pay (PAY_SHARE) its surplus covers: an army that grows by itself against rivals is no
            // decision to borrow for arms (ARMS_DEFICIT is the armament policy's; the PM's decision of 7 December 2026).
            // Poland kept to sound money in the 1930s and had little credit – France's arms loan of two billion francs,
            // agreed at Rambouillet in September 1936, was its main one (books.openedition.org/psorbonne/53213) – and ran
            // no deficit of 5% of GDP for six years to match the Red Army, as the deficit line let it in a 1933 game.
            paid: e.budget.army > 0 && before.troops > 0 ? (Math.max(0, balance(e)) * before.troops) / (PAY_SHARE * e.budget.army) : 0,
            power: powers,
            allies: allied,
          })
        : 0;
    const troopsChange = change.troops ?? (engineCall || buildUp ? engineCall + buildUp : undefined);
    // The pay the build-up's soldiers added this turn: theirs to keep in peace, not the war's (below).
    let builtPay = 0;
    // The pay the soldiers who left this turn took home with them (PAY_SHARE), which a war's money held (below).
    let paidOff = 0;
    if (troopsChange !== undefined) {
      // A demilitarisation holds the army to what the treaty left (limitsOn), and no army grows past the men it can arm
      // (engine/arsenal.ts armsRoom). Hunger stops no call-up: the army's bread deepens its people's shortage
      // (engine/mobilisation.ts armyBread), and the crisis and the street do the rest.
      const room = callUpRoom(state, tag, before.troops, a?.mobilisable);
      const pace = a ? a.mobilisable * Math.min(1, years * 4) : Infinity;
      e.troops = Math.max(0, before.troops + Math.min(troopsChange, room, pace));
      // More soldiers cost more: their pay and kit follow their number unless the model set the army's budget itself.
      if (change.army === undefined && before.troops > 0) {
        const was = e.budget.army;
        e.budget.army = money(Math.max(0, e.budget.army * (1 + PAY_SHARE * (Math.min(PAY_RISE_MAX, e.troops / before.troops) - 1))));
        paidOff = Math.max(0, was - e.budget.army);
        if (buildUp > 0) builtPay = Math.max(0, e.budget.army - was);
      }
      draftOutput(e, before.troops, { population: a?.population ?? 0, unemployment: before.unemployment, normal: era.unemployment, atWar });
    }
    // The count of the reservists called up follows what was called and sent home; no more of them than the army has. The
    // build-up's soldiers are standing ones: beside it, only those sent home leave the count.
    const called = Math.min(e.troops, (before.called ?? 0) + (buildUp > 0 ? Math.min(0, engineCall) : engineCall ? e.troops - before.troops : 0));
    if (called >= 0.1) e.called = Math.round(called * 10) / 10;
    else delete e.called;
    // Of them, the recruits drafted for its allies' doors, in step with what the army could take of the call.
    const took = engineCall > 0 ? Math.max(0, Math.min(1, (e.troops - before.troops) / engineCall)) : 0;
    const raised = called < (before.called ?? 0) ? ((before.raised ?? 0) * called) / (before.called ?? 1) : Math.min(called, (before.raised ?? 0) + callUp.recruits * took);
    if (raised >= 0.1) e.raised = Math.round(raised * 10) / 10;
    else delete e.raised;
    // The day a call-up at no war against a belligerent at its door began (armed neutrality), or the general mobilisation it
    // had ordered before the danger came – the Netherlands' of 28 August 1939, all its trained men under arms and none left
    // to call, whose order stands down on its timetable (engine/mobilisation.ts trackMobilisation): kept while the danger
    // stands and into the war that comes, gone once it has passed at peace.
    if (!atWar && neutral?.size && (called > 0 || ordered !== undefined || e.calledSince !== undefined)) e.calledSince ??= ordered !== undefined && ordered <= state.date ? ordered : state.date;
    else if (!atWar) delete e.calledSince;

    // A long mobilisation takes a share of output while it lasts – the soldiers' fatigue, the dead, the families waiting; the
    // labour of the men under arms is the draft's (draftOutput) – and gives it back as it eases (engine/mobilisation.ts): a
    // level, not a toll on growth that compounds for a decade.
    const loss = mobilisationLoss(strainOf(strained, tag, a?.population ?? 0)?.strain ?? 0);
    if (loss !== (before.strained ?? 0)) {
      const ratio = (1 - loss) / (1 - (before.strained ?? 0));
      e.gdp = money(e.gdp * ratio);
      e.budget.revenue = money(e.budget.revenue * ratio);
    }
    if (loss > 0) e.strained = loss;
    else delete e.strained;

    // Jobs follow growth against the trend (a point of unemployment for every two and a half of growth lost), and output
    // lost or given back by the standing causes alike; the called-up leave the workforce. The game master's figure is taken
    // within JOBS_BELOW and JOBS_ABOVE of the engine's, wider on a turn of a shock; one already outside is pulled in.
    {
      const workforce = (a?.population ?? 0) * WORKFORCE;
      const drafted = workforce > 0 ? (Math.max(0, e.troops - before.troops) / workforce) * 100 : 0;
      // Half of the men sent home in peace look for work a while.
      const returned = workforce > 0 && !atWar ? (Math.max(0, before.troops - e.troops) / workforce) * 50 : 0;
      // Out of a slump, jobs come back slowly towards the era's usual level, rather than staying lost for decades.
      const back = (era.unemployment - before.unemployment) * Math.min(1, UNEMPLOYMENT_RETURN * years);
      const level = (levelRatio - 1) * 100;
      const jobs = clamp(before.unemployment - 0.4 * (e.growth - trend) * years - 0.4 * level - drafted + returned + back, 0, 60);
      if (change.unemployment === undefined) e.unemployment = rate(jobs);
      else {
        const widen = prices.widen?.get(tag) ?? 1;
        const held = before.unemployment + (jobs - before.unemployment) * (1 - Math.exp(-HOLD_PULL * years));
        e.unemployment = rate(clamp(change.unemployment, Math.min(jobs - JOBS_BELOW, held), Math.max(jobs + JOBS_ABOVE * widen, held)));
      }
    }

    // A government abroad pays for its war: its army budget rises towards a war footing in about half a year – half as much
    // again as the era's usual share in a war abroad, up to a tenth of GDP or three times the usual share as the front
    // reaches a twentieth of its people; what its soldiers cost when it calls up more (warFooting); or what losing would
    // cost it (warStakes) of all its output can give above its people's subsistence (warCeiling), whichever is the most –
    // three tenths of the rise in war taxes and the rest borrowed, lent or printed as its means allow, the rest unpaid and
    // cut (crises.ts warLending, SEIGNIORAGE_MAX); after the peace it gives the rise back as fast. Without it the United
    // States fought in Korea on its peacetime budget.
    // The people at home: those of the land it began with (Accounts.soil), whose output pays its soldiers – Japan's of
    // 1943, not the Chinese provinces it took – or, for a state with none, those who can be called up at the era's share.
    const people = a?.soil ? a.soil.people : (a?.homeMobilisable ?? 0) / era.mobilise;
    const homeShare = a?.soil?.share ?? 1;
    // A soldier's keep follows his country's income at home (UPKEEP); what the army's money buys past it is weapons.
    if (atWar && people > 0) e.upkeep = Math.round(((UPKEEP * e.gdp * homeShare) / people) * 1e7) / 1e7;
    else delete e.upkeep;
    // Its home income per head in dollars of 2019 at purchasing power (atParity), which sets how much of its output a war
    // can take (warCeiling).
    const income = people > 0 ? atParity((e.gdp * 1e6 * homeShare) / people / deflator, parity) : 0;
    // The war's arms money its plants could not take this turn (Economy.armsUnmet).
    let unmet = 0;
    if (tag !== state.player && change.army === undefined) {
      const raised = (before.war ?? 0) * nominal;
      let war = raised;
      if (atWar) {
        // What the soldiers called up this turn added to the line (PAY_SHARE) is the war's too: taxed and borrowed alike.
        const called = Math.max(0, e.budget.army - before.budget.army * nominal - builtPay);
        if (called > 0) {
          if (change.revenue === undefined) e.budget.revenue = money(Math.min(e.gdp * 0.7, e.budget.revenue + called * WAR_TAXES));
          war += called;
        }
        const abroad = era.army * WAR_FOOTING_ABROAD_ERA;
        const limited = abroad + Math.max(0, Math.max(WAR_FOOTING_HOME, era.army * WAR_FOOTING_HOME_ERA) - abroad) * Math.min(1, atHome / HOME_WAR_FULL);
        const stakes = regions ? warStakes({ ...state, wars: state.wars ?? [] }, regions, tag, atHome, lands, borders?.get(tag), places) : 0;
        // Its allies' aid comes on top of what its own output gives: Lend-Lease's food, fuel and arms freed its own.
        const aid = (state.aid ?? []).reduce((sum, x) => sum + (x.to === tag ? x.money + x.arms : 0), 0);
        const ceiling = Math.min(1, warCeiling(income, stakes) + (e.gdp > 0 ? aid / e.gdp : 0));
        // The footing of a war abroad or at home is no more than the war's ceiling either: a poor state does not hold a
        // tenth of its output on what it can print (the PM's rule of 5 December).
        const wanted = Math.max(Math.min(limited, ceiling), warFooting(e.troops, people, ceiling) * homeShare, stakes * ceiling);
        // No more than its soldiers' keep and what its plants, as far as they are turned to arms, can make this turn
        // (engine/plants.ts ownArms, `books.arms`): money no plant could spend is never raised – no tax, no loan, no press.
        // Japan's share of output lagged its stakes until 1944 for want of plants and materials, not of will: 43% in 1943,
        // 76% in 1944 (Harrison 1998, table 1-8, p. 35). What its plants could not take turns more of them (Economy.armsUnmet).
        const plants = books.arms?.(tag);
        const most = plants !== null && plants !== undefined && e.upkeep !== undefined && e.gdp > 0 ? (e.troops * e.upkeep + plants) / e.gdp : Infinity;
        const footing = Math.min(wanted, most);
        unmet = Math.max(0, wanted - footing) * e.gdp;
        const gap = footing * e.gdp - e.budget.army;
        if (gap > 0) {
          const rise = gap * (1 - Math.exp(-WAR_PACE * years));
          e.budget.army = money(e.budget.army + rise);
          if (change.revenue === undefined) e.budget.revenue = money(Math.min(e.gdp * 0.7, e.budget.revenue + rise * WAR_TAXES));
          war += rise;
        } else if (gap < 0) {
          // Past its footing – the soldiers killed or taken were refilled and paid again (PAY_SHARE) while those lost took
          // their pay with them – what the war added comes back to what the soldiers under arms cost, never below the
          // peacetime army; a line the date set stays.
          const over = Math.min(war, e.budget.army - Math.max(footing, armyNormOf(before, state.scenarioId, tag)) * e.gdp);
          if (over > 0) {
            const cut = over * (1 - Math.exp(-WAR_PACE * years));
            e.budget.army = money(e.budget.army - cut);
            if (change.revenue === undefined) e.budget.revenue = money(Math.max(e.gdp * 0.05, e.budget.revenue - cut * WAR_TAXES));
            war -= cut;
          }
        }
      } else if (raised > 0) {
        // Never below its army in peacetime (Economy.armyNorm): the soldiers going home have taken their pay back with them
        // (PAY_SHARE) – the war's money, given back once and not again here – and what is left of the war's spending past
        // that is gone with it.
        const room = Math.min(Math.max(0, raised - paidOff), Math.max(0, e.budget.army - armyNormOf(before, state.scenarioId, tag) * e.gdp));
        const cut = room * (1 - Math.exp(-WAR_PACE * years));
        e.budget.army = money(e.budget.army - cut);
        if (change.revenue === undefined) e.budget.revenue = money(Math.max(e.gdp * 0.05, e.budget.revenue - cut * WAR_TAXES));
        war = room - cut;
      }
      if (war > e.gdp * 0.001) e.war = money(war);
    }
    if (unmet > e.gdp * 0.001) e.armsUnmet = money(unmet);
    else delete e.armsUnmet;
    // What the war takes past what its people's output leaves above subsistence they go without (Economy.hunger).
    const hunger = atWar && e.gdp > 0 ? hungerOf(income, e.budget.army / e.gdp) : 0;
    if (hunger >= 0.005) e.hunger = Math.round(hunger * 1000) / 1000;
    else delete e.hunger;

    // A government abroad that the model leaves alone keeps its books like most did: it lets run a deficit that does not raise
    // its debt against GDP (and a small one besides while the debt is moderate), and closes the rest a quarter a year, half by
    // trimming spending and half by taxes; past 90% of GDP it aims a point lower and moves twice as fast. A war is paid for first.
    // After a war – or a union's end, for its heirs – a government abroad brings its army back to its peacetime share of
    // GDP (Economy.armyNorm) in a year or two, its soldiers going home in the same measure: the United States went from 37%
    // of GDP in 1945 to some 5% in 1947. The norm is a share of today's GDP, so a state that lost its land keeps the army it
    // can pay for – the Netherlands kept 335,000 men on a seventh of its output after 1950 without it. An army raised in
    // peacetime is left alone: a programme's armament stays until the government itself disarms, and the pay it cannot
    // meet is the cut of what goes unpaid. The taxes stay as they are (the PM's answers of 22 November).
    // A holder that owns no land – a movement's army – has no peacetime share of a budget to go back to: its army is bounded
    // by the people of the land it holds (engine/mobilisation.ts warCallUpParts).
    if (atWar) e.demobilise = true;
    else if (e.demobilise && !landed.has(tag)) delete e.demobilise;
    else if (e.demobilise) {
      const norm = armyNormOf(before, state.scenarioId, tag) * e.gdp;
      // A state back from a war gives back what the war added (Economy.war) and sends home whom it called up (Economy.called),
      // no more: an army its government raised in peace above the norm before the war stays, as it would at peace – the
      // Soviet Union's of 1939–40 did not shrink below its pre-war strength for the Winter War's peace (Ivan's rule of
      // 4 December). A union's heirs, which raised no war money and called no one up, come down to the norm.
      const fought = before.war !== undefined || (before.called ?? 0) > 0;
      if (tag !== state.player && change.army === undefined && e.budget.army > norm && fought) {
        const pace = 1 - Math.exp(-NORM_PACE * years);
        const cut = Math.min(e.budget.army - norm, e.war ?? 0) * pace;
        const called = e.called ?? 0;
        // The called-up go home in the measure the war's money is given back, the rest once it is all given back; a
        // standing soldier never.
        let home = Math.min(called, e.war ? (called * cut) / e.war : called * pace);
        if (called - home < 1) home = called;
        e.budget.army = money(e.budget.army - cut);
        if (e.war !== undefined) e.war = money(Math.max(0, e.war - cut));
        if (home > 0) {
          e.troops = Math.max(0, Math.round((e.troops - home) * 10) / 10);
          setCalled(e, called - home);
        }
      } else if (tag !== state.player && change.army === undefined && e.budget.army > norm) {
        const cut = (e.budget.army - norm) * (1 - Math.exp(-NORM_PACE * years));
        // What the army's money bought past its soldiers' cost was weapons (warStakes): the cut takes it first, and sends home
        // soldiers only for what it takes past it.
        const keep = Math.min(e.budget.army, warFooting(e.troops, people) * homeShare * e.gdp);
        const arms = e.budget.army - keep;
        const share = keep > 0 ? Math.max(0, cut - arms) / keep : cut / e.budget.army;
        e.budget.army = money(e.budget.army - cut);
        const troops = e.troops;
        e.troops = Math.max(0, Math.round(e.troops * (1 - share) * 10) / 10);
        // The called-up are the first to go home: what is left of the army after them is the standing one.
        if (e.called !== undefined) setCalled(e, Math.max(0, e.called - (troops - e.troops)));
        if (e.war !== undefined) e.war = money(Math.min(e.war, Math.max(0, e.budget.army - norm)));
      }
      // Back at its norm, the war's money and men all given back, or the player's to decide: done.
      if (tag === state.player || e.budget.army <= norm * (1 + NORM_REACHED) || (fought && !e.war && !e.called)) delete e.demobilise;
    }

    const untouched = (["revenue", "army", "industry", "social", "other"] as const).every((k) => change[k] === undefined);
    if (tag !== state.player && untouched && !atWar) {
      const ratio = before.debt / gdpBefore;
      const heavy = ratio > 0.9;
      const steady = Math.max(0, ((1 + e.growth / 100) * (1 + DOLLAR[state.scenarioId] / 100) - 1) * ratio);
      const allowed = heavy ? Math.max(0, steady - 0.01) : Math.max(TOLERATED_DEFICIT, steady);
      // Taxes lost to inflation or arrears (collection) open a deficit it does not cut for: the books are judged as if all
      // were collected (structuralRevenue; the PM's A4 (c)).
      const excess = -balance(e) - (structuralRevenue(e) - e.budget.revenue) + interestOf(before, state.scenarioId) - allowed * e.gdp;
      if (excess > 0) {
        const fix = excess * Math.min(1, years * (heavy ? 0.5 : 0.25));
        e.budget.revenue = money(Math.min(e.gdp * 0.5, e.budget.revenue + fix / 2));
        // Never below the state's usual upkeep at the new taxes (otherNorm): a government that balances its books does not starve its own administration.
        e.budget.other = money(Math.max(structuralRevenue(e) * OTHER_OF_REVENUE, Math.min(e.budget.other, e.gdp * OTHER_FLOOR(state.scenarioId)), e.budget.other - fix / 2));
      }
      // Nor does it hoard: a surplus past two points of GDP with little debt left goes back in lower taxes and more spending at home.
      const spare = balance(e) - interestOf(before, state.scenarioId) - SURPLUS_KEPT * e.gdp;
      if (spare > 0 && ratio < 0.3) {
        const give = spare * Math.min(1, years * 0.25);
        e.budget.revenue = money(Math.max(e.gdp * 0.05, e.budget.revenue - give / 2));
        e.budget.social = money(e.budget.social + give / 2);
      }
    }

    // Goods the people buy abroad while trade is open and the reserves allow are paid from them (engine/development.ts),
    // read as the provision panel showed them at the start of the turn.
    const lead = tag === state.player && state.research?.tech ? effortOf(state, tag, era.industry).lead : 0;
    const goods = goodsLine({
      army: before.budget.army / gdpBefore,
      inflation: before.inflation,
      cut: clamp(before.tradeCut, 0, 1),
      growth: before.growth,
      metalsLacking: a ? a.shortages.filter((t) => METALS.includes(t)).length : 0,
      broke: before.reserves / gdpBefore < 0.01,
      factories: before.factories ?? 0,
      research: researchGoods(lead),
      reserves: before.reserves / gdpBefore,
      reserveNorm: era.reserves,
      lean: leanOf(before),
    });
    const goodsBill = goods.imported * GOODS_VALUE * gdpBefore * years;

    // A centre under its core nation's terms collects no more than they leave it, whatever the figure or the budget said:
    // held here, before the books are kept, so nothing past it is banked (dealCeiling; the closing figure is held again
    // after land and people move, engine/republics.ts holdDealRevenue).
    const ceiling = books.revenueCap?.get(tag);
    if (ceiling !== undefined) e.budget.revenue = money(Math.min(e.budget.revenue, e.gdp * ceiling));

    // A deficit past the peak of the inflation tax is not paid (SEIGNIORAGE_MAX): the army and the offices go without, by
    // their shares, and an army without pay melts as far as its pay is cut – history, not a penalty (the PM's answer of
    // 22 November).
    if (unpaid > 0) {
      const army = e.budget.army;
      const other = e.budget.other;
      const cut = Math.min(1, (unpaid * gdpBefore) / Math.max(0.001, army + other));
      if (cut > 0) {
        e.budget.army = money(army * (1 - cut));
        e.budget.other = money(other * (1 - cut));
        if (e.war !== undefined) e.war = money(Math.min(e.war, e.budget.army));
        e.troops = Math.max(0, Math.round(e.troops * (1 - cut) * 10) / 10);
        // Called-up and standing soldiers alike: the called-up stay the same share of the army.
        if (e.called !== undefined) setCalled(e, e.called * (1 - cut));
      }
    }

    // The books, every turn whatever the game master says. Loans it reports add to both the debt and the reserves.
    // The period's balance after interest: a deficit is met partly from the reserves above their floor, the rest borrowed –
    // but what lenders will not lend is printed (crisisLimits: `printed`), and printed money is no debt: never both;
    // a surplus pays down half of what is owed and puts the rest by.
    const borrow = change.borrow ?? 0;
    const norm = gdpBefore * era.reserves;
    const gap = balance(e) * years - interestOf(before, state.scenarioId) * years;
    let debt = before.debt + borrow;
    let reserves = before.reserves + borrow - goodsBill;
    if (gap < 0) {
      // At war the reserves above the cushion go before the printing press (crises.ts crisisLimits `spare`): money given
      // from abroad reaches the budget – Ukraine's central bank stopped financing the budget from the start of 2023, the
      // year some $43 billion of aid came in (National Bank of Ukraine, Annual Report 2023) – and so does gold lent from
      // abroad: China sold C$93 billion of gold against its deficit in 1937–45 (crises.ts WAR_LENDING), sold from 1943 on
      // the $200 million of the American loan Roosevelt agreed that summer to pay in gold (FRUS 1945, vol. VII,
      // history.state.gov/historicaldocuments/frus1945v07/d796).
      // Never below the cushion: the era's floor, and at war the reserves held when it began.
      const drawn = Math.min(-gap * RESERVE_SHARE + (limits.fromReserves ?? 0) * gdpBefore * years, Math.max(0, before.reserves - cushion));
      reserves -= drawn;
      const owed = -gap - drawn;
      const printed = Math.min(owed, limits.printed * gdpBefore * years);
      debt += owed - printed;
      // At war the printing is the government's short bills its central bank discounts: owed to the bank, outside the debt
      // markets read (Economy.owedBank) – the same measure as the lending (crises.ts WAR_LENDING). Of the Reich's war debt,
      // 12,550 million marks of floating debt were monetized by the Reichsbank, beside 74,842 million funded and the rest of
      // the 24,900 million floating held outside it (Ritschl, in "War Finance (Germany)", 1914-1918-online).
      if (atWar && printed > 0) e.owedBank = money((before.owedBank ?? 0) + printed);
    } else {
      const repaid = Math.min(Math.max(0, debt), gap / 2);
      debt -= repaid;
      reserves += gap - repaid;
    }
    // Trade in strategic resources moves the reserves. The rest of the current account and the flows of capital pull them
    // back into a band around what the era's states held, so a country that buys its oil does not run dry in peace,
    // nor one that sells it pile up gold forever.
    // The surplus or gap in that trade is held within a quarter of GDP a year: a state that has lost most of its land
    // still digs the resources the accounts value, and must not pile up gold many times its shrunken economy.
    const traded = a ? clamp(a.exports - lostExports - a.imports, -TRADE_HELD * gdpBefore, TRADE_HELD * gdpBefore) : 0;
    reserves += traded * years * 0.2;
    const settle = Math.min(Math.max(reserves, norm * RESERVE_FLOOR), norm * RESERVE_CEILING);
    reserves += (settle - reserves) * Math.min(1, years * 0.25) * (1 - e.tradeCut);
    // Reserves past the band pay off debt first, never below the eighth of GDP that keeps a borrower trusted (crises.ts interestRate).
    const idle = reserves - Math.max(norm * RESERVE_CEILING, 0.125 * gdpBefore);
    if (idle > 0 && debt > 0) {
      const paid = Math.min(debt, idle * Math.min(1, years));
      debt -= paid;
      reserves -= paid;
    }
    if (reserves < 0) debt -= reserves;
    // A government whose debt has outgrown its economy past any hope of paying – most often a state that lost most of its
    // land and kept its debt, or one that borrowed through a long war – defaults, the player's as any other: its creditors
    // write the debt down, and lend it nothing for some years after (crisisLimits), so what its reserves cannot meet is printed.
    // First it pays the debt from its reserves down to some three months of imports (IMPORT_COVER); it defaults only
    // with them spent and its market closed – no one lends past CREDIT_LIMIT of GDP to a borrower without reserves, and
    // a debt past its line always is. The line (engine/debtLine.ts) is lower for what it owes in money it cannot print,
    // for a member of a currency zone, and the worse its record of paying: Reinhart and Rogoff's before the date, the
    // game's own after it.
    const line = defaultLineOf(state, tag, e, debt, pool.has(tag), () => richHome(tag));
    // A default it began the game in is not cut again while its lenders stay away and it keeps most of its land (by value,
    // keptLand): the debt it began with is the debt it is not paying, on the economy it had. Past those years, or with most
    // of its land taken and its economy shrunk under the debt – Romania's of 1939, all its land taken in the 1939 world
    // run of 12 December 2026, owed some twelve years of what was left for a year – a debt past its line is a default of
    // the game's own.
    const lapsed = e.defaulted !== undefined && yearsBetween(e.defaulted, state.date) > (e.defaultYears ?? DEFAULT_YEARS);
    const inherited = e.defaulted !== undefined && !(e.defaults ?? 0) && !lapsed && keptLand(e, a) >= 0.5;
    if (debt > line * e.gdp && !inherited) {
      const paid = Math.min(Math.max(0, reserves - IMPORT_COVER * IMPORTS[state.scenarioId] * e.gdp), debt - line * e.gdp);
      debt -= paid;
      reserves -= paid;
    }
    if (debt > line * e.gdp && !inherited) {
      // The write-down is the game master's haircut inside the bounds the overhang allows, the middle where it gave none.
      const cut = haircutBounds(debt, e.gdp, line);
      const haircut = change.haircut !== undefined ? clamp(change.haircut / 100, cut.lo, cut.hi) : cut.mid;
      debt *= 1 - haircut;
      e.writtenOff = haircut;
      e.defaultYears = exclusionYears(haircut);
      // A new default, not the same one cut again, adds to the record.
      if (!e.defaulted || !(e.defaults ?? 0)) e.defaults = (e.defaults ?? 0) + 1;
      e.defaulted = state.date;
    } else if (lapsed) {
      delete e.defaulted;
      delete e.defaultYears;
      e.lastDefault = state.date;
    }
    e.debt = money(Math.max(0, debt));
    // What it borrows, repays or has written down keeps the split it had between its own money and foreign money
    // (Economy.foreignDebt): a debtor that borrowed in dollars goes on borrowing in dollars (the PM's answer of 22 November).
    const abroad = before.debt > 0 ? clamp((before.foreignDebt ?? 0) / before.debt, 0, 1) : 0;
    if (abroad > 0 && e.debt > 0) e.foreignDebt = money(e.debt * abroad);
    else delete e.foreignDebt;
    e.reserves = money(Math.max(0, reserves));
    // The land it held when its books began: its resource appetites go with that land (nationalAccounts).
    if (e.land === undefined && a && a.held > 0) e.land = money(a.held);

    // The factories and the mines move with this turn's industry line – less what the plants took past their usual share –
    // the policies that build and the research lead.
    const invested = { gdp: e.gdp, budget: { ...e.budget, industry: industryInvested(e.budget.industry, state.energy?.[tag]?.spent, researchEffortOf(e)) } };
    advanceDevelopment(e, before, effortOf(state, tag, era.industry, invested), years, buildYears(plannedness(state, tag)));
    // The state's upkeep runs down while the "other" line in force stays below its usual share, and mends once it is restored.
    const neglect = advanceNeglect(before.neglect ?? 0, otherShortfall(e, state.scenarioId, cabinetUpkeep(state, tag)), years);
    if (neglect > 0) e.neglect = neglect;
    else delete e.neglect;
    // A run-down administration collects less (collection): the taxes follow the turn's run-down.
    recollect(e, e.collected ?? 1, hold, will);

    // Stores, in months of need: the part of the imports cut off eats them, the imports that still come refill them (a cut
    // of a tenth leaves them full; one of a third of a resource bought abroad drains them in a couple of years), and a
    // surplus of its own refills them in full.
    if (a) {
      for (const type of RESOURCE_TYPES) {
        const need = a.need[type] ?? 0;
        if (!need) continue;
        const lack = Math.max(0, need - (a.production[type] ?? 0)) / need;
        const store = e.stocks[type] ?? DEFAULT_STOCK_MONTHS;
        const next = lack > 0 ? store + REFILL * (1 - e.tradeCut) * years - lack * e.tradeCut * years * 12 : store + REFILL * years;
        // Tenths of a month; a turn shorter than a week rounds by the dice, so a few hours' refilling is not lost (engine/turnTime.ts).
        const kept = clamp(next, 0, MAX_STOCK_MONTHS);
        e.stocks[type] = shortTurn(years) ? roundTurn(kept, years, roll(state.seed ?? state.id ?? "", state.turn ?? 0, `stock:${tag}:${type}`), 0.1) : round(kept);
      }
    }
    out[tag] = e;
  }
  // A currency zone has one money: every member has its prices, the zone's rate by output, the level each its own from its
  // jump (engine/zones.ts).
  for (const members of prices.zones ?? []) {
    const books = members.filter((t) => out[t]);
    const all = books.reduce((n, t) => n + Math.max(0, out[t].gdp), 0);
    if (books.length < 2 || all <= 0) continue;
    const common = rate(books.reduce((n, t) => n + Math.max(0, out[t].gdp) * out[t].inflation, 0) / all);
    for (const t of books) {
      const e = out[t];
      const was: Pick<Economy, "prices" | "pricesBack"> = state.countries[t]?.economy ?? {};
      const own = e.collected ?? 1;
      e.inflation = common;
      e.prices = Number(((was.prices ?? 100) * (1 + (e.jump ?? 0)) * Math.max(0.5, 1 + common / 100) ** years).toPrecision(6));
      e.pricesBack = Number(pricesBack(was, e.prices, years, e.jump ?? 0).toPrecision(6));
      // The taxes lag the zone's prices, not its own.
      recollect(e, own, holdOf(state, t), wills?.get(t));
    }
  }
  // A debt owed in its own money is worth, in dollars, what its money is: it falls as the country's prices outrun the
  // dollar's – the turn's rate and a jump – and grows as they lag; a debt owed in foreign money does not move. Germany's
  // war bonds burnt in 1923, the reparations owed in gold did not (Economy.foreignDebt; the PM's answer of 22 November).
  // The rate a debt pays is fixed by its era and size, not by prices (crises.ts interestRate), so nothing is counted
  // twice. A zone's member goes by the zone's prices.
  for (const [tag, e] of Object.entries(out)) {
    if (gone.has(tag)) continue;
    const was = state.countries[tag]?.economy?.prices ?? 100;
    const now = e.prices ?? 100;
    if (e.owedBank !== undefined && was > 0 && now > 0) {
      const bank = e.owedBank * (was / now) * (1 + DOLLAR[state.scenarioId] / 100) ** years;
      if (bank < 0.001) delete e.owedBank;
      else e.owedBank = money(bank);
    }
    const foreign = Math.min(Math.max(0, e.debt), Math.max(0, e.foreignDebt ?? 0));
    const own = e.debt - foreign;
    if (own <= 0 || was <= 0 || now <= 0 || now === was) continue;
    e.debt = money(foreign + own * (was / now) * (1 + DOLLAR[state.scenarioId] / 100) ** years);
  }
  // Last, once the debts have read this turn's level against the last one's.
  for (const e of Object.values(out)) redenominate(e);
  return out;
}

/**
 * The player sets the budget between turns: new levels, limited like any
 * change (no line more than triples, taxes stay below 70% of GDP). The
 * first budget of the period is remembered, so the turn's game master sees
 * where it started and judges what the new one does to growth and unrest.
 */
export function setBudget<T extends Pick<GameState, "countries" | "player" | "date" | "budgetSet" | "updatedAt"> & Partial<Pick<GameState, "unions">>>(state: T, budget: Budget, now = new Date()): T {
  const country = state.countries[state.player];
  const economy = country?.economy;
  if (!economy) return state;
  // A centre under its core nation's terms sets no more taxes than they leave it (dealCeiling).
  // Only a line the player changed is set, the others keep every digit they have: a small country's army is under a
  // million. Taxes over what a deal leaves are sent too, to be cut to it.
  const ceiling = dealCeiling(state, state.player);
  const changed = Object.fromEntries(
    (Object.entries(budget) as [keyof Budget, number][]).filter(([key, v]) => v !== economy.budget[key] || (key === "revenue" && ceiling !== undefined && v > economy.gdp * ceiling)),
  );
  const limited = limitChange({ country: state.player, ...changed }, economy, undefined, ceiling);
  const after: Budget = {
    revenue: limited.revenue ?? economy.budget.revenue,
    army: limited.army ?? economy.budget.army,
    industry: limited.industry ?? economy.budget.industry,
    social: limited.social ?? economy.budget.social,
    other: limited.other ?? economy.budget.other,
  };
  return {
    ...state,
    countries: { ...state.countries, [state.player]: { ...country, economy: { ...economy, budget: after } } },
    budgetSet: { date: state.date, before: state.budgetSet?.before ?? economy.budget, after },
    updatedAt: now.toISOString(),
  };
}

/** The figures the turn report compares for the player. */
/**
 * The bounds of boundEconomy, in years of output where they are money. Past
 * anything the engine lets a country reach however long the game runs – it
 * settles reserves around a tenth to a third of GDP and caps taxes at 70% of
 * it, so even a country that spent nothing could not put by a year of output
 * every year – and past any country in history (the largest reserves ever
 * held were about 1.3 years of output): what lies beyond was written into
 * the save by hand.
 */
export const ECONOMY_BOUNDS = { reserves: 2, reservesPerYear: 1, revenue: 2, troops: 1_000_000 } as const;

/** What a country's money is measured against: its own output, or a quarter of the largest economy's for a government left with little land (one in exile keeps its gold). */
export interface EconomyBasis {
  /** The largest GDP in the world. */
  largest: number;
  /** Years since the game began. */
  years: number;
}

/**
 * An economy with what no game could have reached taken out: reserves past
 * two years of output and one more for every year played, taxes past two,
 * a billion soldiers, stores past what the engine keeps, rates outside any
 * country's, figures that are not numbers. Debt and spending have no
 * ceiling: a game can run them up, and more of either never helps a player.
 * A save edited by hand, or a cloud copy changed outside the game, loads as
 * a country the engine can run; a played game, however long, loads unchanged.
 */
export function boundEconomy(e: Economy, basis: EconomyBasis = { largest: 0, years: 0 }): Economy {
  const n = (value: number, min: number, max = Infinity) => (Number.isFinite(value) ? clamp(value, min, max) : min);
  const gdp = Number.isFinite(e.gdp) && e.gdp > 0 ? e.gdp : 0.05;
  const output = Math.max(gdp, (Number.isFinite(basis.largest) ? basis.largest : 0) / 4);
  const years = Number.isFinite(basis.years) ? Math.max(0, basis.years) : 0;
  return {
    ...e,
    gdp,
    growth: n(e.growth, -100, 100),
    inflation: n(e.inflation, -100, 1_000_000),
    unemployment: n(e.unemployment, 0, 100),
    budget: {
      revenue: n(e.budget.revenue, 0, output * ECONOMY_BOUNDS.revenue),
      army: n(e.budget.army, 0),
      industry: n(e.budget.industry, 0),
      social: n(e.budget.social, 0),
      other: n(e.budget.other, 0),
    },
    debt: n(e.debt, 0),
    reserves: n(e.reserves, 0, output * (ECONOMY_BOUNDS.reserves + ECONOMY_BOUNDS.reservesPerYear * years)),
    troops: n(e.troops, 0, ECONOMY_BOUNDS.troops),
    tradeCut: n(e.tradeCut, 0, 1),
    ...(e.shock !== undefined ? { shock: n(e.shock, -100 * HOME_WAR_MAX, 0) } : {}),
    ...(e.war !== undefined ? { war: n(e.war, 0) } : {}),
    ...(e.factories !== undefined ? { factories: n(e.factories, FACTORIES_BOUNDS[0], FACTORIES_BOUNDS[1]) } : {}),
    ...(e.extraction !== undefined ? { extraction: n(e.extraction, 1, EXTRACTION_MAX) } : {}),
    ...(e.neglect !== undefined ? { neglect: n(e.neglect, 0, 1) } : {}),
    ...(e.strained !== undefined ? { strained: n(e.strained, 0, MOBILISATION_LOSS) } : {}),
    ...(e.losses ? { losses: Object.fromEntries(Object.entries(e.losses).map(([k, v]) => [k, n(v ?? 0, 0, LOSSES_MAX)])) } : {}),
    ...(e.land !== undefined ? { land: n(e.land, 0) } : {}),
    ...(e.earned !== undefined ? { earned: Number.isFinite(e.earned) ? clamp(e.earned, 0, 1) : 1 } : {}),
    ...(e.worth ? { worth: Object.fromEntries(Object.entries(e.worth).filter(([, w]) => Number.isFinite(w) && w > 0)) } : {}),
    ...(e.offBudget !== undefined ? { offBudget: n(e.offBudget, 0) } : {}),
    ...(e.armsBill !== undefined ? { armsBill: n(e.armsBill, 0) } : {}),
    ...(e.armsAbroad !== undefined ? { armsAbroad: n(e.armsAbroad, 0) } : {}),
    ...(e.armsIdle !== undefined ? { armsIdle: n(e.armsIdle, 0) } : {}),
    ...(e.armsUnmet !== undefined ? { armsUnmet: n(e.armsUnmet, 0) } : {}),
    ...(e.upkeep !== undefined ? { upkeep: n(e.upkeep, 0) } : {}),
    ...(e.hunger !== undefined ? { hunger: clamp(n(e.hunger, 0), 0, 1) } : {}),
    ...(e.stocks ? { stocks: Object.fromEntries(Object.entries(e.stocks).map(([k, v]) => [k, n(v ?? 0, 0, MAX_STOCK_MONTHS)])) } : {}),
  };
}

/** Every country's economy within boundEconomy, `years` after the game began; the same object where nothing was out of bounds. */
export function boundEconomies<T extends Pick<GameState, "countries">>(state: T, years = 0): T {
  const largest = Math.max(0, ...Object.values(state.countries).map((c) => (c.economy && Number.isFinite(c.economy.gdp) ? c.economy.gdp : 0)));
  let countries: GameState["countries"] | null = null;
  for (const [tag, country] of Object.entries(state.countries)) {
    if (!country.economy) continue;
    const bounded = boundEconomy(country.economy, { largest, years });
    if (JSON.stringify(bounded) === JSON.stringify(country.economy)) continue;
    countries ??= { ...state.countries };
    countries[tag] = { ...country, economy: bounded };
  }
  return countries ? { ...state, countries } : state;
}

export const snapshot = (e: Economy): EconomyFigures => ({ gdp: e.gdp, debt: e.debt, reserves: e.reserves, troops: e.troops, balance: round(balance(e), 2) });

/**
 * "$39 bn", "$3000 bn", "$0.45 bn" — for the prompt, always in the unit the answer is read in: told "$3 tn", a model gave a
 * revenue of 3 (GitHub issue 3; budgetInBillions). Down to the smallest contract for arms, a thousand dollars (deals.ts
 * orderStep).
 */
export function formatMoney(billions: number): string {
  const abs = Math.abs(billions);
  const sign = billions < 0 ? "-" : "";
  return `${sign}$${abs >= 100 ? Math.round(abs) : abs >= 1 ? round(abs, 1) : round(Number(abs.toPrecision(2)), 6)} bn`;
}

/** The provinces each country owns, with their map data. */
/** The provinces a country holds and does not own. */
function heldOnly(regions: Record<string, RegionState>, map: Record<string, MapRegion>, tag: string): MapRegion[] {
  return Object.entries(regions).flatMap(([id, r]) => (r.controller === tag && r.owner !== tag && map[id] ? [map[id]] : []));
}

function provincesByOwner(regions: Record<string, RegionState>, map: Record<string, MapRegion>): Map<string, MapRegion[]> {
  const out = new Map<string, MapRegion[]>();
  for (const [id, r] of Object.entries(regions)) {
    const p = map[id];
    if (!p) continue;
    const list = out.get(r.owner) ?? [];
    // The people there now: a scenario on another date's map starts them from its own figures.
    list.push(r.pop !== undefined ? { ...p, pop: r.pop } : p);
    out.set(r.owner, list);
  }
  return out;
}
