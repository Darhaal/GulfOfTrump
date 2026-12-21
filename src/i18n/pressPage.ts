import { DOWNLOAD_URL, ITCH_URL, REPO_URL, SOCIAL_URLS, STORE_URL } from "@/constants/app";
import type { Locale } from "@/engine/types";
import { screenSrc } from "@/lib/screens";
import { AUTHOR_EMAIL } from "./author";
import type { InfoPageContent } from "./infoPage";

/**
 * The press kit (/press), in three languages (i18n/infoPage.ts): the game in
 * a paragraph and at length (the sentence itself opens the page, lib/facts.ts),
 * the facts, the screenshots and the emblem to download, the game's pages and
 * accounts, and whom to write. What it says must agree with About and the
 * facts; it grants no rights the licence does not.
 */
const TEXT: Record<Locale, {
  title: string;
  description: string;
  lead: string;
  textsTitle: string;
  copy: string;
  copied: string;
  paragraph: [string, string];
  long: [string, string];
  galleryTitle: string;
  galleryNote: string;
  alt: Record<string, string>;
  linksTitle: string;
  contactTitle: string;
  contact: string[];
  source: string;
}> = {
  en: {
    title: "Press kit",
    description: "Gulf of Trump press kit: the game in one sentence and in a paragraph, the facts, screenshots and the emblem, its pages and accounts, and the developer's contact.",
    lead: "Everything for an article or a video in one place. The texts and facts follow the game; write if something is missing.",
    textsTitle: "Descriptions",
    copy: "Copy",
    copied: "Copied",
    paragraph: [
      "In a paragraph",
      "Gulf of Trump is a free alternate-history strategy game for Windows. Pick one of twelve turning points, from the shot in Sarajevo in 1914 to the invasion of Ukraine in 2022, and lead any country on the map. You write your government's orders in plain words; ChatGPT, on the player's own plan, plays the rest of the world as the game master, and the game's engine checks every change against the rules – borders, armies, money and people.",
    ],
    long: [
      "At length",
      "The map has about 6,300 provinces, with fronts that move between the towns each side holds. Eight ministries are led by the real ministers of the day, painted in oil; parliaments vote seat by seat; every economy keeps its books in money of the day. There are no goals and no victory screen: what to build, whom to fight and how to rule is the player's to decide. The game speaks Russian, Ukrainian and English, its code is open under the GNU AGPL-3.0, and it is made by Artem Okhten. A demo with an offline game master runs in the browser at thegulfoftrump.com.",
    ],
    galleryTitle: "Screenshots and the emblem",
    galleryNote: "Each opens at full size.",
    alt: { picture: "A turn shared as a picture", turn: "The turn's report", diplomacy: "The diplomatic map", orders: "Orders for a turn", cabinet: "The cabinet in oil", parliament: "A parliament seat by seat", emblem: "The game's emblem", card: "The game's card for links" },
    linksTitle: "Where the game is",
    contactTitle: "Contact",
    contact: [`Artem Okhten, the developer: ${AUTHOR_EMAIL}`, "Bugs and ideas: the issues on GitHub."],
    source: "Source code",
  },
  ru: {
    title: "Пресс-кит",
    description: "Пресс-кит Gulf of Trump: игра в одном предложении и в абзаце, факты, скриншоты и эмблема, страницы и аккаунты игры, контакт разработчика.",
    lead: "Всё для статьи или ролика в одном месте. Тексты и факты идут в ногу с игрой; если чего-то не хватает – напишите.",
    textsTitle: "Описания",
    copy: "Копировать",
    copied: "Скопировано",
    paragraph: [
      "В абзаце",
      "Gulf of Trump – бесплатная стратегия альтернативной истории для Windows. Выберите один из двенадцати переломных моментов, от выстрела в Сараеве в 1914 году до вторжения в Украину в 2022-м, и ведите любую страну на карте. Вы пишете приказы правительства обычными словами; ChatGPT на собственном плане игрока играет за остальной мир как ведущий, а движок игры сверяет каждое изменение с правилами – границы, армии, деньги и людей.",
    ],
    long: [
      "Подробно",
      "На карте около 6300 провинций, а фронты движутся между городами, которые держит каждая сторона. Восемь министерств возглавляют настоящие министры того времени, написанные маслом; парламенты голосуют по местам; каждая экономика ведёт счета в деньгах своего времени. Целей и экрана победы нет: что строить, с кем воевать и как править, решает игрок. Игра говорит по-русски, по-украински и по-английски, её код открыт под GNU AGPL-3.0, делает её Артем Охтень. Демо с офлайн-ведущим работает в браузере на thegulfoftrump.com.",
    ],
    galleryTitle: "Скриншоты и эмблема",
    galleryNote: "Каждый открывается в полном размере.",
    alt: { picture: "Ход, которым поделились картинкой", turn: "Отчёт о ходе", diplomacy: "Дипломатическая карта", orders: "Приказы на ход", cabinet: "Кабинет маслом", parliament: "Парламент по местам", emblem: "Эмблема игры", card: "Карточка игры для ссылок" },
    linksTitle: "Где игра",
    contactTitle: "Контакт",
    contact: [`Артем Охтень, разработчик: ${AUTHOR_EMAIL}`, "Ошибки и идеи: issues на GitHub."],
    source: "Исходный код",
  },
  uk: {
    title: "Прес-кіт",
    description: "Прес-кіт Gulf of Trump: гра одним реченням і в абзаці, факти, скриншоти й емблема, сторінки й акаунти гри, контакт розробника.",
    lead: "Усе для статті чи ролика в одному місці. Тексти й факти йдуть у ногу з грою; якщо чогось бракує – напишіть.",
    textsTitle: "Описи",
    copy: "Копіювати",
    copied: "Скопійовано",
    paragraph: [
      "В абзаці",
      "Gulf of Trump – безкоштовна стратегія альтернативної історії для Windows. Оберіть один із дванадцяти переломних моментів, від пострілу в Сараєві 1914 року до вторгнення в Україну 2022-го, і ведіть будь-яку країну на мапі. Ви пишете накази уряду звичайними словами; ChatGPT на власному плані гравця грає за решту світу як ведучий, а рушій гри звіряє кожну зміну з правилами – кордони, армії, гроші й людей.",
    ],
    long: [
      "Докладно",
      "На мапі близько 6300 провінцій, а фронти рухаються між містами, які тримає кожна сторона. Вісім міністерств очолюють справжні міністри того часу, написані олією; парламенти голосують за місцями; кожна економіка веде рахунки в грошах свого часу. Цілей і екрана перемоги немає: що будувати, з ким воювати і як правити, вирішує гравець. Гра говорить українською, російською та англійською, її код відкритий під GNU AGPL-3.0, робить її Артем Охтень. Демо з офлайн-ведучим працює в браузері на thegulfoftrump.com.",
    ],
    galleryTitle: "Скриншоти й емблема",
    galleryNote: "Кожен відкривається в повному розмірі.",
    alt: { picture: "Хід, яким поділилися картинкою", turn: "Звіт про хід", diplomacy: "Дипломатична мапа", orders: "Накази на хід", cabinet: "Кабінет олією", parliament: "Парламент за місцями", emblem: "Емблема гри", card: "Картка гри для посилань" },
    linksTitle: "Де гра",
    contactTitle: "Контакт",
    contact: [`Артем Охтень, розробник: ${AUTHOR_EMAIL}`, "Помилки й ідеї: issues на GitHub."],
    source: "Вихідний код",
  },
};

