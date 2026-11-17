import { combatPower } from "./arsenal";
import { hasBomb, STAGE_WORK } from "./atom";
import { colonyLand } from "./colonialLand";
import { armyNorm, money, otherNorm } from "./economy";
import { shortTurn } from "./turnTime";
import { liftShare, seaPower } from "./forces";
import { isNeutral } from "./neutrality";
import { countsFor } from "./occupation";
import { peopleIn } from "./population";
import { allied, greatPowers, landHolders, landNeighbours, pacted, powers, tieOf, warBetween } from "./relations";
import { intentionsOf } from "./scenarios/intentions";
import { guarantee, lensOf, standoffOf, type Lens } from "./standoffs";
import { clashes, labelOf, NATURE, ROLE, seeksForce, STAGES, standingOf, tensions, weightAt } from "./strategyRules";
import { en } from "./text";
import type { Aim, AppliedChange, CountryState, Economy, GameState, MapRegion, Strategy, StrategyAct, StrategyKind, StrategyStep } from "./types";

export { strategyAims } from "./strategyRules";

/**
 * National strategies: what a country is after for decades, whoever governs
 * it. A government's course (engine/relations.ts) is its own – its appetite
 * for force, its ties, the aims of the day – and changes with the
 * government. A strategy outlasts governments: France wanted Alsace back
 * under every cabinet from 1871 to 1918, Russia the Straits open to it
 * under tsars and commissars, and a divided nation its other half.
 *
 * A strategy is a wish only until something is done for it. So each is kept
 * with what the state does about it:
 *
 * - **what kind of thing it is** (engine/strategyRules.ts). A line – an
 *   empire, neutrality, a rival in check – is kept by being held and is
 *   never done: it holds, is threatened or is failing. A goal – lost land,
 *   a coast, an income – ends when it is reached. A project – a nation under
 *   one flag, the bomb – goes by stages, and the stage says what the state
 *   may do for it yet: it gathers forces before it presses, and presses
 *   before it takes;
 * - **its place**. A country holds three at most, in order: what stands
 *   first gets the most money and outweighs the others where they pull
 *   apart – a state that wants land and wants peace to grow goes to war the
 *   less readily the higher the second stands;
 * - **what is done for it**. The government moves money – to the army for
 *   what force must take or hold, to industry for what must be built – out
 *   of the rest of its budget, lays down ships for a goal over the sea,
 *   hastens its atomic work; sees the rival it holds in check and the great
 *   power behind its goal as the more hostile, so that it looks for allies;
 *   and plans its wars by it (engine/intentions.ts). Each such decision is
 *   kept under the strategy, in order, and told;
 * - **what leaving it costs**. A state that changes its regime looks at the
 *   world anew, and that is free: the revolution was the price. A
 *   government that gives a strategy up – the player's by its own word –
 *   pays in support, the more the longer the country held it. One reached
 *   pays back.
 *
 * The engine chooses the computer countries' from what the map and the date
 * say, with a short table of what history alone knows; the player chooses
 * its own. The game master is told them and writes of them; it sets none.
 */

/** A country holds no more than this many at once. */
export const MAX_STRATEGIES = 3;
/** A country's card and its save keep this many of the latest decisions under each. */
export const STEPS_KEPT = 8;
/** Years a line may be failing before the state gives it up. */
const FAIL_YEARS = 2;
/** Years over which the money for a strategy is moved. */
const EFFORT_YEARS = 2;

/** In the order they press, within what each is: something to reach, a line to keep, a way to live. */
const ORDER: StrategyKind[] = ["reunify", "reclaim", "unite", "expansion", "straits", "deterrent", "survival", "contain", "neutrality", "sphere", "empire", "sea", "autarky", "industry"];

/** The Bosphorus and the Dardanelles on the map: both shores of the one, and the other. */
const STRAITS = ["tr-istanbul", "tr-istanbul-p2", "tr-canakkale"];

interface Known {
  kind: StrategyKind;
  target?: string;
  /** The provinces it is about. */
  where?: string[];
  /** Or the target's provinces that lie in these countries of today: a nation's kin under another state. */
  lands?: string[];
}

/**
 * What the map and the books cannot say and history can: the strategies a date's country is known by, most pressing
 * first. Russia had coasts enough and wanted the Straits open to its grain and its fleet; Serbia wanted the South
 * Slavs of the Habsburg lands, not a strip of them; Vienna and the Porte fought first of all to stay whole; the
 * United States of 1914 and 1939 kept out of Europe's quarrels by choice, not by treaty. Added to what the engine
 * reads off the world, ahead of it – a short list, not a strategy written for every country.
 */
const KNOWN: Partial<Record<string, Record<string, Known[]>>> = {
  "1914": {
    russia: [{ kind: "straits", target: "ottoman", where: STRAITS }],
    serbia: [{ kind: "unite", target: "austria-hungary", lands: ["BIH", "HRV", "SVN", "SRB", "MNE"] }],
    "austria-hungary": [{ kind: "survival" }, { kind: "contain", target: "serbia" }],
    ottoman: [{ kind: "survival" }],
    usa: [{ kind: "neutrality" }],
  },
  "1933": { usa: [{ kind: "neutrality" }], ussr: [{ kind: "industry" }], germany: [{ kind: "autarky" }], japan: [{ kind: "autarky" }] },
  "1939": {
    usa: [{ kind: "neutrality" }],
    germany: [{ kind: "expansion", target: "ussr" }, { kind: "autarky" }],
    japan: [{ kind: "autarky" }],
    ussr: [{ kind: "industry" }],
    france: [{ kind: "contain", target: "germany" }],
  },
  "2022": { iran: [{ kind: "survival" }], "north-korea": [{ kind: "survival" }] },
};

/** Whether history's own table gave the country this strategy: such a one is not dropped because the world no longer reads it. */
const isKnown = (state: Pick<GameState, "scenarioId">, tag: string, s: Pick<Strategy, "kind" | "how">): boolean => s.how === "start" && Boolean(KNOWN[state.scenarioId]?.[tag]?.some((k) => k.kind === s.kind));

/**
 * Nations in two states on some of the dates: each wants the other's land under its own flag. The last: whether a
 * sea lies between the two – then the forces for it are ships first.
 */
const DIVIDED: [string, string, boolean?][] = [
  ["west-germany", "east-germany"],
  ["north-korea", "south-korea"],
  ["north-vietnam", "south-vietnam"],
  ["china", "taiwan", true],
];
const overSea = (a: string, b: string): boolean => DIVIDED.some(([x, y, sea]) => sea && ((x === a && y === b) || (x === b && y === a)));

type StrategyState = Pick<GameState, "countries" | "regions" | "wars" | "alliances" | "scenarioId" | "date" | "player"> & Partial<Pick<GameState, "atom" | "sanctions" | "colonies" | "politics" | "variant">>;

/**
 * What a country wants abroad and whom it distrusts or fears, as its course says (engine/relations.ts) – or, of the
 * player's country, which keeps no course of its own, as the date's own seeds say of it: China is no less Washington's
 * rival for being played.
 */
