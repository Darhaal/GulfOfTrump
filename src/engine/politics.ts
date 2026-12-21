import { z } from "zod";
import { roll } from "./dice";
import { roundTurn, shortTurn, turnFloor, weekShare } from "./turnTime";
import { addDays } from "./calendar";
import { allocateSeats, houseTermOf, houseVoteAfter, houseVoteOnRecord, HOUSE_KIND_WORDS, nextHouseKind, shareOut, underPresident } from "./elections";
import { slug } from "./text";
import type { AppliedChange, BecauseKind, GameState, GoneParty, HouseKind, Loyalty, Parliament, Party, PartyEnd, PartyStance, Plot, Politics, RegimeKind, ScenarioId } from "./types";
import { EXECUTIVES, HOUSE_KINDS, PILLARS } from "./types";

export { allocateSeats };
import { applyLaws, describeLaws, lawsShape, startLaws } from "./laws";
import { clamp } from "./num";

/**
 * The player's domestic politics: the regime, the parties with their support
 * and their place on three axes (economy left–right, authoritarian–liberal,
 * open–nationalist), how their ideas drift, elections, unrest and plots.
 * The landscape is first described by the model for the country and date
 * (POLITICS_SETUP), then moved every turn by the "politics" part of the
 * outcome, limited here: support adds up to 100, ideas drift at most a few
 * points a turn, unrest and plot strength stay within 0–100. Parliament
 * seats change at elections (counted by the engine from the vote, by how
 * the house is chosen: engine/elections.ts), by defections and by bans. Parties
 * also rise, split, merge, wear down and end by the engine (engine/partyLife.ts);
 * those that end go into a short record (`gone`).
 */

export const PARTY_STATUSES = ["ruling", "coalition", "opposition", "underground", "banned"] as const;
export const PLOT_KINDS = ["coup", "conspiracy", "protest", "strike", "insurgency", "sabotage"] as const;
export const PLOT_OUTCOMES = ["active", "foiled", "succeeded", "faded"] as const;

/** How far a party's ideas may move on one axis in one turn. */
export const MAX_DRIFT = 3;

const shortText = z.string().trim().max(300);
const axis = z.number().finite();
const stance = z.object({ economy: axis.default(0), freedom: axis.default(0), nation: axis.default(0) });

const seats = z.number().finite().min(0).optional().catch(undefined);
const color = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).optional().catch(undefined);
const short = z.string().trim().min(1).max(8).optional().catch(undefined);

/** A foreign government that funds or arms a party, by tag or name; checked against the state when the turn applies (engine/partyLife.ts). */
const backer = z.string().trim().min(1).max(80).optional().catch(undefined);

const party = z.object({
  name: shortText.min(1),
  short,
  leader: shortText.optional(),
  ideology: shortText.default(""),
  support: z.number().finite().default(0),
  status: z.enum(PARTY_STATUSES).catch("opposition").default("opposition"),
  stance: stance.default({ economy: 0, freedom: 0, nation: 0 }),
  seats,
  color,
  backer,
});

/** The national parliament; null when none sits – dissolved, or none under the regime. */
const parliament = z
  .object({
    name: shortText.min(1),
    seats: z.number().int().min(1).max(5000),
    threshold: z.number().finite().min(0).max(20).optional().catch(undefined),
    // How its members are chosen, where the game master knows: the engine's table by country and year comes first (engine/elections.ts).
    system: z.enum(HOUSE_KINDS).optional().catch(undefined),
  })
  .nullable()
  .optional()
  .catch(undefined);

const plot = z.object({
  title: shortText.min(1),
  by: shortText.default(""),
  kind: z.enum(PLOT_KINDS).catch("conspiracy").default("conspiracy"),
  strength: z.number().finite().default(20),
  known: z.boolean().default(false),
});

/** How far a pillar's loyalty can move in one turn. */
export const MAX_LOYALTY_SWING = 15;

const pillar = z.number().finite().optional().catch(undefined);
const loyaltyShape = z.object({ army: pillar, police: pillar, security: pillar, elites: pillar }).optional().catch(undefined);

/** Loyalty when nobody has said: the calmer the country, the more loyal its pillars. */
export function defaultLoyalty(unrest: number): Loyalty {
  const base = 70 - unrest / 4;
  return { army: clamp(Math.round(base), 0, 100), police: clamp(Math.round(base + 5), 0, 100), security: clamp(Math.round(base + 5), 0, 100), elites: clamp(Math.round(base - 5), 0, 100) };
}

/** The pillars' loyalty, with a default for saves from before it was kept. */
export const loyaltyOf = (p: Pick<Politics, "loyalty" | "unrest">): Loyalty => p.loyalty ?? defaultLoyalty(p.unrest);

/** The model's first description of a country's politics. */
export const PoliticsSetupSchema = z.object({
  regime: shortText.min(1),
  unrest: z.number().finite().default(20),
  loyalty: loyaltyShape,
  laws: lawsShape,
  nextElection: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().catch(undefined),
  executive: z.enum(EXECUTIVES).optional().catch(undefined),
  nextPresidential: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().catch(undefined),
  parliament,
  parties: z.array(party).min(1).max(10),
  plots: z.array(plot).max(4).default([]),
});

