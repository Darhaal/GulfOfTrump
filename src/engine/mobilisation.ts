import { combatPower } from "./arsenal";
import { yearOf } from "./calendar";
import { capitalOf, capitalsIn, capitalsOf } from "./capitals";
import { byYear, COMMIT_RATIO } from "./doctrine";
import { fightsIn, liveGarrisons } from "./garrisons";
import { countsFor } from "./occupation";
import { loyaltyOf } from "./politics";
import { peopleIn } from "./population";
import { landingNeed, seaLift } from "./forces";
import { distanceKm } from "./provinces";
import type { AppliedChange, GameState, MapRegion, Protest, RegimeKind, War } from "./types";
import { forAPiece } from "./warGoal";
import { isMilitary } from "./relations";
import { BROKEN } from "./will";
import { classShare, trainedClasses } from "./army";

/**
 * The strain of a long mobilisation. Men kept under arms are missing from
 * the factories and the fields, and their families wait for them; the
 * longer it lasts and the more of them die, the more it costs and the
 * angrier people grow. The engine reads it from what it already keeps – the
 * share of the people in uniform beyond the peace's (the economy's troops),
 * the months they have been kept there (CountryState.mobilised), and the
 * soldiers the wars the country fights have killed and taken (War.losses,
 * fought by the formations of engine/formations.ts) – as a strain of 0–100:
 *
 *   x = 0.6 × (excess / 5% of the people) × (months / 12)^0.8 + (lost / 1% of the people),
 *   strain = 100 × (1 − e^−x).
 *
 * A year of Ukraine's mobilisation from 2022 – some 3% of its people under
 * arms and its dead – comes to about a third; Germany's or Russia's third
 * year of the Great War, a tenth of the people in uniform and millions dead,
 * to all of it. What the strain does:
 *
 * - the factories and the fields make less: up to MOBILISATION_LOSS of the
 *   output while the strain lasts – the soldiers' fatigue, the dead, the
 *   families waiting; the labour of the men under arms is charged once, by
 *   the draft (engine/economy.ts draftOutput) – given back as it eases
 *   (Economy.strained: a level, not a toll on growth that compounds for a
 *   decade), and the people's goods and food go shorter (engine/provision.ts,
 *   "mobilisation");
 * - the families grow angry, differently by the kind of state: where votes
 *   and a free press count, unrest follows the strain closely and the
 *   families come out early – soldiers' mothers and wives demanding the men
 *   back, then strikes, then riots (an engine-made protest, kind
 *   "mobilisation", that climbs the ladder of engine/unrest.ts and goes home
 *   once the men do); under a police state the anger stays under the
 *   surface – a lower floor under unrest – and breaks out, as strikes first,
 *   only when the state's grip slips (police and security services wavering)
 *   or unrest is already high: Petrograd in February 1917;
 * - it feeds a war's discontent with the parties (engine/partyLife.ts) and
 *   wears down the support of governments abroad (engine/abroad.ts).
 *
 * Pure and without dice.
 */

/** Soldiers per person in peacetime, by year: the economy's era table (engine/economy.ts ERAS troops). */
const PEACE: [number, number][] = [
  [1914, 0.007],
  [1939, 0.008],
  [1964, 0.008],
  [1991, 0.006],
  [1999, 0.005],
  [2014, 0.004],
];
/** Under arms beyond this many times the peace's share, a country is mobilised. */
const MOBILISED = 1.5;
/** A mobilisation as deep as this share of the people, held a year, and losses of this share of the people, each count as about a half of the strain's scale. */
const DEEP = 0.05;
const DEPTH = 0.6;
const HEAVY = 0.01;
/**
 * The share of output a full strain takes beyond the labour of the men under arms, which the draft already charged
 * (engine/economy.ts draftOutput): fatigue, the dead, the families waiting. Half of what it took when it counted the men too.
 */
export const MOBILISATION_LOSS = 0.04;
/** The floor a full strain puts under unrest, by the kind of state. */
const UNREST: Record<RegimeKind, number> = { democracy: 0.45, limited: 0.38, party: 0.18, autocracy: 0.2, military: 0.2 };
/** The strain at which the families come out (a rally), strike and riot; where the state's grip holds, a police state's people do not come out at all. */
const STAGES: Record<"open" | "police", [number, number, number]> = { open: [45, 60, 80], police: [101, 75, 90] };
/** Below this the families' protest goes home. */
const EASED = 30;
/** A police state whose police and security services are this loyal, on average, and whose unrest is below GRIP_UNREST, keeps its people off the streets. */
const GRIP_LOYALTY = 50;
const GRIP_UNREST = 50;
/** The goods a full strain takes, a share of need. */
export const GOODS_TAKEN = 0.15;
/**
 * The share of its own harvest a full strain takes – the men, the horses and the nitrates gone to the war – where as
 * many work the land as in Germany in 1914 (FARM_FULL, % of those employed; engine/societyTables.ts DEU) [est.]: Germany's
 * grain fell from 27.1 million tonnes in 1914 to 17.3 in 1918 and its potatoes from 52 in 1913 to 29 (Deutsches
 * Historisches Museum, LeMO, "Versorgung", www.dhm.de/lemo/kapitel/erster-weltkrieg/wirtschaft/versorgung), and the
 * blockade made at most a quarter of the fall in what Germans ate, the rest a harvest the mobilisation took (Broadberry
 * and Vonyó, Warwick CAGE working paper 750, 2025). Where fewer work the land, machines and those left behind bring more of
 * it in, in proportion: Britain's harvest grew in 1939–45.
 */
export const HARVEST_TAKEN = 0.4;
export const FARM_FULL = 35;
/**
 * What a soldier eats over what he ate at home, a share of a head of his people's food [est.]: a field ration of some
 * 3,300 kcal a day – the American K ration about 2,830, the C ration about 3,700 (en.wikipedia.org/wiki/K-ration;
 * warfarehistorynetwork.com/article/k-rations-created-the-worlds-best-fed-army) – less the 2,900 a man of 18–29.9 years
 * and 65 kg needs at a moderate activity (PAL 1.75; FAO/WHO/UNU, Human energy requirements, 2001 consultation, Table 5.4,
 * www.fao.org/3/y5686e/y5686e08.htm, read 30 November 2026), against the 2,100 kcal a day a whole people needs a head,
 * children included (the humanitarian planning figure of WFP and UNHCR): (3,300 − 2,900) / 2,100 ≈ 0.2. No call-up stops
 * at it: armies were fed first while their people went hungry – Germany called up the classes of 1899 and 1900 through the
 * Turnip Winter of 1916–17 on rations near 1,000 kcal (en.wikipedia.org/wiki/Turnip_Winter) – and the shortage it deepens
 * works through the provision crisis and the street (engine/crises.ts).
 */
export const RATION_OVER = 0.2;

/**
 * The share of a people's food its army's bread takes: what the men under arms past the peace's share (peaceShare) eat
 * over the head each was at home (RATION_OVER). The peace's army is in the people's need already. Troops and people in
 * thousands.
 */
export function armyBread(troops: number, people: number, date: string): number {
  if (people <= 0) return 0;
  return (RATION_OVER * Math.max(0, troops - peaceShare(date) * people)) / people;
}

const YEAR_MS = 365.25 * 86_400_000;

/** A country's mobilisation as it bears on its people. */
export interface Strain {
  /** Share of its people under arms, and the peace's share. */
  share: number;
  norm: number;
  /** Months its people have been kept under arms beyond the peace's share. */
  months: number;
  /** Its soldiers killed and taken prisoner in the wars it fights now, share of its people. */
  lost: number;
  /** 0–100. */
  strain: number;
}

const policeState = (regime: RegimeKind | undefined) => regime === "party" || regime === "autocracy" || regime === "military";

/** Months the longest war a country fights now has gone on (not under a truce). */
function monthsAtWar(state: Pick<GameState, "wars" | "date">, tag: string): number {
  let since = "";
  for (const w of state.wars) if (!w.truce && (w.attackers.includes(tag) || w.defenders.includes(tag)) && (!since || w.since < since)) since = w.since;
  return since ? Math.max(0, (Date.parse(state.date) - Date.parse(since)) / YEAR_MS) * 12 : 0;
}

/** The peace's share of the people under arms in a year. */
export const peaceShare = (date: string) => byYear(PEACE, yearOf(date));

/**
 * A country's strain, given its people (thousands); null for one without an economy or people. `losses: false` reads
 * the depth and the months of the call-up alone, without the war's dead: what support abroad reads, the dead being
 * war-weariness's there (engine/warMeans.ts).
 */
export function strainOf(state: Pick<GameState, "countries" | "wars" | "date">, tag: string, people: number, opts: { losses?: boolean } = {}): Strain | null {
  const c = state.countries[tag];
  const e = c?.economy;
  if (!e || people <= 0 || c.dormant) return null;
  const share = e.troops / people;
  const norm = peaceShare(state.date);
  const excess = Math.max(0, share - MOBILISED * norm);
  // A save from before the record counts the time at war.
  const months = c.mobilised ?? (excess > 0 ? monthsAtWar(state, tag) : 0);
  let dead = 0;
  for (const w of state.wars) {
    const l = w.losses?.[tag];
    if (l) dead += l.killed + (l.captured ?? 0);
  }
  const lost = dead / people;
  const x = DEPTH * (excess / DEEP) * (months / 12) ** 0.8 + (opts.losses === false ? 0 : lost / HEAVY);
  return { share, norm, months: Math.round(months * 10) / 10, lost, strain: Math.round(100 * (1 - Math.exp(-x))) };
}

/** Every country's people, thousands, in one pass over the map: those of the land that counts for it (engine/occupation.ts). */
export function peopleByCountry(state: Pick<GameState, "regions">, map: Record<string, MapRegion>): Map<string, number> {
  const out = new Map<string, number>();
  for (const id of Object.keys(state.regions)) {
    const r = state.regions[id];
    const tag = countsFor(r);
    out.set(tag, (out.get(tag) ?? 0) + peopleIn(r, map[id]));
  }
  return out;
}

/** The share of output the strain takes from the factories and the fields. */
export function mobilisationLoss(strain: number): number {
  return Math.round(MOBILISATION_LOSS * (strain / 100) * 10000) / 10000;
}

