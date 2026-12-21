import type { CityKind } from "./cities";
import { LEVEL_3, LEVEL_5 } from "./zooms";

/** A place projected into map units, ready to be laid out. */
export interface PlacePoint {
  name: string;
  px: number;
  py: number;
  kind: CityKind;
  /** The zoom from which the place may be drawn. */
  minZoom: number;
  /** Higher wins a spot when labels would collide. */
  priority: number;
  /** Dot radius on screen, pixels, by the place's size (see placeRadius); the same at every zoom. */
  r: number;
  /** The city's built-up radius in map units (see cityRadiusKm): how near a railway or port must pass to serve it. */
  extent?: number;
  /** English name on the map files: the key the game state uses for towns. */
  key?: string;
  /** People on the start date, thousands. */
  pop?: number;
}

/**
 * A place's size class: its sign (set D, owner, 28 Nov – a star, a square in a square, a square, a small square) and
 * the size of its name. By people on the start date, thousands; a provincial seat is at least medium.
 */
export type PlaceClass = "capital" | "large" | "medium" | "small";

export function placeClass(kind: CityKind, pop = 0): PlaceClass {
  if (kind === "capital") return "capital";
  if (pop >= 1000) return "large";
  return pop >= 250 || kind === "seat" ? "medium" : "small";
}

/**
 * How much larger every name is than the steps below, set on 29 Nov (owner via the PM, 1 Dec: «шрифт названий городов
 * +1–2 px на всех уровнях»). A name its country's caps under its step still shows down to the steps' own floor.
 */
export const NAME_GROW = 1.5;
const grown = (steps: [number, number][]): [number, number][] => steps.map(([from, px]) => [from, px + NAME_GROW]);

/**
 * A place's name size in pixels by its people (thousands), in a few clear steps, a capital's too (owner via the PM,
 * 29 Nov: «пускай города будут от размера зависеть, но меньше»): the largest under the names of a99ef2b9 (a city's
 * 10.5, a capital's 11.5), the smallest the phone's floor; then NAME_GROW over them all. These are the middle zooms'
 * (levels 3 and 4).
 */
export const NAME_STEPS: [number, number][] = grown([
  [5000, 10],
  [1000, 9],
  [250, 8.25],
  [0, 7.5],
]);
/** Far off (level 2), few names and every one readable: none under 10 px (owner via the PM, 29 Nov: «шрифт не виден»). */
const FAR_STEPS: [number, number][] = grown([
  [5000, 11],
  [1000, 10.5],
  [0, 10],
]);
/** Close in (level 5 on), every town readable (owner via the PM, 29 Nov: Périgueux, Bergerac), the largest at a99ef2b9's. */
const CLOSE_STEPS: [number, number][] = grown([
  [1000, 10.5],
  [250, 10],
  [0, 9.5],
]);
const stepsAt = (k?: number) => (k === undefined ? NAME_STEPS : k < LEVEL_3 ? FAR_STEPS : k >= LEVEL_5 ? CLOSE_STEPS : NAME_STEPS);
/** A country's name is at least this many times any of its places' names, which stop there. */
export const COUNTRY_OVER_CAPITAL = 1.35;
/**
 * A place's name size in pixels at zoom `k`: its step by people, no more than its country's name (`countryFont`,
 * pixels, if drawn) over COUNTRY_OVER_CAPITAL. One that this would take under its zoom's least step before NAME_GROW is
 * not shown (0); in the middle zooms that never happens (a country's name is at least 11 px).
 */
export function placeFont(pop = 0, countryFont?: number, k?: number): number {
  const steps = stepsAt(k);
  const step = (steps.find(([from]) => pop >= from) ?? steps[steps.length - 1])[1];
  const font = countryFont ? Math.min(step, countryFont / COUNTRY_OVER_CAPITAL) : step;
  return font >= steps[steps.length - 1][1] - NAME_GROW - 1e-9 ? font : 0;
}

/** A town's sign close in (level 5 on), times its size further off: a sign to go with a readable name. */
const CLOSE_SIGN = 1.4;

/**
 * A sign's half-size on screen in pixels by class: the same at every zoom, none larger than a99ef2b9's (owner via the
 * PM, 29 Nov: «размеры городов уменьш до того как раньше»): a capital's star about the old ring (3.8 across its
 * stroke), a large city's square the old 5-million dot.
 */
