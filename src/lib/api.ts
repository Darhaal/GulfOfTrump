"use client";

import type { AdviceReply, AdvisorId } from "@/engine/advisors";
import type { Candidate } from "@/engine/government";
import type { DeputyDraft } from "@/engine/deputies";
import type { DiplomacyReply } from "@/engine/diplomacy";
import type { HomePart, WorldPart } from "@/engine/outcome";
import type { SessionTalk } from "@/engine/parliament";
import type { MinisterReport } from "@/engine/reports";
import type { NameKind } from "@/engine/givenNames";
import type { ForcesReply, GovernmentReply, StartPerson } from "@/engine/prerender";
import type { SetupBatchPart } from "@/engine/setupBatch";
import type { DecisionAnswer, DecisionParts, TextAnswer, TurnStage } from "@/engine/stages";
import type { SuggestReply, SuggestRequest } from "@/engine/suggest";
import type { ArmyOrganisation, BioNote, GameState, Locale, Official, OfficialPost, OrderVerdict, Politics, SpeechProfile, SummitLine, TalkResult } from "@/engine/types";
import type { PlanUsage } from "@/server/chatgpt/limits";
import { DEMO_HEADER, DRIVEN_HEADER, isDemo } from "@/constants/app";
import type { KeyProvider, KeysView, LocalMemory } from "@/constants/aiProviders";
import { readPreference } from "./preferences";
import type { StoryDraft } from "./partialStory";

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly retryable = false,
    /** For the plan's usage limit: when it resets (ms since 1970), when ChatGPT said. */
    readonly resetsAt?: number,
    /** For a failed check of a model on this computer: what a turn needs of its memory. */
    readonly memory?: LocalMemory,
  ) {
    super(message);
  }
}

const resetTime = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined);

export interface AiStatus {
  provider: "chatgpt" | "mock";
  status: "disconnected" | "connecting" | "connected" | "reauth_required";
  sharing: boolean;
  identity?: { name?: string; email?: string };
  error?: { code: string; message: string };
  /** The plan's allowance for apps was used up when last asked, and has not reset or answered since: when it came and, if ChatGPT said, when it resets (ms). */
  limit?: { at: number; resetsAt?: number };
  /** A service the player has an API key for plays instead of ChatGPT: which one and its model (never the key). */
  api?: { id: KeyProvider; model: string };
}

async function json<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (body as { error?: { code?: string; message?: string; resetsAt?: unknown; memory?: LocalMemory } } | null)?.error;
    throw new ApiError(error?.code ?? "network_error", error?.message ?? `HTTP ${response.status}`, false, resetTime(error?.resetsAt), error?.memory);
  }
  return body as T;
}

/** Bodies from this size up go gzipped from the demo website. */
const GZIP_FROM = 32_000;

/**
 * A game request's body as it travels. The demo website gzips it – a game's
 * state shrinks to about a tenth – since its host refuses a body over 4.5 MB
 * and a long game would reach that (server/requests.ts reads both kinds).
 * Locally the body stays plain: it never leaves the machine. A browser
 * without CompressionStream sends it plain too.
 */
async function pack(text: string): Promise<{ body: BodyInit; gzip: boolean }> {
  if (!isDemo() || text.length < GZIP_FROM || typeof CompressionStream === "undefined") return { body: text, gzip: false };
  try {
    const body = await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"))).blob();
    return { body, gzip: true };
  } catch {
    return { body: text, gzip: false };
  }
}

/**
 * Every request a script-driven browser sends says so (navigator.webdriver): a server on the owner's ChatGPT plan then
 * refuses it, unless it was started for a run meant to play on the plan (server/guard.ts, scripts/ai-guard.mjs).
 */
export const drivenHeaders = (): Record<string, string> => (typeof navigator !== "undefined" && navigator.webdriver ? { [DRIVEN_HEADER]: "1" } : {});

