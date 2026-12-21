import { regimeAtStart } from "./abroad";
import { colonialOf, colonyLand, ownShares } from "./colonialLand";
import { loseSoldiers, menOf, menTotal, trainedClasses, trainingQuality, volunteerArmy, WOUNDED_LOST } from "./army";
import { baseLevel, combatPower } from "./arsenal";
import { captivityWeight } from "./captivity";
import { bombRange, FED, STARVING } from "./civilians";
import { addDays, yearOf, yearsPassed } from "./calendar";
import { byYear } from "./doctrine";
import { commandOf } from "./command";
import { capitalOf, capitalsOf } from "./capitals";
import { STEP_YEARS } from "./economy";
import { revancheOf, SCAR, scarOf } from "./generations";
import { airUnits, improvisedLift, levelOf, LIFT_MONTHS, liftShare, seaLifter, seaPower, shippingLift } from "./forces";
import { regimeKindOf } from "./parliament";
import { gripOf } from "./partyLife";
import { landOwners } from "./occupation";
import { peopleIn } from "./population";
import { distanceKm, islandOf, neighboursOf, seaGapKm, seaReach, seaRouteKm, seaStraight, STRAIT_KM } from "./provinces";
import { roll } from "./dice";
import { liveGarrisons } from "./garrisons";
import { alliesOf, landHolders, powers, tieOf, warBetween } from "./relations";
import type { GameState, MapIndex, MapRegion, RegimeKind, RegionState, Resistance, ScenarioId, Terrain, War } from "./types";
import { clamp, round2 } from "./num";
import { BROKEN } from "./will";
export { BROKEN };

/**
 * Wars need means. Numbers of soldiers and guns (engine/arsenal.ts) say what
 * an army is; these say what it can do with them:
 *
 * - readiness: a peacetime army cannot strike at full weight in its first
 *   week. The side that chose the moment starts mobilised, the side it
 *   attacked starts with what stood ready, and both reach full weight over
 *   the era's mobilisation; career soldiers are ready sooner than reservists.
 * - reach: strength falls with distance from home. Over land, past a
 *   thousand kilometres of road and rail; across a sea, an army also needs
 *   ships to carry and keep it and a sea it can cross. A small far-away
 *   country cannot conquer a large one.
 * - will to fight: support for the war at home – it matters most where votes
 *   count, and an invaded people rallies to the war whatever it thinks of
 *   the government – the enemy on the country's own soil, most of the country
 *   lost, and the war-weariness that losses against the population and the
 *   years of war bring. An army fights at full weight only with the will.
 * - resistance: occupied land whose people are not the occupier's breeds
 *   partisans. They tie down troops, kill soldiers and cut supply near the
 *   front. Hostility depends on whose people they are, who occupies them and
 *   how near the fighting is; acceptance builds only after a peace, over
 *   years.
 * - settling: taking a capital is not winning. A war ends by terms; a side
 *   whose will has broken seeks them.
 *
 * The fronts (engine/fronts.ts) weigh each side's strength by these, the
 * war-plan decision (engine/intentions.ts) consults the planner's means, and
 * the turn moves resistance, the partisans' toll, weariness's hold on support
 * and the terms a broken side seeks (applyWarMeans). Everything is pure and
 * deterministic: the dice are seeded by the game, the turn and what is cast.
 */

const round = (v: number) => Math.round(v);
const YEAR_MS = 365.25 * 86400000;
const yearsFrom = (from: string, to: string) => Math.max(0, (Date.parse(to) - Date.parse(from)) / YEAR_MS);
const addMonths = (date: string, months: number) => new Date(Date.parse(date) + (months / 12) * YEAR_MS).toISOString().slice(0, 10);

/** Months an army of each era takes to bring its reserves up to full weight. */
export const MOBILISE_MONTHS: Record<ScenarioId, number> = { "1914": 1, "1933": 1.5, "1939": 1.5, "1950": 2.5, "1957": 2.5, "1964": 2.5, "1973": 2.5, "1979": 2.5, "1991": 3, "1999": 3, "2014": 3, "2022": 3.5 };

/** Readiness on the day a war begins: for the side that chose the moment, a country that entered it later, and the side attacked. */
const READY_START = { struck: 0.75, joined: 0.65, attacked: 0.5 } as const;
/** What career soldiers add to readiness on the first day, at an all-career army. */
const READY_PRO = 0.2;

/** What a state that does not ask its people can make them bear. */
const WILL_FORCED = 60;
/** The enemy on the country's own soil: the will it adds, and the support for the war an invaded people rallies to at the least. */
const HOME_SOIL = 10;
const RALLY = 70;
/** How hard losses weigh on each kind of government. */
const LOSS_SENSE: Record<RegimeKind, number> = { democracy: 1.25, limited: 1, party: 0.7, autocracy: 0.75, military: 0.85 };

/** Kilometres from home before reach falls over land, and the distance over which it then halves again. Unsourced – see docs/todo.md, transport reach. */
const LAND_FREE = 1000;
const LAND_SPAN = 3000;
/** Across a sea: the most an expedition can bring, and the distance that halves it. Unsourced – see docs/todo.md, transport reach. */
const SEA_MAX = 0.6;
export const SEA_SPAN = 2000;
/**
 * A strait an army crosses as it would a river, on improvised craft: as wide as the crossings that were made, in map
 * kilometres, shore to shore – the map's coasts are coarser than the narrows, so a narrow strait reads some kilometres to
 * some tens wider than it is (by real narrows instead: docs/todo.md). On the map Messina is 5.8 km (3.1 km at its narrowest; Operation Baytown, 3 September
 * 1943, en.wikipedia.org/wiki/Strait_of_Messina), Kerch 13.3 km (3.1–4.5 km at the narrows; the Kerch–Eltigen landings of
 * November 1943, en.wikipedia.org/wiki/Kerch_Strait), the Qiongzhou Strait 24.3 km (about 11 nautical miles at its
 * narrowest), crossed by the PLA on some 2,000 junks in March–April 1950 (en.wikipedia.org/wiki/Battle_of_Hainan_Island;
 * all read 12 December 2026), and the Kanmon Strait between Honshu and Kyushu, under a kilometre, 25.5 km. The Strait of
 * Dover, 33.0 km on the map, is not one: Sea Lion's barges for it were judged unworkable, and it is crossed only by
 * lift. The bound lies between the two, past the map's widest narrows and short of Dover.
 */
export const STRAIT_LINK_KM = 30;
/** The sea past which an enemy fleet in the way hinders a landing in full: across a narrow strait guns and aircraft cover the boats. */
const HINDER_KM = 40;
/**
 * The most soldiers that can fight in a province, thousands for each kilometre of its breadth (the root of its area), by
 * era: the density armies fought at under the firepower of their day. Lawrence's division-level engagements give 2,992
 * men a kilometre of front in the Second World War, as Dupuy's dispersion factor of 3,000 does, and the First World War
 * denser by a little over 1.5 to 1 (C. A. Lawrence, "The Effects of Dispersion on Combat", dupuyinstitute.org,
 * 2017-10-18); at the end of the Cold War an infantryman covered 50,000 m² against the Second World War's 27,500
 * (en.wikipedia.org/wiki/Troop_density, oldid 1351135757), 0.55 of its density; Ukraine in 2022, 200,000 men on 1,105 km,
 * 181 a kilometre (Lawrence, "Density of Deployment in Ukraine", dupuyinstitute.org, 2022-06-23). Between those years the
 * figure runs straight from one to the next [interpolated]. What stands past it fights as depth (engine/fronts.ts
 * `fitted`, `sustained`): the corps behind the line, fed into the fight as far as the line it attacks has no trench system.
 */
const FRONTAGE: [number, number][] = [
  [1914, 1.5 * 2.992],
  [1918.9, 1.5 * 2.992],
  [1939, 2.992],
  [1945.5, 2.992],
  [1990, 0.55 * 2.992],
  [2022, 0.181],
];
/** The soldiers, thousands, a kilometre of front holds in a year (FRONTAGE). */
export const frontageAt = (year: number) => byYear(FRONTAGE, year);
/** How many provinces into the enemy's land an army fighting its way forward from its own still counts as linked by land. Unsourced – see docs/todo.md, transport reach. */
const LINK_HOPS = 3;
/** An army cut off inland, with no road home and no coast. */
const CUT_OFF = 0.3;
/**
 * The road a month, km, an army sent to a theatre it holds no front in covers by land (`arrived`), and a base's soldiers
 * from the port they land at to the front (engine/fronts.ts): Task Force Smith left Pusan by train on 1 July 1950 and stood
 * north of Osan, some 350 km on, by the 5th (Appleman, South to the Naktong, ch. V) – of that order [est.].
 */
export const DEPLOY_KM = 4000;
/**
 * Days from the order to sail to the first troopships sailing, and the km a convoy of them sails a day: on 2 April 1982
 * the Royal Navy was ordered to make its carriers ready to sail, RFA Stromness left Portsmouth with 358 Royal Marines on
 * 7 April and reached Ascension, 3,700 nautical miles (6,900 km) on, on the 17th – 690 km a day, some 15.5 knots
 * (en.wikipedia.org/wiki/British_logistics_in_the_Falklands_War, oldid 1390050971).
 */
export const EMBARK_DAYS = 5;
export const CONVOY_KM_DAY = 690;
/** Months an expedition takes from the order to its first landing `km` from home: embarking and the voyage (EMBARK_DAYS, CONVOY_KM_DAY). */
export const transitMonths = (km: number): number => (EMBARK_DAYS + Math.max(0, km) / CONVOY_KM_DAY) / (365.25 / 12);
/**
 * The combat radius of the era's main fighter-bomber, km, by year: how far from its airfields a country's fighters and
 * attack planes fight (`airReach`). The specifications' combat range where they give one; where they give only the range,
 * the Bf 109E's own ratio, 300 km of radius on 660 km of range on internal fuel. Sopwith Camel F.1, range 480 km; Bf 109E,
 * radius 300 km; P-47D-40, range 1,660 km; F-105D, combat range 1,252 km; F-4E, 680 km; F-16C Block 50/52, 546 km on a
 * hi-lo-hi mission with four 1,000 lb bombs (en.wikipedia.org/wiki/Sopwith_Camel, /Messerschmitt_Bf_109,
 * /Republic_P-47_Thunderbolt, /Republic_F-105_Thunderchief, /McDonnell_Douglas_F-4_Phantom_II,
 * /General_Dynamics_F-16_Fighting_Falcon, specifications, read 11 December 2026). The F-80C of 1950 from its use in Korea:
 * with rockets and two 165-gallon tip tanks some 225 miles (362 km) flown above 15,000 feet, far less down low, 100 miles
 * with two 1,000 lb bombs in place of the tanks (the USAF's history of the air war in Korea, govinfo.gov
 * GOVPUB-D301-PURL-LPS47817, read through a search engine's extract on 11 December 2026). The F-80Cs of Itazuke reached
 * Seoul, 310 miles (500 km) away, with little time to search for targets (Bingham, "The U.S. Air Force and Army in Korea",
 * Joint Force Quarterly 91, ndupress.ndu.edu, 5 November 2018). The 1941 point is Japan's A6M2 Zero: its action radius
 * was "in excess of 420 miles" (676 km) after a 420-mile raid from Hankow on Chungking in 1940, and 500 miles by late
 * October 1941 with trained cruise control, against the Japanese Army fighters' "less than 300 miles" (Shimada, "Japanese
 * Naval Air Operations in the Philippines Invasion", USNI Proceedings, January 1955, read 12 December 2026).
 */
const TACTICAL_RADIUS: [number, number][] = [
  [1918, 218],
  [1940, 300],
  [1941, 680],
  [1944, 755],
  [1950, 362],
  [1965, 1252],
  [1973, 680],
  [1991, 546],
];
export const tacticalRadius = (year: number) => byYear(TACTICAL_RADIUS, year);
/**
 * The part of its era's mobilisation (MOBILISE_MONTHS) an army takes to stand concentrated – its field armies in place,
 * the reserves still coming in – before what it sends to a theatre it holds no front in sets out (`arrived`). Britain's I
 * and II Corps embarked on 15 August 1914, eleven days after its declaration of war, and stood at Mons on the 22nd;
 * France's Fifth Army, mobilised from 2 August, fought on the Sambre from the 21st
 * (en.wikipedia.org/wiki/British_Expeditionary_Force_(World_War_I), /Battle_of_Charleroi): half the month 1914's reserves
 * took, and the road there.
 */
const CONCENTRATE = 0.5;

/** A defender's strength in its own land: local knowledge, short supply, its people behind it. */
export const HOME_EDGE = 1.15;

/** Hostility of a people to an occupier at war with their country, 0–100, before how it occupies. */
const HOSTILITY = 70;
/** What is left of hostility where most of the holder's own people live in the same country of today: a civil war, a divided nation. */
const KIN = 0.5;
/** How the occupation goes, by the occupier's kind of government. */
const OCCUPIER: Record<RegimeKind, number> = { democracy: 0.75, limited: 0.95, party: 1.1, autocracy: 1.15, military: 1.1 };
/** Years of peace over which a people comes to accept its new rulers (to about two thirds). */
const ACCEPTANCE_YEARS = 8;
/** Where resistance starts in a province just taken, against where hostility heads: partisans organise over months. */
const ORGANISING = 0.1;
/** Half-lives of resistance, years: it organises in months and dies down over years. */
const RISE = 0.5;
const FALL = 2;
/** Soldiers a thousand people in full revolt tie down: about the twenty a thousand that keeping order against an insurgency takes. */
const GARRISON = 0.02;
/** The most of an army its occupations can tie down. */
const MAX_TIED = 0.5;
/** Partisans kill this share of the garrison a year, and wound twice as many. */
const PARTISAN_TOLL = 0.04;
/** Cover for partisans, by terrain. */
const COVER: Record<Terrain, number> = { plains: 1, desert: 0.8, hills: 1.2, forest: 1.3, tundra: 0.8, wetlands: 1.3, jungle: 1.5, mountains: 1.5 };
/** A provisional government's people resist it this much at no acceptance, and less as they accept it: at full acceptance a fifth of it. */
const PUPPET = 1.2;
/**
 * Below this share of the means it needs, an attacker fights for a border, not a country [est.: no source sets it; it
 * gates the treaty calls and the blocs through intentions.ts canStrike, docs/todo.md "The lift gates"].
 */
export const LIMITED = 0.6;
/**
 * What hunger takes of the will to fight at the worst, its people's food fallen to starving (engine/civilians.ts FED,
 * STARVING), whatever the government [est.]: Germany's Turnip Winter of 1916–17 on rations near 1,000 kcal and the strikes
 * of January 1918 came before its armistice, and Petrograd's bread queues began the February Revolution of 1917
 * (en.wikipedia.org/wiki/Turnip_Winter, /February_Revolution). Leningrad starved and held: a people rallied to its
 * defence starts higher (RALLY, HOME_SOIL).
 */
const HUNGER = 0.6;
/**
 * The will an ally's peace takes from those it leaves fighting, were it all of their side's soldiers, fading over a year
 * [est.]: Bulgaria signed at Salonica on 29 September 1918, the day Ludendorff and Hindenburg told the Kaiser at Spa that
 * the war was lost; the Ottomans signed on 30 October, Austria-Hungary on 3 November and Germany on the 11th
 * (en.wikipedia.org/wiki/Armistice_of_Salonica, /Armistice_of_Villa_Giusti).
 */
const ALLY_GONE = 45;
const SEEK_TERMS = 1.5;

type MeansState = Pick<GameState, "countries" | "regions" | "wars" | "date"> &
  Partial<Pick<GameState, "chronicle" | "scenarioId" | "player" | "politics" | "alliances" | "step" | "captives" | "civilWars" | "garrisons">>;

/** The wars a country fights, a truce or not. */
const warsOf = (state: Pick<GameState, "wars">, tag: string) => state.wars.filter((w) => w.attackers.includes(tag) || w.defenders.includes(tag));

/** When each country entered each war, by the chronicle's record ("war:country" → the period it entered in); one pass over the chronicle. */
export function entryDates(state: Partial<Pick<GameState, "chronicle" | "wars">>): Map<string, string> {
  const out = new Map<string, string>();
  for (const e of state.chronicle ?? []) for (const c of e.applied) if (c.kind === "enter") out.set(`${c.war}:${c.country}`, e.from);
  // The war's own record dates the entry to its day, and in the turn it is made too, before the chronicle has it (War.entered).
  for (const w of state.wars ?? []) for (const [tag, day] of Object.entries(w.entered ?? {})) out.set(`${w.id}:${tag}`, day);
  return out;
}

/** The day a country went to war in one war: the war's start, or the period it entered it. */
function enteredOn(war: War, tag: string, entries: Map<string, string>): string {
  const d = entries.get(`${war.id}:${tag}`);
  return d && d > war.since ? d : war.since;
}

/**
 * The day of its mobilisation on which a country of 1939 had the formations for an offensive: France's convention set its
 * full assault for "the 15th day of the mobilisation (that is on 16 September)", its covering forces probing the Saar
 * from the 7th (en.wikipedia.org/wiki/Saar_Offensive, oldid 1370826525). Other eras by their mobilisation (MOBILISE_MONTHS).
 */
const OFFENSIVE_DAY_1939 = 15;

/**
 * The day a country that went to war for an ally – joining a war under way, or declaring with its mobilisation begun only
 * as the war began – has its offensive formations: OFFENSIVE_DAY_1939 of its era's mobilisation from its first call-up
 * (its order, or the first war it still fights with an enemy's land to fight on, as `readiness` reads it: an army at war
 * elsewhere stands mobilised already). Before it only its covering forces stand at the front (engine/formations.ts lets
 * them probe the enemy's land). None for a country that began the war or was attacked at its start: the one prepared its
 * blow, the other fights at home with what stood ready.
 */
export function offensiveDay(state: Pick<GameState, "countries" | "wars"> & Partial<Pick<GameState, "chronicle" | "scenarioId">>, tag: string, war: War, entries = entryDates(state)): string | undefined {
  if (!joinedLate(state, tag, war, entries)) return undefined;
  const era = state.scenarioId ?? "2022";
  return addDays(calledUp(state, tag, war, entries), Math.round((OFFENSIVE_DAY_1939 * MOBILISE_MONTHS[era]) / MOBILISE_MONTHS["1939"]));
}

