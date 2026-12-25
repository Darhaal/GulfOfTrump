import type { ChronicleEntry, GameState, SaveMeta } from "@/engine/types";
import type { PackedLine } from "./cloudPack";
import { stampOf } from "./stamps";

/**
 * How this device's copy of a game stands to the cloud's. Two devices (or two tabs) play one game apart from each other
 * between two sends, so the newer stamp alone does not say that a copy goes on from the other: a tab left open at turn
 * 10 and played in again is newer than the turn 15 another device sent. Each copy therefore keeps a mark of what the
 * cloud is known to hold of it (SaveMeta.cloud), and only a copy that goes on from the cloud's is sent over it
 * (lib/saves.ts writeCloud).
 *
 * `at` is the cloud's stamp this copy goes on from: null when the cloud had no copy, missing when it is not known – a
 * copy written before marks were kept, by 1.0.9 or earlier. `sent` are the sends whose answer has not come back: any of
 * them may have landed (a tab closed while it was sending), so the cloud holding one of them holds this copy's own.
 * `opened` is the stamp such an older copy had when it was opened and the cloud could not be asked: it is what another
 * device may have gone on from, not the stamp this one has after more turns here; kept while the cloud has none of the game,
 * it says too that there may have been one (hasNeverLanded). `over` are the newest stamps of the
 * cloud's rows the player deleted, whose delete was still waiting when the game was brought back from its file: that one
 * goes over them, but does not go on from them. Once they have been looked at (`met`) `at` is the one it goes over: any other
 * is a device's that has played on since, whatever its clock says. `plain` is there only for a game the cloud holds packed
 * (lib/cloudPack.ts): `at` is then the packed row's stamp, and this is the plain row's beside it whose turns this copy has
 * too, or the player has settled – null when there was none. `line` is what the packed game this copy is of goes on from,
 * and stays when its row is gone.
 *
 * Two more are of a choice the player made between two copies (lib/saves.ts). `due` is on the game made of the copy that
 * did not go on, until the cloud has it: the account it is to go to. `after` is on the copy that went on: the ids of those
 * games, one for each choice since the last send, which are sent first.
 */
export type CloudMark = NonNullable<SaveMeta["cloud"]>;

/** What is read of the cloud's row before the game itself: a few bytes, where the game is megabytes. */
export interface CloudRow {
  id: string;
  updated_at: string;
  turn: number;
  game_date: string;
  /** The longer texts of its earlier turns are not in it: it has been cut (cloudPack.ts shortForm), or, "part", played on from such a copy. */
  short?: true | "part";
}

/**
 * A game's rows in the cloud. A game its own row would not take lies packed in a second one (lib/cloudPack.ts), and the
 * first stays under its own stamp, cut short, with the last turn a version before packing can open. That version writes
 * only the first, so the packed row says which stamp of it its game goes on from (`over`): another stamp there means that
 * both were played on.
 */
export interface CloudRows {
  plain: CloudRow | null;
  packed: (CloudRow & { over: string | null; line: PackedLine }) | null;
}

/** The unanswered sends a mark keeps: their stamps go in the address of the next write, 25 characters each, and an address of some 2,000 characters passes everywhere. */
const SENT_KEPT = 40;

/** The stamps by which the cloud's copy is known for one this copy goes on from. */
export const stampsOf = (mark: CloudMark): string[] => [...new Set([...(mark.at ? [mark.at] : []), ...(mark.sent ?? [])])];

/**
 * Whether the cloud is not known to have ever had this game: it was made or brought in here, and none of its sends has been
 * answered – the first may have been cut off with its window. Should only the answer have been lost, and another device
 * have deleted the game since, the player gets back a game opened here: that is harmless, a game that never gets there is
 * not. Not one the cloud has had, nor one a version before the marks has written (`opened`), which may have been there.
 */
export const hasNeverLanded = ({ at, opened, over }: CloudMark): boolean => at === null && !opened && !over;

const same = (a: string, b: string | null | undefined): boolean => Boolean(b) && stampOf(a) === stampOf(b!);

/** Whether a row with this stamp is one the player deleted, which a copy brought back meanwhile goes over: until the rows are looked at, one no newer than was deleted. */
const goesOver = ({ over, at }: CloudMark, row: "plain" | "packed", stamp: string): boolean => Boolean(over) && (over!.met ? same(stamp, at) : stampOf(stamp) <= stampOf(over![row]));

