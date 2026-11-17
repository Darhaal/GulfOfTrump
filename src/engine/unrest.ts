import { z } from "zod";
import { leaderOf } from "./people";
import { loyaltyOf } from "./politics";
import type { AppliedChange, CountryState, Defeat, GameState, Protest } from "./types";
import { PROTEST_STAGES } from "./types";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The street and the fall of a government. Protests — against the player's
 * government or any other — climb a ladder (rallies, strikes, riots, an
 * uprising) one step a turn at most, or are dispersed, met with concessions,
 * or fade. Each has a size, public support, an organisation, maybe a foreign
 * backer, and its dead. A government falls only when it is weak: unrest is
 * high, an uprising is in the streets, plotters are ready, or the army or
 * police have stopped obeying — and with the army and police loyal, only a
 * coup from inside can bring it down. Otherwise an overthrow the model
 * reports was an attempt that failed. A government that loses all its land
 * is not overthrown: it goes into exile and fights on.
 */

const shortText = z.string().trim().max(300);

export const PROTEST_OUTCOMES = ["active", "dispersed", "conceded", "faded", "won"] as const;

/** What a turn says about protests (merged into OutcomeSchema as `protests`). */
export const protestsField = z
  .array(
    z.object({
      title: shortText.min(1),
      stage: z.enum(PROTEST_STAGES).catch("rally").default("rally"),
      size: z.number().finite().min(0).catch(0).default(0),
      where: z.array(z.string().trim().min(1).max(120)).max(8).default([]),
      demands: shortText.default(""),
      by: shortText.optional(),
      // Whose government it stands against (the player's when missing), and who backs it from abroad.
      country: z.string().trim().max(80).optional(),
      backer: z.string().trim().max(80).optional(),
      support: z.number().finite().optional().catch(undefined),
      organisation: z.number().finite().optional().catch(undefined),
      // Protesters killed in this period.
      killed: z.number().finite().optional().catch(undefined),
      outcome: z.enum(PROTEST_OUTCOMES).catch("active").default("active"),
    }),
  )
  .max(10)
  .default([]);

/** The player's government overthrown, as the model reports it (merged into OutcomeSchema as `overthrow`). */
export const overthrowField = z
  .object({
    // A model asked to leave the field out when nothing happened still fills it in now and then ("nobody, there was no coup"): only an explicit yes counts.
    happened: z.literal(true),
    how: z.enum(["coup", "revolution", "uprising", "deposed"]).catch("coup"),
    by: shortText.min(1),
    leader: shortText.optional(),
    government: shortText.optional(),
    note: z.string().trim().max(2000).default(""),
  })
  .optional()
  .catch(undefined);

/** Where a government can fall: unrest at or above this. */
export const FALL_UNREST = 65;
/** A coup plot at least this strong can bring a government down whatever the street. */
export const FALL_PLOT = 60;

/** Loyalty at which the army or police stop obeying; at or above the second they hold the line. */
export const DEFECT_LOYALTY = 25;
export const LOYAL = 70;

/** Protests against the player's own government. */
export const ownProtests = (protests: Protest[] | undefined, player: string) => (protests ?? []).filter((p) => !p.country || p.country === player);

/** Why the player's government can fall this turn, or why not: each test canFall makes, as the state stands. */
export interface FallReading {
  can: boolean;
  unrest: number;
  uprising: boolean;
  /** A coup plot of FALL_PLOT or more outside the cabinet (the cabinet's own plots strike by the engine's dice: engine/intrigue.ts). */
  coup: boolean;
  /** Riots or a rising with the army or the police at DEFECT_LOYALTY or below. */
  defecting: boolean;
  army?: number;
  police?: number;
  /** The army and the police both at LOYAL or more: the street alone cannot bring the government down. */
  shielded: boolean;
}

