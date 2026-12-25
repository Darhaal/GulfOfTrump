import { z } from "zod";
import { yearsBetween } from "./abroad";
import type { Delivery } from "./arsenal";
import { roll } from "./dice";
import { armyNormOf, payOffBudget } from "./economy";
import { roundTurn, turnChance, turnFloor } from "./turnTime";
import { armsBarred, isNeutral, neutralGives, refusesAid } from "./neutrality";
import { homeFront } from "./politics";
import { peopleIn } from "./population";
import { addTension, allied, greatPowers, nextInLine, pacted, remember, sanctioning, tieOf, warBetween } from "./relations";
import type { Aid, AidEnd, AidOrigin, Alliance, AppliedChange, GameState, War } from "./types";
import { clamp, round2, round3 } from "./num";
import { startTies } from "./scenarios/ties";
import { en } from "./text";

/**
 * Aid to a country at war, as a deed of its own. A government stands by a
 * country at war with money and arms that the engine sends every turn while
 * the war lasts – not a promise in the story, but a line in the books:
 *
 * - the player's government begins, changes or stops its own by order (the
 *   game master's "aid"), within what its economy can give;
 * - the computer governments begin theirs for an ally, a friend, a kindred
 *   regime or against a rival, as far as they look abroad and their trouble
 *   at home lets them; the strong who answer an act of aggression with arms
 *   begin theirs as the world's answer (engine/aggression.ts);
 * - the money goes into the receiver's reserves and is paid outside the
 *   giver's budget (borrowed where its reserves fall short); the arms leave
 *   the giver's stores, the oldest first, and reach the receiver as far as
 *   the blockade lets them (engine/arsenal.ts routeShare);
 * - the receiver remembers it, the enemy takes it as siding against it; it
 *   counts among the receiver's backers in every crisis and war plan
 *   (engine/standoffs.ts);
 * - it ends with the war, by the player's order, when politics at home or a
 *   cooled tie turn the giver away, when the giver turns on the receiver or
 *   sides with its enemy, or when the giver is broke.
 *
 * Pure and seeded: the dice come from the game's seed, the turn and the pair.
 */

/** The largest share of its GDP a year the player's government can give, in money and in arms each. */
export const AID_ORDER_MAX = 0.05;
/**
 * At most this share of the receiver's own GDP a year arrives as aid from everyone together: Ukraine's of 2023, the most
 * on record – USD 42.6 billion of budget support (kmu.gov.ua, "In 2023, State Budget of Ukraine raised USD 42.6 billion
 * in external financing") as the 42% of all aid that was not in arms (ARMS_SHARE), some USD 101 billion against a GDP of
 * USD 179 billion (World Bank).
 */
export const AID_CAP = 0.56;
/**
 * A computer government's aid as a share of its GDP a year, before its stake and will (America gave Ukraine about 0.2%):
 * the whole of it at a stake of one; a stake past one – an ally that is a rival's enemy too – hastens the line, not its size.
 */
const AID_SHARE = 0.002;
/**
 * A partner in a war with the larger economy lends the others in money, a share of its GDP a year to each before its stake
 * and will, borrowed at home; they owe it abroad. Britain's allies owed it £1,568m on 31 March 1919 (HC Deb 30 April 1919,
 * "National Assets") – Russia £568m, France £470.5m, Italy £470m (HC Deb 18 February 1920) – some tenth of its GDP a year
 * over four and a half years of war to three main partners; America advanced $4.2bn to Britain, $3.0bn to France and
 * $1.6bn to Italy by November 1919 (the same answers).
 */
const WAR_LOAN = 0.04;
/**
 * A lender a partner defaulted on gives in kind from then on (Economy.burnt): America's Lend-Lease of 1941 after the war
 * debts went unpaid. A game from 1914 earns it in play; one from 1933 on starts with it, as the record had it by then:
 * Soviet Russia repudiated the Tsar's war debts to Britain and France in February 1918; the Hoover moratorium of June
 * 1931 stopped the war-debt payments, and after the Lausanne conference of 1932 the allies paid Britain nothing more;
 * France, Belgium and Poland defaulted on the instalments due to America on 15 December 1932. (Later starts have more:
 * every debtor but Finland had stopped paying America by June 1934, and the Johnson Act of April 1934 barred loans to
 * governments in default on their debts to the United States.)
 */
const BURNT_ON_START = ["usa", "uk", "france"];
const burnt = (state: GameState, tag: string) => Boolean(state.countries[tag]?.economy?.burnt) || (state.scenarioId !== "1914" && BURNT_ON_START.includes(tag));
/**
 * At most this share of a receiver's war spending – its army past its peacetime share – comes from its partners' loans:
 * Russia's foreign war debts, over 8 billion roubles by October 1917, "provided 20 percent of the government's total war
 * expenditure" (S. G. Marks, "War Finance (Russian Empire)", 1914-1918-online, 2014); Italy's allies had lent it 24,221
 * million lire by the armistice (15,405 British, 8,537 American) against a war's cost put at 132,644 million in 1922, some
 * 18% (F. Degli Esposti, "War Finance (Italy)", 1914-1918-online, 2015, after Frascani 1975).
 */
