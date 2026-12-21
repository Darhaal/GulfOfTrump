import { geoNaturalEarth1, geoNaturalEarth1Raw, geoPath, geoStream, type GeoPath, type GeoPermissibleObjects, type GeoProjection } from "d3-geo";
import type { Feature, MultiPolygon, Polygon } from "geojson";
import { feature } from "topojson-client";
import type { GeometryObject } from "topojson-specification";
import type { MapRegion } from "@/engine/types";
import type { RegionTopology } from "@/lib/maps";
import { finish, inSlices, type Steps } from "./steps";

/**
 * The province map's drawing, built once per map file and size.
 *
 * d3 draws a province by streaming its points through clipping, adaptive
 * resampling and the projection, and topojson decodes every shared border
 * twice, once for each side. With 6,300 provinces that was seconds of a
 * phone's main thread on every page with the map. Here each arc of the
 * topology is projected and written out once, and a province's path is the
 * arcs' strings joined, the way topojson and d3 would join them; the output
 * is the same text d3 gives (tests/geometry.test.ts). Arcs at the date line
 * still go through d3, whose clipping cuts them there.
 */

type Point = [number, number];
type Extent = [[number, number], [number, number]];
export type RegionFeature = Feature<Polygon | MultiPolygon, MapRegion>;

export interface ProvinceShape {
  id: string;
  d: string;
  props: MapRegion;
  /** The centre d3's path.centroid gives. */
  c: Point;
}

/** One stretch of joined land: its area and centre on the map, as d3's path.area and path.centroid give them. */
export interface LandPiece {
  area: number;
  centroid: Point;
  /** How its area spreads round the centre, [xx, yy, xy] per unit of area: the shape's long axis and its length. */
  spread: Spread;
}

/** An area's central second moments per unit of area, [xx, yy, xy], in the map's units squared. */
export type Spread = [number, number, number];

/** The second moments' sums of a ring's steps, as the area's and the centre's (see `sum` in mapGeometry). */
const moments = (z: number, sx: number, sy: number, sxx: number, syy: number, sxy: number): Spread => {
  if (!(Math.abs(z) > 1e-12)) return [0, 0, 0];
  const cx = sx / (3 * z);
  const cy = sy / (3 * z);
  return [sxx / (6 * z) - cx * cx, syy / (6 * z) - cy * cy, sxy / (12 * z) - cx * cy];
};

/** The spread of an area as `projection` draws it (cut at the date line as d3 cuts it). */
export function spreadOf(object: GeoPermissibleObjects, projection: GeoProjection): Spread {
  let [z, sx, sy, sxx, syy, sxy] = [0, 0, 0, 0, 0, 0];
  let [x00, y00, x0, y0] = [0, 0, 0, 0];
  let first = true;
  let inPolygon = false;
  const step = (x: number, y: number) => {
    const c = y0 * x - x0 * y;
    z += c;
    sx += c * (x0 + x);
    sy += c * (y0 + y);
    sxx += c * (x0 * x0 + x0 * x + x * x);
    syy += c * (y0 * y0 + y0 * y + y * y);
    sxy += c * (x0 * y + 2 * x0 * y0 + 2 * x * y + x * y0);
    x0 = x;
    y0 = y;
  };
  geoStream(
    object,
    projection.stream({
      point(x, y) {
        if (!inPolygon) return;
        if (first) {
          x00 = x0 = x;
          y00 = y0 = y;
          first = false;
        } else step(x, y);
      },
      lineStart() {
        first = true;
      },
      lineEnd() {
        if (inPolygon && !first) step(x00, y00);
        first = true;
      },
      polygonStart() {
        inPolygon = true;
      },
      polygonEnd() {
        inPolygon = false;
      },
      sphere() {},
    }),
  );
  return moments(z, sx, sy, sxx, syy, sxy);
}

export interface MapGeometry {
  projection: GeoProjection;
  /** d3's path, for what is not provinces: rivers, railways, the sphere. */
  path: GeoPath;
  shapes: ProvinceShape[];
  byId: Map<string, MapRegion>;
  centres: Map<string, Point>;
  paths: Map<string, string>;
  sphere: string;
  /** A province as GeoJSON, decoded when asked for. */
  feature(id: string): RegionFeature | undefined;
  /** The path of topojson's mesh: the borders whose two sides (the same one twice on a coast) pass the filter. */
  mesh(filter: (a: GeometryObject, b: GeometryObject) => boolean): string;
  /** The same borders as one path per tile of the map (MESH_TILE): what the map draws, see `tilesOf`. */
  meshTiles(filter: (a: GeometryObject, b: GeometryObject) => boolean): string[];
  /** The path of topojson's merge: these provinces' outline as one. */
  merge(geoms: GeometryObject[]): string;
  /** The merged land's pieces in topojson's order, measured; remembered by the provinces asked for, so read only. */
  pieces(geoms: GeometryObject[]): LandPiece[];
  /** The fit of the projection: a raw point (d3's geoNaturalEarth1Raw, y up) is drawn at tx + scale·x, ty − scale·y. */
  fit: { scale: number; tx: number; ty: number };
  /**
   * Each step of the arcs (two points in a row) by its ends' quantized coordinates, `x0,y0,x1,y1` with the smaller end
   * first, as the detail layer keys them (scripts/detail.mjs): the index of the step's first point among all the arcs'
   * points, or its complement (~) when the arc runs from the larger end. Steps of arcs drawn by d3 (at the date line)
   * are left out. Built when first asked.
   */
  stepKeys(): Map<string, number>;
  /**
   * The provinces, borders and outlines with the detail layer's points put back between the points of the steps it
   * covers (detail.ts). `points` holds per step (keyed as stepKeys gives it, uncomplemented) the projected x, y pairs in
   * the arc's direction, and `lonLat` the same points unprojected, for what d3 draws (an outline across the date line:
   * Russia's, merged); `added` the steps added since `base`, a drawing this returned before for the same detail, which
   * keeps what it built for the rest.
   */
  detailed(points: StepPoints, lonLat: StepPoints, added: Iterable<number>, base?: ProvinceDrawing): ProvinceDrawing;
}

