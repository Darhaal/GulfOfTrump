import { z } from "zod";
import { addYears, newDomestic, yearsBetween } from "./abroad";
import { addStep, turnDays } from "./calendar";
import { civilStake, VOLUNTEER_STAKE, type Split } from "./civilWar";
import { coloniesOf } from "./colonies";
import { countryColor } from "./colors";
import { fixed, roll } from "./dice";
import { STEP_YEARS } from "./economy";
import { governs } from "./figures";
import { endWar } from "./foreign";
import { countryName } from "./names";
import { NO_GOVERNMENT } from "./people";
import { peopleIn } from "./population";
import { regimeNow } from "./role";
import { MODERN } from "./scenarios/coldwar";
import { MOVEMENT_HISTORY, NATIONAL_SEEDS, type MovementMilestone } from "./scenarios/movements";
import { UNION_REPUBLICS } from "./scenarios/unions";
import { UNRECOGNISED } from "./scenarios/unrecognised";
import { en } from "./text";
import { MOVEMENT_ANSWERS } from "./types";
import type { AppliedChange, Colony, CountryState, GameState, Localized, MapRegion, MovementAnswer, MovementChange, MovementStage, NationalMovement, RegimeKind, RegionState, War } from "./types";
import { allied, landHolders, powers, tieOf, warBetween } from "./relations";
import { isUnionRepublic, nationOf } from "./union";
import { attackMeans, attackReach } from "./warMeans";
import { clamp, round1 } from "./num";

/**
 * National movements inside states that are not their own: Chechnya in Russia, Catalonia in Spain, Quebec in Canada, the
 * Kurds in Iraq – the date's data (scenarios/movements.ts) – and every other nation without a state of its own that a
 * state rules, as the map finds it (the Poles in Russia in 1914, the Eritreans in Ethiopia). A colony's way out is
 * decolonisation's (engine/colonies.ts), a union republic's its union's (engine/republics.ts).
 *
 * Each movement's push, 0–100, drifts toward what its nation's identity makes it (30 + 60·identity), lifted by its state's
 * weakness, by force used against it, by the wave of nations lately free, and lowered by an autonomy granted. It climbs
 * from quiet to demands, and its state answers: autonomy, a referendum, nothing, force, or independence. A movement asks
 * for a vote once it pushes hard enough; a state that allows it is bound by the result, which follows the push with the
 * game's noise (Scotland's 45% in 2014, Quebec's 49.4% in 1995). Refused, a movement in a democracy may vote on its own
 * and declare (Catalonia's 2017, void without recognition); refused or repressed under a harder regime it rises, and its
 * insurgency is a civil war on its land (engine/civilWar.ts) that ends with the movement crushed or holding its land, a
 * state no one need recognise. Its state may let it go at any stage: the land passes to the new state on the day set.
 *
 * Every step is the game's dice from the state before the turn (castMovements decides, the game master is told,
 * applyMovements carries it out after the turn, the server and the browser alike). In the historical mode history's own
 * steps (scenarios/movements.ts MOVEMENT_HISTORY: Quebec's votes, Chechnya's rising, Catalonia's referendum of 2017) are
 * held to their day as history's wars are (engine/intentions.ts heldToDay), where the movement's state is not the
 * player's and is still the one history had: a vote's result is history's, a state's answer is its own. In the player's
 * state a step of history due within the year only pushes, and the dice and the player's answers decide; the free mode
 * has none.
 */

/** A drift's value to a thousandth, so a short turn's small step is kept rather than rounded away (as colonies.ts). */
const thousandth = (value: number) => Math.round(value * 1000) / 1000;
const hazard = (perYear: number, years: number) => 1 - Math.exp(-Math.max(0, perYear) * years);
const addDays = (date: string, days: number) => addYears(date, days / 365.25);

/** Push at which a movement makes its demands, asks for a vote, may rise, and declares. */
export const DEMANDS = 40;
export const REFERENDUM = 60;
export const INSURGENCY = 60;
export const DECLARE = 70;
/** Below this a movement's demands fall quiet. */
const CALM = 32;
/** A nation the map finds, with no data of its own: as ready to leave as the old secession roll's (engine/civilWar.ts). */
const DEFAULT_IDENTITY = 0.3;
/** The share of a state's people a nation the map finds must be for a movement of its own. */
const DEFAULT_SHARE = 0.03;
/** Years force holds a vote off, and before a movement refused asks again. */
const FORCE_HOLDS = 2;
const ASK_AGAIN = 4;
/** Years a declaration with no land behind it stands before it lapses. */
const VOID_YEARS = 0.5;
/** The most fighters an insurgency starts with, thousands. */
const MAX_FIGHTERS = 100;
/** Soldiers a state needs for each fighter to hold a rising down: counterinsurgency's rule of about ten to one. */
const ODDS = 10;
/**
 * How fast a movement's fighters grow back out of a war (NationalMovement.fighters), a year: towards what its people and their
 * push can raise, faster with a fresh cause – the force used on it (outrage/50) and its state's disorder (weakness) – and half
 * as fast under an autonomy. No timer: calibrated on Iraq's Kurds, who rose in 1961, 1974, 1983 and 1991 (the PM's model of
 * 26 November), at war some 60% of those thirty years.
 */
const REGROW = 0.12;
/** A movement rises of its own accord once it has regrouped: this share of the fighters its people can raise. */
const READY = 0.6;
/**
 * What a crushed rising keeps of its fighters – the state takes a fifth (engine/civilWar.ts), the rest are killed, taken or
 * flee abroad (the Kurds of Iraq after 1975 and 1988) – and a settled one (half go into the state's army).
 */
const CRUSHED_LEFT = 0.4;
const SETTLED_LEFT = 0.5;
/** Rough land's cover: a rising in mountains, hills, forest, jungle or marsh counts half again its numbers. */
const COVER = 0.5;
const ROUGH: ReadonlySet<string> = new Set(["mountains", "hills", "jungle", "forest", "wetlands"]);
/** A rising holds half its land at the start with three times the fighters it needs, less with fewer (10–70%). */
const HOLD_ODDS = 3;

const SEEDS = new Map(NATIONAL_SEEDS.map((s) => [s.id, s]));
/** What a step of history due within the year adds to the push of a movement in the player's state (historical mode). */
const HISTORY_PUSH = 12;
/** History's steps that are the movement's own: the ones that push it in the player's state. */
const OWN_STEPS: ReadonlySet<MovementMilestone["what"]> = new Set(["demands", "voted", "insurgency", "declared"]);

/** History's steps of a movement due after `after` up to `until`, while it is in a state history had it in. */
function milestonesDue(id: string, of: string, after: string, until: string): MovementMilestone[] {
  return (MOVEMENT_HISTORY[id] ?? []).filter((x) => x.day > after && x.day <= until && x.of.includes(of));
}
/** The provinces the data gives a movement: the map's own nations leave them to it. */
const SEEDED = new Set(NATIONAL_SEEDS.flatMap((s) => s.regions));

/** The map the engine reads movements from. */
export interface MovementMap {
  regions: Record<string, MapRegion>;
}

/** Each nation's provinces on a map, the data's left out: read once a map. */
const byNation = new WeakMap<Record<string, MapRegion>, Map<string, string[]>>();
function nationIds(regions: Record<string, MapRegion>, adm0: string): string[] {
  let index = byNation.get(regions);
  if (!index) {
    index = new Map();
    for (const [id, p] of Object.entries(regions)) {
      if (SEEDED.has(id) || !p.adm0) continue;
      const list = index.get(p.adm0);
      if (list) list.push(id);
      else index.set(p.adm0, [id]);
    }
    byNation.set(regions, index);
  }
  return index.get(adm0) ?? [];
}

/** A movement the map found: its nation's code. */
const nationCode = (id: string): string | undefined => (id.startsWith("nation:") ? id.split(":")[1] : undefined);

/** The movement's land: the data's provinces, or its nation's that its state (or the movement) owns. */
function landOf(state: Pick<GameState, "regions">, m: Pick<NationalMovement, "id" | "of" | "tag">, regions: Record<string, MapRegion>): string[] {
  const seed = SEEDS.get(m.id);
  if (seed) return seed.regions.filter((id) => state.regions[id]);
  const code = nationCode(m.id);
  if (!code) return [];
  return nationIds(regions, code).filter((id) => state.regions[id] && (state.regions[id].owner === m.of || state.regions[id].owner === m.tag));
}

/** Who owns most of a stretch of land, by its people, but `but`. */
function rulerOf(state: Pick<GameState, "regions">, land: string[], regions: Record<string, MapRegion>, but: string): string | undefined {
  const count = new Map<string, number>();
  for (const id of land) {
    const owner = state.regions[id].owner;
    if (owner === but) continue;
    count.set(owner, (count.get(owner) ?? 0) + Math.max(1, peopleIn(state.regions[id], regions[id])));
  }
  return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
}

const peopleOf = (state: Pick<GameState, "regions">, ids: string[], regions: Record<string, MapRegion>) => ids.reduce((sum, id) => sum + peopleIn(state.regions[id], regions[id]), 0);

