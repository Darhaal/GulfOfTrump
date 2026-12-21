"use client";

import Image from "next/image";
import { Loader2 } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { ui } from "@/components/ui/classes";
import { APP_NAME } from "@/constants/app";
import type { MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/useI18n";

/**
 * The parts of the app's windows in the "Library" look, a game launcher's (docs/app-menu-redesign-plan.md,
 * decision 7): one top bar for Load, Settings and How to play, Load's banner veil, its shelves of poster cards.
 */

/** The windows' side gutter, as wide as the menu's. */
export const GUTTER = "px-[clamp(20px,4vw,60px)]";

/** The windows over the menu, in their tabs' order. */
export type LibraryWindow = "load" | "settings" | "help";
const WINDOWS: readonly [LibraryWindow, MessageKey][] = [
  ["load", "menu.load"],
  ["settings", "menu.settings"],
  ["help", "menu.howToPlay"],
];

/** The bar's mark, the name and the windows as tabs, the current one underlined in ink; Dialog adds ✕ at its end. */
export function LibraryBar({ current, onWindow }: { current: LibraryWindow; onWindow: (window: LibraryWindow) => void }) {
  const { t } = useI18n();
  return (
    <>
      <span className="flex items-center gap-2.5 whitespace-nowrap text-base font-black tracking-tight text-ink">
        <Image src="/brand/emblem.webp" alt="" width={30} height={30} unoptimized className="h-[30px] w-[30px] shrink-0" />
        {APP_NAME}
      </span>
      <nav aria-label={t("menu.windows")} className="order-last flex w-full gap-6 overflow-x-auto [scrollbar-width:none] md:order-none md:ml-2 md:w-auto">
        {WINDOWS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-current={id === current ? "page" : undefined}
            onClick={() => onWindow(id)}
            className={`shrink-0 whitespace-nowrap pt-2 pb-2.5 text-[15px] transition-colors ${
              id === current ? "font-black text-ink shadow-[inset_0_-2px_0_var(--color-ink)]" : "font-bold text-muted hover:text-ink"
            }`}
          >
            {t(label)}
          </button>
        ))}
      </nav>
    </>
  );
}

/**
 * The menu's veil over Load's cover, so the text sits on the page colour: from the left on a wide window, from below
 * on a narrow one, where the cover is a band at the top.
 */
export const VEIL = {
  "--veil":
    "linear-gradient(90deg, var(--color-page) 0%, color-mix(in srgb, var(--color-page) 90%, transparent) 26%, color-mix(in srgb, var(--color-page) 35%, transparent) 52%, transparent 72%), linear-gradient(0deg, var(--color-page) 0%, transparent 34%), linear-gradient(180deg, var(--color-page) 0%, transparent 18%)",
  "--veil-narrow":
    "linear-gradient(0deg, var(--color-page) 0%, color-mix(in srgb, var(--color-page) 40%, transparent) 50%, color-mix(in srgb, var(--color-page) 60%, transparent) 100%)",
} as CSSProperties;
export const VEIL_CLASS = "[background-image:var(--veil-narrow)] md:[background-image:var(--veil)]";

/** A shelf: its title and count or hint, then its cards in one row that scrolls sideways inside itself. */
export function Shelf({ title, note, children, className = "" }: { title: string; note?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`${GUTTER} pt-5 pb-1.5 ${className}`}>
      <div className="mb-3.5 flex items-baseline gap-3">
        <h2 className="text-[22px] font-black tracking-tight text-ink">{title}</h2>
        {note !== undefined && <span className={ui.label}>{note}</span>}
      </div>
      <div className="-mx-1.5 flex snap-x snap-proximity gap-[18px] overflow-x-auto px-1.5 pt-1.5 pb-[22px] [scrollbar-width:thin]">{children}</div>
    </section>
  );
}

