import { roll } from "./dice";
import { BREAKTHROUGHS, breakthroughOf, investment, liftOutput, monthOfYear, researchMoney, sizeOf, type Breakthrough } from "./research";
import { knownAhead, knownYear, outputBonus, yearFraction } from "./researchEffects";
import { allied, greatPowers, landHolders, powers, warBetween } from "./relations";
import { getScenario } from "./scenarios";
import { researchEffortOf } from "./researchEffort";
import { researchLean } from "./strategyRules";
import { en } from "./text";
import { RESEARCH_DIRECTIONS, type AppliedChange, type CountryState, type CountryTech, type GameState, type InventionRefusal, type ResearchDirection, type ResearchDone } from "./types";
import { clamp, round2 } from "./num";

/**
 * Technology without a tree. The seven directions of research
 * (engine/research.ts) are fields of knowledge, each with the year it has
 * reached; a breakthrough is not a date on a list any more. It is found
 * where knowledge, the neighbouring fields, money and need have come
 * together – and history says about when, not on which day:
 *
 * - a breakthrough comes **within reach** three years of knowledge before
 *   the year history made it, and from then on has a chance every turn,
 *   rising as the field closes on it: the fields it draws on must be near
 *   it too (radar wants signals and physics, not gunnery alone), the money
 *   and the minister count, a war hastens what armies need and a siege what
 *   a cut-off economy needs, and what another country has already made is
 *   far easier to make again – while to be the first in the world takes
 *   laboratories on the scale of the largest: a small country follows more
 *   often than it leads;
 * - made early, it carries its field forward; not made when the field's
 *   knowledge has passed it, the field's **effect waits** at its year – the
 *   laboratories know more than the factories can use – and is all there the
 *   day the thing is found. Three years after the world has it, it is taken
 *   over from abroad;
 * - the **world** is not on rails either: each country that matters keeps
 *   its own knowledge, ahead of the pace it began at or behind it as its
 *   army's and industry's money moves, with what its strategies lean on
 *   (engine/strategy.ts); its weapons and its output follow; and the first
 *   to make each breakthrough is whoever was ready and lucky – in the
 *   historical mode, whoever history says, on history's day;
 * - the player's government may order something **invented that is on no
 *   list**: the game master names it and the field it belongs to, and the
 *   engine decides whether the laboratories were ready, and gives what the
 *   field gives.
 *
 * Pure and seeded: the dice come from the game's seed, the turn and the
 * breakthrough.
 */

/** Years of knowledge before a breakthrough's own year at which it comes within reach. */
export const WINDOW = 3;
/** The chance a year of a breakthrough whose field has reached its year, with everything else as usual. */
const HAZARD = 0.6;
/**
 * The world's mean lag, years, between a technology's invention and its first use in a country, by the technology's year:
 * WIPO Economic Research Working Paper 91, "How do new technologies diffuse?" (2025, 31 technologies in 139 countries over
 * two centuries, https://www.wipo.int/edocs/pubdocs/en/wipo-pub-econstat-wp-91-en-how-do-new-technologies-diffuse.pdf),
 * table 4, column 1 (p. 22): log(lag) = 4.350 − 0.0111 × (year of invention − 1820), the world sample – some 40 years
 * for a technology of 1880, 19 for one of 1945, 9 for one of 2015 (the abstract: lags "declined from 50 years (pre-1950)
 * to 15 years (post-2000)"). Bounded by the technologies' own mean lags in its table 1 (p. 15): two years for 4G (2009),
 * 117 for the spindle (1779).
 *
 * Technologies invented after 1990 spread far faster (table 5, p. 23): their lag falls 5.70% a year of vintage in the world
 * sample (column 2, n = 90, p < 0.01), against 0.92% for those before 1990 (column 1). From 1990 the lag therefore falls at
 * that rate from table 4's value for 1990 (about 12 years) – a kink, not a jump: the column's own constant (11.96) is
 * fitted on the 2G/3G/4G era alone. Some 4 years for a technology of 2009, 2.8 for one of 2015. The split by country
 * group (advanced 6.99%, developing 5.44%) is not used: the advanced fit rests on 12 observations (p < 0.1, which the
 * paper asks to read with caution), and a country's own lag already follows its research money and ties (adoptYears).
 */
