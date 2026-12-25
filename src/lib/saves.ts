"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { APP_VERSION, isDemo } from "@/constants/app";
import { showsHour } from "@/engine/calendar";
import { newGameId } from "@/engine/gameId";
import type { GameState, SaveMeta } from "@/engine/types";
import { against, goingOn, goingOnFrom, hasNeverLanded, hasTurnsOf, isOfPacked, isSettled, levelAt, lineOf, lineOver, packedOver, partedRows, sending, stampsOf, standing, type CloudMark, type CloudRow, type CloudRows, type Standing } from "./cloudCopy";
import { CLOUD_GAMES, cloudForm, gameIdOf, isCut, isPacked, isPackedName, openedForm, packedId, packedName, shortForm, shortName, shortOf, withTextsOf, type PackedGame } from "./cloudPack";
import { whenIdle } from "./idle";
import { localStore } from "./localSaves";
import { whileHeard } from "./silence";
import { stampOf } from "./stamps";
import { getSupabase, isCloudEnabled, storedUserId } from "./supabase";

/**
 * Saves live in the browser always (IndexedDB, see localSaves.ts), and in
 * the player's Supabase account as well when they are signed in. A list
 * merges both, newest copy winning; a load tries this device first. The
 * public demo saves nothing: its games stay in memory (localSaves.ts) and
 * never reach the cloud.
 *
 * A cloud write rewrites the whole state, megabytes of JSON, so the cloud is
 * written apart from play: a game being played is kept in the browser at
 * every change and sent to the cloud after each finished turn (sendTurn), when
 * the player leaves it, hides or closes the tab, or presses Settings' button
 * (sendToCloud), and as it is opened where the last send did not get there
 * (sendOpened). Lists read only
 * the table's own columns, and a load fetches the cloud's state only when it
 * goes on from this device's.
 *
 * A copy is written only over the cloud's copy it goes on from (cloudCopy.ts).
 * Where another device, or another tab, has sent turns this copy does not
 * have, the cloud's is not written over: the player says which one goes on,
 * and the other is kept as a game of its own (takeCloudCopy, keepThisCopy),
 * which reaches the cloud before the one that goes on is written there
 * (keptFirst).
 * On the device itself a game has one place, and the tab that saves last
 * takes it – unless another tab's copy there has turns that this one's does
 * not: that one stays, and this tab's next turns go into a game of its own
 * (writeSave).
 *
 * The cloud's row holds 5 MB: a game past that goes there packed, in a row of its own beside the plain one it went on
 * from, which an older version still opens and writes (cloudPack.ts). Here the two are one game: read, listed, compared,
 * counted and deleted together. An account keeps so many games there (CLOUD_GAMES); one more stays on the device.
 */

export function metaOf(state: GameState): SaveMeta {
  return {
    id: state.id,
    ...(state.title ? { title: state.title } : {}),
    scenarioId: state.scenarioId,
    ...(state.variant ? { variant: state.variant } : {}),
    player: state.player,
    playerName: state.countries[state.player]?.name ?? state.player,
    date: state.date,
    ...(showsHour(state) ? { hour: state.hour ?? 0 } : {}),
    turn: state.turn,
    updatedAt: state.updatedAt,
    ...(state.appVersion ? { version: state.appVersion } : {}),
  };
}

/** Each state as written: with the version that writes it – the same object for the same state, so a cloud send is not repeated. */
const stamped = new WeakMap<GameState, GameState>();
function stamp(state: GameState): GameState {
  if (state.appVersion === APP_VERSION) return state;
  let out = stamped.get(state);
  if (!out) stamped.set(state, (out = { ...state, appVersion: APP_VERSION }));
  return out;
}

type SaveSource = "local" | "cloud";
/** The newest stamp seen of each of a game's rows in the cloud: a delete is of what was seen. Null: of whatever is there. */
interface Seen {
  plain: string | null;
  packed: string | null;
}
/** Of a row that was not there to be seen: before any stamp. */
const NONE_SEEN = new Date(0).toISOString();
/** `seen` is what a delete of the game from the list is of (deleteSave). */
export type ListedSave = SaveMeta & { sources: SaveSource[]; seen: Seen };

