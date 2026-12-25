import { z } from "zod";
import { daysBetween } from "./calendar";
import { governs } from "./governs";
import { DEFAULT_HELD } from "./held";
import { agreedSplit, landOwners } from "./occupation";
import { MOVEMENT_HISTORY, NATIONAL_SEEDS } from "./scenarios/movements";
import type { Alliance, AllianceSeed, AppliedChange, Armistice, GameState, RegionState, Scenario, Summit, SummitLine, Text, War } from "./types";

/**
 * Foreign policy beyond war and peace: truces with an end date, blocs of
 * three kinds (military alliances, pacts, organisations) with terms and a
 * term, the player's invitations to found one, and summits — planned ahead,
 * then held, with a record of what each leader said. A session of a bloc the
 * player belongs to is called by an order: the turn's game master names it
 * in `sessions`, and the engine schedules it for the player to attend at the
 * start of the next period. A summit or session the player's country takes
 * part in is never held without the player: it opens for the player to
 * attend and speak, the others answering in turn; one among other
 * governments only is reported by its outcome, without a transcript.
 */

export const BLOC_KINDS = ["alliance", "pact", "organization", "trade"] as const;
export type BlocKind = (typeof BLOC_KINDS)[number];

const tag = z.string().trim().min(1).max(80);
const shortText = z.string().trim().max(300);
const date = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/);

/** The parts of a turn's answer about foreign policy (merged into OutcomeSchema). */
export const foreignFields = {
  truces: z.array(z.object({ war: shortText.min(1), until: date, terms: shortText.optional() })).max(8).default([]),
  trucesEnded: z.array(z.object({ war: shortText.min(1) })).max(8).default([]),
  invitations: z
    .array(z.object({ proposal: shortText.min(1), country: tag, answer: z.enum(["accept", "decline"]).catch("decline"), note: shortText.default("") }))
    .max(24)
    .default([]),
  summits: z
    .array(
      z.object({
        title: shortText.min(1),
        place: shortText.default(""),
        date,
        participants: z.array(tag).default([]),
        agenda: shortText.default(""),
      }),
    )
    .max(4)
    .default([]),
  summitsHeld: z
    .array(
      z.object({
        summit: shortText.min(1),
        outcome: z.string().trim().max(2000).default(""),
        transcript: z
          .array(z.object({ country: tag, speaker: shortText.default(""), text: z.string().trim().min(1).max(1200) }))
          .max(20)
          .default([]),
      }),
    )
    .max(4)
    .default([]),
  // Sessions of blocs the player belongs to that the player's orders called this period.
  // Kept to the first MAX_SESSIONS when sanitized.
  sessions: z
    .array(z.object({ bloc: shortText.min(1), agenda: shortText.default("") }))
    .catch([])
    .default([]),
};

/** At most this many sessions an answer may call. */
export const MAX_SESSIONS = 2;

type ForeignRaw = { [K in keyof typeof foreignFields]: z.infer<(typeof foreignFields)[K]> };

/** A summit by id, or by its title in any language. */
export function findSummit(summits: Summit[] | undefined, key: string): Summit | undefined {
  const needle = key.trim().toLowerCase();
  return (summits ?? []).find((s) => s.id.toLowerCase() === needle || s.title.trim().toLowerCase() === needle);
}

/** A bloc by id, or by its name in any language; a shortened name only when it fits one bloc alone. */
export function findBloc(alliances: Alliance[], key: string): Alliance | undefined {
  const needle = key.trim().toLowerCase();
  const names = (a: Alliance) => (typeof a.name === "string" ? [a.name] : Object.values(a.name)).map((n) => n.toLowerCase());
  const exact = alliances.find((a) => a.id.toLowerCase() === needle) ?? alliances.find((a) => names(a).includes(needle));
  if (exact || needle.length < 3) return exact;
  const loose = alliances.filter((a) => names(a).some((n) => n.includes(needle) || needle.includes(n)));
  return loose.length === 1 ? loose[0] : undefined;
}

/** The same day a year on (the 28th for a 29 February). */
const nextYear = (date: string) => `${Number(date.slice(0, 4)) + 1}${date.slice(4) === "-02-29" ? "-02-28" : date.slice(4)}`;

