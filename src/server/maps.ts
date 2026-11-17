import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { buildMapIndex, type ProvinceTopology } from "@/engine/provinces";
import { mapFile } from "@/lib/mapFiles";
import { type CitySource, mergePlaces, nameCities, type TownSource, townIndex } from "@/engine/towns";
import type { MapId, MapIndex } from "@/engine/types";

type Cache = Map<MapId, Promise<MapIndex>>;
type Level = WeakMap<object, Level | Cache>;
/**
 * The indexes, kept across hot reloads in development for the functions that built them: a change to how an index is
 * built reloads those modules, and their new functions find no index of the old ones. Before, a name changed by hand
 * whenever the index gained a field; it was not changed when the map's cities were placed on their provinces, and from
 * the live recheck of 16 November a server started that morning still read the orders by an index without them – a
 * strike on Norfolk fell on Nebraska's, and «по городу» named Taiwan's «Города центрального подчинения».
 */
const levels = ((globalThis as { __gotMapIndexes?: Level }).__gotMapIndexes ??= new WeakMap());
function cacheOf(builders: readonly object[]): Cache {
  let level: Level = levels;
  for (const [i, builder] of builders.entries()) {
    let next = level.get(builder);
    if (!next) level.set(builder, (next = i === builders.length - 1 ? (new Map() as Cache) : (new WeakMap() as Level)));
    if (next instanceof Map) return next;
    level = next;
  }
  throw new Error("No builders");
}

/**
 * The province index for a map, read from the same file the browser draws.
 * The game state carries only who owns and holds each province; names,
 * terrain and neighbours for the prompt come from here.
 */
export function loadMapIndex(id: MapId): Promise<MapIndex> {
  const cache = cacheOf([buildMapIndex, nameCities, mergePlaces, townIndex]);
  let promise = cache.get(id);
  if (!promise) {
    const read = (name: string) => readFile(path.join(process.cwd(), "public", "maps", name), "utf8").then((text) => JSON.parse(text) as unknown);
    promise = Promise.all([read(`${mapFile(id)}.json`), read("cities.json"), read("towns.json")]).then(([topology, cities, towns]) => {
      const index = buildMapIndex(topology as ProvinceTopology);
      // The cities' names in Russian and Ukrainian, for the orders the engine reads itself (the browser does the same: src/lib/maps.ts).
      nameCities(index.regions, cities as CitySource[]);
      // Towns inside provinces, for the fronts that run through them; found when first needed.
      return { ...index, towns: townIndex(topology as ProvinceTopology, mergePlaces(cities as CitySource[], (towns as { towns: TownSource[] }).towns)) };
    });
    promise.catch(() => cache.delete(id));
    cache.set(id, promise);
  }
  return promise;
}
