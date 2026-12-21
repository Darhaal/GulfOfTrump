import type { AdvisorId } from "./cabinet";
import { roll } from "./dice";
import { estimate, estimateRate, type Estimate } from "./fog";
import { shownStage } from "./intentions";
import { countryName } from "./names";
import { dressing, MINISTRY_FIGURES, officialFigure, trueFigures, type HomeFigure } from "./official";
import { policeState } from "./partyLife";
import { loyaltyOf } from "./politics";
import { powers, tieOf } from "./relations";
import type { GameState, Official } from "./types";

/**
 * What a minister knows of their own field beyond what the government sees: the service's own sources. From the owner's
 * game of 1985: the ministers knew only what the player saw, while a KGB knows its own operations and informers, a general
 * staff its army's readiness and a foreign ministry the talks it holds.
 *
 * Realism, not omniscience: each hidden fact reaches the minister as far as the service reaches – the police state at home,
 * the intelligence networks abroad, the embassies' read of a government – and as far as the minister is able to use it. A
 * fact past that reach is not told; a figure inside it comes as an estimate whose range narrows with both, cast from the
 * game's dice so the same turn tells the same. The ministry's own figures (official.ts MINISTRY_FIGURES) are known
 * exactly, beside what the paper prints.
 */

/**
 * How much of what the service reaches a minister of each competence (1–5) learns and uses: a poor chief a third, an able
 * one nearly all. Game calibration, no measured source: it scales the reach the engine derives, never a figure the player
 * meets as a fact.
 */
const SIGHT = [0.3, 0.45, 0.6, 0.75, 0.9];

/**
 * How far an embassy reads a government's mood towards the country, 0–1: well, from talks and the press, but not its
 * secret decisions, which are the intelligence service's. Game calibration, as SIGHT.
 */
const EMBASSY_READ = 0.7;

/** How many governments' moods the foreign minister is told: the most powerful, so the prompt stays short. A design bound. */
const MOODS_TOLD = 6;

export const sightOf = (o: Pick<Official, "competence"> | undefined) => SIGHT[Math.min(5, Math.max(1, Math.round(o?.competence ?? 3))) - 1];
const nameOf = (tag: string) => countryName(tag)?.en ?? tag;
const range = (e: Estimate, unit = "") => (e.exact ? `${e.value}${unit}` : `about ${e.value}${unit} (${e.low}–${e.high}${unit})`);

/** Whether a hidden fact reaches this minister this turn: the service's reach times the chief's sight, on the turn's dice. */
export const learns = (state: GameState, reach: number, sight: number, key: string) => roll(state.seed || state.id, state.turn, `portfolio:${key}`) < reach * sight;

const FIGURE_EN: Record<HomeFigure, [string, string]> = {
  gdp: ["output", " $bn"],
  growth: ["growth", "%"],
  inflation: ["inflation", "%"],
  unemployment: ["joblessness", "%"],
  debt: ["the debt", " $bn"],
  reserves: ["the reserves", " $bn"],
  balance: ["the budget's balance", " $bn"],
  troops: ["men under arms", " thousand"],
  unrest: ["unrest", "/100"],
};

/** The ministry's own figures, exactly, beside what the government publishes of them. */
function ownFigures(state: GameState, advisor: AdvisorId): string[] {
  const truth = trueFigures(state);
  const d = dressing(state);
  return (MINISTRY_FIGURES[advisor] ?? []).flatMap((key) => {
    const t = truth[key];
    if (t === undefined) return [];
    const shown = officialFigure(key, t, d);
    const [word, unit] = FIGURE_EN[key];
    const value = Math.round(t * 10) / 10;
    const published = shown === undefined ? "kept secret" : Math.round(shown * 10) / 10 === value ? "published as it is" : `published as ${Math.round(shown * 10) / 10}${unit}`;
    return [`- ${word}: ${value}${unit} in truth, ${published}`];
  });
}

/** The banned and underground organisations, their strength as the service estimates it. */
function undergrounds(state: GameState, reach: number, sight: number): string[] {
  const parties = (state.politics?.parties ?? []).filter((p) => (p.status === "underground" || p.status === "banned") && p.strength !== undefined);
  return parties.map((p) => {
    const e = estimate(Math.max(1, p.strength!), 100 * reach * sight, state, `portfolio:underground:${p.name}`);
    return `- ${p.name}: its organisation's strength ${range(e, "/100")}${p.backer ? `${learns(state, reach, sight, `backer:${p.name}`) ? `, funded from abroad by ${nameOf(p.backer)}` : ""}` : ""}`;
  });
}

