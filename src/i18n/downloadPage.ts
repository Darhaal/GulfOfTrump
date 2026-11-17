import { DOWNLOAD_URL, ITCH_URL, REPO_URL, STORE_URL } from "@/constants/app";
import type { Locale } from "@/engine/types";
import type { InfoIcon, InfoPageContent } from "./infoPage";
import { translate } from "./translate";

/**
 * The page "Download" (/download), in three languages (i18n/infoPage.ts):
 * where to get the game, what to do after installing, what it needs, other
 * ways and the questions people ask before installing. It must agree with
 * README's "Getting started": the installer is not signed yet, the Store
 * copy is; winget is left out until its manifest is merged (docs/todo.md).
 */
type Option = [title: string, body: string, cta: string];

const TEXT: Record<Locale, {
  title: string;
  description: string;
  lead: string;
  waysTitle: string;
  ways: [store: Option, installer: Option, itch: Option];
  stepsTitle: string;
  steps: [string, string][];
  needTitle: string;
  need: string[];
  otherTitle: string;
  other: [source: Option, demo: Option];
  questionsTitle: string;
  questions: [string, string][];
}> = {
  en: {
    title: "Download Gulf of Trump",
    description: "Gulf of Trump is free for Windows 10 and 11: the Microsoft Store, the installer from GitHub or itch.io. What you need and how to sign in with ChatGPT.",
    lead: "Free for Windows 10 and 11. Pick a way to install, sign in with your ChatGPT account and choose a date.",
    waysTitle: "Ways to get it",
    ways: [
      ["Microsoft Store", "Signed by Microsoft and updated by the Store. The simplest way.", "Get it from Microsoft Store"],
      ["Installer from GitHub", "The latest release as an .exe; the app updates itself. It is not signed yet, so SmartScreen may warn: More info → Run anyway.", "Download the installer"],
      ["itch.io", "The same Windows installer, on the game's itch.io page.", "Open on itch.io"],
    ],
    stepsTitle: "After installing",
    steps: [
      ["Open Settings", "Start the game and go to Settings."],
      ["Sign in with ChatGPT", "A browser tab asks you to let the app use your plan."],
      ["Pick a date", "Twelve dates from 1914 to 2022, any country."],
      ["Start with the tutorial", "For a first game: 2022, a few minutes."],
    ],
    needTitle: "What you need",
    need: [
      "Windows 10 or 11.",
      "A ChatGPT account: turns count against your plan, and how many you get depends on your plan and OpenAI's current limits.",
      "An internet connection, for the game master.",
      "Nothing else: no API key, no tokens, no subscription to the game.",
    ],
    otherTitle: "Other ways",
    other: [
      ["From source", "Node 22.12+, then git clone, npm install and npm run dev; open 127.0.0.1:3000 → Settings → Sign in with ChatGPT.", "Source code"],
      ["The demo in the browser", "The whole game on this site, but an offline game master plays the world and nothing is saved.", "Open the demo"],
    ],
    questionsTitle: "Before you install",
    questions: [
      ["Is there a Mac, Linux or phone version?", "Not yet: the app is for Windows 10 and 11. The demo on this site opens in any browser."],
      ["Why does Windows warn about the installer?", "The installer is not signed yet, so SmartScreen does not know it: More info → Run anyway. Or take the Microsoft Store version, which Microsoft signs."],
      ["How does the game update?", "The installed app updates itself; the Store version is updated by the Store."],
      ["Where are my games saved?", "On your computer. Sign in with Google in the game and they are kept in the cloud too."],
      ["Can I play with friends?", "Each of you runs your own copy and signs in with your own ChatGPT account. Multiplayer is planned."],
    ],
  },
  ru: {
    title: "Скачать Gulf of Trump",
    description: "Gulf of Trump бесплатна для Windows 10 и 11: Microsoft Store, установщик с GitHub или itch.io. Что нужно для игры и как войти через ChatGPT.",
    lead: "Бесплатно для Windows 10 и 11. Выберите способ установки, войдите аккаунтом ChatGPT и выберите дату.",
    waysTitle: "Где взять игру",
    ways: [
      ["Microsoft Store", "Подписана Microsoft и обновляется через Store. Самый простой способ.", "Открыть в Microsoft Store"],
      ["Установщик с GitHub", "Последний выпуск, файл .exe; приложение обновляется само. Подписи пока нет, поэтому SmartScreen может предупредить: «Подробнее» → «Выполнить в любом случае».", "Скачать установщик"],
      ["itch.io", "Тот же установщик для Windows на странице игры на itch.io.", "Открыть на itch.io"],
    ],
    stepsTitle: "После установки",
    steps: [
      ["Откройте настройки", "Запустите игру и перейдите в «Настройки»."],
      ["Войдите через ChatGPT", "Вкладка браузера попросит разрешить приложению пользоваться вашим планом."],
      ["Выберите дату", "Двенадцать дат с 1914 по 2022 год, любая страна."],
      ["Начните с обучения", "Если это первая партия: 2022 год, несколько минут."],
    ],
    needTitle: "Что нужно",
    need: [
      "Windows 10 или 11.",
      "Аккаунт ChatGPT: ходы расходуют лимиты плана, а сколько их – зависит от плана и текущих лимитов OpenAI.",
      "Интернет – для ведущего.",
      "Больше ничего: ни API-ключа, ни токенов, ни подписки на игру.",
    ],
    otherTitle: "Ещё способы",
    other: [
      ["Из исходного кода", "Node 22.12+, затем git clone, npm install и npm run dev; откройте 127.0.0.1:3000 → «Настройки» → Sign in with ChatGPT.", "Исходный код"],
      ["Демо в браузере", "Вся игра на этом сайте, но мир ведёт офлайн-ведущий, и ничего не сохраняется.", "Открыть демо"],
    ],
    questionsTitle: "Перед установкой",
    questions: [
      ["Есть ли версия для Mac, Linux или телефона?", "Пока нет: приложение для Windows 10 и 11. Демо на этом сайте открывается в любом браузере."],
      ["Почему Windows предупреждает об установщике?", "Установщик пока не подписан, и SmartScreen его не знает: «Подробнее» → «Выполнить в любом случае». Или возьмите версию из Microsoft Store – её подписывает Microsoft."],
      ["Как игра обновляется?", "Установленное приложение обновляется само; версию из Store обновляет Store."],
      ["Где хранятся партии?", "На вашем компьютере. Если войти в игре через Google, они хранятся ещё и в облаке."],
      ["Можно играть с друзьями?", "Каждый запускает свою копию и входит своим аккаунтом ChatGPT. Мультиплеер – в планах."],
    ],
  },
  uk: {
    title: "Завантажити Gulf of Trump",
    description: "Gulf of Trump безкоштовна для Windows 10 і 11: Microsoft Store, інсталятор з GitHub або itch.io. Що потрібно для гри і як увійти через ChatGPT.",
    lead: "Безкоштовно для Windows 10 і 11. Оберіть спосіб встановлення, увійдіть акаунтом ChatGPT і оберіть дату.",
    waysTitle: "Де взяти гру",
    ways: [
      ["Microsoft Store", "Підписана Microsoft і оновлюється через Store. Найпростіший спосіб.", "Відкрити в Microsoft Store"],
      ["Інсталятор з GitHub", "Останній випуск, файл .exe; застосунок оновлюється сам. Підпису поки немає, тож SmartScreen може попередити: відкрийте подробиці й запустіть усе одно.", "Завантажити інсталятор"],
      ["itch.io", "Той самий інсталятор для Windows на сторінці гри на itch.io.", "Відкрити на itch.io"],
    ],
    stepsTitle: "Після встановлення",
    steps: [
      ["Відкрийте налаштування", "Запустіть гру й перейдіть до «Налаштувань»."],
      ["Увійдіть через ChatGPT", "Вкладка браузера попросить дозволити застосунку користуватися вашим планом."],
      ["Оберіть дату", "Дванадцять дат з 1914 по 2022 рік, будь-яка країна."],
      ["Почніть з навчання", "Якщо це перша партія: 2022 рік, кілька хвилин."],
    ],
    needTitle: "Що потрібно",
    need: [
      "Windows 10 або 11.",
      "Акаунт ChatGPT: ходи витрачають ліміти плану, а скільки їх – залежить від плану й поточних лімітів OpenAI.",
      "Інтернет – для ведучого.",
      "Більше нічого: ні API-ключа, ні токенів, ні підписки на гру.",
    ],
    otherTitle: "Інші способи",
    other: [
      ["З вихідного коду", "Node 22.12+, потім git clone, npm install і npm run dev; відкрийте 127.0.0.1:3000 → «Налаштування» → Sign in with ChatGPT.", "Вихідний код"],
      ["Демо в браузері", "Уся гра на цьому сайті, але світ веде офлайн-ведучий, і нічого не зберігається.", "Відкрити демо"],
    ],
    questionsTitle: "Перед встановленням",
    questions: [
      ["Чи є версія для Mac, Linux або телефона?", "Поки ні: застосунок для Windows 10 і 11. Демо на цьому сайті відкривається в будь-якому браузері."],
      ["Чому Windows попереджає про інсталятор?", "Інсталятор поки не підписаний, і SmartScreen його не знає: відкрийте подробиці й запустіть усе одно. Або візьміть версію з Microsoft Store – її підписує Microsoft."],
      ["Як гра оновлюється?", "Встановлений застосунок оновлюється сам; версію зі Store оновлює Store."],
      ["Де зберігаються партії?", "На вашому комп'ютері. Якщо увійти в грі через Google, вони зберігаються ще й у хмарі."],
      ["Чи можна грати з друзями?", "Кожен запускає свою копію й входить своїм акаунтом ChatGPT. Мультиплеєр – у планах."],
    ],
  },
};

