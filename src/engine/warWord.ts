import { lostShares } from "./abroad";
import { governs } from "./governs";
import { panelTerms } from "./panelOrders";
import { governmentOutcome, offerOutcome, peaceOutcome, termsOutcome, yieldOutcome, type OfferOutcome } from "./peaceOffers";
import { provisionalChance } from "./provisional";
import { TUTORIAL_START } from "./scenarios";
import { TUTORIAL_TURNS } from "./scenarios/tutorialTurns";
import { en } from "./text";
import { canDictate, holdingLand, inWar, offerKind, offersIn, otherSide, peaceAsked, sidesLine, standingOffers, strongest, type PeaceAnswer } from "./warEnd";
import { readState } from "./warMeans";
import { callsIt, endingsIn, landNamed, landSaid, leftOpen, namesTerms, placesOf, setsTerms, speaksOfEnding, talksOfPeace, type Ending, type LandTerm, type Naming } from "./warOrders";
import { liveEnemies, orderFor, sidesNamed, warsOf } from "./warSides";
import { compassOf } from "./whereabouts";
import { landOrders, ofWar, regionsNamed, together, warsLeft, type Cession, type HeldBack, type WarLeft, type Withdrawal, type WithdrawalsGiven } from "./withdrawal";
import type { AppliedChange, EndingHow, GameState, MapRegion, PeaceOffer, PeaceTerms, ShownEnd, VoidWhy, War, WarAnswer } from "./types";

/**
 * The player's own word on the end of its wars and on its land. A surrender, the enemy's terms accepted, an offer taken and a
 * province handed over cannot be taken back, and the orders that say so are free text: two reviews of 22 December 2026 found
 * eight faults in the reading of them and then ten more, each closed by a rule that left the next phrase open – "Surrender,
 * Germany, or we will burn Berlin" ended the player's own war. So the reading of the orders (engine/warOrders.ts,
 * engine/leaveOrders.ts) only asks:
 *
 * - `orderedEnds` are the acts the orders seem to order, each a line of its own: a surrender, an offer taken, a ceasefire, a
 *   peace asked of an enemy, a withdrawal, land ceded. The page asks the player before anything is sent
 *   (components/game/EndWarDialog.tsx), and only a player who governs, on a turn with such an order;
 * - the answer goes with the turn as data, in the state (`GameState.warWord`, `giveWord`), and belongs to the act (a third
 *   review of the same day: one answer a war let a yes to a ceasefire give Crimea away, and a no to it cancel a withdrawal the
 *   window never showed). A no touches that act alone; a yes does what its line showed, with the enemy it names and the land it
 *   lists, and nothing beside it;
 * - the engine carries an act out on a confirmed answer alone (`confirmedEnds`, `agreedWithdrawals`, `agreedCessions`,
 *   engine/outcome.ts), checked against the state: this turn, these orders, the war still on, the offer still standing. A turn
 *   without one – an old page, a script – does nothing;
 * - a yes is for what the window showed (`ShownEnd`): where the war's sides, the offer or the land are no longer that when the
 *   turn comes to it (`stillShown`), it ends nothing, and the turn's report says so.
 *
 * A peace the orders ask of an enemy is its to give (engine/warEnd.ts peaceAsked), and only of the enemy they name. It is put
 * to the player first where the land its army holds goes back, or others leave the war with that enemy (`pricey`) – whatever
 * the order says of that land: three reviews in a row found words that gave it back against the order, so no reading of a free
 * text settles it any more (PM, 22 December 2026). A government set up in that land is no exception: the land passes to it at
 * once, and no order of the player's has it back. Two peaces need no window: one that annexes the land held, by which the
 * player loses nothing, and one ordered by the war panel's own button, whose text is known to the letter
 * (engine/panelOrders.ts). Any other peace costs nothing: the enemy's answer and the game master's line make it, and never
 * without the player's order for it (`freePeaces`).
 *
 * A no, or no answer, about land binds every way to that land for the turn (`landKept`): a peace, dictated terms and the
 * game master's own lines give none of it back. An order that may speak of all this and yields no act is told to the game
 * master, who knows what it means, and its land stays (`undoneOrders`). Pure.
 */

type Regions = Record<string, MapRegion> | null;

/**
 * With whom a ceasefire is that names no enemy and says where it is: a ceasefire is with somebody (PM, 22 December 2026). On the
 * line held, at a time or in the player's own country, with all of them (none is listed); in land an enemy owns, holds or fights
 * for, with that one. Null anywhere else – "Call for a ceasefire in Ukraine" by Turkey, «Объявить перемирие в правительстве» –,
 * where the player's own war goes on. In words of no land that are not known, the guns that stop (`fire`) are the player's own,
 * and a truce may be anybody's: the game master is told.
 */
function ceasefireWith(state: GameState, place: string, fire: boolean, foe: Naming, own: Naming, enemies: readonly string[], map: Regions | undefined): string[] | null {
  const all = new Set<string>();
  for (const { text, names, time, front, plain, affair } of placesOf(place)) {
    const fought = [...foe.who(text), ...(foe.war?.(text) ?? [])];
    for (const t of fought) all.add(t);
    if (fought.length || time || own.who(text).length) continue;
    const land = names && map ? regionsNamed(state, names, map).map((id) => state.regions[id]) : [];
    const sides = land.flatMap((r) => [r.owner, r.controller, ...(r.contested ? [r.contested] : [])]);
    for (const t of sides) if (enemies.includes(t)) all.add(t);
    // "On the Eastern Front" and "in the east" name no other land; "in the Middle East" does, though the map has none by that name.
    const strange = names.split(" ").some((w) => w && !compassOf(w.toLowerCase()));
    const known = front || (!strange && (plain || fire || text.split(" ").some((w) => compassOf(w.toLowerCase()))));
    if (land.length ? !sides.some((t) => t === state.player || enemies.includes(t)) : affair || !known) return null;
  }
  return [...all];
}

/** What the orders do towards the end of the player's wars, as engine/warOrders.ts reads them. */
export function endingsOf(state: GameState, orders: readonly string[], map?: Regions): Ending[] {
  if (!warsOf(state).length) return [];
  const { enemies, foe, own } = sidesNamed(state, [], map);
  return orders.flatMap((o) =>
    endingsIn(orderFor(state, o, enemies), foe, own).flatMap(({ place, fire, ...e }): Ending[] => {
      const by = place === undefined ? e.with : ceasefireWith(state, place, fire === true, foe, own, enemies, map);
      return by ? [{ ...e, with: e.with.length ? e.with : by }] : [];
    }),
  );
}

/** Between whom: "between Russia and Ukraine | in Istanbul". */
const BETWEEN_THEM = /(?:^|\s)(?:between|между|між)\s+(.+?)(?=\s(?:in|at|on|by|under|в|во|у|на|при|за)\s|$)/giu;
/** Whose war it is, or with whom the peace: "the war in Ukraine", «мир с Украиной», "peace talks with Ukraine"; not "peace in Turkey", a host. */
const WHOSE_WAR = /(?:^|\s)(?:war|conflict|войн\p{L}*|конфликт\p{L}*|війн\p{L}*|конфлікт\p{L}*)\s+(?:in|of|в|во|у|на)\s+(\S+(?:\s+\S+)?)/giu;
/** Where peace is to come, or where it is talked of: only the land that is fought over says which. */
const PEACE_IN = /(?:^|\s)(?:peace|мир(?:а|у|ом)?)\s+(?:in|to|в|во|у|на)\s+(\S+(?:\s+\S+)?)/giu;
const PEACE_WITH = /(?:^|\s)(?:peace|talks|negotiations|мир(?:а|у|ом)?|переговор\p{L}*|перемов\p{L}*)\s+(?:with|с|со|з|із)\s+(\S+(?:\s+\S+)?)/giu;
/** Its good offices, and no war of its own: "peace talks with Turkey's mediation". */
const GOOD_OFFICES = /mediat|help|support|посред|посеред|помощ|допомог|участи|участ/iu;

/**
 * Whether a sentence that names no enemy of the player's is of others' war or peace: it says between whom, or whose war it is or
 * with whom the peace, of a country that fights one, or it names two countries that fight each other. One asked to mediate, or to be the host, is neither, though it
 * fights a war of its own: "Ask Turkey to mediate peace", "Hold peace talks in Turkey".
 */
function othersPeace(state: GameState, foe: Naming): (sentence: string) => boolean {
  const mine = warsOf(state);
  const sides = new Set([state.player, ...mine.flatMap((w) => [...w.attackers, ...w.defenders])]);
  const others = Object.keys(state.countries).filter((t) => !sides.has(t) && !state.countries[t].dormant);
  const fighting = new Set(state.wars.filter((w) => !mine.includes(w)).flatMap((w) => [...w.attackers, ...w.defenders]));
  const at = (w: War, a: string, b: string) => w.attackers.includes(a) && w.defenders.includes(b);
  /** Whether a country's own land is held or fought over by its enemy: "Mediate peace in Libya" is Libya's, and Turkey is a host. */
  const ground = (t: string) => Object.values(state.regions).some((r) => r.owner === t && [r.controller, r.contested].some((x) => x && x !== t && state.wars.some((w) => !mine.includes(w) && (at(w, t, x) || at(w, x, t)))));
  return (sentence) => {
    if (foe.who(sentence).length) return false;
    const called = (text: string) => others.filter((t) => callsIt(state, text, t));
    const named = called(sentence);
    if (!named.length) return false;
    const after = (re: RegExp) => [...sentence.matchAll(re)].map((m) => m[1]);
    return (
      named.some((a) => named.some((b) => state.wars.some((w) => at(w, a, b)))) ||
      after(BETWEEN_THEM).some((text) => called(text).length > 0) ||
      after(WHOSE_WAR).some((text) => called(text).some((t) => fighting.has(t))) ||
      after(PEACE_IN).some((text) => called(text).some(ground)) ||
      after(PEACE_WITH).some((text) => !GOOD_OFFICES.test(text) && called(text).some((t) => fighting.has(t)))
    );
  };
}

