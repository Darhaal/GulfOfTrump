"use client";

import { markOf, SCAR, scarOf } from "@/engine/generations";
import type { GameState, Generation } from "@/engine/types";
import type { MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/useI18n";

/** Marks fainter than this are not shown. */
const SHOWN = 0.03;

/** The generations that matter today: history's and the game's, with their mark on the date. */
export function shownGenerations(state: GameState, generations: Generation[]): { g: Generation; mark: number }[] {
  return generations.map((g) => ({ g, mark: markOf(g, state.date) })).filter((x) => x.mark >= SHOWN);
}

/**
 * The generations the player's country's wars have shaped (engine/generations.ts):
 * each war with its years, how it ended, its dead and the land lost, the mark
 * it leaves today as a bar, and how much more a new war's losses weigh.
 */
export default function WarGenerations({ state, rows }: { state: GameState; rows: { g: Generation; mark: number }[] }) {
  const { t, text } = useI18n();
  const country = (tag: string) => text(state.countries[tag]?.name ?? tag);
  const scar = Math.round(SCAR * scarOf(state, state.player) * 100);
  return (
    <div className="grid gap-2">
      <p className="text-2xs font-medium leading-snug text-muted">{t("generations.legend")}</p>
      {rows.map(({ g, mark }, i) => {
        const foes = g.ceded ? (g.foes ?? []).filter((f) => state.countries[f]).map(country) : [];
        return (
          <div key={i} className="grid gap-1 rounded-lg border border-line sheet p-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="min-w-0 text-xs font-black text-ink">{text(g.war)}</span>
              <span className="shrink-0 text-2xs font-black tabular-nums text-muted">
                {g.from.slice(0, 4)}–{g.to.slice(0, 4)}
              </span>
            </div>
            <span className="text-2xs font-bold leading-snug text-muted">
              {[t(`generations.${g.outcome}` as MessageKey), t("generations.dead", { n: g.dead }), foes.length ? t("generations.ceded", { foes: foes.join(", ") }) : ""].filter(Boolean).join(" · ")}
            </span>
            <div className="flex items-center gap-2">
              <div className="flex h-1.5 flex-1 overflow-hidden rounded-full bg-divider">
                <div className="h-full bg-ink" style={{ width: `${Math.round(mark * 100)}%` }} />
              </div>
              <span className="shrink-0 text-2xs font-black tabular-nums text-muted">{t("generations.mark", { n: Math.round(mark * 100) })}</span>
            </div>
          </div>
        );
      })}
      {scar > 0 && <p className="text-2xs font-bold text-muted">{t("generations.scar", { n: scar })}</p>}
    </div>
  );
}
