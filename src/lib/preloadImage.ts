/**
 * Pictures fetched before they are shown: the turn window's paintings and portraits (components/game/useLines.ts). Each
 * is kept here, so the <img> that later shows the same address takes it from the page's own store with no new request –
 * a browser loads an address once per page while something still holds it, whatever its cache headers say. The server
 * that writes a turn has no time for pictures while it does (owner, 1 December: the turn's window stood black at its
 * 6th second, its painting and portrait asked for just after the turn).
 */
const kept = new Map<string, HTMLImageElement>();
/** Enough for a turn's first paintings and portraits and the next ones; the oldest are let go. */
const KEEP = 12;

export function preloadImage(src: string): void {
  if (typeof Image === "undefined" || kept.has(src)) return;
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  kept.set(src, img);
  for (const old of kept.keys()) {
    if (kept.size <= KEEP) break;
    kept.delete(old);
  }
}
