import type { GeoPath, GeoProjection } from "d3-geo";
import type { MultiPolygon, Polygon } from "geojson";
import { merge } from "topojson-client";
import type { GeometryObject } from "topojson-specification";
import { peopleIn } from "@/engine/population";
import type { AppliedChange, MapRegion, RegionState } from "@/engine/types";
import type { RegionTopology } from "@/lib/maps";
import { spreadOf, type Spread } from "./geometry";
import { finish, type Steps } from "./steps";

type Point = [number, number];

const propsOf = (g: GeometryObject) => (g as GeometryObject<MapRegion>).properties as MapRegion;

export interface CountryLabel {
  tag: string;
  x: number;
  y: number;
  size: number;
  /**
   * The land's long axis, which the name lies along: its angle in degrees (clockwise from east, between -90 and 90),
   * and the lengths of the long and the short axis of the ellipse with the same spread, in map units.
   */
  angle: number;
  long: number;
  wide: number;
  /** The provinces of the land the name sits on: the holder's home. */
  core: string[];
}

/**
 * One name per holder, on its home: of the stretches of land it holds
 * (provinces joined by a border), the one with the most of its own people.
 * Land it only occupies counts a quarter and empty land by its area, so
 * "Germany" stays over Germany when Germany also holds Greenland, and
 * "France" over France rather than the Sahara.
 *
 * `pieces`, when given, measures the joined land instead of topojson's merge
 * and d3's path (the map's own geometry does it faster, the same way).
 */
export function countryLabels(
  topology: RegionTopology,
  adjacency: number[][],
  regions: Record<string, RegionState>,
  path: GeoPath,
  pieces?: (geoms: GeometryObject[]) => { area: number; centroid: Point; spread: Spread }[],
): CountryLabel[] {
  return finish(countryLabelSteps(topology, adjacency, regions, path, pieces));
}

/** countryLabels in steps (steps.ts): a step per holder measured, after the homes of all of them are found. */
export function* countryLabelSteps(
  topology: RegionTopology,
  adjacency: number[][],
  regions: Record<string, RegionState>,
  path: GeoPath,
  pieces?: (geoms: GeometryObject[]) => { area: number; centroid: Point; spread: Spread }[],
): Steps<CountryLabel[]> {
  const geoms = topology.objects.regions.geometries as GeometryObject[];
  // Each province's holder as a number, -1 for none: a holder's provinces are one value, not a set per holder.
  const byHolder = new Map<string, number[]>();
  const holderOf = new Int32Array(geoms.length).fill(-1);
  const holderIds = new Map<string, number>();
  geoms.forEach((g, i) => {
    const holder = regions[propsOf(g).id]?.controller;
    if (!holder) return;
    let h = holderIds.get(holder);
    if (h === undefined) holderIds.set(holder, (h = holderIds.size));
    holderOf[i] = h;
    const list = byHolder.get(holder) ?? [];
    list.push(i);
    byHolder.set(holder, list);
  });
  // A province belongs to one holder, so one record of the provinces reached serves them all.
  const seen = new Uint8Array(geoms.length);
  const homes: [string, number[]][] = [];
  for (const [tag, list] of byHolder) {
    const mine = holderIds.get(tag)!;
    let best: number[] = [];
    let bestScore = -1;
    for (const start of list) {
      if (seen[start]) continue;
      const part = [start];
      seen[start] = 1;
      for (let j = 0; j < part.length; j++) {
        for (const n of adjacency[part[j]] ?? []) {
          if (holderOf[n] === mine && !seen[n]) {
            seen[n] = 1;
            part.push(n);
          }
        }
      }
      let score = 0;
      for (const i of part) {
        const p = propsOf(geoms[i]);
        score += (regions[p.id]?.owner === tag ? 1 : 0.25) * (peopleIn(regions[p.id], p) + p.area / 1000);
      }
      if (score > bestScore) {
        bestScore = score;
        best = part;
      }
    }
    homes.push([tag, best]);
  }
  yield;
  const out: CountryLabel[] = [];
  for (const [tag, best] of homes) {
    yield;
    if (!best.length) continue;
    // The largest piece of the joined land carries the name.
    let area = 0;
    let centre: Point | null = null;
    let spread: Spread = [0, 0, 0];
    if (pieces) {
      for (const piece of pieces(best.map((i) => geoms[i]))) {
        if (piece.area > area) {
          area = piece.area;
          centre = piece.centroid;
          spread = piece.spread;
        }
      }
    } else {
      const merged = merge(topology as never, best.map((i) => geoms[i]) as never) as MultiPolygon;
      let polygon: Polygon | null = null;
      for (const coordinates of merged.coordinates) {
        const candidate: Polygon = { type: "Polygon", coordinates };
        const a = path.area(candidate);
        if (a > area) {
          area = a;
          polygon = candidate;
        }
      }
      if (polygon) {
        centre = path.centroid(polygon) as Point;
        const projection = path.projection() as GeoProjection | null;
        if (projection) spread = spreadOf(polygon, projection);
      }
    }
    if (!centre) continue;
    const [x, y] = centre;
    if (Number.isFinite(x) && Number.isFinite(y)) out.push({ tag, x, y, size: Math.sqrt(area), ...axisOf(spread, area), core: best.map((i) => propsOf(geoms[i]).id) });
  }
  return out;
}