/**
 * A rising's odds against its state: its fighters, by the cover their land gives, against a tenth of the soldiers the state
 * sends – a tenth of its army, more the larger the nation's share of its people, half at most. Below 1 the state's army
 * outnumbers it past holding it down, and it is put down before it can fight a war (Tibet against China's).
 */
function risingOdds(state: Pick<GameState, "regions" | "countries">, of: string, where: string[], fighters: number, regions: Record<string, MapRegion>): number {
  const troops = state.countries[of]?.economy?.troops ?? 0;
  const all = peopleOf(state, Object.keys(state.regions).filter((id) => state.regions[id].owner === of), regions);
  const share = all > 0 ? peopleOf(state, where, regions) / all : 0;
  const rough = where.filter((id) => ROUGH.has(regions[id]?.terrain ?? "")).length / Math.max(1, where.length);
  const sent = troops * clamp(0.1 + share, 0.1, 0.5);
  // A state with no army sends no one: the rising's odds as long as they come.
  return sent > 0 ? (fighters * (1 + COVER * rough) * ODDS) / sent : 100;
}

/**
 * The power that fights beside a rising for its land, of those its date names (MovementDate.patron), where its ties and
 * interests bring it in – not the name alone (PM's bar for b-109-frozen). Never the state's ally, nor a power at war
 * with the rising. Its troops standing on the land bring it in: the state's offensive strikes them, as an attack on a
 * guard does (engine/recognition.ts strikeOnGuard) – Moldova's offensive on Bender in June 1992 brought the 14th Army
 * into the fighting. Else it needs an army that reaches the land across a border with the state, and an interest: its
 * claim to the land (MovementSeed.claimedBy) with no friendship that outweighs it, or a quarrel with the state worth
 * soldiers – the stake a civil war's volunteers need (engine/civilWar.ts civilStake, VOLUNTEER_STAKE). The player's
 * government joins by its own orders, never by the engine's.
 */
export function risingPatron(state: GameState, m: Pick<NationalMovement, "id" | "tag">, of: string): Split["patron"] {
  const seed = SEEDS.get(m.id);
  const p = seed?.dates[state.scenarioId]?.patron;
  const c = p ? state.countries[p.by] : undefined;
  if (!p || !c || p.by === of || p.by === m.tag || p.by === state.player || c.dormant || c.exile || !((c.economy?.troops ?? 0) > 0)) return undefined;
  if (allied(state, p.by, of) || warBetween(state, p.by, m.tag)) return undefined;
  const troops = Math.min(p.troops ?? 0, c.economy!.troops);
  const named = { by: p.by, ...(troops > 0 ? { troops } : {}), ...(p.name ? { name: p.name } : {}) };
  if (troops > 0 || p.stands) return named;
  const tie = tieOf(state, p.by, of);
  // Across a border or near enough to march: the overland reach of engine/warMeans.ts attackMeans (`across`), its bound.
  if (!tie.land && tie.near < 70) return undefined;
  const stake = civilStake(state, p.by, of, m.tag);
  return stake >= VOLUNTEER_STAKE || (seed?.claimedBy === p.by && stake > -VOLUNTEER_STAKE) ? named : undefined;
}

/** The movement's own name: the data's, the nation's state's, its tag. */
export function movementName(m: Pick<NationalMovement, "id" | "tag">): Localized {
  return SEEDS.get(m.id)?.name ?? countryName(m.tag) ?? { en: m.tag, ru: m.tag, uk: m.tag };
}

/** What else an order calls a movement of the data's by (MovementSeed.called). */
export const movementCalled = (id: string): RegExp | undefined => SEEDS.get(id)?.called;

/** The push a movement starts at: its identity's, a little of the game's own dice, at least its stage's. */
function startPressure(state: Pick<GameState, "seed" | "id">, id: string, identity: number, stage: MovementStage): number {
  const spread = (fixed(`movement:${state.seed ?? state.id}:${id}`) - 0.5) * 10;
  const p = clamp(30 + 60 * identity + spread, 5, 95);
  if (stage === "quiet") return round1(p);
  const floor = stage === "demands" || stage === "autonomy" ? DEMANDS + 2 : stage === "referendum" ? REFERENDUM : DECLARE;
  return round1(Math.max(p, floor));
}

/** The date's movements from its data, as the game first reads them. */
function seededMovements(state: GameState, regions: Record<string, MapRegion>): NationalMovement[] {
  const out: NationalMovement[] = [];
  for (const seed of NATIONAL_SEEDS) {
    const at = seed.dates[state.scenarioId];
    if (!at) continue;
    const land = seed.regions.filter((id) => state.regions[id]);
    if (!land.length) continue;
    const of = rulerOf(state, land, regions, seed.tag) ?? at.of;
    if (!of || !state.countries[of]) continue;
    const stage = at.stage ?? "quiet";
    out.push({
      id: seed.id,
      tag: seed.tag,
      of,
      identity: at.identity,
      stage,
      since: state.date,
      pressure: startPressure(state, seed.id, at.identity, stage),
      outrage: at.outrage ?? 0,
      ...(stage === "autonomy" ? { autonomy: state.date } : {}),
      ...(at.referendum ? { referendum: { ...at.referendum } } : {}),
    });
  }
  return out;
}

/** What the map tells of each state in one pass: its land at home and lost, its people, and its people of other nations. */
interface Survey {
  home: Map<string, { all: number; lost: number }>;
  people: Map<string, number>;
  nations: Map<string, Map<string, number>>;
}

function surveyOf(state: Pick<GameState, "regions">, regions: Record<string, MapRegion>): Survey {
  const home = new Map<string, { all: number; lost: number }>();
  const people = new Map<string, number>();
  const nations = new Map<string, Map<string, number>>();
  for (const id in state.regions) {
    const r = state.regions[id];
    let h = home.get(r.owner);
    if (!h) home.set(r.owner, (h = { all: 0, lost: 0 }));
    h.all += 1;
    if (r.controller !== r.owner) h.lost += 1;
    else if (r.contested) h.lost += 0.5;
    const p = regions[id];
    if (!p) continue;
    const n = peopleIn(r, p);
    people.set(r.owner, (people.get(r.owner) ?? 0) + n);
    if (!p.adm0) continue;
    let by = nations.get(r.owner);
    if (!by) nations.set(r.owner, (by = new Map()));
    by.set(p.adm0, (by.get(p.adm0) ?? 0) + n);
  }
  return { home, people, nations };
}

/** Whether a state stands on land of its own: owns it, or holds what its old state still owns (Ichkeria and Abkhazia in 1999). */
function holdsLand(state: Pick<GameState, "regions">, tag: string): boolean {
  for (const id in state.regions) if (state.regions[id].owner === tag || state.regions[id].controller === tag) return true;
  return false;
}

/**
 * A peace's term (Plan.leaves): the state that asked for terms leaves a nation's land to it, its owner kept. Its war with
 * the nation ends, its army goes, the nation holds its land and the powers that granted the peace guard it – Belgrade's
 * forces out of Kosovo by the Kumanovo agreement and Resolution 1244 of June 1999, Kosovo still Yugoslavia's by law,
 * KFOR on the ground. Only a nation the data names (its provinces in scenarios/movements.ts); land a third power holds
 * stays with it.
 */
export function leaveLand(next: GameState, tag: string, asking: readonly string[], guards: readonly string[], applied: AppliedChange[]): void {
  const m = (next.movements ?? []).find((x) => !x.end && x.tag === tag && asking.includes(x.of));
  if (!m || !next.countries[tag] || !SEEDS.has(m.id)) return;
  // Its war with its state ends first: an ended war hands the land it took back to its owner (engine/foreign.ts endWar).
  for (const w of [...next.wars]) {
    const enemies = w.attackers.includes(tag) ? w.defenders : w.defenders.includes(tag) ? w.attackers : [];
    if (!enemies.some((t) => asking.includes(t))) continue;
    const cw = (next.civilWars ?? []).find((c) => !c.end && c.war === w.id);
    if (cw) cw.end = { date: next.date, turn: next.turn, how: "settlement" };
    // Its war's end is read next period: holding its land, it stands declared (applyMovements).
    if (enemies.includes(m.of)) m.war ??= w.id;
    endWar(next, w, applied);
  }
  for (const id of leftLand(next, tag, asking)) {
    const r = next.regions[id];
    if (r.controller !== tag) applied.push({ kind: "occupy", region: id, from: r.controller, to: tag });
    r.controller = tag;
    delete r.contested;
    delete r.held;
    delete r.taken;
    delete r.behind;
  }
  const standing = guards.filter((g) => next.countries[g] && !next.countries[g].exile && !next.countries[g].dormant);
  if (standing.length) m.guard = [...new Set([...(m.guard ?? []), ...standing])].sort();
}