/** Every game request says whether the player chose the offline demo (server/demo.ts). */
async function post(url: string, body: unknown, signal?: AbortSignal): Promise<Response> {
  const packed = await pack(JSON.stringify(body));
  return fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(packed.gzip ? { "content-encoding": "gzip" } : {}),
      ...(readPreference("demo") === "1" ? { [DEMO_HEADER]: "1" } : {}),
      ...drivenHeaders(),
    },
    body: packed.body,
    signal,
  });
}

/** What the public demo's server always answers (server/mock.ts runs the stand-in for everyone there). */
const DEMO_STATUS: AiStatus = { provider: "mock", status: "connected", sharing: true };
let statusRequest: Promise<AiStatus> | null = null;

/**
 * The game master's connection. The demo website knows the answer without
 * asking – no function runs on its host for it – and callers asking at
 * the same moment share one request (lib/useAiStatus.ts keeps the page's copy).
 */
export function getAiStatus(): Promise<AiStatus> {
  if (isDemo()) return Promise.resolve(DEMO_STATUS);
  statusRequest ??= fetch("/api/ai/status", { cache: "no-store", headers: drivenHeaders() })
    .then((r) => json<AiStatus>(r))
    .finally(() => {
      statusRequest = null;
    });
  return statusRequest;
}
/** `fresh`: as another account – the app is registered with ChatGPT anew (server/chatgpt/oauth.ts). */
export const connectAi = (fresh = false) => post("/api/ai/connect", fresh ? { fresh: true } : {}).then((r) => json<{ authUrl: string }>(r));
export const disconnectAi = () => post("/api/ai/disconnect", {}).then((r) => json<{ revoked: boolean }>(r));
export const getModels = () =>
  fetch("/api/ai/models", { cache: "no-store", headers: drivenHeaders() }).then((r) => json<{ models: { slug: string; displayName: string }[] }>(r));
/**
 * The player's own API keys (app/api/ai/keys): which services are set up and which plays. A key travels to the
 * game server once, in `saveKey` or `checkKey`, and never comes back.
 */
export const getKeys = () => fetch("/api/ai/keys", { cache: "no-store", headers: drivenHeaders() }).then((r) => json<KeysView>(r));
export interface KeyFields {
  provider: KeyProvider;
  key?: string;
  model?: string;
  baseUrl?: string;
}
export const saveKey = (fields: KeyFields & { use?: boolean }) => post("/api/ai/keys", { action: "save", ...fields }).then((r) => json<KeysView>(r));
/** `mock`: the offline game master is on, so nothing was sent and the key is not checked. */
export const checkKey = (fields: KeyFields) => post("/api/ai/keys", { action: "check", ...fields }).then((r) => json<{ models: string[]; model: string; mock?: boolean; memory?: LocalMemory }>(r));
export const chooseKeyProvider = (provider: KeyProvider | null) => post("/api/ai/keys", { action: "use", provider }).then((r) => json<KeysView>(r));
export const forgetKey = (provider: KeyProvider) => post("/api/ai/keys", { action: "forget", provider }).then((r) => json<KeysView>(r));
/** The ChatGPT plan's latest usage numbers (server/chatgpt/usage.ts); the demo website has no plan to ask about. */
export const getPlanUsage = (): Promise<{ usage: PlanUsage }> =>
  isDemo() ? Promise.resolve({ usage: { windows: [] } }) : fetch("/api/ai/usage", { cache: "no-store", headers: drivenHeaders() }).then((r) => json<{ usage: PlanUsage }>(r));

/**
 * How long a stream may say nothing before it is taken for dead. The server
 * writes a line at least every fifteen seconds while the model thinks
 * (server/stream.ts), so silence this long is a connection that will never
 * answer – a computer that slept, a server that stopped. From a game on
 * ChatGPT: a stage hung for fifty-five minutes after the computer woke, the
 * orders box closed until the browser itself noticed.
 */
export const STALL_MS = 90_000;

