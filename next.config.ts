import type { NextConfig } from "next";

/** The public demo build: always on Vercel, or with the flag (docs/deploy.md); the same test as isDemo() in src/constants/app.ts. */
const DEMO = process.env.NEXT_PUBLIC_GOT_DEMO === "1" || process.env.VERCEL === "1" || Boolean(process.env.NEXT_PUBLIC_VERCEL_ENV);

/**
 * The demo website's Content-Security-Policy: its own origin, Google
 * Analytics (docs/analytics.md), the voice runtime and models the voice
 * workers fetch (public/voice: jsDelivr, Hugging Face, then run from blob:
 * URLs in WebAssembly), and Supabase when a build has it. Inline scripts
 * stay allowed: the App Router writes its own, and nonces would make every
 * page dynamic. The game run on a player's computer sends none.
 */
function demoCsp(): string {
  const supabase = (() => {
    try {
      const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
      return [url.origin, `wss://${url.host}`];
    } catch {
      return [];
    }
  })();
  // GA4 sends its hits to google-analytics.com and, besides, to www.google.com/g/collect (seen 12 Nov 2026).
  const google = ["https://www.googletagmanager.com", "https://*.google-analytics.com", "https://*.analytics.google.com", "https://www.google.com"];
  const voice = ["https://cdn.jsdelivr.net", "https://huggingface.co", "https://*.huggingface.co", "https://*.hf.co"];
  // `next dev` runs its modules through eval, so a dev server with the demo flag needs it to come alive; a build never
  // does, and the site itself keeps no 'unsafe-eval'.
  const devEval = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${devEval} blob: https://www.googletagmanager.com`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${google.join(" ")}${supabase.length ? " https://*.googleusercontent.com" : ""}`,
    "font-src 'self' data:",
    `connect-src 'self' ${[...google, ...voice, ...supabase].join(" ")}`,
    "media-src 'self' data: blob:",
    "worker-src 'self' blob:",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

const nextConfig: NextConfig = {
  reactCompiler: true,
  // The browser gets only the language it shows, its strings and its content (src/i18n/tables.browser.ts,
  // content.browser.ts), and only the dates it plays or shows (src/engine/scenarios/dates.browser.ts); the server and
  // the tests hold all of them.
  turbopack: {
    resolveAlias: {
      "@/i18n/tables": { browser: "./src/i18n/tables.browser.ts", default: "./src/i18n/tables.ts" },
      "@/i18n/content": { browser: "./src/i18n/content.browser.ts", default: "./src/i18n/content.ts" },
      "@/engine/scenarios/dates": { browser: "./src/engine/scenarios/dates.browser.ts", default: "./src/engine/scenarios/dates.ts" },
    },
  },
  // Every page lives under app/[lang] (src/proxy.ts), so an address that
  // matches none gets app/global-not-found.tsx.
  experimental: { globalNotFound: true },
  // The desktop app ships its own small server (desktop/README.md). Its pictures are served as they are – they sit on the
  // player's own disk – so it needs no image optimiser, and sharp (ten megabytes) stays out of the package.
  ...(process.env.GOT_DESKTOP === "1"
    ? {
        output: "standalone" as const,
        images: { unoptimized: true },
        outputFileTracingExcludes: { "*": ["node_modules/sharp/**/*", "node_modules/@img/**/*"] },
      }
    : {}),
  // The game routes read the map files from disk; on a host such as Vercel
  // they must travel with the functions. Only the files in public/maps itself
  // (src/server/maps.ts, cities.ts): the detail layer's 765 tiles in
  // public/maps/detail are drawing only, served to the browser as static files.
  outputFileTracingIncludes: {
    "/api/game/*": ["./public/maps/*.json", "./public/data/people.json"],
  },
  // The game runs on the player's own machine (the public demo aside), so the
  // browser is told not to leak the local URL anywhere. The demo build adds
  // its Content-Security-Policy (demoCsp above); a host it must reach goes there.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          ...(DEMO ? [{ key: "Content-Security-Policy", value: demoCsp() }] : []),
          // The desktop app's page is cross-origin isolated, so the game's own
          // voice (public/voice/tts-worker.js) runs on several threads; it loads
          // nothing from other sites itself, and its links open in the system browser.
          ...(process.env.GOT_DESKTOP === "1"
            ? [
                { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
                { key: "Cross-Origin-Embedder-Policy", value: "credentialless" },
              ]
            : []),
        ],
      },
      {
        // The detail layer's tiles (public/maps/detail/<set>/, src/components/map/detail.ts) are asked for with their
        // set's version (`?v=`, a hash of its tiles written to index.json by scripts/detail.mjs), so the browser keeps
        // them for a year; index.json itself, one level up, keeps the host's default and is checked on every visit.
        source: "/maps/detail/:set/:tile",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // A played game (public/played/) is a sealed save: plain base64 text.
        // Served as text, the host compresses it (about a quarter smaller);
        // openPlayed reads the body with response.text() either way, and
        // nothing links to these files as downloads.
        source: "/played/:path*",
        headers: [{ key: "Content-Type", value: "text/plain; charset=utf-8" }],
      },
    ];
  },
};

export default nextConfig;
