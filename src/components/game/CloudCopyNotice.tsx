"use client";

import { CloudOff, Download, Layers, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Dialog from "@/components/ui/Dialog";
import { ui } from "@/components/ui/classes";
import { formatDateTime, formatDate, showsHour, yearOf } from "@/engine/calendar";
import type { GameState } from "@/engine/types";
import { useI18n } from "@/i18n/useI18n";
import { CLOUD_GAMES, isCut } from "@/lib/cloudPack";
import { checkCloud, keepThisCopy, nameAside, sendToCloud, takeCloudCopy, useCloudTrouble, type CloudTrouble } from "@/lib/saves";
import { stampOf } from "@/lib/stamps";

interface Props {
  state: GameState;
  /** The game as it stands now: the cloud answers after a wait, and the player may have played on meanwhile. */
  current: () => GameState | null;
  /** A request is under way: its answer belongs to the copy it was asked for, so the choice waits for it. */
  busy: boolean;
  /** This device's copy goes on, and may be sent over the cloud's from now on. */
  onKept: () => void;
  /** Downloads the game's file: what is left to a game the cloud has no room for. */
  onExport: () => void;
  /** Opens the game anew, as it is stored now: with what another tab has saved. */
  onReopen: () => void;
}

/** How long the reload onto the cloud's copy waits for the game kept beside it to be sent: past it the reload cuts that off, and the page it opens sends the game anew (lib/saves.ts sendDue). */
const KEPT_SEND_MS = 12_000;

/**
 * What the player is told of this game's cloud copy (lib/saves.ts CloudTrouble): a line over the map, and – where the
 * cloud's copy and this one have gone apart – the two side by side, to choose the one that goes on. The other is kept as
 * a game of its own, so neither choice loses a turn. Put off, the choice waits behind a small button – on a phone its icon
 * alone, at the right edge, where it stands over none of the map's own. The cloud is asked again whenever the tab comes back in front or the
 * browser online: that is when another device may have played on.
 *
 * A game another tab has gone on with is told of here too: the turns of this one go into a game of their own, which gets
 * its name from here (lib/saves.ts writeSave).
 */
export default function CloudCopyNotice({ state, current, busy, onKept, onExport, onReopen }: Props) {
  const { t, text, locale } = useI18n();
  const { id } = state;
  // Once the cloud's copy is taken there is nothing to tell of any more, but the page is still the one given up: the choice stays up until the reload.
  const [taking, setTaking] = useState<CloudTrouble | null>(null);
  const now = useCloudTrouble(id);
  const trouble = taking ?? now;
  // Put off, or closed: by the cloud's stamp, so a newer copy there is told of anew.
  const [closed, setClosed] = useState<string | null>(null);
  const [working, setWorking] = useState<"cloud" | "here" | null>(null);
  // The copy a choice did not work for, until the dialog is closed: where the cloud's is another one by now, the player is told that instead.
  const [failed, setFailed] = useState<string | null>(null);
  const name = state.title || `${text(state.countries[state.player]?.name ?? state.player)} · ${yearOf(state.date)}`;
  const asideTitle = t("game.cloud.nameTab", { name });
  useEffect(() => nameAside(id, asideTitle), [id, asideTitle]);

  const stands = useRef(current);
  useEffect(() => {
    stands.current = current;
  });
  useEffect(() => {
    const look = () => {
      if (document.visibilityState === "visible") void checkCloud(id, () => stands.current());
    };
    document.addEventListener("visibilitychange", look);
    window.addEventListener("online", look);
    return () => {
      document.removeEventListener("visibilitychange", look);
      window.removeEventListener("online", look);
    };
  }, [id]);

  if (!trouble) {
    // Settled elsewhere while the choice was made: the next one is not told of this one's failure.
    if (failed !== null) setFailed(null);
    return null;
  }
  const key = "updated_at" in trouble ? trouble.updated_at : trouble.kind;
  const line = "rounded-xl border sheet px-3 py-2.5 text-sm font-bold text-ink shadow-lg animate-in fade-in slide-in-from-top-2 flex items-start gap-2 pointer-events-auto";

  if (!("updated_at" in trouble)) {
    if (closed === key) return null;
    const Icon = trouble.kind === "elsewhere" ? Layers : CloudOff;
    return (
      <div role="status" className={`${line} border-line`}>
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
        <div className="flex-1">
          <p>{t(`game.cloud.${trouble.kind}`, { n: CLOUD_GAMES })}</p>
          {(trouble.kind === "tooBig" || trouble.kind === "full") && (
            <button type="button" onClick={onExport} className={`${ui.secondary} mt-2 px-3 py-2 text-xs`}>
              <Download className="h-3.5 w-3.5" />
              {t("game.export.save")}
            </button>
          )}
          {trouble.kind === "elsewhere" && (
            <button type="button" onClick={onReopen} disabled={busy} className={`${ui.secondary} mt-2 px-3 py-2 text-xs`}>
              {t("game.cloud.reopen")}
            </button>
          )}
        </div>
        <button type="button" onClick={() => setClosed(key)} aria-label={t("common.close")} className="text-xs font-black hover:underline">
          ×
        </button>
      </div>
    );
  }

  const choose = async (which: "cloud" | "here") => {
    const mine = current();
    if (!mine) return;
    const here = window.location.pathname;
    setWorking(which);
    setTaking(which === "cloud" ? trouble : null);
    setFailed(null);
    const done = which === "cloud" ? await takeCloudCopy(mine, t("game.cloud.nameHere", { name })) : await keepThisCopy(mine, t("game.cloud.nameThere", { name }));
    // The page still holds the copy given up, with its answers and notes on their way: the game opens anew.
    if (done && which === "cloud") {
      await Promise.race([sendToCloud(), new Promise((resolve) => setTimeout(resolve, KEPT_SEND_MS))]);
      // Left meanwhile, by the browser's Back: another page is not to be reloaded, and the game opens from the copy taken anyway.
      if (window.location.pathname === here) window.location.reload();
      return;
    }
    if (done) onKept();
    setTaking(null);
    setWorking(null);
    setFailed(done ? null : key);
  };
  const saved = (stamp: string) => t("game.cloud.saved", { time: new Date(stampOf(stamp)).toLocaleString(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) });
  const card = (which: "cloud" | "here", turn: number, date: string, stamp: string, short: boolean) => (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-page p-4">
      <div>
        <div className={ui.label}>{t(which === "cloud" ? "game.cloud.there" : "game.cloud.here")}</div>
        <div className="mt-1 text-base font-black text-ink">{t("game.turn", { n: turn })}</div>
        <div className="text-sm font-bold text-ink">{date}</div>
        <div className="mt-0.5 text-xs font-medium text-muted">{saved(stamp)}</div>
        {short && <div className="mt-1.5 text-xs font-bold text-ink">{t("game.cloud.isShort")}</div>}
      </div>
      <button
        type="button"
        onClick={() => void choose(which)}
        disabled={busy || working !== null}
        className={`${which === "cloud" && trouble.kind === "behind" ? ui.primary : ui.secondary} mt-auto w-full px-4 py-3 text-xs`}
      >
        {working === which && <Loader2 className="h-4 w-4 animate-spin" />}
        {t(which === "cloud" ? "game.cloud.takeThere" : "game.cloud.keepHere")}
      </button>
    </div>
  );

  return (
    <>
      <div role="status" className="self-center max-sm:self-end">
        <button
          type="button"
          onClick={() => setClosed(null)}
          disabled={busy}
          title={t("game.cloud.other")}
          className="sheet pointer-events-auto inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-xs font-black text-ink shadow-lg animate-in fade-in slide-in-from-top-2 hover:bg-divider disabled:opacity-60"
        >
          <CloudOff className="h-3.5 w-3.5 shrink-0 text-muted" />
          <span className="max-sm:sr-only">{t("game.cloud.title")}</span>
        </button>
      </div>
      <Dialog
        open={closed !== key && !busy}
        onClose={() => {
          if (working !== null) return;
          setClosed(key);
          setFailed(null);
        }}
        title={t("game.cloud.title")}
        wide
      >
        <p className="text-sm font-medium leading-relaxed text-ink">{t(`game.cloud.${trouble.kind}`)}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {card("cloud", trouble.turn, formatDate(trouble.game_date, locale), trouble.updated_at, Boolean(trouble.short))}
          {card("here", state.turn, showsHour(state) ? formatDateTime(state.date, state.hour, locale) : formatDate(state.date, locale), state.updatedAt, isCut(state))}
        </div>
        {failed !== null && (
          <p role="alert" className="mt-3 text-sm font-bold text-war">
            {t(failed === key ? "game.cloud.failed" : "game.cloud.changed")}
          </p>
        )}
      </Dialog>
    </>
  );
}
