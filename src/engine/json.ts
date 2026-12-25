import type { z } from "zod";

/**
 * Pulls the JSON object out of a model's answer. Models asked for "JSON only"
 * still sometimes wrap it in a ```json fence or add a sentence before it.
 */
export function extractJson(text: string): unknown {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) throw new SyntaxError("The answer contains no JSON object.");
  const object = body.slice(start, end + 1);
  try {
    return JSON.parse(object);
  } catch (error) {
    // A comma before a closing bracket is the commonest slip: tried without it, only once the text has failed as it stands.
    try {
      return JSON.parse(object.replace(/,(\s*[}\]])/g, "$1"));
    } catch {
      throw error;
    }
  }
}

/**
 * What can be saved of an answer that broke off or went wrong half way: the
 * object's own fields written in full before the break. A last resort, for
 * an answer that could not be read twice – the fields it never reached are
 * left to the schema's defaults, which is less than the answer meant and
 * more than no answer at all. Null when nothing whole was written.
 */
export function salvageJson(text: string): { value: unknown; kept: number } | null {
  const fenced = /```(?:json)?\s*([\s\S]*)/i.exec(text);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf("{");
  if (start < 0) return null;
  // The commas between the object's own fields, outside any string: each ends a field written in full.
  const commas: number[] = [];
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < body.length; i++) {
    const ch = body[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
    } else if (ch === '"') inString = true;
    else if (ch === "{" || ch === "[") depth += 1;
    else if (ch === "}" || ch === "]") depth -= 1;
    else if (ch === "," && depth === 1) commas.push(i);
  }
  for (let k = commas.length - 1; k >= 0 && k >= commas.length - 4; k--) {
    try {
      const value: unknown = JSON.parse(`${body.slice(start, commas[k])}}`);
      if (value && typeof value === "object" && !Array.isArray(value)) return { value, kept: Object.keys(value).length };
    } catch {
      // The field before this comma is broken too: one further back.
    }
  }
  return null;
}

/** Fields where null means something: a cancelled election is not the same as no change, nor a dissolved parliament. */
const MEANINGFUL_NULLS = new Set(["nextElection", "parliament"]);

/**
 * A model writes null for "nothing" where the answer's schema expects a
 * field to be left out ("overthrow": null, "to": null). Null fields and null
 * list items are removed — except where null means something — so an answer
 * that follows the spirit of its shape is not thrown away over it.
 */
export function withoutNulls(value: unknown): unknown {
  if (Array.isArray(value)) return value.filter((v) => v !== null).map(withoutNulls);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value)) {
      if (v === null && !MEANINGFUL_NULLS.has(key)) continue;
      out[key] = withoutNulls(v);
    }
    return out;
  }
  return value;
}

/** A schema's complaint about a value, as much of it as making the value fit needs (a zod issue). */
export interface Misfit {
  code: string;
  path: readonly PropertyKey[];
  maximum?: number | bigint;
  minimum?: number | bigint;
  /** The keys a strict object does not know. */
  keys?: readonly string[];
}

/**
 * An answer that only says too much, or carries one bad item in a list, is
 * made to fit instead of thrown away: asking the model to write it again
 * doubles the stage's time and tokens, and the second answer is as long.
 *
 * - A list or a text longer than its field holds is cut to the limit; a
 *   number past its bound is brought to it.
 * - A list item the schema refuses for anything else is dropped, and the
 *   rest of the list kept.
 * - A field inside one of the answer's own fields that the schema refuses is
 *   taken out, and the schema's default stands for it; where the schema
 *   wants a field an object lacks, that object is taken out. One wrong word
 *   in a field nobody had to fill is not worth the turn written twice.
 * - One of the answer's own fields that is of the wrong kind altogether
 *   ("protests": "none" for a list) is the model's to write again – a whole
 *   field of the turn is not dropped lightly – unless `whole` says nothing
 *   else is left to try: then it goes too, and its default stands.
 *
 * What the schema cannot do without (no headline, no narrative) is left for
 * the model to write again. Changes `value` in place; returns how much was
 * cut, how many items were dropped and how many fields were taken out.
 */
export function fitAnswer(value: unknown, issues: readonly Misfit[], whole = false): { cut: number; dropped: number; pruned: number } {
  const at = (path: readonly PropertyKey[]): unknown => path.reduce<unknown>((v, key) => (v && typeof v === "object" ? (v as Record<PropertyKey, unknown>)[key] : undefined), value);
  const set = (path: readonly PropertyKey[], next: unknown): boolean => {
    const holder = at(path.slice(0, -1));
    if (!holder || typeof holder !== "object" || !path.length) return false;
    (holder as Record<PropertyKey, unknown>)[path.at(-1)!] = next;
    return true;
  };
  let cut = 0;
  let pruned = 0;
  const drops = new Map<unknown[], Set<number>>();
  const take = (path: readonly PropertyKey[]): boolean => {
    const holder = at(path.slice(0, -1));
    const key = path.at(-1);
    if (key === undefined || !holder || typeof holder !== "object" || Array.isArray(holder) || !(key in holder)) return false;
    delete (holder as Record<PropertyKey, unknown>)[key];
    return true;
  };
  for (const issue of issues) {
    const target = at(issue.path);
    if (issue.code === "too_big" && issue.maximum !== undefined) {
      const max = Number(issue.maximum);
      if (Array.isArray(target)) {
        target.length = Math.min(target.length, max);
        cut += 1;
        continue;
      }
      if ((typeof target === "string" && set(issue.path, target.slice(0, max))) || (typeof target === "number" && set(issue.path, max))) {
        cut += 1;
        continue;
      }
    }
    if (issue.code === "too_small" && issue.minimum !== undefined && typeof target === "number" && set(issue.path, Number(issue.minimum))) {
      cut += 1;
      continue;
    }
    // Anything else inside a list: the item goes, the list stays.
    let listed = false;
    for (let i = issue.path.length - 1; i >= 0; i--) {
      const key = issue.path[i];
      const list = typeof key === "number" ? at(issue.path.slice(0, i)) : undefined;
      if (!Array.isArray(list)) continue;
      drops.set(list, (drops.get(list) ?? new Set()).add(key as number));
      listed = true;
      break;
    }
    if (listed) continue;
    // Outside any list: keys an object does not know go; a field of the wrong kind goes; an object that lacks what the schema wants goes whole.
    if (issue.code === "unrecognized_keys" && issue.keys?.length) {
      for (const key of issue.keys) if (take([...issue.path, key])) pruned += 1;
      continue;
    }
    const path = target === undefined ? issue.path.slice(0, -1) : issue.path;
    if (path.length < 2 && !whole) continue;
    if (take(path)) pruned += 1;
  }
  let dropped = 0;
  for (const [list, indices] of drops) {
    for (const i of [...indices].sort((a, b) => b - a)) {
      if (i < list.length) {
        list.splice(i, 1);
        dropped += 1;
      }
    }
  }
  return { cut, dropped, pruned };
}

/** How often a value is fitted at most: one cut can bare the next misfit, as a trimmed list its last item's. */
const FIT_ROUNDS = 6;

/**
 * A parsed value held to its schema and made to fit where it only says too much (`fitAnswer`, `whole` as there), with
 * what that took. `misfit` hears each complaint while the value still stands as it was written. Changes `value` in place.
 */
export function fitTo<T>(value: unknown, schema: z.ZodType<T>, whole = false, misfit?: (issue: Misfit) => void) {
  let result = schema.safeParse(value);
  let cut = 0;
  let dropped = 0;
  let pruned = 0;
  for (let round = 0; !result.success && round < FIT_ROUNDS; round++) {
    if (misfit) result.error.issues.forEach(misfit);
    const fitted = fitAnswer(value, result.error.issues, whole);
    if (!fitted.cut && !fitted.dropped && !fitted.pruned) break;
    cut += fitted.cut;
    dropped += fitted.dropped;
    pruned += fitted.pruned;
    result = schema.safeParse(value);
  }
  return { result, cut, dropped, pruned };
}
