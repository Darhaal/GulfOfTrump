import { lostShares, yearsBetween } from "./abroad";
import { countryCrises } from "./crises";
import { fixed, roll } from "./dice";
import { byEra } from "./era";
import { COLONIES } from "./scenarios/colonies";
import { intentionsOf } from "./scenarios/intentions";
import { AIMED_AT, DEFENSIVE_BLOCS, NON_BINDING, OPEN_BLOCS, TREATY_AREA } from "./scenarios/treaties/shared";
import { REPUBLIC_SEEDS } from "./scenarios/unions";
import { countryCentres, distanceKm, exportShares } from "./trade";
import { sphereWeight, strategyAims, strategyHostility, strategyMenace, wantedStill } from "./strategyRules";
import { STRATEGIC_KINDS } from "./types";
import type { Aim, Alliance, AppliedChange, Course, DeedKind, GameState, MapRegion, RegimeKind, Sanction, ScenarioId, Tie, TreatyArea, War } from "./types";
import { clamp } from "./num";

/**
 * How the governments that matter see the world, kept by the engine with no
 * model call: each one's course (its appetite for force, how far it looks
 * abroad, what it wants), its ties to the countries that matter to it (trust,
 * tension, the threat it sees, how close and how much trade), and its memory
 * of who helped and who betrayed it. A new government brings a new course.
 * The plans these feed are in engine/intentions.ts.
 */

/** The countries that keep a course: the strongest in arms and money, the largest economies, and any at war or in a plan. */
export const ACTORS = 32;
const ECONOMIES = 24;
const MAX_TIES = 10;
/** Ties a government keeps whatever their salience: its enemies and those in its plans. */
const MAX_TIES_KEPT = 14;
const MAX_MEMORY = 8;
/** Claims and ambitions a course keeps at once; the countries it guards are counted apart (MAX_PLEDGES). */
export const MAX_AIMS = 3;
/** Countries a course guards at once: protégés of the start date and pledges given after an aggression (engine/aggression.ts). */
export const MAX_PLEDGES = 5;
/** How close a hostile nuclear power feels however far it is, 0–100: its bombs reach. */
const NUCLEAR_REACH = 70;
/** Blocs this big are world bodies, not alliances anyone counts on (NATO has 30 members in 2022, the UN 60 in 1950). */
const WORLD_BODY = 60;

const int = (value: number) => Math.round(value);

/** Appetite for force by the kind of government, before its era and how it came to power. */
const HAWK_BASE: Record<RegimeKind, number> = { democracy: 35, limited: 45, party: 50, autocracy: 55, military: 65 };
/** How readily states reached for force in each era. */
const ERA_HAWK: Record<ScenarioId, number> = { "1914": 10, "1933": 10, "1939": 10, "1950": 5, "1957": 5, "1964": 5, "1973": 4, "1979": 4, "1991": 0, "1999": 0, "2014": 0, "2022": 0 };

/** Every country that holds land. */
export function landHolders(state: Pick<GameState, "regions">): Set<string> {
  const out = new Set<string>();
  for (const id in state.regions) out.add(state.regions[id].owner);
  return out;
}

/**
 * Those who hold land without owning any and keep an army: insurgents and rebels on their country's soil – HTS in Idlib,
 * the Houthis in Sana'a, the LNA in Benghazi, the Taliban in Kabul before 2001. In the plans they weigh as powers
 * (plannerHolders, engine/intentions.ts): they keep a course and plan wars as states do, against the same odds – HTS
 * planned its offensive of November 2024 itself, against a government whose army and patrons had gone hollow (PM's
 * decision of 28 November). A government in exile holds nothing and is not one.
 */
export function armedHolders(state: Pick<GameState, "countries" | "regions">): Set<string> {
  const owners = landHolders(state);
  const out = new Set<string>();
  for (const r of Object.values(state.regions)) {
    const tag = r.controller;
    if (owners.has(tag) || out.has(tag)) continue;
    const c = state.countries[tag];
    if (c && !c.exile && (c.economy?.troops ?? 0) > 0) out.add(tag);
  }
  return out;
}

/** The powers that plan (engine/intentions.ts): the states that own land and the armed holders that hold some (armedHolders). */
export function plannerHolders(state: Pick<GameState, "countries" | "regions">): Set<string> {
  return new Set([...landHolders(state), ...armedHolders(state)]);
}

/** Each country's strength, 0–1: three parts its share of the largest economy, two parts of the largest army. */
export function powers(state: Pick<GameState, "countries" | "regions"> & Partial<Pick<GameState, "date" | "alliances">>, holders = landHolders(state)): Map<string, number> {
  let gdp = 0;
  let troops = 0;
  for (const c of Object.values(state.countries)) {
    if (!c.economy || !holders.has(c.tag)) continue;
    gdp = Math.max(gdp, c.economy.gdp);
    troops = Math.max(troops, c.economy.troops);
  }
  const out = new Map<string, number>();
  for (const c of Object.values(state.countries)) {
    if (!c.economy || !holders.has(c.tag)) continue;
    out.set(c.tag, 0.6 * (gdp > 0 ? c.economy.gdp / gdp : 0) + 0.4 * (troops > 0 ? c.economy.troops / troops : 0));
  }
  GREAT.set(out, weightiest(state, holders));
  return out;
}

/**
 * The least weight of a great power: its share of the world's output and of the world's military spending, the mean of the
 * two, at least this. Not men under arms or people, which crowd the list with large poor armies (North Korea, Indonesia in
 * 2022). Set against the standard lists (J. S. Levy, War in the Modern Great Power System, 1983) on the scenarios' own
 * output and army budgets: 1914 Levy's eight (Britain 16.5%, America, Russia, Germany,
 * France, Austria-Hungary 3.9%, Japan 3.7%, Italy 3.1%; the Netherlands below at 2.0%); 1950 the permanent members of the
 * Security Council (France 3.8%; Canada below at 2.2%); 2022 America, China, Japan, India, Germany, Britain, France and
 * Russia (Russia 2.5%; Italy below at 2.0%). What the weight alone lets in or leaves out of Levy's lists – China before
 * 1949, West Germany, Japan, Italy, East Germany, Canada and Brazil after 1945, Russia in 1999 – the fleet, the bomb and
 * the permanent seat settle (weightiest).
 */
const GREAT_SHARE = 0.025;
/** The great powers of each strength map powers() makes, by weight (weightiest). */
const GREAT = new WeakMap<Map<string, number>, Set<string>>();

/**
 * Before the bomb, the least share of the world's major warships (arsenal.ts ARMS_SEEDS) a great power has: power that
 * reaches past its own region goes by sea. Levy's powers had it – the least of them Austria-Hungary in 1914 (2.9%) and
 * Germany under Versailles in 1933 (1.9%) – and China, with output and an army of their weight, did not (1.1% in 1914,
 * 1.3% in 1933, 0.6% in 1939); he lists it from 1949.
 */
const FLEET_SHARE = 0.015;

/** The People's Republic took China's seat from the Republic of China. */
export const CHINA_SEAT = "1971-10-25";

/**
 * The permanent members of the Security Council: the Soviet seat passes to Russia; China's is held by whichever
 * government holds China's place in the United Nations – the Republic of China until the People's Republic takes it
 * (25 October 1971, or by the Assembly's vote in the free mode: aggression.ts seatChina).
 */
export function permanentMembers(state: Pick<GameState, "countries" | "date"> & Partial<Pick<GameState, "alliances">>, holders: Set<string>): string[] {
  const soviet = holders.has("ussr") ? "ussr" : "russia";
  const un = state.alliances?.find((a) => a.id === "un");
  const china = un ? (un.members.includes("china") ? "china" : "taiwan") : state.date < CHINA_SEAT ? "taiwan" : "china";
  return ["usa", "uk", "france", soviet, china].filter((t) => state.countries[t] && holders.has(t));
}

