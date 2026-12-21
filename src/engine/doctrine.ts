import type { MapRegion, Posture, Terrain } from "./types";

/**
 * How each era fights, for the fronts (engine/fronts.ts), the losses
 * (engine/warLosses.ts) and the formations' commanders (engine/formations.ts):
 * what a posture does to the pace and the edge, how the defence of the day
 * and a line that has stood for months punish an attack, and how much the
 * era's generals lean to the frontal assault.
 *
 * The defence's advantage (`defenceAdvantage`) is the core of the losses: an
 * attack that fails costs the attacker GRIND_ATTACKER × Δ and the defender
 * GRIND_DEFENDER / Δ of the fight's base, so the ratio of their losses is
 * about 2.9 × Δ². Δ is the era's (machine guns and wire in 1915–17, mines
 * and drones since 2015), times the line's entrenchment (the months it has
 * stood), the ground (mountains, forests, marshes, a river), less what the
 * attacker's guns (and gas, in 1915–18), tanks and aircraft take off it. A
 * failed assault on a line dug in for a year and a half in 1916 comes to
 * about 12–18 : 1; a breakthrough turns it round, the side in rout paying
 * in prisoners.
 */

/** Straight lines between the years. */
export function byYear(curve: [number, number][], year: number): number {
  if (year <= curve[0][0]) return curve[0][1];
  for (let i = 1; i < curve.length; i++) {
    const [y, v] = curve[i];
    if (year <= y) {
      const [y0, v0] = curve[i - 1];
      return v0 + ((v - v0) * (year - y0)) / (y - y0);
    }
  }
  return curve[curve.length - 1][1];
}

/** How far each posture carries an attack's pace, in the share of the pace the balance of strength allows. */
export const POSTURE_PACE: Record<Posture, number> = { withdraw: 0, hold: 0, probe: 0.4, offensive: 1, assault: 1.1 };
/** What each posture adds to the edge an attack is made with, in doublings: everything thrown in, or a few battalions feeling the line. */
export const POSTURE_EDGE: Record<Posture, number> = { withdraw: 0, hold: 0, probe: -0.2, offensive: 0, assault: 0.1 };
/** How hard a holder clears an enemy lodgement in its line, by its posture: a line held still counterattacks. */
export const COUNTER_PACE: Record<Posture, number> = { withdraw: 0, hold: 0.9, probe: 0.9, offensive: 1, assault: 1.1 };
/** Doublings of edge the guns gathered for an attack give it at full preparation. */
export const PREP_EDGE = 0.25;
/** How much of a turn's fight each posture puts in, against an offensive: a counterattack of a line held still is a local one. */
export const INTENSITY: Record<Posture, number> = { withdraw: 0.15, hold: 0.5, probe: 0.35, offensive: 1, assault: 1.6 };
/** An all-out assault costs the attacker more again: men thrown in waves, reserves spent. */
export const ASSAULT_COST = 1.25;
/** A botched attack: the guns not ready, the waves sent late, the reserves too far back. */
export const BOTCHED_COST = 1.4;
export const BOTCHED_PACE = 0.6;
/** An order carried out late: half the period fought at it. */
export const LATE_SHARE = 0.5;

/** The postures from weakest to strongest, for a posture one step down. */
export const POSTURE_RANK: Record<Posture, number> = { withdraw: 0, hold: 1, probe: 2, offensive: 3, assault: 4 };
export const attacking = (p: Posture | undefined) => p === "probe" || p === "offensive" || p === "assault";

/** A failed attack's cost to the attacker and to the defender, per unit of Δ; a successful one's once the defence breaks (engine/warLosses.ts). */
export const GRIND_ATTACKER = 2;
export const GRIND_DEFENDER = 0.7;
export const ROUT_ATTACKER = 0.4;
export const ROUT_DEFENDER = 2.5;
/** Losses a month where the front runs, in strength: LOSS_BASE × √(mine × theirs), the weaker counted at no less than a LOSS_RATIO-th of the stronger (engine/warLosses.ts). */
export const LOSS_BASE = 0.03;
export const LOSS_RATIO = 16;
/**
 * The share of its strength a line loses a month in an offensive that grinds (engine/warLosses.ts fightCost, no defence
 * broken): against `theirs`, attacking or holding against the defence's advantage Δ (`defenceAdvantage`).
 */
