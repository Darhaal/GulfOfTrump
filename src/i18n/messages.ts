import { en, type MessageKey, type Messages } from "./messages/en";
import { ru } from "./messages/ru";
import { uk } from "./messages/uk";

/**
 * Every interface string, in English (the source), Russian and Ukrainian: a file to a language (./messages). This
 * module holds all three at once, for the server and the tests. The browser fetches only the language it shows
 * (./tables.browser.ts): a module the browser runs takes the type `MessageKey` from here and never `MESSAGES`.
 */
export type { MessageKey, Messages };

export const MESSAGES = { en, ru, uk } as const;