function outlook(state: StrategyState, tag: string): { aims: Aim[]; trust: (other: string) => number; threat: (other: string) => number } {
  const course = state.countries[tag]?.course;
  if (course) return { aims: course.aims, trust: (o) => course.ties[o]?.trust ?? 0, threat: (o) => course.ties[o]?.threat ?? 0 };
  const seeds = intentionsOf(state.scenarioId, state.variant);
  const trust = new Map(seeds.trust?.[tag] ?? []);
  return { aims: (seeds.aims[tag] ?? []).map(([kind, target, weight]) => ({ kind, target, weight, seeded: true })), trust: (o) => trust.get(o) ?? 0, threat: () => 0 };
}

interface Census {
  /** People at home: a metropole's colonies are not counted in what its own people earn. */
  people: Map<string, number>;
  provinces: Map<string, number>;
  coast: Map<string, number>;
  colonial: Map<string, number>;
  /** Each country's strength (engine/relations.ts powers): counted once for the whole pass, not once a country. */
  power: Map<string, number>;
  /** Whose land another holds: owner → holder → provinces. */
  occupied: Map<string, Map<string, number>>;
}

/**
 * Each country's people, provinces, coast and colonial land, its strength and who holds its land, in one pass over
 * the map: every country's strategies are read off it, and a pass over six thousand provinces for each of sixty
 * countries cost a third of a second a turn and a new game.
 */
function censusOf(state: StrategyState, map: Record<string, MapRegion> | null | undefined, power: Map<string, number> = powers(state, landHolders(state))): Census {
  const c: Census = { people: new Map(), provinces: new Map(), coast: new Map(), colonial: new Map(), power, occupied: new Map() };
  const far = map ? colonyLand(state, map) : new Set<string>();
  const add = (m: Map<string, number>, tag: string, n: number) => m.set(tag, (m.get(tag) ?? 0) + n);
  for (const id of Object.keys(state.regions)) {
    const r = state.regions[id];
    if (!far.has(id)) add(c.people, countsFor(r), peopleIn(r, map?.[id]));
    add(c.provinces, r.owner, 1);
    if (map?.[id]?.coastal && r.controller === r.owner) add(c.coast, r.owner, 1);
    if (far.has(id)) add(c.colonial, r.owner, 1);
    if (r.controller !== r.owner) {
      let held = c.occupied.get(r.owner);
      if (!held) c.occupied.set(r.owner, (held = new Map()));
      add(held, r.controller, 1);
    }
  }
  return c;
}

const incomeOf = (state: StrategyState, census: Census, tag: string): number => {
  const n = census.people.get(tag) ?? 0;
  return n > 0 ? ((state.countries[tag]?.economy?.gdp ?? 0) * 1e6) / n : 0;
};

/** The income of the richest great power: what catching up is measured against. */
function leadingIncome(state: StrategyState, census: Census, great: Set<string>): number {
  return Math.max(1, ...[...great].map((tag) => incomeOf(state, census, tag)));
}

const alive = (state: Pick<GameState, "countries">, tag: string | undefined): tag is string => Boolean(tag && state.countries[tag] && !state.countries[tag].dormant && !state.countries[tag].exile);

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const yearsFrom = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / (365.25 * 86400000);

/** Who lays siege to it with sanctions. */
const besiegers = (state: StrategyState, tag: string): number => new Set((state.sanctions ?? []).filter((s) => s.against === tag).map((s) => s.by)).size;

/**
 * Whether the state has its own survival to see to first: not a great
 * power, and either a regime that answers to no voters under a siege of
 * sanctions, or a country marked by a great power that is no friend, with
 * no great power for an ally. `loose`: by the easier measure a state keeps
 * the line by once it holds it, so that it does not come and go with a
 * point of trust.
 */
function underSiege(state: StrategyState, tag: string, great: Set<string>, loose = false): boolean {
  const c = state.countries[tag];
  if (!c || great.has(tag)) return false;
  if (c.domestic && c.domestic.regime !== "democracy" && besiegers(state, tag) >= (loose ? 1 : 2)) return true;
  if ([...great].some((g) => allied(state, tag, g))) return false;
  return [...great].some((g) => {
    const t = c.course?.ties[g];
    return Boolean(t && t.trust <= (loose ? -15 : -30) && t.threat >= (loose ? 30 : 50));
  });
}

/** The rival among the great powers: the richest of those it is bound to by no military treaty and distrusts or fears. */
function rivalOf(state: StrategyState, tag: string, great: Set<string>): string | undefined {
  const mine = outlook(state, tag);
  const bound = new Set(state.alliances.filter((a) => (a.kind ?? "alliance") === "alliance" && a.members.includes(tag)).flatMap((a) => a.members));
  return (
    [...great]
      .filter((g) => g !== tag && alive(state, g) && !bound.has(g))
      // Distrust and fear count from either side: Washington had no quarrel on its books in June 1950, and Moscow had
      // one with it.
      .map((g) => {
        const theirs = state.countries[g]?.course?.ties[tag];
        return { g, threat: Math.max(mine.threat(g), theirs?.threat ?? 0), trust: Math.min(mine.trust(g), theirs?.trust ?? 0), wealth: state.countries[g]?.economy?.gdp ?? 0 };
      })
      .filter((x) => x.threat >= 30 || x.trust <= -10)
      .sort((x, y) => y.wealth - x.wealth || x.g.localeCompare(y.g))[0]?.g
  );
}

/** The provinces a strategy is about, where it says so and they are still on the map. */
const placesOf = (state: Pick<GameState, "regions">, s: Pick<Strategy, "where">): string[] | null => {
  const ids = (s.where ?? []).filter((id) => state.regions[id]);
  return ids.length ? ids : null;
};

/** At most this many provinces are kept by name under a strategy; a larger land is measured as the target's whole. */
const WHERE_MAX = 60;

/**
 * The strategies a country would hold on this day, the first the most
 * pressing: read off the world as it stands. What history knows the country
 * by comes first, in its own order; then one thing to reach, one line to
 * keep and one way to live, and what else presses while there is room.
 * `great`: the great powers; `census`: the world's count.
 */
