import { isLocalized } from "./localize";
import type { AppliedChange, CaseTarget, GameState, Locale, Localized, Plot, Text } from "./types";

/*
 * Where the game keeps the names the game master gave (modelNames), how one shows (shownName), and the names a
 * prerendered start's data spells in three languages (stampFromData): the light half of engine/givenNames.ts, which
 * re-exports it. prerender.ts loads it, and with it the pages that pick a start, so it loads no language, prompt or
 * schema code (tests/strings-split.test.ts).
 */

export type NameMap = NonNullable<GameState["names"]>;

/**
 * A person's name is looked up in the people data; a body's (a party, a post, a war, a bloc) never is; a title (a
 * protest's, a plot's, a law's or a decree's) is put as that language's press would title it.
 */
export const NAME_KINDS = ["person", "body", "title"] as const;
export type NameKind = (typeof NAME_KINDS)[number];

/** Where a name was met: its kind, and the turn whose rows named it first (an index into the chronicle), if a row did. */
export interface Met {
  kind: NameKind;
  entry?: number;
}

/** The fields of a chronicle row that hold a name the game master gave, by the row's kind. */
const ROW_NAMES: Partial<Record<AppliedChange["kind"], readonly (readonly [string, NameKind])[]>> = {
  leader: [["leader", "person"]],
  party: [
    ["party", "body"],
    ["from", "body"],
  ],
  election: [
    ["winner", "body"],
    ["candidate", "person"],
  ],
  parliament: [["name", "body"]],
  ministry: [["name", "body"]],
  official: [
    ["name", "person"],
    ["title", "body"],
  ],
  intrigue: [
    ["deputy", "person"],
    ["target", "person"],
  ],
  rise: [["name", "person"]],
  fate: [["name", "person"]],
  person: [["name", "person"]],
  movement: [["name", "body"]],
  war: [["name", "body"]],
  alliance: [["name", "body"]],
  protest: [["title", "title"]],
  crackdown: [["title", "title"]],
  bill: [["title", "title"]],
};

/** A repression case's row names its target – a person, a party or a protest – and what that target was (engine/repressions.ts). */
const caseKind = (target: CaseTarget): NameKind => (target === "party" ? "body" : target === "protest" ? "title" : "person");

/**
 * The ids of the plots the engine titles itself: atom.ts FIRST_STRIKE_PLOT and repressions.ts MASS_CRIME_PLOT, written
 * out so this module does not load those (it is loaded by prerender.ts, and they by much of the engine);
 * tests/givenNames.test.ts holds them equal.
 */
export const ENGINE_PLOT_IDS: readonly string[] = ["first-strike", "mass-crime"];

/** A plot the engine titles in the player's language (a cabinet plot, the first strike, a mass crime: components/game/changes.ts plotTitle) is not the game master's. */
const ownPlot = (plot: Pick<Plot, "title"> & { id?: string; cabinet?: unknown }) => Boolean(plot.cabinet) || (plot.id !== undefined && ENGINE_PLOT_IDS.includes(plot.id));

/**
 * The names the game master gave that the game keeps and the player reads: the state's parties and their ideas, people,
 * posts and the ministers' factions, wars, blocs, protests, plots and who is behind them, laws and decrees, and those its chronicle's rows name (a dissolved party, a dismissed minister,
 * a protest dispersed). A name the data gives in three
 * languages (a Localized) is not one of them, nor a country's leader line, which the interface's own table spells
 * (i18n/leaders.ts) – a leader the game master put in comes through its row.
 */
export function modelNames(state: GameState): Map<string, Met> {
  const found = new Map<string, Met>();
  const add = (value: unknown, kind: NameKind, entry?: number) => {
    if (typeof value !== "string") return;
    const name = value.trim();
    // A post's own word ("defence") is the interface's, not a name (engine/government.ts officialTitle).
    if (name.length < 2 || found.has(name)) return;
    found.set(name, entry === undefined ? { kind } : { kind, entry });
  };
  const politics = state.politics;
  add(politics?.regime, "body");
  add(politics?.parliament?.name, "body");
  for (const party of politics?.parties ?? []) {
    add(party.name, "body");
    add(party.leader, "person");
    add(party.ideology, "body");
  }
  for (const gone of politics?.gone ?? []) add(gone.name, "body");
  for (const r of politics?.lastElection?.results ?? []) add(r.party, "body");
  for (const o of [...(state.officials ?? []), ...(state.deputies ?? [])]) {
    add(o.name, "person");
    if (o.title?.trim().toLowerCase() !== o.post) add(o.title, "body");
  }
  for (const o of state.officials ?? []) add(o.faction, "body");
  for (const c of Object.values(state.countries)) add(c.name, "body");
  for (const w of state.wars) add(w.name, "body");
  for (const a of state.alliances) add(a.name, "body");
  for (const p of state.protests ?? []) add(p.title, "title");
  for (const b of state.bills ?? []) add(b.title, "title");
  for (const p of politics?.plots ?? []) {
    if (ownPlot(p)) continue;
    add(p.title, "title");
    // Who is behind it, once the government knows of it: the panel shows no other.
    if (p.known) add(p.by, "body");
  }
  state.chronicle.forEach((entry, i) => {
    for (const change of entry.applied ?? []) {
      if (change.kind === "plot" && !ownPlot(change)) add(change.title, "title", i);
      if (change.kind === "case") {
        add(change.name, caseKind(change.target), i);
        add(change.title, change.target === "protest" ? "title" : "body", i);
      }
      const fields = ROW_NAMES[change.kind];
      if (!fields) continue;
      const row = change as unknown as Record<string, unknown>;
      for (const [field, kind] of fields) add(row[field], kind, i);
    }
  });
  return found;
}

/** A name as the player reads it in `locale`: a three-language one in that language, a kept one through the map. */
export function shownName(names: NameMap | undefined, value: Text | undefined, locale: Locale): string {
  if (value === undefined) return "";
  if (typeof value !== "string") return value[locale] || value.en;
  return names?.[value]?.[locale] || value;
}

/** Every three-language text in a tree (a prerendered start's file): where the data spells a name in each language. */
function localizedIn(value: unknown, out: Localized[] = []): Localized[] {
  if (isLocalized(value)) out.push(value);
  else if (Array.isArray(value)) for (const v of value) localizedIn(v, out);
  else if (value && typeof value === "object") for (const v of Object.values(value)) localizedIn(v, out);
  return out;
}

/**
 * The game with the names a prerendered start's data spells in three languages written down in all three
 * (engine/prerender.ts): a person, a post or a party of the start is never asked of the model.
 */
export function stampFromData(state: GameState, data: unknown): GameState {
  const spelled = new Map<string, Localized>();
  for (const text of localizedIn(data)) for (const value of [text.en, text.ru, text.uk]) if (value?.trim() && !spelled.has(value.trim())) spelled.set(value.trim(), text);
  const names: NameMap = { ...state.names };
  let added = false;
  for (const name of modelNames(state).keys()) {
    const text = spelled.get(name);
    if (!text) continue;
    names[name] = { ...names[name], ...text };
    added = true;
  }
  return added ? { ...state, names } : state;
}
