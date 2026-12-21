"use client";

import Image from "next/image";
import Link from "next/link";
import {
  BookOpen,
  CircleHelp,
  Database,
  Flag as FlagIcon,
  GraduationCap,
  Info,
  Lock,
  Mic,
  Monitor,
  RefreshCw,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { Suspense, useRef, type KeyboardEvent, type ReactNode } from "react";
import AboutClient from "@/components/about/AboutClient";
import InfoPage from "@/components/about/InfoPage";
import PrivacyClient from "@/components/about/PrivacyClient";
import RoadmapClient from "@/components/roadmap/RoadmapClient";
import SettingsClient, { SETTINGS_TABS, type SettingsTab } from "@/components/settings/SettingsClient";
import { ui } from "@/components/ui/classes";
import type { InfoPageContent } from "@/i18n/infoPage";
import type { MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/useI18n";
import { HELP_TABS, type HelpContents, type HelpTab } from "./helpTabs";
import { GUTTER } from "./Library";

/**
 * A window over the app's menu in the Library look (docs/app-menu-redesign-plan.md, decision 7): a large title, a
 * rail of tabs with line icons on the left (the chosen one in ink), the tab's rows beside it. The arrows move along
 * the rail; under 768 px it runs across the top and scrolls sideways.
 */
function RailWindow<T extends string>({
  title,
  tabs,
  tab,
  onTab,
  children,
}: {
  title: string;
  tabs: readonly { id: T; label: string; icon: LucideIcon }[];
  tab: T;
  onTab: (tab: T) => void;
  children: ReactNode;
}) {
  const list = useRef<HTMLDivElement>(null);
  // A new tab opens at its top: the window scrolls as one (LobbyClient's [data-window-scroll]).
  const choose = (id: T) => {
    onTab(id);
    list.current?.closest<HTMLElement>("[data-window-scroll]")?.scrollTo({ top: 0 });
  };
  const move = (e: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const at = tabs.findIndex((t) => t.id === tab);
    const next = tabs[(at + step + tabs.length) % tabs.length];
    choose(next.id);
    list.current?.querySelector<HTMLButtonElement>(`[data-tab="${next.id}"]`)?.focus();
  };
  return (
    <div>
      <h1 className={`${GUTTER} pt-3 pb-2 text-[40px] font-black leading-[0.95] tracking-[-0.055em] text-ink md:pt-[26px] md:text-[clamp(40px,5vw,68px)]`}>{title}</h1>
      <div className={`${GUTTER} grid items-start gap-[22px] pt-3.5 pb-10 md:grid-cols-[270px_minmax(0,860px)] md:gap-14 md:pt-7 md:pb-[120px]`}>
        <div
          ref={list}
          role="tablist"
          aria-orientation="vertical"
          onKeyDown={move}
          className="-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none] md:sticky md:top-6 md:mx-0 md:grid md:overflow-visible md:px-0"
        >
          {tabs.map(({ id, label, icon: Icon }) => {
            const on = id === tab;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                data-tab={id}
                aria-selected={on}
                tabIndex={on ? 0 : -1}
                onClick={() => choose(id)}
                className={`grid shrink-0 grid-cols-[34px_auto] items-center gap-2 whitespace-nowrap rounded-2xl py-[7px] pr-2.5 pl-[7px] text-left text-sm transition-colors md:grid-cols-[42px_minmax(0,1fr)] md:gap-3.5 md:whitespace-normal md:text-base ${
                  on ? "font-black text-ink" : "font-bold text-muted hover:text-ink"
                }`}
              >
                <span
                  className={`grid h-[34px] w-[34px] place-items-center rounded-[10px] border transition-colors md:h-[42px] md:w-[42px] md:rounded-[13px] ${
                    on ? "border-ink bg-ink text-on-ink" : "border-line bg-surface text-ink"
                  }`}
                >
                  <Icon className="h-[18px] w-[18px] md:h-5 md:w-5" strokeWidth={1.8} />
                </span>
                {label}
              </button>
            );
          })}
        </div>
        <div role="tabpanel" className="min-w-0">
          {children}
        </div>
      </div>
    </div>
  );
}

/** A tab's head: its number in the window, its name, one line on what it holds. */
function PaneHead({ n, title, lede }: { n: string; title: string; lede?: string }) {
  return (
    <header className="mb-3.5">
      <span className={`${ui.label} mb-2.5 block`}>{n}</span>
      <h2 className="text-[28px] font-black leading-none tracking-[-0.04em] text-ink md:text-[34px]">{title}</h2>
      {lede && <p className="mt-2.5 text-base font-medium text-muted">{lede}</p>}
    </header>
  );
}

const SETTINGS_LABEL: Record<SettingsTab, MessageKey> = {
  gm: "menu.settings.gm",
  ui: "menu.settings.ui",
  voice: "menu.settings.voice",
  updates: "menu.settings.updates",
  data: "menu.settings.data",
};
const SETTINGS_LEDE: Record<SettingsTab, MessageKey> = {
  gm: "menu.settings.lede.gm",
  ui: "menu.settings.lede.ui",
  voice: "menu.settings.lede.voice",
  updates: "menu.settings.lede.updates",
  data: "menu.settings.lede.data",
};
const SETTINGS_ICON: Record<SettingsTab, LucideIcon> = { gm: Sparkles, ui: Monitor, voice: Mic, updates: RefreshCw, data: Database };

/** The settings window: the game master, the interface, the voice, updates and data, each a tab of the settings' own rows. */
export function SettingsWindow({ tab, onTab }: { tab: SettingsTab; onTab: (tab: SettingsTab) => void }) {
  const { t } = useI18n();
  const at = String(SETTINGS_TABS.indexOf(tab) + 1).padStart(2, "0");
  return (
    <RailWindow title={t("menu.settings")} tabs={SETTINGS_TABS.map((id) => ({ id, label: t(SETTINGS_LABEL[id]), icon: SETTINGS_ICON[id] }))} tab={tab} onTab={onTab}>
      <PaneHead n={t("menu.settings.n", { n: at })} title={t(SETTINGS_LABEL[tab])} lede={t(SETTINGS_LEDE[tab])} />
      {/* The settings read the address's query (a sign-in coming back): Suspense lets the page render without it. */}
      <Suspense>
        <SettingsClient tab={tab} />
      </Suspense>
    </RailWindow>
  );
}

const HELP_LABEL: Record<HelpTab, MessageKey> = {
  "/how-to-play": "menu.help.howToPlay",
  "/updates": "menu.help.updates",
  "/roadmap": "menu.help.roadmap",
  "/faq": "menu.help.faq",
  "/about": "menu.help.about",
  "/privacy": "menu.help.privacy",
};
const HELP_ICON: Record<HelpTab, LucideIcon> = {
  "/how-to-play": BookOpen,
  "/updates": RefreshCw,
  "/roadmap": FlagIcon,
  "/faq": CircleHelp,
  "/about": Info,
  "/privacy": Lock,
};

/** How to play's three steps, each on one of the owner's paintings (lib/paintings.ts). */
const STEPS: readonly { title: MessageKey; body: MessageKey; art: string }[] = [
  { title: "menu.help.step1", body: "menu.help.step1.body", art: "03-petrograd-1917" },
  { title: "menu.help.step2", body: "menu.help.step2.body", art: "07-blitz-1941" },
  { title: "menu.help.step3", body: "menu.help.step3.body", art: "08-d-day-1944" },
];
const TIPS: readonly MessageKey[] = ["menu.help.tip1", "menu.help.tip2", "menu.help.tip3"];

/** How to play: three tall tiles with paintings, a large numeral and the step's text; the tips; the full guide below. */
function HowToPlay({ guide, tutorialHref }: { guide?: InfoPageContent | undefined; tutorialHref: string }) {
  const { t } = useI18n();
  return (
    <>
      <PaneHead n={t("menu.help.n", { n: "01" })} title={t("menu.help.how.title")} lede={t("menu.help.how.lede")} />
      <ol className="mb-[26px] grid gap-4 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.art} className="relative aspect-[4/3] overflow-hidden rounded-[20px] bg-night text-white shadow-[0_22px_40px_-26px_rgb(0_0_0/0.7)] md:aspect-[3/4]">
            <Image src={`/paintings/${step.art}.webp`} alt="" fill unoptimized sizes="(min-width: 768px) 30vw, 100vw" className="object-cover" />
            <span className="absolute inset-0 bg-linear-to-t from-night/90 via-night/50 via-45% to-night/10 to-75%" />
            <span aria-hidden className="absolute top-3.5 left-[18px] text-[48px] font-black md:text-[64px] leading-none tracking-[-0.06em] tabular-nums">
              {i + 1}
            </span>
            <div className="absolute inset-x-0 bottom-0 px-5 pt-[18px] pb-5">
              <h3 className="text-xl font-black leading-tight tracking-tight">{t(step.title)}</h3>
              <p className="mt-2 text-sm font-medium leading-normal text-white/80">{t(step.body)}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="border-t border-line pt-[22px]">
        <span className={ui.label}>{t("menu.help.tips")}</span>
        <ul className="mt-3 grid list-disc gap-1.5 pl-5 text-[15px] font-medium leading-normal text-ink">
          {TIPS.map((tip) => (
            <li key={tip}>{t(tip)}</li>
          ))}
        </ul>
        <Link href={tutorialHref} className="mt-5 inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-bold text-ink transition-colors hover:border-ink">
          <GraduationCap className="h-4 w-4" />
          {t("menu.help.tutorial")}
        </Link>
      </div>
      {guide && (
        <div className="mt-10 border-t border-line pt-[22px]">
          <span className={`${ui.label} mb-4 block`}>{t("menu.help.more")}</span>
          <InfoPage content={guide} embedded bare />
        </div>
      )}
    </>
  );
}

/**
 * The help window: how to play, the updates, the roadmap, the questions, about and privacy – the site's own pages
 * without their header and footer. The prose pages' words come from the server (`contents`), resolved for the
 * address's language as their own pages are.
 */
export function HelpWindow({ tab, onTab, contents, tutorialHref }: { tab: HelpTab; onTab: (tab: HelpTab) => void; contents: HelpContents; tutorialHref: string }) {
  const { t } = useI18n();
  const info = (content: InfoPageContent | undefined) => (content ? <InfoPage content={content} embedded /> : null);
  return (
    <RailWindow title={t("menu.howToPlay")} tabs={HELP_TABS.map((id) => ({ id, label: t(HELP_LABEL[id]), icon: HELP_ICON[id] }))} tab={tab} onTab={onTab}>
      {tab === "/how-to-play" ? (
        <HowToPlay guide={contents[tab]} tutorialHref={tutorialHref} />
      ) : tab === "/roadmap" ? (
        <RoadmapClient embedded />
      ) : tab === "/about" ? (
        <AboutClient embedded />
      ) : tab === "/privacy" ? (
        <PrivacyClient embedded />
      ) : (
        info(contents[tab])
      )}
    </RailWindow>
  );
}
