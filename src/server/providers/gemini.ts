import "server-only";
import { AiError } from "../errors";
import { errorCode, providerError, sendError } from "./errors";
import { sseData } from "./sse";
import type { Adapter, ModelLister } from "./types";

const NAME = "Gemini";
const count = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : undefined);
/** A finish that is the model declining, not running out of room. */
const BLOCKED = new Set(["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII", "RECITATION", "IMAGE_SAFETY"]);

/** "models/gemini-flash-latest" or "gemini-flash-latest": the id alone. */
const modelId = (model: string) => model.replace(/^models\//, "");

/**
 * Google's Gemini API with the player's key (it has a free tier): streamGenerateContent over server-sent events,
 * the game's instructions as the system instruction, JSON mode (`responseMimeType: application/json`) for the game's
 * answers. The model's thoughts, when it shows them, are left out of the answer. Complete on a STOP finish only.
 */
export const geminiAdapter: Adapter = async (call) => {
  // Gemini speaks of "user" and "model"; the game's notes to the model go as the player's words, and turns of one
  // side in a row are joined into one.
  const contents: { role: "user" | "model"; parts: { text: string }[] }[] = [];
  for (const m of call.input) {
    const role = m.role === "assistant" ? "model" : "user";
    const last = contents.at(-1);
    if (last?.role === role) last.parts[0].text += `\n\n${m.content}`;
    else contents.push({ role, parts: [{ text: m.content }] });
  }
  let response: Response;
  try {
    response = await (call.fetch ?? fetch)(`${call.baseUrl}/models/${encodeURIComponent(modelId(call.model))}:streamGenerateContent?alt=sse`, {
      method: "POST",
      headers: {
        "x-goog-api-key": call.key ?? "",
        "content-type": "application/json",
        accept: "text/event-stream",
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: call.instructions }] },
        contents,
        generationConfig: {
          ...(call.json ? { responseMimeType: "application/json" } : {}),
          ...(call.maxTokens ? { maxOutputTokens: call.maxTokens } : {}),
        },
      }),
      signal: call.signal,
      redirect: "error",
    });
  } catch (error) {
    throw sendError(NAME, error, false, call.signal.aborted);
  }
  if (!response.ok || !response.body) {
    const body = await response.json().catch(() => null);
    throw providerError(NAME, response.status, errorCode(body));
  }
  let usage: { input?: number; output?: number } = {};
  for await (const data of sseData(response.body)) {
    let chunk: {
      candidates?: {
        content?: { parts?: { text?: unknown; thought?: unknown }[] };
        finishReason?: unknown;
      }[];
      usageMetadata?: {
        promptTokenCount?: unknown;
        candidatesTokenCount?: unknown;
        thoughtsTokenCount?: unknown;
      };
      promptFeedback?: { blockReason?: unknown };
      error?: unknown;
    };
    try {
      chunk = JSON.parse(data);
    } catch {
      throw new AiError("invalid_stream", `${NAME} sent a malformed event. Try again.`, true);
    }
    if (chunk.error) throw providerError(NAME, undefined, errorCode(chunk));
    if (chunk.promptFeedback?.blockReason) throw new AiError("refused", `${NAME} declined to answer this request.`, false);
    if (chunk.usageMetadata) {
      const thoughts = count(chunk.usageMetadata.thoughtsTokenCount) ?? 0;
      const answer = count(chunk.usageMetadata.candidatesTokenCount);
      usage = {
        input: count(chunk.usageMetadata.promptTokenCount),
        output: answer === undefined ? undefined : answer + thoughts,
      };
    }
    const candidate = chunk.candidates?.[0];
    for (const part of candidate?.content?.parts ?? []) if (typeof part.text === "string" && part.thought !== true) call.onText(part.text);
    const finish = typeof candidate?.finishReason === "string" ? candidate.finishReason : "";
    if (!finish || finish === "FINISH_REASON_UNSPECIFIED") continue;
    if (finish === "STOP") return usage;
    if (finish === "MAX_TOKENS") throw new AiError("response_incomplete", `${NAME} stopped before finishing. Try again.`, true);
    if (BLOCKED.has(finish)) throw new AiError("refused", `${NAME} declined to answer this request.`, false);
    throw new AiError("response_incomplete", `${NAME} stopped early (${finish.slice(0, 40)}). Try again.`, true);
  }
  throw new AiError("stream_interrupted", `The answer from ${NAME} ended before it was complete. Try again.`, true);
};

export const listGeminiModels: ModelLister = async ({ key, baseUrl, signal, fetch: doFetch }) => {
  let response: Response;
  try {
    response = await (doFetch ?? fetch)(`${baseUrl}/models?pageSize=200`, {
      headers: { "x-goog-api-key": key ?? "" },
      signal,
      redirect: "error",
    });
  } catch (error) {
    throw sendError(NAME, error, false, signal.aborted);
  }
  const body = (await response.json().catch(() => null)) as {
    models?: { name?: unknown; supportedGenerationMethods?: unknown }[];
  } | null;
  if (!response.ok) throw providerError(NAME, response.status, errorCode(body));
  return (body?.models ?? [])
    .filter((m) => typeof m?.name === "string" && Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes("generateContent"))
    .map((m) => modelId(m.name as string))
    .filter((id) => id.startsWith("gemini") && !/(embedding|image|tts|live|audio)/.test(id));
};