/**
 * The long axis of an area's spread: the ellipse with the same second moments has semi-axes of twice the square roots of
 * their principal values. Lands measured without a spread (none so far) get a circle of their area.
 */
function axisOf([xx, yy, xy]: Spread, area: number): { angle: number; long: number; wide: number } {
  const mean = (xx + yy) / 2;
  const half = Math.sqrt(((xx - yy) / 2) ** 2 + xy * xy);
  const major = mean + half;
  const minor = Math.max(0, mean - half);
  if (!(major > 0)) {
    const d = 2 * Math.sqrt(area / Math.PI);
    return { angle: 0, long: d, wide: d };
  }
  let angle = (Math.atan2(2 * xy, xx - yy) / 2) * (180 / Math.PI);
  if (angle > 90) angle -= 180;
  if (angle <= -90) angle += 180;
  return { angle, long: 4 * Math.sqrt(major), wide: 4 * Math.sqrt(minor) };
}

/** "war" when two holders fight each other, "truce" while a ceasefire holds, null otherwise. */
export function hostility(wars: { attackers: string[]; defenders: string[]; truce?: unknown }[]): (a: string, b: string) => "war" | "truce" | null {
  const pairs = new Map<string, "war" | "truce">();
  for (const war of wars) {
    const state = war.truce ? "truce" : "war";
    for (const a of war.attackers) {
      for (const d of war.defenders) {
        for (const key of [`${a}|${d}`, `${d}|${a}`]) if (pairs.get(key) !== "war") pairs.set(key, state);
      }
    }
  }
  return (a, b) => pairs.get(`${a}|${b}`) ?? null;
}

export type MoveKind = "take" | "push" | "free";

/** How a province changed in a turn, for its highlight. */
export interface ChangedProvince {
  /** Who gained it (or, for a push, who pushed). */
  by: string;
  kind: MoveKind | "annex" | "hold";
  /** The side pushed back, when the holder of a contested province gained ground. */
  against?: string;
  /** Who held it before: the side it was taken, freed or pushed from. */
  from?: string;
}

export interface TurnMove {
  key: string;
  by: string;
  kind: MoveKind;
  from: Point;
  to: Point;
  /** Provinces in this push. */
  count: number;
  /** No land of the mover borders it: a landing. */
  sea: boolean;
  /** The provinces of this push, for its card on the map. */
  regions: string[];
  /** The side it was against: who held most of them before, or the side the holder threw back. */
  against?: string;
  /** The holder throwing the other side back, rather than a side pushing in. */
  back?: boolean;
}