export function fallReading(state: Pick<GameState, "politics" | "protests" | "player">): FallReading {
  const own = ownProtests(state.protests, state.player);
  const loyalty = state.politics ? loyaltyOf(state.politics) : null;
  const coup = (state.politics?.plots ?? []).some((p) => p.kind === "coup" && !p.cabinet && p.strength >= FALL_PLOT);
  const violent = own.some((p) => p.stage === "riot" || p.stage === "uprising");
  const unrest = state.politics?.unrest ?? 0;
  const uprising = own.some((p) => p.stage === "uprising");
  const defecting = Boolean(loyalty && violent && Math.min(loyalty.army, loyalty.police) <= DEFECT_LOYALTY);
  const weak = unrest >= FALL_UNREST || uprising || coup || defecting;
  const shielded = Boolean(loyalty && loyalty.army >= LOYAL && loyalty.police >= LOYAL);
  return { can: weak && (!shielded || coup), unrest, uprising, coup, defecting, ...(loyalty ? { army: loyalty.army, police: loyalty.police } : {}), shielded };
}

/**
 * Whether the player's government is weak enough to be overthrown this
 * turn: unrest, an uprising, ready plotters, or forces that no longer obey.
 * A loyal army and police shield it from the street: then only a coup can.
 * The cabinet's own plots do not count: they strike by the engine's dice,
 * which reach applyOverthrow directly (engine/intrigue.ts).
 */
export const canFall = (state: Pick<GameState, "politics" | "protests" | "player">): boolean => fallReading(state).can;

/**
 * The fall test in a line for the game master, read from the state before the
 * turn, so the story narrates a fall only where the engine will let it stand.
 */
export function fallLine(state: Pick<GameState, "politics" | "protests" | "player">): string {
  const r = fallReading(state);
  const pillars = r.army !== undefined ? `army ${r.army}, police ${r.police}` : "the army and police as the regime keeps them";
  const why = [
    r.unrest >= FALL_UNREST ? `unrest ${r.unrest} (${FALL_UNREST} or more)` : "",
    r.uprising ? "an uprising in the streets" : "",
    r.coup ? `a coup plot of strength ${FALL_PLOT} or more` : "",
    r.defecting ? `riots with the army or police at ${DEFECT_LOYALTY} or below` : "",
  ].filter(Boolean);
  if (r.can) return `CAN THE GOVERNMENT FALL THIS PERIOD: YES, if events bring it down – ${why.join(", ")}; ${pillars}${r.shielded ? " (loyal, but a coup plot can still strike)" : ""}.`;
  if (why.length && r.shielded) return `CAN THE GOVERNMENT FALL THIS PERIOD: NO – ${why.join(", ")}, but ${pillars}: both loyal (${LOYAL} or more), the street alone cannot bring it down; an attempt fails.`;
  return `CAN THE GOVERNMENT FALL THIS PERIOD: NO – unrest ${r.unrest} (below ${FALL_UNREST}), no uprising, no coup plot of ${FALL_PLOT} or more outside the cabinet; ${pillars}. An attempt fails.`;
}

const rank = (stage: Protest["stage"]) => PROTEST_STAGES.indexOf(stage);

/**
 * How organised a protest born this turn may be: a crowd that came out on its own is loose; one an organisation the country
 * knows leads (a party of its politics, ctx.organised) may start as organised as that organisation – Solidarity's strikes in
 * August 1980 came out of the free trade unions' committees; Minsk's crowds of August 2020 had no one leading them.
 */
const NEW_ORGANISED = 20;
const LED_ORGANISED = 30;
/**
 * Of a country's restless people, the share a new protest brings out in its first turn, thousands: a tenth – Minsk's
 * crowds of August 2020 were some 200,000 of 9.4 million, Hong Kong's first great march of June 2019 a million of 7.5
 * million, and the larger ones came as the protest grew (an existing protest grows at most fourfold a turn). Twice where
 * protesters were killed as it began. At least a few thousand: a narrow cause still gets a rally out.
 */
const NEW_SIZE_SHARE = 0.1;
const NEW_SIZE_FLOOR = 5;

/**
 * The band a new protest's support, organisation and size start in, from their causes (ctx.unrest, ctx.people, the
 * trigger): no more of the people behind it than are restless in its country, a step more (ctx.swing, widened on a turn of
 * a shock) – twice that where protesters were killed as it began, the outrage of a Bloody Sunday; organisation as above;
 * and no more in the streets than a tenth of the restless (NEW_SIZE_SHARE), twice that after killings. Nothing below: a
 * narrow cause in a restless country may have few behind it. From the PM's reviews of 16 November: a new protest's figures
 * were still the game master's while an existing one's moved by a step (R5: its size too).
 */
