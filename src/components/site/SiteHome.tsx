"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Download, Gamepad2, Play, Store } from "lucide-react";
import PhoneHandoff from "@/components/PhoneHandoff";
import SiteFooter from "@/components/SiteFooter";
import SupportBanner from "@/components/ui/SupportBanner";
import { ui } from "@/components/ui/classes";
import { APP_VERSION, DOWNLOAD_URL, ITCH_URL, STORE_URL } from "@/constants/app";
import type { MessageKey } from "@/i18n/messages";
import { useLocalePath } from "@/i18n/routeLocale";
import { useI18n } from "@/i18n/useI18n";
import { screenSrc } from "@/lib/screens";
import HeroReel from "./HeroReel";
import SiteHeader from "./SiteHeader";

/** How it plays, in three steps, each with a frame of the game (public/screens, per language). */
const STEPS: { title: MessageKey; body: MessageKey; screen: string; width: number; height: number }[] = [
  { title: "site.steps.1.title", body: "site.steps.1.body", screen: "orders", width: 1600, height: 1000 },
  { title: "site.steps.2.title", body: "site.steps.2.body", screen: "turn", width: 1600, height: 1000 },
  { title: "site.steps.3.title", body: "site.steps.3.body", screen: "timelapse", width: 996, height: 727 },
];

/** What is inside: three tiles, each opening its part of the tour on How to play. */
const INSIDE: { title: MessageKey; body: MessageKey; screen: string; width: number; height: number; anchor: string }[] = [
  { title: "site.inside.state.title", body: "site.inside.state.body", screen: "cabinet", width: 760, height: 950, anchor: "cabinet" },
  { title: "site.inside.war.title", body: "site.inside.war.body", screen: "army", width: 760, height: 950, anchor: "army" },
  { title: "site.inside.world.title", body: "site.inside.world.body", screen: "diplomacy", width: 1600, height: 1000, anchor: "diplomacy" },
];

/**
 * The public site's main page (docs/site-redesign-plan.md, decision 3), short:
 * the first screen – the paintings and frames of the game under the hook, the
 * line of what the game is, the version and the two ways in, Download and the
 * demo – then how it plays, what is inside, the ways to get the game, the
 * support card and the footer. The dates, the played games, the questions and
 * the tour have their own tabs. The app's lobby is LobbyClient.
 */
