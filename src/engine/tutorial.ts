import type { AdvisorId, StandardMinistry } from "./advisors";
import { OfficialsSetupSchema, startOfficials } from "./government";
import { seedInterests } from "./interests";
import { PoliticsSetupSchema, startPolitics } from "./politics";
import { getScenario, TUTORIAL_START } from "./scenarios";
import {
  type BranchChoice,
  DEMO_TURNS,
  FOES,
  FRIENDS,
  LETTER_REPLIES,
  MINISTER_ANSWERS,
  MINISTER_VIEWS,
  NO_SURRENDER,
  nonsenseOrder,
  ORDER_WORDS,
  SCRIPTED_TURNS,
  TUTORIAL_BRANCHES,
  TUTORIAL_OFFICIALS,
  TUTORIAL_POLITICS,
  VERDICTS,
  type OrderKind,
} from "./scenarios/tutorial";
import { RECORDED_TURNS, type RecordedAnswer } from "./scenarios/tutorialRecorded";
import { createGame } from "./setup";
import { localize } from "./localize";
import { seatOf } from "./people";
import { LOCALES, type GameState, type Localized, type Locale, type MapRegion } from "./types";

/**
 * The tutorial (scenarios/2022.ts, `variants.tutorial`): the first morning of
 * the invasion, played as Ukraine, a week a turn, its first turns written in
 * advance so a new player needs no account for them.
 *
 * A written answer is what the model would have sent – a turn's stages, a
 * minister's answer and view, a reply to a letter – in the player's language
 * (scenarios/tutorial.ts). The server streams it in place of the model's
 * (server/llm.ts) and it goes through the same schema and sanitizer, and the
 * client applies it with the same functions: the engine decides what comes of
 * it. Whatever the player orders, each order gets the verdict of its kind
 * (Kyiv, the army, the allies, talks…), and the week's story, news and front
 * are the same: the war does not wait for the player's orders. An order the
 * story would contradict – to pull back, to give up, to refuse talks, to strike
 * Moscow, to resign, or nonsense – gets a verdict that says why the week went
 * as the story tells it.
 */

/** Whether a branching turn has its recorded answers: every choice in every language. */
export const recordedTurn = (turn: number): boolean =>
  (TUTORIAL_BRANCHES[turn - 1] ?? []).length > 0 && TUTORIAL_BRANCHES[turn - 1].every((c) => LOCALES.every((l) => RECORDED_TURNS[`${turn}:${c.id}`]?.[l]));

/** Whether a turn is answered in advance: recorded, or one of the weeks written before the branches. */
const answered = (turn: number): boolean => recordedTurn(turn) || (turn >= 1 && turn <= SCRIPTED_TURNS.length);

/** How many turns are answered in advance, from the first: the recorded branches, else the written weeks; the offline game master or the player's plays the rest. */
export const TUTORIAL_TURNS = (() => {
  let n = 0;
  while (answered(n + 1)) n++;
  return n;
})();

/** A game begun on the tutorial start. */
export const isTutorial = (state: Pick<GameState, "variant">): boolean => state.variant === TUTORIAL_START.variant;

/** Whether the game is still within the written turns: the turn about to be played, and what is asked before it, is answered in advance. */
export function scriptedNow(state: Pick<GameState, "variant" | "turn" | "defeat" | "role">): boolean {
  return isTutorial(state) && state.turn <= TUTORIAL_TURNS && !state.defeat && (state.role?.kind ?? "leader") === "leader";
}

/** Whether a turn already played was a written one, so its ministers' views are written too. */
export const scriptedTurn = (state: Pick<GameState, "variant">, turn: number): boolean => isTutorial(state) && turn >= 1 && turn <= TUTORIAL_TURNS;

/** The demo on the site is over: its turns are played, and the game goes no further (DEMO_TURNS). */
export const demoOver = (state: Pick<GameState, "variant" | "turn">): boolean => isTutorial(state) && state.turn > DEMO_TURNS;

/** The written orders the turn about to be played offers, while the tutorial branches and the player governs; none after. */
export function branchChoices(state: Pick<GameState, "variant" | "turn" | "defeat" | "role">): BranchChoice[] {
  if (!isTutorial(state) || state.defeat || (state.role?.kind ?? "leader") !== "leader") return [];
  return TUTORIAL_BRANCHES[state.turn - 1] ?? [];
}

