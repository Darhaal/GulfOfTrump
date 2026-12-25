import type { AdviceMessage, AdvisorId } from "./advisors";
import { bioKey, plainBio } from "./bioRead";
import type { Candidate } from "./government";
import { count, mixedWords, MOST, scriptShare, unclear, wrongLanguage } from "./letters";
import type { BioNote, GameState, Locale, Official } from "./types";

/**
 * The texts other requests than a turn's wrote – the cabinet's setup, its candidates, a biography, a minister's or a
 * deputy's answer – each group walked in one place: `each` is given every text the player reads there and gives back
 * the one to stand. Reading them (textsOf) and putting rewritten ones in place are the same walk, by the text itself
 * and not by its number, so an answer that comes after the cabinet has changed lands only on the texts it was for.
 *
 * They are written again as a turn's texts are, by the same request (engine/language.ts). Names are left alone here, and
 * with them a party's idea, a person's faction, a plot's title and who is behind it: they are translated by their own
 * request, beside the game and not in it (engine/givenNames.ts).
 */
export type Each = (text: string) => string;

/** Every text a walk passes, once each, empty ones left out. */
export function textsOf(walk: (each: Each) => unknown): string[] {
  const texts = new Set<string>();
  walk((text) => {
    if (text.trim()) texts.add(text);
    return text;
  });
  return [...texts];
}

/** The game with a walk's texts replaced by those written again; the same game when it holds none of them. */
export function replaced(state: GameState, onto: (state: GameState, each: Each) => GameState, written: ReadonlyMap<string, string>): GameState {
  return textsOf((each) => onto(state, each)).some((text) => written.has(text)) ? onto(state, (text) => written.get(text) ?? text) : state;
}

/** A list keyed by its words on the screen: two that came to read the same are one. */
const once = (texts: readonly string[], each: Each): string[] => [...new Set(texts.map(each))];

/** A person of the government: what they are like and the line the cabinet keeps on them. */
const person = <T extends Pick<Official, "traits" | "bio">>(o: T, each: Each): T => ({ ...o, traits: once(o.traits, each), ...(o.bio ? { bio: each(o.bio) } : {}) });

/** The cabinet's people as its setup wrote them: the ministers and their deputies. How they speak is shown for a deputy only (components/game/MinistryPeople.tsx). */
export function cabinetWith(state: GameState, each: Each): GameState {
  return {
    ...state,
    ...(state.officials ? { officials: state.officials.map((o) => person(o, each)) } : {}),
    ...(state.deputies ? { deputies: state.deputies.map((d) => ({ ...person(d, each), manner: each(d.manner) })) } : {}),
  };
}

/** Whether the cabinet's own texts are told of: the line over it then speaks for the biographies shown in it too (components/game/CabinetPanel.tsx). */
export const cabinetSlips = (state: GameState, locale: Locale): boolean => textsLanguage(textsOf((each) => cabinetWith(state, each)), locale) !== null;

