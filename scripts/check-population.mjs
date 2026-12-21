// Checks the people on the maps against published totals, and finds the provinces whose people look misplaced.
// Reads public/maps/world_<year>.json and world_<year>_fine.json and writes nothing but its report: the findings
// are for fixing the sources the maps are built from (scripts/population.mjs, the town shares), never the maps.
//
//   node scripts/check-population.mjs                 report to docs/playtests/population-check.md
//   node scripts/check-population.mjs --json          the same findings as JSON on stdout, no file
//   node scripts/check-population.mjs --map 2010_fine --country AFG     one map, one country
//
// 1. Countries. The provinces of a modern country (adm0) are summed and compared with the published total for the
//    year the map's people are for (POPULATION_YEAR in scripts/population.mjs: the 1938 map holds 1939's people, the
//    1994 map 1991's, the 2010 map 2022's). A gap over 10% is reported. Where there are two sources (1914 and 1939), a
//    country is off only when both are more than 10% away on the same side; when only one is, the sources disagree
//    (Maddison gives Germany and India in the borders of the day, the maps today's) and the country is listed apart.
// 2. Provinces. Within a country, a province whose density is under half the country's median density, or over twice
//    it, weighed against its neighbours in the same country:
//    - dense: taken together with its neighbours, if the whole stays within twice the median it is a city amid
//      ordinary land ("city", counted, not listed, so that capitals do not fill the report), and so is one under a
//      quarter of the country's median province; if the whole is still too dense, the region round it holds too many
//      people ("dense");
//    - a province with no neighbour in its country (an island, Alaska) has nothing to weigh against ("alone");
//    - thin: if its neighbours together are thin as well, it lies in thin country ("thin-region"); deserts and tundra
//      are thin by right ("thin-terrain"); otherwise it is a hole among peopled land ("thin").
//    Each gets its people not in place: its people less its area at its neighbours' density. The report lists the 40
//    "dense" and "thin" provinces of each map with the most people not in place; --json gives every kind, all of them.

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { neighbors } from "topojson-client";
import { POPULATION, POPULATION_YEAR } from "./population.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const MAPS = [
  "1914",
  "1914_fine",
  "1938",
  "1938_fine",
  "1994",
  "1994_fine",
  "2010",
  "2010_fine",
];
const COUNTRY_GAP = 0.1;
const DENSITY_RATIO = 2;
/** Countries with fewer provinces have no median worth comparing with. */
const MIN_PROVINCES = 4;
/** A dense province smaller than the country's median province by this much is a city, whatever its neighbours. */
const CITY_AREA = 4;
/** Land thin by right, whatever its neighbours. */
const THIN_BY_RIGHT = new Set(["desert", "tundra"]);

/** Where each column of TOTALS comes from. */
const SOURCES = [
  {
    year: 1913,
    name: "Maddison Project Database 2023 (Bolt and van Zanden), 1913",
    url: "https://www.rug.nl/ggdc/historicaldevelopment/maddison/releases/maddison-project-database-2023",
  },
  {
    year: 1938,
    name: "Maddison Project Database 2023, 1938",
    url: "https://www.rug.nl/ggdc/historicaldevelopment/maddison/releases/maddison-project-database-2023",
  },
  {
    year: 1914,
    name: "Gapminder Population v7, historic estimates, 1914",
    url: "https://www.gapminder.org/data/documentation/gd003/",
  },
  {
    year: 1939,
    name: "Gapminder Population v7, historic estimates, 1939",
    url: "https://www.gapminder.org/data/documentation/gd003/",
  },
  {
    year: 1991,
    name: "Gapminder Population v7 (UN World Population Prospects 2022 from 1950), 1991",
    url: "https://www.gapminder.org/data/documentation/gd003/",
  },
  {
    year: 2022,
    name: "UN World Population Prospects 2024, 1 July 2022, as Wikipedia's list of countries by population (UN) gives it",
    url: "https://en.wikipedia.org/wiki/List_of_countries_and_dependencies_by_population_(United_Nations)",
  },
];

/** For each map: the TOTALS columns to compare with, the first the main source, the second a second opinion. */
const COLUMNS = { 1914: [0, 2], 1938: [1, 3], 1994: [4], 2010: [5] };

