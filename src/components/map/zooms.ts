import type { GeometryObject } from "topojson-specification";
import type { MapRegion } from "@/engine/types";

/**
 * The map's five levels (docs/map-redesign-plan.md, second pass), shared by the map and its pictures (picture.ts), each
 * from a zoom on:
 * 1. the world: the oceans' names, the relief and the areas' borders;
 * 2. continents (LEVEL_2): country names, capitals, seas;
 * 3. (LEVEL_3): large cities, fronts, headquarters, spaceports, ports;
 * 4. (LEVEL_4): medium cities, the movement arrows;
 * 5. (LEVEL_5): villages and small towns, the provinces' borders.
 */
export const LEVEL_2 = 1.8;
export const LEVEL_3 = 3;
export const LEVEL_4 = 5;
export const LEVEL_5 = 8;

/** The level a zoom shows, 1 to 5. */
export const levelOf = (k: number): 1 | 2 | 3 | 4 | 5 => (k < LEVEL_2 ? 1 : k < LEVEL_3 ? 2 : k < LEVEL_4 ? 3 : k < LEVEL_5 ? 4 : 5);

/** The sea names a zoom shows (sea.ts): the oceans always, seas and large gulfs from level 2, the rest from level 4. */
export const seaLevel = (k: number): 0 | 1 | 2 => (k < LEVEL_2 ? 0 : k < LEVEL_4 ? 1 : 2);

/**
 * How much of the relief's strength a zoom shows: all of it from the world on (owner via the PM, 29 Nov: the relief on
 * every zoom), a little less closest in, where its picture is stretched over several screen pixels.
 */
export const reliefShare = (k: number) => (k < LEVEL_4 ? 1 : k < LEVEL_5 ? 0.85 : 0.75);

/** Fronts are thin at level 3 and full from level 4; above it they are not drawn. */
export const FRONTS_FROM = LEVEL_3;
export const frontScale = (k: number): number => (k >= LEVEL_4 ? 1 : 0.55);

/**
 * Movement arrows from level 4: farther off an arrow between neighbouring provinces is a few pixels long and reads as
 * coming from nowhere and going nowhere (owner, 28 Nov).
 */
export const ARROWS_FROM = LEVEL_4;

/**
 * A movement arrow's sizes on screen in pixels, for a move over `count` provinces: its line and the dark outline round
 * it together stay narrower than the front band, and the head is small (owner, 27 Nov: the arrows were too big).
 * `outline` is the outline's added width, both sides together.
 */
export function arrowSize(count: number): { head: number; width: number; outline: number } {
  const n = Math.min(count, 6);
  return { head: 7.5 + n * 0.35, width: 2 + n * 0.2, outline: 1.4 };
}

/** The zoom the main ports show from, and the spaceports, the armies' headquarters and the protests with them: level 3. */
export const MARKERS_FROM = LEVEL_3;

/**
 * A marker's size on screen – a protest, a headquarters, a port, a spaceport – in steps, not with the zoom: like a town's
 * sign it does not grow with the map, but it steps up as the view comes closer, so close in it reads beside the towns'
 * names, and far off (levels 1 and 2) it is not drawn (owner via the PM, 1 Dec: with all Europe in view the protests'
 * triangles were too big, with Germany too small; the rule of 28 Nov, one size on screen, holds within a step). Level 5
 * runs from a zoom of 8, all Europe on a laptop's map, to 64, so it has steps of its own, each at twice the zoom.
 */
export const markerScale = (k: number): number => (k < LEVEL_5 ? 0.7 : k < 2 * LEVEL_5 ? 0.85 : k < 4 * LEVEL_5 ? 1.35 : 1.7);

/** Headquarters nearer than this on screen, in pixels, share one marker. */
export const HQ_MERGE = 16;

/**
 * The areas' borders (the standard map's provinces, the size of a US state: Bavaria, Ile-de-France, Andalusia), on every
 * zoom: faint on the world, a little stronger from level 2 and from level 4 (owner via the PM, 29 Nov: far off only
 * the larger regions' borders, the fine ones closer in). Width in pixels.
 */
export const AREAS_FROM = 0;
export const areaLine = (k: number): { opacity: number; width: number } =>
  k >= LEVEL_4 ? { opacity: 0.32, width: 0.6 } : k >= LEVEL_2 ? { opacity: 0.22, width: 0.5 } : { opacity: 0.16, width: 0.5 };

/** The provinces' hairlines (a fine map's cuts inside an area), from level 5. Width in pixels. */
export const PROVINCES_FROM = LEVEL_5;
export const PROVINCE_LINE = { opacity: 0.16, width: 0.3 } as const;

/**
 * The detail layer (detail.ts): coasts, borders, rivers and lakes with the points the map files' simplification took
 * out put back, from level 3, where the simplified lines start to show their corners: on world_1914_fine one step in
 * ten that the detail changes strays from it by a screen pixel at zoom 2.9 (on a map 1,500 px wide), half of them by
 * zoom 9.6 (scripts/detail.mjs, 14 Dec 2026). The lighter level is simplified to half a pixel at zoom 8, so a pixel at
 * 16, where the full one takes over: from level 5 it drew points an eighth of a pixel apart, and a wheel step over the
 * Øresund at zoom 8 took twice as long (headless Chrome, 14 Dec 2026).
 */
export const DETAIL_FROM = LEVEL_3;
export const DETAIL_DEEP_FROM = 16;
/** A level, once shown, stays down to this share of the zoom it starts at, so a zoom that rocks across it does not redraw the map each frame. */
export const DETAIL_KEEP = 0.8;
/**
 * Border meshes, and the water with its detail, drawn as tiles (geometry.ts MESH_TILE) from level 2, where a screen shows only some
 * of the map: the browser then strokes only the tiles on it. On world_1914_fine over the Øresund, in a headless Chrome
 * (14 Dec 2026), a pan's frame at zoom 2.5 took 50–53 ms in tiles and 61–66 ms as one path; at zoom 1, where every
 * tile is on screen, tiles cost nothing measurable (78–87 ms a wheel step against 79–81). The world level stays one
 * path all the same, as it was.
 */
export const TILES_FROM = LEVEL_2;

/** A province's area: the standard map's province it was cut from (engine/refine.ts coarseOf), else its own. */
export function areaOf(g: GeometryObject): string {
  const p = (g as GeometryObject<MapRegion>).properties as MapRegion;
  return p.was ?? p.id;
}

/**
 * The countries' borders, dark (the strategy style, owner, 28 Nov), and the soft shade along them inside each country:
 * strokes of the same mesh, widest faintest, under the line. Widths in pixels.
 *
 * The line stays one pixel wide: up to a pixel the browser draws a stroke as a hairline, and the 1.2 tried first
 * doubled the time of a frame while panning (perf.md, "Second pass"); its darkness comes from its opacity. The shade
 * is drawn without antialiasing (WorldMap) for the same reason: faint as it is, its edges do not show.
 */
export const COUNTRY_LINE = { opacity: 0.9, width: 1 } as const;
export const INNER_SHADE = [
  { width: 9, opacity: 0.045 },
  { width: 4.5, opacity: 0.06 },
] as const;
