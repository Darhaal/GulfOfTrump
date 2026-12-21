import type { Locale } from "@/engine/types";
import type { PrivacyContent } from "./privacy";

/**
 * How the Telegram bot treats a message, in three languages (the page /privacy/telegram-bot, noindex): the bot's
 * own page, apart from the game's privacy policy (i18n/privacy.ts). What it says must match what the bot does
 * (src/server/telegram/, docs/telegram-bot.md): check it whenever the bot starts to keep, log or send anything new.
 */

const en: PrivacyContent = {
  title: "Privacy of the Telegram bot",
  updated: "Last updated 7 December 2026.",
  intro:
    "The Gulf of Trump bot lets you leave a message for the author, Artem Okhten, who answers it himself. This page says what the bot receives, where it goes and what it keeps. The game's own privacy policy is on a separate page.",
  sections: [
    {
      title: "What the bot receives",
      body: [
        "Every message you send it: text, photos, files and voice messages. With them Telegram gives the bot your numeric Telegram ID, your name, your @username if you have one, and the language of your Telegram app.",
        "The bot does not see your phone number, your contacts or anything you write in other chats.",
      ],
    },
    {
      title: "Where it goes",
      body: [
        "A message is sent to the author's own Telegram chat with your name, @username, a link to your profile and your chat ID, so that he can answer you. His reply comes back to you in this chat. Nobody else reads it.",
        "No artificial intelligence reads or writes anything in this bot: the answers are the author's own words, and the menu's texts are written by hand.",
      ],
    },
    {
      title: "What the bot keeps",
      body: [
        "Nothing. The bot has no database, and it writes the text of no message to any log. To hold back spam it remembers, for one minute, how many messages a chat has sent.",
        "The conversation itself stays in Telegram: in your chat with the bot and in the author's chat, under Telegram's rules. The site's host, Vercel, keeps ordinary server logs of requests (their time and the address they come from, which is Telegram's, not yours).",
      ],
    },
    {
      title: "How long the author keeps it",
      body: [
        "Your messages are kept while the conversation goes on, deleted if you ask, and used for nothing else. He does not give them to anyone, sell them or use them for advertising.",
        "You can ask him to delete it: write to the bot, or to artem@okhten.com.",
      ],
    },
    {
      title: "Telegram",
      body: ["Telegram carries every message and has its own privacy policy: telegram.org/privacy. You can stop at any time by stopping the bot or deleting the chat; nothing is sent without your message."],
    },
    {
      title: "Children",
      body: ["The bot is not meant for children under 13 and learns nothing about the age of those who write to it."],
    },
    {
      title: "Contact",
      body: ["Questions and requests to delete a conversation: artem@okhten.com."],
    },
  ],
};

const ru: PrivacyContent = {
  title: "Конфиденциальность Telegram-бота",
  updated: "Обновлено 7 декабря 2026 года.",
  intro:
    "Бот Gulf of Trump позволяет оставить сообщение автору, Артему Охтеню: он отвечает на него сам. Здесь написано, что бот получает, куда это попадает и что он хранит. Политика конфиденциальности самой игры – на отдельной странице.",
  sections: [
    {
      title: "Что получает бот",
      body: [
        "Каждое сообщение, которое вы ему пишете: текст, фото, файлы и голосовые сообщения. Вместе с ними Telegram передаёт боту ваш числовой Telegram ID, имя, @username, если он есть, и язык вашего Telegram.",
        "Бот не видит ваш номер телефона, ваши контакты и то, что вы пишете в других чатах.",
      ],
    },
    {
      title: "Куда это попадает",
      body: [
        "Сообщение уходит в личный чат автора в Telegram вместе с вашим именем, @username, ссылкой на профиль и ID чата, чтобы он мог вам ответить. Его ответ приходит вам в этот же чат. Больше никто его не читает.",
        "Искусственный интеллект ничего не читает и не пишет в этом боте: ответы – это слова самого автора, а тексты меню написаны вручную.",
      ],
    },
    {
      title: "Что бот хранит",
      body: [
        "Ничего. У бота нет базы данных, и текст сообщений он не записывает ни в какие журналы. Чтобы сдерживать спам, он помнит одну минуту, сколько сообщений прислал чат.",
        "Сама переписка остаётся в Telegram: в вашем чате с ботом и в чате автора, по правилам Telegram. Хостинг сайта, Vercel, ведёт обычные журналы сервера: время запроса и адрес, откуда он пришёл, – это адрес Telegram, а не ваш.",
      ],
    },
    {
      title: "Как долго хранит автор",
      body: [
        "Сообщения хранятся, пока идёт переписка, удаляются по вашей просьбе и ни для чего другого не используются. Автор никому их не передаёт, не продаёт и не использует для рекламы.",
        "Попросить удалить переписку можно в самом боте или по адресу artem@okhten.com.",
      ],
    },
    {
      title: "Telegram",
      body: ["Каждое сообщение проходит через Telegram, у которого своя политика конфиденциальности: telegram.org/privacy. Остановиться можно в любой момент: остановите бота или удалите чат. Без вашего сообщения ничего не отправляется."],
    },
    {
      title: "Дети",
      body: ["Бот не предназначен для детей до 13 лет и ничего не узнаёт о возрасте тех, кто ему пишет."],
    },
    {
      title: "Связь",
      body: ["Вопросы и просьбы стереть переписку: artem@okhten.com."],
    },
  ],
};

