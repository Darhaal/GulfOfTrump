"use client";

import { useMemo } from "react";
import { personName, rulersOf } from "@/engine/people";
import { getScenario } from "@/engine/scenarios";
import type { CountryState, ScenarioId } from "@/engine/types";
import { useI18n } from "@/i18n/useI18n";
import { usePeopleReady } from "@/lib/people";
import Portrait, { ARCH } from "./Portrait";

/**
 * The portraits of the people a country's leader line names, the one who
 * leads first. A country fresh from the scenario (the pick screen) has its
 * line read here, once the people data is in: the pick page loads it after
 * its map, and this row never asks for it, so the row stays empty until then.
 * A game's countries come with their rulers read.
 */
export default function RulersRow({ country, scenario, hold }: { country: CountryState; scenario: ScenarioId; hold?: boolean }) {
  const { text, locale } = useI18n();
  const ready = usePeopleReady();
  // `ready` is read here, not only listed: read before the people arrive, the line would give placeholder silhouettes.
  const rulers = useMemo(
    () => country.rulers ?? (ready && country.leader ? rulersOf(country.leader, country.tag, Number(getScenario(scenario).startDate.slice(0, 4))) : null),
    [country.rulers, ready, country.leader, country.tag, scenario],
  );
  // `hold`, where the page loads the people itself (the pick page): until they come, the first portrait's place, so the
  // card does not jump when they arrive. Elsewhere a row with no people stays empty, as nothing would fill it.
  if (hold && !ready && !country.rulers && country.leader)
    return (
      <div className="mt-2 flex items-end gap-3" aria-hidden>
        <div className="flex w-24 flex-col items-center gap-1">
          <span className={`h-[120px] w-24 animate-pulse bg-line motion-reduce:animate-none ${ARCH}`} />
          <span className="relative w-16 text-2xs">
            <span className="invisible">–</span>
            <span className="absolute inset-0 my-auto h-2.5 animate-pulse rounded bg-line motion-reduce:animate-none" />
          </span>
        </div>
      </div>
    );
  if (!rulers?.people.length) return null;
  const order = [rulers.people[rulers.lead], ...rulers.people.filter((_, i) => i !== rulers.lead)].filter(Boolean).slice(0, 3);
  return (
    <div className="mt-2 flex flex-wrap items-end gap-3">
      {order.map((p, i) => (
        <figure key={p.id} className={`flex flex-col items-center gap-1 ${i === 0 ? "w-24" : "w-[72px]"}`}>
          <Portrait portrait={p.portrait} gender={p.gender} name={personName(p, locale)} size={i === 0 ? "xl" : "lg"} className={i === 0 ? "ring-1 ring-accent/40 ring-offset-2 ring-offset-page" : ""} />
          <figcaption className="w-full truncate text-center text-2xs font-bold text-muted">{text(personName(p, locale))}</figcaption>
        </figure>
      ))}
    </div>
  );
}
