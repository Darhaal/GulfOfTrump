// Before a script drives a browser into the game: which game master answers on the server it plays on.
//
//   import { requireMockAi } from "./ai-guard.mjs";
//   await requireMockAi(BASE);                    screenshots, checks, films: the offline game master only
//   await requireMockAi(BASE, { real: true });    a run meant to play on the owner's ChatGPT plan
//
// The server is asked (/api/ai/status, which spends nothing), since it is the server's own environment that decides,
// not the script's. A script refuses to start when the server plays on the ChatGPT plan, unless the run says it is
// meant to (real: true) and is started with GOT_REAL_AI=1 – the played games and a filmed real game. The server keeps
// the same rule on its side (src/server/guard.ts, rejectDriven): a script-driven browser on a server started without
// GOT_MOCK_AI=1 or GOT_REAL_AI=1 gets 403, so a one-off script that skips this check cannot spend the plan either.
// tests/ai-guard.test.ts checks both, and that every script here that opens the game calls this first.

const REAL_SERVER = "start the server with GOT_REAL_AI=1 too (it refuses a script-driven browser otherwise)";

/**
 * Whether a script may drive a browser into the game at `base`, and the line that says why.
 * @param {string} base
 * @param {{ real?: boolean, env?: Record<string, string | undefined>, timeoutMs?: number }} [options]
 * @returns {Promise<{ ok: boolean, provider: string | null, message: string }>}
 */
export async function checkAi(base, { real = false, env = process.env, timeoutMs = 15_000 } = {}) {
  const url = `${base.replace(/\/$/, "")}/api/ai/status`;
  let status = null;
  try {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(timeoutMs) });
    status = response.ok ? await response.json() : null;
  } catch {
    status = null;
  }
  if (!status || typeof status.provider !== "string") {
    return { ok: false, provider: null, message: `No game server answers at ${url}: start it with GOT_MOCK_AI=1 (npm run build && GOT_MOCK_AI=1 npm start).` };
  }
  if (status.provider === "mock") return { ok: true, provider: "mock", message: `${base}: the offline game master (GOT_MOCK_AI=1), nothing is spent.` };
  if (real && env.GOT_REAL_AI === "1") {
    return { ok: true, provider: status.provider, message: `${base}: the REAL game master – every turn spends the owner's ChatGPT plan (GOT_REAL_AI=1); ${REAL_SERVER}.` };
  }
  return {
    ok: false,
    provider: status.provider,
    message: real
      ? `${base} plays on the owner's ChatGPT plan, and this run is meant to: set GOT_REAL_AI=1 for it, and ${REAL_SERVER}.`
      : `${base} plays on the owner's ChatGPT plan. This script runs on the offline game master only: start the server with GOT_MOCK_AI=1 (npm run build && GOT_MOCK_AI=1 npm start).`,
  };
}

/**
 * checkAi, then stop the script (exit code 1) when it may not run.
 * @param {string} base
 * @param {{ real?: boolean, env?: Record<string, string | undefined>, timeoutMs?: number }} [options]
 */
export async function requireMockAi(base, options = {}) {
  const verdict = await checkAi(base, options);
  if (!verdict.ok) {
    console.error(`Refused: ${verdict.message}`);
    process.exit(1);
  }
  console.log(verdict.message);
  return verdict;
}
