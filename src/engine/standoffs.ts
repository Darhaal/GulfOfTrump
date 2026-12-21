import { byEra } from "./era";
import { deterrenceOf } from "./space";
import { neutralsNow } from "./neutrality";
import { homeFront, type HomeFront } from "./politics";
import { bindsAgainst, bondsOf, greatPowers, isMilitary, isPact, landHolders, powers, tieOf, type Bonds } from "./relations";
import { garrisonShare, liveGarrisons } from "./garrisons";
import { attackMeans, commitment, LIMITED, readState, willToFight, type Reading } from "./warMeans";
import type { Because, GameState, Plan, PlanEnd, PlanStage, ScenarioId } from "./types";
import { clamp } from "./num";

/**
 * Crises between states (standoffs): one explicit chain from an incident to
 * an outcome. A crisis is a war plan (engine/intentions.ts) and climbs its
 * ladder – an incident, escalation (threats and demands), preparation
 * (mobilisation), a decision at the brink, and the outcome: war, or a crisis
 * that fades. Nothing is kept beside the plan: this module reads what each
 * step stands on off the state of the world.
 *
 * - The balance: the planner and the partners it counts on, and the patrons
 *   who back it, against the target and everyone who would stand by it –
 *   its allies, its guardians, those who sanction the planner, its close
 *   friends – each weighed by its strength, its commitment and its will (how
 *   far it looks abroad, its trouble at home).
 * - The brakes: a deterrent ally, a mediator (a great power or a bloc's
 *   leader both sides trust, or a neutral's good offices), talks under way, the planner's trade at stake,
 *   its trouble at home (engine/politics.ts homeFront), economic pain.
 * - The spurs: a patron's backing, an autocracy's temptation to look for a
 *   quarrel abroad when things go badly at home, a target in turmoil.
 *
 * The same reading gives the odds of each step (engine/intentions.ts), the
 * reasons the news gives (`Because`), the game master's line and the panel.
 */


/** How readily governments crossed the brink in each era, once mobilised: the decision to strike. */
export const ERA_BRINK: Record<ScenarioId, number> = { "1914": 1.3, "1933": 1.3, "1939": 1.4, "1950": 1, "1957": 0.95, "1964": 0.9, "1973": 0.9, "1979": 0.9, "1991": 0.9, "1999": 0.85, "2014": 0.85, "2022": 0.85 };

/** Blocs this big (the OSCE, the Council of Europe) are too loose for their strongest member to speak for them. */
const CLOSE_BLOC = 32;
/** Trust each side needs to have in a mediator, as the mediator's own ties put it (a bloc's leader counts its bloc, a neutral its good offices): no distrust either way. */
const MEDIATOR_TRUST = 0;
/** The goodwill a neutral's standing adds: it stands by no one by its very law. */
const NEUTRAL_GOODWILL = 20;
/** The least weight a neutral brings to talks, whatever its size: the honest broker's place (Geneva, Vienna, Helsinki, Stockholm). */
const NEUTRAL_WEIGHT = 0.5;
/** The trust a great power needs with one side at least (its own or that side's in it) to be asked to mediate. */
const MEDIATOR_FRIEND = 15;
/** What each tie between a mediator and the two sides (its own or theirs to it) adds to its goodwill. */
const KNOWN = 5;

/** What the world looks like to a crisis, indexed once for a pass over many plans. */
export interface Lens {
  state: GameState;
  power: Map<string, number>;
  bonds: Bonds;
  great: Set<string>;
  /** Guardians of each country: guardian → the weight of its word. */
  guards: Map<string, Map<string, number>>;
  /** Who sanctions each country. */
  sanctioners: Map<string, Set<string>>;
  /** Who sends each victim of an aggression arms against its attacker: "victim|attacker" → givers (engine/aggression.ts). */
  aid: Map<string, Set<string>>;
  /** Close friends of each country: friend → trust (40 or more). */
  friends: Map<string, Map<string, number>>;
  homes: Map<string, HomeFront>;
  wills: Map<string, number>;
  standoffs: Map<string, Standoff>;
  /** The states that own land and the war reading, made when an armed holder's front is first weighed (armedFront). */
  owners?: Set<string>;
  reading?: Reading;
}

