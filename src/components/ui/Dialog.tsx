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
  /** What the tour and the tutorial's guide call the panel, to point at it (components/game/Tour.tsx). */
  tourId?: string;
}

/** The dialogs open, the last on top: Escape closes only the top one (a picker opened from a dialog). */
const openDialogs: symbol[] = [];

/**
 * The app's own modal — never window.confirm. Escape and the backdrop close it.
 * It is drawn into the page's body, so a parent with a filter or transform
 * (the blurred sticky header) cannot clip it to its own box. One may open
 * over another; Escape closes the top one.
 */
export default function Dialog({ open, onClose, title, children, footer, wide, huge, tourId }: DialogProps) {
  const { t } = useI18n();
  const panel = useRef<HTMLDivElement>(null);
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
    panel.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      openDialogs.splice(openDialogs.indexOf(me), 1);
      // Only when nothing else took it (the dialog's own content is gone): a field shown on closing keeps its focus.
      if (before?.isConnected && (!document.activeElement || document.activeElement === document.body)) before.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;
  const dialog = (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div className="absolute inset-0 bg-scrim/50 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose} />
      <div
        ref={panel}
        data-tour={tourId}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`relative w-full ${huge ? "sm:max-w-4xl" : wide ? "sm:max-w-2xl" : "sm:max-w-md"} max-h-[92vh] flex flex-col sheet border border-line rounded-t-[24px] sm:rounded-[24px] shadow-2xl shadow-shade/10 outline-none animate-in fade-in zoom-in-95 duration-200`}
      >
        <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-3 border-b border-divider">
          <div id={titleId} className="text-lg font-black text-ink tracking-tight leading-tight">
            {title}
          </div>
          <button type="button" onClick={onClose} aria-label={t("common.close")} className="group -m-1 p-1 rounded-lg hover:bg-warm">
            <X className="w-5 h-5 text-muted group-hover:text-accent" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="px-5 pb-5 pt-3 border-t border-divider">{footer}</div>}
      </div>
    </div>
  );
  return typeof document === "undefined" ? dialog : createPortal(dialog, document.body);
}
