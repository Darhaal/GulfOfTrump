/**
 * The bytes a value takes as Postgres's jsonb before it is compressed: what pg_column_size counts in a table's rule
 * (supabase/migrations/20261016000000_init.sql). The format is that of src/include/utils/jsonb.h: a header of 4 bytes,
 * 4 for each object or list and 4 for each key and value in it, texts and keys as UTF-8, a number as a numeric – 6 bytes
 * and 2 for every four of its decimal digits – and numbers and nested values begun at a multiple of 4, in the order of
 * the keys: the shorter first, those of one length by their bytes.
 */
export function jsonbSize(value: unknown): number {
  let at = 4;
  const align = () => {
    at = (at + 3) & ~3;
  };
  const walk = (v: unknown): void => {
    if (typeof v === "string") at += utf8(v);
    else if (typeof v === "number") {
      align();
      at += 6 + 2 * groups(v);
    } else if (Array.isArray(v)) {
      align();
      at += 4 + 4 * v.length;
      v.forEach(walk);
    } else if (typeof v === "object" && v !== null) {
      const entries = Object.entries(v).filter(([, held]) => held !== undefined);
      entries.sort(([a], [b]) => utf8(a) - utf8(b) || (a < b ? -1 : 1));
      align();
      at += 4 + 8 * entries.length;
      for (const [key] of entries) at += utf8(key);
      for (const [, held] of entries) walk(held);
    }
  };
  walk(value);
  return at;
}

/** A text's bytes as UTF-8. */
function utf8(text: string): number {
  let bytes = text.length;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    // A character outside the first plane is two halves here and four bytes there.
    if (code > 0x7f) bytes += code > 0x7ff && (code < 0xd800 || code > 0xdfff) ? 2 : 1;
  }
  return bytes;
}

/** How many groups of four decimal digits, counted from the point both ways, hold a number: zero groups at either end are not kept. */
function groups(n: number): number {
  if (Number.isInteger(n) && Math.abs(n) < 10_000) return n === 0 ? 0 : 1;
  const text = Math.abs(n).toString();
  const [digits, power = "0"] = text.split("e");
  const [whole, fraction = ""] = digits.split(".");
  const point = whole.length + Number(power);
  const all = whole + fraction;
  const left = point > 0 ? all.slice(0, point).padEnd(point, "0") : "";
  const right = point > 0 ? all.slice(point) : "0".repeat(-point) + all;
  const padded = left.padStart(Math.ceil(left.length / 4) * 4, "0") + right.padEnd(Math.ceil(right.length / 4) * 4, "0");
  const kept = padded.match(/.{4}/g) ?? [];
  while (kept[0] === "0000") kept.shift();
  while (kept.at(-1) === "0000") kept.pop();
  return kept.length;
}
