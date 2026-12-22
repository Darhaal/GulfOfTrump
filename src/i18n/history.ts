import type { Locale, ScenarioId } from "@/engine/types";
import { contentOf } from "@/i18n/content";

/**
 * A little history for each date, and an explanation of what is new, in every language: what the player reads on the Dates tab, on a
 * date's page and on the screen where a country is picked, and the short cards the chronicle shows the first time an invention,
 * an institution or a phenomenon appears in a game.
 *
 * Static data, never the game master's: each date has a summary of five to eight sentences (what is happening on the day and what is
 * at stake – a card shows its first sentences, the page all of them) and a who-is-who of four to six people and forces; each topic
 * has a name and two or three sentences. The texts are in i18n/history/en.ts, ru.ts and uk.ts, typed by the ids here so each language
 * has every date and every topic; the browser fetches only the language it shows (i18n/content.ts). Every sentence rests on a source
 * listed in docs/research/history-texts/.
 */

/** One line of a date's who-is-who: a person or a force, what they are and what they want. */
export interface WhoLine {
  /** Unique within the date. */
  id: string;
  /** The person's id in public/data/people.json (a portrait and a card there), for the people who are in it. */
  person?: string;
  /** The person has no file in public/portraits: a shadow is drawn, and no missing file is asked for. */
  noPortrait?: true;
  name: string;
  /** What they are: an office, a side, a role. */
  role: string;
  /** What they want on the day, a sentence. */
  wants: string;
}

/** What one date says about itself. */
export interface DateHistory {
  /** Five to eight sentences: what is happening on the day and what is at stake. */
  summary: readonly string[];
  /** Four to six people and forces that matter. */
  who: readonly WhoLine[];
}

/** A topic's name and its two or three sentences. */
export type TopicEntry = readonly [title: string, text: string];

/** What the topic is: an invention (a breakthrough of engine/research.ts), an institution or a phenomenon. */
export type TopicKind = "invention" | "institution" | "phenomenon";

export interface Topic {
  id: string;
  kind: TopicKind;
  /** For an invention: the breakthrough's id in engine/research.ts, whose first appearance in a game shows the card. */
  breakthrough?: string;
}

// The ids stay literal, so `TopicId` is the union of the topics below and each language must hold every one of them.
const invention = <I extends string>(id: I) => ({ id, kind: "invention", breakthrough: id }) as const;
const institution = <I extends string>(id: I) => ({ id, kind: "institution" }) as const;
const phenomenon = <I extends string>(id: I) => ({ id, kind: "phenomenon" }) as const;

/**
 * The topics, in order: the breakthroughs that have a history behind them (the topic's id is the breakthrough's), the institutions
 * and groups the twelve dates meet, and the phenomena. The explainers for what is new come from these, once per game for each.
 */
export const TOPICS = [
  // Military.
  invention("tanks"), invention("radar"), invention("jets"), invention("assault-rifles"), invention("sam"), invention("precision"),
  invention("drones"), invention("armed-drones"), invention("stealth"),
  // Industry and farming.
  invention("electrification"), invention("mass-production"), invention("nuclear-power"), invention("renewables"),
  invention("nitrogen"), invention("green"), invention("gm-crops"),
  // Medicine and science.
  invention("transfusion"), invention("insulin"), invention("antibiotics"), invention("polio"), invention("transplants"),
  invention("antiretrovirals"), invention("mrna"), invention("quantum"), invention("fission"), invention("space-telescopes"),
  invention("quantum-computers"),
  // Communications.
  invention("radio"), invention("television"), invention("computing"), invention("chips"), invention("pc"), invention("mobile"),
  invention("internet"), invention("smartphones"), invention("ai"),
  // Rockets and space.
  invention("liquid-rockets"), invention("rockets"), invention("nuclear"), invention("satellites"), invention("spaceflight"),
  invention("moon"), invention("gps"), invention("reusable"), invention("hypersonic"),
  // Institutions and groups.
  institution("triple-entente"), institution("triple-alliance"), institution("black-hand"), institution("league-of-nations"),
  institution("united-nations"), institution("security-council"), institution("nato"), institution("warsaw-pact"), institution("opec"),
  institution("european-union"), institution("swift"), institution("mujahideen"), institution("taliban"), institution("isil"),
  // Phenomena.
  phenomenon("molotov-ribbentrop"), phenomenon("maginot-line"), phenomenon("blitzkrieg"), phenomenon("appeasement"),
  phenomenon("great-depression"), phenomenon("new-deal"), phenomenon("holodomor"), phenomenon("cold-war"), phenomenon("proxy-war"),
  phenomenon("deterrence"), phenomenon("space-race"), phenomenon("decolonisation"), phenomenon("oil-embargo"),
  phenomenon("iranian-revolution"), phenomenon("perestroika"), phenomenon("sanctions"), phenomenon("bitcoin"),
] as const satisfies readonly Topic[];

export type TopicId = (typeof TOPICS)[number]["id"];

const IDS = new Set<string>(TOPICS.map((t) => t.id));

export const isTopicId = (id: string): id is TopicId => IDS.has(id);

/** Everything the history texts of one language hold, typed by the dates and the topics. */
export interface HistoryTexts {
  dates: Readonly<Record<ScenarioId, DateHistory>>;
  topics: Readonly<Record<TopicId, TopicEntry>>;
}

/** A date's summary and who-is-who in the language. */
export const dateHistory = (id: ScenarioId, locale: Locale): DateHistory => contentOf(locale).history.dates[id];

/** A topic's name and text in the language. */
export const topicText = (id: TopicId, locale: Locale): TopicEntry => contentOf(locale).history.topics[id];

/** The topic an invention opens: the one whose breakthrough it is, if it has a history behind it. */
export function topicOfBreakthrough(breakthrough: string): TopicId | undefined {
  return TOPICS.find((t) => "breakthrough" in t && t.breakthrough === breakthrough)?.id;
}
