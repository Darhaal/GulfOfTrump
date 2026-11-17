"use client";

import { ui } from "@/components/ui/classes";
import { siteFacts } from "@/lib/facts";
import { useI18n } from "@/i18n/useI18n";

/** The game's facts in a few lines (lib/facts.ts), the same words as llms.txt and the structured data. */
export default function FactsCard({ className = "" }: { className?: string }) {
  const { locale, t } = useI18n();
  return (
    <section className={`${ui.card} p-5 md:p-6 ${className}`}>
      <h2 className={`${ui.label} mb-3`}>{t("facts.title")}</h2>
      <dl className="grid gap-x-6 gap-y-2.5 sm:grid-cols-[max-content_1fr]">
        {siteFacts(locale).map((f) => (
          <div key={f.id} className="contents">
            <dt className="text-xs font-black uppercase tracking-wider text-muted sm:pt-0.5">{f.label}</dt>
            <dd className="-mt-2 text-sm font-medium leading-relaxed text-ink sm:mt-0">{f.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
