import { addYears } from "./abroad";
import { takeAcross, type LandMoved } from "./armisticeClaims";
import { civilHold, freezeCivilWar, peaceEnd, settleCivilLand } from "./civilWar";
import { endWar } from "./foreign";
import { ARMISTICE_TERM, passageBloc, peaceSettlement } from "./intentions";
import { leaveLand } from "./movements";
import { setUpProvisional } from "./provisional";
import { en } from "./text";
import { applyPeaceTerms, describeSettlement, offerKind, playerPeace, strongest, yieldWar, type PeaceAnswer, type StandingOffer, type TermsHooks } from "./warEnd";
import type { AppliedChange, GameState, MapRegion, PeaceOffer, PeaceTerms, Plan, War } from "./types";

/**
 * An enemy's standing offer (War.offers) taken by the player as it was made. An enemy that is not beaten offers its own
 * peace, not a blank sheet: from the audit of 21 December 2026, the Soviet Union of March 1940, holding all it had gone to
 * war for, offered Finland peace on the line and could be made to give Karelia back or to pay reparations. By its kind
 * (warEnd.ts offerKind):
 *
 * - a peace is settled as one two governments the engine plays make (intentions.ts carryOut): by the rule of their peace
 *   (peaceSettlement) with what moved the asker – what the other side holds of its land it cedes, or, ahead on the map, each
 *   side keeps what it holds; a side takes only its war's goal where the war has one, and the rest goes back; a civil war's
 *   worn-out side stops it on the line (civilWar.ts freezeCivilWar); a nation the asker leaves its land to gets it
 *   (movements.ts leaveLand). One made as an ultimatum, by a side that holds all it went to war for, is always on the line.
 *   Only the check that no government cedes its own soil while it can fight on is left out: the player signs for its own by
 *   its order, and the asker's own offer is its word;
 * - for passage: no land changes hands, and the enemy's army stays by an alliance (intentions.ts passageBloc);
 * - a ceasefire: a truce of a year, carried on while nobody breaks it, as the ceasefires the engine makes;
 * - a request for terms: what the asker offered, the player's land gains by default (warEnd.ts applyPeaceTerms).
 *
 * The offer of the enemy side's strongest ends the war for its whole side where the player fights alone, or takes the player
 * out of it (warEnd.ts playerPeace); a lesser member's offer is its own. A peace of history's calendar takes its asker out of
 * the war with everyone, as it does between two governments the engine plays: Belgrade's of June 1999 was with NATO, not with
 * Washington alone. Mutates `next`.
 */
export function takeOffer(next: GameState, war: War, offer: PeaceOffer, ctx: { turn: number; to: string; map: Record<string, MapRegion> | null }, applied: AppliedChange[], hooks: TermsHooks): void {
  const live = next.wars.find((w) => w.id === war.id);
  const player = next.player;
  if (!live) return;
  const [side, theirs] = live.attackers.includes(player) ? [[...live.attackers], [...live.defenders]] : [[...live.defenders], [...live.attackers]];
  if (!side.includes(player) || !theirs.includes(offer.by)) return;
  const kind = offerKind(next, live, offer, ctx.map);
  if (kind === "terms") {
    applyPeaceTerms(next, { war: live.id, with: offer.by, terms: offer.terms }, ctx, applied, hooks);
    return;
  }
  if (kind === "truce") {
    const until = addYears(ctx.to, ARMISTICE_TERM);
    // One it never agreed to before counts from the day it does (War.truce `unasked`).
    live.truce = { until, since: live.truce?.unasked ? ctx.to : (live.truce?.since ?? ctx.to) };
    live.offers = live.offers?.filter((o) => o.by !== offer.by);
    if (!live.offers?.length) delete live.offers;
    applied.push({ kind: "truce", war: live.id, name: live.name, until });
    return;
  }
  const fighting = (t: string) => Boolean(next.countries[t]) && !next.countries[t].dormant;
  // Whether the asker makes peace with the whole other side, for itself: a lesser member, or a peace of history's calendar.
  const own = offer.cause === "seeded" || strongest(next, theirs.filter(fighting)) !== offer.by;
  const lone = own && !theirs.some((t) => t !== offer.by && fighting(t));
  if (kind === "peace") {
    // Who leaves the war alone, if anyone: only its own land and holdings are settled.
    const leaver = own ? (lone ? undefined : offer.by) : side.some((t) => t !== player && fighting(t)) ? player : undefined;
    const plan: Plan = { id: `offer-${live.id}`, kind: "peace", by: offer.by, target: player, war: live.id, cause: offer.cause ?? "weariness", stage: "action", since: offer.since, moved: ctx.to, ...(offer.leaves ? { leaves: offer.leaves } : {}) };
    const terms = peaceSettlement(next, plan, ctx.map, undefined, offer.cause === "claim");
    if (terms && terms.how !== "cede" && terms.how !== "line" && freezeCivilWar(next, live.id, offer.by, ctx, applied)) return;
    for (const c of terms?.changes ?? []) {
      const r = next.regions[c.id];
      if (leaver && c.from !== leaver && r.controller !== leaver) continue;
      applied.push({ kind: "annex", region: c.id, from: c.from, to: c.to });
      r.owner = c.to;
      r.controller = c.to;
      delete r.behind;
      if (next.countries[c.to]?.dormant) delete next.countries[c.to].dormant;
    }
    // The whole war ends with it: so does what is held across its former members' armistices (engine/armisticeClaims.ts).
    if (!leaver) takeAcross(next, terms?.across ?? [], applied);
  }
  if (lone) endWar(next, live, applied);
  else playerPeace(next, live, player, { enemy: offer.by, ...(own ? { beaten: true } : {}) }, applied, ctx.map);
  if (kind === "passage") passageBloc(next, { id: `a${ctx.turn}-psg-${offer.by}`, by: offer.by, target: player, key: `offer-${live.id}` }, { turn: ctx.turn, when: ctx.to }, applied);
  if (offer.leaves) leaveLand(next, offer.leaves, theirs, side, applied);
}

