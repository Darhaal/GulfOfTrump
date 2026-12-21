import type { Localized, MapId, Scenario, ScenarioId, StartVariant } from "../types";
import { SCENARIO_TITLES } from "./titles";

/**
 * The dates as the lists show them – the front page's twelve cards, a date page's other dates, the start pills, a save's
 * day – without loading a date: in the browser each date is a script of its own, fetched when it is played or its page
 * opens (engine/scenarios/dates.browser.ts). tests/scenarios.test.ts checks CATALOGUE against the scenarios, so it cannot
 * drift; a date's change that moves it is copied here from the test's message.
 */

/** A start as a list shows it: its day and line, the first six countries it features with their colours, who it is played as (the tutorial). */
export interface StartCard {
  startDate: string;
  tagline: Localized;
  featured: readonly (readonly [tag: string, color: string])[];
  player?: string;
}

/** A date as the lists show it: its map, its own day's card, and its other starts'. */
export interface DateCard extends StartCard {
  map: MapId;
  variants: Partial<Record<StartVariant, StartCard>>;
}

/** How many featured countries a card shows (the front page's flags). */
const FEATURED = 6;

const startCard = (base: Scenario, startDate: string, tagline: Localized, featured: readonly string[], player: string | undefined): StartCard => ({
  startDate,
  tagline,
  featured: featured.slice(0, FEATURED).map((tag) => [tag, base.countries[tag]?.color ?? ""] as const),
  ...(player ? { player } : {}),
});

/** The card a date makes, from its scenario. */
export function cardOf(base: Scenario): DateCard {
  const variants: Partial<Record<StartVariant, StartCard>> = {};
  for (const [v, seed] of Object.entries(base.variants ?? {}) as [StartVariant, NonNullable<Scenario["variants"]>[StartVariant]][]) {
    if (seed) variants[v] = startCard(base, seed.startDate, seed.tagline, seed.featured ?? base.featured, seed.player ?? base.player);
  }
  return { ...startCard(base, base.startDate, base.tagline, base.featured, base.player), map: base.map, variants };
}

