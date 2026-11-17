"use client";

import { useLayoutEffect } from "react";

/**
 * The tab's title – and the desktop app's window bar, which follows it – where the server cannot know it: a game has
 * one address in every language (lib/localePath.ts), so its server title is the game's name alone (lib/seo.ts). Next.js
 * hydrates its metadata late, at idle priority, and writes its <title> back, so the title is written again whenever
 * the head changes; leaving the page hands the title back to Next.js.
 */
export default function DocumentTitle({ title }: { title: string }) {
  useLayoutEffect(() => {
    const apply = () => {
      if (document.title !== title) document.title = title;
    };
    apply();
    const watch = new MutationObserver(apply);
    watch.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => watch.disconnect();
  }, [title]);
  return null;
}
