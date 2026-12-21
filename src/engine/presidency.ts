import { addYears, playerElectionPause } from "./abroad";
import { turnDays } from "./calendar";
import { roll } from "./dice";
import { houseVoteAfter, presidentialVote, presidentTerm, twoRounds, type Candidate } from "./elections";
import { holdsElections } from "./parliament";
import { leaderOf } from "./people";
import { MANAGED_SHARE, VOTE_SWING } from "./politics";
import { regimeNow } from "./role";
import type { AppliedChange, Because, GameState, MapRegion, Party, PresidentialResult } from "./types";

/**
 * The president's election in a presidential republic (engine/elections.ts):
 * the people elect the head of the executive on a day of their own, apart
 * from the house, and that vote – not the house's – decides who governs.
 *
 * The engine counts it before the turn is written, from the country as the
 * turn finds it, and the game master is told the count to narrate: the same
 * state casts the same dice on the server that writes the prompt and in the
 * browser that applies the answer, so the story and the result agree. The
 * government's bloc fields one candidate – the president in office, whoever
 * leads the ruling party (in Russia of 2022 the party's chairman is not the
 * president) – and every other legal party its own leader. Each stands by its party's support, swung a
 * little by the dice; where the vote is managed the government's candidate
 * has at least MANAGED_SHARE. One round or two as the country votes.
 *
 * A president who loses hands over: the winner's party takes the
 * government and the old bloc goes into opposition – the leader's own fall
 * (engine/role.ts checkElectionDefeat). An election of the house in such a
 * state changes its seats only (engine/politics.ts holdPlayerElection).
 */

type CastState = Pick<GameState, "politics" | "player" | "date" | "step" | "turn" | "id" | "regions" | "wars" | "countries" | "scenarioId"> & Partial<Pick<GameState, "seed" | "colonies" | "defeat" | "officials" | "hour">>;

/** The presidential election of the coming period as the engine counts it; or put off, and why. */
export interface PresidentialCast {
  due: string;
  /** Put off a year: elections suspended, martial law, or war on the country's soil. */
  postponed?: Because;
  /** Each round's shares by party id, the first round first; empty when put off. */
  rounds: { id: string; share: number }[][];
  /** The party whose candidate won. */
  winner?: string;
  /** The government's candidate won. */
  kept: boolean;
  /** The party the government's candidate stands for, and who that is: the president in office. */
  government?: { party: string; candidate: string };
}

const legal = (p: Party) => p.status !== "banned" && p.status !== "underground";
const inBloc = (p: Party) => p.status === "ruling" || p.status === "coalition";

/** The player's presidential election, if one falls in the coming period: counted, or put off. Null when none is due or the country elects no president. */
export function castPresidential(state: CastState, map?: Record<string, MapRegion> | null): PresidentialCast | null {
  const politics = state.politics;
  const due = politics?.nextPresidential;
  if (!politics || politics.executive !== "presidential" || !due || due > turnDays(state).to) return null;
  const why = playerElectionPause(state, map);
  if (why) return { due, postponed: why, rounds: [], kept: true };
  if (!holdsElections(state)) return null;
  const seed = state.seed ?? state.id;
  const swing = (id: string) => 1 + (roll(seed, state.turn, `president:${id}`) - 0.5) * 2 * VOTE_SWING;
  const ruling = politics.parties.find((p) => p.status === "ruling" && legal(p));
  // The government's parties back one candidate; a coalition with no ruling party fields its own.
  const bloc = ruling ? politics.parties.filter((p) => inBloc(p) && legal(p)) : [];
  const candidates: Candidate[] = [];
  if (ruling) candidates.push({ id: ruling.id, share: bloc.reduce((n, p) => n + Math.max(0, p.support), 0) * swing(ruling.id), stance: ruling.stance });
  for (const p of politics.parties) if (legal(p) && !bloc.includes(p) && p.support > 0) candidates.push({ id: p.id, share: p.support * swing(p.id), stance: p.stance });
  // A managed vote: the government's candidate is counted at MANAGED_SHARE at the least.
  if (ruling && regimeNow(state) === "limited") {
    const total = candidates.reduce((n, c) => n + c.share, 0) || 1;
    const mine = candidates[0];
    if ((mine.share / total) * 100 < MANAGED_SHARE) {
      const rest = total - mine.share;
      mine.share = rest > 0 ? (rest * MANAGED_SHARE) / (100 - MANAGED_SHARE) : 1;
    }
  }
  const vote = presidentialVote(candidates, twoRounds(state.player, Number(due.slice(0, 4))));
  if (!vote) return null;
  const incumbent = ruling ? (leaderOf({ countries: state.countries, player: state.player, officials: state.officials, date: state.date }, state.player)?.name ?? ruling.leader) : undefined;
  return { due, rounds: vote.rounds, winner: vote.winner, kept: Boolean(ruling) && vote.winner === ruling!.id, ...(ruling && incumbent ? { government: { party: ruling.id, candidate: incumbent } } : {}) };
}

