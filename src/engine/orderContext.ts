import { fightsIn, liveGarrisons } from "./garrisons";
import { countriesNamed } from "./intel";
import { factionEn, factionsOf } from "./intrigue";
import { countryName } from "./names";
import { en } from "./text";
import { inquiryFinding, names, onRecord, surnameStems } from "./repressions";
import type { GameState, Garrison, War } from "./types";

/**
 * What each order touches, from the engine's own record, set beside the orders so the game master answers the order
 * asked and not another. From the owner's game of 1985: an order on a purge inside the party and another on the war in
 * Afghanistan came back answering something else, for want of what the state holds – the party's factions and their
 * members, the army the country keeps abroad.
 */

/** How many countries and people one order is given the record of: the first it names. A design bound, to keep the prompt short. */
const NAMED_TOLD = 3;

/** An order about the party or its factions, in the three languages ("партизан", a guerrilla, is not the party). */
const PARTY = /part(?:y|ies)|faction|politburo|central committee|парти(?!зан)|партій|партії|фракц|политбюро|політбюро|(?<!\p{L})цк(?!\p{L})/iu;

const nameOf = (state: Pick<GameState, "player">, tag: string) => (tag === state.player ? "we" : `${countryName(tag)?.en ?? tag} [${tag}]`);
const warName = (w: Pick<War, "name" | "id">) => (typeof w.name === "string" ? w.name : (w.name?.en ?? w.id));
const thousands = (g: Pick<Garrison, "troops">) => `${g.troops < 1 ? +g.troops.toPrecision(2) : Math.round(g.troops)} thousand`;
const force = (g: Garrison) => `${g.name ? `${g.name.en}, ` : ""}${thousands(g)}${g.until ? ` until ${g.until}` : ""}`;

/** The player's forces abroad and other powers' forces on its land, for the player's part of every stage. */
export function describeDeployments(state: GameState): string[] {
  const live = liveGarrisons(state);
  const ours = live.filter((g) => g.by === state.player);
  const theirs = live.filter((g) => g.in === state.player && g.by !== state.player);
  return [
    ...(ours.length ? [`- our forces abroad (part of our army): ${ours.map((g) => `${force(g)} in ${nameOf(state, g.in)}`).join("; ")}`] : []),
    ...(theirs.length ? [`- foreign forces on our land: ${theirs.map((g) => `${nameOf(state, g.by)}: ${force(g)}`).join("; ")}`] : []),
  ];
}

/** A country an order names: the forces there, its wars and where the player stands in them, its government. */
function countryRecord(state: GameState, tag: string): string {
  const c = state.countries[tag];
  const parts: string[] = [];
  const here = liveGarrisons(state).filter((g) => g.in === tag);
  const ours = here.filter((g) => g.by === state.player);
  parts.push(ours.length ? `our forces there – ${ours.map(force).join("; ")}` : "none of our forces there");
  const others = here.filter((g) => g.by !== state.player);
  if (others.length) parts.push(`other powers' forces there – ${others.map((g) => `${nameOf(state, g.by)}: ${force(g)}`).join("; ")}`);
  for (const w of state.wars.filter((x) => x.attackers.includes(tag) || x.defenders.includes(tag))) {
    const side = w.attackers.includes(tag) ? w.attackers : w.defenders;
    const other = side === w.attackers ? w.defenders : w.attackers;
    const stand = side.includes(state.player) ? "we fight on its side" : other.includes(state.player) ? "we fight against it" : ours.some((g) => fightsIn(g, w)) ? "our forces there fight on its side" : "we are not in it";
    parts.push(`war "${warName(w)}" [${w.id}], ${w.attackers.map((t) => nameOf(state, t)).join(", ")} vs ${w.defenders.map((t) => nameOf(state, t)).join(", ")}${w.truce ? " (in truce)" : ""} – ${stand}`);
  }
  const blocs = state.alliances.filter((a) => a.members.includes(tag) && a.members.includes(state.player));
  if (blocs.length) parts.push(`in our ${blocs.map((a) => en(a.name)).join(", ")}`);
  if (c?.leader) parts.push(`led by ${c.leader}`);
  return `${nameOf(state, tag)}: ${parts.join("; ")}`;
}

/** The parties and the factions inside the government, with their members. */
function partyRecord(state: GameState): string[] {
  const parties = (state.politics?.parties ?? []).map((p) => `${p.name} (${p.status}, ${p.support}%${p.leader ? `, led by ${p.leader}` : ""}${p.strength !== undefined ? `, organisation ${Math.round(p.strength)}/100` : ""})`);
  const factions = factionsOf(state).map((f) => `${factionEn(f.id).replace(/^the /, "")}${f.party ? ` (${f.party})` : ""}: ${f.members.join(", ")}`);
  return [
    ...(parties.length ? [`  parties: ${parties.join("; ")}`] : []),
    ...(factions.length ? [`  factions inside the government and the ruling party, by members (the first speaks for it): ${factions.join("; ")}`] : []),
  ];
}

/** A person an order names: their post and faction, and what the record holds of what was done to them. */
function personRecords(state: GameState, order: string): string[] {
  const factions = factionsOf(state);
  const people = (state.officials ?? []).filter((o) => names(order, surnameStems(o.name)));
  const lines = people.map((o) => {
    const f = factions.find((x) => x.members.includes(o.name));
    return `${o.name}: ${o.title}${f ? `, of ${factionEn(f.id)}` : ""}`;
  });
  const held = onRecord(state).filter((n) => names(order, surnameStems(n)) && !people.some((o) => o.name === n));
  return [...lines, ...held.map((n) => inquiryFinding(state, n))].slice(0, NAMED_TOLD);
}

/**
 * The record of what each order names – the countries, the party, the people – for the stages that answer the orders
 * (engine/stagePrompts.ts): nothing when the orders name none of them.
 */
export function describeOrderContext(state: GameState, orders: readonly string[]): string[] {
  const lines: string[] = [];
  const party = orders.map((o, i) => (PARTY.test(o) ? i + 1 : 0)).filter(Boolean);
  orders.forEach((order, i) => {
    const facts = [...countriesNamed(state, order).slice(0, NAMED_TOLD).map((tag) => countryRecord(state, tag)), ...personRecords(state, order)];
    for (const f of facts) lines.push(`- [order ${i + 1}] ${f}`);
  });
  if (party.length) {
    const record = partyRecord(state);
    if (record.length) lines.push(`- [order${party.length > 1 ? "s" : ""} ${party.join(", ")}] the party:`, ...record);
  }
  if (!lines.length) return [];
  return ["", "WHAT THE ORDERS TOUCH (the engine's own record of what each order names; answer each order about this, and not another matter):", ...lines];
}