const LOAN_OF_DEFICIT = 0.2;
/**
 * Of a computer government's aid, the share in arms; the rest is money. Among Ukraine's ten largest donors military aid
 * was 58% of all their aid by 31 October 2023, after a first ten months "fairly balanced" between military and financial
 * (Kiel Institute, Ukraine Support Tracker, press releases of 6 July and 7 December 2023,
 * ifw-kiel.de/publications/news/ukraine-support-tracker-new-aid-drops-to-lowest-level-since-january-2022). The budget
 * support kept Kyiv off the printing press in 2023 (the NBU's annual report).
 */
const ARMS_SHARE = 0.58;
/**
 * Lines a computer government keeps. What one receiver gets has no count: a government opens a line only while all the
 * aid coming to the receiver stays within what it can take in (AID_CAP of its output). Ukraine's aid came from dozens
 * of governments: the Kiel Institute's Ukraine Support Tracker follows 41 and records commitments from most of them.
 */
const MAX_GIVEN = 4;
/** The least stake that moves a government to give. */
const MIN_STAKE = 0.4;
/**
 * What a government the attacker outnumbers gives on top of its line, a share of its GDP a year, the nearer the more:
 * the whole of it where their people live within 600 km of each other (closeness 100), none beyond the distance an army
 * goes over land (FRONT_NEAR). Russia's neighbours gave Ukraine the most for their output – a year over 2022–2025,
 * Estonia 0.75% of its 2021 GDP, Lithuania 0.59%, Latvia 0.49%, Sweden 0.43%, Finland 0.34%, Poland 0.25%, against
 * America's 0.15% and France's 0.08% (Kiel Institute, Ukraine Support Tracker, bilateral allocations, data of October
 * 2026, ukrainesupporttrackerwebsite.github.io); distance from Moscow and public debt explain some 60% of what EU members
 * gave in arms (PIIE Policy Brief 26-1, January 2026). The figure is the least-squares fit, in logarithms, of this line
 * (with AID_SHARE and the giver's income, below) to the Tracker's shares of 23 donors.
 * Not done: a front state that keeps its arms for its own border (Finland gave 0.34%, this gives it about twice that).
 */
const AID_FRONT = 0.0165;
/** The closeness past which an attacker's army comes over land (engine/intentions.ts REACH_KM, 2,250 km): the front's share begins there. */
const FRONT_NEAR = 45;
/** How readily governments of each era gave in kind: little before Lend-Lease. */
const ERA: Record<string, number> = { "1914": 0.5, "1933": 0.6, "1939": 0.8 };


const live = (state: Pick<GameState, "wars">) => state.wars.filter((w) => !w.truce);
const civil = (state: Pick<GameState, "civilWars">, war: string) => (state.civilWars ?? []).some((cw) => !cw.end && cw.war === war);
/** The side of a war a country fights on, if any. */
const sideIn = (w: War, tag: string) => (w.attackers.includes(tag) ? w.attackers : w.defenders.includes(tag) ? w.defenders : undefined);
const enemiesIn = (w: War, tag: string) => (w.attackers.includes(tag) ? w.defenders : w.defenders.includes(tag) ? w.attackers : []);

/** The open lines. */
export const aidLines = (state: Pick<GameState, "aid">): Aid[] => state.aid ?? [];

/**
 * A government able to give at all: a state with an economy, at home, not neutral – or a neutral from the day it began to
 * arm a side, or, in the free mode, against an attacker that threatens it (neutralGives).
 */
function canGive(state: GameState, tag: string, against?: string): boolean {
  const c = state.countries[tag];
  return Boolean(c?.economy && !c.dormant && !c.exile && !refusesAid(state, tag) && (!isNeutral(state, tag) || neutralGives(state, tag, against)));
}

/**
 * How near the attacker stands to a government it outnumbers, 0–1 past the distance an army goes over land (AID_FRONT).
 * A government that keeps no tie to the attacker (relations.ts keeps the salient ones, a threat among them) has none.
 */
export function frontOf(state: GameState, g: string, against: string): number {
  const tie = state.countries[g]?.course?.ties[against];
  if (!tie || (state.countries[against]?.economy?.troops ?? 0) <= (state.countries[g]?.economy?.troops ?? 0)) return 0;
  return clamp((tie.near - FRONT_NEAR) / (100 - FRONT_NEAR), 0, 1);
}

/**
 * A government's income per head at home against the richest great power's, 0–1: aid's share of a donor's output rises
 * with its income (R. Round and M. Odedokun, "Aid Effort and its Determinants", WIDER Discussion Paper 2003/03; V. Fuchs,
 * A. Dreher and P. Nunnenkamp, "Determinants of Donor Generosity", World Development 56, 2014) – Norway and Denmark gave
 * Ukraine many times Romania's or Greece's share (AID_FRONT). One without incomes counts in full.
 */
function wealthOf(incomes: Map<string, number> | undefined, great: Set<string>, g: string): number {
  if (!incomes) return 1;
  let top = 0;
  for (const t of great) top = Math.max(top, incomes.get(t) ?? 0);
  return top > 0 ? clamp((incomes.get(g) ?? 0) / top, 0, 1) : 1;
}

