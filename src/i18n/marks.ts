import type { Locale } from "@/engine/types";
import type { TermId } from "@/i18n/glossary";
import type { TopicId } from "@/i18n/history";

/**
 * How the game's terms and the history's topics are found in a text the game master wrote: the chronicle, the news,
 * the ministers' words (lib/marks.ts). A term's title alone will not do: Russian and Ukrainian decline it, the text
 * says "ООН" where the title says "Организация Объединённых Наций", and many titles are everyday words ("Food",
 * "Support", "Will to fight") that would mark half of every sentence. So only the terms and topics a text can name
 * unmistakably are here, each with the forms it goes by.
 *
 * A form is words separated by spaces. A word ending in `~` is a stem: it takes any ending of up to four letters
 * ("инфляци~" finds "инфляция", "инфляции", "инфляцией"). A word of capitals ("NATO", "ООН") and a word starting
 * with `!` are matched exactly as written; any other word also with its first letter in the other case, so a term
 * at the start of a sentence is found too.
 *
 * Inventions are not marked in the text: their names ("Tanks", "Radio", "Chips") are words a war story uses for
 * other things. Their cards come when the engine makes the breakthrough (lib/marks.ts, `newTopics`).
 */

export type Forms = Readonly<Record<Locale, readonly string[]>>;

/** The glossary's terms a story can name, and their forms. */
export const TERM_FORMS: Partial<Record<TermId, Forms>> = {
  gdp: { en: ["GDP"], ru: ["ВВП"], uk: ["ВВП"] },
  inflation: { en: ["inflation"], ru: ["инфляци~"], uk: ["інфляці~"] },
  unemployment: { en: ["unemployment"], ru: ["безработиц~"], uk: ["безробітт~"] },
  deficit: { en: ["budget deficit~"], ru: ["дефицит~ бюджета", "бюджетн~ дефицит~"], uk: ["дефіцит~ бюджету", "бюджетн~ дефіцит~"] },
  debt: { en: ["public debt", "national debt"], ru: ["госдолг~", "государственн~ долг~"], uk: ["держборг~", "державн~ борг~"] },
  mobilisation: { en: ["mobilisation~", "mobilization~"], ru: ["мобилизаци~"], uk: ["мобілізаці~"] },
  blockade: { en: ["blockade~"], ru: ["блокад~"], uk: ["блокад~"] },
  sanctions: { en: ["sanctions"], ru: ["санкци~"], uk: ["санкці~"] },
  securityCouncil: {
    en: ["UN Security Council", "Security Council"],
    ru: ["Совет~ Безопасности ООН", "Совет~ Безопасности", "Совбез~"],
    uk: ["Рад~ Безпеки ООН", "Рад~ Безпеки", "Радбез~"],
  },
  veto: { en: ["veto~"], ru: ["вето"], uk: ["вето"] },
  unitingForPeace: { en: ["Uniting for Peace"], ru: ["Единство в пользу мира"], uk: ["Єдність заради миру"] },
  airCommand: { en: ["command of the air", "air superiority"], ru: ["господств~ в воздухе", "превосходств~ в воздухе"], uk: ["пануванн~ в повітрі", "пануванн~ у повітрі", "переваг~ в повітрі", "переваг~ у повітрі"] },
  weariness: { en: ["war-weariness", "war weariness"], ru: ["усталост~ от войны"], uk: ["втом~ від війни"] },
};

/** The topics the two twins above explain for the game: their cards come from the glossary in a text, from the history when they are new. */
export const GLOSSARY_TWINS: Partial<Record<TopicId, TermId>> = { sanctions: "sanctions", "security-council": "securityCouncil" };

