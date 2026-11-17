import { z } from "zod";
import { regimeAtStart } from "./abroad";
import { callUp } from "./army";
import { roll } from "./dice";
import { regimeKindOf } from "./parliament";
import { takeDead } from "./population";
import { alliesOf, remember, warBetween } from "./relations";
import { CAPTORS } from "./scenarios/captivity";
import { lensOf, mediatorOf } from "./standoffs";
import type { AppliedChange, Captives, GameState, HonourKind, MapRegion, RegimeKind, Treatment, War } from "./types";
import { HONOUR_KINDS, TREATMENTS } from "./types";

/**
 * The human cost of war beside the dead (engine/warLosses.ts) and the strain
 * of the call-up (engine/mobilisation.ts): the prisoners, the missing, the
 * honours paid to the fallen.
 *
 * - Prisoners are held. The soldiers a war takes prisoner – in the fighting,
 *   and when an overrun army surrenders (engine/warEnd.ts routArmy) – are
 *   held by the enemies there, in proportion to their soldiers
 *   (`GameState.captives`).
 * - How they are treated is each captor's (treatmentOf): the player's
 *   government by its orders; a computer government by its history where its
 *   kind of state is still the date's (scenarios/captivity.ts), otherwise by
 *   the Geneva rules where people vote and harshly elsewhere; a government
 *   whose men the other side kills in its camps answers with harshness at
 *   least. Of a year in captivity a decent captor loses one prisoner in a
 *   hundred, a harsh one six, a brutal one three in ten (Soviet prisoners in
 *   German hands, 3.3 of 5.7 million dead in under four years). The dead in
 *   captivity leave their country's people.
 * - The missing: only a decent captor reports the names through the Red
 *   Cross. The families of men held by any other, and of those who died
 *   there, have no word: they weigh on the war-weariness at home as the dead
 *   do (engine/warMeans.ts), and the men exchanged come off it.
 * - The world learns of the camps: thousands dying in a brutal captor's hands
 *   in a turn cost it trust abroad, at most once a year from each
 *   government – twice from the prisoners' own, half from its allies, none
 *   from those fighting at its side.
 * - Exchanges: two computer governments at war that both hold prisoners and
 *   neither treats the other's brutally swap a batch now and then (the badly
 *   wounded, the sick, a group of men), sooner with a mediator to broker it
 *   (engine/standoffs.ts mediatorOf); under a truce, all for all. The
 *   player's government exchanges by order, as many as both hold, never with
 *   a captor that treats its men brutally. Of the men home during a war,
 *   three in ten go back to the army.
 * - A peace frees the prisoners: they go home at the captor's pace – a
 *   decent one in weeks, a brutal one's survivors within a year, a harsh one
 *   over years (the last Germans left the Soviet camps in 1956).
 * - Honours: a state funeral, a day of mourning, a memorial or medals the
 *   player's orders give the war's dead rally the country – unrest falls a
 *   little and the floors war-weariness and the strain put under it ease by
 *   a fifth, fading over some months (less for a war of the country's own
 *   choosing) – only for dead not honoured before.
 *
 * Pure and deterministic: the dice are seeded by the game, the turn and what is cast.
 */

/** Of the prisoners alive, the share that die in a year of captivity, by treatment. */
const DEATH_RATE: Record<Treatment, number> = { decent: 0.01, harsh: 0.06, brutal: 0.3 };
/** The years over which a peace sends the prisoners home (each such span takes about two thirds of those left), by treatment. */
const HOMEWARD: Record<Treatment, number> = { decent: 0.15, harsh: 1.5, brutal: 0.5 };
/** Exchanges between computer governments during a war: a year's chance, doubled by a mediator, and the share of the smaller holding each gives back. */
const EXCHANGE_RATE = 0.5;
const EXCHANGE_SHARE = 0.2;
/** Of the men home during a war, the share that go back to the army. */
const REJOIN = 0.3;
/** Deaths in one captor's camps in one turn that the world takes note of, thousands, and the most trust that costs a government at once. */
const CAMPS_NOTICED = 5;
const OUTRAGE = 15;
/** A record of fewer men than this, thousands, is closed once they are freed. */
const FEW = 0.05;
/** Honours: the easing of the war's floors under unrest, its fading (months to fall by e), the unrest it takes at once per unit, and the least of new dead (thousands, and share of all) that makes them count. */
export const RALLY = 0.2;
const RALLY_MONTHS = 4;
const RALLY_UNREST = 12;
const FRESH = 0.5;
const FRESH_SHARE = 0.05;
/** Lines of other captors told the game master at most. */
const OTHERS_SHOWN = 6;