/**
 * The great powers by weight (GREAT_SHARE). Before anyone has the bomb, with a fleet that carries their power past their
 * region (FLEET_SHARE). Once someone has it, power that reaches far is the bomb's (the threat a nuclear power carries far past
 * its borders: tieOf's NUCLEAR_REACH) and the Security Council's permanent seat, the great powers the UN Charter named
 * (Art. 23): one of the weight needs either, and one with both is great at any weight. Levy's list from 1945 to 1975
 * is the five permanent members (the People's Republic from 1949); West Germany, Japan, Italy and Canada, of the weight
 * at times, are not on it. Not done: the People's Republic of 1950 to its bomb of October 1964 – of the weight, with
 * China's seat still the Republic of China's – is on Levy's list and not here.
 */
function weightiest(state: Pick<GameState, "countries" | "regions"> & Partial<Pick<GameState, "date" | "alliances">>, holders: Set<string>): Set<string> {
  let gdp = 0;
  let spent = 0;
  let atomic = false;
  for (const tag of holders) {
    const c = state.countries[tag];
    const e = c?.economy;
    if (!e) continue;
    gdp += Math.max(0, e.gdp);
    spent += Math.max(0, e.budget.army);
    if (c.arsenal?.nuclear) atomic = true;
  }
  const weightOf = (tag: string) => {
    const e = state.countries[tag]?.economy;
    return e ? ((gdp > 0 ? Math.max(0, e.gdp) / gdp : 0) + (spent > 0 ? Math.max(0, e.budget.army) / spent : 0)) / 2 : 0;
  };
  const out = new Set<string>();
  if (atomic) {
    const seat = new Set(state.date ? permanentMembers({ ...state, date: state.date }, holders) : []);
    for (const tag of holders) {
      const bomb = Boolean(state.countries[tag]?.arsenal?.nuclear);
      if ((bomb && seat.has(tag)) || ((bomb || seat.has(tag)) && weightOf(tag) >= GREAT_SHARE)) out.add(tag);
    }
    return out;
  }
  let ships = 0;
  for (const tag of holders) ships += state.countries[tag]?.arsenal?.stock.ships?.n ?? 0;
  for (const tag of holders) {
    if (weightOf(tag) < GREAT_SHARE) continue;
    // A world without arsenals yet (a test's own) goes by weight alone.
    if (ships <= 0 || (state.countries[tag]?.arsenal?.stock.ships?.n ?? 0) >= FLEET_SHARE * ships) out.add(tag);
  }
  return out;
}

/** Pairs of countries ("a|b", a before b) whose land touches: a province one owns or holds next to one the other owns or holds. */
export function landContacts(state: Pick<GameState, "regions">, neighbors: Record<string, string[]>): Set<string> {
  const out = new Set<string>();
  const add = (a: string, b: string) => {
    if (a !== b) out.add(a < b ? `${a}|${b}` : `${b}|${a}`);
  };
  for (const [id, r] of Object.entries(state.regions)) {
    for (const n of neighbors[id] ?? []) {
      const o = state.regions[n];
      if (!o) continue;
      add(r.owner, o.owner);
      add(r.controller, o.controller);
    }
  }
  return out;
}

/** Whether two countries' land touches, as `landContacts` reads it for every pair. */
export function landTouches(state: Pick<GameState, "regions">, neighbors: Record<string, readonly string[]>, a: string, b: string): boolean {
  for (const id in state.regions) {
    const r = state.regions[id];
    const owns = r.owner === a;
    const holds = r.controller === a;
    if (!owns && !holds) continue;
    for (const n of neighbors[id] ?? []) {
      const o = state.regions[n];
      if (o && ((owns && o.owner === b) || (holds && o.controller === b))) return true;
    }
  }
  return false;
}

/** The countries that own land next to a country's own. */
export function landNeighbours(state: Pick<GameState, "regions">, neighbors: Record<string, string[]>, tag: string): Set<string> {
  const out = new Set<string>();
  for (const id in state.regions) {
    if (state.regions[id].owner !== tag) continue;
    for (const n of neighbors[id] ?? []) {
      const o = state.regions[n]?.owner;
      if (o && o !== tag) out.add(o);
    }
  }
  return out;
}

/** Whether a treaty binds its members to anything: arms control, conventions and settlements do not (scenarios/treaties.ts NON_BINDING). */
export const binding = (a: Pick<Alliance, "id" | "binds">) => a.binds !== false && !NON_BINDING.has(a.id);
/** A bloc that binds its members to fight for each other, not a world body. */
export const isMilitary = (a: Alliance) => (!a.kind || a.kind === "alliance") && a.members.length < WORLD_BODY && binding(a);
export const isPact = (a: Alliance) => a.kind === "pact" && a.members.length < WORLD_BODY && binding(a);
/** Where an attack on a member binds the others; none for a bloc that binds for its members' home land only. */
export const areaOf = (a: Pick<Alliance, "id" | "area">): TreatyArea | undefined => a.area ?? TREATY_AREA[a.id];
/** The powers a treaty is aimed at, its own or the table's for a save from before (scenarios/treaties.ts AIMED_AT); none for one that binds against any aggressor. */
export const aimedOf = (a: Pick<Alliance, "id" | "aimedAt">): readonly string[] | undefined => a.aimedAt ?? AIMED_AT[a.id];
/** Whether a treaty is a hegemon-led pledge of defence, its own word or the table's for a save from before (scenarios/treaties/shared.ts DEFENSIVE_BLOCS). */
export const defensiveOf = (a: Pick<Alliance, "id" | "defensive">): boolean => a.defensive ?? DEFENSIVE_BLOCS.has(a.id);

/** How much stronger than a member the leader of its defensive bloc must be to hold it back (freeHand). */
const LEADER_EDGE = 2;

/**
 * How freely a member of a hegemon-led pledge of defence (Alliance.defensive: NATO, the Warsaw Pact and their kin)
 * answers an incident with a war of its own: its share of its own and its leader's strength, when the leader – the
 * strongest of its allies there – is at least LEADER_EDGE times as strong; 1 otherwise, and outside such a bloc. A
 * pledge of defence binds the allies to one that is attacked, not to its war over a skirmish, and the power that
 * carries the bloc holds the smaller members back from dragging it in: America over Greece and Turkey at Imia in 1996;
 * Italy in NATO does not march on Yugoslavia over shots in the Adriatic, as it did in a 1999 run in November 2000. The
 * leader answers for itself – the United States in NATO, the Soviet Union in the Warsaw Pact. A war a state plans
 * itself is not touched, only one born of an incident (engine/incidents.ts, its answer; engine/intentions.ts, its brink), nor an alliance that pledges more than defence: the Pact of Steel held
 * Italy back from nothing.
 */
export function freeHand(state: Pick<GameState, "alliances">, power: ReadonlyMap<string, number>, tag: string): number {
  const own = power.get(tag) ?? 0;
  let leader = 0;
  for (const x of state.alliances) {
    if (!defensiveOf(x) || !x.members.includes(tag)) continue;
    for (const m of x.members) if (m !== tag) leader = Math.max(leader, power.get(m) ?? 0);
  }
  return leader > 0 && leader >= LEADER_EDGE * own ? own / (own + leader) : 1;
}
/** Whether a bond aimed at `against` (none: any aggressor) binds against one of `enemies`. */
export const aimsAt = (against: readonly string[] | undefined, enemies: readonly string[]): boolean => !against?.length || enemies.some((e) => against.includes(e));
/**
 * Whether a guardian's bonds to a country bind it against these enemies: a military alliance or its word not aimed at
 * other powers alone. Null when it has no bond to the country at all.
 */
export function bindsAgainst(state: Pick<GameState, "alliances" | "countries">, guardian: string, tag: string, enemies: readonly string[]): { bloc: boolean; word: boolean } | null {
  const blocs = state.alliances.filter((a) => isMilitary(a) && a.members.includes(guardian) && a.members.includes(tag));
  const words = (state.countries[guardian]?.course?.aims ?? []).filter((a) => a.kind === "protect" && a.target === tag);
  if (!blocs.length && !words.length) return null;
  return { bloc: blocs.some((a) => aimsAt(aimedOf(a), enemies)), word: words.some((a) => aimsAt(a.against, enemies)) };
}
/** Whether a bloc takes new members: as its treaty says, else a bloc of three or more does and a bilateral treaty never. */
export const isOpen = (a: Pick<Alliance, "id" | "open" | "members">) => a.open ?? OPEN_BLOCS[a.id] ?? a.members.length >= 3;
/** The military alliances two countries share. */
export const sharedBlocs = (state: Pick<GameState, "alliances">, a: string, b: string) => state.alliances.filter((x) => isMilitary(x) && x.members.includes(a) && x.members.includes(b));
/**
 * Whether one of the two is the other's client government (engine/provisional.ts). A client fights its patron only in a
 * war of independence, once it has declared itself independent, or in a civil war of its own (Artem, 5 November 2026):
 * between the two no incident, crisis or war plan, and neither leaves the treaty that binds them by an ordinary plan.
 */