export const VINTAGE_LAG = { constant: 4.35, slope: -0.0111, from: 1820, after: { year: 1990, slope: -0.057 } } as const;
export const VINTAGE_BOUNDS: [number, number] = [2, 117];
export function vintageLag(year: number): number {
  const { after } = VINTAGE_LAG;
  const log = VINTAGE_LAG.constant + VINTAGE_LAG.slope * (Math.min(year, after.year) - VINTAGE_LAG.from) + after.slope * Math.max(0, year - after.year);
  return clamp(Math.exp(log), VINTAGE_BOUNDS[0], VINTAGE_BOUNDS[1]);
}
/**
 * The share of its vintage's mean lag in which a power with the usual research money and ties takes a breakthrough over
 * from abroad: the leading adopters (the United States and the United Kingdom, HBS above) came far ahead of the 166
 * countries' mean – a calibration. It gives the Soviet Union the bomb about four years after the United States, as in 1949.
 */
const ADOPT_SHARE = 0.25;
/** The bounds of the lag, as shares of its vintage's mean: a tenth of it at best, half as long again at worst. */
const ADOPT_BOUNDS: [number, number] = [0.1, 1.5];
/** How ties to the world's first change the lag: an ally takes it over in half the time, an enemy at war in twice. */
const ADOPT_TIES = { allied: 0.5, war: 2 } as const;

/**
 * Years after the world's first at which a country takes a breakthrough of `year` over from abroad without finding it
 * again: its vintage's lag (vintageLag) shortened by ties to the first and by research money (`ratio`, engine/research.ts
 * researchMoney), within its vintage's bounds.
 */
export function adoptYears(state: Pick<GameState, "alliances" | "wars">, tag: string, first: string | undefined, year: number, ratio: number): number {
  const mean = vintageLag(year);
  const ties = first && allied(state, tag, first) ? ADOPT_TIES.allied : first && warBetween(state, tag, first) ? ADOPT_TIES.war : 1;
  return round2(clamp((mean * ADOPT_SHARE * ties) / Math.sqrt(Math.max(ratio, 1 / 3)), mean * ADOPT_BOUNDS[0], mean * ADOPT_BOUNDS[1]));
}
/** How much of the way to a breakthrough made early its field is carried. */
const CARRIED = 0.5;
/** A direction this many years ahead of its usual pace goes at half of what its money buys; behind it, the world's knowledge leaks in. */
const LEAD_DRAG = 10;
const DIFFUSION = 0.1;
/** The furthest a country's knowledge is kept from the pace it began at, years. */
const MAX_AHEAD = 8;
/** What a year of industrial knowledge ahead adds to a country's output (engine/researchEffects.ts industryOutput). */
const OUTPUT_A_YEAR = 0.015;

const round4 = (v: number) => Math.round(v * 10000) / 10000;

/** What a breakthrough draws on beside its own field, and what makes it urgent. */
interface Draw {
  on: ResearchDirection[];
  need?: "war" | "siege";
}

/** A direction's usual neighbours, for the breakthroughs with none of their own below. */
const USUAL: Record<ResearchDirection, Draw> = {
  military: { on: ["industry", "science"], need: "war" },
  industry: { on: ["science", "communications"] },
  agriculture: { on: ["science", "industry"] },
  medicine: { on: ["science"] },
  science: { on: ["communications"] },
  communications: { on: ["science", "industry"] },
  strategic: { on: ["science", "industry"] },
};

/** The neighbouring fields of the breakthroughs that have their own: what history shows each came out of. */
const DRAWS: Record<string, Draw> = {
  tanks: { on: ["industry"], need: "war" },
  radar: { on: ["communications", "science"], need: "war" },
  jets: { on: ["industry", "science"], need: "war" },
  sam: { on: ["strategic", "communications"], need: "war" },
  "missile-ships": { on: ["strategic", "industry"], need: "war" },
  precision: { on: ["communications", "science"], need: "war" },
  drones: { on: ["communications", "industry"], need: "war" },
  "night-vision": { on: ["communications", "science"], need: "war" },
  "armed-drones": { on: ["communications", "strategic"], need: "war" },
  stealth: { on: ["science", "communications"], need: "war" },
  loitering: { on: ["communications", "industry"], need: "war" },
  swarms: { on: ["communications", "science"], need: "war" },
  synthetics: { on: ["science"], need: "siege" },
  "mass-production": { on: ["military", "communications"], need: "war" },
  "nuclear-power": { on: ["science", "strategic"] },
  automation: { on: ["communications", "science"] },
  robots: { on: ["communications", "science"] },
  cad: { on: ["communications", "science"] },
  renewables: { on: ["science"], need: "siege" },
  "industrial-ai": { on: ["communications", "science"] },
  nitrogen: { on: ["industry", "science"], need: "siege" },
  tractors: { on: ["industry"] },
  "gm-crops": { on: ["science", "medicine"] },
  "precision-farming": { on: ["communications", "strategic"] },
  "gene-edited": { on: ["science", "medicine"] },
  transfusion: { on: ["science"], need: "war" },
  antibiotics: { on: ["science", "industry"], need: "war" },
  ct: { on: ["communications", "science"] },
  biotech: { on: ["science", "communications"] },
  mrna: { on: ["science", "industry"] },
  quantum: { on: [] },
  fission: { on: [] },
  "big-science": { on: ["strategic", "industry"], need: "war" },
  supercomputers: { on: ["communications", "industry"] },
  "space-telescopes": { on: ["strategic", "communications"] },
  "quantum-computers": { on: ["communications"] },
  "ai-science": { on: ["communications"] },
  computing: { on: ["science", "military"], need: "war" },
  chips: { on: ["science", "industry"] },
  internet: { on: ["science", "strategic"] },
  ai: { on: ["science", "industry"] },
  "liquid-rockets": { on: ["science"] },
  rockets: { on: ["science", "industry"], need: "war" },
  satellites: { on: ["communications", "science"] },
  spaceflight: { on: ["medicine", "communications"] },
  moon: { on: ["industry", "communications"] },
  gps: { on: ["communications", "science"] },
  reusable: { on: ["industry", "communications"] },
  hypersonic: { on: ["military", "science"], need: "war" },
};

