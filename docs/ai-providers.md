# AI providers

The game master is a language model behind one small interface
([`src/server/llm.ts`](../src/server/llm.ts)): `complete()` returns text,
`completeJson()` parses and validates it against a zod schema with one repair
round. It runs on the player's ChatGPT plan (Sign in with ChatGPT) or, since
1.0.9, on the player's own API key from one of nine services; an offline mock
stands in for both.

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

## Your own API key

Since 1.0.9 a player can also play on a key of their own, set in Settings → the
game master → "Your own API key". While one is in use it replaces the ChatGPT
plan for every request (turns, ministers, letters, the world); "Back to
ChatGPT", or signing in with ChatGPT again, hands the game back and keeps the
saved keys. The aim is a way to play for little or nothing: Gemini's and Groq's
free tiers, or a model on the player's own computer.

| Service | Adapter | Default model | Notes |
| --- | --- | --- | --- |
| Google Gemini | native (`streamGenerateContent?alt=sse`) | `gemini-flash-latest` | free tier |
| Anthropic (Claude) | `@anthropic-ai/sdk`, `beta.messages.stream` | `claude-opus-5-5` | API key only |
| OpenAI API | Responses API (`/v1/responses`) | `gpt-6.2-astra` | `store: false` |
| OpenRouter | OpenAI-compatible | `openrouter/auto` | |
| xAI | OpenAI-compatible | `grok-4.7` | |
| DeepSeek | OpenAI-compatible | `deepseek-v4-flash` | |
| Mistral | OpenAI-compatible | `mistral-large-latest` | |
| Groq | OpenAI-compatible | `openai/gpt-oss-120b` | free tier |
| Ollama / LM Studio | Ollama's own `/api/chat`; LM Studio OpenAI-compatible | none (the player's) | no key, free |

**The local model's context.** Ollama gives a model 4096 tokens of context
unless asked for more (on a machine without a graphics card; its log says
`default_num_ctx=4096`, Ollama 0.40.21) and cuts a longer prompt without a
word, while a turn's prompt runs to 11–12 thousand tokens
([world.md](world.md)). Its OpenAI-compatible route cannot ask for more, so
when the local address answers `/api/version` the game talks to Ollama
through `/api/chat` ([`ollama.ts`](../src/server/providers/ollama.ts)) and
sets `options.num_ctx` for every request: the prompt guessed on the safe side
(3.3 characters a token; qwen3.5:4b measured 3.5–4.0 against Ollama's own
`prompt_eval_count` on 11 Dec 2026), plus 8,192 tokens for the answer, in steps
of 4,096, within the model's own `context_length` from `/api/show`. A model
whose card lists the `thinking` capability is asked `think: false`: the game
reads only the answer, and on 11 Dec the thinking was 78–93% of what
qwen3.5:4b wrote, half an hour a stage on a CPU. A smaller request takes the largest context asked of the model
so far, so stages of different lengths do not reload it (minutes on a CPU).
`num_predict` stops the answer where the context ends, so the prompt is never
shifted out. A request longer than the model can read is not
sent: the player gets `context_too_long`. LM Studio fixes the context when it
loads a model, so the Settings note asks for 40K tokens or more there.