/** Whether a copy of this mark has the turns of the cloud's plain copy with this stamp, or goes over it. */
const includes = (mark: CloudMark, stamp: string): boolean =>
  stampsOf(mark).some((known) => same(stamp, known)) || same(stamp, mark.plain) || Boolean(mark.line?.past.includes(stampOf(stamp))) || goesOver(mark, "plain", stamp);

/** How many stamps a packed game's past keeps, 14 characters each: every list of games reads them. A device last level with a copy before them is asked where it need not be. */
const PAST_KEPT = 60;
/** In the order they were made, not by their stamps: devices' clocks differ, and the copy before the last must not be the one left out. */
const pastOf = (...stamps: Array<string | number>): number[] => [...new Set(stamps.map((stamp) => (typeof stamp === "number" ? stamp : stampOf(stamp))))].slice(-PAST_KEPT);

/** What the row of a packed game says it goes on from, as its copy of this mark knows it: its own sends too, any of which another device may have read. */
export const lineOf = (mark: CloudMark): PackedLine => ({
  from: mark.line?.from ?? null,
  turn: mark.line?.turn ?? 0,
  past: pastOf(...(mark.line?.past ?? []), ...(mark.over ? (mark.sent ?? []) : stampsOf(mark))),
});

/** The mark of a game about to be packed for the first time, over the plain copy it goes on from – or only goes over, where the player deleted that one. */
export const packedOver = (mark: CloudMark, plain: CloudRow | null): CloudMark => ({
  ...mark,
  plain: plain?.updated_at ?? null,
  line: mark.line ?? (plain && !mark.over ? { from: plain.updated_at, turn: plain.turn, past: [] } : { from: null, turn: 0, past: [] }),
});

/** The past of a copy that goes on from the packed row; none where it only goes over one the player deleted. */
function lineWith(mark: CloudMark, packed: NonNullable<CloudRows["packed"]>): PackedLine | undefined {
  if (goesOver(mark, "packed", packed.updated_at) && !mark.sent?.some((own) => same(own, packed.updated_at))) return undefined;
  const newest = stampOf(packed.updated_at);
  const theirs = packed.line.past.filter((stamp) => stamp !== newest);
  // Of this copy's own past, what theirs does not have since the two went apart, the last of it, as a choice between two
  // copies joins two pasts. What is older than the first stamp both have is only what theirs keeps no more.
  const mine = mark.line?.past ?? [];
  const own = mine
    .slice(mine.findIndex((stamp) => theirs.includes(stamp)) + 1)
    .filter((stamp) => stamp !== newest && !theirs.includes(stamp))
    .slice(-PAST_KEPT / 2);
  return { from: packed.line.from, turn: packed.line.turn, past: pastOf(...theirs, ...own, newest) };
}

/** A packed game's past with one copy more, whose turns the game has or another keeps: before the last, which stays the newest. */
export const lineOver = (line: PackedLine, stamp: string): PackedLine => ({ ...line, past: pastOf(...line.past.slice(0, -1), stamp, ...line.past.slice(-1)) });

/** Whether the plain row was played on after the packed game went on from it: by a version that cannot read the packed one, or a device that had not looked. */
export const partedRows = ({ plain, packed }: CloudRows): boolean => Boolean(plain && packed && !same(plain.updated_at, packed.over));

/** The plain copy a packed game accounts for once its two rows are settled, in the row's own writing of the stamp: a write over the packed row names it (lib/saves.ts). */
const settled = (rows: CloudRows): string | null => (partedRows(rows) ? rows.plain!.updated_at : rows.packed!.over);

/** The mark once this copy is known to go on from all the cloud holds of the game; with no row there, what was known stays known. The sends still unanswered stay with it, and what waits for the next to land. */
export function goingOn(mark: CloudMark, rows: CloudRows): CloudMark {
  const { plain, packed } = rows;
  const beside = packed ? settled(rows) : plain ? undefined : mark.plain;
  const line = packed ? lineWith(mark, packed) : mark.line;
  const { sent, opened, over, due, after } = mark;
  return {
    at: (packed ?? plain)?.updated_at ?? mark.at ?? null,
    ...(opened && !packed && !plain ? { opened } : {}),
    ...(beside !== undefined ? { plain: beside } : {}),
    ...(line ? { line } : {}),
    ...(sent?.length ? { sent } : {}),
    ...(over ? { over: packed || plain ? { ...over, met: true } : over } : {}),
    ...(due ? { due } : {}),
    ...(after?.length ? { after } : {}),
  };
}

