/**
 * Search engines, link previews and headless browsers: they read a page as
 * the server sends it. The front page does not send them into the tutorial
 * (lib/tutorial.ts), and the theme script does not move them to the
 * player's language (components/ThemeController.tsx). Google's URL
 * inspection and rich-result tests count (Google-InspectionTool,
 * GoogleOther), and so does Lighthouse.
 */
export const BOT_PATTERN = /bot|crawl|spider|slurp|lighthouse|facebookexternalhit|embedly|preview|inspectiontool|googleother|headlesschrome/i;