export function lineWear(mine: number, theirs: number, attacks: boolean, delta: number): number {
  if (mine <= 0) return 0;
  const r = Math.sqrt(Math.min(theirs / mine, LOSS_RATIO));
  return LOSS_BASE * r * INTENSITY.offensive * (attacks ? GRIND_ATTACKER * delta : GRIND_DEFENDER / delta);
}
/**
 * The share of its strength a line loses before it is spent and must be relieved: Pétain's noria at Verdun withdrew a
 * French division once its infantry casualties reached half – 42 of them by 1 May 1916 (en.wikipedia.org/wiki/
 * Battle_of_Verdun, oldid 1386968045).
 */
export const SPENT = 0.5;

/** The era's own defence against an attack on a line not yet dug in: machine guns and wire, then manoeuvre, then mines and drones. */
const ERA_DEFENCE: [number, number][] = [
  [1900, 1.1],
  [1914, 1.2],
  [1915, 1.35],
  [1917.5, 1.35],
  [1918.5, 1.15],
  [1930, 1.1],
  [1939, 1],
  [1946, 1],
  [1950, 1.05],
  [1952, 1.2],
  [1960, 1],
  [2010, 1],
  [2015, 1.1],
];
/** How much a line that has stood for months adds to it at most: trench systems in 1915–17 and in Korea, field works in 1939–45, minefields since 2015. */
const ERA_TRENCH: [number, number][] = [
  [1900, 0.5],
  [1914, 0.6],
  [1915, 0.85],
  [1918, 0.85],
  [1919, 0.6],
  [1939, 0.35],
  [1946, 0.35],
  [1950, 0.5],
  [1952, 0.7],
  [1960, 0.4],
  [2010, 0.4],
  [2015, 0.5],
];
/** Doublings of strength a line that has stood for months adds to what an attack needs to gain ground (engine/fronts.ts), at most. */
const ERA_DIG: [number, number][] = [
  [1900, 0.25],
  [1914.5, 0.4],
  [1915, 0.9],
  [1917.5, 0.9],
  [1918.5, 0.5],
  [1919, 0.3],
  [1939, 0.2],
  [1946, 0.2],
  [1951, 0.35],
  [1953, 0.35],
  [1960, 0.2],
  [2010, 0.2],
  [2015, 0.3],
];
/**
 * A line digs in in two parts. Its field trench within a day: the German armies that turned on the Aisne on 13 September
 * 1914 had dug in north of the river by the 14th, and the Allies met trench lines, not rearguards
 * (en.wikipedia.org/wiki/Race_to_the_Sea, oldid 1385633403). Its trench system – depth, wire, dugouts – over months, a
 * bound the same for every army: the Westheer's field fortifications begun that autumn were not complete until the autumn
 * of 1915 (ibid.); the Red Army dug its belts at Kursk from April to early July 1943; Russia's Surovikin line went up from
 * October 2022 to the spring of 2023. A system at 1 – e^(−months/3) is two-thirds dug after three months and nearly whole
 * in a year. How much a dug line weighs is the era's (ERA_DIG), not this.
 */
const HASTY_MONTHS = 1 / 30.4;
const DIG_MONTHS = 3;
/**
 * The field trench's part of what digging in adds. Dupuy found the defence worth from about 1.3 times the attacker's
 * strength to more than 3 with the time to prepare, and the US Army's planning ratios ask 2.5 to 1 against a hasty
 * defence and 3 to 1 against a prepared or fortified one (dupuyinstitute.org/tag/defensive-posture): a hasty line has
 * log(2.5/1.3) / log(3/1.3) ≈ 0.78 of what preparation adds.
 */
const HASTY = Math.log(2.5 / 1.3) / Math.log(3 / 1.3);
/** The most months a line's age counts. */
export const MAX_DUG = 36;

/** How far a line `dug` months old has its trench system – depth, wire, dugouts – 0–1. */
export const deepIn = (dug: number | undefined) => 1 - Math.exp(-Math.max(0, dug ?? 0) / DIG_MONTHS);
/** How far a line `dug` months old has dug in, 0–1: its field trench within a day, its trench system over months. */
export const dugIn = (dug: number | undefined) => HASTY * (1 - Math.exp(-Math.max(0, dug ?? 0) / HASTY_MONTHS)) + (1 - HASTY) * deepIn(dug);
/**
 * The share of a country's soldiers in its field armies at the fronts; the rest serve in the depots, schools, services and
 * lines of communication and in the garrisons at home and overseas, and its guns, tanks and aircraft go to the front
 * (engine/fronts.ts powerOf). France formed five field armies of about 2,000,000 men in August 1914 of the 3,780,000 it
 * mobilised (en.wikipedia.org/wiki/Battle_of_the_Frontiers, oldid 1375346978; fr.wikipedia.org/wiki/
 * Mobilisation_française_de_1914, oldid 239823729). In May 1940 it deployed 2,240,000 combatants in 94 divisions from
 * Switzerland to the sea (en.wikipedia.org/wiki/French_Army, oldid 1389214402) of some 3,970,000 under arms: 2,274,000
 * with the armies, 300,000 in training, 650,000 in the services and 150,000 in other posts at home
 * (fr.wikipedia.org/wiki/Mobilisation_française_de_1939, oldid 241548764) and 600,000 in the colonies (/French_Army).
 * Before 1914 and after 1940 the nearer figure holds, for want of a source [held].
 */
