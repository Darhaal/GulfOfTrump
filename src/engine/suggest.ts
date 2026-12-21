import { z } from "zod";
import { IN_CHARACTER, LANGUAGE } from "./prompts";
import { en } from "./text";
import type { GameState, Locale, Renamable } from "./types";

/**
 * Small help from the game master between turns: names to choose from when
 * the player renames something by order (a post, a ministry, the ruling
 * party, the movement, a war, a formation), and an order of the player's
 * drafted in the style of a decree – the same meaning, tidier and shorter;
 * and the remit of a ministry the government is creating, from its name and
 * the player's own words, corrected; and any other text the player writes – a question to a minister, a
 * diplomatic message, a line in a debate – tidied the same way, still the kind of text it was. Nothing here
 * changes the game: the player picks a line, and it goes where the player put it.
 */

/** What a rename may be suggested for: the post's title (engine/government.ts) beside what acts rename (engine/acts.ts). */
export type SuggestWhat = Renamable | "post";
export const SUGGEST_WHATS: readonly SuggestWhat[] = ["post", "ministry", "party", "movement", "war", "formation"];

/** What a text the player wrote is, for the tidy that keeps it that (components/game/Suggestions.tsx useTidy). */
export const TIDY_AS = ["question", "task", "message", "speech", "bill", "army", "plan", "note"] as const;
export type TidyAs = (typeof TIDY_AS)[number];

export type SuggestRequest =
  | { kind: "rename"; what: SuggestWhat; current: string }
  | { kind: "order"; text: string }
  | { kind: "portfolio"; name: string; text: string; tasks?: string[] }
  | { kind: "tidy"; as: TidyAs; text: string; max: number };

/**
 * The lines to pick; whether a model on the player's computer wrote them (the page then asks to check them); and, when
 * none was left, whether a changed number is why.
 */
export type SuggestReply = { options: string[]; local?: boolean; numbersChanged?: boolean };

/** A name is short; an order keeps the orders' own limit (server/requests.ts). */
export const SUGGEST_NAME_CHARS = 80;
export const SUGGEST_ORDER_CHARS = 1000;
/** A new ministry's remit, as engine/ministries.ts PORTFOLIO_CHARS keeps it. */
export const SUGGEST_PORTFOLIO_CHARS = 300;
/** A tidied text fits its field: the longest the game has is a question to a minister (CabinetPanel, 2000). */
export const SUGGEST_TIDY_CHARS = 2000;

export const SuggestSchema = z.object({ options: z.array(z.string()).max(8).catch([]).default([]) });

const WHAT: Record<SuggestWhat, string> = {
  post: "the title of a post in the government (what the office and its holder are called)",
  ministry: "a ministry of the government",
  party: "the ruling party",
  movement: "the player's opposition movement",
  war: "a war the country is fighting (the name the government gives it in its own words)",
  formation: "one of the country's army formations",
};

const TIDY_WHAT: Record<TidyAs, string> = {
  question: "a question the player asks an official, an adviser or a candidate – it stays a question, asked in the player's own voice",
  task: "a standing task the player's government sets a ministry – an instruction, imperative",
  message: "a message, terms or an agenda the player's government sends another government – diplomatic",
  speech: "a line the player says aloud in a debate, talks or a summit – spoken, in the first person",
  bill: "the text of a law, a bill or a constitutional amendment the player lays before the legislature",
  army: "an order to the player's troops – military, imperative",
  plan: "part of the plan of a covert or special operation – its goal or its means",
  note: "the player's own note or wishes, for the record",
};

const TIDY_INSTRUCTIONS = (as: TidyAs, max: number, locale: Locale) =>
  `You tidy a text the player wrote in an alternate-history grand strategy game: ${TIDY_WHAT[as]}. The same meaning and the same kind of text, every concrete detail kept – names, places, numbers, dates, who and by when; a number written in digits stays in the same digits – nothing added and nothing dropped; only clearer, tighter and in good language, as it would be put in that country on that date. No preamble, no comment, no quotation marks, no headings. Under ${max} characters. Give two versions: the most concise one, then one a little more formal. In ${LANGUAGE[locale]}, with short dashes (–) only.
${IN_CHARACTER}
Answer ONLY with JSON: { "options": ["string"] }`;

