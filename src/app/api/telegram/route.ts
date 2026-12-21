import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { SECRET_HEADER, webhookSecret } from "@/server/telegram/api";
import { handleTelegramUpdate, type TgUpdate } from "@/server/telegram/bot";

export const runtime = "nodejs";

function secretMatches(received: string | null): boolean {
  const expected = webhookSecret();
  if (!expected || !received) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * The webhook of the game's Telegram bot (docs/telegram-bot.md). Unlike the game's other routes it is not behind
 * rejectNonLocal: Telegram's servers call it, from no browser and no loopback. What lets a request in is the secret
 * Telegram sends with every update – the one given to setWebhook – and with no secret set the route answers nobody.
 * A real update is always answered 200, so a step that failed is not retried by Telegram and the player not messaged twice.
 */
export async function POST(request: Request) {
  if (!secretMatches(request.headers.get(SECRET_HEADER))) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  const update = (await request.json().catch(() => null)) as TgUpdate | null;
  if (update && typeof update === "object") {
    try {
      await handleTelegramUpdate(update);
    } catch (error) {
      // The kind of failure only: a message holds a player's words.
      console.error(`[telegram] update failed: ${error instanceof Error ? error.name : "unknown"}`);
    }
  }
  return NextResponse.json({ ok: true });
}
