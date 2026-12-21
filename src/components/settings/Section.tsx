"use client";

import { createContext, useContext, type ReactNode } from "react";
import { ui } from "@/components/ui/classes";
import type { SettingsTab } from "./SettingsClient";

/** The one tab shown, when the settings are a tab of the menu's settings window; null shows them all. */
export const ShownTab = createContext<SettingsTab | null>(null);

/**
 * One group of settings: a card on the settings page, a row between hairlines in the menu's settings window
 * (docs/app-menu-redesign-plan.md, decision 7) – its name on the left, its controls beside it.
 */
export function Section({ title, tab, children }: { title: string; tab: SettingsTab; children: ReactNode }) {
  const only = useContext(ShownTab);
  if (only && only !== tab) return null;
  if (only)
    return (
      <section className="grid gap-x-10 gap-y-3 border-b border-line py-[22px] md:grid-cols-[minmax(0,13rem)_minmax(0,1fr)]">
        <h3 className="text-[17px] font-black leading-snug tracking-[-0.015em] text-ink">{title}</h3>
        <div className="min-w-0">{children}</div>
      </section>
    );
  return (
    <section className={`${ui.card} p-5 md:p-6`}>
      <h2 className={`${ui.label} mb-4`}>{title}</h2>
      {children}
    </section>
  );
}
