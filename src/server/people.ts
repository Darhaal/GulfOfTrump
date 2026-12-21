import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { FIGURES } from "@/engine/figures.data";
import { type KnownPerson, knownPeopleLoaded, setKnownPeople } from "@/engine/people";

// Kept across hot reloads in development, where the engine's module may be loaded again and lose what it was handed.
const cache = globalThis as { __gotPeople?: Promise<KnownPerson[]> };

/**
 * The people the engine names (public/data/people.json, the file the browser fetches), read once and handed to the
 * engine. A file that cannot be read leaves the engine without them – names stay as written, portraits as shadows –
 * and is tried again on the next request.
 */
export async function loadPeople(): Promise<void> {
  if (knownPeopleLoaded()) return;
  cache.__gotPeople ??= readFile(path.join(process.cwd(), "public", "data", "people.json"), "utf8").then((text) => JSON.parse(text) as KnownPerson[]);
  try {
    setKnownPeople(await cache.__gotPeople, FIGURES);
  } catch {
    delete cache.__gotPeople;
  }
}
