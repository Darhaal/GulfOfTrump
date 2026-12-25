import { describeAid, reviewAid } from "./aid";
import { describeMediation, mediate } from "./mediation";
import { keeps, leaveLand, leftLand } from "./movements";
import { fightsBeside, landOwners } from "./occupation";
import { addYears, lostShares, yearsBetween } from "./abroad";
import { alarmOf, answerAggression, calledToArms, describeAggression, growWorldBody, lapseSanctions, noteAggression, type Fresh } from "./aggression";
import { claimsOf } from "./annals";
import { armisticeClaims, landNamed, takeAcross, type LandMoved } from "./armisticeClaims";
import { combatPower } from "./arsenal";
import { hasBomb, nuclearShield } from "./atom";
import { NUCLEAR_PEACE, nuclearUsedIn } from "./nuclear";
import { addStep, turnDays, turnDaysTo, yearOf } from "./calendar";
import { TRADE_YEARS_MIN, tradeYearsMax } from "./treatyTerms";
import { roll } from "./dice";
import { STEP_YEARS, formatMoney, homeIncomes } from "./economy";
import { relationsOf } from "./envoys";
import { byEra } from "./era";
import { civilPeace, freezeCivilWar, partitionTakes, reunionTakes } from "./civilWar";
import { colonialOf, ownShares } from "./colonialLand";
import { acrossArmistice, armisticeLand, atWarNow, endWar, goesBack } from "./foreign";
import { liveGarrisons, withGarrisonContacts } from "./garrisons";
import { governs } from "./governs";
import { historyCeasefire, leaveWar, offerBeside } from "./warEnd";
import { saysName } from "./warOrders";
import { applyIncidents, castIncidents, describeIncidents, incidentParties, WAR_PLANS, type Incident, type Relevance } from "./incidents";
import { countryName } from "./names";
import { isNeutral, NEUTRAL_TARGET, onItsSoil } from "./neutrality";
import { easePlans } from "./plan";
import { acceptChance, acuteQueues, enactPeaceful, endProgrammes, isPeaceful, openPeaceful, PEACEFUL_ACTION, PEACEFUL_LADDER, peacefulRates, peacefulWhat, settlePeaceful } from "./policies";
import { actorsOf, addTension, aimedOf, aimsAt, allied, alliesOf, areaOf, bindsAgainst, closeAllies, easeTies, enemiesOf, freeHand, freshCourse, goodwillOf, greatPowers, incidentsFromEvents, isClientBond, isMilitary, isOpen, isPact, landContacts, landNeighbours, learnFromTurn, NEW_REGIME, newGovernments, occupiedBy, pactBrake, pacted, plannerHolders, powers, refreshCourses, remember, sharedBlocs, tieOf, warBetween } from "./relations";
import { declareIndependence } from "./provisional";
import { intentionsOf, type IntentionSeeds, type PlanSeed } from "./scenarios/intentions";
import { NATIONAL_SEEDS } from "./scenarios/movements";
import { AREAS } from "./scenarios/treaties/shared";
import { getScenario } from "./scenarios";
import { startTies } from "./scenarios/ties";
import { silentTaker } from "./silentTerms";
import { homeFront } from "./politics";
import { backingOf, becauseEn, brakesOf, deterrence, enteredBalance, ERA_BRINK, growthBecause, guarantee, homeBecause, homeEnd, homeIn, lensOf, mediatorOf, originOf, pickFade, spursOf, standoffOf, type Lens, type Standoff } from "./standoffs";
import { en, same } from "./text";
import { countryCentres, distanceKm } from "./trade";
import { STRATEGIC_KINDS } from "./types";
import type { Aim, Alliance, AppliedChange, Because, GameEvent, GameMode, GameState, Localized, MapIndex, MapRegion, Plan, PlanEnd, PlanKind, PlanStage, RegimeKind, Scenario, ScenarioId, TreatyArea, War } from "./types";
import { keepsOut, wantedStill, warWill } from "./strategyRules";
import { COMMIT_RATIO } from "./fronts";
import { goalAt, goalHeld, onTheLine } from "./warGoal";
import { attackMeans, attackReach, BROKEN, cannotFightOn, hopeOf, LIMITED, readState, regimeOf, willToFight, type Reading } from "./warMeans";

/**
 * Countries with intentions. Every government that matters keeps plans that
 * take several turns — a war, entering a war under way, founding or joining a
 * bloc, leaving one, seeking peace — and each grows stage by stage. A war
 * plan is a crisis between two states (engine/standoffs.ts): an incident,
 * escalation, preparation, a decision at the brink, and the outcome. A plan
 * can also fade (a compromise, a mediator, a deterrent ally) or fail (allies
 * refuse, protests at home, the government falls). The engine moves them by
 * seeded dice from the state before the turn, so the server that writes the
 * prompt and the browser that applies the answer agree, and a reload rolls
 * nothing again. The game master is told the stages reached and tells them;
 * a war or military bloc among other governments comes only from a plan that reached action, and
 * one the answer leaves out the engine carries out itself.
 */

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Live strategic plans at once, besides allies called by a treaty; peaceful plans are capped by country (engine/policies.ts). */
export const MAX_LIVE = 16;
/** Ended plans stay this many turns, for the panel. */
const KEEP_ENDED = 4;
/** A strategic plan: war, a war entered, a bloc, leaving one, peace. */
export const isStrategic = (p: Pick<Plan, "kind">) => STRATEGIC_KINDS.includes(p.kind);
/** New war plans a year for a government with a motive, before its appetite, reach and means. */
const ERA_WAR: Record<ScenarioId, number> = { "1914": 0.35, "1933": 0.4, "1939": 0.45, "1950": 0.25, "1957": 0.25, "1964": 0.25, "1973": 0.22, "1979": 0.22, "1991": 0.15, "1999": 0.12, "2014": 0.12, "2022": 0.15 };
/** The shortest mobilisation of each era, years. */
const MOBILISE: Record<ScenarioId, number> = { "1914": 0.04, "1933": 0.06, "1939": 0.08, "1950": 0.08, "1957": 0.08, "1964": 0.08, "1973": 0.1, "1979": 0.12, "1991": 0.16, "1999": 0.16, "2014": 0.16, "2022": 0.16 };

/** The stages each kind of plan climbs. A war plan is a crisis: incident, escalation (tension), mobilisation, the decision at the brink, war. */
const LADDER: Record<PlanKind, PlanStage[]> = {
  war: ["incident", "tension", "preparation", "decision", "action"],
  bloc: ["tension", "decision", "preparation", "action"],
  join: ["tension", "decision", "preparation", "action"],
  leave: ["decision", "action"],
  peace: ["decision", "action"],
  ...PEACEFUL_LADDER,
};

/** The stages a kind of plan climbs, for the panel's step bar. */
export const planLadder = (kind: PlanKind): PlanStage[] => LADDER[kind];

const nextStage = (p: Pick<Plan, "kind" | "stage">): PlanStage => {
  const ladder = LADDER[p.kind];
  const i = ladder.indexOf(p.stage);
  return ladder[Math.min(ladder.length - 1, i + 1)];
};

/** How an end reads: a compromise, a mediator's way back, a deterrent ally or a target gone fades a plan, the rest fail it; a plan overtaken by events is simply done. */
const howFor = (why: PlanEnd): "done" | "failed" | "faded" =>
  why === "carried-out" || why === "overtaken" ? "done" : why === "compromise" || why === "target-gone" || why === "mediation" || why === "deterred" ? "faded" : "failed";

/**
 * The stage the world can see. A crisis is in the open at every step – the
 * decision at the brink comes after the troops have massed, with an
 * ultimatum; any other plan's decision is secret, so a bloc plan still shows
 * as tension and the rest not at all.
 */
export function shownStage(p: Pick<Plan, "kind" | "stage">): PlanStage | null {
  if (p.stage !== "decision" || p.kind === "war") return p.stage;
  return p.kind === "bloc" ? "tension" : null;
}

/**
 * The game master's choice on a plan this period (engine/decisions.ts), in place of the engine's dice: a war, a bloc or a
 * going into a war carried on ("go"), dropped ("stand-down") or kept at the brink ("hold"); a peace asked for or not
 * ("seek-peace", "fight-on"), and once asked, agreed to or refused ("accept", "refuse").
 */
export type PlanChoice = "go" | "stand-down" | "hold" | "seek-peace" | "fight-on" | "accept" | "refuse";

/** What one plan does in the coming period. */
export interface PlanMove {
  plan: string;
  /** The stages it reaches, in order, with the day each is reached and, for a crisis, what drove it there. */
  passed: { stage: PlanStage; date: string; because?: Because }[];
  /** Where it stands at the end of the period. */
  stage: PlanStage;
  /** It ends this period, and the reason the news gives. */
  end?: { how: "done" | "failed" | "faded"; why: PlanEnd; date: string; because?: Because };
  /** Partners that refused to take part when asked, on entering preparation. */
  refused?: string[];
  /** A peace plan at action: whether the enemy agrees; unknown when the enemy is the player, whose orders decide. */
  accepted?: boolean;
  /** A peace plan at action: the chance the enemy agrees that the dice rolled against (peaceChance), whatever the choice. */
  chance?: number;
  /**
   * A war plan getting ready or at the brink, when castPlans is asked for it (`brink`): the balance it weighs at the brink
   * (standoffs.ts standoffOf ratio), its means of attack (warMeans.ts attackMeans factor) and the odds they make, as the
   * period's first day reads them – the dice's own figures, for the briefing.
   */
  brink?: Brink;
  /** The day it reaches action. */
  acts?: string;
  /** The day its next stage passes on, past the period's end: the dice passed it, its pace has not (Plan.paced). */
  paced?: string;
}

/** A war plan's figures at the brink (crisisRates): the balance of the sides, the planner's means of attack, and the odds, their product. */
export interface Brink {
  ratio: number;
  means: number;
  odds: number;
}

interface World {
  state: GameState;
  power: Map<string, number>;
  holders: Set<string>;
  /** What crises read off the world, indexed once (engine/standoffs.ts). */
  lens?: Lens;
  /** Who holds whose land, read once when a peace first asks (relations.ts occupiedBy). */
  occupied?: () => Map<string, Map<string, number>>;
  /** The map's neighbours, where the caller has them, and the land contacts read off them once (relations.ts landContacts). */
  neighbors?: Record<string, string[]> | null;
  contacts?: Set<string>;
}

/** occupiedBy, read once on first use. */
function lazyOccupied(state: GameState): () => Map<string, Map<string, number>> {
  let held: Map<string, Map<string, number>> | undefined;
  return () => (held ??= occupiedBy(state));
}

const strength = (w: World, tag: string) => w.power.get(tag) ?? 0;

/**
 * The anti-communist halves of divided nations, whom the ruling parties of the other camp do not recognise nor they
 * them: the government of the other China in a Soviet treaty, or a communist Vietnam allied to Taipei, make no sense.
 */
const DIVIDED: Record<string, string> = { taiwan: "china", "south-korea": "north-korea", "west-germany": "east-germany", "south-vietnam": "north-vietnam" };

/** Two governments that will be partners in no bloc: rival claimants of one nation, or a ruling party and the other camp's half of a divided nation. */
export function estranged(state: Pick<GameState, "countries">, a: string, b: string): boolean {
  if (DIVIDED[a] === b || DIVIDED[b] === a) return true;
  const party = (t: string) => state.countries[t]?.domestic?.regime === "party" && !(t in DIVIDED);
  return (a in DIVIDED && party(b)) || (b in DIVIDED && party(a));
}

/** Whether a province's centre lies in a treaty's area. */
export function inArea(area: TreatyArea, at: [number, number]): boolean {
  return AREAS[area].some(([w, s, e, n]) => at[0] >= w && at[0] <= e && at[1] >= s && at[1] <= n);
}

/** How far from a country's home its land is still home to a treaty without an area: farther lies an overseas possession (the Falklands, Goa). */
const HOME_KM = 4500;
/** How far a guardian's army goes over land to a war: about a closeness of 45 (engine/relations.ts), beyond it only ships take it. */
const REACH_KM = 2250;
const lensIn = (w: World): Lens => (w.lens ??= lensOf(w.state, w.power));
const standoff = (w: World, p: Pick<Plan, "by" | "target" | "partners">): Standoff => standoffOf(lensIn(w), p);
const hawkOf = (state: GameState, tag: string) => state.countries[tag]?.course?.hawk ?? 50;
const reachOfCourse = (state: GameState, tag: string) => state.countries[tag]?.course?.reach ?? 50;
const stands = (w: World, tag: string | undefined) => Boolean(tag && (w.holders.has(tag) || w.state.countries[tag]?.dormant));

/** Why a government wants a war with another, 0.3–2: its claims and ambitions, the tension, the threat it sees. */
function motive(state: GameState, p: Pick<Plan, "by" | "target" | "cause">): number {
  if (!p.target) return 1;
  const t = tieOf(state, p.by, p.target);
  let m = Math.max(t.tension / 50, t.threat / 60);
  for (const a of state.countries[p.by]?.course?.aims ?? []) {
    if ((a.kind === "reclaim" || a.kind === "expand") && a.target === p.target) m = Math.max(m, a.weight / 50);
    if (a.kind === "protect" && a.target && warBetween(state, a.target, p.target)) m = Math.max(m, a.weight / 50);
  }
  if (p.cause === "seeded" || p.cause === "incident") m = Math.max(m, 1);
  return clamp(m, 0.3, 2);
}

/**
 * Armed parties in one state with no common enemy left: the free mode's own cause of a civil war (PM, 3 December 2026),
 * where the historical mode has its dated plan. A party that holds the country's own provinces with an army of its own,
 * is not its ally and fights no war beside it, while no enemy at war with the country holds any of its land: China in
 * 1945, the Communists' armies and base areas standing once Japan was gone. Its claim weighs as one the government will
 * not sign away (CLAIM_FIRM). The crisis it opens goes through the talks every crisis does (settleByTalks) before it is a
 * war, as Chongqing's (October 1945) and Marshall's mission (1946) did before the Nationalists struck on 26 June 1946.
 */
function rivalsAtHome(state: GameState, tag: string, holders: ReadonlySet<string> | undefined): string[] {
  if (!holders) return [];
  const live = state.wars.filter((w) => !w.truce);
  const enemies = new Set(live.flatMap((w) => (w.attackers.includes(tag) ? w.defenders : w.defenders.includes(tag) ? w.attackers : [])));
  for (const x of holders) if (enemies.has(x)) return [];
  const beside = (x: string) => live.some((w) => (w.attackers.includes(tag) && w.attackers.includes(x)) || (w.defenders.includes(tag) && w.defenders.includes(x)));
  return [...holders].filter((x) => (state.countries[x]?.economy?.troops ?? 0) > 0 && !allied(state, tag, x) && !beside(x)).sort();
}

/** The others who hold a country's own provinces, by country (`rivalsAtHome`), in one pass over the map. */
function heldByOthers(state: Pick<GameState, "regions">): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const id in state.regions) {
    const { owner, controller } = state.regions[id];
    if (owner === controller) continue;
    const holders = out.get(owner);
    if (holders) holders.add(controller);
    else out.set(owner, new Set([controller]));
  }
  return out;
}

/** How readily a patron fights a client that has declared itself independent, by the patron's regime (before its appetite and strength). */
const KEEP_CLIENT: Record<RegimeKind, number> = { democracy: 0.2, limited: 0.4, party: 0.7, autocracy: 0.7, military: 0.8 };

/** Open enemies: one distrusts the other at -50 or worse, or the tension between them is 60 or more. No bloc holds two. */
function openEnemies(state: GameState, a: string, b: string): boolean {
  const x = tieOf(state, a, b);
  const y = tieOf(state, b, a);
  return x.trust <= -50 || y.trust <= -50 || x.tension >= 60 || y.tension >= 60;
}

/**
 * Whether a military bloc's members would refuse a country: an open enemy
 * of one of them, one at war with an enemy none of them fights already
 * (Turkey joined NATO in 1952 while its brigade fought in Korea beside the
 * Americans), or one with a claim it means (weight 50 or more) on a strong
 * state outside the bloc – a member that would drag them into its own war.
 */
function unwelcome(w: World, tag: string, bloc: Alliance): boolean {
  if (!isMilitary(bloc)) return false;
  if (bloc.members.some((m) => openEnemies(w.state, tag, m))) return true;
  const theirs = new Set(bloc.members.flatMap((m) => [...enemiesOf(w.state, m)]));
  if ([...enemiesOf(w.state, tag)].some((e) => !theirs.has(e))) return true;
  return (w.state.countries[tag]?.course?.aims ?? []).some((a) => (a.kind === "reclaim" || a.kind === "expand") && a.weight >= CLAIM_FIRM && a.target && !bloc.members.includes(a.target) && strength(w, a.target) >= 0.1);
}

/**
 * The planner's side against the target's, where the planner's own strength
 * is cut by distance: the partners it counts on and the patrons who back it,
 * against everyone who would stand by the target, each weighed by its
 * commitment and its will (engine/standoffs.ts).
 */
function balance(w: World, by: string, target: string, partners: string[]): number {
  return standoff(w, { by, target, partners }).ratio;
}

/** The will to fight at which a people asked to cede what the enemy holds refuses outright, and the span below it to a yes as ready as any. */
const LINE_WILL = 60;
const LINE_SPAN = 40;
/** The least chance a peace on the line is signed, whatever the will: governments sometimes give way against their people. */
const LINE_FLOOR = 0.02;
/** How readily a people asked to give up land signs, 0–1: not at all at the line's will or above, as readily as any once it is gone. */
const yieldOf = (will: number) => clamp((LINE_WILL - will) / LINE_SPAN, 0, 1);
/** The weight of a claim on the enemy's land that a government will not sign away while its people fight for it. */
const CLAIM_FIRM = 50;
/** The share of the asker's people a claimant must hold to take the peace it is asked for as its win; with less it fights on for the rest. */
const CLAIM_WON = 0.25;

/**
 * Whether a government still claims land its enemy holds, with an aim firm enough to fight on for it: a claim of the
 * start date's history (China's Manchuria and coast, Ukraine's Crimea and Donbas), land it ceded to that enemy and has
 * not won back (engine/annals.ts), and – with `occupied` – its own land the enemy stands on, which a peace it asks for
 * would cede.
 */
function claimsFrom(state: GameState, tag: string, enemy: string, occupied: boolean): boolean {
  const aim = (state.countries[tag]?.course?.aims ?? []).find((a) => a.kind === "reclaim" && a.target === enemy);
  if (!aim || aim.weight < CLAIM_FIRM) return false;
  if (aim.seeded) return true;
  if (occupied && Object.values(state.regions).some((r) => r.owner === tag && r.controller === enemy)) return true;
  return claimsOf(state).some((c) => c.by === tag && c.from === enemy);
}

/**
 * Whether a claimant holds all it claims of the country it claims from – the land its war is fought for (War.goal), else
 * what it ceded and claims back (annals.ts claimsOf); a claim with no land named is never taken – and wants no more of it:
 * no aim to take its neighbour's (Aim "expand") and no government of its own set up for that country (Client.of). The
 * Terijoki government of December 1939 said the Soviet Union wanted all of Finland; while it stood, a peace on the claim was
 * no aim reached.
 */
function claimTaken(state: GameState, war: War, tag: string, from: string): boolean {
  const goal = war.goal?.[tag];
  const named = goal ? Object.keys(goal).filter((id) => goal[id] > 0) : (claimsOf(state).find((c) => c.by === tag && c.from === from)?.regions ?? []);
  const claimed = named.filter((id) => state.regions[id]?.owner === from);
  if (!claimed.length || claimed.some((id) => state.regions[id].controller !== tag)) return false;
  if ((state.countries[tag]?.course?.aims ?? []).some((a) => a.kind === "expand" && a.target === from && a.weight >= CLAIM_FIRM)) return false;
  return !Object.values(state.countries).some((c) => !c.dormant && c.client?.patron === tag && c.client.of === from);
}

/** How hard the brink of a war across the sea holds back a planner without the ships or the command of the sea: a fade a year at none of either. */
const SEA_BRINK = 10;

/** A plan history holds to its day: an eve's war, and in the historical mode every war, peace and entry into a war of history's seeds. */
export const heldToDay = (state: Pick<GameState, "mode">, p: Plan) =>
  (p.kind === "war" && Boolean(p.begins)) || ((p.kind === "war" || p.kind === "peace" || p.kind === "join") && state.mode === "historical" && p.cause === "seeded");

/** A fortnight, years: an eve's war does not fade before its day and this long after it. */
export const FORTNIGHT = 14 / 365.25;

/** Whether castPlans holds a plan to history's day this period (heldToDay): until a fortnight past its day. */
export const holdsToDay = (state: Pick<GameState, "mode" | "date">, p: Plan) => heldToDay(state, p) && Boolean(p.due) && yearsBetween(p.due!, state.date) < FORTNIGHT;
/**
 * Trust from which a government is a close friend of the country history had it attack: far past any treaty's base (an
 * alliance's is 30, engine/relations.ts trustBase) and past what history's own course gives (Germany's in the Soviet
 * Union rose to some 42 with the pact and the trade of 1940), only what the two did since. History's war of a later
 * date does not enter play between such friends.
 */
const RECONCILED = 70;
/**
 * How far the balance must turn against a planner since history's war entered play for its whole weight to count: by half
 * an even balance, in the balance's own measure – not a share of the odds it entered with, which made a planner that went
 * in hopelessly outmatched fade on the least drift (Japan on Malaya at 0.05 against the British Empire and its partners,
 * 0.047 by August 1941, faded "outmatched" though it struck on 8 December as outmatched as it entered).
 */
const TURNED = 0.5;
/** How much the planner's trust in its target must grow since history's war entered play for a way back to count whole. */
const WARMED = 30;
/** Eight days, years: history's war strikes from this long before its day. */
const STRIKE = 8 / 365.25;

/** How the date history did it bends the dice: slower long before, much faster around it, faster after. */
function dueFactor(due: string | undefined, at: string): number {
  if (!due) return 1;
  const ahead = yearsBetween(at, due);
  if (ahead > 0.25) return 0.4;
  if (ahead > 2 / 52) return 1;
  if (ahead >= -1 / 12) return 6;
  return 3;
}

/** The pace of a plan at its stage: the time it must spend there, how fast it climbs and how fast it fades or fails, a year, why, and the reason the news gives. */
export interface Pace {
  min: number;
  advance: number;
  fade: number;
  why: PlanEnd;
  because?: Because;
  /** A stage of days, not weeks, years: the next stage follows within the same step, this long after the last – a guarantor's word called. */
  soon?: number;
  /** History's war on its day: it climbs for certain, no die holds it at the brink – only a fade (`fade`) still stops it. */
  strike?: boolean;
}

/**
 * The share of a country's provinces an enemy must hold or fight in before it counts as fighting off an invasion
 * (`defendingElsewhere`) [est.]: the corner of Baden the French held in the autumn of 1939 did not hold back Weserübung or
 * Fall Gelb; Egypt holding the Negev, a sixth of Israel's provinces, in a 1964 game does.
 */
const ON_SOIL = 0.1;

/**
 * Whether a country is fighting off another enemy than `target` now (not under a truce): with that enemy on a tenth of
 * its soil or more (ON_SOIL), or attacked by a side whose strength free for that war is at least what its own side has
 * free for it – not a border war a great power fights with a corner of its army (the Soviet Union at Khalkhin Gol in
 * 1939 still went to war with Finland).
 */
function defendingElsewhere(w: World, tag: string, target: string): boolean {
  const { state, power } = w;
  const wars = state.wars.filter((x) => !x.truce && !x.attackers.includes(target) && !x.defenders.includes(target));
  const free = (t: string) => (power.get(t) ?? 0) / Math.max(1, wars.filter((x) => x.attackers.includes(t) || x.defenders.includes(t)).length);
  for (const x of wars) {
    if (!x.defenders.includes(tag)) continue;
    const theirs = x.attackers.reduce((s, t) => s + free(t), 0);
    const mine = x.defenders.reduce((s, t) => s + free(t), 0);
    if (theirs >= mine) return true;
  }
  const foes = enemiesOf({ wars }, tag);
  if (!foes.size) return false;
  let own = 0;
  let held = 0;
  for (const r of Object.values(state.regions)) {
    if (r.owner !== tag) continue;
    own += 1;
    if (foes.has(r.controller) || (r.contested !== undefined && foes.has(r.contested))) held += 1;
  }
  return held > 0 && held >= ON_SOIL * own;
}

/**
 * Whether a partner can strike the target the day its ally's plan opens the war (PM's rule of 19 November): its land
 * touches the target's – a province each owns or holds side by side on the map (relations.ts landContacts), so a front
 * that adjoins it too; without the map, as its tie last read it – and its means reach the mark the brink asks of an
 * attacker (engine/warMeans.ts attackMeans: not short of LIMITED). Slovakia beside Germany on Poland in 1939 strikes on
 * the first day; Germany behind Austria-Hungary on Serbia in 1914, with no border, does not.
 */
function strikesNow(state: GameState, by: string, target: string, contacts: Set<string> | null): boolean {
  const land = contacts ? contacts.has(by < target ? `${by}|${target}` : `${target}|${by}`) : Boolean(tieOf(state, by, target).land);
  // The map's border, not the tie's (a tie trimmed by salience loses it): the Red Army crossed into Iran on 25 August 1941.
  return land && !attackMeans(state, by, target, land).limited;
}

/**
 * The hosts of a country's army abroad (Alliance.garrison) that enemies striking it strike too: those whose land touches
 * an enemy's (relations.ts landContacts; without the map, as their tie last read it), where its army stands in their way.
 * A host is at war from that day, by the attack and with no decision of its own, as a patron whose garrison is struck
 * (recognition.ts strikeOnGuard): the Soviet Union declared war on Japan on 8 August 1945 and on the 9th struck the
 * Kwantung Army in Manchukuo, which had declared nothing (en.wikipedia.org/wiki/Soviet_invasion_of_Manchuria). One
 * already at war with an enemy, allied to one or gone is not struck; nor one far from them all – the United States
 * struck no Manchukuo in December 1941.
 */
export function struckHosts(state: GameState, target: string, enemies: readonly string[], contacts: Set<string> | null): string[] {
  const touches = (a: string, b: string) => (contacts ? contacts.has(a < b ? `${a}|${b}` : `${b}|${a}`) : Boolean(tieOf(state, a, b).land));
  const out = new Set<string>();
  // A save from before the field reads it from the date's treaty.
  const seeds = getScenario(state.scenarioId).alliances;
  for (const bloc of state.alliances) {
    if ((bloc.garrison ?? seeds.find((s) => s.id === bloc.id)?.garrison) !== target || !bloc.members.includes(target)) continue;
    for (const h of bloc.members) {
      const c = state.countries[h];
      if (h === target || !c || c.dormant || c.exile) continue;
      if (enemies.some((e) => e === h || allied(state, h, e) || warBetween(state, h, e))) continue;
      if (enemies.some((e) => touches(e, h))) out.add(h);
    }
  }
  return [...out].sort();
}

/** The threat a bloc stands against while a member fears it this much (tie threat, 0–100): kept, shared, or ended below it. */
const THREAT_SHARED = 30;

/** What a pledge called weighs in a partner's honour, above a treaty's own call (0.25). */
const PLEDGE_CALLED = 0.35;
/**
 * How fast a guarantor goes to war once the country it protects is invaded by the power its word names, a year, by its
 * honour: the engine's pace for at once (as a partner already at war with the enemy), so within days. A declaration is a
 * political act and waits for no mobilisation – the offensive does, an army striking at the weight its readiness gives
 * (engine/warMeans.ts): Britain declared war on 4 August 1914, the day Germany entered Belgium; Britain and France on
 * 3 September 1939, two days after the invasion of Poland, and stood on the defensive through the winter.
 */
const WORD_CALLED = 300;

/**
 * Whether a government can still keep a word to an ally's war: its will not broken (BROKEN) and no peace of its own sought.
 * Germany declared war on the United States in December 1941 while it still meant to win; a Germany already collapsing
 * declares on no one.
 */
function keepsWord(state: GameState, tag: string): boolean {
  return willToFight(state, tag) >= BROKEN && !(state.plans ?? []).some((q) => !q.end && q.kind === "peace" && q.by === tag);
}

/**
 * How a partner's pledge to the war its ally's plan began stands (Plan.pledge): "fighting" – it is at war already with the
 * target's side (those who defend in this war, the target's allies, those sworn to protect it); "called" – the war grew
 * past the target, its allies in it or mobilising to join it; null – the target stands alone, and the partner behind its ally.
 */
function pledgeCall(state: GameState, by: string, war: War, enemy: string): "fighting" | "called" | null {
  const theirs = new Set([...war.defenders, ...alliesOf(state, enemy)]);
  for (const c of Object.values(state.countries)) if (c.course?.aims.some((a) => a.kind === "protect" && a.target === enemy)) theirs.add(c.tag);
  theirs.delete(by);
  if ([...theirs].some((x) => warBetween(state, by, x))) return "fighting";
  const grown =
    war.defenders.some((x) => x !== enemy) ||
    (state.plans ?? []).some((q) => !q.end && q.kind === "join" && q.war === war.id && q.side === "defenders" && (q.stage === "preparation" || q.stage === "action"));
  return grown ? "called" : null;
}

/**
 * Whether what history's war was planned in still holds, so that its day is history's decision and not a mere date: its
 * planner still fights the enemies it planned it amid, and no treaty with its target has been made since the plan entered
 * play. Fall Gelb was put off again and again from November 1939 (en.wikipedia.org/wiki/Manstein_plan); a Germany at
 * peace with France and Britain, or bound to Belgium by a new pact, has no 10 May to keep. The Molotov–Ribbentrop pact,
 * older than Barbarossa's plan, did not stop it.
 */
function stillPlanned(state: GameState, p: Plan): boolean {
  if (p.amid?.some((t) => state.countries[t] && !fightingBetween(state, p.by, t))) return false;
  return !(p.target && state.alliances.some((a) => a.members.includes(p.by) && a.members.includes(p.target!) && a.since > p.since));
}

