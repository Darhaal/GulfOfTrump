import type { GameState } from "./types";

/** Whether the player governs: only the leader does; the opposition, a minister and a general act within their means. */
export const governs = (state: Pick<GameState, "role">): boolean => !state.role || state.role.kind === "leader";
