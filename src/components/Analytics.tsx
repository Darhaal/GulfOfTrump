"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { DOWNLOAD_URL, STORE_URL } from "@/constants/app";
import { analyticsOn, gaEvent, startAnalytics, stopAnalytics, useAnalyticsId, useAsksConsent } from "@/lib/analytics";
import { useTelemetry } from "@/lib/telemetry";

/**
 * Google Analytics 4 on the demo website (lib/analytics.ts): counting while
 * the visitor's answer allows it – a yes, or no answer yet outside the
 * regions that ask first – and stopped, its cookies deleted, on a no.
 * Clicks on the download and the Store are told to it from here, wherever
 * their links sit. Renders nothing; elsewhere it does nothing at all.
 */
export default function Analytics() {
  const id = useAnalyticsId();
  const asks = useAsksConsent();
  const { consent } = useTelemetry();
  const pathname = usePathname();
  useEffect(() => {
    if (!id) return;
    if (analyticsOn(consent, asks)) startAnalytics(id, consent === "on");
    else if (consent === "off") stopAnalytics(id);
  }, [id, asks, consent]);

  useEffect(() => {
    if (!id) return;
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      const href = link?.getAttribute("href") ?? "";
      if (href.startsWith(STORE_URL)) gaEvent("store_click", { page: pathname });
      else if (href.startsWith(DOWNLOAD_URL)) gaEvent("download_click", { page: pathname });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [id, pathname]);
  return null;
}
