import { z } from "zod";
import { cutTroops } from "./army";
import { roll } from "./dice";
import { payOffBudget, spending } from "./economy";
import { governs } from "./figures";
import { unrecognised } from "./movements";
import { countryName } from "./names";
import { addTension, allied, tieOf, warBetween } from "./relations";
import { UNRECOGNISED } from "./scenarios/unrecognised";
import { en } from "./text";
import type { AppliedChange, Economy, GameState, Recognition, RecognitionEventKind } from "./types";
import { holdingLand } from "./warEnd";

/**
 * Who recognises the states without recognition (scenarios/unrecognised.ts; docs/roles-and-regions-plan.md): a state
 * that rules land its claimant has not let go. The date's recognitions are history's; after, they grow or fade by the
 * rule a government set up abroad already follows (engine/provisional.ts recognition): its patron's friends may
 * recognise it, those who fall out with its patron or fight it withdraw. Recognition is sticky – a handful of states
 * in fourteen years for Abkhazia (Caspersen, Unrecognized States, 2012) – so the dice are slow. A patron recognises the
 * state it keeps once it fights the claimant (Russia after the war of August 2008, and before February 2022). The
 * state is gone from the list once its claimant takes its land back or lets it go (engine/movements.ts), and a
 * movement that declares its independence and holds its land joins it with no one's recognition.
 */

const hazard = (perYear: number, years: number) => 1 - Math.exp(-Math.max(0, perYear) * years);

/** Whether a state still rules land of its own: the game's country, not in exile, holding a province or fighting for one (the SADR on the 1979 date). */
function standing(state: Pick<GameState, "countries" | "regions">, tag: string): boolean {
  const c = state.countries[tag];
  if (!c || c.exile) return false;
  for (const id in state.regions) if (state.regions[id].controller === tag || state.regions[id].contested === tag) return true;
  return false;
}

/** The share of a state's budget its patron pays, from the date's data (scenarios/unrecognised.ts); none for one born in play. */
export const aidShare = (state: Pick<GameState, "scenarioId">, tag: string): number => UNRECOGNISED[state.scenarioId]?.find((u) => u.tag === tag)?.aid ?? 0;

/** Scales a budget's spending lines. */
const scaleSpending = (e: Economy, by: number) => {
  for (const line of ["army", "industry", "social", "other"] as const) e.budget[line] = Math.round(e.budget[line] * by * 1000) / 1000;
};

/**
 * A claimant's war on a state without recognition whose patron's troops stand on its land (UnrecognisedSeed.garrison)
 * strikes them: the patron is a party to that war by the attack, with no treaty – Georgia's assault on Tskhinvali on 7–8
 * August 2008 hit Russia's peacekeepers, and Russia went to war. A war the claimant began since `from` (the turn's
 * start: its own orders, its answer to the movement, a plan of the turn before), the patron standing and not in it yet.
 */
export function strikeOnGuard(next: GameState, from: string, applied: AppliedChange[]): void {
  for (const r of recognitionsOf(next)) {
    const seed = UNRECOGNISED[next.scenarioId]?.find((u) => u.tag === r.tag && u.of === r.of);
    const patron = r.patron;
    if (!patron || !seed?.garrison || seed.patron !== patron) continue;
    const p = next.countries[patron];
    if (!p || p.dormant || p.exile) continue;
    for (const w of next.wars) {
      if (w.since < from || !w.attackers.includes(r.of) || !w.defenders.includes(r.tag) || w.attackers.includes(patron) || w.defenders.includes(patron)) continue;
      w.defenders.push(patron);
      applied.push({ kind: "enter", war: w.id, name: w.name, country: patron, side: "defenders", struck: r.tag });
    }
  }
}

/**
 * The patrons pay their share of the budgets of the states they keep, a turn `years` long: a real expense, outside
 * their own budgets and counted in their deficits (economy.ts payOffBudget, Economy.offBudget), into the state's
 * reserves, which carry the spending its own taxes do not. A patron that is broke (aid.ts's test: no reserves, debt
 * above one and a half years' output), is no more or in exile (strikeOnGuard's test), fights the state, has fallen out
 * with it or, as the player, has ordered it stopped (Recognition.withheld) stops paying: the state's budget and army
 * shrink by the share it lost (Recognition.unpaid), and grow back to their lines once the money comes again. Armenia,
 * conquered in a 2014 game, went on paying Artsakh out of the books of a state without land: it printed several times its
 * output a year, and seven years on its prices were past any number a save can hold.
 */