/** Projected x, y pairs to draw between the two points of a step, by the index of its first point (MapGeometry.stepKeys). */
export type StepPoints = Map<number, Float64Array>;

/** The part of a drawing the map draws provinces, borders and outlines with: plain (MapGeometry) or with the detail put back (MapGeometry.detailed). */
export type ProvinceDrawing = Pick<MapGeometry, "shapes" | "paths" | "mesh" | "meshTiles" | "merge">;

/**
 * The side of a border mesh's tile, in the drawing's units (the world is 1,000 across). A stroke is worked out over its
 * whole path, the part off screen too, and a world's border mesh in one path was most of a frame's time panning close
 * in: 136 ms a frame at zoom 64 over the Øresund in a headless Chrome, 19 ms with the meshes hidden (14 Dec 2026). Cut
 * into tiles, a tile off screen is skipped whole; at zoom 64 the screen spans some 15 units, so a few tiles show.
 */
const MESH_TILE = 32;

const RADIANS = Math.PI / 180;
/** An arc with a point this near the date line, or a step this long (across it), is drawn by d3. */
const EDGE_LON = 179;
const EDGE_STEP = 90;
/** Room for a quantized coordinate in a numeric key of a point. */
const KEY = 2 ** 22;
/** How many measured stretches of land a map remembers: every holder's home several turns over. */
const PIECES_KEPT = 1024;
/** The build's steps (prepareGeometry): each about a millisecond of a slow phone's time. */
const ARCS_PER_STEP = 256;
const POINTS_PER_STEP = 4096;
const PROVINCES_PER_STEP = 64;

/**
 * A coordinate as d3's path writes it, `${Math.round(v * 1000) / 1000}`, built from integers: the same text, several times faster
 * than turning each fraction into a string.
 */
export function decimal(v: number): string {
  const i = Math.round(v * 1000);
  if (i % 1000 === 0) return `${i / 1000}`;
  const a = i < 0 ? -i : i;
  const whole = Math.floor(a / 1000);
  const frac = a - whole * 1000;
  const digits = frac % 100 === 0 ? `${frac / 100}` : frac % 10 === 0 ? (frac < 100 ? "0" : "") + frac / 10 : frac < 10 ? "00" + frac : frac < 100 ? "0" + frac : `${frac}`;
  return (i < 0 ? "-" : "") + whole + "." + digits;
}

/** Steps of a water line per piece in `pathTiles`: short enough that a piece stays within a tile or two. */
const LINE_PIECE = 8;

/**
 * A path of straight steps as d3-geo writes them (M, L, Z) cut into tiles of the map as the border meshes are
 * (MESH_TILE): for the lakes and rivers zoomed in, where the detail layer gives them many more points. A ring stays
 * whole, in the tile of its box's centre; a line (`lines`) is cut into pieces of LINE_PIECE steps, each in the tile of
 * its first point. A path with anything else in it is returned whole.
 */
export function pathTiles(d: string, lines: boolean): string[] {
  if (!d) return [];
  if (/[^MLZ0-9.,e\s-]/.test(d)) return [d];
  const byTile = new Map<number, string>();
  const put = (x: number, y: number, piece: string) => {
    const tile = Math.floor(y / MESH_TILE) * 1024 + Math.floor(x / MESH_TILE);
    byTile.set(tile, (byTile.get(tile) ?? "") + piece);
  };
  for (const part of d.split("M")) {
    if (!part) continue;
    const closed = part.endsWith("Z");
    const body = closed ? part.slice(0, -1) : part;
    if (closed || !lines) {
      const nums = body.split(/[L,]/).map(Number);
      let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
      for (let k = 0; k + 1 < nums.length; k += 2) {
        x0 = Math.min(x0, nums[k]);
        x1 = Math.max(x1, nums[k]);
        y0 = Math.min(y0, nums[k + 1]);
        y1 = Math.max(y1, nums[k + 1]);
      }
      if (x0 <= x1) put((x0 + x1) / 2, (y0 + y1) / 2, "M" + part);
      continue;
    }
    const points = body.split("L");
    for (let from = 0; from < points.length - 1; from += LINE_PIECE) {
      const piece = points.slice(from, Math.min(points.length, from + LINE_PIECE + 1));
      const comma = piece[0].indexOf(",");
      put(Number(piece[0].slice(0, comma)), Number(piece[0].slice(comma + 1)), "M" + piece.join("L"));
    }
  }
  return [...byTile.values()];
}

/** A drawing, or its build under way (prepareGeometry), which whoever needs the drawing first carries on. */
interface Built {
  geometry?: MapGeometry;
  steps?: Steps<MapGeometry>;
}
const cache = new WeakMap<RegionTopology, Map<string, Built>>();

function builtOf(topology: RegionTopology, extent: Extent): Built {
  let byExtent = cache.get(topology);
  if (!byExtent) cache.set(topology, (byExtent = new Map()));
  const key = extent.flat().join(",");
  let built = byExtent.get(key);
  if (!built) byExtent.set(key, (built = {}));
  return built;
}

/** The next step of a drawing's build; done with the drawing once it is built. */
function stepOf(topology: RegionTopology, extent: Extent, built: Built): IteratorResult<void, MapGeometry> {
  if (built.geometry) return { done: true, value: built.geometry };
  const r = (built.steps ??= build(topology, extent)).next();
  if (r.done) {
    built.geometry = r.value;
    built.steps = undefined;
  }
  return r;
}

