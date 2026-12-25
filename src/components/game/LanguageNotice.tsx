"use client";

import { Loader2 } from "lucide-react";
import { createContext, useContext } from "react";
import { ui } from "@/components/ui/classes";
import { bioWith, cabinetWith, textsLanguage, textsOf, type Each } from "@/engine/otherTexts";
import type { BioNote, GameState } from "@/engine/types";
import type { MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/useI18n";

/**
 * A text the game master wrote in another language than the game's: one line that says so, and a way to have it
 * written again (engine/language.ts). Never rewritten by itself: on a model on the player's computer that is minutes
 * they did not choose, and on a plan it is their usage.
 */

/** Rewriting, as the game gives it to the panels inside: one at a time, by the id of what is written again. */
export interface Rewriter {
  /** What is being written again now, if anything. */
  busy: string | number | null;
  /** A game master is there to ask. */
  ready: boolean;
  /** Has the texts written again and puts what each now reads into the game, or gives it to the panel that keeps them; when none came, the game says so. */
  rewrite: (id: string, texts: string[], to: RewriteTo) => void;
}
export type RewriteTo = { onto: (state: GameState, each: Each) => GameState } | { put: (each: Each) => void };

export const RewriterContext = createContext<Rewriter | null>(null);

/** The line itself: what is said, and the button while nothing else is being written again – beside it, or `under` it where there is little room. */
export function RewriteLine({ words, busy, disabled, onRewrite, under = false, className = "" }: { words: MessageKey; busy: boolean; disabled: boolean; onRewrite: () => void; under?: boolean; className?: string }) {
  const { t } = useI18n();
  return (
    <div className={`flex ${under ? "flex-col items-start gap-1.5" : "items-center gap-3"} ${className}`}>
      <span className={`min-w-0 text-xs font-bold text-muted ${under ? "" : "flex-1"}`}>{t(words)}</span>
      {/* While its own texts are written it is off but keeps the keyboard's focus, which a disabled button loses. */}
      <button
        type="button"
        className={`${ui.secondary} shrink-0 px-3 py-1.5 text-xs aria-disabled:pointer-events-none aria-disabled:opacity-50`}
        disabled={disabled && !busy}
        aria-disabled={busy || undefined}
        onClick={busy ? undefined : onRewrite}
      >
        {busy ? (
          <span className="flex items-center gap-1.5">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {t("game.language.rewriting")}
          </span>
        ) : (
          t("game.language.rewrite")
        )}
      </button>
    </div>
  );
}

/**
 * The line over the texts of one of the other requests (engine/otherTexts.ts), as `texts`: rewritten, they go back into
 * the game or to the panel that keeps them (`to`). Nothing while they read in the game's language, or outside a game.
 */
export default function LanguageNotice({
  id,
  what,
  texts,
  to,
  under,
  className,
}: {
  id: string;
  what: "bio" | "answer" | "cabinet" | "candidates";
  texts: string[];
  to: RewriteTo;
  under?: boolean;
  className?: string;
}) {
  const { locale } = useI18n();
  const rewriter = useContext(RewriterContext);
  const language = rewriter && textsLanguage(texts, locale);
  if (!language) return null;
  return (
    <RewriteLine
      words={language === "whole" ? `game.language.${what}` : "game.language.words"}
      busy={rewriter.busy === id}
      disabled={rewriter.busy !== null || !rewriter.ready}
      onRewrite={() => rewriter.rewrite(id, texts, to)}
      under={under}
      className={className}
    />
  );
}

/**
 * The same over the government's people, in the cabinet, while its own texts are told of (otherTexts.ts cabinetSlips). The
 * biographies shown there meanwhile (`bios`, whose) are written again with them: one button for all the panel shows. It
 * stands under the sentence: the panel is too narrow for the two side by side.
 */
export function CabinetLanguage({ state, bios }: { state: GameState; bios: readonly string[] }) {
  const { locale } = useI18n();
  const onto = (now: GameState, each: Each) => bios.reduce((s, name) => bioWith(s, name, locale, each), cabinetWith(now, each));
  return <LanguageNotice id="cabinet" what="cabinet" texts={textsOf((each) => onto(state, each))} to={{ onto }} under />;
}

/** The same under a biography the save keeps. */
export function BioLanguage({ name, text, notes, under }: { name: string; text: string; notes?: readonly BioNote[]; under?: boolean }) {
  const { locale } = useI18n();
  return (
    <LanguageNotice
      id={`bio:${name}`}
      what="bio"
      texts={[text, ...(notes ?? []).flatMap((n) => [n.title, n.text])]}
      to={{ onto: (state, each) => bioWith(state, name, locale, each) }}
      under={under}
      className="mt-2"
    />
  );
}