/**
 * Published totals by Natural Earth adm0 code, thousands: [Maddison 1913, Maddison 1938, Gapminder 1914, Gapminder
 * 1939, Gapminder 1991, UN 2022] (SOURCES). Read from the Maddison 2023 workbook and Gapminder's table already in
 * scripts/.cache/years/ (fetched for the any-year work) and from the Wikipedia page above (its rows carry the ISO
 * code). Null where a source has no figure.
 */
const TOTALS = {
  ABW: [null, null, null, null, null, 108],
  AFG: [5730, null, 7365, 6662, 13299, 40579],
  AGO: [null, null, 2908, 3752, 12249, 35635],
  AIA: [null, null, null, null, null, 14],
  ALB: [898, 1040, 913, 1098, 3280, 2828],
  AND: [null, null, 5, 5, 57, 80],
  ARE: [null, null, 51, 62, 1937, 10242],
  ARG: [7653, 13724, 7542, 13842, 33079, 45408],
  ARM: [null, null, 961, 1207, 3505, 2881],
  ASM: [null, null, null, null, null, 48],
  ATG: [null, null, 31, 40, 63, 93],
  AUS: [4821, 6904, 4678, 6888, 17189, 26201],
  AUT: [6767, 6753, 6558, 6715, 7773, 9065],
  AZE: [null, null, 2081, 2615, 7358, 10295],
  BDI: [null, null, 1487, 1906, 5565, 13321],
  BEL: [7666, 8374, 7510, 8307, 10039, 11642],
  BEN: [null, null, 1350, 1866, 5149, 13760],
  BFA: [null, null, 2713, 3620, 9050, 22509],
  BGD: [null, null, 26909, 33890, 105599, 169385],
  BGR: [4720, 6564, 4734, 6599, 8767, 6826],
  BHR: [null, null, 94, 118, 510, 1533],
  BHS: [null, null, 60, 74, 261, 398],
  BIH: [null, null, 2017, 2432, 4369, 3205],
  BLM: [null, null, null, null, null, 11],
  BLR: [null, null, 5585, 7020, 10161, 9173],
  BLZ: [null, null, 43, 60, 191, 403],
  BMU: [null, null, null, null, null, 65],
  BOL: [1881, 2629, 2141, 2924, 7011, 12077],
  BRA: [23660, 39480, 24340, 40648, 151648, 210306],
  BRB: [null, null, 166, 192, 262, 288],
  BRN: [null, null, 24, 41, 266, 455],
  BTN: [null, null, 258, 257, 535, 781],
  BWA: [null, null, 206, 333, 1326, 2440],
  CAF: [null, null, 910, 1120, 2879, 5098],
  CAN: [7852, 11452, 7608, 11288, 27889, 38821],
  CHE: [3864, 4192, 3765, 4183, 6719, 8792],
  CHL: [3431, 4875, 3742, 5376, 13495, 19553],
  CHN: [437140, 513336, 444072, 518181, 1192897, 1425180],
  CIV: [null, null, 1572, 2148, 12362, 30395],
  CMR: [null, null, 2882, 3594, 12138, 27633],
  COD: [null, null, 8307, 10206, 35908, 102397],
  COG: [null, null, 536, 681, 2422, 6035],
  COK: [null, null, null, null, null, 15],
  COL: [5195, 8702, 5526, 9307, 33758, 51738],
  COM: [null, null, 113, 146, 424, 834],
  CPV: [null, null, 160, 208, 346, 520],
  CRI: [372, 590, 417, 662, 3202, 5082],
  CUB: [2431, 4428, 2566, 4609, 10674, 11060],
  CUW: [null, null, null, null, null, 185],
  CYM: [null, null, null, null, null, 72],
  CYP: [null, null, 287, 436, 783, 1331],
  CZE: [null, null, 10283, 11106, 10346, 10673],
  DEU: [65058, 68558, 63172, 70494, 79491, 84086],
  DJI: [null, null, 44, 53, 607, 1137],
  DMA: [16, 35, 35, 47, 70, 67],
  DNK: [2983, 3777, 3026, 3811, 5155, 5903],
  DOM: [null, null, 763, 1638, 7270, 11231],
  DZA: [5497, null, 5561, 7488, 26400, 45477],
  ECU: [1689, 2355, 1735, 2489, 10472, 17824],
  EGY: [12144, null, 11521, 15586, 57425, 112618],
  ERI: [null, null, 579, 701, 2266, 3409],
  ESP: [20263, 25279, 20398, 25515, 39299, 47828],
  EST: [null, null, 1033, 1119, 1548, 1350],
  ETH: [null, null, 17913, 17889, 49610, 125384],
  FIN: [3027, 3656, 3005, 3668, 5019, 5569],
  FJI: [null, null, 146, 250, 735, 919],
  FLK: [null, null, null, null, null, 3],
  FRA: [41463, 41960, 39575, 40306, 56914, 66277],
  FRO: [null, null, null, null, null, 54],
  FSM: [null, null, 26, 30, 99, 112],
  GAB: [null, null, 329, 402, 976, 2431],
  GBR: [45649, 47494, 46081, 48427, 57291, 68179],
  GEO: [null, null, 2527, 3175, 5373, 3795],
  GGY: [null, null, null, null, null, 64],
  GHA: [2043, null, 3005, 4125, 15207, 33149],
  GIB: [null, null, null, null, null, 38],
  GIN: [null, null, 1756, 2488, 6535, 14055],
  GMB: [null, null, 184, 251, 993, 2636],
  GNB: [null, null, 325, 444, 998, 2106],
  GNQ: [null, null, 120, 147, 433, 1804],
  GRC: [5425, 7061, 5522, 7240, 10315, 10412],
  GRD: [null, null, 66, 87, 96, 117],
  GRL: [null, null, null, null, null, 55],
  GTM: [1486, 2110, 1569, 2258, 9483, 17848],
  GUM: [null, null, null, null, null, 165],
  GUY: [null, null, 288, 325, 744, 822],
  HKG: [422, 1281, 512, 1687, 5800, 7466],
  HND: [660, 1100, 704, 1213, 5099, 10464],
  HRV: [null, null, 2814, 3504, 4760, 3907],
  HTI: [1891, 2682, 1997, 2815, 7179, 11504],
  HUN: [7840, 9167, 7737, 9175, 10363, 9964],
  IDN: [51637, 71484, 44632, 60887, 184592, 278831],
  IMN: [null, null, null, null, null, 84],
  IND: [303700, 376100, 312680, 391884, 891273, 1425423],
  IRL: [4346, 2937, 4316, 2912, 3518, 5110],
  IRN: [10994, null, 10486, 15224, 57679, 89524],
  IRQ: [2613, null, 3118, 4123, 17889, 44071],
  ISL: [null, null, 91, 119, 258, 380],
  ISR: [null, null, 418, 827, 4589, 9103],
  ITA: [37248, 43419, 36514, 43473, 57088, 59619],
  JAM: [837, 1163, 835, 1202, 2439, 2839],
  JEY: [null, null, null, null, null, 103],
  JOR: [348, null, 262, 263, 3760, 11256],
  JPN: [51672, 71879, 51420, 71290, 124930, 124998],
  KAZ: [null, null, 4737, 5948, 16373, 20035],
  KEN: [null, null, 3757, 4983, 24522, 54252],
  KGZ: [null, null, 1243, 1561, 4420, 6956],
  KHM: [3070, null, 3010, 3035, 9289, 17202],
  KIR: [null, null, 28, 31, 74, 130],
  KNA: [null, null, 42, 39, 40, 47],
  KOR: [10589, 15381, 10005, 14378, 43373, 51783],
  KOS: [null, null, null, null, null, 1718],
  KWT: [null, null, 109, 134, 2031, 4590],
  LAO: [1387, null, 1179, 929, 4379, 7559],
  LBN: [649, null, 681, 1082, 2922, 5744],
  LBR: [null, null, 558, 765, 2040, 5373],
  LBY: [null, null, 628, 856, 4544, 7224],
  LCA: [null, null, 52, 72, 140, 179],
  LIE: [null, null, 12, 13, 29, 39],
  LKA: [4811, 6045, 5142, 6431, 17536, 22835],
  LSO: [null, null, 355, 573, 1743, 2286],
  LTU: [null, null, 2630, 2450, 3697, 2817],
  LUX: [null, null, 263, 300, 386, 653],
  LVA: [null, null, 2221, 1923, 2649, 1881],
  MAC: [null, null, null, null, null, 704],
  MAF: [null, null, null, null, null, 29],
  MAR: [5111, null, 5606, 7551, 25260, 37329],
  MCO: [null, null, 24, 26, 30, 39],
  MDA: [null, null, 1669, 2097, 4375, 3040],
  MDG: [null, null, 2587, 3359, 11943, 30437],
  MDV: [null, null, 66, 78, 230, 524],
  MEX: [14970, 19705, 14701, 19754, 85513, 128613],
  MHL: [null, null, 56, 35, 48, 40],
  MKD: [null, null, 913, 1138, 1993, 1840],
  MLI: [null, null, 2858, 3925, 8636, 23073],
  MLT: [null, null, 229, 269, 365, 528],
  MMR: [12326, 16145, 11353, 14947, 41890, 53757],
  MNE: [null, null, 495, 419, 616, 615],
  MNG: [725, null, 724, 756, 2218, 3386],
  MNP: [null, null, null, null, null, 46],
  MOZ: [null, null, 3839, 4921, 13328, 32656],
  MRT: [null, null, 393, 535, 2088, 4876],
  MSR: [null, null, null, null, null, 4],
  MUS: [null, null, 376, 422, 1068, 1276],
  MWI: [null, null, 1893, 2435, 9600, 20569],
  MYS: [3084, 5207, 2970, 5019, 18520, 34695],
  NAM: [null, null, 257, 416, 1476, 2890],
  NCL: [null, null, null, null, null, 287],
  NER: [null, null, 1552, 2116, 8289, 25312],
  NGA: [null, null, 21906, 31142, 97668, 223151],
  NIC: [578, 780, 685, 959, 4268, 6731],
  NIU: [null, null, null, null, null, 2],
  NLD: [6164, 8685, 6235, 8715, 15065, 17904],
  NOR: [2447, 2936, 2482, 2958, 4269, 5458],
  NPL: [5639, null, 5435, 5448, 19406, 29715],
  NRU: [null, null, 2, 3, 10, 12],
  NZL: [1122, 1604, 1115, 1616, 3446, 5132],
  OMN: [444, null, 416, 440, 1894, 4730],
  PAK: [null, null, 20036, 30594, 110779, 243701],
  PAN: [348, 640, 370, 651, 2523, 4401],
  PER: [4295, 6237, 4404, 6421, 22522, 33475],
  PHL: [9384, 15934, 8431, 14205, 63455, 113964],
  PLW: [null, null, 6, 7, 15, 18],
  PNG: [null, null, 918, 1177, 4726, 10203],
  POL: [26710, 31062, 25011, 29038, 38083, 38386],
  PRI: [1181, 1810, null, null, null, 3241],
  PRK: [4897, null, 5825, 8838, 20609, 26330],
  PRT: [5972, 7488, 5933, 7566, 9916, 10417],
  PRY: [594, 1061, 608, 1086, 4334, 6760],
  PSX: [null, null, null, null, null, 5305],
  PYF: [null, null, null, null, null, 280],
  QAT: [null, null, 18, 22, 487, 2892],
  ROU: [12527, 15601, 11935, 15531, 23457, 19167],
  RUS: [null, null, 73719, 92733, 147996, 145580],
  RWA: [null, null, 1394, 1793, 7084, 13651],
  SAH: [null, null, null, null, null, 569],
  SAU: [2676, null, 2254, 2803, 16773, 32175],
  SDN: [null, null, 4920, 5430, 20891, 49383],
  SDS: [null, null, null, null, null, 11021],
  SEN: [null, null, 1499, 2043, 7756, 17651],
  SGP: [323, 710, 345, 727, 3101, 5650],
  SHN: [null, null, null, null, null, 5],
  SLB: [null, null, 127, 80, 321, 781],
  SLE: [null, null, 1235, 1688, 4349, 8277],
  SLV: [1008, 1590, 1154, 1815, 5342, 6280],
  SMR: [null, null, 12, 14, 24, 34],
  SOM: [null, null, 1604, 1929, 7274, 17802],
  SPM: [null, null, null, null, null, 6],
  SRB: [null, null, 3195, 5385, 9603, 6791],
  STP: [null, null, 58, 61, 122, 226],
  SUR: [null, null, 112, 184, 413, 623],
  SVK: [null, null, 2991, 3278, 5309, 5473],
  SVN: [null, null, 1076, 1340, 2008, 2115],
  SWE: [5621, 6297, 5624, 6350, 8625, 10487],
  SWZ: [null, null, 136, 221, 845, 1219],
  SXM: [null, null, null, null, null, 42],
  SYC: [null, null, 26, 34, 71, 126],
  SYR: [1994, null, 2048, 2904, 12815, 22462],
  TCA: [null, null, null, null, null, 46],
  TCD: [null, null, 1699, 2106, 6157, 18455],
  TGO: [null, null, 833, 1153, 3863, 9090],
  THA: [8689, 14980, 9121, 15623, 57232, 71735],
  TJK: [null, null, 1088, 1367, 5401, 10182],
  TKM: [null, null, 862, 1083, 3789, 7230],
  TLS: [null, null, 358, 421, 760, 1369],
  TON: [null, null, 24, 35, 95, 105],
  TTO: [352, 458, 360, 479, 1229, 1496],
  TUN: [1870, null, 2256, 3043, 8428, 12119],
  TUR: [15000, 17016, 14621, 17612, 54841, 87058],
  TUV: [null, null, 4, 4, 9, 10],
  TWN: [3477, 5552, 3419, 5654, 20679, 23420],
  TZA: [null, null, 4770, 6278, 26057, 64712],
  UGA: [null, null, 3192, 4233, 17954, 47313],
  UKR: [null, null, 26740, 33615, 51461, 41049],
  URY: [1177, 1952, 1210, 1972, 3132, 3391],
  USA: [97606, 130476, 102001, 137255, 254539, 341534],
  UZB: [null, null, 4453, 5591, 20885, 34939],
  VCT: [null, null, 43, 60, 108, 102],
  VEN: [2874, 3623, 3111, 4061, 20096, 28213],
  VGB: [null, null, null, null, null, 38],
  VIR: [null, null, null, null, null, 87],
  VNM: [19339, null, 18675, 18588, 69437, 99681],
  VUT: [null, null, 58, 46, 151, 313],
  WLF: [null, null, null, null, null, 11],
  WSM: [null, null, 37, 66, 164, 215],
  YEM: [3284, null, 3309, 4176, 12302, 38223],
  ZAF: [6153, null, 6780, 11000, 37719, 62378],
  ZMB: [null, null, 1480, 1898, 8247, 20153],
  ZWE: [null, null, 1367, 2209, 10681, 16069],
};