/** The pictures, each with its size so it keeps its shape before it loads; the game's in the page's language. */
const GALLERY: { key: string; src: (locale: Locale) => string; width: number; height: number }[] = [
  ...(
    [
      ["picture", 1600, 900],
      ["turn", 1600, 1000],
      ["diplomacy", 1600, 1000],
      ["orders", 1600, 1000],
      ["cabinet", 760, 950],
      ["parliament", 760, 950],
    ] as const
  ).map(([key, width, height]) => ({ key, src: (locale: Locale) => screenSrc(key, locale), width, height })),
  { key: "emblem", src: () => "/brand/emblem.webp", width: 512, height: 512 },
  { key: "card", src: () => "/og/home.jpg", width: 1200, height: 630 },
];

/** An account's name by its address: the network, and "(RU)" for the Russian-language one. */
const socialLabel = (href: string) => {
  const network = href.includes("youtube") ? "YouTube" : href.includes("tiktok") ? "TikTok" : href.includes("instagram") ? "Instagram" : href;
  return /\.ru\/?$/.test(href) ? `${network} (RU)` : network;
};

export function pressPage(locale: Locale): InfoPageContent {
  const c = TEXT[locale];
  return {
    path: "/press",
    title: c.title,
    description: c.description,
    definition: true,
    lead: c.lead,
    blocks: [
      {
        kind: "texts",
        title: c.textsTitle,
        copy: c.copy,
        copied: c.copied,
        items: [c.paragraph, c.long].map(([label, text]) => ({ label, text })),
      },
      { kind: "facts" },
      { kind: "gallery", title: c.galleryTitle, note: c.galleryNote, items: GALLERY.map((g) => ({ src: g.src(locale), alt: c.alt[g.key], width: g.width, height: g.height })) },
      {
        kind: "links",
        title: c.linksTitle,
        items: [
          { label: "Microsoft Store", href: STORE_URL },
          { label: "GitHub", href: DOWNLOAD_URL },
          { label: "itch.io", href: ITCH_URL },
          ...SOCIAL_URLS.map((href) => ({ label: socialLabel(href), href })),
          { label: c.source, href: REPO_URL },
        ],
      },
      { kind: "list", title: c.contactTitle, items: c.contact },
    ],
  };
}
