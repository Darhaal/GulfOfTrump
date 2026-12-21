"use client";

import { useSyncExternalStore } from "react";
import { type KnownPerson, knownPeopleLoaded, setKnownPeople } from "@/engine/people";

let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

/**
 * The people the engine names (public/data/people.json), fetched once per session and handed to the engine with the
 * posts they held on each date (engine/figures.data.ts, a script of its own): a game and a new game's world wait for
 * them, the other pages never load them. A failed fetch is tried again next time.
 */
export function loadPeople(): Promise<void> {
  if (knownPeopleLoaded()) return Promise.resolve();
  loading ??= Promise.all([
    fetch("/data/people.json").then((r) => {
      if (!r.ok) throw new Error(`People: HTTP ${r.status}`);
      return r.json() as Promise<KnownPerson[]>;
    }),
    import("@/engine/figures.data"),
  ]).then(([people, { FIGURES }]) => {
    setKnownPeople(people, FIGURES);
    for (const listen of listeners) listen();
  });
  loading.catch(() => {
    loading = null;
  });
  return loading;
}

const subscribe = (listen: () => void) => {
  listeners.add(listen);
  return () => listeners.delete(listen);
};

/**
 * Whether the engine has its people, without asking for them: for a page that loads them itself when it suits it (the
 * pick page, once its map has drawn), so a card that would like portraits does not pull 373 KB ahead of the map.
 * False on the server's render, so the page hydrates alike.
 */
export function usePeopleReady(): boolean {
  return useSyncExternalStore(subscribe, knownPeopleLoaded, () => false);
}
