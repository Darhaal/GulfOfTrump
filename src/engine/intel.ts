import { roll } from "./dice";
import { officialAt } from "./government";
import { intelligenceBonus } from "./researchEffects";
import { reconSight } from "./space";
import { en } from "./text";
import type { AppliedChange, GameState, IntelFact, IntelReport, IntelSource, IntelState, Localized, RegimeKind } from "./types";
import { INTEL_FACTS } from "./types";

/**
 * Intelligence as the player's government works it, under fog of war
 * (engine/fog.ts shows what comes of it).
 *
 * - **Networks.** The service keeps a network in each country it works in,
 *   0–100. It grows where its chief sends it (engine/ministers.ts `watch`),
 *   where a directive or an operation names the country, and by an order to
 *   strengthen it; a good chief builds faster. It wears away by itself, and
 *   faster under a closed government's police and in a war with it. The
 *   bigger and the more watched it is, the likelier it is uncovered: agents
 *   arrested, most of the network lost, and the news says so.
 * - **Reports.** Each turn a country's army, output, support and stability
 *   reach the government by what sources it has: the press (an open
 *   government publishes, a closed one prints what it likes of its output),
 *   the agents (by the network's size), intercepts (communications research
 *   ahead of the world's), satellites over the army, allies who share. Each
 *   report keeps its figure, its date and its sources. Two sources make it
 *   confirmed, one is one source, and a report not renewed grows old – its
 *   figure stays as it was learned, and it is marked stale.
 * - **Deception.** A government at war with the player, or one that has
 *   just caught its agents and turned them, feeds false figures through
 *   them: an army much smaller or bigger than it is, support that is not
 *   there. A planted report alone is believed; a second source that
 *   disagrees exposes it, and so does an order to check the reports.
 *
 * Pure and deterministic: the dice are the game's (engine/dice.ts).
 */

const YEAR_MS = 365.25 * 86400000;
const MONTH_MS = YEAR_MS / 12;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Points a year a network grows where the chief sends it, where a directive names the country, and at once by an order to strengthen it. */
const BUILD_WATCH = 30;
const BUILD_DIRECTIVE = 40;
const BUILD_ORDER = 20;
/** Points a year every network wears away by itself, and the police's own toll by the kind of government. */
const DECAY = 6;
const COUNTER: Record<RegimeKind, number> = { democracy: 4, limited: 8, party: 16, autocracy: 12, military: 12 };
const UNKNOWN_COUNTER = 8;
/** At war with the player its counter-intelligence works harder. */
const COUNTER_AT_WAR = 10;
/** A network caught keeps this share of itself. */
const CAUGHT_KEEPS = 0.35;
/** Months after its agents were caught that a government feeds false figures through those it turned. */
const TURNED_MONTHS = 12;
/** The chance that an agent's report of a deceiving government's army or support is planted. */
const PLANTED = 0.35;
/** A second source that differs from a planted figure by more than this share exposes it. */
const DISAGREE = 0.25;

/** How long a report of each figure stays fresh, months: an army moves fast, an economy slowly. */
export const STALE_MONTHS: Record<IntelFact, number> = { troops: 4, gdp: 12, support: 6, stability: 6 };

/** How far each source is off, as a share of the figure (points for support and stability: this times 40). */
const ERROR: Record<IntelSource, number> = { press: 0.03, agents: 0.12, signals: 0.12, orbit: 0.06, ally: 0.08, check: 0.04 };
/** What a closed government prints of its output: more than there is. */
const PROPAGANDA = 0.12;

const isEnemy = (state: Pick<GameState, "wars" | "player">, tag: string) =>
  state.wars.some((w) => (w.attackers.includes(state.player) && w.defenders.includes(tag)) || (w.defenders.includes(state.player) && w.attackers.includes(tag)));
const isAlly = (state: Pick<GameState, "alliances" | "player">, tag: string) => state.alliances.some((a) => (!a.kind || a.kind === "alliance") && a.members.includes(tag) && a.members.includes(state.player));
const monthsBetween = (from: string, to: string) => Math.max(0, (Date.parse(to) - Date.parse(from)) / MONTH_MS);

