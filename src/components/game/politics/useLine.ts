import { useState, type Dispatch, type SetStateAction } from "react";

/**
 * The player's next words in the talk of this id. The dialog of the talks stays mounted and shows one after another, so
 * each has a box of its own: words not said yet, or a draft that comes once the talk is closed, wait there, and never
 * stand in another's.
 */
export function useLine(id: string | undefined): [string, Dispatch<SetStateAction<string>>] {
  const [lines, setLines] = useState<Record<string, string>>({});
  const talk = id ?? "";
  const set: Dispatch<SetStateAction<string>> = (next) => setLines((all) => ({ ...all, [talk]: typeof next === "function" ? next(all[talk] ?? "") : next }));
  return [lines[talk] ?? "", set];
}
