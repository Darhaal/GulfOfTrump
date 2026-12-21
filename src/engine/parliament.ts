import { z } from "zod";
import { addDays, yearOf } from "./calendar";
import { fixed, roll } from "./dice";
import { closedKind, executiveAt, houseKindAt, houseTermOf, houseVoteAfter, houseVoteOnRecord, knownSystem, nextHouseKind, presidentTerm, shareOut, underPresident, votesWithPresident } from "./elections";
import { governs } from "./figures";
import { LAW_IDS, LAWS, type LawId, type Laws } from "./laws";
import { loyaltyOf } from "./politics";
import { movementParty, regimeNow } from "./role";
import { REGIMES } from "./scenarios/regimes";
import type { GameState, Motion, MotionKind, Parliament, Party, Politics, RegimeKind, Session, SessionLine, SessionVote } from "./types";
import { clamp } from "./num";

/**
 * Parliament sitting on a motion the player brings: a change of one law, a
 * bill or a constitutional amendment in the player's words, a vote of
 * confidence, an early election, putting an election off, or a state of
 * emergency. Members of the parties speak in character and the player
 * answers them; the model proposes how each speech moved the parties, and
 * the engine decides: where each party starts from its place in the
 * government and its ideas, how far speeches can move it, and the vote,
 * seat by seat, with seeded dice for the waverers. What a passed motion
 * changes takes effect at once; the next turn's game master is told.
 *
 * A player who leads the opposition brings motions from its benches, as far
 * as its party holds seats: a bill, a change of a law, a motion of no
 * confidence or an early election. The house then leans the other way: the
 * government's parties against, the other opposition for, by their ideas.
 */

/** The most one reply can move a party, and all the speeches of a sitting together. */
export const SWAY_STEP = 0.15;
export const SWAY_LIMIT = 0.35;

/** A party whose lean is beyond this votes as one; nearer the middle its members split. */
export const WHIP = 0.25;

/** How many sittings a save keeps. */
export const KEEP_SESSIONS = 8;

/** The motions an opposition party can bring: on "confidence" it is a motion of no confidence. */
export const OPPOSITION_MOTIONS: MotionKind[] = ["bill", "law", "confidence", "election"];

type MotionState = Pick<GameState, "politics" | "scenarioId" | "player"> & Partial<Pick<GameState, "role" | "defeat">>;

/** Whether the player's opposition can bring motions: its party is listed and holds seats in a parliament that sits. */
export const opposesInHouse = (state: MotionState): boolean =>
  state.role?.kind === "opposition" && Boolean(state.politics?.parliament) && (movementParty({ politics: state.politics, role: state.role })?.seats ?? 0) > 0;

/** The motions that need two thirds of the seats; the rest a simple majority. */
const TWO_THIRDS: MotionKind[] = ["constitution", "postpone"];

export const seatsNeeded = (kind: MotionKind, total: number) => (TWO_THIRDS.includes(kind) ? Math.ceil((total * 2) / 3) : Math.floor(total / 2) + 1);


/**
 * How the player's state is governed: engine/role.ts regimeNow – the regime the
 * game master described, else the date's table, and a coup's or a revolution's
 * rule while the old description stands.
 */
export function regimeKindOf(state: Pick<GameState, "politics" | "scenarioId" | "player"> & { defeat?: GameState["defeat"] }): RegimeKind {
  return regimeNow(state);
}

/**
 * Whether the player's state holds elections a government can lose or
 * stage: not under one party, a junta or a dictator, nor with elections
 * suspended by law.
 */
export function holdsElections(state: Pick<GameState, "politics" | "scenarioId" | "player"> & { defeat?: GameState["defeat"] }): boolean {
  if (state.politics?.laws?.elections === "suspended") return false;
  const kind = regimeKindOf(state);
  return kind === "democracy" || kind === "limited";
}

/** The date some years later, to the day (as engine/abroad.ts counts a term). */
const addYears = (date: string, years: number): string => addDays(date, Math.round(years * 365.25));

/** A house's size where nothing remembers it: a save from before a dissolution kept the seats, with no sitting on record. */
const DEFAULT_SEATS = 300;

/** What seating a house needs of the game: how the country is governed, which country and year it is, and the game's dice. */
export interface Seating {
  regime: RegimeKind;
  tag: string;
  year: number;
  seed: string;
}
type SeatedState = Pick<GameState, "politics" | "scenarioId" | "player" | "date" | "id"> & Partial<Pick<GameState, "seed" | "defeat">>;
export const seatingOf = (state: SeatedState): Seating => ({ regime: regimeNow(state), tag: state.player, year: yearOf(state.date), seed: state.seed ?? state.id });

