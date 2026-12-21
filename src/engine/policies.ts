import { addYears, yearsBetween } from "./abroad";
import { fixed, roll } from "./dice";
import { interestOf } from "./crises";
import { adminRise, ARMS_DEFICIT, balance, blackMarketPremium, jumpUnrest, mobiliseNorm, money } from "./economy";
import { countryName } from "./names";
import { countsFor } from "./occupation";
import { freeMarket, plannedness } from "./plan";
import { peopleIn } from "./population";
import { PROGRAMMES } from "./programmes";
import { relationsOf } from "./envoys";
import { homeFront } from "./politics";
import { addTension, allied, enemiesOf, fallenOut, isMilitary, leastTrust, occupiedBy, pactBan, pacted, powers, sanctionCause, tieOf, warBetween } from "./relations";
import { renewTrade, tradeUntil } from "./treatyTerms";
import { regimeNow } from "./role";
import { homeBecause, homeEnd, lensOf, mediatorOf, originOf, pickFade } from "./standoffs";
import { same } from "./text";
import { countryCentres, distanceKm } from "./trade";
import { stateWeakness } from "./weakness";
import type { Alliance, AppliedChange, Because, GameState, Localized, MapRegion, Plan, PlanEnd, PlanKind, PlanStage, PolicyKind, Programme, RegimeKind, ScenarioId } from "./types";
import { clamp } from "./num";

/**
 * Peaceful decisions of every government but the player's, small states
 * included: policies at home (building, industry, science, reform, austerity,
 * stimulus, arming or cutting the army, opening or tightening the regime),
 * sanctions imposed and lifted, trade agreements, and talks that ease a
 * quarrel. They are plans like a war's (engine/intentions.ts): they climb
 * stages by the game's weekly dice, the game master tells the stages, and
 * at action the engine applies what they do – budgets, growth, support and
 * stability through a programme (engine/programmes.ts), sanctions and trade
 * through engine/trade.ts, regimes, and the ties between governments.
 *
 * Governments with a course choose by their ties as well as their numbers;
 * the light tier – the states without one – by their own numbers, their
 * neighbours (by the distance between where their people live) and their
 * bloc's leader. Everything is seeded: the same state casts the same dice.
 */


export const PEACEFUL_KINDS: readonly PlanKind[] = ["policy", "sanction", "deal", "talks"];
export const isPeaceful = (kind: PlanKind) => PEACEFUL_KINDS.includes(kind);

/** The stages each peaceful plan climbs: a policy is weighed in secret, then drafted in the open, then adopted. */
export const PEACEFUL_LADDER: Record<"policy" | "sanction" | "deal" | "talks", PlanStage[]> = {
  policy: ["decision", "preparation", "action"],
  sanction: ["tension", "action"],
  deal: ["preparation", "action"],
  talks: ["preparation", "action"],
};

/** Programmes at work at once, trade agreements aside: a government that has started three starts no fourth. */
const MAX_PROGRAMMES = 3;
/** Most governments' plans that sanction one target. */
const MAX_SANCTIONERS = 10;
/** Blocs this big are world bodies, whose "leader" leads nobody. */
const WORLD_BODY = 60;

/** Policies a government starts a year, before its size and how much it needs one. */
const POLICY_RATE = 0.22;
/** A plan's overhang, share of GDP, at which the crisis of the queues is critical (crises.ts, the queues' marks 5 and 15). */
const QUEUES_ACUTE = 0.15;

/**
 * A window of extraordinary politics: prices still held and the overhang past the queues' critical mark. While it lasts
 * a government acts on the crisis without the usual cap, a new one at a union's end starts on the market road, and an
 * unpopular one is not stopped by its unpopularity from freeing prices – the status quo is past bearing and the reform's
 * opponents are weak (L. Balcerowicz's "extraordinary politics"; A. Drazen and V. Grilli, 1993; the PM's answer of
 * 22 November). It closes by itself once the queues are no longer acute.
 */
export function acuteQueues(state: GameState, tag: string): boolean {
  return plannedness(state, tag) > 0 && (state.countries[tag]?.economy?.overhang ?? 0) >= QUEUES_ACUTE;
}

/**
 * A planned economy (plannedness at least PLANNED_ECONOMY), whatever its regime's name, takes the market road only under a
 * new leader – China's Deng from 1978, Vietnam's Đổi Mới of 1986 freeing prices in 1989 – or when an administrative rise of
 * prices did not end the queues: still acute a year after it. Until then its answer to acute queues is the rise
 * (adminRise). The player's orders and the game master's free prices whenever they like. The PM's answers of 22 November
 * (18 of 24 freedoms in the probes were party regimes under the same leader) and of 23 November (the rule follows the
 * plan, not the regime: East Germany, Hungary, Czechoslovakia, Albania and Libya freed under the same leader).
 */
const PLANNED_ECONOMY = 0.5;
const NEW_LEADER_YEARS = 2;
const RISE_FAILED_YEARS = 1;
/** An administrative rise is withdrawn under strong unrest – Poland's of June 1976 the next day: support below this after it, at even odds. */
const RISE_WITHDRAWN_SUPPORT = 30;
const RISE_WITHDRAWN_ODDS = 0.5;

/** Whether a government's leader took office within NEW_LEADER_YEARS (CountryState.leaderSince, else its last change of government). */
function leaderNew(state: GameState, tag: string): boolean {
  const c = state.countries[tag];
  const since = c?.leaderSince ?? c?.domestic?.changed?.date;
  return since !== undefined && yearsBetween(since, state.date) < NEW_LEADER_YEARS;
}

/** Whether a government's administrative rise of prices failed: its queues still acute RISE_FAILED_YEARS after it. */
function riseFailed(state: GameState, tag: string): boolean {
  return acuteQueues(state, tag) && (state.countries[tag]?.programmes ?? []).some((p) => p.kind === "prices" && yearsBetween(p.since, state.date) >= RISE_FAILED_YEARS);
}

/** Whether a government other than the player's may set out on a market course: any without a planned economy; a planned one under a new leader or after a failed rise. */
export function marketRoadOpen(state: GameState, tag: string): boolean {
  if (plannedness(state, tag) < PLANNED_ECONOMY) return true;
  return leaderNew(state, tag) || riseFailed(state, tag);
}
/** Trade agreements a government seeks a year, by era. */
const DEAL_RATE: Record<ScenarioId, number> = { "1914": 0.03, "1933": 0.02, "1939": 0.02, "1950": 0.04, "1957": 0.045, "1964": 0.05, "1973": 0.055, "1979": 0.06, "1991": 0.07, "1999": 0.08, "2014": 0.07, "2022": 0.06 };
/** How much each era leaned to a policy, against the rest. */
const INDUSTRY_ERA: Record<ScenarioId, number> = { "1914": 0.7, "1933": 0.9, "1939": 1, "1950": 1, "1957": 0.95, "1964": 0.9, "1973": 0.8, "1979": 0.7, "1991": 0.5, "1999": 0.45, "2014": 0.5, "2022": 0.55 };
const TECH_ERA: Record<ScenarioId, number> = { "1914": 0.3, "1933": 0.45, "1939": 0.5, "1950": 0.8, "1957": 0.9, "1964": 1, "1973": 1, "1979": 1, "1991": 0.9, "1999": 1, "2014": 1, "2022": 1 };
const MARKET_ERA: Record<ScenarioId, number> = { "1914": 0.4, "1933": 0.25, "1939": 0.3, "1950": 0.5, "1957": 0.55, "1964": 0.6, "1973": 0.7, "1979": 0.9, "1991": 1.4, "1999": 1.1, "2014": 0.9, "2022": 0.8 };
const ARM_ERA: Record<ScenarioId, number> = { "1914": 1.3, "1933": 1.3, "1939": 1.5, "1950": 1.1, "1957": 1.05, "1964": 1, "1973": 0.9, "1979": 0.9, "1991": 0.6, "1999": 0.6, "2014": 0.8, "2022": 1 };
/** Waves of political opening: strong after the Cold War, faint before. */
const WAVE: Record<ScenarioId, number> = { "1914": 0.05, "1933": 0.02, "1939": 0.02, "1950": 0.05, "1957": 0.05, "1964": 0.06, "1973": 0.08, "1979": 0.1, "1991": 0.45, "1999": 0.25, "2014": 0.12, "2022": 0.08 };
/** An army budget this share of GDP or more is heavy for the era. */
const HEAVY_ARMY: Record<ScenarioId, number> = { "1914": 0.05, "1933": 0.07, "1939": 0.08, "1950": 0.07, "1957": 0.065, "1964": 0.06, "1973": 0.055, "1979": 0.05, "1991": 0.04, "1999": 0.035, "2014": 0.03, "2022": 0.03 };
/** Appetite for force by kind of government, for a state without a course (as engine/relations.ts starts one). */
const HAWK_BASE: Record<RegimeKind, number> = { democracy: 35, limited: 45, party: 50, autocracy: 55, military: 65 };

