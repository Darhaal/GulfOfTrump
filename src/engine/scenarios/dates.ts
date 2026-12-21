import type { Scenario, ScenarioId } from "../types";
import { scenario1914 } from "./1914";
import { scenario1933 } from "./1933";
import { scenario1939 } from "./1939";
import { scenario1950 } from "./1950";
import { scenario1957 } from "./1957";
import { scenario1964 } from "./1964";
import { scenario1973 } from "./1973";
import { scenario1979 } from "./1979";
import { scenario1991 } from "./1991";
import { scenario1999 } from "./1999";
import { scenario2014 } from "./2014";
import { scenario2022 } from "./2022";

/**
 * Every date at hand at once: the server, the API routes and the tests hold all twelve. The browser gets
 * ./dates.browser.ts in its place (next.config.ts, `turbopack.resolveAlias`), which fetches a date when it is asked for;
 * the two export the same names.
 */
export const SCENARIOS: Record<ScenarioId, Scenario> = {
  "1914": scenario1914,
  "1933": scenario1933,
  "1939": scenario1939,
  "1950": scenario1950,
  "1957": scenario1957,
  "1964": scenario1964,
  "1973": scenario1973,
  "1979": scenario1979,
  "1991": scenario1991,
  "1999": scenario1999,
  "2014": scenario2014,
  "2022": scenario2022,
};

/** Settled already, so React's `use` reads it without waiting. */
const READY: Promise<void> = Object.assign(Promise.resolve(), { status: "fulfilled" as const, value: undefined });

/** A date's scenario. */
export const scenarioDate = (id: ScenarioId): Scenario => SCENARIOS[id];

/** Whether a date is in hand: here every one is. */
export const hasScenario = (id: ScenarioId): boolean => id in SCENARIOS;

/** Fetches a date, once: here every date is in hand already. */
export const loadScenario = (id: ScenarioId): Promise<void> => (hasScenario(id) ? READY : READY);
