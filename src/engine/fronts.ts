import { fightsIn, garrisonShare, liveGarrisons, standsIn } from "./garrisons";
import { baseLevel, combatParts, combatPower, fieldedParts, heldParts, splitStrength } from "./arsenal";
import { addStep, daysBetween, yearOf } from "./calendar";
import { bombRange } from "./civilians";
import { capitalsIn } from "./capitals";
import { commandOf } from "./command";
import { roll } from "./dice";
import { attacking, byYear, COUNTER_PACE, deepIn, defenceAdvantage, digEdge, fortFill, LATE_SHARE, lineEdge, lineWear, BOTCHED_PACE, fieldShare, POSTURE_EDGE, POSTURE_PACE, POSTURE_RANK, PREP_EDGE, SPENT, wireOf, COMMIT_RATIO } from "./doctrine";
import { STEP_YEARS } from "./economy";
import { pocketStrength } from "./pockets";
import { airUnits, armourUnits, KIND_TYPES, levelOf, strikeUnits } from "./forces";
import { distanceKm, islandOf, LANDING_KM, railLevel, seaRouteKm } from "./provinces";
import { monthChance, roundTurn, shortTurn, turnFloor, WEEK_MONTHS } from "./turnTime";
import { planOf, type EffortSeed } from "./scenarios/efforts";
import { begunOn, fortOf, ringAt, ringOpen, ringOutgunned, ringSiegeDays, siegeOf } from "./scenarios/forts";
import { frontClimate } from "./season";
import type { ArmsStock, GameState, MapIndex, MapRegion, Posture, Terrain, War, WeaponKind } from "./types";
import { DEPLOY_KM, frontMeans, MOBILISE_MONTHS, tacticalRadius, type FrontMeans } from "./warMeans";
import { goalAt } from "./warGoal";
import { DEFAULT_HELD, FALLS } from "./held";

/**
 * Fronts the game master leaves alone still move. In a war being fought (no
 * truce), the balance of strength where the front runs sets how it goes this
 * period: the stronger side gains ground in the provinces the front runs
 * through and breaks into new ones next to its own, the weaker yields; in an
 * even fight the defender has the edge, and mountains, forests, marshes,
 * rivers and the lack of railways slow an attacker.
 *
 * Strength is soldiers and heavy weapons (engine/arsenal.ts combatPower),
 * spread along every front a country fights on, so a long front is a thin
 * one; at a province, each side counts the members that hold it, fight in it
 * or hold land next to it, and what its members far from it send. Each
 * member has one budget: what goes to the theatres of its wars it holds
 * nothing in – a quarter of it (FAR) with no front of its own, less the more
 * of its own front it holds – split between them by their fronts, and the
 * rest stands where it fights, most where it can be supplied from its
 * heartland and three times as thick on its staff's main effort (the date's
 * war plans: Germany's in the west in 1914) – never more than its whole
 * power in all. A foreign state in another country's civil war sends an
 * expedition, no more than FAR of its army, even from its own border, until
 * the enemy strikes its land (`expedition`). Its tanks
 * and guns weigh where its formations mass them (`mass`, engine/formations.ts):
 * a sector it attacks from has more of them, man for man, and its armour edge
 * there with them.
 *
 * The pace follows the odds and the means of manoeuvre. It is counted in
 * land, not in provinces: points a month of a province of PACE_KM2 (a
 * hundred kilometres across, so a point is about a kilometre), each province
 * giving up as many of its own points as its depth against that one allows
 * (paceScale), and breakthroughs and pursuits counted by the land they take,
 * so a front moves as far in a month on a map of small provinces as on one
 * of large ones. An even fight is
 * attrition, a few points of a province a month, as in 1915 or 2022; past
 * about two to one an attacker breaks through, and with the odds
 * overwhelming it pursues, whole provinces falling in weeks. How fast it
 * runs once through is the era's motorisation, and how free it is to run is
 * its armour against the enemy's, its aircraft against the enemy's aircraft
 * and air defence, and the enemy's drones that see every column (MOBILITY):
 * tanks the enemy cannot stop and command of the air also count as more
 * strength (SHOCK). A defender whose will is breaking or that is encircled
 * gives ground faster; rough ground slows manoeuvre more than it slows a
 * grinding advance.
 *
 * A side's strength at a province also falls with its depth in enemy land:
 * the hops from the nearest province of its own it holds, so an offensive
 * that runs far from home runs short of supplies (SUPPLY). And a war wears
 * its armies down: the longer it has lasted, the slower its fronts move
 * (EXHAUSTION), so a long war settles into lines that weariness and peace
 * plans can end.
 *
 * What of its power a country brings to a front also depends on its means
 * (engine/warMeans.ts): how ready its army is, how far the front lies from
 * home and across what sea, its will to fight, and the troops its own
 * occupations tie down; a defender fights harder on its own soil, and
 * partisans behind a side's lines cut its supply. An attacker short of the
 * means fights for limited aims: it breaks into the enemy's land only next to
 * its own.
 *
 * A war whose front has no fight in it at all sees the side that started it
 * probe the enemy's line now and then, unless it is hopelessly weaker.
 *
 * A line that has stood for months digs in (engine/doctrine.ts digEdge): an
 * attack needs that much more edge to gain ground there, most in 1915–17, in
 * Korea's second year and since 2015. And each side fights by its formations'
 * postures (engine/formations.ts, `Stances`): a formation holding its line
 * gains no ground but clears a lodgement in it, one probing gains a little, an
 * offensive what the balance allows, an all-out assault a little more with
 * everything thrown in, and one withdrawing gives ground; without formations
 * every side attacks wherever it can, as before.
 *
 * No side gains ground where none of its members reaches (NO_REACH): a
 * landing on one part of an island takes what its ships keep supplied, not
 * the island's other parts beyond them.
 *
 * The engine moves only provinces the turn's answer did not name: where the
 * answer moved a war's front, the rest of it only drifts, and the game
 * master's offensives are its own. The dice are seeded by the game, the turn
 * and the province, so the server and the browser agree.
 */

/**
 * The province a front's pace is counted in, km²: a hundred kilometres
 * across (about the median province), so a point of it a month is about a
 * kilometre. A smaller province gives up more of its own points for the
 * same advance, a larger one fewer: by the root of the areas (its depth).
 */
export const PACE_KM2 = 10_000;
/** The bounds of that scale: a city province does not fall in a day, nor a Siberian one in a decade. */
const PACE_SCALE_MIN = 0.25;
const PACE_SCALE_MAX = 3;

/** Points of a province for each point of the reference province an advance makes: its depth against PACE_KM2's (1 without an area). */
export function paceScale(p: Pick<MapRegion, "area"> | undefined): number {
  if (!p?.area || p.area <= 0) return 1;
  return Math.min(PACE_SCALE_MAX, Math.max(PACE_SCALE_MIN, Math.sqrt(PACE_KM2 / p.area)));
}

/** How deep a province is against the reference one: what crossing it counts for in a pursuit or a line of supply. */
const depthIn = (p: Pick<MapRegion, "area"> | undefined) => 1 / paceScale(p);

/**
 * The fronts a war's front provinces make, by number: provinces next to each other or with one province between them are
 * one front, and a front's breakthroughs count against a limit of its own (BREAKS_MONTH). Liège and Togo stood on one war's
 * front in August 1914; before, the sectors of the West African bush shared the Meuse's limit and, in day turns, thinned
 * Liège's chance to a seventh.
 */
export function theatres(front: readonly string[], neighbors: Record<string, readonly string[]>): Map<string, number> {
  const on = new Set(front);
  const of = new Map<string, number>();
  let n = 0;
  for (const id of front) {
    if (of.has(id)) continue;
    const key = n++;
    of.set(id, key);
    const stack = [id];
    while (stack.length) {
      const x = stack.pop()!;
      for (const y of neighbors[x] ?? []) {
        for (const z of [y, ...(neighbors[y] ?? [])]) {
          if (!on.has(z) || of.has(z)) continue;
          of.set(z, key);
          stack.push(z);
        }
      }
    }
  }
  return of;
}

/** The largest edge counted, in doublings (16 : 1). */
const MAX_EDGE = 4;
/** Points of a province a month at one doubling of strength beyond the defender's edge, the grinding part of an advance; it grows faster than the edge (CURVE). */
const RATE = 10;
const CURVE = 1.3;
/** Manoeuvre: points a month at one doubling beyond BREAK, at full motorisation and freedom; it grows as the 1.5th power, up to MAX_RUN doublings. */
const MANOEUVRE = 320;
export const BREAK = 0.5;
const MAX_RUN = 2.5;
/** Doublings of strength that tanks the enemy cannot stop and command of the air add, at a full edge in the means of manoeuvre [est.: no source yet, docs/todo.md]. */
const SHOCK = 0.8;
/** The dice's spread on a contested province's share, points a month (at the square root of the months). */
const SPREAD = 3;
/**
 * Breakthroughs a side makes a month along one front of a war (`theatres`), in provinces of PACE_KM2 (a smaller one counts
 * for less, at least LEAST_BREAK): in attrition, and the most in pursuit [est., unsourced: set by the front-pace runs, not
 * from a count of breakthroughs].
 */
const BREAKS_MONTH = 3;
const MAX_BREAKS_MONTH = 24;
/** More of them once a pursuit is on (a pace past 60 points a month): a front in rout opens everywhere at once. */
const PURSUIT_BREAKS = 28;
const LEAST_BREAK = 0.25;
/**
 * How far a pursuit runs in a month from its breach, provinces of PACE_KM2 overrun one after another (a hundred
 * kilometres each): the pursuer's sustained run by the era's means of moving (`motorisation`), between two pursuits of
 * record, and on past them along the same line. On foot, the Germans followed the Allies from Mons on 24 August 1914 to
 * the Marne on 5 September, more than 250 km in 13 days (en.wikipedia.org/wiki/Great_Retreat): 5.9 a month. Motorised,
 * the furthest Army Group Centre stood a month after 22 June 1941 was Yelnya, taken on 19 July, some 680 km from
 * Brest-Litovsk in a straight line between the towns (/Battle_of_Smolensk_(1941); /Yelnya_offensive): 6.8 a month – a
 * month's sustained run, not the week's dash of the panzer corridor, Sedan on 13 May 1940 to Abbeville on the 20th, some
 * 250 km in 7 days (/Battle_of_France, oldid 1388026380). Past 1941 the line runs on to some 7.3 a month at 2003's
 * motorisation, against the 3rd Infantry Division's 550 km from Kuwait to Baghdad in 17 days (20 March–5 April; /2003_
 * invasion_of_Iraq): a dash again, beyond a month's run.
 */
const RUN_FOOT = 250 / 13 * (365.25 / 12) / 100;
const RUN_MOTOR = 680 / 100;
const pursuitDepth = (year: number) => {
  const foot = motorisation(1914);
  return RUN_FOOT + ((RUN_MOTOR - RUN_FOOT) * (motorisation(year) - foot)) / (motorisation(1941) - foot);
};
/**
 * How much faster than its month's sustained run (`pursuitDepth`) a breach's spearheads go in its first days, on fresh
 * units and stocked fuel, by motorisation – none on foot. Straight-line distances between the towns: Manstein's LVI
 * Panzer Corps from the East Prussian border to the Daugava bridges at Daugavpils, 22–26 June 1941, some 305 km in
 * 4–5 days (en.wikipedia.org/wiki/LVI_Panzer_Corps); Guderian's XXIV Panzer Corps from Brest to Bobruisk, taken on
 * 28 June 1941, some 390 km in 6 days (en.wikipedia.org/wiki/Battle_of_Białystok–Minsk) – 65–68 km a day against the
 * month's 680 km to Yelnya, 3.0 times. On foot the Great Retreat's pursuit is the month's run itself (RUN_FOOT). Sedan
 * to Abbeville, 13–20 May 1940, some 227 km in 7 days (/Battle_of_France, oldid 1388026380) is slower for its fights
 * and the halt of 17 May: a check, not a bound.
 */
const DASH_1941 = 3;
/** The time the dash takes to spend itself, months: the first week, Daugavpils on the fifth day and Bobruisk on the seventh. */
const DASH_MONTHS = 7 / (365.25 / 12);
/** A breach's run, provinces of PACE_KM2 a month, `since` months after it broke: the dash, decaying to the sustained run. */
const runRate = (year: number, since: number) => {
  const foot = motorisation(1914);
  const dash = 1 + ((DASH_1941 - 1) * Math.max(0, motorisation(year) - foot)) / (motorisation(1941) - foot);
  return pursuitDepth(year) * (1 + (dash - 1) * Math.exp(-Math.max(0, since) / DASH_MONTHS));
};
/**
 * How much a province's ground slows an army on the march, unopposed: T. N. Dupuy's mobility factors by terrain, the
 * QJM's terrain table (primary: T. N. Dupuy, Numbers, Predictions and War, 1979; read from its copy in the secondary
 * "A Contemporary Guide to Wargame Design", appendix D, lerugray.github.io/wargame-design-book/appendix_d_march_rates.html)
 * – rolling bare 1, rolling mixed 0.8, rolling heavily wooded 0.6, rugged mixed 0.5, swamp mixed 0.4, swamp jungled 0.3,
 * flat desert 0.95. Tundra has no class of its own: the nearest is swamp mixed, for its wet going in summer (frozen
 * ground in winter goes faster – a later refinement). Plains are the base: the Brest–Yelnya run of `pursuitDepth` is all
 * plains on the map. A major river and no railway slow it as in `going`.
 */
const MARCH: Record<Terrain, number> = { plains: 1, desert: 0.95, hills: 0.8, forest: 0.6, tundra: 0.4, wetlands: 0.4, jungle: 0.3, mountains: 0.5 };
const march = (p: MapRegion | undefined) => {
  if (!p) return 0.8;
  let k = MARCH[p.terrain] ?? 0.8;
  if (p.rv?.length) k *= 0.85;
  if (railLevel(p) === "none") k *= 0.85;
  return k;
};
/** Below this reach a pursuit runs no further: no army is supplied there (tests/support/stats.ts IMPOSSIBLE_REACH). */
const NO_REACH = 0.15;
/** The part of a period a breakthrough spends advancing once it is in: the rest goes on breaking in. */
const ADVANCING = 0.8;
/** The most a breakthrough takes of a province it does not overrun. */
const MAX_OPENING = 90;
const DRIVEN_OUT = 5;
/**
 * The share under which a ring fortress's garrison is driven out of the province it contests (FrontMove.floor): the last
 * point of its ring – the ring is the share above it (engine/scenarios/forts.ts FortLine.ring), Verdun's eight-kilometre
 * ring some 4% of the Meuse. One point: the province grain, no source.
 */
export const RING_FLOOR = 1;
/**
 * A nation's rising (CivilWar.fighters): its state's army clears the ground it disputes at a counterinsurgency's pace, not a
 * front's – COIN_PACE points of a province a month at COIN_ODDS soldiers sent for each fighter (counterinsurgency's rule of
 * about ten to one, as engine/movements.ts risingOdds), in proportion to the odds and twice that at most, ROUGH_COIN of it in
 * mountains, hills, forest, jungle or marsh. The fighters' losses and desertions end such a war (engine/civilWar.ts SPENT).
 * A rising holding a third of its land at four to one lasts some three to five years (the Kurds of Iraq: 1961-70, 1974-75,
 * 1983-88), one facing twenty to one about two.
 */
const COIN_PACE = 0.75;
const COIN_ODDS = 10;
const COIN_MAX = 2;
const ROUGH_COIN = 0.6;
const COIN_ROUGH: ReadonlySet<string> = new Set(["mountains", "hills", "forest", "jungle", "wetlands"]);
/**
 * The share of a member's power that goes to the theatres of its wars it holds nothing in, split between them, when it has
 * no front of its own (`farShare`) [est.]. It misreads both ways: with the United States in the war from 25 June 1950 it
 * puts some 99,000 Americans from home at the Pusan perimeter on 15 September – the 47,000 in US ground combat units on 4
 * August were mostly the four divisions from Japan (Battle of the Pusan Perimeter, Wikipedia, oldid 1390080928), and from
 * home had come the 5th Regimental Combat Team, the 2nd Division and the 4,725 of the 1st Provisional Marine Brigade
 * (oldid 1379280705), some 30,000 [est.] – and some 27,000 British in France on 1 October 1939, where 152,000 had landed by
 * 27 September (British Expeditionary Force (World War II), oldid 1376645655). To be replaced by the least of three: the
 * member's share of what its side lacks in the theatre (as engine/mobilisation.ts alliesGap shares a gap for the call-up),
 * what its lift or roads have brought there since it entered, and what its own fronts and plan leave (`holdK`) – once the
 * lift is calibrated (docs/todo.md, transport reach). Dropping the quarter for the last two alone put 506,000 Americans in
 * Korea by 25 July 1950 and 2.2 million Germans in Galicia and Serbia by 28 August 1914 (John, 13 December 2026).
 */
const FAR = 0.25;
/**
 * How far from where it stands a base posts to its side's fronts, km: 3,000, what halved a ship's lift before the lift was
 * fitted (engine/forces.ts LIFT_KM) [est.] – Eighth Army's Japan reached all of Korea in 1950.
 */
const BASE_KM = 3000;
/**
 * How much more of a member's army a post of its main effort takes than one of its other fronts, for a plan that gives
 * no share of its own (engine/scenarios/efforts.ts `share`, fronts' mainWeight) [est.].
 */
const MAIN = 3;
// The economy of force's ratio (COMMIT_RATIO) lives in engine/doctrine.ts, beside the other paces and edges, so that
// engine/mobilisation.ts can read it without importing the fronts.
export { COMMIT_RATIO };
/**
 * The fewest soldiers an economising state sends, as a share of the enemy's it faces: by strength alone an army rich in tanks
 * and guns sends few men against one rich in men – the Soviet Union of 1950, some 1.2 of combatParts' strength a thousand
 * men, against Turkey's 0.2 would send a third of Turkey's soldiers. In every case of COMMIT_RATIO's the attacker sent at
 * least two thirds of the enemy's soldiers: Russia's 190,000 of 24 February 2022 were 0.67 of Ukraine's strength counted
 * by their men alone (CRS R47068), the two armies as strong to a soldier in the 2022 data (0.68 a thousand each); the
 * 450,000 of the Winter War half as many again as the Finns; Iraq 2003's 466,985 1.09 times the Iraqi army's 430,000.
 * The fewest of these.
 */
export const COMMIT_MEN = 2 / 3;
/**
 * Months in which what a stronger state sends to a war it has not won doubles, up to all it would send. Set by the two
 * cases:
 * - The Winter War: 450,000 on 30 November 1939, 760,000 by February 1940 (en.wikipedia.org/wiki/Winter_War), against Finns
 *   grown from 300,000 to some 340,000 – half as much again by strength in about two and a half months: 2.5 × ln 2 / ln 1.5
 *   = 4.3.
 * - Russia 2022: some 190,000 on 24 February (CRS R47068), and 300,000 reservists called up on 21 September, seven months
 *   on – 490,000, 2.6 times the first force. Seven months at this pace is 3.1 times: all of the standing army goes in, as
 *   the call-up of reservists beyond it shows.
 */
const COMMIT_DOUBLING = 4.3;
/**
 * How much more of its side's soldiers, tanks, guns and aircraft a formation draws than one holding, man for man; an
 * all-out assault more again (engine/formations.ts shares the heavy weapons out the same way). An assault's four to a
 * holding sector's one is the Schwerpunkt of May 1940: Army Group A's 45½ divisions on the Ardennes front, Germany's
 * borders with Luxembourg (128 km) and Belgium (133 km), 0.17 a kilometre; Army Group C's 18 on the French border (418 km),
 * 0.043 – four times as dense (en.wikipedia.org/wiki/Battle_of_France, oldid 1388026380; /Geography_of_Germany, oldid
 * 1389285302). The postures between have no source of their own: an offensive's 3 and a probe's 1.5 are interpolated
 * between those two points, and a withdrawal's 0.5 gives up half of a holding share [est.].
 */
export const MASSED: Record<Posture, number> = { withdraw: 0.5, hold: 1, probe: 1.5, offensive: 3, assault: 4 };
/**
 * What a formation draws of its side's reserves, man for man (MASSED): by its posture – and one holding or probing a sector
 * the enemy has broken into, a lodgement the last turn's fighting left, as much as one attacking: the reserves have come to
 * where the blow fell. Where the enemy strikes this turn, they come for the part of the turn left once they have arrived
 * (`reactionShares`, given by `react`).
 */
export function massWeight(u: Pick<FieldUnit, "posture" | "sector" | "tag">, regions: GameState["regions"], enemy: readonly string[], react?: (tag: string, id: string) => number): number {
  const w = MASSED[u.posture];
  if (u.posture !== "hold" && u.posture !== "probe") return w;
  if (u.sector.some((id) => regions[id]?.controller === u.tag && enemy.includes(regions[id]?.contested ?? ""))) return Math.max(w, MASSED.offensive);
  const share = react ? Math.max(0, ...u.sector.map((id) => react(u.tag, id))) : 0;
  return w + Math.max(0, MASSED.offensive - w) * share;
}
/**
 * Days a side's reserves take to come to a blow struck at it: REACT_DAYS under a command and doctrine of 1, longer as its
 * command is worse (engine/command.ts), and at a province with no railway, longer by the era's road pace against 1939's
 * (`motorisation`). REACT_DAYS [est.] is fitted, not sourced as such, to two blows: the French counter-attacks on the Sedan bridgehead of 13 May 1940 went in on
 * 15–17 May under a command of 0.9 (en.wikipedia.org/wiki/Battle_of_Sedan_(1940), oldid 1382949448) – 2.2 days here; the
 * Soviet mechanised corps' at Dubno, ordered for 36 hours after the blow of 22 June 1941, went in piecemeal on the 24th
 * and whole two days later under 0.5 (/Battle_of_Brody_(1941), oldid 1385162086) – 4 days here. A check, not a fit: the
 * German reserves reached Amiens from 9 to 11 August 1918, a day to three after the blow of the 8th
 * (/Battle_of_Amiens_(1918), oldid 1379279369).
 */
export const REACT_DAYS = 2;
export function reactionDays(state: Pick<GameState, "countries" | "date"> & Partial<Pick<GameState, "scenarioId">>, tag: string, region: Pick<MapRegion, "rail" | "area"> | undefined): number {
  const road = railLevel(region) === "none" ? Math.max(1, motorisation(1939) / motorisation(yearOf(state.date))) : 1;
  return (REACT_DAYS / Math.max(0.1, commandOf(state, tag))) * road;
}
/**
 * The part of the turn a side's reserves fight at each province of its own the enemy's offensives and assaults strike this
 * turn – their targets and what lies next to their sectors: what is left of the turn once they have come (`reactionDays`),
 * 0 where nothing strikes. On a month's turn most of the reaction falls within it; on a week's, much of it falls in the
 * next, where the lodgement the blow left draws the reserves whole (`massWeight`).
 */
export function reactionShares(
  state: Pick<GameState, "countries" | "date" | "regions"> & Partial<Pick<GameState, "scenarioId" | "step">>,
  index: Pick<MapIndex, "neighbors"> & Partial<Pick<MapIndex, "regions">>,
  war: Pick<War, "attackers" | "defenders">,
  units: readonly Pick<FieldUnit, "tag" | "posture" | "sector" | "target">[],
  breakDays?: (tag: string, id: string) => number,
): (tag: string, id: string) => number {
  const days = (STEP_YEARS[state.step ?? "month"] ?? 1 / 12) * 365.25;
  const hit = { attackers: new Set<string>(), defenders: new Set<string>() };
  for (const u of units) {
    if (u.posture !== "offensive" && u.posture !== "assault") continue;
    const set = war.attackers.includes(u.tag) ? hit.attackers : hit.defenders;
    if (u.target) set.add(u.target);
    for (const x of u.sector) for (const n of index.neighbors[x] ?? []) set.add(n);
  }
  return (tag, id) => {
    const set = war.attackers.includes(tag) ? hit.defenders : hit.attackers;
    if (!set.has(id) || state.regions[id]?.controller !== tag) return 0;
    // Only while the line still stands: reserves that come once the blow is through meet a breach, not a line.
    const window = Math.min(days, breakDays?.(tag, id) ?? Infinity);
    return window > 0 ? Math.max(0, 1 - reactionDays(state, tag, index.regions?.[id]) / window) : 0;
  };
}
/**
 * Thousands of men a day one road brings to a blow: the Voie Sacrée's lorries brought 263,000 men to Verdun from 21
 * February to 22 March 1916 (en.wikipedia.org/wiki/Voie_Sacrée, oldid 1382318862). An army of another date moves them by
 * the era's road pace against 1916's (`motorisation`) [est.]; a railway is taken to carry no fewer [est.: no sourced
 * figure for a line's troop trains found].
 */
const ROUTE_1916 = 263 / 30;
/** Each province's land mass – the provinces joined to it by land – by map (a reserve goes by road or rail, not over the sea). */
const landMasses = new WeakMap<Record<string, string[]>, Map<string, number>>();
function landMassOf(neighbors: Record<string, string[]>): Map<string, number> {
  let out = landMasses.get(neighbors);
  if (out) return out;
  out = new Map();
  let n = 0;
  for (const start of Object.keys(neighbors)) {
    if (out.has(start)) continue;
    out.set(start, n);
    const queue = [start];
    while (queue.length)
      for (const x of neighbors[queue.pop()!] ?? [])
        if (!out.has(x)) {
          out.set(x, n);
          queue.push(x);
        }
    n += 1;
  }
  landMasses.set(neighbors, out);
  return out;
}
/**
 * Each formation's density in a war against its side's even spread, man for man (`massWeight`): what its posture draws.
 * What a reaction calls – a lodgement, a blow struck this turn (`reactionShares`) – comes only from what the side can
 * spare and move in time: no more than its quiet formations hold past what keeps the enemy facing them at bay – below the
 * edge an attack needs there, the era's defence and what the line has dug in (`defenceOf`, engine/doctrine.ts digEdge):
 * Army Group C's 18 divisions held the Maginot garrisons in place in May 1940 – and no more
 * than a road to each province struck carries in the days of the turn left once the reserves have come (ROUTE_1916),
 * from formations on the same land as the blow: an island's garrison does not reinforce the mainland by road.
 * The quiet formations give it up each as far as it can spare; the attacking ones keep their men.
 * A blow that breaks the line it strikes within the turn draws the side's reserves after it (PM's rule of 5 December
 * 2026: reserves follow the break) – from the break, once they have come (`reactionDays`), as far as a road into the
 * breach carries them in the days left and the quiet formations can spare: Germany's infantry armies came through the
 * Ardennes behind Panzergruppe Kleist's 41,140 vehicles and its Meuse crossings of 13 May 1940, on four march routes
 * (en.wikipedia.org/wiki/Battle_of_France, oldid 1388026380). `breaks`: the days each blow takes to break the line it
 * strikes, by the side struck and the province, once they are known.
 */
export function massShares<U extends Pick<FieldUnit, "tag" | "posture" | "sector" | "target"> & { men?: number }>(
  state: Pick<GameState, "countries" | "date" | "regions"> & Partial<Pick<GameState, "scenarioId" | "variant" | "step">>,
  index: Pick<MapIndex, "neighbors"> & Partial<Pick<MapIndex, "regions">>,
  war: Pick<War, "attackers" | "defenders"> | undefined,
  units: readonly U[],
  breakDays?: (tag: string, id: string) => number,
  late?: Map<string, number>,
  breaks?: (tag: string, id: string) => number,
): Map<U, number> {
  const out = new Map<U, number>();
  const men = (u: U) => u.men ?? u.sector.length;
  // The reserves the whole turn brings, and those that come while the line struck still stands (`breakDays`).
  const whole = war ? reactionShares(state, index, war, units) : undefined;
  const react = war && breakDays ? reactionShares(state, index, war, units, breakDays) : whole;
  const year = yearOf(state.date);
  const days = (STEP_YEARS[state.step ?? "month"] ?? 1 / 12) * 365.25;
  const route = ROUTE_1916 * (motorisation(year) / motorisation(1916));
  // What holds an enemy man at bay along a formation's line: a man less the stronger its weakest province is dug in, or
  // fortified where it holds a line it built (engine/scenarios/forts.ts), as far built as when the game began, against the
  // enemy's siege guns.
  const begun = begunOn(state);
  const siegeAgainst = (tag: string) => (war ? siegeOf(state.countries, war.attackers.includes(tag) ? war.defenders : war.attackers, begun) : undefined);
  const enemiesOf = (tag: string) => (war ? (war.attackers.includes(tag) ? war.defenders : war.attackers) : []);
  const keep = (u: U) =>
    2 **
    -Math.min(
      ...u.sector.map((id) => defenceOf(year) + lineEdge(state.regions[id]?.dug, year, state.regions[id]?.controller === u.tag ? fortOf(state.regions[id], id, begun, siegeAgainst(u.tag), ringAt(state.regions[id], enemiesOf(u.tag), index.regions?.[id])) : 0)),
    );
  const tags = [...new Set(units.map((u) => u.tag))];
  // Each side's massing by its formations' postures alone, before any reaction.
  for (const tag of tags) {
    const mine = units.filter((u) => u.tag === tag);
    const all = mine.reduce((s, u) => s + men(u), 0);
    const weight = mine.reduce((s, u) => s + men(u) * MASSED[u.posture], 0);
    if (all > 0 && weight > 0) for (const u of mine) out.set(u, (MASSED[u.posture] * all) / weight);
  }
  const base = new Map(out);
  for (const tag of tags) {
    const mine = units.filter((u) => u.tag === tag && base.has(u));
    const enemy = !war ? [] : war.attackers.includes(tag) ? war.defenders : war.attackers;
    const all = mine.reduce((s, u) => s + men(u), 0);
    const lodged = (id: string) => state.regions[id]?.controller === tag && enemy.includes(state.regions[id]?.contested ?? "");
    // The days of the turn a blow's reserves follow it through the line it breaks: from the break, once they have come.
    const follows = (u: U) => {
      if (!breaks || (u.posture !== "offensive" && u.posture !== "assault") || !u.target) return 0;
      const held = state.regions[u.target]?.controller;
      if (!held || !enemy.includes(held)) return 0;
      const broke = breaks(held, u.target);
      return broke < days ? Math.max(0, days - Math.max(broke, reactionDays(state, tag, index.regions?.[u.target]))) : 0;
    };
    // What each reacting formation would take, within what the roads to its provinces struck carry in the days left.
    const wants = (shares: typeof react) => {
      const draw = (u: U) => massWeight(u, state.regions, enemy, shares);
      const calls = mine.filter((u) => men(u) > 0 && (draw(u) > MASSED[u.posture] || follows(u) > 0));
      const weight = mine.reduce((s, u) => s + men(u) * draw(u), 0);
      const shareAt = (id: string) => shares?.(tag, id) ?? 0;
      const want = new Map<U, number>();
      for (const u of calls) {
        // A blow through: what one road into the breach brings in the days left.
        const after = follows(u);
        if (after > 0) {
          want.set(u, route * after);
          continue;
        }
        const hit = u.sector.filter((id) => lodged(id) || shareAt(id) > 0).length;
        const left = u.sector.some(lodged) ? days : days * Math.max(0, ...u.sector.map(shareAt));
        want.set(u, Math.max(0, Math.min(men(u) * ((draw(u) * all) / weight - base.get(u)!), route * hit * left)));
      }
      return want;
    };
    const want = wants(react);
    const full = react === whole ? want : wants(whole);
    if (!full.size) continue;
    // What the quiet formations can spare: their men past what holds the enemy facing them, each enemy formation's men
    // split among the formations of ours it touches. A formation struck gives nothing, though its reserves come too late.
    const struck = (u: U) => full.has(u) || u.sector.some((id) => lodged(id) || (whole?.(tag, id) ?? 0) > 0);
    const near = new Map(mine.map((u) => [u, new Set([...u.sector, ...u.sector.flatMap((x) => index.neighbors[x] ?? [])])]));
    const facing = new Map<U, number>();
    for (const v of units) {
      if (!enemy.includes(v.tag) || !base.has(v)) continue;
      const touched = mine.filter((u) => v.sector.some((x) => near.get(u)!.has(x)) || (v.target !== undefined && u.sector.includes(v.target)));
      for (const u of touched) facing.set(u, (facing.get(u) ?? 0) + (men(v) * base.get(v)!) / touched.length);
    }
    const spare = new Map<U, number>();
    for (const u of mine) if (men(u) > 0 && !struck(u) && !attacking(u.posture)) spare.set(u, Math.max(0, men(u) * base.get(u)! - (facing.get(u) ?? 0) * keep(u)));
    // Each land mass on its own: what its quiet formations spare goes to the blows struck on it.
    const mass = landMassOf(index.neighbors);
    const landOf = (u: U) => mass.get(u.sector[0]) ?? -1;
    for (const land of new Set(mine.map(landOf))) {
      const asked = [...want].reduce((a, [u, w]) => a + (landOf(u) === land ? w : 0), 0);
      const pool = [...spare].reduce((a, [u, s]) => a + (landOf(u) === land ? s : 0), 0);
      const given = Math.min(asked, pool);
      // Those the whole turn would bring past the break: they come too late for the line struck, and stand behind it.
      if (late) {
        const wholly = Math.min(pool, [...full].reduce((a, [u, w]) => a + (landOf(u) === land ? w : 0), 0));
        if (wholly > given) late.set(tag, (late.get(tag) ?? 0) + wholly - Math.max(0, given));
      }
      if (!(given > 0)) continue;
      for (const [u, w] of want) if (landOf(u) === land) out.set(u, base.get(u)! + (w * given) / asked / men(u));
      for (const [u, s] of spare) if (landOf(u) === land) out.set(u, Math.max(0, base.get(u)! - (s * given) / pool / men(u)));
    }
  }
  return out;
}
/** A side's strength for each province of PACE_KM2's depth into enemy land past the second, from the nearest province of its own it holds. */
const SUPPLY = 0.88;
/** Years of war that halve the pace of its fronts. */
const EXHAUSTION = 4;
/** Below this will to fight a side starts to break: its enemy gains up to (1 + COLLAPSE) times as fast at a will of ten. */
const BREAKING = 40;
const COLLAPSE = 1.5;

