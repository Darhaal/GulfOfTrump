"use client";

import { useSyncExternalStore } from "react";
import { getAiStatus, type AiStatus } from "./api";

/**
 * The game master's connection, one copy for the whole page: every screen
 * that asks shares it, so a page opening with several of them sends one
 * request instead of one each (a function call apiece on a host such as
 * Vercel). It is read when the first screen asks and the copy is older
 * than a few seconds, when the page regains focus (a sign-in finishes in the
 * browser tab), every 1.5 s while a sign-in is in progress, and whenever a
 * screen calls `refresh` (after signing in or out).
 */

interface Snapshot {
  status: AiStatus | null;
  failed: boolean;
}

/** A copy younger than this is good enough for a screen that opens. */
const FRESH_MS = 5000;
const POLL_MS = 1500;
const SERVER: Snapshot = { status: null, failed: false };

let snapshot: Snapshot = SERVER;
let fetchedAt = 0;
let inflight: Promise<void> | null = null;
let poll: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function set(next: Snapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
  schedulePoll();
}

/** Reads the connection anew; calls made while a request is on its way share it. */
export function refreshAiStatus(): Promise<void> {
  inflight ??= getAiStatus()
    .then(
      (status) => set({ status, failed: false }),
      () => set({ ...snapshot, failed: true }),
    )
    .finally(() => {
      inflight = null;
      fetchedAt = Date.now();
    });
  return inflight;
}

function schedulePoll() {
  const polling = listeners.size > 0 && snapshot.status?.status === "connecting";
  if (polling && !poll) poll = setInterval(() => void refreshAiStatus(), POLL_MS);
  if (!polling && poll) {
    clearInterval(poll);
    poll = null;
  }
}

const onFocus = () => void refreshAiStatus();

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("focus", onFocus);
  if (!inflight && Date.now() - fetchedAt > FRESH_MS) void refreshAiStatus();
  schedulePoll();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("focus", onFocus);
    schedulePoll();
  };
}

export function useAiStatus() {
  const { status, failed } = useSyncExternalStore(subscribe, () => snapshot, () => SERVER);
  return { status, failed, refresh: refreshAiStatus };
}
