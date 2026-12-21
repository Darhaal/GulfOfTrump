import type { Locale } from "@/engine/types";
import { contentOf } from "@/i18n/content";

/**
 * The leaders of every start date in Russian and Ukrainian (i18n/leaders/ru.ts, uk.ts; the browser fetches only the
 * language it shows, i18n/content.ts). The game keeps a leader as the English line the scenario gives (the game
 * master reads it so); this is only how the interface shows it. A leader the game master puts in later, already in
 * the player's language, shows as it is. `tests/scenarios.test.ts` checks that every leader of every date is here.
 */

const own = (names: Readonly<Record<string, string>>, leader: string) => Object.prototype.hasOwnProperty.call(names, leader);

/** Whether the interface can show this leader in Russian and Ukrainian. */
export const hasLeaderName = (leader: string) => own(contentOf("ru").leaders, leader) && own(contentOf("uk").leaders, leader);

/** A leader as the interface shows it in this language. */
export function leaderName(leader: string, locale: Locale): string {
  if (locale === "en") return leader;
  const names = contentOf(locale).leaders;
  return own(names, leader) ? names[leader] : leader;
}