/** One step towards democracy, or towards autocracy; a ruling party or a junta that tightens stays what it is. */
const OPEN: Record<RegimeKind, RegimeKind> = { democracy: "democracy", limited: "democracy", autocracy: "limited", party: "limited", military: "limited" };
const CLOSE: Record<RegimeKind, RegimeKind> = { democracy: "limited", limited: "autocracy", autocracy: "autocracy", party: "party", military: "military" };

const hawkOf = (state: GameState, tag: string) => state.countries[tag]?.course?.hawk ?? HAWK_BASE[state.countries[tag]?.domestic?.regime ?? "autocracy"];
const gdpOf = (state: GameState, tag: string) => state.countries[tag]?.economy?.gdp ?? 0;
const sanctions = (state: GameState) => state.sanctions ?? [];
const sanctioning = (state: GameState, by: string, against: string) => sanctions(state).some((s) => s.by === by && s.against === against);
const sanctionedEither = (state: GameState, a: string, b: string) => sanctions(state).some((s) => (s.by === a && s.against === b) || (s.by === b && s.against === a));
/** Whether two countries already trade under one agreement (a trade bloc that is not a world body). */
const tradeBloc = (state: GameState, a: string, b: string) => state.alliances.some((x) => x.kind === "trade" && x.members.length < WORLD_BODY && x.members.includes(a) && x.members.includes(b));
const running = (state: GameState, tag: string, kind: PolicyKind) => (state.countries[tag]?.programmes ?? []).some((p) => p.kind === kind && p.until > state.date);

/** Policies that undo each other. */
const UNDOES: Partial<Record<PolicyKind, PolicyKind>> = { armament: "disarmament", disarmament: "armament", austerity: "stimulus", stimulus: "austerity", liberalise: "crackdown", crackdown: "liberalise" };
/**
 * A government does not undo within a year a policy it adopted itself: the
 * same cabinet arming in May and disarming in February, with nothing between,
 * reads as no policy at all. A new government may.
 */
function undoing(state: GameState, tag: string, kind: PolicyKind): boolean {
  const undo = UNDOES[kind];
  const c = state.countries[tag];
  if (!undo || !c) return false;
  const since = c.domestic?.changed?.date ?? "";
  return (c.programmes ?? []).some((p) => p.kind === undo && p.until > state.date && p.since >= since && yearsBetween(p.since, state.date) < 1);
}

/** Whether a government could start a policy now: none under way, room for another programme, not running it already nor undoing its own. */
export function canStartPolicy(state: GameState, tag: string, policy: PolicyKind): boolean {
  const c = state.countries[tag];
  if (!c?.economy || !c.domestic || c.exile || c.dormant || tag === state.player) return false;
  if ((state.plans ?? []).some((p) => !p.end && p.by === tag && p.kind === "policy")) return false;
  if ((c.programmes ?? []).filter((p) => p.kind !== "trade" && p.until > state.date).length >= MAX_PROGRAMMES) return false;
  return !running(state, tag, policy) && !undoing(state, tag, policy);
}

/** A country's name in each language. */
function names(state: GameState, tag: string): Localized {
  const n = state.countries[tag]?.name;
  if (n && typeof n !== "string") return n;
  return countryName(tag) ?? same(n ?? tag);
}

/** The name of a trade agreement between two countries. */
export function dealName(state: GameState, a: string, b: string): Localized {
  const x = names(state, a);
  const y = names(state, b);
  return { en: `${x.en}–${y.en} Trade Agreement`, ru: `${x.ru} – ${y.ru}: торговое соглашение`, uk: `${x.uk} – ${y.uk}: торговельна угода` };
}

/** The name of a pact two governments sign after talks. */
function pactName(state: GameState, a: string, b: string): Localized {
  const x = names(state, a);
  const y = names(state, b);
  return { en: `${x.en}–${y.en} Pact`, ru: `${x.ru} – ${y.ru}: пакт`, uk: `${x.uk} – ${y.uk}: пакт` };
}

/** The pace of a peaceful plan at its stage, a year: the time it must spend there, how fast it climbs, how fast it fades, why, and the reason the news gives. */
export function peacefulRates(state: GameState, p: Plan): { min: number; advance: number; fade: number; why: PlanEnd; because?: Because } {
  const stay = { min: 0, advance: 0, fade: 0, why: "compromise" as PlanEnd };
  const d = state.countries[p.by]?.domestic;
  switch (p.kind) {
    case "policy": {
      if (p.stage === "decision") return { min: 0, advance: 3, fade: 0.6, why: "government" };
      if (p.stage !== "preparation") return stay;
      const votes = d && (d.regime === "democracy" || d.regime === "limited");
      // An unpopular government where votes count cannot push a painful reform through – save prices freed while the queues are
      // acute (acuteQueues: Gaidar freed them on 2 January 1992 and they stayed free as support fell); hardliners block an
      // opening; courts and the street resist a democracy's crackdown.
      const unpopular = votes && d.support < 35 && !(p.policy === "market" && acuteQueues(state, p.by));
      if (unpopular && (p.policy === "market" || p.policy === "austerity" || p.policy === "crackdown")) return { min: 1 / 12, advance: 2.4, fade: 1.8, why: "unrest" };
      if (p.policy === "liberalise" && hawkOf(state, p.by) >= 65) return { min: 1 / 12, advance: 2, fade: 1.5, why: "government" };
      if (p.policy === "crackdown" && d?.regime === "democracy" && d.stability >= 50) return { min: 1 / 12, advance: 2, fade: 1.5, why: "unrest" };
      return { min: 1 / 12, advance: 2.4, fade: 0.35, why: "government" };
    }
    case "sanction": {
      if (p.stage !== "tension" || !p.target) return stay;
      const t = tieOf(state, p.by, p.target);
      const trade = (t.trade ?? 0) / 100;
      const home = homeFront(state, p.by);
      // A government in trouble at home lifts sanctions that cost it sooner, and keeps those it means to lift.
      if (p.lift) return { min: 1 / 24, advance: 3 * (1 + home.trouble), fade: Math.max(0.2, 0.6 + t.tension / 50 - home.trouble), why: "government" };
      // A government that sells much to the target thinks twice; one in trouble at home thinks three times about sanctions that cost it trade.
      // Sanctions that answer an act of aggression (engine/aggression.ts) come sooner and are seldom bargained away.
      const answer = p.cause === "aggression" || Boolean(p.origin?.startsWith("g"));
      const f = pickFade([
        ["compromise", 0.6 * (1 + 4 * trade) * (answer ? 0.3 : 1), trade >= 0.12 ? { kind: "trade" } : undefined],
        [homeEnd(home), home.trouble * (0.5 + 4 * trade), homeBecause(home)],
      ]);
      return { min: 1 / 24, advance: 3 * (1 + t.tension / 100) * (answer ? 1.5 : 1), fade: f.fade, why: f.why, ...(f.because ? { because: f.because } : {}) };
    }
    case "deal": {
      if (p.stage !== "preparation" || !p.target) return stay;
      const trust = tieOf(state, p.target, p.by).trust;
      return { min: 1 / 12, advance: 2, fade: 0.5 + (trust < 0 ? 0.8 : 0), why: "refused" };
    }
    case "talks": {
      if (p.stage !== "preparation" || !p.target) return stay;
      const tension = Math.max(tieOf(state, p.by, p.target).tension, tieOf(state, p.target, p.by).tension);
      return { min: 1 / 24, advance: 3, fade: 0.6 + tension / 100, why: "refused" };
    }
    default:
      return stay;
  }
}

