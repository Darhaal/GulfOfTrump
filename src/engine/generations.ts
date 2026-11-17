import { yearsBetween } from "./abroad";
import { peopleOf } from "./population";
import { GENERATIONS, type GenerationSeed } from "./scenarios/generations";
import type { AppliedChange, GameState, Generation, MapRegion, Text, WarOutcome } from "./types";

/**
 * A generation a war has shaped. A heavy war – many dead for the country's
 * people, a long one, a lost one, land lost – leaves a mark on the people who
 * fought it and grew up in it, and the mark fades as they age (a
 * quarter-century leaves a little over a third of it):
 *
 * - they feel a new war's losses more: war-weariness grows faster where the
 *   last war bled the country (engine/warMeans.ts) – France's lost
 *   generation of 1914–1918, the Soviet people after 1945, the Vietnam and
 *   Afghan syndromes;
 * - where the war took land and the peace did not give it back, they want it
 *   back: a war the country starts against the side that took it is fought
 *   with more will – Hungary after Trianon, Germany after Versailles,
 *   Bulgaria after 1913.
 *
 * History's generations come with the start date (scenarios/generations.ts);
 * a peace in the game leaves a new one where the war was heavy enough
 * (`recordGenerations`), with the dead, the length, the outcome and the land
 * lost read from the war.
 */

/** Years over which a generation's mark falls to a little over a third. */
const FADE = 25;
/** A war that leaves a mark lighter than this leaves none. */
const LIGHT = 0.15;
/** Marks fainter than this are forgotten. */
const FORGOTTEN = 0.03;
/** At most this many generations are kept per country. */
const KEPT = 4;
/** How much more a new war's losses weigh at a full mark. */
export const SCAR = 0.5;
/** Points of will to fight a full mark of land lost gives a war against the side that took it. */
export const REVANCHE = 12;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round2 = (v: number) => Math.round(v * 100) / 100;

/** How deep a war's mark is, 0–1: the dead per cent of the people (4 per cent marks fully), a defeat, land lost, the years it lasted (to ten). */
export function weightOf(g: Pick<Generation, "dead" | "outcome" | "ceded" | "from" | "to">): number {
  const years = Math.max(0, yearsBetween(g.from, g.to));
  return round2(clamp(g.dead / 4 + (g.outcome === "lost" ? 0.25 : 0) + (g.ceded ? 0.15 : 0) + 0.03 * Math.min(10, years), 0, 1));
}

const seeded = (seed: GenerationSeed): Generation => ({ ...seed, weight: weightOf(seed) });

/** The generations shaping a country: history's of the start date, then those its wars in this game left. */
export function generationsOf(state: Pick<GameState, "countries"> & Partial<Pick<GameState, "scenarioId">>, tag: string): Generation[] {
  const history = (state.scenarioId ? GENERATIONS[state.scenarioId]?.[tag] : undefined) ?? [];
  return [...history.map(seeded), ...(state.countries[tag]?.generations ?? [])];
}

/** A generation's mark on a date, 0–1: its weight, fading as its people age. */
export const markOf = (g: Pick<Generation, "weight" | "to">, date: string) => (g.weight * Math.exp(-Math.max(0, yearsBetween(g.to, date)) / FADE));

/** How scarred a country is by its wars, 0–1: its generations' marks together. */
export function scarOf(state: Pick<GameState, "countries" | "date"> & Partial<Pick<GameState, "scenarioId">>, tag: string): number {
  let whole = 1;
  for (const g of generationsOf(state, tag)) whole *= 1 - markOf(g, state.date);
  return round2(1 - whole);
}

/** The will a generation that lost land gives a war its country starts against the side that took it, points. */
export function revancheOf(state: Pick<GameState, "countries" | "date" | "wars"> & Partial<Pick<GameState, "scenarioId">>, tag: string): number {
  const enemies = new Set(state.wars.filter((w) => !w.truce && w.attackers.includes(tag)).flatMap((w) => w.defenders));
  if (!enemies.size) return 0;
  let mark = 0;
  for (const g of generationsOf(state, tag)) if (g.ceded && g.outcome === "lost" && g.foes?.some((f) => enemies.has(f))) mark = Math.max(mark, markOf(g, state.date));
  return Math.round(REVANCHE * mark * 10) / 10;
}

