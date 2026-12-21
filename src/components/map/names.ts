import type { CountryLabel } from "./overlays";

/**
 * How a country's name lies on the map (owner, 28 Nov): along its land's long axis, stretched across it – the size and
 * the letter-spacing follow the land's extent on screen – and on a gentle arc when the land is large. Shared by the map
 * (WorldMap) and its pictures (picture.ts), which draw it in the map's condensed "staff" face (--font-map). The other
 * names' arc is at the end.
 */
export interface NameLayout {
  /** Font size and letter-spacing, in pixels. */
  font: number;
  spacing: number;
  /** Clockwise from east, in degrees. */
  angle: number;
  /** The span the name runs along, in pixels, and how far its middle rises above its ends (0 for a straight name). */
  length: number;
  rise: number;
}

/** A condensed letter's mean width, in ems: enough to size a name and keep it apart from towns. */
export const NAME_EM = 0.5;
/**
 * The smallest name drawn, in pixels: a land too small on screen to hold it at this size shows no name. Over 1.35 times
 * the smallest capital name (places.ts), so a capital never reads as large as its country.
 */
export const NAME_MIN_FONT = 11;
/**
 * Up to FULL_FONT a name grows with its land's breadth on screen; beyond it, a large land's (China, Russia, the USA,
 * Canada) grows on at BEYOND of that pace up to MAX_FONT (owner via the PM, 29 Nov: the big countries' names read tiny).
 */
const FULL_FONT = 22;
const BEYOND = 0.35;
const MAX_FONT = 40;
/** Of the land's long axis on screen, the share its name spans. */
const SPAN = 0.6;
/**
 * The share a name may take at the smallest size, letters tight, before the land is called too small for it (owner via
 * the PM, 28 Nov: a large country keeps its name close in – France on a phone). Only for a land thick enough for that
 * size: a small country's name spread over all of it would leave its capital no room.
 */
const TIGHT_SPAN = 0.9;
/** The most space between letters, in ems: wider, a name falls apart into letters. */
const MAX_SPACING = 0.8;
/** From this many pixels of span a name bends, by this share of its span at the middle. */
const ARC_FROM = 220;
const ARC = 0.05;

/**
 * A name's layout at a zoom where a map unit is `scale` pixels; null when the land is too small on screen for it. `fit`
 * is the share of its usual span it may take: less spacing first, then a smaller size, never under the smallest.
 */
export function nameLayout(label: Pick<CountryLabel, "long" | "wide" | "angle">, name: string, scale: number, fit = 1): NameLayout | null {
  const letters = [...name].length;
  if (!letters) return null;
  const long = label.long * scale;
  const wide = label.wide * scale;
  const span = long * SPAN * fit;
  const grown = wide * 0.28;
  let font = Math.max(NAME_MIN_FONT, grown <= FULL_FONT ? grown : Math.min(MAX_FONT, FULL_FONT + (grown - FULL_FONT) * BEYOND));
  if (letters * font * NAME_EM > span) font = span / (letters * NAME_EM);
  if (font < NAME_MIN_FONT) {
    if (grown < NAME_MIN_FONT || letters * NAME_MIN_FONT * NAME_EM > long * TIGHT_SPAN) return null;
    font = NAME_MIN_FONT;
  }
  // The rest of the span goes between the letters, at most about a letter's width each.
  const spacing = letters > 1 ? Math.min(font * MAX_SPACING, Math.max(0, (span - letters * font * NAME_EM) / (letters - 1))) : 0;
  const length = letters * font * NAME_EM + spacing * (letters - 1);
  // A round land's axis means little: its name lies level. Only a long, narrow land turns its name steeply (Chile,
  // Italy); others tilt at most a little, and nothing stands upright.
  const ratio = label.wide > 0 ? label.long / label.wide : 1;
  const round = ratio < 1.25;
  const steepest = ratio >= 2.2 ? 75 : 30;
  const angle = round ? 0 : Math.max(-steepest, Math.min(steepest, label.angle));
  const rise = length >= ARC_FROM && !round ? length * ARC : 0;
  return { font, spacing, angle, length, rise };
}

/**
 * The boxes a name takes on screen, centred on (x, y) in pixels: a box per stretch of about two letters along its line,
 * so a slanted name does not claim the whole square round it. Each is [x0, y0, x1, y1].
 */
export function nameBoxes(layout: NameLayout, x: number, y: number): [number, number, number, number][] {
  const { font, angle, length, rise } = layout;
  const rad = (angle * Math.PI) / 180;
  const [cos, sin] = [Math.cos(rad), Math.sin(rad)];
  const steps = Math.max(1, Math.ceil(length / (font * 1.2)));
  const half = font * 0.6;
  const out: [number, number, number, number][] = [];
  for (let i = 0; i < steps; i += 1) {
    const t = (i + 0.5) / steps - 0.5;
    const along = t * length;
    // The arc's height at this point: a parabola through the ends and the risen middle.
    const up = rise * (1 - 4 * t * t);
    const cx = x + cos * along + sin * up;
    const cy = y + sin * along - cos * up;
    const r = Math.max(half, length / steps / 2);
    out.push([cx - r, cy - half, cx + r, cy + half]);
  }
  return out;
}