/**
 * The day a country began to mobilise before a war: the general mobilisation it ordered (CountryState.mobilising) or the
 * call-up it began at no war against a belligerent at its door (Economy.calledSince, armed neutrality), the earlier.
 */
function mobilisedOn(state: Pick<GameState, "countries">, tag: string): string | undefined {
  const c = state.countries[tag];
  const a = c?.mobilising;
  const b = c?.economy?.calledSince;
  return a && b ? (a < b ? a : b) : (a ?? b);
}

/**
 * Whether a country went to war for an ally – joining a war under way, or declaring with its mobilisation begun only as the
 * war began – rather than beginning it or being attacked at its start (`offensiveDay`).
 */
function joinedLate(state: Pick<GameState, "countries">, tag: string, war: War, entries: Map<string, string>): boolean {
  const since = enteredOn(war, tag, entries);
  const ordered = mobilisedOn(state, tag);
  return since > war.since || (war.attackers[0] !== tag && war.defenders[0] !== tag && ordered !== undefined && ordered >= war.since);
}

/**
 * The day a country's army began to mobilise for a war: its order, its entry into the war, or its entry into the first war
 * it still fights with an enemy's land to fight on, whichever came first – an army at war elsewhere stands mobilised already.
 */
function calledUp(state: Pick<GameState, "countries" | "wars">, tag: string, war: War, entries: Map<string, string>): string {
  const since = enteredOn(war, tag, entries);
  const ordered = mobilisedOn(state, tag);
  let from = ordered && ordered < since ? ordered : since;
  for (const w of warsOf(state, tag)) {
    const enemies = w.attackers.includes(tag) ? w.defenders : w.attackers;
    if (enemies.length && enemies.every((e) => state.countries[e]?.exile)) continue;
    const s = enteredOn(w, tag, entries);
    if (s < from) from = s;
  }
  return from;
}

/**
 * What the means read off the state, once for a pass over many countries:
 * when each country entered its wars, each country's own people and the
 * share of them under an enemy's hold, who has the enemy on its soil, and
 * each holder's provinces in revolt.
 */
export interface Reading {
  entries: Map<string, string>;
  /** Each owner's people and the share of them in enemy hands: of all its land, and of its home land (`home`, its colonies aside). */
  people: Map<string, { people: number; lost: number; home: number }>;
  invaded: Set<string>;
  revolts: Map<string, { provinces: number; need: number; levels: number }>;
  /** Each country's people won from its enemies and lost to them in the last COURSE_YEARS (the chronicle's occupations), fading with age. */
  front?: Map<string, { won: number; lost: number }>;
  /** The countries at war whose capital an enemy holds (engine/capitals.ts), where the map places their capitals. */
  seatLost?: Set<string>;
  /** The countries at war whose own soil borders land an enemy holds, where the map's neighbours are known (`wartimeLaw`). */
  landFront?: Set<string>;
}

export function readState(state: Pick<GameState, "regions" | "wars"> & Partial<Pick<GameState, "chronicle" | "colonies" | "civilWars" | "countries" | "date">>, map?: Record<string, MapRegion> | null): Reading {
  // A colonial war is fought on the colony's land: the metropole is not invaded by it. Its own soil is where its own people
  // live (engine/colonialLand.ts ownShares): an enemy in a colony of foreign people does not invade it – Togo, taken in
  // August 1914, rallied no German to the war – and a settler colony's people count as its home people by the settlers' share.
  const colonial = colonialOf(state, map);
  const own = ownShares(state, map);
  const foes = new Map<string, Set<string>>();
  for (const w of state.wars) {
    if (w.truce || colonial.wars.has(w.id)) continue;
    for (const [mine, theirs] of [
      [w.attackers, w.defenders],
      [w.defenders, w.attackers],
    ]) {
      for (const t of mine) {
        const set = foes.get(t) ?? new Set<string>();
        theirs.forEach((x) => set.add(x));
        foes.set(t, set);
      }
    }
  }
  const tally = new Map<string, { people: number; lost: number; provinces: number; taken: number; homePeople: number; homeLost: number }>();
  const invaded = new Set<string>();
  // A holder that owns no land has its base for its soil (engine/occupation.ts landOwners): the enemy fighting in it invades it.
  const landed = landOwners(state.regions);
  // A people does not rally to its government against its own rising: the rebels of a rising, a revolution or a coup on
  // the country's soil, with no land of their own, are no invader – Syria's conscripts melted away before HTS in December
  // 2024 as Afghanistan's did before the Taliban in 2021. A nation's secession is a war of nations, and rallies both.
  const uprising = new Map<string, Set<string>>();
  for (const c of state.civilWars ?? []) {
    const war = !c.end && c.how !== "secession" ? state.wars.find((w) => w.id === c.war) : undefined;
    if (!war) continue;
    const theirs = war.attackers.includes(c.of) ? war.defenders : war.attackers;
    const set = uprising.get(c.of) ?? new Set<string>();
    for (const t of theirs) if (!landed.has(t)) set.add(t);
    uprising.set(c.of, set);
  }
  const invader = (owner: string, foe: string | undefined) => foe !== undefined && Boolean(foes.get(owner)?.has(foe)) && !uprising.get(owner)?.has(foe);
  const revolts = new Map<string, { provinces: number; need: number; levels: number }>();
  const near = map ? neighboursOf(map) : undefined;
  const landFront = new Set<string>();
  for (const [id, r] of Object.entries(state.regions)) {
    const n = peopleIn(r, map?.[id]);
    const t = tally.get(r.owner) ?? { people: 0, lost: 0, provinces: 0, taken: 0, homePeople: 0, homeLost: 0 };
    t.people += n;
    t.provinces += 1;
    const home = own(id);
    t.homePeople += n * home;
    if (r.controller !== r.owner) {
      t.lost += n;
      t.taken += 1;
      t.homeLost += n * home;
    }
    tally.set(r.owner, t);
    if (home > 0 && (invader(r.owner, r.controller) || invader(r.owner, r.contested))) invaded.add(r.owner);
    if (r.contested !== undefined && !landed.has(r.controller) && foes.get(r.controller)?.has(r.contested)) invaded.add(r.controller);
    // Its own soil beside land an enemy holds: a war with a neighbour by land.
    if (home > 0 && near && !landFront.has(r.owner) && (near[id] ?? []).some((n) => invader(r.owner, state.regions[n]?.controller))) landFront.add(r.owner);
    if (r.resistance && r.resistance.level >= 1) {
      const v = revolts.get(r.controller) ?? { provinces: 0, need: 0, levels: 0 };
      v.provinces += 1;
      v.levels += r.resistance.level;
      v.need += revolt(r, map?.[id]) * GARRISON;
      revolts.set(r.controller, v);
    }
  }
  // A movement that governs land it does not own (the Houthis' Yemen) defends it as its soil while a front runs through it – a
  // province it holds contested by a foe, above – or along it: a province it holds beside one a foe holds or contests, where the
  // map's neighbours are known. Not only while the enemy stands inside: a game of 2022 halved the Houthis' will the month
  // none of their provinces was contested any more, with the Saudi and government lines still on their borders.
  if (near) {
    const stands = (foe: Set<string>, id: string) => {
      const q = state.regions[id];
      return q !== undefined && (foe.has(q.controller) || (q.contested !== undefined && foe.has(q.contested)));
    };
    for (const [id, r] of Object.entries(state.regions)) {
      if (landed.has(r.controller) || invaded.has(r.controller)) continue;
      const foe = foes.get(r.controller);
      if (foe && (near[id] ?? []).some((n) => stands(foe, n))) invaded.add(r.controller);
    }
  }
  const people = new Map(
    [...tally].map(([tag, t]) => {
      const lost = t.people > 0 ? t.lost / t.people : t.provinces ? t.taken / t.provinces : 0;
      return [tag, { people: t.people, lost, home: t.homePeople > 0 ? t.homeLost / t.homePeople : lost }] as const;
    }),
  );
  // The ground won and lost in the last COURSE_YEARS: the chronicle's occupations between enemies, the people of each
  // province as they are now, the older fading as an ally's peace does (`alliesGone`).
  const front = new Map<string, { won: number; lost: number }>();
  const chronicle = state.chronicle ?? [];
  const at = (tag: string) => front.get(tag) ?? (front.set(tag, { won: 0, lost: 0 }).get(tag) as { won: number; lost: number });
  for (let i = chronicle.length - 1; state.date !== undefined && i >= 0; i--) {
    const fade = 1 - yearsFrom(chronicle[i].from, state.date) / COURSE_YEARS;
    if (fade <= 0) break;
    for (const c of chronicle[i].applied) {
      if (c.kind !== "occupy" || !foes.get(c.from)?.has(c.to)) continue;
      const n = fade * peopleIn(state.regions[c.region], map?.[c.region]);
      at(c.to).won += n;
      at(c.from).lost += n;
    }
  }
  // Only with the map: without it the capital cannot be told from any other province (capitals.ts falls back on output,
  // and the state keeps no people of its own on a province).
  const seatLost = new Set<string>();
  if (map) for (const [tag, seat] of capitalsOf(state, foes.keys(), map)) {
    const r = seat.id ? state.regions[seat.id] : undefined;
    if (r && foes.get(tag)?.has(r.controller)) seatLost.add(tag);
  }
  return { entries: entryDates(state), people, invaded, revolts, front, seatLost, landFront };
}

/** How a country is governed: the player's by the regime the game master described, the rest by the engine's politics abroad. */
export function regimeOf(state: Pick<GameState, "countries"> & Partial<Pick<GameState, "player" | "politics" | "scenarioId">>, tag: string): RegimeKind {
  if (tag === state.player && state.scenarioId) return regimeKindOf(state as Pick<GameState, "politics" | "scenarioId" | "player">);
  return state.countries[tag]?.domestic?.regime ?? (state.scenarioId ? regimeAtStart(state.scenarioId, tag) : "limited");
}

/** The share of career soldiers in a country's army. */
function proShare(state: MeansState, tag: string): number {
  const men = menOf(state, state.countries[tag]);
  const total = menTotal(men);
  return total > 0 ? men.pro / total : 0.2;
}

/**
 * How ready a country's army is to fight at full weight, 0–1: by how long it
 * has been at war, whether it chose the moment, its career soldiers and the
 * era's mobilisation. A country at peace is as ready as an army attacked
 * today, unless it has ordered a general mobilisation: that counts from its
 * day. `ahead` reads it some months on (the middle of a turn).
 *
 * The climb from the first day's readiness to full weight is the reserves
 * coming in (MOBILISE_MONTHS), so it goes only as far as the reserves and the
 * cadres it has (`fill`): the career soldiers' share, or the share of a full
 * conscription's classes it has trained (engine/army.ts trainedClasses),
 * whichever is more. South Korea's army of 98,000, conscripting since August
 * 1949, had no trained classes behind it in June 1950: 44,000 of it were gone
 * in the first week and no reserves filled it (Appleman, South to the
 * Naktong, North to the Yalu, CMH 1961, ch. III).
 */
export function readiness(state: MeansState, tag: string, reading?: Pick<Reading, "entries">, ahead = 0): number {
  const era = state.scenarioId ?? "2022";
  const entries = reading?.entries ?? entryDates(state);
  const career = proShare(state, tag);
  const pro = READY_PRO * career;
  const at = ahead ? addMonths(state.date, ahead) : state.date;
  const year = yearOf(at);
  const full = state as Partial<GameState>;
  const fill = Math.max(career, volunteerArmy(tag, year, full.player === tag ? full.politics?.laws : undefined) ? 0 : trainedClasses(tag, year));
  // A general mobilisation ordered before the war (CountryState.mobilising), or a neutral's call-up against a belligerent at
  // its door (Economy.calledSince), brings the reserves in from its day, war or not.
  const ordered = mobilisedOn(state, tag);
  const mobilised = ordered && ordered <= at ? ordered : undefined;
  let best = READY_START.attacked + pro;
  if (mobilised) best += (1 - best) * fill * Math.min(1, (yearsFrom(mobilised, at) * 12) / MOBILISE_MONTHS[era]);
  // A war the turn begins (engine/outcome.ts turnWars) is read in the middle of its own days, not the turn's: one opened
  // late in a long turn is fought as far into its mobilisation as it got, not at its first day's.
  const end = ahead ? addMonths(state.date, 2 * ahead) : state.date;
  for (const w of warsOf(state, tag)) {
    // A war against governments in exile alone, with no land of theirs left to fight on, keeps no army mobilised: the Red
    // Army stood down from Poland in October 1939 and met 22 June 1941 unready (Glantz, Stumbling Colossus).
    const enemies = w.attackers.includes(tag) ? w.defenders : w.attackers;
    if (enemies.length && enemies.every((e) => state.countries[e]?.exile)) continue;
    const since = enteredOn(w, tag, entries);
    const start = (since > w.since ? READY_START.joined : w.attackers.includes(tag) ? READY_START.struck : READY_START.attacked) + pro;
    const read = since > state.date && since < end ? new Date((Date.parse(since) + Date.parse(end)) / 2).toISOString().slice(0, 10) : at;
    const months = yearsFrom(mobilised && mobilised < since ? mobilised : since, read) * 12;
    best = Math.max(best, start + (1 - start) * fill * Math.min(1, months / MOBILISE_MONTHS[era]));
  }
  return round2(Math.min(1, best));
}

/** Support for the government at home, 0–100: the engine's figure abroad; for the player, the parties in government and the street. */
export function backing(state: Pick<GameState, "countries"> & Partial<Pick<GameState, "player" | "politics">>, tag: string): number {
  if (tag === state.player) {
    const p = state.politics;
    if (!p) return 50;
    const government = p.parties.filter((x) => x.status === "ruling" || x.status === "coalition").reduce((s, x) => s + (x.support ?? 0), 0);
    return clamp(0.5 * (government || 50) + 0.5 * (100 - p.unrest), 0, 100);
  }
  return state.countries[tag]?.domestic?.support ?? 50;
}

/** Whether an enemy holds or fights in the country's own land. */
export function onHomeSoil(state: Pick<GameState, "regions" | "wars">, tag: string, reading = readState(state)): boolean {
  return reading.invaded.has(tag);
}

/** What weighs on a country at war, 0–1 each: its losses against its people, and the years of war. */
export function wearinessParts(state: MeansState, tag: string, map?: Record<string, MapRegion> | null, reading = readState(state, map)): { pain: number; time: number } {
  const wars = warsOf(state, tag);
  if (!wars.length) return { pain: 0, time: 0 };
  const since = wars.map((w) => enteredOn(w, tag, reading.entries)).sort()[0];
  const years = yearsFrom(since, state.date);
  let lost = 0;
  for (const w of wars) {
    const l = w.losses?.[tag];
    if (l) lost += l.killed + 0.25 * l.wounded + 0.5 * (l.captured ?? 0);
    // Its people killed beside its soldiers – by bombing, siege and the war's hunger (engine/civilians.ts) – weigh as its killed:
    // Japan's cities burned from March 1945 with its home islands unconquered.
    lost += w.civilians?.[tag]?.dead ?? 0;
  }
  // The prisoners: the dead in captivity weigh as the killed, the missing – held where no names are reported – as much, the men home again no more (engine/captivity.ts).
  const held = captivityWeight(state, tag);
  lost = Math.max(0, lost + 0.5 * (held.died + held.missing - held.home));
  const own = reading.people.get(tag)?.people ?? 0;
  // Without people on record, about twenty times the army.
  const people = own > 0 ? own : 20 * (state.countries[tag]?.economy?.troops ?? 0);
  const perMillion = people > 0 ? (lost / people) * 1e6 : 0;
  // A people a past war bled feels a new one's losses more (engine/generations.ts).
  const sense = LOSS_SENSE[regimeOf(state, tag)] * (reading.invaded.has(tag) ? 0.8 : 1) * (1 + SCAR * scarOf(state, tag));
  return {
    pain: clamp((Math.log10(1 + perMillion / 2000) / 2) * sense, 0, 1),
    time: clamp(0.6 * (years / (years + 4)) * sense, 0, 1),
  };
}

/**
 * War-weariness, 0–100: how much the war's losses against the population and
 * its length have worn down a country. Democracies feel losses most; people
 * defending their own land bear more. None at peace.
 */
export function warWeariness(state: MeansState, tag: string, map?: Record<string, MapRegion> | null, reading = readState(state, map)): number {
  const { pain, time } = wearinessParts(state, tag, map, reading);
  // Unrounded, as the will it feeds (`willToFight`).
  return 100 * (1 - (1 - pain) * (1 - time));
}

/**
 * What its allies' peace in the last year takes from a country's will to fight (ALLY_GONE): each by its share of the side's
 * soldiers when it left, fading over the year; an ally gone from several of its wars at once counts once.
 */
export function alliesGone(state: Pick<GameState, "wars" | "date">, tag: string): number {
  const gone = new Map<string, number>();
  for (const w of state.wars) {
    const side = w.attackers.includes(tag) ? "attackers" : w.defenders.includes(tag) ? "defenders" : null;
    if (!side || w.truce) continue;
    for (const l of w.left ?? []) {
      // Gone from its weight on the peace's anniversary, by the calendar.
      if (l.side !== side || l.tag === tag || yearsPassed(l.date, state.date, 1)) continue;
      const weight = l.share * (1 - yearsFrom(l.date, state.date));
      if (weight > (gone.get(l.tag) ?? 0)) gone.set(l.tag, weight);
    }
  }
  return ALLY_GONE * [...gone.values()].reduce((s, x) => s + x, 0);
}

/**
 * Years over which the war's course is read (`hopeOf`), the latest weighing most: as long as an ally's peace weighs on
 * those it left fighting (`alliesGone`).
 */
const COURSE_YEARS = 1;
/**
 * The force ratio at which a side's means are taken to decide the war (`hopeOf`): the rule that an attack needs three to
 * one (J. Mearsheimer, "Assessing the Conventional Balance: The 3:1 Rule and Its Critics", International Security 13(4),
 * 1989, 54–89).
 */
const DECISIVE = 3;

