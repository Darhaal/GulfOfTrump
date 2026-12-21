import type { Locale } from "@/engine/types";

/**
 * Who makes and publishes the game: the few words every page needs (the footer's credits, the structured data, the
 * press kit's contact). Kept apart from the About page's prose (i18n/about.ts), so a page carries these and not that.
 */

/** The author's name, as the About page and the footer write it. */
export const AUTHOR_NAME: Record<Locale, string> = { en: "Artem Okhten", ru: "Артем Охтень", uk: "Артем Охтень" };

export const AUTHOR_LINKS = [
  { label: "GitHub", href: "https://github.com/Darhaal" },
  { label: "okhten.com", href: "https://okhten.com" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/artem-okhten" },
  { label: "Okhten Group", href: "https://okhtengroup.com" },
] as const;

export const AUTHOR_EMAIL = "artem@okhten.com";

/** The author's own site: the footer's credit and his Person in the structured data. */
export const AUTHOR_SITE = "https://okhten.com";

/** Who publishes the game, as the Store listing says it: the footer's credit and the Organization in the structured data. */
export const PUBLISHER = { name: "Okhten Group LLC", href: "https://okhtengroup.com" } as const;
