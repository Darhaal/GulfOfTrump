import "server-only";

/**
 * A minimal Telegram Bot API client for the game's bot (docs/telegram-bot.md). Server-only: the token and the
 * owner's chat id come from the environment, never reach the browser and are never written to a log or an error.
 */

const API_BASE = "https://api.telegram.org";
const TIMEOUT_MS = 10_000;

/** The header Telegram sends with every update: the secret given to setWebhook. */
export const SECRET_HEADER = "x-telegram-bot-api-secret-token";

/** The bot's token from BotFather (TELEGRAM_BOT_TOKEN). */
export const botToken = (): string | undefined => process.env.TELEGRAM_BOT_TOKEN?.trim() || undefined;

/** The secret the webhook was registered with (TELEGRAM_WEBHOOK_SECRET). */
export const webhookSecret = (): string | undefined => process.env.TELEGRAM_WEBHOOK_SECRET?.trim() || undefined;

/** The author's own chat (TELEGRAM_OWNER_CHAT_ID), where the players' messages arrive; a value that is not a number counts as unset. */
export function ownerChatId(): string | undefined {
  const id = process.env.TELEGRAM_OWNER_CHAT_ID?.trim();
  return id && /^-?\d+$/.test(id) ? id : undefined;
}

/** Calls one Bot API method. Returns its result, or null on any failure (no token, a refusal, a timeout). */
export async function telegramApi<T = unknown>(method: string, payload: Record<string, unknown>): Promise<T | null> {
  const token = botToken();
  if (!token) return null;
  try {
    const response = await fetch(`${API_BASE}/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const data = (await response.json().catch(() => null)) as { ok: boolean; result?: T } | null;
    if (!data?.ok) {
      // The method and the status only: not the address (it holds the token), not the payload (it holds a player's words).
      console.error(`[telegram] ${method} failed: ${response.status}`);
      return null;
    }
    return data.result ?? (true as T);
  } catch (error) {
    console.error(`[telegram] ${method} error: ${error instanceof Error ? error.name : "unknown"}`);
    return null;
  }
}
