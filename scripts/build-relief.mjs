// Builds the map's relief and sea in public/maps.
//
//   npm run relief
//
// Natural Earth (public domain), pinned like the maps (scripts/build-maps.mjs):
// - GRAY_50M_SR, the 1:50m shaded relief, becomes relief.webp (and a smaller
//   relief-phone.webp): reprojected to the map's Natural Earth projection, its
//   shadows dark and its lit slopes light over a transparent plain, with a
//   light terrain tint (mountains browner, deserts sandier), one picture the
//   map draws over the countries' colours so the land shows through.
// - The bathymetry deeper than 200, 2,000 and 4,000 metres and the marine
//   areas' names (in Russian, Ukrainian and English) become sea.json: the
//   depths as paths in the projection's own units, which the map scales and
//   moves to its drawing, and each name at a point inside its water.
//
// Only the five files below are downloaded, into scripts/.cache (not in git).

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { geoNaturalEarth1, geoNaturalEarth1Raw, geoPath } from "d3-geo";
import sharp from "sharp";
import { merge } from "topojson-client";
import { innerPoint } from "./split.mjs";
import { transliterate } from "./translit.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = path.join(ROOT, "scripts", ".cache");
const OUT = path.join(ROOT, "public", "maps");

const NE_REPO = "nvkelso/natural-earth-vector";
const NE_COMMIT = "ca96624a56bd078437bca8184e78163e5039ad19";
const neUrl = (name) => `https://raw.githubusercontent.com/${NE_REPO}/${NE_COMMIT}/geojson/${name}.geojson`;
const RELIEF_URL = "https://naciscdn.org/naturalearth/50m/raster/GRAY_50M_SR.zip";
/** The bathymetry's layers: each the sea deeper than its depth, in metres. */
const DEPTHS = [
  ["K_200", 200],
  ["I_2000", 2000],
  ["G_4000", 4000],
];

/** A downloaded file, kept in the cache. */
async function cachedBuffer(name, url) {
  const file = path.join(CACHE, name);
  if (existsSync(file)) return readFile(file);
  console.log(`downloading ${url}`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  await mkdir(CACHE, { recursive: true });
  await writeFile(file, buffer);
  return buffer;
}
const neFile = async (name) => JSON.parse((await cachedBuffer(`${name}.geojson`, neUrl(name))).toString("utf8"));

/** One file of a zip, as bytes. */
function unzipEntry(buffer, test) {
  const eocd = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) throw new Error("not a zip file");
  const count = buffer.readUInt16LE(eocd + 10);
  let at = buffer.readUInt32LE(eocd + 16);
  for (let i = 0; i < count; i += 1) {
    const method = buffer.readUInt16LE(at + 10);
    const size = buffer.readUInt32LE(at + 20);
    const nameLength = buffer.readUInt16LE(at + 28);
    const entry = buffer.subarray(at + 46, at + 46 + nameLength).toString("utf8");
    const local = buffer.readUInt32LE(at + 42);
    if (test(entry)) {
      const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
      const data = buffer.subarray(start, start + size);
      return { entry, data: method === 8 ? inflateRawSync(data) : data };
    }
    at += 46 + nameLength + buffer.readUInt16LE(at + 30) + buffer.readUInt16LE(at + 32);
  }
  throw new Error("no such file in the zip");
}

const started = Date.now();
const log = (message) => console.log(`[${((Date.now() - started) / 1000).toFixed(0)}s] ${message}`);

const reliefZip = await cachedBuffer("GRAY_50M_SR.zip", RELIEF_URL);
const marine = await neFile("ne_10m_geography_marine_polys");
const depths = [];
for (const [name] of DEPTHS) depths.push(await neFile(`ne_10m_bathymetry_${name}`));
log("sources ready");

// ---- the projection's own units -------------------------------------------------
// The map fits Natural Earth 1 to its drawing (components/map/geometry.ts) by a scale and a translation; at scale 1 and
// no translation a point is the raw projection's [x, -y]. So the relief and the depths are made in these units once,
// and the map places them with its projection's scale and translation.
const raw = geoNaturalEarth1Raw;
const X_MAX = raw(Math.PI, 0)[0];
const Y_MAX = raw(0, Math.PI / 2)[1];
const unit = geoNaturalEarth1().scale(1).translate([0, 0]);

// ---- relief ----------------------------------------------------------------------
/**
 * The source (10,800 pixels round the world) is resampled to this width first: a little more than the computer's
 * picture needs, so its ridges stay crisp (owner via the PM, 29 Nov: rugged, not a smooth graph).
 */
