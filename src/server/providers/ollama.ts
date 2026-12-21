import "server-only";
import { AiError } from "../errors";
import { errorCode, providerError, sendError } from "./errors";
import type { ProviderCall } from "./types";
import { withoutThinking } from "./compatible";

/**
 * Ollama gives a model a context of 4096 tokens unless told otherwise (its log on a machine without a graphics card:
 * "vram-based default context … default_num_ctx=4096", Ollama 0.40.21, 8 Dec 2026), and cuts a longer prompt without
 * a word – a turn's prompt runs to 11–12 thousand tokens (docs/world.md). Its OpenAI-compatible route has no way to
 * ask for more, so the game talks to Ollama through its own /api/chat and sizes the context to every request.
 */

/** Characters per token the estimate assumes, on the safe side so a prompt is never guessed shorter than it is:
 * measured on qwen3.5:4b against Ollama's own prompt_eval_count, 11 Dec 2026 – 3.98, 3.48 and 3.59 for the start's
 * government and people parts and a turn's orders stage (10,803, 8,003 and 36,354 characters of a Russian game).
 * 2.5 before it asked a context half again too large: 24,576 for a stage that used 16,303. */
const CHARS_PER_TOKEN = 3.3;
/** Room for the answer, and for a reasoning model's thinking before it, when the call sets no ceiling of its own. */
const ANSWER_ROOM = 8192;
/** Contexts come in steps, so the model is not reloaded for every few tokens of difference between two requests. */
const STEP = 4096;

/**
 * What is known about a server: Ollama or not (asked again while not), each model's longest context, and the largest
 * context asked of it so far – a smaller request takes that one too, so stages of different lengths, some at once,
 * keep the model loaded instead of reloading it for each (minutes on a CPU).
 */
type Card = { context?: number; thinks: boolean };
type Known = { ollama?: true; cards: Map<string, Card>; asked: Map<string, number> };
const known = ((globalThis as { __gotOllama?: WeakMap<typeof fetch, Map<string, Known>> }).__gotOllama ??= new WeakMap());

const originOf = (baseUrl: string) => baseUrl.replace(/\/+$/, "").replace(/\/v1$/, "");

function knownFor(doFetch: typeof fetch, origin: string): Known {
  let byOrigin = known.get(doFetch);
  if (!byOrigin) known.set(doFetch, (byOrigin = new Map()));
  let entry = byOrigin.get(origin);
  if (!entry) byOrigin.set(origin, (entry = { cards: new Map(), asked: new Map() }));
  return entry;
}

/** Whether the local server at this address is Ollama: only Ollama answers /api/version with its version. */
export async function isOllama(baseUrl: string, signal: AbortSignal, doFetch: typeof fetch = fetch): Promise<boolean> {
  const origin = originOf(baseUrl);
  const entry = knownFor(doFetch, origin);
  if (entry.ollama) return true;
  try {
    const response = await doFetch(`${origin}/api/version`, { signal, redirect: "error" });
    const body = (await response.json().catch(() => null)) as { version?: unknown } | null;
    if (response.ok && typeof body?.version === "string") entry.ollama = true;
  } catch {
    // Not Ollama, or not up: the OpenAI-compatible route tells the player which.
  }
  return Boolean(entry.ollama);
}

/**
 * What the model's own card says (/api/show): the longest context it takes (`<architecture>.context_length`), and
 * whether it thinks before it answers (`capabilities` has "thinking"). Kept once the card has answered.
 */
async function modelCard(origin: string, model: string, call: ProviderCall, doFetch: typeof fetch): Promise<Card> {
  const entry = knownFor(doFetch, origin);
  const cached = entry.cards.get(model);
  if (cached) return cached;
  try {
    const response = await doFetch(`${origin}/api/show`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model }),
      signal: call.signal,
      redirect: "error",
    });
    if (!response.ok) return { thinks: false };
    const body = (await response.json().catch(() => null)) as { model_info?: Record<string, unknown>; capabilities?: unknown } | null;
    const found = Object.entries(body?.model_info ?? {}).find(([k, v]) => k.endsWith(".context_length") && typeof v === "number" && v > 0)?.[1];
    const card: Card = { ...(typeof found === "number" ? { context: found } : {}), thinks: Array.isArray(body?.capabilities) && body.capabilities.includes("thinking") };
    entry.cards.set(model, card);
    return card;
  } catch {
    return { thinks: false };
  }
}