const SIGN: Record<PlaceClass, number> = { capital: 4.5, large: 3.2, medium: 2.5, small: 1.7 };

/** A place's sign's half-size in pixels: fixed on screen whatever the zoom, so it never shrinks as the map comes closer. */
export function placeRadius(kind: CityKind, pop: number): number {
  return SIGN[placeClass(kind, pop)];
}

/** People per km² of a built-up city, on average across the eras. */
const URBAN_DENSITY = 4500;

/** A city's built-up radius in km: the area its people would cover at an average city's density. */
export const cityRadiusKm = (pop: number) => Math.sqrt((Math.max(pop, 1) * 1000) / URBAN_DENSITY / Math.PI);

/**
 * A dot's radius on screen in viewBox units: its size step, the same at
 * every zoom. A dot that swelled as the map came closer – to a city's true
 * built-up extent at the closest zooms – read as a blot, not a mark.
 */
export function dotRadius(place: Pick<PlacePoint, "r">, unit = 1): number {
  return place.r * unit;
}

/** How far a name sits from its dot's centre, in viewBox units: just past the dot's edge. */
export const labelGap = (r: number, unit = 1) => r + 2.5 * unit;

/** The most places drawn at once: enough for the closest zoom, few enough for a smooth map. */
export const MAX_PLACED = 1400;

export interface PlacedLabel {
  place: PlacePoint;
  /**
   * Where the name goes relative to the dot; null (a dot alone) is no longer laid out, and is drawn as nothing. The
   * corners are a capital's only: tried when all four sides are taken.
   */
  side: "right" | "left" | "above" | "below" | "above-right" | "above-left" | "below-right" | "below-left" | null;
  /** The name's size on screen, pixels (placeFont). */
  font: number;
  /** Its sign's size, times its usual (a town's close in, CLOSE_SIGN). */
  grow?: number;
}

/** A place's name size with no country name over it. */
const plainFont = (place: PlacePoint) => placeFont(place.pop);

/** A rough width of a name in a given font size: enough to keep names apart. */
export const textWidth = (name: string, font: number) => name.length * font * 0.58 + 2;

/**
 * Where a place's name lies beside its dot, in pixels from the dot (x, y of the line's start, middle or end by
 * `anchor`). Straight (owner via the PM, 29 Nov: «буквы прыгают странно» – city names always straight).
 */
export function labelAt(side: NonNullable<PlacedLabel["side"]>, font: number, r: number, unit = 1) {
  const gap = labelGap(r, unit);
  if (side === "left") return { x: -gap, y: 0, anchor: "end" as const };
  if (side === "above") return { x: 0, y: -gap - font * 0.45, anchor: "middle" as const };
  if (side === "below") return { x: 0, y: gap + font * 0.5, anchor: "middle" as const };
  if (side === "right") return { x: gap, y: 0, anchor: "start" as const };
  const c = gap * CORNER;
  const y = side.startsWith("above") ? -c - font * 0.45 : c + font * 0.5;
  return side.endsWith("right") ? { x: c, y, anchor: "start" as const } : { x: -c, y, anchor: "end" as const };
}

/** How far a corner name sits from its dot, as a share of the side gap: past the corner of a capital's sign. */
const CORNER = 0.75;

/**
 * A grid cell as one number, cheaper than a string per cell. Two cells share
 * one only when their rows are 65,536 apart, far off any map, and the layout
 * and segment grids that use it test every box and segment exactly, so even
 * then only the work would grow.
 */
const cellKey = (gx: number, gy: number) => gx * 65536 + gy;

/** Places on a uniform grid of map cells, for fast "what is in this rectangle" queries. */
export class PlaceIndex {
  /** The cells by column, then row: numeric keys that never collide, since a query's order depends on each cell being its own. */
  private columns = new Map<number, Map<number, PlacePoint[]>>();
  /** The columns and rows that hold places, [gx0, gy0, gx1, gy1]: a query walks none outside them. */
  private bounds = [Infinity, Infinity, -Infinity, -Infinity];
  /** The earliest zoom of any place: below it (the world view, before the capitals) every query is empty. */
  private first = Infinity;
  /**
   * Towns are the bulk of the places, and none shows below the earliest zoom
   * of any town. The places that can, already in the order a query returns
   * them: a query that would walk more cells than the list is long (the
   * world view) filters the list instead. Without towns the list is every
   * place, a few thousand cities.
   */
  private earlyBelow = Infinity;
  private early: PlacePoint[] = [];