/**
 * An insurgent's offensive against its own government is won on local superiority, not on the state's whole strength:
 * HTS struck Aleppo in November 2024 where the regime's units were thin and hollow, with a tenth of its army (PM's
 * decision of 28 November). For a planner that holds land without owning any (relations.ts armedHolders) against the
 * owner of land it holds: the share of the owner's army that faces its front – the owner's provinces it holds or
 * contests and the next one it strikes, out of all the owner's provinces – and each side's army by its will to fight
 * (engine/warMeans.ts commitment) – and the foreign garrisons standing on the owner's land (engine/garrisons.ts), each by
 * the same share: ISAF's 38,000 stood against the Taliban in 2014. Null for anyone else: a state, or an insurgent against
 * a state whose land it does not hold, meets the whole army.
 */
function armedFront(lens: Lens, by: string, target: string): { share: number; ours: number; theirs: number; stationed: number } | null {
  const { state } = lens;
  lens.owners ??= landHolders(state);
  if (lens.owners.has(by) || !lens.owners.has(target)) return null;
  let owned = 0;
  let front = 0;
  for (const r of Object.values(state.regions)) {
    if (r.owner !== target) continue;
    owned += 1;
    if (r.controller === by || r.contested === by) front += 1;
  }
  if (!front) return null;
  lens.reading ??= readState(state);
  const will = (tag: string) => commitment(willToFight(state, tag, undefined, lens.reading));
  const share = Math.min(1, (front + 1) / owned);
  const stationed = liveGarrisons(state)
    .filter((g) => g.in === target && g.by !== by)
    .reduce((s, g) => s + (lens.power.get(g.by) ?? 0) * garrisonShare(state, g), 0);
  return { share, ours: will(by), theirs: will(target), stationed: stationed * share };
}

export function lensOf(state: GameState, power: Map<string, number> = powers(state)): Lens {
  const guards = new Map<string, Map<string, number>>();
  const friends = new Map<string, Map<string, number>>();
  const put = (map: Map<string, Map<string, number>>, key: string, who: string, v: number) => {
    let row = map.get(key);
    if (!row) map.set(key, (row = new Map()));
    row.set(who, Math.max(v, row.get(who) ?? 0));
  };
  for (const c of Object.values(state.countries)) {
    for (const a of c.course?.aims ?? []) if (a.kind === "protect" && a.target) put(guards, a.target, c.tag, a.weight);
    for (const [other, t] of Object.entries(c.course?.ties ?? {})) if (t.trust >= 40) put(friends, other, c.tag, t.trust);
  }
  const sanctioners = new Map<string, Set<string>>();
  for (const s of state.sanctions ?? []) {
    // Sectoral measures (finance, arms, technology) are no side taken in a quarrel: the 2014 measures on Russia left
    // its trade with the sanctioners standing (Sanction.scope); arms sent to its victim count as aid below.
    if (s.scope === "sectoral") continue;
    let set = sanctioners.get(s.against);
    if (!set) sanctioners.set(s.against, (set = new Set()));
    set.add(s.by);
  }
  // Those who send a country aid against an enemy (engine/aid.ts).
  const aid = new Map<string, Set<string>>();
  for (const a of state.aid ?? []) {
    const key = `${a.to}|${a.against}`;
    aid.set(key, new Set([...(aid.get(key) ?? []), a.by]));
  }
  return { state, power, bonds: bondsOf(state), great: greatPowers(power), guards, sanctioners, aid, friends, homes: new Map(), wills: new Map(), standoffs: new Map() };
}

const NONE = new Set<string>();
const alliesIn = (lens: Lens, tag: string) => lens.bonds.allies.get(tag) ?? NONE;
const enemiesIn = (lens: Lens, tag: string) => lens.bonds.enemies.get(tag) ?? NONE;

/** A government's trouble at home, read once. */
export function homeIn(lens: Lens, tag: string): HomeFront {
  let h = lens.homes.get(tag);
  if (!h) lens.homes.set(tag, (h = homeFront(lens.state, tag)));
  return h;
}

/**
 * A government's will to stand by others abroad, 0.2–1: how far it looks
 * abroad (support, stability, crises and war-weariness, engine/relations.ts
 * reachOf) and its trouble at home. The player's government is the player's
 * to steer.
 */
export function willIn(lens: Lens, tag: string): number {
  let w = lens.wills.get(tag);
  if (w === undefined) {
    const c = lens.state.countries[tag];
    if (!c) w = 0;
    else if (tag === lens.state.player) w = 1;
    else w = clamp((c.course ? clamp(c.course.reach / 50, 0.2, 1) : 1) * (1 - 0.5 * homeIn(lens, tag).trouble), 0.2, 1);
    lens.wills.set(tag, w);
  }
  return w;
}

