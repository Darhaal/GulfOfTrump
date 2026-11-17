import type { Locale } from "@/engine/types";

/**
 * A picture of the game in the page's language, as scripts/screens.mjs
 * writes them: English at public/screens/<name>.jpg, the other languages in
 * a folder of their own, public/screens/<locale>/<name>.jpg.
 */
export function screenSrc(name: string, locale: Locale): string {
  return locale === "en" ? `/screens/${name}.jpg` : `/screens/${locale}/${name}.jpg`;
}
