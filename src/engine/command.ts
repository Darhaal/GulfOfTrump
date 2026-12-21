import { yearOf } from "./calendar";
import { colonialOf, colonyLand } from "./colonialLand";
import { peopleIn } from "./population";
import { COMMAND_SEEDS } from "./scenarios/command";
import { literacyAtStart, literacyNow } from "./societyTables";
import type { GameState, MapRegion } from "./types";
import { clamp, round3 } from "./num";

/**
 * An army's command and doctrine: its fighting worth man for man against a competent conscript army of its day, 1 –
 * Dupuy's combat effectiveness value (CEV), a multiplier on combat power (engine/arsenal.ts combatParts) and on what its
 * tanks and aircraft do in manoeuvre (engine/fronts.ts sideManoeuvre). It starts where sources put it
 * (engine/scenarios/command.ts), else where the country's state puts it (`commandBase`), and moves by itself each turn
 * (`advanceCommand`): peace and demobilisation wear an edge back towards the base, war teaches – the beaten fastest – a
 * reform raises it over years, a purge of the officers cuts it (engine/repressions.ts).
 */

/** The bounds of a level: below the Red Army of 1941's low end (0.4), above the Wehrmacht of 1940's high end (1.5) (engine/scenarios/command.ts). */
export const COMMAND_MIN = 0.35;
export const COMMAND_MAX = 1.6;

/**
 * The level the money behind each soldier gives an army no source weighs – its officers' schooling, exercises, ammunition
 * to train with: BASE_MEDIAN for the median army's spending per soldier, BASE_SLOPE for each doubling of it, within
 * BASE_LOW–BASE_HIGH [est.]. The low end is about the Arab armies against Israel (1/1.98–1/1.75 of Israel's, Dupuy's
 * Elusive Victory); the high end the competent Western armies of 1944 (1 against the Germans' 1.2, Dupuy's Genius for
 * War): money alone buys no better.
 */
const BASE_MEDIAN = 0.85;
const BASE_SLOPE = 0.17;
const BASE_LOW = 0.55;
const BASE_HIGH = 1.05;

/**
 * Schooling: the sergeants and lieutenants a modern army runs on come from its people's schools, and money buys no more
 * of them than the schools give. The base is the money's level times SCHOOL_FLOOR where no one reads, rising evenly to
 * the whole of it where SCHOOL_FULL % of the adults of the country's own soil read [est.], from the armies sources weigh:
 * the Nationalist army of 1937–45, drawn from a people a quarter literate, at about half the Japanese army's worth –
 * Shanghai in 1937 and Wuhan in 1938 cost China four or five men to each Japanese (Peattie, Drea & van de Ven, The
 * Battle for China, 2011) – and Egypt's of 1967–73, from a people a third literate, at 0.55–0.65 against Israel's
 * 1.05–1.15 (Dupuy, Elusive Victory; Pollack, Arabs at War, 2002: junior officers who would not act on their own).
 */
const SCHOOL_FLOOR = 0.45;
const SCHOOL_FULL = 80;

/**
 * A small army's ceiling (PM, 30 November 2026): its staff, schools, rear and arms of service are fixed costs, and an army
 * of a few thousand carries them no better than the median army however much money each of its soldiers has. The money's
 * level of the smallest armies is held to the median army's (BASE_MEDIAN), the ceiling rising smoothly to BASE_HIGH as an
 * army grows past the size of the world's smallest tenth (the date's own armies, `commandBases`): at that size it is 63%
 * of the way up, at half of it 6%, at one and a half times 99%. [est.] from the cases: Kuwait's army of some 16,000,
 * the best paid in the region, was overrun within two days on 2 August 1990 (countrystudies.us/persian-gulf-states/98.htm;
 * globalsecurity.org, Kuwaiti Army); the National Guard of Cyprus held the first landing of 20 July 1974 and broke once
 * Turkey's armour was ferried over (globalsecurity.org, Republic of Cyprus – National Guard). Israel's and Singapore's
 * armies, and every army of a middling size, are past it.
 */
const SMALL_SHARE = 0.1;
const SMALL_STEEP = 4;
/** The ceiling of the money's level for an army of `troops` thousand, the smallest tenth of the date's armies at `small`. */
export const smallArmyCeiling = (troops: number, small: number): number =>
  small > 0 ? BASE_MEDIAN + (BASE_HIGH - BASE_MEDIAN) * (1 - Math.exp(-((Math.max(0, troops) / small) ** SMALL_STEEP))) : BASE_HIGH;

