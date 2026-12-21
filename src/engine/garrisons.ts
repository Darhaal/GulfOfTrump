/**
 * Allied garrisons: a foreign power's forces on a government's land with its consent – the Soviet 40th Army in
 * Afghanistan, ISAF, Cuba's in Angola. A garrison is part of its power's army (its economy counts the soldiers already)
 * that stands where it was sent and fights in its host's wars there when its power is on the host's side; otherwise it
 * only stands. On the front (engine/fronts.ts) it is its own share of its power's strength, spread over the war's front
 * provinces it stands in, with full reach and nothing to build up: it was there before. The rest of the power's army
 * fights as before, so no soldier counts twice. A garrison its power holds as a base (GarrisonSeed.base: an occupation's
 * army, forces stationed by treaty) also goes to its power's own wars within reach of its host's land, by what its ships
 * and transports carry from there and with no call-up to wait for; its aircraft fly from there at once.
 *
 * It leaves on its day by history, when the host breaks with its power or fights it, when the war it fought in ends for
 * either of them, when the host or its power is gone, or when the turn's story withdraws it. Its soldiers go home: they
 * were never taken from the army. The game master cannot station one: forces sent abroad are an expedition.
 */
import { z } from "zod";
import { relationsOf } from "./envoys";
import { en } from "./text";
import type { AppliedChange, GameState, Garrison, GarrisonEnd, GarrisonSeed, War } from "./types";

/** The garrisons a date starts with: of countries in the game, come by its day and not yet gone. */
export function seedGarrisons(seeds: readonly GarrisonSeed[] | undefined, startDate: string, countries: Record<string, unknown>): Garrison[] {
  return (seeds ?? [])
    .filter((g) => countries[g.by] && countries[g.in] && g.by !== g.in && g.troops > 0 && (!g.since || g.since <= startDate) && (!g.until || g.until > startDate))
    .map((g) => ({
      by: g.by,
      in: g.in,
      troops: g.troops,
      ...(g.regions ? { regions: [...g.regions] } : {}),
      ...(g.until ? { until: g.until } : {}),
      ...(g.name ? { name: { ...g.name } } : {}),
      ...(g.base ? { base: true as const } : {}),
      ...(g.arms ? { arms: { ...g.arms } } : {}),
      ...(g.ready !== undefined ? { ready: g.ready } : {}),
      ...(g.shipping ? { shipping: { ...g.shipping } } : {}),
    }));
}

/** The garrisons still standing. */
export const liveGarrisons = (state: Partial<Pick<GameState, "garrisons">>): Garrison[] => (state.garrisons ?? []).filter((g) => !g.end);

/**
 * Land contacts ("a|b", a before b, as relations.ts landContacts) with those its power's garrisons give it: where one stands
 * next to a province another owns or holds, its power touches that one over land. Britain's troops in Egypt under the
 * treaty of 1936 faced Italy's Libya at Sollum and fought Italy from there in June 1940, while Egypt stayed out of the war
 * (PM, 13 December 2026: a general rule, no country's case).
 */
export function withGarrisonContacts(state: Pick<GameState, "regions" | "garrisons">, neighbors: Record<string, string[]>, contacts: Set<string>): Set<string> {
  const live = liveGarrisons(state);
  if (!live.length) return contacts;
  const out = new Set(contacts);
  for (const g of live) {
    const at = g.regions ?? Object.keys(state.regions).filter((id) => standsIn(state, g, id));
    for (const id of at)
      for (const n of neighbors[id] ?? []) {
        const o = state.regions[n];
        if (!o) continue;
        for (const t of [o.owner, o.controller]) if (t !== g.by) out.add(g.by < t ? `${g.by}|${t}` : `${t}|${g.by}`);
      }
  }
  return out;
}

/**
 * Whether a garrison stands in a province: one of its regions, or with none named any land its host owns, holds or
 * contests – a movement's host (the Serb regions of Croatia in 1991) owns none.
 */
export function standsIn(state: Pick<GameState, "regions">, g: Garrison, id: string): boolean {
  if (g.regions) return g.regions.includes(id);
  const r = state.regions[id];
  return Boolean(r && (r.owner === g.in || r.controller === g.in || r.contested === g.in));
}

/**
 * Whether a country still stands as a host or a power: in the game and not in exile. A dormant one (a movement) stands
 * only while it holds or contests a province: one at war with none left gives a garrison nowhere to stand, so it goes.
 */
function stands(state: Pick<GameState, "countries" | "regions">, tag: string): boolean {
  const c = state.countries[tag];
  if (!c || c.exile) return false;
  if (!c.dormant) return true;
  for (const r of Object.values(state.regions)) if (r.controller === tag || r.contested === tag) return true;
  return false;
}

/** Whether a garrison fights in a war: its power and its host are on one side of it. */
export function fightsIn(g: Pick<Garrison, "by" | "in">, war: Pick<War, "attackers" | "defenders">): boolean {
  return (war.attackers.includes(g.by) && war.attackers.includes(g.in)) || (war.defenders.includes(g.by) && war.defenders.includes(g.in));
}