/** One government that would stand by a country: its weight is its strength × commitment × will. */
export interface Supporter {
  tag: string;
  commit: number;
  weight: number;
}

/**
 * The wars a country fights in which none of `sides` takes part, truces
 * aside: its army is shared with them (Israel, at war with Egypt in a 1964
 * game, weighs a war on Syria with half of its strength).
 */
export function warsElsewhere(state: Pick<GameState, "wars">, tag: string, sides: readonly string[]): number {
  const fights = (w: GameState["wars"][number], x: string) => w.attackers.includes(x) || w.defenders.includes(x);
  return state.wars.filter((w) => !w.truce && fights(w, tag) && !sides.some((x) => fights(w, x))).length;
}

/**
 * Those who would stand by a country against an enemy, the firmest first:
 * its military allies (fully), its guardians (by the weight of their word),
 * those who send it aid against that enemy (engine/aid.ts), those
 * who sanction the enemy and its close friends (a little). A government
 * allied to the enemy stays out; one bound to it by a pact counts half. A
 * treaty or a word aimed at other powers alone binds no one against this
 * enemy (Alliance.aimedAt, Aim.against), and a supporter already fighting a
 * war elsewhere spares it only part of its strength, as a planner does
 * (Russia, at war with Ukraine, shielded Armenia from Azerbaijan no longer).
 * `priced`: as a war with the enemy would leave them – a pact with the enemy
 * holds no one back any more (the Treaty of London of 1839 bound Britain and
 * Russia to Germany until Germany's war with Russia ended it).
 */
export function supportersOf(lens: Lens, tag: string, enemy: string, skip: readonly string[] = [], priced = false): Supporter[] {
  const { state, power } = lens;
  const arming = lens.aid.get(`${tag}|${enemy}`);
  const candidates = new Set<string>([...alliesIn(lens, tag), ...(lens.guards.get(tag)?.keys() ?? []), ...(arming ?? []), ...(lens.sanctioners.get(enemy) ?? []), ...(lens.friends.get(tag)?.keys() ?? [])]);
  const out: Supporter[] = [];
  for (const g of [...candidates].sort()) {
    if (g === tag || g === enemy || skip.includes(g) || !power.has(g) || !state.countries[g]) continue;
    if (alliesIn(lens, g).has(enemy) || enemiesIn(lens, g).has(tag)) continue;
    const bond = bindsAgainst(state, g, tag, [enemy]);
    let commit = alliesIn(lens, tag).has(g) && bond?.bloc ? 1 : 0;
    // A guardian has given its word: as binding as a treaty once it weighs 40 or more.
    const word = bond?.word ? (lens.guards.get(tag)?.get(g) ?? 0) : 0;
    if (word > 0) commit = Math.max(commit, clamp(0.6 + word / 100, 0, 1));
    if (arming?.has(g)) commit = Math.max(commit, 0.4);
    if (lens.sanctioners.get(enemy)?.has(g)) commit = Math.max(commit, 0.3);
    if (lens.friends.get(tag)?.has(g)) commit = Math.max(commit, 0.2);
    if (commit <= 0) continue;
    if (!priced && lens.bonds.pacts.get(g)?.has(enemy)) commit *= 0.5;
    out.push({ tag: g, commit, weight: ((power.get(g) ?? 0) * commit * willIn(lens, g)) / (1 + warsElsewhere(state, g, [tag, enemy])) });
  }
  return out.sort((a, b) => b.weight - a.weight || a.tag.localeCompare(b.tag));
}

/** The weight of everyone who stands by a country against an enemy. */
export const backingOf = (lens: Lens, tag: string, enemy: string, skip: readonly string[] = []) => supportersOf(lens, tag, enemy, skip).reduce((s, x) => s + x.weight, 0);

