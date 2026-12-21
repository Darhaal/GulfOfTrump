// The detail layer for close zoom (owner, 14 Dec 2026: "closer to the real borders, not just less cutting").
//
//   npm run maps -- --detail        (the detail alone, from the map files already in public/maps)
//
// The map files are simplified hard (scripts/build-maps.mjs: 5% of Natural Earth's points before the cut, 45% of those
// after), which is what a world fits in, and at the deepest zoom a step between two of their points is tens of screen
// pixels: islands turn to polygons, a fjord to a straight line. The detail puts back what the simplification took out,
// and nothing else: each step of each arc of a map file – two points in a row – is matched to the Natural Earth line it
// was simplified from (a province's ring in admin-1, a historical border, a disputed area's edge; for water, a river or
// a lake), and the source's own points between its two ends become the step's detail, simplified only as far as the
// deepest zoom cannot show (TOLERANCE_RAW).
//
// So the detail is drawing only and the map file stays the game: ids, neighbours, centres and areas are the file's, an
// arc is refined once whichever provinces run along it, so neighbours stay on one line with no sliver or gap between
// them, and a province with some of its arcs refined and some not is still one closed shape. A step that lies on no
// source line (a historical border cut through a simplified chord, a drawn border of the finer map) keeps its straight
// line.
//
// Output, all generated (GPL-3.0 as the map files, public/maps/README.md):
// - public/maps/detail/index.json: which set each map file reads, and each set's tiles with the box their steps reach;
// - public/maps/detail/<set>/<i>_<j>.json: a tile's steps. Maps quantized alike (the same topojson transform) share a
//   set, since their steps are keyed by their ends' quantized coordinates: three of the four eras are one set.
//
// A tile is a square of the map's projection (d3's geoNaturalEarth1Raw, before the map's fit, so the build need not
// know the fit), TILE_RAW on a side, holding the steps whose middle lies in it. Its entry in the index carries the box
// its steps reach, so the client loads exactly the tiles a view needs (src/components/map/detail.ts).

import { geoNaturalEarth1Raw } from "d3-geo";

const RADIANS = Math.PI / 180;

/**
 * How far a source point may lie from a map point's step to count as on it, in degrees: the map files' quantization
 * steps are 0.006° by 0.0023° and the water's 0.0086° by 0.0033°, and a historical border's crossing of a province
 * lies on the province's simplified chord, a little off the source line it was cut from.
 */
const NEAR = 0.02;
/**
 * A map point within this many of its file's quantization steps of a source line is one of the line's own points
 * (quantizing moves a point by up to half a step each way): no stretch between two others may pass it.
 */
const ON_STEPS = 0.75;
/** A step longer than this many source points is a mismatch, not a simplified stretch. */
const MAX_STEPS = 4000;
/** What a later collection's line costs over an earlier one's, in source points (sourceLines). */
const RANK_COST = 500;
/**
 * The detail is simplified (Douglas-Peucker) to this distance in the projection's raw units: 0.00003 of a unit is 0.005
 * of the map's (a unit is ~174 of them, 988 across the world), or 0.5 screen px at the deepest zoom (64) on a map
 * 1,500 px wide. Chosen by eye on the Danish straits and the Scheldt at zoom 64 (docs/map-plan.md, "Detail"): 0.25 px
 * looks the same and weighs a fifth more, 1 px rounds the smallest bays.
 */
export const TOLERANCE_RAW = 0.00003;
/** A tile's side in the projection's raw units: ~35 of the map's, a few tiles at the deepest zoom, ~30 at level 4. */
export const TILE_RAW = 0.2;
/** The detail's points per degree, relative to their step's first point: 0.0005°, a tenth of a pixel at zoom 64. */
export const Q = 2000;

/**
 * Every ring and line of these feature collections, as flat lon/lat arrays; a ring drops its closing point. A line's
 * rank is its collection's place in the list: where a step lies on lines of two collections, the first one's is taken
 * (admin-1's coast before a historical border's copy of it), so eras that share a step draw it alike.
 */