/** An act the orders seem to order, for the player to confirm. */
export interface OrderedEnd {
  /** What its answer is kept under: the war, the act and the enemy, or the order that withdraws or cedes. */
  id: string;
  /** The war it is of; none where troops leave the land of a country the player does not fight. */
  war?: War;
  how: EndingHow;
  /** The enemy: whose offer it takes, whom it asks for peace, or who answers for the side given in to; whose land is left, or who gets the land ceded. */
  with: string;
  /** The orders it was read in, or what the player signed with that enemy in this turn's talks. */
  orders: string[];
  /** Whether the orders leave no doubt which war they mean: it is the only one, or they name an enemy of it. */
  sure: boolean;
  /** The enemy's standing offer it takes. */
  offer?: PeaceOffer;
  /** The enemy's answer to a peace asked of it: the window does not tell it. */
  ask?: PeaceAnswer;
  /** The orders set that beaten enemy terms: a yes to the going back of the land held lets them stand. */
  terms?: true;
  /** The orders read as giving all that land back, so the window need not tell how to keep it. Nothing else follows from it. */
  back?: true;
  /** The orders set up a government in that land, to which it passes: the peace is that one (governmentOutcome), and not the land's return. */
  government?: true;
  /** It is the war panel's own text, which says what it gives back: asked about only beside another act about that land (orderedEnds). */
  pressed?: true;
  /** The land a withdrawal gives back, as the player holds it now, and whether by it alone the player leaves a war its allies fight on. */
  withdrawal?: { cast: Withdrawal[]; land: string[]; leaves: boolean };
  /** The player's own land handed to the enemy; `forPeace`: only with the peace the same order asks of it. */
  cession?: Cession & { forPeace: boolean };
}

/** The tutorial's written weeks, whose story has the country fight on: the game master's own and the recorded ones (engine/tutorial.ts). */
const written = (state: GameState) => state.variant === TUTORIAL_START.variant && state.turn <= TUTORIAL_TURNS && !state.defeat;
/** Whether the player's orders sign for its country at all. */
const signs = (state: GameState) => governs(state) && !written(state);

/** What the player asks for: this turn's orders, and those of earlier turns still under way. */
export const speaking = (state: Pick<GameState, "directives">, orders: readonly string[]): string[] => [...orders, ...(state.directives ?? []).map((d) => d.text)];

/** An act of an order, with the enemies of one war it names. */
type Said = Ending & { order: string; named: string[]; fighting: boolean };

/**
 * The acts the orders seem to order towards the end of the player's wars and with its land, each to be answered for by itself.
 * An order that names no enemy may mean any of several wars, and each is asked about. None where the player does not govern –
 * its orders sign nothing for the country – and in the tutorial's written weeks.
 */
export function orderedEnds(state: GameState, orders: readonly string[], map?: Regions): OrderedEnd[] {
  if (!signs(state)) return [];
  const land = landOrders(state, orders, map);
  const lines = [
    ...warsOf(state).flatMap((war) => [...takenIn(state, war, orders, map), ...asksIn(state, war, orders, map)]),
    ...withdrawals(state, land.cast, orders).filter((e) => asksWord(state, e)),
    ...cessions(state, land.ceded, orders, map),
  ];
  if (!lines.some((e) => e.pressed)) return lines;
  // The panel's own peace needs no question, unless another act of these orders, or one that could not be read, is about land
  // it gives back: a no to that one would be stepped round in silence.
  const lost = new Map(lines.map((e) => [e, shownOf(state, e, map).lost]));
  const asked = new Set(lines.filter((e) => !e.pressed));
  const about = new Set([...undoneOrders(state, orders, map).flatMap((o) => o.land), ...[...asked].flatMap((e) => lost.get(e)!)]);
  for (let more = true; more; ) {
    const next = lines.filter((e) => !asked.has(e) && lost.get(e)!.some((id) => about.has(id)));
    for (const e of next) {
      asked.add(e);
      for (const id of lost.get(e)!) about.add(id);
    }
    more = next.length > 0;
  }
  return lines.filter((e) => asked.has(e));
}

/**
 * The land others own that stays the player's this turn, whatever else would give it back (PM, 22 December 2026: a no to
 * "return its land" was stepped round by the peace of the same order). It is what each act listed that has no yes – or a yes to
 * a peace the enemy refuses –, and what the orders that could not be read name; not what an act with a yes lists too, since the
 * player saw it there and agreed.
 */
export function landKept(state: GameState, orders: readonly string[], map: Regions | undefined): ReadonlySet<string> {
  if (!signs(state)) return new Set();
  const answers = answersTo(state, orders);
  const open = new Set(undoneOrders(state, orders, map).flatMap((o) => o.land));
  const given = new Set<string>();
  for (const e of orderedEnds(state, orders, map)) {
    const a = answers.find((x) => sameEnd(x, e));
    const yes = a?.yes && (!e.ask || e.ask.agrees) ? a.shown?.lost : undefined;
    for (const id of shownOf(state, e, map).lost) (yes?.includes(id) ? given : open).add(id);
  }
  return new Set([...open].filter((id) => !given.has(id)));
}

/** What the orders give in to or take in one war: a surrender, and each enemy's offer or ceasefire they take. */
function takenIn(state: GameState, war: War, orders: readonly string[], map: Regions | undefined): OrderedEnd[] {
  const mine = warsOf(state);
  const enemies = otherSide(war, state.player);
  const live = liveEnemies(state, war);
  if (!live.length) return [];
  const said = orders.flatMap((order): Said[] =>
    endingsOf(state, [order], map).flatMap((e) => {
      const named = e.with.filter((t) => enemies.includes(t));
      return e.with.length && !named.length ? [] : [{ ...e, order, named, fighting: e.against.some((t) => enemies.includes(t)) }];
    }),
  );
  if (!said.length) return [];
  const end = (how: EndingHow, by: readonly Said[], offer?: PeaceOffer): OrderedEnd => {
    const named = by.flatMap((e) => e.named).filter((t) => live.includes(t));
    const enemy = offer?.by ?? strongest(state, named.length ? named : live);
    return {
      id: `${war.id}:${how}:${enemy}`,
      war,
      how,
      with: enemy,
      orders: [...new Set(by.map((e) => e.order))],
      sure: mine.length <= 1 || by.some((e) => e.named.length > 0),
      ...(offer ? { offer } : {}),
    };
  };
  // Whose offers an act takes: those of every enemy it names; where it names none, the strongest's, who answers for its side.
  const pick = (offers: readonly PeaceOffer[], e: Said): PeaceOffer[] =>
    e.named.length ? offers.filter((o) => e.named.includes(o.by)) : [offers.find((o) => o.by === strongest(state, live)) ?? offers[0]].filter((o) => o !== undefined);
  const all = offersIn(state, war).filter((o) => live.includes(o.by));
  // One offer is one object here: an offer still on the table is made anew each time it is read (engine/warEnd.ts offersIn).
  const same = (o: PeaceOffer) => all.find((x) => x.by === o.by && termsOf(x) === termsOf(o)) ?? o;
  const standing = standingOffers(state, war, map);
  const peaces = standing.filter((o) => o.kind !== "truce").map((o) => same(o.offer));
  const truces = standing.filter((o) => o.kind === "truce").map((o) => same(o.offer));
  const answer = all.length ? peaceAsked(state, war, map) : null;

  // The enemy's terms accepted are those it has offered, and a surrender where it has offered none – unless they are another
  // war's, or the order fights on in this one: "Accept Egypt's terms and fight on against Syria" gives neither of them the war.
  const elsewhere = (e: Said) =>
    mine.some((w) => w !== war && offersIn(state, w).some((o) => otherSide(w, state.player).includes(o.by) && (!e.with.length || e.with.includes(o.by))));
  const givenIn = said.filter((e) => !e.fighting && (e.act === "surrender" || (e.act === "terms" && !pick(all, e).length && !elsewhere(e))));
  // What else an order that gives in says of this war is how it does it: "Stop the fighting and surrender".
  const other = said.filter((e) => !givenIn.some((g) => g.order === e.order));

  // An offer taken, or a peace made with one who has offered it. Where an enemy of that war is beaten, a peace that names
  // nobody is with that one, on the player's terms (engine/warEnd.ts canDictate).
  const taken = other.flatMap((e) => (e.act === "terms" ? pick(all, e) : (e.act === "offer" || e.act === "peace") && (e.named.length > 0 || !answer?.beaten) ? pick(peaces, e) : []).map((offer) => ({ e, offer })));
  const makers = [...new Set(taken.map((t) => t.offer))];
  // A ceasefire on offer: taken as one, as "the offer", or by one who asks for a peace the enemy refuses.
  const refused = (e: Said) => !(e.named.length ? e.named.some((t) => peaceAsked(state, war, map, undefined, undefined, undefined, t)?.agrees) : answer?.agrees);
  const stops = !truces.length ? [] : other.flatMap((e) => {
    if (taken.some((t) => t.e === e)) return [];
    return e.act === "ceasefire" || e.act === "offer" || (e.act === "peace" && refused(e)) ? pick(truces, e).map((offer) => ({ e, offer })) : [];
  });
  // "Accept Egypt's terms" and "Accept the ceasefire" may take one and the same offer: that is one act of two orders.
  const otherStops = stops.filter((t) => !makers.includes(t.offer));
  return [
    ...(givenIn.length ? [end("surrender", givenIn)] : []),
    ...makers.map((offer) => end(offerKind(state, war, offer, map), [...taken, ...stops].filter((t) => t.offer === offer).map((t) => t.e), offer)),
    ...(otherStops.length ? [end("truce", otherStops.filter((t) => t.offer === otherStops[0].offer).map((t) => t.e), otherStops[0].offer)] : []),
  ];
}
/**
 * The orders a war's offers are taken by, each with the enemies it is answered for by that question: a no to it is no peace
 * asked of them. The one whose offer it is, and the whole side where the offer stops the war or ends it for the player; another
 * enemy the order names is asked by itself.
 */