const inBloc = (p: Pick<Party, "status">) => p.status === "ruling" || p.status === "coalition";

/**
 * A house with nobody in it is seated by the engine. The game master names a
 * parliament and leaves its benches empty where the chamber had no party
 * groups to count (the Supreme Soviet of 1991), and then every vote is all
 * abstentions. The seats follow how the house is chosen (engine/elections.ts):
 * all of them to the ruling bloc in a house of one list or of the rulers'
 * pick, district by district or by lists where a vote decides, from the
 * parties' support as an election without a swing would give them. Outlawed
 * parties sit nowhere. A house any party sits in is left as it is.
 */
export function seatHouse(politics: Politics, ctx: Seating): Politics {
  const house = politics.parliament;
  if (!house || house.seats < 1 || politics.parties.some((p) => (p.seats ?? 0) > 0)) return politics;
  const kind = house.system ?? houseKindAt(ctx.tag, ctx.year, ctx.regime);
  const standing = politics.parties.filter((p) => p.status !== "banned" && p.status !== "underground" && p.support > 0);
  const won = shareOut(
    kind,
    house,
    standing.map((p) => ({ id: p.id, share: p.support, bloc: inBloc(p) })),
    { seed: ctx.seed, managed: ctx.regime === "limited" || politics.laws?.elections === "managed" },
  );
  const parliament = house.system ? house : { ...house, system: kind };
  if (![...won.values()].some((n) => n > 0)) return parliament === house ? politics : { ...politics, parliament };
  return { ...politics, parliament, parties: politics.parties.map((p) => ({ ...p, seats: won.get(p.id) ?? 0 })) };
}

/** The next presidential election by the date's table (engine/scenarios/regimes.ts): the country's listed day, moved on by its term until it lies ahead. */
function presidentialDay(era: GameState["scenarioId"], tag: string, after: string): string | undefined {
  const listed = REGIMES[era]?.elections[tag];
  if (!listed) return undefined;
  let at = listed[0];
  while (at <= after) at = houseVoteAfter(tag, at, listed[1], "president");
  return at;
}

/** A presidential republic with no day for its president's election gets one: the table's, else the house's, else a term on. */
function withPresidentialDay(politics: Politics, state: SeatedState): Politics {
  if (politics.executive !== "presidential" || (politics.nextPresidential && politics.nextPresidential > state.date)) return politics;
  const day = presidentialDay(state.scenarioId, state.player, state.date) ?? (politics.nextElection && politics.nextElection > state.date ? politics.nextElection : houseVoteAfter(state.player, state.date, presidentTerm(state.player, yearOf(state.date)), "president"));
  return { ...politics, nextPresidential: day };
}

/**
 * A state that votes with no day for its house's next election gets one, as a democracy always has by its constitution,
 * whatever the game master left out: a term after the last vote – the game's, else the start date's record of the house's
 * (scenarios/houseVotes.ts) – or the day after `after` where that has passed; with no
 * vote on record, on the president's calendar where the house is elected on his day, else, under a parliament, on the
 * date's table (engine/scenarios/regimes.ts – a president's elsewhere), else a day somewhere in the term by the game's
 * dice. The term is the house's as elected on the year (engine/elections.ts houseTermOf), stepped by houseVoteAfter. A day
 * that stands – even one past, kept to be asked again – is left as it is, as are politics that hold no vote.
 */
export function withElectionDay(politics: Politics, state: SeatedState, after: string = state.date): Politics {
  const now = { ...state, politics };
  if (politics.nextElection || !holdsElections(now)) return politics;
  // The game master may describe the parties before the regime: the table says who heads the executive then.
  const presidential = underPresident(politics.executive, state.player, yearOf(after), regimeNow(now));
  const termOn = (date: string) => houseTermOf(state.player, yearOf(date), regimeNow(now), { era: state.scenarioId, presidential });
  // With no vote of its own on record, the house's last before the start by the date's record (scenarios/houseVotes.ts),
  // or its next where a term after that would not find it.
  const recorded = politics.lastElection?.date ? undefined : houseVoteOnRecord(state.scenarioId, state.player);
  // Kept by a law with no end: suspended by law until the player lifts it, then a term from its last vote, overdue.
  if (recorded?.suspended && !politics.laws?.elections) return { ...politics, laws: { ...politics.laws, elections: "suspended" } };
  if (recorded?.next && recorded.next > after) return { ...politics, nextElection: recorded.next };
  const last = politics.lastElection?.date ?? recorded?.last;
  if (last) {
    const due = houseVoteAfter(state.player, last, termOn(last));
    return { ...politics, nextElection: due > after ? due : addDays(after, 1) };
  }
  const term = termOn(after);
  const listed = presidential ? undefined : REGIMES[state.scenarioId]?.elections[state.player];
  const withPresident = presidential && politics.nextPresidential && votesWithPresident(state.player, yearOf(after)) ? politics.nextPresidential : undefined;
  let at = withPresident ?? listed?.[0] ?? addYears(state.date, Math.max(0.5, fixed(`house-vote:${state.seed ?? state.id}:${state.player}`) * term));
  while (houseVoteAfter(state.player, at, -term) > after) at = houseVoteAfter(state.player, at, -term);
  while (at <= after) at = houseVoteAfter(state.player, at, term);
  return { ...politics, nextElection: at };
}

