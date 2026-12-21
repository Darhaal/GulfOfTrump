import { regimeAtStart } from "./abroad";
import { setCalled } from "./army";
import { yearOf } from "./calendar";
import { regimeKindOf } from "./parliament";
import { peopleIn } from "./population";
import { landNeighbours } from "./relations";
import { readState, willToFight, type Reading } from "./warMeans";
import type { AppliedChange, EmigrationCause, GameState, MapRegion, RegimeKind } from "./types";
import { clamp, round1 } from "./num";

/**
 * People who react with their feet: beside the refugees of a war, whom the
 * game master reports (engine/population.ts), people leave a country that
 * gives them reason to, and men called up to a war they do not believe in
 * stay away.
 *
 * - Emigration. Unrest past the point where people lose hope (55) and a deep
 *   slump push people abroad – up to 0.6 and 0.4 per cent of them a year, no
 *   more than 1.2 in all – to the richest open country that has room for
 *   them: a country at peace where people vote, at least a third richer per
 *   head, a neighbour three times likelier, and none whose law shuts its door
 *   to them (BARRED: the Chinese Exclusion Act and the like). The pull is the gap in incomes.
 *   How many get out is the exit law's (the player's government's laws; a
 *   computer government's kind of state: a party state closes the border,
 *   a dictatorship asks for exit permits) and the era's: the mass emigration
 *   before the Great War, the quotas and the Depression after it, the world
 *   war's closed borders, the open world since the 1990s. A country at war
 *   keeps its men of call-up age at home: half as many leave.
 * - Draft evasion. Of the men a government at war calls up in a turn, some
 *   do not come – up to a third where the will to fight is gone, none where
 *   it holds above 65; far fewer when the enemy is on the country's own soil,
 *   half as many under a police state, fewer under martial law. A volunteer
 *   army has no one to evade it. The army is short of them (they never reach
 *   the ranks), and of them a share flees abroad as the exit law lets them
 *   (four in ten through an open border, three in a hundred through a closed
 *   one) to the land neighbour at peace that most of them live along: the
 *   people of the country's provinces on its border with each, so that
 *   China's men go to Hong Kong, Burma or the Soviet Union, not across the
 *   Wakhan corridor to Afghanistan.
 *
 * The people who leave go from the provinces their country owns to those of
 * the country that takes them, by people; their make-up by age and sex is
 * the society's (engine/society.ts: workers and young families, or young men
 * fleeing the call-up). No dice: the same state gives the same exodus.
 */

const HOPE = 55;
const UNREST_RATE = 0.6;
const SLUMP_FROM = -2;
const SLUMP_RATE = 0.4;
const MAX_RATE = 1.2;
const RICHER = 1.3;
const NEAR = 3;
const AT_WAR = 0.5;
const DOOR = { open: 1, permit: 0.3, closed: 0.03 } as const;
const FLIGHT = { open: 0.4, permit: 0.15, closed: 0.03 } as const;
const EVADE_MAX = 0.35;
const EVADE_WILL = 65;
const EVADE_SPAN = 50;
const HOME_SOIL = 0.4;
const POLICE = 0.5;
const MARTIAL = { none: 1, emergency: 0.85, martial: 0.7 } as const;
/** Thousands: smaller flows are not told. */
const MIN = 1;

/**
 * Doors a country's law shut to a people, by the people's state: emigrants do not go there while it stands. Only laws
 * that barred entry outright, not quotas or taxes.
 * - The Chinese Exclusion Act, 6 May 1882, to the Magnuson Act, 17 December 1943
 *   (https://en.wikipedia.org/wiki/Chinese_Exclusion_Act).
 * - The Immigration Act of 1924 barred aliens ineligible to citizenship – the Japanese and the rest of Asia, on top of the
 *   Asiatic Barred Zone of 1917 – until the McCarran–Walter Act took effect on 24 December 1952
 *   (https://en.wikipedia.org/wiki/Immigration_Act_of_1924, /Immigration_and_Nationality_Act_of_1952).
 * - Canada's Chinese Immigration Act, 1 July 1923 to 14 May 1947 (https://en.wikipedia.org/wiki/Chinese_Immigration_Act,_1923).
 * - The White Australia policy: the Immigration Restriction Act of 23 December 1901 kept Asians out by the dictation test,
 *   until the Migration Act 1958 dropped it (in force 1 June 1959) (https://en.wikipedia.org/wiki/White_Australia_policy).
 */