/** How hard each terrain is to attack across: plains are open, mountains hold. */
const TERRAIN: Record<Terrain, number> = { plains: 1, desert: 0.9, hills: 0.75, forest: 0.7, tundra: 0.6, wetlands: 0.55, jungle: 0.5, mountains: 0.45 };

/** How much a province slows an attacker: terrain, a major river, and no railway to bring supplies up. */
export function going(p: MapRegion | undefined): number {
  if (!p) return 0.8;
  let k = TERRAIN[p.terrain] ?? 0.8;
  if (p.rv?.length) k *= 0.85;
  if (railLevel(p) === "none") k *= 0.85;
  return k;
}

/** How fast an army moves once nothing stops it: on foot and by rail, then by lorry and half-track, then fully mechanised. */
export const motorisation = (year: number) =>
  byYear(
    [
      [1900, 0.4],
      [1918, 0.5],
      [1939, 0.85],
      [1950, 1],
      [1990, 1.1],
    ],
    year,
  );

/**
 * The edge, in doublings, an attacker needs to gain ground at all: machine
 * guns and artillery held every line until tanks and aircraft could break
 * them; precision fires and drones that see every column hold them again.
 */
export const defenceOf = (year: number) =>
  byYear(
    [
      [1914, 0.45],
      [1930, 0.45],
      [1939, 0.35],
      [2005, 0.35],
      [2015, 0.75],
    ],
    year,
  );

/** What a side brings to manoeuvre at a war's front: tanks per thousand soldiers (by type), aircraft in the fight for the air (fighters above all), air defence weighed against them, and drones per thousand soldiers, each by its level against the day's. */
export interface SideManoeuvre {
  armour: number;
  /** Aircraft in the fight for the air: fighters above all (engine/forces.ts airUnits). */
  air: number;
  airDefence: number;
  /** Attack planes and bombers by their weight at the front (engine/forces.ts strikeUnits); none where missing. */
  strike?: number;
  drones: number;
  /** Its members' command and doctrine, man for man (engine/command.ts); 1 where missing. */
  command?: number;
  /** The soldiers counted, thousands. */
  men?: number;
}

/**
 * A side's means of manoeuvre against the other's: the edge in armour, in the air and in command and doctrine (0–1 each),
 * and in all (0–1.65), cut by the enemy's drones.
 */
export interface MobilityEdge {
  armour: number;
  /** What its aircraft add to the ground fight: its strike aircraft, as far as it commands the air. */
  air: number;
  /** Its command of the air, 0–1: fighters against fighters and air defence. */
  sky: number;
  command: number;
  edge: number;
}

/** One weapon's weight against the day's level. */
const levelled = (n: number, s: ArmsStock, kind: WeaponKind, year: number) => n * 1.6 ** (levelOf(s, kind, year) - Math.max(1, baseLevel(kind, year)));

/**
 * A side's means of manoeuvre, each member counted by `share`: the part of its army that reaches the front; its tanks
 * `tanksOf` times that, where history deployed more or fewer of them there than of its men; its aircraft by `airOf` where
 * they reach farther than its soldiers (engine/warMeans.ts airReach): fighters and attack planes by its `tactical` share,
 * bombers by its `bomber` share.
 */
export function sideManoeuvre(
  state: Pick<GameState, "countries" | "date">,
  side: string[],
  share: (tag: string) => number,
  tanksOf?: (tag: string) => number,
  airOf?: (tag: string) => { tactical: number; bomber: number },
): SideManoeuvre {
  const year = yearOf(state.date);
  let men = 0;
  let tanks = 0;
  let air = 0;
  let strike = 0;
  let airDefence = 0;
  let drones = 0;
  let command = 0;
  for (const tag of side) {
    const c = state.countries[tag];
    const k = share(tag);
    const a = airOf?.(tag) ?? { tactical: k, bomber: k };
    if (!c || (k <= 0 && a.tactical <= 0 && a.bomber <= 0)) continue;
    const s = c.arsenal?.stock ?? {};
    men += (c.economy?.troops ?? 0) * k;
    command += (c.economy?.troops ?? 0) * k * commandOf(state, tag);
    // Tanks as a breakthrough weighs them, aircraft as the fight for the air does: fighters above all (engine/forces.ts).
    if (s.tanks?.n) tanks += levelled(armourUnits(s.tanks, year), s.tanks, "tanks", year) * k * (tanksOf?.(tag) ?? 1);
    if (s.aircraft?.n) air += levelled(airUnits(s.aircraft, year), s.aircraft, "aircraft", year) * a.tactical;
    if (s.aircraft?.n)
      strike += levelled(strikeUnits(s.aircraft, year, "attack"), s.aircraft, "aircraft", year) * a.tactical + levelled(strikeUnits(s.aircraft, year, "bomber"), s.aircraft, "aircraft", year) * a.bomber;
    // An anti-aircraft gun of 1939 denies the air less than a missile battery of today.
    if (s.airDefence?.n) airDefence += s.airDefence.n * 0.15 * 2 ** (levelOf(s.airDefence, "airDefence", year, 2) - 2) * k;
    if (s.drones?.n) drones += levelled(s.drones.n, s.drones, "drones", year) * k;
  }
  const per = Math.max(1, men);
  return { armour: tanks / per, air, strike, airDefence, drones: drones / per, command: men > 0 ? command / men : 1, men };
}

/**
 * What command and doctrine add to manoeuvre: a side whose command is COMMAND_SPAN doublings of combat worth better than
 * the other's (engine/command.ts) has a full edge in it, counted DOCTRINE as much as tanks or the air, as fast as the era's
 * motorisation lets a breakthrough run. [est.] from 1940, where it was the whole edge: Frieser (The Blitzkrieg Legend)
 * finds the two armies' numbers and machines about even and the German breakthrough won by operational command – the
 * Wehrmacht at about 1.35 against the French at 0.9 (engine/scenarios/command.ts) has some half of a full edge in it; the
 * Red Army of 1941 at a fraction of the Wehrmacht's worth (Dupuy's CEV about 2) a full one.
 */
const COMMAND_SPAN = 1;
const DOCTRINE = 1;

/** The edge of one side's means of manoeuvre over the other's. */
export function mobilityEdge(mine: SideManoeuvre, theirs: SideManoeuvre, year: number): MobilityEdge {
  const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
  const armour = clamp01(Math.log2((mine.armour + 0.3) / (theirs.armour + 0.3)) / 2.5);
  // The air in three roles (PM's decision, 6 December 2026): fighters, with the enemy's air defence against them, win the
  // command of the air; attack planes and bombers strike the ground fight as far as their side commands the air – the
  // enemy's strike aircraft only as far as it does – as the Luftwaffe's bombing broke the 55th Division at Sedan on 13 May 1940
  // (en.wikipedia.org/wiki/Battle_of_Sedan_(1940)); scouts only see (no part here). Before the first fighters of 1915 no
  // side commands the air, and no aircraft weighs in the ground fight.
  const sky = clamp01(Math.log2((mine.air + 1) / (theirs.air + theirs.airDefence + 1)) / 3);
  const theirSky = clamp01(Math.log2((theirs.air + 1) / (mine.air + mine.airDefence + 1)) / 3);
  const air = sky * clamp01(Math.log2(((mine.strike ?? 0) + 1) / ((theirs.strike ?? 0) * theirSky + 1)) / 3);
  const command = clamp01(Math.log2((mine.command ?? 1) / (theirs.command ?? 1)) / COMMAND_SPAN);
  return { armour, air, sky, command, edge: (motorisation(year) * ((armour + air) / 2 + DOCTRINE * command)) / (1 + theirs.drones) };
}

/** A front move the engine makes: a province's new share for the side in "to", its fall, or its attacker driven out ("occupy" by the holder). */
/** Another war a run-on goes on into: the side's members in it, and the enemy whose land it enters. */
interface Beyond {
  war: War;
  side: string[];
  other: string[];
}

export interface FrontMove {
  region: string;
  to: string;
  mode: "contest" | "occupy";
  share?: number;
  /** The share under which the side is driven out, where not DRIVEN_OUT: a ring fortress's garrison, at the last of its ring. */
  floor?: number;
}

/** Wars being fought now. */
const fought = (state: Pick<GameState, "wars">) => state.wars.filter((w) => !w.truce);

/** The provinces of a war's front: those each side holds next to the other's, and those the front runs through. */
export function warFront(state: Pick<GameState, "regions">, index: Pick<MapIndex, "neighbors">, war: Pick<War, "attackers" | "defenders">): string[] {
  const a = new Set(war.attackers);
  const d = new Set(war.defenders);
  const out: string[] = [];
  for (const id in state.regions) {
    const r = state.regions[id];
    const enemy = a.has(r.controller) ? d : d.has(r.controller) ? a : null;
    if (!enemy) continue;
    if ((r.contested && enemy.has(r.contested)) || (index.neighbors[id] ?? []).some((n) => state.regions[n] && enemy.has(state.regions[n].controller))) out.push(id);
  }
  return out;
}

/** How a side advances at one province: the edge it fights at (manoeuvre included), the doublings past what it needs, points of the province a month, and the same pace in points of a province of PACE_KM2 (about kilometres). */
export interface Advance {
  edge: number;
  surplus: number;
  rate: number;
  pace: number;
}

type StrengthState = Pick<GameState, "countries" | "regions" | "wars" | "date"> & Partial<Pick<GameState, "chronicle" | "scenarioId" | "variant" | "player" | "politics" | "alliances" | "step" | "plans" | "garrisons" | "civilWars" | "mode">>;

/**
 * The strength of the fighting at each front: every country's power, as far
 * as its means bring it to the fighting, spread over the front provinces it
 * holds or fights in, across all its wars; and how fast each side can
 * advance at a province.
 */
