"use client";

import { CloudUpload, Loader2 } from "lucide-react";
import { ui } from "@/components/ui/classes";
import { useI18n } from "@/i18n/useI18n";
import { CLOUD_GAMES } from "@/lib/cloudPack";
import { sendToCloud, useCloudSaves } from "@/lib/saves";

/** The cloud copy of the games played in this tab: what waits to be sent, and a button that sends it now (lib/saves.ts). */
export default function CloudSave() {
  const { t, locale } = useI18n();
  const cloud = useCloudSaves();
  const status = cloud.sending
    ? t("account.cloud.sending")
    : cloud.apart
      ? t("account.cloud.apart")
      : cloud.unreadable
        ? t("account.cloud.unreadable")
        : cloud.tooBig
          ? t("account.cloud.tooBig")
          : cloud.full
            ? t("account.cloud.full", { n: CLOUD_GAMES })
            : cloud.failed
              ? t("account.cloud.failed")
              : cloud.waiting
                ? t("account.cloud.waiting")
                : cloud.sentAt
                  ? t("account.cloud.sent", { time: new Date(cloud.sentAt).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }) })
                  : t("account.cloud.none");
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-page p-3">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-black text-ink">{t("account.cloud.title")}</div>
        <p className={`mt-0.5 text-xs font-medium leading-relaxed ${(cloud.failed || cloud.apart || cloud.unreadable || cloud.tooBig || cloud.full) && !cloud.sending ? "text-war" : "text-muted"}`}>{status}</p>
      </div>
      <button type="button" onClick={() => void sendToCloud()} disabled={!cloud.sendable || cloud.sending} className={`${ui.secondary} px-4 py-2.5 text-xs`}>
        {cloud.sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CloudUpload className="h-4 w-4" />}
        {t("account.cloud.save")}
      </button>
    </div>
  );
}