const round3 = (n: number) => Math.round(n * 1000) / 1000;
const MONTH_MS = (365.25 / 12) * 86_400_000;
const monthsBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / MONTH_MS;

const enemiesIn = (w: Pick<War, "attackers" | "defenders">, tag: string) => (w.attackers.includes(tag) ? w.defenders : w.defenders.includes(tag) ? w.attackers : []);
const inWar = (w: Pick<War, "attackers" | "defenders">, tag: string) => w.attackers.includes(tag) || w.defenders.includes(tag);
const live = (state: Pick<GameState, "countries">, tag: string) => Boolean(state.countries[tag]) && !state.countries[tag].dormant;

/** The player's orders on prisoners (merged into OutcomeSchema as `prisoners`): how its government treats those it holds, and exchanges it offers. */
export const prisonersField = z
  .object({
    treatment: z.enum(TREATMENTS).optional().catch(undefined),
    exchange: z
      .array(z.object({ with: z.string().trim().min(1).max(80), men: z.number().finite().min(0).optional().catch(undefined) }))
      .max(6)
      .catch([])
      .default([]),
  })
  .optional()
  .catch(undefined);

/** Honours the player's orders give the war's dead (merged into OutcomeSchema as `honours`). */
export const honoursField = z
  .object({ kind: z.enum(HONOUR_KINDS).catch("mourning") })
  .optional()
  .catch(undefined);

export type PrisonerWords = NonNullable<z.infer<typeof prisonersField>>;

/** The player's words on prisoners, checked: exchanges only with governments it fights or fought and holds prisoners of. */
export function sanitizePrisoners(state: GameState, raw: z.infer<typeof prisonersField>): PrisonerWords | undefined {
  if (!raw) return undefined;
  const me = state.player;
  const exchange = raw.exchange.filter((e, i, all) => e.with !== me && live(state, e.with) && all.findIndex((x) => x.with === e.with) === i && heldOf(state, me, e.with) > 0);
  if (!raw.treatment && !exchange.length) return undefined;
  return { ...(raw.treatment ? { treatment: raw.treatment } : {}), exchange };
}

/** What the treatment of prisoners reads: the countries, and for the player's government its politics. */
type TreatState = Pick<GameState, "countries"> & Partial<Pick<GameState, "player" | "politics" | "scenarioId">>;

function regimeOf(state: TreatState, tag: string): RegimeKind {
  if (tag === state.player && state.scenarioId) return regimeKindOf(state as Pick<GameState, "politics" | "scenarioId" | "player">);
  return state.countries[tag]?.domestic?.regime ?? (state.scenarioId ? regimeAtStart(state.scenarioId, tag) : "limited");
}

/** A captor's own treatment of one country's prisoners, before it answers the other's. */
function ownTreatment(state: TreatState, by: string, of: string): Treatment {
  const set = state.countries[by]?.treatment;
  if (set) return set;
  const regime = regimeOf(state, by);
  const history = by === state.player || !state.scenarioId ? undefined : CAPTORS[state.scenarioId]?.[by];
  if (history && state.scenarioId && regime === regimeAtStart(state.scenarioId, by)) {
    const t = history[of] ?? history["*"];
    if (t) return t;
  }
  return regime === "democracy" || regime === "limited" ? "decent" : "harsh";
}

/** How the player's government treats the prisoners it holds, as its orders set it or its kind of state says. */
export const playerTreatment = (state: Pick<GameState, "countries" | "player" | "politics" | "scenarioId">): Treatment => ownTreatment(state, state.player, "");