export function newProtestBand(
  u: { by?: string; country?: string; killed?: number },
  ctx: {
    swing?: number;
    unrest?: (country: string | undefined) => number | undefined;
    organised?: (by: string, country: string | undefined) => boolean;
    people?: (country: string | undefined) => number | undefined;
  },
): { support: number; organisation: number; size?: number } | null {
  if (ctx.swing === undefined) return null;
  const unrest = ctx.unrest?.(u.country);
  const trigger = u.killed && u.killed > 0 ? 2 : 1;
  const led = Boolean(u.by && ctx.organised?.(u.by, u.country));
  const people = ctx.people?.(u.country);
  return {
    support: unrest === undefined ? 100 : Math.min(100, Math.round(unrest + ctx.swing * trigger)),
    organisation: Math.min(100, Math.round(NEW_ORGANISED + (led ? LED_ORGANISED : 0) + ctx.swing)),
    ...(people !== undefined && unrest !== undefined ? { size: Math.max(NEW_SIZE_FLOOR, Math.round(people * (Math.max(0, unrest) / 100) * NEW_SIZE_SHARE * trigger)) } : {}),
  };
}

/**
 * Updates the protests by title: new ones join, the stage moves (each step
 * up is logged), settled ones leave the list. Places are province ids the
 * state knows; `resolve` turns a name into an id.
 */
export function applyProtests(
  current: Protest[],
  changes: z.infer<typeof protestsField>,
  // `swing`: how far the game master may move a protest's support and organisation this turn (role.ts maxShift, wider on a turn of a shock);
  // `unrest`, `organised` and `people`: a new protest's causes – its country's unrest (the player's when missing), whether who
  // leads it is an organisation of that country, and its people, thousands.
  ctx: {
    turn: number;
    to: string;
    resolve: (place: string) => string | undefined;
    player?: string;
    exists?: (tag: string) => boolean;
    swing?: number;
    unrest?: (country: string | undefined) => number | undefined;
    organised?: (by: string, country: string | undefined) => boolean;
    people?: (country: string | undefined) => number | undefined;
    // `share`: the turn's part of a week, below a week (engine/turnTime.ts); `rise`: whether a protest may climb a step this turn.
    share?: number;
    rise?: (id: string) => boolean;
  },
  applied: AppliedChange[],
): Protest[] {
  let list = current.map((p) => ({ ...p }));
  const known = (tag: string | undefined) => (tag && (ctx.exists?.(tag) ?? true) ? tag : undefined);
  const pct = (v: number | undefined) => (v === undefined ? undefined : Math.max(0, Math.min(100, Math.round(v))));
  // The turn's part of a week below a week (engine/turnTime.ts): those killed in it are no more than that part of the crowd.
  const share = ctx.share ?? 1;
  const killedIn = (killed: number, size: number) => (share < 1 ? Math.min(killed, size * 1000 * share) : killed);
  changes.forEach((u, i) => {
    const needle = u.title.trim().toLowerCase();
    const existing = list.find((p) => p.title.trim().toLowerCase() === needle);
    const where = [...new Set(u.where.map(ctx.resolve).filter((id): id is string => Boolean(id)))];
    const country = known(u.country);
    const backer = known(u.backer);
    if (u.outcome !== "active") {
      if (existing) {
        list = list.filter((p) => p !== existing);
        applied.push({ kind: "protest", title: existing.title, change: u.outcome });
      }
      return;
    }
    if (!existing) {
      // A new protest starts no higher than riots: an uprising needs a turn of building.
      const stage = rank(u.stage) > rank("riot") ? "riot" : u.stage;
      const band = newProtestBand({ by: u.by, country, killed: u.killed }, ctx);
      const support = pct(u.support) === undefined || !band ? pct(u.support) : Math.min(pct(u.support)!, band.support);
      const organisation = pct(u.organisation) === undefined || !band ? pct(u.organisation) : Math.min(pct(u.organisation)!, band.organisation);
      list.push({
        id: `protest-${ctx.turn}-${i + 1}`,
        title: u.title,
        stage,
        size: Math.round(band?.size !== undefined ? Math.min(u.size, band.size) : u.size),
        where,
        demands: u.demands,
        ...(u.by ? { by: u.by } : {}),
        since: ctx.to,
        ...(country && country !== ctx.player ? { country } : {}),
        ...(backer ? { backer } : {}),
        ...(support !== undefined ? { support } : {}),
        ...(organisation !== undefined ? { organisation } : {}),
        ...(u.killed ? { killed: Math.max(0, Math.round(killedIn(u.killed, Math.round(band?.size !== undefined ? Math.min(u.size, band.size) : u.size)))) } : {}),
      });
      applied.push({ kind: "protest", title: u.title, change: "new" });
      return;
    }
    // One step up the ladder a turn at most (a turn shorter than a week, by its part of a week); down as far as it goes.
    const step = ctx.rise && !ctx.rise(existing.id) ? 0 : 1;
    const stage = rank(u.stage) > rank(existing.stage) + step ? PROTEST_STAGES[rank(existing.stage) + step] : u.stage;
    if (rank(stage) > rank(existing.stage)) applied.push({ kind: "protest", title: existing.title, change: stage });
    existing.stage = stage;
    // A crowd grows fast, but not from nothing to a nation in a month.
    const size = Math.round(Math.min(u.size, existing.size * 4 ** share + 50 * share));
    existing.grew = size - existing.size;
    existing.size = size;
    if (where.length) existing.where = where;
    if (u.demands) existing.demands = u.demands;
    if (u.by) existing.by = u.by;
    if (backer) existing.backer = backer;
    // Its support and organisation move by a swing at most: a crowd's sympathy and its committees are not made in a month.
    const swung = (wanted: number | undefined, was: number | undefined) => (wanted === undefined || was === undefined || ctx.swing === undefined ? wanted : clamp(wanted, was - ctx.swing, was + ctx.swing));
    if (pct(u.support) !== undefined) existing.support = swung(pct(u.support), existing.support);
    if (pct(u.organisation) !== undefined) existing.organisation = swung(pct(u.organisation), existing.organisation);
    if (u.killed && u.killed > 0) existing.killed = (existing.killed ?? 0) + Math.round(killedIn(u.killed, size));
  });
  return list;
}