export function sourceLines(collections) {
  const lines = [];
  let rank = 0;
  const add = (coords, closed) => {
    let n = coords.length;
    if (closed && n > 1 && coords[0][0] === coords[n - 1][0] && coords[0][1] === coords[n - 1][1]) n--;
    if (n < 2) return;
    const lon = new Float64Array(n);
    const lat = new Float64Array(n);
    for (let i = 0; i < n; i++) [lon[i], lat[i]] = coords[i];
    lines.push({ lon, lat, closed, rank });
  };
  for (const [i, fc] of collections.entries()) {
    rank = i;
    for (const f of fc.features) {
      const g = f.geometry;
      if (!g) continue;
      if (g.type === "Polygon") for (const ring of g.coordinates) add(ring, true);
      else if (g.type === "MultiPolygon") for (const p of g.coordinates) for (const ring of p) add(ring, true);
      else if (g.type === "LineString") add(g.coordinates, false);
      else if (g.type === "MultiLineString") for (const line of g.coordinates) add(line, false);
    }
  }
  return lines;
}

/** The lines' steps in two grids, fine for short steps and coarse for long ones, for finding the lines a point lies on. */
export function lineIndex(lines) {
  const start = new Int32Array(lines.length + 1);
  lines.forEach((l, i) => (start[i + 1] = start[i] + l.lon.length));
  const N = start[lines.length];
  const lon = new Float64Array(N);
  const lat = new Float64Array(N);
  const lineOf = new Int32Array(N);
  lines.forEach((l, i) => {
    lon.set(l.lon, start[i]);
    lat.set(l.lat, start[i]);
    lineOf.fill(i, start[i], start[i + 1]);
  });
  // A step from v to the next point; a ring's last point steps to its first, a line's last has none (-1).
  const next = (v) => {
    const l = lineOf[v];
    if (v + 1 < start[l + 1]) return v + 1;
    return lines[l].closed ? start[l] : -1;
  };
  const grids = [
    { cell: 0.05, map: new Map() },
    { cell: 1, map: new Map() },
  ];
  const put = (grid, v, x0, y0, x1, y1) => {
    for (let c = Math.floor(x0 / grid.cell); c <= Math.floor(x1 / grid.cell); c++)
      for (let r = Math.floor(y0 / grid.cell); r <= Math.floor(y1 / grid.cell); r++) {
        const k = c * 100000 + r;
        const list = grid.map.get(k);
        if (list) list.push(v);
        else grid.map.set(k, [v]);
      }
  };
  for (let v = 0; v < N; v++) {
    const w = next(v);
    if (w < 0) continue;
    const x0 = Math.min(lon[v], lon[w]) - NEAR, x1 = Math.max(lon[v], lon[w]) + NEAR;
    const y0 = Math.min(lat[v], lat[w]) - NEAR, y1 = Math.max(lat[v], lat[w]) + NEAR;
    const fine = (Math.floor(x1 / 0.05) - Math.floor(x0 / 0.05) + 1) * (Math.floor(y1 / 0.05) - Math.floor(y0 / 0.05) + 1) <= 16;
    put(grids[fine ? 0 : 1], v, x0, y0, x1, y1);
  }
  /** Per line within NEAR of (x, y): the nearest place on it, as a position (point index + share of the step) and a distance. */
  const placesOf = (x, y) => {
    const best = new Map();
    for (const grid of grids) {
      const list = grid.map.get(Math.floor(x / grid.cell) * 100000 + Math.floor(y / grid.cell));
      if (!list) continue;
      for (const v of list) {
        const w = next(v);
        const dx = lon[w] - lon[v], dy = lat[w] - lat[v];
        const len2 = dx * dx + dy * dy;
        let t = len2 ? ((x - lon[v]) * dx + (y - lat[v]) * dy) / len2 : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const d = Math.hypot(lon[v] + t * dx - x, lat[v] + t * dy - y);
        if (d > NEAR) continue;
        const l = lineOf[v];
        const had = best.get(l);
        if (!had || d < had.d) best.set(l, { d, pos: v - start[l] + t });
      }
    }
    return best;
  };
  return { lines, start, lon, lat, placesOf };
}