const uk: PrivacyContent = {
  title: "Конфіденційність Telegram-бота",
  updated: "Оновлено 7 грудня 2026 року.",
  intro:
    "Бот Gulf of Trump дає змогу залишити повідомлення авторові, Артему Охтеню: він відповідає на нього сам. Тут написано, що бот отримує, куди це потрапляє і що він зберігає. Політика конфіденційності самої гри – на окремій сторінці.",
  sections: [
    {
      title: "Що отримує бот",
      body: [
        "Кожне повідомлення, яке ви йому пишете: текст, фото, файли та голосові повідомлення. Разом із ними Telegram передає боту ваш числовий Telegram ID, ім'я, @username, якщо він є, і мову вашого Telegram.",
        "Бот не бачить ваш номер телефону, ваші контакти і те, що ви пишете в інших чатах.",
      ],
    },
    {
      title: "Куди це потрапляє",
      body: [
        "Повідомлення йде в особистий чат автора в Telegram разом із вашим ім'ям, @username, посиланням на профіль і ID чату, щоб він міг вам відповісти. Його відповідь приходить вам у цей самий чат. Більше ніхто його не читає.",
        "Штучний інтелект нічого не читає і не пише в цьому боті: відповіді – це слова самого автора, а тексти меню написані вручну.",
      ],
    },
    {
      title: "Що бот зберігає",
      body: [
        "Нічого. У бота немає бази даних, і текст повідомлень він не записує в жодні журнали. Щоб стримувати спам, він пам'ятає одну хвилину, скільки повідомлень надіслав чат.",
        "Сама переписка лишається в Telegram: у вашому чаті з ботом і в чаті автора, за правилами Telegram. Хостинг сайту, Vercel, веде звичайні журнали сервера: час запиту й адресу, звідки він прийшов, – це адреса Telegram, а не ваша.",
      ],
    },
    {
      title: "Як довго зберігає автор",
      body: [
        "Повідомлення зберігаються, поки триває листування, видаляються на ваше прохання й ні для чого іншого не використовуються. Автор нікому їх не передає, не продає і не використовує для реклами.",
        "Попросити видалити листування можна в самому боті або за адресою artem@okhten.com.",
      ],
    },
    {
      title: "Telegram",
      body: ["Кожне повідомлення проходить через Telegram, у якого своя політика конфіденційності: telegram.org/privacy. Зупинитися можна будь-коли: зупиніть бота або видаліть чат. Без вашого повідомлення нічого не надсилається."],
    },
    {
      title: "Діти",
      body: ["Бот не призначений для дітей до 13 років і нічого не дізнається про вік тих, хто йому пише."],
    },
    {
      title: "Зв'язок",
      body: ["Питання та прохання стерти листування: artem@okhten.com."],
    },
  ],
};

export const PRIVACY_BOT: Record<Locale, PrivacyContent> = { en, ru, uk };