/** The ids a biography's text marks; null when a mark is broken and would read as brackets. */
export const marksOf = (text: string): string[] | null => (/\[\[|\]\]/.test(plainBio(text)) ? null : [...text.matchAll(/\[\[([^\]|]*)/g)].map((m) => m[1]));

/** The notes a biography's marks still open, through one another too: a small model may write it again without some of its marks. */
function openedBy(bio: string, notes: readonly BioNote[]): BioNote[] {
  const opened = new Set(marksOf(bio));
  for (let before = -1; before < opened.size; ) {
    before = opened.size;
    for (const n of notes) if (opened.has(n.id)) for (const id of marksOf(n.text) ?? []) opened.add(id);
  }
  return notes.filter((n) => opened.has(n.id));
}

/** A person's biography in a language, with the notes its marks open; written again, it leaves out those they no longer do. */
export function bioWith(state: GameState, name: string, locale: Locale, each: Each): GameState {
  const key = bioKey(state, name);
  const bio = state.bios?.[key]?.[locale];
  if (!bio) return state;
  const text = each(bio);
  const notes = state.bioNotes?.[key]?.[locale]?.map((n): BioNote => ({ ...n, title: each(n.title), text: each(n.text) }));
  return {
    ...state,
    bios: { ...state.bios, [key]: { ...state.bios?.[key], [locale]: text } },
    ...(notes ? { bioNotes: { ...state.bioNotes, [key]: { ...state.bioNotes?.[key], [locale]: text === bio ? notes : openedBy(text, notes) } } } : {}),
  };
}

/**
 * What the government has already taken from an answer: the orders among its own, the operations it approved. The panels
 * know them there by their words (DraftedOrders.tsx, CabinetPanel.tsx), so those stay as they are: written again, each
 * would be offered a second time.
 */
interface Taken {
  orders: ReadonlySet<string>;
  operations: ReadonlySet<string>;
}
const takenIn = (state: Pick<GameState, "draft" | "standing" | "directives">): Taken => ({
  orders: new Set([...state.draft, ...(state.standing ?? [])]),
  operations: new Set((state.directives ?? []).flatMap((d) => (d.operation ? [d.operation.name] : []))),
});

/** An answer in a conversation: its words, the orders it drafted, the operation and the budget's reason it proposes. */
const message = (m: AdviceMessage, taken: Taken, each: Each): AdviceMessage => ({
  ...m,
  text: each(m.text),
  ...(m.orders ? { orders: once(m.orders, (order) => (taken.orders.has(order) ? order : each(order))) } : {}),
  ...(m.operation && !taken.operations.has(m.operation.name) ? { operation: { ...m.operation, name: each(m.operation.name), target: each(m.operation.target), goal: each(m.operation.goal), means: each(m.operation.means), timing: each(m.operation.timing) } } : {}),
  ...(m.budget?.reason ? { budget: { ...m.budget, reason: each(m.budget.reason) } } : {}),
});

/** What a conversation's last answer says, to be told of its language: the one the player has just been given. */
export function answerTexts(state: GameState, thread: readonly AdviceMessage[]): string[] {
  const last = thread.findLast((m) => m.from === "advisor");
  return last ? textsOf((each) => message(last, takenIn(state), each)) : [];
}

/** A conversation's answers, all of them: another may have come while one was being written again. */
const answers = (state: GameState, thread: readonly AdviceMessage[], each: Each): AdviceMessage[] => {
  const taken = takenIn(state);
  return thread.map((m) => (m.from === "advisor" ? message(m, taken, each) : m));
};

/** A minister's answers. */
export function adviceWith(state: GameState, advisor: AdvisorId, each: Each): GameState {
  const thread = state.advice?.[advisor];
  return thread ? { ...state, advice: { ...state.advice, [advisor]: answers(state, thread, each) } } : state;
}

/** A deputy's answers, in private. */
export function deputyAdviceWith(state: GameState, deputy: string, each: Each): GameState {
  const thread = state.deputyAdvice?.[deputy];
  return thread ? { ...state, deputyAdvice: { ...state.deputyAdvice, [deputy]: answers(state, thread, each) } } : state;
}

/** The candidates for a post, before one is chosen: they are kept by the dialog, not by the game, so no other request translates their factions. */
export const candidatesWith = (candidates: readonly Candidate[], each: Each): Candidate[] =>
  candidates.map((c) => ({ ...person(c, each), background: each(c.background), pros: once(c.pros, each), cons: once(c.cons, each), ...(c.faction ? { faction: each(c.faction) } : {}) }));

/**
 * These texts are short, and one of them alone may be in the other language: a
 * minister's traits, one candidate of five. Each is read by itself, a biography without its marks, and the player is
 * told once this many letters are in another language – fewer may be an ideology the press writes in Latin («MAGA»).
 * Counted with MIN_LETTERS (engine/letters.ts): of the game's own strings of 40 letters or more, one list of product
 * names reads as another language's.
 */
const TOLD_LETTERS = 40;
const LETTER = /[\p{Script=Cyrillic}\p{Script=Latin}]/gu;
/** A text by itself in another language than the game's, however short, its marks read as their words. */
export const inOther = (text: string, locale: Locale): boolean => wrongLanguage(plainBio(text), locale, 1, 1);
export const mixes = (text: string): boolean => mixedWords(plainBio(text)).length > 0;

/** What the player is told of such texts, as turnLanguage tells of a turn's (engine/language.ts): some in another language, some words that mix the scripts, or nothing. */
export function textsLanguage(texts: readonly string[], locale: Locale): "whole" | "words" | null {
  const other = texts.filter((text) => inOther(text, locale));
  if (count(other.map(plainBio).join(" "), LETTER) >= TOLD_LETTERS) return "whole";
  return texts.some(mixes) ? "words" : null;
}

/** The most texts one request writes again: what is left is told of again after it. */
export const MAX_REWRITE = 120;

/** Those of such texts to write again, by an id for the request: as toRewrite takes a turn's, each by itself. */
export function textsToRewrite(texts: readonly string[], locale: Locale): Record<string, string> {
  // One with none of its language's own letters may be Russian or Ukrainian: taken along where others came out in the sister language.
  const sister = texts.some((text) => inOther(text, locale) && (scriptShare(plainBio(text), locale, 1) ?? 0) >= MOST);
  const asked = texts.filter((text) => inOther(text, locale) || mixes(text) || (sister && unclear(plainBio(text), locale)));
  return Object.fromEntries(asked.slice(0, MAX_REWRITE).map((text, i) => [`t${i}`, text]));
}