/** What a breakthrough draws on. */
export const drawOf = (b: Pick<Breakthrough, "id" | "direction">): Draw => DRAWS[b.id] ?? USUAL[b.direction];

/**
 * Who made each first, as history had it: the historical mode's makers. Where the country is not in the game, or is
 * the player's, the best placed of the others makes it.
 */
export const MADE_BY: Record<string, string> = {
  tanks: "uk",
  radar: "uk",
  jets: "germany",
  "assault-rifles": "ussr",
  supersonic: "usa",
  sam: "ussr",
  precision: "usa",
  drones: "israel",
  "armed-drones": "usa",
  stealth: "usa",
  synthetics: "germany",
  "mass-production": "usa",
  "nuclear-power": "ussr",
  automation: "usa",
  robots: "japan",
  cad: "usa",
  nitrogen: "germany",
  tractors: "usa",
  hybrid: "usa",
  insulin: "canada",
  sulfa: "germany",
  antibiotics: "usa",
  polio: "usa",
  transplants: "south-africa",
  ct: "uk",
  quantum: "germany",
  fission: "germany",
  "big-science": "usa",
  supercomputers: "usa",
  "space-telescopes": "usa",
  "quantum-computers": "usa",
  radio: "usa",
  television: "uk",
  computing: "usa",
  chips: "usa",
  pc: "usa",
  mobile: "usa",
  internet: "usa",
  smartphones: "usa",
  ai: "usa",
  "liquid-rockets": "usa",
  rockets: "germany",
  satellites: "ussr",
  spaceflight: "ussr",
  moon: "usa",
  gps: "usa",
  reusable: "usa",
  hypersonic: "russia",
  mrna: "usa",
};

type TechState = Pick<GameState, "research" | "date" | "countries" | "player" | "scenarioId" | "officials" | "wars"> & Partial<Pick<GameState, "inventions" | "variant" | "sanctions" | "mode">>;

/** The year the game began in: what history had made by then is the world's, and nobody's to find. */
const startYear = (state: Pick<GameState, "scenarioId"> & Partial<Pick<GameState, "variant">>): number => yearFraction(getScenario(state.scenarioId, state.variant).startDate);

/** How near a field must be: nothing short of the window, rising to the full chance at the breakthrough's own year, and more past it. */
const ramp = (near: number): number => (near < -WINDOW ? 0 : near <= 0 ? ((near + WINDOW) / WINDOW) ** 2 : Math.min(2.5, 1 + 0.5 * near));
/** What a neighbouring field gives: a tenth for every year it is ahead of the breakthrough's year or behind it, within bounds. */
const backing = (level: number, year: number): number => clamp(1 + 0.1 * (level - year), 0.4, 1.25);

/** The breakthroughs still to be found in this game: made after it began, the bomb (its programme's) left out. */
function open(state: Pick<GameState, "scenarioId"> & Partial<Pick<GameState, "variant">>): Breakthrough[] {
  const from = startYear(state);
  return BREAKTHROUGHS.filter((b) => !b.bomb && b.year > from);
}

/** Who in the world made a breakthrough first, and when: the game's record, or history's own day for what was made before the game. */
export function worldFirst(state: Pick<GameState, "scenarioId"> & Partial<Pick<GameState, "inventions" | "variant">>, b: Breakthrough): { by?: string; date: string } | null {
  const made = state.inventions?.[b.id];
  if (made) return made;
  return b.year <= startYear(state) ? { date: monthOfYear(b.year) } : null;
}

