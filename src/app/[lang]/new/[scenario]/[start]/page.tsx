import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DateStart from "@/components/pick/DateStart";
import { pageLocale } from "@/app/[lang]/locale";
import { getScenario, isScenarioId, isStartVariant, SCENARIO_ORDER, startsOf } from "@/engine/scenarios";
import type { ScenarioId, StartVariant } from "@/engine/types";
import { historyByStart } from "@/lib/dateFacts";
import { mapFile } from "@/lib/mapFiles";
import { dateJsonLd, dateMetadata, jsonLdScript } from "@/lib/seo";
import { prerenderedOf } from "@/server/prerendered";

export function generateStaticParams() {
  return SCENARIO_ORDER.flatMap((scenario) => startsOf(scenario).flatMap((start) => (start ? [{ scenario, start }] : [])));
}

// Any other start is no page: it gets the 404 of an address that matches nothing (app/global-not-found.tsx).
export const dynamicParams = false;

type Params = { params: Promise<{ lang: string; scenario: string; start: string }> };

/** The date and start of the address, or not a page. */
function startOf(scenario: string, start: string): { id: ScenarioId; variant: StartVariant } {
  if (!isScenarioId(scenario) || !isStartVariant(start) || !startsOf(scenario).includes(start)) notFound();
  return { id: scenario, variant: start };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang, scenario, start } = await params;
  const { id, variant } = startOf(scenario, start);
  return dateMetadata(id, variant, pageLocale(lang));
}

export default async function NewGameStartPage({ params }: Params) {
  const { lang, scenario, start } = await params;
  const { id, variant } = startOf(scenario, start);
  // A start played as one country (the tutorial) has no country to pick: the game begins at once.
  if (getScenario(id, variant).player) return <DateStart scenarioId={id} variant={variant} tutorial />;
  return (
    <>
      {/* The map and its cities from the HTML, as on the date's own page ([scenario]/page.tsx says why <link> and not preload()). */}
      <link rel="preload" as="fetch" href={`/maps/${mapFile(getScenario(id, variant).map)}.json`} crossOrigin="anonymous" fetchPriority="low" />
      <link rel="preload" as="fetch" href="/maps/cities.json" crossOrigin="anonymous" fetchPriority="low" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(dateJsonLd(id, variant, pageLocale(lang))) }} />
      <DateStart scenarioId={id} variant={variant} history={historyByStart(id)} prerendered={prerenderedOf(id)} />
    </>
  );
}
