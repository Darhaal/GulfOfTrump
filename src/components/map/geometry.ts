import { geoNaturalEarth1, geoNaturalEarth1Raw, geoPath, type GeoPath, type GeoProjection } from "d3-geo";
import type { Feature, MultiPolygon, Polygon } from "geojson";
import { feature } from "topojson-client";
import type { GeometryObject } from "topojson-specification";
import type { MapRegion } from "@/engine/types";
import type { RegionTopology } from "@/lib/maps";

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
  /** The path of topojson's merge: these provinces' outline as one. */
  merge(geoms: GeometryObject[]): string;
  /** The merged land's pieces in topojson's order, measured; remembered by the provinces asked for, so read only. */
  pieces(geoms: GeometryObject[]): LandPiece[];
}

const RADIANS = Math.PI / 180;
/** An arc with a point this near the date line, or a step this long (across it), is drawn by d3. */
const EDGE_LON = 179;
const EDGE_STEP = 90;
/** Room for a quantized coordinate in a numeric key of a point. */
const KEY = 2 ** 22;
/** How many measured stretches of land a map remembers: every holder's home several turns over. */
const PIECES_KEPT = 1024;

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

const cache = new WeakMap<RegionTopology, Map<string, MapGeometry>>();

/** The drawing of a map fitted into an extent (as d3's fitExtent), shared by every map drawn from the same file. */
export function mapGeometry(topology: RegionTopology, extent: Extent): MapGeometry {
  let byExtent = cache.get(topology);
  if (!byExtent) cache.set(topology, (byExtent = new Map()));
  const key = extent.flat().join(",");
  let geometry = byExtent.get(key);
  if (!geometry) byExtent.set(key, (geometry = build(topology, extent)));
  return geometry;
}

type Rings = number[][];
type Fragment = { arcs: number[]; start: number | string; end: number | string };

function polygonsOf(g: GeometryObject): Rings[] {
  if (g.type === "Polygon") return [(g as unknown as { arcs: Rings }).arcs];
  if (g.type === "MultiPolygon") return (g as unknown as { arcs: Rings[] }).arcs;
  return [];
}

function build(topology: RegionTopology, extent: Extent): MapGeometry {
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
  for (let i = 0; i < n; i++) {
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

  /** A polygon d3 must clip at the date line. */
  const crossesEdge = (polygon: Rings) => polygon.some((ring) => ring.some((a) => edge[a < 0 ? ~a : a] === 1));
  const reaching = geoms.map((g) => polygonsOf(g).some(crossesEdge));

  // ---- the fit: d3's fitExtent, with the bounds read off the points ----------
  // d3 measures the bounds at scale 150 and no translation; the provinces at the date line it measures itself.
  const projection = geoNaturalEarth1().scale(150).translate([0, 0]);
  const path = geoPath(projection);
  let [bx0, by0, bx1, by1] = [Infinity, Infinity, -Infinity, -Infinity];
  const counted = new Uint8Array(n);
  geoms.forEach((g, gi) => {
    if (reaching[gi]) {
      const [[a, b], [c, d]] = path.bounds(feature(topology, g) as RegionFeature);
      [bx0, by0, bx1, by1] = [Math.min(bx0, a), Math.min(by0, b), Math.max(bx1, c), Math.max(by1, d)];
      return;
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
            if (x < bx0) bx0 = x;
            if (x > bx1) bx1 = x;
            if (y < by0) by0 = y;
            if (y > by1) by1 = y;
          }
        }
      }
    }
  });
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
  for (let p = 0; p < total; p++) {
    const x = (px[p] = tx + scale * rawX[p]);
    const y = (py[p] = ty - scale * rawY[p]);
    step[p] = "L" + decimal(x) + "," + decimal(y);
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
  const shapes: ProvinceShape[] = geoms.map((g, gi) => {
    const props = g.properties as MapRegion;
    if (reaching[gi]) {
      const f = feature(topology, g) as RegionFeature;
      return { id: props.id, d: path(f) ?? "", props, c: path.centroid(f) as Point };
    }
    const polygons = polygonsOf(g);
    let d = "";
    for (const polygon of polygons) for (const ring of polygon) d += ringPath(ring);
    return { id: props.id, d, props, c: centroidOf(polygons) };
  });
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
    return groups
      .map((group) => {
        const outer: number[] = [];
        for (const polygon of group) for (const ring of polygon) for (const a of ring) if ((polygonsByArc.get(a < 0 ? ~a : a)?.length ?? 0) < 2) outer.push(a);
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
      })
      .filter((rings) => rings.length > 0);
  };

  const measure = (objects: GeometryObject[]): LandPiece[] =>
    mergeArcs(objects).map((polygon) => {
      if (!crossesEdge(polygon)) return { area: areaOf(polygon), centroid: centroidOf([polygon]) };
      const f = feature(topology, { type: "Polygon", arcs: polygon } as never);
      return { area: path.area(f), centroid: path.centroid(f) as Point };
    });
  // pieces' answers by the provinces asked for, in their order: the country names measure every holder's home again whenever
  // any province changes hands (each turn), and most holders keep the same land. The least recently used go first past the cap.
  const piecesKnown = new Map<string, LandPiece[]>();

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
    merge(objects) {
      return mergeArcs(objects).map(polygonPath).join("");
    },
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
