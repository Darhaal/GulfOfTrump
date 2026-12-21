import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";
import { getScenario } from "@/engine/scenarios";
import type { ScenarioId } from "@/engine/types";

/**
 * The featured countries of a date whose prerendered start is on disk (public/prerender/<date>/<country>.json,
 * scripts/prerender.mjs): the date page fetches only those, so a date whose files are still to be made asks for none it
 * would not find (a 404 in the console for every featured country). Read as the page is built – the date pages are
 * static – so the list is the folder's own and needs no keeping.
 */
export function prerenderedOf(id: ScenarioId): string[] {
  const dir = path.join(process.cwd(), "public", "prerender", id);
  return getScenario(id).featured.filter((tag) => existsSync(path.join(dir, `${tag}.json`)));
}