/** What a turn changes in the player's politics (merged into OutcomeSchema as `politics`). */
export const politicsField = z
  .object({
    regime: shortText.optional(),
    unrest: z.number().finite().optional(),
    loyalty: loyaltyShape,
    laws: lawsShape,
    nextElection: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional().catch(undefined),
    // A new constitution may change who heads the executive, and an early presidential election its day.
    executive: z.enum(EXECUTIVES).optional().catch(undefined),
    nextPresidential: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().catch(undefined),
    parliament,
    parties: z
      .array(
        z.object({
          party: shortText.min(1),
          leader: shortText.optional(),
          ideology: shortText.optional(),
          support: z.number().finite().optional(),
          status: z.enum(PARTY_STATUSES).optional().catch(undefined),
          stance: z.object({ economy: axis.optional(), freedom: axis.optional(), nation: axis.optional() }).optional(),
          seats,
          color,
          short,
          // null: nobody funds it any more.
          backer: z.string().trim().min(1).max(80).nullable().optional().catch(undefined),
        }),
      )
      .max(12)
      .default([]),
    removed: z.array(shortText.min(1)).max(6).default([]),
    // The game master's names for the parties the engine made (engine/partyLife.ts), by their id.
    named: z
      .array(z.object({ party: shortText.min(1), name: shortText.min(1).max(80), short, leader: shortText.optional(), ideology: shortText.optional(), color }))
      .max(4)
      .optional(),
    election: z
      .object({ results: z.array(z.object({ party: shortText.min(1), share: z.number().finite(), seats })).min(1).max(12), note: shortText.default("") })
      .optional(),
    plots: z
      .array(plot.extend({ outcome: z.enum(PLOT_OUTCOMES).catch("active").default("active") }))
      .max(6)
      .default([]),
  })
  .optional();

export type PoliticsChange = NonNullable<z.infer<typeof politicsField>>;

const round = (v: number) => Math.round(v * 10) / 10;
const clampStance = (s: Partial<PartyStance>, from?: PartyStance, turn?: { drift: number; round: (v: number, key: keyof PartyStance) => number }): PartyStance => {
  const at = (key: keyof PartyStance) => {
    const target = clamp(s[key] ?? from?.[key] ?? 0, -10, 10);
    // A turn shorter than a week drifts by its part of a week's MAX_DRIFT, rounded by the dice (engine/turnTime.ts).
    if (from && turn) return turn.round(clamp(target, from[key] - turn.drift, from[key] + turn.drift), key);
    return round(from ? clamp(target, from[key] - MAX_DRIFT, from[key] + MAX_DRIFT) : target);
  };
  return { economy: at("economy"), freedom: at("freedom"), nation: at("nation") };
};

/** Shares rescaled to add up to 100, one decimal. */
export function normalise(parties: Party[]): Party[] {
  const total = parties.reduce((s, p) => s + Math.max(0, p.support), 0);
  if (total <= 0) return parties;
  return parties.map((p) => ({ ...p, support: round((Math.max(0, p.support) / total) * 100) }));
}

export const uniqueId = (name: string, taken: Set<string>) => {
  const base = slug(name) || "party";
  let id = base;
  for (let i = 2; taken.has(id); i += 1) id = `${base}-${i}`;
  taken.add(id);
  return id;
};

/**
 * The player's politics before the game master has described the parties:
 * only how restless the country is, from the scenario's old stability
 * figure. The parties come with the first description, or as the turns
 * bring them.
 */
export function startingPolitics(stability = 60): Politics {
  const unrest = clamp(Math.round((100 - stability) * 0.6 + 5), 0, 100);
  return { regime: "", unrest, loyalty: defaultLoyalty(unrest), parties: [], plots: [] };
}

/** A save from before every player had politics gets the skeleton. */
export function ensurePolitics<T extends Pick<GameState, "politics" | "player" | "countries">>(state: T): T {
  if (state.politics) return state;
  return { ...state, politics: startingPolitics(state.countries[state.player]?.stats?.stability) };
}

/** Seats as whole numbers that never add up to more than the parliament has. */
export function fitSeats(parties: Party[], total: number | undefined): Party[] {
  const list = parties.map((p) => (p.seats === undefined ? p : { ...p, seats: Math.max(0, Math.round(p.seats)) }));
  if (!total) return list;
  const sum = list.reduce((s, p) => s + (p.seats ?? 0), 0);
  if (sum <= total) return list;
  const scaled = allocateSeats(list.map((p) => ({ id: p.id, share: p.seats ?? 0 })), total, 0);
  return list.map((p) => (p.seats === undefined ? p : { ...p, seats: scaled.get(p.id) ?? 0 }));
}

/** The seats of the government: its ruling party and coalition partners. */
export function governmentSeats(politics: Pick<Politics, "parties">): number {
  return politics.parties.filter((p) => p.status === "ruling" || p.status === "coalition").reduce((s, p) => s + (p.seats ?? 0), 0);
}

/** Politics as the model first describes it, made consistent. */
export function startPolitics(raw: z.infer<typeof PoliticsSetupSchema>, date: string): Politics {
  const taken = new Set<string>();
  const parties = normalise(
    raw.parties.map((p) => ({
      id: uniqueId(p.name, taken),
      name: p.name,
      ...(p.leader ? { leader: p.leader } : {}),
      ideology: p.ideology,
      support: clamp(p.support, 0, 100),
      status: p.status,
      stance: clampStance(p.stance),
      ...(p.seats !== undefined ? { seats: p.seats } : {}),
      ...(p.color ? { color: p.color } : {}),
      ...(p.short ? { short: p.short } : {}),
      ...(p.backer ? { backer: p.backer } : {}),
      ...(p.status === "underground" || p.status === "banned" ? { strength: defaultStrength(clamp(p.support, 0, 100)) } : {}),
    })),
  );
  const start = defaultLoyalty(raw.unrest);
  return {
    regime: raw.regime,
    ...(raw.parliament ? { parliament: raw.parliament } : raw.parliament === null ? { parliamentGone: { date } } : {}),
    unrest: clamp(Math.round(raw.unrest), 0, 100),
    loyalty: Object.fromEntries(PILLARS.map((k) => [k, clamp(Math.round(raw.loyalty?.[k] ?? start[k]), 0, 100)])) as Loyalty,
    ...(startLaws(raw.laws) ? { laws: startLaws(raw.laws) } : {}),
    ...(raw.nextElection && raw.nextElection > date ? { nextElection: raw.nextElection } : {}),
    ...(raw.executive ? { executive: raw.executive } : {}),
    ...(raw.nextPresidential && raw.nextPresidential > date ? { nextPresidential: raw.nextPresidential } : {}),
    parties: fitSeats(parties, raw.parliament?.seats),
    plots: raw.plots.map((p, i) => ({ id: `plot-0-${i + 1}`, title: p.title, by: p.by, kind: p.kind, strength: clamp(Math.round(p.strength), 0, 100), known: p.known, since: date })),
  };
}