/**
 * The context a request needs: its prompt, guessed from its length on the safe side, and the answer's room; in steps,
 * never below Ollama's own default. Past the model's longest context the request is not sent at all – Ollama would
 * cut the prompt and the model would answer a turn it never read whole.
 */
export function contextFor(promptChars: number, maxTokens: number | undefined, modelMax: number | undefined, already = 0): { numCtx: number; numPredict: number } {
  const prompt = Math.ceil(promptChars / CHARS_PER_TOKEN);
  const room = maxTokens ?? ANSWER_ROOM;
  if (modelMax !== undefined && prompt + room > modelMax) {
    throw new AiError("context_too_long", `The model reads at most ${modelMax} tokens; this request needs about ${prompt + room}.`, false);
  }
  const stepped = Math.max(STEP, already, Math.ceil((prompt + room) / STEP) * STEP);
  const numCtx = modelMax !== undefined ? Math.min(stepped, modelMax) : stepped;
  // The answer may fill what the prompt leaves, no more: past it Ollama would shift the prompt out to keep writing.
  return { numCtx, numPredict: numCtx - prompt };
}

/** One answer from Ollama's own chat route, streamed as JSON lines, with the context sized to the request. */
export async function ollamaChat(call: ProviderCall, name: string): Promise<{ input?: number; output?: number }> {
  const doFetch = call.fetch ?? fetch;
  const origin = originOf(call.baseUrl);
  const messages = [
    { role: "system", content: call.instructions },
    ...call.input.map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content })),
  ];
  const promptChars = messages.reduce((sum, m) => sum + m.content.length, 0);
  const entry = knownFor(doFetch, origin);
  const card = await modelCard(origin, call.model, call, doFetch);
  const { numCtx, numPredict } = contextFor(promptChars, call.maxTokens, card.context, entry.asked.get(call.model));
  entry.asked.set(call.model, numCtx);
  let response: Response;
  try {
    response = await doFetch(`${origin}/api/chat`, {
      method: "POST",
      headers: { ...(call.key ? { authorization: `Bearer ${call.key}` } : {}), "content-type": "application/json" },
      body: JSON.stringify({
        model: call.model,
        messages,
        stream: true,
        ...(call.json ? { format: "json" } : {}),
        // A thinking model answers without thinking first: on 11 Dec 2026 qwen3.5:4b's thinking was 78–93% of what it
        // wrote (25,374 characters of thinking to a 4,065-character answer), half an hour a stage on a CPU, and the
        // game reads only the answer. Sent only to a model whose card says it thinks: the others have nothing to turn
        // off, and an older Ollama need not know the field.
        ...(card.thinks ? { think: false } : {}),
        options: { num_ctx: numCtx, num_predict: numPredict },
      }),
      signal: call.signal,
      redirect: "error",
    });
  } catch (error) {
    throw sendError(name, error, false, call.signal.aborted);
  }
  if (!response.ok || !response.body) {
    const body = await response.json().catch(() => null);
    throw providerError(name, response.status, errorCode(body));
  }
  const text = withoutThinking(call.onText);
  const decoder = new TextDecoder();
  const reader = response.body.getReader();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (value) {
      call.onActivity?.();
      buffer += decoder.decode(value, { stream: true });
    }
    const lines = buffer.split("\n");
    buffer = done ? "" : (lines.pop() ?? "");
    for (const line of lines) {
      if (!line.trim()) continue;
      let chunk: { message?: { content?: unknown }; done?: unknown; done_reason?: unknown; prompt_eval_count?: unknown; eval_count?: unknown; error?: unknown };
      try {
        chunk = JSON.parse(line);
      } catch {
        throw new AiError("invalid_stream", `${name} sent a malformed event. Try again.`, true);
      }
      if (chunk.error) throw providerError(name, undefined, errorCode(chunk));
      // Thinking comes apart from the answer (`message.thinking`) and is left out, as on the other routes.
      if (typeof chunk.message?.content === "string" && chunk.message.content) text(chunk.message.content);
      if (chunk.done === true) {
        if (chunk.done_reason === "length") throw new AiError("response_incomplete", `${name} stopped before finishing. Try again.`, true);
        const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v) : undefined);
        return { input: count(chunk.prompt_eval_count), output: count(chunk.eval_count) };
      }
    }
    if (done) break;
  }
  throw new AiError("stream_interrupted", `The answer from ${name} ended before it was complete. Try again.`, true);
}