const CHINESE = ["china", "manchukuo", "taiwan"];
const ASIA = [...CHINESE, "japan", "korea", "north-korea", "south-korea", "india", "thailand", "siam", "afghanistan", "persia", "iran", "nepal", "burma", "indonesia", "vietnam", "north-vietnam", "south-vietnam", "laos", "cambodia", "malaya", "malaysia", "pakistan", "ceylon", "sri-lanka", "mongolia", "tibet"];
export const BARRED: { to: string; from: string[]; since: string; until: string }[] = [
  { to: "usa", from: CHINESE, since: "1882-05-06", until: "1943-12-17" },
  // The Magnuson Act made the Chinese eligible to citizenship, so the 1924 bar no longer held them (a quota of 105 a year).
  { to: "usa", from: ASIA.filter((t) => !CHINESE.includes(t)), since: "1924-07-01", until: "1952-12-24" },
  { to: "canada", from: CHINESE, since: "1923-07-01", until: "1947-05-14" },
  { to: "australia", from: ASIA, since: "1901-12-23", until: "1959-06-01" },
];

/** Whether a country's law shuts its door to emigrants from another on a date (BARRED). */
export const barred = (date: string, to: string, from: string) => BARRED.some((b) => b.to === to && b.since <= date && date < b.until && b.from.includes(from));

type Exit = keyof typeof DOOR;
type ExodusState = Pick<GameState, "countries" | "regions" | "wars" | "date" | "player" | "scenarioId"> & Partial<Pick<GameState, "politics" | "chronicle" | "colonies" | "alliances" | "captives" | "step">>;

const round = (v: number) => (v >= 100 ? Math.round(v) : Math.round(v * 10) / 10);

function regimeOf(state: ExodusState, tag: string): RegimeKind {
  if (tag === state.player) return regimeKindOf(state as Pick<GameState, "politics" | "scenarioId" | "player">);
  return state.countries[tag]?.domestic?.regime ?? regimeAtStart(state.scenarioId, tag);
}

/** How far a country lets its people leave: the player's exit law, else its kind of state – a party state closes the border, a dictatorship asks for exit permits. */
export function exitOf(state: ExodusState, tag: string): Exit {
  const law = tag === state.player ? state.politics?.laws?.exit : undefined;
  if (law) return law;
  const regime = regimeOf(state, tag);
  return regime === "party" ? "closed" : regime === "autocracy" || regime === "military" ? "permit" : "open";
}

/** How open the world was to newcomers: the mass emigration before the Great War, the quotas and the Depression after it, the world war's closed borders, the post-war boom, the open world since the 1990s. */
export function eraDoor(date: string): number {
  const y = yearOf(date);
  return y < 1921 ? 1 : y < 1946 ? 0.35 : y < 1965 ? 0.5 : y < 1990 ? 0.7 : 1;
}

const fights = (state: Pick<GameState, "wars">, tag: string) => state.wars.some((w) => !w.truce && (w.attackers.includes(tag) || w.defenders.includes(tag)));

/** The provinces each country owns and its people there. */
interface Lands {
  ids: Map<string, string[]>;
  people: Map<string, number>;
}

function landsOf(state: Pick<GameState, "regions">, map: Record<string, MapRegion>): Lands {
  const ids = new Map<string, string[]>();
  const people = new Map<string, number>();
  for (const [id, r] of Object.entries(state.regions)) {
    if (!map[id]) continue;
    (ids.get(r.owner) ?? ids.set(r.owner, []).get(r.owner)!).push(id);
    people.set(r.owner, (people.get(r.owner) ?? 0) + peopleIn(r, map[id]));
  }
  return { ids, people };
}