/** Whether the other side agrees when a deal or talks reach action: by its trust, the tension and its appetite. */
export function acceptChance(state: GameState, p: Plan): number | undefined {
  if (!p.target || p.target === state.player) return undefined;
  const t = tieOf(state, p.target, p.by);
  if (p.kind === "deal") return clamp(0.6 + t.trust / 150 - t.tension / 150, 0.1, 0.92);
  if (p.kind !== "talks") return undefined;
  // Talks that defuse a crisis: a mediator both sides trust brings the other side to the table, and trouble at home makes it readier.
  const crisis = p.origin && !/^i\d/.test(p.origin);
  const mediator = crisis ? mediatorOf(lensOf(state, powers(state)), p.by, p.target) : null;
  const home = homeFront(state, p.target);
  return clamp(0.45 + (1 - hawkOf(state, p.target) / 100) * 0.4 + t.trust / 200 - t.tension / 300 + 0.25 * (mediator?.strength ?? 0) + (home.votes ? 0.15 * home.trouble : 0), 0.1, 0.9);
}

/** A peaceful plan overtaken or made pointless before it moves. */
export function settlePeaceful(state: GameState, p: Plan, stands: (tag: string | undefined) => boolean): PlanEnd | null {
  if (p.kind !== "policy" && (!p.target || !stands(p.target))) return "target-gone";
  switch (p.kind) {
    case "policy": {
      const d = state.countries[p.by]?.domestic;
      if (!p.policy || !d || !state.countries[p.by]?.economy) return "overtaken";
      if (p.policy === "liberalise" && d.regime === "democracy") return "overtaken";
      // The bloc's one-party leader holds it at a limited regime (blocCeiling).
      if (p.policy === "liberalise" && d.regime === "limited" && blocCeiling(state, p.by)) return "deterred";
      return running(state, p.by, p.policy) || undoing(state, p.by, p.policy) ? "overtaken" : null;
    }
    case "sanction":
      if (warBetween(state, p.by, p.target!)) return "overtaken";
      // Sanctions planned where partial ones stand raise them to an embargo; done once there is one.
      if (!p.lift) return sanctions(state).some((s) => s.by === p.by && s.against === p.target && s.scope === "full") ? "overtaken" : null;
      return !sanctioning(state, p.by, p.target!) ? "overtaken" : null;
    case "deal":
      // No treaty while relations are broken; talks go on, they are how relations come back (engine/envoys.ts).
      if (warBetween(state, p.by, p.target!) || sanctionedEither(state, p.by, p.target!) || relationsOf(state, p.by, p.target!) === "broken") return "refused";
      return tradeBloc(state, p.by, p.target!) ? "overtaken" : null;
    case "talks": {
      if (warBetween(state, p.by, p.target!)) return "overtaken";
      return Math.max(tieOf(state, p.by, p.target!).tension, tieOf(state, p.target!, p.by).tension) < 12 ? "overtaken" : null;
    }
    default:
      return null;
  }
}

/** Moves the trust one government has in another, if it keeps a tie to it. */
function nudge(state: GameState, who: string, toward: string, delta: number): void {
  const t = state.countries[who]?.course?.ties[toward];
  if (t) t.trust = Math.round(clamp(t.trust + delta, -100, 100));
}

/** A new programme on a country, keeping the list short: the oldest that has run out goes first. */
function addProgramme(state: GameState, tag: string, p: Programme): void {
  const c = state.countries[tag];
  if (!c) return;
  c.programmes = [...(c.programmes ?? []).filter((x) => x.until > p.since), p].slice(-6);
}

/** Of its soldiers, how many more an armament policy calls up at most. */
const ARMAMENT_CALL_UP = 0.08;

/**
 * The soldiers an armament policy calls up: 8% more at most, within those left to call up (the era's share of
 * the people the country holds, engine/economy.ts mobiliseNorm), and none where most of its own land is lost – a
 * government whose country is overrun raises no army by decree.
 */
export function armamentCallUp(state: Pick<GameState, "regions" | "scenarioId">, tag: string, troops: number): number {
  let own = 0;
  let held = 0;
  let people = 0;
  for (const r of Object.values(state.regions)) {
    if (r.owner === tag) {
      own += 1;
      if (r.controller === tag) held += 1;
    }
    if (countsFor(r) === tag) people += peopleIn(r, undefined);
  }
  if (!own || held / own < 0.5) return 0;
  const room = people > 0 ? Math.max(0, people * mobiliseNorm(state.scenarioId) - troops) : Infinity;
  return Math.min(troops * ARMAMENT_CALL_UP, room);
}

/** A policy adopted: its budget lines, its once-for-all changes, the regime, the ties, and the programme it starts. */
function adopt(next: GameState, p: Plan, when: string, applied: AppliedChange[]): PlanEnd {
  const c = next.countries[p.by];
  const e = c?.economy;
  const d = c?.domestic;
  if (!c || !e || !d || !p.policy) return "target-gone";
  const effect = PROGRAMMES[p.policy];
  const lines: Programme["lines"] = {};
  for (const [line, share] of Object.entries(effect.lines ?? {}) as ["army" | "industry" | "social" | "other", number][]) {
    e.budget[line] = money(e.budget[line] + share * e.gdp);
    lines[line] = share;
  }
  switch (p.policy) {
    case "austerity":
      e.budget.revenue = money(e.budget.revenue + 0.01 * e.gdp);
      e.budget.other = money(Math.max(e.budget.other * 0.5, e.budget.other - 0.01 * e.gdp));
      break;
    case "armament": {
      // A government already deep in deficit arms only as far as it can pay: a third more at most, within five points of GDP of deficit.
      const room = Math.max(0, ARMS_DEFICIT * e.gdp + balance(e));
      e.budget.army = money(e.budget.army + Math.min(0.35 * e.budget.army, room));
      // The soldiers of a government the engine plays grow toward what its rivals ask for, turn by turn
      // (engine/mobilisation.ts peaceBuildUp); a decree's one-off call-up on top would count them twice.
      if (p.by === next.player) e.troops = Math.round(e.troops + armamentCallUp(next, p.by, e.troops));
      // Those who fear it fear it more.
      for (const o of Object.values(next.countries)) if (o.course?.ties[p.by] && o.course.ties[p.by].threat >= 35) addTension(next, o.tag, p.by, 8);
      break;
    }
    case "disarmament": {
      e.budget.army = money(e.budget.army * 0.75);
      e.troops = Math.round(e.troops * 0.9);
      for (const o of Object.values(next.countries)) if (o.course?.ties[p.by] && o.course.ties[p.by].threat >= 35) nudge(next, o.tag, p.by, 5);
      break;
    }
    case "liberalise":
    case "crackdown": {
      const opening = p.policy === "liberalise";
      // No further than a limited regime under a one-party bloc leader that holds (blocCeiling).
      const regime = opening && d.regime === "limited" && blocCeiling(next, p.by) ? d.regime : (opening ? OPEN : CLOSE)[d.regime];
      const votes = regime === "democracy" || regime === "limited";
      const term = d.term ?? (regime === "democracy" ? 4 : 5);
      c.domestic = {
        ...d,
        regime,
        ...(votes && !d.nextElection ? { term, nextElection: addYears(when, Math.max(1, term * (0.5 + 0.5 * fixed(`${next.scenarioId}:${p.by}:${p.id}`)))) } : {}),
      };
      // A government that closed the vote holds none.
      if (!votes) {
        delete c.domestic.nextElection;
        delete c.domestic.term;
      }
      if (c.course) c.course.hawk = Math.round(clamp(c.course.hawk + (opening ? -6 : 6), 5, 95));
      for (const o of Object.values(next.countries)) if (o.domestic?.regime === "democracy" && o.tag !== p.by) nudge(next, o.tag, p.by, opening ? 6 : -8);
      break;
    }
    case "market":
      freeMarket(next, p.by);
      break;
    case "prices": {
      // The rise the overhang allows (economy.ts adminRise), read by the turn's books; withdrawn under strong unrest, the
      // overhang back as it was and the strikes it brought kept (RISE_WITHDRAWN_SUPPORT).
      const rise = adminRise(e.overhang);
      const push = jumpUnrest(rise);
      if (rise <= 0) break;
      if (d.support - push < RISE_WITHDRAWN_SUPPORT && fixed(`prices-withdrawn:${next.seed ?? next.id ?? ""}:${p.by}:${p.id}`) < RISE_WITHDRAWN_ODDS) {
        c.domestic = { ...d, support: Math.max(0, Math.round(d.support - push)), stability: Math.max(0, Math.round(d.stability - push / 2)) };
        break;
      }
      e.raise = rise;
      break;
    }
    default:
      break;
  }
  addProgramme(next, p.by, { id: p.id, kind: p.policy, since: when, until: addYears(when, effect.years), ...(Object.keys(lines).length ? { lines } : {}) });
  applied.push({ kind: "policy", country: p.by, policy: p.policy, plan: p.id });
  return "carried-out";
}

