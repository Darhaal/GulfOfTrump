import { addYears, yearsBetween } from "./abroad";
import { yearOf } from "./calendar";
import { clamp, round1, round2 } from "./num";
import type { Alliance, Localized, WeaponKind } from "./types";

/*
 * Treaty terms the engine bounds and the game master proposes inside (owner, 29 November 2026: no fixed, unverified
 * figures): how long a trade agreement binds, and what a demilitarisation leaves a beaten country and for how long.
 * Each bound says where it comes from; where the game master gives no figure, the default follows the parties' state.
 */

// --- Trade agreements ---

/**
 * The shortest term, years: an agreement past its term ends on not more than six months' notice (Reciprocal Trade
 * Agreements Act 1934, §350(b), 19 U.S.C. 1352).
 */
export const TRADE_YEARS_MIN = 0.5;

/**
 * The longest term a trade agreement signed in a year binds for, years:
 * - to 1918, 12: the commercial treaties of 1892 between Germany, Austria-Hungary, Italy, Belgium and Switzerland were
 *   to last twelve years (Encyclopædia Britannica, 1902, vol. 26, "Austria-Hungary"); the Anglo-French treaty of 1860
 *   bound Britain for ten (HC Deb 28 February 1860, vol. 156, cc1971–2007);
 * - 1919–1945, 3: the American agreements under the Act of 1934, three years at most and then on six months' notice
 *   (§350(b)); the Anglo-Danish agreement of 24 April 1933, three years (HC Deb 25 June 1936, "Denmark");
 * - from 1946, 16: the USMCA's term, with a joint review in its sixth year (Art. 34.7).
 */
export function tradeYearsMax(year: number): number {
  return year <= 1918 ? 12 : year <= 1945 ? 3 : 16;
}

/**
 * A trade agreement's term when the game master gives none, years: partners who trust each other bind themselves for
 * longer. An estimate, not a source: the shortest term at the lowest trust, the era's longest at the highest (trust
 * from −100 to 100, engine/relations.ts tieOf), the partner trusting least setting it.
 */
export function tradeYearsBy(trust: number, year: number): number {
  const max = tradeYearsMax(year);
  return TRADE_YEARS_MIN + (max - TRADE_YEARS_MIN) * clamp((trust + 100) / 200, 0, 1);
}

/** A trade agreement's last day, signed on `from`: the game master's inside the era's bounds, or the one the partners' trust gives. */
export function tradeUntil(from: string, trust: number, proposed?: string): string {
  const year = yearOf(from);
  if (!proposed) return addYears(from, tradeYearsBy(trust, year));
  const lo = addYears(from, TRADE_YEARS_MIN);
  const hi = addYears(from, tradeYearsMax(year));
  return proposed < lo ? lo : proposed > hi ? hi : proposed;
}

/**
 * A trade agreement whose term is out by `by` renews for the term it ran, inside the bounds of the year it renews in,
 * as an agreement past its term ran on until one side gave notice (the Act of 1934, §350(b)). Partners who turned on
 * each other – a war between them, sanctions either way – let it lapse: `null`. `from` is the day the last term began.
 */
export function renewTrade(a: Pick<Alliance, "since" | "until" | "renewed">, fallenOut: boolean, by: string): { from: string; until: string } | null {
  if (!a.until || fallenOut) return null;
  const term = clamp(yearsBetween(a.renewed ?? a.since, a.until), TRADE_YEARS_MIN, tradeYearsMax(yearOf(a.until)));
  let from = a.until;
  let until = addYears(from, term);
  while (until <= by) {
    from = until;
    until = addYears(from, term);
  }
  return { from, until };
}

// --- Demilitarisation ---

/** Heavy weapons a demilitarisation limits, kind by kind; rifles go with the soldiers it leaves. */
export const HEAVY_KINDS = ["artillery", "tanks", "aircraft", "ships", "airDefence", "drones"] as const satisfies readonly WeaponKind[];
export type HeavyKind = (typeof HEAVY_KINDS)[number];

/**
 * The smallest army a peace has left a country, soldiers per head (both in thousands): Versailles' 100,000 (Art. 160)
 * of the 60,898,584 Germans the census of 8 October 1919 counted, 0.16%. Italy's peace of 1947 left 250,000 with the
 * Carabinieri (Art. 61) of 45.6 million on 1 January 1947, 0.55% (ISTAT's figure in Wikipedia, "Demographics of Italy").
 */
export const ARMY_FLOOR = 100 / 60_898.584;

/**
 * A demilitarisation's years: from Italy's, whose limits the Western powers annulled four years on (1947–1951; Time,
 * "Guilt Forgiven", 1951) to Sinai's, in force since the Egyptian–Israeli treaty of 1979 (Annex I), 45 years and more.
 * The anchors are open-ended treaties; the bounds are how long they lasted.
 */
export const DISARM_YEARS = { min: 4, max: 45 } as const;

/**
 * How decisive a peace is, 0–1: the larger of the share of the beaten country's people its enemies hold and the will
 * to fight it has lost (engine/warMeans.ts willToFight, 0–100). Occupation alone would read 1918 as no defeat:
 * Germany was barely occupied, its will gone.
 */