const WORK_WIDTH = 7200;
/** The plain the relief's shading is measured against: its land averaged over this radius, in source pixels. */
const BASE_RADIUS = 12;
/**
 * The webps' widths: the computer's and the phone's. Twice the first relief's (3,000 and 1,500): at a country's zoom
 * the old picture was stretched four screen pixels to one of its own and read as a smooth surface.
 */
const RELIEF_WIDTHS = [
  ["relief", 6000],
  ["relief-phone", 3000],
];
/** How much each pixel's step from its neighbours' mean is added again: ridges and valleys sharper, never blurred. */
const CRISP = 0.6;
/**
 * Lands whose relief shows weaker, by Natural Earth country code: Greenland's ice sheet ends in steep edges the shading
 * draws as heavy dark bands, much stronger than any other land at the same zoom.
 */
const SOFTER = { GRL: 0.45 };
/** How strongly a step of grey below or above the plain shows as shadow or light (alpha out of 255). */
const SHADOW_GAIN = 4.2;
const LIGHT_GAIN = 2.6;
/** The shadows' and the lit slopes' colours: a warm dark and a warm white, so the shading reads as relief, not dirt. */
const SHADOW = [52, 44, 36];
const LIGHT = [255, 251, 242];
/**
 * The terrain tint under the shading: mountains (where the relief is rough) a little browner, deserts (the provinces the
 * maps call desert) sandier; at most this alpha, so the country's colour leads.
 */
const MOUNTAIN = { color: [140, 108, 76], alpha: 0.16 };
const DESERT = { color: [226, 198, 140], alpha: 0.16 };
/** How rough the relief must be (its shading's mean size around a pixel) to begin and to be fully mountains. */
const ROUGH = [4.5, 9];

/** A separable box blur of a float image, `passes` times (three come close to a Gaussian). */
function boxBlur(values, width, height, radius, passes = 3) {
  let a = Float32Array.from(values);
  let b = new Float32Array(a.length);
  const size = 2 * radius + 1;
  for (let pass = 0; pass < passes; pass += 1) {
    // Rows: the world wraps east to west.
    for (let y = 0; y < height; y += 1) {
      const row = y * width;
      let sum = 0;
      for (let i = -radius; i <= radius; i += 1) sum += a[row + ((i + width) % width)];
      for (let x = 0; x < width; x += 1) {
        b[row + x] = sum / size;
        sum += a[row + ((x + radius + 1) % width)] - a[row + ((x - radius + width) % width)];
      }
    }
    // Columns: the poles hold their edge value.
    for (let x = 0; x < width; x += 1) {
      const at = (y) => b[Math.min(height - 1, Math.max(0, y)) * width + x];
      let sum = 0;
      for (let i = -radius; i <= radius; i += 1) sum += at(i);
      for (let y = 0; y < height; y += 1) {
        a[y * width + x] = sum / size;
        sum += at(y + radius + 1) - at(y - radius);
      }
    }
  }
  return a;
}

/**
 * The game's land as a mask the size of a relief picture (one byte a pixel), so the relief shows on no land the map does
 * not draw (Antarctica) and stops at the map's own coasts. Every era has the same coasts.
 */
async function landMask(topology, w, h) {
  const all = topology.objects.regions.geometries;
  return drawMask(
    topology,
    w,
    h,
    [["", 1], ...Object.entries(SOFTER)].map(([code, strength]) => [all.filter((g) => (code ? g.properties.adm0 === code : !(g.properties.adm0 in SOFTER))), strength]),
  );
}