/**
 * War teaches: an army at war moves towards its base and WAR_EDGE more at WAR_RATE a year, faster as it loses (LOSING for
 * all its home land in enemy hands or fought over, up to a third counted) – and an army above that wears down to it, its
 * best cadres spent. [est.] from the Red Army's climb from about 0.5 in 1941 to about 0.75 in 1943 and 0.85 in 1944
 * against the Wehrmacht's fall from 1.35 to 1.2 by mid-1944 (Dupuy's ~2 falling towards ~1.5; Genius for War's 1.2).
 */
const WAR_EDGE = 0.1;
const WAR_RATE = 0.25;
const LOSING = 3;
const LOSING_MAX = 1 / 3;
/**
 * Peace: the level returns to the base at PEACE_RATE a year – an edge wears away over a decade of peace and
 * demobilisation, a weakness is trained away as slowly [est.]. A reform the government orders (`REFORM`) aims at what a
 * war would teach, WAR_EDGE above the base, at the same slow pace, for REFORM_YEARS: the Reichswehr's schooling of the
 * 1920s was the Wehrmacht's of 1939 (Dupuy, Genius for War).
 */
const PEACE_RATE = 0.1;
const REFORM_YEARS = 10;
/**
 * A war that taught its lesson. The governments the engine runs reform their armies after a war in which they had
 * LOST_REFORM of their home land or more in enemy hands – Egypt's Sinai, two of its 27 governorates, in 1967 – or lost
 * COSTLY_REFORM of the soldiers they went in with, killed: the Red Army's 126,875 dead and missing in Finland in 1939–40
 * against two to four million under arms (Krivosheev, Soviet Casualties and Combat Losses in the Twentieth Century) brought
 * Timoshenko's reforms of 1940, while Khalkhin Gol's eight to ten thousand dead a side taught neither army much [est.].
 * The player's government reforms by its own order (`REFORM`).
 */
const LOST_REFORM = 0.05;
const COSTLY_REFORM = 0.03;
/** A purge of the army's officers takes this share of its level [est.]: the purge of 1937–38 and the army's tripling left the Red Army of 1941 at about half its worth (Glantz, Stumbling Colossus). */
const PURGE_CUT = 0.2;

/** An order for a reform of the army: its schooling, doctrine, officers. */
export const REFORM =
  /\b(military|army|defen[cs]e|armed forces)\s+reform|\breform\s+(of\s+)?(the\s+)?(army|armed forces|military)|\bretrain\w*\s+the\s+(army|officers)|военн\S*\s+реформ|реформ\S*\s+(арми|вооружённ|вооруженн|войск)|військов\S*\s+реформ|реформ\S*\s+(армі|збройн|війська)/i;


/** The level an army has now: its own, else its date's seed, else 1 – until the turn's step gives every army its own. */
export function commandOf(state: Pick<GameState, "countries"> & Partial<Pick<GameState, "scenarioId">>, tag: string): number {
  const own = state.countries[tag]?.arsenal?.command?.level;
  if (own !== undefined) return own;
  return (state.scenarioId && COMMAND_SEEDS[state.scenarioId]?.[tag]?.level) || 1;
}

/**
 * The share of the adults who read on each country's own soil – colonies and land over the sea (engine/colonialLand.ts
 * colonyLand) and captured land left out – %, as the economy counts its reserves (engine/economy.ts nationalAccounts): the
 * start's figure, risen as schooling spread.
 */
export function homeLiteracy(state: Pick<GameState, "regions" | "scenarioId" | "date"> & Partial<Pick<GameState, "wars" | "colonies" | "society">>, map: Record<string, MapRegion>): Map<string, number> {
  const colonial = colonyLand(state, map);
  const people = new Map<string, number>();
  const read = new Map<string, number>();
  const at = new Map<string, number>();
  for (const [id, r] of Object.entries(state.regions)) {
    const p = map[id];
    if (!p || colonial.has(id) || (r.controller !== r.owner && r.behind)) continue;
    const n = peopleIn(r, p);
    if (n <= 0) continue;
    let l = at.get(p.adm0);
    if (l === undefined) at.set(p.adm0, (l = literacyAtStart(p, state.scenarioId)));
    people.set(r.owner, (people.get(r.owner) ?? 0) + n);
    read.set(r.owner, (read.get(r.owner) ?? 0) + n * l);
  }
  const years = Math.max(0, yearOf(state.date) - Number(state.scenarioId));
  const out = new Map<string, number>();
  for (const [tag, n] of people) out.set(tag, literacyNow((read.get(tag) ?? 0) / n, years, state.society?.[tag]?.shift?.literate ?? 0));
  return out;
}