/**
 * The provinces a peace's term (Plan.leaves) puts in a nation's hands (leaveLand): its land the side asking for terms owns
 * and holds, or the nation holds already; land a third power holds stays with it. None for a nation the data does not name
 * (its provinces in scenarios/movements.ts). `at` reads a province as it will stand when the term applies – the briefing's
 * preview, after the peace's own handovers (engine/intentions.ts peaceSettlement); leaveLand reads the state as it is.
 */
export function leftLand(
  state: Pick<GameState, "regions" | "movements" | "countries">,
  tag: string,
  asking: readonly string[],
  at: (id: string) => { owner: string; controller: string } = (id) => state.regions[id],
): string[] {
  const m = (state.movements ?? []).find((x) => !x.end && x.tag === tag && asking.includes(x.of));
  if (!m || !state.countries[tag] || !SEEDS.has(m.id)) return [];
  return landOf(state, m, {}).filter((id) => {
    const r = at(id);
    return asking.includes(r.owner) && (asking.includes(r.controller) || r.controller === tag);
  });
}

/**
 * The nations without a state of their own that each state rules, as the map finds them: a nation of at least a thirtieth
 * of its people, not its own, not a colony on its way (engine/colonies.ts) nor a union's republic (engine/republics.ts),
 * whose state does not already stand elsewhere (land another state took from a neighbour is that neighbour's claim, not
 * a movement).
 */
function foundMovements(state: GameState, regions: Record<string, MapRegion>, survey: Survey, colonies: readonly Colony[]): NationalMovement[] {
  const out: NationalMovement[] = [];
  const colonial = new Map<string, Set<string>>();
  for (const c of colonies) {
    if (c.end) continue;
    const set = colonial.get(c.of) ?? colonial.set(c.of, new Set()).get(c.of)!;
    for (const a of c.adm0) set.add(a);
  }
  const landed = new Set<string>();
  for (const id in state.regions) landed.add(state.regions[id].owner);
  for (const [of, by] of [...survey.nations].sort((a, b) => a[0].localeCompare(b[0]))) {
    const c = state.countries[of];
    if (!c || c.dormant || c.exile) continue;
    const all = survey.people.get(of) ?? 0;
    if (all <= 0) continue;
    const core = [...by].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
    for (const [adm0, n] of by) {
      if (adm0 === core || n / all < DEFAULT_SHARE || colonial.get(of)?.has(adm0)) continue;
      const tag = MODERN[adm0];
      // A union's republic is the union's to answer (engine/republics.ts), on any date, under the name it has then (Byelarus).
      const republic = nationOf(state.countries, { adm0 }) ?? tag;
      if (!tag || tag === of || landed.has(tag) || isUnionRepublic(state.countries[republic]) || UNION_REPUBLICS[of]?.includes(republic)) continue;
      const id = `nation:${adm0}:${of}`;
      // The nation's land outside the data's movements.
      if (!nationIds(regions, adm0).some((pid) => state.regions[pid]?.owner === of)) continue;
      out.push({ id, tag, of, identity: DEFAULT_IDENTITY, stage: "quiet", since: state.date, pressure: Math.min(DEMANDS - 2, startPressure(state, id, DEFAULT_IDENTITY, "quiet")), outrage: 0 });
    }
  }
  return out;
}

/**
 * A state without recognition: a movement that declared its independence and holds its land as a state of its own, which
 * its old state has not let go (Abkhazia and Chechnya on the 1999 date, Transnistria). The place the roles and regions
 * after 1.0.9 build on – who recognises it, its patron, playing for it; until then it is a movement at "declared" that
 * its state may still release or reconquer.
 */
export function unrecognised(state: GameState, m: NationalMovement): boolean {
  if (m.end || m.stage !== "declared") return false;
  // It holds its land, whoever the map says owns it (the 1999 date's Abkhazia and Chechnya hold Georgia's and Russia's).
  if (!state.countries[m.tag] || state.countries[m.tag].exile) return false;
  for (const id in state.regions) if (state.regions[id].controller === m.tag) return true;
  return false;
}

/**
 * The game's movements: as the save keeps them (built from the date's data on the first turn, or for a save from before
 * them), with the nations the map finds under a state of another nation as borders change.
 */
export function movementsOf(state: GameState, map: MovementMap, colonies: readonly Colony[] = state.colonies ?? coloniesOf(state, map), survey: Survey = surveyOf(state, map.regions)): NationalMovement[] {
  const list = state.movements ? [...state.movements] : seededMovements(state, map.regions);
  const live = new Set(list.filter((m) => !m.end).map((m) => m.id));
  for (const m of foundMovements(state, map.regions, survey, colonies)) if (!live.has(m.id)) list.push(m);
  return list;
}

/** What prices take of a state's strength (as engine/republics.ts): a fifth by 90% a year, two fifths at 900%. */
const pricesWeakness = (inflation: number) => (inflation <= 90 ? clamp((inflation - 10) / 400, 0, 0.2) : Math.min(0.4, 0.2 + 0.2 * Math.log10(inflation / 90)));

/** How weak a state is to its movements, 0–1: its land occupied, a war, its disorder, its economy; a government in exile wholly. */
function weaknessOf(state: GameState, tag: string, survey: Survey, memo: Map<string, number>): number {
  const known = memo.get(tag);
  if (known !== undefined) return known;
  const c = state.countries[tag];
  let w = 1;
  if (c && !c.exile && !c.dormant) {
    const h = survey.home.get(tag);
    const lost = h?.all ? h.lost / h.all : 0;
    const war = state.wars.some((x) => {
      const sides = [...x.attackers, ...x.defenders];
      return sides.includes(tag) && sides.some((t) => t !== tag && !state.countries[t]?.dormant);
    });
    const e = c.economy;
    const economy = e ? clamp(-e.growth / 30, 0, 0.2) + pricesWeakness(e.inflation) : 0;
    w = clamp(1.2 * lost + (war ? 0.1 : 0) + orderOf(state, tag) + economy, 0, 1);
  }
  memo.set(tag, w);
  return w;
}

/** A state's disorder, 0–0.3: the player's unrest, a computer government's instability. */
function orderOf(state: GameState, tag: string): number {
  const c = state.countries[tag];
  return tag === state.player ? clamp(((state.politics?.unrest ?? 40) - 30) / 100, 0, 0.3) : clamp((60 - (c?.domestic?.stability ?? 60)) / 100, 0, 0.3);
}

/**
 * How far a state's centre is falling apart, 0–1, to a nation that declared itself: its land lost elsewhere, `except` the
 * regions the nation itself holds, and half its disorder – not hard times, which let nothing go (Russia after its default
 * of 1998, Georgia and Moldova through the 1990s); a government in exile wholly.
 */
function collapseOf(state: GameState, tag: string, survey: Survey, except: number): number {
  const c = state.countries[tag];
  if (!c || c.exile || c.dormant) return 1;
  const h = survey.home.get(tag);
  const lost = h?.all ? Math.max(0, h.lost - except) / h.all : 0;
  return clamp(1.2 * lost + orderOf(state, tag) / 2, 0, 1);
}

/**
 * Pressure from abroad on a state to let a nation go, 0–1: the power of those at war with it or sanctioning it (a full
 * embargo whole, a partial one half) against its own – NATO's war on Yugoslavia, the world's on Indonesia over East Timor
 * in 1999.
 */
function outsideOf(state: GameState, of: string, tag: string, power: Map<string, number>): number {
  const own = power.get(of) ?? 0;
  if (own <= 0) return 0;
  let press = 0;
  for (const w of state.wars) {
    if (w.truce) continue;
    const enemies = w.attackers.includes(of) ? w.defenders : w.defenders.includes(of) ? w.attackers : [];
    for (const e of enemies) if (e !== tag) press += power.get(e) ?? 0;
  }
  for (const x of state.sanctions ?? []) if (x.against === of && x.by !== tag) press += (power.get(x.by) ?? 0) * (x.scope === "full" ? 1 : x.scope === "partial" ? 0.5 : 0);
  return clamp(press / (2 * own), 0, 1);
}

/** The wave: nations lately free or holding out, of all the game's movements. */
function waveOf(list: readonly NationalMovement[], date: string): number {
  if (!list.length) return 0;
  let w = 0;
  for (const m of list) {
    if (m.end?.how === "independence" && yearsBetween(m.end.date, date) <= 10) w += 1;
    else if (!m.end && m.stage === "declared") w += 0.5;
  }
  return clamp(w / Math.max(5, list.length), 0, 1);
}

const regimeOf = (state: GameState, tag: string): RegimeKind => (tag === state.player ? regimeNow(state) : (state.countries[tag]?.domestic?.regime ?? "limited"));
/** How far a regime answers its nations by votes, 0–1. */
const democratic = (regime: RegimeKind) => (regime === "democracy" ? 1 : regime === "limited" ? 0.5 : 0);

