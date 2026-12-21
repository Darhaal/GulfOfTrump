import { yearOf } from "./calendar";
import type { ArmsOrder, ArmsStock, ArmsType, GameState, Localized, MapRegion, ScenarioId, WeaponKind } from "./types";
import { clamp, round2 } from "./num";
import { peopleIn } from "./population";

/**
 * Armed forces by type. Aircraft, ships and tanks are each counted by the
 * types that do different jobs:
 *
 * - fighters fight for the air against the enemy's fighters and air defence
 *   (the fronts' mobility, engine/fronts.ts); attack planes and tactical
 *   bombers add most at the front; strategic bombers strike the enemy's
 *   economy and industry (a small, bounded toll); transports carry troops
 *   and supplies by air;
 * - capital ships and carriers, with the escorts, hold the sea and blockade;
 *   submarines raid the enemy's trade; landing ships and transports carry an
 *   army across a sea and keep it supplied (engine/warMeans.ts);
 * - light, medium, heavy and main battle tanks weigh differently in a
 *   breakthrough; infantry fighting vehicles carry the infantry with them.
 *
 * The start counts of the day (engine/arsenal.ts ARMS_SEEDS) are of the
 * combat types: combat aircraft, major warships and submarines, tanks. The
 * support types – transport aircraft, landing ships, infantry fighting
 * vehicles – come on top of them, at the era's ratio. A start splits each
 * count by the era's mix, adjusted for the size of the force (a small navy
 * has no capital ships, a small air force no strategic bombers, a poor army
 * fewer fighting vehicles), and by the great powers' own orders of
 * magnitude where they differed. Industry builds by the era's mix too, and
 * serves the player's orders for a type first.
 *
 * The weights are scaled so that a force of the era's own mix weighs what
 * the kind weighed before it was split: only a force that differs from the
 * mix – a fleet of submarines, an air force of bombers – fights differently.
 */


/** The year each technology level of a kind came into service; a kind exists from its first. */
export const LEVEL_YEARS: Record<WeaponKind, number[]> = {
  // Bolt-action rifles; self-loaders and sub-machine guns; assault rifles; their second generation; optics and night sights; modern kits.
  rifles: [0, 1940, 1947, 1960, 1990, 2010],
  // Horse-drawn guns; motorised; rocket launchers; self-propelled; counter-battery radar and MLRS; guided shells.
  artillery: [0, 1925, 1943, 1960, 1980, 2005],
  // The first tanks (1916); interwar; the Panther and the T-34/85; the first main battle tanks; the M1, Leopard 2 and T-80; active protection.
  tanks: [1916, 1930, 1943, 1955, 1979, 2010],
  // Biplanes; fast monoplanes; jets; supersonic; the fourth generation; the fifth.
  aircraft: [1911, 1930, 1944, 1955, 1975, 2005],
  // Dreadnoughts; fast battleships and carriers; radar fleets; missiles and nuclear submarines; Aegis; today's.
  ships: [0, 1935, 1944, 1960, 1980, 2010],
  // Anti-aircraft guns; with predictors; radar-laid; missiles; the S-300 and Patriot; the S-400 and after.
  airDefence: [1915, 1935, 1944, 1957, 1980, 2007],
  // Reconnaissance drones (the Scout over Lebanon, 1982); armed (2001); cheap long-range; mass loitering munitions.
  drones: [1982, 2001, 2010, 2020],
};

export const maxLevel = (kind: WeaponKind) => LEVEL_YEARS[kind].length;

/** A generation of a kind, as the player and the game master read it: its name and the weapons that stood for it. */
export interface Generation {
  name: Localized;
  examples: Localized;
}

const G = (name: [string, string, string], examples: [string, string, string]): Generation => ({
  name: { en: name[0], ru: name[1], uk: name[2] },
  examples: { en: examples[0], ru: examples[1], uk: examples[2] },
});

/** Each technology level of LEVEL_YEARS by name: the generation of weapons it stands for. */
export const GENERATIONS: Record<WeaponKind, Generation[]> = {
  rifles: [
    G(["bolt-action rifles", "магазинные винтовки", "магазинні гвинтівки"], ["Mosin, Mauser 98, Lee-Enfield", "Мосин, «Маузер 98», «Ли-Энфилд»", "Мосін, «Маузер 98», «Лі-Енфілд»"]),
    G(["self-loaders and SMGs", "самозарядки и пистолеты-пулемёты", "самозарядки й пістолети-кулемети"], ["M1 Garand, SVT-40, PPSh-41, MP 40", "M1 «Гаранд», СВТ-40, ППШ-41, MP 40", "M1 «Гаранд», СВТ-40, ППШ-41, MP 40"]),
    G(["assault rifles", "автоматы", "автомати"], ["AK-47, FN FAL, M14", "АК-47, FN FAL, M14", "АК-47, FN FAL, M14"]),
    G(["second-generation assault rifles", "автоматы второго поколения", "автомати другого покоління"], ["AKM, M16, G3", "АКМ, M16, G3", "АКМ, M16, G3"]),
    G(["optics and night sights", "оптика и ночные прицелы", "оптика й нічні приціли"], ["AK-74M, M4 with ACOG, night-vision goggles", "АК-74М, M4 с ACOG, ПНВ", "АК-74М, M4 з ACOG, ПНБ"]),
    G(["modern infantry kits", "современная экипировка", "сучасне спорядження"], ["body armour, radios, thermal sights", "бронежилеты, связь, тепловизоры", "бронежилети, зв'язок, тепловізори"]),
  ],
  artillery: [
    G(["horse-drawn guns", "пушки на конной тяге", "гармати на кінній тязі"], ["French 75, the Russian three-inch gun", "французская 75-мм, трёхдюймовка", "французька 75-мм, тридюймівка"]),
    G(["motorised artillery", "артиллерия на мехтяге", "артилерія на мехтязі"], ["M-30 howitzer, leFH 18, 25-pounder", "гаубица М-30, leFH 18, 25-фунтовка", "гаубиця М-30, leFH 18, 25-фунтівка"]),
    G(["rocket launchers", "реактивная артиллерия", "реактивна артилерія"], ["Katyusha, Nebelwerfer", "«Катюша», «Небельверфер»", "«Катюша», «Небельверфер»"]),
    G(["self-propelled guns", "самоходная артиллерия", "самохідна артилерія"], ["M109, 2S1 Gvozdika, 2S3 Akatsiya", "M109, 2С1 «Гвоздика», 2С3 «Акация»", "M109, 2С1 «Гвоздика», 2С3 «Акація»"]),
    G(["MLRS and counter-battery radar", "РСЗО и контрбатарейные радары", "РСЗВ і контрбатарейні радари"], ["M270, BM-27 Uragan, BM-30 Smerch", "M270, «Ураган», «Смерч»", "M270, «Ураган», «Смерч»"]),
    G(["guided shells", "управляемые снаряды", "керовані снаряди"], ["Excalibur, Krasnopol, HIMARS", "«Эскалибур», «Краснополь», HIMARS", "«Екскалібур», «Краснопіль», HIMARS"]),
  ],
  tanks: [
    G(["the first tanks", "первые танки", "перші танки"], ["Mark I, Renault FT", "Mark I, «Рено FT»", "Mark I, «Рено FT»"]),
    G(["interwar tanks", "межвоенные танки", "міжвоєнні танки"], ["T-26, BT-7, Panzer II", "Т-26, БТ-7, Pz II", "Т-26, БТ-7, Pz II"]),
    G(["wartime medium tanks", "средние танки войны", "середні танки війни"], ["T-34-85, Panther, Sherman", "Т-34-85, «Пантера», «Шерман»", "Т-34-85, «Пантера», «Шерман»"]),
    G(["early main battle tanks", "первые основные боевые танки", "перші основні бойові танки"], ["T-55, T-62, M60, Leopard 1", "Т-55, Т-62, M60, «Леопард 1»", "Т-55, Т-62, M60, «Леопард 1»"]),
    G(["third-generation MBTs", "ОБТ третьего поколения", "ОБТ третього покоління"], ["M1 Abrams, Leopard 2, T-80, T-72", "M1 «Абрамс», «Леопард 2», Т-80, Т-72", "M1 «Абрамс», «Леопард 2», Т-80, Т-72"]),
    G(["MBTs with active protection", "ОБТ с активной защитой", "ОБТ з активним захистом"], ["Merkava IV with Trophy, T-90M, Leopard 2A7", "«Меркава IV» с «Трофи», Т-90М, «Леопард 2А7»", "«Меркава IV» з «Трофі», Т-90М, «Леопард 2А7»"]),
  ],
  aircraft: [
    G(["biplanes", "бипланы", "біплани"], ["SPAD, Fokker D.VII, I-15", "SPAD, «Фоккер D.VII», И-15", "SPAD, «Фоккер D.VII», І-15"]),
    G(["fast monoplanes", "скоростные монопланы", "швидкісні моноплани"], ["Bf 109, Spitfire, Yak-1", "Bf 109, «Спитфайр», Як-1", "Bf 109, «Спітфайр», Як-1"]),
    G(["the first jets", "первые реактивные", "перші реактивні"], ["Me 262, MiG-15, F-86 Sabre", "Me 262, МиГ-15, F-86 «Сейбр»", "Me 262, МіГ-15, F-86 «Сейбр»"]),
    G(["supersonic jets", "сверхзвуковые", "надзвукові"], ["MiG-21, F-4 Phantom, Mirage III", "МиГ-21, F-4 «Фантом», «Мираж III»", "МіГ-21, F-4 «Фантом», «Міраж III»"]),
    G(["the fourth generation", "четвёртое поколение", "четверте покоління"], ["F-15, F-16, Su-27, MiG-29", "F-15, F-16, Су-27, МиГ-29", "F-15, F-16, Су-27, МіГ-29"]),
    G(["the fifth generation", "пятое поколение", "п'яте покоління"], ["F-22, F-35, Su-57, J-20", "F-22, F-35, Су-57, J-20", "F-22, F-35, Су-57, J-20"]),
  ],
  ships: [
    G(["dreadnought fleets", "флот дредноутов", "флот дредноутів"], ["Dreadnought, Sevastopol, König", "«Дредноут», «Севастополь», «Кёниг»", "«Дредноут», «Севастополь», «Кеніг»"]),
    G(["fast battleships and carriers", "быстроходные линкоры и авианосцы", "швидкохідні лінкори й авіаносці"], ["Bismarck, Yamato, Essex", "«Бисмарк», «Ямато», «Эссекс»", "«Бісмарк», «Ямато», «Ессекс»"]),
    G(["radar fleets", "флот с радарами", "флот із радарами"], ["Iowa, Midway, Sverdlov", "«Айова», «Мидуэй», «Свердлов»", "«Айова», «Мідвей», «Свердлов»"]),
    G(["missile ships and nuclear submarines", "ракетные корабли и атомные подлодки", "ракетні кораблі й атомні підводні човни"], ["Project 58 cruisers, Nautilus, Enterprise", "крейсера проекта 58, «Наутилус», «Энтерпрайз»", "крейсери проєкту 58, «Наутілус», «Ентерпрайз»"]),
    G(["late Cold War fleets", "флот конца холодной войны", "флот кінця холодної війни"], ["Ticonderoga with Aegis, Kirov, Nimitz", "«Тикондерога» с «Иджисом», «Киров», «Нимиц»", "«Тікондерога» з «Іджисом», «Кіров», «Німіц»"]),
    G(["today's fleets", "современный флот", "сучасний флот"], ["Arleigh Burke Flight III, Type 055, Admiral Gorshkov", "«Арли Бёрк» серии III, тип 055, «Адмирал Горшков»", "«Арлі Берк» серії III, тип 055, «Адмірал Горшков»"]),
  ],
  airDefence: [
    G(["anti-aircraft guns", "зенитные пушки", "зенітні гармати"], ["Lender's 76 mm gun, the British 3-inch", "76-мм пушка Лендера, британская 3-дюймовая", "76-мм гармата Лендера, британська 3-дюймова"]),
    G(["guns with fire directors", "зенитки с ПУАЗО", "зенітки з ПУАЗО"], ["8.8 cm Flak, 85 mm 52-K, Bofors 40 mm", "8,8-см «Флак», 85-мм 52-К, 40-мм «Бофорс»", "8,8-см «Флак», 85-мм 52-К, 40-мм «Бофорс»"]),
    G(["radar-laid guns", "зенитки с радарами", "зенітки з радарами"], ["90 mm guns on SCR-584, KS-19", "90-мм пушки с SCR-584, КС-19", "90-мм гармати з SCR-584, КС-19"]),
    G(["surface-to-air missiles", "зенитные ракеты", "зенітні ракети"], ["S-75 Dvina, Nike Hercules, HAWK", "С-75 «Двина», «Найк-Геркулес», «Хок»", "С-75 «Двіна», «Найк-Геркулес», «Гок»"]),
    G(["multi-channel SAMs", "многоканальные ЗРК", "багатоканальні ЗРК"], ["S-300, Patriot, Buk", "С-300, «Пэтриот», «Бук»", "С-300, «Петріот», «Бук»"]),
    G(["layered air defence", "эшелонированная ПВО", "ешелонована ППО"], ["S-400, Patriot PAC-3, Iron Dome", "С-400, «Пэтриот» PAC-3, «Железный купол»", "С-400, «Петріот» PAC-3, «Залізний купол»"]),
  ],
  drones: [
    G(["reconnaissance drones", "разведывательные дроны", "розвідувальні дрони"], ["Scout, Pioneer, Tu-143 Reis", "«Скаут», «Пионер», Ту-143 «Рейс»", "«Скаут», «Піонер», Ту-143 «Рейс»"]),
    G(["armed drones", "ударные дроны", "ударні дрони"], ["Predator, Reaper, Hermes 450", "«Предатор», «Рипер», «Гермес 450»", "«Предатор», «Ріпер», «Гермес 450»"]),
    G(["cheap long-range drones", "дешёвые дальние дроны", "дешеві далекі дрони"], ["Bayraktar TB2, Orlan-10, Mohajer-6", "«Байрактар TB2», «Орлан-10», «Мохаджер-6»", "«Байрактар TB2», «Орлан-10», «Мохаджер-6»"]),
    G(["loitering munitions and FPV", "барражирующие боеприпасы и FPV", "баражувальні боєприпаси й FPV"], ["Lancet, Shahed-136, FPV drones", "«Ланцет», «Шахед-136», FPV-дроны", "«Ланцет», «Шахед-136», FPV-дрони"]),
  ],
};