/** The latest day the house's next election can fall without a law that suspends it: a term after its last vote (or after `from`), the day after `from` once that has passed. */
export function electionDeadline(politics: Politics, state: SeatedState, from: string = state.date): string {
  const now = { ...state, politics };
  const recorded = politics.lastElection?.date ? undefined : houseVoteOnRecord(state.scenarioId, state.player);
  const base = politics.lastElection?.date ?? recorded?.last ?? from;
  const regime = regimeNow(now);
  const presidential = underPresident(politics.executive, state.player, yearOf(base), regime);
  const term = houseVoteAfter(state.player, base, houseTermOf(state.player, yearOf(base), regime, { era: state.scenarioId, presidential }));
  const end = recorded?.next && recorded.next > term ? recorded.next : term;
  return end > from ? end : addDays(from, 1);
}

/**
 * The politics as the game master first described them, set to how the
 * country votes: the engine's table by country and year comes before the
 * game master's word on how the house is chosen and on who heads the
 * executive, and the regime before both – a ruling party's house is of one
 * list whatever was said. The game master's word stands where the table
 * knows nothing. Then the empty house is seated.
 */
export function electoralAtStart<T extends SeatedState>(state: T): T {
  const politics = state.politics;
  if (!politics) return state;
  const ctx = seatingOf(state);
  const open = ctx.regime === "democracy" || ctx.regime === "limited";
  const house = politics.parliament;
  const system = house ? (knownSystem(ctx.tag, ctx.year) ? houseKindAt(ctx.tag, ctx.year, ctx.regime) : (closedKind(ctx.regime) ?? house.system ?? houseKindAt(ctx.tag, ctx.year, ctx.regime))) : undefined;
  // A country the table knows is as the table has it; the game master's "presidential" stands only for one it does not.
  const presidential = open && (executiveAt(ctx.tag, ctx.year, ctx.regime) === "presidential" || (!knownSystem(ctx.tag, ctx.year) && politics.executive === "presidential"));
  const next: Politics = { ...politics, ...(house && system ? { parliament: { ...house, system } } : {}), executive: presidential ? "presidential" : "parliamentary" };
  if (!presidential) delete next.nextPresidential;
  // A house a law in force kept with no end (scenarios/houseVotes.ts): elections suspended by law, over the game master's account.
  if (!politics.lastElection && houseVoteOnRecord(state.scenarioId, state.player)?.suspended) {
    next.laws = { ...next.laws, elections: "suspended" };
    delete next.nextElection;
  }
  // A day for the house's election, the start date's own still to come, and none further off than its term allows.
  let dated = withElectionDay(withPresidentialDay(next, state), state, addDays(state.date, -1));
  if (dated.nextElection && holdsElections({ ...state, politics: dated }) && dated.nextElection > electionDeadline(dated, state)) dated = { ...dated, nextElection: electionDeadline(dated, state) };
  return { ...state, politics: seatHouse(dated, ctx) };
}

/**
 * A save from before the game kept how a country votes is given it on load:
 * how its house was filled and who heads its executive, by the table, and a
 * day for the president's election; and a house with nobody in it is seated.
 * What play has set since stays as it is.
 */
export function settleElectoral<T extends SeatedState>(state: T): T {
  const politics = state.politics;
  if (!politics || !politics.parties.length) return state;
  const ctx = seatingOf(state);
  let next = politics;
  if (next.parliament && !next.parliament.system) next = { ...next, parliament: { ...next.parliament, system: houseKindAt(ctx.tag, ctx.year, ctx.regime) } };
  if (!next.executive && executiveAt(ctx.tag, ctx.year, ctx.regime) === "presidential") next = { ...next, executive: "presidential" };
  next = seatHouse(withElectionDay(withPresidentialDay(next, state), state), ctx);
  return next === politics ? state : { ...state, politics: next };
}