const atWar = (state: Pick<GameState, "wars">, tag: string): boolean => state.wars.some((w) => w.attackers.includes(tag) || w.defenders.includes(tag));
const besieged = (state: Pick<GameState, "countries"> & Partial<Pick<GameState, "sanctions">>, tag: string): boolean =>
  new Set((state.sanctions ?? []).filter((s) => s.against === tag).map((s) => s.by)).size >= 2 || (state.countries[tag]?.economy?.tradeCut ?? 0) > 0.1;

/** Whether what makes a breakthrough urgent presses on a country now. */
const pressed = (state: Pick<GameState, "wars" | "countries"> & Partial<Pick<GameState, "sanctions">>, tag: string, need: Draw["need"]): boolean =>
  need === "war" ? atWar(state, tag) : need === "siege" ? besieged(state, tag) : false;

/** How much easier it is to make what the world already has: twice at once, more with every year it has been known. */
function knownFactor(first: { by?: string; date: string } | null, tag: string, now: number): number {
  if (!first || first.by === tag) return 1;
  const since = now - yearFraction(first.date);
  return since < 0 ? 1 : Math.min(5, 2 + since);
}

/** A breakthrough as the player's laboratories stand to it. */
export interface Reach {
  breakthrough: Breakthrough;
  /** The chance it is made within a year as things stand, 0–1. */
  chance: number;
  /** Years of knowledge its own field is short of its year (0 once reached). */
  short: number;
  /** The neighbouring fields that hold it back, with the years each is behind its year. */
  lacks: { direction: ResearchDirection; years: number }[];
  /** The field's money buys less than history's pace. */
  thin: boolean;
  /** What hastens it now. */
  pressed?: "war" | "siege";
  /** The world has it already: who made it first (unknown for what history made before the game), and when. */
  known?: { by?: string; date: string };
  /** The field's effect waits for it. */
  held: boolean;
}

/** The yearly rate at which the player's laboratories make a breakthrough, with what it is made of. */
function playerRate(state: TechState, b: Breakthrough): { rate: number; near: number; reach: Omit<Reach, "chance" | "breakthrough"> } {
  const now = yearFraction(state.date);
  const near = knownYear(state, b.direction) - b.year;
  const draw = drawOf(b);
  const lacks: Reach["lacks"] = [];
  let support = 1;
  for (const d of draw.on) {
    const level = knownYear(state, d);
    support *= backing(level, b.year);
    // Named where it is what holds the breakthrough back: behind the breakthrough's year, and behind the field itself –
    // fields that come up to it in step lack nothing of each other.
    if (level < Math.min(b.year, knownYear(state, b.direction)) - 0.75) lacks.push({ direction: d, years: round2(b.year - level) });
  }
  const money = clamp(investment(state, b.direction), 0.5, 1.6);
  const urgent = pressed(state, state.player, draw.need);
  const first = worldFirst(state, b);
  const known = first && first.by !== state.player && yearFraction(first.date) <= now ? first : undefined;
  // What nobody has made yet takes laboratories on the scale of the largest (engine/research.ts sizeOf, 0.4–1, squared):
  // Brazil of 1950 does not light the first atomic power station. What the world has is everybody's to make again.
  const scale = known ? 1 : sizeOf(state) ** 2;
  const rate = HAZARD * ramp(near) * support * money * scale * (urgent ? 1.5 : 1) * knownFactor(first, state.player, now);
  return {
    rate: Math.min(4, rate),
    near,
    reach: { short: round2(Math.max(0, -near)), lacks, thin: money < 0.9, ...(urgent && draw.need ? { pressed: draw.need } : {}), ...(known ? { known } : {}), held: state.research?.held?.[b.direction] === b.year },
  };
}

/**
 * What is close: the breakthroughs within the player's reach, the likeliest
 * first, each with its chance a year and what it lacks. `direction`: only
 * that field's.
 */
export function withinReach(state: TechState, direction?: ResearchDirection): Reach[] {
  if (!state.research?.tech) return [];
  const made = new Set(state.research.done.map((d) => d.id));
  const out: Reach[] = [];
  for (const b of open(state)) {
    if (made.has(b.id) || (direction && b.direction !== direction)) continue;
    const r = playerRate(state, b);
    if (r.near < -WINDOW) continue;
    out.push({ breakthrough: b, chance: round2(1 - Math.exp(-r.rate)), ...r.reach });
  }
  return out.sort((x, y) => y.chance - x.chance || x.breakthrough.year - y.breakthrough.year);
}

