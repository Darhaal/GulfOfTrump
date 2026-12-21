import type { Locale } from "@/engine/types";
import { contentOf } from "@/i18n/content";

/**
 * The game's terms, explained in a sentence or three, in every language: the
 * hints a highlighted word opens (components/ui/Term.tsx). A text may mark
 * other terms as `[[id]]`, shown as the term's own name, or `[[id|words]]`,
 * shown as those words (a case form, a plural), each opening that term's
 * hint in turn. Interface strings in messages.ts may mark terms the same way
 * where they are drawn through GlossaryText.
 *
 * The texts say what the engine does (src/engine, docs/world.md), no more:
 * a term whose rule changes changes here too.
 */

/** A term's name and its explanation. */
export type Entry = readonly [title: string, text: string];

/**
 * The terms, in order. Their names and texts are in i18n/glossary/en.ts, ru.ts and uk.ts, typed by these ids so each
 * language has every term; the browser fetches only the language it shows (i18n/content.ts).
 */
export const TERM_IDS = ["gdp", "growth", "budget", "revenue", "armyBudget", "industryBudget", "socialBudget", "otherBudget", "deficit", "debt", "interest", "reserves", "inflation", "unemployment", "provision", "food", "energy", "goods", "housing", "medicine", "warFooting", "mobilisation", "readiness", "reach", "will", "weariness", "resistance", "airCommand", "seaCommand", "blockade", "landing", "theatre", "front", "contested", "sanctions", "pledge", "bloc", "securityCouncil", "veto", "unitingForPeace", "support", "stability", "unrest", "plots", "factions", "loyalty", "research", "strata", "turn", "order", "standingOrder", "gameMaster", "chronicle", "timelapse", "cabinet", "minister", "directive", "operation", "parliament", "estimate", "contract", "summit", "opposition", "historicalMode", "freeMode"] as const;

export type TermId = (typeof TERM_IDS)[number];

const IDS = new Set<string>(TERM_IDS);

export const isTermId = (id: string): id is TermId => IDS.has(id);

/** A term's name and explanation in the language, falling back to English. */
export function glossary(id: TermId, locale: Locale): { title: string; text: string } {
  const [title, text] = contentOf(locale).glossary[id] ?? contentOf("en").glossary[id] ?? [id, ""];
  return { title, text };
}

/** `[[id]]` or `[[id|words]]`: a glossary term's id, a history topic's (`nato`) or a note's (`luftwaffe`, `sun-tzu`; i18n/notes.ts). */
const REF = /\[\[([A-Za-z][A-Za-z0-9-]*)(?:\|([^\]]*))?\]\]/g;

/** A text cut into plain runs and marked terms, in order. */
export type TermPart = { text: string; id?: undefined } | { id: string; text?: string };

export function termParts(text: string): TermPart[] {
  const parts: TermPart[] = [];
  let at = 0;
  for (const m of text.matchAll(REF)) {
    if (m.index > at) parts.push({ text: text.slice(at, m.index) });
    parts.push({ id: m[1], text: m[2] });
    at = m.index + m[0].length;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts;
}

/** The ids a text marks. */
export const termRefs = (text: string): string[] => termParts(text).flatMap((p) => (p.id ? [p.id] : []));

/** The text as it reads, the marks taken out: where it cannot be drawn with its terms (a `title`, an aria label). */
export function plainTerms(text: string, locale: Locale): string {
  return termParts(text)
    .map((p) => (p.id === undefined ? p.text : (p.text ?? (isTermId(p.id) ? inlineTitle(glossary(p.id, locale).title) : p.id))))
    .join("");
}

/** A term's name inside a sentence: "growth", but "GDP" and "UN Security Council" as they are. */
export function inlineTitle(title: string): string {
  const second = title.charAt(1);
  return second && second !== second.toLowerCase() ? title : title.charAt(0).toLowerCase() + title.slice(1);
}
