import type { GameState } from "./types";
import { clamp } from "./num";


/** What prices take of a state's strength (as engine/republics.ts reckons a union's centre): a fifth by 90% a year, two fifths at 900%. */
export const pricesWeakness = (inflation: number) => (inflation <= 90 ? clamp((inflation - 10) / 400, 0, 0.2) : Math.min(0.4, 0.2 + 0.2 * Math.log10(inflation / 90)));

/**
 * How weak a state is, 0–1: its home occupied, a war, its disorder, its economy; a government in exile or with none,
 * wholly. The bloc's ceiling (engine/policies.ts blocCeiling) is measured by it: one pass over the map, so it is
 * asked of the few states it concerns.
 */
export function stateWeakness(state: GameState, tag: string): number {
  const c = state.countries[tag];
  if (!c || c.exile || c.dormant) return 1;
  let all = 0;
  let lost = 0;
  for (const id in state.regions) {
    const r = state.regions[id];
    if (r.owner !== tag) continue;
    all += 1;
    if (r.controller !== tag) lost += 1;
    else if (r.contested) lost += 0.5;
  }
  const war = state.wars.some((x) => {
    const sides = [...x.attackers, ...x.defenders];
    return sides.includes(tag) && sides.some((t) => t !== tag && !state.countries[t]?.dormant);
  });
  const order = tag === state.player ? clamp(((state.politics?.unrest ?? 40) - 30) / 100, 0, 0.3) : clamp((60 - (c.domestic?.stability ?? 60)) / 100, 0, 0.3);
  const e = c.economy;
  const economy = e ? clamp(-e.growth / 30, 0, 0.2) + pricesWeakness(e.inflation) : 0;
  return clamp(1.2 * (all ? lost / all : 0) + (war ? 0.1 : 0) + order + economy, 0, 1);
}
