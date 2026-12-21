// Writes src/engine/flagColors.ts: each flag's colour for the map, from the flag itself – the files of public/flags and
// the flags the game draws (src/components/Flag.tsx). Run by `npm run flags -- --colours` (scripts/flags.mjs), not by
// the test suite.
//
// A flag's colours averaged by their area in OKLab – an average in RGB turns red and green into mud – with the white
// and the near-black fields weighing 0.3 (Japan red, not pale pink), brought into an atlas's band: lightness 0.55–0.78,
// chroma at most 0.13. The major countries wear the colour people know them by instead (ICONIC_COLORS in
// engine/colors.ts), fixed, and some others a colour chosen for them (MAP_COLORS), which moves like a flag's. Neighbours on a date whose colours come out nearly the same are told apart, their hue kept: the
// smaller of two flag colours closer than 0.05 in OKLab moves its lightness by 0.06; a country closer than 0.08 to a
// fixed neighbour moves its lightness to 0.09 from that colour's, so the border reads. Two fixed colours that touch must
// read apart by themselves: the run fails otherwise.
import { writeFileSync, readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { it } from "vitest";
import Flag from "@/components/Flag";
import { MAP_COLORS, iconicColour } from "@/engine/colors";
import { flagOf, type FlagRef } from "@/engine/flags";
import { getScenario } from "@/engine/scenarios";
import type { ScenarioId } from "@/engine/types";
import { startingWorld } from "@/engine/world";
import { mapIndex, mapRegions } from "../../tests/support/world";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const OUT = path.join(ROOT, "src", "engine", "flagColors.ts");
const DATES: ScenarioId[] = ["1914", "1933", "1939", "1950", "1957", "1964", "1973", "1979", "1991", "1999", "2014", "2022"];
const W = 120;
const H = 90;

type Lab = [number, number, number];

const toLinear = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function oklab(r: number, g: number, b: number): Lab {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)];
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

/** Linear sRGB of an OKLab colour, unclamped: a channel outside 0–1 is out of gamut. */
function linearOf([L, a, b]: Lab): [number, number, number] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}

/** The hex of an OKLab colour, its chroma lowered until it fits sRGB: the hue and the lightness kept. */
function hexOf([L, a, b]: Lab): string {
  let k = 1;
  for (let i = 0; i < 30 && linearOf([L, a * k, b * k]).some((c) => c < -1e-4 || c > 1 + 1e-4); i++) k *= 0.95;
  return `#${linearOf([L, a * k, b * k])
    .map((c) => Math.round(Math.max(0, Math.min(1, fromLinear(Math.max(0, c)))) * 255).toString(16).padStart(2, "0"))
    .join("")}`;
}

/** A flag drawn at W×H: its pixels as OKLab. */
async function pixelsOf(flag: FlagRef, tag: string, date: ScenarioId): Promise<Lab[]> {
  let svg: string;
  if (flag.kind === "iso") svg = readFileSync(path.join(ROOT, "public", "flags", `${flag.code}.svg`), "utf8");
  else {
    // The game's own drawing, as the Flag component renders it, given a size and the namespace an SVG file needs.
    svg = renderToStaticMarkup(createElement(Flag, { tag, scenario: date })).replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" `);
  }
  const { data } = await sharp(Buffer.from(svg), { density: 300 }).resize(W, H, { fit: "fill" }).flatten({ background: "#ffffff" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const out: Lab[] = [];
  for (let i = 0; i < data.length; i += 3) out.push(oklab(data[i], data[i + 1], data[i + 2]));
  return out;
}

const chroma = ([, a, b]: Lab) => Math.hypot(a, b);
const distance = (x: Lab, y: Lab) => Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);

function mean(pixels: Lab[], weight: (p: Lab) => number): Lab {
  const sum: Lab = [0, 0, 0];
  let total = 0;
  for (const p of pixels) {
    const w = weight(p);
    sum[0] += p[0] * w;
    sum[1] += p[1] * w;
    sum[2] += p[2] * w;
    total += w;
  }
  return [sum[0] / total, sum[1] / total, sum[2] / total];
}

/** White and near-black fields weigh less: a flag's colour is its colours, not its ground. */
const FIELD = 0.3;
const fieldWeight = (p: Lab) => ((p[0] > 0.9 && chroma(p) < 0.05) || p[0] < 0.25 ? FIELD : 1);

const BAND: [number, number] = [0.55, 0.78];
const MAX_CHROMA = 0.13;
function atlas([L, a, b]: Lab): Lab {
  const c = Math.hypot(a, b);
  const k = c > MAX_CHROMA ? MAX_CHROMA / c : 1;
  return [Math.max(BAND[0], Math.min(BAND[1], L)), a * k, b * k];
}

/** Neighbours this close in OKLab read as one country on the map. */
const SAME = 0.05;
const APART = 0.06;
/** Two of the fixed colours that touch, or a fixed colour and its neighbour, read apart at this distance or more. */
const ICONIC_APART = 0.08;

function labOfHex(hex: string): Lab {
  return oklab(parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16));
}