/** The mark of a copy level with the cloud at this stamp: its send of it has landed, with the past the row was given. */
export const levelAt = (stamp: string, mark: CloudMark): CloudMark => ({ at: stamp, ...(mark.plain !== undefined ? { plain: mark.plain } : {}), ...(isOfPacked(mark) ? { line: lineOf(mark) } : {}) });

/** Whether the copy of a mark is of a packed game: the next ones go packed too. */
export const isOfPacked = (mark: CloudMark): boolean => mark.plain !== undefined || mark.line !== undefined;

/**
 * The mark of a copy that goes on from the cloud's `taken` – read from there, or this device's own with that one kept as
 * another game: `mine` is this device's copy, if there was one. What was level with either is in the past of the one that
 * goes on: its turns are there, or in the game kept. A plain row played on by itself, whose turns are in neither, stays
 * unknown to the mark, and is asked about next.
 */
export function goingOnFrom(taken: CloudRow, mark: CloudMark, mine: { updatedAt: string } | null, rows: CloudRows): CloudMark {
  const { plain, packed } = rows;
  if (!packed) return { at: taken.updated_at, ...(mark.line ? { line: { ...mark.line, past: pastOf(...mark.line.past, taken.updated_at) } } : {}) };
  const had = plain && (taken.id === plain.id || same(plain.updated_at, mine?.updatedAt) || includes(mark, plain.updated_at));
  const joined = lineWith(mark, packed);
  // The plain copy settled now is in the past from here on: a device that still has it goes on with this one unasked, also once the row names a later one. Not one the player deleted, whose turns are nowhere.
  const line = joined && had && !goesOver(mark, "plain", plain.updated_at) ? lineOver(joined, plain.updated_at) : joined;
  return { at: packed.updated_at, plain: had ? settled(rows) : packed.over, ...(line ? { line } : { over: { ...mark.over!, met: true } }) };
}

/** The mark with one more send on its way. */
export const sending = (mark: CloudMark, stamp: string): CloudMark => ({ ...mark, sent: [...(mark.sent ?? []).filter((s) => s !== stamp), stamp].slice(-SENT_KEPT) });

/**
 * This device's copy against the cloud's plain one:
 * - "same": one and the same;
 * - "ahead": this copy goes on from the cloud's, and may be written over it;
 * - "behind": the cloud's goes on from this copy, and nothing here is missing there;
 * - "apart": each may have turns the other does not – the player says which one goes on.
 */
export type Standing = "same" | "ahead" | "behind" | "apart";

export function standing(mark: CloudMark, mine: { updatedAt: string; turn: number }, row: Pick<CloudRow, "updated_at" | "turn">): Standing {
  const theirs = stampOf(row.updated_at);
  const own = stampOf(mine.updatedAt);
  if (theirs === own) return "same";
  if (includes(mark, row.updated_at)) return "ahead";
  if (mark.at !== undefined) {
    // Untouched since it was last level with the cloud. A copy with more turns than the cloud's is never given up unasked:
    // a version before marks writes over the cloud whatever it holds.
    const untouched = mark.at !== null && stampOf(mark.at) === own;
    return untouched && row.turn >= mine.turn ? "behind" : "apart";
  }
  // Not known what this copy goes on from: the newer one is taken to go on from the older, unless the turns say otherwise
  // – or this one was played on since it was opened, and the cloud's is newer than what was opened.
  const opened = mark.opened ? stampOf(mark.opened) : own;
  if (theirs > opened) return own === opened && row.turn >= mine.turn ? "behind" : "apart";
  return row.turn <= mine.turn ? "ahead" : "apart";
}

/**
 * This device's copy against all the cloud holds of the game: how it stands, and to which row. Where the two rows were
 * played on apart from each other, a copy that has the turns of one of them lacks the other's, whatever the clocks say;
 * one that has neither's is first compared to the packed row, the longer game, and the other is asked about after that.
 * Null when the cloud has no copy.
 */
