import { DOWNLOAD_URL, ITCH_URL, SITE_URL, STORE_URL } from "@/constants/app";
import type { Locale } from "@/engine/types";
import { AUTHOR_EMAIL } from "@/i18n/author";
import { downloadPage } from "@/i18n/downloadPage";
import { localePath } from "@/lib/localePath";

/**
 * What the bot says, in the player's Telegram language (Russian, Ukrainian, English; anything else gets English).
 * Plain text, written by hand: the bot never composes an answer. "What do I need to play" is the site's own list
 * (i18n/downloadPage.ts), so the bot and the page never disagree. Dashes are short (–), as everywhere in the game.
 */

/** A topic of the menu: bug, question and idea write to the author, the others answer. */
export type Topic = "bug" | "question" | "idea" | "need" | "download";
/** What a message to the author is about; "message" is a line written without choosing one. */
export type Kind = "bug" | "question" | "idea" | "message";

/** The language of a Telegram client (its language_code: "ru", "uk", "en-US", "pt-br") among the game's three. */
export function localeOf(code: string | undefined): Locale {
  if (/^ru(?![a-z])/i.test(code ?? "")) return "ru";
  if (/^uk(?![a-z])/i.test(code ?? "")) return "uk";
  return "en";
}

interface Texts {
  welcome: string;
  /** The grey hint in the message field. */
  placeholder: string;
  labels: Record<Topic, string>;
  /** Asked with a reply box: what to write for each kind of message. */
  prompts: Record<"bug" | "question" | "idea", string>;
  promptPlaceholder: string;
  sent: string;
  failed: string;
  slow: string;
  unsupported: string;
  downloadIntro: string;
  downloadLinks: [store: string, installer: string, itch: string, site: string];
  privacy: string;
  /** "and the demo works in a browser" – after the list of what is needed. */
  demo: string;
}

const TEXTS: Record<Locale, Texts> = {
  en: {
    welcome:
      "Hi! This is the Gulf of Trump bot.\n\nHere you can report a bug, ask a question or suggest an idea. The author reads every message himself and answers right here. Pick an option below, or just write.",
    placeholder: "Choose an option or write a message",
    labels: { bug: "🐞 Report a bug", question: "❓ Ask a question", idea: "💡 Suggest an idea", need: "🎮 What do I need to play?", download: "⬇️ Download" },
    prompts: {
      bug: "Describe what went wrong: what you did, what you expected and what happened. A screenshot or a file helps.",
      question: "Write your question.",
      idea: "Write your idea or suggestion.",
    },
    promptPlaceholder: "Write here",
    sent: "Your message has reached the author. His answer will come here, in this chat.",
    failed: `We could not pass your message on just now. Please write by email: ${AUTHOR_EMAIL}`,
    slow: "That is a lot of messages at once. Please wait a minute and write again.",
    unsupported: "I can pass on text, photos, files and voice messages. Please send one of those.",
    downloadIntro: "Gulf of Trump is free for Windows 10 and 11. Choose where to get it:",
    downloadLinks: ["Microsoft Store", "Installer (GitHub)", "itch.io", "The download page"],
    privacy: "How this bot treats your messages:",
    demo: "The demo on the site opens in any browser.",
  },
  ru: {
    welcome:
      "Здравствуйте! Это бот игры Gulf of Trump.\n\nЗдесь можно сообщить об ошибке, задать вопрос или предложить идею. Автор читает каждое сообщение сам и отвечает прямо здесь. Выберите пункт ниже или просто напишите.",
    placeholder: "Выберите пункт или напишите сообщение",
    labels: { bug: "🐞 Сообщить об ошибке", question: "❓ Задать вопрос", idea: "💡 Предложить идею", need: "🎮 Что нужно для игры?", download: "⬇️ Скачать" },
    prompts: {
      bug: "Опишите, что пошло не так: что вы делали, чего ждали и что получилось. Скриншот или файл поможет.",
      question: "Напишите свой вопрос.",
      idea: "Напишите свою идею или предложение.",
    },
    promptPlaceholder: "Пишите здесь",
    sent: "Ваше сообщение дошло до автора. Ответ придёт сюда, в этот чат.",
    failed: `Сейчас не получилось передать ваше сообщение. Напишите, пожалуйста, на почту: ${AUTHOR_EMAIL}`,
    slow: "Слишком много сообщений сразу. Подождите минуту и напишите снова.",
    unsupported: "Я могу передать текст, фото, файлы и голосовые сообщения. Отправьте что-то из этого.",
    downloadIntro: "Gulf of Trump бесплатна для Windows 10 и 11. Выберите, где её взять:",
    downloadLinks: ["Microsoft Store", "Установщик (GitHub)", "itch.io", "Страница загрузки"],
    privacy: "Как этот бот обращается с вашими сообщениями:",
    demo: "Демо на сайте открывается в любом браузере.",
  },
  uk: {
    welcome:
      "Вітаю! Це бот гри Gulf of Trump.\n\nТут можна повідомити про помилку, поставити питання або запропонувати ідею. Автор читає кожне повідомлення сам і відповідає просто тут. Оберіть пункт нижче або просто напишіть.",
    placeholder: "Оберіть пункт або напишіть повідомлення",
    labels: { bug: "🐞 Повідомити про помилку", question: "❓ Поставити питання", idea: "💡 Запропонувати ідею", need: "🎮 Що потрібно для гри?", download: "⬇️ Завантажити" },
    prompts: {
      bug: "Опишіть, що пішло не так: що ви робили, чого чекали і що вийшло. Знімок екрана або файл допоможе.",
      question: "Напишіть своє питання.",
      idea: "Напишіть свою ідею або пропозицію.",
    },
    promptPlaceholder: "Пишіть тут",
    sent: "Ваше повідомлення дійшло до автора. Відповідь прийде сюди, в цей чат.",
    failed: `Зараз не вдалося передати ваше повідомлення. Напишіть, будь ласка, на пошту: ${AUTHOR_EMAIL}`,
    slow: "Забагато повідомлень одразу. Зачекайте хвилину і напишіть знову.",
    unsupported: "Я можу передати текст, фото, файли та голосові повідомлення. Надішліть щось із цього.",
    downloadIntro: "Gulf of Trump безкоштовна для Windows 10 і 11. Оберіть, де її взяти:",
    downloadLinks: ["Microsoft Store", "Інсталятор (GitHub)", "itch.io", "Сторінка завантаження"],
    privacy: "Як цей бот поводиться з вашими повідомленнями:",
    demo: "Демо на сайті відкривається в будь-якому браузері.",
  },
};

