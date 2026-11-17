"use client";

import { Coffee, Heart, X } from "lucide-react";
import { useId, useSyncExternalStore } from "react";
import { ui } from "@/components/ui/classes";
import { keepWhole } from "@/components/ui/keepWhole";
import { SUPPORT_URL } from "@/constants/app";
import { useI18n } from "@/i18n/useI18n";
import { gaEvent } from "@/lib/analytics";

/** Hidden with its cross for the rest of the session (sessionStorage; this page's memory where there is none). */
const HIDDEN_KEY = "got_support_hidden";
let hiddenHere = false;
const hiddenListeners = new Set<() => void>();

function readHidden(): boolean {
  if (hiddenHere) return true;
  try {
    return window.sessionStorage.getItem(HIDDEN_KEY) === "1";
  } catch {
    return false;
  }
}

function subscribeHidden(listener: () => void): () => void {
  hiddenListeners.add(listener);
  return () => hiddenListeners.delete(listener);
}

function hide(): void {
  hiddenHere = true;
  try {
    window.sessionStorage.setItem(HIDDEN_KEY, "1");
  } catch {
    // kept for this page
  }
  for (const listener of hiddenListeners) listener();
}

/**
 * The author's support page (Ko-fi) as a card of its own – a heading, why it
 * helps, and the way there – where the owner asked for it to be seen
 * (16 Nov 2026): on the site's pages, and in the app on its front page and in
 * Settings, never on a game's own screen. A donation unlocks nothing (see
 * SUPPORT_URL). In the app (`dismissible`) its cross hides it for the session.
 * Search results quote the page, not this card (data-nosnippet). A click
 * counts as `support_click` with its place (docs/analytics.md); nothing while
 * SUPPORT_URL is empty.
 */
export default function SupportBanner({
  place,
  dismissible = false,
  className = "",
}: {
  place: "about" | "home" | "settings" | "page";
  dismissible?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const titleId = useId();
  const hidden = useSyncExternalStore(subscribeHidden, readHidden, () => false);
  if (!SUPPORT_URL || (dismissible && hidden)) return null;
  return (
    <aside data-nosnippet aria-labelledby={titleId} className={`${ui.card} relative flex flex-col gap-4 p-5 sm:flex-row sm:items-center md:p-6 ${className}`}>
      {/* The mark beside the words, on a phone too: the card stays a few lines tall. */}
      <div className={`flex min-w-0 flex-1 items-start gap-4 sm:items-center ${dismissible ? "pr-8 sm:pr-0" : ""}`}>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-page sm:h-12 sm:w-12 sm:rounded-2xl" aria-hidden>
          <Coffee className="h-5 w-5 text-accent sm:h-6 sm:w-6" />
        </span>
        <div className="min-w-0">
          <h2 id={titleId} className="text-lg font-black leading-tight tracking-tight text-ink md:text-xl">
            {t("support.title")}
          </h2>
          <p className="mt-1 text-sm font-medium leading-relaxed text-muted">{keepWhole(t("support.body"))}</p>
        </div>
      </div>
      <a
        href={SUPPORT_URL}
        target="_blank"
        rel="noreferrer"
        onClick={() => gaEvent("support_click", { place })}
        className={`${ui.primary} shrink-0 self-start px-5 py-3 text-xs sm:self-center ${dismissible ? "sm:mr-8" : ""}`}
      >
        <Heart className="h-4 w-4" aria-hidden />
        {keepWhole(t("support.button"))}
      </a>
      {dismissible && (
        <button
          type="button"
          onClick={hide}
          aria-label={t("support.hide")}
          title={t("support.hide")}
          className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-divider/60 hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </aside>
  );
}