/** A stall timer this late was held up by the page's own work, not the server's silence (stream below); also the grace then. */
const LATE_MS = 15_000;

/**
 * The longest a stream may take from its request, however lively it is. The
 * server ends any stream at its own cap (server/stream.ts STAGE_CAP_MS,
 * thirteen minutes) with a timeout; this is the same end a minute later, for
 * a server that keeps sending "alive" past that – an older one, or one stuck
 * where its cap cannot reach. Before this, a stage that kept beating but
 * never finished held the player for some twenty minutes, until the page was
 * reloaded (16 Nov 2026).
 */
export const STREAM_CAP_MS = 14 * 60_000;

/**
 * A stream that went silent or was cut off before its last line: the server
 * was reached and the answer broke off. Until December 2026 a silent one was
 * told as "took too long" and a cut one as a server that could not be
 * reached; neither was what happened.
 */
export const CONNECTION_LOST = "connection_lost";

/**
 * Reads a newline-delimited JSON stream: progress lines while the model is
 * writing (a turn's story stage with the story so far), then a `done` line
 * with the result or an `error` line. A stream still going at STREAM_CAP_MS
 * is given up as a timeout; one gone silent, or cut off before its last line,
 * is a lost connection (CONNECTION_LOST), not a slow game master – the server
 * stopped, the computer slept, the dev server rebuilt the route. Both are
 * retryable; a turn asks a lost stage once more by itself (GameClient).
 */
async function stream<T>(url: string, body: unknown, onProgress: (chars: number, story?: StoryDraft) => void, signal?: AbortSignal, onPartial?: (part: Record<string, unknown>) => void): Promise<T> {
  const watch = new AbortController();
  let stalled = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let overdue = false;
  const giveUp = () => {
    overdue = true;
    watch.abort();
  };
  let cap: ReturnType<typeof setTimeout> | undefined = setTimeout(giveUp, STREAM_CAP_MS);
  // A model on this computer has no cap while it writes (server/stream.ts): the server says so first, and the stream
  // ends when the server ends it – in a `local_too_slow` once the model goes quiet – or when it goes silent (STALL_MS).
  const uncap = () => {
    clearTimeout(cap);
    cap = undefined;
  };
  const stall = () => {
    stalled = true;
    watch.abort();
  };
  const touch = () => {
    clearTimeout(timer);
    const due = Date.now() + STALL_MS;
    timer = setTimeout(() => {
      // Fired well past its time, the timer was held up by this page's own work – a long turn applied in the tab while
      // its text is written (19 Dec 2026: half a minute in 1915) – and the lines that came meanwhile still wait to be
      // read behind it: they get one more beat before the silence counts.
      if (Date.now() - due > LATE_MS) timer = setTimeout(stall, LATE_MS);
      else stall();
    }, STALL_MS);
  };
  const cancel = () => watch.abort();
  if (signal?.aborted) watch.abort();
  signal?.addEventListener("abort", cancel, { once: true });
  touch();
  try {
    return await read<T>(url, body, onProgress, watch.signal, touch, onPartial, uncap);
  } catch (error) {
    if (signal?.aborted) throw new ApiError("cancelled", "Cancelled.");
    if (stalled) throw new ApiError(CONNECTION_LOST, "The game server went silent.", true);
    if (overdue) throw new ApiError("timeout", "The game server took too long.", true);
    throw error;
  } finally {
    clearTimeout(timer);
    clearTimeout(cap);
    signal?.removeEventListener("abort", cancel);
  }
}

