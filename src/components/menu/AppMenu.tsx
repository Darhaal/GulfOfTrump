import type { MenuPanel } from "@/components/home/LobbyClient";
import type { Locale } from "@/engine/types";
import { INFO_PAGES } from "@/i18n/infoPages";
import { HELP_PROSE, type HelpContents } from "./helpTabs";
import LobbyLazy from "./LobbyLazy";

/**
 * The app's main menu as a route renders it (server): the help's prose pages resolved for the address's language, as
 * their own pages are, and the panel the address opens – /settings, /how-to-play, /faq and the others keep their
 * addresses and open over the menu (docs/app-menu-redesign-plan.md, decision 5). The menu's code is a script of its own
 * (./LobbyLazy.tsx), so the site's pages that import this for the app do not carry it.
 */
export default function AppMenu({ locale, open }: { locale: Locale; open?: MenuPanel }) {
  const help: HelpContents = Object.fromEntries(HELP_PROSE.map((path) => [path, INFO_PAGES[path](locale)]));
  return <LobbyLazy open={open} help={help} />;
}
