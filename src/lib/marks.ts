import type { ChronicleEntry, Gender, Locale, ScenarioId } from "@/engine/types";
import type { TermId } from "@/i18n/glossary";
import { dateHistory, topicOfBreakthrough, type TopicId } from "@/i18n/history";
import { GLOSSARY_TWINS, TERM_FORMS, TOPIC_FORMS } from "@/i18n/marks";

/**
 * Names and terms marked in the game master's text (docs/history-teaching-plan.md): the chronicle, the news and the
 * ministers' words. A mark opens a short card, and every card is static data – a glossary term, a topic of the
 * history, a person of the date's who-is-who or one of a country's rulers. The text only says where a card goes:
 * a word nothing here knows is left as it is, so the model's text never makes a card of its own.
 *
 * And the "new" cards: the first time an invention, an institution or a phenomenon comes up in a game, the
 * chronicle explains it once (`newTopics`).
 */

/** What a mark opens. */
export type Mark =
  | { kind: "term"; id: TermId }
  | { kind: "topic"; id: TopicId }
  | { kind: "person"; id: string; name: string; role: string; wants?: string; portrait?: string; gender?: Gender };

/** A text cut into plain runs and marked names, in order. */
export type MarkedPart = { text: string; mark?: Mark };

/** Something a text may name: what its mark opens and the forms it goes by (i18n/marks.ts says how a form reads). */
export interface Candidate {
  mark: Mark;
  forms: readonly string[];
}

/** Ids of marks, the same for the same thing: a text marks each once. */
const markKey = (mark: Mark): string => (mark.kind === "person" ? `person:${mark.id}` : `${mark.kind}:${mark.id}`);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Letters the stems of Russian and Ukrainian names drop before their endings: "Зеленский" is "Зеленск-ого". */
const NAME_ENDING = /[аяоеёиыуюйьіїє]{1,2}$/;
const CAPITALS = /^[\p{Lu}\d]{2,}$/u;
const ROMAN = /^[IVXL]+$/;

/** A word of a form as a pattern; `name`: a person's name, matched as written, its stem declined in Russian and Ukrainian. */
function wordPattern(word: string, locale: Locale, name: boolean): string {
  if (name) {
    const stem = locale !== "en" && word.length > 4 && /\p{L}$/u.test(word) ? word.replace(NAME_ENDING, "") : word;
    return stem.length >= 3 && stem !== word ? `${escape(stem)}\\p{L}{0,4}` : locale === "en" ? escape(word) : `${escape(word)}\\p{L}{0,3}`;
  }
  const exact = word.startsWith("!");
  const bare = word.replace(/^!/, "");
  // A stem's `~` may stand before a closing quote: "«Нов~ курс~»".
  const body = (s: string) => s.split("~").map(escape).join("\\p{L}{0,4}");
  if (exact || CAPITALS.test(bare.replace(/~/g, "")) || !/^\p{L}/u.test(bare)) return body(bare);
  const first = bare.charAt(0);
  const other = first === first.toLowerCase() ? first.toUpperCase() : first.toLowerCase();
  return `[${escape(first)}${escape(other)}]${body(bare.slice(1))}`;
}

const formPattern = (form: string, locale: Locale, name: boolean) =>
  form
    .trim()
    .split(/\s+/)
    .map((w) => wordPattern(w, locale, name))
    .join("[\\s\\u00a0]+");

/** What finds the candidates in a text. */
export interface Marker {
  /** The text in runs, each candidate marked where it is first named; `seen` carries the marks already made across texts read together (a story's paragraphs). */
  parts(text: string, seen?: Set<string>): MarkedPart[];
  /** The marks a text names, by key. */
  find(text: string): Mark[];
}