/** What one movement does in the coming period: decided before the turn, told to the game master, carried out after it. */
export interface MovementMove {
  movement: string;
  /** Its state now. */
  of: string;
  pressure: number;
  outrage: number;
  stage: MovementStage;
  events: { change: MovementChange; date: string; yes?: number; answer?: MovementAnswer }[];
  answer?: MovementAnswer;
  answered?: MovementAnswer;
  answeredOn?: string;
  /** Its autonomy granted, or lost with its state. */
  autonomy?: string | null;
  referendum?: NationalMovement["referendum"] | null;
  due?: string | null;
  /** It rises: its land, its fighters (thousands), the share of its land it holds at the start (%), and the day a war under way at the game's start began. */
  rising?: { where: string[]; fighters: number; held: number; underway?: string; patron?: Split["patron"] };
  /** Its insurgency's war lost this period. */
  crushed?: string;
  /** Its fighters after the period (NationalMovement.fighters). */
  fighters?: number;
  /** Its state comes to take back the land it holds. */
  reconquest?: boolean;
  /** Its war ends this period: the movement crushed, holding its land, or by its state's terms. */
  peace?: "crushed" | "held" | "settled";
  war?: string | null;
  /** It becomes independent this period, on this day. */
  free?: string;
  /** Its land has gone elsewhere: to a state the story made, or out of its state's hands. */
  gone?: boolean;
}

/** What a peace's guard takes off a state's will to answer a nation by force: Serbia never sent its army back into Kosovo past KFOR. */
const GUARDED = 0.5;
/** The least stability of a government that takes a war to a nation holding its land: one that governs its country. */
const RECONQUEST_GRIP = 20;
/**
 * The odds a state needs to take that war: at least a match for the breakaway and its keepers, a hawk's down to half of
 * that. Those who took a breakaway back by war were stronger, most by far: Russia in Ichkeria in 1994 and 1999, Croatia in
 * Krajina in 1995, Sri Lanka in the north in 2006-2009, Azerbaijan in Karabakh in 2020 and 2023; a hawk struck at worse
 * odds (Georgia in South Ossetia in 2008, past Russia's peacekeepers). A state that only edges the breakaway at the brink
 * of an ordinary war (engine/intentions.ts, outmatched below 0.7) does not march into land held by an army of its own.
 */
const RECONQUEST_ODDS = 1;

/**
 * Whether a state can take a war to a nation that holds its land: a government in the first place (none in Somalia from
 * 1991 until one is named, people.ts NO_GOVERNMENT), one that governs (RECONQUEST_GRIP), and odds of RECONQUEST_ODDS or
 * better – what its side brings against the breakaway's own army and its keepers' (guardHolds), as its army's training
 * and the will at home allow (the land is its own: no sea to cross, whatever the ties say). Russia goes to war on Ichkeria
 * in 1999; Somalia takes none to Somaliland – with no government in 1991-2000, and its federal army of 2014 smaller than
 * Somaliland's – nor Georgia one to Abkhazia under Russia's guard.
 */
export function canReconquer(state: GameState, tag: string, of: string, keepers: readonly string[]): boolean {
  const c = state.countries[of];
  if (!c || c.exile || c.dormant || (c.leader && NO_GOVERNMENT.has(c.leader))) return false;
  if ((c.domestic?.stability ?? 60) < RECONQUEST_GRIP) return false;
  const side = guardHolds(state, keepers, of, tag);
  const means = attackMeans(state, of, tag);
  const home = means.ready * (means.will >= 50 ? 1 : 0.5 + means.will / 100);
  const odds = ((1 - side) / Math.max(0.01, side)) * home;
  return odds >= RECONQUEST_ODDS * clamp(1 - ((c.course?.hawk ?? 50) - 50) / 100, 0.5, 1.3);
}

/**
 * What land its state holds inseparable takes off letting a nation go or putting it to a vote: a law that says so (the
 * Constitution of Jammu and Kashmir: "an integral part of the Union of India"), and a neighbour's claim on it, by the
 * weight of that neighbour's claim on the state (Pakistan's on India). A weight, not a bar: a state falling apart may
 * still let it go; one without such a law may part by agreement (Czechoslovakia in 1993).
 */
const INSEPARABLE = 0.25;
const CLAIMED = 0.25;

/**
 * Those who keep a state without recognition on its land against its claimant (scenarios/unrecognised.ts): its patron –
 * Russia's troops on Abkhazia's line from 1994, Armenia's in Karabakh – and those whose troops stand there beside it
 * (Russia's peacekeepers in Karabakh from November 2020). They guard its land as a peace's victors do; one at war with it
 * guards nothing. The patron the save keeps (Recognition.patron), else the date's; no patron, no rule.
 */
export function keepersOf(state: Pick<GameState, "scenarioId" | "recognitions" | "wars">, m: Pick<NationalMovement, "tag">, of: string): string[] {
  const patron = patronOf(state, m.tag, of);
  if (!patron) return [];
  const guards = (UNRECOGNISED[state.scenarioId]?.find((u) => u.tag === m.tag && u.of === of)?.guard ?? []).map((g) => g.tag);
  return [patron, ...guards.filter((g) => g !== patron)].filter((g) => g !== of && !warBetween(state, g, m.tag));
}

/** A breakaway state's patron: the one the save keeps (Recognition.patron), else the date's (scenarios/unrecognised.ts). */
function patronOf(state: Pick<GameState, "scenarioId" | "recognitions">, tag: string, of: string): string | undefined {
  if (state.recognitions) return state.recognitions.find((r) => r.tag === tag && r.of === of)?.patron;
  return UNRECOGNISED[state.scenarioId]?.find((u) => u.tag === tag && u.of === of)?.patron;
}

/** Whether a government's troops stand in a state without recognition as one of its keepers (keepersOf): Russia's in Abkhazia. */
export function keeps(state: Pick<GameState, "scenarioId" | "recognitions" | "wars">, by: string, tag: string): boolean {
  const of = state.recognitions ? state.recognitions.find((r) => r.tag === tag)?.of : UNRECOGNISED[state.scenarioId]?.find((u) => u.tag === tag)?.of;
  return Boolean(of) && keepersOf(state, { tag }, of!).includes(by);
}

/**
 * How far a breakaway state's guard holds against its claimant, 0–1: what its side can bring there against what the
 * claimant can (relations.ts powers, the state counted beside the land's owners). Its patron brings its strength free of
 * its wars elsewhere – shared with each, as standoffs.ts shares a planner's – as far as it reaches the claimant
 * (warMeans.ts attackMeans: Russia borders Georgia, and comes to Moldova only by sea and air); a keeper that is not its
 * patron brings only the troops it keeps there (UnrecognisedSeed.guard: Russia's 1,960 peacekeepers in Karabakh, not the
 * army behind them); the state its own army; the claimant its strength free of its other wars. A guard deters; it does
 * not forbid: Georgia struck South Ossetia in August 2008 past Russia's peacekeepers, and Azerbaijan took Karabakh back
 * from Armenia's and Artsakh's forces in 2020 and past Russia's peacekeepers in September 2023, with Russia at war in
 * Ukraine.
 */
export function guardHolds(state: GameState, keepers: readonly string[], of: string, tag: string): number {
  const power = powers(state, new Set([...landHolders(state), tag]));
  const fights = (w: War, x: string) => w.attackers.includes(x) || w.defenders.includes(x);
  const open = state.wars.filter((w) => !w.truce);
  const free = (g: string) => (power.get(g) ?? 0) / (1 + open.filter((w) => fights(w, g) && !fights(w, of) && (g === tag || !fights(w, tag))).length);
  const patron = patronOf(state, tag, of);
  const seed = UNRECOGNISED[state.scenarioId]?.find((u) => u.tag === tag && u.of === of);
  const garrisons = seed?.guard ?? [];
  // A patron deters by the war it would join: where its troops stand on the land (an attack strikes them) or a treaty
  // binds it (recognition.ts strikeOnGuard, intentions.ts treaty calls). One bound by neither only pays: Armenia for
  // Artsakh after its troops left under the statement of 10 November 2020, with no treaty – and it stayed out in 2023.
  const bound = (seed?.garrison && seed.patron === patron) || (patron ? allied(state, patron, tag) : false);
  const weight = (g: string) => {
    if (g === patron) return bound ? free(g) * attackReach(state, g, of).reach : 0;
    const army = state.countries[g]?.economy?.troops ?? 0;
    const there = Math.min(army, garrisons.find((x) => x.tag === g)?.troops ?? 0);
    return army > 0 ? (there / army) * (power.get(g) ?? 0) : 0;
  };
  const mine = keepers.reduce((sum, g) => sum + weight(g), free(tag));
  const theirs = (power.get(of) ?? 0) / (1 + open.filter((w) => fights(w, of) && !fights(w, tag)).length);
  return mine + theirs > 0 ? mine / (mine + theirs) : 0;
}

/** How dear its state holds a nation's land, 0–0.5 (INSEPARABLE, CLAIMED). */
function integralOf(state: GameState, m: NationalMovement, of: string): number {
  const seed = SEEDS.get(m.id);
  if (!seed) return 0;
  const claim = seed.claimedBy ? ((state.countries[seed.claimedBy]?.course?.aims ?? []).find((a) => a.kind === "reclaim" && a.target === of)?.weight ?? 0) : 0;
  return (seed.inseparable ? INSEPARABLE : 0) + (CLAIMED * Math.min(100, Math.max(0, claim))) / 100;
}