export const clientOf = (state: Pick<GameState, "countries">, a: string, b: string) => state.countries[a]?.client?.patron === b || state.countries[b]?.client?.patron === a;
/** A client's treaty with its patron, which ends only with the client's independence (or its end). */
export const isClientBond = (state: Pick<GameState, "countries">, bloc: Pick<Alliance, "id" | "members">) =>
  bloc.members.some((m) => {
    const c = state.countries[m]?.client;
    return c?.bloc === bloc.id && bloc.members.includes(c.patron);
  });
/**
 * Whether two countries share a small military alliance (two members), or one is the other's client: bound too closely
 * for one to plan a war on the other. In a bloc of three or more a war between members is braked, not barred
 * (engine/intentions.ts).
 */
export const closeAllies = (state: Pick<GameState, "alliances" | "countries">, a: string, b: string) => clientOf(state, a, b) || sharedBlocs(state, a, b).some((x) => x.members.length < 3);

/** Whether two countries share a military alliance. */
export const allied = (state: Pick<GameState, "alliances">, a: string, b: string) => state.alliances.some((x) => isMilitary(x) && x.members.includes(a) && x.members.includes(b));
/** Whether two countries share a pact (non-aggression, friendship). */
export const pacted = (state: Pick<GameState, "alliances">, a: string, b: string) => state.alliances.some((x) => isPact(x) && x.members.includes(a) && x.members.includes(b));

/**
 * Years after a pact is signed in which neither signatory plans a war on the other, [lowest, highest, usual], by era (before
 * 1945, 1945–1990, from 1991). A judgement drawn from real pacts, not a measurement: the Soviet-German pact of 23 Aug 1939
 * held 1.8 years to the attack of 22 Jun 1941; the German-Polish declaration of 26 Jan 1934, 5 to 5.6 years to 1 Sep 1939; the
 * Soviet-Finnish pact of Jan 1932, 7.9 years to 30 Nov 1939; the Soviet-Japanese neutrality pact of 13 Apr 1941, 4 years to the
 * Soviet notice of Apr 1945 and 4.3 to the attack of 8 Aug 1945; the Russian-Ukrainian friendship treaty of 31 May 1997, about
 * 17 years to Russia's aggression of 2014. The lowest ends (0.5, 1, 2) and the highest ends of the later eras (15, 20) are
 * estimates, without an anchor of their own. Sources: the pact table of the task's notes (side-session-notes/p2-bounds-table.md).
 */
const PACT_BAN: [lowest: number, highest: number, usual: number][] = [[0.5, 8, 2], [1, 15, 4], [2, 20, 8]];
/** A pact between two who trust each other this much keeps them from planning war a quarter longer; between two who distrust each other, a third shorter. A judgement. */
const PACT_TRUST = { warm: 30, cold: -10, long: 1.25, short: 0.7 };
/** After the years, how seldom one of the two comes to plan it while the treaty stands. */
export const PACT_BRAKE = 0.25;

/** The years a pact signed in a year can keep its two from planning war: the lowest, the highest and the usual. */
export function pactBounds(year: number): { lo: number; hi: number; mid: number } {
  const [lo, hi, mid] = PACT_BAN[year < 1945 ? 0 : year < 1991 ? 1 : 2];
  return { lo, hi, mid };
}

/**
 * The years a new pact keeps its signatories from planning a war on each other: the game master's figure, else the era's usual
 * (longer between two who trust each other, shorter between two who distrust each other), clamped to the era's bounds.
 */
export function pactBan(state: Pick<GameState, "countries" | "alliances" | "wars">, members: readonly string[], since: string, years?: number): number {
  const { lo, hi, mid } = pactBounds(Number(since.slice(0, 4)));
  let usual = mid;
  if (members.length === 2) {
    const trust = Math.min(tieOf(state, members[0], members[1]).trust, tieOf(state, members[1], members[0]).trust);
    usual = trust >= PACT_TRUST.warm ? mid * PACT_TRUST.long : trust <= PACT_TRUST.cold ? mid * PACT_TRUST.short : mid;
  }
  return Math.round(clamp(years ?? usual, lo, hi) * 100) / 100;
}

/** The years a pact keeps its two from planning war: its own, else the usual of the year it was signed (a pact from a scenario or an older save). */
export const banOf = (pact: Pick<Alliance, "ban" | "since">): number => pact.ban ?? pactBounds(Number(pact.since.slice(0, 4))).mid;

/**
 * How a pact between two weighs on a war one would plan against the other
 * (engine/intentions.ts): nothing where no pact binds them; no plan at all
 * while a pact is within its own years – a government does not sign and strike
 * in one breath; and after that a quarter of the usual rate while it stands.
 * Germany signed with Moscow in August 1939 and struck in June 1941.
 */
export function pactBrake(state: Pick<GameState, "alliances">, a: string, b: string, date: string): number {
  const pacts = state.alliances.filter((x) => isPact(x) && x.members.includes(a) && x.members.includes(b));
  if (!pacts.length) return 1;
  return pacts.some((x) => (Date.parse(date) - Date.parse(x.since)) / (365.25 * 86400000) < banOf(x)) ? 0 : PACT_BRAKE;
}

/**
 * A treaty of non-aggression or friendship does not outlive a war between
 * its own: one of two ends, and from a larger one whoever attacked a fellow
 * member is out. For the wars that began over the period. In place.
 */
export function endPactsAtWar(before: Pick<GameState, "wars">, next: Pick<GameState, "wars" | "alliances">, applied: AppliedChange[]): void {
  const had = new Set(before.wars.map((w) => w.id));
  for (const war of next.wars) {
    if (had.has(war.id)) continue;
    for (const pact of [...next.alliances]) {
      if (!isPact(pact)) continue;
      const attackers = war.attackers.filter((x) => pact.members.includes(x));
      if (!attackers.length || !war.defenders.some((x) => pact.members.includes(x))) continue;
      const left = pact.members.filter((m) => !attackers.includes(m));
      if (left.length < 2) {
        next.alliances = next.alliances.filter((x) => x.id !== pact.id);
        applied.push({ kind: "alliance-ended", alliance: pact.id, name: pact.name, members: [...pact.members] });
      } else next.alliances = next.alliances.map((x) => (x.id === pact.id ? { ...x, members: left } : x));
    }
  }
}

/** The war two countries fight on opposite sides, if any (a truce does not end it). */
export function warBetween(state: Pick<GameState, "wars">, a: string, b: string): War | undefined {
  return state.wars.find((w) => (w.attackers.includes(a) && w.defenders.includes(b)) || (w.attackers.includes(b) && w.defenders.includes(a)));
}

/** Everyone a country fights. */
export function enemiesOf(state: Pick<GameState, "wars">, tag: string): Set<string> {
  const out = new Set<string>();
  for (const w of state.wars) {
    if (w.attackers.includes(tag)) w.defenders.forEach((t) => out.add(t));
    if (w.defenders.includes(tag)) w.attackers.forEach((t) => out.add(t));
  }
  return out;
}

/** Its military allies. */
export function alliesOf(state: Pick<GameState, "alliances">, tag: string): Set<string> {
  const out = new Set<string>();
  for (const a of state.alliances) if (isMilitary(a) && a.members.includes(tag)) a.members.forEach((m) => m !== tag && out.add(m));
  return out;
}

/** Where trust settles between two countries, by their treaties and wars. */
export function trustBase(state: Pick<GameState, "alliances" | "wars">, a: string, b: string): number {
  if (warBetween(state, a, b)) return -60;
  if (allied(state, a, b)) return 30;
  if (pacted(state, a, b)) return 15;
  return 0;
}