/**
 * A party's name as it is matched: the case and the dash it was written with aside. From a game of 2022: a save from
 * before dashes were shortened kept «Оппозиционная платформа — За жизнь», the game master wrote it with the short dash, and the
 * same party stood twice, once with the seats and once without.
 */
export const partyKey = (name: string): string => name.trim().toLowerCase().replaceAll("\u2014", "\u2013");

export const findParty = <P extends Pick<Party, "id" | "name">>(parties: P[], key: string): P | undefined => {
  const needle = partyKey(key);
  return parties.find((p) => p.id === key.trim().toLowerCase() || partyKey(p.name) === needle);
};

/** How many ended parties the record keeps: the latest. */
export const MAX_GONE = 12;

/** An outlawed party's organisation when nobody has said (engine/partyLife.ts): the more people sympathise, the more cells it keeps. */
export const defaultStrength = (support: number): number => Math.round(clamp(10 + support * 3, 8, 70));

/** A party as the record keeps it once it has ended. */
export function goneParty(p: Party, how: PartyEnd, ctx: { turn: number; to: string }, into?: string): GoneParty {
  return {
    id: p.id,
    name: p.name,
    ...(p.short ? { short: p.short } : {}),
    ...(p.color ? { color: p.color } : {}),
    status: p.status,
    how,
    ...(into ? { into } : {}),
    date: ctx.to,
    turn: ctx.turn,
    ...(p.unnamed && p.origin ? { unnamed: true, origin: p.origin } : {}),
  };
}

/**
 * One turn of politics: parties move (ideas within MAX_DRIFT), new ones
 * appear, some dissolve, an election sets support from its results, plots
 * grow, are found out, foiled or succeed. Returns the new politics and logs
 * what the player should read in the report.
 */
/**
 * The game master's unrest, held within a swing of where the turn began: calm cannot be ordered, and chaos cannot be
 * invented beyond the causes the engine knows (the crises' floor), which his figure may climb past by a swing. The floors
 * and the engine's own moves – repressions, rallies, the Games – come after (engine/floors.ts). From the Junior's live run
 * of 16 November: the game master took a Soviet Union's unrest from 56 to 75 in four months by his figure alone.
 */
function boundUnrest(current: number, proposed: number | undefined, ctx: { swing?: number; floor?: number; causes?: number; base?: number; band?: number; years?: number }): number {
  if (ctx.swing === undefined) return proposed ?? current;
  const floor = ctx.floor ?? 0;
  if (ctx.causes === undefined) return proposed === undefined ? current : clamp(proposed, current - ctx.swing, Math.max(current, floor) + ctx.swing);
  // Its causes (engine/floors.ts unrestCauses): unrest eases toward them, half the way in UNREST_EASE years, rises to them by a
  // step at most and past them only on a shock; and it is calmed by a step at most, never more than a week's step below them.
  // The step is the turn's (a day's a seventh of a week's), so seven days move it as one week does; the band around the
  // causes is a level, a week's step whatever the turn's length; and a shock is an event, not a rate: on its turn it lets
  // unrest jump by what it widens a week's step by, past the step and past the causes, in a day's turn as in a week's.
  const causes = ctx.causes;
  const step = ctx.base ?? ctx.swing;
  const band = ctx.band ?? step;
  const shock = step > 0 ? Math.max(0, band * (ctx.swing / step - 1)) : 0;
  const held = causes + (current - causes) * 0.5 ** ((ctx.years ?? 0) / UNREST_EASE);
  const high = Math.max(floor, current > causes ? held : Math.min(current + step, causes)) + shock;
  const low = Math.min(held, Math.max(current - step - shock, causes - band - shock));
  return clamp(proposed ?? held, low, Math.max(low, high));
}

/** Years in which unrest above or below its causes comes half the way to them by itself (boundUnrest). */
const UNREST_EASE = 0.5;

