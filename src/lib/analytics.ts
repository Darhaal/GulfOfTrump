import { useSyncExternalStore } from "react";
import { isDemo, isDesktopApp } from "@/constants/app";

/**
 * Google Analytics 4 on the public demo website, and nowhere else
 * (docs/analytics.md). It counts visits for the owner – pages, where
 * visitors came from, country, device – under the same answer the game's
 * own anonymous statistics keep (`got_telemetry`).
 *
 * - Only a production build of the demo website with NEXT_PUBLIC_GA_ID set:
 *   never the Windows app, a local game or a build without an id.
 * - On until the visitor turns it off, except where the law asks for a yes
 *   first: the EU, the EEA, the UK and Switzerland. The page tells them
 *   apart by the browser's time zone (an unknown or UTC one asks too), and
 *   Consent Mode's region defaults keep Google from setting cookies for a
 *   visitor Google places there by IP, whatever the time zone said.
 *   components/AnalyticsNotice.tsx tells or asks on the first visit.
 * - Ads, ad personalisation and Google signals stay off, and no user id is
 *   ever sent. GA4 keeps no IP addresses.
 * - A no stops sending at once and deletes GA4's cookies.
 */

// Next.js inlines it at build time only when it is written out by name.
const RAW_ID = process.env.NEXT_PUBLIC_GA_ID;

/** Where analytics cookies need a yes first: the EU, the rest of the EEA, the UK and Switzerland (ISO 3166-1). */
export const CONSENT_REGIONS = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
  "IS", "LI", "NO", "GB", "CH",
];

/** The time zones of those countries, their outermost regions and the UK's Crown dependencies and Gibraltar. */
const CONSENT_ZONES = new Set([
  "Europe/Vienna", "Europe/Brussels", "Europe/Sofia", "Europe/Zagreb", "Asia/Nicosia", "Asia/Famagusta", "Europe/Nicosia", "Europe/Prague",
  "Europe/Copenhagen", "Europe/Tallinn", "Europe/Helsinki", "Europe/Mariehamn", "Europe/Paris", "Europe/Berlin", "Europe/Busingen",
  "Europe/Athens", "Europe/Budapest", "Europe/Dublin", "Eire", "Europe/Rome", "Europe/Riga", "Europe/Vilnius", "Europe/Luxembourg",
  "Europe/Malta", "Europe/Amsterdam", "Europe/Warsaw", "Poland", "Europe/Lisbon", "Portugal", "Atlantic/Madeira", "Atlantic/Azores",
  "Europe/Bucharest", "Europe/Bratislava", "Europe/Ljubljana", "Europe/Madrid", "Africa/Ceuta", "Atlantic/Canary", "Europe/Stockholm",
  "America/Guadeloupe", "America/Martinique", "America/Cayenne", "America/Marigot", "Indian/Reunion", "Indian/Mayotte",
  "Atlantic/Reykjavik", "Iceland", "Europe/Vaduz", "Europe/Oslo", "Arctic/Longyearbyen", "Atlantic/Jan_Mayen",
  "Europe/London", "Europe/Belfast", "GB", "GB-Eire", "Europe/Guernsey", "Europe/Isle_of_Man", "Europe/Jersey", "Europe/Gibraltar",
  "Europe/Zurich",
]);

/** Whether a visitor in this time zone is asked before GA4 starts: one of those countries, or a zone that says nothing (missing, UTC). */
export function asksConsent(timeZone: string | undefined): boolean {
  if (!timeZone) return true;
  if (/^(UTC|UCT|GMT|Etc\/|Universal|Zulu|Greenwich)/.test(timeZone)) return true;
  return CONSENT_ZONES.has(timeZone);
}

// Read once a page: every read of useAsksConsent's snapshot asks for it, and each would build a DateTimeFormat (null: not read yet).
let zone: string | undefined | null = null;

function browserZone(): string | undefined {
  if (zone !== null) return zone;
  try {
    zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    zone = undefined;
  }
  return zone;
}

/** A GA4 measurement id ("G-" and letters or digits), or null for anything else. */
export function measurementId(raw: string | undefined): string | null {
  const id = raw?.trim().toUpperCase() ?? "";
  return /^G-[A-Z0-9]{4,20}$/.test(id) ? id : null;
}

/** Whether a copy may load GA4: a production build of the demo website with an id, never the desktop app. */
export function analyticsAllowed(copy: { id: string | null; demo: boolean; desktop: boolean; production: boolean }): boolean {
  return Boolean(copy.id) && copy.demo && !copy.desktop && copy.production;
}