export function frontStrength(state: StrengthState, index: Pick<MapIndex, "neighbors"> & Partial<Pick<MapIndex, "regions" | "coasts">>, shared?: FrontMeans) {
  const fronts = new Map<string, string[]>(fought(state).map((w) => [w.id, warFront(state, index, w)]));
  const warsById = new Map(fought(state).map((w) => [w.id, w]));
  // The means are read from the state alone: a caller that reads one state's fronts more than once shares them (`shared`).
  const means = shared ?? frontMeans(state, index);
  const capital = capitalsIn(state, index.regions);
  const posts = new Map<string, Set<string>>();
  /**
   * What each post takes of a member's army, tag|id: its share by how much can reach it from home and from its heartland
   * (engine/warMeans.ts reach and core). A colony across a sea takes a sliver, as its garrison was, and the army stands
   * where it can be supplied: Germany's in 1914 on the Rhine and in the east, not spread over Togo and Kamerun as thickly
   * as over Lorraine.
   */
  const weights = new Map<string, number>();
  // A post on a member's own land beyond its heartland is its colony's garrison: one colony, one share of what the ships
  // carry, however long its border – tag|id to the colony (tag|side|part of the side's land), and how many posts each has.
  const colonyOf = new Map<string, string>();
  // Each member's main effort, by its staff's plan of the date (engine/scenarios/efforts.ts): the enemies it puts its
  // weight against, and the wars each of its posts is fought in, tag|id – the theatres where those enemies stand are found
  // once every front is known (`postShare`).
  const efforts = new Map<string, EffortSeed | undefined>();
  const effortPlan = (tag: string) => {
    if (!efforts.has(tag)) efforts.set(tag, planOf(state, tag, state.date, state.step ? addStep(state.date, state.step) : state.date, state.scenarioId ? MOBILISE_MONTHS[state.scenarioId] : 0, (enemies) => frontClimate(state, index, tag, enemies)));
    return efforts.get(tag);
  };
  const effortAgainst = (tag: string) => effortPlan(tag)?.against;
  const postWars = new Map<string, { tag: string; id: string; wars: War[] }>();
  // The members with a post their heartland marches to (engine/warMeans.ts core): a front of their own at home.
  const homeFront = new Set<string>();
  // Each member's posts its heartland marches to, and those it reaches only over the sea – a colony's, a landing's – tag|id.
  const homePost = new Set<string>();
  const seaPost = new Set<string>();
  // Each member's sides at its posts over the sea, tag|id: what its lift lands there bounds the threat it poses (`firstAt`).
  const seaSides = new Map<string, { side: string[]; enemy: string[] }>();
  // The wars each member's post stands in as a member, tag|id.
  const warsAtPost = new Map<string, War[]>();
  // An ally's posts on a friend's front province in its own war (tag|id|war): that war fights there too.
  const besideAt = new Set<string>();
  const atWar = (a: string, b: string) => fought(state).some((w) => (w.attackers.includes(a) && w.defenders.includes(b)) || (w.defenders.includes(a) && w.attackers.includes(b)));
  const post = (tag: string, id: string, war: War, march = 1) => {
    const set = posts.get(tag) ?? new Set<string>();
    set.add(id);
    posts.set(tag, set);
    const side = war.attackers.includes(tag) ? war.attackers : war.defenders.includes(tag) ? war.defenders : null;
    const enemy = side === war.attackers ? war.defenders : war.attackers;
    const core = side ? means.core(tag, id, side, enemy) : 1;
    // Over the sea the share of its army its ships can carry there, arrived or not (engine/warMeans.ts potential): what has
    // not come yet waits for its ships, it is not spread over its other fronts (PM's rule of 12 December 2026).
    const k = (side ? Math.min(means.potential(tag, id, side, enemy), core) : 1) * march;
    const key = `${tag}|${id}`;
    weights.set(key, Math.max(weights.get(key) ?? 0, k));
    if (side) {
      const wars = warsAtPost.get(key);
      if (!wars) warsAtPost.set(key, [war]);
      else if (!wars.includes(war)) wars.push(war);
    }
    // A front at home is one its heartland marches to through its own land (`core` with the member alone): a province it
    // reaches only through a friend's – Jersey, across the straits from a France still in the war – is not, and its
    // called-up soldiers still go where its side fights (`farShare`), not three quarters of its army to the island.
    if (side && core >= 1 && (side.length === 1 || means.core(tag, id, [tag], enemy) >= 1)) homeFront.add(tag);
    if (side) (core >= 1 ? homePost : seaPost).add(key);
    if (side && core < 1 && !seaSides.has(key)) seaSides.set(key, { side, enemy });
    const part = side && core < 1 && state.regions[id].owner === tag ? means.part(side, id) : undefined;
    if (part !== undefined && !colonyOf.has(key)) colonyOf.set(key, `${tag}|${[...side!].sort().join("+")}|${part}`);
    if (side && effortAgainst(tag)) {
      const at = postWars.get(key);
      if (at) at.wars.push(war);
      else postWars.set(key, { tag, id, wars: [war] });
    }
  };
  /** Whether a province is the land of a member's plan's axis itself (engine/scenarios/efforts.ts `through`): of a country it goes through, or one of its provinces. */
  const axisLand = (tag: string, id: string) => {
    const through = effortPlan(tag)?.through;
    return Boolean(through?.tags?.includes(state.regions[id]?.owner) || through?.regions?.includes(id));
  };
  for (const war of fought(state)) {
    for (const id of fronts.get(war.id) ?? []) {
      const r = state.regions[id];
      post(r.controller, id, war);
      // A contester posts on the fronts of its own wars only: its soldiers there fight those, not a third party's war.
      if (r.contested && (war.attackers.includes(r.contested) || war.defenders.includes(r.contested))) post(r.contested, id, war);
      // An ally whose plan's axis runs through a friend's land on the front stands there too, out of its own posts' share:
      // France's Seventh and First Armies at Breda and in the Gembloux gap in May 1940, beside the Dutch and the Belgians.
      for (const side of [war.attackers, war.defenders])
        if (side.includes(r.controller)) for (const tag of side) if (tag !== r.controller && axisLand(tag, id)) post(tag, id, war);
    }
    // And the provinces of its axis in the friend's land behind the front, from the day the friend is at war on its side, as
    // far as its men have marched there in the turn's days of that war (`reactionDays`): the Seventh and First Armies went
    // forward on 10 May 1940 and stood on the Dyle and at Breda on the 12th to the 14th, before a German reached them
    // (en.wikipedia.org/wiki/Battle_of_France, oldid 1388026380).
    // A friend is on the side in this war or at war with its enemy in another (the union of enemies, as `mass` has it):
    // Belgium was invaded on 10 May 1940 in a war of its own with Germany, and the Allies marched into it that morning.
    // The day it became a friend: this war's start, or the first of the friend's wars with that enemy.
    const end = state.step ? addStep(state.date, state.step) : state.date;
    const friendSince = (side: string[], c: string) => {
      if (side.includes(c)) return war.since;
      const enemy = side === war.attackers ? war.defenders : war.attackers;
      const linked = fought(state).filter((w) => (w.attackers.includes(c) && w.defenders.some((e) => enemy.includes(e))) || (w.defenders.includes(c) && w.attackers.some((e) => enemy.includes(e))));
      if (!linked.length) return undefined;
      const first = linked.reduce((a, w) => (w.since < a ? w.since : a), linked[0].since);
      return first > war.since ? first : war.since;
    };
    for (const side of [war.attackers, war.defenders])
      for (const tag of side)
        for (const id of effortPlan(tag)?.through?.regions ?? []) {
          const r = state.regions[id];
          const since = r ? friendSince(side, r.controller) : undefined;
          if (!r || !since || r.contested || r.controller === tag || (fronts.get(war.id) ?? []).includes(id)) continue;
          const span = Math.max(0, daysBetween(since > state.date ? since : state.date, end));
          const march = since > state.date ? Math.max(0, 1 - reactionDays(state, tag, index.regions?.[id]) / Math.max(1e-9, span)) : 1;
          if (march > 0) post(tag, id, war, march);
        }
    // And a defender's own provinces on the border of a friend's land on the front: the line at home
    // behind the friend, where the enemy comes on through it – France's Second and Ninth Armies on the Belgian border and
    // the Meuse in May 1940 (en.wikipedia.org/wiki/Battle_of_France, oldid 1388026380), its Fifth Army on the Sambre in
    // August 1914. Its men are there already: no march. An attacker does not wait at home behind a friend: it goes into
    // the friend's land to the line, as Germany's corps in Slovakia did in September 1939 – its plan's axis (`through`).
    const line = new Set(fronts.get(war.id) ?? []);
    for (const side of [war.defenders]) {
      const near = new Set<string>();
      for (const f of line) if (side.includes(state.regions[f]?.controller ?? "")) near.add(f);
      for (const f of near)
        for (const o of index.neighbors[f] ?? []) {
          const r = state.regions[o];
          if (!r || r.contested || line.has(o) || r.controller === state.regions[f].controller || !side.includes(r.controller) || r.owner !== r.controller) continue;
          if (!posts.get(r.controller)?.has(o)) post(r.controller, o, war);
        }
      // And under the union of enemies: its own provinces on the border of a friend's land at war with the same enemy in a
      // war of its own – France's on the Belgian border from 10 May 1940, Belgium's war apart from France's.
      // Its land on that war's front or one province behind it: not a colony's border far from the fighting.
      const linked = fought(state).filter((w) => w.id !== war.id && w.attackers.some((a) => war.attackers.includes(a)) && w.defenders.some((c) => !side.includes(c)));
      const friends = new Set(linked.flatMap((w) => w.defenders).filter((c) => !side.includes(c)));
      const reached = new Set<string>();
      for (const w of linked) for (const f of fronts.get(w.id) ?? []) for (const x of [f, ...(index.neighbors[f] ?? [])]) reached.add(x);
      if (friends.size)
        for (const id of reached) {
          const r = state.regions[id];
          if (!r || !friends.has(r.controller)) continue;
          for (const o of index.neighbors[id] ?? []) {
            const h = state.regions[o];
            if (!h || h.contested || line.has(o) || !side.includes(h.controller) || h.owner !== h.controller) continue;
            if (!posts.get(h.controller)?.has(o)) post(h.controller, o, war);
          }
        }
    }
  }
  // Land an ally holds on a front where its own army cannot march (engine/warMeans.ts core: cut off from its heartland) is held
  // by the ally beside it that can, out of that ally's own post next door – one army spread over both, not a new one: land
  // freed and handed back to its owner is still held by the army that freed it, as France's civil government returned in
  // 1944 behind the Allied line, and the Belgian front of 1914–18 was held with the British at Ypres and the French on the
  // Yser beside the Belgians (PM's rule of 14 December 2026). An owner whose army can reach it holds it alone. Only the
  // liberator, and only land it handed back this war (the chronicle's record, engine/occupation.ts returnToAllies): a
  // colony's holder is never reached by its home army (warMeans core), and its garrison holds it, not a neighbour.
  const freed = new Map<string, { by: string; to: string; on: string }[]>();
  for (const e of state.chronicle ?? [])
    for (const c of e.applied) if (c.kind === "liberate" && !c.peaceful) freed.set(c.region, [...(freed.get(c.region) ?? []), { by: c.from, to: c.to, on: e.from }]);
  for (const war of fought(state)) {
    for (const id of fronts.get(war.id) ?? []) {
      const r = state.regions[id];
      const side = war.attackers.includes(r.controller) ? war.attackers : war.defenders.includes(r.controller) ? war.defenders : null;
      if (!side || r.contested) continue;
      const enemy = side === war.attackers ? war.defenders : war.attackers;
      const by = (freed.get(id) ?? []).filter((f) => f.to === r.controller && f.on >= war.since).map((f) => f.by);
      if (!by.length || means.core(r.controller, id, [r.controller], enemy) >= 1) continue;
      for (const n of index.neighbors[id] ?? []) {
        const ally = state.regions[n]?.controller;
        if (!ally || !by.includes(ally) || ally === r.controller || enemy.includes(ally) || atWar(ally, r.controller) || posts.get(ally)?.has(id)) continue;
        const own =
          side.includes(ally) && fronts.get(war.id)?.includes(n)
            ? war
            : fought(state).find((w) => {
                const mine = w.attackers.includes(ally) ? w.attackers : w.defenders.includes(ally) ? w.defenders : null;
                const theirs = mine === w.attackers ? w.defenders : w.attackers;
                return mine && theirs.some((t) => enemy.includes(t)) && fronts.get(w.id)?.includes(n);
              });
        if (!own || means.core(ally, id, [ally], enemy) < 1) continue;
        const k = weights.get(`${ally}|${n}`) ?? 0;
        if (k <= 0) continue;
        post(ally, id, own);
        if (own !== war) besideAt.add(`${ally}|${id}|${own.id}`);
        weights.set(`${ally}|${id}`, k / 2);
        weights.set(`${ally}|${n}`, k / 2);
        break;
      }
    }
  }
  /** Whether a side's land behind a province of its line has a port nearest a member's capital over a sea the side commands. */
  const portFor = (tag: string, id: string, side: string[], enemy: string[], km: (x: string) => number) => {
    const shores = (index as Partial<Pick<MapIndex, "sea">>).sea?.shores;
    const seen = new Set([id]);
    const queue = [id];
    let port: string | undefined;
    while (queue.length) {
      const x = queue.pop()!;
      // A coast of the sea, not of a lake (MapIndex sea.shores), where the map has one.
      const coast = shores ? !!shores[x] : !!index.regions?.[x]?.coastal;
      if (coast && !state.regions[x]?.contested && (port === undefined || km(x) < km(port))) port = x;
      for (const n of index.neighbors[x] ?? []) {
        if (seen.has(n) || !side.includes(state.regions[n]?.controller ?? "")) continue;
        seen.add(n);
        queue.push(n);
      }
    }
    return port !== undefined && means.seaAt(side, enemy, port) >= 1;
  };
  // An expedition on its friends' line (PM, 13 December 2026): a member whose part of a war's front lies over the sea from
  // its heartland (engine/warMeans.ts core) holds a stretch of the line its side holds there, from its own posts on it or
  // the province nearest its capital, as long as its trained soldiers' share of the armies holding it (`fieldedParts`) –
  // the BEF held some 40 km around Ypres in late 1914, about 140 km by mid-1916 and 200 km in 1918, and stood between
  // the French First Army and the Belgians in May 1940 (PM's figures). It stands beside the army it fights with, its
  // friend's there with the most soldiers: the BEF went up on the left of the French Fifth Army at Mons in August 1914 and
  // into Belgium in May 1940 as part of Gamelin's Plan D, not before it (en.wikipedia.org/wiki/Battle_of_Mons,
  // /Dyle_Plan). Its posts there are posts over the sea, on its expedition's budget (`seaBudget`).
  for (const war of fought(state)) {
    const line = fronts.get(war.id) ?? [];
    for (const side of [war.attackers, war.defenders]) {
      const enemy = side === war.attackers ? war.defenders : war.attackers;
      const held = new Set(line.filter((id) => side.includes(state.regions[id]?.controller ?? "")));
      if (held.size < 2) continue;
      const span = (ids: Iterable<string>) => {
        let km = 0;
        for (const id of ids) {
          const f = means.frontage(id);
          if (f < Infinity) km += f;
        }
        return km;
      };
      const whole = span(held);
      if (!(whole > 0)) continue;
      const holders = new Set([...held].map((id) => state.regions[id].controller));
      for (const tag of side) {
        const home = index.regions ? capital(tag).at : undefined;
        if (!home) continue;
        const km = (id: string) => (index.regions?.[id]?.at ? distanceKm(index.regions[id].at!, home) : Infinity);
        const nearest = [...held].reduce((a, id) => (km(id) < km(a) ? id : a));
        if (means.core(tag, nearest, side, enemy) >= 1 || !(means.reach(tag, nearest, side, enemy) > 0)) continue;
        // It comes by sea: to its side's port on that land nearest its capital, over a sea its side commands there – the BEF
        // through Cherbourg, Le Havre and Saint-Nazaire in 1939; none sailed for Poland, across a Baltic Germany held.
        if (!portFor(tag, nearest, side, enemy, km)) continue;
        const mine = fieldedParts(state, tag).troops;
        let others = 0;
        for (const h of holders) if (h !== tag) others += state.countries[h]?.economy?.troops ?? 0;
        if (!(mine > 0) || !(others > 0)) continue;
        const want = (whole * mine) / (mine + others);
        const sector = new Set([...held].filter((id) => posts.get(tag)?.has(id)));
        if (!sector.size) {
          let partner: string | undefined;
          for (const h of side)
            if (h !== tag && [...held].some((id) => posts.get(h)?.has(id)) && (partner === undefined || (state.countries[h]?.economy?.troops ?? 0) > (state.countries[partner]?.economy?.troops ?? 0))) partner = h;
          const beside = partner ? [...held].filter((id) => posts.get(partner)?.has(id)) : [];
          sector.add(beside.length ? beside.reduce((a, id) => (km(id) < km(a) ? id : a)) : nearest);
        }
        // The land behind it its side holds, joined to it: the stretch does not jump across the enemy's country.
        const joined = new Set(sector);
        for (const queue = [...sector]; queue.length; )
          for (const n of index.neighbors[queue.pop()!] ?? [])
            if (!joined.has(n) && side.includes(state.regions[n]?.controller ?? "")) {
              joined.add(n);
              queue.push(n);
            }
        while (span(sector) < want) {
          let next: string | undefined;
          for (const id of sector) for (const x of index.neighbors[id] ?? []) if (held.has(x) && !sector.has(x) && (next === undefined || km(x) < km(next))) next = x;
          // Where the line it holds runs on through the enemy's salient, the nearest stretch beyond it.
          if (next === undefined) for (const x of held) if (!sector.has(x) && joined.has(x) && (next === undefined || km(x) < km(next))) next = x;
          if (next === undefined) break;
          sector.add(next);
        }
        for (const id of sector) if (!posts.get(tag)?.has(id)) post(tag, id, war);
      }
    }
  }
  const garrisons = new Map<string, number>();
  for (const colony of colonyOf.values()) garrisons.set(colony, (garrisons.get(colony) ?? 0) + 1);
  /**
   * Allied garrisons (engine/garrisons.ts): each one's posts, the front provinces it stands in of the wars its power fights
   * on its host's side – "war|id" – and its share of its power's army. Its soldiers fight there and nowhere else; the rest
   * of the army fights as without it (`restOf`), so none counts twice. A garrison with no post stands, out of the fight.
   * A garrison its power keeps as a base (GarrisonSeed.base) also posts to its power's own wars, at the front provinces its
   * side holds within BASE_KM of where it stands – close by, in its ships' terms: there its soldiers come as its ships and
   * transports carry them (`men`, engine/warMeans.ts sent), and its aircraft fly at once from where they stand to the posts
   * within their reach (`air`: fighters and attack planes within the era's fighter-bomber radius, bombers within their range).
   * Eighth Army went from Japan to Korea in July 1950, Task Force Smith flown in from Itazuke on 30 June and 1 July, while the
   * F-80s of Itazuke flew over Korea from 28 June (en.wikipedia.org/wiki/Battle_of_Osan, oldid 1375327001; Bingham, Joint
   * Force Quarterly 91).
   */
  const reachOfAir = { tactical: tacticalRadius(yearOf(state.date)), bomber: bombRange(yearOf(state.date)) };
  const stationed = liveGarrisons(state).map((g) => {
    const at: string[] = [];
    const men = new Map<string, number>();
    const air = { tactical: new Map<string, number>(), bomber: new Map<string, number>() };
    for (const war of fought(state)) if (fightsIn(g, war)) for (const id of fronts.get(war.id) ?? []) if (standsIn(state, g, id)) at.push(`${war.id}|${id}`);
    const bases = g.base ? Object.keys(state.regions).flatMap((x) => (standsIn(state, g, x) && index.regions?.[x]?.at ? [index.regions[x].at!] : [])) : [];
    for (const war of bases.length ? fought(state) : []) {
      const side = fightsIn(g, war) ? null : war.attackers.includes(g.by) ? war.attackers : war.defenders.includes(g.by) ? war.defenders : null;
      if (!side) continue;
      const posts: { key: string; id: string; to: [number, number]; km: number }[] = [];
      for (const id of fronts.get(war.id) ?? []) {
        const to = index.regions?.[id]?.at;
        if (!to || !side.includes(state.regions[id]?.controller ?? "")) continue;
        const km = Math.min(...bases.map((b) => distanceKm(b, to)));
        if (km <= BASE_KM) posts.push({ key: `${war.id}|${id}`, id, to, km });
      }
      // It lands at the port its side holds nearest to it on each post's land – a coastal province held whole – and marches on
      // from there (DEPLOY_KM a month), filling the posts nearest the port first, each from the day its soldiers get there:
      // Eighth Army landed at Pusan and went north by rail, Task Force Smith to Osan, the 24th Division to the Kum and Taejon,
      // and no American stood on the 38th parallel (Appleman, South to the Naktong, ch. V–IX). With no such port it lands
      // where it fights.
      const masses = landMassOf(index.neighbors);
      const ports = new Map<number | undefined, { at: [number, number]; km: number } | null>();
      const portFor = (id: string) => {
        const m = masses.get(id);
        let port = ports.get(m);
        if (port !== undefined) return port;
        port = null;
        for (const [x, r] of Object.entries(state.regions)) {
          const p = index.regions?.[x];
          if (!p?.at || !p.coastal || r.contested || !side.includes(r.controller) || masses.get(x) !== m) continue;
          const km = Math.min(...bases.map((b) => distanceKm(b, p.at!)));
          if (!port || km < port.km) port = { at: p.at, km };
        }
        ports.set(m, port);
        return port;
      };
      const marching = posts
        .map((p) => {
          const port = portFor(p.id);
          return port ? { key: p.key, km: port.km, late: distanceKm(port.at, p.to) / DEPLOY_KM } : { key: p.key, km: p.km, late: 0 };
        })
        .sort((a, b) => a.late - b.late);
      // Each post a like share of it, the nearest filled first by what has come there.
      marching.forEach((p, i) => {
        at.push(p.key);
        men.set(p.key, Math.min(1, Math.max(0, marching.length * means.sent(g.by, war, p.km, g.troops, g.shipping, p.late) - i)));
      });
      if (!posts.length) continue;
      // Its aircraft over this war, its posts' share of all its posts: over the provinces of the front within their reach of
      // its own airfields, and of its side's nearer the front as much of them as has come there (`sent`, at its lift's pace)
      // – never past what the ground holds (engine/warMeans.ts airReach). Spread by what reaches each; what has come
      // nowhere near stays on its airfields.
      const fields: { at: [number, number]; km: number }[] = [];
      for (const [x, r] of Object.entries(state.regions)) {
        const to = index.regions?.[x]?.at;
        if (!to || !side.includes(r.controller ?? r.owner)) continue;
        const km = Math.min(...bases.map((b) => distanceKm(b, to)));
        if (km <= BASE_KM) fields.push({ at: to, km });
      }
      const line = (fronts.get(war.id) ?? []).flatMap((id) => {
        const to = index.regions?.[id]?.at;
        return to ? [{ key: `${war.id}|${id}`, to, km: Math.min(...bases.map((b) => distanceKm(b, to))) }] : [];
      });
      for (const kind of ["tactical", "bomber"] as const) {
        const radius = reachOfAir[kind];
        const reaches: [string, number][] = [];
        for (const p of line) {
          let a = p.km <= radius ? 1 : 0;
          if (a < 1) {
            let near = Infinity;
            for (const f of fields) if (f.km < near && Math.abs(f.at[1] - p.to[1]) <= radius / 111 && distanceKm(f.at, p.to) <= radius) near = f.km;
            if (near < Infinity) a = means.sent(g.by, war, near, g.troops, g.shipping);
          }
          if (a > 0) reaches.push([p.key, a]);
        }
        const sum = reaches.reduce((n, [, a]) => n + a, 0);
        const most = reaches.reduce((n, [, a]) => Math.max(n, a), 0);
        for (const [key, a] of reaches) air[kind].set(key, (posts.length * most * a) / sum);
      }
    }
    return { g, at: new Set(at), share: garrisonShare(state, g), men, air };
  });
  /** The share of a country's army in its garrisons, standing or fighting. */
  const garrisoned = (tag: string) => Math.min(1, stationed.reduce((sum, s) => sum + (s.g.by === tag ? s.share : 0), 0));
  /**
   * The posts of the members' main efforts: those in a theatre where an enemy its plan names stands – the west for
   * Germany in 1914, however many of its wars France and Britain joined – but not a colony's (the plan sends the home
   * army), and only for a member that also holds a front elsewhere, which its plan holds with less – or whose plan has
   * an axis (`through`), which shifts its weight along that one front: France's whole army faced Germany in August 1914,
   * and Plan XVII still put 37 of its 48 first-line divisions on the German frontier (engine/scenarios/efforts.ts) – or
   * whose plan names history's sectors, which hold their share of the army whatever the enemy there asks: Potiorek kept
   * 19 of Austria-Hungary's 52 divisions against Serbia in 1914 (`holdK` takes nothing from a post on the plan's path).
   */
  let mains: Set<string> | null = null;
  const elsewhere = new Set<string>();
  const mainPosts = () => {
    if (mains) return mains;
    mains = new Set();
    const found: string[] = [];
    for (const [key, { tag, id, wars }] of postWars) {
      if (colonyOf.has(key)) continue;
      const foes = effortAgainst(tag) ?? [];
      // A post off the war's front – an ally's axis in a friend's land, its own border behind a friend – is of the main
      // effort when the war it stands in is fought with an enemy its plan names: the Seventh and First Armies and the BEF
      // went into Belgium under the Dyle plan as the Allies' main effort, some 30 divisions (J. Jackson, The Fall of France,
      // 2003; en.wikipedia.org/wiki/Dyle_Plan).
      const main = wars.some((war) => {
        const theatre = theatreOf(war, id);
        if (theatre === undefined) return !(fronts.get(war.id) ?? []).includes(id) && foes.some((x) => war.attackers.includes(x) || war.defenders.includes(x));
        return foes.some((x) => presentIn(war, theatre).has(x));
      });
      if (main) found.push(key);
      else elsewhere.add(tag);
    }
    for (const key of found) {
      const tag = postWars.get(key)!.tag;
      if (elsewhere.has(tag) || effortPlan(tag)?.through || effortPlan(tag)?.sectors?.length) mains.add(key);
    }
    return mains;
  };
  /** Whether a member fights a province as its main effort: a post of it, or an enemy's province next to one it attacks from. */
  const mainAt = (tag: string, id: string) => {
    const main = mainPosts();
    if (main.has(`${tag}|${id}`)) return true;
    return !posts.get(tag)?.has(id) && (index.neighbors[id] ?? []).some((n) => main.has(`${tag}|${n}`));
  };
  /**
   * Whether a province is on the axis of a member's plan (engine/scenarios/efforts.ts `through`): in or next to the land of
   * a country it goes through; in a province it names, or next to one the member does not hold yet – the corridor ahead,
   * not the ground beside what its spearhead has taken. Army Group A's 45½ divisions went through Luxembourg and the
   * Belgian Ardennes to the Meuse in May 1940; Liège, beside the Ardennes, was Army Group B's (en.wikipedia.org/wiki/
   * Battle_of_France, oldid 1388026380). Counted by every neighbour of the corridor, two thirds of Germany's posts were its
   * axis and the axis took no more than an even spread: 35% of the army, not the plan's 45½ of 93.
   */
  const onAxis = (tag: string, id: string) => {
    const through = effortPlan(tag)?.through;
    if (!through?.tags?.length && !through?.regions?.length) return false;
    const owned = (x: string) => Boolean(through.tags?.includes(state.regions[x]?.owner) || through.regions?.includes(x));
    const ahead = (x: string) => Boolean(through.tags?.includes(state.regions[x]?.owner) || (through.regions?.includes(x) && state.regions[x]?.controller !== tag));
    return owned(id) || (index.neighbors[id] ?? []).some(ahead);
  };
  /**
   * Whether a run on from a breach goes into a province (`corridor`): a breach on a member's plan's axis runs on along it –
   * into the provinces the axis names, or the land of the countries it goes through and next to it – and leaves the flanks
   * to the formations behind. The panzer corridor of May 1940 ran west from Sedan to the sea at the Somme's mouth while the
   * infantry held its flanks on the Aisne and the Somme, and the drive behind the Maginot Line came with Fall Rot in June
   * (en.wikipedia.org/wiki/Battle_of_France, oldid 1388026380). A breach elsewhere runs on where the odds take it.
   * An axis whose objective the side takes within the turn (`held`, the turn's falls counted) is spent from then on, not
   * from the next turn (engine/scenarios/efforts.ts `through.objective`): the corridor reached the sea at Noyelles on 20
   * May 1940, and what the month has left is the flanks' to take.
   */
  const corridor = (side: readonly string[], root: string, id: string, held?: (x: string) => boolean) => {
    for (const tag of side) {
      const through = effortPlan(tag)?.through;
      if ((!through?.tags?.length && !through?.regions?.length) || !onAxis(tag, root)) continue;
      if (held && through.objective?.length && through.objective.every(held)) continue;
      return through.regions?.length ? through.regions.includes(id) : onAxis(tag, id);
    }
    return true;
  };
  /**
   * Whether a breach on a member's plan's axis has spent it within the turn: its objective taken by the turn's falls
   * (`held`), not held at the turn's start. Its run stops there, and what the turn has left goes to the flanks – after
   * Abbeville on 20 May 1940 the panzers turned north to Boulogne (25 May) and Calais (26 May) against the pocket while
   * the infantry held the Somme and the Aisne, and Paris waited for Fall Rot on 5 June (/Battle_of_France, oldid 1388026380).
   */
  const spentNow = (side: readonly string[], root: string, held: (x: string) => boolean) =>
    side.some((tag) => {
      const through = effortPlan(tag)?.through;
      if ((!through?.tags?.length && !through?.regions?.length) || !through.objective?.length || !onAxis(tag, root)) return false;
      return through.objective.every(held) && !through.objective.every((x) => side.includes(state.regions[x]?.controller ?? ""));
    });
  /**
   * How much more a post of a member's main effort on its plan's axis takes than one off it: so much that the axis holds the
   * plan's share of the main effort's weight (`through.share`) – Germany's First to Fifth Armies through Belgium and
   * Luxembourg in August 1914, the Sixth and Seventh holding Lorraine and Alsace – never less than an even spread. Once the
   * land it goes through is taken, the axis runs on from it: its posts there face what lies beyond. An axis wholly in a
   * friend's land takes its share and no more, however many provinces it spans: France sent 16 of its 104 divisions for
   * the north into the Low Countries in May 1940, not its army (engine/scenarios/efforts.ts).
   */
  const axes = new Map<string, number>();
  const axisWeight = (tag: string) => {
    let k = axes.get(tag);
    if (k !== undefined) return k;
    // Beside history's sectors (`sectorWeights`) the axis takes its share of the army out of what they leave.
    const left = 1 - sectorShares(tag);
    const share = left > 0 ? (effortPlan(tag)?.through?.share ?? 0) / left : 0;
    let on = 0;
    let off = 0;
    let own = false;
    for (const key of mainPosts()) {
      if (!key.startsWith(`${tag}|`)) continue;
      const id = key.slice(tag.length + 1);
      const w = weights.get(key) ?? 0;
      if (onAxis(tag, id)) {
        on += w;
        own ||= state.regions[id]?.controller === tag;
      } else if (sectorOf(tag, id) < 0) off += w;
    }
    const even = (share * off) / ((1 - share) * on);
    k = share > 0 && share < 1 && on > 0 && off > 0 ? (own ? Math.max(1, even) : even) : 1;
    axes.set(tag, k);
    return k;
  };
  /** Which of history's sectors of a member's plan a province is in (engine/scenarios/efforts.ts `sectors`), or -1. */
  const sectorOf = (tag: string, id: string) => effortPlan(tag)?.sectors?.findIndex((x) => x.regions.includes(id)) ?? -1;
  /** The shares of the army history's sectors of a member's plan take where it has posts in them. */
  const sectorShares = (tag: string) => {
    const sectors = effortPlan(tag)?.sectors ?? [];
    let sum = 0;
    for (const x of sectors) if ([...mainPosts()].some((key) => key.startsWith(`${tag}|`) && x.regions.includes(key.slice(tag.length + 1)))) sum += x.share;
    return Math.min(1, sum);
  };
  /**
   * How much more, or less, a post of a member's main effort in one of history's sectors takes than one outside them: so
   * much that each sector holds its share of the main effort's weight (`sectors`) – France's Second Army at Sedan 8 of
   * 104 divisions with the Ninth's two at Monthermé, the Maginot Line 39 – and the axis and the rest share what is left.
   */
  const sectorKs = new Map<string, number[]>();
  const sectorWeights = (tag: string) => {
    let ks = sectorKs.get(tag);
    if (ks) return ks;
    const sectors = effortPlan(tag)?.sectors ?? [];
    const on = sectors.map(() => 0);
    let rest = 0;
    for (const key of mainPosts()) {
      if (!key.startsWith(`${tag}|`)) continue;
      const id = key.slice(tag.length + 1);
      const w = weights.get(key) ?? 0;
      const i = sectorOf(tag, id);
      if (i >= 0) on[i] += w;
      else rest += w * (onAxis(tag, id) ? axisWeight(tag) : 1);
    }
    const left = 1 - sectorShares(tag);
    ks = sectors.map((x, i) => (on[i] > 0 && rest > 0 && left > 0 ? (x.share * rest) / (left * on[i]) : 1));
    sectorKs.set(tag, ks);
    return ks;
  };
  /** A post's weight within its member's main effort: on its plan's axis, or in one of history's sectors. */
  const effortWeight = (tag: string, id: string) => {
    const i = sectorOf(tag, id);
    return i >= 0 ? sectorWeights(tag)[i] : onAxis(tag, id) ? axisWeight(tag) : 1;
  };
  /**
   * How much more a post of a member's main effort takes than one of its other fronts at home: so much that the main effort
   * holds the plan's share of the army at home (`share`) – Germany's 75 divisions in the west in August 1914 against the
   * Eighth Army's ten in East Prussia – or less than an even spread where the share says so: Austria-Hungary put 33 of
   * its 52 divisions against Russia on a front far longer than Serbia's (engine/scenarios/efforts.ts). Each post still
   * holds what its enemy asks (`holdK`). MAIN for a plan with no share.
   */
  const mainKs = new Map<string, number>();
  const mainWeight = (tag: string) => {
    let k = mainKs.get(tag);
    if (k !== undefined) return k;
    const share = effortPlan(tag)?.share;
    // A member with no front elsewhere has nothing to take from: its whole army is the main effort, weighed by its axis alone.
    mainPosts();
    if (!elsewhere.has(tag)) k = 1;
    else if (share === undefined) k = MAIN;
    else {
      let on = 0;
      let off = 0;
      for (const id of posts.get(tag) ?? []) {
        const key = `${tag}|${id}`;
        if (!homePost.has(key)) continue;
        const w = weights.get(key) ?? 0;
        if (mainPosts().has(key)) on += w * effortWeight(tag, id);
        else off += w;
      }
      k = share > 0 && share < 1 && on > 0 && off > 0 ? (share * off) / ((1 - share) * on) : 1;
    }
    mainKs.set(tag, k);
    return k;
  };
  /**
   * What of its share a member takes to a province: a colony's garrison the colony's share split over its posts; its main
   * effort `mainWeight` times its share, where it holds and where it attacks, and more on its plan's axis (`axisWeight`);
   * 1 anywhere else.
   */
  const shareOf = (tag: string, id: string) => {
    const colony = colonyOf.get(`${tag}|${id}`);
    return colony ? 1 / (garrisons.get(colony) ?? 1) : mainAt(tag, id) ? mainWeight(tag) * effortWeight(tag, id) : 1;
  };
  /** The same, with the main effort's mass on its path (`pathK`) and each post holding the enemy it faces (`holdK`). */
  const postShare = (tag: string, id: string) => shareOf(tag, id) * postK(tag, id);
  /**
   * What multiplies a member's share at a province: at its post, the main effort's path (`pathK`) and the hold it keeps
   * (`holdK`); at a province it attacks, that of its posts next to it, the most massed leading – the First Army went into
   * France from Hainaut with the mass the path gave it there, not with the effort's average.
   */
  const postK = (tag: string, id: string): number => {
    if (posts.get(tag)?.has(id)) return pathK(tag, id) * holdK(tag, id);
    const from = (index.neighbors[id] ?? []).filter((n) => posts.get(tag)?.has(n)).map((n) => pathK(tag, n) * holdK(tag, n));
    return from.length ? Math.max(...from) : 1;
  };
  /** A member's posts, each by the share of its army that can reach it. */
  const postWeight = (tag: string, id: string) => (weights.get(`${tag}|${id}`) ?? 0) * postShare(tag, id);
  /** The same before the main effort's mass is moved onto its path: their sum is the same (`pathK`). */
  const baseWeight = (tag: string, id: string) => (weights.get(`${tag}|${id}`) ?? 0) * shareOf(tag, id);
  const weighed = new Map<string, number>();
  const postsWeight = (tag: string) => {
    let n = weighed.get(tag);
    if (n === undefined) weighed.set(tag, (n = [...(posts.get(tag) ?? [])].reduce((sum, id) => sum + baseWeight(tag, id), 0)));
    return n;
  };
  /**
   * Economy of force within a member's main effort (PM's rule of 12 December 2026): a post that faces the enemy off its
   * plan's path keeps what holds the enemy there – that enemy over the defender's edge, as `freeOf` counts it – and the
   * rest goes to the posts on the path, each by the enemy it faces, so each attack gets its odds. The path is the forward
   * provinces whose next step lies toward the plan's objective: its `objective`, else the capital of the first enemy it
   * names. While the plan has an axis (`through`) this holds among the axis's posts, whose share the plan sets; after it,
   * within the whole main effort. In August 1914 the III Reserve Corps watched Antwerp while the First and Second Armies,
   * some 580,000 men, went at Charleroi and Mons against Lanrezac's Fifth Army and the BEF
   * (en.wikipedia.org/wiki/German_Army_order_of_battle_(1914), /Battle_of_Charleroi). The sum of the effort's weights is
   * unchanged, so the rest of the army is not touched.
   */
  const paths = new Map<string, Map<string, number>>();
  const goals = new Map<string, [number, number] | undefined>();
  /** Where a member's plan goes: its axis's `objective`, else the capital of the first enemy it names. */
  const pathGoal = (tag: string) => {
    if (!goals.has(tag)) {
      const plan = effortPlan(tag);
      const aims = (plan?.through?.objective ?? []).flatMap((x) => (index.regions?.[x]?.at ? [index.regions[x].at!] : []));
      goals.set(tag, aims.length ? [aims.reduce((a, x) => a + x[0], 0) / aims.length, aims.reduce((a, x) => a + x[1], 0) / aims.length] : plan?.against?.length ? capital(plan.against[0]).at : undefined);
    }
    return goals.get(tag);
  };
  // What stands at an enemy's province, before any of this: its strength by its posts' share (no `pathK`, so no member's
  // path waits on another's).
  const massOf = (e: string, n: string) => {
    const all = postsWeight(e);
    return posts.get(e)?.has(n) && all > 0 ? (restOf(e) * baseWeight(e, n)) / all : 0;
  };
  /**
   * The enemy a member's post faces on its plan's path – a step toward the objective, into the axis's land or the land of
   * an enemy the plan names; the province it contests itself is a step on it where it is that land – and off it, which it
   * only holds; and what holding asks there, in doublings (the era's defence, the line's digging and forts).
   */
  const facing = (tag: string, p: string) => {
    const plan = effortPlan(tag)!;
    const through = plan.through;
    const axis = Boolean(through?.tags?.length || through?.regions?.length);
    const goal = pathGoal(tag)!;
    const km = (x: string) => (index.regions?.[x]?.at ? distanceKm(index.regions[x].at!, goal) : Infinity);
    const foes = new Set<string>();
    for (const w of warsAtPost.get(`${tag}|${p}`) ?? []) (w.attackers.includes(tag) ? w.defenders : w.attackers).forEach((t) => foes.add(t));
    const need = 2 ** -(defence + lineEdge(state.regions[p]?.dug, year, fortHere(p, [...foes])));
    let faced = 0;
    let off = 0;
    for (const n of [p, ...(index.neighbors[p] ?? [])]) {
      const r = state.regions[n];
      if (!r || !foes.has(r.controller)) continue;
      const m = [...foes].reduce((a, e) => a + massOf(e, n), 0);
      const land = plan.against!.includes(r.controller) || plan.against!.includes(r.owner) || Boolean(axis && (through!.tags?.includes(r.owner) || through!.regions?.includes(n)));
      if (land && (n === p || km(n) < km(p))) faced += m;
      else off += m;
    }
    return { faced, off, need };
  };
  const pathK = (tag: string, id: string): number => {
    const key = `${tag}|${id}`;
    if (!homePost.has(key) || !mainPosts().has(key) || colonyOf.has(key)) return 1;
    let ks = paths.get(tag);
    if (ks) return ks.get(id) ?? 1;
    ks = new Map<string, number>();
    paths.set(tag, ks);
    const plan = effortPlan(tag);
    if (!plan?.against?.length) return 1;
    const through = plan.through;
    const axis = Boolean(through?.tags?.length || through?.regions?.length);
    if (!pathGoal(tag)) return 1;
    const mine = postsWeight(tag);
    const unit = mine > 0 ? restOf(tag) / mine : 0;
    if (unit <= 0) return 1;
    const rows: { id: string; m: number; hold: number; faced: number }[] = [];
    for (const k of mainPosts()) {
      if (!k.startsWith(`${tag}|`) || !homePost.has(k) || colonyOf.has(k)) continue;
      const p = k.slice(tag.length + 1);
      if (axis && !onAxis(tag, p)) continue;
      const { faced, off, need } = facing(tag, p);
      if (faced + off <= 0) continue;
      rows.push({ id: p, m: baseWeight(tag, p), hold: (off * need) / unit, faced });
    }
    // Each post keeps what holds the enemy off the path; what is left of the effort goes to the path, by the enemy there.
    const all = rows.reduce((a, x) => a + x.m, 0);
    const held = rows.reduce((a, x) => a + x.hold, 0);
    const facedAll = rows.reduce((a, x) => a + x.faced, 0);
    if (facedAll <= 0 || held >= all) return 1;
    for (const x of rows) if (x.m > 0) ks.set(x.id, (x.hold + ((all - held) * x.faced) / facedAll) / x.m);
    return ks.get(id) ?? 1;
  };
  /**
   * Economy of force on every front (PM's rule of 12 December 2026): each of a member's posts at home keeps at least what
   * holds the enemy it faces – that enemy's soldiers where they stand, its main effort's path counted (`pathK`), over the
   * era's defence – and a post short of it draws from the posts that have more than theirs, the quiet ones
   * first by what they spare; the plan's mass is what is left over. Joffre took the Sixth and Ninth Armies from Lorraine
   * to the Marne in late August 1914 (en.wikipedia.org/wiki/First_Battle_of_the_Marne); the Eighth Army held East Prussia
   * against two Russian armies (/Battle_of_Tannenberg). The sum of the posts' weights is unchanged. Both sides weigh at
   * once, so each reads the other's posts as they stand after a first such weighing (`level` 0, against the plain
   * masses): a side does not mass to hold against an enemy that has already moved away.
   */
  const holds = [new Map<string, Map<string, number>>(), new Map<string, Map<string, number>>()];
  /** The part of the turn each member's reserves stand at its post the enemy strikes this turn, tag|id (`mass`, `reactionShares`). */
  const struck = new Map<string, number>();
  // The enemies that could land at a member's coastal post, each by what its lift there carries in a month (in strength),
  // and, tag|enemy, the sum and the most of that over the member's home posts.
  const seaThreats = new Map<string, { by: string; men: number }[]>();
  const coastsUnder = new Map<string, { sum: number; most: number }>();
  const coastsDone = new Set<string>();
  const threatsAt = (tag: string, p: string) => {
    const key = `${tag}|${p}`;
    let list = seaThreats.get(key);
    if (list) return list;
    list = [];
    if (index.regions?.[p]?.coastal)
      for (const w of warsAtPost.get(key) ?? []) {
        const mine = w.attackers.includes(tag) ? w.attackers : w.defenders;
        const theirs = mine === w.attackers ? w.defenders : w.attackers;
        if (means.seaAt(theirs, mine, p) < 1) continue;
        for (const e of theirs) {
          const lift = means.lift(e, p, theirs, mine);
          if (lift > 0 && lift < Infinity && !list.some((x) => x.by === e)) list.push({ by: e, men: Math.min(restOf(e), lift / Math.max(1e-6, troopsPer(e))) });
        }
      }
    seaThreats.set(key, list);
    return list;
  };
  /** What a member keeps at a coastal home post against landings (in the landers' strength), `by` one lander alone. */
  const seaThreat = (tag: string, p: string, by?: string): number => {
    if (!coastsDone.has(tag)) {
      for (const q of posts.get(tag) ?? []) {
        if (!homePost.has(`${tag}|${q}`) || colonyOf.has(`${tag}|${q}`)) continue;
        for (const t of threatsAt(tag, q)) {
          const all = coastsUnder.get(`${tag}|${t.by}`) ?? { sum: 0, most: 0 };
          coastsUnder.set(`${tag}|${t.by}`, { sum: all.sum + t.men, most: Math.max(all.most, t.men) });
        }
      }
      coastsDone.add(tag);
    }
    let men = 0;
    for (const t of threatsAt(tag, p)) {
      if (by && t.by !== by) continue;
      const all = coastsUnder.get(`${tag}|${t.by}`);
      if (all && all.sum > 0) men += (all.most * t.men) / all.sum;
    }
    return men;
  };
  // The enemy's edge in manoeuvre over a side, doublings: each side's whole means (not one war's share of them, which
  // rests on the posts this weighs).
  const shocks = new Map<string, number>();
  const shockOf = (theirs: string[], mine: string[]) => {
    const key = `${theirs.join("+")}|${mine.join("+")}`;
    let v = shocks.get(key);
    if (v === undefined) {
      const whole = (tag: string) => means.force(tag);
      shocks.set(key, (v = Math.max(0, SHOCK * mobilityEdge(sideManoeuvre(state, theirs, whole), sideManoeuvre(state, mine, whole), year).edge)));
    }
    return v;
  };
  /**
   * The provinces whose enemy a post holds against: its own and those beside it; with no enemy there, the ring beyond,
   * which could reach it within the turn – Sedan behind the Belgian Ardennes in May 1940, the Germans at Liège.
   */
  const ringOf = (p: string, foes: ReadonlySet<string>): string[] => {
    const first = [p, ...(index.neighbors[p] ?? [])];
    if (first.some((n) => [...foes].some((e) => posts.get(e)?.has(n)))) return first;
    const seen = new Set(first);
    const second: string[] = [];
    for (const n of first)
      for (const m of index.neighbors[n] ?? [])
        if (!seen.has(m)) {
          seen.add(m);
          second.push(m);
        }
    return second;
  };
  const holdK = (tag: string, id: string, level = 1): number => {
    let ks = holds[level].get(tag);
    if (ks) return ks.get(id) ?? 1;
    holds[level].set(tag, (ks = new Map<string, number>()));
    const unit = density(tag);
    if (!(unit > 0)) return 1;
    const rows: { id: string; m: number; hold: number; sea: number; met: number; engaged: boolean }[] = [];
    for (const p of posts.get(tag) ?? []) {
      const key = `${tag}|${p}`;
      if (!homePost.has(key) || colonyOf.has(key)) continue;
      const m = baseWeight(tag, p) * pathK(tag, p);
      if (!(m > 0)) continue;
      const foes = new Set<string>();
      const friends = new Set<string>();
      let shock = 0;
      for (const w of warsAtPost.get(key) ?? []) {
        const mine = w.attackers.includes(tag) ? w.attackers : w.defenders;
        const theirs = mine === w.attackers ? w.defenders : w.attackers;
        theirs.forEach((t) => foes.add(t));
        mine.forEach((t) => friends.add(t));
        shock = Math.max(shock, shockOf(theirs, mine));
      }
      // A dug or fortified line takes off the shock by its strength, doubling for doubling: a thin line of field works keeps
      // most of it – the Meuse at Sedan had its bunkers, and the Germans crossed by manoeuvre in May 1940 – and a deep trench
      // system of 1916 almost none.
      shock = Math.max(0, shock - lineEdge(state.regions[p]?.dug, year, fortHere(p, [...foes])));
      let enemy = 0;
      // On a coast, its share of what an enemy commanding the sea there could land in a month: the most its lift brings to
      // any of the member's coasts, shared over them by what it brings to each, so the nearer coasts draw more – Germany
      // kept the Fifteenth Army at the Pas-de-Calais, the shortest crossing, in June 1944 and some 370,000 men in Norway;
      // Britain kept its home army in 1940; America's West Coast held little against Japan's small lift.
      const sea = seaThreat(tag, p);
      enemy += sea;
      const ring = ringOf(p, foes);
      // Beyond the line of contact the enemy's plan is not seen, only its army: France read the Germans at Liège in May
      // 1940, not Army Group A massed behind them.
      const far = !ring.includes(p);
      for (const n of ring)
        for (const e of foes) {
          if (!posts.get(e)?.has(n)) continue;
          if (homePost.has(`${e}|${n}`)) enemy += density(e) * baseWeight(e, n) * (far ? 1 : pathK(e, n)) * (level > 0 ? holdK(e, n, level - 1) : 1);
          else {
            // An enemy's post over the sea – a beachhead, an expedition – by what it brings there, its ships' lift.
            const w = (warsAtPost.get(`${e}|${n}`) ?? []).find((x) => x.attackers.includes(tag) || x.defenders.includes(tag));
            if (w) enemy += bringsRest(w, e, w.attackers.includes(e) ? w.attackers : w.defenders, w.attackers.includes(e) ? w.defenders : w.attackers, n);
          }
        }
      // Over the era's defence, less the enemy's edge in manoeuvre (SHOCK): a dug or fortified line is as strong as the men
      // in it (`fortFill`), so it does not let a post hold with fewer – France kept some forty divisions behind the Maginot
      // Line in May 1940 – and a line held only to the defence's edge breaks before an enemy who outmanoeuvres it.
      // Met: the enemy contests the sector or a province of its side's beside it by the turn's start – its own attacks
      // draw no reserves, the enemy's do.
      const met = [p, ...(index.neighbors[p] ?? [])].some((n) => {
        const r = state.regions[n];
        return !!r?.contested && foes.has(r.contested) && friends.has(r.controller ?? "");
      });
      // Engaged: its side attacks from it – contests the enemy's ground at or beside it – so it keeps its mass; a sector
      // the enemy attacks gives what it holds past its enemy's measure, as Joffre took armies from Lorraine to the Marne.
      const engaged = [p, ...(index.neighbors[p] ?? [])].some((n) => {
        const r = state.regions[n];
        return !!r?.contested && friends.has(r.contested) && foes.has(r.controller ?? "");
      });
      // Struck within the turn: met for the part of it left once the reserves have come (`struck`).
      const blow = met ? 1 : Math.max(0, ...[p, ...(index.neighbors[p] ?? [])].map((n) => struck.get(`${tag}|${n}`) ?? 0));
      rows.push({ id: p, m, hold: (enemy * 2 ** (shock - defence)) / unit, sea: (sea * 2 ** (shock - defence)) / unit, met: blow, engaged });
    }
    // Reserves follow the blow, not the sight of preparations (PM, 13 December 2026): Falkenhayn saw the Somme build up and
    // kept his reserves for Verdun, then fed the Somme by rail once it was struck in July 1916. A sector the enemy has met
    // by the turn's start draws what holds its enemy there and its share of the surplus; one not met keeps its place on the
    // plan's path or its base spread, but for a coast what an enemy commanding the sea could land (`seaThreat`), which is
    // held before any landing – the Fifteenth Army at the Pas-de-Calais. Within the turn a blow is met by the reserves that
    // come for the part of the turn left once they have arrived (`reactionShares`, `struck`): on a month's turn most of it.
    const want = (x: (typeof rows)[number]) => x.met * x.hold + (1 - x.met) * Math.min(x.hold, Math.max(x.m, x.sea));
    const onPath = (x: (typeof rows)[number]) => mainPosts().has(`${tag}|${x.id}`);
    // What each post can give: one off the plan's path its side does not attack from, what it holds past its enemy's measure.
    const gives = rows.map((x) => (x.engaged || onPath(x) ? 0 : Math.max(0, x.m - x.hold)));
    const give = gives.reduce((a, v) => a + v, 0);
    const needs = rows.map((x) => Math.max(0, want(x) - x.m));
    const need = needs.reduce((a, v) => a + v, 0);
    if (give <= 0) return 1;
    // First what holds each sector met and each threatened coast, then the rest to the sectors met, by their enemy.
    const filled = Math.min(need, give);
    const rest = give - filled;
    const pull = rows.reduce((a, x) => a + x.hold * x.met, 0);
    const moved = filled + (pull > 0 ? rest : 0);
    rows.forEach((x, i) => {
      const got = (need > 0 ? (needs[i] * filled) / need : 0) + (pull > 0 ? (rest * x.hold * x.met) / pull : 0);
      ks.set(x.id, (x.m + got - (gives[i] * moved) / give) / x.m);
    });
    return ks.get(id) ?? 1;
  };
  const year = yearOf(state.date);
  const defence = defenceOf(year);
  const motor = motorisation(year);
  const begun = begunOn(state);
  /** The siege guns a side brings against a fortress, cm (engine/scenarios/forts.ts siegeOf). */
  const sieges = new Map<string, number>();
  const siegeBy = (side: readonly string[]) => {
    const key = side.join(",");
    let v = sieges.get(key);
    if (v === undefined) sieges.set(key, (v = siegeOf(state.countries, side, begun)));
    return v;
  };
  /** The fortified line at a province, built by the member that holds it and not lost since (engine/scenarios/forts.ts), 0–1, as far as when the game began, against the attackers' siege guns. */
  const fortHere = (id: string, attackers: readonly string[]) => fortOf(state.regions[id], id, begun, siegeBy(attackers), ringAt(state.regions[id], attackers, index.regions?.[id]));
  /**
   * A ring fortress guarding its builder's part of a province whose majority it has lost (outcome.ts settleMajority): its
   * worth against a holder clearing that part, once the holder stands at the ring (engine/scenarios/forts.ts FortLine.ring).
   */
  const ringGuard = (builders: readonly string[], id: string, clearers: readonly string[]) => {
    const r = state.regions[id];
    if (!r?.contested || !builders.includes(r.contested)) return 0;
    return fortOf({ controller: r.contested, breached: r.breached }, id, begun, siegeBy(clearers), { held: 100 - (r.held ?? DEFAULT_HELD), area: index.regions?.[id]?.area });
  };
  /** The same, where `side` holds the province; none where it does not. */
  const fortFor = (side: readonly string[], id: string, attackers: readonly string[]) => (side.includes(state.regions[id]?.controller ?? "") ? fortHere(id, attackers) : 0);
  const field = fieldShare(year);
  const power = new Map<string, number>();
  /** A country's strength at the fronts: its soldiers in the field armies (engine/doctrine.ts fieldShare) and all its heavy weapons. */
  const powerOf = (tag: string) => {
    let p = power.get(tag);
    if (p === undefined) {
      const parts = combatParts(state, tag);
      power.set(tag, (p = (parts.men * field + parts.heavy) * means.force(tag)));
    }
    return p;
  };
  /** A garrison's strength: its soldiers' share of its power's, with the weapons a source counts it holding (GarrisonSeed.arms). */
  const held = new Map<(typeof stationed)[number], number>();
  const powerAt = (s: (typeof stationed)[number]) => {
    let p = held.get(s);
    if (p === undefined) {
      const parts = s.g.arms ? heldParts(state, s.g.by, s.share, s.g.arms) : null;
      held.set(s, (p = parts ? (parts.men * field + parts.heavy) * means.force(s.g.by) : powerOf(s.g.by) * s.share));
    }
    return p;
  };
  /** What a garrison fights with: its strength at the combat efficiency its command rated it at (GarrisonSeed.ready). */
  const fightAt = (s: (typeof stationed)[number]) => powerAt(s) * Math.min(1, Math.max(0, s.g.ready ?? 1));
  /** A country's strength outside its garrisons: what its posts, its far share and its landings are made of. */
  const restOf = (tag: string) => Math.max(0, powerOf(tag) - stationed.reduce((sum, s) => sum + (s.g.by === tag ? powerAt(s) : 0), 0));
  /** What a country's garrisons bring to a province of a war's front: each its strength, spread evenly over its posts. Full reach: it was there. */
  const stationedAt = (war: Pick<War, "id">, tag: string, id: string) => {
    const key = `${war.id}|${id}`;
    return stationed.reduce((sum, s) => sum + (s.g.by === tag && s.at.has(key) ? (fightAt(s) / s.at.size) * (s.men.get(key) ?? 1) : 0), 0);
  };
  /** The part of a country's strength its garrisons put into one war: each its posts there of all its posts, as far as its soldiers came. */
  const stationedIn = (war: Pick<War, "id">, tag: string) =>
    stationed.reduce((sum, s) => {
      if (s.g.by !== tag || !s.at.size) return sum;
      const posts = [...s.at].filter((k) => k.startsWith(`${war.id}|`));
      return sum + (fightAt(s) / s.at.size) * posts.reduce((n, k) => n + (s.men.get(k) ?? 1), 0);
    }, 0);
  /**
   * What a country's bases abroad put over a province of a war's front in aircraft, as a share of its power: those that fly
   * to it from where they stand, or from their side's airfields nearer it as they come there (`stationed` air), within
   * their reach of it. Their soldiers bring none (`basedAt`): the
   * aircraft stay on their airfields, as the F-80s stayed on Kyushu's in July 1950. At no province (`id` undefined), over
   * the whole war.
   */
  const stationedAir = (war: Pick<War, "id">, tag: string, kind: "tactical" | "bomber", id?: string) =>
    stationed.reduce((sum, s) => {
      if (s.g.by !== tag || !s.at.size) return sum;
      let flown = 0;
      for (const [key, k] of s.air[kind]) if (key.startsWith(`${war.id}|`) && (id === undefined || key === `${war.id}|${id}`)) flown += k;
      return sum + (s.share / s.at.size) * flown;
    }, 0);
  /** The part of a country's strength its bases' soldiers put at a province of a war (`id`), or into the whole war. */
  const basedAt = (war: Pick<War, "id">, tag: string, id?: string) =>
    stationed.reduce((sum, s) => {
      if (s.g.by !== tag || !s.at.size) return sum;
      let n = 0;
      for (const [key, k] of s.men) if (key.startsWith(`${war.id}|`) && (id === undefined || key === `${war.id}|${id}`)) n += k;
      return sum + (fightAt(s) / s.at.size) * n;
    }, 0);
  /**
   * How a garrison's tanks weigh in a breakthrough for its strength, against its power's for its own (`armourUnits`): its
   * own where a source counts them (GarrisonSeed.arms) – Eighth Army's M24 light tanks in 1950 – else its share, 1.
   */
  const armoured = new Map<(typeof stationed)[number], number>();
  const armourOfBase = (s: (typeof stationed)[number]) => {
    let r = armoured.get(s);
    if (r === undefined) {
      r = 1;
      const arms = s.g.arms;
      const stock = state.countries[s.g.by]?.arsenal?.stock?.tanks;
      const year = yearOf(state.date);
      const all = stock?.n ? armourUnits(stock, year) : 0;
      if (arms && stock?.n && all > 0) {
        const types = Object.fromEntries(KIND_TYPES.tanks.flatMap((t) => (arms[t] ? [[t, arms[t]!]] : [])));
        const typed = Object.values(types).reduce((a, b) => a + b, 0);
        const units = typed > 0 ? armourUnits({ ...stock, n: typed, types }, year) : arms.tanks !== undefined ? (arms.tanks * all) / stock.n : null;
        const p = powerOf(s.g.by);
        const q = powerAt(s);
        if (units !== null && p > 0 && q > 0) r = units / q / (all / p);
      }
      armoured.set(s, r);
    }
    return r;
  };
  /** A country's bases' soldiers at a province of a war (`basedAt`), each weighed by its tanks (`armourOfBase`). */
  const basedArmour = (war: Pick<War, "id">, tag: string, id: string) =>
    stationed.reduce((sum, s) => {
      if (s.g.by !== tag || !s.at.size) return sum;
      const k = s.men.get(`${war.id}|${id}`) ?? 0;
      return sum + (fightAt(s) / s.at.size) * k * armourOfBase(s);
    }, 0);
  /**
   * A country's strength at one of its front provinces before its reach there: what it does not send to the theatres it is
   * absent from, over its posts weighed by what reaches each. A post takes that share by its weight and loses to distance
   * and the sea what it lost before (`brings`: × weight × reach), so a front whose posts all lie as far is fought exactly
   * as with an even spread.
   */
  /**
   * What of a post's budget over the sea leaves home: its trained, armed soldiers (`fielded`) as far as the ships carry
   * them there – its reach (`weights`) and its lift (`landed`). Those they cannot carry stay at home and fight there:
   * Germany's army of 1914 stayed in Europe, and German East Africa fought with the Schutztruppe's fourteen field companies,
   * 2,472 askari, it had before the war (en.wikipedia.org/wiki/Schutztruppe, /German_East_Africa).
   */
  const carried = (tag: string, id: string, budget: number) => {
    const key = `${tag}|${id}`;
    const s = seaSides.get(key);
    const f = fielded(tag);
    const sent = budget * (weights.get(key) ?? 0) * f.share;
    if (!s) return sent;
    const cap = means.lift(tag, id, s.side, s.enemy);
    return cap < Infinity && f.per > 0 ? Math.min(sent, cap / f.per) : sent;
  };
  const densities = new Map<string, number>();
  const density = (tag: string) => {
    let d = densities.get(tag);
    if (d !== undefined) return d;
    const pie = pieOf(tag);
    if (pie.total > 0 && pie.sea.size) {
      // Over the sea a post takes what the enemy there asks (`seaBudget`), as far as its ships carry it there (`carried`);
      // the posts at home share what is left.
      let spent = 0;
      let home = 0;
      for (const id of posts.get(tag) ?? []) {
        const b = seaBudget(tag, id);
        if (b !== undefined) spent += carried(tag, id, b);
        else home += baseWeight(tag, id);
      }
      d = home > 0 ? Math.max(0, restOf(tag) * (1 - farShare(tag)) - spent) / home : 0;
    } else d = (restOf(tag) * (posts.has(tag) ? 1 - farShare(tag) : 1)) / (postsWeight(tag) || 1);
    densities.set(tag, d);
    return d;
  };
  /**
   * The share of a member's army it sends to the theatres it is absent from: a quarter (FAR) of what their front provinces
   * its side holds would take were they posts of its own, so with no front of its own it sends a quarter and with a long
   * one little – Germany sent no army to Serbia in 1914 while its own fronts stood. A member with no front at home (no
   * post its heartland marches to) sends the soldiers it called up (Economy.called) as it would posts of its own, all of
   * them: Britain's New Armies went to France, America's draft of 1917–18 too (engine/mobilisation.ts alliesGap).
   */
  const farShare = (tag: string) => {
    const all = absentHolding(tag).all;
    if (all <= 0) return 0;
    const e = state.countries[tag]?.economy;
    const called = !homeFront.has(tag) && e?.troops ? Math.min(1, (e.called ?? 0) / e.troops) : 0;
    const pie = pieOf(tag);
    // Of all the enemy it faces, the part where it is absent; by the provinces alone where it meets none anywhere.
    return ((FAR + (1 - FAR) * called) * (pie.total > 0 ? pie.far / pie.total : all / (all + postsWeight(tag))));
  };
  /**
   * A first reading of a member's strength at one of its posts that the split does not feed back into: its army spread by
   * weight over its posts and the provinces it would send soldiers to afar (`absentHolding`), as if all went where it can
   * reach – Britain's of 1914 read thin in Africa, not as its whole army there.
   */
  const firstAt = (tag: string, id: string) => {
    const w = postsWeight(tag) + absentHolding(tag).all;
    const raw = w > 0 ? (restOf(tag) * postWeight(tag, id)) / w : 0;
    // Over the sea no more than its lift lands there (`landed`): the German Seventh Army met at Normandy what the Allies'
    // ships carried ashore, not the United States' whole army of 1944.
    const key = `${tag}|${id}`;
    const s = homePost.has(key) ? undefined : seaSides.get(key);
    return s ? landed(tag, s.side, s.enemy, id, raw) : raw;
  };
  /** Each country's friends (itself, its sides) and enemies over every war, as a member or a co-belligerent. */
  const camps = new Map<string, { friends: Set<string>; enemies: Set<string> }>();
  const campOf = (tag: string) => {
    let c = camps.get(tag);
    if (c) return c;
    c = { friends: new Set([tag]), enemies: new Set() };
    for (const w of fought(state))
      for (const [mine, theirs] of [
        [w.attackers, w.defenders],
        [w.defenders, w.attackers],
      ])
        if (mine.includes(tag) || associatesOf(w, mine, theirs).includes(tag)) {
          for (const t of mine) c.friends.add(t);
          for (const t of theirs) c.enemies.add(t);
        }
    camps.set(tag, c);
    return c;
  };
  /**
   * The enemy beside a province by one reading of each enemy province (`read`): `threatAt` by the first reading, `plannedAt`
   * by the enemy's plan.
   */
  const besideBy = (read: (tag: string, id: string) => number, cache: Map<string, number>, tag: string, id: string) => {
    const key = `${tag}|${id}`;
    let q = cache.get(key);
    if (q !== undefined) return q;
    const { friends, enemies } = campOf(tag);
    const here = state.regions[id];
    // In the province itself: an enemy contesting its side's ground, or the enemy holding ground its side contests – the
    // garrison a beachhead fights (Inchon, September 1950).
    q = here.contested && enemies.has(here.contested) ? read(here.contested, id) : here.contested && friends.has(here.contested) && enemies.has(here.controller) ? read(here.controller, id) : 0;
    for (const n of index.neighbors[id] ?? []) {
      const r = state.regions[n];
      if (!r || !enemies.has(r.controller)) continue;
      // Shared among the friends' provinces beside it; not among a country's own where it is a friend in one war and an enemy
      // in another – the Soviet Union beside Germany in June 1941, still on its side against Britain in the 1939 game.
      const facing = (index.neighbors[n] ?? []).reduce((k, m) => k + (state.regions[m] && friends.has(state.regions[m].controller) && !enemies.has(state.regions[m].controller) ? 1 : 0), 0);
      q += read(r.controller, n) / Math.max(1, facing);
    }
    cache.set(key, q);
    return q;
  };
  /**
   * The enemy beside a province where a member fights or would send soldiers, in strength: each enemy province next to it
   * by its first reading (`firstAt`), split over the provinces of the member's friends next to that one, so none counts
   * twice. Unrest is in it two ways and no third: rebels at war are an enemy at the front; partisans in land it holds already
   * tie down their share of its army before any is split (engine/warMeans.ts resistanceOf, readiness's `tied`).
   */
  const threats = new Map<string, number>();
  const threatAt = (tag: string, id: string) => besideBy(firstAt, threats, tag, id);
  /**
   * A member's army shared by the enemy it faces (PM's rule of 1 December 2026: a post's need from the threat beside it,
   * the far share by the enemy's strength in each theatre, each province once): at its posts, each by the enemy beside it
   * and what of its army can reach it (`weights`); afar, each province its side holds where it is absent by the enemy there
   * and its reach. Its posts over the sea take that share (`seaBudget`); afar it sends no more than its far share
   * (`farShare`); its posts at home take the rest, and a member with none keeps it at home, out of the fight, but for what
   * beating the enemy at its posts over the sea asks (`seaBudget`) – Britain's volunteer army of 1914 beyond the BEF, not
   * in East Africa against some 15,000 Germans.
   */
  /**
   * The enemy a member faces over some provinces it fights in or would send soldiers to – a post, a theatre – each province
   * once, by the enemy beside each (`threatAt`). The one share by the enemy's strength its army is split by: its posts and
   * its far share (`pieOf`), its formations between the theatres of a war (engine/formations.ts partition). What reaches
   * them of what it sends is the distance's and the sea's (`brings`), not the share's: the United States sent X Corps to
   * Inchon in September 1950 by the enemy there, and the lift took what it could.
   */
  const enemyIn = (tag: string, ids: Iterable<string>) => {
    let q = 0;
    for (const id of new Set(ids)) q += threatAt(tag, id);
    return q;
  };
  /**
   * Whether a war a member's post stands in is fought across it: one with no goal is, and one with a goal where the enemy
   * aims at the post or the member's side at the enemy's land beside it (War.goal, engine/warGoal.ts goalAt). Where none
   * is, the enemy beside it asks nothing of what the member sends over the sea: Britain held Hong Kong in 1950–51 with
   * the 40th Division, sent there in 1949 (en.wikipedia.org/wiki/British_Forces_Overseas_Hong_Kong), while the Korean War
   * was fought for Korea alone and China's army beside the colony never crossed its border; Britain had 14,198 men in
   * Korea at the most, on 27 July 1953 (unc.mil, "United Kingdom"; usfk.mil, UNC peak strengths).
   */
  const foughtAcross = (tag: string, id: string) =>
    (warsAtPost.get(`${tag}|${id}`) ?? []).some((w) => {
      if (!w.goal) return true;
      const side = w.attackers.includes(tag) ? w.attackers : w.defenders;
      const enemy = side === w.attackers ? w.defenders : w.attackers;
      if (goalAt(w, enemy, id, index.regions?.[id]) > 0) return true;
      return (index.neighbors[id] ?? []).some((n) => {
        const r = state.regions[n];
        return !!r && (enemy.includes(r.controller) || (r.contested !== undefined && enemy.includes(r.contested))) && goalAt(w, side, n, index.regions?.[n]) > 0;
      });
    });
  type Pie = { total: number; far: number; farAt: Map<string, number>; farByWar: Map<string, number>; reachByWar: Map<string, number>; sea: Map<string, number> };
  const pies = new Map<string, Pie>();
  const pieOf = (tag: string): Pie => {
    let pie = pies.get(tag);
    if (pie) return pie;
    pie = { total: 0, far: 0, farAt: new Map(), farByWar: new Map(), reachByWar: new Map(), sea: new Map() };
    for (const id of posts.get(tag) ?? []) {
      const key = `${tag}|${id}`;
      const sea = seaPost.has(key) && !homePost.has(key);
      // Over the sea a member commits to a post what the enemy beside it asks only where a war it stands in is fought
      // across it (`foughtAcross`).
      const q = sea && !foughtAcross(tag, id) ? 0 : enemyIn(tag, [id]);
      pie.total += q;
      if (sea) pie.sea.set(id, q);
    }
    // Afar, by theatre: each run of provinces it is absent from that touch (`index.neighbors`) takes the enemy beside them
    // (`threatAt`), each province once, by what of its army can reach them (their mean reach) and spread over them by reach
    // – the BEF went to the Allies' line, not to each province by the foe in front of it, and Britain sent none to Poland
    // in 1939 (PM's rule of 1 December 2026).
    const absent = absentHolding(tag);
    const seen = new Set<string>();
    for (const start of absent.at.keys()) {
      if (seen.has(start)) continue;
      const theatre: string[] = [];
      const stack = [start];
      seen.add(start);
      while (stack.length) {
        const id = stack.pop()!;
        theatre.push(id);
        for (const n of index.neighbors[id] ?? [])
          if (absent.at.has(n) && !seen.has(n)) {
            seen.add(n);
            stack.push(n);
          }
      }
      const enemy = enemyIn(tag, theatre);
      const reach = theatre.reduce((sum, id) => sum + absent.at.get(id)!, 0);
      if (enemy <= 0 || reach <= 0) continue;
      for (const id of theatre) {
        const q = (enemy * absent.at.get(id)!) / theatre.length;
        pie.farAt.set(id, q);
        pie.far += q;
        const wars = absent.wars.get(id) ?? [];
        for (const w of wars) {
          pie.farByWar.set(w, (pie.farByWar.get(w) ?? 0) + q / wars.length);
          // And of that part, what its reach there can bring (`absentHolding`: the share it can send, arrived or not).
          pie.reachByWar.set(w, (pie.reachByWar.get(w) ?? 0) + (q * absent.at.get(id)!) / wars.length);
        }
      }
    }
    pie.total += pie.far;
    pies.set(tag, pie);
    return pie;
  };
  /**
   * What a member sends to a post of its over the sea (`pieOf`); none where it splits by weight alone, with no enemy beside
   * any front. A member with no post at home sends there, of what it would keep at home, up to what beating the enemy there
   * asks (`needAt`: the era's defence and the line's digging, in doublings), and the rest of it after – the United States put
   * ashore in Normandy what its ships could carry, not a tenth of its army because the Wehrmacht stood stronger in the East.
   */
  const seaBudgets = new Map<string, Map<string, number>>();
  const seaBudget = (tag: string, id: string): number | undefined => {
    const pie = pieOf(tag);
    if (!pie.sea.has(id) || pie.total <= 0) return undefined;
    let budgets = seaBudgets.get(tag);
    if (!budgets) {
      budgets = new Map();
      const share = (q: number) => (restOf(tag) * q) / pie.total;
      // It plans against what the enemy keeps on that coast against its landings (`seaThreat`), as Overlord was planned
      // against the divisions in Normandy, not against a beach left bare because the enemy's army stood elsewhere.
      const kept = (at: string) => {
        let men = 0;
        for (const w of warsAtPost.get(`${tag}|${at}`) ?? []) {
          const theirs = w.attackers.includes(tag) ? w.defenders : w.attackers;
          for (const e of theirs) if (posts.get(e)?.has(at) && homePost.has(`${e}|${at}`)) men += seaThreat(e, at, tag);
        }
        return men;
      };
      const ask = (at: string, q: number) => Math.max(0, Math.max(q, kept(at)) * 2 ** needAt(at, [tag]) - share(q));
      let spent = 0;
      let home = false;
      for (const at of posts.get(tag) ?? []) {
        const q = pie.sea.get(at);
        if (q === undefined) home = true;
        else spent += share(q);
      }
      const spare = home ? 0 : Math.max(0, restOf(tag) * (1 - farShare(tag)) - spent);
      let want = 0;
      for (const [at, q] of pie.sea) want += ask(at, q);
      // What beating the enemy asks comes first; with no front at home it keeps nothing back, and the rest follows the
      // enemy over its posts there – the BEF was Britain's army in France, not the part of it a sector's enemy asked for.
      const over = Math.max(0, spare - want);
      let all = 0;
      for (const q of pie.sea.values()) all += q;
      for (const [at, q] of pie.sea) budgets.set(at, share(q) + (want > 0 ? ask(at, q) * Math.min(1, spare / want) : 0) + (all > 0 ? (over * q) / all : 0));
      // A post takes no more than its frontage holds (engine/warMeans.ts FRONTAGE); the rest goes to its other posts there,
      // as Haig's divisions filled the line from Ypres to the Somme, not a sector at Ypres three deep.
      const f = fielded(tag);
      const room = (at: string) => {
        const cap = means.frontage(at);
        return f.per > 0 && f.share > 0 && cap < Infinity ? cap / (f.per * field * f.share) : Infinity;
      };
      for (let i = 0; i < pie.sea.size; i++) {
        let excess = 0;
        let free = 0;
        for (const [at, b] of budgets) {
          const r = room(at);
          if (b > r) {
            excess += b - r;
            budgets.set(at, r);
          } else if (b < r) free += b;
        }
        if (excess <= 1e-9 || free <= 0) break;
        for (const [at, b] of [...budgets]) if (b < room(at)) budgets.set(at, b + (excess * b) / free);
      }
      // A plan with an axis weighs it as a front at home does (`pathK`), the army come by sea as by land: each post keeps
      // what holds the enemy off the path, the rest goes to the posts on it, by the enemy there (PM, 13 December 2026).
      const plan = effortPlan(tag);
      if (plan?.against?.length && (plan.through?.tags?.length || plan.through?.regions?.length) && pathGoal(tag)) {
        const rows = [...budgets].filter(([at]) => onAxis(tag, at)).map(([at, b]) => ({ at, b, ...facing(tag, at) }));
        const all = rows.reduce((a, x) => a + x.b, 0);
        const held = rows.reduce((a, x) => a + x.off * x.need, 0);
        const facedAll = rows.reduce((a, x) => a + x.faced, 0);
        if (facedAll > 0 && held < all) for (const x of rows) budgets.set(x.at, x.off * x.need + ((all - held) * x.faced) / facedAll);
      }
      seaBudgets.set(tag, budgets);
    }
    return budgets.get(id);
  };
  /**
   * Whether an enemy holds a province of a member's heartland (engine/warMeans.ts core): a state invaded at home throws in
   * all it has. A border province it only contests is a raid, not an invasion: the Finns' sorties over the border in the
   * winter of 1939 did not draw in the Red Army's Far East.
   */
  const invaded = new Map<string, boolean>();
  const invadedAtHome = (tag: string) => {
    let v = invaded.get(tag);
    if (v !== undefined) return v;
    v = false;
    for (const w of fought(state)) {
      const side = w.attackers.includes(tag) ? w.attackers : w.defenders.includes(tag) ? w.defenders : null;
      if (!side) continue;
      const enemy = side === w.attackers ? w.defenders : w.attackers;
      v = (fronts.get(w.id) ?? []).some((id) => {
        const r = state.regions[id];
        return r.owner === tag && enemy.includes(r.controller) && means.core(tag, id, side, enemy) >= 1;
      });
      if (v) break;
    }
    invaded.set(tag, v);
    return v;
  };
  /** How much what a war asks has grown since it began, unwon (COMMIT_DOUBLING). */
  const grows = (war: Pick<War, "since"> | undefined) => (war ? 2 ** (Math.max(0, daysBetween(war.since, state.date)) / (365.25 / 12) / COMMIT_DOUBLING) : 1);
  const frontSets = new Map<string, Set<string>>();
  const onFront = (warId: string, id: string) => {
    let s = frontSets.get(warId);
    if (!s) frontSets.set(warId, (s = new Set(fronts.get(warId) ?? [])));
    return s.has(id);
  };
  /**
   * The enemy beside a province by what it would put there (`budgetAt`), not by its first reading (`firstAt`), which spreads
   * its army over every theatre it could reach: a probe of the 1939 game read the Soviet Union on the Bug on 1 July 1941 at
   * 546 by the first reading, thin over the British Empire it was at war with, while it brought 12,574 there. For an enemy
   * with no theatre afar the two are one – Finland in 1939.
   */
  const planned = new Map<string, number>();
  const plannedAt = (tag: string, id: string) => besideBy((t, n) => budgetAt(t, n), planned, tag, id);
  /** The same in soldiers, thousands: each enemy's strength there times the soldiers behind each unit of it (`troopsPer`). */
  const plannedMen = new Map<string, number>();
  const plannedMenAt = (tag: string, id: string) => besideBy((t, n) => budgetAt(t, n) * troopsPer(t), plannedMen, tag, id);
  /**
   * The share of what an attacker would send to one of its wars at home that it sends (COMMIT_RATIO): what the enemy it
   * faces on that war's posts its heartland marches to asks, growing while the war goes on (`grows`), at most its whole share.
   * Over the sea a post takes what the enemy there asks already (`seaBudget`), and afar a member sends its far share
   * (`farShare`); a defender fights with what it has where it is struck. All of it where it is the player (its orders decide), where an enemy holds a province of its heartland
   * (`invadedAtHome`), where its staff plan names the enemy (engine/scenarios/efforts.ts: the plan sizes that effort, not the
   * enemy's strength – Germany's armies through Belgium in August 1914, with Belgium's own war apart from France's), or
   * where the enemy comes near its equal: Germany against the Soviet Union in 1941, Iran and Iraq.
   * The rest stays at home, out of the fight, for the threats it has not met – the Red Army's in the Far East during the
   * Winter War – and each of its other wars takes what its own enemy asks. The enemy is read by what it would put there
   * (`plannedAt`).
   */
  const commits = new Map<string, number>();
  const commitAt = (tag: string, warId: string) => {
    const key = `${tag}|${warId}`;
    let k = commits.get(key);
    if (k !== undefined) return k;
    k = 1;
    const war = warsById.get(warId);
    if (war && war.attackers.includes(tag) && tag !== state.player && restOf(tag) > 0 && !invadedAtHome(tag) && !war.defenders.some((d) => effortAgainst(tag)?.includes(d))) {
      const wars = fought(state).filter((w) => w.attackers.includes(tag) || w.defenders.includes(tag));
      // The enemy it meets on this war's posts at home and what it would send there, each post shared with the other wars
      // it fronts.
      let enemy = 0;
      let enemyMen = 0;
      let budget = 0;
      for (const id of posts.get(tag) ?? []) {
        if (!onFront(warId, id) || !homePost.has(`${tag}|${id}`)) continue;
        const n = wars.filter((w) => onFront(w.id, id)).length || 1;
        enemy += plannedAt(tag, id) / n;
        enemyMen += plannedMenAt(tag, id) / n;
        budget += (density(tag) * postWeight(tag, id)) / n;
      }
      // And what its enemies would send to the war from afar (`farShare`, `pieOf`), arrived or not: the United States in
      // Korea in July 1950, before it held a post there. Of that share, what its reach can bring there (`reachByWar`, the
      // reading the split uses): an attacker sizes its effort to what the enemy can bring to the war, not to a share of the
      // enemy's army its ships or roads cannot carry there.
      for (const e of war.defenders) {
        const pie = pieOf(e);
        if (pie.far <= 0) continue;
        const far = (restOf(e) * farShare(e) * (pie.reachByWar.get(warId) ?? 0)) / pie.far;
        enemy += far;
        enemyMen += far * troopsPer(e);
      }
      // Its soldiers no fewer than COMMIT_MEN of the enemy's: a strength rich in tanks and guns sends few men.
      const per = troopsPer(tag);
      const want = Math.max(COMMIT_RATIO * enemy, per > 0 ? (COMMIT_MEN * enemyMen) / per : 0);
      if (budget > 0 && enemy > 0) k = Math.min(1, (grows(war) * want) / budget);
    }
    commits.set(key, k);
    return k;
  };
  /**
   * What a member brings to a province from its posts over the sea: the post's own, or where it attacks from such posts
   * alone, the strongest of them beside it; none to read where a post at home stands beside it (`density`).
   */
  const seaAt = (tag: string, id: string): number | undefined => {
    const mine = posts.get(tag);
    if (mine?.has(id)) return seaBudget(tag, id);
    let best: number | undefined;
    for (const n of index.neighbors[id] ?? []) {
      if (!mine?.has(n)) continue;
      const b = seaBudget(tag, n);
      if (b === undefined) return undefined;
      best = Math.max(best ?? 0, b);
    }
    return best;
  };
  /** A member's budget at one of its posts: over the sea its own (`seaBudget`), at home its share of what is left. */
  const budgetAt = (tag: string, id: string) => seaBudget(tag, id) ?? density(tag) * postWeight(tag, id);
  /**
   * Whether a country fights at a province: it holds it, fights in it, or holds or fights in land next to it – X Corps went
   * on from Inchon's beachhead to Seoul in September 1950.
   */
  const present = (tag: string, id: string) => {
    const r = state.regions[id];
    if (posts.get(tag)?.has(id)) return true;
    return r.controller === tag || r.contested === tag || (index.neighbors[id] ?? []).some((n) => state.regions[n]?.controller === tag || state.regions[n]?.contested === tag);
  };
  /**
   * The part of a country's army that meets a landing at a province when it has no front to stand on: an army with no
   * front stands across its land, and what is at the province and next to it meets the landing in its first days – Norway's
   * six divisions, spread from Oslo to Finnmark, met Weserübung's landings one by one on 9 April 1940
   * (en.wikipedia.org/wiki/Norwegian_campaign). With a front, its posts split it as ever.
   */
  const heldCounts = new Map<string, number>();
  const spreadAt = (tag: string, id: string) => {
    let all = heldCounts.get(tag);
    if (all === undefined) {
      all = 0;
      for (const r of Object.values(state.regions)) if (r.controller === tag) all += 1;
      heldCounts.set(tag, all);
    }
    const near = [id, ...(index.neighbors[id] ?? [])].filter((n) => state.regions[n]?.controller === tag).length;
    return all > 0 ? Math.min(1, Math.max(1, near) / all) : 1;
  };
  /** How deep each province a side holds lies from the nearest province of its own it holds, by side: in provinces of PACE_KM2, along the fewest hops. */
  const depths = new Map<string, Map<string, number>>();
  const depthOf = (side: string[]) => {
    const key = [...side].sort().join("+");
    let d = depths.get(key);
    if (d) return d;
    d = new Map<string, number>();
    const mine = new Set(side);
    let edge: string[] = [];
    for (const id in state.regions) {
      const r = state.regions[id];
      if (mine.has(r.owner) && mine.has(r.controller)) {
        d.set(id, 0);
        edge.push(id);
      }
    }
    while (edge.length) {
      const next: string[] = [];
      for (const id of edge) {
        for (const n of index.neighbors[id] ?? []) {
          if (d.has(n) || !state.regions[n] || !mine.has(state.regions[n].controller)) continue;
          d.set(n, d.get(id)! + depthIn(index.regions?.[n]));
          next.push(n);
        }
      }
      edge = next;
    }
    depths.set(key, d);
    return d;
  };
  /** In a pocket a member fights as its stores allow, down to what the air brings once they are gone (engine/pockets.ts pocketStrength). */
  const starved = new Map<string, number>();
  for (const w of state.wars)
    for (const p of w.pockets ?? []) {
      const k = pocketStrength(p);
      if (k < 1) for (const tag of w[p.side]) for (const id of p.at) starved.set(`${tag}|${id}`, Math.min(starved.get(`${tag}|${id}`) ?? 1, k));
    }
  const fedAt = (side: string[], id: string) => side.reduce((k, t) => Math.min(k, starved.get(`${t}|${id}`) ?? 1), 1);
  /**
   * How well a side is supplied at a province: full near its own land, less the deeper it stands in the enemy's, and in a
   * starving pocket what the air brings – also where it strikes out of the pocket: an army attacks from the ground it holds,
   * as well supplied as the best of it next to the province (Italian East Africa's raids into Kenya and the Sudan in 1940
   * stopped as its fuel ran out; oldid 1388893653).
   */
  const supply = (side: string[], id: string) => {
    const d = depthOf(side);
    const r = state.regions[id];
    const own = side.includes(r.controller);
    let depth = own ? d.get(id) : undefined;
    if (depth === undefined) for (const n of index.neighbors[id] ?? []) if (d.has(n)) depth = Math.min(depth ?? Infinity, d.get(n)! + depthIn(index.regions?.[id]));
    let fed = 1;
    if (starved.size) {
      if (own) fed = fedAt(side, id);
      else {
        // From the side's ground around it, the best fed; none around (a landing): what reaches it otherwise.
        const from = (index.neighbors[id] ?? []).filter((n) => side.includes(state.regions[n]?.controller ?? ""));
        if (from.length) fed = Math.max(...from.map((n) => fedAt(side, n)));
      }
    }
    return SUPPLY ** Math.max(0, (depth ?? 2) - 2) * fed;
  };
  /**
   * A war's theatres: the parts of its front joined by land or a narrow
   * strait. A member fighting in one theatre is far from another – the
   * Soviet army on Malta does not stand in Vietnam – and the game master
   * leading one leaves the others to the engine.
   */
  const theatres = new Map<string, Map<string, number>>();
  const theatreMap = (war: Pick<War, "id">) => {
    let label = theatres.get(war.id);
    if (label) return label;
    label = new Map<string, number>();
    const front = new Set(fronts.get(war.id) ?? []);
    let n = 0;
    for (const id of front) {
      if (label.has(id)) continue;
      n += 1;
      label.set(id, n);
      const queue = [id];
      while (queue.length) {
        const x = queue.pop()!;
        for (const y of [...(index.neighbors[x] ?? []), ...means.across(x)]) {
          if (!front.has(y) || label.has(y)) continue;
          label.set(y, n);
          queue.push(y);
        }
      }
    }
    theatres.set(war.id, label);
    return label;
  };
  const theatreOf = (war: Pick<War, "id">, id: string) => theatreMap(war).get(id);
  /** Whether a member is far from a province of a war's front: it holds and fights in none of that theatre, or in no front at all. */
  const farFrom = (war: Pick<War, "id">, tag: string, id: string) => {
    const theatre = theatreOf(war, id);
    return !posts.has(tag) || (theatre !== undefined && !presentIn(war, theatre).has(tag));
  };
  /** A war between a country and its own rebels (GameState.civilWars): no foreign war's cause. */
  const civil = (warId: string) => (state.civilWars ?? []).some((c) => c.war === warId && !c.end);
  /** Whom each country fights, over every war. */
  const foes = new Map<string, Set<string>>();
  for (const w of fought(state))
    for (const [mine, theirs] of [
      [w.attackers, w.defenders],
      [w.defenders, w.attackers],
    ])
      for (const t of mine) {
        const s = foes.get(t) ?? new Set<string>();
        for (const o of theirs) s.add(o);
        foes.set(t, s);
      }
  /**
   * The co-belligerents of a side of a war: countries fighting members of its other side (`enemy`) in a war of their own –
   * every enemy they fight there among this war's, and none for a piece of its land only (War.goal) – at war with none of
   * the side's members, neither war a civil war. America from April 1917, which declared its own war on Germany and
   * fought in France beside the Entente; not rebels and a foreign invader who fight the same government, nor a country at
   * war with a whole coalition beside one that fights a single member of it. They fight on that war's fronts as members
   * far from them do (`bringsRest`), where their own enemy stands and off their own wars' fronts (`coFights`), and their
   * losses there are their own war's (engine/warLosses.ts); the land goes to the members.
   */
  const associated = new Map<string, string[]>();
  const associatesOf = (war: Pick<War, "id">, side: readonly string[], enemy: readonly string[]) => {
    const key = `${war.id}|${side.join("+")}`;
    let out = associated.get(key);
    if (out) return out;
    out = [];
    if (!civil(war.id))
      for (const w of fought(state)) {
        if (w.id === war.id || civil(w.id)) continue;
        for (const [mine, theirs] of [
          [w.attackers, w.defenders],
          [w.defenders, w.attackers],
        ])
          if (theirs.some((t) => enemy.includes(t)) && theirs.every((t) => enemy.includes(t)))
            for (const a of mine) if (!out.includes(a) && !side.includes(a) && !enemy.includes(a) && !w.goal?.[a] && !side.some((t) => foes.get(a)?.has(t))) out.push(a);
      }
    associated.set(key, out);
    return out;
  };
  /** Whether a country's own enemy holds or contests a province or one next to it: where a co-belligerent fights. */
  const faces = (tag: string, id: string) => {
    const mine = foes.get(tag);
    if (!mine) return false;
    const at = (x: string) => {
      const r = state.regions[x];
      return !!r && (mine.has(r.controller) || (r.contested !== undefined && mine.has(r.contested)));
    };
    return at(id) || (index.neighbors[id] ?? []).some(at);
  };
  /**
   * Whether a co-belligerent sends soldiers to a province of a war's front: from afar (`farFrom`), where its own enemy
   * stands (`faces`), off its own wars' fronts (its posts), where its soldiers fight its own war – and only by land
   * through its own or the side's land or by sea into a port the side holds, never onto a hostile shore (engine/
   * warMeans.ts lift): a landing is an operation of the war's own members (PM's rule of 6 December 2026). America's
   * divisions of 1917–18 landed in the Entente's ports, as Russia's brigades did in France in 1916 (en.wikipedia.org/
   * wiki/Russian_Expeditionary_Force_in_France).
   */
  const coFights = (war: Pick<War, "id">, tag: string, id: string, side: string[], enemy: string[]) =>
    farFrom(war, tag, id) && faces(tag, id) && !posts.get(tag)?.has(id) && !(means.lift(tag, id, side.includes(tag) ? side : [...side, tag], enemy) < Infinity);
  /** The side a country fights at a war's province beside: a member its own; a co-belligerent the side with it, its ports and fleet beside the members'. */
  const sideFor = (side: string[], tag: string) => (side.includes(tag) ? side : [...side, tag]);
  /** A side of a war with its co-belligerents (associatesOf): who brings strength to its fronts. */
  const withAssociates = (war: Pick<War, "id">, side: string[], enemy: string[]) => {
    const more = associatesOf(war, side, enemy);
    return more.length ? [...side, ...more] : side;
  };
  /**
   * A member's far share is split over the front provinces its sides hold or fight in (a beachhead, Normandy's of June 1944
   * for Britain beside the United States) in the theatres it is absent from, across all its
   * wars and those it fights beside a side as a co-belligerent, each by its reach there: a staff sends its army where it
   * can bring it – Britain's to France, not to Russia's front. How much reach there is in all, and in each war.
   */
  const absents = new Map<string, { all: number; byWar: Map<string, number>; at: Map<string, number>; wars: Map<string, string[]> }>();
  const absentHolding = (tag: string) => {
    let a = absents.get(tag);
    if (a) return a;
    // A province on the fronts of several wars – France's against Germany, Belgium's, Britain's – counts once, by the best
    // reach to it, each war its part (PM's rule of 1 December 2026).
    a = { all: 0, byWar: new Map(), at: new Map(), wars: new Map() };
    for (const w of fought(state)) {
      const member = w.attackers.includes(tag) || w.defenders.includes(tag);
      const side = w.attackers.includes(tag) ? w.attackers : w.defenders.includes(tag) ? w.defenders : associatesOf(w, w.attackers, w.defenders).includes(tag) ? w.attackers : associatesOf(w, w.defenders, w.attackers).includes(tag) ? w.defenders : null;
      if (!side) continue;
      const enemy = side === w.attackers ? w.defenders : w.attackers;
      const mine = member ? side : [...side, tag];
      for (const id of fronts.get(w.id) ?? []) {
        const r0 = state.regions[id];
        if (!(side.includes(r0.controller) || (r0.contested && side.includes(r0.contested))) || !(member ? farFrom(w, tag, id) : coFights(w, tag, id, side, enemy))) continue;
        // What it sends there, arrived or not (`post`).
        const r = means.potential(tag, id, mine, enemy);
        if (r <= 0) continue;
        a.at.set(id, Math.max(a.at.get(id) ?? 0, r));
        a.wars.set(id, [...(a.wars.get(id) ?? []), w.id]);
      }
    }
    for (const [id, r] of a.at) {
      a.all += r;
      const wars = a.wars.get(id)!;
      for (const w of wars) a.byWar.set(w, (a.byWar.get(w) ?? 0) + r / wars.length);
    }
    absents.set(tag, a);
    return a;
  };
  /** The part of a member's budget its posts on one war's front take, before an expedition's cap (`warShare`). */
  const postsIn = (war: Pick<War, "id">, tag: string) => {
    const mine = posts.get(tag);
    if (!mine) return 0;
    const count = (warId: string) => (fronts.get(warId) ?? []).reduce((sum, x) => sum + (mine.has(x) ? budgetAt(tag, x) : 0), 0);
    const total = fought(state).filter((w) => w.attackers.includes(tag) || w.defenders.includes(tag)).reduce((sum, w) => sum + count(w.id), 0);
    const rest = restOf(tag);
    const used = rest > 0 ? [...mine].reduce((sum, x) => sum + budgetAt(tag, x), 0) / rest : 0;
    return total > 0 ? (used * count(war.id)) / total : 0;
  };
  /**
   * What of its posts' share a foreign state sends to another country's civil war while the enemy holds and contests none of
   * its own land: an expedition, at most what a member with no front of its own sends (FAR), its border on the war's front
   * or not – the rest of its army stays at home. Saudi Arabia fought the Houthis from 2015 with its aircraft, a few brigades
   * and the Yemeni and Sudanese troops it paid, not its whole army on the border; the Soviet Union sent Afghanistan its 40th
   * Army. A movement without land of its own fights with all it has, and 1 for anyone else.
   */
  const expeditions = new Map<string, number>();
  const expedition = (war: Pick<War, "id">, tag: string) => {
    const key = `${war.id}|${tag}`;
    let k = expeditions.get(key);
    if (k !== undefined) return k;
    k = 1;
    const cw = state.civilWars?.find((c) => c.war === war.id && !c.end);
    const w = cw && fought(state).find((x) => x.id === war.id);
    if (w && tag !== cw.of && tag !== cw.rebels) {
      const enemy = w.attackers.includes(tag) ? w.defenders : w.defenders.includes(tag) ? w.attackers : [];
      let owns = false;
      let struck = false;
      for (const r of Object.values(state.regions)) {
        if (r.owner !== tag) continue;
        owns = true;
        if (enemy.includes(r.controller) || (r.contested !== undefined && enemy.includes(r.contested))) {
          struck = true;
          break;
        }
      }
      const share = owns && !struck ? postsIn(war, tag) : 0;
      if (share > FAR) k = FAR / share;
    }
    expeditions.set(key, k);
    return k;
  };
  /** The part of a member's far share one war's front takes: by the enemy there (`pieOf`), or by reach where it meets none. */
  const farPart = (tag: string, warId: string) => {
    const pie = pieOf(tag);
    if (pie.total > 0) return pie.far > 0 ? (pie.farByWar.get(warId) ?? 0) / pie.far : 0;
    const far = absentHolding(tag);
    return far.all > 0 ? (far.byWar.get(warId) ?? 0) / far.all : 0;
  };
  /** The part of a member's budget one war has: its posts on that war's front and its far share there. */
  const warShares = new Map<string, number>();
  const warShare = (war: Pick<War, "id">, tag: string) => {
    const key = `${war.id}|${tag}`;
    let k = warShares.get(key);
    if (k !== undefined) return k;
    k = postsIn(war, tag) * expedition(war, tag) + farShare(tag) * farPart(tag, war.id);
    warShares.set(key, k);
    return k;
  };
  // Where the formations mass their tanks and guns: each member's share of its heavy weapons at a sector against an even one (`mass`).
  const massed = new Map<string, number>();
  /**
   * A member's massing at a province, one across its wars: a province on the fronts of several wars with the same enemy
   * – Germany's of 1914 against France, against France, Russia and Britain, and against Britain and France – holds one
   * French army, not a share of it for each war (PM's rule of 1 December 2026, one fight a province): its most massed
   * formation there in any of them.
   */
  const massedBy = new Map<string, number>();
  const massedAt = (war: Pick<War, "id">, tag: string, id: string) => massedBy.get(`${tag}|${id}`) ?? massed.get(`${war.id}|${tag}|${id}`) ?? 1;
  const heavies = new Map<string, number>();
  /** The share of a country's power in its tanks and guns: what massing moves (its aircraft fly over every sector). */
  const heavyShare = (tag: string) => {
    let h = heavies.get(tag);
    if (h === undefined) {
      const parts = combatParts(state, tag);
      h = parts.men * field + parts.heavy > 0 ? parts.massed / (parts.men * field + parts.heavy) : 0;
      heavies.set(tag, h);
    }
    return h;
  };
  /** What massing does at a sector: its share of the heavy weapons against an even one, with diminishing returns – the roads, the frontage and the enemy's reserves take their part. */
  const massAt = (war: Pick<War, "id">, tag: string, id: string) => Math.sqrt(massedAt(war, tag, id));
  /**
   * What massing does to a sector's soldiers: its share of them against an even one, in full – the frontage bounds it,
   * sending the rest into depth that a dug-in line does not feed (`fitted`, `sustained`), and the enemy's reserves answer
   * it a turn late (`massWeight`).
   */
  const drawnAt = (war: Pick<War, "id">, tag: string, id: string) => massedAt(war, tag, id);
  /** The members that hold or fight in a province of a theatre. */
  const inTheatre = new Map<string, Set<string>>();
  const presentIn = (war: Pick<War, "id">, theatre: number) => {
    const key = `${war.id}|${theatre}`;
    let set = inTheatre.get(key);
    if (!set) {
      set = new Set<string>();
      for (const [id, t] of theatreMap(war)) {
        if (t !== theatre) continue;
        set.add(state.regions[id].controller);
        if (state.regions[id].contested) set.add(state.regions[id].contested!);
      }
      inTheatre.set(key, set);
    }
    return set;
  };
  /** Thousand soldiers behind each unit of a country's strength, its field armies' (`powerOf`): what the frontage and the lift count in. */
  const troopsPer = (tag: string) => {
    const p = powerOf(tag);
    return p > 0 ? ((state.countries[tag]?.economy?.troops ?? 0) * field) / p : 0;
  };
  /**
   * What a member sends to a theatre it is absent from or over the sea (`shipped`): its trained, armed soldiers
   * (engine/arsenal.ts fieldedParts) – their share of its strength, and the soldiers behind each unit of theirs as its
   * strength at the fronts counts it (`powerOf`): all of them go, so the lift meets as many men as sail; the frontage only
   * those of them at the front, the same share as at home (`fieldShare`) – the rest serve the lines of communication.
   */
  const fieldedOf = new Map<string, { share: number; per: number }>();
  const fielded = (tag: string) => {
    let f = fieldedOf.get(tag);
    if (!f) {
      const whole = combatPower(state, tag);
      const p = fieldedParts(state, tag);
      const strength = powerOf(tag);
      f = { share: whole > 0 ? Math.min(1, p.power / whole) : 0, per: p.power > 0 && strength > 0 ? (p.troops * whole) / (p.power * strength) : 0 };
      fieldedOf.set(tag, f);
    }
    return f;
  };
  /**
   * Whether a member's soldiers at a province of a war's front are an expedition (`fielded`): it is absent from the theatre,
   * or they come over the sea, not from its heartland by land (engine/warMeans.ts core). Where its heartland marches, its
   * recruits go up to the line as they train.
   */
  const shipped = (war: Pick<War, "id">, tag: string, id: string, side: string[], enemy: string[]) => farFrom(war, tag, id) || means.core(tag, id, side, enemy) < 1;
  /** The soldiers behind each unit of a member's strength at a province of a war's front: its expedition's where it sends one (`shipped`). */
  const perAt = (war: Pick<War, "id">, tag: string, id: string, side: string[], enemy: string[]) => (shipped(war, tag, id, side, enemy) ? fielded(tag).per * field : troopsPer(tag));
  /**
   * A member's strength at a province within what its lift lands there (a landing on a hostile shore), and on an island
   * as far as its side's command of the sea and the air keeps it supplied (engine/warMeans.ts).
   */
  const landed = (tag: string, side: string[], enemy: string[], id: string, raw: number, per = troopsPer(tag)) => {
    if (raw <= 0) return 0;
    const k = means.overseas(tag, id, side, enemy);
    const cap = means.lift(tag, id, side, enemy);
    if (!(cap < Infinity)) return raw * k;
    return (per > 0 ? Math.min(raw, cap / per) : raw) * k;
  };
  /**
   * What one member of a side brings to a province of a war's front, before the side's supply, home soil and partisans:
   * spread over its front provinces where it fights in the province's theatre; a share of what it can send where it fights
   * in none of it; and onto a hostile shore no more than its lift lands.
   */
  const brings = (war: Pick<War, "id">, tag: string, side: string[], enemy: string[], id: string) => stationedAt(war, tag, id) + bringsRest(war, tag, side, enemy, id);
  /** What a member's army outside its garrisons brings to a province (`brings`). */
  const bringsRest = (war: Pick<War, "id">, tag: string, side: string[], enemy: string[], id: string) => {
    if (farFrom(war, tag, id)) {
      const all = absentHolding(tag).all;
      const pie = pieOf(tag);
      const r = means.reach(tag, id, side, enemy);
      const f = fielded(tag);
      // Its far share by the enemy at each province of it (`pieOf`), or by reach alone where it meets none; for the part of
      // the turn it has come there (engine/warMeans.ts arrived) – the BEF stood at Mons on 22 August 1914, not on the 4th.
      const part = pie.total > 0 ? (pie.far > 0 ? (pie.farAt.get(id) ?? 0) / pie.far : 0) : all > 0 ? means.potential(tag, id, side, enemy) / all : 0;
      const whole = warsById.get(war.id);
      const come = whole ? means.arrived(tag, whole, id, side) : 1;
      return part > 0 && come > 0 ? landed(tag, side, enemy, id, restOf(tag) * f.share * r * part * farShare(tag) * come, f.per) : 0;
    }
    if (!present(tag, id)) return 0;
    // Its soldiers, tanks and guns where its formations mass them: more where it attacks, fewer where it holds.
    const h = heavyShare(tag);
    const r = means.reach(tag, id, side, enemy);
    const c = means.core(tag, id, side, enemy);
    // Over the sea what the enemy there asks already (`seaAt`); at home, what this war's enemy asks of its share (`commitAt`).
    // Sent by what its ships can carry there (`post`); of it, what has come fights (`r`).
    const budget = seaAt(tag, id) ?? density(tag) * Math.min(means.potential(tag, id, side, enemy), c) * postShare(tag, id) * commitAt(tag, war.id);
    // Over the sea its trained, armed soldiers (`fielded`).
    const f = c < 1 ? fielded(tag) : null;
    return landed(tag, side, enemy, id, budget * ((1 - h) * drawnAt(war, tag, id) + h * massAt(war, tag, id)) * r * expedition(war, tag) * (f ? f.share : 1), f?.per);
  };
  /** What multiplies a whole side's strength at a province: supply, home soil, partisans behind it. */
  const sideFactor = (side: string[], id: string) => supply(side, id) * means.home(side, id) * means.partisans(side, id);
  /** What of each member's strength fits in a province: no more soldiers than its frontage holds (engine/warMeans.ts FRONTAGE), all scaled alike. */
  const fitted = (side: string[], enemy: string[], id: string, each: number[], perOf: (tag: string) => number = troopsPer, sideOf: (tag: string) => string[] = () => side) => {
    // The soldiers there, before what the sea and the air do to their supply.
    const troops = side.reduce((sum, tag, i) => sum + (each[i] ? (each[i] * perOf(tag)) / means.overseas(tag, id, sideOf(tag), enemy) : 0), 0);
    const cap = means.frontage(id);
    return troops > cap ? cap / troops : 1;
  };
  /**
   * What each member of a side and each of its co-belligerents brings to a province of a war's front: a co-belligerent an
   * expedition from afar where it fights there (`coFights`), its reach and lift over the sea those of the side with it –
   * America's divisions crossed to France in 1917–18 and landed in the Entente's ports.
   */
  /**
   * What each member and co-belligerent brings to a province of a war's front: a member its own; a co-belligerent where it
   * fights afar beside the side, or at a post of its own in its own war (PM's rule of 5 December 2026: one fight a province,
   * every enemy there on the other side and each counted once) – Belgium's army on its own front when the war on Poland's
   * allies strikes there in May 1940, Britain's beside France when the war on Denmark does.
   */
  const brought = (war: Pick<War, "id">, side: string[], enemy: string[], id: string) => {
    const all = withAssociates(war, side, enemy);
    const foes = withAssociates(war, enemy, side);
    const each = all.map((tag) => {
      if (side.includes(tag)) return Math.max(brings(war, tag, side, enemy, id), inOtherWars(war, tag, foes, id));
      if (coFights(war, tag, id, side, enemy)) return Math.max(brings(war, tag, [...side, tag], enemy, id), inOtherWars(war, tag, foes, id));
      return posts.get(tag)?.has(id) ? inOtherWars(war, tag, foes, id) : 0;
    });
    return { all, each };
  };
  /**
   * What a member brings to a province in its other wars whose front runs there against any of the same enemies: one army
   * holds a post whichever of its wars strikes there, each counted once (PM's rule of 1 December 2026, one fight a province;
   * of 13 December 2026, one count for the coalition). France held one line from Picardy to the Vosges in 1914–15, whether
   * Germany's war on it or Austria-Hungary's struck – a war in which France was the attacker and would send little against
   * Austria-Hungary's own few men there (`commitAt`) does not count only that little of the French army standing there.
   */
  const otherWars = new Map<string, number>();
  const inOtherWars = (war: Pick<War, "id">, tag: string, foes: readonly string[], id: string) => {
    const key = `${war.id}|${tag}|${id}|${foes.join("+")}`;
    const known = otherWars.get(key);
    if (known !== undefined) return known;
    let best = 0;
    for (const w of fought(state)) {
      if (w.id === war.id || !(onFront(w.id, id) || besideAt.has(`${tag}|${id}|${w.id}`))) continue;
      const mine = w.attackers.includes(tag) ? w.attackers : w.defenders.includes(tag) ? w.defenders : null;
      if (!mine) continue;
      const theirs = mine === w.attackers ? w.defenders : w.attackers;
      if (!theirs.some((t) => foes.includes(t))) continue;
      best = Math.max(best, brings(w, tag, mine, theirs, id));
    }
    otherWars.set(key, best);
    return best;
  };
  /** What of each member's and co-belligerent's strength at a province fits its frontage (`fitted`), each by its own side's sea. */
  const fittedAt = (war: Pick<War, "id">, side: string[], enemy: string[], id: string, all: string[], each: number[]) =>
    fitted(all, enemy, id, each, (tag) => perAt(war, tag, id, sideFor(side, tag), enemy), (tag) => sideFor(side, tag));
  /** A side's strength at a province of a war's front against `enemy`: what reaches it from each member's home, on its own soil or not, with partisans behind it or not. */
  const strengths = new Map<string, number>();
  const at = (war: Pick<War, "id">, side: string[], enemy: string[], id: string) => {
    const key = `${war.id}|${side.join("+")}|${id}`;
    let v = strengths.get(key);
    if (v === undefined) {
      const { all, each } = brought(war, side, enemy, id);
      strengths.set(key, (v = each.reduce((a, b) => a + b, 0) * fittedAt(war, side, enemy, id, all, each) * sideFactor(side, id)));
    }
    return v;
  };
  /** A side's soldiers at a province of a war's front, thousands: what its members and co-belligerents bring there, within the frontage (`fitted`). */
  const soldiers = new Map<string, number>();
  const menAt = (war: Pick<War, "id">, side: string[], enemy: string[], id: string) => {
    const key = `${war.id}|${side.join("+")}|${id}`;
    let v = soldiers.get(key);
    if (v === undefined) {
      const { all, each } = brought(war, side, enemy, id);
      const troops = all.reduce((sum, tag, i) => sum + (each[i] ? (each[i] * perAt(war, tag, id, sideFor(side, tag), enemy)) / means.overseas(tag, id, sideFor(side, tag), enemy) : 0), 0);
      soldiers.set(key, (v = Math.min(troops, means.frontage(id))));
    }
    return v;
  };
  /** Each member's strength at a province, its co-belligerents' too (associatesOf): what it brings, within the frontage, times its side's supply, home soil and partisans. */
  const members = (war: Pick<War, "id">, side: string[], enemy: string[], id: string) => {
    const { all, each } = brought(war, side, enemy, id);
    const k = sideFactor(side, id) * fittedAt(war, side, enemy, id, all, each);
    return all.map((tag, i) => ({ tag, strength: each[i] * k }));
  };
  /**
   * A landing's strength at an enemy-held province no front reaches yet: each member of `side` as if it fought there too
   * (its strength spread over one more province), within its reach and its lift; or, for the holder's side, its members
   * there or next to it, likewise spread over one more province. Within the frontage, with supply, home soil and partisans.
   */
  /**
   * Economy of force: what a member's army has free beyond holding its fronts – each post keeps what holds the enemy facing
   * it there, the enemy's strength on the ground next to it over the defender's edge (`needAt`: the era's defence, the
   * line's digging and forts), and the rest is free. In December 1941 Japan held its static front in China and sent eleven
   * divisions south (engine/scenarios/efforts.ts).
   */
  const frees = new Map<string, number>();
  const freeOf = (tag: string) => {
    let v = frees.get(tag);
    if (v !== undefined) return v;
    let hold = 0;
    const counted = new Set<string>();
    for (const id of posts.get(tag) ?? [])
      for (const w of warsAtPost.get(`${tag}|${id}`) ?? []) {
        const mine = w.attackers.includes(tag) ? w.attackers : w.defenders;
        const enemy = mine === w.attackers ? w.defenders : w.attackers;
        for (const n of index.neighbors[id] ?? []) {
          const key = `${w.id}|${n}`;
          if (counted.has(key) || !enemy.includes(state.regions[n]?.controller ?? "")) continue;
          counted.add(key);
          hold += at(w, enemy, mine, n) * 2 ** -needAt(id, enemy);
        }
      }
    frees.set(tag, (v = Math.max(0, restOf(tag) - hold)));
    return v;
  };
  /**
   * What a side lands, or holds, at a province no front reaches. An attacker spreads its army over its posts and the landing
   * as one more of them; in a war it opened itself, it lands what it has free beyond holding its fronts (`freeOf`) when that
   * is more – a planned offensive across the sea, not a post's share. In the historical mode a staff's plan against the
   * enemy there puts its share of the army into it (engine/scenarios/efforts.ts: Japan's ten of 51 divisions sent south).
   */
  /**
   * The days a war's opening surprises the enemy's fleet: a side lands where its own air covers the coast and outweighs
   * the enemy's there, though the enemy's fleet is the stronger. Japan landed on Batan on 8 December 1941 and in Lingayen
   * Gulf on the 22nd, fourteen days on (en.wikipedia.org/wiki/Philippines_campaign_(1941–1942)); Germany's follow-up
   * shipping to Norway ran under the Luftwaffe through April 1940 against a stronger Royal Navy
   * (en.wikipedia.org/wiki/Operation_Weserübung). Crete, a year into the war with Britain, had no such days: the seaborne
   * echelons were turned back by night on 21–22 May 1941.
   */
  const SURPRISE_DAYS = 14;
  const openings = new Map<string, string | undefined>();
  /** The day the war between two sides began: the first of their wars. */
  const openedOn = (side: string[], other: string[]) => {
    const key = `${side.join("+")}|${other.join("+")}`;
    if (openings.has(key)) return openings.get(key);
    let first: string | undefined;
    for (const w of state.wars) {
      if (w.truce) continue;
      const facing = (w.attackers.some((t) => side.includes(t)) && w.defenders.some((t) => other.includes(t))) || (w.defenders.some((t) => side.includes(t)) && w.attackers.some((t) => other.includes(t)));
      if (facing && (!first || w.since < first)) first = w.since;
    }
    openings.set(key, first);
    return first;
  };
  /**
   * Whether a side may land at a province: it commands the sea there (engine/warMeans.ts seaAt), or the war is in its first
   * days (SURPRISE_DAYS) and the side's own air covers the coast and outweighs the enemy's there.
   */
  const commandsAt = (side: string[], other: string[], id: string) => {
    if (means.seaAt(side, other, id) >= 1) return true;
    const since = openedOn(side, other);
    if (!since || daysBetween(since, state.date) >= SURPRISE_DAYS) return false;
    const air = means.airCover(side, other, id, true);
    return air.mine > 0 && air.mine > air.theirs;
  };
  const landingAt = (side: string[], enemy: string[], id: string, holding: boolean, war?: Pick<War, "attackers">) => {
    const each = side.map((tag) => {
      if (holding && !present(tag, id)) return 0;
      const front = posts.get(tag)?.size ?? 0;
      const part = holding && !front ? spreadAt(tag, id) : 1 / (front + 1);
      const planned = state.mode === "historical" ? effortPlan(tag) : undefined;
      const share = planned?.share !== undefined && enemy.some((e) => planned.against.includes(e)) ? planned.share : 0;
      // The army a war's opener holds free goes over the sea only where its side commands the sea there (`commandsAt`);
      // without it a landing takes its post's share, as any other.
      const sent = !holding && war?.attackers[0] === tag && commandsAt(side, enemy, id) ? Math.max(restOf(tag) * Math.max(part, share), freeOf(tag)) : restOf(tag) * part;
      // Over the sea its trained, armed soldiers (`fielded`), as once ashore.
      const f = means.core(tag, id, side, enemy) < 1 ? fielded(tag) : null;
      return landed(tag, side, enemy, id, sent * means.reach(tag, id, side, enemy) * (f ? f.share : 1), f?.per);
    });
    return each.reduce((a, b) => a + b, 0) * fitted(side, enemy, id, each, (tag) => (means.core(tag, id, side, enemy) < 1 ? fielded(tag).per * field : troopsPer(tag))) * sideFactor(side, id);
  };
  /**
   * A side's soldiers at a province beyond what its frontage holds (`fitted`), in strength: its depth, the corps behind the
   * line that relieve and feed it. Germany's First and Second Armies of August 1914, 580,000 men, came through the Meuse
   * crossings at Liège on a front of a few dozen kilometres, corps behind corps (en.wikipedia.org/wiki/German_Army_order_of_battle_(1914)).
   */
  const behind = new Map<string, number>();
  const depthAt = (war: Pick<War, "id">, side: string[], enemy: string[], id: string) => {
    const key = `${war.id}|${side.join("+")}|${id}`;
    let v = behind.get(key);
    if (v === undefined) {
      const { all, each } = brought(war, side, enemy, id);
      behind.set(key, (v = each.reduce((a, b) => a + b, 0) * (1 - fittedAt(war, side, enemy, id, all, each)) * sideFactor(side, id)));
    }
    return v;
  };
  /** The days of a turn. */
  const turnDays = (STEP_YEARS[state.step ?? "month"] ?? 1 / 12) * 365.25;
  /**
   * The days of an attack's run and the stand that follows it (`runShare`): a month, the span the line's wear and spending
   * are reckoned in (engine/doctrine.ts lineWear) and the turn the war's checks are played in. A turn of a month or more is
   * its own run, as before; a shorter one reads its part of the war's runs counted from the war's first day, so a run that
   * spent its strength yesterday does not start fresh today, and a week of day turns runs as one week's turn does.
   */
  const RUN_DAYS = 365.25 / 12;
  /** The span a run is reckoned over: the turn, and no less than a run's month. */
  const runSpan = Math.max(turnDays, RUN_DAYS);
  /**
   * The share of a side's depth at a province that rotates into the line within a run (PM's rule of 5 December 2026):
   * what is left of it once fresh formations have come up – the days its reserves take (`reactionDays`: its command, and
   * the roads where no railway runs). Over a month the whole force fights through the line; in a week a part of it.
   */
  const rotated = (side: string[], id: string) => {
    let days = Infinity;
    for (const tag of side) days = Math.min(days, reactionDays(state, tag, index.regions?.[id]));
    return days < Infinity ? Math.max(0, 1 - days / runSpan) : 1;
  };
  /** How far a side's depth at a province comes into the fight: as far as the line it attacks has no trench system, and the side that holds the ground always. */
  const feedOf = (war: Pick<War, "id">, side: string[], enemy: string[], id: string) =>
    withAssociates(war, side, enemy).includes(state.regions[id]?.controller) ? 1 : 1 - deepIn(state.regions[id]?.dug) * wireOf(year);
  /**
   * A side's strength at a province with its depth behind the line (`depthAt`), each soldier behind as one in it: fed as
   * far as the line it attacks has no trench system (engine/doctrine.ts deepIn, wireOf) – into the trench systems of
   * 1915–17 the waves behind piled up before the wire – and always for the side that holds the ground, whose railways
   * bring its reserves to where the blow falls. The depth stands there every turn, so the edge takes it whole whatever the
   * turn's length; the turn's length weighs on how long it keeps a run going (`runShare`).
   */
  const sustained = (war: Pick<War, "id">, side: string[], enemy: string[], id: string) => {
    const line = at(war, side, enemy, id);
    const depth = depthAt(war, side, enemy, id);
    if (line <= 0 || depth <= 0) return line;
    return line + feedOf(war, side, enemy, id) * depth;
  };
  /**
   * The share of the turn an attack at a province keeps its pace (PM's rule of 5 December 2026): as long as its line, with
   * the depth that rotates in, makes good what the fight costs it – a line is spent at SPENT of its strength (Verdun's
   * noria) and wears by the enemy's line and the defence (engine/doctrine.ts lineWear, the losses of engine/warLosses.ts).
   */
  const runShare = (war: War, side: string[], other: string[], id: string) => {
    const line = at(war, side, other, id);
    if (line <= 0) return 1;
    const mob = mobilityAt(war, side, id);
    const delta = defenceAdvantage({ year, dug: state.regions[id]?.dug, region: index.regions?.[id], armour: mob.armour, air: mob.air, fort: fortFor(other, id, side) });
    const wear = lineWear(line, at(war, other, side, id), true, delta);
    if (wear <= 0) return 1;
    const fresh = (feedOf(war, side, other, id) * depthAt(war, side, other, id) * rotated(side, id)) / line;
    // The days the run keeps its pace.
    const run = ((SPENT + fresh) / wear) * RUN_DAYS;
    if (turnDays >= RUN_DAYS) return Math.min(1, run / turnDays);
    // A shorter turn: the days of it that fall within the runs of the war's months, from the war's first day (`RUN_DAYS`).
    const into = Math.max(0, daysBetween(war.since, state.date));
    const kept = (days: number) => Math.floor(days / RUN_DAYS) * Math.min(run, RUN_DAYS) + Math.min(days % RUN_DAYS, run);
    return Math.min(1, Math.max(0, (kept(into + turnDays) - kept(into)) / turnDays));
  };
  /** The edge of `side` over `other` at a province, in doublings within ±MAX_EDGE: each side's line with the depth that feeds it (`sustained`). */
  const edge = (war: Pick<War, "id">, side: string[], other: string[], id: string) =>
    Math.max(-MAX_EDGE, Math.min(MAX_EDGE, Math.log2((sustained(war, side, other, id) + 1) / (sustained(war, other, side, id) + 1))));

  // The means of manoeuvre of each side of each war, each member by the share of its army that reaches the front.
  const mobility = new Map<string, { attackers: SideManoeuvre; defenders: SideManoeuvre }>();
  const manoeuvreOf = (war: Pick<War, "id" | "attackers" | "defenders">) => {
    let m = mobility.get(war.id);
    if (m) return m;
    const front = fronts.get(war.id) ?? [];
    // Reach at a few provinces along the front, evenly spaced.
    const sample = front.length <= 8 ? front : Array.from({ length: 8 }, (_, i) => front[Math.floor((i * front.length) / 8)]);
    // Each member by the part of its budget this war has – its posts on this front and its far share here – as to the front's strength.
    // A garrison's part of the power is in its war in full, at full reach; the rest as before.
    const share = (side: string[], enemy: string[]) => (tag: string) => {
      const p = powerOf(tag);
      const reach = sample.length ? sample.reduce((s, id) => s + means.reach(tag, id, side, enemy), 0) / sample.length : 1;
      return means.force(tag) * ((1 - garrisoned(tag)) * warShare(war, tag) * reach + (p > 0 ? stationedIn(war, tag) / p : 0));
    };
    // Its aircraft where they reach farther than its soldiers (engine/warMeans.ts airReach): from its own land within their
    // reach and from the airfields its side holds, and from its bases abroad (`stationedAir`), on top of those that came
    // with its soldiers – all but its bases' soldiers, whose aircraft stay on their airfields.
    const air = (side: string[], enemy: string[]) => {
      const men = share(side, enemy);
      return (tag: string) => {
        const k = men(tag);
        let tactical = 0;
        let bomber = 0;
        for (const id of sample) {
          const a = means.airReach(tag, id, side, enemy);
          const r = means.reach(tag, id, side, enemy);
          tactical += Math.max(0, a.tactical - r);
          bomber += Math.max(0, a.bomber - r);
        }
        const rest = ((1 - garrisoned(tag)) * warShare(war, tag)) / (sample.length || 1);
        const f = means.force(tag);
        const p = powerOf(tag);
        const own = Math.max(0, k - (p > 0 ? (f * basedAt(war, tag)) / p : 0));
        return { tactical: own + f * (rest * tactical + stationedAir(war, tag, "tactical")), bomber: own + f * (rest * bomber + stationedAir(war, tag, "bomber")) };
      };
    };
    m = {
      attackers: sideManoeuvre(state, war.attackers, share(war.attackers, war.defenders), undefined, air(war.attackers, war.defenders)),
      defenders: sideManoeuvre(state, war.defenders, share(war.defenders, war.attackers), undefined, air(war.defenders, war.attackers)),
    };
    mobility.set(war.id, m);
    return m;
  };
  /** The edge of one side's means of manoeuvre over the other's in a war. */
  const mobilityOf = (war: Pick<War, "id" | "attackers" | "defenders">, side: string[]): MobilityEdge => {
    const m = manoeuvreOf(war);
    const mine = side === war.attackers ? m.attackers : m.defenders;
    const theirs = side === war.attackers ? m.defenders : m.attackers;
    return mobilityEdge(mine, theirs, year);
  };
  /**
   * How many times its men's share of a member's tanks a province of its main effort holds, by history's deployment
   * (engine/scenarios/efforts.ts `through.armour`): on the axis the plan's share of its tanks for its share of the army, off
   * it the rest for the rest. Army Group A took seven of Germany's ten panzer divisions with 45½ of its 93 divisions in May
   * 1940 – some 1.4 times its men's share – and Army Groups B and C three between them. Its tanks follow its men anywhere else.
   */
  const armourAt = (tag: string, id: string) => {
    const through = effortPlan(tag)?.through;
    if (through?.armour === undefined || !(through.share > 0 && through.share < 1) || !mainAt(tag, id)) return 1;
    return onAxis(tag, id) ? through.armour / through.share : (1 - through.armour) / (1 - through.share);
  };
  /**
   * A side's means of manoeuvre at a province (PM's rule of 5 December 2026): the tanks, aircraft and anti-aircraft guns
   * of the members that fight there – not the coalition's across all its fronts, nor its tanks per soldier. Each member
   * brings its share of its army there, its depth behind the line too, as its formations massed it: a sector massed k
   * times an even share holds k times its tanks and guns, though they fight there at √k (`massAt`); its tanks by
   * history's deployment where its plan gives one (`armourAt`). Its aircraft fly where its formations mass – Luftflotte 3's
   * 1,756 combat aircraft for Army Group A in May 1940, Luftflotte 2's 1,771 for B, each corps and panzer division with an
   * air liaison officer to call them in (en.wikipedia.org/wiki/Battle_of_France, oldid 1388026380). Nothing where none of
   * the side reaches the province; its command there the war's.
   */
  const localMeans = new Map<string, SideManoeuvre>();
  /** The provinces of a war's front a member's aircraft reach farther than its soldiers (engine/warMeans.ts airReach). */
  const airFronts = new Map<string, number>();
  const airFront = (war: Pick<War, "id">, tag: string, side: string[], enemy: string[]) => {
    const key = `${war.id}|${tag}`;
    let n = airFronts.get(key);
    if (n === undefined) airFronts.set(key, (n = (fronts.get(war.id) ?? []).filter((x) => means.airReach(tag, x, side, enemy).tactical > means.reach(tag, x, side, enemy)).length));
    return n;
  };
  const meansAt = (war: Pick<War, "id" | "attackers" | "defenders">, side: string[], other: string[], id: string, all: SideManoeuvre): SideManoeuvre => {
    const key = `${war.id}|${side.join("+")}|${id}`;
    let a = localMeans.get(key);
    if (a === undefined) {
      const here = new Map(members(war, side, other, id).map((m) => [m.tag, m.strength]));
      const line = [...here.values()].reduce((s, v) => s + v, 0);
      // Each member's whole strength there: the line and, alike for every member, the depth its frontage sent behind it.
      const whole = line > 0 ? (line + depthAt(war, side, other, id)) / line : 0;
      const share = (tag: string) => {
        const p = powerOf(tag);
        if (p <= 0 || line <= 0) return 0;
        const k = massedAt(war, tag, id);
        const h = heavyShare(tag);
        // A formation that gave all its men up brings nothing (k = 0).
        const fights = (1 - h) * k + h * Math.sqrt(k);
        return fights > 0 ? (((here.get(tag) ?? 0) * whole) / p) * (k / fights) : 0;
      };
      // Its aircraft where they reach farther than its soldiers: from its own land and the airfields its side holds, spread
      // over the provinces of the front they reach so (`airFront`), and from its bases abroad (`stationedAir`), on top of
      // those with its soldiers here – all but its bases' soldiers, whose aircraft stay on their airfields.
      const airAt = (tag: string) => {
        const strength = here.get(tag) ?? 0;
        const k = share(tag) * (strength > 0 ? Math.max(0, 1 - basedAt(war, tag, id) / strength) : 1);
        const a = means.airReach(tag, id, side, other);
        const r = means.reach(tag, id, side, other);
        const rest = ((1 - garrisoned(tag)) * warShare(war, tag)) / Math.max(1, airFront(war, tag, side, other));
        const f = means.force(tag);
        return {
          tactical: k + f * (rest * Math.max(0, a.tactical - r) + stationedAir(war, tag, "tactical", id)),
          bomber: k + f * (rest * Math.max(0, a.bomber - r) + stationedAir(war, tag, "bomber", id)),
        };
      };
      const flying = [...new Set([...here.keys(), ...side])];
      // A base's soldiers bring its own tanks, not their share of its power's (`armourOfBase`).
      const tanksAt = (tag: string) => {
        const strength = here.get(tag) ?? 0;
        const based = Math.min(strength, basedAt(war, tag, id));
        if (!(strength > 0) || !(based > 0)) return armourAt(tag, id);
        return ((strength - based) * armourAt(tag, id) + (based * basedArmour(war, tag, id)) / basedAt(war, tag, id)) / strength;
      };
      a = sideManoeuvre(state, flying, share, tanksAt, airAt);
      if (!(line > 0)) a = { ...a, armour: 0, airDefence: 0, drones: 0, command: all.command, men: 0 };
      localMeans.set(key, a);
    }
    return a;
  };
  /**
   * The edge of one side's means of manoeuvre at a province: the tanks of each side there against the other's, each
   * against the soldiers of both (mobilityEdge's tanks a thousand men), its aircraft against the enemy's aircraft and guns
   * there – the same in a historical game and a free one. France had 3,254 tanks on its north-eastern front on 10 May 1940
   * to Germany's 2,439 (en.wikipedia.org/wiki/Battle_of_France, oldid 1388026380): the panzers' edge on the Meuse was where
   * they stood, not how many there were.
   */
  const mobilityAt = (war: Pick<War, "id" | "attackers" | "defenders">, side: string[], id: string): MobilityEdge => {
    const m = manoeuvreOf(war);
    const other = side === war.attackers ? war.defenders : war.attackers;
    const ours = meansAt(war, side, other, id, side === war.attackers ? m.attackers : m.defenders);
    const yours = meansAt(war, other, side, id, side === war.attackers ? m.defenders : m.attackers);
    const men = Math.max(1, ((ours.men ?? 0) + (yours.men ?? 0)) / 2);
    return mobilityEdge({ ...ours, armour: (ours.armour * (ours.men ?? 0)) / men }, { ...yours, armour: (yours.armour * (yours.men ?? 0)) / men }, year);
  };
  /** How free a side is to run once through: its armour, air and command edge – at a province, those of its members there – cut by the enemy's drones. */
  const freedomOf = (war: Pick<War, "id" | "attackers" | "defenders">, side: string[], id?: string) => {
    const m = manoeuvreOf(war);
    const theirs = side === war.attackers ? m.defenders : m.attackers;
    const e = id === undefined ? mobilityOf(war, side) : mobilityAt(war, side, id);
    // A better command runs on through a breach as tanks and the air do (DOCTRINE).
    return (0.3 + 0.7 * Math.min(1, (e.armour + e.air) / 2 + DOCTRINE * e.command)) / (1 + theirs.drones);
  };
  /** How much faster a side gives ground where it is breaking: its will to fight, and how surrounded the province is. */
  const collapse = (losing: string[], winning: string[], id: string) => {
    const r = state.regions[id];
    const principal = losing.includes(r.controller) ? r.controller : r.contested && losing.includes(r.contested) ? r.contested : losing[0];
    const will = means.will(principal);
    const breaking = 1 + COLLAPSE * Math.min(1, Math.max(0, (BREAKING - will) / (BREAKING - 10)));
    const around = (index.neighbors[id] ?? []).filter((n) => state.regions[n]);
    const theirs = around.filter((n) => winning.includes(state.regions[n].controller)).length;
    const surrounded = around.length ? 1 + 2 * Math.max(0, theirs / around.length - 0.5) : 1;
    return Math.min(3, breaking * surrounded);
  };
  const years = (war: Pick<War, "since">) => Math.max(0, (Date.parse(state.date) - Date.parse(war.since)) / (365.25 * 86400000));
  /** How a long war has worn its armies down. */
  const tiredOf = (war: Pick<War, "since">) => 1 / (1 + years(war) / EXHAUSTION);
  /** Points of a province of PACE_KM2 a month at `s` doublings beyond what is needed: the grind, and manoeuvre once through. */
  const rateAt = (s: number, go: number, freedom: number) => {
    if (s <= 0) return 0;
    const run = Math.min(MAX_RUN, Math.max(0, s - BREAK));
    return RATE * s ** CURVE * go + MANOEUVRE * motor * run ** 1.5 * go ** 1.5 * freedom;
  };
  /**
   * How `side` advances at a province against `other`: the edge it fights at
   * with its means of manoeuvre, the doublings past the defender's edge (or,
   * holding the province, past none), and points a month with the terrain,
   * the enemy breaking and the war's weariness – of a province of PACE_KM2
   * (`pace`) and of this one (`rate`, by its depth). `base` gives the edge
   * instead, for a province beyond the front an advance runs into.
   */
  const advances = new Map<string, Advance>();
  const advance = (war: War, side: string[], other: string[], id: string, holds: boolean, base?: number, extra = 0): Advance => {
    const key = base === undefined ? `${war.id}|${side.join("+")}|${id}|${holds}|${extra}` : "";
    const known = key ? advances.get(key) : undefined;
    if (known) return known;
    const a = advanceAt(war, side, other, id, holds, base, extra);
    if (key) advances.set(key, a);
    return a;
  };
  /** What an attack needs at a province, in doublings: the era's defence and what the line's age has dug in, or its holder's fortified line. */
  const needAt = (id: string, attackers: readonly string[] = []) => defence + lineEdge(state.regions[id]?.dug, year, fortHere(id, attackers));
  /**
   * The share of the era's frontage at which a line stands fully manned: a defence holds at about half the density an
   * attack masses. In the south of the Kursk salient in July 1943 the Soviet 6th and 7th Guards Armies held 1,301 and 1,568
   * soldiers a kilometre in both echelons against a German attack of 2,712 (C. A. Lawrence, "The Effects of Dispersion on
   * Combat", dupuyinstitute.org, 2017-10-18), the war's most prepared defence; other eras by the same share, as their
   * frontage goes [held].
   */
  const MANNED = 0.5;
  /**
   * How full a side's line is at a province: its soldiers there against what a fully manned line holds there (`MANNED` of
   * the era's frontage, engine/warMeans.ts frontageAt), at most whole. A trench system is as strong as the men in it, and
   * the lines that broke were thinly held: the Fifth Army held the BEF's longest front with twelve divisions in March 1918
   * (/Operation_Michael), the Second Army guarded 70 km of the Meuse with five in May 1940 (/Battle_of_Sedan_(1940)), the
   * 9th Army held its sector with 143 soldiers a kilometre in June 1944 (/Operation_Bagration).
   */
  const fillAt = (war: Pick<War, "id">, side: string[], enemy: string[], id: string) => {
    const cap = means.frontage(id) * MANNED;
    return cap > 0 && cap < Infinity ? Math.min(1, menAt(war, side, enemy, id) / cap) : 1;
  };
  const advanceAt = (war: War, side: string[], other: string[], id: string, holds: boolean, base?: number, extra = 0): Advance => {
    const e = (base ?? edge(war, side, other, id) + SHOCK * (mobilityAt(war, side, id).edge - mobilityAt(war, other, id).edge)) + extra;
    // A lodgement dug in is as hard to clear as a line to break: between the two the line stands. A fortified line its
    // holder built counts against an attack on it, the fuller its garrison the more (engine/doctrine.ts fortFill).
    // A lodgement held at a ring fortress's ring by the fortress's builder is the fortress: clearing it is an attack on the
    // forts and their garrison, with the defender's advantage theirs (ringGuard) – Toul and Nancy held in September 1914 with
    // the German Sixth Army past them.
    const guard = holds ? ringGuard(other, id, side) : 0;
    const assault = !holds || guard > 0;
    const fort = holds ? guard : fortFor(other, id, side);
    const dig = assault ? lineEdge(state.regions[id]?.dug, year, fort) * fortFill(fillAt(war, other, side, id), fort) : digEdge(state.regions[id]?.dug, year);
    const surplus = assault ? e - defence - dig : e + defence - dig;
    // The holder knows its ground: rough ground slows its counterstrokes less than an attacker's advance.
    const go = going(index.regions?.[id]);
    const pace = rateAt(surplus, assault ? go : 1, freedomOf(war, side, id)) * (assault ? 1 : go ** 0.5) * collapse(other, side, id) * tiredOf(war) * runShare(war, side, other, id);
    return { edge: e, surplus, rate: pace * paceScale(index.regions?.[id]), pace };
  };
  /** How a landing on an enemy-held province no front reaches would go: the edge of what `side` can land against the garrison, with the means of manoeuvre. */
  const landing = (war: War, side: string[], other: string[], id: string): Advance => {
    const e = Math.max(-MAX_EDGE, Math.min(MAX_EDGE, Math.log2((landingAt(side, other, id, false, war) + 1) / (landingAt(other, side, id, true) + 1)))) + SHOCK * (mobilityOf(war, side).edge - mobilityOf(war, other).edge);
    const surplus = e - defence;
    const go = going(index.regions?.[id]);
    const pace = rateAt(surplus, go, freedomOf(war, side)) * tiredOf(war);
    return { edge: e, surplus, rate: pace * paceScale(index.regions?.[id]), pace };
  };
  /**
   * The turn's formations mass their soldiers, tanks and guns where they attack (engine/formations.ts): each member's at a
   * sector by its formation's draw on the reserves against its others, man for man (`massShares`), at the provinces it
   * holds and attacks. The readings made before are read again.
   */
  /** Each war's reserves of each member that came too late for the line struck, thousands of men: they stand behind it (`lineBehind`). */
  const lateBy = new Map<string, number>();
  /** Each war's blows: the days each takes to break the line it strikes, by the side struck and the province (`mass`). */
  const breaksBy = new Map<string, Map<string, number>>();
  /**
   * `came`: how the reserves that reach a blow within the turn stand at the posts it strikes (`struck`) – by the part
   * of the turn they are there, the default; "none", as before they come; "full", once they have (engine/warLosses.ts
   * warExchange fights the turn's two parts apart).
   */
  const mass = (units: TurnUnits, came?: "none" | "full") => {
    // Each member's enemies in every war it fights.
    const foesOf = new Map<string, Set<string>>();
    for (const w of warsById.values())
      for (const [s, o] of [
        [w.attackers, w.defenders],
        [w.defenders, w.attackers],
      ])
        for (const t of s) {
          const set = foesOf.get(t) ?? new Set<string>();
          for (const x of o) set.add(x);
          foesOf.set(t, set);
        }
    const fill = (warId: string, list: FieldUnit[], shares: Map<FieldUnit, number>) => {
      const byTag = new Map<string, FieldUnit[]>();
      for (const u of list) (byTag.get(u.tag) ?? byTag.set(u.tag, []).get(u.tag)!).push(u);
      const war = warsById.get(warId);
      for (const [tag, mine] of byTag) {
        const own = new Set(mine.flatMap((u) => u.sector));
        // Whose land this war is fought on, under the union of enemies (PM, 6 December 2026): the war's two sides, and every
        // country at war with this war's enemy in any war – France at Charleroi and the BEF at Mons in August 1914, the
        // Allies on the Dyle in May 1940, fought on Belgium's soil against the same enemy. A neutral's province is none of
        // it, nor that of an enemy of the member's other wars only: Germany's war with France in 1914 massed nothing for
        // itself on Belgian soil, which its war with Belgium fought for.
        const enemy = !war ? [] : war.attackers.includes(tag) ? war.defenders : war.attackers;
        const fought = (c: string) => Boolean(war && (war.attackers.includes(c) || war.defenders.includes(c))) || enemy.some((e) => foesOf.get(c)?.has(e));
        for (const u of mine) {
          const k = shares.get(u);
          if (k === undefined) continue;
          for (const id of u.sector) {
            massed.set(`${warId}|${tag}|${id}`, k);
            massedBy.set(`${tag}|${id}`, Math.max(massedBy.get(`${tag}|${id}`) ?? 0, k));
          }
          // The provinces it attacks from its sector – its target and the enemy's next to its line – and its own side's behind
          // it where its reserves gather, by its most massed formation there; not a neutral's, where no war of its is fought.
          for (const id of [...(u.target ? [u.target] : []), ...u.sector.flatMap((x) => index.neighbors[x] ?? [])]) {
            if (own.has(id) || (id !== u.target && !fought(state.regions[id]?.controller ?? ""))) continue;
            const key = `${warId}|${tag}|${id}`;
            massed.set(key, Math.max(massed.get(key) ?? 0, k));
            massedBy.set(`${tag}|${id}`, Math.max(massedBy.get(`${tag}|${id}`) ?? 0, k));
          }
        }
      }
    };
    const clear = () => {
      strengths.clear();
      behind.clear();
      advances.clear();
      localMeans.clear();
    };
    // First the blows against the line as it stands, before any reserves come: how long each takes to break through –
    // the province it strikes taken as an advance takes one (`frontMoves`) – which is all the time the reserves have.
    massed.clear();
    massedBy.clear();
    lateBy.clear();
    breaksBy.clear();
    for (const [warId, list] of Object.entries(units)) fill(warId, list, massShares(state, index, warsById.get(warId), list, () => 0));
    clear();
    for (const [warId, list] of Object.entries(units)) {
      const war = warsById.get(warId);
      if (!war) continue;
      const breaks = new Map<string, number>();
      for (const u of list) {
        if ((u.posture !== "offensive" && u.posture !== "assault") || !u.target) continue;
        const side = war.attackers.includes(u.tag) ? war.attackers : war.defenders;
        const other = side === war.attackers ? war.defenders : war.attackers;
        const held = state.regions[u.target]?.controller;
        if (!held || !other.includes(held)) continue;
        const a = advance(war, side, other, u.target, false);
        const days = a.rate > 0 ? ((FALLS - 6) / (ADVANCING * a.rate)) * (365.25 / 12) : Infinity;
        const key = `${held}|${u.target}`;
        breaks.set(key, Math.min(breaks.get(key) ?? Infinity, days));
      }
      breaksBy.set(warId, breaks);
    }
    // The blows met within the turn draw each member's reserves from its quiet posts for the part of the turn left once they
    // have come, before the line breaks (`holdK`): the readings that rest on its posts are read again.
    struck.clear();
    for (const [warId, list] of Object.entries(units)) {
      const war = warsById.get(warId);
      if (!war) continue;
      const breaks = breaksBy.get(warId);
      const react = reactionShares(state, index, war, list, (tag, id) => breaks?.get(`${tag}|${id}`) ?? Infinity);
      for (const tag of [...war.attackers, ...war.defenders])
        for (const id of posts.get(tag) ?? []) {
          const k = react(tag, id);
          if (k > 0 && came !== "none") struck.set(`${tag}|${id}`, came === "full" ? 1 : Math.max(struck.get(`${tag}|${id}`) ?? 0, k));
        }
    }
    if (struck.size) {
      for (const h of holds) h.clear();
      for (const c of [planned, plannedMen, commits, soldiers, frees, reserves, warShares]) c.clear();
    }
    // Then the reserves, as far as they come before the break; those that come after stand behind the breach.
    massed.clear();
    massedBy.clear();
    for (const [warId, list] of Object.entries(units)) {
      const breaks = breaksBy.get(warId);
      const late = new Map<string, number>();
      const broke = (tag: string, id: string) => breaks?.get(`${tag}|${id}`) ?? Infinity;
      fill(warId, list, massShares(state, index, warsById.get(warId), list, broke, late, broke));
      for (const [tag, n] of late) lateBy.set(`${warId}|${tag}`, n);
    }
    clear();
  };
  /** The part of the turn a side's reserves stand at a blow on a province, at it or beside it (`struck`, as `holdK` reads it). */
  const reserveShare = (side: readonly string[], id: string) => {
    let k = 0;
    for (const tag of side) for (const n of [id, ...(index.neighbors[id] ?? [])]) k = Math.max(k, struck.get(`${tag}|${n}`) ?? 0);
    return k;
  };
  /** A side's line at a province: its strength there on the war's front, with the depth that feeds it; off it, only the members posted there. */
  const standing = (war: Pick<War, "id">, side: string[], enemy: string[], id: string) =>
    (fronts.get(war.id) ?? []).includes(id) ? sustained(war, side, enemy, id) : members(war, side, enemy, id).reduce((s, m) => s + (posts.get(m.tag)?.has(id) ? m.strength : 0), 0);
  /**
   * The strength of the line behind a breach at `breach` that an advance running on into `next` meets `days` into the turn
   * (`lineCut` weighs it against the run-on). Its men are those standing at `next` off the front – an ally's on its
   * plan's axis in a friend's land, as the French First Army stood in the Gembloux gap from 14 May 1940 and held the
   * German Sixth Army's panzer corps there (en.wikipedia.org/wiki/Battle_of_Gembloux, oldid 1374410476) – and the side's
   * reserves that came too late for the line struck: they come from the break, or from when they could first arrive, to the
   * turn's end – the French and British divisions that stopped Michael some 60 km on by 5 April 1918, the Sixth Army
   * brought by rail to the Ourcq in September 1914 – unless the advance outruns them, as the panzers did in May 1940.
   */
  const lineBehind = (war: Pick<War, "id">, side: string[], enemy: string[], breach: string, next: string, days: number) => {
    const turn = (STEP_YEARS[state.step ?? "month"] ?? 1 / 12) * 365.25;
    let men = 0;
    for (const tag of side) {
      const late = lateBy.get(`${war.id}|${tag}`) ?? 0;
      if (late <= 0) continue;
      const breaks = breaksBy.get(war.id);
      const broke = Math.min(...[...(breaks ?? new Map<string, number>())].filter(([k]) => k.startsWith(`${tag}|`)).map(([, d]) => d), turn);
      const from = Math.max(broke, reactionDays(state, tag, index.regions?.[next]));
      men += from < turn ? late * Math.min(1, Math.max(0, (days - from) / (turn - from))) : 0;
    }
    const per = side.reduce((best, tag) => Math.max(best, troopsPer(tag)), 0);
    // And the men standing there: on the war's front its own line, the formations whose sector holds it with the depth that
    // feeds them (a breach next door does not carry its edge through the line the French held on the Aisne in June 1940);
    // off the front, the members posted there – an ally's on its plan's axis.
    return (per > 0 ? men / per : 0) + standing(war, side, enemy, next);
  };
  /**
   * The line a run-on by `side` meets at `next`, under the union of enemies (as `mass` masses them): every country at war
   * with the side, in whichever of its wars – Belgium's army in Germany's war with Belgium, and the French First Army and
   * the BEF on the Dyle in its war with France and Britain, which stood on Belgian soil from 10 May 1940 against the same
   * blow (en.wikipedia.org/wiki/Battle_of_Gembloux; /Dyle_Plan). Each member counted once, at its strongest; the war's own
   * front line there and the reserves come too late, from the war that brings the most.
   */
  const lineUnion = (side: readonly string[], breach: string, next: string, days: number) => {
    const best = new Map<string, number>();
    let held = 0;
    let late = 0;
    const foes = new Set<string>();
    for (const w of warsById.values()) {
      const ours = w.attackers.some((t) => side.includes(t)) ? w.attackers : w.defenders.some((t) => side.includes(t)) ? w.defenders : undefined;
      if (!ours) continue;
      const theirs = ours === w.attackers ? w.defenders : w.attackers;
      if ((fronts.get(w.id) ?? []).includes(next)) held = Math.max(held, sustained(w, theirs, ours, next));
      else for (const m of members(w, theirs, ours, next)) if (posts.get(m.tag)?.has(next)) best.set(m.tag, Math.max(best.get(m.tag) ?? 0, m.strength));
      late = Math.max(late, lineBehind(w, theirs, ours, breach, next, days) - standing(w, theirs, ours, next));
      for (const t of theirs) foes.add(t);
    }
    // And each enemy's free reserve (`reserveOf`), from its capital as soon as it can come: its command's reaction
    // (`reactionDays`) and the march there at the era's sustained run (`pursuitDepth`), for the rest of the turn.
    const turn = (STEP_YEARS[state.step ?? "month"] ?? 1 / 12) * 365.25;
    const perDay = (pursuitDepth(yearOf(state.date)) * Math.sqrt(PACE_KM2)) / (365.25 / 12);
    let free = 0;
    for (const t of foes) {
      const r = reserveOf(t);
      const from = capitalAt(t);
      const there = index.regions?.[next]?.at;
      if (r <= 0 || !from || !there) continue;
      const come = reactionDays(state, t, index.regions?.[next]) + distanceKm(from, there) / perDay;
      if (come < Math.min(days, turn)) free += r * Math.min(1, (days - come) / Math.max(1e-9, turn - come));
    }
    return held + late + free + [...best.values()].reduce((a, v) => a + v, 0);
  };
  /**
   * A member's reserve free to come to a breach: what it has free beyond holding its fronts (`freeOf`), less the share of
   * its army on posts that face no enemy yet – an ally's axis in a friend's land, its own border behind a friend. The French
   * Seventh Army was sent to Breda under the Dyle plan and was not there to plug Sedan (en.wikipedia.org/wiki/Dyle_Plan).
   */
  const reserves = new Map<string, number>();
  const reserveOf = (tag: string) => {
    let v = reserves.get(tag);
    if (v !== undefined) return v;
    const all = postsWeight(tag);
    let quiet = 0;
    for (const id of posts.get(tag) ?? []) if (!(index.neighbors[id] ?? []).some((n) => campOf(tag).enemies.has(state.regions[n]?.controller ?? ""))) quiet += postWeight(tag, id);
    reserves.set(tag, (v = Math.max(0, freeOf(tag) - (all > 0 ? (restOf(tag) * quiet) / all : 0))));
    return v;
  };
  const capitalAt = (tag: string) => capital(tag).at;
  /**
   * The doublings a line of `line` strength at the next province takes off a run-on from a breach at `breach`: the breach's
   * attacker – its men there – against what held the breach and that line together: a breakthrough against a weak army
   * does not carry its edge through a strong one behind it, nor does breaking an army of none – Luxembourg's on 10 May
   * 1940 – cost its edge against the line behind more than that line's strength against those men does.
   */
  const lineCut = (war: Pick<War, "id">, side: string[], enemy: string[], breach: string, carried: number, line: number) => {
    if (line <= 0) return 0;
    const held = at(war, enemy, side, breach);
    const together = carried - edge(war, side, enemy, breach) + Math.log2((sustained(war, side, enemy, breach) + 1) / (line + held + 1));
    return Math.max(0, carried - together);
  };
  /** Whether a war's front holds land of an attacker's plan's axis (`axisLand`): its main effort's own fight. */
  const axisFront = (war: Pick<War, "id" | "attackers">) => (fronts.get(war.id) ?? []).some((id) => war.attackers.some((tag) => axisLand(tag, id)));
  /**
   * Whether a member's plan orders the blow a formation with `sector` would strike at `target`: the sector holds a post of
   * its main effort (`mainPosts`), the target is held by one of the plan's enemies and, where the plan runs through land of
   * its own choosing, lies on its axis (`onAxis`) – a staff's order, not the doctrine's threshold (engine/formations.ts).
   */
  const planBlow = (tag: string, sector: readonly string[], target: string) => {
    const foes = effortAgainst(tag);
    if (!foes?.includes(state.regions[target]?.controller ?? "")) return false;
    const through = effortPlan(tag)?.through;
    if ((through?.tags?.length || through?.regions?.length) && !onAxis(tag, target)) return false;
    // A member with no front elsewhere fights its plan with its whole army: each of its posts is the main effort's
    // (`mainPosts` keeps only the posts the plan weighs above the others).
    const mains = mainPosts();
    return sector.some((id) => mains.has(`${tag}|${id}`) || (!elsewhere.has(tag) && !!posts.get(tag)?.has(id) && !colonyOf.has(`${tag}|${id}`)));
  };
  /** The front provinces a member stands on, its own and those on its plan's axis in a friend's land. */
  const postsOf = (tag: string): ReadonlySet<string> => posts.get(tag) ?? new Set();
  /**
   * Points of a province of PACE_KM2 a month a side moves at a province before an attack that has `surplus` doublings
   * there (advance), by its own means of manoeuvre alone (`freedomOf`): the attacker running on and the defender falling
   * back on the same ground before the same blow, without the ring and the breaking will that speed an attack (collapse),
   * so the two differ only in each side's means (PM, 12 December 2026). In a grind neither runs; past a breach, panzers
   * outrun men on foot.
   */
  const runAt = (war: Pick<War, "id" | "attackers" | "defenders" | "since">, side: string[], id: string, surplus: number) =>
    rateAt(surplus, going(index.regions?.[id]), freedomOf(war, side, id)) * tiredOf(war);
  /** The open ground of a province whose holder has a ring fortress standing there against `side`'s siege guns, % (engine/scenarios/forts.ts ringOpen); undefined where none stands. */
  const ringOpenTo = (side: readonly string[], id: string) => ringOpen(state.regions[id], id, begun, siegeBy(side), index.regions?.[id]?.area);
  /** The part a ring fortress keeps for its builder contesting a province whose majority it has lost, against `clearers`' siege guns, %; undefined where none stands. */
  const ringKeepFrom = (clearers: readonly string[], id: string) => {
    const r = state.regions[id];
    const open = r?.contested ? ringOpen({ controller: r.contested, breached: r.breached }, id, begun, siegeBy(clearers), index.regions?.[id]?.area) : undefined;
    return open === undefined ? undefined : 100 - open;
  };
  /** Whether the ring fortress of a province's holder (`contesting`: of the side contesting it) is outgunned by `side`'s siege guns (engine/scenarios/forts.ts ringOutgunned). */
  const ringBesieged = (side: readonly string[], id: string, contesting = false) => {
    const r = state.regions[id];
    const builder = contesting ? r?.contested : r?.controller;
    return Boolean(builder && !r?.breached && ringOutgunned(builder, id, begun, siegeBy(side)));
  };
  /** The days `side`'s siege guns take to reduce the ring fortress of a province's holder (`contesting`: of the side contesting it), engine/scenarios/forts.ts ringSiegeDays. */
  const ringSiege = (side: readonly string[], id: string, contesting = false) => {
    const r = state.regions[id];
    const builder = contesting ? r?.contested : r?.controller;
    return builder ? ringSiegeDays(builder, id, begun, siegeBy(side)) : Infinity;
  };
  return { fronts, edge, at, menAt, commandsAt, depthAt, members, planBlow, powerOf, restOf, stationedAt, means, mobilityOf, mobilityAt, manoeuvreOf, supply, advance, landing, theatreOf, tiredOf, defence, motor, needAt, mass, reserveShare, enemyIn, postsOf, runAt, ringOpenTo, ringKeepFrom, ringBesieged, ringSiege, lineBehind, lineUnion, axisFront, standing, lineCut, corridor, spentNow };
}

