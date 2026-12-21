import { z } from "zod";
import { yearOf } from "./calendar";
import { roll } from "./dice";
import { placeholderName } from "./people";
import { roundTurn, shortTurn } from "./turnTime";
import type { Laws } from "./laws";
import type { ArmyMen, ArmyOrganisation, CountryState, Economy, Formation, GameState } from "./types";
import { round1 } from "./num";

/**
 * The men of an army by their training: career soldiers (officers, NCOs and
 * long-serving regulars), conscripts already trained, and recruits still in
 * training, all in thousands, adding up to the economy's soldiers. The
 * call-up adds recruits, time turns recruits into trained soldiers, and war
 * wears down all three. Training counts in a war's strength: a career
 * soldier weighs more than a conscript, a recruit about half.
 *
 * Also the army's organisation as the game master last described it for
 * the player: its armies, fleets and air forces, their divisions and where
 * they stand (the route /api/game/army).
 */

/** Countries whose armies were all volunteers, from the year given. */
const VOLUNTEER_SINCE: Record<string, number> = {
  uk: 1963,
  usa: 1973,
  canada: 0,
  australia: 1973,
  "new-zealand": 1973,
  ireland: 0,
  india: 0,
  pakistan: 0,
  japan: 1946,
  "south-africa": 1994,
  netherlands: 1996,
  belgium: 1995,
  france: 2001,
  spain: 2001,
  italy: 2005,
  czechia: 2005,
  hungary: 2004,
  romania: 2007,
  bulgaria: 2008,
  poland: 2009,
  germany: 2011,
  argentina: 1995,
};

/** The career share of a conscript army, by era: thin cadres in 1914, more professional with every decade. */
const careerShare = (year: number) => (year < 1930 ? 0.15 : year < 1950 ? 0.18 : year < 1980 ? 0.22 : year < 2005 ? 0.28 : 0.35);

/** Months of basic training a recruit needs, by era. */
export const trainingMonths = (year: number) => (year < 1950 ? 3 : 4);

/** A career soldier, a trained conscript and a recruit, against a trained conscript. */
export const TRAINING_WEIGHT = { pro: 1.25, trained: 1, recruits: 0.55 } as const;

/**
 * The classes of men a conscription's reserves hold when it has run long enough: the liability's span, from 18 to 45 under
 * Germany's Wehrgesetz of 21 May 1935, the Landsturm's to 45 since 1888 (Wehrpflicht in Deutschland, de.wikipedia.org,
 * revision 272675363).
 */
const RESERVE_CLASSES = 27;

/**
 * The year a country's conscription began, where it began within RESERVE_CLASSES of a start date and its classes are not
 * in a scenario's count (EconomySeed.trained):
 * - China: the Nationalist government put conscription in force throughout China in March 1936, at first in the
 *   provinces Nanking ruled itself (Poverty Bay Herald, 16 April 1936, "Conscription for China", Papers Past).
 * - North Korea: conscription for the replacements and build-up of the People's Army began about July 1948 (Appleman,
 *   South to the Naktong, North to the Yalu, CMH 1961, ch. II).
 * - South Korea: the Military Service Act, Act No. 41, of 6 August 1949 (Library of Congress, "FALQs: The Conscription
 *   System of South Korea", December 2022). The Army of 98,000 that met the invasion of 25 June 1950 had most of its units
 *   through company training and in battalion training (Appleman, ch. II).
 */
const CONSCRIPTION_SINCE: Record<string, number> = {
  china: 1936,
  "north-korea": 1948,
  "south-korea": 1949,
};

/** The share of a full conscription's trained classes a country has in a year: all where its conscription is old (CONSCRIPTION_SINCE). */
export const trainedClasses = (tag: string, year: number): number => {
  const since = CONSCRIPTION_SINCE[tag];
  return since === undefined ? 1 : Math.min(1, Math.max(0, year - since) / RESERVE_CLASSES);
};

/**
 * The share of each class of men a conscription system trains, where a source measures it, with the years of the classes
 * its laws called (PM, 12 December 2026). The same answer in the Commons gives both of 1910 (HC Deb 21 May 1912 vol 38
 * c1733, api.parliament.uk):
 * - France: universal service, 290,000 of the 316,000 men of the class enrolled. The law of 21 March 1905 ended the lot and
 *   the dispenses (two years; three from the law of 7 August 1913 – Assemblée nationale, "La loi des trois ans"); the laws
 *   of 27 July 1872 and 15 July 1889 already put every fit man under arms, by lot for five years or one under the first,
 *   the dispensed for one year under the second, and their classes count at the same share [est.]. It held until the law
 *   of 28 October 1997 suspended the call-up.
 * - Germany: a selective intake, 285,000 of 540,000 – BASE_CLASS_SHARE.
 * The classes of 1887–1914 that France called up in August 1914 come to 3.78 million (en.wikipedia.org/wiki/
 * 1914_French_mobilization), as against Germany's 3.8 million from a larger people (engine/mobilisation.ts RESERVES).
 */
