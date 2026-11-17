import { REPO_URL } from "@/constants/app";
import { formatDate } from "@/engine/calendar";
import type { Locale } from "@/engine/types";
import type { InfoPageContent } from "./infoPage";
import { ROADMAP, ROADMAP_PAGE } from "./roadmap";

/**
 * The updates (/updates) and a page for each version worth one
 * (/updates/<version>), in three languages (i18n/infoPage.ts). The list
 * comes from the roadmap (i18n/roadmap.ts): each released version with its
 * day and its main features, newest first, and the version in progress on
 * top. A version gets its own page when it is a minor release or brings five
 * or more notable changes: a summary of its changelog in five to nine points,
 * never the whole of it. Its day is the roadmap's, so releasing it (the
 * roadmap's date and status) dates its page too.
 */
const CHANGELOG_URL = `${REPO_URL}/blob/main/CHANGELOG.md`;

const LIST: Record<Locale, { title: string; description: string; lead: string; versionsTitle: string; version: string; more: string; cta: { title: string; body: string } }> = {
  en: {
    title: "Updates",
    description: "What each version of Gulf of Trump brought, newest first: from the first public beta of 19 October 2026 to today, in a few words each.",
    lead: "Every version in a few words, newest first. The full list of changes is in the changelog on GitHub.",
    versionsTitle: "Versions",
    version: "Version {version}",
    more: "What is new",
    cta: { title: "Get version {version}", body: "Free for Windows 10 and 11: the Microsoft Store or the installer. An installed game updates itself." },
  },
  ru: {
    title: "Обновления",
    description: "Что принесла каждая версия Gulf of Trump, от новых к старым: с первой публичной беты 19 октября 2026 года до сегодня, в нескольких словах.",
    lead: "Каждая версия в нескольких словах, от новых к старым. Полный список изменений – в журнале изменений на GitHub.",
    versionsTitle: "Версии",
    version: "Версия {version}",
    more: "Что нового",
    cta: { title: "Скачать версию {version}", body: "Бесплатно для Windows 10 и 11: Microsoft Store или установщик. Установленная игра обновляется сама." },
  },
  uk: {
    title: "Оновлення",
    description: "Що принесла кожна версія Gulf of Trump, від нових до старих: з першої публічної бети 19 жовтня 2026 року до сьогодні, кількома словами.",
    lead: "Кожна версія кількома словами, від нових до старих. Повний список змін – у журналі змін на GitHub.",
    versionsTitle: "Версії",
    version: "Версія {version}",
    more: "Що нового",
    cta: { title: "Завантажити версію {version}", body: "Безкоштовно для Windows 10 і 11: Microsoft Store або інсталятор. Встановлена гра оновлюється сама." },
  },
};

interface ReleaseText {
  description: string;
  lead: string;
  highlightsTitle: string;
  highlights: [string, string][];
}