// --- Weapons by generation: what serves is counted by when it was made ---

/**
 * How many of each generation a stock holds, by the generation's number
 * (LEVEL_YEARS's level): a new generation is built once it is reached, and
 * the old ones serve on until they retire, the oldest first, or are lost.
 */
export type Gens = Record<string, number>;

/**
 * What an army of its era had in service on each start date, in per cent by
 * generation: a rich army at the day's level (a poor one a generation
 * behind). Between the dates the shares move in a straight line; a
 * generation not yet reached gives its share to the newest that is.
 */
const SERVING: [number, Partial<Record<WeaponKind, Record<number, number>>>][] = [
  [1914, { rifles: { 1: 100 }, artillery: { 1: 100 }, aircraft: { 1: 100 }, ships: { 1: 100 } }],
  [1933, { rifles: { 1: 100 }, artillery: { 1: 75, 2: 25 }, tanks: { 1: 60, 2: 40 }, aircraft: { 1: 80, 2: 20 }, ships: { 1: 100 }, airDefence: { 1: 100 } }],
  [1939, { rifles: { 1: 100 }, artillery: { 1: 40, 2: 60 }, tanks: { 1: 15, 2: 85 }, aircraft: { 1: 35, 2: 65 }, ships: { 1: 80, 2: 20 }, airDefence: { 1: 50, 2: 50 } }],
  [1950, { rifles: { 1: 30, 2: 50, 3: 20 }, artillery: { 2: 60, 3: 40 }, tanks: { 2: 30, 3: 70 }, aircraft: { 2: 60, 3: 40 }, ships: { 1: 20, 2: 50, 3: 30 }, airDefence: { 2: 60, 3: 40 } }],
  [1957, { rifles: { 1: 10, 2: 40, 3: 50 }, artillery: { 2: 30, 3: 70 }, tanks: { 2: 10, 3: 75, 4: 15 }, aircraft: { 2: 15, 3: 75, 4: 10 }, ships: { 2: 40, 3: 60 }, airDefence: { 2: 30, 3: 65, 4: 5 } }],
  [1964, { rifles: { 2: 15, 3: 60, 4: 25 }, artillery: { 3: 80, 4: 20 }, tanks: { 3: 45, 4: 55 }, aircraft: { 3: 55, 4: 45 }, ships: { 2: 25, 3: 60, 4: 15 }, airDefence: { 3: 60, 4: 40 } }],
  [1973, { rifles: { 3: 45, 4: 55 }, artillery: { 3: 50, 4: 50 }, tanks: { 3: 15, 4: 85 }, aircraft: { 3: 20, 4: 80 }, ships: { 3: 50, 4: 50 }, airDefence: { 3: 15, 4: 85 } }],
  [1979, { rifles: { 3: 30, 4: 70 }, artillery: { 3: 30, 4: 70 }, tanks: { 4: 97, 5: 3 }, aircraft: { 4: 85, 5: 15 }, ships: { 3: 35, 4: 65 }, airDefence: { 3: 10, 4: 90 } }],
  [1991, { rifles: { 4: 95, 5: 5 }, artillery: { 4: 65, 5: 35 }, tanks: { 4: 50, 5: 50 }, aircraft: { 4: 50, 5: 50 }, ships: { 4: 65, 5: 35 }, airDefence: { 4: 60, 5: 40 }, drones: { 1: 100 } }],
  [1999, { rifles: { 4: 80, 5: 20 }, artillery: { 4: 50, 5: 50 }, tanks: { 4: 35, 5: 65 }, aircraft: { 4: 35, 5: 65 }, ships: { 4: 50, 5: 50 }, airDefence: { 4: 45, 5: 55 }, drones: { 1: 100 } }],
  [2014, { rifles: { 4: 30, 5: 60, 6: 10 }, artillery: { 4: 20, 5: 70, 6: 10 }, tanks: { 4: 15, 5: 75, 6: 10 }, aircraft: { 4: 10, 5: 80, 6: 10 }, ships: { 4: 20, 5: 70, 6: 10 }, airDefence: { 4: 15, 5: 70, 6: 15 }, drones: { 1: 30, 2: 40, 3: 30 } }],
  [2022, { rifles: { 4: 15, 5: 60, 6: 25 }, artillery: { 4: 10, 5: 70, 6: 20 }, tanks: { 4: 10, 5: 70, 6: 20 }, aircraft: { 4: 5, 5: 80, 6: 15 }, ships: { 4: 10, 5: 65, 6: 25 }, airDefence: { 4: 5, 5: 65, 6: 30 }, drones: { 2: 30, 3: 50, 4: 20 } }],
];

/** Years after the last date for the older generations' share to fall by e: the newest takes over slowly. */
const SERVING_AFTER = 15;
/** Years for a new generation's share of what a factory builds to rise by 1 − 1/e: a third in its first year, nearly all within five. */
const RAMP = 2.5;

/** Shares adding up to 1, keys the generations. */
function normalised(shares: Record<number, number>): Gens {
  const total = Object.values(shares).reduce((a, b) => a + b, 0);
  return total > 0 ? Object.fromEntries(Object.entries(shares).filter(([, v]) => v > 0).map(([g, v]) => [g, v / total])) : {};
}

/** Shares moved down to the newest generation reached in a year: one not yet in service gives its share to the newest that is. */
function reached(kind: WeaponKind, year: number, shares: Record<number, number>): Gens {
  const top = baseLevel(kind, year);
  if (!top) return {};
  const out: Record<number, number> = {};
  for (const [g, v] of Object.entries(shares)) out[Math.min(top, Number(g))] = (out[Math.min(top, Number(g))] ?? 0) + v;
  return normalised(out);
}

const servingCache = new Map<string, Gens>();

/**
 * The generations a rich army of the era had in service in a year, as
 * shares: SERVING between the dates, the newest generation spreading after
 * the last. What a new state's weapons start as, and what the weapons'
 * weight in battle is measured against.
 */
export function servingMix(kind: WeaponKind, year: number): Gens {
  const key = `${kind}:${year}`;
  const hit = servingCache.get(key);
  if (hit) return hit;
  const at = (i: number) => SERVING[i]![1][kind];
  let shares: Record<number, number> | undefined;
  const i = SERVING.findIndex(([y]) => y >= year);
  if (i === 0) shares = at(0);
  else if (i < 0) {
    const last = at(SERVING.length - 1);
    if (last) {
      const top = Math.max(...Object.keys(last).map(Number));
      const k = Math.exp(-(year - SERVING[SERVING.length - 1]![0]) / SERVING_AFTER);
      shares = Object.fromEntries(Object.entries(last).map(([g, v]) => [g, Number(g) === top ? 100 - (100 - v) * k : v * k]));
    }
  } else {
    const [y0] = SERVING[i - 1]!;
    const [y1] = SERVING[i]!;
    const a = at(i - 1);
    const b = at(i);
    const t = (year - y0) / (y1 - y0);
    const mixed: Record<number, number> = {};
    for (const [g, v] of Object.entries(a ?? {})) mixed[Number(g)] = (mixed[Number(g)] ?? 0) + v * (b ? 1 - t : 1);
    for (const [g, v] of Object.entries(b ?? {})) mixed[Number(g)] = (mixed[Number(g)] ?? 0) + v * (a ? t : 1);
    shares = mixed;
  }
  // A kind that came into being between the dates (the first tanks, drones) starts as its first generation.
  const out = shares && Object.keys(shares).length ? reached(kind, year, shares) : baseLevel(kind, year) ? { 1: 1 } : {};
  servingCache.set(key, out);
  return out;
}

/** Shares moved a generation back, for a poor army: the first stays the first. */
export function behind(shares: Gens): Gens {
  const out: Record<number, number> = {};
  for (const [g, v] of Object.entries(shares)) out[Math.max(1, Number(g) - 1)] = (out[Math.max(1, Number(g) - 1)] ?? 0) + v;
  return out;
}

/**
 * What a factory builds of a kind, as shares: the newest generation reached
 * (`level`, engine/arsenal.ts buildLevel) taking over from the one before
 * over the years since it was reached (`since`): a third in the first
 * year, nearly all within five. The first generation of a kind is built
 * alone.
 */