/** Why sanctions are imposed, raised or lifted, for the news: a new government, trouble at home, a war on a friend, an incident. */
function sanctionBecause(state: GameState, p: Plan): Because | undefined {
  const d = state.countries[p.by]?.domestic;
  if (p.cause === "new-government" && d?.changed) return { kind: d.changed.how === "election" ? "election-lost" : d.changed.how === "coup" ? "coup" : "new-government" };
  if (p.lift && p.cause === "politics") {
    const home = homeFront(state, p.by);
    return home.why ? { kind: home.why } : undefined;
  }
  // The answer to an act of aggression (engine/aggression.ts): over the war on its victim, or at the world body's call.
  const answered = p.origin?.startsWith("g") ? state.aggressions?.find((a) => a.id === p.origin) : undefined;
  if (!p.lift && answered) return p.cause === "treaty" ? { kind: answered.body === "un" ? "un-call" : "league-call", country: answered.against } : { kind: "war-on", country: answered.against };
  if (!p.lift && p.target && (p.cause === "threat" || p.cause === "treaty")) {
    const war = state.wars.find((w) => !w.truce && w.attackers.includes(p.target!));
    if (war?.defenders[0]) return { kind: "war-on", country: war.defenders[0] };
  }
  return p.origin ? originOf(state, p) : undefined;
}

/**
 * Carries out a peaceful plan at action: a policy adopted, sanctions
 * imposed or lifted, a trade agreement signed (or the answer's own taken for
 * it), an accord reached. Returns why it ended.
 */
export function enactPeaceful(next: GameState, p: Plan, ctx: { turn: number; when: string; accepted?: boolean }, made: () => number, applied: AppliedChange[]): PlanEnd {
  const when = ctx.when;
  switch (p.kind) {
    case "policy":
      return adopt(next, p, when, applied);
    case "sanction": {
      if (!p.target || !next.countries[p.target]) return "target-gone";
      // A government at war with the target by now fights it: its sanctions are the war's own blockade, not a new deed.
      if (!p.lift && warBetween(next, p.by, p.target)) return "overtaken";
      const list = next.sanctions ?? [];
      const because = sanctionBecause(next, p);
      const extra = because ? { because } : {};
      if (p.lift) {
        if (!list.some((s) => s.by === p.by && s.against === p.target)) return "carried-out";
        next.sanctions = list.filter((s) => !(s.by === p.by && s.against === p.target));
        if (!next.sanctions.length) delete next.sanctions;
        applied.push({ kind: "sanction", by: p.by, against: p.target, change: "lifted", plan: p.id, ...extra });
        return "carried-out";
      }
      // Sanctions that answer an aggression, or a war on a friend, remember the war: the senders' will follows it
      // (engine/relations.ts sanctionCause).
      const answered = p.origin && (p.cause === "aggression" || p.cause === "treaty") ? next.aggressions?.find((c) => c.id === p.origin) : undefined;
      const onFriend = because?.kind === "war-on" && because.country ? warBetween(next, p.target, because.country) : undefined;
      // And those over an incident remember its date: the quarrel it opened ebbs (engine/relations.ts sanctionCause).
      const answers = answered ? { war: answered.war, victim: answered.against } : onFriend && because?.country ? { war: onFriend.id, victim: because.country } : because?.kind === "incident" ? { incident: because.date ?? when } : undefined;
      const standing = list.find((s) => s.by === p.by && s.against === p.target);
      if (standing?.scope === "full") return "carried-out";
      // Partial sanctions raised to an embargo; sectoral ones give way to trade sanctions as a fresh imposition would.
      if (standing?.scope === "partial") {
        next.sanctions = list.map((s) => (s === standing ? { ...s, scope: "full" as const, ...(answers && !s.answers ? { answers } : {}) } : s));
        applied.push({ kind: "sanction", by: p.by, against: p.target, change: "full", plan: p.id, ...extra });
        return "carried-out";
      }
      // An embargo where the quarrel is past bearing; partial sanctions otherwise, an aggressor far away included.
      const t = tieOf(next, p.by, p.target);
      const scope = t.tension >= 65 ? "full" : "partial";
      next.sanctions = [...list.filter((s) => s !== standing), { by: p.by, against: p.target, scope, since: when, ...(answers ? { answers } : {}) }];
      applied.push({ kind: "sanction", by: p.by, against: p.target, change: scope, plan: p.id, ...extra });
      return "carried-out";
    }
    case "deal": {
      if (!p.target || !next.countries[p.target]) return "target-gone";
      if (ctx.accepted === false) return "refused";
      const formed = next.alliances.find((a) => a.id.startsWith(`a${ctx.turn}-`) && a.kind === "trade" && a.members.includes(p.by) && a.members.includes(p.target!));
      let bloc: Alliance;
      if (formed) {
        bloc = formed;
        for (const c of applied) if (c.kind === "alliance" && c.alliance === formed.id) c.plan = p.id;
      } else {
        bloc = { id: `a${ctx.turn}-d${made()}`, name: dealName(next, p.by, p.target), members: [p.by, p.target], since: when, kind: "trade", until: tradeUntil(when, leastTrust(next, [p.by, p.target])), founder: p.by };
        next.alliances.push(bloc);
        applied.push({ kind: "alliance", alliance: bloc.id, name: bloc.name, members: [...bloc.members], plan: p.id });
      }
      // Each gains by the other's market: much from a big partner, little from a small one.
      // Its term: the game master's within the era's bounds (engine/outcome.ts), or the one the partners' trust gives.
      const until = bloc.until ?? tradeUntil(when, leastTrust(next, bloc.members));
      for (const [a, b] of [
        [p.by, p.target],
        [p.target, p.by],
      ]) {
        const gain = Math.round(PROGRAMMES.trade.growth * clamp(gdpOf(next, b) / Math.max(0.01, gdpOf(next, a)), 0.15, 1) * 100) / 100;
        addProgramme(next, a, { id: bloc.id, kind: "trade", since: when, until, with: b, gain });
        nudge(next, a, b, 8);
      }
      return "carried-out";
    }
    case "talks": {
      if (!p.target || !next.countries[p.target]) return "target-gone";
      if (ctx.accepted === false) return "refused";
      for (const [a, b] of [
        [p.by, p.target],
        [p.target, p.by],
      ]) {
        const t = next.countries[a]?.course?.ties[b];
        if (t) t.tension = Math.round(t.tension * 0.5);
        nudge(next, a, b, 10);
      }
      // Sometimes the accord is written down as a pact.
      let pact: string | undefined;
      const warm = tieOf(next, p.by, p.target).trust >= 5 && tieOf(next, p.target, p.by).trust >= 5;
      if (warm && !pacted(next, p.by, p.target) && !allied(next, p.by, p.target) && p.target !== next.player && roll(next.seed ?? next.id, ctx.turn, `pact:${p.id}`) < 0.35) {
        const bloc: Alliance = { id: `a${ctx.turn}-t${made()}`, name: pactName(next, p.by, p.target), members: [p.by, p.target], since: when, kind: "pact", founder: p.by, ban: pactBan(next, [p.by, p.target], when) };
        next.alliances.push(bloc);
        pact = bloc.id;
        applied.push({ kind: "alliance", alliance: bloc.id, name: bloc.name, members: [...bloc.members], plan: p.id });
      }
      const crisis = p.origin && !/^i\d/.test(p.origin) ? p.origin : undefined;
      applied.push({ kind: "accord", by: p.by, with: p.target, plan: p.id, ...(pact ? { pact } : {}), ...(crisis ? { crisis } : {}), ...(p.mediator ? { mediator: p.mediator, ...(p.venue ? { venue: p.venue } : {}) } : {}) });
      return "carried-out";
    }
    default:
      return "overtaken";
  }
}

