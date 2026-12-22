"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Download, Menu, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import AppDialogs from "@/components/AppDialogs";
import { LanguageMenu } from "@/components/LanguageLinks";
import PhoneHandoff from "@/components/PhoneHandoff";
import SupportLink from "@/components/ui/SupportLink";
import { ui } from "@/components/ui/classes";
import { APP_NAME, DOWNLOAD_URL } from "@/constants/app";
import type { MessageKey } from "@/i18n/messages";
import { useLocalePath } from "@/i18n/routeLocale";
import { useI18n } from "@/i18n/useI18n";
import { splitLocale } from "@/lib/localePath";

/** The tabs of the lower floor, and the pages each one stands for. */
const TABS: { key: MessageKey; href: string; current: (path: string) => boolean }[] = [
  { key: "site.tab.home", href: "/", current: (p) => p === "/" },
  { key: "site.tab.demo", href: "/new/2022/tutorial", current: () => false },
  { key: "site.tab.dates", href: "/dates", current: (p) => p === "/dates" },
  { key: "site.tab.how", href: "/how-to-play", current: (p) => p === "/how-to-play" },
  // The roadmap is reached from the updates, so it is under their tab.
  { key: "site.tab.updates", href: "/updates", current: (p) => p.startsWith("/updates") || p === "/roadmap" },
  { key: "site.tab.faq", href: "/faq", current: (p) => p === "/faq" },
];

/** The ☰ menu's pages, in the plan's order; language and support follow them. */
const MENU: { key: MessageKey; href: string }[] = [
  { key: "nav.about", href: "/about" },
  { key: "nav.settings", href: "/settings" },
  { key: "nav.roadmap", href: "/roadmap" },
  { key: "nav.press", href: "/press" },
  { key: "nav.aiMaster", href: "/ai-game-master" },
  { key: "nav.privacy", href: "/privacy" },
];

/**
 * The header of the site's pages (docs/site-redesign-plan.md, decision 2), in
 * two floors. Above: the mark and the name, Download – on a phone, the way to
 * send the link to a computer – and the ☰ menu. Below: the tabs, the current
 * one underlined, scrolling sideways on a narrow screen. It scrolls away with
 * the page (owner, 21 December 2026). A game and the
 * screens that start one keep their own header (AppHeader).
 */
export default function SiteHeader() {
  const { t } = useI18n();
  const localized = useLocalePath();
  const path = splitLocale(usePathname() ?? "/").path;
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const wrap = useRef<HTMLDivElement>(null);

  // The menu closes on a click outside it, on Escape, and when a page opens.
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const [shownFor, setShownFor] = useState(path);
  if (shownFor !== path) {
    setShownFor(path);
    setOpen(false);
  }

  return (
    <header className="relative z-30 w-full sheet border-b border-line shadow-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 md:h-16 md:gap-3">
        <Link href={localized("/")} className="flex min-w-0 flex-1 items-center gap-2 text-lg font-black tracking-tight text-ink md:text-xl">
          <Image src="/brand/emblem.webp" alt="" width={28} height={28} unoptimized className="h-7 w-7 shrink-0" />
          <span className="truncate">{APP_NAME}</span>
        </Link>
        <a href={DOWNLOAD_URL} target="_blank" rel="noreferrer" className={`${ui.primary} px-4 py-2.5 text-xs pointer-coarse:hidden`}>
          <Download className="h-4 w-4" />
          {t("site.download")}
        </a>
        <PhoneHandoff variant="button" />
        <div ref={wrap} className="relative">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={t(open ? "site.menu.close" : "site.menu")}
            title={t("site.menu")}
            className={ui.iconButton}
          >
            {open ? <X className="h-5 w-5 text-ink" /> : <Menu className="h-5 w-5 text-muted group-hover:text-accent" />}
          </button>
          {open && (
            <nav
              id={menuId}
              aria-label={t("site.menu")}
              className={`${ui.card} absolute right-0 top-full z-40 mt-2 w-64 max-w-[calc(100vw-2rem)] p-2 shadow-xl shadow-shade/15 animate-in fade-in slide-in-from-top-1 duration-150`}
            >
              <ul className="flex flex-col">
                {MENU.map(({ key, href }) => (
                  <li key={href}>
                    <Link
                      href={localized(href)}
                      aria-current={path === href ? "page" : undefined}
                      className={`block rounded-xl px-3 py-2.5 text-sm font-bold transition-colors hover:bg-divider/60 ${path === href ? "text-ink" : "text-muted hover:text-ink"}`}
                    >
                      {t(key)}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-1 border-t border-divider py-1">
                <LanguageMenu label="site.menu.language" />
              </div>
              <div className="border-t border-divider px-1 pt-2">
                <SupportLink place="header" plain className="w-full rounded-xl px-2 py-2 text-sm font-bold text-muted" />
              </div>
            </nav>
          )}
        </div>
      </div>
      <nav aria-label={t("site.tabs")} className="mx-auto max-w-6xl px-2 md:px-3">
        <ul className="-mb-px flex gap-1 overflow-x-auto [scrollbar-width:none] max-md:pr-8 max-md:[mask-image:linear-gradient(to_right,black_85%,transparent)] [&::-webkit-scrollbar]:hidden">
          {TABS.map(({ key, href, current }) => {
            const on = current(path);
            return (
              <li key={href} className="shrink-0">
                <Link
                  href={localized(href)}
                  aria-current={on ? "page" : undefined}
                  className={`block border-b-2 px-2.5 py-2.5 text-sm font-bold whitespace-nowrap transition-colors md:px-3 ${
                    on ? "border-ink text-ink" : "border-transparent text-muted hover:border-line hover:text-ink"
                  }`}
                >
                  {t(key)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <AppDialogs />
    </header>
  );
}