export function buildMix(level: number, since: number): Gens {
  if (level <= 0) return {};
  if (level === 1) return { 1: 1 };
  const r = Math.round((1 - Math.exp(-(Math.max(0, since) + 1) / RAMP)) * 100) / 100;
  return r >= 0.95 ? { [level]: 1 } : { [level]: r, [level - 1]: 1 - r };
}

/** The year a generation of a kind came into service. */
export const levelYear = (kind: WeaponKind, level: number) => LEVEL_YEARS[kind][Math.max(1, Math.min(level, maxLevel(kind))) - 1]!;

const sumGens = (g: Gens) => Object.values(g).reduce((a, b) => a + b, 0);

/** Generations scaled to a new total, keeping their shares. */
export function scaleGens(g: Gens, total: number): Gens {
  const sum = sumGens(g);
  if (sum <= 0 || total <= 0) return {};
  return Object.fromEntries(Object.entries(g).map(([k, v]) => [k, (v * total) / sum]));
}

/** Two sets of generations added together. */
export function addGens(a: Gens, b: Gens): Gens {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) if (v) out[k] = (out[k] ?? 0) + v;
  return out;
}

/** Takes `n` out of a set of generations, the oldest first: what retires, or what a government gives away from its stores. */
export function takeOldest(g: Gens, n: number): { left: Gens; taken: Gens } {
  const left = { ...g };
  const taken: Gens = {};
  let rest = n;
  for (const k of Object.keys(left).sort((a, b) => Number(a) - Number(b))) {
    if (rest <= 0) break;
    const take = Math.min(left[k]!, rest);
    left[k] = left[k]! - take;
    taken[k] = take;
    rest -= take;
  }
  return { left, taken };
}

/** Generations rounded for the save: tenths, the empty ones dropped. */
export function roundGens(g: Gens): Gens {
  return Object.fromEntries(
    Object.entries(g)
      .map(([k, v]) => [k, Math.round(v * 10) / 10] as const)
      .filter(([, v]) => v > 0),
  );
}

/** The average generation of a set: the stock's `level`. */
export function averageLevel(g: Gens): number {
  const sum = sumGens(g);
  return sum > 0 ? Math.round((Object.entries(g).reduce((a, [k, v]) => a + Number(k) * v, 0) / sum) * 10) / 10 : 1;
}

/**
 * A stock's weapons by generation, adding up to its count: as kept, or, for
 * a stock from before generations were counted (an older save, a hand-made
 * one), split from its average level between the two generations it lies
 * between.
 */
export function gensOf(s: ArmsStock | undefined, kind: WeaponKind): Gens {
  if (!s?.n) return {};
  if (s.gens && sumGens(s.gens) > 0) return scaleGens(s.gens, s.n);
  return Object.fromEntries(generationMix(kind, s.level).map((m) => [String(m.level), m.share * s.n]));
}

/** A stock of a count and its generations, with the average level kept beside them. */
export function withGens(s: Omit<ArmsStock, "level" | "gens">, g: Gens): ArmsStock {
  const gens = roundGens(scaleGens(g, s.n));
  return { ...s, level: averageLevel(gens), ...(Object.keys(gens).length ? { gens } : {}) };
}

const weighed = (g: Gens, top: number, b: number) => {
  const sum = sumGens(g);
  return sum > 0 ? Object.entries(g).reduce((a, [k, v]) => a + (v / sum) * b ** (Number(k) - top), 0) : 0;
};

/**
 * The level a stock fights at in a year: each generation weighs `b` times
 * the one before, and a stock with the era's own mix in service fights at
 * the year's level – an army of old weapons below it, one of new above.
 */
export function levelOf(s: ArmsStock | undefined, kind: WeaponKind, year: number, b = 1.6): number {
  const top = Math.max(1, baseLevel(kind, year));
  if (!s?.n) return top;
  const own = weighed(gensOf(s, kind), top, b);
  const era = weighed(servingMix(kind, year), top, b);
  return own > 0 && era > 0 ? top + Math.log(own / era) / Math.log(b) : s.level;
}

/**
 * Generations for a stock from before they were counted (save step 54),
 * from its average level against the year's: at the year's level, the era's
 * mix; a level behind, a poor army's; between, a blend of the two; ahead of
 * it (the player's research), split between the two generations it lies
 * between.
 */
export function gensFromLevel(kind: WeaponKind, level: number, year: number): Gens {
  const top = baseLevel(kind, year);
  const era = servingMix(kind, year);
  if (!top || !Object.keys(era).length || level > top + 0.05) return Object.fromEntries(generationMix(kind, level).map((m) => [String(m.level), m.share]));
  const lag = clamp(top - level, 0, 1);
  return addGens(scaleGens(era, 1 - lag), scaleGens(behind(era), lag));
}

/** The generation a technology level stands for, the nearest one for a level between two. */
export function generationOf(kind: WeaponKind, level: number): Generation {
  const list = GENERATIONS[kind];
  return list[clamp(Math.round(level), 1, list.length) - 1]!;
}

/**
 * The generations in service at a stock's average level: the two it lies
 * between, each with its share in tenths, the larger first – level 4.6 is
 * about 60% of the fifth generation and 40% of the fourth. One generation
 * when the level is within a twentieth of it.
 */
export function generationMix(kind: WeaponKind, level: number): { level: number; share: number }[] {
  const l = clamp(level, 1, maxLevel(kind));
  const lo = Math.floor(l);
  const upper = Math.round((l - lo) * 10) / 10;
  if (upper <= 0) return [{ level: lo, share: 1 }];
  if (upper >= 1) return [{ level: lo + 1, share: 1 }];
  const mix = [
    { level: lo + 1, share: upper },
    { level: lo, share: Math.round((1 - upper) * 10) / 10 },
  ];
  return mix.sort((a, b) => b.share - a.share || b.level - a.level);
}

/** The level history has reached for a kind in a year; 0 before the kind exists. */
export function baseLevel(kind: WeaponKind, year: number): number {
  return LEVEL_YEARS[kind].filter((y) => y <= year).length;
}

export const KIND_TYPES = {
  tanks: ["light", "medium", "heavy", "mbt", "ifv"],
  aircraft: ["fighter", "attack", "bomber", "transport"],
  ships: ["capital", "escort", "submarine", "landing"],
} as const satisfies Partial<Record<WeaponKind, readonly ArmsType[]>>;

export type TypedKind = keyof typeof KIND_TYPES;
export const TYPED_KINDS = Object.keys(KIND_TYPES) as TypedKind[];
export const isTyped = (kind: WeaponKind): kind is TypedKind => kind in KIND_TYPES;

/** The type of each kind that serves the rest: counted on top of the combat types. */
export const SUPPORT: Record<TypedKind, ArmsType> = { tanks: "ifv", aircraft: "transport", ships: "landing" };
const COMBAT: Record<TypedKind, ArmsType[]> = { tanks: ["light", "medium", "heavy", "mbt"], aircraft: ["fighter", "attack", "bomber"], ships: ["capital", "escort", "submarine"] };

export const TYPE_KIND = Object.fromEntries(TYPED_KINDS.flatMap((k) => KIND_TYPES[k].map((t) => [t, k]))) as Record<ArmsType, TypedKind>;

/**
 * What each type is: the years it is built, its cost against the kind's
 * average unit, its weight at the front (combat types against the era's
 * mix, support types against the kind's average), how exposed it is in the
 * fighting, and what it adds to a breakthrough, to the fight for the air
 * and to command of the sea.
 */
interface TypeInfo {
  from: number;
  until?: number;
  cost: number;
  weight: number;
  exposure: number;
  armour?: number;
  air?: number;
  sea?: number;
}

const INFO: Record<ArmsType, TypeInfo> = {
  fighter: { from: 1915, cost: 1, weight: 1, exposure: 1, air: 1 },
  attack: { from: 1911, cost: 1, weight: 1.3, exposure: 1.4, air: 0.35 },
  bomber: { from: 1914, cost: 3, weight: 0.6, exposure: 0.6, air: 0.1 },
  transport: { from: 1920, cost: 0.8, weight: 0.05, exposure: 0.3 },
  capital: { from: 0, cost: 4, weight: 0, exposure: 0.7, sea: 3 },
  escort: { from: 0, cost: 0.6, weight: 0, exposure: 1, sea: 1 },
  submarine: { from: 1900, cost: 1, weight: 0, exposure: 1.2, sea: 0.6 },
  landing: { from: 0, cost: 0.4, weight: 0, exposure: 1.3 },
  light: { from: 1916, cost: 0.6, weight: 0.6, exposure: 1.2, armour: 0.5 },
  medium: { from: 1917, until: 1980, cost: 1, weight: 1, exposure: 1, armour: 1 },
  heavy: { from: 1916, until: 1975, cost: 1.6, weight: 1.4, exposure: 0.8, armour: 1.25 },
  mbt: { from: 1960, cost: 1.2, weight: 1.3, exposure: 0.9, armour: 1.3 },
  ifv: { from: 1966, cost: 0.35, weight: 0.3, exposure: 1.3, armour: 0.25 },
};

/** Whether a type is built in a year. */
export const typeBuilt = (type: ArmsType, year: number) => year >= INFO[type].from && (INFO[type].until === undefined || year < INFO[type].until!);

/**
 * The era's mix of each kind: the combat types' shares of the count, then
 * the support type per combat unit. Straight lines between the years.
 */
const ERA: Record<TypedKind, [number, ...number[]][]> = {
  // light, medium, heavy, main battle; fighting vehicles per tank.
  tanks: [
    [1916, 0.3, 0.1, 0.6, 0, 0],
    [1925, 0.55, 0.3, 0.15, 0, 0],
    [1939, 0.5, 0.42, 0.08, 0, 0],
    [1945, 0.2, 0.65, 0.15, 0, 0],
    [1955, 0.15, 0.65, 0.2, 0, 0],
    [1965, 0.1, 0.3, 0.08, 0.52, 0.05],
    [1975, 0.08, 0.05, 0, 0.87, 0.35],
    [1991, 0.05, 0, 0, 0.95, 0.5],
    [2010, 0.04, 0, 0, 0.96, 0.9],
    [2022, 0.04, 0, 0, 0.96, 1.1],
  ],
  // fighters, attack and tactical bombers, strategic bombers; transports per combat aircraft.
  aircraft: [
    [1911, 0, 1, 0, 0],
    [1916, 0.35, 0.6, 0.05, 0],
    [1925, 0.4, 0.48, 0.12, 0.03],
    [1939, 0.45, 0.4, 0.15, 0.1],
    [1945, 0.5, 0.32, 0.18, 0.2],
    [1950, 0.55, 0.3, 0.15, 0.2],
    [1964, 0.58, 0.3, 0.12, 0.25],
    [1991, 0.6, 0.35, 0.05, 0.2],
    [2022, 0.65, 0.32, 0.03, 0.2],
  ],
  // capital ships and carriers, escorts, submarines; landing ships and transports per warship.
  ships: [
    [1900, 0.4, 0.5, 0.1, 0.02],
    [1914, 0.35, 0.5, 0.15, 0.02],
    [1939, 0.2, 0.55, 0.25, 0.05],
    [1945, 0.18, 0.5, 0.32, 0.4],
    [1950, 0.15, 0.55, 0.3, 0.25],
    [1964, 0.1, 0.55, 0.35, 0.2],
    [1991, 0.1, 0.55, 0.35, 0.15],
    [2022, 0.08, 0.62, 0.3, 0.15],
  ],
};

/** A mix: the combat types' shares (adding up to 1) and the support type per combat unit. */
export interface Mix {
  shares: Partial<Record<ArmsType, number>>;
  support: number;
}

