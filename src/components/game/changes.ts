import type { MessageKey } from "@/i18n/messages";
import { FIRST_STRIKE_PLOT } from "@/engine/atom";
import { INSTITUTIONS } from "@/engine/funds";
import { officialTitle } from "@/engine/government";
import { knownById, leaderLineIn } from "@/engine/people";
import { MASS_CRIME_PLOT } from "@/engine/repressions";
import { breakthroughOf } from "@/engine/research";
import { historicCrime } from "@/engine/scenarios/crimes";
import { VENUE_NAMES } from "@/engine/scenarios/venues";
import { COSMODROMES, MILESTONES } from "@/engine/space";
import { LADDER_STEPS, type AppliedChange, type Because, type CabinetPlot, type Forum, type GameState, type PlanKind, type PlanStage, type Plot, type PolicyKind, type ResearchDirection, type Resolution, type Stats, type Text } from "@/engine/types";
import { researchLabel, versusText } from "./armsText";
import { jointTitle } from "./jointText";
import { gamesTitle, gamesWhere } from "./sportText";

/** Directions whose breakthroughs say what the direction brings; the military and strategic ones say it themselves. */
const GIVES = new Set<ResearchDirection>(["industry", "agriculture", "medicine", "science", "communications"]);

type T = (key: MessageKey, vars?: Record<string, string | number>) => string;

/**
 * Thousands of people, short, as the language writes them: "340k" and "1.2M"
 * in English, «340 тыс.» and «1,2 млн» in Russian and Ukrainian – the report
 * once mixed "1k" with the top bar's «250 тыс.».
 */
export function peopleShort(thousands: number, t: T): string {
  if (thousands < 1) return t("num.people.under");
  if (thousands < 1000) return t("num.people.thousand", { n: Math.round(thousands) });
  const millions = thousands / 1000;
  const n = millions < 10 ? String(Math.round(millions * 10) / 10).replace(".", t("num.decimal")) : String(Math.round(millions));
  return t("num.people.million", { n });
}
type TextFn = (value: Text | undefined) => string;
type RegionName = (id: string) => string;
/** A city of a province by its English name, in the interface language (engine/provinces.ts cityLabel). */
type CityName = (province: string, city: string) => string;

const STAT_KEY: Record<keyof Stats, MessageKey> = {
  stability: "country.stability",
  economy: "country.economy",
  military: "country.military",
};

/** Who a plan is by and aimed at: "Austria-Hungary → Serbia". */
export function planWho(plan: { by: string; target?: string; kind?: string; type?: string }, country: (tag: string) => string, t: T): string {
  if (!plan.target) return country(plan.by);
  // A bloc is sought against its target, never with it: "Belgium (threat: Germany)", not "Belgium → Germany: alliance talks"
  // in the middle of their war (a long game of 1939). A plan's change carries its kind as `type`.
  const bloc = (plan.type ?? plan.kind) === "bloc";
  return t(bloc ? "plan.threat" : "plan.pair", { by: country(plan.by), target: country(plan.target) });
}

/** The name of a plan's kind: lifting sanctions reads apart from imposing them, a policy by its own name. */
export function planKindKey(plan: { kind: PlanKind; lift?: boolean; policy?: PolicyKind }): MessageKey {
  if (plan.kind === "policy" && plan.policy) return `policy.${plan.policy}` as MessageKey;
  return (plan.kind === "sanction" && plan.lift ? "plan.kind.sanctionLift" : `plan.kind.${plan.kind}`) as MessageKey;
}

/** A faction of the cabinet by its id (engine/intrigue.ts): "hawks", …, or a coalition partner's "party:<name>". */
export function factionName(id: string, t: T): string {
  return id.startsWith("party:") ? t("faction.party.named", { party: id.slice(6) }) : t(`faction.${id}` as MessageKey);
}

/** A plot inside the cabinet in the interface language: its faction (or who is blamed for it) and whom it aims at. */
export function cabinetPlotTitle(cabinet: Pick<CabinetPlot, "faction" | "target" | "targetName">, t: T, faction = factionName(cabinet.faction, t)): string {
  return cabinet.target === "leader" ? t("plot.cabinet.leader", { faction }) : t("plot.cabinet", { faction, target: cabinet.targetName });
}

/**
 * A plot's title as the player reads it: the engine's own (a cabinet plot, the first strike's, a mass crime's) in their
 * language, any other as the game master wrote it, through the reader's `text` (engine/givenNames.ts).
 */
export const plotTitle = (plot: Pick<Plot, "title"> & { id?: string; cabinet?: Pick<CabinetPlot, "faction" | "target" | "targetName"> }, t: T, text: (title: string) => string = (title) => title): string =>
  plot.cabinet ? cabinetPlotTitle(plot.cabinet, t) : plot.id === FIRST_STRIKE_PLOT ? t("plot.firstStrike") : plot.id === MASS_CRIME_PLOT ? t("plot.massCrime") : text(plot.title);

/** The words for a stage a plan has reached. */
export function planStageKey(plan: { kind: PlanKind; lift?: boolean }, stage: PlanStage): MessageKey {
  return `plan.stage.${plan.kind === "sanction" && plan.lift ? "sanctionLift" : plan.kind}.${stage}` as MessageKey;
}

/** A world body's forum by name: the UN's Security Council or General Assembly, or the League of Nations (engine/aggression.ts). */
export function forumName(body: string, forum: Forum, t: T): string {
  if (body !== "un") return t("body.league");
  return t(forum === "council" ? "body.council" : "body.assembly");
}

/** A resolution's result in a word or two, with the votes: passed, vetoed by whom, failed. */
export function resolutionResult(r: Pick<Resolution, "passed" | "veto" | "yes" | "no" | "abstain">, country: (tag: string) => string, t: T): string {
  const votes = t("resolution.votes", { yes: r.yes, no: r.no, abstain: r.abstain });
  if (r.passed) return t("resolution.passed", { votes });
  if (r.veto?.length) return t("resolution.vetoed", { who: r.veto.map(country).join(", "), votes });
  return t("resolution.failed", { votes });
}

/** $bn as the interface writes money: billions with one decimal, else millions. */
const moneyValue = (bn: number, t: T) => (bn >= 1 ? t("unit.money.billion", { n: Math.round(bn * 10) / 10 }) : t("unit.money.million", { n: Math.max(1, Math.round(bn * 1000)) }));

/** What a line of aid sends a year: arms, money or both (engine/aid.ts); `money` formats billions in the interface language. */
export function aidWhat(a: { money?: number; arms?: number }, t: T, money: (bn: number) => string = (bn) => moneyValue(bn, t)): string {
  const parts = [(a.arms ?? 0) > 0 ? t("aid.arms", { value: money(a.arms!) }) : "", (a.money ?? 0) > 0 ? t("aid.money", { value: money(a.money!) }) : ""].filter(Boolean);
  return parts.join(t("aid.and"));
}