/** Moves `n` thousand people from one country's provinces to another's, by people; changes `regions` in place and returns how many moved. */
function move(state: Pick<GameState, "regions">, map: Record<string, MapRegion>, lands: Lands, from: string, to: string, n: number): number {
  const out = lands.ids.get(from);
  const into = lands.ids.get(to);
  const had = lands.people.get(from) ?? 0;
  const got = lands.people.get(to) ?? 0;
  const moved = Math.min(n, had * 0.1);
  if (!out?.length || !into?.length || had <= 0 || !(moved > 0)) return 0;
  for (const id of out) {
    const r = state.regions[id];
    r.pop = round(Math.max(0, peopleIn(r, map[id]) * (1 - moved / had)));
  }
  for (const id of into) {
    const r = state.regions[id];
    const now = peopleIn(r, map[id]);
    r.pop = round(now + moved * (got > 0 ? now / got : 1 / into.length));
  }
  lands.people.set(from, had - moved);
  lands.people.set(to, got + moved);
  return moved;
}

/** Income per head, dollars of the day: the economy's output over its people. */
const perHead = (state: ExodusState, lands: Lands, tag: string) => {
  const people = lands.people.get(tag) ?? 0;
  const gdp = state.countries[tag]?.economy?.gdp ?? 0;
  return people > 0 ? (gdp * 1e6) / people : 0;
};

/** Where a country's emigrants go: the richest open country that takes them – at peace, where people vote, at least a third richer per head – by its economy, a neighbour three times likelier. */
function haven(state: ExodusState, lands: Lands, from: string, near: Set<string>): { to: string; ratio: number } | null {
  const own = perHead(state, lands, from);
  if (own <= 0) return null;
  let best: { to: string; ratio: number; weight: number } | null = null;
  for (const [tag, c] of Object.entries(state.countries)) {
    if (tag === from || c.dormant || !c.economy || !(lands.people.get(tag) ?? 0) || fights(state, tag) || barred(state.date, tag, from)) continue;
    const regime = regimeOf(state, tag);
    if (regime !== "democracy" && regime !== "limited") continue;
    const ratio = perHead(state, lands, tag) / own;
    if (ratio < RICHER) continue;
    const weight = c.economy.gdp * (near.has(tag) ? NEAR : 1);
    if (!best || weight > best.weight || (weight === best.weight && tag < best.to)) best = { to: tag, ratio, weight };
  }
  return best && { to: best.to, ratio: best.ratio };
}

/**
 * Where men fleeing the call-up go: the land neighbour at peace that most of them live along – the people of the
 * country's own provinces on its border with each.
 */
export function refuge(state: ExodusState, map: Record<string, MapRegion>, from: string, neighbors: Record<string, string[]>, lands = landsOf(state, map)): string | null {
  const open = (tag: string) => tag !== from && Boolean(state.countries[tag]) && !state.countries[tag].dormant && !fights(state, tag);
  const along = new Map<string, number>();
  for (const id of lands.ids.get(from) ?? []) {
    const across = new Set((neighbors[id] ?? []).map((n) => state.regions[n]?.owner).filter((t): t is string => Boolean(t) && open(t!)));
    if (!across.size) continue;
    const people = peopleIn(state.regions[id], map[id]);
    for (const t of across) along.set(t, (along.get(t) ?? 0) + people);
  }
  let best: string | null = null;
  for (const [tag, n] of [...along].sort((a, b) => a[0].localeCompare(b[0]))) if (!best || n > (along.get(best) ?? 0)) best = tag;
  return best;
}

/** What pushes a country's people abroad, per cent of them a year before the door: unrest past hope, a deep slump. */
export function emigrationPush(state: ExodusState, tag: string): { rate: number; why: Exclude<EmigrationCause, "draft"> } {
  const c = state.countries[tag];
  const unrest = tag === state.player ? (state.politics?.unrest ?? 0) : c?.domestic ? 100 - c.domestic.stability : 0;
  const fromUnrest = clamp((unrest - HOPE) / (100 - HOPE), 0, 1) * UNREST_RATE;
  const fromSlump = clamp((SLUMP_FROM - (c?.economy?.growth ?? 0)) / 8, 0, 1) * SLUMP_RATE;
  return { rate: fromUnrest + fromSlump, why: fromSlump > fromUnrest ? "slump" : "unrest" };
}