function normalise(kind: TypedKind, raw: number[], year: number, support: number): Mix {
  const types = COMBAT[kind];
  const shares: Partial<Record<ArmsType, number>> = {};
  let sum = 0;
  types.forEach((t, i) => {
    const v = typeBuilt(t, year) ? Math.max(0, raw[i] ?? 0) : 0;
    if (v > 0) {
      shares[t] = v;
      sum += v;
    }
  });
  if (sum <= 0) {
    // Nothing of the mix is built yet (or any more): the type of the day nearest it.
    const t = types.find((x) => typeBuilt(x, year)) ?? types[0];
    return { shares: { [t]: 1 }, support: typeBuilt(SUPPORT[kind], year) ? support : 0 };
  }
  for (const t of Object.keys(shares) as ArmsType[]) shares[t] = shares[t]! / sum;
  return { shares, support: typeBuilt(SUPPORT[kind], year) ? Math.max(0, support) : 0 };
}

const mixes = new Map<string, Mix>();

/** The era's mix of a kind in a year. */
export function eraMix(kind: TypedKind, year: number): Mix {
  const key = `${kind}:${Math.floor(year)}`;
  const known = mixes.get(key);
  if (known) return known;
  const rows = ERA[kind];
  let row = rows[rows.length - 1].slice(1);
  if (year <= rows[0][0]) row = rows[0].slice(1);
  else
    for (let i = 1; i < rows.length; i++) {
      if (year > rows[i][0]) continue;
      const [y0, ...a] = rows[i - 1];
      const [y1, ...b] = rows[i];
      const k = (year - y0) / (y1 - y0);
      row = a.map((v, j) => v + (b[j] - v) * k);
      break;
    }
  const n = COMBAT[kind].length;
  const mix = normalise(kind, row.slice(0, n), Math.floor(year), row[n]);
  mixes.set(key, mix);
  return mix;
}

/**
 * The great powers' own mixes on each start date, where they differed from
 * the era's: combat shares in the order of the era table, then the support
 * type per combat unit. Orders of magnitude from the same sources as the
 * counts (engine/arsenal.ts): Jane's and the naval lists for the fleets, the
 * air forces' orders of battle, the IISS Military Balance from 1950 on.
 */
type Override = Partial<Record<TypedKind, number[]>>;
const OVERRIDES: Partial<Record<ScenarioId, Record<string, Override>>> = {
  "1914": {
    uk: { ships: [0.35, 0.5, 0.15, 0.02] },
    germany: { ships: [0.3, 0.55, 0.15, 0.01] },
    russia: { ships: [0.2, 0.6, 0.2, 0.02] },
  },
  "1939": {
    // The Luftwaffe's bombers flew for the army; most of the Kriegsmarine's ships were U-boats.
    germany: { aircraft: [0.35, 0.5, 0.15, 0.15], ships: [0.1, 0.3, 0.6, 0], tanks: [0.75, 0.25, 0, 0, 0] },
    uk: { aircraft: [0.4, 0.3, 0.3, 0.05], ships: [0.25, 0.57, 0.18, 0.02] },
    france: { ships: [0.2, 0.45, 0.35, 0.02], tanks: [0.6, 0.3, 0.1, 0, 0] },
    // The Red Army's tank park was light (T-26, BT); the fleet was mostly submarines.
    ussr: { aircraft: [0.45, 0.33, 0.22, 0.08], ships: [0.03, 0.2, 0.77, 0.02], tanks: [0.85, 0.12, 0.03, 0, 0] },
    italy: { ships: [0.15, 0.4, 0.45, 0.02], tanks: [0.9, 0.1, 0, 0, 0] },
    usa: { aircraft: [0.4, 0.35, 0.25, 0.1], ships: [0.17, 0.6, 0.23, 0.05] },
    // The army's own transports and landing craft: 76 transports landed the 14th Army's 43,110 men at Lingayen on
    // 22 December 1941 and another convoy the 16th Division at Lamon Bay two days later, with Malaya, Borneo and Guam
    // landed the same month (Morton, The Fall of the Philippines, 1953, ch. VIII, ibiblio.org/hyperwar/USA/USA-P-PI/
    // USA-P-PI-8.html): some 100 transports at sea at once, near half a landing type to each of its ~220 warships.
    japan: { aircraft: [0.45, 0.4, 0.15, 0.08], ships: [0.22, 0.55, 0.23, 0.45], tanks: [0.8, 0.2, 0, 0, 0] },
  },
  "1950": {
    usa: { aircraft: [0.5, 0.3, 0.2, 0.25], ships: [0.15, 0.55, 0.3, 0.35], tanks: [0.15, 0.75, 0.1, 0, 0] },
    // The Soviet fleet of 1950 was a coastal one: some three hundred submarines, few big ships, few landing ships.
    ussr: { aircraft: [0.55, 0.33, 0.12, 0.12], ships: [0.04, 0.26, 0.7, 0.06], tanks: [0.1, 0.75, 0.15, 0, 0] },
    uk: { aircraft: [0.5, 0.3, 0.2, 0.15], ships: [0.15, 0.6, 0.25, 0.2], tanks: [0.15, 0.7, 0.15, 0, 0] },
    france: { ships: [0.12, 0.65, 0.23, 0.15] },
    // The PLA's navy was gunboats and the landing ships taken from the Nationalists.
    china: { aircraft: [0.6, 0.4, 0, 0.1], ships: [0, 1, 0, 0.4], tanks: [0.2, 0.8, 0, 0, 0] },
    taiwan: { ships: [0, 0.9, 0.1, 0.5], aircraft: [0.5, 0.45, 0.05, 0.15] },
    "north-korea": { aircraft: [0.45, 0.55, 0, 0.05], ships: [0, 1, 0, 0.05], tanks: [0, 1, 0, 0, 0] },
  },
  "1964": {
    usa: { aircraft: [0.55, 0.35, 0.1, 0.3], ships: [0.12, 0.55, 0.33, 0.3], tanks: [0.1, 0.4, 0.05, 0.45, 0] },
    ussr: { aircraft: [0.6, 0.3, 0.1, 0.15], ships: [0.03, 0.3, 0.67, 0.08], tanks: [0.08, 0.5, 0.12, 0.3, 0.04] },
    china: { aircraft: [0.75, 0.22, 0.03, 0.08], ships: [0, 0.85, 0.15, 0.3], tanks: [0.15, 0.85, 0, 0, 0] },
    uk: { aircraft: [0.5, 0.38, 0.12, 0.15], ships: [0.08, 0.62, 0.3, 0.15] },
    "north-vietnam": { aircraft: [1, 0, 0, 0.1], ships: [0, 1, 0, 0] },
    "south-vietnam": { aircraft: [0.3, 0.7, 0, 0.25], ships: [0, 1, 0, 0.3] },
  },
  // Turkey's landing ships and craft, built up after the Cyprus crises of 1964 and 1967.
  "1973": {
    turkey: { ships: [0.05, 0.55, 0.4, 0.8] },
  },
  "1991": {
    ussr: { aircraft: [0.6, 0.35, 0.05, 0.15], ships: [0.07, 0.35, 0.58, 0.15], tanks: [0.03, 0, 0, 0.97, 0.5] },
    usa: { aircraft: [0.6, 0.35, 0.05, 0.25], ships: [0.15, 0.48, 0.37, 0.2], tanks: [0.02, 0, 0, 0.98, 0.45] },
    uk: { ships: [0.05, 0.62, 0.33, 0.15] },
    china: { aircraft: [0.7, 0.24, 0.06, 0.1], ships: [0.01, 0.69, 0.3, 0.2], tanks: [0.1, 0, 0, 0.9, 0.1] },
  },
  "1999": {
    russia: { aircraft: [0.6, 0.33, 0.07, 0.15], ships: [0.06, 0.39, 0.55, 0.15], tanks: [0.02, 0, 0, 0.98, 0.6] },
    usa: { aircraft: [0.6, 0.35, 0.05, 0.25], ships: [0.15, 0.47, 0.38, 0.2], tanks: [0.02, 0, 0, 0.98, 0.5] },
    china: { aircraft: [0.72, 0.22, 0.06, 0.1], ships: [0.01, 0.7, 0.29, 0.2], tanks: [0.1, 0, 0, 0.9, 0.15] },
  },
  "2014": {
    russia: { aircraft: [0.58, 0.32, 0.1, 0.15], ships: [0.06, 0.39, 0.55, 0.2], tanks: [0.02, 0, 0, 0.98, 1.3] },
    ukraine: { aircraft: [0.6, 0.4, 0, 0.1], ships: [0, 1, 0, 0.1], tanks: [0, 0, 0, 1, 1.3] },
    usa: { aircraft: [0.6, 0.35, 0.05, 0.3], ships: [0.16, 0.48, 0.36, 0.2], tanks: [0, 0, 0, 1, 1] },
    china: { aircraft: [0.68, 0.24, 0.08, 0.1], ships: [0.02, 0.7, 0.28, 0.2], tanks: [0.08, 0, 0, 0.92, 0.5] },
  },
  "2022": {
    russia: { aircraft: [0.58, 0.32, 0.1, 0.15], ships: [0.06, 0.39, 0.55, 0.2], tanks: [0.02, 0, 0, 0.98, 1.4] },
    ukraine: { aircraft: [0.6, 0.4, 0, 0.1], ships: [0, 1, 0, 0.1], tanks: [0, 0, 0, 1, 1.3] },
    usa: { aircraft: [0.6, 0.35, 0.05, 0.3], ships: [0.16, 0.48, 0.36, 0.2], tanks: [0, 0, 0, 1, 1] },
    china: { aircraft: [0.65, 0.27, 0.08, 0.1], ships: [0.02, 0.7, 0.28, 0.2], tanks: [0.08, 0, 0, 0.92, 0.7] },
    uk: { ships: [0.07, 0.6, 0.33, 0.2] },
    france: { ships: [0.04, 0.66, 0.3, 0.15] },
    turkey: { ships: [0, 0.76, 0.24, 0.2] },
  },
};

/** The smallest forces that have each type: fewer warships than this have no capital ships, and so on. */
const SMALLEST: Partial<Record<ArmsType, number>> = { capital: 25, submarine: 8, bomber: 250, heavy: 100 };
/** Where a small force's share of a type it does not have goes. */
const INSTEAD: Partial<Record<ArmsType, ArmsType>> = { capital: "escort", submarine: "escort", bomber: "attack", heavy: "medium" };

/** A country's mix of a kind on a start date: its own where known, else the era's adjusted for the size and wealth of the force. */
export function startMix(scenarioId: ScenarioId | undefined, tag: string, kind: TypedKind, combat: number, year: number, wealth = 1): Mix {
  const own = scenarioId ? OVERRIDES[scenarioId]?.[tag]?.[kind] : undefined;
  if (own) return normalise(kind, own.slice(0, COMBAT[kind].length), year, own[COMBAT[kind].length] ?? 0);
  const era = eraMix(kind, year);
  const shares = { ...era.shares };
  for (const [t, least] of Object.entries(SMALLEST) as [ArmsType, number][]) {
    if (TYPE_KIND[t] !== kind || !shares[t] || combat >= least) continue;
    const to = INSTEAD[t]!;
    shares[to] = (shares[to] ?? 0) + shares[t]!;
    delete shares[t];
  }
  return { shares, support: era.support * (wealth < 0.6 ? 0.5 : 1) };
}

