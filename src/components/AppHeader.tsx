"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Info, Route, Settings } from "lucide-react";
import type { ReactNode } from "react";
import { useI18n } from "@/i18n/useI18n";
import { useLocalePath } from "@/i18n/routeLocale";
import { isLocalizedPage, splitLocale } from "@/lib/localePath";
import { DOWNLOAD_URL, isDemo } from "@/constants/app";
import { usePreference } from "@/lib/preferences";
import AiStatusChip from "./AiStatusChip";
import AppDialogs, { openAppDialog } from "./AppDialogs";
import DownloadButton from "./DownloadButton";
import QuitButton from "./QuitButton";
import SiteHeader from "./site/SiteHeader";
import SupportLink from "./ui/SupportLink";
import UpdateToast from "./UpdateToast";
import { ui } from "./ui/classes";

interface AppHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: string;
  /** Back as an action rather than an address: the app menu's date choice goes back to the menu on the same page. */
  onBack?: () => void;
  actions?: ReactNode;
  /** Buttons at the right end, after settings: the game's flag for reporting the game master's text. */
  trailing?: ReactNode;
  /** The demo strip's words on this screen instead of the general ones: a played game says which turns were written for it (lib/played.ts). */
  demoNote?: string;
}

/** The header of every screen, sticky but on the public site, where it scrolls away with the page: back button, title, actions, AI status, the roadmap (on the site's pages), about and settings (as popups). */
export default function AppHeader({ title, subtitle, back, onBack, actions, trailing, demoNote }: AppHeaderProps) {
  const { t } = useI18n();
  const [demoChosen] = usePreference("demo");
  const localized = useLocalePath();
  // The site's own pages lead to the roadmap; a game, the settings and sign-in keep their header to themselves.
  const page = splitLocale(usePathname() ?? "/").path;
  const roadmap = isLocalizedPage(page);
  // A game keeps its header to the game: the support link is everywhere else, never during a turn.
  const game = page === "/play" || page.startsWith("/play/");
  // The public site's own pages wear its two-floor header (docs/site-redesign-plan.md, decision 2); a game and the
  // screens that start one (/new/…) keep this one, with its demo strip.
  if (isDemo() && ((roadmap && !page.startsWith("/new/")) || page === "/settings")) return <SiteHeader />;
  return (
    <header className={`${isDemo() && !game ? "relative" : "sticky top-0"} z-30 w-full sheet border-b border-line shadow-sm`}>
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-3 px-4">
        {back && (
          // The word in text, not only an aria-label: search engines read a link by its text.
          <Link href={back} className={ui.iconButton} title={t("nav.back")}>
            <ArrowLeft className="h-5 w-5 text-muted group-hover:text-accent" aria-hidden />
            <span className="sr-only">{t("nav.back")}</span>
          </Link>
        )}
        {!back && onBack && (
          <button type="button" onClick={onBack} className={ui.iconButton} title={t("nav.back")}>
            <ArrowLeft className="h-5 w-5 text-muted group-hover:text-accent" aria-hidden />
            <span className="sr-only">{t("nav.back")}</span>
          </button>
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate text-lg md:text-xl font-bold text-ink tracking-tight leading-none">{title}</div>
          {subtitle && <div className="mt-1 truncate text-xs text-muted font-medium">{subtitle}</div>}
        </div>
        {actions}
        <DownloadButton className="max-sm:hidden" />
        <AiStatusChip />
        {/* Not on a phone, where it would crowd the title: the footer has the link there. */}
        {roadmap && (
          <Link
            href={localized("/roadmap")}
            className={`${ui.iconButton} max-sm:hidden`}
            title={t("nav.roadmap")}
            aria-current={page === "/roadmap" ? "page" : undefined}
          >
            <Route className={`h-5 w-5 group-hover:text-accent ${page === "/roadmap" ? "text-ink" : "text-muted"}`} aria-hidden />
            <span className="sr-only">{t("nav.roadmap")}</span>
          </Link>
        )}
        {/* Not on a phone either, beside the title: the front page's line and the footer have it there. */}
        {!game && <SupportLink place="header" icon className="max-sm:hidden" />}
        <button type="button" onClick={() => openAppDialog("about")} className={ui.iconButton} aria-label={t("nav.about")} title={t("nav.about")}>
          <Info className="h-5 w-5 text-muted group-hover:text-accent" />
        </button>
        <button type="button" onClick={() => openAppDialog("settings")} className={ui.iconButton} aria-label={t("nav.settings")} title={t("nav.settings")}>
          <Settings className="h-5 w-5 text-muted group-hover:text-accent" />
        </button>
        {trailing}
        <QuitButton />
      </div>
      <UpdateToast />
      {/* data-nosnippet: the first words of every page in the HTML, never a search result's snippet. */}
      {isDemo() && (
        <div data-nosnippet className="border-t border-line bg-accent/10 px-4 py-1.5 text-center text-2xs font-bold text-ink">
          {demoNote ?? t("demo.banner")}{" "}
          <a href={DOWNLOAD_URL} target="_blank" rel="noreferrer" className="whitespace-nowrap text-accent underline-offset-2 hover:underline">
            {t("download.windows")}
          </a>
        </div>
      )}
      {/* The player chose the offline demo in this app (lib/gameMaster.ts). */}
      {!isDemo() && demoChosen === "1" && (
        <div className="border-t border-line bg-accent/10 px-4 py-1.5 text-center text-2xs font-bold text-ink">
          {demoNote ?? t("demo.local")}{" "}
          <button type="button" onClick={() => openAppDialog("settings")} className="whitespace-nowrap text-accent underline-offset-2 hover:underline">
            {t("demo.signIn")}
          </button>
        </div>
      )}
      <AppDialogs />
    </header>
  );
}
