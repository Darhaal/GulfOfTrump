import { forNew, type AdvisorId } from "./advisors";
import { daysBetween } from "./calendar";
import { balance } from "./economy";
import { ministryOf } from "./figures";
import { estimate, estimateRate, spread, type Estimate } from "./fog";
import type { LAWS } from "./laws";
import { regimeNow } from "./role";
import type { Economy, GameState, RegimeKind, RepressionMeasure } from "./types";
import { round1 } from "./num";

/**
 * What the player knows of their own country. The leader sees the true
 * figures. A role that does not govern sees only what it would know: a
 * minister their own ministry's figures exactly and the rest roughly, as the
 * cabinet's papers put them; a general the army exactly and the rest
 * roughly; the opposition only what the government publishes – its official
 * figures, dressed up as far as the kind of rule and the press law let it,
 * and kept secret where it can – and what is whispered, the rumours, as
 * near the truth as the movement's press and friends inside get it. The
 * estimates are fog of war's (engine/fog.ts); the engine and the game
 * master keep the truth.
 */

export const HOME_FIGURES = ["gdp", "growth", "inflation", "unemployment", "debt", "reserves", "balance", "troops", "unrest"] as const;
export type HomeFigure = (typeof HOME_FIGURES)[number];

/** How the player has a figure: the truth (the leader), exactly (their own field), the published figure, an estimate, or not at all. */
export type Sight = "true" | "exact" | "official" | "estimated" | "secret";

export interface Seen {
  sight: Sight;
  /** The figure as the player has it; missing for a secret. */
  value?: number;
  /** The range the truth lies in, for an estimate. */
  low?: number;
  high?: number;
  /** What is whispered, where the government dresses its figures up: the truth lies in its range. */
  rumour?: Estimate;
}

export type HomeView = Record<HomeFigure, Seen>;

type PressLaw = (typeof LAWS)["press"][number];

/** How far each kind of rule dresses up its own figures, 0–1, where the press lets it. */
const REGIME_LIE: Record<RegimeKind, number> = { democracy: 0.2, limited: 0.5, party: 1, autocracy: 0.85, military: 0.8 };
/** How much the press law lets a government get away with, 0–1: a free press checks every figure. */
const PRESS_LIE: Record<PressLaw, number> = { free: 0, restricted: 0.4, censored: 0.8, state: 1 };
/** The press a kind of rule keeps when its laws are not described yet. */
const USUAL_PRESS: Record<RegimeKind, PressLaw> = { democracy: "free", limited: "restricted", party: "state", autocracy: "censored", military: "censored" };

/** From this much dressing up the government keeps its reserves secret; from this, the army's strength. */
export const RESERVES_SECRET = 0.5;
export const TROOPS_SECRET = 0.4;

/** How far the government dresses up the figures it publishes, 0 (the truth, under a free press) to 1 (a one-party state with a state press). */
export function dressing(state: Pick<GameState, "politics" | "scenarioId" | "player" | "defeat">): number {
  const regime = regimeNow(state);
  const press = (state.politics?.laws?.press as PressLaw | undefined) ?? USUAL_PRESS[regime];
  return Math.round(REGIME_LIE[regime] * (PRESS_LIE[press] ?? 0.5) * 100) / 100;
}

/**
 * The secret report lies too (PM, 30 November 2026): the ministers and generals who write it to their own leader dress
 * it up the more, the more dangerous bad news is to bring. [est.] from the cases: the commander of the Western Front,
 * Pavlov, was relieved, tried and shot within a month of the invasion of June 1941, and the front's reports to Moscow
 * ran days behind its collapse (en.wikipedia, Dmitry Pavlov (general)); after the Lushan conference of 1959 the
 * campaign against "rightists" made every level of the party inflate the harvest further as it fell (en.wikipedia, Great
 * Leap Forward); Saddam Hussein's strategy of 2003 rested on what his officials dared tell him (Woods, Lacey and Murray,
 * "Saddam's Delusions", Foreign Affairs, May/June 2006). Where the press is free and no one is punished for a bad
 * figure, the report is near the truth; under terror it is as dressed as the figures a state press prints.
 *
 * Three things make bad news dangerous: the security organs' power (`repressions.power`, 0–100), which every case and
 * campaign feeds; the ministers and generals punished in the last two years, each the more the harsher its sentence;
 * and ministers of doubtful loyalty, who hide their failures to keep their posts. The kind of rule bounds it all, on
 * the published figures' scale (REGIME_LIE).
 */
