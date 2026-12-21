"use client";

import { geoNaturalEarth1Raw } from "d3-geo";
import { useEffect, useState } from "react";
import type { Topology } from "topojson-specification";
import type { WaterTopology } from "@/lib/assets";
import { whenIdle } from "@/lib/idle";
import type { MapGeometry, ProvinceDrawing, StepPoints } from "./geometry";
import { DETAIL_DEEP_FROM, DETAIL_FROM, DETAIL_KEEP } from "./zooms";

/**
 * The detail layer for close zoom (owner, 14 Dec 2026: "closer to the real borders"): the Natural Earth points the map
 * files' simplification took out, put back into the steps they were taken from (scripts/detail.mjs builds it into
 * public/maps/detail). It is drawing only: the map file stays the game, and an arc is refined once for both provinces
 * along it, so their border stays one line.
 *
 * It loads lazily, a tile at a time, only for the view and only from DETAIL_FROM (zooms.ts), so the game's first load
 * does not grow: a lighter level for the middle zooms ("mid", in larger tiles) and the full one from DETAIL_DEEP_FROM.
 * A set of tiles is drawn once all of a view's have come; until then the map keeps the drawing it had.
 */

export type DetailLevel = "mid" | "deep";
/** A box in the projection's raw units, y down: x0, y0, x1, y1. */
type Box = [number, number, number, number];

interface LevelIndex {
  tile: number;
  /** Per tile: i, j and the box its steps reach. */
  tiles: number[][];
}
interface SetIndex {
  /** The topojson transform of the files that read this set: kx, ky, tx, ty. */
  transform: [number, number, number, number];
  /** The set's version, a hash of its tiles: asked for as `?v=`, so a tile kept for a year (next.config.ts) is never stale. */
  v: string;
  mid: LevelIndex;
  deep: LevelIndex;
}
interface DetailIndex {
  /** The detail's points per degree. */
  q: number;
  sets: Record<string, SetIndex>;
}

const ROOT = "/maps/detail";
const RADIANS = Math.PI / 180;

/**
 * The game opens on the player's country, as close as zoom 10 for a small one, so its first view may want detail at
 * once: the first request waits until the page is idle, after the map and the rest of the game have loaded, and every
 * request goes at low priority.
 */
let idle: Promise<void> | null = null;
const afterLoad = () => (idle ??= new Promise<void>((resolve) => void whenIdle(resolve)));
const LOW: RequestInit = { priority: "low" };

let indexLoad: Promise<DetailIndex | null> | null = null;
const loadIndex = () =>
  (indexLoad ??= afterLoad()
    .then(() => fetch(`${ROOT}/index.json`, LOW))
    .then(
      (r) => (r.ok ? (r.json() as Promise<DetailIndex>) : null),
      () => null,
    ));

/** The set a topology reads: the one quantized as it is (one set serves the eras quantized alike). */
function setOf(index: DetailIndex, topology: Topology): string | null {
  const t = topology.transform;
  if (!t) return null;
  for (const [name, set] of Object.entries(index.sets)) {
    const [kx, ky, tx, ty] = set.transform;
    if (kx === t.scale[0] && ky === t.scale[1] && tx === t.translate[0] && ty === t.translate[1]) return name;
  }
  return null;
}

/** A set's tiles at one level as loaded: each step's points as absolute lon, lat pairs, in its key's direction. */
interface Tiles {
  steps: Map<string, Float64Array>;
  loaded: Set<string>;
  loading: Map<string, Promise<string[]>>;
}
const tileStores = new Map<string, Tiles>();
const tilesOf = (set: string, level: DetailLevel) => {
  let store = tileStores.get(`${set}/${level}`);
  if (!store) tileStores.set(`${set}/${level}`, (store = { steps: new Map(), loaded: new Set(), loading: new Map() }));
  return store;
};

/**
 * Reads a tile's steps into `steps`, each as absolute lon, lat pairs in its key's direction; returns their keys. A tile
 * is written `[dx0, dy0, x1 - x0, y1 - y0, n, dx, dy, …]` per step: the first end delta-coded in the tile's order, the
 * points as running sums at `q` per degree from it.
 */