async function cloudUserId(): Promise<string | null> {
  if (isDemo()) return null;
  const supabase = await getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

/** The cloud's client where saves may reach it: never on the demo, which then never loads supabase-js at all. */
const cloudClient = () => (isDemo() ? Promise.resolve(null) : getSupabase());

// ---- new games handed to the game's page in memory

/**
 * A game just begun goes to its page in memory (holdNewGame), not through the
 * store: the write and the load's parse of it cost a slow phone a third of a
 * second between the click and the game's first picture. It is written in the
 * next task, while the page loads (writeHeld). Until a write of it has completed, the newest state
 * written of the game stays here, and a load answers with it and a list
 * shows it.
 */
const held = new Map<string, GameState>();
const heldWrites = new Map<string, Promise<void>>();
let writesOnLeave = false;

/** Keeps a new game in memory for its page, and writes it in the next task, off the click's path (writeHeld). */
export function holdNewGame(state: GameState): void {
  held.set(state.id, state);
  markNew(state.id);
  // The write starts while the game's page is still on its way from the server, when the browser has nothing else to do: waiting
  // for the map's first picture left a slow phone two or three seconds in which a reload – of a page that seemed stuck – lost the
  // game. A failed write leaves it held, and the game's page writes it again and says so (components/game/GameClient.tsx).
  if (typeof window !== "undefined") setTimeout(() => void writeHeld(state.id).catch(() => undefined), 0);
  // Hiding or closing the tab before the game's page has written it writes it then, and sends it as leaving sends any game.
  if (writesOnLeave || typeof window === "undefined") return;
  writesOnLeave = true;
  const flush = () => {
    for (const id of held.keys()) void writeHeld(id).then(() => sendToCloud(id), () => undefined);
  };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
  window.addEventListener("pagehide", flush);
}

/** Whether a game is held in memory, not written yet (holdNewGame). */
export const isHeld = (id: string): boolean => held.has(id);

/** Writes a held game now, once however often asked; nothing for a game not held. Rejects as writeSave does. */
export function writeHeld(id: string): Promise<void> {
  const state = held.get(id);
  if (!state) return Promise.resolve();
  let write = heldWrites.get(id);
  if (!write) {
    write = writeSave(state, { cloud: "later" })
      .then(() => void tellIfFull(id))
      .finally(() => heldWrites.delete(id));
    heldWrites.set(id, write);
  }
  return write;
}

export async function listSaves(): Promise<ListedSave[]> {
  const merged = new Map<string, ListedSave>();
  const shownRows = new Map<string, CloudRows>();
  /** What this device's copy may have sent, its last send on its way too, is seen in either row. */
  const here = (meta: SaveMeta): ListedSave => ({ ...meta, sources: ["local"], seen: { plain: meta.updatedAt, packed: meta.updatedAt } });
  const local = await (await localStore()).list().catch(() => [] as SaveMeta[]);
  for (const meta of local) merged.set(meta.id, here(meta));
  // A new game not written yet is this device's too, newer than any copy of it written.
  for (const state of held.values()) merged.set(state.id, here(metaOf(stamp(state))));

  const supabase = await cloudClient();
  if (supabase && (await cloudUserId())) {
    // Games deleted here while the cloud did not answer: their deletes are tried again before the cloud is read.
    if (pendingIds().size) {
      await sendDeletes();
      retryDeletesOnline();
    }
    // The table's own columns only: a name or a start read out of `state` would read every listed game's whole state.
    const { data } = await supabase.from("games").select("id, scenario_id, player, player_name, game_date, turn, updated_at").order("updated_at", { ascending: false }).limit(100);
    const read = new Map((data ?? []).map((row) => [row.id as string, row]));
    for (const id of new Set((data ?? []).map((row) => (isPackedName(row.player_name) ? packedId(row.id) : row.id) as string))) {
      // A game's two rows are one line: the packed one's, unless an older version has played on the plain one since.
      const rows = rowsIn(rowIds(id).flatMap((each) => read.get(each) ?? []));
      const [newest, other] = [rows.packed, rows.plain].flatMap((each) => each ?? []).sort((a, b) => stampOf(b.updated_at) - stampOf(a.updated_at));
      const row = read.get(partedRows(rows) || !other ? newest.id : rows.packed!.id)!;
      const meta: SaveMeta = {
        id,
        scenarioId: row.scenario_id,
        player: row.player,
        playerName: isPackedName(row.player_name) ? row.player_name.name : row.player_name,
        date: row.game_date,
        turn: row.turn,
        updatedAt: newest.updated_at,
      };
      shownRows.set(id, rows);
      const existing = merged.get(meta.id);
      const seenOf = (stamp?: string) => (existing && !(stamp && stampOf(stamp) > stampOf(existing.updatedAt)) ? existing.updatedAt : (stamp ?? NONE_SEEN));
      const seen: Seen = { plain: seenOf(rows.plain?.updated_at), packed: seenOf(rows.packed?.updated_at) };
      if (!existing) merged.set(meta.id, { ...meta, sources: ["cloud"], seen });
      else {
        // The name and the start come from this device's copy: the cloud's row does not carry them.
        const newer = stampOf(meta.updatedAt) > stampOf(existing.updatedAt) ? { ...meta, ...(existing.title ? { title: existing.title } : {}), ...(existing.variant ? { variant: existing.variant } : {}) } : existing;
        merged.set(meta.id, { ...newer, sources: ["local", "cloud"], seen });
      }
    }
  }
  // Deleted on this device – meanwhile too (a list read before a delete, or a row an upload on its way put back that its
  // delete has not reached yet): not shown again. A copy another device has played on since is that device's, shown.
  const gone = readDeletes();
  const shown = [...merged.values()].filter((save) => {
    const entry = gone.get(save.id);
    if (!entry) return true;
    const { plain, packed } = seenBy(entry);
    const rows = shownRows.get(save.id);
    const since = (stamp: string | undefined, bound: string) => stamp !== undefined && stampOf(stamp) > stampOf(bound);
    return entry.done && (since(rows?.plain?.updated_at, plain) || since(rows?.packed?.updated_at, packed) || (!rows && since(save.updatedAt, plain)));
  });
  // What the last page could not send of a choice between two copies goes now, behind the list.
  void sendDue();
  return shown.sort((a, b) => stampOf(b.updatedAt) - stampOf(a.updatedAt));
}

/** The loads under way: a page's effects may ask twice, and each load settles which copy this tab plays (openCopy). */
const loads = new Map<string, Promise<GameState | null>>();

export function loadSave(id: string): Promise<GameState | null> {
  // Made in this tab a moment ago: nothing to read, check or ask the cloud about. Kept until written, as effects may load it twice.
  const fresh = held.get(id);
  if (fresh) return Promise.resolve(fresh);
  let load = loads.get(id);
  if (!load) {
    load = readSave(id).finally(() => {
      loads.delete(id);
      // After the game itself: the one kept beside it when it was taken from the cloud, whose send the reload cut off.
      void sendDue();
    });
    loads.set(id, load);
  }
  return load;
}

async function readSave(id: string): Promise<GameState | null> {
  // Deleted here, its cloud copy not yet: the game is gone (an old link, a page opened before the delete).
  if (pendingIds().has(id)) return null;
  // The save's checks (engine/schema.ts: zod and the engine's records behind it) come when a save is first read, not with
  // every page that lists saves or holds a new game. The game's page has them already (components/game/GameClient.tsx).
  const { parseGameState } = await import("@/engine/schema");
  let local: GameState | null = null;
  let line: SaveMeta | null = null;
  try {
    const kept = await (await localStore()).read(id);
    local = kept ? parseGameState(kept.state) : null;
    line = local && kept ? kept.meta : null;
  } catch {
    local = null;
  }
  if (isDemo()) return local;
  givenUp.delete(id);
  const last = copies.get(id);
  // What the browser's store refused and the cloud has not taken is in this tab only: it goes on, not the older one stored.
  if (last?.refused && last.waiting) local = last.waiting;
  const copy = openCopy(id, line, last);
  copy.unsent = undefined;
  if (local) copy.turn = local.turn;
  // A game kept by a choice is still to reach the cloud, and another waits for it: it goes with the next send, whatever comes of the question below.
  if (local && copy.mark?.due) markWaiting(local);
  // What an older version's copy goes on from is not known: how it stood when opened is kept, for a cloud that answers only after more turns here.
  if (local && copy.mark?.at === undefined && !copy.mark?.opened) setMark(id, copy, { ...copy.mark, opened: local.updatedAt });

  // The row's few columns first: the whole state only when the cloud's copy goes on from this device's.
  const asked = await askCloud(id);
  if (asked === "out") return local;
  if (asked === "unread") {
    // Not taken for "no copy there": this device's opens, is not queued for the cloud, and the player is told.
    setTrouble(copy, { kind: "unread" });
    return local;
  }
  const row = asked.rows.packed ?? asked.rows.plain;
  if (!row) {
    if (local) {
      // None there, or another account's, which this one does not see: what was known of it stays known.
      const first = hasNeverLanded(copy.mark ?? {});
      setMark(id, copy, goingOn(copy.mark ?? {}, asked.rows));
      goesNext(copy, local);
      // A game's first send writes over nothing. One the cloud has had may have been deleted on another device: it goes when it is played on here.
      if (first) copy.unsent = true;
      void tellIfFull(id);
    }
    return local;
  }
  const met = local && (await compared(id, copy.mark ?? {}, local, asked.rows));
  if (local && met && !met.unread && (met.stands === "same" || met.stands === "ahead")) {
    setMark(id, copy, goingOn(met.stands === "same" ? landed(copy.mark) : (copy.mark ?? {}), met.rows));
    // This device played on past the cloud's copy – the tab closed before it was sent: it goes with the next send, which for a game opened to be played is its opening's own (sendOpened).
    if (met.stands === "ahead") {
      goesNext(copy, local);
      copy.unsent = true;
    }
    void shortenPlain(id, met.rows.plain, met.rows.packed?.over);
    return local;
  }
  if (local && met && (met.unread || met.stands === "apart")) {
    if (met.stands === "apart") markWaiting(local);
    setTrouble(copy, troubleFrom(met));
    return local;
  }
  const cloud = met?.state ? { state: met.state, row: met.row, rows: met.rows } : await readCloudGame(id, met?.row ?? row, asked.rows);
  if (typeof cloud === "string") {
    setTrouble(copy, met && cloud === "unread" ? { kind: "behind", ...met.row } : { kind: cloud });
    return local;
  }
  // Turns the cloud has only without their longer texts, and this device whole.
  if (local) cloud.state = withTextsOf(cloud.state, local);
  // The cloud's copy is played from here, as a copy of its own; this device keeps its older one until the next save.
  // Opened so already and not saved since – the list has only looked at it again: it is the same one, for the page that plays it.
  const again = last && !last.refused && last.stored === null && last.mark?.at && stampOf(last.mark.at) === stampOf(cloud.row.updated_at);
  // What the player has settled already of a plain copy beside it stays settled (goingOnFrom).
  const known = (again ? last.mark : copy.mark) ?? {};
  const mark: CloudMark = { ...goingOnFrom(cloud.row, known, local, cloud.rows), ...(again && known.sent ? { sent: known.sent } : {}) };
  // The packed game is the one opened, and the plain one beside it was played on by itself: the player is asked about that one.
  const other = await compared(id, mark, cloud.state, cloud.rows);
  const taken = again ? last : newCopy(mark, null, cloud.state.turn);
  taken.mark = mark;
  if (last && last !== taken) last.replaced ??= cloud.state.turn;
  copies.set(id, taken);
  taken.trouble = other?.stands === "apart" ? { kind: "apart", ...other.row } : isCut(cloud.state) ? { kind: "short" } : null;
  // Not before the packed game has been read: were that one damaged, the plain copy would be the last whole one.
  void shortenPlain(id, cloud.rows.plain, cloud.rows.packed?.over);
  cloudChanged();
  return cloud.state;
}

/** A game's page, for what it writes: the copy it opened and the last turn it has. What comes after the page is left – a biography, a finished turn – is still written by it (writeSave). */
export interface OpenedPage {
  copy: CloudCopy | undefined;
  turn: number;
  /** The name of a game made of this page's turns, where they cannot stay in the game's own place (nameAside). */
  asideTitle?: string;
}
/** The page that opened each game last. */
const pages = new Map<string, OpenedPage>();

/** Says how a game made of the turns of this game's page is to be called, should another tab go on with the game itself (writeSave). */
export function nameAside(id: string, title: string): void {
  const page = pages.get(id);
  if (page) page.asideTitle = title;
}

/** Opens a game for its page. From the moment this is called the game is that page's: one left before it writes to it no more. */
export function openPage(id: string): { page: OpenedPage; loaded: Promise<GameState | null> } {
  const page: OpenedPage = { copy: undefined, turn: 0 };
  pages.set(id, page);
  // A choice the page before it was still waiting for (takeCloudCopy) is asked anew.
  givenUp.delete(id);
  const loaded = loadSave(id).then((state) => {
    page.copy = copies.get(id);
    if (state) page.turn = state.turn;
    if (page.copy) void sendOpened(id, page.copy);
    return state;
  });
  return { page, loaded };
}

/**
 * The copy of a game this tab plays from now on. The one it has already, with its sends still on their way, when that is
 * what the store holds. Else – another tab's save, or the first opening here – a new one: a send under way goes on by
 * the mark of the copy it belongs to, and what a page left behind still writes (OpenedPage) is not written with this one's.
 */
function openCopy(id: string, line: SaveMeta | null, last: CloudCopy | undefined): CloudCopy {
  if (last && (last.refused ? last.waiting : line && last.stored === line.updatedAt)) {
    // A game too big for the cloud is no smaller for being opened again.
    if (last.trouble?.kind !== "tooBig") setTrouble(last, null);
    return last;
  }
  // Another tab with fewer turns has saved over this one's, and the cloud does not have them: they are kept as a game of their own.
  if (last?.waiting && !last.sending && line && last.waiting.turn > line.turn) void keepAside(last.waiting);
  const copy = newCopy(line?.cloud ?? {}, line?.updatedAt ?? null, line?.turn ?? 0);
  if (last && line) last.replaced ??= line.turn;
  copies.set(id, copy);
  cloudChanged();
  return copy;
}

/** Keeps turns nobody can be asked about any more as a game of their own, under the name their page gives it, or the game has. */
async function keepAside(state: GameState, title = state.title): Promise<void> {
  await writeSave(keptGame(state, title), { cloud: "later" }).catch(() => undefined);
}

/** How long the cloud is waited for, for a row's few columns. */
const ROW_WAIT_MS = 15_000;
/**
 * And for a whole game, how long it may stay silent: a slow line that goes on bringing it is given all the time it needs
 * (lib/silence.ts). The database works on a signed-in player's question for 8 seconds at most, Supabase's own limit
 * (supabase.com/docs/guides/database/postgres/timeouts); the rest is for the line.
 */
const GAME_SILENCE_MS = 30_000;

/** The columns of a cloud row that say how it stands to this device's copy, and what the player is told of it; a packed row's name says what it goes on from. */
const ROW = "id, updated_at, turn, game_date, player_name";
type RowRead = CloudRow & { player_name: unknown };

/** The ids a game's rows have in the cloud (cloudPack.ts), from the game's own: one that is not a uuid never reached it. */
const rowIds = (id: string): string[] => (UUID.test(id) ? [id, packedId(id)] : [id]);

/** Which of a game's rows read are its plain one and its packed one, known by its name. */
function rowsIn(read: RowRead[]): CloudRows {
  const rows: CloudRows = { plain: null, packed: null };
  for (const { player_name, id, updated_at, turn, game_date } of read) {
    const line: CloudRow = { id, updated_at, turn, game_date };
    if (isPackedName(player_name)) rows.packed = { ...line, ...shortOf(player_name), over: player_name.over, line: player_name.line };
    else rows.plain = { ...line, ...shortOf(player_name) };
  }
  return rows;
}

/** The cloud's rows of a game, neither when it has none; "out" when the player's saves do not reach the cloud (signed out, the demo), "unread" when it did not answer. */
async function askCloud(id: string): Promise<{ rows: CloudRows } | "out" | "unread"> {
  // The cloud keys games by uuid: a game whose id is not one (a plain file brought in) never reached it.
  if (isDemo() || !UUID.test(id)) return "out";
  try {
    const supabase = await cloudClient();
    // Signed in, but the client's code or the session's renewal did not come: the cloud's copy is not known.
    if (!supabase || !(await cloudUserId())) return storedUserId() ? "unread" : "out";
    const { data, error } = await supabase.from("games").select(ROW).in("id", rowIds(id)).abortSignal(AbortSignal.timeout(ROW_WAIT_MS));
    return error ? "unread" : { rows: rowsIn(data as RowRead[]) };
  } catch {
    return "unread";
  }
}

/** A game as this row of the cloud holds it, with the row as it is now among those asked for before; "unreadable" when this version of the game cannot read it, "unread" when the cloud did not answer or has it no more. */
async function readCloudGame(id: string, from: CloudRow, rows: CloudRows = { plain: null, packed: null }): Promise<{ state: GameState; row: CloudRow; rows: CloudRows } | "unread" | "unreadable"> {
  try {
    const supabase = await cloudClient();
    if (!supabase) return "unread";
    const { data, error } = await whileHeard(GAME_SILENCE_MS, (signal) => supabase.from("games").select(`state, ${ROW}`).eq("id", from.id).abortSignal(signal).maybeSingle());
    if (error || !data) return "unread";
    const { state, ...read } = data as RowRead & { state: unknown };
    const { parseGameState } = await import("@/engine/schema");
    const parsed = parseGameState(await openedForm(state));
    const { plain, packed } = rowsIn([read]);
    return parsed ? { state: parsed, row: packed ?? plain!, rows: { plain: plain ?? rows.plain, packed: packed ?? rows.packed } } : "unreadable";
  } catch {
    return "unread";
  }
}

/** How this device's copy stands to the cloud's (compared). */
interface Met {
  stands: Standing;
  row: CloudRow;
  /** The rows as they were when last looked at. */
  rows: CloudRows;
  /** The cloud's game, where it was read. */
  state?: GameState;
  /** It was to be read and did not come, or this version cannot read it: `stands` is by the stamps and the turns alone. */
  unread?: "unread" | "unreadable";
}

/**
 * This device's copy against the cloud's (cloudCopy.ts against), by the games themselves where the marks do not settle it
 * (isSettled): the cloud's is read then, and the two have gone apart if the one said to go on from the other lacks its
 * last turn. `whole`: the cloud's game is needed, however it stands – but for one this copy has all of. It is read, too,
 * where an older version has played on beside a packed game, and its row does not say whether from the copy cut short.
 */
async function compared(id: string, mark: CloudMark, mine: GameState, rows: CloudRows, whole = false): Promise<Met | null> {
  const met = against(mark, mine, rows);
  if (!met) return null;
  const needed = !isSettled(mark, mine, met, rows) || (whole && (met.stands === "behind" || met.stands === "apart"));
  const unsaid = met.stands === "apart" && rows.packed !== null && met.row.id === rows.plain?.id && !met.row.short;
  if (!needed && !unsaid) return { ...met, rows };
  const read = await readCloudGame(id, met.row, rows);
  if (typeof read === "string") return { ...met, rows, ...(needed ? { unread: read } : {}) };
  // Written again between the two questions: it may stand another way by now, and to the other row.
  const now = against(mark, mine, read.rows)!;
  if (now.row.id !== read.row.id) return compared(id, mark, mine, read.rows, whole);
  const holds = isSettled(mark, mine, now, read.rows) || (now.stands === "behind" ? hasTurnsOf(read.state, mine) : hasTurnsOf(mine, read.state));
  const row: CloudRow = isCut(read.state) && !now.row.short ? { ...now.row, short: "part" } : now.row;
  return { stands: holds ? now.stands : "apart", row, rows: read.rows, state: read.state };
}

/** What stays of a mark where the cloud has this very copy: the games its next send is to wait for. */
const landed = (mark: CloudMark | null): CloudMark => (mark?.after ? { after: mark.after } : {});

/** What the player is told where this device's copy may not take the cloud's place. */
const troubleFrom = ({ stands, row, unread }: Met): CloudTrouble | null =>
  unread === "unreadable" ? { kind: unread } : stands === "behind" || stands === "apart" ? { kind: stands, ...row } : unread ? { kind: unread } : null;

/**
 * Cuts the plain copy that a packed game goes on from to what a version before packing needs (cloudPack.ts shortForm),
 * once: this version reads that row only where the packed one is gone. Its stamp stays, so all that the packed row (`over`)
 * and the devices' marks say of it stays true, and a copy that such a version has written there meanwhile, which has
 * another stamp, is left alone. Where this does not get through, the row stays whole until the game is opened again.
 * Never rejects.
 */
async function shortenPlain(id: string, plain: CloudRows["plain"], over: string | null | undefined): Promise<void> {
  if (!plain || plain.short === true || !over || stampOf(over) !== stampOf(plain.updated_at)) return;
  try {
    const whole = await readCloudGame(id, plain);
    if (typeof whole === "string") return;
    const short = shortForm(whole.state, whole.state.updatedAt);
    const supabase = await cloudClient();
    if (!short || !supabase) return;
    await supabase.from("games").update({ state: short, player_name: shortName(metaOf(short).playerName) }).eq("id", id).eq("updated_at", plain.updated_at);
  } catch {
    // the network: the next time the game is opened
  }
}

/**
 * A copy of a game as this tab plays it: the newest state not sent yet, the last one sent and when, a write under way, a
 * failed one. Its mark is its own: opened from another copy, the game gets another of these (openCopy).
 */
interface CloudCopy {
  waiting: GameState | null;
  sent: GameState | null;
  sentAt: number | null;
  sending: Promise<boolean> | null;
  failed: boolean;
  /** What the cloud is known to hold of this tab's copy (cloudCopy.ts); null while the tab has not read the device's line of it. */
  mark: CloudMark | null;
  /** The stamp of the copy on this device that is this tab's: another tab's, written since, is not given this one's mark. */
  stored: string | null;
  /** The browser's store refused the newest state: the one stored is an earlier one of this tab's. */
  refused: boolean;
  /** The last turn it has. */
  turn: number;
  /** Read last with turns the cloud's copy has not, which it goes on from, or as a game the cloud has never had: the page that opens it sends it, once (sendOpened). */
  unsent?: true;
  /** The game has been opened anew from another copy since: the turn that one had then (keepUnsent). */
  replaced?: number;
  /** Another tab has gone on with the game, which this one no longer writes; what it plays from there goes into the game `aside` (writeSave). */
  elsewhere?: true;
  aside?: Pick<GameState, "id" | "seed" | "title" | "createdAt">;
  trouble: CloudTrouble | null;
  /** The send of what was stored while the tab was hidden (markWaiting). */
  timer?: ReturnType<typeof setTimeout>;
}

/**
 * What the player is told of a game's cloud copy: it was not read when the game was opened; it is there, but not one this
 * version of the game reads; it goes on from this copy ("behind"), or has turns this copy does not and the other way
 * round ("apart") – over these three nothing is sent; or the game has outgrown the cloud's row even packed ("tooBig"), and
 * the cloud keeps an earlier turn of it, or none; or the account has as many games there as it may (CLOUD_GAMES), and this
 * one is not among them ("full"); or the cloud had only a copy without the longer texts of its earlier turns, and that is
 * the one opened ("short"). And one of this device: another tab has gone on with the game, and the turns of this one go into
 * a game of their own ("elsewhere").
 */
export type CloudTrouble = { kind: "unread" | "unreadable" | "tooBig" | "full" | "short" | "elsewhere" } | ({ kind: "behind" | "apart" } & CloudRow);

/**
 * The cloud copies of the games played in this tab, for Settings: how many games wait to be sent and how many of them can
 * be, a write under way or failed, one held back for the player's choice, one whose cloud copy this version cannot read,
 * one too big for the cloud, one there is no place for, the last sent.
 */
interface CloudView {
  waiting: number;
  sendable: number;
  sending: boolean;
  failed: boolean;
  apart: boolean;
  unreadable: boolean;
  tooBig: boolean;
  full: boolean;
  sentAt: number | null;
}

const IDLE: CloudView = { waiting: 0, sendable: 0, sending: false, failed: false, apart: false, unreadable: false, tooBig: false, full: false, sentAt: null };
/** The cloud has another copy of the game, and the player has not said yet which one goes on. */
const unchosen = (copy: CloudCopy) => copy.trouble?.kind === "behind" || copy.trouble?.kind === "apart";
/** Nothing of a copy is sent while the cloud holds one it does not go on from. */
const heldBack = (copy: CloudCopy) => unchosen(copy) || copy.trouble?.kind === "unreadable";
/** A game kept by a choice waits for the account whose cloud it is of (CloudMark `due`): under another its id would be taken there for good. */
const ofAnother = (copy: CloudCopy, account: string | null) => Boolean(copy.mark?.due) && copy.mark!.due !== account;
const copies = new Map<string, CloudCopy>();
/** The games whose cloud copy has just been taken in place of this tab's (takeCloudCopy), each with the last state the page wrote since: none of them is stored. */
const givenUp = new Map<string, GameState | null>();
const cloudListeners = new Set<() => void>();
let cloudView = IDLE;

function cloudChanged(): void {
  const all = [...copies.values()];
  // A delete the cloud has not taken waits to be sent as a game's change does – the signed-in account's, which its send can clear.
  const deletes = pendingOwn();
  cloudView = {
    waiting: all.filter((c) => c.waiting).length + deletes,
    sendable: all.filter((c) => c.waiting && !heldBack(c) && !ofAnother(c, storedUserId())).length + deletes,
    sending: all.some((c) => c.sending) || deleting !== null,
    failed: all.some((c) => c.failed),
    apart: all.some(unchosen),
    unreadable: all.some((c) => c.waiting && c.trouble?.kind === "unreadable"),
    tooBig: all.some((c) => c.waiting && c.trouble?.kind === "tooBig"),
    full: all.some((c) => c.waiting && c.trouble?.kind === "full"),
    sentAt: Math.max(0, ...all.map((c) => c.sentAt ?? 0)) || null,
  };
  for (const listener of cloudListeners) listener();
}

/** The signed-in account's pending deletes (none signed out). */
function pendingOwn(): number {
  const owner = storedUserId();
  return owner ? pendingIds(owner).size : 0;
}

let accountWatched = false;
/** Signing in or out changes whose pending deletes Settings counts. Signed out, there is no cloud copy to choose: the marks stay, and it is told of again after signing in. */
function watchAccount(): void {
  if (accountWatched || typeof window === "undefined") return;
  accountWatched = true;
  void cloudClient().then((supabase) =>
    supabase?.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") for (const copy of copies.values()) copy.trouble = null;
      cloudChanged();
    }),
  );
}