/** A mediation's envoy and city in the interface language (engine/mediation.ts); a name the data has lost reads as none. */
export function mediationNames(m: { envoy?: string; venue?: string }, text: TextFn): { envoy?: string; venue?: string } {
  const person = m.envoy ? knownById(m.envoy) : undefined;
  const city = m.venue ? VENUE_NAMES[m.venue] : undefined;
  const name = person && { en: person.name.en, ru: person.name.ru ?? person.name.en, uk: person.name.uk ?? person.name.ru ?? person.name.en };
  return { ...(name ? { envoy: text(name) } : {}), ...(city ? { venue: text(city) } : {}) };
}

/** What a mediator does at a plan's stage: its envoy shuttles while the talks are prepared, the conference meets when they act. */
function mediationText(change: { stage: PlanStage; mediator: string; envoy?: string; venue?: string }, country: (tag: string) => string, t: T, text: TextFn): string {
  const mediator = country(change.mediator);
  const { envoy, venue } = mediationNames(change, text);
  if (change.stage === "action") return venue ? t("mediation.conference", { venue, mediator }) : t("mediation.conferenceHere", { mediator });
  return envoy ? t("mediation.envoy", { mediator, envoy }) : t("mediation.envoys", { mediator });
}

/** Aid to a country at war begun, changed or ended, as a line of the news; a change from before the lines only names the giver. */
/** The line of a yes that no longer counts, or of a withdrawal without one: with its reason, where the turn kept it. */
function wordVoid({ withdrawal, why, order }: Extract<AppliedChange, { kind: "word-void" }>): MessageKey {
  if (withdrawal === "unanswered") return "change.wordVoid.unanswered";
  if (withdrawal === "left") return why === "sides" || why === "land" ? `change.wordVoid.left.${why}` : "change.wordVoid.left";
  return why && order ? `change.wordVoid.${why}` : "change.wordVoid";
}

function aidLine(change: Extract<AppliedChange, { kind: "aid" }>, country: (tag: string) => string, t: T): string {
  const by = country(change.by);
  const to = country(change.to);
  if (change.change === "ended") return t("change.aidEnded", { by, to, why: t(`aid.why.${change.why ?? "peace"}` as MessageKey) });
  const what = aidWhat(change, t);
  if (!what) return t("change.aid", { by, to });
  return t(change.change === "changed" ? "change.aidChanged" : "change.aidBegan", { by, to, what });
}

/** A world body's vote on an act of aggression as a line of the news. */
function resolutionLine(change: Extract<AppliedChange, { kind: "resolution" }>, country: (tag: string) => string, t: T): string {
  const what = t(`change.resolution.${change.resolution}` as MessageKey, { body: forumName(change.body, change.forum, t), by: country(change.by), against: country(change.against) });
  const line = t("change.resolutionResult", { what, result: resolutionResult(change, country, t) });
  return change.expelled ? t("change.resolutionExpelled", { line, by: country(change.by) }) : line;
}

/** What the leader ordered the player to do (engine/repressions.ts): a case against a person, or history's operation by its name. */
export function demandWhat(d: { name: string; measure: string; history?: string }, t: T, text: TextFn): string {
  if (d.history) return text(historicCrime(d.history)?.name ?? d.name);
  return t(`repress.what.${d.measure}` as MessageKey, { name: d.name });
}

/** A mass crime's line (engine/repressions.ts): what was done to whom, its toll; or what came of it later. */
function crimeLine(change: Extract<AppliedChange, { kind: "crime" }>, country: (tag: string) => string, t: T, text: TextFn): string {
  const kind = t(`repress.kind.${change.crime}` as MessageKey);
  const who = text(change.who);
  if (change.result !== "done" && change.result !== "ongoing") return t(`change.crime.${change.result}` as MessageKey, { kind, who });
  let line = t(`change.crime.${change.crime}` as MessageKey, { who, toll: peopleShort(change.toll, t), moved: peopleShort(change.moved ?? 0, t), held: peopleShort(change.held ?? 0, t) });
  if (change.harsher) line = t("change.crime.harsher", { line });
  if (change.result === "ongoing") line = t("change.crime.ongoing", { line });
  if (change.condemned?.length) line = t("change.crime.condemnedBy", { line, countries: change.condemned.slice(0, 5).map(country).join(", ") });
  return change.origin === "history" ? t("change.crime.history", { country: country(change.by), line }) : line;
}

/** Why something happened (engine/standoffs.ts), in the interface language: "after the border clash of May 2024", "deterred by the United States". */
export function becauseText(b: Because, country: (tag: string) => string, t: T, month: (iso: string) => string): string {
  if (b.kind === "incident") return t(`because.incident.${b.incident ?? "border"}` as MessageKey, { month: b.date ? month(b.date) : "" });
  return t(`because.${b.kind}` as MessageKey, { country: b.country ? country(b.country) : "" });
}

/**
 * One applied change as a line of the chronicle, in the interface language; `date` formats a calendar date, `month` a month
 * ("2024-05"), `cityName` a city of a province, `within` the standard province a part of a finer map lies in (provinces.ts withinLabel).
 */
export function describeChange(
  change: AppliedChange,
  state: GameState,
  t: T,
  text: TextFn,
  region: RegionName,
  date: (iso: string) => string = (iso) => iso,
  month: (iso: string) => string = (iso) => iso.slice(0, 7),
  cityName?: CityName,
  within?: (id: string) => string | undefined,
): string {
  const country = (tag: string) => text(state.countries[tag]?.name ?? tag);
  const line = describeLine(change, state, t, text, region, date, cityName, within);
  // What the engine knows of why: the incident a crisis grew from, the mediator, the slump before a coup.
  const because = "because" in change && change.because ? becauseText(change.because, country, t, month) : "";
  return because ? t("change.because", { line, because }) : line;
}

