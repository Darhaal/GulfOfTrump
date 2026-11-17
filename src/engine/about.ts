// A leaf module: the player's words on who they are (engine/role.ts re-exports them), so the date page's form counts
// them without loading zod.

/** The longest self-description a player gives their opposition: one paragraph. */
export const ABOUT_CHARS = 600;

/**
 * The player's words on who they are, as the game master will read them:
 * one paragraph, control characters and runs of space gone, cut at a word
 * within ABOUT_CHARS. It reaches the model as an order does.
 */
export function cleanAbout(text: string | undefined): string {
  const one =(text ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  if (one.length <= ABOUT_CHARS) return one;
  const cut = one.slice(0, ABOUT_CHARS);
  const space = cut.lastIndexOf(" ");
  return (space > ABOUT_CHARS * 0.6 ? cut.slice(0, space) : cut).trim();
}