const PORTFOLIO_INSTRUCTIONS = (locale: Locale) =>
  `You correct the description of a ministry the player's government is creating in an alternate-history grand strategy game, as its own office would write it in that country on that date: the same meaning and every area and task the player named, nothing added, nothing dropped – only clearer, tighter and in good language, one or two sentences, under ${SUGGEST_PORTFOLIO_CHARS} characters. No preamble, no comment, no quotation marks. One version. In ${LANGUAGE[locale]}, with short dashes (–) only.
${IN_CHARACTER}
Answer ONLY with JSON: { "options": ["string"] }`;

export const SUGGEST_INSTRUCTIONS = (request: SuggestRequest, locale: Locale) =>
  request.kind === "tidy"
    ? TIDY_INSTRUCTIONS(request.as, request.max, locale)
    : request.kind === "portfolio"
    ? PORTFOLIO_INSTRUCTIONS(locale)
    : request.kind === "rename"
    ? `You help the player's government of an alternate-history grand strategy game choose a new name for ${WHAT[request.what]}. Suggest four names it could really take on that date in that country – in the style of its era, its regime and its language, from the plain to the bold – each different from the others and from the current one. Short: a name, never a sentence, never a comment. In ${LANGUAGE[locale]}, with short dashes (–) only.
${IN_CHARACTER}
Answer ONLY with JSON: { "options": ["string"] }`
    : `You draft an order of the player's government in an alternate-history grand strategy game in the style of a government's order or decree: the same meaning, every concrete detail kept – names, places, numbers, dates, who and by when; a number written in digits stays in the same digits – nothing added and nothing dropped, no preamble, no explanation, no quotation marks, no headings. Imperative, concise: one or two short sentences, fewer words than the draft where it can. Give two versions: the most concise one, then one a little more formal. In ${LANGUAGE[locale]}, with short dashes (–) only.
${IN_CHARACTER}
Answer ONLY with JSON: { "options": ["string"] }`;

/** What the game master is told: the country, its date and regime, and the thing or the order. */
export function buildSuggestPrompt(state: GameState, request: SuggestRequest): string {
  const country = state.countries[state.player];
  const ruling = state.politics?.parties.find((p) => p.status === "ruling");
  const lines = [
    `THE COUNTRY: ${en(country?.name)}, ${state.date}.`,
    state.politics ? `ITS REGIME: ${state.politics.regime}.` : "",
    ruling ? `THE RULING PARTY: ${ruling.name} (${ruling.ideology}).` : "",
    state.role && state.role.kind !== "leader" ? `THE PLAYER PLAYS: ${state.role.kind}.` : "",
  ];
  if (request.kind === "rename") lines.push("", `WHAT IS RENAMED: ${WHAT[request.what]}, now called "${request.current}".`);
  else if (request.kind === "portfolio") lines.push("", request.name ? `THE NEW MINISTRY: "${request.name}".` : "THE NEW MINISTRY: not named yet.", `THE PLAYER'S DESCRIPTION: ${request.text}`, ...(request.tasks?.length ? [`ITS TASKS: ${request.tasks.join("; ")}`] : []));
  else if (request.kind === "tidy") lines.push("", "THE PLAYER'S TEXT:", request.text);
  else lines.push("", "THE DRAFT ORDER:", request.text);
  return lines.filter((l, i) => l || i > 0).join("\n");
}

/** A list's mark at the head of a line – a dash, a bullet, "1." or "2)" – that a small model put before each version. */
const LIST_MARK = /^(?:[-–•*·]|\d{1,2}[.)])\s+/;

/**
 * Letters only another language writes: a version of prose with one the player's own text has not is in two languages
 * – qwen3.5:4b's «реальный» in a Ukrainian question (13 Dec 2026). Names are left alone.
 */
const FOREIGN_LETTERS: Record<Locale, RegExp> = { ru: /[іїєґ]/iu, uk: /[ыэъё]/iu, en: /[а-яёіїєґ]/iu };

/** A number in digits: "3,000", "3 000" and "10.000" with their thousands, or "1,5" and "2.5" with a fraction. */
const NUMBER = /\d{1,3}(?:[   .,]\d{3})+(?![.,]?\d)|\d+(?:[.,]\d+)?/g;
const GROUPED = /^\d{1,3}(?:[   .,]\d{3})+$/;

/** The numbers a text writes in digits, each once: "3,000 UAH" and "3000 hryvnias" write the same one. */
export function numbersIn(text: string): Set<string> {
  return new Set((text.match(NUMBER) ?? []).map((n) => String(Number(GROUPED.test(n) ? n.replace(/\D/g, "") : n.replace(",", ".")))));
}