function describeLine(change: AppliedChange, state: GameState, t: T, text: TextFn, region: RegionName, date: (iso: string) => string, cityName?: CityName, within?: (id: string) => string | undefined): string {
  const country = (tag: string) => text(state.countries[tag]?.name ?? tag);
  switch (change.kind) {
    case "annex":
      return t("change.annex", { region: region(change.region), from: country(change.from), to: country(change.to) });
    case "occupy":
      return t("change.occupy", { region: region(change.region), to: country(change.to) });
    case "liberate":
      return t(change.peaceful ? "change.leaves" : "change.liberate", { region: region(change.region), to: country(change.to) });
    case "behind":
      return t("change.behind", { region: region(change.region), to: country(change.to) });
    case "contest":
      if (change.held === undefined) return t("change.contest", { region: region(change.region), by: country(change.by) });
      return t("change.contestShare", {
        region: region(change.region),
        by: country(change.by),
        held: change.held,
        delta: change.was === undefined ? t("change.newFront") : `${change.held > change.was ? "+" : "−"}${Math.abs(change.held - change.was)}`,
      });
    case "repel":
      return t(change.settled ? "change.repel.settled" : "change.repel", { region: region(change.region), by: country(change.by), holder: country(change.holder) });
    case "new-country":
      return t("change.newCountry", { country: country(change.country) });
    case "breakup":
      return t("change.breakup", { country: country(change.country), into: change.into.map(country).join(", ") });
    case "strategy": {
      const what = t(`strategy.${change.strategy}` as MessageKey, { target: change.target ? country(change.target) : "" });
      if (change.change === "step") return t(`change.strategy.step.${change.act}` as MessageKey, { country: country(change.country), what, n: change.n ?? "", with: change.with ? country(change.with) : "" });
      return t(`change.strategy.${change.change}` as MessageKey, { country: country(change.country), what });
    }
    case "war":
      return t("change.war", { name: text(change.name) });
    case "peace":
      return t(change.ante ? "change.ante" : change.frozen ? "change.frozen" : "change.peace", { name: text(change.name) });
    case "alliance":
      return t("change.alliance", { name: text(change.name) });
    case "leave":
      return t("change.leave", { country: country(change.country), alliance: text(change.name) });
    case "leader":
      return t("change.leader", { country: country(change.country), leader: text(change.leader) });
    case "enter":
      if (change.struck) return t("change.enterStruck", { country: country(change.country), name: text(change.name), state: country(change.struck) });
      if (change.host) return t("change.enterHost", { country: country(change.country), name: text(change.name), state: country(change.host) });
      return t("change.enter", { country: country(change.country), name: text(change.name) });
    case "accession":
      return t("change.accession", { country: country(change.country), name: text(change.name) });
    case "plan":
      if (change.type === "policy" && change.policy) return t("change.policyPlan", { country: country(change.by), policy: t(`policy.${change.policy}` as MessageKey), stage: t(planStageKey({ kind: change.type }, change.stage)) });
      if (change.mediator) {
        const line = t("change.plan", { who: planWho(change, country, t), stage: t(planStageKey({ kind: change.type, lift: change.lift }, change.stage)) });
        return t("change.withMediation", { line, mediation: mediationText({ ...change, mediator: change.mediator }, country, t, text) });
      }
      return t("change.plan", { who: planWho(change, country, t), stage: t(planStageKey({ kind: change.type, lift: change.lift }, change.stage)) });
    case "plan-end": {
      if (change.type === "policy" && change.policy) return t("change.policyEnd", { country: country(change.by), policy: t(`policy.${change.policy}` as MessageKey), why: t(`plan.end.${change.why}` as MessageKey) });
      const drop = t((change.type === "sanction" && change.lift ? "plan.drop.sanctionLift" : `plan.drop.${change.type}`) as MessageKey);
      // A reason the engine knows says it better than the kind of end: "– after mediation by Turkey".
      if (change.because) return t("change.plan", { who: planWho(change, country, t), stage: drop });
      return t("change.planEnd", { who: planWho(change, country, t), drop, why: t(`plan.end.${change.why}` as MessageKey) });
    }
    case "policy":
      return t("change.policy", { country: country(change.country), policy: t(`policy.${change.policy}` as MessageKey) });
    case "accord": {
      if (!change.mediator) return t(change.pact ? "change.accordPact" : "change.accord", { by: country(change.by), with: country(change.with) });
      // Brokered: the accord is signed at the mediator's conference.
      const line = t(change.pact ? "change.accordByPact" : "change.accordBy", { by: country(change.by), with: country(change.with), mediator: country(change.mediator) });
      const { venue } = mediationNames(change, text);
      return venue ? t("change.conferenceAt", { venue, line }) : line;
    }
    case "incident":
      return t((change.answer === "none" ? "change.incident" : `change.incident.${change.answer}`) as MessageKey, { what: t(`incident.${change.what}` as MessageKey), by: country(change.by), target: country(change.target) });
    case "outcry": {
      const named = change.countries.map(country);
      const list = change.n > named.length ? t("change.outcryMore", { list: named.join(", "), n: change.n - named.length }) : named.join(", ");
      return t("change.outcry", { list, by: country(change.by), against: country(change.against) });
    }
    case "session":
      return t("change.session", { body: forumName(change.body, "council", t), by: country(change.by), against: country(change.against) });
    case "resolution":
      return resolutionLine(change, country, t);
    case "aid":
      return aidLine(change, country, t);
    case "pledge":
      return t("change.pledge", { by: country(change.by), to: country(change.to), against: country(change.against) });
    case "truce":
      return t(change.prolonged ? "change.truce.prolonged" : "change.truce", { name: text(change.name), date: date(change.until) });
    case "truce-ended":
      return t("change.truceEnded", { name: text(change.name) });
    case "word-void":
      return t(wordVoid(change), { name: text(change.name), order: change.order ?? "" });
    case "order-undone":
      return t(change.why === "refused" && change.with ? "change.orderUndone.refused" : change.why === "unread" ? "change.orderUndone.unread" : change.why === "part" ? "change.orderUndone.part" : "change.orderUndone.unanswered", { order: change.order, country: change.with ? country(change.with) : "" });
    case "no-government":
      return t(`change.noGovernment.${change.why}`, { country: country(change.country) });
    case "alliance-ended":
      return t("change.allianceEnded", { name: text(change.name) });
    case "invitation":
      return t(change.answer === "accept" ? "change.invitationAccept" : "change.invitationDecline", { country: country(change.country), name: text(change.name) });
    case "summit-planned": {
      // A bloc's session reads as the session of that bloc, in the player's language.
      const bloc = state.alliances.find((a) => a.id === (state.summits ?? []).find((s) => s.id === change.summit)?.bloc);
      return t("change.summitPlanned", { title: bloc ? t("live.sessionOf", { name: text(bloc.name) }) : change.title, date: date(change.date) });
    }
    case "party": {
      // The engine's parties (engine/partyLife.ts) read by their camp until the game master names them.
      const camp = t(`politics.camp.${change.camp ?? "socialist"}` as MessageKey);
      if (change.change === "rose") return t("change.party.rose", { camp });
      if (change.change === "split") return t("change.party.split", { from: text(change.from ?? ""), camp });
      if (change.change === "merged") return t("change.party.merged", { from: text(change.from ?? ""), party: text(change.party) });
      if (change.change === "named") return change.from ? t("change.party.namedSplit", { from: text(change.from), party: text(change.party) }) : t("change.party.named", { camp, party: text(change.party) });
      // One the engine made and that ended before it had a name reads by where it came from.
      const party = change.unnamed ? (change.from ? t("politics.unnamedSplit", { party: text(change.from) }) : t("politics.unnamed", { camp })) : text(change.party);
      return t(`change.party.${change.change}` as MessageKey, { party });
    }
    case "election":
      if (change.office === "president") return t(change.candidate ? "change.election.president" : "change.election.presidentParty", { candidate: text(change.candidate ?? ""), party: text(change.winner), share: change.share });
      return t("change.election", { party: text(change.winner), share: change.share });
    case "parliament":
      return t(`change.parliament.${change.change}` as MessageKey, { name: text(change.name) });
    case "ministry":
      return t(`change.ministry.${change.change}` as MessageKey, { name: change.name ? text(change.name) : t(`post.${change.id}` as MessageKey) });
    case "vote":
      return t(change.postponed ? "change.vote.postponed" : change.kept ? "change.vote.kept" : "change.vote.lost", { country: country(change.country) });
    case "coup":
      return t(change.succeeded ? "change.coup.succeeded" : "change.coup.failed", { country: country(change.country) });
    case "plot":
      return t(`change.plot.${change.change}` as MessageKey, { title: plotTitle(change, t, text) });
    // Repressions and mass crimes (engine/repressions.ts): the engine's dry line, in the player's language.
    case "case": {
      const who = change.title ? `${text(change.name)} (${text(change.title)})` : text(change.name);
      const measure = t(`repress.measure.${change.measure}` as MessageKey);
      const line = change.result === "done" ? t(`change.case.${change.measure}` as MessageKey, { who }) : t(`change.case.${change.result}` as MessageKey, { who, measure });
      const martyr = change.martyr ? t("change.case.martyr", { line }) : line;
      return change.player && change.result === "done" ? t("change.case.byPlayer", { line: martyr }) : martyr;
    }
    case "person":
      return t(`change.person.${change.fate}` as MessageKey, { who: change.what ? `${text(change.name)} (${change.what})` : text(change.name) });
    case "crackdown": {
      const head = t(change.result === "done" ? (`change.crackdown.${change.measure}` as MessageKey) : (`change.crackdown.${change.result}` as MessageKey), { title: text(change.title) });
      const tail = [change.killed ? t("change.crackdown.killed", { n: change.killed }) : "", change.detained ? t("change.crackdown.detained", { n: change.detained }) : "", change.ended ? t("change.crackdown.ended") : ""].filter(Boolean);
      return tail.length ? `${head} – ${tail.join(", ")}` : head;
    }
    case "crime":
      return crimeLine(change, country, t, text);
    case "demand": {
      const what = demandWhat(change, t, text);
      return change.answer ? t(`change.demand.${change.answer}` as MessageKey, { what }) : t("change.demand.raised", { by: change.by, what });
    }
    case "cabinet":
      if (change.event === "loyalty") return t(change.to > change.from ? "change.cabinet.loyaltyUp" : "change.cabinet.loyaltyDown", { name: text(change.name), from: change.from, to: change.to });
      return change.operation
        ? t("change.cabinet.leakOperation", { by: change.by, faction: factionName(change.faction, t), operation: change.operation })
        : t("change.cabinet.leak", { by: change.by, faction: factionName(change.faction, t) });
    case "exile":
      return change.host ? t("change.exileTo", { country: country(change.country), host: country(change.host) }) : t("change.exile", { country: country(change.country) });
    case "return":
      return t("change.return", { country: country(change.country) });
    case "capitulation":
      return change.to ? t(`change.capitulation.${change.why}`, { country: country(change.country), to: country(change.to) }) : t("change.capitulation.gone", { country: country(change.country) });
    case "terms":
      return t(`change.terms.${change.terms}`, { by: country(change.by), with: country(change.with), name: text(change.name) });
    case "offer":
      return t(change.change === "lapsed" ? "change.offer.lapsed" : change.ceasefire ? "change.offer.ceasefire" : change.how ? `change.offer.${change.how}` : "change.offer", { by: country(change.by), name: text(change.name) });
    case "intel":
      return t(`change.intel.${change.change}` as MessageKey, { country: country(change.country) });
    case "war-losses": {
      // Its own losses exactly; another's as intelligence estimates them.
      const side = (s: (typeof change.sides)[number]) =>
        t("change.warLosses.side", { country: country(s.country), killed: `${s.about && s.killed >= 1 ? "≈" : ""}${peopleShort(s.killed, t)}`, wounded: peopleShort(s.wounded, t) }) + (s.captured ? t("change.warLosses.captured", { n: peopleShort(s.captured, t) }) : "");
      return t("change.warLosses", { name: text(change.name), sides: change.sides.map(side).join("; ") });
    }
    case "provisional":
      return t(`change.provisional.${change.change}`, { country: country(change.country), patron: country(change.patron), of: change.of ? country(change.of) : country(change.country) });
    case "protest":
      return t(`change.protest.${change.change}` as MessageKey, { title: text(change.title) });
    case "overthrown":
      return t(`change.overthrown.${change.how}` as MessageKey, { by: change.by });
    case "sanction":
      return t(`change.sanction.${change.change}` as MessageKey, { by: country(change.by), against: country(change.against) });
    case "envoy":
      return change.status === "war" ? t("change.envoy.war", { country: country(change.country) }) : t(`change.envoy.${change.status}` as MessageKey, { country: country(change.country), partner: country(change.partner ?? "") });
    case "budget":
      return t("change.budget", { country: country(change.country) });
    case "funds": {
      const bloc = state.alliances.find((x) => x.id === change.from);
      const from = state.countries[change.from]
        ? country(change.from)
        : bloc
          ? text(bloc.name)
          : (INSTITUTIONS as readonly string[]).includes(change.from)
            ? t(`funds.from.${change.from}` as MessageKey)
            : change.from;
      const value = change.amount >= 1 ? t("unit.money.billion", { n: change.amount }) : t("unit.money.million", { n: Math.round(change.amount * 1000) });
      const line = t(`change.funds.${change.type}` as MessageKey, { from, to: country(change.to), value });
      return change.note ? `${line}. ${change.note}` : line;
    }
    case "bill":
      return t(change.change === "passed" ? "change.bill.passed" : "change.bill.failed", { title: text(change.title) }) + (change.note ? ` – ${change.note}` : "");
    case "order-lapsed":
      return t("change.orderLapsed", { order: change.order.length > 80 ? `${change.order.slice(0, 79)}…` : change.order });
    case "law":
      return t("change.law", { law: t(`law.${change.law}` as MessageKey), to: t(`law.${change.law}.${change.to}` as MessageKey) });
    case "identity":
      return change.what === "name"
        ? t("change.identity.name", { to: text(change.to) })
        : change.what === "color"
          ? t("change.identity.color")
          : t("change.identity.place", { from: change.from ?? "", to: text(change.to) });
    case "deal": {
      const what = t(`deals.${change.side}.what` as MessageKey, { good: t(`goods.gen.${change.good}` as MessageKey) });
      const sum = (v: number) =>
        v >= 1 ? t("unit.money.billion", { n: Math.round(v * 100) / 100 }) : v > 0 && v < 0.0009995 ? t("unit.money.thousand", { n: Math.round(v * 1e6) }) : t("unit.money.million", { n: v < 0.01 ? Math.round(v * 10_000) / 10 : Math.round(v * 1000) });
      const value = sum(change.value);
      const partner = country(change.partner);
      // Money lent on a deal and lost, by who lent it.
      if (change.change === "unpaid" || change.change === "defaulted") return t(`change.deal.${change.change}.${change.side}` as MessageKey, { what, partner, owed: sum(change.owed ?? 0) });
      const cause = change.cause ? t(`deals.cause.${change.cause}` as MessageKey) : "";
      // A deal the player could not deliver reads apart from one the partner broke; refusals say why, signings after haggling how long it took.
      let line =
        change.change === "broken" && change.by === "player"
          ? t(change.side === "buy" && (change.cause === "funds" || change.cause === "shortage") ? "change.deal.unfunded" : change.side === "buy" ? "change.deal.untaken" : "change.deal.failed", { what, partner, cause })
          : t(`change.deal.${change.change}` as MessageKey, { what, partner, value, cause, n: Math.round((change.share ?? 0) * 100) });
      if (change.change === "broken" && change.by !== "player" && cause) line += ` (${cause})`;
      if (change.change === "rejected" && change.reason) line += ` – ${t(`deals.reason.${change.reason}` as MessageKey)}`;
      if ((change.change === "signed" || change.change === "renegotiated") && (change.rounds ?? 0) > 1) line += ` – ${t("change.deal.after", { n: change.rounds ?? 0 })}`;
      return change.note ? `${line}. ${change.note}` : line;
    }
    case "official":
      return t(`change.official.${change.change}` as MessageKey, { title: officialTitle(change, text), name: text(change.name) });
    case "research": {
      const project = researchLabel(change.project, t, text);
      // Technology without a tree (engine/technology.ts): a field that waits for a breakthrough, an invention of the
      // government's own made, or not made and why.
      if (change.change === "held") return t("change.research.held", { project, field: change.field ? t(`research.dir.${change.field}` as MessageKey) : "" });
      if (change.change === "invented") return t("change.research.invented", { project, field: change.field ? t(`research.dir.${change.field}` as MessageKey) : "" });
      if (change.change === "refused") return t("change.research.refused", { project, why: t(`research.refused.${change.why ?? "luck"}` as MessageKey) });
      if (change.change === "effort") return t("change.research.effort", { n: String(change.effort), shift: `${change.shift > 0 ? "+" : "−"}${Math.abs(change.shift)}` });
      if (change.change === "focus") return t("change.research.focus", { project, shift: `${(change.shift ?? 0) > 0 ? "+" : "−"}${Math.abs(change.shift ?? 0)}` });
      const line = change.change === "done" && change.first ? t("change.research.first", { project }) : change.change === "done" && change.from ? t("change.research.adopted", { project, from: country(change.from) }) : t(`change.research.${change.change}` as MessageKey, { project });
      const b = change.change === "done" ? breakthroughOf(change.project) : undefined;
      if (!b) return line;
      // A breakthrough with when it came against history, what it is and what its direction brings.
      const ahead = change.change === "done" ? change.ahead : undefined;
      const when = ahead === undefined ? "" : `, ${versusText(ahead, t)}`;
      const gives = GIVES.has(b.direction) ? ` – ${t(`research.gives.${b.direction}` as MessageKey)}` : "";
      return `${line}${when}. ${text(b.effect)}${gives}`;
    }
    case "invention": {
      // A first in the world, made by another country (engine/technology.ts).
      const b = breakthroughOf(change.id);
      return t("change.invention", { country: country(change.by), project: b ? text(b.name) : change.id });
    }
    case "space": {
      // The space race (engine/space.ts): a feat with when it came against history, a lost rocket, a launch site.
      const feat = change.milestone ? text(MILESTONES[change.milestone].name) : "";
      const site = change.site ? text(COSMODROMES.find((c) => c.id === change.site)?.name ?? state.space?.sites?.find((s) => s.id === change.site)?.name ?? change.site) : "";
      if (change.change === "done") {
        const line = t(change.first ? "change.space.first" : "change.space.done", { country: country(change.country), feat });
        const when = change.first && change.ahead !== undefined && Math.abs(change.ahead) >= 0.25 ? `, ${versusText(change.ahead, t)}` : "";
        return `${line}${when}. ${text(MILESTONES[change.milestone!].effect)}`;
      }
      if (change.change === "failed") return t("change.space.failed", { country: country(change.country), feat });
      if (change.change === "captured") return t("change.space.captured", { site, from: country(change.from ?? ""), country: country(change.country) });
      // A site ordered carries its own opening date (it is not the same for every site); one opening says so plainly.
      return change.opens ? t("change.space.ordered", { country: country(change.country), site, date: date(change.opens) }) : t("change.space.site", { country: country(change.country), site });
    }
    case "sport": {
      // The Olympic Games and the World Cup (engine/sport.ts): a host chosen or lost, Games cancelled or boycotted, a ban, the results.
      const games = change.games ? gamesTitle(change.games, t) : "";
      const where = gamesWhere(change.hosts ?? [], change.city, country, text);
      const countries = (change.countries ?? []).map(country).join(", ");
      switch (change.change) {
        case "awarded": {
          const line = t("change.sport.awarded", { games, where });
          return change.bids && change.bids.length > 1 ? `${line} (${t("change.sport.bids", { bids: change.bids.map(country).join(", ") })})` : line;
        }
        case "replaced":
          return t("change.sport.replaced", { games, from: gamesWhere(change.from ?? [], change.city, country, text), why: t(`sport.why.${change.why ?? "collapsed"}` as MessageKey) });
        case "cancelled":
          return t("change.sport.cancelled", { games, why: t(change.why === "host" ? "sport.cancel.host" : "sport.cancel.war") });
        case "boycott":
          return t("change.sport.boycott", { games, where, countries });
        case "ban":
          return t("change.sport.ban", { country: countries, why: t(`sport.ban.${change.why ?? "history"}` as MessageKey) });
        case "unban":
          return t("change.sport.unban", { country: countries });
        case "refused":
          return t("change.sport.refused", { country: countries });
        case "held": {
          const line = change.leader ? t("change.sport.held", { games, where, leader: country(change.leader), gold: change.gold ?? 0 }) : `${games} (${where})`;
          const ours = change.rank ? t("change.sport.ours", { rank: change.rank, medals: change.medals ?? 0 }) : t("change.sport.oursNone");
          return `${line}; ${ours}`;
        }
        case "final": {
          const score = `${(change.score ?? [0, 0]).join("–")}${change.penalties ? ` (${t("sport.penalties")})` : ""}`;
          return t("change.sport.final", { games, winner: country(change.winner ?? ""), runnerUp: country(change.runnerUp ?? ""), score });
        }
      }
      return games;
    }
    case "energy": {
      // Electricity (engine/energy.ts): plants on line or begun, plants lost to the war, a shortage and its end.
      const source = change.source ? t(`energy.source.${change.source}` as MessageKey) : "";
      const gw = Math.round((change.gw ?? 0) * 10) / 10;
      return t(`change.energy.${change.change}` as MessageKey, { country: country(change.country), source, gw, n: change.share ?? 0 });
    }
    case "atom": {
      // The atom (engine/atom.ts): a stage reached, the first test in the world, a programme begun or given up, a strike.
      // A computer government's escalation ladder (engine/nuclear.ts): a rung climbed, a demonstration, a rung down, its forces stood down.
      if (change.change === "ladder") {
        const step = change.step ? t(`nuclear.step.${LADDER_STEPS[change.step - 1]}` as MessageKey) : "";
        const key = change.step === 0 ? "change.atom.ladder.stood" : change.down ? "change.atom.ladder.down" : change.demo ? `change.atom.ladder.${change.demo}` : `change.atom.ladder.${change.step}`;
        return t(key as MessageKey, { country: country(change.country), against: country(change.against ?? ""), step });
      }
      if (change.change === "strike") {
        const key = change.tactical ? (change.answer ? "change.atom.tacticalAnswer" : "change.atom.tactical") : change.answer ? "change.atom.answer" : "change.atom.strike";
        // The city the order named there, where it was not the province's own name: "Norfolk, Virginia" (engine/atom.ts).
        const place = change.province ? region(change.province) : "";
        const city = change.city ? (cityName?.(change.province ?? "", change.city) ?? change.city) : "";
        // One name alone – a part of a finer map called after its town – takes the province it lies in: "Norfolk, Nebraska".
        const one = city && place ? `${city}, ${place}` : city || place;
        const wider = !(city && place) && change.province ? within?.(change.province) : undefined;
        return t(key, { country: country(change.country), against: country(change.against ?? ""), place: wider && wider !== one ? `${one}, ${wider}` : one, n: change.n ?? 1, deaths: peopleShort(change.deaths ?? 0, t) });
      }
      if (change.change === "stage") {
        const line = t(change.first ? "change.atom.first" : `change.atom.${change.stage}` as MessageKey, { country: country(change.country), stage: t(`atom.stage.${change.stage}` as MessageKey) });
        const when = change.ahead !== undefined && Math.abs(change.ahead) >= 0.5 && (change.stage === "test" || change.stage === "hydrogen") ? `, ${versusText(change.ahead, t)}` : "";
        return `${line}${when}`;
      }
      return t(`change.atom.${change.change}` as MessageKey, { country: country(change.country) });
    }
    case "captured":
      return t("change.captured", { by: country(change.by), from: country(change.from), n: change.n, kind: t(`arms.kind.${change.arms}` as MessageKey) });
    case "handed-arms":
      return t("change.handedArms", { by: country(change.by), to: country(change.to), n: change.n, kind: t(`arms.kind.${change.arms}` as MessageKey) });
    case "intrigue":
      return t((change.event === "done" ? `change.intrigue.done.${change.goal}` : "change.intrigue.exposed") as MessageKey, { deputy: text(change.deputy), target: text(change.target) });
    case "rise":
      return t(`change.rise.${change.how}` as MessageKey, { name: text(change.name) });
    case "fate":
      return t((change.event === "died" && change.cause === "assassination" ? "change.fate.assassinated" : `change.fate.${change.event}`) as MessageKey, { name: text(change.name) || t(`change.fate.who.${change.role}` as MessageKey) });
    case "approval":
      return t("change.approval", { yes: change.accepted.join(", ") || "–", no: change.refused.join(", ") || "–" });
    case "proposals":
      return t("change.proposals", { yes: change.accepted.map((p) => `«${p}»`).join(", ") || "–", no: change.refused.map((p) => `«${p}»`).join(", ") || "–" });
    case "repression":
      return t(`change.repression.${change.event}` as MessageKey);
    case "movement":
      return t(`change.movement.${change.change}` as MessageKey, { name: text(change.name) });
    case "population": {
      const parts = [
        change.deaths > 0 ? t("change.population.deaths", { n: peopleShort(change.deaths, t) }) : "",
        change.refugees > 0
          ? change.to
            ? t("change.population.refugeesTo", { n: peopleShort(change.refugees, t), to: country(change.to) })
            : t("change.population.refugees", { n: peopleShort(change.refugees, t) })
          : "",
      ].filter(Boolean);
      return t("change.population", { country: country(change.country), what: parts.join(", "), cause: change.cause || "–" });
    }
    case "civilians": {
      // A war's toll on the people (engine/civilians.ts): its dead by their main cause, and those who fled.
      const parts = [
        change.dead > 0 ? t(`change.civilians.${change.cause}` as MessageKey, { n: peopleShort(change.dead, t) }) : "",
        change.fled > 0 ? t("change.civilians.fled", { n: peopleShort(change.fled, t) }) : "",
      ].filter(Boolean);
      return t("change.civilians", { country: country(change.country), what: parts.join(", ") });
    }
    case "mobilisation":
      return t(`change.mobilisation.${change.change}` as MessageKey, { country: country(change.country), n: change.strain });
    // Prisoners of war and the fallen (engine/captivity.ts).
    case "exchange": {
      const line = t(change.all ? "change.exchange.all" : "change.exchange", { a: country(change.a), b: country(change.b), n: peopleShort(change.men[0], t), m: peopleShort(change.men[1], t) });
      return change.by ? t("change.exchange.via", { line, by: country(change.by) }) : line;
    }
    case "repatriation":
      return t(change.died >= 0.05 ? "change.repatriation.died" : "change.repatriation", { by: country(change.by), of: country(change.of), n: peopleShort(change.men, t), dead: peopleShort(change.died, t) });
    case "camps":
      return t("change.camps", { by: country(change.by), of: country(change.of), n: peopleShort(change.died, t) });
    case "honours":
      return t(`change.honours.${change.honours}` as MessageKey, { country: country(change.country), n: peopleShort(change.dead, t) });
    case "treatment":
      return t(`change.treatment.${change.treatment}` as MessageKey, { country: country(change.country) });
    // People who leave and men who evade the call-up (engine/exodus.ts); a war's mark on a generation (engine/generations.ts).
    case "emigration":
      return t(`change.emigration.${change.why}` as MessageKey, { country: country(change.country), to: country(change.to), n: peopleShort(change.n, t) });
    case "evasion":
      return t(change.fled >= 0.05 ? "change.evasion.fled" : "change.evasion", { country: country(change.country), n: peopleShort(change.n, t), fled: peopleShort(change.fled, t) });
    case "generation":
      // A war that marked a generation by its years or its lost land, with few dead, is told without a share of the people that rounds to nothing.
      return t(`change.generation.${change.outcome}${change.dead < 0.1 ? ".few" : ""}` as MessageKey, { country: country(change.country), war: text(change.war), dead: change.dead });
    case "civil":
      return civilLine(change, country, t);
    case "stats": {
      const delta = (Object.entries(change.delta) as [keyof Stats, number][])
        .map(([k, v]) => `${t(STAT_KEY[k])} ${v > 0 ? "+" : ""}${v}`)
        .join(", ");
      return t("change.stats", { country: country(change.country), delta });
    }
    case "colony":
      return colonyLine(change, country, t, text, date, Number(state.date.slice(0, 4)));
    case "national":
      return nationalLine(change, country, t, text, date);
    case "republic":
      return republicLine(change, country, t, date);
    // A garrison home (engine/garrisons.ts): its power, the force, its host, why and how many.
    case "garrison":
      return t(`change.garrison.${change.how}` as MessageKey, {
        by: country(change.by),
        force: change.name ? text(change.name) : t("change.garrison.force"),
        in: country(change.in),
        troops: Math.round(change.troops),
      });
    case "joint": {
      // A joint action of allies (engine/joint.ts): begun, offered, turned down, carried out, built or broken off.
      const what = jointTitle({ kind: change.type, name: change.name, target: change.target, project: change.project, direction: change.direction }, t, text, country);
      const members = change.members.map(country).join(", ");
      const reason = change.reason ? t(`joint.reason.${change.reason}` as MessageKey) : "–";
      const target = country(change.target ?? "");
      switch (change.change) {
        case "begun":
          return t("change.joint.begun", { what, members });
        case "offered":
          return t("change.joint.offered", { what, by: country(change.by ?? change.members[0]) });
        case "refused":
          return t("change.joint.refused", { what, members, reason });
        case "built":
          return t("change.joint.built", { what, members, gdp: Math.round((change.gdp ?? 0) * 100) / 100 });
        case "ended":
          return t("change.joint.ended", { what, reason });
        case "done":
          if (change.km !== undefined) return t("change.joint.km", { what, members, km: Math.round(change.km * 10) / 10 });
          if (change.yielded !== undefined) return t(change.yielded ? "change.joint.yielded" : "change.joint.rejected", { what, target });
          return t("change.joint.done", { what, members });
      }
      return what;
    }
  }
}