/** Who is bound to whom — military allies, pact partners, enemies — indexed once for a pass over many pairs. */
export interface Bonds {
  allies: Map<string, Set<string>>;
  pacts: Map<string, Set<string>>;
  enemies: Map<string, Set<string>>;
}

const NONE = new Set<string>();

export function bondsOf(state: Pick<GameState, "alliances" | "wars">): Bonds {
  const bonds: Bonds = { allies: new Map(), pacts: new Map(), enemies: new Map() };
  const add = (map: Map<string, Set<string>>, a: string, b: string) => {
    let set = map.get(a);
    if (!set) map.set(a, (set = new Set()));
    set.add(b);
  };
  for (const a of state.alliances) {
    const map = isMilitary(a) ? bonds.allies : isPact(a) ? bonds.pacts : null;
    if (map) for (const x of a.members) for (const y of a.members) if (x !== y) add(map, x, y);
  }
  for (const w of state.wars) {
    for (const x of w.attackers) {
      for (const y of w.defenders) {
        add(bonds.enemies, x, y);
        add(bonds.enemies, y, x);
      }
    }
  }
  return bonds;
}

const bound = (map: Map<string, Set<string>>, a: string) => map.get(a) ?? NONE;

/** Where trust settles between enemies at war: the engine's floor for a quarrel short of none (a judgement, as the rest of baseOf). */
const ENEMY_TRUST = -60;

/** Where trust settles, read from the bonds. */
const baseOf = (b: Bonds, a: string, x: string) => (bound(b.enemies, a).has(x) ? ENEMY_TRUST : bound(b.allies, a).has(x) ? 30 : bound(b.pacts, a).has(x) ? 15 : 0);

/** What a sanction costs the target's trust in its sender when imposed (learnFromTurn): an embargo more than lesser measures. */
export const sanctionCost = (scope: Sanction["scope"]): number => (scope === "full" ? -25 : -15);

/**
 * The target's trust in a government that has kept sanctions on it since `since`, when its course begins under them: what
 * the measure cost when imposed (sanctionCost), deepened the longer it has stood towards the trust of enemies at war
 * (ENEMY_TRUST), half way in TIES_YEARS – the time the engine gives a tie to move half way on its own (easeTies). A measure
 * of a year weighs about as a fresh one; one of decades, as the American embargo on Cuba of 1962 by 1999, nearly as a war,
 * and never more.
 */
export function sanctionedTrust(s: Pick<Sanction, "scope" | "since">, date: string): number {
  const cost = sanctionCost(s.scope);
  const years = Math.max(0, yearsBetween(s.since, date));
  return int(clamp(cost + (ENEMY_TRUST - cost) * (1 - 0.5 ** (years / TIES_YEARS)), ENEMY_TRUST, cost));
}

/** How one government sees another: its tie, or where their treaties put it. */
export function tieOf(state: Pick<GameState, "countries" | "alliances" | "wars">, a: string, b: string): Tie {
  return state.countries[a]?.course?.ties[b] ?? { trust: trustBase(state, a, b), tension: warBetween(state, a, b) ? 80 : 0, threat: 0, near: 50 };
}

/** The lowest trust any of a group has in another of it: a trade agreement's term follows it (engine/treatyTerms.ts). */
export function leastTrust(state: Pick<GameState, "countries" | "alliances" | "wars">, members: readonly string[]): number {
  let least = Infinity;
  for (const a of members) for (const b of members) if (a !== b) least = Math.min(least, tieOf(state, a, b).trust);
  return least === Infinity ? 0 : least;
}

/**
 * Whether an attacker threatens a government as the next in line: a neighbour the attacker outnumbers in troops, at a
 * closeness of 60 and up – 1,800 km between where their people live by closeness's own formula (600 km and 30 km for every
 * point below 100). The line is set between Sweden, at 62 from Russia on the 2022 map, which
 * armed Ukraine on 27 February 2022 while still neutral (scenarios/intentions.ts NEUTRAL), and Austria, at 54, neutral
 * by its constitutional law of 26 October 1955, which sent none; Finland (75), the Baltic states (80–81) and Poland
 * (68), the states that armed Ukraine first, lie inside it.
 */
export function nextInLine(state: Pick<GameState, "countries" | "alliances" | "wars">, g: string, against: string): boolean {
  return tieOf(state, g, against).near >= 60 && (state.countries[against]?.economy?.troops ?? 0) > (state.countries[g]?.economy?.troops ?? 0);
}

/** Whether a government keeps sanctions of any scope on another: a quarrel it has taken a side in, sectoral measures included. */
export function sanctioning(state: Partial<Pick<GameState, "sanctions">>, by: string, against: string): boolean {
  return (state.sanctions ?? []).some((s) => s.by === by && s.against === against);
}

/** Whether any two of a group turned on each other: a war between them (a truce too), or sanctions either way. */
export function fallenOut(state: Pick<GameState, "wars"> & Partial<Pick<GameState, "sanctions">>, members: readonly string[]): boolean {
  const among = new Set(members);
  return members.some((a) => members.some((b) => a < b && warBetween(state, a, b))) || (state.sanctions ?? []).some((s) => among.has(s.by) && among.has(s.against));
}

/** The tie of a course to a country, made when missing. */
function tie(state: Pick<GameState, "alliances" | "wars">, course: Course, a: string, b: string): Tie {
  return (course.ties[b] ??= { trust: trustBase(state, a, b), tension: warBetween(state, a, b) ? 80 : 0, threat: 0, near: 50 });
}

/** How close two countries are, 0–100, from where their people live. */
const closeness = (at: Map<string, [number, number]>, a: string, b: string): number | undefined => {
  const pa = at.get(a);
  const pb = at.get(b);
  if (!pa || !pb) return undefined;
  return int(100 * clamp(1 - (distanceKm(pa, pb) - 600) / 3000, 0.1, 1));
};

/**
 * Goodwill between two governments, 1 and up: 1 + the sum of their trust in each other above zero, / 100. It makes a
 * crisis between them likelier to end in a compromise, and a war plan or an incident's march to war less likely to
 * open; distrust adds nothing the tension does not already say.
 */
export const goodwillOf = (state: Pick<GameState, "countries" | "alliances" | "wars">, a: string, b: string) => 1 + Math.max(0, tieOf(state, a, b).trust + tieOf(state, b, a).trust) / 100;

/** A government's appetite for force when it takes office. */
export function hawkFor(regime: RegimeKind, era: ScenarioId, how: Course["set"]["how"], before: number | undefined, noise: number, date?: string): number {
  // The era by the government's own day, not the day the game began (engine/era.ts).
  const base = HAWK_BASE[regime] + (date ? byEra(ERA_HAWK, date) : ERA_HAWK[era]);
  let hawk = base;
  if (how === "coup") hawk = base + 10;
  // Voters who threw out a government chose its opposite as often as not.
  else if (how === "election" && before !== undefined) hawk = 0.5 * base + 0.5 * (100 - before);
  else if (how === "leader" && before !== undefined) hawk = 0.7 * before + 0.3 * base;
  return int(clamp(hawk + noise, 5, 95));
}

/** A spread of ±12 from a roll in [0, 1). */
const spread = (r: number) => (r - 0.5) * 24;

/** How far a government looks abroad: support and stability let it, crises, lost land and a long war turn it inward. */
export function reachOf(state: GameState, tag: string, lost: number, great: boolean): number {
  const c = state.countries[tag];
  const d = c?.domestic;
  if (!d) return 50;
  const critical = countryCrises(state, tag).filter((x) => x.level === "critical").length;
  const wars = state.wars.filter((w) => w.attackers.includes(tag) || w.defenders.includes(tag));
  const long = wars.some((w) => yearsBetween(w.since, state.date) > 2);
  return int(clamp(50 + 0.5 * (d.support - 50) + 0.3 * (d.stability - 50) - 12 * critical - 60 * lost - (long ? 10 : 0) + (great ? 10 : 0), 5, 95));
}

/**
 * The countries that keep a course: the strongest that hold land, the largest economies, any at war or planning, and
 * any that hold land with an army without owning it (armedHolders): HTS sat out the Idlib truce of 2020–24 in no war
 * and among the weakest, and planned its offensive of November 2024 all the same.
 */
