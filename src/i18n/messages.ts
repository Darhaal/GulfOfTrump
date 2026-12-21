import { enDate } from "./messages/date/en";
import { ruDate } from "./messages/date/ru";
import { ukDate } from "./messages/date/uk";
import { en, type MessageKey, type Messages } from "./messages/en";
import { ru } from "./messages/ru";
import { uk } from "./messages/uk";

/**
 * Every interface string, in English (the source), Russian and Ukrainian: two files to a language, the strings the
 * site's pages show (./messages/date) and the rest (./messages). This module holds all of them at once, for the server
 * and the tests. The browser fetches only the language it shows, and on any page but the game only the site's strings
 * until more are wanted (./tables.browser.ts): a module the browser runs takes the type `MessageKey` from here and never `MESSAGES`.
 */
export type { MessageKey, Messages };

export const MESSAGES = { en: { ...enDate, ...en }, ru: { ...ruDate, ...ru }, uk: { ...ukDate, ...uk } } as const;
