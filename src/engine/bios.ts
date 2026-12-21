import { z } from "zod";
import { bioKey } from "./bioRead";
import { namedParty } from "./namedParty";
import { yearOf } from "./calendar";
import { findKnown, samePerson } from "./people";
import { DASHES, en, unfictional } from "./text";
import type { BioNote, GameState, Locale, Official } from "./types";

/**
 * Short biographies of the leader and the ministers: two or three sentences
 * the model writes once per person, in the player's language, about their
 * life up to the game's start date and nothing after it. A person known to
 * history follows their real life; an invented one follows what the game
 * knows of them. Asked for lazily – the leader's when the cabinet opens, a
 * minister's when their tab does – and kept in the save, by person.
 *
 * The model marks what a player may not know as `[[id|words]]`: a glossary
 * term, a history topic, or a note of its own written with the biography (a
 * title and a sentence or two), whose text may mark the next ones – the hints
 * open from each other (components/ui/Term.tsx GlossaryText).
 */

/** A biography as the model writes it: its text with the marks, and its notes, which sanitizeBio weighs one by one. */
export const BioSchema = z.object({ bio: z.string().trim().min(1), notes: z.array(z.unknown()).optional() });

/** The longest biography kept, as it reads (its marks counted by their words): three short sentences. */
export const BIO_CHARS = 420;
/** The most notes a biography keeps. */
export const BIO_NOTES = 3;
/** The longest note title, and the longest note text: one or two short sentences. */
export const NOTE_TITLE_CHARS = 60;
export const NOTE_CHARS = 240;
/** A note's id: kebab-case (`treaty-of-versailles`), as the marks take it (i18n/glossary.ts). */
const NOTE_ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const NOTE_ID_CHARS = 40;

/** The ids a biography may mark besides its own notes: the glossary's terms and the history's topics (i18n, passed in by the route). */
export interface MarkIds {
  terms: readonly string[];
  topics: readonly string[];
}

const NoteDraft = z.object({ id: z.string(), title: z.string(), text: z.string() });

/** `[[id]]` or `[[id|words]]`, read as i18n/glossary.ts reads them (its REF); the engine keeps no glossary of its own. */
const MARK = /\[\[([A-Za-z][A-Za-z0-9-]*)(?:\|([^\]]*))?\]\]/g;

type Part = { text: string; id?: undefined } | { id: string; words?: string };

