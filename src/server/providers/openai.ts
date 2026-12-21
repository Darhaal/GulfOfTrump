import "server-only";
import { AiError } from "../errors";
import { errorCode, providerError, sendError } from "./errors";
import { sseData } from "./sse";
import type { Adapter, ModelLister } from "./types";

const NAME = "OpenAI";
const count = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : undefined);

/**
 * OpenAI's Responses API with the player's API key: the same request the ChatGPT plan takes (instructions, input,
 * `store: false`, streamed, no sampling parameters), plus JSON mode (`text.format: json_object`) for the game's
 * answers. An answer counts as complete only on `response.completed`.
 */
export const openaiAdapter: Adapter = async (call) => {
  let response: Response;
  try {
    response = await (call.fetch ?? fetch)(`${call.baseUrl}/responses`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${call.key ?? ""}`,
        "content-type": "application/json",
        accept: "text/event-stream",
      },
      body: JSON.stringify({
        model: call.model,
        instructions: call.instructions,
        input: call.input.map((m) => ({ role: m.role, content: m.content })),
        store: false,
        stream: true,
        ...(call.json ? { text: { format: { type: "json_object" } } } : {}),
        ...(call.maxTokens ? { max_output_tokens: call.maxTokens } : {}),
      }),
      signal: call.signal,
      // A redirect could carry the key to another host.
      redirect: "error",
    });
  } catch (error) {
    throw sendError(NAME, error, false, call.signal.aborted);
  }
  if (!response.ok || !response.body) {
    const body = await response.json().catch(() => null);
    throw providerError(NAME, response.status, errorCode(body));
  }
  for await (const data of sseData(response.body)) {
    if (data === "[DONE]") continue;
    let event: {
      type?: string;
      delta?: unknown;
      response?: {
        error?: unknown;
        usage?: { input_tokens?: unknown; output_tokens?: unknown };
      };
      error?: unknown;
    };
    try {
      event = JSON.parse(data);
    } catch {
      throw new AiError("invalid_stream", `${NAME} sent a malformed event. Try again.`, true);
    }
    if (event.type === "response.output_text.delta" && typeof event.delta === "string") call.onText(event.delta);
    else if (event.type === "response.failed") throw providerError(NAME, undefined, errorCode(event.response?.error ?? event.response));
    else if (event.type === "error") throw providerError(NAME, undefined, errorCode(event));
    else if (event.type === "response.incomplete") throw new AiError("response_incomplete", `${NAME} stopped before finishing. Try again.`, true);
    else if (event.type === "response.completed") {
      const usage = event.response?.usage;
      return {
        input: count(usage?.input_tokens),
        output: count(usage?.output_tokens),
      };
    }
  }
  throw new AiError("stream_interrupted", `The answer from ${NAME} ended before it was complete. Try again.`, true);
};

/** Models that write text: the GPT and o-series families, not audio, image, embedding or moderation ones. */
const TEXT_MODEL = /^(gpt-|o\d|chatgpt-)/;
const NOT_TEXT = /(audio|realtime|image|tts|transcribe|embedding|moderation|search|dall-e|whisper)/;

export const listOpenAiModels: ModelLister = async ({ key, baseUrl, signal, fetch: doFetch }) => {
  let response: Response;
  try {
    response = await (doFetch ?? fetch)(`${baseUrl}/models`, {
      headers: { authorization: `Bearer ${key ?? ""}` },
      signal,
      redirect: "error",
    });
  } catch (error) {
    throw sendError(NAME, error, false, signal.aborted);
  }
  const body = (await response.json().catch(() => null)) as {
    data?: { id?: unknown }[];
  } | null;
  if (!response.ok) throw providerError(NAME, response.status, errorCode(body));
  return (body?.data ?? []).map((m) => m?.id).filter((id): id is string => typeof id === "string" && TEXT_MODEL.test(id) && !NOT_TEXT.test(id));
};