export interface TurnMovesOptions {
  /** The most arrows drawn, the largest pushes first; every one by default. */
  limit?: number;
  /**
   * The map as it stood before the turn (engine/history.ts undoTurn): a push
   * starts from the land its side held then, which the map after the turn,
   * or after later turns, may no longer show.
   */
  before?: Record<string, RegionState>;
}

/**
 * The turn's changes as the map tells them: every province that changed
 * hands or where the front moved, and arrows — one per stretch of land a side
 * took or pushed into, from the land it held next to it before the turn (or,
 * for a landing, from its nearest province), and one per stretch where the
 * holder threw the other side back, towards the land the other side holds.
 */
export function turnMoves(
  applied: AppliedChange[],
  regions: Record<string, RegionState>,
  centre: (id: string) => Point | undefined,
  neighbours: (id: string) => string[],
  { limit = Infinity, before }: TurnMovesOptions = {},
): { changed: Map<string, ChangedProvince>; moves: TurnMove[] } {
  const changed = new Map<string, ChangedProvince>();
  for (const c of applied) {
    // An entry from before provinces names whole-country regions the map no longer has.
    if ("region" in c && !regions[c.region]) continue;
    if (c.kind === "occupy" && c.from !== c.to) changed.set(c.region, { by: c.to, kind: "take", from: c.from });
    else if (c.kind === "liberate" && c.peaceful) changed.set(c.region, { by: c.to, kind: "annex" });
    else if (c.kind === "liberate") changed.set(c.region, { by: c.to, kind: "free", from: c.from });
    else if (c.kind === "annex" && c.from !== c.to) changed.set(c.region, { by: c.to, kind: "annex" });
    else if (c.kind === "contest") {
      // A smaller share than before: the holder won ground back.
      const back = c.held !== undefined && c.was !== undefined && c.held < c.was;
      changed.set(c.region, back ? { by: c.holder, kind: "hold", against: c.by } : { by: c.by, kind: "push", from: c.holder });
    } else if (c.kind === "repel" && !c.settled) changed.set(c.region, { by: c.holder, kind: "hold", against: c.by });
    // A front a peace closed is no push: no arrow, no changed province.
  }

  // Where a side stood before the turn: the map before it, or else today's without what the turn changed.
  const stood = (id: string, side: string) => (before ? before[id]?.controller === side : regions[id]?.controller === side && !changed.has(id));
  const nearest = (side: string, to: Point): Point | undefined => {
    let best: Point | undefined;
    let bestDist = Infinity;
    for (const id of Object.keys(before ?? regions)) {
      if (!stood(id, side)) continue;
      const c = centre(id);
      if (!c) continue;
      const d = (c[0] - to[0]) ** 2 + (c[1] - to[1]) ** 2;
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    return best;
  };

  // Stretches of land one side took, freed or pushed into the same way, and stretches where a holder threw the same enemy back.
  const groups = new Map<string, string[]>();
  for (const [id, c] of changed) {
    if (c.kind === "annex") continue;
    const key = c.kind === "hold" ? `${c.by}|hold|${c.against ?? ""}` : `${c.by}|${c.kind}`;
    groups.set(key, [...(groups.get(key) ?? []), id]);
  }
  const moves: TurnMove[] = [];
  for (const [key, ids] of groups) {
    const [by, kind, against] = key.split("|") as [string, MoveKind | "hold", string | undefined];
    const pending = new Set(ids);
    for (const start of ids) {
      if (!pending.has(start)) continue;
      const part = [start];
      pending.delete(start);
      for (let j = 0; j < part.length; j++) {
        for (const n of neighbours(part[j])) {
          if (pending.has(n)) {
            pending.delete(n);
            part.push(n);
          }
        }
      }
      const target = mean(part.map(centre));
      if (!target) continue;
      const inPart = new Set(part);
      if (kind === "hold") {
        // The holder pushing the other side back: from the stretch towards the land the other side held next to it, or its nearest.
        if (!against) continue;
        const edge = new Set<string>();
        for (const id of part) for (const n of neighbours(id)) if (!inPart.has(n) && (before ?? regions)[n]?.controller === against) edge.add(n);
        const enemy = mean([...edge].map(centre)) ?? nearest(against, target);
        if (!enemy || (enemy[0] === target[0] && enemy[1] === target[1])) continue;
        const to: Point = [target[0] + (enemy[0] - target[0]) * 0.7, target[1] + (enemy[1] - target[1]) * 0.7];
        moves.push({ key: `${key}|${start}`, by, kind: "push", from: target, to, count: part.length, sea: false, regions: part, against, back: true });
        continue;
      }
      // Where the push came from: the mover's own land on the edge of the stretch.
      const edge = new Set<string>();
      for (const id of part) for (const n of neighbours(id)) if (!inPart.has(n) && stood(n, by)) edge.add(n);
      let source = mean([...edge].map(centre));
      let sea = false;
      if (!source) {
        // A landing: from the mover's nearest province.
        source = nearest(by, target);
        sea = true;
      }
      if (!source || (source[0] === target[0] && source[1] === target[1])) continue;
      const from = mostOf(part.map((id) => changed.get(id)?.from));
      moves.push({ key: `${key}|${start}`, by, kind, from: source, to: target, count: part.length, sea, regions: part, ...(from ? { against: from } : {}) });
    }
  }
  moves.sort((a, b) => b.count - a.count);
  return { changed, moves: moves.slice(0, limit) };
}

/**
 * Where a formation's headquarters stands: of the provinces it stands in,
 * the one nearest their middle, so the marker sits on its own ground even
 * when the formation holds a long, bent line.
 */
/**
 * Where a formation's headquarters may stand: those of its provinces the player holds behind its lines; when the
 * whole sector is in the enemy's hands or fought over, the held province nearest its middle.
 */
export function headquartersGround(provinces: string[], held: Set<string>, centre: (id: string) => Point | undefined): string[] {
  const behind = provinces.filter((id) => held.has(id));
  if (behind.length) return behind;
  const middle = mean(provinces.map(centre));
  if (!middle) return [];
  let best: string | undefined;
  let bestDist = Infinity;
  for (const id of held) {
    const p = centre(id);
    if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
    const d = (p[0] - middle[0]) ** 2 + (p[1] - middle[1]) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = id;
    }
  }
  return best ? [best] : [];
}

