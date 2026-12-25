import { armyNormOf, DIS_LINKS, UNION_BREAK, usualArmy } from "./economy";
import { fallFrom } from "./fate";
import { electoralAtStart } from "./parliament";
import { leaderOf, samePerson } from "./people";
import { planAsUnion } from "./plan";
import { peopleIn } from "./population";
import { SOVIET_REPUBLIC, YUGOSLAV_REPUBLIC } from "./scenarios/1991";
import { MONTENEGRO_IN_YUGOSLAVIA } from "./scenarios/1999";
import { MODERN } from "./scenarios/coldwar";
import { en } from "./text";
import type { AppliedChange, ChronicleEntry, GameState, Localized, MapRegion, Party, Politics } from "./types";
import { exact, round2 } from "./num";

/**
 * A union comes apart along its republics. The game master moves a whole
 * country with one line ({ "country": "ussr", "to": "russia" }), and taken
 * at its word that line gave Russia every province of the Soviet Union –
 * Kyiv, Minsk, Tashkent, Tbilisi – while the story told of fifteen
 * independent republics. So the engine reads such a line by the map:
 *
 * - when the country named in "to" is one of the union's own nations – its
 *   homeland, by the map's modern borders, lies in the union's land – the
 *   provinces go by nation, not all to one;
 * - to the union's largest nation (Russia in the Soviet Union, Serbia in
 *   Yugoslavia) the line is the union's end: every nation that exists as a
 *   country takes its own land, and the successor keeps the land of no
 *   nation's country;
 * - to any other of its nations the line lets that one republic go, with its
 *   own land and its part of the union's army (leaveUnion).
 *
 * A country taking another that is no nation of it (Germany and Austria) is
 * an annexation as before. The map's nations are today's borders: Crimea
 * goes with Ukraine, the Baikonur lease with Kazakhstan.
 */

/** The names a nation's country goes by on dates when it was called otherwise. */
const ALSO: Record<string, string[]> = { belarus: ["byelarus"], "north-macedonia": ["macedonia"] };

/** The country of a province's nation, as the game has it: by the map's modern country, under any of the names it bears. */
export function nationOf(countries: GameState["countries"], region: Pick<MapRegion, "adm0"> | undefined): string | undefined {
  const tag = region ? MODERN[region.adm0] : undefined;
  if (!tag) return undefined;
  return countries[tag] ? tag : ALSO[tag]?.find((t) => countries[t]);
}

/**
 * Where each province of `union` goes when a line of the game master gives
 * the whole of it to `to`: null when `to` is no nation of the union (an
 * annexation, all of it to one); else the provinces that move, each to its
 * country, and whether the union itself ends with it.
 */