/** Keeps what refers to wars, proposals, countries and summits that exist; a session only of a bloc the player belongs to, once each. */
export function sanitizeForeign(
  state: GameState,
  raw: ForeignRaw,
  findWar: (key: string) => boolean,
  exists: (tag: string) => boolean,
  /** Whether the turn lets a truce of this war be broken: the player's by its order, another's by a plan (engine/intentions.ts planGate); anyone's without it. */
  mayResume: (key: string) => boolean = () => true,
  /** Whether the turn lets this war pause: as a peace may end it (engine/outcome.ts); any without it. */
  mayPause: (key: string) => boolean = () => true,
): { result: ForeignRaw; dropped: number } {
  let dropped = 0;
  const keep = <T>(items: T[], ok: (item: T) => boolean) =>
    items.filter((item) => {
      const pass = ok(item);
      if (!pass) dropped += 1;
      return pass;
    });
  const proposal = (id: string) => (state.proposals ?? []).find((p) => p.id === id);
  return {
    result: {
      truces: keep(raw.truces, (t) => findWar(t.war) && t.until > state.date && mayPause(t.war)),
      // A truce is broken as a war is begun: not by the answer's word alone.
      trucesEnded: keep(raw.trucesEnded, (t) => findWar(t.war) && mayResume(t.war)),
      invitations: keep(raw.invitations, (i) => Boolean(proposal(i.proposal)?.invited.includes(i.country))),
      summits: keep(
        raw.summits.map((s) => ({ ...s, participants: [...new Set(s.participants.filter(exists))] })),
        (s) => s.participants.length >= 2 && s.date >= state.date,
      ),
      // Only summits among other governments, by their outcome: one the player is in waits for the player.
      summitsHeld: keep(
        raw.summitsHeld.map((h) => ({ ...h, transcript: [] })),
        (h) => {
          const s = findSummit(state.summits, h.summit);
          return s?.status === "planned" && !s.participants.includes(state.player);
        },
      ),
      sessions: keep(
        raw.sessions.map((s) => ({ ...s, bloc: findBloc(state.alliances, s.bloc)?.id ?? "" })),
        (s) => Boolean(state.alliances.find((a) => a.id === s.bloc)?.members.includes(state.player)),
      )
        .filter((s, i, list) => list.findIndex((o) => o.bloc === s.bloc) === i)
        .slice(0, MAX_SESSIONS),
    },
    dropped,
  };
}

/**
 * Applies truces, invitations and summits, then lets time run out: truces and
 * blocs whose term ends in this period expire, and a planned summit whose
 * date passed without it being held is marked missed. Returns the summits
 * held this turn, for the report.
 */
/**
 * The truces history agreed after the start date (WarSeed.truce.from), laid on their day in the historical mode as the game
 * master's are (applyForeign): the UN truce in Yemen of 2 April 2022. And the ceasefires history agreed in the wars of the
 * engine's own risings (MOVEMENT_HISTORY "ceasefire"): Transnistria's of 21 July 1992 on whatever war the rising is
 * fighting its state that day – the outcome up to then is the engine's. Not in a war already under a truce (an armistice
 * of the engine's, engine/intentions.ts, or the game master's) or over, nor one the player's government fights: its
 * truces are its own to make. In the free mode the war runs its own course; a truce already in force on the start date is
 * the start's, in both modes (engine/setup.ts). `only` keeps it to the wars the turn's risings began (engine/outcome.ts).
 */
export function historyTruces(next: GameState, scenario: Pick<Scenario, "wars" | "startDate">, days: { from: string; to: string }, applied: AppliedChange[], only?: (war: War) => boolean): void {
  for (const { war, truce } of trucesDue(next, scenario, days)) {
    if (only && !only(war)) continue;
    war.truce = { until: truce.until, ...(truce.terms ? { terms: truce.terms } : {}), since: truce.from };
    applied.push({ kind: "truce", war: war.id, name: war.name, until: truce.until });
  }
}

/**
 * The blocs history founded after the start date, each founded on its day in the historical mode, and the states that joined
 * one after (AllianceSeed.joined), each on its day: ASEAN of the Bangkok Declaration of 8 August 1967 in a game of 1964,
 * Brunei in it on 7 January 1984. A founder that is not a state that day stays out; one at war with another founder waits
 * (Alliance.waiting) and joins once at peace with every member and every founder still waiting, as Indonesia and Malaysia signed the declaration a year
 * after the Bangkok Agreement of 11 August 1966 ended the Confrontation. A state at war with a member does not join. In the
 * free mode the world after the start date is its own.
 */
