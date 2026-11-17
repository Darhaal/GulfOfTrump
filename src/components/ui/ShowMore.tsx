"use client";

import { type ReactNode, useState } from "react";
import { useI18n } from "@/i18n/useI18n";
import { ui } from "./classes";

/** How many items of a long list are drawn at first, and how many more each click adds. */
export const FIRST = 5;

/** A button that draws more of a long list: how many are left. */
export function ShowMore({ left, onMore }: { left: number; onMore: () => void }) {
  const { t } = useI18n();
  return (
    <button type="button" onClick={onMore} className={`${ui.secondary} w-full px-3 py-1.5 text-2xs`}>
      {t("list.more", { left })}
    </button>
  );
}

/** The first `step` items of a list and, when there are more, a button that draws `step` more: long lists slow the panels down. */
export function useMore<T>(items: readonly T[], step = FIRST): { shown: readonly T[]; more: ReactNode } {
  const [count, setCount] = useState(step);
  if (items.length <= count) return { shown: items, more: null };
  return { shown: items.slice(0, count), more: <ShowMore left={items.length - count} onMore={() => setCount((c) => c + step)} /> };
}

/**
 * A long list drawn a few items at a time (useMore) where a hook cannot be
 * called – inside a list's own items: `children` draws the shown items, the
 * button follows them.
 */
export function Limited<T>({ items, step = FIRST, children }: { items: readonly T[]; step?: number; children: (shown: readonly T[]) => ReactNode }) {
  const { shown, more } = useMore(items, step);
  return (
    <>
      {children(shown)}
      {more}
    </>
  );
}