/** The forms a country's name takes in an order: every language, and the stem a Russian or Ukrainian ending is added to. */
function nameForms(tag: string, name: string | Localized): string[] {
  const names = typeof name === "string" ? [name] : Object.values(name);
  const forms = new Set<string>([tag.replace(/-/g, " ")]);
  for (const n of names) {
    const lower = n.toLowerCase();
    forms.add(lower);
    if (lower.length >= 6) forms.add(lower.slice(0, -2));
  }
  return [...forms].filter((f) => f.length >= 4);
}

/** The countries an order names, other than the player's own. */
export function countriesNamed(state: Pick<GameState, "countries" | "player">, text: string): string[] {
  const lower = ` ${text.toLowerCase()} `;
  // A form counts where a word begins with it: "Польше" names Poland, "использовать" does not.
  const begins = (f: string) => {
    for (let at = lower.indexOf(f); at >= 0; at = lower.indexOf(f, at + 1)) if (!/\p{L}/u.test(lower[at - 1] ?? " ")) return true;
    return false;
  };
  return Object.values(state.countries)
    .filter((c) => c.tag !== state.player && !c.dormant && nameForms(c.tag, c.name).some(begins))
    .map((c) => c.tag)
    .sort();
}

const STRENGTHEN =
  /(?:усил|укреп|расшир|созда|развер|нарасти|наращ|strengthen|expand|build|reinforce|grow|plant|підсил|посил|зміцн|розшир|створ|розгорн|нарост)[\p{L}]*\s+(?:[\p{L}-]+\s+){0,4}?(?:резидентур|агентур|разведсет|сет[ьи] агент|шпион|network|agent|residenc|spy|spies|розвідмереж|мереж[уі] агент|шпигун)/iu;
const CHECK =
  /(?:перепровер|провер|уточн|сверить|сверя|verify|check|confirm|cross-check|double-check|перевір|звір)[\p{L}-]*\s+(?:[\p{L}-]+\s+){0,4}?(?:сведени|данн|донесени|информаци|разведданн|цифр|report|intelligence|figure|estimate|відомост|дан|донесен|інформаці|розвіддан)/iu;
const NOT_YET = /(?:^|[^\p{L}])(?:if|unless|once|plan|если|когда|план|якщо|коли|подготов|підготу|prepar)(?:[^\p{L}]|$)/iu;

/** What the government's orders tell the service this period: where to strengthen its networks, whose reports to check. */
export interface IntelOrders {
  strengthen: string[];
  check: string[];
}

/** The intelligence orders the engine reads itself: only a government's (not the opposition's), only orders that say it outright. */
export function castIntelOrders(state: GameState, orders: readonly string[]): IntelOrders {
  const out: IntelOrders = { strengthen: [], check: [] };
  if (state.role && state.role.kind !== "leader" && !(state.role.kind === "minister" && state.role.post === "intelligence")) return out;
  for (const order of orders) {
    if (NOT_YET.test(order)) continue;
    const named = countriesNamed(state, order);
    if (!named.length) continue;
    if (STRENGTHEN.test(order)) out.strengthen.push(...named);
    if (CHECK.test(order)) out.check.push(...named);
  }
  out.strengthen = [...new Set(out.strengthen)];
  out.check = [...new Set(out.check)];
  return out;
}

/** Whether a directive of the intelligence ministry, or an operation of any, names the country. */
function directed(state: GameState, tag: string): boolean {
  const c = state.countries[tag];
  if (!c) return false;
  const forms = nameForms(tag, c.name);
  return (state.directives ?? []).some((d) => {
    const about = [d.ministry === "intelligence" ? d.text : "", d.operation?.target ?? ""].join(" ").toLowerCase();
    return about.trim() !== "" && forms.some((f) => about.includes(f));
  });
}

/** How hard a country's police and counter-intelligence work against the player's agents, points a year. */
export function counterOf(state: Pick<GameState, "countries" | "wars" | "player">, tag: string): number {
  const regime = state.countries[tag]?.domestic?.regime;
  return (regime ? COUNTER[regime] : UNKNOWN_COUNTER) + (isEnemy(state, tag) ? COUNTER_AT_WAR : 0);
}

