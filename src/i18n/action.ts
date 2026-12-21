/**
 * The one thing a tutorial card asks the player to do – the action that moves the guide on – is set between
 * double asterisks in the card's string ("**Press End turn**: the week is played"), in the same place in every
 * language. The card draws it in the accent colour (components/game/Tour.tsx); the rest of the text is
 * explanation. The words are never split by hand in code.
 */
export interface ActionPart {
  text: string;
  /** The words are the action the player takes. */
  action: boolean;
}

const MARK = "**";

/** A string cut into plain runs and the action, in order. */
export function actionParts(text: string): ActionPart[] {
  return text
    .split(MARK)
    .map((part, i) => ({ text: part, action: i % 2 === 1 }))
    .filter((part) => part.text !== "");
}

/** How many actions a string marks; an odd number of marks is a typo (tests/tutorial.test.ts). */
export const actionCount = (text: string): number => Math.floor(text.split(MARK).length / 2);

/** The string without its marks, for a place that shows plain text. */
export const plainAction = (text: string): string => text.replaceAll(MARK, "");
