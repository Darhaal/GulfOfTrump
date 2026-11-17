"use client";

import { Heart } from "lucide-react";
import { ui } from "@/components/ui/classes";
import { SUPPORT_URL } from "@/constants/app";
import { useI18n } from "@/i18n/useI18n";
import { gaEvent } from "@/lib/analytics";

/**
 * The author's support page (Ko-fi) as a plain link, where the author and the
 * code are named – nothing while SUPPORT_URL is empty; the card to be seen is
 * SupportBanner. A donation unlocks nothing, and neither is part of a turn. In
 * the desktop app it opens the system browser like every outside link
 * (desktop/main.cjs). `plain` dresses it like the footer's other links,
 * `icon` like the header's buttons – a heart with the words as its tooltip; a
 * click counts as `support_click` with its place (docs/analytics.md).
 */
export default function SupportLink({
  place,
  plain = false,
  icon = false,
  className = "",
}: {
  place: "footer" | "download" | "about" | "settings" | "header" | "home" | "faq";
  plain?: boolean;
  icon?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  if (!SUPPORT_URL) return null;
  if (icon)
    return (
      <a href={SUPPORT_URL} target="_blank" rel="noreferrer" onClick={() => gaEvent("support_click", { place })} className={`${ui.iconButton} ${className}`} title={t("support.author")}>
        <Heart className="h-5 w-5 text-muted group-hover:text-accent" aria-hidden />
        <span className="sr-only">{t("support.author")}</span>
      </a>
    );
  // In running text the words sit on the sentence's baseline and the heart is centred on them; an icon has no baseline of its own.
  const look = plain
    ? "inline-flex items-center gap-1.5 hover:text-accent"
    : "inline-flex w-fit items-baseline gap-1.5 text-xs font-bold text-muted underline decoration-line underline-offset-2 hover:text-ink";
  return (
    <a href={SUPPORT_URL} target="_blank" rel="noreferrer" onClick={() => gaEvent("support_click", { place })} className={`${look} ${className}`}>
      <Heart className={plain ? "h-4 w-4" : "h-3.5 w-3.5 self-center"} aria-hidden />
      {t("support.author")}
    </a>
  );
}
