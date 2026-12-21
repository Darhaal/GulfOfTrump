/**
 * A limit on how often one chat may write to the bot, against spam. A plain in-memory window per chat id: nothing
 * is stored anywhere else, and a restart or another server instance starts a chat afresh, which is enough here –
 * the bot's whole cost is a message to the author, and Telegram itself caps what a bot may send.
 */

/** A chat may write this many times in a window: enough to send a bug report in pieces or an album of screenshots, far from a flood. */
export const LIMIT = 8;
export const WINDOW_MS = 60_000;

/** The slot a message gets: taken, refused with a word of warning (once per burst), or refused without one. */
export type Slot = "ok" | "warn" | "drop";

const chats = new Map<string, { at: number[]; warned: boolean }>();
/** Past this many chats, those quiet for a whole window are forgotten. */
const PRUNE_AT = 5000;

export function takeSlot(chat: string | number, now: number = Date.now()): Slot {
  const key = String(chat);
  const entry = chats.get(key) ?? { at: [], warned: false };
  entry.at = entry.at.filter((t) => now - t < WINDOW_MS);
  let slot: Slot = "ok";
  if (entry.at.length >= LIMIT) {
    slot = entry.warned ? "drop" : "warn";
    entry.warned = true;
  } else {
    entry.at.push(now);
    entry.warned = false;
  }
  chats.set(key, entry);
  if (chats.size > PRUNE_AT) for (const [id, e] of chats) if (!e.at.some((t) => now - t < WINDOW_MS)) chats.delete(id);
  return slot;
}

/** For tests: every chat starts afresh. */
export function resetRateLimit(): void {
  chats.clear();
}
