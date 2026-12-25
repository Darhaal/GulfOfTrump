import "server-only";
import { memoryVerdict, type LocalMemory } from "@/constants/aiProviders";
import { AiError } from "../errors";
import { errorCode, noMemory, providerError, sendError } from "./errors";
import { contextBytes, keptPrompts, memoryHere, memoryNeeded, onThisComputer, saysNoMemory } from "./localMemory";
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
 * The context a turn comes to ask for, for telling the player what it takes before one is played: the longest stage's
 * prompt was 27,135 tokens (the world stage of a second turn, 2022 Ukraine, qwen3.5:4b, 18 Dec 2026), and the answer's
 * room makes it 36,864.
 */
export const TURN_CONTEXT = 36_864;
/** The shortest context a turn is told to need (error.context_too_long: 32K tokens): below it no stage of one is sent. */
const LEAST_CONTEXT = 32_768;

/**
 * What is known about a server: Ollama or not (asked again while not), each model's longest context, the largest
 * context asked of it so far – a smaller request takes that one too, so stages of different lengths, some at once,
 * keep the model loaded instead of reloading it for each (minutes on a CPU) – and the models it was last seen running on
 * the processor.
 */
type Card = { context?: number; thinks: boolean; perToken?: number };
type Known = { ollama?: true; cards: Map<string, Card>; asked: Map<string, number>; onProcessor: Set<string> };
const known = ((globalThis as { __gotOllama?: WeakMap<typeof fetch, Map<string, Known>> }).__gotOllama ??= new WeakMap());

const originOf = (baseUrl: string) => baseUrl.replace(/\/+$/, "").replace(/\/v1$/, "");

