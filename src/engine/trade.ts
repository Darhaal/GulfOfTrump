import { z } from "zod";
import { colonyLand } from "./colonialLand";
import { peopleIn } from "./population";
import type { AppliedChange, GameState, MapRegion, Sanction, ScenarioId } from "./types";

/**
 * Trade between countries. Who trades with whom follows a gravity model:
 * big economies close to each other trade most; war stops trade, a truce
 * barely lets it resume, sanctions choke it, and a shared trade bloc,
 * union or alliance makes it easier. Each country sells abroad a share of
 * its GDP that grows with the era. Sanctions cut a country's imports by the
 * share that came from those who impose them — the engine's trade cut,
 * beside the blockades the model reports.
 */

/** Exports as a share of GDP in each era, for an economy of middling size; big ones trade less of their output, small ones more. */
const OPENNESS: Record<ScenarioId, number> = { "1914": 0.14, "1933": 0.07, "1939": 0.08, "1950": 0.1, "1957": 0.11, "1964": 0.12, "1973": 0.15, "1979": 0.17, "1991": 0.18, "1999": 0.24, "2014": 0.3, "2022": 0.28 };

/** How much distance hurts trade: well above 1, so neighbours matter more than distant giants. */
const DISTANCE = 1.3;

/** Blocs this big are world bodies (the UN, the League of Nations), not trading clubs. */
const WORLD_BODY = 60;

export const SANCTION_SCOPES = ["partial", "full"] as const;

const tag = z.string().trim().min(1).max(80);

/** Sanctions imposed or lifted in a turn (merged into OutcomeSchema as `sanctions`). */
export const sanctionsField = z
  .array(z.object({ by: tag, against: tag, scope: z.enum(SANCTION_SCOPES).catch("partial").default("partial"), lifted: z.boolean().catch(false).default(false) }))
  .max(12)
  .default([]);

export interface Partner {
  tag: string;
  /** $bn a year. */
  value: number;
  share: number;
}

export interface TradeBook {
  /** $bn a year sold abroad. */
  exports: number;
  imports: number;
  toward: Partner[];
  from: Partner[];
}

type Point = [number, number];

/**
 * Where each country's own people live: around its most populous province
 * at home, within 1,500 km – its centre for distances. An empire's centre
 * averaged with its far colonies lands nowhere (the Netherlands of 1950, with
 * New Guinea and Suriname, "lived" in Iran); one put at its most populous
 * colony lives there (the Netherlands of 1939 in Java and France in
 * Indochina, far from Germany at their borders), so a colony's land – a
 * live one's, the calendar's before the game keeps them, and land far over
 * the sea (engine/colonialLand.ts colonyLand) – is no home while the
 * metropole has any.
 */
export function countryCentres(state: Pick<GameState, "regions"> & Partial<Pick<GameState, "colonies" | "date">>, map: Record<string, MapRegion>): Map<string, Point> {
  const colonial = colonyLand(state, map);
  const places = new Map<string, { at: Point; w: number; home: boolean }[]>();
  for (const id in state.regions) {
    const r = state.regions[id];
    const p = map[id];
    if (!p?.at) continue;
    const place = { at: p.at, w: Math.max(1, peopleIn(r, p)), home: !colonial.has(id) };
    const list = places.get(r.owner);
    if (list) list.push(place);
    else places.set(r.owner, [place]);
  }
  const out = new Map<string, Point>();
  for (const [tag, list] of places) {
    // Home is around the most populous province of the metropole: an empire averaged with its far colonies would land
    // nowhere.
    const homeland = list.some((p) => p.home) ? list.filter((p) => p.home) : list;
    const top = homeland.reduce((a, b) => (b.w > a.w ? b : a));
    let x = 0;
    let y = 0;
    let w = 0;
    for (const p of homeland) {
      if (distanceKm(p.at, top.at) > HOME_KM) continue;
      x += p.at[0] * p.w;
      y += p.at[1] * p.w;
      w += p.w;
    }
    out.set(tag, [x / w, y / w]);
  }
  return out;
}

/** How far from its most populous province a country's home reaches, for its centre. */
const HOME_KM = 1500;