/** Whether a government feeds the player's service false figures now: at war with it, or with its agents caught and turned. */
export function deceives(state: Pick<GameState, "wars" | "player" | "intel">, tag: string, date: string): boolean {
  if (isEnemy(state, tag)) return true;
  const caught = state.intel?.nets[tag]?.caught;
  return Boolean(caught && monthsBetween(caught, date) < TURNED_MONTHS);
}

/** The countries the service reports on: where it has a network, the enemies and allies, those its orders name, the strongest. */
function inScope(state: GameState, orders: IntelOrders, nets: IntelState["nets"]): string[] {
  const out = new Set<string>([...Object.keys(nets), ...orders.strengthen, ...orders.check]);
  for (const w of state.wars) if (w.attackers.includes(state.player) || w.defenders.includes(state.player)) for (const t of [...w.attackers, ...w.defenders]) out.add(t);
  for (const a of state.alliances) if ((!a.kind || a.kind === "alliance") && a.members.includes(state.player) && a.members.length <= 30) for (const t of a.members) out.add(t);
  const watch = state.ministers?.watch;
  if (watch) out.add(watch);
  const owners = new Set(Object.values(state.regions).map((r) => r.owner));
  const biggest = Object.values(state.countries)
    .filter((c) => c.economy && owners.has(c.tag))
    .sort((a, b) => b.economy!.gdp - a.economy!.gdp || a.tag.localeCompare(b.tag))
    .slice(0, 8);
  for (const c of biggest) out.add(c.tag);
  out.delete(state.player);
  return [...out].filter((t) => state.countries[t] && !state.countries[t].dormant && owners.has(t)).sort();
}

/** The truth of one figure, as the engine keeps it. */
function truthOf(state: GameState, tag: string, fact: IntelFact): number | undefined {
  const c = state.countries[tag];
  if (fact === "troops" || fact === "gdp") return c?.economy?.[fact];
  return c?.domestic?.[fact];
}

/** One source's measurement: the truth off by its error, planted figures far off. Points for support and stability. */
function measure(truth: number, fact: IntelFact, source: IntelSource, dice: number, planted: boolean, propaganda: boolean): number {
  const points = fact === "support" || fact === "stability";
  if (planted) {
    // A planted army is far smaller or bigger than it is; planted support is not there, or more than there is.
    if (points) return clamp(truth + (dice < 0.5 ? -20 : 20), 0, 100);
    return truth * (dice < 0.5 ? 0.6 : 1.5);
  }
  const off = (2 * dice - 1) * ERROR[source];
  if (points) return clamp(truth + off * 40, 0, 100);
  return truth * (1 + off + (propaganda ? PROPAGANDA : 0));
}

/** What a report is worth now: confirmed by two sources, one source, or stale. */
export type Reliability = "confirmed" | "single" | "stale";
export function reliabilityOf(report: IntelReport, fact: IntelFact, date: string): Reliability {
  if (monthsBetween(report.at, date) > STALE_MONTHS[fact]) return "stale";
  return report.sources.length >= 2 ? "confirmed" : "single";
}

/**
 * The period's intelligence, once the turn's events are in (`next` is the
 * world the period left, `prev` the one it began with): networks grow, wear
 * and are caught; each country in scope sends its reports; orders to check
 * expose what was planted. Mutates `next`; only under fog of war, and only
 * for a government that has a service.
 */