export type FrontStrength = ReturnType<typeof frontStrength>;

/** Each side's whole strength in a war, for the game master: the members' power, split between the wars each fights. */
export function warStrength(state: Pick<GameState, "countries" | "wars" | "date">, war: Pick<War, "attackers" | "defenders">): { attackers: number; defenders: number } {
  return splitStrength(state, war);
}

/** A war's pace: the fronts barely moving, a grind of a few points a month, a breakthrough, or a pursuit with provinces falling in weeks. */
export type PacePhase = "stalemate" | "attrition" | "breakthrough" | "pursuit";
/** Why a front moves as it does, for the game master and the war panel. */
export type PaceReason = "odds" | "even" | "armour" | "air" | "command" | "terrain" | "collapse" | "weary" | "drones" | "home";

export interface WarPace {
  phase: PacePhase;
  /** The side that gains ground, if any does. */
  side: "attackers" | "defenders" | null;
  /** Its pace at its best sectors, points of a province of PACE_KM2 a month (about kilometres). */
  rate: number;
  /** Its strength against the enemy's there, as "n : 1". */
  odds: number;
  reasons: PaceReason[];
}

/** Points of a province of PACE_KM2 a month that set each phase. */
const PHASES: [PacePhase, number][] = [
  ["pursuit", 150],
  ["breakthrough", 40],
  ["attrition", 4],
];