/** Whole numbers that add up to `total`, as near the shares as can be (the largest remainders round up). */
function apportion(total: number, shares: Partial<Record<ArmsType, number>>): Partial<Record<ArmsType, number>> {
  const entries = (Object.entries(shares) as [ArmsType, number][]).filter(([, s]) => s > 0);
  const whole = Math.round(Math.max(0, total));
  const raw = entries.map(([t, s]) => [t, whole * s] as const);
  const out: Partial<Record<ArmsType, number>> = {};
  let left = whole;
  for (const [t, v] of raw) {
    out[t] = Math.floor(v);
    left -= out[t]!;
  }
  const order = [...raw].sort((a, b) => b[1] - Math.floor(b[1]) - (a[1] - Math.floor(a[1])) || a[0].localeCompare(b[0]));
  for (let i = 0; left > 0 && order.length; i = (i + 1) % order.length, left--) out[order[i][0]]! += 1;
  for (const t of Object.keys(out) as ArmsType[]) if (!out[t]) delete out[t];
  return out;
}

/** The types of a count of combat units split by a mix, with the support type on top. */
export function splitByMix(kind: TypedKind, combat: number, mix: Mix): Partial<Record<ArmsType, number>> {
  const out = apportion(combat, mix.shares);
  const support = Math.round(combat * mix.support);
  if (support > 0) out[SUPPORT[kind]] = support;
  return out;
}

const sumOf = (types: Partial<Record<ArmsType, number>>) => Object.values(types).reduce((s: number, v) => s + (v ?? 0), 0);

/**
 * The types of a stock: as counted, or – for a save from before them – its
 * count split by the era's combat mix, with no support types.
 */
export function typesOf(stock: ArmsStock | undefined, kind: TypedKind, year: number): Partial<Record<ArmsType, number>> {
  if (!stock?.n) return {};
  if (stock.types && Object.keys(stock.types).length) return stock.types;
  return apportion(stock.n, eraMix(kind, year).shares);
}

/** The count of one type in a country's arsenal. */
export function countOf(stock: Partial<Record<WeaponKind, ArmsStock>> | undefined, type: ArmsType, year: number): number {
  const kind = TYPE_KIND[type];
  return typesOf(stock?.[kind], kind, year)[type] ?? 0;
}

/** The weight of a mix's combat types against the plain count, by one of the types' measures. */
function mixNorm(kind: TypedKind, year: number, measure: (i: TypeInfo) => number): number {
  const mix = eraMix(kind, year);
  let norm = 0;
  for (const [t, s] of Object.entries(mix.shares) as [ArmsType, number][]) norm += s * measure(INFO[t]);
  return norm > 0 ? norm : 1;
}

/**
 * A stock counted by one of the types' measures: combat types against the
 * era's mix (so a force of the mix counts its plain number), support types
 * by their own measure.
 */
function measured(stock: ArmsStock | undefined, kind: TypedKind, year: number, measure: (i: TypeInfo) => number): number {
  if (!stock?.n) return 0;
  if (!stock.types || !Object.keys(stock.types).length) return stock.n;
  const norm = mixNorm(kind, year, measure);
  let v = 0;
  for (const [t, n] of Object.entries(stock.types) as [ArmsType, number][]) {
    if (!n) continue;
    v += t === SUPPORT[kind] ? n * measure(INFO[t]) : (n * measure(INFO[t])) / norm;
  }
  return v;
}

/** A kind's weight at the front, in its plain units: attack planes count for more than fighters, a heavy tank for more than a light one, a fighting vehicle for a third of a tank. */
export const combatUnits = (stock: ArmsStock | undefined, kind: TypedKind, year: number) => measured(stock, kind, year, (i) => i.weight);
/** Tanks as a breakthrough counts them. */
export const armourUnits = (stock: ArmsStock | undefined, year: number) => measured(stock, "tanks", year, (i) => i.armour ?? 0);
/**
 * Aircraft as the fight for the air counts them: each type by its part in it (INFO air) – a fighter one, an attack plane a
 * third, a bomber a tenth – not every plane as a fighter, and a stock without its types by the era's mix of them (typesOf).
 * No plane fought for the air before the first fighter (INFO fighter, 1915: the Fokker Eindecker's synchronised gun from
 * July 1915, en.wikipedia.org/wiki/Fokker_Scourge): the planes of 1914 flew to scout, mostly unarmed.
 */
export function airUnits(stock: ArmsStock | undefined, year: number): number {
  if (!stock?.n || !typeBuilt("fighter", year)) return 0;
  let v = 0;
  for (const [t, n] of Object.entries(typesOf(stock, "aircraft", year)) as [ArmsType, number][]) v += (n ?? 0) * (INFO[t].air ?? 0);
  return v;
}

/**
 * Aircraft as the ground fight feels them: attack planes and bombers by their weight at the front (INFO weight), a stock
 * without its types by the era's mix. They strike as far as their side commands the air (engine/fronts.ts mobilityEdge).
 * `only`: the attack planes alone, which fly within a fighter-bomber's radius, or the bombers alone, which fly as far as
 * bombers reach (engine/warMeans.ts airReach).
 */
export function strikeUnits(stock: ArmsStock | undefined, year: number, only?: "attack" | "bomber"): number {
  if (!stock?.n) return 0;
  const t = typesOf(stock, "aircraft", year);
  return (only === "bomber" ? 0 : (t.attack ?? 0) * INFO.attack.weight) + (only === "attack" ? 0 : (t.bomber ?? 0) * INFO.bomber.weight);
}

/** One unit's weight against the day's level: its generations against the era's (levelOf). */
const levelled = (stock: ArmsStock, kind: WeaponKind, year: number, base = 1.4) => base ** (levelOf(stock, kind, year, base) - Math.max(1, baseLevel(kind, year)));

/** A country's command of the sea: capital ships and carriers most, escorts, and submarines that deny the sea, by their level. */
export function seaPower(state: Pick<GameState, "countries" | "date">, tag: string): number {
  const s = state.countries[tag]?.arsenal?.stock.ships;
  if (!s?.n) return 0;
  const year = yearOf(state.date);
  const t = typesOf(s, "ships", year);
  return ((t.capital ?? 0) * 3 + (t.escort ?? 0) + (t.submarine ?? 0) * 0.6) * levelled(s, "ships", year);
}

// --- The lift: what carries an army across a sea and keeps it there ---

/**
 * The ship lift, fitted on two lifts that were short of ships (John, PM's order of 13 December 2026):
 * - Cyprus, 1974: Turkey's 31 landing ships put some 40,000 men ashore 157 km from Mersin in the 25 days from 20 July,
 *   48,600 a month (en.wikipedia.org/wiki/Military_operations_during_the_Turkish_invasion_of_Cyprus, oldid 1382588502);
 * - the Falklands, 1982: 3 Commando Brigade's 4,350 men and 5th Infantry Brigade's 3,961, 13,000 km from home, ashore by
 *   about 1 June, 4,210 a month from 2 April – the amphibious ships "short by 1,700 men", the liners and 54 merchant ships
 *   taken up carrying the rest (en.wikipedia.org/wiki/British_logistics_in_the_Falklands_War, oldid 1390050971).
 * The old figures, unsourced (a landing ship 1,500 a month close by, other warships 100 onto a beach and 600 into a port,
 * halved at 3,000 km), read the Falklands 3.35 times too high; both are met with them all ×1.334 and LIFT_KM 569 km.
 * At the distances engine/warMeans.ts fromHome gives the two – 305 km, half Mersin's 157 and half Turkey's centre, and
 * 9,166 km, St Helena the nearest British province – they read 0.83 and 1.39 times history.
 * Out of sample, the United States from home to Korea in 1950, at the 5,835 km engine/warMeans.ts fromHome gives (Okinawa
 * its nearest province; its ports some 8,400–9,600 km off), in the 1950 game's weekly turns: none by 30 July, as none had
 * come; some 4,000 men at Pusan by 4 August where 13,100 had (0.3 times; the old figures some 10,000), and some 63,000 by
 * 15 September where some 21,600 had (2.9 times; the old figures some 158,000, 7.3 times) – Appleman, South to the
 * Naktong, ch. XV and XXVII: the 2d Division's 4,922 and the Marine brigade's 4,713 on 4 August, the 5th Regimental Combat
 * Team's some 3,500 [est.], the 2d Division's 13,370 Americans by mid-September. What bounded Korea was the units ready at home, not the ships:
 * the Marine brigade was activated on 7 July and sailed on the 14th (Appleman, ch. XV) – the free reserve that replaces
 * engine/fronts.ts FAR carries the rest.
 * Thousand soldiers a landing ship lands and keeps supplied a month close by; transport aircraft carry far fewer.
 */
const LIFT_SHIP = 2.0;
const AIRLIFT = 0.02;
/** The distance that halves what a ship carries a month: more days at sea for each trip (LIFT_SHIP's fit). */
export const LIFT_KM = 569;
/** The distance that halves what a transport aircraft carries a month. Unsourced – see docs/todo.md, transport reach. */
export const AIR_KM = 1000;
/** What other warships carry: little on a hostile shore, more into a friendly port, with the merchant ships they guard (LIFT_SHIP's fit). */
const WARSHIP_ASSAULT = 0.133;
const WARSHIP_PORT = 0.8;
/** Fishing boats, ferries and barges across a narrow strait: a share of the army a month, falling by e for every IMPROVISED_KM past the first STRAIT_FREE_KM of sea. */
const IMPROVISED = 0.03;
const IMPROVISED_KM = 40;
const STRAIT_FREE_KM = 20;
/** No more than this many thousand soldiers a month cross in boats alone. */
const IMPROVISED_MAX = 200;
/** Months of what its lift carries an army ashore can be: past it, the lift is spent keeping it supplied. */
export const LIFT_MONTHS = 3;

/**
 * Thousand soldiers a month a country's ships and transport aircraft carry
 * `km` across the sea and keep supplied: onto a hostile shore its landing
 * ships do it, into a friendly port its warships and the merchant ships
 * they guard help. Higher technology carries more. `warships` false: the
 * assault lift alone, what puts an army onto a defended shore (warMeans lift).
 */
export function seaLift(state: Pick<GameState, "countries" | "date">, tag: string, km: number, port = false, warships = true): number {
  return seaLifter(state, tag)(km, port, warships);
}

/** seaLift with what it reads of the country's ships and aircraft read once, for any distance: the same figure. */
export function seaLifter(state: Pick<GameState, "countries" | "date">, tag: string): (km: number, port?: boolean, warships?: boolean) => number {
  const stock = state.countries[tag]?.arsenal?.stock;
  if (!stock) return () => 0;
  const year = yearOf(state.date);
  const ships = stock.ships?.n ? { types: typesOf(stock.ships, "ships", year), k: levelled(stock.ships, "ships", year, 1.25) } : null;
  const air = stock.aircraft?.n ? { carried: countOf(stock, "transport", year) * AIRLIFT, k: levelled(stock.aircraft, "aircraft", year, 1.25) } : null;
  return (km, port = false, warships = true) => {
    let lift = 0;
    if (ships) lift += shipsLift(ships.types, ships.k, km, port, warships);
    if (air) lift += (air.carried * air.k) / (1 + km / AIR_KM);
    return lift;
  };
}