/** The AI state's answer, by its regime, its appetite for force, its weakness and what the movement asks. */
export function chooseAnswer(
  state: GameState,
  m: NationalMovement,
  of: string,
  asks: "demands" | "vote" | "declared",
  weakness: number,
  dice: (key: string) => number,
  declared: { collapse: number; holds: number; outside: number; war?: boolean } = { collapse: weakness, holds: 0, outside: 0 },
): MovementAnswer {
  const d = democratic(regimeOf(state, of));
  const hawk = (state.countries[of]?.course?.hawk ?? 50) / 100;
  const integral = integralOf(state, m, of);
  // Land a peace's victors guard (KFOR in Kosovo): force would mean a war with them – while one of them stands. A
  // breakaway state's keepers (its patron, Russia's troops in Abkhazia) take as much of that off as their side can bring
  // there outweighs its claimant (guardHolds): Abkhazia under Russia nearly all, Karabakh under Armenia far less.
  const standing = (g: string) => Boolean(state.countries[g]) && !state.countries[g].exile && !state.countries[g].dormant;
  const keepers = keepersOf(state, m, of).filter(standing);
  const kept = keepers.length > 0 ? GUARDED * guardHolds(state, keepers, of, m.tag) : 0;
  const guarded = (m.guard ?? []).some(standing) ? GUARDED : kept;
  const scores: [MovementAnswer, number][] =
    asks === "declared"
      ? // A state lets a nation go after a war it lost, as its centre falls apart or under pressure from abroad (Ethiopia
        // 1991–93, the Soviet Union 1991, Indonesia 1999); a democracy may agree to a vote on it (Norway 1905, Montenegro
        // 2006). Its form of government alone weighs little: Georgia, Azerbaijan, Moldova, Serbia and Russia let none go.
        [
          ["release", 0.02 + 0.1 * d + 0.1 * declared.holds + 0.45 * declared.collapse + 0.2 * declared.outside - integral],
          ["vote", 0.05 + 0.25 * d - 0.2 * hawk + 0.1 * declared.holds + 0.35 * declared.outside - integral],
          ["refuse", 0.35],
          // Force on a nation that holds most of its land is a war to take it back (`war`): only a state that can fight one.
          ["force", declared.war && !canReconquer(state, m.tag, of, keepers) ? -1 : 0.15 + 0.4 * hawk + 0.3 * (1 - d) - 0.3 * declared.collapse - 0.2 * declared.outside - guarded],
        ]
      : asks === "vote"
        ? [
            ["vote", 0.05 + 0.45 * d - 0.3 * hawk + 0.25 * weakness - integral],
            ["refuse", 0.45],
            ["force", 0.05 + 0.35 * hawk + 0.4 * (1 - d) - 0.2 * weakness - guarded],
            ...(m.autonomy ? [] : [["autonomy", 0.25 + 0.3 * d] as [MovementAnswer, number]]),
          ]
        : [
            ...(m.autonomy ? [] : [["autonomy", 0.3 + 0.45 * d - 0.3 * hawk + 0.2 * weakness] as [MovementAnswer, number]]),
            ["refuse", 0.4],
            ["force", 0.05 + 0.4 * hawk + 0.35 * (1 - d) - 0.2 * weakness - guarded],
          ];
  // The dice's spread: a clear lead for refusing a declaration stands (±0.05); the other answers keep ±0.15.
  const spread = asks === "declared" ? 0.1 : 0.3;
  return scores.map(([a, s]) => [a, s + (dice(`answer:${asks}:${a}`) - 0.5) * spread] as const).sort((a, b) => b[1] - a[1])[0][0];
}

/**
 * The period's movements, decided by the game's dice from the state before the turn: the list as it stands (read from the
 * date's data and the map when the save has none) and what each movement does.
 */