export const distanceKm = (a: Point, b: Point) => {
  const rad = Math.PI / 180;
  const h = Math.sin(((b[1] - a[1]) * rad) / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(((b[0] - a[0]) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
};

/**
 * How freely a country can trade with each other: 0 at war (the first war between them decides, a little in a truce), a
 * little under full sanctions, more in a bloc together – each bloc they share in turn. Read once for the row from the
 * wars, sanctions and blocs `a` is part of, rather than every list for every pair.
 */
export function frictionRow(state: Pick<GameState, "wars" | "alliances" | "sanctions">, a: string): (b: string) => number {
  const war = new Map<string, number>();
  for (const w of state.wars) {
    const at = w.truce ? 0.2 : 0;
    if (w.attackers.includes(a)) for (const b of w.defenders) if (!war.has(b)) war.set(b, at);
    if (w.defenders.includes(a)) for (const b of w.attackers) if (!war.has(b)) war.set(b, at);
  }
  const cap = new Map<string, number>();
  for (const s of state.sanctions ?? []) {
    // Sectoral measures bar finance, arms and technology, not the trade at large (Sanction.scope).
    if (s.scope === "sectoral") continue;
    const x = s.scope === "full" ? 0.05 : 0.5;
    if (s.by === a) cap.set(s.against, Math.min(cap.get(s.against) ?? 1, x));
    if (s.against === a && s.by !== a) cap.set(s.by, Math.min(cap.get(s.by) ?? 1, x));
  }
  const ease = new Map<string, number[]>();
  for (const bloc of state.alliances) {
    if (bloc.members.length >= WORLD_BODY || !bloc.members.includes(a)) continue;
    const x = bloc.kind === "trade" ? 1.8 : bloc.kind === "organization" ? 1.3 : 1.15;
    for (const b of new Set(bloc.members)) {
      const list = ease.get(b);
      if (list) list.push(x);
      else ease.set(b, [x]);
    }
  }
  return (b) => {
    const atWar = war.get(b);
    if (atWar !== undefined) return atWar;
    let f = cap.get(b) ?? 1;
    for (const x of ease.get(b) ?? []) f *= x;
    return f;
  };
}

type TradeState = Pick<GameState, "countries" | "regions" | "wars" | "alliances" | "sanctions" | "scenarioId"> & { deals?: GameState["deals"]; player?: string };

/** Every country's trade this year: totals and its main partners each way. */
export function tradeBooks(state: TradeState, map: Record<string, MapRegion>): Map<string, TradeBook> {
  return booksFrom(tradeFlows(state, map), null);
}

/** What each country sells each other this year, by gravity, the signed deals on top: the rows the books are kept from. */
function tradeFlows(state: TradeState, map: Record<string, MapRegion>): Map<string, Map<string, number>> {
  const at = countryCentres(state, map);
  const tags = Object.keys(state.countries).filter((t) => (state.countries[t].economy?.gdp ?? 0) > 0 && at.has(t));
  const gdp = (t: string) => state.countries[t].economy!.gdp;
  const openness = OPENNESS[state.scenarioId];
  const sizes = tags.map(gdp).sort((a, b) => a - b);
  const median = sizes[Math.floor(sizes.length / 2)] || 1;
  // The United States sells about a tenth of its output abroad, a small island nation half.
  const exportShare = (t: string) => openness * Math.min(2.2, Math.max(0.45, (gdp(t) / median) ** -0.12));
  // weight[i][j]: how much of i's exports go to j, before normalising.
  const flows = new Map<string, Map<string, number>>();
  const pull = new Map(tags.map((j) => [j, gdp(j) ** 0.8] as const));
  for (const i of tags) {
    const row = new Map<string, number>();
    const friction = frictionRow(state, i);
    const from = at.get(i)!;
    let total = 0;
    for (const j of tags) {
      if (i === j) continue;
      const w = (pull.get(j)! * friction(j)) / Math.max(300, distanceKm(from, at.get(j)!)) ** DISTANCE;
      if (w <= 0) continue;
      row.set(j, w);
      total += w;
    }
    const exports = gdp(i) * exportShare(i);
    for (const [j, w] of row) row.set(j, total > 0 ? (exports * w) / total : 0);
    flows.set(i, row);
  }
  // Signed deals are trade on top of the ordinary flow.
  for (const d of state.deals ?? []) {
    if (d.status !== "active" || !state.player) continue;
    const [i, j] = d.side === "sell" ? [state.player, d.partner] : [d.partner, state.player];
    const row = flows.get(i);
    if (row && tags.includes(j)) row.set(j, (row.get(j) ?? 0) + d.value * (1 + d.premium / 100));
  }
  return flows;
}

/**
 * The books of every country trading (`only` null), or of only these: totals and main partners each way, summed in the
 * flows' order either way, so a country's book is the same however many are kept.
 */
function booksFrom(flows: Map<string, Map<string, number>>, only: ReadonlySet<string> | null): Map<string, TradeBook> {
  const books = new Map<string, TradeBook>();
  for (const i of flows.keys()) if (!only || only.has(i)) books.set(i, { exports: 0, imports: 0, toward: [], from: [] });
  for (const [i, row] of flows) {
    const seller = books.get(i);
    for (const [j, value] of row) {
      if (seller) {
        seller.exports += value;
        seller.toward.push({ tag: j, value, share: 0 });
      }
      const buyer = books.get(j);
      if (buyer) {
        buyer.imports += value;
        buyer.from.push({ tag: i, value, share: 0 });
      }
    }
  }
  for (const book of books.values()) {
    const top = (list: Partner[], total: number) =>
      list
        .sort((a, b) => b.value - a.value)
        .slice(0, 8)
        .map((p) => ({ ...p, value: Math.round(p.value * 100) / 100, share: total > 0 ? Math.round((p.value / total) * 1000) / 10 : 0 }));
    book.toward = top(book.toward, book.exports);
    book.from = top(book.from, book.imports);
    book.exports = Math.round(book.exports * 100) / 100;
    book.imports = Math.round(book.imports * 100) / 100;
  }
  return books;
}

/**
 * Where each listed country's exports go, as shares of all it sells abroad,
 * by the same gravity as tradeBooks but only for the rows asked for: how
 * much a government depends on each market, cheaply enough to ask every turn.
 */
export function exportShares(state: Pick<GameState, "countries" | "regions" | "wars" | "alliances" | "sanctions">, tags: Iterable<string>, at: Map<string, Point>): Map<string, Map<string, number>> {
  const others = Object.keys(state.countries).filter((t) => (state.countries[t].economy?.gdp ?? 0) > 0 && at.has(t));
  const out = new Map<string, Map<string, number>>();
  for (const i of tags) {
    if (!at.has(i)) continue;
    // The friction of this row, read once from the wars, sanctions and blocs i is part of (as frictionRow() does).
    const war = new Map<string, number>();
    for (const w of state.wars) {
      const side = w.attackers.includes(i) ? w.defenders : w.defenders.includes(i) ? w.attackers : null;
      for (const j of side ?? []) if (!war.has(j)) war.set(j, w.truce ? 0.2 : 0);
    }
    const cap = new Map<string, number>();
    for (const s of state.sanctions ?? []) {
      const j = s.by === i ? s.against : s.against === i ? s.by : null;
      if (j) cap.set(j, Math.min(cap.get(j) ?? 1, s.scope === "full" ? 0.05 : 0.5));
    }
    const ease = new Map<string, number>();
    for (const bloc of state.alliances) {
      if (bloc.members.length >= WORLD_BODY || !bloc.members.includes(i)) continue;
      const x = bloc.kind === "trade" ? 1.8 : bloc.kind === "organization" ? 1.3 : 1.15;
      for (const j of bloc.members) if (j !== i) ease.set(j, (ease.get(j) ?? 1) * x);
    }
    const row = new Map<string, number>();
    let total = 0;
    for (const j of others) {
      if (i === j) continue;
      const f = war.get(j) ?? (cap.get(j) ?? 1) * (ease.get(j) ?? 1);
      const w = (state.countries[j].economy!.gdp ** 0.8 * f) / Math.max(300, distanceKm(at.get(i)!, at.get(j)!)) ** DISTANCE;
      if (w <= 0) continue;
      row.set(j, w);
      total += w;
    }
    for (const [j, w] of row) row.set(j, total > 0 ? w / total : 0);
    out.set(i, row);
  }
  return out;
}

/**
 * Sanctions imposed together with allies (engine/joint.ts) bite harder: the
 * goods no longer come round through the partner's ports and banks, so a
 * sanctioner's share of the target's trade counts half again.
 */
export const JOINT_BITE = 1.5;
/** The sanctions that cut trade: sectoral measures bar finance, arms and technology, not the trade at large (Sanction.scope). */
const trading = (list: readonly Sanction[] | undefined) => (list ?? []).filter((s) => s.scope !== "sectoral");
const bite = (s: Sanction) => (s.scope === "full" ? 1 : 0.5) * (s.joint ? JOINT_BITE : 1);

/**
 * The share of each country's imports cut off by sanctions: what came from
 * those who sanction it, all of it under full sanctions and half under
 * partial ones (half again under sanctions imposed together), judged on
 * trade as it would be without the sanctions.
 */
export function sanctionCuts(state: Pick<GameState, "countries" | "regions" | "wars" | "alliances" | "sanctions" | "scenarioId">, map: Record<string, MapRegion>): Map<string, number> {
  const out = new Map<string, number>();
  const sanctions = trading(state.sanctions);
  if (!sanctions.length) return out;
  const targets = new Set(sanctions.map((s) => s.against));
  const free = booksFrom(tradeFlows({ ...state, sanctions: [] }, map), targets);
  for (const target of targets) {
    const book = free.get(target);
    if (!book || book.imports <= 0) continue;
    let cut = 0;
    for (const s of sanctions.filter((x) => x.against === target)) {
      const p = book.from.find((x) => x.tag === s.by);
      if (p) cut += (p.value / book.imports) * bite(s);
    }
    out.set(target, Math.min(0.9, Math.round(cut * 100) / 100));
  }
  return out;
}

/**
 * Share of each sanctioned country's exports that its sanctioners stop
 * buying: all of their purchases under full sanctions and half under partial
 * ones, judged on trade as it would be without the sanctions. Where the goods
 * find other buyers is the economy's to judge (engine/economy.ts).
 */
export function sanctionExportCuts(state: Pick<GameState, "countries" | "regions" | "wars" | "alliances" | "sanctions" | "scenarioId">, map: Record<string, MapRegion>): Map<string, number> {
  const out = new Map<string, number>();
  const sanctions = trading(state.sanctions);
  if (!sanctions.length) return out;
  const targets = new Set(sanctions.map((s) => s.against));
  const free = booksFrom(tradeFlows({ ...state, sanctions: [] }, map), targets);
  for (const target of targets) {
    const book = free.get(target);
    if (!book || book.exports <= 0) continue;
    let cut = 0;
    for (const s of sanctions.filter((x) => x.against === target)) {
      const p = book.toward.find((x) => x.tag === s.by);
      if (p) cut += (p.value / book.exports) * bite(s);
    }
    out.set(target, Math.min(0.9, Math.round(cut * 100) / 100));
  }
  return out;
}

/** Sanctions the turn imposes or lifts, between countries that exist. */
export function applySanctions(next: GameState, changes: z.infer<typeof sanctionsField>, ctx: { to: string }, applied: AppliedChange[]): void {
  let list: Sanction[] = [...(next.sanctions ?? [])];
  for (const c of changes) {
    if (c.by === c.against || !next.countries[c.by] || !next.countries[c.against]) continue;
    const existing = list.find((s) => s.by === c.by && s.against === c.against);
    if (c.lifted) {
      if (!existing) continue;
      list = list.filter((s) => s !== existing);
      applied.push({ kind: "sanction", by: c.by, against: c.against, change: "lifted" });
    } else if (!existing || existing.scope !== c.scope) {
      list = [...list.filter((s) => s !== existing), { by: c.by, against: c.against, scope: c.scope, since: ctx.to, ...(existing?.joint ? { joint: existing.joint } : {}), ...(existing?.answers ? { answers: existing.answers } : {}) }];
      applied.push({ kind: "sanction", by: c.by, against: c.against, change: c.scope });
    }
  }
  next.sanctions = list.length ? list : undefined;
  if (!next.sanctions) delete next.sanctions;
}

/** The player imposes, changes or lifts sanctions on a country, at once. */
export function setSanction(state: GameState, against: string, scope: Sanction["scope"] | null, now = new Date()): GameState {
  const rest = (state.sanctions ?? []).filter((s) => !(s.by === state.player && s.against === against));
  const sanctions = scope ? [...rest, { by: state.player, against, scope, since: state.date }] : rest;
  return { ...state, sanctions, updatedAt: now.toISOString() };
}