function takenBy(state: GameState, war: War, orders: readonly string[], map: Regions | undefined): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const e of takenIn(state, war, orders, map)) {
    if (e.how === "surrender") continue;
    const whole = e.how === "truce" || settlesWar(state, e.how, shownOf(state, e, map));
    for (const order of e.orders) out.set(order, new Set([...(out.get(order) ?? []), ...(whole ? otherSide(war, state.player) : [e.with])]));
  }
  return out;
}

/** A peace the player asks for in a war: of whom, in which words, and what that enemy answers. */
interface Sought {
  answer: PeaceAnswer;
  /** The enemies its words name; none is the whole of that side. */
  named: string[];
  texts: string[];
  /** Those of the texts that are the player's own orders. The enemy's letter may speak of the land too, and settles none of it. */
  own: string[];
  /** Its words name terms of the peace (warOrders.ts namesTerms), and what they make of the land held of that enemy, where they say so (landTerms). */
  terms: boolean;
  land?: LandTerm;
  /** The orders are the war panel's own texts for that enemy (engine/panelOrders.ts): what they make of the land needs no reading. */
  pressed?: true;
}

/** What the orders make of the land together, by what each of them says of it; undefined where none does, or they contradict each other. */
function settledLand(said: readonly LandTerm[]): LandTerm | undefined {
  const all = new Set(said);
  // A government set up in the land held keeps it from the enemy too.
  if (all.size === 2 && !all.has("back")) return "government";
  return all.size === 1 ? said[0] : undefined;
}

/**
 * What the player's orders make of the land held of an enemy it may dictate to. A government needs a country taken, or most of it:
 * elsewhere the engine makes a treaty of that, and the land goes back (engine/warEnd.ts sanitizePeaceTerms).
 */
function landBy(state: GameState, orders: readonly string[], foe: Naming, enemy: string, holders = holdingLand(state)): LandTerm | undefined {
  const said = orders.flatMap((o) => landSaid(o, foe, enemy));
  // One order that leaves it open, beside another that does not, leaves it open: "annex it" and "return Danzig".
  return said.includes("part") ? undefined : settledLand(said.filter((t) => t !== "part").filter((t) => t !== "government" || provisionalChance(state, state.player, enemy, undefined, holders)));
}

/** The terms that give the land held back (engine/warEnd.ts applyPeaceTerms). */
const RETURNING: ReadonlySet<PeaceTerms> = new Set(["restore", "demilitarise", "reparations"]);
/** What the war panel's own texts make of the land held of an enemy, where the orders are nothing else; undefined for any other words. */
function pressedLand(state: GameState, orders: readonly string[], enemy: string): "back" | "government" | undefined {
  const terms = orders.map((o) => panelTerms(state, o, enemy));
  if (!terms.length) return undefined;
  if (terms.every((t) => t !== undefined && RETURNING.has(t))) return "back";
  return terms.every((t) => t === "government") && provisionalChance(state, state.player, enemy) ? "government" : undefined;
}

/**
 * The peaces the player itself asks for in a war, by an order that makes or asks for peace with an enemy of it, has one talked
 * over or, to an enemy the player may dictate to, sets the terms; or by an agreement on peace it has signed this turn. Each is
 * asked of the enemy it names: the strongest answers for its whole side, any other for itself.
 */
function soughtIn(state: GameState, war: War, orders: readonly string[], map: Regions | undefined, signed = signedWith(state, war)): Sought[] {
  const enemies = liveEnemies(state, war);
  if (!enemies.length) return [];
  const { foe } = sidesNamed(state);
  const here = (tags: readonly string[]) => tags.filter((t) => enemies.includes(t));
  const used = takenBy(state, war, orders, map);
  const beaten = (tags: readonly string[]) => tags.filter((t) => canDictate(state, war, t, map));
  const asks = orders.flatMap((order): { with: string[]; text: string; signed?: true }[] => {
    // An offer the order takes is another question; whom else it names is asked here.
    const taken = used.get(order);
    const rest = (tags: readonly string[]) => here(tags).filter((t) => !taken?.has(t));
    const acts = endingsOf(state, [order], map).filter((e) => (e.act === "peace" || e.act === "offer") && (!e.with.length || here(e.with).length > 0) && !here(e.against).length);
    if (acts.length) return acts.flatMap((e) => (taken && !rest(e.with).length ? [] : [{ with: rest(e.with), text: order }]));
    const named = foe.who(order);
    if (taken || (named.length && !here(named).length)) return [];
    if (talksOfPeace(order, foe)) return talksOfPeace(order, foe, othersPeace(state, foe)) ? [{ with: here(named), text: order }] : [];
    // Terms are set to an enemy by its name, or by a peace: "Annex Danzig" alone asks for land, and ends no war.
    if (!setsTerms(order, foe) || !(named.length || speaksOfEnding(order, foe))) return [];
    const to = beaten(named.length ? here(named) : enemies);
    return to.length ? [{ with: named.length ? to : [], text: order }] : [];
  });
  asks.push(...signed.filter((s) => speaksOfEnding(s.text, foe)).map((s) => ({ with: here(s.with), text: s.text, signed: true as const })));
  if (!asks.length) return [];

  const [reading, holders, lost] = [readState(state, map), holdingLand(state), lostShares(state)];
  const first = strongest(state, enemies);
  const out = new Map<string, Sought>();
  for (const ask of asks) {
    // The strongest speaks for those named beside it; a beaten one among them takes the player's terms by itself.
    const of: (string | undefined)[] = !ask.with.length ? [undefined] : ask.with.includes(first) ? [first, ...beaten(ask.with.filter((t) => t !== first))] : ask.with;
    for (const enemy of of) {
      const answer = peaceAsked(state, war, map, reading, holders, lost, enemy);
      if (!answer) continue;
      const own = ask.signed ? [] : [ask.text];
      const terms = own.some((o) => namesTerms(o, foe, answer.enemy));
      const was = out.get(answer.enemy);
      if (!was) out.set(answer.enemy, { answer, named: [...ask.with], texts: [ask.text], own, terms });
      else {
        was.named = [...new Set([...was.named, ...ask.with])];
        was.texts = [...new Set([...was.texts, ask.text])];
        was.own = [...new Set([...was.own, ...own])];
        was.terms ||= terms;
      }
    }
  }
  return [...out.values()].map((s) => {
    // Only a beaten enemy has terms set to it.
    if (!s.answer.beaten) return s;
    const pressed = pressedLand(state, s.own, s.answer.enemy);
    const land = pressed ?? landBy(state, s.own, foe, s.answer.enemy, holders);
    return { ...s, ...(land ? { land } : {}), ...(pressed ? { pressed: true as const } : {}) };
  });
}

/** The peaces asked for by this turn's orders, and with the enemies these ask nothing of, by those of earlier turns still under way. */
function soughtStill(state: GameState, war: War, orders: readonly string[], map: Regions | undefined): Sought[] {
  const now = soughtIn(state, war, orders, map);
  const earlier = (state.directives ?? []).map((d) => d.text);
  return earlier.length ? [...now, ...soughtIn(state, war, earlier, map, []).filter((s) => !now.some((n) => n.answer.enemy === s.answer.enemy))] : now;
}

/**
 * Whether a peace costs what its order does not say, and is the player's to confirm: land its army holds goes back or to a
 * government set up there, the peace reaches further than the enemy the order names – the others of its side stop with it, or the
 * player leaves them all –, or it ends a civil war, and with it the rising the player leads (PM, 22 December 2026).
 */
function pricey(state: GameState, war: War, { answer, named, land }: Pick<Sought, "answer" | "named" | "land">, map: Regions | undefined): boolean {
  return (
    land === "government" ||
    (leaverBy(state, war, answer) === undefined && named.length > 0 && liveEnemies(state, war).some((t) => !named.includes(t))) ||
    heldOfSide(state, war, answer).length > 0 ||
    costs(peaceOutcome(state, war, answer, map ?? null), state.player)
  );
}
/**
 * The land a peace takes from the player, read by making it on a copy of the state. With the enemy's own go the lands the war's end
 * settles beside it: what is held of France across its armistice goes back by Italy's peace with Britain.
 */
