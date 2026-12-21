"use client";

import Image from "next/image";
import { Cinzel, Cormorant_Garamond } from "next/font/google";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import PaintingCaption from "@/components/PaintingCaption";
import { GlossaryText, NoteName } from "@/components/ui/Term";
import { TipWatch } from "@/components/ui/Tip";
import { APP_NAME } from "@/constants/app";
import type { MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/useI18n";
import { captionParts, COMMISSIONED, loadingPainting, loadPaintingTexts, type Painting, type PaintingText } from "@/lib/paintings";
import { AUTHOR_PORTRAIT } from "@/lib/quotes";
import type { StartStep } from "@/lib/startTiming";
import { BioCard, usePersonBio } from "./PersonBio";
import { ARCH } from "./Portrait";
import { useLines } from "./useLines";

// The wordmark in Roman capitals; the quotes and the caption in Garamond, which has Cyrillic (docs/game-loading-screen.md).
const cinzel = Cinzel({ subsets: ["latin"], weight: ["600"], display: "swap" });
const cormorant = Cormorant_Garamond({ subsets: ["latin", "cyrillic"], weight: ["600"], style: ["normal", "italic"], display: "swap" });

/** How long a painting stays before another of the era takes its place (owner, 27 November), and how long they cross-fade. */
const PAINTING_MS = 10 * 60_000;
const CROSS_MS = 2500;
/** The painting shown last, so a loading carried from one page to the next (the pick page, then the game's) keeps it. */
const KEY = "got_loading";
/** A screen that comes within this of the last one's leaving goes on from it: no fade-in, the same painting. */
const CARRY_MS = 5000;
/** How long the screen takes to leave, fading over the game it opened (GameClient). */
export const LEAVE_MS = 300;
/** Nothing to subscribe to: the store below only tells the server's render and hydration from a render in the browser. */
const still = () => () => {};

interface Kept {
  id: string;
  /** When the painting came. */
  at: number;
  /** The game's date it was picked for. */
  date?: string;
  /** When its screen left. */
  left?: number;
}

function readKept(): Kept | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Kept) : null;
  } catch {
    return null;
  }
}

function keep(kept: Kept) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(kept));
  } catch {
    // Not kept: the next screen picks its own painting.
  }
}

/**
 * Before a loading that will hold the main thread (the pick page's Start: the engine builds the world there): the
 * painting is picked and fetched and the fonts asked for now, so the screen opens on them at once. Kept as if a screen
 * had just left, so only a screen that comes within moments goes on with it.
 */
export function warmLoading(date: string) {
  try {
    const kept = readKept();
    const now = Date.now();
    const again = kept && kept.date === date && kept.left !== undefined && now - kept.left < CARRY_MS && now - kept.at < PAINTING_MS;
    const painting = (again && COMMISSIONED.find((p) => p.id === kept.id)) || loadingPainting(date, kept?.id);
    keep({ id: painting.id, at: again && kept ? kept.at : now, date, left: now });
    new window.Image().src = painting.src;
    void document.fonts?.load(`600 30px ${cinzel.style.fontFamily}`).catch(() => undefined);
    void document.fonts?.load(`italic 600 27px ${cormorant.style.fontFamily}`, "Ая").catch(() => undefined);
  } catch {
    // Not warmed: the screen picks its painting as it opens.
  }
}

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * The painting the screen stands on: the one a loading just left, if it was of this era, else one of the date or
 * before it at random; another every ten minutes, at random again (one still painting under reduced motion).
 * Without a date, the date of the loading just left, if any (the pick page's, on the game's page while the game is
 * read). None before the screen has mounted, so the server's page and the first render agree.
 */
function usePainting(date: string | undefined): { shown: Painting[]; carried: boolean; date?: string } {
  const [state, setState] = useState<{ shown: Painting[]; carried: boolean; date?: string }>({ shown: [], carried: false });
  useEffect(() => {
    const kept = readKept();
    const now = Date.now();
    const recent = Boolean(kept && (kept.left === undefined || now - kept.left < CARRY_MS) && now - kept.at < PAINTING_MS);
    const day = date ?? (recent ? kept?.date : undefined);
    if (!day) return;
    const year = Number(day.slice(0, 4));
    const old = kept ? COMMISSIONED.find((p) => p.id === kept.id && p.year <= year) : undefined;
    const carried = Boolean(old && recent);
    const first = carried && old ? old : loadingPainting(day, kept?.id);
    const at = carried && kept ? kept.at : now;
    keep({ id: first.id, at, date: day });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the painting is picked once the screen is in the browser
    setState({ shown: [first], carried, date: day });
    let current = first;
    let swap: ReturnType<typeof setTimeout> | undefined;
    let drop: ReturnType<typeof setTimeout> | undefined;
    const next = () => {
      const fresh = loadingPainting(day, current.id);
      current = fresh;
      keep({ id: fresh.id, at: Date.now(), date: day });
      setState((s) => ({ ...s, shown: [...s.shown.slice(-1), fresh] }));
      drop = setTimeout(() => setState((s) => ({ ...s, shown: s.shown.slice(-1) })), CROSS_MS);
      swap = setTimeout(next, PAINTING_MS);
    };
    if (!reducedMotion()) swap = setTimeout(next, Math.max(1000, PAINTING_MS - (now - at)));
    return () => {
      clearTimeout(swap);
      clearTimeout(drop);
      const last = readKept();
      if (last) keep({ ...last, left: Date.now() });
    };
  }, [date]);
  return state;
}