/** [est.] What one punished minister or general weighs in the others' caution: three shot weigh as much as organs at three quarters of their power. */
const CASE_FEAR: Record<RepressionMeasure, number> = { exile: 0.1, arrest: 0.15, trial: 0.2, execution: 0.35, kill: 0.35 };
/** How long a punished minister or general keeps the others careful. [est.]: a purge's chill outlasts it by a year or two. */
const CASE_DAYS = 730;
/** A cabinet as loyal as this, on the 1–5 scale, hides nothing for its own sake; one of the least loyal hides as much as fear makes it. */
const LOYAL = 4;
const DISLOYAL_SHARE = 0.5;

/**
 * How far the ministers dress up the secret report to their own leader, 0–1 on dressing's scale (officialFigure takes
 * it). `key` names the figure: a general's punishment makes the army's figures lie (Pavlov's front), a minister's every
 * figure; without it, all the report's figures together.
 */
export function secretDressing(state: Pick<GameState, "politics" | "scenarioId" | "player" | "defeat" | "date" | "officials" | "repressions">, key?: HomeFigure): number {
  const organs = Math.min(1, Math.max(0, (state.repressions?.power ?? 0) / 100));
  let spared = 1;
  for (const c of state.repressions?.cases ?? []) {
    if (c.result !== "done" || (c.target !== "official" && c.target !== "general")) continue;
    if (key && key !== "troops" && c.target === "general") continue;
    const days = daysBetween(c.date, state.date);
    if (days < 0 || days > CASE_DAYS) continue;
    spared *= 1 - CASE_FEAR[c.measure];
  }
  const fear = 1 - (1 - organs) * spared;
  const people = state.officials ?? [];
  const loyalty = people.length ? people.reduce((s, o) => s + o.loyalty, 0) / people.length : LOYAL;
  const disloyal = Math.min(1, Math.max(0, (LOYAL - loyalty) / (LOYAL - 1)));
  const dressed = 1 - (1 - fear) * (1 - DISLOYAL_SHARE * disloyal);
  return Math.round(REGIME_LIE[regimeNow(state)] * dressed * 100) / 100;
}

/** Three significant figures. */
const sig3 = (n: number) => (n === 0 || !Number.isFinite(n) ? 0 : Number(n.toPrecision(3)));

/** The true figures, as the engine keeps them; unrest is missing until the politics are described. */
export function trueFigures(state: Pick<GameState, "countries" | "player" | "politics">): Partial<Record<HomeFigure, number>> {
  const e = state.countries[state.player]?.economy;
  const out: Partial<Record<HomeFigure, number>> = {};
  if (e) Object.assign(out, { gdp: e.gdp, growth: e.growth, inflation: e.inflation, unemployment: e.unemployment, debt: e.debt, reserves: e.reserves, balance: balance(e), troops: e.troops });
  if (state.politics) out.unrest = state.politics.unrest;
  return out;
}

/**
 * A figure as the government publishes it, dressed up by `d`: more output
 * and growth (a slump hidden most), less inflation, joblessness, debt,
 * deficit and unrest; the reserves and the army kept secret where the
 * government can. Missing when it is not published. Under a free press, the truth.
 */
export function officialFigure(key: HomeFigure, truth: number, d: number): number | undefined {
  if (d <= 0) return truth;
  switch (key) {
    case "gdp":
      return sig3(truth * (1 + 0.15 * d));
    case "growth":
      return round1(truth + d * (2 + Math.max(0, -truth) * 0.8));
    case "inflation":
      return round1(truth > 0 ? truth * (1 - 0.6 * d) : truth);
    case "unemployment":
      return round1(truth * (1 - 0.9 * d));
    case "debt":
      return sig3(truth * (1 - 0.35 * d));
    case "reserves":
      return d >= RESERVES_SECRET ? undefined : sig3(truth);
    case "balance":
      return sig3(truth < 0 ? truth * (1 - 0.7 * d) : truth);
    case "troops":
      return d >= TROOPS_SECRET ? undefined : Math.round(truth);
    case "unrest":
      return Math.round(truth * (1 - 0.8 * d));
  }
}

/**
 * The paper strength of an army against its real one at the most dressing up [est.]: up to 30% of Uganda's army were
 * ghost soldiers in a study of 2006, so its rolls ran some 1.4 times its men; Iraq's prime minister found 50,000 on his
 * army's payroll in November 2014, after Mosul fell to a far smaller force than the garrison on paper
 * (en.wikipedia.org/wiki/Ghost_soldiers).
 */
const TROOPS_PAPER = 0.4;