const lostBy = (o: OfferOutcome, player: string): string[] => [...o.ceded, ...o.back, ...o.left, ...(o.ruled ?? [])].flatMap((m) => (m.from === player ? [m.id] : []));
/** Whether a peace takes land from the player, or its own government: a rising's, with the civil war. */
const costs = (o: OfferOutcome, player: string): boolean => o.falls === true || lostBy(o, player).length > 0;
/** What a peace asked of an enemy does with that land, by what the orders make of it. */
const askedOutcome = (state: GameState, war: War, answer: PeaceAnswer, government: boolean, map: Regions | undefined): OfferOutcome =>
  government ? governmentOutcome(state, war, answer.enemy, map ?? null) : peaceOutcome(state, war, answer, map ?? null);
/** Whether a peace that annexes the land held of an enemy gives none back beside it. */
const keepsAll = (state: GameState, war: War, enemy: string, map: Regions | undefined): boolean => !costs(termsOutcome(state, war, enemy, "annex", map ?? null), state.player);
/** The land the player holds of those a peace with that enemy is made with: the enemy that leaves alone, or its whole side. */
function heldOfSide(state: GameState, war: War, answer: Pick<PeaceAnswer, "enemy" | "beaten" | "alone">): string[] {
  const partners = new Set(leaverBy(state, war, answer) !== undefined ? [answer.enemy] : otherSide(war, state.player));
  return Object.keys(state.regions).filter((id) => state.regions[id].controller === state.player && partners.has(state.regions[id].owner));
}

const askId = (war: War, enemy: string) => `${war.id}:ask:${enemy}`;
/**
 * The peaces asked for in a war that the player confirms first (pricey), each as the peace that gives all the land held back,
 * the most it can cost, or that sets up the government its orders name. Not one an enemy has offered, which is taken as an
 * offer, nor one that annexes that land. The panel's own are marked (`pressed`), and mostly need no question (orderedEnds).
 */
function asksIn(state: GameState, war: War, orders: readonly string[], map: Regions | undefined): OrderedEnd[] {
  return soughtIn(state, war, orders, map).flatMap((s): OrderedEnd[] =>
    s.answer.offer || !pricey(state, war, s, map) || (s.land === "annex" && keepsAll(state, war, s.answer.enemy, map))
      ? []
      : [
          {
            id: askId(war, s.answer.enemy),
            war,
            how: "ask",
            with: s.answer.enemy,
            orders: s.texts,
            sure: warsOf(state).length <= 1 || s.named.length > 0,
            ask: s.answer,
            ...(s.answer.beaten && (s.terms || s.land === "government") ? { terms: true as const } : {}),
            ...(s.land === "back" ? { back: true as const } : {}),
            ...(s.land === "government" ? { government: true as const } : {}),
            // The panel's text says what it gives back, and not that the player's own government ends by it.
            ...(s.pressed && !peaceOutcome(state, war, s.answer, map ?? null).falls ? { pressed: true as const } : {}),
          },
        ],
  );
}

/**
 * What a peace the player asks for does without a yes to it: "plain" where it costs nothing its order does not say, or what
 * becomes of the land held – annexed, or by the panel's own text. Null where it is asked about, or would give land back that a
 * no holds (landKept), or that nobody was asked about: an order of an earlier turn has no window any more.
 */
function unasked(state: GameState, war: War, orders: readonly string[], map: Regions | undefined): (s: Sought) => LandTerm | "plain" | null {
  const asked = new Set(orderedEnds(state, orders, map).map((e) => e.id));
  return (s) => {
    if (asked.has(askId(war, s.answer.enemy))) return null;
    if (!pricey(state, war, s, map)) return "plain";
    if (s.land === "annex") return keepsAll(state, war, s.answer.enemy, map) ? "annex" : null;
    if (!s.pressed || !s.land) return null;
    const kept = landKept(state, orders, map);
    return [...heldOfSide(state, war, s.answer), ...lostBy(askedOutcome(state, war, s.answer, s.land === "government", map), state.player)].some((id) => kept.has(id)) ? null : s.land;
  };
}

/** A peace the game master's line makes; `annex`: the order keeps the land held, and so does the peace. */
export type FreePeace = PeaceAnswer & { annex?: true };

/**
 * The peaces the game master's line in "warsEnded" makes in a war of the player's: those the player asked for, by this turn's
 * orders or those still under way, that the enemy agrees to and that need no yes (unasked). The terms an order sets a beaten
 * enemy come by "peaceTerms" (dictatedTerms), or by this line where they annex the land, or give it back by the panel's own
 * text: the engine does with the land what the order says, whatever the answer adds. A government to set up needs its own line.
 * Where the player does not govern, its government decides.
 */
export function freePeaces(state: GameState, war: War, orders: readonly string[], map: Regions | undefined): FreePeace[] {
  if (!governs(state)) {
    const answer = peaceAsked(state, war, map);
    return answer?.agrees && !answer.offer ? [answer] : [];
  }
  const by = unasked(state, war, orders, map);
  return soughtStill(state, war, orders, map).flatMap((s): FreePeace[] => {
    const does = s.answer.agrees && !s.answer.offer ? by(s) : null;
    if (!does || does === "government") return [];
    return [does === "annex" ? { ...s.answer, annex: true } : s.answer];
  });
}

/** Who goes out of a war by a peace with one enemy (engine/warEnd.ts playerPeace): that enemy, where others of its side fight on; else none, and the war is over for the player. */
export const leaverBy = (state: GameState, war: War, answer: Pick<PeaceAnswer, "enemy" | "beaten" | "alone">): string | undefined =>
  (answer.beaten || answer.alone) && liveEnemies(state, war).length > 1 ? answer.enemy : undefined;

/** The enemies this turn's peaces take out of a war by themselves, the others fighting on: by the player's yes, and by the answer's line. */
export const leaving = (state: GameState, war: War, made: readonly ConfirmedEnd[], free: readonly PeaceAnswer[]): ReadonlySet<string> =>
  new Set([...made.flatMap((e) => (e.war.id === war.id && e.shown.leaver && e.shown.leaver !== state.player ? [e.shown.leaver] : [])), ...free.flatMap((a) => leaverBy(state, war, a) ?? [])]);

/**
 * Who answers the player for the other side on a ceasefire, and what: the strongest enemy still fighting after this turn's
 * peaces, and a beaten one only where no other is left – Poland's word stopped the war with Britain and France (PM, 22 December
 * 2026). Null where none is left.
 */
export function truceAnswer(state: GameState, war: War, gone: ReadonlySet<string>, map: Regions | undefined): PeaceAnswer | null {
  const left = liveEnemies(state, war).filter((t) => !gone.has(t));
  const standing = left.filter((t) => !canDictate(state, war, t, map));
  return left.length ? peaceAsked(state, war, map, undefined, undefined, undefined, strongest(state, standing.length ? standing : left)) : null;
}

/**
 * Whether the player asks for a ceasefire in a war, or for the peace that would stop it too – not for one it was asked about and
 * has not said yes to, nor for a peace with one enemy of several, which asks the others for nothing.
 */
export function seeksTruce(state: GameState, war: War, orders: readonly string[], map: Regions | undefined): boolean {
  if (!governs(state)) return true;
  const yes = new Set(agreedEnds(state, orders).map((a) => a.id));
  const by = unasked(state, war, orders, map);
  if (soughtStill(state, war, orders, map).some((s) => leaverBy(state, war, s.answer) === undefined && (by(s) !== null || yes.has(askId(war, s.answer.enemy))))) return true;
  const enemies = otherSide(war, state.player);
  const said = speaking(state, orders);
  const used = takenBy(state, war, said, map);
  return said.some((o) => !used.has(o) && endingsOf(state, [o], map).some((e) => e.act === "ceasefire" && (!e.with.length || e.with.some((t) => enemies.includes(t))) && !e.against.some((t) => enemies.includes(t))));
}

/**
 * The terms the player sets a beaten enemy, for a line of the answer's "peaceTerms": null where its words ask for no such peace,
 * or it was asked about it and has not said yes. Where land is held of it, the terms are those that do with it what the order
 * says: the game master chooses among them, and the engine keeps it to them. A government the order does not set up is none of
 * them: the land would pass to one the player was never asked about.
 */
export function dictatedTerms(state: GameState, war: War, enemy: string, terms: PeaceTerms, orders: readonly string[], map: Regions | undefined): PeaceTerms | null {
  if (!governs(state)) return terms;
  const by = soughtStill(state, war, orders, map).filter((s) => s.answer.enemy === enemy || !s.named.length || s.named.includes(enemy));
  if (!by.length) return null;
  // Of this enemy: what the order says of France's land is not said of Poland's, nor is "End the war" beside the panel's text for it.
  const its = by.filter((s) => s.answer.enemy === enemy);
  const own = [...new Set((its.length ? its : by).flatMap((s) => s.own))];
  const pressed = pressedLand(state, own, enemy);
  const land = pressed ?? landBy(state, own, sidesNamed(state).foe, enemy);
  const given = terms === "government" && land !== "government" ? "restore" : terms;
  const doing = !land ? given : land !== "back" ? land : RETURNING.has(terms) ? terms : "restore";
  const id = askId(war, enemy);
  if (orderedEnds(state, orders, map).some((e) => e.id === id)) return agreedEnds(state, orders).some((a) => a.id === id) ? doing : null;
  const answer: PeaceAnswer = its[0]?.answer ?? { ...by[0].answer, enemy, beaten: true };
  const held = [...heldOfSide(state, war, { enemy, beaten: true }), ...lostBy(askedOutcome(state, war, answer, land === "government", map), state.player)];
  if (!held.length) return given;
  if (land === "annex") return keepsAll(state, war, enemy, map) ? land : null;
  const kept = landKept(state, orders, map);
  return pressed && !held.some((id) => kept.has(id)) ? doing : null;
}

