import type { Locale } from "@/engine/types";
import { aiMasterPage } from "./aiMaster";
import { datesPage } from "./datesPage";
import { downloadPage } from "./downloadPage";
import { faqPage } from "./faqPage";
import { howToPlayPage } from "./howToPlay";
import type { InfoPageContent } from "./infoPage";
import { pressPage } from "./pressPage";
import { RELEASE_PAGES, releasePage, updatesPage } from "./updates";

/**
 * The site's prose pages by address, each resolved for a language on the
 * server (app/[lang]/infoRoute.tsx). The sitemap, llms.txt and the tests read
 * this list, so a page added here is everywhere at once; its address must
 * also be in LOCALIZED_PAGE (lib/localePath.ts).
 */
export const INFO_PAGES = {
  "/how-to-play": howToPlayPage,
  "/ai-game-master": aiMasterPage,
  "/download": downloadPage,
  "/faq": faqPage,
  "/dates": datesPage,
  "/updates": updatesPage,
  "/press": pressPage,
  // A version's page for each version that has one (app/[lang]/updates/[version]).
  ...Object.fromEntries(Object.keys(RELEASE_PAGES).map((version) => [`/updates/${version}`, releasePage(version)])),
} as Record<string, (locale: Locale) => InfoPageContent>;

export type InfoPath = keyof typeof INFO_PAGES;

export const INFO_PATHS = Object.keys(INFO_PAGES) as InfoPath[];