/**
 * The government best placed to mediate between two others, if any: a great
 * power, the leader of a bloc both belong to – its strongest member but the
 * two, so Thailand, whose foreign minister Thanat Khoman hosted the Bangkok
 * talks of May–June 1966 that ended Indonesia's Confrontation of Malaysia,
 * where Indonesia was the strongest – or a neutral state, that
 * distrusts neither side and neither side distrusts – a great power a friend
 * of one side at least – that stands by neither of them, fights neither and
 * plans against neither. A great power or a
 * neutral mediates only where it keeps an eye on a side or a side on it (a
 * tie either way: engine/relations.ts keeps the salient ones) or where it is
 * allied to both; one far away has no business there. Its strength grows
 * with its weight against theirs (a neutral's good offices count for more
 * than its size), the goodwill, the ties between it and the sides, and its
 * will. Never the player's government, whose mediation
 * is its own orders.
 */
export function mediatorOf(lens: Lens, a: string, b: string): { tag: string; strength: number } | null {
  const { state, power } = lens;
  const leaders = new Set<string>();
  for (const bloc of state.alliances) {
    if (bloc.members.length > CLOSE_BLOC || !bloc.members.includes(a) || !bloc.members.includes(b)) continue;
    if (!(isMilitary(bloc) || isPact(bloc) || bloc.kind === "organization")) continue;
    const lead = bloc.members.filter((m) => m !== a && m !== b && power.has(m)).sort((x, y) => (power.get(y) ?? 0) - (power.get(x) ?? 0) || x.localeCompare(y))[0];
    if (lead) leaders.add(lead);
  }
  const neutrals = new Set(neutralsNow(state));
  let best: { tag: string; strength: number } | null = null;
  for (const m of [...new Set([...lens.great, ...leaders, ...neutrals])].sort()) {
    if (m === a || m === b || m === state.player || !state.countries[m]) continue;
    const enemies = enemiesIn(lens, m);
    if (enemies.has(a) || enemies.has(b)) continue;
    const allies = alliesIn(lens, m);
    const leader = leaders.has(m);
    // A power allied to one side only, or guarding it, is that side's backer, not a broker.
    if (allies.has(a) !== allies.has(b) || lens.guards.get(a)?.has(m) || lens.guards.get(b)?.has(m)) continue;
    if ((state.plans ?? []).some((p) => !p.end && p.kind === "war" && p.by === m && (p.target === a || p.target === b))) continue;
    if ((state.countries[m].course?.hawk ?? 50) >= 70) continue;
    // Where it keeps an eye on a side or a side on it: the ties engine/relations.ts keeps, the salient ones.
    const known = [state.countries[m].course?.ties[a], state.countries[m].course?.ties[b], state.countries[a]?.course?.ties[m], state.countries[b]?.course?.ties[m]].filter(Boolean).length;
    if (!leader && !known && !(allies.has(a) && allies.has(b))) continue;
    const neutral = neutrals.has(m) && !leader;
    // Trust both ways: its own in each side and each side's in it. A great power is a friend of one side at least
    // and distrusted by neither (Moscow between India and Pakistan at Tashkent, Washington at Camp David).
    const trusts = [tieOf(state, m, a).trust, tieOf(state, m, b).trust, tieOf(state, a, m).trust, tieOf(state, b, m).trust];
    if (!leader && !neutral && Math.max(...trusts) < MEDIATOR_FRIEND) continue;
    const goodwill = Math.min(...trusts) + (leader ? 25 : neutral ? NEUTRAL_GOODWILL : 0);
    if (goodwill < MEDIATOR_TRUST) continue;
    const weight = clamp(((power.get(m) ?? 0) / Math.max(0.01, power.get(a) ?? 0, power.get(b) ?? 0)) * 0.5, neutral ? NEUTRAL_WEIGHT : 0.2, 1);
    // Every tie between it and the sides makes it the readier broker: it knows them, they know it.
    const strength = clamp(weight * clamp((goodwill + 20 + KNOWN * known) / 60, 0, 1.2) * willIn(lens, m), 0, 1);
    if (strength >= 0.1 && (!best || strength > best.strength)) best = { tag: m, strength };
  }
  return best && { tag: best.tag, strength: Math.round(best.strength * 100) / 100 };
}

/** What a crisis stands on, read off the world. */
export interface Standoff {
  /** The planner's side (with its partners and patrons, its strength cut by distance) against the target's (with its backers). */
  ratio: number;
  /** The same without anyone's backers or patrons: above 0.7 the target alone could not hold, and what stops the planner is the target's friends. */
  alone: number;
  /** Those who would stand by the target, the firmest first. */
  backers: Supporter[];
  /** Those who would stand by the planner, beyond the partners it counts on. */
  patrons: Supporter[];
  mediator: { tag: string; strength: number } | null;
  /** The planner's exports at stake, 0–1: to the target and its firmest backers. */
  trade: number;
  /** The planner's standing at home. */
  home: HomeFront;
  /** The target's trouble at home, 0–1: a state in turmoil tempts. */
  turmoil: number;
  /** Talks between the two are under way. */
  talks: boolean;
}

