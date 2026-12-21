import { addDays } from "./calendar";
import { causeEn, causeFor } from "./causes";
import { roll } from "./dice";
import { STEP_YEARS } from "./economy";
import { policeState } from "./partyLife";
import { samePerson } from "./people";
import { sightOf } from "./portfolio";
import { turnChance } from "./turnTime";
import type { CaseFile, GameState, Official } from "./types";

/**
 * A case the security service opens before it strikes. An arrest of a minister by the organs is not made the day the service
 * decides it: the case is opened, it ripens as long as the service's means and the regime's procedure take, and only then does
 * it strike. In between, the target may see it coming – by his own sight against the service's reach – and tell the government,
 * which has turns to answer: an inquiry, an order to stop the case, or the chief dismissed (engine/secrets.ts, engine/repressions.ts).
 *
 * The case is the service's procedure, not a putsch: arrests made as a plot's strike or a coup stay instant, and so do a leader's
 * and the player's own orders.
 *
 * How long a case ripens is not a constant: it runs from a floor to a ceiling by how far the service reaches and how well its chief
 * sees (engine/portfolio.ts), so a strong service with an able chief closes a case near the floor and a weak one near the ceiling.
 */

/**
 * The shortest a case ripens, in days: Marshal Tukhachevsky was demoted ten days after May Day 1937 and arrested on 22 May –
 * eleven days (the demotion: Warfare History Network, "Joseph Stalin's Paranoid Purge",
 * warfarehistorynetwork.com/article/joseph-stalins-paranoid-purge; the arrest: Wikipedia, "Case of the Trotskyist Anti-Soviet
 * Military Organization"). One dated case, so a floor and no more.
 */
export const FILE_FLOOR_DAYS = 11;
/**
 * The longest a case ripens, in days: Nikolai Bukharin was watched but left free from late August 1936 (the French edition of
 * marxists.org/francais/boukharine) and arrested on 27 February 1937 (Hoover Institution, "Martyred Communism",
 * hoover.org/research/martyred-communism) – about six months; Nikolai Yezhov, removed as head of the NKVD on 23 November 1938, was
 * arrested on 10 April 1939 (Wikipedia, "Nikolai Yezhov") – 138 days, inside it. [est.: "late August" has no day, so the ceiling
 * is a round half year.] A typical length of a Stasi Operativer Vorgang was searched for and not found (docs/todo.md).
 */
export const FILE_CEILING_DAYS = 180;

/** The posts that run the organs: the chief of a case the story names no one for. */
const SECURITY_POSTS = ["intelligence", "interior"] as const;

/** The seated chief of the organs, if any: the intelligence service first. */
export function securityChief(state: Pick<GameState, "officials">): Official | undefined {
  for (const post of SECURITY_POSTS) {
    const o = state.officials?.find((x) => x.post === post);
    if (o) return o;
  }
  return undefined;
}

/** How far the service gets a case done: its reach times how well its chief sees, 0–1 (as engine/portfolio.ts weighs what a minister learns). */
export const gripOf = (state: GameState, chief: Pick<Official, "competence"> | undefined): number => policeState(state) * sightOf(chief);

/** How many days a case ripens: from the floor to the ceiling, by the grip of the service. */
export function fileDays(state: GameState, chief: Pick<Official, "competence"> | undefined): number {
  return Math.round(FILE_FLOOR_DAYS + (FILE_CEILING_DAYS - FILE_FLOOR_DAYS) * (1 - gripOf(state, chief)));
}

/** How many days a turn lasts. */
export const stepDays = (state: Pick<GameState, "step">): number => STEP_YEARS[state.step] * 365.25;

/** Whether a case would be over inside the turn it falls in: then the story's own arrest stands and nothing is opened. */
export const withinTurn = (state: GameState, chief: Pick<Official, "competence"> | undefined): boolean => fileDays(state, chief) <= stepDays(state);

/**
 * A case opened on `to` (the day the turn ends) against a seated minister. `chief` is the official who leads it, if the story
 * named one; without a cause the story gave, the cause is the engine's reading of the person (engine/causes.ts) – never empty.
 */