/**
 * How one war's fronts move, read from the provinces the front runs through
 * and the sectors either side could break into: the side gaining ground at
 * its three best, the phase its pace makes, and the reasons, the strongest
 * first. Null for a war with no shared land front.
 */
export function warPace(state: StrengthState, index: Pick<MapIndex, "neighbors"> & Partial<Pick<MapIndex, "regions">>, war: War, strength: FrontStrength = frontStrength(state, index)): WarPace | null {
  const front = strength.fronts.get(war.id) ?? (war.truce ? warFront(state, index, war) : []);
  if (!front.length) return null;
  const sides = { attackers: war.attackers, defenders: war.defenders } as const;
  const sideOf = (tag: string) => (war.attackers.includes(tag) ? "attackers" : war.defenders.includes(tag) ? "defenders" : null);
  const best = { attackers: [] as { a: Advance; id: string }[], defenders: [] as { a: Advance; id: string }[] };
  for (const id of front) {
    const r = state.regions[id];
    const holder = sideOf(r.controller);
    if (!holder) continue;
    const enemy = holder === "attackers" ? "defenders" : "attackers";
    if (r.contested && sideOf(r.contested) === enemy) {
      best[enemy].push({ a: strength.advance(war, sides[enemy], sides[holder], id, false), id });
      best[holder].push({ a: strength.advance(war, sides[holder], sides[enemy], id, true), id });
    } else {
      // A sector the enemy could break into from its land next door.
      if ((index.neighbors[id] ?? []).some((n) => state.regions[n] && sideOf(state.regions[n].controller) === enemy)) best[enemy].push({ a: strength.advance(war, sides[enemy], sides[holder], id, false), id });
    }
  }
  const top = (list: { a: Advance; id: string }[]) => {
    const sorted = [...list].sort((x, y) => y.a.pace - x.a.pace).slice(0, 3);
    return { rate: sorted.length ? sorted.reduce((s, x) => s + x.a.pace, 0) / sorted.length : 0, list: sorted };
  };
  const a = top(best.attackers);
  const d = top(best.defenders);
  const lead = a.rate >= d.rate ? "attackers" : "defenders";
  const winner = lead === "attackers" ? a : d;
  const rate = winner.rate;
  const phase = PHASES.find(([, min]) => rate >= min)?.[0] ?? "stalemate";
  const mine = sides[lead];
  const theirs = sides[lead === "attackers" ? "defenders" : "attackers"];
  const ids = winner.list.map((x) => x.id);
  const odds = ids.length ? ids.reduce((s, id) => s + 2 ** strength.edge(war, mine, theirs, id), 0) / ids.length : 1;
  const reasons: PaceReason[] = [];
  const mob = strength.mobilityOf(war, mine);
  const other = strength.mobilityOf(war, theirs);
  if (phase === "stalemate" || phase === "attrition") {
    if (odds < 1.6) reasons.push("even");
    else if (ids.some((id) => state.regions[id] && theirs.includes(state.regions[id].owner))) reasons.push("home");
  } else if (odds >= 5) reasons.push("odds");
  if (mob.armour >= 0.5 && mob.edge - other.edge > 0.25) reasons.push("armour");
  if (mob.air >= 0.5 && mob.edge - other.edge > 0.25) reasons.push("air");
  if (mob.command >= 0.5 && mob.edge - other.edge > 0.25) reasons.push("command");
  const willOf = (side: readonly string[]) => Math.min(...side.map((t) => strength.means.will(t)));
  if (willOf(theirs) < BREAKING) reasons.push("collapse");
  const rough = ids.length ? ids.reduce((s, id) => s + going(index.regions?.[id]), 0) / ids.length : 1;
  if (rough < 0.6 && phase !== "pursuit") reasons.push("terrain");
  if (strength.tiredOf(war) < 0.75) reasons.push("weary");
  const drones = (side: readonly string[]) => side.reduce((s, t) => s + (state.countries[t]?.arsenal?.stock.drones?.n ?? 0), 0);
  if ((phase === "stalemate" || phase === "attrition") && drones(theirs) + drones(mine) > 0 && yearOf(state.date) >= 2014) reasons.push("drones");
  return { phase, side: rate >= PHASES[2][1] ? lead : null, rate: Math.round(rate), odds: Math.round(odds * 10) / 10, reasons: reasons.slice(0, 3) };
}