/** What a war plan's crisis stands on; read once per plan and partners within a lens. */
export function standoffOf(lens: Lens, p: Pick<Plan, "by" | "target" | "partners">): Standoff {
  const target = p.target ?? "";
  const partners = p.partners ?? [];
  const key = `${p.by}|${target}|${partners.join(",")}`;
  const cached = lens.standoffs.get(key);
  if (cached) return cached;
  const { state, power } = lens;
  const strength = (tag: string) => power.get(tag) ?? 0;
  const near = Math.max(0.3, tieOf(state, p.by, target).near / 100);
  const backers = supportersOf(lens, target, p.by, partners);
  const patrons = patronsOf(lens, p, backers);
  // What the planner and its partners have free for it: an army already fighting a war elsewhere is shared with it.
  const free = (tag: string) => strength(tag) / (1 + warsElsewhere(state, tag, [target]));
  // An insurgent against its own government meets the army facing its front, each side by its will, and the foreign
  // garrisons standing there (armedFront).
  const front = armedFront(lens, p.by, target);
  const facing = front ? strength(target) * front.share * front.theirs + front.stationed : strength(target);
  const own = free(p.by) * (front?.ours ?? 1) + partners.reduce((s, x) => s + free(x), 0);
  // On such a front a patron from afar adds to the army that holds it – its weight in proportion to the front, at most as
  // much again as that army – and never stands in its place: Russia's air war of 2015–16 carried a regime army that held
  // its ground, and neither Russia nor Iran held Aleppo when the regime's units ran in November 2024.
  const help = (weights: readonly Supporter[], k: number, army: number) => {
    const sum = k * weights.reduce((s, x) => s + x.weight, 0);
    return front ? Math.min(army, sum * front.share) : sum;
  };
  const mine = own + help(patrons, 0.3, own);
  const theirs = facing + help(backers, 0.7, facing);
  const trade = Math.min(1, ((tieOf(state, p.by, target).trade ?? 0) + backers.slice(0, 3).reduce((s, x) => s + (tieOf(state, p.by, x.tag).trade ?? 0) * x.commit, 0)) / 100);
  const talks = (state.plans ?? []).some((x) => !x.end && x.kind === "talks" && ((x.by === p.by && x.target === target) || (x.by === target && x.target === p.by)));
  const out: Standoff = {
    // The floor keeps a vanishing target from making any plan a sure thing; an insurgent's front is weighed at its own small scale.
    ratio: (mine * near) / Math.max(front ? 1e-4 : 0.01, theirs),
    alone: (own * near) / Math.max(front ? 1e-4 : 0.01, facing),
    backers,
    patrons,
    mediator: mediatorOf(lens, p.by, target),
    trade,
    home: homeIn(lens, p.by),
    turmoil: target ? homeIn(lens, target).trouble : 0,
    talks,
  };
  lens.standoffs.set(key, out);
  return out;
}

/** The closeness below which countries share no land or sea neighbourhood: about 2,700 km between where their people live by closeness's formula (relations.ts). */
export const REACH_NEAR = 30;

/**
 * Those who would stand by a planner against its target beyond the partners it counts on. A patron emboldens an attack
 * only on a country it has a quarrel with itself (it sanctions it, the tension runs high or the trust low, as for the
 * partners a plan counts on): an ally's word to defend is no promise to back aggression – Russia's place in the CSTO made
 * Armenia, a tenth of Azerbaijan's strength with Turkey behind it, the stronger side. Nor one that cannot reach the
 * target: across the sea without the ships to carry an army there (warMeans.ts attackMeans, below LIMITED), and beyond
 * the target's neighbourhood (REACH_NEAR) unless a great power with them – the rule by which only a power within reach
 * answers an incident with war (incidents.ts, PM's rule of 17 November). West Germany and Italy, sanctioning Indonesia,
 * made Malaysia, half of Indonesia's strength, the stronger side for an attack on it in a historical run of 1964 (March
 * 1975).
 */
