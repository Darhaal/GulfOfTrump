import type { GameState, Locale, Text } from "@/engine/types";
import { isSameTurn } from "./cloudCopy";
import { fromBase64, gunzipText, gzip, toBase64 } from "./gzip";
import { jsonbSize } from "./jsonbSize";

/**
 * A long game as the cloud takes it. The table keeps a state of up to 5 MB, counted as Postgres holds it before it
 * compresses anything (supabase/migrations/20261016000000_init.sql). Of the project's five kept games the Soviet Union of
 * 1950 is past that at turn 145: 5.8 MB, some 40 KB a turn (it was played before a turn's paper was kept in the game);
 * gzipped, and in the base64 a JSON row can hold, it is 1.2 MB. So a game the row would not take goes packed. Every other
 * goes as it is, however long: a version before this one reads no packed one.
 *
 * A packed game has a row of its own (packedId), and the game's plain row stays, short (shortForm), as the last copy that
 * version can open. It would otherwise open the older copy on its device without a word, and write it over the packed game with the next
 * save (PM, 21 December 2026): it knows nothing of the marks lib/cloudCopy.ts compares. A game once packed stays so.
 */
export interface PackedGame {
  gzip: string;
}

/** The table's limit on a state (the migration above). */
const ROW_LIMIT = 5 * 1024 * 1024;
/** Room for what Postgres counts beside a packed game's text: its headers and the key, some 20 bytes. */
const AROUND = 64;
/**
 * A game whose JSON is no longer than this many bytes is not counted: Postgres holds 1.11 to 1.37 times the JSON in the
 * five kept games (the more numbers, the more), so 4.8 MB at most at this length. One it refuses all the same is packed
 * then (saves.ts placeInCloud).
 */
export const PLAIN_BYTES = 3_500_000;

/**
 * The id of a game's packed row, made from the game's own and always the same: the digit that says the uuid's version is
 * another one, 8 for a game's 4 – a version the standard leaves to its user (RFC 9562), so no game's own id is one. Given
 * the packed row's id it gives the game's.
 */
export const packedId = (id: string): string => id.replace(/^(.{14})([0-9a-f])/i, (_, before: string, digit: string) => before + (parseInt(digit, 16) ^ 12).toString(16));

/** The game's id for a page's address: a version before packing lists the packed row as a game, and its address, kept since, is this one's. */
export const gameIdOf = (id: string): string => (/^[0-9a-f]{8}-[0-9a-f]{4}-8/i.test(id) ? packedId(id) : id);

/**
 * How many games an account keeps in the cloud; one more stays on the device, and the player is told (saves.ts hasRoom).
 * All players share the free plan's 0.5 GB, 0.06 of it in use on 21 December 2026, and a full database takes nobody's
 * saves. Worked out from the kept and the played games, as Postgres compresses a state on its disk: one of up to 24 turns
 * takes 0.1 to 0.5 MB, 0.34 on average, one of 101 turns 1.2 (North Korea), and a packed one with its short copy 2.1 to
 * 2.2 (the Soviet Union, turns 126 and 145). Twenty with two such among them are 10 to 11 MB, so what is left holds some 33
 * such accounts, with a fifth of it kept free for the rows' old versions. The server has no limit of its own yet (docs/todo.md).
 */
export const CLOUD_GAMES = 20;

export const isPacked = (state: unknown): state is PackedGame => typeof state === "object" && state !== null && typeof (state as Partial<PackedGame>).gzip === "string";

/** A game as its row holds it, packed when the row would not take it, or when asked to be; null when it does not fit the row even so, or this browser cannot pack it. */
export async function cloudForm(state: GameState, packed = false): Promise<GameState | PackedGame | null> {
  const bytes = new TextEncoder().encode(JSON.stringify(state));
  const packs = typeof CompressionStream !== "undefined";
  if (!packed && (!packs || bytes.length <= PLAIN_BYTES || jsonbSize(state) < ROW_LIMIT)) return state;
  if (!packs) return null;
  const text = toBase64(await gzip(bytes));
  return text.length + AROUND < ROW_LIMIT ? { gzip: text } : null;
}

/** The last turns a short copy keeps whole: those the game master is sent with a question (lib/api.ts trimForServer). */
const WHOLE_TURNS = 12;

/** An earlier turn without its longer texts: its headline, orders and how each came out, changes and borders stay. */
const told = (entry: GameState["chronicle"][number]): GameState["chronicle"][number] => ({
  ...entry,
  narrative: "",
  events: entry.events.map((event) => ({ ...event, body: "" })),
  verdicts: entry.verdicts?.map((verdict) => ({ ...verdict, note: "" })),
  briefs: undefined,
  reports: undefined,
  paper: undefined,
});

