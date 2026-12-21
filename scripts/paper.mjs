/**
 * Paints the worn paper the pages lie on (public/paper/light.webp, dark.webp):
 * one 512-pixel tile per theme that repeats seamlessly, the oil palette's
 * umber stains on the light page and faint ivory wear on the dark one
 * (globals.css, `paper` and `sheet`).
 *
 *   npm run paper
 *
 * It was painted together with the dates' old oil scenes until the owner's
 * covers replaced them (lib/covers.ts); the tiles it writes are the same.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { OIL, sharp } from "./portraits/oil.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const PAPER = path.join(ROOT, "public/paper");

/** The paper's tile: it repeats seamlessly, so every pattern on it wraps round its edges. */
const T = 512;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth noise of `cells` cells across the tile, wrapping at the edges. */
function periodic(cells, rand) {
  const grid = Float32Array.from({ length: cells * cells }, () => rand());
  const at = (i, j) => grid[((j + cells) % cells) * cells + ((i + cells) % cells)];
  const ease = (t) => t * t * (3 - 2 * t);
  const out = new Float32Array(T * T);
  for (let y = 0; y < T; y++) {
    const gy = (y / T) * cells;
    const j = Math.floor(gy);
    const fy = ease(gy - j);
    for (let x = 0; x < T; x++) {
      const gx = (x / T) * cells;
      const i = Math.floor(gx);
      const fx = ease(gx - i);
      const top = at(i, j) * (1 - fx) + at(i + 1, j) * fx;
      const bottom = at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx;
      out[y * T + x] = top * (1 - fy) + bottom * fy;
    }
  }
  return out;
}

/** Thin fibres and a few scratches, drawn round the tile's edges. */
function fibres(rand, count, length, strength) {
  const out = new Float32Array(T * T);
  for (let n = 0; n < count; n++) {
    let x = rand() * T;
    let y = rand() * T;
    let a = rand() * Math.PI * 2;
    const len = length * (0.4 + rand());
    const s = strength * (0.5 + rand() * 0.5);
    for (let k = 0; k < len; k++) {
      a += (rand() - 0.5) * 0.18;
      x += Math.cos(a);
      y += Math.sin(a);
      const i = ((Math.round(y) % T) + T) % T;
      const j = ((Math.round(x) % T) + T) % T;
      out[i * T + j] = Math.max(out[i * T + j], s);
    }
  }
  return out;
}

/**
 * How worn each point of the paper is (0 clean, 1 most): broad stains of
 * oil and age, mottling, fibres and a few specks.
 */
function wear(seed) {
  const rand = rng(seed);
  const stains = [periodic(3, rand), periodic(6, rand), periodic(12, rand)];
  const mottle = [periodic(32, rand), periodic(64, rand)];
  const lines = fibres(rand, 420, 20, 1);
  const out = new Float32Array(T * T);
  for (let i = 0; i < out.length; i++) {
    const stain = Math.max(0, stains[0][i] * 0.55 + stains[1][i] * 0.3 + stains[2][i] * 0.15 - 0.45) * 1.8;
    const grain = mottle[0][i] * 0.6 + mottle[1][i] * 0.4;
    const speck = rand() < 0.0015 ? 0.6 + rand() * 0.4 : 0;
    out[i] = Math.min(1, stain * 0.8 + grain * 0.24 + lines[i] * 0.16 + speck * 0.45);
  }
  return out;
}

/** One tile of paper: the oil ramp's `tone` laid over the page's own colour, as strong as the wear and `alpha`. */
async function paperTile(file, tone, alpha, seed) {
  const w = wear(seed);
  const rgba = Buffer.alloc(T * T * 4);
  for (let i = 0; i < T * T; i++) {
    rgba[i * 4] = tone[0];
    rgba[i * 4 + 1] = tone[1];
    rgba[i * 4 + 2] = tone[2];
    rgba[i * 4 + 3] = Math.round(255 * Math.min(1, w[i] * alpha));
  }
  const out = await sharp(rgba, { raw: { width: T, height: T, channels: 4 } }).webp({ quality: 70, alphaQuality: 60, effort: 6 }).toBuffer();
  writeFileSync(file, out);
  console.log(`${path.relative(ROOT, file)}: ${Math.round(out.length / 1024)} KB`);
}

mkdirSync(PAPER, { recursive: true });
// Umber stains on the light page; on the dark one, faint ivory wear.
await paperTile(path.join(PAPER, "light.webp"), OIL[2][1], 0.2, 11);
await paperTile(path.join(PAPER, "dark.webp"), OIL[3][1], 0.1, 11);