export function historyTreaties(next: GameState, scenario: Pick<Scenario, "alliances" | "startDate">, days: { from: string; to: string }, applied: AppliedChange[]): void {
  if (next.mode !== "historical") return;
  const due = (day: string) => day > scenario.startDate && day > days.from && day <= days.to;
  const atWar = (a: string, b: string) => next.wars.some((w) => (w.attackers.includes(a) && w.defenders.includes(b)) || (w.attackers.includes(b) && w.defenders.includes(a)));
  const state = (tag: string) => Boolean(next.countries[tag]) && !next.countries[tag].exile;
  for (const seed of scenario.alliances) {
    if (seed.allExcept) continue;
    if (due(seed.since) && !next.alliances.some((a) => a.id === seed.id)) {
      const founders = seed.members.filter(state);
      const members = founders.filter((m) => !founders.some((x) => x !== m && atWar(m, x)));
      const waiting = founders.filter((m) => !members.includes(m));
      if (members.length >= 2) {
        next.alliances.push({
          id: seed.id,
          name: seed.name,
          members,
          since: seed.since,
          ...(seed.kind ? { kind: seed.kind } : {}),
          ...(seed.terms ? { terms: seed.terms } : {}),
          ...(seed.until ? { until: seed.until } : {}),
          ...(waiting.length ? { waiting } : {}),
        });
        applied.push({ kind: "alliance", alliance: seed.id, name: seed.name, members: [...members] });
        continue;
      }
    }
    const bloc = next.alliances.find((a) => a.id === seed.id);
    if (!bloc) continue;
    // A waiting founder joins at peace with the members and with the founders still waiting: not one side of their war first.
    const pending = [...(bloc.waiting ?? [])];
    for (const tag of pending) {
      if (state(tag) && [...bloc.members, ...pending].some((m) => m !== tag && atWar(m, tag))) continue;
      bloc.waiting = bloc.waiting!.filter((x) => x !== tag);
      if (!bloc.waiting.length) delete bloc.waiting;
      if (!state(tag) || bloc.members.includes(tag)) continue;
      bloc.members.push(tag);
      applied.push({ kind: "accession", alliance: bloc.id, name: bloc.name, country: tag });
    }
    for (const [tag, day] of Object.entries(seed.joined ?? {}).sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]))) {
      if (!due(day) || !state(tag) || bloc.members.includes(tag) || bloc.members.some((m) => atWar(m, tag))) continue;
      bloc.members.push(tag);
      applied.push({ kind: "accession", alliance: bloc.id, name: bloc.name, country: tag });
    }
  }
}

/**
 * The share of the turn each war history pauses inside it is fought: the days before its truce's date of the days the turn
 * covers (UN truce in Yemen, 2 April 2022, on a turn of 24 March – 24 April: 8 of 31). Its fronts move as in a turn that
 * long (engine/fronts.ts frontMoves), not the whole month before the truce is laid at the turn's end.
 */
export function historyTruceParts(state: GameState, scenario: Pick<Scenario, "wars" | "startDate">, days: { from: string; to: string }): Map<string, number> {
  const total = daysBetween(days.from, days.to);
  return new Map(trucesDue(state, scenario, days).map(({ war, truce }) => [war.id, total > 0 ? Math.max(0, daysBetween(days.from, truce.from) - 1) / total : 0]));
}

function trucesDue(state: GameState, scenario: Pick<Scenario, "wars" | "startDate">, days: { from: string; to: string }) {
  if (state.mode !== "historical") return [];
  const seeded = scenario.wars.flatMap((seed) => {
    const t = seed.truce;
    if (!t?.from || t.from <= scenario.startDate || t.from <= days.from || t.from > days.to || t.until <= t.from) return [];
    const war = state.wars.find((w) => w.id === seed.id);
    return war && !war.truce ? [{ war, truce: { ...t, from: t.from } }] : [];
  });
  return [...seeded, ...risingCeasefires(state, scenario, days)];
}

/**
 * The ceasefires of history's steps due this turn (MOVEMENT_HISTORY "ceasefire"), each on every war its movement fights a
 * state the step names, the player's government on neither side. An open-ended ceasefire is laid for a year, the term
 * applyForeign carries a truce on by while it holds; unbroken for FROZEN_YEARS it freezes the war on its line.
 */
function risingCeasefires(state: GameState, scenario: Pick<Scenario, "startDate">, days: { from: string; to: string }) {
  return Object.entries(MOVEMENT_HISTORY).flatMap(([id, steps]) => {
    const tag = NATIONAL_SEEDS.find((s) => s.id === id)?.tag;
    return steps.flatMap((x) => {
      if (x.what !== "ceasefire" || !tag || x.day <= scenario.startDate || x.day <= days.from || x.day > days.to) return [];
      const wars = state.wars.filter((w) => {
        const sides = [w.attackers, w.defenders];
        return !w.truce && sides.some((side, i) => side.includes(tag) && sides[1 - i].some((t) => x.of.includes(t))) && !sides.flat().includes(state.player);
      });
      return wars.map((war) => ({ war, truce: { from: x.day, until: nextYear(x.day), ...(x.terms ? { terms: x.terms } : {}) } }));
    });
  });
}