const CLASS_SHARE: Record<string, { from: number; to: number; share: number }[]> = {
  france: [{ from: 1872, to: 1997, share: 290 / 316 }],
};

/**
 * The share of a class Germany's selective intake trained in 1910 (CLASS_SHARE): the share engine/mobilisation.ts RESERVES
 * is drawn on (Germany's 3.8 million of 1914), and that of every country and class no source measures.
 */
const BASE_CLASS_SHARE = 285 / 540;

/**
 * The trained reserves a country's conscription has against those RESERVES gives (1 where no source measures its
 * system): the mean share of the RESERVE_CLASSES classes it holds in a year, each at the share of the system that called
 * it (CLASS_SHARE), against BASE_CLASS_SHARE. It follows the system: France's 1.74 of 1914 falls back class by class to 1
 * after the call-up's suspension of 1997.
 */
export const classShare = (tag: string, year: number): number => {
  const systems = CLASS_SHARE[tag];
  if (!systems) return 1;
  let sum = 0;
  for (let i = 0; i < RESERVE_CLASSES; i++) sum += (systems.find((s) => year - i >= s.from && year - i < s.to)?.share ?? BASE_CLASS_SHARE) / BASE_CLASS_SHARE;
  return sum / RESERVE_CLASSES;
};

/** Whether a country's army is all volunteers: by the conscription law where known, else by VOLUNTEER_SINCE. */
export const volunteerArmy = (tag: string, year: number, laws?: Pick<Laws, "conscription">): boolean =>
  laws?.conscription ? laws.conscription === "volunteer" : (VOLUNTEER_SINCE[tag] ?? Infinity) <= year;

/** The share of an army's men by training when nothing tracks it yet: by the conscription law where known, else by the era and the country. */
export function defaultShares(tag: string, year: number, laws?: Pick<Laws, "conscription">): ArmyMen {
  if (volunteerArmy(tag, year, laws)) return { pro: 0.88, trained: 0.07, recruits: 0.05 };
  const pro = Math.min(0.6, careerShare(year) + (laws?.conscription === "selective" ? 0.15 : 0));
  const recruits = 0.08;
  return { pro, trained: 1 - pro - recruits, recruits };
}


/** Shares of a total, in thousands, the rounding left in the trained. */
function split(total: number, shares: ArmyMen): ArmyMen {
  const pro = round1(total * shares.pro);
  const recruits = round1(total * shares.recruits);
  return { pro, trained: round1(Math.max(0, total - pro - recruits)), recruits };
}

export const menTotal = (m: ArmyMen) => m.pro + m.trained + m.recruits;

/**
 * A country's men by training, adding up to its soldiers: what the engine
 * tracks, scaled to the soldiers if the two have drifted apart, or the
 * default split of its era and law.
 */
export function menOf(state: Pick<GameState, "date"> & Partial<Pick<GameState, "player" | "politics">>, c: Pick<CountryState, "tag" | "economy" | "arsenal"> | undefined): ArmyMen {
  const troops = c?.economy?.troops ?? 0;
  if (!c || troops <= 0) return { pro: 0, trained: 0, recruits: 0 };
  const kept = c.arsenal?.men;
  const total = kept ? menTotal(kept) : 0;
  if (kept && total > 0) {
    if (Math.abs(total - troops) < 0.5) return kept;
    const k = troops / total;
    return split(troops, { pro: (kept.pro * k) / troops, trained: (kept.trained * k) / troops, recruits: (kept.recruits * k) / troops });
  }
  const laws = c.tag === state.player ? state.politics?.laws : undefined;
  return split(troops, defaultShares(c.tag, yearOf(state.date), laws));
}

/** An army's men on its start date: the split of its era. */
export const startingMen = (tag: string, troops: number, year: number): ArmyMen => split(Math.max(0, troops), defaultShares(tag, year));