function knownFor(doFetch: typeof fetch, origin: string): Known {
  let byOrigin = known.get(doFetch);
  if (!byOrigin) known.set(doFetch, (byOrigin = new Map()));
  let entry = byOrigin.get(origin);
  if (!entry) byOrigin.set(origin, (entry = { cards: new Map(), asked: new Map(), onProcessor: new Set() }));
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
 * What the model's own card says (/api/show): the longest context it takes (`<architecture>.context_length`), whether
 * it thinks before it answers (`capabilities` has "thinking"), and what a token of context takes (localMemory.ts).
 * Kept once the card has answered.
 */
async function modelCard(origin: string, model: string, call: { signal: AbortSignal }, doFetch: typeof fetch): Promise<Card> {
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
    const perToken = contextBytes(body?.model_info);
    const card: Card = {
      ...(typeof found === "number" ? { context: found } : {}),
      ...(perToken ? { perToken } : {}),
      thinks: Array.isArray(body?.capabilities) && body.capabilities.includes("thinking"),
    };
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

/** How long the server may take to say what it holds: it answers from its own lists, and a turn does not wait on them. */
const LISTS_MS = 5000;

type Listed = { name?: unknown; model?: unknown; size?: unknown; size_vram?: unknown };
/** The model's own line in one of the server's lists (/api/tags, what is on the disk; /api/ps, what is loaded). */
async function listed(origin: string, list: "tags" | "ps", model: string, signal: AbortSignal, doFetch: typeof fetch): Promise<Listed | undefined> {
  const response = await doFetch(`${origin}/api/${list}`, { signal: AbortSignal.any([signal, AbortSignal.timeout(LISTS_MS)]), redirect: "error" });
  const body = (await response.json()) as { models?: Listed[] } | null;
  const names = [model, `${model}:latest`];
  return (body?.models ?? []).find((m) => names.includes(String(m?.name)) || names.includes(String(m?.model)));
}

const bytes = (v: unknown) => (typeof v === "number" && v > 0 ? v : 0);

/** The model as the server has it loaded now, if it has; whether it runs on the processor is kept for when it is gone (ollamaChat). */
async function loadedModel(origin: string, model: string, signal: AbortSignal, doFetch: typeof fetch): Promise<{ size: number; onCard: number } | null> {
  const line = await listed(origin, "ps", model, signal, doFetch);
  if (!line) return null;
  const { onProcessor } = knownFor(doFetch, origin);
  const onCard = bytes(line.size_vram);
  if (onCard) onProcessor.delete(model);
  else onProcessor.add(model);
  return { size: bytes(line.size), onCard };
}

/**
 * The memory the model needs with this context – by default a turn's, or the longest asked of it – and what this
 * computer has for it: what is free, and what the server's copy of the same model holds already, since a longer
 * context replaces it. Null when the server or the model's card does not say enough. A server on another machine has
 * its own memory: only the need is told.
 */
export async function modelMemory(baseUrl: string, model: string, context: number | undefined, signal: AbortSignal, doFetch: typeof fetch = fetch): Promise<LocalMemory | null> {
  const origin = originOf(baseUrl);
  const card = await modelCard(origin, model, { signal }, doFetch);
  if (!card.perToken) return null;
  const wanted = context ?? Math.max(TURN_CONTEXT, knownFor(doFetch, origin).asked.get(model) ?? 0);
  const size = card.context ? Math.min(wanted, card.context) : wanted;
  try {
    const [disk, loaded] = await Promise.all([listed(origin, "tags", model, signal, doFetch), loadedModel(origin, model, signal, doFetch)]);
    const file = bytes(disk?.size);
    if (!file) return null;
    const here = onThisComputer(baseUrl) ? memoryHere() : undefined;
    return {
      needs: memoryNeeded({ file, perToken: card.perToken }, size),
      onCard: Boolean(loaded?.onCard),
      ...(context === undefined && card.context && card.context < LEAST_CONTEXT ? { tooShort: true } : {}),
      ...(here ? { total: here.total } : {}),
      ...(here?.free !== undefined ? { free: here.free + (loaded ? Math.max(0, loaded.size - loaded.onCard) : 0) } : {}),
      ...(loaded ? { kept: keptPrompts(card.perToken, size) } : {}),
    };
  } catch {
    return null;
  }
}

/** What a model that had no room ends in: out of time, its process gone, or the server's own failure. */
const NO_ROOM = new Set(["timeout", "provider_unavailable", "provider_unreachable", "provider_error", "stream_interrupted"]);

/**
 * One answer from Ollama. A model that needed more memory than there was and then failed is told as that, not as a
 * slow or a silent one: nothing refuses to load it, the computer pages it to the disk and the turn runs out of time.
 * Only of a model seen running on the processor: before it loads the server does not say where it will run, and what a
 * graphics card has is not known here.
 */
export async function ollamaChat(call: ProviderCall, name: string): Promise<{ input?: number; output?: number }> {
  const room = { short: false };
  try {
    return await chat(call, name, room);
  } catch (error) {
    if (room.short && (!(error instanceof AiError) || NO_ROOM.has(error.code))) {
      const doFetch = call.fetch ?? fetch;
      const origin = originOf(call.baseUrl);
      // The request's own signal may be what ended it: the look has a limit of its own (listed).
      await loadedModel(origin, call.model, new AbortController().signal, doFetch).catch(() => null);
      if (knownFor(doFetch, origin).onProcessor.has(call.model)) throw noMemory();
    }
    throw error;
  }
}

/** The answer through Ollama's own chat route, streamed as JSON lines, with the context sized to the request. */
async function chat(call: ProviderCall, name: string, room: { short: boolean }): Promise<{ input?: number; output?: number }> {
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
  // Looked at before the model loads: afterwards what it took is no longer free.
  const memory = card.perToken ? await modelMemory(call.baseUrl, call.model, numCtx, call.signal, doFetch) : null;
  const verdict = memory && memoryVerdict(memory);
  room.short = verdict === "short" || verdict === "tooBig";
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
    if (saysNoMemory(body)) throw noMemory();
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
      if (chunk.error) throw saysNoMemory(chunk) ? noMemory() : providerError(name, undefined, errorCode(chunk));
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
