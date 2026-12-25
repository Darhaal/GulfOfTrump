"use client";

import { ArrowUp, Compass, Plus, X } from "lucide-react";
import { useState } from "react";
import Dialog from "@/components/ui/Dialog";
import { ui } from "@/components/ui/classes";
import type { ForeignView } from "@/engine/fog";
import { countryName } from "@/engine/names";
import { MAX_STRATEGIES, priceOf, type StrategyChoice } from "@/engine/strategy";
import { labelOf, NATURE, STAGES, standingOf, tensions } from "@/engine/strategyRules";
import type { CountryState, Strategy } from "@/engine/types";
import type { MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/useI18n";
import { useTurnLock } from "./turnLock";

/** The player's own strategies are the player's to change: what it may take up, and the three things it can do with one it holds. */
export interface OwnStrategies {
  /** Today, for what giving one up costs. */
  date: string;
  /** What it may take up: worked out when the list is opened, not on every drawing of the card (engine/strategy.ts walks the map for it). */
  choices: () => StrategyChoice[];
  onAdopt: (choice: StrategyChoice) => void;
  onAbandon: (index: number) => void;
  onPromote: (index: number) => void;
}

/** How many of the latest decisions a card shows under a strategy. */
const STEPS_SHOWN = 3;

/**
 * What the country is after for decades, whoever governs it
 * (engine/strategy.ts), in the order of what it will pay most for: each
 * with its place, how it stands – a line by how it holds, a goal by the way
 * gone, a project by its stage – what it pulls against, and the last things
 * its government did for it. Of another country it is known as well as the
 * country is: where intelligence knows little of it, only that it is not
 * known. On the player's own country, the government takes one up, puts one
 * first or gives one up – and is told what that costs before it does.
 */
export default function StrategiesBlock({ strategies, countries, view, own }: { strategies: Strategy[]; countries?: Record<string, CountryState>; view?: ForeignView; own?: OwnStrategies }) {
  const { t, text } = useI18n();
  const locked = useTurnLock();
  const [adding, setAdding] = useState(false);
  const [leaving, setLeaving] = useState<number | null>(null);
  const name = (tag: string) => text(countries?.[tag]?.name ?? countryName(tag) ?? tag);
  const what = (s: Pick<Strategy, "kind" | "target">) => t(`strategy.${s.kind}` as MessageKey, { target: s.target ? name(s.target) : "" });
  const hidden = view?.knowledge.level === "poor";
  const pulls = tensions(strategies);
  const full = strategies.length >= MAX_STRATEGIES;
  const going = leaving !== null ? strategies[leaving] : undefined;
  const price = going && own && leaving !== null ? priceOf(going, leaving, own.date) : null;

  const standing = (s: Strategy) => {
    const stages = STAGES[s.kind];
    if (stages && s.stage !== undefined) {
      return (
        <div className="flex flex-col gap-1">
          <div className="flex gap-1" aria-hidden>
            {stages.map((id, i) => (
              <span key={id} className={`h-1.5 flex-1 rounded-full ${i < s.stage! ? "bg-ink" : i === s.stage ? "bg-ink/40" : "bg-divider"}`} />
            ))}
          </div>
          <span className="text-2xs font-bold text-muted">{t("strategy.stage", { n: s.stage + 1, of: stages.length, name: t(`strategy.stage.${stages[s.stage]}` as MessageKey) })}</span>
        </div>
      );
    }
    if (NATURE[s.kind] === "standing") {
      const how = standingOf(s.progress);
      const lit = how === "held" ? 3 : how === "threatened" ? 2 : 1;
      return (
        <div className="flex items-center gap-2">
          <div className="flex w-16 shrink-0 gap-1" aria-hidden>
            {[0, 1, 2].map((i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i < lit ? (how === "failing" ? "bg-war" : "bg-ink") : "bg-divider"}`} />
            ))}
          </div>
          <span className={`text-2xs font-bold ${how === "failing" ? "text-war" : "text-muted"}`}>{t(`strategy.standing.${how}` as MessageKey)}</span>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-divider" aria-hidden>
          <div className="h-full rounded-full bg-ink" style={{ width: `${Math.max(2, Math.min(100, s.progress))}%` }} />
        </div>
        <span className="shrink-0 text-2xs font-black tabular-nums text-muted">{t("strategy.percent", { n: s.progress })}</span>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl bg-page p-3" data-tour="strategies">
      <div className={`${ui.label} flex items-center gap-1.5`}>
        <Compass className="h-3.5 w-3.5" />
        {t("strategy.title")}
      </div>
      {hidden ? (
        <p className="text-xs font-medium text-muted">{t("fog.noInfo")}</p>
      ) : (
        <>
          {strategies.length === 0 && <p className="text-xs font-medium text-muted">{t("strategy.none")}</p>}
          <ul className="flex flex-col gap-3.5">
            {strategies.map((s, i) => {
              const steps = (s.steps ?? []).slice(-STEPS_SHOWN);
              // Each pull is said once, under the one that stands lower and gives way.
              const against = pulls.filter((p) => p.b === i);
              return (
                <li key={`${s.kind}:${s.target ?? ""}`} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className={ui.label}>{t(`strategy.label.${labelOf(strategies, i)}` as MessageKey)}</span>
                    <span className="shrink-0 text-2xs font-bold tabular-nums text-muted">{s.how === "start" ? t("strategy.since.start") : t("strategy.since", { year: s.since.slice(0, 4) })}</span>
                  </div>
                  <div className="text-xs font-bold leading-snug text-ink">{what(s)}</div>
                  {standing(s)}
                  {s.guard && <p className="text-2xs font-medium text-muted">{t("strategy.guard", { country: name(s.guard) })}</p>}
                  {against.map((p) => (
                    <p key={`${p.a}-${p.b}`} className="text-2xs font-medium text-muted">
                      {t(`strategy.tension.${p.over}` as MessageKey, { what: what(strategies[p.a]) })}
                    </p>
                  ))}
                  {steps.length > 0 && (
                    <p className="text-2xs font-medium leading-relaxed text-muted">
                      {steps.map((x) => `${x.date.slice(0, 4)} – ${t(`strategy.step.${x.act}` as MessageKey, { n: x.n ?? "", with: x.with ? name(x.with) : "" })}`).join(" · ")}
                    </p>
                  )}
                  {own && (
                    <div className="flex flex-wrap gap-1.5">
                      {i > 0 && (
                        <button type="button" disabled={locked} onClick={() => own.onPromote(i)} className={`${ui.secondary} px-2.5 py-1.5 text-2xs`}>
                          <ArrowUp className="h-3 w-3" />
                          {t("strategy.promote")}
                        </button>
                      )}
                      <button type="button" disabled={locked} onClick={() => setLeaving(i)} className={`${ui.secondary} px-2.5 py-1.5 text-2xs`}>
                        <X className="h-3 w-3" />
                        {t("strategy.abandon")}
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {own &&
            (full ? (
              <p className="text-2xs font-medium leading-relaxed text-muted">{t("strategy.adopt.full")}</p>
            ) : (
              <button type="button" disabled={locked} onClick={() => setAdding(true)} className={`${ui.secondary} w-full px-3 py-2 text-xs`}>
                <Plus className="h-3.5 w-3.5" />
                {t("strategy.adopt")}
              </button>
            ))}
        </>
      )}
      {own && (
        <Dialog open={adding && !full && !locked} onClose={() => setAdding(false)} title={t("strategy.adopt.title")}>
          <div className="flex flex-col gap-3">
            <p className="text-sm font-medium leading-relaxed text-muted">{t("strategy.adopt.hint")}</p>
            <ul className="flex flex-col gap-1.5">
              {(adding && !full ? own.choices() : []).map((c) => (
                <li key={`${c.kind}:${c.target ?? ""}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setAdding(false);
                      own.onAdopt(c);
                    }}
                    className={`${ui.secondary} w-full justify-start px-3 py-2.5 text-left text-sm`}
                  >
                    {what(c)}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </Dialog>
      )}
      {own && (
        <Dialog
          open={Boolean(going) && !locked}
          onClose={() => setLeaving(null)}
          title={t("strategy.abandon.title")}
          footer={
            <div className="flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={() => setLeaving(null)} className={`${ui.secondary} w-full py-3 text-sm`}>
                {t("game.cancel")}
              </button>
              <button
                type="button"
                onClick={() => {
                  const index = leaving;
                  setLeaving(null);
                  if (index !== null) own.onAbandon(index);
                }}
                className={`${ui.primary} w-full py-3 text-sm`}
              >
                {t("strategy.abandon")}
              </button>
            </div>
          }
        >
          {going && price && (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-bold text-ink">{what(going)}</p>
              <p className="text-sm font-medium leading-relaxed text-ink">
                {price.support || price.stability
                  ? t(going.how === "start" ? "strategy.abandon.price.start" : "strategy.abandon.price", { year: going.since.slice(0, 4), unrest: -price.support, elites: -price.stability })
                  : t("strategy.abandon.free")}
              </p>
            </div>
          )}
        </Dialog>
      )}
    </div>
  );
}
