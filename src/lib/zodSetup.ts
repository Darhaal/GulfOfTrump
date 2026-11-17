// Only zod's core, where the setting lives (the same one `z.config` sets): every page's layout imports this file, and all of zod
// would add some 32 KB to pages that read no game.
import { config } from "zod/v4/core";
import { isDemo } from "@/constants/app";

/**
 * The demo's Content-Security-Policy allows no eval (next.config.ts,
 * `demoCsp`). zod tries `Function("")` once, to learn whether it may compile
 * its checks, and the browser reports the refused try as a violation in every
 * page that reads a game. Told not to try, zod checks the way it would after
 * the refusal anyway. Locally there is no such policy and it compiles them.
 */
if (isDemo()) config({ jitless: true });
