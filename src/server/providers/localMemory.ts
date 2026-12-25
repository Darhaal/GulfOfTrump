import "server-only";
import os from "node:os";

/**
 * The memory a model on this computer needs for a turn, told to the player before it fails. Without a graphics card
 * Ollama loads a model that does not fit all the same (ollama/ollama v0.40.22 server/sched.go weighs only what goes to a
 * card): the system pages it out and the turn ends as too slow, or the model's process dies.
 *
 * The estimate: the model's file; for every token of context a key and a value of 16 bits in each layer that keeps
 * them, as the model's own card counts its layers; the working buffers; and the prompts Ollama keeps for the next
 * requests. The last two are fitted together to Ollama's log of qwen3.5:4b (3,170 MiB, 32 KiB a token), 13 and 18 Dec
 * 2026, on a processor:
 *
 *   context   the model by the log, and the prompts it kept    this estimate
 *   12,288    4,649 MiB (3,998 + 651)                           4,655
 *   28,672    5,412 MiB (4,541 + 871)                           5,679
 *   36,864    about 5,950 MiB (free memory before and after)    6,191
 *
 * One model on one computer: another's figure is computed from its own card, not measured.
 */

const MIB = 1024 * 1024;
/** The working buffers, whatever the context: with the kept prompts below, the fit to the three loads above. */
const BUFFERS = 717 * MIB;
/** The prompts already read are kept for the next ones: counted as the context's own size again (871 MiB beside a context
 * of 896 after an evening's requests), up to the ceiling Ollama's server sets for them, 8,192 MiB. */
const KEPT_CEILING = 8192 * MIB;

/** What a model's card (/api/show, model_info) says one token of its context takes, in bytes; undefined when it does not say. */
export function contextBytes(info: Record<string, unknown> | undefined): number | undefined {
  const arch = info?.["general.architecture"];
  if (typeof arch !== "string") return undefined;
  const read = (key: string) => info![`${arch}.${key}`];
  const num = (key: string) => {
    const v = read(key);
    return typeof v === "number" && Number.isFinite(v) && v > 0 ? v : undefined;
  };
  // Layers that keep only a window of the last tokens (Gemma 3, gpt-oss) take far less, and the card does not say which
  // of them do; a list the server left empty (Ollama up to 0.34 sends null for one) does not say either. No figure then.
  const unsaid = (key: string) => {
    const v = read(key);
    return `${arch}.${key}` in info! && (v === null || (Array.isArray(v) && !v.length));
  };
  if (num("attention.sliding_window") || unsaid("attention.head_count_kv") || unsaid("attention.recurrent_layers")) return undefined;
  const layers = num("block_count");
  const heads = num("attention.head_count");
  // One number for every layer, or a list with each layer's own.
  const kept = read("attention.head_count_kv") ?? heads;
  const width = num("embedding_length");
  const each = heads && width ? width / heads : undefined;
  const key = num("attention.key_length") ?? each;
  const value = num("attention.value_length") ?? each;
  if (!layers || !key || !value) return undefined;
  // A layer that carries a state of a fixed size instead of keeping every token (qwen3.5: three in four) takes nothing more.
  const recurrent = read("attention.recurrent_layers");
  let all = 0;
  for (let i = 0; i < layers; i++) {
    if (Array.isArray(recurrent) && recurrent[i] === true) continue;
    const n: unknown = Array.isArray(kept) ? kept[i] : kept;
    if (typeof n === "number" && n > 0) all += n;
  }
  return all ? all * (key + value) * 2 : undefined;
}

/** The prompts the server comes to keep beside a context, in bytes. */
export const keptPrompts = (perToken: number, context: number) => Math.min(KEPT_CEILING, context * perToken);

/** What the model takes in all with this context, in bytes. */
export const memoryNeeded = (model: { file: number; perToken: number }, context: number) => model.file + BUFFERS + context * model.perToken + keptPrompts(model.perToken, context);

/** Whether an address is this computer's own: a server on another machine has its own memory, which nothing here can read. */
export function onThisComputer(baseUrl: string): boolean {
  try {
    const { hostname } = new URL(baseUrl);
    return hostname === "localhost" || hostname.endsWith(".localhost") || hostname === "[::1]" || /^127\./.test(hostname);
  } catch {
    return false;
  }
}

/** This computer's memory, in bytes. macOS counts only untouched pages as free, a small part of what it would give: there `free` is left out. */
export function memoryHere(): { total: number; free?: number } {
  return { total: os.totalmem(), ...(process.platform === "darwin" ? {} : { free: os.freemem() }) };
}

/**
 * Whether a local server's error says the model had no memory: Ollama's words for it (v0.40.22 llm/status.go; "requires
 * more system memory" is an earlier version's, no longer in this one) and LM Studio's ("insufficient system resources",
 * from its users' reports). What Ollama says whenever the model's process dies, "this may be due to resource limitations
 * or an internal error", is not one: it names no cause. The words are only recognised, never shown.
 */
const NO_MEMORY = /out[ -]of[ -](?:device[ -])?memory|(?:not enough|insufficient) memory|insufficient system resources|requires more system memory|failed to allocate|allocation failed|malloc failed|failed to reserve graph/i;
export function saysNoMemory(body: unknown): boolean {
  const error = body && typeof body === "object" ? ((body as { error?: unknown }).error ?? body) : body;
  const said = typeof error === "string" ? error : error && typeof error === "object" ? (error as { message?: unknown }).message : undefined;
  return typeof said === "string" && NO_MEMORY.test(said.slice(0, 4000));
}