**The local model's memory.** The context is what a turn needs memory for:
`TURN_CONTEXT`, 36,864 tokens, from the longest prompt a live turn asked
(27,135 tokens, the world stage on 18 Dec 2026). Over twelve offline turns of
2022 Ukraine (Russian, the mock's short answers) the longest prompt stayed at
75–82 thousand characters, so it does not grow by itself; a live game's
chronicle runs longer. `providers/localMemory.ts` works out what a model needs
from its own card – the file, and a key and a value in every layer that keeps
them for each token of context – plus the working buffers and the prompts Ollama
keeps, both fitted to its log for qwen3.5:4b:
4.5, 5.5 and 6.0 GB at contexts of 12,288, 28,672 and 36,864, against 4.5, 5.3
and 5.8 measured. That is one model on one processor: another model's figure is
computed, not measured. A card that does not say which layers keep only a window
of the last tokens (Gemma 3, gpt-oss) gives no figure at all.

"Check the connection" tells the player that need beside the memory that is
free, for a model Ollama runs: enough, too little now (a turn may be very slow
or stop), or more than the computer has; a check that fails tells it too. On a
graphics card, whose own memory the game cannot read, on macOS, where the free
figure means little, and for a server on another machine it tells only the need.
A model whose context is under 32K tokens is told as too short for a turn
instead. Before each request the same figures are weighed: Ollama loads a model
that does not fit all the same, so a request on the processor that was short of
memory and then ran out of time or lost its server is `local_no_memory`, not
`local_too_slow`; so is any error in which Ollama or LM Studio says it had none,
which used to read as "not answering right now" and let the stage land empty.
The turn stops there and says why; it is not asked again by itself.

**The local model's pace.** A local server on a CPU answers one request at a
time and writes nothing until it has read the whole prompt: in a live turn on
qwen3.5:4b (8 Dec 2026) the four decision stages, sent at once, queued and none
wrote a byte in 13 minutes. So with the local service the game client asks the
decision stages one after another and stops at the first that fails, and the
start's three parts one after another too (GameClient). A local request has
`LOCAL_START_MS` (18 minutes) for its first byte – loading the model and
reading the prompt, about 26 tokens a second on a CPU – and then no limit
while it writes, only `LOCAL_IDLE_MS` (2 minutes) without a byte
(`providers/index.ts`): an answer there takes half an hour, and the fixed
6 minutes from the first byte that came before cut stages that were writing
(11 Dec 2026). The stream has no fixed cap either: its first line tells the
client so (`uncapped`, lib/api.ts), and it ends a stage only when nothing has
come from the model for `LOCAL_STAGE_IDLE_MS` (`server/stream.ts`, fed by
`server/activity.ts`). The 49-minute cap it replaced dropped an answer that
came 20 s past it. Running out of time there is `local_too_slow`, which the
turn route does not ask again (the next stages would wait as long); its
message points to a smaller model, a graphics card or an online service. The
connection check waits 5 minutes for a local model, which it loads first.

The local server is reached over `node:http` (`providers/localFetch.ts`), not
Node's fetch: undici gives up on headers after five minutes, and Ollama sends
its headers with the first token, so a long prompt on a CPU failed as
`provider_unreachable` (11 Dec: a prompt of 10,125 tokens; the start's forces
part, queued behind the people part, three times). The same turn showed an
abort that never reached Ollama: a stage asked again ran 36 minutes past its
limit and the stage's cap with no cancel in Ollama's log. Node's fetch follows
an abort through signals it holds weakly, and a script on Node 22.19 loses one
after a garbage collection when the fetch was given a Request built with the
signal; `localFetch` stops the socket from a listener on the caller's signal.
The loading screen's estimate keeps a local model's times apart from a
service's (`lib/startTiming.ts`) and adds the three parts up.

Measured with all of this on 11 Dec 2026 (qwen3.5:4b, Ollama alone on four
CPU cores, 1914 Serbia, one order): the start took 34.5 minutes – government
717 s, forces 829 s, people 517 s, where before the first part alone took
35 minutes and the forces part failed – and the turn 73 minutes, every stage
answered: orders 654 s, world 1,049 s, politics 1,089 s, economy 473 s, text
1,120 s. Prompts of 2,718–13,798 tokens were read at 21–26 tokens a second
(the first byte after 108–646 s), answers written at 3–5.3, and the longest
gap between two pieces was 1.9 s. A prompt had 3.51–3.97 characters a token.
The model wrote the turn's news in English although the game was in Russian.

The ministers' views come after the turn, one request each and one after the
other (`writeReports` in `GameClient.tsx`). The first was cut by the stop on
11 Dec, but its request was logged: 12,573 characters, 3,320 of them the
instructions (`REPORT_INSTRUCTIONS`), so about 3,800 tokens at 3.3 characters
a token (3,200–3,600 at the measured 3.51–3.97); the language rule at both
ends adds 280 characters. The view itself is one paragraph of 300–500
characters, 600 at most, and with its stance, grievance and JSON comes to
350–950 characters, 105–290 tokens. At the pace above that is 2.4–3.1 minutes
to read and 0.3–1.6 to write, 2.8–4.7 minutes a view: three views a turn
(`VOICES_PER_TURN`) add 8–14 minutes, five (`MAX_VOICES`) 14–24.

**The game's language.** A small model follows what it read last, so a request
to a model on this computer carries the language rule at both ends: first in
its instructions and last in its prompt, in the language's own words («Пиши
по-русски.», «Пиши українською.», "Write in English.") with what it covers
(`languageRule`, [`engine/language.ts`](../src/engine/language.ts); added in
`server/llm.ts`). A finished turn is checked as well: when most of the letters
of its story, paper, events and reports are in another script than the game's
language (Latin in a Russian or Ukrainian game, Cyrillic in an English one),
or, between Russian and Ukrainian, the letters only the other language has
(ы э ъ ё, і ї є ґ) outnumber its own, the turn's report shows one line saying
so, with a button that has those texts written again in the game's language
(`POST /api/game/rewrite`): only the texts in the other language are sent
(with, in Russian and Ukrainian, the short ones that have none of the game's
own letters and so may be in either), the answer replaces only those, each now
in the right language and about its length, and the orders' results stay as
they were.
It is never asked again by itself: at about four tokens a second a silent
retry would cost the player twenty minutes they did not choose.