async function read<T>(url: string, body: unknown, onProgress: (chars: number, story?: StoryDraft) => void, signal: AbortSignal, touch: () => void, onPartial?: (part: Record<string, unknown>) => void, onUncapped?: () => void): Promise<T> {
  let response: Response;
  try {
    response = await post(url, body, signal);
  } catch (error) {
    if (signal?.aborted) throw new ApiError("cancelled", "Cancelled.");
    throw new ApiError("network_error", (error as Error).message, true);
  }
  if (!response.ok || !response.body) await json(response);
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      // Any line – progress, or the server's "alive" while the model thinks – says the connection lives.
      touch();
      buffer += value;
      let newline: number;
      while ((newline = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (!line) continue;
        const event = JSON.parse(line) as { type: string; chars?: number; story?: StoryDraft; code?: string; message?: string; retryable?: boolean; resetsAt?: unknown; uncapped?: unknown } & T;
        if (event.type === "alive" && event.uncapped === true) onUncapped?.();
        else if (event.type === "progress") onProgress(event.chars ?? 0, event.story);
        else if (event.type === "partial") onPartial?.(event);
        else if (event.type === "error") throw new ApiError(event.code ?? "error", event.message ?? "Error", event.retryable, resetTime(event.resetsAt));
        else if (event.type === "done") return event;
      }
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (signal?.aborted) throw new ApiError("cancelled", "Cancelled.");
    // The answer had begun: the server was reached and the connection broke under it.
    throw new ApiError(CONNECTION_LOST, (error as Error).message, true);
  }
  throw new ApiError(CONNECTION_LOST, "The game server closed the connection early.", true);
}

/** Only the recent past travels to the server; the prompt uses no more (and no biography's notes). */
function trimForServer(state: GameState): GameState {
  return {
    ...state,
    bioNotes: undefined,
    chronicle: state.chronicle.slice(-12),
    diplomacy: Object.fromEntries(Object.entries(state.diplomacy).map(([k, v]) => [k, v.slice(-12)])),
    advice: Object.fromEntries(Object.entries(state.advice ?? {}).map(([k, v]) => [k, (v ?? []).slice(-8)])),
  };
}

/** The model a stage was written by and the tokens it took, when the server knows them (counts only, for telemetry). */
export interface TurnUsage {
  model?: string;
  input?: number;
  output?: number;
}

/** What the text stage sends before its answer: the decisions it tells, settled, then its verdicts once written (engine/stages.ts bringAhead). */
export interface TurnPartial {
  settled?: { world: WorldPart; home: HomePart };
  verdicts?: OrderVerdict[];
}

/**
 * One stage of a turn (engine/stages.ts): a decision stage answers with its raw part, the text with the turn
 * settled – it brings the decisions that landed. Each answer carries the stage's log (engine/turnLog.ts).
 */
export function playTurnStage<S extends TurnStage>(
  state: GameState,
  orders: string[],
  stage: S,
  options: { locale: Locale; model?: string; signal?: AbortSignal; onProgress: (chars: number, story?: StoryDraft) => void; decisions?: DecisionParts; onPartial?: (part: TurnPartial) => void },
) {
  return stream<(S extends "text" ? TextAnswer : DecisionAnswer) & { usage?: TurnUsage }>(
    "/api/game/turn",
    { state: trimForServer(state), orders, stage, ...(options.decisions ? { decisions: options.decisions } : {}), locale: options.locale, model: options.model || undefined },
    options.onProgress,
    options.signal,
    options.onPartial as ((part: Record<string, unknown>) => void) | undefined,
  );
}

export function sendDiplomacy(
  state: GameState,
  target: string,
  message: string,
  options: { locale: Locale; model?: string; signal?: AbortSignal; onProgress: (chars: number) => void },
) {
  return stream<{ reply: DiplomacyReply }>(
    "/api/game/diplomacy",
    { state: trimForServer(state), target, message, locale: options.locale, model: options.model || undefined },
    options.onProgress,
    options.signal,
  );
}

export function askAdvisor(
  state: GameState,
  advisor: AdvisorId,
  question: string,
  options: { locale: Locale; model?: string; signal?: AbortSignal; onProgress: (chars: number) => void; context?: string; deputy?: string },
) {
  return stream<{ reply: AdviceReply }>(
    "/api/game/advisor",
    { state: trimForServer(state), advisor, question, context: options.context, deputy: options.deputy, locale: options.locale, model: options.model || undefined },
    options.onProgress,
    options.signal,
  );
}

