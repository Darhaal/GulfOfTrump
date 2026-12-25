import "server-only";
import { PROVIDERS } from "@/constants/aiProviders";
import { AiError } from "../errors";
import { errorCode, noMemory, providerError, sendError } from "./errors";
import { saysNoMemory } from "./localMemory";
import { isOllama, ollamaChat } from "./ollama";
import { sseData } from "./sse";
import type { Adapter, ModelLister, ProviderCall } from "./types";

const count = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : undefined);

/**
 * Servers that refused the extras – JSON mode, the usage line – for a model, by service, address and model: asked
 * plainly from then on, in this server's life. An older Ollama, LM Studio, some routes on OpenRouter.
 */
const plain = ((globalThis as { __gotPlainCompatible?: Set<string> }).__gotPlainCompatible ??= new Set<string>());

/**
 * A reasoning model on a local server may think aloud first, inside <think>…</think>: that part is not the answer.
 * Text is held back only while it could still turn out to be such an opening.
 */
export function withoutThinking(onText: (text: string) => void) {
  let state: "start" | "thinking" | "answer" = "start";
  let held = "";
  return (piece: string) => {
    if (state === "answer") return onText(piece);
    held += piece;
    if (state === "start") {
      const lead = held.trimStart();
      if ("<think>".startsWith(lead) && lead.length < 7) return;
      if (!lead.startsWith("<think>")) {
        state = "answer";
        const out = held;
        held = "";
        return onText(out);
      }
      state = "thinking";
    }
    const end = held.indexOf("</think>");
    if (end < 0) return;
    state = "answer";
    const rest = held.slice(end + "</think>".length).replace(/^\s+/, "");
    held = "";
    if (rest) onText(rest);
  };
}

/**
 * The OpenAI-compatible chat completions most services offer – OpenRouter, xAI, DeepSeek, Mistral, Groq – and the
 * local servers (Ollama, LM Studio), streamed. JSON mode (`response_format: json_object`) where the service takes it;
 * the game's instructions are the system message and its notes to the model go as the player's words, which every
 * such server accepts. Reasoning a model streams beside its answer is left out.
 */
export const compatibleAdapter: Adapter = async (call) => {
  const info = PROVIDERS[call.provider];
  // Ollama, on its own route: there the context is sized to the request, never cut short (providers/ollama.ts).
  if (call.provider === "local" && (await isOllama(call.baseUrl, call.signal, call.fetch))) return ollamaChat(call, info.name);
  const id = `${call.provider}|${call.baseUrl}|${call.model}`;
  const attempt = async (extras: boolean) => {
    const body = {
      model: call.model,
      messages: [
        { role: "system", content: call.instructions },
        ...call.input.map((m) => ({
          role: m.role === "assistant" ? "assistant" : "user",
          content: m.content,
        })),
      ],
      stream: true,
      ...(extras && call.json && info.jsonObject ? { response_format: { type: "json_object" } } : {}),
      ...(extras && info.streamUsage ? { stream_options: { include_usage: true } } : {}),
      ...(call.maxTokens ? { max_tokens: call.maxTokens } : {}),
    };
    try {
      return await (call.fetch ?? fetch)(`${call.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          ...(call.key ? { authorization: `Bearer ${call.key}` } : {}),
          "content-type": "application/json",
          accept: "text/event-stream",
        },
        body: JSON.stringify(body),
        signal: call.signal,
        redirect: "error",
      });
    } catch (error) {
      throw sendError(info.name, error, false, call.signal.aborted);
    }
  };
  const extras = !plain.has(id) && Boolean((call.json && info.jsonObject) || info.streamUsage);
  let response = await attempt(extras);
  if (extras && (response.status === 400 || response.status === 422)) {
    // Refused with the extras: once more without them, and this model is asked plainly from now on.
    await response.body?.cancel().catch(() => undefined);
    const again = await attempt(false);
    if (again.ok) plain.add(id);
    response = again;
  }
  if (!response.ok || !response.body) {
    const body = await response.json().catch(() => null);
    if (call.provider === "local" && saysNoMemory(body)) throw noMemory();
    throw providerError(info.name, response.status, errorCode(body));
  }
  return read(call, info.name, response.body);
};

async function read(call: ProviderCall, name: string, body: ReadableStream) {
  const text = withoutThinking(call.onText);
  let usage: { input?: number; output?: number } = {};
  let finished = false;
  for await (const data of sseData(body)) {
    call.onActivity?.();
    if (data === "[DONE]") return usage;
    let chunk: {
      choices?: { delta?: { content?: unknown }; finish_reason?: unknown }[];
      usage?: { prompt_tokens?: unknown; completion_tokens?: unknown };
      error?: unknown;
    };
    try {
      chunk = JSON.parse(data);
    } catch {
      throw new AiError("invalid_stream", `${name} sent a malformed event. Try again.`, true);
    }
    if (chunk.error) throw call.provider === "local" && saysNoMemory(chunk) ? noMemory() : providerError(name, undefined, errorCode(chunk));
    if (chunk.usage)
      usage = {
        input: count(chunk.usage.prompt_tokens),
        output: count(chunk.usage.completion_tokens),
      };
    const choice = chunk.choices?.[0];
    if (typeof choice?.delta?.content === "string" && choice.delta.content) text(choice.delta.content);
    const finish = typeof choice?.finish_reason === "string" ? choice.finish_reason : "";
    if (finish === "length") throw new AiError("response_incomplete", `${name} stopped before finishing. Try again.`, true);
    if (finish === "content_filter") throw new AiError("refused", `${name} declined to answer this request.`, false);
    if (finish) finished = true;
  }
  // A server that ends the stream after its last choice without the closing [DONE] line still finished.
  if (finished) return usage;
  throw new AiError("stream_interrupted", `The answer from ${name} ended before it was complete. Try again.`, true);
}

export const listCompatibleModels =
  (name: string): ModelLister =>
  async ({ key, baseUrl, signal, fetch: doFetch }) => {
    let response: Response;
    try {
      response = await (doFetch ?? fetch)(`${baseUrl}/models`, {
        headers: key ? { authorization: `Bearer ${key}` } : {},
        signal,
        redirect: "error",
      });
    } catch (error) {
      throw sendError(name, error, false, signal.aborted);
    }
    const body = (await response.json().catch(() => null)) as {
      data?: { id?: unknown }[];
    } | null;
    if (!response.ok) throw providerError(name, response.status, errorCode(body));
    return (body?.data ?? [])
      .map((m) => m?.id)
      .filter((id): id is string => typeof id === "string" && Boolean(id) && !/(embed|whisper|tts|guard|moderation)/i.test(id));
  };
