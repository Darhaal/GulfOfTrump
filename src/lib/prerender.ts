import type { PrerenderFile } from "@/engine/prerender";
import type { ScenarioId } from "@/engine/types";

/**
 * The prerendered starts of the featured countries (engine/prerender.ts):
 * static files, not in any script, fetched once a country is picked so that
 * "Play as" does not wait for one. A start without its file – none made, or
 * the network down – begins as a game always did.
 */
const fetched = new Map<string, Promise<PrerenderFile | null>>();

export function fetchPrerender(scenario: ScenarioId, tag: string): Promise<PrerenderFile | null> {
  const path = `/prerender/${scenario}/${tag}.json`;
  let file = fetched.get(path);
  if (!file) {
    file = fetch(path)
      .then((r) => (r.ok ? (r.json() as Promise<PrerenderFile>) : null))
      .catch(() => null);
    // A failed fetch is asked again at the next pick.
    void file.then((f) => {
      if (!f) fetched.delete(path);
    });
    fetched.set(path, file);
  }
  return file;
}
