"use client";

import { useEffect, useSyncExternalStore } from "react";
import { BOT_PATTERN } from "@/lib/bots";
import { LOCALIZED_PAGE } from "@/lib/localePath";
import { BROWSER_LANGUAGES, usePreference } from "@/lib/preferences";
import { useI18n } from "@/i18n/useI18n";
// In every page's layout, so it runs before anything reads a game (lib/zodSetup.ts).
import "@/lib/zodSetup";

const BAR = { light: "#F5F0E6", dark: "#12100D" } as const;

const noSubscription = () => () => {};

/**
 * THEME_SCRIPT in the page's <head> as the server sends it. When the browser
 * builds the root anew – moving between /ru, /uk and a bare address – the
 * theme is already set, and a script React made would never run, so there is none.
 */
export function ThemeScript() {
  const fromServer = useSyncExternalStore(noSubscription, () => false, () => true);
  return fromServer ? <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /> : null;
}

/**
 * Runs in <head> before the first paint, so a dark-theme player never sees a light flash. On a bare (English)
 * address the player's chosen language goes on <html lang>; a /ru or /uk page is in its own language. On a page
 * with an address in every language, a player who chose Russian or Ukrainian, or chose nothing in a browser that
 * speaks one, goes to that language's address (location.replace, no step in the history) before anything is
 * drawn: the page was drawn in English and redrawn in the player's language once it opened, the front page's
 * layout shift on a phone (lib/localePath.ts). A player who chose English stays at the bare address. Search
 * engines and link previews stay (lib/bots.ts).
 */
export const THEME_SCRIPT = `(function(){try{var h=document.documentElement;var t=localStorage.getItem('got_theme');var d=t==='dark'||(t!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);h.classList.toggle('dark',d);if(h.lang!=='en')return;var s=localStorage.getItem('got_locale'),p=location.pathname;if(!${BOT_PATTERN}.test(navigator.userAgent)&&${LOCALIZED_PAGE}.test(p)){var m=${JSON.stringify(BROWSER_LANGUAGES)},n=navigator.languages||[navigator.language],l=s;for(var i=0;i<n.length&&!l;i++)l=m[String(n[i]).slice(0,2).toLowerCase()];if(l==='ru'||l==='uk'){h.style.visibility='hidden';location.replace('/'+l+(p==='/'?'':p)+location.search+location.hash);return}}if(s)h.lang=s}catch(e){}})();`;

/** Keeps <html class="dark"> and <html lang> in step with the settings. */
export default function ThemeController() {
  const [theme] = usePreference("theme");
  const { locale } = useI18n();

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = theme === "dark" || (theme === "system" && media.matches);
      document.documentElement.classList.toggle("dark", dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR[dark ? "dark" : "light"]);
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return null;
}
