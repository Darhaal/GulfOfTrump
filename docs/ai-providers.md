# AI providers

The game master is a language model behind one small interface
([`src/server/llm.ts`](../src/server/llm.ts)): `complete()` returns text,
`completeJson()` parses and validates it against a zod schema with one repair
round. Alpha 0.1.0 ships one real provider — ChatGPT — and an offline mock.

## ChatGPT — Sign in with ChatGPT

OpenAI's [Sign in with ChatGPT](https://developers.openai.com/siwc) lets a user
connect their ChatGPT account to an app and, with explicit consent, let the app
spend their **ChatGPT plan** on the Responses API — no API key, no separate
billing. OpenAI offers plan usage to **open-source projects and personal
projects that run locally**; commercial partners go through an
[interest form](https://openai.com/form/sign-in-with-chatgpt-interest/).

The [terms](https://openai.com/policies/sign-in-with-chatgpt-terms/) (29
September 2026) set the shape of any app that uses it:

- Tokens may be stored persistently **only locally, under the user's
  control**, not in a remote or managed environment.
- Requests must come from **the user's local runtime**, or a remote one that
  only that user controls.
- Users must be able to play on their plan **without paying the app**.
- One user's plan never serves another user's requests.

So a hosted copy of the game cannot play on its visitors' plans, whatever
approval it gets. That is why the public site is a demo, and why the way to
make playing easier is a desktop app rather than a website.

Gulf of Trump is open source and runs on the player's machine, which is the
case the program describes. Consequences:

- **Run it locally.** `npm run dev` binds to `127.0.0.1`. Each player signs in
  with their own account; usage counts against their own plan.
- **Do not host one copy for other people** on your plan — that is neither what
  OpenAI's terms cover nor what the server allows (it answers loopback only).
- **Limits are your plan's.** When they run out the API returns
  `subscription_sharing_usage_limit_exceeded`; the game opens its own
  dialog with the time until the reset, when ChatGPT gives one. Usage and
  per-app caps: ChatGPT → Settings → Usage.

### When the sign-in goes wrong

The game puts these right itself (`src/server/chatgpt/recovery.ts`,
`oauth.ts`); nobody should have to delete a file in `~/.gulf-of-trump`.

- **The client is bound to a workspace.** ChatGPT issues a client id on the
  first sign-in (`client_id=dynamic_agent_client`), the game keeps it
  (`registration.json`) and signs in with it from then on. OpenAI's
  "Registration and sign-in" says the client "stays bound to its registered
  workspace", and "Accounts and sessions" that a different account needs a
  new registration. A player who first signed in from a work or school
  workspace and then picks a personal account is refused:
  `3p_login_workspace_scope_denied`, "only available to members of
  workspace …".
  - ChatGPT sends the refusal back to the game: the saved id is forgotten
    and the same browser tab goes straight to a first sign-in. Once per
    sign-in; a second refusal is told to the player (pick a personal
    account, or ask the workspace's admin to allow Sign in with ChatGPT).
  - ChatGPT shows its own error page and sends nobody back, or the player
    says no: the saved id is kept, but the next sign-in registers anew.
  - Settings has "Sign in with another account" for doing it at will.
- **`invalid_client`** when the code is exchanged or the token refreshed –
  ChatGPT no longer knows the client: forgotten, registered anew.
- **A dead refresh token** (`invalid_grant`, `invalid_refresh_token`,
  `token_expired`, `refresh_token_expired`, `refresh_token_invalidated`,
  `refresh_token_reused`): the tokens are cleared, the client id stays, and
  Settings asks for a new sign-in. Nothing is tried again by itself.
- **A failure that passes** (HTTP 502–504,
  `subscription_sharing_usage_unavailable`,
  `subscription_sharing_user_unavailable`): the credentials are kept and the
  request is tried twice more, after 1.5 and 4 seconds, before the error is
  shown.
- A registration's client id and tokens are written together and never
  mixed with another's: a refresh uses the id saved beside its token set.
- The server's log gets each error's code and description
  (`[sign-in] callback: …`), never a token, a code or a state.

### When an answer cannot be used

Every answer is read as JSON and held to its schema (`src/server/llm.ts`
`completeJson`). Before the model is asked again:

- a list or a text past its limit is cut, a number past its bound brought to
  it, a list item the schema refuses dropped;
- a field inside one of the answer's fields that is of the wrong kind is
  taken out and the schema's default stands for it; an object that lacks
  what the schema wants is taken out whole;
- a comma before a closing bracket is forgiven.

Only an answer that still fails – no headline, a whole field of the wrong
kind, no object at all – gets one repair round. If the second fails too, a
whole field of the wrong kind is given up for its default, and failing that
the fields either answer wrote in full before it broke are used; only when
nothing whole was written does the player see "the game master's answer
could not be read".

Each of these writes a line to **`~/.gulf-of-trump/logs/game-master.log`**
(`$GOT_HOME/logs`; the desktop app's folder is the same) and to the server's
console: the request (`turn:home`, `advisor`, …), which answer, and what was
refused – the field's path, the schema's code, the kind of value wanted and
found, positions and lengths. Never the answer's words, the orders or
anything of the game (`src/server/answerLog.ts`). The file is kept under
256 KB, the one before it as `game-master.log.1`; it never leaves the
computer unless the player sends it.

```
2026-11-11T09:14:02.511Z [turn:home] first answer: did not fit its schema – made to fit (cut 0, items dropped 1, fields taken out 1): politics.laws.martial: invalid_value (found string); protests.2.where: invalid_type (wanted array, found string)
```

### What the game knows of the plan's usage

OpenAI's Sign in with ChatGPT documentation names no usage headers, no reset
fields and no usage endpoint, and says not to infer a reset time from the
limit code alone (an app-specific cap can apply). On 29 October 2026 the
answers that spend nothing – `GET /v1/models`, and `POST /v1/responses`
refused for an unknown model or a sampling parameter – carried no usage
headers (only `cf-ray`, `x-oai-request-id` and the like). A successful
answer was not checked, since that spends the plan.

[`src/server/chatgpt/limits.ts`](../src/server/chatgpt/limits.ts) is ready
for what OpenAI's Codex CLI reads from ChatGPT's backends
(`codex-rs/codex-api/src/rate_limits.rs`, `api_bridge.rs`):

- headers `x-codex-{primary,secondary}-used-percent`, `-window-minutes` and
  `-reset-at` (Unix seconds; older builds `-reset-after-seconds`), for the
  family `x-codex-active-limit` names;
- a `codex.rate_limits` stream event with `rate_limits.primary/secondary`;
- on the limit error, `resets_at` or `resets_in_seconds` in the error body,
  else `Retry-After`, else a reported window at 100%.

[`usage.ts`](../src/server/chatgpt/usage.ts) keeps the latest numbers in
memory and in `~/.gulf-of-trump/plan-usage.json` (numbers only, forgotten on
sign-in and sign-out), and `GET /api/ai/usage` serves them to Settings. With
no numbers, Settings says ChatGPT sent none.

### How the client works

[`src/server/chatgpt/oauth.ts`](../src/server/chatgpt/oauth.ts) implements the
published protocol (it does not include OpenAI's DevKit code, which is under a
noncommercial licence):

1. Discovery at `https://auth.openai.com/.well-known/openid-configuration`;
   every endpoint must stay on that origin.
2. A one-shot HTTP listener on `127.0.0.1:<random port>/auth/callback`, fresh
   `state`, `nonce` and PKCE verifier.
3. The authorization URL asks for `openid profile email offline_access
   resource.invoke chatgpt.tokens.use.direct` with
   `resource=https://api.openai.com/v1`. The first sign-in uses
   `client_id=dynamic_agent_client` with `agent_name_hint=Gulf of Trump`; the
   callback returns the issued `client_id`, which is saved before the code is
   exchanged so a failed exchange does not register a second app.
4. Code exchange with the verifier; the ID token is verified (issuer,
   audience, nonce, RS256 via the published JWKS).
5. The game counts plan usage as granted only if the token response includes
   `chatgpt.tokens.use.direct`.
6. Access tokens are refreshed two minutes before expiry, one refresh at a
   time; a refreshed identity must be the same account.
7. Sign-out revokes the refresh token and deletes the local copy.

[`src/server/chatgpt/responses.ts`](../src/server/chatgpt/responses.ts) calls
`POST /v1/responses` with `store: false`, `stream: true`, system guidance in
`instructions` (the route rejects system-role messages), no sampling
parameters, and treats an answer as complete only on `response.completed`.
Models come from `GET /v1/models` (`models[]` with `visibility: "list"`); the
player can pick one in Settings, or the first listed is used.

## Claude — not in 0.1.0

Since early 2026 Anthropic's terms limit Claude Pro/Max subscription OAuth to
Claude Code and claude.ai, explicitly excluding third-party apps and the
Agent SDK, and enforce it server-side. Wiring a Claude subscription into this
game would break those terms, so it is not offered. The legitimate route is an
**Anthropic API key** (pay-as-you-go via the Claude Console); adding it as a
second provider is not done yet.

## Offline mock

`GOT_MOCK_AI=1` replaces the game master with
[`src/server/mock.ts`](../src/server/mock.ts): instant, deterministic, changes
almost nothing. For interface work and tests, not for playing.

## Adding a provider

Implement `complete(request)` for it in `src/server/llm.ts` (text in, text
out, honour `signal` and call `onDelta` while streaming), expose its
connection state through `/api/ai/status`, and keep its credentials in the
encrypted store. Everything above `complete()` — prompts, validation, the
engine — stays as it is.
