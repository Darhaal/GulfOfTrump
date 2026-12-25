import { armyCanSplit, castAbroad, COUP_FAILING_STATE, COUP_SPLIT_STABILITY, COUP_SUCCESS, coupOdds, coupRiskIn, incomes, keepChance, lostShares, warsOf } from "./abroad";
import { capitalOf } from "./capitals";
import { colonialOf } from "./colonialLand";
import { divergenceOf, type Divergence } from "./divergence";
import { callUpRoom, nationalAccounts, reservistsOf, type Accounts } from "./economy";
import { seaCutsOf } from "./forces";
import { governs } from "./governs";
import { BLOC_TERM, castPlans, holdsToDay, letDown, peaceChance, peaceSettlement, STOOD_ASIDE_TRUST, warName, type PeaceTerms, type PlanChoice, type PlanMove } from "./intentions";
import { alliesGap, CARRY_MONTHS, callMonths, enemyAtDoor, homeBorders, warCallUpParts, totalWarArmy } from "./mobilisation";
import { countryName } from "./names";
import { peopleIn } from "./population";
import { provisionBooks, provisionOf, type ProvisionBooks } from "./provision";
import { mapIndexOf, neighboursOf } from "./provinces";
import { seaOpenings } from "./seaTrade";
import { landContacts, plannerHolders, powers } from "./relations";
import { DECLARE, castUnions } from "./republics";
import { regionOf, type Region } from "./societyTables";
import { becauseEn } from "./standoffs";
import type { Correction, GameState, MapRegion, Plan, RegimeKind, War } from "./types";
import { readState, willToFight, type Reading } from "./warMeans";

export type { Correction } from "./types";

/**
 * The briefing: the contract between the engine and the game master (docs/master-and-engine-plan.md; agreed by Ivan and
 * John on 30 November 2026, ivan-briefing-contract.md). The engine counts and prices, the master chooses, and the engine
 * applies the choice within bounds. Each turn the engine names the hot spots where another government has a choice to
 * make, gives their state and trend, two or three options it has priced, and its own pick – the default when the master
 * is silent, offline or out of bounds (WORLD_STATS). The master answers in `decisions` (engine/outcome.ts DecisionSchema);
 * the engine casts the turn's dice with each choice in place of its own (engine/decisions.ts), and what it cuts of the
 * answer comes back next turn as corrections with their reason.
 */

/** What a hot spot is about. */
export type SpotKind = "war" | "plan" | "crisis" | "civil-war" | "republic" | "government" | "unrest" | "hunger" | "economy";

/** The part of the world a spot belongs to, for the world's decisions split into a few requests by region. */
export type SpotRegion = "europe" | "mena" | "asia" | "americas" | "africa";

/** One choice the engine priced for a spot. */
export interface SpotOption {
  /** What the choice is: "go", "stand-down", "seek-peace", "call-up", "concede", "crack-down", "secede-now", "hold"… */
  id: string;
  /** One English line with its price, in the engine's figures and units: "seek peace – cede Karelia; will 22, army standing". */
  line: string;
  /** The figures a decision may set for this choice, each within its bounds (min, max): the share of a call-up, a term's land. */
  bounds?: Record<string, [number, number]>;
}

/**
 * A place in the world where a government has a choice to make this turn: another's, which the master decides, or the
 * player's own (`own`), which the player's orders decide and whose assessment is what the ministers expect.
 */
export interface HotSpot {
  /** Stable across turns (a war's is "war:<War.id>", which John's turn plan routes by): "war:<id>", "plan:<id>", "crisis:<id>", "civil:<id>", "republic:<tag>", "government:<tag>" (a vote), "coup:<tag>", "hunger:<tag>"… */
  id: string;
  kind: SpotKind;
  /** The government whose choice this is; the player's only on an `own` spot. */
  decides: string;
  /** The player's own spot: the master never answers it (its decisions are cut, with a correction), and its assessment
   *  is the ministers' report to the player. */
  own?: true;
  region: SpotRegion;
  /** How much the spot weighs in the world this turn: the master's requests are ordered and split by it. */
  weight: number;
  /** New since the last turn, or standing: the briefing gives what changed first. */
  new: boolean;
  /** The figures and their trend, one English line each: "front: Germany holds 31% of Poland, +12% this month". */
  state: string[];
  /** Two or three choices, each priced. */
  options: SpotOption[];
  /** The engine's own pick and why: the default when the master is silent, offline or out of bounds. */
  assessment: { option: string; why: string };
  /**
   * Where history holds the spot to its day – an eve's war; in a game that follows history's course its seeded wars,
   * entries into war and peaces, and its republics' days – what history did: "history's day 1939-09-17". The engine's pick stands and the
   * master's other choice is cut (engine/decisions.ts).
   */
  history?: string;
  /** The traits of the leader who decides that weighed in the assessment (risk, whom they lean on, what they fear). */
  leader?: string;
  /** The plan the spot is about (engine/intentions.ts), for a plan's or a peace's spot: the engine's own reference. */
  plan?: string;
}