export function castMovements(state: GameState, map: MovementMap | null, colonies?: readonly Colony[]): { movements: NationalMovement[]; moves: MovementMove[] } {
  if (!map) return { movements: state.movements ?? [], moves: [] };
  const survey = surveyOf(state, map.regions);
  const movements = movementsOf(state, map, colonies, survey);
  const from = state.date;
  const to = addStep(from, state.step, state.hour);
  const days = turnDays(state);
  const years = STEP_YEARS[state.step];
  const wave = waveOf(movements, from);
  const memo = new Map<string, number>();
  let power: Map<string, number> | undefined;
  const game = state.seed ?? state.id;
  const moves: MovementMove[] = [];
  for (const m of movements) {
    if (m.end) continue;
    const dice = (key: string) => roll(game, state.turn, `movement:${m.id}:${key}`);
    const land = landOf(state, m, map.regions);
    const all = peopleOf(state, land, map.regions);
    // Its land it holds: its own, or its state's that it stands on (Abkhazia in 1999, Kosovo under KFOR), as holdsLand.
    const heldIds = land.filter((id) => state.regions[id].owner === m.tag || state.regions[id].controller === m.tag);
    const held = all > 0 ? peopleOf(state, heldIds, map.regions) / all : heldIds.length / Math.max(1, land.length);
    const ruler = rulerOf(state, land, map.regions, m.tag);
    let of = m.of;
    const move: MovementMove = { movement: m.id, of, pressure: m.pressure, outrage: m.outrage, stage: m.stage, events: [], answer: m.answer, answered: m.answered, answeredOn: m.answeredOn };
    // The day of history's step being kept, for what it sets off.
    let onDay: string | undefined;
    const event = (change: MovementChange, extra: { date?: string; yes?: number; answer?: MovementAnswer } = {}) => move.events.push({ change, date: extra.date ?? onDay ?? to, ...(extra.yes !== undefined ? { yes: extra.yes } : {}), ...(extra.answer ? { answer: extra.answer } : {}) });
    const war = (m.war ? state.wars.find((w) => w.id === m.war) : undefined) ?? (m.stage === "insurgency" ? warOf(state.wars, m.tag, of) : undefined);
    if (!land.length || (!ruler && held <= 0)) {
      moves.push({ ...move, gone: true });
      continue;
    }
    // Its land passed to another state (a peace, a partition, an annexation): the movement goes on under it, its autonomy and its vote gone with the old state.
    if (ruler && ruler !== m.of && held < 0.5 && !war) {
      of = move.of = ruler;
      move.autonomy = null;
      move.referendum = null;
      move.due = null;
      move.answer = move.answered = undefined;
      move.answeredOn = undefined;
      if (move.stage !== "quiet") move.stage = "demands";
    }
    const claimant = state.countries[of];
    // Its nation's state made by the story – the most of its land its own – or its own state gone: the movement's way is over.
    // Land it only stands on keeps it going: Kosovo under KFOR, its state's by law, answered with a vote (else ended as gone,
    // it held the land with no movement and no war).
    const ownedIds = heldIds.filter((id) => state.regions[id].owner === m.tag);
    const owned = all > 0 ? peopleOf(state, ownedIds, map.regions) / all : ownedIds.length / Math.max(1, land.length);
    if (!claimant || claimant.dormant || (owned >= 0.5 && m.stage !== "declared" && m.stage !== "insurgency" && !war)) {
      moves.push({ ...move, gone: true });
      continue;
    }
    const player = of === state.player && governs(state);
    const weakness = weaknessOf(state, of, survey, memo);
    const d = democratic(regimeOf(state, of));
    // History's steps (historical mode): kept on their day abroad; in the player's state, those within the year push.
    const history = state.mode === "historical" ? milestonesDue(m.id, of, from, player ? addYears(from, 1) : days.to) : [];
    const push = player && history.some((x) => OWN_STEPS.has(x.what)) ? HISTORY_PUSH : 0;
    // Force fades over years; while it is fresh no vote is allowed.
    move.outrage = thousandth(move.outrage * Math.exp(-years / 3));
    const target = 30 + 60 * m.identity + 35 * weakness + 0.3 * move.outrage + 12 * wave + push - (m.autonomy && move.autonomy !== null ? 8 : 0) + (m.stage === "insurgency" || m.stage === "declared" ? 5 : 0);
    move.pressure = thousandth(clamp(move.pressure + (target - move.pressure) * (1 - Math.exp(-years / 2)), 0, 100));
    const forceFresh = (move.answered === "force" && move.answeredOn !== undefined && yearsBetween(move.answeredOn, from) < FORCE_HOLDS) || move.outrage >= 40;
    const autonomy = move.autonomy === null ? undefined : m.autonomy;
    const back: MovementStage = autonomy ? "autonomy" : "demands";
    // Its fighters: in a war, what is left of its army; out of one, growing back towards what its people and their push can
    // raise (1% of them by the push).
    const raise = round1(clamp(peopleOf(state, land.filter((id) => state.regions[id].owner === of), map.regions) * 0.01 * (move.pressure / 100), 0.5, MAX_FIGHTERS));
    const armed = war ? state.countries[m.tag]?.economy?.troops : undefined;
    if (armed !== undefined && armed > 0) move.fighters = round1(armed);
    else {
      const was = m.fighters ?? raise;
      const rate = REGROW * (1 + move.outrage / 50 + weakness) * (autonomy ? 0.5 : 1);
      move.fighters = round1(raise - (raise - was) * Math.exp(-rate * years));
    }

    // A rising the engine starts needs the means to fight (PM's decision of 25 November); one the date finds under way, or
    // history's on its day, has them.
    const startRising = (underway?: string, dated = false): boolean => {
      const where = land.filter((id) => {
        const r = state.regions[id];
        return r.owner === of && r.controller === of && !r.contested;
      });
      if (!where.length) return false;
      const people = peopleOf(state, where, map.regions);
      const own = !underway && !dated;
      // One the date finds under way fights with the fighters the data gives it that day; one of its own accord with those it
      // has (NationalMovement.fighters), once it has regrouped.
      const known = underway ? SEEDS.get(m.id)?.dates[state.scenarioId]?.fighters : undefined;
      const can = round1(clamp(people * 0.01 * (move.pressure / 100), 0.5, MAX_FIGHTERS));
      const fighters = known ?? (own ? round1(clamp(move.fighters ?? can, 0.5, MAX_FIGHTERS)) : can);
      if (own && fighters < READY * can) return false;
      // A patron's troops standing on the land fight beside its fighters (risingPatron, civilWar.ts joinPatron).
      const patron = risingPatron(state, m, of);
      const odds = risingOdds(state, of, where, fighters + (patron?.troops ?? 0), map.regions);
      if (own && odds < 1) return false;
      move.rising = { where, fighters, held: clamp(Math.round((100 * odds) / (odds + HOLD_ODDS)), 10, 70), ...(underway ? { underway } : {}), ...(patron ? { patron } : {}) };
      move.stage = "insurgency";
      if (!underway) event("insurgency");
      return true;
    };
    const free = (date: string) => {
      move.free = date > from ? date : from;
      move.stage = "declared";
    };
    const act = (answer: MovementAnswer) => {
      move.answered = answer;
      move.answeredOn = to;
      if (answer === "release") {
        if (war) move.peace = "settled";
        move.stage = "declared";
        move.due = addDays(to, 60 + dice("release") * 240);
        event("released", { answer });
      } else if (answer === "vote") {
        if (war) move.peace = "settled";
        move.stage = "referendum";
        move.referendum = { day: addDays(to, 180 + dice("vote-day") * 360), agreed: true };
        event("referendum", { answer });
      } else if (answer === "autonomy") {
        if (war) move.peace = "settled";
        move.autonomy = autonomy ?? to;
        move.stage = "autonomy";
        move.referendum = null;
        move.pressure = round1(Math.max(0, move.pressure - 10));
        event("autonomy", { answer });
      } else if (answer === "force") {
        move.outrage = round1(Math.min(100, move.outrage + 25));
        event("force", { answer });
        // A declaration or a vote of its own put down: by the courts and the police in a democracy, by the army elsewhere.
        if ((move.stage === "declared" && held < 0.5) || (move.stage === "referendum" && move.referendum !== null && !m.referendum?.agreed)) {
          move.referendum = null;
          if (d >= 0.5) {
            move.stage = back;
            event("crushed");
          } else if (!startRising()) {
            // No rising to fight it out: the army puts the declaration down.
            move.stage = back;
            event("crushed");
          }
        } else if (move.stage === "declared" && held >= 0.5) move.reconquest = true;
      } else {
        event("refused", { answer });
      }
    };

    // A vote held: agreed by its state, it binds it; one of the movement's own is a declaration.
    const settleVote = (r: { day: string; agreed: boolean }, yes: number) => {
      move.referendum = { ...r, yes };
      event("vote", { date: r.day > from ? r.day : from, yes });
      if (!r.agreed) {
        move.stage = "declared";
        event("declared");
      } else if (yes >= (SEEDS.get(m.id)?.bar ?? 50)) {
        // Its state agreed to the vote and is bound by it: independence on the day the talks set.
        move.stage = "declared";
        move.answered = "release";
        move.answeredOn = to;
        move.due = addDays(r.day, 90 + dice("transition") * 270);
      } else {
        move.stage = back;
        move.pressure = round1(Math.max(0, move.pressure - 12));
      }
    };
    // History's step on its day, where it still fits where the movement stands.
    const keep = (x: MovementMilestone): boolean => {
      switch (x.what) {
        case "demands":
          if (move.stage !== "quiet") return false;
          move.stage = "demands";
          event("demands");
          return true;
        case "voted":
          if (move.stage === "declared" || move.stage === "insurgency") return false;
          settleVote({ day: x.day, agreed: Boolean(x.agreed) }, x.yes ?? 50);
          return true;
        case "insurgency":
          return !war && !m.war && move.stage !== "insurgency" && startRising(undefined, true);
        case "declared":
          if (move.stage === "declared") return false;
          move.stage = "declared";
          event("declared");
          return true;
        case "release":
          if (move.stage === "declared" && move.due) return false;
          act("release");
          if (x.due) move.due = x.due;
          return true;
        case "ceasefire":
          // Laid on the war itself, with history's other truces (engine/foreign.ts historyTruces).
          return false;
        default:
          act(x.what);
          return true;
      }
    };

    // The player's answer since the last period is acted on now; the AI answers when the movement asks.
    if (player && m.answer && m.answer !== m.answered) act(m.answer);
    let kept = false;
    if (!player) {
      for (const x of history) {
        onDay = x.day;
        kept = keep(x) || kept;
      }
      onDay = undefined;
    }

    if (move.peace || move.free || kept) {
      // Settled this period: what follows comes next turn.
    } else if (move.stage === "insurgency") {
      if (!war && !m.war) {
        // An insurgency the date finds under way, or one whose war did not start: it is fought from the start, or it falls back.
        // One that rose this period (the player's force answered by a rising) has its rising already.
        if (!move.rising && !startRising(m.since)) move.stage = back;
      } else if (!war) {
        // Its war is over: holding its land it stands; worn to a standstill, it is settled with an autonomy (Iraq's Kurds in
        // March 1970, engine/civilWar.ts); else it was crushed. What the war left of its fighters is what it starts again from.
        const ended = m.war ? state.civilWars?.find((c) => c.war === m.war) : undefined;
        if (held >= 0.5 || ended?.end?.how === "frozen") {
          move.stage = "declared";
          move.peace = "held";
          event("declared");
        } else if (ended?.end?.how === "settlement") {
          move.peace = "settled";
          move.autonomy = autonomy ?? to;
          move.stage = "autonomy";
          move.pressure = round1(Math.max(0, move.pressure - 10));
          move.fighters = round1((m.fighters ?? raise) * SETTLED_LEFT);
          event("autonomy");
        } else {
          move.peace = "crushed";
          move.crushed = from;
          move.fighters = round1((m.fighters ?? raise) * CRUSHED_LEFT);
          move.stage = back;
          move.pressure = round1(Math.max(0, move.pressure - 25));
          move.outrage = round1(Math.min(100, move.outrage + 20));
          event("crushed");
        }
        move.war = null;
      }
    } else if (move.stage === "declared") {
      if (m.due && m.due <= days.to) free(m.due);
      else if (!m.due) {
        const lapsed = held < 0.5 && yearsBetween(m.since, from) >= VOID_YEARS;
        const ask = !player && (!move.answeredOn || move.answeredOn < m.since || yearsBetween(move.answeredOn, from) >= 3);
        if (ask && (held >= 0.5 ? dice("ask") < hazard(0.35, years) : true)) {
          // Its centre falling apart, without the land the movement itself holds: a breakaway does not make its state weak enough to let it go.
          const ownLost = land.reduce((n, id) => {
            const r = state.regions[id];
            return r.owner !== of ? n : r.controller !== of ? n + 1 : r.contested ? n + 0.5 : n;
          }, 0);
          power ??= powers(state);
          const collapse = collapseOf(state, of, survey, ownLost);
          act(chooseAnswer(state, m, of, "declared", weakness, dice, { collapse, war: held >= 0.5, holds: held >= 0.5 || land.filter((id) => state.regions[id].controller === m.tag).length * 2 >= land.length ? 1 : 0, outside: outsideOf(state, of, m.tag, power) }));
        }
        else if (lapsed && move.stage === "declared") {
          // A declaration no one recognised and no land behind it lapses: the movement is back to its demands, angrier.
          move.stage = back;
          move.outrage = round1(Math.min(100, move.outrage + 10));
          event("calm");
        }
      }
    } else if (move.stage === "referendum" && m.referendum) {
      const r = m.referendum;
      if (r.day <= days.to) {
        // Agreed, the yes follows the push with the game's noise; a vote of its own is boycotted by those against: a large
        // yes of a part of the people.
        settleVote(r, r.agreed ? round1(clamp(move.pressure - 15 + (dice("vote") - 0.5) * 14, 3, 97)) : round1(80 + dice("vote") * 15));
      }
    } else {
      // Quiet, its demands, its autonomy.
      if (move.stage === "quiet" && move.pressure >= DEMANDS) {
        move.stage = "demands";
        event("demands");
        if (!player) act(chooseAnswer(state, m, of, "demands", weakness, dice));
      } else if (move.stage === "demands" && move.pressure < CALM && !forceFresh) {
        move.stage = "quiet";
        event("calm");
      } else if (move.stage !== "quiet") {
        const asked = move.answered === "vote" || move.answered === "refuse" || move.answered === "force";
        const stale = !move.answeredOn || yearsBetween(move.answeredOn, from) >= ASK_AGAIN;
        // It asks for a vote once it pushes hard enough; the AI state answers.
        if (!player && move.pressure >= REFERENDUM && (!asked || stale) && !forceFresh && dice("ask") < hazard(0.6, years)) {
          act(chooseAnswer(state, m, of, "vote", weakness, dice));
        }
        if (!move.events.length) {
          const kept = player ? !move.answered || move.answered === "refuse" || move.answered === "force" : move.answered === "refuse" || move.answered === "force" || d === 0;
          // A movement refused in a democracy, with institutions of its own, may vote by itself.
          if (kept && d >= 0.5 && move.pressure >= REFERENDUM + 5 && !forceFresh && dice("own-vote") < hazard(autonomy ? 0.25 : 0.1, years)) {
            move.stage = "referendum";
            move.referendum = { day: addDays(to, 30 + dice("own-day") * 120), agreed: false };
            event("referendum");
          } else if (kept && move.pressure >= INSURGENCY) {
            // A movement kept from its vote rises: more where its state used force, rarely under votes and an autonomy, more in rough land.
            const rough = land.filter((id) => ["mountains", "hills", "jungle", "forest", "wetlands"].includes(map.regions[id]?.terrain ?? "")).length / land.length;
            const h = (0.08 + (0.45 * (move.pressure - INSURGENCY)) / (100 - INSURGENCY)) * (move.answered === "force" ? 1.6 : 1) * (1 - 0.75 * d) * (autonomy ? 0.5 : 1) * (0.7 + 0.6 * rough);
            if (dice("rise") < hazard(h, years)) startRising();
          }
        }
      }
    }
    if (move.stage !== m.stage && m.stage === "referendum" && move.stage !== "declared" && !move.referendum) move.referendum = null;
    moves.push(move);
  }
  return { movements, moves };
}