const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * The choice a turn's orders come to, and the order that chose it: a written
 * order as offered, else the first order whose kind a choice takes (the
 * nearest one), else the turn's first choice.
 */
export function branchOf(turn: number, orders: readonly string[]): { choice: BranchChoice; by: number } | null {
  const choices = TUTORIAL_BRANCHES[turn - 1];
  if (!choices?.length) return null;
  for (const [i, order] of orders.entries()) {
    const written = choices.find((c) => LOCALES.some((l) => sameText(c.order[l], order)));
    if (written) return { choice: written, by: i };
  }
  for (const [i, order] of orders.entries()) {
    const kind = orderKind(order);
    const near = choices.find((c) => c.kinds.includes(kind));
    if (near) return { choice: near, by: i };
  }
  return { choice: choices[0], by: -1 };
}


/** What the tutorial game is called in the list of games. */
const TITLE: Localized = { en: "Tutorial", ru: "Обучение", uk: "Навчання" };

/** The tutorial game as it starts: the date's first morning as Ukraine, with Zelenskyy's cabinet and the Rada already described. */
export function tutorialGame(regions: MapRegion[], now = new Date(), locale: Locale = "en"): GameState {
  const scenario = getScenario(TUTORIAL_START.scenario, TUTORIAL_START.variant);
  const game = createGame(scenario, regions, scenario.player!, now, locale);
  return seedInterests({
    ...game,
    // One seed for every tutorial: its written weeks play the same in every language and every game.
    seed: "tutorial",
    title: TITLE[locale],
    politics: startPolitics(PoliticsSetupSchema.parse(localize(TUTORIAL_POLITICS, locale)), game.date),
    officials: startOfficials(OfficialsSetupSchema.parse(localize(TUTORIAL_OFFICIALS, locale)), game.date, seatOf(game)),
  });
}

/**
 * What an order is about, from its words: nonsense first, then the first kind
 * whose words it has, once the words that say "never give up" are taken out
 * (so "never give up, hold Kyiv" is about Kyiv, and "don't hold Kyiv" is a
 * pull-back, not a defence).
 */
export function orderKind(order: string): OrderKind {
  if (nonsenseOrder(order)) return "nonsense";
  const read = order.replace(NO_SURRENDER, " ");
  return ORDER_WORDS.find(([, words]) => words.test(read))?.[0] ?? "other";
}

/** The written turn for the turn about to be played (the last one past them). */
const turnOf = (state: Pick<GameState, "turn">) => SCRIPTED_TURNS[Math.min(Math.max(state.turn, 1), SCRIPTED_TURNS.length) - 1];

/** A verdict on every order, by its kind: the same order gets the same verdict, whoever wrote it. */
function verdicts(state: Pick<GameState, "turn">, orders: string[], locale: Locale) {
  const week = Math.max(state.turn, 1) - 1;
  return orders.map((order, i) => {
    const { result, note } = VERDICTS[orderKind(order)];
    return { n: i + 1, result: Array.isArray(result) ? result[Math.min(week, result.length - 1)] : result, note: (Array.isArray(note) ? note[Math.min(week, note.length - 1)] : note)[locale] };
  });
}

/** The written weeks keep their answers by the three parts a turn had before its stages by meaning (engine/stages.ts kindOf). */
export type WrittenPart = "story" | "world" | "home";

/**
 * A branching turn's recorded answer to one stage, for the choice the orders
 * come to: the model's own JSON, the story's verdicts aside – the order that
 * chose keeps the recorded one, the rest get their kind's.
 */
function recordedStage(state: GameState, stage: WrittenPart, orders: string[], locale: Locale): Record<string, unknown> | null {
  if (!recordedTurn(state.turn)) return null;
  const branch = branchOf(state.turn, orders);
  const answer: RecordedAnswer | undefined = branch ? RECORDED_TURNS[`${state.turn}:${branch.choice.id}`]?.[locale] : undefined;
  if (!branch || !answer) return null;
  if (stage !== "story") return answer[stage];
  const own = Array.isArray(answer.story.orders) ? (answer.story.orders[0] as Record<string, unknown> | undefined) : undefined;
  const kinds = verdicts(state, orders, locale);
  return { ...answer.story, orders: kinds.map((v, i) => (i === branch.by && own ? { ...own, n: v.n } : v)) };
}

