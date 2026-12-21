import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DateStart from "@/components/pick/DateStart";
import { pageLocale } from "@/app/[lang]/locale";
import { getScenario, isScenarioId, SCENARIO_ORDER } from "@/engine/scenarios";
import { historyByStart } from "@/lib/dateFacts";
import { mapFile } from "@/lib/mapFiles";
import { dateJsonLd, dateMetadata, jsonLdScript } from "@/lib/seo";
import { prerenderedOf } from "@/server/prerendered";

export function generateStaticParams() {
  return SCENARIO_ORDER.map((scenario) => ({ scenario }));
}

// Any other date is no page: it gets the 404 of an address that matches nothing (app/global-not-found.tsx).
export const dynamicParams = false;

type Params = { params: Promise<{ lang: string; scenario: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang, scenario } = await params;
  if (!isScenarioId(scenario)) notFound();
  return dateMetadata(scenario, null, pageLocale(lang));
}

export default async function NewGamePage({ params }: Params) {
  const { lang, scenario } = await params;
  if (!isScenarioId(scenario)) notFound();
  return (
    <>
      {/* The map and its cities, asked for by the HTML: the page's own fetch (lib/maps.ts) takes them over instead of
          starting after hydration. Low priority, so the scripts come first. <link> elements, not react-dom's preload():
          a preload hint rides along in the route's prefetch payload, so every page with a link to a date would download its map. */}
      <link rel="preload" as="fetch" href={`/maps/${mapFile(getScenario(scenario).map)}.json`} crossOrigin="anonymous" fetchPriority="low" />
      <link rel="preload" as="fetch" href="/maps/cities.json" crossOrigin="anonymous" fetchPriority="low" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(dateJsonLd(scenario, null, pageLocale(lang))) }} />
      <DateStart scenarioId={scenario} history={historyByStart(scenario)} prerendered={prerenderedOf(scenario)} />
    </>
  );
}