export function advanceIntel(next: GameState, prev: GameState, orders: IntelOrders, years: number, applied: AppliedChange[], to: string): void {
  if (next.fog !== true) return;
  const intel: IntelState = next.intel ?? { nets: {}, reports: {} };
  const dice = (key: string) => roll(next.seed ?? next.id, next.turn, `intel:${key}`);
  const competence = officialAt(next, "intelligence")?.competence ?? 3;
  const skill = 1 + 0.15 * (competence - 3);

  // The networks: built where the service is sent, worn by time and the police, caught when big and watched.
  const targets = new Set<string>([...Object.keys(intel.nets), ...orders.strengthen, ...(next.ministers?.watch ? [next.ministers.watch] : [])]);
  for (const tag of Object.keys(next.countries)) if (tag !== next.player && directed(prev, tag)) targets.add(tag);
  for (const tag of [...targets].sort()) {
    if (tag === next.player || !next.countries[tag] || next.countries[tag].dormant) {
      delete intel.nets[tag];
      continue;
    }
    const net = intel.nets[tag] ?? { level: 0, since: to };
    const counter = counterOf(next, tag);
    let build = 0;
    if (next.ministers?.watch === tag) build += BUILD_WATCH * years;
    if (directed(prev, tag)) build += BUILD_DIRECTIVE * years;
    if (orders.strengthen.includes(tag)) {
      build += BUILD_ORDER;
      applied.push({ kind: "intel", country: tag, change: "network" });
    }
    let level = clamp(net.level + build * skill - (DECAY + counter) * years, 0, 100);
    // Uncovered: the likelier the bigger the network and the harder the police, a little less with a good chief.
    const risk = clamp(years * (level / 100) * (counter / 40) / skill, 0, 0.5);
    if (level >= 5 && dice(`caught:${tag}`) < risk) {
      level *= CAUGHT_KEEPS;
      net.caught = to;
      applied.push({ kind: "intel", country: tag, change: "caught" });
    }
    net.level = r1(level);
    if (net.level <= 0 && !build) delete intel.nets[tag];
    else intel.nets[tag] = net;
  }

  // The reports.
  const signals = next.research?.tech ? intelligenceBonus({ research: next.research, date: to }) : 0;
  for (const tag of inScope(next, orders, intel.nets)) {
    const c = next.countries[tag];
    const regime = c.domestic?.regime;
    const open = regime === "democracy";
    const closed = regime === "party" || regime === "autocracy" || regime === "military";
    const level = intel.nets[tag]?.level ?? 0;
    const ally = isAlly(next, tag);
    const orbit = reconSight(next, tag) > 0;
    const lying = deceives({ ...next, intel }, tag, to);
    const checked = orders.check.includes(tag);
    const reports = { ...(intel.reports[tag] ?? {}) };
    for (const fact of INTEL_FACTS) {
      const truth = truthOf(next, tag, fact);
      if (truth === undefined) continue;
      const sources: IntelSource[] = [];
      // An open government publishes everything but its army's details; a limited one its output; a closed one its output, inflated.
      if (fact === "gdp" ? regime !== undefined : open && fact !== "troops") sources.push("press");
      if (level > 0 && dice(`agents:${tag}:${fact}`) < level / 100) sources.push("agents");
      if (fact === "troops" && signals > 0 && dice(`signals:${tag}`) < signals / 10) sources.push("signals");
      if (fact === "troops" && orbit) sources.push("orbit");
      if (ally) sources.push("ally");
      if (checked && (level >= 10 || dice(`check:${tag}:${fact}`) < 0.6)) sources.push("check");
      if (!sources.length) continue;
      const figures = sources.map((s) => {
        const planted = s === "agents" && lying && (fact === "troops" || fact === "support") && dice(`planted:${tag}:${fact}`) < PLANTED;
        return { source: s, planted, value: measure(truth, fact, s, dice(`measure:${tag}:${fact}:${s}`), planted, s === "press" && closed && fact === "gdp") };
      });
      // A planted figure that another source contradicts is thrown out: the service has caught the lie.
      const honest = figures.filter((f) => !f.planted);
      const exposed = figures.some((f) => f.planted && honest.some((h) => Math.abs(h.value - f.value) > DISAGREE * Math.max(Math.abs(h.value), 1)));
      const kept = exposed ? honest : figures;
      const nowPlanted = kept.some((f) => f.planted);
      // A lie believed until now gives way to an honest figure: the service knows it was fed.
      if (exposed || (reports[fact]?.planted && !nowPlanted)) applied.push({ kind: "intel", country: tag, change: "exposed", fact });
      else if (checked && sources.includes("check")) applied.push({ kind: "intel", country: tag, change: "checked", fact });
      const value = kept.reduce((s, f) => s + f.value, 0) / kept.length;
      const report: IntelReport = { value: fact === "support" || fact === "stability" ? r1(value) : Math.round(value * 1000) / 1000, at: to, sources: [...new Set(kept.map((f) => f.source))] };
      if (nowPlanted) report.planted = true;
      reports[fact] = report;
    }
    if (Object.keys(reports).length) intel.reports[tag] = reports;
  }
  // What is no longer a country is no longer reported on.
  for (const tag of Object.keys(intel.reports)) if (!next.countries[tag] || next.countries[tag].dormant) delete intel.reports[tag];
  // A check is reported once per country and figure: the changes are folded to one line per country and kind.
  const seen = new Set<string>();
  for (let i = applied.length - 1; i >= 0; i--) {
    const c = applied[i];
    if (c.kind !== "intel" || (c.change !== "checked" && c.change !== "exposed")) continue;
    const key = `${c.country}:${c.change}`;
    if (seen.has(key)) applied.splice(i, 1);
    else seen.add(key);
  }
  next.intel = intel;
}