/** The pace of a plan at its stage. */
function rates(w: World, p: Plan, at: string): Pace {
  const { state } = w;
  const hawk = hawkOf(state, p.by);
  const h = hawk / 50;
  const reach = reachOfCourse(state, p.by) / 50;
  const due = dueFactor(p.due, at);
  // History holds a plan to its date: it fades half as fast before it, and slower still around and after it.
  const slow = !p.due ? 1 : due >= 3 ? 0.3 : 0.5;
  const stay = { min: 0, advance: 0, fade: 0, why: "compromise" as PlanEnd };
  switch (p.kind) {
    case "war": {
      // A war on a partner against a common enemy that holds the land of either waits, neither moving nor fading, until
      // that enemy is out – beaten, at peace, or gone from their land (commonEnemyOnSoil).
      if (p.target && commonEnemyOnSoil(state, p.by, p.target)) return stay;
      // A country fighting off another enemy – on its soil, or one its match – begins no new war: the plan waits and
      // fades, history's own too (Israel, attacked by Egypt in a 1964 game, opened its 1967 front against Syria as well and
      // lost the Negev for it).
      if (p.target && defendingElsewhere(w, p.by, p.target)) return { min: 0, advance: 0, fade: 2, why: "outmatched" };
      const pace = crisisRates(w, p, { h, hawk, reach, due, slow, at });
      // The war an eve opens with is history's decision already taken – and in the historical mode, every war of history's
      // seeds (the July crisis, Germany's declarations of 1914, Italy's of 1915): it does not fade before its day and a
      // fortnight after, and from mobilisation on it strikes within the week of its day; a deterrent may still stop it once
      // that is past.
      if (!p.due || !heldToDay(state, p) || yearsBetween(p.due, at) >= FORTNIGHT || !stillPlanned(state, p)) return pace;
      // Held, it fades only by what changed since it entered play: the player's mediation or talks, a balance or a bomb
      // that turned against the planner, a reconciliation (crisisRates `held`).
      const kept = crisisRates(w, p, { h, hawk, reach, due, slow, at }, true);
      const strike = (p.stage === "decision" || p.stage === "preparation") && yearsBetween(at, p.due) < STRIKE;
      // Still at its threats a mobilisation and a month before its day, it mobilises, so as to be ready on the day (the
      // Soviet Union's demands on Finland from 5 October 1939, the Winter War on 30 November).
      const late = p.stage === "tension" && yearsBetween(at, p.due) < byEra(MOBILISE, at) + 1 / 12;
      // In the historical mode it waits at the brink for its day rather than strike before it.
      const waits = !strike && p.stage === "decision" && state.mode === "historical";
      const fade = { fade: kept.fade, why: kept.why, ...(kept.because ? { because: kept.because } : {}) };
      const { because: _drop, ...rest } = pace;
      void _drop;
      // On its day no least time of a stage holds it back: the Soviet Union, preparing from 1 September in the main 1939 game,
      // struck Poland on the 17th, not once a stage's weeks had run; nor one still at its threats past its day – entered at a
      // long turn's end after it (openPlans) – which mobilises and asks its partners at once.
      // A die rolled at the brink no longer holds it back: Fall Gelb's war on Belgium, a fortnight past its day in a 1939 game.
      const now = { advance: Math.max(pace.advance, 300), min: 0, strike: true };
      return { ...rest, ...fade, ...(strike ? now : late ? (p.due <= at ? now : { advance: now.advance }) : waits ? { advance: 0 } : {}) };
    }
    case "join": {
      const war = state.wars.find((x) => x.id === p.war);
      if (!war || !p.side) return stay;
      const friends = war[p.side];
      const friend = friends.find((x) => allied(state, p.by, x)) ?? friends[0];
      const enemy = p.target ?? war[p.side === "attackers" ? "defenders" : "attackers"][0];
      // A partner's word to the plan that began the war (Plan.pledge): one at war with the target's side already is mobilised
      // and goes at once; one the growing war calls weighs it above a treaty's call.
      const pledged = p.pledge && enemy ? pledgeCall(state, p.by, war, enemy) : null;
      // A word is kept by a government still able to keep it: not one broken or suing for peace itself (keepsWord).
      if (p.pledge && !keepsWord(state, p.by)) return { min: 0, advance: 0, fade: 10, why: "refused" };
      // In the historical mode a word to history's war, and history's own entry into a war once it has begun, are its
      // decisions taken already: Germany and Italy declared war on the United States four days after Pearl Harbor, the
      // Netherlands on Japan the next day.
      const history = state.mode === "historical" && (p.pledge?.startsWith("seed-") || (p.cause === "seeded" && !p.due));
      if ((pledged === "fighting" || history) && (p.stage === "decision" || p.stage === "preparation")) return { min: 0, advance: 300, fade: 0, why: "refused" };
      // Nor does a government the engine calls go to a hopeless war: the side it would join, itself with it, against the
      // enemy and all who stand by it, as a war plan weighs them at the brink (crisisRates, below 0.35). Romania, Poland's
      // ally against the Soviet Union, stayed out in September 1939 and interned the Polish army that crossed to it
      // (en.wikipedia.org/wiki/Polish–Romanian_alliance). History's own entries are its decisions, taken already: France's
      // on 3 September 1939, Italy's on 10 June 1940 – and so is a partner's word to history's war, which weighs the war
      // beside the planner, not alone: Slovakia and Italy against the Soviet Union in June 1941. One already at war with the enemy adds no enemy by joining: Britain
      // and France, at war with Germany, went into Belgium the day it was invaded (10 May 1940).
      if (p.cause !== "seeded" && !p.pledge?.startsWith("seed-") && enemy && !warBetween(state, p.by, enemy) && (p.stage === "decision" || p.stage === "preparation") && balance(w, p.by, enemy, friends.filter((x) => x !== p.by)) < 0.35)
        return { min: 0, advance: 0, fade: 10, why: "outmatched" };
      const trust = friend ? tieOf(state, p.by, friend).trust : 0;
      const near = enemy ? tieOf(state, p.by, enemy).near / 100 : 0.5;
      const busy = enemiesOf(state, p.by).size > 0 ? 0.35 : 0;
      // A government that guards a country on that side has given its word.
      const word = Math.max(0, ...(state.countries[p.by]?.course?.aims ?? []).filter((a) => a.kind === "protect" && a.target && friends.includes(a.target)).map((a) => a.weight / 200));
      // Its word is called when the country it guards is on the side attacked, by a power the word names (Aim.against).
      const called = p.side === "defenders" && (state.countries[p.by]?.course?.aims ?? []).some((a) => a.kind === "protect" && a.target !== undefined && war.defenders.includes(a.target) && (!a.against?.length || a.against.some((x) => war.attackers.includes(x))));
      // Going to a friend's war costs a government in trouble at home most where votes count.
      const home = homeIn(lensIn(w), p.by);
      const homeCost = (home.votes ? 0.4 : 0.2) * home.trouble;
      // The enemy's bombs weigh against going, less under a treaty and less for a government with the bomb of its own or a nuclear ally (engine/atom.ts).
      const shield = enemy ? nuclearShield(state, enemy) : 0;
      const ownBomb = Boolean(state.countries[p.by]?.arsenal?.nuclear) || [...alliesOf(state, p.by)].some((x) => state.countries[x]?.arsenal?.nuclear);
      const bombs = (p.cause === "treaty" ? 0.3 : 0.6) * shield * (ownBomb ? 0.5 : 1);
      // A standing call of the world body for collective action on that side adds to the honour of going (engine/aggression.ts).
      // History's entry in the historical mode goes on its day, as its wars begin on theirs: Britain and France declared war
      // on 3 September 1939, two days after the invasion of Poland, on their guarantees of 31 March (their armies were
      // mobilising from 1 September). It does not fade before its day and a fortnight after.
      if (p.due && heldToDay(state, p) && yearsBetween(p.due, at) < FORTNIGHT && (p.stage === "decision" || p.stage === "preparation"))
        return { min: 0, advance: yearsBetween(at, p.due) < STRIKE ? 300 : 0, fade: 0, why: "refused" };
      const honour = clamp(0.25 + trust / 100 + hawk / 150 + (p.cause === "treaty" ? 0.25 : 0) + (pledged === "called" ? PLEDGE_CALLED : 0) + word + calledToArms(state, p) - busy - homeCost - bombs - (1 - near) * 0.3 + (reachOfCourse(state, p.by) - 50) / 200, 0.05, 0.95);
      switch (p.stage) {
        case "tension":
          return { min: 0, advance: 3 * h * due, fade: 2 * slow, why: "compromise" };
        case "decision":
          return { min: 0, advance: (called ? WORD_CALLED : 12) * honour * due, fade: 12 * (1 - honour) * slow, why: "refused", ...(called ? { soon: 1 / (WORD_CALLED * honour) } : {}), ...(homeCost >= 0.1 && homeBecause(home) ? { because: homeBecause(home) } : {}) };
        case "preparation": {
          const f = pickFade([[homeEnd(home), (home.votes ? 2.5 : 0.5) * home.trouble, homeBecause(home)]]);
          // A guarantor called declares while it mobilises; another goes in once half mobilised, as far as it can reach the war.
          return { min: called ? 0 : byEra(MOBILISE, at) / 2, advance: called ? WORD_CALLED * honour * due : 8 * reach * due, fade: f.fade * slow, why: f.why, ...(called ? { soon: 1 / (WORD_CALLED * honour) } : {}), ...(f.because ? { because: f.because } : {}) };
        }
        default:
          return stay;
      }
    }
    case "leave":
      return p.stage === "decision" ? { min: 0, advance: 4 * due, fade: 2 * slow, why: "compromise" } : stay;
    case "peace": {
      if (p.stage !== "decision") return stay;
      const pace: Pace = { min: 0, advance: 8 * (1 - hawk / 100) * due, fade: slow, why: "government" };
      // History's peace in the historical mode is offered on its day, as its wars begin on theirs: Japan's truce at
      // Khalkhin Gol on 15 September 1939. Not before it either, as its wars wait at the brink: NATO bombed Yugoslavia for
      // 78 days, to the terms of Kumanovo on 9 June 1999, not the first month the dice could end it in.
      if (!p.due || !heldToDay(state, p) || yearsBetween(p.due, at) >= FORTNIGHT) return pace;
      return { ...pace, fade: 0, advance: yearsBetween(at, p.due) < STRIKE ? Math.max(pace.advance, 300) : 0 };
    }
    case "policy":
    case "sanction":
    case "deal":
    case "talks":
      return peacefulRates(state, p);
    case "bloc": {
      const threat = p.target ? tieOf(state, p.by, p.target).threat : 50;
      switch (p.stage) {
        case "tension":
          return { min: 1 / 12, advance: ((3 * threat) / 50) * due, fade: (threat < 40 ? 2 : 1) * slow, why: "compromise" };
        case "decision":
          return { min: 0, advance: 4 * due, fade: 0.5 * slow, why: "compromise" };
        case "preparation":
          return { min: 1 / 12, advance: 6 * due, fade: 0, why: "refused" };
        default:
          return stay;
      }
    }
  }
}

/** Whether two countries' land touches on the map; undefined for a caller without one. */
const bordersIn = (w: World, a: string, b: string): boolean | undefined =>
  w.neighbors ? (w.contacts ??= landContacts(w.state, w.neighbors)).has(a < b ? `${a}|${b}` : `${b}|${a}`) : undefined;

/**
 * The balance a war plan weighs at the brink, the planner's means of attack and the odds they make (crisisRates,
 * PlanMove.brink). The border is the map's, as for a partner (strikesNow): no tie holds one in a game's first turn, and a
 * neighbour whose people live over some 1,500 km away then read as lying across the sea.
 */
function brinkOf(w: World, p: Plan & { target: string }, s: Standoff = standoff(w, p)) {
  const means = attackMeans(w.state, p.by, p.target, bordersIn(w, p.by, p.target));
  return { s, means, odds: s.ratio * means.factor };
}

/**
 * The pace of a crisis (a war plan) at each step, from what it stands on
 * (engine/standoffs.ts). Up: motive, appetite, the balance with everyone's
 * backers, a patron, an autocracy's diversion from trouble at home, a target
 * in turmoil, the era. Down: a compromise (trade at stake, a dove), talks, a
 * mediator, trouble at home where votes count, economic pain, and at the
 * brink being outmatched or deterred by the target's friends.
 *
 * `held`: a war history holds to its day. History overcame its own
 * brakes, so only what changed since it entered play counts: the player's
 * mediation, talks with the player, the planner's trust in the target as
 * far as it grew since (`entered`, whole at WARMED), the balance as far as
 * it turned against the planner (whole at TURNED), a bomb the target did
 * not have, and trouble at home, its economy's pain and a bloc with the
 * target as far as they rose since (the PM's P3 on H2); the rest is
 * history's.
 */
/**
 * Whether `by` and `target` fight one enemy together that holds land of either (not under a truce): a war between them waits
 * on it. The Chinese Civil War resumed in full only with Japan gone: the Double Tenth Agreement of 10 October 1945 and
 * Marshall's ceasefire came after the surrender, Chiang's offensive on the Central Plains on 26 June 1946
 * (en.wikipedia.org/wiki/Chinese_Civil_War); the Second United Front had held from December 1936 while Japan held China.
 */
export function commonEnemyOnSoil(state: Pick<GameState, "wars" | "regions">, by: string, target: string): boolean {
  const live = state.wars.filter((w) => !w.truce);
  const foes = (tag: string) => new Set(live.flatMap((w) => (w.attackers.includes(tag) ? w.defenders : w.defenders.includes(tag) ? w.attackers : [])));
  const mine = foes(by);
  const common = [...foes(target)].filter((z) => mine.has(z) && z !== by && z !== target);
  if (!common.length) return false;
  return Object.values(state.regions).some((r) => (r.owner === by || r.owner === target) && common.includes(r.controller));
}

/**
 * Whether `target` sustains an enemy `by` is fighting in a war still fought: it sends that enemy aid against `by`
 * (engine/aid.ts); or such aid reaches the enemy over its land, the giver sharing no border with the enemy (engine/arsenal.ts
 * routeShare: arms pass over a land border with a country not at war with the receiver); or it cuts `by`'s trade with a
 * sanction while `by` fights. Japan went south in 1941 against the Burma Road and the embargo's authors – the American oil
 * embargo and the British and Dutch freezes of July–August 1941; Nixon went into Cambodia in 1970 against the enemy's
 * sanctuary and supply route at the depth of American weariness; Germany declared war on the United States, Lend-Lease's
 * source, on 11 December 1941.
 */
function sustainsEnemy(w: World, by: string, target: string): boolean {
  const { state } = w;
  // Land touching: off the map's neighbours where the caller has them, else as the governments' ties keep it.
  const touch = (a: string, b: string) => bordersIn(w, a, b) ?? Boolean(tieOf(state, a, b).land);
  const live = state.wars.filter((w) => !w.truce && (w.attackers.includes(by) || w.defenders.includes(by)));
  if (!live.length) return false;
  const fights = (x: string, y: string) => live.some((w) => (w.attackers.includes(x) && w.defenders.includes(y)) || (w.defenders.includes(x) && w.attackers.includes(y)));
  for (const a of state.aid ?? []) {
    if (a.against !== by || !live.some((w) => w.id === a.war)) continue;
    if (a.by === target) return true;
    if (a.to !== target && !fights(target, a.to) && touch(target, a.to) && !touch(a.by, a.to)) return true;
  }
  return (state.sanctions ?? []).some((x) => x.by === target && x.against === by && x.scope !== "sectoral");
}

function crisisRates(w: World, p: Plan, k: { h: number; hawk: number; reach: number; due: number; slow: number; at: string }, held = false): Pace {
  const { state } = w;
  const { h, hawk, reach, due, slow, at } = k;
  if (!p.target) return { min: 0, advance: 0, fade: 0, why: "compromise" };
  const t = tieOf(state, p.by, p.target);
  const m = motive(state, p);
  const s = standoff(w, p);
  // Held, a brake counts as far as it rose since the war entered play; none where the plan entered before it was recorded.
  const rose = (now: number, then: number | undefined) => (held ? (then === undefined ? 0 : Math.max(0, now - then)) : now);
  // Members of one bloc are held back by the others from a war between them: braked hard, never barred (history's own less).
  const bloc = rose(blocBrake(state, p), p.entered?.bloc);
  // A war born of an incident by a member of a hegemon-led pledge of defence: its leader holds it back as hard, never bars
  // it (relations.ts freeHand) – Germany's march on Yugoslavia over a naval incident in a 1999 run, January 2004.
  const leash = p.cause === "incident" ? 1 - freeHand(state, w.power, p.by) : 0;
  const f = clamp(s.ratio - 0.3, 0.1, 1.5);
  const dove = state.countries[p.by]?.domestic?.regime === "democracy" && hawk < 45 ? 1 : 0;
  // Goodwill between the two makes a way back easier to find; distrust adds nothing the tension does not already say.
  const goodwill = goodwillOf(state, p.by, p.target);
  const home = s.home;
  // Where votes count, trouble at home holds a government back; an autocracy in trouble is tempted to look for a quarrel abroad.
  const appetite = home.votes ? 1 - 0.6 * home.trouble : 1 + 0.5 * home.trouble;
  const trouble = rose(home.trouble, p.entered?.trouble);
  const hurt = rose(home.pain, p.entered?.pain);
  const brake = home.votes ? trouble : 0;
  const mediation = s.mediator?.strength ?? 0;
  const mediated: Because | undefined = s.mediator ? { kind: "mediation", country: s.mediator.tag } : undefined;
  const trade: Because | undefined = s.trade >= 0.12 ? { kind: "trade" } : undefined;
  const pain: Because | undefined = home.why === "slump" || home.why === "inflation" || home.why === "sanctions" ? { kind: home.why } : undefined;
  // A great power's guarantee behind the target, since the bomb: few dare a war that could draw it in.
  const g = guarantee(lensIn(w), s, p.by);
  const guaranteed = (rate: number): Parameters<typeof pickFade>[0][number] => ["deterred", rate * g.weight, g.by ? { kind: "deterrent", country: g.by } : undefined];
  // The target's own bomb: few governments dare a war with a nuclear power, and the more warheads it has the fewer (engine/atom.ts).
  // Held, the target's bomb counts as far as it is new since the war entered play.
  const shield = held ? Math.max(0, nuclearShield(state, p.target) - (p.entered?.shield ?? 1)) : nuclearShield(state, p.target);
  const bombed = (rate: number): Parameters<typeof pickFade>[0][number] => ["deterred", (rate * shield) / Math.max(0.05, 1 - shield), { kind: "deterrent", country: p.target! }];
  // What counts of each brake: all of it, or – held – what changed since the war entered play.
  // The balance against the one it entered play with, both read on the sides as they stood then (standoffs.ts
  // enteredBalance); a plan that entered play before the sides were recorded is read as before.
  const now = p.entered?.theirs ? enteredBalance(lensIn(w), p, p.entered.theirs) : s.ratio;
  const turned = p.entered ? clamp((p.entered.odds - now) / TURNED, 0, 1) : 0;
  // The weariness of a war the planner fights does not hold it back from one on those who sustain its enemy in it: that war
  // is part of the same one, a way to end it (sustainsEnemy). Any other war still meets its whole home front.
  const home1 = sustainsEnemy(w, p.by, p.target) ? 0 : 1;
  const weight: Record<"goodwill" | "talks" | "mediation" | "home" | "bloc" | "balance" | "bomb", number> = held
    ? {
        goodwill: p.entered ? clamp((t.trust - p.entered.trust) / WARMED, 0, 1) : 0,
        talks: p.target === state.player ? 1 : 0,
        mediation: s.mediator?.tag === state.player ? 1 : 0,
        home: home1,
        bloc: 1,
        balance: turned,
        bomb: 1,
      }
    : { goodwill: 1, talks: 1, mediation: 1, home: home1, bloc: 1, balance: 1, bomb: 1 };
  const by = (role: keyof typeof weight, part: Parameters<typeof pickFade>[0][number]): Parameters<typeof pickFade>[0][number] => [part[0], part[1] * weight[role], part[2]];
  const pace = (min: number, advance: number, parts: Parameters<typeof pickFade>[0]): Pace => {
    const x = pickFade(parts);
    return { min, advance, fade: x.fade * slow, why: x.why, ...(x.because ? { because: x.because } : {}) };
  };
  switch (p.stage) {
    case "incident":
      return { min: 0, advance: 8 * due, fade: (t.tension < 30 ? 3 : 0.5) * slow, why: "compromise" };
    case "tension":
      // Escalation: threats and demands in public. What the country is after for decades, and a pact with the target,
      // weigh on a crisis of its own making as they did on its opening; history's own plans go by their dates.
      return pace(1 / 12, 2 * h * m * f * due * appetite * (1 + 0.3 * s.turmoil) * (p.cause === "seeded" ? 1 : Math.max(0.05, warWill(state.countries[p.by]?.strategies, p.target) * pactBrake(state, p.by, p.target, at))), [
        by("goodwill", ["compromise", (1.5 * (1 + 2 * s.trade + dove) * goodwill) / Math.max(0.5, m), trade]),
        by("talks", ["compromise", s.talks ? 1 : 0, { kind: "talks" }]),
        by("mediation", ["mediation", 1.2 * mediation, mediated]),
        by("home", [homeEnd(home), 1.2 * brake, homeBecause(home)]),
      ]);
    case "preparation":
      // Mobilisation: troops to the border, partners asked. A hopeless cause and a home that will not follow show here first.
      return pace(byEra(MOBILISE, at), 4 * reach * Math.sqrt(h) * due, [
        by("home", [homeEnd(home), (home.votes ? 2.5 : 0.5) * trouble, homeBecause(home)]),
        by("bloc", ["compromise", 3 * bloc, undefined]),
        by("bloc", ["compromise", 3 * leash, undefined]),
        by("home", ["economy", 1.2 * hurt, pain]),
        by("mediation", ["mediation", 0.8 * mediation, mediated]),
        by("talks", ["compromise", s.talks ? 0.8 : 0, { kind: "talks" }]),
        by("balance", deterrence(s, s.ratio < 0.5 ? (0.5 - s.ratio) * 3 : 0)),
        by("balance", guaranteed(1)),
        by("bomb", bombed(2)),
      ]);
    case "decision": {
      // At the brink: the order to strike, or a way back.
      const brink = byEra(ERA_BRINK, at);
      const compromise = ((0.4 + (s.ratio > 2 && !s.backers.length ? 0.6 : 0) + 2 * s.trade) * goodwill) / brink;
      // A hawkish government misjudges the odds: it sees itself outmatched later than a cautious one.
      // Hopelessly outmatched (a great alliance behind the target), even a hawk backs down.
      // Without the means – ships for a distant target, a trained army, the will at home – the odds are worse (engine/warMeans.ts).
      // Friends behind it do not carry its own army there: a planner short of the means hesitates at the brink whatever the balance.
      const { means, odds } = brinkOf(w, { ...p, target: p.target }, s);
      const short = Math.max(0, LIMITED - means.factor) / LIMITED;
      // Across the sea the ships and the command of the sea decide whether the army gets there at all: without them
      // the balance of strength on land is moot, however great (engine/warMeans.ts attackMeans).
      const sea = means.reach < 1 ? SEA_BRINK * (1 - means.lift * means.command) ** 2 : 0;
      const outmatched = (odds < 0.35 ? 10 : odds < 0.7 * clamp(1 - (hawk - 50) / 100, 0.5, 1.3) ? 2 : 0) + 3 * short + sea;
      return pace(0, 6 * due * brink, [
        by("goodwill", ["compromise", compromise, trade]),
        by("bloc", ["compromise", 6 * bloc, undefined]),
        by("bloc", ["compromise", 6 * leash, undefined]),
        by("balance", deterrence(s, outmatched)),
        by("balance", guaranteed(3)),
        by("bomb", bombed(6)),
        by("mediation", ["mediation", 1.5 * mediation, mediated]),
        by("talks", ["compromise", s.talks ? 1 : 0, { kind: "talks" }]),
        by("home", ["economy", hurt, pain]),
        by("home", [homeEnd(home), 1.5 * brake, homeBecause(home)]),
      ]);
    }
    default:
      return { min: 0, advance: 0, fade: 0, why: "compromise" };
  }
}

/** How hard a bloc the planner shares with its target holds a war between them back, 0–1: history's own wars less. */
function blocBrake(state: GameState, p: Plan): number {
  return p.target && sharedBlocs(state, p.by, p.target).length ? (p.cause === "seeded" ? 0.3 : 1) : 0;
}

/** A plan's pace now (rates), as the dice of a turn read it: for the tests. */
export function paceOf(state: GameState, p: Plan, at = state.date): Pace {
  const holders = plannerHolders(state);
  return rates({ state, power: powers(state, holders), holders }, p, at);
}

/** Whether a partner agrees to take part when the plan is prepared: by its trust in the planner, its appetite and its own quarrel. */
function partnerChance(w: World, p: Plan, partner: string): number {
  const { state } = w;
  // A neutral takes part in no one's war or bloc; nor one that can no longer keep its word to a war (keepsWord).
  if (isNeutral(state, partner) && p.cause !== "seeded") return 0;
  if (p.kind === "war" && !keepsWord(state, partner)) return 0;
  const trust = tieOf(state, partner, p.by).trust;
  // A plan of the start date's history comes with the pledges that were given (Berlin's blank cheque to Vienna).
  const pledged = p.cause === "seeded" ? 0.2 : 0;
  if (p.kind === "war") {
    const tension = p.target ? tieOf(state, partner, p.target).tension : 0;
    const bound = p.target && allied(state, partner, p.target) ? 1 : 0;
    return clamp(0.3 + pledged + trust / 100 + (hawkOf(state, partner) - 50) / 100 + tension / 200 - bound, 0.05, 0.95);
  }
  // A pact of non-aggression or neutrality buys quiet on one front against a threat on another, and rivals sign it: the
  // Soviet Union, fearing Germany, with Japan in April 1941, two years after Khalkhin Gol; Germany, with the war on Poland
  // ahead, with the Soviet Union in August 1939. What weighs is the partner's fear elsewhere; distrust weighs half.
  if (p.kind === "bloc" && p.blocKind === "pact" && !p.bloc && !p.target) {
    const elsewhere = Math.max(0, ...Object.entries(state.countries[partner]?.course?.ties ?? {}).filter(([x]) => x !== p.by).map(([, t]) => t.threat));
    return clamp(0.2 + pledged + elsewhere / 100 + trust / 200, 0.05, 0.95);
  }
  const threat = p.target ? tieOf(state, partner, p.target).threat : 30;
  const bound = p.target && allied(state, partner, p.target) ? 1 : 0;
  return clamp(0.2 + pledged + trust / 100 + threat / 100 - bound + (reachOfCourse(state, partner) - 50) / 200, 0.05, 0.95);
}

/** What each rung of an atomic power's escalation ladder adds to the chance its enemy grants it the peace it asks for. */
const LADDER_PEACE = 0.08;

/** Whether the other side of `war` holds land of `tag`'s own soil, where its own people live (engine/colonialLand.ts ownShares). */
function holdsHome(state: GameState, war: Pick<War, "attackers" | "defenders">, tag: string, map: Record<string, MapRegion> | null | undefined): boolean {
  const other = war.attackers.includes(tag) ? war.defenders : war.attackers;
  const own = ownShares(state, map);
  return Object.entries(state.regions).some(([id, r]) => r.owner === tag && other.includes(r.controller) && own(id) > 0);
}

/**
 * A side that will not sign its land away still takes a ceasefire on the line when it can hold but cannot hope to win the
 * land back: the line has not moved for ARMISTICE_QUIET (War.quiet) and the ceding side is no stronger than the side that
 * holds its land (relations.ts powers, its whole coalition's against theirs over all their wars), or both principals are spent (will to fight under
 * BROKEN) – unless the holders are much the stronger (muchStronger) and have not what they fight for (aimsHeld). The holder keeps the land, the owner its claim; the truce may break, and held unbroken for FROZEN_YEARS the war
 * freezes on the line (engine/foreign.ts freezeWar). ARMISTICE_QUIET is the median, in months, from the line's last move to
 * the ceasefire line in force – not the treaty that came later – over seven wars that ended so (en.wikipedia.org, each
 * war's article):
 * - Korea: the Eighth Army's autumn offensive ended on 12 November 1951 → the line of contact agreed as the demarcation
 *   line on 27 November, half a month (britannica.com/event/Korean-War/Talking-and-fighting-1951-53; the armistice that
 *   fixed it came on 27 July 1953, after twenty months of talks over prisoners);
 * - Abkhazia: Sukhumi fell on 27 September 1993 and the line reached the Inguri → Geneva ceasefire of 1 December 1993, 2;
 * - Karabakh: Azerbaijan's winter offensive spent by February 1994 → Bishkek ceasefire of 12 May 1994, some 3;
 * - Transnistria: the battle of Bender, 19–21 June 1992 → ceasefire of 21 July 1992, 1;
 * - Iran–Iraq: Iraq's last offensives of April–July 1988 → ceasefire of 20 August 1988, some 1;
 * - Cyprus: the second Turkish offensive, 14–16 August 1974 → ceasefire of 16 August, 0;
 * - Donbas: Debaltseve, fought to 18 February 2015 → Minsk II ceasefire of 15 February, 0.
 * The median is a month (the mean some one). A side that can still win its land back fights on: Iran, the larger, fought
 * Iraq for eight years while it held Iraqi land or hoped to take more.
 */
export const ARMISTICE_QUIET = 1 / 12;
/** The ceasefire's first term, carried on a year at a time while nobody breaks it (engine/foreign.ts). */
export const ARMISTICE_TERM = 1;
export function armistice(state: GameState, war: War, sides: { ceder: string; holders: readonly string[]; by: string; target: string }, when: string, map?: Record<string, MapRegion> | null, neighbors?: Record<string, string[]> | null): boolean {
  // In the historical mode, history's pledges bar it: a ceding side sworn to no separate armistice (IntentionSeeds.
  // noSeparatePeace, the Declaration by United Nations of 1942), a holding side fighting for its enemy's total defeat
  // (IntentionSeeds.surrender, Casablanca and Moscow 1943).
  const cederSide = war.attackers.includes(sides.ceder) ? war.attackers : war.defenders;
  if (pledged(state, "noSeparatePeace", cederSide, sides.holders, when) || pledged(state, "surrender", sides.holders, [sides.ceder], when)) return false;
  // Nor does a government its enemy attacked take the line while the enemy holds its coalition's land, its will unbroken and
  // its state standing (holdsOut): China took no ceasefire from Japan in 1937–45.
  const occupied = lazyOccupied(state);
  if (sides.holders.some((h) => holdsOut(state, sides.ceder, h, war, occupied, map, neighbors))) return false;
  if (war.quiet && yearsBetween(war.quiet, when) >= ARMISTICE_QUIET - 0.01) {
    // Whole coalitions, every war counted: all who fight the holders stand with the ceder (China from December 1941, its
    // war with Japan a record apart from the Pacific's), all who fight the ceder with the holders.
    const own = [...new Set([sides.ceder, ...sides.holders.flatMap((h) => [...enemiesOf(state, h)])])];
    const theirs = [...new Set([...sides.holders, ...enemiesOf(state, sides.ceder)])];
    // Whether the ceder can hope to win its land back is weighed on whole power, output with arms (relations.ts powers): a
    // war that stands long is won by what a state can raise. Whether the holders can push on now, on the forces in being
    // as the fronts weigh them (arsenal.ts combatPower: men by era and arm, heavy weapons) – the measure much the stronger (muchStronger) is
    // checked on. A holder much the stronger that has not what it fights for pushes on rather than stop (aimsHeld).
    const power = powers(state, plannerHolders(state));
    const whole = (tags: readonly string[]) => tags.reduce((n, t) => n + (power.get(t) ?? 0), 0);
    const forces = (tags: readonly string[]) => tags.reduce((n, t) => n + combatPower(state, t), 0);
    if (whole(own) <= whole(theirs) && !(forces(theirs) >= muchStronger() * forces(own) && !aimsHeld(state, war, sides.holders, sides.ceder, map))) return true;
  }
  return willToFight(state, sides.by, map) < BROKEN && willToFight(state, sides.target, map) < BROKEN;
}