/**
 * A figure in the secret report to the leader (Petr's report reads it with secretDressing): dressed up by `d` as the
 * published one is, but never kept secret – the leader is told the army and the reserves. The army is told at its paper
 * strength (TROOPS_PAPER); the reserves as the central bank books them, with no case yet to size a lie.
 */
export function secretFigure(key: HomeFigure, truth: number, d: number): number {
  if (d <= 0) return truth;
  if (key === "troops") return Math.round(truth * (1 + TROOPS_PAPER * d));
  if (key === "reserves") return sig3(truth);
  return officialFigure(key, truth, d) ?? truth;
}

/** A minister's own figures, known exactly: the ministry keeps them. */
export const MINISTRY_FIGURES: Record<AdvisorId, readonly HomeFigure[]> = {
  chief: [],
  foreign: [],
  interior: ["unrest"],
  military: ["troops"],
  intelligence: ["unrest"],
  finance: ["gdp", "growth", "inflation", "debt", "reserves", "balance"],
  industry: ["gdp", "growth", "unemployment"],
  science: [],
  space: [],
  ...forNew([] as readonly HomeFigure[]),
};

/** How well a post inside the government knows the figures beyond its own field: the leader's office reads the leader's papers; a general knows little of the economy and the army well. */
const INSIDE_SIGHT = 70;
const CHIEF_SIGHT = 85;
const GENERAL_SIGHT = 55;
const GENERAL_ARMY_SIGHT = 85;

/** How well a minister or a general knows a figure beyond their own field, 0–100. */
export function insideSight(role: GameState["role"], key: HomeFigure): number {
  if (role?.kind === "general") return key === "troops" ? GENERAL_ARMY_SIGHT : GENERAL_SIGHT;
  return role?.kind === "minister" && role.post === "chief" ? CHIEF_SIGHT : INSIDE_SIGHT;
}

/** The figures a role knows exactly. */
export function exactFigures(role: GameState["role"]): readonly HomeFigure[] {
  if (!role || role.kind === "leader") return HOME_FIGURES;
  if (role.kind === "general") return role.command?.scope === "forces" ? ["troops"] : [];
  if (role.kind === "minister") {
    const ministry = role.post ? ministryOf(role.post) : undefined;
    return ministry ? MINISTRY_FIGURES[ministry] : [];
  }
  return [];
}

/** How near the truth the rumours an opposition hears come, 0–100: its press and its friends inside; less from abroad. */
export function rumourScore(state: Pick<GameState, "role">): number {
  const m = state.role?.movement;
  const score = 30 + (m ? m.press / 5 + m.insiders / 3 : 0) - (m?.kind === "exile" ? 5 : 0);
  return Math.round(Math.max(10, Math.min(75, score)));
}

type ViewState = Pick<GameState, "role" | "countries" | "player" | "politics" | "scenarioId" | "defeat" | "seed" | "id" | "turn">;

/** An estimate of a figure around the truth with this knowledge score, as fog of war makes it. */
function guess(key: HomeFigure, truth: number, score: number, state: ViewState, gdp: number, tag: string): Estimate {
  const k = `home:${tag}:${key}`;
  switch (key) {
    case "gdp":
    case "debt":
    case "reserves":
    case "troops":
      return estimate(truth, score, state, k);
    case "growth":
      return estimateRate(truth, score, 6, state, k);
    case "inflation":
      return estimateRate(truth, score, Math.max(6, Math.abs(truth)), state, k);
    case "unemployment":
      return estimateRate(truth, score, 6, state, k, [0, 100]);
    case "unrest":
      return estimateRate(truth, score, 30, state, k, [0, 100]);
    case "balance":
      return estimateRate(truth, score, Math.max(Math.abs(truth), gdp * 0.02, 0.1), state, k);
  }
}

/** Every figure of the player's own country as the role has it. */
export function homeView(state: ViewState): HomeView {
  const truth = trueFigures(state);
  const role = state.role;
  const gdp = truth.gdp ?? 0;
  const view = {} as HomeView;
  const opposition = role?.kind === "opposition";
  const d = opposition ? dressing(state) : 0;
  const exact = exactFigures(role);
  for (const key of HOME_FIGURES) {
    const t = truth[key];
    if (t === undefined) {
      view[key] = { sight: "secret" };
      continue;
    }
    if (!role || role.kind === "leader") view[key] = { sight: "true", value: t };
    else if (opposition) {
      const published = officialFigure(key, t, d);
      // Where the figures are dressed up or kept secret, the street has its own idea of them.
      const rumour = d > 0 ? guess(key, t, rumourScore(state), state, gdp, "rumour") : undefined;
      view[key] = published === undefined ? { sight: "secret", ...(rumour ? { rumour } : {}) } : { sight: "official", value: published, ...(rumour ? { rumour } : {}) };
    } else if (exact.includes(key)) view[key] = { sight: "exact", value: t };
    else {
      const e = guess(key, t, insideSight(role, key), state, gdp, "post");
      view[key] = { sight: "estimated", value: e.value, low: e.low, high: e.high };
    }
  }
  return view;
}

