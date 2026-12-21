// Population of every country on each start date, within today's borders, in
// thousands — the totals the map shares out between provinces. Written by hand
// from the usual historical estimates (Maddison, national censuses, UN World
// Population Prospects); round numbers, since the game needs the order of
// magnitude and the balance between neighbours, not the census.
//
// Countries not listed take Natural Earth's 2019 estimate scaled by their
// region's growth (REGION_GROWTH).

/** The year each map's population is for: the scenario that uses it. */
export const POPULATION_YEAR = { 1914: 1914, 1938: 1939, 1994: 1991, 2010: 2022 };

/**
 * Provinces whose people on a map's date were counted, in thousands, by map year: the count replaces the share the
 * towns and land would give, and the rest of the country keeps its total. Today's towns misplace them.
 * - The Free City of Danzig (a hand cut): 407,517 at its census of 1 November 1929
 *   (https://de.wikipedia.org/wiki/Freie_Stadt_Danzig); today's Gdańsk would give it a million.
 * - The US-held port of Veracruz (a hand cut): the city's 48,633 at the census of 1910
 *   (https://es.wikipedia.org/wiki/Veracruz, its table of censuses); today's city would give it 190 thousand.
 * - The Golan Heights (a de facto line, keyed by its name): about 50,000 today, half Israeli Jews, half Druze
 *   (https://www.timesofisrael.com/locals-have-conflicting-emotions-over-plan-to-double-golan-heights-population/);
 *   for 1991, for want of a count, the same at Israel's growth back (26); the towns and land gave 379 and 173.
 * - The Free Territory of Trieste (a hand cut on the map the date of 1950 plays). Zone A is today's province of
 *   Trieste: 261,825 at ISTAT's census of 20 October 1991
 *   (https://www.tuttitalia.it/friuli-venezia-giulia/provincia-di-trieste/statistiche/censimenti-popolazione/); the
 *   towns and land gave 595. Zone B's Koper district is the municipalities of Koper, Izola and Piran: 45,805, 13,770
 *   and 16,768 at Slovenia's census of 31 March 1991 (SiStat table 0556501S,
 *   https://pxweb.stat.si/SiStatData/pxweb/en/Data/Data/0556501S.px/), Koper's hinterland beyond the zone's line
 *   included; the towns and land gave 4. The rest of the Coastal–Karst region, the Karst, is Sežana, Divača,
 *   Hrpelje-Kozina and Komen: 11,864, 3,788, 4,163 and 3,696 (the same table); the towns and land gave 16. Zone B's
 *   Buje district is the towns of Umag, Buje and Novigrad and the municipalities of Brtonigla and Grožnjan: 12,348,
 *   5,421, 3,270, 1,398 and 854 at Croatia's census of 31 March 1991, in the borders of 2001 (DZS, Naselja i
 *   stanovništvo Republike Hrvatske 1857–2001, table 4.18, https://web.dzs.hr/PxWeb/pxweb/en/Naselja%20i%20stanovni%C5%A1tvo%20Republike%20Hrvatske/Naselja%20i%20stanovni%C5%A1tvo%20Republike%20Hrvatske__Stanovni%C5%A1tvo__Naselja/Tabela4_18.px;
 *   Novigrad by its five settlements); the towns and land gave 17.
 */
export const COUNTED_POPULATION = {
  1914: { "mx-veracruz-port": 48.6 },
  1938: { "pl-danzig": 407.5 },
  1994: { "Golan Heights": 26, "it-trieste-zone-a": 261.8, "si-trieste-zone-b": 76.3, "si-obalno-kraska": 23.5, "hr-trieste-zone-b": 23.3 },
  2010: { "Golan Heights": 50 },
};