/** The next breakthrough of a direction, whether within reach yet or not: what the science panel shows under it. */
export function nextOf(state: TechState, direction: ResearchDirection): Reach | null {
  if (!state.research?.tech) return null;
  const made = new Set(state.research.done.map((d) => d.id));
  const b = open(state).find((x) => x.direction === direction && !made.has(x.id));
  if (!b) return null;
  const r = playerRate(state, b);
  return { breakthrough: b, chance: round2(1 - Math.exp(-r.rate)), ...r.reach };
}

/**
 * The player's breakthroughs over a turn of `years` ending on `to`, after
 * its research has moved (engine/research.ts advanceResearch, and the joint
 * laboratories'): each within reach is made by its chance; one the world has
 * had for its lag (adoptYears) is taken over; one made early carries its field
 * forward; and a field whose knowledge has passed a breakthrough not made
 * yet works at that breakthrough's year until it is. The economy's level
 * follows what that does to industry and communications. Mutates `next`.
 */
export function makeBreakthroughs(next: GameState, years: number, applied: AppliedChange[], to: string): void {
  const research = next.research;
  if (!research?.shares || !research.tech || years <= 0) return;
  const game = next.seed ?? next.id;
  const now = yearFraction(to);
  const economy = next.countries[next.player]?.economy;
  const was = outputBonus({ research, date: to });
  const tech = { ...research.tech };
  const moneyRatio = researchMoney(next).ratio;
  const done: ResearchDone[] = [...research.done];
  const made = new Set(done.map((d) => d.id));
  const inventions = { ...(next.inventions ?? {}) };
  const held: Partial<Record<ResearchDirection, number>> = {};
  const view = (): TechState => ({ ...next, date: to, research: { ...research, tech, done }, inventions });
  const todo = open(next);
  for (const d of RESEARCH_DIRECTIONS) {
    for (const b of todo) {
      if (b.direction !== d || made.has(b.id)) continue;
      const r = playerRate(view(), b);
      // The list is in history's order: what comes after one out of reach is further still.
      if (r.near < -WINDOW) break;
      const first = worldFirst({ ...next, inventions }, b);
      const found = roll(game, next.turn, `breakthrough:${b.id}`) < 1 - Math.exp(-r.rate * years);
      const abroad = first && first.by !== next.player && now - yearFraction(first.date) >= adoptYears(next, next.player, first.by, b.year, moneyRatio) ? first : null;
      if (!found && !abroad) continue;
      const at = now - years * roll(game, next.turn, `breakthrough:${b.id}:when`);
      const date = monthOfYear(at);
      // Found ahead of its time, it carries the field half of the way to it.
      if (found && r.near < 0) tech[d] = round4(tech[d] - CARRIED * r.near);
      const entry: ResearchDone = { id: b.id, date, ...(found && !first ? { first: true } : {}), ...(!found && abroad?.by ? { from: abroad.by } : {}) };
      done.push(entry);
      made.add(b.id);
      if (entry.first) inventions[b.id] = { by: next.player, date };
      applied.push({ kind: "research", project: b.id, change: "done", ahead: round2(b.year - at), ...(entry.first ? { first: true } : {}), ...(entry.from ? { from: entry.from } : {}) });
    }
    // The field's effect waits at the first breakthrough its knowledge has passed and not made.
    const waiting = todo.find((b) => b.direction === d && !made.has(b.id));
    if (waiting && waiting.year <= tech[d]) {
      held[d] = waiting.year;
      if (research.held?.[d] !== waiting.year) applied.push({ kind: "research", project: waiting.id, change: "held", field: d });
    }
  }
  const kept = { ...research, tech, done };
  delete kept.held;
  next.research = Object.keys(held).length ? { ...kept, held } : kept;
  if (Object.keys(inventions).length) next.inventions = inventions;
  if (economy) liftOutput(economy, was, outputBonus({ research: next.research, date: to }));
}

// ---- the world's knowledge

/** The countries whose knowledge the engine keeps: those with a foreign course (the ones that matter) and an economy, not the player's. */
const keepers = (state: Pick<GameState, "countries" | "player">): CountryState[] =>
  Object.values(state.countries)
    .filter((c) => c.course && c.economy && c.economy.gdp > 0 && !c.dormant && !c.exile && c.tag !== state.player)
    .sort((a, b) => a.tag.localeCompare(b.tag));

/** The shares of its output a country's army and industry get: what its research is paid out of (engine/space.ts researchPool). */
const effortOf = (c: CountryState): [number, number] => {
  const gdp = Math.max(0.01, c.economy?.gdp ?? 0);
  // Its effort (engine/researchEffort.ts) scales both, as it scales the pool.
  const effort = researchEffortOf(c.economy);
  return [(Math.max(0, c.economy?.budget.army ?? 0) / gdp) * effort, (Math.max(0, c.economy?.budget.industry ?? 0) / gdp) * effort];
};