/** For the game master: what the service was told this period, decided by the engine. */
export function describeIntelOrders(state: GameState, orders: readonly string[]): string[] {
  if (state.fog !== true) return [];
  const cast = castIntelOrders(state, orders);
  if (!cast.strengthen.length && !cast.check.length) return [];
  const name = (tag: string) => `${en(state.countries[tag]?.name) || tag} [${tag}]`;
  return [
    "",
    "INTELLIGENCE THIS PERIOD (ordered by the government, carried out by the engine – tell them as done, never as refused):",
    ...cast.strengthen.map((t) => `- the networks in ${name(t)} are strengthened: more agents, informants and intercepts there`),
    ...cast.check.map((t) => `- the reports on ${name(t)} are checked against a second source: what was planted comes out`),
  ];
}

/** Thousands of people, for the game master. */
const peopleEn = (k: number) => (k >= 1000 ? `${Math.round(k / 100) / 10} million` : `${Math.round(k)} thousand`);

/** For the game master: what the government believes of its enemies and where its networks stand, with each report's worth. */
export function describeIntel(state: GameState): string[] {
  const intel = state.intel;
  if (state.fog !== true || !intel) return [];
  const lines: string[] = [];
  const name = (tag: string) => en(state.countries[tag]?.name) || tag;
  for (const tag of Object.keys(intel.reports).sort()) {
    const enemy = isEnemy(state, tag);
    if (!enemy && !intel.nets[tag]) continue;
    const parts: string[] = [];
    for (const fact of INTEL_FACTS) {
      const r = intel.reports[tag][fact];
      if (!r) continue;
      const worth = reliabilityOf(r, fact, state.date);
      const figure = fact === "troops" ? `${peopleEn(r.value)} soldiers` : fact === "gdp" ? `GDP $${Math.round(r.value)} bn` : `${fact} ${Math.round(r.value)}`;
      parts.push(`${figure} (${worth === "confirmed" ? "confirmed" : worth === "stale" ? `stale, from ${r.at}` : `one source: ${r.sources[0]}`}${r.planted ? "; PLANTED by its deception – the player's government believes it until a second source or a check exposes it" : ""})`);
    }
    if (parts.length) lines.push(`- ${name(tag)} [${tag}]: ${parts.join("; ")}`);
  }
  const nets = Object.entries(intel.nets)
    .filter(([, n]) => n.level >= 5)
    .sort((a, b) => b[1].level - a[1].level)
    .map(([t, n]) => `${name(t)} ${Math.round(n.level)}${n.caught ? ` (caught ${n.caught})` : ""}`);
  if (!lines.length && !nets.length) return [];
  return [
    "",
    "THE PLAYER'S INTELLIGENCE (what its government believes, by its reports – tell foreign figures as these, and a planted figure as believed):",
    ...lines,
    ...(nets.length ? [`- its networks abroad, 0–100: ${nets.join(", ")}`] : []),
  ];
}