function partsOf(text: string): Part[] {
  const parts: Part[] = [];
  let at = 0;
  for (const m of text.matchAll(MARK)) {
    if (m.index > at) parts.push({ text: text.slice(at, m.index) });
    parts.push({ id: m[1], words: m[2] });
    at = m.index + m[0].length;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts;
}

const markOf = (p: { id: string; words?: string }) => (p.words ? `[[${p.id}|${p.words}]]` : `[[${p.id}]]`);
/** What a mark reads as: its words, else its id as words. */
const wordsOf = (p: { id: string; words?: string }) => p.words?.trim() || p.id.replaceAll("-", " ");

/** A biography or a note as it reads, its marks taken out: for a prompt (engine/speech.ts) and for counting its length. */
export function plainBio(text: string): string {
  return partsOf(text)
    .map((p) => (p.id === undefined ? p.text : wordsOf(p)))
    .join("");
}

/** One paragraph, short dashes only. */
const oneLine = (text: string) => text.replace(/\s*\n+\s*/g, " ").replaceAll("—", "–").trim();

/**
 * A text cut into its sentences, the marks whole: a sentence ends at . ! ? or … (with a closing quote) before a space or
 * the text's end, never inside a mark. A last piece with no end of its own is dropped when whole sentences come before it.
 */
function sentencesOf(text: string): string[] {
  const parts = partsOf(text);
  const out: string[] = [];
  let open = "";
  parts.forEach((p, i) => {
    if (p.id !== undefined) {
      open += markOf(p);
      return;
    }
    let at = 0;
    for (const m of p.text.matchAll(/[.!?…]+["»”]?(\s+|$)/g)) {
      // The end of a run with a mark right after it is no end of a sentence.
      if (!m[1] && i < parts.length - 1) continue;
      const end = m.index + m[0].length;
      out.push(open + p.text.slice(at, end));
      open = "";
      at = end;
    }
    open += p.text.slice(at);
  });
  if (open.trim() && !out.length) out.push(open);
  return out;
}

/** A text cut to so many sentences and characters as it reads, at the last whole sentence that fits; a first sentence too long is cut at a word, its marks read out. */
function clipText(text: string, sentences: number, chars: number): string {
  const one = oneLine(text);
  let out = "";
  for (const s of sentencesOf(one).slice(0, sentences)) {
    if (plainBio(out + s).trim().length > chars) break;
    out += s;
  }
  out = out.trim();
  if (out) return out;
  const plain = plainBio(one);
  if (plain.length <= chars) return plain;
  const cut = plain.lastIndexOf(" ", chars - 1);
  return `${plain.slice(0, cut > 0 ? cut : chars - 1).trim()}…`;
}

/**
 * A biography cut to one paragraph of three sentences at most and BIO_CHARS at most as it reads, at the last whole
 * sentence that fits, and never calling its person invented (engine/text.ts).
 */
export const clipBio = (text: string): string => clipText(unfictional(text), 3, BIO_CHARS);

/** A note's title: plain, one line, cut at a word. */
function clipTitle(text: string): string {
  const one = plainBio(oneLine(text));
  if (one.length <= NOTE_TITLE_CHARS) return one;
  return one.slice(0, one.lastIndexOf(" ", NOTE_TITLE_CHARS)).trim() || one.slice(0, NOTE_TITLE_CHARS);
}

/** A text's marks kept where they open something – a glossary term, a history topic, one of `notes` – and read out elsewhere; a note's mark without words takes its title. */
function keepMarks(text: string, known: ReadonlySet<string>, notes: ReadonlyMap<string, string>): string {
  return partsOf(text)
    .map((p) => {
      if (p.id === undefined) return p.text;
      const words = p.words?.trim();
      if (notes.has(p.id)) return `[[${p.id}|${words || notes.get(p.id)}]]`;
      if (known.has(p.id)) return words ? `[[${p.id}|${words}]]` : `[[${p.id}]]`;
      return wordsOf(p);
    })
    .join("");
}

/** The notes a biography's marks reach, in order: its own, then those its notes mark, as the hints open from each other. */
function reached(bio: string, texts: ReadonlyMap<string, string>, limit: number): string[] {
  const out: string[] = [];
  const reach = (text: string) => {
    for (const p of partsOf(text)) if (p.id !== undefined && texts.has(p.id) && !out.includes(p.id) && out.length < limit) out.push(p.id);
  };
  reach(bio);
  for (let i = 0; i < out.length; i++) reach(texts.get(out[i])!);
  return out;
}

/**
 * What a model's biography may keep, as a turn's answer goes through sanitizeOutcome: the text clipped, short dashes only,
 * its marks on the glossary's terms, the history's topics and its own notes, any other mark read out as its words; at most
 * BIO_NOTES notes, each with a kebab-case id no term or topic has, a plain title and one or two sentences, and only those a
 * mark reaches from the biography, directly or through another note.
 */
export function sanitizeBio(reply: z.infer<typeof BioSchema>, ids: MarkIds): { bio: string; notes: BioNote[] } {
  const known = new Set([...ids.terms, ...ids.topics]);
  const drafts = new Map<string, { title: string; text: string }>();
  for (const raw of reply.notes ?? []) {
    const note = NoteDraft.safeParse(raw);
    if (!note.success) continue;
    const id = note.data.id.trim();
    const title = clipTitle(note.data.title);
    const text = oneLine(note.data.text);
    if (!NOTE_ID.test(id) || id.length > NOTE_ID_CHARS || known.has(id) || drafts.has(id) || !title || !text) continue;
    drafts.set(id, { title, text });
  }
  const write = (titles: ReadonlyMap<string, string>, texts: ReadonlyMap<string, string>) => {
    const others = (id: string) => new Map([...titles].filter(([k]) => k !== id));
    return {
      bio: clipBio(keepMarks(reply.bio, known, titles)),
      notes: [...titles].map(([id, title]) => ({ id, title, text: clipText(keepMarks(texts.get(id)!, known, others(id)), 2, NOTE_CHARS) })),
    };
  };
  const draftTexts = new Map([...drafts].map(([id, d]) => [id, d.text]));
  const first = write(new Map(reached(oneLine(reply.bio), draftTexts, BIO_NOTES).map((id) => [id, drafts.get(id)!.title])), draftTexts);
  // A mark the clipping cut leaves its note unreached: such notes go, and the marks on them are read out.
  const kept = reached(first.bio, new Map(first.notes.map((n) => [n.id, n.text])), BIO_NOTES);
  if (kept.length === first.notes.length) return first;
  return write(new Map(kept.map((id) => [id, drafts.get(id)!.title])), draftTexts);
}

// Who a biography is about, and reading one kept in a save (engine/bioRead.ts, which a portrait's card reads without zod).
export { bioKey, bioOf, bioNotesOf } from "./bioRead";

/**
 * The game with a person's biography and its notes in a language; written once, so a second answer changes nothing. A
 * minister whose biography names a party of the government owes the post to it, whatever the dice dealt (engine/namedParty.ts).
 */
export function addBio<T extends Pick<GameState, "bios" | "bioNotes" | "date"> & Partial<Pick<GameState, "officials" | "politics">>>(
  state: T,
  name: string,
  locale: Locale,
  text: string,
  notes: readonly BioNote[] = [],
): T {
  const key = bioKey(state, name);
  const bio = clipBio(text);
  if (!bio || state.bios?.[key]?.[locale]) return state;
  const kept = notes.slice(0, BIO_NOTES).map((n) => ({ id: n.id, title: clipTitle(n.title), text: clipText(n.text, 2, NOTE_CHARS) }));
  return settleParty(
    {
      ...state,
      bios: { ...state.bios, [key]: { ...state.bios?.[key], [locale]: bio } },
      ...(kept.length ? { bioNotes: { ...state.bioNotes, [key]: { ...state.bioNotes?.[key], [locale]: kept } } } : {}),
    },
    key,
  );
}

function settleParty<T extends Pick<GameState, "bios" | "date"> & Partial<Pick<GameState, "officials" | "politics">>>(state: T, key: string): T {
  if (!state.officials?.some((o) => o.interests)) return state;
  let changed = false;
  const officials = state.officials.map((o) => {
    if (!o.interests || bioKey(state, o.name) !== key) return o;
    // A biography's marks read as their words: a note's id is no party's name.
    const party = namedParty(state, [o.bio, ...Object.values(state.bios?.[key] ?? {}).map(plainBio)]);
    if (!party || party === o.interests.party) return o;
    changed = true;
    return { ...o, interests: { ...o.interests, party } };
  });
  return changed ? { ...state, officials } : state;
}

const LANGUAGE: Record<Locale, string> = { ru: "Russian", uk: "Ukrainian", en: "English" };

export const BIO_INSTRUCTIONS = (locale: Locale, startDate: string, ids: MarkIds = { terms: [], topics: [] }) => `You write a short biography of one person for Gulf of Trump, an alternate-history grand strategy game whose story begins on ${startDate}.
- Two or three short sentences in ${LANGUAGE[locale]}, plain and factual: where they come from, how they rose, what they are known for so far.
- Their life only up to ${startDate}. Never mention anything after that date: no later offices, deeds, trials, death or how history came to judge them.
- A person known to history: their real life up to that date, with real names, places and years. An invented person: a plausible life that fits the traits, party and career given; invent no famous deeds and no real events they took part in.
- A faction given for them is the game's label for whose side they are on, not a fact of their life: never write that a party, movement or faction backed, nominated or appointed them unless history records it.
- No praise, no judgement, no titles of honour, no lists. ${DASHES}
- Mark up to four things a player may not know – a term, a person, a party, a place, an event – as [[id|words]], the words as they stand in the sentence. Mark nothing that needs no explaining.${ids.terms.length ? `\n  - A term of the game's glossary by its id: ${ids.terms.join(", ")}.` : ""}${ids.topics.length ? `\n  - A topic of the game's history by its id: ${ids.topics.join(", ")}.` : ""}
  - Anything else with a note of your own, at most three: an id in kebab-case that is none of the ids above (sun-tzu, treaty-of-versailles), a title, and one or two short sentences in ${LANGUAGE[locale]} on what it is, as of ${startDate} too. A note's text may mark terms, topics and your other notes the same way; its title is plain.
Answer with ONE JSON object and nothing else:
{ "bio": "string", "notes": [{ "id": "kebab-case", "title": "string", "text": "string" }] }`;

/** Who the biography is about, from what the game knows of them: the leader line, the cabinet and its deputies. */
export function buildBioPrompt(state: GameState, name: string, startDate: string): string {
  const country = state.countries[state.player];
  const known = findKnown(name, yearOf(state.date));
  const official: Official | undefined = [...(state.officials ?? []), ...(state.deputies ?? [])].find((o) => samePerson(o.name, name));
  const lead = country?.rulers?.people.find((p) => samePerson(p.name, name));
  const lines = [
    `COUNTRY: ${country ? en(country.name) : state.player}`,
    `THE GAME BEGINS ON: ${startDate}`,
    `THE PERSON: ${name}${official ? `, ${official.title}` : lead ? `, who leads the country (${country?.leader})` : ""}`,
    known ? `A real person of history, known as ${known.name.en}.` : "Not a figure the record knows: an invented person of this government.",
  ];
  if (official) {
    lines.push(`Traits: ${official.traits.join(", ") || "reserved"}; manner: ${official.manner || "plain"}; competence ${official.competence}/5, loyalty to the leader ${official.loyalty}/5.`);
    if (official.faction) lines.push(`Faction: ${official.faction}.`);
    if (official.interests?.party) lines.push(`Owes the post to: ${official.interests.party}.`);
    if (official.bio) lines.push(`What the game has said of them: ${official.bio}`);
  }
  lines.push("", `Write the biography of ${name}, up to ${startDate}.`);
  return lines.join("\n");
}