/**
 * How a country reads its war's course, −1 (sure to be lost) to 1 (sure to be won). Two signs, weighing alike: the front
 * – the people of the ground won from its enemies and lost to them in the last COURSE_YEARS, as a balance
 * (won − lost) / (won + lost): a public reads success from the trend of the war (S. Gartner, "The Multiple Effects of
 * Casualties on Public Support for War", APSR 102(1), 2008, 95–106) – and its means: the combat power of its side, its
 * men and arms as the war has left them (engine/arsenal.ts combatPower), against its enemies', full either way at
 * DECISIVE to one. Its side is all who fight its enemies, in its war or one of their own: the Soviet Union fought Germany
 * from June 1941 in a war Britain was not party to. Help short of war is in its means as it arrives: the weapons sent go
 * to its stores and the money to its reserves (engine/aid.ts), not the giver's whole strength.
 */
export function hopeOf(state: MeansState, tag: string, reading: Reading): number {
  const theirs = new Set<string>();
  for (const w of warsOf(state, tag)) if (!w.truce) for (const t of w.attackers.includes(tag) ? w.defenders : w.attackers) theirs.add(t);
  if (!theirs.size) return 0;
  const mine = new Set<string>([tag]);
  for (const w of state.wars) {
    if (w.truce) continue;
    for (const [side, other] of [[w.attackers, w.defenders], [w.defenders, w.attackers]]) if (other.some((t) => theirs.has(t))) for (const t of side) if (!theirs.has(t)) mine.add(t);
  }
  const front = reading.front?.get(tag);
  const course = front && front.won + front.lost > 0 ? (front.won - front.lost) / (front.won + front.lost) : 0;
  const power = (t: string) => combatPower(state, t);
  const ours = [...mine].reduce((s, t) => s + power(t), 0);
  const enemy = [...theirs].reduce((s, t) => s + power(t), 0);
  const means = clamp(Math.log(Math.max(1e-6, ours) / Math.max(1e-6, enemy)) / Math.log(DECISIVE), -1, 1);
  return (course + means) / 2;
}

/**
 * Whether a country fights an enemy that has made another country capitulate or cede it land in the wars it fights now
 * (the annals): a conqueror of nations, whose next target may be its own soil. Its people rally to that war as to the
 * defence of their soil (RALLY): support for force runs highest against an aggressor state and lowest for changing
 * another's government (B. Jentleson, "The Pretty Prudent Public", International Studies Quarterly 36(1), 1992, 49–74;
 * R. Eichenberg, "Victory Has Many Friends", International Security 30(1), 2005, 140–177).
 */
export function facesConqueror(state: MeansState, tag: string): boolean {
  const annals = (state as Partial<Pick<GameState, "annals">>).annals;
  if (!annals?.length) return false;
  const since = new Map<string, string>();
  for (const w of state.wars) {
    if (w.truce) continue;
    for (const t of [...w.attackers, ...w.defenders]) if (!since.has(t) || w.since < (since.get(t) as string)) since.set(t, w.since);
  }
  const theirs = new Set<string>();
  for (const w of warsOf(state, tag)) if (!w.truce) for (const t of w.attackers.includes(tag) ? w.defenders : w.attackers) theirs.add(t);
  const won = (by: string | undefined, date: string) => by !== undefined && theirs.has(by) && date >= (since.get(by) ?? "9999");
  return annals.some((a) => (a.kind === "capitulation" && a.country !== tag && won(a.to, a.date)) || (a.kind === "ceded" && !theirs.has(a.from) && won(a.to, a.date)));
}

/**
 * Whether the apparatus that makes a people bear a war it no longer backs is broken: an enemy holds its capital, or the
 * regime was overthrown – a coup, a revolution, a rising – since it entered its present wars. Germany's structures of
 * rule held through two years of defeat until Berlin fell; it surrendered a week after Hitler's death in the city
 * (I. Kershaw, The End: Hitler's Germany 1944–45, 2011; en.wikipedia.org/wiki/Battle_of_Berlin). Italy's king and Grand
 * Council removed Mussolini on 25 July 1943, and the new government signed the armistice of 3 September
 * (/Fall_of_the_Fascist_regime_in_Italy). A change of leader by the regime's own rules is not a break.
 */
/**
 * The law a government at war rules its people by, as the player's laws give it (engine/laws.ts martial): the emergency
 * at war – Britain's Emergency Powers (Defence) Act of 24 August 1939, America's unlimited national emergency of 27 May
 * 1941 (Proclamation 2487) – and martial law where the enemy stands on its soil, as Hawaii's from 7 December 1941
 * (en.wikipedia.org/wiki/Duncan_v._Kahanamoku), or across its land border: France's state of siege by the decree-law of
 * 1 September 1939, with no enemy yet in France, lifted on 12 October 1945 (fr.wikipedia.org/wiki/État_de_siège_(France),
 * oldid 241224072). None at peace. Not the player's: its laws are its own (engine/partyLife.ts).
 */
function wartimeLaw(state: MeansState, tag: string, reading: Reading): "emergency" | "martial" | undefined {
  if (!warsOf(state, tag).some((w) => !w.truce)) return undefined;
  return reading.invaded.has(tag) || reading.landFront?.has(tag) ? "martial" : "emergency";
}

function apparatusBroken(state: MeansState, tag: string, reading: Reading): boolean {
  if (reading.seatLost?.has(tag)) return true;
  const changed = state.countries[tag]?.domestic?.changed;
  if (!changed || (changed.how !== "coup" && changed.how !== "revolution" && changed.how !== "rising")) return false;
  const since = warsOf(state, tag).map((w) => enteredOn(w, tag, reading.entries)).sort()[0];
  return since !== undefined && changed.date >= since;
}

/**
 * The will to fight, 0–100, of two shares by how hard its state holds its people down (engine/partyLife.ts gripOf: the
 * police state the rest of the engine reads, the player's from its laws and police). Its people's: their support at
 * home, the enemy on their soil or a conqueror of nations against them, a lost generation's revanche – worn by its losses
 * as far as the war's course leaves no hope (`hopeOf`: Gelpi, Feaver and Reifler, a finding on public support). The
 * state's, its grip: what it makes its people bear (WILL_FORCED), less most of the country lost – worn by its losses alone, as
 * long as its apparatus stands (`apparatusBroken`). Germany fought on to May 1945 under terror, its structures of rule
 * holding and its people fearing the conqueror's vengeance, long after hope had gone (Kershaw, The End, 2011).
 */
export function willToFight(state: MeansState, tag: string, map?: Record<string, MapRegion> | null, reading = readState(state, map)): number {
  const w = 1 - gripOf(state, tag, regimeOf(state, tag), wartimeLaw(state, tag, reading));
  const home = reading.invaded.has(tag);
  // Invaded, or against a conqueror of nations (`facesConqueror`), people rally to the war whatever they think of the government.
  const support = home || facesConqueror(state, tag) ? Math.max(RALLY, backing(state, tag)) : backing(state, tag);
  let people = w * support;
  if (home) people += HOME_SOIL;
  // A generation that lost land fights harder to take it back from the side that took it (engine/generations.ts).
  people += revancheOf(state, tag);
  let forced = apparatusBroken(state, tag, reading) ? 0 : (1 - w) * WILL_FORCED;
  // Most of the country lost is most of its home land: France asked for the armistice of 22 June 1940 with half its
  // metropole occupied and its empire untouched, which held more people than the metropole (engine/colonialLand.ts).
  forced -= 30 * Math.max(0, (reading.people.get(tag)?.home ?? 0) - 0.4);
  // Its losses weigh on its people as their hope lets them: not at all on a war sure to be won, twice on one sure to be
  // lost; on the state's share as they are.
  const weary = warWeariness(state, tag, map, reading);
  let will = people * (1 - (0.9 * Math.min(100, weary * (1 - hopeOf(state, tag, reading)))) / 100) + forced * (1 - (0.9 * weary) / 100);
  // Its people short of bread (engine/civilians.ts keeps how they were fed at war).
  const fed = state.countries[tag]?.fed;
  if (fed !== undefined) will *= 1 - HUNGER * clamp((FED - fed / 100) / (FED - STARVING), 0, 1);
  will -= alliesGone(state, tag);
  // A government in exile fights with no more will than it still has standing (engine/warEnd.ts).
  const standing = state.countries[tag]?.exile?.standing;
  if (standing !== undefined) will = Math.min(will, standing);
  // Unrounded: every decision compares it with BROKEN and the other bounds as it is; only what shows it rounds it (the war
  // panel, the game master's text): a will of 24.75 is broken, not 25.
  return clamp(will, 5, 100);
}

/**
 * Of its men under arms, the dead and the taken of its wars with an enemy at or past which its army is broken [est.]:
 * Poland lost some 66,000 dead and 694,000 taken in September 1939, the most of its army; France's best armies were taken
 * in the Dunkirk pocket and the rest broke on the Somme and the Aisne, some 73,000 dead and 1.76 million taken by the
 * armistice of 22 June 1940 (en.wikipedia.org/wiki/Invasion_of_Poland, /Battle_of_France). China, its losses heavy, kept
 * more men in the field than it had lost all through 1937–45.
 */
export const BROKEN_ARMY = 1;
/**
 * The share of its home people a beaten country still holds out of the enemy's reach – its interior – below which it has
 * nowhere left to fall back to [est.]: Belgium (28 May 1940) had none; China kept Sichuan, Yunnan and the north-west, some
 * three fifths of its people, behind Chongqing.
 */
export const NO_INTERIOR = 0.1;

/**
 * Why a country at war with `enemies` can fight on no longer, if it cannot: its army is broken (BROKEN_ARMY), or the
 * enemy holds its capital and most of its home people and it has nothing left behind them to fall back to (NO_INTERIOR).
 * Only then does it sign away land of its own soil: war-weariness alone is not enough – China, worn down and blockaded,
 * signed nothing from 1937 to 1945 with its army in the field and Chongqing behind it; France in June 1940 and Finland in
 * March 1940 signed with their armies broken or breaking. Without the map's neighbours the interior is not weighed.
 */
export function cannotFightOn(
  state: MeansState,
  tag: string,
  enemies: readonly string[],
  map?: Record<string, MapRegion> | null,
  neighbors?: Record<string, string[]> | null,
  reading = readState(state, map),
): "army" | "interior" | undefined {
  const foe = new Set(enemies);
  let lost = 0;
  for (const w of state.wars) {
    const other = w.attackers.includes(tag) ? w.defenders : w.defenders.includes(tag) ? w.attackers : null;
    if (!other?.some((x) => foe.has(x))) continue;
    const l = w.losses?.[tag];
    if (l) lost += l.killed + (l.captured ?? 0);
  }
  const troops = state.countries[tag]?.economy?.troops ?? 0;
  // With them, the men of its army who will no longer fight, as far as its will is broken (`melting`): they desert, mutiny
  // or go home, and its unrest at home – support lost, bread short – is in that will. Italy's Second Army left 300,000
  // stragglers and 50,000 deserters beside its 265,000 taken at Caporetto (en.wikipedia.org/wiki/Battle_of_Caporetto);
  // Russia's army had dissolved when it signed at Brest-Litovsk on 3 March 1918 (/Treaty_of_Brest-Litovsk).
  const melted = troops * melting(willToFight(state, tag, map, reading));
  if (lost > 0 && lost + melted >= BROKEN_ARMY * troops) return "army";
  if (!map || !neighbors || (reading.people.get(tag)?.home ?? 0) < 0.5) return undefined;
  const capital = capitalOf(state, tag, map).id;
  const seat = capital ? state.regions[capital] : undefined;
  if (!seat || (seat.controller === tag && seat.contested === undefined)) return undefined;
  const own = ownShares(state, map);
  const near = (id: string) =>
    (neighbors[id] ?? []).some((n) => {
      const q = state.regions[n];
      return q !== undefined && (foe.has(q.controller) || (q.contested !== undefined && foe.has(q.contested)));
    });
  let home = 0;
  let interior = 0;
  for (const [id, r] of Object.entries(state.regions)) {
    if (r.owner !== tag) continue;
    const n = peopleIn(r, map[id]) * own(id);
    home += n;
    if (r.controller === tag && r.contested === undefined && !near(id)) interior += n;
  }
  return home > 0 && interior < NO_INTERIOR * home ? "interior" : undefined;
}

/** What the will to fight makes of an army's strength: all of it at full will, under a third when it is gone (an army that will not fight melts away). */
export const commitment = (will: number) => 0.3 + (0.7 * clamp(will, 0, 100)) / 100;
/**
 * The share of an army that leaves it – deserting, giving itself up, going home – at a will to fight: those who would no
 * longer fight (`commitment`), as far as the will is broken past the point where its government weighs asking for terms
 * (BROKEN). Above it the men who will not fight still stand in the line, and fall back with their units.
 */
export const melting = (will: number) => (1 - commitment(will)) * Math.max(0, 1 - clamp(will, 0, 100) / BROKEN);

/**
 * A country's sea lift against the force a landing needs, 0.1–1: what its
 * landing ships and transports (engine/forces.ts) carry and keep supplied
 * over a sea, against a fifth of its army within bounds – not against the
 * whole army, so a great land power with a real amphibious fleet is not
 * counted as having none.
 */
export function navalLift(state: Pick<GameState, "countries" | "date">, tag: string): number {
  return liftShare(state, tag);
}

/** A side's command of the sea: capital ships and carriers, escorts and submarines, weighed by their level (engine/forces.ts seaPower). */
function fleet(state: Pick<GameState, "countries" | "date">, side: string[]): number {
  return side.reduce((sum, tag) => sum + seaPower(state, tag), 0);
}

/** A side's aircraft in the fight for the air (fighters above all) and its air defence, by their level. */
function airOf(state: Pick<GameState, "countries" | "date">, side: string[]): { air: number; defence: number } {
  const year = yearOf(state.date);
  let air = 0;
  let defence = 0;
  for (const tag of side) {
    const s = state.countries[tag]?.arsenal?.stock;
    if (s?.aircraft?.n) air += airUnits(s.aircraft, year) * 1.6 ** (levelOf(s.aircraft, "aircraft", year) - Math.max(1, baseLevel("aircraft", year)));
    if (s?.airDefence?.n) defence += s.airDefence.n * 0.15 * 2 ** (levelOf(s.airDefence, "airDefence", year, 2) - 2);
  }
  return { air, defence };
}

/** A province of resistance's strength: people in revolt, by their hostility and the cover the land gives, thousands. */
function revolt(r: RegionState, map: MapRegion | undefined): number {
  if (!r.resistance || r.contested) return 0;
  return (r.resistance.level / 100) * peopleIn(r, map) * (map ? (COVER[map.terrain] ?? 1) : 1);
}

/** What its occupations cost a country: the provinces in revolt, the soldiers they tie down (thousands), the share of its army, and their mean resistance. */
export function resistanceOf(
  state: Pick<GameState, "countries" | "regions" | "wars">,
  tag: string,
  map?: Record<string, MapRegion> | null,
  reading: Pick<Reading, "revolts"> = readState(state, map),
): { provinces: number; need: number; share: number; level: number } {
  const v = reading.revolts.get(tag) ?? { provinces: 0, need: 0, levels: 0 };
  const troops = state.countries[tag]?.economy?.troops ?? 0;
  return { provinces: v.provinces, need: round2(v.need), share: troops > 0 ? round2(Math.min(MAX_TIED, v.need / troops)) : 0, level: v.provinces ? round(v.levels / v.provinces) : 0 };
}

/**
 * The attacker's means as the war-plan decision sees them, with no map: a
 * fleet to reach a distant target across the sea (closeness below 70: people
 * more than about 1,500 km apart, and no land of theirs touching – the course
 * keeps that from the map's neighbours; the distance itself is in the balance
 * of strength), a trained army, and the will at home. Each is 1 when it is
 * enough; only a shortfall lowers the factor its odds are multiplied by.
 * Below LIMITED the attacker fights for a border, not a country. Across the
 * sea it also gives the ships that carry the army (`lift`) and the command of
 * the sea against the target's fleet (`command`: an equal fleet or better is
 * enough), which the brink weighs on their own (engine/intentions.ts).
 */
export function attackMeans(state: GameState, by: string, target: string, land?: boolean): { reach: number; lift: number; command: number; ready: number; will: number; factor: number; limited: boolean } {
  const tie = tieOf(state, by, target);
  // `land`: a border the caller read from the map, which a tie trimmed by salience may have lost.
  const across = !(tie.near >= 70 || (land ?? tie.land));
  const lift = across ? round2(navalLift(state, by)) : 1;
  // Over the sea a third of its means is there with no lift at all, the rest as its lift carries it [est.: the 0.35 is
  // unsourced, docs/todo.md "The lift gates"].
  const reach = across ? round2(0.35 + 0.65 * lift) : 1;
  const own = across ? seaPower(state, by) : 0;
  const theirs = across ? seaPower(state, target) : 0;
  const command = theirs > 0 ? round2(clamp((2 * own) / (own + theirs), 0, 1)) : 1;
  const quality = trainingQuality(menOf(state, state.countries[by]));
  const ready = round2(clamp(quality / 0.95, 0.5, 1));
  const will = willToFight(state, by);
  const factor = round2(reach * ready * (will >= 50 ? 1 : 0.5 + will / 100));
  return { reach, lift, command, ready, will, factor, limited: factor < LIMITED };
}

/** Whether a war's attackers fight for limited aims: their principal's means fall short against the principal defender. */
export function limitedAims(state: GameState, war: Pick<War, "attackers" | "defenders">): boolean {
  const by = war.attackers[0];
  const target = war.defenders[0];
  if (!by || !target || by === state.player) return false;
  return attackMeans(state, by, target).limited;
}

