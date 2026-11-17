import type { MetadataRoute } from "next";
import { isDemo, SITE_URL } from "@/constants/app";

/** What no crawler needs: the API, games, the settings and sign-in. */
const PRIVATE = ["/api/", "/play/", "/settings", "/auth/"];

/**
 * AI crawlers named outright, so the welcome is plain to them and to anyone
 * reading the file (the owner's choice, 15 Nov 2026): those that fetch pages
 * to cite in an answer, and those that read the web for training. A crawler
 * that finds its own group ignores the `*` one, so the group repeats its rules.
 */
export const AI_CRAWLERS = ["OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "GPTBot", "Google-Extended", "ClaudeBot", "CCBot"];

/** The demo site welcomes search engines and AI crawlers and points them at its sitemap; a game on someone's own computer turns them away. */
export default function robots(): MetadataRoute.Robots {
  if (!isDemo()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_CRAWLERS, allow: "/", disallow: PRIVATE },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