/** What the engine tells the master each turn. */
export interface Briefing {
  /** New spots first, then standing ones; within each, by weight. */
  spots: HotSpot[];
  /** How far the world has left history, for a game that follows history's course (engine/divergence.ts); not with `prices: false`. */
  divergence?: Divergence;
  /** The last turn's corrections of the master's answer. */
  corrections: Correction[];
}


/** The briefing's world regions from the society tables' finer ones (engine/societyTables.ts regionOf). */
const SPOT_REGION: Record<Region, SpotRegion> = { west: "europe", east: "europe", soviet: "europe", nam: "americas", lat: "americas", mena: "mena", ssa: "africa", eas: "asia", sas: "asia", sea: "asia", oce: "asia" };

/** A government's region: its capital's, else Europe's for a government with none on the map. */
function regionOfTag(state: GameState, tag: string, map: Record<string, MapRegion> | null): SpotRegion {
  const id = map ? capitalOf(state, tag, map).id : undefined;
  const p = id ? map?.[id] : undefined;
  return p ? SPOT_REGION[regionOf(p)] : "europe";
}

const nameOf = (tag: string) => countryName(tag)?.en ?? tag;

/** A chance as the briefing gives it: "62%". */
const pct = (x: number) => `${Math.round(x * 100)}%`;

/** A government by its regime, in the briefing's words: "its elected government", "its one-party government". */
const GOVERNMENT: Record<RegimeKind, string> = { democracy: "elected", limited: "semi-free", party: "one-party", autocracy: "autocratic", military: "military" };

/**
 * The least chance on the engine's own odds an outcome of a vote or a coup needs to be offered to the master: one in
 * twenty. Past it a vote is a landslide's – a free vote's government some 21 points over an even year (keepChance) –
 * and the master does not turn it by narrative. The dice's own outcome is always offered: it is what the turn casts.
 * A design bound, not a figure of history.
 */
const ODDS_FLOOR = 0.05;

/**
 * What the prices of the plan and peace spots read, built once for a state and its map and only as far as a spot asks:
 * the provision books, the national accounts and the moves of every war and entry into a war under "go" need the map;
 * the will to fight, the shares of land held and the powers are read as the dice read them, without it. Kept per state
 * object (PRICED), so the briefings built of the same state – each stage's request, the turn's plan – pay for them
 * once; the decisions' check (decisions.ts) reads no prices and builds none.
 */
interface Prices {
  map: Record<string, MapRegion> | null;
  /** The turn, day and counts of wars and plans the books were read on: a state changed in place is read afresh. */
  stamp: string;
  /** The map's neighbours (provinces.ts neighboursOf): without them no food is priced, as the books and the sea's cut would differ from the turn's. */
  neighbours: Record<string, string[]> | null;
  accounts?: Map<string, Accounts>;
  books?: ProvisionBooks;
  reading?: Reading;
  lost?: Map<string, number>;
  power?: Map<string, number>;
  go?: Map<string, PlanMove>;
  /** The provinces of the live colonies (colonialLand.ts colonialOf): what who-is-at-whose-door leaves out. */
  colonial?: Set<string>;
  /** The finished prices, by what they price ("go:<plan>", "terms:<plan>:<who>", "fight:<tag>"): each built once a state and stamp. */
  lines?: Map<string, string | undefined>;
}

/** A price kept in the state's books (Prices.lines): built the first time a briefing of the state asks for it. */
function once(prices: Prices, key: string, build: () => string | undefined): string | undefined {
  prices.lines ??= new Map();
  if (!prices.lines.has(key)) prices.lines.set(key, build());
  return prices.lines.get(key);
}

const PRICED = new WeakMap<GameState, Prices>();

/** The prices' books for a state and its map: the memo kept for the state, or a fresh one where the map or the state's stamp is another. */
function pricesFor(state: GameState, map: Record<string, MapRegion> | null): Prices {
  const stamp = `${state.turn}|${state.date}|${state.wars.length}|${state.plans?.length ?? 0}`;
  const kept = PRICED.get(state);
  if (kept && kept.map === map && kept.stamp === stamp) return kept;
  const fresh: Prices = { map, stamp, neighbours: (map && neighboursOf(map)) || null };
  PRICED.set(state, fresh);
  return fresh;
}

/** A head count, thousands, as the briefing gives it: "870 thousand", "1.4 M" – millions from a thousand thousand, rounded first. */
const count = (x: number) => (Math.round(x) >= 1000 ? `${(x / 1000).toFixed(1)} M` : `${Math.round(x)} thousand`);

/** A head count of soldiers, thousands, as the briefing gives it: "870 thousand", "1.4 M". */
const men = (x: number) => count(x);

/** People, thousands, as the briefing gives them: "8.1 M people", "640 thousand people". */
const people = (x: number) => `${count(x)} people`;

/** An option's line with its price: "<the action's words> – <price>", or the words alone where there is none. */
const priced = (line: string, price: string | undefined) => (price ? `${line} – ${price}` : line);

/** Names joined for a line: "France, UK". */
const namesOf = (tags: readonly string[]) => tags.map(nameOf).join(", ");

/**
 * A side's soldiers for a war, thousands (Economy.troops): each member's army split between the wars it fights as the
 * front's strength is (fronts.ts warStrength), with `more` wars to come – the one a plan would open or go into.
 */