export function applyPolitics(
  current: Politics,
  change: PoliticsChange | undefined,
  // With the country, the game's seed and the regime, an election's seats are the engine's count by how the house is chosen (engine/elections.ts).
  // `swing`: how far the game master may move unrest and a party's support this turn (role.ts maxShift, wider on a turn of a
  // shock, engine/shocks.ts); `floor`: the unrest the crises bind the country to, which his figure may climb past by a swing.
  // `causes`: the unrest the country's causes hold it at (engine/floors.ts unrestCauses), with `base`, the step of a turn
  // without a shock, `band`, a week's step (the band around the causes and the unit of a shock's jump), and the turn's `years`.
  // `era`: the date's, for the house's term – a later election day than the term allows needs a law that suspends the vote.
  ctx: { turn: number; to: string; tag?: string; seed?: string; regime?: RegimeKind; swing?: number; floor?: number; causes?: number; base?: number; band?: number; years?: number; era?: ScenarioId },
  applied: AppliedChange[],
): Politics {
  const before = new Map(current.parties.map((p) => [p.id, p]));
  // A country whose parties the turn describes for the first time (a game begins with none written): they are the country as the game
  // found it, not the period's news – no "new party" for the Republicans of 1964, and no support gained from nothing.
  const first = current.parties.length === 0;
  let parties: Party[] = current.parties.map((p) => ({ ...p, was: p.stance, trend: 0 }));
  // An ended party's id stays its own, so the record never points at a newcomer.
  const taken = new Set([...parties.map((p) => p.id), ...(current.gone ?? []).map((g) => g.id)]);
  const gone: GoneParty[] = [...(current.gone ?? [])];
  // How the house an election of this turn filled was chosen.
  let elected: HouseKind | undefined;
  if (change) {
    // The game master names the parties the engine made (engine/partyLife.ts) before it moves them, so it may use the new name below.
    for (const n of change.named ?? []) {
      const p = findParty(parties, n.party);
      if (!p?.unnamed || parties.some((o) => o !== p && partyKey(o.name) === partyKey(n.name))) continue;
      p.name = n.name;
      if (n.short) p.short = n.short;
      if (n.leader) p.leader = n.leader;
      if (n.ideology) p.ideology = n.ideology;
      if (n.color) p.color = n.color;
      delete p.unnamed;
      applied.push({ kind: "party", party: p.name, change: "named", ...(p.origin ? { camp: p.origin.camp } : {}), ...(p.origin?.from ? { from: p.origin.from } : {}) });
    }
    // Under a president elected apart from the house, an election of the house moves no party in or out of the government:
    // who governs is the presidential election's to decide, and the engine counts it (engine/presidency.ts).
    const houseVoteOnly = current.executive === "presidential" && Boolean(change.election);
    const governing = (status: string) => status === "ruling" || status === "coalition";
    for (const u of change.parties) {
      const existing = findParty(parties, u.party);
      if (existing) {
        if (u.leader) existing.leader = u.leader;
        if (u.ideology) existing.ideology = u.ideology;
        // Outside an election a party's support moves by a swing at most: the vote's results set it on an election's day.
        if (u.support !== undefined) existing.support = clamp(ctx.swing !== undefined && !change.election ? clamp(u.support, existing.support - ctx.swing, existing.support + ctx.swing) : u.support, 0, 100);
        const held = houseVoteOnly && u.status !== undefined && u.status !== "banned" && u.status !== "underground" && governing(u.status) !== governing(existing.status);
        if (u.status && u.status !== existing.status && !held) {
          existing.status = u.status;
          applied.push({ kind: "party", party: existing.name, change: u.status });
        }
        if (u.stance) {
          const years = ctx.years ?? 1;
          const turn = shortTurn(years) ? { drift: turnFloor(MAX_DRIFT, years), round: (v: number, key: string) => roundTurn(v, years, roll(ctx.seed ?? "", ctx.turn, `stance:${existing.id}:${key}`), 0.1) } : undefined;
          existing.stance = clampStance(u.stance, existing.stance, turn);
        }
        if (u.seats !== undefined) existing.seats = u.seats;
        if (u.color) existing.color = u.color;
        if (u.short) existing.short = u.short;
        if (u.backer === null) delete existing.backer;
        else if (u.backer) existing.backer = u.backer;
      } else {
        const created: Party = {
          id: uniqueId(u.party, taken),
          name: u.party,
          ...(u.leader ? { leader: u.leader } : {}),
          ideology: u.ideology ?? "",
          support: clamp(u.support ?? 2, 0, 100),
          status: u.status ?? "opposition",
          stance: clampStance(u.stance ?? {}),
          ...(u.seats !== undefined ? { seats: u.seats } : {}),
          ...(u.color ? { color: u.color } : {}),
          ...(u.short ? { short: u.short } : {}),
          ...(u.backer ? { backer: u.backer } : {}),
        };
        parties.push(created);
        if (!first) applied.push({ kind: "party", party: created.name, change: "new" });
      }
    }
    for (const r of change.removed) {
      const ended = findParty(parties, r);
      if (!ended) continue;
      parties = parties.filter((p) => p.id !== ended.id);
      gone.push(goneParty(ended, "dissolved", ctx));
      applied.push({ kind: "party", party: ended.name, change: "dissolved" });
    }
    if (change.election) {
      for (const result of change.election.results) {
        const p = findParty(parties, result.party);
        if (p) p.support = clamp(result.share, 0, 100);
      }
      // Seats: the engine's count from the vote, by how the house is chosen; without the means to count (a test without a country), the model's figures, else D'Hondt.
      const house = change.parliament ?? current.parliament;
      if (house && ctx.tag && ctx.seed && ctx.regime) {
        const share = (p: Party) => change.election!.results.find((r) => findParty([p], r.party))?.share ?? 0;
        elected = nextHouseKind({ system: change.parliament?.system ?? current.parliament?.system }, ctx.tag, Number(ctx.to.slice(0, 4)), ctx.regime);
        const standing = parties.filter((p) => p.status !== "banned" && p.status !== "underground");
        const won = shareOut(
          elected,
          house,
          standing.map((p) => ({ id: p.id, share: share(p), bloc: p.status === "ruling" || p.status === "coalition" })),
          { seed: ctx.seed, managed: ctx.regime === "limited" || (change.laws?.elections ?? current.laws?.elections) === "managed" },
        );
        for (const p of parties) p.seats = won.get(p.id) ?? 0;
      } else if (house && !change.election.results.some((r) => r.seats !== undefined)) {
        const won = allocateSeats(
          parties.map((p) => ({ id: p.id, share: p.status === "banned" ? 0 : (change.election!.results.find((r) => findParty([p], r.party))?.share ?? 0) })),
          house.seats,
          house.threshold ?? 5,
        );
        for (const p of parties) p.seats = won.get(p.id) ?? 0;
      } else {
        for (const result of change.election.results) {
          const p = findParty(parties, result.party);
          if (p && result.seats !== undefined) p.seats = result.seats;
        }
      }
      const winner = [...change.election.results].sort((a, b) => b.share - a.share)[0];
      applied.push({ kind: "election", winner: findParty(parties, winner.party)?.name ?? winner.party, share: round(winner.share) });
    }
  }
  // A parliament dissolved (a coup, a decree, a constitution without one) leaves the government's politics; a new one convened brings it back.
  // A house the player called between turns (engine/parliament.ts summonParliament) is told to the turn that follows, which takes the mark off.
  const old = current.parliament;
  const sat: Parliament | undefined = old ? { name: old.name, seats: old.seats, ...(old.threshold !== undefined ? { threshold: old.threshold } : {}), ...(old.system ? { system: old.system } : {}) } : undefined;
  if (old?.summoned) applied.push({ kind: "parliament", change: "convened", name: old.name });
  // A house the game master names anew keeps how its members are chosen unless it says otherwise; an election fills it by the system it was held under.
  const system = change?.parliament?.system ?? old?.system ?? current.parliamentGone?.system;
  const named: Parliament | undefined = change?.parliament ? { ...change.parliament, ...(system ? { system } : {}) } : undefined;
  const filled = named ?? sat;
  const house: Parliament | undefined = change?.parliament === null ? undefined : filled && elected ? { ...filled, system: elected } : filled;
  let houseGone = current.parliamentGone;
  if (change?.parliament === null && current.parliament) {
    // The house's size is kept with its name, so that one called again sits as it did.
    houseGone = {
      date: ctx.to,
      name: current.parliament.name,
      seats: current.parliament.seats,
      ...(current.parliament.threshold !== undefined ? { threshold: current.parliament.threshold } : {}),
      ...(current.parliament.system ? { system: current.parliament.system } : {}),
    };
    applied.push({ kind: "parliament", change: "dissolved", name: current.parliament.name });
    for (const p of parties) if (p.seats !== undefined) p.seats = 0;
  } else if (change?.parliament === null && !houseGone) {
    houseGone = { date: ctx.to };
  } else if (house && !current.parliament) {
    houseGone = undefined;
    if (current.parliamentGone) applied.push({ kind: "parliament", change: "convened", name: house.name });
  }
  parties = fitSeats(normalise(parties), house?.seats).map((p) => ({ ...p, trend: first ? 0 : round(p.support - (before.get(p.id)?.support ?? 0)) }));

  // Plots: updated by title, new ones added, settled ones leave the list.
  let plots: Plot[] = current.plots.map((p) => ({ ...p }));
  for (const [i, u] of (change?.plots ?? []).entries()) {
    const needle = u.title.trim().toLowerCase();
    const existing = plots.find((p) => p.title.trim().toLowerCase() === needle);
    // A plot inside the cabinet is the engine's (engine/intrigue.ts): the turn may only foil one the government knows of.
    if (existing?.cabinet && !(u.outcome === "foiled" && existing.known)) continue;
    const plot: Plot = existing ?? { id: `plot-${ctx.turn}-${i + 1}`, title: u.title, by: u.by, kind: u.kind, strength: 0, known: false, since: ctx.to };
    // A plot's strength the answer sets: on a turn shorter than a week, one already known moves toward it by the turn's part of a
    // week of the gap, rounded by the dice (engine/turnTime.ts); a new one comes as the answer finds it.
    const plotYears = ctx.years ?? 1;
    plot.strength = existing && shortTurn(plotYears)
      ? clamp(roundTurn(existing.strength + (clamp(u.strength, 0, 100) - existing.strength) * weekShare(plotYears), plotYears, roll(ctx.seed ?? "", ctx.turn, `plot:${existing.id}`)), 0, 100)
      : clamp(Math.round(u.strength), 0, 100);
    if (u.known && !plot.known) applied.push({ kind: "plot", title: plot.title, id: plot.id, change: "discovered" });
    plot.known = plot.known || u.known;
    if (!existing) plots.push(plot);
    if (u.outcome !== "active") {
      plots = plots.filter((p) => p !== plot);
      if (u.outcome !== "faded" || plot.known) applied.push({ kind: "plot", title: plot.title, id: plot.id, change: u.outcome });
    }
  }

  const election = change?.election;
  // A house the date's record has kept by a law with no end (scenarios/houseVotes.ts): elections suspended by law until the
  // game has an elections law of its own – the country as the game found it, over the game master's first account, not news.
  const kept = !current.laws?.elections && !election && !current.lastElection?.date && houseVoteOnRecord(ctx.era, ctx.tag)?.suspended;
  const written = applyLaws(current.laws, kept && change?.laws ? { ...change.laws, elections: undefined } : change?.laws, applied, true);
  const laws = kept ? { ...written, elections: "suspended" as const } : written;
  // The latest day the game master can name for the next election while the vote stands: a term after the last vote – this
  // turn's, if it held one – or after now; the day after the turn once that has passed. An earlier day stands.
  const votes = ctx.regime === "democracy" || ctx.regime === "limited";
  const deadline = (() => {
    if (!ctx.tag || !ctx.era || !ctx.regime || !votes || laws?.elections === "suspended") return undefined;
    // With no vote on record, the house's last by the date's record (scenarios/houseVotes.ts), as parliament.electionDeadline.
    const recorded = election || current.lastElection?.date ? undefined : houseVoteOnRecord(ctx.era, ctx.tag);
    const base = election ? ctx.to : (current.lastElection?.date ?? recorded?.last ?? ctx.to);
    const year = Number(base.slice(0, 4));
    const presidential = underPresident(change?.executive ?? current.executive, ctx.tag, year, ctx.regime);
    const term = houseVoteAfter(ctx.tag, base, houseTermOf(ctx.tag, year, ctx.regime, { era: ctx.era, presidential }));
    const end = recorded?.next && recorded.next > term ? recorded.next : term;
    return end > ctx.to ? end : addDays(ctx.to, 1);
  })();
  // The pillars move slowly: at most MAX_LOYALTY_SWING a turn – a turn shorter than a week, its part of a week's, rounded by the dice.
  const was = loyaltyOf(current);
  const years = ctx.years ?? 1;
  const pillarSwing = turnFloor(MAX_LOYALTY_SWING, years);
  const loyalty = Object.fromEntries(
    PILLARS.map((k) => {
      const wanted = change?.loyalty?.[k];
      return [k, wanted === undefined ? was[k] : clamp(roundTurn(clamp(wanted, was[k] - pillarSwing, was[k] + pillarSwing), years, roll(ctx.seed ?? "", ctx.turn, `loyalty:${k}`)), 0, 100)];
    }),
  ) as Loyalty;
  // Whole points, the rest of the drift carried to the next turn: a week's easing of a third of a point is not lost each
  // week, nor a day's moved a whole point by the dice, so one week, seven days and twenty-eight turns of six hours move
  // unrest alike (the PM's review of 19 November).
  const exact = clamp(boundUnrest(current.unrest + (current.unrestRest ?? 0), change?.unrest, ctx), 0, 100);
  const unrest = Math.round(exact);
  const rest = Math.round((exact - unrest) * 1000) / 1000;
  return {
    ...(Math.abs(rest) >= 0.001 ? { unrestRest: rest } : {}),
    regime: change?.regime || current.regime,
    ...(house ? { parliament: house } : houseGone ? { parliamentGone: houseGone } : {}),
    unrest,
    loyalty,
    loyaltyWas: was,
    ...(laws ? { laws } : {}),
    ...(change?.nextElection === null
      ? {}
      : change?.nextElection && change.nextElection > ctx.to
        ? { nextElection: deadline && change.nextElection > deadline ? deadline : change.nextElection }
        : current.nextElection && current.nextElection >= ctx.to && !election
          ? { nextElection: current.nextElection }
          : {}),
    // Who heads the executive, and the president's election: the day stays until the engine holds the vote (engine/presidency.ts) or the turn moves it.
    ...(change?.executive ?? current.executive ? { executive: change?.executive ?? current.executive } : {}),
    ...(change?.nextPresidential && change.nextPresidential > ctx.to ? { nextPresidential: change.nextPresidential } : current.nextPresidential ? { nextPresidential: current.nextPresidential } : {}),
    ...(current.lastPresidential ? { lastPresidential: current.lastPresidential } : {}),
    parties,
    plots,
    ...(gone.length ? { gone: gone.slice(-MAX_GONE) } : {}),
    ...(election
      ? {
          lastElection: {
            date: ctx.to,
            results: election.results.map((r) => {
              const p = findParty(parties, r.party);
              return { party: p?.name ?? r.party, share: round(r.share), ...(p?.seats !== undefined ? { seats: p.seats } : {}) };
            }),
            note: election.note,
          },
        }
      : current.lastElection
        ? { lastElection: current.lastElection }
        : {}),
    // Sittings and talks held between turns stay on record (engine/parliament.ts, engine/talks.ts), and the families' quiet (engine/mobilisation.ts);
    // a sitting left open when the house is dissolved ends with it.
    ...(current.sessions ? { sessions: house ? current.sessions : current.sessions.map((s) => (s.status === "open" ? { ...s, status: "failed" as const } : s)) } : {}),
    ...(current.talks ? { talks: current.talks } : {}),
    ...(current.familiesQuiet ? { familiesQuiet: current.familiesQuiet } : {}),
  };
}

