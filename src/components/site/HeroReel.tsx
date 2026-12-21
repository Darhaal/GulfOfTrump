"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import PaintingCaption from "@/components/PaintingCaption";
import { TipWatch } from "@/components/ui/Tip";
import { useI18n } from "@/i18n/useI18n";
import { FADE_MS, heroShots, SHOT_MS, type HeroShot } from "@/lib/paintings";
import { screenSrc } from "@/lib/screens";

const REDUCED = "(prefers-reduced-motion: reduce)";

function subscribeReduced(change: () => void) {
  const media = window.matchMedia(REDUCED);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}

/** Whether the visitor asked the system for less motion: then the first screen is one still shot. */
function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

/**
 * The main page's first screen (docs/site-redesign-plan.md, decision 3): the
 * paintings and frames of the game change with a slow camera move, each with
 * its line as text in the page's language, no sound and no video file. It
 * waits while off screen, in a hidden tab or while a painting's hint is read,
 * and under prefers-reduced-motion shows the first shot still (the owner took
 * its pause button away, 27 November). The children – the
 * hook, the buttons – sit over its lower edge. On a phone the pictures fill
 * the whole first screen under the header and the children stand at its
 * bottom, the line just above them, so all of it is seen without scrolling.
 */
export default function HeroReel({ children }: { children: ReactNode }) {
  const { locale } = useI18n();
  const reduced = useReducedMotion();
  // Shots shown so far: the current one is n mod the reel's length.
  const [n, setN] = useState(0);
  // The paintings' order for this visit: drawn as the server drew it, shuffled from the second shot on.
  const [seed, setSeed] = useState(0);
  const shots = useMemo(() => heroShots(seed), [seed]);
  const [away, setAway] = useState(false);
  // A painting's hint is being read: the reel waits on it.
  const [reading, setReading] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let offScreen = false;
    const update = () => setAway(offScreen || document.visibilityState === "hidden");
    const seen = new IntersectionObserver(([entry]) => {
      offScreen = !entry.isIntersecting;
      update();
    });
    seen.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      seen.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const paused = reduced || away || reading;
  useEffect(() => {
    if (paused) return;
    const next = setTimeout(() => {
      setN((k) => k + 1);
      setSeed((s) => s || 1 + Math.floor(Math.random() * 0x7fffffff));
    }, SHOT_MS);
    return () => clearTimeout(next);
  }, [n, paused]);

  const count = shots.length;
  const at = reduced ? 0 : n % count;
  const before = (n - 1 + count) % count;
  const after = (n + 1) % count;
  const src = (shot: HeroShot) => (shot.screen ? screenSrc(shot.screen, locale) : shot.src);

  return (
    // 6.125rem: the site header's two floors on a phone (SiteHeader).
    <section className="relative isolate flex min-h-[calc(100svh-6.125rem)] flex-col justify-end md:block md:min-h-0">
      <div ref={box} className="absolute inset-0 overflow-hidden bg-night md:relative md:inset-auto md:h-[clamp(32rem,78svh,50rem)]">
        {shots.map((shot, i) => {
          const on = i === at;
          // The shot on, the one fading out under it, and the next one, fetched while it waits unseen.
          const kept = on || (!reduced && (i === before || i === after));
          if (!kept) return null;
          const drifting = !reduced && (on || (i === before && n > 0));
          return (
            <div
              key={i}
              aria-hidden
              className="absolute inset-0 transition-opacity ease-in-out"
              style={{ opacity: on ? 1 : 0, transitionDuration: `${FADE_MS}ms`, zIndex: on ? 2 : i === before ? 1 : 0 }}
            >
              <div
                className="absolute inset-0"
                style={{
                  // Longhand only: React warns when the shorthand changes beside animationPlayState.
                  animationName: drifting ? `reel-${shot.move}` : "none",
                  animationDuration: `${SHOT_MS + 2 * FADE_MS}ms`,
                  animationTimingFunction: "linear",
                  animationFillMode: "both",
                  animationPlayState: paused ? "paused" : "running",
                }}
              >
                <Image
                  src={src(shot)}
                  alt=""
                  fill
                  sizes="100vw"
                  unoptimized={shot.kind === "painting"}
                  preload={i === 0}
                  className="object-cover"
                  style={{ objectPosition: shot.focus ?? "50% 50%" }}
                />
              </div>
            </div>
          );
        })}
        {/* The words over the pictures stay readable: darker below, where the hook and the line sit, and on the left on a wide screen. */}
        <div className="absolute inset-0 z-[3] bg-linear-to-t from-night/95 via-night/60 to-night/20 md:from-night/90 md:via-night/35 md:to-night/15" />
        <div className="absolute inset-0 z-[3] hidden bg-linear-to-r from-night/55 via-night/10 to-transparent md:block" />

        <p
          key={reduced ? "still" : n}
          className="absolute bottom-8 right-6 z-[4] hidden max-w-xs text-right text-sm font-bold leading-snug text-white/85 drop-shadow animate-in fade-in duration-1000 md:block"
        >
          <ShotLine shot={shots[at]} onRead={setReading} />
        </p>

      </div>
      {/* On a phone the line stands in the flow above the card, clear of the stop button at the top. */}
      <p key={reduced ? "still" : n} className="relative z-10 px-4 pt-14 pb-2.5 text-xs font-bold leading-snug text-white/85 drop-shadow animate-in fade-in duration-1000 md:hidden">
        <ShotLine shot={shots[at]} onRead={setReading} />
      </p>
      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-4 md:absolute md:inset-x-0 md:bottom-10 md:pb-0">{children}</div>
    </section>
  );
}

/** A shot's line; a painting's opens what the place is and what happens there. */
function ShotLine({ shot, onRead }: { shot: HeroShot; onRead: (reading: boolean) => void }) {
  const { t } = useI18n();
  if (!shot.painting) return <>{shot.caption && t(shot.caption)}</>;
  return (
    <TipWatch onChange={onRead}>
      <PaintingCaption id={shot.painting} />
    </TipWatch>
  );
}