/** A civil war's step, as a line of the news (engine/civilWar.ts). */
export function civilLine(change: Extract<AppliedChange, { kind: "civil" }>, country: (tag: string) => string, t: T): string {
  const vars = { country: country(change.country), rebels: country(change.rebels), by: change.by ? country(change.by) : "", n: change.n ?? 0, regions: change.regions ?? 0 };
  switch (change.change) {
    case "split":
      return t(`change.civil.split.${change.how ?? "rising"}` as MessageKey, vars);
    case "defected": {
      const to = change.side === "rebels" ? vars.rebels : vars.country;
      const men = (change.n ?? 0) >= 1 ? t("change.civil.defectedMen", { n: peopleShort(change.n ?? 0, t) }) : "";
      const land = change.regions ? t("change.civil.defectedRegions", { n: change.regions }) : "";
      return t("change.civil.defected", { to, what: [men, land].filter(Boolean).join(", ") });
    }
    case "volunteers":
      return t("change.civil.volunteers", { ...vars, side: change.side === "rebels" ? vars.rebels : vars.country, n: peopleShort(change.n ?? 0, t) });
    default:
      return t(`change.civil.${change.change}` as MessageKey, vars);
  }
}

/** A colony's step on its way, as a line of the news (engine/colonies.ts). */
export function colonyLine(
  change: Extract<AppliedChange, { kind: "colony" }>,
  country: (tag: string) => string,
  t: T,
  text: TextFn,
  date: (iso: string) => string = (iso) => iso,
  year = 0,
): string {
  const vars = { colony: text(change.name), country: country(change.country), of: country(change.of), movement: change.movement ? country(change.movement) : text(change.name) };
  if (change.change !== "independence") {
    const line = t(`change.colony.${change.change}` as MessageKey, vars);
    return change.change === "talks" && change.due ? t("change.colony.dueOn", { line, date: date(change.due) }) : line;
  }
  const line = t(`change.colony.independence.${change.how ?? "handover"}` as MessageKey, vars);
  // The calendar's first governments are written in English: the reader's language has the known ones' names.
  return change.leader && change.how !== "union" ? t("change.colony.led", { line, leader: text(leaderLineIn(change.leader, change.country, year)) }) : line;
}