/** How a captor treats the prisoners it holds of one country: its own way, and no better than harsh toward a country that kills its men in captivity. */
export function treatmentOf(state: TreatState, by: string, of: string): Treatment {
  const own = ownTreatment(state, by, of);
  return own === "decent" && ownTreatment(state, of, by) === "brutal" ? "harsh" : own;
}

/** The prisoners one country holds of another, alive, thousands; the freed ones going home with them unless `held` only. */
export function heldOf(state: Pick<GameState, "captives">, by: string, of: string, held = true): number {
  let n = 0;
  for (const c of state.captives ?? []) if (c.by === by && c.of === of && (!held || !c.freed)) n += c.men;
  return round3(n);
}

/**
 * Prisoners taken from `of` in a war, thousands: held by its enemies there in
 * proportion to their soldiers, or by the one named. Mutates `next.captives`.
 */
export function takeCaptives(next: Pick<GameState, "countries" | "captives">, war: Pick<War, "id" | "attackers" | "defenders">, of: string, n: number, date: string, to?: string): void {
  if (!(n > 0)) return;
  const enemies = (to ? [to] : enemiesIn(war, of)).filter((t) => t !== of && live(next, t));
  if (!enemies.length) return;
  const weight = enemies.map((t) => Math.max(0.1, next.countries[t].economy?.troops ?? 0));
  const total = weight.reduce((s, w) => s + w, 0);
  const list = (next.captives ??= []);
  enemies.forEach((by, i) => {
    const part = round3((n * weight[i]) / total);
    if (part <= 0) return;
    const rec = list.find((c) => c.by === by && c.of === of && c.war === war.id && !c.freed);
    if (rec) rec.men = round3(rec.men + part);
    else list.push({ by, of, war: war.id, men: part, died: 0, since: date });
  });
}

/** The prisoners a turn's fighting took, by war and side (engine/warLosses.ts periodCosts), to their captors. Mutates `next`. */
export function captivesOfPeriod(next: GameState, before: Pick<GameState, "wars">, costs: Iterable<{ war: string; country: string; captured: number }>, date: string): void {
  for (const c of costs) {
    if (!(c.captured > 0)) continue;
    const war = next.wars.find((w) => w.id === c.war) ?? before.wars.find((w) => w.id === c.war);
    if (war) takeCaptives(next, war, c.country, c.captured, date);
  }
}

/** Takes `n` thousand of `of`'s men out of `by`'s camps, the oldest records first, as men sent home. Returns the men taken. */
function sendHome(next: GameState, by: string, of: string, n: number): number {
  let left = n;
  for (const c of next.captives ?? []) {
    if (left <= 0) break;
    if (c.by !== by || c.of !== of || c.freed) continue;
    const take = Math.min(c.men, left);
    c.men = round3(c.men - take);
    c.home = round3((c.home ?? 0) + take);
    left -= take;
  }
  return round3(n - Math.max(0, left));
}

/** Two governments give each other back their men: `n` thousand of each other's, or all each holds; during a war, some go back to the army. */
function swap(next: GameState, a: string, b: string, n: number | "all", applied: AppliedChange[], mediator?: string): void {
  const fromA = sendHome(next, a, b, n === "all" ? heldOf(next, a, b) : n);
  const fromB = sendHome(next, b, a, n === "all" ? heldOf(next, b, a) : n);
  if (fromA <= 0 && fromB <= 0) return;
  if (warBetween(next, a, b)) {
    callUp(next, b, round3(fromA * REJOIN));
    callUp(next, a, round3(fromB * REJOIN));
  }
  applied.push({ kind: "exchange", a, b, men: [fromA, fromB], ...(mediator ? { by: mediator } : {}), ...(n === "all" ? { all: true } : {}) });
}

