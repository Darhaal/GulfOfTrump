import { colonialOf } from "./colonialLand";
import type { SeaCut, SeaTrade } from "./forces";
import { seaPower } from "./forces";
import { distanceKm, seaReach } from "./provinces";
import { alliesOf } from "./relations";
import type { GameState, MapIndex } from "./types";
import { SEA_SPAN, straitsOf } from "./warMeans";

/** What the sea's trade is read from: the map's provinces, their neighbours, the sea as a fleet sails it, the shores. */
export type TradeIndex = Pick<MapIndex, "regions" | "neighbors" | "sea"> & Partial<Pick<MapIndex, "coasts">>;

/**
 * The most points that stand for a squadron's home waters when its distance to a shore is measured: its stretch of the
 * metropolitan coast, thinned to points spread along it, so that each of a long coast's reaches keeps one – the United
 * States' Atlantic and Gulf coasts are one sea for its fleet [est.: a bound on the work, not a figure of the world].
 */
const HOME_POINTS = 12;

/**
 * Months in which a fleet that commands a neutral's waters halves the gap between how far it rations the neutral's
 * imports and how far the neutral depends on those waters, where the blockading side is all of its suppliers
 * (rationNeutrals; a smaller share of them slows it). Fitted on the blockade of Germany, by 1 January 1917 very few
 * supplies reaching it through the neutrals (en.wikipedia, "Blockade of Germany (1914–1919)"): with the Entente 37–38% of
 * the Dutch, Danish and Swiss suppliers on the 1914 start, their rationing reaches 0.9 in the 29 months from August 1914.
 * SPARE (engine/forces.ts) is fitted with it. The same months unwind it once the dependence is gone [est.: no measure of
 * how fast a rationing system lapses].
 */
export const RATION_MONTHS = 3.3;

/** Points along a coast, at most `n`, spread as far apart as they go: the heaviest first, then each farthest from the rest. */
function spread(points: [number, number][], n: number): [number, number][] {
  if (points.length <= n) return points;
  const out: [number, number][] = [points[0]];
  const near = points.map((p) => distanceKm(p, points[0]));
  while (out.length < n) {
    let best = 0;
    for (let i = 1; i < points.length; i++) if (near[i] > near[best]) best = i;
    out.push(points[best]);
    for (let i = 0; i < points.length; i++) near[i] = Math.min(near[i], distanceKm(points[i], points[best]));
  }
  return out;
}

const keyOf = (camp: Iterable<string>) => [...camp].sort().join("+");

/** A short fingerprint of a long key (FNV-1a), for the caches kept between turns. */
function hashOf(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}

/** One of a navy's squadrons: its share of the navy, its home points, where it sails, its distance from home to each shore. */
interface Squadron {
  share: number;
  points: [number, number][];
  reach: Set<string>;
  km: Map<string, number>;
}

/**
 * What stays the same through a war, kept between turns for each map's sea: the provinces on a strait, and each navy's
 * squadrons with their distances (while it holds the same coast and the same straits stand closed to it). Emptied when it
 * grows past CACHE_KEYS keys.
 */
const KEPT = new WeakMap<object, { straits: string[]; fleets: Map<string, Squadron[]>; shut: Map<string, Map<string, boolean>>; courses: Map<string, Set<string>[]> }>();
const CACHE_KEYS = 600;
/** The most commands (one side's fleets against another's, as strong, behind the same straits) whose shut shores and sea courses are kept. */
const COMMAND_KEYS = 48;

/** A navy's strength to two figures, as the commands kept between turns read it: a few ships lost or built leave it the same. */
const roughly = (power: number) => (power > 0 ? Number(power.toPrecision(2)) : 0);