/**
 * Sets a defeat when the government falls and the engine allows it; otherwise logs a failed attempt. `struck`: the
 * engine's own dice already decided the fall (a cabinet plot that strikes and succeeds, engine/intrigue.ts), so the
 * government's weakness is not asked again.
 */
export function applyOverthrow(
  next: GameState,
  overthrow: NonNullable<z.infer<typeof overthrowField>>,
  ctx: { turn: number; to: string; struck?: boolean },
  applied: AppliedChange[],
): void {
  if (next.defeat && !next.defeat.continued) return;
  if (!ctx.struck && !canFall(next)) {
    applied.push({ kind: "plot", title: overthrow.by, change: "foiled" });
    return;
  }
  const player: CountryState = next.countries[next.player];
  // A player in opposition, a minister or a general is not the government: its fall changes who governs, and the player stays where they are (engine/role.ts, engine/fate.ts).
  if (next.role && next.role.kind !== "leader") {
    if (overthrow.leader) player.leader = overthrow.leader;
    if (overthrow.government) player.government = overthrow.government;
    next.protests = (next.protests ?? []).filter((p) => p.country);
    if (next.politics) next.politics = { ...next.politics, plots: [] };
    applied.push({ kind: "overthrown", how: overthrow.how, by: overthrow.by });
    return;
  }
  // The leader who falls, kept for the player's choice: to play on with the country, or with them in opposition.
  const fallen = leaderOf(next, next.player);
  const party = next.politics?.parties.find((p) => p.status === "ruling")?.name;
  // The regime text at the fall: a coup or a revolution pins the regime until the game master names another (engine/role.ts regimeNow).
  const defeat: Defeat = { date: ctx.to, turn: ctx.turn, how: overthrow.how, by: overthrow.by, note: overthrow.note, ...(fallen ? { fallen } : {}), ...(party ? { party } : {}), ...(next.politics ? { regime: next.politics.regime } : {}) };
  next.defeat = defeat;
  if (overthrow.leader) player.leader = overthrow.leader;
  if (overthrow.government) player.government = overthrow.government;
  // The old regime's street and plotters have had their day.
  next.protests = [];
  if (next.politics) next.politics = { ...next.politics, plots: [] };
  applied.push({ kind: "overthrown", how: overthrow.how, by: overthrow.by });
}

/**
 * A government with no land goes into exile — with an ally that still has
 * land if the model names none — and comes home once it holds a province
 * again.
 */
