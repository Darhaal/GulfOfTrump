"use client";

import type { TurnLog } from "@/engine/turnLog";

/**
 * The turns' logs (engine/turnLog.ts), kept per game in this browser beside the saves, in a database of their own so
 * the saves' schema stays as it is. "Export a save" reads them into the sealed file (lib/saveFile.ts). Nothing here
 * is needed for the game to work: a browser that refuses storage keeps no log, and the turn goes on.
 */
const DB_NAME = "gulf-of-trump-logs";
const DB_VERSION = 1;
const LOGS = "logs";

let opening: Promise<IDBDatabase | null> | null = null;

function open(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  opening ??= new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(LOGS)) request.result.createObjectStore(LOGS);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return opening;
}

const key = (gameId: string, turn: number) => `${gameId}:${String(turn).padStart(6, "0")}`;

function done<T>(request: IDBRequest<T>): Promise<T | null> {
  return new Promise((resolve) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

/** Keeps a turn's log; a later try at the same turn replaces it. */
export async function keepTurnLog(gameId: string, log: TurnLog): Promise<void> {
  const db = await open();
  if (!db) return;
  try {
    await done(db.transaction(LOGS, "readwrite").objectStore(LOGS).put(log, key(gameId, log.turn)));
  } catch {
    // Not kept: the game goes on without this turn's log.
  }
}

/** A game's logs, by turn. */
export async function readTurnLogs(gameId: string): Promise<TurnLog[]> {
  const db = await open();
  if (!db) return [];
  try {
    const range = IDBKeyRange.bound(`${gameId}:`, `${gameId}:￿`);
    return ((await done(db.transaction(LOGS, "readonly").objectStore(LOGS).getAll(range))) ?? []) as TurnLog[];
  } catch {
    return [];
  }
}

/** Forgets a game's logs, with the game. */
export async function dropTurnLogs(gameId: string): Promise<void> {
  const db = await open();
  if (!db) return;
  try {
    await done(db.transaction(LOGS, "readwrite").objectStore(LOGS).delete(IDBKeyRange.bound(`${gameId}:`, `${gameId}:￿`)));
  } catch {
    // Nothing to forget.
  }
}