const subscribeCloud = (listener: () => void) => {
  cloudListeners.add(listener);
  watchAccount();
  return () => cloudListeners.delete(listener);
};

/** The cloud copies of the games played in this tab (CloudView). */
export const useCloudSaves = (): CloudView => useSyncExternalStore(subscribeCloud, () => cloudView, () => IDLE);

const newCopy = (mark: CloudMark | null, stored: string | null, turn: number): CloudCopy => ({ waiting: null, sent: null, sentAt: null, sending: null, failed: false, mark, stored, refused: false, turn, trouble: null });

function copyOf(id: string): CloudCopy {
  let copy = copies.get(id);
  if (!copy) copies.set(id, (copy = newCopy(null, null, 0)));
  return copy;
}

/** A game made on this device a moment ago: the cloud has none of it. */
function markNew(id: string): void {
  if (!isDemo()) copyOf(id).mark = { at: null };
}

/** Changes what the cloud is known to hold of this tab's copy, on this device too: a tab closed before the cloud's answer came leaves its send among the copy's own. */
function setMark(id: string, copy: CloudCopy, mark: CloudMark): void {
  copy.mark = mark;
  const { stored } = copy;
  // An earlier state than the one the mark is of, where the store refused that: writeCloud notes what it is to the cloud's.
  if (stored && !copy.refused) void localStore().then((store) => store.note(id, stored, mark)).catch(() => undefined);
}