/** Whether the player can call a parliament: they govern, the country's politics are described, and no house sits. */
export const canSummon = (state: Pick<GameState, "politics" | "role">): boolean => governs(state) && Boolean(state.politics?.parties.length) && !state.politics?.parliament;

/**
 * The player calls a parliament where none sits. A dissolved house comes back
 * under its name and at its size; where none was ever described, a new one
 * under `name`. It is filled as the regime now fills a house (engine/elections.ts
 * nextHouseKind): from the ruling bloc alone under one party or a ruler's
 * pick, and where a vote decides as an election by the country's system
 * would, from the parties' support. The next turn's game master is told
 * (engine/politics.ts describePolitics) and shows how the country takes it.
 */
export function summonParliament(state: GameState, name: string, now = new Date()): GameState {
  const politics = state.politics;
  if (!politics || !canSummon(state)) return state;
  const gone = politics.parliamentGone;
  const last = [...(politics.sessions ?? [])].reverse().find((s) => s.vote)?.vote;
  const seats = gone?.seats ?? (last ? last.for + last.against + last.abstain : DEFAULT_SEATS);
  const ctx = seatingOf(state);
  const system = nextHouseKind({ system: gone?.system }, ctx.tag, ctx.year, ctx.regime);
  const house: Parliament = { name: gone?.name ?? (name.trim().slice(0, 120) || "Parliament"), seats, ...(gone?.threshold !== undefined ? { threshold: gone.threshold } : {}), system, summoned: state.date };
  const next: Politics = { ...politics, parliament: house, parties: politics.parties.map((p) => ({ ...p })) };
  delete next.parliamentGone;
  for (const p of next.parties) delete p.seats;
  return { ...state, politics: seatHouse(next, ctx), updatedAt: now.toISOString() };
}

/** A minister who governs politics (the interior) brings only bills and laws; the motions of state are the leader's, put to him as a proposal (engine/remit.ts). */
export const MINISTER_MOTIONS: MotionKind[] = ["bill", "law"];

/**
 * The motions the player can bring now: none without a parliament that sits,
 * no elections where there are none. A bill first – what a parliament sits
 * for most and the form's first choice – then the other laws, the motions of
 * government and the elections, the state of emergency last.
 */
export function availableMotions(state: MotionState): MotionKind[] {
  if (!state.politics?.parliament) return [];
  const elections = holdsElections(state);
  const role = state.role?.kind;
  const kinds: readonly MotionKind[] =
    role === "opposition" ? (opposesInHouse(state) ? OPPOSITION_MOTIONS : []) : role === "minister" || role === "general" ? MINISTER_MOTIONS : ["bill", "law", "constitution", "confidence", "election", "postpone", "emergency"];
  return kinds.filter((k) => (k === "election" || k === "postpone" ? elections : true));
}

/** Which way a law's change leans on the parties' three axes: +1 toward the closed end of its options. */
const LAW_AXIS: Partial<Record<LawId, { axis: "economy" | "freedom" | "nation"; closed: 1 | -1 }>> = {
  // Closing the press, the streets, the vote, the borders or rule itself is what authoritarians want.
  press: { axis: "freedom", closed: -1 },
  assembly: { axis: "freedom", closed: -1 },
  elections: { axis: "freedom", closed: -1 },
  exit: { axis: "freedom", closed: -1 },
  martial: { axis: "freedom", closed: -1 },
  deathPenalty: { axis: "freedom", closed: -1 },
  // A planned economy is what the left wants.
  economy: { axis: "economy", closed: -1 },
  // Universal service and one state language are what nationalists want.
  conscription: { axis: "nation", closed: 1 },
  language: { axis: "nation", closed: -1 },
};

/** Whether a motion moves a law toward the closed end of its options (+1), the open end (-1), or neither. */
function lawDirection(motion: Motion, laws: Laws | undefined): { axis: "economy" | "freedom" | "nation"; sign: number } | null {
  const law = (motion.kind === "emergency" ? "martial" : motion.law) as LawId | undefined;
  const option = motion.kind === "emergency" ? "emergency" : motion.option;
  if (!law || !option || !LAW_AXIS[law]) return null;
  const options = LAWS[law] as readonly string[];
  const from = options.indexOf((laws?.[law] as string | undefined) ?? options[0]);
  const to = options.indexOf(option);
  if (to < 0 || to === from) return null;
  const { axis, closed } = LAW_AXIS[law]!;
  return { axis, sign: Math.sign(to - from) * closed };
}