/** The share of its power's army a garrison is: its thousands against the army's, at most all of it. */
export function garrisonShare(state: Pick<GameState, "countries">, g: Pick<Garrison, "by" | "troops">): number {
  const troops = state.countries[g.by]?.economy?.troops ?? 0;
  return troops > 0 ? Math.min(1, g.troops / troops) : 0;
}

/**
 * Why a standing garrison leaves now, if it does: its power or host gone, the host's break with its power, its day come, or
 * the war it fought in over. A war frozen on its line (engine/foreign.ts freezeWar) is not over: no peace settled it, and
 * the guard stays on the line – Russia's 14th Army stayed on the Dniester after the ceasefire of 21 July 1992, its
 * successor there still (en.wikipedia.org/wiki/Operational_Group_of_Russian_Forces).
 */
function leaving(before: Pick<GameState, "wars">, next: Pick<GameState, "wars" | "countries" | "envoys" | "regions">, g: Garrison, to: string, frozen: ReadonlySet<string>): GarrisonEnd | null {
  if (!stands(next, g.by) || !stands(next, g.in)) return "gone";
  const relations = relationsOf(next, g.by, g.in);
  if (relations === "war" || relations === "broken") return "host";
  if (g.until && g.until <= to) return "until";
  // A war it fought in at the turn's start that is over, or that one of the two left.
  for (const w of before.wars) {
    if (!fightsIn(g, w)) continue;
    const now = next.wars.find((x) => x.id === w.id);
    if (!now && frozen.has(w.id)) continue;
    if (!now || !fightsIn(g, now)) return "peace";
  }
  return null;
}

/**
 * The turn's garrisons once its wars are begun and ended and relations set: those the story withdrew and those whose
 * time is up go home, each with a line in the chronicle.
 */
export function moveGarrisons(before: Pick<GameState, "wars">, next: GameState, ctx: { to: string; turn: number }, applied: AppliedChange[], withdrawn: readonly GarrisonWord[] = []): void {
  if (!next.garrisons?.length) return;
  const frozen = new Set(applied.flatMap((c) => (c.kind === "peace" && c.frozen ? [c.war] : [])));
  next.garrisons = next.garrisons.map((g) => {
    if (g.end) return g;
    const how: GarrisonEnd | null = withdrawn.some((w) => w.by === g.by && w.in === g.in) ? "withdrawn" : leaving(before, next, g, ctx.to, frozen);
    if (!how) return g;
    applied.push({ kind: "garrison", by: g.by, in: g.in, troops: g.troops, how, ...(g.name ? { name: g.name } : {}) });
    return { ...g, end: { date: ctx.to, turn: ctx.turn, how } };
  });
}

/** The turn's withdrawals of garrisons, by the story: the only word it has on them. */
export const garrisonsField = z
  .array(z.object({ by: z.string(), in: z.string() }))
  .catch([])
  .default([]);

export type GarrisonWord = { by: string; in: string };

/** Only a garrison that stands: the answer withdraws, it never stations one. */
export function sanitizeGarrisons(state: Partial<Pick<GameState, "garrisons">>, raw: z.infer<typeof garrisonsField>): GarrisonWord[] {
  const live = liveGarrisons(state);
  const out: GarrisonWord[] = [];
  for (const w of raw) {
    if (!live.some((g) => g.by === w.by && g.in === w.in) || out.some((o) => o.by === w.by && o.in === w.in)) continue;
    out.push({ by: w.by, in: w.in });
  }
  return out;
}

/** The garrisons in a war's lands for the game master: "garrison: usa 34k, uk 5k in afghanistan (ISAF, until 2014-12-31)". */
export function garrisonLine(state: Pick<GameState, "garrisons">, war: Pick<War, "attackers" | "defenders">): string | null {
  const here = liveGarrisons(state).filter((g) => fightsIn(g, war));
  if (!here.length) return null;
  const groups = new Map<string, Garrison[]>();
  for (const g of here) {
    const key = `${g.in}|${g.name ? en(g.name) : ""}|${g.until ?? ""}`;
    groups.set(key, [...(groups.get(key) ?? []), g]);
  }
  const parts = [...groups.values()].map((list) => {
    const { in: host, name, until } = list[0];
    const note = [name ? en(name) : null, until ? `until ${until}` : null].filter(Boolean).join(", ");
    // A barracks of a few hundred (the JNA's in Croatia, 1991) keeps its figure: two digits under a thousand.
    return `${list.map((g) => `${g.by} ${g.troops < 1 ? +g.troops.toPrecision(2) : Math.round(g.troops)}k`).join(", ")} in ${host}${note ? ` (${note})` : ""}`;
  });
  return `garrison: ${parts.join("; ")} – part of their own armies, fighting where they stand; the engine moves them home`;
}