/**
 * Whether a version writes in digits a number the player's text has not – one it changed or added. A number spelt
 * out or left out passes: words are not read, and the hint under a local model's versions asks to check those.
 */
export function addsNumbers(line: string, text: string): boolean {
  const own = numbersIn(text);
  return [...numbersIn(line)].some((n) => !own.has(n));
}

/** A version of the player's own text, whose numbers are theirs; a new name may take a number of its own. */
const keepsNumbers = (request: SuggestRequest): request is Extract<SuggestRequest, { kind: "order" | "tidy" }> => request.kind === "order" || request.kind === "tidy";

/** Whether the game master's versions changed or added a number of the player's – said when none was left to offer. */
export function changesNumbers(options: string[], request: SuggestRequest): boolean {
  return keepsNumbers(request) && options.some((o) => addsNumbers(o, request.text));
}

/**
 * The answer's lines as the player may pick them: trimmed, unquoted, without a list's mark, short dashes, no repeats,
 * none equal to what stands, and – for prose, given the language – none in another language too. A version of the
 * player's own text adds no number in digits it has not: one that changes a number is not offered, since the numbers
 * are the player's facts (qwen3.5:4b, 13 Dec 2026). A ministry's description comes back as one line, corrected.
 */
export function cleanSuggestions(options: string[], request: SuggestRequest, locale?: Locale): string[] {
  if (request.kind === "portfolio") {
    const line = (options[0] ?? "").replace(/[—―]/g, "–").replace(/^[\s"«»„“”'`]+|[\s"«»„“”'`]+$/g, "").replace(/\s+/g, " ").trim();
    return line ? [line.slice(0, SUGGEST_PORTFOLIO_CHARS)] : [];
  }
  const max = request.kind === "rename" ? SUGGEST_NAME_CHARS : request.kind === "tidy" ? request.max : SUGGEST_ORDER_CHARS;
  const current = (request.kind === "rename" ? request.current : request.text).trim().toLowerCase();
  const foreign = locale && request.kind !== "rename" && !FOREIGN_LETTERS[locale].test(current) ? FOREIGN_LETTERS[locale] : null;
  // A new name may take a number of its own ("2nd Army" for "Northern Army"); a version of the player's text may not.
  const own = keepsNumbers(request) ? request.text : null;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const o of options) {
    const line = o
      .replace(/[—―]/g, "–")
      .trim()
      .replace(LIST_MARK, "")
      .replace(/^[\s"«»„“”'`]+|[\s"«»„“”'`]+$/g, "")
      .replace(/\s+/g, " ")
      .trim();
    const key = line.toLowerCase();
    if (!line || line.length > max || key === current || seen.has(key) || foreign?.test(line)) continue;
    if (own !== null && addsNumbers(line, own)) continue;
    seen.add(key);
    out.push(line);
  }
  return out.slice(0, request.kind === "rename" ? 5 : 2);
}

/** A request from the page, checked: a known kind and what, within the limits. */
export function readSuggestRequest(body: Record<string, unknown>): SuggestRequest | null {
  if (body.kind === "rename") {
    const what = body.what as SuggestWhat;
    const current = typeof body.current === "string" ? body.current.trim() : "";
    return SUGGEST_WHATS.includes(what) && current && current.length <= 200 ? { kind: "rename", what, current } : null;
  }
  if (body.kind === "portfolio") {
    // The edits answer the player's own words: no remit written, nothing to edit.
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const tasks = Array.isArray(body.tasks) ? body.tasks.filter((x): x is string => typeof x === "string").map((x) => x.trim().slice(0, 140)).filter(Boolean).slice(0, 8) : [];
    return text && name.length <= 200 && text.length <= SUGGEST_PORTFOLIO_CHARS ? { kind: "portfolio", name, text, ...(tasks.length ? { tasks } : {}) } : null;
  }
  if (body.kind === "tidy") {
    // The field's own limit, as the page says it, within the longest field there is.
    const as = body.as as TidyAs;
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const max = typeof body.max === "number" && Number.isFinite(body.max) ? Math.min(SUGGEST_TIDY_CHARS, Math.max(40, Math.round(body.max))) : SUGGEST_TIDY_CHARS;
    return TIDY_AS.includes(as) && text && text.length <= max ? { kind: "tidy", as, text, max } : null;
  }
  if (body.kind === "order") {
    const text = typeof body.text === "string" ? body.text.trim() : "";
    return text && text.length <= SUGGEST_ORDER_CHARS ? { kind: "order", text } : null;
  }
  return null;
}