/** Natural Earth units the sources count inside another country. */
const COUNTED_IN = {
  ALD: "FIN",
  CYN: "CYP",
  KAB: "KAZ",
  SOL: "SOM",
  KAS: "IND",
};
/** The same, for one map's source only: Gapminder's Serbia of 1991 holds Kosovo (the map's Serbia is the 1991 census without it). */
const COUNTED_IN_BY_MAP = { 1994: { KOS: "SRB" } };
/** Provinces the report lists for each map. */
const TOP = 40;

const argv = process.argv.slice(2);
const option = (name) =>
  argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined;
const asJson = argv.includes("--json");
const onlyMap = option("--map");
const onlyCountry = option("--country")?.toUpperCase();

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
const round = (value, digits = 0) =>
  Math.round(value * 10 ** digits) / 10 ** digits;

function checkMap(name) {
  const base = name.slice(0, 4);
  const topology = JSON.parse(
    readFileSync(
      path.join(ROOT, "public", "maps", `world_${name}.json`),
      "utf8",
    ),
  );
  const geometries = topology.objects.regions.geometries;
  const provinces = geometries.map((g) => g.properties);
  const adjacent = neighbors(geometries);

  // 1. Countries.
  const sums = {};
  for (const p of provinces) {
    const code =
      COUNTED_IN_BY_MAP[base]?.[p.adm0] ?? COUNTED_IN[p.adm0] ?? p.adm0;
    sums[code] = (sums[code] ?? 0) + p.pop;
  }
  const countries = [];
  const disagree = [];
  const unsourced = [];
  for (const [code, sum] of Object.entries(sums)) {
    if (onlyCountry && code !== onlyCountry) continue;
    const [main, second] = COLUMNS[base].map((column) => ({
      column,
      value: TOTALS[code]?.[column] ?? null,
    }));
    const source =
      main.value != null ? main : second?.value != null ? second : null;
    if (!source) {
      if (sum >= 100) unsourced.push({ code, map: sum });
      continue;
    }
    const gap = sum / source.value - 1;
    const other = source === main ? second : null;
    const otherGap = other?.value != null ? sum / other.value - 1 : null;
    const off = (g) => Math.abs(g) > COUNTRY_GAP;
    if (!off(gap) && !(otherGap != null && off(otherGap))) continue;
    const row = {
      code,
      map: sum,
      input:
        POPULATION[code]?.[Object.keys(POPULATION_YEAR).indexOf(base)] ?? null,
      total: round(source.value),
      year: SOURCES[source.column].year,
      source: SOURCES[source.column].url,
      gap: round(gap * 100),
      second:
        otherGap != null
          ? {
              total: round(other.value),
              year: SOURCES[other.column].year,
              gap: round(otherGap * 100),
            }
          : null,
    };
    if (
      otherGap == null ||
      (off(gap) && off(otherGap) && Math.sign(gap) === Math.sign(otherGap))
    )
      countries.push(row);
    else disagree.push(row);
  }
  disagree.sort((a, b) => a.code.localeCompare(b.code));
  countries.sort(
    (a, b) => Math.abs(b.map - b.total) - Math.abs(a.map - a.total),
  );

  // 2. Provinces.
  const density = provinces.map((p) =>
    p.area > 0 ? (p.pop * 1000) / p.area : 0,
  );
  const byCountry = new Map();
  provinces.forEach((p, i) =>
    byCountry.set(p.adm0, [...(byCountry.get(p.adm0) ?? []), i]),
  );
  const regions = [];
  const pooled = (ids) => {
    const area = ids.reduce((sum, j) => sum + provinces[j].area, 0);
    return area > 0
      ? (ids.reduce((sum, j) => sum + provinces[j].pop, 0) * 1000) / area
      : 0;
  };
  for (const [code, members] of byCountry) {
    if (members.length < MIN_PROVINCES || (onlyCountry && code !== onlyCountry))
      continue;
    const countryMedian = median(members.map((i) => density[i]));
    const medianArea = median(members.map((i) => provinces[i].area));
    if (countryMedian <= 0) continue;
    for (const i of members) {
      const dense = density[i] > countryMedian * DENSITY_RATIO;
      const thin = density[i] < countryMedian / DENSITY_RATIO;
      if (!dense && !thin) continue;
      const p = provinces[i];
      const near = adjacent[i].filter((j) => provinces[j].adm0 === code);
      const around = near.length ? pooled(near) : countryMedian;
      const withNeighbours = pooled([i, ...near]);
      const kind = !near.length
        ? "alone"
        : dense
          ? withNeighbours <= countryMedian * DENSITY_RATIO ||
            p.area < medianArea / CITY_AREA
            ? "city"
            : "dense"
          : THIN_BY_RIGHT.has(p.terrain)
            ? "thin-terrain"
            : around < countryMedian / DENSITY_RATIO
              ? "thin-region"
              : "thin";
      regions.push({
        kind,
        id: p.id,
        country: code,
        name: p.name,
        terrain: p.terrain,
        pop: p.pop,
        area: p.area,
        density: round(density[i], 1),
        countryMedian: round(countryMedian, 1),
        neighbours: round(around, 1),
        ratio: round(density[i] / countryMedian, 2),
        notInPlace: Math.round(p.pop - (p.area * around) / 1000),
      });
    }
  }
  regions.sort(
    (a, b) =>
      a.country.localeCompare(b.country) ||
      Math.abs(Math.log(b.ratio || 1e-3)) - Math.abs(Math.log(a.ratio || 1e-3)),
  );
  const kinds = {};
  for (const g of regions) kinds[g.kind] = (kinds[g.kind] ?? 0) + 1;
  return {
    map: name,
    peopleYear: POPULATION_YEAR[base],
    countries,
    disagree,
    unsourced,
    kinds,
    regions,
  };
}