const WAYS: [href: string, icon: InfoIcon][] = [
  [STORE_URL, "store"],
  [DOWNLOAD_URL, "download"],
  [ITCH_URL, "itch"],
];
const OTHER: [href: string, icon: InfoIcon][] = [
  [REPO_URL, "code"],
  ["/", "globe"],
];

/** Each question's name in GA4's faq_open. */
const QUESTION_IDS = ["platforms", "smartscreen", "updates", "saves", "friends"];

const options = (list: Option[], links: [string, InfoIcon][]) =>
  list.map(([title, body, cta], i) => ({ title, body, cta, href: links[i][0], icon: links[i][1] }));

export function downloadPage(locale: Locale): InfoPageContent {
  const c = TEXT[locale];
  return {
    path: "/download",
    title: c.title,
    description: c.description,
    definition: true,
    lead: c.lead,
    blocks: [
      { kind: "handoff" },
      { kind: "options", title: c.waysTitle, items: options(c.ways, WAYS) },
      { kind: "steps", title: c.stepsTitle, items: c.steps.map(([title, body]) => ({ title, body })) },
      { kind: "list", title: c.needTitle, items: c.need },
      { kind: "options", title: c.otherTitle, items: options(c.other, OTHER) },
      { kind: "questions", title: c.questionsTitle, items: c.questions.map(([q, a], i) => ({ id: QUESTION_IDS[i], q, a: [a] })) },
      { kind: "support", text: translate(locale, "support.note"), link: translate(locale, "support.author") },
    ],
  };
}
