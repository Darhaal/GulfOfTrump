import type { KnowledgeLevel } from "./fog";
import type { Alliance, CountryState, RegimeKind, War } from "./types";

/**
 * What the player's intelligence says of a foreign leader as a person (docs/master-and-engine-plan.md, round 1): how
 * much they risk, whom they lean on, what they fear and how firm their seat is. Good intelligence tells it straight;
 * weak intelligence gives generalities and now and then gets a thing wrong – the same thing every time it is read, as
 * a stale file would, until the service learns more. It reads only what the engine keeps (the government's course,
 * its politics, its alliances); the leaders' own cards, when they come, will add to it.
 */

export type DossierTemper = "cautious" | "measured" | "bold";
/** What the government stands on: the army, the party, the court, the notables and officials, or the voters. */
export type DossierPillar = "army" | "party" | "court" | "elites" | "voters";
export type DossierFear = { kind: "power"; tag: string } | { kind: "coup" } | { kind: "election" } | { kind: "unrest" };

export interface Dossier {
  level: KnowledgeLevel;
  temper: DossierTemper;
  pillar: DossierPillar;
  /** The foreign government it leans on, when the service knows it. */
  patron?: string;
  /** What it fears most, the weightiest first; empty when nothing stands out; null when the service cannot say. */
  fears: DossierFear[] | null;
  /** How firmly it holds office; null when the service cannot say. */
  seat: "firm" | "shaky" | null;
  /** The year it took office, when known. */
  since?: number;
  /** Weak intelligence: the file may be wrong. */
  doubtful: boolean;
}

const PILLAR: Record<RegimeKind, DossierPillar> = { military: "army", party: "party", autocracy: "court", limited: "elites", democracy: "voters" };
const TEMPERS: DossierTemper[] = ["cautious", "measured", "bold"];

/** A number in [0, 1) fixed by the text: the same file reads the same until what it is made from changes. */
function chance(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10007) / 10007;
}

const temperOf = (hawk: number): DossierTemper => (hawk < 35 ? "cautious" : hawk < 65 ? "measured" : "bold");

/**
 * The dossier on `country`'s leader as the player's government (`player`) sees it, at intelligence `level`.
 * `coupRisk` is the chance of a coup against it, % a year (engine/abroad.ts). Null for a country with no leader or no
 * politics the engine keeps.
 */
export function dossierOf(
  country: CountryState,
  level: KnowledgeLevel,
  ctx: { player: string; alliances: readonly Alliance[]; wars?: readonly War[]; coupRisk?: number },
): Dossier | null {
  const d = country.domestic;
  if (!country.leader || !d) return null;
  const roll = (what: string) => chance(`${country.tag}|${country.leader}|${country.leaderSince ?? ""}|${level}|${what}`);
  const weak = level === "poor" || level === "partial";

  // Its temper: the course's appetite for force. Weak intelligence may put it a step off.
  const hawk = country.course?.hawk ?? 50;
  let band = TEMPERS.indexOf(temperOf(hawk));
  const slip = level === "poor" ? 0.4 : level === "partial" ? 0.2 : 0;
  if (roll("temper") < slip) band = band === 1 ? (roll("temper-way") < 0.5 ? 0 : 2) : 1;

  // Its patron: the ally it trusts most – not the player, whose own word the file does not need.
  const allies = new Set(ctx.alliances.filter((a) => a.members.includes(country.tag)).flatMap((a) => a.members));
  const ties = Object.entries(country.course?.ties ?? {}).filter(([tag]) => tag !== country.tag);
  const patron = ties
    .filter(([tag, tie]) => tag !== ctx.player && allies.has(tag) && tie.trust >= 30)
    .sort((a, b) => b[1].trust - a[1].trust)[0]?.[0];

  // What it fears: the power it sees the most danger in – an enemy it is at war with above all –, a coup, an election
  // it may lose, the streets.
  const danger = new Map<string, number>();
  for (const [tag, tie] of ties) if (tie.threat >= 50) danger.set(tag, tie.threat);
  for (const w of ctx.wars ?? []) {
    const enemies = w.attackers.includes(country.tag) ? w.defenders : w.defenders.includes(country.tag) ? w.attackers : [];
    // The war's main enemy: the one it sees the most danger in, else the side's leader (listed first). A lesser ally of
    // the enemy counts only through the threat its course sees in it.
    const threatOf = (tag: string) => country.course?.ties[tag]?.threat ?? 0;
    const lead = [...enemies].sort((a, b) => threatOf(b) - threatOf(a))[0];
    if (lead) danger.set(lead, Math.max(danger.get(lead) ?? 0, 70, threatOf(lead)));
  }
  const ranked: [DossierFear, number][] = [...danger].map(([tag, weight]) => [{ kind: "power", tag }, weight]);
  if ((ctx.coupRisk ?? 0) >= 8) ranked.push([{ kind: "coup" }, 60 + (ctx.coupRisk ?? 0)]);
  if (d.regime === "democracy" && d.support < 45) ranked.push([{ kind: "election" }, 100 - d.support]);
  if (d.stability < 35) ranked.push([{ kind: "unrest" }, 100 - d.stability]);
  ranked.sort((a, b) => b[1] - a[1]);
  let fears: DossierFear[] | null = ranked.map(([f]) => f);
  if (level === "poor") fears = null;
  else if (level === "partial") {
    // Half a picture: one fear, and now and then the second one taken for the first.
    const pick = ranked.length > 1 && roll("fear") < 0.25 ? 1 : 0;
    fears = ranked.length ? [ranked[pick][0]] : [];
  } else fears = fears.slice(0, 2);

  const since = country.leaderSince ? Number(country.leaderSince.slice(0, 4)) : undefined;
  return {
    level,
    temper: TEMPERS[band],
    pillar: PILLAR[d.regime],
    ...(patron && level !== "poor" ? { patron } : {}),
    fears,
    seat: level === "poor" ? null : d.stability >= 50 && d.support >= 40 && (ctx.coupRisk ?? 0) < 8 ? "firm" : "shaky",
    ...(since && Number.isFinite(since) ? { since } : {}),
    doubtful: weak,
  };
}