export function strategiesFor(state: StrategyState, tag: string, map: Record<string, MapRegion> | null | undefined, great: Set<string>, census: Census, how: Strategy["how"] = "start"): Strategy[] {
  const c = state.countries[tag];
  if (!alive(state, tag) || !c) return [];
  const found = new Map<StrategyKind, Strategy>();
  const known: StrategyKind[] = [];
  const take = (kind: StrategyKind, target?: string, extra: Partial<Strategy> = {}) => {
    if (found.has(kind)) return;
    // Two things no state wants at once: the first read stands.
    for (const held of found.keys()) if (clashes(held, kind)) return;
    found.set(kind, { kind, ...(target ? { target } : {}), since: state.date, progress: 0, how, ...extra });
  };
  // What history knows the country by on this date, where the engine keeps the date's own.
  if (how === "start") {
    for (const k of KNOWN[state.scenarioId]?.[tag] ?? []) {
      if (k.target && !alive(state, k.target)) continue;
      const where = k.where?.filter((id) => state.regions[id]) ?? (k.lands && map ? Object.keys(state.regions).filter((id) => state.regions[id].owner === k.target && k.lands!.includes(map[id]?.adm0 ?? "")) : undefined);
      take(k.kind, k.target, where?.length ? { where } : {});
      if (found.get(k.kind)?.target === k.target) known.push(k.kind);
    }
  }
  // Neutral by treaty or by standing: it stays out before it wants anything else.
  if (isNeutral(state, tag)) take("neutrality");
  // A nation in two states: each wants the other's land, while it is not hopelessly the weaker (Taipei gave the mainland up).
  const strength = census.power;
  for (const [a, b] of DIVIDED) {
    const other = tag === a ? b : tag === b ? a : undefined;
    if (!other || !alive(state, other) || (strength.get(tag) ?? 0) < 0.1 * (strength.get(other) ?? 0)) continue;
    const home = Object.keys(state.regions).filter((id) => state.regions[id].owner === other);
    take("reunify", other, home.length && home.length <= WHERE_MAX ? { where: home } : {});
  }
  // Land lost to another, or held by an enemy now: the heaviest such claim of its course. Land it means to take from a
  // neighbour: the heaviest of those.
  const aims = [...outlook(state, tag).aims].filter((a) => alive(state, a.target)).sort((x, y) => y.weight - x.weight);
  const claim = aims.find((a) => a.kind === "reclaim" || a.kind === "recover");
  // Or, with no such aim in the course, whoever holds the most of its own land now.
  const occupier = [...(census.occupied.get(tag) ?? [])].filter(([holder]) => alive(state, holder)).sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))[0]?.[0];
  const from = claim?.target ?? occupier;
  if (from && found.get("reunify")?.target !== from) take("reclaim", from);
  // One aim to a neighbour: what it would reunite with, take back, bring home or reach the straits through is not also "land of a neighbour's".
  const meant = new Set([...found.values()].flatMap((s) => (s.target ? [s.target] : [])));
  const prey = aims.find((a) => a.kind === "expand" && a.target && !meant.has(a.target));
  if (prey?.target) take("expansion", prey.target);
  // An atomic programme under way – money on it, or a stage of it done – and no bomb yet.
  const programme = state.atom?.programmes[tag];
  if (programme && !programme.ended && (programme.share > 0 || programme.done.length > 0) && !hasBomb(state, tag)) take("deterrent");
  // A state with its own survival to see to.
  if (underSiege(state, tag, great)) take("survival");
  if (great.has(tag)) {
    const rival = rivalOf(state, tag, great);
    if (rival) take("contain", rival);
    // A following of its own: a great power with the wealth to keep one, and not one that keeps out of the world.
    const richer = Object.values(state.countries).filter((o) => (o.economy?.gdp ?? 0) > (c.economy?.gdp ?? 0)).length;
    if (richer < 10) take("sphere");
  }
  // An empire over the sea worth keeping.
  const colonial = census.colonial.get(tag) ?? 0;
  if (colonial >= 8 && colonial >= 0.15 * (census.provinces.get(tag) ?? 1)) take("empire", undefined, { base: colonial });
  // No coast of its own: through the neighbour with one that it has a quarrel with, where there is such a neighbour.
  if (map && (census.provinces.get(tag) ?? 0) >= 3 && !(census.coast.get(tag) ?? 0)) {
    const through = Object.entries(c.course?.ties ?? {})
      .filter(([other, t]) => t.land && t.trust <= -20 && alive(state, other) && (census.coast.get(other) ?? 0) > 0 && !meant.has(other))
      .sort((x, y) => x[1].trust - y[1].trust || x[0].localeCompare(y[0]))[0]?.[0];
    take("sea", through);
  }
  // Under a siege of sanctions: to need nobody. Or far behind the leaders, with people enough to matter: to catch up.
  if (besiegers(state, tag) >= 3) take("autarky");
  const income = incomeOf(state, census, tag);
  if ((census.people.get(tag) ?? 0) >= 15_000 && income > 0 && income < 0.4 * leadingIncome(state, census, great)) take("industry");

  // History's own first; then the first thing to reach, the first line to keep, the first way to live; then what else presses.
  const rest = ORDER.filter((kind) => found.has(kind) && !known.includes(kind));
  const picked = [...known];
  for (const role of ["goal", "stance", "economy"] as const) {
    if (picked.some((k) => ROLE[k] === role)) continue;
    const first = rest.find((k) => ROLE[k] === role);
    if (first) picked.push(first);
  }
  for (const kind of rest) if (!picked.includes(kind)) picked.push(kind);
  return picked.slice(0, MAX_STRATEGIES).map((kind) => found.get(kind)!);
}

/** The share of the provinces a strategy is about – or of all the target's land – that this country holds, 0–100. */
function shareHeld(state: Pick<GameState, "regions">, tag: string, s: Strategy): number {
  const places = placesOf(state, s);
  if (places) return Math.round((100 * places.filter((id) => state.regions[id].controller === tag).length) / places.length);
  const theirs = Object.values(state.regions).filter((r) => r.owner === s.target);
  return theirs.length ? Math.round((100 * theirs.filter((r) => r.controller === tag).length) / theirs.length) : 100;
}

/**
 * How far a strategy has come, 0–100, by the world as it stands: of a goal
 * or a project, the way gone; of a line, how well it holds (60 and over
 * holds, under 30 is failing: engine/strategyRules.ts).
 */