export function actorsOf(state: Pick<GameState, "countries" | "regions" | "wars" | "player" | "plans">, power = powers(state)): Set<string> {
  const candidates = [...power.keys()].filter((tag) => tag !== state.player && !state.countries[tag]?.exile);
  const top = (score: (tag: string) => number, n: number) => [...candidates].sort((a, b) => score(b) - score(a) || a.localeCompare(b)).slice(0, n);
  const out = new Set([...top((tag) => power.get(tag) ?? 0, ACTORS), ...top((tag) => state.countries[tag]?.economy?.gdp ?? 0, ECONOMIES)]);
  for (const w of state.wars) for (const tag of [...w.attackers, ...w.defenders]) if (power.has(tag) && tag !== state.player) out.add(tag);
  for (const tag of armedHolders(state)) if (power.has(tag) && tag !== state.player) out.add(tag);
  // Only a strategic plan makes a government one that matters; a peaceful plan is any state's (engine/policies.ts).
  for (const p of state.plans ?? []) if (!p.end && STRATEGIC_KINDS.includes(p.kind)) for (const tag of [p.by, ...(p.partners ?? [])]) if (power.has(tag) && tag !== state.player) out.add(tag);
  return out;
}

/**
 * The great powers: those whose share of the world's output and military spending is at least GREAT_SHARE, read when
 * powers() made the map. A map made otherwise (a test's own) falls back on its six strongest.
 */
export function greatPowers(power: Map<string, number>): Set<string> {
  return GREAT.get(power) ?? new Set([...power].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([tag]) => tag));
}

/** A new course for a country: its government's appetite for force, its aims (the scenario's and what it lost), its ties by treaty. */
export function freshCourse(state: GameState, tag: string, seeded: { aims: Aim[]; hawk?: number; trust?: [string, number][] }, date: string, occupied = occupiedBy(state)): Course {
  const d = state.countries[tag]?.domestic;
  const noise = spread(fixed(`hawk:${state.scenarioId}:${tag}`));
  const hawk = seeded.hawk ?? hawkFor(d?.regime ?? "autocracy", state.scenarioId, "start", undefined, noise, date);
  const claims = seeded.aims.filter((a) => a.kind !== "protect").slice(0, MAX_AIMS);
  const guards = seeded.aims.filter((a) => a.kind === "protect").slice(0, MAX_PLEDGES);
  const course: Course = { hawk, reach: 50, aims: seeded.aims.filter((a) => claims.includes(a) || guards.includes(a)), ties: {}, memory: [], set: { date, how: "start" } };
  for (const e of enemiesOf(state, tag)) tie(state, course, tag, e);
  for (const a of alliesOf(state, tag)) tie(state, course, tag, a);
  for (const aim of course.aims) if (aim.target && state.countries[aim.target]) tie(state, course, tag, aim.target);
  for (const [other, trust] of seeded.trust ?? []) if (state.countries[other] && other !== tag) tie(state, course, tag, other).trust = trust;
  // A government whose course begins under sanctions remembers who keeps them and since when, as it would a sanction
  // imposed in play (learnFromTurn): the measures in force on a start date, laid at setup (scenarios/sanctions.ts), and
  // any standing when a course begins later. The date's own quarrels set the trust where they name the sender.
  const under = (state.sanctions ?? []).filter((s) => s.against === tag && s.by !== tag && state.countries[s.by]).sort((a, b) => a.since.localeCompare(b.since) || a.by.localeCompare(b.by));
  for (const s of under) {
    const trust = sanctionedTrust(s, date);
    if (!seeded.trust?.some(([other]) => other === s.by)) tie(state, course, tag, s.by).trust = trust;
    course.memory.push({ by: s.by, what: "sanctioned", date: s.since, weight: trust });
    forgetLightest(course);
  }
  addClaims(state, tag, course, occupied);
  return course;
}

/**
 * Whether the owner's land its `holder` holds is on its way out by the owner's own word, so that the owner sets out on no
 * war to win it back: a republic of its union that has declared and waits for its day (engine/republics.ts; before the
 * game's first union record, history's declaration before the date with its day still to come), or a handover the owner
 * agreed to that has not come yet (scenarios/colonies.ts `agreed`). Yugoslavia does not set out to reclaim Slovenia
 * after Brioni, nor Ethiopia Eritrea after the Transitional Charter of July 1991. Any other holder of its land stays an
 * occupier to win land back from.
 */
export function leavingHolder(state: Pick<GameState, "date"> & Partial<Pick<GameState, "unions" | "scenarioId">>, owner: string, holder: string): boolean {
  const union = state.unions?.find((u) => u.union === owner && !u.end);
  if (union) {
    if (union.republics.some((r) => r.tag === holder && !r.end && r.stage === "independence" && r.due)) return true;
  } else if (!state.unions && state.scenarioId && REPUBLIC_SEEDS[state.scenarioId]?.some((r) => r.tag === holder && r.declared && r.declared <= state.date && (!r.left || r.left > state.date))) {
    return true;
  }
  return COLONIES.some((c) => c.tag === holder && c.from.includes(owner) && c.agreed !== undefined && c.agreed <= state.date && state.date < c.due);
}

/**
 * Where the cause of a sanction that answered one (Sanction.answers) stands: "live" while its war goes on, or while the
 * crimes it answered recur – a fresh one within a year, the window in which hostile deeds count once (ONCE_A_YEAR) – or
 * while the incident it answered is under a year old;
 * "held" once the war is over but the target still holds the victim's land; "gone" once nothing is left of it; undefined
 * for a sanction of the sender's own quarrel. The senders' will decays after (engine/policies.ts): slowly while land is
 * held – the sanctions over Crimea have stood since 2014 – and as an ebbed quarrel's once the cause is gone, faster in
 * both as their cost at home grows. The League lifted its sanctions on Italy on 15 July 1936 with Ethiopia still held:
 * they had failed and the senders' will was spent – a lift by cost, not by the cause's end.
 */
export function sanctionCause(state: Pick<GameState, "wars" | "date">, s: Pick<Sanction, "against" | "answers">, occupied: Map<string, Map<string, number>>): "live" | "held" | "gone" | undefined {
  const a = s.answers;
  if (!a) return undefined;
  // A measure aimed at the regime stands while it does: its fall lifts it (aggression.ts lapseSanctions).
  if (a.regime) return "live";
  if (a.atrocity && Math.abs(yearsBetween(a.atrocity, state.date)) < 1) return "live";
  if (a.incident && Math.abs(yearsBetween(a.incident, state.date)) < 1) return "live";
  if ((a.war && state.wars.some((w) => w.id === a.war)) || (a.victim && warBetween(state, s.against, a.victim))) return "live";
  return a.victim && occupied.get(a.victim)?.get(s.against) ? "held" : "gone";
}

/** Provinces each country owns that others hold, but for land on its way out by the owner's word (leavingHolder): owner → holder → how many. */
export function occupiedBy(state: Pick<GameState, "regions"> & Partial<Pick<GameState, "date" | "unions" | "scenarioId">>): Map<string, Map<string, number>> {
  const out = new Map<string, Map<string, number>>();
  const date = state.date;
  const leaving = new Map<string, boolean>();
  const gone = (owner: string, holder: string) => {
    if (!date) return false;
    const key = `${owner}|${holder}`;
    if (!leaving.has(key)) leaving.set(key, leavingHolder({ ...state, date }, owner, holder));
    return leaving.get(key)!;
  };
  for (const r of Object.values(state.regions)) {
    if (r.owner === r.controller || gone(r.owner, r.controller)) continue;
    let row = out.get(r.owner);
    if (!row) out.set(r.owner, (row = new Map()));
    row.set(r.controller, (row.get(r.controller) ?? 0) + 1);
  }
  return out;
}

/**
 * The weight left of a claim on land a country ceded to another by a peace that still belongs to the taker: a claim the
 * treaty settled, fading by half every TIES_YEARS after it, as the distrust of a war does; 0 once below an aim's least
 * weight (15) or with no such land.
 */
