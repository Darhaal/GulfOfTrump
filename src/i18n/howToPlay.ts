import { MAX_ORDERS } from "@/constants/app";
import type { Locale } from "@/engine/types";
import type { InfoPageContent } from "./infoPage";
import { translate } from "./translate";

/**
 * The page "How to play" (/how-to-play), in three languages
 * (i18n/infoPage.ts): a first game in six steps with the screenshots of
 * public/screens, orders that work, tips, and the way on. It must agree with
 * About's rules (i18n/about.ts); "{orders}" is the cap on orders a turn.
 */
const TEXT: Record<Locale, {
  title: string;
  description: string;
  lead: string;
  stepsTitle: string;
  steps: [string, string][];
  ordersTitle: string;
  orders: string[];
  tipsTitle: string;
  tips: string[];
  links: [string, string, string, string];
  cta: { title: string; body: string };
}> = {
  en: {
    title: "How to play",
    description: "A first game of Gulf of Trump step by step: pick a date and a country, give orders in plain words, use your ministers and end the turn. Orders that work and tips.",
    lead: "A first game step by step: what to pick, what to write and what happens when the turn ends. The tutorial on 2022 walks you through the same in a few minutes.",
    stepsTitle: "Your first game",
    steps: [
      ["Pick a date and a country", "Twelve turning points from 1914 to 2022, each on its day or a week before. Any country on the map: a great power, a small state, even a side of a civil war."],
      ["Read the map and your books", "The briefing tells you where things stand. The map shows who holds what, the fronts and the railways; the panels hold your economy, army, politics and research."],
      ["Give orders in plain words", "Write what your government does this turn, up to {orders} orders, or take moves from the panels. Orders are intentions: the game master judges how far each one gets."],
      ["Use your government", "Ministers advise when asked, draft orders and a budget, and report after each turn. Parliament votes on your bills, and the street answers your laws."],
      ["Talk to the world", "Write to any government, meet leaders at a summit, speak at the UN. What you agree on counts when the turn ends."],
      ["End the turn", "Pick its length, a week to a year. The report gives the story, a verdict on every order and the news; the map, the fronts and the books change."],
    ],
    ordersTitle: "Orders that work",
    orders: [
      "Mobilise the reserves and move two divisions to the eastern border; dig in along the river.",
      "Offer France a defensive alliance with joint staff talks, and ask for a loan in return.",
      "Raise the top income tax by five points and spend it on railways in the south.",
      "Ask the UN Security Council to condemn the invasion and propose an oil embargo.",
      "Release political prisoners and call elections within six months.",
    ],
    tipsTitle: "Tips",
    tips: [
      "Be concrete: who, what, where and how much.",
      "One aim per order: the game master gives each its own verdict.",
      "Not sure how to put it? Ask a minister to draft the order.",
      "Shorter turns while a war is hot, longer ones in peace.",
      "There are no goals and no victory screen: set your own aims.",
    ],
    links: ["Start the tutorial", "How the AI game master works", "Questions", "Get the game"],
    cta: { title: "Ready for the real game?", body: "Free for Windows 10 and 11: the Microsoft Store or the installer. You need a ChatGPT account or an API key." },
  },
  ru: {
    title: "Как играть",
    description: "Первая партия в Gulf of Trump по шагам: выберите дату и страну, отдайте приказы обычными словами, опирайтесь на министров и завершите ход. Примеры приказов и советы.",
    lead: "Первая партия по шагам: что выбрать, что написать и что происходит, когда ход закончен. Обучение на 2022 году проведёт через то же за несколько минут.",
    stepsTitle: "Первая партия",
    steps: [
      ["Выберите дату и страну", "Двенадцать переломных моментов с 1914 по 2022 год, каждый в свой день или за неделю до него. Любая страна на карте: великая держава, маленькое государство, даже сторона гражданской войны."],
      ["Прочтите карту и свои счета", "Брифинг расскажет, как обстоят дела. Карта показывает, кто чем владеет, фронты и железные дороги; на панелях – экономика, армия, политика и исследования."],
      ["Отдавайте приказы обычными словами", "Напишите, что ваше правительство делает за ход, – до {orders} приказов, – или возьмите действия из панелей. Приказы – это намерения: ведущий решает, насколько далеко продвинется каждый."],
      ["Опирайтесь на правительство", "Министры советуют, когда их спросят, готовят приказы и бюджет и отчитываются после каждого хода. Парламент голосует за ваши законопроекты, а улица отвечает на ваши законы."],
      ["Говорите с миром", "Пишите любому правительству, встречайтесь с лидерами на саммитах, выступайте в ООН. О чём договоритесь, то и засчитается в конце хода."],
      ["Завершите ход", "Выберите его длину – от недели до года. В отчёте – история хода, вердикт по каждому приказу и новости; меняются карта, фронты и бюджет."],
    ],
    ordersTitle: "Приказы, которые работают",
    orders: [
      "Мобилизовать резервистов и перебросить две дивизии к восточной границе; окопаться по реке.",
      "Предложить Франции оборонительный союз с совместными штабными переговорами и попросить взамен заём.",
      "Поднять верхнюю ставку подоходного налога на пять пунктов и пустить деньги на железные дороги на юге.",
      "Попросить Совет Безопасности ООН осудить вторжение и предложить нефтяное эмбарго.",
      "Освободить политзаключённых и назначить выборы в течение полугода.",
    ],
    tipsTitle: "Советы",
    tips: [
      "Будьте конкретны: кто, что, где и сколько.",
      "Одна цель на приказ: ведущий выносит вердикт по каждому отдельно.",
      "Не знаете, как сформулировать? Попросите министра составить приказ.",
      "Ходы короче, пока идёт горячая война, длиннее – в мирное время.",
      "Целей и экрана победы нет: ставьте цели сами.",
    ],
    links: ["Начать обучение", "Как работает ИИ-ведущий", "Вопросы", "Где скачать"],
    cta: { title: "Готовы к настоящей игре?", body: "Бесплатно для Windows 10 и 11: Microsoft Store или установщик. Нужен аккаунт ChatGPT или API-ключ." },
  },
  uk: {
    title: "Як грати",
    description: "Перша партія в Gulf of Trump крок за кроком: оберіть дату й країну, віддайте накази звичайними словами, радьтеся з міністрами й завершіть хід. Приклади наказів і поради.",
    lead: "Перша партія крок за кроком: що обрати, що написати і що відбувається, коли хід завершено. Навчання на 2022 році проведе через те саме за кілька хвилин.",
    stepsTitle: "Перша партія",
    steps: [
      ["Оберіть дату й країну", "Дванадцять переломних моментів з 1914 по 2022 рік, кожен у свій день або за тиждень до нього. Будь-яка країна на мапі: велика держава, маленька країна, навіть сторона громадянської війни."],
      ["Прочитайте мапу й свої рахунки", "Брифінг розповість, як ідуть справи. Мапа показує, хто чим володіє, фронти й залізниці; на панелях – економіка, армія, політика й дослідження."],
      ["Віддавайте накази звичайними словами", "Напишіть, що ваш уряд робить за хід, – до {orders} наказів, – або візьміть дії з панелей. Накази – це наміри: ведучий вирішує, наскільки далеко просунеться кожен."],
      ["Спирайтеся на уряд", "Міністри радять, коли їх запитають, готують накази й бюджет і звітують після кожного ходу. Парламент голосує за ваші законопроєкти, а вулиця відповідає на ваші закони."],
      ["Говоріть зі світом", "Пишіть будь-якому уряду, зустрічайтеся з лідерами на самітах, виступайте в ООН. Про що домовитеся, те й зарахується наприкінці ходу."],
      ["Завершіть хід", "Оберіть його тривалість – від тижня до року. У звіті – історія ходу, вердикт щодо кожного наказу й новини; змінюються мапа, фронти й бюджет."],
    ],
    ordersTitle: "Накази, які працюють",
    orders: [
      "Мобілізувати резервістів і перекинути дві дивізії до східного кордону; окопатися вздовж річки.",
      "Запропонувати Франції оборонний союз зі спільними штабними переговорами й попросити натомість позику.",
      "Підняти верхню ставку прибуткового податку на п'ять пунктів і спрямувати гроші на залізниці на півдні.",
      "Попросити Раду Безпеки ООН засудити вторгнення й запропонувати нафтове ембарго.",
      "Звільнити політв'язнів і призначити вибори протягом пів року.",
    ],
    tipsTitle: "Поради",
    tips: [
      "Будьте конкретні: хто, що, де і скільки.",
      "Одна мета на наказ: ведучий виносить вердикт щодо кожного окремо.",
      "Не знаєте, як сформулювати? Попросіть міністра скласти наказ.",
      "Ходи коротші, поки триває гаряча війна, довші – в мирний час.",
      "Цілей і екрана перемоги немає: ставте цілі самі.",
    ],
    links: ["Почати навчання", "Як працює ШІ-ведучий", "Запитання", "Де завантажити"],
    cta: { title: "Готові до справжньої гри?", body: "Безкоштовно для Windows 10 і 11: Microsoft Store або інсталятор. Потрібен акаунт ChatGPT або API-ключ." },
  },
};