type LandLeft = OrderedEnd & Required<Pick<OrderedEnd, "withdrawal">>;
/** The orders that take troops out of others' land, each a line of its own. */
function withdrawals(state: GameState, cast: readonly Withdrawal[], orders: readonly string[]): LandLeft[] {
  return [...new Set(cast.map((w) => w.order))].map((n) => {
    const by = cast.filter((w) => w.order === n);
    const war = warsOf(state).find((w) => by.some((x) => ofWar(w, state.player, x)));
    const enemies = war ? by.map((w) => w.from).filter((t) => otherSide(war, state.player).includes(t)) : [];
    return {
      id: `withdraw:${n}`,
      ...(war ? { war } : {}),
      how: "withdraw",
      with: strongest(state, enemies.length ? enemies : by.map((w) => w.from)),
      orders: [orders[n - 1]],
      sure: true,
      withdrawal: { cast: by, land: by.flatMap((w) => w.regions).sort(), leaves: warsLeft(state, by).some((e) => e.act === "leave") },
    };
  });
}
/** Whether a withdrawal is asked about: it gives land back, or takes the player out of a war. Otherwise the troops only move. */
const asksWord = (state: GameState, { withdrawal }: LandLeft) => withdrawal.land.length > 0 || warsLeft(state, withdrawal.cast).length > 0;

type LandCeded = OrderedEnd & Required<Pick<OrderedEnd, "war" | "cession">>;
/**
 * The orders that hand land of the player's own to an enemy, each a line of its own. Not one given for a peace whose words could not
 * be read: the land is not given for nothing, and the player is told (undoneOrders).
 */
function cessions(state: GameState, ceded: readonly Cession[], orders: readonly string[], map: Regions | undefined): LandCeded[] {
  if (!ceded.length) return [];
  const { enemies, foe } = sidesNamed(state);
  return ceded.flatMap((c): LandCeded[] => {
    const war = warsOf(state).find((w) => otherSide(w, state.player).includes(c.to));
    if (!war) return [];
    const text = orders[c.order - 1];
    const forPeace = endingsOf(state, [text], map).some((e) => e.act !== "surrender" && (!e.with.length || e.with.includes(c.to))) || talksOfPeace(text, foe, othersPeace(state, foe));
    if (!forPeace && leftOpen(orderFor(state, text, enemies), foe, false, true)) return [];
    return [{ id: `cede:${c.order}:${c.to}`, war, how: "cede", with: c.to, orders: [text], sure: true, cession: { ...c, forPeace } }];
  });
}

/** An offer by what it offers. */
const termsOf = (o: PeaceOffer) => [o.terms, o.cause ?? "", o.leaves ?? "", ...(o.ceasefire ? ["ceasefire"] : []), ...(o.separate ? ["separate"] : [])].join("/");

/**
 * What an act that settles a war does to the land, read by settling it on a copy of the state: the window's lines
 * (components/game/EndWarDialog.tsx), and what a yes is held to. Null for a ceasefire, which moves none.
 */
export function settlementOf(state: GameState, { war, how, offer, ask, government }: Pick<OrderedEnd, "war" | "how" | "offer" | "ask" | "government">, map?: Regions): OfferOutcome | null {
  if (!war || how === "truce") return null;
  return offer ? offerOutcome(state, war, offer, map ?? null) : ask ? askedOutcome(state, war, ask, government === true, map) : yieldOutcome(state, war, map ?? null);
}

/**
 * What an act does, as the window shows it (components/game/EndWarDialog.tsx). `beside` are the other withdrawals the player says
 * yes to: together they may end a war none ends alone.
 */
export function shownOf(state: GameState, { war, how, offer, ask, government, withdrawal, cession }: Pick<OrderedEnd, "war" | "how" | "offer" | "ask" | "government" | "withdrawal" | "cession">, map?: Regions, beside: readonly Withdrawal[] = []): ShownEnd {
  if (cession) return { sides: "", lost: cession.regions, got: [] };
  if (withdrawal) {
    const all = [...withdrawal.cast, ...beside.filter((w) => !withdrawal.cast.some((x) => x.order === w.order && x.from === w.from))];
    const left = warsLeft(state, all).filter((e) => withdrawal.cast.some((w) => ofWar(e.war, state.player, w)));
    return {
      sides: war ? sidesLine(war) : "",
      lost: withdrawal.land,
      got: [],
      ...(left.some((e) => e.act === "leave") ? { leaver: state.player } : {}),
      wars: left.map((e) => ({ war: e.war.id, sides: e.sides, act: e.act })),
    };
  }
  if (!war) return { sides: "", lost: [], got: [] };
  const said = { sides: sidesLine(war), ...(offer ? { offer: termsOf(offer) } : {}) };
  const o = settlementOf(state, { war, how, offer, ask, government }, map);
  if (!o) return { ...said, lost: [], got: [] };
  const moved = [...o.ceded, ...o.back, ...o.left, ...(o.ruled ?? [])];
  const ids = (who: "from" | "to") => moved.filter((m) => m[who] === state.player).map((m) => m.id);
  return { ...said, lost: ids("from"), got: ids("to"), ...(o.leaver ? { leaver: o.leaver } : {}), ...(o.falls ? { falls: true as const } : {}) };
}

/** The withdrawals among some acts. */
export const castOf = (ends: readonly OrderedEnd[]): Withdrawal[] => ends.flatMap((e) => e.withdrawal?.cast ?? []);

/** Whether an act settles a war for the player: it is over for it, whoever fights on. A ceasefire does not, nor a peace with one enemy of several. */
export const settlesWar = (state: Pick<GameState, "player">, how: EndingHow, shown: Pick<ShownEnd, "leaver">) =>
  how !== "truce" && how !== "withdraw" && how !== "cede" && (shown.leaver === undefined || shown.leaver === state.player);

/**
 * Whether two acts cannot both be carried out: in one war, one of them ends it for the player and the other makes a peace or a
 * ceasefire there; two with the same enemy; or a withdrawal from land that the other act gives the player, or a government set up
 * there. All others stand side by side: the troops leave the Sinai, and the guns fall silent.
 */
export function clashes(state: Pick<GameState, "player">, a: OrderedEnd, b: OrderedEnd, shown: (e: OrderedEnd) => ShownEnd): boolean {
  if (a.id === b.id) return false;
  const landOf = (e: OrderedEnd) => e.withdrawal?.land ?? e.cession?.regions;
  const [mine, theirs] = [landOf(a), landOf(b)];
  if (mine && theirs) return false;
  if (mine || theirs) {
    const other = mine ? b : a;
    const { got, lost } = shown(other);
    const taken = new Set(other.government ? [...got, ...lost] : got);
    return (mine ?? theirs)!.some((id) => taken.has(id));
  }
  return a.war?.id === b.war?.id && (a.with === b.with || settlesWar(state, a.how, shown(a)) || settlesWar(state, b.how, shown(b)));
}

/**
 * Whether an end is no worse for the player than it was shown: the same sides, the same offer, the same one out of the war, no
 * province lost beside those it was told of and none missing of those it was to get – unless the turn brought it home already.
 * What its army took of another's land since the state it was shown in (`was`) goes back with the rest, as the window says: no
 * army that advances would have a peace otherwise.
 */
function asShown(state: GameState, shown: ShownEnd, now: ShownEnd, was: Pick<GameState, "regions">): boolean {
  const taken = (id: string) => was.regions[id] !== undefined && was.regions[id].owner !== state.player && was.regions[id].controller !== state.player;
  const mine = (id: string) => state.regions[id]?.owner === state.player && state.regions[id]?.controller === state.player;
  const [lost, got] = [new Set(shown.lost), new Set(now.got)];
  return now.sides === shown.sides && now.offer === shown.offer && now.leaver === shown.leaver && (!now.falls || shown.falls === true) && now.lost.every((id) => lost.has(id) || taken(id)) && shown.got.every((id) => got.has(id) || mine(id));
}

const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));
/** Whether an act is what the window showed of it, to the last province: an answer holds for nothing else, better or worse. */
function sameShown(a: ShownEnd, b: ShownEnd): boolean {
  const wars = (s: ShownEnd) => (s.wars ?? []).map((w) => [w.war, w.act, w.sides].join("/"));
  return a.sides === b.sides && a.offer === b.offer && a.leaver === b.leaver && a.falls === b.falls && sameSet(a.lost, b.lost) && sameSet(a.got, b.got) && sameSet(wars(a), wars(b));
}

const sameEnd = (a: WarAnswer, e: Pick<OrderedEnd, "id" | "war" | "with" | "orders">) => a.id === e.id && a.war === e.war?.id && a.with === e.with && a.orders.length === e.orders.length && a.orders.every((o) => e.orders.includes(o));
const wordNow = (state: GameState): readonly WarAnswer[] => (state.warWord?.turn === state.turn ? state.warWord.answers : []);

/**
 * The state without the player's answers. They are for the sending they were given for alone (PM, 22 December 2026): a turn sent
 * again after a failure, from a save or in another tab is asked about again (components/game/GameClient.tsx endTurn).
 */
export function withoutWord(state: GameState): GameState {
  if (!state.warWord) return state;
  const next = { ...state };
  delete next.warWord;
  return next;
}