/** This page's measurement id when GA4 may run here; null on the server and wherever it may not. */
export function analyticsId(): string | null {
  if (typeof window === "undefined") return null;
  const id = measurementId(RAW_ID);
  return analyticsAllowed({ id, demo: isDemo(), desktop: isDesktopApp(), production: process.env.NODE_ENV === "production" }) ? id : null;
}

/** Whether GA4 counts this visit: a yes, or no answer yet where no yes is needed first. */
export function analyticsOn(consent: "unasked" | "on" | "off", asks: boolean): boolean {
  return consent === "on" || (consent === "unasked" && !asks);
}

const noop = () => () => {};

/** The measurement id for a component: null in the server's HTML and on hydration, the id after it where GA4 may run. */
export function useAnalyticsId(): string | null {
  return useSyncExternalStore(noop, analyticsId, () => null);
}

/** Whether this visitor is asked first; the server's HTML and hydration assume so. */
export function useAsksConsent(): boolean {
  return useSyncExternalStore(noop, () => asksConsent(browserZone()), () => true);
}

type Gtag = (...args: unknown[]) => void;
type AnalyticsWindow = Window & { dataLayer?: unknown[]; gtag?: Gtag } & Record<string, unknown>;

let loaded: string | null = null;

/**
 * Starts GA4, or lets a stopped one send again. `agreed` is a visitor's
 * yes, which grants analytics storage everywhere; without it storage is
 * granted only outside the consent regions, by Google's own reading of
 * where the visitor is.
 */
export function startAnalytics(id: string, agreed: boolean) {
  const w = window as unknown as AnalyticsWindow;
  w[`ga-disable-${id}`] = false;
  if (loaded === id) {
    if (agreed) w.gtag?.("consent", "update", { analytics_storage: "granted" });
    return;
  }
  w.dataLayer = w.dataLayer ?? [];
  // gtag.js reads the arguments object itself, as Google's own snippet pushes it.
  w.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments);
  };
  const ads = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
  if (agreed) {
    w.gtag("consent", "default", { ...ads, analytics_storage: "denied" });
    w.gtag("consent", "update", { analytics_storage: "granted" });
  } else {
    w.gtag("consent", "default", { ...ads, analytics_storage: "denied", region: CONSENT_REGIONS });
    w.gtag("consent", "default", { ...ads, analytics_storage: "granted" });
  }
  w.gtag("js", new Date());
  w.gtag("config", id, { allow_google_signals: false, allow_ad_personalization_signals: false });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(script);
  loaded = id;
}

/**
 * The demo's funnel in GA4 (docs/analytics.md): a click on the Windows
 * download or the Microsoft Store, a tutorial started – on a first visit or
 * by a button – or a game begun from a date, its first turn played, the third
 * and the tenth, the demo played to its end, and the front page's "Play for real" block seen. Where a
 * visitor came from (UTM tags included) GA4 reads from the page address on
 * its own.
 */
type AnalyticsEvent = "download_click" | "store_click" | "tutorial_start" | "game_begin" | "first_turn" | "turn_reached" | "real_view" | "faq_open" | "handoff" | "support_click" | "demo_end";

/** Sends a funnel event while GA4 counts this visit; does nothing anywhere else. */
export function gaEvent(name: AnalyticsEvent, params: Record<string, string | number | boolean> = {}) {
  if (typeof window === "undefined" || !loaded) return;
  const w = window as unknown as AnalyticsWindow;
  if (w[`ga-disable-${loaded}`]) return;
  w.gtag?.("event", name, params);
}

/** Stops GA4 after a no: nothing more is sent, and its cookies (_ga, _ga_…) are deleted. */
export function stopAnalytics(id: string) {
  const w = window as unknown as AnalyticsWindow;
  w[`ga-disable-${id}`] = true;
  w.gtag?.("consent", "update", { analytics_storage: "denied" });
  const names = document.cookie
    .split(";")
    .map((pair) => pair.split("=")[0].trim())
    .filter((name) => name === "_ga" || name.startsWith("_ga_"));
  if (names.length === 0) return;
  // GA4 sets them on the widest domain the browser allows; try this host and each parent.
  const parts = location.hostname.split(".");
  const domains = parts.map((_, i) => parts.slice(i).join(".")).filter((domain) => domain.includes("."));
  for (const name of names) {
    document.cookie = `${name}=; Max-Age=0; path=/`;
    for (const domain of domains) document.cookie = `${name}=; Max-Age=0; path=/; domain=.${domain}`;
  }
}
