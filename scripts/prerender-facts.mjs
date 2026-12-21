#!/usr/bin/env node
/**
 * The facts of the prerendered starts (public/prerender/<date>/<country>.json)
 * as a compact table to check against the record: the regime, the parliament
 * and the next elections, the parties, the cabinet with its names in the
 * three languages, the formations and their commanders, the deputies, and
 * the start of each biography, where its dates are. A file of some 150 KB
 * becomes 5–10 KB, so the check reads the facts, not the whole file.
 *
 *   node scripts/prerender-facts.mjs 2022            every file of a date
 *   node scripts/prerender-facts.mjs 2022:usa 1979   one start, and a date
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.join(process.cwd(), "public", "prerender");
const BIO = 200;

const en = (v) => (v && typeof v === "object" && !Array.isArray(v) ? (v.en ?? "") : (v ?? ""));
/** A name in its three spellings, once where they are the same. */
const three = (v) => {
  if (!v || typeof v !== "object") return String(v ?? "");
  const spellings = [v.en, v.ru, v.uk].filter(Boolean);
  return [...new Set(spellings)].join(" / ");
};
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

function facts(date, tag) {
  const file = JSON.parse(readFileSync(path.join(ROOT, date, `${tag}.json`), "utf8"));
  const g = file.government ?? {};
  const f = file.forces ?? {};
  const lines = [`## ${date}:${tag} – ${file.date}, ${file.model}, made ${file.made?.slice(0, 10)}`];
  lines.push(`regime: ${en(g.regime)}`);
  lines.push(`executive: ${g.executive ?? "–"}; next election: ${g.nextElection ?? "–"}; next presidential: ${g.nextPresidential ?? "–"}`);
  if (g.parliament) lines.push(`parliament: ${three(g.parliament.name)}; ${g.parliament.seats ?? "?"} seats; ${g.parliament.system ?? "?"}${g.parliament.threshold ? `; threshold ${g.parliament.threshold}%` : ""}`);
  lines.push("parties (name [short] – leader – ideology – support% – seats – status):");
  for (const p of g.parties ?? []) lines.push(`- ${en(p.name)} [${en(p.short)}] – ${three(p.leader)} – ${cut(en(p.ideology), 45)} – ${p.support ?? "?"}% – ${p.seats ?? "–"} – ${p.status ?? "–"}`);
  lines.push("cabinet (post – name – title):");
  for (const o of g.officials ?? []) lines.push(`- ${o.post} – ${three(o.name)} – ${cut(en(o.title), 70)}`);
  lines.push("formations (name – kind – divisions – commander – theatre – provinces):");
  for (const x of f.formations ?? []) lines.push(`- ${en(x.name)} – ${x.kind} – ${x.divisions} – ${three(x.commander) || "none"} – ${cut(en(x.theatre), 50)} – ${(x.provinces ?? []).length}`);
  lines.push("deputies (ministry: name – title):");
  for (const [ministry, list] of Object.entries(f.deputies ?? {})) lines.push(`- ${ministry}: ${(list ?? []).map((d) => `${three(d.name)} – ${cut(en(d.title), 40)}`).join("; ")}`);
  lines.push(`biographies (the first ${BIO} characters):`);
  for (const p of file.people ?? []) lines.push(`- ${en(p.name)}: ${cut(en(p.bio), BIO)}`);
  return lines.join("\n");
}

const args = process.argv.slice(2);
if (!args.length) {
  console.error("Name a date or a date:country.");
  process.exit(1);
}
const out = [];
for (const arg of args) {
  const [date, tag] = arg.split(":");
  const dir = path.join(ROOT, date);
  if (!existsSync(dir)) continue;
  const tags = tag ? [tag] : readdirSync(dir).filter((n) => n.endsWith(".json")).map((n) => n.slice(0, -5));
  for (const t of tags) out.push(facts(date, t));
}
console.log(out.join("\n\n"));