export const decisiveness = (lost: number, will: number): number => clamp(Math.max(lost, 1 - will / 100), 0, 1);

/** What a demilitarisation leaves: its years, the soldiers the country may keep (thousands; none: no cap) and the share of each heavy kind it keeps (absent: no cap). */
export interface Disarm {
  years: number;
  army?: number;
  heavy: Partial<Record<HeavyKind, number>>;
}

/** What the game master proposed for a demilitarisation (peaceTerms): years, soldiers kept (thousands), the share of heavy weapons kept, kinds banned. */
export interface DisarmProposal {
  years?: number;
  army?: number;
  heavy?: number;
  ban?: HeavyKind[];
}

/**
 * The bounds a peace of decisiveness `d` sets on a demilitarisation: the harsher the defeat, the harsher the terms it
 * bears. The longest term, the smallest army and the smallest share of heavy weapons run with `d` from no cut to the
 * anchors' harshest: Sinai's 45 years, Versailles' army per head. A kind may be banned outright whatever `d`, as
 * Versailles banned tanks and military aircraft (Art. 171, 198) and Italy's peace bombers (Art. 64). No army or arms
 * cap at all is the other end: the resolution of 1991 on Iraq left its conventional forces alone (UNSCR 687).
 */
export function disarmBounds(d: number, troops: number, people: number) {
  return {
    years: { min: DISARM_YEARS.min, max: DISARM_YEARS.min + (DISARM_YEARS.max - DISARM_YEARS.min) * d },
    army: { min: Math.min(troops, Math.max(people * ARMY_FLOOR, troops * (1 - d))), max: troops },
    heavy: { min: 1 - d, max: 1 },
  };
}

/** The demilitarisation the game master proposed, inside the bounds of the peace; where it said nothing, the harshest the peace bears. */
export function disarmTerms(p: DisarmProposal, d: number, troops: number, people: number): Disarm {
  const b = disarmBounds(d, troops, people);
  const years = round1(clamp(p.years ?? b.years.max, b.years.min, b.years.max));
  const army = round1(clamp(p.army ?? b.army.min, b.army.min, b.army.max));
  const share = round2(clamp(p.heavy ?? b.heavy.min, b.heavy.min, b.heavy.max));
  const heavy: Partial<Record<HeavyKind, number>> = {};
  for (const k of HEAVY_KINDS) {
    const s = p.ban?.includes(k) ? 0 : share;
    if (s < 1) heavy[k] = s;
  }
  return { years, ...(army < troops ? { army } : {}), heavy };
}

const KIND_NAMES: Record<HeavyKind, Localized> = {
  artillery: { ru: "артиллерия", uk: "артилерія", en: "artillery" },
  tanks: { ru: "танки", uk: "танки", en: "tanks" },
  aircraft: { ru: "авиация", uk: "авіація", en: "aircraft" },
  ships: { ru: "флот", uk: "флот", en: "warships" },
  airDefence: { ru: "ПВО", uk: "ППО", en: "air defence" },
  drones: { ru: "беспилотники", uk: "безпілотники", en: "drones" },
};
const ALL_HEAVY: Localized = { ru: "тяжёлое вооружение", uk: "важке озброєння", en: "heavy weapons" };
const NUMBER_LOCALE: Localized = { ru: "ru-RU", uk: "uk-UA", en: "en-US" };

/**
 * A demilitarisation in a line for the treaty: "Армия – не больше 100 тыс.; танки, авиация: запрет; артиллерия, флот,
 * ПВО: 25% прежнего". A kind the country has none of is named only where banned outright: it may build none either way.
 */
export function disarmText(t: Disarm, has: (kind: HeavyKind) => boolean = () => true): Localized {
  const out = {} as Localized;
  const named = HEAVY_KINDS.filter((k) => t.heavy[k] !== undefined && (has(k) || t.heavy[k] === 0));
  for (const loc of ["ru", "uk", "en"] as const) {
    const parts: string[] = [];
    if (t.army !== undefined) {
      const n = (t.army >= 100 ? Math.round(t.army) : round1(t.army)).toLocaleString(NUMBER_LOCALE[loc]);
      parts.push({ ru: `армия – не больше ${n} тыс.`, uk: `армія – не більше ${n} тис.`, en: `army at most ${n} thousand` }[loc]);
    }
    const shares = [...new Set(named.map((k) => t.heavy[k]!))].sort((a, b) => a - b);
    for (const s of shares) {
      const kinds = named.filter((k) => t.heavy[k] === s);
      const who = kinds.length === HEAVY_KINDS.length ? ALL_HEAVY[loc] : kinds.map((k) => KIND_NAMES[k][loc]).join(", ");
      const pct = Math.round(s * 100);
      parts.push(s === 0 ? `${who}: ${{ ru: "запрет", uk: "заборона", en: "banned" }[loc]}` : `${who}: ${{ ru: `${pct}% прежнего`, uk: `${pct}% колишнього`, en: `${pct}% kept` }[loc]}`);
    }
    const line = parts.length ? parts.join("; ") : { ru: "армия и вооружение не ограничены", uk: "армію й озброєння не обмежено", en: "no limits on the army or arms" }[loc];
    out[loc] = line.charAt(0).toUpperCase() + line.slice(1);
  }
  return out;
}
