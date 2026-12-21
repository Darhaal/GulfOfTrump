import { landOf } from "./energy";
import { clamp, round2 as round } from "./num";
import type { AppliedChange, Economy, GameState, MapRegion, ScenarioId } from "./types";

/**
 * How much of its wealth a country puts into research against its era's usual: its research effort, 1 at the era's
 * typical intensity. The pools (engine/economy.ts RESEARCH_POOL) and the era's norm (engine/research.ts RESEARCH_NORM)
 * keep history's pace at the usual budget; the effort scales a country's pool from them, so a country that really spent
 * more of its GDP on research than its era's usual moves faster, and a poorer one slower. The measure is the nation's
 * whole R&D, the business labs' with the state's (Bell Labs and Siemens then, Samsung and Toyota now): the game's research
 * is a country's technical progress. The bomb's, the rockets' and the joint projects' money keeps the calibrated pool,
 * without the effort: those programmes were funded by their own share of the state's budget, not by the nation's R&D
 * intensity – China had the bomb in 1964 and Pakistan in 1998 with little R&D – and their history's dates are what the
 * atom's and space's calibration keeps (engine/space.ts researchPool, engine/research.ts researchMoney's `strategic`).
 */

/**
 * The nation's R&D in an era, % of GDP: the median of the powers, the denominator of a country's effort.
 * - 1940: the US's industry and government research $309 million (V. Bush, "Science, the Endless Frontier", 1945,
 *   https://www.govinfo.gov/content/pkg/GOVPUB-PR32_400-e7966ee70a4f7b47f862431c9776f727/html/GOVPUB-PR32_400-e7966ee70a4f7b47f862431c9776f727.htm),
 *   about 0.3% of a GDP of about $100 billion; the rearming powers spent more – the 1939 figure is an estimate above it.
 * - 1964: the US 2.78% (federal R&D 1.86% of GDP and 67% of the nation's, NSF, NCSES 25-334,
 *   https://ncses.nsf.gov/pubs/nsf25334); the other powers lower – the era's 1.6 is an estimate below it.
 * - 2022: 2.35% the median of the US, China, Japan, Germany, Korea, the UK, France, Taiwan, Russia, Italy, Turkey, Canada,
 *   Spain and the Netherlands (NSF, Science and Engineering Indicators 2024, table RD-4, GERD to GDP in 2021,
 *   https://ncses.nsf.gov/pubs/nsb20246/table/RD-4).
 * - 1914, 1933, 1950, 1957, 1973, 1979, 1991, 1999 and 2014 are estimates between them: the OECD MSTI series that would
 *   give them has not been read.
 */
export const RESEARCH_TYPICAL: Record<ScenarioId, number> = {
  "1914": 0.1,
  "1933": 0.25,
  "1939": 0.4,
  "1950": 0.9,
  "1957": 1.3,
  "1964": 1.6,
  "1973": 1.8,
  "1979": 1.8,
  "1991": 2.1,
  "1999": 2.1,
  "2014": 2.2,
  "2022": 2.35,
};

/**
 * The nation's R&D of the countries whose figure has been read, % of GDP on (or next to) the start date; every other
 * country's effort is derived from its income (startingEffort).
 * - 1939: the US 0.3 (Bush, 1940, above).
 * - 1964: the US 2.78 (NSF 25-334, above).
 * - The USSR 1950–1979: its R&D's share of GNP in the start's year, 1.6 (1950), 2.0 (1957), 3.0 (1964), 3.4 (1973) and
 *   3.5 (1979), in 1970 factor-cost prices (CIA, "USSR: Measures of Economic Growth and Development, 1950–80", Joint
 *   Economic Committee 1982, table A-11, https://www.cia.gov/readingroom/document/05210421; 2.7 for 1970 in established
 *   prices, table 10). Its 1991 is derived: the series ends in 1980.
 * - 2022: the US 3.43 (NSF 25-334); the others GERD to GDP in 2021 (NSF table RD-4, above).
 */
const RESEARCH_SPENT: Partial<Record<ScenarioId, Record<string, number>>> = {
  "1939": { usa: 0.3 },
  "1950": { ussr: 1.6 },
  "1957": { ussr: 2.0 },
  "1964": { usa: 2.78, ussr: 3.0 },
  "1973": { ussr: 3.4 },
  "1979": { ussr: 3.5 },
  "2022": {
    usa: 3.43,
    china: 2.43,
    japan: 3.3,
    germany: 3.13,
    "south-korea": 4.93,
    uk: 2.91,
    france: 2.22,
    taiwan: 3.77,
    russia: 1.1,
    italy: 1.45,
    turkey: 1.4,
    canada: 1.7,
    spain: 1.43,
    netherlands: 2.27,
  },
};