/** Groups of provinces drawn white at their strengths on a picture of w×h, as one byte a pixel. */
async function drawMask(topology, w, h, groups) {
  const draw = geoPath(
    geoNaturalEarth1()
      .scale(w / (2 * X_MAX))
      .translate([w / 2, h / 2])
      .precision(0.1),
  );
  const paths = groups.filter(([part]) => part.length).map(([part, strength]) => `<path fill="#fff" fill-opacity="${strength}" d="${draw(merge(topology, part))}"/>`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${paths.join("")}</svg>`;
  return sharp(Buffer.from(svg), { limitInputPixels: false }).ensureAlpha().extractChannel(3).raw().toBuffer();
}

/** smoothstep: 0 below a, 1 above b, a smooth S between. */
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

async function buildRelief() {
  const topology = JSON.parse(await readFile(path.join(OUT, "world_2010.json"), "utf8"));
  const tif = unzipEntry(reliefZip, (e) => /\.tif$/i.test(e)).data;
  const width = WORK_WIDTH;
  const height = WORK_WIDTH / 2;
  const grey = await sharp(tif, { limitInputPixels: false }).extractChannel(0).resize(width, height, { kernel: "lanczos3" }).raw().toBuffer();
  log("relief read");
  // The sea is the flat grey of the raster's water: a pixel is sea when it and its neighbours all lie in that band.
  const flat = new Uint8Array(width * height);
  for (let i = 0; i < flat.length; i += 1) flat[i] = grey[i] >= 143 && grey[i] <= 148 ? 1 : 0;
  const near = boxBlur(flat, width, height, 2, 1);
  const land = new Float32Array(width * height);
  for (let i = 0; i < land.length; i += 1) land[i] = near[i] > 0.999 ? 0 : 1;
  // The plain under each land pixel: the land's grey around it, the sea left out (no halo along the coasts).
  const weighted = new Float32Array(width * height);
  for (let i = 0; i < weighted.length; i += 1) weighted[i] = grey[i] * land[i];
  const sum = boxBlur(weighted, width, height, BASE_RADIUS);
  const weight = boxBlur(land, width, height, BASE_RADIUS);
  const detail = new Float32Array(width * height);
  for (let i = 0; i < detail.length; i += 1) detail[i] = land[i] && weight[i] > 0.01 ? grey[i] - sum[i] / weight[i] : 0;
  log("relief shading measured");

  const sample = (lon, lat) => {
    const fx = ((lon + 180) / 360) * width - 0.5;
    const fy = ((90 - lat) / 180) * height - 0.5;
    const x0 = Math.floor(fx);
    const y0 = Math.max(0, Math.min(height - 2, Math.floor(fy)));
    const tx = fx - x0;
    const ty = Math.max(0, Math.min(1, fy - y0));
    const x1 = (x0 + 1 + width) % width;
    const xa = (x0 + width) % width;
    const top = detail[y0 * width + xa] * (1 - tx) + detail[y0 * width + x1] * tx;
    const bottom = detail[(y0 + 1) * width + xa] * (1 - tx) + detail[(y0 + 1) * width + x1] * tx;
    return top * (1 - ty) + bottom * ty;
  };
  const files = [];
  for (const [name, w] of RELIEF_WIDTHS) {
    const h = Math.round((w * Y_MAX) / X_MAX);
    const shade = new Float32Array(w * h);
    for (let j = 0; j < h; j += 1) {
      const y = Y_MAX - ((j + 0.5) / h) * 2 * Y_MAX;
      for (let i = 0; i < w; i += 1) {
        const x = ((i + 0.5) / w) * 2 * X_MAX - X_MAX;
        const at = raw.invert(x, y);
        if (!at || Math.abs(at[0]) > Math.PI || Math.abs(at[1]) > Math.PI / 2) continue;
        shade[j * w + i] = sample((at[0] * 180) / Math.PI, (at[1] * 180) / Math.PI);
      }
    }
    // Sharpened, not softened: each pixel's step from its neighbours' mean added again (an unsharp mask), so ridges and
    // valleys stay crisp where the picture is stretched close in.
    const scale = w / 3000;
    const mean = boxBlur(shade, w, h, 1, 1);
    const soft = Float32Array.from(shade, (v, p) => v + CRISP * (v - mean[p]));
    const mask = await landMask(topology, w, h);
    // The terrain tint, smooth at a much wider radius than the shading: no province's edge or single ridge shows in it.
    // It is measured on the unsharpened shading, so the sharpening adds no tint.
    const wide = Math.max(2, Math.round(5 * scale));
    const rough = boxBlur(Float32Array.from(shade, Math.abs), w, h, wide);
    {
      const onLand = [];
      for (let p = 0; p < mask.length; p += 97) if (mask[p] > 128) onLand.push(rough[p]);
      onLand.sort((a, b) => a - b);
      const q = (f) => onLand[Math.floor(f * (onLand.length - 1))].toFixed(1);
      log(`${name}: roughness on land p50 ${q(0.5)}, p75 ${q(0.75)}, p90 ${q(0.9)}, p97 ${q(0.97)}`);
    }
    const deserts = topology.objects.regions.geometries.filter((g) => g.properties.terrain === "desert");
    const desert = boxBlur(Float32Array.from(await drawMask(topology, w, h, [[deserts, 1]])), w, h, wide);
    // One picture: the tint under the shading, composed "over" (premultiplied) and stored straight. Lossy webp keeps the
    // brightness sharp and the colour at half size, which the tint, smooth as it is, does not miss.
    const rgba = Buffer.alloc(w * h * 4);
    for (let p = 0; p < mask.length; p += 1) {
      const land = mask[p] / 255;
      if (!land) continue;
      const d = soft[p] * land;
      const [sc, sa] = d < 0 ? [SHADOW, Math.min(1, (-d * SHADOW_GAIN) / 255)] : [LIGHT, Math.min(1, (d * LIGHT_GAIN) / 255)];
      const m = MOUNTAIN.alpha * smooth(ROUGH[0], ROUGH[1], rough[p]) * land;
      const s = DESERT.alpha * (desert[p] / 255) * (1 - m / MOUNTAIN.alpha) * land;
      // The two tints over each other, then the shading over both.
      const ta = m + s * (1 - m);
      const alpha = sa + ta * (1 - sa);
      if (alpha <= 0) continue;
      for (let c = 0; c < 3; c += 1) {
        const tint = MOUNTAIN.color[c] * m * (1 - s) + DESERT.color[c] * s;
        rgba[p * 4 + c] = Math.round((sc[c] * sa + tint * (1 - sa)) / alpha);
      }
      rgba[p * 4 + 3] = Math.round(alpha * 255);
    }
    const webp = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
      .webp({ quality: 70, alphaQuality: 90, smartSubsample: true, effort: 6 })
      .toBuffer();
    await writeFile(path.join(OUT, `${name}.webp`), webp);
    files.push(`${name}.webp ${w}×${h} ${(webp.length / 1024).toFixed(0)} KB`);
  }
  log(`relief: ${files.join(", ")}`);
}

// ---- depths ----------------------------------------------------------------------
/**
 * How far a depth line may move when simplified, and the smallest part kept, in the projection's units (the map's
 * drawing is about 180 of them to a unit: 0.004 is under a pixel of the whole world on a computer).
 */
const DEPTH_TOLERANCE = 0.004;
const DEPTH_MIN_AREA = 0.0002;

/** A polygon's rings wound the way d3 reads them: outer rings clockwise, holes counter-clockwise, on the plane of lon/lat. */
function windForD3(geometry) {
  const signed = (ring) => {
    let s = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) s += (ring[j][0] - ring[i][0]) * (ring[j][1] + ring[i][1]);
    return s;
  };
  // signed is twice the area, positive anticlockwise: d3 wants outer rings clockwise (negative).
  const fix = (polygon) => polygon.map((ring, k) => ((signed(ring) < 0) === (k === 0) ? ring : [...ring].reverse()));
  if (geometry.type === "Polygon") return { type: "Polygon", coordinates: fix(geometry.coordinates) };
  return { type: "MultiPolygon", coordinates: geometry.coordinates.map(fix) };
}

/** A ring's points kept by Douglas–Peucker within `tolerance` (the first and the farthest from it always). */
function simplifyRing(points, tolerance) {
  const n = points.length;
  if (n < 4) return points;
  const keep = new Uint8Array(n);
  let far = 0;
  let farD = -1;
  for (let i = 1; i < n; i += 1) {
    const d = (points[i][0] - points[0][0]) ** 2 + (points[i][1] - points[0][1]) ** 2;
    if (d > farD) [far, farD] = [i, d];
  }
  keep[0] = keep[far] = keep[n - 1] = 1;
  const stack = [
    [0, far],
    [far, n - 1],
  ];
  const t2 = tolerance * tolerance;
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a];
    const dx = points[b][0] - ax;
    const dy = points[b][1] - ay;
    const length2 = dx * dx + dy * dy;
    let best = -1;
    let bestD = t2;
    for (let i = a + 1; i < b; i += 1) {
      const px = points[i][0] - ax;
      const py = points[i][1] - ay;
      const d = length2 ? (px * dy - py * dx) ** 2 / length2 : px * px + py * py;
      if (d > bestD) [best, bestD] = [i, d];
    }
    if (best < 0) continue;
    keep[best] = 1;
    stack.push([a, best], [best, b]);
  }
  return points.filter((_, i) => keep[i]);
}

/**
 * A depth layer as one path in the projection's units: projected and cut at the date line by d3 first, then simplified
 * on the plane (simplifying on the globe moved the cut, leaving wedges of shallow sea at the map's edges).
 */
function depthPath(collection) {
  const rings = [];
  let ring = null;
  const draw = geoPath(unit, {
    moveTo: (x, y) => rings.push((ring = [[x, y]])),
    lineTo: (x, y) => ring.push([x, y]),
    closePath: () => undefined,
    arc: () => undefined,
  });
  for (const f of collection.features) if (f.geometry) draw(windForD3(f.geometry));
  // d3 joins two points of its cut along the world's edge by a straight line (in these units its bending of lines is
  // far too coarse, and finer bending adds points everywhere): such chords cut the corners by the poles, leaving wedges
  // of shallow sea. They are bent along the edge here.
  const edgeX = (y) => raw(Math.PI, raw.invert(0, -y)[1])[0];
  const onEdge = ([x, y]) => Math.abs(Math.abs(x) - edgeX(y)) < 1e-6;
  for (let r = 0; r < rings.length; r += 1) {
    const out = [];
    const points = rings[r];
    for (let i = 0; i < points.length; i += 1) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      out.push(a);
      if (!onEdge(a) || !onEdge(b) || Math.sign(a[0]) !== Math.sign(b[0])) continue;
      // Halved until each piece lies within the simplification's tolerance of the edge.
      const bend = (p, q, depth) => {
        const y = (p[1] + q[1]) / 2;
        const m = [Math.sign(a[0]) * edgeX(y), y];
        const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const off = length ? Math.abs((m[0] - p[0]) * (q[1] - p[1]) - (m[1] - p[1]) * (q[0] - p[0])) / length : 0;
        if (off < DEPTH_TOLERANCE || depth > 12) return;
        bend(p, m, depth + 1);
        out.push(m);
        bend(m, q, depth + 1);
      };
      bend(a, b, 0);
    }
    rings[r] = out;
  }
  const area = (r) => {
    let s = 0;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1];
    return Math.abs(s / 2);
  };
  const round = (v) => +v.toFixed(3);
  return rings
    .filter((r) => area(r) >= DEPTH_MIN_AREA)
    .map((r) => simplifyRing(r, DEPTH_TOLERANCE))
    .filter((r) => r.length >= 3)
    .map((r) => `M${r.map(([x, y]) => `${round(x)},${round(y)}`).join(" ")}Z`)
    .join("");
}

// ---- sea names ---------------------------------------------------------------------
/** The marine areas that are named on the map; reefs, rivers and the rest are not. */
const NAMED = new Set(["ocean", "sea", "bay", "gulf", "strait", "channel", "sound"]);
/** The zoom a name shows from: 0 far off (the oceans), 1 from the middle zoom, 2 close in (by Natural Earth's min_label). */
const levelOf = (p) => (p.featurecla === "ocean" ? 0 : p.min_label <= 3 ? 1 : 2);
const shortDashes = (s) => s.replace(/—/g, "–");
/**
 * A name in the language when Natural Earth has one in Cyrillic; where it has none or only a Latin one (Eclipse Sound, Canal
 * Perigoso), the English name spelled out by the language it is in: Portuguese for the canals of the Bijagós, English for the rest.
 */
const inCyrillic = (given, en, lang) => {
  if (given && /[Ѐ-ӿ]/.test(given) && !/[A-Za-z]/.test(given.replace(/\b[IVXLC]+\b/g, ""))) return given;
  return transliterate(en, /^Canal\b/.test(en) ? "BR" : "US")?.[lang] ?? en;
};

function seaNames() {
  const names = [];
  for (const f of marine.features) {
    const p = f.properties;
    if (!NAMED.has(p.featurecla) || !f.geometry) continue;
    const en = p.name_en ?? p.name;
    if (!en) continue;
    const at = unit(innerPoint(f.geometry));
    if (!at) continue;
    names.push([
      Math.round(at[0] * 1e4) / 1e4,
      Math.round(at[1] * 1e4) / 1e4,
      levelOf(p),
      shortDashes(inCyrillic(p.name_ru, en, "ru")),
      shortDashes(inCyrillic(p.name_uk ?? p.name_ru, en, "uk")),
      shortDashes(en),
    ]);
  }
  // Wider names first, so the map draws the oceans under nothing.
  return names.sort((a, b) => a[2] - b[2]);
}

// ---- out --------------------------------------------------------------------------
if (!process.argv.includes("--sea-only")) await buildRelief();
const layers = [];
for (const d of depths) layers.push(depthPath(d));
log(`depths: ${layers.map((d) => `${(d.length / 1024).toFixed(0)} KB`).join(", ")}`);
const names = seaNames();
const sea = {
  // Where the relief's picture lies, in the projection's units.
  relief: [-X_MAX, -Y_MAX, 2 * X_MAX, 2 * Y_MAX].map((v) => Math.round(v * 1e6) / 1e6),
  depths: DEPTHS.map(([, metres], i) => ({ metres, d: layers[i] })),
  names,
};
const text = JSON.stringify(sea);
await writeFile(path.join(OUT, "sea.json"), text);
log(`sea.json ${(text.length / 1024).toFixed(0)} KB, ${names.length} names (${[0, 1, 2].map((l) => names.filter((n) => n[2] === l).length).join("/")})`);