/** The versions with a page of their own; each must be on the roadmap, released or in progress. */
export const RELEASE_PAGES: Record<string, Record<Locale, ReleaseText>> = {
  "1.0.8": {
    en: {
      description: "Gulf of Trump 1.0.8: strategies for decades, technology without a tree, intelligence in the fog of war, voting systems, nuclear strikes, mobilisation, hour and day turns.",
      lead: "The world plans further ahead and counts more for itself: the main changes of 1.0.8.",
      highlightsTitle: "What is new",
      highlights: [
        ["Strategies for decades", "Each country that matters holds up to three strategies that outlast its governments – a goal to reach, a line to keep, a way to live: France wants Alsace back under every cabinet."],
        ["Technology without a tree", "A breakthrough is no longer a date on a list: it comes where knowledge, the neighbouring fields, money and need meet – radar wants signals and physics, a war hastens what armies need – about when history made it, not on its day."],
        ["Intelligence in the fog", "Each foreign figure is a report with its date and sources – the press, agents, intercepts, satellites – marked confirmed, one source or stale; an enemy feeds false figures through its agents until a second source exposes them."],
        ["Elections by how a country votes", "The engine counts the seats by the system: one official list changes nothing, in districts the party ahead takes the seat and safe seats stay safe, lists share the seats above the threshold."],
        ["Repressions by name", "Anyone can be arrested by full name, and the leader of a republic or a rising by surname; such leaders have guards of their own."],
        ["A nuclear strike by name", "An order that names whom to strike is carried out by the engine before the turn is written, and the story is given the toll as a fact."],
        ["General mobilisation", "A country at war calls up its trained reserves at the era's pace – a month in 1914, three and a half in 2022 – and neighbours answer each other's call-ups."],
        ["A union comes apart, or holds", "In 1991 each Soviet and Yugoslav republic has a movement fed by the centre's weakness: a new treaty, a confederation or reform can keep a smaller union, force drives it apart, and each republic that leaves takes its land and its share of the army."],
        ["Turns of hours and days", "A turn can be an hour, six hours, a day or three days as well as a week to a year: the August putsch of 1991 plays out over its three days, and a week of short turns comes out like one week turn."],
        ["A faster map", "The 6,300 provinces draw in a fraction of the time, and a game opened from its date draws at once."],
      ],
    },
    ru: {
      description: "Gulf of Trump 1.0.8: стратегии на десятилетия, технологии без дерева, разведка в тумане войны, выборы по системе страны, ядерный удар, мобилизация, ходы по часам и дням.",
      lead: "Мир планирует дальше и больше считает сам: главное в версии 1.0.8.",
      highlightsTitle: "Что нового",
      highlights: [
        ["Стратегии на десятилетия", "У каждой заметной страны до трёх стратегий, которые переживают её правительства, – цель, черта, которую держат, и образ жизни: Франция хочет вернуть Эльзас при любом кабинете."],
        ["Технологии без дерева", "Открытие больше не дата в списке: оно приходит там, где сходятся знания, соседние области, деньги и нужда, – радару нужны связь и физика, война торопит то, что нужно армии, – примерно тогда, когда его сделала история, а не в тот же день."],
        ["Разведка в тумане войны", "Каждая чужая цифра – донесение со своей датой и источниками: пресса, агенты, перехваты, спутники, – с пометкой «подтверждено», «один источник» или «устарело»; враг подсовывает ложные цифры через агентов, пока их не разоблачит второй источник."],
        ["Выборы по избирательной системе", "Места считает движок по системе страны: единый список ничего не меняет, в округах место берёт лидер округа и надёжные округа остаются надёжными, списки делят места выше барьера."],
        ["Репрессии по имени", "Арестовать можно любого по полному имени, а лидера республики или восстания – по фамилии; у таких лидеров своя охрана."],
        ["Ядерный удар по названию", "Приказ, который называет, по кому бить, движок исполняет до того, как написан ход, а история получает число жертв как факт."],
        ["Всеобщая мобилизация", "Воюющая страна призывает обученных резервистов в темпе своей эпохи – месяц в 1914-м, три с половиной в 2022-м, – и соседи отвечают на призыв друг друга."],
        ["Союз распадается – или держится", "В 1991 году у каждой советской и югославской республики своё движение, и его питает слабость центра: новый договор, конфедерация или реформа могут сохранить меньший союз, сила его разваливает, а каждая уходящая республика забирает свою землю и свою часть армии."],
        ["Ходы по часам и дням", "Ход может длиться час, шесть часов, сутки или три дня, а не только от недели до года: августовский путч 1991 года идёт свои три дня, а неделя коротких ходов складывается так же, как один недельный ход."],
        ["Быстрая карта", "6300 провинций рисуются за малую долю прежнего времени, а партия, открытая со своей даты, рисуется сразу."],
      ],
    },
    uk: {
      description: "Gulf of Trump 1.0.8: стратегії на десятиліття, технології без дерева, розвідка в тумані війни, вибори за системою, ядерний удар, мобілізація, ходи по годинах і днях.",
      lead: "Світ планує далі й більше рахує сам: головне у версії 1.0.8.",
      highlightsTitle: "Що нового",
      highlights: [
        ["Стратегії на десятиліття", "У кожної помітної країни до трьох стратегій, які переживають її уряди, – мета, межа, яку тримають, і спосіб життя: Франція хоче повернути Ельзас за будь-якого кабінету."],
        ["Технології без дерева", "Відкриття більше не дата у списку: воно приходить там, де сходяться знання, сусідні галузі, гроші й потреба, – радару потрібні зв'язок і фізика, війна квапить те, що потрібно армії, – приблизно тоді, коли його зробила історія, а не того ж дня."],
        ["Розвідка в тумані війни", "Кожна чужа цифра – донесення зі своєю датою й джерелами: преса, агенти, перехоплення, супутники, – з позначкою «підтверджено», «одне джерело» чи «застаріло»; ворог підсовує хибні цифри через агентів, доки їх не викриє друге джерело."],
        ["Вибори за виборчою системою", "Місця рахує рушій за системою країни: єдиний список нічого не змінює, в округах місце бере лідер округу й надійні округи лишаються надійними, списки ділять місця понад бар'єр."],
        ["Репресії на ім'я", "Заарештувати можна будь-кого за повним ім'ям, а лідера республіки чи повстання – за прізвищем; у таких лідерів власна охорона."],
        ["Ядерний удар за назвою", "Наказ, який називає, по кому бити, рушій виконує до того, як написано хід, а історія отримує кількість жертв як факт."],
        ["Загальна мобілізація", "Країна у війні призиває навчених резервістів у темпі своєї доби – місяць у 1914-му, три з половиною у 2022-му, – і сусіди відповідають на призов одне одного."],
        ["Союз розпадається – або тримається", "У 1991 році кожна радянська та югославська республіка має свій рух, і його живить слабкість центру: новий договір, конфедерація чи реформа можуть зберегти менший союз, сила його розвалює, а кожна республіка, що виходить, забирає свою землю і свою частину армії."],
        ["Ходи по годинах і днях", "Хід може тривати годину, шість годин, добу або три дні, а не лише від тижня до року: серпневий путч 1991 року триває свої три дні, а тиждень коротких ходів складається так само, як один тижневий хід."],
        ["Швидка мапа", "6300 провінцій малюються за малу частку колишнього часу, а партія, відкрита зі своєї дати, малюється одразу."],
      ],
    },
  },
};