/**
 * The sea's trade as the waters each country's ports open on let it out (engine/forces.ts seaCutsOf). A side commands
 * the waters off a shore where its fleets that sail there outweigh the other side's, each by its distance from its
 * metropolitan coast (the rule warMeans.ts `seaAt` reads, SEA_SPAN), a navy split among the seas of its home coast by its
 * ports there (Squadron). A fleet does not sail through a strait whose every
 * shore is held by others than its side: the neutrals closed theirs, and the side within holds its own – Denmark and
 * Sweden mined the Belts and the Sound in August 1914 and the Grand Fleet never entered the Baltic, which stayed open to
 * Germany's trade with Sweden while its North Sea ports were shut by the distant blockade from the war's first days
 * (en.wikipedia, "Blockade of Germany (1914–1919)"). A merchant passes a neutral's strait but not one whose shore the enemy
 * holds. Undefined without the sea as a fleet sails it.
 */
export function seaOpenings(
  state: Pick<GameState, "countries" | "regions" | "wars" | "date"> & Partial<Pick<GameState, "colonies" | "mode" | "alliances">>,
  index: TradeIndex,
): SeaTrade | undefined {
  const shores = index.sea?.shores;
  if (!shores) return undefined;
  const map = index.regions;
  const colonial = colonialOf(state, map).land;
  const gdp = (tag: string) => state.countries[tag]?.economy?.gdp ?? 0;
  const holder = (id: string) => state.regions[id]?.controller ?? "";
  // Each navy's home waters: the shores of its metropolitan land it holds.
  const homeIds = new Map<string, string[]>();
  for (const [id, r] of Object.entries(state.regions)) {
    if (!shores[id] || !map[id]?.at || r.controller !== r.owner || colonial.has(id)) continue;
    (homeIds.get(r.controller) ?? homeIds.set(r.controller, []).get(r.controller)!).push(id);
  }
  let kept = KEPT.get(shores);
  if (!kept) {
    const straits = Object.keys(shores).filter((id) => straitsOf(index, id).length > 0).sort();
    KEPT.set(shores, (kept = { straits, fleets: new Map(), shut: new Map(), courses: new Map() }));
  }
  const cache = kept;
  if (cache.fleets.size > CACHE_KEYS) cache.fleets.clear();
  if (cache.shut.size > COMMAND_KEYS) cache.shut.clear();
  if (cache.courses.size > COMMAND_KEYS) cache.courses.clear();
  const straitsHeld = hashOf(cache.straits.map(holder).join(","));
  const coastKey = (tag: string) => hashOf((homeIds.get(tag) ?? []).join(","));
  const weightOf = (id: string) => (map[id]?.pop ?? 1) * (map[id]?.inc ?? 1);
  // A navy's squadrons: its home coast cut into the seas its fleet sails between through the straits open to its side,
  // each with the navy's share its ports' output there gives it (Russia's Baltic, Black Sea and Pacific fleets; the
  // Soviet Baltic Fleet shut in the Gulf of Finland while Germany's held the Baltic, 1941–44).
  const fleets = new Map<string, Squadron[]>();
  const squadronsOf = (tag: string, camp: ReadonlySet<string>, ck: string) => {
    const key = `${tag}|${ck}`;
    let found = fleets.get(key);
    if (!found) {
      const ids = [...(homeIds.get(tag) ?? [])].sort((a, b) => weightOf(b) - weightOf(a) || (a < b ? -1 : 1));
      const closed = new Set(cache.straits.filter((x) => ![x, ...straitsOf(index, x)].some((y) => camp.has(holder(y)))));
      const k = `${tag}#${hashOf(ids.join(","))}#${hashOf([...closed].join(","))}`;
      found = cache.fleets.get(k);
      if (!found) {
        const total = ids.reduce((s, id) => s + weightOf(id), 0);
        const left = new Set(ids);
        found = [];
        for (const start of ids) {
          if (!left.has(start)) continue;
          const reach = seaReach(index, [start], (x) => closed.has(x)) ?? new Set([start]);
          const members = ids.filter((id) => left.has(id) && reach.has(id));
          for (const id of members) left.delete(id);
          const weight = members.reduce((s, id) => s + weightOf(id), 0);
          found.push({ share: total > 0 ? weight / total : 1 / ids.length, points: spread(members.map((id) => map[id].at!), HOME_POINTS), reach, km: new Map() });
        }
        cache.fleets.set(k, found);
      }
      fleets.set(key, found);
    }
    return found;
  };
  // How much of a navy is felt off a shore: each squadron that sails there, by its share and its distance from home.
  const presence = (tag: string, camp: ReadonlySet<string>, ck: string, id: string) => {
    const at = map[id]?.at;
    if (!at) return 0;
    let felt = 0;
    for (const sq of squadronsOf(tag, camp, ck)) {
      if (!sq.reach.has(id)) continue;
      let km = sq.km.get(id);
      if (km === undefined) sq.km.set(id, (km = Math.min(Infinity, ...sq.points.map((p) => distanceKm(p, at)))));
      felt += sq.share / (1 + km / SEA_SPAN);
    }
    return felt;
  };
  const floats = new Map<string, number>();
  const afloat = (camp: ReadonlySet<string>, ck: string, id: string) => {
    const key = `${ck}|${id}`;
    let sum = floats.get(key);
    if (sum === undefined) {
      sum = 0;
      for (const t of camp) {
        const power = roughly(seaPower(state, t));
        if (power > 0) sum += power * presence(t, camp, ck, id);
      }
      floats.set(key, sum);
    }
    return sum;
  };
  // The shores one camp commands against another, or shuts by holding a strait's shore.
  // A command is the same while both sides' fleets are as strong, at the same coasts, behind the same straits: its shut
  // shores and courses are kept between turns.
  const shutBy = (by: ReadonlySet<string>, against: ReadonlySet<string>) => {
    const bk = keyOf(by);
    const ak = keyOf(against);
    const fleetsKey = [...by, ...against].sort().map((t) => `${t}:${roughly(seaPower(state, t))}:${coastKey(t)}`).join(",");
    const key = `${bk}/${ak}#${hashOf(fleetsKey)}#${straitsHeld}`;
    let known = cache.shut.get(key);
    if (!known) cache.shut.set(key, (known = new Map()));
    const memo = known;
    return Object.assign((id: string) => {
      let v = memo.get(id);
      if (v === undefined) {
        const across = straitsOf(index, id);
        v = (across.length > 0 && [id, ...across].some((y) => by.has(holder(y)))) || afloat(by, bk, id) > afloat(against, ak, id);
        memo.set(id, v);
      }
      return v;
    }, { key });
  };
  // The coastal world: every country with a coast of its own, by its product.
  const coastal = [...homeIds.keys()].filter((t) => gdp(t) > 0);
  const worldBut = (out: ReadonlySet<string>) => coastal.reduce((s, t) => (out.has(t) ? s : s + gdp(t)), 0);
  const everyone = Object.keys(state.countries).reduce((s, t) => s + gdp(t), 0);
  // The share of a world a country's outlets reach past shut waters, each outlet by its output, and the partners met. The
  // courses under the same command are one for every country that sails them: an outlet within one's reach shares it.
  const holdersIn = new Map<Set<string>, Set<string>>();
  const reachOf = (
    from: readonly string[],
    shut: ((id: string) => boolean) & { key: string },
    partner: (c: string) => boolean,
    world: number,
    own?: { of: Map<string, number>; output: number[]; heads: string[] },
  ) => {
    const reachedOwn = new Set<number>();
    let courses = cache.courses.get(shut.key);
    if (!courses) cache.courses.set(shut.key, (courses = []));
    const met = new Set<string>();
    let weight = 0;
    let open = 0;
    let free = 0;
    for (const id of from) {
      if (!shores[id] || !map[id]?.at) continue;
      const w = (map[id].pop ?? 1) * (map[id].inc ?? 1);
      weight += w;
      if (shut(id)) continue;
      free += w;
      let reach = courses.find((c) => c.has(id));
      if (!reach) courses.push((reach = seaReach(index, [id], shut) ?? new Set<string>()));
      // Who holds the shores a course passes is this turn's: the land changes hands under the same command.
      let holders = holdersIn.get(reach);
      if (!holders) {
        holders = new Set<string>();
        for (const q of reach) if (!shut(q)) holders.add(holder(q));
        holdersIn.set(reach, holders);
      }
      const partners = [...holders].filter((c) => c && partner(c));
      // Its own land beyond the sea that the course reaches, each stretch of it by its output.
      let mine = 0;
      if (own?.output.length) {
        const stretches = new Set<number>();
        for (const q of reach) {
          const k = own.of.get(q);
          if (k !== undefined && !shut(q)) stretches.add(k);
        }
        for (const k of stretches) {
          mine += own.output[k];
          reachedOwn.add(k);
        }
      }
      open += w * Math.min(1, (partners.reduce((s, c) => s + gdp(c), 0) + mine) / world);
      for (const c of partners) met.add(c);
    }
    if (weight <= 0) return undefined;
    const ownTotal = own?.output.reduce((s, x) => s + x, 0) ?? 0;
    return {
      open: open / weight,
      ports: free / weight,
      met: [...met].sort(),
      own: ownTotal > 0 ? [...reachedOwn].reduce((s, k) => s + own!.output[k], 0) / ownTotal : undefined,
      ownReached: own ? [...reachedOwn].map((k) => own.heads[k]).sort() : [],
    };
  };
  // A country's own land beyond the sea, joined by land to none of its heart: its stretches joined by land, each with its
  // share of the country's output by its people and their income (Korea, Taiwan and Japan's southern conquests; India for
  // Britain; Norway for Germany from 1940). A stretch with no sea shore of its own trades through its neighbours, who are
  // partners already (the Rhodesias through South Africa and Mozambique), so it weighs nothing here. For now neither does
  // an island no course reaches (Bermuda, Mauritius, Fiji): the shore graph has no hops across the open ocean
  // (provinces.ts seaHops), an interim until it does (docs/todo.md, the shore graph's open ocean).
  let ruled: Map<string, string[]> | undefined;
  const overseasOf = (tag: string, home: ReadonlySet<string>) => {
    if (!ruled) {
      ruled = new Map();
      for (const id in state.regions) {
        if (!map[id]) continue;
        const by = state.regions[id].controller;
        const ids = ruled.get(by);
        if (ids) ids.push(id);
        else ruled.set(by, [id]);
      }
    }
    const mine = ruled.get(tag) ?? [];
    const total = mine.reduce((s, id) => s + weightOf(id), 0);
    const of = new Map<string, number>();
    const output: number[] = [];
    const heads: string[] = [];
    for (const start of mine.filter((id) => !home.has(id)).sort((a, b) => weightOf(b) - weightOf(a) || (a < b ? -1 : 1))) {
      if (of.has(start)) continue;
      const k = output.length;
      let weight = 0;
      let coast = false;
      const members = new Set([start]);
      const stack = [start];
      of.set(start, k);
      while (stack.length) {
        const id = stack.pop()!;
        weight += weightOf(id);
        if (shores[id]) coast = true;
        for (const n of index.neighbors[id] ?? []) {
          if (!of.has(n) && !home.has(n) && holder(n) === tag) {
            of.set(n, k);
            members.add(n);
            stack.push(n);
          }
        }
      }
      // Linked when a course from its shores reaches a shore beyond it (stopping at the first one).
      const near = coast ? seaReach(index, [...members].filter((id) => shores[id]), (id) => !members.has(id)) : undefined;
      const linked = !!near && [...near].some((id) => !members.has(id));
      output.push(linked && total > 0 ? (gdp(tag) * weight) / total : 0);
      heads.push(start);
    }
    return { of, output, heads };
  };
  const needs = new Map<string, { dep: number; lev: number }>();
  return {
    world: worldBut,
    open(tag, enemies, side, ports, home) {
      const own = home ? overseasOf(tag, home) : undefined;
      const world = worldBut(new Set([tag, ...enemies])) + (own?.output.reduce((s, x) => s + x, 0) ?? 0);
      if (world <= 0) return undefined;
      return reachOf(ports, shutBy(enemies, side), (c) => c !== tag && !enemies.has(c), world, own);
    },
    /**
     * How far a neutral's sea trade with the world beyond both sides crosses waters the blockading side commands against
     * the blockaded side's fleets, or shuts by a strait: its ports' share of that world past them, or, with no coast of its
     * own, its land neighbours' ports' (Switzerland's trade came through France's and Italy's). The neutral's own fleet is
     * not weighed: a neutral did not fight for its cargoes (the American protests of 1914–16 were notes). Its military
     * allies' are: none, where their fleets together outweigh the blockading side's, since an alliance binds them to fight
     * for it and a blockader does not take on the stronger alliance (Poland's sea trade in 2022, under NATO, was not
     * Russia's to ration). And the blockading side's share of its suppliers: the product of the world beyond the
     * blockaded side.
     */
    dependence(neutral, by, blockaded) {
      const key = `${neutral}|${keyOf(by)}|${keyOf(blockaded)}`;
      const had = needs.get(key);
      if (had) return had;
      let outlets = homeIds.get(neutral) ?? [];
      if (!outlets.length) {
        const near = new Set<string>();
        for (const [id, r] of Object.entries(state.regions)) {
          if (r.controller !== neutral) continue;
          for (const n of index.neighbors[id] ?? []) {
            const c = holder(n);
            if (c && c !== neutral) near.add(c);
          }
        }
        outlets = [...near].sort().flatMap((c) => homeIds.get(c) ?? []);
      }
      const out = new Set([neutral, ...by, ...blockaded]);
      const world = worldBut(out);
      // One command for every neutral of a blockade, so their courses are shared (`reachOf`).
      const allies = [...(state.alliances ? alliesOf({ alliances: state.alliances }, neutral) : [])].filter((t) => state.countries[t] && !by.has(t) && !blockaded.has(t));
      const guarded = allies.length > 0 && allies.reduce((s, t) => s + seaPower(state, t), 0) > [...by].reduce((s, t) => s + seaPower(state, t), 0);
      const reading = world > 0 && !guarded ? reachOf(outlets, shutBy(by, blockaded), (c) => !out.has(c), world) : undefined;
      const suppliers = everyone - gdp(neutral) - [...blockaded].reduce((s, t) => s + gdp(t), 0);
      const lev = suppliers > 0 ? Math.min(1, [...by].reduce((s, t) => s + gdp(t), 0) / suppliers) : 0;
      const result = { dep: reading ? Math.min(1, Math.max(0, 1 - reading.open)) : 0, lev };
      needs.set(key, result);
      return result;
    },
  };
}

