"use client";

import { useEffect, useState } from "react";
import { ui } from "@/components/ui/classes";
import { turnTotals, type TurnLog } from "@/engine/turnLog";
import type { SaveMeta } from "@/engine/types";
import { useI18n } from "@/i18n/useI18n";
import { localStore } from "@/lib/localSaves";
import { readTurnLogs } from "@/lib/turnLogs";

/** How many of this device's latest games the block tells. */
const GAMES = 3;

/** What a game's turns spent on the plan: each turn's tokens, and the whole game's. */
interface TokenUse {
  turns: { turn: number; tokens: number }[];
  total: number;
}

/** A game's token use from its turns' logs; a turn played again keeps only its last log (lib/turnLogs.ts). */
function tokenUse(logs: readonly TurnLog[]): TokenUse {
  const turns = [...logs]
    .sort((a, b) => a.turn - b.turn)
    .map((log) => {
      const totals = turnTotals(log);
      return { turn: log.turn, tokens: totals.input + totals.output };
    });
  return { turns, total: turns.reduce((sum, t) => sum + t.tokens, 0) };
}

/**
 * What the game master spent on the player's ChatGPT plan, quietly, in Settings (docs/master-and-engine-plan.md,
 * round 8): for this device's latest games, the last turn's tokens, a turn's on average and the whole game's, from
 * the turns' logs (lib/turnLogs.ts). Nothing of it shows in the game itself. Turns the offline game master wrote spent
 * nothing and say so.
 */
export default function TokenUseBlock() {
  const { t, text, locale } = useI18n();
  const [games, setGames] = useState<{ meta: SaveMeta; use: TokenUse }[] | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const list = await (await localStore()).list().catch(() => [] as SaveMeta[]);
      const latest = [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, GAMES);
      const read = await Promise.all(latest.map(async (meta) => ({ meta, use: tokenUse(await readTurnLogs(meta.id)) })));
      if (alive) setGames(read.filter((g) => g.use.turns.length > 0));
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (!games?.length) return null;
  const n = (v: number) => Math.round(v).toLocaleString(locale);
  return (
    <div className="grid gap-2.5 rounded-xl border border-line p-3">
      <div className={ui.label}>{t("tokens.title")}</div>
      {games.map(({ meta, use }) => {
        const last = use.turns.at(-1);
        const spent = use.total > 0;
        return (
          <div key={meta.id} className="grid gap-1">
            <div className="truncate text-xs font-black text-ink">
              {meta.title ?? text(meta.playerName)} · {t("game.turn", { n: meta.turn })}
            </div>
            {spent && last ? (
              <dl className="grid grid-cols-3 gap-2 text-2xs font-bold text-muted">
                <div>
                  <dt>{t("tokens.lastTurn")}</dt>
                  <dd className="text-xs font-black tabular-nums text-ink">{n(last.tokens)}</dd>
                </div>
                <div>
                  <dt>{t("tokens.perTurn")}</dt>
                  <dd className="text-xs font-black tabular-nums text-ink">{n(use.total / use.turns.length)}</dd>
                </div>
                <div>
                  <dt>{t("tokens.game")}</dt>
                  <dd className="text-xs font-black tabular-nums text-ink">{n(use.total)}</dd>
                </div>
              </dl>
            ) : (
              <p className="text-2xs font-bold text-muted">{t("tokens.offline")}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