/**
 * The bounds of a country's effort: the same as researchMoney's bounds on the pace (engine/research.ts), so every unit of
 * effort the engine allows buys pace.
 */
export const EFFORT_BOUNDS = [1 / 3, 2] as const;
/**
 * How far an order moves the effort in a year, pro rata to the turn: the fastest ramps on record – US federal R&D from about
 * 1.2% to 1.86% of GDP in 1957–1964 after Sputnik (NSF 25-334), Korea's and China's climbs of the 1980s–2000s and
 * 2000–2020 – each about a tenth of the era's usual a year (an estimate from them).
 */
export const EFFORT_RATE = 0.1;

/** A country's effort, 1 when its economy has none (a save from before efforts, or a country without a figure). */
export const researchEffortOf = (e: Pick<Economy, "researchEffort"> | undefined): number => clamp(e?.researchEffort ?? 1, EFFORT_BOUNDS[0], EFFORT_BOUNDS[1]);

/** What the country puts into research this year, % of GDP, on the real scale of its era. */
export const researchShare = (scenarioId: ScenarioId, e: Pick<Economy, "researchEffort"> | undefined): number => researchEffortOf(e) * RESEARCH_TYPICAL[scenarioId];

/**
 * A country's effort on the start date: its read figure against its era's typical, or, without one, from its income – a
 * country twice the world's GDP a head at the era's usual, every halving below it a fifth less (an estimate: research
 * money follows wealth, and the powers the typical is drawn from are about twice the world's income).
 */
export function startingEffort(scenarioId: ScenarioId, tag: string, incomeRatio: number): number {
  const spent = RESEARCH_SPENT[scenarioId]?.[tag];
  const raw = spent !== undefined ? spent / RESEARCH_TYPICAL[scenarioId] : 1 + 0.2 * Math.log2(Math.max(0.01, incomeRatio) / 2);
  return round(clamp(raw, EFFORT_BOUNDS[0], EFFORT_BOUNDS[1]));
}

/** Every country's effort on the start date, from its figure or its income (GDP a head against the world's, from the map). */
export function seedEffort<S extends Pick<GameState, "countries" | "regions" | "scenarioId">>(state: S, map: Record<string, MapRegion>): S {
  const lands = landOf(state, map);
  let gdp = 0;
  let people = 0;
  for (const c of Object.values(state.countries)) {
    if (!c.economy || c.dormant) continue;
    gdp += c.economy.gdp;
    people += lands.get(c.tag)?.people ?? 0;
  }
  const countries = { ...state.countries };
  for (const c of Object.values(state.countries)) {
    if (!c.economy) continue;
    const own = lands.get(c.tag)?.people ?? 0;
    const income = own && gdp && people ? c.economy.gdp / own / (gdp / people) : 1;
    countries[c.tag] = { ...c, economy: { ...c.economy, researchEffort: startingEffort(state.scenarioId, c.tag, income) } };
  }
  return { ...state, countries };
}

/**
 * The effort the player's orders asked for, moved toward it by at most EFFORT_RATE a year of the turn and kept within
 * EFFORT_BOUNDS; undefined when nothing changes.
 */
export function sanitizeEffort(state: Pick<GameState, "countries" | "player">, wanted: number | undefined, years: number): number | undefined {
  const e = state.countries[state.player]?.economy;
  if (!e || wanted === undefined || !Number.isFinite(wanted)) return undefined;
  const now = researchEffortOf(e);
  const step = EFFORT_RATE * Math.max(0, years);
  const next = round(clamp(clamp(wanted, now - step, now + step), EFFORT_BOUNDS[0], EFFORT_BOUNDS[1]));
  return Math.abs(next - now) >= 0.005 ? next : undefined;
}

/** The player's effort set as the sanitised outcome gives it. */
export function applyEffort(next: GameState, effort: number | undefined, applied: AppliedChange[]): void {
  const e = next.countries[next.player]?.economy;
  if (!e || effort === undefined) return;
  const was = researchEffortOf(e);
  next.countries[next.player] = { ...next.countries[next.player], economy: { ...e, researchEffort: effort } };
  applied.push({ kind: "research", project: "effort", change: "effort", effort, shift: round(effort - was) });
}