/** The answers in the window with one more. A yes sets the acts that cannot be done beside it to no, where the player sees it (clashes). */
export function answering(answers: ReadonlyMap<string, boolean>, id: string, yes: boolean, against: readonly string[]): Map<string, boolean> {
  const next = new Map(answers).set(id, yes);
  if (yes) for (const other of against) next.set(other, false);
  return next;
}

/** Whether the player has answered for each of these acts, yes or no, as it stands now: its words, enemy, war, land and terms. */
export function answeredFor(state: GameState, ends: readonly OrderedEnd[], map?: Regions): boolean {
  const answer = (e: OrderedEnd) => wordNow(state).find((a) => sameEnd(a, e));
  const yes = castOf(ends.filter((e) => answer(e)?.yes));
  return ends.every((e) => {
    const a = answer(e);
    return a?.shown !== undefined && sameShown(a.shown, shownOf(state, e, map, yes));
  });
}

/** The state with the player's answers in it, each with what it was shown: yes for the acts given by id, no for the rest – and for one that clashes with an earlier yes. */
export function giveWord(state: GameState, ends: readonly OrderedEnd[], yes: ReadonlySet<string>, map?: Regions): GameState {
  const seen = new Map<string, ShownEnd>();
  const shown = (e: OrderedEnd) => {
    const was = seen.get(e.id) ?? shownOf(state, e, map);
    seen.set(e.id, was);
    return was;
  };
  const kept: OrderedEnd[] = [];
  for (const e of ends) if (yes.has(e.id) && !kept.some((k) => clashes(state, k, e, shown))) kept.push(e);
  const cast = castOf(kept);
  return {
    ...state,
    warWord: {
      turn: state.turn,
      answers: ends.map((e) => ({
        id: e.id,
        ...(e.war ? { war: e.war.id } : {}),
        how: e.how,
        with: e.with,
        orders: e.orders,
        yes: kept.includes(e),
        shown: e.withdrawal ? shownOf(state, e, map, cast) : shown(e),
      })),
    },
  };
}

/** An end of a war the player has confirmed; with neither an offer nor an enemy asked, a surrender. */
export interface ConfirmedEnd {
  id: string;
  war: War;
  how: EndingHow;
  with: string;
  offer?: PeaceOffer;
  /** The enemy's answer to the peace asked of it: only one that agrees makes it. */
  ask?: PeaceAnswer;
  /** The orders set that beaten enemy terms: the answer's, given beside the player's yes, make this peace. */
  terms?: true;
  /** They set up a government in the land held: the engine does, whatever the answer brings. */
  government?: true;
  shown: ShownEnd;
}

/** The player's answers of this turn to orders among the turn's own, or to what it signed this turn; none where it does not govern. */
function answersTo(state: GameState, orders: readonly string[]): WarAnswer[] {
  if (!governs(state) || !wordNow(state).length) return [];
  const given = new Set(orders.map((o) => o.trim()));
  const signed = new Set(warsOf(state).flatMap((w) => signedWith(state, w).map((s) => s.text.trim())));
  return wordNow(state).filter((a) => a.orders.some((o) => given.has(o.trim()) || (a.how === "ask" && signed.has(o.trim()))));
}

/** The ends of wars the player said yes to, by this turn's answer. A withdrawal's yes is `agreedWithdrawals`', a cession's `agreedCessions`'. */
export const agreedEnds = (state: GameState, orders: readonly string[]): WarAnswer[] => answersTo(state, orders).filter((a) => a.yes && a.how !== "withdraw" && a.how !== "cede");

/**
 * The withdrawals the orders give (engine/withdrawal.ts castWithdrawals), as the player has answered for them, each for itself:
 * one that gives land back or takes the player out of a war is carried out on a yes to it alone (PM, 22 December 2026), and the
 * wars end that the withdrawals carried out end together, as they were shown. One that only moves troops needs no answer.
 */
export function agreedWithdrawals(state: GameState, orders: readonly string[], map: Regions | undefined): WithdrawalsGiven {
  const lines = signs(state) ? withdrawals(state, landOrders(state, orders, map).cast, orders) : [];
  if (!lines.length) return { cast: [], ends: [], held: [] };
  const answers = answersTo(state, orders);
  const [cast, held, seen]: [Withdrawal[], HeldBack[], NonNullable<ShownEnd["wars"]>] = [[], [], []];
  for (const e of lines) {
    const a = answers.find((x) => sameEnd(x, e));
    const lost = new Set(a?.shown?.lost);
    if (!asksWord(state, e) || (a?.yes && a.shown && e.withdrawal.land.every((id) => lost.has(id)))) {
      cast.push(...e.withdrawal.cast);
      seen.push(...(a?.shown?.wars ?? []));
    } else held.push({ ...(e.war ? { war: e.war } : {}), orders: [e.withdrawal.cast[0].order], asked: a !== undefined && !a.yes, from: e.with, land: e.withdrawal.land, text: e.orders[0] });
  }
  const ends = warsLeft(state, cast).filter((e: WarLeft) => seen.some((s) => s.war === e.war.id && s.act === e.act && s.sides === e.sides));
  // Two orders that leave a country's land between them leave the whole of it, with what the turn's fighting adds.
  return { cast: together(state, cast), ends, held };
}

/**
 * Why a yes of the player's to the end of a war no longer counts, by the state the turn has come to: `end` is that act as it was
 * read before the turn, none where it was gone by then. Told in the report (outcome.ts) and to the stage that writes the story.
 */
export function whyVoid(next: GameState, answer: WarAnswer, end: ConfirmedEnd | undefined, map?: Regions): VoidWhy {
  const war = next.wars.find((w) => w.id === answer.war);
  if (!war || !inWar(war, next.player)) return "over";
  if (sidesLine(war) !== answer.shown?.sides) return "sides";
  if (!end || (end.offer && offerKind(next, war, end.offer, map) !== end.how)) return "offer";
  const now = shownOf(next, { ...end, war }, map);
  if (now.offer !== answer.shown.offer) return "offer";
  return now.leaver !== answer.shown.leaver ? "sides" : "land";
}

/** Whether the player has said yes to an act of these orders. */
export const saidYes = (state: GameState, orders: readonly string[]): boolean => answersTo(state, orders).some((a) => a.yes);

/** Land of its own the player hands to an enemy, and what it answered for it. */
export interface CessionsGiven {
  given: (Cession & { war: War; forPeace: boolean; text: string })[];
  held: (Cession & { war: War; asked: boolean; text: string })[];
}

/** The cessions the orders give, as the player has answered for them: none is made without a yes to it. */
export function agreedCessions(state: GameState, orders: readonly string[], map: Regions | undefined): CessionsGiven {
  const out: CessionsGiven = { given: [], held: [] };
  const lines = signs(state) ? cessions(state, landOrders(state, orders, map).ceded, orders, map) : [];
  if (!lines.length) return out;
  const answers = answersTo(state, orders);
  for (const e of lines) {
    const a = answers.find((x) => sameEnd(x, e));
    const it = { ...e.cession, war: e.war, text: e.orders[0] };
    if (a?.yes && a.shown && e.cession.regions.every((id) => a.shown!.lost.includes(id))) out.given.push(it);
    else out.held.push({ ...it, asked: a !== undefined && !a.yes });
  }
  return out;
}

/** The land passes to the enemy the player cedes it to. In place. */
export function applyCession(next: GameState, c: Cession, applied: AppliedChange[]): void {
  for (const id of c.regions) {
    const r = next.regions[id];
    if (!r || r.owner !== next.player) continue;
    r.owner = c.to;
    r.controller = c.to;
    delete r.behind;
    delete r.contested;
    delete r.held;
    delete r.taken;
    applied.push({ kind: "annex", region: id, from: next.player, to: c.to });
  }
}

/**
 * The ends of wars the player said yes to, by an answer of this turn to orders among the turn's own, in a war it still fights
 * – and, for an offer, while that offer stands. Nothing is read from a text here. The engine carries them out (`madeEnds`).
 */
export function confirmedEnds(state: GameState, orders: readonly string[], map?: Regions): ConfirmedEnd[] {
  const yes = agreedEnds(state, orders);
  if (!yes.length) return [];
  const { foe } = sidesNamed(state);
  return yes.flatMap((a): ConfirmedEnd[] => {
    const war = state.wars.find((w) => w.id === a.war);
    if (!war || !a.shown || a.shown.sides !== sidesLine(war) || !otherSide(war, state.player).includes(a.with)) return [];
    const end = { id: a.id, war, how: a.how, with: a.with, shown: a.shown };
    if (a.how === "surrender") return [end];
    if (a.how === "ask") {
      const ask = peaceAsked(state, war, map, undefined, undefined, undefined, a.with);
      if (!ask) return [];
      const own = a.orders.filter((o) => orders.some((x) => x.trim() === o.trim()));
      const government = ask.beaten && (pressedLand(state, own, a.with) ?? landBy(state, own, foe, a.with)) === "government";
      return [{ ...end, ask, ...(ask.beaten && (government || own.some((o) => namesTerms(o, foe, a.with))) ? { terms: true as const } : {}), ...(government ? { government: true as const } : {}) }];
    }
    const offer = offersIn(state, war).find((o) => o.by === a.with);
    return offer && termsOf(offer) === a.shown.offer && offerKind(state, war, offer, map) === a.how ? [{ ...end, offer }] : [];
  });
}

/** The confirmed ends that take effect: a peace asked of an enemy only where it agrees. */
export const madeEnds = (ends: readonly ConfirmedEnd[]): ConfirmedEnd[] => ends.filter((e) => !e.ask || e.ask.agrees);