it("writes each flag's colour for the map", async () => {
  const atlasColour: Record<string, Lab> = {};
  const clashes: string[] = [];
  const apart: Partial<Record<ScenarioId, Record<string, string>>> = {};
  const keyOf = (f: FlagRef) => (f.kind === "iso" ? f.code : f.id);

  for (const date of DATES) {
    const scenario = getScenario(date);
    const regions = mapRegions(scenario.map);
    const { regions: start } = startingWorld(scenario, regions);
    const index = mapIndex(scenario.map);
    // Each country's land, and which countries touch.
    const area = new Map<string, number>();
    for (const r of regions) {
      const owner = start[r.id]?.owner;
      if (owner) area.set(owner, (area.get(owner) ?? 0) + (r.area ?? 0));
    }
    const touching = new Set<string>();
    for (const [id, near] of Object.entries(index.neighbors)) {
      const a = start[id]?.owner;
      for (const n of near) {
        const b = start[n]?.owner;
        if (a && b && a !== b) touching.add(a < b ? `${a}|${b}` : `${b}|${a}`);
      }
    }
    const colour = new Map<string, Lab>();
    const fixed = new Set<string>();
    for (const tag of area.keys()) {
      const known = iconicColour(tag, date);
      if (known) {
        colour.set(tag, labOfHex(known));
        fixed.add(tag);
      } else if (MAP_COLORS[tag]) colour.set(tag, labOfHex(MAP_COLORS[tag]));
      const flag = flagOf(tag, date);
      if (!flag) continue;
      const key = keyOf(flag);
      if (!(key in atlasColour)) atlasColour[key] = atlas(mean(await pixelsOf(flag, tag, date), fieldWeight));
      if (!colour.has(tag)) colour.set(tag, atlasColour[key]);
    }
    // A fixed colour stays, and so does the larger of two others; the other steps away in lightness, once.
    const moved = new Set<string>();
    const pairs = [...touching].map((p) => p.split("|") as [string, string]).filter(([a, b]) => colour.has(a) && colour.has(b));
    pairs.sort((x, y) => Math.max(area.get(y[0])!, area.get(y[1])!) - Math.max(area.get(x[0])!, area.get(x[1])!));
    for (const [a, b] of pairs) {
      if (fixed.has(a) && fixed.has(b)) {
        const d = distance(colour.get(a)!, colour.get(b)!);
        if (d < ICONIC_APART) clashes.push(`${date} ${a}/${b} ${d.toFixed(3)}`);
        continue;
      }
      const [big, small] = fixed.has(a) ? [a, b] : fixed.has(b) ? [b, a] : area.get(a)! >= area.get(b)! ? [a, b] : [b, a];
      const beside = fixed.has(big);
      if (moved.has(small) || distance(colour.get(big)!, colour.get(small)!) >= (beside ? ICONIC_APART : SAME)) continue;
      const [L, x, y] = colour.get(small)!;
      const Lb = colour.get(big)![0];
      const fit = (l: number) => Math.max(BAND[0] - 0.05, Math.min(BAND[1] + 0.05, l));
      let next: Lab;
      if (beside) {
        // To a lightness that reads apart from the fixed colour, on its own side of it where the band allows.
        const ways = [fit(Lb + ICONIC_APART + 0.01), fit(Lb - ICONIC_APART - 0.01)];
        if (L < Lb) ways.reverse();
        next = [ways.find((l) => distance([l, x, y], colour.get(big)!) >= ICONIC_APART) ?? ways[0], x, y];
      } else {
        const step = L > Lb || (L === Lb && L < (BAND[0] + BAND[1]) / 2) ? APART : -APART;
        next = [fit(L + step), x, y];
      }
      colour.set(small, next);
      moved.add(small);
      (apart[date] ??= {})[small] = hexOf(next);
    }
  }

  if (clashes.length) throw new Error(`fixed colours that touch and read as one: ${clashes.join(", ")}`);
  const atlasHex = Object.fromEntries(Object.entries(atlasColour).map(([k, lab]) => [k, hexOf(lab)]));
  const table = (o: Record<string, string>) => Object.keys(o).sort().map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(o[k])},`).join("\n");
  writeFileSync(
    OUT,
    [
      "// Generated by `npm run flags -- --colours` (scripts/flag-colours/make-colours.ts) from the flags – do not edit by hand.",
      'import type { ScenarioId } from "./types";',
      "",
      "/** Each flag's colour, by its file's code or the drawn flag's id (engine/flags.ts): its colours averaged by area in OKLab, the white and near-black fields weighing 0.3, in an atlas's band of lightness and chroma. */",
      `export const FLAG_ATLAS: Record<string, string> = {\n${table(atlasHex)}\n};`,
      "",
      "/** On a date: a country next to a major one's fixed colour (ICONIC_COLORS), or the smaller of two neighbours, of nearly one colour, a step lighter or darker. */",
      `export const FLAG_APART: Partial<Record<ScenarioId, Record<string, string>>> = {\n${DATES.filter((d) => apart[d])
        .map((d) => `  ${JSON.stringify(d)}: {\n${table(apart[d]!).replaceAll("\n  ", "\n    ").replace(/^ {2}/, "    ")}\n  },`)
        .join("\n")}\n};`,
      "",
    ].join("\n"),
  );
  console.log(`flags: ${Object.keys(atlasHex).length}; moved apart: ${DATES.map((d) => `${d} ${Object.keys(apart[d] ?? {}).length}`).join(", ")}`);
});
