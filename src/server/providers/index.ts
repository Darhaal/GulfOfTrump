import "server-only";
import type { z } from "zod";
import { PROVIDERS, type KeyProvider, type LocalMemory } from "@/constants/aiProviders";
import { wordingStream } from "@/engine/wording";
import { shortDashes, type InputMessage, type Usage } from "../chatgpt/responses";
import { noteActivity } from "../activity";
import { AiError } from "../errors";
import { anthropicAdapter, listAnthropicModels } from "./anthropic";
import { compatibleAdapter, listCompatibleModels } from "./compatible";
import { geminiAdapter, listGeminiModels } from "./gemini";
import { localFetch } from "./localFetch";
import { isOllama, modelMemory } from "./ollama";
import { listOpenAiModels, openaiAdapter } from "./openai";
import type { Adapter, ModelLister } from "./types";

/** Hard ceiling on one answer, well above any turn the game asks for; and on how long one may take. */
const MAX_CHARS = 200_000;
export const TIMEOUT_MS = 6 * 60_000;
/**
 * A model on this computer writes nothing until it has loaded and read the whole prompt – on a CPU that alone can
 * outlast TIMEOUT_MS (a live turn on qwen3.5:4b, 8 Dec 2026: four stages queued, none wrote a byte in 13 minutes;
 * 11 Dec: a prompt read at 21–26 tokens a second; the turn's largest, 13,798 tokens, wrote its first byte after
 * 646 s). This cap, three TIMEOUT_MS, stops one that never starts.
 */
export const LOCAL_START_MS = 3 * TIMEOUT_MS;
/**
 * Once it writes, a model on this computer may take as long as it needs, while it keeps writing: on a CPU an answer
 * takes half an hour (11 Dec 2026, qwen3.5:4b: 8,240 tokens at 4.2 a second, 35 minutes), and a fixed limit from the
 * first byte cut a stage that was writing. It is stopped after this long without a byte. Ollama streams every token,
 * so the gaps are a fraction of a second while it writes: over a whole start and turn on 11 Dec (qwen3.5:4b without
 * thinking, nine requests, 3–5.3 tokens a second) the longest gap between two pieces was 1.9 s. Two minutes is some
 * sixty times that, room for a busy machine, and still tells a stuck server within a few minutes.
 */
export const LOCAL_IDLE_MS = 2 * 60_000;
/** Checking a model on this computer loads it first: 56 s of the old 60 s limit for qwen3.5:4b from an SSD (8 Dec 2026). */
const LOCAL_CHECK_MS = 5 * 60_000;
/** The server's own lists and the model's card, read after the check: it answers them without loading anything. */
const MEMORY_MS = 10_000;

const ADAPTERS: Record<(typeof PROVIDERS)[KeyProvider]["kind"], Adapter> = {
  openai: openaiAdapter,
  anthropic: anthropicAdapter,
  gemini: geminiAdapter,
  compatible: compatibleAdapter,
};

const listerOf = (id: KeyProvider): ModelLister => {
  const kind = PROVIDERS[id].kind;
  if (kind === "openai") return listOpenAiModels;
  if (kind === "anthropic") return listAnthropicModels;
  if (kind === "gemini") return listGeminiModels;
  return listCompatibleModels(PROVIDERS[id].name);
};

/**
 * Said with every answer that must be JSON: the services' JSON modes want the word in the request (OpenAI's and
 * Groq's refuse one without it), and a model with no such mode is told plainly.
 */
const JSON_LINE = "Answer with one JSON object only: no text before or after it, no code fence.";

export interface ProviderRequest {
  provider: KeyProvider;
  key?: string;
  model: string;
  baseUrl: string;
  instructions: string;
  input: InputMessage[];
  json?: boolean;
  schema?: z.ZodType;
  signal?: AbortSignal;
  onDelta?: (delta: string) => void;
  onUsage?: (usage: Usage) => void;
  maxTokens?: number;
  brief?: boolean;
  /** For tests: the recorded answers stand in for the network. */
  fetch?: typeof fetch;
}

