/** Milliseconds of a stamp: Postgres writes a timestamptz as `2026-11-08 10:00:00.12+00:00`, the game as ISO – compared as text they disagree. */
export const stampOf = (stamp: string): number => Date.parse(stamp.includes("T") ? stamp : stamp.replace(" ", "T")) || 0;
