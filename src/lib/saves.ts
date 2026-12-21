"use client";

import { useSyncExternalStore } from "react";
import { APP_VERSION, isDemo } from "@/constants/app";
import { showsHour } from "@/engine/calendar";
import { newGameId } from "@/engine/gameId";
import type { GameState, SaveMeta } from "@/engine/types";
import { localStore } from "./localSaves";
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
 * every change and sent to the cloud when the player leaves it, hides or
 * closes the tab, or presses Settings' button (sendToCloud). Lists read only
 * the table's own columns, and a load fetches the cloud's state only when it
 * is newer than this device's.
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
export type ListedSave = SaveMeta & { sources: SaveSource[] };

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
      .then(() => undefined)
      .finally(() => heldWrites.delete(id));
    heldWrites.set(id, write);
  }
  return write;
}

export async function listSaves(): Promise<ListedSave[]> {
  const merged = new Map<string, ListedSave>();
  const local = await (await localStore()).list().catch(() => [] as SaveMeta[]);
  for (const meta of local) merged.set(meta.id, { ...meta, sources: ["local"] });
  // A new game not written yet is this device's too, newer than any copy of it written.
  for (const state of held.values()) merged.set(state.id, { ...metaOf(stamp(state)), sources: ["local"] });

  const supabase = await cloudClient();
  if (supabase && (await cloudUserId())) {
    // Games deleted here while the cloud did not answer: their deletes are tried again before the cloud is read.
    if (pendingIds().size) {
      await sendDeletes();
      retryDeletesOnline();
    }
    // The table's own columns only: a name or a start read out of `state` would read every listed game's whole state.
    const { data } = await supabase.from("games").select("id, scenario_id, player, player_name, game_date, turn, updated_at").order("updated_at", { ascending: false }).limit(100);
    for (const row of data ?? []) {
      const meta: SaveMeta = {
        id: row.id,
        scenarioId: row.scenario_id,
        player: row.player,
        playerName: row.player_name,
        date: row.game_date,
        turn: row.turn,
        updatedAt: row.updated_at,
      };
      const existing = merged.get(meta.id);
      if (!existing) merged.set(meta.id, { ...meta, sources: ["cloud"] });
      else {
        // The name and the start come from this device's copy: the cloud's row does not carry them.
        const newer = stampOf(meta.updatedAt) > stampOf(existing.updatedAt) ? { ...meta, ...(existing.title ? { title: existing.title } : {}), ...(existing.variant ? { variant: existing.variant } : {}) } : existing;
        merged.set(meta.id, { ...newer, sources: ["local", "cloud"] });
      }
    }
  }
  // Deleted on this device – meanwhile too (a list read before a delete, or a row an upload on its way put back that its
  // delete has not reached yet): not shown again. A copy another device has played on since is that device's, shown.
  const gone = readDeletes();
  const shown = [...merged.values()].filter((save) => {
    const entry = gone.get(save.id);
    return !entry || (entry.done && stampOf(save.updatedAt) > (entry.seen ? stampOf(entry.seen) : entry.at));
  });
  return shown.sort((a, b) => stampOf(b.updatedAt) - stampOf(a.updatedAt));
}

export async function loadSave(id: string): Promise<GameState | null> {
  // Made in this tab a moment ago: nothing to read, check or ask the cloud about. Kept until written, as effects may load it twice.
  const fresh = held.get(id);
  if (fresh) return fresh;
  // Deleted here, its cloud copy not yet: the game is gone (an old link, a page opened before the delete).
  if (pendingIds().has(id)) return null;
  // The save's checks (engine/schema.ts: zod and the engine's records behind it) come when a save is first read, not with
  // every page that lists saves or holds a new game. The game's page has them already (components/game/GameClient.tsx).
  const { parseGameState } = await import("@/engine/schema");
  let local: GameState | null = null;
  try {
    const raw = await (await localStore()).get(id);
    local = raw ? parseGameState(raw) : null;
  } catch {
    local = null;
  }
  const supabase = await cloudClient();
  if (supabase && (await cloudUserId())) {
    // The stamp first: the whole state only when the cloud's copy is newer than this device's.
    const { data: row } = await supabase.from("games").select("updated_at").eq("id", id).maybeSingle();
    const cloudAt = row ? stampOf(row.updated_at as string) : null;
    const localAt = local ? stampOf(local.updatedAt) : null;
    if (cloudAt !== null && (localAt === null || cloudAt > localAt)) {
      const { data } = await supabase.from("games").select("state").eq("id", id).maybeSingle();
      const cloud = data ? parseGameState(data.state) : null;
      if (cloud) return cloud;
    } else if (local && (cloudAt === null || (localAt !== null && localAt > cloudAt))) {
      // This device played on past the cloud's copy – the tab closed before it was sent: it goes with the next send.
      markWaiting(local);
    }
  }
  return local;
}