/** How far a vote the engine holds swings a party from its support: at most this share either way, by the dice. */
export const VOTE_SWING = 0.15;
/** A managed vote: the ruling party's share at the least. */
export const MANAGED_SHARE = 55;

/**
 * The player's national election that fell due this period, held by the
 * engine because the answer left it out (nothing put it off: engine/abroad.ts
 * postponePlayerElection). The parties stand by their support, swung a
 * little by the dice; a banned or underground party stands nowhere; where
 * votes are managed the ruling party wins at least MANAGED_SHARE. Seats are
 * counted by how the house is chosen – districts, lists or both
 * (engine/elections.ts). A government whose parties keep a majority, or
 * whose party still leads, stays; else the largest party forms the
 * government and the old one goes into opposition – a fall the leader's own
 * (engine/role.ts checkElectionDefeat). Under a president elected apart
 * from the house the vote changes the seats and nothing else: who governs
 * is the presidential election's to decide (engine/presidency.ts). The next
 * vote falls a term on. With no parties described yet, the date is kept and
 * asked for again. Whether the vote was held. In place.
 */
export function holdPlayerElection(before: Pick<GameState, "politics" | "player"> & Partial<Pick<GameState, "scenarioId">>, next: Pick<GameState, "politics">, ctx: { turn: number; to: string; days?: { from: string; to: string }; seed: string; regime: RegimeKind }, applied: AppliedChange[]): boolean {
  // The last day the turn covers (calendar.ts turnDays): an election due by it is this turn's.
  const lastDay = (ctx.days ?? ctx).to;
  const due = before.politics?.nextElection;
  const politics = next.politics;
  if (!politics || !due || due > lastDay) return false;
  // The game master set a new date.
  if (politics.nextElection && politics.nextElection > lastDay) return false;
  const standing = politics.parties.filter((p) => p.status !== "banned" && p.status !== "underground");
  if (!standing.length) {
    next.politics = { ...politics, nextElection: due };
    return false;
  }
  const swing = (p: Party) => 1 + (roll(ctx.seed, ctx.turn, `player-vote:${p.id}`) - 0.5) * 2 * VOTE_SWING;
  const raw = new Map(standing.map((p) => [p.id, Math.max(0, p.support) * swing(p)] as const));
  const total = [...raw.values()].reduce((s, v) => s + v, 0) || 1;
  const shares = new Map([...raw].map(([id, v]) => [id, (v / total) * 100] as const));
  const ruling = politics.parties.find((p) => p.status === "ruling");
  if (ctx.regime === "limited" && ruling && shares.has(ruling.id) && shares.get(ruling.id)! < MANAGED_SHARE) {
    const rest = 100 - shares.get(ruling.id)!;
    for (const [id, v] of shares) shares.set(id, id === ruling.id ? MANAGED_SHARE : rest > 0 ? (v / rest) * (100 - MANAGED_SHARE) : 0);
  }
  const house = politics.parliament;
  const bloc = (p: Party) => p.status === "ruling" || p.status === "coalition";
  const kind = house ? nextHouseKind(house, before.player, Number(due.slice(0, 4)), ctx.regime) : undefined;
  const managed = ctx.regime === "limited" || politics.laws?.elections === "managed";
  const won = house && kind ? shareOut(kind, house, standing.map((p) => ({ id: p.id, share: shares.get(p.id) ?? 0, bloc: bloc(p) })), { seed: ctx.seed, managed }) : null;
  const presidential = politics.executive === "presidential";
  const blocShare = politics.parties.filter(bloc).reduce((s, p) => s + (shares.get(p.id) ?? 0), 0);
  const blocSeats = won ? politics.parties.filter(bloc).reduce((s, p) => s + (won.get(p.id) ?? 0), 0) : 0;
  const majority = house ? blocSeats >= Math.floor(house.seats / 2) + 1 : blocShare > 50;
  const largest = [...shares].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
  const lead = politics.parties.find((p) => p.id === largest)!;
  const kept = presidential || majority || bloc(lead);
  let parties = politics.parties.map((p) => ({ ...p, support: shares.has(p.id) ? round(shares.get(p.id)!) : p.support, ...(won ? { seats: won.get(p.id) ?? 0 } : {}) }));
  if (!presidential && (!kept || !ruling)) {
    parties = parties.map((p) => (p.id === lead.id ? { ...p, status: "ruling" as const } : bloc(p) ? { ...p, status: "opposition" as const } : p));
    for (const p of parties) if (p.status !== politics.parties.find((o) => o.id === p.id)?.status) applied.push({ kind: "party", party: p.name, change: p.status });
  }
  const results = [...shares].sort((a, b) => b[1] - a[1]).map(([id, share]) => {
    const p = parties.find((x) => x.id === id)!;
    return { party: p.name, share: round(share), ...(p.seats !== undefined ? { seats: p.seats } : {}) };
  });
  const last = before.politics?.lastElection?.date;
  // The term of the house elected now (engine/elections.ts houseTermOf), the rhythm of its last two votes where nothing else says.
  const rhythm = last && last < due ? clamp(Math.round((Date.parse(due) - Date.parse(last)) / (365.25 * 86400000)), 2, 7) : undefined;
  const year = Number(due.slice(0, 4));
  const term = houseTermOf(before.player, year, ctx.regime, { era: before.scenarioId, presidential: underPresident(politics.executive, before.player, year, ctx.regime), rhythm });
  let at = due;
  while (at <= lastDay) at = houseVoteAfter(before.player, at, term);
  next.politics = { ...politics, ...(house && kind ? { parliament: { ...house, system: kind } } : {}), parties: normalise(parties), nextElection: at, lastElection: { date: due, results } };
  applied.push({ kind: "election", winner: lead.name, share: round(shares.get(lead.id)!) });
  // A president's house changing hands is no change of government: the news of who governs is the presidential election's.
  if (!presidential) applied.push({ kind: "vote", country: before.player, kept, date: due });
  return true;
}