export function payPatrons(next: GameState, turn: { years: number }): void {
  next.recognitions = recognitionsOf(next).map((r) => {
    const share = r.patron ? Math.min(0.8, aidShare(next, r.tag)) : 0;
    const e = next.countries[r.tag]?.economy;
    if (!(share > 0) || !e || !r.patron) return r;
    const patron = next.countries[r.patron];
    const gone = !patron || Boolean(patron.dormant || patron.exile);
    const giver = patron?.economy;
    const tie = tieOf(next, r.patron, r.tag);
    const broke = !giver || (giver.reserves <= 0 && giver.debt > 1.5 * giver.gdp);
    const pays = !r.withheld && !gone && !broke && !warBetween(next, r.patron, r.tag) && tie.trust > -20 && tie.tension < 30;
    if (!pays) {
      if (r.unpaid) return r;
      scaleSpending(e, 1 - share);
      cutTroops(e, Math.round(e.troops * (1 - share)));
      return { ...r, unpaid: next.date };
    }
    const paid: Recognition = { ...r };
    delete paid.unpaid;
    if (r.unpaid) scaleSpending(e, 1 / (1 - share));
    const cost = spending(e) * share;
    // A rate a year: the turn pays its part of it, counted in the patron's deficit as a rate (as aid.ts pays).
    payOffBudget(giver!, cost * turn.years, turn.years);
    e.reserves = Math.round((e.reserves + cost * turn.years) * 100) / 100;
    return paid;
  });
}

/** The game's states without recognition: as the save keeps them, else the date's that still rule land. */
export function recognitionsOf(state: GameState): Recognition[] {
  if (state.recognitions) return state.recognitions;
  return (UNRECOGNISED[state.scenarioId] ?? [])
    .filter((u) => standing(state, u.tag))
    .map((u) => ({ tag: u.tag, of: u.of, ...(u.patron ? { patron: u.patron } : {}), by: [...u.recognisers] }));
}

/** The recognitions carried on through a turn `years` long: the states gone, the new ones, those that recognise and withdraw. */
export function advanceRecognition(next: GameState, turn: { years: number }): void {
  const game = next.seed ?? next.id;
  const list = recognitionsOf(next).map((r) => ({ ...r, by: [...r.by], events: [...(r.events ?? [])] }));
  for (const m of next.movements ?? []) if (unrecognised(next, m) && !list.some((r) => r.tag === m.tag)) list.push({ tag: m.tag, of: m.of, by: [], events: [] });
  const holders = holdingLand(next);
  const others = Object.values(next.countries)
    .filter((o) => !o.dormant && !o.exile && holders.has(o.tag))
    .map((o) => o.tag)
    .sort();
  const ties = new Map<string, ReturnType<typeof tieOf>>();
  const tie = (a: string, b: string) => {
    const key = `${a}|${b}`;
    let t = ties.get(key);
    if (!t) ties.set(key, (t = tieOf(next, a, b)));
    return t;
  };
  const out: Recognition[] = [];
  for (const r of list) {
    if (!standing(next, r.tag)) continue;
    if (next.movements?.some((m) => m.tag === r.tag && m.end?.how === "independence")) continue;
    const note = (who: string, what: RecognitionEventKind) => r.events.push({ date: next.date, who, what });
    for (const o of others) {
      if (o === r.tag || o === r.of) continue;
      const dice = (key: string) => roll(game, next.turn, `recognition:${r.tag}:${o}:${key}`);
      const fights = !!warBetween(next, o, r.tag) || (!!r.patron && o !== r.patron && !!warBetween(next, o, r.patron));
      if (r.by.includes(o)) {
        // A patron stands by the state it keeps unless it fights it.
        const toPatron = r.patron && o !== r.patron ? tie(o, r.patron) : undefined;
        const sour = fights || (!!toPatron && (toPatron.trust <= 0 || toPatron.tension >= 30)) || (o !== r.patron && allied(next, o, r.of));
        if (sour && dice("withdraw") < (fights ? 1 : hazard(0.25, turn.years))) {
          r.by = r.by.filter((t) => t !== o);
          note(o, "withdrew");
        }
        continue;
      }
      if (fights || allied(next, o, r.of)) continue;
      if (o === r.patron) {
        if (warBetween(next, o, r.of) && dice("patron") < hazard(2, turn.years)) {
          r.by.push(o);
          note(o, "recognised");
        }
        continue;
      }
      if (!r.patron) continue;
      const toPatron = tie(o, r.patron);
      if (toPatron.trust < 60 || toPatron.tension >= 20 || tie(o, r.of).trust >= 30) continue;
      if (dice("recognise") < hazard((0.04 * (toPatron.trust - 50)) / 50, turn.years)) {
        r.by.push(o);
        note(o, "recognised");
      }
    }
    out.push({ tag: r.tag, of: r.of, ...(r.patron ? { patron: r.patron } : {}), by: r.by, ...(r.events.length ? { events: r.events.slice(-6) } : {}), ...(r.unpaid ? { unpaid: r.unpaid } : {}), ...(r.withheld ? { withheld: r.withheld } : {}) });
  }
  next.recognitions = out;
}