export function headquartersAt(provinces: string[], centre: (id: string) => Point | undefined): { region: string; at: Point } | null {
  const points = provinces.map((id) => [id, centre(id)] as const).filter((p): p is readonly [string, Point] => Boolean(p[1]) && Number.isFinite(p[1]![0]) && Number.isFinite(p[1]![1]));
  const middle = mean(points.map(([, p]) => p));
  if (!middle) return null;
  let best = points[0];
  let bestDist = Infinity;
  for (const p of points) {
    const d = (p[1][0] - middle[0]) ** 2 + (p[1][1] - middle[1]) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return { region: best[0], at: best[1] };
}

/** The value most of a list has, if any. */
function mostOf(values: (string | undefined)[]): string | undefined {
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best: string | undefined;
  for (const [v, n] of counts) if (best === undefined || n > counts.get(best)!) best = v;
  return best;
}

function mean(points: (Point | undefined)[]): Point | undefined {
  const list = points.filter((p): p is Point => Boolean(p) && Number.isFinite(p![0]) && Number.isFinite(p![1]));
  if (!list.length) return undefined;
  return [list.reduce((s, p) => s + p[0], 0) / list.length, list.reduce((s, p) => s + p[1], 0) / list.length];
}

/**
 * An arrow from a to b as SVG paths in map units: a gentle curve (one bend, a
 * few percent of its length) and its
 * head. `head` is the head's length in map units (screen pixels / zoom).
 * A push across a short border would make a stub, so an arrow is at least
 * five heads long, reaching back along its direction. The line stops
 * `inset` heads short of the point (at the head's base by default); `angle`
 * is the head's direction in degrees, for a head drawn on its own.
 */
export function arrowPath(to: Point, origin: Point, head: number, inset = 1): { line: string; tip: string; angle: number } {
  let dx = to[0] - origin[0];
  let dy = to[1] - origin[1];
  let length = Math.hypot(dx, dy) || 1;
  const ux = dx / length;
  const uy = dy / length;
  if (length < head * 5) {
    length = head * 5;
    dx = ux * length;
    dy = uy * length;
  }
  const from: Point = [to[0] - dx, to[1] - dy];
  // Bend a little to one side, so arrows read as movement, not as lines on the map; gently, never into a loop.
  const bend = Math.min(length * 0.08, head * 1.5);
  const cx = (from[0] + to[0]) / 2 - uy * bend;
  const cy = (from[1] + to[1]) / 2 + ux * bend;
  // The head points along the curve's last stretch.
  const tx = to[0] - cx;
  const ty = to[1] - cy;
  const tl = Math.hypot(tx, ty) || 1;
  const hx = tx / tl;
  const hy = ty / tl;
  const base: Point = [to[0] - hx * head, to[1] - hy * head];
  const half = head * 0.5;
  const tip = `M${to[0]},${to[1]}L${base[0] - hy * half},${base[1] + hx * half}L${base[0] + hy * half},${base[1] - hx * half}Z`;
  const end: Point = [to[0] - hx * head * inset, to[1] - hy * head * inset];
  return { line: `M${from[0]},${from[1]}Q${cx},${cy} ${end[0]},${end[1]}`, tip, angle: (Math.atan2(hy, hx) * 180) / Math.PI };
}

/** The provinces a turn changed: taken, freed, annexed, fought over or held. */
export function changedRegions(applied: AppliedChange[]): string[] {
  const ids = new Set<string>();
  for (const c of applied) {
    if (c.kind === "occupy" || c.kind === "liberate" || c.kind === "annex" || c.kind === "contest" || c.kind === "repel") ids.add(c.region);
  }
  return [...ids];
}

/** The rings of an SVG path as d3-geo writes it ("M x,y L x,y … Z"). */
export function pathRings(d: string): Point[][] {
  const rings: Point[][] = [];
  for (const part of d.split(/(?=M)/)) {
    const ring = [...part.matchAll(/(-?\d*\.?\d+(?:e-?\d+)?),(-?\d*\.?\d+(?:e-?\d+)?)/gi)].map((m) => [Number(m[1]), Number(m[2])] as Point);
    if (ring.length >= 3) rings.push(ring);
  }
  return rings;
}

const ringArea = (ring: Point[]) => {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
  return Math.abs(a) / 2;
};

/** A ring cut to the side of a line where the projection on `dir` is at least `cut` (Sutherland–Hodgman). */
function clipRing(ring: Point[], dir: Point, cut: number): Point[] {
  const t = (p: Point) => p[0] * dir[0] + p[1] * dir[1] - cut;
  const out: Point[] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const ta = t(a);
    const tb = t(b);
    if (ta >= 0) out.push(a);
    if (ta >= 0 !== tb >= 0) {
      const f = ta / (ta - tb);
      out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
    }
  }
  return out;
}

