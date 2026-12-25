import type { ChronicleEntry } from "@/engine/types";

/**
 * The report to show as more of a turn being written comes in: `entry` is the turn so far, `told` the turns before it. It
 * opens by itself with the first of it and follows the text while it stays open. Put away (`away`), it stays so until the
 * turn is over, however often the text comes: the waiting window has a button that brings it back. An earlier turn's
 * report, read meanwhile, is left as it is.
 */
export function followReport(open: ChronicleEntry | null, entry: ChronicleEntry, told: ChronicleEntry[], away: boolean): ChronicleEntry | null {
  if (!open) return away ? null : entry;
  return open.turn === entry.turn && !told.some((e) => e.turn === open.turn) ? entry : open;
}