/** A front's view of the means: each country's force, its reach to a province, home soil, partisans in the rear, limited aims. */
export interface FrontMeans {
  /** What of a country's power reaches the fighting: readiness, will and the troops its occupations tie down. */
  force(tag: string): number;
  /** How much of a country's force reaches a province, 0.03–1: distance from home, and across a sea to a coast its side holds, ships; a government with no land of its own reaches from its host's or allies' land, or not at all (0). */
  reach(tag: string, id: string, side: string[], enemy: string[]): number;
  /**
   * The same once all of its expedition over the sea has come (`reach` without the build-up): the share of its army it
   * sends there, as far as its ships can carry it, while only what has come fights (`reach`), and what its enemies prepare
   * against. Germany held 50 divisions in France and the Low Countries in June 1944 against a landing not yet
   * made (en.wikipedia.org/wiki/Operation_Overlord, read 12 December 2026); a defender does not leave a coast bare while the enemy's ships are loading.
   */
  potential(tag: string, id: string, side: string[], enemy: string[]): number;
  /**
   * How much of a country's army its heartland – the land of its capital – sends to a province, 0.03–1: all where its
   * troops march there from it by land or across a strait, else what its ships carry over the sea from the capital. A
   * colony's garrison is not the home army: Germany's in 1914 stood on the Rhine, not in Togo and Kamerun.
   */
  core(tag: string, id: string, side: string[], enemy: string[]): number;
  /** Which connected part of a side's land – over land and across straits – a province lies in, if the side holds it. */
  part(side: string[], id: string): number | undefined;
  /**
   * The most of a country's soldiers, thousands, that can fight at a
   * province its side holds nothing near – a landing: what its landing
   * ships, transport aircraft and, across a narrow strait, boats of every
   * kind carry and keep supplied, against the enemy's fleet and aircraft,
   * built up from the day the landing began. Infinity where it comes by land
   * or into a port its side holds.
   */
  lift(tag: string, id: string, side: string[], enemy: string[]): number;
  /**
   * On an island, what command of the sea and the air does for a country whose troops come over the sea (a landing, or a
   * garrison far from home): the side that holds the sea and the skies keeps its men supplied, 0.4–1.3; 1 elsewhere.
   */
  overseas(tag: string, id: string, side: string[], enemy: string[]): number;
  /** The provinces across a strait an army crosses as if by land (STRAIT_LINK_KM). */
  across(id: string): string[];
  /**
   * A side's command of the sea at a province, local: each fleet by its distance from its metropolitan land (SEA_SPAN),
   * by day under the air each side keeps over the waters there (`airCover`) and by night alone; 1 or more, by day and by
   * night: the side commands the sea there.
   */
  seaAt(side: string[], enemy: string[], id: string): number;
  /** The air each camp keeps over a province from where it is based (`airReach`); with `opening`, the enemy's only from its metropolitan land within the era's radius. */
  airCover(side: string[], enemy: string[], id: string, opening?: boolean): { mine: number; theirs: number };
  /** The most soldiers, thousands, a side can bring to bear in a province (frontageAt). */
  frontage(id: string): number;
  /** HOME_EDGE where a member of the side owns the province, else 1. */
  home(side: string[], id: string): number;
  /** A side's supply at a province, cut by partisans in the occupied land behind it, 0.7–1. */
  partisans(side: string[], id: string): number;
  /** Whether a war's attackers fight only for the land next to their own. */
  limited(war: War): boolean;
  /**
   * The part of a war's span of the turn a member's soldiers sent from afar – to a theatre it holds no front in – fight at a
   * province, 0–1: they come once its army stands concentrated (CONCENTRATE of its era's mobilisation, from its order or its
   * entry into the war, whichever came first) and has covered the road (a month for every DEPLOY_KM). Over the sea an
   * expedition's build-up is its arrival (`reach`): 1 there.
   */
  arrived(tag: string, war: War, id: string, side: string[]): number;
  /**
   * How much of a country's aircraft flies over a province, 0–1, as `reach` is for its soldiers: its fighters and attack
   * planes from airfields within the era's fighter-bomber radius of it (TACTICAL_RADIUS), its bombers within their range
   * (engine/civilians.ts bombRange), at once; from farther, as its soldiers come.
   */
  airReach(tag: string, id: string, side: string[], enemy: string[]): { tactical: number; bomber: number };
  /**
   * The share, 0–1, of a force a country keeps abroad as a base (GarrisonSeed.base) that has crossed `km` of sea to a war of
   * its own by the middle of the turn: no call-up to wait for, from its entry into the war, by what the ships at hand in its
   * theatre carry that far a month (`shipping`, engine/forces.ts shippingLift) against its `troops` (thousands); without a
   * count of them, its country's ships and transports (seaLift), which carry first what already stands near the front.
   * `late`: the months its soldiers take from the port on to where they fight, what has landed that much earlier.
   */
  sent(tag: string, war: War, km: number, troops: number, shipping?: Partial<Record<"landing" | "capital" | "escort", number>>, late?: number): number;
  /** A country's will to fight, 0–100. */
  will(tag: string): number;
  /**
   * The reading of the state these means were read from (`readState`), for that very state and map only: the means are read
   * from a state that does not change while they are used (engine/fronts.ts frontStrength's `shared`).
   */
  readingOf?(state: object, map: object | null): Reading | undefined;
}

/** Means that change nothing: for a state or map without what they read. */
const NEUTRAL: FrontMeans = { force: () => 1, reach: () => 1, potential: () => 1, core: () => 1, part: () => undefined, lift: () => Infinity, overseas: () => 1, across: () => [], seaAt: () => 1, airCover: () => ({ mine: 0, theirs: 0 }), frontage: () => Infinity, home: () => 1, partisans: () => 1, limited: () => false, will: () => 60, arrived: () => 1, airReach: () => ({ tactical: 1, bomber: 1 }), sent: () => 1 };

/** The straits of each map, found once: the provinces across a strait from each (STRAIT_LINK_KM, shore to shore); and its coastal provinces by cells. */
const STRAITS = new WeakMap<object, Map<string, string[]>>();
const GRIDS = new WeakMap<object, Map<string, string[]>>();

/** The provinces an army crosses to from a province as if by land: across a narrow strait, shore to shore; without the shores, centre to centre within STRAIT_KM. */
export function straitsOf(index: Pick<MapIndex, "neighbors"> & Partial<Pick<MapIndex, "regions" | "coasts">>, id: string): string[] {
  const map = index.regions;
  const p = map?.[id];
  if (!map || !p?.at || !p.coastal) return [];
  const key = (index.coasts ?? index.neighbors) as object;
  let known = STRAITS.get(key);
  if (!known) STRAITS.set(key, (known = new Map()));
  const had = known.get(id);
  if (had) return had;
  // Coastal provinces by cells of four degrees, built once per map.
  let grid = GRIDS.get(map);
  if (!grid) {
    grid = new Map();
    for (const [q, r] of Object.entries(map)) {
      if (!r.at || !r.coastal) continue;
      const k = `${Math.floor(r.at[0] / 4)},${Math.floor(r.at[1] / 4)}`;
      (grid.get(k) ?? grid.set(k, []).get(k)!).push(q);
    }
    GRIDS.set(map, grid);
  }
  const out: string[] = [];
  const radius = (r: MapRegion) => Math.sqrt(Math.max(1, r.area) / Math.PI);
  const cx = Math.floor(p.at[0] / 4);
  const cy = Math.floor(p.at[1] / 4);
  const near: string[] = [];
  for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) near.push(...(grid.get(`${cx + dx},${cy + dy}`) ?? []));
  for (const q of near) {
    const r = map[q];
    if (q === id || !r.at || !r.coastal) continue;
    const centres = distanceKm(p.at, r.at);
    if (!index.coasts) {
      if (centres <= STRAIT_KM) out.push(q);
      continue;
    }
    // Shores that cannot come within the strait's width are not measured point by point.
    if (centres - 2.5 * (radius(p) + radius(r)) > STRAIT_LINK_KM) continue;
    if (!(index.neighbors[id] ?? []).includes(q) && seaGapKm(index as MapIndex, id, q) <= STRAIT_LINK_KM) out.push(q);
  }
  known.set(id, out);
  return out;
}

/**
 * The means at the fronts for one turn, read in the middle of the period so a
 * month-long turn that begins a war is fought half mobilised. Without the
 * scenario (an older test's bare state) the means are neutral; without the
 * map's centres, reach is full.
 */
type LaneCaches = { denials: Map<string, boolean>; lanes: Map<string, boolean>; straitless: Map<string, boolean>; reached: Map<string, Set<string> | undefined> };
const laneMemo = new WeakMap<object, WeakMap<object, WeakMap<object, WeakMap<object, Map<string, LaneCaches>>>>>();
/**
 * The straits' readings (`denied`, `sails`) shared by every reading of one state's fronts: a turn reads its fronts many
 * times over the same land, countries and wars, and a strait's air and a fleet's course stand until one of them changes –
 * keyed by those objects, the map, the date and the count of garrisons and alliances.
 */
function laneCaches(state: MeansState, index: object): LaneCaches {
  const level = <K extends object, V>(m: WeakMap<K, V>, k: K, make: () => V) => {
    let v = m.get(k);
    if (v === undefined) m.set(k, (v = make()));
    return v;
  };
  const byDate = level(level(level(level(laneMemo, index, () => new WeakMap()), state.regions, () => new WeakMap()), state.countries, () => new WeakMap()), state.wars, () => new Map<string, LaneCaches>());
  const key = `${state.date}|${state.garrisons?.length ?? 0}|${state.alliances?.length ?? 0}`;
  return level2(byDate, key);
}
const level2 = (m: Map<string, LaneCaches>, key: string): LaneCaches => {
  let v = m.get(key);
  if (!v) m.set(key, (v = { denials: new Map(), lanes: new Map(), straitless: new Map(), reached: new Map() }));
  return v;
};