export function decodeTile(flat: number[], transform: [number, number, number, number], q: number, steps: Map<string, Float64Array>): string[] {
  const [kx, ky, tx, ty] = transform;
  const keys: string[] = [];
  let ax = 0;
  let ay = 0;
  for (let k = 0; k < flat.length; ) {
    ax += flat[k];
    ay += flat[k + 1];
    const bx = ax + flat[k + 2];
    const by = ay + flat[k + 3];
    const m = flat[k + 4];
    k += 5;
    const lon0 = ax * kx + tx;
    const lat0 = ay * ky + ty;
    const points = new Float64Array(2 * m);
    let qx = 0;
    let qy = 0;
    for (let j = 0; j < m; j++, k += 2) {
      qx += flat[k];
      qy += flat[k + 1];
      points[2 * j] = lon0 + qx / q;
      points[2 * j + 1] = lat0 + qy / q;
    }
    const key = `${ax},${ay},${bx},${by}`;
    steps.set(key, points);
    keys.push(key);
  }
  return keys;
}

/** Loads a tile into its store; the keys of the steps it held. */
function loadTile(index: DetailIndex, set: string, level: DetailLevel, name: string): Promise<string[]> {
  const store = tilesOf(set, level);
  let loading = store.loading.get(name);
  if (loading) return loading;
  loading = fetch(`${ROOT}/${set}/${level[0]}${name}.json?v=${index.sets[set].v}`, LOW)
    .then((r) => (r.ok ? (r.json() as Promise<number[]>) : []))
    .then((flat) => {
      const keys = decodeTile(flat, index.sets[set].transform, index.q, store.steps);
      store.loaded.add(name);
      return keys;
    })
    .catch(() => [] as string[])
    .finally(() => store.loading.delete(name));
  store.loading.set(name, loading);
  return loading;
}

/** The tiles of a level whose steps reach into the box. */
const tilesIn = (info: LevelIndex, box: Box) =>
  info.tiles.filter((t) => t[2] <= box[2] && t[4] >= box[0] && t[3] <= box[3] && t[5] >= box[1]).map((t) => `${t[0]}_${t[1]}`);

/** A map file's detailed drawing at one level, built up as its tiles come: shared by every map on the file. */
interface ProvinceLayer {
  points: StepPoints;
  lonLat: StepPoints;
  /** The keys put in so far. */
  seen: Set<string>;
  drawing: ProvinceDrawing | null;
}
const provinceLayers = new WeakMap<MapGeometry, Partial<Record<DetailLevel, ProvinceLayer>>>();

export function updateProvinces(geometry: MapGeometry, level: DetailLevel, steps: Map<string, Float64Array>): ProvinceDrawing | null {
  let byLevel = provinceLayers.get(geometry);
  if (!byLevel) provinceLayers.set(geometry, (byLevel = {}));
  const layer = (byLevel[level] ??= { points: new Map(), lonLat: new Map(), seen: new Set(), drawing: null });
  // A store only grows: with no step come since, the drawing stands (a pan asks for it each frame).
  if (layer.drawing && layer.seen.size === steps.size) return layer.drawing;
  const keys = geometry.stepKeys();
  const { scale, tx, ty } = geometry.fit;
  const added: number[] = [];
  for (const [key, lonlat] of steps) {
    if (layer.seen.has(key)) continue;
    layer.seen.add(key);
    const g = keys.get(key);
    if (g === undefined) continue;
    const forward = g >= 0;
    const m = lonlat.length >> 1;
    const xy = new Float64Array(2 * m);
    const ll = new Float64Array(2 * m);
    for (let j = 0; j < m; j++) {
      const r = geoNaturalEarth1Raw(lonlat[2 * j] * RADIANS, lonlat[2 * j + 1] * RADIANS);
      // In the arc's direction: a step keyed from its other end is read backwards.
      const o = forward ? j : m - 1 - j;
      xy[2 * o] = tx + scale * r[0];
      xy[2 * o + 1] = ty - scale * r[1];
      ll[2 * o] = lonlat[2 * j];
      ll[2 * o + 1] = lonlat[2 * j + 1];
    }
    const p = forward ? g : ~g;
    layer.points.set(p, xy);
    layer.lonLat.set(p, ll);
    added.push(p);
  }
  if (added.length || !layer.drawing) layer.drawing = geometry.detailed(layer.points, layer.lonLat, added, layer.drawing ?? undefined);
  return layer.drawing;
}