/** Plots in the cabinet the government has not yet uncovered, as far as the service's informers reach; never one the minister is in. */
function hiddenPlots(state: GameState, minister: Official | undefined, reach: number, sight: number): string[] {
  const plots = (state.politics?.plots ?? []).filter((p) => p.cabinet && !p.known && !(minister && p.cabinet.members.includes(minister.name)));
  return plots.flatMap((p) => {
    if (!learns(state, reach, sight, `plot:${p.id}`)) return [];
    const c = p.cabinet!;
    const named = c.members.filter((m) => learns(state, reach, sight, `plot:${p.id}:${m}`));
    const strength = estimate(Math.max(1, p.strength), 100 * reach * sight, state, `portfolio:plot:${p.id}`);
    return [`- a plot, "${p.title}", against ${c.target === "leader" ? "the leader" : c.targetName}: ${named.length ? `informers name ${named.join(", ")}${named.length < c.members.length ? " and others not yet known" : ""}` : "its members not yet known"}; how far it has come ${range(strength, "%")}`];
  });
}

/** Other governments' secret decisions aimed at the country – not in the open – as far as the networks in each reach. */
function secretPlans(state: GameState, sight: number): string[] {
  const nets = state.intel?.nets ?? {};
  return (state.plans ?? []).flatMap((p) => {
    if (p.end || p.by === state.player || shownStage(p) !== null) return [];
    if (p.target !== state.player && !p.partners?.includes(state.player)) return [];
    const reach = (nets[p.by]?.level ?? 0) / 100;
    if (!reach || !learns(state, reach, sight, `secret:${p.id}`)) return [];
    return [`- ${nameOf(p.by)} has secretly decided on a ${p.kind}${p.target === state.player ? " concerning us" : " with us as a partner"} (from the networks there)`];
  });
}

/** How the powers' governments feel towards the country, as the embassies read it. */
function moods(state: GameState, sight: number): string[] {
  const power = powers(state);
  const top = [...power.entries()].filter(([tag]) => tag !== state.player && state.countries[tag]?.course).sort((a, b) => b[1] - a[1]).slice(0, MOODS_TOLD);
  return top.map(([tag]) => {
    const tie = tieOf(state, tag, state.player);
    const trust = estimateRate(tie.trust, 100 * EMBASSY_READ * sight, 30, state, `portfolio:trust:${tag}`, [-100, 100]);
    const tension = estimateRate(tie.tension, 100 * EMBASSY_READ * sight, 30, state, `portfolio:tension:${tag}`, [0, 100]);
    return `- ${nameOf(tag)}: trust in us ${range(trust)}, tension ${range(tension)}`;
  });
}

/** The talks the foreign ministry holds: deals on the table and peace terms waiting for the government's answer. */
function talks(state: GameState): string[] {
  const deals = (state.deals ?? []).filter((d) => d.status === "proposed").map((d) => `- a deal with ${nameOf(d.partner)} on the table, not yet agreed`);
  const offers = state.wars.flatMap((w) => (w.offers ?? []).map(() => `- terms for the war "${typeof w.name === "string" ? w.name : w.name.en}" waiting for the government's answer`));
  return [...deals, ...offers];
}

/**
 * What a minister's service knows beyond what the government sees, for the minister's own prompt (engine/prompts.ts
 * buildAdvisorPrompt). Nothing for a ministry with no hidden field of its own.
 */
export function describePortfolio(state: GameState, advisor: AdvisorId, minister: Official | undefined): string[] {
  const sight = sightOf(minister);
  const home = policeState(state);
  const lines: string[] = [];
  const own = ownFigures(state, advisor);
  if (own.length) lines.push("Your ministry's own figures, known exactly:", ...own);
  if (advisor === "intelligence" || advisor === "interior") {
    const u = undergrounds(state, home, sight);
    if (u.length) lines.push("The organisations underground, as your informers put them:", ...u);
  }
  if (advisor === "intelligence") {
    const plots = hiddenPlots(state, minister, home, sight);
    if (plots.length) lines.push("What your informers report of plots the government has not uncovered:", ...plots);
    const secret = secretPlans(state, sight);
    if (secret.length) lines.push("Secret decisions abroad your networks have learned of:", ...secret);
    lines.push(`- the security organs' power: ${Math.round(state.repressions?.power ?? 0)}/100`);
  }
  if (advisor === "interior" || advisor === "intelligence") {
    const pillars = state.politics ? loyaltyOf(state.politics) : undefined;
    if (pillars) lines.push(`- the police's loyalty ${Math.round(pillars.police)}/100, the security service's ${Math.round(pillars.security)}/100`);
  }
  if (advisor === "military") {
    const pillars = state.politics ? loyaltyOf(state.politics) : undefined;
    if (pillars) lines.push(`- the army's loyalty to the government: ${Math.round(pillars.army)}/100 (the officers' mood, as the general staff knows it)`);
  }
  if (advisor === "foreign") {
    const m = moods(state, sight);
    if (m.length) lines.push("How the powers' governments feel towards us, as the embassies read it:", ...m);
    const t = talks(state);
    if (t.length) lines.push("Talks in progress:", ...t);
  }
  if (!lines.length) return [];
  return [
    "",
    `WHAT YOUR MINISTRY KNOWS BEYOND WHAT THE GOVERNMENT SEES (your service's own sources; an estimate gives its range, and what lies past your service's reach is not here – never claim more than this):`,
    ...lines,
  ];
}
