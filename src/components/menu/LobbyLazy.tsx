"use client";

import dynamic from "next/dynamic";

/**
 * The app's main menu (components/home/LobbyClient.tsx) as a script of its own. The routes that are the menu in the app
 * are the site's own pages on the demo (app/[lang]/page.tsx, infoRoute.tsx, …), and a client component a page imports
 * comes with that page whether it is drawn or not: imported directly, the menu – its windows, settings, saves and the
 * dates' data behind them – came with every page Google reads. Through next/dynamic it comes only where it is drawn,
 * named in the page's head by the server as it draws it, so the app's menu still arrives with the page's own scripts.
 * tests/site-engine.test.ts keeps it so.
 */
const LobbyLazy = dynamic(() => import("@/components/home/LobbyClient"));

export default LobbyLazy;
