"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDate, formatDayMonth, yearOf } from "@/engine/calendar";
import { newGameId } from "@/engine/gameId";
import { loadMessages } from "@/i18n/tables";
import { useI18n } from "@/i18n/useI18n";
import { openPlayed, type PlayedGame } from "@/lib/played";
import { writeSave } from "@/lib/saves";

/**
 * Opening one of the played games the site ships (lib/played.ts), in the
 * visitor's language. On the site the game itself opens, kept in memory only
 * (a reload opens it again from its file); in the app (`copy`) a copy joins the
 * player's games, so a game played on from an earlier opening stays as it
 * was, the copy keeping the game's dice.
 *
 * `failed` says the game's file did not come; when the save's checks did not
 * come either – the network dropped, or the site was updated under an open tab
 * – trying again cannot help and a reload does, so `onCodeMissing` is told
 * instead, where the screen has a dialog for it.
 */
export function usePlayedGame({ copy, onCodeMissing }: { copy: boolean; onCodeMissing?: () => void }) {
  const { text, locale } = useI18n();
  const router = useRouter();
  const [opening, setOpening] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  /**
   * The save's checks, and the rest of the language the game waits for (the site's pages have only the first part,
   * i18n/pageStrings.ts), fetched when a played game is pointed at, so the click does not wait for them.
   */
  const warm = () => {
    void import("@/engine/schema").catch(() => undefined);
    void loadMessages(locale, true).catch(() => undefined);
  };

  const open = async (game: PlayedGame) => {
    setOpening(game.file);
    setFailed(false);
    const checks = import("@/engine/schema").then(
      () => true,
      () => false,
    );
    try {
      const state = await openPlayed(game, locale);
      const now = new Date().toISOString();
      const opened = copy ? { ...state, id: newGameId(), seed: state.seed ?? state.id, createdAt: now, updatedAt: now } : state;
      await writeSave(opened, { cloud: "later" });
      router.push(`/play/${opened.id}`);
    } catch {
      if ((await checks) || !onCodeMissing) setFailed(true);
      else onCodeMissing();
      setOpening(null);
    }
  };

  /** The country a played game is played as, in the interface language. */
  const name = (game: PlayedGame) => text(game.name);

  /** The days a played game covers: "1–15 September 1939", "24 February – 24 November 2022" (the day comes first in all three languages). */
  const period = (game: PlayedGame) => {
    const to = formatDate(game.to, locale);
    if (game.from.slice(0, 7) === game.to.slice(0, 7)) return `${Number(game.from.slice(8, 10))}–${to}`;
    return `${yearOf(game.from) === yearOf(game.to) ? formatDayMonth(game.from, locale) : formatDate(game.from, locale)} – ${to}`;
  };

  return { opening, failed, open, warm, name, period };
}
