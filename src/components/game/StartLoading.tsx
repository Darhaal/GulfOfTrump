"use client";

import type { SetupBatchPart } from "@/engine/setupBatch";
import { startStep, startTimeLeft, type PartStatus, type StartTimes } from "@/lib/startTiming";
import LoadingScreen from "./LoadingScreen";

/** Where each part of the start stands on the loading screen. */
type StartStatus = PartStatus;
export type StartProgress = Record<SetupBatchPart, StartStatus>;

/**
 * The loading screen of a new game whose country has no prerendered start
 * (engine/prerender.ts): the game master is asked everything the first turn
 * needs at once (engine/setupBatch.ts) – the government, then the forces and
 * the people side by side (on a model on this computer, one after another) –
 * on the screen of the owner's paintings (LoadingScreen), whose line names the
 * step and the time left (lib/startTiming.ts). A part that fails is asked for
 * later, as before; the player may start at once.
 */
export default function StartLoading({
  date,
  progress,
  times,
  onSkip,
}: {
  date: string;
  /** Null while it is not known yet whether the game master can be asked. */
  progress: StartProgress | null;
  /** When each part was asked (the government's: when the screen came, before it is known), and at whose pace. */
  times: StartTimes;
  onSkip: () => void;
}) {
  // No time left while it is not known whether the game master will be asked at all.
  return <LoadingScreen date={date} step={startStep(progress)} since={times.since} timeLeft={progress ? (now) => startTimeLeft(progress, times, now) : undefined} onSkip={onSkip} />;
}
