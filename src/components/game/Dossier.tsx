"use client";

import { FileSearch } from "lucide-react";
import type { ReactNode } from "react";
import { ui } from "@/components/ui/classes";
import { dossierOf, type DossierFear } from "@/engine/dossier";
import type { KnowledgeLevel } from "@/engine/fog";
import type { Alliance, CountryState, War } from "@/engine/types";
import { useI18n } from "@/i18n/useI18n";

/**
 * The intelligence file on a foreign leader, beside their portrait (engine/dossier.ts): how much they risk, whom they
 * lean on, what they fear and how firm their seat is – as sure as the player's intelligence on the country.
 */
export default function Dossier({
  country,
  level,
  player,
  alliances,
  wars,
  coupRisk,
  countries,
}: {
  country: CountryState;
  level: KnowledgeLevel;
  player: string;
  alliances: Alliance[];
  wars: War[];
  coupRisk?: number;
  countries: Record<string, CountryState>;
}) {
  const { t, text } = useI18n();
  const file = dossierOf(country, level, { player, alliances, wars, coupRisk });
  if (!file) return null;
  const name = (tag: string) => text(countries[tag]?.name ?? tag);
  const fear = (f: DossierFear) => (f.kind === "power" ? name(f.tag) : t(`dossier.fear.${f.kind}`));
  const temper = t(`dossier.temper.${file.temper}`);
  const rows: [string, ReactNode][] = [
    [t("dossier.risk"), level === "poor" ? t("dossier.rumour", { x: temper }) : temper],
    [t("dossier.pillar"), t(`dossier.pillar.${file.pillar}`)],
    ...(file.patron ? [[t("dossier.patron"), name(file.patron)] as [string, ReactNode]] : []),
    [t("dossier.fears"), file.fears === null ? t("dossier.unknown") : file.fears.length ? file.fears.map(fear).join(", ") : t("dossier.fears.none")],
    [t("dossier.seat"), file.seat ? t(`dossier.seat.${file.seat}`) : t("dossier.unknown")],
    ...(file.since ? [[t("dossier.since"), t("dossier.since.year", { year: file.since })] as [string, ReactNode]] : []),
  ];
  return (
    <div className="grid gap-2 rounded-xl border border-line p-3">
      <div className={`${ui.label} flex items-center gap-1.5`}>
        <FileSearch className="h-3.5 w-3.5" aria-hidden />
        {t("dossier.title")}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="font-bold text-muted">{label}</dt>
            <dd className="font-bold text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-2xs font-medium italic text-muted">{t(`dossier.note.${level === "full" ? "good" : level}`)}</p>
    </div>
  );
}