export function settledClaim(state: Pick<GameState, "regions" | "date"> & Partial<Pick<GameState, "annals">>, tag: string, target: string): number {
  let since: string | undefined;
  let n = 0;
  for (const a of state.annals ?? []) {
    if (a.kind !== "ceded" || a.from !== tag || a.to !== target) continue;
    const still = a.regions.filter((id) => state.regions[id]?.owner === target).length;
    if (!still) continue;
    n += still;
    if (!since || a.date < since) since = a.date;
  }
  if (!since) return 0;
  const cap = int(clamp(40 + 5 * n, 40, 90) * 0.5 ** (Math.max(0, yearsBetween(since, state.date)) / TIES_YEARS));
  return cap >= 15 ? cap : 0;
}

/** Land a country owns that another holds: a claim to win back, the strongest holder first. */
function addClaims(state: Pick<GameState, "regions" | "annals" | "date" | "scenarioId" | "variant">, tag: string, course: Course, occupied: Map<string, Map<string, number>>): void {
  // Land the holder ceded to this country and has taken back is the holder's own again, not this country's to reclaim.
  const cededBy = new Map<string, Set<string>>();
  for (const a of state.annals ?? []) {
    if (a.kind !== "ceded" || a.to !== tag) continue;
    const set = cededBy.get(a.from) ?? new Set<string>();
    for (const id of a.regions) set.add(id);
    cededBy.set(a.from, set);
  }
  const held = new Map<string, number>();
  for (const [by, n] of occupied.get(tag) ?? []) {
    const theirs = cededBy.get(by);
    const own = theirs ? n - [...theirs].filter((id) => state.regions[id]?.owner === tag && state.regions[id]?.controller === by).length : n;
    if (own > 0) held.set(by, own);
  }
  // A claim not the date's own lasts as long as its ground: land of this country's the target holds, or land it ceded to it
  // by a peace, fading (settledClaim). A strategy's claim (strategyRules.ts strategyAims) comes back while the strategy
  // lives, and the strategy ends once that ground is gone (strategy.ts strategyProgress).
  const dated = new Set((intentionsOf(state.scenarioId, state.variant).aims[tag] ?? []).filter(([kind]) => kind === "reclaim").map(([, target]) => target));
  course.aims = course.aims.flatMap((a) => {
    if (a.kind !== "reclaim" || !a.target || dated.has(a.target) || held.has(a.target)) return [a];
    const cap = settledClaim(state, tag, a.target);
    return cap ? [{ ...a, weight: Math.min(a.weight, cap) }] : [];
  });
  for (const [by, n] of [...held].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
    if (course.aims.some((a) => a.kind === "reclaim" && a.target === by)) continue;
    if (course.aims.filter((a) => a.kind !== "protect").length >= MAX_AIMS) break;
    course.aims.push({ kind: "reclaim", target: by, weight: int(clamp(40 + 5 * n, 40, 90)) });
  }
}

/**
 * Hostile deeds remembered once a year: the same deed by the same government within a year is one deed, kept at the
 * gravest – a recognition of rebels, volunteers sent and the entry into their war are one siding with the enemy, an
 * embargo after partial sanctions costs only the difference, an attack judged twice is judged once.
 */
const ONCE_A_YEAR = new Set<DeedKind>(["attacked", "broke-pact", "joined-enemy", "aggression", "occupied", "sanctioned", "stood-aside", "recalled", "broke-relations"]);

/** Something another country did, remembered: trust moves by its weight and the deed joins the memory. */
export function remember(state: GameState, who: string, by: string, what: DeedKind, weight: number, date: string, keep = true): void {
  const course = state.countries[who]?.course;
  if (!course || who === by || !state.countries[by]) return;
  const t = tie(state, course, who, by);
  if (weight < 0 && ONCE_A_YEAR.has(what)) {
    const prior = course.memory.find((m) => m.by === by && m.what === what && Math.abs(yearsBetween(m.date, date)) < 1);
    if (prior) {
      // Only what is graver than the deed already remembered costs more trust.
      if (weight < prior.weight) {
        t.trust = int(clamp(t.trust + weight - prior.weight, -100, 100));
        prior.weight = int(weight);
        prior.date = date;
      }
      return;
    }
  }
  t.trust = int(clamp(t.trust + weight, -100, 100));
  if (!keep) return;
  course.memory.push({ by, what, date, weight: int(weight) });
  forgetLightest(course);
}

/** Memory kept to MAX_MEMORY deeds: the three newest stay; of the rest, the deed that weighs least is forgotten first. */
function forgetLightest(course: Course): void {
  while (course.memory.length > MAX_MEMORY) {
    const old = course.memory.slice(0, -3);
    let drop = 0;
    old.forEach((m, i) => {
      if (Math.abs(m.weight) < Math.abs(old[drop].weight)) drop = i;
    });
    course.memory.splice(drop, 1);
  }
}

/** The most alarm a tie keeps on top of the threat its course computes. */
const MAX_ALARM = 60;

/**
 * Alarm one government feels at another's deed – joint manoeuvres on its borders, a first satellite or missile, a
 * nuclear strike: the threat it sees rises now, and the alarm stays on top of the threat its course computes every
 * turn, halving in a year (easeTies).
 */
export function raiseAlarm(state: GameState, who: string, toward: string, amount: number): void {
  const course = state.countries[who]?.course;
  if (!course || who === toward || !state.countries[toward] || amount <= 0) return;
  const t = tie(state, course, who, toward);
  const before = t.alarm ?? 0;
  const alarm = int(clamp(before + amount, 0, MAX_ALARM));
  t.alarm = alarm;
  t.threat = int(clamp(t.threat + alarm - before, 0, 100));
}

/** Tension one government feels toward another rises. */
export function addTension(state: GameState, who: string, toward: string, amount: number): void {
  const course = state.countries[who]?.course;
  if (!course || who === toward || !state.countries[toward]) return;
  const t = tie(state, course, who, toward);
  t.tension = int(clamp(t.tension + amount, 0, 100));
}

/** The years in which a war's distrust halves on its way back to where the treaties put it (easeTies): a judgement, not a measurement. */
const TIES_YEARS = 8;

/** Time softens: tension and alarm halve in a year, trust drifts back to where the treaties put it in eight. */
export function easeTies(state: GameState, years: number): void {
  const tension = 0.5 ** years;
  const trust = 0.5 ** (years / TIES_YEARS);
  const bonds = bondsOf(state);
  for (const c of Object.values(state.countries)) {
    if (!c.course) continue;
    for (const [other, t] of Object.entries(c.course.ties)) {
      const base = baseOf(bonds, c.tag, other);
      t.trust = int(base + (t.trust - base) * trust);
      // A war keeps tension high.
      t.tension = int(Math.max(bound(bonds.enemies, c.tag).has(other) ? 70 : 0, t.tension * tension));
      if (t.alarm !== undefined) {
        const alarm = int(t.alarm * tension);
        if (alarm >= 1) t.alarm = alarm;
        else delete t.alarm;
      }
    }
  }
}

/**
 * What this turn's changes teach each government about the others: who
 * attacked it, who came to its aid or joined its enemies, who left its bloc,
 * sanctioned or paid it, made peace, or took its land outside a war. The
 * player's deeds are remembered like anyone's.
 */
