/**
 * The services a player can play on with their own API key, beside Sign in with ChatGPT (docs/ai-providers.md).
 * Plain data, no secrets: the server's adapters (server/providers/) and the Settings panel both read it. The model
 * lists are suggestions, newest first – the panel fills in the service's own list once a key is checked, and any
 * model id may be typed. Defaults are each service's newest flagship, or an alias that follows it, as of December
 * 2026; a cheaper or free one is a click away.
 */
export const KEY_PROVIDERS = ["gemini", "anthropic", "openai", "openrouter", "xai", "deepseek", "mistral", "groq", "local"] as const;
export type KeyProvider = (typeof KEY_PROVIDERS)[number];

export interface ProviderInfo {
  id: KeyProvider;
  /** The service's own name, the same in every language. */
  name: string;
  /** How it is spoken to: its own API, or the OpenAI-compatible chat completions most services offer. */
  kind: "openai" | "anthropic" | "gemini" | "compatible";
  /** Where requests go; only the local service's may be changed. */
  baseUrl: string;
  /** False for a model on the player's own computer (Ollama, LM Studio): no key, no bill. */
  needsKey: boolean;
  defaultModel: string;
  models: readonly string[];
  /** Where a player makes a key. */
  keyUrl?: string;
  /** Has a free tier, or costs nothing at all (local). */
  free?: boolean;
  /** Sends `response_format: {type: "json_object"}` (OpenAI-compatible services that take it). */
  jsonObject?: boolean;
  /** Sends `stream_options.include_usage` for the tokens an answer took. */
  streamUsage?: boolean;
}

export const PROVIDERS: Record<KeyProvider, ProviderInfo> = {
  gemini: {
    id: "gemini",
    name: "Google Gemini",
    kind: "gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    needsKey: true,
    // An alias Google moves to each new Flash, with two weeks' notice by email.
    defaultModel: "gemini-flash-latest",
    models: ["gemini-flash-latest", "gemini-pro-latest", "gemini-flash-lite-latest"],
    keyUrl: "https://aistudio.google.com/apikey",
    free: true,
  },
  anthropic: {
    id: "anthropic",
    name: "Anthropic Claude",
    kind: "anthropic",
    baseUrl: "https://api.anthropic.com",
    needsKey: true,
    defaultModel: "claude-opus-5-5",
    models: ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"],
    keyUrl: "https://platform.claude.com/settings/keys",
  },
  openai: {
    id: "openai",
    name: "OpenAI",
    kind: "openai",
    baseUrl: "https://api.openai.com/v1",
    needsKey: true,
    defaultModel: "gpt-6.2-astra",
    models: ["gpt-6.2-astra", "gpt-6.2-sol", "gpt-6.1-terra", "gpt-6-luna"],
    keyUrl: "https://platform.openai.com/api-keys",
  },
  openrouter: {
    id: "openrouter",
    name: "OpenRouter",
    kind: "compatible",
    baseUrl: "https://openrouter.ai/api/v1",
    needsKey: true,
    // OpenRouter's own router picks a model per request; any of its hundreds can be typed instead.
    defaultModel: "openrouter/auto",
    models: ["openrouter/auto"],
    keyUrl: "https://openrouter.ai/keys",
    jsonObject: true,
    streamUsage: true,
  },
  xai: {
    id: "xai",
    name: "xAI Grok",
    kind: "compatible",
    baseUrl: "https://api.x.ai/v1",
    needsKey: true,
    defaultModel: "grok-4.7",
    models: ["grok-4.7", "grok-4.20-0309-non-reasoning"],
    keyUrl: "https://console.x.ai",
    jsonObject: true,
    streamUsage: true,
  },
  deepseek: {
    id: "deepseek",
    name: "DeepSeek",
    kind: "compatible",
    baseUrl: "https://api.deepseek.com/v1",
    needsKey: true,
    defaultModel: "deepseek-v4-flash",
    models: ["deepseek-v4-flash", "deepseek-v4-pro"],
    keyUrl: "https://platform.deepseek.com/api_keys",
    jsonObject: true,
    streamUsage: true,
  },
  mistral: {
    id: "mistral",
    name: "Mistral",
    kind: "compatible",
    baseUrl: "https://api.mistral.ai/v1",
    needsKey: true,
    defaultModel: "mistral-large-latest",
    models: ["mistral-large-latest", "mistral-medium-latest", "mistral-small-latest"],
    keyUrl: "https://console.mistral.ai/api-keys",
    jsonObject: true,
  },
  groq: {
    id: "groq",
    name: "Groq",
    kind: "compatible",
    baseUrl: "https://api.groq.com/openai/v1",
    needsKey: true,
    defaultModel: "openai/gpt-oss-120b",
    models: ["openai/gpt-oss-120b", "openai/gpt-oss-20b"],
    keyUrl: "https://console.groq.com/keys",
    free: true,
    jsonObject: true,
    streamUsage: true,
  },
  local: {
    id: "local",
    name: "Ollama / LM Studio",
    kind: "compatible",
    // Ollama's address; LM Studio's is LOCAL_PRESETS' second.
    baseUrl: "http://127.0.0.1:11434/v1",
    needsKey: false,
    // Whatever the player has downloaded: the list comes from the server once checked.
    defaultModel: "",
    models: [],
    free: true,
    jsonObject: true,
  },
};

/** The two local servers' usual addresses, for the panel's quick picks. */
export const LOCAL_PRESETS = [
  { name: "Ollama", baseUrl: "http://127.0.0.1:11434/v1" },
  { name: "LM Studio", baseUrl: "http://127.0.0.1:1234/v1" },
] as const;

export const isKeyProvider = (value: unknown): value is KeyProvider => typeof value === "string" && (KEY_PROVIDERS as readonly string[]).includes(value);

/** What the server tells the browser about the services: never a key, nor any part of one. */
export interface KeyProviderView {
  id: KeyProvider;
  /** A key is saved (or, for the local service, its address). */
  saved: boolean;
  /** The model turns go to. */
  model: string;
  /** The local service's address. */
  baseUrl?: string;
}

/** What a model on this computer needs for a turn, in bytes (server/providers/ollama.ts), beside what there is. */
export interface LocalMemory {
  needs: number;
  /** The server has it on a graphics card, whose own memory the game cannot read. */
  onCard: boolean;
  /** The model reads shorter texts than a turn's, however much memory there is. */
  tooShort?: true;
  /** Of the need, the prompts a loaded model may already keep: what is free is counted after them, and how many there are the server does not say. */
  kept?: number;
  /** This computer's memory, and what of it the model may take now; absent for a server on another machine, `free` on macOS too. */
  total?: number;
  free?: number;
}

/**
 * How a turn's need stands against what there is: no figure to set it against, a graphics card's own, or room, too little
 * now, too little ever; or a model that cannot read a turn at all. Where the computer's free memory is not known, a card
 * says nothing: another machine's is not this computer's, and a Mac's is the same memory.
 */
export function memoryVerdict(m: LocalMemory): "tooShort" | "needs" | "onCard" | "enough" | "short" | "tooBig" {
  if (m.tooShort) return "tooShort";
  if (m.onCard && m.free !== undefined) return "onCard";
  if (m.total !== undefined && m.needs > m.total) return "tooBig";
  if (m.free === undefined) return "needs";
  if (m.needs <= m.free) return "enough";
  return m.needs - (m.kept ?? 0) > m.free ? "short" : "needs";
}

export interface KeysView {
  /** The service turns go to, or null for Sign in with ChatGPT. */
  active: KeyProvider | null;
  providers: KeyProviderView[];
}