/** Douglas-Peucker on flat x,y arrays between two fixed ends: the indices kept, ends excluded. */
function simplify(xs, ys, tolerance) {
  const n = xs.length;
  const keep = new Uint8Array(n);
  const stack = [0, n - 1];
  while (stack.length) {
    const j = stack.pop();
    const i = stack.pop();
    const dx = xs[j] - xs[i], dy = ys[j] - ys[i];
    const len = Math.hypot(dx, dy);
    let worst = -1, at = -1;
    for (let k = i + 1; k < j; k++) {
      const d = len ? Math.abs((xs[k] - xs[i]) * dy - (ys[k] - ys[i]) * dx) / len : Math.hypot(xs[k] - xs[i], ys[k] - ys[i]);
      if (d > worst) {
        worst = d;
        at = k;
      }
    }
    if (worst > tolerance) {
      keep[at] = 1;
      stack.push(i, at, at, j);
    }
  }
  const out = [];
  for (let k = 1; k < n - 1; k++) if (keep[k]) out.push(k);
  return out;
}

const raw = (lon, lat) => {
  const [x, y] = geoNaturalEarth1Raw(lon * RADIANS, lat * RADIANS);
  return [x, -y];
};

/**
 * The detail of a topology's steps, keyed by their ends' quantized coordinates (`x0,y0,x1,y1`, the smaller end first):
 * per step the source points between its ends, simplified to TOLERANCE_RAW, as lon/lat pairs in the key's direction,
 * with its box in the projection's raw units and how far its detail strays from the straight step (raw units).
 * Steps at the date line are left out: the map draws those provinces through d3, which clips them there.
 */