/** What ships of these types carry `km` a month, thousand soldiers, at a fleet's level `k` (seaLift). */
function shipsLift(t: Partial<Record<"landing" | "capital" | "escort", number>>, k: number, km: number, port: boolean, warships: boolean): number {
  return (((t.landing ?? 0) * LIFT_SHIP + (warships ? (t.capital ?? 0) + (t.escort ?? 0) : 0) * (port ? WARSHIP_PORT : WARSHIP_ASSAULT)) * k) / (1 + km / LIFT_KM);
}

/**
 * Thousand soldiers a month the ships at hand in a base's theatre carry `km` into a port (types.ts GarrisonSeed.shipping),
 * at its country's level of ships: what bounds how fast the base crosses, not its power's whole fleet (seaLift).
 */
export function shippingLift(state: Pick<GameState, "countries" | "date">, tag: string, ships: Partial<Record<"landing" | "capital" | "escort", number>>, km: number): number {
  const stock = state.countries[tag]?.arsenal?.stock?.ships;
  return shipsLift(ships, stock?.n ? levelled(stock, "ships", yearOf(state.date), 1.25) : 1, km, true, true);
}

/** What boats of every kind carry across a narrow strait a month: thousand soldiers. */
export function improvisedLift(troops: number, km: number): number {
  if (!(km < Infinity) || troops <= 0) return 0;
  return Math.min(IMPROVISED_MAX, IMPROVISED * troops * Math.exp(-Math.max(0, km - STRAIT_FREE_KM) / IMPROVISED_KM));
}

/** The force a landing needs, thousand soldiers: a fifth of the army, within bounds. */
export const landingNeed = (troops: number) => clamp(0.2 * troops, 30, 400);

/** A country's lift against the force a landing needs, 0.1–1: the war-plan decision's measure of a fleet that can carry an army over the sea (1,500 km). */
export function liftShare(state: Pick<GameState, "countries" | "date">, tag: string): number {
  const troops = state.countries[tag]?.economy?.troops ?? 0;
  if (troops <= 0) return 0.1;
  return Math.round(clamp((seaLift(state, tag, 1500) * LIFT_MONTHS) / landingNeed(troops), 0.1, 1) * 100) / 100;
}

// --- The war at sea and in the air beyond the fronts: raiders, blockades, strategic bombing ---

/**
 * The war at sea on a country's trade has no common cap (owner's plan of 30 November 2026, D0): what a country loses
 * follows how much of its imports must come over the sea, the balance of the fleets and its enemies' raiders against its
 * escorts. Germany's imports fell by some 55% in 1915 and to about a fifth of the pre-war by 1918 – the sea shut and
 * what still came in, over its Dutch, Danish and Swiss borders (encyclopedia.1914-1918-online.net, "Naval Blockade of
 * Germany"); Japan's oil from the Indies, 28.5 million barrels expected in 1944, came to under 5 million, and almost none
 * in 1945 (USSBS, Summary Report, Pacific War, 1946).
 *
 * A fleet's command of the sea at or below which it blockades nothing: an even balance leaves the sea open to both.
 */
const OPEN_SEA = 0.5;
/**
 * Raiders that slip past the escorts at the odds of none. The raid is the raiders against the escorts that convoy the
 * trade, and the convoys of 1917 set that balance: from May 1917 ships in convoy lost a tenth of what ships sailing alone
 * did – of 8,894 convoyed in the first three months 27 were lost, against 356 sailing independently (en.wikipedia,
 * "Convoys in World War I"; "Atlantic U-boat campaign of World War I"). The game's 1914 fleets give the Central Powers'
 * 44 submarines against the Entente's escorts and half its capital ships, some 550: 7% of the sea's trade sunk, a twelfth
 * of the nine tenths they would sink unguarded. Beside any real guard the odds are small; they keep a lone boat from
 * sinking a whole unguarded trade – it takes a sixth.
 */
const RAID_ODDS = 5;
/** The most of its output strategic bombing takes from a country a year, and of its arms industry. */
export const BOMB_MAX = 0.03;
const BOMB_INDUSTRY = 6;

/** Each country's enemies in wars being fought. */
function foesOf(state: Pick<GameState, "wars">): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const w of state.wars) {
    if (w.truce) continue;
    for (const [mine, theirs] of [
      [w.attackers, w.defenders],
      [w.defenders, w.attackers],
    ]) {
      for (const t of mine) {
        const set = out.get(t) ?? new Set<string>();
        theirs.forEach((x) => set.add(x));
        out.set(t, set);
      }
    }
  }
  return out;
}

/** Each country's friends in its wars being fought: its co-belligerents. */
function friendsOf(state: Pick<GameState, "wars">): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const w of state.wars) {
    if (w.truce) continue;
    for (const side of [w.attackers, w.defenders]) for (const t of side) side.forEach((x) => (out.get(t) ?? out.set(t, new Set()).get(t)!).add(x));
  }
  return out;
}

/** What the war at sea takes of a country's imports, and its parts, shares 0–1. */
export interface SeaCut {
  /** The share of its imports cut. */
  cut: number;
  /** The share of its trade that must come over the sea: what its neutral neighbours cannot carry by land. */
  sea: number;
  /** The share of the sea's trade its enemies' raiders sink. */
  raid: number;
  /** The share of the sea's trade an enemy fleet that commands the sea stops. */
  blockade: number;
  /** The neutrals by land its trade comes through, as far as that fleet lets them import. */
  through?: string[];
  /** The share of the sea's trade the waters its ports open on let out (engine/seaTrade.ts), where the sea is read. */
  open?: number;
  /**
   * Each neutral it trades through: how far that neutral depends on waters its enemies command, 0–1, and their share of
   * the neutral's suppliers (engine/seaTrade.ts rationNeutrals), where the sea is read.
   */
  rations?: Record<string, { dep: number; lev: number; by: "land" | "sea" }>;
  /** The share of its ports, by their output, that open on waters its enemies do not command, where the sea is read. */
  ports?: number;
  /** The share of its own land beyond the sea, by output, its open waters still reach, where the sea is read and it has any. */
  own?: number;
  /** The share of its trade that comes in direct by land, from its neighbours' own output, where the sea is read. */
  land?: number;
  /** What the neutrals pass on against what it needs from abroad (SPARE), where the sea is read. */
  spare?: number;
}

/** The sea as each country's ports open on it (engine/seaTrade.ts seaOpenings). */
export interface SeaTrade {
  /** The product of the coastal countries not in `out`. */
  world(out: ReadonlySet<string>): number;
  /**
   * The share, 0–1, of the world beyond its enemies – its own land beyond the sea (not joined to `home`) in it, by that
   * land's output – that a course from its ports reaches past waters they command; the countries met; and the share of its
   * own land overseas reached, with the provinces that head each stretch of it reached.
   */
  open(
    tag: string,
    enemies: ReadonlySet<string>,
    side: ReadonlySet<string>,
    ports: readonly string[],
    home?: ReadonlySet<string>,
  ): { open: number; ports: number; met: string[]; own?: number; ownReached: string[] } | undefined;
  /** How far a neutral's sea trade crosses waters a blockading side commands, 0–1, and that side's share of its suppliers. */
  dependence(neutral: string, by: ReadonlySet<string>, blockaded: ReadonlySet<string>): { dep: number; lev: number };
}

/**
 * What a neutral can pass on to a blockaded country, against what the country needs from abroad: its product to the
 * country's people at the world's product per head, so that a blockaded economy that shrinks does not draw more through
 * the same neutral, and a neutral that serves two blockaded countries shares its surplus between them by their people.
 * Fitted, with RATION_MONTHS (engine/seaTrade.ts), on Germany's imports, down 55% in 1915 (en.wikipedia, "Blockade of
 * Germany (1914–1919)"): on the 1914 start, Germany's cut averages 0.55 over 1915 with the neutrals rationed as the blockade
 * goes (0.37 in August 1914, 0.76 by 1 January 1917).
 */
export const SPARE = 2;

/**
 * The war at sea on each country at war: its enemies' submarines against its own and its co-belligerents' escorts, and
 * a blockade by a fleet that commands the sea, on the share of its imports that must come by sea. What its neutral land
 * neighbours can carry – their economies against its own, n / (1 + n) – comes in by land: Germany's trade over the
 * Dutch, Danish and Swiss borders in 1914–18, the Soviet Union's in 1939–41. But a neutral imports over the same sea, and
 * the fleet that commands it rations the neutral to its own needs: the Netherlands Overseas Trust from November 1914,
 * agreements with the northern neutrals and preclusive buying from 1916, until by 1 January 1917 very few supplies
 * reached Germany through the North Sea – where in 1915 Sweden's, Denmark's and Norway's exports to it had made up for
 * the lost American trade (en.wikipedia, "Blockade of Germany (1914–1919)"). So the neutrals carry as much as the
 * blockade leaves them. Its co-belligerents' borders bring nothing the enemy's fleet does not stop already. A country
 * with no coast is not touched.
 *
 * That is the reading without the sea's map. With it (`trade`, engine/seaTrade.ts), the waters its ports open on decide
 * what comes in direct: the trade of the countries a course from its ports reaches past waters its enemies command, and
 * its neighbours' own output by land. What that leaves out, the neutrals pass on – its neutral neighbours by land, and
 * the neutrals its open waters reach, through the ports that open on them – as far as each can spare (SPARE) and the
 * fleet that commands its own waters lets it (GameState.rationed, engine/seaTrade.ts rationNeutrals). The neighbours by
 * land also make up for what the raiders sink.
 */
