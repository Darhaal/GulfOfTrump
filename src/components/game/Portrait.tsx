"use client";

import Image from "next/image";
import { createContext, useContext, useState } from "react";
import { portraitSrc } from "@/engine/people";
import type { Gender } from "@/engine/types";
import { BioCard, useHasCard, usePersonBio } from "./PersonBio";

/** The year of the game on screen: the shadows of people without a portrait dress for its era. */
export const PortraitYear = createContext<number | undefined>(undefined);

/** The pictures the player brought for people (the leader's own photo, painted in oil), by person id and by "name:" (engine/partyEmblems.ts). */
export const PortraitImages = createContext<Record<string, string> | undefined>(undefined);

/** A little mirror's frame: an oval arch on top, soft corners below. */
export const ARCH = "rounded-[50%_50%_14px_14px/40%_40%_14px_14px]";

const SIZES = {
  xs: { w: 28, h: 28, box: "h-7 w-7", shape: "rounded-full" },
  sm: { w: 40, h: 40, box: "h-10 w-10", shape: "rounded-full" },
  avatar: { w: 44, h: 44, box: "h-11 w-11", shape: "rounded-full" },
  md: { w: 56, h: 70, box: "h-[70px] w-14", shape: ARCH },
  card: { w: 64, h: 80, box: "h-20 w-16", shape: ARCH },
  lg: { w: 72, h: 90, box: "h-[90px] w-[72px]", shape: ARCH },
  xl: { w: 96, h: 120, box: "h-[120px] w-24", shape: ARCH },
  hero: { w: 128, h: 160, box: "h-40 w-32", shape: ARCH },
} as const;

/**
 * A person's portrait in oil (public/portraits), loaded when it scrolls into
 * view; when they have none or the file is missing, a shadow of their sex
 * dressed for the game's era, fixed by their name. In the game, resting on it
 * opens the person's card where their biography is known (PersonBio.tsx).
 */
export default function Portrait({
  portrait,
  gender,
  name,
  size = "md",
  className = "",
}: {
  portrait?: string;
  gender?: Gender;
  name: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const year = useContext(PortraitYear);
  const own = useContext(PortraitImages);
  const who = { id: portrait, name, year };
  const bio = usePersonBio(who);
  const card = useHasCard(who, bio);
  const s = SIZES[size];
  // The player's own picture of this person comes first, then the game's portrait, then a shadow.
  const mine = own?.[portrait ?? ""] ?? own?.[`name:${name}`];
  const src = mine ?? (portrait && failed !== portrait ? portraitSrc({ portrait }) : portraitSrc({ gender, name, year }));
  return (
    <BioCard who={who} bio={bio} className={s.shape}>
      <Image
        src={src}
        alt={name}
        // The card names them; a browser's own tooltip would cover it.
        title={card ? undefined : name}
        width={s.w}
        height={s.h}
        unoptimized
        loading="lazy"
        draggable={false}
        onError={() => portrait && setFailed(portrait)}
        className={`${s.box} ${s.shape} shrink-0 border border-line/50 bg-night object-cover object-top ${className}`}
      />
    </BioCard>
  );
}