/**
 * Where a party starts on a motion, -1 (against) to 1 (for): the
 * government's parties back the government, the opposition opposes it, and
 * a party's ideas pull it toward a law that goes their way. Calling an
 * election early is what an opposition wants; putting one off is what it
 * fights.
 */
export function baseLean(party: Party, motion: Motion, laws: Laws | undefined): number {
  if (motion.by === "opposition") return oppositionLean(party, motion, laws);
  const side = party.status === "ruling" ? 0.7 : party.status === "coalition" ? 0.4 : -0.35;
  let lean = side;
  if (motion.kind === "confidence") lean = party.status === "ruling" ? 0.9 : party.status === "coalition" ? 0.5 : -0.6;
  if (motion.kind === "election") lean = party.status === "ruling" ? 0.4 : party.status === "coalition" ? 0.1 : 0.5;
  if (motion.kind === "postpone") lean = party.status === "ruling" ? 0.6 : party.status === "coalition" ? 0.1 : -0.8;
  const direction = lawDirection(motion, laws);
  if (direction) lean += (direction.sign * party.stance[direction.axis]) / 10 * 0.5;
  return clamp(lean, -1, 1);
}

/**
 * Where a party starts on a motion the opposition brought: the party that
 * brought it is for, the government's parties against (on no confidence,
 * firmly), the rest of the opposition inclined to it, and ideas pull as on
 * any law.
 */
function oppositionLean(party: Party, motion: Motion, laws: Laws | undefined): number {
  if (party.id === motion.party) return 1;
  const gov = party.status === "ruling" ? -0.7 : party.status === "coalition" ? -0.4 : 0.2;
  let lean = gov;
  if (motion.kind === "confidence") lean = party.status === "ruling" ? -0.9 : party.status === "coalition" ? -0.5 : 0.45;
  if (motion.kind === "election") lean = party.status === "ruling" ? -0.3 : party.status === "coalition" ? -0.1 : 0.5;
  const direction = lawDirection(motion, laws);
  if (direction) lean += (direction.sign * party.stance[direction.axis]) / 10 * 0.5;
  return clamp(lean, -1, 1);
}

/** A party's lean now: where it started and how far the speeches moved it. */
export const leanOf = (party: Party, session: Pick<Session, "motion" | "sway">, laws: Laws | undefined) => clamp(baseLean(party, session.motion, laws) + (session.sway[party.id] ?? 0), -1, 1);

/** The share of a party's members who vote for, against and abstain, by its lean: whole parties beyond the whip, a split between. */
function split(lean: number): { for: number; against: number; abstain: number } {
  if (lean >= WHIP) return { for: 1, against: 0, abstain: 0 };
  if (lean <= -WHIP) return { for: 0, against: 1, abstain: 0 };
  const abstain = 0.15 * (1 - Math.abs(lean) / WHIP);
  const forShare = ((lean + WHIP) / (2 * WHIP)) * (1 - abstain);
  return { for: forShare, against: 1 - abstain - forShare, abstain };
}

/** The elites' loyalty at which the members of a house of one list or of the rulers' pick vote their own minds, and at which they vote as one. */
const BLOC_FREE = 20;
const BLOC_LOYAL = 65;

/**
 * How far the ruling bloc's members in a house that was not elected in a
 * contest do as they are told, 0–1: such a house is the elites, and votes as
 * one while they are loyal. With their loyalty gone (the Supreme Soviet of
 * 1991) its members vote as an opposition of the same ideas would. 1 in an
 * elected house: there the parties' whips hold.
 */
export function houseDiscipline(politics: Pick<Politics, "parliament" | "loyalty" | "unrest">): number {
  const kind = politics.parliament?.system;
  if (kind !== "single" && kind !== "appointed") return 1;
  return clamp((loyaltyOf(politics).elites - BLOC_FREE) / (BLOC_LOYAL - BLOC_FREE), 0, 1);
}

type Shares = { for: number; against: number; abstain: number };
type VotingPolitics = Pick<Politics, "parties" | "parliament" | "laws" | "loyalty" | "unrest">;

/** How a party's members split on the motion: by its lean, and in a house that was not elected the bloc's by its discipline. */
function membersSplit(politics: VotingPolitics, party: Party, session: Pick<Session, "motion" | "sway">): { shares: Shares; whole: boolean } {
  const lean = leanOf(party, session, politics.laws);
  const told = split(lean);
  const discipline = inBloc(party) ? houseDiscipline(politics) : 1;
  if (discipline >= 1) return { shares: told, whole: Math.abs(lean) >= WHIP };
  const free = split(leanOf({ ...party, status: "opposition" }, session, politics.laws));
  const mix = (k: keyof Shares) => discipline * told[k] + (1 - discipline) * free[k];
  return { shares: { for: mix("for"), against: mix("against"), abstain: mix("abstain") }, whole: false };
}