export function strategyProgress(state: StrategyState, tag: string, s: Strategy, map: Record<string, MapRegion> | null | undefined, great: Set<string>, census: Census): number {
  const c = state.countries[tag];
  switch (s.kind) {
    case "expansion":
    case "unite":
    case "reunify":
      return s.target ? shareHeld(state, tag, s) : 0;
    case "reclaim": {
      if (!s.target) return 0;
      // Done when the claim is settled and none of its own land is in the other's hands.
      const lost = census.occupied.get(tag)?.get(s.target) ?? 0;
      const claimed = c?.course?.aims.some((a) => (a.kind === "reclaim" || a.kind === "recover") && a.target === s.target);
      return claimed || lost ? clamp(100 - 20 * lost - (claimed ? 50 : 0), 0, 90) : 100;
    }
    case "straits": {
      // The straits in its own hands: done. Else by whoever holds them: free passage while there is peace and no ill
      // will between the two, in doubt as trust falls, closed in a war.
      const places = placesOf(state, s);
      if (!places) return 100;
      if (places.every((id) => state.regions[id].controller === tag)) return 100;
      const keepers = [...new Set(places.map((id) => state.regions[id].controller).filter((x) => x !== tag))];
      if (keepers.some((k) => warBetween(state, tag, k))) return 0;
      const trust = Math.min(...keepers.map((k) => (allied(state, tag, k) || pacted(state, tag, k) ? 30 : tieOf(state, tag, k).trust)));
      return Math.round(clamp(70 + trust, 5, 95));
    }
    case "deterrent": {
      if (hasBomb(state, tag)) return 100;
      const p = state.atom?.programmes[tag];
      if (!p) return 0;
      const done = p.done.reduce((sum, d) => sum + (STAGE_WORK[d.id] ?? 0), 0);
      const all = Object.values(STAGE_WORK).reduce((sum, x) => sum + x, 0);
      return Math.round(clamp((100 * done) / all, 0, 95));
    }
    case "survival": {
      // The player's by the quiet of its streets; another's by how firmly the state holds and how far its government is followed.
      if (tag === state.player && state.politics) return Math.round(clamp(100 - state.politics.unrest, 0, 100));
      const d = c?.domestic;
      return d ? Math.round(clamp(d.stability + (d.support - 50) / 2, 0, 100)) : 50;
    }
    case "contain": {
      if (!s.target || !alive(state, s.target)) return 100;
      // This one's strength and its allies' against the rival's and its allies': level with it, the line holds.
      const power = census.power;
      const side = (who: string) => state.alliances.filter((a) => (a.kind ?? "alliance") === "alliance" && a.members.includes(who)).flatMap((a) => a.members);
      const sum = (tags: string[]) => [...new Set(tags)].reduce((n, t) => n + (power.get(t) ?? 0), 0);
      const mine = sum([tag, ...side(tag)]);
      const theirs = sum([s.target, ...side(s.target)]);
      return Math.round(clamp((120 * mine) / Math.max(0.001, mine + theirs), 0, 100));
    }
    case "sphere": {
      // The neighbours and partners bound to it by treaty, against the great powers' usual following.
      const bound = new Set(state.alliances.filter((a) => a.members.includes(tag) && a.members.length < 40).flatMap((a) => a.members));
      bound.delete(tag);
      return Math.round(clamp(bound.size * 8, 0, 100));
    }
    case "empire": {
      const now = census.colonial.get(tag) ?? 0;
      return Math.round(clamp((100 * now) / Math.max(1, s.base ?? now), 0, 100));
    }
    case "sea":
      return (census.coast.get(tag) ?? 0) > 0 ? 100 : 0;
    case "industry": {
      const lead = leadingIncome(state, census, great);
      return Math.round(clamp((100 * incomeOf(state, census, tag)) / (0.6 * lead), 0, 100));
    }
    case "neutrality": {
      // Lost in a war; in doubt in a military bloc, and as a hostile power comes to threaten it.
      if (state.wars.some((w) => w.attackers.includes(tag) || w.defenders.includes(tag))) return 0;
      const bound = !isNeutral(state, tag) && state.alliances.some((a) => (a.kind ?? "alliance") === "alliance" && a.members.includes(tag));
      const pull = Math.max(0, ...Object.values(c?.course?.ties ?? {}).map((t) => (t.trust <= -10 ? t.threat : 0)));
      return Math.round(clamp(100 - (bound ? 50 : 0) - pull / 2, 0, 100));
    }
    case "autarky": {
      const cut = c?.economy?.tradeCut ?? 0;
      // Needing nobody: output held up while the world's doors are shut.
      return besiegers(state, tag) || cut > 0.05 ? Math.round(clamp(100 * (1 - cut), 0, 100)) : 100;
    }
  }
}

/** Whether a strategy ends by being reached: a goal, a project, and the straits once they are its own. */
const closes = (s: Strategy): boolean => NATURE[s.kind] !== "standing" || s.kind === "straits";

/**
 * The stage of a project, and what stands in its way. A nation under one
 * flag: first the forces – more strength than the other half, an army that
 * outweighs the other's by a fifth (a rich state with no soldiers has not
 * the forces) and, with a sea between them, ships to carry an army and a
 * fleet not outmatched;
 * then the great power behind the other half, while its side outweighs this
 * one's; then the taking. A war between the two that is on already settles
 * it only where their land touches: across a sea a state can be at war for
 * a generation and unable to land. The bomb: the atomic programme's own
 * stages.
 */
function stageOf(state: GameState, tag: string, s: Strategy, great: Set<string>, power: Map<string, number>, lens: () => Lens): { stage: number; guard?: string; ships?: boolean } | null {
  if (s.kind === "deterrent") {
    const done = new Set((state.atom?.programmes[tag]?.done ?? []).map((d) => d.id as string));
    return { stage: Math.min(STAGES.deterrent!.length - 1, STAGES.deterrent!.filter((id) => done.has(id)).length) };
  }
  if (s.kind !== "reunify" || !s.target) return null;
  const target = s.target;
  if (s.progress > 0) return { stage: 2 };
  const touching = !overSea(tag, target);
  if (touching && warBetween(state, tag, target)) return { stage: 2 };
  const own = seaPower(state, tag);
  const theirs = seaPower(state, target);
  const afloat = touching || (liftShare(state, tag) >= 0.6 && (theirs <= 0 || (2 * own) / (own + theirs) >= 0.6));
  const armed = (power.get(tag) ?? 0) >= (power.get(target) ?? 0) && combatPower(state, tag) >= 1.2 * combatPower(state, target);
  if (!armed || !afloat) return { stage: 0, ...(afloat ? {} : { ships: true }) };
  // The great power behind the other half, as a crisis over it would find it (engine/standoffs.ts): one that stands by
  // the target, while its side outweighs this one's or its guarantee would stop a war at the brink.
  const standoff = standoffOf(lens(), { by: tag, target, partners: [] });
  const guard = standoff.backers.filter((b) => great.has(b.tag) && b.commit >= 0.5).sort((a, b) => b.weight - a.weight || a.tag.localeCompare(b.tag))[0];
  if (guard && (standoff.ratio < 1 || guarantee(lens(), standoff, tag).weight >= 0.5)) return { stage: 1, guard: guard.tag };
  return { stage: 2 };
}

/** A strategy as it stands today: measured, and a project with its stage and what stands behind its target. */
function measured(state: GameState, tag: string, s: Strategy, map: Record<string, MapRegion> | null | undefined, great: Set<string>, census: Census, power: Map<string, number>, lens: () => Lens): Strategy & { ships?: boolean } {
  const out: Strategy & { ships?: boolean } = { ...s, progress: strategyProgress(state, tag, s, map, great, census) };
  const at = stageOf(state, tag, out, great, power, lens);
  delete out.guard;
  if (at) {
    out.stage = at.stage;
    if (at.guard) out.guard = at.guard;
    if (at.ships) out.ships = true;
  }
  return out;
}

/** The world as a crisis would weigh it, made once and only when a project's stage asks for it. */
function lazyLens(state: GameState, power: Map<string, number>): () => Lens {
  let lens: Lens | undefined;
  return () => (lens ??= lensOf(state, power));
}

/** The countries that hold strategies: those with a foreign course (the ones that matter), and the player's. */
const holders = (state: StrategyState): string[] => Object.values(state.countries).filter((c) => (c.course || c.tag === state.player) && alive(state, c.tag)).map((c) => c.tag).sort();

