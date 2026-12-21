import "server-only";
import { z } from "zod";
import type { AdvisorId } from "@/engine/cabinet";
import type { StartPerson } from "@/engine/prerender";
import { scenarioOf } from "@/engine/scenarios";
import {
  buildFillPrompt,
  buildForcesPrompt,
  buildGovernmentPrompt,
  buildPeoplePrompt,
  deputyMinistries,
  FILL_INSTRUCTIONS,
  FillSchema,
  FORCES_INSTRUCTIONS,
  ForcesSetupSchema,
  GOVERNMENT_INSTRUCTIONS,
  GovernmentSetupSchema,
  inThreeLanguages,
  PEOPLE_INSTRUCTIONS,
  PeopleSetupSchema,
  peopleByName,
  startPeople,
  type ForcesReply,
  type GovernmentReply,
} from "@/engine/setupBatch";
import type { GameState, Locale, MapIndex } from "@/engine/types";
import type { Usage } from "./chatgpt/responses";
import { completeJson } from "./llm";

/**
 * The three requests of a game's start (engine/setupBatch.ts), for the
 * loading screen (/api/game/setup) in the player's language, and for the
 * prerendered starts (/api/dev/prerender) in the three languages at once.
 */

export interface AskOptions {
  model?: string;
  demo?: boolean;
  signal?: AbortSignal;
  onDelta?: (delta: string) => void;
  onUsage?: (usage: Usage) => void;
}

const ask = (label: string, locale: Locale, instructions: string, input: string, o: AskOptions) => ({
  label,
  model: o.model,
  demo: o.demo,
  locale,
  instructions,
  input: [{ role: "user" as const, content: input }],
  signal: o.signal,
  onDelta: o.onDelta,
  onUsage: o.onUsage,
});

/** The parties and the cabinet, as the game master writes them: the politics request with the cabinet. */
export function askGovernment(state: GameState, locale: Locale, o: AskOptions = {}): Promise<GovernmentReply> {
  return completeJson(ask("setup:government", locale, GOVERNMENT_INSTRUCTIONS(locale), buildGovernmentPrompt(state), o), GovernmentSetupSchema);
}

/** The army's organisation and the deputies of every open ministry with a minister; the state must have its cabinet. */
export async function askForces(state: GameState, index: Pick<MapIndex, "regions" | "neighbors">, locale: Locale, o: AskOptions = {}): Promise<{ reply: ForcesReply; ministries: AdvisorId[] }> {
  const ministries = deputyMinistries(state);
  const reply = await completeJson(ask("setup:forces", locale, FORCES_INSTRUCTIONS(locale), buildForcesPrompt(state, index, ministries), o), ForcesSetupSchema);
  return { reply, ministries };
}

/** The lives and ways of speaking of the leader and each member of the government, by name. */
export async function askPeople(state: GameState, locale: Locale, o: AskOptions = {}): Promise<StartPerson[]> {
  const names = startPeople(state);
  if (!names.length) return [];
  const startDate = scenarioOf(state).startDate;
  const reply = await completeJson(ask("setup:people", locale, PEOPLE_INSTRUCTIONS(locale, startDate, state.date), buildPeoplePrompt(state, names, startDate), o), PeopleSetupSchema);
  return peopleByName(reply, names);
}

/** Any JSON object: a three-language answer is read by the parts' own schemas once picked into each language (engine/prerender.ts). */
const AnyObject = z.record(z.string(), z.unknown());

/**
 * A part of a prerendered start with every text in the three languages at
 * once (engine/setupBatch.ts THREE_LANGUAGES): the English request with one
 * rule more. The people's answer comes with the names it numbers.
 */
export async function askThreeLanguages(part: "government" | "forces" | "people", state: GameState, index: Pick<MapIndex, "regions" | "neighbors">, o: AskOptions = {}): Promise<{ reply: Record<string, unknown>; names?: string[]; ministries?: AdvisorId[] }> {
  if (part === "government") return { reply: await completeJson(ask("prerender:government", "en", inThreeLanguages(GOVERNMENT_INSTRUCTIONS("en")), buildGovernmentPrompt(state), o), AnyObject) };
  if (part === "forces") {
    const ministries = deputyMinistries(state);
    return { reply: await completeJson(ask("prerender:forces", "en", inThreeLanguages(FORCES_INSTRUCTIONS("en")), buildForcesPrompt(state, index, ministries), o), AnyObject), ministries };
  }
  const names = startPeople(state);
  const startDate = scenarioOf(state).startDate;
  const reply = await completeJson(ask("prerender:people", "en", inThreeLanguages(PEOPLE_INSTRUCTIONS("en", startDate, state.date)), buildPeoplePrompt(state, names, startDate), o), AnyObject);
  return { reply, names };
}

/** Texts a three-language answer left in English only, put into Russian and Ukrainian; each comes back with its English, so a slip shows. */
export function askFill(texts: Record<string, string>, country: string, date: string, o: AskOptions = {}) {
  // Asked as Russian, so the game's wording of Ukraine goes with it (engine/wording.ts).
  return completeJson(ask("prerender:fill", "ru", FILL_INSTRUCTIONS(country, date), buildFillPrompt(texts), o), FillSchema);
}
