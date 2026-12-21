/**
 * The armies a turn's fronts fight with (PM, 12 December 2026: a front's outcome must not depend on the turn's length).
 * The fronts read each army once a turn. Read on the turn's first day, a month-long turn fought the whole month with the
 * army of that day – Germany's 800,000 of 28 July 1914 – where weekly turns read the call-up as it came in, near 1.3
 * million in the first week of August (the call-up of 1914 ran in about a month, engine/mobilisation.ts callMonths).
 * Here each warring government's army is the mean over the days the turn fights: its army at the turn's start and what
 * its war's call-up has brought in by each of those days on its timetable (engine/economy.ts engineCallUp), within the
 * room and the pace the economy gives it at the turn's end. The player's army calls up the same way (engine/economy.ts),
 * unless the answer sets it (`playerArmy`, a troops line for it): then it stays as it was over the turn and takes the
 * line's figure at the end. A government in exile's army stays as it was, as it calls up no one.
 */
import { daysBetween } from "./calendar";
import { callUpRoom, callUpWorld, engineCallUp } from "./economy";
import type { GameState, MapIndex } from "./types";
import { readState, willToFight } from "./warMeans";

/** The days in a year, for a span of days in years. */
const YEAR_DAYS = 365.25;

/** Simpson's rule over four intervals: the mean of a smooth curve – the call-up's timetable is an exponential – over a span. */
const SIMPSON = [1, 4, 2, 4, 1].map((w) => w / 12);

/**
 * The state with each warring government's army at its mean over the days the turn fights. `started` gives the part of
 * the turn a war the turn begins is fought, from its day to the turn's end (engine/outcome.ts turnWars); `truces` the
 * part before a truce history dates inside the turn stops one (engine/foreign.ts historyTruceParts).
 */
export function turnArmies(
  state: GameState,
  index: Pick<MapIndex, "regions" | "neighbors">,
  days: { from: string; to: string },
  started: ReadonlyMap<string, number>,
  truces: ReadonlyMap<string, number>,
  playerArmy = false,
): GameState {
  const total = daysBetween(days.from, days.to);
  const wars = state.wars.filter((w) => !w.truce);
  if (total <= 0 || !wars.length) return state;
  // Each member's days of fighting this turn: from the first day any of its wars is fought to the last.
  const spans = new Map<string, [number, number]>();
  for (const w of wars) {
    const from = total * (1 - (started.get(w.id) ?? 1));
    const to = total * (truces.get(w.id) ?? 1);
    if (to <= from) continue;
    for (const tag of [...w.attackers, ...w.defenders]) {
      const s = spans.get(tag);
      spans.set(tag, s ? [Math.min(s[0], from), Math.max(s[1], to)] : [from, to]);
    }
  }
  const world = callUpWorld(state, index.regions ?? null, index.neighbors ?? null);
  const reading = readState(state, index.regions ?? null);
  const countries = { ...state.countries };
  let changed = false;
  for (const [tag, [from, to]] of spans) {
    const c = state.countries[tag];
    const e = c?.economy;
    const a = world.accounts?.get(tag);
    if ((tag === state.player && playerArmy) || !c || !e || !a || c.exile) continue;
    const will = willToFight(state, tag, index.regions ?? null, reading);
    const room = callUpRoom(state, tag, e.troops, a.mobilisable);
    const call = engineCallUp(state, tag, a, world, will);
    // What the call-up has brought in by a day of the turn, thousands.
    const by = (day: number) => {
      const years = day / YEAR_DAYS;
      return day > 0 ? Math.max(0, Math.min(call(years).total, room, a.mobilisable * Math.min(1, years * 4))) : 0;
    };
    const added = SIMPSON.reduce((sum, w, i) => sum + w * by(from + ((to - from) * i) / 4), 0);
    if (added <= 0) continue;
    countries[tag] = { ...c, economy: { ...e, troops: e.troops + added, called: Math.min(e.troops + added, (e.called ?? 0) + added) } };
    changed = true;
  }
  return changed ? { ...state, countries } : state;
}