function setTrouble(copy: CloudCopy, trouble: CloudTrouble | null): void {
  copy.trouble = trouble;
  cloudChanged();
}

/** What the player is to be told of a game's cloud copy (CloudTrouble), or null. */
export const cloudTroubleOf = (id: string): CloudTrouble | null => (copies.get(id)?.elsewhere ? ELSEWHERE : (copies.get(id)?.trouble ?? null));
const ELSEWHERE: CloudTrouble = { kind: "elsewhere" };
export const useCloudTrouble = (id: string): CloudTrouble | null => useSyncExternalStore(subscribeCloud, () => cloudTroubleOf(id), () => null);

let leaving = false;
/** Hiding or closing the tab sends what waits: a tab closed with a game in it is leaving the game too. */
function sendOnLeave(): void {
  if (leaving || typeof window === "undefined") return;
  leaving = true;
  const send = () => void sendToCloud();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") send();
  });
  window.addEventListener("pagehide", send);
}

/** A game's newest state, to be sent with the next send – unless it is the one already in the cloud. */
function markWaiting(state: GameState): void {
  if (isDemo()) return;
  const copy = copyOf(state.id);
  if (copy.sent === state || copy.waiting === state) return;
  copy.waiting = state;
  // Played on here while the cloud's copy goes on from an earlier moment of this one: each now has what the other does not.
  if (copy.trouble?.kind === "behind" && standing(copy.mark ?? {}, state, copy.trouble) === "apart") copy.trouble = { ...copy.trouble, kind: "apart" };
  sendOnLeave();
  // Nothing sends a hidden tab's changes – a minister's report that came after the player had left it: they go a little later by themselves.
  if (typeof document !== "undefined" && document.visibilityState === "hidden") {
    clearTimeout(copy.timer);
    copy.timer = setTimeout(() => void sendToCloud(state.id), HIDDEN_SEND_MS);
  }
  cloudChanged();
}
/** How long after a hidden tab's last change it is sent: the reports of one turn come one after another, and each send is the whole game. */
const HIDDEN_SEND_MS = 5_000;

/** Whether the cloud's copy a mark is of lies packed: the game's next ones do too. */
const goesPacked = (copy: CloudCopy): boolean => isOfPacked(copy.mark ?? {});

/** A game opened with turns the cloud has not: they go with the next send. One too big for the cloud is told of now, as that send may come only when the tab closes. */
function goesNext(copy: CloudCopy, state: GameState): void {
  markWaiting(state);
  void cloudForm(state, goesPacked(copy)).then(
    (form) => {
      if (!form && copy.waiting && !copy.trouble) setTrouble(copy, { kind: "tooBig" });
    },
    () => undefined,
  );
}

/**
 * Whether the account's cloud takes this game: one it has already always, a new one while there are fewer than CLOUD_GAMES.
 * Two are never refused: the copy kept by a choice between two, which the one that goes on waits for (keptFirst), and a
 * game this browser's store has not taken, which would be nowhere. Where the cloud does not say, the write itself does.
 */
async function hasRoom(copy: CloudCopy, id: string): Promise<boolean> {
  if (isDemo() || !UUID.test(id) || copy.mark?.due || copy.refused) return true;
  try {
    const supabase = await cloudClient();
    if (!supabase || !(await cloudUserId())) return true;
    // A game deleted here has given its place, whether or not the cloud has heard of it. Its delete goes with every send
    // (sendToCloud) and is not waited for: a cloud that does not answer it would hold this game too. Asked before the list
    // and after it, as one that lands in between is in the list and waits no more.
    const given = pendingIds();
    // Every row's id and nothing else; a game's two rows are one game. The most rows an answer has is Supabase's own limit.
    const { data } = await supabase.from("games").select("id").limit(1000);
    const games = new Set((data ?? []).map((row) => gameIdOf(row.id as string)));
    if (games.has(id)) return true;
    for (const deleted of [...given, ...pendingIds()]) games.delete(deleted);
    return games.size < CLOUD_GAMES;
  } catch {
    return true;
  }
}

/** Tells the player of a game the cloud has no place for while it is open: its first send comes only as it is left. */
async function tellIfFull(id: string): Promise<void> {
  const copy = copies.get(id);
  if (!copy || (await hasRoom(copy, id))) return;
  if (copies.get(id) === copy && copy.waiting && !copy.trouble) setTrouble(copy, { kind: "full" });
}

/** The cloud has a place again: the games it had none for are sent. */
function sendFull(): void {
  for (const [id, copy] of copies) if (copy.trouble?.kind === "full" && copy.waiting) void sendToCloud(id);
}

async function writeCloud(copy: CloudCopy, state: GameState): Promise<boolean> {
  // Deleted on this device since (its cloud copy gone or going): a state still waiting here or in another tab stays unsent.
  if (readDeletes().has(state.id)) {
    copy.failed = false;
    if (copy.waiting === state) copy.waiting = null;
    return true;
  }
  const supabase = await getSupabase();
  const userId = supabase ? await cloudUserId() : null;
  if (!supabase || !userId) return false;
  if (ofAnother(copy, userId)) {
    copy.failed = false;
    return false;
  }
  const written = await placeInCloud(supabase, userId, copy, state);
  copy.failed = written === "failed";
  if (written === "written") {
    copy.sent = state;
    copy.sentAt = Date.now();
    if (copy.waiting === state) copy.waiting = null;
    const before = copy.mark ?? {};
    setMark(state.id, copy, levelAt(state.updatedAt, before));
    // The store refused this state: the earlier one it holds is all in the cloud's copy now, which goes on from it – not the other way round.
    const { stored, refused } = copy;
    if (stored && refused && stampOf(state.updatedAt) >= stampOf(stored)) {
      const then = levelAt(stored, { ...before, sent: before.sent?.filter((each) => stampOf(each) <= stampOf(stored)) });
      void localStore().then((store) => store.note(state.id, stored, then)).catch(() => undefined);
    }
    copy.trouble = null;
    // Deleted here or in another tab while this write was on its way: the write may have landed after the delete and
    // put the game back, so its delete waits again and goes now.
    const deleted = readDeletes().get(state.id);
    if (deleted) {
      updateDeleted(state.id, { done: false, rev: deleted.rev + 1 });
      void sendDeletes();
    }
  } else {
    // What the game's opening found while it was being packed – another device's turns – is the player's to settle first.
    if ((written === "tooBig" || written === "full") && !heldBack(copy)) copy.trouble = { kind: written };
    // Nor does the copy that went on wait for one that cannot go: it stays on this device, and its own page says so.
    if ((written === "tooBig" || written === "full") && copy.mark?.due) setMark(state.id, copy, { ...copy.mark, due: undefined });
  }
  return written === "written";
}

/** Postgres's own code for a row whose key is there already (unique_violation). */
const TAKEN = "23505";
/** The stamp of the plain copy a packed row names (cloudPack.ts PackedName), as PostgREST reads it out of the name. */
const OVER = "player_name->>over";
/** And for one that breaks a rule of the table (check_violation), with the name Postgres gave the state's limit of size. */
const BROKEN_RULE = "23514";
const STATE_LIMIT = "games_state_check";
/** What the server's own limit on an account is to say, once it has one (docs/todo.md): a version that is out by then tells the player of it as of the game's own. */
const NO_ROOM = "games_full";

/**
 * Writes a game's row: over the cloud's copy only if this one goes on from it, in one statement, so that another device
 * writing at the same moment is not written over either; as a new row where there was none. "apart" leaves the cloud as it
 * is and the player to choose, "tooBig" and "full" leave it too (CloudTrouble).
 *
 * A packed game is written in its own row (cloudPack.ts), and the plain one stays, cut short once the packed one is there. What happens to that one meanwhile is
 * not looked at with every write: the packed row names the stamp of it that it goes on from, so a plain copy played on by
 * an older version is seen with the next look at the cloud, on any device, whichever of the two was written last. What the
 * player settles of it on one device is written in that name under the same stamp (noteSettled), so a write names what it
 * knows there too: another's answer is not undone by a tab that has not heard of it.
 */