/** A province a peace moves: from whom and to whom. */
export type Moved = LandMoved;

/** What taking an enemy's standing offer does to the land and to the war. */
export interface OfferOutcome {
  /** Provinces that change owner. */
  ceded: Moved[];
  /** Provinces that go back from who holds them to who owns them. */
  back: Moved[];
  /** Provinces put in another's hands, their owner kept: a nation's its state leaves (Plan.leaves). */
  left: Moved[];
  /** Provinces that pass to the government the player sets up for that country (`to`): out of the player's hands for good. */
  ruled?: Moved[];
  /** Who leaves the war where it goes on without it: the player or the asker. None: the war is over. */
  leaver?: string;
  /** The player's own government ends by it: its rising's, where the civil war it leads ends with this war, or one its rebels have beaten. */
  falls?: true;
}

/**
 * What a standing offer does, read by taking it on a copy of the state: the panel and the game master are told what the
 * engine will do, not a rule put in words – "each side keeps what it holds" was wrong of all the land outside a war's goal
 * (review of 22 December 2026).
 */
export function offerOutcome(state: GameState, war: War, offer: PeaceOffer, map: Record<string, MapRegion> | null): OfferOutcome {
  const next = structuredClone(state);
  takeOffer(next, war, offer, { turn: state.turn, to: state.date, map }, [], { setUp: () => null });
  return outcomeOf(state, next, war, offer.by, map);
}

/**
 * What a peace the player dictates does to the land, read the same way: under "demilitarise" and "reparations" a beaten
 * enemy's colonies and the nations it rules stay with who holds them (warEnd.ts keepSilent), and the player sees which before
 * the order is given. "government" is read by governmentOutcome.
 */
export function termsOutcome(state: GameState, war: War, enemy: string, terms: Exclude<PeaceTerms, "government">, map: Record<string, MapRegion> | null): OfferOutcome {
  const next = structuredClone(state);
  applyPeaceTerms(next, { war: war.id, with: enemy, terms }, { turn: state.turn, to: state.date, map }, [], { setUp: () => null });
  return outcomeOf(state, next, war, enemy, map);
}

/**
 * What a peace that sets up a government in the land the player holds does, read the same way: all that land passes to it at
 * once (warEnd.ts applyPeaceTerms), with what the player had annexed of that country before. The answer names it and its leader.
 */
export function governmentOutcome(state: GameState, war: War, enemy: string, map: Record<string, MapRegion> | null): OfferOutcome {
  const next = structuredClone(state);
  const founded: string[] = [];
  const setUp: TermsHooks["setUp"] = (...it) => {
    const tag = setUpProvisional(...it);
    if (tag) founded.push(tag);
    return tag;
  };
  applyPeaceTerms(next, { war: war.id, with: enemy, terms: "government" }, { turn: state.turn, to: state.date, map }, [], { setUp });
  const out = outcomeOf(state, next, war, enemy, map);
  const passes = ({ id }: Moved) => founded.includes(next.regions[id].controller);
  const others = (moved: Moved[]) => moved.filter((m) => !passes(m));
  const ruled = [...out.ceded, ...out.back, ...out.left].filter(passes).map(({ id }) => ({ id, from: state.regions[id].controller, to: enemy }));
  return { ...out, ceded: others(out.ceded), back: others(out.back), left: others(out.left), ...(ruled.length ? { ruled } : {}) };
}

/** What a peace the player asks of an enemy does, read the same way: whom it takes out of the war, and the land that goes back (warEnd.ts playerPeace). */
export function peaceOutcome(state: GameState, war: War, asked: Pick<PeaceAnswer, "enemy" | "beaten" | "alone">, map: Record<string, MapRegion> | null): OfferOutcome {
  const next = structuredClone(state);
  playerPeace(next, war, state.player, asked, [], map);
  return outcomeOf(state, next, war, asked.enemy, map);
}

/** What a surrender does, read the same way: the player is told what it costs before it is asked to confirm it (engine/warWord.ts). */
export function yieldOutcome(state: GameState, war: War, map: Record<string, MapRegion> | null): OfferOutcome {
  const next = structuredClone(state);
  yieldWar(next, war, state.player, [], map);
  return outcomeOf(state, next, war, state.player, map);
}