export const textsFor = (locale: Locale): Texts => TEXTS[locale];

/** The topic a keyboard button's label stands for, in whichever of the three languages it was drawn. */
export function topicOfLabel(text: string): Topic | undefined {
  for (const locale of Object.keys(TEXTS) as Locale[]) {
    for (const [topic, label] of Object.entries(TEXTS[locale].labels)) if (label === text) return topic as Topic;
  }
  return undefined;
}

/** "What do I need to play": the download page's own list of what the game needs, with its address. */
export function needText(locale: Locale): string {
  const list = downloadPage(locale).blocks.find((block) => block.kind === "list");
  const need = list?.kind === "list" ? [`${list.title}:`, ...list.items.map((item) => `• ${item}`), ""] : [];
  return [...need, TEXTS[locale].demo, `${SITE_URL}${localePath(locale, "/download")}`].join("\n");
}

/** The buttons under "Download": the Store, the installer, itch.io and the site's page. */
export function downloadButtons(locale: Locale): { text: string; url: string }[] {
  const [store, installer, itch, site] = TEXTS[locale].downloadLinks;
  return [
    { text: store, url: STORE_URL },
    { text: installer, url: DOWNLOAD_URL },
    { text: itch, url: ITCH_URL },
    { text: site, url: `${SITE_URL}${localePath(locale, "/download")}` },
  ];
}

/** The page that says how the bot treats a message (app/[lang]/privacy/telegram-bot), in the player's language. */
export const privacyUrl = (locale: Locale): string => `${SITE_URL}${localePath(locale, "/privacy/telegram-bot")}`;

/**
 * What the author reads, in Russian: the first lines of each message that arrives and what the bot tells him when
 * a reply cannot go out. The "ID:" line is what his reply is read back from (bot.ts playerOf), so it stays as it is.
 */
export const OWNER = {
  kinds: { bug: "🐞 Ошибка", question: "❓ Вопрос", idea: "💡 Идея", message: "✉️ Сообщение" } as Record<Kind, string>,
  from: "От",
  language: "Язык",
  hint: "Сообщения игроков приходят сюда. Чтобы ответить, ответьте реплаем (Reply) на сообщение игрока: бот перешлёт ответ ему. Сообщение без реплая бот не пересылает.",
  noPlayer: "Не вижу, кому ответить: ответьте реплаем именно на сообщение игрока, в котором есть строка «ID: …».",
  notDelivered: "Ответ не дошёл: игрок мог остановить бота или удалить чат.",
} as const;