function patronsOf(lens: Lens, p: Pick<Plan, "by" | "target" | "partners">, backers: readonly Supporter[]): Supporter[] {
  const target = p.target ?? "";
  const quarrel = (g: string) => lens.sanctioners.get(target)?.has(g) || tieOf(lens.state, g, target).tension >= 30 || tieOf(lens.state, g, target).trust <= -20;
  // The closeness a course measured (relations.ts keeps the salient ties, neighbours among them); none measured, none near.
  const near = (g: string) => lens.state.countries[g]?.course?.ties[target]?.near ?? 0;
  const reaches = (g: string) => (near(g) >= REACH_NEAR || lens.great.has(g)) && attackMeans(lens.state, g, target).reach >= LIMITED;
  return supportersOf(lens, p.by, target, [...(p.partners ?? []), ...backers.map((x) => x.tag)]).filter((x) => quarrel(x.tag) && reaches(x.tag));
}

/**
 * A war plan's balance as its fade weighs it against the one it entered play with (Plan.entered, the PM's rules on H2):
 * the standoff's ratio with three differences. A war the planner's side fights against the target's side as it stood
 * then (`expected`: the target and those who stood by it) is the war the plan counted on and costs it nothing. A war
 * elsewhere draws the strength of each on the planner's side by its size, not an equal share: the enemy's power there,
 * shared with those who fight beside it, against the target's side here – Germany beside Austria-Hungary on Serbia gives
 * up a slice, not half. `priced`, the entry's own reading: the target's side counts at the commitment the expected war
 * would give it (supportersOf `priced`). Those who stood by either side later count, as in the standoff.
 */
export function enteredBalance(lens: Lens, p: Pick<Plan, "by" | "target" | "partners">, expected: readonly string[], priced = false): number {
  const { state, power } = lens;
  const target = p.target ?? "";
  const strength = (tag: string) => power.get(tag) ?? 0;
  const total = (tags: readonly string[]) => tags.reduce((s, x) => s + strength(x), 0);
  const near = Math.max(0.3, tieOf(state, p.by, target).near / 100);
  const backers = supportersOf(lens, target, p.by, p.partners ?? [], priced);
  const patrons = patronsOf(lens, p, backers);
  const theirs = strength(target) + 0.7 * backers.reduce((s, x) => s + x.weight, 0);
  const side = [p.by, ...(p.partners ?? [])];
  const counted = [target, ...expected];
  // A partner pledged to join a war its ally's plan began (Plan.pledge) stands in it for the pricing, on the attackers' side:
  // the coalition its plan named, counted once.
  const pledged = (w: GameState["wars"][number], x: string) => (state.plans ?? []).some((q) => !q.end && q.kind === "join" && q.pledge !== undefined && q.by === x && q.war === w.id);
  const fights = (w: GameState["wars"][number], x: string) => w.attackers.includes(x) || w.defenders.includes(x) || pledged(w, x);
  const free = (tag: string) => {
    const here = (theirs * strength(tag)) / Math.max(0.01, total(side));
    let elsewhere = 0;
    for (const w of state.wars) {
      if (w.truce || !fights(w, tag) || counted.some((x) => fights(w, x))) continue;
      const [mine, enemy] = w.defenders.includes(tag) ? [w.defenders, w.attackers] : [w.attackers.includes(tag) ? w.attackers : [...w.attackers, tag], w.defenders];
      elsewhere += (total(enemy) * strength(tag)) / Math.max(0.01, total(mine));
    }
    return here + elsewhere > 0 ? (strength(tag) * here) / (here + elsewhere) : strength(tag);
  };
  const mine = side.reduce((s, x) => s + free(x), 0) + 0.3 * patrons.reduce((s, x) => s + x.weight, 0);
  return (mine * near) / Math.max(0.01, theirs);
}

/** One way a plan can end at its stage: why, at what rate a year, and the reason the news gives. */
export type FadePart = [PlanEnd, number, Because?];

/** All the ways a plan can end at its stage, summed: the strongest names why it ends when it does. */
export function pickFade(parts: FadePart[]): { fade: number; why: PlanEnd; because?: Because } {
  let fade = 0;
  let best: FadePart | null = null;
  for (const part of parts) {
    if (!(part[1] > 0)) continue;
    fade += part[1];
    if (!best || part[1] > best[1]) best = part;
  }
  return { fade, why: best?.[0] ?? "compromise", ...(best?.[2] ? { because: best[2] } : {}) };
}