/** The trust a brutal captor loses abroad for the prisoners dying in its camps this turn, once a year from each government. */
function campsOutrage(next: GameState, by: string, of: string, died: number, date: string): void {
  const base = Math.min(OUTRAGE, 4 + 4 * Math.log10(died / CAMPS_NOTICED));
  const allies = alliesOf(next, by);
  const beside = new Set(next.wars.flatMap((w) => (w.attackers.includes(by) ? w.attackers : w.defenders.includes(by) ? w.defenders : [])));
  for (const c of Object.values(next.countries)) {
    if (c.tag === by || !c.course || c.dormant || beside.has(c.tag)) continue;
    const weight = -Math.round(base * (c.tag === of ? 2 : allies.has(c.tag) ? 0.5 : 1));
    if (!weight) continue;
    const recent = c.course.memory.some((m) => m.by === by && m.what === "atrocity" && Math.abs(monthsBetween(m.date, date)) < 12 && m.weight <= weight);
    if (!recent) remember(next, c.tag, by, "atrocity", weight, date);
  }
}

/**
 * The prisoners' turn: deaths in captivity (out of their country's people),
 * the camps the world learns of, the player's orders on treatment and
 * exchanges, the computer governments' exchanges, and the men a peace freed
 * going home. Mutates `next`.
 */
export function advanceCaptivity(next: GameState, words: PrisonerWords | undefined, ctx: { turn: number; to: string; years: number; map?: Record<string, MapRegion> | null }, applied: AppliedChange[]): void {
  const me = next.player;
  if (words?.treatment && next.countries[me]) {
    const was = playerTreatment(next);
    next.countries[me] = { ...next.countries[me], treatment: words.treatment };
    if (was !== words.treatment) applied.push({ kind: "treatment", country: me, treatment: words.treatment });
  }
  const list = next.captives;
  if (!list?.length) return;
  const dead = new Map<string, number>();
  const camps = new Map<string, number>();
  for (const c of list) {
    if (!live(next, c.by) || !live(next, c.of)) continue;
    const t = treatmentOf(next, c.by, c.of);
    const died = round3(c.men * (1 - Math.exp(-DEATH_RATE[t] * ctx.years)));
    if (died > 0) {
      c.men = round3(c.men - died);
      c.died = round3(c.died + died);
      dead.set(c.of, (dead.get(c.of) ?? 0) + died);
      if (t === "brutal") camps.set(`${c.by}>${c.of}`, (camps.get(`${c.by}>${c.of}`) ?? 0) + died);
    }
  }
  if (ctx.map) takeDead(next.regions, ctx.map, dead);
  for (const [key, died] of camps) {
    if (died < CAMPS_NOTICED) continue;
    const [by, of] = key.split(">");
    applied.push({ kind: "camps", by, of, died: round3(died) });
    campsOutrage(next, by, of, died, ctx.to);
  }
  // The world as a mediator sees it, read once and only when an exchange needs one (engine/standoffs.ts).
  let lens: ReturnType<typeof lensOf> | undefined;
  const brokerOf = (a: string, b: string) => mediatorOf((lens ??= lensOf(next)), a, b)?.tag;
  // The player's exchanges, as many as both hold or the orders ask, never with a captor that treats its men brutally.
  for (const e of words?.exchange ?? []) {
    const n = Math.min(heldOf(next, me, e.with), heldOf(next, e.with, me), e.men && e.men > 0 ? e.men : Infinity);
    if (!(n > 0) || treatmentOf(next, e.with, me) === "brutal") continue;
    swap(next, me, e.with, round3(n), applied, brokerOf(me, e.with));
  }
  // The computer governments' exchanges: now and then while they fight, all for all under a truce.
  const pairs = new Set<string>();
  for (const c of list) if (c.by !== me && c.of !== me && !c.freed && c.men > 0) pairs.add([c.by, c.of].sort().join("|"));
  for (const pair of [...pairs].sort()) {
    const [a, b] = pair.split("|");
    const war = warBetween(next, a, b);
    if (!war || !live(next, a) || !live(next, b)) continue;
    if (!(heldOf(next, a, b) > 0) || !(heldOf(next, b, a) > 0)) continue;
    if (treatmentOf(next, a, b) === "brutal" || treatmentOf(next, b, a) === "brutal") continue;
    const mediator = brokerOf(a, b);
    if (war.truce) {
      swap(next, a, b, "all", applied, mediator);
      continue;
    }
    const chance = 1 - Math.exp(-EXCHANGE_RATE * (mediator ? 2 : 1) * ctx.years);
    if (roll(next.seed ?? next.id, ctx.turn, `exchange:${pair}`) >= chance) continue;
    swap(next, a, b, round3(Math.min(heldOf(next, a, b), heldOf(next, b, a)) * EXCHANGE_SHARE), applied, mediator);
  }
  // A peace frees the prisoners: they go home at the captor's pace; a captor or a country gone frees them at once.
  const kept: Captives[] = [];
  for (const c of list) {
    const gone = !live(next, c.by) || !live(next, c.of);
    if (!gone && warBetween(next, c.by, c.of)) {
      kept.push(c);
      continue;
    }
    c.freed ??= ctx.to;
    const share = gone ? 1 : 1 - Math.exp(-ctx.years / HOMEWARD[treatmentOf(next, c.by, c.of)]);
    const back = c.men - c.men * share < FEW ? c.men : round3(c.men * share);
    c.men = round3(c.men - back);
    c.home = round3((c.home ?? 0) + back);
    if (c.men >= FEW) {
      kept.push(c);
      continue;
    }
    if (live(next, c.of)) applied.push({ kind: "repatriation", by: c.by, of: c.of, men: round3(c.home ?? 0), died: c.died });
  }
  next.captives = kept;
}