/** The floor the strain puts under the player's unrest. */
export const strainUnrest = (strain: number, regime: RegimeKind) => Math.round(strain * UNREST[regime]);

/**
 * Whether a police state holds its people off the streets: its police and
 * security services loyal enough and unrest not yet high.
 */
function gripHolds(state: Pick<GameState, "politics">): boolean {
  if (!state.politics) return true;
  const l = loyaltyOf(state.politics);
  return (l.police + l.security) / 2 >= GRIP_LOYALTY && state.politics.unrest < GRIP_UNREST;
}

/** The stage the families' protest has reached at a strain, by the kind of state; null while they stay home. */
export function protestStage(strain: number, regime: RegimeKind, state: Pick<GameState, "politics">): Protest["stage"] | null {
  const police = policeState(regime);
  if (police && gripHolds(state)) return null;
  const [rally, strike, riot] = STAGES[police ? "police" : "open"];
  // A limited regime's people come out a little later than a democracy's.
  const late = regime === "limited" ? 5 : 0;
  if (strain >= riot + late) return "riot";
  if (strain >= strike + late) return "strike";
  if (strain >= rally + late) return "rally";
  return null;
}

/** The English title of the families' protest, as the game master reads it; the interface shows its own in each language. */
export const MOBILISATION_TITLE = "Families against the mobilisation";

const RANK = ["rally", "strike", "riot", "uprising"] as const;

/** How long the families stay home after their protest was dispersed or conceded, years, while the men are still kept. */
const QUIET_DISPERSED = 0.5;
const QUIET_CONCEDED = 1;

