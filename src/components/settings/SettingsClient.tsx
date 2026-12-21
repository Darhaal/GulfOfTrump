"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CodeXml, Flag, Gamepad2, GraduationCap, ExternalLink, Info, Loader2, LogIn, LogOut, ShieldCheck, Sparkles, Unplug } from "lucide-react";
import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import GoogleMark from "@/components/GoogleMark";
import { ui } from "@/components/ui/classes";
import { APP_VERSION, CHATGPT_USAGE_URL, CONTENT_REPORT_URL, REPO_URL, isDemo, isDesktopApp } from "@/constants/app";
import SupportBanner from "@/components/ui/SupportBanner";
import { MAX_VOICES, voicesFrom, VOICES_PER_TURN } from "@/engine/voices";
import { LOCALES, type Locale } from "@/engine/types";
import { useLocalePath } from "@/i18n/routeLocale";
import { errorKey, useI18n } from "@/i18n/useI18n";
import { ApiError, connectAi, disconnectAi, getModels } from "@/lib/api";
import { useDesktopWindow } from "@/lib/desktop";
import { PROVIDERS } from "@/constants/aiProviders";
import ApiKeySection from "./ApiKeySection";
import CloudSave from "./CloudSave";
import PlanUsageBlock from "./PlanUsageBlock";
import TokenUseBlock from "./TokenUseBlock";
import { Section, ShownTab } from "./Section";
import TelemetrySection from "./TelemetrySection";
import UpdatesSection from "./UpdatesSection";
import { usePreference, type Theme } from "@/lib/preferences";
import { displayName, isCloudEnabled, signInWithGoogle, signOut, useUser } from "@/lib/supabase";
import { useGameMaster } from "@/lib/gameMaster";
import { replayTour } from "@/lib/tourSeen";
import { openAppDialog } from "@/components/AppDialogs";
import { newGamePath, TUTORIAL_START } from "@/engine/scenarios";
import VoiceSettings from "./VoiceSettings";

const LANGUAGE_NAMES: Record<Locale, string> = { ru: "Русский", uk: "Українська", en: "English" };

/** The settings panel's tabs over the app's menu (docs/app-menu-redesign-plan.md, decision 5). */
export const SETTINGS_TABS = ["gm", "ui", "voice", "updates", "data"] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];

/**
 * Settings as a page, or `embedded` in the header's popup: no header of its own, and About opens beside it. `tab`:
 * only that tab's sections, without a header, as the menu's settings panel shows them.
 */
