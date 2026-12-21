import { START_VARIANTS, type GameState, type Scenario, type ScenarioId, type StartVariant } from "../types";
import { CATALOGUE } from "./catalogue";
import { scenarioDate } from "@/engine/scenarios/dates";
import { SCENARIO_ORDER } from "./titles";

export { SCENARIO_ORDER, SCENARIO_TITLES, newGamePath } from "./titles";
// The dates themselves: all twelve on the server and in the tests; in the browser one at a time, each fetched by
// loadScenario before it is read (./dates.browser.ts). Lists of the dates read their cards (./catalogue.ts).
export { SCENARIOS, hasScenario, loadScenario } from "@/engine/scenarios/dates";
export { dateCard, type StartCard } from "./catalogue";

export function isScenarioId(value: unknown): value is ScenarioId {
  return typeof value === "string" && (SCENARIO_ORDER as readonly string[]).includes(value);
}

export function isStartVariant(value: unknown): value is StartVariant {
  return typeof value === "string" && (START_VARIANTS as readonly string[]).includes(value);
}

/**
 * A date laid out for one of its other starts: the variant's day, words and
 * world over the date's own. A war or treaty of the date not yet begun on the
 * variant's day is left out, so an eve has none of the wars its date opens with.
 */
function withVariant(base: Scenario, variant: StartVariant): Scenario {
  const v = base.variants?.[variant];
  if (!v) return base;
  const { leaders, countries: own, provinceOwners, ...rest } = v;
  const led = leaders
    ? Object.fromEntries(Object.entries(base.countries).map(([tag, c]) => [tag, leaders[tag] ? { ...c, leader: leaders[tag] } : c]))
    : base.countries;
  return {
    ...base,
    ...rest,
    variant,
    countries: own ? { ...led, ...own } : led,
    // The start's own owners over the date's: land that changed hands between the two days.
    ...(provinceOwners ? { provinceOwners: { ...base.provinceOwners, ...provinceOwners } } : {}),
    wars: (rest.wars ?? base.wars).filter((w) => w.since <= v.startDate),
    alliances: (rest.alliances ?? base.alliances).filter((a) => a.since <= v.startDate),
  };
}

const laidOut = new Map<string, Scenario>();

/** A date, or one of its other starts: the same object every time, so what is worked out from it can be kept. */
export function getScenario(id: ScenarioId, variant?: StartVariant | null): Scenario {
  const base = scenarioDate(id);
  if (!variant || !base.variants?.[variant]) return base;
  const key = `${id}:${variant}`;
  let scenario = laidOut.get(key);
  if (!scenario) laidOut.set(key, (scenario = withVariant(base, variant)));
  return scenario;
}

/** The scenario a game was begun on, with the start its player chose. */
export function scenarioOf(state: Pick<GameState, "scenarioId" | "variant">): Scenario {
  return getScenario(state.scenarioId, state.variant);
}

/**
 * The starts a date offers: its days earliest first – the week before, then
 * its own day (null) – and last a start played as one country (the tutorial),
 * which the card names rather than dates.
 */
export function startsOf(id: ScenarioId): (StartVariant | null)[] {
  const { variants } = CATALOGUE[id];
  const offered = START_VARIANTS.filter((v) => variants[v]);
  const guided = offered.filter((v) => variants[v]!.player);
  const dated = offered.filter((v) => !variants[v]!.player).sort((a, b) => variants[a]!.startDate.localeCompare(variants[b]!.startDate));
  return [...dated, null, ...guided];
}

/** The tutorial: the first morning of 2022, played as Ukraine with a guide (engine/tutorial.ts). */
export const TUTORIAL_START = { scenario: "2022", variant: "tutorial" } as const satisfies { scenario: ScenarioId; variant: StartVariant };