/**
 * How a government other than the player's stands at home, read off the
 * engine's politics abroad (engine/abroad.ts) and its economy: what steers
 * its foreign policy. A government in trouble – unpopular, a shaky state, a
 * slump, runaway prices, blockade, an election near – has less appetite for
 * wars, for going to a friend's aid and for sanctions that cost it trade;
 * an autocracy in trouble is tempted by an adventure abroad instead.
 */
export interface HomeFront {
  /** How much trouble at home, 0–1. */
  trouble: number;
  /** The economy's share of it, 0–1: slump, prices, blockade. */
  pain: number;
  /** Votes count: a democracy, or a regime that holds managed elections. */
  votes: boolean;
  /** A national election within a year. */
  election: boolean;
  /** The worst of it, for the news. */
  why?: Extract<BecauseKind, "weak" | "unrest" | "election" | "slump" | "inflation" | "sanctions">;
}

const CALM: HomeFront = { trouble: 0, pain: 0, votes: false, election: false };

export function homeFront(state: Pick<GameState, "countries" | "date">, tag: string): HomeFront {
  const c = state.countries[tag];
  const d = c?.domestic;
  if (!d) return CALM;
  const e = c.economy;
  const votes = d.regime === "democracy" || d.regime === "limited";
  const ahead = d.nextElection ? (Date.parse(d.nextElection) - Date.parse(state.date)) / (365.25 * 86400000) : Infinity;
  const election = votes && ahead >= 0 && ahead < 1;
  const parts: [NonNullable<HomeFront["why"]>, number][] = [
    ["weak", clamp((42 - d.support) / 25, 0, 1)],
    ["unrest", clamp((50 - d.stability) / 30, 0, 1)],
    // Where the vote is free an election near makes every risk abroad costlier; a managed vote less so.
    ["election", election ? (d.regime === "democracy" ? 0.35 : 0.15) : 0],
  ];
  const economic: [NonNullable<HomeFront["why"]>, number][] = e
    ? [
        ["slump", clamp(Math.max(-e.growth / 4, (e.unemployment - 10) / 12), 0, 1)],
        ["inflation", clamp((e.inflation - 12) / 30, 0, 1)],
        ["sanctions", clamp((e.tradeCut - 0.1) * 2.5, 0, 1)],
      ]
    : [];
  // Each trouble adds to the others as independent odds do: two halves make three quarters, not one.
  const sum = (list: [string, number][]) => 1 - list.reduce((p, [, v]) => p * (1 - v), 1);
  const all = [...parts, ...economic];
  const trouble = Math.round(sum(all) * 100) / 100;
  const pain = Math.round(sum(economic) * 100) / 100;
  const worst = all.reduce((best, x) => (x[1] > best[1] ? x : best), all[0]);
  return { trouble, pain, votes, election, ...(worst[1] >= 0.2 ? { why: worst[0] } : {}) };
}