/** A game's cloud copy in this tab: the newest state not sent yet, the last one sent and when, a write under way, a failed one. */
interface CloudCopy {
  waiting: GameState | null;
  sent: GameState | null;
  sentAt: number | null;
  sending: Promise<boolean> | null;
  failed: boolean;
}

/** The cloud copies of the games played in this tab, for Settings: how many games wait to be sent, a write under way or failed, the last sent. */
interface CloudView {
  waiting: number;
  sending: boolean;
  failed: boolean;
  sentAt: number | null;
}

const IDLE: CloudView = { waiting: 0, sending: false, failed: false, sentAt: null };
const copies = new Map<string, CloudCopy>();
const cloudListeners = new Set<() => void>();
let cloudView = IDLE;

function cloudChanged(): void {
  const all = [...copies.values()];
  cloudView = {
    // A delete the cloud has not taken waits to be sent as a game's change does – the signed-in account's, which its send can clear.
    waiting: all.filter((c) => c.waiting).length + pendingOwn(),
    sending: all.some((c) => c.sending) || deleting !== null,
    failed: all.some((c) => c.failed),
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
/** Signing in or out changes whose pending deletes Settings counts. */
function watchAccount(): void {
  if (accountWatched || typeof window === "undefined") return;
  accountWatched = true;
  void cloudClient().then((supabase) => supabase?.auth.onAuthStateChange(() => cloudChanged()));
}

const subscribeCloud = (listener: () => void) => {
  cloudListeners.add(listener);
  watchAccount();
  return () => cloudListeners.delete(listener);
};

/** The cloud copies of the games played in this tab (CloudView). */
export const useCloudSaves = (): CloudView => useSyncExternalStore(subscribeCloud, () => cloudView, () => IDLE);

function copyOf(id: string): CloudCopy {
  let copy = copies.get(id);
  if (!copy) {
    copy = { waiting: null, sent: null, sentAt: null, sending: null, failed: false };
    copies.set(id, copy);
  }
  return copy;
}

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
  sendOnLeave();
  cloudChanged();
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
  const meta = metaOf(state);
  const { error } = await supabase.from("games").upsert({
    id: state.id,
    owner: userId,
    scenario_id: meta.scenarioId,
    player: meta.player,
    player_name: meta.playerName,
    game_date: meta.date,
    turn: meta.turn,
    state,
    updated_at: state.updatedAt,
  });
  copy.failed = Boolean(error);
  if (!error) {
    copy.sent = state;
    copy.sentAt = Date.now();
    if (copy.waiting === state) copy.waiting = null;
    // Deleted here or in another tab while this write was on its way: the write may have landed after the delete and
    // put the game back, so its delete waits again and goes now.
    const deleted = readDeletes().get(state.id);
    if (deleted) {
      updateDeleted(state.id, { done: false, rev: deleted.rev + 1 });
      void sendDeletes();
    }
  }
  return !error;
}

/** Sends one game's waiting state, after any send of it under way: two writes of one game never race. */
async function sendCopy(copy: CloudCopy): Promise<boolean> {
  while (copy.sending) await copy.sending;
  const state = copy.waiting;
  if (!state) return !copy.failed;
  const sending = writeCloud(copy, state).catch(() => {
    copy.failed = true;
    return false;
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

/** Sends the games' newest states to the cloud now – one game's, or every one waiting: on leaving a game, and from Settings' button. False when one could not be sent. */
export async function sendToCloud(id?: string): Promise<boolean> {
  // The deletes the cloud did not take go with every send; a send of one game does not wait for them.
  const deletes = sendDeletes();
  const due = [...copies].filter(([key, copy]) => (!id || key === id) && (copy.waiting || copy.sending)).map(([, copy]) => copy);
  const sent = (await Promise.all(due.map(sendCopy))).every(Boolean);
  return id ? sent : sent && (await deletes);
}

/** When the cloud copy is written: at once, or – a game being played – when the player leaves it or presses Settings' button. */
type CloudPace = "now" | "later";

/**
 * Writes the save locally, and to the cloud at once or later. Throws only if neither worked. A state from before the
 * game was deleted on this device (a tab that still had it open, left) writes nothing.
 */
export async function writeSave(played: GameState, { cloud: pace = "now" }: { cloud?: CloudPace } = {}): Promise<{ local: boolean; cloud: boolean }> {
  // Every write says which version of the game wrote it: the lists show it, an exported file carries it.
  const state = stamp(played);
  // One played or brought in since (from its file) is the player's again.
  const deleted = readDeletes().get(state.id);
  if (deleted) {
    if (stampOf(state.updatedAt) <= deleted.at) return { local: false, cloud: false };
    forgetDeleted(state.id);
  }
  // A held game's newest state is what a load answers with, and what writeHeld writes, until it is written.
  if (held.has(state.id)) held.set(state.id, state);
  let local = false;
  try {
    await (await localStore()).put(state.id, state, metaOf(state));
    local = true;
  } catch {
    local = false;
  }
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
 * this device or in the cloud. One deleted here is not, whatever its cloud row
 * says while the delete is on its way: its file brings it back under its own
 * id, and the delete gives way to it. A cloud that does not answer counts as
 * having the game.
 */
async function taken(id: string): Promise<boolean> {
  if (held.has(id)) return true;
  if (pendingIds().has(id)) return false;
  const raw = await (await localStore()).get(id).catch(() => null);
  if (raw) return true;
  const supabase = await cloudClient();
  if (!supabase || !(await cloudUserId())) return false;
  const { data, error } = await supabase.from("games").select("updated_at").eq("id", id).maybeSingle();
  return Boolean(data) || Boolean(error);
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
  await writeSave(imported, { cloud: "later" });
  return imported;
}

/** A game deleted on this device: `cloud` settles true once its cloud copy is gone (or it had none), false while that waits. */
interface DeletedHere {
  cloud: Promise<boolean>;
}

/**
 * Deletes a game on this device at once, and in the cloud as soon as the cloud answers; `seen` is the newest stamp the
 * player saw of it (the list's). A cloud copy that could not be deleted now (no connection, a session that could not be
 * renewed without one) waits on this device – a pending delete: the game stays out of lists and loads, and its copy
 * goes with the next list, send or return of the connection. Never rejects.
 */
export async function deleteSave(id: string, seen?: string): Promise<DeletedHere> {
  // A waiting cloud copy, or the game still held in memory, would bring the game back.
  copies.delete(id);
  held.delete(id);
  // Marked before anything is asked of the cloud, for the account this browser keeps a session of (read without the
  // network): a page closed while the cloud does not answer keeps the delete. Signed out, the player's cloud is not this
  // device's to change. The cloud keys games by uuid, so a game whose id is not one (a plain file brought in) never
  // reached it.
  const cloudy = !isDemo() && isCloudEnabled() && UUID.test(id);
  const owner = cloudy ? storedUserId() : null;
  if (owner) addDeleted(id, { owner, seen: seen ?? null, done: false, at: Date.now(), rev: 0 });
  try {
    await (await localStore()).remove(id);
  } catch {
    // nothing stored locally
  }
  // localStorage had no room for the mark (the games kept there): the game's own room is free now.
  if (deletesUnstored) writeDeletes(readDeletes());
  return { cloud: cloudy ? deleteInCloud(id, seen ?? null, owner) : Promise.resolve(true) };
}

/** The cloud's part of a delete (deleteSave): true once its copy is gone or the game is not the cloud's; never rejects. */
async function deleteInCloud(id: string, seen: string | null, owner: string | null): Promise<boolean> {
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
      if (!owner && user) addDeleted(id, { owner: user, seen, done: false, at: Date.now(), rev: 0 });
      const account = owner ?? user;
      if (!account) return true;
      // Its own account's session only (one that could not be renewed waits for it).
      if (user === account) {
        const rev = readDeletes().get(id)?.rev ?? 0;
        const query = supabase.from("games").delete().eq("id", id);
        // Only the copy the player saw: one another device has played on since is that device's, kept and listed again.
        const { error } = await (seen ? query.lte("updated_at", seen) : query);
        if (!error) {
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
  /** The newest stamp the player saw deleted: a copy another device has played on since is that device's, kept. */
  seen: string | null;
  done: boolean;
  /** When it was deleted: a state from before it (a tab that still had the game open) does not bring the game back. */
  at: number;
  /** Raised when an upload on its way put the game back after its delete: an answer to an earlier delete does not settle it. */
  rev: number;
}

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
        out.set(id, { owner: v.owner, seen: typeof v.seen === "string" ? v.seen : null, done: v.done === true, at: typeof v.at === "number" ? v.at : 0, rev: typeof v.rev === "number" ? v.rev : 0 });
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

function addDeleted(id: string, entry: DeleteEntry): void {
  const all = readDeletes();
  all.set(id, entry);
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
  if (readDeletes().get(id)?.rev === rev) updateDeleted(id, { done: true });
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
          const query = supabase.from("games").delete().eq("id", id);
          // Only the copy the player saw deleted: one another device has played on since stays, and is listed again.
          const { error } = await (entry.seen ? query.lte("updated_at", entry.seen) : query);
          if (!error) settleDeleted(id, entry.rev);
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

/** Gives a game a name of its own (an empty one goes back to country and year). */
export async function renameSave(id: string, title: string): Promise<GameState | null> {
  const state = await loadSave(id);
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
  const state = await loadSave(id);
  if (!state) return null;
  const now = new Date().toISOString();
  // The copy keeps the game's dice: trying another course does not reroll the world's elections and coups.
  const copy: GameState = { ...structuredClone(state), id: newGameId(), seed: state.seed ?? state.id, title: title.slice(0, 120), createdAt: now, updatedAt: now };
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
