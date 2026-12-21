import "server-only";
import { isKeyProvider, KEY_PROVIDERS, PROVIDERS, type KeyProvider, type KeysView } from "@/constants/aiProviders";
import { loadProviderFile, saveProviderFile } from "../chatgpt/store";
import { AiError } from "../errors";

/**
 * The player's own API keys, kept on the game server only: in ~/.gulf-of-trump/providers.json, encrypted with
 * AES-256-GCM under the key the ChatGPT connection uses (chatgpt/store.ts). A key goes in once, from the Settings
 * panel, and never comes back out to the browser: `view` reports only whether one is saved. Nor does a key appear
 * in an error, a log or a save – the adapters map a service's errors to the game's own words (providers/errors.ts).
 */

export interface ProviderEntry {
  key?: string;
  model?: string;
  /** Only for the local service. */
  baseUrl?: string;
  savedAt: string;
}

export interface ProviderFile {
  version: 1;
  /** The service turns go to; null: Sign in with ChatGPT. */
  active: KeyProvider | null;
  providers: Partial<Record<KeyProvider, ProviderEntry>>;
}

const EMPTY: ProviderFile = { version: 1, active: null, providers: {} };

/** A key as services issue them: printable ASCII without spaces. */
const KEY = /^[\x21-\x7e]{8,400}$/;
/** A model id: letters, digits and the punctuation services use in theirs (gpt-6.2-astra, openai/gpt-oss-120b, qwen3:32b). */
const MODEL = /^[\w.:/@+-]{1,120}$/;

export const validKey = (value: unknown): value is string => typeof value === "string" && KEY.test(value);
export const validModel = (value: unknown): value is string => typeof value === "string" && MODEL.test(value);

/** The local service's address: http or https, no user name or password in it, nothing but a path after the host. */
export function cleanBaseUrl(value: unknown): string {
  if (typeof value !== "string" || value.length > 300) throw new AiError("bad_base_url", "The server address is not a web address.");
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new AiError("bad_base_url", "The server address is not a web address.");
  }
  if ((url.protocol !== "http:" && url.protocol !== "https:") || url.username || url.password || url.search || url.hash) {
    throw new AiError("bad_base_url", "The server address must be a plain http or https address.");
  }
  return url.toString().replace(/\/+$/, "");
}

const globals = globalThis as { __gotProviderWrite?: Promise<unknown> };

/**
 * Under the test runner a player's real keys are never read nor written, so no test can spend them: a test that
 * needs keys points GOT_HOME at a folder of its own.
 */
const testWithoutHome = () => Boolean(process.env.VITEST) && !process.env.GOT_HOME;

export async function loadProviders(): Promise<ProviderFile> {
  if (testWithoutHome()) return { ...EMPTY, providers: {} };
  const file = await loadProviderFile<ProviderFile>();
  if (!file || file.version !== 1 || typeof file.providers !== "object" || !file.providers) return { ...EMPTY, providers: {} };
  const providers: ProviderFile["providers"] = {};
  for (const id of KEY_PROVIDERS) {
    const entry = file.providers[id];
    if (!entry || typeof entry !== "object") continue;
    providers[id] = {
      ...(validKey(entry.key) ? { key: entry.key } : {}),
      ...(validModel(entry.model) ? { model: entry.model } : {}),
      ...(id === "local" && typeof entry.baseUrl === "string" ? { baseUrl: entry.baseUrl } : {}),
      savedAt: typeof entry.savedAt === "string" ? entry.savedAt : "",
    };
  }
  return {
    version: 1,
    active: isKeyProvider(file.active) && providers[file.active] ? file.active : null,
    providers,
  };
}

/** One change at a time: two quick clicks never lose each other's write. */
export function updateProviders(change: (file: ProviderFile) => ProviderFile | void): Promise<ProviderFile> {
  if (testWithoutHome()) return Promise.reject(new Error("A test that saves API keys must set GOT_HOME."));
  const run = (globals.__gotProviderWrite ?? Promise.resolve())
    .catch(() => undefined)
    .then(async () => {
      const file = await loadProviders();
      const next = change(file) ?? file;
      await saveProviderFile(next);
      return next;
    });
  globals.__gotProviderWrite = run;
  return run;
}

/** A service is ready to play once it has what it needs: a key, or (local) an address. */
export const isReady = (id: KeyProvider, entry: ProviderEntry | undefined) => Boolean(entry && (PROVIDERS[id].needsKey ? entry.key : true));

/** The model turns go to on this service: the player's choice, else the service's default. */
export const modelOf = (id: KeyProvider, entry: ProviderEntry | undefined) => entry?.model ?? PROVIDERS[id].defaultModel;

/** The local service's address, else the service's own. */
export const baseUrlOf = (id: KeyProvider, entry: ProviderEntry | undefined) => (id === "local" && entry?.baseUrl) || PROVIDERS[id].baseUrl;

/** What the browser may know: which services are set up, their models and the local address – never a key. */
export function view(file: ProviderFile): KeysView {
  return {
    active: file.active,
    providers: KEY_PROVIDERS.map((id) => {
      const entry = file.providers[id];
      return {
        id,
        saved: isReady(id, entry),
        model: modelOf(id, entry),
        ...(id === "local" ? { baseUrl: baseUrlOf(id, entry) } : {}),
      };
    }),
  };
}

/** The service that plays now, with what it needs, or null for ChatGPT. */
export async function activeProvider(): Promise<{
  id: KeyProvider;
  key?: string;
  model: string;
  baseUrl: string;
} | null> {
  const file = await loadProviders();
  const id = file.active;
  if (!id) return null;
  const entry = file.providers[id];
  if (!isReady(id, entry)) return null;
  return {
    id,
    key: entry?.key,
    model: modelOf(id, entry),
    baseUrl: baseUrlOf(id, entry),
  };
}

/** Signing in with ChatGPT hands the game back to it. */
export async function handBackToChatGpt(): Promise<void> {
  if (!(await loadProviders()).active) return;
  await updateProviders((file) => ({ ...file, active: null }));
}