/** Trouble at home as the news tells it. */
export const homeBecause = (home: HomeFront): Because | undefined => (home.why ? { kind: home.why } : undefined);

/** How trouble at home ends a plan: the economy's sake, or protests and an unpopular government. */
export const homeEnd = (home: HomeFront): PlanEnd => (home.why === "slump" || home.why === "inflation" || home.why === "sanctions" ? "economy" : "unrest");

/** How much a great power's guarantee weighs in each era: since the bomb, few dare a war that could draw one in. */
const GUARANTEE: Record<ScenarioId, number> = { "1914": 0, "1933": 0, "1939": 0, "1950": 0.6, "1957": 0.8, "1964": 1, "1973": 1, "1979": 1, "1991": 1, "1999": 1, "2014": 1, "2022": 1 };

/**
 * The weight of a great power's guarantee behind the target, 0–2: a great
 * power standing firmly by it (an ally, or a guardian whose word weighs),
 * against the planner's own strength, in the era's measure. Nothing when the
 * planner has a patron of its own that could face the guarantor (half its
 * weight or more): then they deter each other and the balance decides.
 */
export function guarantee(lens: Lens, s: Standoff, by: string): { weight: number; by?: string } {
  // The era by the date, not the date the game began (engine/era.ts).
  const era = byEra(GUARANTEE, lens.state.date);
  const guard = s.backers.find((b) => lens.great.has(b.tag) && b.commit >= 0.8);
  if (!era || !guard) return { weight: 0 };
  // Strength and will, less what a war elsewhere ties down (supportersOf).
  const firm = (x: Supporter) => x.weight / Math.max(0.01, x.commit);
  // A guarantor whose missiles reach the planner weighs a little more (engine/space.ts).
  const theirs = firm(guard) * deterrenceOf(lens.state, guard.tag);
  if (s.patrons.some((p) => p.commit >= 0.8 && firm(p) >= 0.5 * theirs)) return { weight: 0 };
  return { weight: era * clamp(theirs / Math.max(0.01, lens.power.get(by) ?? 0), 0, 2), by: guard.tag };
}

/** Being outmatched, told apart from being deterred: when the target alone could not hold, it is its backers that stop the planner. */
export function deterrence(s: Standoff, rate: number): FadePart {
  if (s.alone >= 0.7 && s.backers.length) return ["deterred", rate, { kind: "deterrent", country: s.backers[0].tag }];
  return ["outmatched", rate];
}

/** How a crisis began: the incident it grew from (its kind and month), a claim on land, an old ambition. */
export function originOf(state: Pick<GameState, "chronicle">, p: Pick<Plan, "origin" | "cause">): Because | undefined {
  const m = p.origin?.match(/^i(\d+)-/);
  if (m) {
    const entry = state.chronicle.find((e) => e.turn === Number(m[1]));
    const incident = entry?.applied.find((c) => c.kind === "incident" && c.id === p.origin);
    if (entry && incident?.kind === "incident") return { kind: "incident", incident: incident.what, date: entry.from.slice(0, 7) };
  }
  if (p.cause === "claim") return { kind: "claim" };
  if (p.cause === "ambition") return { kind: "ambition" };
  return undefined;
}

/** What drives a crisis on, the strongest first: a patron's backing, an autocracy's diversion, a target in turmoil's temptation (told as its origin). */
export function spursOf(s: Standoff): Because[] {
  const out: Because[] = [];
  if (s.patrons[0] && s.patrons[0].weight >= 0.02) out.push({ kind: "backing", country: s.patrons[0].tag });
  if (!s.home.votes && s.home.trouble >= 0.3) out.push({ kind: "diversion" });
  return out;
}

/** What holds a crisis back, the strongest first: a deterrent ally (or a great power's guarantee), a mediator, talks, trade at stake, trouble at home. */
export function brakesOf(s: Standoff, guard: { weight: number; by?: string } = { weight: 0 }): Because[] {
  const out: Because[] = [];
  if (s.backers[0] && s.alone >= 0.7 && s.ratio < 1) out.push({ kind: "deterrent", country: s.backers[0].tag });
  else if (guard.by && guard.weight >= 0.3) out.push({ kind: "deterrent", country: guard.by });
  if (s.mediator) out.push({ kind: "mediation", country: s.mediator.tag });
  if (s.talks) out.push({ kind: "talks" });
  if (s.trade >= 0.12) out.push({ kind: "trade" });
  if (s.home.why && (s.home.votes ? s.home.trouble >= 0.25 : s.home.pain >= 0.3)) out.push({ kind: s.home.why });
  return out;
}

