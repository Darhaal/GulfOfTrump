import type { Scenario, ScenarioId } from "../types";
// What the dates share – their treaties' common parts and the Cold War's blocs – comes with the page rather than inside
// each date's script: every date reads them before its page is usable, and the engine the page fetches later reads them
// too, so the bundler keeps one copy instead of one in the date's script and more in the engine's.
import "./treaties/shared";
import "./coldwar";

/**
 * The dates in the browser: only those asked for. Every page carried all twelve – some 850 KB of source before they
 * were split, the treaties of every date with them – while a date page shows one and a game plays one; each date is now
 * a script of its own, fetched by loadScenario before it is read. Put in the place of ./dates.ts for the browser by the
 * bundler (next.config.ts, `turbopack.resolveAlias`); the two export the same names. A list of the dates reads their
 * cards instead (./catalogue.ts).
 */
const loaded: Partial<Record<ScenarioId, Scenario>> = {};
const loading: Partial<Record<ScenarioId, Promise<void>>> = {};

const FILES: Record<ScenarioId, () => Promise<Scenario>> = {
  "1914": () => import("./1914").then((m) => m.scenario1914),
  "1933": () => import("./1933").then((m) => m.scenario1933),
  "1939": () => import("./1939").then((m) => m.scenario1939),
  "1950": () => import("./1950").then((m) => m.scenario1950),
  "1957": () => import("./1957").then((m) => m.scenario1957),
  "1964": () => import("./1964").then((m) => m.scenario1964),
  "1973": () => import("./1973").then((m) => m.scenario1973),
  "1979": () => import("./1979").then((m) => m.scenario1979),
  "1991": () => import("./1991").then((m) => m.scenario1991),
  "1999": () => import("./1999").then((m) => m.scenario1999),
  "2014": () => import("./2014").then((m) => m.scenario2014),
  "2022": () => import("./2022").then((m) => m.scenario2022),
};

/** The dates fetched so far. */
export const SCENARIOS: Readonly<Partial<Record<ScenarioId, Scenario>>> = loaded;

/** A date's scenario, once fetched; before that a clear error rather than a page that half works. */
export function scenarioDate(id: ScenarioId): Scenario {
  const scenario = loaded[id];
  if (!scenario) throw new Error(`The date ${id} is not loaded: await loadScenario("${id}") before reading it (engine/scenarios/dates.browser.ts).`);
  return scenario;
}

/** Whether a date is in hand. */
export const hasScenario = (id: ScenarioId): boolean => loaded[id] !== undefined;

/** Fetches a date, once; settled when it is in hand. */
export function loadScenario(id: ScenarioId): Promise<void> {
  return (loading[id] ??= FILES[id]().then(
    (scenario) => {
      loaded[id] = scenario;
    },
    (error) => {
      // A failed fetch may be tried again.
      delete loading[id];
      throw error;
    },
  ));
}