/** Years a country's knowledge of a direction is ahead of the pace it began at (behind: negative). */
export const techAhead = (c: Pick<CountryState, "tech"> | undefined, direction: ResearchDirection): number => c?.tech?.ahead?.[direction] ?? 0;

/**
 * The pace of a country's knowledge in a direction, years a year, 1 being
 * the pace it began at: its army's money against what it was for the
 * military and strategic fields, its industry's for industry, both for the
 * rest – the cube root of it, as the player's money counts – with what its
 * strategies lean on.
 */
function paceOf(c: CountryState, base: [number, number], direction: ResearchDirection): number {
  const [army, works] = effortOf(c);
  const a = clamp(army / Math.max(0.0005, base[0]), 1 / 3, 2);
  const w = clamp(works / Math.max(0.0005, base[1]), 1 / 3, 2);
  const money = direction === "military" || direction === "strategic" ? a : direction === "industry" ? w : Math.sqrt(a * w);
  return Math.cbrt(money) * researchLean(c.strategies, direction);
}

/** The effort a country's knowledge is measured against, for every country that should have one and has none: a new game, or a save from before it. */
export function seedTechnology<T extends GameState>(state: T): T {
  const missing = keepers(state).filter((c) => !c.tech);
  if (!missing.length) return state;
  const countries = { ...state.countries };
  for (const c of missing) countries[c.tag] = { ...c, tech: { base: effortOf(c) } };
  return { ...state, countries };
}

/** The share a country's industrial knowledge adds to its output, as the player's does (engine/researchEffects.ts). */
const outputOf = (ahead: number): number => clamp(OUTPUT_A_YEAR * ahead, -0.1, 0.2);

/**
 * The world's knowledge over a turn: every country that matters moves each
 * direction by the pace its money buys – slower far ahead of where it
 * began, helped by what the world publishes when behind – and its output
 * follows its industry's. In place.
 */
function moveWorld(next: GameState, years: number): void {
  for (const c of keepers(next)) {
    const tech: CountryTech = c.tech ?? { base: effortOf(c) };
    const ahead: Partial<Record<ResearchDirection, number>> = {};
    for (const d of RESEARCH_DIRECTIONS) {
      const had = tech.ahead?.[d] ?? 0;
      const rate = paceOf(c, tech.base, d) / (1 + Math.max(0, had) / LEAD_DRAG) + DIFFUSION * Math.max(0, -had);
      const now = clamp(had + (rate - 1) * years, -MAX_AHEAD, MAX_AHEAD);
      if (Math.abs(now) >= 0.01) ahead[d] = round4(now);
    }
    const economy = c.economy ? { ...c.economy, budget: { ...c.economy.budget } } : undefined;
    if (economy) liftOutput(economy, outputOf(tech.ahead?.industry ?? 0), outputOf(ahead.industry ?? 0));
    next.countries[c.tag] = { ...c, ...(economy ? { economy } : {}), tech: { base: tech.base, ...(Object.keys(ahead).length ? { ahead } : {}) } };
  }
}

/** Those who could be the first in the world to make something: the great powers, and the six largest economies beside them. */
function contenders(state: GameState): { tag: string; lag: number }[] {
  const power = powers(state, landHolders(state));
  const great = greatPowers(power);
  const list = keepers(state);
  const rich = list
    .filter((c) => !great.has(c.tag))
    .sort((a, b) => (b.economy?.gdp ?? 0) - (a.economy?.gdp ?? 0) || a.tag.localeCompare(b.tag))
    .slice(0, 6);
  return [...list.filter((c) => great.has(c.tag)).map((c) => ({ tag: c.tag, lag: 0 })), ...rich.map((c) => ({ tag: c.tag, lag: 3 }))];
}

/**
 * The world's firsts over a turn ending on `to`: for each breakthrough not
 * made yet by anyone, the contenders' chances by their own knowledge, their
 * neighbouring fields and their wars. In the historical mode it is made on
 * history's day, by whoever history says where that country is in the game.
 * In place; each is told.
 */
