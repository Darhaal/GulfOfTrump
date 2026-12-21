import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { AiError } from "../errors";
import { providerError, sendError } from "./errors";
import type { Adapter, ModelLister, ProviderCall } from "./types";

const NAME = "Claude";
const TIMEOUT_MS = 6 * 60_000;

/**
 * Claude's structured outputs take a subset of JSON Schema: every object closed, no records, no length or number
 * bounds, and few optional fields or unions in all (the API refuses a schema past its limits as too complex). The
 * game's small answers fit – a letter, a report, the paper – and get a guaranteed JSON object; its large ones (a
 * turn's home and world parts, with a hundred and more optional fields) do not, and go as instructions alone, read
 * and mended by the engine like every other answer (server/llm.ts completeJson).
 */
const MAX_OPTIONAL = 24;
const MAX_UNIONS = 16;
const DROP = [
  "$schema",
  "minLength",
  "maxLength",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "multipleOf",
  "pattern",
  "default",
  "maxItems",
  "title",
];
const FORMATS = new Set(["date-time", "time", "date", "duration", "email", "hostname", "uri", "ipv4", "ipv6", "uuid"]);

const formats = new WeakMap<z.ZodType, Record<string, unknown> | null>();
/** Schemas the API refused anyway: asked without a format from then on. */
const refused = new WeakSet<z.ZodType>();

export function claudeSchema(schema: z.ZodType): Record<string, unknown> | null {
  if (formats.has(schema)) return formats.get(schema) ?? null;
  let result: Record<string, unknown> | null = null;
  try {
    const json = z.toJSONSchema(schema, {
      io: "input",
      unrepresentable: "throw",
    }) as Record<string, unknown>;
    let optional = 0;
    let unions = 0;
    let fits = !("$defs" in json) && !("definitions" in json);
    const walk = (node: unknown): void => {
      if (!fits || !node || typeof node !== "object") return;
      if (Array.isArray(node)) return node.forEach(walk);
      const n = node as Record<string, unknown>;
      for (const key of DROP) delete n[key];
      if (typeof n.format === "string" && !FORMATS.has(n.format)) delete n.format;
      if (typeof n.minItems === "number" && n.minItems > 1) delete n.minItems;
      if (n.oneOf) {
        n.anyOf = n.oneOf;
        delete n.oneOf;
      }
      if (n.anyOf || Array.isArray(n.type)) unions++;
      if ("$ref" in n || "propertyNames" in n || "patternProperties" in n) fits = false;
      if (n.type === "object" || n.properties) {
        const properties = n.properties as Record<string, unknown> | undefined;
        if (!properties || !Object.keys(properties).length || (n.additionalProperties && n.additionalProperties !== false)) fits = false;
        const required = new Set((n.required as string[] | undefined) ?? []);
        optional += Object.keys(properties ?? {}).filter((k) => !required.has(k)).length;
        n.additionalProperties = false;
        for (const value of Object.values(properties ?? {})) walk(value);
      }
      for (const key of ["items", "anyOf", "allOf", "prefixItems"]) if (key in n) walk(n[key]);
    };
    walk(json);
    if (fits && optional <= MAX_OPTIONAL && unions <= MAX_UNIONS) result = json;
  } catch {
    result = null;
  }
  formats.set(schema, result);
  return result;
}

/**
 * Claude Opus 5.5, Sonnet 5.5 and Fable 5.2 may decline a request their safety classifiers flag; with
 * `fallbacks: "default"` under the beta `server-side-fallback-2026-07-01` the API reruns it on the model Anthropic
 * recommends for that refusal in the same call, so a turn about a war is not lost to a false positive. Source: the
 * claude-api reference (shared/model-migration.md, the Opus 5.5 and Sonnet 5.5 refusal notes and "Migrating to
 * Claude Opus 5 → New API features"; typescript README, "Refusal Fallbacks"): the scalar form needs exactly that beta,
 * any other server-side-fallback value is a 400. Haiku 5.5 has no server-side fallback and gets no parameter; other
 * models get none either, as the reference does not confirm them.
 */