async function placeInCloud(supabase: SupabaseClient, userId: string, copy: CloudCopy, state: GameState): Promise<"written" | "failed" | "apart" | "tooBig" | "full"> {
  type Answer = "written" | "refused" | "failed" | "tooBig" | "full";
  const meta = metaOf(state);
  let form = await cloudForm(state, goesPacked(copy));
  if (!form) return "tooBig";
  const write = async (form: GameState | PackedGame, isNew: boolean, over = copy.mark?.plain ?? null): Promise<Answer> => {
    const packed = isPacked(form);
    const id = packed ? packedId(state.id) : state.id;
    const row = {
      owner: userId,
      scenario_id: meta.scenarioId,
      player: meta.player,
      player_name: packed ? packedName(meta.playerName, copy.mark?.plain ?? null, lineOf(copy.mark ?? {}), isCut(state)) : isCut(state) ? shortName(meta.playerName, "part") : meta.playerName,
      game_date: meta.date,
      turn: meta.turn,
      state: form,
      updated_at: state.updatedAt,
    };
    const overKnown = () => {
      const known = supabase.from("games").update(row).eq("id", id).in("updated_at", stampsOf(copy.mark ?? {}));
      if (!packed) return known;
      return over === null ? known.is(OVER, null) : known.eq(OVER, over);
    };
    const { data, error } = isNew ? { data: [row], error: (await supabase.from("games").insert({ id, ...row })).error } : await overKnown().select("updated_at");
    // A condition no row meets is not an error: the rows written are counted.
    if (!error) return data?.length ? "written" : "refused";
    if (error.code === TAKEN) return "refused";
    if (error.message === NO_ROOM) return "full";
    return error.code === BROKEN_RULE && error.message.includes(STATE_LIMIT) ? "tooBig" : "failed";
  };

  const known = stampsOf(copy.mark ?? {}).length > 0;
  if (!known && !(await hasRoom(copy, state.id))) return "full";
  // With the state, the earlier one the browser's store holds where it refused this one: this goes on from that too.
  const earlier = copy.refused && copy.stored ? sending(copy.mark ?? {}, copy.stored) : (copy.mark ?? {});
  setMark(state.id, copy, sending(earlier, state.updatedAt));
  // What the mark says of the cloud's copy is enough to write over it, or to make the first one. Not for a game packed
  // for the first time: its row says which stamp of the plain one it goes on from, so the cloud is asked first; nor for
  // one brought back while its delete waits, whose packed row a plain copy sent now would lie beside.
  const tried = isPacked(form) === goesPacked(copy) && !copy.mark?.over;
  const first: Answer = tried ? await write(form, !known) : "refused";
  if (first === "written" || first === "failed" || first === "full") return first;
  if (first === "tooBig") form = isPacked(form) ? null : await cloudForm(state, true);
  if (!form) return "tooBig";

  const asked = await askCloud(state.id);
  if (typeof asked === "string") return "failed";
  const met = await compared(state.id, copy.mark ?? {}, state, asked.rows);
  const trouble = met && troubleFrom(met);
  // Whether it goes on from the cloud's copy is not known, as that one did not come: the next send asks again.
  if (trouble?.kind === "unread") return "failed";
  if (trouble) {
    copy.trouble = trouble;
    return "apart";
  }
  const rows = met?.rows ?? asked.rows;
  // Gone from the cloud since it was last there, it comes back as a new one does.
  if (known && !rows.plain && !rows.packed && !(await hasRoom(copy, state.id))) return "full";
  setMark(state.id, copy, goingOn(copy.mark ?? {}, rows));
  // Another device has packed it, and this one goes on from that copy.
  if (!isPacked(form) && rows.packed) form = await cloudForm(state, true);
  /** The copy a version before packing can open, where the cloud has none (cloudPack.ts shortForm): it goes before the packed one, which names it. Null where there can be none. */
  const placeShort = async (): Promise<CloudRow | null | "failed" | "full"> => {
    const short = shortForm(state);
    if (!short) return null;
    const { updatedAt: updated_at, turn, date: game_date } = short;
    // Should its answer be lost, the next look finds a copy this one goes on from.
    setMark(state.id, copy, sending(copy.mark ?? {}, updated_at));
    const { error } = await supabase.from("games").insert({ id: state.id, owner: userId, scenario_id: meta.scenarioId, player: meta.player, player_name: shortName(meta.playerName), game_date, turn, state: short, updated_at });
    if (!error) return { id: state.id, updated_at, turn, game_date };
    if (error.message === NO_ROOM) return "full";
    // Too big by the table's own count: the packed game goes without it. Not so where the id is taken: by another device
    // just now, or by another account, whose row this one does not see – the game's packed row would be out of that one's reach for good.
    return error.code === BROKEN_RULE ? null : "failed";
  };
  /** Over the row as it is now, or as a new one: the first packed copy, or one put back that another device deleted. */
  const place = async (form: GameState | PackedGame): Promise<Answer> => {
    if (isPacked(form) && !rows.packed) {
      const plain = rows.plain ?? (await placeShort());
      if (plain === "failed" || plain === "full") return plain;
      setMark(state.id, copy, packedOver(copy.mark ?? {}, plain));
    }
    return write(form, isPacked(form) ? !rows.packed : !rows.plain, rows.packed?.over);
  };
  // Refused as new, with no row of this account's there: it is another account's.
  if (tried && first === "refused" && !known && !met) return "failed";
  let answer: Answer = form ? await place(form) : "tooBig";
  if (answer === "tooBig" && form && !isPacked(form)) {
    form = await cloudForm(state, true);
    if (form) answer = await place(form);
  }
  if (answer === "written" && isPacked(form)) void shortenPlain(state.id, rows.plain, copy.mark?.plain);
  // Refused twice, another device was writing just then: the next send looks again.
  return answer === "refused" ? "failed" : answer;
}

/** Sends one game's waiting state, after any send of it under way: two writes of one game never race. */
async function sendCopy(copy: CloudCopy): Promise<boolean> {
  while (copy.sending) await copy.sending;
  const state = copy.waiting;
  if (!state) return !copy.failed;
  if (heldBack(copy)) return false;
  const send = async () => {
    if (!(await keptFirst(state.id, copy))) {
      // Signed out, nothing is sent and nothing has failed.
      copy.failed = (await cloudUserId()) !== null;
      return false;
    }
    // Played on while the other one was sent: the newest goes.
    return writeCloud(copy, copy.waiting ?? state);
  };
  const sending = send()
    .catch(() => {
      copy.failed = true;
      return false;
    })
    .then(async (landed) => {
      if (!landed) await keepUnsent(copy, state);
      return landed;
    });
  copy.sending = sending;
  cloudChanged();
  try {
    return await sending;
  } finally {
    copy.sending = null;
    cloudChanged();
  }
}

/**
 * A send of a copy did not land, and the game has been opened anew from another copy since it began: nobody is asked about
 * this one any more, so the turns only it has become a game of their own.
 */
async function keepUnsent(copy: CloudCopy, state: GameState): Promise<void> {
  const now = copies.get(state.id);
  if (!now || now === copy) return;
  const last = copy.waiting ?? state;
  copy.waiting = null;
  // Not by the turn that one has now: it may have been played on while this send was on its way.
  if (copy.trouble?.kind === "apart" || last.turn > (copy.replaced ?? now.turn)) await keepAside(last);
}

/** Whether a game kept by a choice between two copies is still to reach the cloud: not once it is there, was too big for it, or has been deleted, here or in another tab. */
async function isDue(id: string): Promise<boolean> {
  if (readDeletes().has(id)) return false;
  const copy = copies.get(id);
  // Played on by another device since: it had landed, though its answer was lost.
  if (copy && heldBack(copy)) return false;
  const mark = copy ? copy.mark : (await (await localStore()).meta(id))?.cloud;
  return Boolean(mark?.due);
}

/**
 * Of two copies of a game the player went on with one, and this is it: the other, kept as a game of its own, is sent
 * first – each one kept so, where the player has chosen more than once. Until it has landed the turns only it has are in
 * the cloud's row this one would be written over, or nowhere but on this device. False when one did not land: this copy
 * waits for the next send, however often the page is closed meanwhile.
 */
async function keptFirst(id: string, copy: CloudCopy): Promise<boolean> {
  const after = copy.mark?.after;
  if (!after?.length) return true;
  const anyDue = async () => (await Promise.all(after.map(isDue))).some(Boolean);
  if (await anyDue()) {
    await sendDue();
    await Promise.all(after.map((each) => copies.get(each)?.sending));
    if (await anyDue()) return false;
  }
  if (copy.mark?.after === after) setMark(id, copy, { ...copy.mark, after: undefined });
  return true;
}

let gathering: Promise<void> | null = null;
/** Queues the account's games kept by such a choice that this tab has not sent: a reload or a closed tab cut that off, and nothing but the player opening them would send them again. */
function gatherDue(owner: string): Promise<void> {
  gathering ??= (async () => {
    const store = await localStore();
    for (const { id, cloud } of await store.list()) {
      if (cloud?.due !== owner || copies.has(id)) continue;
      const kept = await store.read(id);
      const { parseGameState } = await import("@/engine/schema");
      const state = kept && parseGameState(kept.state);
      // Opened, sent or deleted while it was read.
      if (!state || !(await store.meta(id)) || copies.has(id)) continue;
      openCopy(id, kept.meta, undefined);
      markWaiting(state);
    }
  })()
    .catch(() => undefined)
    .finally(() => {
      gathering = null;
    });
  return gathering;
}

/** Starts the sends of the games kept by a choice between two copies that the cloud does not have yet (keptGame): with every game opened, and every list. Never rejects. */
async function sendDue(): Promise<void> {
  const owner = await cloudUserId().catch(() => null);
  if (!owner) return;
  await gatherDue(owner);
  for (const [id, copy] of copies) if (copy.mark?.due === owner && copy.waiting && !copy.sending) void sendToCloud(id);
}

/** Sends the games' newest states to the cloud now – one game's, or every one waiting: on leaving a game, and from Settings' button. False when one could not be sent. */
export async function sendToCloud(id?: string): Promise<boolean> {
  // The deletes the cloud did not take go with every send; a send of one game does not wait for them.
  const deletes = sendDeletes();
  const aside = id && copies.get(id)?.aside?.id;
  const due = [...copies].filter(([key, copy]) => (!id || key === id || key === aside) && (copy.waiting || copy.sending)).map(([, copy]) => copy);
  const sent = (await Promise.all(due.map(sendCopy))).every(Boolean);
  return id ? sent : sent && (await deletes);
}

/**
 * Sends a game a turn of which is over and stored on this device: once a turn, behind the play. A page that is closed may
 * not get to send it, as the browser drops a request with its page, and one it would keep holds 64 KB (the Fetch
 * standard's keepalive). The next turn does not wait for it: a send still on its way then is followed by one of the newest
 * state, and one that failed waits for the next. Never rejects.
 */
export async function sendTurn(id: string): Promise<void> {
  // Signed out nothing goes, and the cloud's code is not fetched for it.
  if (isDemo() || !storedUserId()) return;
  // Writing a long game out holds the page up for a moment: not while the turn's report opens.
  await new Promise<void>((resolve) => void whenIdle(resolve));
  await sendToCloud(id);
}

