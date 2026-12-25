"use client";

import type { ReactNode } from "react";
import { TERM_WORD, TextTip } from "@/components/ui/Term";
import { byTaker, type Moved, type OfferOutcome } from "@/engine/peaceOffers";
import { provinceName } from "@/engine/provinces";
import type { GameState, MapIndex } from "@/engine/types";
import { useI18n } from "@/i18n/useI18n";

/** Provinces of a peace given by name; the rest are counted. */
const NAMED = 3;
/** Where the answer cannot be undone, up to this many are all named and none is left to the hint (PM, 24 December 2026). */
export const NAMED_FOR_GOOD = 10;

/** A line of a peace's land; `all` names every province where the line only counts some. */
export interface LandLine {
  text: string;
  all?: string;
}

/**
 * What a peace does to the land, in words: who gets what for good, what goes back, who leaves the war where it goes on
 * (engine/peaceOffers.ts OfferOutcome). For the war panel's offers and terms, and the question asked before a turn that
 * would end a war (EndWarDialog.tsx): the same lines, read from the same settlement.
 */
export function usePeaceLand(state: GameState, index: MapIndex | null): { landLines: (o: OfferOutcome, none: boolean, whole?: number) => LandLine[]; landList: (land: LandLine[]) => ReactNode } {
  const { t, text, locale } = useI18n();
  const name = (tag: string) => text(state.countries[tag]?.name ?? tag);
  const placeNames = (ids: string[]) => ids.map((id) => (index?.regions[id] ? provinceName(index.regions[id], locale) : id)).join(", ");
  const places = (ids: string[], whole: number) => (ids.length > whole ? t("terms.land.more", { names: placeNames(ids.slice(0, NAMED)), n: ids.length - NAMED }) : placeNames(ids));
  const moves = (kind: "ceded" | "back" | "left" | "ruled", moved: Moved[], whole: number): LandLine[] =>
    byTaker(moved).map((g) => ({ text: t(`terms.land.${kind}`, { to: name(g.to), what: places(g.ids, whole) }), ...(g.ids.length > whole ? { all: placeNames(g.ids) } : {}) }));

  /** What a peace does to the land, and who leaves the war where it goes on; `none` says so where no land moves, and a line of up to `whole` provinces names every one. */
  const landLines = (o: OfferOutcome, none: boolean, whole = NAMED) => {
    const land = [...moves("ceded", o.ceded, whole), ...moves("back", o.back, whole), ...moves("left", o.left, whole), ...moves("ruled", o.ruled ?? [], whole)];
    if (none && !land.length) land.push({ text: t("terms.land.none") });
    if (o.leaver) land.push({ text: o.leaver === state.player ? t("terms.land.you") : t("terms.land.they", { country: name(o.leaver) }) });
    return land;
  };
  const landList = (land: LandLine[]) => (
    <ul className="grid gap-0.5 text-xs font-medium leading-snug text-muted">
      {land.map(({ text, all }) => (
        <li key={text}>
          {all ? (
            <TextTip text={all} className={TERM_WORD}>
              {text}
            </TextTip>
          ) : (
            text
          )}
        </li>
      ))}
    </ul>
  );
  return { landLines, landList };
}