/** What schooling leaves of the money's level, from the share who read (`SCHOOL_*`). */
export const schooling = (literate: number) => SCHOOL_FLOOR + (1 - SCHOOL_FLOOR) * Math.min(1, Math.max(0, literate) / SCHOOL_FULL);

/**
 * Each country's base, from the money behind each of its soldiers against the median army's (`BASE_*`), no higher than
 * its size carries (`smallArmyCeiling`), as far as its schools allow (`literacy`, %; SCHOOL_*).
 */
export function commandBases(state: Pick<GameState, "countries">, literacy?: ReadonlyMap<string, number>): Map<string, number> {
  const armies = Object.values(state.countries).filter((c) => c.economy && c.economy.troops >= 5 && !c.dormant);
  const spend = armies.map((c) => c.economy!.budget.army / c.economy!.troops).sort((a, b) => a - b);
  const median = spend.length ? spend[Math.floor(spend.length / 2)] : 0;
  const sizes = armies.map((c) => c.economy!.troops).sort((a, b) => a - b);
  const small = sizes.length ? sizes[Math.floor(sizes.length * SMALL_SHARE)] : 0;
  const out = new Map<string, number>();
  for (const c of Object.values(state.countries)) {
    const e = c.economy;
    if (!e || e.troops <= 0 || !median) continue;
    const per = e.budget.army / e.troops;
    const read = literacy?.get(c.tag);
    const school = read === undefined ? 1 : schooling(read);
    const money = Math.min(BASE_MEDIAN + BASE_SLOPE * Math.log2(per / median), smallArmyCeiling(e.troops, small));
    out.set(c.tag, round3(per > 0 ? clamp(money * school, BASE_LOW, BASE_HIGH) : BASE_LOW));
  }
  return out;
}

/** A country's level at its date's start: the source's, else its base. */
export function startingCommand(state: Pick<GameState, "countries"> & Partial<Pick<GameState, "scenarioId">>, tag: string, bases = commandBases(state)): number {
  const seed = state.scenarioId ? COMMAND_SEEDS[state.scenarioId]?.[tag] : undefined;
  return seed ? seed.level : (bases.get(tag) ?? BASE_MEDIAN);
}

/** Gives every armed country without a level its starting one (a new game, or a save from before command). */
export function seedCommand<T extends Pick<GameState, "countries"> & Partial<Pick<GameState, "scenarioId" | "regions" | "date" | "wars" | "colonies" | "society">>>(state: T, map?: Record<string, MapRegion> | null): T {
  const missing = Object.values(state.countries).filter((c) => c.arsenal && !c.arsenal.command && c.economy);
  if (!missing.length) return state;
  const bases = commandBases(state, map && state.regions && state.scenarioId && state.date ? homeLiteracy({ ...state, regions: state.regions, scenarioId: state.scenarioId, date: state.date }, map) : undefined);
  const countries = { ...state.countries };
  for (const c of missing) countries[c.tag] = { ...c, arsenal: { ...c.arsenal!, command: { level: startingCommand(state, c.tag, bases) } } };
  return { ...state, countries };
}

/**
 * Each country's share of its home land (its colonies aside) in enemy hands or fought over, and whether it fights at all:
 * an enemy on its land, or it on an enemy's, in a war outside a truce against a government still at home.
 */
function fightingShares(state: Pick<GameState, "regions" | "wars" | "countries"> & Partial<Pick<GameState, "colonies">>, map: Record<string, MapRegion> | null | undefined) {
  const foes = new Map<string, Set<string>>();
  for (const w of state.wars) {
    if (w.truce) continue;
    for (const [a, b] of [
      [w.attackers, w.defenders],
      [w.defenders, w.attackers],
    ])
      for (const t of a) {
        const s = foes.get(t) ?? new Set<string>();
        // A government in exile has no army left to teach anyone: holding its land is occupation, not war.
        b.forEach((x) => !state.countries[x]?.exile && s.add(x));
        foes.set(t, s);
      }
  }
  const colonial = colonialOf(state, map);
  const own = new Map<string, number>();
  const lost = new Map<string, number>();
  const fighting = new Set<string>();
  const enemy = (a: string, b: string | undefined) => b !== undefined && Boolean(foes.get(a)?.has(b));
  for (const [id, r] of Object.entries(state.regions)) {
    const home = !colonial.land.has(id);
    if (home) own.set(r.owner, (own.get(r.owner) ?? 0) + 1);
    const taken = enemy(r.owner, r.controller) || enemy(r.owner, r.contested);
    if (taken) {
      fighting.add(r.owner);
      if (home) lost.set(r.owner, (lost.get(r.owner) ?? 0) + 1);
    }
    if (enemy(r.controller, r.owner) || enemy(r.controller, r.contested)) fighting.add(r.controller);
    if (r.contested !== undefined && (enemy(r.contested, r.controller) || enemy(r.contested, r.owner))) fighting.add(r.contested);
  }
  return { fighting, lost: (tag: string) => ((own.get(tag) ?? 0) > 0 ? (lost.get(tag) ?? 0) / own.get(tag)! : 0) };
}