  constructor(
    points: PlacePoint[],
    private size = 8,
  ) {
    for (const p of points) if (p.kind === "town" && p.minZoom < this.earlyBelow) this.earlyBelow = p.minZoom;
    const early: { p: PlacePoint; gx: number; gy: number; i: number }[] = [];
    const b = this.bounds;
    points.forEach((p, i) => {
      // Off every finite rectangle: no query that ends can find it.
      if (!Number.isFinite(p.px) || !Number.isFinite(p.py)) return;
      const gx = Math.floor(p.px / size);
      const gy = Math.floor(p.py / size);
      let column = this.columns.get(gx);
      if (!column) this.columns.set(gx, (column = new Map()));
      const cell = column.get(gy);
      if (cell) cell.push(p);
      else column.set(gy, [p]);
      if (gx < b[0]) b[0] = gx;
      if (gy < b[1]) b[1] = gy;
      if (gx > b[2]) b[2] = gx;
      if (gy > b[3]) b[3] = gy;
      if (p.minZoom < this.first) this.first = p.minZoom;
      if (p.minZoom < this.earlyBelow) early.push({ p, gx, gy, i });
    });
    // As a query orders them: by priority, ties in the order it walks the grid (column, row, then as given).
    early.sort((a, c) => c.p.priority - a.p.priority || a.gx - c.gx || a.gy - c.gy || a.i - c.i);
    this.early = early.map((e) => e.p);
  }

  /** Places inside the rectangle (map units) that may show at zoom k, most important first. */
  query(x0: number, y0: number, x1: number, y1: number, k: number): PlacePoint[] {
    const out: PlacePoint[] = [];
    if (k < this.first) return out;
    const [bx0, by0, bx1, by1] = this.bounds;
    const gx0 = Math.max(Math.floor(x0 / this.size), bx0);
    const gx1 = Math.min(Math.floor(x1 / this.size), bx1);
    const gy0 = Math.max(Math.floor(y0 / this.size), by0);
    const gy1 = Math.min(Math.floor(y1 / this.size), by1);
    // Either way gives the same places in the same order; the list is taken when it is the shorter walk.
    if (k < this.earlyBelow && Math.max(0, gx1 - gx0 + 1) * Math.max(0, gy1 - gy0 + 1) > this.early.length) {
      for (const p of this.early) if (p.minZoom <= k && p.px >= x0 && p.px <= x1 && p.py >= y0 && p.py <= y1) out.push(p);
      return out;
    }
    for (let gx = gx0; gx <= gx1; gx += 1) {
      const column = this.columns.get(gx);
      if (!column) continue;
      for (let gy = gy0; gy <= gy1; gy += 1) {
        const cell = column.get(gy);
        if (!cell) continue;
        for (const p of cell) if (p.minZoom <= k && p.px >= x0 && p.px <= x1 && p.py >= y0 && p.py <= y1) out.push(p);
      }
    }
    return out.sort((a, b) => b.priority - a.priority);
  }
}

export type Box = [number, number, number, number];
type Side = NonNullable<PlacedLabel["side"]>;

/**
 * A place's sign and the box its name takes on each side, in the order tried (right, left, above, below, then the
 * corners when `corners`), round its point on screen (sx, sy); viewBox units, `size` the name's pixels, `pad` the
 * breathing room added round each.
 */
