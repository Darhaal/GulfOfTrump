import { addYears } from "./abroad";
import { en } from "./text";
import { leaveWar } from "./warEnd";
import type { AppliedChange, GameState, MapRegion } from "./types";
import { placesNamed } from "./whereabouts";

/**
 * A government's order to take its troops out of another country's land it
 * holds. The engine reads it itself and hands the land back at the period's
 * end: it is the government's own to decide, and nothing else returned the
 * provinces. From a long game of 1991: a truce with Kazakhstan on the third
 * turn, an order to withdraw on the fourteenth, and on the fifteenth "a
 * thousand dead under occupation" in Kazakhstan – the provinces were still
 * held.
 *
 * Only an order that says to withdraw troops from a land it names ("from
 * Ukraine", "из Украины" – not "back from the border with Ukraine"), given
 * by a player who governs. One that sets a condition, prepares or threatens is
 * left to the game master.
 *
 * An army that leaves all it held of its enemies in a war has stopped
 * fighting it, or the front would march back in the next month by itself.
 * Where nothing is then left to fight over on the ground – neither side
 * holds or fights in the other's land – the war falls silent for a year (a
 * ceasefire): the other side has what it fought for. Where the player's
 * allies still fight it, the war is theirs and goes on: the player leaves
 * it. Where the enemy still holds the player's own land, nothing is
 * settled: the war goes on, and peace is to be made as any other. Leaving
 * one province of several is a move in a war that goes on.
 */

/** How long the guns stay silent after an army has left all it held, years. */
const SILENCE_YEARS = 1;

const WITHDRAW =
  /withdraw|pull(?:s|ing)? (?:out|back)|evacuat|bring\S* (?:the |our |all )?(?:troops|army|forces|soldiers) home|вывест|вывод|вывожу|выводим|отозвать|отзыва|отвест|отвод|вивест|вивед|вивод|виводим|відвест|відвед|відклика/i;