export const CATALOGUE: Record<ScenarioId, DateCard> = {
  "1914": {
    startDate: "1914-06-28",
    map: "world_1914",
    tagline: { ru: "Эрцгерцог убит, и до мировой войны остаётся месяц, если её никто не остановит.", uk: "Ерцгерцога вбито, і до світової війни лишається місяць, якщо її ніхто не зупинить.", en: "The Archduke is dead, and a world war is a month away unless someone stops it." },
    featured: [["serbia", "#ad5b52"], ["austria-hungary", "#d9b65c"], ["germany", "#6f7277"], ["russia", "#4f7d4c"], ["france", "#4a72b8"], ["uk", "#d0666b"]],
    variants: {
      eve: { startDate: "1914-06-21", tagline: { ru: "Европа живёт в мире, а через неделю наследник Австро-Венгрии проедет по Сараеву.", uk: "Європа живе в мирі, а за тиждень спадкоємець Австро-Угорщини проїде Сараєвом.", en: "Europe is at peace, and in a week the heir to Austria-Hungary drives through Sarajevo." }, featured: [["serbia", "#ad5b52"], ["austria-hungary", "#d9b65c"], ["germany", "#6f7277"], ["russia", "#4f7d4c"], ["france", "#4a72b8"], ["uk", "#d0666b"]] },
    },
  },
  "1933": {
    startDate: "1933-01-30",
    map: "world_1938",
    tagline: { ru: "Гинденбург назначает Гитлера канцлером, а его консервативные партнёры уверены, что удержат его в узде.", uk: "Гінденбург призначає Гітлера канцлером, а його консервативні партнери певні, що втримають його в шорах.", en: "Hindenburg makes Hitler Chancellor, and his conservative partners are sure they can keep him in check." },
    featured: [["germany", "#6f7277"], ["ussr", "#a3292c"], ["usa", "#6680c2"], ["uk", "#d0666b"], ["france", "#4a72b8"], ["italy", "#5a9d55"]],
    variants: {
      eve: { startDate: "1933-01-23", tagline: { ru: "Кабинет Шлейхера рушится, а на вилле в Далеме Папен и сын президента торгуются с Гитлером.", uk: "Кабінет Шлейхера валиться, а на віллі в Далемі Папен і син президента торгуються з Гітлером.", en: "Schleicher's cabinet is falling, and in a villa in Dahlem Papen and the President's son are bargaining with Hitler." }, featured: [["germany", "#6f7277"], ["ussr", "#a3292c"], ["usa", "#6680c2"], ["uk", "#d0666b"], ["france", "#4a72b8"], ["italy", "#5a9d55"]] },
    },
  },
  "1939": {
    startDate: "1939-09-01",
    map: "world_1938",
    tagline: { ru: "Вермахт перешёл польскую границу, и через два дня Лондон и Париж решат, воевать ли.", uk: "Вермахт перейшов польський кордон, і за два дні Лондон і Париж вирішать, чи воювати.", en: "The Wehrmacht has crossed into Poland, and in two days London and Paris must decide whether to fight." },
    featured: [["germany", "#6f7277"], ["poland", "#d27b93"], ["uk", "#d0666b"], ["france", "#4a72b8"], ["ussr", "#a3292c"], ["italy", "#5a9d55"]],
    variants: {
      eve: { startDate: "1939-08-25", tagline: { ru: "Гитлер в последний час отменил завтрашнее нападение на Польшу, и никто не знает, надолго ли.", uk: "Гітлер в останню годину скасував завтрашній напад на Польщу, і ніхто не знає, чи надовго.", en: "Hitler has called off tomorrow's attack on Poland at the last hour, and nobody knows for how long." }, featured: [["germany", "#6f7277"], ["poland", "#d27b93"], ["uk", "#d0666b"], ["france", "#4a72b8"], ["ussr", "#a3292c"], ["italy", "#5a9d55"]] },
    },
  },
  "1950": {
    startDate: "1950-06-25",
    map: "world_1994",
    tagline: { ru: "Северокорейские танки пересекают 38-ю параллель, и у Вашингтона считаные часы на решение.", uk: "Північнокорейські танки перетинають 38-му паралель, і Вашингтон має лічені години на рішення.", en: "North Korean tanks cross the 38th parallel, and Washington has hours to decide." },
    featured: [["north-korea", "#a05a6a"], ["south-korea", "#7f9fc9"], ["usa", "#6680c2"], ["ussr", "#a3292c"], ["china", "#cf3d2e"], ["taiwan", "#5a86c6"]],
    variants: {
      eve: { startDate: "1950-06-18", tagline: { ru: "Корея разделена по 38-й параллели, и Пхеньян говорит о мирном объединении, пока его дивизии стягиваются к границе.", uk: "Корея поділена по 38-й паралелі, і Пхеньян говорить про мирне об'єднання, поки його дивізії стягуються до кордону.", en: "Korea is split at the 38th parallel, and Pyongyang talks of peaceful unification while its divisions gather at the line." }, featured: [["north-korea", "#a05a6a"], ["south-korea", "#7f9fc9"], ["usa", "#6680c2"], ["ussr", "#a3292c"], ["china", "#cf3d2e"], ["taiwan", "#5a86c6"]] },
    },
  },
  "1957": {
    startDate: "1957-10-04",
    map: "world_1994",
    tagline: { ru: "Советская ракета выводит на орбиту первый спутник, и его сигнал слышат во всех столицах.", uk: "Радянська ракета виводить на орбіту перший супутник, і його сигнал чують у всіх столицях.", en: "A Soviet rocket puts the first satellite into orbit, and every capital hears its beep." },
    featured: [["ussr", "#a3292c"], ["usa", "#6680c2"], ["uk", "#d0666b"], ["france", "#4a72b8"], ["china", "#cf3d2e"], ["west-germany", "#6f7277"]],
    variants: {
      eve: { startDate: "1957-09-27", tagline: { ru: "Советская ракета уже долетела до Камчатки, на старте в Тюратаме ждёт спутник, а американский «Авангард» ещё в неделях от запуска.", uk: "Радянська ракета вже долетіла до Камчатки, на старті в Тюратамі чекає супутник, а американський «Авангард» ще за тижні від запуску.", en: "A Soviet rocket has already flown to Kamchatka, a satellite waits on the pad at Tyuratam, and America's Vanguard is still weeks from launch." }, featured: [["ussr", "#a3292c"], ["usa", "#6680c2"], ["uk", "#d0666b"], ["france", "#4a72b8"], ["china", "#cf3d2e"], ["west-germany", "#6f7277"]] },
    },
  },
  "1964": {
    startDate: "1964-08-02",
    map: "world_1994",
    tagline: { ru: "Катера Северного Вьетнама атакуют эсминец «Мэддокс», а Джонсон хочет развязанных рук.", uk: "Катери Північного В'єтнаму атакують есмінець «Меддокс», а Джонсон хоче розв'язаних рук.", en: "North Vietnamese boats attack the destroyer Maddox, and Johnson wants a free hand." },
    featured: [["usa", "#6680c2"], ["north-vietnam", "#b8453a"], ["south-vietnam", "#d0a43a"], ["viet-cong", "#8e2f36"], ["ussr", "#a3292c"], ["china", "#cf3d2e"]],
    variants: {
      eve: { startDate: "1964-07-26", tagline: { ru: "Сайгонский генерал зовёт в поход на Север, а американский флот готовит разведывательный рейд в Тонкинский залив.", uk: "Сайгонський генерал кличе в похід на Північ, а американський флот готує розвідувальний рейд у Тонкінську затоку.", en: "Saigon's general calls for a march north, and the American navy is preparing a spy patrol in the Gulf of Tonkin." }, featured: [["usa", "#6680c2"], ["north-vietnam", "#b8453a"], ["south-vietnam", "#d0a43a"], ["viet-cong", "#8e2f36"], ["ussr", "#a3292c"], ["china", "#cf3d2e"]] },
    },
  },
  "1973": {
    startDate: "1973-10-06",
    map: "world_1994",
    tagline: { ru: "Египет и Сирия бьют в самый святой день еврейского года, и нефть арабов вот-вот станет оружием.", uk: "Єгипет і Сирія б'ють у найсвятіший день єврейського року, і нафта арабів от-от стане зброєю.", en: "Egypt and Syria strike on the holiest day of the Jewish year, and Arab oil is about to become a weapon." },
    featured: [["egypt", "#d6c27a"], ["israel", "#7fa8d4"], ["usa", "#6680c2"], ["ussr", "#a3292c"], ["syria", "#8c9a5a"], ["saudi-arabia", "#6f9e5a"]],
    variants: {
      eve: { startDate: "1973-09-29", tagline: { ru: "Египетская армия у канала проводит «учения», сирийцы стягивают танки к Голанам, а израильская разведка уверена, что войны не будет.", uk: "Єгипетська армія біля каналу проводить «навчання», сирійці стягують танки до Голан, а ізраїльська розвідка певна, що війни не буде.", en: "Egypt's army holds 'exercises' on the canal, Syria masses tanks below the Golan, and Israel's intelligence is sure there will be no war." }, featured: [["egypt", "#d6c27a"], ["israel", "#7fa8d4"], ["usa", "#6680c2"], ["ussr", "#a3292c"], ["syria", "#8c9a5a"], ["saudi-arabia", "#6f9e5a"]] },
    },
  },
  "1979": {
    startDate: "1979-12-25",
    map: "world_1994",
    tagline: { ru: "Советские войска переходят Амударью, а в Тегеране третий месяц держат американских заложников.", uk: "Радянські війська переходять Амудар'ю, а в Тегерані третій місяць тримають американських заручників.", en: "Soviet troops cross the Amu Darya, while in Tehran the American hostages enter their third month." },
    featured: [["ussr", "#a3292c"], ["afghanistan", "#a3876a"], ["usa", "#6680c2"], ["iran", "#7fae86"], ["iraq", "#9a8f5f"], ["china", "#cf3d2e"]],
    variants: {
      eve: { startDate: "1979-12-18", tagline: { ru: "У Термеза собирается 40-я армия, Амин просит у Москвы ещё войск, не зная, что решено его свергнуть.", uk: "Біля Термеза збирається 40-а армія, Амін просить у Москви ще військ, не знаючи, що вирішено його скинути.", en: "The 40th Army gathers at Termez, and Amin asks Moscow for more troops, not knowing it has decided to overthrow him." }, featured: [["ussr", "#a3292c"], ["afghanistan", "#a3876a"], ["usa", "#6680c2"], ["iran", "#7fae86"], ["iraq", "#9a8f5f"], ["china", "#cf3d2e"]] },
    },
  },
  "1991": {
    startDate: "1991-08-19",
    map: "world_1994",
    tagline: { ru: "Горбачёв заперт в Форосе, в Москве танки, а Союз ещё жив – пока.", uk: "Горбачов замкнений у Форосі, у Москві танки, а Союз ще живий – поки що.", en: "Gorbachev is locked up in Foros, tanks are in Moscow, and the Union is still alive – for now." },
    featured: [["ussr", "#a3292c"], ["russia", "#4f7d4c"], ["ukraine", "#e0b93c"], ["usa", "#6680c2"], ["yugoslavia", "#8873b3"], ["china", "#cf3d2e"]],
    variants: {
      eve: { startDate: "1991-08-12", tagline: { ru: "Горбачёв отдыхает в Крыму, а через восемь дней республики подпишут новый Союзный договор.", uk: "Горбачов відпочиває в Криму, а за вісім днів республіки підпишуть новий Союзний договір.", en: "Gorbachev is on holiday in the Crimea, and in eight days the republics sign a new Union Treaty." }, featured: [["ussr", "#a3292c"], ["russia", "#4f7d4c"], ["ukraine", "#e0b93c"], ["usa", "#6680c2"], ["yugoslavia", "#8873b3"], ["china", "#cf3d2e"]] },
    },
  },
  "1999": {
    startDate: "1999-03-24",
    map: "world_1994",
    tagline: { ru: "Переговоры в Рамбуйе провалены, и на Югославию падают первые крылатые ракеты НАТО.", uk: "Переговори в Рамбуйє провалено, і на Югославію падають перші крилаті ракети НАТО.", en: "Rambouillet has failed, and NATO's first cruise missiles fall on Yugoslavia." },
    featured: [["yugoslavia", "#8873b3"], ["usa", "#6680c2"], ["russia", "#4f7d4c"], ["kosovo", "#8aa0c4"], ["montenegro", "#9e7b6b"], ["albania", "#a4453f"]],
    variants: {
      eve: { startDate: "1999-03-17", tagline: { ru: "В Париже проваливаются последние переговоры о Косове, а бомбардировщики НАТО ждут приказа.", uk: "У Парижі провалюються останні переговори про Косово, а бомбардувальники НАТО чекають наказу.", en: "In Paris the last talks on Kosovo are failing, and NATO's bombers wait for the word." }, featured: [["yugoslavia", "#8873b3"], ["usa", "#6680c2"], ["russia", "#4f7d4c"], ["kosovo", "#8aa0c4"], ["montenegro", "#9e7b6b"], ["albania", "#a4453f"]] },
    },
  },
  "2014": {
    startDate: "2014-01-16",
    map: "world_2010",
    tagline: { ru: "Восьмая неделя Майдана: Рада приняла «законы о диктатуре», и Киев на грани.", uk: "Восьмий тиждень Майдану: Рада ухвалила «закони про диктатуру», і Київ на межі.", en: "The eighth week of the Maidan: parliament has passed the \"dictatorship laws\", and Kyiv is on the edge." },
    featured: [["ukraine", "#e0b93c"], ["russia", "#4f7d4c"], ["usa", "#6680c2"], ["poland", "#d27b93"], ["germany", "#6f7277"], ["belarus", "#7fa86f"]],
    variants: {
      eve: { startDate: "2014-01-09", tagline: { ru: "Майдан выстоял праздники, а власть думает, что площадь можно пересидеть.", uk: "Майдан вистояв свята, а влада думає, що площу можна пересидіти.", en: "The Maidan has held out through the holidays, and the government thinks it can wait the square out." }, featured: [["ukraine", "#e0b93c"], ["russia", "#4f7d4c"], ["usa", "#6680c2"], ["poland", "#d27b93"], ["germany", "#6f7277"], ["belarus", "#7fa86f"]] },
    },
  },
  "2022": {
    startDate: "2022-02-24",
    map: "world_2010",
    tagline: { ru: "Ракеты бьют по всей Украине, колонны идут на Киев, и мир смотрит.", uk: "Ракети б'ють по всій Україні, колони йдуть на Київ, і світ дивиться.", en: "Missiles strike across Ukraine, columns head for Kyiv, and the world is watching." },
    featured: [["ukraine", "#e0b93c"], ["russia", "#4f7d4c"], ["usa", "#6680c2"], ["belarus", "#7fa86f"], ["poland", "#d27b93"], ["germany", "#6f7277"]],
    variants: {
      eve: { startDate: "2022-02-17", tagline: { ru: "На линии в Донбассе снова рвутся снаряды, а вокруг Украины стоят 150 тысяч российских военных.", uk: "На лінії на Донбасі знову рвуться снаряди, а довкола України стоять 150 тисяч російських військових.", en: "Shells fall on the Donbas line again, and 150,000 Russian troops stand around Ukraine." }, featured: [["ukraine", "#e0b93c"], ["russia", "#4f7d4c"], ["usa", "#6680c2"], ["belarus", "#7fa86f"], ["poland", "#d27b93"], ["germany", "#6f7277"]] },
      tutorial: { startDate: "2022-02-24", tagline: { ru: "Первое утро войны: вы ведёте Украину, а подсказки показывают, как играть.", uk: "Перший ранок війни: ви ведете Україну, а підказки показують, як грати.", en: "The first morning of the war: you lead Ukraine, and a guide shows you how to play." }, featured: [["ukraine", "#e0b93c"]], player: "ukraine" },
    },
  },
};

/** A date's start as the lists show it, with the date's title and map, without loading the date. */
export function dateCard(id: ScenarioId, variant?: StartVariant | null): StartCard & { title: Localized; map: MapId } {
  const date = CATALOGUE[id];
  const start = (variant && date.variants[variant]) || date;
  return { title: SCENARIO_TITLES[id], map: date.map, startDate: start.startDate, tagline: start.tagline, featured: start.featured, ...(start.player ? { player: start.player } : {}) };
}