/** Strategies for every country that should hold some and holds none: a new game, or a save from before them. */
export function seedStrategies<T extends GameState>(state: T, map?: Record<string, MapRegion> | null): T {
  const missing = holders(state).filter((tag) => state.countries[tag].strategies === undefined);
  if (!missing.length) return state;
  const power = powers(state, landHolders(state));
  const great = greatPowers(power);
  const census = censusOf(state, map, power);
  const lens = lazyLens(state, power);
  const countries = { ...state.countries };
  for (const tag of missing) {
    countries[tag] = { ...countries[tag], strategies: strategiesFor(state, tag, map, great, census, "start").map((s) => clean(measured(state, tag, s, map, great, census, power, lens))) };
  }
  return { ...state, countries };
}

/** What is kept of a strategy: the measuring's own notes stay out of the save. */
function clean(s: Strategy & { ships?: boolean }): Strategy {
  const kept = { ...s };
  delete kept.ships;
  return kept;
}

const same = (a: Pick<Strategy, "kind" | "target">, b: Pick<Strategy, "kind" | "target">) => a.kind === b.kind && a.target === b.target;

/** The share of the era's usual army budget each asks for on top, at full weight: what force must take or hold. */
const ASK_ARMY: Partial<Record<StrategyKind, number>> = { reunify: 0.3, expansion: 0.25, reclaim: 0.2, unite: 0.2, straits: 0.15, contain: 0.2, survival: 0.15, empire: 0.1 };
/** The share of its own industry line each asks for on top, at full weight: what must be built. */
const ASK_WORKS: Partial<Record<StrategyKind, number>> = { industry: 0.3, autarky: 0.15 };
/** How much more of the arms money goes to the yards for a goal over the sea, at full weight. */
const ASK_SHIPS = 1.5;

/**
 * What giving a strategy up costs the government, in points of support and
 * of the state's firmness: by its place, and the more the longer the
 * country held it – a line of ten years costs twice a new one, and one the
 * country held before the game began is such a line. One taken up this very
 * day is dropped for nothing.
 */
export function priceOf(s: Strategy, index: number, date: string): { support: number; stability: number } {
  const years = Math.max(0, yearsFrom(s.since, date)) + (s.how === "start" ? 10 : 0);
  if (years <= 0) return { support: 0, stability: 0 };
  const depth = (1 + Math.min(1, years / 10)) * weightAt(index);
  return { support: -Math.round(5 * depth), stability: -Math.round(3 * depth) };
}

/** A government gains or loses by its strategy: another's in its support and firmness, the player's in its streets and its elites. */
function account(next: GameState, tag: string, support: number, stability: number): void {
  if (!support && !stability) return;
  if (tag === next.player) {
    if (!next.politics) return;
    const loyalty = next.politics.loyalty;
    next.politics = { ...next.politics, unrest: clamp(next.politics.unrest - support, 0, 100), ...(loyalty ? { loyalty: { ...loyalty, elites: clamp(loyalty.elites + stability, 0, 100) } } : {}) };
    return;
  }
  const c = next.countries[tag];
  if (c?.domestic) next.countries[tag] = { ...c, domestic: { ...c.domestic, support: clamp(c.domestic.support + support, 5, 95), stability: clamp(c.domestic.stability + stability, 5, 95) } };
}

/**
 * Whether a strategy asks for money of its own. One the country has held
 * since before the game began is already in the scenario's books – the
 * budgets of 1950 are containment's budgets. What is taken up in play asks;
 * and so does a project still on its way, whenever it began: a nation that
 * means to be whole is building up.
 */
const asks = (s: Strategy): boolean => s.how !== "start" || s.kind === "reunify";

/**
 * The money a strategy moved goes back to the people: out of the army and
 * industry, into what the state spends on them. `presumed`: for one held
 * since before the game, the share of output its kind and place would have
 * asked of the army – what ends with it is the peace dividend.
 */
function release(e: Economy, s: Strategy, presumed = 0): void {
  const army = Math.min(e.budget.army, (s.effort?.army ?? presumed) * e.gdp);
  const works = Math.min(e.budget.industry, (s.effort?.industry ?? 0) * e.gdp);
  if (army <= 0 && works <= 0) return;
  e.budget.army = money(e.budget.army - army);
  e.budget.industry = money(e.budget.industry - works);
  e.budget.social = money(e.budget.social + army + works);
}

/** At most this share of what the state spends on its people is moved for one strategy in one period. */
const SOCIAL_GIVES = 0.08;

/**
 * The money moved for a country's strategies over a period: each asks for
 * its share by its kind and its place, and the government moves towards it
 * over two years, out of the rest of its budget – half from what its
 * 'other' line has above the state's upkeep (engine/economy.ts otherNorm:
 * that line is no free purse, and a state run down for a strategy would
 * lose more than it gains), the rest from what it spends on its people,
 * and never more than those can give. Spending as a whole stays what it
 * was: guns are paid for in butter. Not in a war (the war footing is its
 * own: engine/economy.ts), and not the player's, whose budget is its own.
 */
function moveMoney(e: Economy, list: Strategy[], norm: number, era: GameState["scenarioId"], years: number, atWar: boolean, step: (s: Strategy, act: StrategyAct) => void): void {
  if (!(e.gdp > 0) || atWar) return;
  const pace = 1 - Math.exp(-years / EFFORT_YEARS);
  const raisedWorks = list.reduce((sum, s) => sum + (s.effort?.industry ?? 0), 0);
  const usualWorks = Math.max(0, e.budget.industry / e.gdp - raisedWorks);
  const shift = (line: "army" | "industry", s: Strategy, want: number) => {
    const had = s.effort?.[line] ?? 0;
    let delta = (want - had) * pace * e.gdp;
    if (Math.abs(delta) < e.gdp * 1e-5) return;
    if (delta > 0) {
      const fromOther = Math.min(delta / 2, Math.max(0, e.budget.other - otherNorm(e, era) * e.gdp));
      const fromSocial = Math.min(delta - fromOther, SOCIAL_GIVES * e.budget.social);
      delta = fromOther + fromSocial;
      if (delta <= 0) return;
      e.budget.other = money(e.budget.other - fromOther);
      e.budget.social = money(e.budget.social - fromSocial);
    } else {
      delta = -Math.min(-delta, e.budget[line]);
      e.budget.social = money(e.budget.social - delta);
    }
    e.budget[line] = money(e.budget[line] + delta);
    const now = Math.max(0, had + delta / e.gdp);
    if (had <= 0 && now > 0) step(s, line === "army" ? "arm" : "build");
    s.effort = { ...s.effort, [line]: Number(now.toFixed(5)) };
  };
  for (const [i, s] of list.entries()) {
    if (!asks(s)) continue;
    const w = weightAt(i);
    const army = s.kind === "straits" && !seeksForce(s) ? 0 : (ASK_ARMY[s.kind] ?? 0);
    if (army > 0 || s.effort?.army) shift("army", s, army * w * norm);
    const works = ASK_WORKS[s.kind] ?? 0;
    if (works > 0 || s.effort?.industry) shift("industry", s, works * w * usualWorks);
  }
}