/**
 * Trade agreements whose term is out by `by` renew for the term they ran, unless their partners turned on each other
 * (engine/treatyTerms.ts renewTrade); a deal plan's gains run on with its agreement. One that lapses ends with the
 * period's expiries (engine/foreign.ts applyForeign).
 */
export function renewTrades(next: GameState, by: string): void {
  for (const a of next.alliances) {
    if (a.kind !== "trade" || !a.until || a.until > by) continue;
    const r = renewTrade(a, fallenOut(next, a.members), by);
    if (!r) continue;
    a.until = r.until;
    a.renewed = r.from;
    for (const m of a.members) for (const p of next.countries[m]?.programmes ?? []) if (p.id === a.id) p.until = r.until;
  }
}

/** Programmes that ran out by `to` end: the budget lines they added are taken back. */
export function endProgrammes(next: GameState, to: string): void {
  for (const c of Object.values(next.countries)) {
    if (!c.programmes?.length) continue;
    const e = c.economy;
    for (const p of c.programmes) {
      if (p.until > to || !e) continue;
      for (const [line, share] of Object.entries(p.lines ?? {}) as ["army" | "industry" | "social" | "other", number][]) {
        e.budget[line] = money(Math.max(e.budget[line] * 0.3, e.budget[line] - share * e.gdp));
      }
    }
    c.programmes = c.programmes.filter((p) => p.until > to);
    if (!c.programmes.length) delete c.programmes;
  }
}

/** What the openers need: the period, the strongest, who holds land, the map, the new governments, the game's dice and the way to open a plan. */
export interface PeacefulContext {
  turn: number;
  to: string;
  /** The days the turn covers for what is dated (calendar.ts turnDays); the turn's end when not given. */
  days?: { from: string; to: string };
  years: number;
  power: Map<string, number>;
  holders: Set<string>;
  map: Record<string, MapRegion> | null;
  changed: string[];
  dice: (key: string) => number;
  open: (fields: Omit<Plan, "id" | "since" | "moved">) => Plan;
}

type Point = [number, number];

/** What the openers read of the world once a turn. */
interface View {
  alive: string[];
  /** Income per person against the median state's. */
  income: Map<string, number>;
  medianGdp: number;
  centres: Map<string, Point> | null;
  belligerents: Set<string>;
  /** The attackers of the wars being fought, with their strength, 0–1. */
  attackers: Map<string, number>;
}

function viewOf(state: GameState, ctx: PeacefulContext): View {
  const alive = Object.values(state.countries)
    .filter((c) => c.tag !== state.player && ctx.holders.has(c.tag) && c.economy && c.domestic && !c.exile && !c.dormant)
    .map((c) => c.tag)
    .sort();
  const people = new Map<string, number>();
  for (const [id, r] of Object.entries(state.regions)) people.set(r.owner, (people.get(r.owner) ?? 0) + peopleIn(r, ctx.map?.[id]));
  const perHead = new Map<string, number>();
  for (const tag of alive) {
    const n = people.get(tag) ?? 0;
    if (n > 0) perHead.set(tag, gdpOf(state, tag) / n);
  }
  const sorted = [...perHead.values()].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] || 1;
  const income = new Map([...perHead].map(([t, v]) => [t, v / median] as const));
  const gdps = alive.map((t) => gdpOf(state, t)).sort((a, b) => a - b);
  const fought = state.wars.filter((w) => !w.truce);
  const attackers = new Map(fought.flatMap((w) => w.attackers).map((t) => [t, ctx.power.get(t) ?? 0] as const));
  return { alive, income, medianGdp: gdps[Math.floor(gdps.length / 2)] || 1, centres: ctx.map ? countryCentres(state, ctx.map) : null, belligerents: new Set(fought.flatMap((w) => [...w.attackers, ...w.defenders])), attackers };
}

/** How close two countries are, 0–100, from where their people live (as engine/relations.ts measures it), or what a tie says. */
function nearness(state: GameState, view: Pick<View, "centres">, a: string, b: string): number {
  const pa = view.centres?.get(a);
  const pb = view.centres?.get(b);
  if (pa && pb) return Math.round(100 * clamp(1 - (distanceKm(pa, pb) - 600) / 3000, 0.1, 1));
  return state.countries[a]?.course?.ties[b]?.near ?? 30;
}

/** A war being fought within reach of a country (not its own). */
function warNearby(state: GameState, view: Pick<View, "centres" | "belligerents">, tag: string): boolean {
  for (const b of view.belligerents) if (b !== tag && !warBetween(state, tag, b) && nearness(state, view, tag, b) >= 75) return true;
  return false;
}

/** The danger a strong state waging war within reach puts every government around it in, 0–100, whatever its ties say. */
function feltThreat(state: GameState, view: Pick<View, "centres" | "attackers">, tag: string): number {
  let out = 0;
  for (const [a, power] of view.attackers) {
    if (a === tag || power < 0.08 || allied(state, tag, a)) continue;
    const near = nearness(state, view, tag, a);
    if (near >= 45) out = Math.max(out, (25 + 35 * Math.min(1, power / 0.25)) * (near / 100));
  }
  return out;
}

/** What a government needs at home, weighed: each policy it has no programme for, with how much it is called for. */
export function policyNeeds(state: GameState, tag: string, view: Pick<View, "income" | "belligerents" | "centres" | "attackers">): [PolicyKind, number][] {
  const c = state.countries[tag];
  const e = c?.economy;
  const d = c?.domestic;
  if (!c || !e || !d) return [];
  const era = state.scenarioId;
  const gdp = Math.max(0.01, e.gdp);
  const ratio = e.debt / gdp;
  const deficit = ((-balance(e) + interestOf(e, era)) / gdp) * 100;
  const rel = view.income.get(tag) ?? 1;
  const hawk = hawkOf(state, tag) / 50;
  const atWar = enemiesOf(state, tag).size > 0;
  const nearby = warNearby(state, view, tag);
  const threat = Math.max(c.course ? Math.max(0, ...Object.values(c.course.ties).map((t) => t.threat)) : nearby ? 35 : 0, feltThreat(state, view, tag));
  const tenure = d.changed ? yearsBetween(d.changed.date, state.date) : 3;
  const out: [PolicyKind, number][] = [];
  const add = (k: PolicyKind, n: number) => {
    if (n > 0.02 && !running(state, tag, k) && !undoing(state, tag, k)) out.push([k, n]);
  };
  add("infrastructure", (rel < 1.5 ? 0.4 : 0.15) * (d.stability >= 45 ? 1 : 0.4) * (ratio < 0.8 ? 1 : 0.3) * (atWar ? 0.3 : 1));
  add("industry", INDUSTRY_ERA[era] * (rel >= 0.4 && rel <= 3 ? 0.45 : 0.2) * (atWar ? 1.3 : 1));
  add("technology", (rel > 1.5 ? 0.4 : 0.1) * TECH_ERA[era]);
  // A plan's empty shelves call for the market too: the black market's premium over its held prices, as far as it is planned
  // (economy.ts blackMarketPremium; the PM's answer of 22 November).
  const shelves = plannedness(state, tag) * Math.min(1.5, blackMarketPremium(e.overhang));
  add("market", marketRoadOpen(state, tag) ? ((e.growth < 1 ? 0.35 : 0) + (e.inflation > 15 ? 0.6 : 0) + (e.unemployment > 10 ? 0.4 : 0) + shelves) * MARKET_ERA[era] * (d.regime === "party" ? 0.5 : 1) * (atWar ? 0.3 : 1) : 0);
  // A planned economy under its old leader answers acute queues by raising the prices it sets (marketRoadOpen, adminRise).
  add("prices", plannedness(state, tag) >= PLANNED_ECONOMY && acuteQueues(state, tag) && !leaderNew(state, tag) ? 0.6 + shelves : 0);
  add("austerity", ((ratio > 0.9 ? 0.6 + Math.min(1, ratio - 0.9) : 0) + (deficit > 6 ? 0.5 : 0)) * (e.growth < -2 ? 0.3 : 1) * (atWar ? 0.2 : 1));
  add("stimulus", (e.growth < 0.5 || (e.growth < 1.5 && e.unemployment > 7)) && ratio < 0.9 && !atWar ? 0.4 + Math.min(1, Math.max(0, -e.growth) / 4) : 0);
  add("armament", (threat / 70 + (atWar ? 0.5 : 0) + (nearby ? 0.25 : 0)) * hawk * ARM_ERA[era] * (ratio > 1.2 ? 0.5 : 1));
  // What a war added to the army line is given back after the peace by itself (economy.ts): it calls for no disarmament.
  const heavy = (e.budget.army - (e.war ?? 0)) / gdp >= HEAVY_ARMY[era];
  add("disarmament", !atWar && threat < 25 ? (0.05 + (ratio > 1 ? 0.3 : 0) + (heavy ? 0.5 : 0)) * clamp(2 - hawk, 0.3, 1.5) * 0.6 : 0);
  if (d.regime !== "democracy") {
    const junta = d.regime === "military" ? (tenure >= 2 ? 0.8 : 0.1) : 0;
    // A member of a one-party leader's bloc opens no further than a limited regime while the leader holds (blocCeiling).
    if (d.regime !== "limited" || !blocCeiling(state, tag)) add("liberalise", (junta + WAVE[era] + (d.support < 40 ? 0.15 : 0) + (rel > 2 ? 0.1 : 0)) * (d.stability >= 40 ? 1 : 0.5) * clamp(2 - hawk, 0.3, 1.5));
  }
  // An unpopular or shaky government, a managed vote coming, or a regime that tightens its grip as such regimes do.
  const vote = d.regime === "limited" && d.nextElection && yearsBetween(state.date, d.nextElection) < 1 ? 0.25 : 0;
  const habit = d.regime === "autocracy" || d.regime === "party" || d.regime === "military" ? 0.08 : 0;
  const shaky = (d.support < 35 ? 0.35 : 0) + (d.stability < 45 ? 0.35 : 0) + (d.support < 25 ? 0.2 : 0) + vote + habit;
  const tight: Record<RegimeKind, number> = { democracy: d.stability < 35 ? 0.4 : 0, limited: 1, autocracy: 0.8, party: 0.6, military: 0.8 };
  add("crackdown", shaky * tight[d.regime] * hawk * (era === "1939" ? 1.3 : 1));
  return out;
}