/**
 * The counted presidential election put into the turn. Put off: the day
 * moves a year on. Held: the next falls a term on, the count goes on record,
 * and a president who lost hands the government to the winner's party.
 * Whether it was held. In place.
 */
export function applyPresidential(before: Pick<GameState, "player">, next: Pick<GameState, "politics">, cast: PresidentialCast | null, ctx: { to: string; days?: { from: string; to: string } }, applied: AppliedChange[]): boolean {
  // The last day the turn covers (calendar.ts turnDays): an election due by it is this turn's.
  const last = (ctx.days ?? ctx).to;
  const politics = next.politics;
  if (!cast || !politics) return false;
  // A turn that ended the presidency (a new constitution, a coup that abolished the vote) holds no election.
  if (politics.executive !== "presidential") return false;
  if (cast.postponed) {
    let at = addYears(cast.due, 1);
    while (at <= last) at = addYears(at, 1);
    next.politics = { ...politics, nextPresidential: at };
    applied.push({ kind: "vote", country: before.player, kept: true, date: cast.due, postponed: true, because: cast.postponed });
    return false;
  }
  const winner = politics.parties.find((p) => p.id === cast.winner);
  if (!winner) return false;
  const name = (id: string) => politics.parties.find((p) => p.id === id);
  // Who stood for a party: the president in office for the government's, the party's leader for another.
  const stood = (id: string) => (cast.government?.party === id ? cast.government.candidate : name(id)?.leader);
  let parties = politics.parties;
  if (!cast.kept) {
    parties = parties.map((p) => (p.id === winner.id ? { ...p, status: "ruling" as const } : inBloc(p) ? { ...p, status: "opposition" as const } : p));
    for (const p of parties) if (p.status !== politics.parties.find((o) => o.id === p.id)?.status) applied.push({ kind: "party", party: p.name, change: p.status });
  }
  const term = presidentTerm(before.player, Number(cast.due.slice(0, 4)));
  // The same calendar step as the house's (engine/elections.ts): America's president and House vote on one Tuesday.
  let at = houseVoteAfter(before.player, cast.due, term, "president");
  while (at <= last) at = houseVoteAfter(before.player, at, term, "president");
  const record: PresidentialResult = {
    date: cast.due,
    rounds: cast.rounds.map((round) => round.map((r) => ({ party: name(r.id)?.name ?? r.id, ...(stood(r.id) ? { candidate: stood(r.id) } : {}), share: r.share }))),
    winner: winner.name,
    ...(stood(winner.id) ? { candidate: stood(winner.id) } : {}),
    kept: cast.kept,
  };
  next.politics = { ...politics, parties, nextPresidential: at, lastPresidential: record };
  const share = cast.rounds.at(-1)?.find((r) => r.id === winner.id)?.share ?? 0;
  applied.push({ kind: "election", winner: winner.name, share, office: "president", ...(stood(winner.id) ? { candidate: stood(winner.id) } : {}) });
  applied.push({ kind: "vote", country: before.player, kept: cast.kept, date: cast.due });
  return true;
}

/** The presidential election of the coming period for the game master: the engine's count, to be told as it stands. */
export function presidentialNote(state: CastState, map?: Record<string, MapRegion> | null): string[] {
  const cast = castPresidential(state, map);
  const politics = state.politics;
  if (!cast || !politics) return [];
  if (cast.postponed) {
    const why = cast.postponed.kind === "suspended" ? "elections are suspended by law" : cast.postponed.kind === "martial-law" ? "martial law is in force" : "war is fought on the country's own soil";
    return [`THE PRESIDENTIAL ELECTION DUE ${cast.due} IS PUT OFF – ${why}: the engine moves it a year on. Hold no presidential vote this period.`];
  }
  const who = (id: string) => {
    const p = politics.parties.find((x) => x.id === id);
    const candidate = cast.government?.party === id ? cast.government.candidate : p?.leader;
    return p ? `${candidate ? `${candidate} (${p.name})` : p.name}` : id;
  };
  const round = (list: { id: string; share: number }[]) => list.map((r) => `${who(r.id)} ${r.share}%`).join(", ");
  const told = cast.rounds.map((r, i) => `${cast.rounds.length > 1 ? (i === 0 ? "first round – " : "second round – ") : ""}${round(r)}`).join("; ");
  const end = cast.kept
    ? "the president keeps office and the government stands"
    : `the presidency passes to ${who(cast.winner!)}: the player's government has fallen at the polls and hands over – set no party statuses for it, the engine does`;
  return [
    `THE PRESIDENTIAL ELECTION OF ${cast.due} – HELD THIS PERIOD, COUNTED BY THE ENGINE, FINAL: ${told}. ${who(cast.winner!)} wins: ${end}. Tell the campaign and the count in the story with these figures and this winner; do not report it in politics.election (that is for the house) and decide no other result.`,
  ];
}
