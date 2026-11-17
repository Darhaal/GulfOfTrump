/**
 * What the game does by itself when Sign in with ChatGPT goes wrong, so that
 * nobody has to delete files by hand. Written against OpenAI's pages
 * "Registration and sign-in", "Accounts and sessions" and "Errors and
 * recovery" (developers.openai.com/siwc):
 *
 * - The client id ChatGPT issues on the first sign-in "stays bound to its
 *   registered workspace". A player who first signed in from a work or school
 *   workspace and then picks a personal account is refused
 *   (`3p_login_workspace_scope_denied`: "only available to members of
 *   workspace …"). A different account needs a new registration
 *   (`client_id=dynamic_agent_client`): the saved id is forgotten and the
 *   sign-in starts again as a first one – once per sign-in, never in a loop.
 * - A client ChatGPT no longer knows (`invalid_client`) is treated the same.
 * - A refresh token that can no longer be used (`invalid_grant`,
 *   `refresh_token_expired`, `refresh_token_reused` …) means: clear the
 *   tokens and sign in again with the saved client id.
 * - A temporary failure (503, `subscription_sharing_usage_unavailable`,
 *   `subscription_sharing_user_unavailable`) keeps the credentials and is
 *   tried again a few times with a pause.
 *
 * Pure decisions only: the store and the network are oauth.ts's and llm.ts's.
 */

/** A refusal that speaks of the workspace the client was registered in. */
const WORKSPACE = /workspace|3p_login/i;
/** ChatGPT does not know the client any more, or will not let it sign in. */
const CLIENT_GONE = new Set(["invalid_client", "unauthorized_client"]);

/** Whether a sign-in was refused because the client belongs to another workspace than the account chosen. */
export const isWorkspaceDenial = (code: string, description = ""): boolean => WORKSPACE.test(code) || WORKSPACE.test(description);
/** Whether ChatGPT no longer accepts the client itself. */
export const isClientGone = (code: string): boolean => CLIENT_GONE.has(code);

/** One attempt to sign in: whether it used the client id saved from before, and whether it is already the automatic second try. */
export interface Attempt {
  saved: boolean;
  reregistered: boolean;
}

/**
 * What to do about an error ChatGPT sent back to the sign-in, or gave when
 * the code was exchanged:
 * - "reregister": forget the saved client id and start again as a first
 *   sign-in, at once – only for an attempt that used a saved id, and only once;
 * - "workspace": tell the player to pick a personal account or ask the
 *   workspace's admin (the fresh registration was refused too, or there was
 *   no saved id to blame);
 * - "cancelled": the player said no on ChatGPT's page;
 * - "failed": anything else.
 */
export function signInRecovery(error: { code: string; description?: string }, attempt: Attempt): "reregister" | "workspace" | "cancelled" | "failed" {
  const workspace = isWorkspaceDenial(error.code, error.description);
  if ((workspace || isClientGone(error.code)) && attempt.saved && !attempt.reregistered) return "reregister";
  if (workspace) return "workspace";
  return error.code === "access_denied" ? "cancelled" : "failed";
}

/** A refresh token that can no longer be used: the tokens go, the client id stays, the player signs in again. */
const REFRESH_DEAD = new Set(["invalid_grant", "invalid_refresh_token", "token_expired", "refresh_token_expired", "refresh_token_invalidated", "refresh_token_reused", "account_mismatch"]);
/** Failures that pass by themselves: the credentials are kept and the request tried again. */
const TEMPORARY = new Set(["subscription_sharing_usage_unavailable", "subscription_sharing_user_unavailable", "server_error", "temporarily_unavailable"]);

/** Whether a failure is one to wait out: a named temporary error, or the service not answering. */
export const isTemporary = (code: string, status?: number): boolean => TEMPORARY.has(code) || status === 502 || status === 503 || status === 504;

/**
 * What to do about a failed refresh:
 * - "sign_in_again": clear the tokens, keep the client id;
 * - "reregister": clear the tokens and the client id – the next sign-in registers anew;
 * - "retry": wait and try again, the credentials untouched;
 * - "keep": report it and change nothing.
 */
export function refreshRecovery(code: string, status?: number): "sign_in_again" | "reregister" | "retry" | "keep" {
  if (REFRESH_DEAD.has(code)) return "sign_in_again";
  if (isClientGone(code)) return "reregister";
  return isTemporary(code, status) ? "retry" : "keep";
}

/** The pauses before each further try of a request that failed for a while, ms: two more tries, then the error stands. */
export const BACKOFF_MS = [1500, 4000] as const;

/**
 * An error's code and description as the local log may keep them: one line,
 * cut short, and anything that looks like a credential – a long run of
 * token characters, a code or a state from a URL – left out.
 */
export function logLine(stage: string, code: string, description = ""): string {
  // A code is a short name ("3p_login_workspace_scope_denied"); a credential is a long run of token characters.
  const name = code.replace(/[^A-Za-z0-9_.-]/g, "").slice(0, 80);
  const what = description
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\b(code|state|token|access_token|refresh_token|id_token|client_secret)=[^&\s]+/gi, "$1=…")
    .replace(/[A-Za-z0-9_\-.~+/]{40,}=*/g, "…")
    .trim()
    .slice(0, 300);
  return `[sign-in] ${stage}: ${name || "unknown"}${what ? ` – ${what}` : ""}`;
}
