import { LOCALES } from "../types";
import { SCRIPTED_TURNS, TUTORIAL_BRANCHES } from "./tutorial";
import { RECORDED_TURNS } from "./tutorialRecorded";

// How many of the tutorial's turns are answered in advance, counted apart from the tutorial itself (engine/tutorial.ts), which
// begins games: the engine reads the count too (engine/warWord.ts), and beginning a game reads the engine.

/** Whether a branching turn has its recorded answers: every choice in every language. */
export const recordedTurn = (turn: number): boolean =>
  (TUTORIAL_BRANCHES[turn - 1] ?? []).length > 0 && TUTORIAL_BRANCHES[turn - 1].every((c) => LOCALES.every((l) => RECORDED_TURNS[`${turn}:${c.id}`]?.[l]));

/** Whether a turn is answered in advance: recorded, or one of the weeks written before the branches. */
const answered = (turn: number): boolean => recordedTurn(turn) || (turn >= 1 && turn <= SCRIPTED_TURNS.length);

/** How many turns are answered in advance, from the first: the recorded branches, else the written weeks; the offline game master or the player's plays the rest. */
export const TUTORIAL_TURNS = (() => {
  let n = 0;
  while (answered(n + 1)) n++;
  return n;
})();