function worldFirsts(next: GameState, years: number, applied: AppliedChange[], to: string): void {
  const game = next.seed ?? next.id;
  const now = yearFraction(to);
  const historical = next.mode === "historical";
  const inventions = { ...(next.inventions ?? {}) };
  const field = contenders(next);
  if (!field.length) return;
  const level = (tag: string, lag: number, d: ResearchDirection) => now - lag + techAhead(next.countries[tag], d);
  for (const b of open(next)) {
    if (inventions[b.id] || b.year - now > WINDOW + 1) continue;
    let by: string | undefined;
    if (historical) {
      if (now < b.year) continue;
      const history = MADE_BY[b.id];
      by = field.some((c) => c.tag === history) ? history : [...field].sort((x, y) => level(y.tag, y.lag, b.direction) - level(x.tag, x.lag, b.direction) || x.tag.localeCompare(y.tag))[0].tag;
    } else {
      // The readiest of those the dice favour.
      let best = 1;
      for (const c of field) {
        const near = level(c.tag, c.lag, b.direction) - b.year;
        if (near < -WINDOW) continue;
        const draw = drawOf(b);
        const support = draw.on.reduce((s, d) => s * backing(level(c.tag, c.lag, d), b.year), 1);
        const p = 1 - Math.exp(-HAZARD * ramp(near) * support * (pressed(next, c.tag, draw.need) ? 1.5 : 1) * years);
        const r = roll(game, next.turn, `first:${b.id}:${c.tag}`);
        if (r < p && r / Math.max(1e-6, p) < best) {
          best = r / Math.max(1e-6, p);
          by = c.tag;
        }
      }
    }
    if (!by) continue;
    inventions[b.id] = { by, date: monthOfYear(historical ? b.year : now - years * roll(game, next.turn, `first:${b.id}:when`)) };
    applied.push({ kind: "invention", id: b.id, by });
  }
  if (Object.keys(inventions).length) next.inventions = inventions;
}

/**
 * Technology over a turn of `years` ending on `to`: the world's knowledge
 * moves, the player's laboratories make what they were ready and lucky
 * enough to make (the player's first, where both would have), and the
 * world's firsts are made. Mutates `next`.
 */
export function advanceTechnology(next: GameState, years: number, applied: AppliedChange[], to: string): void {
  if (years <= 0) return;
  moveWorld(next, years);
  makeBreakthroughs(next, years, applied, to);
  worldFirsts(next, years, applied, to);
}

// ---- inventions of the player's own, outside the list

export interface InventionWord {
  name: string;
  field: ResearchDirection;
}

/**
 * Years between two inventions of the player's own in one field, at the usual research money and the least share
 * (INVENTION_SHARE). More money and a larger share shorten it by the square root, within INVENTION_BOUNDS
 * (inventionYears).
 *
 * A game calibration, not a measured figure. An own invention is a small step: it gives the field 0.3 to 0.7 years of its
 * knowledge at once (applyInvention), where a named breakthrough of the list marks a generation. No series counts such
 * steps, and the stage times measured for major innovations – from discovery to recognition, and from recognition to the
 * market – are for far larger ones. So the figure is set by what it does: one every two years, half a year's knowledge
 * each on average, lifts the field's pace by a quarter at the usual money, and by an eighth to a half within the bounds
 * – if every one succeeds. That is less than what
 * the research money itself moves (engine/research.ts researchMoney, a third to twice the usual pace): an invention adds
 * to the laboratories' work and does not stand in for a second research budget. The dice make it rarer still.
 */
const INVENTION_YEARS = 2;
/** The bounds of the years between two inventions: half and twice INVENTION_YEARS, the same game calibration. */
const INVENTION_BOUNDS: [number, number] = [1, 4];
/** The least share of the research money a field needs to invent anything of its own. */
const INVENTION_SHARE = 10;

