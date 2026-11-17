"use client";

import { Check, Link2, Send, Smartphone } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { useLocalePath } from "@/i18n/routeLocale";
import { useI18n } from "@/i18n/useI18n";
import { gaEvent } from "@/lib/analytics";
import { ui } from "./ui/classes";

const noSubscribe = () => () => {};

/**
 * For a visitor on a phone, where the Windows app cannot be installed: send
 * the download page's link to the computer – through the phone's own share
 * sheet where it has one, or copied. Shown only to a touch screen (CSS, so
 * the server's HTML and the first render agree), and counted as `handoff`
 * in GA4 with the way it went.
 */
export default function PhoneHandoff({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  const localized = useLocalePath();
  const [copied, setCopied] = useState(false);
  const canShare = useSyncExternalStore(noSubscribe, () => typeof navigator.share === "function", () => false);
  const link = () => new URL(localized("/download"), location.href).href;

  const share = () => {
    navigator.share({ title: "Gulf of Trump", text: t("handoff.shareText"), url: link() }).then(
      () => gaEvent("handoff", { method: "share" }),
      () => {},
    );
  };
  const copy = () => {
    navigator.clipboard?.writeText(link()).then(
      () => {
        setCopied(true);
        gaEvent("handoff", { method: "copy" });
        setTimeout(() => setCopied(false), 1500);
      },
      () => {},
    );
  };

  return (
    <section className={`${ui.card} hidden items-start gap-3 p-4 pointer-coarse:flex ${className}`}>
      <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-muted" />
      <div className="min-w-0 flex-1">
        <h2 className="text-sm font-black text-ink">{t("handoff.title")}</h2>
        <p className="mt-0.5 text-xs font-medium leading-relaxed text-muted">{t("handoff.body")}</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {canShare && (
            <button type="button" onClick={share} className={`${ui.secondary} px-3 py-2 text-xs`}>
              <Send className="h-3.5 w-3.5" />
              {t("handoff.share")}
            </button>
          )}
          <button type="button" onClick={copy} className={`${ui.secondary} px-3 py-2 text-xs`}>
            {copied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
            {copied ? t("handoff.copied") : t("handoff.copy")}
          </button>
        </div>
      </div>
    </section>
  );
}
