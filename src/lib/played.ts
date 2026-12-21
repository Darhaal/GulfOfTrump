import type { GameState, Locale, Localized, ScenarioId } from "@/engine/types";
import type { MessageKey } from "@/i18n/messages";
import { openSave, SAVE_EXTENSION, SaveFileError } from "./saveFile";

/**
 * Played games the site ships, each in the three languages. Four (1914,
 * 1939, 1964, 2022) are whole games whose turns were written for them and
 * played through the engine's own path – the ministers of the day with their
 * views and answers, letters, each turn's story and verdicts; `npm run
 * played` writes them (scripts/screens/make-saves.ts). The others were played
 * once in English on the real game master and translated
 * (scripts/translate-save.mjs, engine/translateSave.ts). All are sealed in
 * public/played/ as "Export a save" seals them, so they open as an imported
 * save opens: through the schema, then the save's migrations and refreshSave
 * as the game loads, and keep opening as the save format moves on
 * (tests/played.test.ts).
 *
 * The demo's front page offers them as "Open a played game"; the app's, as
 * quieter examples. The Store's screenshots are taken from them too.
 */
export interface PlayedGame {
  /** The files' name without the language: public/played/<file>.<locale>.gotsave. */
  file: string;
  /** The game's id, which is also its seed: the same in every language, and kept by a copy as its seed. */
  id: string;
  scenarioId: ScenarioId;
  /** The country played. */
  player: string;
  /**
   * The country's name and colour on its date, as the scenario has them (tests/played.test.ts keeps them so): the front
   * page shows them without fetching four dates.
   */
  name: Localized;
  color: string;
  /** The day the first turn began. */
  from: string;
  /** The day the game stands at, its last turn written. */
  to: string;
  /** The turn it opens at. */
  turn: number;
  /** One line on what happened (src/i18n/messages.ts). */
  line: MessageKey;
}

/** The played games, by date. */
export const PLAYED_GAMES: readonly PlayedGame[] = [
  { file: "1914-austria", id: "8c1914a7-2b6d-4e8f-a114-0628c0ffee14", scenarioId: "1914", player: "austria-hungary", name: { ru: "Австро-Венгрия", uk: "Австро-Угорщина", en: "Austria-Hungary" }, color: "#d9b65c", from: "1914-06-28", to: "1914-08-28", turn: 3, line: "played.line.1914" },
  { file: "1933-germany", id: "1353ee19-8b1d-4e4d-ac6e-434c2f8d4c6c", scenarioId: "1933", player: "germany", name: { ru: "Германия", uk: "Німеччина", en: "Germany" }, color: "#6f7277", from: "1933-01-30", to: "1933-04-28", turn: 4, line: "played.line.1933" },
  { file: "1939-poland", id: "6a1939d0-5e1f-4b0c-8f39-0901c0ffee39", scenarioId: "1939", player: "poland", name: { ru: "Польша", uk: "Польща", en: "Poland" }, color: "#d27b93", from: "1939-09-01", to: "1939-09-15", turn: 3, line: "played.line.1939" },
  { file: "1950-north-korea", id: "ffb0a30e-e1f4-48cf-aa8b-cfbab6ea2b38", scenarioId: "1950", player: "north-korea", name: { ru: "КНДР", uk: "КНДР", en: "North Korea" }, color: "#a05a6a", from: "1950-06-25", to: "1950-09-25", turn: 4, line: "played.line.1950" },
  { file: "1957-ussr", id: "9404822c-07d1-4974-9771-23c0a1820404", scenarioId: "1957", player: "ussr", name: { ru: "СССР", uk: "СРСР", en: "Soviet Union" }, color: "#a3292c", from: "1957-10-04", to: "1958-01-04", turn: 4, line: "played.line.1957" },
  { file: "1964-usa", id: "9d1964b2-4c7a-4f5e-8b64-0802c0ffee64", scenarioId: "1964", player: "usa", name: { ru: "США", uk: "США", en: "United States" }, color: "#6680c2", from: "1964-08-02", to: "1964-09-02", turn: 2, line: "played.line.1964" },
  { file: "1973-egypt", id: "869c3c4c-6c38-405b-9a37-e55a90c1e526", scenarioId: "1973", player: "egypt", name: { ru: "Египет", uk: "Єгипет", en: "Egypt" }, color: "#d6c27a", from: "1973-10-06", to: "1974-01-06", turn: 4, line: "played.line.1973" },
  { file: "1979-ussr", id: "79a41681-2217-4729-aef7-03f2349cf66e", scenarioId: "1979", player: "ussr", name: { ru: "СССР", uk: "СРСР", en: "Soviet Union" }, color: "#a3292c", from: "1979-12-25", to: "1980-03-25", turn: 4, line: "played.line.1979" },
  { file: "1991-ussr", id: "a9821a33-6d41-4fd6-8ad1-d344c3dc1010", scenarioId: "1991", player: "ussr", name: { ru: "СССР", uk: "СРСР", en: "Soviet Union" }, color: "#a3292c", from: "1991-08-19", to: "1991-08-22", turn: 4, line: "played.line.1991" },
  { file: "1999-yugoslavia", id: "5d86635b-3742-4eff-9633-eb5502430cd5", scenarioId: "1999", player: "yugoslavia", name: { ru: "Югославия (СРЮ)", uk: "Югославія (СРЮ)", en: "Yugoslavia (FRY)" }, color: "#8873b3", from: "1999-03-24", to: "1999-06-24", turn: 4, line: "played.line.1999" },
  { file: "2014-ukraine", id: "d4a474e3-fb4d-4c2e-84a4-355550b97bd6", scenarioId: "2014", player: "ukraine", name: { ru: "Украина", uk: "Україна", en: "Ukraine" }, color: "#e0b93c", from: "2014-01-16", to: "2014-02-06", turn: 4, line: "played.line.2014" },
  { file: "2022-ukraine", id: "7b2022e4-3a8c-4d1e-9b24-0224c0ffee22", scenarioId: "2022", player: "ukraine", name: { ru: "Украина", uk: "Україна", en: "Ukraine" }, color: "#e0b93c", from: "2022-02-24", to: "2022-11-24", turn: 6, line: "played.line.2022" },
];

/** Where a played game's file in one language is served. */
export const playedPath = (game: PlayedGame, locale: Locale) => `/played/${game.file}.${locale}${SAVE_EXTENSION}`;

/** The played game with this id, if it is one. */
export const playedById = (id: string): PlayedGame | null => PLAYED_GAMES.find((g) => g.id === id) ?? null;

/** The played game a save began as: the game itself, or a copy of it, which keeps its seed. */
export const playedGameOf = (state: Pick<GameState, "id" | "seed">): PlayedGame | null => playedById(state.seed ?? state.id);

/** A played game in one language, read from the site and checked against the schema as an imported save is. */
export async function openPlayed(game: PlayedGame, locale: Locale): Promise<GameState> {
  // The save's checks (engine/schema.ts) come with the file, not with the pages that show the list.
  const [response, { parseGameState }] = await Promise.all([fetch(playedPath(game, locale)), import("@/engine/schema")]);
  if (!response.ok) throw new SaveFileError("notSave");
  const state = parseGameState(await openSave(await response.text()));
  if (!state) throw new SaveFileError("notSave");
  return state;
}