/** The steps the report tells of in a line of their own. */
const TOLD: readonly StrategyAct[] = ["arm", "fleet", "build", "atom", "stage", "pact"];
/** At most one trial of strength a year is put under a strategy: incidents come thick where two quarrel. */
const PROBE_YEARS = 1;

/** Why a strategy ended. */
type Ending = "achieved" | "abandoned" | "lapsed";

/**
 * The strategies after a period.
 *
 * Each is measured again, a project with its stage. One reached is closed,
 * and pays back. A state that changed its regime looks at the world anew
 * and keeps only what it would still choose. A line that has failed for two
 * years is given up, at its price – neutrality lost in a war it did not
 * choose costs nothing more. One whose reason is gone – the siege lifted,
 * the rival a rival no longer, the other half out of reach for good –
 * lapses. Then what the world now asks for is taken up while there is room.
 *
 * For each that stands the government does what it can: moves money, lays
 * down ships; and what was done over the period for it – a crisis opened
 * over its target, a war, a climb-down, allies found, aid sent – is put
 * under it, in order. The player's own are measured and their steps kept;
 * what the player holds is the player's to change (adoptStrategy,
 * abandonStrategy), and its budget is its own.
 *
 * In place. The report is told of the great powers', the player's, and what
 * is aimed at the player.
 */
export function advanceStrategies(before: GameState, next: GameState, map: Record<string, MapRegion> | null | undefined, applied: AppliedChange[], years = Math.max(0, yearsFrom(before.date, next.date))): void {
  const power = powers(next, landHolders(next));
  const great = greatPowers(power);
  const census = censusOf(next, map, power);
  const lens = lazyLens(next, power);
  const norm = armyNorm(next.scenarioId);
  const wasPlans = new Map((before.plans ?? []).map((p) => [p.id, p]));
  const wasWars = new Set(before.wars.map((w) => w.id));
  const wasAid = new Set((before.aid ?? []).map((a) => a.id));
  for (const tag of holders(next)) {
    const c = next.countries[tag];
    const player = tag === next.player;
    const told = (s: Pick<Strategy, "target">) => great.has(tag) || player || s.target === next.player;
    const tell = (s: Strategy, change: Ending | "adopted") => {
      if (told(s)) applied.push({ kind: "strategy", country: tag, strategy: s.kind, ...(s.target ? { target: s.target } : {}), change });
    };
    // A crisis, a war, aid, an ally and an incident are in the report already, each by its own line: under the strategy
    // they are only put in their order. Its own decisions – money, ships, a stage, a pact in the way – are told.
    const step = (s: Strategy, act: StrategyAct, extra: Pick<StrategyStep, "n" | "with"> = {}) => {
      s.steps = [...(s.steps ?? []), { date: next.date, act, ...extra }].slice(-STEPS_KEPT);
      if (told(s) && TOLD.includes(act)) applied.push({ kind: "strategy", country: tag, strategy: s.kind, ...(s.target ? { target: s.target } : {}), change: "step", act, ...extra });
    };
    const e = c.economy && !player ? { ...c.economy, budget: { ...c.economy.budget } } : undefined;
    const end = (s: Strategy, index: number, why: Ending, priced: boolean) => {
      tell(s, why);
      if (e) release(e, s, asks(s) ? 0 : (ASK_ARMY[s.kind] ?? 0) * weightAt(index) * norm);
      if (why === "achieved") account(next, tag, Math.round(6 * weightAt(index)), Math.round(3 * weightAt(index)));
      else if (priced) {
        const price = priceOf(s, index, next.date);
        account(next, tag, price.support, price.stability);
      }
    };
    const was = before.countries[tag];
    const regimeChanged = Boolean(was?.domestic && c.domestic && was.domestic.regime !== c.domestic.regime);
    const atWar = next.wars.some((w) => w.attackers.includes(tag) || w.defenders.includes(tag));
    const fresh = strategiesFor(next, tag, map, great, census, regimeChanged ? "regime" : "world");
    const born = c.strategies === undefined;
    let list = (c.strategies ?? fresh.map((s) => ({ ...s, how: "start" as const }))).map((s) => measured(next, tag, s, map, great, census, power, lens));
    if (born) for (const s of list) tell(s, "adopted");

    const kept: (Strategy & { ships?: boolean })[] = [];
    for (const [i, s] of list.entries()) {
      // Reached: a nation whole again, the bomb in hand, a coast won, the straits its own.
      if (closes(s) && s.progress >= 100 && (s.kind !== "straits" || placesOf(next, s))) {
        end(s, i, "achieved", false);
        continue;
      }
      // Its target is gone: reached, where this country holds what it wanted of it; else there is nothing left to want.
      if (s.target && !alive(next, s.target)) {
        end(s, i, s.progress >= 50 ? "achieved" : "lapsed", false);
        continue;
      }
      // A line kept by being held, failing year after year.
      if (NATURE[s.kind] === "standing") s.failing = standingOf(s.progress) === "failing" ? Number(((s.failing ?? 0) + years).toFixed(shortTurn(years) ? 6 : 3)) : 0;
      if (!s.failing) delete s.failing;
      if (player) {
        // The player answers for the lines it declared: one that fails is talked of in the streets.
        if (s.failing && years > 0) account(next, tag, -Math.round(1.5 * weightAt(i) * years * 10) / 10, 0);
        kept.push(s);
        continue;
      }
      if (regimeChanged && !fresh.some((f) => same(f, s))) {
        end(s, i, "abandoned", false);
        continue;
      }
      if ((s.kind === "neutrality" || s.kind === "empire") && (s.failing ?? 0) >= FAIL_YEARS) {
        end(s, i, "abandoned", !(s.kind === "neutrality" && atWar));
        continue;
      }
      // Its reason is gone: the rival a rival no longer, the standing lost, the siege lifted, the other half out of reach
      // for good. What history's table gave stands whatever the reading.
      const rival = s.target ?? "";
      const gone =
        s.kind === "reunify"
          ? (power.get(tag) ?? 0) < 0.05 * (power.get(rival) ?? 0)
          : !isKnown(next, tag, s) &&
            ((s.kind === "contain" && (!great.has(rival) || allied(next, tag, rival) || (rivalOf(next, tag, great) !== rival && tieOf(next, tag, rival).trust > 0 && tieOf(next, tag, rival).threat < 20))) ||
              (s.kind === "sphere" && !great.has(tag)) ||
              (s.kind === "survival" && !underSiege(next, tag, great, true)) ||
              (s.kind === "autarky" && !besiegers(next, tag) && (c.economy?.tradeCut ?? 0) <= 0.05));
      if (gone) {
        end(s, i, s.kind === "reunify" ? "abandoned" : "lapsed", s.kind === "reunify");
        continue;
      }
      kept.push(s);
    }
    list = kept;

    if (!player) {
      // What the world now asks for, while there is room: one of a kind, nothing that clashes with what is held, one way to live.
      for (const f of fresh) {
        if (list.length >= MAX_STRATEGIES) break;
        if (list.some((s) => s.kind === f.kind || clashes(s.kind, f.kind) || (ROLE[s.kind] === "economy" && ROLE[f.kind] === "economy"))) continue;
        // A nation's other half is wanted from the start or by a new state, not because an army grew in a war: Taipei,
        // which gave the mainland up, does not take it up again with a mobilisation.
        if (f.kind === "reunify" && !regimeChanged && !born) continue;
        const adopted = measured(next, tag, f, map, great, census, power, lens);
        if (closes(adopted) && adopted.progress >= 100) continue;
        list.push(adopted);
        tell(adopted, "adopted");
      }
    }

    for (const [i, s] of list.entries()) {
      const old = c.strategies?.find((o) => same(o, s));
      const w = weightAt(i);
      // A stage reached.
      if (old && s.stage !== undefined && old.stage !== undefined && s.stage > old.stage) step(s, "stage", { n: s.stage + 1, ...(s.guard ? { with: s.guard } : {}) });
      // Ships for a goal over the sea, while the forces for it are being gathered; the atomic work hastened.
      if (!player) {
        const yards = s.ships ? Number((ASK_SHIPS * w).toFixed(2)) : 0;
        if (yards && !s.effort?.ships) step(s, "fleet");
        if (yards) s.effort = { ...s.effort, ships: yards };
        else if (s.effort?.ships) {
          s.effort = { ...s.effort };
          delete s.effort.ships;
        }
        if (s.kind === "deterrent" && !old && (next.atom?.programmes[tag]?.share ?? 0) > 0) step(s, "atom");
      }
      if (!s.target) {
        // Staying out, and still sending arms and money to one side: aid short of war.
        if (s.kind === "neutrality") for (const a of next.aid ?? []) if (a.by === tag && !wasAid.has(a.id)) step(s, "aid", { with: a.to });
        continue;
      }
      // A treaty with the very country it aims at: the aim waits while the treaty stands.
      if (seeksForce(s) && pacted(next, tag, s.target) && !s.steps?.some((x) => x.act === "pact")) step(s, "pact", { with: s.target });
      // What its plans did over the period: a crisis opened over the target, a climb-down, a war.
      for (const p of next.plans ?? []) {
        if (p.by !== tag || p.kind !== "war" || p.target !== s.target || !seeksForce(s)) continue;
        const had = wasPlans.get(p.id);
        if (!had && !p.end) step(s, "press");
        if (p.end && !had?.end && p.end.how !== "done") step(s, "held", s.guard ? { with: s.guard } : {});
      }
      for (const war of next.wars) if (!wasWars.has(war.id) && war.attackers.includes(tag) && war.defenders.includes(s.target) && seeksForce(s)) step(s, "war");
      // An incident it provoked with the target: a trial of the other's strength, and of who stands behind it.
      const last = [...(s.steps ?? [])].reverse().find((x) => x.act === "probe");
      if (seeksForce(s) && (!last || yearsFrom(last.date, next.date) >= PROBE_YEARS) && applied.some((a) => a.kind === "incident" && a.by === tag && a.target === s.target)) step(s, "probe");
      // Against the rival it holds in check, and against the great power behind its goal: those it arms, and the allies it finds.
      const against = s.kind === "contain" ? s.target : s.guard;
      if (against) {
        for (const a of next.aid ?? []) if (a.by === tag && a.against === against && !wasAid.has(a.id)) step(s, "aid", { with: a.to });
        for (const bloc of next.alliances) {
          if ((bloc.kind ?? "alliance") !== "alliance" || !bloc.members.includes(tag) || bloc.members.includes(against) || bloc.members.includes(s.target)) continue;
          const had = before.alliances.find((b) => b.id === bloc.id);
          if (had?.members.includes(tag)) continue;
          const partner = bloc.members.filter((m) => m !== tag).sort((a, b) => (power.get(b) ?? 0) - (power.get(a) ?? 0) || a.localeCompare(b))[0];
          if (partner) step(s, "allies", { with: partner });
        }
      }
    }
    if (e) moveMoney(e, list, norm, next.scenarioId, years, atWar, (s, act) => step(s, act));
    next.countries[tag] = { ...next.countries[tag], ...(e ? { economy: e } : {}), strategies: list.map(clean) };
  }
}

