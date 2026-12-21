import { countryName } from "@/engine/names";
import type { Localized, Scenario } from "@/engine/types";

/** A country's name on a date: its own seed's, or the one every country has on the map (engine/names.ts). */
export function nameOn(scenario: Pick<Scenario, "countries">, tag: string): Localized | undefined {
  return scenario.countries[tag]?.name ?? countryName(tag);
}
