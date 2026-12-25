/**
 * What the player types while the game master answers stays the player's (audit of 21 December 2026, UI-1): each is given
 * to a box's setter, so that it goes by what the box holds when the answer comes, not by what it held at the click.
 */

/** Words that have been sent leave their box; others written there since stay, in their place or after them. */
export const afterSent = (sent: string) => (now: string): string => {
  const words = sent.trim();
  const box = now.trimStart();
  if (!words || !box.startsWith(words)) return now;
  const rest = box.slice(words.length);
  // "Hold" sent is not the beginning of "Holdings".
  return !rest || /^\s/.test(rest) ? rest.trimStart() : now;
};

/** Words put into a box: into an empty one as they are, else on a line of their own under what is there. */
export const putIn = (words: string) => (now: string): string => (now.trim() ? `${now.trimEnd()}\n${words}` : words);

/**
 * A text written anew takes the place of the one it was made from; what was written after that one since stays after it.
 * A box that no longer begins with that one keeps all it holds, the new text under it: the player may have changed the
 * very words, and which of the two goes is theirs to say. No limit is kept here: a box may hold more than its field
 * takes (firstPart), and cutting it would cut the player's words.
 */
export const inPlaceOf = (before: string, after: string) => (now: string): string => {
  const since = afterSent(before)(now);
  // Nothing came off it: it does not begin with those words.
  if (since === now) return putIn(after)(now);
  return since ? putIn(since)(after) : after;
};

/** Whether a box says something else than it did when a text was made from it; a space at its end is no other wording. */
export const reworded = (before: string, now: string): boolean => now.trim() !== before.trim();

/** A text no longer than the field holds, and the rest of it: cut between two lines, else between two words. Two texts may have come together in a box (putIn). */
export function firstPart(text: string, max: number): [first: string, rest: string] {
  if (text.length <= max) return [text, ""];
  const head = text.slice(0, max + 1);
  const at = [head.lastIndexOf("\n"), head.lastIndexOf(" ")].find((i) => i > 0) ?? max;
  return [text.slice(0, at).trimEnd(), text.slice(at).trimStart()];
}

/** A draft the player asked for takes the place of what the box held at the click, and stands under what was written there since. */
export const putDraft = (before: string, draft: string) => (now: string): string => (now === before ? draft : putIn(draft)(now));