/**
 * A packed game as a version before packing can open it: the game at the same turn, without the longer texts of all but
 * the last turns. The plain row beside a packed game is this and no more (PM, 22 December 2026): the Soviet Union of 1950
 * is packed from its turn 126, and its plain copy of turn 125 takes 1.9 MB of the database's disk whole and 1.0 short,
 * where the packed game takes 1.1. It cannot be much smaller, the world of that game alone being 0.45.
 *
 * It takes the place of the plain copy the game was packed from, under that one's own stamp (saves.ts shortenPlain). A
 * game past the limit before its first send – played signed out, brought in from a file, kept by a choice between two
 * copies – has no such copy, and is given one: that version lists the packed row as a game to delete, and with no plain
 * one the whole game would go with it. It is then stamped a moment before the game, which goes on from it, so it is never
 * taken for the game itself. Null where even this is past the limit.
 */
export function shortForm(state: GameState, updatedAt = new Date(Date.parse(state.updatedAt) - 1).toISOString()): GameState | null {
  const whole = state.chronicle.length - WHOLE_TURNS;
  const short: GameState = { ...state, chronicle: state.chronicle.map((entry, i) => (i >= whole ? entry : told(entry))), updatedAt };
  return jsonbSize(short) < ROW_LIMIT ? short : null;
}

/** Whether earlier turns of a game are without their longer texts: it is a short copy, or was played on from one. A turn's story is never empty else (engine/outcome.ts). */
export const isCut = (state: Pick<GameState, "chronicle">): boolean => state.chronicle.slice(0, -WHOLE_TURNS).some((entry) => !entry.narrative);

/** A game with the longer texts it lacks, as another copy still has them of the same turns. */
export function withTextsOf(state: GameState, other: Pick<GameState, "chronicle">): GameState {
  const whole = new Map(other.chronicle.map((entry) => [entry.turn, entry]));
  const chronicle = state.chronicle.map((entry) => {
    const had = entry.narrative ? undefined : whole.get(entry.turn);
    return had?.narrative && isSameTurn(entry, had) ? had : entry;
  });
  return chronicle.some((entry, i) => entry !== state.chronicle[i]) ? { ...state, chronicle } : state;
}

/** The country's name on a plain row without its earlier turns' longer texts (cloudCopy.ts CloudRow). A version before packing reads the name beside the mark, and what it writes over the row has none. */
export const shortName = (name: Text, short: true | "part" = true) => ({ ...(typeof name === "string" ? { ru: name, uk: name, en: name } : name), short });

/** What a row's name says of the texts it lacks. */
export const shortOf = (name: unknown): { short?: true | "part" } => {
  const short = typeof name === "object" && name !== null ? (name as { short?: unknown }).short : undefined;
  return short === true || short === "part" ? { short } : {};
};

/** What a row holds, as the game's own state, still to be checked (engine/schema.ts); null for a packed one that does not open. */
export async function openedForm(state: unknown): Promise<unknown> {
  if (!isPacked(state)) return state;
  try {
    return JSON.parse(await gunzipText(fromBase64(state.gzip)));
  } catch {
    return null;
  }
}

/**
 * What a packed row holds in the place of the country's name. A version before this one lists the row as a game of its own,
 * beside the plain copy it can open, and by this name, which tells the player what to do. In all three languages at once,
 * since that version picks its own; the browser has the strings of one (i18n/tables). This version reads the name itself,
 * and beside it the stamp of the plain row the packed game goes on from and what its past is (lib/cloudCopy.ts CloudRows).
 */
export interface PackedName extends Record<Locale, string> {
  name: Text;
  over: string | null;
  line: PackedLine;
  /** The game was played on from a short copy (isCut). */
  short?: "part";
}

/**
 * What a packed game goes on from: the plain copy it was first packed from, with its turn (0 where there was none), and the
 * stamps (in milliseconds) of the copies before it, the last of them, in the order they were made. A version that takes the row for another game may delete it, and a device that is behind,
 * or still at the plain copy, makes it anew: a later stamp and more turns do not say that it has another device's.
 */
export interface PackedLine {
  from: string | null;
  turn: number;
  past: number[];
}

export function packedName(name: Text, over: string | null, line: PackedLine, cut = false): PackedName {
  const said = (locale: Locale) => (typeof name === "string" ? name : name[locale]);
  return { ru: `Обновите игру: ${said("ru")}`, uk: `Оновіть гру: ${said("uk")}`, en: `Update the game: ${said("en")}`, name, over, line, ...(cut ? { short: "part" } : {}) };
}

/** Whether a row's name is a packed game's. */
export const isPackedName = (name: unknown): name is PackedName => typeof name === "object" && name !== null && "name" in name;
