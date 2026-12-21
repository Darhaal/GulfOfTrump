"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, ChevronDown, Globe } from "lucide-react";
import { useId, useState } from "react";
import type { Locale } from "@/engine/types";
import type { MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/useI18n";
import { localePath, splitLocale } from "@/lib/localePath";
import { setPreference } from "@/lib/preferences";

/** Each language by its own name, as Settings shows them. */
const NAMES: [Locale, string][] = [
  ["en", "English"],
  ["ru", "Русский"],
  ["uk", "Українська"],
];

/**
 * The page in the other languages, as plain links: search engines follow
 * them to each language's address, and a click also makes it the player's
 * language, so the bare English address opens in English.
 */
export default function LanguageLinks({ className = "" }: { className?: string }) {
  const { t, locale } = useI18n();
  const { path } = splitLocale(usePathname() ?? "/");
  return (
    <nav aria-label={t("home.languages")} className={`flex flex-wrap items-center gap-3 ${className}`}>
      {NAMES.map(([l, name]) => (
        <Link
          key={l}
          href={localePath(l, path)}
          hrefLang={l}
          lang={l}
          aria-current={l === locale ? "true" : undefined}
          onClick={() => setPreference("locale", l)}
          className={l === locale ? "font-bold text-ink" : "hover:text-accent"}
        >
          {name}
        </Link>
      ))}
    </nav>
  );
}

/**
 * The language in a menu: one row with a globe and the current language,
 * which opens the three languages in a column below it.
 */
export function LanguageMenu({ label }: { label: MessageKey }) {
  const { t, locale } = useI18n();
  const { path } = splitLocale(usePathname() ?? "/");
  const [open, setOpen] = useState(false);
  const listId = useId();
  const row = "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-colors hover:bg-divider/60";
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={listId}
        className={`${row} font-bold text-muted hover:text-ink`}
      >
        <Globe className="h-4 w-4 shrink-0" />
        <span className="flex-1 text-left">{t(label)}</span>
        <span className="font-medium">{NAMES.find(([l]) => l === locale)?.[1]}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <nav id={listId} aria-label={t(label)} className="flex flex-col pb-1">
          {NAMES.map(([l, name]) => (
            <Link
              key={l}
              href={localePath(l, path)}
              hrefLang={l}
              lang={l}
              aria-current={l === locale ? "true" : undefined}
              onClick={() => setPreference("locale", l)}
              className={`${row} pl-9.5 ${l === locale ? "font-bold text-ink" : "font-medium text-muted hover:text-ink"}`}
            >
              <span className="flex-1">{name}</span>
              {l === locale && <Check className="h-4 w-4 shrink-0 text-ink" />}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