const fmt = (p: Point) => `${Math.round(p[0] * 100) / 100},${Math.round(p[1] * 100) / 100}`;

/**
 * A contested province split along the front: the part the attacker holds,
 * on the side facing `toward` (where its own land lies), with the area of
 * `share` per cent of the province; and the front line across it.
 */
export function splitProvince(d: string, centre: Point, toward: Point, share: number): { held: string; free: string; front: string } | null {
  const rings = pathRings(d);
  const len = Math.hypot(toward[0] - centre[0], toward[1] - centre[1]);
  if (!rings.length || len === 0) return null;
  const dir: Point = [(toward[0] - centre[0]) / len, (toward[1] - centre[1]) / len];
  const total = rings.reduce((s, r) => s + ringArea(r), 0);
  if (total <= 0) return null;
  const target = (Math.min(100, Math.max(0, share)) / 100) * total;
  const proj = rings.flat().map((p) => p[0] * dir[0] + p[1] * dir[1]);
  let lo = Math.min(...proj);
  let hi = Math.max(...proj);
  // A higher cut leaves less land on the attacker's side.
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    const area = rings.reduce((s, r) => s + ringArea(clipRing(r, dir, mid)), 0);
    if (area > target) lo = mid;
    else hi = mid;
  }
  const cut = (lo + hi) / 2;
  const clipped = rings.map((r) => clipRing(r, dir, cut)).filter((r) => r.length >= 3);
  const held = clipped.map((r) => `M${r.map(fmt).join("L")}Z`).join("");
  const free = rings.map((r) => clipRing(r, [-dir[0], -dir[1]], -cut)).filter((r) => r.length >= 3).map((r) => `M${r.map(fmt).join("L")}Z`).join("");
  // The front: the clipped edges that run along the cut.
  const on = (p: Point) => Math.abs(p[0] * dir[0] + p[1] * dir[1] - cut) < 1e-6 * Math.max(1, Math.abs(cut));
  const front = clipped
    .flatMap((r) => r.map((p, i) => [p, r[(i + 1) % r.length]] as [Point, Point]))
    .filter(([a, b]) => on(a) && on(b) && (a[0] !== b[0] || a[1] !== b[1]))
    .map(([a, b]) => `M${fmt(a)}L${fmt(b)}`)
    .join("");
  return { held, free, front };
}