/**
 * One answer from the service the player has a key for, streamed. Whatever the service, its text goes the way the
 * ChatGPT plan's does (chatgpt/responses.ts): long dashes shortened as it streams, the game's wording of Ukraine put
 * right a few words behind (engine/wording.ts), a ceiling on its length and on its time. What comes back is text
 * only: the caller reads it through the schema and the engine (OutcomeSchema → sanitizeOutcome → applyOutcome).
 */
export async function providerComplete(request: ProviderRequest): Promise<string> {
  const info = PROVIDERS[request.provider];
  if (info.needsKey && !request.key) throw new AiError("no_key", `No ${info.name} key is saved. Add one in Settings.`);
  if (!request.model) throw new AiError("no_model", `No ${info.name} model is chosen. Pick one in Settings.`);
  // The time limit: from the request; on a model on this computer, a cap on the start and then on its silence.
  const local = request.provider === "local";
  const limit = new AbortController();
  let timer = setTimeout(() => limit.abort(), local ? LOCAL_START_MS : TIMEOUT_MS);
  const onActivity = () => {
    if (!local) return;
    clearTimeout(timer);
    timer = setTimeout(() => limit.abort(), LOCAL_IDLE_MS);
    noteActivity();
  };
  const signal = AbortSignal.any([request.signal ?? new AbortController().signal, limit.signal]);
  const wording = wordingStream();
  let text = "";
  const take = (piece: string) => {
    if (!piece) return;
    text += piece;
    if (text.length > MAX_CHARS) throw new AiError("response_too_large", "The answer was too long.");
    request.onDelta?.(piece);
  };
  try {
    const usage = await ADAPTERS[info.kind]({
      provider: request.provider,
      key: request.key,
      model: request.model,
      baseUrl: request.baseUrl,
      instructions: request.json ? `${request.instructions}\n\n${JSON_LINE}` : request.instructions,
      input: request.input,
      json: request.json,
      schema: request.schema,
      maxTokens: request.maxTokens,
      brief: request.brief,
      signal,
      onText: (piece) => take(wording.push(shortDashes(piece))),
      onActivity,
      fetch: request.fetch ?? (local ? localFetch : undefined),
    });
    take(wording.end());
    request.onUsage?.({
      model: request.model,
      input: usage.input,
      output: usage.output,
    });
    return text;
  } catch (error) {
    if (request.signal?.aborted) throw new AiError("cancelled", "The request was cancelled.");
    if (signal.aborted && !(error instanceof AiError && error.code !== "provider_unreachable" && error.code !== "cancelled" && error.code !== "timeout")) {
      // A model on this computer that runs out of time is too slow for the turn there, not having a bad moment.
      if (local) throw new AiError("local_too_slow", `The model on this computer did not answer in time.`, true);
      throw new AiError("timeout", `${info.name} took too long to answer. Try again.`, true);
    }
    if (error instanceof AiError) throw error;
    throw new AiError("stream_interrupted", `The connection to ${info.name} was interrupted. Try again.`, true);
  } finally {
    clearTimeout(timer);
  }
}

/** Whether the SDK retries on its own (Claude's), so the game does not try again on top of it. */
export const retriesItself = (id: KeyProvider) => PROVIDERS[id].kind === "anthropic";

/**
 * The model a check asks: the player's own choice always (if the service lacks it, the check says so); else the
 * catalogue's, the default first, as the service lists them; else the default even unlisted (aliases often are);
 * else – the local server, which has no default – the first it lists.
 */
function pick(id: KeyProvider, chosen: string | undefined, listed: string[]): string {
  if (chosen) return chosen;
  const info = PROVIDERS[id];
  for (const model of [info.defaultModel, ...info.models]) if (model && listed.includes(model)) return model;
  return info.defaultModel || listed[0] || "";
}

