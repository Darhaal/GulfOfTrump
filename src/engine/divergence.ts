import { yearsBetween } from "./abroad";
import { ANNALS_KEPT } from "./annals";
import { FORTNIGHT } from "./intentions";
import { countryName } from "./names";
import { intentionsOf, type PlanSeed } from "./scenarios/intentions";
import { en } from "./text";
import type { Annal, GameState, War } from "./types";

/**
 * How far a game that follows history's course has left it, for the game master's world stage (engine/briefingPrompt.ts):
 * where the world is no longer history's, the master no longer leans on history's choice there.
 *
 * History here is what the date's seeds know of it (scenarios/intentions.ts): its wars, peaces and entries into a war, each
 * on its day. A departure is one of those days passed without it in this game, or a war between states this game fought
 * that none of the date's war seeds has. The score is the share of the world's power (engine/relations.ts powers) the
 * departures touch, of 100: a war that never came between two great powers moves it far, one between two small states
 * hardly. A free game has none.
 */
export interface Divergence {
  /** The share of the world's power in the countries the departures touch, 0–100. */
  score: number;
  /** What history did that this game did not and the reverse, one English line each, the heaviest first. */
  lines: string[];
}

/** The departures the master reads by name, the heaviest first; the rest are counted. A design bound on the prompt's length, not a figure of history. */
const LINES_SHOWN = 8;

/**
 * A rising's war, by the id its module gives it: a civil war's (civilWar.ts `w{turn}-cw{n}`), a colony's (colonies.ts
 * `w{turn}-c{n}`), a state's war on its breakaway (movements.ts `w{turn}-n{n}`). The engine casts these from the pressure
 * inside a state, not from history's seeds, so none is a government's choice that history did not make.
 */
const RISING = /^w\d+-(?:cw|c|n)\d+$/;

interface Departure {
  tags: string[];
  line: string;
}

const nameOf = (tag: string) => countryName(tag)?.en ?? tag;
const names = (tags: readonly string[]) => tags.map(nameOf).join(", ");
const sidesOf = (w: Pick<War, "attackers" | "defenders">) => [...w.attackers, ...w.defenders];
/** A war's name in a line: "the German invasion of Poland", a name of its own article kept. */
const theWar = (w: Pick<War, "name">) => {
  const name = en(w.name);
  return /^the\s/i.test(name) ? name : `the ${name}`;
};

/** How far the world of a game on history's course has left it; nothing in a free game, or before any of history's days has passed. */
export function divergenceOf(state: GameState, power: ReadonlyMap<string, number>): Divergence | undefined {
  if ((state.mode ?? "historical") !== "historical") return undefined;
  const seeds = intentionsOf(state.scenarioId, state.variant);
  const annals = state.annals ?? [];
  const begun = annals.filter((a): a is Extract<Annal, { kind: "war" }> => a.kind === "war");
  const fought = [...state.wars, ...begun];
  const began = (id: string) => fought.some((w) => ("war" in w ? w.war : w.id) === id);
  const between = (a: string, b: string) => fought.some((w) => (w.attackers.includes(a) && w.defenders.includes(b)) || (w.attackers.includes(b) && w.defenders.includes(a)));
  // The world's memory of what this game did: once the annals are full, what is older than the oldest kept is not judged.
  const memory = annals.length >= ANNALS_KEPT ? annals[0].date : "";
  const follow = new Set((seeds.follow ?? []).map((s) => s.id));
  const departures: Departure[] = [];
  let judged = 0;
  let missed = 0;
  for (const s of [...seeds.live, ...seeds.dated, ...(seeds.follow ?? [])]) {
    // History's day passed, beyond the fortnight castPlans holds a seed past it (intentions.ts holdsToDay). A treaty's seed has
    // no day of its own, and a plan that waits for a war that never began goes with that war's own departure.
    if (!s.due || s.treaty || s.due < memory || yearsBetween(s.due, state.date) < FORTNIGHT) continue;
    if (follow.has(s.id) && (s.after ?? s.war) && !began((s.after ?? s.war)!)) continue;
    const d = departure(state, s, began, between);
    if (d === null) continue;
    judged++;
    if (d) {
      missed++;
      departures.push(d);
    }
  }
  const seeded = [...seeds.live, ...seeds.dated, ...(seeds.follow ?? [])].filter((s) => s.kind === "war");
  for (const w of begun) {
    if (RISING.test(w.war) || w.date < memory) continue;
    const historys = seeded.some((s) => s.begins === w.war || (s.target && ((w.attackers.includes(s.by) && w.defenders.includes(s.target)) || (w.attackers.includes(s.target) && w.defenders.includes(s.by)))));
    if (!historys) departures.push({ tags: sidesOf(w), line: `${names(w.attackers)} against ${names(w.defenders)} since ${w.date}: a war none of history's seeds of this date has` });
  }
  if (!judged && !departures.length) return undefined;
  const world = [...power.values()].reduce((s, x) => s + x, 0) || 1;
  const share = (tags: Iterable<string>) => [...new Set(tags)].reduce((s, t) => s + (power.get(t) ?? 0), 0) / world;
  const ranked = departures.map((d) => ({ ...d, weight: share(d.tags) })).sort((a, b) => b.weight - a.weight);
  const score = Math.min(100, Math.round(100 * share(departures.flatMap((d) => d.tags))));
  const lines = [
    ...(judged ? [`${judged - missed} of ${judged} of history's wars, peaces and entries into a war due by now came as history had them`] : []),
    ...ranked.slice(0, LINES_SHOWN).map((d) => d.line),
    ...(ranked.length > LINES_SHOWN ? [`and ${ranked.length - LINES_SHOWN} more departures of less weight`] : []),
  ];
  return { score, lines };
}

/**
 * Whether a seed of history whose day has passed came in this game: a departure when it did not, `undefined` when it did,
 * `null` when it cannot be judged here (a peace or an entry into a war that is not being fought, a war without a target).
 */
function departure(state: GameState, s: PlanSeed, began: (id: string) => boolean, between: (a: string, b: string) => boolean): Departure | undefined | null {
  if (s.kind === "war") {
    if (!s.target) return null;
    if ((s.begins && began(s.begins)) || between(s.by, s.target)) return undefined;
    return { tags: [s.by, s.target], line: `${nameOf(s.by)} against ${nameOf(s.target)}: history's war of ${s.due} has not come` };
  }
  if (s.kind !== "peace" && s.kind !== "join") return null;
  const war = s.war ? state.wars.find((w) => w.id === s.war) : undefined;
  if (!war) return null;
  const name = theWar(war);
  if (s.kind === "peace") {
    if (!sidesOf(war).includes(s.by)) return undefined;
    return { tags: [s.by, ...(s.target ? [s.target] : [])], line: `${nameOf(s.by)} still fights ${name}; in history it made peace on ${s.due}` };
  }
  const side = s.side ?? "attackers";
  const other = side === "attackers" ? war.defenders : war.attackers;
  if (war[side].includes(s.by) || (war.left ?? []).some((l) => l.tag === s.by && l.side === side)) return undefined;
  const line = other.includes(s.by) ? `${nameOf(s.by)} fights ${name} on the other side from history's (its day ${s.due})` : `${nameOf(s.by)} has not entered ${name}; in history it did on ${s.due}`;
  return { tags: [s.by], line };
}
