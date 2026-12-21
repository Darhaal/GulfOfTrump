import "server-only";
import http from "node:http";
import https from "node:https";
import { Readable } from "node:stream";

/**
 * fetch for the player's own model server (the "local" provider: Ollama, LM Studio), over node:http.
 *
 * Node's fetch gives up on a response whose headers have not come in five minutes (undici's headersTimeout), and
 * Ollama sends its headers with the first token, after it has read the whole prompt. On a CPU that is longer: a turn
 * on qwen3.5:4b, 11 Dec 2026 – the start's forces part, queued behind the people part, failed three times at 300 s,
 * and the orders stage's prompt of 10,125 tokens took more than 300 s to read (about 26 tokens a second). node:http
 * sets no such limit; the caller's own limits decide (providers/index.ts: the start and the silence of a local call).
 *
 * The same turn's third call ran 36 minutes past its own limit and the stage's cap: Ollama's log shows no cancel ever
 * reached it. Node's fetch carries an abort through signals it holds by weak reference, and one dropped after a
 * garbage collection loses it (scripted on Node 22.19: a fetch given a Request built with the signal no longer stops
 * once the Request is collected). Here the abort is a listener on the caller's signal that destroys the socket.
 *
 * Only what the providers send: a string body, plain headers; no redirects followed (one is answered as it is, not
 * ok). Nothing of the request or the answer is written anywhere.
 */
export function localFetch(input: string | URL | Request, init: RequestInit = {}): Promise<Response> {
  return new Promise<Response>((resolve, reject) => {
    let url: URL;
    try {
      url = new URL(typeof input === "string" || input instanceof URL ? input : input.url);
    } catch {
      reject(new TypeError("Invalid URL"));
      return;
    }
    // The address was checked when it was saved (keys.ts cleanBaseUrl): http or https, nothing else, no credentials.
    if ((url.protocol !== "http:" && url.protocol !== "https:") || url.username || url.password) {
      reject(new TypeError("Only a plain http or https address."));
      return;
    }
    if (init.body !== undefined && init.body !== null && typeof init.body !== "string") {
      reject(new TypeError("Only a string body."));
      return;
    }
    const signal = init.signal ?? undefined;
    const reason = () => signal?.reason ?? new DOMException("This operation was aborted", "AbortError");
    if (signal?.aborted) {
      reject(reason());
      return;
    }
    const headers: Record<string, string> = {};
    new Headers(init.headers).forEach((value, name) => (headers[name] = value));
    const body = init.body ?? undefined;
    if (body !== undefined) headers["content-length"] = String(Buffer.byteLength(body));
    const request = (url.protocol === "https:" ? https : http).request(url, { method: init.method ?? "GET", headers });
    let answered: http.IncomingMessage | undefined;
    const stop = () => {
      const error = reason();
      answered?.destroy(error);
      request.destroy(error);
      reject(error);
    };
    signal?.addEventListener("abort", stop, { once: true });
    const done = () => signal?.removeEventListener("abort", stop);
    request.on("error", (error) => {
      done();
      reject(error);
    });
    request.on("response", (response) => {
      answered = response;
      response.on("close", done);
      const status = response.statusCode ?? 0;
      const head = new Headers();
      for (const [name, value] of Object.entries(response.headers)) {
        if (Array.isArray(value)) for (const v of value) head.append(name, v);
        else if (value !== undefined) head.set(name, value);
      }
      const empty = status === 204 || status === 205 || status === 304 || init.method === "HEAD";
      if (empty) response.resume();
      resolve(
        new Response(empty ? null : (Readable.toWeb(response) as unknown as ReadableStream<Uint8Array>), {
          status,
          statusText: response.statusMessage ?? "",
          headers: head,
        }),
      );
    });
    request.end(body);
  });
}