/**
 * Whether an end the player confirmed is still the one it was shown once the turn comes to it: others have joined or left that
 * war by then, or taken land. Where it is not, it ends nothing (engine/outcome.ts) – never a worse peace than the one agreed to.
 * `was` is the state the turn began in.
 */
export function stillShown(next: GameState, end: ConfirmedEnd, map?: Regions, was: Pick<GameState, "regions"> = next): boolean {
  const war = next.wars.find((w) => w.id === end.war.id);
  if (!war || sidesLine(war) !== end.shown.sides || (end.offer && offerKind(next, war, end.offer, map) !== end.how)) return false;
  // Too little of the country is left in the player's hands to set up a government in.
  if (end.government && !provisionalChance(next, next.player, end.with)) return false;
  return asShown(next, end.shown, shownOf(next, { ...end, war }, map), was);
}

/** What the player has signed about a war beside its orders, and with whom: agreements of this turn's talks with an enemy of it, by letter or at a table it sat at. */
function signedWith(state: GameState, war: War): { text: string; with: string[] }[] {
  const enemies = otherSide(war, state.player);
  const letters = enemies.flatMap((t) =>
    (state.diplomacy[t] ?? []).filter((m) => m.turn === state.turn && m.from === "them" && m.stance === "agree").map((m) => ({ text: `${m.text} ${m.summary ?? ""}`.trim(), with: [t] })),
  );
  const tables = (state.summits ?? [])
    .filter((s) => s.live && s.heldTurn === state.turn && s.participants.some((t) => enemies.includes(t)))
    .flatMap((s) => (s.agreements ?? []).map((text) => ({ text, with: s.participants.filter((t) => enemies.includes(t)) })));
  return [...letters, ...tables];
}

/** An order the engine could not carry out by its words, by its number, and the land it names that stays held. */
export interface Undone {
  n: number;
  order: string;
  land: string[];
  /** Only that of it: another act of the same order is read, and has its own answer. */
  part?: true;
  /** That part is of troops leaving, and does not say what land. */
  leaving?: true;
}

/**
 * The orders that may speak of ending a war or leaving land and yield no act, by their numbers: the engine carries none of them
 * out, and the game master is told so (PM, 22 December 2026). The list of phrases a reader knows is never whole, and it cannot
 * tell a peace with the unions from one with the enemy: the player is told only of a part of an order whose rest is carried
 * out, and the game master judges the others. Not one whose words are plain and end nothing
 * (warOrders.ts leftOpen), nor one about a peace between other countries. An order that does one thing and leaves another open is
 * told of for that part: land under a condition, a peace in words not followed beside a withdrawal, or the land of an enemy its
 * peace is not with ("Make peace with Poland and annex France"). "Make peace and withdraw our troops" is done by its peace; "Cease
 * fire and withdraw our troops" is not, for a ceasefire holds the line, nor is "Peace with Egypt, return its land" where only
 * Egypt's ceasefire can be taken by it.
 */
export function undoneOrders(state: GameState, orders: readonly string[], map?: Regions): Undone[] {
  if (!signs(state) || !orders.length) return [];
  const land = landOrders(state, orders, map);
  const ceded = cessions(state, land.ceded, orders, map);
  const wars = warsOf(state);
  const { enemies, foe } = sidesNamed(state);
  const offered = wars.some((w) => offersIn(state, w).length > 0);
  const others = Object.keys(state.countries).filter((t) => t !== state.player && !enemies.includes(t) && !state.countries[t].dormant);
  return orders.flatMap((order, i): Undone[] => {
    const n = i + 1;
    const acts = endingsOf(state, [order], map);
    const spoken = land.spoken.find((o) => o.order === n)?.land ?? [];
    const given = new Set(spoken.length ? wars.flatMap((w) => [...takenIn(state, w, [order], map), ...asksIn(state, w, [order], map)]).flatMap((e) => shownOf(state, e, map).lost) : []);
    const missed = spoken.filter((id) => !given.has(id));
    const unclear = land.open.find((o) => o.order === n);
    const open = unclear || missed.length ? { land: [...new Set([...(unclear?.land ?? []), ...missed])].sort() } : undefined;
    const moves = [...land.cast.filter((w) => w.order === n).map((w) => w.from), ...ceded.filter((c) => c.cession.order === n).map((c) => c.with)];
    const unread =
      wars.length > 0 &&
      !acts.length &&
      !talksOfPeace(order, foe) &&
      leftOpen(orderFor(state, order, enemies), foe, offered, moves.length > 0) &&
      (foe.who(order).length > 0 || !others.some((t) => callsIt(state, order, t))) &&
      // Terms set to a beaten enemy are asked about, or settled by their words.
      !(setsTerms(order, foe) && wars.some((w) => soughtIn(state, w, [order], map, []).length > 0));
    if (acts.length || moves.length) {
      const beside = acts.length && acts.every((e) => e.with.length) ? landNamed(order, foe).filter((t) => !moves.includes(t) && !acts.some((e) => e.with.includes(t))) : [];
      const left = new Set([...(open?.land ?? []), ...Object.keys(state.regions).filter((id) => state.regions[id].controller === state.player && beside.includes(state.regions[id].owner))]);
      const leaving = !left.size && unclear !== undefined && !moves.length && acts.every((e) => e.act === "ceasefire");
      return left.size || unread || leaving ? [{ n, order, land: [...left].sort(), part: true, ...(leaving ? { leaving } : {}) }] : [];
    }
    if (open) return [{ n, order, land: open.land }];
    return unread ? [{ n, order, land: [] }] : [];
  });
}

/** For the game master: the orders the engine could not read, and the land the player has ceded or not confirmed that it cedes. */
export function describeUndone(state: GameState, orders: readonly string[], map?: Regions): string[] {
  const { given, held } = agreedCessions(state, orders, map);
  const name = (t: string) => `${en(state.countries[t]?.name ?? t)} [${t}]`;
  const lines = [
    ...undoneOrders(state, orders, map).map((o) =>
      o.part && !o.land.length && !o.leaving
        ? `- [order ${o.n}] also speaks of ending a war, in words that do not tell the engine what to carry out: no peace, surrender or ceasefire comes of that part. Say so in the story; the rest of the order stands.`
        : o.part
        ? `- [order ${o.n}] also speaks of leaving land or of keeping it, under a condition or in words that do not tell the engine what to carry out: the troops stay there, and that land does not change hands. Say so in the story; the rest of the order stands.`
        : `- [order ${o.n}] may speak of leaving land, giving it back or stopping the war. The engine has carried out nothing of that, and the land stays. If that is what it asks, say so in its verdict: it was not done, and what was unclear. If it asks for something else, judge it as usual.`,
    ),
    ...given.map(
      (c) => `- [order ${c.order}] the player hands ${c.regions.length} province${c.regions.length === 1 ? "" : "s"} of its own to ${name(c.to)}, and has confirmed it: ${c.forPeace ? "the engine moves the land if that peace is made this turn, and not otherwise" : "the engine moves the land"}. Give no "transfers" for it.`,
    ),
    ...held.map((c) => `- [order ${c.order}] ${c.asked ? "the player was asked and does not cede its land" : "the player has not confirmed that it cedes its land"} to ${name(c.to)}: none of it changes hands.`),
  ];
  return lines.length ? ["", "OTHER ORDERS ON THE END OF WARS AND ON LAND (decided by the engine):", ...lines] : [];
}

/** Why a yes no longer counts, for the game master. */
export const VOID_REASONS: Record<VoidWhy, string> = {
  sides: "a country entered or left this war during the period",
  land: "the land it was about changed hands during the period",
  offer: "the enemy's offer is no longer the one the player was shown",
  over: "the player was out of this war before it came to that",
};

/**
 * For the stage that tells the story: what the player confirmed and this period's decisions have made void, with the reason the
 * report gives, so that nobody tells a capitulation the engine does not carry out. `applied` is the turn applied ahead of its
 * story (stages.ts aheadTurn), so the two cannot differ.
 */
export function describeVoided(applied: readonly AppliedChange[]): string[] {
  const lines = applied.flatMap((c) => {
    if (c.kind !== "word-void" || !c.why) return [];
    const why = VOID_REASONS[c.why];
    if (c.withdrawal === "left") return [`- ${c.war}: ${why}, so it does not end by the withdrawal the player confirmed. The troops leave that land all the same, and the war goes on.`];
    const act = `what the player confirmed by its order "${c.order}" is not carried out`;
    return [c.why === "over" ? `- ${c.war}: ${why}: ${act}.` : `- ${c.war}: ${why}, so ${act}, and the war goes on: tell no peace, surrender or ceasefire by it.`];
  });
  return lines.length ? ["", "CONFIRMED BY THE PLAYER, AND VOID BY WHAT WAS DECIDED THIS PERIOD (this stands over what is said of these orders above):", ...lines] : [];
}

/**
 * How the engine read this turn's orders on surrender, peace and a ceasefire, and what the player answered, for the game
 * master, by their numbers in its list of orders. The engine settles the player's wars by that answer (engine/outcome.ts), so a
 * story told by another reading parts from the map: a capitulation told while the army fights on, or a peace the story knows
 * nothing of. An order that speaks of these things and ends nothing is told as such. No line where no order speaks of them. For
 * a player who governs: another's orders end no war. A withdrawal is told on its own (engine/withdrawal.ts describeWithdrawals),
 * and so are land ceded and the orders that could not be read (describeUndone).
 */
