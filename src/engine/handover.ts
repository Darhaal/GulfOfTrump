import { handArms } from "./arsenal";
import { daysBetween } from "./calendar";
import { handoverHeir } from "./civilWar";
import { stayMonths } from "./occupation";
import { WEAPON_KINDS, type AppliedChange, type GameState } from "./types";

/*
 * An army's leaving of land it handed over at a war's end. Apart from engine/occupation.ts, which much of the engine
 * imports: the choice of heir reads the civil war (engine/civilWar.ts), and only the turn (engine/outcome.ts) needs it.
 */

/**
 * An army standing on land that passed to a friendly government at a war's end (engine/warEnd.ts restoreClaims) goes
 * home once it has stayed its time (stayMonths). Until then it holds it, as the Red Army held Manchuria into 1946. The
 * land is its owner's to hold, unless the country is fought over and the army favours a side of its quarrel over the
 * government: then it hands the land to that side (engine/civilWar.ts handoverHeir). What it took from the beaten army there
 * goes with the land to a side it favours, the government too, into `applied`. The player's government decides for
 * itself (engine/withdrawal.ts); a war between the two makes the land a war's, and a government gone ends the record.
 * Returns the provinces handed over, with who held them and whom they went to.
 */
export function withdrawAfterHandover(state: GameState, date: string, applied: AppliedChange[] = []): { id: string; from: string; to: string }[] {
  if (!state.handovers?.length) return [];
  const at = (a: string, b: string) => state.wars.some((w) => (w.attackers.includes(a) && w.defenders.includes(b)) || (w.attackers.includes(b) && w.defenders.includes(a)));
  const leaving: NonNullable<GameState["handovers"]> = [];
  state.handovers = state.handovers.filter((h) => {
    if (!state.countries[h.by] || !state.countries[h.to] || state.countries[h.by].dormant || state.countries[h.to].dormant || at(h.by, h.to)) return false;
    if (!Object.values(state.regions).some((r) => r.owner === h.to && r.controller === h.by)) return false;
    if (h.by === state.player || daysBetween(h.since, date) < stayMonths(state, h.by, h.to) * 30.44) return true;
    leaving.push(h);
    return false;
  });
  // Each choice is made on the country as the army found it, before any of the land changes hands.
  const heirs = leaving.map((h) => ({ h, heir: handoverHeir(state, h.by, h.to) }));
  const out: { id: string; from: string; to: string }[] = [];
  for (const { h, heir } of heirs) {
    for (const id of Object.keys(state.regions).sort()) {
      const r = state.regions[id];
      if (r.owner !== h.to || r.controller !== h.by) continue;
      r.controller = heir.to;
      delete r.behind;
      out.push({ id, from: h.by, to: heir.to });
    }
    if (!heir.arms || !h.arms) continue;
    const passed = handArms(state, h.by, heir.to, h.arms);
    for (const kind of WEAPON_KINDS) if (passed[kind]) applied.push({ kind: "handed-arms", by: h.by, to: heir.to, arms: kind, n: passed[kind] });
  }
  if (!state.handovers.length) delete state.handovers;
  return out;
}
