"use client";

import type { ReactNode } from "react";
import { CountryBlocs, CountryHeader, CountryLand, CountryLeader, CountryWars } from "@/components/game/countryParts";
import type { Alliance, CountryState, ScenarioId, War } from "@/engine/types";

/**
 * The country being picked, all at once: what matters when choosing it, without the game card's sections, trade or
 * organisations. Made of the game card's own pieces (game/countryParts.tsx) but not of the game card, which brings the
 * game's rules with it: the economy's panel comes from the page (`economy`), loaded with the map (pick/pickWorld.ts).
 */
export default function CountryBrief({
  country,
  scenario,
  regionCount,
  population,
  wars,
  alliances,
  countries,
  pending,
  economy,
}: {
  country: CountryState;
  scenario: ScenarioId;
  regionCount: number;
  population?: number;
  wars: War[];
  alliances: Alliance[];
  countries: Record<string, CountryState>;
  /**
   * The country as the scenario seeds it, its figures not counted yet (the page counts them from its map). The name, the
   * government and the leader show at once; the figures' places hold their room until they come.
   */
  pending?: boolean;
  economy?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4">
      <CountryHeader country={country} scenario={scenario} />
      <CountryLeader country={country} scenario={scenario} hold />
      {pending ? (
        // The economy's panel and the land, wars and blocs below it, at about their height, so the card is its own size from
        // the first picture and nothing below it moves when the figures come.
        <div className="flex flex-col gap-4" aria-hidden>
          <div className="h-[414px] animate-pulse rounded-xl bg-page motion-reduce:animate-none lg:h-[359px] xl:h-[414px]" />
          <div className="grid grid-cols-1 gap-3">
            <div className="h-9 animate-pulse rounded-xl bg-page motion-reduce:animate-none" />
            <div className="h-9 animate-pulse rounded-xl bg-page motion-reduce:animate-none" />
            <div className="h-[150px] animate-pulse rounded-xl bg-page motion-reduce:animate-none xl:h-[168px]" />
          </div>
        </div>
      ) : (
        <>
          {economy}
          <div className="grid grid-cols-1 gap-3 text-sm">
            <CountryLand country={country} regionCount={regionCount} population={population} />
            <CountryWars country={country} wars={wars} countries={countries} />
            <CountryBlocs country={country} alliances={alliances} />
          </div>
        </>
      )}
    </div>
  );
}