export function learnFromTurn(before: GameState, next: GameState, applied: AppliedChange[], date: string): void {
  for (const c of applied) {
    if (c.kind === "war") {
      const war = next.wars.find((w) => w.id === c.war);
      if (!war) continue;
      for (const d of war.defenders) {
        for (const a of war.attackers) {
          // An ally that attacks breaks the gravest bond; a pact partner breaks its word.
          if (allied(before, a, d)) remember(next, d, a, "broke-pact", -85, date);
          else if (pacted(before, a, d)) remember(next, d, a, "broke-pact", -70, date);
          else remember(next, d, a, "attacked", -50, date);
          addTension(next, a, d, 80);
          addTension(next, d, a, 80);
        }
      }
      continue;
    }
    if (c.kind === "enter") {
      const war = next.wars.find((w) => w.id === c.war);
      if (!war) continue;
      const friends = war[c.side].filter((t) => t !== c.country);
      const foes = war[c.side === "attackers" ? "defenders" : "attackers"];
      for (const f of friends) remember(next, f, c.country, "came-to-aid", 30, date, friends.length <= 4);
      for (const e of foes) {
        remember(next, e, c.country, "joined-enemy", -35, date, foes.length <= 4);
        addTension(next, e, c.country, 70);
        addTension(next, c.country, e, 70);
      }
      continue;
    }
    if (c.kind === "leave") {
      const bloc = before.alliances.find((a) => a.id === c.alliance);
      if (!bloc || !(isMilitary(bloc) || isPact(bloc))) continue;
      for (const m of bloc.members) if (m !== c.country) remember(next, m, c.country, "left-bloc", -20, date, bloc.members.length <= 6);
      continue;
    }
    if (c.kind === "alliance") {
      const bloc = next.alliances.find((a) => a.id === c.alliance);
      if (!bloc || !(isMilitary(bloc) || isPact(bloc))) continue;
      for (const a of bloc.members) for (const b of bloc.members) if (a !== b) remember(next, a, b, "allied", 15, date, bloc.members.length <= 3);
      continue;
    }
    if (c.kind === "sanction") {
      if (c.change === "lifted") remember(next, c.against, c.by, "sanctioned", 5, date, false);
      else {
        remember(next, c.against, c.by, "sanctioned", sanctionCost(c.change), date);
        addTension(next, c.against, c.by, 15);
      }
      continue;
    }
    if (c.kind === "funds") {
      if (!["grant", "aid", "arms"].includes(c.type) || !next.countries[c.from]) continue;
      const gdp = Math.max(0.01, next.countries[c.to]?.economy?.gdp ?? 1);
      remember(next, c.to, c.from, "aided", clamp((c.amount / gdp) * 200, 3, 20), date);
      continue;
    }
    if (c.kind === "peace" && c.sides && !c.frozen) {
      const war = before.wars.find((w) => w.id === c.war);
      if (!war) continue;
      const small = war.attackers.length <= 3 && war.defenders.length <= 3;
      for (const a of war.attackers) {
        for (const d of war.defenders) {
          remember(next, a, d, "made-peace", 10, date, small);
          remember(next, d, a, "made-peace", 10, date, small);
          const ta = next.countries[a]?.course?.ties[d];
          const td = next.countries[d]?.course?.ties[a];
          if (ta) ta.tension = int(ta.tension * 0.5);
          if (td) td.tension = int(td.tension * 0.5);
          // The treaty settles what the two fought over: an ambition on the other's land ends with it, whatever was won.
          // A claim on land of its own the other still holds stays with its ground (addClaims). The Bangkok accord of
          // August 1966 ended Indonesia's confrontation with Malaysia for good (en.wikipedia.org/wiki/Indonesia–Malaysia_confrontation).
          if (c.sides.includes(a) && c.sides.includes(d)) {
            for (const [who, other] of [[a, d], [d, a]] as const) {
              const course = next.countries[who]?.course;
              if (course) course.aims = course.aims.filter((x) => !(x.kind === "expand" && x.target === other));
            }
          }
        }
      }
      continue;
    }
  }
  // Land taken outside a war between the two: an occupation, and an outrage.
  const taken = new Map<string, Set<string>>();
  for (const c of applied) {
    if ((c.kind === "occupy" || c.kind === "annex") && c.from !== c.to && next.countries[c.from] && !warBetween(before, c.from, c.to) && !warBetween(next, c.from, c.to)) {
      const set = taken.get(c.from) ?? new Set<string>();
      set.add(c.to);
      taken.set(c.from, set);
    }
  }
  for (const [victim, takers] of taken) {
    for (const by of takers) {
      remember(next, victim, by, "occupied", -40, date);
      addTension(next, victim, by, 40);
    }
  }
}

/**
 * The incidents the game master told of: an event of war between two countries not at war raises tension both ways,
 * a little – unless the engine's own incident between them this period already did (`told`, "a|b" with a before b):
 * the game master tells that one, and it is counted once.
 */
export function incidentsFromEvents(next: GameState, events: { kind: string; countries: string[] }[], told: Set<string> = new Set()): Map<string, number> {
  const raised = new Map<string, number>();
  for (const e of events) {
    if (e.kind !== "war" && e.kind !== "military") continue;
    const tags = [...new Set(e.countries)].filter((t) => next.countries[t]).slice(0, 4);
    for (const a of tags) {
      for (const b of tags) {
        if (a >= b || warBetween(next, a, b) || told.has(`${a}|${b}`)) continue;
        const key = `${a}|${b}`;
        const now = raised.get(key) ?? 0;
        if (now >= 16) continue;
        raised.set(key, now + 8);
        addTension(next, a, b, 8);
        addTension(next, b, a, 8);
      }
    }
  }
  return raised;
}

/**
 * The changes of government that change the regime and the people it rests on: a coup, a revolution, a rising. Such a
 * government does not inherit its predecessor's distrust, nor is it held to it: when rivals undergo a change in the source
 * of leader support the chance their rivalry ends rises sharply, and a regime transition adds to it on its own (Rooney,
 * "Sources of Leader Support and Interstate Rivalry", International Interactions 44(5), 2018); changes in a leader's
 * support coalition drive changes of foreign policy, more so outside democracies (Mattes, Leeds and Carroll,
 * International Studies Quarterly 59(2), 2015). Suharto's government ended Indonesia's Confrontation of Malaysia by the
 * Bangkok Agreement of 11 August 1966, restored relations on 31 August 1967 and founded ASEAN with it. An election lost or a
 * successor of the same regime keeps the state's quarrels (not done: an election that brings a new coalition to power).
 */
export const NEW_REGIME: ReadonlySet<string> = new Set(["coup", "revolution", "rising"]);

/**
 * A new regime's ties start where the treaties put them (freshCourse), both ways: its distrust of others and theirs of it
 * that sank below that are forgotten. Not toward an enemy it is at war with, nor between it and a state that holds the
 * other's land: a war or an occupation is the new regime's own quarrel.
 */
function reconcile(next: GameState, tag: string, occupied: Map<string, Map<string, number>>): void {
  const bonds = bondsOf(next);
  const held = (a: string, b: string) => Boolean(occupied.get(a)?.get(b) || occupied.get(b)?.get(a));
  const mend = (who: string, other: string) => {
    const t = next.countries[who]?.course?.ties[other];
    if (!t || bound(bonds.enemies, who).has(other) || held(who, other)) return;
    const base = baseOf(bonds, who, other);
    if (t.trust < base) t.trust = base;
  };
  for (const other of Object.keys(next.countries[tag]?.course?.ties ?? {})) mend(tag, other);
  for (const c of Object.values(next.countries)) if (c.tag !== tag) mend(c.tag, tag);
}

/**
 * A government that changed this turn brings its own course: a new appetite
 * for force (an election swings it, a coup hardens it), and its aims judged
 * again; a new regime its own ties (reconcile). Returns the countries whose course was set anew.
 */
export function newGovernments(next: GameState, from: string): string[] {
  const out: string[] = [];
  let occupied: ReturnType<typeof occupiedBy> | undefined;
  for (const c of Object.values(next.countries)) {
    const changed = c.domestic?.changed;
    if (!c.course || !changed || changed.date <= from || changed.date <= c.course.set.date) continue;
    const before = c.course.hawk;
    const noise = spread(roll(next.seed ?? next.id, next.turn, `hawk:${c.tag}`));
    const hawk = hawkFor(c.domestic!.regime, next.scenarioId, changed.how, before, noise, changed.date);
    c.course.hawk = hawk;
    c.course.set = { date: changed.date, how: changed.how };
    // Old ambitions outlive only a government with the appetite for them, and never the regime whose they were: a coup or
    // a revolution brings its own, and a claim on lost land is the one it inherits, weighed by its appetite. Suharto's New
    // Order, in power from 1966, ended Sukarno's confrontation with Malaysia and founded ASEAN with it in 1967
    // (en.wikipedia.org/wiki/Indonesia–Malaysia_confrontation). A word given to a protégé at war is weighed again too:
    // doves cut their support for it, hawks raise it.
    const regime = NEW_REGIME.has(changed.how);
    c.course.aims = c.course.aims
      .map((a) => {
        if (a.kind === "expand") return { ...a, weight: regime ? 0 : hawk >= 50 ? a.weight : int(a.weight / 2) };
        if (a.kind === "reclaim") return { ...a, weight: int(clamp(a.weight * (0.5 + hawk / 100), 10, 100)) };
        if (a.kind === "protect" && a.target && enemiesOf(next, a.target).size > 0) return { ...a, weight: int(clamp(hawk < 40 ? a.weight * 0.6 : hawk >= 60 ? a.weight + 10 : a.weight, 0, 100)) };
        return a;
      })
      .filter((a) => a.weight >= 15);
    if (regime) reconcile(next, c.tag, (occupied ??= occupiedBy(next)));
    out.push(c.tag);
  }
  return out;
}