/** A ministry's deputies as the game master names them; the engine deals the rest (startDeputies). */
export function setupDeputies(state: GameState, ministry: AdvisorId, options: { locale: Locale; model?: string; signal?: AbortSignal; onProgress: (chars: number) => void }) {
  return stream<{ deputies: DeputyDraft[] }>(
    "/api/game/deputies",
    { state: trimForServer(state), ministry, locale: options.locale, model: options.model || undefined },
    options.onProgress,
    options.signal,
  );
}

/** A short biography of the leader or a minister, up to the game's start date (engine/bios.ts). */
export function requestBio(state: GameState, name: string, options: { locale: Locale; model?: string; signal?: AbortSignal; onProgress?: (chars: number) => void }) {
  return stream<{ key: string; bio: string; notes?: BioNote[] }>(
    "/api/game/bio",
    { state: trimForServer(state), name, locale: options.locale, model: options.model || undefined },
    options.onProgress ?? (() => {}),
    options.signal,
  );
}

/** How one person speaks, written once per person and language (engine/speech.ts); null when the answer had nothing usable. */
export function requestSpeech(state: GameState, name: string, options: { locale: Locale; model?: string; signal?: AbortSignal; onProgress?: (chars: number) => void }) {
  return stream<{ key: string; profile: SpeechProfile | null }>(
    "/api/game/speech",
    { state: trimForServer(state), name, locale: options.locale, model: options.model || undefined },
    options.onProgress ?? (() => {}),
    options.signal,
  );
}

/** A minister's report on a turn already played; null when the ministry had nothing to report on. */
export function requestReport(state: GameState, ministry: AdvisorId, turn: number, options: { locale: Locale; model?: string; signal?: AbortSignal; onProgress: (chars: number) => void }) {
  return stream<{ report: MinisterReport | null }>(
    "/api/game/report",
    { state: trimForServer(state), ministry, turn, locale: options.locale, model: options.model || undefined },
    options.onProgress,
    options.signal,
  );
}

export function setupPolitics(
  state: GameState,
  parts: ("politics" | "officials")[],
  options: { locale: Locale; model?: string; signal?: AbortSignal; onProgress: (chars: number) => void },
) {
  return stream<{ politics?: Politics; officials?: Official[] }>(
    "/api/game/politics",
    { state: trimForServer(state), parts, locale: options.locale, model: options.model || undefined },
    options.onProgress,
    options.signal,
  );
}

/** The player's army as the game master describes it now, checked by the engine (engine/army.ts). */
export function learnArmy(state: GameState, options: { locale: Locale; model?: string; signal?: AbortSignal; onProgress: (chars: number) => void }) {
  return stream<{ organisation: ArmyOrganisation }>("/api/game/army", { state: trimForServer(state), locale: options.locale, model: options.model || undefined }, options.onProgress, options.signal);
}

/** One part of a new game's start, on its loading screen (engine/setupBatch.ts): the model's answer as its schema reads it, for the engine to apply (engine/prerender.ts). */
export function setupStart<P extends SetupBatchPart>(state: GameState, part: P, options: { locale: Locale; model?: string; signal?: AbortSignal; onProgress: (chars: number) => void }) {
  return stream<P extends "government" ? { government: GovernmentReply } : P extends "forces" ? { forces: ForcesReply } : { people: StartPerson[] }>(
    "/api/game/setup",
    { state: trimForServer(state), part, locale: options.locale, model: options.model || undefined },
    options.onProgress,
    options.signal,
  );
}

export function summitTalk(
  state: GameState,
  summit: string,
  line: string,
  options: { locale: Locale; model?: string; signal?: AbortSignal; onProgress: (chars: number) => void },
) {
  return stream<{ lines: SummitLine[] }>("/api/game/summit", { state: trimForServer(state), summit, line, locale: options.locale, model: options.model || undefined }, options.onProgress, options.signal);
}