export function placeBoxes(place: PlacePoint, size: number, sx: number, sy: number, unit = 1, pad = 0, corners = false, grow = 1): { dot: Box; sides: [Side, Box][] } {
  const r = dotRadius(place, unit) * grow;
  const font = size * unit;
  const w = textWidth(place.name, font);
  const h = font * 1.15;
  const gap = labelGap(r, unit);
  const sides: [Side, Box][] = [
    ["right", [sx + gap, sy - h / 2 - pad, sx + gap + w + pad, sy + h / 2 + pad]],
    ["left", [sx - gap - w - pad, sy - h / 2 - pad, sx - gap, sy + h / 2 + pad]],
    ["above", [sx - w / 2 - pad, sy - gap - h - pad, sx + w / 2 + pad, sy - gap]],
    ["below", [sx - w / 2 - pad, sy + gap, sx + w / 2 + pad, sy + gap + h + pad]],
  ];
  if (corners) {
    const c = gap * CORNER;
    sides.push(
      ["above-right", [sx + c, sy - c - h - pad, sx + c + w + pad, sy - c]],
      ["above-left", [sx - c - w - pad, sy - c - h - pad, sx - c, sy - c]],
      ["below-right", [sx + c, sy + c, sx + c + w + pad, sy + c + h + pad]],
      ["below-left", [sx - c - w - pad, sy + c, sx - c, sy + c + h + pad]],
    );
  }
  return { dot: [sx - r - pad, sy - r - pad, sx + r + pad, sy + r + pad], sides };
}

export const boxesOverlap = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/** The gap, pixels, between a country's name and a place's sign or name: closer than places keep to each other. */
export const NAME_PAD = 2;

/** Breathing room round every place's sign and name, pixels, so a busy region still reads. */
export const PLACE_PAD = 5;
/** The gap between places in the middle zooms, pixels: wider, so fewer show. */
const SPARSE_PAD = 20;

/** A class's rank in the layout: a capital takes its spot before any city, a large city before a middle one, and so on. */
const RANK: Record<PlaceClass, number> = { capital: 0, large: 1, medium: 2, small: 3 };

/**
 * Which places to draw on screen and where their names go, so no two names
 * or dots overlap: capitals first, then large, middle and small places (owner
 * via the PM, 28 Nov: a capital never loses its spot to a lesser place), each
 * class by importance; each tries right, left, above and below its dot, and a
 * capital its corners too, a tighter spacing and a large city's size, giving
 * way only to a more important capital. A place whose name finds no room is
 * left out, dot and all: no dot goes without its name (owner, 28 Nov). No more
 * than MAX_PLACED places are drawn.
 * Coordinates are SVG viewBox units for a view {k, x, y}; sizes are pixels,
 * `unit` viewBox units to a pixel; `obstacles` are country names, which a
 * place keeps NAME_PAD from (PLACE_PAD from other places, or NAME_PAD where a
 * capital is boxed in); `abroad(place, x, y)` says a point on screen lies on
 * another country's land, where a capital's name would read as that country's.
 */
