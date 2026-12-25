import "server-only";
import { AiError } from "../errors";

/**
 * A refused key, in a code or – for a service whose error field is a bare sentence – in its words. xAI answers a bad
 * key with a 400 and `{"code":"invalid-argument","error":"Incorrect API key provided: …"}` (checked live, 7 Dec 2026).
 */
const BAD_KEY = /api_key_invalid|invalid_api_key|authentication|permission_denied|unauthenticated|incorrect api key|invalid api key|api key not valid/;

/**
 * A service's failure in the game's own words. Only the HTTP status and the error's code are read – or, where the error
 * is a bare sentence, that sentence, to tell what kind of failure it is – and never repeated: a message can quote the
 * key it refused (OpenAI's 401 shows part of it).
 */
export function providerError(name: string, status: number | undefined, code = ""): AiError {
  const c = code.toLowerCase();
  if (status === 401 || status === 403 || BAD_KEY.test(c)) {
    return new AiError("invalid_api_key", `${name} refused the API key.`, false, status);
  }
  if (status === 402 || /insufficient_quota|billing|credit|payment/.test(c)) {
    return new AiError("key_quota", `The ${name} account has no credit or quota left for this key.`, false, status);
  }
  if (status === 429 || /rate_limit|resource_exhausted|too_many/.test(c)) {
    return new AiError("rate_limit_exceeded", `Too many requests to ${name}. Wait a moment and try again.`, true, status);
  }
  if (status === 404 || /model_not_found|not_found/.test(c)) {
    return new AiError("model_not_found", `${name} does not have that model, or this key may not use it.`, false, status);
  }
  if (status === 408 || status === 409 || status === 529 || (status !== undefined && status >= 500) || /overloaded|unavailable|internal/.test(c)) {
    return new AiError("provider_unavailable", `${name} is not answering right now. Try again in a minute.`, true, status);
  }
  if (status === 400 || status === 413 || status === 422) {
    // Only a code made of words (invalid_request_error, context_length_exceeded) is shown: a service that puts a
    // whole message in its error field may quote what it was sent.
    const shown = /^[a-z]+(?:[_.][a-z]+)*$/.test(c) ? `, ${c.slice(0, 60)}` : "";
    return new AiError("provider_rejected", `${name} refused the request (${status}${shown}).`, false, status);
  }
  return new AiError("provider_error", `${name} returned an error${status ? ` (${status})` : ""}.`, status === undefined, status);
}

/** A model on this computer that had no memory for the request: by its server's words, or by what it needed and what was free. */
export const noMemory = () => new AiError("local_no_memory", "The model on this computer ran out of memory for this turn. Close other programs or choose a smaller model.", true);

/** The code inside a service's error body, whichever of the usual places it sits in (OpenAI, Gemini, most others). */
export function errorCode(body: unknown): string {
  if (!body || typeof body !== "object") return "";
  const error = (body as { error?: unknown }).error ?? body;
  if (typeof error === "string") return error.slice(0, 80);
  if (!error || typeof error !== "object") return "";
  const e = error as {
    code?: unknown;
    type?: unknown;
    status?: unknown;
    details?: { reason?: unknown }[];
  };
  const reason = Array.isArray(e.details) ? e.details.find((d) => typeof d?.reason === "string")?.reason : undefined;
  for (const value of [reason, e.code, e.type, e.status]) if (typeof value === "string" && value) return value.slice(0, 80);
  return "";
}

/** The request could not be sent: cancelled, timed out or no route to the service. */
export function sendError(name: string, error: unknown, cancelled: boolean, timedOut: boolean): AiError {
  if (error instanceof AiError) return error;
  if (cancelled) return new AiError("cancelled", "The request was cancelled.");
  if (timedOut) return new AiError("timeout", `${name} took too long to answer. Try again.`, true);
  return new AiError("provider_unreachable", `Could not reach ${name} (${(error as Error)?.name ?? "error"}).`, true);
}

/** Codes worth a quiet second try before anything of an answer has come. */
export const PROVIDER_TEMPORARY = new Set(["rate_limit_exceeded", "provider_unavailable", "provider_unreachable", "stream_interrupted"]);
