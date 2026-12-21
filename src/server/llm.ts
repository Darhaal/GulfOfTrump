import "server-only";
import type { z } from "zod";
import { extractJson, fitAnswer, salvageJson, withoutNulls } from "@/engine/json";
import { languageRule } from "@/engine/language";
import type { Locale } from "@/engine/types";
import { oneScriptDeep, WORDING_RULE } from "@/engine/wording";
import { issueNote, noteAnswer, syntaxNote } from "./answerLog";
import { accessToken } from "./chatgpt/oauth";
import { BACKOFF_MS, isTemporary } from "./chatgpt/recovery";
import { listModels, streamText, type InputMessage, type ModelInfo, type Usage } from "./chatgpt/responses";
import { mockPlan } from "./chatgpt/usage";
import { AiError } from "./errors";
import { isMockEnabled, mockComplete, streamOut } from "./mock";
import { providerComplete, retriesItself } from "./providers";
import { PROVIDER_TEMPORARY } from "./providers/errors";
import { activeProvider } from "./providers/keys";

export interface CompletionRequest {
  /** A model slug from the account's list; the first listed one when absent. */
  model?: string;
  instructions: string;
  input: InputMessage[];
  signal?: AbortSignal;
  onDelta?: (delta: string) => void;
  /** The player chose the offline demo (server/demo.ts): the stand-in answers and no token is read. */
  demo?: boolean;
  /** The interface language, for the stand-in's texts. */
  locale?: Locale;
  /** Told the model and the tokens of each answer (counts only, for telemetry); the stand-in is "demo". */
  onUsage?: (usage: Usage) => void;
  /**
   * An answer written in advance (the tutorial's first turns, engine/tutorial.ts):
   * streamed as the model's would be and read through the same schema; no
   * model is asked and no account is needed. "tutorial" in telemetry.
   */
  scripted?: string;
  /** What the request is, for the log of answers that could not be used ("turn:home"); never shown to the model. */
  label?: string;
  /** Told each note about an answer that did not fit or could not be read, for the turn's log (engine/turnLog.ts). */
  onNote?: (note: string) => void;
  /** The answer must be one JSON object (set by completeJson): a service with a key is asked in its JSON mode. */
  json?: boolean;
  /** The answer's schema, for a service whose JSON mode takes one (Claude's structured outputs). */
  schema?: z.ZodType;
}

const MODEL_CACHE_MS = 10 * 60_000;
const modelCache = ((globalThis as { __gotModels?: { at: number; models: ModelInfo[] } }).__gotModels ??= { at: 0, models: [] });

export async function availableModels(): Promise<ModelInfo[]> {
  if (isMockEnabled()) return [{ slug: "mock", displayName: "Demo" }];
  if (modelCache.models.length && Date.now() - modelCache.at < MODEL_CACHE_MS) return modelCache.models;
  const models = await listModels(await accessToken());
  modelCache.models = models;
  modelCache.at = Date.now();
  return models;
}

export async function complete(request: CompletionRequest): Promise<string> {
  if (request.scripted !== undefined) {
    const text = await streamOut(request.scripted, request.onDelta);
    request.onUsage?.({ model: "tutorial" });
    return text;
  }
  if (request.demo || isMockEnabled()) {
    // GOT_MOCK_PLAN pretends to be a plan's usage report or limit (chatgpt/usage.ts).
    mockPlan(request.demo);
    const text = await mockComplete(request.instructions, request.input, request.onDelta, request.locale, request.signal);
    request.onUsage?.({ model: "demo" });
    return text;
  }
  // A service the player has a key for, when they chose one over ChatGPT (Settings; server/providers/).
  const api = await activeProvider();
  if (api) return completeWithKey(api, request);
  const token = await accessToken();
  let model = request.model;
  if (!model) {
    const [first] = await availableModels();
    if (!first) throw new AiError("no_models", "This ChatGPT account has no models available to apps.");
    model = first.slug;
  }
  // The game's wording of Ukraine goes with every request that may be answered in Russian or Ukrainian (engine/wording.ts).
  const instructions = request.locale === "en" ? request.instructions : `${request.instructions}
${WORDING_RULE}`;
  // A failure that passes by itself – the plan's usage could not be checked, the service did not answer – is waited
  // out a few times before anything of the answer has come; the credentials are not touched (chatgpt/recovery.ts).
  for (let attempt = 0; ; attempt++) {
    let begun = false;
    try {
      return await streamText(token, {
        ...request,
        instructions,
        model,
        onDelta: (delta) => {
          begun = true;
          request.onDelta?.(delta);
        },
      });
    } catch (error) {
      const again = error instanceof AiError && isTemporary(error.code, error.status) && !begun && attempt < BACKOFF_MS.length && !request.signal?.aborted;
      if (!again) throw error;
      console.warn(`[game master] ${error.code}: tried again after ${BACKOFF_MS[attempt]} ms`);
      await new Promise((resolve) => setTimeout(resolve, BACKOFF_MS[attempt]));
    }
  }
}

/** The messages with a line added at the very end of the last one. */
export function endWith(input: InputMessage[], line: string): InputMessage[] {
  if (!input.length) return [{ role: "user", content: line }];
  const last = input[input.length - 1];
  return [...input.slice(0, -1), { ...last, content: `${last.content}

${line}` }];
}

/**
 * One answer from the service the player has a key for. The model is the one chosen for that service in Settings:
 * the ChatGPT model the page sends is not one of its models. A failure that passes by itself – too many requests at
 * once, the service not answering – is waited out a few times before anything of the answer has come, as for
 * ChatGPT; Claude's SDK does that by itself.
 */