/**
 * The bodies that give of their own (Aid.by, origin "body"): the European Union, whose budget is its members'
 * contributions – a uniform rate on each member's gross national income (Council Decision (EU, Euratom) 2020/2053,
 * Art. 2(1)(d), eur-lex.europa.eu), GDP standing for GNI here. It exists from 1 November 1993 (the scenarios' Alliance
 * "eu", since). In 2023 it lent Ukraine USD 19.5 billion of the 42.5 billion in budget support (Ministry of Finance of
 * Ukraine, February 2024). Unanimity for facilities backed by its budget – Hungary's veto of December 2023, the 26 going
 * round it in February 2024 – is a later item: here a qualified majority decides.
 */
const BODIES = ["eu"];
/** A qualified majority: 55% of the members comprising 65% of their people (TEU Art. 16(4), eur-lex.europa.eu). */
const QMV_STATES = 0.55;
const QMV_PEOPLE = 0.65;
const isBody = (a: Pick<Aid, "origin">) => a.origin === "body";
/** A giving body in being on the date. */
function bodyOf(state: Pick<GameState, "alliances" | "date">, id: string): Alliance | undefined {
  return BODIES.includes(id) ? (state.alliances ?? []).find((a) => a.id === id && a.since <= state.date && (!a.until || a.until > state.date)) : undefined;
}
/** A body's members still there, each with its share of the budget by the GNI key. */
function payers(state: GameState, body: Alliance): [string, number][] {
  const members = body.members.filter((t) => state.countries[t]?.economy && !state.countries[t].dormant && !state.countries[t].exile);
  const total = members.reduce((sum, t) => sum + Math.max(0, state.countries[t].economy!.gdp), 0);
  return total > 0 ? members.map((t) => [t, Math.max(0, state.countries[t].economy!.gdp) / total]) : [];
}
/**
 * A body's vote on budget support to a country at war against an enemy: each member for it where its own stake
 * (aidStake) moves a government to give (MIN_STAKE), or where it condemned the enemy's attack on the receiver
 * (its memory keeps the aggression since the case opened: the case names only the strongest, Aggression.condemned) – at
 * the least stake that moves one, then – and it is free to; carried by a qualified majority.
 * Its stake and will are its members', weighed by the GNI key.
 */
function bodyVote(state: GameState, great: Set<string>, body: Alliance, to: string, against: string, people: Map<string, number>): { carried: boolean; stake: number; will: number } {
  const shares = payers(state, body);
  // A case the world body has done with still stands for the members who condemned it, while the war goes on.
  const cases = warBetween(state, against, to) ? (state.aggressions ?? []).filter((c) => c.by === against && c.against === to) : [];
  const condemned = new Set(
    body.members.filter((t) => cases.some((c) => c.condemned.includes(t) || state.countries[t]?.course?.memory.some((d) => d.by === against && d.what === "aggression" && d.date >= c.date))),
  );
  let states = 0;
  let yes = 0;
  let all = 0;
  let will = 0;
  const ranked: { s: number; n: number }[] = [];
  for (const [t, share] of shares) {
    // A member's stake as its own, not its great ally's: the Union's budget bears no expenditure "having military or
    // defence implications" (Treaty on European Union, Art. 41(2)), and a military alliance is one.
    const s = t === to || t === against ? 0 : Math.max(aidStake(state, great, t, to, against, false).stake, condemned.has(t) ? MIN_STAKE : 0);
    const n = people.get(t) ?? 0;
    all += n;
    will += share * willOf(state, t);
    const votes = s >= MIN_STAKE && canGive(state, t) && !warBetween(state, t, to) && !allied(state, t, against);
    ranked.push({ s: votes ? s : 0, n });
    if (votes) {
      states += 1;
      yes += n;
    }
  }
  const carried = shares.length > 0 && states >= QMV_STATES * shares.length && yes >= QMV_PEOPLE * all;
  // What a qualified majority agrees to: the stake of the member whose vote completes it, the members ranked from the
  // keenest – not the mean, which the keenest great powers' rivalries would carry past what the others vote for.
  ranked.sort((a, b) => b.s - a.s);
  let stake = 0;
  let count = 0;
  let behind = 0;
  for (const r of ranked) {
    count += 1;
    behind += r.n;
    stake = r.s;
    if (count >= QMV_STATES * shares.length && behind >= QMV_PEOPLE * all) break;
  }
  return { carried, stake: clamp(stake, 0, 1.5), will };
}

/** Whether a line can stand: both still there, the giver at home (canGive), at war with the enemy, the giver neither fighting the receiver nor allied to its enemy. */
function why(state: GameState, a: Aid): AidEnd | undefined {
  if (isBody(a)) {
    const body = bodyOf(state, a.by);
    if (!body || !state.countries[a.to]?.economy || state.countries[a.to].dormant) return "gone";
    if (body.members.includes(a.against) || body.members.includes(a.to)) return "enemy";
    return live(state).some((w) => enemiesIn(w, a.to).includes(a.against)) ? undefined : "peace";
  }
  const to = state.countries[a.to];
  if (!to?.economy || to.dormant || !state.countries[a.by]?.economy || state.countries[a.by].dormant || state.countries[a.by].exile) return "gone";
  if (warBetween(state, a.by, a.to) || allied(state, a.by, a.against) || a.by === a.against) return "enemy";
  if (!live(state).some((w) => enemiesIn(w, a.to).includes(a.against))) return "peace";
  return undefined;
}