export function describeEndings(state: GameState, orders: readonly string[], map?: Regions): string[] {
  const mine = warsOf(state);
  if (!mine.length) return [];
  const { foe } = sidesNamed(state);
  const speaking = orders.flatMap((order, i) => {
    const acts = endingsOf(state, [order], map);
    return acts.length || speaksOfEnding(order, foe) ? [{ order, n: i + 1, acts }] : [];
  });
  if (!speaking.length) return [];
  const name = (t: string) => `${en(state.countries[t]?.name ?? t)} [${t}]`;
  const among = (w: War, tags: readonly string[]) => otherSide(w, state.player).some((t) => tags.includes(t));
  const [reading, holders, lost] = [readState(state, map), holdingLand(state), lostShares(state)];
  const answers = new Map(mine.map((w) => [w.id, peaceAsked(state, w, map, reading, holders, lost)] as const));
  const ends = orderedEnds(state, orders, map).filter((e) => !e.withdrawal && !e.cession);
  const confirmed = confirmedEnds(state, orders, map);
  const settledBy = (e: OrderedEnd) => confirmed.some((c) => c.id === e.id);
  /** What the orders make of the land held of a beaten enemy, for its terms. */
  const landOf = (w: War, enemy: string): string => {
    const land = soughtIn(state, w, orders, map).find((s) => s.answer.enemy === enemy)?.land;
    if (!land) return "";
    return `; by the order the land held of it ${land === "back" ? "goes back: restore, demilitarise or reparations" : land === "annex" ? "is annexed: annex" : "gets a government the player sets up: government"}`;
  };

  /** What the player answered for an end its orders were read to mean, and what the engine does by it. */
  const word = (e: OrderedEnd): string => `${answered(e)}${settledBy(e) && (!e.ask || e.ask.agrees) && shownOf(state, e, map).falls ? `. That peace ends the civil war, and the player's own government with it: the land it held is ${name(e.with)}'s` : ""}`;
  const answered = (e: OrderedEnd): string => {
    const who = name(e.with);
    if (e.ask) {
      if (settledBy(e) && e.government) return `the player sets up a government in the land it holds of ${who} and has confirmed that this land passes to it: give "government" for ${who} in "peaceTerms", with its name and its leader, and leave the war out of "warsEnded". Without that line the engine sets one up under a plain name`;
      if (settledBy(e) && e.terms) return `the player sets ${who} terms of peace and has confirmed that all the land held of it may go back by them: give them in "peaceTerms", as the order names them, and leave the war out of "warsEnded". Without them the engine makes a plain peace`;
      if (settledBy(e)) return e.ask.agrees ? `the player asks ${who} for peace and has confirmed what it gives back, and ${who} takes it: the engine makes that peace: leave it out of "warsEnded"` : `the player asks ${who} for peace, and it refuses: the war goes on`;
      const was = wordNow(state).some((a) => sameEnd(a, e));
      return `${was ? `the player was asked and does not want the peace its order would bring with ${who}` : `the player has not confirmed the peace it asks ${who} for, which gives land back or takes others out of the war`}: none is made, and the war goes on`;
    }
    const thing = e.how === "truce" ? `the ceasefire ${who} has proposed` : e.how === "terms" ? `the peace ${who} has asked for` : `the peace ${who} has offered`;
    if (settledBy(e)) {
      if (e.how === "surrender") return "the player gives in, and has confirmed it. The engine takes it out of the war and leaves the enemy the land it holds: tell a capitulation";
      if (e.how === "terms") return `the player grants ${thing}, and has confirmed it: the engine makes it on the terms ${who} named: leave it out of "peaceTerms"`;
      if (e.how === "truce") return `the player takes ${thing}, and has confirmed it: the engine stops the war on the line held`;
      return `the player takes ${thing}, and has confirmed it: the engine makes that peace. No capitulation`;
    }
    const asked = wordNow(state).some((a) => sameEnd(a, e));
    if (e.how === "surrender") return asked ? "the player was asked and does not mean a surrender: it gives in to nobody, and the war goes on" : "the player has not confirmed a surrender: nothing ends, and the war goes on";
    return asked ? `the player was asked and does not take ${thing}: the war goes on` : `the player has not confirmed that it takes ${thing}: nothing is signed, and the war goes on`;
  };
  /** The enemy's answer, decided before the turn, to a peace or a ceasefire some acts ask of it; undefined where none does. */
  const asked = (w: War, acts: readonly Ending[]): string | undefined => {
    // One that names nobody is asked of all.
    const asks = acts.filter((e) => e.act !== "surrender" && e.act !== "terms" && (!e.with.length || among(w, e.with)));
    if (!asks.length) return undefined;
    // Each is asked of the enemy it names; the strongest answers for its side.
    const enemies = liveEnemies(state, w);
    const named = [...new Set(asks.flatMap((e) => e.with))].filter((t) => enemies.includes(t));
    const one = named.length && enemies.length && !named.includes(strongest(state, enemies)) ? strongest(state, named) : undefined;
    const answer = one ? peaceAsked(state, w, map, reading, holders, lost, one) : answers.get(w.id);
    if (!answer) return undefined;
    const enemy = name(answer.enemy);
    // A ceasefire stops the whole war, so the one who answers for that side decides on it, whomever the order names
    // (engine/outcome.ts). One an enemy has proposed is the player's to take, by its own word (above).
    const side = asks.some((e) => e.act === "ceasefire") ? truceAnswer(state, w, leaving(state, w, madeEnds(confirmed), freePeaces(state, w, orders, map)), map) : null;
    const truce = side?.truce && !standingOffers(state, w, map).some((o) => o.kind === "truce");
    if (asks.every((e) => e.act === "ceasefire")) return side ? `the player asks ${name(side.enemy)}${named.length && !named.includes(side.enemy) ? ", which answers for its side," : ""} for a ceasefire, and it ${truce ? 'takes it ("truces")' : "refuses: the war goes on"}` : undefined;
    if (answer.offer) return `the player does not take the peace ${enemy} has offered: the war goes on`;
    if (answer.beaten) return `the player asks ${enemy} for peace. It is beaten, and the terms are the player's ("peaceTerms"${landOf(w, answer.enemy)})`;
    // The one asked for peace answers for a ceasefire by the same word; another may take the one the orders ask for beside it.
    const instead = side && truce ? `refuses, but ${side.enemy === answer.enemy ? "" : `${name(side.enemy)}, which answers for its side, `}takes a ceasefire ("truces")` : "refuses: the war goes on";
    return `the player asks ${enemy} for peace, and it ${answer.agrees ? 'takes it ("warsEnded")' : instead}`;
  };

  /** What some orders do in a war; undefined where they do nothing there. */
  const done = (w: War, said: typeof speaking): string | undefined => {
    const by = ends.filter((e) => e.war === w && said.some((s) => e.orders.includes(s.order)));
    // Each act has its answer; what the orders ask for beside them is told too. A surrender the player did not mean may stand
    // beside a peace it asks for in the same order.
    const told = new Set(by.filter((e) => e.how !== "surrender" || settledBy(e)).flatMap((e) => e.orders));
    const beside = asked(w, said.filter((s) => !told.has(s.order)).flatMap((s) => s.acts));
    const parts = [...by.map(word), ...(beside ? [beside] : [])];
    return parts.length ? parts.join("; ") : undefined;
  };

  // By the orders and the wars some act is read in; what the other orders leave as it was is told of the other wars.
  const read = new Set<number>();
  const settled = new Set<War>();
  const lines = mine.flatMap((w) => {
    const by = speaking.filter((s) => done(w, [s]) !== undefined).map(({ n }) => n);
    for (const n of by) read.add(n);
    if (by.length) settled.add(w);
    return by.length ? [`- ${by.length > 1 ? "Orders" : "Order"} ${by.join(", ")}, ${w.id}: ${done(w, speaking)}.`] : [];
  });
  for (const { order, n } of speaking) {
    if (read.has(n)) continue;
    const about = mine.filter((w) => mine.length <= 1 || among(w, foe.who(order)));
    if (!about.length) {
      lines.push(`- Order ${n} names none of the player's several enemies: it gives in to none of them and takes no offer.`);
      continue;
    }
    const stands = about.filter((w) => !settled.has(w)).flatMap((w) => {
      const answer = answers.get(w.id);
      const offers = standingOffers(state, w, map).map((o) => `the ${o.kind === "truce" ? "ceasefire" : "peace"} ${name(o.offer.by)} has offered stands untaken`);
      const beaten = answer?.beaten ? [`a peace with ${name(answer.enemy)} is on the terms the orders set ("peaceTerms"${landOf(w, answer.enemy)})`] : [];
      if (offers.length || beaten.length) return [...beaten, ...offers, ...(beaten.length ? [] : ["the war goes on"])];
      return answer ? [`${name(answer.enemy)} ${answer.agrees ? "would take a peace, if the order asks for one" : "takes no peace, and the war goes on"}`] : [];
    });
    lines.push(`- Order ${n} is no surrender and takes no offer${stands.length ? `: ${stands.join("; ")}` : ""}.`);
  }
  return [`HOW THE ENGINE READS THE ORDERS ON SURRENDER, PEACE AND A CEASEFIRE, AND WHAT THE PLAYER ANSWERED (it settles the player's wars by this: tell them so, and give them in "warsEnded" or "truces" only where it says so):`, ...lines];
}