const results = MAPS.filter((name) => !onlyMap || name === onlyMap).map(
  checkMap,
);
const LISTED = ["thin", "dense"];
const count = (r) =>
  LISTED.map((k) => `${r.kinds[k] ?? 0} ${k}`).join(", ") +
  ` (left out: ${
    Object.entries(r.kinds)
      .filter(([k]) => !LISTED.includes(k))
      .map(([k, n]) => `${n} ${k}`)
      .join(", ") || "none"
  })`;
const signed = (n) => `${n > 0 ? "+" : ""}${n}%`;

if (asJson) {
  process.stdout.write(JSON.stringify(results, null, 1) + "\n");
} else {
  const lines = [
    "# Population check",
    "",
    `Written by \`node scripts/check-population.mjs${argv.length ? " " + argv.join(" ") : ""}\` on ${new Date().toISOString().slice(0, 10)}. The maps are`,
    "not changed: each finding is for the sources the maps are built from. People in thousands, density per km².",
    "",
    "Totals:",
    "",
    ...SOURCES.map((s) => `- ${s.year}: [${s.name}](${s.url})`),
    "",
    `**Countries** are listed when their provinces add up to more than ${COUNTRY_GAP * 100}% off the total; on the old maps, off`,
    "both totals on the same side (off one only, they are listed as the sources disagreeing). Serbia of 1991 counts Kosovo",
    'in, as Gapminder does. "Input" is the',
    "hand-written total in scripts/population.mjs (blank: the country takes Natural Earth's 2019 estimate scaled by its",
    "region), so a map equal to its input points at that table, one unequal at the shares or a unit counted twice.",
    "",
    `**Provinces**: the ${TOP} of each map with the most people not in place – their people less their area at their`,
    `neighbours' density, in thousands – among the "thin" (under 1/${DENSITY_RATIO} of the country's median density, among peopled`,
    `neighbours) and the "dense" (over ${DENSITY_RATIO}× it even taken together with its neighbours). Cities, thin land among thin`,
    "land and deserts or tundra are only counted (the header of the script says how); `--json` lists every province.",
  ];
  for (const r of results) {
    lines.push("", `## world_${r.map}.json – people of ${r.peopleYear}`, "");
    lines.push(
      `${r.countries.length} countries off by more than ${COUNTRY_GAP * 100}%${r.disagree.length ? `, ${r.disagree.length} where the sources disagree` : ""}. Provinces: ${count(r)}.`,
    );
    // A finer map sums to its standard map's people: only the countries where it does not are repeated.
    const standard =
      r.map.includes("fine") && !onlyMap
        ? results.find((m) => m.map === r.map.slice(0, 4))
        : null;
    const countries = standard
      ? r.countries.filter((c) => {
          const same = standard.countries.find((d) => d.code === c.code);
          return !same || Math.abs(same.gap - c.gap) > 1;
        })
      : r.countries;
    if (standard)
      lines.push(
        "",
        `The countries as on world_${standard.map}.json${countries.length ? ", except:" : "."}`,
      );
    if (countries.length) {
      lines.push(
        "",
        "| Country | Map | Input | Total | Gap | Second source |",
        "| --- | ---: | ---: | ---: | ---: | --- |",
      );
      for (const c of countries) {
        const second = c.second
          ? `${c.second.total} (${c.second.year}): ${signed(c.second.gap)}`
          : "";
        lines.push(
          `| ${c.code} | ${c.map} | ${c.input ?? ""} | [${c.total}](${c.source}) (${c.year}) | ${signed(c.gap)} | ${second} |`,
        );
      }
    }
    const disagree = standard ? [] : r.disagree;
    if (disagree.length)
      lines.push(
        "",
        `The sources disagree (one more than ${COUNTRY_GAP * 100}% off, the other not, or the other way), map against main / second source: ${disagree.map((c) => `${c.code} ${signed(c.gap)} / ${signed(c.second.gap)}`).join(", ")}.`,
      );
    if (r.unsourced.length)
      lines.push(
        "",
        `No published total: ${r.unsourced.map((u) => `${u.code} ${u.map}`).join(", ")}.`,
      );
    const top = r.regions
      .filter((g) => LISTED.includes(g.kind))
      .sort((a, b) => Math.abs(b.notInPlace) - Math.abs(a.notInPlace))
      .slice(0, TOP);
    if (top.length) {
      lines.push(
        "",
        "| Province | Country | Kind | People | km² | Density | Neighbours | × median | Not in place |",
        "| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |",
      );
      for (const g of top)
        lines.push(
          `| \`${g.id}\` ${g.name} | ${g.country} | ${g.kind} | ${g.pop} | ${g.area} | ${g.density} | ${g.neighbours} | ${g.ratio} | ${g.notInPlace > 0 ? "+" : ""}${g.notInPlace} |`,
        );
    }
  }
  const out = path.join(
    ROOT,
    "docs",
    "playtests",
    onlyMap || onlyCountry
      ? `population-check-${[onlyMap, onlyCountry].filter(Boolean).join("-")}.md`
      : "population-check.md",
  );
  writeFileSync(out, lines.join("\n") + "\n");
  for (const r of results)
    console.log(
      `world_${r.map}: ${r.countries.length} countries > ${COUNTRY_GAP * 100}%, ${r.disagree.length} where sources disagree; provinces ${count(r)}`,
    );
  console.log(`Report: ${path.relative(ROOT, out)}`);
}
