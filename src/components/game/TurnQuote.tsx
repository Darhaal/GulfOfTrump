"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import PaintingCaption from "@/components/PaintingCaption";
import { GlossaryText, NoteName } from "@/components/ui/Term";
import { TipWatch } from "@/components/ui/Tip";
import type { Locale } from "@/engine/types";
import { useI18n } from "@/i18n/useI18n";
import { paintingFor } from "@/lib/paintings";
import { preloadImage } from "@/lib/preloadImage";
import { AUTHOR_PORTRAIT } from "@/lib/quotes";
import { BioCard, usePersonBio } from "./PersonBio";
import { ARCH } from "./Portrait";
import { primeLines, useLines } from "./useLines";

/** The window's own dusk, warm as the paintings' lamplight, where a painting or portrait has not come yet. */
const DUSK = "bg-[radial-gradient(ellipse_at_50%_35%,color-mix(in_oklab,var(--color-accent)_30%,var(--color-night)),var(--color-night)_90%)]";

/** How many of the turn's paintings are fetched before it: those of its first lines and the next. */
const PRIMED_PAINTINGS = 3;

/**
 * The next turn's first paintings and lines, with their portraits, fetched while the game waits for orders (GameClient):
 * once the turn is sent the server writing it has little time for pictures, and the window stood black at its 6th
 * second, its second line's painting and portrait asked for then (owner, 1 December).
 */
export function primeTurn(date: string, locale: Locale): void {
  for (let n = 0; n < PRIMED_PAINTINGS; n++) preloadImage(paintingFor(date, n).src);
  primeLines(date, locale);
}

/**
 * The turn's window over the map while the turn is written: one of the
 * owner's paintings (lib/paintings.ts), of the game's era or before it, fills
 * the whole window under a night veil; `status` (what is being written, the
 * time taken, Read and Cancel) stands over its top, and over its foot a line
 * said before the game's date, by one of its statesmen or a writer or thinker
 * of any age, then a small tip from the author, by turns (useLines), each
 * staying as long as it takes to read and fading out gently with its
 * painting. The first painting and line are fetched before the turn
 * (primeTurn), each next while the one before is read; one that has not come
 * yet leaves the window's warm dusk, and comes up over it once it has. The
 * caption opens what the place is; a tip's marked words open their glossary
 * hints, hint within hint, and while any hint is open the line stays. The
 * same in both themes: light type on the veiled painting.
 */
export default function TurnQuote({ date, status }: { date: string; status: ReactNode }) {
  const { t, locale } = useI18n();
  const { shown, leaving, onHeld } = useLines(date, { primed: true });
  // The paintings and portraits that have come: until then each leaves the dusk under it.
  const [came, setCame] = useState<ReadonlySet<string>>(() => new Set());
  const arrived = (src: string) => setCame((all) => (all.has(src) ? all : new Set(all).add(src)));
  const n = shown?.n;
  // The speaker's card on their portrait (PersonBio.tsx); the author's own tips have none.
  const speaker = shown?.kind === "quote" ? { id: shown.quote.person, name: shown.quote.name } : { name: "" };
  const speakerBio = usePersonBio(speaker);
  // The next line's painting fetched while this one is read.
  useEffect(() => {
    if (n !== undefined) preloadImage(paintingFor(date, n + 1).src);
  }, [date, n]);

  // Until the first line comes, the status on the dusk alone.
  if (!shown) return <div className={`absolute inset-0 flex flex-col overflow-y-auto ${DUSK}`}>{status}</div>;

  const fade = `animate-in fade-in duration-1000 transition-opacity ${leaving ? "opacity-0" : "opacity-100"}`;
  const painting = paintingFor(date, shown.n);
  const key = shown.kind === "tip" ? `tip-${shown.tip.id}` : shown.quote.id;
  const face = shown.kind === "tip" ? AUTHOR_PORTRAIT : shown.quote.portrait;
  const portrait = `relative h-[55px] w-11 shrink-0 ${ARCH} border border-white/25 ${DUSK} object-cover object-top shadow-sm shadow-shade/40 sm:h-20 sm:w-16`;
  const comes = (src: string) => `transition-opacity duration-700 ${came.has(src) ? "opacity-100" : "opacity-0"}`;
  const caption = "mt-2 text-xs font-black uppercase tracking-wider text-white/70";
  const [open, close] = locale === "en" ? ["“", "”"] : ["«", "»"];
  const words =
    shown.kind === "tip" ? (
      <div className="min-w-0">
        <p className="text-sm font-medium leading-snug text-white sm:text-xl">
          <GlossaryText text={shown.tip.marked ?? shown.tip.text} />
        </p>
        <figcaption className={caption}>{t("quote.tip")}</figcaption>
      </div>
    ) : (
      <div className="min-w-0">
        <blockquote className="font-serif text-base italic leading-snug text-white sm:text-2xl">
          {open}
          {shown.quote.text}
          {close}
        </blockquote>
        <figcaption className={caption}>
          <NoteName id={shown.quote.person}>{shown.quote.name}</NoteName>, {shown.quote.when}
        </figcaption>
      </div>
    );

  return (
    <div className={`absolute inset-0 overflow-hidden ${DUSK}`}>
      {/* The painting under a veil dark at the top for the status and at the foot for the line, lighter between. */}
      <div key={`painting-${key}`} className={`absolute inset-0 ${fade}`}>
        <Image
          src={painting.src}
          alt=""
          fill
          sizes="(min-width: 1024px) 70vw, 100vw"
          unoptimized
          loading="eager"
          fetchPriority="high"
          onLoad={() => arrived(painting.src)}
          className={`object-cover ${comes(painting.src)}`}
          style={{ objectPosition: painting.focus }}
        />
        <div className="absolute inset-0 bg-linear-to-t from-night/95 via-night/25 via-55% to-night/80" />
      </div>
      <div className="relative flex h-full flex-col overflow-y-auto">
        {status}
        <TipWatch onChange={onHeld}>
          <figure key={key} className={`mt-auto flex flex-col gap-3 p-4 text-left sm:gap-4 sm:p-8 ${fade}`}>
            <div className="flex max-w-3xl items-start gap-3 sm:gap-5">
              {/* The arch stands on the dusk; the face comes up in it once it has come. */}
              <BioCard who={speaker} bio={speakerBio} className={ARCH}>
                <span className={`${portrait} overflow-hidden`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- a small static portrait */}
                  <img src={face} alt="" width={64} height={80} draggable={false} onLoad={() => arrived(face)} className={`h-full w-full object-cover object-top ${comes(face)}`} />
                </span>
              </BioCard>
              {words}
            </div>
            <div className="self-end text-xs font-bold text-white/75 drop-shadow">
              <PaintingCaption id={painting.id} />
            </div>
          </figure>
        </TipWatch>
      </div>
    </div>
  );
}