/** How much an army's training adds to its numbers: 1 for trained conscripts, up to 1.25 for career soldiers, about half for recruits. */
export function trainingQuality(m: ArmyMen): number {
  const total = menTotal(m);
  if (total <= 0) return 1;
  return (TRAINING_WEIGHT.pro * m.pro + TRAINING_WEIGHT.trained * m.trained + TRAINING_WEIGHT.recruits * m.recruits) / total;
}

/**
 * The men after a period of `months`: recruits finish their training, a
 * few conscripts sign on in peace, and the army grows by recruits or
 * shrinks — in war across all three, recruits worst; in peace the newest
 * go home first. Of the growth, `recalled` thousand are reservists called
 * back to the colours (engine/mobilisation.ts, Economy.called past
 * Economy.raised): men who served their time come back trained, as some 60%
 * of the BEF of August 1914 did (engine/arsenal.ts fieldedParts).
 */
export function advanceMen(before: ArmyMen, troopsAfter: number, months: number, year: number, atWar: boolean, dice?: (key: string) => number, recalled = 0): ArmyMen {
  const m = { ...before };
  const trained = m.recruits * (1 - (1 - 1 / trainingMonths(year)) ** Math.max(0, months));
  m.recruits -= trained;
  m.trained += trained;
  if (!atWar) {
    const signed = m.trained * 0.03 * (months / 12);
    m.trained -= signed;
    m.pro += signed;
  }
  const change = troopsAfter - menTotal(m);
  if (change > 0) {
    const back = Math.min(change, Math.max(0, recalled));
    m.trained += back;
    m.recruits += change - back;
  }
  else if (change < 0) {
    let cut = -change;
    if (atWar) {
      // The fighting takes from all three, recruits hardest.
      const weights = { pro: m.pro, trained: m.trained, recruits: m.recruits * 1.4 };
      const sum = weights.pro + weights.trained + weights.recruits;
      if (sum > 0) for (const k of ["pro", "trained", "recruits"] as const) m[k] -= Math.min(m[k], (weights[k] / sum) * cut);
      cut = menTotal(m) - troopsAfter;
    }
    for (const k of ["recruits", "trained", "pro"] as const) {
      if (cut <= 0) break;
      const take = Math.min(m[k], cut);
      m[k] -= take;
      cut -= take;
    }
  }
  // Tenths of thousands; a turn shorter than a week rounds by the dice, so a few hours' training is not lost (engine/turnTime.ts).
  const tenth = (v: number, key: string) => (dice && months > 0 && shortTurn(months / 12) ? roundTurn(v, months / 12, dice(key), 0.1) : round1(v));
  const out = { pro: tenth(Math.max(0, m.pro), "pro"), trained: round1(Math.max(0, m.trained)), recruits: tenth(Math.max(0, m.recruits), "recruits") };
  // Rounding stays in the trained, so the three add up to the soldiers.
  out.trained = round1(Math.max(0, troopsAfter - out.pro - out.recruits));
  return out;
}

/** Of the soldiers wounded, the share the army loses for good: most come back to their units, the badly wounded do not. */
export const WOUNDED_LOST = 1 / 3;

/** The soldiers a war took from an army for good, thousands: the killed, the taken prisoner and the badly wounded. */
export const lostForGood = (l: { killed: number; wounded: number; captured?: number }) => l.killed + (l.captured ?? 0) + l.wounded * WOUNDED_LOST;

/**
 * Cuts an army to `left` thousand soldiers. The reservists called up
 * (engine/mobilisation.ts) lose their share with the rest, so the peace sends
 * home only those still in it and not the standing army the war spared.
 * Mutates `e`.
 */
export function cutTroops(e: Economy, left: number): void {
  const called = e.called && e.troops > 0 ? (e.called * Math.max(0, left)) / e.troops : 0;
  e.troops = left;
  setCalled(e, called);
}

/**
 * Sets the soldiers a government called up (Economy.called) to `called` thousand, and the recruits drafted among them
 * (Economy.raised) in step: losses, cuts and desertions take both alike. Mutates `e`.
 */
export function setCalled(e: Pick<Economy, "called" | "raised">, called: number): void {
  const was = e.called ?? 0;
  const raised = e.raised && was > 0 ? Math.min(called, (e.raised * Math.max(0, called)) / was) : 0;
  if (called >= 0.1) e.called = Math.round(called * 10) / 10;
  else delete e.called;
  if (raised >= 0.1) e.raised = Math.round(raised * 10) / 10;
  else delete e.raised;
}

