"use client";

import { useEffect, useState, type ReactNode } from "react";
import { GlossaryText, HistoryNotes, TERM_WORD } from "@/components/ui/Term";
import Tip from "@/components/ui/Tip";
import { useI18n } from "@/i18n/useI18n";
import { loadPaintingTexts, type PaintingText } from "@/lib/paintings";

/** The painting's words in the page's language, once they have come (they are fetched apart from the page). */
function usePaintingText(id: string): PaintingText | undefined {
  const { locale } = useI18n();
  const [texts, setTexts] = useState<{ locale: string; all: Readonly<Record<string, PaintingText>> } | null>(null);
  useEffect(() => {
    let alive = true;
    void loadPaintingTexts(locale).then((all) => {
      if (alive) setTexts({ locale, all });
    });
    return () => {
      alive = false;
    };
  }, [locale]);
  return texts?.locale === locale ? texts.all[id] : undefined;
}

/**
 * A painting's caption (by default its own, or the words given) that opens,
 * on hover, focus or a tap, what the place is and what happens there – on
 * the loading screen and in the main page's reel. Its people, places and
 * events open their history notes, hint within hint. Until the words come,
 * the given words stand plain.
 */
export default function PaintingCaption({ id, children, className = "" }: { id: string; children?: ReactNode; className?: string }) {
  const text = usePaintingText(id);
  const shown = children ?? text?.caption;
  if (!text) return shown ? <span className={className}>{shown}</span> : null;
  return (
    <Tip
      label={text.caption}
      className={`${TERM_WORD} ${className}`}
      content={() => (
        <HistoryNotes>
          {text.summary.split("\n\n").map((paragraph, i) => (
            <p key={i} className={i > 0 ? "mt-1.5" : undefined}>
              <GlossaryText text={paragraph} />
            </p>
          ))}
        </HistoryNotes>
      )}
    >
      {shown}
    </Tip>
  );
}