export function summitClose(state: GameState, summit: string, options: { locale: Locale; model?: string; signal?: AbortSignal; onProgress: (chars: number) => void }) {
  return stream<{ outcome: string; agreements: string[] }>(
    "/api/game/summit",
    { state: trimForServer(state), summit, finish: true, locale: options.locale, model: options.model || undefined },
    options.onProgress,
    options.signal,
  );
}

/** At the opening of a sitting (no line) or after the government's speech: the house answers, and says how the speech moved the parties. */
export function sessionTalk(
  state: GameState,
  session: string,
  line: string | null,
  options: { locale: Locale; model?: string; signal?: AbortSignal; onProgress: (chars: number) => void },
) {
  return stream<SessionTalk>(
    "/api/game/parliament",
    { state: trimForServer(state), session, ...(line === null ? { open: true } : { line }), locale: options.locale, model: options.model || undefined },
    options.onProgress,
    options.signal,
  );
}

/** The other side's answer to the government's words at talks. */
export function talksSpeak(state: GameState, talk: string, line: string, options: { locale: Locale; model?: string; signal?: AbortSignal; onProgress: (chars: number) => void }) {
  return stream<{ speaker: string; said: string }>("/api/game/talks", { state: trimForServer(state), talk, line, locale: options.locale, model: options.model || undefined }, options.onProgress, options.signal);
}

/** What came of talks, as the model sees it; the engine decides (engine/talks.ts). */
export function talksFinish(state: GameState, talk: string, options: { locale: Locale; model?: string; signal?: AbortSignal; onProgress: (chars: number) => void }) {
  return stream<{ result: TalkResult; note: string }>("/api/game/talks", { state: trimForServer(state), talk, finish: true, locale: options.locale, model: options.model || undefined }, options.onProgress, options.signal);
}

/** Texts that came out in another language, written again in the game's (engine/language.ts): a turn's, by their ids in it, or those another request wrote, by the text each replaces. */
export function rewriteTexts(state: GameState, what: { turn: number } | { texts: string[] }, options: { locale: Locale; model?: string; signal?: AbortSignal; onProgress?: (chars: number) => void }) {
  return stream<{ texts: Record<string, string> }>("/api/game/rewrite", { state: trimForServer(state), ...what, locale: options.locale, model: options.model || undefined }, options.onProgress ?? (() => {}), options.signal);
}

/**
 * The game's names in another language, put into the player's (engine/givenNames.ts): by the name, each translation.
 * `onDone` hears how many of the names sent are done while the model writes.
 */
export function translateNames(state: GameState, names: Record<string, NameKind>, options: { locale: Locale; model?: string; signal?: AbortSignal; onDone?: (done: number) => void }) {
  const onPartial = options.onDone && ((part: Record<string, unknown>) => typeof part.done === "number" && options.onDone?.(part.done));
  return stream<{ names: Record<string, string> }>("/api/game/names", { state: trimForServer(state), names, locale: options.locale, model: options.model || undefined }, () => {}, options.signal, onPartial);
}

/** Names to pick for a rename by order, or an order drafted as a decree (engine/suggest.ts). */
export function suggest(state: GameState, request: SuggestRequest, options: { locale: Locale; model?: string; signal?: AbortSignal; onProgress?: (chars: number) => void }) {
  return stream<SuggestReply>("/api/game/suggest", { state: trimForServer(state), ...request, locale: options.locale, model: options.model || undefined }, options.onProgress ?? (() => {}), options.signal);
}

export function findCandidates(
  state: GameState,
  post: OfficialPost,
  wishes: string,
  options: { locale: Locale; model?: string; signal?: AbortSignal; onProgress: (chars: number) => void },
) {
  return stream<{ candidates: Candidate[] }>(
    "/api/game/candidates",
    { state: trimForServer(state), post, wishes, locale: options.locale, model: options.model || undefined },
    options.onProgress,
    options.signal,
  );
}