/**
 * Finds the province a point stands in: the provinces whose centres lie nearest, each tested against its outline in
 * turn, else the nearest of them. What it finds is remembered by the key given (a place), outlines once parsed are kept.
 */
export class ProvinceFinder {
  private readonly grid = new Map<number, { id: string; d: string; c: Point }[]>();
  private readonly rings = new Map<string, Point[][]>();
  private readonly found = new WeakMap<object, string | null>();
  private readonly byId = new Map<string, { d: string; c: Point; box?: [number, number, number, number] }>();

  constructor(
    shapes: readonly { id: string; d: string; c: Point }[],
    private readonly size: number,
  ) {
    for (const s of shapes) {
      this.byId.set(s.id, { d: s.d, c: s.c });
      if (!Number.isFinite(s.c[0])) continue;
      const key = this.cell(Math.floor(s.c[0] / size), Math.floor(s.c[1] / size));
      const list = this.grid.get(key);
      if (list) list.push(s);
      else this.grid.set(key, [s]);
    }
  }

  private cell(gx: number, gy: number): number {
    return gx * 4096 + gy;
  }

  /** The province at (x, y), map units; undefined when no province's centre lies within a few cells. */
  find(x: number, y: number, key?: object): string | undefined {
    const known = key ? this.found.get(key) : undefined;
    if (known !== undefined) return known ?? undefined;
    const gx = Math.floor(x / this.size);
    const gy = Math.floor(y / this.size);
    let near: { d: number; s: { id: string; d: string; c: Point } }[] = [];
    // Wider rings of cells until a few centres are in hand (a large, empty province's centre lies far off).
    for (let reach = 1; reach <= 6 && near.length < 6; reach += 1) {
      near = [];
      for (let cx = gx - reach; cx <= gx + reach; cx += 1) {
        for (let cy = gy - reach; cy <= gy + reach; cy += 1) {
          for (const s of this.grid.get(this.cell(cx, cy)) ?? []) near.push({ d: (s.c[0] - x) ** 2 + (s.c[1] - y) ** 2, s });
        }
      }
    }
    near.sort((a, b) => a.d - b.d);
    let id: string | null = near[0]?.s.id ?? null;
    for (const { s } of near.slice(0, 12)) {
      let rings = this.rings.get(s.id);
      if (!rings) this.rings.set(s.id, (rings = pathRings(s.d)));
      if (insideRings(rings, [x, y])) {
        id = s.id;
        break;
      }
    }
    if (key) this.found.set(key, id);
    return id ?? undefined;
  }