export function splitByNations(state: Pick<GameState, "countries">, map: Record<string, MapRegion>, union: string, to: string, ids: readonly string[]): { moves: Map<string, string>; ends: boolean } | null {
  const nations = new Map<string, string | undefined>();
  const count = new Map<string, number>();
  for (const id of ids) {
    const tag = nationOf(state.countries, map[id]);
    const nation = tag && tag !== union ? tag : undefined;
    nations.set(id, nation);
    if (nation) count.set(nation, (count.get(nation) ?? 0) + 1);
  }
  // Not one of its nations, or a land of one nation only: the line means what it says.
  if (!count.has(to) || count.size < 2) return null;
  const largest = [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
  const moves = new Map<string, string>();
  if (to === largest) {
    for (const id of ids) moves.set(id, nations.get(id) ?? to);
    return { moves, ends: true };
  }
  for (const id of ids) if (nations.get(id) === to) moves.set(id, to);
  return { moves, ends: false };
}

/**
 * A republic that leaves its union alone takes its part of the union's army
 * with its land: the share of the union's people that went with it, as the
 * whole army is divided when the union ends (inheritUnion). Without this a
 * republic came free with not a man under arms and its part went to the
 * successor at the end – from a game of 1991: Ukraine, fifty-two million
 * people, held no soldiers from its independence on, while Russia took 2.2
 * million of the Union's 3.4 at the end. So the army comes out the same
 * whether the union ends in one line or republic by republic. The bomb, the
 * seats abroad and the rest stay with the union while it stands. A republic
 * at war with its union takes none of its army: that army fights it – the
 * JNA did not divide in Croatia in 1991, and Croatia armed itself from the
 * barracks it took (engine/arsenal.ts arms its soldiers by the era's measure).
 *
 * `took`: the thousands of people each republic took with its land;
 * `people`: the union's people before they left. In place.
 */
export function leaveUnion(next: GameState, union: string, took: ReadonlyMap<string, number>, people: number): void {
  // Its economy leaves the union's plan as it stands.
  planAsUnion(next, union, took.keys());
  const old = next.countries[union];
  const army = old?.economy?.troops ?? 0;
  if (!old?.economy || army <= 0 || people <= 0) return;
  let gone = 0;
  for (const [tag, p] of took) {
    const c = next.countries[tag];
    const troops = Math.min(army - gone, Math.round((army * p) / people));
    const fighting = next.wars.some((w) => (w.attackers.includes(tag) && w.defenders.includes(union)) || (w.attackers.includes(union) && w.defenders.includes(tag)));
    if (tag === union || !c?.economy || troops <= 0 || fighting) continue;
    next.countries[tag] = { ...c, economy: { ...c.economy, troops: c.economy.troops + troops } };
    gone += troops;
  }
  if (gone > 0) next.countries[union] = { ...old, economy: { ...old.economy, troops: army - gone } };
}

/** A republic's government while it is part of its union, on the dates that have one (by its English words). */
const IN_UNION = new Set([SOVIET_REPUBLIC.en, YUGOSLAV_REPUBLIC.en, MONTENEGRO_IN_YUGOSLAVIA.en]);
/** Whether a country is one of a union's republics still inside it: a union republic's government (by its English words). */
export function isUnionRepublic(country: GameState["countries"][string] | undefined): boolean {
  return !!country?.government && IN_UNION.has(en(country.government));
}

/**
 * A republic of this union: one waiting without land, or one that left it with part of its land while the union still holds
 * the rest – by its record (engine/republics.ts). The rest, when it comes, is a leave too and brings its part of the army.
 */
export function republicOf(state: Pick<GameState, "countries" | "unions">, union: string, tag: string): boolean {
  const country = state.countries[tag];
  if (country?.dormant) return isUnionRepublic(country);
  return Boolean(country && state.unions?.some((u) => u.union === union && u.republics.some((r) => r.tag === tag)));
}

/** The fields of a turn's transfer the marking below reads and writes (engine/outcome.ts Transfer). */
interface UnionTransfer {
  region: string;
  to: string;
  mode: string;
  ends?: string;
  leaves?: string;
}

/**
 * A union's republic that takes its own land province by province leaves the
 * union, whatever shape the game master wrote it in. From a game of 1991 (the
 * live recheck of 15 November): the model gave Ukraine and the Baltic states
 * their provinces one line each – { region, to: "ukraine", mode: "liberate" }
 * – and only a whole-country line was read as a leave, so Ukraine came free
 * with its fifty-four provinces and not a soldier, the Baltic states the
 * same, and Russia took 2.19 million of the Union's army at its end against
 * 1.74 million when the Union ends in one line.
 *
 * So a province given to a republic still waiting without land (dormant, a
 * union republic's government) is that republic's leave (`leaves`) when it is
 * the land of the republic's own nation and its owner is a union of many
 * nations, the republic's among them. When the turn's lines take every
 * province of such a union, it ends instead, as the one-line end does
 * (`ends`): each heir that is one of its nations takes its land and the army
 * by the people it took. Fighting (occupy, contest) is never a leave. In
 * place, on the turn's transfers, read against the state before the turn.
 */
export function markUnionLeaves(state: Pick<GameState, "countries" | "regions" | "unions">, map: Record<string, MapRegion>, transfers: UnionTransfer[]): void {
  const peaceful = (t: UnionTransfer) => t.mode !== "occupy" && t.mode !== "contest" && !t.ends && !t.leaves;
  // Each owner's nations, by the map: a union is an owner whose land holds two or more.
  const nationsOf = new Map<string, Set<string>>();
  const nations = (owner: string): Set<string> => {
    let set = nationsOf.get(owner);
    if (!set) {
      set = new Set();
      for (const [id, r] of Object.entries(state.regions)) {
        if (r.owner !== owner) continue;
        const tag = nationOf(state.countries, map[id]);
        if (tag && tag !== owner) set.add(tag);
      }
      nationsOf.set(owner, set);
    }
    return set;
  };
  const leaving = new Set<string>();
  for (const t of transfers) {
    // A leave the whole-country line already read (expandTransfers) counts toward the union's end below.
    if (t.leaves) leaving.add(t.leaves);
    if (!peaceful(t)) continue;
    const owner = state.regions[t.region]?.owner;
    if (!owner || owner === t.to || !state.countries[owner] || state.countries[owner].dormant) continue;
    if (!republicOf(state, owner, t.to) || nationOf(state.countries, map[t.region]) !== t.to) continue;
    const own = nations(owner);
    if (own.size < 2 || !own.has(t.to)) continue;
    t.leaves = owner;
    leaving.add(owner);
  }
  // Every province of the union given away in this turn: the union's end, not a row of leaves.
  for (const union of leaving) {
    const given = new Set(transfers.filter((t) => t.mode !== "occupy" && t.mode !== "contest" && state.regions[t.region]?.owner === union).map((t) => t.region));
    if (Object.entries(state.regions).some(([id, r]) => r.owner === union && !given.has(id))) continue;
    const own = nations(union);
    for (const t of transfers) {
      if (t.mode === "occupy" || t.mode === "contest" || state.regions[t.region]?.owner !== union || !own.has(t.to)) continue;
      delete t.leaves;
      t.ends = union;
    }
  }
}

/** A republic's government once it holds land of its own, until the game master names another. */
/** The share of the heirs' output from which the successor takes a union's whole debt and reserves (inheritUnion). */
const WHOLE_DEBT = 0.5;
const INDEPENDENT: Localized = { ru: "Независимая республика", uk: "Незалежна республіка", en: "Independent republic" };

/**
 * A union's republic that holds land of its own is part of the union no
 * more: its government reads as an independent republic's until the game
 * master names another. From games of 1991: Ukraine and Lithuania, free with
 * their own land, were still "Union republic of the USSR" on their cards. A
 * republic holds land once it is no longer dormant. In place.
 */
export function freeRepublics(next: GameState): void {
  for (const [tag, c] of Object.entries(next.countries)) {
    if (!c.dormant && c.government && IN_UNION.has(en(c.government))) next.countries[tag] = { ...c, government: INDEPENDENT };
  }
}

/**
 * A union's republics that took its land this turn and held none before wake with the union's economy, not the few
 * millions their records kept while they waited: its prices – the same currency –, its growth and jobless, and a budget
 * in the union's proportions to the output their land brought them (economy.ts followLand). Before, from the Junior's
 * live recheck of 16 November: a republic kept its 5% inflation beside the centre's 135%, and its record's budget scaled
 * to its new output took half of it in taxes and paid nothing for the army it took. Run once the economies have followed
 * the land, before the union's debt is divided (inheritUnionMoney). In place.
 */
export function wakeRepublics(state: GameState, next: GameState): void {
  const exact = (v: number) => (v === 0 || !Number.isFinite(v) ? 0 : Number(v.toPrecision(6)));
  for (const u of state.unions ?? []) {
    // A union that ended before this turn has no economy to wake with: a republic conquered since and freed again takes
    // after the country that held it (economy.ts foundBooks).
    if (u.end) continue;
    const was = state.countries[u.union]?.economy;
    const now = next.countries[u.union]?.economy;
    if (!was || !now || was.gdp <= 0) continue;
    // The union's market as it was whole: its output and its members' that left it before – an heir's links were with all
    // of them (economy.ts DIS_LINKS).
    const whole = was.gdp + u.republics.reduce((n, r) => n + (r.tag !== u.union && state.countries[r.tag] && !state.countries[r.tag].dormant ? Math.max(0, state.countries[r.tag].economy?.gdp ?? 0) : 0), 0);
    for (const { tag, end } of u.republics) {
      const e = next.countries[tag]?.economy;
      if (!e || end || tag === u.union || !state.countries[tag]?.dormant || next.countries[tag].dormant) continue;
      const share = e.gdp / was.gdp;
      const budget = Object.fromEntries(Object.entries(was.budget).map(([k, v]) => [k, typeof v === "number" ? exact(v * share) : v])) as typeof was.budget;
      // A new state has no market to borrow in at home, nor a record to borrow on abroad: it prints its deficit from its
      // first day, whatever its prices, the share fading as a market grows (economy.ts Economy.unbanked; the PM's A2 b).
      // And the union's market breaks for it: links in store by the share of the whole union's output that was not its own –
      // the part a union's end breaks; the rest breaks when its money divides the heirs (economy.ts DIS_LINKS, UNION_BREAK,
      // disorganise; zones.ts divide; the PM's A2 c).
      const disorder = Math.round(DIS_LINKS * UNION_BREAK * Math.min(1, Math.max(0, 1 - e.gdp / whole)) * 10000) / 10000;
      next.countries[tag] = {
        ...next.countries[tag],
        // Its army in peacetime is the union's, no more than the era's usual share: the union's burden of arms went with its
        // regime and its plan – Russia cut its arms purchases by some 70% in 1992 – and it demobilises towards it as after
        // a war (Economy.armyNorm, Economy.demobilise; the PM's answer of 22 November).
        // Its taxes are the union's share, collected as far as the union's were (Economy.collected).
        economy: { ...e, collected: was.collected, taxBase: was.taxBase, inflation: now.inflation, growth: now.growth, unemployment: now.unemployment, budget, unbanked: 1, ...(disorder > 0 ? { disorder: Math.max(disorder, e.disorder ?? 0) } : {}), armyNorm: Math.min(armyNormOf(was, state.scenarioId, u.union), usualArmy(state.scenarioId)), demobilise: true },
      };
    }
  }
}

/**
 * A union's debt and its gold and currency at its end (inheritUnion): by the heirs' output, or all of them to a successor
 * with WHOLE_DEBT of it. In a turn it runs once the heirs' economies have followed the land they took – before, a republic
 * waking with the union's land had the few millions of its record, the debt was divided by those, and every heir defaulted
 * at once: from the Junior's live recheck of 16 November, Russia's prices at 280% the turn after the centre's 123%. In place.
 */
export function inheritUnionMoney(next: GameState, union: string, people: ReadonlyMap<string, number>): void {
  const old = next.countries[union];
  const heirs = [...people].filter(([tag, n]) => n > 0 && tag !== union && next.countries[tag]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (!old || !heirs.length) return;
  const successor = heirs[0][0];
  // Its debt and reserves: by output, or all of them to a successor that carries half the heirs' output (WHOLE_DEBT). Heirs
  // with no output yet give them all to the successor – or, where the game keeps no economy for it, to the heir with the
  // most people that has one; with no heir that has an economy, the union keeps them (the PM's review: they vanished).
  const owed = old.economy?.debt ?? 0;
  const gold = old.economy?.reserves ?? 0;
  const output = (tag: string, n: number) => next.countries[tag].economy?.gdp ?? n;
  const weights = heirs.filter(([tag]) => next.countries[tag].economy).map(([tag, n]) => [tag, Math.max(0, output(tag, n))] as const);
  const sum = weights.reduce((s, [, w]) => s + w, 0);
  const carrier = weights.some(([tag]) => tag === successor) ? successor : weights[0]?.[0];
  const whole = !sum || (weights.find(([tag]) => tag === successor)?.[1] ?? 0) >= WHOLE_DEBT * sum;
  const shares = weights.map(([tag, w]) => [tag, whole ? (tag === carrier ? 1 : 0) : w / sum] as const).filter(([, share]) => share > 0);
  if (owed > 0 || gold > 0) {
    for (const [tag, share] of shares) {
      const e = next.countries[tag].economy!;
      const defaulted = owed > 0 && old.economy?.defaulted && (!e.defaulted || e.defaulted < old.economy.defaulted) ? { defaulted: old.economy.defaulted, ...(old.economy.defaultYears !== undefined ? { defaultYears: old.economy.defaultYears } : {}) } : {};
      // Its debt abroad goes with the debt, by the same share (Economy.foreignDebt).
      const abroad = (old.economy?.foreignDebt ?? 0) * share;
      const foreign = abroad > 0 ? { foreignDebt: round2((e.foreignDebt ?? 0) + abroad) } : {};
      next.countries[tag] = { ...next.countries[tag], economy: { ...e, debt: round2(e.debt + owed * share), reserves: round2(e.reserves + gold * share), ...defaulted, ...foreign } };
    }
  }
  if (shares.length) passArrears(next, union, shares);
  // The union keeps no debt and no gold – only where no heir could take them.
  if (weights.length && old.economy) {
    const left = { ...next.countries[union].economy!, debt: 0, reserves: 0 };
    delete left.foreignDebt;
    delete left.arrears;
    next.countries[union] = { ...next.countries[union], economy: left };
  }
}

/**
 * What a union was behind on for goods taken on credit (Economy.arrears), a part of the debt its heirs took, goes to them by
 * the same shares, and so does what others are behind on to it, as its gold does. A debt an heir would owe itself is off
 * its books. In place.
 */
function passArrears(next: GameState, union: string, shares: readonly (readonly [string, number])[]): void {
  const add = (tag: string, to: string, sum: number) => {
    const c = next.countries[tag];
    const e = { ...c.economy! };
    if (tag === to) {
      e.debt = exact(Math.max(0, e.debt - sum));
      if (e.foreignDebt !== undefined) e.foreignDebt = exact(Math.max(0, Math.min(e.debt, e.foreignDebt - sum)));
    } else e.arrears = { ...e.arrears, [to]: exact((e.arrears?.[to] ?? 0) + sum) };
    next.countries[tag] = { ...c, economy: e };
  };
  for (const [to, sum] of Object.entries(next.countries[union].economy?.arrears ?? {})) for (const [tag, share] of shares) add(tag, to, sum * share);
  for (const [tag, c] of Object.entries(next.countries)) {
    const claim = tag === union ? undefined : c.economy?.arrears?.[union];
    if (!claim) continue;
    const arrears = { ...c.economy!.arrears };
    delete arrears[union];
    const economy = { ...c.economy!, arrears };
    if (!Object.keys(arrears).length) delete (economy as { arrears?: unknown }).arrears;
    next.countries[tag] = { ...c, economy };
    for (const [heir, share] of shares) add(tag, heir, claim * share);
  }
}

/**
 * What the republics inherit of a union that is no more. The land went by
 * nation and the output with it; the rest was the union's alone, and without
 * this it stayed with a name that holds no land – three and a half million
 * soldiers and every warhead, and republics with not a man under arms.
 *
 * - Its soldiers go with the people: each heir takes the share of the army
 *   that its share of the union's people is – the Soviet army was divided
 *   where it stood. A republic that left before took its part then
 *   (leaveUnion). A republic with soldiers and no weapons is armed by the
 *   era's measure (engine/arsenal.ts seedArsenals).
 * - Its debt and its gold and currency go to the heirs by their output – the
 *   key Yugoslavia's were divided by in 1992 – and wholly to a successor
 *   with half the heirs' output or more, which carries the state on: Russia
 *   took the whole Soviet debt and every asset abroad by the «zero option»
 *   of 1992–93. The union keeps none; before, a dead Soviet Union kept $438
 *   billion of debt while Russia had none (the Junior's live run of 16
 *   November). A default the union is under passes on with its debt.
 * - Its atomic programme and every warhead go to the successor, the heir
 *   with the most people: by 1996 the whole Soviet stockpile was Russia's.
 * - The successor continues the state abroad: its seats in the blocs, its
 *   wars, the sanctions on it and by it, the aid it gives and gets – and
 *   what the union's army holds in those wars it holds now.
 * - Its wars with its own nations end with it: a centre that fought its
 *   republics to hold them has nothing left to hold them for, and what its
 *   army took of their land goes back to them. From a game of 1991 (the
 *   live run of 16 November): the centre's troops held three Ukrainian
 *   provinces when the Union ended, and the union with no land of its own
 *   lived on with 2.4 million soldiers, the bomb and three wars.
 *
 * `people`: the thousands each heir took with its land. Returns the
 * successor. In place. With `money` false the debt and gold wait for
 * inheritUnionMoney: in a turn, until the heirs' economies have followed
 * their land.
 */
export function inheritUnion(next: GameState, union: string, people: ReadonlyMap<string, number>, applied?: AppliedChange[], money = true): string | undefined {
  const old = next.countries[union];
  const heirs = [...people].filter(([tag, n]) => n > 0 && tag !== union && next.countries[tag]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (!old || !heirs.length) return undefined;
  const successor = heirs[0][0];
  planAsUnion(next, union, heirs.map(([tag]) => tag));
  const total = heirs.reduce((n, [, p]) => n + p, 0);

  const army = Math.round(old.economy?.troops ?? 0);
  if (army > 0) {
    const part = new Map(heirs.slice(1).map(([tag, p]) => [tag, Math.round((army * p) / total)]));
    part.set(successor, army - [...part.values()].reduce((n, v) => n + v, 0));
    for (const [tag, troops] of part) {
      const c = next.countries[tag];
      if (!c.economy || troops <= 0) continue;
      next.countries[tag] = { ...c, economy: { ...c.economy, troops: Math.round(c.economy.troops + troops) } };
    }
  }
  if (money) inheritUnionMoney(next, union, people);
  // The union keeps nothing: no soldiers, no weapons, no bomb – and, once inheritUnionMoney has run, no debt and no gold.
  const left = { ...next.countries[union] };
  if (left.economy) left.economy = { ...left.economy, troops: 0 };
  delete left.arsenal;
  next.countries[union] = left;

  const programmes = next.atom?.programmes;
  if (programmes?.[union]) {
    const own = programmes[successor];
    // The successor's own work, if it had begun any, is the lesser part of what it now holds.
    programmes[successor] = { ...programmes[union], stock: programmes[union].stock + (own?.stock ?? 0) };
    delete programmes[union];
    const heir = next.countries[successor];
    if (heir.arsenal && programmes[successor].done.some((d) => d.id === "test")) next.countries[successor] = { ...heir, arsenal: { ...heir.arsenal, nuclear: true } };
  }

  // Its rockets and launch sites: the programme is the successor's where it had none of its own.
  const space = next.space;
  if (space?.programmes[union]) {
    if (!space.programmes[successor]) space.programmes[successor] = space.programmes[union];
    delete space.programmes[union];
    if (space.sites) space.sites = space.sites.map((x) => (x.by === union ? { ...x, by: successor } : x));
  }

  // Its wars with its own nations end with it, and the land its army took of theirs goes back to them.
  const nations = new Set([...heirs.map(([tag]) => tag), ...(next.unions?.find((u) => u.union === union)?.republics.map((r) => r.tag) ?? [])]);
  next.wars = next.wars.flatMap((w) => {
    const side = w.attackers.includes(union) ? "attackers" : w.defenders.includes(union) ? "defenders" : null;
    if (!side || !(side === "attackers" ? w.defenders : w.attackers).some((t) => nations.has(t))) return [w];
    const rest = w[side].filter((t) => t !== union);
    if (rest.length) return [{ ...w, [side]: rest }];
    applied?.push({ kind: "peace", war: w.id, name: w.name, sides: [...w.attackers, ...w.defenders] });
    return [];
  });
  const atWar = (a: string, b: string) => next.wars.some((w) => (w.attackers.includes(a) && w.defenders.includes(b)) || (w.attackers.includes(b) && w.defenders.includes(a)));
  // What it holds of others' land: back to a nation of its own it no longer fights, else the successor's with its wars.
  for (const region of Object.values(next.regions)) {
    if (region.controller === union) {
      region.controller = nations.has(region.owner) && !atWar(region.owner, union) ? region.owner : successor;
      if (region.controller === region.owner) delete region.behind;
    }
    if (region.contested === union) {
      if (nations.has(region.controller) && !atWar(region.controller, union)) {
        delete region.contested;
        delete region.held;
        delete region.taken;
      } else region.contested = successor;
    }
  }

  // Abroad the successor is the state continued.
  const swap = (tags: string[]): string[] => [...new Set(tags.map((t) => (t === union ? successor : t)))];
  next.alliances = next.alliances.map((a) => (a.members.includes(union) ? { ...a, members: swap(a.members) } : a)).filter((a) => a.members.length >= 2);
  next.wars = next.wars.flatMap((w) => {
    if (!w.attackers.includes(union) && !w.defenders.includes(union)) return [w];
    const attackers = swap(w.attackers);
    const defenders = swap(w.defenders).filter((t) => !attackers.includes(t));
    return attackers.length && defenders.length ? [{ ...w, attackers, defenders }] : [];
  });
  if (next.sanctions) {
    next.sanctions = next.sanctions
      .map((x) => ({ ...x, by: x.by === union ? successor : x.by, against: x.against === union ? successor : x.against }))
      .filter((x, i, list) => x.by !== x.against && list.findIndex((y) => y.by === x.by && y.against === x.against) === i);
  }
  if (next.aid) {
    next.aid = next.aid
      .map((a) => ({ ...a, by: a.by === union ? successor : a.by, to: a.to === union ? successor : a.to, against: a.against === union ? successor : a.against }))
      .filter((a) => a.by !== a.to && a.by !== a.against && a.to !== a.against);
  }
  return successor;
}

/**
 * The union the player governed is no more: the government ended with the
 * state, and the game goes on in its successor – its land's largest nation,
 * under that country's own leader. The player chooses as after any fall
 * (engine/fate.ts): to govern the successor, or to stay with the leader who
 * fell, in opposition there or abroad. A minister or a general of the union
 * has lost the post with the state and chooses likewise; a movement goes on
 * in the successor as it was. Without this the player was left governing a
 * name without land, soldiers or a map.
 *
 * The union's end comes before a fall of its government in the same turn:
 * the Soviet Union ended as Gorbachev resigned, and from a game of 1991 the
 * story told both in one period – the government "deposed", the player kept
 * in a Union with no land, an army of a thousand and the whole Soviet debt.
 * A leader who died that turn is no one to stay with: the successor is the
 * only way on (engine/fate.ts defeatChoices). In place.
 */
export function endPlayerUnion(state: GameState, next: GameState, successor: string, ctx: { turn: number; to: string }, applied: AppliedChange[]): void {
  const union = state.player;
  const heir = next.countries[successor];
  if (!heir || next.player !== union) return;
  const role = next.role;
  // The leader's death this turn, told before the union's end was settled.
  const died = next.defeat?.turn === ctx.turn && !next.defeat.continued && next.defeat.how === "died";
  const fallen = died ? undefined : leaderOf(state, union);
  const party = next.politics?.parties.find((p) => p.status === "ruling")?.name;
  // A minister or a general falls with the post, while the cabinet they sat in is still there to leave.
  if (role && (role.kind === "minister" || role.kind === "general") && !role.fall) fallFrom(next, "dismissed", undefined, undefined, ctx, applied);
  next.player = successor;
  // The successor's politics are the player's now, not the engine's abroad.
  const mine = { ...next.countries[successor] };
  delete mine.domestic;
  next.countries[successor] = mine;
  // The union's government, its people, plans and bargains ended with it.
  for (const key of ["officials", "deputies", "deputyAdvice", "intrigues", "directives", "standing", "budgetSet", "proposals", "proclamation", "personnel", "deals", "armyOrders", "cabinet", "bills"] as const) delete next[key];
  next.draft = [];
  // The union's security organs and their chief's standing orders are gone with it; what they did stays on the record.
  if (next.repressions) {
    const record = { ...next.repressions };
    delete record.power;
    delete record.demands;
    next.repressions = record;
  }
  next.protests = (next.protests ?? []).filter((p) => p.country);
  if (!next.protests.length) delete next.protests;
  if (next.politics) {
    // The parties go on in the successor: the one its leader heads governs, the union's rulers are an opposition now.
    const head = leaderOf(next, successor)?.name ?? heir.leader;
    const parties = next.politics.parties.map((p): Party => (p.leader && head && samePerson(p.leader, head) ? { ...p, status: "ruling" } : p.status === "ruling" || p.status === "coalition" ? { ...p, status: "opposition" } : p));
    // Its house, its votes and its election days were the union's: the successor's are the table's and the game master's to give.
    const politics: Politics = { ...next.politics, parties, plots: [] };
    delete politics.parliament;
    delete politics.parliamentGone;
    delete politics.nextElection;
    delete politics.nextPresidential;
    delete politics.sessions;
    next.politics = electoralAtStart({ ...next, politics }).politics;
  }
  if (!role || role.kind === "leader") {
    next.defeat = { date: ctx.to, turn: ctx.turn, how: "dissolved", by: en(heir.name) || successor, note: "", ...(fallen ? { fallen } : {}), ...(party ? { party } : {}) };
  }
}

/** The provinces a turn of the record moved out of a country, by the country that took each (annexed or set free). */
function movedFrom(entry: ChronicleEntry, union: string): { region: string; to: string }[] {
  return entry.applied.flatMap((c) => ((c.kind === "annex" || c.kind === "liberate") && c.from === union ? [{ region: c.region, to: c.to }] : []));
}

/**
 * A save whose union came apart under the old rules, mended as it loads (save
 * step 59). Before the land went by nation the game master's one line gave
 * the union's largest nation all of it – from a save of 1991:
 * Russia with 533 provinces, Kyiv, Almaty and Tbilisi among them, eleven
 * republics with no land, Russia with no soldiers while the name of the
 * Soviet Union kept 3.4 million of them, the bomb and the seat at the United
 * Nations, and the player in exile from a state that was no more. Between
 * the split and the inheritance the land went right and the rest stayed.
 *
 * Only what the record shows the old rule did is undone: the provinces that
 * one turn moved from the union to its largest nation along with the land of
 * its other nations, each back to its nation's country, if the largest
 * nation still holds it whole and no later turn touched it – land it
 * conquered since stays. Then the union is no more and inherits as it does
 * now (inheritUnion): its army to the republics that hold its land by the
 * people each holds, the bomb, the rockets and the seats abroad to the
 * successor; and a player in it goes on in the successor (endPlayerUnion).
 * A union the record shows ending by the engine's split with nothing left
 * to inherit, and a government in exile whose land others took, are left as
 * they are.
 *
 * A union whose republics took all its land while its army held others'
 * (save step 60) is gone too: the engine let the end pass only for a union
 * that neither owned nor held a province, and from the live run of 16
 * November the Soviet Union with no land of its own, its troops in three
 * Ukrainian provinces, kept the player, 2.4 million soldiers, the bomb and
 * its wars. It ends as at the end of the turn that took its last land.
 */
export function mendBrokenUnions(state: GameState, map: Record<string, MapRegion>): GameState {
  const chronicle = state.chronicle ?? [];
  if (!chronicle.length) return state;
  // A union is a country while it owns land; what its army holds of others' does not keep it.
  const holding = new Set<string>();
  for (const id of Object.keys(state.regions)) holding.add(state.regions[id].owner);
  let next: GameState | null = null;
  const own = (): GameState => {
    next ??= {
      ...state,
      regions: { ...state.regions },
      countries: { ...state.countries },
      ...(state.atom ? { atom: { ...state.atom, programmes: { ...state.atom.programmes } } } : {}),
      ...(state.space ? { space: { ...state.space, programmes: { ...state.space.programmes } } } : {}),
    };
    return next;
  };
  const unions = new Set(chronicle.flatMap((e) => e.applied.flatMap((c) => (c.kind === "annex" || c.kind === "liberate" ? [c.from] : []))));
  for (const union of unions) {
    if (holding.has(union) || !state.countries[union]) continue;
    // The old rule's turn: its largest nation took the land of other nations of the union with its own, in one turn.
    let at = -1;
    let largest: string | undefined;
    for (let i = chronicle.length - 1; i >= 0 && at < 0; i--) {
      const by = new Map<string, Set<string>>();
      for (const m of movedFrom(chronicle[i], union)) {
        const nation = nationOf(state.countries, map[m.region]);
        if (nation && nation !== union) (by.get(m.to) ?? by.set(m.to, new Set()).get(m.to)!).add(nation);
      }
      for (const [to, nations] of by) {
        // Two or more of a union's republics (a union republic's government) among the nations whose land went with the
        // largest's: a rename that kept the land – an Ottoman Empire become Turkey – moved other nations' land too, but no
        // republic's (the PM's review S2).
        if (nations.has(to) && [...nations].filter((n) => n !== to && isUnionRepublic(state.countries[n])).length >= 2) {
          at = i;
          largest = to;
        }
      }
    }
    const splitBefore = chronicle.some((e) => e.applied.some((c) => c.kind === "breakup" && c.country === union));
    // A union of republics that took all its land while it lived on: no split on the record, the movements' record says so,
    // and its own nations hold land it lost (a union an invader took whole is a government in exile, not this).
    const toNations = () => chronicle.some((e) => movedFrom(e, union).some((m) => state.regions[m.region]?.owner !== union && nationOf(state.countries, map[m.region]) === state.regions[m.region]?.owner));
    const zombie = at < 0 && !splitBefore && !state.countries[union].dormant && !state.countries[union].exile && Boolean(state.unions?.some((u) => u.union === union)) && toNations();
    if (at < 0 && !splitBefore && !zombie) continue;
    const old = state.countries[union];
    const holds = (old.economy?.troops ?? 0) > 0 || Boolean(state.atom?.programmes[union]) || Boolean(state.space?.programmes[union]) || state.alliances.some((a) => a.members.includes(union)) || !old.dormant;
    if (at < 0 && !holds) continue;
    const mended = own();
    if (at >= 0 && largest) {
      const later = new Set(chronicle.slice(at + 1).flatMap((e) => e.applied.flatMap((c) => ("region" in c && typeof c.region === "string" ? [c.region] : []))));
      const atWar = (a: string, b: string) => mended.wars.some((w) => (w.attackers.includes(a) && w.defenders.includes(b)) || (w.attackers.includes(b) && w.defenders.includes(a)));
      for (const m of movedFrom(chronicle[at], union)) {
        const region = mended.regions[m.region];
        const nation = nationOf(mended.countries, map[m.region]);
        if (m.to !== largest || !region || !nation || nation === largest || nation === union || later.has(m.region) || !isUnionRepublic(state.countries[nation])) continue;
        if (region.owner !== largest || region.controller !== largest || region.contested || atWar(nation, largest)) continue;
        const free: typeof region = { ...region, owner: nation, controller: nation };
        delete free.contested;
        delete free.held;
        delete free.taken;
        mended.regions[m.region] = free;
        if (mended.countries[nation].dormant) {
          const woke = { ...mended.countries[nation] };
          delete woke.dormant;
          mended.countries[nation] = woke;
        }
      }
    }
    if (!holds) continue;
    // Its heirs: the union's nations that hold land the record shows it lost, by the people each holds of it.
    const lost = new Set(chronicle.flatMap((e) => movedFrom(e, union).map((m) => m.region)));
    const people = new Map<string, number>();
    for (const id of lost) {
      const region = mended.regions[id];
      if (region && region.owner !== union && nationOf(mended.countries, map[id]) === region.owner) people.set(region.owner, (people.get(region.owner) ?? 0) + peopleIn(region, map[id]));
    }
    const gone = { ...mended.countries[union], dormant: true };
    delete gone.exile;
    mended.countries[union] = gone;
    const successor = inheritUnion(mended, union, people);
    const end = chronicle[at >= 0 ? at : zombie ? chronicle.findLastIndex((e) => movedFrom(e, union).length > 0) : chronicle.findIndex((e) => e.applied.some((c) => c.kind === "breakup" && c.country === union))];
    if (zombie && end && mended.unions) mended.unions = mended.unions.map((u) => (u.union === union && !u.end ? { ...u, end: { date: end.to, turn: end.turn } } : u));
    if (successor && mended.player === union && end) endPlayerUnion(state, mended, successor, { turn: end.turn, to: end.to }, []);
  }
  if (!next) return state;
  freeRepublics(next);
  return next;
}
