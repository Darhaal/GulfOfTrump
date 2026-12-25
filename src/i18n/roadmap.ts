import type { Locale } from "@/engine/types";

/**
 * The roadmap page (/roadmap): one line through the versions out, the one
 * being made and what comes after, each version's main features as its
 * stations. One file for all three languages, so a release updates it in one
 * place: give the current version its date and make it released, make the
 * next one current, and keep what is planned in step with docs/todo.md and
 * ROADMAP.md. The three lists of a version are the same features in the same
 * order.
 */
export type RoadmapStatus = "released" | "current" | "planned";

export interface RoadmapStep {
  /** The version as the player reads it; null for what comes later. */
  version: string | null;
  status: RoadmapStatus;
  /** The release day of a released version (ISO). */
  date?: string;
  /** Its main features, a few words each, in the order the line passes them. */
  features: Record<Locale, string[]>;
}

export interface RoadmapPage {
  title: string;
  lead: string;
  /** No dates for what is not out: a version comes when its features are done. */
  status: Record<RoadmapStatus, string>;
  later: string;
  note: string;
  changelog: string;
}

export const ROADMAP_PAGE: Record<Locale, RoadmapPage> = {
  en: {
    title: "Roadmap",
    lead: "What is in the game already, what the next version brings and what comes after it – the main features of every version, in order.",
    status: { released: "Released", current: "In progress", planned: "Planned" },
    later: "Later",
    note: "Plans follow what players ask for, so what comes later may change and has no dates.",
    changelog: "Every change, in the changelog",
  },
  ru: {
    title: "Дорожная карта",
    lead: "Что уже есть в игре, что принесёт следующая версия и что будет после неё – главное из каждой версии, по порядку.",
    status: { released: "Вышла", current: "В работе", planned: "В планах" },
    later: "Дальше",
    note: "Планы следуют за просьбами игроков, поэтому дальнее может измениться и сроков не имеет.",
    changelog: "Все изменения – в списке изменений",
  },
  uk: {
    title: "Дорожня карта",
    lead: "Що вже є в грі, що принесе наступна версія і що буде після неї – головне з кожної версії, по черзі.",
    status: { released: "Вийшла", current: "У роботі", planned: "У планах" },
    later: "Далі",
    note: "Плани йдуть за проханнями гравців, тож далеке може змінитися й строків не має.",
    changelog: "Усі зміни – у списку змін",
  },
};