const TROOPS = /troop|army|armies|forces|soldier|garrison|division|contingent|войск|арми|солдат|гарнизон|част[иь]|дивизи|контингент|військ|армі|гарнізон|частин/i;
/** What the troops leave: the land after a "from" or an "out of", up to the clause's end – not a border they are pulled back from. */
const FROM = /(?:^|[\s,;(])(?:from|out of|из|изо|з|із|зі)\s+([^,.;:!?()]+)/giu;

const NOT_YET =
  /in exchange|provided that|as soon as|в обмен|при условии|после того|как только|в обмін|за умови|після того|щойно|prepar|подготов|підготу|threat|угрож|пригроз|погроз|(?:^|[^\p{L}])(?:if|unless|once|when|plan|если|когда|план|якщо|коли)(?:[^\p{L}]|$)/iu;

/** A withdrawal the engine reads in the orders: the order's number, whose land it is, and the provinces given back. */
export interface Withdrawal {
  order: number;
  from: string;
  regions: string[];
  /** The order leaves all the player held of that country: what the period's fighting adds is given back too. */
  whole: boolean;
}

/** The withdrawals the government's orders give in so many words: the land they name that the player holds and another owns. */
export function castWithdrawals(state: GameState, orders: readonly string[], map: Record<string, MapRegion> | null | undefined): Withdrawal[] {
  if (!map || (state.role && state.role.kind !== "leader") || (state.defeat && !state.defeat.continued)) return [];
  const out: Withdrawal[] = [];
  const taken = new Set<string>();
  orders.forEach((order, i) => {
    if (!WITHDRAW.test(order) || !TROOPS.test(order) || NOT_YET.test(order)) return;
    const byOwner = new Map<string, string[]>();
    const named = new Set<string>();
    const left = [...order.matchAll(FROM)].flatMap((m) => placesNamed(m[1], state, map, null));
    for (const id of new Set(left)) {
      const r = state.regions[id];
      if (r.owner !== state.player) named.add(r.owner);
      if (taken.has(id) || r.controller !== state.player || r.owner === state.player) continue;
      taken.add(id);
      (byOwner.get(r.owner) ?? byOwner.set(r.owner, []).get(r.owner)!).push(id);
    }
    for (const [from, regions] of [...byOwner].sort((a, b) => a[0].localeCompare(b[0]))) {
      const all = Object.values(state.regions).filter((r) => r.controller === state.player && r.owner === from).length;
      out.push({ order: i + 1, from, regions: regions.sort(), whole: regions.length >= all });
    }
    // An enemy the player holds nothing of – a war at sea and in the air, or fights in its provinces without a town held:
    // its troops leave all the same, and the war falls silent as after any whole withdrawal. From a long game of 1939:
    // "all troops withdrawn from Norway", and the war stayed open for thirteen months with nothing on the ground.
    for (const from of [...named].sort()) {
      if (byOwner.has(from) || out.some((w) => w.from === from)) continue;
      if (Object.values(state.regions).some((r) => r.owner === from && r.controller === state.player)) continue;
      if (!state.wars.some((w) => (w.attackers.includes(state.player) && w.defenders.includes(from)) || (w.defenders.includes(state.player) && w.attackers.includes(from)))) continue;
      out.push({ order: i + 1, from, regions: [], whole: true });
    }
  });
  return out;
}

/**
 * The land goes back to its owner once the period's borders are settled,
 * where the player still holds it – and with a whole withdrawal what the
 * period's fighting took, and the fights the player's army began there. A
 * war in which the player then holds nothing of its enemies' falls silent
 * (SILENCE_YEARS). In place; `to` is the period's end.
 */
export function applyWithdrawals(next: GameState, player: string, cast: readonly Withdrawal[], applied: AppliedChange[], to: string): void {
  for (const w of cast) {
    const ids = w.whole ? Object.keys(next.regions).filter((id) => next.regions[id].owner === w.from && (next.regions[id].controller === player || next.regions[id].contested === player)) : w.regions;
    for (const id of ids) {
      const r = next.regions[id];
      if (!r || r.owner !== w.from) continue;
      if (r.controller === player) {
        r.controller = r.owner;
        delete r.behind;
        delete r.contested;
        delete r.held;
        delete r.taken;
        applied.push({ kind: "liberate", region: id, from: player, to: r.owner });
      } else if (r.contested === player && w.whole) {
        delete r.contested;
        delete r.held;
        delete r.taken;
        applied.push({ kind: "repel", region: id, by: player, holder: r.controller, settled: true });
      }
    }
  }
  if (!cast.length) return;
  const gone = new Set(cast.map((w) => w.from));
  for (const war of next.wars) {
    const mine = war.attackers.includes(player) ? war.attackers : war.defenders.includes(player) ? war.defenders : null;
    if (!mine) continue;
    const theirs = mine === war.attackers ? war.defenders : war.attackers;
    if (!theirs.some((t) => gone.has(t)) || (war.truce && war.truce.until > to)) continue;
    const regions = Object.values(next.regions);
    const holds = regions.some((r) => theirs.includes(r.owner) && (r.controller === player || r.contested === player));
    if (holds) continue;
    // The enemy still on the player's own soil: nothing is settled by leaving theirs.
    if (regions.some((r) => r.owner === player && (theirs.includes(r.controller) || (r.contested !== undefined && theirs.includes(r.contested))))) continue;
    // Allies who still hold the enemy's land, or have the enemy on theirs: the war is theirs now, and the player is out of it.
    const allies = mine.filter((t) => t !== player);
    const stillFought = regions.some(
      (r) =>
        (theirs.includes(r.owner) && (allies.includes(r.controller) || (r.contested !== undefined && allies.includes(r.contested)))) ||
        (allies.includes(r.owner) && (theirs.includes(r.controller) || (r.contested !== undefined && theirs.includes(r.contested)))),
    );
    if (stillFought) {
      leaveWar(next, war, player, applied);
      applied.push({ kind: "peace", war: war.id, name: war.name, sides: [player] });
      continue;
    }
    war.truce = { until: addYears(to, SILENCE_YEARS) };
    applied.push({ kind: "truce", war: war.id, name: war.name, until: war.truce.until });
  }
}

/** For the game master: the withdrawals are decided, and the land is its owner's again when the period ends. */
export function describeWithdrawals(state: GameState, orders: readonly string[], map: Record<string, MapRegion> | null | undefined): string[] {
  const cast = castWithdrawals(state, orders, map);
  if (!cast.length) return [];
  const name = (tag: string) => en(state.countries[tag]?.name) || tag;
  return [
    "",
    "WITHDRAWALS THIS PERIOD (ordered by the government, decided and carried out by the engine – tell them as facts, never as refused, delayed or partial):",
    ...cast.map((w) => `- [order ${w.order}] ${w.regions.length ? `the player's troops leave the ${w.regions.length} province${w.regions.length === 1 ? "" : "s"} of ${name(w.from)} [${w.from}] they held: the land is ${name(w.from)}'s own again by the period's end, and nobody dies under occupation there after it` : `the player holds no land of ${name(w.from)} [${w.from}]: its forces fighting there stand down`}${w.whole ? "; having left all it held there, the player's army stops fighting there – where nothing is left to fight over the war falls silent, and where the player's allies fight on the player is out of it" : ""}. Give no "transfers" for it.`),
  ];
}
