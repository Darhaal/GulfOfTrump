import "server-only";
import { DRIVEN_HEADER, isDemo } from "@/constants/app";
import { isMockEnabled } from "./mock";

const LOOPBACK = new Set(["127.0.0.1", "localhost", "[::1]"]);

/**
 * The AI routes spend the ChatGPT plan of whoever runs this server, so they
 * answer only the browser on the same machine:
 *
 * - the Host must be a loopback name, which also defeats DNS rebinding (a
 *   rebound page arrives with its own host name);
 * - a cross-site request is refused — Origin, when the browser sends one,
 *   must be this very origin, and Sec-Fetch-Site must not say cross-site;
 * - bodies are JSON, which a plain HTML form cannot send without a CORS
 *   preflight that this server never approves.
 *
 * The public demo answers any host, but a write there must carry the
 * Origin every browser sends with a fetch, and it must be the demo's own:
 * a script elsewhere cannot borrow its functions without saying so.
 *
 * A browser a script drives (Playwright for screenshots, checks, films) may
 * not spend the plan by accident: on a server without the offline game
 * master it is refused unless that server was started with GOT_REAL_AI=1, for
 * a run meant to play on the plan (see `rejectDriven`).
 *
 * Returns a response to send back, or null when the request may proceed.
 */
export function rejectNonLocal(request: Request): Response | null {
  const host = request.headers.get("host") ?? "";
  const hostname = host.replace(/:\d+$/, "");
  // The public demo runs the offline game master only, so any host may use it.
  if (!LOOPBACK.has(hostname) && !isDemo()) return forbidden("This server only answers requests from the same computer.");

  const origin = request.headers.get("origin");
  if (origin && origin !== `http://${host}` && origin !== `https://${host}`) return forbidden("Cross-site request refused.");
  if (!origin && request.method !== "GET" && isDemo()) return forbidden("Cross-site request refused.");

  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return forbidden("Cross-site request refused.");

  if (request.method !== "GET" && !request.headers.get("content-type")?.includes("application/json")) {
    return forbidden("Expected a JSON body.");
  }
  return rejectDriven(request);
}

let toldDriven = false;

/**
 * A browser a script drives says so – navigator.webdriver, passed on as DRIVEN_HEADER by lib/api.ts – and a headless
 * Chrome names itself in its User-Agent. On a server that would answer from the owner's ChatGPT plan, such a request
 * is refused unless the server was started with GOT_REAL_AI=1, the one flag a run meant to play on the plan sets (the
 * played games, a filmed real game). The offline game master (GOT_MOCK_AI=1) and the public demo spend nothing, so
 * there any script may play. The first refusal is also written to the server's log, for whoever started the script.
 */
export function rejectDriven(request: Request): Response | null {
  const driven = request.headers.get(DRIVEN_HEADER) === "1" || /\bHeadless/i.test(request.headers.get("user-agent") ?? "");
  if (!driven || isMockEnabled() || process.env.GOT_REAL_AI === "1") return null;
  const message =
    "A browser driven by a script may not use this server's ChatGPT plan. Start the server with GOT_MOCK_AI=1, or with GOT_REAL_AI=1 for a run that is meant to play on the plan.";
  if (!toldDriven) console.warn(`[guard] ${message}`);
  toldDriven = true;
  return Response.json({ error: { code: "driven", message } }, { status: 403 });
}

/**
 * For a page the browser reaches by a sign-in provider's redirect. Such a
 * request is a cross-site navigation by design, so only the Host is checked
 * (a loopback name, which still defeats DNS rebinding). A route behind this
 * check may only accept what the provider hands back for a sign-in this
 * computer started: it spends nothing and reveals nothing.
 */
export function rejectNonLoopback(request: Request): Response | null {
  const hostname = (request.headers.get("host") ?? "").replace(/:\d+$/, "");
  return LOOPBACK.has(hostname) ? null : forbidden("This server only answers requests from the same computer.");
}

/** Signing in with ChatGPT is off in the public demo. */
export function rejectInDemo(): Response | null {
  return isDemo() ? Response.json({ error: { code: "demo", message: "Signing in is not available in the demo." } }, { status: 403 }) : null;
}

function forbidden(message: string): Response {
  return Response.json({ error: { code: "forbidden", message } }, { status: 403 });
}
