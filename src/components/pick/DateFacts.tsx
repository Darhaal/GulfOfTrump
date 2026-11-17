"use client";

import { useMemo } from "react";
import CountryFlag from "@/components/Flag";
import { ui } from "@/components/ui/classes";
import { yearOf } from "@/engine/calendar";
import { getScenario, startsOf } from "@/engine/scenarios";
import type { ScenarioId, StartVariant } from "@/engine/types";
import { DATE_ORDERS } from "@/i18n/dateOrders";
import type { MessageKey } from "@/i18n/messages";
import { leaderName } from "@/i18n/leaders";
import { useI18n } from "@/i18n/useI18n";
import { historyAfter, nameOn } from "@/lib/dateFacts";
import { plainDate } from "@/lib/faq";

/**
 * A start's day in facts, under its briefing: who leads the date's main
 * countries, the wars under way, what history did next, orders a player
 * might give, and the questions a newcomer asks of the date. All from the
 * date's own data, so the page says it before the map has loaded – and a
 * search engine reads it in the page's HTML.
 */
export default function DateFacts({ scenarioId, variant }: { scenarioId: ScenarioId; variant: StartVariant | null }) {
  const { t, text, locale } = useI18n();
  const scenario = getScenario(scenarioId, variant);
  const steps = useMemo(() => historyAfter(scenarioId, variant), [scenarioId, variant]);
  const day = plainDate(scenario.startDate, locale);
  const names = (tags: string[]) =>
    tags
      .map((tag) => nameOn(scenario, tag))
      .filter((name) => name !== undefined)
      .map((name) => text(name))
      .join(", ");
  const bloc = (id: string | undefined) => {
    const found = scenario.alliances.find((a) => a.id === id);
    return found ? text(found.name) : "";
  };
  const featured = scenario.featured.filter((tag) => scenario.countries[tag]);
  const orders = DATE_ORDERS[scenarioId].filter((o) => scenario.countries[o.by]);
  const quote = (s: string) => (locale === "en" ? `“${s}”` : `«${s}»`);
  // The questions, each with the date's own facts in it; the starts' one only for a date with a week before.
  const day0 = getScenario(scenarioId);
  const eve = startsOf(scenarioId).includes("eve") ? getScenario(scenarioId, "eve") : null;
  const faq: { id: string; q: string; a: string }[] = [
    { id: "who", q: t("pick.faq.who.q", { date: day }), a: t("pick.faq.who.a", { countries: names(featured), year: yearOf(scenario.startDate) }) },
    { id: "history", q: t("pick.faq.history.q", { date: day }), a: t("pick.faq.history.a") },
    ...(eve
      ? [
          {
            id: "starts",
            q: t("pick.faq.starts.q", { eve: plainDate(eve.startDate, locale), day: plainDate(day0.startDate, locale) }),
            a: t("pick.faq.starts.a", { eve: plainDate(eve.startDate, locale), day: plainDate(day0.startDate, locale), eveTagline: text(eve.tagline), dayTagline: text(day0.tagline) }),
          },
        ]
      : []),
    { id: "orders", q: t("pick.faq.orders.q"), a: t("pick.faq.orders.a") },
  ];

  return (
    <div className={`${ui.card} p-5`}>
      <section aria-labelledby="date-leaders">
        <h2 id="date-leaders" className={`${ui.label} mb-3`}>
          {t("pick.leaders.title", { date: day })}
        </h2>
        <ul className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
          {featured.map((tag) => {
            const c = scenario.countries[tag];
            return (
              <li key={tag} className="flex min-w-0 items-start gap-2.5">
                <CountryFlag tag={tag} scenario={scenario.id} color={c.color} size="sm" className="mt-0.5" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-ink">{text(c.name)}</div>
                  {c.leader && <div className="text-xs font-medium leading-snug text-muted">{leaderName(c.leader, locale)}</div>}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {scenario.wars.length > 0 && (
        <section aria-labelledby="date-wars" className="mt-4 border-t border-divider pt-4">
          <h2 id="date-wars" className={`${ui.label} mb-2`}>
            {t("pick.wars.title", { date: day })}
          </h2>
          <ul className="grid gap-1.5 text-sm font-medium leading-relaxed text-ink">
            {scenario.wars.map((war) => (
              <li key={war.id}>
                <span className="font-bold">{text(war.name)}</span>
                <span className="text-muted">
                  : {names(war.attackers)} – {names(war.defenders)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* One step is no story of what came next. */}
      {steps.length > 1 && (
        <section aria-labelledby="date-next" className="mt-4 border-t border-divider pt-4">
          <h2 id="date-next" className={`${ui.label} mb-2`}>
            {t("pick.next.title")}
          </h2>
          <ol className="grid gap-1.5 text-sm font-medium leading-relaxed text-ink">
            {steps.map((step) => (
              <li key={`${step.date}-${step.kind}-${step.by.join()}`} className="flex gap-3">
                <span className="w-32 shrink-0 whitespace-nowrap pt-px text-xs leading-relaxed tabular-nums text-muted">{plainDate(step.date, locale)}</span>
                <span className="min-w-0">{t(`pick.next.${step.kind}` as MessageKey, { by: names(step.by), other: step.bloc ? bloc(step.bloc) : names(step.other) })}</span>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-xs font-medium text-muted">{t("pick.next.hint")}</p>
        </section>
      )}

      {orders.length > 0 && (
        <section aria-labelledby="date-orders" className="mt-4 border-t border-divider pt-4">
          <h2 id="date-orders" className={`${ui.label} mb-2`}>
            {t("pick.orders.title")}
          </h2>
          <ul className="grid gap-2.5">
            {orders.map((o) => (
              <li key={o.by} className="flex min-w-0 items-start gap-2.5">
                <CountryFlag tag={o.by} scenario={scenario.id} color={scenario.countries[o.by].color} size="sm" className="mt-0.5" />
                <p className="min-w-0 text-sm font-medium leading-relaxed text-ink">
                  <span className="font-bold">{text(scenario.countries[o.by].name)}</span>
                  <span className="text-muted">: </span>
                  {quote(text(o.order))}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="date-faq" className="mt-4 border-t border-divider pt-4">
        <h2 id="date-faq" className={`${ui.label} mb-2`}>
          {t("pick.faq.title")}
        </h2>
        <div className="grid gap-3">
          {faq.map((item) => (
            <div key={item.id}>
              <h3 className="text-sm font-bold text-ink">{item.q}</h3>
              <p className="mt-0.5 text-sm font-medium leading-relaxed text-muted">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