export function applyForeign(
  next: GameState,
  foreign: ForeignRaw,
  ctx: { from: string; to: string; days?: { from: string; to: string }; turn: number; findWar: (key: string) => GameState["wars"][number] | undefined },
  applied: AppliedChange[],
): string[] {
  for (const t of foreign.truces) {
    const war = ctx.findWar(t.war);
    if (!war) continue;
    // A truce renewed keeps the day the guns fell silent, and whether the player ever agreed to it.
    war.truce = { until: t.until, ...(t.terms ? { terms: t.terms } : {}), since: war.truce?.since ?? ctx.to, ...(war.truce?.unasked ? { unasked: true } : {}) };
    applied.push({ kind: "truce", war: war.id, name: war.name, until: t.until });
  }
  for (const t of foreign.trucesEnded) {
    const war = ctx.findWar(t.war);
    if (!war?.truce) continue;
    delete war.truce;
    applied.push({ kind: "truce-ended", war: war.id, name: war.name });
  }

  // Invitations: a bloc is founded with everyone who accepted.
  const answers = new Map<string, { accept: string[]; decline: string[] }>();
  for (const i of foreign.invitations) {
    const entry = answers.get(i.proposal) ?? { accept: [], decline: [] };
    (i.answer === "accept" ? entry.accept : entry.decline).push(i.country);
    answers.set(i.proposal, entry);
  }
  for (const [id, { accept, decline }] of answers) {
    const proposal = (next.proposals ?? []).find((p) => p.id === id);
    if (!proposal) continue;
    for (const country of accept) applied.push({ kind: "invitation", name: proposal.name, country, answer: "accept" });
    for (const country of decline) applied.push({ kind: "invitation", name: proposal.name, country, answer: "decline" });
    if (accept.length) {
      const blocId = `b${ctx.turn}-${id}`;
      next.alliances.push({
        id: blocId,
        name: proposal.name,
        members: [next.player, ...accept],
        since: ctx.from,
        kind: proposal.kind,
        ...(proposal.terms ? { terms: proposal.terms } : {}),
        founder: next.player,
      });
      applied.push({ kind: "alliance", alliance: blocId, name: proposal.name });
    }
    // Answered by everyone invited: the proposal is settled.
    if (proposal.invited.every((c) => accept.includes(c) || decline.includes(c)) || accept.length) {
      next.proposals = (next.proposals ?? []).filter((p) => p.id !== id);
    }
  }

  foreign.summits.forEach((s, i) => {
    // A meeting the player is in, dated inside the period just played, moves to the next one's first day: the player never had the chance to attend.
    const date = s.participants.includes(next.player) && s.date < ctx.to ? ctx.to : s.date;
    const summit: Summit = { id: `s${ctx.turn}-${i + 1}`, title: s.title, place: s.place, date, participants: s.participants, agenda: s.agenda, by: "world", status: "planned" };
    next.summits = [...(next.summits ?? []), summit];
    applied.push({ kind: "summit-planned", summit: summit.id, title: summit.title, date: summit.date });
  });

  // Sessions the player's orders called: on the next period's first day, for the player to attend.
  foreign.sessions.forEach((s, i) => {
    const bloc = next.alliances.find((a) => a.id === s.bloc);
    if (!bloc?.members.includes(next.player)) return;
    const title = typeof bloc.name === "string" ? bloc.name : bloc.name.en;
    const summit: Summit = {
      id: `s${ctx.turn}-c${i + 1}`,
      title,
      place: "",
      date: ctx.to,
      participants: bloc.members.filter((m) => next.countries[m]),
      ...(s.agenda ? { agenda: s.agenda } : {}),
      by: "player",
      status: "planned",
      live: true,
      bloc: bloc.id,
    };
    next.summits = [...(next.summits ?? []), summit];
    applied.push({ kind: "summit-planned", summit: summit.id, title: summit.title, date: summit.date });
  });

  const held: string[] = [];
  for (const h of foreign.summitsHeld) {
    const summit = findSummit(next.summits, h.summit);
    if (!summit || summit.status !== "planned" || summit.participants.includes(next.player)) continue;
    summit.status = "held";
    summit.outcome = h.outcome;
    held.push(summit.id);
  }

  // Time runs out for a bloc's term – not for a truce. A ceasefire does not become a war again by the calendar: its term is
  // carried a year on, and the guns stay silent until a side breaks it (the player's order, a plan of the engine's, or the answer
  // where the turn allows it). From a long game of 1991: a truce of the third turn had run out by the fifteenth, and the war with
  // Kazakhstan was being fought again with nobody having decided it.
  for (const war of next.wars) {
    if (!war.truce || war.truce.until >= ctx.to) continue;
    let until = war.truce.until;
    while (until < ctx.to) until = nextYear(until);
    war.truce = { ...war.truce, until };
    applied.push({ kind: "truce", war: war.id, name: war.name, until, prolonged: true });
  }
  // A truce unbroken for FROZEN_YEARS freezes its war on the line held (freezeWar); a civil war's freezes with the civil
  // war itself (engine/civilWar.ts). A truce from a save before its day was kept is counted from now.
  for (const war of [...next.wars]) {
    if (!war.truce) continue;
    if (!war.truce.since) war.truce = { ...war.truce, since: ctx.to };
    if ((next.civilWars ?? []).some((c) => !c.end && c.war === war.id)) continue;
    if (!endsByAge(next, war, ctx.to) || unsigned(next, war)) continue;
    freezeWar(next, war, applied, underBothBombs(next, war));
  }
  // A bloc's term and a summit's day are reckoned by the days the turn covers (calendar.ts turnDays).
  const last = (ctx.days ?? ctx).to;
  const expired = next.alliances.filter((a) => a.until && a.until < last);
  for (const a of expired) applied.push({ kind: "alliance-ended", alliance: a.id, name: a.name, members: [...a.members] });
  next.alliances = next.alliances.filter((a) => !(a.until && a.until < last));
  for (const s of next.summits ?? []) if (s.status === "planned" && s.date < last && !held.includes(s.id)) s.status = "missed";
  return held;
}

