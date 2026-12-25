/**
 * The story of a turn as it is being written: the headline and the narrative
 * read out of the story stage's answer while the model is still writing it
 * (engine/stages.ts). The answer is one JSON object whose first fields are
 * the verdicts and these two (engine/stagePrompts.ts SHAPE_FIELDS), so the
 * text of each is there long before the object closes. Shown only: the report fills in as the
 * model writes, and the checked story replaces it once the stage lands –
 * nothing of it reaches the state. The paper's articles are read the same way, each once it is
 * written whole, so the newspaper fills in page by page (engine/paper.ts, round 8).
 */

import { paperField, type AbroadQuote, type Article } from "@/engine/paper";

/** The story so far: what of the headline and the narrative has been written, the articles written whole, the secret report so far. */
export interface StoryDraft {
  headline?: string;
  narrative?: string;
  articles?: Article[];
  /** The foreign press's quotes written whole, and the market's line so far. */
  abroad?: AbroadQuote[];
  market?: string;
  secret?: string;
  /** The verdicts on the orders as the model wrote them, once their list is closed: the engine applies the turn with them (engine/stages.ts bringAhead). */
  verdicts?: unknown[];
  /**
   * The paper has begun and no list of verdicts stands before it: the text left them out. A headline is no such sign – a
   * model that follows its schema writes the list after the narrative, and so do the tutorial's written turns, with no paper.
   */
  unjudged?: true;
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

/** The objects of a JSON array closed so far, from its opening bracket on, and whether the array itself is closed: the one still being written is left for later. */
function closedObjects(text: string, from: number): { items: unknown[]; closed: boolean } {
  const out: unknown[] = [];
  let depth = 0;
  let start = -1;
  let inString = false;
  for (let i = from; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === "\\") i += 1;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    else if (c === "{") {
      if (depth === 0) start = i;
      depth += 1;
    } else if (c === "}") {
      depth -= 1;
      if (depth === 0 && start >= 0) {
        try {
          out.push(JSON.parse(text.slice(start, i + 1)));
        } catch {
          // Not an object after all: left out.
        }
        start = -1;
      }
    } else if (c === "]" && depth === 0) return { items: out, closed: true };
  }
  return { items: out, closed: false };
}

/** The headline and the narrative written so far in a story stage's answer, the paper's articles written whole, the secret report so far, the verdicts once all are written. */
export function storyDraft(text: string): StoryDraft {
  const headline = field(text, "headline")?.trim();
  const narrative = field(text, "narrative")?.trim();
  const list = /"articles"\s*:\s*\[/.exec(text);
  const articles = list ? paperField.parse({ articles: closedObjects(text, list.index + list[0].length).items }).articles : [];
  const judged = /"orders"\s*:\s*\[/.exec(text);
  const verdicts = judged ? closedObjects(text, judged.index + judged[0].length) : null;
  const unjudged = !verdicts?.closed && /"paper"\s*:\s*\{/.test(text);
  const quoted = /"abroad"\s*:\s*\[/.exec(text);
  const abroad = quoted ? (paperField.parse({ articles: [], abroad: closedObjects(text, quoted.index + quoted[0].length).items }).abroad ?? []) : [];
  // The market's line carries no figure (engine/paper.ts): one being written with a figure is not shown.
  const written = field(text, "market")?.trim();
  const market = written && !/\d/.test(written) ? written : undefined;
  const secretAt = /"secret"\s*:\s*\{\s*"text"\s*:\s*"/.exec(text);
  const secret = secretAt ? readString(text, secretAt.index + secretAt[0].length).trim() : "";
  return { ...(headline ? { headline } : {}), ...(narrative ? { narrative } : {}), ...(articles.length ? { articles } : {}), ...(abroad.length ? { abroad } : {}), ...(market ? { market } : {}), ...(secret ? { secret } : {}), ...(verdicts?.closed ? { verdicts: verdicts.items } : {}), ...(unjudged ? { unjudged } : {}) };
}