/** A war's pace in one line for the game master: "pace: pursuit by A – whole provinces fall within days or weeks (best sectors: a province in ~9 days; odds 18:1; overwhelming odds, tanks the enemy cannot stop)". */
export function paceLine(p: WarPace | null): string {
  if (!p) return "";
  const why: Record<PaceReason, string> = {
    odds: "overwhelming odds",
    even: "evenly matched",
    armour: "tanks the enemy cannot stop",
    air: "command of the air",
    command: "better command and doctrine",
    terrain: "rough ground",
    collapse: "the losing side's will breaking",
    weary: "a long war's weariness",
    drones: "drones and precision fires",
    home: "the defender on its own ground",
  };
  const by = p.side ? ` by ${p.side === "attackers" ? "A" : "D"}` : "";
  const reasons = p.reasons.length ? `; ${p.reasons.map((r) => why[r]).join(", ")}` : "";
  const scale: Record<PacePhase, string> = {
    stalemate: "the line barely moves",
    attrition: "a few points of a province a month",
    breakthrough: "tens of points a month, a province in weeks",
    pursuit: "whole provinces fall within days or weeks",
  };
  const speed = p.rate >= 100 ? `a province in ~${provinceDays(p.rate)} days, ~${p.rate} km a month` : `~${p.rate} points of a province, ~${p.rate} km, a month`;
  return `pace: ${p.phase}${by} – ${scale[p.phase]} (best sectors: ${speed}; odds ${p.odds}:1${reasons})`;
}