/** Natural Earth adm0_a3 -> [1914, 1939, 1991, 2022], thousands, today's borders. */
export const POPULATION = {
  // Europe
  RUS: [89000, 108000, 148500, 144000],
  UKR: [35000, 41000, 51900, 43000],
  BLR: [6900, 9000, 10200, 9200],
  POL: [26000, 30000, 38200, 37600],
  DEU: [52000, 59700, 80000, 83800],
  FRA: [41500, 41900, 58500, 68000],
  GBR: [42600, 47800, 57400, 67000],
  IRL: [3100, 2950, 3530, 5100],
  ITA: [37000, 43800, 56800, 59000],
  ESP: [20500, 25800, 38900, 47600],
  PRT: [6000, 7600, 9960, 10400],
  NLD: [6200, 8800, 15000, 17600],
  BEL: [7600, 8400, 10000, 11600],
  LUX: [260, 295, 385, 650],
  CHE: [3880, 4200, 6800, 8800],
  AUT: [6770, 6700, 7800, 9000],
  CZE: [10000, 11000, 10300, 10500],
  SVK: [2900, 3400, 5300, 5430],
  HUN: [7800, 9200, 10350, 9700],
  ROU: [12500, 15900, 23100, 19000],
  BGR: [4600, 6300, 8900, 6800],
  SRB: [3600, 5200, 7800, 6700],
  KOS: [450, 650, 1950, 1760],
  HRV: [3400, 3800, 4780, 3850],
  BIH: [1900, 2300, 4380, 3230],
  SVN: [1300, 1450, 2000, 2110],
  MKD: [900, 1100, 2030, 1840],
  MNE: [300, 380, 615, 620],
  ALB: [900, 1060, 3270, 2800],
  GRC: [5500, 7200, 10250, 10400],
  TUR: [15000, 17500, 55000, 85000],
  // The island is shared out between the Republic and the north (CYN, a country of its own on the maps): the island's
  // totals (Gapminder for 1914–1991, UN for 2022: 287, 436, 783, 1,331) less the north's. The north: about a fifth of
  // the island's people before 1974, as the land and towns gave it; about 180 in 1991, five years before its census of
  // 1996 (200,587); 391 at its census of 2021, up 36.5% on 2011 (https://en.wikipedia.org/wiki/Demographics_of_Northern_Cyprus,
  // https://cyprus-mail.com/2022/10/10/permanent-residents-in-the-north-up-36-5-per-cent-since-2011/). The Republic
  // counted 923,381 in 2021.
  CYP: [222, 351, 603, 940],
  CYN: [65, 85, 180, 391],
  SWE: [5640, 6340, 8620, 10500],
  NOR: [2450, 2950, 4250, 5450],
  // Natural Earth's countries leave Gibraltar out. Its censuses: 25,367 with the garrison in 1911; 22,095 in 1921, and
  // little growth to 1931; 27,495 in 2001 (https://www.gibraltar.gov.gi/statistics/census/gibraltar-census-history);
  // 38 thousand in 2022 (UN, the list above).
  GIB: [25, 22, 28, 38],
  DNK: [2900, 3800, 5150, 5900],
  FIN: [3150, 3700, 5010, 5550],
  ISL: [89, 120, 255, 380],
  EST: [1000, 1130, 1570, 1330],
  LVA: [2500, 1900, 2660, 1880],
  LTU: [2800, 2900, 3700, 2800],
  MDA: [2000, 2500, 4360, 3000],
  GEO: [2500, 3540, 5450, 3700],
  ARM: [1000, 1280, 3570, 2780],
  AZE: [2300, 3200, 7270, 10140],
  KAZ: [5600, 6100, 16450, 19600],
  UZB: [4300, 6300, 20950, 35300],
  TKM: [1000, 1250, 3770, 6400],
  KGZ: [860, 1460, 4450, 6700],
  TJK: [1000, 1490, 5400, 9950],

  // The Americas
  USA: [99100, 131000, 252000, 333000],
  CAN: [7880, 11270, 28000, 38900],
  MEX: [15000, 19400, 85000, 127500],
  BRA: [24000, 40300, 151000, 215000],
  ARG: [7900, 13900, 32700, 46000],
  CHL: [3400, 4900, 13400, 19600],
  COL: [5400, 8700, 34000, 51900],
  PER: [4500, 6800, 22200, 34000],
  VEN: [2800, 3600, 19800, 28300],
  BOL: [2000, 2700, 6800, 12200],
  ECU: [1600, 2500, 10500, 18000],
  PRY: [650, 1100, 4300, 6800],
  URY: [1200, 2100, 3130, 3420],
  CUB: [2500, 4500, 10700, 11200],
  GTM: [1500, 2400, 9200, 17600],
  HND: [600, 1100, 5000, 10400],
  SLV: [1000, 1600, 5300, 6300],
  NIC: [600, 830, 4000, 6900],
  CRI: [400, 620, 3150, 5180],
  PAN: [380, 590, 2450, 4400],
  DOM: [750, 1650, 7300, 11200],
  HTI: [2000, 2800, 7100, 11600],
  JAM: [860, 1170, 2400, 2830],
  PRI: [1180, 1830, 3560, 3220],

  // Asia
  CHN: [430000, 510000, 1158000, 1412000],
  TWN: [3500, 5800, 20600, 23900],
  MNG: [650, 730, 2200, 3400],
  JPN: [51700, 71400, 123900, 125100],
  KOR: [10000, 15000, 43300, 51700],
  PRK: [5800, 8000, 20500, 26000],
  IND: [253000, 310000, 873000, 1417000],
  PAK: [21000, 28000, 115000, 236000],
  BGD: [31500, 41000, 110000, 171000],
  LKA: [4100, 5900, 17300, 22000],
  NPL: [5600, 6200, 19000, 30500],
  MMR: [12000, 16000, 41000, 54000],
  THA: [8700, 15000, 56000, 71700],
  VNM: [17000, 23000, 67200, 98200],
  LAO: [800, 1100, 4300, 7500],
  KHM: [2300, 3100, 9500, 16800],
  MYS: [3000, 4800, 18500, 33900],
  SGP: [320, 700, 3000, 5640],
  IDN: [49000, 68000, 184000, 275500],
  PHL: [9200, 16000, 63000, 115600],
  IRN: [10500, 13500, 56000, 88500],
  IRQ: [2600, 3600, 17500, 44500],
  // 2022: the census of 2022, 32,175,224 (UN, https://en.wikipedia.org/wiki/List_of_countries_and_dependencies_by_population_(United_Nations)).
  SAU: [2000, 2700, 16900, 32200],
  AFG: [5500, 7700, 12000, 41000],
  SYR: [1800, 2700, 12500, 22100],
  JOR: [300, 380, 3500, 11300],
  ISR: [250, 700, 4950, 9550],
  PSX: [400, 700, 2000, 5250],
  LBN: [500, 860, 2800, 5500],
  // 2022: UN World Population Prospects 2024, 38,223 (the list above).
  YEM: [2500, 3500, 12500, 38200],
  OMN: [400, 500, 1800, 4600],
  ARE: [80, 100, 1900, 9400],
  QAT: [30, 25, 470, 2700],
  KWT: [40, 60, 1600, 4300],
  BHR: [90, 100, 500, 1470],

  // Africa
  EGY: [12100, 16500, 57000, 111000],
  NGA: [16000, 21000, 96000, 218500],
  ETH: [9000, 12000, 50000, 123000],
  ZAF: [6000, 10200, 38000, 59900],
  COD: [10000, 12000, 37000, 99000],
  DZA: [5300, 7600, 26200, 44900],
  MAR: [4700, 7000, 25000, 37500],
  TUN: [1900, 2600, 8300, 12350],
  LBY: [600, 850, 4300, 6800],
  SDN: [4000, 5500, 22000, 47000],
  SDS: [1500, 2000, 5500, 11000],
  KEN: [3000, 4000, 24000, 54000],
  TZA: [5000, 6000, 26500, 65500],
  UGA: [3000, 3700, 17500, 47200],
  GHA: [2000, 3500, 15500, 33500],
  CIV: [1500, 2200, 12500, 28200],
  SEN: [1000, 1600, 7600, 17300],
  MLI: [3000, 3500, 8800, 22600],
  NER: [2000, 2700, 8200, 26200],
  BFA: [2000, 3000, 9200, 22700],
  GIN: [1500, 2000, 6200, 13900],
  CMR: [2000, 2700, 12000, 27900],
  AGO: [2500, 3400, 12000, 35600],
  MOZ: [3000, 4500, 13900, 33000],
  ZMB: [900, 1300, 8000, 20000],
  ZWE: [900, 1400, 10600, 16300],
  MDG: [3000, 3800, 12000, 29600],
  MWI: [1000, 1600, 9600, 20400],
  RWA: [1500, 1800, 7000, 13800],
  BDI: [1500, 2000, 5700, 12900],
  // Somalia's totals (Gapminder's 1,604 and 1,929 for 1914 and 1939, https://www.gapminder.org/data/documentation/gd003/;
  // about 7,000 and 17,600 after) shared with Somaliland (SOL, a country of its own on the maps) by Natural Earth's own
  // estimates, a third to Somaliland (5.10 million of 15.29); regional estimates for 2025 give it less, a fifth
  // (https://en.wikipedia.org/wiki/Regions_of_Somalia).
  SOM: [1070, 1290, 4670, 11730],
  SOL: [535, 640, 2330, 5870],
  TCD: [1500, 2000, 6000, 17700],
  CAF: [900, 1000, 3000, 5600],
  COG: [500, 600, 2400, 6000],
  GAB: [300, 400, 950, 2400],
  NAM: [250, 300, 1450, 2570],
  BWA: [140, 250, 1400, 2630],
  MRT: [250, 400, 2000, 4700],
  LBR: [750, 900, 2100, 5300],
  SLE: [1300, 1800, 4000, 8600],
  TGO: [800, 1000, 3800, 8800],
  BEN: [900, 1200, 5000, 13350],
  // 1991: 2,266 (Gapminder, from UN World Population Prospects 2022).
  ERI: [400, 600, 2300, 3700],
  SAH: [20, 30, 220, 580],

  // Oceania
  AUS: [4900, 6950, 17300, 26000],
  NZL: [1100, 1600, 3500, 5120],
  PNG: [900, 1200, 4200, 10100],
};

