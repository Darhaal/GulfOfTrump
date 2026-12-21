import { countryColor, flagColour } from "./colors";
import { countryName } from "./names";
import { startingOwner } from "./provinces";
import { coarseOf, isFineMap, partsOf, shareProvince } from "./refine";
import { same, titleCase } from "./text";
import type { CountryState, GameState, MapRegion, RegionState, Scenario } from "./types";

/**
 * The world on a date before any game is made of it: who owns and holds each
 * province and how many live there, and the countries that hold land. A
 * date's page shows it before the player picks a country, so it lives apart
 * from engine/setup.ts, whose createGame needs most of the engine – a page
 * that imports this alone does not carry all that (setup.ts re-exports it).
 */

const roundPeople = (v: number) => (v >= 100 ? Math.round(v) : Math.round(v * 10) / 10);

/**
 * How many times the map's people a province has on the start date, by its
 * modern country: null when the map counts them for the scenario's own date.
 */
export function peopleScale(scenario: Scenario, mapRegions: MapRegion[]): ((adm0: string) => number) | null {
  const people = scenario.people;
  if (!people) return null;
  const onMap = new Map<string, number>();
  for (const r of mapRegions) onMap.set(r.adm0, (onMap.get(r.adm0) ?? 0) + (r.pop ?? 0));
  return (adm0) => {
    const target = people.byCountry[adm0];
    const total = onMap.get(adm0) ?? 0;
    return target !== undefined && total > 0 ? target / total : people.others;
  };
}

/**
 * Every region with its owner, and every country that holds land or is
 * seeded. On a finer map (engine/refine.ts) the scenario's corrections,
 * written for the standard map's provinces, reach every part of them, and a
 * front the scenario starts inside one is laid out over its parts; one
 * written for a part reaches that part alone, and a front written for its
 * province is laid out over the province's other parts only (Anbar's desert,
 * the army's in January 2014, keeps out of ISIL's front in the valley, which
 * would otherwise start from the desert nearest ISIL's land in Syria).
 */
export function startingWorld(scenario: Scenario, mapRegions: MapRegion[]) {
  const regions: Record<string, RegionState> = {};
  const scale = peopleScale(scenario, mapRegions);
  const fine = isFineMap(mapRegions);
  for (const region of mapRegions) {
    const owner = startingOwner(scenario, region);
    const contested = fine ? undefined : scenario.provinceContested?.[region.id];
    const held = scenario.provinceHeld?.[region.id];
    const taken = scenario.provinceTaken?.[region.id];
    regions[region.id] = {
      owner,
      controller: scenario.provinceControllers?.[region.id] ?? (region.was !== undefined ? scenario.provinceControllers?.[region.was] : undefined) ?? owner,
      ...(contested ? { contested, ...(held ? { held } : {}), ...(taken?.length ? { taken } : {}) } : {}),
      ...(scenario.provincePeople?.[region.id] !== undefined
        ? { pop: scenario.provincePeople[region.id] }
        : scale && region.pop !== undefined
          ? { pop: roundPeople(region.pop * scale(region.adm0)) }
          : {}),
    };
  }
  if (fine) {
    const parts = partsOf(mapRegions);
    const byId = new Map(mapRegions.map((r) => [r.id, r]));
    const named = new Set([...Object.keys(scenario.provinceControllers ?? {}), ...Object.keys(scenario.provinceContested ?? {})]);
    for (const [key, contested] of Object.entries(scenario.provinceContested ?? {})) {
      // A standard province is laid out over its parts but those named under their own ids; a part named itself is fought
      // over alone.
      const list = parts.get(key)?.filter((r) => r.id === key || !named.has(r.id)) ?? (byId.has(key) ? [byId.get(key)!] : undefined);
      if (!list?.length) continue;
      const first = regions[list[0].id];
      const held = scenario.provinceHeld?.[key];
      const taken = scenario.provinceTaken?.[key];
      const coarse: RegionState = { owner: first.owner, controller: first.controller, contested, ...(held ? { held } : {}), ...(taken?.length ? { taken } : {}) };
      const near = (side: string) => mapRegions.filter((r) => r.at && coarseOf(r) !== key && regions[r.id]?.controller === side).map((r) => r.at!);
      for (const [id, shared] of Object.entries(shareProvince(coarse, list, near))) {
        const own = regions[id];
        // Each part keeps its own owner and people; the parts the front has passed are its holder's.
        regions[id] = { ...shared, owner: own.owner, controller: shared.controller === coarse.controller ? own.controller : shared.controller, ...(own.pop !== undefined ? { pop: own.pop } : {}) };
      }
    }
  }

  const countries: Record<string, CountryState> = {};
  for (const [tag, seed] of Object.entries(scenario.countries)) {
    countries[tag] = {
      tag,
      name: seed.name,
      // The flag's colour on the date (engine/colors.ts), else the scenario's own.
      color: flagColour(tag, scenario.id) ?? seed.color,
      leader: seed.leader,
      government: seed.government,
      ...(seed.dormant ? { dormant: true } : {}),
      ...(seed.capital ? { capital: [...seed.capital] as [number, number] } : {}),
      ...(seed.seat ? { seat: [...seed.seat] as [number, number] } : {}),
      ...(seed.mobilising && seed.mobilising <= scenario.startDate ? { mobilising: seed.mobilising } : {}),
    };
  }
  for (const { owner } of Object.values(regions)) {
    if (countries[owner]) continue;
    // An unseeded owner takes its name from the dictionary, else from its tag.
    countries[owner] = {
      tag: owner,
      name: countryName(owner) ?? same(titleCase(owner)),
      color: countryColor(owner, scenario.id),
    };
  }
  return { regions, countries };
}

/** Regions per country, for counts and the prompt. */
export function regionsByOwner(state: Pick<GameState, "regions">): Map<string, string[]> {
  const result = new Map<string, string[]>();
  for (const [id, region] of Object.entries(state.regions)) {
    const list = result.get(region.owner) ?? [];
    list.push(id);
    result.set(region.owner, list);
  }
  return result;
}
