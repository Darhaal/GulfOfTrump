/**
 * Whether a page waits for the whole of its language's strings: only the game does. Every other page – the front page
 * and its menu, the dates and their starts, the info pages – is drawn with the first part alone (i18n/messages/date),
 * a fifth of the language (i18n/routeLocale.tsx, i18n/LanguagePreload.tsx). `path` is the page's address without its
 * language (lib/localePath.ts).
 */
export const wholeStrings = (path: string): boolean => /^\/play(?:\/|$)/.test(path);