/**
 * Whether a province one side of an ended war holds of the other's goes back to its owner (endWar): in a civil war all of
 * it, otherwise what a side with land of its own holds – a landless rising keeps what it holds. The briefing's preview of a
 * peace (engine/intentions.ts peaceSettlement) counts by the same rule.
 */
export const goesBack = (r: Pick<RegionState, "owner" | "controller">, sides: ReadonlySet<string>, civil: boolean, landed: ReadonlySet<string>): boolean =>
  r.controller !== r.owner && sides.has(r.controller) && sides.has(r.owner) && (civil || landed.has(r.controller));

/**
 * A war ends: it leaves the list, and occupied land and contested provinces
 * between its sides go back to their owners unless the treaty annexed them,
 * which the turn reports as annex transfers. A holder that owns no land keeps
 * what it holds, its owner kept (engine/occupation.ts landOwners): the Houthis
 * kept Saada and Sanaa by the agreement of 21 September 2014. Where such a holder
 * only contests a province, it takes it if it holds the majority of it, and its
 * share elsewhere goes back: the province-grain stand-in for a line of contact
 * (a line frozen as it stands is a truce's, which keeps the fronts). A civil
 * war's own end decides its land (engine/civilWar.ts).
 */
export function endWar(next: GameState, war: War, applied: AppliedChange[]): void {
  next.wars = next.wars.filter((w) => w.id !== war.id);
  applied.push({ kind: "peace", war: war.id, name: war.name, sides: [...war.attackers, ...war.defenders] });
  const sides = new Set([...war.attackers, ...war.defenders]);
  const civil = (next.civilWars ?? []).some((c) => c.war === war.id);
  const landed = landOwners(next.regions);
  endArmistices(next, war);
  for (const [id, region] of Object.entries(next.regions)) {
    if (goesBack(region, sides, civil, landed)) {
      region.controller = region.owner;
      delete region.behind;
    } else if (region.controller !== region.owner && sides.has(region.controller) && sides.has(region.owner)) delete region.behind;
    // A line drawn by agreement outlives the war fought across it (occupation.ts agreedSplit).
    if (region.contested && sides.has(region.contested) && sides.has(region.controller) && !agreedSplit(next, id, region.contested, region.controller)) {
      if (!civil && !landed.has(region.contested) && (region.held ?? DEFAULT_HELD) > 50) {
        region.controller = region.contested;
        delete region.behind;
      }
      delete region.contested;
      delete region.held;
      delete region.taken;
    }
  }
}

/** The provinces held across an armistice `tag` makes with `enemies`: of its land by them, or of theirs by it, sorted. */
export function armisticeLand(state: Pick<GameState, "regions">, tag: string, enemies: readonly string[]): string[] {
  const them = new Set(enemies);
  return Object.entries(state.regions)
    .filter(([, r]) => r.controller !== r.owner && ((r.owner === tag && them.has(r.controller)) || (r.controller === tag && them.has(r.owner))))
    .map(([id]) => id)
    .sort();
}

/** Whether a province is held across an armistice on record, by one of its two sides of the other's land. */
export const acrossArmistice = (a: Armistice, r: Pick<RegionState, "owner" | "controller">) =>
  r.controller !== r.owner && ((r.owner === a.tag && a.with.includes(r.controller)) || (r.controller === a.tag && a.with.includes(r.owner)));

/**
 * The land held across its members' armistices (War.armistices) is settled as its war ends, as the land between its sides
 * is: what the peace gave the holder is its own already (engine/armisticeClaims.ts), and the rest goes back to its owner –
 * nothing stays held with no war and no record. At a war frozen on its line too: no line of contact runs between an armistice's two sides.
 * France's north was freed by 1944; Constantinople, held since Mudros, was given back after Lausanne in 1923. Mutates `next`.
 */