function sideMen(state: GameState, tags: readonly string[], more = 0): number {
  return tags.reduce((sum, t) => sum + (state.countries[t]?.economy?.troops ?? 0) / Math.max(1, warsOf(state, t).length + more), 0);
}

/** A country's food now, % (provision.ts provisionOf), on the shared books; undefined without the map's neighbours. */
function foodOf(state: GameState, prices: Prices, tag: string, at: GameState = state): number | undefined {
  if (!prices.map || !prices.neighbours) return undefined;
  prices.accounts ??= nationalAccounts(state, prices.map);
  prices.books ??= provisionBooks(state, prices.map, prices.accounts, prices.neighbours);
  return provisionOf(at, tag, prices.map, prices.books)?.lines.find((l) => l.kind === "food")?.level;
}

/** The will to fight a side's people have, 0–100, as the dice read it (warMeans.ts willToFight without the map). */
function willOf(state: GameState, prices: Prices, tag: string): number {
  prices.reading ??= readState(state);
  return Math.round(willToFight(state, tag, null, prices.reading));
}

/**
 * The price of "go" on a war or an entry into a war: nothing until it opens the war this period (its move under "go",
 * castPlans with the choice), then its general mobilisation – all its trained reserves past the army it has
 * (mobilisation.ts warCallUpParts, mobilising) on the era's timetable (callMonths) and, with no enemy at its door, its
 * draft for its allies' line (alliesGap) over the year the draft's pace is measured by (CARRY_MONTHS), read with the
 * context the economy's call-up reads (economy.ts advanceEconomies) – within the men it can still call up and arm
 * (economy.ts callUpRoom); and its people's food once they are all in: the army's bread and the imports the enemy's
 * fleet cuts at sea in that war alone (forces.ts seaCutsOf), on top of the cut it suffers now. The call-up is a ceiling
 * over that time, not this turn's: the economy brings it in month by month. Undefined without the map.
 */
function goPrice(state: GameState, prices: Prices, p: Plan): string | undefined {
  if (!prices.map) return undefined;
  return once(prices, `go:${p.id}`, () => goPriceOf(state, prices, p));
}

function goPriceOf(state: GameState, prices: Prices, p: Plan): string | undefined {
  if (!prices.map) return undefined;
  prices.go ??= new Map(
    castPlans(state, new Map((state.plans ?? []).filter((x) => !x.end && (x.kind === "war" || x.kind === "join")).map((x) => [x.id, "go" as PlanChoice])), { neighbors: prices.neighbours }).map((m) => [m.plan, m]),
  );
  const move = prices.go.get(p.id);
  if (!move || move.end || !reaches(move, "action")) {
    // Where "go" leaves it this period: a war climbs to the brink (its ladder has preparation first), an entry into a war
    // mobilises after its decision.
    const next = move?.end
      ? "the plan ends this turn whatever the choice"
      : move?.stage === "decision" && p.stage !== "decision"
        ? "it moves to the brink"
        : move?.stage === "preparation" && p.kind === "join"
          ? "it mobilises to go in"
          : move?.stage === "preparation"
            ? "it is still getting ready"
            : "it cannot move yet";
    return `nothing called up this turn: ${next}`;
  }
  const e = state.countries[p.by]?.economy;
  prices.accounts ??= nationalAccounts(state, prices.map);
  const a = prices.accounts.get(p.by);
  if (!e || !a) return undefined;
  // The war it opens or goes into: the world the call-up and the food are read in.
  const open = p.kind === "join" ? state.wars.find((w) => w.id === p.war) : undefined;
  const war: War | undefined =
    p.kind === "war" && p.target
      ? { id: `priced:${p.id}`, name: warName(state, p.by, p.target), attackers: [p.by], defenders: [p.target], since: state.date }
      : open && p.side
        ? { ...open, [p.side]: [...open[p.side], p.by] }
        : undefined;
  const wars = war ? [...state.wars.filter((w) => w.id !== war.id), war] : state.wars;
  const callState = { countries: state.countries, wars, date: state.date, regions: state.regions, garrisons: state.garrisons };
  // Who could march onto whose soil in that world, and – with no enemy at its door – its share of what its allies at
  // theirs lack: the context the economy's call-up reads.
  prices.colonial ??= colonialOf(state, prices.map).land;
  const borders = prices.neighbours ? homeBorders({ regions: state.regions, wars }, prices.map, prices.neighbours, prices.colonial) : null;
  const overseas = borders && !enemyAtDoor(callState, p.by, borders.get(p.by)) ? alliesGap(callState, p.by, borders, prices.map, prices.accounts, state.player) : 0;
  // A total war's footing in that world: an army as large as its enemies' (engine/mobilisation.ts totalWarArmy).
  const footing = prices.neighbours ? totalWarArmy(callState, p.by, landContacts(state, prices.neighbours), enemyAtDoor(callState, p.by, borders?.get(p.by)), a.homeMobilisable) : 0;
  const parts = warCallUpParts(callState, p.by, {
    atWar: true,
    atHome: 0,
    mobilisable: a.mobilisable,
    years: CARRY_MONTHS / 12,
    trained: a.trained,
    borders: borders?.get(p.by),
    reserves: prices.accounts,
    mobilising: true,
    overseas,
    footing,
    pool: a.homeMobilisable,
    reach: a.reach,
    reservists: reservistsOf(state, p.by, a),
  });
  const room = callUpRoom(state, p.by, e.troops, a.mobilisable);
  const reserves = Math.max(0, Math.min(parts.total - parts.recruits, room));
  const drafted = Math.max(0, Math.min(parts.recruits, room - reserves));
  const n = reserves + drafted;
  // The era's timetable, interpolated between its anchor years, to a tenth of a month.
  const months = Math.round(callMonths(state.date) * 10) / 10;
  const call =
    n < 1
      ? "no trained reserves left to call up"
      : drafted < 1
        ? `call-up up to ~${men(n)} within ${months} months`
        : `call-up up to ~${men(n)} within ${CARRY_MONTHS} months: ${reserves >= 1 ? `its reserves ~${men(reserves)} within ${months} months, ~${men(drafted)} more` : `~${men(drafted)}`} by draft for its allies' line`;
  // Its own fleet's cut at sea in the war it opens or goes into, alone, on top of what it suffers now.
  const now = foodOf(state, prices, p.by);
  if (!war || now === undefined || !prices.neighbours) return call;
  const alone = { ...state, wars: [war] };
  const index = mapIndexOf(prices.map);
  const cut = seaCutsOf(alone, prices.map, prices.neighbours, index?.sea ? seaOpenings(alone, index) : undefined).get(p.by)?.cut ?? 0;
  const at: GameState = { ...state, wars, countries: { ...state.countries, [p.by]: { ...state.countries[p.by], economy: { ...e, troops: e.troops + n, tradeCut: Math.max(e.tradeCut, cut) } } } };
  const after = foodOf(state, prices, p.by, at);
  return after === undefined ? call : `${call}; food ${now}% → ${after}% once all are in`;
}