/** The people a country loses abroad over a period, thousands, and where they go: what pushes them, the pull of the richer country, the door and the era. */
export function emigrationOf(state: ExodusState, map: Record<string, MapRegion>, tag: string, years: number, neighbors?: Record<string, string[]> | null, lands = landsOf(state, map)): { n: number; to: string; why: Exclude<EmigrationCause, "draft"> } | null {
  const push = emigrationPush(state, tag);
  if (push.rate <= 0 || years <= 0) return null;
  const near = neighbors ? landNeighbours(state, neighbors, tag) : new Set<string>();
  const to = haven(state, lands, tag, near);
  if (!to) return null;
  const pull = clamp((to.ratio - 1) / 3, 0.1, 1);
  const rate = Math.min(MAX_RATE, push.rate * pull) * DOOR[exitOf(state, tag)] * eraDoor(state.date) * (fights(state, tag) ? AT_WAR : 1);
  const n = ((lands.people.get(tag) ?? 0) * rate * years) / 100;
  return n >= MIN ? { n, to: to.to, why: push.why } : null;
}

/**
 * The period's emigration, in place on `next`: every country whose unrest or
 * slump pushes its people abroad loses them to the country that takes them.
 * Logged as "emigration" for the report and the society's cohorts.
 */
export function emigrate(next: GameState, ctx: { years: number; map: Record<string, MapRegion>; neighbors?: Record<string, string[]> | null }, applied: AppliedChange[]): void {
  const lands = landsOf(next, ctx.map);
  for (const tag of Object.keys(next.countries).sort()) {
    const c = next.countries[tag];
    if (c.dormant || !c.economy || c.exile) continue;
    const out = emigrationOf(next, ctx.map, tag, ctx.years, ctx.neighbors, lands);
    if (!out) continue;
    const n = move(next, ctx.map, lands, tag, out.to, out.n);
    if (n >= MIN) applied.push({ kind: "emigration", country: tag, n: round1(n), to: out.to, why: out.why });
  }
}

/**
 * The game master's losses of people without the emigrants the engine moves
 * itself. A line that sends a country's people where the engine's own
 * emigration sends them – this period's, or the last one's, which the game
 * master was told of – and about as many of them, is the same people
 * counted twice: "Ukraine: 2 thousand fled – to the United States" beside
 * the engine's "2 thousand emigrated – to the United States". Its refugees
 * are dropped, its dead stay. A flight many times the engine's – a war's
 * millions – is another matter and is kept.
 */
export function withoutEmigrants<T extends { country: string; deaths: number; refugees: number; to?: string }>(
  changes: T[],
  state: ExodusState & Pick<GameState, "chronicle">,
  map: Record<string, MapRegion> | null | undefined,
  years: number,
  neighbors?: Record<string, string[]> | null,
): T[] {
  if (!changes.some((c) => c.refugees > 0 && c.to)) return changes;
  const told = new Map<string, { to: string; n: number }>();
  for (const c of state.chronicle.at(-1)?.applied ?? []) if (c.kind === "emigration") told.set(c.country, { to: c.to, n: c.n });
  const lands = map ? landsOf(state, map) : null;
  return changes.flatMap((c) => {
    if (!(c.refugees > 0) || !c.to) return [c];
    const now = lands && map ? emigrationOf(state, map, c.country, years, neighbors, lands) : null;
    const before = told.get(c.country);
    const same = (own: { to: string; n: number } | null | undefined) => Boolean(own && own.to === c.to && c.refugees <= SAME_FLOW * Math.max(own.n, MIN));
    if (!same(now) && !same(before)) return [c];
    return c.deaths > 0 ? [{ ...c, refugees: 0 }] : [];
  });
}

/** A story's flight up to this many times the engine's emigration to the same country is that emigration told again. */
const SAME_FLOW = 3;

/** The share of the men called up in a turn who do not come, 0–1: the will to fight gone, the enemy at home, the police, martial law. */
export function evasionShare(state: ExodusState, tag: string, will: number, invaded: boolean): number {
  if (tag === state.player && state.politics?.laws?.conscription === "volunteer") return 0;
  let share = EVADE_MAX * clamp((EVADE_WILL - will) / EVADE_SPAN, 0, 1);
  if (invaded) share *= HOME_SOIL;
  const regime = regimeOf(state, tag);
  if (regime === "party" || regime === "autocracy" || regime === "military") share *= POLICE;
  if (tag === state.player) share *= MARTIAL[state.politics?.laws?.martial ?? "none"];
  return share;
}