function endArmistices(next: GameState, war: Pick<War, "armistices">): void {
  for (const a of war.armistices ?? []) {
    for (const id of a.land) {
      const region = next.regions[id];
      if (!region || !acrossArmistice(a, region) || atWarNow(next, region.controller, region.owner)) continue;
      region.controller = region.owner;
      delete region.behind;
    }
  }
}

/**
 * A side that leaves a war its partners fight on settles the armistices it has in it, as the war's end would: the land held
 * across them between it and the other goes back, and the record goes, or loses its name where a member made its armistice
 * with several. Armistices between others stay as they are. Germany out of the war of 1939 gives back northern France, held
 * since France's own armistice, though Italy fights on. Mutates `next`.
 */
export function endArmisticesOf(next: GameState, war: War, leaver: string): void {
  const all = war.armistices ?? [];
  endArmistices(next, { armistices: all.flatMap((a) => (a.tag === leaver ? [a] : a.with.includes(leaver) ? [{ ...a, with: [leaver] }] : [])) });
  const kept = all.flatMap((a) => {
    const others = a.with.filter((t) => t !== leaver);
    return a.tag === leaver || !others.length ? [] : [{ ...a, with: others }];
  });
  if (kept.length) war.armistices = kept;
  else delete war.armistices;
}

/** Whether two countries are at war with each other, in any war. */
export const atWarNow = (state: Pick<GameState, "wars">, a: string, b: string) =>
  state.wars.some((w) => (w.attackers.includes(a) && w.defenders.includes(b)) || (w.attackers.includes(b) && w.defenders.includes(a)));

/**
 * An armistice's record ends where its two sides are at war again, in this war or another – its land is fought over as
 * any other's – and with the last of its land no longer held across it. Run at a turn's end, once its wars are settled.
 */
export function endArmisticesAtWar(next: GameState): void {
  for (const w of next.wars) {
    if (!w.armistices) continue;
    const kept = w.armistices.flatMap((a) => {
      const others = a.with.filter((x) => !atWarNow(next, a.tag, x));
      const rest = { ...a, with: others };
      const land = a.land.filter((id) => next.regions[id] && acrossArmistice(rest, next.regions[id]));
      return land.length ? [{ ...rest, land }] : [];
    });
    if (kept.length) w.armistices = kept;
    else delete w.armistices;
  }
}

/** How a war's armistices read in the prompt: who made one with whom, since when, and how much is held across it. */
export const armisticeLine = (w: Pick<War, "armistices">) =>
  (w.armistices ?? []).map((a) => ` | ARMISTICE ${a.tag} with ${a.with.join(", ")} since ${a.date}, ${a.land.length} provinces held across it till this war ends`).join("");

/**
 * How long a truce holds unbroken before its war is frozen on the line held: the guns silent so long, the war is over in
 * all but name – Korea's in 1953, Transnistria's in 1992, Karabakh's in 1994, Libya's in October 2020 are dated as ended
 * by their ceasefires. Without it a war frozen under a truce on the start date lasted for ever: Syria's of 2011 and
 * Libya's of 2014 in a run from 2022, their truces carried on each year to 2032 (PM's decision of 28 November).
 */
export const FROZEN_YEARS = 2;

/**
 * How long a truce holds between sides that both have the bomb before its war ends by withdrawal to the old line: under
 * both bombs no side keeps the other's land – a holder that stays invites the other's bomb on its own soil, and the great
 * powers press both. India and Pakistan went back behind the 1965 line by Tashkent four months after the ceasefire,
 * behind the 1971 border by Simla (withdrawal done in December 1972, a year on), and Pakistan left the Kargil heights in
 * July 1999 within weeks; the Soviet and Chinese armies kept to the old line after Damansky in 1969. A truce of the bomb
 * (engine/nuclear.ts) runs a year, so the war ends when its first term does.
 */
export const ANTE_YEARS = 1;

/** Whether both sides of a war hold the bomb, a warhead or more (engine/nuclear.ts stockOf): its frozen line ends in a withdrawal. */
export function underBothBombs(state: Pick<GameState, "countries" | "atom">, war: Pick<War, "attackers" | "defenders">): boolean {
  const armed = (tag: string) => Boolean(state.countries[tag]?.arsenal?.nuclear) && (state.atom?.programmes[tag]?.stock ?? 50) >= 1;
  return war.attackers.some(armed) && war.defenders.some(armed);
}

/** Whether a war's truce has held unbroken for `years` (FROZEN_YEARS unless told) by `to`. */
export function frozenDue(war: Pick<War, "truce">, to: string, years = FROZEN_YEARS): boolean {
  const since = war.truce?.since;
  return Boolean(since) && (Date.parse(to) - Date.parse(since!)) / (365.25 * 86_400_000) >= years - 0.01;
}

