import type { TurnLog } from "@/engine/turnLog";

/**
 * A save as a file: what "Export a save" writes and "Import a save" reads.
 *
 * The file is the game's state, compressed and sealed with AES-GCM, so it
 * cannot be read or edited by hand: a file changed by a single byte no
 * longer opens. The key is written below, in open code, so this keeps
 * honest players from editing numbers in a text editor rather than a
 * programmer from anything; the engine bounds what no country could have on
 * every load as well (engine/economy.ts, boundEconomy).
 *
 * Plain JSON saves still import, but only those exported before sealed
 * files existed (migration 21 or earlier): a newer plain file can only have
 * been written by hand.
 *
 * Since the turns' logs (engine/turnLog.ts, kept by lib/turnLogs.ts) a sealed file carries them too
 * (version 2: the state and the log together), so a player can send a game
 * with its log in one file. A version-1 file, from before, opens with no log.
 */

/** The start of a sealed file, with its format's version: the state alone. */
export const SEALED = "GOTSAVE1:";
/** The start of a sealed file that carries the game's log beside its state. */
export const SEALED_WITH_LOG = "GOTSAVE2:";

/** A turn's log read from a file: one with its turn, its start and its stages; anything else in the file's log is dropped. */
const isTurnLog = (value: unknown): value is TurnLog =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as TurnLog).turn === "number" &&
  typeof (value as TurnLog).startedAt === "string" &&
  Array.isArray((value as TurnLog).stages);
/** The extension of a sealed file. */
export const SAVE_EXTENSION = ".gotsave";
/** The last save step that exported plain JSON. */
export const LAST_PLAIN_MIGRATION = 21;

/** Not a secret – the code is open; only the key every copy of the game shares. */
const PASSPHRASE = "Gulf of Trump · save file · v1";

let keyPromise: Promise<CryptoKey> | null = null;
const key = () =>
  (keyPromise ??= crypto.subtle
    .digest("SHA-256", new TextEncoder().encode(PASSPHRASE))
    .then((raw) => crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"])));

async function through(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

/** The game as a sealed file's text; with its log, when it has one (version 2). */
export async function sealSave(state: unknown, log?: readonly TurnLog[]): Promise<string> {
  const withLog = log !== undefined;
  const body = withLog ? { state, logs: log } : state;
  const packed = await through(new TextEncoder().encode(JSON.stringify(body)), new CompressionStream("gzip"));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(), packed));
  const out = new Uint8Array(iv.length + sealed.length);
  out.set(iv);
  out.set(sealed, iv.length);
  return (withLog ? SEALED_WITH_LOG : SEALED) + toBase64(out);
}

/** Why a file did not open: not a save at all, or a save changed by hand or damaged. */
export class SaveFileError extends Error {
  constructor(readonly reason: "notSave" | "tampered") {
    super(reason === "tampered" ? "The save file was changed or damaged." : "The file is not a save.");
  }
}

/** A sealed file's contents, opened; any change to a single byte fails it. */
async function unseal(sealed: string): Promise<unknown> {
  try {
    const bytes = fromBase64(sealed);
    const packed = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.subarray(0, 12) }, await key(), bytes.subarray(12));
    return JSON.parse(new TextDecoder().decode(await through(new Uint8Array(packed), new DecompressionStream("gzip"))));
  } catch {
    throw new SaveFileError("tampered");
  }
}

/** The state in a save file's text and the game's log, where the file carries one; the caller still checks the state against the schema. */
export async function openSaveWithLog(text: string): Promise<{ state: unknown; log: TurnLog[] | null }> {
  const body = text.trim();
  if (body.startsWith(SEALED_WITH_LOG)) {
    const opened = (await unseal(body.slice(SEALED_WITH_LOG.length))) as { state?: unknown; logs?: unknown } | null;
    if (!opened || typeof opened !== "object" || !("state" in opened)) throw new SaveFileError("tampered");
    return { state: opened.state, log: Array.isArray(opened.logs) ? opened.logs.filter(isTurnLog) : null };
  }
  return { state: await openSave(body), log: null };
}

/** The state in a save file's text, sealed or an old plain one; the caller still checks it against the schema. */
export async function openSave(text: string): Promise<unknown> {
  const body = text.trim();
  if (body.startsWith(SEALED_WITH_LOG)) return (await openSaveWithLog(body)).state;
  if (body.startsWith(SEALED)) return unseal(body.slice(SEALED.length));
  let plain: unknown;
  try {
    plain = JSON.parse(body);
  } catch {
    throw new SaveFileError("notSave");
  }
  const migration = (plain as { migration?: unknown } | null)?.migration;
  if (typeof migration === "number" && migration > LAST_PLAIN_MIGRATION) throw new SaveFileError("tampered");
  return plain;
}

/** A save file's name: the game, the turn, the version that wrote it when known, and the sealed extension. */
export const saveFileName = (slug: string, turn: number, version?: string) => `gulf-of-trump-${slug}-turn-${turn}${version ? `-v${version}` : ""}${SAVE_EXTENSION}`;