/**
 * A peace's terms in the briefing's words, for the side that asks (`asking`, its war's side): what it cedes, what it keeps
 * of the other's land, how many held provinces go back, and the land it leaves a nation – "cede Warsaw, Łódź +10 more
 * (12 provinces, 8.1 M people), 3 held provinces go back"; with `who`, said of that side's government ("Poland cedes …").
 * Read on the map: without it the terms differ from the turn's and are not given.
 */
function termsLine(state: GameState, map: Record<string, MapRegion>, terms: PeaceTerms | null, asking: readonly string[], who?: string): string {
  if (!terms) return "no war left to end";
  if (terms.how === "frozen") return "the line freezes where it stands: no land changes hands";
  if (terms.how === "victory") return "the rebels take the state";
  const part = (ids: readonly { id: string }[]) => {
    const sized = ids.map((c) => ({ id: c.id, people: peopleIn(state.regions[c.id], map[c.id]) })).sort((a, b) => b.people - a.people || a.id.localeCompare(b.id));
    const top = sized.slice(0, 2).map((c) => map[c.id]?.name ?? c.id);
    const more = sized.length - top.length;
    const total = sized.reduce((sum, c) => sum + c.people, 0);
    return `${top.join(", ")}${more > 0 ? ` +${more} more` : ""} (${sized.length} province${sized.length === 1 ? "" : "s"}${total > 0 ? `, ${people(total)}` : ""})`;
  };
  if (terms.how === "partition")
    return terms.changes.length ? `each side keeps what it holds: ${part(terms.changes)} change${terms.changes.length === 1 ? "s" : ""} hands` : "each side keeps what it holds: no land changes hands";
  const cedes = terms.changes.filter((c) => asking.includes(c.from));
  const gains = terms.changes.filter((c) => !asking.includes(c.from));
  const back = terms.back ? `, ${terms.back} held province${terms.back === 1 ? " goes" : "s go"} back` : "";
  const ceded = cedes.length ? `${who ? `${who} cedes` : "cede"} ${part(cedes)}` : "";
  const kept = gains.length ? `${who ? (ceded ? "keeps" : `${who} keeps`) : "keep"} ${part(gains)} it holds` : "";
  const deal = [ceded, kept].filter(Boolean).join(" and ") || "no land changes hands";
  // A nation's land left in its hands, its owner kept (movements.ts leftLand).
  const leaves = terms.leaves ? `; ${who ? `${who} leaves` : "leave"} ${part(terms.leaves.ids.map((id) => ({ id })))} in ${nameOf(terms.leaves.tag)}'s hands, keeping it by law` : "";
  // The land held across the armistice of a member that left the war before (armisticeClaims.ts), which its end settles.
  const takers = [...new Set((terms.across ?? []).map((c) => c.to))];
  const across = takers.map((to) => `; ${nameOf(to)} keeps ${part((terms.across ?? []).filter((c) => c.to === to))} held across an armistice`).join("");
  return `${deal}${back}${leaves}${across}`;
}

/** What led to a plan, for its line: nothing for a plan the scenario seeds, whose history gives the day instead. */
const causeOf = (p: Plan) => (p.cause === "seeded" ? "" : `, over ${p.cause}`);

/** Whether a plan's move this period reaches a stage, or stands at it. */
const reaches = (move: PlanMove | undefined, stage: PlanMove["stage"]) => move?.stage === stage || Boolean(move?.passed.some((x) => x.stage === stage));