export function frontMeans(state: MeansState, index: Pick<MapIndex, "neighbors"> & Partial<Pick<MapIndex, "regions" | "coasts">>): FrontMeans {
  if (!state.scenarioId) return NEUTRAL;
  const full = state as GameState;
  const months = (state.step ? STEP_YEARS[state.step] : 1 / 12) * 12;
  const map = index.regions ?? null;
  const reading = readState(state, map);
  // A side's key, its members sorted, kept by the side as given: it is read for every reading kept below.
  const sortedKeys = new Map<string, string>();
  // By the list itself first (a side's list is read many times over), checked by its length.
  const listKeys = new WeakMap<readonly string[], { n: number; k: string }>();
  const keyOf = (side: readonly string[]) => {
    const known = listKeys.get(side);
    if (known && known.n === side.length) return known.k;
    const k = sortedKey(side);
    listKeys.set(side, { n: side.length, k });
    return k;
  };
  const sortedKey = (side: readonly string[]) => {
    const raw = side.join("+");
    let k = sortedKeys.get(raw);
    if (k === undefined) sortedKeys.set(raw, (k = [...side].sort().join("+")));
    return k;
  };
  // Each country's lift, its air force and its fleet's power, read once: the state does not change while its means are read.
  const lifters = new Map<string, (km: number, port?: boolean, warships?: boolean) => number>();
  const lifter = (tag: string) => {
    let f = lifters.get(tag);
    if (!f) lifters.set(tag, (f = seaLifter(state, tag)));
    return f;
  };
  const navals = new Map<string, number>();
  const naval = (tag: string) => {
    let n = navals.get(tag);
    if (n === undefined) navals.set(tag, (n = navalLift(state, tag)));
    return n;
  };
  const airs1 = new Map<string, number>();
  const airTag = (tag: string) => {
    let a = airs1.get(tag);
    if (a === undefined) airs1.set(tag, (a = airOf(state, [tag]).air));
    return a;
  };
  const seas1 = new Map<string, number>();
  const seaTag = (tag: string) => {
    let a = seas1.get(tag);
    if (a === undefined) seas1.set(tag, (a = seaPower(state, tag)));
    return a;
  };
  const forces = new Map<string, number>();
  const wills = new Map<string, number>();
  const will = (tag: string) => {
    let w = wills.get(tag);
    if (w === undefined) wills.set(tag, (w = willToFight(state, tag, map, reading)));
    return w;
  };
  const force = (tag: string) => {
    let f = forces.get(tag);
    if (f === undefined) {
      const tied = resistanceOf(state, tag, map, reading).share;
      f = readiness(state, tag, reading, months / 2) * commitment(will(tag)) * (1 - tied);
      forces.set(tag, f);
    }
    return f;
  };

  // Each country's home: the provinces it owns and holds, and where its people live among them – every country's in one
  // pass over the map, the first time one is asked for. Where its people live is its core land's people, its colonies
  // aside (engine/colonialLand.ts colonyLand): Britain raised and supplied its army of 1914 from Britain, and India's
  // people put its centre in the Arabian Sea, 3,000 km from the Channel; with no core land, all of its land.
  // `metro`: its provinces outside its colonies (engine/colonialLand.ts), where its own airfields are.
  type Home = { ids: string[]; at: [number, number][]; metro: [number, number][]; centre: [number, number] | null };
  let homes: Map<string, Home> | null = null;
  const NO_HOME: Home = { ids: [], at: [], metro: [], centre: null };
  const homeOf = (tag: string): Home => {
    if (!homes) {
      const colonies = map ? colonyLand(state, map) : new Set<string>();
      const sums = new Map<string, Home & { x: number; y: number; w: number; ax: number; ay: number; aw: number }>();
      for (const [id, r] of Object.entries(state.regions)) {
        const p = map?.[id];
        if (r.owner !== r.controller || !p?.at) continue;
        let h = sums.get(r.owner);
        if (!h) sums.set(r.owner, (h = { ids: [], at: [], metro: [], centre: null, x: 0, y: 0, w: 0, ax: 0, ay: 0, aw: 0 }));
        h.ids.push(id);
        h.at.push(p.at);
        const k = Math.max(1, peopleIn(r, p));
        h.ax += p.at[0] * k;
        h.ay += p.at[1] * k;
        h.aw += k;
        if (colonies.has(id)) continue;
        h.metro.push(p.at);
        h.x += p.at[0] * k;
        h.y += p.at[1] * k;
        h.w += k;
      }
      const centre = (h: { x: number; y: number; w: number; ax: number; ay: number; aw: number }): [number, number] | null =>
        h.w > 0 ? [h.x / h.w, h.y / h.w] : h.aw > 0 ? [h.ax / h.aw, h.ay / h.aw] : null;
      homes = new Map([...sums].map(([t, h]) => [t, { ids: h.ids, at: h.at, metro: h.metro.length ? h.metro : h.at, centre: centre(h) }]));
    }
    return homes.get(tag) ?? NO_HOME;
  };
  // The straits an army crosses as if by land (STRAIT_LINK_KM, shore to shore on the map).
  const across = (id: string): string[] => (state.regions[id] ? straitsOf(index, id).filter((q) => state.regions[q]) : []);
  // Each side's friends: its members and their allies.
  const friendsOf = new Map<string, Set<string>>();
  const friends = (side: string[]) => {
    const key = keyOf(side);
    let set = friendsOf.get(key);
    if (!set) {
      set = new Set<string>(side);
      if (state.alliances) for (const t of side) for (const x of alliesOf(full, t)) set.add(x);
      friendsOf.set(key, set);
    }
    return set;
  };
  // The land a side's troops can march through, over land and across straits – its own, its members' and their allies' – in
  // connected parts, so each member's home is linked to a front or not.
  // Read once for each set of friends (`friends`): sides of other members with the same friends march through the same land.
  const parts = new Map<string, Map<string, number>>();
  const partsByFriends = new Map<string, Map<string, number>>();
  const partsOf = (side: string[]) => {
    const key = keyOf(side);
    let label = parts.get(key);
    if (label) return label;
    const mine = friends(side);
    const together = [...mine].sort().join("+");
    label = partsByFriends.get(together);
    if (label) {
      parts.set(key, label);
      return label;
    }
    label = new Map<string, number>();
    let n = 0;
    for (const [id, r] of Object.entries(state.regions)) {
      if (label.has(id) || !mine.has(r.controller)) continue;
      n += 1;
      label.set(id, n);
      const queue = [id];
      while (queue.length) {
        const x = queue.pop()!;
        for (const y of [...(index.neighbors[x] ?? []), ...across(x)]) {
          if (label.has(y) || !state.regions[y] || !mine.has(state.regions[y].controller)) continue;
          label.set(y, n);
          queue.push(y);
        }
      }
    }
    parts.set(key, label);
    partsByFriends.set(together, label);
    return label;
  };
  /**
   * The parts of a side's land a member's home lies in: where its people live, and its land on any mainland – but not an
   * island it holds far from them (Malta for Britain, Hainan for the Nationalists), whose garrison is kept by the sea.
   */
  const homeLabels = new Map<string, Set<number | undefined>>();
  /** The part of a side's land where most of a member's people live. */
  const mainPart = (tag: string, label: Map<string, number>) => {
    const people = new Map<number | undefined, number>();
    for (const h of homeOf(tag).ids) people.set(label.get(h), (people.get(label.get(h)) ?? 0) + Math.max(1, peopleIn(state.regions[h], map?.[h])));
    return [...people].sort((a, b) => b[1] - a[1])[0]?.[0];
  };
  const homeParts = (tag: string, side: string[], label: Map<string, number>) => {
    const key = `${tag}|${keyOf(side)}`;
    let set = homeLabels.get(key);
    if (set) return set;
    const main = mainPart(tag, label);
    // Only home its side holds: an occupied home province is no part of the side's land, and links nothing.
    set = new Set(homeOf(tag).ids.filter((h) => label.has(h) && (label.get(h) === main || !islandOf(index, h))).map((h) => label.get(h)));
    homeLabels.set(key, set);
    return set;
  };
  /**
   * Whether a member's troops reach a province by land or across a strait from home, through land its side holds:
   * next to it, or fighting their way in from it, up to LINK_HOPS provinces into the enemy's land.
   */
  const links = new Map<string, boolean>();
  // Members whose homes lie in the same parts of the same land are linked to the same provinces: read once for them all.
  const partKeys = new WeakMap<Set<number | undefined>, string>();
  const vias = new WeakMap<Map<string, number>, Map<string, boolean>>();
  const linkedTo = (tag: string, id: string, side: string[]) => {
    const key = `${tag}|${keyOf(side)}|${id}`;
    let v = links.get(key);
    if (v === undefined) {
      const label = partsOf(side);
      const mine = homeParts(tag, side, label);
      let pk = partKeys.get(mine);
      if (pk === undefined) partKeys.set(mine, (pk = [...mine].map(String).sort().join(",")));
      let byLabel = vias.get(label);
      if (!byLabel) vias.set(label, (byLabel = new Map()));
      const via = `${pk}|${id}`;
      v = byLabel.get(via);
      if (v === undefined) byLabel.set(via, (v = linkedVia(id, mine, label)));
      links.set(key, v);
    }
    return v;
  };
  /** Whether troops reach a province by land or across a strait from these parts of a side's land (`linkedTo`). */
  const linkedVia = (id: string, mine: Set<number | undefined>, label: Map<string, number>) => {
    if ([id, ...(index.neighbors[id] ?? []), ...across(id)].some((x) => mine.has(label.get(x)))) return true;
    const seen = new Set([id]);
    let ring = [id];
    for (let hop = 1; hop < LINK_HOPS && ring.length; hop++) {
      const next: string[] = [];
      for (const x of ring) {
        for (const y of index.neighbors[x] ?? []) {
          if (seen.has(y) || !state.regions[y]) continue;
          seen.add(y);
          next.push(y);
        }
      }
      if (next.some((y) => (index.neighbors[y] ?? []).some((z) => mine.has(label.get(z))))) return true;
      ring = next;
    }
    return false;
  };
  /** Whether a side holds the province or land within LINK_HOPS of it by land: a port and a foothold its ships can sail into, not a hostile shore. */
  const footholds = new Map<string, boolean>();
  const heldNear = (side: string[], id: string) => {
    const key = `${keyOf(side)}|${id}`;
    let held = footholds.get(key);
    if (held !== undefined) return held;
    const mine = friends(side);
    held = false;
    const seen = new Set([id]);
    let ring = [id];
    for (let hop = 0; hop < LINK_HOPS && ring.length && !held; hop++) {
      if (ring.some((x) => mine.has(state.regions[x]?.controller ?? ""))) held = true;
      const next: string[] = [];
      for (const x of ring)
        for (const y of index.neighbors[x] ?? []) {
          if (seen.has(y) || !state.regions[y]) continue;
          seen.add(y);
          next.push(y);
        }
      ring = next;
    }
    footholds.set(key, held);
    return held;
  };
  const control = new Map<string, number>();
  /** How freely a side crosses the sea against the enemy's fleet: 1 at an even fight or better. */
  const seaOf = (side: string[], enemy: string[]) => {
    const key = `${keyOf(side)}|${keyOf(enemy)}`;
    let c = control.get(key);
    if (c === undefined) {
      const mine = fleet(state, side);
      const theirs = fleet(state, enemy);
      c = mine + theirs > 0 ? clamp((2 * mine) / (mine + theirs), 0.2, 1) : 1;
      control.set(key, c);
    }
    return c;
  };
  const skies = new Map<string, number>();
  /** What command of the air does for a landing: up to a third more with the skies its own, a third less under the enemy's (fighters against fighters and air defence). */
  const airOver = (side: string[], enemy: string[]) => {
    const key = `${keyOf(side)}|${keyOf(enemy)}`;
    let a = skies.get(key);
    if (a === undefined) {
      const mine = airOf(state, side);
      const theirs = airOf(state, enemy);
      const edge = clamp(Math.log2((mine.air + 1) / (theirs.air + theirs.defence + 1)) / 3, -1, 1);
      skies.set(key, (a = 1 + edge / 3));
    }
    return a;
  };
  // How far each country's expedition over the sea has come by the middle of the turn, 0–1 of the most it can bring there
  // (`most`, a share of its army): what its ships and transports carry that far a month (engine/forces.ts seaLift), until
  // all of it is there; onto a hostile shore no more stands ashore than its landing ships put there (`lift`). A country that went to war for an ally sends nothing until its
  // army stands concentrated – CONCENTRATE of its era's mobilisation from its call-up, as over land (`arrived`); one that
  // began the war prepared its blow, one attacked at its start fights with what stood ready (`offensiveDay`), and their
  // ships sail from its first day – Turkey's task force for Cyprus sailed from Mersin at 11:30 on 19 July 1974 and landed
  // west of Kyrenia on the 20th (en.wikipedia.org/wiki/Battle_of_Pentemili_beachhead, read 11 December 2026). Its forces kept abroad as a base come sooner (`sent`).
  const midTurn = addMonths(state.date, months / 2);
  const era = state.scenarioId ?? "2022";
  const deployed = (tag: string, enemy: string[], d: number, most: number) => {
    const come = sailing(tag, enemy, d);
    if (come === null) return 1;
    if (come <= 0) return 0;
    const troops = (state.countries[tag]?.economy?.troops ?? 0) * most;
    return troops > 0 ? Math.min(1, (come * lifter(tag)(d, true)) / troops) : 1;
  };
  /** The months its ships have carried its expedition by the middle of the turn (`deployed`); null outside a war with the enemy. */
  const sailing = (tag: string, enemy: string[], d: number): number | null => {
    const war = state.wars.find((w) => !w.truce && ((w.attackers.includes(tag) && enemy.some((e) => w.defenders.includes(e))) || (w.defenders.includes(tag) && enemy.some((e) => w.attackers.includes(e)))));
    if (!war) return null;
    // Entering a war is joining it, on its first day too: the chronicle records only those who were not in it from the start.
    // Its first men land once they have embarked and sailed (transitMonths), from where its army stands concentrated for one
    // that joined – the later of the two – and from the war's first day for one attacked at its start; one that began the
    // war sailed before it. The Marine brigade, activated on 7 July 1950, sailed from San Diego on the 14th and landed at
    // Pusan on 2 August (Appleman, South to the Naktong, ch. XV).
    const transit = transitMonths(d);
    return reading.entries.has(`${war.id}:${tag}`) || joinedLate(state, tag, war, reading.entries)
      ? yearsFrom(calledUp(state, tag, war, reading.entries), midTurn) * 12 - Math.max(CONCENTRATE * MOBILISE_MONTHS[era], transit)
      : yearsFrom(enteredOn(war, tag, reading.entries), midTurn) * 12 - (war.attackers.includes(tag) ? 0 : transit);
  };
  // A base crosses with the ships at hand in its theatre, from its country's entry into the war: what bounded Eighth Army in
  // July 1950 was the shipping in Japan, not the US Navy. Ground troops were authorised on 30 June; on 1 July Task Force
  // Smith flew to Pusan and the 24th Division began to embark at Sasebo and the Inland Sea ports in the Shipping Control
  // Administration's Japanese-manned ships, and had crossed by 6 July; the 25th loaded at Moji from 8 July, in Japanese
  // time-chartered ships too, and the 1st Cavalry went in over the beaches at Pohang on 18 July, Pusan's handling clogged
  // (Field, History of United States Naval Operations: Korea, ch. 4 and 5, history.navy.mil, read 12 December 2026): three
  // divisions in about three weeks. Embarking took a day after the order, within the turn's reading; a port's handling has
  // no bound here [gap]. Without a count of its ships, its country's free ships carry it (seaLift), all of its fleet
  // wherever it sails [gap: a fleet has no station].
  const sent = (tag: string, war: War, km: number, troops: number, shipping?: Partial<Record<"landing" | "capital" | "escort", number>>, late = 0) => {
    const come = yearsFrom(enteredOn(war, tag, reading.entries), midTurn) * 12 - late;
    if (come <= 0) return 0;
    const lift = shipping ? shippingLift(state, tag, shipping, km) : lifter(tag)(km, true);
    return troops > 0 ? Math.min(1, (come * lift) / troops) : 1;
  };
  const distances = new Map<string, number>();
  /** The distance from home: halfway between its nearest province and where its people live – an army is raised and supplied from the whole country. */
  const fromHome = (tag: string, id: string, metro = false): number | null => {
    const at = map?.[id]?.at;
    const home = homeOf(tag);
    const points = metro ? home.metro : home.at;
    if (!at || !points.length || !home.centre) return null;
    const key = `${tag}:${id}${metro ? ":metro" : ""}`;
    const known = distances.get(key);
    if (known !== undefined) return known;
    // The nearest province is found on a flat projection around the front (a few multiplications each), then measured on the globe.
    const k0 = Math.cos((at[1] * Math.PI) / 180);
    let best = points[0];
    let flat = Infinity;
    for (const h of points) {
      let dx = Math.abs(h[0] - at[0]);
      if (dx > 180) dx = 360 - dx;
      const f = (dx * k0) ** 2 + (h[1] - at[1]) ** 2;
      if (f < flat) {
        flat = f;
        best = h;
      }
    }
    const d = 0.5 * distanceKm(at, best) + 0.5 * distanceKm(at, home.centre);
    distances.set(key, d);
    return d;
  };
  const landReach = (d: number) => clamp(1 / (1 + Math.max(0, d - LAND_FREE) / LAND_SPAN), 0.3, 1);
  // Read outside a settling, by country, side and whether built (`reachAs`), then by province.
  const reaches = new Map<string, Map<string, number>>();
  /**
   * Where a government with no land of its own fights from: its host's land (a government in exile) and its side's and its
   * allies' – those with a home of their own among its side's friends.
   */
  const basesOf = (tag: string, side: string[]) => {
    const mine = friends(side);
    const host = state.countries[tag]?.exile?.host;
    const allies = state.alliances ? alliesOf(full, tag) : new Set<string>();
    return [...new Set([...(host ? [host] : []), ...side, ...allies])].filter((t) => t !== tag && mine.has(t) && homeOf(t).ids.length > 0).sort();
  };
  const camps = new Map<string, [string[], string[]]>();
  /**
   * A side with its friends and its enemies over every war its members fight, as a war comes in pieces: the fleets that
   * keep a sea lane open or shut it are all of theirs, not one war's alone. Germany's army in western France in 1941 met
   * the Royal Navy on the sea whichever of its wars it fought France in (`ported`, `kept`, `reach`, `crossing`).
   */
  const widely = (side: string[], enemy: string[]): [string[], string[]] => {
    const key = `${keyOf(side)}|${keyOf(enemy)}`;
    let camp = camps.get(key);
    if (camp) return camp;
    const allies: Set<string> = new Set(side);
    const foes: Set<string> = new Set(enemy);
    for (const w of state.wars) {
      if (w.truce) continue;
      for (const [a, b] of [
        [w.attackers, w.defenders],
        [w.defenders, w.attackers],
      ])
        if (a.some((t) => side.includes(t))) {
          a.forEach((t) => allies.add(t));
          b.forEach((t) => foes.add(t));
        }
    }
    camp = [[...allies], [...foes]];
    camps.set(key, camp);
    return camp;
  };
  /**
   * An island its side holds most of, across a sea it commands (its fleet at least the enemy's): its ports take in its
   * merchant ships, which keep the island supplied as far as the sea lane runs, not only what its landing fleet lifts.
   * Japan landed on Hainan on 10 February 1939 and held most of the island, and the base at Sanya the Malaya invasion
   * fleet sailed from in December 1941, by sea until the end of the war (Wikipedia, Hainan Island Operation; Japanese
   * invasion of Malaya). A beachhead on a corner of an island is a landing, not a port: the landing fleet's lift is its
   * limit (`sea`), as the Chinese army's on Kinmen found in October 1949, cut off when its junks could not come back
   * (Wikipedia, Battle of Guningtou). Without the command of the sea, the lift is the limit too. 0 where it does not apply.
   */
  const kept = (tag: string, id: string, side: string[], enemy: string[], d: number, own: boolean): number => {
    const island = islandOf(index, id);
    if (!island || seaOf(...widely(side, enemy)) < 1) return 0;
    const mine = friends(side);
    // Its side's share of the island, a contested province by the share each side holds of it.
    let held = 0;
    for (const x of island) {
      const r = state.regions[x];
      if (!r) continue;
      if (mine.has(r.controller)) held += r.contested && !mine.has(r.contested) ? 1 - (r.held ?? 0) / 100 : 1;
      else if (r.contested && mine.has(r.contested)) held += (r.held ?? 0) / 100;
    }
    if (held <= island.length / 2) return 0;
    const most = clamp(shipped(tag, id, side, enemy, d), 0.03, 1);
    return most * (own ? 1 : deployed(tag, enemy, d, most));
  };
  /** Each side's ports on a mainland: the parts of its land (`partsOf`) with a coastal province it holds uncontested. */
  const portLabels = new Map<string, Set<number | undefined>>();
  /**
   * The port an army lands at to reach a province over land: its side's coast in the province's land nearest home – the BEF
   * landed at Calais and Boulogne for Flanders, not on the Flemish coast the Germans held.
   */
  const landings = new WeakMap<Map<string, number>, Map<string, string>>();
  const landedAt = (tag: string, id: string, label: Map<string, number>): string => {
    const part = label.get(id);
    const from = homeOf(tag).centre;
    if (part === undefined || !from) return id;
    let known = landings.get(label);
    if (!known) landings.set(label, (known = new Map()));
    const key = `${tag}|${part}`;
    let x = known.get(key);
    if (x !== undefined) return x;
    let best = Infinity;
    x = id;
    for (const [y, n] of label) {
      const at = map?.[y]?.at;
      if (n !== part || !at || !map?.[y]?.coastal || state.regions[y]?.contested || islandOf(index, y)) continue;
      const km = distanceKm(from, at);
      if (km < best) {
        best = km;
        x = y;
      }
    }
    known.set(key, x);
    return x;
  };
  const portsOf = (side: string[], label: Map<string, number>) => {
    const key = keyOf(side);
    let set = portLabels.get(key);
    if (set) return set;
    set = new Set();
    for (const [x, n] of label) {
      const r = state.regions[x];
      if (map?.[x]?.coastal && !r?.contested && !islandOf(index, x)) set.add(n);
    }
    portLabels.set(key, set);
    return set;
  };
  /**
   * A port its side holds on a mainland, with its side's land behind it: its ports take in its merchant ships, which keep
   * its army there supplied as far as the sea lane runs, as on an island its side holds (`kept`) – not only what its
   * landing fleet lifts – and inland as far as its side's land runs from the port (`linkedVia`). The BEF of 1914 came
   * through Le Havre, Rouen and Boulogne; in the Great Retreat its base left Le Havre for Saint-Nazaire on the Atlantic on
   * the orders of 29 August, and was back at Le Havre by October (longlongtrail.co.uk, "Gazetteer of the Western Front:
   * Le Havre and Harfleur base"). A beachhead still contested is a landing, not a port; without the command of the sea
   * (its side's fleet at least the enemy's, and its own: its sea lanes from home open) the landing fleet's lift is the
   * limit – Russia, the Baltic under the German fleet and the Black Sea behind the Ottoman straits, sent four brigades to
   * France and Salonika in 1916 (en.wikipedia.org/wiki/Russian_Expeditionary_Force_in_France). 0 where it does not apply.
   */
  const ported = (tag: string, id: string, side: string[], enemy: string[], d: number, own: boolean): number => {
    const [allies, foes] = widely(side, enemy);
    if (seaOf(allies, foes) < 1 || seaOf([tag], foes) < 1) return 0;
    const label = partsOf(side);
    if (!linkedVia(id, portsOf(side, label), label)) return 0;
    const most = clamp(shipped(tag, landedAt(tag, id, label), side, enemy, d), 0.03, 1);
    return most * (own ? 1 : deployed(tag, enemy, d, most));
  };
  /**
   * A port its side holds on a mainland (`ported`'s), reached in a member's ally's ships from the ally's ports, which the
   * member's army reaches over its side's land: the Afrika Korps went by rail to Naples and in Italian ships to Tripoli
   * from February 1941 (en.wikipedia.org/wiki/Operation_Sonnenblume, revision 1383779192). The ally carries first what of
   * its own army still crosses there (`deployed`); the rest of its lift carries the member's, and keeps supplied what
   * LIFT_MONTHS of it puts ashore (engine/forces.ts liftShare's measure). What sails arrives at the share the enemy's
   * fleet leaves open: the side's command of the water at the port (`seaAt`), whose shortfall from 1 is the blockade's
   * measure (engine/forces.ts OPEN_SEA). From February to May 1941 at least 91% of the supplies for Libya arrived, May the
   * worst month (the same source); the game's fleets of 1940 read 0.92–0.96 at the Libyan ports. Two members carried by
   * one ally each count its whole spare lift [gap]. 0 where no ally carries.
   */
  const lent = (tag: string, id: string, side: string[], enemy: string[], d: number, own: boolean): number => {
    const troops = state.countries[tag]?.economy?.troops ?? 0;
    if (troops <= 0 || settling) return 0;
    const label = partsOf(side);
    if (!linkedVia(id, portsOf(side, label), label)) return 0;
    const mine = homeParts(tag, side, label);
    const at = landedAt(tag, id, label);
    let through: number;
    settle();
    try {
      through = Math.min(1, seaAt(side, enemy, at));
    } finally {
      settling = false;
    }
    const shared = clamp(shipped(tag, at, side, enemy, d), 0.03, 1);
    let best = 0;
    for (const a of side) {
      if (a === tag || ![...homeParts(a, side, label)].some((n) => mine.has(n)) || !sails(a, side, enemy, id, true)) continue;
      // From the ally's ports at home, not its land by the shore.
      const far = fromHome(a, id, true) ?? d;
      const lift = lifter(a)(far, true) * through;
      if (lift <= 0) continue;
      const most = Math.min(shared, (lift * LIFT_MONTHS) / troops);
      if (own) {
        best = Math.max(best, most);
        continue;
      }
      // What of its own army the ally still carries there: none to its own land or land its army marches to.
      const r = state.regions[id];
      let need = 0;
      if (!linkedTo(a, id, side) && !(r?.owner === a && r?.controller === a)) {
        const m = clamp(shipped(a, landedAt(a, id, label), side, enemy, far), 0.03, 1);
        need = (1 - deployed(a, enemy, far, m)) * m * (state.countries[a]?.economy?.troops ?? 0);
      }
      const come = sailing(tag, enemy, d);
      best = Math.max(best, come === null ? most : Math.min(most, Math.max(0, come * lift - need) / troops));
    }
    return best;
  };
  /**
   * How much of an army reaches a shore its side holds by sea: all of it across water its side commands there (`seaAt`,
   * the landing gate's own measure), however wide – the BEF sailed Southampton to Le Havre, Rouen and Boulogne in 1914 and
   * to Cherbourg, Brest and Saint-Nazaire in 1939, 150–400 km, and came whole (L. F. Ellis, The War in France and Flanders,
   * HMSO 1953: 394,165 men by 10 May 1940); elsewhere an expedition's share (SEA_MAX), less with the distance. How fast it
   * builds up is `deployed`. Read from inside that reading (`seaAt`'s air reads `reach`), the expedition's share stands –
   * a guard until air cover is counted from bases without sea reach (docs/todo.md, "An expedition builds up").
   */
  let settling = false;
  /**
   * The readings made while the sea is settled (`settling`), kept for that settling alone, the enemy in their key: nothing
   * is kept outside it while it lasts, so the same question asked twice in it has the same answer – an air force's reach
   * over the airfields near a strait asked for its fighters and again for its bombers. A new settling starts them afresh.
   */
  const settled = { reaches: new Map<string, number>(), airs: new Map<string, { tactical: number; bomber: number }>(), cores: new Map<string, number>() };
  const settle = () => {
    settling = true;
    settled.reaches.clear();
    settled.airs.clear();
    settledTactical.clear();
    settled.cores.clear();
  };
  /**
   * The reach of a country with land of its own read while the sea is settled, kept for every settling: it reads the state
   * alone – while the sea settles `commanded` reads no command and `lent` lends nothing, and it reads no other reach – so
   * a later settling would read it the same, only again. A reach already read outside a settling still comes first.
   */
  const steady = new Map<string, Map<string, number>>();
  /**
   * How many reaches of a country for a side have been read outside a settling (`reaches`), its tag and side joined in the
   * key: an air reach read while the sea settles reads those first, so one kept from an earlier settling stands while
   * none has been added since (`steadyAirs`).
   */
  const readOutside = new Map<string, number>();
  // The provinces each country's reaches for a side were read at outside a settling, in turn (`reaches`' outer key).
  const readOrder = new Map<string, string[]>();
  const steadyAirs = new Map<string, { a: { tactical: number; bomber: number }; at: number }>();
  /**
   * Whether an enemy denies a strait to a side's fleets: it holds a shore of it, or its air within the era's fighter radius
   * outweighs the side's there by day – air where it is based: its own land, land it holds, and its side's land its ships
   * reach, and the land of a country that hosts its garrison (the USAAF in Britain in 1944, the Luftwaffe in Norway from
   * April 1940, the Far East Air Forces at Taegu, and at Itazuke in occupied Japan, in 1950) – the Belts and the Sound under German air in 1939–45, the
   * Dardanelles under Ottoman guns in 1915. The Royal Navy sent only submarines into the Baltic in both wars (PM,
   * 13 December 2026). Open water is never denied: fleets sail past an enemy's coast.
   */
  const { denials, lanes, straitless, reached } = laneCaches(state, index);
  const basedAir = new Map<string, number>();
  const denied = (side: string[], enemy: string[], id: string): boolean => {
    const key = `${keyOf(side)}|${keyOf(enemy)}|${id}`;
    let v = denials.get(key);
    if (v !== undefined) return v;
    const across = straitsOf(index, id);
    v = false;
    if (across.length) {
      if ([id, ...across].some((x) => enemy.includes(state.regions[x]?.controller ?? ""))) v = true;
      else {
        const radius = tacticalRadius(yearOf(state.date));
        const at = map?.[id]?.at;
        const [allies, foes] = widely(side, enemy);
        // Its ships reach a field on its side's land by a course that passes no strait at all: whose air holds a strait is
        // not read from the straits it holds.
        bases++;
        try {
          const dLat = radius / 111;
          const within = (f: [number, number]) => !!at && Math.abs(f[1] - at[1]) <= dLat && distanceKm(f, at) <= radius;
          // A camp's air based within the radius reads the camp and the province alone (its ships' courses here pass no
          // strait at all, whoever the enemy), so it is kept for every enemy (`basedAir`).
          const based = (camp: string[], other: string[]): number => {
            const memo = `${keyOf(camp)}|${id}`;
            let air = basedAir.get(memo);
            if (air === undefined) basedAir.set(memo, (air = basedOf(camp, other)));
            return air;
          };
          const basedOf = (camp: string[], other: string[]): number => {
            if (!at) return 0;
            const fields = bandsOf(camp, Math.floor(at[1] - dLat), Math.floor(at[1] + dLat)).filter((f) => within(f.at));
            return camp.reduce((sum: number, t: string): number => {
              const near: boolean =
                homeOf(t).metro.some((h) => Math.abs(h[1] - at[1]) <= dLat && distanceKm(h, at) <= radius) ||
                fields.some((f) => state.regions[f.id]?.controller === t || sails(t, camp, other, f.id)) ||
                hostedFields(t).some(within);
              return near ? sum + airTag(t) : sum;
            }, 0);
          };
          v = based(foes, allies) > based(allies, foes);
        } finally {
          bases--;
        }
      }
    }
    denials.set(key, v);
    return v;
  };
  /**
   * Whether a member's fleets reach a province's coast, or the port its side lands at for it inland (`landedAt`): a course
   * from its own ports (provinces.ts seaRouteKm) that passes no strait its enemy denies (`denied`) – a denied strait's own
   * shore is reached, as the Allies landed at Gallipoli, but not sailed past.
   */
  const sea = (index as Partial<Pick<MapIndex, "sea">>).sea;
  /** The fields of the countries that host a member's garrison (engine/garrisons.ts): its air is based there too. */
  const hosted = new Map<string, [number, number][]>();
  const hostedFields = (tag: string) => {
    let f = hosted.get(tag);
    if (!f) {
      const hosts = new Set(liveGarrisons(state).filter((g) => g.by === tag).map((g) => g.in));
      f = [];
      if (hosts.size)
        for (const [x, r] of Object.entries(state.regions)) {
          const at = map?.[x]?.at;
          if (at && hosts.has(r.controller ?? r.owner)) f.push(at);
        }
      hosted.set(tag, f);
    }
    return f;
  };
  let bases = 0;
  /**
   * The ports a member's ships sail from: its home's own, or (`joined`, for an army it carries) every port its side holds
   * on land its army marches to from home (`partsOf`) – the Afrika Korps went by rail to Naples and sailed for Tripoli in
   * Italian ships from February 1941 (en.wikipedia.org/wiki/Afrika_Korps).
   */
  const portLists = new Map<string, string[]>();
  const portsFor = (tag: string, side: string[], shores: Record<string, unknown>, joined: boolean) => {
    const key = `${tag}|${keyOf(side)}|${joined ? 1 : 0}`;
    let list = portLists.get(key);
    if (!list) portLists.set(key, (list = portsOfTag(tag, side, shores, joined)));
    return list;
  };
  const portsOfTag = (tag: string, side: string[], shores: Record<string, unknown>, joined: boolean) => {
    const held = (x: string) => !!shores[x] && side.includes(state.regions[x]?.controller ?? "");
    const home = homeOf(tag).ids;
    if (!joined) return home.filter(held);
    const label = partsOf(side);
    const parts = new Set(home.map((x) => label.get(x)).filter((n) => n !== undefined));
    return Object.keys(shores).filter((x) => parts.has(label.get(x) ?? -1) && held(x));
  };
  // The shores each member's ships reach from its ports, by course (`seaReach`), once per member, side and enemy.
  // Whether a list of ports (`portsFor`, kept for the build) reaches a shore straight across open sea, by shore.
  // By the ports themselves, sorted: any one of them that crosses will do.
  const portKeys = new WeakMap<string[], string>();
  const portKey = (ports: string[]) => {
    let pk = portKeys.get(ports);
    if (pk === undefined) portKeys.set(ports, (pk = [...ports].sort().join(",")));
    return pk;
  };
  const straights = new Map<string, Map<string, boolean | undefined>>();
  const straightFrom = (ports: string[], at: string) => {
    const pk = portKey(ports);
    let m = straights.get(pk);
    if (!m) straights.set(pk, (m = new Map()));
    if (m.has(at)) return m.get(at);
    const v = seaStraight(index as MapIndex, ports, at);
    m.set(at, v);
    return v;
  };
  // The shores a list of ports reaches with the same straits shut (`course`: the side and enemy that deny them, or every
  // strait), whoever's ports they are: read once by the ports themselves.
  const reachedBy = new Map<string, Set<string> | undefined>();
  const sailsTo = (key: string, ports: string[], at: string, blocked: (id: string) => boolean, course: string): boolean => {
    if (ports.includes(at)) return true;
    // Straight across open sea from a port (`seaRouteKm` with every shore blocked tries that crossing alone).
    if (straightFrom(ports, at) ?? seaRouteKm(index as MapIndex, ports, at, () => true) < Infinity) return true;
    if (!reached.has(key)) {
      const by = `${portKey(ports)}|${course}`;
      if (!reachedBy.has(by)) reachedBy.set(by, seaReach(index as MapIndex, ports, blocked));
      reached.set(key, reachedBy.get(by));
    }
    const set = reached.get(key);
    return set ? set.has(at) : seaRouteKm(index as MapIndex, ports, at, blocked) < Infinity;
  };
  const sails = (tag: string, side: string[], enemy: string[], id: string, joined = false): boolean => {
    const shores = sea?.shores;
    if (!shores) return true;
    const at = shores[id] ? id : landedAt(tag, id, partsOf(side));
    if (!shores[at]) return true;
    const j = joined ? "|j" : "";
    if (bases > 0) {
      const key = `${tag}|${keyOf(side)}|${at}${j}`;
      let open = straitless.get(key);
      if (open === undefined) {
        open = sailsTo(`b|${tag}|${keyOf(side)}${j}`, portsFor(tag, side, shores, joined), at, (x) => straitsOf(index, x).length > 0, "b");
        straitless.set(key, open);
      }
      return open;
    }
    const key = `${tag}|${keyOf(side)}|${keyOf(enemy)}|${at}${j}`;
    let v = lanes.get(key);
    if (v === undefined) {
      v = sailsTo(`${tag}|${keyOf(side)}|${keyOf(enemy)}${j}`, portsFor(tag, side, shores, joined), at, (x) => denied(side, enemy, x), `${keyOf(side)}|${keyOf(enemy)}`);
      lanes.set(key, v);
    }
    return v;
  };
  /** Whether the side commands the sea at a province (`seaAt`); read from inside that reading, it does not. */
  const commanded = (side: string[], enemy: string[], id: string): boolean => {
    if (settling) return false;
    settle();
    try {
      return seaAt(side, enemy, id) >= 1;
    } finally {
      settling = false;
    }
  };
  const shipped = (tag: string, id: string, side: string[], enemy: string[], d: number) => (commanded(side, enemy, id) ? 1 : SEA_MAX / (1 + d / SEA_SPAN));
  // `built`: as far as its expedition over the sea has come (`deployed`); without it, as far as all of it would – what its
  // enemies prepare against (`potential`).
  const reach = (tag: string, id: string, side: string[], enemy: string[], built = true): number => reachAs(tag, id, side, enemy, built, side.join("+"));
  // `reach` with the side's members joined as given, for a caller that reads many provinces for one side (`forward`).
  const reachAs = (tag: string, id: string, side: string[], enemy: string[], built: boolean, joined: string, enemyJoined?: string): number => {
    const outer = `${tag}:${joined}${built ? "" : ":all"}`;
    let k = reaches.get(outer)?.get(id);
    if (k !== undefined) return k;
    const steadyKey = settling ? `${outer}|${enemyJoined ?? enemy.join("+")}` : undefined;
    const inSettling = steadyKey !== undefined ? `${tag}:${id}:${steadyKey.slice(tag.length + 1)}` : undefined;
    // Without land of its own it reads its bases' reach, which a reading outside the settling may have set since: kept
    // for this settling alone (`settled`).
    const alone = !homeOf(tag).ids.length && !!map?.[id]?.at;
    if (inSettling !== undefined) {
      k = alone ? settled.reaches.get(inSettling) : steady.get(steadyKey!)?.get(id);
      if (k !== undefined) return k;
    }
    const d = fromHome(tag, id);
    if (d === null && map?.[id]?.at && !homeOf(tag).ids.length) {
      // No land of its own: a holder fights from the ground it holds or contests – a rising among its people, a republic on
      // its land while still formally its union's, rebels on theirs (docs/world.md, "A holder with no land of its own");
      // elsewhere it reaches as far as its host's or an ally's home and lift reach, and with neither not at all.
      const r = state.regions[id];
      const there = r?.controller === tag || r?.contested === tag;
      const bases = there ? [] : basesOf(tag, side);
      k = there ? 1 : bases.length ? Math.max(...bases.map((b) => reach(b, id, side, enemy, built))) : 0;
    } else if (d === null) k = 1;
    else {
      // Over land; across a sea into a port its side holds, by ships; onto a hostile shore, what reaches the beach (its numbers bounded by
      // the lift); inland with no road home, no more than what lands on the coast – an encircled army fights with what it carries and what comes by air.
      // A garrison in its own land overseas was there before the war: it does not build up as an expedition does.
      const own = (state.regions[id]?.owner === tag && state.regions[id]?.controller === tag) || !built;
      // Its ships reach the coast from a port its army marches to, or carry nothing there (`sails`).
      const open = sails(tag, side, enemy, id, true);
      const sea = () => {
        if (!open) return 0;
        const most = clamp((naval(tag) * seaOf(...widely(side, enemy)) * SEA_MAX) / (1 + d / SEA_SPAN), 0.03, 1);
        return most * (own ? 1 : deployed(tag, enemy, d, most));
      };
      const coastal = map?.[id]?.coastal;
      k = linkedTo(tag, id, side)
        ? landReach(d)
        : !coastal
          ? Math.max(Math.min(CUT_OFF, sea()), open ? ported(tag, id, side, enemy, d, own) : 0, lent(tag, id, side, enemy, d, own))
          : heldNear(side, id)
            ? Math.max(sea(), kept(tag, id, side, enemy, d, own), open ? ported(tag, id, side, enemy, d, own) : 0, lent(tag, id, side, enemy, d, own))
            : landReach(d);
    }
    // Not kept while read from inside `shipped`'s reading of the sea: it would keep the expedition's share for good.
    if (inSettling === undefined) {
      let byId = reaches.get(outer);
      if (!byId) reaches.set(outer, (byId = new Map()));
      byId.set(id, k);
      if (built) readOutside.set(`${tag}:${joined}`, (readOutside.get(`${tag}:${joined}`) ?? 0) + 1);
      let order = readOrder.get(outer);
      if (!order) readOrder.set(outer, (order = []));
      order.push(id);
    } else if (alone) settled.reaches.set(inSettling, k);
    else {
      let byId = steady.get(steadyKey!);
      if (!byId) steady.set(steadyKey!, (byId = new Map()));
      byId.set(id, k);
    }
    return k;
  };
  // A country's aircraft fly from its own airfields where the province lies within their reach of its land, as far from
  // it as its soldiers' distance from home (`fromHome`), measured from its land outside its colonies, where its air force
  // is: the RAF over Dunkirk from England in 1940, but not all of America's bombers from Okinawa in 1950. Farther, from
  // the airfields of the land its side holds within their reach of the province, as much of them as has come there as its
  // soldiers do (`reach` there): over land as its supply follows, over the sea at its lift's pace – FEAF's F-51s flew from
  // Taegu from 10–15 July 1950 (en.wikipedia.org/wiki/Daegu_International_Airport) and from Kimpo once the Marines took
  // it on 17–18 September (en.wikipedia.org/wiki/Gimpo_International_Airport, both read 12 December 2026) – never past
  // what the ground holds. And from its bases abroad sooner (engine/fronts.ts, GarrisonSeed.base).
  const fields = new Map<string, { id: string; at: [number, number] }[]>();
  // A side's fields by degree of latitude, for the few near a strait (`denied`).
  const bands = new Map<string, Map<number, { id: string; at: [number, number] }[]>>();
  const bandsOf = (side: string[], lo: number, hi: number) => {
    const key = keyOf(side);
    let b = bands.get(key);
    if (!b) {
      b = new Map();
      for (const f of fieldsOf(side)) {
        const k = Math.floor(f.at[1]);
        const list = b.get(k);
        if (list) list.push(f);
        else b.set(k, [f]);
      }
      bands.set(key, b);
    }
    const out: { id: string; at: [number, number] }[] = [];
    for (let k = lo; k <= hi; k++) for (const f of b.get(k) ?? []) out.push(f);
    return out;
  };
  const fieldsOf = (side: string[]) => {
    const key = keyOf(side);
    let f = fields.get(key);
    if (!f) {
      f = [];
      for (const [x, r] of Object.entries(state.regions)) {
        const at = map?.[x]?.at;
        if (at && side.includes(r.controller ?? r.owner)) f.push({ id: x, at });
      }
      fields.set(key, f);
    }
    return f;
  };
  /** The most of a country's aircraft that has come to its side's airfields within `km` of a province (`reach` there). */
  // A side's fields by degree of latitude as their places in its list (`fieldsOf`), for `forward`.
  const rows = new Map<string, Map<number, number[]>>();
  const nearby = new Map<string, { id: string; at: [number, number] }[]>();
  const within = new Map<string, { id: string; at: [number, number] }[]>();
  const nearFields = (side: string[], lat: number, dLat: number) => {
    const key = keyOf(side);
    const list = fieldsOf(side);
    let b = rows.get(key);
    if (!b) {
      b = new Map();
      list.forEach((f, i) => {
        const k = Math.floor(f.at[1]);
        const row = b!.get(k);
        if (row) row.push(i);
        else b!.set(k, [i]);
      });
      rows.set(key, b);
    }
    const lo = Math.floor(lat - dLat);
    const hi = Math.floor(lat + dLat);
    const near = `${key}|${lo}|${hi}`;
    let found = nearby.get(near);
    if (found) return found;
    const out: number[] = [];
    for (let k = lo; k <= hi; k++) for (const i of b.get(k) ?? []) out.push(i);
    // In the list's own order, as a walk over all of it meets them.
    nearby.set(near, (found = out.sort((x, y) => x - y).map((i) => list[i])));
    return found;
  };
  const forward = (tag: string, id: string, side: string[], enemy: string[], km: number) => {
    const at = map?.[id]?.at;
    if (!at) return 0;
    const dLat = km / 111;
    const joined = side.join("+");
    const enemyJoined = enemy.join("+");
    // The side's fields within `km`, in their list's order: the same for each of its members.
    const near = `${keyOf(side)}|${id}|${km}`;
    let list = within.get(near);
    if (!list) within.set(near, (list = nearFields(side, at[1], dLat).filter((f) => !(Math.abs(f.at[1] - at[1]) > dLat || distanceKm(f.at, at) > km))));
    // While the sea settles, a country with land of its own reads at each field the reach read there outside, or else its
    // steady one (`steady`): kept, and only the fields read outside since are read again (`settledForward`).
    if (settling && homeOf(tag).ids.length > 0) return settledForward(tag, id, side, enemy, km, list, joined, enemyJoined);
    let best = 0;
    for (const f of list) {
      best = Math.max(best, reachAs(tag, f.id, side, enemy, true, joined, enemyJoined));
      if (best >= 1) break;
    }
    return best;
  };
  const forwards = new Map<string, { best: number; arg: string | undefined; broke: boolean; seen: number }>();
  const listIds = new WeakMap<{ id: string }[], Set<string>>();
  const settledForward = (tag: string, id: string, side: string[], enemy: string[], km: number, list: { id: string }[], joined: string, enemyJoined: string) => {
    const outer = `${tag}:${joined}`;
    const order = readOrder.get(outer);
    const now = order?.length ?? 0;
    const key = `${outer}|${enemyJoined}|${id}|${km}`;
    const kept = forwards.get(key);
    if (kept && kept.seen === now) return kept.best;
    if (kept && order && !kept.broke && !Number.isNaN(kept.best)) {
      // Each field read outside since changes from its steady reach to that one. Below 1 throughout, the reading in turn
      // finds the largest; one field at 1 or more ends it at that one. Read again in full where the field that held the
      // best falls, or past an end.
      let ids = listIds.get(list);
      if (!ids) listIds.set(list, (ids = new Set(list.map((f) => f.id))));
      const byId = reaches.get(outer);
      let { best, arg } = kept;
      let broke: boolean = kept.broke;
      let again = !byId;
      for (let i = kept.seen; i < now && !again; i++) {
        const f = order[i];
        if (!ids.has(f)) continue;
        const v = byId!.get(f)!;
        if (broke || Number.isNaN(v) || (v < best && (f === arg || arg === undefined))) again = true;
        else if (v >= best) {
          best = v;
          arg = f;
          broke = v >= 1;
        }
      }
      if (!again) {
        forwards.set(key, { best, arg, broke, seen: now });
        return best;
      }
    }
    let best = 0;
    let arg: string | undefined;
    let broke = false;
    for (const f of list) {
      const before = best;
      best = Math.max(best, reachAs(tag, f.id, side, enemy, true, joined, enemyJoined));
      if (best !== before) arg = f.id;
      if (best >= 1) {
        broke = true;
        break;
      }
    }
    forwards.set(key, { best, arg, broke, seen: readOrder.get(outer)?.length ?? 0 });
    return best;
  };
  const airs = new Map<string, { tactical: number; bomber: number }>();
  const airReach = (tag: string, id: string, side: string[], enemy: string[]) => {
    const key = `${tag}:${id}:${side.join("+")}`;
    let a = airs.get(key);
    if (a) return a;
    const inSettling = settling ? `${key}|${enemy.join("+")}` : undefined;
    // A country with land of its own reads, while the sea settles, its steady reaches and those read outside (`steady`).
    const landed = homeOf(tag).ids.length > 0;
    const outside = `${tag}:${side.join("+")}`;
    if (inSettling !== undefined) {
      a = settled.airs.get(inSettling);
      if (a) return a;
      const kept = landed ? steadyAirs.get(inSettling) : undefined;
      if (kept && kept.at === (readOutside.get(outside) ?? 0)) return kept.a;
    }
    const r = reach(tag, id, side, enemy);
    const d = fromHome(tag, id, true);
    const year = yearOf(state.date);
    const by = (km: number) => (d !== null && d <= km ? 1 : Math.max(r, forward(tag, id, side, enemy, km)));
    a = { tactical: by(tacticalRadius(year)), bomber: by(bombRange(year)) };
    if (inSettling === undefined) airs.set(key, a);
    else {
      settled.airs.set(inSettling, a);
      if (landed) steadyAirs.set(inSettling, { a, at: readOutside.get(outside) ?? 0 });
    }
    return a;
  };
  /**
   * A country's fighters' reach for a side's cover (`airCover`). While the sea settles nothing else reads an air reach,
   * and its bombers' reach there is read for nothing: the fighters' alone is read, as `airReach` reads it (kept for the
   * settling, and for a landed country while no reach of it has been read outside since). Outside, `airReach` itself.
   */
  const settledTactical = new Map<string, number>();
  const steadyTactical = new Map<string, { t: number; at: number }>();
  const airTactical = (tag: string, id: string, side: string[], enemy: string[]): number => {
    if (!settling) return airReach(tag, id, side, enemy).tactical;
    const key = `${tag}:${id}:${side.join("+")}`;
    const a = airs.get(key);
    if (a) return a.tactical;
    const inSettling = `${key}|${enemy.join("+")}`;
    const landed = homeOf(tag).ids.length > 0;
    const outside = `${tag}:${side.join("+")}`;
    const full = settled.airs.get(inSettling);
    if (full) return full.tactical;
    const keptFull = landed ? steadyAirs.get(inSettling) : undefined;
    if (keptFull && keptFull.at === (readOutside.get(outside) ?? 0)) return keptFull.a.tactical;
    let t = settledTactical.get(inSettling);
    if (t !== undefined) return t;
    const kept = landed ? steadyTactical.get(inSettling) : undefined;
    if (kept && kept.at === (readOutside.get(outside) ?? 0)) return kept.t;
    const r = reach(tag, id, side, enemy);
    const d = fromHome(tag, id, true);
    const km = tacticalRadius(yearOf(state.date));
    t = d !== null && d <= km ? 1 : Math.max(r, forward(tag, id, side, enemy, km));
    settledTactical.set(inSettling, t);
    if (landed) steadyTactical.set(inSettling, { t, at: readOutside.get(outside) ?? 0 });
    return t;
  };
  // Each member's heartland in its side's land: the part its capital lies in, or with the capital lost where most of its
  // people live, and where it is ruled from.
  const heartlands = new Map<string, { part: Set<number | undefined>; from: [number, number] | null | undefined }>();
  const heartlandOf = (tag: string, side: string[], label: Map<string, number>) => {
    const key = `${tag}|${keyOf(side)}`;
    let h = heartlands.get(key);
    if (!h) {
      const cap = capitalOf(state, tag, map);
      const held = cap.id !== undefined && label.has(cap.id);
      h = { part: new Set([held ? label.get(cap.id!) : mainPart(tag, label)]), from: held ? cap.at : homeOf(tag).centre };
      heartlands.set(key, h);
    }
    return h;
  };
  const cores = new Map<string, number>();
  const core = (tag: string, id: string, side: string[], enemy: string[]): number => {
    const at = map?.[id]?.at;
    if (!at || !homeOf(tag).ids.length) return 1;
    const key = `${tag}:${id}:${side.join("+")}|${enemy.join("+")}`;
    let k = cores.get(key);
    if (k !== undefined) return k;
    if (settling) {
      k = settled.cores.get(key);
      if (k !== undefined) return k;
    }
    const label = partsOf(side);
    const { part, from } = heartlandOf(tag, side, label);
    // Over the sea the ships carry the home army as they carry an expedition, but its garrison is there before the war: no
    // build-up. An army abroad on its friend's land – the BEF in France – is an expedition there, on its budget
    // (engine/fronts.ts seaBudget), however full its reach (`shipped`).
    const was = settling;
    k = part.has(undefined) || !from || linkedVia(id, part, label) ? 1 : clamp((naval(tag) * seaOf(side, enemy) * SEA_MAX) / (1 + distanceKm(from, at) / SEA_SPAN), 0.03, 1);
    if (!was) cores.set(key, k);
    else settled.cores.set(key, k);
    return k;
  };

  // Where each side's landings began: the turn a contest of the province by one of its members opened (the chronicle's record).
  let landed: Map<string, { by: string; from: string }> | null = null;
  const landedOn = (id: string) => {
    if (!landed) {
      landed = new Map();
      for (const e of state.chronicle ?? [])
        for (const c of e.applied) {
          if (c.kind === "contest" && c.was === undefined) landed.set(c.region, { by: c.by, from: e.from });
          else if ((c.kind === "occupy" || c.kind === "repel") && "region" in c) landed.delete(c.region);
        }
    }
    return landed.get(id);
  };
  // Each country's beachheads: provinces it fights in on a hostile shore, which its lift is shared between.
  const beachheads = new Map<string, number>();
  // The coastal provinces anyone fights in, and who: found once, not once a country.
  let shoreFights: [string, string][] | null = null;
  const beachheadsOf = (tag: string, side: string[]) => {
    let n = beachheads.get(tag);
    if (n === undefined) {
      shoreFights ??= Object.entries(state.regions).flatMap(([id, r]): [string, string][] => (r.contested && map?.[id]?.coastal ? [[id, r.contested]] : []));
      n = 0;
      for (const [id, by] of shoreFights) if (by === tag && !heldNear(side, id)) n += 1;
      beachheads.set(tag, n);
    }
    return n;
  };
  // The coastal provinces each side holds in each part of its land, for the sea a landing crosses.
  const shores = new Map<string, Map<number, string[]>>();
  const shoresOf = (side: string[]) => {
    const key = keyOf(side);
    let byPart = shores.get(key);
    if (byPart) return byPart;
    byPart = new Map();
    const label = partsOf(side);
    for (const [id, l] of label) if (map?.[id]?.coastal) (byPart.get(l) ?? byPart.set(l, []).get(l)!).push(id);
    shores.set(key, byPart);
    return byPart;
  };
  const crossings = new Map<string, number>();
  /**
   * The sea a member's landing crosses, by the course its ships sail (provinces.ts seaRouteKm), km. A side whose fleets
   * match all its enemies' – in every war its members fight, as a war comes in pieces (seaOf at its cap) – sails safely to
   * any port its members hold and crosses from the nearest: the Americans of June 1944 from England, the British of 1915
   * from Egypt and Mudros. A weaker one sails from its own ports
   * at home, where its fleet lies – Germany's of 1914 from the North Sea round Iberia to Corsica, never across France, and
   * not from Tsingtao or Dar es Salaam, where it had a cruiser or two (the East Asia Squadron, the Königsberg). With no
   * port of its own at home, from its side's there; with none of those, from its side's that its troops reach by land
   * from home. Never from a neutral ally's: Italy, still of the Triple Alliance, kept its ports shut to Germany in 1914.
   */
  const crossing = (tag: string, id: string, side: string[], enemy: string[]) => {
    const key = `${tag}:${id}:${keyOf(side)}|${keyOf(enemy)}`;
    let gap = crossings.get(key);
    if (gap !== undefined) return gap;
    const label = partsOf(side);
    const byPart = shoresOf(side);
    const ours = (q: string) => side.includes(state.regions[q]?.controller);
    const [allies, foes] = widely(side, enemy);
    if (seaOf(allies, foes) >= 1) {
      gap = map?.[id]?.at ? seaRouteKm(index as MapIndex, [...byPart.values()].flat().filter(ours), id) : Infinity;
      crossings.set(key, gap);
      return gap;
    }
    const main = mainPart(tag, label);
    const home = main === undefined ? [] : (byPart.get(main) ?? []).filter(ours);
    const own = home.filter((q) => state.regions[q]?.controller === tag);
    const ports = own.length ? own : home.length ? home : [...homeParts(tag, side, label)].flatMap((l) => (l === undefined ? [] : (byPart.get(l) ?? []))).filter(ours);
    gap = map?.[id]?.at ? seaRouteKm(index as MapIndex, ports, id) : Infinity;
    crossings.set(key, gap);
    return gap;
  };
  const lifts = new Map<string, number>();
  const lift = (tag: string, id: string, side: string[], enemy: string[]) => {
    const p = map?.[id];
    if (!p?.at || !p.coastal) return Infinity;
    const key = `${tag}:${id}:${side.join("+")}|${enemy.join("+")}`;
    let cap = lifts.get(key);
    if (cap !== undefined) return cap;
    if (linkedTo(tag, id, side) || heldNear(side, id)) cap = Infinity;
    else {
      const gap = crossing(tag, id, side, enemy);
      if (!(gap < Infinity)) cap = 0;
      else {
        const troops = state.countries[tag]?.economy?.troops ?? 0;
        // An assault on a defended shore needs assault lift: landing ships and transports, not warships, and boats of every
        // kind only across a strait the army crosses as land (STRAIT_LINK_KM: Kerch 1941–43, Messina 1943). A port its side
        // holds or that is left open takes shipping, not assault lift (`linkedTo`, `heldNear` above).
        const carried = lifter(tag)(gap, false, false) + (gap <= STRAIT_LINK_KM ? improvisedLift(troops, gap) : 0);
        // An enemy fleet in the way hinders a landing, less across a narrow strait; command of the air helps it.
        const sea = 1 - (1 - seaOf(side, enemy)) * Math.min(1, gap / HINDER_KM);
        // Built up from the day the landing began; one not yet made lands what half the turn brings.
        const r = state.regions[id];
        const began = r?.contested && side.includes(r.contested) ? landedOn(id) : undefined;
        const monthsIn = r?.contested && side.includes(r.contested) ? (began ? yearsFrom(began.from, midTurn) * 12 : LIFT_MONTHS) : months / 2;
        const built = Math.min(1, (0.5 + monthsIn) / LIFT_MONTHS);
        cap = (carried * LIFT_MONTHS * sea * airOver(side, enemy) * built) / Math.max(1, beachheadsOf(tag, side));
      }
    }
    lifts.set(key, cap);
    return cap;
  };
  const overseas = (tag: string, id: string, side: string[], enemy: string[]) => {
    if (!map?.[id]?.coastal || !islandOf(index, id) || linkedTo(tag, id, side)) return 1;
    return (0.5 + 0.5 * seaOf(side, enemy)) * airOver(side, enemy);
  };
  const perKm = frontageAt(yearOf(state.date));
  const frontage = (id: string) => {
    const area = map?.[id]?.area;
    return area ? perKm * Math.sqrt(area) : Infinity;
  };
  const home = (side: string[], id: string) => (side.includes(state.regions[id]?.owner ?? "") ? HOME_EDGE : 1);
  const partisans = (side: string[], id: string) => {
    let worst = 0;
    for (const n of [id, ...(index.neighbors[id] ?? [])]) {
      const r = state.regions[n];
      if (r?.resistance && side.includes(r.controller) && !side.includes(r.resistance.of)) worst = Math.max(worst, r.resistance.level);
    }
    return 1 - (0.3 * worst) / 100;
  };
  const limits = new Map<string, boolean>();
  const limited = (war: War) => {
    let l = limits.get(war.id);
    if (l === undefined) limits.set(war.id, (l = limitedAims(full, war)));
    return l;
  };
  const part = (side: string[], id: string) => partsOf(side).get(id);
  const arrivals = new Map<string, number>();
  const arrived = (tag: string, war: War, id: string, side: string[]) => {
    const key = `${war.id}|${tag}|${id}`;
    let k = arrivals.get(key);
    if (k !== undefined) return k;
    if (!linkedTo(tag, id, side)) k = 1;
    else {
      // Months from the turn's start: the member's entry into the war, and the day its soldiers reach the province.
      const at = (date: string) => ((Date.parse(date) - Date.parse(state.date)) / YEAR_MS) * 12;
      const entered = enteredOn(war, tag, reading.entries);
      const ordered = mobilisedOn(state, tag);
      const from = ordered && ordered < entered ? ordered : entered;
      const come = at(from) + CONCENTRATE * MOBILISE_MONTHS[state.scenarioId ?? "2022"] + (fromHome(tag, id) ?? 0) / DEPLOY_KM;
      const begun = Math.max(0, at(entered));
      k = months > begun ? clamp((months - Math.max(come, begun)) / (months - begun), 0, 1) : come <= begun ? 1 : 0;
    }
    arrivals.set(key, k);
    return k;
  };
  const covers = new Map<string, { mine: number; theirs: number }>();
  /**
   * The air over a province: each country's fighters as far as they fly there from where they are based (`airReach`) –
   * its metropolitan land within the era's radius, or the airfields its side holds near, as much as has come there. With
   * `opening`, the enemy's only from its own metropolitan land within the radius: in a war's first days what is still to
   * come has not come (`commandsAt`) – the RAF had no fighters in Norway on 9 April 1940, the Far East Air Force lost half
   * its bombers at Clark Field on the first day (en.wikipedia.org/wiki/Attack_on_Clark_Field).
   */
  const airCover = (side: string[], enemy: string[], id: string, opening = false) => {
    const key = `${keyOf(side)}|${keyOf(enemy)}|${id}|${opening ? 1 : 0}`;
    let v = covers.get(key);
    if (v) return v;
    const [allies, foes] = widely(side, enemy);
    const radius = tacticalRadius(yearOf(state.date));
    const cover = (camp: string[], other: string[], based: boolean) =>
      camp.reduce((sum, tag) => {
        const d = fromHome(tag, id, true);
        const k = based ? (d !== null && d <= radius ? 1 : 0) : airTactical(tag, id, camp, other);
        return k > 0 ? sum + airTag(tag) * k : sum;
      }, 0);
    covers.set(key, (v = { mine: cover(allies, foes, false), theirs: cover(foes, allies, opening) }));
    return v;
  };
  const locals = new Map<string, number>();
  const seaAt = (side: string[], enemy: string[], id: string) => {
    const key = `${keyOf(side)}|${keyOf(enemy)}|${id}`;
    let v = locals.get(key);
    if (v !== undefined) return v;
    const [allies, foes] = widely(side, enemy);
    const { mine: mineAir, theirs: theirAir } = airCover(side, enemy, id);
    const under = (a: number, b: number) => (a + b > 0 ? a / (a + b) : 0);
    const afloat = (camp: string[], other: string[]) =>
      camp.reduce((sum, tag) => {
        // Only a fleet that sails there (`sails`): none through a strait its enemy denies.
        if (!sails(tag, camp, other, id)) return sum;
        // From where its fleet is based: its metropolitan land (`fromHome`), not a colony it holds by the target.
        const d = fromHome(tag, id, true);
        return sum + seaTag(tag) / (1 + (d ?? 0) / SEA_SPAN);
      }, 0);
    const ratio = (a: number, b: number) => (a + b > 0 ? (2 * a) / (a + b) : 1);
    const mine = afloat(allies, foes);
    const theirs = afloat(foes, allies);
    // A crossing is made by day and by night: by day each fleet as far as the enemy's air does not hold the sky over it,
    // by night the fleets alone. The Luftwaffe held the day over Crete, and the Royal Navy turned the seaborne echelons
    // back by night on 21–22 May 1941 (en.wikipedia.org/wiki/Battle_of_Crete): command needs both.
    const day = ratio(mine * (1 - under(theirAir, mineAir)), theirs * (1 - under(mineAir, theirAir)));
    locals.set(key, (v = Math.min(day, ratio(mine, theirs))));
    return v;
  };
  const potential = (tag: string, id: string, side: string[], enemy: string[]) => reach(tag, id, side, enemy, false);
  const readingOf = (of: object, at: object | null) => (of === state && at === map ? reading : undefined);
  return { force, reach, potential, core, part, lift, overseas, across, seaAt, airCover, frontage, home, partisans, limited, will, arrived, airReach, sent, readingOf };
}