/**
 * How many times the enemy's strength makes a side much the stronger: holders that much the stronger refuse a ceasefire
 * while their aims are not met (armistice), and a lone country that much the weaker signs away the land a limited war is
 * for (peaceChance) – one figure with the economy of force (Ivan and the PM, 4 December 2026): its planning ratio, checked
 * on the same strength (fronts.ts COMMIT_RATIO: the Winter War 679 against 348, 1.95; Iraq 2003 1,090 against 589, 1.85).
 * Read at the call, so an import cycle through fronts.ts cannot leave it unset.
 */
const muchStronger = () => COMMIT_RATIO;

/**
 * How many times an aggressor's power the side it attacked must have to hold out for its defeat (victimHolds) [est.]: the
 * United States alone outweighed the Axis many times. Kept apart from muchStronger, which is on the forces in being.
 */
const OUTMATCHED = 3;

/**
 * Whether any of `by` is bound against any of `against` by a pledge of history (IntentionSeeds), in the historical mode, from
 * its date: total defeat (surrender) binds those at war with the enemy on the pledge's day; no separate armistice
 * (noSeparatePeace) any signatory at war with it after; neither once the government that gave it is overthrown.
 */
/**
 * Whether a government has been overthrown since a date – a coup, a revolution or a rising that won (Domestic.changed,
 * Domestic.couped, Course.set): a pledge binds the government that gave it and dies with it. The Bolsheviks repudiated
 * the Pact of London and signed at Brest-Litovsk on 3 March 1918 (en.wikipedia.org/wiki/Treaty_of_Brest-Litovsk).
 */
function overthrownSince(state: GameState, tag: string, since: string): boolean {
  const c = state.countries[tag];
  const forced = (how: string | undefined) => how === "coup" || how === "revolution" || how === "rising";
  const d = c?.domestic;
  return (d?.couped ?? "") > since || (forced(d?.changed?.how) && (d?.changed?.date ?? "") > since) || (forced(c?.course?.set.how) && (c?.course?.set.date ?? "") > since);
}

/**
 * Whether a government can strike another: over a land border whatever its fleet, its garrisons' included (garrisons.ts
 * withGarrisonContacts), or with the means to reach it (warMeans.ts attackMeans). A bloc is made with those who can strike the threat it stands against, however far apart: Britain, able to
 * strike Germany, guaranteed Poland on 31 March 1939 and allied with it on 25 August, some 1,450 km from Warsaw
 * (en.wikipedia.org/wiki/Anglo-Polish_military_alliance).
 */
export function canStrike(state: GameState, a: string, b: string, contacts: Set<string> | null): boolean {
  const land = contacts ? contacts.has(a < b ? `${a}|${b}` : `${b}|${a}`) : Boolean(tieOf(state, a, b).land);
  return land || !attackMeans(state, a, b, land).limited;
}

/**
 * Whether a government is too occupied to seal a bloc: in exile, cornered on a strip (engine/warEnd.ts), or holding none of
 * its own land. It fights beside others, but Poland's government in London founded no bloc and joined none.
 */
export function sealsNoBloc(state: GameState, tag: string, home?: Set<string>): boolean {
  const c = state.countries[tag];
  if (!c || c.exile || c.cornered) return true;
  if (home) return !home.has(tag);
  return !Object.values(state.regions).some((r) => r.owner === tag && r.controller === tag);
}

/** The governments that hold some of their own land. */
function holdingHome(state: GameState): Set<string> {
  const home = new Set<string>();
  for (const r of Object.values(state.regions)) if (r.owner === r.controller) home.add(r.owner);
  return home;
}

/**
 * Whether a peace has already given a claimant land of `of` (annals "ceded"): its claim is settled, no reason to enter
 * another war on `of`. The Soviet Union, eastern Poland its own by the treaty of 28 September 1939, entered no war on what
 * was left of Poland (en.wikipedia.org/wiki/German–Soviet_Frontier_Treaty).
 */
export function claimSettled(state: Pick<GameState, "annals">, tag: string, of: string): boolean {
  return (state.annals ?? []).some((a) => a.kind === "ceded" && a.from === of && a.to === tag);
}

/** Whether a fellow signatory of `tag`'s pledge of no separate peace against `enemy` fights `enemy` in a war other than `war`. */
function fellowFightsOn(state: GameState, tag: string, enemy: string, war: War): boolean {
  return (intentionsOf(state.scenarioId, state.variant).noSeparatePeace ?? []).some(
    (s) => state.date >= s.date && s.by.includes(tag) && s.against.includes(enemy) && s.by.some((x) => x !== tag && state.wars.some((w) => w.id !== war.id && !w.truce && ((w.attackers.includes(x) && w.defenders.includes(enemy)) || (w.defenders.includes(x) && w.attackers.includes(enemy))))),
  );
}

function pledged(state: GameState, kind: "surrender" | "noSeparatePeace", by: readonly string[], against: readonly string[], when: string): boolean {
  if (state.mode !== "historical") return false;
  const bound = (b: string, a: string, since: string) => {
    const war = warBetween(state, b, a);
    return war !== undefined && (kind === "noSeparatePeace" || war.since <= since) && !overthrownSince(state, b, since);
  };
  return (intentionsOf(state.scenarioId, state.variant)[kind] ?? []).some((s) => when >= s.date && by.some((b) => s.by.includes(b) && against.some((a) => s.against.includes(a) && bound(b, a, s.date))));
}

/** What is left of a member's will to fight against its will when it began the war, 0–1 (War.will; 1 where unknown). */
function willKept(state: GameState, war: War, tag: string, map?: Record<string, MapRegion> | null): number {
  const base = war.will?.[tag];
  return base ? Math.min(1, willToFight(state, tag, map) / base) : 1;
}

/**
 * Records each member's will to fight at the first turn it fights a war (War.will), read at the start of the turn
 * (engine/outcome.ts applyOutcome): a war declared during a turn is read at the start of the next.
 */
export function recordWill(state: GameState, map?: Record<string, MapRegion> | null): void {
  // The wars' course, read once: a recorded will changes nothing it rests on.
  let reading: Reading | undefined;
  for (const w of state.wars) {
    for (const tag of [...w.attackers, ...w.defenders]) {
      if (w.will?.[tag] !== undefined || !state.countries[tag]) continue;
      (w.will ??= {})[tag] = willToFight(state, tag, map, (reading ??= readState(state, map)));
    }
  }
}

/**
 * Whether the side holding a ceder's land has what it fights for, so takes a ceasefire on the line though much the
 * stronger (PM, 4 December 2026): its own side's land all back from the enemy, and then
 * - a war for part of the enemy's land (War.goal): that part held (warGoal.ts goalHeld);
 * - a government that wants the ceder's land (Aim "expand") without such a goal: never while the aim, weighed by the
 *   share of its will to fight it keeps since the war began (willKept), stays firm (CLAIM_FIRM) – it fights for all of it;
 * - one that claims land the ceder took from it (Aim "reclaim", annals.ts claimsOf): all of that land held;
 * - otherwise (a guardian, a threat stood up to): yes – the land back is what it fought for.
 * (History's pledges, IntentionSeeds.surrender and noSeparatePeace, bar the ceasefire before this is asked: armistice.) Armenia took the ceasefire of May 1994 while winning, Karabakh and the land around it held
 * (en.wikipedia.org/wiki/Bishkek_Protocol); the Allies of 1943–45 took none from Germany or Japan.
 */
function aimsHeld(state: GameState, war: War, holders: readonly string[], ceder: string, map?: Record<string, MapRegion> | null): boolean {
  const side = war.attackers.includes(holders[0]) ? war.attackers : war.defenders;
  const enemy = side === war.attackers ? war.defenders : war.attackers;
  if (Object.values(state.regions).some((r) => side.includes(r.owner) && enemy.includes(r.controller))) return false;
  if (side.some((t) => war.goal?.[t])) return goalHeld(state, war, side);
  for (const h of holders) {
    for (const a of state.countries[h]?.course?.aims ?? []) {
      if (a.target !== ceder) continue;
      // A state that chose a war of expansion holds its aim firmly when the war starts; the aim fades as its people's will
      // to fight falls from where it was then (War.will; warMeans.ts willToFight): weariness and the losses against its
      // people wear it down, as they wear down its war (PM, 4 December 2026).
      if (a.kind === "expand" && a.weight * willKept(state, war, h, map) >= CLAIM_FIRM) return false;
      if (a.kind === "reclaim" && claimsOf(state).some((c) => c.by === h && c.from === ceder && c.regions.some((id) => !side.includes(state.regions[id]?.controller ?? "")))) return false;
    }
  }
  return true;
}

/**
 * Whether a government fights on without hope (PM, 30 November 2026): its will broken (BROKEN) or its outlook hopeless – the
 * war sure to be lost as it reads it (warMeans.ts hopeOf at −1: its front only falling back, the enemy's means DECISIVE
 * times its own or more) – alone against `enemy` – no ally's army on its fronts in its wars with that enemy (besideOn) –
 * and its front falling back on its own soil: the enemy on its home land, none of the enemy's held. A government cedes on its army's outlook
 * while its people's will still holds: Finland's in March 1940, its people taking the terms as a shock (PM, 12 December
 * 2026). It may then sign away its soil with its army still standing, beside cannotFightOn's broken army and
 * lost interior: Finland at Moscow on 12 March 1940, the Mannerheim Line broken at Viipuri and the Allies' help not come;
 * Russia at Portsmouth on 5 September 1905, Sakhalin taken and the revolution at home. It weighs its hope by the front, not
 * by its weight on paper: Russia outweighed Japan several times over in 1905. China in 1937–45 signed nothing: its will
 * held, with Chongqing behind it. One with an ally's army holding its line beside it keeps its hope while it stands
 * there; an ally fighting on elsewhere does not keep it: France signed at Compiègne on 22 June 1940 with Britain still at
 * war. `will` is the government's will to fight, when the caller has it.
 */
/**
 * Whether an ally's army stands on a government's fronts in a war (PM, 12 December 2026): one of the ally's formations
 * holds a sector among the government's own formations' or on its land. An ally that fights on elsewhere – at sea, in the
 * air, in another theatre – leaves it alone: France signed on 22 June 1940 (en.wikipedia.org/wiki/Armistice_of_22_June_1940)
 * with the British Expeditionary Force taken off at Dunkirk from 26 May to 4 June (/Dunkirk_evacuation, oldid 1387322543)
 * and the last Allied troops leaving its western ports from 15 to 25 June (/Operation_Aerial, oldid 1370630563), Britain
 * fighting on. A war with no formations on record yet counts every ally in it.
 */
function besideOn(state: GameState, war: War, tag: string, ally: string): boolean {
  if (!war.units) return true;
  const front = new Set(war.units.filter((u) => u.tag === tag).flatMap((u) => u.sector));
  return war.units.some((u) => u.tag === ally && u.sector.some((id) => front.has(id) || state.regions[id]?.owner === tag));
}

export function hopeless(state: GameState, tag: string, enemy: string, map?: Record<string, MapRegion> | null, will?: number, reading = readState(state, map)): boolean {
  if ((will ?? willToFight(state, tag, map, reading)) >= BROKEN && hopeOf(state, tag, reading) > -1) return false;
  const theirs = new Set<string>();
  for (const w of state.wars) {
    if (w.truce) continue;
    const ours = w.attackers.includes(tag) ? w.attackers : w.defenders.includes(tag) ? w.defenders : null;
    const other = ours === w.attackers ? w.defenders : w.attackers;
    if (!ours || !other.includes(enemy)) continue;
    // A movement that owns no land yet (dormant) fights beside it at home while it has an army: the Communists' 150,000 in
    // 1939. Another state stands beside it only where its army does (besideOn).
    if (ours.some((x) => x !== tag && (state.countries[x]?.dormant ? (state.countries[x]?.economy?.troops ?? 0) > 0 : besideOn(state, w, tag, x)))) return false;
    other.forEach((x) => theirs.add(x));
  }
  if (!theirs.size) return false;
  const own = ownShares(state, map);
  let onItsSoil = false;
  for (const [id, r] of Object.entries(state.regions)) {
    if (own(id) === 0) continue;
    if (r.controller === tag && theirs.has(r.owner)) return false;
    if (r.owner === tag && theirs.has(r.controller)) onItsSoil = true;
  }
  return onItsSoil;
}

/**
 * Whether the enemy agrees to make peace: a dove, a beaten side, an inward-looking government, or one that seeks peace
 * itself. The chance it grants the peace a plan asks for, or undefined where the player's orders decide – a player who
 * governs; from the opposition or a ministry the country's peace is its government's, weighed as any other's: on the shares of
 * each side's land the enemy holds (`lost`, abroad.ts lostShares without the map, as castPlans reads them) and, for a war
 * for part of a land, the powers (`power`, as castPlans weighs them: relations.ts powers on plannerHolders).
 */
export function peaceChance(state: GameState, p: Plan, lost: Map<string, number>, power?: Map<string, number>, occupied?: () => Map<string, Map<string, number>>): number | undefined {
  const enemy = p.target;
  if (!enemy || (enemy === state.player && governs(state))) return undefined;
  // Passage asked as the war opens (forPassage): a defender with a backer and hope fights on. One without, alone and much
  // the weaker, yields by the odds though the invader already stands on its soil – Denmark on 9 April 1940, within hours;
  // one not outmatched yields only if it holds out for nothing, by its will, as a people yields any peace.
  const asked = p.cause === "passage" ? state.wars.find((w) => w.id === p.war) : undefined;
  if (asked) {
    if (backedAgainst(state, enemy, p.by)) return 0.05;
    const odds = combatPower(state, p.by) / Math.max(1e-9, combatPower(state, enemy));
    const base = 0.25 + (1 - hawkOf(state, enemy) / 100) * 0.4;
    const chance = clamp(base * yieldOf(willToFight(state, enemy)), LINE_FLOOR, 0.95);
    if (odds >= muchStronger()) return Math.max(chance, Math.min(0.95, 1 - 1 / odds));
    return holdsOut(state, enemy, p.by, asked, occupied ?? lazyOccupied(state)) ? 0.05 : chance;
  }
  // History's peace in the historical mode is taken, as history's was: the Soviet Union, its army bound for Poland, took
  // Japan's truce at Khalkhin Gol rather than fight on in the Far East.
  if (state.mode === "historical" && p.cause === "seeded") return 1;
  // Deterrence held the enemy back from more of a nuclear power's land, or a truce stands after the bomb was used in the war:
  // the peace offered is taken, a settlement rather than a resumed exchange (PM's rules A and B ii of 17 November).
  const war = state.wars.find((w) => w.id === p.war);
  if (war && (war.deterred?.includes(enemy) || (war.truce && war.truce.until > state.date && nuclearUsedIn(state, war)))) return NUCLEAR_PEACE;
  // One whose ally by treaty still fights the asker turns a separate peace down while it is neither bled nor in turmoil:
  // Japan turned down Germany's approaches in 1915 and 1916 (en.wikipedia.org/wiki/Japan_during_World_War_I). An asker
  // whose will is broken (BROKEN) sues for a surrender, not for a separate peace, and is not turned down on that ground:
  // Germany, its allies falling away, asked Wilson on 4 October 1918 for an armistice with all the Allies, and France and
  // Britain signed it together at Compiègne on 11 November (en.wikipedia.org/wiki/Armistice_of_11_November_1918). Each
  // enemy still weighs the offer on its own here.
  if (war && (lost.get(enemy) ?? 0) < 0.25 && homeFront(state, enemy).trouble < 0.5 && boundToFight(state, enemy, p.by, war) && willToFight(state, p.by) >= BROKEN) return 0.05;
  if (war && power && victimHolds(state, war, p.by, enemy, lost, power)) return 0.05;
  // A government sworn to no separate peace (IntentionSeeds.noSeparatePeace) neither asks for one nor grants one: Italy,
  // bound from the Treaty of London, fought Austria-Hungary on a line that hardly moved from May 1915 to Caporetto and
  // signed nothing alone. A sworn enemy still takes a broken asker's surrender with its allies, as above – in the one war
  // they fight it in together, never alone while a fellow signatory fights the asker in a war of its own: the Soviet Union,
  // bound by the Declaration by United Nations, took no peace from Germany apart from Britain and the United States.
  if (war && (pledged(state, "noSeparatePeace", [p.by], [enemy], state.date) || (pledged(state, "noSeparatePeace", [enemy], [p.by], state.date) && (willToFight(state, p.by) >= BROKEN || fellowFightsOn(state, enemy, p.by, war))))) return 0;
  // A victim holds out for its land, not for war: a broken aggressor's peace that gives it back is weighed as any other
  // (withdraws); one that would keep it is turned down.
  const holds = Boolean(war) && holdsOut(state, enemy, p.by, war!, occupied ?? lazyOccupied(state));
  const leaves = holds && war!.attackers.includes(p.by) && willToFight(state, p.by) < BROKEN;
  if (holds && !leaves) return 0.05;
  const own = (state.plans ?? []).some((x) => !x.end && x.kind === "peace" && x.by === enemy && x.war === p.war);
  // An atomic power that asks for peace from high on its escalation ladder in this war is heard: its threats, alert or strikes weigh (engine/nuclear.ts).
  const rung = state.atom?.ladder?.[p.by];
  const brink = rung && rung.war === p.war && rung.against === enemy ? LADDER_PEACE * rung.step : 0;
  const base = 0.25 + (1 - hawkOf(state, enemy) / 100) * 0.4 + (reachOfCourse(state, enemy) < 35 ? 0.2 : 0) + (own ? 0.4 : 0) + brink;
  const claim = claimsFrom(state, enemy, p.by, false) && (lost.get(p.by) ?? 0) < CLAIM_WON;
  // A war for part of its land, its goal taken, by an enemy much the stronger (muchStronger) on the forces in being (arsenal.ts combatPower,
  // the measure the ratio is checked on), with no ally fighting beside it: it signs by the odds. Romania gave up Bessarabia
  // and Northern Bukovina to the Soviet ultimatum of 26 June 1940 within two days, alone against a Red Army many times its
  // size (en.wikipedia.org/wiki/Soviet_occupation_of_Bessarabia_and_Northern_Bukovina).
  const theirs = war?.attackers.includes(enemy) ? war.attackers : war?.defenders;
  // So does any peace on the line offered to it alone: the Moscow Peace of 12 March 1940, Finland ceding Karelia on the line
  // held, came of the Soviet Union's offensive, not of a claim's peace.
  const odds = power && (p.cause === "claim" || onTheLine(state, war, lost, p.by, enemy)) && theirs?.length === 1 ? combatPower(state, p.by) / Math.max(1e-9, combatPower(state, enemy)) : 0;
  const outmatched = (chance: number) => (odds >= muchStronger() ? Math.max(chance, Math.min(0.95, 1 - 1 / odds)) : chance);
  if (!leaves && (onTheLine(state, war, lost, p.by, enemy) || claim)) {
    // Offered on the line by a planner ahead on the map or holding its war's goal, the peace takes the land it holds; offered by a planner the enemy
    // claims land from, it leaves that land where it is. A people with the will to win it back refuses (China would not
    // cede its coast to Japan nor sign away Manchuria, Ukraine would not give up its south); one worn down or broken signs
    // (Finland in March 1940).
    // A peace that leaves the granter what it claims and holds already is its aim reached: weighed as a peace it sought
    // itself, not against its will to fight. The Soviet Union took the Moscow Peace of 12 March 1940, with more than it had
    // claimed in October 1939, while its own will stood high.
    if (claim && war && claimTaken(state, war, enemy, p.by)) return outmatched(clamp(base + (own ? 0 : 0.4), LINE_FLOOR, 0.95));
    return outmatched(clamp(base * yieldOf(willToFight(state, enemy)), LINE_FLOOR, 0.95));
  }
  return outmatched(clamp(base + (lost.get(enemy) ?? 0), 0.05, 0.95));
}


/**
 * Whether an aggressor's peace gives back what it holds of its victims' land – status quo ante, or better for the victim,
 * which keeps what it holds of the aggressor's (peaceSettlement off the line, as the player's peace in warEnd.ts
 * peaceAsked): its will broken (warMeans.ts BROKEN) while the victim holds out on its land (holdsOut). A beaten aggressor
 * leaves rather than fight on for ever: the Soviet Union out of Afghanistan by the Geneva Accords of 14 April 1988, Japan
 * out of China only with its surrender in 1945. Iraq's offers of June 1982 to go back to the border were refused while Iran
 * held Iraqi land, which the land balance already weighs.
 */
function withdraws(state: GameState, war: War, asker: string, enemy: string, occupied: () => Map<string, Map<string, number>>, map?: Record<string, MapRegion> | null, neighbors?: Record<string, string[]> | null): boolean {
  if (!war.attackers.includes(asker) || !war.defenders.includes(enemy)) return false;
  return willToFight(state, asker, map) < BROKEN && holdsOut(state, enemy, asker, war, occupied, map, neighbors);
}

/**
 * Whether a government its enemy attacked holds out for the aggressor's defeat rather than take the peace it asks: its side
 * OUTMATCHED times the aggressor's or more (the powers castPlans weighs), neither bled (a quarter of its land lost) nor in
 * turmoil at home, the war younger than the four years any government tires at (openPlans' weariness), and the aggressor's
 * will not yet broken (warMeans.ts BROKEN: a broken aggressor's peace is a surrender, and is taken). The Allies, struck by
 * an Axis that the United States alone outweighed many times, answered with unconditional surrender (Casablanca, 24 January
 * 1943: en.wikipedia.org/wiki/Casablanca_Conference) and took Japan's only once it gave in (14 August 1945).
 */
function victimHolds(state: GameState, war: War, asker: string, enemy: string, lost: Map<string, number>, power: Map<string, number>): boolean {
  if (!war.attackers.includes(asker) || !war.defenders.includes(enemy)) return false;
  const sum = (tags: readonly string[]) => tags.reduce((s, x) => s + (power.get(x) ?? 0), 0);
  if (sum(war.defenders) < OUTMATCHED * sum(war.attackers)) return false;
  if ((lost.get(enemy) ?? 0) >= 0.25 || homeFront(state, enemy).trouble >= 0.5 || yearsBetween(war.since, state.date) >= 4) return false;
  return willToFight(state, asker) >= BROKEN;
}

/**
 * A national movement's homeland (scenarios/movements.ts: its regions) and who fights for it as its own: the movement, and the
 * state that claims it (claimedBy). Each region's claimants.
 */
const HOMELAND: ReadonlyMap<string, ReadonlySet<string>> = (() => {
  const out = new Map<string, Set<string>>();
  for (const s of NATIONAL_SEEDS)
    for (const id of s.regions) {
      const set = out.get(id) ?? new Set<string>();
      set.add(s.tag);
      if (s.claimedBy) set.add(s.claimedBy);
      out.set(id, set);
    }
  return out;
})();

/**
 * Whether a government stands with another in a war: beside it in the war, allied to it, sworn to defend it or sworn to by it
 * (a "protect" aim), or arming it or armed by it (GameState.aid).
 */
function standsBeside(state: GameState, tag: string, x: string, war: War): boolean {
  const word = (a: string, b: string) => (state.countries[a]?.course?.aims ?? []).some((y) => y.kind === "protect" && y.target === b);
  const armed = (state.aid ?? []).some((y) => (y.by === tag && y.to === x) || (y.by === x && y.to === tag));
  return war.defenders.includes(x) || allied(state, tag, x) || word(tag, x) || word(x, tag) || armed;
}

/**
 * The aggressor of a war fought for passage or compliance, not land (PlanSeed.passage): the war's own seeded plan says so.
 * Its terms are its army on the defender's land in an alliance with it (Alliance.garrison), no territory.
 */
export function forPassage(state: GameState, war: War): string | undefined {
  const seeds = intentionsOf(state.scenarioId, state.variant).dated;
  return (state.plans ?? []).find((p) => p.kind === "war" && p.war === war.id && war.attackers.includes(p.by) && seeds.some((s) => s.passage && `seed-${s.id}` === p.id))?.by;
}

/**
 * Two governments now at war with each other leave any war they fought on one side of: a member leaves the side its
 * leader (the side's first, who began or was struck first) has turned on, or that it turned on – the leader stays. The
 * Soviet Union, struck by Germany on 22 June 1941, fought on no side of Germany's. Where neither leads, the one struck
 * stays and the striker leaves.
 */
function partSides(next: GameState, by: string, target: string, applied: AppliedChange[]): void {
  for (const w of [...next.wars]) {
    const side = w.attackers.includes(by) && w.attackers.includes(target) ? w.attackers : w.defenders.includes(by) && w.defenders.includes(target) ? w.defenders : null;
    if (!side) continue;
    leaveWar(next, w, side[0] === by ? target : by, applied);
  }
}

/** Whether a war plan asks passage, not land (PlanSeed.passage). */
function asksPassage(state: GameState, p: Plan): boolean {
  return p.kind === "war" && intentionsOf(state.scenarioId, state.variant).dated.some((s) => s.passage && `seed-${s.id}` === p.id);
}

/**
 * Passage granted: no land changes hands; the aggressor's army stays on the defender's soil under an alliance between them
 * (Alliance.garrison) – the Japanese–Thai alliance of 21 December 1941 followed the armistice of the 8th.
 */
function grantPassage(next: GameState, p: Plan, war: War, at: { turn: number; when: string }, made: () => number, applied: AppliedChange[]): void {
  endWar(next, war, applied);
  passageBloc(next, { id: `a${at.turn}-p${made()}`, by: p.by, target: p.target!, key: p.id, plan: p.id }, at, applied);
}

/** The alliance a passage granted leaves: the aggressor's army on the defender's soil by its leave (Alliance.garrison), for a bloc's term. `key` seeds its dice. */
export function passageBloc(next: GameState, bloc: { id: string; by: string; target: string; key: string; plan?: string }, at: { turn: number; when: string }, applied: AppliedChange[]): void {
  const members = [bloc.by, bloc.target];
  const term = BLOC_TERM[0] + Math.floor(roll(next.seed ?? next.id, at.turn, `term:${bloc.key}`) * (BLOC_TERM[1] - BLOC_TERM[0] + 1));
  const made: Alliance = { id: bloc.id, name: blocName(next, "alliance", members), members, since: at.when, founder: bloc.by, until: addYears(at.when, term), garrison: bloc.by };
  next.alliances.push(made);
  applied.push({ kind: "alliance", alliance: made.id, name: made.name, members: [...members], ...(bloc.plan ? { plan: bloc.plan } : {}) });
}

/**
 * A war for passage is offered and answered in the step it opens, before any third party pledges, arms or joins that turn:
 * Denmark gave in within some two hours on 9 April 1940, before a British word could reach it, while Belgium refused in
 * 1914 on a guarantee given in 1839. The offer stands in the plans, done or refused, so it is made once. A player who governs
 * answers on its own turn (the offer opened by advanceIntentions).
 */
function answerPassage(next: GameState, p: Plan, war: War, at: { turn: number; when: string }, made: () => number, applied: AppliedChange[]): void {
  if (!p.target || (p.target === next.player && governs(next)) || !asksPassage(next, p) || !war.attackers.includes(p.by) || !war.defenders.includes(p.target)) return;
  const offer: Plan = { id: `${p.id}-passage`, kind: "peace", by: p.by, target: p.target, war: war.id, cause: "passage", stage: "action", since: at.when, moved: at.when };
  const chance = peaceChance(next, offer, lostShares(next));
  if (chance === undefined) return;
  (next.plans ??= []).push(offer);
  const yes = roll(next.seed ?? next.id, at.turn, `peace:${offer.id}`) < chance;
  if (yes) grantPassage(next, offer, war, at, made, applied);
  offer.end = { date: at.when, turn: at.turn, how: yes ? "done" : "failed", why: yes ? "carried-out" : "refused" };
}

/**
 * Whether a defender asked for passage has a backer and hope: one bound to it before the war – allied to it, sworn to
 * defend it, arming it – not one merely at war with the aggressor elsewhere (Britain and France were at war with Germany
 * when Denmark yielded), and, with its backers and all already in the field against the aggressor, not much the
 * weaker than the aggressor on the forces in being (muchStronger) – Belgium's hope was the Entente's armies.
 * Belgium, under Britain's guarantee of 1839, refused Germany passage on 3 August 1914 and fought
 * (en.wikipedia.org/wiki/German_invasion_of_Belgium_(1914)); Thailand, with Britain unable to help, granted Japan's
 * within hours on 8 December 1941 (en.wikipedia.org/wiki/Japanese_invasion_of_Thailand).
 */
function backedAgainst(state: GameState, tag: string, aggressor: string): boolean {
  const sworn = (x: string) => (state.countries[x]?.course?.aims ?? []).some((y) => y.kind === "protect" && y.target === tag);
  const arms = (x: string) => (state.aid ?? []).some((y) => y.by === x && y.to === tag);
  const backers = Object.keys(state.countries).filter((x) => x !== tag && x !== aggressor && !state.countries[x]?.exile && !allied(state, x, aggressor) && (allied(state, tag, x) || sworn(x) || arms(x)));
  if (!backers.length) return false;
  const field = [...enemiesOf(state, aggressor)].filter((x) => !state.countries[x]?.exile);
  const side = [...new Set([tag, ...backers, ...field])].reduce((n, x) => n + combatPower(state, x), 0);
  return combatPower(state, aggressor) < muchStronger() * side;
}