/** Soldiers a country has lost killed in the wars it fights now, thousands. */
function killedIn(state: Pick<GameState, "wars">, tag: string): number {
  let killed = 0;
  for (const w of state.wars) killed += w.losses?.[tag]?.killed ?? 0;
  return killed;
}

/**
 * The turn's step of every army's level (mutates `next`): towards its base in peace – WAR_EDGE above it while a reform
 * runs – and towards WAR_EDGE above it in a war it fights, faster as it loses. The player's government reforms by its
 * orders (`orders`); the engine's reform after a war that cost them land or many soldiers (`LOST_REFORM`, `COSTLY_REFORM`),
 * or while a stronger-led army readies a war on them.
 */
export function advanceCommand(next: GameState, ctx: { years: number; to: string; map?: Record<string, MapRegion> | null; orders?: readonly string[] }): void {
  const seeded = seedCommand(next, ctx.map);
  next.countries = seeded.countries;
  const bases = commandBases(next, ctx.map ? homeLiteracy(next, ctx.map) : undefined);
  const { fighting, lost } = fightingShares(next, ctx.map);
  const reformed = Boolean(ctx.orders?.some((o) => REFORM.test(o)));
  const runs = (since: string | undefined) => Boolean(since && Date.parse(ctx.to) - Date.parse(since) < REFORM_YEARS * 365.25 * 86_400_000);
  // A war readied against a country by an army led better than its own: it can see what is coming.
  const threatened = new Set(
    (next.plans ?? []).filter((p) => p.kind === "war" && p.target && (p.stage === "preparation" || p.stage === "action") && commandOf(next, p.by) > commandOf(next, p.target)).map((p) => p.target!),
  );
  for (const c of Object.values(next.countries)) {
    const cmd = c.arsenal?.command;
    if (!cmd || !c.economy || c.dormant) continue;
    const base = bases.get(c.tag) ?? BASE_MEDIAN;
    const fights = fighting.has(c.tag);
    // The record of the war it fights: its home land lost at worst and its dead against the soldiers it went in with.
    const war = fights ? { troops: cmd.war?.troops ?? c.economy.troops, killed: Math.max(cmd.war?.killed ?? 0, killedIn(next, c.tag)), lost: round3(Math.max(cmd.war?.lost ?? 0, lost(c.tag))) } : undefined;
    const taught = !fights && cmd.war !== undefined && (cmd.war.lost >= LOST_REFORM || cmd.war.killed >= COSTLY_REFORM * cmd.war.troops);
    const engineReforms = c.tag !== next.player && !runs(cmd.reform) && (taught || threatened.has(c.tag));
    const reform = (c.tag === next.player && reformed) || engineReforms ? ctx.to : cmd.reform;
    const reforming = runs(reform);
    let target: number;
    let rate: number;
    if (fights) {
      target = base + WAR_EDGE;
      rate = WAR_RATE * (cmd.level < target ? 1 + LOSING * Math.min(LOSING_MAX, lost(c.tag)) : 1);
    } else {
      target = base + (reforming ? WAR_EDGE : 0);
      rate = PEACE_RATE;
    }
    const level = round3(clamp(target + (cmd.level - target) * Math.exp(-rate * Math.max(0, ctx.years)), COMMAND_MIN, COMMAND_MAX));
    next.countries[c.tag] = { ...c, arsenal: { ...c.arsenal!, command: { level, ...(reforming && reform ? { reform } : {}), ...(war ? { war } : {}) } } };
  }
}

/** A purge of a country's officers (engine/repressions.ts): PURGE_CUT of its level. Mutates `next`. */
export function purgeCommand(next: Pick<GameState, "countries" | "scenarioId">, tag: string): void {
  const a = next.countries[tag]?.arsenal;
  if (!a) return;
  const level = a.command?.level ?? commandOf(next, tag);
  next.countries[tag] = { ...next.countries[tag], arsenal: { ...a, command: { ...a.command, level: round3(Math.max(COMMAND_MIN, level * (1 - PURGE_CUT))) } } };
}