const FIELD: [number, number][] = [
  [1914, 2_000 / 3_780],
  [1940, 2_240 / 3_970],
];
/** The share of a country's soldiers at the fronts in a year (FIELD). */
export const fieldShare = (year: number) => byYear(FIELD, year);
/** The doublings a line's age adds to what an attack needs there. */
export const digEdge = (dug: number | undefined, year: number) => byYear(ERA_DIG, year) * dugIn(dug);
/**
 * What a fortified line built whole weighs (engine/scenarios/forts.ts), in doublings of what an attack needs and in the
 * defence's advantage: as much as a trench system at its deepest in 1915–17 (the peaks of ERA_DIG and ERA_TRENCH),
 * whatever the era – concrete and steel kept their worth when field works lost theirs: the Maginot Line's main works were
 * "still mostly intact" at the armistice of June 1940 (en.wikipedia.org/wiki/Maginot_Line, oldid 1388039668).
 */
const FORT_DIG = Math.max(...ERA_DIG.map(([, v]) => v));
const FORT_TRENCH = Math.max(...ERA_TRENCH.map(([, v]) => v));
/** The doublings a line's age, or the fortified line its holder built there (`fort`, 0–1), add to what an attack needs: the more of the two. */
export const lineEdge = (dug: number | undefined, year: number, fort = 0) => Math.max(digEdge(dug, year), FORT_DIG * fort);
/**
 * How full a garrison holds a fortified line built `fort` of the way, against `fill`, how full it would hold an open one
 * (engine/fronts.ts fillAt): a line built whole holds at half the soldiers [est.] – and with none it holds nothing: the
 * Bar Lev Line's 441 soldiers in 16 forts on 150 km of the canal were overrun in under two hours on 6 October 1973
 * (en.wikipedia.org/wiki/Bar_Lev_Line, oldid 1381270804).
 */
export const fortFill = (fill: number, fort: number) => Math.min(1, fill * (1 + fort));
/**
 * How far a trench system stops the waves behind an attack from feeding it (engine/fronts.ts `sustained`): in full in the
 * trench era, when the dig weighed most (ERA_DIG's peak) and the waves piled up before the wire; as far as the era's dig
 * weighs against that after it – in May 1940 the panzer and motorised divisions behind the Meuse crossings poured through.
 */
export const wireOf = (year: number) => byYear(ERA_DIG, year) / Math.max(...ERA_DIG.map(([, v]) => v));

/** How the ground covers a defender: open plains least, mountains most. */
const COVER: Record<Terrain, number> = { plains: 1, desert: 0.95, hills: 1.1, forest: 1.1, tundra: 1, wetlands: 1.12, jungle: 1.15, mountains: 1.25 };

/** Gas in the attacker's preparation, 1915–18. */
const gasOf = (year: number) => (year >= 1915.3 && year < 1919 ? 0.1 : 0);

/** What an attack meets at a province: the age of the line, the ground, the attacker's guns, tanks and aircraft, the defender's drones. */
export interface DefenceTerms {
  year: number;
  dug?: number;
  region?: Pick<MapRegion, "terrain" | "rv">;
  /** The attacker's guns gathered, 0–1. */
  prep?: number;
  /** The attacker's edge in armour and in the air over the defender (engine/fronts.ts mobilityEdge), 0–1 each. */
  armour?: number;
  air?: number;
  /** The defender's drones per thousand soldiers (engine/fronts.ts SideManoeuvre). */
  drones?: number;
  /** The fortified line the defender built and holds there, 0–1 (engine/scenarios/forts.ts). */
  fort?: number;
}

