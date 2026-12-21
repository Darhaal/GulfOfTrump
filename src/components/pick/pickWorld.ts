"use client";

import { nationalAccounts, seedEconomies } from "@/engine/economy";
import { peopleByOwner } from "@/engine/provinces";
import type { Scenario } from "@/engine/types";
import { regionsByOwner, startingWorld } from "@/engine/world";
import type { LoadedMap } from "@/lib/maps";

/**
 * What the pick page builds from its map, and what shows it: loaded with the map (PickClient, `loadPickWorld`), not with the
 * page. None of it is in the server's picture of the page – the map, the counted world and the economy's panel come once the
 * map has – so the page's first load leaves out the economy's rules and the map's drawing (on /ru/new/1939 its startup
 * scripts went from 965 to 506 KiB gzip).
 */
export { default as WorldMap, prepareMap } from "@/components/map/WorldMap";
export { default as EconomyPanel } from "@/components/game/EconomyPanel";
// The map's diplomatic view of the picked country, from the start date's wars and treaties.
export { sidesOf } from "@/engine/sides";
// The people of the date a minister or a general can be: read once the people data is in (lib/people.ts).
export { figuresOn } from "@/engine/dateFigures";

/**
 * What starting a game takes (pickStart.ts), asked from here and not from the page: the bundler gives a dynamic import's
 * chunks only what its importer's chunks lack, so the start's and the game's chunks reuse the engine this file brings
 * (the world, refine, foreign …) instead of carrying copies of it.
 */
export const loadStart = () => import("./pickStart");

/** The starting world with every country's economy, as a new game will have it, and what the card counts from it. */
export function buildWorld(scenario: Scenario, map: LoadedMap) {
  const world = seedEconomies({ ...startingWorld(scenario, map.regions), scenarioId: scenario.id }, map.index.regions);
  return {
    world,
    accounts: nationalAccounts({ ...world, date: scenario.startDate }, map.index.regions),
    counts: regionsByOwner(world),
    population: peopleByOwner(world.regions, map.index),
  };
}