/**
 * Whether a government on the side an aggressor attacked holds out for the aggressor's defeat, neither asking for peace nor
 * taking one: while the aggressor's side holds more land of those fighting the aggressor that it stands with (enemiesOf –
 * every war counted, as armistice weighs it – beside it, allied, sworn or armed) than they hold of its side. Britain and France turned down Hitler's peace
 * offer of 6 October 1939 with Poland occupied (en.wikipedia.org/wiki/Phoney_War); China fought Japan from 1937 to 1945
 * without a truce; the Soviet Union, invaded, made none; the United States, struck at Pearl Harbor, fought for Japan's
 * surrender. It gives up as a people gives up, by the same rules as any other:
 * - its will broken (warMeans.ts BROKEN);
 * - its state collapsed (warMeans.ts cannotFightOn: the field army broken, or the capital and most of its people taken with
 *   nothing behind them): France at Compiègne on 22 June 1940, Britain fighting on; Belgium's king on 28 May 1940;
 * - alone against the aggressor – no one else at war with it – and much the weaker on the forces in being (muchStronger),
 *   by the odds: Finland at Moscow on 12 March 1940, Romania in June 1940.
 * A movement's homeland held by the movement or by the state that claims it (scenarios/movements.ts) is not counted: a war
 * over whose land it is stops on the line held, as Abkhazia's (1993), Transnistria's (1992) and Karabakh's (1994) did.
 * A government in exile (Country.exile) has collapsed already and carries the war on while others fight the aggressor:
 * Poland's in London, Norway's, the Netherlands'. Without the map the collapse is weighed on the army alone.
 */
export function holdsOut(
  state: GameState,
  tag: string,
  aggressor: string,
  war: War,
  occupied: () => Map<string, Map<string, number>>,
  map?: Record<string, MapRegion> | null,
  neighbors?: Record<string, string[]> | null,
  read: () => Reading = () => readState(state, map),
): boolean {
  if (!war.attackers.includes(aggressor) || !war.defenders.includes(tag)) return false;
  // Each side as a coalition, every war counted: all who fight the aggressor, and all who fight the victim – China retaking
  // Manchukuo's land counts against Japan's hold as Japan's holding China's counts for the United States' holding out.
  // Those it stands with: in this war beside it, its allies, those it has given its word to or that gave theirs, those it
  // arms or that arm it. The United States, aiding China and sworn to it, counted Japan's hold on China; Thailand, struck
  // on 8 December 1941 with ties to none of Japan's enemies, stood alone and yielded that day
  // (en.wikipedia.org/wiki/Japanese_invasion_of_Thailand).
  const others = [...enemiesOf(state, aggressor)].filter((x) => x !== tag && standsBeside(state, tag, x, war));
  const victims = [tag, ...others];
  // One at war with the aggressor itself is on no side of its: the Soviet Union, still among the attackers of the war on
  // Poland when Germany struck it on 22 June 1941.
  const aggressors = [...new Set([...war.attackers, ...enemiesOf(state, tag)])].filter((x) => x === aggressor || !warBetween(state, x, aggressor));
  const count = (owners: readonly string[], holders: readonly string[]) => owners.reduce((n, v) => n + holders.reduce((m, h) => m + (occupied().get(v)?.get(h) ?? 0), 0), 0);
  // A movement's homeland held by the movement or the state that claims it is a war over whose land it is, not an attack on
  // the victim's: such wars stopped on the line held (Abkhazia, Transnistria, Karabakh – ARMISTICE_QUIET).
  let homeland = 0;
  for (const [id, claimants] of HOMELAND) {
    const r = state.regions[id];
    if (r && r.owner !== r.controller && victims.includes(r.owner) && aggressors.includes(r.controller) && claimants.has(r.controller)) homeland += 1;
  }
  if (count(victims, aggressors) - homeland <= count(aggressors, victims)) return false;
  if (state.countries[tag]?.exile) return others.length > 0;
  const reading = read();
  if (willToFight(state, tag, map, reading) < BROKEN) return false;
  if (cannotFightOn(state, tag, aggressors, map, neighbors, reading)) return false;
  // Alone: no one else in the field against the aggressor. A government in exile has collapsed already and holds no front:
  // Finland signed at Moscow on 12 March 1940 though Poland's government in exile was at war with the Soviet Union too,
  // while China fighting Japan stood by the United States.
  const beside = others.some((x) => !state.countries[x]?.exile);
  return !(!beside && war.defenders.length === 1 && combatPower(state, aggressor) >= muchStronger() * combatPower(state, tag));
}

/**
 * The war two countries are fighting, not one stilled by a truce. A ceasefire is no peace: the guns stay silent until a
 * side breaks it (engine/foreign.ts), and a war planned across it does – HTS on Aleppo, 27 November 2024, after the Idlib
 * truce of March 2020; Azerbaijan in Karabakh in September 2020. Without it a war frozen under a truce on the start date
 * lasted for ever: Syria's of 2011 in a run from 2022.
 */
function fightingBetween(state: Pick<GameState, "wars">, a: string, b: string): War | undefined {
  return state.wars.find((w) => !w.truce && ((w.attackers.includes(a) && w.defenders.includes(b)) || (w.attackers.includes(b) && w.defenders.includes(a))));
}

/** A plan overtaken or made pointless by the state of the world before it moves. */
function settle(w: World, p: Plan): PlanEnd | null {
  const { state } = w;
  if (!stands(w, p.by) || p.by === state.player) return "overtaken";
  switch (p.kind) {
    case "war":
      if (!p.target || !stands(w, p.target)) return "target-gone";
      if (fightingBetween(state, p.by, p.target)) return "overtaken";
      // A treaty's war is called off once its target is at peace with every power the treaty joined (PlanSeed.treaty).
      if (p.cause === "seeded" && !treatyHolds(state, p)) return "overtaken";
      // Passage already granted – the planner's army stands on the target's land by their alliance (grantPassage, or the game
      // master's own copy of it this turn): the war's aim is had.
      if (asksPassage(state, p) && state.alliances.some((a) => a.garrison === p.by && a.members.includes(p.target!) && a.members.length === 2)) return "carried-out";
      // A bilateral ally is never attacked; members of a larger bloc are braked at the brink (crisisRates).
      if (closeAllies(state, p.by, p.target)) return "compromise";
      return null;
    case "join": {
      const war = state.wars.find((x) => x.id === p.war);
      if (!war) return "target-gone";
      if (war.attackers.includes(p.by) || war.defenders.includes(p.by)) return "overtaken";
      return null;
    }
    case "peace": {
      const war = state.wars.find((x) => x.id === p.war);
      if (!war || !(war.attackers.includes(p.by) || war.defenders.includes(p.by))) return "overtaken";
      // A government its enemy attacked drops a peace it asked for once it holds out again (holdsOut): the bar on asking
      // binds the plan's whole life, not its opening alone. Britain asked for none while Germany held Poland.
      if (p.target && p.cause !== "seeded" && holdsOut(state, p.by, p.target, war, w.occupied ?? lazyOccupied(state))) return "government";
      return null;
    }
    case "leave": {
      const bloc = state.alliances.find((a) => a.id === p.bloc);
      return !bloc || !bloc.members.includes(p.by) ? "overtaken" : null;
    }
    case "bloc": {
      // A bloc against a government the planner has since come to fight beside is given up: a plan opened before the war was
      // otherwise carried out in it, and Hungary, beside Germany against Yugoslavia, sealed an alliance with Britain against
      // Germany in May 1941 (a run of 13 December 2026) – which then kept Yugoslavia's government from Britain (warEnd.ts exileHost).
      if (p.target && fightsBeside(state, p.by, p.target)) return "compromise";
      if (p.bloc) {
        const bloc = state.alliances.find((a) => a.id === p.bloc);
        if (!bloc) return "target-gone";
        if (bloc.members.includes(p.by)) return "overtaken";
        // A bilateral treaty takes no third party, and no treaty is signed with a government relations are broken with.
        if (p.cause !== "seeded" && (!isOpen(bloc) || bloc.members.some((m) => relationsOf(state, p.by, m) === "broken"))) return "refused";
        return unwelcome(w, p.by, bloc) ? "refused" : null;
      }
      const partners = (p.partners ?? []).filter((x) => stands(w, x));
      if (!partners.length) return "target-gone";
      // Done when every partner already shares a bloc of this kind or a stronger one with the planner.
      if (partners.every((x) => allied(state, p.by, x) || (p.blocKind === "pact" && pacted(state, p.by, x)))) return "overtaken";
      return partners.every((x) => relationsOf(state, p.by, x) === "broken") ? "refused" : null;
    }
    default:
      return settlePeaceful(state, p, (tag) => stands(w, tag));
  }
}

/** One plan through the period, in steps of about a week. */
function walk(w: World, plan: Plan, steps: number, dt: number, lost: Map<string, number>, choice?: PlanChoice, brink = false): PlanMove {
  const { state } = w;
  const p: Plan = { ...plan, ...(plan.partners ? { partners: [...plan.partners] } : {}) };
  const move: PlanMove = { plan: p.id, passed: [], stage: p.stage };
  const settled = settle(w, p);
  if (settled) return { ...move, end: { how: howFor(settled), why: settled, date: state.date } };
  if (brink && p.kind === "war" && p.target && (p.stage === "preparation" || p.stage === "decision")) {
    const b = brinkOf(w, { ...p, target: p.target });
    const r2 = (x: number) => Math.round(x * 100) / 100;
    move.brink = { ratio: r2(b.s.ratio), means: r2(b.means.factor), odds: r2(b.odds) };
  }
  // The game master's word on the plan stands in for the dice (engine/decisions.ts). A government that backs down drops it
  // on the period's first day; backing out of a war it is bound to by treaty is a refusal its allies remember
  // (endPlan's "stood-aside"). A plan the master keeps going (go, hold, fight-on, seek-peace) does not fade this period.
  if (choice === "stand-down") {
    const why: PlanEnd = p.kind === "join" && p.cause === "treaty" ? "refused" : "government";
    return { ...move, end: { how: howFor(why), why, date: state.date } };
  }
  const kept = choice !== undefined && choice !== "accept" && choice !== "refuse";
  const reachAction = (date: string) => {
    move.acts = date;
    if (p.kind !== "peace" && p.kind !== "deal" && p.kind !== "talks") return;
    // The other side's yes: to peace, to a trade agreement, to talks.
    const chance = p.kind === "peace" ? peaceChance(state, p, lost, w.power, w.occupied) : acceptChance(state, p);
    if (chance === undefined) return;
    if (p.kind === "peace") move.chance = chance;
    move.accepted = choice === "accept" ? true : choice === "refuse" ? false : roll(state.seed ?? state.id, state.turn, `${p.kind === "peace" ? "peace" : "accept"}:${p.id}`) < chance;
    if (!move.accepted) move.end = { how: "failed", why: "refused", date };
  };
  if (p.stage === "action") reachAction(state.date);
  let moved = p.moved;
  // The steps' days stay inside the period: a twelfth of a year runs past the end of February.
  const to = addStep(state.date, state.step, state.hour);
  const within = (date: string) => (date > to ? to : date);
  // A stage the dice passed in a period that ended before its day passes on that day, with no new roll: Britain's
  // declaration of 3 September 1939 falls on the 3rd on turns of a day as on a week's.
  if (p.paced && p.stage !== "action") {
    if (p.paced > to) return { ...move, stage: p.stage, paced: p.paced };
    p.stage = nextStage(p);
    moved = p.paced;
    move.passed.push({ stage: p.stage, date: p.paced });
    if (p.stage === "action") reachAction(p.paced);
  }
  for (let k = 0; k < steps && p.stage !== "action" && !move.end; k++) {
    const start = within(addYears(state.date, k * dt));
    const end = within(addYears(state.date, (k + 1) * dt));
    const r = rates(w, p, start);
    if (yearsBetween(moved, end) < r.min) continue;
    // A crisis held at the brink stays there; a side that fights on does not ask for peace this period.
    if ((choice === "hold" && p.stage === "decision") || (choice === "fight-on" && nextStage(p) === "action")) break;
    // "go" carries a plan over the brink at its first chance, "seek-peace" brings the request as soon as the stages allow.
    // Neither skips a stage's least time (r.min) – a war still needs its preparation – nor moves a plan the engine holds
    // back (no advance). Elsewhere the dice's own roll stands, so a choice never moves a plan less far than the dice would.
    const sure = r.advance > 0 && (choice === "seek-peace" || (choice === "go" && p.stage === "decision"));
    const fades = 1 - Math.exp(-Math.max(0, r.fade) * dt);
    const climbs = 1 - Math.exp(-Math.max(0, r.advance) * dt);
    const x = roll(state.seed ?? state.id, state.turn, `plan:${p.id}:${k}`);
    if (!sure && x < fades) {
      if (kept) continue;
      move.end = { how: howFor(r.why), why: r.why, date: end, ...(r.because ? { because: r.because } : {}) };
      break;
    }
    if (!sure && x >= fades + (r.strike ? 1 : climbs)) continue;
    // A stage of days is dated by its pace from where the plan stood: a guarantor's ultimatum, then its declaration. One
    // whose day falls past the period waits for it (Plan.paced), as the same days would in one longer turn.
    const soon = r.soon !== undefined ? addYears(moved > start ? moved : start, r.soon) : undefined;
    // History's war strikes on its day when that day falls within the step: to the brink and over it in the same week.
    const striking = Boolean(p.due && heldToDay(state, p) && yearsBetween(start, p.due!) < STRIKE && yearsBetween(p.due!, start) < FORTNIGHT);
    // And a stage to the brink or over it whose day of history falls past the period waits for that day too: Britain's
    // declaration in the historical mode on the 3rd, not on a day's turn ending on the 2nd.
    const upTo = nextStage(p);
    const due = (upTo === "action" || upTo === "decision") && striking && p.due! > to ? p.due! : undefined;
    const wait = soon && soon > to ? soon : due;
    if (wait) {
      move.paced = wait;
      break;
    }
    p.stage = upTo;
    const day = soon && soon <= end ? soon : (p.stage === "action" || p.stage === "decision") && striking && p.due! >= start && p.due! <= end ? p.due! : end;
    moved = day;
    // A crisis tells what drove it on: the incident it grew from, a patron's backing, a diversion from trouble at home.
    const because = p.kind === "war" && p.target ? growthBecause(state, standoff(w, p), p, p.stage) : undefined;
    move.passed.push({ stage: p.stage, date: day, ...(because ? { because } : {}) });
    // Partners are asked once the plan is prepared: those that refuse drop out, and a plan that needed them fails.
    if (p.stage === "preparation" && (p.kind === "war" || (p.kind === "bloc" && !p.bloc)) && p.partners?.length) {
      const refused = p.partners.filter((x) => x === state.player || roll(state.seed ?? state.id, state.turn, `partner:${p.id}:${x}`) >= partnerChance(w, p, x));
      if (refused.length) {
        move.refused = refused;
        p.partners = p.partners.filter((x) => !refused.includes(x));
        const alone = p.kind === "bloc" ? !p.partners.length : !p.partners.length && p.target !== undefined && balance(w, p.by, p.target, []) < 0.8;
        if (alone) move.end = { how: "failed", why: "refused", date: end };
      }
    }
    if (p.stage === "action") reachAction(day);
    // A war climbs from the brink (decision) to action, an entry into a war from mobilising (preparation): both on the day.
    else if (((p.stage === "decision" || (p.kind === "join" && p.stage === "preparation")) && striking && !move.end) || (soon && !move.end)) k -= 1;
  }
  move.stage = p.stage;
  return move;
}

/**
 * The dice for every live plan in the coming period, cast from the state
 * before it. The same state casts the same dice, on the server that writes
 * the prompt and checks the answer and in the browser that applies it. The
 * game master's choices (`choices`, by plan: engine/decisions.ts) stand in
 * for the dice on their plans. With `brink` each war plan getting ready or at
 * the brink carries the figures it weighs there (PlanMove.brink), for the
 * briefing; the dice are the same either way.
 */
export function castPlans(state: GameState, choices?: ReadonlyMap<string, PlanChoice>, opts: { brink?: boolean; neighbors?: Record<string, string[]> | null } = {}): PlanMove[] {
  const live = (state.plans ?? []).filter((p) => !p.end);
  if (!live.length) return [];
  const holders = plannerHolders(state);
  const w: World = { state, power: powers(state, holders), holders, occupied: lazyOccupied(state), neighbors: opts.neighbors };
  const years = STEP_YEARS[state.step];
  const steps = Math.max(1, Math.round(years * 52));
  const lost = lostShares(state);
  return settleByTalks(
    state,
    live.map((p) => walk(w, p, steps, years / steps, lost, choices?.get(p.id), opts.brink)),
  );
}

/**
 * Talks that reach an accord this period defuse the crisis between the two:
 * a war plan between them that has not struck by the day of the accord
 * fades with it, as a compromise (or the mediator's, when one worked for it).
 */
function settleByTalks(state: GameState, moves: PlanMove[]): PlanMove[] {
  const plans = new Map((state.plans ?? []).map((p) => [p.id, p]));
  const accords = moves.flatMap((m) => {
    const p = plans.get(m.plan);
    return p?.kind === "talks" && p.target && m.stage === "action" && !m.end && m.accepted !== false ? [{ a: p.by, b: p.target, date: m.acts ?? state.date, crisis: p.origin, mediator: p.mediator }] : [];
  });
  if (!accords.length) return moves;
  let lens: Lens | undefined;
  return moves.map((m) => {
    const p = plans.get(m.plan);
    if (p?.kind !== "war" || !p.target) return m;
    const accord = accords.find((x) => (x.a === p.by && x.b === p.target) || (x.a === p.target && x.b === p.by));
    // A crisis that ended, or struck, before the accord keeps its own end.
    if (!accord || (m.end && m.end.date <= accord.date) || (m.stage === "action" && !m.end && (m.acts ?? state.date) <= accord.date)) return m;
    // History's war held to its day fades only by what the player changed (crisisRates `held`): talks of history's own
    // governments went as history's did – Hull's and Nomura's to the note of 26 November 1941, and Japan struck on
    // 7–8 December (en.wikipedia.org/wiki/Hull_note). The player's mediation still counts.
    if (heldToDay(state, p) && stillPlanned(state, p) && accord.mediator !== state.player) return m;
    const mediator = mediatorOf((lens ??= lensOf(state)), p.by, p.target);
    const passed = m.passed.filter((s) => s.date <= accord.date);
    const end = mediator && accord.crisis === p.id ? { why: "mediation" as const, because: { kind: "mediation" as const, country: mediator.tag } } : { why: "compromise" as const, because: { kind: "talks" as const } };
    return { plan: m.plan, passed, stage: passed.at(-1)?.stage ?? p.stage, ...(m.refused ? { refused: m.refused } : {}), end: { how: "faded" as const, date: accord.date, ...end } };
  });
}

/** The plans that reach action this period, as they will act: partners that refused left out, a refused peace not among them. */
function acting(state: GameState, moves: PlanMove[]): Plan[] {
  const out: Plan[] = [];
  for (const m of moves) {
    if (m.stage !== "action" || m.end) continue;
    const p = state.plans?.find((x) => x.id === m.plan);
    if (p) out.push({ ...p, stage: "action", partners: (p.partners ?? []).filter((x) => !m.refused?.includes(x)) });
  }
  return out;
}

/** Whether a text speaks of a country: by one of its names, in any of the three languages and in any case (engine/warOrders.ts saysName). */
export const agreementNames = (state: Pick<GameState, "countries">, text: string, tag: string): boolean => saysName(state, text, tag);

/**
 * Whether a government agreed with the player this turn: in a diplomatic
 * answer, or at a meeting the player held – there by an agreement that is
 * its own: the only other government at the table, or one the agreement
 * names. An agreement of three does not bind a fourth who sat by.
 */
export function agreedWithPlayer(state: GameState, tag: string): boolean {
  return (
    (state.diplomacy[tag] ?? []).some((m) => m.turn === state.turn && m.from === "them" && m.stance === "agree") ||
    (state.summits ?? []).some(
      (s) =>
        s.live &&
        s.heldTurn === state.turn &&
        s.participants.includes(tag) &&
        (s.agreements ?? []).some((a) => s.participants.filter((p) => p !== state.player).length <= 1 || agreementNames(state, a, tag)),
    )
  );
}

/**
 * Whether a government that said yes to the player would really go so far.
 * Its "agree" is the game master's word, and a game master talked round in a
 * letter says yes to anything: joining a war or a military treaty is a step
 * the engine weighs itself – trust and the treaties it already has with the
 * player for it; tension, broken relations and a treaty with those it would
 * have to fight against it – and rolls once a turn. A war is the graver
 * step. (The audit of 10 November: a word in a letter opened wars and blocs.)
 */
export function standsBy(state: GameState, tag: string, step: "war" | "treaty", against: readonly string[] = []): boolean {
  const player = state.player;
  if (relationsOf(state, tag, player) === "broken") return false;
  // Bound by a military treaty to one it would have to fight: never by a word.
  if (against.some((e) => e !== tag && allied(state, tag, e))) return false;
  const tie = tieOf(state, tag, player);
  const bond = allied(state, tag, player) ? 0.35 : pacted(state, tag, player) ? 0.15 : 0;
  const chance = clamp((step === "war" ? 0.1 : 0.3) + 0.6 * (tie.trust / 100) + bond - 0.3 * (tie.tension / 100), 0, 0.95);
  return roll(state.seed ?? state.id, state.turn, `agreed:${step}:${tag}`) < chance;
}

/** What the plans allow in a turn's answer (used by sanitizeOutcome). */
export interface PlanGate {
  /** A war's sides as the plans allow them, or null when nothing prepared it. */
  war(w: { attackers: string[]; defenders: string[] }): { attackers: string[]; defenders: string[] } | null;
  join(country: string, war: War, side: "attackers" | "defenders"): boolean;
  /** A bloc's members as the plans allow them, or null. */
  bloc(members: string[], kind: string): string[] | null;
  accession(country: string, bloc: Alliance): boolean;
  /** Whether a war may end as the answer says: the player's own, one a peace plan of it brings to an end this period, or one with a side left without land. */
  peace(war: War): boolean;
}

/**
 * The check on wars and military blocs. The player's government decides its
 * own; a country born this turn or without land (a secession) is free; any
 * other comes only from a plan that reaches action this period, and a
 * government that agreed with the player this turn may join the player –
 * where the engine's own weighing says it would go so far (standsBy). A war
 * among other governments ends only by a peace plan that reaches action, or
 * when a side has no land left to fight from. Without `moves` the plans are cast here, by the same borders (`neighbors`).
 */
export function planGate(state: GameState, isNew: (tag: string) => boolean, moves?: PlanMove[], ordered?: (defenders: string[]) => boolean, neighbors?: Record<string, string[]> | null): PlanGate {
  const acts = acting(state, moves ?? castPlans(state, undefined, { neighbors }));
  let contacts: Set<string> | null | undefined;
  const touching = () => (contacts ??= neighbors ? landContacts(state, neighbors) : null);
  const player = state.player;
  const free = (tag: string) => isNew(tag) || Boolean(state.countries[tag]?.dormant);
  return {
    war(w) {
      if ([...w.attackers, ...w.defenders].some(free)) return w;
      // The player's government decides its own wars – by its orders. A war the answer opens in its name that no order of the
      // turn and no directive under way asks for is not its war (`ordered`, from the turn's orders; without them, as before).
      // Where the player does not govern – the opposition, a minister, a general – the country's wars are its government's, as before.
      const mine = w.attackers.includes(player);
      if (mine && (!ordered || !governs(state) || ordered(w.defenders))) return w;
      const attackers = mine ? w.attackers.filter((a) => a !== player) : w.attackers;
      const plans = acts.filter((p) => p.kind === "war" && p.target && attackers.includes(p.by) && w.defenders.includes(p.target));
      if (!plans.length) return null;
      return {
        // Its planner's war, with the partners that can strike the target today; any other goes in by its own plan to join (openPlans, the pledges).
        attackers: attackers.filter((a) => plans.some((p) => p.by === a || (p.partners?.includes(a) && strikesNow(state, a, p.target!, touching())))),
        defenders: w.defenders.filter((d) => plans.some((p) => p.target === d)),
      };
    },
    join(country, war, side) {
      if (country === player || free(country)) return true;
      if (acts.some((p) => p.kind === "join" && p.by === country && p.war === war.id && p.side === side)) return true;
      const other = war[side === "attackers" ? "defenders" : "attackers"];
      if (acts.some((p) => p.kind === "war" && p.by === country && p.target && other.includes(p.target))) return true;
      return war[side].includes(player) && agreedWithPlayer(state, country) && standsBy(state, country, "war", other);
    },
    bloc(members, kind) {
      if ((kind !== "alliance" && kind !== "pact") || members.includes(player)) return members;
      const plan = acts.find((p) => p.kind === "bloc" && !p.bloc && members.includes(p.by) && p.partners?.some((x) => members.includes(x)));
      if (!plan) return null;
      const kept = members.filter((m) => m === plan.by || plan.partners?.includes(m));
      return kept.length >= 2 ? kept : null;
    },
    accession(country, bloc) {
      if (!(isMilitary(bloc) || isPact(bloc)) || country === player) return true;
      // No treaty while relations are broken (engine/envoys.ts).
      if (bloc.members.some((m) => relationsOf(state, country, m) === "broken")) return false;
      if (bloc.members.includes(player) && agreedWithPlayer(state, country) && standsBy(state, country, "treaty")) return true;
      return acts.some((p) => p.kind === "bloc" && p.by === country && p.bloc === bloc.id);
    },
    peace(war) {
      if (war.attackers.includes(player) || war.defenders.includes(player)) return true;
      if (acts.some((p) => p.kind === "peace" && p.war === war.id)) return true;
      // A side whose every member holds and fights in no province has nothing left to fight from.
      const holding = new Set<string>();
      for (const r of Object.values(state.regions)) {
        holding.add(r.controller);
        if (r.contested) holding.add(r.contested);
      }
      return !war.attackers.some((t) => holding.has(t)) || !war.defenders.some((t) => holding.has(t));
    },
  };
}

/** A country's name in each language. */
function names(state: GameState, tag: string): Localized {
  const n = state.countries[tag]?.name;
  if (n && typeof n !== "string") return n;
  return countryName(tag) ?? same(n ?? tag);
}

/**
 * The name the engine gives a war the game master did not name. Russian and
 * Ukrainian take the bare pair, which reads right after "Война:" or "Мир:"
 * and needs no grammatical case.
 */
export function warName(state: GameState, a: string, b: string): Localized {
  const x = names(state, a);
  const y = names(state, b);
  return { en: `${x.en}–${y.en} War`, ru: `${x.ru} – ${y.ru}`, uk: `${x.uk} – ${y.uk}` };
}

/** The name the engine gives a bloc the game master did not name, the same way. */
export function blocName(state: GameState, kind: "alliance" | "pact", members: string[]): Localized {
  const list = members.map((m) => names(state, m));
  const join = (l: keyof Localized, by: string) => list.map((x) => x[l]).join(by);
  return { en: `${join("en", "–")} ${kind === "alliance" ? "Alliance" : "Pact"}`, ru: join("ru", " – "), uk: join("uk", " – ") };
}

/** The crisis a plan belongs to: the war plan that talks were opened to defuse. */
const crisisOfPlan = (p: Pick<Plan, "kind" | "origin">): string | undefined => (p.kind !== "war" && p.origin && !/^[ig]\d/.test(p.origin) ? p.origin : undefined);

const change = (p: Plan, stage: PlanStage, because?: Because): AppliedChange => {
  const crisis = crisisOfPlan(p);
  const mediation = p.mediator ? { mediator: p.mediator, ...(p.envoy ? { envoy: p.envoy } : {}), ...(p.venue ? { venue: p.venue } : {}) } : {};
  return { kind: "plan", plan: p.id, type: p.kind, by: p.by, ...(p.target ? { target: p.target } : {}), stage, ...(p.policy ? { policy: p.policy } : {}), ...(p.lift ? { lift: true } : {}), ...(because ? { because } : {}), ...(crisis ? { crisis } : {}), ...mediation };
};

/** Whether a plan's stages and failures are news: every strategic plan, a peaceful one of a government that matters or aimed at the player; the light tier's are told only when they act. */
const told = (state: GameState, p: Plan) => isStrategic(p) || Boolean(state.countries[p.by]?.course) || p.target === state.player;

/** A plan ends: kept a few turns for the panel; a failure or a fade is news, and an ally that stood aside is remembered. */
function endPlan(next: GameState, p: Plan, end: { how: "done" | "failed" | "faded"; why: PlanEnd; date: string; because?: Because }, turn: number, applied: AppliedChange[]): void {
  p.end = { date: end.date, turn, how: end.how, why: end.why };
  if (end.how === "done" || !told(next, p)) return;
  const crisis = crisisOfPlan(p);
  applied.push({
    kind: "plan-end",
    plan: p.id,
    type: p.kind,
    by: p.by,
    ...(p.target ? { target: p.target } : {}),
    how: end.how,
    why: end.why,
    ...(p.policy ? { policy: p.policy } : {}),
    ...(p.lift ? { lift: true } : {}),
    ...(end.because ? { because: end.because } : {}),
    ...(crisis ? { crisis } : {}),
  });
  if (p.kind === "join" && end.why === "refused") for (const m of letDown(next, p)) remember(next, m, p.by, "stood-aside", -STOOD_ASIDE_TRUST, end.date);
}

/**
 * The trust a government loses with each ally it lets down by backing out of a war a treaty binds it to (endPlan's
 * "stood-aside"): a broken word weighs more than a partner's refusal to join a plan (15, carryOutPlans). The engine's own
 * weight, not a figure of history.
 */
export const STOOD_ASIDE_TRUST = 25;

/** The years a bloc founded in play runs, the dice's pick between the two (the briefing's bloc price reads it too) [est.]. */
export const BLOC_TERM = [10, 20] as const;

/**
 * Whether an ally by treaty (a military alliance, not a client's bond) of `tag` still fights `enemy` in a war other than
 * `war`: then its peace is a separate peace that leaves the ally alone.
 */
function boundToFight(state: GameState, tag: string, enemy: string, war: War): boolean {
  return state.alliances.some(
    (a) =>
      isMilitary(a) &&
      !isClientBond(state, a) &&
      a.members.includes(tag) &&
      a.members.some(
        (m) =>
          m !== tag &&
          state.wars.some((w) => w !== war && !w.truce && ((w.attackers.includes(m) && w.defenders.includes(enemy)) || (w.defenders.includes(m) && w.attackers.includes(enemy)))),
      ),
  );
}

/**
 * Whom a government backing out of going into a war lets down, and whose trust it costs (STOOD_ASIDE_TRUST): under a treaty
 * alone, the members of the side it was to join that are its allies or that it guards, each with a course to remember it.
 */