/** Whether a war's truce has held long enough to freeze it: FROZEN_YEARS, or ANTE_YEARS under both sides' bombs. */
export const endsByAge = (state: Pick<GameState, "countries" | "atom">, war: War, to: string): boolean => frozenDue(war, to, underBothBombs(state, war) ? ANTE_YEARS : FROZEN_YEARS);

/**
 * Whether the player, who governs, fights a war whose truce it never agreed to (War.truce `unasked`). Its age does not freeze
 * that war: the peace would be the player's, made without its word (review of 22 December 2026).
 */
export const unsigned = (state: GameState, war: War): boolean => war.truce?.unasked === true && governs(state) && (war.attackers.includes(state.player) || war.defenders.includes(state.player));

/**
 * A war frozen on the line held: it leaves the list, but no peace settles it. Each side keeps the provinces it holds and
 * the owners stay – no border is drawn – and a province still contested is the one holding the most of it (the
 * province-grain line of contact). The dispute stays: the claim and the memory of the war, the movement or the
 * breakaway and those who guard it, so a later war plan can reopen it (Karabakh, 1994 to 2020). `ante`: under both
 * sides' bombs (ANTE_YEARS) the armies go back to the old line instead – a state's land the other held returns to it and
 * a front's shares go back – and the dispute stays as it does on a frozen line. Mutates `next`.
 */
export function freezeWar(next: GameState, war: War, applied: AppliedChange[], ante = false): void {
  next.wars = next.wars.filter((w) => w.id !== war.id);
  applied.push({ kind: "peace", war: war.id, name: war.name, sides: [...war.attackers, ...war.defenders], frozen: true, ...(ante ? { ante: true } : {}) });
  const sides = new Set([...war.attackers, ...war.defenders]);
  const landed = landOwners(next.regions);
  // The line held is the enemies': what a state holds of an ally's land, on its side of the war, goes back as at a peace
  // (endWar's goesBack). A 1914 statistics run left Liège in French hands for good when Belgium's war froze in 1920. A
  // holder with no land of its own keeps what it holds, as at a peace: the Communists' base areas, held of China's land
  // beside the Kuomintang against Japan, were their own when that war ended – a 1939 run handed all fifteen to the
  // Kuomintang when the war froze in 1943, and the Communist army, left with no land to feed it, went home to nothing.
  const together = (a: string, b: string) => (war.attackers.includes(a) && war.attackers.includes(b)) || (war.defenders.includes(a) && war.defenders.includes(b));
  endArmistices(next, war);
  for (const [id, region] of Object.entries(next.regions)) {
    // Held across a line no war runs along any more, a province is no longer left behind a front (engine/occupation.ts).
    if (region.controller !== region.owner && sides.has(region.controller) && sides.has(region.owner)) {
      delete region.behind;
      if (landed.has(region.controller) && (ante || together(region.controller, region.owner))) region.controller = region.owner;
    }
    if (!region.contested || !sides.has(region.contested) || !sides.has(region.controller) || agreedSplit(next, id, region.contested, region.controller)) continue;
    if (!ante && (region.held ?? DEFAULT_HELD) > 50) {
      region.controller = region.contested;
      delete region.behind;
    }
    delete region.contested;
    delete region.held;
    delete region.taken;
  }
}

/** How a war's truce, a bloc and a summit read in the prompt. */
export const truceLine = (truce: { until: string; terms?: Text } | undefined) =>
  truce ? ` | TRUCE until ${truce.until}${truce.terms ? ` (${typeof truce.terms === "string" ? truce.terms : truce.terms.en})` : ""}` : "";

/** The other participants' words after the player has spoken at a meeting held in person. */
export const SummitTalkSchema = z.object({
  lines: z
    .array(z.object({ country: tag, speaker: shortText.default(""), text: z.string().trim().min(1).max(1500) }))
    .min(1)
    .max(5),
});

/** How a meeting held in person ended. */
export const SummitCloseSchema = z.object({
  outcome: z.string().trim().min(1).max(2000),
  agreements: z.array(shortText.min(1)).max(8).catch([]).default([]),
});

/** A meeting the player calls now: of a bloc it belongs to, or with any governments. */
export function conveneSummit(state: GameState, s: { title: string; place: string; participants: string[]; agenda: string }, now = new Date()): { state: GameState; summit: Summit } {
  const participants = [...new Set([state.player, ...s.participants.filter((t) => state.countries[t])])];
  const summit: Summit = {
    id: `s${state.turn}-p${Date.now().toString(36)}`,
    title: s.title,
    place: s.place,
    date: state.date,
    participants,
    agenda: s.agenda,
    by: "player",
    status: "planned",
    live: true,
  };
  return { state: { ...state, summits: [...(state.summits ?? []), summit], updatedAt: now.toISOString() }, summit };
}

