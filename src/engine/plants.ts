/**
 * What a country's own plants can make of arms: read off its home income and heavy industry, kept apart from
 * engine/arsenal.ts so the arsenal does not import society's and industry's chain (the caller passes it in).
 */
import { industryOf } from "./industry";
import { homeIncomesOf, incomesOf } from "./society";
import type { OwnArms } from "./arsenal";
import type { MapRegion } from "./types";

/**
 * How a country's own plants grow with its income: industry's share of output as income per head to this power. Bairoch's
 * per-head industrialisation (UK 1900 = 100) puts China at 3 and Japan at 20 in 1913 (P. Bairoch, "International
 * Industrialization Levels from 1750 to 1980", Journal of European Economic History 11, 1982, as McKay's A History of
 * Western Society gives it, its table 20.1); against the engine's 1914 home incomes, 625 and 1297, industry per head goes
 * as income^2.6, its share of output as income^1.6.
 */
const OWN_POWER = 1.6;
/**
 * The share of output its plants can turn into arms a year at an income of $1,000 a head with all its industry heavy: a
 * fit, set where Japan's arms money of 1939, at war with China – some 11% of its GDP at its home income (2439) and heavy
 * share (34%) – meets its bound. That Japan was then held by its plants and materials is sourced, its level is not: its
 * Materials Mobilization Plan for 1939–40 restricted over 200 commodities in ordinary manufacturing for the munitions
 * industries (International Labour Review, 1940–41), allocations to private industry were cut to meet the army's demand
 * under the exchange controls of 1937 (Kyoto University Economic Review), and the Production Capacity Expansion Plan of
 * January 1939 fell short of its output targets (T. Okazaki, CIRJE discussion paper), each as a search gives it. A named
 * miss: China's arsenals, at 566 a head,
 * come to some 115,000 rifles a year against the 50–75,000 their makes sum to (Hanyang 88: 207,164 at the 21st Arsenal,
 * 1939–44; the Chiang Kai-shek rifle, some 360,000 in 1935–45; Taiyuan, some 800 a month – en.wikipedia.org, each), some
 * 90,000 on the count of a million Chiang Kai-shek rifles: its plants made each at a far higher cost than Japan's, which
 * the share of output does not carry.
 */
const OWN_ARMS = 0.078;

/**
 * The arms its own plants can make a year: GDP times industry's share at its home income (OWN_POWER), its heavy share
 * (engine/industry.ts), the share of that it turns into arms (OWN_ARMS) and the civilian plants it has turned to arms at
 * war (Arsenal.converted). Null where its home income or industry is
 * not known: its money is then not held.
 */
export function ownArms(state: PlantsState, map: Record<string, MapRegion>, tag: string): OwnArms | null {
  return plantsOf(state, map)(tag);
}

type PlantsState = Parameters<typeof industryOf>[0] & Parameters<typeof homeIncomesOf>[0];

/** The lightest heavy share industry reads (engine/industry.ts industryOf clamps it to 5–95). */
const HEAVY_LEAST = 5;

/**
 * What each country's own plants can make (ownArms), its home incomes read once. Given the money it would spend, a country
 * whose plants make more than that even at the lightest heavy share has its bound at that share, its industry not read:
 * the bound then holds nothing back.
 */
export function plantsOf(state: PlantsState, map: Record<string, MapRegion>): (tag: string, money?: number) => OwnArms | null {
  const incomes = homeIncomesOf(state, map);
  // Each country's income per head, which sets its heavy industry's share (industryOf): its land read once for all.
  const real = incomesOf(state, map);
  return (tag, money) => {
    const e = state.countries[tag]?.economy;
    const income = incomes.get(tag);
    if (!e || income === undefined) return null;
    const converted = Math.max(1, state.countries[tag]?.arsenal?.converted ?? 1);
    const full = e.gdp * OWN_ARMS * (income / 1000) ** OWN_POWER * converted;
    if (money !== undefined && (full * HEAVY_LEAST) / 100 >= money) return { cap: (full * HEAVY_LEAST) / 100, income };
    const industry = industryOf(state, map, tag, real(tag));
    return industry ? { cap: (full * industry.heavy) / 100, income } : null;
  };
}