/**
 * What a government has at stake in a country's war against an enemy, 0–1.5:
 * an ally, a protégé, a friend, a kindred regime, the enemy a rival; a pact
 * or a friendship with the enemy holds it back. Only a great power looks
 * across the world; a smaller one cares for its allies and its neighbourhood.
 */
export function aidStake(state: GameState, great: Set<string>, g: string, to: string, against: string, withBloc = true): { stake: number; origin: Exclude<AidOrigin, "order" | "case"> } {
  const toward = tieOf(state, g, to);
  const enemy = tieOf(state, g, against);
  const regime = (tag: string) => state.countries[tag]?.domestic?.regime;
  let ally = 0;
  if (allied(state, g, to)) ally = 1;
  const guard = state.countries[g]?.course?.aims.find((x) => x.kind === "protect" && x.target === to);
  if (guard) ally = Math.max(ally, clamp(0.6 + guard.weight / 100, 0, 1));
  let friend = toward.trust >= 40 ? 0.5 : toward.trust >= 20 ? 0.3 : 0;
  // Kindred regimes stand together where they know each other at all (one-party states are not all of one camp).
  const known = state.countries[g]?.course?.ties[to];
  if (known && regime(g) === "party" && regime(to) === "party" && toward.trust >= 0) friend = Math.max(friend, 0.4);
  if (regime(g) === "democracy" && regime(to) === "democracy" && toward.trust >= 10) friend = Math.max(friend, 0.25);
  // A rival's enemy is armed by a great power anywhere, by a smaller one only against a neighbour it fears.
  const big = great.has(g);
  const hostile = (p: string, tie: { trust: number; tension: number }) => tie.trust <= -30 || tie.tension >= 50 || sanctioning(state, p, against);
  // A smaller one stands, too, with a great ally against that ally's rival: NATO members and America's major non-NATO
  // allies gave Ukraine more for their output than other states, wherever they lay (A. Cole and C. J. Neely,
  // "Determinants of Foreign Aid to Ukraine", St. Louis Fed, On the Economy, 1 May 2026, on the Kiel Institute's data).
  const bloc = withBloc && !big && [...great].some((p) => p !== against && allied(state, g, p) && hostile(p, tieOf(state, p, against)));
  const rival = ((big || enemy.near >= 60) && (hostile(g, enemy) || (big && great.has(against) && enemy.trust <= -15))) || bloc ? 0.4 : 0;
  // A smaller government stands by an ally anywhere, by a friend only in its own part of the world and among the
  // countries it keeps an eye on (a tie of its own: engine/relations.ts keeps the salient ones) – or one a treaty ties it
  // to wherever it lies (scenarios/ties.ts: the EU's members and Ukraine by the Association Agreement).
  const treaty = (startTies(state.date)[g] ?? []).some(([t]) => t === to);
  if (!big && !ally && !treaty && (!known || known.near < 40)) friend = 0;
  // The treaty is the tie, though a government's course keeps only its salient ties (relations.ts): a friend's stake unless
  // the receiver has since made it an enemy.
  if (treaty && toward.trust >= 0) friend = Math.max(friend, 0.25);
  // The attacker's neighbour, weaker than it, arms its victim as the next in line: Finland, the Baltic states and Poland
  // in 2022.
  const threatened = nextInLine(state, g, against) ? 0.2 : 0;
  // A government that condemned the attack (engine/aggression.ts remembers it) has taken the victim's side in words.
  const condemned = state.countries[g]?.course?.memory.some((m) => m.by === against && m.what === "aggression") ? 0.2 : 0;
  let stake = Math.max(ally, friend) + rival + threatened + condemned;
  if (pacted(state, g, against)) stake *= 0.5;
  if (enemy.trust >= 40) stake *= 0.3;
  const origin = ally >= Math.max(friend, rival) && ally > 0 ? "ally" : friend >= rival ? "friend" : "rival";
  return { stake: round2(clamp(stake, 0, 1.5)), origin };
}

/**
 * A case's line of arms (engine/aggression.ts) a year: the arms of the line a government's stake in the case would size
 * (AID_SHARE, ARMS_SHARE) with its will – the whole of it for a case weighing one or more, less for a lighter one –
 * split between the victims it arms.
 */
export function caseArms(state: GameState, g: string, stake: number, weight: number, load: number): number {
  const gdp = Math.max(0, state.countries[g]?.economy?.gdp ?? 0);
  return (AID_SHARE * ARMS_SHARE * clamp(stake, 0, 1) * willOf(state, g) * clamp(weight, 0, 1) * gdp) / Math.max(1, load);
}

/** A government's will to give abroad, 0.2–1: how far it looks abroad and its trouble at home. */
function willOf(state: GameState, tag: string): number {
  const c = state.countries[tag];
  return clamp(clamp((c?.course?.reach ?? 50) / 50, 0.2, 1) * (1 - 0.5 * homeFront(state, tag).trouble), 0.2, 1);
}

/** The war a receiver fights against an enemy. */
const warOf = (state: GameState, to: string, against: string) => live(state).find((w) => enemiesIn(w, to).includes(against));

