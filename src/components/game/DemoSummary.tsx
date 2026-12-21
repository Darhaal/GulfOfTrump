"use client";

import { Download, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import Dialog from "@/components/ui/Dialog";
import { ui } from "@/components/ui/classes";
import { changedRegions } from "@/components/map/overlays";
import { drawMap, focusView, homeLand, pageFont, prepareMap, type PreparedMap, type View } from "@/components/map/picture";
import { DOWNLOAD_URL } from "@/constants/app";
import { formatDate } from "@/engine/calendar";
import { mapFrames } from "@/engine/history";
import type { GameState } from "@/engine/types";
import { useI18n } from "@/i18n/useI18n";
import { gaEvent } from "@/lib/analytics";
import { localePath } from "@/lib/localePath";
import type { RegionTopology } from "@/lib/maps";

/** The pictures' size: small, two side by side in the card. */
const W = 800;
const H = 450;
/** How close the pictures may come: a war zone of a few provinces fills them. */
const ZOOM = 24;
/** The chronicle's lines the card keeps: the turns' headlines, the latest last. */
const LINES = 10;

/**
 * The end of the demo on the site (engine/tutorial.ts demoOver): the map at
 * the start and now, the chronicle's headlines, and the way on – the game to
 * download, or the demo again. The game goes no further here and is not
 * carried into the app.
 */
export default function DemoSummary({ state, topology, onClose }: { state: GameState; topology: RegionTopology; onClose: () => void }) {
  const { t, text, locale } = useI18n();
  const frames = useMemo(() => mapFrames(state), [state]);
  const before = useRef<HTMLCanvasElement>(null);
  const after = useRef<HTMLCanvasElement>(null);
  const [setup, setSetup] = useState<{ map: PreparedMap; view: View; font: string } | null>(null);

  // Counted once a game: the demo played to its end.
  useEffect(() => {
    gaEvent("demo_end", { turns: state.chronicle.length });
  }, [state.id, state.chronicle.length]);

  // The camera on the war zone: the player's land that was fought over, held
  // by the enemy or changed hands, at the start or now – not the whole
  // country, and not the rest of the world's moves, which would pull the view
  // out to a continent. A game with no war looks at the player's land.
  useEffect(() => {
    let alive = true;
    (async () => {
      await document.fonts?.ready;
      if (!alive) return;
      const map = prepareMap(topology, W, H);
      const start = frames[0].regions;
      const end = frames.at(-1)!.regions;
      const player = state.player;
      const theirs = (id: string) => [start[id], end[id]].some((r) => r && (r.owner === player || r.controller === player));
      const fought = (id: string) => [start[id], end[id]].some((r) => r && (r.owner === player || r.controller === player || r.contested === player) && (r.contested !== undefined || r.owner !== r.controller));
      const focus = new Set([...frames.flatMap((f) => (f.entry ? changedRegions(f.entry.applied) : [])).filter(theirs), ...Object.keys(end).filter(fought)]);
      if (!focus.size) for (const id of homeLand(map, start, player)) focus.add(id);
      setSetup({ map, view: focusView(map, focus, { x: 0, y: 0, w: W, h: H }, ZOOM), font: pageFont() });
    })();
    return () => {
      alive = false;
    };
  }, [topology, frames, state.player]);

  useEffect(() => {
    if (!setup) return;
    for (const [canvas, frame] of [
      [before.current, frames[0]],
      [after.current, frames.at(-1)],
    ] as const) {
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx || !frame) continue;
      canvas.width = W;
      canvas.height = H;
      drawMap(ctx, setup.map, {
        regions: frame.regions,
        color: (tag) => state.countries[tag]?.color,
        name: (tag) => text(state.countries[tag]?.name ?? tag),
        view: setup.view,
        player: state.player,
        font: setup.font,
      });
    }
  }, [setup, frames, state.countries, state.player, text]);

  const lines = state.chronicle.slice(-LINES);
  const first = frames[0];
  const last = frames.at(-1);

  return (
    <Dialog open onClose={onClose} title={t("demo.end.title")} wide>
      <p className="text-sm leading-relaxed text-muted">{t("demo.end.lead", { n: state.chronicle.length })}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {(
          [
            [before, t("demo.end.before"), first?.date],
            [after, t("demo.end.after"), last?.date],
          ] as const
        ).map(([ref, label, date]) => (
          <figure key={label} className="min-w-0">
            <canvas ref={ref} width={W} height={H} className="aspect-video w-full rounded-xl border border-line bg-sea" aria-label={label} />
            <figcaption className={`${ui.label} mt-1.5`}>
              {label}
              {date ? ` · ${formatDate(date, locale)}` : ""}
            </figcaption>
          </figure>
        ))}
      </div>
      {lines.length > 0 && (
        <section className="mt-4">
          <div className={`${ui.label} mb-1.5`}>{t("demo.end.chronicle")}</div>
          <ol className="grid gap-1 text-sm">
            {lines.map((e) => (
              <li key={e.turn} className="flex gap-2">
                <span className="w-6 shrink-0 text-right font-bold tabular-nums text-muted">{e.turn}</span>
                <span className="min-w-0 flex-1 text-ink">{e.headline}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
      <p className="mt-4 text-sm leading-relaxed text-muted">{t("demo.end.note")}</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <a href={DOWNLOAD_URL} target="_blank" rel="noopener noreferrer" className={`${ui.primary} px-4 py-2.5 text-xs`}>
          <Download className="h-4 w-4" />
          {t("demo.end.download")}
        </a>
        <Link href={localePath(locale, "/new/2022/tutorial")} className={`${ui.secondary} px-4 py-2.5 text-xs`}>
          <RotateCcw className="h-4 w-4" />
          {t("demo.end.again")}
        </Link>
      </div>
    </Dialog>
  );
}