/** The shares of its span a name tries, longest first, until it lies inside its land. */
const FITS = [1, 0.85, 0.7, 0.55, 0.42, 0.3, 0.2];
/** How many other spots of its land a straight name at the smallest size tries, nearest first. */
export const NAME_SPOTS = 24;

/**
 * The points a name covers on screen, pixels from its centre: along its line from end to end, and a third of its size
 * above and below it.
 */
export function namePoints({ font, angle, length, rise }: NameLayout): [number, number][] {
  const rad = (angle * Math.PI) / 180;
  const [cos, sin] = [Math.cos(rad), Math.sin(rad)];
  const steps = Math.max(4, Math.ceil(length / (font * 0.75)));
  const out: [number, number][] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps - 0.5;
    const along = t * length;
    const arc = rise * (1 - 4 * t * t);
    for (const off of [-0.32, 0, 0.32]) {
      const up = arc + off * font;
      out.push([cos * along + sin * up, sin * along - cos * up]);
    }
  }
  return out;
}

/**
 * A name laid inside its own land (owner via the PM, 29 Nov: Norway's, Sweden's, Finland's and Thailand's names ran over
 * their neighbours and the sea): its arc as laid out, else shorter – less spacing first, then a smaller size – down to
 * the smallest size; else a straight name at the smallest size, along the land or level, at its centre or at one of
 * `spots()` (pixels from the centre). `inside(x, y)` says whether a point, pixels from the centre, lies on the land.
 * Null when the land is too small on screen, or no spot holds the name; (dx, dy) moves the name from the centre.
 */
export function fitName(
  label: Pick<CountryLabel, "long" | "wide" | "angle">,
  name: string,
  scale: number,
  inside: (x: number, y: number) => boolean,
  spots: () => readonly [number, number][] = () => [],
): { layout: NameLayout; dx: number; dy: number } | null {
  const fits = (layout: NameLayout, dx = 0, dy = 0) => namePoints(layout).every(([x, y]) => inside(x + dx, y + dy));
  let angle = 0;
  for (const fit of FITS) {
    const layout = nameLayout(label, name, scale, fit);
    if (!layout) return null;
    if (fits(layout)) return { layout, dx: 0, dy: 0 };
    angle = layout.angle;
    if (layout.font <= NAME_MIN_FONT && layout.spacing === 0) break;
  }
  const straight = { font: NAME_MIN_FONT, spacing: 0, length: [...name].length * NAME_MIN_FONT * NAME_EM, rise: 0 };
  for (const [dx, dy] of [[0, 0] as const, ...spots()]) {
    for (const a of angle ? [angle, 0] : [0]) {
      const layout = { ...straight, angle: a };
      if (fits(layout, dx, dy)) return { layout, dx, dy };
    }
  }
  return null;
}

/** The arc a bent name runs along, as an SVG path round its own centre (before the rotation): left to right. */
export const namePath = ({ length, rise }: NameLayout) => `M${-length / 2},0Q0,${-2 * rise} ${length / 2},0`;

/*
 * Sea and ocean names on a gentle arc too (owner, 28 Nov), each line one even curve that its letters follow (owner via
 * the PM, 29 Nov: «буквы прыгают странно» – letters raised one by one onto the arc stepped like stairs). City and port
 * names are straight.
 */

/** Of a label's length, how far its middle rises above its ends. */
export const LABEL_ARC = 0.06;
/** Names of up to this many letters stay straight: on a word this short an arc looks forced (Рим, Киев, Баку). */
export const STRAIGHT_UP_TO = 4;

/** How far a label's middle rises above its ends, in pixels, for a name `width` pixels wide; 0 for a short name. */
export function labelRise(name: string, width: number): number {
  return [...name].length > STRAIGHT_UP_TO ? width * LABEL_ARC : 0;
}

/** Each letter's height on the arc, in pixels (negative is up), first to last, the letters taken as evenly spaced. */
export function arcHeights(letters: number, rise: number): number[] {
  return Array.from({ length: letters }, (_, i) => {
    const t = (i + 0.5) / letters - 0.5;
    return -rise * (1 - 4 * t * t);
  });
}

/**
 * The arc a line of `width` pixels follows, risen `rise` at its middle, with its ends on the line `y`: an SVG path
 * through them, run on as far again each way at the same curve, so a line a little longer than measured still fits.
 */
export const arcPath = (width: number, rise: number, y = 0) =>
  `M${-width},${y + 3 * rise}Q0,${y - 5 * rise} ${width},${y + 3 * rise}`;