export function refineSteps(topo, index, { out = new Map(), stats = { steps: 0, onLine: 0, kept: 0, conflicts: 0, stray: 0 }, tolerance = TOLERANCE_RAW } = {}) {
  const { lines, start, lon, lat, placesOf } = index;
  const [kx, ky] = topo.transform.scale;
  const [tx, ty] = topo.transform.translate;
  const on = ON_STEPS * Math.hypot(kx, ky);
  const arcs = topo.arcs.map((arc) => {
    let x = 0, y = 0;
    return arc.map(([dx, dy]) => [(x += dx), (y += dy)]);
  });
  // Every map point's places, once; and per line the positions of the map points that are its own points.
  const placeCache = new Map();
  const placesAt = (qx, qy) => {
    const k = qx * 4194304 + qy;
    let p = placeCache.get(k);
    if (!p) placeCache.set(k, (p = placesOf(qx * kx + tx, qy * ky + ty)));
    return p;
  };
  const own = new Map();
  for (const arc of arcs)
    for (const [qx, qy] of arc)
      for (const [l, { d, pos }] of placesAt(qx, qy)) if (d < on) (own.get(l) ?? own.set(l, []).get(l)).push(pos);
  for (const list of own.values()) list.sort((a, b) => a - b);
  // Whether one of the line's own map points lies strictly between positions a and b (a < b; past the end of a ring, b
  // wraps to its start).
  const passes = (l, a, b) => {
    const list = own.get(l);
    if (!list) return false;
    const any = (lo, hi) => {
      let i = 0, j = list.length;
      while (i < j) {
        const m = (i + j) >> 1;
        if (list[m] <= lo + 1e-6) i = m + 1;
        else j = m;
      }
      return i < list.length && list[i] < hi - 1e-6;
    };
    const L = lines[l].lon.length;
    return b <= L ? any(a, b) : any(a, L + 1) || any(-1, b - L);
  };
  for (const arc of arcs) {
    for (let p = 0; p + 1 < arc.length; p++) {
      const [ax, ay] = arc[p], [bx, by] = arc[p + 1];
      const lonA = ax * kx + tx, latA = ay * ky + ty, lonB = bx * kx + tx, latB = by * ky + ty;
      if (Math.abs(lonA) >= 179 || Math.abs(lonB) >= 179 || Math.abs(lonA - lonB) >= 90) continue;
      const flip = ax > bx || (ax === bx && ay > by);
      const key = flip ? `${bx},${by},${ax},${ay}` : `${ax},${ay},${bx},${by}`;
      stats.steps++;
      const pa = placesAt(ax, ay), pb = placesAt(bx, by);
      let best = null;
      for (const [l, a] of pa) {
        const b = pb.get(l);
        if (!b) continue;
        const L = lines[l].lon.length;
        const closed = lines[l].closed;
        // The ways from a to b along the line: up (vertices after a, before b) and down; a line has only the direct one.
        const ways = [];
        if (closed || b.pos >= a.pos) {
          const to = b.pos >= a.pos ? b.pos : b.pos + L;
          if (!passes(l, a.pos, to)) ways.push({ first: Math.floor(a.pos) + 1, last: Math.ceil(to) - 1, dir: 1 });
        }
        if (closed || b.pos <= a.pos) {
          const from = b.pos <= a.pos ? b.pos : b.pos - L;
          const blocked = from < 0 ? passes(l, from + L, a.pos + L) : passes(l, from, a.pos);
          if (!blocked) ways.push({ first: Math.ceil(a.pos) - 1, last: Math.floor(from) + 1, dir: -1 });
        }
        for (const w of ways) {
          const n = Math.max(0, (w.last - w.first) * w.dir + 1);
          const cost = n + (a.d + b.d) * 1e4 + lines[l].rank * RANK_COST;
          if (n > MAX_STEPS || (best && cost >= best.cost)) continue;
          best = { ...w, n, l, L, cost };
        }
      }
      if (!best) continue;
      stats.onLine++;
      if (!best.n) continue;
      // The stretch, ends included, in raw projection units, simplified.
      const xs = new Float64Array(best.n + 2), ys = new Float64Array(best.n + 2), lons = [], lats = [];
      [xs[0], ys[0]] = raw(lonA, latA);
      for (let s = 0; s < best.n; s++) {
        const i = best.first + best.dir * s;
        const v = start[best.l] + (((i % best.L) + best.L) % best.L);
        lons.push(lon[v]);
        lats.push(lat[v]);
        [xs[s + 1], ys[s + 1]] = raw(lon[v], lat[v]);
      }
      [xs[best.n + 1], ys[best.n + 1]] = raw(lonB, latB);
      const kept = simplify(xs, ys, tolerance);
      if (!kept.length) continue;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, stray = 0;
      const dx = xs[best.n + 1] - xs[0], dy = ys[best.n + 1] - ys[0], len = Math.hypot(dx, dy);
      for (let k = 0; k < xs.length; k++) {
        x0 = Math.min(x0, xs[k]);
        x1 = Math.max(x1, xs[k]);
        y0 = Math.min(y0, ys[k]);
        y1 = Math.max(y1, ys[k]);
        const d = len ? Math.abs((xs[k] - xs[0]) * dy - (ys[k] - ys[0]) * dx) / len : Math.hypot(xs[k] - xs[0], ys[k] - ys[0]);
        stray = Math.max(stray, d);
      }
      // In the key's direction, relative to its first end, quantized.
      const order = flip ? kept.slice().reverse() : kept;
      const [lon0, lat0] = flip ? [lonB, latB] : [lonA, latA];
      const q = [];
      for (const k of order) q.push(Math.round((lons[k - 1] - lon0) * Q), Math.round((lats[k - 1] - lat0) * Q));
      stats.stray = Math.max(stats.stray ?? 0, stray);
      const had = out.get(key);
      if (had) {
        if (had.q.length !== q.length || had.q.some((v, i) => v !== q[i])) stats.conflicts++;
        continue;
      }
      stats.kept++;
      out.set(key, { q, box: [x0, y0, x1, y1], stray });
    }
  }
  return { steps: out, stats };
}

/** The steps in tiles: per tile its steps, flat (`[x0, y0, x1, y1, n, dx, dy, …]`, the ends delta-coded in the tile's order), and the box they reach. */
export function tilesOf(steps, size = TILE_RAW) {
  const tiles = new Map();
  for (const [key, step] of steps) {
    const [x0, y0, x1, y1] = step.box;
    const i = Math.floor((x0 + x1) / 2 / size), j = Math.floor((y0 + y1) / 2 / size);
    const name = `${i}_${j}`;
    let tile = tiles.get(name);
    if (!tile) tiles.set(name, (tile = { i, j, box: [Infinity, Infinity, -Infinity, -Infinity], list: [] }));
    tile.box = [Math.min(tile.box[0], x0), Math.min(tile.box[1], y0), Math.max(tile.box[2], x1), Math.max(tile.box[3], y1)];
    tile.list.push([key.split(",").map(Number), step.q]);
  }
  for (const tile of tiles.values()) {
    tile.list.sort((a, b) => a[0][0] - b[0][0] || a[0][1] - b[0][1]);
    const flat = [];
    let px = 0, py = 0;
    for (const [[ax, ay, bx, by], q] of tile.list) {
      flat.push(ax - px, ay - py, bx - ax, by - ay, q.length / 2);
      let qx = 0, qy = 0;
      for (let k = 0; k < q.length; k += 2) {
        flat.push(q[k] - qx, q[k + 1] - qy);
        qx = q[k];
        qy = q[k + 1];
      }
      px = ax;
      py = ay;
    }
    tile.flat = flat;
    delete tile.list;
  }
  return tiles;
}