/**
 * Every course looks at the world again: how far the government looks
 * abroad, its aims (a claim on land others took), and its ties — the
 * closeness and trade of each country (with the map), whether their land
 * touches (with the map's neighbours), the threat it sees, and which
 * countries matter most to it.
 */
export function refreshCourses(next: GameState, map: Record<string, MapRegion> | null, power: Map<string, number>, neighbors?: Record<string, string[]> | null, days?: { from: string; to: string }): void {
  const land = neighbors ? landContacts(next, neighbors) : null;
  const lost = lostShares(next, map);
  const great = greatPowers(power);
  const at = map ? countryCentres(next, map) : null;
  const courses = Object.values(next.countries).filter((c) => c.course);
  const shares = at ? exportShares(next, courses.map((c) => c.tag), at) : null;
  const bonds = bondsOf(next);
  const occupied = occupiedBy(next);
  const candidates = [...power.keys()];
  // Live war plans by planner: a plan past its incident – threats, mobilisation, an ultimatum – makes its target afraid.
  const plansAgainst = new Map<string, Set<string>>();
  for (const p of next.plans ?? []) {
    if (p.end || p.kind !== "war" || !p.target || p.stage === "incident") continue;
    const set = plansAgainst.get(p.target) ?? new Set<string>();
    set.add(p.by);
    plansAgainst.set(p.target, set);
  }
  for (const c of courses) {
    const course = c.course!;
    course.reach = reachOf(next, c.tag, lost.get(c.tag) ?? 0, great.has(c.tag));
    // What the strategies wrote last turn goes, and what they still stand for is put back below: an aim of a strategy
    // that has ended does not outlive it (Indonesia's on Malaysia stayed at 70 for fifty years of a run of 1964).
    course.aims = course.aims.filter((a) => !a.strategy);
    addClaims(next, c.tag, course, occupied);
    // What the country is after for decades stands in every government's course (engine/strategy.ts): a new cabinet does not forget it.
    // A claim's weight is its ground's: the land of its own the target holds (as addClaims weighs it), else the fading
    // claim on land a peace ceded to it.
    const ground = (target: string) => {
      const n = occupied.get(c.tag)?.get(target) ?? 0;
      return n ? int(clamp(40 + 5 * n, 40, 90)) : settledClaim(next, c.tag, target);
    };
    // An expansion whose government no longer wants the land of its own accord – cleared this turn by a peace or a new
    // regime – writes no aim while it waits to lapse at the turn's close (strategyRules.ts wantedStill).
    for (const aim of strategyAims(c.strategies?.filter((s) => wantedStill(next, c.tag, s, course.aims)), ground)) {
      const held = course.aims.find((a) => a.kind === aim.kind && a.target === aim.target);
      if (held) held.weight = Math.max(held.weight, aim.weight);
      else if (course.aims.filter((a) => a.kind !== "protect").length < MAX_AIMS) course.aims.push(aim);
    }
    // Aims at countries that are gone go with them, and a pledge given after an aggression lapses after its decade (engine/aggression.ts).
    course.aims = course.aims.filter((a) => (!a.target || power.has(a.target) || next.countries[a.target]?.dormant) && !(a.until && a.until <= (days?.to ?? next.date)));

    const pa = power.get(c.tag) ?? 0;
    const enemies = bound(bonds.enemies, c.tag);
    const mine = bound(bonds.allies, c.tag);
    const pacts = bound(bonds.pacts, c.tag);
    const row = shares?.get(c.tag);
    const planned = new Set<string>();
    for (const p of next.plans ?? []) {
      if (p.end) continue;
      if (p.by === c.tag) [p.target, ...(p.partners ?? [])].forEach((x) => x && planned.add(x));
      if (p.target === c.tag) planned.add(p.by);
    }
    const remembered = new Set(course.memory.map((m) => m.by));
    const aimed = new Set(course.aims.map((a) => a.target));
    // Those it stands by: an attack on them is an attack on its own interests.
    const guarded = new Set([...mine, ...course.aims.filter((a) => a.kind === "protect" && a.target).map((a) => a.target!)]);
    const scored: { tag: string; salience: number; kept: boolean; tie: Tie }[] = [];
    for (const other of candidates) {
      if (other === c.tag) continue;
      const existing = course.ties[other];
      const near = (at && closeness(at, c.tag, other)) ?? existing?.near ?? 50;
      const share = row ? (row.get(other) ?? 0) : (existing?.trade ?? 0) / 100;
      const base = baseOf(bonds, c.tag, other);
      const t = existing ?? { trust: base, tension: 0, threat: 0, near };
      const pb = power.get(other) ?? 0;
      const theirs = bound(bonds.allies, other);
      let rival = false;
      for (const x of theirs) if (enemies.has(x) || (course.ties[x]?.trust ?? 0) <= -30) rival = true;
      let fightsFriends = false;
      for (const x of bound(bonds.enemies, other)) if (guarded.has(x)) fightsFriends = true;
      let hostility = 0.25 + t.tension / 100 + Math.max(0, -t.trust) / 100;
      if (rival) hostility += 0.3;
      if (fightsFriends) hostility += 0.5;
      if (plansAgainst.get(c.tag)?.has(other)) hostility += 0.4;
      if (enemies.has(other)) hostility += 1;
      if (mine.has(other)) hostility -= 0.7;
      else if (pacts.has(other)) hostility -= 0.3;
      // What the two are after for decades (engine/strategy.ts): the rival it holds in check and the great power behind
      // its goal look the more hostile, an aim at its own land is no secret, and a great power that keeps a following
      // makes more of another's.
      hostility += strategyHostility(c.strategies, other) + strategyMenace(next.countries[other]?.strategies, c.tag);
      if (rival && great.has(other)) hostility += sphereWeight(c.strategies);
      // A hostile power with the bomb reaches far beyond its borders: its bombers, and later its missiles, carry the threat (engine/atom.ts).
      const nuclear = next.countries[other]?.arsenal?.nuclear && hostility > 0.5 ? NUCLEAR_REACH : 0;
      const reach = pb * (Math.max(near, nuclear) / 100);
      // The alarm its deeds raised stays on top of what power, closeness and hostility say (raiseAlarm).
      const threat = int(clamp((100 * reach) / (pa + reach + 0.01) * clamp(hostility, 0, 1.5) + (t.alarm ?? 0), 0, 100));
      const kept = enemies.has(other) || aimed.has(other) || remembered.has(other) || planned.has(other);
      const salience = threat + t.tension + Math.abs(t.trust - base) / 2 + 100 * share + (mine.has(other) ? 25 + 40 * pb : 0) + (other === next.player ? 10 : 0);
      const updated: Tie = { trust: t.trust, tension: t.tension, threat, near };
      if (t.alarm) updated.alarm = t.alarm;
      if (share > 0.005) updated.trade = int(share * 100);
      if (land ? land.has(c.tag < other ? `${c.tag}|${other}` : `${other}|${c.tag}`) : existing?.land) updated.land = true;
      scored.push({ tag: other, salience, kept, tie: updated });
    }
    scored.sort((a, b) => Number(b.kept) - Number(a.kept) || b.salience - a.salience);
    course.ties = Object.fromEntries(scored.filter((s, i) => (s.kept && i < MAX_TIES_KEPT) || i < MAX_TIES).map((s) => [s.tag, s.tie]));
  }
}
