"use client";

import { TextTip } from "@/components/ui/Term";
import { formatMonth } from "@/engine/calendar";
import type { Estimate } from "@/engine/fog";
import type { MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/useI18n";

/**
 * What an intelligence report behind a foreign figure is worth
 * (engine/intel.ts): confirmed by two sources, one source, or stale – and on
 * hover, when it was learned and from where. Nothing where no report stands
 * behind the figure.
 */
export default function ReportMark({ e }: { e?: Estimate }) {
  const { t, locale } = useI18n();
  if (!e?.report) return null;
  const { kind, at, sources } = e.report;
  const label = t(`fog.report.${kind}` as MessageKey);
  const hint = t(`fog.report.hint.${kind}` as MessageKey, { date: formatMonth(at, locale), sources: sources.map((s) => t(`fog.source.${s}` as MessageKey)).join(", ") });
  return (
    <TextTip text={hint} label={label} className="ml-1.5 cursor-help text-2xs font-bold uppercase tracking-wider text-muted">
      {label}
    </TextTip>
  );
}