export function seaCutsOf(state: Pick<GameState, "countries" | "regions" | "wars" | "date"> & Partial<Pick<GameState, "rationed">>, map: Record<string, MapRegion> | null, neighbors?: Record<string, string[]> | null, trade?: SeaTrade): Map<string, SeaCut> {
  const out = new Map<string, SeaCut>();
  const foes = foesOf(state);
  if (!foes.size) return out;
  const friends = friendsOf(state);
  const year = yearOf(state.date);
  const coastal = new Set<string>();
  const across = new Map<string, Set<string>>();
  const partners = new Map<string, Set<string>>();
  const joined = new Map<string, Set<string>>();
  const gdp = (tag: string) => state.countries[tag]?.economy?.gdp ?? 0;
  const heart = new Map<string, { id: string; weight: number }>();
  for (const [id, r] of Object.entries(state.regions)) {
    if (map?.[id]?.coastal) coastal.add(r.controller);
    if (!foes.has(r.controller)) continue;
    const p = map?.[id];
    const weight = (p ? peopleIn(r, p) || 1 : 1) * (p?.inc ?? 1);
    const h = heart.get(r.controller);
    if (!h || weight > h.weight || (weight === h.weight && id < h.id)) heart.set(r.controller, { id, weight });
  }
  // Its land joined to its heart, the province of most output: Germany's Kamerun bordered Spain's Guinea, Britain's
  // Gibraltar Spain, and neither carried a country's trade home.
  for (const [tag, h] of heart) {
    const seen = new Set([h.id]);
    const queue = [h.id];
    const near = new Set<string>();
    const by = new Set<string>();
    while (queue.length) {
      const id = queue.pop()!;
      for (const n of neighbors?.[id] ?? []) {
        const other = state.regions[n]?.controller;
        if (other === tag) {
          if (!seen.has(n)) {
            seen.add(n);
            queue.push(n);
          }
        } else if (other && !foes.get(tag)?.has(other)) {
          by.add(other);
          if (!friends.get(tag)?.has(other)) near.add(other);
        }
      }
    }
    // A neutral by land: a neighbour neither at war with it nor fighting beside it.
    if (near.size) across.set(tag, near);
    partners.set(tag, by);
    joined.set(tag, seen);
  }
  const subs = (tag: string) => {
    const s = state.countries[tag]?.arsenal?.stock.ships;
    return s?.n ? countOf(state.countries[tag]!.arsenal!.stock, "submarine", year) * levelled(s, "ships", year) : 0;
  };
  const escorts = (tag: string) => {
    const s = state.countries[tag]?.arsenal?.stock.ships;
    if (!s?.n) return 0;
    const t = typesOf(s, "ships", year);
    return ((t.escort ?? 0) + 0.5 * (t.capital ?? 0)) * levelled(s, "ships", year);
  };
  const reads: { tag: string; enemies: Set<string>; side: Set<string>; raid: number }[] = [];
  for (const [tag, enemies] of foes) {
    if (map && !coastal.has(tag)) continue;
    // Those who fight its enemies in a war of their own fight the same fleet: the Grand Fleet held Germany's in the North
    // Sea for Japan's trade too, though Japan's war with Germany was its own (en.wikipedia.org/wiki/Japan_during_World_War_I).
    const side = new Set(friends.get(tag) ?? [tag]);
    for (const [t, theirs] of foes) if (t !== tag && !enemies.has(t) && [...theirs].some((e) => enemies.has(e))) side.add(t);
    const raiders = [...enemies].reduce((s, e) => s + subs(e), 0);
    const guard = [...side].reduce((s, f) => s + escorts(f), 0);
    const theirSea = [...enemies].reduce((s, e) => s + seaPower(state, e), 0);
    const ourSea = [...side].reduce((s, f) => s + seaPower(state, f), 0);
    const raid = raiders / (raiders + guard + RAID_ODDS);
    const command = theirSea + ourSea > 0 ? theirSea / (theirSea + ourSea) : 0;
    if (trade) {
      reads.push({ tag, enemies, side, raid });
      continue;
    }
    const blockade = clamp((command - OPEN_SEA) / (1 - OPEN_SEA), 0, 1);
    const own = gdp(tag);
    const through = [...(across.get(tag) ?? [])].sort();
    const land = own > 0 ? (through.reduce((s, t) => s + gdp(t), 0) * (1 - blockade)) / own : 0;
    const sea = 1 / (1 + land);
    const cut = sea * (1 - (1 - raid) * (1 - blockade));
    if (cut >= 0.01) out.set(tag, { cut: round2(cut), sea: round2(sea), raid: round2(raid), blockade: round2(blockade), ...(through.length ? { through } : {}) });
  }
  if (!trade || !map) return out;
  // Where the sea is read (engine/seaTrade.ts), the waters its ports open on decide what comes in direct: from the
  // countries a course reaches past waters its enemies command, and from its neighbours by land. What the fleet stops
  // the neutrals pass on as far as they can spare and their own rationing lets them – those by land, and those over the
  // waters still open, whose cargoes the raiders find too.
  let people = 0;
  for (const [id, r] of Object.entries(state.regions)) people += map[id] ? peopleIn(r, map[id]) : 0;
  const perHead = people > 0 ? Object.keys(state.countries).reduce((s, t) => s + gdp(t), 0) / people : 0;
  const routes = reads.flatMap(({ tag, enemies, side, raid }) => {
    const ports = [...(joined.get(tag) ?? [])].filter((id) => map[id]?.coastal).sort();
    const reading = ports.length ? trade.open(tag, enemies, side, ports, joined.get(tag)) : undefined;
    // No shore on the sea (a lake's, or none joined to its heart): its trade is not the sea's to cut.
    if (!reading) return [];
    const met = new Set(reading.met);
    const world = trade.world(new Set([tag, ...enemies]));
    const { open } = reading;
    const byLand = [...(partners.get(tag) ?? [])].filter((t) => !met.has(t)).reduce((s, t) => s + gdp(t), 0);
    const land = world > 0 ? Math.min(1 - open, byLand / world) : 0;
    const stopped = Math.max(0, 1 - open - land);
    // Its open ports carry what the neutrals over the open waters pass on, up to what they can take; its neutral
    // neighbours by land carry what is still stopped, and what the raiders sink. A share below the cut's own rounding
    // (0.01) brings no neutral in.
    const room = Math.max(0, Math.min(stopped, reading.ports - open));
    const viaLand = stopped + (open + room) * raid >= 0.01 ? [...(across.get(tag) ?? [])] : [];
    const viaSea = room >= 0.01 ? [...met].filter((t) => !side.has(t) && !viaLand.includes(t)) : [];
    const need = [...(joined.get(tag) ?? [])].reduce((s, id) => s + (map[id] ? peopleIn(state.regions[id], map[id]) : 0), 0) * perHead;
    return [{ tag, enemies, side, raid, open, ports: reading.ports, own: reading.own, land, stopped, room, viaLand: viaLand.sort(), viaSea: viaSea.sort(), need }];
  });
  // A neutral's surplus is one: shared among the blockaded countries it serves by what each needs.
  const served = new Map<string, number>();
  for (const r of routes) for (const n of [...r.viaLand, ...r.viaSea]) served.set(n, (served.get(n) ?? 0) + r.need);
  for (const { tag, enemies, side, raid, open, ports, own, land, stopped, room, viaLand, viaSea, need } of routes) {
    const rations: Record<string, { dep: number; lev: number; by: "land" | "sea" }> = {};
    const passed = (via: string[], by: "land" | "sea") => {
      let spare = 0;
      for (const n of via) {
        rations[n] = { ...trade.dependence(n, enemies, side), by };
        spare += SPARE * gdp(n) * (1 - (state.rationed?.[n] ?? 0)) * (need / (served.get(n) ?? need));
      }
      return need > 0 ? spare / need : 0;
    };
    const bySea = passed(viaSea, "sea");
    const byLand = passed(viaLand, "land");
    const fromSea = (room * bySea) / (1 + bySea);
    const cut = (stopped - fromSea + (open + fromSea) * raid) / (1 + byLand);
    const through = [...viaLand, ...viaSea].sort();
    if (cut >= 0.01 || through.length) {
      out.set(tag, {
        cut: round2(cut),
        sea: round2(1 / (1 + byLand)),
        raid: round2(raid),
        blockade: round2(1 - open),
        open: round2(open),
        ports: round2(ports),
        ...(own !== undefined ? { own: round2(own) } : {}),
        land: Math.round(land * 1000) / 1000,
        spare: Math.round((bySea + byLand) * 10000) / 10000,
        ...(through.length ? { through, rations } : {}),
      });
    }
  }
  return out;
}

/** The share of its imports each country at war loses to the enemy at sea (seaCutsOf). */
export function seaCuts(state: Pick<GameState, "countries" | "regions" | "wars" | "date"> & Partial<Pick<GameState, "rationed">>, map: Record<string, MapRegion> | null, neighbors?: Record<string, string[]> | null, trade?: SeaTrade): Map<string, number> {
  return new Map([...seaCutsOf(state, map, neighbors, trade)].map(([tag, c]) => [tag, c.cut] as const));
}

/**
 * The share of its output strategic bombing takes from each country at war
 * a year: its enemies' strategic bombers, by their level, against its
 * fighters and air defence, and against the size of the country (a
 * hundred bombers are nothing over a great power). Small and bounded:
 * BOMB_MAX a year at most.
 */
export function bombing(state: Pick<GameState, "countries" | "wars" | "date">, people?: Map<string, { people: number }>): Map<string, number> {
  const out = new Map<string, number>();
  const foes = foesOf(state);
  if (!foes.size) return out;
  const year = yearOf(state.date);
  const bombers = (tag: string) => {
    const s = state.countries[tag]?.arsenal?.stock;
    return s?.aircraft?.n ? countOf(s, "bomber", year) * levelled(s.aircraft, "aircraft", year, 1.6) : 0;
  };
  const shield = (tag: string) => {
    const s = state.countries[tag]?.arsenal?.stock;
    if (!s) return 0;
    const fighters = s.aircraft?.n ? countOf(s, "fighter", year) * levelled(s.aircraft, "aircraft", year, 1.6) : 0;
    const guns = s.airDefence?.n ? s.airDefence.n * 0.15 * 2 ** (levelOf(s.airDefence, "airDefence", year, 2) - 2) : 0;
    return fighters + guns;
  };
  for (const [tag, enemies] of foes) {
    const b = [...enemies].reduce((s, e) => s + bombers(e), 0);
    if (b < 1) continue;
    // Millions of people: the country's own where known, else about fifty times its army.
    const size = Math.max(1, people?.get(tag)?.people ?? 50 * (state.countries[tag]?.economy?.troops ?? 0)) / 1000;
    const damage = BOMB_MAX * (b / (b + 0.5 * shield(tag) + 10)) * Math.min(1, b / (5 * size));
    if (damage >= 0.0005) out.set(tag, Math.round(damage * 10000) / 10000);
  }
  return out;
}

/** Import cuts from two causes (sanctions, the war at sea): the larger counts. */
export function mergeCuts(a: Map<string, number>, b: Map<string, number>): Map<string, number> {
  const out = new Map(a);
  for (const [tag, cut] of b) out.set(tag, Math.max(out.get(tag) ?? 0, cut));
  return out;
}

/** What strategic bombing leaves of a country's arms industry: the bombing's share of output, several times over, at most a fifth. */
export const industryLeft = (damage: number) => Math.max(0.8, 1 - BOMB_INDUSTRY * damage);

// --- Orders: what the player told industry to build ---

/** The most of the arms money the player's orders take first, and the most orders kept. */
export const ORDER_SHARE = 0.4;
export const MAX_ORDERS = 4;

// --- The delivery time of an order ---

/** The rows of the delivery-time table: a ship is read by its sort, anything else by its kind. */
type LeadRow = "rifles" | "tanks" | "aircraft" | "capital" | "escorts" | "submarines" | "artillery" | "airDefence" | "drones";
type Lead = [lowest: number, highest: number, middle: number];

/**
 * Years from an order to its full delivery, by kind of weapon and by era (before 1945, 1945–1990, from 1991): the lowest, the
 * highest and the usual. A judgement drawn from published schedules, not a measurement; the anchors and their sources are in
 * the arms-order table of the task's notes (side-session-notes/arms-lead-bounds-table.md):
 * - rifles: the M1 carbine, contract Nov 1941, Winchester's first deliveries Oct 1942, 3.1 million made by the start of 1944;
 * - tanks: the Mark I, ordered 12 Feb 1916, in service Aug 1916; the Leopard 2A8, ordered by Germany May 2023, first delivery 2027;
 * - aircraft: Willow Run, production begun Nov 1941, the first B-24 about Sep 1942; the Rafale for India, ordered Sep 2016, first arrived Jul 2020;
 * - capital ships: the Essex, about 20 months (1941–42); the Nimitz class 7–8 years and the Ford class 10–11 (CBO); the Ford, keel to commissioning 7 years 8 months;
 * - escorts: Fletcher-class destroyers 9–18 months, a record of 170 days; Liberty ships 39 days on average by Dec 1943 (US Maritime Administration);
 * - submarines: the Gato class 6–15 months; the Virginia class contracted at 84 months, later 60 (CRS);
 * - artillery: CAESAR for Estonia, ordered Jun 2024, six delivered Jan 2025; air defence: Patriot for Poland, ordered Mar 2018, the first
 *   battery planned for the end of 2022; drones: the TB2 for Poland, ordered May 2021, six delivered Oct 2022, all 24 by May 2024.
 * Without an anchor of its own (escorts, submarines and artillery after 1945, air defence and drones before the 1990s, and the
 * 1945–1990 middle of tanks and aircraft) a row is interpolated or by analogy with the kind next to it: an estimate.
 */
