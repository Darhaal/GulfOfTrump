import type { LucideIcon } from "lucide-react";

/**
 * The map's markers, set D (owner, 28 Nov: strategy-game badges): hard shapes with an ink edge and a hard shadow, a sign
 * inside – a diamond for a port, a hexagon for a spaceport, a staff's frame for a headquarters, a warning triangle for a
 * protest (a resource stays a circle, ringed in ink). The player's own headquarters dark, a riot in the war's red. Plain
 * shapes in the theme's tokens: the map pans
 * and zooms with hundreds of them. Sizes are pixels round the origin (drawn inside WorldMap's pin).
 */

export type BadgeShape = "diamond" | "hexagon" | "frame" | "triangle";
/** How a badge is filled: plain, the player's own (dark), the war's (a riot), the sea's (a port, its sign blue). */
export type BadgeTone = "plain" | "own" | "war" | "sea";

const FILL: Record<BadgeTone, string> = { plain: "var(--surface)", own: "var(--ink)", war: "var(--war)", sea: "var(--surface)" };
const SIGN: Record<BadgeTone, string> = { plain: "var(--ink)", own: "var(--on-ink)", war: "var(--on-ink)", sea: "var(--river)" };

/** A regular polygon's corners round the origin, as an SVG points list. */
export function corners(n: number, r: number, turn = 0): string {
  return Array.from({ length: n }, (_, i) => {
    const a = turn + (i * 2 * Math.PI) / n;
    return `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`;
  }).join(" ");
}

/** A five-pointed star's corners round the origin, its first point up. */
export function starCorners(r: number, inner = 0.42): string {
  return Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * inner : r;
    return `${(Math.cos(a) * rr).toFixed(2)},${(Math.sin(a) * rr).toFixed(2)}`;
  }).join(" ");
}

const POINTS: Record<Exclude<BadgeShape, "frame">, string> = {
  diamond: corners(4, 7),
  hexagon: corners(6, 6.6, Math.PI / 6),
  triangle: "0,-7.4 7.6,5.6 -7.6,5.6",
};

/** Each shape's half-width in pixels: where a name or a count beside it begins. */
export const BADGE_HALF: Record<BadgeShape, number> = { diamond: 7, hexagon: 5.7, frame: 7, triangle: 7.6 };
/** The frame's half-height: a merged headquarters' count sits on its corner. */
export const FRAME_HALF_HEIGHT = 5;
/** Each shape's lowest point below its centre, pixels (POINTS, Body): where a badge stood on a point rests. */
const BADGE_BOTTOM: Record<BadgeShape, number> = { diamond: 7, hexagon: 6.6, frame: FRAME_HALF_HEIGHT, triangle: 5.6 };
/** Each shape's highest point over its centre, pixels: a merged headquarters' count (CountTab) tops its frame. */
const BADGE_TOP: Record<BadgeShape, number> = { diamond: 7, hexagon: 6.6, frame: 8.6, triangle: 7.4 };
/**
 * How far over its point a marker's lowest point stands, pixels (owner via the PM, 1 Dec: «название щас закрывает
 * значок»): over half the line of a town's name beside the dot as the names' layout measures it (places.ts
 * placeBoxes: 1.15 of the font, the largest with the markers 12 px, so 6.9), so the name to the dot's right or left
 * keeps its side, and its edge and shadow (under a pixel) clear of the letters.
 */
export const MARKER_LIFT = 7;
/** The shift that stands a badge of `shape` at `scale` on its point: its centre lifted so its bottom is MARKER_LIFT over it. */
export const standOn = (shape: BadgeShape, scale = 1) => `translate(0 ${-(BADGE_BOTTOM[shape] * scale + MARKER_LIFT).toFixed(2)})`;
/** The box a badge stood on its point takes, pixels round the point (left, top, right, bottom): what the towns' names keep out of. */
export function standBox(shape: BadgeShape, scale = 1): [number, number, number, number] {
  const half = BADGE_HALF[shape] * scale;
  return [-half, -(MARKER_LIFT + (BADGE_BOTTOM[shape] + BADGE_TOP[shape]) * scale), half, -MARKER_LIFT];
}
/** The hard shadow's offset, pixels: down and a little right, as a light from the upper left casts it. */
const SHADOW = "translate(0.7 0.9)";

function Body({ shape, fill, edge }: { shape: BadgeShape; fill: string; edge?: boolean }) {
  const line = edge ? { stroke: "var(--ink)", strokeWidth: 1.1, strokeLinejoin: "round" as const } : {};
  const paint = edge ? { fill } : { fill, fillOpacity: 0.18 };
  return shape === "frame" ? (
    <rect x={-7} y={-FRAME_HALF_HEIGHT} width={14} height={FRAME_HALF_HEIGHT * 2} rx={0.6} {...paint} {...line} />
  ) : (
    <polygon points={POINTS[shape]} {...paint} {...line} />
  );
}

/**
 * One badge round the origin with its sign; `scale` grows it (a protest's later stages). A triangle's sign is a little
 * smaller, to stay inside its narrowing top.
 */
export function Badge({ shape, tone = "plain", icon: Icon, scale = 1 }: { shape: BadgeShape; tone?: BadgeTone; icon: LucideIcon; scale?: number }) {
  const s = shape === "triangle" ? (tone === "war" ? 3.2 : 3) : 3.3;
  return (
    <g transform={scale !== 1 ? `scale(${scale})` : undefined}>
      <g transform={SHADOW}>
        <Body shape={shape} fill="var(--shade)" />
      </g>
      <Body shape={shape} fill={FILL[tone]} edge />
      <Icon x={-s} y={-s} size={2 * s} color={SIGN[tone]} strokeWidth={2.4} />
    </g>
  );
}

/** How many headquarters share a badge: a small dark tab on the frame's upper right corner. */
export function CountTab({ n }: { n: number }) {
  const width = 7 + (String(n).length - 1) * 3.6;
  return (
    <g pointerEvents="none">
      <rect x={5} y={-8.6} width={width} height={7} rx={1} fill="var(--ink)" />
      <text x={5 + width / 2} y={-3} fontSize={6.5} fontWeight={800} textAnchor="middle" fill="var(--on-ink)">
        {n}
      </text>
    </g>
  );
}

/**
 * A resource's mark: a circle of the resource's colour (data) with set D's black ring, its radius `r` by output (owner,
 * 28 Nov: «Давай оставим для ресурсов круги с чёрным ободком»). No shadow: at the small sizes it is not seen, and the
 * resources map draws hundreds of these.
 */
export function ResourceBadge({ r, color, cx = 0 }: { r: number; color: string; cx?: number }) {
  return <circle cx={cx} r={r} fill={color} stroke="var(--ink)" strokeWidth={1} />;
}