async function completeWithKey(api: NonNullable<Awaited<ReturnType<typeof activeProvider>>>, request: CompletionRequest): Promise<string> {
  const ruled = request.locale === "en" ? request.instructions : `${request.instructions}
${WORDING_RULE}`;
  // A model on this computer reads the language rule first and last: a small one follows what it read last (11 Dec 2026,
  // qwen3.5:4b wrote a Russian game's newspaper in English; engine/language.ts).
  const rule = api.id === "local" && request.locale ? languageRule(request.locale) : null;
  const instructions = rule ? `${rule}
${ruled}` : ruled;
  const input = rule ? endWith(request.input, rule) : request.input;
  const tries = retriesItself(api.id) ? 0 : BACKOFF_MS.length;
  for (let attempt = 0; ; attempt++) {
    let begun = false;
    try {
      return await providerComplete({
        provider: api.id,
        key: api.key,
        model: api.model,
        baseUrl: api.baseUrl,
        instructions,
        input,
        json: request.json,
        schema: request.schema,
        signal: request.signal,
        onUsage: request.onUsage,
        onDelta: (delta) => {
          begun = true;
          request.onDelta?.(delta);
        },
      });
    } catch (error) {
      const again = error instanceof AiError && PROVIDER_TEMPORARY.has(error.code) && !begun && attempt < tries && !request.signal?.aborted;
      if (!again) throw error;
      console.warn(`[game master] ${api.id} ${error.code}: tried again after ${BACKOFF_MS[attempt]} ms`);
      await new Promise((resolve) => setTimeout(resolve, BACKOFF_MS[attempt]));
    }
  }
}

/**
 * A completion parsed as JSON and checked against a schema. An answer that
 * only says too much – a list or a text past its field's limit, one bad item
 * in a list, a field of the wrong kind that nobody had to fill – is made to
 * fit here (engine/json.ts fitAnswer). One that still does not parse gets one
 * repair round with the error spelled out — cheaper than failing the whole
 * turn over a stray comma; and when that fails too, the fields either answer
 * wrote in full before it broke are used rather than nothing (salvageJson).
 * What did not fit is written to the log on the player's computer
 * (server/answerLog.ts): the fields' paths and the schema's codes, never the
 * answer's words.
 */
export async function completeJson<T>(request: CompletionRequest, schema: z.ZodType<T>): Promise<T> {
  const note = (text: string) => {
    noteAnswer(request.label, text);
    request.onNote?.(text);
  };
  // Asked as JSON: a service with a key turns on its JSON mode; ChatGPT's plan is asked as before.
  request = { ...request, json: true, schema: schema as z.ZodType };
  const first = await complete(request);
  /** A parsed value held to the schema, made to fit where it only says too much; `whole`: with nothing else left to try, a whole field of the answer may go. */
  const fit = (value: unknown, which: string, whole = false) => {
    let result = schema.safeParse(value);
    const misfits = new Set<string>();
    let cut = 0;
    let dropped = 0;
    let pruned = 0;
    for (let round = 0; !result.success && round < 6; round++) {
      for (const i of result.error.issues) misfits.add(issueNote(i, value));
      const fitted = fitAnswer(value, result.error.issues, whole);
      if (!fitted.cut && !fitted.dropped && !fitted.pruned) break;
      cut += fitted.cut;
      dropped += fitted.dropped;
      pruned += fitted.pruned;
      result = schema.safeParse(value);
    }
    if (misfits.size) {
      note(`${which}: did not fit its schema – ${result.success ? "made to fit" : "refused"} (cut ${cut}, items dropped ${dropped}, fields taken out ${pruned}): ${[...misfits].slice(0, 16).join("; ")}${misfits.size > 16 ? `; and ${misfits.size - 16} more` : ""}`);
    }
    return result;
  };
  const attempt = (text: string, which: string, whole = false) => {
    let value: unknown;
    try {
      // A name with a letter of the other alphabet in it is put right before anything reads it (engine/wording.ts).
      value = oneScriptDeep(withoutNulls(extractJson(text)));
    } catch (error) {
      if (!whole) note(`${which}: ${syntaxNote(error, text.length)}`);
      return { ok: false as const, error: (error as Error).message };
    }
    const result = fit(value, which, whole);
    return result.success ? { ok: true as const, data: result.data } : { ok: false as const, error: result.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  };
  const parsed = attempt(first, "first answer");
  if (parsed.ok) return parsed.data;

  const repaired = await complete({
    ...request,
    input: [
      ...request.input,
      { role: "assistant", content: first.slice(0, 20_000) },
      {
        role: "developer",
        content: `Your previous answer could not be used: ${parsed.error}. Answer again with only the corrected JSON object, nothing else.`,
      },
    ],
  });
  const second = attempt(repaired, "second answer");
  if (second.ok) return second.data;
  // Neither could be used as it came. The later first: a whole field of the wrong kind given up for its default…
  for (const [text, which] of [[repaired, "second answer"], [first, "first answer"]] as const) {
    const last = attempt(text, `${which}, a whole field given up`, true);
    if (last.ok) return last.data;
  }
  // …then what either wrote in full before it broke.
  for (const [text, which] of [[repaired, "second answer"], [first, "first answer"]] as const) {
    const saved = salvageJson(text);
    if (!saved) continue;
    const result = fit(oneScriptDeep(withoutNulls(saved.value)), `${which}, saved in part`, true);
    if (!result.success) continue;
    note(`${which}: used in part – its first ${saved.kept} fields, written in full before it broke; the rest are left as they were`);
    return result.data;
  }
  note("given up: neither answer could be read, whole or in part");
  throw new AiError("invalid_answer", "The model's answer could not be read twice in a row. Try the turn again.", true);
}