export function letDown(state: GameState, p: Plan): string[] {
  if (p.kind !== "join" || p.cause !== "treaty" || !p.side) return [];
  const war = state.wars.find((x) => x.id === p.war);
  return (war?.[p.side] ?? []).filter((m) => m !== p.by && state.countries[m]?.course && (allied(state, m, p.by) || state.countries[p.by]?.course?.aims.some((a) => a.kind === "protect" && a.target === m)));
}

/** What a peace a plan makes hands over (peaceSettlement). */
export interface PeaceTerms {
  /**
   * How: the asker cedes what the other side holds of its land ("cede"), each keeps what it holds ("line", offered by the
   * side ahead on the map or holding its war's goal: warGoal.ts onTheLine), or a civil war's worn-out side stops it (civilWar.ts civilPeace) – the line frozen, the rebels'
   * win, a secession's partition.
   */
  how: "cede" | "line" | "frozen" | "victory" | "partition";
  /** The provinces that change owner, in id order. */
  changes: { id: string; from: string; to: string }[];
  /** The provinces one side holds of the other's that go back to their owner with the peace (foreign.ts endWar). */
  back: number;
  /** Provinces held across a former member's armistice that pass to their holder's side as the war ends (armisticeClaims.ts), in id order. */
  across?: LandMoved[];
  /** A nation the asker leaves its land to (Plan.leaves), and the provinces it puts in its hands (movements.ts leftLand). */
  leaves?: { tag: string; ids: string[] };
}

/**
 * What the peace a plan asks for hands over if it is made now: the rule carryOut applies, read without touching the state,
 * so the briefing's price and the peace itself never part. `lost` is each country's share held by others (abroad.ts
 * lostShares without the map, as castPlans and carryOut read it); `map` decides a war goal's provinces and a civil war's
 * end. Null without the plan's war. `onLine` settles it on the line whatever the balance of land: an offer the player takes
 * as it was made (peaceOffers.ts).
 */
export function peaceSettlement(state: GameState, p: Plan, map: Record<string, MapRegion> | null, lost: Map<string, number> = lostShares(state), onLine = false): PeaceTerms | null {
  const war = state.wars.find((x) => x.id === p.war);
  if (p.kind !== "peace" || !war) return null;
  // A worn-out side's peace in a civil war stops it on the line held (civilWar.ts freezeCivilWar).
  const civil = p.cause === "weariness" ? civilPeace(state, war.id, p.by, map) : null;
  if (civil) {
    const cw = (state.civilWars ?? []).find((c) => !c.end && c.war === war.id);
    // A partition hands each side what it holds; the rebels' win makes all they own the country's again (endCivilWar).
    const changes =
      civil === "partition" && cw
        ? Object.entries(state.regions)
            .filter(([, r]) => partitionTakes(r, cw))
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([id, r]) => ({ id, from: r.owner, to: r.controller }))
        : civil === "victory" && cw
          ? Object.entries(state.regions)
              .filter(([, r]) => reunionTakes(r, cw))
              .sort((a, b) => a[0].localeCompare(b[0]))
              .map(([id]) => ({ id, from: cw.rebels, to: cw.of }))
          : [];
    return { how: civil, changes, back: 0 };
  }
  // A member's separate peace is an armistice (Plan.separate): no land changes hands and none goes back – what the enemy
  // occupies it holds on the line, ownership left to a final peace. Compiègne (22 June 1940), Cassibile (3 September
  // 1943) and the armistices of 1944 ceded nothing; the cessions came in the treaties, Paris on 10 February 1947
  // (en.wikipedia.org/wiki/Armistice_of_22_June_1940, /Paris_Peace_Treaties,_1947).
  if (p.separate) return { how: "line", changes: [], back: 0 };
  const asking = war.attackers.includes(p.by) ? war.attackers : war.defenders;
  const granting = asking === war.attackers ? war.defenders : war.attackers;
  const line = Boolean(p.target) && (onLine || (onTheLine(state, war, lost, p.by, p.target!, map) && !withdraws(state, war, p.by, p.target!, lazyOccupied(state), map)));
  const within = (side: readonly string[], id: string) => !war.goal || goalAt(war, side, id, map?.[id]) > 0;
  const changes: PeaceTerms["changes"] = [];
  // A civil war's foreign allies take none of the country at its peace: what one holds goes to the side it fought for – the
  // rising's land to the rising, which its patron held it for (civilWar.ts holdForRebels). Russia took no part of Georgia
  // in 1993: the Abkhaz held Sukhumi (en.wikipedia.org/wiki/War_in_Abkhazia_(1992–1993)).
  const cw = (state.civilWars ?? []).find((c) => !c.end && c.war === war.id);
  const sideOf = (tag: string) => (!cw || tag === cw.of || tag === cw.rebels ? tag : war.attackers.includes(tag) === war.attackers.includes(cw.rebels) ? cw.rebels : cw.of);
  // A member takes for itself only what its own goal or claim names; what it holds of a province an ally's goal or claim
  // names passes to that ally, and the rest goes back to its owner – the Atlantic Charter's "no aggrandizement" of 14 August
  // 1941, the Paris treaties of 1947 moving only claimed land. In a war without a goal its leader (the side's first, who
  // began it or was struck) still keeps what it holds, and a beaten owner loses its colonies and the nations it rules to
  // those who hold them (silentTerms.ts). They stand among the changes with the land that is named, so the briefing's price,
  // the ceder's refusal (carryOut) and the panel weigh the two alike.
  const named = landNamed(state, war, map);
  const silent = silentTaker(state, war, map);
  const leads = (h: string) => !war.goal && (war.attackers[0] === h || war.defenders[0] === h);
  const taker = (side: readonly string[], holder: string, id: string, owner: string) =>
    leads(holder) || named(holder, id, owner) ? holder : side.find((m) => m !== holder && named(m, id, owner));
  for (const [id, r] of Object.entries(state.regions).sort((a, b) => a[0].localeCompare(b[0]))) {
    const keeps = (asking.includes(r.owner) && granting.includes(r.controller) && within(granting, id)) || (line && granting.includes(r.owner) && asking.includes(r.controller) && within(asking, id));
    if (!keeps) continue;
    const side = granting.includes(r.controller) ? granting : asking;
    const to = cw ? sideOf(r.controller) : (taker(side, r.controller, id, r.owner) ?? silent(id, r.owner, r.controller, side));
    if (to && to !== r.owner) changes.push({ id, from: r.owner, to });
  }
  // What the war's sides hold of each other's land beyond that goes back: in a civil war all of it, otherwise what a side
  // with land of its own holds (foreign.ts goesBack, the rule endWar applies).
  const sides = new Set([...war.attackers, ...war.defenders]);
  const civilWar = (state.civilWars ?? []).some((c) => c.war === war.id);
  const moved = new Map(changes.map((c) => [c.id, c]));
  const landed = landOwners(state.regions);
  for (const c of changes) landed.add(c.to);
  let back = 0;
  for (const [id, r] of Object.entries(state.regions)) if (!moved.has(id) && goesBack(r, sides, civilWar, landed)) back += 1;
  // The land held across its former members' armistices is settled with it: a holder among the granting, or on the line any.
  const across = armisticeClaims(state, war, (h) => granting.includes(h) || (line && asking.includes(h)), map);
  const taken = new Set(across.map((c) => c.id));
  for (const a of war.armistices ?? [])
    for (const id of a.land) {
      const r = state.regions[id];
      if (r && !moved.has(id) && !taken.has(id) && acrossArmistice(a, r) && !atWarNow(state, r.controller, r.owner) && !goesBack(r, sides, civilWar, landed)) back += 1;
    }
  // A term that leaves a nation its land (movements.ts leftLand), read on the provinces as the peace leaves them.
  const after = (id: string) => {
    const r = state.regions[id];
    const c = moved.get(id);
    if (c) return { owner: c.to, controller: c.to };
    return goesBack(r, sides, civilWar, landed) ? { owner: r.owner, controller: r.owner } : r;
  };
  const left = p.leaves ? leftLand(state, p.leaves, asking, after) : [];
  return { how: line ? "line" : "cede", changes, back, ...(across.length ? { across } : {}), ...(p.leaves && left.length ? { leaves: { tag: p.leaves, ids: left } } : {}) };
}

/**
 * A member's separate peace made (Plan.separate; PM, 12 December 2026): it leaves every war it fights the enemy's side in –
 * the enemy and those beside it in the war the peace was asked in – and the rest fight on (warEnd.ts leaveWar, which
 * weighs its going on the partners' will). It is an armistice: what each holds of the other's land it goes on holding,
 * the owner unchanged (occupation.ts returnToAllies hands back none of it: none was taken from a third enemy), and a contest between
 * them ends with the holder. The war keeps the armistice on its record with that land (War.armistices) until it ends, and
 * its end settles the land as it does the sides' (engine/foreign.ts endWar): France's north was freed by 1944, the Ottoman
 * lands held since Mudros were settled at Lausanne in 1923. France signed with Germany at Compiègne on 22 June 1940: Germany held the north and the
 * Atlantic coast as occupier, France kept its sovereignty, and Britain fought on
 * (en.wikipedia.org/wiki/Armistice_of_22_June_1940).
 */
function separatePeace(next: GameState, war: War, by: string, applied: AppliedChange[]): void {
  const enemies = new Set(war.attackers.includes(by) ? war.defenders : war.attackers);
  for (const r of Object.values(next.regions)) {
    if (r.contested && ((r.contested === by && enemies.has(r.controller)) || (r.controller === by && enemies.has(r.contested)))) {
      delete r.contested;
      delete r.held;
      delete r.taken;
    }
  }
  for (const w of [...next.wars]) {
    const mine = w.attackers.includes(by) ? w.attackers : w.defenders.includes(by) ? w.defenders : null;
    if (!mine) continue;
    const theirs = mine === w.attackers ? w.defenders : w.attackers;
    if (!theirs.some((x) => enemies.has(x))) continue;
    // The war keeps the armistice on its record with the land held across it, lawfully held while the war goes on and
    // settled by its end (War.armistices, engine/foreign.ts endWar) – an armistice's occupation lasts the war it was made in.
    const land = armisticeLand(next, by, theirs);
    if (land.length) w.armistices = [...(w.armistices ?? []).filter((a) => a.tag !== by), { tag: by, with: [...theirs], date: next.date, land }];
    leaveWar(next, w, by, applied);
  }
}

/**
 * The ally whose peace a plan makes with the enemy in a war the player, who governs, fights beside it. The peace of the two
 * sides' strongest ends the war for all of them, but no ally signs for the player's country (PM, 22 December 2026): the ally
 * leaves by a peace of its own, as a member does (separatePeace), and the enemy's offer is put to the player. None where the
 * peace is the player's own or a member's separate one, and in a civil war of others, which is over with the parties to it.
 */
function allySigning(state: GameState, p: Plan): string | undefined {
  const war = state.wars.find((w) => w.id === p.war);
  if (!war || !p.target || p.separate || !governs(state) || [p.by, p.target].includes(state.player)) return undefined;
  const cw = (state.civilWars ?? []).find((c) => !c.end && c.war === war.id);
  if (cw && ![cw.of, cw.rebels].includes(state.player)) return undefined;
  const mine = [war.attackers, war.defenders].find((side) => side.includes(state.player));
  return [p.by, p.target].find((t) => mine?.includes(t));
}

/** Carries out one plan at action: what the answer already did counts; what it left out the engine does. Returns why it ended. */
// `made` numbers what a plan forms in the turn (blocs, deals, pacts), `fight` the wars it opens: a count of their own, so the
// wars read before the turn (`plannedWars`) carry the ids carryOutPlans gives them.
function carryOut(next: GameState, p: Plan, move: PlanMove, ctx: { turn: number; from: string; contacts: () => Set<string> | null; map: Record<string, MapRegion> | null; neighbors?: Record<string, string[]> | null }, made: () => number, fight: () => number, applied: AppliedChange[]): PlanEnd {
  const when = move.acts ?? ctx.from;
  const mark = (kind: "war" | "enter" | "alliance" | "accession", key: string, country?: string) => {
    for (const c of applied) {
      if (c.kind === "war" && kind === "war" && c.war === key) c.plan = p.id;
      if (c.kind === "enter" && kind === "enter" && c.war === key && c.country === country) c.plan = p.id;
      if (c.kind === "alliance" && kind === "alliance" && c.alliance === key) c.plan = p.id;
      if (c.kind === "accession" && kind === "accession" && c.alliance === key && c.country === country) c.plan = p.id;
    }
  };
  switch (p.kind) {
    case "war": {
      if (!p.target || !next.countries[p.target]) return "target-gone";
      const war = fightingBetween(next, p.by, p.target) ?? warBetween(next, p.by, p.target);
      if (war) {
        // The game master's own copy of the plan's war, begun this turn at its start, begins on the plan's day.
        if (war.id.startsWith(`w${ctx.turn}-`) && war.since < when) war.since = when;
        // A war planned across a ceasefire breaks it: HTS's offensive of 27 November 2024 ended the Idlib truce of March 2020.
        if (war.truce) {
          delete war.truce;
          applied.push({ kind: "truce-ended", war: war.id, name: war.name });
        }
        p.war = war.id;
        mark("war", war.id);
        partSides(next, p.by, p.target, applied);
        answerPassage(next, p, war, { turn: ctx.turn, when }, made, applied);
        return "carried-out";
      }
      // The planner opens the war with the partners that can strike the target today (strikesNow); any other goes in by its
      // own plan to join, on its own day (openPlans, the pledges; PM's rules of 19 November – Slovakia struck Poland beside
      // Germany on 1 September 1939, Germany was not at war with Serbia from 28 July 1914). The plan keeps its partners.
      const attackers = [p.by, ...(p.partners ?? []).filter((x) => next.countries[x] && x !== next.player && x !== p.target && !warBetween(next, x, p.by) && strikesNow(next, x, p.target!, ctx.contacts()))];
      // The war of the date an eve's plan begins comes with the date's id and name.
      const dated = p.begins && !next.wars.some((w) => w.id === p.begins) ? getScenario(next.scenarioId).wars.find((w) => w.id === p.begins) : undefined;
      // A war for part of the target's land fights for that alone (War.goal): the planner's goal, the scenario's war's, or none;
      // the target fights for what its own goal names, where history gives it one (Plan.targetGoal), else for all.
      const goal = p.goal ? { [p.by]: { ...p.goal }, ...(p.targetGoal && p.target ? { [p.target]: { ...p.targetGoal } } : {}) } : dated?.goal;
      // The target's army where it stands on a host's land is struck with it: the host defends from the first day (struckHosts).
      const hosts = struckHosts(next, p.target, attackers, ctx.contacts());
      const created: War = { id: dated?.id ?? `w${ctx.turn}-p${fight()}`, name: dated?.name ?? warName(next, p.by, p.target), attackers, defenders: [p.target, ...hosts], since: when, ...(goal ? { goal } : {}) };
      next.wars.push(created);
      p.war = created.id;
      applied.push({ kind: "war", war: created.id, name: created.name, sides: [...attackers, p.target, ...hosts], plan: p.id });
      partSides(next, p.by, p.target, applied);
      answerPassage(next, p, created, { turn: ctx.turn, when }, made, applied);
      return "carried-out";
    }
    case "join": {
      const war = next.wars.find((x) => x.id === p.war);
      if (!war || !p.side) return "target-gone";
      if (war.attackers.includes(p.by) || war.defenders.includes(p.by)) {
        mark("enter", war.id, p.by);
        return "carried-out";
      }
      // No government goes to war against its own treaty partner: the Soviet Union stayed beside the People's Republic it
      // signed the treaty of 14 February 1950 with (en.wikipedia.org/wiki/Sino-Soviet_Treaty_of_Friendship,_Alliance_and_Mutual_Assistance).
      // Nor against one it fights beside in another war: Romania, at war with the Soviet Union beside Germany from 22 June
      // 1941, did not go to war with Germany on its old British guarantee (renounced on 1 July 1940;
      // en.wikipedia.org/wiki/Romania_in_World_War_II).
      if (war[p.side === "attackers" ? "defenders" : "attackers"].some((m) => allied(next, p.by, m) || fightsBeside(next, p.by, m))) return "refused";
      war[p.side].push(p.by);
      war.entered = { ...war.entered, [p.by]: when };
      applied.push({ kind: "enter", war: war.id, name: war.name, country: p.by, side: p.side, plan: p.id });
      // An enemy that enters strikes the other side's armies where they stand beside it, and their hosts with them (struckHosts).
      const other = p.side === "attackers" ? "defenders" : "attackers";
      for (const m of [...war[other]]) {
        for (const h of struckHosts(next, m, [p.by], ctx.contacts())) {
          if (war.attackers.includes(h) || war.defenders.includes(h)) continue;
          war[other].push(h);
          war.entered = { ...war.entered, [h]: when };
          applied.push({ kind: "enter", war: war.id, name: war.name, country: h, side: other, host: m });
        }
      }
      return "carried-out";
    }
    case "bloc": {
      // A government gone into exile or off its land since the plan was made seals nothing (sealsNoBloc).
      if (sealsNoBloc(next, p.by)) return "refused";
      if (p.bloc) {
        const bloc = next.alliances.find((a) => a.id === p.bloc);
        if (!bloc) return "target-gone";
        if (!bloc.members.includes(p.by)) {
          bloc.members.push(p.by);
          applied.push({ kind: "accession", alliance: bloc.id, name: bloc.name, country: p.by, plan: p.id });
        } else mark("accession", bloc.id, p.by);
        return "carried-out";
      }
      const formed = next.alliances.find((a) => a.id.startsWith(`a${ctx.turn}-`) && a.members.includes(p.by) && p.partners?.some((x) => a.members.includes(x)));
      if (formed) {
        p.bloc = formed.id;
        mark("alliance", formed.id);
        return "carried-out";
      }
      // Partners fallen out with the founder or with each other since the plan was made stay out (Poland and Slovakia in 1941).
      const kind = p.blocKind ?? "alliance";
      // Open enemies stand together in no bloc; but a pact of non-aggression or neutrality between the two themselves is what
      // rivals sign: Moscow and Berlin in August 1939, Moscow and Tokyo, two years after Khalkhin Gol, in April 1941.
      const rivals = kind === "pact" && !p.target && (p.partners ?? []).length === 1;
      const members = [p.by];
      for (const x of p.partners ?? []) if (next.countries[x] && x !== next.player && !sealsNoBloc(next, x) && (rivals || !members.some((m) => openEnemies(next, m, x)))) members.push(x);
      if (members.length < 2) return "refused";
      // A treaty of its time runs BLOC_TERM years (renewed by a new plan if the threat stands), and is kept against the threat it answers.
      const term = p.term ?? BLOC_TERM[0] + Math.floor(roll(next.seed ?? next.id, ctx.turn, `term:${p.id}`) * (BLOC_TERM[1] - BLOC_TERM[0] + 1));
      const bloc: Alliance = {
        id: `a${ctx.turn}-p${made()}`,
        name: blocName(next, kind, members),
        members,
        since: when,
        ...(kind !== "alliance" ? { kind } : {}),
        founder: p.by,
        until: addYears(when, term),
        ...(p.target ? { against: p.target } : {}),
      };
      next.alliances.push(bloc);
      p.bloc = bloc.id;
      applied.push({ kind: "alliance", alliance: bloc.id, name: bloc.name, members: [...members], plan: p.id });
      // An alliance between partners of a pact founded in play takes its place.
      if (kind === "alliance") {
        for (const old of next.alliances.filter((a) => a !== bloc && a.founder && a.kind === "pact" && a.members.every((m) => members.includes(m)))) {
          applied.push({ kind: "alliance-ended", alliance: old.id, name: old.name, members: [...old.members] });
          next.alliances = next.alliances.filter((a) => a !== old);
        }
      }
      return "carried-out";
    }
    case "leave": {
      const bloc = next.alliances.find((a) => a.id === p.bloc);
      if (!bloc || !bloc.members.includes(p.by)) return "carried-out";
      // A client's treaty with its patron ends only with its independence.
      if (isClientBond(next, bloc)) return "refused";
      const before = [...bloc.members];
      bloc.members = bloc.members.filter((m) => m !== p.by);
      applied.push({ kind: "leave", alliance: bloc.id, name: bloc.name, country: p.by });
      if (bloc.members.length < 2) {
        applied.push({ kind: "alliance-ended", alliance: bloc.id, name: bloc.name, members: before });
        next.alliances = next.alliances.filter((a) => a.id !== bloc.id);
      }
      return "carried-out";
    }
    case "peace": {
      const war = next.wars.find((x) => x.id === p.war);
      if (!war) return "carried-out";
      // Peace with the player's government is the player's to make: by its orders of this turn (engine/peaceOffers.ts takeOffer),
      // which leave the two no longer at war here, or later, the offer standing (engine/warEnd.ts settleWars).
      if (p.target === next.player && ![war.attackers, war.defenders].every((s) => s.includes(p.by) || s.includes(next.player))) return "carried-out";
      // A ceasefire they took stops the war and ends nothing: it is made, not left standing.
      if (p.target === next.player && war.truce && historyCeasefire(next, p.id)) return "carried-out";
      if (move.accepted !== true) return "refused";
      const ally = allySigning(next, p);
      // Passage granted: no land changes hands; the aggressor's army stays on the defender's soil under an alliance between
      // them (Alliance.garrison) – the Japanese–Thai alliance of 21 December 1941 followed the armistice of the 8th.
      if (p.cause === "passage" && p.target && !ally) {
        grantPassage(next, p, war, { turn: ctx.turn, when }, made, applied);
        return "carried-out";
      }
      // What the peace hands over (peaceSettlement): the rule the briefing prices it by.
      const whole = peaceSettlement(next, p, ctx.map);
      const terms = whole && ally ? { ...whole, changes: whole.changes.filter((c) => c.from === ally || c.to === ally) } : whole;
      // A worn-out side's peace in a civil war stops it on the line held: the rebels' land is not handed back; a government that
      // asks with the rebels holding most of its people has lost it (engine/civilWar.ts freezeCivilWar).
      if (terms && !ally && terms.how !== "cede" && terms.how !== "line" && freezeCivilWar(next, war.id, p.by, { turn: ctx.turn, to: when, map: ctx.map }, applied)) return "carried-out";
      // The side that asked for terms pays for them: what the other side holds of its land, the other keeps. A peace offered
      // on the line by the side ahead on the map keeps what each side holds – an asker does not hand its gains back. The
      // game master's own peace (warsEnded with its annexations) is not touched; this is the peace the answer left out.
      // A war fought for part of the land (War.goal) keeps only that: what a side holds beyond its goal goes back – the
      // ceasefire of 16 September 1939 left Manchukuo's land as it was (en.wikipedia.org/wiki/Battles_of_Khalkhin_Gol).
      const asking = war.attackers.includes(p.by) ? war.attackers : war.defenders;
      const granting = asking === war.attackers ? war.defenders : war.attackers;
      // No government signs away its own soil while it can fight on (engine/warMeans.ts cannotFightOn) and has hope
      // (hopeless): neither the one asking for terms nor, on the line, the one asked – war-weariness alone is not enough.
      if (p.cause !== "seeded" && p.target && (terms?.how === "cede" || terms?.how === "line")) {
        // Its own soil is where its own people live (engine/colonialLand.ts ownShares), a colony of foreign people not: Spain
        // gave up Cuba, Puerto Rico and the Philippines at Paris in December 1898 with no enemy on its own soil
        // (en.wikipedia.org/wiki/Treaty_of_Paris_(1898)). A settler colony is own soil by its settlers' share: the government
        // refuses to cede it that often.
        const own = ownShares(next, ctx.map);
        for (const [tag, other, enemy] of [
          [p.by, granting, p.target],
          [p.target, asking, p.by],
        ] as const) {
          const share = Math.max(0, ...terms.changes.filter((c) => c.from === tag).map((c) => own(c.id)));
          const cedes = share >= 1 || (share > 0 && roll(next.seed ?? next.id, ctx.turn, `own:${p.id}:${tag}`) < share);
          if (cedes && !cannotFightOn(next, tag, other, ctx.map, ctx.neighbors) && !hopeless(next, tag, enemy, ctx.map)) {
            if (ally) return "refused";
            // It keeps its claim, but takes a ceasefire on the line where it cannot hope to win the land back (armistice).
            return !war.truce && coalitionTruce(next, war, { ceder: tag, holders: other, by: p.by, target: p.target }, when, ctx.map, applied, ctx.neighbors) ? "carried-out" : "refused";
          }
        }
      }
      for (const c of terms?.changes ?? []) {
        const r = next.regions[c.id];
        applied.push({ kind: "annex", region: c.id, from: c.from, to: c.to });
        r.owner = c.to;
        r.controller = c.to;
        delete r.behind;
        // An insurgency granted land at the peace is a state from now on, not a movement.
        if (next.countries[c.to]?.dormant) delete next.countries[c.to].dormant;
      }
      if (p.separate || ally) {
        separatePeace(next, war, ally ?? p.by, applied);
        const enemy = p.by === ally ? p.target! : p.by;
        const on = next.wars.find((x) => x.id === war.id);
        if (ally && on && [on.attackers, on.defenders].every((s) => s.includes(enemy) || s.includes(next.player))) offerBeside(next, on, enemy, p, addStep(ctx.from, next.step, next.hour), ctx.map, applied);
        return "carried-out";
      }
      takeAcross(next, terms?.across ?? [], applied);
      endWar(next, war, applied);
      // Its terms may leave a nation's land to it: Yugoslavia's army out of Kosovo, KFOR in (June 1999).
      if (p.leaves) leaveLand(next, p.leaves, asking, granting, applied);
      return "carried-out";
    }
    default:
      return enactPeaceful(next, p, { turn: ctx.turn, when, accepted: move.accepted }, made, applied);
  }
}

/**
 * The plans move as the dice decided before the turn: stages reached (a
 * rival's mobilisation alarms its target), plans that fade or fail, and
 * those at action carried out — matched with what the answer did, or done
 * by the engine where the answer left them out. Runs after the answer's
 * wars and blocs.
 */
export function carryOutPlans(next: GameState, moves: PlanMove[], ctx: { turn: number; from: string; neighbors?: Record<string, string[]> | null; map?: Record<string, MapRegion> | null }, applied: AppliedChange[]): void {
  const plans = next.plans ?? [];
  let made = 0;
  let fought = 0;
  // Whose land touches whose, read once from the map when a war's partners are weighed (strikesNow).
  let contacts: Set<string> | null | undefined;
  const touching = () => (contacts ??= ctx.neighbors ? landContacts(next, ctx.neighbors) : null);
  for (const move of moves) {
    const p = plans.find((x) => x.id === move.plan);
    if (!p || p.end) continue;
    if (move.paced) p.paced = move.paced;
    else delete p.paced;
    for (const s of move.passed) {
      p.stage = s.stage;
      p.moved = s.date;
      if (s.stage === "preparation" && p.target) addTension(next, p.target, p.by, 25);
      if (s.stage !== "action" && shownStage(p) === s.stage && s.stage !== "incident" && told(next, p)) applied.push(change(p, s.stage, s.because));
    }
    if (move.refused?.length) {
      for (const x of move.refused) if (allied(next, p.by, x)) remember(next, p.by, x, "stood-aside", -15, move.passed.at(-1)?.date ?? ctx.from);
      p.partners = (p.partners ?? []).filter((x) => !move.refused!.includes(x));
    }
    if (move.end) {
      // Terms of land refused on a quiet line: a ceasefire on it instead, where the ceder cannot hope to win the land back.
      const instead = move.end.why === "refused" && move.accepted === false && ceasefireInstead(next, p, move.end.date, ctx.map ?? null, applied, ctx.neighbors);
      endPlan(next, p, instead ? { how: howFor("carried-out"), why: "carried-out", date: move.end.date } : move.end, ctx.turn, applied);
      continue;
    }
    if (p.stage !== "action") continue;
    const why = carryOut(next, p, move, { turn: ctx.turn, from: ctx.from, contacts: touching, map: ctx.map ?? null, neighbors: ctx.neighbors }, () => (made += 1), () => (fought += 1), applied);
    endPlan(next, p, { how: howFor(why), why, date: move.acts ?? ctx.from }, ctx.turn, applied);
  }
}

/**
 * A ceasefire on the line in place of a peace refused (PM, 4 December 2026): terms that cede a side's land, turned down,
 * end in a truce where that side cannot hope to win the land back (armistice) – a side that will not sign its land away
 * takes the line. Korea: the line of contact agreed on 27 November 1951, no side's claim given up
 * (britannica.com/event/Korean-War/Talking-and-fighting-1951-53). The player's government answers for itself.
 */
function ceasefireInstead(next: GameState, p: Plan, when: string, map: Record<string, MapRegion> | null, applied: AppliedChange[], neighbors?: Record<string, string[]> | null): boolean {
  const war = p.kind === "peace" ? next.wars.find((x) => x.id === p.war) : undefined;
  if (!war || war.truce || !p.target || p.cause === "seeded" || [p.by, p.target].includes(next.player ?? "")) return false;
  const terms = peaceSettlement(next, p, map);
  if (terms?.how !== "cede" && terms?.how !== "line") return false;
  const asking = war.attackers.includes(p.by) ? war.attackers : war.defenders;
  const granting = asking === war.attackers ? war.defenders : war.attackers;
  const colonial = map ? colonialOf(next, map).land : undefined;
  for (const [tag, other] of [
    [p.by, granting],
    [p.target, asking],
  ] as const) {
    if (!terms.changes.some((c) => c.from === tag && !colonial?.has(c.id))) continue;
    return coalitionTruce(next, war, { ceder: tag, holders: other, by: p.by, target: p.target }, when, map, applied, neighbors);
  }
  return false;
}

/**
 * A ceasefire on the line is between whole coalitions (PM, 4 December 2026): it holds only if a truce holds (armistice)
 * for every pair at war across them – each government whose land the other holds weighed as the ceder, in a pair where
 * neither holds the other's the member of the ceder's coalition – and then it stops every war between them. A coalition
 * is everyone fighting the other one in any war, and their partners in turn. A member cannot freeze its own pair while its partners fight on against the other side;
 * it can only leave by a separate peace that breaks with them. Italy's armistice at Cassibile (3 September 1943), the
 * Finnish, Romanian and Bulgarian armistices of 1944 and Romania's at Focșani (9 December 1917, after Russia's) were each
 * a member leaving its coalition, not a frozen line beside partners still fighting
 * (en.wikipedia.org/wiki/Armistice_of_Cassibile, /wiki/Moscow_Armistice, /wiki/Armistice_of_Focșani).
 */
