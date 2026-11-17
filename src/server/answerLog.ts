import "server-only";
import { appendFile, mkdir, rename, stat } from "node:fs/promises";
import path from "node:path";
import { homeDir } from "./chatgpt/store";

/**
 * The game master's answers that could not be used as they came, written to
 * a file on the player's own computer: ~/.gulf-of-trump/logs/game-master.log
 * (or $GOT_HOME/logs). "The answer could not be read twice in a row" says
 * nothing of why; this says which request it was, which try, and what the
 * schema or the parser refused – the fields' paths, the schema's codes, the
 * kinds of value expected and found, positions and lengths.
 *
 * Never the answer's words, the player's orders or anything of the game: a
 * path is the shape's own ("politics.parties.2.status"), a code the
 * schema's ("invalid_value"), and nothing else is written. The file stays
 * on the computer; nothing reads it but the player who chooses to send it.
 */

/** The file is kept small: past this it becomes game-master.log.1 and a new one begins. */
const MAX_BYTES = 256 * 1024;
const NAME = "game-master.log";

/** Where the log is kept; nowhere under test unless the test names a folder. */
function logDir(): string | null {
  if (process.env.GOT_HOME) return path.join(process.env.GOT_HOME, "logs");
  if (process.env.NODE_ENV === "test") return null;
  return path.join(homeDir(), "logs");
}

/** The file the notes go to, for telling the player where to look. */
export const answerLogPath = (): string | null => {
  const dir = logDir();
  return dir ? path.join(dir, NAME) : null;
};

let queue: Promise<void> = Promise.resolve();

async function put(line: string): Promise<void> {
  const dir = logDir();
  if (!dir) return;
  const file = path.join(dir, NAME);
  await mkdir(dir, { recursive: true });
  const size = await stat(file).then(
    (s) => s.size,
    () => 0,
  );
  if (size > MAX_BYTES) await rename(file, `${file}.1`).catch(() => undefined);
  await appendFile(file, `${line}\n`, "utf8");
}

/** One line of the log, and of the server's console. `label` names the request ("turn:home"). Never throws. */
export function noteAnswer(label: string | undefined, note: string): void {
  const line = `${new Date().toISOString()} [${label ?? "answer"}] ${note}`;
  console.warn(`[game master] ${line}`);
  // One write at a time, in order; a disk that refuses is no reason to fail the turn.
  queue = queue.then(() => put(line)).catch(() => undefined);
}

/** The writes asked for so far, done: for tests. */
export const answerLogSettled = (): Promise<void> => queue;

/** A parser's complaint without the text it quotes: what kind of slip, and where. */
export function syntaxNote(error: unknown, length: number): string {
  const message = error instanceof Error ? error.message : "";
  const kind = /no JSON object/i.test(message)
    ? "no JSON object"
    : /^Unexpected end/i.test(message)
      ? "the text ends before the object closes"
      : /^Unterminated string/i.test(message)
        ? "a string is not closed"
        : /^Bad control character/i.test(message)
          ? "a control character inside a string"
          : /^Expected .* after (property value|array element|property name)/i.test(message)
            ? `a comma or a bracket is missing after ${/after (property value|array element|property name)/i.exec(message)![1].toLowerCase()}`
            : /^Unexpected token/i.test(message)
              ? "an unexpected character"
              : "a syntax error";
  const position = /position (\d+)/.exec(message)?.[1];
  return `not JSON: ${kind}${position ? ` at ${position}` : ""} of ${length} characters`;
}

const kindOf = (value: unknown): string => (value === undefined ? "nothing" : value === null ? "null" : Array.isArray(value) ? "list" : typeof value);

/** A schema's complaint as path, code and kinds: `value` is the answer it was made of, read only for the kind of thing found there. */
export function issueNote(issue: { code: string; path: readonly PropertyKey[]; expected?: unknown; maximum?: unknown; minimum?: unknown }, value: unknown): string {
  const found = issue.path.reduce<unknown>((v, key) => (v && typeof v === "object" ? (v as Record<PropertyKey, unknown>)[key] : undefined), value);
  const size = typeof found === "string" || Array.isArray(found) ? ` of ${found.length}` : "";
  const wanted =
    issue.code === "invalid_type" && typeof issue.expected === "string"
      ? ` (wanted ${issue.expected}, found ${kindOf(found)})`
      : issue.code === "too_big" && issue.maximum !== undefined
        ? ` (at most ${String(issue.maximum)}, found ${kindOf(found)}${size})`
        : issue.code === "too_small" && issue.minimum !== undefined
          ? ` (at least ${String(issue.minimum)}, found ${kindOf(found)}${size})`
          : ` (found ${kindOf(found)})`;
  // A key the answer itself made up (a record's) is not the shape's: only short plain ones are written.
  const where = issue.path.map((key) => (typeof key === "number" || /^[\w-]{1,40}$/.test(String(key)) ? String(key) : "…")).join(".");
  return `${where || "(the answer)"}: ${issue.code}${wanted}`;
}