/** One side's means in a war, for the game master and the player: weighed by each member's strength. */
export interface SideMeans {
  /** Readiness, %. */
  ready: number;
  /** Strength that reaches the front from home, %. */
  reach: number;
  will: number;
  weary: number;
  /** Troops tied down by partisans in the land it occupies, % of its armies. */
  rear: number;
  /** Provinces of its occupations in revolt. */
  revolts: number;
  /** It fights for the land next to its own only (the attackers' side). */
  limited: boolean;
  /** Its command and doctrine, weighed by its members' power (engine/command.ts). */
  command?: number;
}

/** One member's means in a war: readiness, reach and the share tied down as fractions, will and weariness 0–100. */
export interface MemberMeans {
  tag: string;
  ready: number;
  reach: number;
  will: number;
  weary: number;
  tied: number;
  revolts: number;
}

/**
 * Each member's and each side's means in a war. `front` is the war's front
 * provinces (engine/fronts.ts warFront), for reach; without the map, reach is
 * full. `means` lets a caller reuse one turn's front means for every war.
 */
export function warMeans(
  state: GameState,
  war: War,
  index: Pick<MapIndex, "neighbors" | "regions"> | null,
  front: string[] = [],
  means: FrontMeans = index ? frontMeans(state, index) : NEUTRAL,
): { attackers: SideMeans; defenders: SideMeans; members: MemberMeans[] } {
  const map = index?.regions ?? null;
  const reading = means.readingOf?.(state, map) ?? readState(state, map);
  const members: MemberMeans[] = [];
  /** A member's reach at a front province, with what its lift lands there on a hostile shore against what it would bring. */
  const shownReach = (tag: string, id: string, tags: string[], enemy: string[]) => {
    const k = means.reach(tag, id, tags, enemy);
    const cap = means.lift(tag, id, tags, enemy);
    if (!(cap < Infinity)) return k;
    const wanted = ((state.countries[tag]?.economy?.troops ?? 0) * k) / Math.max(1, front.length);
    return wanted > 0 ? k * Math.min(1, cap / wanted) : k;
  };
  const side = (tags: string[], enemy: string[], attackers: boolean): SideMeans => {
    let weight = 0;
    const sum = { ready: 0, reach: 0, will: 0, weary: 0, rear: 0, command: 0 };
    let revolts = 0;
    for (const tag of tags) {
      const rest = resistanceOf(state, tag, map, reading);
      const m: MemberMeans = {
        tag,
        ready: readiness(state, tag, reading),
        reach: front.length && index ? front.reduce((s, id) => s + shownReach(tag, id, tags, enemy), 0) / front.length : 1,
        will: willToFight(state, tag, map, reading),
        weary: warWeariness(state, tag, map, reading),
        tied: rest.share,
        revolts: rest.provinces,
      };
      members.push(m);
      const w = Math.max(1, combatPower(state, tag));
      weight += w;
      sum.ready += w * m.ready;
      sum.reach += w * m.reach;
      sum.will += w * m.will;
      sum.weary += w * m.weary;
      sum.rear += w * m.tied;
      sum.command += w * commandOf(state, tag);
      revolts += m.revolts;
    }
    const avg = (v: number) => (weight > 0 ? v / weight : 0);
    return {
      ready: round(avg(sum.ready) * 100),
      reach: round(avg(sum.reach) * 100),
      will: round(avg(sum.will)),
      weary: round(avg(sum.weary)),
      rear: round(avg(sum.rear) * 100),
      revolts,
      limited: attackers && means.limited(war),
      command: Math.round(avg(sum.command) * 100) / 100,
    };
  };
  return { attackers: side(war.attackers, war.defenders, true), defenders: side(war.defenders, war.attackers, false), members };
}

