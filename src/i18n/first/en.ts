/**
 * What a page in English needs before it is drawn: the strings the site's pages show (../messages/date/en.ts) and the
 * language's content (../langContent/en.ts), one module so the browser fetches them as one script whether the page's
 * head names it (../LanguagePreload.tsx) or the loaders ask for it (../tables.browser.ts, ../content.browser.ts). Asked
 * for apart, the two made the bundler two chunk groups, and the English strings, under its 50 KB merge size, were
 * bundled with next/dynamic's wrapper and came twice. ./ru.ts and ./uk.ts are the same for their languages.
 */
export { enDate } from "../messages/date/en";
export { content } from "../langContent/en";