/** Begins a line (or renews the giver's line to the same receiver) and tells it: the receiver remembers, the enemy takes it ill. Mutates `next`. */
export function beginAid(next: GameState, line: Omit<Aid, "id" | "since" | "war"> & { war?: string }, applied: AppliedChange[], ctx: { turn: number; to: string }): Aid | undefined {
  const war = line.war ?? warOf(next, line.to, line.against)?.id;
  if (!war || line.by === line.to || (line.money <= 0 && line.arms <= 0)) return undefined;
  const lines = (next.aid ??= []);
  const had = lines.find((a) => a.by === line.by && a.to === line.to);
  if (had) {
    const moved = Math.abs(had.money - line.money) + Math.abs(had.arms - line.arms) >= 0.01;
    Object.assign(had, { money: round3(line.money), arms: round3(line.arms), against: line.against, war, ...(line.case ? { case: line.case } : {}), ...(line.loan ? { loan: true } : {}) });
    if (moved) applied.push({ kind: "aid", by: had.by, to: had.to, war, change: "changed", money: had.money, arms: had.arms, origin: had.origin, ...(had.case ? { case: had.case } : {}) });
    return had;
  }
  const a: Aid = { id: `a${ctx.turn}-${line.by}-${line.to}`, by: line.by, to: line.to, against: line.against, war, money: round3(line.money), arms: round3(line.arms), since: ctx.to, ...(line.loan ? { loan: true } : {}), origin: line.origin, ...(line.case ? { case: line.case } : {}) };
  lines.push(a);
  // A body is not a government that remembers or is remembered (a later item: its members' share of it).
  if (!isBody(a)) {
    remember(next, a.to, a.by, "aided", 12, ctx.to);
    remember(next, a.against, a.by, "joined-enemy", -8, ctx.to);
    addTension(next, a.against, a.by, 8);
  }
  applied.push({ kind: "aid", by: a.by, to: a.to, war, change: "began", money: a.money, arms: a.arms, origin: a.origin, ...(a.case ? { case: a.case } : {}) });
  return a;
}

/** Ends a line and tells it. Mutates `next`. */
function endAid(next: GameState, a: Aid, how: AidEnd, applied: AppliedChange[]): void {
  next.aid = aidLines(next).filter((x) => x !== a);
  applied.push({ kind: "aid", by: a.by, to: a.to, war: a.war, change: "ended", why: how, origin: a.origin, ...(a.case ? { case: a.case } : {}) });
  // Dropped for politics, the receiver feels let down.
  if (how === "politics" && !isBody(a)) remember(next, a.to, a.by, "stood-aside", -5, next.date, false);
}

// ---------------------------------------------------------------------------
// The player's orders

const tag = z.string().trim().min(1).max(80);

/** The game master's "aid": the player's government begins, changes or stops its aid to a country at war. */
export const aidField = z
  .array(
    z.object({
      to: tag,
      // The enemy it is given against; the receiver's main enemy when left out.
      against: tag.optional().catch(undefined),
      // $bn a year.
      money: z.number().finite().catch(0).default(0),
      arms: z.number().finite().catch(0).default(0),
      stop: z.boolean().catch(false).default(false),
    }),
  )
  .max(8)
  .catch([])
  .default([]);

export type RawAid = z.infer<typeof aidField>[number];

/** The receiver's main enemy: the strongest it fights, by output. */
function mainEnemy(state: GameState, to: string): string | undefined {
  const foes = [...new Set(live(state).flatMap((w) => enemiesIn(w, to)))];
  return foes.sort((a, b) => (state.countries[b]?.economy?.gdp ?? 0) - (state.countries[a]?.economy?.gdp ?? 0) || a.localeCompare(b))[0];
}

/** The player's orders that point at a country at war the player does not fight, within what its economy can give. */
export function keepAid(state: GameState, raw: RawAid[]): RawAid[] {
  const me = state.player;
  const gdp = state.countries[me]?.economy?.gdp ?? 0;
  const out: RawAid[] = [];
  for (const r of raw) {
    if (r.to === me || !state.countries[r.to]?.economy || out.some((o) => o.to === r.to)) continue;
    if (r.stop) {
      if (aidLines(state).some((a) => a.by === me && a.to === r.to)) out.push({ to: r.to, money: 0, arms: 0, stop: true });
      continue;
    }
    if (!gdp || warBetween(state, me, r.to)) continue;
    const against = r.against && live(state).some((w) => enemiesIn(w, r.to).includes(r.against!)) ? r.against : mainEnemy(state, r.to);
    if (!against || against === me || allied(state, me, against)) continue;
    const money = round3(clamp(r.money, 0, AID_ORDER_MAX * gdp));
    const arms = round3(clamp(r.arms, 0, AID_ORDER_MAX * gdp));
    if (money + arms < 0.001) continue;
    out.push({ to: r.to, against, money, arms, stop: false });
  }
  return out;
}

