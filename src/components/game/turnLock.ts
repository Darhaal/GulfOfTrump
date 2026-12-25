"use client";

import { createContext, useContext } from "react";
import type { GameState } from "@/engine/types";

/**
 * A turn is being written. It is applied to the game as it stood when the turn began, so whatever the player changed
 * meanwhile would be lost with it: every control that changes the game asks this, wherever it stands, and is off until
 * the turn is in. What is only typed, and not given yet, stays the player's to write (audit of 21 December 2026, UI-1).
 */
export const TurnLock = createContext(false);
export const useTurnLock = (): boolean => useContext(TurnLock);

/** The player's change to the game: the game with it, or – where it comes after a wait, a photo being painted – what it does to the game as it stands then: made twice it is the same, as a turn being written needs it made again (GameClient change). */
export type GameChange = GameState | ((now: GameState) => GameState);