function coalitionTruce(next: GameState, war: War, sides: { ceder: string; holders: readonly string[]; by: string; target: string }, when: string, map: Record<string, MapRegion> | null, applied: AppliedChange[], neighbors?: Record<string, string[]> | null): boolean {
  if (!armistice(next, war, sides, when, map, neighbors)) return false;
  const own = new Set([sides.ceder]);
  const theirs = new Set(sides.holders);
  for (let grew = true; grew; ) {
    grew = false;
    for (const [side, other] of [
      [own, theirs],
      [theirs, own],
    ]) {
      for (const t of [...other]) {
        for (const e of enemiesOf(next, t)) {
          if (side.has(e) || other.has(e)) continue;
          side.add(e);
          grew = true;
        }
      }
    }
  }
  const held = new Set(Object.values(next.regions).flatMap((r) => (r.controller && r.controller !== r.owner ? [`${r.owner}>${r.controller}`] : [])));
  const across = (w: War, a: string, b: string) => (w.attackers.includes(a) && w.defenders.includes(b)) || (w.attackers.includes(b) && w.defenders.includes(a));
  const stops = new Set<War>([war]);
  for (const a of own) {
    for (const b of theirs) {
      const fought = next.wars.filter((w) => !w.truce && across(w, a, b));
      for (const w of fought) {
        stops.add(w);
        const ceders = [a, b].filter((c) => held.has(`${c}>${c === a ? b : a}`));
        for (const ceder of ceders.length ? ceders : [a]) {
          if (!armistice(next, w, { ceder, holders: [ceder === a ? b : a], by: a, target: b }, when, map, neighbors)) return false;
        }
      }
    }
  }
  const until = addYears(when, ARMISTICE_TERM);
  for (const w of stops) {
    // The player, who governs, signed nothing: the guns of its war fall silent, and its peace stays its own to make (War.truce).
    const unasked = governs(next) && ![sides.by, sides.target].includes(next.player) && [...w.attackers, ...w.defenders].includes(next.player);
    w.truce = { until, since: when, ...(unasked ? { unasked: true } : {}) };
    applied.push({ kind: "truce", war: w.id, name: w.name, until });
  }
  return true;
}

/**
 * The wars as carryOutPlans will leave them at the turn's end, read before the turn so its fronts can fight them from their
 * days (engine/outcome.ts): from `wars` – the turn's start with the game master's own – each war a plan at action opens, with
 * the plan's day, and each one it enters or resumes across a ceasefire. `opened` dates each new war – the game master's
 * own copy of a plan's war too, moved to the plan's day (carryOut) – `resumed` each one resumed, `entered` each
 * government's entry (`war|country`). The same plans in the same order make the same wars under the same ids; nothing
 * of `state` is changed.
 */
export function plannedWars(
  state: GameState,
  moves: PlanMove[],
  wars: War[],
  ctx: { turn: number; from: string; neighbors?: Record<string, string[]> | null },
): { wars: War[]; opened: Map<string, string>; resumed: Map<string, string>; entered: Map<string, string> } {
  const next: GameState = { ...state, wars: structuredClone(wars), plans: structuredClone(state.plans ?? []) };
  const opened = new Map<string, string>();
  const resumed = new Map<string, string>();
  const entered = new Map<string, string>();
  let made = 0;
  let contacts: Set<string> | null | undefined;
  const touching = () => (contacts ??= ctx.neighbors ? landContacts(next, ctx.neighbors) : null);
  for (const move of moves) {
    const p = next.plans!.find((x) => x.id === move.plan);
    if (!p || p.end || move.end || (p.kind !== "war" && p.kind !== "join") || (move.passed.at(-1)?.stage ?? p.stage) !== "action") continue;
    const when = move.acts ?? ctx.from;
    const truced = new Set(next.wars.filter((w) => w.truce).map((w) => w.id));
    const known = new Set(next.wars.map((w) => w.id));
    const changes: AppliedChange[] = [];
    const before = new Map(next.wars.map((w) => [w.id, w.since]));
    // Partners that refused this turn stay out, as carryOutPlans leaves them.
    const partners = (p.partners ?? []).filter((x) => !move.refused?.includes(x));
    carryOut(next, { ...p, stage: "action", partners }, move, { turn: ctx.turn, from: ctx.from, contacts: touching, map: null }, () => 0, () => (made += 1), changes);
    for (const c of changes) {
      if (c.kind === "war" && !known.has(c.war)) opened.set(c.war, when);
      if (c.kind === "enter") entered.set(`${c.war}|${c.country}`, when);
    }
    for (const w of next.wars) {
      if (truced.has(w.id) && !w.truce) resumed.set(w.id, when);
      // The game master's war the plan carries out begins on the plan's day (carryOut).
      else if (before.has(w.id) && before.get(w.id) !== w.since) opened.set(w.id, w.since);
    }
  }
  return { wars: next.wars, opened, resumed, entered };
}

/** The seeded aims and appetite of a country on its date. */
function seededFor(state: GameState, seeds: IntentionSeeds, tag: string): { aims: Aim[]; hawk?: number; trust?: [string, number][] } {
  const aims = (seeds.aims[tag] ?? []).filter(([, target]) => target !== tag && state.countries[target]).map(([kind, target, weight, against]): Aim => ({ kind, target, weight, seeded: true, ...(against?.length ? { against } : {}) }));
  // The date's own quarrels first; the treaties in force before it tie the rest (scenarios/ties.ts).
  const own = seeds.trust?.[tag] ?? [];
  const trust = [...own, ...(startTies(state.date)[tag] ?? []).filter(([to]) => !own.some(([x]) => x === to))];
  return { aims, ...(seeds.hawk?.[tag] !== undefined ? { hawk: seeds.hawk[tag] } : {}), ...(trust.length ? { trust } : {}) };
}

/**
 * The war a seed names: the date's war by its id, or the war a seeded plan
 * began in its place – an eve's war, opened in play, perhaps by the game
 * master under an id of its own – or the war a dated seed of that id began
 * (Pearl Harbor's, which the Netherlands joined the next day).
 */
export function seededWar(state: Pick<GameState, "wars" | "plans">, id: string | undefined): War | undefined {
  if (!id) return undefined;
  return state.wars.find((w) => w.id === id) ?? state.wars.find((w) => (state.plans ?? []).some((p) => (p.begins === id || p.id === `seed-${id}`) && p.war === w.id));
}

/** A seeded plan as it enters play, if its countries still stand and it still makes sense; never one of the player's. */
function fromSeed(state: GameState, seed: PlanSeed, date: string, holders: Set<string>): Plan | null {
  const up = (tag: string | undefined) => Boolean(tag && state.countries[tag] && (holders.has(tag) || state.countries[tag].dormant));
  if (!up(seed.by) || seed.by === state.player) return null;
  if (seed.target && !up(seed.target)) return null;
  const partners = (seed.partners ?? []).filter((x) => up(x) && x !== state.player && x !== seed.by);
  let war: string | undefined = seed.war;
  switch (seed.kind) {
    case "war":
      // History's war between members of a large bloc comes, braked (the Rio Pact's America in Panama); a bilateral ally is never attacked.
      // Nor one on a close friend (trust at RECONCILED): what the two did since the date began.
      if (!seed.target || warBetween(state, seed.by, seed.target) || closeAllies(state, seed.by, seed.target) || tieOf(state, seed.by, seed.target).trust >= RECONCILED) return null;
      break;
    case "join": {
      const found = seededWar(state, seed.war);
      if (!found || !seed.side || found.attackers.includes(seed.by) || found.defenders.includes(seed.by)) return null;
      war = found.id;
      break;
    }
    case "peace": {
      const found = seededWar(state, seed.war);
      if (!found || !(found.attackers.includes(seed.by) || found.defenders.includes(seed.by))) return null;
      war = found.id;
      break;
    }
    case "leave": {
      const bloc = state.alliances.find((a) => a.id === seed.bloc);
      if (!bloc || !bloc.members.includes(seed.by)) return null;
      break;
    }
    case "bloc":
      if (seed.bloc) {
        const bloc = state.alliances.find((a) => a.id === seed.bloc);
        if (!bloc || bloc.members.includes(seed.by)) return null;
      } else if (!partners.length || partners.every((x) => allied(state, seed.by, x))) return null;
      break;
  }
  return {
    id: `seed-${seed.id}`,
    kind: seed.kind,
    by: seed.by,
    ...(seed.target ? { target: seed.target } : {}),
    ...(partners.length ? { partners } : {}),
    ...(war ? { war } : {}),
    ...(seed.begins ? { begins: seed.begins } : {}),
    ...(seed.bloc ? { bloc: seed.bloc } : {}),
    ...(seed.side ? { side: seed.side } : {}),
    ...(seed.blocKind ? { blocKind: seed.blocKind } : {}),
    ...(seed.kind === "peace" && seed.leaves ? { leaves: seed.leaves } : {}),
    ...(seed.kind === "war" && seed.goal ? { goal: { ...seed.goal } } : {}),
    ...(seed.kind === "war" && seed.targetGoal ? { targetGoal: { ...seed.targetGoal } } : {}),
    ...(seed.kind === "bloc" && seed.term ? { term: seed.term } : {}),
    cause: "seeded",
    stage: seed.stage,
    since: date,
    moved: seed.moved && seed.moved < date ? seed.moved : date,
    ...(seed.due ? { due: seed.due } : {}),
    ...(seed.amid ? { amid: [...seed.amid] } : {}),
  };
}

/**
 * The day `of` surrendered in this run (PlanSeed.treaty): its capitulation, or – at war with none of `to` now – the last day it
 * ceded one of them land. Undefined while it fights on, or when no peace took land from it.
 */
export function surrenderedOn(state: Pick<GameState, "wars" | "annals">, of: string, to: readonly string[]): string | undefined {
  const annals = state.annals ?? [];
  const capitulated = annals.find((a) => a.kind === "capitulation" && a.country === of);
  if (capitulated) return capitulated.date;
  if (to.some((t) => warBetween(state, of, t))) return undefined;
  return annals.filter((a) => a.kind === "ceded" && a.from === of && to.includes(a.to)).at(-1)?.date;
}

/**
 * A dated seed as the run sets it. One bound by a treaty (PlanSeed.treaty) opens on the surrender it waits for – or on the
 * treaty's own day, when the surrender came first – and strikes its months after; it has no day while the surrender is still to
 * come, once the target is at peace with all of the treaty's belligerents, or once the planner has struck after the surrender
 * (its war came and went). The rest stand as written.
 */
export function treatySeed(state: Pick<GameState, "wars" | "annals">, seed: PlanSeed): PlanSeed | null {
  const t = seed.treaty;
  if (!t) return seed;
  const target = seed.target;
  const fell = surrenderedOn(state, t.of, t.to);
  if (!fell || !target || !t.while.some((x) => warBetween(state, target, x))) return null;
  const struck = (state.annals ?? []).some((a) => a.kind === "war" && a.date >= fell && ((a.attackers.includes(seed.by) && a.defenders.includes(target)) || (a.attackers.includes(target) && a.defenders.includes(seed.by))));
  if (struck) return null;
  const opens = seed.opens && seed.opens > fell ? seed.opens : fell;
  let due = opens;
  for (let i = 0; i < t.months; i++) due = addStep(due, "month");
  return { ...seed, opens, due };
}

/** Whether a war plan was pledged to allies by a treaty's terms (PlanSeed.treaty). */
function pledgedToAllies(state: GameState, p: Plan): boolean {
  return Boolean(intentionsOf(state.scenarioId, state.variant).dated.find((s) => `seed-${s.id}` === p.id)?.treaty);
}

/** Whether a seeded war plan's treaty still binds: its target at war with one of the treaty's belligerents (PlanSeed.treaty). */
function treatyHolds(state: GameState, p: Plan): boolean {
  const seed = intentionsOf(state.scenarioId, state.variant).dated.find((s) => `seed-${s.id}` === p.id);
  return !seed?.treaty || !p.target || seed.treaty.while.some((x) => warBetween(state, p.target!, x));
}

/**
 * The countries that keep a course: those that matter (relations.ts actorsOf), and those the date gives a quarrel or an
 * aim of their own, however small – a government under sanctions among them (relations.ts freshCourse).
 */
function courseHolders(state: GameState, power: Map<string, number>): string[] {
  const seeds = intentionsOf(state.scenarioId, state.variant);
  const sanctioned = (state.sanctions ?? []).map((s) => s.against);
  const seeded = [...Object.keys(seeds.aims), ...Object.keys(seeds.trust ?? {}), ...Object.keys(startTies(state.date)), ...sanctioned].filter((tag) => power.has(tag) && tag !== state.player && !state.countries[tag]?.exile);
  return [...new Set([...actorsOf(state, power), ...seeded])].sort();
}

/** Courses for the countries that matter and have none yet: a new great power, a country at war, a planner. */
function ensureCourses(state: GameState, power: Map<string, number>): boolean {
  const seeds = intentionsOf(state.scenarioId, state.variant);
  let added = false;
  let occupied: ReturnType<typeof occupiedBy> | undefined;
  for (const tag of courseHolders(state, power)) {
    const c = state.countries[tag];
    if (!c || c.course || tag === state.player) continue;
    c.course = freshCourse(state, tag, seededFor(state, seeds, tag), state.date, (occupied ??= occupiedBy(state)));
    added = true;
  }
  return added;
}

/**
 * Foreign courses for the countries that matter, and the date's plans under
 * way, for a new game or a save from before them. Plans come only to a save
 * that has none, and a played save gets only those whose date is still to
 * come. With the map, each course looks at the world at once.
 */
export function seedIntentions<T extends GameState>(state: T, scenario: Pick<Scenario, "id">, opts: { map?: Record<string, MapRegion> | null; mode?: GameMode } = {}): T {
  const needsPlans = state.plans === undefined;
  const holders = plannerHolders(state);
  const power = powers(state, holders);
  const missing = courseHolders(state, power).some((tag) => state.countries[tag] && !state.countries[tag].course);
  if (!needsPlans && !missing && !opts.map && (!opts.mode || state.mode === opts.mode)) return state;
  const next = structuredClone(state);
  if (opts.mode) next.mode = opts.mode;
  if (needsPlans) {
    const seeds = intentionsOf(scenario.id, state.variant);
    // With those history opens and strikes inside the first turn (opensAhead).
    next.plans = [...seeds.live, ...aheadOf(next, seeds.dated)]
      .filter((s) => !(next.chronicle.length && s.due && s.due <= next.date))
      .map((s) => fromSeed(next, s, next.date, holders))
      .filter((p): p is Plan => Boolean(p));
  }
  const added = ensureCourses(next, power);
  if (added || opts.map) refreshCourses(next, opts.map ?? null, power);
  return next;
}

/** The dated seeds history opens and strikes inside the turn a historical game stands at (opensAhead), still to open. */
function aheadOf(state: GameState, dated: readonly PlanSeed[]): PlanSeed[] {
  if (state.mode !== "historical" || !state.step) return [];
  const coming = turnDays(state);
  // A treaty's seed has no day until the run sets one (treatySeed): it enters by openPlans alone.
  return dated.filter((s) => !s.treaty && s.opens && s.opens > state.date && opensAhead(s, coming));
}

/**
 * The plans of history's days for the turn's length the player picks: those it now opens and strikes inside come into play
 * at its start (opensAhead) – a quarter from 28 June 1914 carries Germany's wars of 1 to 4 August – and those it no longer
 * reaches, not yet walked by any turn, wait to enter on their days (openPlans). A game whose plans are not yet seeded is left
 * as it is (seedIntentions).
 */
export function planAhead<T extends GameState>(state: T): T {
  if (state.mode !== "historical" || !state.plans) return state;
  const dated = intentionsOf(state.scenarioId, state.variant).dated;
  const ahead = aheadOf(state, dated);
  const reached = new Set(ahead.map((s) => `seed-${s.id}`));
  // A plan in play whose day to open is still to come entered early, at the end of the turn before (openPlans) or at the
  // start: no turn has walked it yet.
  const early = new Set(dated.filter((s) => !s.treaty && s.opens && s.opens > state.date).map((s) => `seed-${s.id}`));
  const kept = state.plans.filter((p) => !early.has(p.id) || reached.has(p.id));
  const holders = plannerHolders(state);
  const added = ahead
    .filter((s) => !kept.some((p) => p.id === `seed-${s.id}`))
    .map((s) => fromSeed(state, s, state.date, holders))
    .filter((p): p is Plan => Boolean(p));
  if (!added.length && kept.length === state.plans.length) return state;
  return { ...state, plans: [...kept, ...added] };
}

/**
 * Whether a dated seed history holds to its day (heldToDay: a war, a peace, an entry into a war) both opens and strikes inside
 * the turn of `coming`: it enters at the turn's start, a turn ahead of its day to open, so the turn carries it out on its
 * day rather than past it – Germany's wars of 1 to 4 August 1914 in a quarter's turn from 28 June.
 */
function opensAhead(seed: PlanSeed, coming: { from: string; to: string }): boolean {
  return (seed.kind === "war" || seed.kind === "peace" || seed.kind === "join") && Boolean(seed.opens && seed.due) && seed.opens! <= coming.to && seed.due! <= coming.to;
}

interface OpenContext {
  turn: number;
  from: string;
  to: string;
  /** The days the turn covers for what is dated (calendar.ts turnDays). */
  days: { from: string; to: string };
  years: number;
  power: Map<string, number>;
  holders: Set<string>;
  /** Pairs of countries the game master's events set against each other: "a|b" → tension raised. */
  raised: Map<string, number>;
  /** Countries with a new government this turn. */
  changed: string[];
  /** Each country's share of its people under others' rule, 0–1. */
  lost: Map<string, number>;
  /** The period's incidents, cast before it (engine/incidents.ts). */
  incidents: Incident[];
  /** The acts of aggression this turn, judged (engine/aggression.ts). */
  fresh: Fresh[];
  /** Attackers put out of a bloc they shared with their victim this turn: the war, the attacker, the bloc's members left (suspendAttackers). */
  suspended: Suspension[];
  /** The map's provinces, for the light tier's neighbours. */
  map: Record<string, MapRegion> | null;
  /** The map's neighbours, for a beaten country's interior (engine/warMeans.ts cannotFightOn). */
  neighbors?: Record<string, string[]> | null;
}

/**
 * New plans at the end of a turn, and old ones judged again: a new
 * government drops plans it has no appetite for and may seek peace or leave
 * a bloc; allies are called to a war by their treaties; history's dated
 * plans enter in the historical mode; a country the player provoked can
 * strike back next turn; and governments with a motive and the means open
 * plans of war, peace, leaving and alliance by the dice.
 */
