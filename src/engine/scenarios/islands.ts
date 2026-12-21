/**
 * Islands, enclaves and slivers that the 1994 and 2010 historical sources
 * draw with a neighbour, given to their owners of the day. The 1991, 2014
 * and 2022 scenarios start from these; each adds what changed in its own
 * years.
 */

/** Modern countries the sources fold into a neighbour, whole (Natural Earth adm0 code -> owner tag). */
export const COUNTRIES_TODAY: Record<string, string> = {
  // The Spratlys, which the sources draw Philippine: Vietnam has held the most of them since 1988 (the Summary table of https://en.wikipedia.org/wiki/List_of_maritime_features_in_the_Spratly_Islands:
  // 24 Vietnamese features by 1989, 21 of them by the end of 1988, against the Philippines' 10, China's 6 (7 from 2013), Malaysia's 4 to 6 and Taiwan's 2).
  PGA: "vietnam",
  // An island the sources draw inside Saudi Arabia's polygon: independent since 1971, and no colony of Riyadh's to bargain over.
  BHR: "bahrain",
  NCL: "france",
  SGP: "singapore",
  SLB: "solomon-islands",
  // Dependencies and island states the sources draw with a neighbour or another colonial power (the Falklands with Argentina, Gibraltar
  // with Spain, Jersey with France, the Seychelles with Madagascar, Saint Helena with Namibia, Aruba with Venezuela), each with its owner
  // of the day: the same as 1999.ts gives them, the Netherlands' Aruba and Sint Maarten, Australia's islands, Britain's territories.
  ABW: "netherlands",
  ATC: "australia",
  ATF: "france",
  CLP: "france",
  CPV: "cape-verde",
  COM: "comoros",
  CYM: "uk",
  ESB: "uk",
  WSB: "uk",
  FLK: "uk",
  FSM: "micronesia",
  GGY: "uk",
  GIB: "uk",
  HMD: "australia",
  IOA: "australia",
  IOT: "uk",
  JEY: "uk",
  MDV: "maldives",
  MHL: "marshall-islands",
  MNP: "usa",
  MUS: "mauritius",
  NFK: "australia",
  NRU: "nauru",
  PCN: "uk",
  SGS: "uk",
  SHN: "uk",
  STP: "sao-tome-and-principe",
  SXM: "netherlands",
  SYC: "seychelles",
  TUV: "tuvalu",
  UMI: "usa",
  USG: "usa",
  VUT: "vanuatu",
};

/**
 * Modern countries whose edges the sources draw loosely: cut finer, a strip
 * of the land falls into a neighbour's polygon (Nuevo Laredo to the United
 * States, the Mekong bank of Isan to Laos, Borneo's north rim to Malaysia).
 * Their borders have not moved since 1991, so every province of them is
 * theirs (Natural Earth adm0 code -> owner tag).
 */
export const BORDERS_TODAY: Record<string, string> = {
  // The north of the Gasa district (Laya and Lunana, 1,703 km²) is drawn with China; it lies inside the line Bhutan administers.
  BTN: "bhutan",
  // The desert margins of Al Jawf, Sa'dah and Marib (ye-al-jawf, ye-sa-dah-p2, ye-ma-rib-p2, 37,000 km²) are drawn Saudi: the governorates'
  // towns are Yemeni in the map itself, and the Treaty of Jeddah (12 June 2000) left the land to Yemen. Before it the line east of Taif
  // was undefined and contested; 1999.ts, before the treaty, has the whole of Yemen Yemeni as well.
  YEM: "yemen",
  CHN: "china",
  IDN: "indonesia",
  IRN: "iran",
  // The Siachen Glacier (kas), drawn Pakistani: India has held it since Operation Meghdoot (13 April 1984).
  KAS: "india",
  KEN: "kenya",
  MAR: "morocco",
  MEX: "mexico",
  SAU: "saudi-arabia",
  THA: "thailand",
  UGA: "uganda",
  // Slivers the sources cut off along their loose borders: provinces of Laos (drawn Vietnamese), Namibia (Angolan), Oman and the Emirates
  // (each drawn in the other's land), Côte d'Ivoire (Guinean), Mauritania (Senegalese), Guatemala (Mexican), Colombia (Panamanian) and
  // Tanzania (Kenyan), each to the state whose border Natural Earth draws round it, and the part of Lake Malawi the sources draw
  // Tanzanian or Mozambican, to Malawi as the country claims the lake (Tanzania disputes the north of it; no border has been agreed).
  ARE: "united-arab-emirates",
  CIV: "ivory-coast",
  COL: "colombia",
  GTM: "guatemala",
  LAO: "laos",
  MRT: "mauritania",
  MWI: "malawi",
  NAM: "namibia",
  OMN: "oman",
  TZA: "tanzania",
};

/** Single provinces the sources give to a neighbour (province id -> owner tag). */
export const ISLANDS_TODAY: Record<string, string> = {
  "fr-reunion": "france",
  "fr-mayotte": "france",
  "es-ceuta": "spain",
  "es-melilla": "spain",
  // Paralimni and Deryneia, the corner of Famagusta district the Republic of Cyprus holds, which the source draws inside the Turkish-run polygon.
  "cy-famagusta": "cyprus",
  "pt-madeira": "portugal",
  "pt-azores": "portugal",
  "in-andaman-and-nicobar-islands": "india",
  "gr-north-aegean": "greece",
  "tz-south-pemba": "tanzania",
  "tz-north-pemba": "tanzania",
  "nz-chatham-islands": "new-zealand",
  "nz-kermadec-islands": "new-zealand",
  "au-macquarie-island": "australia",
  "no-bouvet-island": "norway",
  "gq-annobon": "equatorial-guinea",
  "co-archipelago-of-saint-andrews": "colombia",
  "id-riau-islands": "indonesia",
  "my-perlis": "malaysia",
  "bn-temburong": "brunei",
  "kp-rason": "north-korea",
  // Kinmen and Matsu, held by the Republic of China on Taiwan.
  "tw-fujian-province": "taiwan",
  "kw-al-jahra-p2": "kuwait",
  // Island territories the sources draw with the United States: Bermuda and the British Virgin Islands are British, the Cook Islands
  // New Zealand's (self-governing in free association since 1965), French Polynesia French, Guam American, Kiribati independent since
  // 1979 and Palau since 1994 (1991.ts has it still a US trust territory).
  bm: "uk",
  vg: "uk",
  ck: "new-zealand",
  pf: "france",
  gu: "usa",
  ki: "kiribati",
  pw: "palau",
  // Saint-Pierre and Miquelon, which the sources draw with Canada.
  pm: "france",
  // The Golan Heights, which the sources draw in Israel's Northern District: Syria's, held by Israel (the dates'
  // provinceControllers).
  "il-northern-p2": "syria",
};