const CAUSE_OF: Record<PolicyKind, Plan["cause"]> = {
  infrastructure: "economy",
  industry: "economy",
  technology: "economy",
  market: "economy",
  prices: "economy",
  austerity: "economy",
  stimulus: "economy",
  armament: "threat",
  disarmament: "economy",
  liberalise: "politics",
  crackdown: "politics",
};

/** Rivals that sign no trade agreement: one fears the other or quarrels with it, or one's allies are at war with the other. */
function rivals(state: GameState, a: string, b: string): boolean {
  const ta = tieOf(state, a, b);
  const tb = tieOf(state, b, a);
  if (Math.max(ta.threat, tb.threat) >= 40 || Math.max(ta.tension, tb.tension) >= 30) return true;
  for (const w of state.wars) {
    if (w.truce) continue;
    for (const [side, other] of [
      [w.attackers, w.defenders],
      [w.defenders, w.attackers],
    ]) {
      if (side.includes(b) && other.some((x) => allied(state, a, x))) return true;
      if (side.includes(a) && other.some((x) => allied(state, b, x))) return true;
    }
  }
  return false;
}

/** Blocs bigger than this (the OSCE, the Council of Europe) do not sanction together. */
const COORDINATED = 32;

/** The military alliances and close unions a country belongs to, each with its strongest member and the members a sanction may not touch. */
function leadersOf(state: GameState, tag: string, power: Map<string, number>): { lead: string; members: string[] }[] {
  const out: { lead: string; members: string[] }[] = [];
  for (const a of state.alliances) {
    if (a.members.length > COORDINATED || !a.members.includes(tag) || !(isMilitary(a) || a.kind === "organization")) continue;
    const lead = [...a.members].filter((m) => power.has(m)).sort((x, y) => (power.get(y) ?? 0) - (power.get(x) ?? 0) || x.localeCompare(y))[0];
    if (lead && lead !== tag) out.push({ lead, members: a.members });
  }
  return out;
}

/**
 * The leader's weakness (engine/weakness.ts) under which a one-party leader of a military bloc holds its members at a
 * limited regime: the Brezhnev doctrine.
 */
export const BLOC_HOLD = 0.5;

/**
 * The one-party leader of a military bloc that holds a member at a limited regime, if any: the Brezhnev doctrine
 * (Pravda, 26 September 1968, a month after the invasion of Czechoslovakia) – a member of the Warsaw Pact may loosen its
 * regime (Hungary's after 1956, Poland's in 1956 and 1980) but not give up the leading party's power; Hungary's
 * multi-party government of 1956 and the Prague Spring of 1968 were put down by the Soviet army. A mechanism, not a date:
 * the ceiling stands while the leader is a one-party state whose weakness is under BLOC_HOLD, and lifts when it is not –
 * the Round Table of 1989 and the autumn that followed came when the Soviet Union no longer could. The leader is the bloc's
 * founder, else its strongest member.
 */
export function blocCeiling(state: GameState, tag: string): string | undefined {
  let power: Map<string, number> | undefined;
  for (const a of state.alliances) {
    if (a.members.length > COORDINATED || !a.members.includes(tag) || !isMilitary(a)) continue;
    power ??= powers(state);
    const strength = power;
    const lead = a.founder && a.members.includes(a.founder) ? a.founder : [...a.members].filter((m) => strength.has(m)).sort((x, y) => (strength.get(y) ?? 0) - (strength.get(x) ?? 0) || x.localeCompare(y))[0];
    if (!lead || lead === tag) continue;
    const regime = lead === state.player ? regimeNow(state) : state.countries[lead]?.domestic?.regime;
    if (regime === "party" && stateWeakness(state, lead) < BLOC_HOLD) return lead;
  }
  return undefined;
}

/** Whether `target` fights, as an attacker, a country `tag` is allied to or guards. */
function attacksFriend(state: GameState, tag: string, target: string): boolean {
  const guarded = new Set<string>(state.countries[tag]?.course?.aims.filter((a) => a.kind === "protect" && a.target).map((a) => a.target!) ?? []);
  for (const w of state.wars) {
    if (w.truce || !w.attackers.includes(target)) continue;
    if (w.defenders.some((d) => guarded.has(d) || allied(state, tag, d))) return true;
  }
  return false;
}

/**
 * New plans the world may open in one period, a backstop against a burst
 * rather than a quota: about a year's worth of what ~190 governments start
 * at the long-run rates (POLICY_RATE, DEAL_RATE…) in a month, so the cap
 * seldom binds and never decides who acts. The game master and the news are
 * limited separately, by relevance (describeIntentions, WorldNews).
 */
export const peacefulCaps = (years: number) => ({ policies: Math.max(6, Math.ceil(72 * years)), moves: Math.max(4, Math.ceil(36 * years)) });

/** A peaceful plan a government would open this period, before the period's cap: what it opens and how much it matters. */
export interface PeacefulCandidate {
  tag: string;
  fields: Omit<Plan, "id" | "since" | "moved">;
  /** Need or quarrel, by the government's weight in the world: the priority when the cap binds. */
  weight: number;
}

/**
 * The seeded order in which candidates are taken when the cap binds: an
 * exponential race on each one's weight, so a candidate's chance of coming
 * first is its share of the weight – a great power's urgent need before a
 * small state's routine one, more often than not, and never the alphabet.
 */
function ranked(list: PeacefulCandidate[], dice: (key: string) => number, what: string): PeacefulCandidate[] {
  const race = (c: PeacefulCandidate) => -Math.log(1 - dice(`rank:${what}:${c.tag}`)) / Math.max(1e-6, c.weight);
  return list
    .map((c) => ({ c, t: race(c) }))
    .sort((a, b) => a.t - b.t || a.c.tag.localeCompare(b.c.tag))
    .map((x) => x.c);
}

