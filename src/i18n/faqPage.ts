import { MAX_ORDERS, SUPPORT_URL, TELEGRAM_BOT_URL } from "@/constants/app";
import type { Locale } from "@/engine/types";
import { faqEntries } from "@/lib/faq";
import { AUTHOR_EMAIL } from "./author";
import { translate } from "./translate";
import { downloadPage } from "./downloadPage";
import { pageQuestions, type InfoPageContent } from "./infoPage";

/**
 * The page "Questions and answers" (/faq), in three languages
 * (i18n/infoPage.ts): the front page's questions word for word (lib/faq.ts),
 * then playing, the AI game master and installing – the last group is the
 * download page's own questions, so the two never disagree. Each question is
 * folded and counts as faq_open in GA4 by its id. "{orders}" is the cap on
 * orders a turn.
 */
const QUESTION_IDS = {
  play: ["countries", "roles", "orders", "turn", "history", "lose"],
  master: ["plan", "key", "rules", "data"],
} as const;

const TEXT: Record<Locale, {
  title: string;
  description: string;
  lead: string;
  groups: [game: string, play: string, master: string, install: string];
  support: [string, string];
  /** The question about reaching the author, shown while the Telegram bot has an address (constants/app.ts). */
  contact: [string, string];
  play: [string, string][];
  master: [string, string][];
  links: [string, string, string, telegram: string];
  cta: { title: string; body: string };
}> = {
  en: {
    title: "Questions and answers",
    description: "Answers about Gulf of Trump: the dates and countries, orders and turns, the AI game master on your ChatGPT plan or API key, what is sent, installing on Windows and saves.",
    lead: "What people ask before and after their first game: the dates, the orders, the AI game master on your ChatGPT plan or your own API key, and installing it on Windows.",
    groups: ["The game", "Playing", "The AI game master", "Installing"],
    support: ["How can I support the author?", "The game is free. A donation on Ko-fi is voluntary and unlocks nothing: every date, country and feature is the same for everyone."],
    play: [
      ["Which countries can I play?", "Any country on the map, from great powers to small states; in 1991 even the Soviet and Yugoslav republics that have no land of their own yet, in 1964 the Viet Cong, in 1999 the Kosovo Liberation Army."],
      ["Do I have to play the head of state?", "No. You can lead a country or play its opposition, a dissident, an émigré, a minister or a general."],
      ["How do orders work?", "Write in plain words what your government does this turn, up to {orders} orders, or take moves from the panels. They are intentions, not commands: the game master decides how far each one gets, and the engine checks the result."],
      ["How long is a turn?", "You choose before each turn: a week, a month, a quarter, half a year or a year. Short turns suit a hot war, long ones peace."],
      ["Will history repeat itself?", "Only if you let it. In the historical mode the governments keep history's plans and its later steps come on their dates unless your moves stop them; in the free mode the world goes its own way from the first day."],
      ["What happens if I lose?", "The game goes on. Lose your land and you govern from exile; overthrown, you play on as the new government."],
    ],
    master: [
      ["Which ChatGPT plan do I need?", "A ChatGPT account you can sign in with. Turns count against your plan like any chat; how many you get depends on your plan and OpenAI's current limits."],
      ["Do I need an API key?", "No. The game signs in through OpenAI's official Sign in with ChatGPT: no key, no tokens to buy, no subscription to the game. If you would rather not use a ChatGPT plan, Settings also takes your own API key: Gemini (it has a free tier), Claude, OpenAI, OpenRouter, xAI, DeepSeek, Mistral or Groq – or a model on your own computer through Ollama or LM Studio, which costs nothing."],
      ["Can the game master break the rules?", "It proposes, the engine decides: every change is checked against the game's rules and the state before the turn, and what does not fit is cut or corrected. The map, the armies and the books are counted by the engine."],
      ["What is sent, and to whom?", "To write a turn, the game sends OpenAI your orders, your letters and the part of the state the turn needs, with storage turned off. The developer gets none of it; anonymous statistics only if you agree. On your own API key the same goes to the service you chose, under its terms: some free tiers use what they receive to improve their models. The key stays on your computer, encrypted, and goes only to that service."],
    ],
    contact: ["How do I report a bug or ask the author a question?", `Write to the game's Telegram bot: choose a bug, a question or an idea, and the author reads it and answers there himself. Email works too: ${AUTHOR_EMAIL}.`],
    links: ["How to play", "How the AI game master works", "Download", "Telegram bot"],
    cta: { title: "Try it yourself", body: "Free for Windows 10 and 11: the Microsoft Store or the installer. You need a ChatGPT account or an API key." },
  },
  ru: {
    title: "Вопросы и ответы",
    description: "Ответы о Gulf of Trump: даты и страны, приказы и ходы, ИИ-ведущий на вашем плане ChatGPT или своём API-ключе, что отправляется, установка на Windows и сохранения.",
    lead: "Что спрашивают до первой партии и после неё: даты, приказы, ИИ-ведущий на вашем плане ChatGPT или своём API-ключе и установка на Windows.",
    groups: ["Игра", "Игровой процесс", "ИИ-ведущий", "Установка"],
    support: ["Как поддержать автора?", "Игра бесплатна. Поддержка на Ko-fi – добровольная и ничего не открывает: все даты, страны и возможности одинаковы для всех."],
    play: [
      ["За какие страны можно играть?", "За любую страну на карте, от великих держав до маленьких государств; в 1991-м даже за советские и югославские республики, у которых ещё нет своей земли, в 1964-м – за Вьетконг, в 1999-м – за Армию освобождения Косова."],
      ["Обязательно играть главой государства?", "Нет. Можно вести страну, а можно играть за её оппозицию, диссидента, эмигранта, министра или генерала."],
      ["Как работают приказы?", "Напишите обычными словами, что ваше правительство делает за ход, – до {orders} приказов, – или возьмите действия из панелей. Это намерения, а не команды: ведущий решает, насколько далеко продвинется каждый, а движок проверяет результат."],
      ["Сколько длится ход?", "Вы выбираете перед каждым ходом: неделя, месяц, квартал, полгода или год. Короткие ходы подходят для горячей войны, длинные – для мирного времени."],
      ["История повторится?", "Только если вы позволите. В историческом режиме правительства следуют планам истории, и её дальнейшие шаги приходят в свои даты, пока ваши ходы их не остановят; в свободном режиме мир с первого дня идёт своим путём."],
      ["Что будет, если я проиграю?", "Игра продолжится. Потеряете территорию – будете править из изгнания; свергнут – продолжите играть за новое правительство."],
    ],
    master: [
      ["Какой план ChatGPT нужен?", "Аккаунт ChatGPT, которым можно войти. Ходы расходуют лимиты вашего плана, как обычный чат; сколько их – зависит от плана и текущих лимитов OpenAI."],
      ["Нужен ли API-ключ?", "Нет. Игра входит через официальный вход OpenAI – Sign in with ChatGPT: ни ключа, ни покупки токенов, ни подписки на игру. Если не хотите тратить план ChatGPT, в настройках можно вставить свой API-ключ: Gemini (есть бесплатный уровень), Claude, OpenAI, OpenRouter, xAI, DeepSeek, Mistral или Groq – или подключить модель на своём компьютере через Ollama или LM Studio, это ничего не стоит."],
      ["Может ли ведущий нарушить правила?", "Он предлагает, движок решает: каждое изменение сверяется с правилами игры и состоянием до хода, а что не сходится, отсекается или поправляется. Карту, армии и бюджет считает движок."],
      ["Что отправляется и кому?", "Чтобы написать ход, игра отправляет в OpenAI ваши приказы, письма и ту часть состояния, что нужна ходу, – с отключённым хранением. Разработчику ничего из этого не уходит; анонимная статистика – только с вашего согласия. На своём API-ключе то же уходит в выбранный сервис по его правилам: некоторые бесплатные уровни используют полученное для улучшения своих моделей. Ключ хранится на вашем компьютере в зашифрованном виде и уходит только этому сервису."],
    ],
    contact: ["Как сообщить об ошибке или задать вопрос автору?", `Напишите в Telegram-бот игры: выберите ошибку, вопрос или идею, и автор прочитает и ответит там сам. Можно и на почту: ${AUTHOR_EMAIL}.`],
    links: ["Как играть", "Как работает ИИ-ведущий", "Скачать", "Telegram-бот"],
    cta: { title: "Попробуйте сами", body: "Бесплатно для Windows 10 и 11: Microsoft Store или установщик. Нужен аккаунт ChatGPT или API-ключ." },
  },
  uk: {
    title: "Запитання й відповіді",
    description: "Відповіді про Gulf of Trump: дати й країни, накази й ходи, ШІ-ведучий на вашому плані ChatGPT або API-ключі, що надсилається, встановлення на Windows і збереження.",
    lead: "Що запитують до першої партії й після неї: дати, накази, ШІ-ведучий на вашому плані ChatGPT або власному API-ключі і встановлення на Windows.",
    groups: ["Гра", "Ігровий процес", "ШІ-ведучий", "Встановлення"],
    support: ["Як підтримати автора?", "Гра безкоштовна. Підтримка на Ko-fi – добровільна й нічого не відкриває: усі дати, країни й можливості однакові для всіх."],
    play: [
      ["За які країни можна грати?", "За будь-яку країну на мапі, від великих держав до маленьких країн; у 1991-му навіть за радянські та югославські республіки, які ще не мають власної землі, у 1964-му – за В'єтконг, у 1999-му – за Армію визволення Косова."],
      ["Обов'язково грати главою держави?", "Ні. Можна вести країну, а можна грати за її опозицію, дисидента, емігранта, міністра чи генерала."],
      ["Як працюють накази?", "Напишіть звичайними словами, що ваш уряд робить за хід, – до {orders} наказів, – або візьміть дії з панелей. Це наміри, а не команди: ведучий вирішує, наскільки далеко просунеться кожен, а рушій перевіряє результат."],
      ["Скільки триває хід?", "Ви обираєте перед кожним ходом: тиждень, місяць, квартал, пів року або рік. Короткі ходи пасують гарячій війні, довгі – мирному часу."],
      ["Історія повториться?", "Лише якщо ви дозволите. В історичному режимі уряди йдуть за планами історії, і її подальші кроки настають у свої дати, доки ваші ходи їх не зупинять; у вільному режимі світ з першого дня йде своїм шляхом."],
      ["Що буде, якщо я програю?", "Гра триватиме. Втратите територію – правитимете з вигнання; повалять – гратимете далі за новий уряд."],
    ],
    master: [
      ["Який план ChatGPT потрібен?", "Акаунт ChatGPT, яким можна увійти. Ходи витрачають ліміти вашого плану, як звичайний чат; скільки їх – залежить від плану й поточних лімітів OpenAI."],
      ["Чи потрібен API-ключ?", "Ні. Гра входить через офіційний вхід OpenAI – Sign in with ChatGPT: ні ключа, ні купівлі токенів, ні підписки на гру. Якщо не хочете витрачати план ChatGPT, у налаштуваннях можна вставити власний API-ключ: Gemini (є безкоштовний рівень), Claude, OpenAI, OpenRouter, xAI, DeepSeek, Mistral або Groq – чи підключити модель на своєму комп'ютері через Ollama або LM Studio, це нічого не коштує."],
      ["Чи може ведучий порушити правила?", "Він пропонує, рушій вирішує: кожна зміна звіряється з правилами гри та станом до ходу, а що не сходиться, відтинається або виправляється. Мапу, армії й бюджет рахує рушій."],
      ["Що надсилається і кому?", "Щоб написати хід, гра надсилає до OpenAI ваші накази, листи й ту частину стану, що потрібна ходу, – з вимкненим зберіганням. Розробникові нічого з цього не надходить; анонімна статистика – лише з вашої згоди. На власному API-ключі те саме йде до вибраного сервісу за його правилами: деякі безкоштовні рівні використовують отримане для покращення своїх моделей. Ключ зберігається на вашому комп'ютері в зашифрованому вигляді й іде лише цьому сервісу."],
    ],
    contact: ["Як повідомити про помилку або поставити питання авторові?", `Напишіть у Telegram-бот гри: оберіть помилку, питання чи ідею, і автор прочитає та відповість там сам. Можна й на пошту: ${AUTHOR_EMAIL}.`],
    links: ["Як грати", "Як працює ШІ-ведучий", "Завантажити", "Telegram-бот"],
    cta: { title: "Спробуйте самі", body: "Безкоштовно для Windows 10 і 11: Microsoft Store або інсталятор. Потрібен акаунт ChatGPT або API-ключ." },
  },
};

