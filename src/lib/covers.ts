import type { ScenarioId } from "@/engine/types";

/**
 * The dates' covers (docs/app-menu-redesign-plan.md, decision 8): twelve of the owner's paintings, one per start date,
 * each repainted from a photograph of the date's own moment (.claude/handoff/paintings/PROMPTS-dates.md). The whole
 * subject sits in the middle 4:3 of the 16:9 picture, so the 16:10 posters and the 4:3 cards cut nothing that matters.
 * Each is public/paintings/<slug>.webp (1672×940) with a 720-wide copy for cards in public/paintings/small/, credited
 * in public/paintings/credits.json and captioned in i18n/paintings under the same slug.
 */
export const COVERS: Readonly<Record<ScenarioId, string>> = {
  "1914": "d1914-sarajevo",
  "1933": "d1933-reichstag",
  "1939": "d1939-warsaw",
  "1950": "d1950-task-force-smith",
  "1957": "d1957-sputnik-boys",
  "1964": "d1964-skyraider",
  "1973": "d1973-sinai",
  "1979": "d1979-taj-beg",
  "1991": "d1991-trolleybus",
  "1999": "d1999-bomb-loading",
  "2014": "d2014-helmet-shields",
  "2022": "d2022-irpin-bridge",
};

/**
 * A date's cover: by default the card's copy (the date choice, Load's posters, the played games, the tutorial's story,
 * the site's Dates tab), or the whole painting for a wide frame (Load's banner).
 */
export function coverOf(id: ScenarioId, size: "card" | "full" = "card"): string {
  return size === "full" ? `/paintings/${COVERS[id]}.webp` : `/paintings/small/${COVERS[id]}.webp`;
}