export interface CheckResult {
  /** The models this key may use, as the service lists them (empty when it does not say). */
  models: string[];
  /** The model the check asked: the chosen one if the service has it, else the default, else its first. */
  model: string;
  /** What a turn needs of this computer's memory, for a model Ollama runs. */
  memory?: LocalMemory;
}

/** A check that failed on a model Ollama runs, with what a turn needs of the memory: that may be why. */
export class CheckError extends AiError {
  constructor(
    cause: AiError,
    readonly memory: LocalMemory,
  ) {
    super(cause.code, cause.message, cause.retryable, cause.status, cause.resetsAt);
  }
}

/**
 * Checks a key, or the local server's address, the way a turn would use it: the service's model list (free), then
 * the shortest JSON answer the chosen model can give (a few dozen tokens). The key goes to the service only.
 */
export async function checkProvider(request: {
  provider: KeyProvider;
  key?: string;
  model?: string;
  baseUrl: string;
  fetch?: typeof fetch;
  signal?: AbortSignal;
}): Promise<CheckResult> {
  const info = PROVIDERS[request.provider];
  if (info.needsKey && !request.key) throw new AiError("no_key", `No ${info.name} key is saved. Add one in Settings.`);
  const signal = AbortSignal.any([request.signal ?? new AbortController().signal, AbortSignal.timeout(request.provider === "local" ? LOCAL_CHECK_MS : 60_000)]);
  const doFetch = request.fetch ?? (request.provider === "local" ? localFetch : fetch);
  /** What a turn needs on this model; asked with a limit of its own, since the check's may be what ran out. */
  const memoryOf = async (model: string): Promise<LocalMemory | null> => {
    if (request.provider !== "local" || request.signal?.aborted) return null;
    const own = AbortSignal.any([request.signal ?? new AbortController().signal, AbortSignal.timeout(MEMORY_MS)]);
    return (await isOllama(request.baseUrl, own, doFetch)) ? modelMemory(request.baseUrl, model, undefined, own, doFetch) : null;
  };
  let listed: string[] = [];
  try {
    listed = await listerOf(request.provider)({
      key: request.key,
      baseUrl: request.baseUrl,
      signal,
      fetch: request.fetch ?? (request.provider === "local" ? localFetch : undefined),
    });
  } catch (error) {
    // A refused key or an address with nothing behind it fails here; a service that only hides its list does not.
    if (error instanceof AiError && ["invalid_api_key", "key_quota", "provider_unreachable", "cancelled", "timeout"].includes(error.code)) throw error;
  }
  const model = pick(request.provider, request.model, listed);
  if (!model) throw new AiError("no_model", `${info.name} lists no models. Download one, then check again.`);
  try {
    await providerComplete({
      provider: request.provider,
      key: request.key,
      model,
      baseUrl: request.baseUrl,
      instructions: 'This is a connection check. Answer with the JSON object {"ok":true}.',
      input: [{ role: "user", content: "Check." }],
      json: true,
      maxTokens: 2048,
      brief: true,
      signal,
      fetch: request.fetch,
    });
  } catch (error) {
    // The key and the model answered; only the check's small ceiling cut the answer short.
    if (!(error instanceof AiError && error.code === "response_incomplete")) {
      // The check's own limit is not the player's cancelling it.
      const late = error instanceof AiError && error.code === "cancelled" && !request.signal?.aborted;
      const failure = late ? new AiError(request.provider === "local" ? "local_too_slow" : "timeout", `${info.name} took too long to answer. Try again.`, true) : error;
      const memory = failure instanceof AiError ? await memoryOf(model) : null;
      throw memory ? new CheckError(failure as AiError, memory) : failure;
    }
  }
  // The check's own request is a few hundred tokens: a model that answers it may still have no room for a turn.
  const memory = await memoryOf(model);
  return { models: listed.length ? listed : [...info.models], model, ...(memory ? { memory } : {}) };
}