/** A government recognises a state without recognition, or withdraws its recognition: the player's own act. */
export function setRecognition(state: GameState, tag: string, by: string, recognise: boolean): GameState {
  const list = recognitionsOf(state);
  const r = list.find((x) => x.tag === tag);
  if (!r || by === tag || by === r.of || r.by.includes(by) === recognise) return state;
  const events = [...(r.events ?? []), { date: state.date, who: by, what: (recognise ? "recognised" : "withdrew") as RecognitionEventKind }].slice(-6);
  const changed = { ...r, by: recognise ? [...r.by, by] : r.by.filter((t) => t !== by), events };
  return { ...state, recognitions: list.map((x) => (x === r ? changed : x)) };
}

const nameOf = (state: GameState, tag: string) => (state.countries[tag] ? en(state.countries[tag].name) : (countryName(tag)?.en ?? tag));
/** Who recognises a state, in a line: the names of a few, the count and the first of many. */
const recognisedBy = (state: GameState, by: readonly string[]) =>
  !by.length ? "recognised by no state" : by.length <= 8 ? `recognised by ${by.map((t) => nameOf(state, t)).join(", ")}` : `recognised by ${by.length} of the UN's members, among them ${by.slice(0, 5).map((t) => nameOf(state, t)).join(", ")}`;
/** A state's army and budget as the engine keeps them, and its patron's share: the band the game master tells within. */
const means = (state: GameState, r: Recognition) => {
  const e = state.countries[r.tag]?.economy;
  if (!e) return "";
  const share = r.patron ? Math.round(aidShare(state, r.tag) * 100) : 0;
  const aid = !(share > 0) ? "" : r.unpaid ? `; ${nameOf(state, r.patron!)} stopped paying its ${share}% share on ${r.unpaid}${r.withheld ? " by its own order" : ""}` : `, ${share}% of it from ${nameOf(state, r.patron!)}`;
  return `; army ${e.troops} thousand, budget $${Math.round(spending(e) * 100) / 100}bn a year${aid}`;
};