export default function SettingsClient({ embedded = false, onOpenAbout, tab = null }: { embedded?: boolean; onOpenAbout?: () => void; tab?: SettingsTab | null }) {
  const { t, locale, setLocale } = useI18n();
  const localized = useLocalePath();
  const { desktop, fullScreen } = useDesktopWindow();
  const [theme, setTheme] = usePreference("theme");
  const [model, setModel] = usePreference("model");
  const [reports, setReports] = usePreference("reports");
  const voices = voicesFrom(reports);
  const [topics, setTopics] = usePreference("topics");
  const gameMaster = useGameMaster();
  const { status, refresh } = gameMaster;
  const { user } = useUser();
  const params = useSearchParams();
  const [models, setModels] = useState<{ slug: string; displayName: string }[] | null>(null);
  const [modelsFailed, setModelsFailed] = useState(false);
  const [working, setWorking] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [tourNote, setTourNote] = useState(false);
  const [google, setGoogle] = useState<"idle" | "waiting" | "failed">("idle");

  const connected = status?.status === "connected";

  const googleSignIn = async () => {
    setGoogle("waiting");
    try {
      await signInWithGoogle();
      setGoogle("idle");
    } catch {
      setGoogle("failed");
    }
  };

  useEffect(() => {
    if (!connected) return;
    let alive = true;
    getModels().then(
      ({ models }) => alive && (setModels(models), setModelsFailed(false)),
      () => alive && setModelsFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [connected]);

  const errorText = (code: string, fallback: string) => {
    const key = errorKey(code);
    return key ? t(key) : fallback;
  };

  const flash = params.get("chatgpt");
  // What the last sign-in ended with, while nothing is connected: the desktop app's window is not sent back with a mark in its address, so the status speaks for it.
  const flashError = (flash === "error" || !connected) && status?.error && status.status !== "connecting" ? errorText(status.error.code, status.error.message) : null;

  /** `fresh`: as another account – the app registers with ChatGPT anew instead of as the client saved from before. */
  const connect = async (fresh = false) => {
    setAiError(null);
    // Open the tab synchronously, inside the click, or the browser blocks it.
    // The desktop app opens the system browser instead and gets no handle back.
    const desktop = isDesktopApp();
    const tab = desktop ? null : window.open("about:blank", "_blank");
    setWorking(true);
    try {
      const { authUrl } = await connectAi(fresh);
      if (tab) {
        tab.opener = null;
        tab.location.href = authUrl;
      }
      else if (desktop) window.open(authUrl, "_blank");
      else if (!window.open(authUrl, "_blank")) setAiError(t("ai.popupBlocked"));
      await refresh();
    } catch (error) {
      tab?.close();
      setAiError(error instanceof ApiError ? errorText(error.code, error.message) : t("error.generic"));
    } finally {
      setWorking(false);
    }
  };

  const disconnect = async () => {
    setWorking(true);
    try {
      await disconnectAi();
      setModels(null);
      await refresh();
    } finally {
      setWorking(false);
    }
  };

  const cloud = isCloudEnabled();

  return (
    <ShownTab.Provider value={tab}>
    <div className={embedded || tab ? "" : "min-h-screen"}>
      {!embedded && !tab && <AppHeader back={localized("/")} title={t("settings.title")} subtitle={`${t("app.stage")} ${APP_VERSION}`} />}
      {/* The menu's window: the plan's limit as a large figure above the game master's rows. */}
      {tab === "gm" && connected && <PlanUsageBlock big mock={status?.provider === "mock"} offline={gameMaster.limited && gameMaster.demo} />}
      <main className={tab ? "border-t border-line" : embedded ? "grid gap-4" : "mx-auto grid max-w-3xl gap-4 px-4 py-6"}>
        {/* In the menu's window the tab is already called the game master: its first row is the service. */}
        <Section tab="gm" title={tab ? "ChatGPT" : t("ai.title")}>
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-xl border border-line bg-page text-ink">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 font-black text-ink">
                  <span className={`h-2 w-2 rounded-full ${connected && status?.sharing && !status.limit ? "bg-emerald-500" : "bg-amber-500"}`} />
                  {status === null ? "…" : connected ? t(status.limit ? "ai.limited" : "ai.connected") : t("ai.notConnected")}
                </div>
                {status?.identity && (
                  <div className="truncate text-xs font-medium text-muted">{status.identity.email ?? status.identity.name}</div>
                )}
              </div>
              {status?.provider !== "mock" &&
                (connected ? (
                  <button type="button" onClick={disconnect} disabled={working} className={`${ui.destructive} px-4 py-2.5 text-xs font-bold`}>
                    <Unplug className="h-4 w-4" />
                    {t("ai.disconnect")}
                  </button>
                ) : (
                  <button type="button" onClick={() => void connect()} disabled={working} className={`${ui.primary} px-4 py-2.5 text-xs`}>
                    {working || status?.status === "connecting" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    {t("ai.signIn")}
                  </button>
                ))}
            </div>
            {/* Another account: a client registered from a work or school workspace is refused for a personal one. The game does this by itself after a refusal; the button is for doing it at will. */}
            {status?.provider === "chatgpt" && !connected && (
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <button type="button" onClick={() => void connect(true)} disabled={working} className="text-xs font-bold text-muted underline-offset-2 hover:text-ink hover:underline disabled:opacity-50">
                  {t("ai.signInOther")}
                </button>
                <span className="text-2xs font-medium text-muted">{t("ai.signInOther.hint")}</span>
              </div>
            )}

            {status?.provider === "mock" && <p className="rounded-xl bg-amber-50 p-3 text-xs font-bold text-amber-700">{isDemo() ? t("demo.banner") : t("ai.mock")}</p>}
            {gameMaster.canChoose && status !== null && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-page p-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-black text-ink">{t("demo.try")}</div>
                  <p className="mt-0.5 text-xs font-medium leading-relaxed text-muted">{gameMaster.demo ? t("demo.on") : t("demo.tryBody")}</p>
                </div>
                <button
                  type="button"
                  onClick={() => gameMaster.setDemo(!gameMaster.demo)}
                  aria-pressed={gameMaster.demo}
                  className={`${gameMaster.demo ? ui.secondary : ui.primary} px-4 py-2.5 text-xs`}
                >
                  <Gamepad2 className="h-4 w-4" />
                  {gameMaster.demo ? t("demo.stop") : t("demo.play")}
                </button>
              </div>
            )}
            {gameMaster.api && <p className="rounded-xl border border-line bg-page p-3 text-xs font-bold text-muted">{t("keys.chatgptIdle", { name: PROVIDERS[gameMaster.api.id].name })}</p>}
            {status?.status === "connecting" && <p className="text-xs font-bold text-ink">{t("ai.connecting")}</p>}
            {status?.status === "reauth_required" && <p className="rounded-xl bg-amber-50 p-3 text-xs font-bold text-amber-700">{t("ai.reauth")}</p>}
            {connected && !status?.sharing && <p className="rounded-xl bg-amber-50 p-3 text-xs font-bold text-amber-700">{t("ai.noSharing")}</p>}
            {(aiError || flashError) && <p className="rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700">{aiError ?? flashError}</p>}

            {connected && (
              <label className="block">
                <span className={`${ui.label} mb-1.5 block`}>{t("ai.model")}</span>
                <select value={model} onChange={(e) => setModel(e.target.value)} className={`${ui.input} appearance-none py-2.5`}>
                  <option value="">{t("ai.modelAuto")}</option>
                  {models?.map((m) => (
                    <option key={m.slug} value={m.slug}>
                      {m.displayName}
                    </option>
                  ))}
                </select>
                {modelsFailed && <span className="mt-1 block text-xs font-medium text-red-600">{t("ai.modelsFailed")}</span>}
              </label>
            )}

            {connected && !tab && <PlanUsageBlock mock={status?.provider === "mock"} offline={gameMaster.limited && gameMaster.demo} />}

            <TokenUseBlock />

            <div className="grid gap-1.5 text-xs font-medium text-muted">
              <p>{t("ai.planNote")}</p>
              <a href={CHATGPT_USAGE_URL} target="_blank" rel="noreferrer" className="inline-flex w-fit items-center gap-1 font-bold text-ink underline-offset-2 hover:underline">
                {t("ai.usage")}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </Section>

        {/* The player's own API key: another service plays in ChatGPT's place. Not on the demo site, which has no server of the player's. */}
        {!isDemo() && (
          <Section tab="gm" title={t("keys.title")}>
            <ApiKeySection onChange={() => void refresh()} />
          </Section>
        )}

        <Section tab="gm" title={t("settings.reports")}>
          <div className="flex gap-1 rounded-xl bg-page p-1" role="radiogroup" aria-label={t("settings.reports")}>
            {Array.from({ length: MAX_VOICES + 1 }, (_, n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={n === voices}
                onClick={() => setReports(n === VOICES_PER_TURN ? "" : String(n))}
                className={`${ui.segment} flex-1 tabular-nums ${n === voices ? `${ui.segmentOn} bg-surface shadow-sm` : ui.segmentOff}`}
              >
                {n}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs font-medium leading-relaxed text-muted">
            {t("settings.reports.hint")} {t("settings.reports.default", { n: VOICES_PER_TURN })}
          </p>
        </Section>

        <Section tab="gm" title={t("settings.history")}>
          <div className="flex gap-1 rounded-xl bg-page p-1" role="radiogroup" aria-label={t("settings.history")}>
            {(["on", "off"] as const).map((v) => {
              const on = (topics === "off" ? "off" : "on") === v;
              return (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setTopics(v === "off" ? "off" : "")}
                  className={`${ui.segment} flex-1 ${on ? `${ui.segmentOn} bg-surface shadow-sm` : ui.segmentOff}`}
                >
                  {t(v === "on" ? "voice.settings.on" : "voice.settings.off")}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs font-medium leading-relaxed text-muted">{t("settings.history.hint")}</p>
        </Section>

        {cloud && (
        <Section tab="data" title={t("account.title")}>
          {user ? (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-black text-ink">{t("account.signedIn", { name: displayName(user) })}</div>
                  <div className="text-xs font-medium text-muted">{t("account.cloudOn")}</div>
                </div>
                <button type="button" onClick={() => void signOut()} className={`${ui.secondary} px-4 py-2.5 text-xs`}>
                  <LogOut className="h-4 w-4" />
                  {t("account.signOut")}
                </button>
              </div>
              <CloudSave />
            </>
          ) : (
            <div className="grid gap-2">
              <div className="flex flex-wrap items-center gap-3">
                <p className="min-w-0 flex-1 text-sm font-medium text-muted">{t("account.guest")}</p>
                <button type="button" onClick={() => void googleSignIn()} disabled={google === "waiting"} className={`${ui.secondary} px-4 py-2.5 text-xs`}>
                  <GoogleMark />
                  {t("account.google")}
                  {google === "waiting" ? <Loader2 className="h-4 w-4 animate-spin text-muted" /> : <LogIn className="h-4 w-4 text-muted" />}
                </button>
              </div>
              {google === "waiting" && isDesktopApp() && <p className="text-xs font-medium text-muted">{t("account.googleWaiting")}</p>}
              {google === "failed" && <p className="text-xs font-medium text-war">{t("account.googleFailed")}</p>}
            </div>
          )}
        </Section>
        )}

        <Section tab="ui" title={t("settings.language")}>
          <div className="flex flex-wrap gap-1 rounded-xl bg-page p-1">
            {LOCALES.map((l) => (
              <button key={l} type="button" onClick={() => setLocale(l)} className={`${ui.segment} flex-1 ${l === locale ? `${ui.segmentOn} bg-surface shadow-sm` : ui.segmentOff}`}>
                {LANGUAGE_NAMES[l]}
              </button>
            ))}
          </div>
        </Section>

        <Section tab="voice" title={t("settings.voice")}>
          <VoiceSettings />
        </Section>

        <Section tab="ui" title={t("settings.theme")}>
          <div className="flex flex-wrap gap-1 rounded-xl bg-page p-1">
            {(["system", "light", "dark"] as Theme[]).map((th) => (
              <button key={th} type="button" onClick={() => setTheme(th)} className={`${ui.segment} flex-1 ${th === theme ? `${ui.segmentOn} bg-surface shadow-sm` : ui.segmentOff}`}>
                {t(`settings.theme.${th}`)}
              </button>
            ))}
          </div>
        </Section>

        {desktop && fullScreen !== null && (
          <Section tab="ui" title={t("settings.window")}>
            <div className="flex flex-wrap gap-1 rounded-xl bg-page p-1">
              {[true, false].map((on) => (
                <button key={String(on)} type="button" onClick={() => void desktop.setFullScreen(on)} className={`${ui.segment} flex-1 ${on === fullScreen ? `${ui.segmentOn} bg-surface shadow-sm` : ui.segmentOff}`}>
                  {t(on ? "settings.window.full" : "settings.window.windowed")}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs font-medium text-muted">{t("settings.window.hint")}</p>
          </Section>
        )}

        {(!tab || tab === "updates") && <UpdatesSection />}

        {(!tab || tab === "data") && <TelemetrySection />}

        <Section tab="updates" title={t("settings.about")}>
          <p className="text-sm font-medium leading-relaxed text-ink">{t("settings.aboutText")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {onOpenAbout ? (
              <button type="button" onClick={onOpenAbout} className={`${ui.secondary} px-4 py-2.5 text-xs`}>
                <Info className="h-4 w-4" />
                {t("nav.about")}
              </button>
            ) : (
              <Link href={localized("/about")} className={`${ui.secondary} px-4 py-2.5 text-xs`}>
                <Info className="h-4 w-4" />
                {t("nav.about")}
              </Link>
            )}
            <Link href={localized("/privacy")} className={`${ui.secondary} px-4 py-2.5 text-xs`}>
              <ShieldCheck className="h-4 w-4" />
              {t("nav.privacy")}
            </Link>
            <a href={REPO_URL} target="_blank" rel="noreferrer" className={`${ui.secondary} px-4 py-2.5 text-xs`}>
              <CodeXml className="h-4 w-4" />
              {t("settings.source")}
            </a>
            <a href={CONTENT_REPORT_URL} target="_blank" rel="noreferrer" className={`${ui.secondary} px-4 py-2.5 text-xs`}>
              <Flag className="h-4 w-4" />
              {t("report.ai")}
            </a>
            <button
              type="button"
              onClick={() => {
                replayTour();
                setTourNote(true);
              }}
              className={`${ui.secondary} px-4 py-2.5 text-xs`}
            >
              <GraduationCap className="h-4 w-4" />
              {t("tour.replay")}
            </button>
            {/* The tutorial again, as a new game: 24 February 2022 as Ukraine, with the guide (lib/tutorial.ts). */}
            <Link href={localized(newGamePath(TUTORIAL_START.scenario, TUTORIAL_START.variant))} onClick={() => openAppDialog(null)} className={`${ui.secondary} px-4 py-2.5 text-xs`}>
              <GraduationCap className="h-4 w-4" />
              {t("tutorial.replay")}
            </Link>
          </div>
          {tourNote && <p className="mt-2 text-xs font-bold text-emerald-700">{t("tour.replayNote")}</p>}
        </Section>
        {!tab && <SupportBanner place="settings" />}
      </main>
    </div>
    </ShownTab.Provider>
  );
}