/**
 * New peaceful plans at the end of a turn, for every government but the
 * player's: a policy at home when it needs one, and at most one foreign move
 * a turn – sanctions lifted or imposed, a trade agreement sought, talks
 * offered. A government with a course reads its ties; the light tier reads
 * its numbers, its neighbours and its bloc's leader. Every government casts
 * its own dice first; when more pass than the period allows, the seeded
 * priority (ranked) decides which open, not the order of the alphabet.
 */
export function openPeaceful(next: GameState, ctx: PeacefulContext): void {
  const plans = next.plans ?? [];
  const { policies, moves } = peacefulCandidates(next, ctx);
  const caps = peacefulCaps(ctx.years);
  for (const c of ranked(policies, ctx.dice, "policy").slice(0, caps.policies)) ctx.open(c.fields);
  // Foreign moves: no more governments' plans on one target than MAX_SANCTIONERS, one trade agreement sought between two at a time.
  const sanctioners = (target: string) => new Set([...sanctions(next).filter((s) => s.against === target && s.scope !== "sectoral").map((s) => s.by), ...plans.filter((p) => !p.end && p.kind === "sanction" && !p.lift && p.target === target).map((p) => p.by)]).size;
  let taken = 0;
  for (const c of ranked(moves, ctx.dice, "move")) {
    if (taken >= caps.moves) break;
    const f = c.fields;
    if (f.kind === "sanction" && !f.lift && f.target && sanctioners(f.target) >= MAX_SANCTIONERS) continue;
    if (f.kind === "deal" && f.target && plans.some((p) => !p.end && p.kind === "deal" && p.by === f.target && p.target === c.tag)) continue;
    ctx.open(f);
    taken += 1;
  }
}