/** The game master's view: the states without recognition, who recognises them and what changed this turn. */
export function describeRecognition(state: GameState): string[] {
  const list = recognitionsOf(state);
  const lines: string[] = [];
  if (list.length) {
    const parts = list.map((r) => {
      // Its patron fights at its side by a treaty (engine/intentions.ts treaty calls) or when an attack strikes its troops
      // there (strikeOnGuard); else it pays its share.
      const garrison = UNRECOGNISED[state.scenarioId]?.some((u) => u.tag === r.tag && u.patron === r.patron && u.garrison);
      const kept = r.patron
        ? `, kept by ${nameOf(state, r.patron)}, ${allied(state, r.patron, r.tag) ? "its ally by treaty" : "bound by no treaty to fight for it"}${garrison ? ", with troops on its land that an attack on it strikes" : ""}`
        : "";
      return `${nameOf(state, r.tag)} (claimed by ${nameOf(state, r.of)}${kept}): ${recognisedBy(state, r.by)}${means(state, r)}`;
    });
    lines.push(`STATES WITHOUT RECOGNITION (the engine's; a country recognises or withdraws only as the engine decides, and their armies and budgets are the engine's – tell within them): ${parts.join("; ")}.`);
    const now = list.flatMap((r) => (r.events ?? []).filter((e) => e.date === state.date).map((e) => `${nameOf(state, e.who)} ${e.what === "recognised" ? "recognises" : "withdraws its recognition of"} ${nameOf(state, r.tag)}`));
    if (now.length) lines.push(`This period: ${now.join("; ")}.`);
  }
  // The date's states whose land the map cannot show yet: the game master knows them, the engine keeps no state for them.
  const unseen = (UNRECOGNISED[state.scenarioId] ?? []).filter((u) => u.cut && !standing(state, u.tag));
  if (unseen.length && state.turn <= 1) {
    lines.push(`Also ruling land of their own on the start date, which the map does not draw yet: ${unseen.map((u) => `${u.name.en} (claimed by ${nameOf(state, u.of)}; ${recognisedBy(state, u.recognisers)})`).join("; ")}.`);
  }
  return lines;
}

/**
 * The player's government's orders on the states without recognition: to recognise one or withdraw its recognition;
 * as its patron, to stop paying its share of its budget or pay it again (`aid`).
 */
export const recognitionField = z
  .array(z.object({ state: z.string().trim().min(1).max(80), recognise: z.boolean().optional(), aid: z.boolean().optional() }))
  .max(6)
  .catch([])
  .default([]);

/** One word of the orders on a state without recognition. */
export type RecognitionWord = z.infer<typeof recognitionField>[number];

/**
 * The orders' words on recognition, kept only for a government the player runs and a state on the list, found by tag
 * or name, one each, and only what changes something: recognition never for its own claim (letting its land go is the
 * movements' answer); the aid only from the state's patron, for a share the date's data gives.
 */
export function sanitizeRecognitionWords(state: GameState, raw: z.infer<typeof recognitionField>): RecognitionWord[] {
  if (!governs(state)) return [];
  const list = recognitionsOf(state);
  const out: RecognitionWord[] = [];
  for (const w of raw) {
    const key = w.state.trim().toLowerCase();
    const r = list.find((x) => x.tag === key || Object.values(state.countries[x.tag]?.name ?? {}).some((n) => typeof n === "string" && n.toLowerCase() === key) || nameOf(state, x.tag).toLowerCase() === key);
    if (!r || r.tag === state.player || out.some((o) => o.state === r.tag)) continue;
    const word: RecognitionWord = { state: r.tag };
    if (w.recognise !== undefined && r.of !== state.player && r.by.includes(state.player) !== w.recognise) word.recognise = w.recognise;
    if (w.aid !== undefined && r.patron === state.player && aidShare(state, r.tag) > 0 && !r.withheld !== w.aid) word.aid = w.aid;
    if (word.recognise !== undefined || word.aid !== undefined) out.push(word);
  }
  return out;
}

/**
 * Carries out the player's words on recognition: the state's list and the claimant's anger (relations.ts addTension);
 * the patron's order on its aid, which payPatrons keeps (Recognition.withheld).
 */
export function applyRecognitionWords(next: GameState, words: readonly RecognitionWord[] | undefined): void {
  for (const w of words ?? []) {
    if (w.aid !== undefined) {
      next.recognitions = recognitionsOf(next).map((r) => {
        if (r.tag !== w.state || r.patron !== next.player) return r;
        const kept: Recognition = { ...r };
        if (w.aid) delete kept.withheld;
        else kept.withheld = next.date;
        return kept;
      });
    }
    if (w.recognise === undefined) continue;
    const after = setRecognition(next, w.state, next.player, w.recognise);
    if (after === next) continue;
    next.recognitions = after.recognitions;
    const claimant = next.recognitions!.find((r) => r.tag === w.state)?.of;
    // Georgia broke off relations with Nicaragua and Venezuela over Abkhazia; withdrawing mends a little.
    if (claimant) addTension(next, claimant, next.player, w.recognise ? 25 : -10);
  }
}
