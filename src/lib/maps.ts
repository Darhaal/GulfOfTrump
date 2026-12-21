"use client";

import { useEffect, useState } from "react";
import { buildMapIndex, type ProvinceTopology } from "@/engine/provinces";
import { type CitySource, nameCities } from "@/engine/towns";
import type { MapId, MapIndex, MapRegion } from "@/engine/types";
import { loadCities } from "./assets";
import { mapFile } from "./mapFiles";

export type RegionTopology = ProvinceTopology;

export interface LoadedMap {
  topology: RegionTopology;
  regions: MapRegion[];
  index: MapIndex;
}

const cache = new Map<MapId, Promise<LoadedMap>>();
const indexes = new WeakMap<RegionTopology, MapIndex>();

/** The index loadMap built for a map file, so the map's drawing reads who borders whom from it (components/map/WorldMap.tsx). */
export function mapIndexOf(topology: RegionTopology): MapIndex | undefined {
  return indexes.get(topology);
}

/** The map files are static assets in public/maps, fetched once per session. */
export function loadMap(id: MapId): Promise<LoadedMap> {
  let promise = cache.get(id);
  if (!promise) {
    // Asked for beside the map, not after it, through the cache the map's places read too (useCities): one download and one
    // parse for both. Neither changes the records.
    const cities = loadCities().catch(() => [] as CitySource[]);
    promise = fetch(`/maps/${mapFile(id)}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`Map ${id}: HTTP ${r.status}`);
        return r.json() as Promise<RegionTopology>;
      })
      .then(async (topology) => {
        const index = buildMapIndex(topology);
        indexes.set(topology, index);
        // The cities' names in Russian and Ukrainian, as the server puts them on (src/server/maps.ts): the turn is applied here with
        // the same map the server read the orders by. Without them the map still loads.
        nameCities(index.regions, await cities);
        return { topology, regions: topology.objects.regions.geometries.map((g) => g.properties as MapRegion), index };
      });
    promise.catch(() => cache.delete(id));
    cache.set(id, promise);
  }
  return promise;
}

export function useMap(id: MapId | null): { map: LoadedMap | null; error: boolean } {
  const [state, setState] = useState<{ id: MapId | null; map: LoadedMap | null; error: boolean }>({ id: null, map: null, error: false });
  useEffect(() => {
    if (!id) return;
    let alive = true;
    loadMap(id).then(
      (map) => alive && setState({ id, map, error: false }),
      () => alive && setState({ id, map: null, error: true }),
    );
    return () => {
      alive = false;
    };
  }, [id]);
  return state.id === id ? { map: state.map, error: state.error } : { map: null, error: false };
}
