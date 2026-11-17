"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ui } from "@/components/ui/classes";
import { useLocalePath } from "@/i18n/routeLocale";
import { useI18n } from "@/i18n/useI18n";
import { useAnalyticsId, useAsksConsent } from "@/lib/analytics";
import { useTelemetry } from "@/lib/telemetry";

/**
 * The demo website's word on Google Analytics (lib/analytics.ts), once, at
 * the foot of its public pages: where no yes is needed first, that visits
 * are counted, with a button to turn it off; where one is, the question.
 * Either answer is kept, and Settings changes it later. Never over a game,
 * where the map's controls sit at the bottom.
 */
export default function AnalyticsNotice() {
  const { t } = useI18n();
  const pathname = usePathname();
  const localized = useLocalePath();
  const id = useAnalyticsId();
  const asks = useAsksConsent();
  const { consent, setConsent } = useTelemetry();
  const inGame = /^\/(?:(?:ru|uk|en)\/)?(?:play|auth)(?:\/|$)/.test(pathname);
  if (!id || consent !== "unasked" || inGame) return null;

  return (
    <div role="region" aria-label={t("analytics.notice.label")} className="fixed inset-x-0 bottom-0 z-40 px-4 pb-4 pointer-events-none">
      <div className={`${ui.card} pointer-events-auto mx-auto flex max-w-2xl flex-col gap-3 p-4 shadow-lg sm:flex-row sm:items-center`}>
        <p className="min-w-0 flex-1 text-xs font-medium leading-relaxed text-ink">
          {t(asks ? "analytics.notice.ask" : "analytics.notice.auto")}{" "}
          <Link href={localized("/privacy")} className="font-bold text-ink underline underline-offset-2 hover:text-accent">
            {t("analytics.notice.more")}
          </Link>
        </p>
        <div className="grid shrink-0 grid-cols-2 gap-2">
          <button type="button" onClick={() => setConsent(false)} className={`${ui.secondary} px-4 py-2 text-xs`}>
            {t(asks ? "analytics.notice.no" : "analytics.notice.off")}
          </button>
          <button type="button" onClick={() => setConsent(true)} className={`${ui.secondary} px-4 py-2 text-xs`}>
            {t(asks ? "analytics.notice.yes" : "analytics.notice.ok")}
          </button>
        </div>
      </div>
    </div>
  );
}
