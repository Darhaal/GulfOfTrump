import type { GameState, Party } from "./types";

/**
 * The party of government a minister's own texts name – their line in the
 * cabinet and their biography – so that the party they owe the post to is the
 * record's where the start knows it (Merie Rushani of the DPA in Macedonia's
 * government of 1999), and the dice's only where it does not
 * (engine/interests.ts). A name is found as a Russian or Ukrainian text
 * inflects it – «от Демократической партии албанцев» for «Демократическая
 * партия албанцев» – and an abbreviation as the press writes it.
 */

const QUOTES = /[«»"“”„]/g;
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A word of a name with its ending free, as an inflected text has it; a short word as it is. */
const word = (w: string) => (w.length >= 5 ? `${escape(w.slice(0, Math.max(4, w.length - 3)))}\\p{L}*` : `${escape(w)}(?!\\p{L})`);

function patterns(party: Pick<Party, "name" | "short">): RegExp[] {
  const words = party.name.replace(QUOTES, " ").split(/\s+/).filter(Boolean);
  const out = words.length ? [new RegExp(`(?<!\\p{L})${words.map(word).join(`[\\s«»"“”„]+`)}`, "giu")] : [];
  const short = party.short?.trim();
  if (short && short.length >= 2) out.push(new RegExp(`(?<![\\p{L}\\p{N}])${escape(short)}(?![\\p{L}\\p{N}])`, "gu"));
  return out;
}

/**
 * The ruling or coalition party the texts name first, if any – the longer
 * name where two begin at the same place, so "Social Democratic Party" is not
 * read as "Democratic Party".
 */
export function namedParty(state: Pick<GameState, "politics">, texts: readonly (string | undefined)[]): string | undefined {
  const text = texts.filter(Boolean).join("\n");
  if (!text) return undefined;
  let best: { at: number; length: number; name: string } | undefined;
  for (const party of state.politics?.parties ?? []) {
    if (party.status !== "ruling" && party.status !== "coalition") continue;
    for (const pattern of patterns(party)) {
      for (const match of text.matchAll(pattern)) {
        const at = match.index ?? 0;
        if (!best || at < best.at || (at === best.at && match[0].length > best.length)) best = { at, length: match[0].length, name: party.name };
      }
    }
  }
  return best?.name;
}
