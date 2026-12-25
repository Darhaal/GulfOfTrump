import type { AdviceMessage, AdvisorId, NewMinistryId } from "./advisors";
import type { PartyEmblemKey } from "./partyEmblems";
import type { BlocKind } from "./foreign";
import type { ResourceEntry, ResourceType } from "./resources";
import type { Town } from "./towns";
import type { LawId, Laws } from "./laws";
import type { Paper } from "./paper";

/**
 * The game's data model. Everything the model (the LLM) may change lives in
 * GameState as plain JSON, so a save is the state itself and the engine can
 * check every change the model proposes against it.
 */

export const LOCALES = ["ru", "uk", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export type Localized = Record<Locale, string>;
/** Authored text comes in three languages; text the model writes, in one. */
export type Text = string | Localized;

export type ScenarioId = "1914" | "1933" | "1939" | "1950" | "1957" | "1964" | "1973" | "1979" | "1991" | "1999" | "2014" | "2022";
export type MapId = "world_1914" | "world_1938" | "world_1994" | "world_2010";
/** A turn's length: an hour, six hours, a day, three days, then a week and longer (engine/calendar.ts TIME_STEPS). */
export type TimeStep = "hour" | "hours6" | "day" | "days3" | "week" | "month" | "quarter" | "half" | "year";

/** Abstract 0–100 indices: the model reads them as rough strength, not truth. */
export interface Stats {
  stability: number;
  economy: number;
  military: number;
}

export interface CountrySeed {
  name: Localized;
  /** Map colour, the same in both themes. */
  color: string;
  leader: string;
  government: Localized;
  stats: Stats;
  /**
   * Exists politically but holds no land at the start — a Soviet republic in
   * August 1991. Playable; gains regions when the model grants them.
   */
  dormant?: boolean;
  /**
   * A general mobilisation ordered on this day, on or before the start, with its source beside it: its reserves come in on
   * the era's timetable and its readiness counts from that day, at war or not (engine/mobilisation.ts warCallUp). An order
   * after the start is the game's to make.
   */
  mobilising?: string;
  /**
   * Its capital on the date where the date's state differs from today's (engine/capitals.ts CAPITALS): the Republic of
   * China's Nanking, not the People's Republic's Peking. [longitude, latitude], its source beside it.
   */
  capital?: [number, number];
  /** Where its government sat on the date, away from its capital, its source beside it: Chungking from 20 November 1937. */
  seat?: [number, number];
}

export interface WarSeed {
  id: string;
  name: Localized;
  attackers: string[];
  defenders: string[];
  since: string;
  /**
   * A ceasefire in force on the date (War.truce): a frozen front, the line held and the war unended – Karabakh from 1994,
   * Idlib from March 2020. Either side may break it by a plan or an order (engine/foreign.ts); unbroken, it is carried a
   * year on when it runs out. `from`, after the start date: a truce history agreed later – the UN truce in Yemen of 2 April
   * 2022 – laid on its day in the historical mode only (engine/foreign.ts historyTruces); the free mode's war runs its own course.
   */
  truce?: { until: string; terms?: Localized; from?: string };
  /** A civil war under way on the date: the country, its rebels, how they rose and how rightful each side is taken to be (engine/civilWar.ts seedCivilWars). */
  civil?: { of: string; rebels: string; how: CivilHow; legitimacy?: Record<CivilSide, number> };
  /** What each side fights for, where that is not all of the enemy's land (War.goal). */
  goal?: WarGoal;
  /** What each side fought for in history, laid in the historical mode only (in place of `goal`): the free mode's war sets its own aims. */
  goalHistory?: WarGoal;
  /**
   * Members that fight to keep the enemy's land they hold on the first day, at the share they hold of each province, laid
   * in the historical mode only (War.goal, beside `goalHistory`): Japan's occupied China of 1939 under its clients.
   */
  keepsHistory?: string[];
}

/**
 * What each side of a war fights for, where that is not all of the enemy's land: by side, the share of each province's
 * people (0–100, as provinceHeld) it means to hold. A province missing from a side's entry is one it does not advance in,
 * only defends; a side missing from it fights for all the enemy's land. Belgrade's war in Croatia from October 1991 was
 * for the Serb areas, not for Croatia.
 */
export type WarGoal = Record<string, Record<string, number>>;

/**
 * A foreign power's forces on a government's land with its consent (engine/garrisons.ts): the Soviet 40th Army in
 * Afghanistan, ISAF. They fight in that government's wars there where their power is on its side; otherwise they only
 * stand. `troops` are thousands of `by`'s own army, which its economy already counts – not soldiers added to it.
 */
export interface GarrisonSeed {
  by: string;
  in: string;
  troops: number;
  /** Where they stand (the map's ids); missing, all the host's provinces. */
  regions?: string[];
  /** The day they came, when after the date's eve: an earlier start of the date goes without them. */
  since?: string;
  /** The day they leave by history (ISAF's mandate ended on 31 December 2014). */
  until?: string;
  /** The force's name, for the game master and the war panel: "ISAF", "40th Army". */
  name?: Localized;
  /**
   * A base its power fights its own wars from: an occupation's army or forces stationed by treaty, which its power may send
   * to a war it fights within reach of its host's land (engine/fronts.ts) – Eighth Army and the Far East Air Forces in Japan
   * went to Korea in 1950 while Japan stayed out of the war. Without it a garrison fights only in its host's wars.
   */
  base?: true;
  /**
   * The heavy weapons it holds where a source counts them, by kind or, for tanks, aircraft and ships, by type (a light tank
   * weighs as engine/forces.ts weighs one): Eighth Army's divisions in Japan had a company of M24 light tanks each, not
   * their share of the US Army's medium tanks. A kind it leaves out is its soldiers' share of its power's (engine/arsenal.ts
   * heldParts); its aircraft over a front are that share always (engine/fronts.ts stationedAir).
   */
  arms?: Partial<Record<WeaponKind | ArmsType, number>>;
  /**
   * The share of full combat efficiency its command rated it at, 0–1, where a source gives it: Far East Command rated
   * Eighth Army's four divisions in Japan at 65 to 84% in May 1950. It weighs on what it fights with, not on its power's
   * strength left at home (engine/fronts.ts).
   */
  ready?: number;
  /**
   * The ships at hand in its theatre that carry it to a war it is sent to (a base), where a source counts them, by type: its
   * lift there, in place of its power's fleet wherever that sails (engine/warMeans.ts sent). Eighth Army crossed to Korea in
   * July 1950 in the Shipping Control Administration's Japanese-manned ships and the Amphibious Group's, not the US Navy's.
   */
  shipping?: Partial<Record<"landing" | "capital" | "escort", number>>;
  /** Where the number comes from: a dated link. */
  source: string;
}

/** A garrison in the game: the seed's fields; `end` once it left (engine/garrisons.ts). */
export type Garrison = Omit<GarrisonSeed, "source" | "since"> & {
  end?: { date: string; turn: number; how: GarrisonEnd };
};

/** Why a garrison left: its day came, the host broke with its power or fought it, the war it fought in ended, the turn withdrew it, or a side is gone. */
export const GARRISON_ENDS = ["until", "host", "peace", "withdrawn", "gone"] as const;
export type GarrisonEnd = (typeof GARRISON_ENDS)[number];

export interface AllianceSeed {
  id: string;
  name: Localized;
  members: string[];
  since: string;
  /** A military alliance unless said otherwise. */
  kind?: BlocKind;
  /** A world body: every country in the game is a member except these (members is then ignored). */
  allExcept?: string[];
  /** What it binds its members to, in a sentence or two. */
  terms?: Localized;
  /** The date its term ends, if it has one. */
  until?: string;
  /**
   * Where an attack on a member binds the others (engine/intentions.ts treaty calls): NATO's North Atlantic, the Rio
   * Pact's Americas, the Pacific of ANZUS and America's treaties. Without one a military alliance binds for its
   * members' home land only, never an overseas possession.
   */
  area?: TreatyArea;
  /** Whether it takes new members: NATO, the Warsaw Pact, the Rio Pact do; a bilateral treaty never. Without it, a bloc of three or more is open. */
  open?: boolean;
  /** False for a treaty that binds no one to anyone – arms control, a convention, a settlement: no trust it settles, no pact broken by a war. */
  binds?: false;
  /**
   * A military alliance aimed at these powers alone: an attack by one of them binds its members, another's does not
   * (the Serbo-Greek treaty of 1913 was against Bulgaria, and Greece stayed out when Austria attacked Serbia).
   * Without it a treaty binds against any aggressor.
   */
  aimedAt?: string[];
  /**
   * A pledge of defence alone, led by one power far stronger than the rest: its members are bound to stand by one that is
   * attacked, not one that attacks, and its leader holds the others back from a war over a skirmish (engine/relations.ts
   * freeHand) – NATO, the Warsaw Pact and their kin. The Pact of Steel bound Italy to Germany's wars, aggressive ones too.
   */
  defensive?: boolean;
  /**
   * The member whose army stands on the other members' land to defend it – Japan's Kwantung Army in Manchukuo under the
   * protocol of 15 September 1932: an enemy that strikes that member from beside such a host strikes its army there, and
   * the host is in the war from that day (engine/intentions.ts struckHosts).
   */
  garrison?: string;
  /**
   * The provinces a settlement divides between two of its members, each holding its part by the agreement rather than by
   * a front – the West Bank's Area C, left to Israel by the Interim Agreement of 28 September 1995 (Oslo II): its
   * contesting side, share and towns stay with no war while the settlement stands (engine/occupation.ts agreedSplit).
   */
  splits?: string[];
  /** For a pact: the years it keeps its signatories from planning war on each other, where the real pact is known to have held less or more than the era's usual (Alliance.ban). */
  ban?: number;
  /**
   * The states that joined after it was founded, each with its day: Brunei joined ASEAN on 7 January 1984. In the
   * historical mode each joins on its day (engine/foreign.ts historyTreaties); a day before the start date is the start's
   * own membership, which `members` already gives.
   */
  joined?: Record<string, string>;
}

/** The parts of the world a treaty's guarantee covers (engine/scenarios/treaties.ts AREAS). */
export const TREATY_AREAS = ["north-atlantic", "americas", "pacific", "southeast-asia", "middle-east", "europe", "east-asia"] as const;
export type TreatyArea = (typeof TREATY_AREAS)[number];

export interface Scenario {
  id: ScenarioId;
  map: MapId;
  startDate: string;
  /** The turn's length where nobody picks one, as in the world's own runs; a player's first turn is a week at most (engine/calendar.ts firstStep). */
  defaultStep: TimeStep;
  /** The hour of the start date the game begins at, the player's capital's time: 19 August 1991 at 6, the GKChP's announcement. Missing, midnight. */
  startHour?: number;
  title: Localized;
  /** One sentence under the title on the front page. */
  tagline: Localized;
  /** The world on the start date, in about three paragraphs (blank lines between), behind the front page's "More". */
  story: Localized;
  briefing: Localized;
  /** English background for the model: what is happening on the start date. */
  context: string;
  /** Raw owner slug of a historical polygon -> country tag. */
  aliases: Record<string, string>;
  /** Historical polygon id -> owner tag, where the map data is wrong for this date. */
  owners: Record<string, string>;
  /** Modern country code (Natural Earth adm0_a3) -> owner tag, for every province of it. */
  modernOwners?: Record<string, string>;
  /** Province id -> owner tag: the finest correction, applied last. */
  provinceOwners?: Record<string, string>;
  /** Province id -> holder tag, for land occupied on the start date. */
  provinceControllers?: Record<string, string>;
  /** Province id -> tag of the side holding part of it on the start date (a front runs through it). */
  provinceContested?: Record<string, string>;
  /** How much of each contested province the other side holds at the start, %. */
  provinceHeld?: Record<string, number>;
  /** The towns the contesting side holds in those provinces on the start date (English names of the map's towns). */
  provinceTaken?: Record<string, string[]>;
  countries: Record<string, CountrySeed>;
  wars: WarSeed[];
  /** Foreign forces on a government's land with its consent on the date (engine/garrisons.ts). */
  garrisons?: GarrisonSeed[];
  alliances: AllianceSeed[];
  /** Countries offered first on the pick screen. */
  featured: string[];
  /** Protests under way on the start date. */
  protests?: ProtestSeed[];
  /** How loyal each country's army, police, security services and elites are on the start date. */
  loyalty?: Record<string, Loyalty>;
  /**
   * People on the start date, for a scenario that borrows another date's map:
   * thousands by modern country (Natural Earth adm0), today's borders. The
   * provinces of a country listed share its figure as the map shares the
   * map's; the rest are scaled by `others`.
   */
  people?: { byCountry: Record<string, number>; others: number };
  /**
   * People on the start date of single provinces, thousands, where the map shares a country's people wrongly between them
   * (the map's Gaza has a third of its real people): applied last, over the map and `people`. Each figure says its source.
   */
  provincePeople?: Record<string, number>;
  /**
   * Other starts of the same date, chosen on its card: a week before it, say.
   * Everything else of the date (its economy, people, quotes, scene, plans)
   * stays keyed by the scenario's id; `getScenario(id, variant)` lays a
   * variant over the date.
   */
  variants?: Partial<Record<StartVariant, ScenarioVariant>>;
  /** The variant this scenario was laid out for, by `getScenario`; missing for the date itself. */
  variant?: StartVariant;
  /** The one country a start is played as, chosen for the player (the tutorial): no country to pick. */
  player?: string;
}

/**
 * The starts a date may offer besides its own day: the week before it, and
 * on 2022 the tutorial, the first morning of the invasion played as Ukraine
 * with a guide and its first turns written in advance (engine/tutorial.ts).
 */
export const START_VARIANTS = ["eve", "tutorial"] as const;
export type StartVariant = (typeof START_VARIANTS)[number];

/**
 * What a start other than the date's own day changes: its day, its words, and
 * the world as it stood then. A war or treaty of the date that had not begun
 * on that day is left out by itself; what else differs is given here.
 */
export type ScenarioVariant = Pick<Scenario, "startDate" | "tagline" | "story" | "briefing" | "context"> &
  Partial<Pick<Scenario, "defaultStep" | "startHour" | "wars" | "alliances" | "provinceOwners" | "provinceControllers" | "provinceContested" | "provinceHeld" | "provinceTaken" | "protests" | "loyalty" | "featured" | "player">> & {
    /** Leader lines that differ on that day, by country. */
    leaders?: Record<string, string>;
    /** Countries only that start has, beside the date's own: the Free City of Danzig a week before 1 September 1939. */
    countries?: Record<string, CountrySeed>;
  };

/** A protest a scenario starts with; its words in each language. */
export interface ProtestSeed {
  title: Localized;
  stage: (typeof PROTEST_STAGES)[number];
  size: number;
  where: string[];
  demands: Localized;
  by?: Localized;
  country?: string;
  support?: number;
  organisation?: number;
  backer?: string;
  killed?: number;
}

/** $bn a year, dollars of the day. */
export interface Budget {
  revenue: number;
  army: number;
  industry: number;
  social: number;
  /** Administration, debt service and the rest. */
  other: number;
}

/** A country's economy and army (see engine/economy.ts). Money in $bn of the day. */
export interface Economy {
  /** $bn a year. */
  gdp: number;
  /** Real growth, % a year. */
  growth: number;
  /** % a year. */
  inflation: number;
  /** % of the workforce. */
  unemployment: number;
  budget: Budget;
  debt: number;
  /** Gold and foreign currency. */
  reserves: number;
  /** Soldiers, thousands. */
  troops: number;
  /** Share of imports cut off by blockade, sanctions or war, 0–1. */
  tradeCut: number;
  /** Strategic resources in store, months of need. */
  stocks: Partial<Record<ResourceType, number>>;
  /** Points of this turn's growth that a war on the country's own soil took (engine/economy.ts): taken out again before growth drifts next turn. */
  shock?: number;
  /** $bn a year of the army budget a government abroad added for a war it fights, given back after the peace. */
  war?: number;
  /** At war, what a thousand soldiers' pay, food and keep cost a year, $bn: its income at home's (engine/economy.ts UPKEEP); the army's money past it buys weapons (engine/arsenal.ts procurement). */
  upkeep?: number;
  /** At war, how far its people's consumption falls below subsistence, 0–1, the war taking past what its output leaves (engine/economy.ts hungerOf): it eats into their food (engine/civilians.ts famine) and their will. */
  hunger?: number;
  /** Soldiers, thousands, a government abroad called up from its reserves for a war on its own soil (engine/mobilisation.ts warCallUp), sent home after the peace. */
  called?: number;
  /** Of `called`, the recruits it drafted for its allies' doors past the reserves it had (engine/mobilisation.ts warCallUpParts), thousands. */
  raised?: number;
  /**
   * The day it began to call up its reserves at no war, against a belligerent at its door (armed neutrality,
   * engine/mobilisation.ts neutralDoors): its army stands mobilised from that day if the war comes to it
   * (engine/warMeans.ts readiness). Gone once the danger has passed.
   */
  calledSince?: string;
  /**
   * Share of the people's goods need the consumer factories built by industry spending and policies hold up
   * (engine/development.ts): built over months, run down over years; negative when industry is starved.
   */
  factories?: number;
  /** What the mines and wells it holds give against what the land alone gives: 1 when missing, up to 1.3 (engine/development.ts). */
  extraction?: number;
  /** Research effort: the share of GDP its government puts into research against its era's usual, 1/3 to 2; 1 when missing (engine/researchEffort.ts). */
  researchEffort?: number;
  /**
   * How run down the state's administration, police, roads and upkeep are, 0–1 (engine/economy.ts upkeepOf): the "other"
   * line kept below its usual share wears them down over months, and restoring it mends them; none when missing.
   */
  neglect?: number;
  /**
   * The government's split of the industry line between heavy and light industry (engine/industry.ts): points moved to
   * heavy (+) or light (−) industry from the usual split for the era, income and system, at most 20; the usual when missing.
   */
  tilt?: number;
  /**
   * The industrial structure (engine/industry.ts): points heavy industry stands above (+) or below (−) its usual share of
   * output for the era, income and system; it follows the split over years, and a system changed overnight leaves its
   * plants as they were. The usual when missing.
   */
  lean?: number;
  /** The share of output a long mobilisation's strain takes now (engine/mobilisation.ts), given back as it eases; none when missing. */
  strained?: number;
  /**
   * Shares of output a standing cause holds the economy below its level by (engine/economy.ts): a power shortage, trade
   * cut off (imports gone without and exports lost), a war on its own soil, strategic bombing. Levels, not tolls on growth:
   * a cause that stands keeps the gap, one that goes gives it back. None when missing.
   */
  losses?: OutputLosses;
  /** The value (people times income) of the land it held when the engine first kept its books: its resource appetites go with that land. */
  land?: number;
  /**
   * What a province that came out of another country's books makes against its own land, by province (engine/economy.ts
   * followLand): its output per person and income over its own land's. Land carries its own money: poor land taken by a
   * rich state stays poor, and takes along no more than it brought. A ratio, so it follows whatever moves the whole GDP –
   * growth, prices, a default. Only land that changed hands; missing, 1 for its own land.
   */
  worth?: Record<string, number>;
  /**
   * The share of its GDP that its land makes, 0–1, while next to all of its land is lost and its books stand on the floor
   * (engine/economy.ts followLand): that land's rate, by which the rest comes back. Missing, all of it.
   */
  earned?: number;
  /** The day it last defaulted on its debt (engine/economy.ts): lenders lend it nothing for some years after. */
  defaulted?: string;
  /** Years lenders stay away after that default, from its haircut (engine/economy.ts exclusionYears); missing in older saves: DEFAULT_YEARS. */
  defaultYears?: number;
  /** The share of its debt its default wrote off this turn (engine/economy.ts): what it owes on its deals is cut alike (engine/deals.ts). */
  writtenOff?: number;
  /** Defaults the game has played, past the record of Reinhart and Rogoff's table before its start (engine/debtLine.ts). */
  defaults?: number;
  /**
   * The day the game's last default was cured, its lenders back (engine/economy.ts): the record fades from it. For a default
   * the game began in, the day its spell began (engine/debtLine.ts defaultAtStart).
   */
  lastDefault?: string;
  /**
   * For a state the game began just out of a restructuring (engine/debtLine.ts restructuredBefore), its debt over GDP on
   * the date's start, unrounded: its line is no lower until it defaults again – borrowing past it counts as for anyone.
   */
  lineFloor?: number;
  /**
   * $bn of `debt` owed in foreign money: other governments' loans, reparations it could not pay at once, a union's debt
   * abroad its heirs took, and what it borrows at the split it already has. It keeps its worth as prices run; the rest,
   * owed in its own money, burns with it (engine/economy.ts). None: all of it in its own money.
   */
  foreignDebt?: number;
  /**
   * $bn the government owes its own central bank for a war's deficit printed – the short bills it discounted (economy.ts
   * books): owed in its own money, so it burns as prices run, but no default or credit limit reads it, and it costs no
   * interest, the bank paying its profit back to the treasury. Missing, none.
   */
  owedBank?: number;
  /**
   * $bn of reserves it held the first turn of its present wars (engine/economy.ts): the currency's cushion, which pays no
   * part of the war's deficit – only what came in above it does (crises.ts crisisLimits `spare`); cleared at peace.
   */
  warReserves?: number;
  /** $bn it lent each partner in a war (engine/aid.ts WAR_LOAN), by tag: a partner's default on it burns the lender (`burnt`). */
  lent?: Record<string, number>;
  /** The day a partner it lent in a war defaulted (engine/aid.ts): it gives in kind, not in loans, from then on. */
  burnt?: string;
  /**
   * Its army in peacetime, share of GDP: the date's figure, the era's usual share for a country at war on the date, a
   * union's for its heirs. A government abroad at peace brings its army back to it (engine/economy.ts).
   */
  armyNorm?: number;
  /** Fighting, or back from a war or a union's end and not yet at its army in peacetime (armyNorm): it demobilises (engine/economy.ts). */
  demobilise?: boolean;
  /** $bn a year paid over the last turn outside the budget's lines – joint projects, the Games, warheads, launch sites, contracts for arms – from the reserves and loans. */
  offBudget?: number;
  /** The part of `offBudget` contracts for arms took (engine/deals.ts): bought, or made and sent on credit. */
  armsBill?: number;
  /** The part of `armsBill` paid to sellers abroad, for money or on credit: a deficit, but none that is printed (engine/economy.ts homeDeficit). */
  armsAbroad?: number;
  /** $bn it is behind on for goods it took on credit, by the seller it owes: a part of its debt (engine/deals.ts settleOwed). */
  arrears?: Record<string, number>;
  /**
   * $bn a year of the army line's arms money over the last turn that no plant at home could turn into weapons (engine/
   * arsenal.ts ownArms, PLANT_INCOME): not spent, so out of the deficit (engine/economy.ts spending) – what a state cannot
   * build it buys only from a seller who delivers.
   */
  armsIdle?: number;
  /**
   * $bn a year of a war's arms money its plants could not take this turn (engine/economy.ts, books.arms): never raised, so
   * in no budget, tax or loan – what turns more of its plants to arms (engine/arsenal.ts converting).
   */
  armsUnmet?: number;
  /**
   * The level of prices, 100 on the day the engine first kept the books (missing: 100): each turn's inflation and a freeing
   * of prices' one-off jump move it, so a month's rise and a year's read off it (engine/economy.ts).
   */
  prices?: number;
  /**
   * The money overhang, share of GDP: money a plan's held prices left with nothing to buy – the printed deficit the plan
   * holds out of its prices, less what growing output and rising prices take up (engine/economy.ts). While it stands: queues,
   * a small loss of output and a black market; a freeing of prices lets out the share it frees at once.
   */
  overhang?: number;
  /** The one-off rise of prices over the last turn that a freeing of prices let out of the overhang, share (2.45: +245%). */
  jump?: number;
  /**
   * The share of its deficit an economy that left a plan still cannot borrow at home, 0–1: what the plan held, fading as a
   * market to borrow in grows (engine/economy.ts UNBANKED_HALF). Kept while above the plan it still has; missing, none.
   */
  unbanked?: number;
  /**
   * The share of the war's pull on prices a government holds down by controls and rationing, 0–1 (engine/economy.ts
   * warControls): the money it prints into held prices joins the overhang, and the controls lifted after the peace let
   * the overhang out. Missing, none.
   */
  controls?: number;
  /**
   * How much of a whole market a government has learned to hold by controls, 0–1 (engine/economy.ts controlsKnownNow):
   * learned at war, kept after it. Missing, all of it – save at a start before any state had run them (1914).
   */
  controlsKnown?: number;
  /**
   * How soft the budget constraint a plan leaves still is, 0–1: while output falls the central bank lends loss-making
   * enterprises outside the budget and prints it (engine/economy.ts softCredit). At least the plan's share; it fades only
   * while credit is held tight. Missing, none.
   */
  soft?: number;
  /** Credit held tight by the government's order: no soft credit, and the soft constraint fades. */
  tight?: boolean;
  /** What the last turn printed into open prices, a share of GDP a year, the soft credit with it: a currency zone pools it (engine/zones.ts). */
  printed?: number;
  /** Supply links broken and not yet felt: the disorganisation still to come, a share of output (economy.ts disorganise). */
  disorder?: number;
  /** The level of prices TAX_LAG months back, what the taxes paid now were assessed on (economy.ts pricesBack, collection). Missing, the level now. */
  pricesBack?: number;
  /** The share of the taxes assessed the revenue now holds (economy.ts collection): lost to the lag, a run-down administration, a dropped plan, a state falling apart. Missing, all. */
  collected?: number;
  /** The share collected on the economy's first turn, which its starting revenue already holds (economy.ts structuralRevenue). Missing, all. */
  taxBase?: number;
  /** The share of a plan dropped whose taxes the plan withheld and no tax service collects yet, 0–1, fading (economy.ts HANDLE_HALF). Missing, none. */
  untaxed?: number;
  /** The rate a year a remembered jump of prices set (economy.ts JUMP_MEMORY), kept while prices run above their causes; it fades fast once nothing is printed (MEMORY_HALF). */
  memory?: number;
  /** How far people have learned to flee the money, 0–1, from years of prices running away (economy.ts fledNow): it lets a deficit past the peak of the inflation tax run into prices. Missing, none. */
  fled?: number;
  /** An administrative rise of prices ordered this turn, the rise of the level (engine/policies.ts, economy.ts adminRise): the turn's books read it once; never saved. */
  raise?: number;
}

/**
 * A common currency several states issue (engine/zones.ts): a union's money its heirs keep at its end – the rouble zone
 * of 1992–93. Every member's printing goes into the common money and every member has its prices; a member leaves with
 * money of its own, and the core's leaving ends it.
 */
export interface CurrencyZone {
  /** The union whose money it is. */
  union: string;
  /** The heir whose central bank holds the money: its leaving ends the zone. */
  core: string;
  /** Who uses the money now; none once it ended. */
  members: string[];
  /** The union's end. */
  since: string;
  /** Who left with money of its own, when, and how: by its own course, or defending its market from the core's freed prices. */
  left?: { tag: string; date: string; how: "own" | "coupons" }[];
  /** The day the core left and the zone ended. */
  end?: string;
}

/** What holds a country's output below its level, shares of it (engine/economy.ts Economy.losses). */
export interface OutputLosses {
  /** Time and goods lost to queues, hoarding and barter while a money overhang stands (engine/economy.ts QUEUE_LOSS). */
  queues?: number;
  power?: number;
  trade?: number;
  war?: number;
  bombing?: number;
  /** Supply links a plan's end or a union's break-up broke, before new ones form (engine/economy.ts disorganise). */
  links?: number;
}

export interface CountryState {
  tag: string;
  name: Text;
  color: string;
  /** The player chose this colour: the palette refresh on load leaves it alone. */
  customColor?: boolean;
  leader?: string;
  /** When its leader took office, as the engine saw the change (engine/outcome.ts); missing before the first change in a game. */
  leaderSince?: string;
  government?: Text;
  /** The retired 0–100 ratings, still in older saves; nothing reads them. */
  stats?: Stats;
  dormant?: boolean;
  /** Its capital, where it differs from engine/capitals.ts CAPITALS (CountrySeed.capital). */
  capital?: [number, number];
  /** Where its government sits while its capital is lost, and until it holds it again (engine/capitals.ts moveSeats). */
  seat?: [number, number];
  /** Missing in saves from before the economy; added when the game opens. */
  economy?: Economy;
  /**
   * A government that holds no land and carries on abroad. For any government
   * but the player's, `standing` (0–100) is how much it still counts: its
   * host, allies at war, troops and resistance at home keep it up; it fades
   * without them, and at nothing it gives up (engine/warEnd.ts).
   */
  exile?: {
    since: string;
    host?: string;
    standing?: number;
    offered?: string;
    /** What each thousand of its soldiers cost a year when it went into exile, $bn: its patron pays it (engine/warEnd.ts payExileArmies). */
    pay?: number;
    /** Since when it has had no refuge: after EXILE_ALONE_YEARS it gives up (engine/warEnd.ts). */
    alone?: string;
  };
  /**
   * Since when a government the engine plays has held a tenth of its people or less (`tenth`), or has lost its capital
   * and holds half of them or less (`capital`), in a war between states: after CORNERED_MONTHS it asks for peace or goes
   * into exile (engine/warEnd.ts).
   */
  cornered?: { tenth?: string; capital?: string };
  /** A government another country set up in land it took: a provisional or puppet government (engine/provisional.ts). */
  client?: Client;
  /** Its politics in brief, kept by the engine for every country but the player's (engine/abroad.ts). */
  domestic?: Domestic;
  /** The people its leader line names, with their portraits (engine/people.ts); rebuilt when the line changes. */
  rulers?: Rulers;
  /** Its weapons (engine/arsenal.ts); missing in saves from before them until the game opens. */
  arsenal?: Arsenal;
  /** Its foreign course, kept by the engine for the countries that matter (engine/relations.ts). */
  course?: Course;
  /** What it is after for decades, whoever governs (engine/strategy.ts): for the countries that matter and the player's; missing before the first turn of a save from before them. */
  strategies?: Strategy[];
  /**
   * Its knowledge as its research money moved it (engine/technology.ts); for the countries that matter, not the
   * player's (whose research is its own: Research). Missing: at the pace it began at.
   */
  tech?: CountryTech;
  /** Policies at work and trade agreements' gains (engine/policies.ts); missing when none. */
  programmes?: Programme[];
  /** Months its people have been kept under arms beyond the peace's share (engine/mobilisation.ts); missing when they are not, and before the record was kept. */
  mobilised?: number;
  /** Its people's food at war on the last turn, % of need (engine/civilians.ts, engine/provision.ts), where they went short: what its will to fight bears (engine/warMeans.ts). Missing at peace, when fed, and before the record was kept. */
  fed?: number;
  /**
   * The day a general mobilisation it ordered before its war began (CountrySeed.mobilising): its reserves come in and its
   * readiness counts from that day; with no war after the era's timetable it stands down (engine/mobilisation.ts).
   */
  mobilising?: string;
  /** How it treats the prisoners it holds, when its orders set it (the player's government); otherwise its kind of state and its history say (engine/captivity.ts treatmentOf). */
  treatment?: Treatment;
  /** The generations its wars in this game have shaped, after history's of the date (engine/generations.ts); missing until a war leaves one. */
  generations?: Generation[];
}

/** Land a beaten government took from a claimant and lost back to it while a third power held it (engine/warEnd.ts restoreClaims). */
export interface Handover {
  /** The power holding the land. */
  by: string;
  /** The government the land passed to. */
  to: string;
  since: string;
  /**
   * Weapons the power took there, by kind: its share, by the land, of what it took from the beaten government at its
   * surrender and from the powers whose armies stood on its land (engine/warEnd.ts passedArms). They go with the land, at
   * its leaving, to a side of the country's quarrel it favours (engine/civilWar.ts handoverHeir).
   */
  arms?: Partial<Record<WeaponKind, number>>;
}

/**
 * A provisional or puppet government an occupier set up: who set it up and
 * when, the land still to pass to it, how far its people accept it, and who
 * abroad recognises it (engine/provisional.ts).
 */
export interface Client {
  /** The government that set it up. */
  patron: string;
  since: string;
  /** The country whose land it governs, when it is a new government beside an old one that fights on. */
  of?: string;
  /** Provinces still to pass to it from its patron, a share a turn; empty once they all have. */
  land: string[];
  /** How far its people take it as their own government, 0–100: low, a puppet; high, accepted. */
  accepted: number;
  /** Governments that recognise it, and those that refuse to; the rest keep silent. */
  recognised: string[];
  refused: string[];
  /** The treaty that ties it to its patron. */
  bloc?: string;
}

/** Terms a war can end on, when one side has collapsed (engine/warEnd.ts). */
export const PEACE_TERMS = ["annex", "government", "restore", "demilitarise", "reparations"] as const;
export type PeaceTerms = (typeof PEACE_TERMS)[number];

/**
 * What an order may do to end a war of the player's: a surrender, an enemy's standing offer taken, by its kind
 * (engine/warEnd.ts OfferKind), or its army leaving all it holds in the war (engine/withdrawal.ts).
 */
export const ENDING_HOWS = ["surrender", "terms", "peace", "passage", "truce", "ask", "withdraw", "cede"] as const;
export type EndingHow = (typeof ENDING_HOWS)[number];

/**
 * The player's own word on one act its orders were read to mean (engine/warWord.ts): the engine ends a war or hands land over
 * only on a yes, and a yes or a no is for that act alone.
 */
export interface WarAnswer {
  /** The act: its war, how and with whom, or the order that withdraws or cedes (engine/warWord.ts OrderedEnd). */
  id: string;
  /** The war it is of; none where troops leave the land of a country the player does not fight. */
  war?: string;
  how: EndingHow;
  /** The enemy: whose offer it takes, whom it asks for peace, or who answers for the side given in to; the owner of the land left, or who gets the land ceded. */
  with: string;
  /** The orders it was read in. */
  orders: string[];
  yes: boolean;
  /** What the window showed of it when the turn was sent, with the others answered as they were: the answer holds for that alone. */
  shown?: ShownEnd;
}

/**
 * Why a yes no longer counts once the turn comes to it (engine/warWord.ts whyVoid): a country entered or left that war, the
 * land it was about is another, the enemy's offer is not the one that was shown, or the player is out of that war already.
 */
export type VoidWhy = "sides" | "land" | "offer" | "over";

/** An end of a war as the player was shown it, to be held against the turn it is carried out in (engine/warWord.ts stillShown). */
export interface ShownEnd {
  /** Who fights on each side. */
  sides: string;
  /** The enemy's offer it takes, by what it offers. None is a surrender, or a withdrawal. */
  offer?: string;
  /** The provinces the player loses by it, its own and those it holds, and the ones it gets. */
  lost: string[];
  got: string[];
  /** Who leaves the war where it goes on without it. */
  leaver?: string;
  /** The player's own government ends by it: a civil war's peace. */
  falls?: true;
  /** The wars a withdrawal ends for the player, with the others it said yes to: by who fights in them, and whether the player leaves one its allies fight on. */
  wars?: { war: string; sides: string; act: "leave" | "silence" }[];
}

/** A request for terms a government made to the player's, standing until it is answered or lapses (engine/warEnd.ts). */
export interface PeaceOffer {
  by: string;
  since: string;
  until: string;
  /** What it offers: by default, what the player holds of its land. */
  terms: PeaceTerms;
  /** A ceasefire proposed on the line held (one history's calendar set: engine/scenarios/intentions.ts PlanSeed.ceasefire), not a peace. */
  ceasefire?: boolean;
  /**
   * What moved its maker to ask (Plan.cause), which decides what the offer is (engine/warEnd.ts offerKind) and settles its
   * peace as it would one between two governments the engine plays. None on an offer from a save made before it was kept, or
   * of a government in exile: read as weariness.
   */
  cause?: PlanCause;
  /** The nation its maker leaves its land to (Plan.leaves). */
  leaves?: string;
  /** Asked by a member at the end of its means for itself alone (Plan.separate): a request for terms, whatever its allies hold. */
  separate?: boolean;
}

export type Gender = "male" | "female";

/** A person of the game — a leader, or anyone holding a post (engine/people.ts). */
export interface Person {
  /** A known person's id (scripts/portraits/people.json), or one made from the name. */
  id: string;
  name: string;
  gender: Gender;
  /** Their portrait in public/portraits; without one, a shadow of their sex and era. */
  portrait?: string;
}

/** The people a leader line names, in its order, and the line they were read from. */
export interface Rulers {
  line: string;
  people: Person[];
  /** Which of them leads: the prime minister under a king, say. */
  lead: number;
}

/** How a game treats real history after the start date: history as a strong tendency, or its own course. The first is what a new game offers. */
export const GAME_MODES = ["historical", "free"] as const;
export type GameMode = (typeof GAME_MODES)[number];

export const AIM_KINDS = ["reclaim", "expand", "protect", "security", "recover"] as const;
/** Win back land; take a neighbour's; guard a protégé; stand up to a threat; put its own house in order. */
export type AimKind = (typeof AIM_KINDS)[number];

/** What a government wants abroad. */
export interface Aim {
  kind: AimKind;
  target?: string;
  /** How much it matters, 0–100. */
  weight: number;
  /** From the scenario's date, not read off the state. */
  seeded?: boolean;
  /**
   * Written by one of the country's strategies (engine/strategyRules.ts strategyAims), put back every turn while it stands
   * and gone with it: never a reason to choose that strategy again (engine/strategy.ts strategiesFor).
   */
  strategy?: boolean;
  /** A pledge given after an aggression holds until this date, renewed by the next attack (engine/aggression.ts). */
  until?: string;
  /**
   * A guardian's word aimed at these powers alone: it binds against their attack, not another's – Britain and France
   * guaranteed Poland against Germany and declared no war on the Soviet Union when it invaded too.
   */
  against?: string[];
}

/** How a government sees one other country. */
export interface Tie {
  /** From what the other did, -100 (betrayed) to 100; eases back toward where their treaties put it. */
  trust: number;
  /** Built by incidents, 0–100; halves in about a year. */
  tension: number;
  /** The danger it sees in the other, 0–100: power, closeness, hostility. Recomputed every turn. */
  threat: number;
  /** How close the other is, 0–100, from where their people live. Recomputed every turn with the map. */
  near: number;
  /** Share of its exports that go to the other, %: how much it depends on that market. Recomputed every turn with the map. */
  trade?: number;
  /** Their land touches (a province each owns or holds side by side): an army needs no fleet to reach the other. Recomputed every turn with the map's neighbours. */
  land?: boolean;
  /**
   * Alarm the other raised by a deed – joint manoeuvres, a first satellite or missile, a nuclear strike – on top of the
   * threat the course computes; it halves in a year (engine/relations.ts raiseAlarm).
   */
  alarm?: number;
}

/**
 * `aggression`: an attack on a third country, condemned by a government that watched it (engine/aggression.ts);
 * `boycott`: it stayed away from the Games this government hosted; `sport-ban`: it called for this country's ban from the Games (engine/sport.ts);
 * `broke-deal`: a trade deal torn up or left undelivered (engine/deals.ts);
 * `joint`: a joint action carried out together; `left-joint`: one it walked out of (engine/joint.ts);
 * `recalled`: it recalled its ambassador; `broke-relations`: it broke off relations (engine/envoys.ts).
 */
export const DEED_KINDS = ["attacked", "joined-enemy", "came-to-aid", "stood-aside", "left-bloc", "sanctioned", "aided", "allied", "made-peace", "broke-pact", "occupied", "provoked", "aggression", "repression", "atrocity", "boycott", "sport-ban", "broke-deal", "joint", "left-joint", "recalled", "broke-relations"] as const;
export type DeedKind = (typeof DEED_KINDS)[number];

/** Something another country did that a government remembers. */
export interface Deed {
  by: string;
  what: DeedKind;
  date: string;
  /** What it did to trust. */
  weight: number;
}

/** A government's foreign course: set when it takes office, moved by the engine every turn. */
export interface Course {
  /** Appetite for force, 0–100, set by the government that holds office. */
  hawk: number;
  /** How far it looks abroad, 0–100: crisis, war-weariness and a weak government turn it inward. */
  reach: number;
  aims: Aim[];
  /** The countries that matter to it. */
  ties: Record<string, Tie>;
  /** What others did, newest last. */
  memory: Deed[];
  /** When this course was set, and by what. */
  set: { date: string; how: "start" | GovernmentChange };
}

/**
 * What a country is after for decades, whoever governs it (engine/strategy.ts): a nation under one flag, land taken
 * back, its kin under another state brought home, land taken from a neighbour, the straits open to it, the bomb, the
 * regime kept alive, a rival held in check, staying out of others' quarrels, a following of its own, an empire kept,
 * a coast, catching up with the rich, needing nobody.
 */
export const STRATEGY_KINDS = ["reunify", "reclaim", "unite", "expansion", "straits", "deterrent", "survival", "contain", "neutrality", "sphere", "empire", "sea", "industry", "autarky"] as const;
export type StrategyKind = (typeof STRATEGY_KINDS)[number];

/**
 * What a government did for a strategy, as the engine did it: moved money to the army, laid down ships, moved money
 * to industry, hastened the atomic work, reached a stage, opened a crisis over it, was held back at the brink, went
 * to war, sent aid short of war, found allies, was held by a treaty with the very country it aims at, tried the
 * other's strength in an incident.
 */
export const STRATEGY_ACTS = ["arm", "fleet", "build", "atom", "stage", "press", "held", "war", "aid", "allies", "pact", "probe"] as const;
export type StrategyAct = (typeof STRATEGY_ACTS)[number];

/** One decision taken for a strategy: the chain a country's card shows under it. */
export interface StrategyStep {
  date: string;
  act: StrategyAct;
  /** A stage reached: its number, from 1. */
  n?: number;
  /** The country it turned on: the guardian that held it back, the ally found, the one aided. */
  with?: string;
}

export interface Strategy {
  kind: StrategyKind;
  /** Whom it is about: the other half of the nation, the holder of the lost land, the rival. */
  target?: string;
  /** The day it was taken up. */
  since: string;
  /**
   * How far it has come, 0–100, as the engine measures it each turn: of a goal that ends, the way gone; of a line
   * that is kept by being held, how well it holds (engine/strategyRules.ts standing).
   */
  progress: number;
  /** How it came to be: with the game, when the state changed its regime, as the world changed, or by the player's word. */
  how: "start" | "regime" | "world" | "player";
  /** What it is measured against, where that is a count of the day it began (an empire's provinces). */
  base?: number;
  /** A project in stages: the one being worked on, from 0 (engine/strategyRules.ts STAGES). */
  stage?: number;
  /** The provinces it is about, where that is not all of the target's land: the Straits, the kin's land, the other half as it stood. */
  where?: string[];
  /** The great power that stands behind the target, where one does: what has to be dealt with first. */
  guard?: string;
  /**
   * What the government moved for it: the share of its output to the army and to industry (given back when it ends),
   * and how much more of the arms money goes to the yards (ships for a goal over the sea).
   */
  effort?: { army?: number; industry?: number; ships?: number };
  /** What was done for it, the latest last (a few are kept). */
  steps?: StrategyStep[];
  /** Years in a row a line kept by being held has been failing: a state gives up what it cannot hold. */
  failing?: number;
}

/** Why the laboratories could not make what the government ordered invented (engine/technology.ts). */
export const INVENTION_REFUSALS = ["listed", "share", "behind", "held", "recent", "luck"] as const;
export type InventionRefusal = (typeof INVENTION_REFUSALS)[number];

export const PLAN_KINDS = ["war", "join", "bloc", "leave", "peace", "policy", "sanction", "deal", "talks"] as const;
/**
 * Attack a country; enter a war under way; found or join a bloc; leave one; seek peace (the strategic plans);
 * a policy at home; sanctions on another government or lifting them; a trade agreement; talks to ease a quarrel (the peaceful ones, engine/policies.ts).
 */
export type PlanKind = (typeof PLAN_KINDS)[number];

/** The strategic plans, kept by the governments that matter. */
export const STRATEGIC_KINDS: readonly PlanKind[] = ["war", "join", "bloc", "leave", "peace"];

export const POLICY_KINDS = ["infrastructure", "industry", "technology", "market", "prices", "austerity", "stimulus", "armament", "disarmament", "liberalise", "crackdown"] as const;
/** A government's policy at home (engine/policies.ts): programmes of building, industry and science; economic reform, an administrative rise of prices, austerity, stimulus; arming or cutting the army; opening the regime or tightening it. */
export type PolicyKind = (typeof POLICY_KINDS)[number];

/** A policy at work after its adoption, or a trade agreement's gains: what the engine applies each turn until it runs out (engine/policies.ts). */
export interface Programme {
  /** The plan that adopted it (or the agreement's bloc). */
  id: string;
  kind: PolicyKind | "trade";
  since: string;
  until: string;
  /** A trade agreement: the partner. */
  with?: string;
  /** A trade agreement: the growth it adds, points a year. */
  gain?: number;
  /** Budget lines it added, as shares of GDP, taken back when it ends. */
  lines?: Partial<Record<"army" | "industry" | "social" | "other", number>>;
}

export const INCIDENT_KINDS = ["border", "airspace", "naval", "spy", "expulsion", "cyber", "trade", "minority"] as const;
/** A border clash, an airspace violation, a naval incident, a spy scandal, diplomats expelled, a cyber attack, a trade dispute, clashes over a minority. */
export type IncidentKind = (typeof INCIDENT_KINDS)[number];

export const INCIDENT_CAUSES = ["claim", "rivalry", "blocs", "sanctions", "regimes", "war-nearby", "tension"] as const;
/** What set two states against each other: a claim on land, distrust and tension, rival blocs, sanctions, opposed regimes next door, a war nearby, tension alone. */
export type IncidentCause = (typeof INCIDENT_CAUSES)[number];

export const INCIDENT_ANSWERS = ["escalate", "sanction", "talks", "none"] as const;
/** The answer an incident drew: a war plan, sanctions, talks, or protests alone. */
export type IncidentAnswer = (typeof INCIDENT_ANSWERS)[number];

export const PLAN_STAGES = ["incident", "tension", "decision", "preparation", "action"] as const;
export type PlanStage = (typeof PLAN_STAGES)[number];

/** `aggression`: the answer to an attack on a third country (engine/aggression.ts), its case in `origin`. */
export const PLAN_CAUSES = ["claim", "ambition", "treaty", "threat", "incident", "weariness", "new-government", "opportunity", "seeded", "economy", "politics", "trade", "tension", "aggression", "independence", "passage"] as const;
export type PlanCause = (typeof PLAN_CAUSES)[number];

export const PLAN_ENDS = ["carried-out", "compromise", "refused", "outmatched", "unrest", "government", "target-gone", "overtaken", "mediation", "deterred", "economy"] as const;
/** How a plan ended; a crisis (a war plan) can also be talked down by a mediator, deterred by the target's backers, or dropped for the economy's sake (engine/standoffs.ts). */
export type PlanEnd = (typeof PLAN_ENDS)[number];

export const BECAUSE_KINDS = [
  "incident",
  "claim",
  "ambition",
  "backing",
  "diversion",
  "deterrent",
  "mediation",
  "talks",
  "trade",
  "weak",
  "unrest",
  "election",
  "slump",
  "inflation",
  "sanctions",
  "election-lost",
  "coup",
  "new-government",
  "war",
  "war-on",
  "defeat",
  "tenure",
  // The world's answer to aggression (engine/aggression.ts): alarm at a country's attacks, and a world body's call.
  "aggression",
  "un-call",
  "league-call",
  /** An election put off: war on the country's own soil, a strong enemy at its door, martial law. */
  "war-home",
  "war-near",
  "martial-law",
  /** Elections suspended by law (engine/laws.ts): the player's vote waits until the law is lifted. */
  "suspended",
  /** Sanctions over a government's mass crimes at home (engine/repressions.ts). */
  "atrocity",
  /** A client government turned against its patron declares independence, and the patron's war to keep it (engine/intentions.ts). */
  "patron",
  "breakaway",
  /** A war for passage, not land (PlanSeed.passage): Japan's on Thailand in December 1941. */
  "passage",
] as const;
export type BecauseKind = (typeof BECAUSE_KINDS)[number];

/**
 * Why something happened, for the news and the game master (engine/standoffs.ts):
 * the incident a crisis grew from, the ally that deterred it, the mediator,
 * the slump before a coup, the lost election before a change of course.
 */
export interface Because {
  kind: BecauseKind;
  /** The country behind it: the mediator, the deterrent ally, the backer, the victim of a war. */
  country?: string;
  /** When: the month an incident began in. */
  date?: string;
  /** The kind of incident. */
  incident?: IncidentKind;
}

export const COLONY_HOWS = ["handover", "community", "war", "union"] as const;
/**
 * How a colony comes free (engine/colonies.ts): handed over by agreement; independent inside its metropole's community
 * (the Commonwealth, the French Community); after a colonial war; joined to a state that already exists.
 */
export type ColonyHow = (typeof COLONY_HOWS)[number];

export const COLONY_STAGES = ["rule", "demands", "talks", "autonomy", "war"] as const;
/** Quiet rule; a national movement's demands; talks with a day set; self-government in a federation; a colonial war. */
export type ColonyStage = (typeof COLONY_STAGES)[number];

export const COLONY_COURSES = ["hand-over", "delay", "fight", "federation"] as const;
/** What a metropole does about a colony: hand it over, put it off, fight its movement, offer it self-government in a federation. */
export type ColonyCourse = (typeof COLONY_COURSES)[number];

export const COLONY_CHANGES = ["demands", "talks", "autonomy", "delayed", "refused", "rising", "crushed", "agreement", "independence"] as const;
export type ColonyChange = (typeof COLONY_CHANGES)[number];

/**
 * A colony on its way to independence (engine/colonies.ts). Its land is the
 * modern countries it covers, with provinces added or left out, as long as
 * someone other than the state it becomes rules them; its metropole is
 * whoever rules most of it.
 */
export interface Colony {
  /** The calendar's id (scenarios/colonies.ts), or the metropole's and the state's tags for one the free mode found. */
  id: string;
  /** The state it becomes, or joins. */
  tag: string;
  /** Who rules it now. */
  of: string;
  adm0: string[];
  plus?: string[];
  minus?: string[];
  /** Read from the calendar (scenarios/colonies.ts). */
  seed?: string;
  stage: ColonyStage;
  /** When it reached its stage. */
  since: string;
  /** How hard its people push for independence, 0–100. */
  pressure: number;
  /** The day set for independence: history's in the historical mode, the one agreed in talks. */
  due?: string;
  /** The metropole's course, and the one already acted on. */
  course?: ColonyCourse;
  answered?: ColonyCourse;
  /** Its colonial war, and the movement that fights it. */
  war?: string;
  movement?: string;
  /** The calendar's war is behind it: crushed or settled. */
  fought?: boolean;
  /** Its movement fought the metropole to the table: the state is the movement's. */
  won?: boolean;
  end?: { date: string; turn: number; how: ColonyHow | "gone" };
}

export const REPUBLIC_STAGES = ["union", "sovereignty", "independence"] as const;
/** A union's republic: inside it; its sovereignty declared (its laws above the union's); its independence declared, its day to leave set. */
export type RepublicStage = (typeof REPUBLIC_STAGES)[number];

export const UNION_OFFERS = ["treaty", "confederation"] as const;
/** What a union's centre offers its republics to stay: a new union treaty (a federation of sovereign republics), or a confederation (they keep most powers). */
export type UnionOffer = (typeof UNION_OFFERS)[number];

export const REPUBLIC_CHANGES = ["sovereignty", "declared", "withdrawn", "released", "held", "crackdown", "offered", "signed", "refused", "reform", "deal", "left"] as const;
export type RepublicChange = (typeof REPUBLIC_CHANGES)[number];

/** One republic of a union and its national movement (engine/republics.ts). */
export interface UnionRepublic {
  tag: string;
  /** Its people when the record began, thousands: its weight among the union's republics. */
  people: number;
  /** How hard its people push to leave the union, 0–100. */
  pressure: number;
  stage: RepublicStage;
  /** When it reached its stage. */
  since: string;
  /** The day it is to leave, set when it declares independence: history's in the historical mode, a referendum's months away in the free mode. */
  due?: string;
  /** The centre agreed to let it go: it leaves on its day without a fight. */
  released?: boolean;
  /** The player's orders let it go: acted on in the coming period. */
  release?: boolean;
  /** It signed the centre's offer and stays under it. */
  signed?: boolean;
  /** The centre holds it by force in the coming period: the orders' or the centre's own answer. */
  force?: boolean;
  /** The orders of the player governing it: its government declares independence in the coming period. */
  declare?: boolean;
  /** The orders of the player governing it: its government signs the centre's offer when the talks end. */
  sign?: boolean;
  end?: { date: string; turn: number; how: "left" | "union-end" | "gone" };
}

/**
 * A union of many nations and its republics' movements (engine/republics.ts):
 * the centre's offer and reform, the force it used, each republic's way, and
 * the union's end when its largest nation leaves too.
 */
export interface UnionMovements {
  union: string;
  /** The centre's offer and its talks: on `due` those that will sign it. */
  offer?: { kind: UnionOffer; since: string; due: string; signed?: string };
  /** The offer the player's orders chose since the last turn, acted on in the coming period; "none" withdraws the one on the table. */
  asked?: UnionOffer | "none";
  /** Economic reform under way since this day: the hope of better times holds some republics in. */
  reform?: string;
  /**
   * The core nation's terms, accepted by the player's centre on this day (engine/republics.ts DEAL_WORTH): its own budget
   * and taxes, its laws above the union's, its resources. It holds the core in past the others' going while the centre
   * holds together and sheds no blood, for a quarter of the centre's revenue and a looser grip.
   */
  deal?: string;
  /**
   * The share of its output the centre's revenue may reach under the core's terms: what it collected when it accepted them,
   * less the core's taxes (engine/republics.ts holdDealRevenue).
   */
  dealTake?: number;
  /** How much force the centre has used lately, 0–100: it fades by half each half year. */
  outrage: number;
  /**
   * The centre's weakness on the game's first day (engine/republics.ts centreWeakness): history's days for the republics
   * move by how much weaker or stronger it grew since, from 0.6 at least. Missing in older saves: 0.6.
   */
  startWeakness?: number;
  /**
   * The centre's weakness as history's days read it (engine/republics.ts castUnions): it follows the weakness a month behind,
   * each turn closing 1 − e^(−days/30) of the gap, so a crisis of a day hardly moves them and one that lasts moves them in
   * full (PM's decision of 17 November). It starts at startWeakness; an older save starts it at the weakness it first reads.
   */
  weaknessTrend?: number;
  republics: UnionRepublic[];
  end?: { date: string; turn: number };
}

export const MOVEMENT_STAGES = ["quiet", "demands", "autonomy", "referendum", "insurgency", "declared"] as const;
/**
 * A national movement's stage (engine/movements.ts): quiet; its demands made; its autonomy granted; a referendum set; an
 * insurgency fought; its independence declared.
 */
export type MovementStage = (typeof MOVEMENT_STAGES)[number];

export const MOVEMENT_ANSWERS = ["autonomy", "vote", "refuse", "force", "release"] as const;
/** A state's answer to a movement in it: autonomy granted, a referendum allowed, nothing given, force, independence granted. */
export type MovementAnswer = (typeof MOVEMENT_ANSWERS)[number];

export const MOVEMENT_CHANGES = ["demands", "autonomy", "refused", "force", "referendum", "vote", "insurgency", "declared", "released", "crushed", "independence", "calm"] as const;
export type MovementChange = (typeof MOVEMENT_CHANGES)[number];

/**
 * A nation's movement inside a state that is not its own (engine/movements.ts): one for each nation and state the date's
 * data names (scenarios/movements.ts) – Chechnya in Russia, Catalonia in Spain, the Kurds in Iraq – and one for each other
 * nation without a state of its own that a state rules (the Poles in Russia in 1914, the Eritreans in Ethiopia). Its land
 * stays in the data and the map, not the save.
 */
export interface NationalMovement {
  /** The data's id; `nation:<adm0>:<state>` for a nation the map finds. */
  id: string;
  /** The state the nation would found, and its side in an insurgency. */
  tag: string;
  /** The state it lives in, or claims it while it holds its land. */
  of: string;
  /** How ready its people are to leave given the chance, 0–1: the data's for the date. */
  identity: number;
  stage: MovementStage;
  /** When it reached its stage. */
  since: string;
  /** How hard its people push to leave, 0–100. */
  pressure: number;
  /** Force used against it, 0–100: it lifts the push for years and fades. */
  outrage: number;
  /** When its autonomy was granted. */
  autonomy?: string;
  /** Its referendum: the day, whether the state agreed to it, and the share that voted yes once held, %. */
  referendum?: { day: string; agreed: boolean; yes?: number };
  /** The state's answer, and the day it gave it: the player's government's from its orders is acted on the next period. */
  answer?: MovementAnswer;
  answered?: MovementAnswer;
  answeredOn?: string;
  /** The day it becomes independent, once its state has let it go. */
  due?: string;
  /** Its insurgency's war. */
  war?: string;
  /** When its last insurgency was crushed. */
  crushed?: string;
  /**
   * The fighters it can put in the field, thousands (engine/movements.ts): what its last war left of them, growing back
   * towards what its people and their push can raise; missing, as many as those can.
   */
  fighters?: number;
  /**
   * The powers whose peace keeps its state's army off its land (KFOR's nations in Kosovo from June 1999): while one of them
   * stands, its state hardly answers it by force (engine/movements.ts chooseAnswer).
   */
  guard?: string[];
  end?: { date: string; turn: number; how: "independence" | "crushed" | "gone" };
}

/** A plan of one government that takes several turns: it grows stage by stage, or fades or fails (engine/intentions.ts). */
export interface Plan {
  id: string;
  kind: PlanKind;
  by: string;
  /** War, join and peace: the enemy; bloc: the threat it answers. */
  target?: string;
  /** War: the allies it counts on; bloc: whom it brings in. */
  partners?: string[];
  /** Join and peace: the war; once a war plan is carried out, the war it began. */
  war?: string;
  /** War: the scenario's war it begins, a war of the date that an earlier start opens before it (its id and name, when the engine starts it). */
  begins?: string;
  /**
   * War: the land the planner goes to war for, where that is not all of the target's (War.goal): the share of each
   * province's people it means to hold. The war it begins fights for that alone, and ends when it is held (engine/intentions.ts).
   */
  goal?: Record<string, number>;
  /** War: the land its target fights for in turn, where that is not all of the planner's, as `goal` gives the planner's (War.goal). */
  targetGoal?: Record<string, number>;
  /**
   * Join: the war plan whose partner this government was – its word to the ally, the blank cheque. That war opens with its
   * planner and the partners that could strike the target that day; this one goes in by this plan on its own day: at once
   * when it fights the target's side already, sooner when the war grows past the target, or never if it backs off
   * (engine/intentions.ts strikesNow, rates; PM's rules of 19 November). The pricing counts it in the coalition its plan
   * named (engine/standoffs.ts enteredBalance).
   */
  pledge?: string;
  /** Bloc: the years its treaty runs as signed, where history gives them (PlanSeed.term); else the era's BLOC_TERM. */
  term?: number;
  /** Leave: the bloc; bloc: the one it joins, or the one it founded. */
  bloc?: string;
  /** Join: the side it takes. */
  side?: "attackers" | "defenders";
  /** Bloc: what it founds. */
  blocKind?: "alliance" | "pact";
  /** Policy: which. */
  policy?: PolicyKind;
  /** Sanction: lift the sanctions instead of imposing them. */
  lift?: boolean;
  /** What led to it: the incident ("i12-1"), the plan it answers, or the act of aggression ("g12-1", engine/aggression.ts). */
  origin?: string;
  cause: PlanCause;
  stage: PlanStage;
  since: string;
  /** When it reached its stage. */
  moved: string;
  /**
   * The day its next stage passes on, when the dice passed it in a period that ended before the stage's pace allowed
   * (engine/intentions.ts walk): a guarantor's declaration two days after its ultimatum, on a turn of a day.
   */
  paced?: string;
  /** For a plan a scenario seeds: when history did it. It bends the dice, never forces them. */
  due?: string;
  /** For a war history holds to its day: the enemies its planner fought when it was planned – it strikes on its day only while it still fights them. */
  amid?: string[];
  /**
   * A war history holds to its day (engine/intentions.ts heldToDay): the balance with everyone's backers
   * (engine/standoffs.ts ratio), the target's bomb (engine/atom.ts nuclearShield) and the planner's trust in the target
   * when the engine first weighed it. While it is held, only what turned against the planner since counts.
   */
  /**
   * What a war history holds to its day entered play with (engine/intentions.ts crisisRates `held`): the balance, the target's
   * bomb, the planner's trust in it, and – missing in plans that entered before them – its trouble at home, its economy's pain
   * and a bloc it shares with the target. Only a change since counts against the war. `theirs`: the target and those who
   * stood by it then; a war with any of them is the war the plan counted on, and its balance is weighed so.
   */
  entered?: { odds: number; shield: number; trust: number; trouble?: number; pain?: number; bloc?: number; theirs?: string[] };
  /** Crisis talks and peace: the government that mediates between the two (engine/mediation.ts). */
  mediator?: string;
  /** Its envoy, a person in KNOWN_PEOPLE: its foreign minister while still in office. */
  envoy?: string;
  /** The city of the conference, an id in scenarios/venues.ts. */
  venue?: string;
  /**
   * Peace: a nation whose land the side asking for terms leaves to it, its owner kept, under the guard of the side that
   * grants them (engine/movements.ts leaveLand): Belgrade's forces out of Kosovo by the Kumanovo agreement and Resolution
   * 1244, 9–10 June 1999.
   */
  leaves?: string;
  /**
   * Peace: a member's separate peace (PM, 12 December 2026), an armistice: it moves no land – what each side occupies of
   * the other's it holds, not owns, ownership moving only by a final peace's term – and the member leaves every war it
   * fights the enemy's side in, its partners fighting on (engine/intentions.ts separatePeace): France at Compiègne on 22
   * June 1940, Germany holding the north and the Atlantic coast, Britain still at war.
   */
  separate?: boolean;
  /** How it ended; an ended plan stays a few turns for the panel. */
  end?: { date: string; turn: number; how: "done" | "failed" | "faded"; why: PlanEnd };
}

/** The kinds of weapons the engine counts: rifles in thousands, the rest in pieces. */
export const WEAPON_KINDS = ["rifles", "artillery", "tanks", "aircraft", "ships", "airDefence", "drones"] as const;
export type WeaponKind = (typeof WEAPON_KINDS)[number];

/**
 * The types within a kind, each with its own job (engine/forces.ts): aircraft
 * are fighters, attack planes and tactical bombers, strategic bombers and
 * transports; ships are capital ships and carriers, escorts, submarines and
 * landing ships with transports; tanks are light, medium, heavy and main
 * battle tanks, with infantry fighting vehicles.
 */
export const ARMS_TYPES = ["fighter", "attack", "bomber", "transport", "capital", "escort", "submarine", "landing", "light", "medium", "heavy", "mbt", "ifv"] as const;
export type ArmsType = (typeof ARMS_TYPES)[number];

/** How many of a kind a country has, and their technology level: 1 for the Great War, 6 for today; a fraction while old and new serve side by side. */
export interface ArmsStock {
  n: number;
  /** The average generation of those in service, kept beside `gens`. */
  level: number;
  /** How many of each generation (engine/forces.ts GENERATIONS) serve, by its number; given to saves from before by step 54. */
  gens?: Record<string, number>;
  /** For aircraft, ships and tanks: how many of each type, adding up to n (missing in saves from before step 37). */
  types?: Partial<Record<ArmsType, number>>;
}

/** The player's order to build a number of one type (or of a kind), which the arms money serves first until it is filled or lapses (engine/forces.ts). */
export interface ArmsOrder {
  type: ArmsType | WeaponKind;
  /** How many were ordered. */
  n: number;
  /** How many have been built for it so far. */
  built: number;
  /** When it was given. */
  since: string;
  /** Years from then to its full delivery: the game master's, clamped to what the kind and the country allow (engine/arsenal.ts leadBounds); an order from an older save has none (engine/forces.ts leadOf). */
  lead?: number;
}

/** A country's weapons (engine/arsenal.ts). */
export interface Arsenal {
  stock: Partial<Record<WeaponKind, ArmsStock>>;
  /** The player's: made and lost over the last turn, by kind. */
  made?: Partial<Record<WeaponKind, number>>;
  lost?: Partial<Record<WeaponKind, number>>;
  /** The player's: received from abroad over the last turn, bought or given. */
  got?: Partial<Record<WeaponKind, number>>;
  /** Parts of a weapon it has paid for abroad and not received, below one of a kind: they come with the next delivery. */
  due?: Partial<Record<WeaponKind, number>>;
  /** It has atomic weapons. */
  nuclear?: boolean;
  /**
   * How many times its peacetime plants' arms its industry makes now, ≥ 1: civilian plants turned to arms while its arms
   * money asked more than they made at war, turned back at peace (engine/arsenal.ts CONVERT_PACE). Missing: 1.
   */
  converted?: number;
  /** Its soldiers by training, thousands, adding up to the economy's (engine/army.ts); missing in older saves until step 17. */
  men?: ArmyMen;
  /** Its command and doctrine (engine/command.ts); missing in older saves until the turn's step gives it. */
  command?: ArmyCommand;
  /** The player's: its armies as the game master last described them. */
  organisation?: ArmyOrganisation;
  /** The player's: what its orders told industry to build, until filled or lapsed. */
  orders?: ArmsOrder[];
}

/**
 * An army's command and doctrine: its fighting worth man for man against a competent conscript army of its day, 1
 * (Dupuy's combat effectiveness value), and since when a reform runs (engine/command.ts).
 */
export interface ArmyCommand {
  level: number;
  reform?: string;
  /** The war it fights: the soldiers it went in with and its dead (thousands), and its home land lost at worst (share). */
  war?: { troops: number; killed: number; lost: number };
}

/** Soldiers by training, thousands: career soldiers, conscripts already trained, recruits still in training. */
export interface ArmyMen {
  pro: number;
  trained: number;
  recruits: number;
}

/** One of the player's armies, fleets or air forces, as the game master described it. */
export interface Formation {
  name: string;
  kind: "front" | "army" | "corps" | "fleet" | "air" | "reserve";
  divisions: number;
  commander?: string;
  /** The commander's character in a few words ("bold, impatient"): how he fights his sector (engine/formations.ts). */
  character?: string;
  /** Where it fights or stands, in words. */
  theatre?: string;
  /** The provinces it stands in. */
  provinces: string[];
  note?: string;
}

/** The player's army organisation and when it was described. */
export interface ArmyOrganisation {
  date: string;
  turn: number;
  formations: Formation[];
}

/** How a formation fights a turn (engine/formations.ts): falls back, holds its line, probes, attacks, or throws everything in. */
export const POSTURES = ["withdraw", "hold", "probe", "offensive", "assault"] as const;
export type Posture = (typeof POSTURES)[number];
/** A formation's standing task: keep its line, or take ground where it can. */
export const UNIT_TASKS = ["hold", "attack"] as const;
export type UnitTask = (typeof UNIT_TASKS)[number];
/** What the player may order a formation: its task, an offensive or an all-out assault this turn, a withdrawal, a new commander. */
export const ARMY_ORDER_KINDS = ["hold", "attack", "offensive", "assault", "withdraw", "commander"] as const;
export type ArmyOrderKind = (typeof ARMY_ORDER_KINDS)[number];
/** What the general staff made of an order: carried out as given, late, half-heartedly, or badly. */
export const ORDER_FATES = ["done", "late", "half", "badly"] as const;
export type OrderFate = (typeof ORDER_FATES)[number];

/** A formation's commander: his name where the game master gave one, his character and his skill. */
export interface Commander {
  name?: string;
  /** Reckless 2, bold 1, steady 0, careful −1, timid −2. */
  temper: number;
  /** 1–5. */
  skill: number;
}

/** A formation the engine fights with (engine/formations.ts): an army, corps or front holding a sector of one war's front. */
export interface ArmyUnit {
  /** Stable within its war: "<tag>-<n>". */
  id: string;
  tag: string;
  /** Its number among its country's formations in the war: an engine-made one goes by it. */
  n: number;
  /** The game master's name for it (the player's organisation); none for one the engine made. */
  name?: string;
  kind: "front" | "army" | "corps";
  commander: Commander;
  /** The front provinces it holds or fights in, as the last turn left them. */
  sector: string[];
  task: UnitTask;
  /** Guns and shells gathered for an attack, 0–1: a careful commander waits for them. */
  prep: number;
  /** The task was the player's order: the staff keeps it until another. */
  ordered?: boolean;
  /** Months it still needs to regroup after an attack that gained next to nothing. */
  rest?: number;
}

/** A player's order to one of his formations, for the coming turn. */
export interface ArmyOrder {
  war: string;
  unit: string;
  kind: ArmyOrderKind;
  /** A new commander's character (−2 to 2), and his name if the player gave one. */
  temper?: number;
  name?: string;
  /** The order in the player's own words, when it was written rather than picked (engine/formations.ts readArmyOrder): the game master reads it. */
  text?: string;
}

/** A formation's heavy weapons, in pieces: the kinds a sector's fighting weighs. */
export interface UnitForces {
  tanks?: number;
  artillery?: number;
  aircraft?: number;
}

/** One formation's turn as the engine fought it, for the army tab and the report: thousands of soldiers, ground in km. */
export interface SectorTurn {
  war: string;
  unit: string;
  n: number;
  name?: string;
  kind: ArmyUnit["kind"];
  commander?: string;
  posture: Posture;
  /** The province it fought hardest in. */
  at?: string;
  /** Its soldiers killed, wounded and taken prisoner, and the enemy's in its sector. */
  lost: number;
  enemyLost: number;
  /** Prisoners it took. */
  taken?: number;
  /** Ground gained where it fought hardest (negative: given up), km. */
  km: number;
  /** Its soldiers at the turn's start, thousands, and their supply, 0–1. */
  men: number;
  supply: number;
  /** Its tanks, guns and aircraft, as the general staff shared them out (engine/formations.ts UnitForces). */
  forces?: UnitForces;
  /** The player's order, and what the general staff made of it. */
  order?: { kind: ArmyOrderKind; fate: OrderFate };
}

/** The feats of a space and rocket programme (engine/space.ts), in the order history first made them. */
export const SPACE_MILESTONES = ["icbm", "satellite", "animal", "recon", "human", "spacewalk", "lunar-flyby", "moon", "warning", "station", "reusable", "navigation"] as const;
export type SpaceMilestone = (typeof SPACE_MILESTONES)[number];
/** What a space programme puts first: every feat alike, the ones the world watches, or the ones the army needs. */
export const SPACE_FOCUSES = ["balanced", "prestige", "military"] as const;
export type SpaceFocus = (typeof SPACE_FOCUSES)[number];

/** A country's space and rocket programme (engine/space.ts). */
export interface SpaceProgramme {
  /** The year of space technology reached: the leading programme at history's pace keeps the calendar's. */
  level: number;
  /** Share of the research money it takes, %. */
  share: number;
  focus?: SpaceFocus;
  /** Work done on each feat not yet made, in years at history's pace. */
  work: Partial<Record<SpaceMilestone, number>>;
  /** Feats made, with the month. */
  done: { id: SpaceMilestone; date: string }[];
  /** Launches lost since the last feat. */
  failed?: number;
}

/** A launch site ordered in play (the real ones are the engine's: engine/space.ts). */
export interface SpaceSite {
  id: string;
  name: string;
  province: string;
  /** The day it opens: building takes two years. */
  opens: string;
  by: string;
}

/** The space race: every programme, the first of each feat and who made it, the sites built in play. */
export interface SpaceState {
  programmes: Record<string, SpaceProgramme>;
  firsts: Partial<Record<SpaceMilestone, { by: string; date: string }>>;
  sites?: SpaceSite[];
}

/** The Summer and Winter Olympic Games and the football World Cup (engine/sport.ts). */
export const GAMES_KINDS = ["summer", "winter", "cup"] as const;
export type GamesKind = (typeof GAMES_KINDS)[number];

/** Why a host lost its Games: its land conquered, the state gone, war on its own soil, it withdrew, or it was barred. */
export const HOST_LOSSES = ["conquered", "collapsed", "war", "withdrew", "banned"] as const;
export type HostLoss = (typeof HOST_LOSSES)[number];

/** One country's medals at an Olympic Games. */
export interface MedalRow {
  tag: string;
  gold: number;
  silver: number;
  bronze: number;
}

/** One Olympic Games or World Cup: when, where, who chose it and how it went (engine/sport.ts). */
export interface Games {
  /** "summer-1952", "winter-1952", "cup-1950". */
  id: string;
  kind: GamesKind;
  year: number;
  /** The opening day. */
  opens: string;
  /** The host countries: one for the Olympics, up to three for a World Cup; empty until the vote. */
  hosts: string[];
  /** The host city, by history or the vote; a World Cup has none. */
  city?: Localized;
  /** The day the host was chosen, and the countries that bid. */
  awarded?: string;
  bids?: string[];
  /** Hosts that lost these Games before they were held, and why. */
  replaced?: { hosts: string[]; city?: Localized; why: HostLoss; date: string }[];
  status: "planned" | "held" | "cancelled";
  /** Why they were cancelled: a great war, or no host left in time. */
  cancelled?: "war" | "host";
  /** Countries that stayed away in protest, and those barred. */
  boycott?: string[];
  banned?: string[];
  /** The Olympics' medal table as the engine made it: the leaders, and the player's row wherever it stands. */
  medals?: MedalRow[];
  /** The player's place in the medal table, when it won any. */
  rank?: number;
  /** A World Cup's final as the engine played it, and the other two semi-finalists. */
  final?: { winner: string; runnerUp: string; score: [number, number]; penalties?: boolean; semis?: string[] };
  /** Games held before the game began: who led the medal table, or won the Cup, as history has it. */
  champion?: string;
}

/** A country barred from the Olympic Games and the World Cup: by history's anchor, as an aggressor under the world body's sanctions, or by a vote the player called. */
export interface SportBan {
  tag: string;
  since: string;
  by: "history" | "aggression" | "vote";
  until?: string;
}

/** Sport in the game: the Games of the coming years and those held, the bans, the player's bids and boycotts and its money for sport (engine/sport.ts). */
export interface SportState {
  /** The Games from the last held of each kind to the horizon, oldest first. */
  games: Games[];
  bans?: SportBan[];
  /** Games the player's government bids for, and those it will stay away from. */
  bids?: string[];
  boycotts?: string[];
  /** Share of the social budget the player's government gives to sport, %; the era's usual when missing. */
  share?: number;
  /** How the player's sport stands from the money of the last years, 0.6–1.5: it follows the money slowly. */
  form?: number;
  /** A great war (engine/sport.ts greatWar) raging since this day, or the day the last one ended. */
  war?: string;
  peace?: string;
}

/** What a country's electricity is made from (engine/energy.ts). */
export const ENERGY_SOURCES = ["coal", "oil", "gas", "hydro", "nuclear", "wind", "solar"] as const;
export type EnergySource = (typeof ENERGY_SOURCES)[number];

/** Power plants under construction (engine/energy.ts): paid for from the industry line over the years they take. */
export interface PlantWork {
  source: EnergySource;
  /** Capacity it adds, GW. */
  gw: number;
  /** What it costs in all and what has been paid, $bn of the day it was begun. */
  cost: number;
  paid: number;
  since: string;
  /** Who began it: the government's order, its industry minister, or the state's own planners (any government but the player's). */
  by: "order" | "minister" | "state" | "history";
  /** Years it takes to build, set when begun (engine/energy.ts plantYears); missing in saves from before: the old figure of its kind. */
  years?: number;
}

/** A country's electricity (engine/energy.ts): its plants, the demand they serve, what they gave over the last turn. */
export interface PowerBook {
  /** Capacity in service, GW, by source. */
  gw: Partial<Record<EnergySource, number>>;
  /** Electricity the country asks for, TWh a year: it grows with the economy. */
  demand: number;
  /** What the plants delivered over the last turn, TWh a year, with their fuel and the land the country holds. */
  supply?: number;
  /** The share of demand that went unmet over the last turn, 0–1. */
  short?: number;
  building?: PlantWork[];
  /** Nuclear capacity when the book was opened, GW: the uranium the start date's reactors burn is measured against it. */
  base?: number;
  /** The share of the plants the fronts have wrecked (engine/energy.ts): up to the fronts' share of the land, repaired once they go. */
  wrecked?: number;
  /** $bn a year its plants under construction took from the industry line over the last turn. */
  spent?: number;
}

/** The steps of an atomic programme (engine/atom.ts): a first reactor, the material for a bomb, a device, the first test, the hydrogen bomb. */
export const ATOM_STAGES = ["reactor", "material", "device", "test", "hydrogen"] as const;
export type AtomStage = (typeof ATOM_STAGES)[number];

/** A country's atomic programme and its arsenal (engine/atom.ts). */
export interface AtomProgramme {
  /** Stages done, with the day. */
  done: { id: AtomStage; date: string }[];
  /** Work on the stages not yet done, in years at history's pace. */
  work: Partial<Record<AtomStage, number>>;
  /** Share of the research money it takes, %: a government other than the player's (the player's runs on the strategic direction of research). */
  share: number;
  /** Warheads. */
  stock: number;
  /** The player's order for the stockpile: built up or cut down to this many. */
  goal?: number;
  /** Given up, on this day (South Africa's, dismantled). */
  ended?: string;
  /** An arsenal never tested in the open (Israel's). */
  undeclared?: boolean;
}

/** A nuclear strike, the gravest act there is, kept for ever (engine/atom.ts). */
export interface NuclearStrike {
  by: string;
  against: string;
  region: string;
  n: number;
  date: string;
  turn: number;
  /** Thousands killed. */
  deaths: number;
  /** An answer in kind to a strike. */
  answer?: boolean;
  /** A tactical strike on a military target at the front, not on a city (engine/nuclear.ts). */
  tactical?: boolean;
  /**
   * The city the order named, in English, where a city and not the province's own name told where it falls
   * (engine/whereabouts.ts cityPlacesNamed): Norfolk in the province of Virginia, not the province of Nebraska called Norfolk.
   */
  city?: string;
}

/**
 * The rungs of the escalation ladder an atomic power the engine governs climbs at war (engine/nuclear.ts): open
 * threats, a raised alert, a demonstration (a test or a warning shot at sea), a tactical strike at the front, a strike
 * on cities. A ladder's `step` counts them from 1.
 */
export const LADDER_STEPS = ["threats", "alert", "demonstration", "tactical", "cities"] as const;
export type LadderStep = (typeof LADDER_STEPS)[number];

/** Where an atomic power the engine governs stands on the escalation ladder of a war (engine/nuclear.ts). */
export interface NuclearLadder {
  /** The rung reached, 1–5 (LADDER_STEPS). */
  step: number;
  war: string;
  /** The enemy it faces down: the principal of the other side. */
  against: string;
  /** The day it reached this rung. */
  since: string;
  /** The highest rung it reached in this war. */
  top: number;
  /** Nuclear strikes it made in this war. */
  strikes?: number;
}

/** Every atomic programme and the strikes made (engine/atom.ts). */
export interface AtomState {
  programmes: Record<string, AtomProgramme>;
  strikes?: NuclearStrike[];
  /** The escalation ladders of the atomic powers at war the engine governs, by country (engine/nuclear.ts); missing while none climbs one. */
  ladder?: Record<string, NuclearLadder>;
}

/** Where the player's government directs its research (engine/research.ts). */
export const RESEARCH_DIRECTIONS =["military", "industry", "agriculture", "medicine", "science", "communications", "strategic"] as const;
export type ResearchDirection = (typeof RESEARCH_DIRECTIONS)[number];

/** A research project of the old kind, kept only to read a save from before research directions (migration step 16). */
export interface ResearchProject {
  id: string;
  /** 0–1. */
  progress: number;
  since: string;
  /** Under way, or set aside with its progress kept. */
  on: boolean;
}

/**
 * The player's research: how its money is split between the directions,
 * the year of technology each has reached (ahead of the calendar, or behind
 * it), the bomb programme of a country without the bomb, and the
 * breakthroughs made in this game.
 */
/** A country's knowledge, against the effort it began the game with (engine/technology.ts). */
export interface CountryTech {
  /** The shares of its output its army and its industry got when the game began: what its research is paid out of, and the pace its knowledge is measured against. */
  base: [number, number];
  /** Years each direction is ahead of that pace (behind: negative); a direction missing is at it. */
  ahead?: Partial<Record<ResearchDirection, number>>;
}

/**
 * A breakthrough the player's country made: a listed one by its id; or an invention of its own outside the list, with
 * the name its government gave it and the direction it belongs to. `first`: before anyone else in the world; `from`:
 * taken over from the country that made it, years after.
 */
export interface ResearchDone {
  id: string;
  date: string;
  name?: string;
  field?: ResearchDirection;
  first?: boolean;
  from?: string;
}

export interface Research {
  /** % of the research money by direction; they add up to 100. */
  shares: Record<ResearchDirection, number>;
  /** The split that keeps history's pace: the game's own at its start. */
  base?: Record<ResearchDirection, number>;
  /** The year of technology each direction has reached: the calendar's when research keeps pace with history. */
  tech: Record<ResearchDirection, number>;
  /** 0–1: the bomb programme of a country that has no bomb yet. */
  bomb?: number;
  /**
   * The year at which a direction's effect stands while a breakthrough its knowledge has reached is not made yet
   * (engine/technology.ts): the laboratories know more than the factories can use until the thing itself is found.
   */
  held?: Partial<Record<ResearchDirection, number>>;
  /** Breakthroughs made in this game, with their dates. */
  done: ResearchDone[];
  /** A save from before research directions: the projects it had under way (migration step 16 reads them). */
  active?: ResearchProject[];
}

export const REGIME_KINDS = ["democracy", "limited", "party", "autocracy", "military"] as const;
/** Elections the government can lose; elections it seldom loses; a ruling party that holds the army too; no contested vote; army rule. */
export type RegimeKind = (typeof REGIME_KINDS)[number];

/** A country's politics as the engine moves them, without a model call. */
/** How a government abroad changed: a vote, a coup, a new leader, or a civil war the rebels won (a revolution; a rising or a secession). */
export const GOVERNMENT_CHANGES = ["election", "coup", "leader", "revolution", "rising"] as const;
export type GovernmentChange = (typeof GOVERNMENT_CHANGES)[number];

export interface Domestic {
  regime: RegimeKind;
  /** The government's support, 0–100. */
  support: number;
  /** How firmly the state holds together, 0–100. */
  stability: number;
  /** The next election that can change the government. */
  nextElection?: string;
  /** Years between such elections. */
  term?: number;
  /** The last such election, and whether the government kept power. */
  lastElection?: { date: string; kept: boolean };
  /** The last time the government changed, and how. */
  changed?: { date: string; how: GovernmentChange };
  /** The last attempt on the government by force, whether it succeeded or not. */
  lastCoup?: string;
  /** The last coup that succeeded: coups breed coups for some years after, whatever the government since (engine/abroad.ts). */
  couped?: string;
  /** The date an election was first due before war put it off (engine/abroad.ts electionPause); it is held soon after the peace. */
  deferred?: string;
}

export const PROTEST_STAGES = ["rally", "strike", "riot", "uprising"] as const;

/** People in the streets against the player's government: rallies grow into strikes, riots, an uprising. */
export interface Protest {
  id: string;
  title: string;
  stage: (typeof PROTEST_STAGES)[number];
  /** Thousands of people taking part. */
  size: number;
  /** Provinces where it is strongest. */
  where: string[];
  demands: string;
  /** Who leads it, if anyone. */
  by?: string;
  since: string;
  /** Whose government it stands against; the player's when missing. */
  country?: string;
  /** How many people sympathise, % of the country. */
  support?: number;
  /** Leadership, money, camps, self-defence: 0–100. */
  organisation?: number;
  /** A foreign government that backs it. */
  backer?: string;
  /** Protesters killed so far. */
  killed?: number;
  /** Protesters detained so far, people (engine/repressions.ts). */
  detained?: number;
  /** Change in size over the last turn, thousands. */
  grew?: number;
  /** One the engine raised (engine/mobilisation.ts): the families of the men under arms; its title is the interface's, in each language. */
  kind?: "mobilisation";
}

export const OFFICIAL_POSTS = ["head", "government", "chief", "military", "finance", "industry", "foreign", "interior", "intelligence", "science", "bank", "space", "m1", "m2", "m3", "m4", "m5", "m6", "m7", "m8", "m9", "m10", "m11"] as const;
export type OfficialPost = (typeof OFFICIAL_POSTS)[number];

/** A person in the player's government (engine/government.ts). */
export interface Official {
  post: OfficialPost;
  /** What the post is called in that country and time, in the interface language. */
  title: string;
  name: string;
  /** Two to four traits: "cautious", "ambitious", "loyal to the president". */
  traits: string[];
  /** How the person talks. */
  manner: string;
  /** 1–5. */
  competence: number;
  /** 1–5, to the leader. */
  loyalty: number;
  faction?: string;
  bio?: string;
  since: string;
  /** What a cabinet minister wants (engine/interests.ts). */
  interests?: MinisterInterests;
  /** How the minister took the last turn, from their report (engine/reports.ts). */
  mood?: MinisterMood;
  /** Their sex and portrait (engine/people.ts); missing in saves from before portraits. */
  gender?: Gender;
  portrait?: string;
  /** Progress towards the next step of loyalty, up or down (engine/intrigue.ts); none in saves from before it. */
  favour?: number;
  /** The turn the government last courted them with a favour or a post: once a turn. */
  courted?: number;
  /** They were given a seat at the top table once, to win them over: it is not given twice. */
  raised?: boolean;
}

export interface MinisterInterests {
  /** Two causes of the portfolio, by id (AGENDAS). */
  agenda: string[];
  /** 1–5. */
  ambition: number;
  /** The party the person owes the post to. */
  party?: string;
}

export const MINISTER_STANCES = ["loyal", "uneasy", "opposed", "resigning"] as const;
export type MinisterStance = (typeof MINISTER_STANCES)[number];

export interface MinisterMood {
  stance: MinisterStance;
  /** What the minister resents or demands, in English, for the next turn's game master. */
  grievance?: string;
  /** The turn the report was about. */
  turn: number;
}

/** A deputy in one of the player's ministries (engine/deputies.ts): the same kind of person as a minister, serving under one. */
export interface Deputy extends Official {
  /** Stable within a game: "<post>-<n>". */
  id: string;
  /** The ministry's post whose chief the deputy serves; `post` is the same. */
  deputyOf: OfficialPost;
  /** 1–5, to their own minister (`loyalty` is to the leader). */
  chiefLoyalty: number;
  /** The turn the government last sounded them out: once a turn. */
  approached?: number;
}

/** A note written with a biography (engine/bios.ts): the id its marks use, a plain title and a sentence or two that may mark the next ones. */
export interface BioNote {
  id: string;
  title: string;
  text: string;
}

/** A person's own way of speaking (engine/speech.ts), in the language it was written for. */
export interface SpeechProfile {
  /** How formal or plain, how they address people, their temper. */
  register: string;
  /** A few turns of phrase of theirs. */
  phrases: string[];
  /** How they argue and lead a talk. */
  argues: string;
  /** What they never say or do in talk. */
  avoids: string;
  /** Habits of speech; empty when none. */
  tics: string;
}

export const INTRIGUE_GOALS = ["oust", "replace", "evidence", "sabotage"] as const;
export type IntrigueGoal = (typeof INTRIGUE_GOALS)[number];
export const INTRIGUE_PRICES = ["post", "money", "protection"] as const;
export type IntriguePrice = (typeof INTRIGUE_PRICES)[number];
export const INTRIGUE_STAGES = ["active", "done", "exposed", "dropped"] as const;
export const INTRIGUE_EVENTS = ["begun", "progress", "done", "exposed", "reported", "moot", "dropped"] as const;
export type IntrigueEvent = (typeof INTRIGUE_EVENTS)[number];

/** The government's own plot inside a ministry: a deputy working against their chief (engine/deputies.ts). */
export interface Intrigue {
  id: string;
  /** The deputy in on it, by id. */
  deputy: string;
  /** The deputy's name, kept for the record when they are gone. */
  deputyName: string;
  /** The ministry whose chief it is aimed at. */
  post: OfficialPost;
  /** The chief's name when it began: it ends when they leave the post. */
  target: string;
  goal: IntrigueGoal;
  /** For sabotage: the ministry's directive the deputy undermines. */
  directive?: string;
  /** 0–100: at 100 it comes off. */
  strength: number;
  /** % a month that it leaks. */
  risk: number;
  stage: (typeof INTRIGUE_STAGES)[number];
  /** What the deputy asked in return and the government promised. */
  price?: IntriguePrice;
  since: string;
  /** What happened to it last, and when. */
  last: { turn: number; event: IntrigueEvent };
}

/** Trade sanctions one government imposes on another (engine/trade.ts). */
export interface Sanction {
  by: string;
  against: string;
  /**
   * `partial` halves the trade between them, `full` is an embargo; `sectoral` bars finance, arms, dual-use goods and oil
   * technology and cuts no trade at large – the measures of 2014 on Russia (Council Decision 2014/512/CFSP Art. 1–4),
   * laid at the start from scenarios/sanctions.ts. A sectoral sanction still marks the quarrel (relations.ts sanctioning).
   */
  scope: "partial" | "full" | "sectoral";
  since: string;
  /** Imposed together with allies (engine/joint.ts): the joint action's id; such sanctions leave fewer ways round them. */
  joint?: string;
  /**
   * The cause it answers, carried to the allies who join it (engine/joint.ts): an aggression (on its own or at the world
   * body's call) or a war on a friend – the war and its victim; crimes – the date of the latest (engine/repressions.ts);
   * an incident between the two – its date (engine/incidents.ts).
   * The senders' will to keep it follows the cause (engine/relations.ts sanctionCause); a new regime in the target lifts
   * it at once (engine/aggression.ts lapseSanctions).
   */
  /**
   * `regime`: the date of the regime it answers, for a measure aimed at the government itself – its course, its weapons, its
   * hand in terror – rather than at one act: it stands while that regime does and lifts with its fall (aggression.ts
   * lapseSanctions): the American embargo on Cuba, whose end the Helms-Burton Act of 1996 (sec. 204–205) ties to a
   * transition government.
   */
  answers?: { war?: string; victim?: string; atrocity?: string; incident?: string; regime?: string };
}

/**
 * Joint actions with allies (engine/joint.ts): an offensive of two allies' formations on neighbouring sectors at once,
 * an air and naval operation for an ally's war, manoeuvres to warn a rival, research, space and atomic programmes
 * pooled, an economic project built together, a joint note, sanctions together and one line at the world body.
 */
export const JOINT_KINDS = ["offensive", "operation", "exercise", "research", "space", "atom", "project", "note", "sanctions", "line"] as const;
export type JointKind = (typeof JOINT_KINDS)[number];
/** What two governments build together: a pipeline, a canal, a power plant or works, an airliner, a railway, a tunnel. */
export const PROJECT_KINDS = ["pipeline", "canal", "plant", "aircraft", "railway", "tunnel"] as const;
export type ProjectKind = (typeof PROJECT_KINDS)[number];
/** Proposed and waiting for the player's answer; under way; carried out; turned down; broken off or lapsed. */
export const JOINT_STATUSES = ["proposed", "active", "done", "refused", "ended"] as const;
export type JointStatus = (typeof JOINT_STATUSES)[number];
/** Why a government answers a joint action the way it does, or why one ended (engine/joint.ts). */
export const JOINT_REASONS = [
  "ties",
  "distrust",
  "tension",
  "interest",
  "noInterest",
  "hawk",
  "dove",
  "cost",
  "trade",
  "secrecy",
  "giving",
  "inward",
  "reputation",
  "weary",
  "noFront",
  "notAtWar",
  "war",
  "friend",
  "proliferation",
  "fair",
  "member",
  "target",
  "withdrawn",
  "term",
  "lapsed",
  "relations",
] as const;
export type JointReason = (typeof JOINT_REASONS)[number];

export interface JointAction {
  /** "j<turn>-<n>", or history's id ("manhattan"). */
  id: string;
  kind: JointKind;
  /** The government that proposed it. */
  by: string;
  /** Every government in it, the proposer first; for a project or programme the first leads. */
  members: string[];
  /** Those asked who said no (a proposal to a bloc's members). */
  declined?: string[];
  /** The enemy of an offensive or operation, the rival an exercise warns, the government a note, sanctions or a line are aimed at. */
  target?: string;
  /** The war an offensive or operation is fought in. */
  war?: string;
  /** Where an offensive meets: the enemy's province next to both lines. */
  at?: string;
  direction?: ResearchDirection;
  project?: ProjectKind;
  scope?: Exclude<Sanction["scope"], "sectoral">;
  vote?: DelegationVote;
  /** An atomic programme's terms: the bomb's design shared with every member, or the lead's alone. */
  share?: "equal" | "lead";
  /** History's name for it (the Manhattan Project, Concorde). */
  name?: Localized;
  status: JointStatus;
  /** When it was proposed (and, for an action of the dice abroad, begun). */
  since: string;
  /** When it begins: an offensive a turn later; missing when at once. */
  from?: string;
  /** When its term runs out; a project has none: it runs until built. */
  until?: string;
  /** The turn it was proposed or answered. */
  turn: number;
  /** A project's or a programme's way done, 0–1. */
  progress?: number;
  /** What each member pays a year for a project, as a share of its economy. */
  cost?: number;
  /** $bn paid so far, all members together. */
  paid?: number;
  /** Why it was answered or ended so. */
  reason?: JointReason;
  /** When it was carried out, refused or ended. */
  ended?: string;
  /** What came of it: ground gained in an offensive (km), the note's answer, a project's yield ($bn a year to each member). */
  result?: { km?: number; yielded?: boolean; gdp?: number };
  /** History's own, in the historical mode: its entry in scenarios/joint.ts. */
  history?: string;
}

/** A budget the player set between turns, for the next turn's game master. */
export interface BudgetDecision {
  date: string;
  before: Budget;
  after: Budget;
}

/** An appointment by the player, waiting for the next turn's game master. */
export interface Appointment {
  date: string;
  post: OfficialPost;
  title: string;
  from?: string;
  to: string;
  note?: string;
  /** The post renamed, its holder kept: the title it had before (engine/government.ts, `retitle`). */
  renamed?: string;
}

/** The player's government overthrown: the game is lost, unless the player carries on as the new one. */
export interface Defeat {
  date: string;
  turn: number;
  /** "election": the government's party lost a vote and with it the government; "resigned" and "died": the leader the player played (engine/fate.ts). */
  /** "dissolved": the state itself is no more – a union come apart – and the game goes on in its successor (engine/union.ts). */
  how: "coup" | "revolution" | "uprising" | "deposed" | "election" | "resigned" | "died" | "dissolved";
  by: string;
  note: string;
  /** The leader who fell, the person the player may stay with (into opposition). */
  fallen?: Person & { title?: string };
  /** The party that governed until the fall. */
  party?: string;
  /** The regime as the game master described it at the fall: a coup or a revolution pins the regime (engine/role.ts regimeNow) until the game master names another. */
  regime?: string;
  /** The player chose to play on: as the new government, or as the fallen leader in opposition. */
  continued?: boolean;
}

/** Who the player is: the country's leader, the leader of the opposition, a minister of one of the eight ministries, or a general (engine/figures.ts). */
export const ROLE_KINDS = ["leader", "opposition", "minister", "general"] as const;

/** How an opposition comes to power. */
export const RISE_HOWS = ["election", "revolution", "coup", "appointed"] as const;
export type RiseHow = (typeof RISE_HOWS)[number];

/** What the state's dice do to an opposition in a turn: the next rung of the ladder. */
export type Repression = "harassed" | "banned" | "arrested" | "exiled";
export type RoleKind = (typeof ROLE_KINDS)[number];

/** A legal party; a movement underground at home; or one abroad, in exile. */
export const MOVEMENT_KINDS = ["party", "underground", "exile"] as const;
export type MovementKind = (typeof MOVEMENT_KINDS)[number];

/** Free to act; watched and hounded; banned; its leader under arrest. */
export const MOVEMENT_STATUSES = ["free", "harassed", "banned", "arrested"] as const;
export type MovementStatus = (typeof MOVEMENT_STATUSES)[number];

/** The scores of a movement the engine keeps, 0–100 unless said otherwise. */
export const MOVEMENT_SCORES = ["money", "press", "insiders", "army", "street"] as const;
export type MovementScore = (typeof MOVEMENT_SCORES)[number];

/** The player's opposition party or movement (engine/role.ts). */
export interface Movement {
  /** Its name, once the player or the game master has given one. */
  name?: string;
  kind: MovementKind;
  /** In exile: the government that shelters it (engine/exile.ts). */
  host?: string;
  status: MovementStatus;
  /** Popular support, % of the country. */
  support: number;
  /** Members and activists, thousands. */
  members: number;
  /** Money; reach in the press; friends inside the government; friends in the army; the crowds it can bring out. */
  money: number;
  press: number;
  insiders: number;
  army: number;
  street: number;
  /** Other parties in the movement's coalition, by id (engine/role.ts castCoalitions). */
  allies?: string[];
  /** Parties the movement offered a coalition to, by id, with the chance each takes it up as it stood when offered: answered by the engine's dice as the next turn is played. */
  offers?: { party: string; chance: number }[];
}

/** The parts of the state a role may govern or only read (engine/remit.ts): the panels besides the role's own. */
export const ROLE_AREAS = ["politics", "foreign", "economy", "army", "science"] as const;
export type RoleArea = (typeof ROLE_AREAS)[number];

/** A minister's or a general's proposal to the leader on something beyond their post (engine/remit.ts). */
export interface RoleProposal {
  id: string;
  /** In the player's words. */
  text: string;
  /** The part of the state it is about. */
  area: RoleArea;
  date: string;
}

/** A minister's or a general's standing (engine/figures.ts), each 0–100. */
export interface Standing {
  /** How far the leader listens to them. */
  influence: number;
  /** The post's means: the ministry's budget and staff, or the strength and supply of the troops under command. */
  means: number;
  /** How loyal the ministry's people or the troops are to them in person. */
  loyalty: number;
}

/** A general commands all the country's forces, or one front. */
export const COMMAND_SCOPES = ["forces", "front"] as const;
export type CommandScope = (typeof COMMAND_SCOPES)[number];

/** What a general commands (engine/figures.ts). */
export interface Command {
  scope: CommandScope;
  /** The front or the theatre, in the player's words or the game master's. */
  name?: string;
}

/** How the player's person can fall from a post or a movement (engine/fate.ts). */
export const FALL_HOWS = ["resigned", "dismissed", "died", "arrested"] as const;
export type FallHow = (typeof FALL_HOWS)[number];
export const DEATH_CAUSES = ["age", "illness", "assassination"] as const;
export type DeathCause = (typeof DEATH_CAUSES)[number];

/** The fall of the player's person from a role that does not govern, waiting for the player's choice (engine/fate.ts). */
export interface Fall {
  how: FallHow;
  /** The role they fell from. */
  from: RoleKind;
  date: string;
  turn: number;
  cause?: DeathCause;
  /** Who takes over the post or the movement, when the game master named them. */
  successor?: string;
}

/** The player's place in the game (engine/role.ts). */
export interface PlayerRole {
  kind: RoleKind;
  /** Who the player is. For a leader, missing means whoever leads the country now. */
  person?: Person & { title?: string };
  /** The opposition's movement. */
  movement?: Movement;
  /** The player's own words on who they are, which party or movement they lead and whose side they take; the game master names them from it. */
  about?: string;
  /** A minister's ministry, by the post its minister holds (engine/figures.ts). */
  post?: OfficialPost;
  /** What a general commands. */
  command?: Command;
  /** A minister's or a general's standing. */
  standing?: Standing;
  /** A minister's or a general's proposals to the leader, answered by the engine's dice as the next turn is played (engine/remit.ts). */
  proposals?: RoleProposal[];
  /** The player resigns as the next turn is played (engine/fate.ts). */
  resigning?: boolean;
  /** The person fell from this role; the player chooses what next (engine/fate.ts). */
  fall?: Fall;
  /** Since when the player has held this role. */
  since: string;
  /** Chosen at the start; left with after the fall of their government; won by taking power; or taken over from someone who fell. */
  how?: "start" | "fell" | "rose" | "succeeded";
}

/**
 * A province in play: only who owns and who holds it. Its name, terrain and
 * neighbours are static map data (MapRegion), not saved with the game.
 */
/** What became of a state's recognition in a turn (engine/recognition.ts). */
export const RECOGNITION_EVENTS = ["recognised", "withdrew"] as const;
export type RecognitionEventKind = (typeof RECOGNITION_EVENTS)[number];

/** A state that rules land its claimant has not let go, and the UN's members that recognise it (engine/recognition.ts). */
export interface Recognition {
  tag: string;
  /** The state that claims its land. */
  of: string;
  /** The state that keeps it. */
  patron?: string;
  /** Those that recognise it, the game's countries or not (Nauru on the 2022 date). */
  by: string[];
  /** The latest changes, the newest last. */
  events?: { date: string; who: string; what: RecognitionEventKind }[];
  /** Since when its patron has stopped paying its share of its budget (engine/recognition.ts payPatrons). */
  unpaid?: string;
  /** Since when its patron, the player, has ordered its share stopped (engine/recognition.ts applyRecognitionWords). */
  withheld?: string;
}

export interface RegionState {
  /** Sovereign. */
  owner: string;
  /** Who holds it on the ground; differs from owner under occupation. */
  controller: string;
  /** Another side whose troops hold part of it: the front runs through the province. */
  contested?: string;
  /** How much of the province that side holds, % (missing in older saves: about a third). */
  held?: number;
  /** The towns of the province the contesting side holds (English names of the map's towns). */
  taken?: string[];
  /** People now, thousands, once the game has moved them from the map's start figure. */
  pop?: number;
  /** Taken in a war and left behind by the front: it counts as its holder's until a peace (engine/occupation.ts). */
  behind?: boolean;
  /** Its people resist the holder, whose people they are not (engine/warMeans.ts); missing where they do not, and in saves from before step 26. */
  resistance?: Resistance;
  /** Months the front's line here has stood: trenches, wire and mines grow with them (engine/formations.ts); missing off the front. */
  dug?: number;
  /** The fortified line its builder had here is gone: the builder lost the province (engine/scenarios/forts.ts); missing where none was lost. */
  breached?: boolean;
}

/** A province's people against a holder they do not take as theirs: partisans, insurgents, and in time acceptance. */
export interface Resistance {
  /** The country whose people they are: the owner the province was taken from. */
  of: string;
  /** Organised resistance, 0–100: it ties down troops, kills soldiers and cuts supply. */
  level: number;
  /** The peace that left the province with its holder: acceptance builds from here. */
  peace?: string;
}

/** What the map draws of a province: kept per turn so the past can be drawn again (engine/history.ts). */
export type RegionBorder = Pick<RegionState, "owner" | "controller" | "contested" | "held">;

/** What a war has cost one of its sides since it began (engine/warLosses.ts). */
export interface WarLosses {
  /** Soldiers killed, thousands. */
  killed: number;
  /** Soldiers wounded, thousands. */
  wounded: number;
  /** Soldiers taken prisoner, thousands: an army in rout loses more men this way than killed. */
  captured?: number;
  /** Weapons lost in this war, by kind (rifles in thousands, the rest in pieces). */
  arms?: Partial<Record<WeaponKind, number>>;
  /** The last turn's part of the record, for the army tab: the turn (as its chronicle entry counts it) and what it cost. The call-up reads it for a rout (engine/mobilisation.ts refillCut); nothing else reads it back into the world. */
  last?: WarLossesPart;
}

/** One turn's losses in a war (WarLosses.last). */
export interface WarLossesPart {
  turn: number;
  /** The turn's length, weeks (engine/turnTime.ts WEEK_YEARS): what engine/mobilisation.ts refillCut reads a rout's pace by. */
  weeks?: number;
  killed: number;
  wounded: number;
  captured?: number;
  arms?: Partial<Record<WeaponKind, number>>;
}

/**
 * How a government treats the prisoners of war it holds (engine/captivity.ts): by the Geneva rules with the Red Cross
 * let in; in labour camps on short rations, the families told nothing; or starved and shot, a crime the world learns of.
 */
export const TREATMENTS = ["decent", "harsh", "brutal"] as const;
export type Treatment = (typeof TREATMENTS)[number];

/** Prisoners of war one country holds of another's (engine/captivity.ts), thousands. */
export interface Captives {
  /** The captor. */
  by: string;
  /** Whose soldiers they are. */
  of: string;
  /** The war they were taken in; it may have ended. */
  war: string;
  /** Alive in captivity now. */
  men: number;
  /** Dead in captivity since they were taken. */
  died: number;
  /** Sent home: exchanged during the war, released after it. */
  home?: number;
  /** The date the first were taken. */
  since: string;
  /** The date a peace freed them: they go home from then, at the captor's pace. */
  freed?: string;
}

/** How a war ended for a country, as the generation that fought it remembers (engine/generations.ts). */
export const WAR_OUTCOMES = ["won", "lost", "drawn"] as const;
export type WarOutcome = (typeof WAR_OUTCOMES)[number];

/** A generation a war has shaped (engine/generations.ts): the war, how it ended, what it cost, and how deep the mark is. */
export interface Generation {
  war: Text;
  from: string;
  to: string;
  outcome: WarOutcome;
  /** The war's dead, soldiers and civilians, per cent of the people. */
  dead: number;
  /** How deep the mark is, 0–1: it fades as the generation ages. */
  weight: number;
  /** Land lost and not regained: the generation wants it back from `foes`. */
  ceded?: boolean;
  /** The side it fought. */
  foes?: string[];
}

/** Why people leave a country (engine/exodus.ts): its unrest, a slump, or a call-up they evade. */
export const EMIGRATION_CAUSES = ["unrest", "slump", "draft"] as const;
export type EmigrationCause = (typeof EMIGRATION_CAUSES)[number];

/** How a government honours the war's dead (engine/captivity.ts). */
export const HONOUR_KINDS = ["funeral", "mourning", "memorial", "medals"] as const;
export type HonourKind = (typeof HONOUR_KINDS)[number];

/** The player's government's last honours to the fallen (engine/captivity.ts). */
export interface Honours {
  date: string;
  kind: HonourKind;
  /** The dead of the player's wars, thousands, when they were honoured: only those since count the next time. */
  dead: number;
  /** How far the honours eased the floors the war puts under unrest on the day, 0–1; it fades over months. */
  rally: number;
}

/** What a war does to the people beside the soldiers' toll, as the engine counts it (engine/civilians.ts). */
/** A nuclear strike's dead are booked under "nuclear" (engine/civilians.ts bookStrike), never cast by the toll itself. */
export const CIVIL_CAUSES = ["bombing", "siege", "occupation", "famine", "fighting", "nuclear"] as const;
export type CivilCause = (typeof CIVIL_CAUSES)[number];

/** What a war has cost one country's people since it began (engine/civilians.ts), thousands; a mass crime's toll is its own (engine/repressions.ts). */
export interface CivilLosses {
  /** Civilians killed, or dead of the war's hunger and cold. */
  dead: number;
  /** Driven from their homes by the fighting. */
  fled: number;
  /** The dead by cause. */
  by?: Partial<Record<CivilCause, number>>;
  /** The last turn's part, for the army tab: the turn (as its chronicle entry counts it), its dead and those who fled. */
  last?: { turn: number; dead: number; fled: number };
}

/** A member's armistice in a war its partners fight on (War.armistices). */
export interface Armistice {
  /** The member that made it. */
  tag: string;
  /** The enemies it stopped fighting by leaving the war. */
  with: string[];
  date: string;
  /** The provinces held across it when it was made, ids. */
  land: string[];
}

export interface War {
  id: string;
  name: Text;
  attackers: string[];
  defenders: string[];
  since: string;
  /**
   * The day each member that was not in it from its start entered it, by its plan's day (engine/intentions.ts carryOut) or,
   * for the game master's joins, the turn's start: the chronicle keeps an entry only by its turn, and not before the turn
   * ends, while the turn's fronts already read the day (engine/warMeans.ts entryDates). The United States entered the
   * Korean War on 27 June 1950, two days after it began.
   */
  entered?: Record<string, string>;
  /**
   * A ceasefire in force until a date; when the date comes with nobody having broken it, it is carried a year on
   * (engine/foreign.ts). `since`: the day the guns fell silent, or the game's first sight of it (a date's truce, a save
   * from before) – unbroken for FROZEN_YEARS, the war freezes on the line held (engine/foreign.ts freezeWar). `unasked`: the
   * player governs a side of it and never agreed to it – an ally's ceasefire (engine/intentions.ts coalitionTruce), or one
   * after the bomb (engine/nuclear.ts). It holds the guns, and does not end the player's war by its age: the enemy asks for
   * the player's own word on it (engine/warEnd.ts settleWars).
   */
  truce?: { until: string; terms?: Text; since?: string; unasked?: true };
  /**
   * The computer governments whose advance into a nuclear-armed enemy's own land deterrence held back at the last turn
   * (engine/nuclear.ts deterredSides): each takes that enemy's peace as good as certainly (engine/intentions.ts).
   */
  deterred?: string[];
  /**
   * The date since which no province has changed hands between its sides, a truce counting as no fighting (engine/nuclear.ts
   * frozenLine); set by the engine from the war's first turn.
   */
  quiet?: string;
  /**
   * Each member's will to fight (engine/warMeans.ts willToFight) at the first turn it fought the war, the base its aims
   * fade from as its will falls (engine/intentions.ts aimsHeld); missing in a save from before it was kept.
   */
  will?: Record<string, number>;
  /** What the war has cost each country that fights it; missing in a save from before the record was kept. */
  losses?: Record<string, WarLosses>;
  /** What it has cost each country's people, beside the soldiers (engine/civilians.ts); missing before the first civilian toll. */
  civilians?: Record<string, CivilLosses>;
  /** Its members who left it while their allies fought on, in the last year: each with its soldiers' share of its side then (engine/warEnd.ts leaveWar). */
  left?: { tag: string; side: "attackers" | "defenders"; share: number; date: string }[];
  /**
   * Its members' armistices (Plan.separate; PM, 12 and 20 December 2026): each member that left it by a separate peace, the
   * enemies it stopped fighting by leaving, the date, and the provinces held across it then – of its land by them, or of
   * theirs by it (engine/intentions.ts separatePeace). Those are held lawfully while this war goes on and are settled by its
   * end: the winners take what they have a title to (engine/armisticeClaims.ts), the rest goes back (engine/foreign.ts
   * endWar, freezeWar); a new war between the two ends the record (endArmisticesAtWar). Missing
   * before the first, and in a save from before it was kept – whose armistice land stays held as it was.
   */
  armistices?: Armistice[];
  /** Requests for terms made to the player's government, waiting for its answer (engine/warEnd.ts). */
  offers?: PeaceOffer[];
  /** The formations each side fights it with, as the last turn left them (engine/formations.ts); missing before the first turn fought with them. */
  units?: ArmyUnit[];
  /** What each side fights for, from the scenario (WarSeed.goal); missing, each side fights for all the enemy's land. */
  goal?: WarGoal;
  /** Its pockets as the last turn left them (engine/pockets.ts clockPockets); missing where no side's land is cut off. */
  pockets?: WarPocket[];
  /**
   * The sides that held all their goal named when the war began (warGoal.ts goalHeld): holding it is the war's cause, not
   * its result, so they offer no peace on the line for it until they have lost some of it and taken it back
   * (engine/intentions.ts). Japan held occupied China on 1 September 1939 and fought on; China refused Konoe's terms.
   */
  heldAtStart?: ("attackers" | "defenders")[];
}

/** A side's land cut off from its main body in a war (engine/pockets.ts). */
export interface WarPocket {
  side: "attackers" | "defenders";
  /** Its provinces. */
  at: string[];
  /** The day it closed, or the first day it was seen. */
  since: string;
  /** Days of stores it has left: the army's own and the towns' food inside. */
  stores: number;
  /** The share of its need met, 0–1: what its side's transports fly in, or the food its land gives, whichever is more. */
  fed: number;
  /** The share of its need its side's transports fly in, 0–1: all it gets of fuel and ammunition once its stores are gone. */
  air?: number;
  /** Days of stores it closed with (engine/pockets.ts pocketStrength). */
  full?: number;
}

/**
 * How a country splits into civil war (engine/civilWar.ts): a coup that half succeeded, a revolution the army did not
 * all follow, a part of the country that broke away, a rising of a movement.
 */
export const CIVIL_HOWS = ["coup", "revolution", "secession", "rising"] as const;
export type CivilHow = (typeof CIVIL_HOWS)[number];
/** How a civil war ends: the rebels take the country; the government crushes them; the rebels keep their land as a state; the two agree and the country is one again, power shared. */
export const CIVIL_ENDS = ["victory", "crushed", "partition", "settlement", "frozen"] as const;
export type CivilEnd = (typeof CIVIL_ENDS)[number];
/** The two sides of a civil war. */
export type CivilSide = "government" | "rebels";

/** A civil war (engine/civilWar.ts): a war between a country's government and the rebels' own government, which holds their side's regions. */
export interface CivilWar {
  /** The war it is. */
  war: string;
  /** The country that split: its government's tag. */
  of: string;
  /** The rebels' government. */
  rebels: string;
  how: CivilHow;
  since: string;
  /** How far the country and the world take each side as the rightful government, 0–100. */
  legitimacy: Record<CivilSide, number>;
  /** Governments that recognise the rebels. */
  recognised: string[];
  /** The world body's seat passed to the rebels. */
  seat?: boolean;
  /** Volunteers from abroad, thousands, by the country that sent them and the side they fight on. */
  volunteers?: { from: string; side: CivilSide; men: number }[];
  /** Soldiers, thousands, and provinces that went over since it began. */
  defected?: { rebels: number; government: number; regions: number };
  /** The side the player is on, when the player is in it. */
  player?: CivilSide;
  /** The parties the split outlawed when the player's movement rose (the old government's), with the status each had: party life leaves them be while the war lasts, and a crushed rising restores them alone. */
  outlawed?: { id: string; status: "ruling" | "coalition" }[];
  /** The rebels' share of the country's people, %, when the line last moved much, and since when it has stood. */
  hold?: number;
  still?: string;
  end?: { date: string; turn: number; how: CivilEnd };
  /** Under way on the date the game began (WarSeed.civil). */
  seeded?: boolean;
  /** The share of the people below which a side has lost, for a war begun with a rump smaller than the usual threshold. */
  floor?: number;
  /**
   * A national movement's insurgency (engine/movements.ts): the fighters it rose with, thousands, and its nation's share of
   * the state's people. It is beaten when a fifth of its fighters are left, whatever ground it still disputes, and the
   * state's army clears that ground at a counterinsurgency's pace (engine/fronts.ts), not a front's.
   */
  fighters?: number;
  nation?: number;
  /**
   * The national movement whose insurgency it is, by its state's tag (engine/movements.ts). Its rebels fight under that
   * tag unless a statelet of its earlier war holds it – Tamil Eelam's, frozen on its line – when they take another
   * (`${of}-rebels`): the movement is tied to its war and rises no second time beside it.
   */
  movement?: string;
}

/** Relations that are not normal between two governments (engine/envoys.ts); a war's closed embassies are the war's own. */
export const ENVOY_STATUSES = ["recalled", "broken"] as const;
export type EnvoyStatus = (typeof ENVOY_STATUSES)[number];
/** The line the player's delegation takes on a resolution about an aggressor. */
export const DELEGATION_VOTES = ["condemn", "oppose", "abstain"] as const;
export type DelegationVote = (typeof DELEGATION_VOTES)[number];

export interface Envoy {
  status: EnvoyStatus;
  since: string;
  /** When the ambassadors come back by themselves: a year after a war ends. */
  until?: string;
  /** Who recalled or broke off. */
  by?: string;
}

export interface Alliance {
  id: string;
  name: Text;
  members: string[];
  since: string;
  /** A military alliance (the default), a pact, or an organisation. */
  kind?: BlocKind;
  /** The date its term ends, if it has one. */
  until?: string;
  terms?: Text;
  /** The country that called it into being. */
  founder?: string;
  /** Where an attack on a member binds the others (AllianceSeed.area). */
  area?: TreatyArea;
  /** Whether it takes new members (AllianceSeed.open). */
  open?: boolean;
  /** False for a treaty that binds no one (AllianceSeed.binds). */
  binds?: false;
  /** A bloc a plan founded: the country it was founded against; it ends when that threat is gone (engine/intentions.ts). */
  against?: string;
  /** The powers whose attack alone binds its members (AllianceSeed.aimedAt). */
  aimedAt?: string[];
  /** A pledge of defence led by one power (AllianceSeed.defensive). */
  defensive?: boolean;
  /** The member whose army stands on the others' land (AllianceSeed.garrison). */
  garrison?: string;
  /** The provinces it divides between two members by agreement (AllianceSeed.splits). */
  splits?: string[];
  /** For a pact: the years it keeps its signatories from planning war on each other – the game master's, clamped by the era (engine/relations.ts pactBan); a pact without one reads the era's usual. */
  ban?: number;
  /** A trade agreement renewed at its term: the day its current term began (engine/treatyTerms.ts renewTrade). */
  renewed?: string;
  /** Founders history named that stayed out at its founding in play, at war with another founder: each joins once at peace with every member (engine/foreign.ts historyTreaties). */
  waiting?: string[];
  /**
   * A demilitarisation treaty: the beaten country, and the soldiers (thousands) and heavy weapons of each kind it may
   * keep while the treaty stands (engine/treatyTerms.ts; held by engine/economy.ts limitsOn).
   */
  limits?: { of: string; troops?: number; arms?: Partial<Record<WeaponKind, number>> };
}

/** A party's place on three axes, each from -10 to 10. */
export interface PartyStance {
  /** Left (-10) to right (10) on the economy. */
  economy: number;
  /** Authoritarian (-10) to liberal (10). */
  freedom: number;
  /** Open (-10) to nationalist (10). */
  nation: number;
}

export interface Party {
  id: string;
  name: string;
  leader?: string;
  ideology: string;
  /** Share of the electorate, %; all parties add up to 100. */
  support: number;
  status: "ruling" | "coalition" | "opposition" | "underground" | "banned";
  stance: PartyStance;
  /** Seats in parliament. */
  seats?: number;
  /** Its colour, as the press draws it. */
  color?: string;
  /** The abbreviation the press uses: "SN", "CDU". */
  short?: string;
  /** Where its ideas stood a turn ago: the drift the panel draws. */
  was?: PartyStance;
  /** Support change in the last turn, points. */
  trend?: number;
  /** How strong its organisation is while it is banned or underground, 0–100: cells, fighters, couriers (engine/partyLife.ts). */
  strength?: number;
  /** A foreign government that funds or arms it, by tag. */
  backer?: string;
  /** How it came about in play, when the engine made it (engine/partyLife.ts): the parties of the start have none. */
  origin?: PartyOrigin;
  /** Made by the engine and not yet named by the game master: its name is a placeholder. */
  unnamed?: boolean;
}

/** The camps of opinion a party may speak for, each a point on the three axes (engine/partyLife.ts). */
export const OPINION_CAMPS = ["communist", "socialist", "agrarian", "liberal", "conservative", "nationalist", "religious", "green"] as const;
export type OpinionCamp = (typeof OPINION_CAMPS)[number];

/** What makes people unhappy enough for a new party to rise (engine/partyLife.ts). */
export const DISCONTENTS = ["unrest", "slump", "war", "scandal", "generation"] as const;
export type Discontent = (typeof DISCONTENTS)[number];

/** How a party the engine made came about: it rose from a camp no party spoke for, or split from another. */
export interface PartyOrigin {
  how: "rose" | "split";
  date: string;
  camp: OpinionCamp;
  /** The party it split from, by name. */
  from?: string;
  /** What it rose from, the strongest first. */
  why?: Discontent[];
}

/** How a party ended: broken by the state, withered away, merged into another, or dissolved as the game master wrote it. */
export const PARTY_ENDS = ["crushed", "faded", "merged", "dissolved"] as const;
export type PartyEnd = (typeof PARTY_ENDS)[number];

/** A party that is no more, for the parties panel's short list and the game master. */
export interface GoneParty {
  id: string;
  name: string;
  short?: string;
  color?: string;
  /** Where it stood when it ended. */
  status: Party["status"];
  how: PartyEnd;
  /** The party it merged into, by name. */
  into?: string;
  date: string;
  turn: number;
  /** Made by the engine and ended before the game master named it: it reads by its origin. */
  unnamed?: boolean;
  origin?: PartyOrigin;
}

/** A threat to the government from inside: a coup, a conspiracy, a strike wave. */
export interface Plot {
  id: string;
  title: string;
  by: string;
  kind: "coup" | "conspiracy" | "protest" | "strike" | "insurgency" | "sabotage";
  /** 0–100. */
  strength: number;
  /** Whether the government knows of it; the panel shows only those it does. */
  known: boolean;
  since: string;
  /** A plot inside the cabinet, kept by the engine (engine/intrigue.ts): the turn cannot change it. */
  cabinet?: CabinetPlot;
}

/** Who is behind a plot inside the cabinet, against whom, and what the intelligence service suspects. */
export interface CabinetPlot {
  /** The faction behind it (engine/intrigue.ts factionsOf). */
  faction: string;
  /** Those in it, by name. */
  members: string[];
  /** A minister's post, or the leader. */
  target: OfficialPost | "leader";
  /** Whom it was aimed at when it began: it ends when they go. */
  targetName: string;
  /** What the intelligence service suspects while the plot is not known for certain: a faction, or "" for nobody in particular. */
  rumour?: { faction: string; turn: number };
}

/** What the government can do to its own people between turns (engine/intrigue.ts). */
export const CABINET_MOVES = ["favour", "post", "reshuffle", "dismiss", "investigate", "purge"] as const;
export type CabinetMoveKind = (typeof CABINET_MOVES)[number];
/** What the dice made of a move. */
export const CABINET_RESULTS = ["took", "pocketed", "pleased", "humiliated", "resigned", "quiet", "angry", "found", "nothing", "caught", "escaped"] as const;
export type CabinetResult = (typeof CABINET_RESULTS)[number];

export interface CabinetMove {
  kind: CabinetMoveKind;
  /** The person, by name; for an investigation or a purge, the faction's id. */
  who: string;
  /** The minister the person swapped posts with, in a reshuffle. */
  with?: string;
  result: CabinetResult;
  /** Those a purge caught, by name. */
  names?: string[];
  /** The ministers the move put out of the government, with the posts they held, for the turn's record. */
  removed?: { post: OfficialPost; title: string; name: string }[];
  /** The faction found out it was being watched. */
  noticed?: boolean;
  turn: number;
}

/** A ministry the government created in play (engine/ministries.ts). */
export interface NewMinistry {
  id: NewMinistryId;
  /** In the player's words, in the interface language. */
  name: string;
  /** The name in each language, as the next game master gave it. */
  names?: Localized;
  portfolio: string;
  /** The tasks the government set it, in the player's words (engine/ministries.ts). */
  tasks?: string[];
  since: string;
}

/** The cabinet's shape as the government changed it (engine/ministries.ts); missing while it is the standard eight. */
export interface CabinetShape {
  /** Standard ministries closed, with the date. */
  closed?: { id: AdvisorId; since: string }[];
  created?: NewMinistry[];
  /** Standard ministries renamed by order, in each language (engine/identity.ts). */
  renamed?: Partial<Record<AdvisorId, Localized>>;
  /** The icon the player chose for a ministry (engine/ministries.ts MINISTRY_ICON_KEYS); the usual one when missing. */
  icons?: Partial<Record<AdvisorId, string>>;
  /** The colour the player chose for a ministry's icon, #rrggbb (engine/ministries.ts); the ink when missing. */
  colours?: Partial<Record<AdvisorId, string>>;
  /** What changed since the last turn, for the next game master and the turn's record. */
  changes?: { kind: "closed" | "reopened" | "created"; id: AdvisorId; name?: string; date: string; minister?: { post: OfficialPost; title: string; name: string } }[];
}

/** The government's dealings with its own cabinet since the last turn, for the next game master (engine/intrigue.ts). */
export interface CabinetLog {
  moves: CabinetMove[];
}

/** The player's domestic politics (engine/politics.ts). */
/** The national parliament, if the regime has one that sits. */
/** How a house's members are chosen (engine/elections.ts): by lists, in districts, half and half, from one official list, or by the rulers' pick. */
export const HOUSE_KINDS = ["proportional", "majoritarian", "mixed", "single", "appointed"] as const;
export type HouseKind = (typeof HOUSE_KINDS)[number];
/** Who heads the executive: a government that stands on the house, or a president the people elect apart from it. */
export const EXECUTIVES = ["parliamentary", "presidential"] as const;
export type Executive = (typeof EXECUTIVES)[number];

export interface Parliament {
  name: string;
  seats: number;
  /** % of the vote a party needs for seats. */
  threshold?: number;
  /** How the house that sits was filled; the next vote follows it where a vote decides (engine/elections.ts nextHouseKind). Missing in saves from before it was kept. */
  system?: HouseKind;
  /** The day the player called it where none sat (engine/parliament.ts summonParliament): the next turn's game master is told, and the turn takes the mark off. */
  summoned?: string;
}

/** How the public is expected to take an act: a change of unrest and who welcomes or resents it. */
export interface Reaction {
  unrest: number;
  note: string;
}

/** The player's proclamations, taking effect when the turn ends. */
export interface Proclamation {
  name?: Localized;
  color?: string;
  /** City (English map name) -> its new name. */
  places?: Record<string, Localized>;
  /** A ministry, the ruling party, the movement, a war or a formation renamed by order (engine/acts.ts). */
  renames?: Rename[];
  /** The expected reaction to each part: "name", "color" or "place:<city>". */
  reactions?: Record<string, Reaction>;
}

/** How long an order runs: this turn, a calendar span from the turn's date, or until it is cancelled (engine/orderMeta.ts). */
/** How long an order runs: this turn, a calendar span (older saves), a number of days, or until it is cancelled. */
export type OrderSpan = "turn" | TimeStep | "days" | "always";
/** How pressing an order is, past the ordinary. */
export const ORDER_PRIORITIES = ["high", "urgent"] as const;
export type OrderPriority = (typeof ORDER_PRIORITIES)[number];

/** How one order is carried out, beside its words. */
export interface OrderMeta {
  /** The ministry entrusted with it. */
  to?: AdvisorId;
  /** Ministries it is kept from: their ministers never learn of it. */
  hiddenFrom?: AdvisorId[];
  /** The date it stands until, then lapses; with the span it was set from. */
  until?: string;
  span?: OrderSpan;
  /** The days it runs for, when it was set in days (span "days"). */
  days?: number;
  /** More pressing than the ordinary: important, or urgent above all else. */
  priority?: OrderPriority;
  /** Done quietly: kept from the press, the public and foreign governments. */
  secret?: boolean;
  /** The date it begins on: until the turn that reaches it, it waits and no game master is told of it. */
  from?: string;
}

/** What an order may rename beside the country and its cities. */
export const RENAMABLE = ["ministry", "party", "movement", "war", "formation"] as const;
export type Renamable = (typeof RENAMABLE)[number];

/** One thing renamed by order: "ministry:<id>", "party:<id>", "movement", "war:<id>" or "formation:<its name>". */
export interface Rename {
  target: string;
  what: Renamable;
  /** The new name in each language (wars and ministries keep all three). */
  names: Localized;
  /** The new name in the turn's language, for what keeps one name (a party, the movement, a formation). */
  name: string;
}

/** A law or decree the player's government put forward (engine/acts.ts). */
export interface Bill {
  id: string;
  title: string;
  text: string;
  /** What it changes among the laws in force. */
  laws?: Laws;
  vote: "majority" | "twothirds" | "decree";
  status: "proposed" | "passed" | "failed";
  turn: number;
  date: string;
  decided?: string;
  reaction?: Reaction;
  note?: string;
}

/** The pillars a government stands on, and how loyal each is, 0–100. */
export const PILLARS = ["army", "police", "security", "elites"] as const;
export type Pillar = (typeof PILLARS)[number];
export type Loyalty = Record<Pillar, number>;

export interface Politics {
  regime: string;
  /** How loyal the army, the police, the security services and the elites are; missing in older saves. */
  loyalty?: Loyalty;
  /** The laws the state lives by (engine/laws.ts). */
  laws?: Laws;
  /** The same a turn ago. */
  loyaltyWas?: Loyalty;
  parliament?: Parliament;
  /** No national parliament sits: dissolved in play (its name, its size and the date), or none under the regime (the date only); missing while one sits or none was described. */
  parliamentGone?: { date: string; name?: string; seats?: number; threshold?: number; system?: HouseKind };
  /** 0–100. */
  unrest: number;
  /**
   * What the drift left past unrest's whole points, carried to the next turn so a turn's length does not change how far
   * unrest moves (the PM's review of 19 November); missing when nothing is carried.
   */
  unrestRest?: number;
  /** The next election of the house: in a parliamentary state the one that decides who governs. */
  nextElection?: string;
  /** Who heads the executive (engine/elections.ts); missing in older saves and before the politics are described: parliamentary. */
  executive?: Executive;
  /** The next election of the president, where the people elect one: it decides who governs, and the engine counts it (engine/presidency.ts). */
  nextPresidential?: string;
  /** The last presidential election as counted: each round's shares by party, who won and whether the government kept the presidency. */
  lastPresidential?: PresidentialResult;
  parties: Party[];
  plots: Plot[];
  /** Parties that ended in play, the latest last (engine/partyLife.ts). */
  gone?: GoneParty[];
  lastElection?: { date: string; results: { party: string; share: number; seats?: number }[]; note?: string };
  /** Sittings of parliament the player held on a motion, the latest last (engine/parliament.ts). */
  sessions?: Session[];
  /** Talks the player held with protest leaders and plotters, the latest last (engine/talks.ts). */
  talks?: Talk[];
  /** The families' protest against the mobilisation was dispersed or conceded: it is not raised again before this date (engine/mobilisation.ts). */
  familiesQuiet?: string;
}

/** A presidential election as the engine counted it. */
export interface PresidentialResult {
  date: string;
  /** Each round, the first first: the parties that fielded a candidate, the candidate's name where known, and the share of the vote. */
  rounds: { party: string; candidate?: string; share: number }[][];
  winner: string;
  candidate?: string;
  kept: boolean;
}

/** What a sitting of parliament votes on: a change of one law, a bill or amendment in the player's words, or a motion of state. */
export const MOTION_KINDS = ["law", "bill", "constitution", "confidence", "election", "postpone", "emergency"] as const;
export type MotionKind = (typeof MOTION_KINDS)[number];

export interface Motion {
  kind: MotionKind;
  /** The bill or amendment in the player's words; for a law, what it says beyond the change. */
  text: string;
  /** For a change of law: which law and its new option (engine/laws.ts). */
  law?: string;
  option?: string;
  /** Brought by the player's opposition party, not the government (engine/parliament.ts): the house leans the other way, and on "confidence" it is a motion of no confidence. */
  by?: "opposition";
  /** The party that brought an opposition motion, by id. */
  party?: string;
}

export interface SessionLine {
  speaker: string;
  /** The party the speaker speaks for, by id; none for the chair or an independent. */
  party?: string;
  text: string;
  /** The player's own speech. */
  player?: boolean;
}

export interface SessionVote {
  for: number;
  against: number;
  abstain: number;
  /** The seats the motion needed. */
  need: number;
  parties: { party: string; for: number; against: number; abstain: number }[];
}

/** A sitting of parliament on one motion: the speeches, how they swayed the parties, and the vote. */
export interface Session {
  id: string;
  motion: Motion;
  transcript: SessionLine[];
  /** How far the speeches moved each party, by id, -0.35 to 0.35 (engine/parliament.ts). */
  sway: Record<string, number>;
  status: "open" | "passed" | "failed";
  vote?: SessionVote;
  date: string;
  turn: number;
}

export const TALK_RESULTS = ["deal", "concession", "split", "betrayal", "none"] as const;
export type TalkResult = (typeof TALK_RESULTS)[number];

export interface TalkLine {
  speaker: string;
  text: string;
  player?: boolean;
}

/** Talks with the leaders of a protest at home or with plotters the government knows of. */
export interface Talk {
  id: string;
  with: "protest" | "plot";
  /** The protest's or the plot's id. */
  target: string;
  /** What they are about: the protest's or the plot's title. */
  title: string;
  /** Who speaks for the other side. */
  counterpart: string;
  transcript: TalkLine[];
  status: "open" | "done";
  result?: TalkResult;
  /** What was agreed or what went wrong, for the game master. */
  note?: string;
  date: string;
  turn: number;
}

/** A special operation planned in a ministry. */
export interface Operation {
  name: string;
  target: string;
  goal: string;
  means: string;
  timing: string;
  secrecy: "open" | "covert" | "deniable";
}

/** A standing task given to a ministry, in force until it is done, fails or is withdrawn. */
export interface Directive {
  id: string;
  ministry: AdvisorId;
  text: string;
  since: string;
  operation?: Operation;
  /** The day the government last changed a running operation's terms (engine/advisors.ts reviseOperation). */
  revised?: string;
}

/** What became of one directive in a turn. */
export interface DirectiveStatus {
  id: string;
  status: "progress" | "done" | "failed";
  note: string;
  text?: string;
  /** A special operation, not a plain task: the orders panel lists these; missing before it did. */
  operation?: boolean;
}

/** A minister's view of a turn, one paragraph in their own voice, given once the turn is played. */
export interface MinistryReport {
  ministry: AdvisorId;
  text: string;
  /** Who gave it: the minister then in office; missing in reports from before views. */
  by?: string;
  directives: DirectiveStatus[];
  /** How the minister takes the turn; missing in reports from before ministers had interests. */
  stance?: MinisterStance;
}

/** Whose danger brings a secret out (engine/secrets.ts): the minister's own, as the target; the ruler's; or the doer's own, who defends himself with it. */
export const TELL_ROLES = ["target", "ruler", "doer"] as const;
export type TellRole = (typeof TELL_ROLES)[number];

/**
 * What a tell says, as data: the minister's voice is composed from it in the reader's language when it is spoken
 * (engine/secrets.ts voiceIn), so every person and title is spelt as that language spells it.
 */
export interface TellParts {
  /** A case opened against the minister, a case being prepared against him (engine/files.ts), a plot aimed at his post, a plot against the ruler under way or struck and failed, or a person taken. */
  matter: "case" | "file" | "plot" | "afoot" | "failed" | "done";
  /** What was done to the person, for "done". */
  fate?: FateKind;
  /** The people named: whose case it is (the service's chief), the plotters at a post, or those behind a plot against the ruler; none when only the service is meant. */
  people?: string[];
  /** Whether the minister knows the cause. */
  known: boolean;
}

/** A secret a minister tells the government this period, with the cause (engine/secrets.ts). */
export interface Tell {
  role: TellRole;
  /** The minister who tells it, by name. */
  by: string;
  /** The person it is about. */
  about: string;
  /** What was done or is coming, in English: "arrested", "a case opened against him". */
  what: string;
  /** The cause, one English line. */
  why: string;
  cause?: Cause;
  /** Who is after the person, who did it, in English. */
  doer?: string;
  /** The plot it reports (its id), so a plot is reported once and a later attempt is not taken for it. */
  ref?: string;
  /** What it says; the engine's own wording of it in the minister's voice is composed from it (engine/secrets.ts voiceIn), and the report says it, or that stands in its place. */
  parts: TellParts;
}

/**
 * What a ministry has to report on after a turn, as the turn's game master
 * settled it: the matter, and what became of each directive. The minister
 * gives their view from it afterwards (engine/reports.ts).
 */
export interface MinistryBrief {
  ministry: AdvisorId;
  /** One English sentence, from the game master; empty when only the directives or a question call for a report. */
  matter: string;
  directives: DirectiveStatus[];
  /** The government asked this minister something during the turn. */
  asked?: boolean;
  /** Others had more to say: this minister gives no view unless the government asks (engine/reports.ts). */
  quiet?: boolean;
  /** Secrets this minister must tell now, out of his own danger or the ruler's (engine/secrets.ts): he is never quiet while he holds one. */
  tells?: Tell[];
}

/** Why a minister did nothing of his own in a turn: the government's orders or a directive in his field, its own hand on his lever since the last turn, or "only on my orders". */
export const ROUTINE_HELD = ["orders", "directive", "hand", "toggle"] as const;
export type RoutineHeld = (typeof ROUTINE_HELD)[number];

/** What a minister did on his own in a turn, or why he did not (engine/ministers.ts). */
export interface RoutineAct {
  ministry: AdvisorId;
  /** The minister then in office. */
  by: string;
  /** What he did, by id within his ministry (engine/ministers.ts ROUTINE); missing when he was held to the government's word. */
  act?: string;
  held?: RoutineHeld;
  /** What it was about: a country's tag, a research direction, a weapon, a resource, a protest's title, a person or a ministry. */
  target?: string;
  /** How much, in the act's own unit: $bn, points, months or pieces. */
  amount?: number;
  /** He botched it: what came of it is the bungle's, not the act's. */
  bungled?: boolean;
  /** Disloyal, he served his faction (its id, engine/intrigue.ts) rather than the government. */
  faction?: string;
}

/** The ministers' own work (engine/ministers.ts): who acts only on orders, what the intelligence networks watch, the levers as the last turn left them. */
/** The figures the player's intelligence reports on (engine/intel.ts). */
export const INTEL_FACTS = ["troops", "gdp", "support", "stability"] as const;
export type IntelFact = (typeof INTEL_FACTS)[number];
/** Where a report came from: the press, the agents, intercepts, satellites, an ally, a check against a second source. */
export const INTEL_SOURCES = ["press", "agents", "signals", "orbit", "ally", "check"] as const;
export type IntelSource = (typeof INTEL_SOURCES)[number];

/** One figure as the service last learned it: kept as learned, dated, with its sources; a planted one is believed until exposed. */
export interface IntelReport {
  value: number;
  at: string;
  sources: IntelSource[];
  planted?: boolean;
}

/** The service's network in a country, 0–100; the date its agents were last caught. */
export interface IntelNet {
  level: number;
  since: string;
  caught?: string;
}

/** The player's intelligence under fog of war (engine/intel.ts): its networks abroad and its latest reports, by country. */
export interface IntelState {
  nets: Record<string, IntelNet>;
  reports: Record<string, Partial<Record<IntelFact, IntelReport>>>;
}

export interface MinistersState {
  /** Ministries told to act only on the government's orders; the rest act on their own. */
  onOrders?: AdvisorId[];
  /** The country the intelligence service's networks work in. */
  watch?: string;
  /** The research split and the space programme as the last turn left them: a change since is the government's own hand. */
  left?: { research?: Record<ResearchDirection, number>; space?: { share: number; focus: SpaceFocus } };
  /** What the government last set by hand: the ministers' baseline from then on (the deficit as a share of GDP, the split of the industry line). */
  set?: { research?: Record<ResearchDirection, number>; space?: { share: number; focus: SpaceFocus }; deficit?: number; tilt?: number };
}

/** The player's invitation to found a bloc, waiting for the invited governments' answers. */
export interface Proposal {
  id: string;
  kind: BlocKind;
  name: string;
  invited: string[];
  terms?: string;
  date: string;
}

export interface SummitLine {
  country: string;
  speaker: string;
  text: string;
}

/** Talks planned for a date: by the player or by the world; held, or missed. */
export interface Summit {
  id: string;
  title: string;
  place: string;
  date: string;
  participants: string[];
  agenda?: string;
  by: "player" | "world";
  status: "planned" | "held" | "missed";
  outcome?: string;
  transcript?: SummitLine[];
  /** Held by the player in person: the transcript has the player's own words. */
  live?: boolean;
  /** What the participants agreed at a meeting the player held. */
  agreements?: string[];
  /** The turn in which the player held it, for that turn's game master. */
  heldTurn?: number;
  /** A session of a bloc the player's order called: the bloc's id. */
  bloc?: string;
}

/** What a world body votes on after an act of aggression: condemnation, sanctions, a call for collective action. */
export const RESOLUTION_KINDS = ["condemn", "sanctions", "action"] as const;
export type ResolutionKind = (typeof RESOLUTION_KINDS)[number];
/** Where it is voted: the Security Council (with the permanent members' veto) or the General Assembly; the League of Nations votes in its Assembly. */
export type Forum = "council" | "assembly";

/** One vote of a world body on an act of aggression. */
export interface Resolution {
  kind: ResolutionKind;
  forum: Forum;
  date: string;
  yes: number;
  no: number;
  abstain: number;
  passed: boolean;
  /** Permanent members whose vote against it vetoed it in the Council. */
  veto?: string[];
}

/**
 * An act of aggression and the world's answer to it (engine/aggression.ts):
 * who attacked whom and how gravely the world judged it, who condemned it,
 * who sends the victim arms, who pledged to defend it or its neighbours, and
 * what the world body of the day resolved.
 */
export interface Aggression {
  /** "g<turn>-<n>". */
  id: string;
  war: string;
  by: string;
  against: string;
  /** The first day of the period the attack came in. */
  date: string;
  /** How gravely the world judged it, 0–3: the era's norm against conquest, the attacker's weight against the victim's, its other attacks within a year. */
  weight: number;
  /** The attacker's attacks on other countries in the year before. */
  repeat: number;
  /** Governments that condemned it, the strongest first. */
  condemned: string[];
  /** Governments that send the victim arms while the war lasts. */
  aid?: string[];
  /** Great powers that pledged to defend a country after it: the victim or its neighbours. */
  pledges?: { by: string; to: string }[];
  /** The world body that took the case up (its bloc id) and what it resolved. */
  body?: string;
  resolutions?: Resolution[];
  /** A resolution vetoed in the Council that waits for the General Assembly (before Uniting for Peace, November 1950). */
  blocked?: ResolutionKind;
  /** The day the case closed: the war ended, the world body's majority would go no further, or a year passed. */
  closed?: string;
}

/** Why a government sends a country at war aid (engine/aid.ts): the player's order, an aggression case's givers, or an ally, a friend or the enemy's rival standing by it. */
export const AID_ORIGINS = ["order", "case", "ally", "friend", "rival", "body"] as const;
export type AidOrigin = (typeof AID_ORIGINS)[number];
/** Why aid ended: the war is over, the player's order, politics at home or a cooled tie, the giver turned on the receiver or sided with its enemy, a country gone, the giver broke. */
export const AID_ENDS = ["peace", "order", "politics", "enemy", "gone", "broke"] as const;
export type AidEnd = (typeof AID_ENDS)[number];

/** A government's standing aid to a country at war: money into its reserves and arms from the giver's stores, sent every turn while the war lasts (engine/aid.ts). */
export interface Aid {
  /** "a<turn>-<by>-<to>". */
  id: string;
  /** The giving government, or the body (Alliance.id) for a line of origin "body": the European Union's budget support (engine/aid.ts). */
  by: string;
  to: string;
  /** The enemy it is given against. */
  against: string;
  /** The war it is given for. */
  war: string;
  /** $bn a year paid into the receiver's reserves, outside the giver's budget. */
  money: number;
  /** $bn a year in weapons from the giver's stores. */
  arms: number;
  since: string;
  origin: AidOrigin;
  /** The aggression case it answers (engine/aggression.ts). */
  case?: string;
  /** $bn sent so far, money and arms, before the blockade. */
  sent?: number;
  /** A war loan between partners in one war (engine/aid.ts WAR_LOAN): the receiver owes what it is sent, abroad. */
  loan?: boolean;
}

/** What the state does to a named person (engine/repressions.ts): detention, a show trial, banishment, death. */
/** The last is a killing outside the law: no court, no sentence, and a failed one is known (engine/repressions.ts). */
export const REPRESSION_MEASURES = ["arrest", "trial", "exile", "execution", "kill"] as const;
export type RepressionMeasure = (typeof REPRESSION_MEASURES)[number];
/** Whom a case is aimed at: a minister, a deputy, a party's leader, a protest's leader, a general. */
/** A figure is anyone the order names whom no list of the state holds: a republic's or a rising's leader, a public person named in full. */
export const CASE_TARGETS = ["official", "deputy", "party", "protest", "general", "figure"] as const;
export type CaseTarget = (typeof CASE_TARGETS)[number];
/** What became of a case: carried out; the target warned and gone abroad; the one told to do it refused; the courts stopped it. */
/** Failed: an attempt on a life that the target survived. */
export const CASE_RESULTS = ["done", "fled", "refused", "blocked", "failed"] as const;
export type CaseResult = (typeof CASE_RESULTS)[number];
/**
 * Who ordered it: the player's own government, the leader the player serves, history's course (the historical mode), or
 * the security service on its own, with no order – the plotters it took when their plot failed (engine/intrigue.ts).
 */
export const CASE_ORIGINS = ["player", "leader", "history", "service"] as const;
export type CaseOrigin = (typeof CASE_ORIGINS)[number];
/** Mass repressions and mass crimes: a people deported, a purge, mass killings, a famine made by policy. */
export const CRIME_KINDS = ["deportation", "purge", "massacre", "famine"] as const;
export type CrimeKind = (typeof CRIME_KINDS)[number];

/** One person repressed by the state, as the engine decided it (engine/repressions.ts). */
export interface RepressionCase {
  /** "c<turn>-<n>". */
  id: string;
  name: string;
  target: CaseTarget;
  /** What they were: the post's title, the party's or the protest's name. */
  title?: string;
  measure: RepressionMeasure;
  by: CaseOrigin;
  result: CaseResult;
  /** Who carried it out, by name ("" for the police without a chief); the player's own person when they did. */
  executor?: string;
  /** The player carried it out. */
  player?: boolean;
  /** The person's death or prison fed their cause. */
  martyr?: boolean;
  /** Who ruled when it was done: a later leader may rehabilitate the victims. */
  leader?: string;
  date: string;
  turn: number;
  /** The day a later government cleared the person's name. */
  rehabilitated?: string;
  /** The special operation that did it (its directive's id), when one did (engine/advisors.ts). */
  operation?: string;
  /** Why, one English line, where `by` alone does not say it: the plot the service foiled, the purge ordered. */
  why?: string;
  /** The cause as the engine reads it (engine/causes.ts). */
  cause?: Cause;
}

/** What a government does to a crowd, the engine deciding how it goes (engine/repressions.ts): the police break it up, mass arrests, the army moves in, the troops open fire. */
export const CRACKDOWNS = ["disperse", "arrests", "troops", "fire"] as const;
export type Crackdown = (typeof CRACKDOWNS)[number];

/**
 * What lay behind what was done to a person (engine/causes.ts): the engine's own reading of the person from the state – a plot,
 * a banned organisation, unrest, an open objection, a rival faction, doubt of their loyalty, a rise too high, a seat or a post
 * wanted – or the doer's private judgement. Never a date or a country; the player learns it only by an inquiry or when someone
 * who knows it tells it (engine/secrets.ts).
 */
export const CAUSE_KINDS = ["plot", "organisation", "unrest", "objection", "rival", "doubt", "standing", "seat", "post", "private"] as const;
export type CauseKind = (typeof CAUSE_KINDS)[number];
export interface Cause {
  kind: CauseKind;
  /** What the cause names: the plot's title, the organisation's or the protest's name, the post. */
  with?: string;
}

/** What became of a person the game keeps out of play (engine/fates.ts). */
export const FATE_KINDS = ["arrested", "imprisoned", "exiled", "executed", "killed", "died", "dismissed"] as const;
export type FateKind = (typeof FATE_KINDS)[number];

/** A person out of play: taken, killed, driven abroad or removed from office – by the security service's case or by the story itself. */
export interface PersonFate {
  name: string;
  fate: FateKind;
  /** What they were: a post, a party, a republic. */
  what?: string;
  note?: string;
  date: string;
  turn: number;
  /** The story did it, not an engine's case: the story may also undo it. */
  story?: boolean;
  /**
   * Who did it, in English: a person with their post, or a body ("Yuri Andropov, Chairman of the KGB", "the plotters").
   * Missing in a save from before it was kept, and for a death no one caused.
   */
  by?: string;
  /** Why, one English line: the order, the plot, the cause the story gave. Whoever did it can explain it from this. Never empty for an act someone did. */
  why?: string;
  /** The cause as the engine reads it, when it decided it (engine/causes.ts): the voice in each language is made from it. */
  cause?: Cause;
  /** The turn the government learned the cause – by an inquiry or from a minister's mouth (engine/secrets.ts); missing: still secret. */
  told?: number;
}

/**
 * A case the security service has opened against a person that has not yet struck (engine/files.ts): the arrest comes when its
 * time is up, from the service's means and the regime's procedure. The target may see it coming, and tell the government.
 */
export interface CaseFile {
  /** "f<turn>-<n>". */
  id: string;
  /** The target: a seated minister. */
  name: string;
  /** The post he holds. */
  title?: string;
  /** Who leads the case, in English: a person with their post, or the service. */
  by: string;
  /** The seated official who leads it, when the story named one: the case lapses if he leaves the post. */
  chief?: string;
  /** Why, one English line, when the story gave one; otherwise the cause is the engine's reading. */
  why?: string;
  cause?: Cause;
  /** The day it was opened and its turn. */
  opened: string;
  turn: number;
  /** The day its time is up and the case strikes. */
  strikes: string;
  /** The turn the target saw it coming and told the government (engine/secrets.ts); missing: he has not. */
  seen?: number;
  /** The turn the government learned of it by an inquiry; missing: it has not. */
  told?: number;
}

/** Someone the record had taken who is free again (engine/fates.ts): told to the game master for a while, so it does not keep them held. */
export interface PersonFreed {
  name: string;
  what?: string;
  /** What had been done to them. */
  was: FateKind;
  date: string;
  turn: number;
}

/** A mass repression or crime, ordered or history's (engine/repressions.ts). */
export interface MassCrime {
  /** "m<turn>-<n>", or "h:<id>" for history's event (scenarios/crimes.ts). */
  id: string;
  kind: CrimeKind;
  /** The government that did it. */
  by: string;
  /** Its victims or its target, in the order's words or history's. */
  who: Text;
  /** Thousands dead; thousands deported; thousands arrested (a purge). */
  toll: number;
  moved?: number;
  held?: number;
  origin: CaseOrigin;
  /** Carried out (and over), still going on (a campaign over months), refused down the chain, stopped by the government. */
  status: "done" | "ongoing" | "refused" | "stopped";
  /** The government ordered it harsher than history's. */
  harsher?: boolean;
  /** Who carried it out, by name; the player's own person when they did. */
  executor?: string;
  player?: boolean;
  since: string;
  turn: number;
  /** Put to a tribunal, at home after a fall or abroad (an international court since 1993). */
  tried?: string;
  /** Condemned by a later government of its own country. */
  condemned?: string;
}

/** The leader's order to the player, a minister of the security services: obey or refuse by the next turn. */
export interface RepressionDemand {
  id: string;
  /** The leader who gave it. */
  by: string;
  /** A person, or history's mass operation (its event id). */
  name: string;
  target?: CaseTarget;
  title?: string;
  measure: RepressionMeasure | CrimeKind;
  /** History's event it carries out. */
  history?: string;
  since: string;
  /** The turn it must be answered by: played without an answer, it was ignored. */
  turn: number;
}

/** The state's repressions and crimes (engine/repressions.ts): kept by the engine, told by the game master. */
export interface Repressions {
  cases?: RepressionCase[];
  crimes?: MassCrime[];
  /** The leader's orders waiting for the player's answer. */
  demands?: RepressionDemand[];
  /** History's events the government stopped or ordered harsher, and those carried out, by id. */
  history?: Record<string, "stopped" | "harsher" | "done" | "moot">;
  /** The security organs' power, 0–100: every case and campaign feeds it, and their chief grows dangerous. */
  power?: number;
  /** Cases and campaigns the player carried out with their own hands: a price a later government may ask. */
  complicity?: number;
}

export const EVENT_KINDS = ["war", "diplomacy", "politics", "economy", "military", "disaster", "other"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export interface GameEvent {
  title: string;
  body: string;
  kind: EventKind;
  countries: string[];
}

/** A change the engine actually made, kept for the chronicle. */
/** One of a game's major events in the world's memory (engine/annals.ts): the date is the turn's start. */
export type Annal =
  | { kind: "war"; date: string; war: string; name: Text; attackers: string[]; defenders: string[] }
  | { kind: "peace"; date: string; war: string; name: Text; by?: string; with?: string; terms?: PeaceTerms[] }
  /** Land ceded from one country to another: the provinces (the first of them, `count` in all). */
  | { kind: "ceded"; date: string; from: string; to: string; regions: string[]; count: number }
  /** An attack on an ally or a pact partner: the treaty it broke. */
  | { kind: "broke-pact"; date: string; by: string; against: string; treaty: Text; war: string }
  | { kind: "bloc"; date: string; alliance: string; name: Text; members: string[] }
  | { kind: "joined" | "left"; date: string; alliance: string; name: Text; country: string }
  | { kind: "bloc-ended"; date: string; alliance: string; name: Text }
  | { kind: "coup" | "new-country"; date: string; country: string }
  | { kind: "capitulation"; date: string; country: string; to?: string };

export type AppliedChange =
  | { kind: "annex"; region: string; from: string; to: string }
  | { kind: "occupy"; region: string; from: string; to: string }
  /** The front moved on from land `to` took from `from`: it counts as `to`'s until a peace. */
  | { kind: "behind"; region: string; from: string; to: string }
  /**
   * `peaceful`: the land goes with its nation out of a union that ends or that it leaves (engine/outcome.ts transfers'
   * `ends` and `leaves`), not by arms – told as a leave, not a liberation. The kind stays "liberate": WORLD_STATS reads it.
   */
  | { kind: "liberate"; region: string; from: string; to: string; peaceful?: true }
  | { kind: "contest"; region: string; by: string; holder: string; held?: number; was?: number }
  /** A side driven out of a province, or (settled) a fight there closed by a peace, with no one pushed. */
  | { kind: "repel"; region: string; by: string; holder: string; settled?: boolean }
  | { kind: "new-country"; country: string }
  /**
   * A war begun: by a plan carried out (`plan`), by a colony's rising (`colony`, engine/colonies.ts), by a state taking back
   * the land a nation that declared itself holds (`movement`, the nation's tag, engine/movements.ts), or by the game master.
   */
  | { kind: "war"; war: string; name: Text; sides?: string[]; plan?: string; colony?: string; movement?: string }
  | { kind: "peace"; war: string; name: Text; sides?: string[]; /** A war frozen on the line held by a truce unbroken for years, the dispute unsettled (engine/foreign.ts freezeWar). */ frozen?: boolean; /** Frozen under both sides' bombs: the armies went back to the old line, the dispute unsettled (engine/foreign.ts ANTE_YEARS). */ ante?: boolean }
  | { kind: "alliance"; alliance: string; name: Text; members?: string[]; plan?: string }
  | { kind: "enter"; war: string; name: Text; country: string; side: "attackers" | "defenders"; plan?: string; /** The state without recognition whose garrison the attack struck (engine/recognition.ts strikeOnGuard). */ struck?: string; /** The country whose army on the entrant's land the attack struck (engine/intentions.ts struckHosts). */ host?: string }
  | { kind: "accession"; alliance: string; name: Text; country: string; plan?: string }
  | { kind: "leave"; alliance: string; name: Text; country: string }
  | { kind: "leader"; country: string; leader: string }
  | { kind: "stats"; country: string; delta: Partial<Stats> }
  | { kind: "truce"; war: string; name: Text; until: string; /** A truce whose term ran out and was carried on, nobody having broken it. */ prolonged?: boolean }
  | { kind: "truce-ended"; war: string; name: Text }
  /**
   * An end of a war the player said yes to that the engine did not carry out: the war or its terms were no longer those it was
   * shown (engine/warWord.ts). `order` it was read in, and `why` the yes no longer counts (none in a save from before they were
   * kept). `withdrawal`: of one by a withdrawal – the troops have left and the war goes on, or the order was not carried out at
   * all, for want of the player's answer (engine/withdrawal.ts).
   */
  | { kind: "word-void"; war: string; name: Text; order?: string; why?: VoidWhy; withdrawal?: "left" | "unanswered" }
  /**
   * An order that speaks of ending a war or leaving land and was not carried out (engine/warWord.ts undoneOrders), in the
   * player's own words: the engine could not read a part of what it orders ("part": the land it names under a condition), the
   * player gave no answer to the question it was asked, or the enemy (`with`) refused the peace. "unread" is of saves from
   * before such an order was left to the game master.
   */
  | { kind: "order-undone"; order: string; why: "unread" | "part" | "unanswered" | "refused"; with?: string }
  /**
   * A provisional government the turn's answer set up in a country and the engine did not: the player had agreed to give that
   * land back to the country itself ("returned"), or the act that gives it up was not carried out, for want of its yes or of
   * the enemy's ("kept").
   */
  | { kind: "no-government"; country: string; why: "kept" | "returned" }
  | { kind: "alliance-ended"; alliance: string; name: Text; members?: string[] }
  | { kind: "invitation"; name: Text; country: string; answer: "accept" | "decline" }
  | { kind: "summit-planned"; summit: string; title: string; date: string }
  /**
   * A party's status changed, it appeared or it ended. The engine's own (engine/partyLife.ts): "crushed" and "faded" end
   * it, "rose" and "split" make one (`camp`; `from`: the party it split from), "merged" folds `from` into `party`, and
   * "named" is the game master's name for one the engine made. `unnamed`: one the engine made ended before it was named, and reads by its camp.
   */
  | { kind: "party"; party: string; change: Party["status"] | "new" | "dissolved" | "crushed" | "faded" | "rose" | "split" | "merged" | "named"; camp?: OpinionCamp; from?: string; unnamed?: boolean }
  | { kind: "election"; winner: string; share: number; office?: "president"; candidate?: string }
  /** A government moved against a protest and the engine decided how it went: carried out, refused by the force told to, or the force split and part went over (engine/repressions.ts). */
  | { kind: "crackdown"; title: string; measure: Crackdown; result: "done" | "refused" | "split"; killed?: number; detained?: number; ended?: boolean }
  /** A union came apart along its nations and is no more (engine/union.ts). */
  | { kind: "breakup"; country: string; into: string[] }
  /** A country took up a strategy for decades, achieved one or gave one up (engine/strategy.ts). */
  | { kind: "strategy"; country: string; strategy: StrategyKind; target?: string; change: "adopted" | "achieved" | "abandoned" | "lapsed" }
  | { kind: "strategy"; country: string; strategy: StrategyKind; target?: string; change: "step"; act: StrategyAct; n?: number; with?: string }
  /** The story took a person out of play, or freed one (engine/fates.ts). */
  | { kind: "person"; name: string; fate: FateKind | "released"; what?: string }
  /** A national election abroad, or the player's put off: `postponed` – not held, the government stays (war on its soil, martial law). */
  | { kind: "vote"; country: string; kept: boolean; date?: string; because?: Because; postponed?: boolean }
  | { kind: "coup"; country: string; succeeded: boolean; because?: Because }
  // `id`: the plot's, so the engine's own plots (the first strike's, a mass crime's) read in the player's language.
  | { kind: "plot"; title: string; id?: string; change: "discovered" | "foiled" | "succeeded" | "faded"; cabinet?: Pick<CabinetPlot, "faction" | "target" | "targetName"> }
  | { kind: "exile"; country: string; host?: string }
  | { kind: "return"; country: string }
  /** A government with no land and nobody left to fight for it gives up: it leaves its wars and dissolves (engine/warEnd.ts). */
  | { kind: "capitulation"; country: string; to?: string; why: "alone" | "faded" | "peace" }
  /** A war's side made peace on the winner's terms (engine/warEnd.ts). */
  | { kind: "terms"; war: string; name: Text; by: string; with: string; terms: PeaceTerms }
  /** A government asks the player's for terms; `change` when the request lapses unanswered. */
  | { kind: "offer"; war: string; name: Text; by: string; terms: PeaceTerms; change?: "lapsed"; ceasefire?: boolean; how?: "peace" | "passage" }
  /** What a war cost its sides in the period, thousands of soldiers, as the player's government knows it: its own exactly, another's as estimated (`about`). */
  | { kind: "war-losses"; war: string; name: Text; sides: { country: string; killed: number; wounded: number; captured?: number; about?: boolean }[] }
  /** The player's intelligence: a network strengthened by order, agents caught, a planted figure exposed, reports checked (engine/intel.ts). */
  | { kind: "intel"; country: string; change: "network" | "caught" | "exposed" | "checked"; fact?: IntelFact }
  /** A provisional government set up in occupied land, and what became of it (engine/provisional.ts). */
  | { kind: "provisional"; country: string; patron: string; of?: string; change: "set-up" | "independent" | "annexed" | "dissolved"; because?: Because }
  | { kind: "envoy"; country: string; partner?: string; status: "war" | EnvoyStatus | "restored" }
  | { kind: "protest"; title: string; change: Protest["stage"] | "new" | "dispersed" | "conceded" | "faded" | "won" | "gone" }
  | { kind: "overthrown"; how: Defeat["how"]; by: string }
  | { kind: "rise"; how: RiseHow | "cabinet"; name: string }
  /** The player's person falls from a post or a movement (engine/fate.ts). */
  | { kind: "fate"; event: FallHow; role: RoleKind; name: string; cause?: DeathCause }
  /** Which of a minister's or a general's orders the government accepted, by the engine's dice (engine/figures.ts). */
  | { kind: "approval"; accepted: number[]; refused: number[] }
  | { kind: "repression"; event: Repression }
  /** "allied" and "refused": a party the movement offered a coalition to took it up or turned it down, by the engine's dice. */
  | { kind: "movement"; change: "named" | "released" | "allied" | "refused"; name: string }
  /** Which of a minister's or a general's proposals the leader took up, by the engine's dice (engine/remit.ts). */
  | { kind: "proposals"; accepted: string[]; refused: string[] }
  | { kind: "population"; country: string; deaths: number; refugees: number; to?: string; cause: string }
  /** A war's toll on a country's people this period (engine/civilians.ts): thousands dead, the main cause, thousands who fled the fighting. */
  | { kind: "civilians"; country: string; war: string; dead: number; fled: number; cause: CivilCause }
  /** A long mobilisation's strain crossed a line (engine/mobilisation.ts): families demand the men back, strikes, or the strain eased. */
  | { kind: "mobilisation"; country: string; change: "demands" | "strikes" | "eased"; strain: number }
  /**
   * A civil war (engine/civilWar.ts): a country split (`how`); soldiers (`n`, thousands) and provinces (`regions`) went
   * over to a side; a government (`by`) recognised the rebels; volunteers came from `by` (`n`, thousands, on `side`);
   * the world body's seat passed to the rebels; or how it ended.
   */
  | { kind: "civil"; war: string; country: string; rebels: string; change: "split" | "defected" | "recognised" | "volunteers" | "seat" | CivilEnd; how?: CivilHow; by?: string; side?: CivilSide; n?: number; regions?: number }
  | { kind: "sanction"; by: string; against: string; change: "partial" | "full" | "lifted"; plan?: string; because?: Because }
  /**
   * A trade deal of the player's (engine/deals.ts, engine/negotiation.ts): signed (`rounds`: the offers it took),
   * refused (`reason`), lapsed with the partner's counter unanswered, renegotiated, delivered short (`cause`, `by` the
   * side that could not deliver, `share` that arrived), broken, torn up by the player, or run its term.
   */
  | {
      kind: "deal";
      partner: string;
      good: TradeGood;
      side: "sell" | "buy";
      value: number;
      change: "signed" | "rejected" | "broken" | "ended" | "lapsed" | "renegotiated" | "strained" | "cancelled" | "unpaid" | "defaulted";
      note?: string;
      rounds?: number;
      reason?: DealReason;
      cause?: DealBreach;
      by?: "player" | "partner";
      share?: number;
      /** What a buyer on credit did not pay, or its default wrote off, $bn. */
      owed?: number;
    }
  | { kind: "funds"; from: string; to: string; amount: number; type: "grant" | "loan" | "aid" | "arms" | "reparations" | "bribe"; note?: string }
  | { kind: "law"; law: LawId; from?: string; to: string }
  | { kind: "bill"; title: string; change: "passed" | "failed"; note?: string }
  | { kind: "order-lapsed"; order: string }
  | { kind: "identity"; what: "name" | "color" | "place" | Renamable; from?: string; to: Text }
  | { kind: "budget"; country: string }
  /** A plan reaches a stage; `because`: what drove it there; `crisis`: the war plan whose crisis it belongs to (talks to defuse it). */
  | { kind: "plan"; plan: string; type: PlanKind; by: string; target?: string; stage: PlanStage; policy?: PolicyKind; lift?: boolean; because?: Because; crisis?: string; mediator?: string; envoy?: string; venue?: string }
  | { kind: "plan-end"; plan: string; type: PlanKind; by: string; target?: string; how: "failed" | "faded"; why: PlanEnd; policy?: PolicyKind; lift?: boolean; because?: Because; crisis?: string }
  /** A government adopts a policy at home (engine/policies.ts). */
  | { kind: "policy"; country: string; policy: PolicyKind; plan?: string }
  /** Talks between two governments end in an accord: tension eases (engine/policies.ts); `crisis`: the war plan the accord defused. */
  | { kind: "accord"; by: string; with: string; plan?: string; pact?: string; crisis?: string; mediator?: string; venue?: string }
  /** An incident between two states, and the answer it drew (engine/incidents.ts); `plan`: the plan it led to. */
  | { kind: "incident"; id: string; by: string; target: string; what: IncidentKind; why: IncidentCause; answer: IncidentAnswer; plan?: string }
  /** Governments condemn an attack on a third country, the strongest first (engine/aggression.ts); `n`: how many in all. */
  | { kind: "outcry"; by: string; against: string; war: string; case: string; countries: string[]; n: number }
  /** A world body meets in emergency session over an act of aggression. */
  | { kind: "session"; body: string; by: string; against: string; war: string; case: string }
  /** A world body's vote on it; `expelled`: the League expels the aggressor. */
  | { kind: "resolution"; body: string; by: string; against: string; war: string; case: string; resolution: ResolutionKind; forum: Forum; passed: boolean; yes: number; no: number; abstain: number; veto?: string[]; expelled?: boolean }
  /** Aid to a country at war begun, changed or ended (engine/aid.ts), $bn a year; a change from before has no `change` and began. */
  | { kind: "aid"; by: string; to: string; war: string; case?: string; change?: "began" | "changed" | "ended"; money?: number; arms?: number; origin?: AidOrigin; why?: AidEnd }
  /** A great power pledges to defend a country after an aggression next to it, or against it. */
  | { kind: "pledge"; by: string; to: string; against: string; case: string }
  // A breakthrough ("done", `ahead`: years before history), a direction's setback, lucky turn or share shifted (`shift` points); "started" and "stopped" are old projects in old saves.
  | { kind: "research"; project: string; change: "started" | "stopped" | "done" | "setback" | "lucky" | "focus"; shift?: number; ahead?: number; first?: boolean; from?: string }
  | { kind: "research"; project: string; change: "held" | "invented" | "refused"; field?: ResearchDirection; why?: InventionRefusal }
  | { kind: "research"; project: "effort"; change: "effort"; effort: number; shift: number }
  | { kind: "invention"; id: string; by: string }
  | { kind: "captured"; by: string; from: string; arms: WeaponKind; n: number }
  /** Weapons an army took from a beaten army, passed on with the land as it leaves (engine/handover.ts withdrawAfterHandover). */
  | { kind: "handed-arms"; by: string; to: string; arms: WeaponKind; n: number }
  /** Prisoners of war exchanged (engine/captivity.ts): `men`, thousands each gave back, `a`'s first; `by`: the mediator; `all`: all for all, under a truce. */
  | { kind: "exchange"; a: string; b: string; men: [number, number]; by?: string; all?: boolean }
  /** Prisoners a peace freed are home, thousands (engine/captivity.ts); `died`: those who died in captivity. */
  | { kind: "repatriation"; by: string; of: string; men: number; died: number }
  /** Prisoners dying in a captor's camps by the thousand this turn, and the outrage abroad (engine/captivity.ts). */
  | { kind: "camps"; by: string; of: string; died: number }
  /** The player's government honours the war's dead, thousands of them not honoured before (engine/captivity.ts); `rally`: the easing it gives. */
  | { kind: "honours"; country: string; honours: HonourKind; dead: number; rally: number }
  /** People leave a country for another, thousands (engine/exodus.ts): its unrest or a slump push them, or they flee a call-up. */
  | { kind: "emigration"; country: string; n: number; to: string; why: EmigrationCause }
  /** Men called up who did not come, thousands, and those of them who fled abroad (engine/exodus.ts). */
  | { kind: "evasion"; country: string; n: number; fled: number }
  /** A war has left its mark on a generation of a country (engine/generations.ts). */
  | { kind: "generation"; country: string; war: Text; outcome: WarOutcome; dead: number; ceded?: boolean }
  /** The player's government changes how it treats the prisoners it holds (engine/captivity.ts). */
  | { kind: "treatment"; country: string; treatment: Treatment }
  /**
   * Sport (engine/sport.ts): a host chosen (`hosts`, `city`, `bids`), a host that lost its Games (`from`, `why`),
   * Games cancelled (`why`), countries that boycotted them (`countries`), a ban (`by` in `why`) and its end, a call
   * for a ban the world refused, the Games held (the medal table's leader, the player's place and medals) and a World
   * Cup's final.
   */
  | {
      kind: "sport";
      games?: string;
      change: "awarded" | "replaced" | "cancelled" | "boycott" | "ban" | "unban" | "refused" | "held" | "final";
      hosts?: string[];
      city?: Localized;
      bids?: string[];
      from?: string[];
      why?: HostLoss | "war" | "host" | SportBan["by"];
      countries?: string[];
      leader?: string;
      gold?: number;
      rank?: number;
      medals?: number;
      winner?: string;
      runnerUp?: string;
      score?: [number, number];
      penalties?: boolean;
    }
  /**
   * The space race (engine/space.ts): a feat made (`first`: the first in the world; `ahead`: years before history), a
   * launch lost, a launch site ordered or opened, or one that passed to another holder with its province (`from`).
   */
  | { kind: "space"; country: string; change: "done" | "failed" | "site" | "captured"; milestone?: SpaceMilestone; first?: boolean; ahead?: number; site?: string; opens?: string; from?: string }
  /**
   * A colony on its way (engine/colonies.ts): `country` the state it becomes (or joins), `of` its metropole, `name` the
   * colony's own; `how` for an independence, `war` and `movement` for a rising, `bloc` the community it joined.
   */
  | { kind: "colony"; colony: string; country: string; of: string; name: Localized; change: ColonyChange; how?: ColonyHow; war?: string; movement?: string; bloc?: string; leader?: string; due?: string }
  /**
   * A national movement on its way (engine/movements.ts): its demands made, autonomy granted or refused, force used, a
   * referendum set or held (`yes`, %), an insurgency begun (`war`), independence declared, granted or won, the movement
   * crushed or calmed. `country` is the movement's tag, `of` its state.
   */
  | { kind: "national"; movement: string; country: string; of: string; name: Localized; change: MovementChange; yes?: number; agreed?: boolean; passed?: boolean; war?: string; due?: string }
  /**
   * A union's republic on its way (engine/republics.ts): its sovereignty or independence declared or taken back, the
   * centre letting it go, holding it by force, its offer made, signed or refused, its reform begun, the republic gone with
   * its land. `country` is the republic, or the union for the centre's own steps; `due` its day to leave.
   */
  | { kind: "republic"; union: string; country: string; change: RepublicChange; offer?: UnionOffer; due?: string }
  /** A garrison went home (engine/garrisons.ts): its thousands of `by`'s soldiers, back in its army, and why. */
  | { kind: "garrison"; by: string; in: string; troops: number; how: GarrisonEnd; name?: Localized }
  /**
   * Electricity (engine/energy.ts): plants that came on line or were begun (`gw` of a `source`), plants lost to the war
   * (`gw`), a shortage that began (`share` of demand unmet) or ended.
   */
  | { kind: "energy"; country: string; change: "built" | "begun" | "lost" | "shortage" | "restored"; source?: EnergySource; gw?: number; share?: number }
  /**
   * The atom (engine/atom.ts): a stage of a programme reached (`first`: the first in the world; `ahead`: years before
   * history), a programme begun or given up, and a nuclear strike (`n` warheads on `province` of `against`, `deaths` in
   * thousands; `answer`: in kind, to a strike; `tactical`: on a military target at the front; `city`: the city the order
   * named there, NuclearStrike.city). A computer government's
   * escalation ladder (engine/nuclear.ts): `ladder` a rung reached in `war` against `against` (`step` 1–3: threats, a
   * raised alert, a demonstration – `demo` a test or a warning shot at sea), or `down` a rung climbed down (`step` 0:
   * its forces stood down).
   */
  | {
      kind: "atom";
      country: string;
      change: "stage" | "begun" | "ended" | "strike" | "ladder";
      stage?: AtomStage;
      first?: boolean;
      ahead?: number;
      against?: string;
      province?: string;
      city?: string;
      n?: number;
      deaths?: number;
      answer?: boolean;
      tactical?: boolean;
      step?: number;
      war?: string;
      demo?: "test" | "sea";
      down?: boolean;
    }
  | { kind: "parliament"; change: "dissolved" | "convened"; name: string }
  | { kind: "ministry"; change: "closed" | "reopened" | "created"; id: AdvisorId; name?: string }
  | {
      kind: "official";
      post: OfficialPost;
      title: string;
      name: string;
      change: "appointed" | "resigned" | "dismissed" | "died" | "arrested" | "fled" | "retitled";
      /** The title the post had before it was renamed. */
      from?: string;
      /** Who removed them and why, for an arrest or a dismissal the government did not order (PersonFate.by, why). */
      by?: string;
      why?: string;
      cause?: Cause;
    }
  | { kind: "intrigue"; post: OfficialPost; deputy: string; target: string; goal: IntrigueGoal; event: "done" | "exposed" }
  /** A faction of the cabinet leaked to the press, an operation of its ministries with it; or a person's loyalty moved a step (engine/intrigue.ts). */
  | { kind: "cabinet"; event: "leak"; faction: string; by: string; operation?: string }
  | { kind: "cabinet"; event: "loyalty"; name: string; from: number; to: number }
  /** A person repressed by the state, or cleared by a later government (engine/repressions.ts). */
  | { kind: "case"; name: string; target: CaseTarget; title?: string; measure: RepressionMeasure; result: CaseResult | "rehabilitated"; by: CaseOrigin; martyr?: boolean; player?: boolean; /** Who carried it out, and why (RepressionCase). */ executor?: string; why?: string; cause?: Cause }
  /** A mass repression or crime and its toll (thousands), or what came of it later: a tribunal, an indictment abroad, a later government's condemnation. */
  | { kind: "crime"; crime: CrimeKind; by: string; who: Text; toll: number; moved?: number; held?: number; result: "done" | "ongoing" | "refused" | "stopped" | "tried" | "indicted" | "condemned"; origin: CaseOrigin; harsher?: boolean; condemned?: string[] }
  /** The leader orders the player, a minister of the security services, to repress someone; or how the player answered. */
  | { kind: "demand"; name: string; measure: RepressionMeasure | CrimeKind; by: string; history?: string; answer?: "obeyed" | "refused" | "ignored" }
  /**
   * A joint action with allies (engine/joint.ts): agreed or begun, offered to the player, turned down, carried out (an
   * offensive fought: `km` gained; a note answered: `yielded`), built (`gdp`: its yield to each member), or broken off.
   */
  | { kind: "joint"; id: string; type: JointKind; by?: string; members: string[]; change: "begun" | "offered" | "refused" | "done" | "built" | "ended"; target?: string; project?: ProjectKind; direction?: ResearchDirection; name?: Localized; reason?: JointReason; km?: number; yielded?: boolean; gdp?: number };

export type Verdict = "success" | "partial" | "failed";

/** The game master's judgement of one order. */
export interface OrderVerdict {
  /** 1-based position in the turn's orders. */
  n: number;
  result: Verdict;
  note: string;
  /** The ministry that carried it out, when the game master named one. */
  by?: AdvisorId;
  /** That ministry dragged its feet (engine/intrigue.ts): the engine marked the order down. */
  obstructed?: boolean;
}

export interface ChronicleEntry {
  turn: number;
  from: string;
  to: string;
  /** The hours the turn began and ended at, in a game that shows them (engine/calendar.ts showsHour). */
  hours?: [number, number];
  /** The language the turn was played in: what the game master wrote for it is in that language (engine/givenNames.ts). */
  lang?: Locale;
  orders: string[];
  /** How the turn's orders were to be carried out, by the order's text: what was kept from whom stays known. */
  orderMeta?: Record<string, OrderMeta>;
  verdicts?: OrderVerdict[];
  headline: string;
  narrative: string;
  events: GameEvent[];
  applied: AppliedChange[];
  /** Summits held in this period, shown before the report. */
  summits?: string[];
  /** What each ministry has to report on; the reports follow the turn. */
  briefs?: MinistryBrief[];
  /** Each ministry's report, as it arrives. */
  reports?: MinistryReport[];
  /** What each minister did on his own this turn (engine/ministers.ts); missing before ministers worked every turn. */
  routine?: RoutineAct[];
  /** The player's economy before and after the turn, for the report. */
  economy?: { before: EconomyFigures; after: EconomyFigures };
  /** The provinces whose holder or front the turn changed, as they stood before it (engine/history.ts). */
  borders?: Record<string, RegionBorder>;
  /** How each of the player's formations fought the turn, and what became of the orders to them (engine/formations.ts). */
  sectors?: SectorTurn[];
  /** The player's country's newspaper for the period and the secret report (engine/paper.ts); missing in turns written before it. */
  paper?: Paper;
}

/** The figures a turn report compares. */
export interface EconomyFigures {
  gdp: number;
  debt: number;
  reserves: number;
  troops: number;
  balance: number;
  /** People, thousands. */
  people?: number;
}

export type Stance = "agree" | "refuse" | "counter" | "neutral";

export interface DiplomacyMessage {
  from: "player" | "them";
  text: string;
  date: string;
  turn: number;
  stance?: Stance;
  /** One English sentence on what was agreed, for the next turn's prompt. */
  summary?: string;
  /** The role the player wrote in when not as the government: the movement's contacts abroad, a minister's own letters (engine/exile.ts). */
  as?: RoleKind;
}

/** What the engine cut or changed of the master's answer, and why: for the game's log and for the next turn's briefing (engine/briefing.ts). */
export interface Correction {
  turn: number;
  /** The stage whose answer it was, where the turn is played in stages. */
  stage?: string;
  /** The spot a decision named, when it was one. */
  spot?: string;
  /** The answer's field, for a cut that is no spot's (a transfer out of reach, a law). */
  field?: string;
  what: string;
  why: string;
}

export interface GameState {
  /** 2 = provinces. Version-1 saves (one region per country) are migrated on load. */
  schema: 2;
  /** The last numbered save migration this save has been through (engine/migrations.ts); none when missing. */
  migration?: number;
  id: string;
  /** What the engine's dice are cast from (engine/dice.ts): the id the game began with, kept by its copies. */
  seed?: string;
  /** The name the player gave this game; without one it goes by country and year. */
  title?: string;
  /** Free or historical, chosen when the game was created; free when missing. */
  mode?: GameMode;
  createdAt: string;
  updatedAt: string;
  /** The version of the game (constants/app.ts) that last wrote this save (lib/saves.ts writeSave); missing in one written before 1.0.9. */
  appVersion?: string;
  scenarioId: ScenarioId;
  /** The start chosen on the date's card (a week before it); the date's own day when missing, as every game before the choice. */
  variant?: StartVariant;
  player: string;
  date: string;
  /**
   * The hour of `date` the game stands at, 0–23, the player's capital's time; missing, midnight (every save from before turns
   * of hours). Turns shorter than a day move it (engine/calendar.ts advance).
   */
  hour?: number;
  /**
   * The day the game stands at is still open: a turn shorter than a day ended at its midnight, and the next turn takes the
   * day's dated events (engine/calendar.ts eventDays). Missing when it is not – after a day's turn or longer, at the start.
   */
  dayOpen?: true;
  turn: number;
  step: TimeStep;
  countries: Record<string, CountryState>;
  regions: Record<string, RegionState>;
  wars: War[];
  /** Foreign forces on a government's land with its consent (engine/garrisons.ts); missing in saves from before them. */
  garrisons?: Garrison[];
  /** Armies left standing on land that passed to a friendly government at a war's end, until they go home (engine/occupation.ts). */
  handovers?: Handover[];
  /**
   * How far a fleet that commands a neutral's waters holds its imports to its own needs, 0–1, by neutral: what it may
   * no longer pass on to a blockaded country (engine/seaTrade.ts rationNeutrals). Missing in saves from before it.
   */
  rationed?: Record<string, number>;
  alliances: Alliance[];
  chronicle: ChronicleEntry[];
  diplomacy: Record<string, DiplomacyMessage[]>;
  /** Conversations with the cabinet's ministers. */
  advice?: Partial<Record<AdvisorId, AdviceMessage[]>>;
  /** Orders written for the coming turn. */
  draft: string[];
  /** Orders in force every turn until the player removes them. */
  standing?: string[];
  /** How the drafted and standing orders are carried out, by the order's text (engine/orderMeta.ts). */
  orderMeta?: Record<string, OrderMeta>;
  /** What the player answered, before this turn went out, of the wars its orders would end (engine/warWord.ts). Gone once the turn is played. */
  warWord?: { turn: number; answers: WarAnswer[] };
  /** The player's orders to his formations for the coming turn (engine/formations.ts): the general staff decides how they are carried out. */
  armyOrders?: ArmyOrder[];
  /** The player's invitations to found a bloc, waiting for answers. */
  proposals?: Proposal[];
  /** The player's domestic politics, once the game master has described them. */
  politics?: Politics;
  /** Protests, strikes and riots against the player's government. */
  protests?: Protest[];
  /** Relations that are not normal, by pair "a|b" in alphabetical order (engine/envoys.ts); missing when all are. */
  envoys?: Record<string, Envoy>;
  /** How the player's delegation votes on the world body's resolutions about each aggressor, as the orders set it (engine/envoys.ts). */
  delegation?: Record<string, DelegationVote>;
  /** Aggressors on whose case the player's leader attends the world body's session in person this turn (engine/envoys.ts). */
  delegationInPerson?: string[];
  /** Set when the player's government has been overthrown. */
  defeat?: Defeat;
  /** The people of the player's government, once the game master has named them. */
  officials?: Official[];
  /** The ministries' deputies, named when the player first asks after a ministry's people (engine/deputies.ts). */
  deputies?: Deputy[];
  /** The government's private conversations with deputies, by deputy id. */
  deputyAdvice?: Record<string, AdviceMessage[]>;
  /** Short biographies of the leader and ministers, by person (engine/bios.ts) and language. */
  bios?: Record<string, Partial<Record<Locale, string>>>;
  /** The language the game began in: its start was written in it (engine/givenNames.ts). Missing in a save from before. */
  lang?: Locale;
  /**
   * The names the game master gave that the game keeps – parties, people, posts, wars, blocs – by the name as it was
   * written, in each language known: the one it was written in and those it was translated into (engine/givenNames.ts). Shown
   * through it, never rewritten: the save keeps the name as it was given.
   */
  names?: Record<string, Partial<Localized>>;
  /** The notes written with a biography, which its marks open, by person and language; missing in older saves. */
  bioNotes?: Record<string, Partial<Record<Locale, BioNote[]>>>;
  /** How people speak, by person (engine/speech.ts) and language: written once, for those who speak. */
  speechProfiles?: Record<string, Partial<Record<Locale, SpeechProfile>>>;
  /** The government's own plots inside its ministries, deputies against their chiefs. */
  intrigues?: Intrigue[];
  /** The government's moves in its own cabinet since the last turn: favours, reshuffles, purges (engine/intrigue.ts). */
  cabinet?: CabinetLog;
  /** On turns shorter than a week, when the moves made once a week were last made, by move (engine/intrigue.ts againAt). */
  cabinetWeek?: Record<string, { date: string; hour: number }>;
  /** Ministries closed, reopened and created by the government (engine/ministries.ts). */
  cabinetShape?: CabinetShape;
  /** The emblem the player chose for a party, by party id (engine/partyEmblems.ts); the others wear their camp's. */
  partyEmblems?: Record<string, PartyEmblemKey>;
  /** A picture the player brought for a party, painted in oil in the browser, as a small data URL (engine/partyEmblems.ts); it takes the emblem's place. */
  partyImages?: Record<string, string>;
  /** The colour the player chose for a party, #rrggbb, by party id (engine/partyEmblems.ts); the others keep the press's. */
  partyColours?: Record<string, string>;
  /** A photograph the player brought for a person – the leader – painted in oil in the browser, by the person's id and name (engine/partyEmblems.ts). */
  portraitImages?: Record<string, string>;
  /** The player's appointments since the last turn. */
  personnel?: Appointment[];
  /** Sanctions in force between governments. */
  sanctions?: Sanction[];
  /** The player's trade deals: in force, proposed, or turned down this turn. */
  deals?: TradeDeal[];
  /** What the player's government proclaims this turn: a new name, a map colour, renamed cities. */
  proclamation?: Proclamation;
  /** Cities renamed in play, by their English name on the map. */
  placeNames?: Record<string, Localized>;
  /** Laws and decrees the government put forward, decided or not. */
  bills?: Bill[];
  /** The budget the player set since the last turn. */
  budgetSet?: BudgetDecision;
  /** Standing tasks of the ministries. */
  directives?: Directive[];
  /** The ministers' own work every turn: who acts only on orders, and what they keep track of (engine/ministers.ts); missing until the first turn they work. */
  ministers?: MinistersState;
  summits?: Summit[];
  /** The plans of other governments, live and lately ended (engine/intentions.ts). */
  plans?: Plan[];
  /** What the engine cut of the last turn's decisions at the hot spots, with the reason, for this turn's briefing (engine/decisions.ts); missing when nothing was cut. */
  corrections?: Correction[];
  /** Acts of aggression and the world's answer to each, open and lately closed (engine/aggression.ts); missing in saves from before step 33. */
  aggressions?: Aggression[];
  /** Aid to countries at war, the lines open now (engine/aid.ts); missing in saves from before step 55. */
  aid?: Aid[];
  /**
   * The world's firsts made in this game: who made each breakthrough before anyone else, and when (engine/technology.ts).
   * What history had made before the game began is known to the world from its own day and is not listed.
   */
  inventions?: Record<string, { by: string; date: string }>;
  /** The world's memory: the game's major events, kept for every later answer (engine/annals.ts); read from the chronicle by save step 56. */
  annals?: Annal[];
  /** Prisoners of war, held now by their captors, during a war and after it until they are home (engine/captivity.ts); read from the wars' losses by save step 57. */
  captives?: Captives[];
  /** The player's government's last honours to the war's dead (engine/captivity.ts); missing until the first. */
  honours?: Honours;
  /** The colonies on their way to independence, and those already free (engine/colonies.ts); read from the map on the first turn they are missing (save step 45). */
  colonies?: Colony[];
  /** The states without recognition and who recognises them (engine/recognition.ts); missing, the date's from its data. */
  recognitions?: Recognition[];
  /** The unions of many nations and their republics' movements (engine/republics.ts); read from the map on the first turn they are missing. */
  unions?: UnionMovements[];
  /** The national movements inside states (engine/movements.ts); read from the date's data on the first turn they are missing. */
  movements?: NationalMovement[];
  /** How planned each economy is, 0–1, by its tag; a missing tag runs a market (engine/plan.ts). Read from the date's table while missing. */
  planned?: Record<string, number>;
  /** Party regimes freeing their plans by degrees, and since when (engine/plan.ts freeMarket, easePlans). */
  easing?: Record<string, string>;
  /** Common currencies a union's heirs keep at its end, the rouble zone (engine/zones.ts); missing, none. */
  zones?: CurrencyZone[];
  /** Fog of war: other countries are shown as the player's government knows them (engine/fog.ts). On for a new game, off for one begun before it. */
  fog?: boolean;
  /** The player's intelligence under fog of war: networks abroad and reports with their sources (engine/intel.ts); missing until the first turn played with fog. */
  intel?: IntelState;
  /** The player's research projects (engine/research.ts). */
  research?: Research;
  /** The space race: every country's programme and the launch sites built in play (engine/space.ts); missing in saves from before step 39. */
  space?: SpaceState;
  /** The Olympic Games and the World Cup: the calendar, hosts and votes, results, bans and boycotts (engine/sport.ts); missing in saves from before step 43. */
  sport?: SportState;
  /** Every country's power plants and the electricity they give (engine/energy.ts); missing in saves from before step 47 until it runs. */
  energy?: Record<string, PowerBook>;
  /** Every atomic programme, the arsenals and the strikes made (engine/atom.ts); missing in saves from before step 47 until it runs. */
  atom?: AtomState;
  /** Who the player is: the country's leader (when missing), the leader of its opposition, a minister or a general (engine/role.ts, engine/figures.ts). */
  role?: PlayerRole;
  /** What the turns did to each country's people that its figures today do not show, by country (engine/society.ts); missing in saves from before step 31. */
  society?: Record<string, SocietyTrack>;
  /** Repressions and mass crimes the engine carried out, the leader's orders to the player, history's course and the security organs' power (engine/repressions.ts); missing until the first. */
  repressions?: Repressions;
  /** The people out of play, the latest last (engine/fates.ts): none of them is given a post or a government again until freed. */
  fates?: PersonFate[];
  /** Those of them freed lately, the latest last (engine/fates.ts). */
  freed?: PersonFreed[];
  /** The cases the security service has opened that have not struck yet (engine/files.ts); missing until the first. */
  files?: CaseFile[];
  /** Joint actions with allies, the player's and those abroad: proposed, under way and lately ended (engine/joint.ts); missing in saves from before step 52 and until the first. */
  joint?: JointAction[];
  /** Civil wars, live and lately ended (engine/civilWar.ts); missing until the first. */
  civilWars?: CivilWar[];
}

/** A society's headline figures, kept as they were when its record began: shares in %, men aged 20–34 in thousands. */
export interface SocietyFigures {
  poor: number;
  rich: number;
  urban: number;
  literate: number;
  farm: number;
  industry: number;
  /** Under 15, %. */
  young: number;
  men: number;
}

/** What the game left on a country's people that its figures today do not show (engine/society.ts). */
export interface SocietyTrack {
  /** The player's country: its figures when the record began, the trend arrows' base. */
  start?: SocietyFigures;
  /** The player's country: real income per head the poverty line is anchored to, dollars of 2019 a year; it follows incomes over a generation. */
  anchor?: number;
  /** Points of farm and industry workers, townspeople and the literate that programmes, budgets and war moved beyond the drift with income. */
  shift?: Partial<Record<"farm" | "industry" | "urban" | "literate", number>>;
  /** People missing from each five-year age band (0–4 … 80+), thousands, men and women: killed in war or never born; `aged`, years since the bands last moved up one (they move every five). The old record, before a country's cohorts were kept. */
  gap?: { m: number[]; f: number[]; aged?: number };
  /**
   * The country's cohorts as the game made them, % of its people (engine/society.ts): men and women in each five-year
   * cohort as it stood at the last five-year step, `born` those born since, `aged` years since that step.
   */
  ages?: { m: number[]; f: number[]; born: [number, number]; aged: number };
  /**
   * What its births and deaths are read by, fitted on the history its record opened with: births per woman of 15–49 a
   * year per point of the fertility index, the span of life per point of the life index, men's span against women's,
   * the natural increase that history had, a share a year, and how far the land has come from the traditional family
   * (0–0.95, it does not go back).
   */
  vital?: { fert: number; life: number; men: number; ni0: number; dev: number };
  /** Its natural increase now against that history's, points a year: what the game's births and deaths add to the map's pace (engine/population.ts). */
  drift?: number;
  /** The player's country: how its society moved, a point a turn, thinned as it grows (engine/societyRecord.ts); from the first turn after step 50. */
  record?: SocietyPoint[];
  /** The player's country: its age pyramid when the record opened, men and women in each five-year band, % of the people. */
  first?: { m: number[]; f: number[] };
  /** The player's country: each class's share, mood and what it wants most, as the last turn left them (engine/classes.ts). */
  classes?: Partial<Record<SocialClass, ClassMood>>;
}

/** The classes of the people (engine/classes.ts): named by the era and the system, the same five. */
export const SOCIAL_CLASSES = ["workers", "peasants", "middle", "intelligentsia", "elites"] as const;
export type SocialClass = (typeof SOCIAL_CLASSES)[number];

/** What a class wants most: what hurts it most now, or its standing wish when nothing does. */
export const CLASS_WANTS = ["jobs", "wages", "prices", "goods", "bread", "welfare", "taxes", "peace", "freedom", "land", "order", "growth", "stability"] as const;
export type ClassWant = (typeof CLASS_WANTS)[number];

/** A class as the last turn left it: its share of the adults, %, its mood (0 angry – 50 neither – 100 content) and its want. */
export interface ClassMood {
  share: number;
  mood: number;
  /** What the mood moved past its whole points, carried to the next turn (classes.ts moveMoods). */
  rest?: number;
  want: ClassWant;
}

/**
 * A turn of the player's society, for the society tab's charts (engine/societyRecord.ts): levels at the turn's end and
 * what the turn cost. A point that stands for several turns once the record is thinned keeps the last one's levels and
 * the sum of their flows.
 */
export interface SocietyPoint {
  /** The date the turn ended. */
  d: string;
  /** People, thousands. */
  p: number;
  /** Births and deaths a year per thousand people. */
  b: number;
  m: number;
  /** Life expectancy at birth, years. */
  e: number;
  /** Literate and townspeople, %. */
  lit: number;
  urb: number;
  /** Real income per head, dollars of 2019 a year; inequality (Gini, 0–100); poor and rich, %. */
  inc: number;
  gini: number;
  poor: number;
  rich: number;
  /** Jobless, % of the workforce. */
  job: number;
  /** The people's provision overall and medicine, % of need. */
  pro: number;
  med: number;
  /** Heavy industry's share of industrial output, %. */
  hv: number;
  /** The classes' moods, in SOCIAL_CLASSES order. */
  mood?: number[];
  /** Over the turn, thousands: refugees who left and who came, people deported, soldiers killed, civilians dead, the dead of the state's crimes. */
  out?: number;
  in?: number;
  dep?: number;
  war?: number;
  civ?: number;
  crime?: number;
}

/** What a save list shows without loading the whole state. */
export interface SaveMeta {
  id: string;
  title?: string;
  scenarioId: ScenarioId;
  variant?: StartVariant;
  player: string;
  playerName: Text;
  date: string;
  /** The game's hour, in a game that shows it (engine/calendar.ts showsHour). */
  hour?: number;
  turn: number;
  updatedAt: string;
  /** The version of the game that wrote this copy (GameState.appVersion); missing when unknown – an older save, or a cloud copy newer than this device's. */
  version?: string;
  /** This device's own list only: what the cloud is known to hold of this copy (lib/cloudCopy.ts). */
  cloud?: {
    at?: string | null;
    sent?: string[];
    opened?: string;
    over?: { plain: string; packed: string; met?: true };
    plain?: string | null;
    line?: { from: string | null; turn: number; past: number[] };
    due?: string;
    after?: string[];
  };
}

export const TERRAINS = ["plains", "forest", "hills", "mountains", "desert", "tundra", "jungle", "wetlands"] as const;
export type Terrain = (typeof TERRAINS)[number];

export type TradeGood = "grain" | "oil" | "gas" | "coal" | "metals" | "uranium" | "arms";

/** What one side of a deal grants the other besides the goods and the money (engine/negotiation.ts). */
export const DEAL_CONDITIONS = ["recognition", "votes", "base", "alliance", "technology", "exclusivity"] as const;
export type DealConditionKind = (typeof DEAL_CONDITIONS)[number];
export interface DealCondition {
  kind: DealConditionKind;
  /** Who grants it: the player's government or the partner's. */
  by: "player" | "partner";
}

/** How the buyer pays: in money (the default), in a good of its own, or on credit (all of it once the deal has run). */
export const DEAL_PAYMENTS = ["money", "goods", "credit"] as const;
export type DealPayment = (typeof DEAL_PAYMENTS)[number];

/** Why a government takes a deal the way it does (engine/negotiation.ts). */
export const DEAL_REASONS = ["need", "spare", "ties", "alternatives", "noNeed", "noFunds", "treaty", "nothingSpare", "distrust", "rival", "sanctions", "war", "tension", "claims", "reputation", "price", "volume", "length", "payment", "credit", "conditions", "impossible", "patience", "fair", "signed", "relations"] as const;
export type DealReason = (typeof DEAL_REASONS)[number];

/** What cuts a deal's deliveries short. */
export const DEAL_BREACHES = ["blockade", "sanctions", "war", "shortage", "funds", "treaty"] as const;
export type DealBreach = (typeof DEAL_BREACHES)[number];

/** The terms of a trade deal, agreed or on the table. */
export interface DealTerms {
  /** $bn a year. */
  value: number;
  /** Price against the market, %. */
  premium: number;
  years: number;
  /** Money when missing. */
  pay?: DealPayment;
  /** Paid in goods: the good the buyer pays with. */
  payGood?: TradeGood;
  conditions?: DealCondition[];
}

/** One offer in a negotiation, and how the other side took it. */
export interface DealRound {
  by: "player" | "partner";
  terms: DealTerms;
  /** The partner's answer to the player's offer; the partner's own offers have none. */
  answer?: "accepted" | "countered" | "refused";
  /** Why the partner answered so, or what its counter moved. */
  reason?: DealReason;
  turn: number;
}

/** A contract of the player's government to sell or buy a good (engine/deals.ts); its talks are in engine/negotiation.ts. */
export interface TradeDeal extends DealTerms {
  id: string;
  partner: string;
  good: TradeGood;
  /** The player sells to the partner, or buys from it. */
  side: "sell" | "buy";
  since: string;
  until: string;
  /** "proposed": on the table, the talks still open. */
  status: "active" | "proposed" | "declined" | "ended" | "broken";
  /** Signed from the market's offers, or proposed by the player. */
  origin: "offer" | "player";
  /** The turn it was signed, proposed or turned down. */
  turn: number;
  note?: string;
  /** The offers each side made, oldest first: the talks that made the deal, or the talks under way. */
  rounds?: DealRound[];
  /** A deal in force the player has reopened: the terms on the table are the last round's; the deal stands as it was meanwhile. */
  talking?: boolean;
  /** Delivered short last turn: by what, the side that could not deliver, the share that arrived, and for how many turns running. */
  strain?: { cause: DealBreach; by: "player" | "partner"; share: number; turns: number };
  /** On credit: what the buyer owes the seller so far, $bn, paid when the deal has run its term. */
  owed?: number;
  /** The parts of `owed` that fall due before the deal ends, $bn and day: what it owed when it was reopened keeps its old day. */
  dues?: { sum: number; on: string }[];
  /** The alliance the deal's terms founded; it ends with the deal. */
  alliance?: string;
}

/** One province as the map file describes it. */
export interface MapRegion {
  id: string;
  /** English (or local, in Latin script) name. */
  name: string;
  ru?: string;
  uk?: string;
  /** The historical polygon of this era the province lies in. */
  hist: string;
  /** Raw owner slug of that polygon, before the scenario's corrections. */
  owner: string;
  /** Modern country code (Natural Earth adm0_a3). */
  adm0: string;
  terrain: Terrain;
  /** 0–100. */
  fertility: number;
  /** km². */
  area: number;
  /** The centre, [longitude, latitude] to a tenth of a degree. */
  at?: [number, number];
  coastal: boolean;
  /** The largest city, in English. */
  city?: string;
  /** Its names in Russian and Ukrainian, put on when the map is loaded with its cities (engine/towns.ts nameCities). */
  cityRu?: string;
  cityUk?: string;
  /**
   * The cities of public/maps/cities.json that lie in it, biggest first: their names in the three languages and their
   * people today, thousands. Put on when the map is loaded with its cities (engine/towns.ts nameCities).
   */
  cities?: { n: string; ru?: string; uk?: string; pop: number }[];
  /** Strategic resources with their output over the years (see engine/resources.ts). */
  res?: ResourceEntry[];
  /** Major rivers through the province, most important first, in English. */
  rv?: string[];
  /** People on the scenario's start date, in thousands. */
  pop?: number;
  /** Natural growth of its people in the era, % a year (the country's historical pace). */
  gr?: number;
  /** Kilometres of main railway on the start date (Natural Earth's network: an index, not a census). */
  rail?: number;
  /** GDP per person of the modern country in 2019, US dollars: the base of the starting economy. */
  inc?: number;
  /** On a finer map (engine/refine.ts): the standard map's province this one lies in, where its id differs. */
  was?: string;
}

/** Map data the prompt and the engine look provinces up in. */
export interface MapIndex {
  regions: Record<string, MapRegion>;
  neighbors: Record<string, string[]>;
  /** The points of each coastal province's shore (engine/provinces.ts seaGapKm); missing for an index built by hand. */
  coasts?: Record<string, [number, number][]>;
  /**
   * The sea as a fleet sails it (engine/provinces.ts seaRouteKm); missing for an index built by hand: every shore's lines,
   * point to point, for whether a course crosses land; each province's coast of the sea, not of a lake; and the provinces
   * next to each other along those coasts.
   */
  sea?: { lines: [number, number][][]; shores: Record<string, [number, number][]>; along: Record<string, string[]> };
  /** The towns of a province, biggest first (engine/towns.ts); where the server has loaded them. */
  towns?: (province: string) => Town[];
}