/** The painting's words in the page's language, once they have come. */
function usePaintingText(id: string | undefined): PaintingText | undefined {
  const { locale } = useI18n();
  const [texts, setTexts] = useState<{ locale: string; all: Readonly<Record<string, PaintingText>> } | null>(null);
  useEffect(() => {
    let alive = true;
    void loadPaintingTexts(locale).then((all) => {
      if (alive) setTexts({ locale, all });
    });
    return () => {
      alive = false;
    };
  }, [locale]);
  return id && texts?.locale === locale ? texts.all[id] : undefined;
}

/**
 * The time left in words: about so many hours past an hour and a half (a model on this computer, lib/startTiming.ts),
 * so many minutes, less than one, or almost done once the usual time has run out.
 */
function leftText(t: ReturnType<typeof useI18n>["t"], ms: number): string {
  if (ms <= 0) return t("start.left.almost");
  if (ms < 60_000) return t("start.left.underMinute");
  if (ms >= 90 * 60_000) return t("start.left.hours", { n: Math.round(ms / 3_600_000) });
  return t("start.left.minutes", { n: Math.round(ms / 60_000) });
}

/**
 * The screen a game is prepared on (docs/game-loading-screen.md, the owner's variant A): one of the owner's paintings of
 * the game's era filling the window under a night veil, the wordmark at the top between two thin accent lines, a quote
 * of the era or the author's tip at the bottom left, the painting's event, place and day at the bottom right (above the
 * quote on a phone), and along the bottom one plain line – the step and the time left – over a thin accent bar of the
 * time taken. Light type over the painting, the same in both themes. Without a date (a game not read yet) it goes on
 * with the loading it follows, if one has just left, or stands on the night alone. A screen a page opens on (a link
 * followed, a reload) comes in after a moment, so a quick opening does not flash; one that follows a click in a page
 * already running stands at once (owner, 1 December: coming in after a moment there, it showed the page under it, then
 * a veil half come, then the game – a flash on entering a game). `ready` fades it out from where it stands.
 */
