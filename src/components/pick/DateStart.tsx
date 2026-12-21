"use client";

import dynamic from "next/dynamic";
import PickClient from "@/components/pick/PickClient";
import type { ScenarioId, StartVariant } from "@/engine/types";
import type { HistoryByStart } from "@/lib/dateFacts";

// A start played as one country (the tutorial) has no country to pick: the game begins at once. Its code (the saves, the
// tutorial's own game) loads only on that start's page.
const TutorialStart = dynamic(() => import("@/components/home/TutorialStart"));

/**
 * What a date's page and its starts' pages show, from one module: with the same client code on both routes the bundler gives
 * them the same chunks, so the starts' links, which Next prefetches, download nothing the date's page already has. What
 * history did next from each start comes from the server (lib/dateFacts.ts historyByStart), and so do the featured
 * countries whose prerendered start is on disk (server/prerendered.ts).
 */
export default function DateStart({
  scenarioId,
  variant = null,
  tutorial = false,
  history,
  prerendered,
}: {
  scenarioId: ScenarioId;
  variant?: StartVariant | null;
  tutorial?: boolean;
  history?: HistoryByStart;
  prerendered?: readonly string[];
}) {
  return tutorial ? <TutorialStart /> : <PickClient scenarioId={scenarioId} variant={variant} history={history} prerendered={prerendered} />;
}
