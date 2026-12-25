import { isKeyProvider, PROVIDERS } from "@/constants/aiProviders";
import { AiError } from "@/server/errors";
import { rejectInDemo, rejectNonLocal } from "@/server/guard";
import { isMockEnabled } from "@/server/mock";
import { checkProvider, CheckError } from "@/server/providers";
import { baseUrlOf, cleanBaseUrl, loadProviders, updateProviders, validKey, validModel, view } from "@/server/providers/keys";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "cache-control": "no-store" };
const fail = (error: unknown, status = 400) => {
  const e = error instanceof AiError ? error : new AiError("internal_error", "Could not save the setting.", true);
  return Response.json({ error: { code: e.code, message: e.message, ...(e instanceof CheckError ? { memory: e.memory } : {}) } }, { status, headers: NO_STORE });
};

/**
 * The player's own API keys (server/providers/keys.ts). GET tells which services are set up – never a key, nor any
 * part of one. POST takes one action:
 *
 * - `save`: a service's key (sent once, kept on this computer), model or – for the local one – address; `use: true`
 *   also makes it the game master;
 * - `check`: tries a key, or the saved one, with the service's model list and the shortest answer it can give;
 * - `use`: which service plays, or null for Sign in with ChatGPT;
 * - `forget`: deletes a service's key.
 *
 * Like every AI route it answers only this computer, and none of it runs in the public demo.
 */
export async function GET(request: Request) {
  const rejected = rejectNonLocal(request) ?? rejectInDemo();
  if (rejected) return rejected;
  try {
    return Response.json(view(await loadProviders()), { headers: NO_STORE });
  } catch (error) {
    return fail(error, 500);
  }
}

export async function POST(request: Request) {
  const rejected = rejectNonLocal(request) ?? rejectInDemo();
  if (rejected) return rejected;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return fail(new AiError("bad_request", "Expected a JSON object."));
  const provider = body.provider;

  try {
    if (body.action === "use") {
      if (provider !== null && !isKeyProvider(provider)) throw new AiError("bad_request", "Unknown service.");
      const file = await updateProviders((file) => {
        if (provider && !file.providers[provider]) throw new AiError("no_key", "Save a key for this service first.");
        return { ...file, active: provider };
      });
      return Response.json(view(file), { headers: NO_STORE });
    }

    if (!isKeyProvider(provider)) throw new AiError("bad_request", "Unknown service.");
    const info = PROVIDERS[provider];
    const key = body.key === undefined || body.key === "" ? undefined : typeof body.key === "string" ? body.key.trim() : null;
    if (key === null || (key !== undefined && !validKey(key))) throw new AiError("bad_key", "That does not look like an API key.");
    const model = body.model === undefined || body.model === "" ? undefined : validModel(body.model) ? body.model : null;
    if (model === null) throw new AiError("bad_model", "That is not a model name.");
    const baseUrl = provider === "local" && body.baseUrl !== undefined && body.baseUrl !== "" ? cleanBaseUrl(body.baseUrl) : undefined;

    if (body.action === "forget") {
      const file = await updateProviders((file) => {
        const providers = { ...file.providers };
        delete providers[provider];
        return {
          ...file,
          providers,
          active: file.active === provider ? null : file.active,
        };
      });
      return Response.json(view(file), { headers: NO_STORE });
    }

    if (body.action === "check") {
      const saved = (await loadProviders()).providers[provider];
      const useKey = key ?? saved?.key;
      // The offline game master spends nothing: the key is not sent anywhere, and the panel says it was not checked.
      if (isMockEnabled())
        return Response.json(
          {
            mock: true,
            models: [...info.models],
            model: model ?? saved?.model ?? info.defaultModel,
          },
          { headers: NO_STORE },
        );
      const result = await checkProvider({
        provider,
        key: useKey,
        model: model ?? saved?.model,
        baseUrl: baseUrl ?? baseUrlOf(provider, saved),
        signal: request.signal,
      });
      return Response.json(result, { headers: NO_STORE });
    }

    if (body.action === "save") {
      const file = await updateProviders((file) => {
        const before = file.providers[provider];
        const entry = {
          ...before,
          ...(key ? { key } : {}),
          ...(model ? { model } : {}),
          ...(baseUrl ? { baseUrl } : {}),
          savedAt: new Date().toISOString(),
        };
        if (info.needsKey && !entry.key) throw new AiError("no_key", "Paste the service's API key first.");
        return {
          ...file,
          providers: { ...file.providers, [provider]: entry },
          active: body.use === true ? provider : file.active,
        };
      });
      return Response.json(view(file), { headers: NO_STORE });
    }

    throw new AiError("bad_request", "Unknown action.");
  } catch (error) {
    const status =
      error instanceof AiError &&
      [
        "invalid_api_key",
        "key_quota",
        "model_not_found",
        "provider_unreachable",
        "provider_unavailable",
        "rate_limit_exceeded",
        "provider_rejected",
        "provider_error",
        "refused",
        "timeout",
        "local_too_slow",
        "local_no_memory",
        "stream_interrupted",
        "invalid_stream",
        "response_incomplete",
      ].includes(error.code)
        ? 502
        : 400;
    return fail(error, status);
  }
}