/** Population on each start date as a share of 2019, by UN region, for the countries above leave out. */
export const REGION_GROWTH = {
  Africa: [0.09, 0.12, 0.46, 1.06],
  Asia: [0.2, 0.26, 0.7, 1.03],
  Europe: [0.6, 0.72, 0.95, 1.0],
  Americas: [0.14, 0.22, 0.68, 1.03],
  Oceania: [0.2, 0.27, 0.65, 1.04],
};

/**
 * Where a few big countries' people live today, by province id, in millions
 * (censuses and estimates around 2020). Natural Earth's towns put too many in
 * Manchuria and Maharashtra and too few in Bihar; these shares replace the
 * town-based ones for every era. Provinces left out of a country here fall
 * back to the towns, scaled to the same units.
 */
export const PROVINCE_POPULATION = {
  // The Central Statistics Organization's estimates for 2015 (https://de.wikipedia.org/wiki/Liste_der_Provinzen_Afghanistans,
  // by citypopulation.de): Natural Earth has few towns in the east, so Khost had 20 thousand of them. On Natural Earth's
  // map af-parwan is Panjshir, af-parwan-2 Parwan and af-urozgan-2 Daykundi.
  AFG: {
    "af-kabul": 4.373, "af-herat": 1.89, "af-nangarhar": 1.517, "af-balkh": 1.326, "af-ghazni": 1.229, "af-kandahar": 1.227,
    "af-kunduz": 1.01, "af-faryab": 0.998, "af-takhar": 0.983, "af-badakhshan": 0.951, "af-helmand": 0.925,
    "af-baghlan": 0.911, "af-ghor": 0.69, "af-parwan-2": 0.665, "af-maidan-wardak": 0.596, "af-khost": 0.575,
    "af-sar-e-pol": 0.56, "af-paktia": 0.552, "af-jowzjan": 0.54, "af-farah": 0.507, "af-badghis": 0.496,
    "af-kunar": 0.451, "af-bamyan": 0.447, "af-laghman": 0.446, "af-kapisa": 0.441, "af-paktika": 0.435,
    "af-urozgan-2": 0.424, "af-logar": 0.392, "af-samangan": 0.388, "af-urozgan": 0.387, "af-zabul": 0.304,
    "af-nimruz": 0.165, "af-parwan": 0.154, "af-nuristan": 0.148,
  },
  CHN: {
    "cn-guangdong": 126, "cn-shandong": 101.5, "cn-henan": 99.4, "cn-jiangsu": 84.7, "cn-sichuan": 83.7, "cn-hebei": 74.6,
    "cn-hunan": 66.4, "cn-zhejiang": 64.6, "cn-anhui": 61, "cn-hubei": 57.8, "cn-guangxi": 50.1, "cn-yunnan": 47.2,
    "cn-jiangxi": 45.2, "cn-liaoning": 42.6, "cn-fujian": 41.5, "cn-shaanxi": 39.5, "cn-guizhou": 38.6, "cn-shanxi": 34.9,
    "cn-chongqing": 32.1, "cn-heilongjiang": 31.9, "cn-xinjiang": 25.9, "cn-gansu": 25, "cn-shanghai": 24.9,
    "cn-inner-mongolia": 24, "cn-jilin": 24.1, "cn-beijing": 21.9, "cn-tianjin": 13.9, "cn-hainan": 10.1,
    "cn-ningxia": 7.2, "cn-qinghai": 5.9, "cn-tibet": 3.6,
  },
  IND: {
    "in-uttar-pradesh": 199.8, "in-maharashtra": 112.4, "in-bihar": 104.1, "in-west-bengal": 91.3, "in-madhya-pradesh": 72.6,
    "in-tamil-nadu": 72.1, "in-rajasthan": 68.5, "in-karnataka": 61.1, "in-gujarat": 60.4, "in-andhra-pradesh": 49.4,
    "in-odisha": 42, "in-telangana": 35, "in-kerala": 33.4, "in-jharkhand": 33, "in-assam": 31.2, "in-punjab": 27.7,
    "in-chhattisgarh": 25.5, "in-haryana": 25.4, "in-delhi": 16.8, "in-jammu-and-kashmir": 12.3, "in-uttarakhand": 10.1,
    "in-himachal-pradesh": 6.9, "in-tripura": 3.7, "in-meghalaya": 3, "in-manipur": 2.9, "in-nagaland": 2, "in-goa": 1.5,
    "in-arunachal-pradesh": 1.4, "in-puducherry": 1.2, "in-mizoram": 1.1, "in-chandigarh": 1.05, "in-sikkim": 0.61,
    "in-dadra-and-nagar-haveli-and-daman-and-diu": 0.59, "in-andaman-and-nicobar-islands": 0.38, "in-ladakh": 0.27,
    "in-lakshadweep": 0.06,
  },
  NGA: {
    "ng-kano-state": 15.5, "ng-lagos": 15.4, "ng-katsina-state": 10.4, "ng-kaduna-state": 9, "ng-bauchi-state": 8.3,
    "ng-oyo-state": 7.8, "ng-rivers-state": 7.5, "ng-jigawa-state": 6.8, "ng-niger-state": 6.8, "ng-benue-state": 6.1,
    "ng-borno-state": 6.1, "ng-ogun-state": 6, "ng-anambra-state": 5.9, "ng-sokoto-state": 5.9, "ng-delta-state": 5.7,
    "ng-imo-state": 5.5, "ng-akwa-ibom-state": 5.5, "ng-zamfara-state": 5.3, "ng-ondo-state": 5, "ng-kebbi-state": 5,
    "ng-osun-state": 4.7, "ng-kogi-state": 4.5, "ng-adamawa-state": 4.5, "ng-enugu-state": 4.4, "ng-edo-state": 4.2,
    "ng-plateau-state": 4.2, "ng-cross-river-state": 3.9, "ng-abia-state": 3.7, "ng-gombe-state": 3.6, "ng-ekiti-state": 3.3,
    "ng-yobe-state": 3.3, "ng-taraba-state": 3.3, "ng-kwara-state": 3.2, "ng-federal-capital-territory": 3.1,
    "ng-ebonyi-state": 2.9, "ng-nasarawa-state": 2.5, "ng-bayelsa-state": 2.4,
  },
  RUS: {
    "ru-moscow-2": 12.6, "ru-moscow": 7.7, "ru-krasnodar-krai": 5.7, "ru-saint-petersburg": 5.4, "ru-sverdlovsk": 4.3,
    "ru-rostov": 4.2, "ru-bashkortostan": 4.1, "ru-republic-of-tatarstan": 3.9, "ru-chelyabinsk": 3.4,
    "ru-nizhny-novgorod": 3.2, "ru-samara": 3.2, "ru-republic-of-dagestan": 3.1, "ru-krasnoyarsk-krai": 2.9,
    "ru-stavropol-krai": 2.8, "ru-novosibirsk": 2.8, "ru-kemerovo": 2.6, "ru-perm-krai": 2.6, "ru-volgograd": 2.5,
    "ru-saratov": 2.4, "ru-irkutsk": 2.4, "ru-voronezh": 2.3, "ru-altai-republic-2": 2.3, "ru-leningrad": 2,
    "ru-orenburg": 1.9, "ru-primorsky-krai": 1.9, "ru-omsk": 1.9, "ru-khanty-mansi-autonomous-okrug": 1.7,
    "ru-tyumen": 1.5, "ru-udmurt-republic": 1.5, "ru-chechen-republic": 1.5, "ru-belgorod": 1.5, "ru-tula": 1.5,
    "ru-vladimir": 1.35, "ru-khabarovsk-krai": 1.3, "ru-penza": 1.3, "ru-tver": 1.25, "ru-yaroslavl": 1.25,
    "ru-kirov": 1.2, "ru-bryansk": 1.2, "ru-chuvash-republic": 1.2, "ru-ulyanovsk": 1.2, "ru-vologda": 1.15,
    "ru-lipetsk": 1.1, "ru-ryazan": 1.1, "ru-kursk": 1.1, "ru-tomsk": 1.06, "ru-zabaykalsky-krai": 1.05,
    "ru-arkhangelsk": 1, "ru-kaliningrad": 1, "ru-tambov": 1, "ru-kaluga": 1, "ru-sakha-republic": 1, "ru-astrakhan": 1,
    "ru-ivanovo": 0.99, "ru-republic-of-buryatia": 0.98, "ru-smolensk": 0.9, "ru-kabardino-balkaria": 0.9,
    "ru-kurgan": 0.82, "ru-komi-republic": 0.8, "ru-republic-of-mordovia": 0.78, "ru-amur": 0.77, "ru-murmansk": 0.73,
    "ru-oryol": 0.72, "ru-republic-of-north-ossetia-alania": 0.69, "ru-mari-el-republic": 0.68, "ru-kostroma": 0.62,
    "ru-pskov": 0.6, "ru-karelia": 0.6, "ru-novgorod": 0.58, "ru-republic-of-khakassia": 0.53,
    "ru-yamalo-nenets-autonomous-okrug": 0.51, "ru-republic-of-ingushetia": 0.51, "ru-republic-of-adygea": 0.5,
    "ru-sakhalin": 0.48, "ru-karachay-cherkess-republic": 0.47, "ru-tuva-republic": 0.33, "ru-kamchatka-krai": 0.31,
    "ru-republic-of-kalmykia": 0.27, "ru-altai-republic": 0.21, "ru-jewish": 0.15, "ru-magadan": 0.14,
    "ru-chukotka-autonomous-okrug": 0.05, "ru-nenets-autonomous-okrug": 0.04,
  },
};
