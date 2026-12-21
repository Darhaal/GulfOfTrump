import type { ScenarioId } from "../types";

/**
 * An army's command and doctrine at a date's start where sources weigh it (engine/command.ts): its fighting worth man for
 * man against a competent conscript army of its day, 1 – Trevor Dupuy's combat effectiveness value (CEV), a multiplier on
 * combat power: a side at 2 attacking at even odds fights as one attacking at two to one. A CEV is measured between armies
 * that fought each other, and disputed; each level is one point inside its range, the range and its source beside it, and
 * where the source gives only the ratio between two armies, how it is split between them is marked [est.]. Every other
 * army's level comes from its state (engine/command.ts commandBase), and from the start every army's moves by itself:
 * purges, war, reform and peace.
 */
export interface CommandSeed {
  level: number;
  low: number;
  high: number;
  source: string;
}

const GENIUS =
  "Dupuy, A Genius for War (1977): the German army some 20% better man for man than the British and French in 1914-18, about 30% at Salerno (1943) and 20% by mid-1944, the French and British about equal – the German General Staff's doing, not anything German";
const FRIESER =
  "Frieser, The Blitzkrieg Legend (1995): 1940 was won by German operational and tactical excellence against French operational ineptitude, with the two armies' numbers and machines about even";
const SOVIET =
  "Dupuy's German CEV against the Red Army about 2 (Numbers, Predictions and War, 1979); Lawrence, War by Numbers (2017), p. 44: German casualty effectiveness about four times the Soviets'; Glantz, Stumbling Colossus (1998): the Red Army of 1941 poorly trained, equipped and organised, its leadership decimated by the purges";
const KNOX = "Knox, Hitler's Italian Allies (2000): Italy's army in 1940-43 short of trained officers and NCOs, of doctrine and of the industry behind them [est. against the British at 1]";
const WINTER =
  "Winter War, 1939-40: some 126,000 Soviet dead to some 25,000 Finnish (en.wikipedia.org/wiki/Winter_War) – about five to one against the Red Army at 0.4-0.6, for Finland 1.0-1.3 [est.]";
const BATTLE_FOR_CHINA =
  "Peattie, Drea & van de Ven (eds.), The Battle for China (2011): Shanghai in 1937 and Wuhan in 1938 cost China three to five men to each Japanese; the Nationalist divisions under strength, short of artillery and of trained officers, the best of them lost in 1937 [est. against Japan's at 1]";
const DREA =
  "Drea, Japan's Imperial Army (2009): an infantry army schooled in close combat and night attack, strong in junior leaders and weak in armour and supply – beaten at Khalkhin Gol by Zhukov's tanks [est. against a competent conscript army at 1]";
const POLISH =
  "Zaloga & Madej, The Polish Campaign 1939 (1985): a well-trained infantry army short of tanks, aircraft and radios, its command rigid once the front broke [est. against a competent conscript army at 1]";
const UKRAINE =
  "RUSI: Watling & Reynolds, Operation Z (Apr 2022), and Zabrodskyi, Watling, Danylyuk & Reynolds, Preliminary Lessons in Conventional Warfighting from Russia's Invasion of Ukraine (Nov 2022): a Russian army short of NCOs and of combined arms, its first plan failing; a Ukrainian army hardened by eight years in Donbas and NATO training since 2015 [est. against a competent conscript army at 1]";
const ELUSIVE =
  "Dupuy, Elusive Victory (1978), p. 598: Israel's average CEV against Egypt 1.75 in 1967 and 1.98 in 1973 (dupuyinstitute.org, 3 Dec 2019); the split between the two [est.]";

/** By date: the armies whose start sources weigh. */
export const COMMAND_SEEDS: Partial<Record<ScenarioId, Record<string, CommandSeed>>> = {
  "1914": {
    germany: { level: 1.2, low: 1.15, high: 1.3, source: GENIUS },
    france: { level: 1, low: 0.95, high: 1.05, source: GENIUS },
    uk: { level: 1, low: 0.95, high: 1.05, source: GENIUS },
  },
  "1933": {
    // The Reichswehr kept the General Staff's schooling, its army of 100,000 a cadre of leaders.
    germany: { level: 1.2, low: 1.1, high: 1.3, source: GENIUS },
  },
  "1939": {
    germany: { level: 1.35, low: 1.2, high: 1.5, source: `${GENIUS}; ${FRIESER}` },
    france: { level: 0.9, low: 0.85, high: 1, source: `${GENIUS}; ${FRIESER}` },
    uk: { level: 1, low: 0.95, high: 1.05, source: GENIUS },
    ussr: { level: 0.5, low: 0.4, high: 0.6, source: SOVIET },
    italy: { level: 0.7, low: 0.6, high: 0.8, source: KNOX },
    finland: { level: 1.1, low: 1, high: 1.3, source: WINTER },
    japan: { level: 1, low: 0.9, high: 1.1, source: DREA },
    china: { level: 0.5, low: 0.4, high: 0.6, source: BATTLE_FOR_CHINA },
    poland: { level: 0.8, low: 0.7, high: 0.9, source: POLISH },
  },
  // 1956's and 1967's armies: the ratio of 1967.
  "1957": {
    israel: { level: 1.05, low: 1, high: 1.1, source: ELUSIVE },
    egypt: { level: 0.6, low: 0.55, high: 0.65, source: ELUSIVE },
  },
  "1964": {
    israel: { level: 1.05, low: 1, high: 1.1, source: ELUSIVE },
    egypt: { level: 0.6, low: 0.55, high: 0.65, source: ELUSIVE },
  },
  "1973": {
    israel: { level: 1.15, low: 1.1, high: 1.2, source: ELUSIVE },
    egypt: { level: 0.58, low: 0.55, high: 0.62, source: ELUSIVE },
  },
  "2022": {
    russia: { level: 0.8, low: 0.7, high: 0.9, source: UKRAINE },
    ukraine: { level: 0.9, low: 0.8, high: 1, source: UKRAINE },
  },
};