/** The player's orders carried out: lines begun, changed or stopped. Mutates `next`. */
export function applyAidOrders(next: GameState, orders: RawAid[], applied: AppliedChange[], ctx: { turn: number; to: string }): void {
  for (const o of orders) {
    const had = aidLines(next).find((a) => a.by === next.player && a.to === o.to);
    if (o.stop) {
      if (had) endAid(next, had, "order", applied);
      continue;
    }
    if (o.against) beginAid(next, { by: next.player, to: o.to, against: o.against, money: o.money, arms: o.arms, origin: "order" }, applied, ctx);
  }
}

// ---------------------------------------------------------------------------
// What is sent every turn

/**
 * The turn's aid sent: the money moves at once (paid outside the giver's
 * budget, into the receiver's reserves); the arms come back as deliveries
 * from the giver's stores, for engine/arsenal.ts to route and hand over. All
 * aid to one receiver stays within AID_CAP of its output. Mutates `next`.
 */
export function sendAid(next: GameState, years: number): Delivery[] {
  const lines = aidLines(next).filter((a) => !why(next, a));
  if (!lines.length || years <= 0) return [];
  const load = new Map<string, number>();
  const cash = new Map<string, number>();
  for (const a of lines) {
    load.set(a.to, (load.get(a.to) ?? 0) + a.money + a.arms);
    cash.set(a.to, (cash.get(a.to) ?? 0) + a.money);
  }
  // Money pays the receiver's budget gap and no more: Ukraine's partners pledged their budget support against the
  // financing gap the IMF worked out for its Extended Fund Facility of March 2023, some USD 115 billion over four years
  // (IMF, press release of 31 March 2023). A receiver whose own taxes pay its budget piles no gifts up in its reserves.
  const gapOf = (tag: string) => {
    const b = next.countries[tag].economy!.budget;
    return Math.max(0, b.army + b.industry + b.social + b.other - b.revenue);
  };
  const out: Delivery[] = [];
  for (const a of lines) {
    const to = next.countries[a.to].economy!;
    // A body's line is paid by its members by the GNI key.
    const body = isBody(a) ? bodyOf(next, a.by) : undefined;
    const from = body ? undefined : next.countries[a.by].economy!;
    const total = load.get(a.to) ?? 0;
    const scale = total > 0 ? Math.min(1, (AID_CAP * to.gdp) / total) : 0;
    const owed = cash.get(a.to) ?? 0;
    const money = round3(a.money * scale * (owed * scale > 0 ? Math.min(1, gapOf(a.to) / (owed * scale)) : 0) * years);
    const arms = round3(a.arms * scale * years);
    if (money >= 0.001) {
      if (from) payOffBudget(from, money, years);
      else if (body) for (const [t, share] of payers(next, body)) payOffBudget(next.countries[t].economy!, money * share, years);
      to.reserves = round2(to.reserves + money);
      if (a.loan) {
        to.debt = round2(to.debt + money);
        to.foreignDebt = round2((to.foreignDebt ?? 0) + money);
        if (from) from.lent = { ...(from.lent ?? {}), [a.to]: round3((from.lent?.[a.to] ?? 0) + money) };
      }
    }
    if (arms >= 0.001) out.push({ from: a.by, to: a.to, money: arms, fromStock: true });
    a.sent = round3((a.sent ?? 0) + money + arms);
    if (body) continue;
    // A friend in need keeps being remembered, a little every year.
    // A point a turn at least; a turn shorter than a week, its part of a week's, a whole one by the dice (engine/turnTime.ts).
    remember(next, a.to, a.by, "aided", roundTurn(Math.max(turnFloor(1, years), 4 * years), years, roll(next.seed ?? next.id, next.turn, `aid:remember:${a.by}:${a.to}`)), next.date, false);
  }
  return out;
}

// ---------------------------------------------------------------------------
// The computer governments

/**
 * The world's aid after a turn: lines whose war is over or whose giver turned
 * end; computer governments drop theirs when trouble at home or a cooled tie
 * turn them away, or when they are broke; and they begin new ones for the
 * countries at war they stand by. Mutates `next`.
 */