/**
 * Drops the detail of every ring the detail would turn inside out (its winding reversed, or its area gone): d3 draws
 * a lake whose ring runs the wrong way as all the world but the lake, and a province's fill would turn hollow. On the
 * maps as built on 14 Dec 2026 it drops 1 to 4 of a set's ~7,000 rings (islets a few points across, whose detail
 * folds them flat) and none of the water's. Returns how many rings it dropped.
 */
export function dropFlips(topo, steps) {
  const [kx, ky] = topo.transform.scale;
  const [tx, ty] = topo.transform.translate;
  const arcs = topo.arcs.map((arc) => {
    let x = 0, y = 0;
    return arc.map(([dx, dy]) => [(x += dx), (y += dy)]);
  });
  const keyOf = (ax, ay, bx, by) => (ax < bx || (ax === bx && ay < by) ? `${ax},${ay},${bx},${by}` : `${bx},${by},${ax},${ay}`);
  // A ring's doubled signed area in degrees, plain or with the detail.
  const area = (ring, detail) => {
    let sum = 0, px = NaN, py = NaN, fx = NaN, fy = NaN;
    const to = (x, y) => {
      if (Number.isNaN(px)) [fx, fy] = [x, y];
      else sum += px * y - x * py;
      [px, py] = [x, y];
    };
    for (const a of ring) {
      const arc = arcs[a < 0 ? ~a : a];
      const order = a < 0 ? [...arc].reverse() : arc;
      for (let p = 0; p + 1 < order.length; p++) {
        const [ax, ay] = order[p], [bx, by] = order[p + 1];
        const lonA = ax * kx + tx, latA = ay * ky + ty;
        to(lonA, latA);
        const step = detail && steps.get(keyOf(ax, ay, bx, by));
        if (!step) continue;
        const forward = ax < bx || (ax === bx && ay < by);
        const [lon0, lat0] = forward ? [lonA, latA] : [bx * kx + tx, by * ky + ty];
        const m = step.q.length / 2;
        for (let j = 0; j < m; j++) {
          const k = forward ? j : m - 1 - j;
          to(lon0 + step.q[2 * k] / Q, lat0 + step.q[2 * k + 1] / Q);
        }
      }
    }
    return sum + px * fy - fx * py;
  };
  let dropped = 0;
  for (const object of Object.values(topo.objects)) {
    for (const g of object.geometries) {
      const polygons = g.type === "Polygon" ? [g.arcs] : g.type === "MultiPolygon" ? g.arcs : [];
      for (const polygon of polygons) {
        for (const ring of polygon) {
          const plain = area(ring, false);
          // A ring with no detail, or none to keep the side of (a sliver with no area), is as the map file has it.
          if (plain === 0) continue;
          const detailed = area(ring, true);
          if (detailed === plain || (Math.sign(plain) === Math.sign(detailed) && Math.abs(detailed) > Math.abs(plain) * 0.05)) continue;
          dropped++;
          for (const a of ring) {
            const arc = arcs[a < 0 ? ~a : a];
            for (let p = 0; p + 1 < arc.length; p++) steps.delete(keyOf(arc[p][0], arc[p][1], arc[p + 1][0], arc[p + 1][1]));
          }
        }
      }
    }
  }
  return dropped;
}

