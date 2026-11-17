/** Runs `run` when the browser is idle; where it cannot tell (Safari has no requestIdleCallback), a second later. Returns the cancel. */
export function whenIdle(run: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    // The timeout keeps a page that never idles (a slow phone still drawing) from waiting for ever.
    const id = window.requestIdleCallback(run, { timeout: 4000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(run, 1000);
  return () => window.clearTimeout(id);
}
