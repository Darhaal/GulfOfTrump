"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * A press photo printed the way a newspaper prints one (PM, 1 December): the grey photo under a 45° halftone screen
 * drawn at the size it is shown – one dot per cell of about 2.4 CSS px, its area the photo's tone – in the theme's
 * ink on the theme's page. Drawn rather than baked into the file, it stays sharp at any size without moiré, the
 * files stay small, and the owner's own photo can replace one under the same name. On a dark page the dots are
 * light and stand for the photo's light, so the picture stays a positive.
 */
const ANGLE = Math.PI / 4;
const CELL = 2.4;
/** Below about three device pixels a cell cannot hold a round dot, and the screen beats against the pixels. */
const MIN_CELL = 3;
/** Prints kept for the pages turned back to (the leaf of a turn draws the same pages again). */
const KEEP = 32;
/** A print this close in size (device pixels) is shown scaled rather than printed again. */
const NEAR = 2;
/** The screen is printed a few milliseconds at a time, so a page turning over it never stutters. */
const SLICE = 6;

type RGB = [number, number, number];
interface Palette {
  ink: RGB;
  paper: RGB;
  key: string;
}

const loads = new Map<string, Promise<HTMLImageElement>>();
/** The photo, decoded off the main thread before it is drawn. */
function load(src: string): Promise<HTMLImageElement> {
  let loading = loads.get(src);
  if (!loading) {
    loading = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => img.decode().then(() => resolve(img), () => resolve(img));
      img.onerror = () => {
        loads.delete(src);
        reject(new Error(`photo ${src}`));
      };
      img.src = src;
    });
    loads.set(src, loading);
  }
  return loading;
}

interface Print {
  src: string;
  palette: string;
  canvas: HTMLCanvasElement;
}
const prints: Print[] = [];
function nearest(src: string, palette: string, width: number, height: number): Print | undefined {
  return prints.find((p) => p.src === src && p.palette === palette && Math.abs(p.canvas.width - width) <= NEAR && Math.abs(p.canvas.height - height) <= NEAR);
}
function keep(print: Print) {
  prints.unshift(print);
  prints.length = Math.min(prints.length, KEEP);
}

let palette: Palette | null = null;
/** The theme's ink and page as RGB, read once per theme through a one-pixel canvas (any CSS colour works). */
function paletteOf(): Palette {
  if (palette) return palette;
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const style = getComputedStyle(document.documentElement);
  const read = (token: string, fallback: RGB): RGB => {
    if (!probe) return fallback;
    probe.fillStyle = `rgb(${fallback.join(",")})`;
    probe.fillStyle = style.getPropertyValue(token).trim() || probe.fillStyle;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
    return [r, g, b];
  };
  const ink = read("--ink", [30, 27, 23]);
  const paper = read("--page", [245, 240, 230]);
  palette = { ink, paper, key: `${ink.join(",")}/${paper.join(",")}` };
  return palette;
}

const luma = ([r, g, b]: RGB) => 0.299 * r + 0.587 * g + 0.114 * b;
const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** The photo covering a width × height box (device pixels), screened in ink on paper; null if cancelled. */
async function print(img: HTMLImageElement, width: number, height: number, cell: number, { ink, paper }: Palette, cancelled: () => boolean): Promise<HTMLCanvasElement | null> {
  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  const ctx = out.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
  const sw = width / scale;
  const sh = height / scale;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height);
  const d = pixels.data;
  const lightPage = luma(paper) >= luma(ink);
  const cos = Math.cos(ANGLE);
  const sin = Math.sin(ANGLE);
  let y = 0;
  while (y < height) {
    const until = performance.now() + SLICE;
    for (; y < height && performance.now() < until; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const light = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
        const tone = lightPage ? 1 - light : light;
        const u = ((x + 0.5) * cos + (y + 0.5) * sin) / cell;
        const v = ((y + 0.5) * cos - (x + 0.5) * sin) / cell;
        const du = u - Math.round(u);
        const dv = v - Math.round(v);
        // The dot's radius gives it the tone's share of the cell; its edge is softened over one device pixel.
        const cover = Math.min(1, Math.max(0, (Math.sqrt(tone / Math.PI) - Math.sqrt(du * du + dv * dv)) * cell + 0.5));
        d[i] = paper[0] + (ink[0] - paper[0]) * cover;
        d[i + 1] = paper[1] + (ink[1] - paper[1]) * cover;
        d[i + 2] = paper[2] + (ink[2] - paper[2]) * cover;
        d[i + 3] = 255;
      }
    }
    if (y < height) {
      await pause();
      if (cancelled()) return null;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return out;
}

/**
 * Fills its parent, which sets the size. The photo loads when it nears the screen; until it is printed the parent's
 * flat tone shows. A print already made shows before the first paint; a new size or theme prints it again.
 */
export default function Halftone({ src }: { src: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = ref.current;
    const box = canvas?.parentElement;
    if (!canvas || !box) return;
    let live = true;
    let seen = false;
    let printing = false;
    let shown = "";
    let size = { width: 0, height: 0, dpr: 1 };
    const show = (key: string, made: HTMLCanvasElement) => {
      if (canvas.width !== size.width || canvas.height !== size.height) {
        canvas.width = size.width;
        canvas.height = size.height;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(made, 0, 0, size.width, size.height);
      shown = key;
    };
    const draw = () => {
      const { width, height, dpr } = size;
      if (!live || !width || !height) return;
      const colours = paletteOf();
      const key = `${width}x${height}|${colours.key}`;
      if (key === shown) return;
      const ready = nearest(src, colours.key, width, height);
      if (ready) return show(key, ready.canvas);
      if (!seen || printing) return;
      printing = true;
      load(src)
        .then((img) => (live ? print(img, width, height, Math.max(MIN_CELL, CELL * dpr), colours, () => !live) : null))
        .then((made) => {
          printing = false;
          if (!made) return;
          keep({ src, palette: colours.key, canvas: made });
          draw();
        })
        .catch(() => {
          printing = false;
        });
    };
    // The size in device pixels, from layout, before the first paint and on every change (a zoom or a new screen too).
    const resized = new ResizeObserver(([entry]) => {
      const dpr = window.devicePixelRatio || 1;
      const px = entry.devicePixelContentBoxSize?.[0];
      size = px ? { width: px.inlineSize, height: px.blockSize, dpr } : { width: Math.round(entry.contentRect.width * dpr), height: Math.round(entry.contentRect.height * dpr), dpr };
      draw();
    });
    try {
      resized.observe(box, { box: "device-pixel-content-box" });
    } catch {
      resized.observe(box);
    }
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        seen = true;
        near.disconnect();
        draw();
      },
      { rootMargin: "600px" },
    );
    near.observe(box);
    const themed = new MutationObserver(() => {
      palette = null;
      draw();
    });
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    return () => {
      live = false;
      resized.disconnect();
      near.disconnect();
      themed.disconnect();
    };
  }, [src]);

  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 h-full w-full" />;
}