/** The members of no party in a house of one list or of the rulers' pick: the rulers' own people, who vote as their bloc does. None elsewhere – there the seats of no party abstain. */
function unaffiliated(politics: VotingPolitics, session: Pick<Session, "motion" | "sway">, seats: number): Shares | null {
  const kind = politics.parliament?.system;
  if (seats <= 0 || (kind !== "single" && kind !== "appointed")) return null;
  const like = politics.parties.find((p) => p.status === "ruling");
  const stand: Party = { id: "", name: "", ideology: "", support: 0, status: "ruling", stance: like?.stance ?? { economy: 0, freedom: 0, nation: 0 } };
  return membersSplit(politics, stand, session).shares;
}

/** What the house would vote if it voted now, without the dice: for the panel's forecast. */
export function forecast(politics: VotingPolitics, session: Pick<Session, "motion" | "sway">): SessionVote | null {
  const house = politics.parliament;
  if (!house) return null;
  const parties = politics.parties
    .filter((p) => (p.seats ?? 0) > 0)
    .map((p) => {
      const s = membersSplit(politics, p, session).shares;
      const seats = p.seats ?? 0;
      const yes = Math.round(seats * s.for);
      const no = clamp(Math.round(seats * s.against), 0, seats - yes);
      return { party: p.id, for: yes, against: no, abstain: seats - yes - no };
    });
  const counted = parties.reduce((n, p) => n + p.for + p.against + p.abstain, 0);
  const rest = Math.max(0, house.seats - counted);
  const own = unaffiliated(politics, session, rest);
  const yes = own ? Math.round(rest * own.for) : 0;
  const no = own ? clamp(Math.round(rest * own.against), 0, rest - yes) : 0;
  return {
    for: parties.reduce((n, p) => n + p.for, 0) + yes,
    against: parties.reduce((n, p) => n + p.against, 0) + no,
    abstain: parties.reduce((n, p) => n + p.abstain, 0) + rest - yes - no,
    need: seatsNeeded(session.motion.kind, house.seats),
    parties,
  };
}

/** A motion as the player brings it, checked: its kind allowed, its law and option real and a change, its words short. */
export function checkMotion(state: MotionState, motion: Motion): Motion | null {
  if (!availableMotions(state).includes(motion.kind)) return null;
  const text = motion.text.trim().slice(0, 600);
  // An opposition's motion carries its party, so the house knows whose it is.
  const own = state.role?.kind === "opposition" ? movementParty({ politics: state.politics, role: state.role }) : undefined;
  const by = own ? { by: "opposition" as const, party: own.id } : {};
  if (motion.kind === "law") {
    if (!motion.law || !LAW_IDS.includes(motion.law as LawId)) return null;
    const options = LAWS[motion.law as LawId] as readonly string[];
    if (!motion.option || !options.includes(motion.option)) return null;
    if (state.politics?.laws?.[motion.law as LawId] === motion.option) return null;
    return { kind: "law", text, law: motion.law, option: motion.option, ...by };
  }
  if ((motion.kind === "bill" || motion.kind === "constitution") && text.length < 3) return null;
  if (motion.kind === "emergency" && (state.politics?.laws?.martial === "emergency" || state.politics?.laws?.martial === "martial")) return null;
  return { kind: motion.kind, text, ...by };
}

/** The sitting under way, if there is one: a parliament sits on one motion at a time. */
export const openSession = (politics: Pick<Politics, "sessions"> | undefined) => politics?.sessions?.find((s) => s.status === "open");

/** The player opens a sitting on a motion. Returns the state unchanged when the motion cannot be brought or a sitting is under way. */
export function convene(state: GameState, motion: Motion, now = new Date()): { state: GameState; session: Session | null } {
  // Nobody votes in an empty house: one from a save of before the engine seated them is seated as the sitting opens.
  const politics = state.politics && seatHouse(state.politics, seatingOf(state));
  const checked = politics && !openSession(politics) ? checkMotion(state, motion) : null;
  if (!politics || !checked) return { state, session: null };
  const session: Session = { id: `sess-${state.turn}-${(politics.sessions?.length ?? 0) + 1}-${now.getTime().toString(36)}`, motion: checked, transcript: [], sway: {}, status: "open", date: state.date, turn: state.turn };
  return { state: { ...state, politics: { ...politics, sessions: [...(politics.sessions ?? []), session].slice(-KEEP_SESSIONS) }, updatedAt: now.toISOString() }, session };
}