  /** Whether (x, y), map units, lies inside province `id`'s outline: strictly, the sea beside it is not in it. */
  contains(id: string, x: number, y: number): boolean {
    const s = this.byId.get(id);
    if (!s) return false;
    let rings = this.rings.get(id);
    if (!rings) this.rings.set(id, (rings = pathRings(s.d)));
    if (!s.box) {
      let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
      for (const ring of rings) {
        for (const [px, py] of ring) {
          x0 = Math.min(x0, px);
          y0 = Math.min(y0, py);
          x1 = Math.max(x1, px);
          y1 = Math.max(y1, py);
        }
      }
      s.box = [x0, y0, x1, y1];
    }
    const [x0, y0, x1, y1] = s.box;
    return x >= x0 && x <= x1 && y >= y0 && y <= y1 && insideRings(rings, [x, y]);
  }

  /** Province `id`'s centre, map units. */
  centreOf(id: string): Point | undefined {
    return this.byId.get(id)?.c;
  }
}

/** Whether a point lies inside rings (even-odd). */
export function insideRings(rings: Point[][], p: Point): boolean {
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}

/**
 * A contested province divided among its towns, each taking the land
 * nearest to it: the cells of the towns the attacker holds, and the front
 * where they meet the cells of the towns it does not.
 */
export function splitByTowns(d: string, towns: { at: Point; taken: boolean }[]): { held: string; free: string; front: string } | null {
  const rings = pathRings(d);
  if (!rings.length || towns.length < 2 || !towns.some((t) => t.taken)) return null;
  // The bisector between towns i and j: the side of i is where p·dir ≥ cut.
  const bisector = (a: Point, b: Point) => {
    const len = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    const dir: Point = [(a[0] - b[0]) / len, (a[1] - b[1]) / len];
    return { dir, cut: ((a[0] + b[0]) / 2) * dir[0] + ((a[1] + b[1]) / 2) * dir[1] };
  };
  const held: string[] = [];
  const free: string[] = [];
  const front: string[] = [];
  towns.forEach((town, i) => {
    let cell = rings;
    towns.forEach((other, j) => {
      if (i === j || (other.at[0] === town.at[0] && other.at[1] === town.at[1])) return;
      const { dir, cut } = bisector(town.at, other.at);
      cell = cell.map((r) => clipRing(r, dir, cut)).filter((r) => r.length >= 3);
    });
    if (!town.taken) {
      for (const r of cell) free.push(`M${r.map(fmt).join("L")}Z`);
      return;
    }
    for (const r of cell) {
      held.push(`M${r.map(fmt).join("L")}Z`);
      // Edges on a bisector with a town the attacker does not hold are the front.
      r.forEach((a, k) => {
        const b = r[(k + 1) % r.length];
        const lies = towns.some((other, j) => {
          if (j === i || other.taken) return false;
          const { dir, cut } = bisector(town.at, other.at);
          const eps = 1e-7 * Math.max(1, Math.abs(cut));
          return Math.abs(a[0] * dir[0] + a[1] * dir[1] - cut) < eps && Math.abs(b[0] * dir[0] + b[1] * dir[1] - cut) < eps;
        });
        if (lies && (a[0] !== b[0] || a[1] !== b[1])) front.push(`M${fmt(a)}L${fmt(b)}`);
      });
    }
  });
  return held.length ? { held: held.join(""), free: free.join(""), front: front.join("") } : null;
}