/**
 * The men called up this turn who stay away, in place on `next`: every
 * government at war that called men up (`drafted`, thousands, by country)
 * gets fewer, its `drafted` cut by them, and a share of them flee abroad.
 * Logged as "evasion" and, for those who fled, "emigration".
 */
export function evadeDraft(
  next: GameState,
  drafted: Map<string, number>,
  ctx: { map: Record<string, MapRegion>; neighbors?: Record<string, string[]> | null },
  applied: AppliedChange[],
): void {
  let reading: Reading | undefined;
  let lands: Lands | undefined;
  for (const [tag, n] of [...drafted].sort((a, b) => a[0].localeCompare(b[0]))) {
    const e = next.countries[tag]?.economy;
    if (!e || !(n >= MIN) || !fights(next, tag)) continue;
    reading ??= readState(next, ctx.map);
    const share = evasionShare(next, tag, willToFight(next, tag, ctx.map, reading), reading.invaded.has(tag));
    const evaded = Math.min(n, e.troops) * share;
    if (evaded < MIN) continue;
    e.troops = Math.max(0, e.troops - evaded);
    if (e.called) setCalled(e, Math.max(0, e.called - evaded));
    drafted.set(tag, n - evaded);
    lands ??= landsOf(next, ctx.map);
    const to = ctx.neighbors ? refuge(next, ctx.map, tag, ctx.neighbors, lands) : null;
    const fled = to ? move(next, ctx.map, lands, tag, to, evaded * FLIGHT[exitOf(next, tag)]) : 0;
    applied.push({ kind: "evasion", country: tag, n: round1(evaded), fled: round1(fled) });
    if (to && fled >= MIN) applied.push({ kind: "emigration", country: tag, n: round1(fled), to, why: "draft" });
  }
}

/** The player's last turn of people leaving: emigrants by cause, the men who evaded the call-up and those of them who fled. */
export function lastExodus(state: Pick<GameState, "chronicle" | "player">): { left: number; came: number; evaded: number; fled: number; to?: string } | null {
  const applied = state.chronicle.at(-1)?.applied ?? [];
  let left = 0;
  let came = 0;
  let evaded = 0;
  let fled = 0;
  let to: string | undefined;
  let most = 0;
  for (const c of applied) {
    if (c.kind === "emigration" && c.country === state.player) {
      left += c.n;
      if (c.n > most) {
        most = c.n;
        to = c.to;
      }
    } else if (c.kind === "emigration" && c.to === state.player) came += c.n;
    else if (c.kind === "evasion" && c.country === state.player) {
      evaded += c.n;
      fled += c.fled;
    }
  }
  return left || came || evaded ? { left: round1(left), came: round1(came), evaded: round1(evaded), fled: round1(fled), ...(to ? { to } : {}) } : null;
}

/**
 * The exodus for the game master: who left whom last turn and why, the men
 * who evaded the player's call-up, and what pushes the player's people
 * abroad now – told so the story can show it, never applied again.
 */
export function describeExodus(state: ExodusState & Pick<GameState, "chronicle">, map: Record<string, MapRegion> | null | undefined, name: (tag: string) => string): string[] {
  const lines: string[] = [];
  for (const c of state.chronicle.at(-1)?.applied ?? []) {
    if (c.kind === "emigration") lines.push(`- ${name(c.country)} → ${name(c.to)}: ${round1(c.n)}k left (${c.why === "draft" ? "fleeing the call-up" : c.why === "slump" ? "the slump" : "unrest and lost hope"})`);
    else if (c.kind === "evasion") lines.push(`- ${name(c.country)}: ${round1(c.n)}k called up did not come${c.fled ? `, ${round1(c.fled)}k of them fled abroad` : ""}`);
  }
  if (map && !state.countries[state.player]?.dormant) {
    const out = emigrationOf(state, map, state.player, 1);
    const exit = exitOf(state, state.player);
    if (out) lines.push(`- Now: about ${round1(out.n)}k a year leave ${name(state.player)} for ${name(out.to)} (${out.why === "slump" ? "the slump" : "unrest past hope"}), through an exit law that is ${exit}; they go on leaving while the cause lasts.`);
  }
  return lines.length ? ["", "PEOPLE WHO LEAVE (the engine's: emigration and draft evasion, already applied – show them in the story, never report them again in population):", ...lines] : [];
}
