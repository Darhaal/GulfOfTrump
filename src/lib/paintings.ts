import type { Locale } from "@/engine/types";
import type { MessageKey } from "@/i18n/messages";

/**
 * The owner's paintings (docs/site-redesign-plan.md, decision 8): behind the
 * quotes and tips while a turn is written, those of the game's era and before
 * it; in the main page's first-screen animation, a few between frames of the
 * game. Each has a caption whose hint tells what the place is and what happens
 * there (i18n/paintings). The dates' covers (lib/covers.ts) are paintings of the
 * same kind kept apart: one per date, with their words and credits beside these.
 */
export interface Painting {
  /** The theme's slug, the file's name once the painting comes. */
  id: string;
  /** The year it shows: a game sees only the paintings of its date and before. */
  year: number;
  src: string;
  width: number;
  height: number;
  /** What the picture leaves to the edges: where the camera stays when the frame is cropped. */
  focus?: string;
}

/**
 * The owner's paintings: scenes of the era repainted from real photographs
 * (.claude/handoff/paintings/PROMPTS.md), as public/paintings/<slug>.webp at
 * their full size (1672×940), credited in public/paintings/credits.json under the same slug.
 */
const commissioned = (id: string, year: number, focus?: string): Painting => ({ id, year, src: `/paintings/${id}.webp`, width: 1672, height: 940, focus });

export const COMMISSIONED: readonly Painting[] = [
  commissioned("01-mobilisation-1914", 1914),
  commissioned("02-malmo-1914", 1914),
  commissioned("03-petrograd-1917", 1917),
  commissioned("04-berlin-1919", 1919),
  commissioned("05-depression-1931", 1931),
  commissioned("06-poland-1939", 1939),
  commissioned("07-blitz-1941", 1941),
  commissioned("08-d-day-1944", 1944),
  commissioned("09-victory-1945", 1945),
  commissioned("10-korea-1950", 1950),
  commissioned("11-budapest-1956", 1956),
  commissioned("12-rocket-1958", 1958),
  commissioned("13-blockade-1962", 1962),
  commissioned("14-prague-1968", 1968),
  commissioned("15-apollo-1969", 1969),
  commissioned("16-sinai-1973", 1973),
  commissioned("17-tehran-1979", 1979),
  commissioned("18-moscow-1991", 1991),
  commissioned("19-maidan-2014", 2014),
  commissioned("20-ukraine-2022", 2022),
  commissioned("21-trenches-1916", 1916),
  commissioned("22-grand-fleet-1910s", 1914),
  commissioned("23-biplanes-1918", 1918),
  commissioned("24-armistice-1918", 1918),
  commissioned("25-armoured-train-1919", 1919),
  commissioned("26-assembly-line-1920s", 1920),
  commissioned("27-dnieper-dam-1932", 1932),
  commissioned("28-dust-storm-1935", 1935),
  commissioned("29-airship-1930s", 1931),
  commissioned("30-barcelona-1936", 1936),
  commissioned("31-dunkirk-1940", 1940),
  commissioned("32-spitfires-1940", 1940),
  commissioned("33-stalingrad-1943", 1943),
  commissioned("34-berlin-airlift-1948", 1948),
  commissioned("35-beiping-1949", 1949),
  commissioned("36-ivy-mike-1952", 1952),
  commissioned("37-berlin-wall-1961", 1961),
  commissioned("38-vietnam-1966", 1966),
  commissioned("39-paris-1968", 1968),
  commissioned("40-gas-lines-1974", 1974),
  commissioned("41-parade-1964", 1964),
  commissioned("42-gdansk-1980", 1980),
  commissioned("43-afghanistan-1987", 1987),
  commissioned("44-baltic-way-1989", 1989),
  commissioned("45-berlin-wall-1989", 1989),
  commissioned("46-kuwait-1991", 1991),
  commissioned("47-kosovo-1999", 1999),
  commissioned("48-baghdad-2003", 2003),
  commissioned("49-tahrir-2011", 2011),
  commissioned("50-falcon-landing-2016", 2016),
  commissioned("51-potsdamer-platz-1933", 1933),
  commissioned("52-korea-refugees-1950", 1950),
  commissioned("53-train-1914", 1914),
];

/**
 * The painting behind the `n`th line while a turn is written: the nearest
 * before the game's date first, then back through the earlier ones by turns –
 * never a scene from the game's future.
 */
export function paintingFor(date: string, n: number): Painting {
  const year = Number(date.slice(0, 4));
  const before = COMMISSIONED.filter((p) => p.year <= year).sort((a, b) => b.year - a.year);
  const pool = before.length ? before : [COMMISSIONED[0]];
  return pool[n % pool.length];
}

