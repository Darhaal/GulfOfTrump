"use client";

import { useCallback, useContext, useEffect, useSyncExternalStore } from "react";
import { usePreference } from "@/lib/preferences";
import { tr } from "@/engine/text";
import type { Locale, Text } from "@/engine/types";
import type { MessageKey } from "./messages";
import { GameNames } from "./gameNames";
import { RouteLocaleContext } from "./routeLocale";
import { hasMessages, loadMessages, onMessages, shownLocale, tableOf } from "@/i18n/tables";
import { translate } from "./translate";

export { translate };

/**
 * Billions of dollars in words of the locale, with `extra` more decimals than the short form: "$117 млрд" at 0,
 * "$117,2 млрд" at 1. A weekly turn moves a large economy by a fraction of a billion, which the short form hides.
 */
export function moneyText(locale: Locale, billions: number, extra = 0): string {
  const abs = Math.abs(billions);
  const sign = billions < 0 ? "−" : "";
  const n = (v: number, base: number) => v.toLocaleString(locale, { minimumFractionDigits: extra > 0 ? Math.min(3, base + extra) : 0, maximumFractionDigits: Math.min(3, base + extra) });
  if (abs >= 1000) return sign + translate(locale, "unit.money.trillion", { n: n(abs / 1000, 1) });
  if (abs >= 1) return sign + translate(locale, "unit.money.billion", { n: n(abs, abs >= 100 ? 0 : 1) });
  if (abs > 0 && abs < 0.0009995) return sign + translate(locale, "unit.money.thousand", { n: Math.round(abs * 1e6).toLocaleString(locale) });
  // Below $10 million a whole million is up to a third of the sum: a small country's contract of $1.5 million read "$2 M".
  const base = abs < 0.01 ? 1 : 0;
  const places = 10 ** (base + Math.min(1, extra));
  return sign + translate(locale, "unit.money.million", { n: n(Math.round(abs * 1000 * places) / places, base) });
}

/**
 * Two amounts with just enough decimals to tell them apart, and the change between them, signed:
 * {from: "$117,24 млрд", to: "$117,61 млрд", delta: "+$370 M"}. Equal amounts keep the short form.
 */
export function moneyChange(locale: Locale, from: number, to: number): { from: string; to: string; delta: string } {
  let extra = 0;
  while (extra < 3 && Math.abs(to - from) > 1e-9 && moneyText(locale, from, extra) === moneyText(locale, to, extra)) extra++;
  const d = to - from;
  return { from: moneyText(locale, from, extra), to: moneyText(locale, to, extra), delta: `${d >= 0 ? "+" : "−"}${moneyText(locale, Math.abs(d), Math.abs(d) >= 1 ? 1 : 0).replace(/^−/, "")}` };
}

/**
 * The interface language and helpers bound to it: the language of the page's
 * address on /ru and /uk (so the server renders it), the player's own choice
 * everywhere else (i18n/routeLocale.tsx keeps the two in step).
 */
export function useI18n() {
  const [preferred, setLocale] = usePreference("locale");
  const locale = useContext(RouteLocaleContext) ?? preferred;
  // The browser holds only the languages it has shown (i18n/tables.browser.ts): one chosen now is fetched, and the page reads
  // in the last one until it comes. On the server every language is in hand.
  const ready = useSyncExternalStore(
    onMessages,
    () => hasMessages(locale),
    () => true,
  );
  useEffect(() => {
    if (!ready) loadMessages(locale).catch(() => {});
  }, [ready, locale]);
  const shown = ready ? locale : shownLocale(locale);
  const t = useCallback((key: MessageKey, vars?: Record<string, string | number>) => translate(shown, key, vars), [shown]);
  // A name the game master gave reads in the reader's language once it was translated (engine/givenNames.ts shownName).
  const names = useContext(GameNames);
  const text = useCallback((value: Text | undefined) => (typeof value === "string" ? names?.[value]?.[locale] || value : tr(value, locale)), [names, locale]);
  /** Thousands of people, short: "340 тыс.", "1,2 млн", "38M". */
  const people = useCallback(
    (thousands: number) => {
      const n = (v: number, digits: number) => v.toLocaleString(locale, { maximumFractionDigits: digits });
      if (thousands < 1000) return translate(locale, "unit.thousand", { n: n(Math.max(1, Math.round(thousands)), 0) });
      const millions = thousands / 1000;
      return translate(locale, "unit.million", { n: n(millions, millions < 10 ? 1 : 0) });
    },
    [locale],
  );
  /** Billions of dollars, short: "$39 млрд", "$1,2 трлн", "$450 M". */
  const money = useCallback(
    (billions: number) => {
      const abs = Math.abs(billions);
      const sign = billions < 0 ? "−" : "";
      const n = (v: number) => v.toLocaleString(locale, { maximumFractionDigits: v >= 100 ? 0 : 1 });
      if (abs >= 1000) return sign + translate(locale, "unit.money.trillion", { n: n(abs / 1000) });
      if (abs >= 1) return sign + translate(locale, "unit.money.billion", { n: n(abs) });
      if (abs > 0 && abs < 0.0009995) return sign + translate(locale, "unit.money.thousand", { n: n(Math.round(abs * 1e6)) });
      return sign + translate(locale, "unit.money.million", { n: n(abs < 0.01 ? Math.round(abs * 10_000) / 10 : Math.round(abs * 1000)) });
    },
    [locale],
  );
  /** A number with the language's decimal mark, up to `digits` decimals: "1.4" in English, «1,4» in Russian and Ukrainian. */
  const num = useCallback((n: number, digits = 1) => n.toLocaleString(locale, { maximumFractionDigits: digits }), [locale]);
  /** Money with one more decimal, for figures a weekly turn moves by fractions: "$117,2 млрд", "$1,23 трлн". */
  const moneyFine = useCallback((billions: number) => moneyText(locale, billions, 1), [locale]);
  /** Two amounts told apart and the change between them (moneyChange). */
  const moneyMoved = useCallback((from: number, to: number) => moneyChange(locale, from, to), [locale]);
  return { locale, setLocale, t, text, people, money, moneyFine, moneyMoved, num };
}

/** A translated error message for a server error code, falling back to its English text. */
export function errorKey(code: string): MessageKey | null {
  const key = `error.${code}` as MessageKey;
  const table = tableOf("en");
  return table && key in table ? key : null;
}