What other requests write is checked the same way, where the player reads it
([`engine/otherTexts.ts`](../src/engine/otherTexts.ts),
`components/game/LanguageNotice.tsx`): the cabinet as its setup left it (the
ministers' and deputies' traits and line, a deputy's manner), the candidates for
a post, a biography with its notes, and a minister's or a deputy's last answer
with the orders, the operation and the budget it proposes. What reads as a name
– a party's idea, a minister's faction, a plot's title and who is behind it –
belongs to the names request instead (`engine/givenNames.ts`), which keeps the
game's own word and shows another. These texts are short, so each is read by
itself, a biography without its marks, and the line is shown once 40 letters are
in another language (a party's «MAGA» alone is no slip) or a word mixes the
scripts. The button sends those texts to the same route as they stand (`texts`),
and each comes back by the text it replaces, so an answer that lands after the
cabinet has changed touches only the people it was written for. An order the
government has among its own and an operation it approved stay as they are,
since the panels know them there by their words. A biography comes back with
whole marks, fewer perhaps, and never one it did not have; the notes nothing
opens any more go with the marks. The line over the cabinet speaks for the
biographies shown under it too, so there is one button for both. Diplomacy's
replies, summits, talks, the ways of speaking and the army's names are not
checked yet.

**Checking the language without a whole turn.** A turn on qwen3.5:4b runs
about four hours, its text 20–25 minutes of them, so a check of the news
language, or of a fix to it, asks only the text again. A development server
started with `GOT_TEXT_STAGE=1` keeps each turn's text request – the state,
the orders and the settled decisions – in `<home>/text-stage/<game>-turn<n>.json`
(`server/textCapture.ts`). `node scripts/text-stage.mjs <that file>` asks the
text stage again from it (`--locale uk` or `en` asks the same turn's text in
another language; the events and reports keep the language they were settled
in and are marked "decisions") and reads the entry as the game does through
`POST /api/dev/language`, which exists only on such a server: each text in
another language, whether the player would be offered a rewrite, and which
texts it would send. The answer and the reading go to a file beside the kept
one.

The catalogue is [`src/constants/aiProviders.ts`](../src/constants/aiProviders.ts)
(client-safe: names, addresses, default models, no secrets). The defaults are
the services' newest general models as of December 2026; "Check the
connection" lists the models the key can really use and the player picks from
that list, so a default that ages only changes the first suggestion.

### How a request goes

[`src/server/providers/index.ts`](../src/server/providers/index.ts)
`providerComplete()` picks the adapter by the service's kind and runs it with
the same contract as the ChatGPT client:

- **Streaming everywhere.** Each adapter reads the service's server-sent
  events ([`sse.ts`](../src/server/providers/sse.ts)) and hands text on as it
  arrives. The text goes through the same sink as ChatGPT's: long dashes
  shortened (`shortDashes`), the Ukraine wording rule, a 200,000-character cap
  and a 6-minute limit.
- **JSON mode per service.** `completeJson()` marks its request `json`, and
  each adapter asks for one JSON object the way its service supports:
  OpenAI `text.format: json_object`, Gemini `responseMimeType:
  application/json`, the compatible services `response_format: json_object`.
  Claude gets `output_config.format` with the zod schema when the schema fits
  structured outputs' limits (no records, at most 24 optional fields and 16
  unions; `claudeSchema()` in
  [`anthropic.ts`](../src/server/providers/anthropic.ts)); the large turn
  schemas do not, and go without it. A service that rejects the extra fields
  (400/422) is asked once more without them and remembered. Whatever comes
  back still goes through `OutcomeSchema` → `sanitizeOutcome` →
  `applyOutcome`: the model proposes, the engine decides.
- **No sampling parameters.** None are sent; no service here requires one.
- **Roles.** The game's `developer` turns go as `developer` to the OpenAI
  Responses API and as `user` turns elsewhere; Gemini's consecutive same-role
  turns are merged; reasoning text (Gemini's `thought` parts, a leading
  `<think>` block from local models) is dropped.
- **Errors** map to fixed codes in
  [`errors.ts`](../src/server/providers/errors.ts) — `invalid_api_key`,
  `key_quota`, `rate_limit_exceeded`, `model_not_found`,
  `provider_unavailable`, `provider_unreachable`, `provider_rejected`,
  `refused`, `response_incomplete` — each with a fixed message translated in
  the interface. The service's own message is never passed on: it can echo
  the request. A refused key is told by the status (401, 403), by the code
  (Gemini's `API_KEY_INVALID` comes with a 400), or – where the error is a
  bare sentence, as xAI's 400 is – by its words. All eight keyed services
  were checked live with a fake key on 7 Dec 2026, and each showed the
  "invalid key" message. Busy and rate-limited answers are retried with the same
  backoff as ChatGPT before any text arrives; the Anthropic SDK retries by
  itself, so `llm.ts` does not retry Claude again.

### Claude

Claude goes through an **Anthropic API key** only. Since early 2026
Anthropic's terms limit Claude Pro/Max subscription OAuth to Claude Code and
claude.ai, explicitly excluding third-party apps and the Agent SDK, so a
Claude subscription is not offered and must not be added.

The adapter uses the official SDK, streams with
`client.beta.messages.stream()` and reads the final message for its stop
reason and usage. Adaptive thinking is left at the model's default. For
`claude-opus-5-5`, `claude-sonnet-5-5` and `claude-fable-5-2` it turns on
**server-side refusal fallbacks** (`fallbacks: "default"`, beta
`server-side-fallback-2026-07-01`): if the model declines a request, the API
retries it on its fallback model instead of returning a refusal, so a turn
about a war or a coup does not dead-end. The shape and the beta name come from
the claude-api reference (Opus 5.5 and Sonnet 5.5 refusal notes, "Migrating to
Claude Opus 5 → New API features"); the scalar form needs exactly that beta,
and any other `server-side-fallback-*` value is a 400. Haiku 5.5 has no
server-side fallback, and models the reference does not confirm get no
parameter. A refusal that still comes back
(`stop_reason: "refusal"`) is the `refused` error; `max_tokens` is
`response_incomplete`.

### The key store

[`src/server/providers/keys.ts`](../src/server/providers/keys.ts) keeps
`providers.json` beside the ChatGPT tokens, AES-256-GCM encrypted with the same
key ([security.md](security.md#token-storage)). It holds, per service, the key,
the chosen model and (for a local model) the address, and which service is in
use. The routes ([`/api/ai/keys`](../src/app/api/ai/keys/route.ts)) start with
`rejectNonLocal` and refuse on the demo site; they take a key once and never
return it — the browser learns only that a key is saved. A local address must
be plain `http(s)` with no user, password, query or fragment.

Under the test runner (`VITEST`) without a `GOT_HOME`, keys are neither read
nor written, so a test can never pick up the owner's real keys and spend them.

## Offline mock

`GOT_MOCK_AI=1` replaces the game master with
[`src/server/mock.ts`](../src/server/mock.ts): instant, deterministic, changes
almost nothing. For interface work and tests, not for playing. It also wins
over a saved API key, and "Check the connection" then sends nothing and says
so.

## Adding a provider

A service that speaks the OpenAI chat-completions protocol needs only an entry
in `src/constants/aiProviders.ts` (kind `compatible`, its address, default
model and whether it takes `response_format`). Another protocol needs an
adapter in `src/server/providers/` with the `Adapter` signature of
[`types.ts`](../src/server/providers/types.ts): stream text through
`onText`, honour `signal`, ask for JSON when `json` is set, map errors with
`providerError()` and never pass the service's own message on. Everything
above it — prompts, validation, the engine — stays as it is.
