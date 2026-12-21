import type { InfoPageContent } from "@/i18n/infoPage";

/** The help panel's tabs over the app's menu, by the address each keeps (docs/app-menu-redesign-plan.md, decision 5). */
export const HELP_TABS = ["/how-to-play", "/updates", "/roadmap", "/faq", "/about", "/privacy"] as const;
export type HelpTab = (typeof HELP_TABS)[number];

/** The tabs drawn from the site's prose pages (i18n/infoPages.ts), their words resolved on the server. */
export const HELP_PROSE = ["/how-to-play", "/updates", "/faq"] as const;
export type HelpContents = Partial<Record<(typeof HELP_PROSE)[number], InfoPageContent>>;

/** Whether a path is one of the help panel's tabs. */
export const isHelpTab = (path: string): path is HelpTab => (HELP_TABS as readonly string[]).includes(path);