export function against(mark: CloudMark, mine: { updatedAt: string; turn: number }, rows: CloudRows): { stands: Standing; row: CloudRow } | null {
  const { plain, packed } = rows;
  if (!packed) {
    const stands = plain && standing(mark, mine, plain);
    // A plain row never goes on from a packed game: where that one is gone from the cloud, its turns are not in the plain row's, however many it has.
    return plain && stands && { stands: stands === "behind" && isOfPacked(mark) ? "apart" : stands, row: plain };
  }
  const stands = toPacked(mark, mine, packed);
  if (!plain || !partedRows(rows)) return { stands, row: packed };
  // Level with an earlier turn of this packed game and untouched since, it has only what that one had: a plain copy its mark knows is one the player has settled.
  if (stands === "behind" && isOfPacked(mark)) return { stands, row: packed };
  const hasPacked = stands === "same" || stands === "ahead";
  const hasPlain = same(plain.updated_at, mine.updatedAt) || includes(mark, plain.updated_at);
  if (hasPacked) return hasPlain ? { stands, row: packed } : { stands: "apart", row: plain };
  return hasPlain ? { stands: "apart", row: packed } : { stands, row: packed };
}

/**
 * Whether the marks settle how a copy stands to a row (against). Else it was judged by the clocks and the turns, which a
 * version before marks makes nothing of: it writes over the cloud whatever that holds, so a later row with as many turns
 * need not go on from this copy, nor this copy from an earlier row. The two games themselves say it then (hasTurnsOf).
 */
export function isSettled(mark: CloudMark, mine: { updatedAt: string }, { stands, row }: { stands: Standing; row: CloudRow }, { packed }: CloudRows): boolean {
  const line = packed && packed.id === row.id ? packed.line : null;
  if (stands === "ahead") return line !== null || includes(mark, row.updated_at);
  return stands !== "behind" || (line !== null && line.past.includes(stampOf(mine.updatedAt)));
}

/**
 * What of a turn's record stays as its end left it. The headline does not: a turn that came in another language has its
 * texts written again (engine/language.ts withTexts). Its reports come later, and a finer map names its provinces anew
 * (engine/refine.ts), so of the changes only their kinds count.
 */
const factsOf = ({ turn, from, to, hours, orders, verdicts, events, applied, economy }: ChronicleEntry): string =>
  JSON.stringify([
    [turn, from, to, hours, orders],
    verdicts?.map(({ n, result }) => [n, result]),
    events.map(({ kind, countries }) => [kind, countries]),
    applied.map(({ kind }) => kind),
    economy && [economy.before, economy.after].map(({ gdp, debt, reserves, troops, balance }) => [gdp, debt, reserves, troops, balance]),
  ]);

/** Whether two records are of one turn: where two copies have gone apart, their turns of one number had other orders, or other events and figures came of them. */
export const isSameTurn = (a: ChronicleEntry, b: ChronicleEntry): boolean => a.turn === b.turn && factsOf(a) === factsOf(b);

/** Whether a copy of a game has the turns of another: the last of them, which has come after all the others. */
export function hasTurnsOf(game: Pick<GameState, "chronicle">, other: Pick<GameState, "chronicle">): boolean {
  const last = other.chronicle.at(-1);
  return !last || game.chronicle.some((entry) => isSameTurn(entry, last));
}

/**
 * A copy against the packed row: each keeps what it goes on from, so the one that has the other's stamp in its past has its
 * turns, whatever the clocks say. A copy that has never been level with a packed row went on from plain copies alone, or
 * was written by a version that reads no other: the packed game has its turns, too, if it has not changed since it was
 * level with the cloud, and is no newer than the plain copy the packed game began from, nor has more turns than that – one
 * device's clock may be behind another's – or is the one it accounts for now. Between those two there may be one that an
 * older version wrote over.
 */
function toPacked(mark: CloudMark, mine: { updatedAt: string; turn: number }, packed: NonNullable<CloudRows["packed"]>): Standing {
  const theirs = stampOf(packed.updated_at);
  const own = stampOf(mine.updatedAt);
  if (theirs === own) return "same";
  if (stampsOf(mark).some((known) => stampOf(known) === theirs) || mark.line?.past.includes(theirs) || goesOver(mark, "packed", packed.updated_at)) return "ahead";
  const { over, line } = packed;
  const untouched = same(mine.updatedAt, mark.at === undefined ? (mark.opened ?? mine.updatedAt) : mark.at);
  const had = line.past.includes(own) || (!isOfPacked(mark) && untouched && (same(mine.updatedAt, over) || Boolean(line.from && own <= stampOf(line.from) && mine.turn <= line.turn)));
  // As with a plain copy: one with more turns than the cloud's is never given up unasked.
  return had && packed.turn >= mine.turn ? "behind" : "apart";
}