/** What a plan of war, of a bloc or of going into a war is about, in the briefing's words. */
function planWords(p: Plan): { what: string; go: string; down: string } {
  const target = p.target ? nameOf(p.target) : "its rivals";
  if (p.kind === "war") return { what: `a war on ${target}`, go: `strike ${target}: the war opens once the army is ready`, down: `back down from ${target}: the crisis ends` };
  if (p.kind === "join") return { what: `going into the war against ${target}`, go: `go into the war against ${target}`, down: p.cause === "treaty" ? "stay out of the war: the word given is broken" : "stay out of the war" };
  return { what: `a bloc against ${target}`, go: `found the bloc against ${target}`, down: "drop the bloc" };
}

/**
 * A war, a bloc or a going into a war at its brink or getting ready: the government goes on, backs down, or (at the brink)
 * keeps the crisis going. The engine's pick is its own dice for the period (castPlans): the plan ending is a stand-down,
 * moving past the brink or getting ready on a "go", standing at the brink a hold. A war still needs its preparation time:
 * "go" carries it past the brink, never past that. With `prices` the spot gives the front and each option its price
 * (goPrice; the trust a broken word costs). A bloc moves no soldiers: its price is what it binds – its members' armies
 * against the power it is founded against, the treaty's term, and the wars its partners fight now on the side attacked, to
 * which the founder is called once it signs (blocPrice).
 */