export function reviewAid(next: GameState, ctx: { turn: number; to: string; years: number; power: Map<string, number>; incomes?: Map<string, number> }, applied: AppliedChange[]): void {
  // A partner that defaults on what it was lent burns its lenders.
  for (const c of Object.values(next.countries)) {
    const e = c.economy;
    if (!e?.lent || e.burnt) continue;
    const by = Object.keys(e.lent).sort().find((t) => next.countries[t]?.economy?.defaulted);
    if (by) e.burnt = next.countries[by].economy!.defaulted!;
  }
  const dice = (key: string) => roll(next.seed ?? next.id, ctx.turn, key);
  const chance = (rate: number) => 1 - Math.exp(-Math.max(0, rate) * ctx.years);
  const great = greatPowers(ctx.power);

  // Lines that can no longer stand, and computer governments' second thoughts.
  for (const a of [...aidLines(next)]) {
    const gone = why(next, a);
    if (gone) {
      endAid(next, a, gone, applied);
      continue;
    }
    if (a.by === next.player || isBody(a)) continue;
    const e = next.countries[a.by].economy!;
    if (e.reserves <= 0 && e.debt > 1.5 * e.gdp) {
      endAid(next, a, "broke", applied);
      continue;
    }
    const { stake } = aidStake(next, great, a.by, a.to, a.against);
    const firm = stake + (a.origin === "case" ? 0.3 : 0);
    const trouble = homeFront(next, a.by).trouble;
    const rate = (trouble >= 0.4 ? 0.6 * trouble : 0) + (firm < 0.25 ? 0.6 : 0) + (yearsBetween(a.since, ctx.to) >= 1 && willOf(next, a.by) < 0.3 ? 0.3 : 0);
    if (rate > 0 && dice(`aid:end:${a.by}:${a.to}`) < chance(rate)) endAid(next, a, "politics", applied);
  }

  // New lines: for every country at war, the governments that stand by it.
  const given = new Map<string, number>();
  for (const a of aidLines(next)) {
    if (a.by === next.player || isBody(a)) continue;
    given.set(a.by, (given.get(a.by) ?? 0) + 1);
  }
  const era = ERA[next.scenarioId] ?? 1;
  const givers = Object.keys(next.countries)
    // Every government with a course, however small: what it gives follows its output (AID_SHARE), and a line under ten
    // million a year is not begun (below).
    .filter((g) => g !== next.player && next.countries[g].course && (canGive(next, g) || isNeutral(next, g)))
    // The strongest first: what a receiver can take in (AID_CAP) goes to them before the smaller.
    .sort((a, b) => (ctx.power.get(b) ?? 0) - (ctx.power.get(a) ?? 0) || a.localeCompare(b));
  for (const w of [...live(next)].sort((a, b) => a.id.localeCompare(b.id))) {
    if (civil(next, w.id)) continue;
    for (const to of [...w.attackers, ...w.defenders].sort()) {
      const receiver = next.countries[to];
      // A receiver with its lines full still borrows from its partners (below).
      if (!receiver?.economy || receiver.dormant) continue;
      const against = [...enemiesIn(w, to)].sort((a, b) => (next.countries[b]?.economy?.gdp ?? 0) - (next.countries[a]?.economy?.gdp ?? 0) || a.localeCompare(b))[0];
      if (!against) continue;
      for (const g of givers) {
        if (g === to || g === against || !canGive(next, g, against)) continue;
        // A partner – fighting the same enemy, in this war or one of its own – lends past the lines it gives, and turns a
        // gift it gives a partner into a loan (WAR_LOAN).
        const poorer = ctx.incomes ? (ctx.incomes.get(to) ?? 0) < (ctx.incomes.get(g) ?? 0) : false;
        const partner = (Boolean(sideIn(w, g)) || live(next).some((x) => enemiesIn(x, g).includes(against))) && poorer && !burnt(next, g);
        const had = aidLines(next).find((a) => a.by === g && a.to === to);
        // A giver's cap counts lines, not what is in them: a line already there may grow past it. A receiver takes every
        // giver – the Tracker follows 41 of Ukraine's – and what comes past what it can take in (AID_CAP) is scaled down for all of
        // them alike as it is sent (sendAid).
        if (!partner && !had && (given.get(g) ?? 0) >= MAX_GIVEN) continue;
        // A case's line of arms alone (engine/aggression.ts) grows into the government's own line of money and arms once.
        if (had && (had.loan || (!partner && !(had.origin === "case" && had.money === 0)))) continue;
        // Not one who fights the receiver or is bound to its enemy; one who fights beside it lends only to a smaller partner.
        if ((!partner && enemiesIn(w, g).length) || warBetween(next, g, to) || allied(next, g, against)) continue;
        const own = next.countries[g].economy!;
        // A smaller economy gives too, by its share of its own (Estonia's was a sixth of Ukraine's: AID_FRONT).
        if (partner ? own.gdp < receiver.economy.gdp : sideIn(w, g) && own.gdp < 2 * receiver.economy.gdp) continue;
        // A smaller government with a war of its own keeps what it has for it.
        if (!great.has(g) && !sideIn(w, g) && live(next).some((x) => sideIn(x, g) && !civil(next, x.id))) continue;
        const { stake, origin } = aidStake(next, great, g, to, against);
        if (stake < MIN_STAKE) continue;
        const will = willOf(next, g);
        // A year's odds: an ally or a close friend with its will intact gives within months (America to Ukraine within days), a lukewarm one within a year or two.
        const rate = era * (0.3 + 4 * stake * will) * (1 - 0.6 * homeFront(next, g).trouble);
        // An ally or a guardian with its will intact does not wait for the year's odds: in a turn or two, however short the turns
        // (the Soviet airlift to Egypt and Syria began on the fourth day of the October war, the American one to Israel on the ninth –
        // by a week's odds of the year's rate, a war of three weeks ended before either).
        const atOnce = stake >= 0.9 && will >= 0.6 ? 0.6 * era : 0;
        if (dice(`aid:open:${g}:${to}:${w.id}`) >= Math.max(chance(rate), turnChance(atOnce, ctx.years))) continue;
        const warDeficit = Math.max(0, receiver.economy.budget.army - armyNormOf(receiver.economy, next.scenarioId, to) * receiver.economy.gdp);
        const size = partner ? Math.min(WAR_LOAN * stake * will * own.gdp, LOAN_OF_DEFICIT * warDeficit) : (AID_SHARE * Math.min(1, stake) + AID_FRONT * frontOf(next, g, against)) * will * wealthOf(ctx.incomes, great, g) * own.gdp;
        // Less than ten million a year is a gesture, not a line.
        if (size < 0.01) continue;
        const line = beginAid(next, { by: g, to, against, war: w.id, ...(partner ? { money: size, arms: had?.arms ?? 0, loan: true } : { money: size * (1 - ARMS_SHARE), arms: armsBarred(next, g, against) ? 0 : Math.max(had?.arms ?? 0, size * ARMS_SHARE) }), origin }, applied, ctx);
        if (!line) continue;
        if (!had) given.set(g, (given.get(g) ?? 0) + 1);
      }
    }
  }

  // The bodies: budget support to a country attacked where their members' vote carries, lent at the same odds and share of
  // their output as a government's (AID_SHARE), in money alone; a line ends when the vote no longer carries.
  for (const id of BODIES) {
    const body = bodyOf(next, id);
    if (!body) continue;
    const people = new Map<string, number>();
    for (const r of Object.values(next.regions)) if (body.members.includes(r.owner)) people.set(r.owner, (people.get(r.owner) ?? 0) + peopleIn(r, undefined));
    for (const a of aidLines(next).filter((x) => x.by === id && isBody(x))) if (!bodyVote(next, great, body, a.to, a.against, people).carried) endAid(next, a, "politics", applied);
    const output = payers(next, body).reduce((sum, [t]) => sum + Math.max(0, next.countries[t].economy!.gdp), 0);
    for (const w of [...live(next)].sort((a, b) => a.id.localeCompare(b.id))) {
      if (civil(next, w.id)) continue;
      // Only for the side attacked: the union's budget does not pay for a member's ally's intervention abroad.
      for (const to of [...w.defenders].sort()) {
        const receiver = next.countries[to];
        if (!receiver?.economy || receiver.dormant || body.members.includes(to) || aidLines(next).some((x) => x.by === id && x.to === to)) continue;
        const against = [...enemiesIn(w, to)].sort((a, b) => (next.countries[b]?.economy?.gdp ?? 0) - (next.countries[a]?.economy?.gdp ?? 0) || a.localeCompare(b))[0];
        if (!against || body.members.includes(against)) continue;
        const vote = bodyVote(next, great, body, to, against, people);
        if (!vote.carried) continue;
        if (dice(`aid:open:${id}:${to}:${w.id}`) >= chance(era * (0.3 + 4 * vote.stake * vote.will))) continue;
        const size = AID_SHARE * vote.stake * vote.will * output;
        if (size < 0.01) continue;
        beginAid(next, { by: id, to, against, war: w.id, money: size, arms: 0, loan: true, origin: "body" }, applied, ctx);
      }
    }
  }
}