export function layoutPlaces(
  candidates: PlacePoint[],
  view: { k: number; x: number; y: number },
  width: number,
  height: number,
  obstacles: Box[] = [],
  unit = 1,
  fontOf: (place: PlacePoint) => number = plainFont,
  abroad: (place: PlacePoint, x: number, y: number) => boolean = () => false,
): PlacedLabel[] {
  const CELL = 40;
  const grid = new Map<number, Box[]>();
  const fixed = new Map<number, Box[]>();
  const cellsOf = ([x0, y0, x1, y1]: Box) => {
    const keys: number[] = [];
    for (let gx = Math.floor(x0 / CELL); gx <= Math.floor(x1 / CELL); gx += 1) {
      for (let gy = Math.floor(y0 / CELL); gy <= Math.floor(y1 / CELL); gy += 1) keys.push(cellKey(gx, gy));
    }
    return keys;
  };
  // Further apart in the middle zooms, so about half the places show there (owner via the PM, 29 Nov).
  const PAD = (view.k >= LEVEL_3 && view.k < LEVEL_5 ? SPARSE_PAD : PLACE_PAD) * unit;
  const grow = view.k >= LEVEL_5 ? CLOSE_SIGN : 1;
  const TIGHT = NAME_PAD * unit;
  const hitsIn = (g: Map<number, Box[]>, b: Box) => cellsOf(b).some((key) => (g.get(key) ?? []).some((o) => boxesOverlap(b, o)));
  // A box padded by `pad` against the places taken, and against the countries' names and the markers (`fixed`) as
  // `tight`, the same box padded by NAME_PAD. A side's box is padded on its outer sides only, so shrinking it by the
  // difference instead cut into its text: in the middle zooms, by 18 px, a name ran under a country's name or a marker.
  const hits = (b: Box, tight: Box = b) => hitsIn(grid, b) || hitsIn(fixed, tight);
  const dotBox = (sx: number, sy: number, r: number, pad: number): Box => [sx - r - pad, sy - r - pad, sx + r + pad, sy + r + pad];
  const put = (g: Map<number, Box[]>, b: Box) => {
    for (const key of cellsOf(b)) {
      const list = g.get(key);
      if (list) list.push(b);
      else g.set(key, [b]);
    }
  };
  const take = (b: Box) => put(grid, b);
  for (const b of obstacles) put(fixed, b);

  const out: PlacedLabel[] = [];
  // By class, each class in the order given (importance): a stable sort.
  const ordered = candidates
    .map((place, i) => ({ place, i, rank: RANK[placeClass(place.kind, place.pop)] }))
    .sort((a, b) => a.rank - b.rank || a.i - b.i);
  const onScreen = (sx: number, sy: number, r: number) => sx >= -20 - r && sx <= width + 20 + r && sy >= -20 - r && sy <= height + 20 + r;
  // Capitals before any other place (owner via the PM, 28 Nov: no capital lost to a lesser name), by importance. Each
  // has its four sides and four corners at the usual spacing, then the same at a tighter one, then at a large city's
  // size (never smaller); it takes the first that leaves every capital round it its sign and some room for its name,
  // or failing that the one that costs the least important of them; and of those, one over its own land or the sea.
  type Option = [Side, Box, number, number, Box];
  type Capital = { place: PlacePoint; sign: Box; ring: Box; size: number; live: Option[]; near: Capital[]; worth: number };
  const capitals: Capital[] = [];
  for (const { place, rank } of ordered) {
    if (rank !== RANK.capital) break;
    const sx = place.px * view.k + view.x;
    const sy = place.py * view.k + view.y;
    const r = dotRadius(place, unit);
    const ring = dotBox(sx, sy, r, TIGHT);
    // A sign under a country's name is lost: the name came first.
    if (!onScreen(sx, sy, r) || hits(ring)) continue;
    const size = fontOf(place);
    const tight = placeBoxes(place, size, sx, sy, unit, TIGHT, true).sides;
    const at = (font: number, pad: number) => placeBoxes(place, font, sx, sy, unit, pad, true).sides.map(([side, box], i): Option => [side, box, font, pad, tight[i][1]]);
    const live = [...at(size, PAD), ...at(size, TIGHT)].filter(([, box, , , near]) => !hits(box, near));
    if (live.length) capitals.push({ place, sign: [sx - r - unit, sy - r - unit, sx + r + unit, sy + r + unit], ring, size, live, near: [], worth: 0 });
  }
  capitals.forEach((c, i) => (c.worth = capitals.length - i));
  const reach = 260 * unit;
  for (const c of capitals) c.near = capitals.filter((o) => o !== c && Math.abs(o.sign[0] - c.sign[0]) < reach && Math.abs(o.sign[1] - c.sign[1]) < reach);
  const alive = new Set(capitals);
  for (const c of capitals) {
    if (!alive.delete(c)) continue;
    const cost = (box: Box) =>
      2 * c.near.reduce((sum, o) => (alive.has(o) && (boxesOverlap(box, o.ring) || o.live.every(([, b]) => boxesOverlap(b, box))) ? sum + o.worth : sum), 0) +
      (abroad(c.place, (box[0] + box[2]) / 2, (box[1] + box[3]) / 2) ? 1 : 0);
    let best = c.live[0];
    let fewest = cost(best[1]);
    for (const option of c.live.slice(1)) {
      if (!fewest) break;
      const n = cost(option[1]);
      if (n < fewest) [best, fewest] = [option, n];
    }
    take(c.sign);
    take(best[1]);
    out.push({ place: c.place, side: best[0], font: best[2] });
    // What it took is gone for the capitals round it: one whose sign it covers, or every name, is lost.
    for (const o of c.near) {
      if (!alive.has(o)) continue;
      o.live = o.live.filter(([, b]) => !boxesOverlap(b, best[1]) && !boxesOverlap(b, c.sign));
      if (!o.live.length || boxesOverlap(o.ring, best[1]) || boxesOverlap(o.ring, c.sign)) alive.delete(o);
    }
  }
  // The other places by class: each tries right, left, above and below at the usual spacing.
  for (const { place, rank } of ordered) {
    if (out.length >= MAX_PLACED) break;
    if (rank === RANK.capital) continue;
    const sx = place.px * view.k + view.x;
    const sy = place.py * view.k + view.y;
    const r = dotRadius(place, unit) * grow;
    if (!onScreen(sx, sy, r)) continue;
    const size = fontOf(place);
    if (!size) continue;
    const { dot, sides } = placeBoxes(place, size, sx, sy, unit, PAD, false, grow);
    if (hits(dot, dotBox(sx, sy, r, TIGHT))) continue;
    const tight = placeBoxes(place, size, sx, sy, unit, TIGHT, false, grow).sides;
    const free = sides.find(([, box], i) => !hits(box, tight[i][1]));
    if (!free) continue;
    take([sx - r - unit, sy - r - unit, sx + r + unit, sy + r + unit]);
    take(free[1]);
    out.push({ place, side: free[0], font: size, grow });
  }
  return out;
}