/** A painting's words in one language: the caption under it and the summary its hint opens. */
export interface PaintingText {
  /** The place and the day: "Paris, 3 August 1914"; the last comma parts the place from the day. */
  caption: string;
  /** What happens there, a few words: the title of the loading screen's caption ("Mobilisation"). */
  event: string;
  summary: string;
}

/** A caption's place and day apart: the loading screen sets them as "Paris · 3 August 1914". */
export function captionParts(caption: string): { place: string; day: string } {
  const cut = caption.lastIndexOf(", ");
  return cut < 0 ? { place: caption, day: "" } : { place: caption.slice(0, cut), day: caption.slice(cut + 2) };
}

/**
 * A painting for the loading screen: one of the game's date or before it, at random, and not the one just shown
 * when another can be had. Before the earliest painting's year, the earliest.
 */
export function loadingPainting(date: string, not?: string, random: () => number = Math.random): Painting {
  const year = Number(date.slice(0, 4));
  const before = COMMISSIONED.filter((p) => p.year <= year);
  const pool = before.length > 1 ? before.filter((p) => p.id !== not) : before.length ? before : [COMMISSIONED[0]];
  return pool[Math.floor(random() * pool.length)];
}

const TEXTS: Record<Locale, () => Promise<{ default: Readonly<Record<string, PaintingText>> }>> = {
  ru: () => import("@/i18n/paintings/ru"),
  uk: () => import("@/i18n/paintings/uk"),
  en: () => import("@/i18n/paintings/en"),
};
const loaded = new Map<Locale, Promise<Readonly<Record<string, PaintingText>>>>();

/** A language's captions and summaries, fetched once, when a painting first needs them. */
export function loadPaintingTexts(locale: Locale): Promise<Readonly<Record<string, PaintingText>>> {
  let texts = loaded.get(locale);
  if (!texts) {
    texts = TEXTS[locale]().then((m) => m.default);
    loaded.set(locale, texts);
  }
  return texts;
}

/** One of the first screen's shots: a painting under its caption (i18n/paintings), or a frame of the game (public/screens) with its line in the three languages. */
export interface HeroShot {
  kind: "painting" | "frame";
  /** The painting's slug: its caption, and the hint that tells the place. */
  painting?: string;
  src: string;
  width: number;
  height: number;
  /** A frame's line. */
  caption?: MessageKey;
  /** The frame's name in public/screens, so each language shows its own interface. */
  screen?: string;
  focus?: string;
  /** Which way the camera drifts while the shot is on. */
  move: "in" | "out" | "left" | "right";
}

const frame = (screen: string, width: number, height: number, caption: MessageKey, move: HeroShot["move"], focus = "50% 30%"): HeroShot => ({
  kind: "frame",
  src: `/screens/${screen}.jpg`,
  screen,
  width,
  height,
  caption,
  move,
  focus,
});

/** The frames of the game, one before every two paintings, by turns. */
const FRAMES: readonly HeroShot[] = [
  frame("orders", 1600, 1000, "site.hero.shot.orders", "left"),
  frame("turn", 1600, 1000, "site.hero.shot.turn", "right"),
  frame("diplomacy", 1600, 1000, "site.hero.shot.diplomacy", "out", "50% 45%"),
  frame("timelapse", 996, 727, "site.hero.shot.timelapse", "in", "50% 50%"),
];
const MOVES: readonly HeroShot["move"][] = ["in", "right", "out", "left"];

/** A small seeded generator (mulberry32): the same seed, the same order. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The first screen's shots, about 4.5 seconds each: all the owner's
 * paintings, two at a time after a frame of the game. Seed 0 keeps the
 * paintings in their order – the page as the server draws it; any other seed
 * shuffles them, so each visit sees its own order (owner, 27 November).
 */
export function heroShots(seed = 0): HeroShot[] {
  const paintings = [...COMMISSIONED];
  if (seed) {
    const random = seeded(seed);
    for (let i = paintings.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [paintings[i], paintings[j]] = [paintings[j], paintings[i]];
    }
  }
  return paintings.flatMap((p, i) => {
    const shot: HeroShot = { kind: "painting", painting: p.id, src: p.src, width: p.width, height: p.height, focus: p.focus, move: MOVES[i % MOVES.length] };
    return i % 2 === 0 ? [FRAMES[(i / 2) % FRAMES.length], shot] : [shot];
  });
}

/**
 * The app menu's paintings (docs/app-menu-redesign-plan.md): the owner's paintings only, no frames of the game, in an
 * order of their own for each launch – seed 0 keeps theirs, as the server draws the page.
 */
export function menuShots(seed = 0): HeroShot[] {
  return heroShots(seed).filter((shot) => shot.kind === "painting");
}

/** How long a painting stays in the app's menu: slow, as the owner asked of the mock-up's seven seconds. */
export const MENU_SHOT_MS = 15_000;

/** How long each shot stays, and how long two shots cross-fade. */
export const SHOT_MS = 4500;
export const FADE_MS = 1200;