/** The levels the detail is cut in: a lighter one for the middle zooms, in larger tiles, and the full one (detail.ts). */
export const LEVELS = {
  /**
   * 0.5 screen px at zoom 8, a pixel at 16 (zooms.ts DETAIL_DEEP_FROM), where the full one takes over: a third of its
   * points. Its tiles are twice the full one's across: the game opens a small country at zoom 10, and with tiles 0.8
   * across Serbia's first view fetched 13 of them, 398 KB.
   */
  mid: { tolerance: TOLERANCE_RAW * 8, tile: TILE_RAW * 2 },
  deep: { tolerance: TOLERANCE_RAW, tile: TILE_RAW },
};

/**
 * Builds the detail of the map files and the water in `dir` (wiped first): `maps` are `{ name, topo, lines }`, with the
 * source lines each was simplified from; maps quantized alike share a set, named after the first. Returns a summary.
 */
export async function buildDetail({ dir, maps, log = console.log }) {
  const { mkdir, rm, writeFile } = await import("node:fs/promises");
  const path = await import("node:path");
  const { gzipSync } = await import("node:zlib");
  const { createHash } = await import("node:crypto");
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const sets = new Map();
  const index = { q: Q, maps: {}, sets: {} };
  for (const { name, set: own, topo, lines } of maps) {
    const family = JSON.stringify(topo.transform);
    let set = sets.get(family);
    if (!set) sets.set(family, (set = { name: own, transform: [...topo.transform.scale, ...topo.transform.translate], levels: Object.fromEntries(Object.keys(LEVELS).map((l) => [l, new Map()])), topos: [] }));
    set.topos.push(topo);
    index.maps[name] = set.name;
    const lineIdx = lineIndex(lines);
    for (const [level, { tolerance }] of Object.entries(LEVELS)) {
      const stats = { steps: 0, onLine: 0, kept: 0, conflicts: 0, stray: 0 };
      refineSteps(topo, lineIdx, { out: set.levels[level], stats, tolerance });
      if (level === "deep") log(`detail ${name}: ${stats.onLine} of ${stats.steps} steps on a source line, ${stats.kept} new with detail, ${stats.conflicts} unlike the set's; widest stray ${stats.stray.toFixed(4)} (raw units)`);
    }
  }
  // Once every era of a set has added its detail (a later one may refine a step an earlier one's check dropped), until
  // no ring of any of them turns.
  for (const set of sets.values()) {
    for (const [level, steps] of Object.entries(set.levels)) {
      let dropped = 0;
      for (let more = 1; more; ) {
        more = set.topos.reduce((sum, topo) => sum + dropFlips(topo, steps), 0);
        dropped += more;
      }
      if (dropped) log(`detail/${set.name} ${level}: ${dropped} rings turned inside out by the detail keep their plain points`);
    }
  }
  const summary = [];
  for (const set of sets.values()) {
    index.sets[set.name] = { transform: set.transform };
    await mkdir(path.join(dir, set.name), { recursive: true });
    // The set's version, from its tiles' contents: the browser keeps a tile for a year (next.config.ts) and asks for
    // it with `?v=`, so a rebuild that changes anything in the set is fetched anew, and one that changes nothing is not.
    const version = createHash("sha1");
    for (const [level, steps] of Object.entries(set.levels)) {
      const { tile } = LEVELS[level];
      const tiles = tilesOf(steps, tile);
      const entries = [];
      let gz = 0, raw = 0, most = 0;
      for (const [key, t] of [...tiles.entries()].sort()) {
        const text = JSON.stringify(t.flat);
        await writeFile(path.join(dir, set.name, `${level[0]}${key}.json`), text);
        version.update(`${level[0]}${key}\n${text}\n`);
        const size = gzipSync(text).length;
        gz += size;
        raw += text.length;
        most = Math.max(most, size);
        entries.push([t.i, t.j, ...t.box.map((v) => Math.round(v * 1e5) / 1e5)]);
      }
      index.sets[set.name][level] = { tile, tiles: entries };
      summary.push({ set: set.name, level, tiles: tiles.size, raw, gz, most });
      log(`detail/${set.name} ${level}: ${tiles.size} tiles, ${(raw / 1e6).toFixed(2)} MB, gzip ${(gz / 1e6).toFixed(2)} MB, largest tile ${(most / 1024).toFixed(0)} KB`);
    }
    index.sets[set.name].v = version.digest("hex").slice(0, 12);
  }
  await writeFile(path.join(dir, "index.json"), JSON.stringify(index));
  return summary;
}