/**
 * What a country's prisoners add to the weight of its wars at home, thousands
 * (engine/warMeans.ts): the dead in captivity and the missing – held where no
 * names are reported – and, taken off, the men already home. Only the wars it
 * still fights, whose losses are on record.
 */
export function captivityWeight(state: TreatState & Pick<GameState, "wars"> & Partial<Pick<GameState, "captives">>, tag: string): { died: number; missing: number; home: number } {
  const out = { died: 0, missing: 0, home: 0 };
  for (const c of state.captives ?? []) {
    if (c.of !== tag || c.freed || !state.wars.some((w) => w.id === c.war && inWar(w, tag))) continue;
    out.died += c.died;
    out.home += c.home ?? 0;
    if (treatmentOf(state, c.by, c.of) !== "decent") out.missing += c.men;
  }
  return out;
}

/** The dead of the player's wars, thousands: the killed, and those who died in captivity. */
export function fallenOf(state: Pick<GameState, "wars" | "captives">, tag: string): number {
  let n = 0;
  for (const w of state.wars) if (inWar(w, tag)) n += w.losses?.[tag]?.killed ?? 0;
  for (const c of state.captives ?? []) if (c.of === tag && state.wars.some((w) => w.id === c.war)) n += c.died;
  return round3(n);
}

/**
 * Honours the player's orders give the war's dead: they rally the country –
 * unrest falls a little now and the war's floors under it ease for some
 * months – only for dead not honoured before, and less for a war of its own
 * choosing. Mutates `next`.
 */
export function honourFallen(next: GameState, word: { kind: HonourKind } | undefined, to: string, applied: AppliedChange[]): void {
  if (!word) return;
  const me = next.player;
  const wars = next.wars.filter((w) => inWar(w, me));
  if (!wars.length) return;
  const dead = fallenOf(next, me);
  const last = next.honours;
  const fresh = last && last.dead <= dead ? dead - last.dead : dead;
  if (fresh < Math.max(FRESH, FRESH_SHARE * dead)) return;
  const chosen = wars.every((w) => w.attackers.includes(me));
  const rally = Math.round(RALLY * (chosen ? 0.6 : 1) * 100) / 100;
  next.honours = { date: to, kind: word.kind, dead, rally };
  if (next.politics) next.politics = { ...next.politics, unrest: Math.max(0, Math.round((next.politics.unrest - rally * RALLY_UNREST) * 10) / 10) };
  applied.push({ kind: "honours", country: me, honours: word.kind, dead: Math.round(fresh * 10) / 10, rally });
}

/** How far the last honours still ease the war's floors under unrest on a date, 0–1. */
export function rallyNow(state: Pick<GameState, "honours">, date: string): number {
  const h = state.honours;
  if (!h) return 0;
  const months = Math.max(0, monthsBetween(h.date, date));
  return h.rally * Math.exp(-months / RALLY_MONTHS);
}

