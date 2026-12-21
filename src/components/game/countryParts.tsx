"use client";

import { Building2, Handshake, Swords, Users, type LucideIcon } from "lucide-react";
import Flag from "@/components/Flag";
import { ui } from "@/components/ui/classes";
import type { Alliance, CountryState, ScenarioId, War } from "@/engine/types";
import { leaderName } from "@/i18n/leaders";
import { useI18n } from "@/i18n/useI18n";
import RulersRow from "./RulersRow";

/**
 * The pieces a country's card is made of, shared by the game's card (CountryDetails) and the pick page's (pick/CountryBrief).
 * They read only the country and the date, none of the game's own rules, so the pick page does not load those with them.
 */

/** Its flag, name and government; "you" on the player's own. */
export function CountryHeader({ country, scenario, isPlayer }: { country: CountryState; scenario: ScenarioId; isPlayer?: boolean }) {
  const { t, text } = useI18n();
  return (
    <div className="flex items-start gap-3">
      <Flag tag={country.tag} scenario={scenario} color={country.color} size="xl" className="mt-0.5" />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-xl font-black leading-tight text-ink">{text(country.name)}</h3>
          {isPlayer && <span className="rounded bg-ink px-1.5 py-0.5 text-2xs font-black uppercase tracking-widest text-on-ink">{t("country.you")}</span>}
        </div>
        {country.government && <div className="mt-0.5 text-xs font-medium text-muted">{text(country.government)}</div>}
      </div>
    </div>
  );
}

/** Its leader with the rulers' portraits; `hold` keeps their room while the people data loads (the pick page). */
export function CountryLeader({ country, scenario, hold }: { country: CountryState; scenario: ScenarioId; hold?: boolean }) {
  const { t, text, locale } = useI18n();
  if (!country.leader) return null;
  return (
    <div className="rounded-xl bg-page p-3">
      <div className={ui.label}>{t("country.leader")}</div>
      <RulersRow country={country} scenario={scenario} hold={hold} />
      <div className="mt-1 text-sm font-bold text-ink">{text(leaderName(country.leader, locale))}</div>
    </div>
  );
}

/** How many provinces it holds and how many people live in them. */
export function CountryLand({ country, regionCount, population }: { country: CountryState; regionCount: number; population?: number }) {
  const { t, people } = useI18n();
  return (
    <>
      <div className="flex items-center justify-between rounded-xl bg-page px-3 py-2">
        <span className="text-xs font-bold text-muted">{t("country.regions")}</span>
        <span className="font-black tabular-nums text-ink">{regionCount || (country.dormant ? "–" : 0)}</span>
      </div>
      {population !== undefined && regionCount > 0 && (
        <div className="flex items-center justify-between rounded-xl bg-page px-3 py-2">
          <span className="text-xs font-bold text-muted">{t("country.population")}</span>
          <span className="font-black tabular-nums text-ink">{people(population)}</span>
        </div>
      )}
      {country.dormant && regionCount === 0 && <p className="text-xs font-medium text-muted">{t("pick.noLand")}</p>}
    </>
  );
}

/** Whom it is at war with. */
export function CountryWars({ country, wars, countries }: { country: CountryState; wars: War[]; countries: Record<string, CountryState> }) {
  const { t, text } = useI18n();
  const enemies = [...new Set(wars.flatMap((w) => (w.attackers.includes(country.tag) ? w.defenders : w.defenders.includes(country.tag) ? w.attackers : [])))];
  return (
    <div>
      <div className={`${ui.label} mb-1.5 flex items-center gap-1.5`}>
        <Swords className="h-3.5 w-3.5" />
        {t("country.wars")}
      </div>
      {enemies.length ? (
        <div className="flex flex-wrap gap-1.5">
          {enemies.map((tag) => (
            <span key={tag} className="rounded-md bg-red-50 px-2 py-1 text-xs font-bold text-red-700">
              {text(countries[tag]?.name ?? tag)}
            </span>
          ))}
        </div>
      ) : (
        <div className="text-xs font-medium text-muted">{t("country.none")}</div>
      )}
    </div>
  );
}

/** The blocs it belongs to: its alliances and pacts, or – with `organisations` – its organisations and trade blocs. */
export function CountryBlocs({ country, alliances, organisations }: { country: CountryState; alliances: Alliance[]; organisations?: boolean }) {
  const { t, text } = useI18n();
  const memberOf = alliances.filter((a) => a.members.includes(country.tag));
  const groups: { key: string; icon: LucideIcon; label: string; blocs: Alliance[] }[] = organisations
    ? [{ key: "organisations", icon: Building2, label: t("country.organisations"), blocs: memberOf.filter((a) => a.kind === "organization" || a.kind === "trade") }]
    : [
        { key: "alliances", icon: Users, label: t("country.alliances"), blocs: memberOf.filter((a) => !a.kind || a.kind === "alliance") },
        { key: "pacts", icon: Handshake, label: t("country.pacts"), blocs: memberOf.filter((a) => a.kind === "pact") },
      ];
  return groups.map(({ key, icon: Icon, label, blocs }) => (
    <div key={key}>
      <div className={`${ui.label} mb-1.5 flex items-center gap-1.5`}>
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      {blocs.length ? (
        <div className="flex flex-wrap gap-1.5">
          {blocs.map((a) => (
            <span key={a.id} className={ui.chip}>
              {text(a.name)}
            </span>
          ))}
        </div>
      ) : (
        <div className="text-xs font-medium text-muted">{t("country.none")}</div>
      )}
    </div>
  ));
}