/**
 * The lines of a save from before them (step 55): the arms each giver of an
 * open aggression case sent its victim from its stores, at the share of its
 * GDP the case's gravity gave, split between the victims it armed.
 */
export function aidFromCases(state: GameState): Aid[] {
  const open = (state.aggressions ?? []).filter((c) => !c.closed && c.aid?.length && warBetween(state, c.by, c.against));
  const load = new Map<string, number>();
  for (const c of open) for (const g of c.aid!) load.set(g, (load.get(g) ?? 0) + 1);
  const out: Aid[] = [];
  for (const c of open) {
    for (const g of c.aid!) {
      const e = state.countries[g]?.economy;
      if (!e || g === c.against || warBetween(state, g, c.against) || out.some((a) => a.by === g && a.to === c.against)) continue;
      const war = warBetween(state, c.by, c.against)!;
      out.push({ id: `a${state.turn}-${g}-${c.against}`, by: g, to: c.against, against: c.by, war: war.id, money: 0, arms: round3((AID_SHARE * e.gdp * Math.min(1.5, c.weight)) / (load.get(g) ?? 1)), since: c.date, origin: "case", case: c.id });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// For the game master

/**
 * The aid that flows for the game master, in one line: the largest lines,
 * the player's own first, with what each sends a year. Already decided and
 * applied every turn.
 */
export function describeAid(state: GameState, name: (tag: string) => string, money: (bn: number) => string): string[] {
  const lines = [...aidLines(state)].sort((a, b) => Number(b.by === state.player || b.to === state.player) - Number(a.by === state.player || a.to === state.player) || b.money + b.arms - (a.money + a.arms));
  if (!lines.length) return [];
  const shown = lines.slice(0, 12).map((a) => {
    const what = [a.arms > 0 ? `${money(a.arms)} a year in arms` : "", a.money > 0 ? `${money(a.money)} a year in money` : ""].filter(Boolean).join(" and ");
    const by = isBody(a) ? `${en(bodyOf(state, a.by)?.name ?? a.by)} (budget support by its members' vote)` : name(a.by);
    return `${by} [${a.by}] → ${name(a.to)} [${a.to}] against ${name(a.against)}: ${what} (since ${a.since}${a.by === state.player ? ", the player's order" : ""})`;
  });
  const more = lines.length > shown.length ? ` +${lines.length - shown.length} smaller` : "";
  return [`AID TO COUNTRIES AT WAR (the engine sends it every turn – money into the receiver's reserves, arms from the giver's stores; tell it where it matters, put none of it in your answer except the player's own orders in "aid"): ${shown.join("; ")}${more}`];
}