export default function SiteHome() {
  const { t, locale } = useI18n();
  const localized = useLocalePath();

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main>
        <HeroReel>
          {/* Tighter on a phone, where all of it stands in the first screen. */}
          <div className={`${ui.card} max-w-xl p-4 shadow-xl shadow-shade/20 md:p-7`}>
            <Link
              href={localized("/updates")}
              className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-2xs font-black uppercase tracking-widest text-muted transition-colors hover:border-accent/35 hover:text-ink"
            >
              <span className="text-ink">
                {t("app.stage")} {APP_VERSION}
              </span>
              <span aria-hidden>·</span>
              {t("site.hero.whatsNew")}
              <ArrowRight className="h-3 w-3" />
            </Link>
            <h1 className="mt-3 text-3xl font-black leading-[1.05] tracking-tighter text-ink md:text-5xl">{t("site.hero.hook")}</h1>
            <p className="mt-2.5 text-sm font-medium leading-snug text-muted md:mt-3 md:text-base md:leading-relaxed">{t("site.hero.definition")}</p>
            <div className="mt-4 flex flex-wrap gap-2 md:mt-5">
              <a href={DOWNLOAD_URL} target="_blank" rel="noreferrer" className={`${ui.primary} px-5 py-3 text-sm pointer-coarse:hidden`}>
                <Download className="h-4 w-4" />
                {t("download.windows")}
              </a>
              <PhoneHandoff variant="button" long className="px-4 py-3 text-xs" />
              <Link href={localized("/new/2022/tutorial")} className={`${ui.secondary} px-5 py-3 text-sm`}>
                <Play className="h-4 w-4" />
                {t("site.hero.demo")}
              </Link>
            </div>
            <p className="mt-2.5 text-xs font-medium leading-snug text-muted md:mt-3 md:leading-relaxed">{t("site.hero.note")}</p>
          </div>
        </HeroReel>

        <div className="mx-auto max-w-6xl px-4 pb-10">
          <section className="mt-12 md:mt-16">
            <h2 className={`${ui.label} mb-4`}>{t("site.steps.title")}</h2>
            <ol className="grid gap-4 md:grid-cols-3">
              {STEPS.map(({ title, body, screen, width, height }, i) => (
                <li key={screen} className={`${ui.card} overflow-hidden`}>
                  <Image
                    src={screenSrc(screen, locale)}
                    alt={t(title)}
                    width={width}
                    height={height}
                    sizes="(min-width: 1152px) 370px, (min-width: 768px) 31vw, calc(100vw - 2rem)"
                    loading="lazy"
                    className="aspect-[16/10] w-full border-b border-line object-cover object-top"
                  />
                  <div className="p-5">
                    <div className="flex items-center gap-2">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-ink text-[11px] font-black tabular-nums text-on-ink">{i + 1}</span>
                      <h3 className="text-base font-black leading-tight text-ink">{t(title)}</h3>
                    </div>
                    <p className="mt-1.5 text-sm font-medium leading-relaxed text-muted">{t(body)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="mt-12">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <h2 className={ui.label}>{t("site.inside.title")}</h2>
              <Link href={localized("/how-to-play")} className="inline-flex items-center gap-1 text-xs font-bold text-muted transition-colors hover:text-ink">
                {t("site.inside.more")}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {INSIDE.map(({ title, body, screen, width, height, anchor }) => (
                <Link key={anchor} href={`${localized("/how-to-play")}#${anchor}`} className={`${ui.row} flex flex-col overflow-hidden`}>
                  <span className="block overflow-hidden border-b border-line">
                    <Image
                      src={screenSrc(screen, locale)}
                      alt=""
                      width={width}
                      height={height}
                      sizes="(min-width: 1152px) 370px, (min-width: 768px) 31vw, calc(100vw - 2rem)"
                      loading="lazy"
                      className="aspect-[4/3] w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </span>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-black leading-tight text-ink">{t(title)}</h3>
                      <ArrowRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
                    </div>
                    <p className="mt-1.5 text-sm font-medium leading-relaxed text-muted">{t(body)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <section className={`${ui.card} mt-12 grid gap-5 p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-8`}>
            <div>
              <h2 className="text-2xl font-black tracking-tight text-ink">{t("site.get.title")}</h2>
              <p className="mt-1.5 max-w-xl text-sm font-medium leading-relaxed text-muted">{t("site.get.body")}</p>
            </div>
            {/* The ways to install, for a computer; a phone gets the way to send itself there. */}
            <div className="flex flex-wrap gap-2 pointer-coarse:hidden">
              <a href={DOWNLOAD_URL} target="_blank" rel="noreferrer" className={`${ui.primary} px-4 py-3 text-xs`}>
                <Download className="h-4 w-4" />
                {t("download.windows")}
              </a>
              <a href={STORE_URL} target="_blank" rel="noreferrer" className={`${ui.secondary} px-4 py-3 text-xs`}>
                <Store className="h-4 w-4" />
                {t("download.storeShort")}
              </a>
              <a href={ITCH_URL} target="_blank" rel="noreferrer" className={`${ui.secondary} px-4 py-3 text-xs`}>
                <Gamepad2 className="h-4 w-4" />
                {t("site.get.itch")}
              </a>
            </div>
            <PhoneHandoff className="md:col-span-2" />
          </section>

          <SupportBanner place="home" dismissible={false} className="mt-12" />
          <SiteFooter support={false} className="mt-12" />
        </div>
      </main>
    </div>
  );
}