/** Days a province of PACE_KM2 takes to fall at a pace in points a month. */
export const provinceDays = (rate: number) => Math.max(2, Math.round(3000 / Math.max(1, rate)));

/**
 * How a side fights at a province this turn, by its formation there (engine/formations.ts): its posture, the doublings its
 * posture and its guns add to an attack, the share of the pace its attack makes, and how hard it clears a lodgement in its
 * own line. Without formations every side attacks wherever it can (OPEN).
 */
export interface Stance {
  posture: Posture;
  edge: number;
  pace: number;
  counter: number;
  /** It may probe a quiet line now and then: all but a formation falling back or told by the player to hold. */
  probes: boolean;
  /** Its limited offensive's aim (FieldUnit.aim): it takes no ground past it. */
  aim?: Record<string, number>;
}
export type Stances = (war: War, side: string[], id: string) => Stance;
export const OPEN: Stance = { posture: "offensive", edge: 0, pace: 1, counter: 1, probes: true };
const openStances: Stances = () => OPEN;

/** A formation as the fronts and the losses read it this turn (engine/formations.ts PlannedUnit). */
export interface FieldUnit {
  id: string;
  tag: string;
  sector: string[];
  posture: Posture;
  prep: number;
  /** The player told it its task. */
  ordered?: boolean;
  /** The order that set its posture came late, or was botched. */
  late?: boolean;
  botched?: boolean;
  /** Where it attacks when nothing of its sector is fought over yet. */
  target?: string;
  commander: { skill: number };
  /** Doublings a joint offensive or operation with allies adds to its attacks this turn (engine/joint.ts). */
  joint?: number;
  /** Thousands of soldiers in it, for how its side's soldiers, tanks and guns are massed (`mass`); its sector's provinces without it. */
  men?: number;
  /** A limited offensive's aim: the provinces it takes and the share of each it stops at, none elsewhere (engine/scenarios/efforts.ts EffortSeed.aim). */
  aim?: Record<string, number>;
}
/** The turn's formations by war. */
export type TurnUnits = Record<string, FieldUnit[]>;

/**
 * Finds a side's formation at a province: the one whose sector holds it (of the member holding or fighting in it first),
 * else the most forward of the side's formations next to it – the one an attack on an enemy province comes from.
 */
export function unitsAt(units: TurnUnits, state: Pick<GameState, "regions">, index: Pick<MapIndex, "neighbors">) {
  const byWar = new Map<string, Map<string, FieldUnit>>();
  for (const [war, list] of Object.entries(units)) {
    const map = new Map<string, FieldUnit>();
    for (const u of list) for (const id of u.sector) map.set(`${u.tag}|${id}`, u);
    byWar.set(war, map);
  }
  return (war: string, side: readonly string[], id: string): FieldUnit | undefined => {
    const map = byWar.get(war);
    if (!map) return undefined;
    const r = state.regions[id];
    for (const tag of [r?.controller, r?.contested, ...side]) {
      if (!tag || !side.includes(tag)) continue;
      const u = map.get(`${tag}|${id}`);
      if (u) return u;
    }
    let best: FieldUnit | undefined;
    for (const n of index.neighbors[id] ?? []) {
      for (const tag of side) {
        const u = map.get(`${tag}|${n}`);
        if (u && (!best || POSTURE_RANK[u.posture] > POSTURE_RANK[best.posture])) best = u;
      }
    }
    return best;
  };
}

/** How a formation's posture, guns, orders and allies make it fight (engine/doctrine.ts, engine/joint.ts); its commander's skill tells in its losses (engine/warLosses.ts). */
export function stanceOf(u: Pick<FieldUnit, "posture" | "prep" | "late" | "botched" | "ordered" | "joint" | "aim">): Stance {
  const guns = u.posture === "offensive" || u.posture === "assault" ? PREP_EDGE * (u.botched ? 0 : u.prep) : 0;
  const pace = POSTURE_PACE[u.posture] * (u.late ? LATE_SHARE : 1) * (u.botched ? BOTCHED_PACE : 1);
  const probes = u.posture !== "withdraw" && !(u.posture === "hold" && u.ordered);
  // Allies attacking together where their lines meet: the enemy cannot shift its reserves from one to the other.
  const allies = u.posture === "probe" || u.posture === "offensive" || u.posture === "assault" ? (u.joint ?? 0) : 0;
  return { posture: u.posture, edge: POSTURE_EDGE[u.posture] + guns + allies, pace, counter: COUNTER_PACE[u.posture], probes, ...(u.aim ? { aim: u.aim } : {}) };
}

/** The stances of the turn's formations; a side with no formation at a province (a war begun this turn) attacks wherever it can. */
export function stancesFrom(units: TurnUnits, state: Pick<GameState, "regions">, index: Pick<MapIndex, "neighbors">): Stances {
  const at = unitsAt(units, state, index);
  const memo = new Map<string, Stance>();
  return (war, side, id) => {
    const key = `${war.id}|${side.join("+")}|${id}`;
    let s = memo.get(key);
    if (!s) {
      const u = at(war.id, side, id);
      memo.set(key, (s = u ? stanceOf(u) : OPEN));
    }
    return s;
  };
}

/** A side falling back gives up this much of a province it holds where the enemy fights, and leaves a lodgement of its own outright. */
const WITHDRAWAL = 40;

/**
 * The engine's front moves for this turn, for the wars being fought before
 * it: none in a war the answer ends or pauses, none in provinces the answer
 * named. Each side fights by its `stances` (engine/formations.ts); `strength`,
 * when given, is the reading of the fronts already made for them. A war in
 * `parts` is fought that share of the turn: the days before a truce history
 * lays inside it (engine/foreign.ts historyTruceParts). A member in `joined`
 * (`war|tag`) entered the war inside the turn and fights on its own fronts
 * that share of the war's time, from its day (engine/outcome.ts turnWars).
 */