/** The screenshot each step shows, in order. */
const STEP_SCREENS = ["diplomacy", "economy", "orders", "cabinet", "foreign", "turn"];

/** The tour of the game, each part its screenshot and the main page's words for it (home.how.<part>). */
const TOUR = ["parliament", "cabinet", "army", "diplomacy", "economy", "science", "timelapse"] as const;

export function howToPlayPage(locale: Locale): InfoPageContent {
  const c = TEXT[locale];
  const fill = (text: string) => text.replaceAll("{orders}", String(MAX_ORDERS));
  return {
    path: "/how-to-play",
    title: c.title,
    description: c.description,
    lead: c.lead,
    blocks: [
      { kind: "steps", title: c.stepsTitle, items: c.steps.map(([title, body], i) => ({ title, body: fill(body), image: STEP_SCREENS[i], alt: title })) },
      {
        kind: "tour",
        title: translate(locale, "site.tour.title"),
        items: TOUR.map((id) => ({ id, title: translate(locale, `home.how.${id}.title`), body: translate(locale, `home.how.${id}.body`), image: id })),
      },
      { kind: "list", title: c.ordersTitle, items: c.orders, quotes: true },
      { kind: "list", title: c.tipsTitle, items: c.tips },
      {
        kind: "links",
        items: [
          { label: c.links[0], href: "/new/2022/tutorial" },
          { label: c.links[1], href: "/ai-game-master" },
          { label: c.links[2], href: "/faq" },
          { label: c.links[3], href: "/download" },
        ],
      },
    ],
    cta: c.cta,
  };
}
