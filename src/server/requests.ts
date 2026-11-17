import "server-only";
import { promisify } from "node:util";
import { gunzip } from "node:zlib";
import { isDemo, MAX_ORDERS } from "@/constants/app";
import { parseGameState } from "@/engine/schema";
import { loadPeople } from "@/server/people";
import { LOCALES, type GameState, type Locale } from "@/engine/types";

export { MAX_ORDERS };
export const MAX_ORDER_CHARS = 1000;
export const MAX_MESSAGE_CHARS = 2000;

const gunzipAsync = promisify(gunzip);

export interface GameRequest {
  state: GameState;
  locale: Locale;
  model?: string;
  body: Record<string, unknown>;
}

/**
 * The largest game request the public demo reads: just under the 4.5 MB a
 * Vercel function takes at all, so a game that outgrows the demo is told so
 * in its own language rather than by the host's bare 413. The heaviest state
 * measured, the Soviet Union of 1991, weighs 0.63 MB at turn 1, 0.95 MB once
 * it comes apart and 1.16 MB at turn 15, and grows 20–25 KB a turn. The demo's
 * pages send it gzipped (lib/api.ts), about a tenth of that, so the host's
 * cap is far off; what the demo reads unpacked is held to DEMO_MAX_TEXT, some
 * six hundred turns. Locally there is no cap: a long game on the player's own
 * plan may grow larger.
 */
export const DEMO_MAX_BODY = 4_400_000;
export const DEMO_MAX_TEXT = 16_000_000;

/** The common part of every game request body, or an error response. */
export async function readGameRequest(request: Request): Promise<GameRequest | Response> {
  const text = isDemo() ? await readBody(request, DEMO_MAX_BODY, DEMO_MAX_TEXT) : await readBody(request, Infinity);
  if (text instanceof Response) return text;
  let body: Record<string, unknown> | null = null;
  try {
    body = JSON.parse(text) as Record<string, unknown> | null;
  } catch {
    body = null;
  }
  if (!body || typeof body !== "object") return badRequest("Expected a JSON object.");
  const state = parseGameState(body.state);
  if (!state) return badRequest("The game state is missing or malformed.");
  if (state.schema !== 2) return badRequest("This save predates provinces. Open it in the game once to upgrade it.");
  const locale = LOCALES.includes(body.locale as Locale) ? (body.locale as Locale) : "en";
  const model = typeof body.model === "string" && body.model.trim() ? body.model.trim().slice(0, 200) : undefined;
  // Every game route runs the engine, which names people from the data read here once.
  await loadPeople();
  return { state, locale, model, body };
}

export function readOrders(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length > MAX_ORDERS) return null;
  const orders = value.filter((o): o is string => typeof o === "string").map((o) => o.trim()).filter(Boolean);
  if (orders.length !== value.length || orders.some((o) => o.length > MAX_ORDER_CHARS)) return null;
  return orders;
}

/**
 * The body's text, plain or gzipped, or a 413 once it is longer than `max`
 * bytes as it arrives – told by its Content-Length when it says so – or
 * longer than `maxText` bytes unpacked. A gzipped body is known by its first
 * two bytes, which JSON never starts with, so it is read whether or not a
 * proxy on the way has unpacked it already and dropped the header.
 */
export async function readBody(request: Request, max: number, maxText = max): Promise<string | Response> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > max) return tooLarge();
  const bytes = new Uint8Array(await request.arrayBuffer().catch(() => new ArrayBuffer(0)));
  if (bytes.length > max) return tooLarge();
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes.length > maxText ? tooLarge() : new TextDecoder().decode(bytes);
  try {
    const text = await gunzipAsync(bytes, Number.isFinite(maxText) ? { maxOutputLength: maxText } : {});
    return text.toString("utf8");
  } catch (error) {
    // zlib stops at maxOutputLength with a RangeError rather than unpack a body built to be huge.
    return error instanceof RangeError ? tooLarge() : badRequest("The body is not valid gzip.");
  }
}

function tooLarge(): Response {
  return Response.json({ error: { code: "too_large", message: "This game is too large for the demo. Play it in the app." } }, { status: 413 });
}

export function badRequest(message: string): Response {
  return Response.json({ error: { code: "bad_request", message } }, { status: 400 });
}