const LEAD: Record<LeadRow, [Lead, Lead, Lead]> = {
  rifles: [[0.5, 2, 1], [0.5, 2, 1], [0.5, 2, 1]],
  tanks: [[0.4, 2, 0.8], [1, 4, 2], [2, 7, 4]],
  aircraft: [[0.8, 3, 1.5], [1.5, 5, 3], [2.5, 8, 4]],
  capital: [[1.5, 5, 2.5], [4, 9, 6], [6, 12, 8]],
  escorts: [[0.5, 2, 1], [1.5, 6, 3], [3, 8, 5]],
  submarines: [[0.5, 2, 1], [2, 7, 4], [4, 9, 6]],
  artillery: [[0.4, 2, 1], [0.6, 3, 1.5], [0.5, 4, 1.5]],
  airDefence: [[0.4, 2, 1], [1, 4, 2], [2, 7, 4.5]],
  drones: [[1, 5, 2.5], [1, 5, 2.5], [1, 4, 2]],
};

const LEAD_ROW: Partial<Record<ArmsType | WeaponKind, LeadRow>> = { capital: "capital", escort: "escorts", landing: "escorts", ships: "escorts", submarine: "submarines" };

/** The delivery time an order of this type or kind can have in a year, years: the lowest, the highest and the usual. */
export function leadRange(target: ArmsType | WeaponKind, year: number): { lo: number; hi: number; mid: number } {
  const [lo, hi, mid] = LEAD[LEAD_ROW[target] ?? (orderKind(target) as LeadRow)][year < 1945 ? 0 : year < 1991 ? 1 : 2];
  return { lo, hi, mid };
}

/**
 * How long an order stands past its delivery time before it lapses: half as long again, and a quarter of a year at least.
 * Published schedules slip: the Leopard 2A8's first delivery planned for 2025 came in 2027 (the time doubled), the Rafale for
 * India took 46 months against 44 planned (+5%), the Ford class carrier 7.7 years against the class's 10–11 in CBO's schedule.
 * The 1.5 and the quarter-year are a judgement from these three slips, not a figure from a source.
 */
export const lapseAfter = (lead: number): number => Math.max(lead * 1.5, lead + 0.25);

const YEAR_MS = 365.25 * 86400000;

/** An order's delivery time, years: the one it was given, else the usual of its kind in the year it was placed (a save from before orders had one). */
export const leadOf = (o: Pick<ArmsOrder, "type" | "lead" | "since">): number => o.lead ?? leadRange(o.type, yearOf(o.since)).mid;

/** Years an order has stood on a date. */
export const orderAge = (o: Pick<ArmsOrder, "since">, date: string): number => (Date.parse(date) - Date.parse(o.since)) / YEAR_MS;

/** The day an order is due: when it was given, and its delivery time. */
export const orderDue = (o: Pick<ArmsOrder, "type" | "lead" | "since">): string => new Date(Date.parse(o.since) + leadOf(o) * YEAR_MS).toISOString().slice(0, 10);

/** The type or kind an order names, read from a word the game master wrote: a type, a kind, or a common name of one. */
export function orderTarget(word: string): ArmsType | WeaponKind | null {
  const w = word.trim().toLowerCase().replace(/[\s_-]+/g, "");
  const names: Record<string, ArmsType | WeaponKind> = {
    fighter: "fighter", fighters: "fighter",
    attack: "attack", attackaircraft: "attack", tacticalbomber: "attack", tacticalbombers: "attack", strikeaircraft: "attack",
    bomber: "bomber", bombers: "bomber", strategicbomber: "bomber", strategicbombers: "bomber",
    transport: "transport", transports: "transport", transportaircraft: "transport",
    capital: "capital", capitalships: "capital", carrier: "capital", carriers: "capital", battleship: "capital", battleships: "capital", cruiser: "capital", cruisers: "capital",
    escort: "escort", escorts: "escort", destroyer: "escort", destroyers: "escort", frigate: "escort", frigates: "escort", corvette: "escort", corvettes: "escort",
    submarine: "submarine", submarines: "submarine", sub: "submarine", subs: "submarine",
    landing: "landing", landingships: "landing", landingship: "landing", landingcraft: "landing", troopships: "landing", amphibious: "landing",
    light: "light", lighttanks: "light", medium: "medium", mediumtanks: "medium", heavy: "heavy", heavytanks: "heavy",
    mbt: "mbt", mainbattletanks: "mbt", mainbattletank: "mbt",
    ifv: "ifv", ifvs: "ifv", infantryfightingvehicles: "ifv", apc: "ifv", apcs: "ifv",
    rifles: "rifles", artillery: "artillery", guns: "artillery", tanks: "tanks", tank: "tanks", aircraft: "aircraft", planes: "aircraft",
    ships: "ships", warships: "ships", navy: "ships", airdefence: "airDefence", airdefense: "airDefence", sams: "airDefence", drones: "drones", drone: "drones",
  };
  return names[w] ?? null;
}

/** The kind an order's type belongs to. */
export const orderKind = (target: ArmsType | WeaponKind): WeaponKind => (target in TYPE_KIND ? TYPE_KIND[target as ArmsType] : (target as WeaponKind));

/** Orders still standing on a date: not filled, not lapsed (an order lapses when its delivery time and the margin past it are up). */
export const standingOrders = (orders: ArmsOrder[] | undefined, date: string): ArmsOrder[] =>
  (orders ?? []).filter((o) => o.built < o.n && orderAge(o, date) < lapseAfter(leadOf(o)));

/** What one unit of a type costs against the kind's average unit of the era's mix. */
export function relativeCost(type: ArmsType, year: number): number {
  const kind = TYPE_KIND[type];
  if (type === SUPPORT[kind]) return INFO[type].cost;
  return INFO[type].cost / mixNorm(kind, year, (i) => i.cost);
}

/** A stock's types after a loss of `lost` units, split by how exposed each type is; returns the new types and what each lost. */
export function takeFromTypes(types: Partial<Record<ArmsType, number>>, lost: number): { types: Partial<Record<ArmsType, number>>; lost: Partial<Record<ArmsType, number>> } {
  const total = sumOf(types);
  if (lost <= 0 || total <= 0) return { types: { ...types }, lost: {} };
  if (lost >= total) return { types: {}, lost: { ...types } };
  const weights = (Object.entries(types) as [ArmsType, number][]).map(([t, n]) => [t, n * INFO[t].exposure] as const);
  const sum = weights.reduce((s, [, w]) => s + w, 0);
  const out: Partial<Record<ArmsType, number>> = {};
  const gone: Partial<Record<ArmsType, number>> = {};
  let left = lost;
  // Most exposed first, so a rounding never takes more of a type than it has.
  for (const [t, w] of [...weights].sort((a, b) => b[1] - a[1])) {
    const n = types[t] ?? 0;
    const take = Math.min(n, left, (lost * w) / sum);
    gone[t] = take;
    left -= take;
  }
  // What the shares could not take (a type ran out) comes from the rest, in proportion.
  if (left > 1e-9) {
    for (const [t] of weights) {
      const room = (types[t] ?? 0) - (gone[t] ?? 0);
      const take = Math.min(room, left);
      gone[t] = (gone[t] ?? 0) + take;
      left -= take;
      if (left <= 1e-9) break;
    }
  }
  for (const [t, n] of Object.entries(types) as [ArmsType, number][]) {
    const kept = n - (gone[t] ?? 0);
    if (kept > 1e-9) out[t] = kept;
  }
  return { types: out, lost: gone };
}

/**
 * A stock's types after a loss: first what the game master named by type
 * (scaled to the loss the engine kept, each within what the type has), the
 * rest by how exposed each type is.
 */
export function loseTypes(types: Partial<Record<ArmsType, number>>, lost: number, named?: Partial<Record<ArmsType, number>>): { types: Partial<Record<ArmsType, number>>; lost: Partial<Record<ArmsType, number>> } {
  const asked = named ? sumOf(named) : 0;
  if (!asked || lost <= 0) return takeFromTypes(types, lost);
  const k = Math.min(1, lost / asked);
  const left = { ...types };
  const gone: Partial<Record<ArmsType, number>> = {};
  let rest = lost;
  for (const [t, n] of Object.entries(named!) as [ArmsType, number][]) {
    const take = Math.min(left[t] ?? 0, n * k, rest);
    if (take <= 0) continue;
    gone[t] = take;
    left[t] = (left[t] ?? 0) - take;
    rest -= take;
  }
  const after = takeFromTypes(left, rest);
  return { types: after.types, lost: addTypes(gone, after.lost) };
}

/** Types rounded to whole units, adding up to the rounded total (or to `whole`, a total already rounded, keeping their shares). */
export function roundTypes(types: Partial<Record<ArmsType, number>>, whole?: number): Partial<Record<ArmsType, number>> {
  const total = sumOf(types);
  if (total <= 0) return {};
  const shares = Object.fromEntries((Object.entries(types) as [ArmsType, number][]).map(([t, n]) => [t, n / total])) as Partial<Record<ArmsType, number>>;
  return apportion(whole ?? total, shares);
}

/** Two sets of types added together. */
export function addTypes(a: Partial<Record<ArmsType, number>>, b: Partial<Record<ArmsType, number>>): Partial<Record<ArmsType, number>> {
  const out = { ...a };
  for (const [t, n] of Object.entries(b) as [ArmsType, number][]) if (n) out[t] = (out[t] ?? 0) + n;
  return out;
}

/** A set of types scaled to a new total, keeping their shares. */
export function scaleTypes(types: Partial<Record<ArmsType, number>>, total: number): Partial<Record<ArmsType, number>> {
  const sum = sumOf(types);
  if (sum <= 0 || total <= 0) return {};
  return Object.fromEntries((Object.entries(types) as [ArmsType, number][]).map(([t, n]) => [t, (n * total) / sum])) as Partial<Record<ArmsType, number>>;
}

export const typesTotal = sumOf;

/**
 * Types for a save from before them (save step 37): each country's aircraft,
 * ships and tanks split by its mix (the great powers' own on the save's
 * start date, else the era's at the save's date, adjusted for the size of
 * the force), with the support types – transport aircraft, landing ships,
 * fighting vehicles – added on top at the era's ratio, as a new game has
 * them.
 */
export function splitArsenals<T extends Pick<GameState, "countries" | "date"> & Partial<Pick<GameState, "scenarioId">>>(state: T): T {
  const year = yearOf(state.date);
  let countries: GameState["countries"] | null = null;
  for (const [tag, c] of Object.entries(state.countries)) {
    const stock = c.arsenal?.stock;
    if (!stock) continue;
    let next = stock;
    for (const kind of TYPED_KINDS) {
      const s = stock[kind];
      if (!s?.n || (s.types && Object.keys(s.types).length)) continue;
      const types = splitByMix(kind, s.n, startMix(state.scenarioId, tag, kind, s.n, year));
      next = { ...next, [kind]: { ...s, n: sumOf(types), types } };
    }
    if (next === stock) continue;
    countries ??= { ...state.countries };
    countries[tag] = { ...c, arsenal: { ...c.arsenal!, stock: next } };
  }
  return countries ? ({ ...state, countries } as T) : state;
}
