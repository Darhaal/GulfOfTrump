import type { MapRegion, Terrain } from "./types";

/**
 * The ground of a province where the map's is wrong for the war fought on it, by province id – the same on every map
 * file that has the province. The map files take their ground from Natural Earth's regions (scripts/land.mjs), whole
 * provinces at a time: a province of mountains with a coastal plain can come out as plains, and its front then moves as
 * fast as on a steppe. A province named here has this ground wherever the game reads a map – the fronts, the war's
 * means, the movements, the prompts and the map's own drawing – since it is laid on the map's records as the map is
 * loaded (buildMapIndex), without rebuilding the map files.
 */
export const PROVINCE_TERRAIN: Readonly<Record<string, Terrain>> = {
  // Yemen's western highlands (the Sarawat), which the map's regions make plains or desert: the plateaus and ranges between the
  // Tihama coast and the Ramlat al-Sab'atayn desert, 1,500–3,700 m (Encyclopaedia Britannica, "Yemen: Relief"). Hudaydah's
  // Tihama plain, the eastern deserts and the Aden coast keep the map's ground; Sa'dah is mountains already.
  "ye-sanaa": "mountains", // the capital on its plateau at about 2,250 m
  "ye-sanaa-2": "mountains", // Sanaa governorate, with Jabal an-Nabi Shu'ayb, 3,666 m, Arabia's highest peak
  "ye-amran": "mountains", // the Amran basin at about 2,300 m in the Hamdan ranges
  "ye-hajjah": "mountains", // Hajjah town at about 1,800 m on the scarp above the Tihama
  "ye-al-mahwit": "mountains", // the Haraz and Mahwit ranges, the town at about 2,100 m
  "ye-raymah": "mountains", // Jabal Raymah, terraced mountain districts up to about 3,000 m
  "ye-dhamar": "mountains", // the Dhamar plateau at about 2,400 m
  "ye-ibb": "mountains", // Ibb at about 2,000 m below Jabal Ba'dan
  "ye-ta-izz": "mountains", // Taiz under Jabal Sabir, 3,006 m
  "ye-ad-dali": "mountains", // Ad Dali' at about 1,500 m in the Jahaf range
  "ye-al-bayda": "mountains", // the Bayda plateau at about 2,200 m
};

/** Lays PROVINCE_TERRAIN (or the table given) on a map's records, in place: the map file's ground elsewhere. */
export function groundProvinces(list: Iterable<Pick<MapRegion, "id" | "terrain">>, table: Readonly<Record<string, Terrain>> = PROVINCE_TERRAIN): void {
  for (const r of list) {
    const ground = table[r.id];
    if (ground) r.terrain = ground;
  }
}