function openPlans(before: GameState, next: GameState, ctx: OpenContext, applied: AppliedChange[]): void {
  const plans = (next.plans ??= []);
  let occupied: ReturnType<typeof occupiedBy> | undefined;
  const era = next.scenarioId;
  const player = next.player;
  const mode = next.mode === "historical" ? 0.5 : 1;
  const chance = (rate: number) => 1 - Math.exp(-Math.max(0, rate) * ctx.years);
  // A copy of a game keeps the game's dice (lib/saves.ts duplicateSave).
  const dice = (key: string) => roll(next.seed ?? next.id, ctx.turn, key);
  const live = () => plans.filter((p) => !p.end);
  const busy = (by: string, kind: PlanKind) => live().some((p) => p.by === by && p.kind === kind);
  const room = () => live().filter((p) => p.cause !== "treaty" && isStrategic(p)).length < MAX_LIVE;
  const course = (tag: string) => (tag === player ? undefined : next.countries[tag]?.course);
  // A crisis that opens says what it grew from: the period's incident, a claim, an ambition.
  const opening = (p: Plan): Because | undefined => {
    // The answer to an act of aggression says so: alarm at the attacker, or the world body's call over its war on the victim.
    const answered = p.origin?.startsWith("g") ? next.aggressions?.find((a) => a.id === p.origin) : undefined;
    if (answered) return p.cause === "treaty" ? { kind: answered.body === "un" ? "un-call" : "league-call", country: answered.against } : { kind: "aggression", country: answered.by };
    if (p.kind !== "war") return undefined;
    if (p.cause === "independence" && p.target) return { kind: "breakaway", country: p.target };
    if (asksPassage(next, p)) return { kind: "passage" };
    const i = ctx.incidents.find((x) => x.id === p.origin);
    return i ? { kind: "incident", incident: i.what, date: ctx.from.slice(0, 7) } : originOf(next, p);
  };
  const open = (fields: Omit<Plan, "id" | "since" | "moved">, id?: string): Plan => {
    const plan: Plan = { id: id ?? `p${ctx.turn}-${plans.filter((p) => p.id.startsWith(`p${ctx.turn}-`)).length + 1}`, ...fields, since: ctx.to, moved: ctx.to };
    // Crisis talks and a request for peace name their mediator, its envoy and the conference's city (engine/mediation.ts).
    mediate(next, plan, ctx.power);
    plans.push(plan);
    const shown = shownStage(plan);
    if (shown && shown !== "action") applied.push(change(plan, shown, opening(plan)));
    return plan;
  };
  // What the crises read off the world once a turn (engine/standoffs.ts).
  const world: World = { state: next, power: ctx.power, holders: ctx.holders, neighbors: ctx.neighbors };
  const lost = ctx.lost;
  const actors = [...actorsOf(next, ctx.power)].filter((t) => course(t)).sort();
  /** A side's principal: its strongest member, whose peace ends the war. */
  const principal = (side: string[]) => [...side].sort((a, b) => (ctx.power.get(b) ?? 0) - (ctx.power.get(a) ?? 0) || a.localeCompare(b))[0];
  /** Where each country's people live, from the map once it is asked for. */
  let centres: Map<string, [number, number]> | null | undefined;

  // The period's incidents land first: tension, memory, and the plan each answer opens (a war plan only while there is room for one).
  applyIncidents(
    next,
    ctx.incidents,
    {
      date: ctx.to,
      open: (fields) => {
        if (fields.by === player || !next.countries[fields.by] || (fields.target && !next.countries[fields.target])) return null;
        if (fields.kind === "war" && (!room() || busy(fields.by, "war") || live().filter((p) => p.kind === "war").length >= WAR_PLANS[era] || closeAllies(next, fields.by, fields.target!))) return null;
        // A neutral answers an incident with a war only on an attacker on its soil.
        if (fields.kind === "war" && isNeutral(next, fields.by) && !onItsSoil(next, fields.by, fields.target!)) return null;
        if (fields.kind !== "war" && live().some((p) => p.by === fields.by && p.kind === fields.kind && p.target === fields.target)) return null;
        return open(fields);
      },
    },
    applied,
  );

  // A new government judges the plans it inherited, and the news says what brought it.
  for (const tag of ctx.changed) {
    const c = course(tag);
    if (!c) continue;
    const how = next.countries[tag]?.domestic?.changed?.how;
    const because: Because = { kind: how === "election" ? "election-lost" : how === "coup" ? "coup" : "new-government" };
    for (const p of live().filter((x) => x.by === tag)) {
      const keep = p.kind === "war" ? c.hawk / 100 : p.kind === "join" ? 0.3 + (c.hawk / 100) * 0.6 : 0.6;
      if (dice(`rejudge:${p.id}`) >= keep) endPlan(next, p, { how: "failed", why: "government", date: ctx.to, because }, ctx.turn, applied);
    }
    const war = next.wars.find((w) => principal(w.attackers) === tag || principal(w.defenders) === tag);
    if (war && c.hawk < 40 && !busy(tag, "peace")) {
      const enemy = principal(war.attackers) === tag ? principal(war.defenders) : principal(war.attackers);
      if (enemy) open({ kind: "peace", by: tag, target: enemy, war: war.id, cause: "new-government", stage: "decision" });
    }
    for (const bloc of next.alliances.filter((a) => isMilitary(a) && a.members.includes(tag) && !isClientBond(next, a))) {
      const lead = bloc.members.filter((m) => m !== tag).sort((a, b) => (ctx.power.get(b) ?? 0) - (ctx.power.get(a) ?? 0))[0];
      if (lead && tieOf(next, tag, lead).trust < -20 && !busy(tag, "leave")) open({ kind: "leave", by: tag, bloc: bloc.id, cause: "new-government", stage: "decision" });
      // A regime overturned (a coup, a revolution, a rising) takes no bilateral alliance of the old one on trust: it keeps one
      // only against a threat it shares with the partner, and leaves the rest. Rashid Ali's government, in power by the coup
      // of 1 April 1941, denied Britain the bases of the treaty of 1930 (en.wikipedia.org/wiki/Anglo-Iraqi_War); Qaddafi's
      // had the British and American bases evacuated in 1970, the Derg closed Kagnew in 1977. Park Chung-hee's junta of
      // 1961 kept the American alliance: both feared North Korea.
      else if (lead && bloc.members.length === 2 && NEW_REGIME.has(how ?? "") && !busy(tag, "leave")) {
        const shared = Object.keys(c.ties).some((x) => x !== lead && c.ties[x].threat >= THREAT_SHARED && tieOf(next, lead, x).threat >= THREAT_SHARED);
        if (!shared) open({ kind: "leave", by: tag, bloc: bloc.id, cause: "new-government", stage: "decision" });
      }
    }
  }

  // A client government fights its patron only in a war of independence or a civil war of its own (Artem, 5 November
  // 2026). One turned against its patron – its trust in it at −50 or worse, or a new government there hostile to it –
  // declares itself independent and the treaty that bound them ends; the patron lets it go or fights to keep it, as its
  // regime, its appetite and its strength decide.
  for (const tag of Object.keys(next.countries).sort()) {
    const client = next.countries[tag].client;
    // A client with no foreign course of its own reads its patron as an ally (relations.ts tieOf) and stays one.
    if (!client || tag === player || next.countries[tag].dormant) continue;
    const patron = client.patron;
    const trust = tieOf(next, tag, patron).trust;
    const fresh = ctx.changed.includes(tag);
    if (trust > -50 && !(fresh && trust <= -20)) continue;
    const how = next.countries[tag].domestic?.changed?.how;
    const because: Because = trust <= -50 ? { kind: "patron", country: patron } : { kind: how === "coup" ? "coup" : how === "election" ? "election-lost" : "new-government" };
    declareIndependence(next, tag, because, applied);
    const pc = course(patron);
    if (!pc || !stands(world, patron) || warBetween(next, patron, tag)) continue;
    const keep = Math.min(0.95, KEEP_CLIENT[regimeOf(next, patron)] * clamp(pc.hawk / 50, 0.2, 2) * clamp(balance(world, patron, tag, []) - 0.5, 0, 1.5));
    if (dice(`open:breakaway:${tag}`) < keep) open({ kind: "war", by: patron, target: tag, cause: "independence", stage: "decision" });
  }

  // The date's plans that wait for a war a seeded plan began (an eve's allies), in both modes, before the treaties call anyone to it.
  for (const seed of intentionsOf(era, next.variant).follow ?? []) {
    if (plans.some((p) => p.id === `seed-${seed.id}`) || !seededWar(next, seed.after ?? seed.war)) continue;
    const plan = fromSeed(next, seed, ctx.to, ctx.holders);
    if (!plan) continue;
    mediate(next, plan, ctx.power);
    plans.push(plan);
    const shown = shownStage(plan);
    if (shown && shown !== "action") applied.push(change(plan, shown));
  }

  // Allies are called to a war by their treaties to defend the attacked: those of a country attacked, and of every
  // defender that now faces a new enemy – unless it joined the war far from that enemy of its own will. A government
  // that enters a war does not bind its allies to it, nor does an aggressor when others come to its victim's aid;
  // their allies may follow them, as the attacker's allies may, by opportunity.
  for (const c of applied.slice()) {
    if (c.kind !== "war" && c.kind !== "enter") continue;
    const war = next.wars.find((w) => w.id === c.war);
    // A colonial war is the metropole's alone: no treaty calls its allies against its colony's rising (engine/colonies.ts).
    // Nor is a civil war anyone's treaty case: its own recognition, volunteers and interventions decide who comes (engine/civilWar.ts).
    if (!war || (next.colonies ?? []).some((x) => !x.end && x.war === war.id) || civilWarOf(next, war.id)) continue;
    const inWar = (t: string) => war.attackers.includes(t) || war.defenders.includes(t);
    const call = (g: string, side: "attackers" | "defenders", cause: "treaty" | "opportunity", pledge?: string) => {
      // Asked once: a government already weighing this war, or that lately refused it, is not asked again. A neutral is not asked.
      if (!course(g) || inWar(g) || isNeutral(next, g) || plans.some((p) => p.kind === "join" && p.by === g && p.war === war.id)) return;
      if (war[side === "attackers" ? "defenders" : "attackers"].some((e) => allied(next, g, e))) return;
      const enemy = principal(war[side === "attackers" ? "defenders" : "attackers"]);
      // A treaty's call against an atomic power is weighed against its bomb: by the dice at its deterrence, half as often by a guardian with bombs of its own.
      if (cause === "treaty" && enemy && dice(`treaty:atom:${g}:${war.id}`) < nuclearShield(next, enemy) * (hasBomb(next, g) ? 0.5 : 1)) return;
      // A guardian already fighting this enemy has nothing left to decide: it stands at its ally's side from the first day.
      // Britain and France, at war with Germany since September 1939, moved into Belgium at its call on 10 May 1940, the
      // morning Germany struck it, the BEF with ten divisions (en.wikipedia.org/wiki/German_invasion_of_Belgium_(1940),
      // oldid 1389308973); a month's turn had sent them a turn late.
      if (cause === "treaty" && side === "defenders" && enemy && fightingBetween(next, g, enemy)) {
        war.defenders.push(g);
        applied.push({ kind: "enter", war: war.id, name: war.name, country: g, side });
        return;
      }
      open({ kind: "join", by: g, war: war.id, side, ...(enemy ? { target: enemy } : {}), cause, stage: cause === "treaty" ? "decision" : "tension", ...(pledge ? { pledge } : {}) });
    };
    // The partners the war's plan counted on that did not strike with it – its blank cheques – each weigh their own plan to
    // join it on the attackers' side, at the decision, before anyone's treaties or appetites are asked.
    if (c.kind === "war" && c.plan) {
      const plan = plans.find((p) => p.id === c.plan);
      if (plan?.kind === "war") for (const x of plan.partners ?? []) if (x !== next.player && next.countries[x]) call(x, "attackers", "treaty", plan.id);
    }
    // Where the blow falls on a defender: what its enemies hold or fight in of its land, else its province nearest them.
    const land = new Map<string, string[]>();
    const landOf = (m: string) => {
      let ids = land.get(m);
      if (!ids) land.set(m, (ids = warLand(next, war, m, ctx.map, () => (centres ??= ctx.map ? countryCentres(next, ctx.map) : null))));
      return ids;
    };
    // Whether a guardian's bond to a defender binds it here: against these enemies (a treaty or a word aimed at other powers
    // alone does not), a treaty in its area, any other bond on the defender's home land only.
    const binds = (g: string, m: string, enemies: readonly string[]) => {
      const bond = bindsAgainst(next, g, m, enemies);
      if (bond && !bond.bloc && !bond.word) return false;
      if (!ctx.map) return true;
      const ids = landOf(m);
      if (!ids.length) return true;
      const blocs = next.alliances.filter((a) => isMilitary(a) && a.members.includes(g) && a.members.includes(m) && aimsAt(aimedOf(a), enemies));
      const areas = blocs.map(areaOf);
      const home = (centres ??= countryCentres(next, ctx.map)).get(m);
      return ids.some((id) => {
        const at = ctx.map![id]?.at;
        if (!at) return true;
        if (areas.some((a) => a && inArea(a, at))) return true;
        // A bond with no area of its own – a bilateral treaty, a pledge – covers the defender's home, not an overseas possession.
        return (areas.some((a) => !a) || !blocs.length) && (!home || distanceKm(home, at) <= HOME_KM);
      });
    };
    // A defender's guardians: its allies and those who gave their word to protect it – but not one already fighting
    // another war at its side, which is not dragged into a second over the same country (Britain and France, at war
    // with Germany over Poland, declared none on the Soviet Union when it invaded too).
    const guardians = (m: string) => {
      const out = new Set(alliesOf(next, m));
      for (const x of Object.values(next.countries)) if (x.course?.aims.some((a) => a.kind === "protect" && a.target === m)) out.add(x.tag);
      // Fighting, or already on its way to fight there: a live plan to enter another war on the country's side.
      const side = (w: War, x: string) => (w.defenders.includes(x) ? "defenders" : w.attackers.includes(x) ? "attackers" : null);
      const fighting = (g: string) =>
        next.wars.some((w) => w.id !== war.id && side(w, m) !== null && side(w, m) === side(w, g)) ||
        live().some((p) => p.kind === "join" && p.by === g && p.war !== war.id && p.side !== undefined && next.wars.some((w) => w.id === p.war && side(w, m) === p.side));
      return [...out].filter((g) => !fighting(g)).sort();
    };
    const follow = (g: string, side: "attackers" | "defenders", enemy: string) => {
      const gc = course(g);
      if (!gc || gc.hawk < 55 || tieOf(next, g, enemy).tension < 40) return;
      // Nobody joins a war against a nuclear power for the opportunity, unless it has the bomb itself (engine/atom.ts).
      if (nuclearShield(next, enemy) >= 0.2 && !next.countries[g]?.arsenal?.nuclear) return;
      if (room() && dice(`open:join:${g}:${war.id}`) < 0.5) call(g, side, "opportunity");
    };
    // Whether a guardian can bring its forces to the war: over land to where the blow falls (or to a defender close by,
    // without the map), or with the ships to reach the enemy (engine/warMeans.ts) – or they stand there already, a
    // patron's in the state it keeps (Russia's in Abkhazia, engine/movements.ts keepersOf).
    // A guardian whose troops stand in the partner's land is there already (garrisons.ts): Britain's in Egypt under the treaty
    // of 1936, however few of its ships were free to carry more.
    const reaches = (g: string, m: string, enemy: string) => {
      if (keeps(next, g, m) || liveGarrisons(next).some((x) => x.by === g && x.in === m) || attackReach(next, g, enemy).reach >= LIMITED) return true;
      if (!ctx.map) return tieOf(next, g, m).near >= 45 || Boolean(tieOf(next, g, m).land);
      const home = (centres ??= countryCentres(next, ctx.map)).get(g);
      return !home || landOf(m).some((id) => {
        const at = ctx.map![id]?.at;
        return !at || distanceKm(home, at) <= REACH_KM;
      });
    };
    // A guardian bound here is called by treaty – unless it cannot reach the war at all (the Falklands from Brussels): it
    // declares itself at most. One whose treaty does not reach this land may still follow by opportunity.
    // A bloc holds a member that attacked another to account only where the rest of it outweighs the attacker: no Latin
    // American state fought the United States over Panama, nor a Warsaw Pact state the Soviet Union over Prague.
    const overawed = (g: string, m: string) => {
      const out = ctx.suspended.filter((s) => s.war === war.id && s.members.includes(g) && s.members.includes(m));
      // Bound to the victim by another bloc or its own word, a guardian is called as ever.
      if (!out.length || sharedBlocs(next, g, m).some((b) => !out.some((s) => s.bloc === b.id)) || next.countries[g]?.course?.aims.some((a) => a.kind === "protect" && a.target === m)) return false;
      return out.every((s) => s.members.reduce((sum, x) => sum + (ctx.power.get(x) ?? 0), 0) <= (ctx.power.get(s.by) ?? 0));
    };
    // Under a bilateral treaty the attacked partner calls its ally only when it needs the ally's war more than its
    // neutrality: the strength the ally can bring against the enemy outweighs the new front its entry opens – the enemy's
    // strength that reaches the ally, less the ally's own (arsenal.ts combatPower, warMeans.ts attackMeans). Britain kept
    // Portugal neutral under the alliance of 1373 and asked only for the Azores in 1943, and Egypt formally neutral under the
    // treaty of 1936 until February 1945; Japan, asked under the alliance of 1902, entered in August 1914. A bloc's
    // collective defence and a guardian's own word bind as they are.
    // One strikes another over a land border whatever its fleet, or with the means to reach it (warMeans.ts attackMeans).
    let contacts: Set<string> | null | undefined;
    const strikes = (a: string, b: string) => canStrike(next, a, b, (contacts ??= ctx.neighbors ? withGarrisonContacts(next, ctx.neighbors, landContacts(next, ctx.neighbors)) : null));
    const calls = (g: string, m: string, enemies: readonly string[]) => {
      const blocs = sharedBlocs(next, g, m).filter((a) => aimsAt(aimedOf(a), enemies));
      const word = next.countries[g]?.course?.aims.some((a) => a.kind === "protect" && a.target === m && aimsAt(a.against, enemies));
      if (word || !blocs.length || blocs.some((a) => a.members.length > 2)) return true;
      const brings = enemies.some((e) => strikes(g, e)) ? combatPower(next, g) : 0;
      const against = enemies.reduce((s, e) => s + (strikes(e, g) ? combatPower(next, e) : 0), 0);
      return brings > Math.max(0, against - combatPower(next, g));
    };
    const guard = (g: string, m: string, enemy: string, enemies: readonly string[] = [enemy]) => {
      if (!binds(g, m, enemies) || overawed(g, m)) follow(g, "defenders", enemy);
      else if (reaches(g, m, enemy) && calls(g, m, enemies)) call(g, "defenders", "treaty");
    };
    if (c.kind === "enter") {
      const other = c.side === "attackers" ? "defenders" : "attackers";
      // Those who joined this war of their own will, earlier or this turn.
      const joiners = new Set([...next.chronicle.flatMap((e) => e.applied), ...applied].flatMap((x) => (x.kind === "enter" && x.war === war.id && x.country !== c.country ? [x.country] : [])));
      // A country that enters a war was not attacked: its allies are not bound to follow it, even into a war at its door
      // (Turkey defending Azerbaijan called all of NATO against Armenia); they may follow it by opportunity.
      for (const g of [...alliesOf(next, c.country)].sort()) follow(g, c.side, war[other][0]);
      // A treaty defends the attacked: the guardians of a defender facing a new enemy are bound to it; an aggressor's
      // allies are not bound to the war it chose when others come to its victim's aid – they may follow it by opportunity.
      for (const m of war[other]) {
        if (joiners.has(m) && tieOf(next, c.country, m).near < 60) continue;
        for (const g of guardians(m)) {
          if (other === "defenders") guard(g, m, c.country);
          else follow(g, other, c.country);
        }
      }
      continue;
    }
    for (const m of war.defenders) for (const g of guardians(m)) guard(g, m, principal(war.attackers), war.attackers);
    for (const a of war.attackers) for (const g of [...alliesOf(next, a)].sort()) follow(g, "attackers", war.defenders[0]);
  }

  // History's dated plans, in the historical mode: each enters when its day to open comes, or a turn ahead when it opens and
  // strikes inside the coming one (opensAhead). One that enters with history's day already past – the turns grew longer
  // meanwhile – strikes at the next turn's start, not by the dice months on.
  if (next.mode === "historical") {
    const coming = turnDays({ ...next, date: ctx.to });
    for (const written of intentionsOf(era, next.variant).dated) {
      // A treaty's seed enters at the first turn that finds its terms met, however long ago the surrender came (treatySeed).
      const seed = treatySeed(next, written);
      if (!seed?.opens || (seed.opens <= ctx.days.from && !written.treaty) || !(seed.opens <= ctx.days.to || opensAhead(seed, coming)) || plans.some((p) => p.id === `seed-${seed.id}`)) continue;
      const plan = fromSeed(next, seed, ctx.to, ctx.holders);
      if (plan) {
        if (plan.due && plan.due < ctx.to && heldToDay(next, plan)) plan.due = ctx.to;
        mediate(next, plan, ctx.power);
        plans.push(plan);
        const shown = shownStage(plan);
        if (shown && shown !== "action") applied.push(change(plan, shown));
      }
    }
  }
  // What a war history holds to its day entered play with: the balance, the target's bomb, trust, trouble at home, the
  // economy's pain and a shared bloc, which only a change since can turn (crisisRates `held`). A plan under way on the start
  // date has it from the first turn.
  const thousandths = (x: number) => Math.round(x * 1000) / 1000;
  for (const p of plans) {
    if (p.end || p.entered || p.kind !== "war" || !p.target || !p.due || !heldToDay(next, p)) continue;
    const s = standoff(world, p);
    const theirs = [p.target, ...s.backers.map((x) => x.tag)];
    p.entered = {
      odds: thousandths(enteredBalance(lensIn(world), p, theirs, true)),
      shield: thousandths(nuclearShield(next, p.target)),
      trust: Math.round(tieOf(next, p.by, p.target).trust),
      trouble: thousandths(s.home.trouble),
      pain: thousandths(s.home.pain),
      bloc: blocBrake(next, p),
      theirs,
    };
  }

  // The player's provocations: a country can answer them with a war decided now and fought next turn at the earliest.
  const provoked = new Map<string, number>();
  const add = (tag: string, n: number) => provoked.set(tag, (provoked.get(tag) ?? 0) + n);
  for (const c of applied) {
    if ((c.kind === "occupy" || c.kind === "annex") && c.to === player && c.from !== player && !warBetween(before, c.from, player) && !warBetween(next, c.from, player)) add(c.from, 40);
    if (c.kind === "sanction" && c.by === player && c.change !== "lifted") add(c.against, c.change === "full" ? 25 : 15);
  }
  for (const [key, n] of ctx.raised) {
    const [a, b] = key.split("|");
    if (a === player) add(b, n);
    if (b === player) add(a, n);
  }
  for (const [tag, sum] of [...provoked].sort((a, b) => a[0].localeCompare(b[0]))) {
    const c = course(tag);
    if (!c || sum < 25 || warBetween(next, tag, player) || live().some((p) => p.kind === "war" && p.by === tag && p.target === player)) continue;
    if (isNeutral(next, tag) && !onItsSoil(next, tag, player)) continue;
    if (balance(world, tag, player, []) < 0.3) continue;
    // A player with the bomb is provoked far less safely (engine/atom.ts).
    if (dice(`provoked:${tag}`) < clamp((sum / 50) * (c.hawk / 50), 0, 0.9) * (1 - nuclearShield(next, player))) open({ kind: "war", by: tag, target: player, cause: "incident", stage: "decision" });
  }

  // The wars' course, read once for every country weighed here: what these loops open are plans, which it does not rest on.
  let warCourse: Reading | undefined;
  const reading = () => (warCourse ??= readState(next, ctx.map));
  // War-weary principals seek peace: sooner when their friends turn away from them or trouble grows at home, later while the world stands by them.
  for (const war of next.wars) {
    // A colonial war ends as the colony's way does: the metropole gives in, crushes the rising or lets it go (engine/colonies.ts);
    // a civil war as its own engine ends it (engine/civilWar.ts).
    if ((next.colonies ?? []).some((x) => !x.end && x.war === war.id) || civilWarOf(next, war.id)) continue;
    for (const [tag, enemy] of [
      [principal(war.attackers), principal(war.defenders)],
      [principal(war.defenders), principal(war.attackers)],
    ]) {
      const c = tag ? course(tag) : undefined;
      if (!c || !enemy || busy(tag, "peace") || yearsBetween(war.since, ctx.to) < 0.5) continue;
      const years = yearsBetween(war.since, ctx.to);
      const home = homeIn(lensIn(world), tag);
      // Any government tires of a war that drags on past four years.
      const pressed = (lost.get(tag) ?? 0) >= 0.25 || (home.trouble >= 0.5 && years >= 1);
      const weary = pressed || c.reach < 30 || (years >= 3 && c.hawk < 50) || years >= 4;
      if (!weary) continue;
      // Tired but neither bled nor in turmoil, it does not leave an ally by treaty to fight their enemy alone: Japan stayed
      // in from 1914 to Versailles; Russia made its separate peace in 1918 with its army gone and revolution at home.
      if (!pressed && boundToFight(next, tag, enemy, war)) continue;
      // Nor does a government its enemy attacked while the enemy holds its coalition's land and its people will fight (holdsOut).
      if (holdsOut(next, tag, enemy, war, () => (occupied ??= occupiedBy(next)), ctx.map, ctx.neighbors, reading)) continue;
      const side = war.attackers.includes(tag) ? war.attackers : war.defenders;
      const other = side === war.attackers ? war.defenders : war.attackers;
      const sum = (tags: string[]) => tags.reduce((s, x) => s + (ctx.power.get(x) ?? 0), 0);
      const fighting = [...war.attackers, ...war.defenders];
      // Its side with half the weight of everyone who stands by it from outside the war, against the other side with its friends;
      // a country that has lost half its people sues whatever its friends say.
      const stand = (sum(side) + 0.5 * backingOf(lensIn(world), tag, enemy, fighting)) / Math.max(0.01, sum(other) + 0.5 * backingOf(lensIn(world), enemy, tag, fighting));
      const held = ((lost.get(tag) ?? 0) >= 0.5 ? 1.5 : clamp(1.4 - 0.4 * stand, 0.5, 1.5)) * (1 + 0.5 * home.trouble);
      // A government that still claims land its enemy holds does not sue while its people will fight for it: a peace it
      // asks for leaves that land with the enemy (China after 1937, Ukraine after 2022). Half its people lost, it sues anyway.
      const giving = (lost.get(tag) ?? 0) < 0.5 && claimsFrom(next, tag, enemy, true) ? yieldOf(willToFight(next, tag)) : 1;
      // Nor does it ask for a peace that signs away its own soil while it can fight on and has hope (carryOut's rule).
      if (holdsHome(next, war, tag, ctx.map) && !cannotFightOn(next, tag, other, ctx.map, ctx.neighbors, reading()) && !hopeless(next, tag, enemy, ctx.map, undefined, reading())) continue;
      if (dice(`open:peace:${tag}:${war.id}`) < chance((years >= 4 && c.reach >= 30 ? 1 : 2) * held * giving)) open({ kind: "peace", by: tag, target: enemy, war: war.id, cause: "weariness", stage: "decision" });
    }
    // A member with no hope leaves its coalition by a separate peace (PM, 12 December 2026): one whose gates are open – its
    // outlook hopeless with no ally's army on its fronts (hopeless), or no army or interior left to fight on with
    // (cannotFightOn) – asks the enemy's principal for terms while its partners fight on. France signed at Compiègne on 22
    // June 1940 though it had agreed with Britain at the Supreme War Council on 28 March 1940 never to conclude a separate
    // peace, Reynaud owning it 'physically incapable of carrying on' (en.wikipedia.org/wiki/Anglo-French_Supreme_War_Council,
    // oldid 1387234435); Russia at Brest-Litovsk on 3 March 1918; Italy at Cassibile on 3 September 1943 (en.wikipedia.org/wiki/Armistice_of_Cassibile); Finland, Romania
    // and Bulgaria in 1944 (/wiki/Moscow_Armistice). Its terms take the usual path (peaceChance, carryOut). Both gates need
    // the enemy on its land, so a member none of whose land the enemy holds is passed over unread. The peace is its own
    // (Plan.separate): it leaves its wars with the enemy's side, and its partners fight on.
    if (!war.truce && yearsBetween(war.since, ctx.to) >= 0.5) {
      for (const [side, other] of [
        [war.attackers, war.defenders],
        [war.defenders, war.attackers],
      ] as const) {
        const lead = principal(side);
        const enemy = principal(other);
        if (!enemy) continue;
        for (const tag of side) {
          if (tag === lead || !course(tag) || busy(tag, "peace") || !(lost.get(tag) ?? 0)) continue;
          if (!hopeless(next, tag, enemy, ctx.map, undefined, reading()) && !cannotFightOn(next, tag, other, ctx.map, ctx.neighbors, reading())) continue;
          open({ kind: "peace", by: tag, target: enemy, war: war.id, cause: "weariness", stage: "decision", separate: true });
        }
      }
    }
  }

  // A line quiet for ARMISTICE_QUIET opens talks by rule, whatever the wills (PM, 4 December 2026): Korea's line settled in
  // June 1951 and talks opened at Kaesong on 10 July (en.wikipedia.org/wiki/Korean_Armistice_Agreement). The wills decide
  // the answer (peaceChance, armistice), not whether talks open. Once while the line stands: none since it last moved.
  // The side the line leaves the worse off asks – the one with the more of its people held.
  for (const war of next.wars) {
    if (war.truce || !war.quiet || yearsBetween(war.quiet, ctx.to) < ARMISTICE_QUIET - 0.01) continue;
    if ((next.colonies ?? []).some((x) => !x.end && x.war === war.id) || civilWarOf(next, war.id)) continue;
    if (plans.some((x) => x.kind === "peace" && x.war === war.id && (!x.end || x.since >= war.quiet!))) continue;
    const [a, d] = [principal(war.attackers), principal(war.defenders)];
    if (!a || !d) continue;
    const by = (lost.get(d) ?? 0) > (lost.get(a) ?? 0) ? d : a;
    const target = by === a ? d : a;
    if (!course(by) || busy(by, "peace")) continue;
    // A quiet line opens no talks a side that holds out would refuse or would not ask for (holdsOut): the Phoney War's.
    if (holdsOut(next, d, a, war, () => (occupied ??= occupiedBy(next)), ctx.map, ctx.neighbors, reading)) continue;
    open({ kind: "peace", by, target, war: war.id, cause: "weariness", stage: "decision" });
  }

  // A side that went to war for part of the enemy's land (War.goal) and holds all of it has what it fought for: it offers
  // peace on the line, keeping what it holds, and the enemy weighs it as any peace on the line (peaceChance) – Finland signed
  // at Moscow on 12 March 1940 once the Karelian Isthmus was lost; Romania gave up Bessarabia and Northern Bukovina to the
  // ultimatum of 26 June 1940 and no more was taken.
  for (const war of next.wars) {
    if (!war.goal || war.truce || civilWarOf(next, war.id)) continue;
    for (const [side, other] of [
      [war.attackers, war.defenders],
      [war.defenders, war.attackers],
    ]) {
      const tag = principal(side);
      const enemy = principal(other);
      // A goal held since the war began is its cause, not its result (War.heldAtStart): no peace for it until some of it
      // has been lost and taken back.
      const key = side === war.attackers ? "attackers" : "defenders";
      const holds = goalHeld(next, war, side);
      if (war.heldAtStart?.includes(key)) {
        if (holds) continue;
        war.heldAtStart = war.heldAtStart.filter((k) => k !== key);
        if (!war.heldAtStart.length) delete war.heldAtStart;
      }
      if (!tag || !enemy || !course(tag) || busy(tag, "peace") || !holds) continue;
      // One whose ally by treaty still fights the same enemy keeps what it took for the general peace: Japan, holding
      // Tsingtao and the islands from November 1914, turned down Germany's approaches for a separate peace through 1915
      // and 1916 (en.wikipedia.org/wiki/Japan_during_World_War_I) and had them confirmed at Versailles.
      if (boundToFight(next, tag, enemy, war)) continue;
      // Its terms need no weighing: it offers them at once, as an ultimatum.
      open({ kind: "peace", by: tag, target: enemy, war: war.id, cause: "claim", stage: "action" });
    }
  }

  // A war for passage (forPassage): its aggressor offers its terms once, as the war opens – an ultimatum, as Japan's to
  // Thailand and Germany's to Belgium and Denmark were.
  for (const war of next.wars) {
    const by = forPassage(next, war);
    const target = by && principal(war.defenders);
    if (!by || !target || !course(by) || plans.some((x) => x.kind === "peace" && x.war === war.id && x.by === by && x.cause === "passage")) continue;
    open({ kind: "peace", by, target, war: war.id, cause: "passage", stage: "action" });
  }

  // A government that has pledged its allies a war on a pact partner (PlanSeed.treaty: Yalta's pledge to strike Japan once
  // Germany was beaten) gives notice of the pact once that war is in play: the Soviet Union denounced its neutrality pact
  // with Japan on 5 April 1945 (en.wikipedia.org/wiki/Soviet–Japanese_Neutrality_Pact). One that strikes unpledged gives none.
  for (const p of live().filter((x) => x.kind === "war" && x.target && pledgedToAllies(next, x))) {
    if (busy(p.by, "leave")) continue;
    const pact = next.alliances.find((a) => isPact(a) && a.members.length === 2 && a.members.includes(p.by) && a.members.includes(p.target!));
    if (pact) open({ kind: "leave", by: p.by, target: p.target, bloc: pact.id, cause: "treaty", stage: "decision" });
  }

  // A bloc founded against a threat ends with it: at once when the threat is gone, and a member leaves when none of them
  // fears it any more – about two years after (a treaty past its term lapses, engine/foreign.ts).
  for (const bloc of next.alliances.filter((a) => a.against && (isMilitary(a) || isPact(a)) && !isClientBond(next, a))) {
    const target = bloc.against!;
    if (!stands(world, target)) {
      applied.push({ kind: "alliance-ended", alliance: bloc.id, name: bloc.name, members: [...bloc.members] });
      next.alliances = next.alliances.filter((a) => a !== bloc);
      continue;
    }
    if (bloc.members.some((m) => tieOf(next, m, target).threat >= THREAT_SHARED)) continue;
    const by = bloc.members.filter((m) => course(m) && !busy(m, "leave")).sort((a, b) => (ctx.power.get(a) ?? 0) - (ctx.power.get(b) ?? 0) || a.localeCompare(b))[0];
    if (by && dice(`open:dissolve:${bloc.id}`) < chance(0.5)) open({ kind: "leave", by, bloc: bloc.id, cause: "threat", stage: "decision" });
  }

  // A government betrayed by its bloc's leader thinks of leaving it.
  for (const tag of actors) {
    if (busy(tag, "leave")) continue;
    for (const bloc of next.alliances.filter((a) => (isMilitary(a) || isPact(a)) && a.members.includes(tag) && !isClientBond(next, a))) {
      const lead = bloc.members.filter((m) => m !== tag).sort((a, b) => (ctx.power.get(b) ?? 0) - (ctx.power.get(a) ?? 0))[0];
      if (!lead || tieOf(next, tag, lead).trust > -50) continue;
      if (dice(`open:leave:${tag}:${bloc.id}`) < chance(1)) {
        open({ kind: "leave", by: tag, bloc: bloc.id, cause: "incident", stage: "decision" });
        break;
      }
    }
  }

  // Wars: a claim, an ambition, or tension past bearing, weighed by appetite, reach and means – and politics at home:
  // where votes count a government in trouble has no stomach for a war; an autocracy in trouble looks for one.
  const w = world;
  let atHome: ReturnType<typeof heldByOthers> | undefined;
  for (const tag of actors) {
    const c = course(tag)!;
    const wars = live().filter((p) => p.kind === "war").length;
    if (wars >= WAR_PLANS[era] || !room()) break;
    if (busy(tag, "war") || c.reach < 20 || next.wars.filter((x) => x.attackers.includes(tag) || x.defenders.includes(tag)).length >= 2) continue;
    const neutral = isNeutral(next, tag);
    const targets = new Map<string, { cause: Plan["cause"]; m: number }>();
    for (const a of c.aims) {
      if ((a.kind === "reclaim" || a.kind === "expand") && a.target) targets.set(a.target, { cause: a.kind === "reclaim" ? "claim" : "ambition", m: a.weight / 50 });
    }
    for (const [other, t] of Object.entries(c.ties)) if (t.tension >= 60 && t.trust <= -30 && !targets.has(other)) targets.set(other, { cause: "incident", m: t.tension / 50 });
    if (next.mode !== "historical") for (const x of rivalsAtHome(next, tag, (atHome ??= heldByOthers(next)).get(tag))) if (!targets.has(x)) targets.set(x, { cause: "claim", m: CLAIM_FIRM / 50 });
    const home = homeIn(lensIn(w), tag);
    const appetite = home.votes ? 1 - 0.6 * home.trouble : 1 + 0.5 * home.trouble;
    let best: { target: string; cause: Plan["cause"]; rate: number } | null = null;
    for (const [target, { cause, m }] of [...targets].sort((a, b) => a[0].localeCompare(b[0]))) {
      if (target === tag || !stands(w, target) || closeAllies(next, tag, target) || fightingBetween(next, tag, target) || balance(w, tag, target, []) < 0.35) continue;
      // A neutral plans a war only on an attacker on its soil.
      if (neutral && !onItsSoil(next, tag, target)) continue;
      // What the country is after for decades weighs on the plan (engine/strategyRules.ts warWill): none while a
      // project against the target still gathers its forces, more where the target is its goal, less for every
      // strategy that wants peace – an expansion only while its government still wants the land (strategyRules.ts
      // wantedStill). And a pact with the target holds it back: not at all in the pact's first year and a half, seldom
      // while it stands (engine/relations.ts pactBrake).
      const lead = warWill(next.countries[tag]?.strategies?.filter((s) => wantedStill(next, tag, s, c.aims)), target) * pactBrake(next, tag, target, ctx.to);
      if (lead <= 0) continue;
      const f = clamp(balance(w, tag, target, []) - 0.3, 0.1, 1.5);
      // Goodwill between the two holds a claim back: détente made no difference to China's crises over Taiwan before.
      // A nuclear power is far less likely to be attacked: its bombs weigh on every plan against it (engine/atom.ts).
      // Members of one bloc seldom come to a quarrel worth a war (the crisis is braked at every step too).
      const rate =
        ((byEra(ERA_WAR, ctx.to) * mode * clamp(Math.max(m, motive(next, { by: tag, target, cause })), 0.3, 2) * (c.hawk / 50) * (c.reach / 50) * f * appetite) / goodwillOf(next, tag, target)) *
        (1 - nuclearShield(next, target)) *
        (allied(next, tag, target) ? 0.3 : 1) *
        (isNeutral(next, target) ? NEUTRAL_TARGET : 1) *
        lead;
      if (!best || rate > best.rate) best = { target, cause, rate };
    }
    if (!best || dice(`open:war:${tag}:${best.target}`) >= chance(best.rate)) continue;
    const partners = [...alliesOf(next, tag)]
      .filter((x) => x !== player && course(x) && (tieOf(next, x, best.target).tension >= 30 || tieOf(next, x, best.target).trust <= -20))
      .sort((a, b) => (ctx.power.get(b) ?? 0) - (ctx.power.get(a) ?? 0))
      .slice(0, 2);
    open({ kind: "war", by: tag, target: best.target, ...(partners.length ? { partners } : {}), cause: best.cause, stage: best.cause === "incident" ? "incident" : "tension" });
  }

  // Blocs: against the threat a government fears most, with others who fear it too, or by joining a bloc that already stands against it.
  // How close two countries are, 0–100, from where their people live (the map), else as a course's tie says.
  const nearOf = (a: string, b: string) => {
    centres ??= ctx.map ? countryCentres(next, ctx.map) : null;
    const pa = centres?.get(a);
    const pb = centres?.get(b);
    return pa && pb ? Math.round(100 * clamp(1 - (distanceKm(pa, pb) - 600) / 3000, 0.1, 1)) : tieOf(next, a, b).near;
  };
  // A bloc is made with those who can strike its threat (canStrike), by those holding some of their own land (sealsNoBloc).
  let touching: Set<string> | null | undefined;
  const strikesThreat = (a: string, threat: string) => canStrike(next, a, threat, (touching ??= ctx.neighbors ? withGarrisonContacts(next, ctx.neighbors, landContacts(next, ctx.neighbors)) : null));
  const home = holdingHome(next);
  for (const tag of actors) {
    if (!room()) break;
    const c = course(tag)!;
    // A government in exile or off its land fights beside others but seals no bloc: Poland's in London founded none and joined none.
    if (busy(tag, "bloc") || sealsNoBloc(next, tag, home)) continue;
    const [threat, t] = Object.entries(c.ties).sort((a, b) => b[1].threat - a[1].threat || a[0].localeCompare(b[0]))[0] ?? [];
    // A country alarmed by the threat's attacks of the past year looks for allies sooner (engine/aggression.ts).
    const alarm = threat ? alarmOf(next, tag, threat) : 0;
    // Nor against one it fights beside (occupation.ts fightsBeside): Hungary, at war on Yugoslavia beside Germany in April 1941,
    // sought no alliance with Britain against Germany; its talks with the Allies waited for 1943.
    if (!threat || !t || t.threat < (alarm >= 0.5 ? 40 : 50) || allied(next, tag, threat) || fightsBeside(next, tag, threat)) continue;
    // A neutral seeks no allies – unless a grave attack next door makes it give its neutrality up for an open alliance
    // (Finland and Sweden in 2022); it founds no bloc of its own. One that stays out by its own choice, with no treaty
    // to say so (engine/strategy.ts), is moved sooner: by an attack that alarms it and a threat as grave.
    const neutral = isNeutral(next, tag);
    if (neutral && (alarm < 1 || t.threat < 60)) continue;
    if (!neutral && keepsOut(next.countries[tag]?.strategies) && (alarm < 0.5 || t.threat < 60)) continue;
    const covered = [...alliesOf(next, tag)].some((x) => tieOf(next, x, threat).threat >= 35);
    if (covered) continue;
    if (dice(`open:bloc:${tag}:${threat}`) >= chance(0.5 * (t.threat / 50) * mode * (1 + alarm))) continue;
    // A bloc is joined in its own part of the world: near at least one member (their people within ~2,250 km), or not at
    // all (Japan and South Korea joined NATO against China in the statistics runs); far away, a government founds its own.
    // Only an open bloc takes members – no one joins a bilateral treaty – and none where relations with a member are broken
    // or a member is the other half of a divided nation.
    const existing = next.alliances
      .filter(
        (a) =>
          isMilitary(a) &&
          isOpen(a) &&
          !a.members.includes(tag) &&
          !a.members.includes(threat) &&
          a.members.some((m) => tieOf(next, m, threat).threat >= 50) &&
          a.members.some((m) => nearOf(tag, m) >= 45) &&
          strikesThreat(tag, threat) &&
          !a.members.some((m) => estranged(next, tag, m) || relationsOf(next, tag, m) === "broken"),
      )
      .find((a) => {
        const lead = [...a.members].sort((x, y) => (ctx.power.get(y) ?? 0) - (ctx.power.get(x) ?? 0))[0];
        return tieOf(next, tag, lead).trust >= 10;
      });
    if (existing) {
      if (!unwelcome(w, tag, existing)) open({ kind: "bloc", by: tag, target: threat, bloc: existing.id, cause: "threat", stage: "tension" });
      continue;
    }
    if (neutral) continue;
    // Its partners too come from its own part of the world (Egypt founded a pact with Poland and Romania in 1940): no
    // neutral, none it has broken relations with, none already bound to it by a bloc as strong, and none already planning
    // a bloc with it (one plan for a pair). Two at most, and never two open enemies of each other.
    const blocKind = t.threat >= 65 ? "alliance" : "pact";
    const partners: string[] = [];
    for (const x of actors
      .filter(
        (x) =>
          x !== tag &&
          x !== threat &&
          !sealsNoBloc(next, x, home) &&
          !allied(next, x, threat) &&
          !warBetween(next, tag, x) &&
          tieOf(next, tag, x).trust >= 0 &&
          tieOf(next, x, threat).threat >= 35 &&
          nearOf(tag, x) >= 45 &&
          !isNeutral(next, x) &&
          !estranged(next, tag, x) &&
          relationsOf(next, tag, x) !== "broken" &&
          !allied(next, tag, x) &&
          !(blocKind === "pact" && pacted(next, tag, x)) &&
          !live().some((q) => q.kind === "bloc" && !q.bloc && q.by === x && q.partners?.includes(tag)),
      )
      .sort((a, b) => tieOf(next, b, threat).threat * (ctx.power.get(b) ?? 0) - tieOf(next, a, threat).threat * (ctx.power.get(a) ?? 0))) {
      if (partners.length >= 2) break;
      if (![tag, ...partners].some((p) => openEnemies(next, p, x)) && strikesThreat(x, threat)) partners.push(x);
    }
    if (!partners.length) continue;
    open({ kind: "bloc", by: tag, target: threat, partners, blocKind, cause: "threat", stage: "tension" });
  }

  // Vultures: a claim on a country that is losing its war is a reason to enter it – not for one already at war with it in a
  // war of its own, which has its claim to fight for there and would only take on that war's other enemies (the Soviet
  // Union, at war with Poland from 17 September 1939, never entered Germany's war and so never fought Britain and France).
  for (const war of next.wars) {
    for (const side of ["attackers", "defenders"] as const) {
      for (const x of war[side]) {
        if ((lost.get(x) ?? 0) < 0.15) continue;
        for (const tag of actors) {
          const c = course(tag)!;
          if (!room() || war.attackers.includes(tag) || war.defenders.includes(tag) || allied(next, tag, x) || warBetween(next, tag, x) || busy(tag, "join") || isNeutral(next, tag)) continue;
          if (!c.aims.some((a) => (a.kind === "reclaim" || a.kind === "expand") && a.target === x)) continue;
          // Nor one whose claim a peace has settled (claimSettled).
          if (claimSettled(next, tag, x)) continue;
          if (dice(`open:vulture:${tag}:${war.id}`) < chance(c.hawk / 50) * (1 - nuclearShield(next, x))) {
            open({ kind: "join", by: tag, war: war.id, side: side === "attackers" ? "defenders" : "attackers", target: x, cause: "opportunity", stage: "tension" });
          }
        }
      }
    }
  }

  // Crises are talked down as well as up: the side under threat seeks talks, a planner in trouble at home looks for a
  // way out, a mediator presses both. The talks belong to the crisis (their origin), and an accord ends it (settleByTalks).
  for (const p of live().filter((x) => x.kind === "war" && x.target && x.stage !== "incident" && x.stage !== "action")) {
    const target = p.target!;
    if (p.by === player || target === player || !stands(world, target)) continue;
    if (live().some((x) => x.kind === "talks" && ((x.by === p.by && x.target === target) || (x.by === target && x.target === p.by)))) continue;
    const s = standoff(world, p);
    const opener = s.home.votes && s.home.trouble >= 0.4 ? p.by : target;
    const rate = (hawkOf(next, target) < 50 ? 0.6 : 0.25) + 0.8 * (s.mediator?.strength ?? 0) + (s.home.votes ? 0.8 * s.home.trouble : 0) + 2 * s.trade;
    if (dice(`open:crisis-talks:${p.id}`) < chance(rate)) open({ kind: "talks", by: opener, target: opener === p.by ? target : p.by, cause: "tension", origin: p.id, stage: "preparation" });
  }

  // Peaceful decisions, for every government with land: policies at home, sanctions, trade agreements, talks (engine/policies.ts).
  // The world's answer to aggression: sanctions and armament after each new act, the world body's resolutions and what they call for (engine/aggression.ts).
  lapseSanctions(next, applied);
  answerAggression(next, { turn: ctx.turn, from: ctx.from, to: ctx.to, days: ctx.days, power: ctx.power, holders: ctx.holders, map: ctx.map, dice, open, fresh: ctx.fresh }, applied);
  // The world body takes in the states that came free, and China's seat passes to Beijing on its day.
  growWorldBody(next, { turn: ctx.turn, to: ctx.to, days: ctx.days, years: ctx.years, holders: ctx.holders }, applied);

  // A state that comes to life this turn – a union's heir, a republic that left it – has a new government as much as one an
  // election or a coup brought (the PM's answer of 22 November).
  const woken = Object.keys(next.countries).filter((t) => before.countries[t]?.dormant && !next.countries[t].dormant && !ctx.changed.includes(t));
  // One that wakes into a plan's acute queues starts on the market road, its prices already being freed: Russia's Congress
  // gave Yeltsin a year of reform by decree in November 1991, before the union's end (acuteQueues; the PM's answer of
  // 22 November). The decision is taken: it starts at the preparation.
  for (const t of woken.sort()) {
    const c = next.countries[t];
    if (t === player || !c.economy || !c.domestic || c.exile || !acuteQueues(next, t)) continue;
    if (live().some((p) => p.kind === "policy" && p.by === t)) continue;
    open({ kind: "policy", by: t, policy: "market", cause: "new-government", stage: "preparation" });
  }
  openPeaceful(next, { turn: ctx.turn, to: ctx.to, days: ctx.days, years: ctx.years, power: ctx.power, holders: ctx.holders, map: ctx.map, changed: [...ctx.changed, ...woken], dice, open });
}