/**
 * The civil war the player leads a side of, where the war it is fought in is over: the turn ends it too (engine/civilWar.ts
 * advanceCivilWars), and all a rising holds is its government's again. In place; whether the player's government goes with it.
 */
function settleCivil(state: GameState, next: GameState, map: Record<string, MapRegion> | null): boolean {
  const { player } = state;
  const live = (s: GameState, id: string) => s.wars.some((w) => w.id === id);
  let falls = false;
  for (const cw of next.civilWars ?? []) {
    if (cw.end || (cw.of !== player && cw.rebels !== player) || !live(state, cw.war) || live(next, cw.war)) continue;
    const how = peaceEnd(cw, civilHold(next, cw, map));
    // Rebels that have won govern the whole country, and nothing of it is lost to them.
    if (how === "victory" && cw.rebels === player) for (const [id, r] of Object.entries(state.regions)) if (r.owner === cw.of || r.owner === cw.rebels) next.regions[id] = r;
    if (how === "victory" && cw.rebels === player) continue;
    settleCivilLand(next, cw, how);
    if (how === "victory" || (how !== "partition" && cw.rebels === player)) falls = true;
  }
  return falls;
}

/** The land two states differ in, and who is out of the war where it goes on. */
function outcomeOf(state: GameState, next: GameState, war: War, enemy: string, map: Record<string, MapRegion> | null): OfferOutcome {
  const falls = settleCivil(state, next, map);
  const out: OfferOutcome = { ceded: [], back: [], left: [], ...(falls ? { falls } : {}) };
  for (const id of Object.keys(state.regions).sort()) {
    const was = state.regions[id];
    const is = next.regions[id];
    if (is.owner !== was.owner) out.ceded.push({ id, from: was.owner, to: is.owner });
    else if (is.controller !== was.controller) (is.controller === is.owner ? out.back : out.left).push({ id, from: was.controller, to: is.controller });
  }
  const live = next.wars.find((w) => w.id === war.id);
  if (live) out.leaver = [...live.attackers, ...live.defenders].includes(state.player) ? enemy : state.player;
  return out;
}

/** The provinces of a peace by who gets them, the most first. */
export function byTaker(moved: readonly Moved[]): { to: string; ids: string[] }[] {
  const out = new Map<string, string[]>();
  for (const m of moved) out.set(m.to, [...(out.get(m.to) ?? []), m.id]);
  return [...out].map(([to, ids]) => ({ to, ids })).sort((a, b) => b.ids.length - a.ids.length || a.to.localeCompare(b.to));
}

/** Provinces the game master is given by name before the rest are counted. */
const NAMED = 12;

/** Provinces for the game master: the first by name and id, the rest counted. */
const listed = (ids: string[], map: Record<string, MapRegion> | null) =>
  `${ids.slice(0, NAMED).map((id) => (map?.[id] ? `${map[id].name} [${id}]` : id)).join(", ")}${ids.length > NAMED ? ` and ${ids.length - NAMED} more` : ""}`;

/** The land a dictated peace that disarms an enemy or makes it pay leaves with the winners, for the game master; nothing where all of it goes back. */
function keptLine(state: GameState, war: War, enemy: string, map: Record<string, MapRegion> | null): string {
  const kept = byTaker(termsOutcome(state, war, enemy, "reparations", map).ceded.filter((m) => m.from === enemy));
  if (!kept.length) return "";
  return `; under demilitarise and reparations ${kept.map((g) => `${en(state.countries[g.to]?.name ?? g.to)} keeps ${listed(g.ids, map)}`).join("; ")}, and the rest goes back; under restore all of it does`;
}

/** What an offer does to the land, for the game master. */
function landLine(state: GameState, war: War, { offer, kind }: StandingOffer, map: Record<string, MapRegion> | null): string {
  if (kind === "truce") return "";
  const o = offerOutcome(state, war, offer, map);
  const name = (t: string) => en(state.countries[t]?.name ?? t);
  const list = (ids: string[]) => listed(ids, map);
  const parts = [
    ...byTaker(o.ceded).map((g) => `ceded to ${name(g.to)}: ${list(g.ids)}`),
    ...byTaker(o.back).map((g) => `given back to ${name(g.to)}: ${list(g.ids)}`),
    ...byTaker(o.left).map((g) => `left to ${name(g.to)}, its owner unchanged: ${list(g.ids)}`),
  ];
  const after = o.leaver ? `; ${name(o.leaver)} leaves the war and the others fight on` : "; the war is over";
  return `. This peace: ${parts.length ? parts.join("; ") : "no land changes hands"}${after}`;
}

/** The player's peaces for the game master (warEnd.ts describeSettlement), each standing offer with what it does to the land. */
export const describePeace = (state: GameState, map: Record<string, MapRegion> | null): string[] => describeSettlement(state, map, (war, offer) => landLine(state, war, offer, map), (war, enemy) => keptLine(state, war, enemy, map));
