"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import type { Locale } from "@/engine/types";
import { wholeStrings } from "@/i18n/pageStrings";
import { splitLocale } from "@/lib/localePath";

/**
 * The page's language, named in its HTML: the scripts of the language's strings and content (i18n/tables.browser.ts,
 * i18n/content.browser.ts) become preloads in the page's head, so the browser fetches them with the page's own scripts
 * rather than once React starts and asks for them, and the page, which waits for its language before it is drawn
 * (i18n/routeLocale.tsx), comes alive sooner. A page of the site names only the strings it shows, with the content, as
 * one script (i18n/first); the game the rest of the strings too (i18n/pageStrings.ts). next/dynamic is the bundler's one way to give the
 * server the file names of a dynamically imported script; what it draws is nothing, and only on the server.
 */
const nothing = () => null;
// One import() to a call: the bundler names the files of a dynamic call's last import only.
const SHEETS = {
  en: [dynamic(() => import("./first/en").then(() => nothing)), dynamic(() => import("./messages/en").then(() => nothing))],
  ru: [dynamic(() => import("./first/ru").then(() => nothing)), dynamic(() => import("./messages/ru").then(() => nothing))],
  uk: [dynamic(() => import("./first/uk").then(() => nothing)), dynamic(() => import("./messages/uk").then(() => nothing))],
} satisfies Record<Locale, unknown>;

export default function LanguagePreload({ locale }: { locale: Locale }) {
  const path = splitLocale(usePathname() ?? "/").path;
  // In the browser the page has asked for these scripts by the time this would draw; only the server's drawing names them.
  if (typeof window !== "undefined") return null;
  const [First, Rest] = SHEETS[locale];
  return (
    <>
      <First />
      {wholeStrings(path) && <Rest />}
    </>
  );
}
