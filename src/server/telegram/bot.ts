import "server-only";

import type { Locale } from "@/engine/types";
import { ownerChatId, telegramApi } from "./api";
import { takeSlot } from "./rateLimit";
import { downloadButtons, type Kind, localeOf, needText, OWNER, privacyUrl, textsFor, type Topic, topicOfLabel } from "./texts";

/**
 * The game's Telegram bot (docs/telegram-bot.md): a player leaves a message and the author answers it. Everything it
 * says is written by hand (texts.ts) – no model composes an answer – and it keeps nothing: there is no database. The
 * player's chat id travels in the message the author receives (the "ID:" line), so his reply to that message is read
 * back to the right chat; and which kind of message a line is (a bug, a question, an idea) travels in the reply box
 * the bot asked it in (a "#bug" tag at the end of the prompt). Private chats only.
 */

// ── The Bot API's shapes, as far as the bot reads them ──────────────────────────────────────────────────────────

export interface TgUser {
  id: number;
  is_bot?: boolean;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
}
export interface TgMessage {
  message_id: number;
  chat: { id: number; type: string };
  from?: TgUser;
  text?: string;
  caption?: string;
  // A message with one of these carries a file the author can be sent whole (copyMessage); the caption is its text.
  photo?: unknown;
  document?: unknown;
  video?: unknown;
  animation?: unknown;
  audio?: unknown;
  voice?: unknown;
  reply_to_message?: { message_id: number; text?: string; caption?: string; from?: TgUser };
}
export interface TgUpdate {
  update_id?: number;
  message?: TgMessage;
}

const FILES = ["photo", "document", "video", "animation", "audio", "voice"] as const;
const hasFile = (message: TgMessage) => FILES.some((key) => message[key] !== undefined);

// ── Words and limits of a message ───────────────────────────────────────────────────────────────────────────────

const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Telegram's limits: 4096 characters for a text, 1024 for a file's caption, counted after the markup is read. */
const TEXT_LIMIT = 4096;
const CAPTION_LIMIT = 1024;

/** The player's words, cut (and ended with "…") only if, escaped and set after the header, they would not fit in `room`. */
function fit(raw: string, room: number): string {
  if (escapeHtml(raw).length <= room) return raw;
  let words = raw;
  while (words && escapeHtml(words).length > room - 1) words = words.slice(0, Math.floor(words.length * 0.9));
  return `${words}…`;
}

// ── Sending ─────────────────────────────────────────────────────────────────────────────────────────────────────

type Reply = Record<string, unknown>;

const send = (chatId: number | string, text: string, markup?: Reply) =>
  telegramApi("sendMessage", { chat_id: chatId, text, disable_web_page_preview: true, ...(markup ? { reply_markup: markup } : {}) });

/** The menu under the message field: write a bug, a question, an idea; what is needed; where to download. */
function keyboard(locale: Locale): Reply {
  const { labels, placeholder } = textsFor(locale);
  return {
    keyboard: [[{ text: labels.bug }], [{ text: labels.question }, { text: labels.idea }], [{ text: labels.need }, { text: labels.download }]],
    is_persistent: true,
    resize_keyboard: true,
    input_field_placeholder: placeholder,
  };
}

/** A prompt with a reply box open, tagged so the answer to it is known for what it is (see kindOfReply). */
function ask(chatId: number, locale: Locale, kind: "bug" | "question" | "idea") {
  const t = textsFor(locale);
  return send(chatId, `${t.prompts[kind]}\n\n#${kind}`, { force_reply: true, input_field_placeholder: t.promptPlaceholder });
}

async function showTopic(chatId: number, locale: Locale, topic: Topic) {
  const t = textsFor(locale);
  if (topic === "bug" || topic === "question" || topic === "idea") return ask(chatId, locale, topic);
  if (topic === "need") return send(chatId, needText(locale), keyboard(locale));
  return send(chatId, t.downloadIntro, { inline_keyboard: downloadButtons(locale).map(({ text, url }) => [{ text, url }]) });
}

// ── A player writes ─────────────────────────────────────────────────────────────────────────────────────────────

const COMMANDS: Record<string, Topic> = { bug: "bug", question: "question", idea: "idea", need: "need", download: "download" };

/** What the player was asked when he wrote this: the tag at the end of the bot's own prompt he replied to. */
function kindOfReply(message: TgMessage): Kind {
  const prompt = message.reply_to_message;
  if (!prompt?.from?.is_bot) return "message";
  const tag = /#(bug|question|idea)\s*$/.exec(prompt.text ?? "")?.[1];
  return (tag as Kind | undefined) ?? "message";
}