/** The defence's advantage Δ at a fight (0.7–3): what a failed attack's losses are weighed by. */
export function defenceAdvantage(t: DefenceTerms): number {
  const era = byYear(ERA_DEFENCE, t.year);
  const trench = 1 + Math.max(byYear(ERA_TRENCH, t.year) * dugIn(t.dug), FORT_TRENCH * (t.fort ?? 0));
  const cover = (t.region ? (COVER[t.region.terrain] ?? 1) : 1) * (t.region?.rv?.length ? 1.08 : 1);
  const guns = 1 - Math.min(0.6, (0.35 + gasOf(t.year)) * Math.min(1, Math.max(0, t.prep ?? 0)));
  const tanks = 1 - 0.3 * Math.min(1, Math.max(0, t.armour ?? 0));
  const air = 1 - 0.15 * Math.min(1, Math.max(0, t.air ?? 0));
  const drones = 1 + Math.min(0.25, 0.2 * Math.max(0, t.drones ?? 0));
  return Math.min(3, Math.max(0.7, era * trench * cover * guns * tanks * air * drones));
}

/**
 * The doctrine of the day: how readily its generals throw everything at a
 * line. The offensive à outrance of 1914–17, the human waves of Korea's
 * second year and the assault detachments of 2022–24 lean to the assault; the
 * armies of the Cold War and after to sparing their men. 1914 the most: every
 * French army attacked in the Battle of the Frontiers – Lorraine, the Ardennes,
 * the Sambre – whatever the odds, and France lost 206,515 men in August and
 * 213,445 in September (the French official history, as cited in
 * en.wikipedia.org/wiki/Battle_of_the_Frontiers); at 0.5 the engine's French
 * commanders mostly held and France lost 32,000 by 30 August, at 0.85 66,000,
 * and no more at 1.2 (a probe of weekly turns, seed stats-1914-0).
 */
const ERA_ASSAULT: [number, number][] = [
  [1900, 0.4],
  [1913, 0.5],
  [1914, 0.85],
  [1915, 0.5],
  [1917, 0.5],
  [1918.5, 0.2],
  [1939, 0.1],
  [1946, 0.1],
  [1950, 0.25],
  [1953, 0.25],
  [1960, 0],
  [2013, 0],
  [2015, 0.2],
];
export const assaultBias = (year: number) => byYear(ERA_ASSAULT, year);

/**
 * The edge, in doublings, below which the general staff of the day still
 * calls an attack: in 1915–17 even against the odds, in later wars only with
 * the odds in hand. Pressing (`press`) it attacks wherever it is no worse than
 * this; holding, only where the odds are overwhelming. The First World War's
 * are set with the enemy's command weighed (engine/command.ts): the British
 * and French sectors of the Somme stood at about one doubling against them,
 * the German army's edge of a fifth (Dupuy) a quarter of it, and the offensive
 * of 1 July 1916 went in all the same.
 */
const ERA_ATTACK_AT: [number, number][] = [
  [1900, -0.75],
  [1915, -1.05],
  [1917.5, -1.05],
  [1918.5, -0.3],
  [1939, -0.2],
  [1946, -0.2],
  [1950, -0.3],
  [1953, -0.3],
  [1960, -0.1],
  [2013, -0.1],
  [2015, -0.25],
];
export const attackThreshold = (year: number, press: boolean) => (press ? byYear(ERA_ATTACK_AT, year) : 0.5);

/** The era's artillery on a quiet line: shelling, raids and snipers, against a line of 1915–17. */
const ERA_QUIET: [number, number][] = [
  [1900, 0.7],
  [1915, 1],
  [1918, 1],
  [1919, 0.7],
  [1939, 0.6],
  [1946, 0.6],
  [1950, 0.8],
  [1953, 0.8],
  [1960, 0.5],
  [2010, 0.5],
  [2015, 0.9],
];
export const quietFire = (year: number) => byYear(ERA_QUIET, year);

/**
 * Economy of force (PM's rule of 4 December 2026): a state nobody orders that is much stronger than the enemy it faces sends
 * that enemy's strength times this, by combatParts' strength rather than men, and holds the rest against its other threats.
 * Its sources:
 * - The Winter War: the Soviet Union went in with 450,000 men against some 300,000 Finns (en.wikipedia.org/wiki/Winter_War),
 *   679 against 348 in combatParts' strength (1.51 a thousand for the Red Army of 1939, 1.12 for Finland's men and 12 for its
 *   heavy weapons): 1.95.
 * - Russia on 24 February 2022: 120 battalion tactical groups of the 168 it said it could field, up to 190,000 men (CRS
 *   R47068): 0.67 of Ukraine's strength by its men alone, 2.5 by its share of the battalions (that share of 1,481 against
 *   418), the truth between.
 * Checks: Iraq 2003, 423,998 Americans and 42,987 allies (Moseley, "Operation Iraqi Freedom – By the Numbers", 30 April
 * 2003) against an army of 430,000, 1,090 against 589: 1.85. Afghanistan 1979 is the 40th Army's garrison, not a front.
 */
export const COMMIT_RATIO = 2;
