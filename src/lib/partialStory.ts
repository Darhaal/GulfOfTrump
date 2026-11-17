/**
 * The story of a turn as it is being written: the headline and the narrative
 * read out of the story stage's answer while the model is still writing it
 * (engine/stages.ts). The answer is one JSON object whose first fields are
 * these two (engine/prompts.ts turnShape), so the text of each is there
 * long before the object closes. Shown only: the report fills in as the
 * model writes, and the checked story replaces it once the stage lands –
 * nothing of it reaches the state.
 */

/** The story so far: what of the headline and the narrative has been written. */
export interface StoryDraft {
  headline?: string;
  narrative?: string;
}

const ESCAPES: Record<string, string> = { '"': '"', "\\": "\\", "/": "/", b: "\b", f: "\f", n: "\n", r: "\r", t: "\t" };

/** A JSON string's text from its opening quote on, as far as it has been written: an escape cut off midway is left for later. */
function readString(text: string, from: number): string {
  let out = "";
  for (let i = from; i < text.length; i++) {
    const c = text[i];
    if (c === '"') return out;
    if (c !== "\\") {
      out += c;
      continue;
    }
    const next = text[i + 1];
    if (next === undefined) return out;
    if (next === "u") {
      const hex = text.slice(i + 2, i + 6);
      if (!/^[0-9a-fA-F]{4}$/.test(hex)) return out;
      out += String.fromCharCode(parseInt(hex, 16));
      i += 5;
      continue;
    }
    out += ESCAPES[next] ?? next;
    i += 1;
  }
  return out;
}

/** A field's string value as far as it has been written, if its value has begun. */
function field(text: string, key: string): string | undefined {
  const match = new RegExp(`"${key}"\\s*:\\s*"`).exec(text);
  return match ? readString(text, match.index + match[0].length) : undefined;
}

/** The headline and the narrative written so far in a story stage's answer. */
export function storyDraft(text: string): StoryDraft {
  const headline = field(text, "headline")?.trim();
  const narrative = field(text, "narrative")?.trim();
  return { ...(headline ? { headline } : {}), ...(narrative ? { narrative } : {}) };
}