/** A war's means in one line for the game master: "means A/D: ready 82/57%, reach 100/31%, will 58/81, weary 12/9, tied down by partisans 4/0%". */
export function meansLine(m: { attackers: SideMeans; defenders: SideMeans }): string {
  const a = m.attackers;
  const d = m.defenders;
  const rear = a.rear || d.rear ? `, tied down by partisans ${a.rear}/${d.rear}%` : "";
  // Command and doctrine as Dupuy's CEV: 1 a competent army of its day (engine/command.ts).
  const command = a.command !== undefined && d.command !== undefined ? `, command and doctrine ${a.command}/${d.command}` : "";
  return `means A/D: ready ${a.ready}/${d.ready}%, reach ${a.reach}/${d.reach}%, will ${a.will}/${d.will}, weary ${a.weary}/${d.weary}${command}${rear}${a.limited ? ", A fights for limited aims" : ""}`;
}

// --- The turn: resistance in occupied land, the partisans' toll, weariness at home ---

/** Where a province's resistance heads, 0–100. `owners` is every country that owns land. */
function hostility(state: GameState, id: string, r: RegionState, rec: Resistance, neighbors: Record<string, string[]> | null, to: string, owners: Set<string>, kin = false): number {
  const holder = r.controller;
  // A provisional government rules as its patron would; its people's acceptance of it calms or stirs them (engine/provisional.ts).
  const client = state.countries[holder]?.client;
  let t = HOSTILITY * OCCUPIER[regimeOf(state, client?.patron ?? holder)];
  if (client) t *= PUPPET - client.accepted / 100;
  else {
    // Their own government on its way under this holder eases them a little.
    const own = Object.values(state.countries).find((c) => c.client?.patron === holder && (c.client.of === rec.of || c.tag === rec.of) && !c.dormant)?.client;
    if (own) t *= 1 - (0.3 * own.accepted) / 100;
  }
  // A civil war or a divided nation: most of the holder's own people live in the same country of today (the two Vietnams, the two
  // Germanies) – its people are the same people, many of them with it; it is not a foreign occupation.
  if (kin) t *= KIN;
  // A claimant that takes land it calls its own finds some who welcome it.
  if ((state.countries[holder]?.course?.aims ?? []).some((a) => a.kind === "reclaim" && a.target === rec.of)) t *= 0.75;
  // The fighting next door keeps people's anger up – their own side's troops in sight; their country gone, hope ebbs.
  const friends = new Set(state.wars.flatMap((w) => (w.attackers.includes(rec.of) ? w.attackers : w.defenders.includes(rec.of) ? w.defenders : [])));
  if (neighbors && (neighbors[id] ?? []).some((n) => friends.has(state.regions[n]?.controller ?? "") || friends.has(state.regions[n]?.contested ?? ""))) t *= 1.1;
  const nation = state.countries[rec.of];
  if (!owners.has(rec.of) && !nation?.dormant && !nation?.exile) t *= 0.7;
  // After a peace, acceptance builds over years, and nobody fights on for a war that is over.
  if (rec.peace) t *= 0.6 * Math.exp(-yearsFrom(rec.peace, to) / ACCEPTANCE_YEARS);
  return clamp(t, 0, 100);
}

