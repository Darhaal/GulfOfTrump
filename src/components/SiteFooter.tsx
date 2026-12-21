"use client";

import Link from "next/link";
import { CodeXml, Send } from "lucide-react";
import { APP_NAME, APP_VERSION, isDemo, REPO_URL, TELEGRAM_BOT_URL } from "@/constants/app";
// The dates' names only: the scenarios themselves would load twelve worlds into every page.
import { newGamePath, SCENARIO_ORDER, SCENARIO_TITLES } from "@/engine/scenarios/titles";
import { AUTHOR_NAME, AUTHOR_SITE, PUBLISHER } from "@/i18n/author";
import { useLocalePath } from "@/i18n/routeLocale";
import { useI18n } from "@/i18n/useI18n";
import DownloadButton from "./DownloadButton";
import LanguageLinks from "./LanguageLinks";
import SupportBanner from "./ui/SupportBanner";
import SupportLink from "./ui/SupportLink";
import { ui } from "./ui/classes";

/**
 * The footer of every public page: the twelve dates (where the page has no
 * list of its own), the downloads, how to play, the AI game master, the
 * questions, About, Privacy, the roadmap, the updates, the press kit, the page in its other languages, the
 * downloads, the code, the author's Telegram bot (while TELEGRAM_BOT_URL is set) and – once SUPPORT_URL is set – the author's support page, a plain link like the rest. The credits name the
 * author (his site) and the publisher (its site), as the Store listing does. Search engines follow it from any page to all the
 * others, so no page is a dead end. Above it the support card (SupportBanner), unless the page shows its own (`support`);
 * in the app its cross hides it for the session.
 */
export default function SiteFooter({ dates = true, support = true, className = "" }: { dates?: boolean; support?: boolean; className?: string }) {
  const { t, text, locale } = useI18n();
  const localized = useLocalePath();
  return (
    <div className={className}>
      {support && <SupportBanner place="page" dismissible={!isDemo()} className="mb-8" />}
      <footer className="border-t border-line pt-6 text-xs font-medium text-muted">
        {dates && (
          <nav aria-label={t("footer.dates")} className="mb-5">
            <Link href={localized("/dates")} className={`${ui.label} mb-2 inline-block hover:text-accent`}>
              {t("footer.dates")}
            </Link>
            {/* Each link a 24 px target, for a finger. */}
            <ul className="flex flex-wrap gap-x-4">
              {SCENARIO_ORDER.map((id) => (
                <li key={id}>
                  <Link href={localized(newGamePath(id))} className="inline-block py-1 hover:text-accent">
                    <span className="font-bold tabular-nums text-ink">{id}</span> {text(SCENARIO_TITLES[id])}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span>
            {APP_NAME} {t("app.stage")} {APP_VERSION} · AGPL-3.0 ·{" "}
            <a href={AUTHOR_SITE} target="_blank" rel="noopener" className="whitespace-nowrap font-bold text-ink hover:text-accent">
              {t("home.madeBy", { name: AUTHOR_NAME[locale] })}
            </a>
            {" · "}
            <a href={PUBLISHER.href} target="_blank" rel="noopener" className="whitespace-nowrap font-bold text-ink hover:text-accent">
              {t("footer.publishedBy", { name: PUBLISHER.name })}
            </a>
          </span>
          <span className="flex flex-wrap items-center gap-4">
            <DownloadButton variant="link" />
            <Link href={localized("/download")} className="hover:text-accent">
              {t("nav.download")}
            </Link>
            <Link href={localized("/how-to-play")} className="hover:text-accent">
              {t("nav.howToPlay")}
            </Link>
            <Link href={localized("/ai-game-master")} className="hover:text-accent">
              {t("nav.aiMaster")}
            </Link>
            <Link href={localized("/faq")} className="hover:text-accent">
              {t("nav.faq")}
            </Link>
            <Link href={localized("/about")} className="hover:text-accent">
              {t("nav.about")}
            </Link>
            <Link href={localized("/privacy")} className="hover:text-accent">
              {t("nav.privacy")}
            </Link>
            <Link href={localized("/roadmap")} className="hover:text-accent">
              {t("nav.roadmap")}
            </Link>
            <Link href={localized("/updates")} className="hover:text-accent">
              {t("nav.updates")}
            </Link>
            <Link href={localized("/press")} className="hover:text-accent">
              {t("nav.press")}
            </Link>
            <LanguageLinks />
            <a href={REPO_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-accent">
              <CodeXml className="h-4 w-4" />
              GitHub
            </a>
            {TELEGRAM_BOT_URL && (
              <a href={TELEGRAM_BOT_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-accent">
                <Send className="h-4 w-4" />
                {t("nav.telegram")}
              </a>
            )}
            <SupportLink place="footer" plain />
          </span>
        </div>
      </footer>
    </div>
  );
}