/**
 * Sends a game opened with turns the cloud has not, or one it has never had: the window was closed before its last send
 * got there, and another device would go on from an older turn, or have no game, until the next one here is over. Once an
 * opening, behind the play; one that does not get there goes with the next send. Never rejects.
 */
async function sendOpened(id: string, copy: CloudCopy): Promise<void> {
  if (!copy.unsent) return;
  copy.unsent = undefined;
  try {
    await new Promise<void>((resolve) => void whenIdle(resolve));
    // Left and opened again at once: the send of the page left may be bringing this very state.
    while (copy.sending) await copy.sending;
    const { waiting, mark, trouble } = copy;
    if (copies.get(id) !== copy || !waiting || trouble) return;
    if (mark?.at && stampOf(mark.at) === stampOf(waiting.updatedAt)) {
      copy.waiting = null;
      cloudChanged();
      return;
    }
    await sendToCloud(id);
  } catch {
    // Nothing is lost: it waits for the next send.
  }
}

/**
 * Looks at the cloud's copy of the game open in this tab again – the tab is back in front, or the browser online: another
 * device may have played on meanwhile, and the player hears of it before playing on here, not after. `mine` gives the
 * game as it stands once the cloud has answered.
 */
export async function checkCloud(id: string, mine: () => GameState | null): Promise<void> {
  const copy = copies.get(id);
  // Not opened from the store, or its copy there given up: there is nothing to compare.
  if (!copy?.mark || copy.elsewhere || held.has(id) || givenUp.has(id)) return;
  while (copy.sending) await copy.sending;
  const asked = await askCloud(id);
  const state = mine();
  if (typeof asked === "string" || !state || copies.get(id) !== copy || copy.sending) return;
  const first = against(copy.mark, state, asked.rows);
  const told = copy.trouble;
  // Still the copy this version cannot read, or the one the player has been told of: it is not read again with every look.
  if (first && (told?.kind === "unreadable" || (told && "updated_at" in told && told.id === first.row.id && stampOf(told.updated_at) === stampOf(first.row.updated_at)))) {
    const isMine = (first.stands === "same" || first.stands === "ahead") && isSettled(copy.mark, state, first, asked.rows);
    if (!isMine) {
      if (first.stands === "apart" && told.kind === "behind") setTrouble(copy, { ...told, kind: "apart" });
      return;
    }
  }
  const met = await compared(id, copy.mark, state, asked.rows);
  const now = mine();
  if (!now || copies.get(id) !== copy || copy.sending) return;
  // Played on here while the cloud's game was read: one that went on from this copy has gone apart from it.
  const playedOn = stampOf(now.updatedAt) !== stampOf(state.updatedAt);
  const stands = !met || (playedOn && met.stands === "same") ? "ahead" : playedOn && met.stands === "behind" ? "apart" : met.stands;
  const trouble = met && troubleFrom({ ...met, stands });
  if (trouble) {
    setTrouble(copy, trouble);
    return;
  }
  const rows = met?.rows ?? asked.rows;
  // The cloud has this very state: a send whose answer was lost had landed. Or this one goes on from it, as the games themselves have said.
  if (stands === "same") setMark(id, copy, goingOn(landed(copy.mark), rows));
  else if (met?.state) setMark(id, copy, goingOn(copy.mark, rows));
  // There was no place for the game, and there may be by now: another tab or device has deleted one.
  if (copy.trouble?.kind === "full" && !met) {
    if (await hasRoom(copy, id)) void sendToCloud(id);
    return;
  }
  // A game too big for the cloud, or with no place there, stays so until a send of it lands; one opened from a short copy is that until then.
  if (!copy.trouble || copy.trouble.kind === "short" || ((copy.trouble.kind === "tooBig" || copy.trouble.kind === "full") && stands === "ahead")) return;
  // Not read when the game was opened, read now: what this device has and the cloud does not goes with the next send.
  if (copy.trouble.kind === "unread") {
    if (stands === "ahead") {
      setMark(id, copy, goingOn(copy.mark, rows));
      goesNext(copy, stamp(now));
    }
  }
  setTrouble(copy, null);
  if (!met) void tellIfFull(id);
}

/** A game under a new id, going on from the same point: its dice are kept, so another course does not reroll the world's elections and coups. */
function copiedGame(state: GameState, title: string | undefined): GameState {
  const now = new Date().toISOString();
  const copied: GameState = { ...structuredClone(state), id: newGameId(), seed: state.seed ?? state.id, ...(title ? { title: title.slice(0, 120) } : {}), createdAt: now, updatedAt: now };
  markNew(copied.id);
  return copied;
}

/** The copy of a game that does not go on, as a game of its own: marked as one the signed-in account's cloud is still to get, until it has it (sendDue, keptFirst). */
function keptGame(state: GameState, title: string | undefined): GameState {
  // By the session this browser keeps: one that has to be renewed first may take half a minute, and until the game is stored a closed tab loses it.
  const due = isDemo() ? null : storedUserId();
  const kept = copiedGame(state, title);
  if (due) copyOf(kept.id).mark = { at: null, due };
  return kept;
}

/** The cloud's copy that the player chooses against this device's. */
interface OtherCopy {
  state: GameState;
  row: CloudRow;
  rows: CloudRows;
  stands: "behind" | "apart";
  /** Beside a plain row played on by itself lies the packed one, which this device's copy goes on from (cloudCopy.ts against), as it was when read. */
  beside: CloudRow | null;
}

/**
 * The cloud's copy the player was shown, read whole. Null when it could not be, or is not the one there now: the player is
 * told of that one then, and chooses again. "settled" when nothing is left to choose: another device has settled it, or
 * the cloud has that copy no more, and this device's goes on.
 */
async function readOther(mine: GameState, copy: CloudCopy): Promise<OtherCopy | "settled" | null> {
  const shown = copy.trouble;
  while (copy.sending) await copy.sending;
  const asked = await askCloud(mine.id);
  if (typeof asked === "string") return null;
  const met = await compared(mine.id, copy.mark ?? {}, mine, asked.rows, true);
  if (met?.unread) {
    if (met.unread === "unreadable") setTrouble(copy, { kind: "unreadable" });
    return null;
  }
  if (!met || met.stands === "same" || met.stands === "ahead") {
    setMark(mine.id, copy, goingOn(met?.stands === "same" ? landed(copy.mark) : (copy.mark ?? {}), met?.rows ?? asked.rows));
    setTrouble(copy, null);
    return "settled";
  }
  const { stands, row, rows, state } = met;
  if (!state || (shown && "updated_at" in shown && !(shown.id === row.id && stampOf(shown.updated_at) === stampOf(row.updated_at)))) {
    setTrouble(copy, { kind: stands, ...row });
    return null;
  }
  // Turns the cloud has only without their longer texts, and this device whole.
  return { state: withTextsOf(state, mine), row, rows, stands, beside: row.id === rows.plain?.id ? rows.packed : null };
}

/**
 * The player goes on with the cloud's copy: it takes this device's place, and what was played here and is not in it is
 * kept as a game of its own under the name given. The page then opens the game anew – until it does, nothing it still
 * writes of the copy given up is stored. False when the cloud did not answer, its copy is another one by now, or the game
 * made of this device's copy could be kept nowhere: all is as it was – but for that game, where the cloud did not say what
 * became of the packed row.
 */
export async function takeCloudCopy(mine: GameState, title: string): Promise<boolean> {
  const { id } = mine;
  const copy = copyOf(id);
  givenUp.set(id, null);
  let kept: GameState | null = null;
  try {
    const cloud = await readOther(mine, copy);
    // The player has left the page and opened the game again meanwhile (readSave): the choice is asked there anew.
    if (!givenUp.has(id)) return false;
    if (!cloud || cloud === "settled") throw new Error("no choice");
    if (cloud.stands === "apart") {
      kept = keptGame(mine, title);
      await writeSave(kept, { cloud: "later" });
    }
    // The game goes on from its plain row again: the packed one, whose turns are all in the game just made, or in one kept
    // by a choice before this, would only be asked about anew. It goes once the cloud has those games. Where the one just
    // made is too big for the cloud it stays, as the last of these turns there, and the player is asked of it once more.
    if (cloud.beside) {
      const there = !kept || (await sendToCloud(kept.id));
      if ((kept && (await isDue(kept.id))) || !(await keptFirst(id, copy)) || !givenUp.has(id)) throw new Error("not yet");
      const row = there ? await dropRow(id, cloud.beside) : "gone";
      // It may be gone, and what this device has with it: the game just made is then the only one with these turns.
      if (row === "unknown") kept = null;
      if (row !== "gone") throw new Error(row);
    }
    // Opened anew while the cloud was waited for: the page there has this device's copy, and may have played on.
    if (!givenUp.has(id)) return false;
    // What was played here is safe now, in the game just made or in the cloud's copy. Where the store has no room for that
    // one beside the one it replaces, the old one goes first; refused still, the page opens the cloud's copy from the cloud.
    const { plain, packed } = cloud.rows;
    const mark: CloudMark = packed && !cloud.beside ? goingOnFrom(cloud.row, copy.mark ?? {}, mine, cloud.rows) : { at: cloud.row.updated_at };
    // This device's turns may be the plain row's, which no device of this version looks at once the packed row says that they
    // are settled: they are in the cloud's keeping only when the game made of them is there. The packed row waits for it.
    if (plain && packed && !cloud.beside && partedRows(cloud.rows) && mark.plain === plain.updated_at) {
      const settle = () => noteSettled(packed, metaOf(cloud.state).playerName, plain.updated_at);
      if (!kept) void settle();
      else {
        mark.after = [...(copy.mark?.after ?? []), kept.id];
        void sendToCloud(kept.id).then((there) => (there ? settle() : undefined));
      }
    }
    const store = await localStore();
    const put = () => store.put(id, cloud.state, { ...metaOf(cloud.state), cloud: mark });
    const stored = await put()
      .catch(async () => {
        await store.remove(id);
        await put();
      })
      .then(() => true, () => false);
    copies.set(id, newCopy(mark, stored ? cloud.state.updatedAt : null, cloud.state.turn));
    cloudChanged();
    return true;
  } catch {
    if (kept) await deleteSave(kept.id);
    const last = givenUp.get(id);
    givenUp.delete(id);
    if (last) await writeSave(last, { cloud: "later" }).catch(() => undefined);
    return false;
  }
}

