import type { Locale } from "@/engine/types";
import { labelRise } from "./names";

/**
 * The relief and the sea (public/maps/sea.json, built by scripts/build-relief.mjs from Natural Earth): where the relief's
 * picture lies, the sea deeper than 200, 2,000 and 4,000 metres, and the marine areas' names. All in the map
 * projection's own units (Natural Earth 1 at scale 1, no translation), which a drawing scales and moves by its own
 * projection.
 */
export interface SeaData {
  /** The relief picture's box: x, y, width, height. */
  relief: [number, number, number, number];
  /** Shallow to deep, each the sea deeper than `metres` as one path. */
  depths: { metres: number; d: string }[];
  /** x, y, the zoom a name shows from (0 the world, 1 level 2, 2 level 4; zooms.ts seaLevel), and the name in Russian, Ukrainian, English. */
  names: SeaName[];
}
export type SeaName = [number, number, 0 | 1 | 2, string, string, string];

/** The relief's picture (its shadows, lit slopes and terrain tint in one): the computer's, and a smaller one for phones. */
export const RELIEF = {
  full: "/maps/relief.webp",
  phone: "/maps/relief-phone.webp",
} as const;

/** A sea name's size on screen in pixels, by its zoom: oceans, seas and large gulfs, then the rest. */
export const SEA_FONT = [9.25, 8.25, 7.5] as const;

export const seaNameOf = (n: SeaName, locale: Locale): string => n[locale === "ru" ? 3 : locale === "uk" ? 4 : 5];

/** A line of a sea name below the one before it, in ems. */
export const SEA_LEADING = 1.2;

/**
 * A sea name's lines: an ocean's in spaced capitals, its last word on a line of its own ("NORTH ATLANTIC / OCEAN"), so it
 * fits between the continents far off; any other name on one line.
 */
export function seaLines(name: SeaName, locale: Locale): string[] {
  const text = seaNameOf(name, locale);
  if (name[2] !== 0) return [text];
  const upper = text.toUpperCase();
  const cut = upper.lastIndexOf(" ");
  return cut > 0 ? [upper.slice(0, cut), upper.slice(cut + 1)] : [upper];
}

type Box = [number, number, number, number];
const overlaps = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/**
 * The sea names to draw up to a level, none over another or over what `taken` holds (the places' names and dots, in
 * screen pixels): a name that would cover one steps a line up or down, and is left out if both are taken too (wider
 * names first). `toScreen` turns a name's point into screen pixels; `dy` is how far a name stepped, in pixels.
 */
export function placeSeaNames(
  sea: SeaData,
  level: number,
  locale: Locale,
  toScreen: (x: number, y: number) => [number, number],
  taken: Box[] = [],
): { name: SeaName; lines: string[]; dy: number }[] {
  const kept: { name: SeaName; lines: string[]; dy: number; box: Box }[] = [];
  for (const name of sea.names) {
    if (name[2] > level) continue;
    const lines = seaLines(name, locale);
    const [x, y] = toScreen(name[0], name[1]);
    const font = SEA_FONT[name[2]];
    // Oceans are spaced capitals, wider per letter.
    const half = (Math.max(...lines.map((l) => l.length)) * font * (name[2] === 0 ? 0.7 : 0.55)) / 2;
    const tall = ((lines.length - 1) * SEA_LEADING * font) / 2;
    // Each line lies on a gentle arc (names.ts): the first one's risen middle takes room above.
    const rise = labelRise(lines[0], lines[0].length * font * (name[2] === 0 ? 0.7 : 0.55));
    const step = 2 * tall + font * 1.8;
    for (const dy of [0, -step, step]) {
      const box: Box = [x - half - 3, y + dy - tall - font - rise, x + half + 3, y + dy + tall + font * 0.6];
      if (kept.some((k) => overlaps(box, k.box)) || taken.some((t) => overlaps(box, t))) continue;
      kept.push({ name, lines, dy, box });
      break;
    }
  }
  return kept.map(({ name, lines, dy }) => ({ name, lines, dy }));
}