const shortText = z.string().trim().max(200);

/** The house's answer to a speech (or its opening): who spoke for which party, and how the player's words moved the parties. */
export const SessionTalkSchema = z.object({
  speeches: z
    .array(z.object({ party: shortText.default(""), speaker: shortText.default(""), text: z.string().trim().min(1).max(1500) }))
    .min(1)
    .max(4),
  sway: z
    .array(z.object({ party: shortText.min(1), shift: z.number().finite() }))
    .max(12)
    .catch([])
    .default([]),
});

export type SessionTalk = z.infer<typeof SessionTalkSchema>;

const findParty = (parties: Party[], key: string) => {
  const needle = key.trim().toLowerCase();
  return needle ? parties.find((p) => p.id === needle || p.name.trim().toLowerCase() === needle || p.short?.trim().toLowerCase() === needle) : undefined;
};

/**
 * The player's speech (none at the opening) and the house's answer join the
 * record. A speech moves a party at most SWAY_STEP, and all the speeches of
 * a sitting at most SWAY_LIMIT; only the player's words move anyone, and
 * only parties with seats.
 */
export function speakInSession(state: GameState, id: string, said: string | null, answer: SessionTalk, now = new Date()): GameState {
  const politics = state.politics;
  const session = politics?.sessions?.find((s) => s.id === id && s.status === "open");
  if (!politics || !session) return state;
  const lines: SessionLine[] = [];
  // The player speaks as the leader, or from the opposition benches as its leader.
  const speaker = session.motion.by === "opposition" ? (state.role?.person?.name ?? "") : (state.countries[state.player]?.leader?.split(";")[0].trim() ?? "");
  if (said?.trim()) lines.push({ speaker, ...(session.motion.party ? { party: session.motion.party } : {}), text: said.trim().slice(0, 2000), player: true });
  for (const s of answer.speeches) {
    const party = findParty(politics.parties, s.party);
    lines.push({ speaker: s.speaker, ...(party ? { party: party.id } : {}), text: s.text });
  }
  const sway = { ...session.sway };
  if (said?.trim()) {
    for (const s of answer.sway) {
      const party = findParty(politics.parties, s.party);
      if (!party || !(party.seats ?? 0)) continue;
      const step = clamp(s.shift, -1, 1) * SWAY_STEP;
      sway[party.id] = Math.round(clamp((sway[party.id] ?? 0) + step, -SWAY_LIMIT, SWAY_LIMIT) * 1000) / 1000;
    }
  }
  const next: Session = { ...session, transcript: [...session.transcript, ...lines].slice(-60), sway };
  return { ...state, politics: { ...politics, sessions: politics.sessions!.map((s) => (s.id === id ? next : s)) }, updatedAt: now.toISOString() };
}

/** A sitting never plays out without the player: the house votes only after the government has spoken in it. */
export const canVote = (session: Pick<Session, "status" | "transcript">) => session.status === "open" && session.transcript.some((l) => l.player);