/** The day the families' protest may rise again once settled: half a year after it was dispersed, a year after it was conceded. */
export const familiesQuietUntil = (to: string, how: "dispersed" | "conceded"): string => {
  const d = new Date(`${to}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + Math.round((how === "conceded" ? QUIET_CONCEDED : QUIET_DISPERSED) * 365.25));
  return d.toISOString().slice(0, 10);
};

/**
 * The strain at the end of a turn, for the player's country: the families'
 * protest started, raised a step (never more than one a turn, as every
 * protest) or sent home once the strain eases. One the game master or talks
 * dispersed or conceded stays home a while (`familiesQuiet`) instead of
 * rising again the same turn. Returns the floor the strain puts under unrest,
 * applied with the turn's other floors (engine/outcome.ts). `regime` is the
 * player's kind of state. In place.
 */
export function applyStrain(
  next: GameState,
  ctx: { turn: number; to: string; days?: { from: string; to: string }; regime: RegimeKind; people: number; map: Record<string, MapRegion> | null; rise?: boolean },
  applied: AppliedChange[],
): number {
  const s = strainOf(next, next.player, ctx.people);
  if (!s) return 0;
  const floor = next.politics ? strainUnrest(s.strain, ctx.regime) : 0;
  // Settled this turn by the game master: quiet for a while.
  const settled = applied.find((c): c is Extract<AppliedChange, { kind: "protest" }> => c.kind === "protest" && c.title === MOBILISATION_TITLE && (c.change === "dispersed" || c.change === "conceded"));
  if (settled && next.politics) next.politics = { ...next.politics, familiesQuiet: familiesQuietUntil(ctx.to, settled.change === "conceded" ? "conceded" : "dispersed") };
  const quiet = next.politics?.familiesQuiet;
  if (quiet && (quiet <= (ctx.days ?? ctx).to || s.strain < EASED) && next.politics) {
    const rest = { ...next.politics };
    delete rest.familiesQuiet;
    next.politics = rest;
  }
  const protests = next.protests ?? [];
  const own = protests.find((p) => p.kind === "mobilisation" && !p.country);
  const stage = next.politics?.familiesQuiet ? null : protestStage(s.strain, ctx.regime, next);
  if (own) {
    if (s.strain < EASED) {
      next.protests = protests.filter((p) => p !== own);
      if (!next.protests.length) delete next.protests;
      applied.push({ kind: "protest", title: own.title, change: "faded" });
      applied.push({ kind: "mobilisation", country: next.player, change: "eased", strain: s.strain });
      return floor;
    }
    if (stage && RANK.indexOf(stage) > RANK.indexOf(own.stage) && ctx.rise !== false) {
      const up = RANK[RANK.indexOf(own.stage) + 1];
      own.stage = up;
      own.support = Math.max(own.support ?? 0, Math.round(s.strain * 0.6));
      applied.push({ kind: "protest", title: own.title, change: up });
      if (up === "strike") applied.push({ kind: "mobilisation", country: next.player, change: "strikes", strain: s.strain });
    }
    return floor;
  }
  if (!stage) return floor;
  // The families come out where most people live; a police state's first protest is a strike.
  const where = ctx.map
    ? Object.entries(next.regions)
        .filter(([, r]) => r.owner === next.player && r.controller === next.player)
        .sort((a, b) => peopleIn(b[1], ctx.map![b[0]]) - peopleIn(a[1], ctx.map![a[0]]) || a[0].localeCompare(b[0]))
        .slice(0, 3)
        .map(([id]) => id)
    : [];
  const first: Protest["stage"] = stage === "riot" ? "strike" : stage;
  const size = Math.round(ctx.people * 0.002 * (s.strain / 100) * (first === "strike" ? 2 : 1));
  next.protests = [
    ...protests,
    {
      id: `protest-${ctx.turn}-mobilisation`,
      title: MOBILISATION_TITLE,
      stage: first,
      size: Math.max(1, size),
      where,
      demands: "Bring the men home: demobilise those who have served their time, no new call-ups",
      since: ctx.to,
      support: Math.round(s.strain * 0.6),
      organisation: Math.round(15 + s.strain / 4),
      kind: "mobilisation",
    },
  ];
  applied.push({ kind: "protest", title: MOBILISATION_TITLE, change: "new" });
  applied.push({ kind: "mobilisation", country: next.player, change: first === "strike" ? "strikes" : "demands", strain: s.strain });
  return floor;
}

/**
 * The months each country has been kept under arms, moved on by a turn:
 * they grow while it is mobilised at war and wind down twice as fast once it
 * is not, or the war is over. In place on `next`, with every country's people.
 */
export function trackMobilisation(next: GameState, years: number, people: ReadonlyMap<string, number>): void {
  const months = years * 12;
  const norm = peaceShare(next.date);
  for (const [tag, c] of Object.entries(next.countries)) {
    const e = c.economy;
    const n = people.get(tag) ?? 0;
    if (!e || n <= 0 || c.dormant) {
      delete c.mobilised;
      continue;
    }
    const excess = e.troops / n - MOBILISED * norm;
    // A standing army in peacetime is not a mobilisation: the months count while the country is at war.
    const atWar = next.wars.some((w) => w.attackers.includes(tag) || w.defenders.includes(tag));
    // A general mobilisation ordered with no war to follow stands down once its timetable has run; at war it lasts to the
    // peace, and its reservists go home after it (warCallUp).
    const fighting = next.wars.some((w) => !w.truce && (w.attackers.includes(tag) || w.defenders.includes(tag)));
    if (c.mobilising && !fighting && ((Date.parse(next.date) - Date.parse(c.mobilising)) / YEAR_MS) * 12 > callMonths(next.date)) delete c.mobilising;
    const had = c.mobilised ?? (excess > 0 ? monthsAtWar(next, tag) : 0);
    const now = excess > 0 && atWar ? had + months : had - 2 * months;
    // To a thousandth of a month: a day's 0.033 is not cut to 0.03 each day, so seven days count as one week does.
    if (now > 0) c.mobilised = Math.round(now * 1000) / 1000;
    else delete c.mobilised;
  }
}

/** How fast a government the engine plays calls up its reserves towards what the war needs, a year: 39% of the way in a month. */
const CALL_PACE = 6;
/**
 * How fast a holder that owns no land raises soldiers at war, a year: 22% of the way in a month, half a state's pace – no
 * reservists on its books and no depots, only volunteers and the arms it takes. Croatia's Guard, 48,000 in July 1991, was
 * 58,000 in September and its army 155,772 by mid-January 1992 (Croatian National Guard; the 1991 Yugoslav campaign in
 * Croatia, citing Marijan 2012a, p. 119).
 */
const HOLDER_PACE = 3;
/** How fast it sends them home after the peace, a year: half of them in about five months. */
const HOME_PACE = 1.5;
/** The share of its people in provinces the enemy holds or fights in at which a country calls up all that the war needs. */
const CALL_FULL = 0.05;
/**
 * The share of what its own soil could put in uniform that a country's general mobilisation calls up, by year, for a
 * people that can all read: the reserves its conscription has trained – universal service and long reserve obligations
 * in the world wars (Germany's 3.8 million of 1914, of some 8 million), smaller trained reserves since (Ukraine's some
 * 0.7 million of 2022). Drawn on Germany's selective intake; a universal one trains more of each class (engine/army.ts
 * classShare: France's 3.78 million of 1914 from a people of 39.6 million).
 */
const RESERVES: [number, number][] = [
  [1914, 0.5],
  [1945, 0.5],
  [1960, 0.35],
  [1991, 0.25],
  [2014, 0.2],
];
/** Months a general mobilisation takes to bring its reserves in, by year (as engine/warMeans.ts MOBILISE_MONTHS): the railway timetables of 1914 in weeks. */
const CALL_MONTHS: [number, number][] = [
  [1914, 1],
  [1939, 1.5],
  [1950, 2.5],
  [1991, 3],
  [2022, 3.5],
];
/** The months a general mobilisation ordered on a date takes to bring its reserves in (CALL_MONTHS): what the briefing prices a war's call-up by. */
export const callMonths = (date: string): number => byYear(CALL_MONTHS, yearOf(date));
/**
 * The share of the trained reserves a people that cannot read still has: conscription reached fewer of each class where
 * schools and offices did not – Russia called up 5.3 million in 1914 of some 20 million who could serve, Germany 3.8 of 8.
 */
const UNTRAINED = 0.4;

/**
 * The trained reserves a general mobilisation calls up, thousands: of the people of a country's own soil (colonies and
 * captured land left out, `home`, thousands), the era's share who could serve (`mobilise`), the year's RESERVES, fewer
 * where fewer can read (`literate`, %), and only the classes its conscription has trained since it began
 * (engine/army.ts trainedClasses), at the share of each class its conscription system trained (engine/army.ts
 * classShare). The economy keeps them in Accounts.reserves.
 */
export function trainedReserves(home: number, mobilise: number, literate: number, year: number, tag?: string): number {
  const read = Math.min(1, Math.max(0, literate / 100));
  const classes = tag ? trainedClasses(tag, year) * classShare(tag, year) : 1;
  return Math.max(0, home) * mobilise * byYear(RESERVES, year) * (UNTRAINED + (1 - UNTRAINED) * read) * classes;
}

/** The distance between two capitals, km, at which an enemy's army at the door counts for half: Paris and Berlin 0.77, Moscow and Tokyo 0.29. */
const CAPITALS_KM = 3000;

/**
 * For each country at war, the others at war whose army could march onto its own soil, with how much that army weighs
 * there: those that hold or own a province beside its heartland – the provinces it owns, outside its colonies
 * (`colonial`), linked by land to its capital's – or hold one of those, weighed by how near their capitals are
 * (1 / (1 + km / CAPITALS_KM)): Japan's army in Manchuria threatens the Soviet Far East, not Moscow. Britain's land in
 * Africa and Arabia beside Germany's and the Ottomans' does not put them at its door; Belgium's border does.
 *
 * Given `pairs`, the same for each country there and only the others it lists, war or not, from the edge of all the land
 * it holds – its own and what it took: the rivals at a country's door in peace (peaceBuildUp). The Soviet Union stood
 * at Germany's door in eastern Poland from 1939, before any treaty made that land its own.
 */
export function homeBorders(
  state: Pick<GameState, "regions" | "wars">,
  map: Record<string, MapRegion>,
  neighbors: Record<string, string[]>,
  colonial: ReadonlySet<string>,
  pairs?: ReadonlyMap<string, ReadonlySet<string>>,
): Map<string, Map<string, number>> {
  const out = new Map<string, Map<string, number>>();
  const tags = new Set<string>();
  if (pairs) for (const t of pairs.keys()) tags.add(t);
  else for (const w of state.wars) if (!w.truce) for (const t of [...w.attackers, ...w.defenders]) tags.add(t);
  const seats = new Set(tags);
  if (pairs) for (const others of pairs.values()) for (const o of others) seats.add(o);
  const capitals = capitalsOf(state, seats, map);
  const capital = (tag: string) => capitals.get(tag) ?? capitalOf(state, tag, map);
  for (const tag of tags) {
    const home = capital(tag);
    if (!home.id) continue;
    const doors = new Map<string, number>();
    const looked = pairs?.get(tag);
    const add = (other: string | undefined) => {
      if (!other || other === tag || doors.has(other) || !(looked ? looked.has(other) : tags.has(other))) return;
      const a = home.at;
      const b = capital(other).at;
      doors.set(other, a && b ? 1 / (1 + distanceKm(a, b) / CAPITALS_KM) : 0.5);
    };
    const seen = new Set([home.id]);
    const queue = [home.id];
    while (queue.length) {
      const id = queue.pop()!;
      add(state.regions[id]?.controller);
      for (const n of neighbors[id] ?? []) {
        const q = state.regions[n];
        if (!q) continue;
        if ((q.owner === tag || (pairs && q.controller === tag)) && !colonial.has(n)) {
          if (!seen.has(n)) {
            seen.add(n);
            queue.push(n);
          }
          add(q.controller);
        } else {
          add(q.owner);
          add(q.controller);
        }
      }
    }
    if (doors.size) out.set(tag, doors);
  }
  return out;
}

/**
 * The soldiers a country needs against the enemy in its wars, beyond its allies' own: each standing army (without the
 * reservists it called up itself, so that two call-ups do not feed each other) split between the wars it fights, weighed
 * by how near it is (relations' closeness: a tenth for an army from the other side of the world – the Americans in
 * Vietnam) and by what each of its men weighs in battle (engine/arsenal.ts combatPower: training, rifles, heavy weapons,
 * command), in men of its own worth. An army worth less a man needs more of them: the Nationalists stood 2.6 million to
 * Japan's 1,015,000 in China in 1939 and 5.7 million to 1,124,900 in 1945 (Manchuria aside; Second Sino-Japanese War,
 * Wikipedia, revision 1389415139); at Wuhan in 1938 over a million to some 400,000. One worth more still matches the
 * enemy's men – a staff does not send its reserves home for its soldiers' worth: Israel put 264,000 under arms in 1967
 * against Egypt's 160,000, Syria's 75,000 and Jordan's 55,000 (Six-Day War, Wikipedia, revision 1388048965). Allies
 * count at their own worth.
 */
function enemyBeyondAllies(state: Pick<GameState, "countries" | "wars" | "date"> & Partial<Pick<GameState, "garrisons">>, tag: string): number {
  const wars = state.wars.filter((w) => !w.truce);
  const worthOf = worthTo(state, tag);
  const help = (t: string) => armyFor(state, tag, t) * worthOf(t);
  let need = 0;
  for (const w of wars) {
    const mine = w.attackers.includes(tag) ? w.attackers : w.defenders.includes(tag) ? w.defenders : null;
    if (!mine) continue;
    const theirs = mine === w.attackers ? w.defenders : w.attackers;
    const enemy = theirs.reduce((s, t) => s + enemyIn(state, tag, t, w) * Math.max(1, worthOf(t)), 0);
    const friends = mine.reduce((s, t) => s + (t === tag ? 0 : help(t)), 0);
    need += Math.max(0, enemy - friends);
  }
  return need;
}

/**
 * The part of an enemy's army a country reckons with in one of its wars (enemyBeyondAllies): armyFor, but in a war fought
 * for a piece of land (War.goal) an enemy whose own land does not touch the country's (Tie.land) and whose soldiers stand
 * on that land as a garrison (engine/garrisons.ts) brings those alone – its army has no road there, as an ally's has none
 * but its garrison (alliesAtDoor). Moldova reckoned in 1992 with the 14th Army on the Dniester, not with Russia's army
 * beyond Ukraine: a 1991 game called up some 460,000 Moldovans against the whole of it (b-109-frozen, seed f1).
 */
function enemyIn(state: Pick<GameState, "countries" | "wars"> & Partial<Pick<GameState, "garrisons">>, tag: string, t: string, w: War): number {
  if (w.goal && !state.countries[tag]?.course?.ties?.[t]?.land) {
    const land = new Set(Object.values(w.goal).flatMap((goal) => Object.keys(goal)));
    const there = liveGarrisons(state).filter((g) => g.by === t && fightsIn(g, w) && (g.regions ?? []).some((id) => land.has(id)));
    if (there.length) return there.reduce((sum, g) => sum + g.troops, 0);
  }
  return armyFor(state, tag, t);
}

/**
 * The part of a country's standing army one other country reckons with: split between the wars it fights outside a truce
 * and weighed by how near the two are (relations' closeness; an unknown tie, halfway).
 */
function armyFor(state: Pick<GameState, "countries" | "wars">, tag: string, t: string): number {
  const near = (state.countries[tag]?.course?.ties?.[t]?.near ?? 50) / 100;
  return (standing(state, t) * near) / Math.max(1, state.wars.filter((w) => !w.truce && (w.attackers.includes(t) || w.defenders.includes(t))).length);
}

/** What one of a country's soldiers weighs in battle, its heavy weapons shared among them (engine/arsenal.ts combatPower); 0 with no army. */
function powerPerMan(state: Pick<GameState, "countries" | "date">, tag: string): number {
  const troops = state.countries[tag]?.economy?.troops ?? 0;
  return troops > 0 ? combatPower(state, tag) / troops : 0;
}

/**
 * What one soldier of another country is worth in a country's own soldiers (powerPerMan): man for man where either has no
 * army. Its own worth is its standing army's (standing, without the reservists and recruits it called up), so that its
 * call-up, thinning its rifles and training over more men, does not raise what it calls for next.
 */
function worthTo(state: Pick<GameState, "countries" | "date">, tag: string): (t: string) => number {
  const c = state.countries[tag];
  const e = c?.economy;
  const kept = standing(state, tag);
  const own = e && c && kept > 0 && kept < e.troops ? powerPerMan({ date: state.date, countries: { ...state.countries, [tag]: { ...c, economy: { ...e, troops: kept, called: 0 } } } }, tag) : powerPerMan(state, tag);
  const memo = new Map<string, number>();
  return (t) => {
    let v = memo.get(t);
    if (v === undefined) memo.set(t, (v = own > 0 ? (powerPerMan(state, t) || own) / own : 1));
    return v;
  };
}

/** A country's standing army: its soldiers without the reservists it called up. */
const standing = (state: Pick<GameState, "countries">, tag: string) => {
  const e = state.countries[tag]?.economy;
  return e ? Math.max(0, e.troops - (e.called ?? 0)) : 0;
};

/**
 * How many times the army the enemy has at its door a staff calls up reserves to stand against, by its posture there: a
 * side on the attack masses about twice the enemy where it strikes (the rule of three to one for an attack, two a
 * compromise over a whole front); a side that holds wants as many as the enemy. Two powers at each other's door, one of
 * them attacking, call up all their reserves within a couple of months, as in 1914; when the line stands both hold and
 * neither calls up more than the other has – no spiral (the PM's W1, 23 November: two coups' sides of 1979 each wanting
 * twice the other's whole army grew their armies to 30–50% of GDP on a front where nobody attacked).
 */
const ATTACK_MATCH = 2;
const HOLD_MATCH = 1;

/**
 * How far an enemy's whole army can be brought against a country in a mobilisation's weeks, by the distance between the
 * capitals: all of it within REACH_FULL_KM, none from REACH_NONE_KM, in a line between (the PM's W1, 23 November). In
 * August 1914 German corps went from the west to East Prussia by rail in a week, some 1,300 km; in 1904 a corps took four
 * to six weeks to reach Manchuria by the single-track Trans-Siberian, some 7,500 km – Russia mobilised all its reserves
 * against Germany and Austria-Hungary, a part against Japan.
 */
const REACH_FULL_KM = 2000;
const REACH_NONE_KM = 6000;

/**
 * A strong enemy that holds land this near a country's heartland stands at its door, km (engine/abroad.ts electionPause:
 * Britain and France against Germany in 1939–40, Finland in 1943); a war fought this near a neutral's capital brings the
 * belligerent at its door to it (neutralDoors).
 */
export const DOOR_KM = 700;

/** The share of an enemy's whole army within reach (REACH_FULL_KM), from its weight at the door (homeBorders: 1 / (1 + km / CAPITALS_KM)). */
function reachOf(weight: number): number {
  if (weight <= 0) return 0;
  const km = CAPITALS_KM * (1 / weight - 1);
  return Math.min(1, Math.max(0, (REACH_NONE_KM - km) / (REACH_NONE_KM - REACH_FULL_KM)));
}

/**
 * Whether a country attacks in a war: one of its formations there has the task to attack, as the last turn left them
 * (engine/formations.ts); in a war's first turn, before any formation is set, the side that declared it.
 */
function attacksIn(w: Pick<War, "attackers" | "units">, tag: string): boolean {
  if (!w.units?.length) return w.attackers.includes(tag);
  return w.units.some((u) => u.tag === tag && u.task === "attack");
}

/**
 * The army a country's staff wants against the enemies at its door, thousands: each enemy of its wars outside a truce
 * whose army could march onto its soil (`borders`, with its weight there). Where the country attacks it in some war,
 * ATTACK_MATCH times its army now (reservists included, so that call-ups answer each other), weighed. Where it holds, as
 * many as the larger of that army, weighed, and the enemy's whole army – its trained reserves (`reserves`), called up or
 * not – as far as it can be brought (reachOf): staffs planned against what the enemy could mobilise, not what it had
 * deployed (Plan XVII, the Schlieffen plan), and a far-off enemy's paper reserves – China's in 1939 to the Soviet Far
 * East – frighten no one. An ally whose soldiers stand on its land in those wars (alliesAtDoor) stands at that door too,
 * and its army counts against it as in enemyBeyondAllies: Yemen's government called up 90 to 374 thousand in a game of
 * 2022 against the Houthis' army as if the Saudi forces in Sa'dah were not there. An ally fighting the same enemy from
 * its own land does not: France called up all its reserves in 1939 beside Britain, Germany and Austria-Hungary all theirs
 * in 1914 – counting every ally's army cut both world wars' call-ups and moved them (b-109-yemen-fixes, stats Y1).
 */
function threatAtDoor(state: Pick<GameState, "countries" | "wars"> & Partial<Pick<GameState, "regions" | "garrisons">>, tag: string, borders: ReadonlyMap<string, number>, reserves?: ReadonlyMap<string, { trained: number }>): number {
  const parts = threatParts(state, tag, borders, reserves);
  let threat = 0;
  for (const v of parts.byEnemy.values()) threat += v;
  return Math.max(0, threat - parts.allies);
}

/** threatAtDoor in its parts: what the staff wants against each enemy at the door, and the allied soldiers on its land. */
function threatParts(
  state: Pick<GameState, "countries" | "wars"> & Partial<Pick<GameState, "regions" | "garrisons">>,
  tag: string,
  borders: ReadonlyMap<string, number>,
  reserves?: ReadonlyMap<string, { trained: number }>,
): { byEnemy: Map<string, number>; allies: number } {
  const attacked = new Set<string>();
  const held = new Set<string>();
  const friends = new Map<string, War>();
  for (const w of state.wars) {
    if (w.truce) continue;
    const mine = w.attackers.includes(tag) ? w.attackers : w.defenders.includes(tag) ? w.defenders : null;
    if (!mine) continue;
    const theirs = mine === w.attackers ? w.defenders : w.attackers;
    const into = attacksIn(w, tag) ? attacked : held;
    let door = false;
    for (const t of theirs) {
      if (!borders.has(t)) continue;
      into.add(t);
      door = true;
    }
    if (door) for (const f of mine) if (f !== tag) friends.set(f, w);
  }
  const byEnemy = new Map<string, number>();
  for (const t of new Set([...attacked, ...held])) {
    const weight = borders.get(t) ?? 0;
    byEnemy.set(t, attacked.has(t) ? ATTACK_MATCH * weight * (state.countries[t]?.economy?.troops ?? 0) : holdAgainst(state, t, weight, reserves));
  }
  return { byEnemy, allies: alliesAtDoor(state, tag, friends) };
}

/**
 * What a staff that holds wants against an army at its door (`weight` there, homeBorders), thousands: HOLD_MATCH times
 * the larger of that army, weighed, and its whole army with its trained reserves as far as it can be brought (reachOf).
 */
function holdAgainst(state: Pick<GameState, "countries">, t: string, weight: number, reserves?: ReadonlyMap<string, { trained: number }>): number {
  const army = state.countries[t]?.economy?.troops ?? 0;
  return HOLD_MATCH * Math.max(weight * army, Math.max(army, reserves?.get(t)?.trained ?? 0) * reachOf(weight));
}

/**
 * Where each war outside a truce is fought: the centres of the provinces one of its sides holds beside land the other
 * side holds, and of those a side contests. What armed neutrality measures its distance to (neutralDoors).
 */
export function warFronts(state: Pick<GameState, "regions" | "wars">, map: Record<string, MapRegion>, neighbors: Record<string, string[]>): Map<string, [number, number][]> {
  const out = new Map<string, [number, number][]>();
  for (const w of state.wars) {
    if (w.truce) continue;
    const side = new Map<string, number>();
    for (const t of w.attackers) side.set(t, 1);
    for (const t of w.defenders) side.set(t, 2);
    const at: [number, number][] = [];
    for (const [id, r] of Object.entries(state.regions)) {
      const mine = side.get(r.controller);
      const p = map[id]?.at;
      if (!mine || !p) continue;
      const other = 3 - mine;
      if ((r.contested && side.get(r.contested) === other) || (neighbors[id] ?? []).some((n) => state.regions[n] && side.get(state.regions[n].controller) === other)) at.push(p);
    }
    out.set(w.id, at);
  }
  return out;
}

/**
 * Armed neutrality: the belligerents a country at no war calls up its reserves against, with their weight at its door
 * (`doors`, homeBorders with pairs) – each it fears (a tie's threat of RIVAL_THREAT or more) whose war is fought within
 * DOOR_KM of its capital (`fronts`, warFronts). Its call-up is then a staff's that holds (warCallUpParts). A country bound
 * to a military ally besides that belligerent counts on its allies' armies instead (engine/relations.ts isMilitary), as
 * its standing army does in peace (peaceBuildUp). Switzerland's mobilisation of 2 September 1939 brought in 430,000
 * soldiers and 200,000 of the auxiliary service (Library Am Guisanplatz, big.admin.ch, "80 year anniversary of the 1939
 * mobilisation"); Belgium began on 25 August 1939 and by May 1940 had a field army of 22 divisions, some 600,000 men
 * (German invasion of Belgium (1940), Wikipedia); the Netherlands mobilised all its forces on 28 August 1939, an army of
 * about 280,000 (German invasion of the Netherlands, Wikipedia); all three read 12 December 2026.
 */
export function neutralDoors(
  state: Pick<GameState, "countries" | "wars" | "regions"> & Partial<Pick<GameState, "alliances">>,
  tag: string,
  doors: ReadonlyMap<string, number> | undefined,
  fronts: ReadonlyMap<string, readonly [number, number][]>,
  map: Record<string, MapRegion>,
): Map<string, number> {
  const out = new Map<string, number>();
  if (!doors?.size || state.wars.some((w) => !w.truce && (w.attackers.includes(tag) || w.defenders.includes(tag)))) return out;
  const home = capitalOf(state, tag, map).at;
  const ties = state.countries[tag]?.course?.ties ?? {};
  if (!home) return out;
  for (const [t, weight] of doors) {
    if ((ties[t]?.threat ?? 0) < RIVAL_THREAT) continue;
    if ((state.alliances ?? []).some((a) => isMilitary(a) && a.members.includes(tag) && a.members.some((m) => m !== tag && m !== t))) continue;
    const near = state.wars.some((w) => !w.truce && (w.attackers.includes(t) || w.defenders.includes(t)) && (fronts.get(w.id) ?? []).some((p) => distanceKm(home, p) <= DOOR_KM));
    if (near) out.set(t, weight);
  }
  return out;
}

/**
 * The allied soldiers standing on a country's land in its wars, thousands: an ally holding or contesting a province of
 * it fights there with the part of its army it reckons with (armyFor) – Saudi Arabia in Sa'dah in 2022; an ally with only
 * a garrison there (engine/garrisons.ts), the garrison's own soldiers where it fights in that war. An ally on its own
 * land counts for nothing here, however near: the enemy at the door is this country's to stand against.
 */
function alliesAtDoor(state: Pick<GameState, "countries" | "wars"> & Partial<Pick<GameState, "regions" | "garrisons">>, tag: string, friends: ReadonlyMap<string, War>): number {
  if (!friends.size) return 0;
  const onLand = new Set<string>();
  for (const id in state.regions) {
    const r = state.regions[id];
    if (r.owner !== tag) continue;
    if (r.controller !== tag) onLand.add(r.controller);
    if (r.contested) onLand.add(r.contested);
  }
  let help = 0;
  for (const [f, war] of friends) {
    if (onLand.has(f)) help += armyFor(state, tag, f);
    else for (const g of liveGarrisons(state)) if (g.by === f && g.in === tag && fightsIn(g, war)) help += g.troops;
  }
  return help;
}

/**
 * The share of its standing army a country sends to a theatre of its wars it holds nothing in without raising more: a
 * quarter, as engine/fronts.ts FAR sends with no front of its own.
 */
const SENT = 0.25;

/**
 * The share of the people of its own soil who could serve (Accounts.homeMobilisable) a country drafts a year at most, past
 * the reserves it has, for its allies' doors (alliesGap) or a total war's footing (totalWarArmy), by year: a draft's pace,
 * replacing its dead and taken as it grows. Economy.troops counts all three services, and so do the measures. Germany
 * mobilised 13,250,000 in the Great War (en.wikipedia.org/wiki/Central_Powers), some 9.4 million past its 3.8 million of
 * August 1914 in 51 months, of some 8 million who could serve: 0.28 a year. America's forces grew from 3,915,507 in 1942 to
 * 9,195,912 in 1943 (The National WWII Museum, "US Military by the Numbers") of some 20 million: 0.26; the Red Army
 * conscripted 29,574,900 past the 4,826,907 it had in June 1941 (en.wikipedia.org/wiki/Red_Army) in some 47 months, of
 * some 27 million: 0.28. Armies alone came slower: America's of some 200,000 in April 1917, 80,000 of them the Guard
 * (National Archives, "World War I Army Service"), raised 3,893,340 by the war's end (encyclopedia.1914-1918-online,
 * "Selective Service Act") in some 19 months, of some 12.4 million (103 million × the era's 0.12): a fifth a year;
 * Britain's of 1939–41 – 1,065,000 in September 1939, 2.2 million in June 1941 (British Army during the Second World War,
 * Wikipedia, the revision of 25 May 2024) of some 7.1 million – a tenth, its navy and air force growing beside it.
 * Britain's volunteers of 1914–16 came faster – 2.6 million in seventeen months (British Army during World War I,
 * Wikipedia) of some 5.5 million – while they waited for rifles and camps (engine/arsenal.ts armsRoom bounds that here).
 * Later eras keep the pace: no great power's draft since is measured here against its people.
 */
const RAISE: [number, number][] = [
  [1914, 0.25],
  [1939, 0.25],
];

/**
 * The share of the people of its own soil who could serve (Accounts.homeMobilisable) a country's forces take at most in a
 * war with no enemy at its door – an overseas ally's (alliesGap), a total war's footing away from home (totalWarArmy) – by
 * year: the factories and the fields keep the rest. Economy.troops counts all three services. Britain's army alone reached
 * 3,820,000 at the end of 1918 (British Army during the First World War, Wikipedia) of some 5.5 million: 0.7, its navy and
 * air force on top. Its three services had 4,689,400 men on 18 June 1945 (HC Deb 3 December 1946, vol. 431, cc68–9W) of
 * some 7.4 million: 0.63; America's 12,209,238 in 1945 (The National WWII Museum, "US Military by the Numbers") of some 20
 * million: 0.6.
 */
const ARMY_SHARE: [number, number][] = [
  [1914, 0.7],
  [1939, 0.6],
];

/**
 * Months of their pooled sea lift a line's helpers weigh by and are bounded by (alliesGap): the year RAISE's pace is
 * measured over, so a helper counts for what the fleets carry in the time a draft raises the soldiers – America's army
 * in France grew from 14,000 in June 1917 to over a million by May 1918 (American Expeditionary Forces, Wikipedia).
 */
export const CARRY_MONTHS = 12;

/** Whether an enemy of a country's wars outside a truce could march onto its soil (homeBorders). */
export function enemyAtDoor(state: Pick<GameState, "wars">, tag: string, borders: ReadonlyMap<string, number> | undefined): boolean {
  if (!borders?.size) return false;
  for (const w of state.wars) {
    if (w.truce) continue;
    const theirs = w.attackers.includes(tag) ? w.defenders : w.defenders.includes(tag) ? w.attackers : null;
    if (theirs?.some((t) => borders.has(t))) return true;
  }
  return false;
}

/**
 * The soldiers a country at war raises for its allies' doors, past the quarter of its standing army it sends anyway
 * (SENT), thousands – an overseas ally: Britain's armies in France in both world wars, America's of 1917–18, which
 * declared its own war on Germany. An ally is any country fighting one of its enemies, in whatever war each of them
 * declared, and not at war with it. Allies at the door of a common enemy (homeBorders) and joined by land hold one line –
 * France and Belgium against Germany in 1914; Italy, at Austria-Hungary's door from 1915, one of its own. A line lacks
 * what its members' staffs want against this country's enemies there (threatAtDoor), each enemy's army counted once at
 * the door it threatens most, less the allied soldiers on their land, past the members' own armies or trained reserves,
 * whichever is larger – of a member at several enemies' doors only the part held against this country's: Russia's
 * army against Austria-Hungary and the Ottomans covers no German door for America.
 *
 * The countries fighting a line's enemies with none of them at their own door – none at war with its members, and none
 * fighting them only for a piece of their land (War.goal), which sends no army to another's door – share its gap by
 * their output, weighed by how much of it their ships together could carry over a year (CARRY_MONTHS; engine/forces.ts
 * seaLift, into a friendly port; all of it across a land border) and bounded by it, each no more than that share of the
 * gap: the allies' ships carry each other's soldiers – 188,000 of the 305,000 Americans who crossed in July 1918 came in
 * British ships (Hansard, 7 August 1918) – and allies with next to no fleet raise no army for a line across the world.
 * The player's government raises what its orders raise: its share counts as met by what it sends (SENT of its standing
 * army and all it called up), and the rest falls to the others. The gaps together count for no more than the enemy
 * armies at those doors, each once.
 *
 * The measure is what the overseas allies had at France's door in 1914–18: 1,526,182 British and Dominion troops on 1
 * January 1917 and 1,850,967 on 1 January 1918 (Long Long Trail, "The British Army's manpower crisis of 1918"), 1,953,600
 * at the Armistice (Hansard, written answers, 20 February 1919), and over 1.4 million Americans by the end of August 1918
 * (IWM, "The Hundred Days").
 */
export function alliesGap(
  state: Pick<GameState, "countries" | "wars" | "date"> & Partial<Pick<GameState, "regions" | "garrisons">>,
  tag: string,
  borders: ReadonlyMap<string, ReadonlyMap<string, number>>,
  map: Record<string, MapRegion>,
  reserves?: ReadonlyMap<string, { trained: number }>,
  player?: string,
): number {
  if (tag === player) return 0;
  // Who fights whom, over every war outside a truce.
  const foes = new Map<string, Set<string>>();
  for (const w of state.wars) {
    if (w.truce) continue;
    for (const [side, other] of [
      [w.attackers, w.defenders],
      [w.defenders, w.attackers],
    ])
      for (const t of side) {
        const s = foes.get(t) ?? new Set<string>();
        for (const o of other) s.add(o);
        foes.set(t, s);
      }
  }
  const mine = foes.get(tag);
  if (!mine?.size) return 0;
  // The allies with an enemy of this country's at their door, and which.
  const atDoor = new Map<string, Set<string>>();
  for (const [b, theirs] of foes) {
    const doors = borders.get(b);
    if (b === tag || mine.has(b) || !doors) continue;
    const at = [...theirs].filter((t) => mine.has(t) && doors.has(t));
    if (at.length) atDoor.set(b, new Set(at));
  }
  if (!atDoor.size) return 0;
  // Lines: the allies at a common enemy's door joined by land.
  const common = (a: string, b: string) => [...atDoor.get(a)!].some((t) => atDoor.get(b)!.has(t));
  const lines: string[][] = [];
  const placed = new Set<string>();
  for (const b of [...atDoor.keys()].sort()) {
    if (placed.has(b)) continue;
    const line = [b];
    placed.add(b);
    for (let i = 0; i < line.length; i++)
      for (const o of atDoor.keys())
        if (!placed.has(o) && (borders.get(line[i])?.has(o) || borders.get(o)?.has(line[i])) && common(line[i], o)) {
          placed.add(o);
          line.push(o);
        }
    lines.push(line);
  }
  // Whether a country fights the given enemies only for a piece of their land, in every war it fights them in (War.goal).
  const limited = (h: string, them: ReadonlySet<string>) => {
    let any = false;
    for (const w of state.wars) {
      if (w.truce) continue;
      const theirs = w.attackers.includes(h) ? w.defenders : w.defenders.includes(h) ? w.attackers : null;
      if (!theirs?.some((t) => them.has(t))) continue;
      if (!forAPiece(state, w, h)) return false;
      any = true;
    }
    return any;
  };
  const capital = capitalsIn(state as GameState, map);
  const at = (t: string) => capital(t).at;
  const gaps: { gap: number; main: string; helpers: string[] }[] = [];
  const enemies = new Map<string, number>();
  let total = 0;
  for (const line of lines) {
    const them = new Set<string>();
    // Each enemy's army at the door it threatens most, the allied soldiers on the members' land, and the members' cover.
    const top = new Map<string, number>();
    let allies = 0;
    let cover = 0;
    let main = line[0];
    let most = -1;
    for (const b of line) {
      const against = atDoor.get(b)!;
      const parts = threatParts(state, b, borders.get(b)!, reserves);
      let held = 0;
      let all = 0;
      for (const [t, v] of parts.byEnemy) {
        all += v;
        if (!against.has(t)) continue;
        held += v;
        them.add(t);
        top.set(t, Math.max(top.get(t) ?? 0, v));
      }
      const part = all > 0 ? held / all : 1;
      allies += parts.allies * part;
      cover += Math.max(state.countries[b]?.economy?.troops ?? 0, reserves?.get(b)?.trained ?? 0) * part;
      if (held > most) [most, main] = [held, b];
    }
    const need = Math.max(0, [...top.values()].reduce((s, v) => s + v, 0) - allies);
    const gap = need - cover;
    if (gap <= 0) continue;
    // The countries fighting the line's enemies with none of them at their own door, none at war with its members, and not
    // only for a piece of their land.
    const helpers: string[] = [];
    for (const [h, theirs] of foes)
      if (!line.includes(h) && !line.some((b) => theirs.has(b)) && [...theirs].some((t) => them.has(t)) && ![...them].some((t) => borders.get(h)?.has(t)) && !limited(h, them)) helpers.push(h);
    gaps.push({ gap, main, helpers });
    total += gap;
    for (const t of them) enemies.set(t, state.countries[t]?.economy?.troops ?? 0);
  }
  if (total <= 0) return 0;
  const k = Math.min(1, [...enemies.values()].reduce((s, v) => s + v, 0) / total);
  const shares = gaps.map(({ gap, main, helpers }) => {
    const there = at(main);
    const carry = (h: string) => {
      if (borders.get(h)?.has(main)) return 1;
      const here = at(h);
      const km = here && there ? distanceKm(here, there) : Infinity;
      return km < Infinity ? Math.min(1, (helpers.reduce((sum, o) => sum + seaLift(state, o, km, true), 0) * CARRY_MONTHS) / gap) : 0;
    };
    const weight = (h: string) => (state.countries[h]?.economy?.gdp ?? 0) * carry(h);
    const all = helpers.reduce((sum, h) => sum + weight(h), 0);
    const players = player && helpers.includes(player) ? weight(player) : 0;
    return { gap: gap * k, helpers, carry, weight, others: all - players, owed: all > 0 ? (gap * k * players) / all : 0 };
  });
  // What the player's government sends, split over the lines by its share of each.
  const pe = player ? state.countries[player]?.economy : undefined;
  const sent = pe ? SENT * Math.max(0, pe.troops - (pe.called ?? 0)) + (pe.called ?? 0) : 0;
  const owed = shares.reduce((s, x) => s + x.owed, 0);
  let want = 0;
  for (const s of shares) {
    if (s.others <= 0 || !s.helpers.includes(tag)) continue;
    const left = s.gap - Math.min(s.owed, owed > 0 ? (sent * s.owed) / owed : 0);
    want += Math.min(s.carry(tag) * left, (left * s.weight(tag)) / s.others);
  }
  const e = state.countries[tag]?.economy;
  const standing = e ? Math.max(0, e.troops - (e.called ?? 0)) : 0;
  return Math.max(0, want - SENT * standing);
}

/** The sea a total war's footing measures a fleet across (totalWarArmy), km: as forces.ts liftShare measures a landing's. */
const OVER_SEA_KM = 1500;

/**
 * Months a total war's footing gives a fleet to carry the most a landing needs across OVER_SEA_KM (totalWarArmy): the year
 * in which RAISE's draft raises a quarter of the pool – the army it drafts must be one its ships can take to the war.
 * The measure is the whole landing, not one of its own army's size, so a navy that loses ships in a war's first months
 * (America's in 1942) does not stop a nation's draft, while a small navy's state never starts one.
 */
const FOOTING_LIFT_MONTHS = 12;

/**
 * The share of the people of its own soil who could serve (Accounts.homeMobilisable) a country's forces take at most in a
 * total war with an enemy at its door (totalWarArmy), by year: past ARMY_SHARE, as the war is fought on its own land, yet
 * the factories and the fields of a later war keep more. Germany called up all who could serve and more in 1914–18:
 * 13.25 million (en.wikipedia.org/wiki/Central_Powers) of some 8 million, boys coming of age as the war went on – all of
 * the pool. The Wehrmacht had 9 million in 1943 (Bundeszentrale für politische Bildung, "Die Wehrmacht – Struktur,
 * Entwicklung, Einsatz") of some 11.9 million (79,375,281 people in the census of 17 May 1939,
 * en.wikipedia.org/wiki/1939_German_census, × the era's 0.15): 0.76.
 */
const DOOR_SHARE: [number, number][] = [
  [1914, 1],
  [1939, 0.75],
];

/**
 * The army a total war asks of a country, thousands: as large as its enemies' together, counted in soldiers of its own
 * worth as under invasion (enemyBeyondAllies: China's millions against Japan's army), when their armies outnumber its
 * own and it fights them for more than a piece of their land (War.goal) – whole, as a staff plans to win alone: America's
 * Victory Program of 1941 planned some 8.7 million men on the premise that the Soviet Union would fall
 * (en.wikipedia.org/wiki/Victory_Program). Within the era's share of its people who could serve
 * (`pool`, Accounts.homeMobilisable – land whose people resist it counted as captured land's): DOOR_SHARE with an enemy
 * at its door (`door`, enemyAtDoor), ARMY_SHARE with none, where the factories and the fields keep the rest. So two
 * powers at each other's door do not draft each other past their people: the one with fewer stops at its share, the
 * other at the first's army and its allies'. Germany drafted 13.25 million in 1914–18 against France, Russia
 * and Britain (en.wikipedia.org/wiki/Central_Powers); America's forces grew from 1.8 million in 1941 to 12.2 million in
 * 1945 against Germany and Japan (The National WWII Museum, "US Military by the Numbers"). Across the sea – no land it
 * holds or owns beside theirs (`contacts`, relations.ts landContacts) – only a country whose ships could carry the most a
 * landing needs into a friendly port 1,500 km off within FOOTING_LIFT_MONTHS (forces.ts seaLift, landingNeed) drafts for
 * that war: a small navy's state at war across an ocean does not. A smaller enemy asks no footing. 0 for none.
 */
export function totalWarArmy(state: Pick<GameState, "countries" | "wars" | "date" | "regions">, tag: string, contacts: ReadonlySet<string>, door: boolean, pool: number): number {
  const e = state.countries[tag]?.economy;
  if (!e) return 0;
  const them = new Set<string>();
  for (const w of state.wars) {
    if (w.truce) continue;
    const theirs = w.attackers.includes(tag) ? w.defenders : w.defenders.includes(tag) ? w.attackers : null;
    if (!theirs || forAPiece(state, w, tag)) continue;
    for (const t of theirs) if (!state.countries[t]?.exile && !state.countries[t]?.dormant) them.add(t);
  }
  // Their armies in soldiers of its own worth, never fewer than their men (enemyBeyondAllies).
  const worth = worthTo(state, tag);
  let want = 0;
  for (const t of them) want += (state.countries[t]?.economy?.troops ?? 0) * Math.max(1, worth(t));
  if (want <= e.troops) return 0;
  if (!door && ![...them].some((t) => contacts.has(tag < t ? `${tag}|${t}` : `${t}|${tag}`)) && seaLift(state, tag, OVER_SEA_KM, true) * FOOTING_LIFT_MONTHS < landingNeed(Infinity)) return 0;
  return Math.max(0, Math.min(want, byYear(door ? DOOR_SHARE : ARMY_SHARE, yearOf(state.date)) * pool));
}

/** What warCallUp reads: the country's war, its people, its reserves, its allies' gap and its war's footing. */
export interface CallContext {
  atWar: boolean;
  atHome: number;
  mobilisable: number;
  years: number;
  trained?: number;
  borders?: ReadonlyMap<string, number>;
  reserves?: ReadonlyMap<string, { trained: number }>;
  unpaid?: boolean;
  /** The men it calls up cannot reach its army this period (refillCut): it calls up none, and the gap waits. */
  cut?: boolean;
  holder?: boolean;
  mobilising?: boolean;
  /** Its share of its allies' gap past what it sends anyway (alliesGap). */
  overseas?: number;
  /** The army a total war asks of it, thousands (totalWarArmy). */
  footing?: number;
  /** The people of its own soil who could serve (Accounts.homeMobilisable). */
  pool?: number;
  /** The share of a draft's usual pace its state reaches, 0–1 (Accounts.reach); all of it where not given. */
  reach?: number;
  /** The trained reserves it really has for an overseas call: the scenario's, else none for an army of volunteers, else `trained`. */
  reservists?: number;
  /** At no war, the belligerents it fears at its door whose war is fought near it, with their weight there (neutralDoors). */
  neutral?: ReadonlyMap<string, number>;
}

/**
 * The soldiers a government the engine plays calls up (+) or sends home (−) this turn, thousands.
 *
 * - At war with enemies whose army could march onto its own soil (`borders`) it calls up its trained reserves
 *   (`trained`, trainedReserves) as far as needed to stand against them (threatAtDoor), within the era's mobilisation
 *   (CALL_MONTHS): in 1914 France, Germany, Russia, Austria-Hungary and Belgium all of theirs within a couple of months;
 *   not Britain or America, whose enemy could not march in; the Soviet Union against Poland in 1939 a part.
 * - Under a general mobilisation it ordered before its war (CountryState.mobilising) it calls up all its trained reserves
 *   on that timetable, war or not: France's of 2 September 1939, Britain's reservists and Territorials the same week.
 * - With the enemy on its own soil it calls up its reserves towards an army as large as the enemy's beyond its allies',
 *   the more of it the more of its people the fighting reaches (all of it from a twentieth): its trained reserves on the
 *   call-up's pace, and past them recruits at a draft's pace (RAISE) – Israel's 45 thousand in peacetime became some 260
 *   thousand in 1967, Cyprus's National Guard a nominal 40,000 in 1974. A holder that owns no land raises volunteers at
 *   its own pace (HOLDER_PACE).
 * - With no enemy at its door and allies short of soldiers at theirs (`overseas`, alliesGap) it raises its share of what
 *   they lack on top of what it calls for itself, the share within ARMY_SHARE of the people of its own soil who could
 *   serve (`pool`): the reserves it really has (`reservists`: none on paper for an army of volunteers) on the
 *   mobilisation's timetable and, past them, recruits at a draft's pace (RAISE) from the first turn – Britain's New
 *   Armies of 1914–16, America's draft of 1917–18. Economy.raised keeps the
 *   recruits apart, so the reservists still to come are counted right whatever the turn's length. At war it sends none of
 *   them home when the gap closes; they go home after the peace like any called up.
 * - In a total war – its enemies' armies together larger than its own, fought for more than a piece of their land
 *   (`footing`, totalWarArmy) – it drafts the same way towards an army as large as theirs, within the era's share of its
 *   people, replacing its dead as it goes: Germany's 13.25 million of 1914–18, America's forces of 1942–45.
 *
 * A smaller war away from home it fights with the army it has, and readiness is the reservists' only weight there
 * (engine/warMeans.ts). After the peace, or under a truce, those it called up go home over months. Economy.called keeps
 * the count; the economy charges their labour and pay (engine/economy.ts).
 */
/**
 * The pace of prisoners, a share of an army a week, from which a turn's losses mark a rout (refillCut) [est.]: between a
 * front worn down and one outrun, each sourced on its side.
 * - Not a rout: France lost 206,515 men of all kinds – killed, wounded, missing and taken – in August 1914 (the official
 *   history, as cited in 1914-1918-online, "War Losses"), of the 3,780,000 it mobilised (en.wikipedia.org/wiki/
 *   1914_French_mobilization): at most 1.3% a week taken, and it refilled from its depots.
 * - A rout: Poland lost 694,000 taken of some 950,000 in the five weeks from 1 September 1939 (Invasion of Poland,
 *   en.wikipedia, infobox), some 15% a week – 9% for the 420,000 Germany took alone; France some 1.8 million taken in the
 *   six and a half weeks from 10 May 1940 (French prisoners of war in World War II, en.wikipedia) of five million
 *   mobilised (fr.wikipedia, "Mobilisation française de 1939"), 5.5% a week; South Korea's army of 94,808 (CMH, "The
 *   Outbreak", army.mil) had no more than 25,000 effectives by 30 June 1950 (FRUS 1950, vol. VII, doc. 167).
 * 2.5% lies between 1.3% and 5.5%, near their geometric mean. A rate a week, so a day's, a week's and a month's turn read
 * the same pace alike.
 */
const ROUT_WEEK = 0.025;

/**
 * Whether the men a government calls up cannot reach its army this period (PM, 12 December 2026). An army in rout – its
 * prisoners in the last turn more than its killed and taken at ROUT_WEEK of it a week or faster, the mark of a front
 * outrun rather than worn down (types.ts WarLosses.captured) – takes none in, for what reaches it is taken with it; nor does one whose will is past BROKEN
 * (engine/warMeans.ts), dissolving rather than fighting. Its call-up waits rather than goes: the gap stays and is called
 * up once its front holds. The men come only from the land it still holds (engine/occupation.ts countsFor: land the front
 * has left behind counts for its captor). The last turn's record is WarLosses.last, dated by the turn that booked it.
 */
export function refillCut(state: Partial<Pick<GameState, "wars" | "turn" | "countries">>, tag: string, will: number | undefined): boolean {
  if (will !== undefined && will < BROKEN) return true;
  if (state.turn === undefined) return false;
  let killed = 0;
  let captured = 0;
  let weeks = 0;
  for (const w of state.wars ?? []) {
    const last = w.losses?.[tag]?.last;
    if (!last || last.turn !== state.turn - 1) continue;
    killed += last.killed;
    captured += last.captured ?? 0;
    // A record from before the turn's length was kept reads as a week's.
    weeks = Math.max(weeks, last.weeks ?? 1);
  }
  if (captured <= killed) return false;
  // Of the army it had before they were taken.
  const army = (state.countries?.[tag]?.economy?.troops ?? 0) + captured;
  return captured / army / Math.max(weeks, 1 / 7) >= ROUT_WEEK;
}

export function warCallUp(state: Pick<GameState, "countries" | "wars" | "date"> & Partial<Pick<GameState, "regions" | "garrisons">>, tag: string, ctx: CallContext): number {
  return warCallUpParts(state, tag, ctx).total;
}

/** warCallUp with the recruits it raised for its allies' doors apart (`recruits`, part of `total`): what Economy.raised counts. */
export function warCallUpParts(state: Pick<GameState, "countries" | "wars" | "date"> & Partial<Pick<GameState, "regions" | "garrisons">>, tag: string, ctx: CallContext): { total: number; recruits: number } {
  const e = state.countries[tag]?.economy;
  if (!e) return { total: 0, recruits: 0 };
  const called = Math.min(e.called ?? 0, e.troops);
  // A holder that owns no land – a movement's army – keeps its men at peace: it has no reserves to send home, only as many
  // as the land and people it holds can feed and arm (`mobilisable`). The Communists kept some 1.2 million in 1945
  // (Second Sino-Japanese War, Wikipedia, revision 1389415139) into the civil war.
  if (!ctx.atWar && !ctx.mobilising && ctx.holder) return { total: e.troops > ctx.mobilisable ? -(e.troops - ctx.mobilisable) * (1 - Math.exp(-HOME_PACE * ctx.years)) : 0, recruits: 0 };
  // Armed neutrality (neutralDoors): at no war, it calls up its trained reserves against the belligerents at its door as a
  // staff that holds would, on a general mobilisation's timetable, and sends home those past that as the danger shrinks.
  if (!ctx.atWar && !ctx.mobilising && !ctx.holder && ctx.neutral?.size && ctx.trained && !ctx.unpaid) {
    let threat = 0;
    for (const [t, weight] of ctx.neutral) threat += holdAgainst(state, t, weight, ctx.reserves);
    const want = Math.max(0, Math.min(ctx.trained, threat) - (e.troops - called));
    if (want > called) return { total: (want - called) * (1 - Math.exp((-3 * ctx.years * 12) / callMonths(state.date))), recruits: 0 };
    return { total: called > want ? -(called - want) * (1 - Math.exp(-HOME_PACE * ctx.years)) : 0, recruits: 0 };
  }
  if (!ctx.atWar && !ctx.mobilising) return { total: called > 0 ? -(called < 1 ? called : called * (1 - Math.exp(-HOME_PACE * ctx.years))) : 0, recruits: 0 };
  // A government that cannot pay the soldiers it has calls up no more (engine/economy.ts cannotPayCallUp); one whose men
  // cannot reach its army this period (refillCut) calls them once its front holds.
  if (ctx.unpaid || ctx.cut) return { total: 0, recruits: 0 };
  const base = e.troops - called;
  const year = yearOf(state.date);
  // A general mobilisation ordered calls up every class it has trained; at war without one, as far as the enemy at the door needs.
  const general = ctx.trained && (ctx.mobilising || ctx.borders?.size) ? Math.max(0, Math.min(ctx.trained, ctx.mobilising ? ctx.trained : threatAtDoor(state, tag, ctx.borders!, ctx.reserves)) - base) : 0;
  // A holder that owns no land – a rising, a movement's army on its own ground – counts on no ally's army: its allies of
  // the day are its rivals of tomorrow, and it raises all the land it holds gives. The Communists' Eighth Route and New
  // Fourth Armies grew from some 40,000 in 1937 to about half a million in 1940 beside a Nationalist army of millions,
  // from the villages behind the Japanese lines (Van Slyke, in The Cambridge History of China, vol. 13, 1986).
  const need = ctx.holder ? ctx.mobilisable : enemyBeyondAllies(state, tag);
  const invaded = ctx.atHome > 0 ? Math.min(Math.max(0, ctx.mobilisable - base), Math.max(0, need - base)) * Math.min(1, ctx.atHome / CALL_FULL) : 0;
  // A general mobilisation runs on its timetable, about 95% of it within the era's months; a call-up under invasion as before.
  const timetable = 1 - Math.exp((-3 * ctx.years * 12) / callMonths(state.date));
  // An overseas ally's share of its allies' gap (alliesGap) on top of what it calls for itself, the share within ARMY_SHARE
  // of the people of its own soil who could serve, or a total war's footing: the reserves it has on the timetable, past
  // them recruits at a draft's pace.
  // A total war's footing (totalWarArmy) is drafted the same way: an army as large as its enemies', within its people's share.
  const footing = ctx.atWar && !ctx.holder && ctx.footing ? Math.max(0, Math.min(ctx.footing, ctx.pool ?? Infinity) - base) : 0;
  if (ctx.atWar && ((ctx.overseas ?? 0) > 0 || footing > 0)) {
    const pool = ctx.pool ?? Infinity;
    const allies = ctx.overseas && ctx.overseas > 0 ? Math.min(ctx.overseas + general, byYear(ARMY_SHARE, year) * pool - base, pool - base) : 0;
    const abroad = Math.max(0, general, allies, footing);
    if (abroad > called && abroad > invaded) {
      const raised = Math.min(e.raised ?? 0, called);
      const reservists = Math.max(0, Math.min(abroad, (ctx.reservists ?? ctx.trained ?? 0) - base));
      const recalled = reservists > called - raised ? (reservists - (called - raised)) * timetable : 0;
      const recruits = Math.max(0, Math.min(abroad - reservists - raised, draftPace(ctx, year) * ctx.years));
      return { total: recalled + recruits, recruits };
    }
  }
  if (general > called && general >= invaded) return { total: (general - called) * timetable, recruits: 0 };
  if (invaded > called && !ctx.holder) {
    // Under invasion a state calls up the men it has trained (`trained`, the army a general mobilisation brings it to) at
    // the call-up's pace, and past them only recruits at a draft's pace (RAISE), as it trains them: Cyprus's National Guard
    // stood at a nominal 40,000 in wartime in 1974, about 30,000 of them reservists to be called up
    // (en.wikipedia.org/wiki/Military_operations_during_the_Turkish_invasion_of_Cyprus) – not every man who could serve.
    const raised = Math.min(e.raised ?? 0, called);
    const reservists = Math.max(0, Math.min(invaded, (ctx.trained ?? 0) - base));
    const recalled = reservists > called - raised ? (reservists - (called - raised)) * (1 - Math.exp(-CALL_PACE * ctx.years)) : 0;
    const recruits = Math.max(0, Math.min(invaded - reservists - raised, draftPace(ctx, year) * ctx.years));
    return { total: recalled + recruits, recruits };
  }
  return { total: invaded > called ? (invaded - called) * (1 - Math.exp(-HOLDER_PACE * ctx.years)) : 0, recruits: 0 };
}

/**
 * The recruits a draft raises in a year, thousands: the era's share (RAISE) of the people of the soil it holds who could
 * serve (`pool`, a contested province's at the share it holds), as far as its state reaches (`reach`: its revenue against
 * a rich state's of the era, which moves as a state collapses or reforms). Russia's of 1914, collecting 6% of GDP against
 * 10%, drafted about 0.14 of its pool a year – some 9.5 million past its 6.3 million reservists in 1914–17 of some 20
 * million (15.8 million mobilised in all, Russian Imperial Army, Wikipedia); China's of 1939, collecting some 5% against
 * 22%, no more than 2 million a year of some 60 million (van de Ven, War and Nationalism in China, 2003, p. 20, as cited in
 * National Revolutionary Army, Wikipedia, revision 1385071055) – some 14 million in 1937–45.
 */
function draftPace(ctx: Pick<CallContext, "pool" | "reach">, year: number): number {
  return byYear(RAISE, year) * (ctx.pool ?? 0) * Math.min(1, Math.max(0, ctx.reach ?? 1));
}

/**
 * The tie threat from which a government counts another as a rival it arms against in peace: the line engine/policies.ts
 * already draws for those who fear an armament or a disarmament, and engine/intentions.ts for an ally that covers a
 * threat – not a figure of its own.
 */
const RIVAL_THREAT = 35;

/**
 * The fastest a standing army grows in peace, a year, against the men it has who can train others: its standing army and
 * its trained reserves at home, at the weight trainedReserves gives them (fewer where fewer can read) – its officers and
 * NCOs train the recruits. A ceiling, not a usual pace: Germany's Heer grew more than sevenfold in six years from the
 * 100,000 Versailles left it in 1933, with no trained classes behind it (bpb, Vogel and Lieb, "Die Wehrmacht: Struktur,
 * Entwicklung, Einsatz", 18 November 2025) – the fastest peacetime expansion on record: ln 7 / 6, some 0.32 a year.
 * With the reservists counted it is loose wherever trained classes stand behind a small army – France's of the 1930s;
 * in the 1933 and 1939 probes of December 2026 it bound no one, Germany included, whose trained classes count in full
 * until its conscription's start is set (engine/army.ts CONSCRIPTION_SINCE).
 */
const CADRE = Math.log(7) / 6;

/**
 * Whom a country arms against in peace, and how: the countries it fears at RIVAL_THREAT or more, to hold, and the target
 * of its own war plan once it is being prepared or carried out (engine/intentions.ts), to attack. No date and no named
 * country.
 */
export function rivalsOf(state: Pick<GameState, "countries"> & Partial<Pick<GameState, "plans">>, tag: string): Map<string, "hold" | "attack"> {
  const out = new Map<string, "hold" | "attack">();
  for (const [t, tie] of Object.entries(state.countries[tag]?.course?.ties ?? {})) if (t !== tag && tie.threat >= RIVAL_THREAT && state.countries[t]?.economy) out.set(t, "hold");
  for (const p of state.plans ?? []) if (!p.end && p.by === tag && p.kind === "war" && p.target && p.target !== tag && (p.stage === "preparation" || p.stage === "action")) out.set(p.target, "attack");
  return out;
}

/** What peaceBuildUp reads. */
export interface BuildUpContext {
  years: number;
  /** The people of its own soil who could serve (Accounts.homeMobilisable). */
  pool: number;
  /** The share of a draft's usual pace its state reaches, 0–1 (Accounts.reach); all of it where not given. */
  reach?: number;
  /** Its trained reserves at home (Accounts.trained, trainedReserves). */
  trained: number;
  /** Every country's rivals (rivalsOf), for its own and for how its rivals split their armies. */
  rivals: ReadonlyMap<string, ReadonlyMap<string, "hold" | "attack">>;
  /** The rivals at each country's door, by weight (homeBorders with pairs). */
  doors: ReadonlyMap<string, ReadonlyMap<string, number>>;
  /** The men it can still put in uniform: its people, its arms and a treaty's limit (engine/economy.ts callUpRoom). */
  room: number;
  /** The soldiers more whose pay its budget's surplus can still take (engine/economy.ts, at the call-up). */
  paid: number;
  /** Each country's strength in battle (engine/arsenal.ts combatPower), kept across the turn's countries. */
  power?: Map<string, number>;
  /** Each country's military allies, kept across the turn's countries. */
  allies?: Map<string, ReadonlySet<string>>;
}

/**
 * The standing soldiers a government the engine plays adds in peace, or at war with no enemy at its door, toward the army
 * its rivals at its door ask for (thousands; 0 when it has it) – readiness on a war's first day, not a larger total: a
 * general mobilisation then calls up only the trained reserves past them. The Red Army grew from 1,910,477 in February
 * 1939 to 3,423,499 in September 1940 and 5,080,977 on 22 June 1941 (ru.wikipedia, "Рабоче-крестьянская Красная армия",
 * its strength list), some 2.05 million a year in peace from September 1940.
 *
 * The army it wants is what it would stand against them with at war (threatParts), its own soldiers' worth (worthTo):
 * against a rival that might strike, as many as that rival's army, weighed, or as far as it can be brought (HOLD_MATCH,
 * reachOf) – the Soviet Union sought parity with Germany in 1939–41, and an attacker's ratio would have given it half
 * its real army; against the target of its own war plan, twice that army at the door (engine/fronts.ts COMMIT_RATIO).
 * A rival's army counts only for the part of it that would stand against this country: shared out among the enemies of
 * its wars and all its rivals, from either side, by their strength in battle. Its neighbours together match it, not
 * each of them alone – the Red Army of the 1930s stood against Poland, Romania, the Baltic states and Japan at once –
 * and two rivals do not grow their armies against each other without end (the PM's W1, 23 November): each wants what
 * stands against it. The military allies bound to each of those (engine/relations.ts isMilitary) – this country's own
 * among them – share it too: an alliance commits an ally's army to the defence, as an ally at war counts for what it
 * commits (engine/economy.ts warStakes), and a rival's army does not stand against this country alone where it faces
 * the whole of an alliance. The National People's Army of the GDR grew from some 85,000 in 1962 to 127,000 by 1967 and
 * stayed there to 1970 (Hancock 1973, p. 25, as cited in National People's Army, Wikipedia, revision 1389937469) beside
 * the Group of Soviet Forces in Germany, against a Bundeswehr that faced the whole Warsaw Pact; India's government
 * authorised an army of 825,000 after the war of 1962 (Premvir Das, Business Standard, 25 February 2018) against a China
 * that faced Taiwan and the United States bound to it as well. Counting only those two rivals' direct foes, a 1964 game
 * raised the GDR's army from 120,000 to 351,000 and India's from 870,000 to 1.68 million (b-109-peace-buildup, December
 * 2026). The allies' own doors do not matter here: the share is of the rival's army, wherever its foes stand. All of it
 * within the era's share of the people who could serve (ARMY_SHARE).
 *
 * It grows no faster than the smallest of: the draft (RAISE, as far as its state reaches), the men who can train the
 * recruits (CADRE), the pay its budget can take (`paid`), and the men, arms and treaty limit it has room for
 * (`room`) – Versailles holds Germany at 100,000 until its government breaks the treaty, with no date to say when.
 * The new soldiers are standing ones: not called up, and not sent home at the peace.
 */
export function peaceBuildUp(state: Pick<GameState, "countries" | "wars" | "date"> & Partial<Pick<GameState, "alliances">>, tag: string, ctx: BuildUpContext): number {
  const mine = ctx.rivals.get(tag);
  const doors = ctx.doors.get(tag);
  if (!state.countries[tag]?.economy || !mine?.size || !doors?.size) return 0;
  const year = yearOf(state.date);
  const base = standing(state, tag);
  const worth = worthTo(state, tag);
  const power = (t: string) => {
    let v = ctx.power?.get(t);
    if (v === undefined) {
      v = combatPower(state, t);
      ctx.power?.set(t, v);
    }
    return v;
  };
  // A country's military allies (engine/relations.ts isMilitary), kept across the turn's countries.
  const alliesOf = (t: string): ReadonlySet<string> => {
    let out = ctx.allies?.get(t);
    if (!out) {
      const found = new Set<string>();
      for (const a of state.alliances ?? []) if (isMilitary(a) && a.members.includes(t)) for (const m of a.members) if (m !== t) found.add(m);
      ctx.allies?.set(t, found);
      out = found;
    }
    return out;
  };
  // Adds to `into` those a country `t` faces through `o`: `o` and its military allies, bar `t`'s own.
  const facing = (into: Set<string>, t: string, o: string) => {
    into.add(o);
    const own = alliesOf(t);
    for (const a of alliesOf(o)) if (a !== t && !own.has(a)) into.add(a);
  };
  // Those a country's army stands against: the enemies of its wars outside a truce and its rivals from either side –
  // those it fears and those that fear it, as a rivalry counts both ways (engine/strategy.ts rivalOf) – with the
  // military allies bound to each of them.
  const opposed = (t: string) => {
    const direct = new Set<string>();
    for (const w of state.wars) {
      if (w.truce) continue;
      const theirs = w.attackers.includes(t) ? w.defenders : w.defenders.includes(t) ? w.attackers : null;
      if (theirs) for (const o of theirs) direct.add(o);
    }
    for (const r of ctx.rivals.get(t)?.keys() ?? []) direct.add(r);
    for (const [r, theirs] of ctx.rivals) if (theirs.has(t)) direct.add(r);
    direct.delete(t);
    const out = new Set<string>();
    for (const o of direct) facing(out, t, o);
    return out;
  };
  // The part of `troops` of a country's army that stands against one of those it faces: shared out among them all by
  // their strength in battle (engine/arsenal.ts combatPower).
  const against = (t: string, x: string, troops: number) => {
    const all = opposed(t);
    facing(all, t, x);
    let sum = 0;
    for (const o of all) sum += power(o);
    return sum > 0 ? (troops * power(x)) / sum : troops / all.size;
  };
  let want = 0;
  for (const [t, how] of mine) {
    const weight = doors.get(t);
    if (!weight) continue;
    const army = against(t, tag, state.countries[t]?.economy?.troops ?? 0) * worth(t);
    want += how === "attack" ? COMMIT_RATIO * weight * army : HOLD_MATCH * Math.max(weight * army, army * reachOf(weight));
  }
  const target = Math.min(want, byYear(ARMY_SHARE, year) * ctx.pool);
  if (target <= base) return 0;
  const cadre = (base + Math.max(0, ctx.trained)) * (Math.exp(CADRE * ctx.years) - 1);
  return Math.max(0, Math.min(target - base, draftPace(ctx, year) * ctx.years, cadre, ctx.paid, ctx.room));
}

/** The strain for the game master: "mobilisation: 3.1% of the people under arms (peace 0.4%) for 12 months; 0.2% of the people lost; strain 34/100". */
export function strainLine(s: Strain, regime: RegimeKind | undefined): string {
  const pct = (v: number) => `${Math.round(v * 1000) / 10}%`;
  const how = policeState(regime) ? "a police state: anger stays under the surface while the police hold" : "people speak and vote: anger shows";
  return `mobilisation: ${pct(s.share)} of the people under arms (peace ${pct(s.norm)}) for ${Math.round(s.months)} months; ${pct(s.lost)} of the people killed or taken in its wars; strain ${s.strain}/100 (${how}; it takes ${Math.round(mobilisationLoss(s.strain) * 1000) / 10}% of output and some of the people's goods while it lasts)`;
}