/**
 * Each neutral's rationing (GameState.rationed) after `months`: it closes on how far the neutral depends on waters a
 * blockading side commands (SeaCut.rations), at a pace the blockading side's share of the neutral's suppliers sets
 * (RATION_MONTHS: the Netherlands Overseas Trust from November 1914, agreements with the northern neutrals and preclusive
 * buying from 1916, en.wikipedia, "Blockade of Germany (1914–1919)"), and lapses when the dependence goes – the fleet
 * loses those waters, or the neutral no longer trades through them. Grows only while some fleet commands them.
 */
export function rationNeutrals(prev: Readonly<Record<string, number>> | undefined, cuts: ReadonlyMap<string, SeaCut>, months: number): Record<string, number> | undefined {
  const aims = new Map<string, { dep: number; lev: number }>();
  for (const c of cuts.values()) {
    for (const [n, r] of Object.entries(c.rations ?? {})) {
      const had = aims.get(n);
      if (!had || r.dep > had.dep) aims.set(n, r);
    }
  }
  const out: Record<string, number> = {};
  for (const n of [...new Set([...Object.keys(prev ?? {}), ...aims.keys()])].sort()) {
    const was = prev?.[n] ?? 0;
    const aim = aims.get(n) ?? { dep: 0, lev: 1 };
    const pace = was < aim.dep ? aim.lev : 1;
    const now = aim.dep + (was - aim.dep) * 2 ** (-(Math.max(0, months) * pace) / RATION_MONTHS);
    // A grip still closing is kept however small, so a slow one grows over short turns; one lapsing goes under half a percent.
    const kept = Math.round(Math.min(1, now) * 1e4) / 1e4;
    if (kept > 0 && (now < aim.dep || now >= 0.005)) out[n] = kept;
  }
  return Object.keys(out).length ? out : undefined;
}