/** A national movement's step, or its state's answer (engine/movements.ts), as a line of the news. */
export function nationalLine(change: Extract<AppliedChange, { kind: "national" }>, country: (tag: string) => string, t: T, text: TextFn, date: (iso: string) => string = (iso) => iso): string {
  const vars = { movement: text(change.name), country: country(change.country), of: country(change.of), yes: change.yes ?? 0 };
  const key =
    change.change === "vote"
      ? `change.national.vote.${!change.agreed ? "own" : change.passed ? "yes" : "no"}`
      : change.change === "referendum" && !change.agreed
        ? "change.national.referendum.own"
        : `change.national.${change.change}`;
  const line = t(key as MessageKey, vars);
  return change.due && (change.change === "released" || (change.change === "referendum" && change.agreed)) ? t("change.national.dueOn", { line, date: date(change.due) }) : line;
}

/** A union's republic on its way, or its centre's step (engine/republics.ts), as a line of the news. */
export function republicLine(change: Extract<AppliedChange, { kind: "republic" }>, country: (tag: string) => string, t: T, date: (iso: string) => string = (iso) => iso): string {
  const vars = { country: country(change.country), union: country(change.union) };
  if (change.change === "offered") return t(change.offer === "confederation" ? "change.republic.offered.confederation" : "change.republic.offered.treaty", vars);
  const line = t(`change.republic.${change.change}` as MessageKey, vars);
  return change.change === "declared" && change.due ? t("change.republic.dueOn", { line, date: date(change.due) }) : line;
}

