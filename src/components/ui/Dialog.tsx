"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/i18n/useI18n";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  /** For two columns side by side: a live meeting with an adviser beside it. */
  huge?: boolean;
  /**
   * For the turn's newspaper over the map: one page at a time, a sheet as wide as reads well, and always as tall as it
   * may be – a page shorter than the window, or a front page still being set, leaves room under it rather than moving
   * the sheet's top as it fills (PM, 19 December: on a phone the sheet rose as the front page printed).
   */
  paper?: boolean;
  /** What the tour and the tutorial's guide call the panel, to point at it (components/game/Tour.tsx). */
  tourId?: string;
  /**
   * A panel over the app's menu (docs/app-menu-redesign-plan.md): large, its surface partly see-through, the whole
   * window under 768 px; the children lay out and scroll their own parts.
   */
  panel?: boolean;
  /**
   * A panel's own top bar in place of its title row (the Library windows, decision 7): the mark, the name and the
   * windows as tabs, with ✕ at its end. The title is still read out as the dialog's name.
   */
  bar?: ReactNode;
}

/** The dialogs open, the last on top: Escape closes only the top one (a picker opened from a dialog). */
const openDialogs: symbol[] = [];

/**
 * The app's own modal — never window.confirm. Escape and the backdrop close it.
 * It is drawn into the page's body, so a parent with a filter or transform
 * (the blurred sticky header) cannot clip it to its own box. One may open
 * over another; Escape closes the top one.
 */
export default function Dialog({ open, onClose, title, children, footer, wide, huge, paper, tourId, panel, bar }: DialogProps) {
  const { t } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  // The title names the dialog for screen readers.
  const titleId = useId();
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const me = Symbol("dialog");
    openDialogs.push(me);
    // What had the focus (the button that opened it, or a dialog below), given back on closing.
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && openDialogs.at(-1) === me) close.current();
    };
    window.addEventListener("keydown", onKey);
    box.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      openDialogs.splice(openDialogs.indexOf(me), 1);
      // Only when nothing else took it (the dialog's own content is gone): a field shown on closing keeps its focus.
      if (before?.isConnected && (!document.activeElement || document.activeElement === document.body)) before.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;
  const dialog = (
    <div className={`fixed inset-0 z-50 flex justify-center p-0 ${panel ? "items-stretch" : "items-end sm:items-center sm:p-6"}`}>
      <div className="absolute inset-0 bg-scrim/50 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose} />
      <div
        ref={box}
        data-tour={tourId}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`relative w-full ${
          panel
            ? `h-dvh animate-in fade-in ${bar ? "bg-page" : "bg-surface/95 backdrop-blur-xl"}`
            : `${paper ? "h-[92vh] sm:max-w-[52rem]" : huge ? "sm:max-w-4xl" : wide ? "sm:max-w-2xl" : "sm:max-w-md"} max-h-[92vh] sheet rounded-t-[24px] sm:rounded-[24px] border border-line shadow-2xl shadow-shade/10 animate-in fade-in zoom-in-95`
        } flex flex-col outline-none duration-200`}
      >
        {bar ? (
          // The Library's bar: under 768 px the window tabs wrap under the name, ✕ stays at the end of the first line.
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1 px-[clamp(20px,4vw,60px)] pt-3 pb-1 md:pt-5 md:pb-3">
            <div id={titleId} className="sr-only">
              {title}
            </div>
            {bar}
            <button type="button" onClick={onClose} aria-label={t("common.close")} className="ml-auto grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-surface/80 text-muted transition-colors hover:border-ink hover:text-ink">
              <X className="h-5 w-5" />
            </button>
          </div>
        ) : (
        <div className={panel ? "border-b border-divider" : "flex justify-between gap-4 px-5 border-b border-divider items-start pt-5 pb-3"}>
          <div className={panel ? "mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3 md:px-6 md:py-4" : "contents"}>
            <div id={titleId} className={`font-black text-ink tracking-tight leading-tight ${panel ? "text-xl md:text-2xl" : "text-lg"}`}>
              {title}
            </div>
            <button type="button" onClick={onClose} aria-label={t("common.close")} className={`group rounded-lg hover:bg-warm ${panel ? "p-1.5" : "-m-1 p-1"}`}>
              <X className={`text-muted group-hover:text-ink ${panel ? "h-6 w-6" : "h-5 w-5"}`} />
            </button>
          </div>
        </div>
        )}
        {/* The paper's bar of pages lies at the foot of its window over the page (game/paper/Newspaper.tsx), so no padding goes under it, and what gets the focus is brought above it. */}
        <div className={panel ? "flex-1 min-h-0" : `flex-1 overflow-y-auto px-5 ${paper ? "flex flex-col scroll-pb-14 pt-4" : "py-4"}`}>{children}</div>
        {footer && <div className="px-5 pb-5 pt-3 border-t border-divider">{footer}</div>}
      </div>
    </div>
  );
  return typeof document === "undefined" ? dialog : createPortal(dialog, document.body);
}