export function openFile(state: GameState, e: { name: string; title?: string; by: string; chief?: Official; why?: string }, to: string, turn: number, n: number): CaseFile {
  const led = e.chief ?? securityChief(state);
  const cause = e.why ? undefined : causeFor(state, { name: e.name, ...(e.title ? { title: e.title } : {}) }, led?.name);
  return {
    id: `f${turn}-${n}`,
    name: e.name,
    ...(e.title ? { title: e.title } : {}),
    by: e.by,
    ...(e.chief ? { chief: e.chief.name } : {}),
    ...(e.why ? { why: e.why } : cause ? { why: causeEn(cause) } : {}),
    ...(cause ? { cause } : {}),
    opened: to,
    turn,
    strikes: addDays(to, fileDays(state, led)),
  };
}

/**
 * The cases whose time is up this turn and those that lapse: the target is no longer seated (taken, gone, or taken by an order
 * of this very turn), or the chief who led it has left his post – the government's answer by dismissal.
 */
export function filesDue(state: Pick<GameState, "files" | "officials">, to: string, taken: readonly string[] = []): { due: CaseFile[]; lapsed: CaseFile[] } {
  const due: CaseFile[] = [];
  const lapsed: CaseFile[] = [];
  for (const f of state.files ?? []) {
    const seated = (name: string) => (state.officials ?? []).some((o) => samePerson(o.name, name));
    if (!seated(f.name) || taken.some((n) => samePerson(n, f.name)) || (f.chief && !seated(f.chief))) lapsed.push(f);
    else if (f.strikes <= to) due.push(f);
  }
  return { due, lapsed };
}

/**
 * Whether the target sees a case coming this turn: his own sight against what the service holds of the case's secrecy – its reach
 * times its chief's sight – as the chance of the turn (engine/turnTime.ts), cast from the game's dice so the same turn tells the same.
 */
export function seesFile(state: GameState, f: CaseFile, target: Pick<Official, "competence">): boolean {
  const chief = f.chief ? state.officials?.find((o) => samePerson(o.name, f.chief!)) : securityChief(state);
  const p = sightOf(target) * (1 - gripOf(state, chief));
  return roll(state.seed || state.id, state.turn, `file:${f.id}`) < turnChance(p, STEP_YEARS[state.step]);
}

/** What the game master is told of the cases open: nobody is taken by them yet. */
export function describeFiles(state: Pick<GameState, "files">): string[] {
  const list = state.files ?? [];
  if (!list.length) return [];
  return [
    "",
    "CASES THE SECURITY SERVICE HAS OPENED, NOT YET STRUCK (nobody in them is arrested, held or removed: do not write any of them taken until the engine's repressions say so – the engine decides the day; the story may show the service watching, summoning, collecting material):",
    ...list.map((f) => `- ${f.name}${f.title ? ` (${f.title})` : ""} – a case led by ${f.by}, opened ${f.opened}${f.why ? ` (${f.why})` : ""}${f.told === undefined ? " [SECRET cause]" : ""}`),
  ];
}

/** What an inquiry into a person with a case open finds, or nothing when there is none. */
export function fileFinding(state: Pick<GameState, "files">, name: string): string | undefined {
  const f = (state.files ?? []).find((x) => samePerson(x.name, name));
  return f ? `${f.name}${f.title ? ` (${f.title})` : ""} – not taken yet: a case against them is open since ${f.opened}, led by ${f.by}; why: ${f.why ?? "no cause is on record"}` : undefined;
}

/** The cases the target saw coming and told of (by id), and those the government learned of by an inquiry (by the person's name), marked in place. */
export function markFiles(next: Pick<GameState, "files">, marks: { seen?: readonly string[]; told?: readonly string[] }, turn: number): void {
  if (!next.files?.length) return;
  next.files = next.files.map((f) => ({
    ...f,
    ...(f.seen === undefined && marks.seen?.includes(f.id) ? { seen: turn } : {}),
    ...(f.told === undefined && marks.told?.some((n) => samePerson(n, f.name)) ? { told: turn } : {}),
  }));
}