/**
 * A front's movement: a share of a province won or lost, a new front, a
 * front pushed back. The ministers tell of the fronts when asked; the lists
 * of what changed leave them out and keep land that changed hands.
 */
export const isFrontMovement = (change: AppliedChange): boolean => change.kind === "contest" || (change.kind === "repel" && !change.settled);

/** What a turn lists as changed: everything but the fronts' movements. */
export const listedChanges = (applied: AppliedChange[]): AppliedChange[] => applied.filter((c) => !isFrontMovement(c));

/** The stages a turn's report tells after its story, in order (TurnReport). */
export const REPORT_STAGES = ["politics", "economy", "army", "world"] as const;
export type ReportStage = (typeof REPORT_STAGES)[number];

/**
 * A change of the war's map: land that changed hands, a front that moved
 * through a province, land the front left behind. The report counts them in
 * one line and leaves the telling to the army tab and the map.
 */
export const isFrontChange = (change: AppliedChange): boolean =>
  change.kind === "occupy" || (change.kind === "liberate" && !change.peaceful) || change.kind === "behind" || isFrontMovement(change);

/** How many provinces changed hands in a turn, and in how many more the front moved. */
export function frontCounts(applied: AppliedChange[]): { taken: number; moved: number } {
  const taken = new Set<string>();
  const moved = new Set<string>();
  for (const c of applied) {
    if ((c.kind === "occupy" || (c.kind === "liberate" && !c.peaceful)) && c.from !== c.to) taken.add(c.region);
    else if (c.kind === "contest" || (c.kind === "repel" && !c.settled)) moved.add(c.region);
  }
  for (const id of taken) moved.delete(id);
  return { taken: taken.size, moved: moved.size };
}