/** How a war ended for each side, as a peace this turn wrote it: land ceded to the other side or a member's capitulation lose it; terms dictated win it; else drawn. */
function outcomes(war: { id: string; attackers: string[]; defenders: string[] }, applied: readonly AppliedChange[]): { outcome: Map<string, WarOutcome>; ceded: Set<string> } {
  const sides = [war.attackers, war.defenders];
  const sideOf = (tag: string) => sides.findIndex((s) => s.includes(tag));
  const lost = [false, false];
  const won = [false, false];
  const ceded = new Set<string>();
  for (const c of applied) {
    if (c.kind === "annex") {
      const from = sideOf(c.from);
      const to = sideOf(c.to);
      if (from >= 0 && to >= 0 && from !== to) {
        lost[from] = true;
        ceded.add(c.from);
      }
    } else if (c.kind === "capitulation" && sideOf(c.country) >= 0) lost[sideOf(c.country)] = true;
    else if (c.kind === "terms" && c.war === war.id && sideOf(c.by) >= 0) won[sideOf(c.by)] = true;
  }
  const outcome = new Map<string, WarOutcome>();
  for (const [i, side] of sides.entries()) {
    const mine = (lost[i] && !lost[1 - i]) || (won[1 - i] && !won[i]) ? "lost" : (lost[1 - i] && !lost[i]) || (won[i] && !won[1 - i]) ? "won" : "drawn";
    for (const tag of side) outcome.set(tag, mine);
  }
  return { outcome, ceded };
}

/**
 * The generations the turn's peaces leave, in place on `next`: for every
 * country of a war a peace ended, its dead (soldiers and civilians) against
 * its people, the years it lasted, how it ended and the land it lost; a war
 * heavy enough leaves a generation (at most four kept, the faded forgotten)
 * and an applied "generation".
 */
export function recordGenerations(before: GameState, next: GameState, applied: AppliedChange[], map: Record<string, MapRegion> | null | undefined, to: string): void {
  if (!map) return;
  for (const c of [...applied]) {
    if (c.kind !== "peace") continue;
    const war = next.wars.find((w) => w.id === c.war) ?? before.wars.find((w) => w.id === c.war);
    if (!war) continue;
    const { outcome, ceded } = outcomes(war, applied);
    for (const tag of [...war.attackers, ...war.defenders].sort()) {
      const country = next.countries[tag];
      const people = peopleOf(before, map, tag);
      if (!country || country.dormant || people <= 0) continue;
      const dead = ((war.losses?.[tag]?.killed ?? 0) + (war.civilians?.[tag]?.dead ?? 0)) / people;
      const lost = ceded.has(tag);
      const foes = war.attackers.includes(tag) ? war.defenders : war.attackers;
      const g: Generation = { war: war.name, from: war.since, to, outcome: outcome.get(tag) ?? "drawn", dead: round2(dead * 100), weight: 0, ...(lost ? { ceded: true, foes: [...foes] } : {}) };
      g.weight = weightOf(g);
      if (g.weight < LIGHT) continue;
      country.generations = [...(country.generations ?? []).filter((x) => markOf(x, to) >= FORGOTTEN), g].slice(-KEPT);
      applied.push({ kind: "generation", country: tag, war: g.war, outcome: g.outcome, dead: g.dead, ...(lost ? { ceded: true } : {}) });
    }
  }
}

/**
 * The generations for the game master: those of the countries that matter,
 * with their mark today – how much more a war's losses weigh there, and the
 * land a generation wants back – told so the story and the courses abroad
 * follow them; the engine applies them itself.
 */
export function describeGenerations(state: Pick<GameState, "countries" | "date" | "player"> & Partial<Pick<GameState, "scenarioId">>, tags: readonly string[], name: (tag: string) => string, en: (t: Text) => string): string[] {
  const lines: string[] = [];
  for (const tag of [state.player, ...tags.filter((t) => t !== state.player)]) {
    const kept = generationsOf(state, tag)
      .map((g) => ({ g, mark: markOf(g, state.date) }))
      .filter((x) => x.mark >= 0.1);
    if (!kept.length) continue;
    const parts = kept.map(({ g, mark }) => `${en(g.war)} ${g.from.slice(0, 4)}–${g.to.slice(0, 4)} (${g.outcome}, ${g.dead}% of the people dead${g.ceded && g.foes?.length ? `, land lost to ${g.foes.map(name).join("/")} and wanted back` : ""}; mark ${Math.round(mark * 100)}%)`);
    lines.push(`- ${name(tag)}${tag === state.player ? " (player)" : ""}: ${parts.join("; ")}. A new war's losses weigh ${Math.round(SCAR * scarOf(state, tag) * 100)}% more there.`);
  }
  return lines.length ? ["", "GENERATIONS SHAPED BY WAR (the engine's: war-weariness grows faster where the mark is deep; a war against the side that took the land is fought with more will):", ...lines] : [];
}