/** One game on a shelf: its date's cover with the flag and a large year, then its name, date and turn. */
export function Poster({
  cover,
  flag,
  year,
  name,
  sub,
  note,
  on,
  small = false,
  busy = false,
  onChoose,
  onOpen,
  onWarm,
}: {
  cover: string;
  flag: ReactNode;
  year: number | string;
  name: string;
  sub: string;
  /** A line under the date and turn: the version of the game that wrote a save. */
  note?: string;
  on: boolean;
  small?: boolean;
  busy?: boolean;
  onChoose: () => void;
  onOpen: () => void;
  onWarm?: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onChoose}
      onDoubleClick={onOpen}
      onPointerEnter={onWarm}
      onFocus={onWarm}
      className={`group shrink-0 snap-start text-left outline-none ${small ? "w-[200px] md:w-[240px]" : "w-[240px] md:w-[300px]"}`}
    >
      <span
        className={`relative block aspect-[16/10] overflow-hidden rounded-2xl bg-night shadow-[0_16px_34px_-20px_rgb(0_0_0/0.6)] ${
          on ? "ring-2 ring-ink ring-offset-[3px] ring-offset-page" : "group-focus-visible:ring-2 group-focus-visible:ring-ink"
        }`}
      >
        <Image src={cover} alt="" fill unoptimized sizes="300px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
        <span className="absolute inset-0 bg-linear-to-t from-night/75 to-transparent to-55%" />
        <span className="absolute top-3 left-3 flex">{flag}</span>
        <b className={`absolute bottom-2 left-3.5 font-black leading-none tracking-[-0.055em] text-white tabular-nums ${small ? "text-[34px]" : "text-[42px]"}`}>{year}</b>
        {busy && <Loader2 className="absolute top-3 right-3 h-5 w-5 animate-spin text-white" />}
      </span>
      <span className="grid grid-cols-[14px_minmax(0,1fr)] gap-x-1.5 px-1 pt-3">
        <span aria-hidden className={`self-center text-[11px] text-ink transition-opacity ${on ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}>
          ▸
        </span>
        {/* Room under the name for its underline, which the truncation's clip would cut off. */}
        <span className={`truncate pb-1.5 text-base font-black leading-tight tracking-tight text-ink ${on ? "underline decoration-2 underline-offset-[5px]" : ""}`}>{name}</span>
        <span className="col-start-2 truncate text-[13px] font-medium text-muted tabular-nums">{sub}</span>
        {note && <span className="col-start-2 truncate text-[13px] font-medium text-muted tabular-nums">{note}</span>}
      </span>
    </button>
  );
}

/** A shelf's last cards: New game and Load a save, drawn in a dashed line. */
export function AddTile({ mark, title, hint, onClick, onWarm }: { mark: string; title: string; hint: string; onClick: () => void; onWarm?: () => void }) {
  return (
    <button type="button" onClick={onClick} onPointerEnter={onWarm} onFocus={onWarm} className="group w-[240px] shrink-0 snap-start self-start text-left outline-none md:w-[300px]">
      <span className="grid aspect-[16/10] place-items-center rounded-2xl border-[1.5px] border-dashed border-line px-4 text-center text-[13px] font-medium text-muted transition-colors group-hover:border-ink group-focus-visible:border-ink">
        <span>
          <span aria-hidden className="block text-[26px] font-black leading-none text-ink">
            {mark}
          </span>
          <b className="mt-1.5 block text-[15px] font-black text-ink">{title}</b>
          {hint}
        </span>
      </span>
    </button>
  );
}

/** Load's two places, this device and the cloud, as a pill of two; the chosen one in ink. */
export function WhereSwitch({ where, onWhere }: { where: "local" | "cloud"; onWhere: (where: "local" | "cloud") => void }) {
  const { t } = useI18n();
  return (
    <span role="radiogroup" aria-label={t("menu.load")} className="inline-flex gap-0.5 rounded-full border border-line bg-surface/80 p-1 backdrop-blur-sm">
      {(["local", "cloud"] as const).map((id) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={where === id}
          onClick={() => onWhere(id)}
          className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-bold transition-colors ${where === id ? "bg-ink text-on-ink" : "text-muted hover:text-ink"}`}
        >
          {t(id === "local" ? "home.local" : "home.cloud")}
        </button>
      ))}
    </span>
  );
}