const FALLBACK = /^claude-(opus-5-5|sonnet-5-5|fable-5-2)(?!\d)/;

// redirect: "error" as in the other adapters: a redirect could carry the key to another host.
const client = (call: { key?: string; baseUrl: string; fetch?: typeof fetch }) =>
  new Anthropic({
    apiKey: call.key ?? "",
    baseURL: call.baseUrl,
    timeout: TIMEOUT_MS,
    fetchOptions: { redirect: "error" },
    ...(call.fetch ? { fetch: call.fetch } : {}),
  });

/** The SDK's errors in the game's words: its status and error type only, never its message. */
function fromSdk(error: unknown, signal: AbortSignal): AiError {
  if (error instanceof AiError) return error;
  if (error instanceof Anthropic.APIUserAbortError) return sendError(NAME, error, true, false);
  if (error instanceof Anthropic.APIConnectionTimeoutError) return sendError(NAME, error, false, true);
  if (error instanceof Anthropic.APIConnectionError) return sendError(NAME, error, false, signal.aborted);
  if (error instanceof Anthropic.APIError) {
    const type = (error.error as { error?: { type?: unknown } } | undefined)?.error?.type;
    return providerError(NAME, error.status, typeof type === "string" ? type : "");
  }
  return sendError(NAME, error, signal.aborted, false);
}

/**
 * The Messages API with the player's key, through Anthropic's SDK: streamed, adaptive thinking left at the model's
 * default, no sampling parameters, the game's instructions as the system prompt and its notes to the model as user
 * turns (the API joins turns of one side in a row). The SDK itself retries a request that failed before any answer.
 */
export const anthropicAdapter: Adapter = async (call) => {
  const schema = call.json && call.schema && !refused.has(call.schema) ? claudeSchema(call.schema) : null;
  try {
    return await ask(call, schema);
  } catch (error) {
    // A schema the API would not compile: once more as instructions alone, and never with a format again.
    if (schema && call.schema && error instanceof Anthropic.BadRequestError) {
      refused.add(call.schema);
      return ask(call, null).catch((e) => {
        throw fromSdk(e, call.signal);
      });
    }
    throw fromSdk(error, call.signal);
  }
};

async function ask(call: ProviderCall, schema: Record<string, unknown> | null) {
  const fallback = FALLBACK.test(call.model);
  const outputConfig = {
    ...(call.brief ? { effort: "low" as const } : {}),
    ...(schema ? { format: { type: "json_schema" as const, schema } } : {}),
  };
  const stream = client(call).beta.messages.stream(
    {
      model: call.model,
      max_tokens: call.maxTokens ?? 64_000,
      system: call.instructions,
      messages: call.input.map((m) => ({
        role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
        content: m.content,
      })),
      ...(Object.keys(outputConfig).length ? { output_config: outputConfig } : {}),
      ...(fallback
        ? {
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default" as const,
          }
        : {}),
    },
    { signal: call.signal },
  );
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") call.onText(event.delta.text);
  }
  const message = await stream.finalMessage();
  if (message.stop_reason === "refusal") throw new AiError("refused", `${NAME} declined to answer this request.`, false);
  if (message.stop_reason === "max_tokens") throw new AiError("response_incomplete", `${NAME} stopped before finishing. Try again.`, true);
  const usage = message.usage;
  return {
    input: (usage.input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0),
    output: usage.output_tokens ?? undefined,
  };
}

export const listAnthropicModels: ModelLister = async ({ key, baseUrl, signal, fetch: doFetch }) => {
  try {
    const ids: string[] = [];
    for await (const model of client({
      key,
      baseUrl,
      fetch: doFetch,
    }).models.list({ limit: 100 }, { signal }))
      ids.push(model.id);
    return ids.filter((id) => id.startsWith("claude-"));
  } catch (error) {
    throw fromSdk(error, signal);
  }
};