/**
 * Takes a game's packed row out of the cloud, as it was when it was read: one written since stays. A delete with no answer
 * may have been done all the same, so the cloud is asked: "there" when the row is, "unknown" when that has no answer either.
 */
async function dropRow(id: string, row: CloudRow): Promise<"gone" | "there" | "unknown"> {
  try {
    const supabase = await cloudClient();
    if (supabase && !(await supabase.from("games").delete().eq("id", row.id).eq("updated_at", row.updated_at).abortSignal(AbortSignal.timeout(ROW_WAIT_MS))).error) return "gone";
  } catch {
    // the network: as no answer
  }
  const asked = await askCloud(id);
  if (typeof asked === "string") return "unknown";
  return asked.rows.packed ? "there" : "gone";
}

/**
 * The player has gone on with the packed game and settled what was played on the plain row beside it: the packed row says
 * so, and has that copy in its past, for the other devices not to ask again. Its stamp stays, as its game does. Not done, each of them asks for itself.
 */
async function noteSettled(packed: NonNullable<CloudRows["packed"]>, name: SaveMeta["playerName"], over: string): Promise<void> {
  try {
    const supabase = await cloudClient();
    await supabase?.from("games").update({ player_name: packedName(name, over, lineOver(packed.line, over), Boolean(packed.short)) }).eq("id", packed.id).eq("updated_at", packed.updated_at);
  } catch {
    // the network: the next device asks
  }
}

/**
 * The player goes on with this device's copy: the cloud's is kept as a game of its own under the name given, and this one
 * may be written over it once that game is in the cloud (keptFirst). False when the cloud did not answer, its copy is
 * another one by now, or could be kept nowhere: all is as it was.
 */
export async function keepThisCopy(mine: GameState, title: string): Promise<boolean> {
  const { id } = mine;
  const copy = copyOf(id);
  const cloud = await readOther(mine, copy);
  if (!cloud || cloud === "settled") return cloud !== null;
  const kept = keptGame(cloud.state, title);
  try {
    await writeSave(kept, { cloud: "later" });
  } catch {
    copies.delete(kept.id);
    cloudChanged();
    return false;
  }
  setMark(id, copy, { ...goingOnFrom(cloud.row, copy.mark ?? {}, mine, cloud.rows), after: [...(copy.mark?.after ?? []), kept.id] });
  setTrouble(copy, null);
  return true;
}

/**
 * How this state of a game stands to the one another tab has stored since: "apart" when each has turns the other does not,
 * "behind" when only the stored one has. Null when this one has them all, and may take its place.
 */
async function toStored(store: Awaited<ReturnType<typeof localStore>>, state: GameState): Promise<"apart" | "behind" | null> {
  const { parseGameState } = await import("@/engine/schema");
  const there = parseGameState(await store.get(state.id));
  if (!there || hasTurnsOf(state, there)) return null;
  return hasTurnsOf(there, state) ? "behind" : "apart";
}

/** When the cloud copy is written: at once, or – a game being played – after a turn, when the player leaves it or presses Settings' button. */
type CloudPace = "now" | "later";

/**
 * Writes the save locally, and to the cloud at once or later. Throws only if neither worked. A state from before the
 * game was deleted on this device (a tab that still had it open, left) writes nothing. A page says that it is the one
 * writing (`of`, openPage): once the game has been opened anew, by another page or from another copy, it is not its any more.
 *
 * Nor does it take the place of turns another tab has stored since: those stay in the game's own place, where every
 * device finds them. While this tab has no turn that is not there, nothing of it is written; the first one goes into a
 * game of its own, and every save after it.
 */
export async function writeSave(played: GameState, { cloud: pace = "now", of }: { cloud?: CloudPace; of?: OpenedPage | null } = {}): Promise<{ local: boolean; cloud: boolean }> {
  // Every write says which version of the game wrote it: the lists show it, an exported file carries it.
  const state = stamp(played);
  // The player went on with the cloud's copy: what the page still writes is the one given up.
  if (givenUp.has(state.id)) {
    givenUp.set(state.id, state);
    return { local: false, cloud: false };
  }
  const finished = Boolean(of && state.turn > of.turn);
  if (of) of.turn = state.turn;
  const aside = (of ? of.copy : copies.get(state.id))?.aside;
  // The game of this tab's own, until it is opened by itself.
  if (aside && !pages.has(aside.id)) return writeSave({ ...state, ...aside }, { cloud: pace });
  const left = async () => {
    // A turn that finished after its page was left is a turn all the same: a game of its own. A biography or a report is not,
    // nor is a turn of a game deleted since (deleteSave leaves this tab no copy of it).
    if (finished && copies.has(state.id) && !readDeletes().has(state.id)) await keepAside(state, of?.asideTitle);
    return { local: false, cloud: false };
  };
  if (aside || (of && (pages.get(state.id) !== of || copies.get(state.id) !== of.copy))) return left();
  // One played or brought in since (from its file) is the player's again.
  const deleted = readDeletes().get(state.id);
  if (deleted) {
    if (stampOf(state.updatedAt) <= deleted.at) return { local: false, cloud: false };
    // Its delete has not reached the cloud yet: what the player deleted there is still there, and this one takes its place.
    const copy = copyOf(state.id);
    if (!deleted.done && !copy.mark?.at) copy.mark = { at: null, over: seenBy(deleted) };
    forgetDeleted(state.id);
  }
  // A held game's newest state is what a load answers with, and what writeHeld writes, until it is written.
  if (held.has(state.id)) held.set(state.id, state);
  let local = false;
  let own: GameState | null = null;
  try {
    const store = await localStore();
    if (isDemo()) await store.put(state.id, state, metaOf(state));
    else {
      const copy = copyOf(state.id);
      const there = await store.meta(state.id);
      copy.mark ??= there?.cloud ?? {};
      const stands = there && there.updatedAt !== copy.stored ? await toStored(store, state) : null;
      // Deleted, or opened anew, while the store was asked.
      if (copies.get(state.id) !== copy && (of || readDeletes().has(state.id))) return await left();
      if (stands) {
        copy.elsewhere = true;
        copy.waiting = null;
        cloudChanged();
        if (stands === "behind") return { local: false, cloud: false };
        own = keptGame(state, of?.asideTitle ?? state.title);
        copy.aside = { id: own.id, seed: own.seed, title: own.title, createdAt: own.createdAt };
      } else {
        copy.turn = state.turn;
        // This tab's from now on, for a send that lands while the store writes; refused, the store keeps the one before.
        const before = copy.stored;
        copy.stored = state.updatedAt;
        try {
          await store.put(state.id, state, { ...metaOf(state), cloud: copy.mark });
          copy.refused = false;
        } catch (error) {
          if (copy.stored === state.updatedAt) Object.assign(copy, { stored: before, refused: true });
          throw error;
        }
      }
    }
    local = true;
  } catch {
    local = false;
  }
  if (own) return writeSave(own, { cloud: pace });
  markWaiting(state);
  // Not kept on this device, the game goes to the cloud now.
  const cloud = !isDemo() && (pace === "now" || !local) ? await sendToCloud(state.id) : false;
  if (!local && !cloud) throw new Error("The game could not be saved anywhere.");
  // Saved: a held game is read from the store from now on, unless a newer state of it is still on its way there.
  if (held.get(state.id) === state) held.delete(state.id);
  return { local, cloud };
}

/**
 * Whether a game of this id is the player's still: made in this tab, kept on
 * this device or in the cloud. One deleted here is not, whatever its cloud rows
 * say while the delete is on its way: its file brings it back under its own
 * id, and the delete gives way to it. A cloud that does not answer counts as
 * having the game – so it does for one a version before packing deleted, which
 * may have left its packed row (DeleteEntry).
 */
async function taken(id: string): Promise<boolean> {
  if (held.has(id)) return true;
  const deleted = readDeletes().get(id);
  const waits = deleted !== undefined && !deleted.done;
  if (waits && deleted.packed !== undefined) return false;
  const raw = await (await localStore()).get(id).catch(() => null);
  if (raw) return true;
  const supabase = await cloudClient();
  if (!supabase || !(await cloudUserId())) return waits;
  const { data, error } = await supabase.from("games").select("id").in("id", rowIds(id));
  return Boolean(data?.length) || Boolean(error);
}

/**
 * A save file brought back in (Home's import). It never takes the place of a
 * game the player has (PM's rule of 19 November: an import over a game of the
 * same id replaced it, and the turns played since were lost with no copy). A
 * file whose game is still here – on this device or in the cloud – comes in
 * beside it as a new game: a new id, the name the
 * caller gives a copy, its dice kept as a copy keeps them (duplicateSave). A
 * game the player does not have comes in under its own id. Either way it is
 * stamped now; the rest is as the file has it, and it goes to the cloud with
 * the game's next send.
 */
export async function importGame(state: GameState, copyTitle: string, now = new Date()): Promise<GameState> {
  const stamp = now.toISOString();
  const imported: GameState = (await taken(state.id))
    ? { ...state, id: newGameId(), seed: state.seed ?? state.id, title: copyTitle.slice(0, 120), createdAt: stamp, updatedAt: stamp }
    : { ...state, updatedAt: stamp };
  markNew(imported.id);
  await writeSave(imported, { cloud: "later" });
  return imported;
}

/** A game deleted on this device: `cloud` settles true once its cloud copy is gone (or it had none), false while that waits. */
interface DeletedHere {
  cloud: Promise<boolean>;
}

/**
 * Deletes a game on this device at once, and in the cloud as soon as the cloud answers; `seen` is what the player saw of
 * it there (the list's). A cloud copy that could not be deleted now (no connection, a session that could not be
 * renewed without one) waits on this device – a pending delete: the game stays out of lists and loads, and its copy
 * goes with the next list, send or return of the connection. Never rejects.
 */
export async function deleteSave(id: string, seen: Seen = { plain: null, packed: null }): Promise<DeletedHere> {
  // A waiting cloud copy, or the game still held in memory, would bring the game back.
  copies.delete(id);
  held.delete(id);
  // Marked before anything is asked of the cloud, for the account this browser keeps a session of (read without the
  // network): a page closed while the cloud does not answer keeps the delete. Signed out, the player's cloud is not this
  // device's to change. The cloud keys games by uuid, so a game whose id is not one (a plain file brought in) never
  // reached it.
  const cloudy = !isDemo() && isCloudEnabled() && UUID.test(id);
  const owner = cloudy ? storedUserId() : null;
  if (owner) addDeleted(id, owner, seen);
  try {
    await (await localStore()).remove(id);
  } catch {
    // nothing stored locally
  }
  // localStorage had no room for the mark (the games kept there): the game's own room is free now.
  if (deletesUnstored) writeDeletes(readDeletes());
  return { cloud: cloudy ? deleteInCloud(id, seen, owner) : Promise.resolve(true) };
}

