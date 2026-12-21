/**
 * Whether this browser has seen the game's first-run tour (components/game/Tour.tsx), kept apart from the tour itself:
 * Settings, which shows it again, and the tutorial's first-visit check (lib/tutorial.ts) read and clear it from the
 * menu, which must not carry the tour's code and the engine behind it (tests/site-engine.test.ts).
 */
const SEEN = "got_tour";

/** Whether this browser has seen the tour (or skipped it). */
export function tourSeen(): boolean {
  try {
    return localStorage.getItem(SEEN) === "done";
  } catch {
    return true;
  }
}

/** The tour is behind this browser: after it, or after the tutorial that teaches the same and more. */
export function markTourSeen() {
  try {
    localStorage.setItem(SEEN, "done");
  } catch {
    // Not remembered; the tour may show again next time.
  }
}

/** Lets the tour show again on the next game opened. */
export function replayTour() {
  try {
    localStorage.removeItem(SEEN);
  } catch {
    // Nothing stored, nothing to clear.
  }
}
