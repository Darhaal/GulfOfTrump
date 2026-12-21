"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import PaintingCaption from "@/components/PaintingCaption";
import { TipWatch } from "@/components/ui/Tip";
import { FADE_MS, MENU_SHOT_MS, menuShots } from "@/lib/paintings";

const REDUCED = "(prefers-reduced-motion: reduce)";

function subscribeReduced(change: () => void) {
  const media = window.matchMedia(REDUCED);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}

/**
 * The app menu's background (docs/app-menu-redesign-plan.md): the owner's
 * paintings fill the window, each about fifteen seconds with a slow camera
 * move, in an order of their own for each launch. It waits while `held` (a
 * panel is open), while the window is hidden or a caption's summary is read;
 * under prefers-reduced-motion one painting stands still. The page's colour
 * veils the left, where the menu stands, and the foot, where the corners are,
 * in either theme; the caption of the painting on screen sits in the right
 * corner, its ⓘ opening what the place is.
 */
export default function MenuReel({ held = false }: { held?: boolean }) {
  const reduced = useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
  const [n, setN] = useState(0);
  // The order as the server drew it, shuffled for this launch from the second painting on.
  const [seed, setSeed] = useState(0);
  const shots = useMemo(() => menuShots(seed), [seed]);
  const [hidden, setHidden] = useState(false);
  const [reading, setReading] = useState(false);

  useEffect(() => {
    const update = () => setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  const paused = reduced || held || hidden || reading;
  useEffect(() => {
    if (paused) return;
    const next = setTimeout(() => {
      setN((k) => k + 1);
      setSeed((s) => s || 1 + Math.floor(Math.random() * 0x7fffffff));
    }, MENU_SHOT_MS);
    return () => clearTimeout(next);
  }, [n, paused]);

  const count = shots.length;
  const at = reduced ? 0 : n % count;
  const before = (n - 1 + count) % count;
  const after = (n + 1) % count;
  const shot = shots[at];

  return (
    <>
      <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden bg-night">
        {shots.map((s, i) => {
          const on = i === at;
          // The painting on, the one fading out under it, and the next, fetched while it waits unseen.
          if (!on && (reduced || (i !== before && i !== after))) return null;
          const drifting = !reduced && (on || (i === before && n > 0));
          return (
            <div
              key={s.painting ?? i}
              className="absolute inset-0 transition-opacity ease-in-out"
              style={{ opacity: on ? 1 : 0, transitionDuration: `${FADE_MS * 1.5}ms`, zIndex: on ? 2 : i === before ? 1 : 0 }}
            >
              <div
                className="absolute inset-0"
                style={{
                  animationName: drifting ? `reel-${s.move}` : "none",
                  animationDuration: `${MENU_SHOT_MS + 3 * FADE_MS}ms`,
                  animationTimingFunction: "linear",
                  animationFillMode: "both",
                  animationPlayState: paused ? "paused" : "running",
                }}
              >
                <Image src={s.src} alt="" fill sizes="100vw" unoptimized preload={i === 0} className="object-cover" style={{ objectPosition: s.focus ?? "50% 50%" }} />
              </div>
            </div>
          );
        })}
        {/* The page's colour over the left, where the menu stands, and over the foot; the whole window on a phone. */}
        <div className="absolute inset-0 z-[3] bg-page/75 md:bg-transparent md:bg-linear-to-r md:from-page/95 md:via-page/75 md:via-25% md:to-transparent md:to-60%" />
        <div className="absolute inset-x-0 bottom-0 z-[3] h-1/4 bg-linear-to-t from-page/70 to-transparent" />
      </div>
      {shot?.painting && (
        <p
          key={reduced ? "still" : n}
          className="text-right text-xs font-bold leading-snug text-ink animate-in fade-in duration-1000 md:max-w-sm md:text-sm md:text-white md:drop-shadow"
        >
          <TipWatch onChange={setReading}>
            <PaintingCaption id={shot.painting} />
          </TipWatch>
        </p>
      )}
    </>
  );
}
