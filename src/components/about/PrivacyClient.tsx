"use client";

import { Flag } from "lucide-react";
import AppHeader from "@/components/AppHeader";
import SiteFooter from "@/components/SiteFooter";
import { ui } from "@/components/ui/classes";
import { APP_NAME, CONTENT_REPORT_URL } from "@/constants/app";
import type { Locale } from "@/engine/types";
import { PRIVACY, type PrivacyContent } from "@/i18n/privacy";
import { useLocalePath } from "@/i18n/routeLocale";
import { useI18n } from "@/i18n/useI18n";

/**
 * The privacy policy: what the game sends where, and how to report the AI's text; `embedded` is the menu's help panel,
 * without a header or footer. `content` is another page of the same shape (the Telegram bot's), which has no AI text to report.
 */
export default function PrivacyClient({ embedded = false, content }: { embedded?: boolean; content?: Record<Locale, PrivacyContent> }) {
  const { locale, t } = useI18n();
  const localized = useLocalePath();
  const p = (content ?? PRIVACY)[locale];

  return (
    <div className={embedded ? "" : "min-h-screen"}>
      {!embedded && <AppHeader back={localized("/")} title={p.title} subtitle={APP_NAME} />}
      <main className={embedded ? "grid gap-4" : "mx-auto grid max-w-3xl gap-4 px-4 py-8"}>
        <section className="pb-2">
          <h1 className={`font-black leading-none text-ink ${embedded ? "text-[28px] tracking-[-0.04em] md:text-[34px]" : "text-3xl md:text-4xl tracking-tighter"}`}>
            {p.title}
            {!embedded && <span className="text-accent">.</span>}
          </h1>
          <p className="mt-2 text-xs font-medium text-muted">{p.updated}</p>
          <p className="mt-4 text-base font-medium leading-relaxed text-muted">{p.intro}</p>
        </section>

        {p.sections.map((section) => (
          <section key={section.title} className={`${ui.card} p-5 md:p-6`}>
            <h2 className={`${ui.label} mb-3`}>{section.title}</h2>
            <div className="grid gap-2">
              {section.body.map((paragraph) => (
                <p key={paragraph} className="text-sm font-medium leading-relaxed text-ink">
                  {paragraph}
                </p>
              ))}
            </div>
          </section>
        ))}

        {!content && (
          <a href={CONTENT_REPORT_URL} target="_blank" rel="noreferrer" className={`${ui.secondary} w-fit px-4 py-2.5 text-xs`}>
            <Flag className="h-4 w-4" />
            {t("report.ai")}
          </a>
        )}
      </main>
      {!embedded && <SiteFooter className="mx-auto max-w-3xl px-4 pb-10" />}
    </div>
  );
}