/** What the game master may propose as an invention of the player's own: a name, and one of the seven fields. */
export function sanitizeInvention(state: Pick<GameState, "research">, raw: { name?: string; field?: string } | null | undefined): InventionWord | undefined {
  if (!state.research?.shares || !raw) return undefined;
  const name = String(raw.name ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
  const field = String(raw.field ?? "").trim().toLowerCase();
  if (name.length < 2 || !(RESEARCH_DIRECTIONS as readonly string[]).includes(field)) return undefined;
  return { name, field: field as ResearchDirection };
}

/** Years between two inventions of the player's own in `field`: INVENTION_YEARS over the root of its money and share. */
function inventionYears(state: TechState, field: ResearchDirection): number {
  const share = Math.max(state.research?.shares?.[field] ?? INVENTION_SHARE, 1) / INVENTION_SHARE;
  return round2(clamp(INVENTION_YEARS / Math.sqrt(researchMoney(state).ratio * share), INVENTION_BOUNDS[0], INVENTION_BOUNDS[1]));
}

const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Why the laboratories cannot make an invention now, if they cannot: the engine's word, before the dice. */
export function inventionBlock(state: TechState, word: InventionWord): InventionRefusal | null {
  const research = state.research;
  if (!research?.shares) return "share";
  // What is on the list is made the list's way: the story does not make a breakthrough the engine has not.
  const name = plain(word.name);
  if (BREAKTHROUGHS.some((b) => [b.name.en, b.name.ru, b.name.uk].some((n) => plain(n) === name))) return "listed";
  const now = yearFraction(state.date);
  if (research.done.some((d) => d.name && d.field === word.field && now - yearFraction(d.date) < inventionYears(state, word.field))) return "recent";
  if ((research.shares[word.field] ?? 0) < INVENTION_SHARE) return "share";
  if (knownAhead(state, word.field) < -1) return "behind";
  if (research.held?.[word.field] !== undefined) return "held";
  return null;
}

/**
 * An invention of the player's own, ordered by its government and named by
 * the game master: made where the field has the money, keeps up with the
 * world and waits for nothing – and the dice agree, the likelier the more
 * the field's money buys. It gives what the field gives: some months of its
 * knowledge at once. Mutates `next`; the record says which way it went.
 */
export function applyInvention(next: GameState, word: InventionWord | undefined, applied: AppliedChange[]): void {
  const research = next.research;
  if (!word || !research?.shares || !research.tech) return;
  const game = next.seed ?? next.id;
  const why = inventionBlock(next, word) ?? (roll(game, next.turn, `invention:${word.field}`) < clamp(0.35 * investment(next, word.field), 0.1, 0.7) ? null : "luck");
  if (why) {
    applied.push({ kind: "research", project: word.name, change: "refused", field: word.field, why });
    return;
  }
  const economy = next.countries[next.player]?.economy;
  const was = outputBonus({ research, date: next.date });
  const gain = 0.3 + 0.4 * roll(game, next.turn, `invention:${word.field}:size`);
  next.research = {
    ...research,
    tech: { ...research.tech, [word.field]: round4(research.tech[word.field] + gain) },
    done: [...research.done, { id: `own:${next.turn}:${word.field}`, date: next.date, name: word.name, field: word.field }],
  };
  if (economy) liftOutput(economy, was, outputBonus({ research: next.research, date: next.date }));
  applied.push({ kind: "research", project: word.name, change: "invented", field: word.field });
}

// ---- for the game master

/**
 * For the game master: what is within the player's reach, with its chance
 * and what it waits for; the fields whose effect waits; and the world's
 * latest firsts. So the story's laboratories work on what the engine's do,
 * and announce nothing the engine has not made.
 */
export function describeTechnology(state: GameState): string[] {
  if (!state.research?.tech) return [];
  const name = (tag: string | undefined) => (tag ? en(state.countries[tag]?.name) || tag : "");
  const close = withinReach(state).slice(0, 4);
  const lines: string[] = [];
  if (close.length) {
    lines.push(
      `- within reach of the player's laboratories (chance within a year): ${close
        .map((r) => {
          const lacks = r.lacks.map((l) => `${l.direction} ${l.years.toFixed(1)} yr behind it`);
          const notes = [...lacks, ...(r.thin ? ["little money"] : []), ...(r.pressed ? [r.pressed === "war" ? "the war hastens it" : "the siege hastens it"] : []), ...(r.known ? [`${name(r.known.by) || "the world"} has it since ${r.known.date.slice(0, 4)}`] : [])];
          return `${r.breakthrough.name.en} (${r.breakthrough.direction}, ${Math.round(r.chance * 100)}%${notes.length ? `; ${notes.join(", ")}` : ""})`;
        })
        .join("; ")}`,
    );
  }
  const held = Object.entries(state.research.held ?? {}) as [ResearchDirection, number][];
  if (held.length) {
    const waits = held.map(([d, year]) => `${d} works at ${Math.floor(year)} until ${BREAKTHROUGHS.find((b) => b.direction === d && b.year === year)?.name.en ?? "its next breakthrough"} is found`);
    lines.push(`- waiting: ${waits.join("; ")}`);
  }
  const firsts = Object.entries(state.inventions ?? {})
    .sort((a, b) => b[1].date.localeCompare(a[1].date))
    .slice(0, 3)
    .flatMap(([id, f]) => {
      const b = breakthroughOf(id);
      return b ? [`${b.name.en} – ${name(f.by)}, ${f.date.slice(0, 7)}`] : [];
    });
  if (firsts.length) lines.push(`- the world's latest firsts: ${firsts.join("; ")}`);
  return lines.length ? ["", "TECHNOLOGY (the engine's: a breakthrough is found where knowledge, the neighbouring fields, money and need come together, by readiness and chance – not on history's date; never report one the engine has not made):", ...lines] : [];
}