/** A marker for these candidates. Longer forms win where two start at the same place ("UN Security Council" over "UN"). */
export function compileMarker(candidates: readonly Candidate[], locale: Locale, names = new Set<Candidate>()): Marker {
  const alternatives: { pattern: string; length: number; mark: Mark }[] = [];
  for (const c of candidates) for (const form of c.forms) if (form.trim()) alternatives.push({ pattern: formPattern(form, locale, names.has(c)), length: form.length, mark: c.mark });
  alternatives.sort((a, b) => b.length - a.length);
  const marks = alternatives.map((a) => a.mark);
  const re = alternatives.length ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${alternatives.map((a) => `(${a.pattern})`).join("|")})(?![\\p{L}\\p{N}])`, "gu") : null;
  const scan = (text: string, each: (at: number, words: string, mark: Mark) => void) => {
    if (!re) return;
    for (const m of text.matchAll(re)) {
      const i = m.findIndex((g, n) => n > 0 && g !== undefined);
      if (i > 0) each(m.index, m[0], marks[i - 1]);
    }
  };
  return {
    parts(text, seen = new Set()) {
      const out: MarkedPart[] = [];
      let at = 0;
      scan(text, (index, words, mark) => {
        const key = markKey(mark);
        if (seen.has(key)) return;
        seen.add(key);
        if (index > at) out.push({ text: text.slice(at, index) });
        out.push({ text: words, mark });
        at = index + words.length;
      });
      if (at < text.length) out.push({ text: text.slice(at) });
      return out;
    },
    find(text) {
      const found = new Map<string, Mark>();
      scan(text, (_, __, mark) => void found.set(markKey(mark), mark));
      return [...found.values()];
    },
  };
}

/** A person's name as a text names them: quotes and brackets taken out, a nickname in quotes kept as a form of its own. */
function nameForms(name: string): { full: string; extra: string[] } {
  const extra: string[] = [];
  const full = name
    .replace(/[“"«]([^”"»]+)[”"»]/g, (_, nick: string) => {
      if (nick.trim().length >= 4) extra.push(nick.trim());
      return " ";
    })
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return { full, extra };
}

/** The last word of a name that a text could call them by alone: "Princip", "Hindenburg"; never a numeral or a short particle. */
function surnameOf(full: string): string | undefined {
  const words = full.split(" ");
  if (words.length < 2) return undefined;
  const last = words.at(-1)!;
  return last.length >= 4 && !ROMAN.test(last) && /^\p{Lu}/u.test(last) ? last : undefined;
}

/** A ruler of the game, as the interface names them. */
export interface RulerName {
  id: string;
  name: string;
  /** Where they rule, as their card says it. */
  role: string;
  portrait?: string;
  gender?: Gender;
}

/**
 * Everything the game's texts may mark: the date's who-is-who, the countries' rulers, the history's institutions and
 * phenomena, and the glossary's terms that a story can name. A surname two people share marks neither of them.
 */
export function gameCandidates(scenarioId: ScenarioId, locale: Locale, rulers: readonly RulerName[]): { candidates: Candidate[]; names: Set<Candidate> } {
  const people: { mark: Extract<Mark, { kind: "person" }>; full: string; extra: string[]; surname?: string }[] = [];
  const ids = new Set<string>();
  for (const w of dateHistory(scenarioId, locale)?.who ?? []) {
    const { full, extra } = nameForms(w.name);
    const id = w.person ?? w.id;
    ids.add(id);
    people.push({ mark: { kind: "person", id, name: w.name, role: w.role, wants: w.wants, portrait: w.noPortrait ? undefined : w.person }, full, extra, surname: w.person ? surnameOf(full) : undefined });
  }
  // One person met twice – a minister who is also among the rulers, a ruler of the who-is-who – keeps the first card.
  const fulls = new Set(people.map((p) => p.full));
  for (const r of rulers) {
    const { full, extra } = nameForms(r.name);
    if (ids.has(r.id) || fulls.has(full)) continue;
    ids.add(r.id);
    fulls.add(full);
    people.push({ mark: { kind: "person", id: r.id, name: r.name, role: r.role, portrait: r.portrait, gender: r.gender }, full, extra, surname: surnameOf(full) });
  }
  const surnames = new Map<string, number>();
  for (const p of people) if (p.surname) surnames.set(p.surname, (surnames.get(p.surname) ?? 0) + 1);
  const names = new Set<Candidate>();
  const candidates: Candidate[] = people.map((p) => {
    const c: Candidate = { mark: p.mark, forms: [p.full, ...p.extra, ...(p.surname && surnames.get(p.surname) === 1 ? [p.surname] : [])] };
    names.add(c);
    return c;
  });
  for (const [id, forms] of Object.entries(TOPIC_FORMS) as [TopicId, (typeof TOPIC_FORMS)[TopicId]][]) {
    if (forms && !GLOSSARY_TWINS[id]) candidates.push({ mark: { kind: "topic", id }, forms: forms[locale] });
  }
  for (const [id, forms] of Object.entries(TERM_FORMS) as [TermId, (typeof TERM_FORMS)[TermId]][]) if (forms) candidates.push({ mark: { kind: "term", id }, forms: forms[locale] });
  return { candidates, names };
}

/** Markers already compiled, by what they were built from: a chronicle of fifty turns asks for the same one fifty times. */
const markers = new Map<string, Marker>();

/** The marker for a game's texts, compiled once for the same date, language and rulers. */
export function gameMarker(scenarioId: ScenarioId, locale: Locale, rulers: readonly RulerName[]): Marker {
  // The browser may ask before the language's history texts have come: the who-is-who's size keeps that marker apart.
  const key = `${scenarioId}|${locale}|${dateHistory(scenarioId, locale)?.who.length ?? 0}|${rulers.map((r) => `${r.id}:${r.name}:${r.role}`).join(",")}`;
  let marker = markers.get(key);
  if (!marker) {
    const { candidates, names } = gameCandidates(scenarioId, locale, rulers);
    marker = compileMarker(candidates, locale, names);
    if (markers.size > 8) markers.clear();
    markers.set(key, marker);
  }
  return marker;
}

/** How many "new" cards one turn shows at most; the rest wait for the turns after. */
export const NEW_PER_TURN = 2;

const topicMarkers = new Map<Locale, Marker>();
/** The marker of the institutions and phenomena alone, the twins of the glossary too. */
function topicMarker(locale: Locale): Marker {
  let marker = topicMarkers.get(locale);
  if (!marker) {
    const candidates: Candidate[] = [];
    for (const [id, forms] of Object.entries(TOPIC_FORMS) as [TopicId, (typeof TOPIC_FORMS)[TopicId]][]) if (forms) candidates.push({ mark: { kind: "topic", id }, forms: forms[locale] });
    marker = compileMarker(candidates, locale);
    topicMarkers.set(locale, marker);
  }
  return marker;
}

/** What a turn told: its story, its news and its ministers' words. */
const toldIn = (entry: ChronicleEntry) => [entry.headline, entry.narrative, ...entry.events.flatMap((e) => [e.title, e.body]), ...(entry.reports ?? []).map((r) => r.text)].join("\n");

/** The topics a turn brings up: the breakthroughs made in it (the world's first, the player's own), then those its texts name. */
function topicsOf(entry: ChronicleEntry, locale: Locale): TopicId[] {
  const found: TopicId[] = [];
  const add = (id: TopicId | undefined) => id && !found.includes(id) && found.push(id);
  for (const c of entry.applied ?? []) {
    if (c.kind === "invention") add(topicOfBreakthrough(c.id));
    else if (c.kind === "research" && c.change === "done") add(topicOfBreakthrough(c.project));
  }
  for (const m of topicMarker(locale).find(toldIn(entry))) if (m.kind === "topic") add(m.id);
  return found;
}

const computed = new WeakMap<readonly ChronicleEntry[], { locale: Locale; cards: Map<ChronicleEntry, TopicId[]> }>();

/**
 * The "new" cards of a game, by the turn that shows them: each topic once, on the first turn that brings it up, at most
 * NEW_PER_TURN a turn – a topic past that waits for the next turn with room. Read from the chronicle alone, so the
 * same game always shows the same cards on the same turns, after a reload too.
 */
export function newTopics(chronicle: readonly ChronicleEntry[], locale: Locale): Map<ChronicleEntry, TopicId[]> {
  const cached = computed.get(chronicle);
  if (cached?.locale === locale) return cached.cards;
  const cards = new Map<ChronicleEntry, TopicId[]>();
  const seen = new Set<TopicId>();
  const waiting: TopicId[] = [];
  for (const entry of chronicle) {
    for (const id of topicsOf(entry, locale)) {
      if (seen.has(id)) continue;
      seen.add(id);
      waiting.push(id);
    }
    if (waiting.length) cards.set(entry, waiting.splice(0, NEW_PER_TURN));
  }
  computed.set(chronicle, { locale, cards });
  return cards;
}