/** Moves a level toward its target over a period, faster up than down. */
function settleLevel(level: number, target: number, years: number): number {
  const half = target > level ? RISE : FALL;
  return level + (target - level) * (1 - 0.5 ** (years / half));
}

/**
 * The turn's resistance: a province an enemy took in a war this turn becomes
 * its people's to resist; one it annexed by conquest too, with the clock of
 * acceptance started; one back in its people's hands is free of it, and one
 * long accepted forgets it. Every level heads to where hostility puts it.
 * Mutates `next.regions`.
 */
export function moveResistance(before: GameState, next: GameState, ctx: { to: string; years: number; neighbors?: Record<string, string[]> | null; map?: Record<string, MapRegion> | null }): void {
  const neighbors = ctx.neighbors ?? null;
  const owners = new Set(Object.values(next.regions).map((r) => r.owner));
  // The country of today most of each holder's own people live in (the map's adm0): a civil war or a divided nation is
  // fought inside it. A province it owns elsewhere does not make another country its own: Japan's Kwantung (Dalian) made
  // all of occupied China kin, Germany's Danzig, Memel and Königsberg Poland, Lithuania and Russia, Italy's Istria and
  // Zara Slovenia and Croatia, halving their hostility.
  const people = new Map<string, Map<string, number>>();
  if (ctx.map)
    for (const [id, r] of Object.entries(next.regions)) {
      const code = ctx.map[id]?.adm0;
      if (!code || r.owner !== r.controller) continue;
      const of = people.get(r.owner) ?? people.set(r.owner, new Map()).get(r.owner)!;
      of.set(code, (of.get(code) ?? 0) + peopleIn(r, ctx.map[id]));
    }
  const home = new Map<string, string>();
  for (const [tag, of] of people) home.set(tag, [...of].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0]);
  const kinOf = (id: string, holder: string) => Boolean(ctx.map?.[id]?.adm0 && home.get(holder) === ctx.map[id].adm0);
  for (const [id, r] of Object.entries(next.regions)) {
    const was = before.regions[id];
    let rec = r.resistance;
    if (rec && r.controller === rec.of && (r.owner === rec.of || !warBetween(next, r.owner, rec.of))) {
      delete r.resistance;
      continue;
    }
    if (!rec) {
      const changed = was && was.controller !== r.controller;
      const occupied = changed && r.controller !== r.owner && warBetween(next, r.controller, r.owner);
      const conquered = was && was.owner !== r.owner && was.controller !== r.controller && warBetween(before, was.owner, r.owner);
      if (!occupied && !conquered) continue;
      rec = { of: occupied ? r.owner : was!.owner, level: 0 };
      if (conquered && !warBetween(next, r.owner, rec.of)) rec.peace = ctx.to;
      rec.level = ORGANISING * hostility(next, id, r, rec, neighbors, ctx.to, owners, kinOf(id, r.controller));
      r.resistance = { ...rec, level: round2(rec.level) };
      continue;
    }
    // A peace that left the province with its holder starts the people's acceptance.
    if (!rec.peace && r.owner === r.controller && !warBetween(next, r.controller, rec.of)) rec = { ...rec, peace: ctx.to };
    const level = settleLevel(rec.level, hostility(next, id, r, rec, neighbors, ctx.to, owners, kinOf(id, r.controller)), ctx.years);
    if (rec.peace && level < 5 && yearsFrom(rec.peace, ctx.to) > 2 * ACCEPTANCE_YEARS) {
      delete r.resistance;
      continue;
    }
    r.resistance = { ...rec, level: round2(level) };
  }
}

/**
 * The partisans' toll this period: soldiers of the occupier killed and
 * wounded, added to the record of the war it fights against the province's
 * people, if that war goes on; the killed and the badly wounded leave its
 * army (engine/army.ts). Mutates `next`.
 */
export function partisanLosses(next: GameState, years: number, map?: Record<string, MapRegion> | null): void {
  const toll = new Map<string, number>();
  for (const [id, r] of Object.entries(next.regions)) {
    if (!r.resistance) continue;
    const war = warBetween(next, r.controller, r.resistance.of);
    if (!war || war.truce) continue;
    const key = `${war.id}|${r.controller}`;
    toll.set(key, (toll.get(key) ?? 0) + revolt(r, map?.[id]) * GARRISON * PARTISAN_TOLL * years);
  }
  for (const [key, killed] of toll) {
    if (killed < 0.001) continue;
    const [warId, tag] = key.split("|");
    const war = next.wars.find((w) => w.id === warId);
    if (!war) continue;
    const had = war.losses?.[tag];
    const r3 = (n: number) => Math.round(n * 1000) / 1000;
    // The toll joins the period's part too (WarLosses.last), begun by the fighting's record this turn or here.
    const last = had?.last?.turn === next.turn ? had.last : { turn: next.turn, killed: 0, wounded: 0 };
    war.losses = {
      ...war.losses,
      [tag]: { ...had, killed: r3((had?.killed ?? 0) + killed), wounded: r3((had?.wounded ?? 0) + 2 * killed), last: { ...last, killed: r3(last.killed + killed), wounded: r3(last.wounded + 2 * killed) } },
    };
    loseSoldiers(next, tag, killed + 2 * killed * WOUNDED_LOST);
  }
}

/**
 * War-weariness at home: abroad, a war's losses hold support below where the
 * economy and the years of war (engine/abroad.ts) put it – about fifteen
 * points at the heaviest losses, the one place support abroad pays for the
 * war's dead; for the player, they keep unrest from falling below four
 * tenths of the weariness: the floor returned, applied with the turn's other
 * floors (engine/outcome.ts). Runs after politics abroad have moved. Mutates `next`.
 */
export function wearinessAtHome(next: GameState, years: number, map?: Record<string, MapRegion> | null, reading = readState(next, map)): number {
  const pace = 1 - 0.5 ** (years / 0.5);
  for (const [tag, c] of Object.entries(next.countries)) {
    if (tag === next.player || !c.domestic || !warsOf(next, tag).length) continue;
    const { pain } = wearinessParts(next, tag, map, reading);
    if (pain <= 0) continue;
    c.domestic = { ...c.domestic, support: Math.round(clamp(c.domestic.support - 15 * pain * pace, 5, 90) * 100) / 100 };
  }
  return weariFloor(next, map, reading);
}

/** The floor war-weariness puts under the player's unrest: four tenths of it, none at peace. */
export function weariFloor(state: MeansState & Pick<GameState, "player"> & Partial<Pick<GameState, "politics">>, map?: Record<string, MapRegion> | null, reading = readState(state, map)): number {
  if (!state.politics || !warsOf(state, state.player).length) return 0;
  return round(0.4 * warWeariness(state, state.player, map, reading));
}

/**
 * A side whose will has broken seeks terms: its principal (the strongest of
 * its members, whose peace ends the war) weighs asking for peace – a peace
 * plan at its secret decision, which the engine's plans then carry on
 * (engine/intentions.ts), the enemy's acceptance and the terms with it. By
 * seeded dice, never for the player's government, whose orders decide, and
 * never twice for one war. Mutates `next.plans`.
 */
export function seekTerms(next: GameState, ctx: { turn: number; to: string; years: number; map?: Record<string, MapRegion> | null }, reading = readState(next, ctx.map)): void {
  const plans = next.plans;
  if (!plans) return;
  const power = powers(next, landHolders(next));
  const principal = (side: string[]) => [...side].sort((a, b) => (power.get(b) ?? 0) - (power.get(a) ?? 0) || a.localeCompare(b))[0];
  const chance = 1 - Math.exp(-SEEK_TERMS * ctx.years);
  for (const war of next.wars) {
    if (war.truce) continue;
    for (const [side, other] of [
      [war.attackers, war.defenders],
      [war.defenders, war.attackers],
    ]) {
      const tag = principal(side);
      const enemy = principal(other);
      if (!tag || !enemy || tag === next.player || !next.countries[tag]?.domestic) continue;
      if (plans.some((p) => !p.end && p.kind === "peace" && p.by === tag && p.war === war.id)) continue;
      if (willToFight(next, tag, ctx.map, reading) >= BROKEN) continue;
      if (roll(next.seed ?? next.id, ctx.turn, `terms:${tag}:${war.id}`) >= chance) continue;
      plans.push({ id: `t${ctx.turn}-${tag}-${war.id}`, kind: "peace", by: tag, target: enemy, war: war.id, cause: "weariness", stage: "decision", since: ctx.to, moved: ctx.to });
    }
  }
}

/**
 * The whole turn's means, after politics abroad have moved: resistance, the partisans' toll, weariness at home, and terms
 * sought where the will has broken. Strategic bombing's toll on output – its plants inside it – is one loss of level, kept
 * with the economy's others and given back once the bombers stop (engine/economy.ts outputLosses).
 */
export function applyWarMeans(before: GameState, next: GameState, ctx: { to: string; years: number; map?: Record<string, MapRegion> | null; neighbors?: Record<string, string[]> | null }): number {
  moveResistance(before, next, ctx);
  partisanLosses(next, ctx.years, ctx.map);
  const reading = readState(next, ctx.map);
  // The floor weariness puts under the player's unrest: engine/outcome.ts applies the turn's floors together.
  const floor = wearinessAtHome(next, ctx.years, ctx.map, reading);
  seekTerms(next, { turn: before.turn, to: ctx.to, years: ctx.years, map: ctx.map }, reading);
  return floor;
}

/**
 * Resistance for a save from before it (save step 26): every province an
 * enemy took in play, by the chronicle's record of its occupation, gets its
 * people's resistance, grown for the time it has been held.
 */
export function seedResistance<T extends GameState>(state: T): T {
  const taken = new Map<string, { to: string; date: string }>();
  for (const e of state.chronicle) for (const c of e.applied) if (c.kind === "occupy" && c.from !== c.to) taken.set(c.region, { to: c.to, date: e.to });
  if (!taken.size) return state;
  const owners = new Set(Object.values(state.regions).map((r) => r.owner));
  let regions: Record<string, RegionState> | undefined;
  for (const [id, t] of taken) {
    const r = state.regions[id];
    if (!r || r.resistance || r.controller !== t.to || r.controller === r.owner || !warBetween(state, r.controller, r.owner)) continue;
    regions ??= { ...state.regions };
    const rec: Resistance = { of: r.owner, level: 0 };
    const target = hostility(state, id, r, rec, null, state.date, owners);
    regions[id] = { ...r, resistance: { of: r.owner, level: round2(settleLevel(ORGANISING * target, target, yearsFrom(t.date, state.date))) } };
  }
  return regions ? { ...state, regions } : state;
}

/** Where a province's people stand against its holder, for the province's card: their country, the resistance and whether a peace has begun their acceptance. */
export function provinceResistance(r: RegionState | undefined): Resistance | null {
  return r?.resistance && r.resistance.level >= 1 && r.controller !== r.resistance.of ? r.resistance : null;
}