/** The institutions and phenomena a story can name, and their forms. */
export const TOPIC_FORMS: Partial<Record<TopicId, Forms>> = {
  "triple-entente": { en: ["Triple Entente", "!Entente"], ru: ["!Антант~"], uk: ["!Антант~"] },
  "triple-alliance": { en: ["Triple Alliance"], ru: ["Тройственн~ союз~"], uk: ["Троїст~ союз~"] },
  "black-hand": { en: ["Black Hand"], ru: ["!Чёрн~ рук~", "!Черн~ рук~", "«Чёрн~ рук~»", "«Черн~ рук~»"], uk: ["!Чорн~ рук~", "«Чорн~ рук~»"] },
  "league-of-nations": { en: ["League of Nations"], ru: ["Лиг~ Наций"], uk: ["Ліг~ Націй"] },
  nato: { en: ["NATO"], ru: ["НАТО"], uk: ["НАТО"] },
  "warsaw-pact": { en: ["Warsaw Pact"], ru: ["Варшавск~ договор~"], uk: ["Варшавськ~ догов~"] },
  "molotov-ribbentrop": {
    en: ["Molotov–Ribbentrop Pact", "Molotov-Ribbentrop Pact"],
    ru: ["пакт~ Молотова – Риббентропа", "пакт~ Молотова-Риббентропа"],
    uk: ["пакт~ Молотова – Ріббентропа", "пакт~ Молотова-Ріббентропа"],
  },
  "maginot-line": { en: ["Maginot Line"], ru: ["лини~ Мажино"], uk: ["лін~ Мажино"] },
  blitzkrieg: { en: ["blitzkrieg~"], ru: ["блицкриг~"], uk: ["бліцкриг~"] },
  appeasement: { en: ["appeasement"], ru: ["политик~ умиротворения"], uk: ["політик~ умиротворення"] },
  "great-depression": { en: ["Great Depression"], ru: ["!Велик~ депресси~"], uk: ["!Велик~ депресі~"] },
  holodomor: { en: ["Holodomor"], ru: ["Голодомор~"], uk: ["Голодомор~"] },
  "cold-war": { en: ["Cold War"], ru: ["холодн~ войн~"], uk: ["холодн~ війн~"] },
  "proxy-war": { en: ["proxy war~"], ru: ["войн~ чужими руками"], uk: ["війн~ чужими руками"] },
  "space-race": { en: ["space race"], ru: ["космическ~ гонк~"], uk: ["космічн~ перегон~"] },
  decolonisation: { en: ["decolonisation", "decolonization"], ru: ["деколонизаци~"], uk: ["деколонізаці~"] },
  opec: { en: ["OPEC"], ru: ["ОПЕК"], uk: ["ОПЕК"] },
  "oil-embargo": { en: ["oil embargo~"], ru: ["нефтян~ эмбарго"], uk: ["нафтов~ ембарго"] },
  "united-nations": {
    en: ["United Nations", "UN"],
    ru: ["ООН", "Организаци~ Объединённых Наций", "Организаци~ Объединенных Наций"],
    uk: ["ООН", "Організаці~ Об'єднаних Націй", "Організаці~ Об’єднаних Націй"],
  },
  "security-council": { en: ["UN Security Council", "Security Council"], ru: ["Совет~ Безопасности ООН", "Совет~ Безопасности"], uk: ["Рад~ Безпеки ООН", "Рад~ Безпеки"] },
  "european-union": { en: ["European Union", "EU"], ru: ["!Европейск~ союз~", "Евросоюз~", "ЕС"], uk: ["!Європейськ~ Союз~", "Євросоюз~", "ЄС"] },
  "new-deal": { en: ["New Deal"], ru: ["«Нов~ курс~»"], uk: ["«Нов~ курс~»"] },
  deterrence: { en: ["nuclear deterrence"], ru: ["ядерн~ сдерживани~"], uk: ["ядерн~ стримуванн~"] },
  sanctions: { en: ["sanctions"], ru: ["санкци~"], uk: ["санкці~"] },
  mujahideen: { en: ["mujahideen", "mujahedin"], ru: ["моджахед~"], uk: ["моджахед~"] },
  "iranian-revolution": { en: ["Iranian Revolution", "Islamic Revolution"], ru: ["!Иранск~ революци~", "!Исламск~ революци~"], uk: ["!Іранськ~ революці~", "!Ісламськ~ революці~"] },
  perestroika: { en: ["perestroika"], ru: ["перестройк~"], uk: ["!Перебудов~"] },
  taliban: { en: ["Taliban"], ru: ["талиб~"], uk: ["таліб~"] },
  isil: { en: ["ISIL", "ISIS", "Islamic State"], ru: ["ИГИЛ", "!Исламск~ государств~"], uk: ["ІДІЛ", "!Ісламськ~ держав~"] },
  swift: { en: ["SWIFT"], ru: ["SWIFT"], uk: ["SWIFT"] },
  bitcoin: { en: ["bitcoin~"], ru: ["биткоин~", "биткойн~"], uk: ["біткоїн~", "біткойн~"] },
};
