"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, use, useCallback, useContext, useEffect, useRef, type ReactNode } from "react";
import type { Locale } from "@/engine/types";
import { isLocalizedPage, localePath, splitLocale } from "@/lib/localePath";
import { setPreference, usePreference } from "@/lib/preferences";
import { wholeStrings } from "@/i18n/pageStrings";
import { lastShown, loadMessages } from "@/i18n/tables";

/**
 * The language of the page's address: Russian under /ru, Ukrainian under
 * /uk, null on a bare address, where the player's own choice rules
 * (lib/localePath.ts). useI18n reads it first, so the server renders a /ru
 * page in Russian.
 */
export const RouteLocaleContext = createContext<Locale | null>(null);

/**
 * Keeps the address and the player's language in step: opening /ru sets
 * Russian for the whole app (a game begun from there is in Russian too), and
 * picking another language in Settings opens the same page at that
 * language's address.
 */
function Sync({ locale }: { locale: Locale }) {
  const [preferred] = usePreference("locale");
  const router = useRouter();
  // Until the language set on opening reads back, a different value is the old one, not a choice.
  const settled = useRef(false);
  useEffect(() => {
    if (!settled.current) {
      if (preferred === locale) settled.current = true;
      else setPreference("locale", locale);
      return;
    }
    if (preferred === locale) return;
    const { path } = splitLocale(window.location.pathname);
    router.replace(localePath(preferred, path) + window.location.search + window.location.hash);
  }, [preferred, locale, router]);
  return null;
}

export function RouteLocaleProvider({ locale, children }: { locale: Locale | null; children: ReactNode }) {
  // The language the page is first drawn in must be in hand before it is: the server drew it so, and the browser fetches only
  // that one (i18n/tables.browser.ts). A bare address is first drawn in English, whatever the player then prefers (a Russian or Ukrainian
  // player, by choice or by browser, has been sent on to its language's address before this; see components/ThemeController.tsx).
  // A bare address opened from a page in another language (the game, begun from /ru) keeps that page's strings, which are in hand,
  // rather than wait for English ones it would not read; on the first drawing nothing has arrived yet, so it is English, as the server's.
  // Only the game waits for the whole language; every other page is drawn with the first part alone (i18n/pageStrings.ts).
  const path = splitLocale(usePathname() ?? "/").path;
  use(loadMessages(locale ?? lastShown() ?? "en", wholeStrings(path)));
  return (
    <RouteLocaleContext value={locale}>
      {locale && <Sync key={locale} locale={locale} />}
      {children}
    </RouteLocaleContext>
  );
}

/**
 * A page's address in the language of the page it is linked from: "/about" on /ru is "/ru/about". On a bare address
 * (a game, the settings, an English page) a page with an address in every language opens in the player's own language:
 * "/dates" from a game played in Russian is "/ru/dates", not the English page. The server and the first drawing take
 * English (usePreference's server value) and the player's language comes right after, so hydration agrees.
 */
export function useLocalePath() {
  const route = useContext(RouteLocaleContext);
  const [preferred] = usePreference("locale");
  return useCallback(
    (path: string) => {
      if (route) return localePath(route, path);
      // Only the page itself decides: "/dates#played" and "/new/1939?from=menu" are the dates page and a date's.
      return isLocalizedPage(path.replace(/[?#].*$/, "") || "/") ? localePath(preferred, path) : path;
    },
    [route, preferred],
  );
}