/** The war a movement and its state fight: a civil war's or the date's own. */
function warOf(wars: readonly War[], tag: string, of: string): War | undefined {
  return wars.find((w) => (w.attackers.includes(tag) && w.defenders.includes(of)) || (w.attackers.includes(of) && w.defenders.includes(tag)));
}

/**
 * The period's insurgencies, as splits for the civil wars (engine/civilWar.ts startCivilWar), each with the patron that
 * fights beside it for its land (risingPatron, civilWar.ts joinPatron).
 */
export function movementSplits(cast: { movements: NationalMovement[]; moves: MovementMove[] }): Split[] {
  const byId = new Map(cast.movements.filter((m) => !m.end).map((m) => [m.id, m]));
  const out: Split[] = [];
  for (const move of cast.moves) {
    const m = byId.get(move.movement);
    if (!m || !move.rising) continue;
    out.push({ country: move.of, how: "secession", regions: move.rising.where, tag: m.tag, name: movementName(m), fighters: move.rising.fighters, held: move.rising.held, ...(move.rising.underway ? { underway: move.rising.underway } : {}), ...(move.rising.patron ? { patron: move.rising.patron } : {}) });
  }
  return out;
}

const NEW_STATE: Localized = { en: "Newly independent republic", ru: "Только что независимая республика", uk: "Щойно незалежна республіка" };

/** What applyMovements needs of the turn: its number, its end, the map and the player's answers in its orders. */
export interface MovementContext {
  turn: number;
  to: string;
  regions: Record<string, MapRegion> | null;
  words?: { movement: string; answer: MovementAnswer }[];
  /** Ends a movement's civil war by its state's terms (engine/civilWar.ts settleCivilWar), the land its state's again. */
  settle?: (war: string) => void;
  /** Ends any other war of a movement. */
  endWar?: (war: War) => void;
  /** Who held each province at the turn's start: a nation let go takes only the land its state or it held then. */
  before?: Readonly<Record<string, Pick<RegionState, "controller">>>;
}

/**
 * The period's movements carried out on the state after the turn: their push, stages and answers, the votes held, the
 * wars settled, the land of a nation let go passed to its new state, and the record of it all. An insurgency's war starts
 * with the civil wars (movementSplits); linkMovementWars ties it to its movement after.
 */
export function applyMovements(next: GameState, cast: { movements: NationalMovement[]; moves: MovementMove[] }, ctx: MovementContext, applied: AppliedChange[]): void {
  if (!ctx.regions) return;
  const regions = ctx.regions;
  const byId = new Map(cast.moves.map((m) => [m.movement, m]));
  let wars = 0;
  // The list as the period began, with what this turn's peace terms did to it (leaveLand): the guard of the land a peace
  // left a nation, and its war to be read as ended. Without them KFOR came to Kosovo and was gone by the turn's end.
  const now = new Map((next.movements ?? []).map((m) => [m.id, m]));
  const list: NationalMovement[] = cast.movements.map((m) => {
    const left = now.get(m.id);
    const guard = [...new Set([...(m.guard ?? []), ...(left?.guard ?? [])])].sort();
    return { ...m, ...(guard.length ? { guard } : {}), ...(!m.war && left?.war ? { war: left.war } : {}) };
  });
  for (const m of list) {
    if (m.end) continue;
    const move = byId.get(m.id);
    if (!move) continue;
    const name = movementName(m);
    const note = (change: MovementChange, extra: Partial<Extract<AppliedChange, { kind: "national" }>> = {}) =>
      applied.push({ kind: "national", movement: m.id, country: m.tag, of: move.of, name, change, ...extra });
    if (move.gone) {
      m.end = { date: ctx.to, turn: ctx.turn, how: "gone" };
      continue;
    }
    if (move.stage !== m.stage) m.since = move.events.at(-1)?.date ?? ctx.to;
    m.of = move.of;
    m.stage = move.stage;
    m.pressure = move.pressure;
    m.outrage = move.outrage;
    set(m, "answered", move.answered);
    set(m, "answeredOn", move.answeredOn);
    if (move.answered && m.answer && m.answer === move.answered) delete m.answer;
    if (move.crushed) m.crushed = move.crushed;
    if (move.fighters !== undefined) m.fighters = move.fighters;
    if (move.autonomy === null) delete m.autonomy;
    else if (move.autonomy) m.autonomy = move.autonomy;
    if (move.referendum === null) delete m.referendum;
    else if (move.referendum) m.referendum = move.referendum;
    if (move.due === null) delete m.due;
    else if (move.due) m.due = move.due;
    if (move.war === null) delete m.war;

    for (const e of move.events) {
      if (e.change === "insurgency") continue;
      if (e.change === "vote") note("vote", { yes: e.yes, agreed: Boolean(m.referendum?.agreed), passed: (e.yes ?? 0) >= (SEEDS.get(m.id)?.bar ?? 50) });
      else if (e.change === "referendum") note("referendum", { agreed: e.answer === "vote", ...(m.referendum ? { due: m.referendum.day } : {}) });
      else note(e.change, e.change === "released" && m.due ? { due: m.due } : {});
    }

    if (move.peace === "settled") {
      const war = m.war ? next.wars.find((w) => w.id === m.war) : warOf(next.wars, m.tag, m.of);
      if (war) {
        if ((next.civilWars ?? []).some((c) => c.war === war.id && !c.end)) ctx.settle?.(war.id);
        else ctx.endWar?.(war);
      }
      delete m.war;
    }
    if (move.reconquest) {
      // Its state comes to take its land back: a war on the breakaway state (Russia's on Ichkeria in 1999).
      const was = next.countries[m.tag];
      if (was && holdsLand(next, m.tag)) {
        const id = `w${ctx.turn}-n${++wars}`;
        const warName: Localized = { en: `War in ${name.en}`, ru: `Война: ${name.ru}`, uk: `Війна: ${name.uk}` };
        next.wars.push({ id, name: warName, attackers: [m.of], defenders: [m.tag], since: ctx.to });
        applied.push({ kind: "war", war: id, name: warName, sides: [m.of, m.tag], movement: m.tag });
        m.war = id;
        m.stage = "insurgency";
        m.since = ctx.to;
      }
    }
    if (move.free) free(m, move.free, name);
  }

  // The player's answers in this turn's orders, acted on from the next turn (castMovements).
  for (const w of ctx.words ?? []) {
    const m = list.find((x) => !x.end && x.id === w.movement && x.of === next.player);
    if (m) m.answer = w.answer;
  }
  next.movements = list;

  function free(m: NationalMovement, date: string, name: Localized): void {
    const war = m.war ? next.wars.find((w) => w.id === m.war) : undefined;
    if (war) ctx.endWar?.(war);
    delete m.war;
    // Its land its state or it holds, and held when the turn began: a province the turn's fighting took from a third power
    // is the war's, not the release's – a 1914 run let Tanzania go from Germany with a province of German East Africa the
    // British held at the turn's start, and the new state took it from them with no war.
    const ours = (tag: string | undefined) => tag === m.of || tag === m.tag;
    const land = landOf(next, m, regions).filter((id) => {
      const r = next.regions[id];
      return ours(r.owner) && ours(r.controller) && (!ctx.before?.[id] || ours(ctx.before[id].controller));
    });
    const exists = next.countries[m.tag];
    // A state that stood on its land before it was let go (declared, unrecognised) keeps its form of government: freedom
    // changes its standing, not its regime. One born now takes a new state's, the turn's independence its cause.
    const standing = Boolean(exists?.domestic) && holdsLand(next, m.tag);
    const country: CountryState = { ...(exists ?? { tag: m.tag, color: countryColor(m.tag) }), tag: m.tag, name: exists && holdsLand(next, m.tag) ? exists.name : name, government: NEW_STATE };
    delete country.dormant;
    delete country.exile;
    if (!standing) country.domestic = newDomestic(country, next.scenarioId, date);
    next.countries[m.tag] = country;
    for (const id of land) {
      const r = next.regions[id];
      r.owner = m.tag;
      r.controller = m.tag;
      delete r.contested;
      delete r.held;
      delete r.taken;
      delete r.behind;
      delete r.resistance;
    }
    m.end = { date, turn: ctx.turn, how: "independence" };
    m.stage = "declared";
    applied.push({ kind: "national", movement: m.id, country: m.tag, of: m.of, name, change: "independence" });
  }
}