/**
 * The stage of the report a change belongs to: home politics (laws,
 * parliament, the cabinet, the street, the government's fate), the economy
 * (budget, money, deals, research, the numbers), the army (wars, truces,
 * captured weapons, the people a war takes) or the world (blocs, plans and
 * accords abroad, other governments, sanctions, borders redrawn by treaty).
 * The fronts' changes belong to none: they are counted (frontCounts).
 */
export function reportStage(change: AppliedChange, player: string, atWar: boolean): ReportStage | null {
  if (isFrontChange(change)) return null;
  switch (change.kind) {
    case "law":
    case "bill":
    case "order-lapsed":
    case "election":
    case "parliament":
    case "ministry":
    case "party":
    case "plot":
    case "cabinet":
    case "official":
    case "protest":
    case "repression":
    case "case":
    case "person":
    case "crackdown":
    case "demand":
    case "movement":
    case "intrigue":
    case "approval":
    case "proposals":
    case "rise":
    case "fate":
    case "exile":
    case "return":
    case "overthrown":
    case "identity":
      return "politics";
    case "leader":
    case "coup":
    case "vote":
    case "policy":
      return change.country === player ? "politics" : "world";
    case "crime":
      return change.by === player ? "politics" : "world";
    case "budget":
    case "funds":
    case "deal":
    case "research":
      return "economy";
    case "invention":
      return "world";
    case "energy":
      return change.country === player ? "economy" : "world";
    case "atom":
      return (change.change === "strike" || change.change === "ladder") && (change.country === player || change.against === player) ? "army" : change.country === player ? "economy" : "world";
    case "stats":
      return change.country === player ? "economy" : "world";
    case "war":
    case "peace":
    case "truce":
    case "truce-ended":
    case "word-void":
    case "order-undone":
    case "no-government":
    case "enter":
    case "captured":
    case "handed-arms":
      return "army";
    case "war-losses":
      return change.sides.some((s) => s.country === player) ? "army" : "world";
    case "population":
      return change.country === player ? (atWar ? "army" : "politics") : "world";
    case "civilians":
      return change.country === player ? "army" : "world";
    case "mobilisation":
      return "politics";
    case "exchange":
      return change.a === player || change.b === player ? "army" : "world";
    case "repatriation":
    case "camps":
      return change.by === player || change.of === player ? "army" : "world";
    // The player's own intelligence service: its networks, agents caught, reports checked or found planted (engine/intel.ts).
    case "intel":
    case "honours":
      return "politics";
    // A garrison home: the player's own forces or those on its land are its army's story.
    case "garrison":
      return change.by === player || change.in === player ? "army" : "world";
    case "strategy":
      return change.country === player ? "politics" : "world";
    case "treatment":
      return "army";
    case "emigration":
      return change.country === player || change.to === player ? (change.why === "draft" ? "army" : "politics") : "world";
    case "evasion":
      return change.country === player ? "army" : "world";
    case "generation":
      return change.country === player ? "politics" : "world";
    case "civil":
      // The player's own country's civil war is its army's story; recognition of its rebels its diplomacy's, which the report tells with the world.
      return change.country === player || change.rebels === player ? (change.change === "recognised" || change.change === "seat" ? "world" : "army") : "world";
    case "colony":
      // The player's own colonies are its politics, their wars its army's.
      return change.of === player ? (change.change === "rising" || change.change === "crushed" ? "army" : "politics") : "world";
    case "national":
      // The movements in the player's own state are its politics, force and their crushing its army's.
      return change.of === player ? (change.change === "force" || change.change === "crushed" ? "army" : "politics") : "world";
    case "republic":
      // The player's own union or republic is its politics; the rest the world's.
      return change.union === player || change.country === player ? "politics" : "world";
    case "joint":
      // The player's joint actions: an offensive or an operation the army's, a programme or a project the economy's, the rest the world's.
      if (!change.members.includes(player)) return "world";
      return change.type === "offensive" || change.type === "operation" ? "army" : change.type === "project" || change.type === "research" || change.type === "space" || change.type === "atom" ? "economy" : "world";
    default:
      return "world";
  }
}

