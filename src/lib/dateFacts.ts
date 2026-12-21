import { getScenario, startsOf } from "@/engine/scenarios";
import { intentionsOf, type PlanSeed } from "@/engine/scenarios/intentions";
import type { ScenarioId, StartVariant } from "@/engine/types";
import { nameOn } from "./nameOn";

export { nameOn };

/**
 * What history did after a date, for the date's page: its governments'
 * plans with the day history carried them out (engine/scenarios/intentions.ts
 * – the plans under way on the date and the later ones of the historical
 * mode), as wars, entries into a war, peaces, pacts and blocs joined or left.
 * Pure, from the date's data alone, so the page's server HTML has it. Worked
 * out by the server (historyByStart): the plans of every date stay out of the
 * page's scripts.
 */

type HistoryStepKind = "war" | "join" | "peace" | "pact" | "alliance" | "enter" | "leave";

export interface HistoryStep {
  /** The day history took the step. */
  date: string;
  kind: HistoryStepKind;
  /** Who took it, with the partners at their side. */
  by: string[];
  /** The other side: the countries it was taken against or with. */
  other: string[];
  /** A bloc entered or left: its id among the date's alliances. */
  bloc?: string;
}

/** What history did next from each start of a date a country is picked on, by start ("day" for the date's own). */
export type HistoryByStart = Partial<Record<StartVariant | "day", HistoryStep[]>>;

/** The kind of step a plan was, or nothing for one a page does not tell (a policy at home, a sanction, a deal, talks). */
function stepKind(plan: PlanSeed, blocs: Set<string>): HistoryStepKind | null {
  switch (plan.kind) {
    case "war":
    case "join":
    case "peace":
      return plan.target ? plan.kind : null;
    case "leave":
      return plan.bloc && blocs.has(plan.bloc) ? "leave" : null;
    case "bloc":
      if (plan.bloc) return blocs.has(plan.bloc) ? "enter" : null;
      return plan.partners?.length ? (plan.blocKind === "pact" ? "pact" : "alliance") : null;
    default:
      return null;
  }
}

/** The first steps history took from a start's day on, in order: at most `limit`, each pair of countries told once. */
export function historyAfter(id: ScenarioId, variant: StartVariant | null, limit = 6): HistoryStep[] {
  const scenario = getScenario(id, variant);
  const seeds = intentionsOf(id, variant);
  const blocs = new Set(scenario.alliances.map((a) => a.id));
  const known = (tag: string) => Boolean(nameOn(scenario, tag));
  const steps: HistoryStep[] = [];
  const told = new Set<string>();
  const plans = [...seeds.live, ...(seeds.follow ?? []), ...seeds.dated].filter((p) => p.due && p.due >= scenario.startDate).sort((a, b) => a.due!.localeCompare(b.due!));
  for (const plan of plans) {
    const kind = stepKind(plan, blocs);
    if (!kind || !known(plan.by)) continue;
    const joined = kind === "pact" || kind === "alliance";
    const by = [plan.by, ...(joined ? [] : (plan.partners ?? []))].filter(known);
    const other = (joined ? plan.partners! : plan.target ? [plan.target] : []).filter(known);
    if (kind !== "enter" && kind !== "leave" && other.length === 0) continue;
    // Israel's peace with Egypt and Egypt's with Israel are one peace.
    const key = `${kind}|${[...by, ...other, plan.bloc ?? ""].sort().join(",")}`;
    if (told.has(key)) continue;
    told.add(key);
    steps.push({ date: plan.due!, kind, by, other, ...(kind === "enter" || kind === "leave" ? { bloc: plan.bloc } : {}) });
    if (steps.length >= limit) break;
  }
  return steps;
}

/** The steps for each start of a date a country is picked on, for its page to switch between without a fetch. */
export function historyByStart(id: ScenarioId): HistoryByStart {
  return Object.fromEntries(startsOf(id).flatMap((variant) => (getScenario(id, variant).player ? [] : [[variant ?? "day", historyAfter(id, variant)]])));
}
