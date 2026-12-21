/**
 * Sets up the Telegram bot's webhook from the owner's own machine (docs/telegram-bot.md). The values come from the
 * environment; the token and the secret are never printed.
 *
 *   node --env-file=.env.local scripts/telegram-webhook.mjs chats          the chats that wrote to the bot (their IDs, for TELEGRAM_OWNER_CHAT_ID)
 *   node --env-file=.env.local scripts/telegram-webhook.mjs set <url>      point Telegram at the route, with the secret
 *   node --env-file=.env.local scripts/telegram-webhook.mjs info           where Telegram sends updates now, and its last error
 *   node --env-file=.env.local scripts/telegram-webhook.mjs delete         stop the webhook (needed before `chats` once one is set)
 */

const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
const [command, url] = process.argv.slice(2);

if (!token) {
  console.error("TELEGRAM_BOT_TOKEN is not set (run with --env-file=.env.local).");
  process.exit(1);
}

async function call(method, payload = {}) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => null);
  if (!data?.ok) {
    console.error(`${method} failed: ${response.status} ${data?.description ?? ""}`.trim());
    process.exit(1);
  }
  return data.result;
}

if (command === "chats") {
  const updates = await call("getUpdates", { allowed_updates: ["message"] });
  const chats = new Map(updates.filter((u) => u.message?.chat?.type === "private").map((u) => [u.message.chat.id, u.message.chat]));
  if (!chats.size) console.log("No chat has written to the bot yet: send it a message, then run this again.");
  for (const chat of chats.values()) console.log(`${chat.id}  ${[chat.first_name, chat.last_name].filter(Boolean).join(" ")} ${chat.username ? `@${chat.username}` : ""}`.trimEnd());
} else if (command === "set") {
  if (!secret) {
    console.error("TELEGRAM_WEBHOOK_SECRET is not set.");
    process.exit(1);
  }
  if (!url || !/^https:\/\//.test(url)) {
    console.error("Give the route's https address: set https://thegulfoftrump.com/api/telegram");
    process.exit(1);
  }
  await call("setWebhook", { url, secret_token: secret, allowed_updates: ["message"] });
  console.log(`Webhook set to ${url}`);
} else if (command === "info") {
  const info = await call("getWebhookInfo");
  console.log(JSON.stringify({ url: info.url || null, pending: info.pending_update_count, lastError: info.last_error_message ?? null }, null, 2));
} else if (command === "delete") {
  await call("deleteWebhook");
  console.log("Webhook removed.");
} else {
  console.error("Usage: telegram-webhook.mjs chats | set <url> | info | delete");
  process.exit(1);
}