/** The water file with the detail's points put in its arcs (as absolute lon, lat: no transform), rebuilt as tiles come. */
const waterLayers = new WeakMap<WaterTopology, Partial<Record<DetailLevel, { size: number; topology: WaterTopology }>>>();
export function updateWater(water: WaterTopology, level: DetailLevel, steps: Map<string, Float64Array>): WaterTopology {
  let byLevel = waterLayers.get(water);
  if (!byLevel) waterLayers.set(water, (byLevel = {}));
  const had = byLevel[level];
  if (had && had.size === steps.size) return had.topology;
  const t = water.transform!;
  const arcs = (water.arcs as unknown as number[][][]).map((arc) => {
    const out: number[][] = [];
    let x = 0;
    let y = 0;
    for (let k = 0; k < arc.length; k++) {
      const ax = x;
      const ay = y;
      x += arc[k][0];
      y += arc[k][1];
      if (k) {
        const forward = ax < x || (ax === x && ay < y);
        const lonlat = steps.get(forward ? `${ax},${ay},${x},${y}` : `${x},${y},${ax},${ay}`);
        if (lonlat) {
          const m = lonlat.length >> 1;
          for (let j = 0; j < m; j++) {
            const o = forward ? j : m - 1 - j;
            out.push([lonlat[2 * o], lonlat[2 * o + 1]]);
          }
        }
      }
      out.push([x * t.scale[0] + t.translate[0], y * t.scale[1] + t.translate[1]]);
    }
    return out;
  });
  const topology = { type: "Topology", objects: water.objects, arcs } as unknown as WaterTopology;
  byLevel[level] = { size: steps.size, topology };
  return topology;
}

export interface Detail {
  level: DetailLevel;
  /** The provinces, borders and outlines with the detail put back. */
  drawing: ProvinceDrawing | null;
  /** The rivers and lakes with it. */
  water: WaterTopology | null;
}

/**
 * The detail for the view (`box`, in the map's units, the part on screen) at `level`, or null with no level: the
 * tiles that reach the view and half a view around it are loaded, and the detail is drawn once they all have come.
 * Until then the last detail drawn stays, so crossing from one level to the next never shows the plain map between.
 */
/** The level a zoom draws, given the one shown: a level stays a little below the zoom it starts at (DETAIL_KEEP). */
export function levelAt(k: number, shown: DetailLevel | null): DetailLevel | null {
  if (k >= DETAIL_DEEP_FROM || (shown === "deep" && k >= DETAIL_DEEP_FROM * DETAIL_KEEP)) return "deep";
  if (k >= DETAIL_FROM || (shown && k >= DETAIL_FROM * DETAIL_KEEP)) return "mid";
  return null;
}

export function useDetail(
  geometry: MapGeometry,
  topology: Topology,
  water: WaterTopology | null,
  k: number,
  box: [number, number, number, number],
): Detail | null {
  const [shown, setShown] = useState<(Detail & { geometry: MapGeometry }) | null>(null);
  // The level follows the zoom with a margin; kept in state, set while rendering as React allows for state derived from props.
  const [held, setHeld] = useState<DetailLevel | null>(null);
  const level = levelAt(k, held);
  if (level !== held) setHeld(level);
  const [x0, y0, x1, y1] = box;
  useEffect(() => {
    if (!level) return;
    let alive = true;
    const { scale, tx, ty } = geometry.fit;
    const w = x1 - x0;
    const h = y1 - y0;
    const raw: Box = [(x0 - w / 2 - tx) / scale, (y0 - h / 2 - ty) / scale, (x1 + w / 2 - tx) / scale, (y1 + h / 2 - ty) / scale];
    void loadIndex().then(async (index) => {
      if (!index || !alive) return;
      const sets = [setOf(index, topology), water ? setOf(index, water) : null];
      const wanted = sets.map((set) => (set ? tilesIn(index.sets[set][level], raw).filter((t) => !tilesOf(set, level).loaded.has(t)) : []));
      await Promise.all(sets.flatMap((set, i) => (set ? wanted[i].map((t) => loadTile(index, set, level, t)) : [])));
      if (!alive) return;
      const drawing = sets[0] ? updateProvinces(geometry, level, tilesOf(sets[0], level).steps) : null;
      const detailedWater = water && sets[1] ? updateWater(water, level, tilesOf(sets[1], level).steps) : null;
      setShown((was) => (was && was.geometry === geometry && was.level === level && was.drawing === drawing && was.water === detailedWater ? was : { geometry, level, drawing, water: detailedWater }));
    });
    return () => {
      alive = false;
    };
  }, [geometry, topology, water, level, x0, y0, x1, y1]);
  if (!level || !shown || shown.geometry !== geometry) return null;
  return shown;
}
