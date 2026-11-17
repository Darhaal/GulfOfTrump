import type { ScenarioId } from "../types";

/**
 * The general staffs' war plans of a date: in a war against these enemies
 * and others besides, a country puts the weight of its army on the fronts
 * facing these (engine/fronts.ts MAIN) and holds the rest with less, until
 * the plan has run its course. They are the staffs' plans, drawn before the
 * war, so they hold in either mode; a country fighting only these enemies,
 * or none of them, spreads its army as it would without a plan.
 */
export interface EffortSeed {
  by: string;
  against: string[];
  /** The day the plan has run its course: the opening campaigns are over and the staff weighs its fronts again. */
  until: string;
}

export const EFFORTS: Partial<Record<ScenarioId, EffortSeed[]>> = {
  "1914": [
    // Schlieffen's and Moltke's plan: in a war with France and Russia together, seven of the eight armies in the west, through
    // Belgium, and one to hold East Prussia – until the war of movement in the west was over and the weight went east.
    { by: "germany", against: ["france", "belgium", "uk"], until: "1915-04-30" },
    // Conrad's plan R: in a war with Russia, the weight in Galicia and the Balkan group alone against Serbia.
    { by: "austria-hungary", against: ["russia"], until: "1915-12-31" },
  ],
};

/** The enemies a country's staff puts its weight against on a date, if its date's plan still holds. */
export function effortOf(id: ScenarioId | undefined, tag: string, date: string): string[] | undefined {
  if (!id) return undefined;
  return EFFORTS[id]?.find((e) => e.by === tag && date <= e.until)?.against;
}