const stepOf = (version: string) => ROADMAP.find((s) => s.version === version);

export function updatesPage(locale: Locale): InfoPageContent {
  const c = LIST[locale];
  const steps = ROADMAP.filter((s) => s.version && s.status !== "planned").reverse();
  return {
    path: "/updates",
    title: c.title,
    description: c.description,
    lead: c.lead,
    blocks: [
      {
        kind: "releases",
        title: c.versionsTitle,
        more: c.more,
        items: steps.map((s) => ({
          version: s.version!,
          title: c.version.replace("{version}", s.version!),
          date: s.date ? formatDate(s.date, locale) : ROADMAP_PAGE[locale].status.current,
          features: s.features[locale],
          href: RELEASE_PAGES[s.version!] ? `/updates/${s.version}` : undefined,
        })),
      },
      {
        kind: "links",
        items: [
          { label: ROADMAP_PAGE[locale].title, href: "/roadmap" },
          { label: ROADMAP_PAGE[locale].changelog, href: CHANGELOG_URL },
        ],
      },
    ],
  };
}

/** A version's own page: its summary, dated by the roadmap. */
export function releasePage(version: string) {
  return (locale: Locale): InfoPageContent => {
    const c = RELEASE_PAGES[version][locale];
    const date = stepOf(version)?.date;
    return {
      path: `/updates/${version}`,
      title: LIST[locale].version.replace("{version}", version),
      description: c.description,
      published: date,
      lead: `${date ? formatDate(date, locale) : ROADMAP_PAGE[locale].status.current} · ${c.lead}`,
      blocks: [
        { kind: "features", title: c.highlightsTitle, items: c.highlights.map(([title, body]) => ({ title, body })) },
        {
          kind: "links",
          items: [
            { label: LIST[locale].title, href: "/updates" },
            { label: ROADMAP_PAGE[locale].title, href: "/roadmap" },
            { label: ROADMAP_PAGE[locale].changelog, href: CHANGELOG_URL },
          ],
        },
      ],
      cta: { title: LIST[locale].cta.title.replace("{version}", version), body: LIST[locale].cta.body },
    };
  };
}