/** The lines the author reads above a player's words: what kind, who (a profile link), their language and chat id. */
function header(message: TgMessage, kind: Kind): string {
  const from = message.from;
  const name = [from?.first_name, from?.last_name].filter(Boolean).join(" ") || "Telegram";
  const user = from?.username && /^\w+$/.test(from.username) ? from.username : undefined;
  const who = `<a href="tg://user?id=${message.chat.id}">${escapeHtml(name)}</a>${user ? ` (@${user}, https://t.me/${user})` : ""}`;
  return [OWNER.kinds[kind], `${OWNER.from}: ${who}`, `${OWNER.language}: ${escapeHtml(from?.language_code ?? "?")}`, `ID: ${message.chat.id}`].join("\n");
}

/** Sends the author a player's message with its header. Returns whether it arrived, or "skipped" for a kind the bot does not pass on. */
async function passToAuthor(message: TgMessage, kind: Kind, owner: string): Promise<boolean | "skipped"> {
  const head = header(message, kind);
  if (message.text !== undefined) {
    const body = fit(message.text.trim(), TEXT_LIMIT - head.length - 2);
    return (await telegramApi("sendMessage", { chat_id: owner, parse_mode: "HTML", disable_web_page_preview: true, text: `${head}\n\n${escapeHtml(body)}` })) !== null;
  }
  if (hasFile(message)) {
    const body = message.caption ? `\n\n${escapeHtml(fit(message.caption.trim(), CAPTION_LIMIT - head.length - 2))}` : "";
    const copied = await telegramApi("copyMessage", { chat_id: owner, from_chat_id: message.chat.id, message_id: message.message_id, caption: `${head}${body}`, parse_mode: "HTML" });
    return copied !== null;
  }
  return "skipped";
}

async function fromPlayer(message: TgMessage, owner: string | undefined): Promise<void> {
  const chatId = message.chat.id;
  const locale = localeOf(message.from?.language_code);
  const t = textsFor(locale);
  const text = message.text?.trim();

  if (text) {
    const command = /^\/(\w+)/.exec(text)?.[1]?.toLowerCase();
    if (command === "privacy") return void (await send(chatId, `${t.privacy}\n${privacyUrl(locale)}`, keyboard(locale)));
    if (command && COMMANDS[command]) return void (await showTopic(chatId, locale, COMMANDS[command]));
    // /start, /help and any other command: the greeting and the menu.
    if (command) return void (await send(chatId, t.welcome, keyboard(locale)));
    // A tap on the menu is the label sent as text, in whichever language the menu was drawn.
    const topic = topicOfLabel(text);
    if (topic) return void (await showTopic(chatId, locale, topic));
  }

  const kind = kindOfReply(message);
  const passed = owner ? await passToAuthor(message, kind, owner) : false;
  if (passed === "skipped") return void (await send(chatId, t.unsupported, keyboard(locale)));
  await send(chatId, passed ? t.sent : t.failed, keyboard(locale));
}

// ── The author writes ───────────────────────────────────────────────────────────────────────────────────────────

/** The chat a message of the author's header names: the first "ID:" line, which is the header's own. */
function playerOf(source: string): string | undefined {
  return /(?:^|\n)ID: (\d{1,15})(?:\n|$)/.exec(source)?.[1];
}

/** The author's reply to a player's message goes to that player; anything he writes that is not a reply is not passed on. */
async function fromOwner(message: TgMessage, owner: string): Promise<void> {
  const quoted = message.reply_to_message;
  if (!quoted) return void (await send(owner, OWNER.hint));
  // Only a message the bot itself sent carries a player's id: a reply to anything else names nobody.
  const player = quoted.from?.is_bot ? playerOf(quoted.text ?? quoted.caption ?? "") : undefined;
  if (!player) return void (await send(owner, OWNER.noPlayer));
  const delivered =
    message.text !== undefined
      ? await telegramApi("sendMessage", { chat_id: player, text: message.text })
      : await telegramApi("copyMessage", { chat_id: player, from_chat_id: message.chat.id, message_id: message.message_id });
  if (delivered === null) await send(owner, OWNER.notDelivered);
}

// ── Entry point ─────────────────────────────────────────────────────────────────────────────────────────────────

export async function handleTelegramUpdate(update: TgUpdate): Promise<void> {
  const message = update.message;
  if (!message || message.chat.type !== "private") return;
  const owner = ownerChatId();
  if (owner && String(message.chat.id) === owner) return void (await fromOwner(message, owner));
  const slot = takeSlot(message.chat.id);
  if (slot === "drop") return;
  if (slot === "warn") return void (await send(message.chat.id, textsFor(localeOf(message.from?.language_code)).slow));
  await fromPlayer(message, owner);
}