/** The cloud's part of a delete (deleteSave): true once its copy is gone or the game is not the cloud's; never rejects. */
async function deleteInCloud(id: string, seen: Seen, owner: string | null): Promise<boolean> {
  // Plainly offline: a session's renewal would retry for half a minute before failing.
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    if (!owner) return true;
    retryDeletesOnline();
    return false;
  }
  try {
    const supabase = await cloudClient();
    if (supabase) {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user.id ?? null;
      // The session's storage read nothing here, yet the library holds one: marked now, as above.
      if (!owner && user) addDeleted(id, user, seen);
      const account = owner ?? user;
      if (!account) return true;
      // Its own account's session only (one that could not be renewed waits for it).
      if (user === account) {
        const rev = readDeletes().get(id)?.rev ?? 0;
        if (await deleteRows(supabase, id, seen)) {
          settleDeleted(id, rev);
          return true;
        }
      }
    } else if (!owner) return true;
  } catch {
    // the network, or the client: as a failed delete
  }
  retryDeletesOnline();
  return false;
}

/**
 * Takes a game's rows out of the cloud, each as the player saw it: one another device has played on since is that
 * device's, kept and listed again. Each is seen by a stamp of its own, as either may be the later one. False when the
 * cloud refused, or did not answer in time: the deletes go one after another, and one without an answer would hold the rest.
 */
async function deleteRows(supabase: SupabaseClient, id: string, seen: Seen): Promise<boolean> {
  const upTo = new Map<string | null, string[]>();
  for (const row of rowIds(id)) {
    const bound = row === id ? seen.plain : seen.packed;
    if (bound !== NONE_SEEN) upTo.set(bound, [...(upTo.get(bound) ?? []), row]);
  }
  const answers = await Promise.all(
    [...upTo].map(async ([bound, rows]) => {
      const query = supabase.from("games").delete().in("id", rows);
      return (await (bound ? query.lte("updated_at", bound) : query).abortSignal(AbortSignal.timeout(ROW_WAIT_MS))).error;
    }),
  );
  return !answers.some(Boolean);
}

// ---- deletes the cloud did not take

/**
 * The games deleted on this device, kept across reloads and shared by the tabs (localStorage; in memory where it cannot
 * be written). A pending one's cloud copy could not be deleted yet: lists and loads leave the game out, and each send
 * of its account tries again. A done one is kept a month, so a state still waiting in another tab does not bring the
 * game back. Without them the cloud's copy came back with the next list.
 */
interface DeleteEntry {
  /** The account signed in when it was deleted: only its own sends delete the cloud's copy. */
  owner: string;
  /** The newest stamp the player saw deleted of the game's own row (Seen): a copy another device has played on since is that device's, kept. */
  seen: string | null;
  /** The same of its packed row. Missing in one a version before packing left: that is of the row it names alone, as the two were two games to that version. */
  packed?: string | null;
  done: boolean;
  /** When it was deleted: a state from before it (a tab that still had the game open) does not bring the game back. */
  at: number;
  /** Raised when an upload on its way put the game back after its delete: an answer to an earlier delete does not settle it. */
  rev: number;
}

/** What a delete is of, as stamps: one of whatever was there is of all up to its own moment. */
const seenBy = ({ seen, packed, at }: DeleteEntry): { plain: string; packed: string } => {
  const moment = new Date(at).toISOString();
  return { plain: seen ?? moment, packed: packed === undefined ? NONE_SEEN : (packed ?? moment) };
};

const DELETES_KEY = "got_cloud_deletes";
const KEEP_DONE_MS = 30 * 24 * 3600 * 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let deletesHere = new Map<string, DeleteEntry>();
// The last write to localStorage failed (full, or blocked): this tab's own copy is the truth until one succeeds.
let deletesUnstored = false;

function readDeletes(): Map<string, DeleteEntry> {
  if (deletesUnstored) return new Map(deletesHere);
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(DELETES_KEY) || "{}");
    const out = new Map<string, DeleteEntry>();
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      for (const [id, v] of Object.entries(raw as Record<string, Partial<DeleteEntry>>)) {
        if (!v || typeof v !== "object" || typeof v.owner !== "string") continue;
        const packed = typeof v.packed === "string" || v.packed === null ? { packed: v.packed } : {};
        out.set(id, { owner: v.owner, seen: typeof v.seen === "string" ? v.seen : null, ...packed, done: v.done === true, at: typeof v.at === "number" ? v.at : 0, rev: typeof v.rev === "number" ? v.rev : 0 });
      }
    }
    return out;
  } catch {
    return new Map(deletesHere);
  }
}

function writeDeletes(all: Map<string, DeleteEntry>): void {
  const now = Date.now();
  for (const [id, entry] of all) if (entry.done && now - entry.at > KEEP_DONE_MS) all.delete(id);
  deletesHere = new Map(all);
  try {
    if (all.size) window.localStorage.setItem(DELETES_KEY, JSON.stringify(Object.fromEntries(all)));
    else window.localStorage.removeItem(DELETES_KEY);
    deletesUnstored = false;
  } catch {
    deletesUnstored = true;
  }
  cloudChanged();
}

/** The games whose cloud deletes still wait – one account's, or every one's. */
function pendingIds(owner?: string): Set<string> {
  return new Set([...readDeletes()].filter(([, entry]) => !entry.done && (owner === undefined || entry.owner === owner)).map(([id]) => id));
}

function addDeleted(id: string, owner: string, { plain, packed }: Seen): void {
  const all = readDeletes();
  all.set(id, { owner, seen: plain, packed, done: false, at: Date.now(), rev: 0 });
  writeDeletes(all);
}

/** Changes a delete still kept: one forgotten meanwhile (the game written anew) stays forgotten. */
function updateDeleted(id: string, change: Partial<DeleteEntry>): void {
  const all = readDeletes();
  const entry = all.get(id);
  if (!entry) return;
  all.set(id, { ...entry, ...change });
  writeDeletes(all);
}

/** A delete the cloud took: done, unless an upload on its way put the game back since it was sent (or it was forgotten). */
function settleDeleted(id: string, rev: number): void {
  if (readDeletes().get(id)?.rev !== rev) return;
  updateDeleted(id, { done: true });
  sendFull();
}

/** A game written again (brought back in from its file, played in another tab) is the player's again. */
function forgetDeleted(id: string): void {
  const all = readDeletes();
  if (all.delete(id)) writeDeletes(all);
}

let deleting: Promise<boolean> | null = null;

/**
 * Tries the signed-in account's cloud deletes still waiting, one game at a time (a few at most, and one the cloud
 * refuses does not hold the others back), one try at a time; true when none of that account's is left. Never rejects.
 */
function sendDeletes(): Promise<boolean> {
  if (!pendingIds().size) return Promise.resolve(true);
  if (deleting) return deleting;
  deleting = (async () => {
    try {
      const supabase = await cloudClient();
      if (!supabase) return false;
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user.id;
      if (!user) return false;
      // Until none is left that this run has not tried: one marked again while it ran (an upload on its way that put a
      // game back) gets its own try, where joining this run would otherwise miss it.
      const tried = new Set<string>();
      for (;;) {
        const due = [...readDeletes()].filter(([id, entry]) => !entry.done && entry.owner === user && !tried.has(`${id}:${entry.rev}`));
        if (!due.length) break;
        for (const [id, entry] of due) {
          tried.add(`${id}:${entry.rev}`);
          if (await deleteRows(supabase, id, { plain: entry.seen, packed: entry.packed === undefined ? NONE_SEEN : entry.packed })) settleDeleted(id, entry.rev);
        }
      }
      return !pendingIds(user).size;
    } catch {
      return false;
    } finally {
      deleting = null;
      cloudChanged();
    }
  })();
  // Settings shows the send under way.
  cloudChanged();
  return deleting;
}

let deletesOnline = false;
/** The browser back online tries the waiting deletes at once, not only with the next send. */
function retryDeletesOnline(): void {
  if (deletesOnline || typeof window === "undefined") return;
  deletesOnline = true;
  window.addEventListener("online", () => void sendDeletes());
}

/**
 * A game as the lists show it, to be taken out, copied or named from there. Null when there is none, and when its copy in
 * the cloud is not the one this device opens: the list shows the newer of the two, and which of them is meant is for the
 * player to say in the game (hasTwoCopies). A cloud that did not answer, or a copy there that this version cannot read,
 * refuses nothing: the device's copy is all there is to take.
 */
export async function listedGame(id: string): Promise<GameState | null> {
  const state = await loadSave(id);
  const copy = copies.get(id);
  const trouble = copy?.trouble;
  if (!copy || (trouble?.kind !== "behind" && trouble?.kind !== "apart")) return state;
  // Told by its stamp alone so far (readSave): one this version cannot read is no choice, and nothing to wait for.
  if ((await readCloudGame(id, trouble)) !== "unreadable") return null;
  setTrouble(copy, { kind: "unreadable" });
  return state;
}

/** Whether the player is to choose between two copies of a game before anything else is done with it. */
export function hasTwoCopies(id: string): boolean {
  const copy = copies.get(id);
  return copy !== undefined && unchosen(copy);
}

/** Gives a game a name of its own (an empty one goes back to country and year). */
export async function renameSave(id: string, title: string): Promise<GameState | null> {
  const state = await listedGame(id);
  if (!state) return null;
  const name = title.trim().slice(0, 120);
  const next: GameState = { ...state, updatedAt: new Date().toISOString() };
  if (name) next.title = name;
  else delete next.title;
  await writeSave(next);
  return next;
}

/** A copy of a game under a new id, to try another course from the same point. */
export async function duplicateSave(id: string, title: string): Promise<GameState | null> {
  const state = await listedGame(id);
  if (!state) return null;
  const copy = copiedGame(state, title);
  await writeSave(copy);
  return copy;
}

// Deletes waiting from an earlier page, or changed by another tab, count in Settings at once (useCloudSaves).
if (typeof window !== "undefined") {
  cloudChanged();
  window.addEventListener("storage", (event) => {
    if (event.key === DELETES_KEY) cloudChanged();
  });
}