/**
 * The world's plans after a turn: time eases the ties, the turn's deeds are
 * remembered, the game master's incidents raise tension, new governments set
 * their course, every course looks at the world again, and new plans open.
 * Ended plans leave after a few turns.
 */
export function advanceIntentions(
  before: GameState,
  next: GameState,
  ctx: { turn: number; from: string; to: string; years: number; regions: Record<string, MapRegion> | null; neighbors?: Record<string, string[]> | null; events: GameEvent[]; incidents?: Incident[] },
  applied: AppliedChange[],
): void {
  if (!next.plans) return;
  const days = turnDaysTo(before, ctx.to);
  easeTies(next, ctx.years);
  // Insurgents and rebels holding land with an army plan as states do (relations.ts armedHolders).
  const holders = plannerHolders(next);
  const power = powers(next, holders);
  // Courses are judged at the end of the period.
  const at = next.date;
  next.date = ctx.to;
  // Programmes that ran out end before new ones are weighed; a party's market course eases its plan by degrees.
  endProgrammes(next, days.to);
  easePlans(next, ctx.years);
  // A state that only now matters – a small one attacked this turn – has a course before the turn's deeds are remembered.
  ensureCourses(next, power);
  learnFromTurn(before, next, applied, ctx.to);
  // An attacker that struck an ally is put out of the blocs it shared with its victim, so the rest are called to the victim's side.
  const suspended = suspendAttackers(next, applied);
  const incidents = ctx.incidents ?? [];
  // The engine's own incidents of the period are told by the game master; its story of them raises no tension twice.
  const told = new Set(incidents.map(incidentParties).filter((x) => x.length === 2).map(([a, b]) => (a < b ? `${a}|${b}` : `${b}|${a}`)));
  const raised = incidentsFromEvents(next, ctx.events, told);
  // A state an incident draws into a war plan or talks keeps a course from now on, as any state in a plan does.
  const seeds = intentionsOf(next.scenarioId, next.variant);
  let occupied: ReturnType<typeof occupiedBy> | undefined;
  for (const tag of [...new Set(incidents.flatMap(incidentParties))].sort()) {
    const c = next.countries[tag];
    if (!c || c.course || tag === next.player || !holders.has(tag)) continue;
    c.course = freshCourse(next, tag, seededFor(next, seeds, tag), ctx.to, (occupied ??= occupiedBy(next)));
  }
  const changed = newGovernments(next, ctx.from);
  // The turn's acts of aggression are judged before the courses look at the world again: condemnation, arms, pledges (engine/aggression.ts).
  const fresh = noteAggression(before, next, applied, { turn: ctx.turn, from: ctx.from, to: ctx.to, power, map: ctx.regions });
  refreshCourses(next, ctx.regions, power, ctx.neighbors, days);
  openPlans(before, next, { turn: ctx.turn, from: ctx.from, to: ctx.to, days, years: ctx.years, power, holders, raised, changed, lost: lostShares(next, ctx.regions), incidents, map: ctx.regions, neighbors: ctx.neighbors, fresh, suspended }, applied);
  // Aid to countries at war: lines that can no longer stand end, computer governments drop theirs or begin new ones (engine/aid.ts).
  reviewAid(next, { turn: ctx.turn, to: ctx.to, years: ctx.years, power, incomes: ctx.regions ? homeIncomes(next, ctx.regions) : undefined }, applied);
  next.date = at;
  // A plan of history's day that ended before it stays until that day is behind the turn: it entered early (opensAhead), and
  // gone from the list it would enter again on its day (openPlans).
  next.plans = next.plans.filter((p) => !p.end || ctx.turn - p.end.turn < KEEP_ENDED || (heldToDay(next, p) && p.due !== undefined && p.due >= ctx.to));
}

/** The civil war a war is, if it is one (engine/civilWar.ts). */
const civilWarOf = (state: Pick<GameState, "civilWars">, war: string) => (state.civilWars ?? []).some((cw) => !cw.end && cw.war === war);

/**
 * The land a war on a defender is about: what its enemies hold or fight in of its land, else – nothing taken yet – its
 * province nearest its enemies' home, where the blow falls (the Falklands, not London).
 */
function warLand(state: GameState, war: War, defender: string, map: Record<string, MapRegion> | null, centres: () => Map<string, [number, number]> | null): string[] {
  const enemy = war.attackers.includes(defender) ? war.defenders : war.attackers;
  const held = Object.entries(state.regions)
    .filter(([, r]) => r.owner === defender && (enemy.includes(r.controller) || (r.contested !== undefined && enemy.includes(r.contested))))
    .map(([id]) => id);
  if (held.length || !map) return held;
  const homes = enemy.map((e) => centres()?.get(e)).filter((x): x is [number, number] => Boolean(x));
  if (!homes.length) return [];
  let best: string | undefined;
  let bestKm = Infinity;
  for (const [id, r] of Object.entries(state.regions)) {
    const at = r.owner === defender ? map[id]?.at : undefined;
    if (!at) continue;
    const km = Math.min(...homes.map((h) => distanceKm(h, at)));
    if (km < bestKm || (km === bestKm && best !== undefined && id < best)) {
      best = id;
      bestKm = km;
    }
  }
  return best ? [best] : [];
}

/**
 * An attack on an ally: the attacker is put out of every military bloc it shared with its victim (a bilateral treaty so
 * broken ends), so the bloc's other members are no longer bound to it and are called to the victim's side. The victim
 * remembers the broken bond (engine/relations.ts learnFromTurn).
 */
interface Suspension {
  war: string;
  by: string;
  bloc: string;
  members: string[];
}

function suspendAttackers(next: GameState, applied: AppliedChange[]): Suspension[] {
  const out: Suspension[] = [];
  for (const c of applied.slice()) {
    if (c.kind !== "war") continue;
    const war = next.wars.find((w) => w.id === c.war);
    if (!war || civilWarOf(next, war.id)) continue;
    for (const a of war.attackers) {
      for (const bloc of next.alliances.filter((x) => isMilitary(x) && x.members.includes(a) && war.defenders.some((d) => x.members.includes(d)))) {
        if (bloc.members.length <= 2) {
          applied.push({ kind: "alliance-ended", alliance: bloc.id, name: bloc.name, members: [...bloc.members] });
          next.alliances = next.alliances.filter((x) => x !== bloc);
          continue;
        }
        bloc.members = bloc.members.filter((m) => m !== a);
        applied.push({ kind: "leave", alliance: bloc.id, name: bloc.name, country: a });
        out.push({ war: war.id, by: a, bloc: bloc.id, members: [...bloc.members] });
      }
    }
  }
  return out;
}

const STAGE_TEXT: Record<PlanKind, Partial<Record<PlanStage, string>>> = {
  war: {
    incident: "an INCIDENT this period: show one (a border clash, an insult, a spy scandal)",
    tension: "ESCALATION: demands and threats in public, no shots",
    preparation: "PREPARATION: mobilisation, troops to the border, allies asked",
    decision: "DECISION at the brink: an ultimatum; the order to strike is weighed",
  },
  join: {
    tension: "weighs entering the war; show it in hard words",
    decision: "DECISION, secret: the government weighs entering the war",
    preparation: "PREPARATION: it mobilises to enter the war",
  },
  bloc: {
    tension: "TALKS: envoys sound out partners",
    decision: "DECISION: the governments negotiate a treaty",
    preparation: "PREPARATION: the treaty is drafted",
  },
  leave: { decision: "DECISION, secret: the government weighs leaving" },
  peace: { decision: "DECISION, secret: the government weighs asking for terms" },
  policy: { decision: "weighed in secret", preparation: "drafted and debated in the open" },
  sanction: { tension: "threatened" },
  deal: { preparation: "negotiated" },
  talks: { preparation: "talks under way" },
};

const CAUSE_TEXT: Record<Plan["cause"], string> = {
  claim: "a claim on land it lost",
  ambition: "an old ambition",
  treaty: "a treaty",
  threat: "a common threat",
  incident: "incidents and provocations",
  weariness: "war-weariness",
  "new-government": "a new government",
  opportunity: "opportunity",
  seeded: "where things stood on the start date",
  economy: "the state of its economy",
  politics: "politics at home",
  trade: "trade",
  tension: "tension between them",
  aggression: "an answer to another's aggression",
  independence: "a client government breaking away",
  passage: "passage for its army",
};

const END_TEXT: Record<PlanEnd, string> = {
  "carried-out": "carried out",
  compromise: "a compromise or cooler heads",
  refused: "refused by those it needed",
  outmatched: "the other side proved too strong",
  unrest: "protests at home",
  government: "the government changed its mind",
  "target-gone": "the other side is gone",
  overtaken: "overtaken by events",
  mediation: "a mediator brokered a way back",
  deterred: "the target's backers deterred it",
  economy: "the economy could not bear it",
};

/** Why a plan ends, in the briefing's words. */
export const planEndText = (why: PlanEnd) => END_TEXT[why];

/**
 * The plans that matter this period, for the turn's game master: what
 * reaches action or ends first, then what touches the player, then the
 * rest by how far along it is; and the sharpest tensions between
 * governments, and those turning inward from the wars of their friends.
 */
export function describeIntentions(state: GameState, name: (tag: string) => string, map?: Pick<MapIndex, "regions" | "neighbors"> | null): string[] {
  if (!state.plans) return [];
  const live = state.plans.filter((p) => !p.end && isStrategic(p));
  const moves = new Map(castPlans(state, undefined, { neighbors: map?.neighbors }).map((m) => [m.plan, m]));
  const who = (tag: string) => `${name(tag)} [${tag}]`;
  const warLabel = (id: string | undefined) => {
    const war = state.wars.find((w) => w.id === id);
    return war ? `${en(war.name)} [${war.id}]` : (id ?? "the war");
  };
  const blocLabel = (id: string | undefined) => {
    const bloc = state.alliances.find((a) => a.id === id);
    return bloc ? `${en(bloc.name)} [${bloc.id}]` : (id ?? "the bloc");
  };
  const rank = (p: Plan) => {
    const m = moves.get(p.id);
    if (m?.end && m.end.how !== "done") return 1;
    if (m?.stage === "action") return 0;
    if (p.by === state.player || p.target === state.player || p.partners?.includes(state.player)) return 2;
    return 3 + (4 - LADDER.war.indexOf(m?.stage ?? p.stage));
  };
  const power = powers(state);
  const lens = lensOf(state, power);
  // Every live crisis gets its line; the other plans share what is left of eight.
  const ranked = live.filter((p) => !(moves.get(p.id)?.end?.how === "done")).sort((a, b) => rank(a) - rank(b) || (power.get(b.by) ?? 0) - (power.get(a.by) ?? 0));
  const crises = ranked.filter((p) => p.kind === "war");
  const shown = [...crises, ...ranked.filter((p) => p.kind !== "war").slice(0, Math.max(0, 8 - crises.length))];
  const lines: string[] = [];
  for (const p of shown) {
    const m = moves.get(p.id);
    const stage = m?.stage ?? p.stage;
    let what: string;
    switch (p.kind) {
      case "war":
        what = `→ ${who(p.target ?? "?")}, war${p.partners?.length ? ` (counting on ${p.partners.map(who).join(", ")})` : ""}`;
        break;
      case "join":
        what = `enters ${warLabel(p.war)} on the side of the ${p.side}`;
        break;
      case "bloc":
        what = p.bloc ? `joins ${blocLabel(p.bloc)}` : `${p.blocKind ?? "alliance"} with ${(p.partners ?? []).map(who).join(", ")}${p.target ? ` against ${who(p.target)}` : ""}`;
        break;
      case "leave":
        what = `leaves ${blocLabel(p.bloc)}`;
        break;
      case "peace":
        what = `seeks peace with ${who(p.target ?? "?")} in ${warLabel(p.war)}`;
        break;
      default:
        what = peacefulWhat(p, who);
    }
    let now: string;
    const reason = m?.end ? `${END_TEXT[m.end.why]}${m.end.because ? `: ${becauseEn(m.end.because, name)}` : ""}` : "";
    if (m?.end) now = m.end.how === "failed" ? `FAILS this period (${reason}) – tell why` : `FADES this period (${reason}) – tell how tension eased`;
    else if (stage === "action") {
      const on = m?.acts ? ` on ${m.acts}` : "";
      const allies = (p.partners ?? []).filter((x) => !m?.refused?.includes(x));
      switch (p.kind) {
        case "war":
          now = `ACTION${on}: the war begins – put it in warsStarted with attackers ${[p.by, ...allies].join(", ")} and defenders ${p.target}`;
          break;
        case "join":
          now = `ACTION${on}: it enters the war – put it in warsJoined (war ${p.war}, side ${p.side})`;
          break;
        case "bloc":
          now = p.bloc ? `ACTION${on}: it joins – put it in alliancesJoined` : `ACTION${on}: the treaty is signed – put it in alliancesFormed (kind ${p.blocKind ?? "alliance"}, members ${[p.by, ...allies].join(", ")})`;
          break;
        case "leave":
          now = `ACTION${on}: it leaves – put it in alliancesLeft`;
          break;
        case "deal":
          // A trade agreement's term inside its era's bounds (engine/treatyTerms.ts); the engine signs it if the story does not.
          now = p.target
            ? `ACTION${on}: the trade agreement is signed – put it in alliancesFormed (kind trade, members ${p.by}, ${p.target}) with "until" from ${addYears(state.date, TRADE_YEARS_MIN)} to ${addYears(state.date, tradeYearsMax(yearOf(state.date)))}, the longer the more they trust each other`
            : `ACTION${on}`;
          break;
        case "peace":
          now =
            m?.accepted === undefined
              ? `ACTION${on}: it asks the player's government for terms; the player's orders decide`
              : allySigning(state, p)
                ? `ACTION${on}: the two agree to make peace, and the player's ally leaves the war – the engine does it. No ally signs for the player: its country fights on, and the same peace is offered to it`
                : `ACTION${on}: both sides agree to make peace – end the war in warsEnded (or a truce), with what the terms annex`;
          break;
        default:
          now = `ACTION${on}`;
      }
    } else now = STAGE_TEXT[p.kind][stage] ?? stage.toUpperCase();
    const refused = m?.refused?.length ? `; ${m.refused.map(who).join(", ")} refuse${m.refused.length === 1 ? "s" : ""} to take part` : "";
    // A crisis says what it grew from, and what spurs it on or holds it back (engine/standoffs.ts).
    const origin = p.kind === "war" ? originOf(state, p) : undefined;
    let note = "";
    if (p.kind === "war" && p.target && !m?.end && stage !== "action") {
      const s = standoffOf(lens, p);
      const spurs = spursOf(s).map((b) => becauseEn(b, name));
      const brakes = brakesOf(s, guarantee(lens, s, p.by)).map((b) => becauseEn(b, name));
      note = `${spurs.length ? `; for: ${spurs.join(", ")}` : ""}${brakes.length ? `; against: ${brakes.join(", ")}` : ""}`;
    }
    lines.push(`- ${who(p.by)} ${what} (${origin ? becauseEn(origin, name) : CAUSE_TEXT[p.cause]}): ${now}${refused}${note}`);
  }
  // The sharpest tensions besides the crises already told, each pair once, from the side that feels it most.
  const crisisPairs = new Set(crises.flatMap((p) => [`${p.by}|${p.target}`, `${p.target}|${p.by}`]));
  const byPair = new Map<string, { a: string; b: string; tension: number; trust: number }>();
  for (const c of Object.values(state.countries)) {
    for (const [other, t] of Object.entries(c.course?.ties ?? {})) {
      if (t.tension < 40 || warBetween(state, c.tag, other) || crisisPairs.has(`${c.tag}|${other}`)) continue;
      const key = c.tag < other ? `${c.tag}|${other}` : `${other}|${c.tag}`;
      const had = byPair.get(key);
      if (!had || t.tension > had.tension || (t.tension === had.tension && c.tag < had.a)) byPair.set(key, { a: c.tag, b: other, tension: t.tension, trust: t.trust });
    }
  }
  const tensions = [...byPair.values()].sort((x, y) => y.tension - x.tension || x.a.localeCompare(y.a)).slice(0, 5);
  const belligerents = new Set(state.wars.flatMap((w) => [...w.attackers, ...w.defenders]));
  const inward = Object.values(state.countries)
    .filter((c) => c.course && c.course.reach < 30 && !belligerents.has(c.tag) && [...belligerents].some((b) => allied(state, c.tag, b) || (c.course!.ties[b]?.trust ?? 0) >= 30))
    .sort((a, b) => (power.get(b.tag) ?? 0) - (power.get(a.tag) ?? 0))
    .slice(0, 4);
  const rel = relevanceOf(state, power, map?.neighbors);
  const peaceful = describePeaceful(state, moves, power, who, rel);
  const incidents = describeIncidents(castIncidents(state, map?.regions, map?.neighbors), name, rel);
  const answer = describeAggression(state, name);
  const aid = describeAid(state, name, formatMoney);
  const mediation = describeMediation(state, name);
  if (!lines.length && !tensions.length && !inward.length && !peaceful.length && !incidents.length && !answer.length && !aid.length && !mediation.length) return [];
  const out = ["", "INTENTIONS ABROAD (the engine's plans and the stage each reaches this period, already decided – tell them in the story; wars, war entries and military alliances or pacts among other governments come only from here, any other is dropped; a war plan is a crisis, with what spurs it on and holds it back):"];
  out.push(...(lines.length ? lines : ["- no plan is under way"]));
  out.push(...incidents, ...peaceful, ...answer, ...aid, ...mediation);
  if (tensions.length) out.push(`SHARPEST TENSIONS (tension, trust): ${tensions.map((x) => `${x.a} → ${x.b} ${x.tension}, ${x.trust}`).join("; ")}`);
  if (inward.length) out.push(`TURNED INWARD (crisis or weariness: they help their friends at war less): ${inward.map((c) => `${who(c.tag)} reach ${c.course!.reach}`).join("; ")}`);
  return out;
}

/**
 * Who the game master's lines matter to: the player, its neighbours (who
 * own land next to its own; without the map, those whose course sees it
 * close) and the great powers.
 */
function relevanceOf(state: GameState, power: Map<string, number>, neighbors?: Record<string, string[]> | null): Relevance {
  const near = neighbors ? landNeighbours(state, neighbors, state.player) : new Set(Object.values(state.countries).filter((c) => (c.course?.ties[state.player]?.near ?? 0) >= 70).map((c) => c.tag));
  return { player: state.player, near, great: greatPowers(power) };
}

/**
 * The period's peaceful moves that matter, in one line: what is adopted,
 * imposed, signed or agreed, what comes into the open, what fails – those
 * touching the player first, then its neighbours' and the great powers',
 * then by the strength of who moves; at most eight.
 */
function describePeaceful(state: GameState, moves: Map<string, PlanMove>, power: Map<string, number>, who: (tag: string) => string, rel: Relevance): string[] {
  const items: { p: Plan; m: PlanMove; rank: number }[] = [];
  for (const p of state.plans ?? []) {
    const m = moves.get(p.id);
    if (p.end || !m || isStrategic(p)) continue;
    const acts = m.stage === "action" && !m.end;
    const fails = m.end && m.end.how !== "done" && told(state, p);
    const opens = !m.end && m.passed.some((s) => shownStage(p) === s.stage && s.stage !== "action") && Boolean(state.countries[p.by]?.course);
    if (!acts && !fails && !opens) continue;
    const mine = p.target === state.player || p.by === state.player;
    const close = [p.by, p.target].some((t) => t !== undefined && rel.near.has(t));
    const great = [p.by, p.target].some((t) => t !== undefined && rel.great.has(t));
    items.push({ p, m, rank: (mine ? 0 : close ? 1.5 : great ? 2 : 3) + (acts ? 0 : fails ? 1 : 2) - (power.get(p.by) ?? 0) });
  }
  if (!items.length) return [];
  const shown = items.sort((a, b) => a.rank - b.rank || a.p.id.localeCompare(b.p.id)).slice(0, 8);
  const text = shown.map(({ p, m }) => {
    const kind = p.kind as keyof typeof PEACEFUL_ACTION;
    const action = p.kind === "sanction" && p.lift ? "LIFTED" : PEACEFUL_ACTION[kind];
    const what = p.kind === "sanction" ? `sanctions on ${who(p.target ?? "?")}` : peacefulWhat(p, who);
    const now = m.stage === "action" && !m.end ? `${action}${m.acts ? ` ${m.acts}` : ""}` : m.end ? `fails (${END_TEXT[m.end.why]})` : (STAGE_TEXT[p.kind][m.stage] ?? m.stage);
    return `${who(p.by)}: ${what} ${now}${p.origin?.startsWith("i") ? " (after the incident)" : ""}`;
  });
  return [`PEACEFUL MOVES (also the engine's and decided; it applies their effects to budgets, growth, regimes, sanctions and trade agreements – tell the notable ones in a phrase and put none of them in your answer): ${text.join("; ")}`];
}

/** What other governments do in the open, for the ministers who watch abroad: plans past the secret decision, those touching the player first, then strategic ones, then the strongest governments' peaceful ones. */
export function describeVisiblePlans(state: GameState, name: (tag: string) => string): string[] {
  const visible = (state.plans ?? []).filter((p) => !p.end && shownStage(p) && told(state, p));
  if (!visible.length) return [];
  const mine = (p: Plan) => p.target === state.player || p.partners?.includes(state.player);
  const power = powers(state);
  const who = (tag: string) => `${name(tag)} [${tag}]`;
  const lines = visible
    .sort((a, b) => Number(mine(b)) - Number(mine(a)) || Number(isStrategic(b)) - Number(isStrategic(a)) || (power.get(b.by) ?? 0) - (power.get(a.by) ?? 0) || a.id.localeCompare(b.id))
    .slice(0, 8)
    .map((p) => (isPeaceful(p.kind) ? `- ${who(p.by)}: ${peacefulWhat(p, who)}, ${STAGE_TEXT[p.kind][shownStage(p)!] ?? shownStage(p)} since ${p.moved}` : `- ${who(p.by)}: ${p.kind}${p.target ? ` → ${who(p.target)}` : ""}, ${shownStage(p)} since ${p.moved}`));
  return ["", "OTHER GOVERNMENTS' VISIBLE MOVES (what anyone can see; secret decisions are not here):", ...lines];
}

/** A government's own course, for the model that speaks for it in diplomacy: what it wants and plans, and what it thinks of the player. Secret. */
export function describeCourse(state: GameState, tag: string, name: (tag: string) => string): string[] {
  const c = state.countries[tag]?.course;
  if (!c) return [];
  const lines = ["", "YOUR GOVERNMENT'S COURSE (secret; what you say in public may differ):"];
  lines.push(`- appetite for force ${c.hawk}/100; how far you look abroad ${c.reach}/100; this course since ${c.set.date} (${c.set.how === "start" ? "in office on the start date" : `a new government: ${c.set.how}`})`);
  if (c.aims.length) lines.push(`- aims: ${c.aims.map((a) => `${a.kind}${a.target ? ` ${name(a.target)}` : ""}${a.against?.length ? ` against ${a.against.map(name).join(", ")} only` : ""} (${a.weight})`).join("; ")}`);
  const t = c.ties[state.player];
  if (t) lines.push(`- toward the player's government: trust ${t.trust} (-100 to 100), tension ${t.tension}, threat you see ${t.threat}`);
  const deeds = c.memory.filter((m) => m.by === state.player);
  if (deeds.length) lines.push(`- you remember of the player's government: ${deeds.map((d) => `${d.what} (${d.date})`).join("; ")}`);
  const own = (state.plans ?? []).filter((p) => !p.end && p.by === tag);
  if (own.length) lines.push(`- your plans: ${own.map((p) => (isPeaceful(p.kind) ? `${peacefulWhat(p, name)}, ${p.stage}` : `${p.kind}${p.target ? ` against ${name(p.target)}` : ""}${p.partners?.length ? ` with ${p.partners.map(name).join(", ")}` : ""}, ${p.stage}`)).join("; ")}`);
  return lines;
}