/**
 * The player's economy as the role has it, for the panels that show it: each
 * figure replaced by the one the role knows, a secret one by nothing (0,
 * marked secret), with how each is known and the budget's balance. None for
 * the leader, who sees the truth.
 */
export function seenEconomy(state: ViewState): { economy: Economy; view: HomeView } | null {
  const e = state.countries[state.player]?.economy;
  if (!e || !state.role || state.role.kind === "leader") return null;
  const view = homeView(state);
  const v = (key: HomeFigure) => view[key].value ?? 0;
  return { economy: { ...e, gdp: v("gdp"), growth: v("growth"), inflation: v("inflation"), unemployment: v("unemployment"), debt: v("debt"), reserves: v("reserves"), troops: v("troops") }, view };
}

/** Each figure's name and its value in words, for the prompt. */
const FIGURE_EN: Record<HomeFigure, [string, (n: number) => string]> = {
  gdp: ["GDP", (n) => `$${sig3(n)} bn`],
  growth: ["growth", (n) => `${round1(n)}%`],
  inflation: ["inflation", (n) => `${round1(n)}%`],
  unemployment: ["unemployment", (n) => `${round1(n)}%`],
  debt: ["debt", (n) => `$${sig3(n)} bn`],
  reserves: ["reserves", (n) => `$${sig3(n)} bn`],
  balance: ["budget balance", (n) => `${n < 0 ? "−" : "+"}$${sig3(Math.abs(n))} bn`],
  troops: ["soldiers", (n) => `${Math.round(n)} thousand`],
  unrest: ["unrest", (n) => `${Math.round(n)}/100`],
};
const figureEn = (key: HomeFigure, n: number) => `${FIGURE_EN[key][0]} ${FIGURE_EN[key][1](n)}`;
const rangeEn = (key: HomeFigure, low: number, high: number) => `${FIGURE_EN[key][0]} ${FIGURE_EN[key][1](low)} to ${FIGURE_EN[key][1](high)}`;

/**
 * The prompt's lines on what the player knows of their own country when
 * they do not govern, so the story, the ministers' words and the reports
 * keep to it. Nothing for the leader.
 */
export function describeHomeSight(state: ViewState): string[] {
  const role = state.role;
  if (!role || role.kind === "leader") return [];
  const view = homeView(state);
  const keys = HOME_FIGURES.filter((k) => trueFigures(state)[k] !== undefined);
  if (role.kind === "opposition") {
    const d = dressing(state);
    if (d <= 0) return [`WHAT THE PLAYER KNOWS OF THEIR OWN COUNTRY: what the government publishes and the press reports. The press is free: the published figures are the true ones above.`];
    const published = keys.filter((k) => view[k].sight === "official").map((k) => figureEn(k, view[k].value!));
    const secret = keys.filter((k) => view[k].sight === "secret").map((k) => FIGURE_EN[k][0]);
    const rumours = keys.filter((k) => view[k].rumour).map((k) => rangeEn(k, view[k].rumour!.low, view[k].rumour!.high));
    return [
      `WHAT THE PLAYER KNOWS OF THEIR OWN COUNTRY: only what the government publishes and what is whispered. The government dresses its figures up (the engine's measure: ${Math.round(d * 100)}%, by the kind of rule and the press law). The official figures: ${published.join(", ") || "none"}${secret.length ? `; it publishes nothing on ${secret.join(", ")}` : ""}. The rumours: ${rumours.join("; ")}.`,
      "In the narrative and the reports, give the player the official figures and the rumours, never the true ones above, unless the movement's own press or its friends inside uncover something this period – then say how it was learned.",
    ];
  }
  const exact = keys.filter((k) => view[k].sight === "exact").map((k) => FIGURE_EN[k][0]);
  const from = role.kind === "general" ? "the command" : "the ministry";
  const within = Math.round(spread(insideSight(role, "gdp")) * 100);
  return [
    `WHAT THE PLAYER KNOWS OF THEIR OWN COUNTRY: ${from}'s own figures exactly (${exact.join(", ") || "none of the state's totals"}); the rest only roughly, within about ±${within}% – never more exactly in the story or the reports, unless someone tells the player (say who).`,
  ];
}