/**
 * Takes soldiers from a country's army – the war's dead and prisoners, an army
 * routed – and its men by training with them: the fighting takes from all
 * three, recruits hardest. Returns the soldiers taken. Mutates `state`.
 */
export function loseSoldiers(state: Pick<GameState, "countries" | "date"> & Partial<Pick<GameState, "player" | "politics">>, tag: string, n: number): number {
  const c = state.countries[tag];
  const e = c?.economy;
  if (!c || !e || !(n > 0) || e.troops <= 0) return 0;
  const taken = Math.min(e.troops, n);
  const left = Math.max(0, Math.round((e.troops - taken) * 10) / 10);
  const men = c.arsenal ? advanceMen(menOf(state, c), left, 0, yearOf(state.date), true) : undefined;
  const after = { ...e };
  cutTroops(after, left);
  c.economy = after;
  if (men && c.arsenal) c.arsenal = { ...c.arsenal, men };
  return e.troops - left;
}

/** Calls up recruits into a country's army: its troops rise by `n`, all of them recruits still in training. Returns the soldiers added. Mutates `state`. */
export function callUp(state: Pick<GameState, "countries" | "date"> & Partial<Pick<GameState, "player" | "politics">>, tag: string, n: number): number {
  const c = state.countries[tag];
  const e = c?.economy;
  if (!c || !e || !(n > 0)) return 0;
  const troops = Math.round((e.troops + n) * 10) / 10;
  const men = c.arsenal ? advanceMen(menOf(state, c), troops, 0, yearOf(state.date), true) : undefined;
  c.economy = { ...e, troops };
  if (men && c.arsenal) c.arsenal = { ...c.arsenal, men };
  return troops - e.troops;
}

/**
 * A count as the army's own books would give it rather than a round
 * estimate: what the engine keeps in thousands (rifles, soldiers) in single
 * units, and a round count of pieces with a small tail. The tail is fixed by
 * the game, the country, what is counted and the turn, so a turn reads the
 * same every time it is looked at; it moves the shown figure by well under a
 * per cent and changes nothing the engine counts.
 */
export function tally(n: number, game: string, turn: number, key: string, unit: "thousands" | "pieces" = "pieces"): number {
  if (!(n > 0)) return 0;
  const r = roll(game, turn, `tally:${key}`);
  if (unit === "thousands") return Math.max(1, Math.round(n * 1000 - 500 + r * 1000));
  const whole = Math.round(n);
  if (whole < 100 || whole % 10 !== 0) return whole;
  const spread = Math.max(1, Math.min(9, Math.round(whole * 0.002)));
  return whole + Math.round((r * 2 - 1) * spread);
}

/** Thousands of men in a division (or its equivalent in brigades), by era. */
export const divisionSize = (year: number) => (year < 1930 ? 18 : year < 1950 ? 15 : year < 1980 ? 13 : 10);

/** The share of an army's men in its fighting divisions; the rest serve behind them. */
const IN_DIVISIONS = 0.55;

/** About how many divisions so many thousand soldiers make, in a year. */
export const divisionsOf = (troops: number, year: number) => Math.round((troops * IN_DIVISIONS) / divisionSize(year));

/** The most divisions the game master may give an army: all its men in divisions. */
export const maxDivisions = (troops: number, year: number) => Math.max(1, Math.ceil(troops / divisionSize(year)));

export const FORMATION_KINDS = ["front", "army", "corps", "fleet", "air", "reserve"] as const;

/** The army's organisation, as the game master writes it. */
export const ArmyOrganisationSchema = z.object({
  formations: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(80),
        kind: z.enum(FORMATION_KINDS).catch("army").default("army"),
        divisions: z.number().finite().catch(0).default(0),
        commander: z.string().trim().max(80).catch("").default(""),
        character: z.string().trim().max(80).catch("").default(""),
        theatre: z.string().trim().max(80).catch("").default(""),
        provinces: z.array(z.string().trim()).max(40).catch([]).default([]),
        note: z.string().trim().max(240).catch("").default(""),
      }),
    )
    .max(16)
    .catch([])
    .default([]),
});

export type ArmyOrganisationReply = z.infer<typeof ArmyOrganisationSchema>;

/** Provinces the player's armies can stand in: its own land and what it holds or contests. */
/**
 * The provinces the player holds behind its lines: in its hands and fought over by no one else. A headquarters
 * stands only there – never in land the enemy took, however much the player calls it its own.
 */