/** Map changes first, then politics, then the numbers. */
export function sortChanges(changes: AppliedChange[]): AppliedChange[] {
  const rank: Record<AppliedChange["kind"], number> = {
    overthrown: -2, rise: -1.9, invention: 16.6, fate: -1.95, approval: 18.15, exile: -1, return: -1, capitulation: 1.8, terms: 1.9, offer: 1.95, provisional: 0.2, "new-country": 0, breakup: -0.5, war: 1, peace: 2, "word-void": 2.5, "order-undone": 2.6, "no-government": 2.65, truce: 3, "truce-ended": 4, annex: 5, liberate: 6, occupy: 7, behind: 7.5, contest: 8, repel: 9, alliance: 10, invitation: 11, "alliance-ended": 12, leave: 13, "summit-planned": 14, election: 15, coup: 15.2, vote: 15.4, party: 16, protest: 16.5, plot: 17, leader: 18, official: 18.2, enter: 1.5, accession: 10.5, plan: 14.2, "plan-end": 14.3, incident: 14.15, policy: 14.25, accord: 14.35, sanction: 14.5, envoy: 14.4, deal: 14.6, funds: 14.7, law: 16.8, bill: 16.7, "order-lapsed": 16.75, identity: 0.5, budget: 18.3, population: 18.5, stats: 19, research: 18.25, captured: 14.8, "handed-arms": 14.81, intrigue: 18.1, cabinet: 18.16, repression: 16.6, movement: 16.65, proposals: 18.155,
    outcry: 1.6, session: 1.7, resolution: 1.75, pledge: 10.6, aid: 14.75, space: 14.9, crime: 16.55, case: 16.58, person: 16.585, crackdown: 16.57, demand: 16.59, sport: 14.95, colony: 0.1, national: 0.12, republic: 0.12, garrison: 9.55, energy: 18.27, atom: 1.65, joint: 10.8,
    civil: 0.15, civilians: 18.45, "war-losses": 9.5, intel: 14.45, mobilisation: 16.52, parliament: 15.1, ministry: 18.17, strategy: 10.7,
    exchange: 14.82, repatriation: 14.84, camps: 14.86, honours: 16.53, treatment: 14.88, emigration: 18.52, evasion: 14.89, generation: 2.1,
  };
  return [...changes].sort((a, b) => rank[a.kind] - rank[b.kind]);
}

/**
 * Occupations of many provinces in one turn read as a list of dozens of
 * lines; they are grouped per recipient and former holder instead.
 */
export function groupTerritory(changes: AppliedChange[]): { lines: AppliedChange[]; groups: { kind: "annex" | "occupy" | "liberate" | "behind" | "leave"; from: string; to: string; regions: string[] }[] } {
  const groups = new Map<string, { kind: "annex" | "occupy" | "liberate" | "behind" | "leave"; from: string; to: string; regions: string[] }>();
  const lines: AppliedChange[] = [];
  for (const c of changes) {
    if (c.kind === "annex" || c.kind === "occupy" || c.kind === "liberate" || c.kind === "behind") {
      // Land a union's part takes with it as it goes (a peaceful "liberate"): a leave, told apart from a treaty's border.
      const kind = c.kind === "liberate" && c.peaceful ? "leave" : c.kind;
      const key = `${kind}|${c.from}|${c.to}`;
      const group = groups.get(key) ?? { kind, from: c.from, to: c.to, regions: [] };
      group.regions.push(c.region);
      groups.set(key, group);
    } else lines.push(c);
  }
  return { lines, groups: [...groups.values()] };
}