export function updateExile(next: GameState, hostHint: string | undefined, ctx: { to: string }, applied: AppliedChange[]): void {
  const tag = next.player;
  const country = next.countries[tag];
  if (!country || country.dormant) return;
  const holds = Object.values(next.regions).some((r) => r.controller === tag);
  if (holds) {
    if (country.exile) {
      delete country.exile;
      applied.push({ kind: "return", country: tag });
    }
    return;
  }
  if (country.exile) return;
  const landed = (t: string) => t !== tag && Object.values(next.regions).some((r) => r.controller === t);
  const friends = new Set<string>();
  for (const a of next.alliances) if (a.members.includes(tag)) a.members.forEach((m) => friends.add(m));
  for (const w of next.wars) {
    if (w.attackers.includes(tag)) w.attackers.forEach((m) => friends.add(m));
    if (w.defenders.includes(tag)) w.defenders.forEach((m) => friends.add(m));
  }
  const host = hostHint && next.countries[hostHint] && landed(hostHint) ? hostHint : [...friends].find(landed);
  country.exile = { since: ctx.to, ...(host ? { host } : {}) };
  applied.push({ kind: "exile", country: tag, ...(host ? { host } : {}) });
}

/**
 * Protests abroad against a government that no longer rules any land – its
 * country conquered, annexed or gone, or its rulers in exile – end: there is
 * no one left for the crowd to stand against. What the people of the land
 * think of their new rulers is the occupation's resistance (engine/warMeans.ts).
 */
export function endOrphanedProtests(next: Pick<GameState, "protests" | "regions" | "countries">, applied: AppliedChange[]): void {
  if (!next.protests?.some((p) => p.country)) return;
  const rulers = new Set(Object.values(next.regions).map((r) => r.owner));
  const ruling = (tag: string) => rulers.has(tag) && Boolean(next.countries[tag]) && !next.countries[tag].exile;
  const kept = next.protests.filter((p) => !p.country || ruling(p.country));
  for (const p of next.protests) if (!kept.includes(p)) applied.push({ kind: "protest", title: p.title, change: "gone" });
  if (kept.length) next.protests = kept;
  else delete next.protests;
}

/** The protests as the model reads them. */
export function describeProtests(protests: Protest[] | undefined, name: (id: string) => string, player = ""): string[] {
  if (!protests?.length) return [];
  const line = (p: Protest) =>
    `- ${p.title}${p.kind === "mobilisation" ? " (the families of the men under arms, raised by the engine: refer to it by this title; dispersed or conceded, it stays home a while, then rises again while the men are kept)" : ""} | ${p.stage} | ${p.size}${p.grew ? ` (${p.grew > 0 ? "+" : ""}${p.grew})` : ""} | ${p.where.map(name).join(", ") || "-"} | ${p.demands || "-"} | ${p.by ?? "-"} | support ${p.support ?? "?"}% | organisation ${p.organisation ?? "?"} | ${p.backer ? `backed by ${p.backer}` : "-"} | killed ${p.killed ?? 0}`;
  const own = ownProtests(protests, player);
  const abroad = protests.filter((p) => !own.includes(p));
  return [
    ...(own.length ? ["", "PROTESTS AGAINST THE GOVERNMENT (title | stage | thousands taking part (change) | where | demands | led by | public support | organisation 0–100 | foreign backer | killed so far):", ...own.map(line)] : []),
    ...(abroad.length ? ["", "PROTESTS ELSEWHERE (the same, against the government named):", ...abroad.map((p) => line(p).replace(/^- /, `- [${p.country}] `))] : []),
  ];
}


/** Words of a model that filled in an overthrow to say there was none. */
const NOTHING_HAPPENED = /никто|ніхто|nobody|no one|не было|не було|was no |there was no|did not happen|не произош|не відбул/i;

/**
 * Before overthrows needed an explicit "happened", a model's note that
 * nothing had happened could end the game. Such a defeat, in a save from
 * then, is dropped when the game opens.
 */
export function dropFalseDefeat<T extends Pick<GameState, "defeat">>(state: T): T {
  const d = state.defeat;
  if (!d || !NOTHING_HAPPENED.test(`${d.by} ${d.note}`)) return state;
  const next = { ...state };
  delete next.defeat;
  return next;
}