export function heldGround(state: Pick<GameState, "regions" | "player">): Set<string> {
  const out = new Set<string>();
  for (const id of Object.keys(state.regions)) {
    const r = state.regions[id];
    if (r.controller === state.player && (!r.contested || r.contested === state.player)) out.add(id);
  }
  return out;
}

export function armyGround(state: Pick<GameState, "regions" | "player">): Set<string> {
  const out = new Set<string>();
  for (const id of Object.keys(state.regions)) {
    const r = state.regions[id];
    if (r.controller === state.player || r.contested === state.player || r.owner === state.player) out.add(id);
  }
  return out;
}

/**
 * A province id as the map writes it, for one the game master spelled nearly
 * right ("tr-aydn" for "tr-ayd-n"): the same letters, hyphens, underscores,
 * spaces and case aside, and only when a single province of the map matches.
 * Two or none, and the id is dropped (undefined).
 */
export function provinceResolver(regions: Pick<GameState, "regions">["regions"]): (id: string) => string | undefined {
  const squash = (id: string) => id.toLowerCase().replace(/[-_\s]/g, "");
  let near: Map<string, string | null> | undefined;
  return (id) => {
    if (regions[id]) return id;
    if (!near) {
      near = new Map();
      for (const known of Object.keys(regions)) {
        const key = squash(known);
        near.set(key, near.has(key) ? null : known);
      }
    }
    return near.get(squash(id)) ?? undefined;
  };
}

/**
 * The organisation checked against the state: only provinces the player
 * holds, owns or fights in (an id spelled nearly right read as the map's,
 * provinceResolver); whole divisions; no more divisions than its
 * soldiers can fill (scaled down together when the answer claims more);
 * fleets and air forces may have none. Named once each.
 */
export function sanitizeArmyOrganisation(state: Pick<GameState, "regions" | "player" | "countries" | "date" | "turn">, reply: ArmyOrganisationReply): ArmyOrganisation {
  const ground = armyGround(state);
  const resolve = provinceResolver(state.regions);
  const year = yearOf(state.date);
  const troops = state.countries[state.player]?.economy?.troops ?? 0;
  const seen = new Set<string>();
  let formations: Formation[] = [];
  for (const f of reply.formations) {
    const key = f.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const provinces = [...new Set(f.provinces.flatMap((raw) => {
      const id = resolve(raw);
      return id && ground.has(id) ? [id] : [];
    }))].slice(0, 24);
    // A commander the game master could not name ("Unknown", «не установлен») leaves the command vacant.
    const commander = f.commander && !placeholderName(f.commander) ? f.commander : undefined;
    const divisions = Math.max(0, Math.round(f.divisions));
    if (!divisions && f.kind !== "fleet" && f.kind !== "air") continue;
    formations.push({
      name: f.name,
      kind: f.kind,
      divisions,
      ...(commander ? { commander } : {}),
      ...(commander && f.character ? { character: f.character } : {}),
      ...(f.theatre ? { theatre: f.theatre } : {}),
      provinces,
      ...(f.note ? { note: f.note } : {}),
    });
  }
  const cap = maxDivisions(troops, year);
  const claimed = formations.reduce((sum, f) => sum + f.divisions, 0);
  if (claimed > cap) {
    const k = cap / claimed;
    formations = formations.map((f) => ({ ...f, divisions: Math.floor(f.divisions * k) })).filter((f) => f.divisions > 0 || f.kind === "fleet" || f.kind === "air");
  }
  return { date: state.date, turn: state.turn, formations };
}

/** The player's organisation, with the date and turn it was described at. */
export function setArmyOrganisation<T extends Pick<GameState, "countries" | "player" | "updatedAt">>(state: T, organisation: ArmyOrganisation, now = new Date()): T {
  const country = state.countries[state.player];
  if (!country?.arsenal) return state;
  return { ...state, countries: { ...state.countries, [state.player]: { ...country, arsenal: { ...country.arsenal, organisation } } }, updatedAt: now.toISOString() };
}

/** Every country with weapons gets its men by training, by the default split of its era and law. */
export function seedMen<T extends Pick<GameState, "countries" | "date"> & Partial<Pick<GameState, "player" | "politics">>>(state: T): T {
  const countries = { ...state.countries };
  let changed = false;
  for (const c of Object.values(state.countries)) {
    if (!c.arsenal || !c.economy || c.arsenal.men) continue;
    countries[c.tag] = { ...c, arsenal: { ...c.arsenal, men: menOf(state, c) } };
    changed = true;
  }
  return changed ? { ...state, countries } : state;
}