function set<K extends "answered" | "answeredOn">(m: NationalMovement, key: K, value: NationalMovement[K] | undefined): void {
  if (value === undefined) delete m[key];
  else m[key] = value;
}

/**
 * After the civil wars start: each movement that rose this period is tied to its war, and one whose war did not start
 * (too little land to split) falls back to its demands. One whose war ended this period – a peace that left it its land
 * (leaveLand), its state's terms – is read the next (castMovements): holding its land it stands declared, Kosovo under
 * KFOR, rather than back at its demands and gone.
 */
export function linkMovementWars(next: GameState): void {
  for (const m of next.movements ?? []) {
    if (m.end || m.stage !== "insurgency" || (m.war && next.wars.some((w) => w.id === m.war))) continue;
    // By the movement it records: its rebels may fight under another tag than the movement's (CivilWar.movement).
    const cw = (next.civilWars ?? []).find((c) => !c.end && (c.rebels === m.tag || c.movement === m.tag) && c.of === m.of);
    const war = cw ? next.wars.find((w) => w.id === cw.war) : warOf(next.wars, m.tag, m.of);
    if (war) m.war = war.id;
    else if (!m.war) m.stage = m.autonomy ? "autonomy" : "demands";
  }
}

/** The player's state's movements, live: for the panel and the game master. */
export function playerMovements(state: GameState, map: MovementMap | null): NationalMovement[] {
  const list = map ? movementsOf(state, map) : (state.movements ?? []);
  return list.filter((m) => !m.end && m.of === state.player && m.stage !== "quiet");
}

/** What the world stage may answer for the movements in the player's state: the answer its orders give one of them. */
export const movementsField = z
  .array(z.object({ movement: z.string().trim().min(1).max(80), answer: z.enum(MOVEMENT_ANSWERS) }))
  .max(12)
  .catch([])
  .default([]);

/** The orders' answers for the movements in the player's own state only, one each, found by id, tag or name. */
export function sanitizeMovementWords(state: GameState, raw: z.infer<typeof movementsField>, map: MovementMap | null): { movement: string; answer: MovementAnswer }[] {
  if (!governs(state)) return [];
  const mine = (map ? movementsOf(state, map) : (state.movements ?? [])).filter((m) => !m.end && m.of === state.player);
  const out: { movement: string; answer: MovementAnswer }[] = [];
  for (const w of raw) {
    const key = w.movement.trim().toLowerCase();
    const m = mine.find((x) => x.id === key || x.tag === key || Object.values(movementName(x)).some((n) => n.toLowerCase() === key));
    if (m && !out.some((o) => o.movement === m.id)) out.push({ movement: m.id, answer: w.answer });
  }
  return out;
}

const STAGE_EN: Record<MovementStage, string> = { quiet: "quiet", demands: "demands autonomy", autonomy: "autonomous", referendum: "a referendum set", insurgency: "insurgency", declared: "independence declared" };

/**
 * The game master's part: what the engine decided for the national movements this period, their wars, and the movements
 * in the player's own state waiting for its answer.
 */
export function describeMovements(state: GameState, name: (tag: string) => string, map: MovementMap | null, colonies?: readonly Colony[]): string[] {
  if (!map) return [];
  const { movements, moves } = castMovements(state, map, colonies);
  const byId = new Map(movements.filter((m) => !m.end).map((m) => [m.id, m]));
  const label = (m: NationalMovement) => `${en(movementName(m))} [${m.id}]`;
  const now: string[] = [];
  for (const move of moves) {
    const m = byId.get(move.movement);
    if (!m) continue;
    const of = `${name(move.of)} [${move.of}]`;
    for (const e of move.events) {
      if (e.change === "demands") now.push(`a national movement in ${label(m)} demands autonomy from ${of}`);
      else if (e.change === "autonomy") now.push(`${of} grants ${label(m)} autonomy`);
      else if (e.change === "refused") now.push(`${of} refuses the demands of ${label(m)}`);
      else if (e.change === "force") now.push(`${of} uses force against the movement in ${label(m)}`);
      else if (e.change === "referendum") now.push(e.answer === "vote" ? `${of} agrees to a referendum on the independence of ${label(m)}${move.referendum?.day ? `, set for ${move.referendum.day}` : ""}` : `the movement in ${label(m)} sets a referendum of its own, which ${of} does not recognise`);
      else if (e.change === "vote") now.push(`${label(m)} votes on independence on ${e.date}: ${e.yes}% yes${m.referendum?.agreed ? (move.stage === "declared" ? " – independence follows" : " – it stays") : " of those who took part; the state does not recognise it"}`);
      else if (e.change === "insurgency") now.push(move.rising?.underway ? `the insurgency in ${label(m)} has been fought since ${move.rising.underway}: it goes on, and is not this period's news` : `an insurgency breaks out in ${label(m)} against ${of}`);
      else if (e.change === "declared") now.push(`${label(m)} declares its independence of ${of}${move.peace === "held" ? ", holding its land; no one need recognise it" : ""}`);
      else if (e.change === "released") now.push(`${of} agrees to the independence of ${label(m)}${move.due ? `, from ${move.due}` : ""}`);
      else if (e.change === "crushed") now.push(`${of} puts down the movement in ${label(m)}`);
      else if (e.change === "calm") now.push(`the movement in ${label(m)} falls back`);
    }
    if (move.free) now.push(`${label(m)} becomes independent of ${of} on ${move.free}`);
    if (move.reconquest) now.push(`${of} goes to war to take back ${label(m)}`);
  }
  const live = movements.filter((m) => !m.end);
  const wars = live.filter((m) => m.war && state.wars.some((w) => w.id === m.war));
  const breakaway = live.filter((m) => m.stage === "declared" && !m.due && m.of !== state.player);
  const mine = governs(state) ? live.filter((m) => m.of === state.player && m.stage !== "quiet") : [];
  if (!now.length && !wars.length && !mine.length && !breakaway.length) return [];
  const lines = ["", "NATIONAL MOVEMENTS (the engine's, already decided: tell what it brings this period as it is; never move a movement's land, hold its vote or make its state yourself – the engine does):"];
  if (now.length) lines.push(`- THIS PERIOD: ${now.join("; ")}.`);
  if (wars.length) lines.push(`- INSURGENCIES: ${wars.map((m) => `${m.war} – ${en(movementName(m))} [${m.tag}] against ${name(m.of)}`).join("; ")}. The engine decides how each ends.`);
  if (breakaway.length) lines.push(`- DECLARED, UNRECOGNISED: ${breakaway.map((m) => `${en(movementName(m))} [${m.tag}] from ${name(m.of)}`).join("; ")}.`);
  if (mine.length) {
    lines.push(
      `- MOVEMENTS IN THE PLAYER'S STATE (push 0–100, stage; the player answers by orders: autonomy, a referendum, refuse, force, or let it go): ${mine
        .map((m) => `${label(m)} ${Math.round(m.pressure)}, ${STAGE_EN[m.stage]}${m.answered ? `, last answer ${m.answered}` : ", no answer yet"}${m.referendum && !m.referendum.yes ? `, vote on ${m.referendum.day}` : ""}${m.due ? `, independent from ${m.due}` : ""}`)
        .join("; ")}.`,
    );
  }
  return lines;
}