/** The drawing of a map fitted into an extent (as d3's fitExtent), shared by every map drawn from the same file. */
export function mapGeometry(topology: RegionTopology, extent: Extent): MapGeometry {
  const built = builtOf(topology, extent);
  return built.geometry ?? finish({ next: () => stepOf(topology, extent, built) });
}

/** The same drawing built a slice at a time (steps.ts), so no task of the page runs long; null once `alive` turns false. */
export function prepareGeometry(topology: RegionTopology, extent: Extent, alive?: () => boolean): Promise<MapGeometry | null> {
  const built = builtOf(topology, extent);
  return inSlices(() => stepOf(topology, extent, built), alive);
}

type Rings = number[][];
type Fragment = { arcs: number[]; start: number | string; end: number | string };

function polygonsOf(g: GeometryObject): Rings[] {
  if (g.type === "Polygon") return [(g as unknown as { arcs: Rings }).arcs];
  if (g.type === "MultiPolygon") return (g as unknown as { arcs: Rings[] }).arcs;
  return [];
}

/** The drawing, built in steps: it yields after every few hundred arcs, points or provinces (steps.ts). */
function* build(topology: RegionTopology, extent: Extent): Steps<MapGeometry> {
  const arcs = topology.arcs as unknown as number[][][];
  const transform = topology.transform;
  const geoms = topology.objects.regions.geometries as GeometryObject<MapRegion>[];
  const n = arcs.length;

  // ---- every arc decoded and projected once --------------------------------
  const first = new Int32Array(n + 1);
  for (let i = 0; i < n; i++) first[i + 1] = first[i] + arcs[i].length;
  const total = first[n];
  const lon = new Float64Array(total);
  const lat = new Float64Array(total);
  const rawX = new Float64Array(total);
  const rawY = new Float64Array(total);
  const edge = new Uint8Array(n);
  const startKey: (number | string)[] = new Array(n);
  const endKey: (number | string)[] = new Array(n);
  // The loops run in plain functions over a range, a range per step: the engine optimises those as it does any function.
  const decode = (from: number, to: number) => {
    for (let i = from; i < to; i++) {
      const arc = arcs[i];
      let x = 0;
      let y = 0;
      let prev = NaN;
      for (let k = 0, p = first[i]; k < arc.length; k++, p++) {
        // As topojson's transform: deltas from the arc's first point.
        let lo: number;
        let la: number;
        if (transform) {
          lo = (x += arc[k][0]) * transform.scale[0] + transform.translate[0];
          la = (y += arc[k][1]) * transform.scale[1] + transform.translate[1];
        } else {
          lo = arc[k][0];
          la = arc[k][1];
        }
        lon[p] = lo;
        lat[p] = la;
        if (Math.abs(lo) >= EDGE_LON || Math.abs(lo - prev) >= EDGE_STEP) edge[i] = 1;
        prev = lo;
        const r = geoNaturalEarth1Raw(lo * RADIANS, la * RADIANS);
        rawX[p] = r[0];
        rawY[p] = r[1];
      }
      // The ends topojson's stitch matches arcs by.
      const last = arc[arc.length - 1];
      startKey[i] = transform ? arc[0][0] * KEY + arc[0][1] : `${arc[0][0]},${arc[0][1]}`;
      endKey[i] = transform ? x * KEY + y : `${last[0]},${last[1]}`;
    }
  };
  for (let i = 0; i < n; i += ARCS_PER_STEP) {
    decode(i, Math.min(n, i + ARCS_PER_STEP));
    yield;
  }

  /** A polygon d3 must clip at the date line. */
  const crossesEdge = (polygon: Rings) => polygon.some((ring) => ring.some((a) => edge[a < 0 ? ~a : a] === 1));
  const reaching = geoms.map((g) => polygonsOf(g).some(crossesEdge));

  // ---- the fit: d3's fitExtent, with the bounds read off the points ----------
  // d3 measures the bounds at scale 150 and no translation; the provinces at the date line it measures itself.
  const projection = geoNaturalEarth1().scale(150).translate([0, 0]);
  const path = geoPath(projection);
  // x0, y0, x1, y1.
  const bounds = new Float64Array([Infinity, Infinity, -Infinity, -Infinity]);
  const counted = new Uint8Array(n);
  const measureBounds = (from: number, to: number) => {
    for (let gi = from; gi < to; gi++) {
      const g = geoms[gi];
      if (reaching[gi]) {
        const [[a, b], [c, d]] = path.bounds(feature(topology, g) as RegionFeature);
        bounds[0] = Math.min(bounds[0], a);
        bounds[1] = Math.min(bounds[1], b);
        bounds[2] = Math.max(bounds[2], c);
        bounds[3] = Math.max(bounds[3], d);
        continue;
      }
      for (const polygon of polygonsOf(g)) {
        for (const ring of polygon) {
          for (const a of ring) {
            const i = a < 0 ? ~a : a;
            if (counted[i]) continue;
            counted[i] = 1;
            for (let p = first[i]; p < first[i + 1]; p++) {
              const x = 150 * rawX[p];
              const y = 0 - 150 * rawY[p];
              if (x < bounds[0]) bounds[0] = x;
              if (x > bounds[2]) bounds[2] = x;
              if (y < bounds[1]) bounds[1] = y;
              if (y > bounds[3]) bounds[3] = y;
            }
          }
        }
      }
    }
  };
  for (let gi = 0; gi < geoms.length; gi += PROVINCES_PER_STEP) {
    measureBounds(gi, Math.min(geoms.length, gi + PROVINCES_PER_STEP));
    yield;
  }
  const [bx0, by0, bx1, by1] = bounds;
  const w = extent[1][0] - extent[0][0];
  const h = extent[1][1] - extent[0][1];
  const fit = Math.min(w / (bx1 - bx0), h / (by1 - by0));
  const scale = 150 * fit;
  const tx = +extent[0][0] + (w - fit * (bx1 + bx0)) / 2;
  const ty = +extent[0][1] + (h - fit * (by1 + by0)) / 2;
  projection.scale(scale).translate([tx, ty]);

  // ---- every point on the map, as d3 writes it ------------------------------
  const px = new Float64Array(total);
  const py = new Float64Array(total);
  // Each point as "Lx,y"; a path's first one drops the L for an M.
  const step: string[] = new Array(total);
  const place = (from: number, to: number) => {
    for (let p = from; p < to; p++) {
      const x = (px[p] = tx + scale * rawX[p]);
      const y = (py[p] = ty - scale * rawY[p]);
      step[p] = "L" + decimal(x) + "," + decimal(y);
    }
  };
  for (let p = 0; p < total; p += POINTS_PER_STEP) {
    place(p, Math.min(total, p + POINTS_PER_STEP));
    yield;
  }

  // ---- each arc's share of an area and a centre ------------------------------
  // d3's planar path.area and path.centroid sum one term per step between two points of a ring, and a ring's steps are its
  // arcs' own, so each arc's sums are taken once here; run backwards, an arc gives their negatives. A stretch of joined land
  // (pieces, below) adds up its outer arcs: a border inside it would be run once each way and cancel.
  // The second moments too (arcXX, arcYY, arcXY), for the long axis a country's name lies along.
  const arcZ = new Float64Array(n);
  const arcX = new Float64Array(n);
  const arcY = new Float64Array(n);
  const arcXX = new Float64Array(n);
  const arcYY = new Float64Array(n);
  const arcXY = new Float64Array(n);
  const sum = (from: number, to: number) => {
    for (let i = from; i < to; i++) {
      let z = 0;
      let sx = 0;
      let sy = 0;
      let sxx = 0;
      let syy = 0;
      let sxy = 0;
      for (let p = first[i], end = first[i + 1] - 1; p < end; p++) {
        const x0 = px[p];
        const y0 = py[p];
        const x = px[p + 1];
        const y = py[p + 1];
        const c = y0 * x - x0 * y;
        z += c;
        sx += c * (x0 + x);
        sy += c * (y0 + y);
        sxx += c * (x0 * x0 + x0 * x + x * x);
        syy += c * (y0 * y0 + y0 * y + y * y);
        sxy += c * (x0 * y + 2 * x0 * y0 + 2 * x * y + x * y0);
      }
      arcZ[i] = z;
      arcX[i] = sx;
      arcY[i] = sy;
      arcXX[i] = sxx;
      arcYY[i] = syy;
      arcXY[i] = sxy;
    }
  };
  for (let i = 0; i < n; i += ARCS_PER_STEP * 4) {
    sum(i, Math.min(n, i + ARCS_PER_STEP * 4));
    yield;
  }

  const size = (a: number) => arcs[a < 0 ? ~a : a].length;
  const tail = (a: number) => (a < 0 ? first[~a] : first[a + 1] - 1);
  // A directed arc's points but its last: rings and lines are these joined.
  const leads = new Map<number, string>();
  const lead = (a: number) => {
    let s = leads.get(a);
    if (s !== undefined) return s;
    s = "";
    if (a >= 0) for (let p = first[a], end = first[a + 1] - 1; p < end; p++) s += step[p];
    else for (let p = first[~a + 1] - 1, end = first[~a]; p > end; p--) s += step[p];
    leads.set(a, s);
    return s;
  };

  /** The points of a ring as topojson decodes it, padded to four, closing point included. */
  const ringPoints = (ring: number[]) => {
    const out: number[] = [];
    for (const a of ring) {
      if (out.length) out.pop();
      if (a >= 0) for (let p = first[a]; p < first[a + 1]; p++) out.push(p);
      else for (let p = first[~a + 1] - 1; p >= first[~a]; p--) out.push(p);
    }
    while (out.length < 4) out.push(out[0]);
    return out;
  };
  const isShort = (ring: number[]) => ring.reduce((sum, a) => sum + size(a) - 1, 1) < 4;
  /** The points d3 streams for a ring, all but the closing one, into `out`; how many. */
  const ringStream = (ring: number[], out: number[]) => {
    let k = 0;
    if (isShort(ring)) {
      const points = ringPoints(ring);
      for (; k < points.length - 1; k++) out[k] = points[k];
      return k;
    }
    for (const a of ring) {
      if (a >= 0) for (let p = first[a], end = first[a + 1] - 1; p < end; p++) out[k++] = p;
      else for (let p = first[~a + 1] - 1, end = first[~a]; p > end; p--) out[k++] = p;
    }
    return k;
  };
  const buffer: number[] = [];

  const ringPath = (ring: number[]) => {
    if (!ring.length) return "";
    if (isShort(ring)) {
      const points = ringPoints(ring);
      let s = "M" + step[points[0]].slice(1);
      for (let k = 1; k < points.length - 1; k++) s += step[points[k]];
      return s + "Z";
    }
    let s = "M" + lead(ring[0]).slice(1);
    for (let k = 1; k < ring.length; k++) s += lead(ring[k]);
    return s + "Z";
  };
  const polygonPath = (polygon: Rings) => (crossesEdge(polygon) ? (path(feature(topology, { type: "Polygon", arcs: polygon } as never)) ?? "") : polygon.map(ringPath).join(""));
  const linePath = (line: number[]) => {
    if (line.some((a) => edge[a < 0 ? ~a : a] === 1)) return path(feature(topology, { type: "LineString", arcs: line } as never)) ?? "";
    let s = "M" + lead(line[0]).slice(1);
    for (let k = 1; k < line.length; k++) s += lead(line[k]);
    return s + step[tail(line[line.length - 1])];
  };

  /** d3's path.centroid of polygons, summed in d3's order. */
  const centroidOf = (polygons: Rings[]): Point => {
    let [X0, Y0, Z0, X1, Y1, Z1, X2, Y2, Z2] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (const polygon of polygons) {
      for (const ring of polygon) {
        const count = ringStream(ring, buffer);
        if (!count) continue;
        const x00 = px[buffer[0]];
        const y00 = py[buffer[0]];
        let x0 = x00;
        let y0 = y00;
        X0 += x0;
        Y0 += y0;
        ++Z0;
        for (let k = 1; k <= count; k++) {
          const x = k < count ? px[buffer[k]] : x00;
          const y = k < count ? py[buffer[k]] : y00;
          const dx = x - x0;
          const dy = y - y0;
          let z = Math.sqrt(dx * dx + dy * dy);
          X1 += (z * (x0 + x)) / 2;
          Y1 += (z * (y0 + y)) / 2;
          Z1 += z;
          z = y0 * x - x0 * y;
          X2 += z * (x0 + x);
          Y2 += z * (y0 + y);
          Z2 += z * 3;
          X0 += x;
          Y0 += y;
          ++Z0;
          x0 = x;
          y0 = y;
        }
      }
    }
    return Z2 ? [X2 / Z2, Y2 / Z2] : Z1 ? [X1 / Z1, Y1 / Z1] : Z0 ? [X0 / Z0, Y0 / Z0] : [NaN, NaN];
  };
  /** d3's path.area of one polygon. */
  const areaOf = (polygon: Rings) => {
    let sum = 0;
    for (const ring of polygon) {
      const count = ringStream(ring, buffer);
      for (let k = 0; k < count; k++) {
        const a = buffer[k];
        const b = buffer[k + 1 < count ? k + 1 : 0];
        sum += py[a] * px[b] - px[a] * py[b];
      }
    }
    return Math.abs(sum) / 2;
  };

  // ---- the provinces --------------------------------------------------------
  const shapes: ProvinceShape[] = new Array(geoms.length);
  const draw = (from: number, to: number) => {
    for (let gi = from; gi < to; gi++) {
      const g = geoms[gi];
      const props = g.properties as MapRegion;
      if (reaching[gi]) {
        const f = feature(topology, g) as RegionFeature;
        shapes[gi] = { id: props.id, d: path(f) ?? "", props, c: path.centroid(f) as Point };
      } else {
        const polygons = polygonsOf(g);
        let d = "";
        for (const polygon of polygons) for (const ring of polygon) d += ringPath(ring);
        shapes[gi] = { id: props.id, d, props, c: centroidOf(polygons) };
      }
    }
  };
  for (let gi = 0; gi < geoms.length; gi += PROVINCES_PER_STEP) {
    draw(gi, Math.min(geoms.length, gi + PROVINCES_PER_STEP));
    yield;
  }
  const indexOf = new Map(geoms.map((g, gi) => [(g.properties as MapRegion).id, gi]));

  // ---- topojson's mesh and merge, on the arcs above --------------------------
  // Who uses each arc, first and last, and which way the first one runs it (topojson's geomsByArc).
  const firstUser = new Int32Array(n).fill(-1);
  const lastUser = new Int32Array(n).fill(-1);
  const firstWay = new Int32Array(n);
  geoms.forEach((g, gi) => {
    for (const polygon of polygonsOf(g)) {
      for (const ring of polygon) {
        for (const a of ring) {
          const i = a < 0 ? ~a : a;
          if (firstUser[i] < 0) {
            firstUser[i] = gi;
            firstWay[i] = a;
          }
          lastUser[i] = gi;
        }
      }
    }
  });
  yield;
  const ends = (a: number): [number | string, number | string] => (a < 0 ? [endKey[~a], startKey[~a]] : [startKey[a], endKey[a]]);

  /** topojson's stitch, with each arc's ends read once instead of decoded each time. */
  const stitch = (list: number[]): number[][] => {
    const stitched = new Uint8Array(n);
    const byStart = new Map<number | string, Fragment>();
    const byEnd = new Map<number | string, Fragment>();
    const fragments: number[][] = [];
    // Empty arcs first, since they may be subsumed by other arcs.
    let emptyIndex = -1;
    for (let j = 0; j < list.length; j++) {
      const i = list[j];
      const arc = arcs[i < 0 ? ~i : i];
      if (arc.length < 3 && !arc[1][0] && !arc[1][1]) {
        const t = list[++emptyIndex];
        list[emptyIndex] = i;
        list[j] = t;
      }
    }
    const link = (f: Fragment) => {
      byEnd.set(f.end, f);
      byStart.set(f.start, f);
    };
    for (const i of list) {
      const [start, end] = ends(i);
      let f = byEnd.get(start);
      if (f) {
        byEnd.delete(f.end);
        f.arcs.push(i);
        f.end = end;
        const g = byStart.get(end);
        if (g) {
          byStart.delete(g.start);
          const fg = g === f ? f : { arcs: f.arcs.concat(g.arcs), start: f.start, end: g.end };
          fg.start = f.start;
          fg.end = g.end;
          link(fg);
        } else link(f);
      } else if ((f = byStart.get(end))) {
        byStart.delete(f.start);
        f.arcs.unshift(i);
        f.start = start;
        const g = byEnd.get(start);
        if (g) {
          byEnd.delete(g.end);
          const gf = g === f ? f : { arcs: g.arcs.concat(f.arcs), start: g.start, end: f.end };
          gf.start = g.start;
          gf.end = f.end;
          link(gf);
        } else link(f);
      } else link({ arcs: [i], start, end });
    }
    const flush = (from: Map<number | string, Fragment>, other: Map<number | string, Fragment>) => {
      for (const f of from.values()) {
        other.delete(f.start);
        for (const i of f.arcs) stitched[i < 0 ? ~i : i] = 1;
        fragments.push(f.arcs);
      }
    };
    flush(byEnd, byStart);
    flush(byStart, byEnd);
    for (const i of list) if (!stitched[i < 0 ? ~i : i]) fragments.push([i]);
    return fragments;
  };

  /** topojson's mergeArcs: the polygons of the joined land, as rings of arcs, the outer ring first. */
  const mergeArcs = (objects: GeometryObject[]): Rings[] => {
    const polygonsByArc = new Map<number, Rings[]>();
    const polygons: Rings[] = [];
    for (const o of objects) {
      for (const polygon of polygonsOf(o)) {
        for (const ring of polygon) {
          for (const a of ring) {
            const i = a < 0 ? ~a : a;
            const list = polygonsByArc.get(i);
            if (list) list.push(polygon);
            else polygonsByArc.set(i, [polygon]);
          }
        }
        polygons.push(polygon);
      }
    }
    const seen = new Set<Rings>();
    const groups: Rings[][] = [];
    for (const start of polygons) {
      if (seen.has(start)) continue;
      const group: Rings[] = [];
      const neighbors = [start];
      seen.add(start);
      groups.push(group);
      let polygon: Rings | undefined;
      while ((polygon = neighbors.pop())) {
        group.push(polygon);
        for (const ring of polygon) {
          for (const a of ring) {
            for (const other of polygonsByArc.get(a < 0 ? ~a : a) ?? []) {
              if (!seen.has(other)) {
                seen.add(other);
                neighbors.push(other);
              }
            }
          }
        }
      }
    }
    return groups
      .map((group) => {
        const outer: number[] = [];
        for (const polygon of group) for (const ring of polygon) for (const a of ring) if ((polygonsByArc.get(a < 0 ? ~a : a)?.length ?? 0) < 2) outer.push(a);
        return ringsOf(outer);
      })
      .filter((rings) => rings.length > 0);
  };
  // The area topojson weighs rings by: planar, in degrees, doubled.
  const ringArea = (ring: number[]) => {
    const points = ringPoints(ring);
    let b = points[points.length - 1];
    let area = 0;
    for (const a0 of points) {
      const a = b;
      b = a0;
      area += lon[a] * lat[b] - lat[a] * lon[b];
    }
    return Math.abs(area);
  };
  /** A joined polygon's rings stitched from its outer arcs, the largest (the outer ring) first, as topojson's merge gives them. */
  const ringsOf = (outer: number[]): Rings => {
    const rings = stitch(outer);
    if (rings.length > 1) {
      let k = ringArea(rings[0]);
      for (let i = 1; i < rings.length; i++) {
        const ki = ringArea(rings[i]);
        if (ki > k) {
          [rings[0], rings[i]] = [rings[i], rings[0]];
          k = ki;
        }
      }
    }
    return rings;
  };
  /** One joined polygon measured as d3 measures it: planar, or through d3 where it crosses the date line. */
  const measurePolygon = (polygon: Rings): LandPiece => {
    const f = feature(topology, { type: "Polygon", arcs: polygon } as never);
    if (!crossesEdge(polygon)) return { area: areaOf(polygon), centroid: centroidOf([polygon]), spread: spreadOf(f, projection) };
    return { area: path.area(f), centroid: path.centroid(f) as Point, spread: spreadOf(f, projection) };
  };

  // How many times the polygons being measured use each arc, and the first of them; cleared after each measure.
  const arcUses = new Int32Array(n);
  const arcFirst = new Int32Array(n);
  /**
   * The pieces of the provinces' joined land, measured, in topojson's order: the same groups of polygons topojson's merge
   * makes (polygons that share an arc), each measured from its outer arcs' sums (arcZ above) without stitching its rings or
   * streaming them through d3. A piece with an outer arc at the date line, or with no area, is merged and measured as before.
   */
  const measure = (objects: GeometryObject[]): LandPiece[] => {
    const polygons: Rings[] = [];
    for (const o of objects) for (const polygon of polygonsOf(o)) polygons.push(polygon);
    // Polygons that share an arc are one piece; each piece is led by its first polygon (union by the lower index).
    const parent = new Int32Array(polygons.length);
    const root = (k: number) => {
      while (parent[k] !== k) k = parent[k] = parent[parent[k]];
      return k;
    };
    const touched: number[] = [];
    for (let k = 0; k < polygons.length; k++) {
      parent[k] = k;
      for (const ring of polygons[k]) {
        for (const a of ring) {
          const i = a < 0 ? ~a : a;
          if (arcUses[i]++ === 0) {
            arcFirst[i] = k;
            touched.push(i);
          } else {
            const r = root(k);
            const s = root(arcFirst[i]);
            if (r < s) parent[s] = r;
            else if (s < r) parent[r] = s;
          }
        }
      }
    }
    const pieces = new Map<number, { z: number; x: number; y: number; xx: number; yy: number; xy: number; outer: number[]; edge: boolean }>();
    for (let k = 0; k < polygons.length; k++) {
      const r = root(k);
      let piece = pieces.get(r);
      if (!piece) pieces.set(r, (piece = { z: 0, x: 0, y: 0, xx: 0, yy: 0, xy: 0, outer: [], edge: false }));
      for (const ring of polygons[k]) {
        for (const a of ring) {
          const i = a < 0 ? ~a : a;
          if (arcUses[i] > 1) continue;
          piece.outer.push(a);
          if (edge[i]) piece.edge = true;
          const sign = a < 0 ? -1 : 1;
          piece.z += sign * arcZ[i];
          piece.x += sign * arcX[i];
          piece.y += sign * arcY[i];
          piece.xx += sign * arcXX[i];
          piece.yy += sign * arcYY[i];
          piece.xy += sign * arcXY[i];
        }
      }
    }
    for (const i of touched) arcUses[i] = 0;
    const out: LandPiece[] = [];
    for (const piece of pieces.values()) {
      if (!piece.outer.length) continue;
      if (piece.edge || !(Math.abs(piece.z) > 1e-9)) out.push(measurePolygon(ringsOf(piece.outer)));
      else out.push({ area: Math.abs(piece.z) / 2, centroid: [piece.x / (3 * piece.z), piece.y / (3 * piece.z)], spread: moments(piece.z, piece.x, piece.y, piece.xx, piece.yy, piece.xy) });
    }
    return out;
  };
  // pieces' answers by the provinces asked for, in their order: the country names measure every holder's home again whenever
  // any province changes hands (each turn), and most holders keep the same land. The least recently used go first past the cap.
  const piecesKnown = new Map<string, LandPiece[]>();

  // ---- border meshes cut into tiles -------------------------------------------
  // Each arc goes to the tile of its box's centre; the arcs of a tile are stitched as topojson's mesh stitches them, so a
  // line breaks only where it passes from one tile to the next (at a node, where two arcs meet).
  let arcTiles: Int32Array | null = null;
  const tilesOfArcs = () => {
    if (arcTiles) return arcTiles;
    const t = (arcTiles = new Int32Array(n));
    const across = Math.ceil((extent[1][0] + MESH_TILE) / MESH_TILE);
    for (let i = 0; i < n; i++) {
      let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
      for (let p = first[i]; p < first[i + 1]; p++) {
        if (px[p] < x0) x0 = px[p];
        if (px[p] > x1) x1 = px[p];
        if (py[p] < y0) y0 = py[p];
        if (py[p] > y1) y1 = py[p];
      }
      t[i] = Math.max(0, Math.floor((y0 + y1) / 2 / MESH_TILE)) * across + Math.max(0, Math.floor((x0 + x1) / 2 / MESH_TILE));
    }
    return t;
  };
  const tilesOf = (filter: (a: GeometryObject, b: GeometryObject) => boolean, line: (line: number[]) => string): string[] => {
    const t = tilesOfArcs();
    const byTile = new Map<number, number[]>();
    for (let i = 0; i < n; i++) {
      if (firstUser[i] < 0 || !filter(geoms[firstUser[i]], geoms[lastUser[i]])) continue;
      const list = byTile.get(t[i]);
      if (list) list.push(firstWay[i]);
      else byTile.set(t[i], [firstWay[i]]);
    }
    return [...byTile.values()].map((list) => stitch(list).map(line).join(""));
  };

  // ---- the detail layer's points put back (detail.ts) ---------------------------
  // An arc of a province at the date line keeps its own points, since d3 draws that province, and both sides of a
  // border must run the same line; so does an arc d3 draws as part of a border at the date line.
  let plain: Uint8Array | null = null;
  const plainArcs = () => {
    if (plain) return plain;
    const m = (plain = new Uint8Array(n));
    for (let i = 0; i < n; i++) m[i] = edge[i];
    geoms.forEach((g, gi) => {
      if (!reaching[gi]) return;
      for (const polygon of polygonsOf(g)) for (const ring of polygon) for (const a of ring) m[a < 0 ? ~a : a] = 1;
    });
    return m;
  };
  let keys: Map<string, number> | null = null;
  const stepKeys = () => {
    if (keys) return keys;
    keys = new Map();
    const skip = plainArcs();
    for (let i = 0; i < n; i++) {
      if (skip[i]) continue;
      const arc = arcs[i];
      let x = 0;
      let y = 0;
      for (let k = 0; k < arc.length; k++) {
        const ax = x;
        const ay = y;
        if (transform) {
          x += arc[k][0];
          y += arc[k][1];
        } else {
          x = arc[k][0];
          y = arc[k][1];
        }
        if (!k) continue;
        const p = first[i] + k - 1;
        if (ax < x || (ax === x && ay < y)) keys.set(`${ax},${ay},${x},${y}`, p);
        else keys.set(`${x},${y},${ax},${ay}`, ~p);
      }
    }
    return keys;
  };
  // Which arc a point is of.
  let arcOfPoint: Int32Array | null = null;
  const arcOf = (p: number) => {
    if (!arcOfPoint) {
      arcOfPoint = new Int32Array(total);
      for (let i = 0; i < n; i++) arcOfPoint.fill(i, first[i], first[i + 1]);
    }
    return arcOfPoint[p];
  };
  /** What a detailed drawing keeps for the next one built on it. */
  interface Detailed {
    points: StepPoints;
    /** The arcs with detail, and their strings each way (as `lead` gives them), filled as asked for. */
    arcs: Set<number>;
    leads: Map<number, string>;
    shapes: ProvinceShape[];
  }
  const detailedState = new WeakMap<ProvinceDrawing, Detailed>();
  const stepString = (xy: Float64Array, forward: boolean) => {
    let s = "";
    const m = xy.length >> 1;
    for (let k = 0; k < m; k++) {
      const j = forward ? k : m - 1 - k;
      s += "L" + decimal(xy[2 * j]) + "," + decimal(xy[2 * j + 1]);
    }
    return s;
  };
  const detailed = (points: StepPoints, lonLat: StepPoints, added: Iterable<number>, base?: ProvinceDrawing): ProvinceDrawing => {
    const was = base ? detailedState.get(base) : undefined;
    const state: Detailed = { points, arcs: new Set(was?.arcs), leads: new Map(was?.leads), shapes: (was?.shapes ?? shapes).slice() };
    const changed = new Set<number>();
    for (const p of added) {
      const i = arcOf(p);
      changed.add(i);
      state.arcs.add(i);
    }
    for (const i of changed) {
      state.leads.delete(i);
      state.leads.delete(~i);
    }
    const leadD = (a: number) => {
      const i = a < 0 ? ~a : a;
      if (!state.arcs.has(i)) return lead(a);
      let s = state.leads.get(a);
      if (s !== undefined) return s;
      s = "";
      if (a >= 0) {
        for (let p = first[a], end = first[a + 1] - 1; p < end; p++) {
          s += step[p];
          const xy = points.get(p);
          if (xy) s += stepString(xy, true);
        }
      } else {
        for (let p = first[~a + 1] - 1, end = first[~a]; p > end; p--) {
          s += step[p];
          const xy = points.get(p - 1);
          if (xy) s += stepString(xy, false);
        }
      }
      state.leads.set(a, s);
      return s;
    };
    const ringPathD = (ring: number[]) => {
      if (!ring.length || isShort(ring)) return ringPath(ring);
      let s = "M" + leadD(ring[0]).slice(1);
      for (let k = 1; k < ring.length; k++) s += leadD(ring[k]);
      return s + "Z";
    };
    /** A ring's points as lon, lat with the detail put in, closed, as topojson decodes it for d3. */
    const ringLonLat = (ring: number[]) => {
      const out: [number, number][] = [];
      for (const a of ring) {
        if (out.length) out.pop();
        const forward = a >= 0;
        const from = forward ? first[a] : first[~a + 1] - 1;
        const to = forward ? first[a + 1] - 1 : first[~a];
        for (let p = from; ; p += forward ? 1 : -1) {
          out.push([lon[p], lat[p]]);
          if (p === to) break;
          const ll = state.arcs.has(arcOf(p)) ? lonLat.get(forward ? p : p - 1) : undefined;
          if (!ll) continue;
          const m = ll.length >> 1;
          for (let k = 0; k < m; k++) {
            const j = forward ? k : m - 1 - k;
            out.push([ll[2 * j], ll[2 * j + 1]]);
          }
        }
      }
      return out;
    };
    // An outline across the date line goes through d3, which clips it there: with the detail's points, unprojected.
    const polygonPathD = (polygon: Rings) => (crossesEdge(polygon) ? (path({ type: "Polygon", coordinates: polygon.map(ringLonLat) }) ?? "") : polygon.map(ringPathD).join(""));
    const linePathD = (line: number[]) => {
      if (line.some((a) => edge[a < 0 ? ~a : a] === 1)) return linePath(line);
      let s = "M" + leadD(line[0]).slice(1);
      for (let k = 1; k < line.length; k++) s += leadD(line[k]);
      return s + step[tail(line[line.length - 1])];
    };
    // The provinces along the arcs that changed are drawn again; the rest keep the base's shapes.
    const redraw = new Set<number>();
    for (const i of changed) {
      if (firstUser[i] >= 0) redraw.add(firstUser[i]);
      if (lastUser[i] >= 0) redraw.add(lastUser[i]);
    }
    for (const gi of redraw) {
      if (reaching[gi]) continue;
      let d = "";
      for (const polygon of polygonsOf(geoms[gi])) for (const ring of polygon) d += ringPathD(ring);
      state.shapes[gi] = { ...shapes[gi], d };
    }
    const drawing: ProvinceDrawing = {
      shapes: state.shapes,
      paths: new Map(state.shapes.map((s) => [s.id, s.d])),
      mesh(filter) {
        const list: number[] = [];
        for (let i = 0; i < n; i++) if (firstUser[i] >= 0 && filter(geoms[firstUser[i]], geoms[lastUser[i]])) list.push(firstWay[i]);
        return stitch(list).map(linePathD).join("");
      },
      meshTiles: (filter) => tilesOf(filter, linePathD),
      merge: (objects) => mergeArcs(objects).map(polygonPathD).join(""),
    };
    detailedState.set(drawing, state);
    return drawing;
  };

  const featureCache = new Map<string, RegionFeature>();
  return {
    projection,
    path: path,
    shapes,
    byId: new Map(shapes.map((s) => [s.id, s.props])),
    centres: new Map(shapes.map((s) => [s.id, s.c])),
    paths: new Map(shapes.map((s) => [s.id, s.d])),
    sphere: path({ type: "Sphere" }) ?? "",
    feature(id) {
      const gi = indexOf.get(id);
      if (gi === undefined) return undefined;
      let f = featureCache.get(id);
      if (!f) featureCache.set(id, (f = feature(topology, geoms[gi]) as RegionFeature));
      return f;
    },
    mesh(filter) {
      const list: number[] = [];
      for (let i = 0; i < n; i++) if (firstUser[i] >= 0 && filter(geoms[firstUser[i]], geoms[lastUser[i]])) list.push(firstWay[i]);
      return stitch(list).map(linePath).join("");
    },
    meshTiles: (filter) => tilesOf(filter, linePath),
    merge(objects) {
      return mergeArcs(objects).map(polygonPath).join("");
    },
    fit: { scale, tx, ty },
    stepKeys,
    detailed,
    pieces(objects) {
      // The key is the provinces' places in the file; an object not of this map is measured, not remembered.
      let key = "";
      for (const o of objects) {
        const id = (o.properties as MapRegion | undefined)?.id;
        const gi = id === undefined ? undefined : indexOf.get(id);
        if (gi === undefined || geoms[gi] !== o) return measure(objects);
        key += gi + ",";
      }
      let known = piecesKnown.get(key);
      if (known) piecesKnown.delete(key);
      else {
        known = measure(objects);
        if (piecesKnown.size >= PIECES_KEPT) {
          const oldest = piecesKnown.keys().next();
          if (!oldest.done) piecesKnown.delete(oldest.value);
        }
      }
      piecesKnown.set(key, known);
      return known;
    },
  };
}