/** Prisoners left from a save from before they were held (step 57): each war's captured soldiers, to their enemies there, none of them dead yet. */
export function captivesFromWars(state: GameState): Captives[] {
  const next = { countries: state.countries, captives: [] as Captives[] };
  for (const w of state.wars) for (const [tag, l] of Object.entries(w.losses ?? {})) takeCaptives(next, w, tag, l.captured ?? 0, w.since);
  return next.captives;
}

const thousands = (n: number) => (n >= 1000 ? `${Math.round(n / 100) / 10} million` : n >= 10 ? `${Math.round(n)} thousand` : `${Math.round(n * 10) / 10} thousand`);

const TREATED: Record<Treatment, string> = {
  decent: "decent – the Geneva rules, names reported through the Red Cross",
  harsh: "harsh – labour camps, short rations, no word to the families",
  brutal: "brutal – starvation and shootings",
};

/**
 * The prisoners for the game master: those the player's government holds and
 * those held of its men, with their treatment, the dead and the missing; the
 * largest other holdings; the exchanges its orders can make; the last honours.
 */
export function describeCaptivity(state: GameState, name: (tag: string) => string): string[] {
  const me = state.player;
  const list = (state.captives ?? []).filter((c) => c.men >= FEW || (c.died >= FEW && !c.freed));
  const atWar = state.wars.some((w) => inWar(w, me));
  if (!list.length && !atWar) return [];
  const who = (tag: string) => `${name(tag)} [${tag}]`;
  const line = (c: Captives) => {
    const t = treatmentOf(state, c.by, c.of);
    const parts = [`${who(c.by)} holds ${thousands(c.men)} of ${who(c.of)}'s soldiers since ${c.since.slice(0, 7)}: ${TREATED[t]}`];
    if (c.died >= FEW) parts.push(`${thousands(c.died)} have died in captivity`);
    if (c.home && c.home >= FEW) parts.push(`${thousands(c.home)} home`);
    if (c.freed) parts.push(`freed by the peace, going home at the captor's pace`);
    else if (t !== "decent") parts.push(`their families have no word (missing)`);
    return `- ${parts.join("; ")}`;
  };
  const mine = list.filter((c) => c.by === me || c.of === me);
  const others = list
    .filter((c) => c.by !== me && c.of !== me)
    .sort((a, b) => b.men + b.died - (a.men + a.died))
    .slice(0, OTHERS_SHOWN);
  const out = ["", "PRISONERS OF WAR (kept by the engine: who holds whom, each captor's treatment – the player's by its orders – the deaths in captivity, the exchanges and the return home after a peace; tell them as they stand, in proportion):"];
  for (const c of [...mine, ...others]) out.push(line(c));
  if (atWar) {
    out.push(`- The player's government treats the prisoners it holds: ${playerTreatment(state)} (an order can change it: "prisoners.treatment").`);
    const enemies = [...new Set(state.wars.flatMap((w) => enemiesIn(w, me)))].filter((t) => live(state, t)).sort();
    const offers = enemies.flatMap((t) => {
      const mineHeld = heldOf(state, me, t);
      const theirs = heldOf(state, t, me);
      if (!(mineHeld > 0) || !(theirs > 0)) return [];
      if (treatmentOf(state, t, me) === "brutal") return [`${who(t)} refuses any (it treats the player's men brutally)`];
      return [`with ${who(t)} up to ${thousands(Math.min(mineHeld, theirs))} each way (it holds ${thousands(theirs)} of the player's, the player ${thousands(mineHeld)} of its)`];
    });
    if (offers.length) out.push(`- Exchanges the player's orders can make ("prisoners.exchange"): ${offers.join("; ")}.`);
  }
  const h = state.honours;
  if (h && atWar) out.push(`- The fallen last honoured ${h.date.slice(0, 7)} (${h.kind}), when ${thousands(h.dead)} had died; honours rally the country only for those dead since (${thousands(Math.max(0, fallenOf(state, me) - h.dead))}).`);
  return out;
}