/**
 * The boxes the placed dots and names take on screen (viewBox units), as layoutPlaces measured them: what other text
 * on the map keeps clear of.
 */
export function placedBoxes(placed: PlacedLabel[], view: { k: number; x: number; y: number }, unit = 1): Box[] {
  const out: Box[] = [];
  for (const { place, side, font: size, grow } of placed) {
    const sx = place.px * view.k + view.x;
    const sy = place.py * view.k + view.y;
    const { dot, sides } = placeBoxes(place, size, sx, sy, unit, 0, side !== null && side.includes("-"), grow);
    out.push(dot);
    const box = side && sides.find(([s]) => s === side);
    if (box) out.push(box[1]);
  }
  return out;
}

/**
 * The drawn place under a point (viewBox units on screen) at a view: the
 * nearest whose dot, or a small target around it, covers the point. The
 * dots themselves take no pointer events, so the map answers for them.
 */
export function placeAt(placed: PlacedLabel[], x: number, y: number, view: { k: number; x: number; y: number }, unit = 1): PlacePoint | null {
  let best: PlacePoint | null = null;
  let bestDistance = Infinity;
  for (const { place } of placed) {
    const distance = Math.hypot(place.px * view.k + view.x - x, place.py * view.k + view.y - y);
    const reach = Math.max(dotRadius(place, unit), 7 * unit);
    if (distance <= reach && distance < bestDistance) {
      best = place;
      bestDistance = distance;
    }
  }
  return best;
}

/** Line segments in map units by grid cell, to tell whether a railway passes near a town. */
export class SegmentIndex {
  private cells = new Map<number, [number, number, number, number, number][]>();

  constructor(private size = 2) {}

  private key(x: number, y: number) {
    return cellKey(Math.floor(x / this.size), Math.floor(y / this.size));
  }

  /** A segment from (x0, y0) to (x1, y1) of a line of some rank. */
  add(x0: number, y0: number, x1: number, y1: number, rank: number) {
    const seg: [number, number, number, number, number] = [x0, y0, x1, y1, rank];
    const keys = new Set<number>();
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / this.size));
    for (let i = 0; i <= steps; i += 1) keys.add(this.key(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps));
    for (const k of keys) {
      const list = this.cells.get(k);
      if (list) list.push(seg);
      else this.cells.set(k, [seg]);
    }
  }

  /** The best (lowest) rank of a line within `within` map units of (x, y), or null when none passes near. */
  nearest(x: number, y: number, within: number): number | null {
    let rank: number | null = null;
    for (let gx = Math.floor((x - within) / this.size); gx <= Math.floor((x + within) / this.size); gx += 1) {
      for (let gy = Math.floor((y - within) / this.size); gy <= Math.floor((y + within) / this.size); gy += 1) {
        for (const [x0, y0, x1, y1, r] of this.cells.get(cellKey(gx, gy)) ?? []) {
          const dx = x1 - x0;
          const dy = y1 - y0;
          const t = dx || dy ? Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy))) : 0;
          if (Math.hypot(x0 + t * dx - x, y0 + t * dy - y) <= within && (rank === null || r < rank)) rank = r;
        }
      }
    }
    return rank;
  }
}
