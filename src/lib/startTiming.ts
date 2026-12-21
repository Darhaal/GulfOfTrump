import type { SetupBatchPart } from "@/engine/setupBatch";

/**
 * How long a new game's start takes on this computer (docs/game-loading-screen.md): each part's usual time, kept
 * locally as it is measured, so the loading screen can say roughly how long is left. Before the first game here the
 * figures below stand. The government is asked first; the forces and the people side by side once it is in
 * (GameClient's prepareStart), so what is left is the government's rest and the longer of the other two. A model on
 * this computer answers one request at a time, so there the three go one after another and their times add up; its
 * pace is nothing like a service's, so it is kept apart.
 */

/** A part of the start as the loading screen names it: the world (the game's own making, the map) and the three requests. */
export type StartStep = "world" | SetupBatchPart;

/** Where a part stands (StartLoading.tsx). */
export type PartStatus = "waiting" | "asking" | "done" | "later";

const KEY = "got_start_times";
const LOCAL_KEY = "got_start_times_local";
/** Each request's time before one has been measured here: about five minutes in all, as a first game takes. */
const FIRST: Record<SetupBatchPart, number> = { government: 120_000, forces: 170_000, people: 150_000 };
/**
 * The same on a model on this computer, before one has been measured here: qwen3.5:4b on four CPU cores without a
 * graphics card, the parts asked one after another without thinking, 11 Dec 2026 – 717 s, 829 s and 517 s
 * (docs/ai-providers.md, "The local model's pace"). A faster machine sets its own after its first start.
 */
const FIRST_LOCAL: Record<SetupBatchPart, number> = { government: 720_000, forces: 830_000, people: 520_000 };
/** A new measure's weight in the running mean: recent games count most, one slow game does not set the figure. */
const WEIGHT = 0.4;

function read(local: boolean): Record<SetupBatchPart, number> {
  const first = local ? FIRST_LOCAL : FIRST;
  try {
    const raw = localStorage.getItem(local ? LOCAL_KEY : KEY);
    const kept = raw ? (JSON.parse(raw) as Partial<Record<SetupBatchPart, number>>) : {};
    return {
      government: kept.government ?? first.government,
      forces: kept.forces ?? first.forces,
      people: kept.people ?? first.people,
    };
  } catch {
    return { ...first };
  }
}

/** Notes how long a part took to answer, once it has (a part that failed tells nothing of the usual time). */
export function noteStartTime(part: SetupBatchPart, ms: number, local = false): void {
  if (!(ms > 0)) return;
  try {
    const key = local ? LOCAL_KEY : KEY;
    const raw = localStorage.getItem(key);
    const kept = raw ? (JSON.parse(raw) as Partial<Record<SetupBatchPart, number>>) : {};
    const before = kept[part];
    kept[part] = Math.round(before ? before * (1 - WEIGHT) + ms * WEIGHT : ms);
    localStorage.setItem(key, JSON.stringify(kept));
  } catch {
    // Not kept: the next game estimates with what it had.
  }
}

/** When each part was asked: the government at `since` (or when the screen came, before), the others once they were. */
export interface StartTimes {
  since: number;
  /** The forces and the people side by side; on a model on this computer, the forces alone. */
  second: number | null;
  /** On a model on this computer, the people, after the forces. */
  third?: number | null;
  /** A model on this computer: the parts one after another, at its own pace. */
  local?: boolean;
}

/**
 * The time left, in milliseconds, never below zero: a part still waiting counts whole, one being asked counts what
 * its usual time has left (none once it runs late), a settled one nothing.
 */
export function startTimeLeft(progress: Record<SetupBatchPart, PartStatus> | null, times: StartTimes, now: number): number {
  const usual = read(Boolean(times.local));
  const left = (part: SetupBatchPart, from: number | null) => {
    const status = progress ? progress[part] : "waiting";
    if (status === "done" || status === "later") return 0;
    if (status === "waiting" || from === null) return usual[part];
    return Math.max(0, usual[part] - (now - from));
  };
  const government = left("government", progress ? times.since : null);
  if (times.local) return government + left("forces", times.second) + left("people", times.third ?? null);
  return government + Math.max(left("forces", times.second), left("people", times.second));
}

/** The step the screen names: the first part still being asked, else the world. */
export function startStep(progress: Record<SetupBatchPart, PartStatus> | null): StartStep {
  if (!progress) return "world";
  if (progress.government === "asking") return "government";
  if (progress.forces === "asking") return "forces";
  if (progress.people === "asking") return "people";
  return "world";
}