/** Oldest first: the line runs through them in this order. */
export const ROADMAP: RoadmapStep[] = [
  {
    version: "1.0.0",
    status: "released",
    date: "2026-10-19",
    features: {
      en: ["Five start dates", "Laws and symbols", "Pillars of power", "Crises", "Special operations"],
      ru: ["Пять стартовых дат", "Законы и символы", "Опоры власти", "Кризисы", "Спецоперации"],
      uk: ["П'ять стартових дат", "Закони й символи", "Опори влади", "Кризи", "Спецоперації"],
    },
  },
  {
    version: "1.0.1",
    status: "released",
    date: "2026-10-19",
    features: {
      en: ["The Windows app", "Eight dates", "Timelapse", "Leaders in your language"],
      ru: ["Приложение для Windows", "Восемь дат", "Таймлапс", "Лидеры на вашем языке"],
      uk: ["Застосунок для Windows", "Вісім дат", "Таймлапс", "Лідери вашою мовою"],
    },
  },
  {
    version: "1.0.2",
    status: "released",
    date: "2026-10-20",
    features: {
      en: ["Politics everywhere", "Elections and coups", "World news"],
      ru: ["Политика везде", "Выборы и перевороты", "Мировые новости"],
      uk: ["Політика всюди", "Вибори й перевороти", "Світові новини"],
    },
  },
  {
    version: "1.0.3",
    status: "released",
    date: "2026-10-20",
    features: {
      en: ["A living world", "Fog of war", "Faces in oil", "Army and research", "Voice"],
      ru: ["Живой мир", "Туман войны", "Лица маслом", "Армия и наука", "Голос"],
      uk: ["Живий світ", "Туман війни", "Обличчя олією", "Армія й наука", "Голос"],
    },
  },
  {
    version: "1.0.4",
    status: "released",
    date: "2026-10-21",
    features: {
      en: ["Fronts that move", "Ministers' views", "The opposition"],
      ru: ["Фронты движутся", "Мнения министров", "Оппозиция"],
      uk: ["Фронти рухаються", "Думки міністрів", "Опозиція"],
    },
  },
  {
    version: "1.0.5",
    status: "released",
    date: "2026-10-22",
    features: {
      en: ["The game in oil", "Microsoft Store", "A turn in stages", "Parliament", "Eight ministries"],
      ru: ["Игра маслом", "Microsoft Store", "Ход по частям", "Парламент", "Восемь министерств"],
      uk: ["Гра олією", "Microsoft Store", "Хід частинами", "Парламент", "Вісім міністерств"],
    },
  },
  {
    version: "1.0.6",
    status: "released",
    date: "2026-10-26",
    features: {
      en: ["A tutorial", "A minister or a general", "Cabinet intrigues", "Crises in stages", "A start a week before"],
      ru: ["Обучение", "Министр или генерал", "Интриги кабинета", "Кризисы по ступеням", "Старт за неделю до"],
      uk: ["Навчання", "Міністр чи генерал", "Інтриги кабінету", "Кризи сходинками", "Старт за тиждень до"],
    },
  },
  {
    version: "1.0.7",
    status: "released",
    date: "2026-11-07",
    features: {
      en: ["Twelve dates", "Twenty orders a turn", "Energy and the atom", "Civil wars", "The space race", "Joint actions", "A finer map"],
      ru: ["Двенадцать дат", "Двадцать приказов", "Энергетика и атом", "Гражданские войны", "Космическая гонка", "Совместные действия", "Подробная карта"],
      uk: ["Дванадцять дат", "Двадцять наказів", "Енергетика й атом", "Громадянські війни", "Космічні перегони", "Спільні дії", "Докладна мапа"],
    },
  },
  {
    version: "1.0.8",
    status: "released",
    date: "2026-11-17",
    features: {
      en: [
        "Strategies for decades",
        "Technology without a tree",
        "Intelligence in the fog",
        "Elections by system",
        "Repressions by name",
        "The USSR comes apart",
        "Turns of hours and days",
        "A nuclear strike",
        "General mobilisation",
        "Space, deeper",
        "Faster loading",
      ],
      ru: [
        "Стратегии на десятилетия",
        "Технологии без дерева",
        "Разведка в тумане войны",
        "Выборы по системе",
        "Репрессии по имени",
        "Распад СССР",
        "Ходы по часам и дням",
        "Ядерный удар",
        "Всеобщая мобилизация",
        "Космос глубже",
        "Быстрая загрузка",
      ],
      uk: [
        "Стратегії на десятиліття",
        "Технології без дерева",
        "Розвідка в тумані війни",
        "Вибори за системою",
        "Репресії на ім'я",
        "Розпад СРСР",
        "Ходи по годинах і днях",
        "Ядерний удар",
        "Загальна мобілізація",
        "Космос глибше",
        "Швидке завантаження",
      ],
    },
  },
  {
    version: "1.0.9",
    status: "released",
    date: "2026-12-21",
    features: {
      en: ["National movements", "Unrecognised states", "Wars on the start dates", "Money and prices", "Leaders who die", "Faster pages"],
      ru: ["Национальные движения", "Непризнанные государства", "Войны на старте", "Деньги и цены", "Смертные лидеры", "Быстрые страницы"],
      uk: ["Національні рухи", "Невизнані держави", "Війни на старті", "Гроші й ціни", "Смертні лідери", "Швидкі сторінки"],
    },
  },
  {
    version: "1.0.10",
    status: "released",
    date: "2026-12-25",
    features: {
      en: ["The game asks before peace", "Long games in the cloud", "A choice of two copies", "Arms deals paid in full", "A first turn of a week", "Faster turns", "A painted start screen", "Ready starts on every date"],
      ru: ["Вопрос перед концом войны", "Долгие партии в облаке", "Выбор из двух копий", "Оружие за полную цену", "Первый ход – неделя", "Быстрые ходы", "Картины на старте", "Готовые старты всех дат"],
      uk: ["Запитання перед миром", "Довгі партії в хмарі", "Вибір із двох копій", "Зброя за повну ціну", "Перший хід – тиждень", "Швидкі ходи", "Картини на старті", "Готові старти всіх дат"],
    },
  },
  {
    version: "1.0.11",
    status: "current",
    features: {
      en: ["The price of oil", "Roles beyond the leader", "Regions and their heads", "Any year from 1900", "Lighter turns", "The first ten minutes", "Actors beyond states", "Chain reactions"],
      ru: ["Цена нефти", "Роли кроме лидера", "Регионы и их главы", "Любой год с 1900", "Лёгкие ходы", "Первые десять минут", "Силы помимо государств", "Цепные реакции"],
      uk: ["Ціна нафти", "Ролі крім лідера", "Регіони та їхні голови", "Будь-який рік від 1900", "Легкі ходи", "Перші десять хвилин", "Сили крім держав", "Ланцюгові реакції"],
    },
  },
  {
    version: null,
    status: "planned",
    features: {
      en: ["Multiplayer", "More dates and countries"],
      ru: ["Мультиплеер", "Новые даты и страны"],
      uk: ["Мультиплеєр", "Нові дати й країни"],
    },
  },
];