/** Every government's candidate plans for the period, each passing its own dice: a policy, and one move abroad. */
export function peacefulCandidates(next: GameState, ctx: PeacefulContext): { policies: PeacefulCandidate[]; moves: PeacefulCandidate[] } {
  const plans = next.plans ?? [];
  const view = viewOf(next, ctx);
  const chance = (rate: number) => 1 - Math.exp(-Math.max(0, rate) * ctx.years);
  const live = (tag: string, kinds: PlanKind[]) => plans.filter((p) => !p.end && p.by === tag && kinds.includes(p.kind)).length;
  const foreign: PlanKind[] = ["sanction", "deal", "talks"];
  const sanctioners = (target: string) => new Set([...sanctions(next).filter((s) => s.against === target && s.scope !== "sectoral").map((s) => s.by), ...plans.filter((p) => !p.end && p.kind === "sanction" && !p.lift && p.target === target).map((p) => p.by)]).size;
  const planned = (by: string, kind: PlanKind, target: string) => plans.some((p) => !p.end && p.by === by && p.kind === kind && p.target === target);
  const fresh = new Set(ctx.changed);
  let occupied: Map<string, Map<string, number>> | undefined;
  const policies: PeacefulCandidate[] = [];
  const moves: PeacefulCandidate[] = [];

  for (const tag of view.alive) {
    const c = next.countries[tag];
    const course = c.course;
    const size = course ? 1.3 : gdpOf(next, tag) >= view.medianGdp ? 0.9 : 0.55;
    // A government's weight in the world, for the priority: a great power's needs come first more often.
    const weight = 1 + 2 * (ctx.power.get(tag) ?? 0);

    // A policy at home.
    const programmes = (c.programmes ?? []).filter((p) => p.kind !== "trade" && p.until > (ctx.days?.to ?? ctx.to)).length;
    if (!live(tag, ["policy"]) && programmes < MAX_PROGRAMMES) {
      const needs = policyNeeds(next, tag, view);
      const top = Math.max(0, ...needs.map(([, n]) => n));
      // An acute crisis of the queues – a plan's overhang past the crisis's critical mark – lifts the cap on how urgently a
      // government acts (the PM's answer of 22 November).
      const acute = acuteQueues(next, tag);
      const rate = POLICY_RATE * size * (0.3 + (acute ? top : Math.min(1.5, top))) * (fresh.has(tag) ? 2 : 1);
      if (needs.length && ctx.dice(`open:policy:${tag}`) < chance(rate)) {
        const total = needs.reduce((s, [, n]) => s + n, 0);
        let x = ctx.dice(`pick:policy:${tag}`) * total;
        const [policy, need] = needs.find(([, n]) => (x -= n) < 0) ?? needs[needs.length - 1];
        policies.push({ tag, fields: { kind: "policy", by: tag, policy, cause: fresh.has(tag) ? "new-government" : CAUSE_OF[policy], stage: "decision" }, weight: (0.3 + Math.min(1.5, need)) * weight });
      }
    }

    // One move abroad at most.
    if (live(tag, foreign) >= (course ? 2 : 1)) continue;
    const home = homeFront(next, tag);
    const hawk = hawkOf(next, tag);
    const dove = fresh.has(tag) && hawk < 45;
    const open = (fields: Omit<Plan, "id" | "since" | "moved">, urgency: number) => moves.push({ tag, fields, weight: clamp(urgency, 0.2, 2) * weight });
    void (() => {
      // Sanctions lifted: trust has come back, the quarrel has ebbed, a dovish new government, years have passed – or
      // trouble at home, the sooner the more trade they cost. A line held against an aggressor on a friend breaks only
      // under real trouble at home or a dovish new government: support for a country at war follows the supporter's politics.
      // Sanctions that answered a cause (engine/relations.ts sanctionCause) follow it once its war is over: while the
      // target holds the victim's land, at the rate of sanctions whose government still stands behind them (the sanctions
      // over Crimea, since 2014); once nothing is left of it, at an ebbed quarrel's rate, whatever the trust – and in
      // both the faster the more they cost at home (the League's on Italy, lifted in July 1936 with Ethiopia held).
      for (const s of sanctions(next).filter((x) => x.by === tag).sort((a, b) => a.against.localeCompare(b.against))) {
        if (planned(tag, "sanction", s.against)) continue;
        const t = course?.ties[s.against];
        const cost = (t?.trade ?? 0) / 100;
        const age = yearsBetween(s.since, ctx.to);
        const leaderStill = leadersOf(next, tag, ctx.power).some((l) => sanctioning(next, l.lead, s.against));
        const cause = sanctionCause(next, s, (occupied ??= occupiedBy(next)));
        const after = cause === "held" || cause === "gone";
        const friend = !after && attacksFriend(next, tag, s.against);
        // A quarrel that has ebbed lifts sanctions only once they have stood a year: imposed after an incident, they are not dropped the season the tension fades.
        const base =
          cause === "held" ? 0.05 + (dove ? 0.25 : 0)
          : cause === "gone" ? (age >= 1 ? 0.6 : 0) + (dove ? 0.4 : 0)
          : friend ? (dove ? 0.25 : 0)
          : t ? (t.trust >= -15 && t.tension < 25 && age >= 1 ? 0.6 : 0) + (dove ? 0.4 : 0)
          : age >= 3 ? (leaderStill ? 0.05 : 0.15)
          : 0;
        const politics = friend ? (home.trouble >= 0.45 ? 0.5 * home.trouble * (1 + 4 * cost) : 0) : home.trouble * (0.3 + 3 * cost);
        if (base + politics > 0 && ctx.dice(`open:lift:${tag}:${s.against}`) < chance(base + politics)) {
          open({ kind: "sanction", by: tag, target: s.against, lift: true, cause: fresh.has(tag) ? "new-government" : politics > base ? "politics" : "tension", stage: "tension" }, base + politics);
          return true;
        }
      }
      // Hawks raise their sanctions a step: a hawkish new government, or a quarrel past bearing. Partial ones go to an
      // embargo; sectoral measures, which cut no trade, stand below partial ones and give way to trade sanctions (as the
      // aggression path reads them: engine/aggression.ts canSanction).
      for (const s of sanctions(next).filter((x) => x.by === tag && (x.scope === "partial" || x.scope === "sectoral")).sort((a, b) => a.against.localeCompare(b.against))) {
        if (planned(tag, "sanction", s.against) || !ctx.holders.has(s.against)) continue;
        const t = course?.ties[s.against];
        const costly = clamp((t?.trade ?? 0) / 15, 0, 1);
        const rate = ((fresh.has(tag) && hawk >= 60 ? 0.5 : 0) + (t && t.tension >= 65 && t.trust <= -50 ? 0.3 : 0)) * (1 - 0.7 * home.trouble * costly);
        if (rate > 0 && ctx.dice(`open:raise:${tag}:${s.against}`) < chance(rate)) {
          open({ kind: "sanction", by: tag, target: s.against, cause: fresh.has(tag) ? "new-government" : "tension", stage: "tension" }, 0.8);
          return true;
        }
      }
      // Sanctions imposed: an aggressor against a friend, a quarrel past bearing, a crackdown next door to democracy, or the bloc's leader's lead.
      const candidates: { target: string; weight: number; cause: Plan["cause"] }[] = [];
      // Sectoral measures of before are no trade sanctions: a government that keeps them may still impose some.
      const trading = (target: string) => sanctions(next).some((s) => s.by === tag && s.against === target && s.scope !== "sectoral");
      const consider = (target: string, weight: number, cause: Plan["cause"]) => {
        if (target === tag || !ctx.holders.has(target) || allied(next, tag, target) || warBetween(next, tag, target) || trading(target) || planned(tag, "sanction", target)) return;
        if (sanctioners(target) >= MAX_SANCTIONERS) return;
        const trade = (course?.ties[target]?.trade ?? 0) / 100;
        if (candidates.some((x) => x.target === target && x.weight >= weight)) return;
        candidates.push({ target, weight: weight * (trade >= 0.15 ? 0.4 : 1), cause });
      };
      if (course) {
        // An aggressor against a country it is allied to or guards, however far away.
        for (const w of next.wars) if (!w.truce) for (const a of [...w.attackers].sort()) if (attacksFriend(next, tag, a)) consider(a, 1.2, "threat");
        for (const [other, t] of Object.entries(course.ties).sort((a, b) => a[0].localeCompare(b[0]))) {
          if (t.trust <= -35 && t.tension >= 35) consider(other, 0.7, "tension");
          else if (c.domestic?.regime === "democracy" && running(next, other, "crackdown") && t.trust <= 0 && (ctx.power.get(tag) ?? 0) >= 0.1) consider(other, 0.4, "politics");
        }
      }
      // The bloc's leader's sanctions on an aggressor, never on a fellow member: a bloc closes ranks against a war, not over its leader's own quarrels.
      // A leader that went to war against the aggressor leads as much as one that sanctions it.
      const aggressors = new Set(next.wars.filter((w) => !w.truce).flatMap((w) => w.attackers));
      for (const { lead, members } of leadersOf(next, tag, ctx.power)) {
        if (course?.ties[lead] && course.ties[lead].trust < 10) continue;
        for (const s of sanctions(next).filter((x) => x.by === lead && !members.includes(x.against) && aggressors.has(x.against)).sort((a, b) => a.against.localeCompare(b.against))) consider(s.against, course ? 0.6 : 0.35, "treaty");
        for (const w of next.wars) if (!w.truce && w.defenders.includes(lead)) for (const a of [...w.attackers].sort()) if (!members.includes(a)) consider(a, course ? 0.5 : 0.3, "treaty");
      }
      const best = candidates.sort((a, b) => b.weight - a.weight || a.target.localeCompare(b.target))[0];
      if (best) {
        const democracy = c.domestic?.regime === "democracy" ? 1.3 : 0.7;
        const weight = gdpOf(next, tag) >= gdpOf(next, best.target) * 0.05 ? 1 : 0.3;
        // A government in trouble at home shies from sanctions, most of all those that cost it trade.
        const restraint = 1 - home.trouble * (0.3 + 0.5 * clamp((course?.ties[best.target]?.trade ?? 0) / 15, 0, 1));
        if (ctx.dice(`open:sanction:${tag}:${best.target}`) < chance(0.9 * best.weight * democracy * weight * restraint)) {
          open({ kind: "sanction", by: tag, target: best.target, cause: best.cause, stage: "tension" }, best.weight);
          return true;
        }
      }
      // Talks: a sharp quarrel neither side wants to fight, or a dovish new government.
      if (course && !live(tag, ["talks"])) {
        const quarrels = Object.entries(course.ties)
          .filter(([other, t]) => t.tension >= 45 && t.trust > -50 && other !== next.player && ctx.holders.has(other) && !warBetween(next, tag, other) && !planned(tag, "talks", other))
          .sort((a, b) => b[1].tension - a[1].tension || a[0].localeCompare(b[0]));
        const [other, t] = quarrels[0] ?? [];
        if (other && t) {
          const doves = course.hawk < 55 && hawkOf(next, other) < 60;
          const rate = (doves ? 0.5 : 0.1) * (1 + (t.trade ?? 0) / 20) + (fresh.has(tag) && course.hawk < 40 ? 0.8 : 0);
          if (ctx.dice(`open:talks:${tag}:${other}`) < chance(rate)) {
            open({ kind: "talks", by: tag, target: other, cause: fresh.has(tag) ? "new-government" : "tension", stage: "preparation" }, t.tension / 50);
            return true;
          }
        }
      }
      // A trade agreement with a big, near, friendly partner.
      if (live(tag, ["deal"])) return false;
      const rate = DEAL_RATE[next.scenarioId] * (course ? 1 : gdpOf(next, tag) >= view.medianGdp ? 0.6 : 0.3);
      if (ctx.dice(`open:deal:${tag}`) >= chance(rate)) return false;
      const scored: { partner: string; score: number }[] = [];
      for (const other of view.alive) {
        if (other === tag || warBetween(next, tag, other) || sanctionedEither(next, tag, other) || tradeBloc(next, tag, other) || planned(tag, "deal", other) || planned(other, "deal", tag)) continue;
        const trust = tieOf(next, tag, other).trust;
        if (trust < -10 || rivals(next, tag, other)) continue;
        const near = nearness(next, view, tag, other);
        const score = (gdpOf(next, other) ** 0.8 * (near / 100) ** 2 * (1 + trust / 100)) / Math.max(1, (next.countries[other].programmes ?? []).filter((p) => p.kind === "trade").length + 1);
        if (score > 0) scored.push({ partner: other, score });
      }
      const top = scored.sort((a, b) => b.score - a.score || a.partner.localeCompare(b.partner)).slice(0, 6);
      if (!top.length) return false;
      const total = top.reduce((s, x) => s + x.score, 0);
      let x = ctx.dice(`pick:deal:${tag}`) * total;
      const pick = top.find((p) => (x -= p.score) < 0) ?? top[top.length - 1];
      open({ kind: "deal", by: tag, target: pick.partner, cause: "trade", stage: "preparation" }, 0.5);
      return true;
    })();
  }
  return { policies, moves };
}

const POLICY_EN: Record<PolicyKind, string> = {
  infrastructure: "infrastructure programme (roads, rail, power)",
  industry: "industrial programme",
  technology: "technology drive",
  market: "market reform",
  prices: "administrative rise of prices (the plan holds them, higher)",
  austerity: "austerity",
  stimulus: "stimulus package",
  armament: "rearmament",
  disarmament: "defence cuts",
  liberalise: "political opening",
  crackdown: "crackdown on the opposition",
};

/** A peaceful plan in a few English words, for the game master and the ministers. */
export function peacefulWhat(p: Plan, who: (tag: string) => string): string {
  switch (p.kind) {
    case "policy":
      return p.policy ? POLICY_EN[p.policy] : "a policy";
    case "sanction":
      return `${p.lift ? "lifting sanctions on" : "sanctions on"} ${who(p.target ?? "?")}`;
    case "deal":
      return `trade agreement with ${who(p.target ?? "?")}`;
    case "talks":
      return `talks with ${who(p.target ?? "?")}`;
    default:
      return p.kind;
  }
}

/** What a peaceful plan does when it reaches action, in a word for the game master. */
export const PEACEFUL_ACTION: Record<"policy" | "sanction" | "deal" | "talks", string> = { policy: "ADOPTED", sanction: "IMPOSED", deal: "SIGNED", talks: "ACCORD" };