export default function LoadingScreen({
  date,
  step,
  since,
  timeLeft,
  onSkip,
  ready = false,
}: {
  /** The game's date: the paintings and the quotes are of it and before it. */
  date?: string;
  step: StartStep;
  /** When the wait began, for the bar of the time taken. */
  since: number;
  /** The time left at a moment, in milliseconds, or null where it is not known. */
  timeLeft?: (now: number) => number | null;
  /** Starts the game at once, the rest asked for later (StartLoading). */
  onSkip?: () => void;
  /** The game is ready under the screen: it fades out, and lets the pointer through (GameClient). */
  ready?: boolean;
}) {
  const { t, locale } = useI18n();
  const { shown: paintings, carried, date: day } = usePainting(date);
  const painting = paintings.at(-1);
  const words = usePaintingText(painting?.id);
  const { shown: line, leaving, onHeld } = useLines(date ?? day);
  // The speaker's card on their portrait, in the game (PersonBio.tsx); the author's own tips have none.
  const speaker = line?.kind === "quote" ? { id: line.quote.person, name: line.quote.name } : { name: "" };
  const speakerBio = usePersonBio(speaker);
  // False on the server and while the page's first render hydrates; true in a render in a page already running.
  const running = useSyncExternalStore(still, () => true, () => false);
  const [atOnce] = useState(running);
  const screen = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = screen.current;
    if (!ready || !el) return;
    // From the opacity it has now – coming in still, or whole – rather than from a whole screen that was not shown.
    const from = getComputedStyle(el).opacity;
    el.getAnimations().forEach((a) => a.cancel());
    el.animate([{ opacity: from }, { opacity: 0 }], { duration: reducedMotion() ? 0 : LEAVE_MS, easing: "ease-out", fill: "forwards" });
  }, [ready]);
  const [now, setNow] = useState(() => since);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock starts once the screen is in the browser
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const left = timeLeft ? timeLeft(now) : null;
  const taken = Math.max(0, now - since);
  // The time taken against the whole: never empty once begun, never full before the end.
  const share = left === null ? 0 : Math.min(0.97, Math.max(0.02, taken / (taken + left)));
  const [open, close] = locale === "en" ? ["“", "”"] : ["«", "»"];
  const parts = words ? captionParts(words.caption) : null;

  return (
    <div ref={screen} className={`fixed inset-0 z-50 overflow-hidden bg-night text-white ${ready ? "pointer-events-none" : ""} ${carried || atOnce ? "" : "animate-in fade-in duration-500 [animation-delay:200ms] [animation-fill-mode:both]"}`}>
      {paintings.map((p, i) => (
        <Image
          key={p.id}
          src={p.src}
          alt=""
          fill
          priority
          unoptimized
          sizes="100vw"
          className={`scale-[1.04] object-cover ${i > 0 || !carried ? "animate-in fade-in duration-[2500ms]" : ""}`}
          style={{ objectPosition: p.focus }}
        />
      ))}
      {/* The night veil: darker at the top under the wordmark and at the bottom under the words. */}
      <div className="absolute inset-x-0 top-0 h-[30%] bg-linear-to-b from-night/85 via-night/35 to-transparent max-md:h-[24%]" />
      <div className="absolute inset-x-0 bottom-0 h-[62%] bg-linear-to-t from-night/95 via-night/80 via-55% to-transparent md:h-[48%] md:via-night/70 md:via-45%" />

      <div className="absolute inset-x-0 top-0 flex items-center justify-center gap-3 px-5 pt-[26px] md:gap-[22px] md:px-14 md:pt-[34px]">
        <span className="h-px w-[34px] bg-linear-to-r from-transparent to-accent md:w-[90px]" />
        <span className={`${cinzel.className} pl-[.18em] text-[19px] leading-none font-semibold tracking-[.18em] [text-shadow:0_2px_18px_rgb(0_0_0/0.5)] md:pl-[.32em] md:text-[30px] md:tracking-[.32em]`}>{APP_NAME}</span>
        <span className="h-px w-[34px] bg-linear-to-l from-transparent to-accent md:w-[90px]" />
      </div>

      <div className="absolute inset-x-0 bottom-0 flex flex-col-reverse items-stretch gap-[22px] px-5 pb-[64px] md:flex-row md:items-end md:justify-between md:gap-12 md:px-14 md:pb-[50px]">
        <TipWatch onChange={onHeld}>
          <figure key={line ? `${line.kind}-${line.n}` : "none"} className={`flex max-w-[620px] items-start gap-3.5 transition-opacity duration-1000 md:gap-[18px] ${line ? "animate-in fade-in duration-1000" : ""} ${leaving ? "opacity-0" : "opacity-100"}`}>
            {line && (
              <>
                <BioCard who={speaker} bio={speakerBio} className={ARCH}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- a small static portrait */}
                  <img src={line.kind === "tip" ? AUTHOR_PORTRAIT : line.quote.portrait} alt="" width={64} height={80} draggable={false} className={`h-[65px] w-[52px] shrink-0 ${ARCH} border border-white/30 bg-night object-cover object-top md:h-20 md:w-16`} />
                </BioCard>
                <div className="min-w-0 flex-1">
                  {line.kind === "tip" ? (
                    <p className={`${cormorant.className} text-[22px] leading-[1.28] font-semibold italic md:text-[27px]`}>
                      <GlossaryText text={line.tip.marked ?? line.tip.text} />
                    </p>
                  ) : (
                    <blockquote className={`${cormorant.className} text-[22px] leading-[1.28] font-semibold italic md:text-[27px]`}>
                      {open}
                      {line.quote.text}
                      {close}
                    </blockquote>
                  )}
                  <figcaption className="mt-2 text-sm font-medium text-white/70">
                    {line.kind === "tip" ? (
                      t("quote.tip")
                    ) : (
                      <>
                        <NoteName id={line.quote.person}>{line.quote.name}</NoteName>, {line.quote.when}
                      </>
                    )}
                  </figcaption>
                </div>
              </>
            )}
          </figure>
        </TipWatch>
        {painting && words && parts && (
          <div key={painting.id} className="animate-in fade-in duration-1000 md:max-w-[420px] md:text-right">
            <span className="mb-2 inline-block h-[3px] w-11 bg-accent md:mb-3" />
            <div className={`${cormorant.className} text-2xl leading-[1.1] font-semibold md:text-[30px]`}>{words.event}</div>
            <div className="mt-1 text-[15px] font-medium text-white/75">
              <PaintingCaption id={painting.id}>{parts.day ? `${parts.place} · ${parts.day}` : parts.place}</PaintingCaption>
            </div>
          </div>
        )}
      </div>

      <p role="status" aria-live="polite" className="absolute inset-x-5 bottom-3 text-center text-sm text-white/80 md:inset-x-auto md:bottom-3.5 md:left-1/2 md:-translate-x-1/2 md:text-[15px] md:whitespace-nowrap">
        {t(`start.step.${step}` as MessageKey)}
        {left !== null && ` ${leftText(t, left)}`}
        {onSkip && (
          <>
            {/* On a phone the line wraps: the link takes a line of its own, without the dot. */}
            <span className="max-md:hidden"> · </span>
            <button type="button" onClick={onSkip} className="rounded-sm underline decoration-white/40 underline-offset-4 hover:text-white hover:decoration-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 max-md:mx-auto max-md:mt-0.5 max-md:block">
              {t("start.skip")}
            </button>
          </>
        )}
      </p>
      {left !== null && <div className="absolute bottom-0 left-0 h-[3px] bg-accent transition-[width] duration-1000" style={{ width: `${Math.round(share * 1000) / 10}%` }} />}
    </div>
  );
}