/** A day so many days after another. */
function daysAfter(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * The house votes. Each party's members vote by its lean: as one beyond the
 * whip, split nearer the middle, where seeded dice move a few of the
 * waverers. In a house of one list or of the rulers' pick the bloc's members
 * follow by their discipline (houseDiscipline), its non-party members with
 * them; elsewhere the seats of no party abstain. A passed motion takes effect at
 * once: a law changes, an election is called or put off, emergency rule
 * begins; a lost vote of confidence stirs the country. The rest (a bill, an
 * amendment) the next turn's game master carries out. Until the government
 * has spoken in the sitting there is no vote (canVote).
 */
export function takeVote(state: GameState, id: string, now = new Date()): GameState {
  const politics = state.politics;
  const session = politics?.sessions?.find((s) => s.id === id && s.status === "open");
  const house = politics?.parliament;
  if (!politics || !session || !house || !canVote(session)) return state;
  const seed = state.seed ?? state.id;
  const parties = politics.parties
    .filter((p) => (p.seats ?? 0) > 0)
    .map((p) => {
      const seats = p.seats ?? 0;
      const { shares: s, whole } = membersSplit(politics, p, session);
      // The dice move up to a tenth of a split party's members either way.
      const wobble = whole ? 0 : (roll(seed, state.turn, `vote:${session.id}:${p.id}`) - 0.5) * 0.2;
      const yes = clamp(Math.round(seats * (s.for + wobble)), 0, seats);
      const abstain = clamp(Math.round(seats * s.abstain), 0, seats - yes);
      return { party: p.id, for: yes, against: seats - yes - abstain, abstain };
    });
  const counted = parties.reduce((n, p) => n + p.for + p.against + p.abstain, 0);
  const rest = Math.max(0, house.seats - counted);
  const own = unaffiliated(politics, session, rest);
  const ownYes = own ? clamp(Math.round(rest * (own.for + (roll(seed, state.turn, `vote:${session.id}:unaffiliated`) - 0.5) * 0.2)), 0, rest) : 0;
  const ownAbstain = own ? clamp(Math.round(rest * own.abstain), 0, rest - ownYes) : rest;
  const vote: SessionVote = {
    for: parties.reduce((n, p) => n + p.for, 0) + ownYes,
    against: parties.reduce((n, p) => n + p.against, 0) + (rest - ownYes - ownAbstain),
    abstain: parties.reduce((n, p) => n + p.abstain, 0) + ownAbstain,
    need: seatsNeeded(session.motion.kind, house.seats),
    parties,
  };
  const passed = vote.for >= vote.need;
  let next: Politics = { ...politics, sessions: politics.sessions!.map((s) => (s.id === id ? { ...s, status: passed ? ("passed" as const) : ("failed" as const), vote } : s)) };
  const m = session.motion;
  if (passed && m.kind === "law" && m.law && m.option) next = { ...next, laws: { ...(next.laws ?? {}), [m.law]: m.option } };
  if (passed && m.kind === "emergency") next = { ...next, laws: { ...(next.laws ?? {}), martial: "emergency" } };
  if (passed && m.kind === "election") next = { ...next, nextElection: daysAfter(state.date, 60) };
  if (passed && m.kind === "postpone") next = { ...next, nextElection: daysAfter(next.nextElection && next.nextElection > state.date ? next.nextElection : state.date, 365), unrest: clamp(next.unrest + 4, 0, 100) };
  // The government loses a vote of confidence it called, or a motion of no confidence the opposition carries.
  if (m.kind === "confidence") next = { ...next, unrest: clamp(next.unrest + ((m.by === "opposition" ? passed : !passed) ? 6 : -2), 0, 100) };
  return { ...state, politics: next, updatedAt: now.toISOString() };
}

/** A motion in a line, for the game master. */
function motionLine(m: Motion): string {
  if (m.kind === "law") return `change the ${m.law} law to "${m.option}"${m.text ? ` (${m.text})` : ""}`;
  if (m.kind === "bill") return `bill: ${m.text}`;
  if (m.kind === "constitution") return `constitutional amendment: ${m.text}`;
  if (m.kind === "confidence") return m.by === "opposition" ? "a motion of no confidence in the government" : "a vote of confidence in the government";
  if (m.kind === "election") return "an early national election";
  if (m.kind === "postpone") return "putting the national election off";
  return "a state of emergency";
}

/** Whether the government lost a sitting's vote on its confidence: one it called failed, or the opposition's no confidence passed. */
export const confidenceLost = (s: Pick<Session, "motion" | "status">) => s.motion.kind === "confidence" && (s.motion.by === "opposition" ? s.status === "passed" : s.status === "failed");

/**
 * The sittings since the last turn, for the game master: what passed must
 * be carried out, what failed stands defeated; a lost vote of confidence is
 * the government's crisis to answer.
 */
export function describeSessions(politics: Politics | undefined, turn: number): string[] {
  const held = (politics?.sessions ?? []).filter((s) => s.turn === turn && s.status !== "open");
  if (!held.length) return [];
  return [
    "",
    "PARLIAMENT SINCE THE LAST TURN (sittings held on the player's motions; the votes are the engine's and final – carry out what passed, a passed law is already in force; a bill or amendment that passed must now be put into effect; the unrest a postponement or a lost vote of confidence brings is the engine's, already counted – do not move unrest again for it):",
    ...held.map(
      (s) =>
        `- ${motionLine(s.motion)}${s.motion.by === "opposition" ? " (brought by the player's opposition party)" : ""}: ${s.status.toUpperCase()} ${s.vote?.for ?? 0}–${s.vote?.against ?? 0} (abstained ${s.vote?.abstain ?? 0}, needed ${s.vote?.need ?? 0})${confidenceLost(s) ? " – the government LOST the confidence of parliament: where the government answers to parliament it must resign or win a new majority; if its party leaves the government, set its status in politics and the engine counts the leader's fall" : ""}`,
    ),
  ];
}