// ---- the player's own

export interface StrategyChoice {
  kind: StrategyKind;
  target?: string;
}

/**
 * What the player's country may take up today, the most pressing first:
 * what the engine would read off its world, the lines and ways any state
 * may choose, a rival among the great powers, and the neighbours whose land
 * it could want (`neighbors`: the map's, where it is loaded; else as the
 * other governments' courses know them). Nothing it holds already, and
 * nothing that clashes with what it holds.
 */
export function strategyChoices(state: GameState, map?: Record<string, MapRegion> | null, neighbors?: Record<string, string[]> | null): StrategyChoice[] {
  const tag = state.player;
  const c = state.countries[tag];
  if (!c || !alive(state, tag)) return [];
  const power = powers(state, landHolders(state));
  const great = greatPowers(power);
  const census = censusOf(state, map, power);
  const held = c.strategies ?? [];
  const out: StrategyChoice[] = [];
  const add = (kind: StrategyKind, target?: string) => {
    if (target === tag || (target && !alive(state, target))) return;
    if (held.some((s) => s.kind === kind || clashes(s.kind, kind) || (ROLE[s.kind] === "economy" && ROLE[kind] === "economy"))) return;
    if (!out.some((o) => o.kind === kind && o.target === target)) out.push({ kind, ...(target ? { target } : {}) });
  };
  for (const s of strategiesFor(state, tag, map, great, census, "player")) add(s.kind, s.target);
  for (const [a, b] of DIVIDED) if (tag === a || tag === b) add("reunify", tag === a ? b : a);
  // Whoever holds its land, and the neighbours whose land touches its own.
  const occupiers = new Set(Object.values(state.regions).filter((r) => r.owner === tag && r.controller !== tag).map((r) => r.controller));
  for (const o of [...occupiers].sort()) add("reclaim", o);
  const touching = neighbors ? landNeighbours(state, neighbors, tag) : null;
  const neighbours = Object.values(state.countries)
    .filter((o) => o.tag !== tag && alive(state, o.tag) && (touching ? touching.has(o.tag) : o.course?.ties[tag]?.land || c.course?.ties[o.tag]?.land))
    .sort((x, y) => (power.get(y.tag) ?? 0) - (power.get(x.tag) ?? 0) || x.tag.localeCompare(y.tag))
    .slice(0, 8);
  for (const o of neighbours) add("expansion", o.tag);
  if (state.atom && !hasBomb(state, tag)) add("deterrent");
  if (!great.has(tag)) add("survival");
  for (const g of [...great].sort((x, y) => (power.get(y) ?? 0) - (power.get(x) ?? 0) || x.localeCompare(y))) if (!allied(state, tag, g)) add("contain", g);
  add("neutrality");
  if (great.has(tag)) add("sphere");
  if ((census.colonial.get(tag) ?? 0) >= 3) add("empire");
  if (map && !(census.coast.get(tag) ?? 0)) add("sea");
  add("industry");
  add("autarky");
  return out;
}