/**
 * The written answer to one stage of a turn, as the model would write it: the
 * story and the verdicts; the world's news, the front, the people and the
 * sanctions; the economies. The fronts it names it moves; the engine moves the rest.
 * A branching turn with its recorded answers plays from them instead.
 */
export function scriptedStage(state: GameState, stage: WrittenPart, orders: string[], locale: Locale): Record<string, unknown> {
  return recordedStage(state, stage, orders, locale) ?? writtenStage(state, stage, orders, locale);
}

/** The written weeks' answer, which a turn plays when it has no recorded one; the tests read it on its own. */
export function writtenStage(state: GameState, stage: WrittenPart, orders: string[], locale: Locale): Record<string, unknown> {
  const turn = turnOf(state);
  if (stage === "story") return { headline: turn.headline[locale], narrative: turn.narrative[locale], orders: verdicts(state, orders, locale) };
  if (stage === "world") {
    const scenario = getScenario(TUTORIAL_START.scenario, TUTORIAL_START.variant);
    return {
      events: turn.events.map((e) => ({ title: e.title[locale], body: e.body[locale], kind: e.kind, countries: e.countries.filter((c) => state.countries[c]) })),
      // Russia's share of each province on the fronts, with the towns it holds: those it held at the start and those taken since.
      transfers: turn.fronts
        .filter((f) => state.regions[f.region])
        .map((f) => ({ region: f.region, to: "russia", mode: "contest", share: f.share, towns: [...new Set([...(scenario.provinceTaken?.[f.region] ?? []), ...(f.towns ?? [])])] })),
      population: [{ country: state.player, deaths: turn.people.deaths, refugees: turn.people.refugees, cause: turn.people.cause[locale] }],
      sanctions: turn.sanctions.filter((s) => state.countries[s.by]).map((s) => ({ by: s.by, against: "russia", scope: s.scope })),
    };
  }
  return { economy: turn.economy.filter((e) => state.countries[e.country]) };
}

/** A minister's written answer, to whatever was asked: the view from their portfolio, and the orders they drafted. */
export function scriptedAdvice(advisor: AdvisorId, locale: Locale): Record<string, unknown> {
  // The head of a space programme answers as the science minister would, a ministry the player created as the chief of staff.
  const { answer, orders } = MINISTER_ANSWERS[(advisor === "space" ? "science" : advisor) as StandardMinistry] ?? MINISTER_ANSWERS.chief;
  return { answer: answer[locale], ...(orders ? { orders: orders.map((o) => o[locale]) } : {}) };
}

/** A minister's written view of a written turn. */
export function scriptedView(ministry: AdvisorId, locale: Locale): Record<string, unknown> {
  return { report: (MINISTER_VIEWS[(ministry === "space" ? "science" : ministry) as StandardMinistry] ?? MINISTER_VIEWS.chief)[locale], stance: "loyal" };
}

/** Who writes back to a letter, and how: Poland, the West, Moscow, its friends, or the rest. */
export function letterSide(state: Pick<GameState, "player" | "wars" | "alliances">, target: string): keyof typeof LETTER_REPLIES {
  if (target === "poland") return "poland";
  if (target === "russia") return "russia";
  const atWar = state.wars.some((w) => (w.attackers.includes(target) && w.defenders.includes(state.player)) || (w.defenders.includes(target) && w.attackers.includes(state.player)));
  if (atWar || FOES.includes(target)) return "foe";
  const western = state.alliances.some((a) => (a.id === "nato" || a.id === "eu") && a.members.includes(target));
  return western || FRIENDS.includes(target) ? "friend" : "neutral";
}

/** The written reply to a letter. */
export function scriptedLetter(state: Pick<GameState, "player" | "wars" | "alliances">, target: string, locale: Locale): Record<string, unknown> {
  const { reply, stance, summary } = LETTER_REPLIES[letterSide(state, target)];
  return { reply: reply[locale], stance, summary };
}