/** Whether the player can hold a planned meeting in person now: it takes part, and the date falls before the end of this turn. */
export function canHoldNow(state: GameState, summit: Summit, periodEnd: string): boolean {
  return summit.status === "planned" && summit.participants.includes(state.player) && summit.date < periodEnd;
}

/** Whether the player's delegation has spoken at a meeting: until it has, nothing can be settled there. */
export const playerHasSpoken = (summit: Pick<Summit, "transcript">, player: string): boolean => (summit.transcript ?? []).some((line) => line.country === player);

/** Meetings the player's country is due at this period and has not yet spoken at: they open for the player to attend. */
export function dueSessions(state: GameState, periodEnd: string): Summit[] {
  return (state.summits ?? []).filter((s) => canHoldNow(state, s, periodEnd) && !playerHasSpoken(s, state.player)).sort((a, b) => a.date.localeCompare(b.date));
}

/** The player's words and the others' answers, added to the record of a meeting held in person. */
export function speakAtSummit(state: GameState, id: string, said: SummitLine, replies: SummitLine[], now = new Date()): GameState {
  const known = (line: SummitLine) => Boolean(state.countries[line.country]);
  return {
    ...state,
    summits: (state.summits ?? []).map((s) => (s.id === id ? { ...s, live: true, transcript: [...(s.transcript ?? []), said, ...replies.filter(known)] } : s)),
    updatedAt: now.toISOString(),
  };
}

/** A meeting held in person ends: what came of it waits for the turn's game master, who must honour the agreements. Not before the player has spoken. */
export function closeSummit(state: GameState, id: string, outcome: string, agreements: string[], now = new Date()): GameState {
  const summit = (state.summits ?? []).find((s) => s.id === id);
  if (!summit || !playerHasSpoken(summit, state.player)) return state;
  return {
    ...state,
    summits: (state.summits ?? []).map((s) => (s.id === id ? { ...s, status: "held" as const, live: true, outcome, agreements, heldTurn: state.turn } : s)),
    updatedAt: now.toISOString(),
  };
}

/** A save from before world bodies gets the scenario's United Nations or League of Nations. */
export function ensureWorldBodies<T extends Pick<GameState, "alliances" | "countries">>(state: T, seeds: { id: string; allExcept?: string[]; name: Text; since: string; kind?: BlocKind }[]): T {
  const missing = seeds.filter((s) => s.allExcept && !state.alliances.some((a) => a.id === s.id));
  if (!missing.length) return state;
  const members = (except: string[]) => Object.keys(state.countries).filter((tag) => !except.includes(tag));
  return {
    ...state,
    alliances: [...state.alliances, ...missing.map((s) => ({ id: s.id, name: s.name, members: members(s.allExcept!), since: s.since, kind: s.kind ?? ("organization" as const) }))],
  };
}

/**
 * A save gets the scenario's terms for the blocs it started with; one not
 * yet played also gets the treaties added to its scenario since it was made.
 */
export function fillTreaties<T extends Pick<GameState, "alliances" | "countries" | "chronicle"> & Partial<Pick<GameState, "date">>>(state: T, seeds: AllianceSeed[]): T {
  const byId = new Map(seeds.map((s) => [s.id, s]));
  let changed = false;
  const alliances = state.alliances.map((a) => {
    const seed = byId.get(a.id);
    if (!seed?.terms || a.terms) return a;
    changed = true;
    return { ...a, terms: seed.terms, ...(seed.until && !a.until ? { until: seed.until } : {}) };
  });
  if (!state.chronicle.length) {
    for (const seed of seeds) {
      // A bloc founded after the save's date waits for its day (historyTreaties).
      if (seed.allExcept || alliances.some((a) => a.id === seed.id) || (state.date && seed.since > state.date)) continue;
      const members = seed.members.filter((m) => state.countries[m]);
      if (members.length < 2) continue;
      alliances.push({ id: seed.id, name: seed.name, members, since: seed.since, ...(seed.kind ? { kind: seed.kind } : {}), ...(seed.terms ? { terms: seed.terms } : {}), ...(seed.until ? { until: seed.until } : {}) });
      changed = true;
    }
  }
  return changed ? { ...state, alliances } : state;
}

/** A save from before bloc kinds gets the scenario's kinds for the blocs it started with. */
export function fillBlocKinds<T extends Pick<GameState, "alliances">>(state: T, seeds: { id: string; kind?: BlocKind }[]): T {
  const kinds = new Map(seeds.filter((s) => s.kind).map((s) => [s.id, s.kind!]));
  if (!state.alliances.some((a) => !a.kind && kinds.has(a.id))) return state;
  return { ...state, alliances: state.alliances.map((a) => (!a.kind && kinds.has(a.id) ? { ...a, kind: kinds.get(a.id) } : a)) };
}