/** The player's country takes a strategy up, by its government's word: last in its list, measured from today. */
export function adoptStrategy<T extends GameState>(state: T, choice: StrategyChoice, map?: Record<string, MapRegion> | null, now = new Date(), neighbors?: Record<string, string[]> | null): T {
  const tag = state.player;
  const c = state.countries[tag];
  const held = c?.strategies ?? [];
  if (!c || held.length >= MAX_STRATEGIES || !strategyChoices(state, map, neighbors).some((o) => same(o, choice))) return state;
  const power = powers(state, landHolders(state));
  const great = greatPowers(power);
  const census = censusOf(state, map, power);
  const read = strategiesFor(state, tag, map, great, census, "player").find((s) => same(s, choice));
  const home = choice.kind === "reunify" && choice.target ? Object.keys(state.regions).filter((id) => state.regions[id].owner === choice.target) : [];
  const base: Strategy = read ?? {
    kind: choice.kind,
    ...(choice.target ? { target: choice.target } : {}),
    since: state.date,
    progress: 0,
    how: "player",
    ...(choice.kind === "empire" ? { base: census.colonial.get(tag) ?? 0 } : {}),
    ...(home.length && home.length <= WHERE_MAX ? { where: home } : {}),
  };
  const taken = clean(measured(state, tag, { ...base, how: "player", since: state.date }, map, great, census, power, lazyLens(state, power)));
  return { ...state, countries: { ...state.countries, [tag]: { ...c, strategies: [...held, taken] } }, updatedAt: now.toISOString() };
}

/**
 * The player's government gives a strategy up, by its own word, and pays
 * for it (priceOf): the country was told for years what it was after.
 */
export function abandonStrategy<T extends GameState>(state: T, index: number, now = new Date()): T {
  const tag = state.player;
  const c = state.countries[tag];
  const s = c?.strategies?.[index];
  if (!c || !s) return state;
  const next = { ...state, countries: { ...state.countries, [tag]: { ...c, strategies: c.strategies!.filter((_, i) => i !== index) } }, updatedAt: now.toISOString() };
  const price = priceOf(s, index, state.date);
  account(next, tag, price.support, price.stability);
  return next;
}

/** The player's government puts a strategy first: what it will pay most for, and what outweighs the others. Free: nothing is given up. */
export function promoteStrategy<T extends GameState>(state: T, index: number, now = new Date()): T {
  const tag = state.player;
  const c = state.countries[tag];
  const s = c?.strategies?.[index];
  if (!c || !s || index === 0) return state;
  return { ...state, countries: { ...state.countries, [tag]: { ...c, strategies: [s, ...c.strategies!.filter((_, i) => i !== index)] } }, updatedAt: now.toISOString() };
}

// ---- for the game master

const NAME: Record<StrategyKind, string> = {
  reunify: "to bring the nation under one flag",
  reclaim: "to take back the land it lost",
  unite: "to bring its kin under another state home",
  expansion: "to take land from a neighbour",
  straits: "the straits open to it, or its own",
  deterrent: "to have the bomb",
  survival: "to survive: to keep the state and its rule alive",
  contain: "to hold a rival power in check",
  sphere: "to keep a following of its own among the states",
  empire: "to keep its empire over the sea",
  sea: "to win a coast of its own",
  industry: "to catch up with the rich in industry and income",
  neutrality: "to stay out of others' wars and blocs",
  autarky: "to need nobody under the siege of sanctions",
};

const LABEL = { main: "main goal", goal: "goal", stance: "standing line", economy: "economy" } as const;
const STAGE_NAME: Record<string, string> = { forces: "gathering the forces", isolate: "getting the great power behind it out of the way", take: "the taking", reactor: "the reactor", material: "the material", device: "the device", test: "the test" };
const ACT: Record<StrategyAct, string> = {
  arm: "moved money to the army",
  fleet: "laid down ships",
  build: "moved money to industry",
  atom: "hastened the atomic work",
  stage: "reached a stage",
  press: "opened a crisis over it",
  held: "climbed down",
  war: "went to war",
  aid: "sent aid short of war",
  allies: "found allies",
  pact: "is held by a treaty with its target",
  probe: "tried the other's strength in an incident",
};

/** How a strategy stands, in a few words: a line by how it holds, a project by its stage, a goal by the way gone. */
function standingLine(s: Strategy): string {
  const stages = STAGES[s.kind];
  if (stages && s.stage !== undefined) return `stage ${s.stage + 1} of ${stages.length}: ${STAGE_NAME[stages[s.stage]] ?? stages[s.stage]}`;
  if (NATURE[s.kind] === "standing") return standingOf(s.progress) === "held" ? "holds" : standingOf(s.progress) === "threatened" ? "under threat" : "failing";
  return `${s.progress}% there`;
}

/**
 * For the game master: what the player's country and the great powers are
 * after for decades, each with its place, how it stands, where two of them
 * pull apart and the last thing done for it. Told so that the story knows
 * it – a cabinet's speeches, a rival's fears, the yards at work – and never
 * to be set by the story.
 */
export function describeStrategies(state: GameState): string[] {
  const great = greatPowers(powers(state, landHolders(state)));
  const name = (tag: string) => en(state.countries[tag]?.name) || tag;
  const tags = [state.player, ...[...great].filter((t) => t !== state.player).sort()].filter((tag) => state.countries[tag]?.strategies?.length);
  if (!tags.length) return [];
  const line = (c: CountryState) => {
    const list = c.strategies!;
    const parts = list.map((s, i) => {
      const last = s.steps?.[s.steps.length - 1];
      return `${LABEL[labelOf(list, i)]} – ${NAME[s.kind]}${s.target ? ` (${name(s.target)})` : ""}: ${standingLine(s)}, ${s.how === "start" ? "long held" : `since ${s.since.slice(0, 4)}`}${s.guard ? `, ${name(s.guard)} stands behind its target` : ""}${last ? `; last, in ${last.date.slice(0, 4)}, it ${ACT[last.act]}` : ""}`;
    });
    const pulls = tensions(list).map((x) => `${NAME[list[x.a].kind]} against ${NAME[list[x.b].kind]} (${x.over === "peace" ? "war or peace" : "the army's money or industry's"})`);
    return `- ${name(c.tag)}${c.tag === state.player ? " (the player's)" : ""}: ${parts.join("; ")}.${pulls.length ? ` They pull apart: ${pulls.join("; ")} – the first named outweighs.` : ""}`;
  };
  return [
    "",
    "NATIONAL STRATEGIES (the engine's: what each country is after for decades, whoever governs it, in the order of what it will pay most for. A line is held, a goal is reached, a project goes by stages; the engine moves budgets, yards, atomic work and war plans by them, and a government that gives one up pays for it at home. Write of them where they show – speeches, the yards, a rival's fears – and never change them, their stage or their order):",
    ...tags.map((tag) => line(state.countries[tag])),
  ];
}
