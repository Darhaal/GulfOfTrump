"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/engine/types";
import { useI18n } from "@/i18n/useI18n";
import { preloadImage } from "@/lib/preloadImage";
import { AUTHOR_PORTRAIT, loadLines, nextItem, quotesUpTo, readMs, type Lines, type QuoteLine, type ShownKind, type TipLine } from "@/lib/quotes";

const SEEN_KEY = "got_quotes_seen";
const TIPS_SEEN_KEY = "got_tips_seen";
/** How long a line takes to fade out before the next fades in. */
const LINE_FADE_MS = 1000;
/** How long a line stays after its last hint closes, before it fades. */
const LINGER_MS = 1500;

function readSeen(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function writeSeen(key: string, seen: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(seen));
  } catch {
    // Not remembered: a line may come round again sooner.
  }
}

type ShownLine = ({ kind: "quote"; quote: QuoteLine } | { kind: "tip"; tip: TipLine }) & { n: number };
type Pick = NonNullable<ReturnType<typeof nextItem>>;

/**
 * A line picked before its turn comes, with the lists of those seen it was picked from (as stored): it is shown only if
 * no wait has shown a line since, else another is picked. Picking it early lets its portrait come while the line before
 * is read, or, for a turn's first line, while the player writes orders.
 */
interface Ahead {
  pick: Pick;
  from: string;
}

const seenNow = () => ({ quotes: readSeen(SEEN_KEY), tips: readSeen(TIPS_SEEN_KEY) });

/**
 * The line after `last` among those said by `date`, picked from the lists `seen` (those stored, unless the lines before
 * it are picked ahead too) and its portrait fetched; not counted seen until shown.
 */
function pickAhead(lines: Lines, date: string, last: ShownKind | null, seen = seenNow()): Ahead | null {
  const quotes = quotesUpTo(lines.quotes, date);
  const pick = nextItem({ quotes: quotes.map((q) => q.id), tips: lines.tips.map((x) => x.id) }, seen, last);
  if (!pick) return null;
  const portrait = pick.kind === "quote" ? quotes.find((q) => q.id === pick.id)?.portrait : AUTHOR_PORTRAIT;
  if (portrait) preloadImage(portrait);
  return { pick, from: JSON.stringify(seen) };
}

/** How many of the turn's lines are picked before it: the first is read for several seconds while the server is busiest. */
const PRIMED = 2;
/** The turn's first lines, picked while the player writes orders (primeLines), for its date and language; one per page. */
let primed: { date: string; locale: Locale; lines: Ahead[] } | null = null;

/**
 * Picks the next turn's first lines ahead and fetches their portraits, while the game waits for orders: once the turn
 * is sent, the server writing it answers little else (owner, 1 December: the turn's window stood black at its 6th
 * second, its portrait an empty arch). Again whenever the date or the lines seen have changed; a failed fetch of the
 * lines leaves them to the turn.
 */
export function primeLines(date: string, locale: Locale): void {
  if (primed && primed.date === date && primed.locale === locale && primed.lines[0]?.from === JSON.stringify(seenNow())) return;
  void loadLines(locale).then((lines) => {
    const chain: Ahead[] = [];
    let seen = seenNow();
    let last: ShownKind | null = null;
    while (chain.length < PRIMED) {
      const ahead = pickAhead(lines, date, last, seen);
      if (!ahead) break;
      chain.push(ahead);
      seen = ahead.pick.seen;
      last = ahead.pick.kind;
    }
    primed = { date, locale, lines: chain };
  });
}

/**
 * The lines a wait shows (TurnQuote, LoadingScreen): a line said before the game's date, by one of its statesmen or
 * a writer or thinker of any age, then now and then a small tip from the author, by turns, each staying as long as it
 * takes to read (readMs) and fading out gently, none repeated until all have been shown – one seen-list for every wait.
 * Each next line is picked while the one before is read, so its portrait has come by its time; `primed` starts with the
 * lines primeLines picked for the turn. `onHeld` holds the line while a hint on it is open (TipWatch); it goes on a
 * moment after the hint closes. Without a date (a game not read yet) no line comes: any line could be from after the
 * game's day.
 */
export function useLines(
  date: string | undefined,
  { primed: fromPrimed = false }: { primed?: boolean } = {},
): { shown: ShownLine | null; leaving: boolean; onHeld: (on: boolean) => void } {
  const { locale } = useI18n();
  const [shown, setShown] = useState<ShownLine | null>(null);
  const [leaving, setLeaving] = useState(false);
  const last = useRef<ShownKind | null>(null);
  const count = useRef(0);
  const ahead = useRef<Ahead | null>(null);
  // A hint on the line or its painting is open: the line waits; `waiting` is how it goes on once the hint closes.
  const held = useRef(false);
  const waiting = useRef<(() => void) | null>(null);
  const onHeld = useCallback((on: boolean) => {
    held.current = on;
    const go = waiting.current;
    if (on || !go) return;
    waiting.current = null;
    go();
  }, []);

  useEffect(() => {
    if (!date) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = async () => {
      const lines = await loadLines(locale);
      if (!alive) return;
      const quotes = quotesUpTo(lines.quotes, date);
      // The line picked ahead – one of the turn's primed lines, then the one picked while the last was read – if no
      // wait has shown another since; else one picked now.
      const queue = fromPrimed && primed?.date === date && primed.locale === locale ? primed.lines : null;
      const early = queue?.shift() ?? ahead.current;
      const from = JSON.stringify(seenNow());
      if (queue && early?.from !== from) queue.length = 0;
      ahead.current = null;
      const next =
        early?.from === from ? early.pick : nextItem({ quotes: quotes.map((q) => q.id), tips: lines.tips.map((x) => x.id) }, seenNow(), last.current);
      if (!next) return;
      const quote = next.kind === "quote" ? quotes.find((q) => q.id === next.id) : undefined;
      const tip = next.kind === "tip" ? lines.tips.find((x) => x.id === next.id) : undefined;
      if (!quote && !tip) return;
      writeSeen(SEEN_KEY, next.seen.quotes);
      writeSeen(TIPS_SEEN_KEY, next.seen.tips);
      last.current = next.kind;
      setLeaving(false);
      const n = count.current++;
      setShown(quote ? { kind: "quote", quote, n } : { kind: "tip", tip: tip!, n });
      // The line after this one, unless primed, picked now so its portrait comes while this one is read.
      if (!queue?.length) ahead.current = pickAhead(lines, date, next.kind);
      // Read in comfort, then a gentle fade before the next.
      const leave = () => {
        if (!alive) return;
        setLeaving(true);
        timer = setTimeout(() => void show(), LINE_FADE_MS);
      };
      timer = setTimeout(
        () => {
          if (!alive) return;
          if (held.current) waiting.current = () => (timer = setTimeout(leave, LINGER_MS));
          else leave();
        },
        readMs(quote ? quote.text : tip!.text),
      );
    };
    void show();
    return () => {
      alive = false;
      waiting.current = null;
      clearTimeout(timer);
    };
  }, [date, locale, fromPrimed]);

  return { shown, leaving, onHeld };
}