export function faqPage(locale: Locale): InfoPageContent {
  const c = TEXT[locale];
  const fill = (text: string) => text.replaceAll("{orders}", String(MAX_ORDERS));
  const group = (ids: readonly string[], items: [string, string][]) => items.map(([q, a], i) => ({ id: ids[i], q, a: [fill(a)] }));
  return {
    path: "/faq",
    title: c.title,
    description: c.description,
    lead: c.lead,
    blocks: [
      {
        kind: "questions",
        title: c.groups[0],
        folded: true,
        items: [
          ...faqEntries(locale).map((e) => ({ id: e.id, q: e.question, a: [e.answer] })),
          // Only while there is a support page (constants/app.ts); its answer ends with the link.
          ...(SUPPORT_URL ? [{ id: "support", q: c.support[0], a: [c.support[1]], support: translate(locale, "support.author") }] : []),
          // Only while the bot has an address (constants/app.ts).
          ...(TELEGRAM_BOT_URL ? [{ id: "contact", q: c.contact[0], a: [c.contact[1]] }] : []),
        ],
      },
      { kind: "questions", title: c.groups[1], folded: true, items: group(QUESTION_IDS.play, c.play) },
      { kind: "questions", title: c.groups[2], folded: true, items: group(QUESTION_IDS.master, c.master) },
      { kind: "questions", title: c.groups[3], folded: true, items: pageQuestions(downloadPage(locale)) },
      {
        kind: "links",
        items: [
          { label: c.links[0], href: "/how-to-play" },
          { label: c.links[1], href: "/ai-game-master" },
          { label: c.links[2], href: "/download" },
          ...(TELEGRAM_BOT_URL ? [{ label: c.links[3], href: TELEGRAM_BOT_URL }] : []),
        ],
      },
    ],
    cta: c.cta,
  };
}