function planSpot(state: GameState, prices: Prices | null, p: Plan, move: PlanMove | undefined, weight: number, region: SpotRegion): HotSpot | null {
  if (p.kind !== "war" && p.kind !== "bloc" && p.kind !== "join") return null;
  const fresh = Boolean(move?.passed.some((s) => s.stage === "decision"));
  if (p.stage !== "decision" && p.stage !== "preparation" && !fresh) return null;
  const brink = p.stage === "decision" || fresh;
  const words = planWords(p);
  // Going on is getting ready or striking: a war that passes its preparation and stops at the brink is held there (its
  // ladder has preparation before the decision; a bloc's and a joining's after it).
  const go = !move?.end && (move?.stage === "preparation" || reaches(move, "action"));
  const pick = move?.end ? "stand-down" : go ? "go" : "hold";
  const why = move?.end ? `the plan ends this turn: ${move.end.why}` : reaches(move, "action") ? `the engine's dice carry it out on ${move?.acts ?? "its day"}` : go ? "the engine's dice carry it on to getting ready" : "the crisis stays at the brink this turn";
  // The front the choice is about, in the engine's figures: the armies, and for a war the balance and the odds the dice
  // weigh at the brink (PlanMove.brink); for a bloc its members' armies and the target's.
  const front: string[] = [];
  if (prices && p.kind === "war" && p.target) {
    const ours = [p.by, ...(p.partners ?? []).filter((x) => state.countries[x] && !move?.refused?.includes(x))];
    const b = move?.brink;
    front.push(`front: the armies of ${namesOf(ours)} ${men(sideMen(state, ours, 1))} against ${nameOf(p.target)}'s ${men(sideMen(state, [p.target], 1))}${b ? `; the engine's balance ${b.ratio} : 1, odds ${b.odds} at the brink` : ""}`);
  }
  const members = p.kind === "bloc" ? [p.by, ...(p.partners ?? []).filter((x) => state.countries[x] && !move?.refused?.includes(x))] : [];
  if (prices && p.kind === "bloc") front.push(`bloc: ${namesOf(members)} ${men(sideMen(state, members))}${p.target ? ` against ${nameOf(p.target)}'s ${men(sideMen(state, [p.target]))}` : ""}`);
  const war = prices && p.kind === "join" ? state.wars.find((w) => w.id === p.war) : undefined;
  if (war && p.side) {
    const friends = war[p.side];
    const enemies = war[p.side === "attackers" ? "defenders" : "attackers"];
    front.push(`front: ${namesOf(friends)} ${men(sideMen(state, friends))} against ${namesOf(enemies)} ${men(sideMen(state, enemies))}; ${nameOf(p.by)} would bring ${men(sideMen(state, [p.by], 1))}`);
  }
  const goLine = !prices ? words.go : priced(words.go, p.kind === "bloc" ? blocPrice(state, members) : goPrice(state, prices, p));
  const owed = p.kind === "join" ? letDown(state, p) : [];
  // The trust a stand-down costs is charged only under a treaty's call to arms, to those on that side it is allied to or
  // guards that keep a count of it (intentions.ts letDown): the reason given is the engine's own.
  const spared = p.cause === "treaty" ? "no trust lost: none on that side is an ally or ward of its that keeps count" : "no trust lost: only a treaty's call to arms costs trust when broken";
  const downLine =
    p.kind === "join" && prices
      ? priced(words.down, owed.length ? `trust −${STOOD_ASIDE_TRUST} with ${namesOf(owed)}` : spared)
      : p.kind === "bloc" && prices
        ? priced(words.down, "no trust lost: a bloc not founded binds no one")
        : words.down;
  return {
    id: `plan:${p.id}`,
    kind: "plan",
    plan: p.id,
    decides: p.by,
    region,
    weight,
    new: fresh,
    state: [`${nameOf(p.by)}: ${words.what}, ${brink ? "at the brink" : "getting ready"} since ${fresh ? "this turn" : p.moved}${causeOf(p)}${p.due ? `; history's day ${p.due}` : ""}`, ...front],
    options: [{ id: "go", line: goLine }, { id: "stand-down", line: downLine }, ...(brink ? [{ id: "hold", line: "keep the crisis going without a decision this turn" }] : [])],
    assessment: { option: pick, why },
  };
}

/**
 * What founding a bloc binds its founder to, in the engine's figures: a treaty of BLOC_TERM years (intentions.ts carries it
 * out with a term the dice pick between them) and the wars its partners fight now on the side attacked, into which a
 * treaty's call to arms brings it (intentions.ts, a "treaty" join).
 */
function blocPrice(state: GameState, members: readonly string[]): string {
  const calls: string[] = [];
  for (const x of members.slice(1))
    for (const w of state.wars) if (!w.truce && w.defenders.includes(x) && !w.attackers.includes(members[0])) calls.push(`${nameOf(x)} against ${namesOf(w.attackers)}`);
  return `a treaty of ${BLOC_TERM[0]}–${BLOC_TERM[1]} years; ${calls.length ? `its call to arms: ${calls.join("; ")}` : "no partner at war now"}`;
}

/**
 * A peace: the side that seeks it asks or fights on, and once asked, the other side agrees or refuses. The engine's pick
 * is its own dice on the peace (castPlans: the plan reaching action, and `accepted` there). The choice of a player
 * who governs is the player's orders, never a spot. With `prices` the spot gives the front, and the options what the peace hands over
 * (termsLine), the yes's chance and what fighting on stands on.
 */
function peaceSpot(state: GameState, prices: Prices | null, p: Plan, move: PlanMove | undefined, weight: number, region: SpotRegion): HotSpot | null {
  if (p.kind !== "peace" || !p.war || !p.target) return null;
  const civil = state.civilWars?.some((c) => c.war === p.war);
  const base = { id: `war:${p.war}`, kind: civil ? ("civil-war" as const) : ("war" as const), plan: p.id, region, weight };
  const by = nameOf(p.by);
  const target = nameOf(p.target);
  // The front, in the engine's figures: what each side holds of the other's land, held by the war's other side – this
  // war's tally, not every holder's – on the basis the dice read a share by (abroad.ts lostShares without the map): the
  // people on record, else the provinces where the owner has none on record yet.
  const war = state.wars.find((w) => w.id === p.war);
  const front: string[] = [];
  if (prices && war) {
    const theirs = (tag: string) => (war.attackers.includes(tag) ? war.defenders : war.attackers);
    const heldOf = (tag: string) => {
      const n = { people: 0, held: 0, provinces: 0, heldProvinces: 0 };
      for (const r of Object.values(state.regions)) {
        if (r.owner !== tag) continue;
        const people = peopleIn(r, undefined);
        const held = theirs(tag).includes(r.controller);
        n.people += people;
        n.provinces += 1;
        if (held) {
          n.held += people;
          n.heldProvinces += 1;
        }
      }
      return n.people > 0 ? n.held / n.people : n.provinces > 0 ? n.heldProvinces / n.provinces : 0;
    };
    front.push(`front: ${by}'s side holds ${pct(heldOf(p.target))} of ${target}'s land by its people, ${target}'s side ${pct(heldOf(p.by))} of ${by}'s`);
  }
  // What the peace hands over, by the rule carryOut applies (intentions.ts peaceSettlement), on the shares of land the
  // dice read (lostShares without the map). The map decides a civil war's end, a capital and a war goal's provinces as
  // the turn reads them: without it the terms are not given rather than given wrong.
  const asking = war ? (war.attackers.includes(p.by) ? war.attackers : war.defenders) : [p.by];
  const terms = (who?: string) => {
    const map = prices?.map;
    if (!prices || !map) return undefined;
    return once(prices, `terms:${p.id}:${who ?? ""}`, () => termsLine(state, map, peaceSettlement(state, p, map, (prices.lost ??= lostShares(state))), asking, who));
  };
  // Fighting on, in the figures that wear a side down: its will to fight as the dice read it, and its people's food.
  const fight = (tag: string) => {
    if (!prices) return undefined;
    return once(prices, `fight:${tag}`, () => {
      const food = foodOf(state, prices, tag);
      return `will ${willOf(state, prices, tag)}${food === undefined ? "" : `, food ${food}%`}`;
    });
  };
  if (move?.accepted !== undefined) {
    if (p.target === state.player && governs(state)) return null;
    // The dice's chance of a yes, named as such whichever way they fell.
    const yes = move.chance !== undefined ? pct(move.chance) : undefined;
    return {
      ...base,
      decides: p.target,
      new: true,
      state: [`${by} asks ${target} for peace${causeOf(p)}`, ...front],
      options: [
        { id: "accept", line: priced(`agree to ${by}'s peace: the war ends on its terms`, terms(by)) },
        { id: "refuse", line: priced("refuse and fight on", fight(p.target)) },
      ],
      assessment: { option: move.accepted ? "accept" : "refuse", why: move.accepted ? `the engine's dice say yes${yes ? ` (at ~${yes})` : ""}` : `the engine's dice say no${yes ? ` (a yes stood at ~${yes})` : ""}` },
    };
  }
  if (p.by === state.player || (p.stage !== "decision" && p.stage !== "preparation")) return null;
  const asks = !move?.end && reaches(move, "action");
  // The other side's yes, on the dice's own chance (intentions.ts peaceChance) and the powers castPlans weighs.
  const chance = prices ? peaceChance(state, p, (prices.lost ??= lostShares(state)), (prices.power ??= powers(state, plannerHolders(state)))) : undefined;
  return {
    ...base,
    decides: p.by,
    new: Boolean(move?.passed.some((s) => s.stage === "decision")),
    state: [`${by} weighs asking ${target} for peace${causeOf(p)}${p.due ? `; history's day ${p.due}` : ""}`, ...front],
    options: [
      { id: "seek-peace", line: priced(`ask ${target} for peace`, [terms(), chance === undefined ? undefined : `${target} agrees at ~${pct(chance)}`].filter(Boolean).join("; ") || undefined) },
      { id: "fight-on", line: priced("fight on", fight(p.by)) },
    ],
    assessment: { option: asks ? "seek-peace" : "fight-on", why: move?.end ? `the peace is dropped: ${move.end.why}` : asks ? "the engine's dice bring the request this turn" : "not yet, on the engine's dice" },
  };
}

/**
 * The briefing for the coming turn: the hot spots where another government's choice falls this turn, each with the
 * engine's own pick from the same dice the turn casts without the master, and what the engine cut of the master's last
 * answer (GameState.corrections, engine/decisions.ts).
 */
export function briefTurn(state: GameState, map?: Record<string, MapRegion> | null, opts: { prices?: boolean } = {}): Briefing {
  const regions = map ?? null;
  const spots: HotSpot[] = [];
  const power = powers(state);
  const world = [...power.values()].reduce((s, x) => s + x, 0) || 1;
  const weightOf = (...tags: (string | undefined)[]) => Math.round((1000 * tags.reduce((s, t) => s + (t ? (power.get(t) ?? 0) : 0), 0)) / world) / 10;
  // The options' prices, unless the caller reads only the spots' ids, options and picks (`prices: false`, decisions.ts).
  const prices = opts.prices === false ? null : pricesFor(state, regions);
  const moves = new Map(castPlans(state, undefined, { brink: Boolean(prices), neighbors: regions && neighboursOf(regions) }).map((m) => [m.plan, m]));
  for (const p of state.plans ?? []) {
    if (p.end) continue;
    const move = moves.get(p.id);
    const weight = weightOf(p.by, p.target);
    // A peace's spot is in the region of the side that decides it: the asker until it asks, then the one asked.
    const decider = move?.accepted !== undefined ? (p.target ?? p.by) : p.by;
    const spot = p.kind === "peace" ? peaceSpot(state, prices, p, move, weight, regionOfTag(state, decider, regions)) : p.by === state.player ? null : planSpot(state, prices, p, move, weight, regionOfTag(state, p.by, regions));
    // A plan history holds to its day moves on the engine's dice alone while castPlans holds it (it strikes on its day and
    // does not fade before it).
    const history = holdsToDay(state, p) ? `history's day ${p.due}` : undefined;
    if (spot) spots.push(history ? { ...spot, history } : spot);
  }
  // An election or a coup abroad (engine/abroad.ts castAbroad): who keeps power, as the turn would cast it, priced by the
  // odds the dice use. Only the outcomes those odds allow are offered (ODDS_FLOOR; a split only where the army can split).
  const abroad = castAbroad(state, regions).filter((ev) => ev.country !== state.player);
  let risks: { lost: Map<string, number>; income: Map<string, number> } | undefined;
  for (const ev of abroad) {
    const c = state.countries[ev.country];
    const d = c?.domestic;
    if (!d) continue;
    const name = nameOf(ev.country);
    const base = { kind: "government" as const, decides: ev.country, region: regionOfTag(state, ev.country, regions), weight: weightOf(ev.country), new: true };
    const allowed = (options: { id: string; line: string; odds: number }[], pick: string) => options.filter((o) => o.id === pick || o.odds >= ODDS_FLOOR).map(({ id, line }) => ({ id, line }));
    if (ev.kind === "election") {
      const keep = keepChance(d);
      const pick = ev.postponed ? "postpone" : ev.kept ? "keep" : "lose";
      const off = ev.postponed ? becauseEn(ev.postponed, nameOf) : undefined;
      spots.push({
        ...base,
        id: `government:${ev.country}`,
        state: [
          `${name} votes on ${ev.date}: its ${GOVERNMENT[d.regime]} government's support ${Math.round(d.support)}/100, stability ${Math.round(d.stability)}/100`,
          `the engine's odds: the government keeps power ${pct(keep)}, the opposition takes it ${pct(1 - keep)}${d.regime === "democracy" ? " (a free vote: even at support 50)" : " (the vote is managed)"}${off ? `; the war puts the vote off: ${off}` : ""}`,
        ],
        options: [
          ...allowed(
            [
              { id: "keep", line: `the government keeps power – ${pct(keep)} on the engine's odds`, odds: keep },
              { id: "lose", line: `the opposition takes power – ${pct(1 - keep)} on the engine's odds`, odds: 1 - keep },
            ],
            pick,
          ),
          ...(ev.postponed ? [{ id: "postpone", line: `the vote is put off: ${off}` }] : []),
        ],
        assessment: { option: pick, why: ev.postponed ? `the war puts the vote off: ${off}` : `the engine's dice on the vote, at ${pct(keep)} to keep power` },
      });
    } else {
      risks ??= { lost: lostShares(state, regions), income: incomes(state, regions) };
      const risk = coupRiskIn(state, ev.country, risks.lost, risks.income);
      const odds = coupOdds(d);
      const pick = ev.split ? "splits" : ev.succeeded ? "falls" : "holds";
      const split = armyCanSplit(c);
      const drivers = [
        d.regime === "democracy"
          ? `a democracy's army, which more often stays loyal (${pct(COUP_SUCCESS.democracy)} for the plotters, ${pct(COUP_SUCCESS.other)} elsewhere)`
          : `a ${GOVERNMENT[d.regime]} government's army, used to deciding who rules (${pct(COUP_SUCCESS.other)} for the plotters, ${pct(COUP_SUCCESS.democracy)} in a democracy)`,
        ...(d.stability < COUP_FAILING_STATE.below ? [`a state coming apart (stability ${Math.round(d.stability)}: the plotters' odds ×${COUP_FAILING_STATE.factor})`] : []),
        split ? `an army that can split (stability ${Math.round(d.stability)}, under ${COUP_SPLIT_STABILITY})` : "an army that does not split (a settled state, or next to no soldiers)",
      ];
      spots.push({
        ...base,
        id: `coup:${ev.country}`,
        state: [
          `officers move against the government of ${name}: its ${GOVERNMENT[d.regime]} government's support ${Math.round(d.support)}/100, stability ${Math.round(d.stability)}/100, an army of ${Math.round(c.economy?.troops ?? 0)} thousand; the risk of a coup there ${risk}% a year`,
          `the engine's odds: the plotters take power ${pct(odds.falls)}, fail ${pct(odds.holds)}, split the army ${pct(odds.splits)} – from ${drivers.join("; ")}`,
        ],
        options: [
          ...allowed(
            [
              { id: "holds", line: `the coup fails – ${pct(odds.holds)} on the engine's odds`, odds: odds.holds },
              { id: "falls", line: `the coup takes power – ${pct(odds.falls)} on the engine's odds`, odds: odds.falls },
              ...(split || pick === "splits" ? [{ id: "splits", line: `the army splits: civil war – ${pct(odds.splits)} on the engine's odds`, odds: odds.splits }] : []),
            ],
            pick,
          ),
        ],
        assessment: { option: pick, why: `the engine's dice on the coup, at ${pct(odds.falls)} to take power and ${pct(odds.splits)} to split the army` },
      });
    }
  }
  // A republic of a union ready to go (engine/republics.ts): it declares, or leaves, now or later.
  const unions = castUnions(state, regions ? { regions } : null);
  for (const m of unions.moves) {
    for (const r of m.republics) {
      // The republic's stage before the period: one that declares this turn is deciding to declare, not to leave.
      const stage = unions.unions.find((u) => u.union === m.union)?.republics.find((x) => x.tag === r.tag)?.stage ?? r.stage;
      // A republic the centre lets go leaves on its day whatever it chooses.
      if (r.tag === state.player || r.released || (r.pressure < DECLARE && stage === "union")) continue;
      const step = stage === "independence" ? "leave" : "declare";
      const history = r.history?.[step];
      const now = step === "leave" ? Boolean(r.leaves) || r.events.some((e) => e.change === "left") : r.events.some((e) => e.change === "declared");
      spots.push({
        id: `republic:${r.tag}`,
        kind: "republic",
        decides: r.tag,
        region: regionOfTag(state, m.union, regions),
        // What is at stake is the union's land, as far as the movement pushes for it: a republic waiting off the map has no power of its own.
        weight: Math.round((weightOf(m.union) * r.pressure) / 10) / 10,
        new: r.events.length > 0,
        state: [`${nameOf(r.tag)} in ${nameOf(m.union)}: the movement's push ${Math.round(r.pressure)} of 100, ${stage === "union" ? "no declaration yet" : `declared ${stage}`}`],
        options: [
          { id: step, line: step === "leave" ? `leave ${nameOf(m.union)} now` : "declare independence now" },
          { id: "wait", line: "hold back for now" },
        ],
        assessment: { option: now ? step : "wait", why: "the engine's day for it, from the union's weakness and the movement's push" },
        ...(history ? { history } : {}),
      });
    }
  }
  const seen = new Set<string>();
  const unique = spots.filter((s) => !seen.has(s.id) && Boolean(seen.add(s.id)));
  unique.sort((a, b) => Number(b.new) - Number(a.new) || b.weight - a.weight || a.id.localeCompare(b.id));
  // How far the world has left history: only the prompt reads it, so not for a caller that reads the spots alone.
  const divergence = opts.prices === false ? undefined : divergenceOf(state, power);
  return { spots: unique, ...(divergence ? { divergence } : {}), corrections: state.corrections ?? [] };
}