/** The player's politics as the model reads it every turn. */
export function describePolitics(politics: Politics, pause?: string, more: string[] = []): string[] {
  const house = politics.parliament;
  const held = governmentSeats(politics);
  const majority = house ? Math.floor(house.seats / 2) + 1 : 0;
  const suspended = politics.laws?.elections === "suspended";
  const vote = suspended
    ? `national elections suspended by law${politics.nextElection ? ` (the vote due ${politics.nextElection} waits until the law is lifted)` : ""}`
    : politics.nextElection
      ? `next ${politics.executive === "presidential" ? "election of the house" : "national election"} ${politics.nextElection}${pause ? ` – ${pause}` : ""}`
      : "no election scheduled";
  const lines = [
    "",
    `PLAYER'S DOMESTIC POLITICS: ${politics.regime || "the regime of the date"}; unrest ${politics.unrest}/100; ${vote}`,
    `Loyalty of the pillars of power (0–100): army ${loyaltyOf(politics).army}, police ${loyaltyOf(politics).police}, security services ${loyaltyOf(politics).security}, elites ${loyaltyOf(politics).elites}${politics.loyaltyWas ? ` (a turn ago: ${PILLARS.map((k) => politics.loyaltyWas![k]).join(", ")})` : ""}`,
    describeLaws(politics.laws),
    politics.executive === "presidential"
      ? `Executive: a president elected by the people apart from the house${politics.nextPresidential ? `; the next presidential election ${politics.nextPresidential}` : ""}. The engine counts that election and tells you its result when it falls; an election of the house changes its seats only – never the president or who governs.`
      : "",
    ...more,
    house
      ? `Parliament: ${house.name}, ${house.seats} seats${house.threshold !== undefined ? `, threshold ${house.threshold}%` : ""}${house.system ? `, ${HOUSE_KIND_WORDS[house.system]}` : ""}; the government (ruling party and coalition) holds ${held} — a majority needs ${majority}${held >= majority ? "" : ": THE GOVERNMENT HAS NO MAJORITY and must bargain for every law"}${house.summoned ? `. THE GOVERNMENT CALLED THIS PARLIAMENT ON ${house.summoned}, where none sat: the engine seated it (the seats below stand) – show how the country, the parties and the street take it, and do not dissolve it again without a cause in the story` : ""}`
      : politics.parliamentGone
        ? `Parliament: none sits${politics.parliamentGone.name ? ` – ${politics.parliamentGone.name} was dissolved on ${politics.parliamentGone.date}` : ""}; laws come by decree. Give politics.parliament only if one is elected or convened again.`
      : politics.parties.length
        ? "Parliament: not described yet — give politics.parliament (name, seats, threshold) and each party's seats this turn, or \"parliament\": null if none sits under this regime."
        : "",
    politics.parties.length
      ? "Parties (name | short | leader | ideology | support % | seats | status | economy left-right, authoritarian-liberal, open-nationalist on -10..10 | support change last turn):"
      : "Parties: not described yet — add the ones that matter in politics.parties when they act.",
    ...politics.parties.map(
      (p) =>
        `- ${p.name} | ${p.short ?? "-"} | ${p.leader ?? "-"} | ${p.ideology} | ${p.support}% | ${p.seats ?? "?"} | ${p.status} | ${p.stance.economy}, ${p.stance.freedom}, ${p.stance.nation} | ${p.trend && p.trend > 0 ? "+" : ""}${p.trend ?? 0}`,
    ),
  ].filter((l, i) => i === 0 || l !== "");
  if (politics.plots.length) {
    lines.push("Plots against the government (title | by | kind | strength 0-100 | known to the government):");
    for (const p of politics.plots) lines.push(`- ${p.title} | ${p.by} | ${p.kind} | ${p.strength} | ${p.known ? "known" : "secret"}${p.cabinet ? ` | ${CABINET_PLOT}` : ""}`);
  }
  return lines;
}

/** How a plot inside the cabinet reads for the game master: the engine's, striking only when its dice say so. */
export const CABINET_PLOT = "inside the cabinet: the engine's – it strikes only when the CABINET lines say STRIKES NOW; never report an overthrow for it otherwise";
