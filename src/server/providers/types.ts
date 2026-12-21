import "server-only";
import type { z } from "zod";
import type { KeyProvider } from "@/constants/aiProviders";
import type { InputMessage } from "../chatgpt/responses";

/** One answer asked of a service the player has a key for. */
export interface ProviderCall {
  provider: KeyProvider;
  key?: string;
  model: string;
  baseUrl: string;
  instructions: string;
  input: InputMessage[];
  /** The answer must be one JSON object: each service's JSON mode is asked for. */
  json?: boolean;
  /** The answer's schema, for a service whose JSON mode is a schema (Claude's structured outputs). */
  schema?: z.ZodType;
  /** A ceiling on the answer's tokens, for the connection check; the game's own answers set none. */
  maxTokens?: number;
  /** The connection check: the least effort a service offers. */
  brief?: boolean;
  signal: AbortSignal;
  /** Each piece of the answer's text as it streams, raw: the caller shortens dashes and mends wording. */
  onText: (text: string) => void;
  /** Anything of the answer arrived, thinking included: a model on this computer has begun (providers/index.ts). */
  onActivity?: () => void;
  /** For tests: the recorded answers stand in for the network. */
  fetch?: typeof fetch;
}

/** What one answer took, when the service said. */
export interface ProviderUsage {
  input?: number;
  output?: number;
}

export type Adapter = (call: ProviderCall) => Promise<ProviderUsage>;

/** The models a key may use, for the panel's list; the fetch is the test's stand-in when given. */
export type ModelLister = (options: { key?: string; baseUrl: string; signal: AbortSignal; fetch?: typeof fetch }) => Promise<string[]>;