export function frontMoves(
  state: GameState,
  index: MapIndex,
  named: ReadonlySet<string>,
  ending: ReadonlySet<string> = new Set(),
  stances: Stances = openStances,
  given?: FrontStrength,
  parts?: ReadonlyMap<string, number>,
  joined?: ReadonlyMap<string, number>,
): FrontMove[] {
  const turnMonths = (STEP_YEARS[state.step] ?? 1 / 12) * 12;
  const game = state.seed ?? state.id;
  const dice = (key: string) => roll(game, state.turn, `front:${key}`);
  const strength = given ?? frontStrength(state, index);
  const { fronts, edge, means, advance, landing, theatreOf, tiredOf } = strength;
  const moves: FrontMove[] = [];
  const done = new Set<string>(named);
  // One fight a province a turn (PM's rule of 1 December 2026): a province on the fronts of several wars – Germany's of May
  // 1940 against Poland's allies, Denmark's, the Netherlands' and Belgium's with France – is struck once, by the first war
  // whose formations try it; a try that fails is not tried again in the next war with the same men.
  const tried = new Set<string>();
  /** The best reach any member of a side has at a province (engine/warMeans.ts). */
  const reachOf = (side: string[], other: string[], id: string) => Math.max(0.01, ...side.map((tag) => means.reach(tag, id, side, other)));
  /**
   * The share of a province a side fights for (War.goal), within the aim of its formation's limited offensive or its
   * staff's defensive land war there (`Stance.aim`) – its own side's land whatever the aim.
   */
  const goal = (w: War, side: string[], id: string) => {
    const g = goalAt(w, side, id, index.regions[id]);
    const aim = stances(w, side, id).aim;
    return aim && !side.includes(state.regions[id]?.owner ?? "") ? Math.min(g, aim[id] ?? 0) : g;
  };

  // The turn's fights start from the same morning: an attacker's main effort is not pre-empted by a side war's run-on – the
  // wars whose front holds land of an attacker's plan's axis fight first. Army Groups A and B crossed on the same 10 May
  // 1940, and the panzers through Luxembourg met the Meuse at Sedan, not a run from Liège (/Battle_of_France).
  const wars = fought(state);
  const axisFirst = wars.filter((w) => strength.axisFront(w));
  for (const war of [...axisFirst, ...wars.filter((w) => !axisFirst.includes(w))]) {
    if (ending.has(war.id)) continue;
    const part = parts?.get(war.id) ?? 1;
    if (part <= 0) continue;
    const months = turnMonths * part;
    const years = months / 12;
    const front = fronts.get(war.id) ?? [];
    const a = new Set(war.attackers);
    const d = new Set(war.defenders);
    const sideOf = (tag: string) => (a.has(tag) ? war.attackers : d.has(tag) ? war.defenders : null);
    // A member that entered the war inside the turn fights its share of the war's time (`joined`) where it holds the province
    // or strikes it from next door: France's front with Germany opens on 3 September 1939, Poland's ran from the 1st.
    const entrants = joined ? [...war.attackers, ...war.defenders].filter((t) => joined.has(`${war.id}|${t}`)) : [];
    const shareOf = (tag: string) => (entrants.length ? (joined!.get(`${war.id}|${tag}`) ?? 1) : 1);
    const partAt = (id: string, striker?: string): number => {
      if (!entrants.length) return 1;
      const r = state.regions[id];
      const mine = sideOf(r.controller);
      const by = striker ? [shareOf(striker)] : (index.neighbors[id] ?? []).flatMap((n) => {
        const c = state.regions[n]?.controller;
        const theirs = c ? sideOf(c) : null;
        return theirs && theirs !== mine ? [shareOf(c!)] : [];
      });
      if (!striker && r.contested) by.push(shareOf(r.contested));
      return Math.min(shareOf(r.controller), by.length ? Math.max(...by) : 1);
    };
    // Where the answer moved a theatre of this war's front, the game master leads it there: the rest of that theatre only drifts,
    // and it opens no new fights; the war's other theatres the engine still moves.
    const theatre = (id: string) => theatreOf(war, id) ?? 0;
    const ledTheatres = new Set(front.filter((id) => named.has(id)).map(theatre));
    const led = (id: string) => ledTheatres.has(theatre(id));
    const tired = tiredOf(war);
    // A nation's rising: the most its state's army clears of a province a month (COIN_PACE).
    const rising = state.civilWars?.find((c) => c.war === war.id && !c.end && c.fighters !== undefined);
    const coinCap = (id: string): number => {
      if (!rising) return Infinity;
      const sent = (state.countries[rising.of]?.economy?.troops ?? 0) * Math.min(0.5, Math.max(0.1, 0.1 + (rising.nation ?? 0)));
      const fighters = Math.max(0.1, state.countries[rising.rebels]?.economy?.troops ?? 0);
      const odds = Math.min(COIN_MAX, sent / (COIN_ODDS * fighters));
      return COIN_PACE * odds * (COIN_ROUGH.has(index.regions[id]?.terrain ?? "") ? ROUGH_COIN : 1);
    };
    const stateOf = (tag: string) => Boolean(rising) && tag === rising!.of;

    // The provinces the front runs through: the side holding part gains or yields by the balance there and the postures.
    for (const id of front) {
      if (done.has(id)) continue;
      const r = state.regions[id];
      const attacker = r.contested ? sideOf(r.contested) : null;
      const holding = sideOf(r.controller);
      if (!attacker || !holding || attacker === holding) continue;
      done.add(id);
      // Its time: the war's, or the part of it a member that entered inside the turn fought here (`partAt`).
      const here = months * partAt(id, r.contested!);
      if (here <= 0) continue;
      const scale = led(id) ? 0.5 : 1;
      const mine = stances(war, attacker, id);
      const theirs = stances(war, holding, id);
      let push: number;
      // A withdrawal gives up its share in a turn of a week or more; a shorter turn, its part of a week's.
      if (mine.posture === "withdraw") push = -WITHDRAWAL / Math.max(here, WEEK_MONTHS);
      else if (theirs.posture === "withdraw") push = WITHDRAWAL / Math.max(here, WEEK_MONTHS);
      else {
        const on = attacking(mine.posture) ? advance(war, attacker, holding, id, false, undefined, mine.edge) : null;
        // A lodgement held still keeps its ground unless the holder can clear it; one pressed forward gains what the balance allows.
        const counter = () => advance(war, holding, attacker, id, true).rate * theirs.counter;
        push = on && on.surplus > 0 ? on.rate * mine.pace : -counter();
        // The state's army against a rising's fighters gains no faster than a counterinsurgency does, either way round.
        if (stateOf(r.controller) && push < 0) push = -Math.min(-push, coinCap(id));
        else if (stateOf(r.contested!) && push > 0) push = Math.min(push, coinCap(id));
      }
      const gain = push * here * scale;
      // The dice's spread is ground too: more of a small province, less of a large one.
      const noise = (dice(id) - 0.5) * 2 * SPREAD * Math.sqrt(here) * scale * paceScale(index.regions[id]);
      let delta = gain + noise;
      // A front in a war being fought never stands entirely still: a point a turn, a week's point spread over a shorter one's.
      const least = turnFloor(1, here / 12);
      // A counterinsurgency clears a rising's ground steadily at its own pace: the dice's spread and the one-point floor are a front's.
      const clearing = stateOf(r.controller) && push < 0;
      if (clearing) delta = gain;
      else if (mine.posture === "hold") {
        // Hold means hold (PM's rule of 17 November): a lodgement whose side holds can lose ground but never gains it – no
        // noise and no floor in its favour – so it never falls into its holder's hands by drift.
        delta = Math.min(0, delta);
        if (delta < 0 && delta > -least) delta = -least;
      } else if (Math.abs(delta) < least) delta = delta < 0 || (delta === 0 && push < 0) ? -least : least;
      // No ground where the attacker's supply does not reach: a landing on one part of an island keeps to what its ships supply.
      if (delta > 0 && reachOf(attacker, holding, id) < NO_REACH) delta = 0;
      // Nor past its goal (War.goal): a side fighting for part of a province stops where it holds that part, and keeps it.
      const aim = goal(war, attacker, id);
      if (aim < 100 && delta > 0) delta = Math.min(delta, Math.max(0, aim - (r.held ?? DEFAULT_HELD)));
      // Nor past a ring fortress's open ground in one go, and at its ring only by the attack's own push against the forts, not
      // by the dice or a turn's least step: the ring falls to a siege (engine/scenarios/forts.ts FortLine.ring).
      // A ring whose works the attacker's siege guns outweigh falls to the siege in its days (`siege`, engine/scenarios/forts.ts
      // siegeDays) once the attack stands at it – in the time the turn has left after it got there – unless the attack is
      // driven back.
      const days = months * (365.25 / 12);
      const sieged = (ring: number, left: number, siege: number) => Math.min(ring + 1, ring * Math.min(1, (left * days) / siege) + (left * days >= siege ? 1 : 0));
      const now = r.held ?? DEFAULT_HELD;
      const open = strength.ringOpenTo(attacker, id);
      if (open !== undefined && delta > 0) {
        const left = now >= open ? (push >= 0 ? 1 : 0) : 1 - (open - now) / delta;
        delta = now < open ? Math.min(delta, open - now) : push > 0 ? Math.max(0, gain) : 0;
        if (left > 0 && push >= 0 && strength.ringBesieged(attacker, id)) delta = Math.max(delta, Math.max(0, open - now) + sieged(100 - open, left, strength.ringSiege(attacker, id)));
      } else if (open !== undefined && now >= open && push >= 0 && strength.ringBesieged(attacker, id)) delta = sieged(100 - open, 1, strength.ringSiege(attacker, id));
      // The same ring guards its builder's part once the province's majority has gone to the attacker (outcome.ts
      // settleMajority): the holder clears it to the ring, and past it only by its own push against the forts or a siege – Toul
      // never fell.
      const keep = strength.ringKeepFrom(holding, id);
      const ringKept = keep !== undefined && mine.posture !== "withdraw";
      if (ringKept) {
        const left = now <= keep ? (push <= 0 ? 1 : 0) : delta < 0 ? 1 - (now - keep) / -delta : 0;
        if (delta < 0) delta = now > keep ? Math.max(delta, keep - now) : push < 0 ? Math.min(0, gain) : 0;
        if (left > 0 && push <= 0 && strength.ringBesieged(holding, id, true)) delta = Math.min(delta, -(Math.max(0, now - keep) + sieged(keep, left, strength.ringSiege(holding, id, true))));
      }
      const after = (r.held ?? DEFAULT_HELD) + delta;
      // Its fraction of a point a turn goes by the dice, so a slow clearing is kept whole over the turns rather than rounded away.
      // So is a ring's, taken fort by fort.
      const share = clearing || ringKept ? Math.floor(after) + (dice(`${id}:coin`) < after - Math.floor(after) ? 1 : 0) : roundTurn(after, here / 12, dice(`${id}:round`));
      // A ring's garrison holds its ring to the last of it: its share is the fortress, not a foothold to be driven from – the
      // ring is the share above (engine/scenarios/forts.ts FortLine.ring), and below one point nothing of it is held.
      const out = ringKept ? RING_FLOOR : DRIVEN_OUT;
      if (share > FALLS) moves.push({ region: id, to: r.contested!, mode: "occupy" });
      else if (share < out) moves.push({ region: id, to: r.controller, mode: "occupy" });
      else moves.push({ region: id, to: r.contested!, mode: "contest", share, ...(share < DRIVEN_OUT ? { floor: out } : {}) });
    }

    // An attacker short of the means fights for limited aims: it breaks in only next to its own land.
    const limited = means.limited(war);
    const border = (id: string) => (index.neighbors[id] ?? []).some((n) => state.regions[n] && a.has(state.regions[n].owner) && a.has(state.regions[n].controller));
    // Provinces that fall this period, and to whom.
    const fallen = new Map(moves.filter((m) => m.mode === "occupy").map((m) => [m.region, m.to]));

    // Breakthroughs: where a side is stronger, it opens fights in the enemy's provinces next to its own, its strongest sectors first;
    // in a pursuit a province it overruns early in the period opens the way to the next, as far as the period's time allows.
    for (const [side, other] of [
      [war.attackers, war.defenders],
      [war.defenders, war.attackers],
    ]) {
      const mine = new Set(side);
      // Not into a province it does not fight for (War.goal).
      const allowed = (id: string) =>
        !done.has(id) && !led(id) && !state.regions[id].contested && other.includes(state.regions[id].controller) && (!limited || side !== war.attackers || border(id)) && goal(war, side, id) > 0;
      // Another war the side fights against the holder of a province, fought this period and not limited to its border: a
      // run-on may go on into that enemy's land (`frontMoves` run-on).
      const beyond = (id: string): Beyond | undefined => {
        const r = state.regions[id];
        if (done.has(id) || r.contested) return undefined;
        for (const w of fought(state)) {
          if (w.id === war.id || ending.has(w.id) || (parts?.get(w.id) ?? 1) <= 0) continue;
          const s2 = side.some((t) => w.attackers.includes(t)) ? w.attackers : side.some((t) => w.defenders.includes(t)) ? w.defenders : null;
          const o2 = s2 === w.attackers ? w.defenders : w.attackers;
          if (!s2 || !o2.includes(r.controller) || means.limited(w) || goal(w, s2, id) <= 0) continue;
          return { war: w, side: s2, other: o2 };
        }
        return undefined;
      };
      const ours = (n: string) => Boolean(state.regions[n]) && (fallen.has(n) ? mine.has(fallen.get(n)!) : mine.has(state.regions[n].controller));
      const nextTo = (id: string) => (index.neighbors[id] ?? []).some(ours);
      const sectors = front
        // Only where the side's formation there attacks, and its supply reaches.
        .filter((id) => allowed(id) && nextTo(id) && reachOf(side, other, id) >= NO_REACH)
        .map((id) => {
          const stance = stances(war, side, id);
          // A line its holder abandons is walked into.
          const yielding = stances(war, other, id).posture === "withdraw" ? 1 : 0;
          // The war's time, or the part of it an entrant fought here (`partAt`); `full`, the time its run began with.
          const time = months * partAt(id);
          return { id, stance, adv: attacking(stance.posture) ? advance(war, side, other, id, false, undefined, stance.edge + yielding) : null, time, full: time, hops: 0, depth: 0, hold: 1, reach: reachOf(side, other, id), root: id, cross: undefined as Beyond | undefined };
        })
        .flatMap((s) => (s.adv && s.adv.surplus > 0.15 && s.time > 0 ? [{ ...s, adv: s.adv }] : []))
        .sort((x, y) => y.adv.pace - x.adv.pace || y.adv.surplus - x.adv.surplus);
      if (!sectors.length) continue;
      // Each front the war's sectors stand on has its limit (theatres), by the tempo of its fastest sector: the sectors come
      // fastest first.
      const theatre = theatres(front, index.neighbors);
      // A month's worth: at least one a turn of a month or more; a turn shorter than a month gets its part of a month's and no whole
      // one of its own, so a month of weekly turns opens what one monthly turn does (the last one by the dice, below).
      const monthlyAt = (tempo: number) => Math.min(MAX_BREAKS_MONTH, BREAKS_MONTH + 9 * tempo + PURSUIT_BREAKS * Math.max(0, tempo - 0.5));
      const sub = months < 1 - 1e-9;
      const breaks = (m: number, monthly: number) => (m < 1 - 1e-9 ? m * monthly : Math.max(1, Math.round(m * monthly)));
      // A sector's chance to break through, a month's worth before its stance.
      const perMonth = (s: (typeof sectors)[number]) => 0.5 * (s.adv.surplus - 0.15) * going(index.regions[s.id]) * tired + s.adv.pace / 80;
      const weight = (id: string) => {
        const k = paceScale(index.regions[id]);
        return Math.max(LEAST_BREAK, 1 / (k * k));
      };
      // A turn shorter than a week: each sector's chance is the turn's own, thinned so that a week of such turns opens no more
      // than a week's turn may – its front's odds this turn against the turn's part of the front's week limit – and one turn may
      // open a week's limit by the dice (engine/turnTime.ts).
      const short = shortTurn(years);
      const limits = new Map<number, number>();
      for (const s of sectors) {
        const t = theatre.get(s.id) ?? -1;
        if (!limits.has(t)) limits.set(t, breaks(short ? WEEK_MONTHS : months, monthlyAt(s.adv.pace / (s.adv.pace + 60))));
      }
      // The chance a blow breaks the line it strikes in `m` months for all the dice's cap: the odds of the line holding fall
      // away as the break takes hours of the days given – 946,000 men against Luxembourg's 14,000.
      const sureIn = (s: (typeof sectors)[number], m: number) => 1 - Math.exp(-m / Math.max(1e-9, (FALLS - 6) / Math.max(1e-9, ADVANCING * s.adv.rate)));
      // Each front's share in a short turn (above): one share for every sector of the war cut Liège's chance in August 1914 to a
      // seventh of a week's, the West African bush's odds counted against the Meuse's limit. Shares by the week's order instead
      // (the fastest sectors first, as a week's turn takes them, each with the room the sectors ahead leave) gave a September
      // 1939 week of day turns 7% more ground than its week's turn over six seeds, against 1.4% by the front's one share: the
      // week's run-ons spend its limit too, and that order does not see them. The odds are the turn's, not the week's: a blow that
      // is all but sure to break through in a week (`sureIn`, 97% at Pomerania on 1 September 1939) has 40% in a day, not a
      // seventh, and week odds let each day open some 2.3 times its part of the week's limit.
      const odds = new Map<number, number>();
      if (short) {
        for (const s of sectors) {
          const t = theatre.get(s.id) ?? -1;
          odds.set(t, (odds.get(t) ?? 0) + Math.max(monthChance(perMonth(s) * s.stance.pace, s.time), sureIn(s, s.time)) * weight(s.id));
        }
      }
      // What each front has opened this turn; a run on counts on the front of the sector it broke through.
      const spent = new Map<number, number>();
      const queue = [...sectors];
      while (queue.length) {
        const s = queue.shift()!;
        const t = theatre.get(s.root) ?? -1;
        const limit = limits.get(t) ?? 0;
        const broken = spent.get(t) ?? 0;
        if (broken >= limit) continue;
        const turnLimit = limit * (months / WEEK_MONTHS);
        const thin = short && (odds.get(t) ?? 0) > turnLimit ? turnLimit / odds.get(t)! : 1;
        if (done.has(s.id) || tried.has(`${s.id}|${s.hops}`)) continue;
        tried.add(`${s.id}|${s.hops}`);
        const go = going(index.regions[s.id]);
        const k = paceScale(index.regions[s.id]);
        const surplus = s.adv.surplus - 0.15;
        // A probe tries less often and gets less far, an all-out assault more. A sector's first try is a month's chance, spread over
        // the month's turns below a month (engine/turnTime.ts monthChance); a run on from a province overrun, by the turn's time left.
        const p = perMonth(s) * s.stance.pace;
        // However the dice cap a month's chance, a blow that breaks the line in a small part of the time it has breaks it (`sureIn`).
        const sure = sureIn(s, s.time);
        const chance = Math.max(s.hops ? Math.min(0.95, s.time * p) : monthChance(p, s.time), sure) * thin;
        if (dice(`${war.id}:${s.id}:break${s.hops ? `:${s.hops}` : ""}`) >= chance) continue;
        // Below a month, a breakthrough the turn's part of a month's has no room left for comes by the dice, as far as the room goes:
        // a month of short turns opens a month's worth on the average, not one more each turn.
        if (sub && broken + weight(s.id) > limit && dice(`${war.id}:${s.id}:room`) >= (limit - broken) / weight(s.id)) {
          spent.set(t, limit);
          continue;
        }
        // A breakthrough counts the land it opens: a province of PACE_KM2 is one, a smaller one less.
        spent.set(t, broken + weight(s.id));
        done.add(s.id);
        // The member next to the province carries the attack.
        // Into another enemy's land, a member at war with it.
        const carriers = s.cross ? side.filter((tag) => s.cross!.side.includes(tag)) : side;
        const by = carriers.find((tag) => (index.neighbors[s.id] ?? []).some((n) => (fallen.get(n) ?? state.regions[n]?.controller) === tag)) ?? carriers[0];
        const opening = (6 + 4 * surplus * go) * k;
        const speed = ADVANCING * s.stance.pace;
        const gained = (6 + 4 * surplus * go) * k + ADVANCING * s.adv.rate * s.time * s.stance.pace;
        // The months the blow takes to hold `x`% of a ring fortress's province, at the rate it gains by: to half of it at the
        // blow's, and past half, where its side holds the province (outcome.ts settleMajority), clearing the rest at a holder's.
        // Weekly turns hand the province over at a week's end and clear the rest the next; a month's blow at a ring reaches it
        // as they do, and has the time they have for the siege (PM, 12 December 2026: a front's outcome must not depend on the
        // turn's length). Elsewhere a blow past half keeps the blow's rate: a holder's is slower in a war of movement – May
        // 1940 and Korea 1950 went slower with it.
        const half = Math.max(50, opening);
        const toHalf = (half - opening) / Math.max(1e-9, speed * s.adv.rate);
        const timeTo = (x: number) => {
          if (x <= half) return Math.max(0, x - opening) / Math.max(1e-9, speed * s.adv.rate);
          const held = speed * (s.cross ? advance(s.cross.war, s.cross.side, s.cross.other, s.id, true) : advance(war, side, other, s.id, true)).rate;
          return toHalf + (x - half) / Math.max(1e-9, held);
        };
        // A side fighting for part of a province takes no more of it than that part (War.goal).
        const aim = s.cross ? goal(s.cross.war, s.cross.side, s.id) : goal(war, side, s.id);
        // A ring fortress is not overrun: the blow takes the open ground around it and the ring is left to a siege
        // (engine/scenarios/forts.ts FortLine.ring).
        if (gained > FALLS + 5 && aim > FALLS && strength.ringOpenTo(s.cross ? s.cross.side : side, s.id) === undefined) {
          // Overrun: the province falls, and what is left of the period carries the advance on.
          moves.push({ region: s.id, to: by, mode: "occupy" });
          fallen.set(s.id, by);
          // The province takes the time to cross it at the breach's run (`runRate`: the dash, then the sustained run), its
          // ground slowing the march (`march`),
          // or the fight's time as far as a line there holds (`hold`: the share of the carried edge the line took, all of it
          // at the line first struck): Panzergruppe Kleist crossed the Ardennes on four roads, met the Meuse on the evening
          // of 12 May 1940 and was over at Sedan on the 13th (K.-H. Frieser, The Blitzkrieg Legend, 2005); the Liège front
          // broke on 10–11 May and the German Sixth Army met the Dyle on the 14th (en.wikipedia.org/wiki/Battle_of_Gembloux).
          const left = s.time - Math.max((s.hold * (FALLS - 6)) / Math.max(1, ADVANCING * s.adv.rate), depthIn(index.regions[s.id]) / (runRate(yearOf(state.date), s.full - s.time) * march(index.regions[s.id])));
          // No further than an army runs on from its breach in a month (`pursuitDepth`), a shorter turn its part of it (the next
          // week's turn runs on from where this one stopped).
          const depth = s.depth + depthIn(index.regions[s.id]);
          if (left <= 0.05 || depth >= pursuitDepth(yearOf(state.date)) * Math.min(1, s.full) - 1e-9) continue;
          // An axis spent this turn stops its breach's run (`spentNow`).
          if (strength.spentNow(side, s.root, ours)) continue;
          for (const n of index.neighbors[s.id] ?? []) {
            if (!state.regions[n] || queue.some((q) => q.id === n)) continue;
            // Into the land of another enemy the side is at war with as well: Luxembourg, Belgium and the Netherlands were invaded on
            // one morning in May 1940, three wars and one campaign.
            const cross = allowed(n) ? undefined : beyond(n);
            if (!cross && !allowed(n)) continue;
            // Not into another war's front: that war's own fight takes it this turn, with the army massed against it there –
            // breaking the Dutch at Maastricht on 10 May 1940 broke neither the Belgians on the Albert Canal nor the way through
            // Luxembourg, where Army Group A's own mass went in (en.wikipedia.org/wiki/Battle_of_France, oldid 1388026380).
            if (cross && (strength.fronts.get(cross.war.id) ?? []).includes(n)) continue;
            // Along the plan's axis from a breach on it (`corridor`).
            if (!strength.corridor(side, s.root, n, ours)) continue;
            // Not into land beyond its reach (an army far from home, across the sea): there the run stops. Over land from ground
            // it overran this turn the run brings its supply forward on that ground, as far as it reached there: the turn-start map
            // links nothing past LINK_HOPS (engine/warMeans.ts) into the enemy's land, and the next turn reads reach from the map
            // again. Its bound is the sustained run with its supply (`pursuitDepth`, anchored at Yelnya) and the plan's axis.
            const reachHere = s.reach;
            const reachThere = Math.max(reachOf(side, other, n), reachHere);
            if (reachThere < NO_REACH) continue;
            // The advance runs on at the edge it broke through with, less for the ground it runs further from supply and from home,
            // and for the line behind the breach by the time it gets there: the enemy's men posted there and its reserves come too late.
            // In another enemy's land its own line there stands in the way, against what held the breach.
            const line = strength.lineUnion(cross ? cross.side : side, s.root, n, (s.full - left) * (365.25 / 12));
            const late = strength.lineCut(war, side, other, s.root, s.adv.edge, line);
            const base = s.adv.edge + 1.5 * Math.log2(SUPPLY) * depthIn(index.regions[n]) + Math.min(0, Math.log2(reachThere / reachHere)) - late;
            const adv = cross ? advance(cross.war, cross.side, cross.other, n, false, base) : advance(war, side, other, n, false, base);
            if (adv.surplus > 0.15) queue.push({ id: n, stance: s.stance, adv, time: left, full: s.full, hops: s.hops + 1, depth, reach: reachThere, hold: Math.min(1, late / Math.max(1e-9, s.adv.edge)), root: s.root, cross: cross ?? s.cross });
          }
          queue.sort((x, y) => y.adv.pace - x.adv.pace);
        } else {
          // At a ring fortress the blow takes the open ground around it, and a ring the besieger's guns outweigh falls to the
          // siege in the time the blow has left once it stands there – Liège: across the border on 4 August, between the
          // forts on the 7th, the last fort taken on the 16th (engine/scenarios/forts.ts siegeDays).
          const ringBy = s.cross ? s.cross.side : side;
          const open = strength.ringOpenTo(ringBy, s.id);
          if (open !== undefined && aim > FALLS && gained >= open && strength.ringBesieged(ringBy, s.id)) {
            const days = Math.max(0, s.time - timeTo(open)) * (365.25 / 12);
            const siege = strength.ringSiege(ringBy, s.id);
            if (days >= siege) {
              moves.push({ region: s.id, to: by, mode: "occupy" });
              fallen.set(s.id, by);
            } else moves.push({ region: s.id, to: by, mode: "contest", share: Math.round(Math.min(FALLS, open + ((100 - open) * days) / siege)) });
            continue;
          }
          const share = Math.round(Math.max(DRIVEN_OUT + 1, Math.min(MAX_OPENING, open ?? MAX_OPENING, gained, aim)));
          moves.push({ region: s.id, to: by, mode: "contest", share });
        }
      }
    }

    // A theatre with no fighting anywhere along it: the side that started the war probes its best sector there now and then.
    for (const t of new Set(front.map(theatre))) {
      if (ledTheatres.has(t)) continue;
      const part = front.filter((id) => theatre(id) === t);
      if (part.some((id) => state.regions[id].contested) || moves.some((m) => part.includes(m.region))) continue;
      const probe = part
        .filter((id) => !done.has(id) && d.has(state.regions[id].controller) && (index.neighbors[id] ?? []).some((n) => a.has(state.regions[n]?.controller ?? "")))
        .filter((id) => (!limited || border(id)) && goal(war, war.attackers, id) > 0 && stances(war, war.attackers, id).probes && reachOf(war.attackers, war.defenders, id) >= NO_REACH)
        .map((id) => ({ id, e: edge(war, war.attackers, war.defenders, id) }))
        .sort((x, y) => y.e - x.e)[0];
      if (probe && probe.e > -1 && dice(`${war.id}:probe${t > 1 ? `:${t}` : ""}`) < monthChance(0.4, months * partAt(probe.id), 0.9)) {
        done.add(probe.id);
        const by = war.attackers.find((tag) => (index.neighbors[probe.id] ?? []).some((n) => state.regions[n]?.controller === tag)) ?? war.attackers[0];
        moves.push({ region: probe.id, to: by, mode: "contest", share: Math.round(Math.max(DRIVEN_OUT + 1, Math.min(MAX_OPENING / 2, 8 * going(index.regions[probe.id]) * paceScale(index.regions[probe.id])))) });
      }
    }

    // Landings: an island in the enemy's hands, or a stretch of its coast that no land of the side touches, where what a
    // side's ships can land and keep there beats the garrison by a clear margin, sees a beachhead now and then – one a war a
    // period at most. A mainland coast the land front does not reach is a landing's as an island is: Japan landed at Kota
    // Bharu and Singora on 8 December 1941 with a land front in China, the Allies in Normandy on 6 June 1944, the United
    // Nations at Inchon on 15 September 1950; Germany took Norway from the sea and the air on 9 April 1940
    // (en.wikipedia.org/wiki/Operation_Weserübung). Limited aims do not stop a landing: what decided the war read the same
    // means, and each landing still needs the lift to beat the garrison (`landing`).
    for (const [side, other] of [
      [war.attackers, war.defenders],
      [war.defenders, war.attackers],
    ]) {
      const best = islandTargets(state, index, side, other, means, 8, true)
        // Not where its supply does not reach, as any other ground (a far power's beachhead at a reach of 0.13 froze where it landed).
        // Nor without command of the sea there, by day under the air that covers it, or the surprise of a war's first days
        // (`commandsAt`): Germany went into Norway on 9 April 1940 against a stronger Royal Navy under the Luftwaffe, and the
        // seaborne echelons for Crete were turned back by night in May 1941 (en.wikipedia.org/wiki/Battle_of_Crete). Nor at a
        // coast its army reaches by land this turn, beside ground taken in it: that is fought by land, as Antwerp was in 1914.
        .filter(
          (id) =>
            !done.has(id) &&
            !(islandOf(index, id) ?? []).some((x) => named.has(x)) &&
            reachOf(side, other, id) >= NO_REACH &&
            goal(war, side, id) > 0 &&
            strength.commandsAt(side, other, id) &&
            (islandOf(index, id) || !(index.neighbors[id] ?? []).some((x) => done.has(x) && !named.has(x))),
        )
        .map((id) => ({ id, adv: landing(war, side, other, id) }))
        .filter((s) => s.adv.surplus > LANDING_MARGIN)
        .sort((x, y) => y.adv.surplus - x.adv.surplus || x.id.localeCompare(y.id))[0];
      if (!best) continue;
      const go = going(index.regions[best.id]);
      const surplus = best.adv.surplus - LANDING_MARGIN;
      // The member that can land the most carries it, from the day it is at war (`partAt`).
      const by = [...side].sort((x, y) => means.lift(y, best.id, side, other) - means.lift(x, best.id, side, other) || x.localeCompare(y))[0];
      if (dice(`${war.id}:${best.id}:landing`) >= monthChance(0.4 * surplus * go * tired + best.adv.pace / 120, months * partAt(best.id, by), 0.9)) continue;
      done.add(best.id);
      moves.push({ region: best.id, to: by, mode: "contest", share: Math.round(Math.max(DRIVEN_OUT + 1, Math.min(MAX_OPENING / 2, (6 + 4 * surplus * go) * paceScale(index.regions[best.id])))) });
      break;
    }
  }
  return moves;
}

/** The surplus a landing needs over the defender's edge before the engine makes it: a landing is a risk taken only with a clear margin. */
const LANDING_MARGIN = 0.3;

/** Kilometres in a degree of latitude, on distanceKm's globe. */
const LAT_KM = (6371 * Math.PI) / 180;

/**
 * The islands a side could land on in a war: the enemy's coastal provinces on
 * an island where its side holds nothing, not fought over yet, that one of
 * its members can reach across the sea (engine/warMeans.ts lift) or a
 * narrow strait; those it can land the most on first, at most `limit`. With
 * `coast` (a war with no land front), any coastal province of the enemy's
 * that no land of the side touches, on an island or not.
 */
export function islandTargets(state: Pick<GameState, "regions">, index: Pick<MapIndex, "neighbors" | "regions"> & Partial<Pick<MapIndex, "coasts" | "sea">>, side: string[], other: string[], means: Pick<FrontMeans, "lift">, limit = 8, coast = false): string[] {
  const mine = new Set(side);
  // The side's own shores, to keep to the islands a landing could cross to at all (LANDING_KM): first centre to centre less
  // the islands' breadth, then by the course a fleet sails (seaRouteKm) – Corsica lies some 4,500 km from Germany's North
  // Sea ports round Iberia, not 1,200 across France.
  const ports: string[] = [];
  for (const id in state.regions) if (mine.has(state.regions[id].controller) && index.regions[id]?.coastal && index.regions[id].at) ports.push(id);
  const shores = ports.map((id) => index.regions[id].at!);
  if (!shores.length) return [];
  const near: { id: string; km: number }[] = [];
  for (const id in state.regions) {
    const r = state.regions[id];
    const p = index.regions[id];
    if (r.contested || !other.includes(r.controller) || !p?.coastal || !p.at) continue;
    const ours = (x: string) => mine.has(state.regions[x]?.controller ?? "") || (state.regions[x]?.contested !== undefined && mine.has(state.regions[x].contested!));
    const island = islandOf(index, id);
    if (island ? island.some(ours) : !coast || (index.neighbors[id] ?? []).some(ours)) continue;
    let km = Infinity;
    for (const at of shores) {
      // A shore farther north or south than the nearest so far is farther away whatever its longitude.
      if (Math.abs(at[1] - p.at[1]) * LAT_KM > km) continue;
      km = Math.min(km, distanceKm(p.at, at));
    }
    if (km - Math.sqrt(Math.max(1, p.area) / Math.PI) <= LANDING_KM) near.push({ id, km });
  }
  const out: { id: string; cap: number }[] = [];
  for (const { id } of near.sort((x, y) => x.km - y.km || x.id.localeCompare(y.id)).slice(0, 3 * limit)) {
    if (index.sea && !(seaRouteKm(index as MapIndex, ports, id) <= LANDING_KM)) continue;
    // Across a narrow strait (Hainan from the mainland) its troops cross as if by land: the lift is no bound there.
    const cap = Math.max(0, ...side.map((tag) => means.lift(tag, id, side, other)));
    if (cap > 0) out.push({ id, cap });
  }
  return out
    .sort((x, y) => y.cap - x.cap || x.id.localeCompare(y.id))
    .slice(0, limit)
    .map((x) => x.id);
}