/** What a crisis grows on when it reaches a stage, for the news: its origin at escalation; a patron, a diversion or its origin later. */
export function growthBecause(state: GameState, s: Standoff, p: Pick<Plan, "origin" | "cause">, stage: PlanStage): Because | undefined {
  if (stage === "tension" || stage === "incident") return originOf(state, p);
  return spursOf(s)[0] ?? originOf(state, p);
}

/** A live crisis as the player and the game master see it. */
export interface CrisisView {
  plan: Plan;
  stage: PlanStage;
  origin?: Because;
  spurs: Because[];
  brakes: Because[];
  /** It touches the player's country or a great power. */
  concerns: boolean;
}

/** One crisis, read. */
export function crisisView(lens: Lens, p: Plan): CrisisView {
  const s = standoffOf(lens, p);
  const sides = [p.by, ...(p.target ? [p.target] : []), ...(p.partners ?? [])];
  const concerns = sides.some((t) => t === lens.state.player || lens.great.has(t)) || s.backers.some((b) => b.tag === lens.state.player);
  const origin = originOf(lens.state, p);
  return { plan: p, stage: p.stage, ...(origin ? { origin } : {}), spurs: spursOf(s), brakes: brakesOf(s, guarantee(lens, s, p.by)), concerns };
}

/** The live crises – every war plan under way – those touching the player or a great power first, then the furthest along. */
export function liveCrises(state: GameState, lens: Lens = lensOf(state)): CrisisView[] {
  const order: PlanStage[] = ["incident", "tension", "preparation", "decision", "action"];
  return (state.plans ?? [])
    .filter((p) => !p.end && p.kind === "war" && p.target)
    .map((p) => crisisView(lens, p))
    .sort((a, b) => Number(b.concerns) - Number(a.concerns) || order.indexOf(b.stage) - order.indexOf(a.stage) || (lens.power.get(b.plan.by) ?? 0) - (lens.power.get(a.plan.by) ?? 0) || a.plan.id.localeCompare(b.plan.id));
}

/** A reason in a few English words, for the game master. */
export function becauseEn(b: Because, name: (tag: string) => string): string {
  switch (b.kind) {
    case "incident":
      return `after a ${b.incident ?? "border"} incident${b.date ? ` (${b.date})` : ""}`;
    case "claim":
      return "a claim on land";
    case "ambition":
      return "old ambitions";
    case "backing":
      return `${name(b.country ?? "?")} backs it`;
    case "diversion":
      return "a diversion from trouble at home";
    case "deterrent":
      return `${name(b.country ?? "?")} stands by the target`;
    case "mediation":
      return `${name(b.country ?? "?")} mediates`;
    case "talks":
      return "talks under way";
    case "trade":
      return "trade at stake";
    case "weak":
      return "an unpopular government";
    case "unrest":
      return "unrest at home";
    case "election":
      return "an election near";
    case "slump":
      return "a slump";
    case "inflation":
      return "soaring prices";
    case "sanctions":
      return "sanctions biting";
    case "election-lost":
      return "a lost election";
    case "coup":
      return "a coup";
    case "new-government":
      return "a new government";
    case "war":
      return "a war dragging on";
    case "war-on":
      return `its war on ${name(b.country ?? "?")}`;
    case "defeat":
      return "defeats in war";
    case "tenure":
      return "long years in power";
    case "aggression":
      return `alarm at ${name(b.country ?? "?")}'s aggression`;
    case "un-call":
      return `the UN's call over its war on ${name(b.country ?? "?")}`;
    case "league-call":
      return `the League of Nations' call over its war on ${name(b.country ?? "?")}`;
    case "war-home":
      return "war on its own soil";
    case "war-near":
      return `${name(b.country ?? "?")} at its door`;
    case "martial-law":
      return "martial law";
    case "suspended":
      return "elections suspended by law";
    case "atrocity":
      return `${name(b.country ?? "?")}'s mass crimes`;
    case "patron":
      return `turned against its patron ${name(b.country ?? "?")}`;
    case "breakaway":
      return `to keep ${name(b.country ?? "?")} from breaking away`;
    case "passage":
      return "to force a passage for its army";
  }
}
