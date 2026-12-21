#!/usr/bin/env node
/**
 * Reads the turns' logs out of a save (docs/master-and-engine-plan.md, round 6) and boils them down for the team, so a
 * raw file does not have to be read whole. The save is unsealed the way the game opens it (src/lib/saveFile.ts): the key
 * is the game's open one, not a secret. The logs hold only the game's own text and counts – never tokens, keys or account
 * data – and this script prints nothing else from the save but the chronicle's headlines.
 *
 *   node scripts/read-log.mjs <save.gotsave|save.json> [--out summary.md]
 *   node scripts/read-log.mjs <save> --turn 3                  one turn's summary
 *   node scripts/read-log.mjs <save> --turn 3 --stage world    that stage's request and answer in full
 */
import { readFileSync, writeFileSync } from "node:fs";
import { webcrypto } from "node:crypto";
import { gunzipSync } from "node:zlib";

/** The sealed formats: v1 holds the state, v2 the state with its logs, { state, logs } (src/lib/saveFile.ts). */
const SEALED = ["GOTSAVE1:", "GOTSAVE2:"];
const PASSPHRASE = "Gulf of Trump · save file · v1";

function args(argv) {
  const out = { file: undefined, turn: undefined, stage: undefined, out: undefined };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--turn") out.turn = Number(argv[++i]);
    else if (a === "--stage") out.stage = argv[++i];
    else if (a === "--out") out.out = argv[++i];
    else if (!a.startsWith("--")) out.file = a;
  }
  return out;
}

/** The save's content: unsealed and unpacked when sealed, else read as plain JSON. */
async function openSave(text) {
  const body = text.trim();
  const prefix = SEALED.find((p) => body.startsWith(p));
  if (!prefix) return JSON.parse(body);
  const bytes = Buffer.from(body.slice(prefix.length), "base64");
  const raw = await webcrypto.subtle.digest("SHA-256", new TextEncoder().encode(PASSPHRASE));
  const key = await webcrypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  const packed = await webcrypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.subarray(0, 12) }, key, bytes.subarray(12));
  return JSON.parse(gunzipSync(Buffer.from(packed)).toString("utf8"));
}

/** Where the logs sit in the save: beside the state, or inside it. */
function partsOf(data) {
  const state = data?.state && typeof data.state === "object" ? data.state : data;
  const logs = data?.logs ?? data?.turnLogs ?? state?.logs ?? state?.turnLogs ?? [];
  return { state, logs: Array.isArray(logs) ? [...logs].sort((a, b) => a.turn - b.turn) : [] };
}

const k = (n) => (n >= 10_000 ? `${(n / 1000).toFixed(1)}k` : String(n ?? 0));
const s = (ms) => `${((ms ?? 0) / 1000).toFixed(1)} s`;
const cut = (text, n = 160) => {
  const flat = String(text ?? "").replace(/\s+/g, " ").trim();
  return flat.length > n ? `${flat.slice(0, n - 1)}…` : flat;
};

/** The model's answer as an object, when it reads as one. */
function answerOf(text) {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    const a = text.indexOf("{");
    const b = text.lastIndexOf("}");
    try {
      return a >= 0 && b > a ? JSON.parse(text.slice(a, b + 1)) : null;
    } catch {
      return null;
    }
  }
}

/** An answer's fields in a line: how many of each, the decisions with their causes, the paper by page. */
function describeAnswer(answer) {
  if (!answer || typeof answer !== "object") return ["answer: did not read as JSON"];
  const fields = [];
  const lines = [];
  for (const [key, value] of Object.entries(answer)) {
    if (key === "decisions" && Array.isArray(value)) {
      lines.push(...value.map((d) => `    decision ${d.spot} → ${d.option}${d.figures ? ` ${JSON.stringify(d.figures)}` : ""}: ${cut(d.cause, 140)}`));
      fields.push(`decisions ${value.length}`);
    } else if (key === "paper" && value && typeof value === "object") {
      const pages = {};
      for (const a of value.articles ?? []) pages[a.page] = (pages[a.page] ?? 0) + 1;
      fields.push(`paper ${Object.entries(pages).map(([p, n]) => `${p} ${n}`).join(", ") || "empty"}${value.secret ? ", secret" : ""}`);
    } else if (key === "headline") lines.unshift(`    headline: ${cut(value, 140)}`);
    else if (key === "narrative") fields.push(`narrative ${String(value).length} chars`);
    else if (Array.isArray(value)) {
      if (value.length) fields.push(`${key} ${value.length}`);
    } else if (value && typeof value === "object") {
      const keys = Object.keys(value).filter((x) => value[x] !== null && !(Array.isArray(value[x]) && !value[x].length));
      if (keys.length) fields.push(`${key} {${keys.join(", ")}}`);
    } else if (value !== null && value !== undefined && value !== "") fields.push(key);
  }
  return [`    fields: ${fields.join(" · ") || "none"}`, ...lines];
}

/** The briefing a stage was asked: its spots and the corrections it heard, read from its prompt. */
function describeBriefing(stage) {
  const prompt = stage.prompt ?? "";
  const spots = (prompt.match(/^- (\[new\] )?\S+ \| \S+ decides \| \S+$/gm) ?? []).length;
  const left = /^- (\d+) more spots of less weight/m.exec(prompt)?.[1];
  const heard = prompt.split("LAST PERIOD'S CORRECTIONS")[1]?.split("\n\n")[0]?.split("\n").filter((l) => l.startsWith("- ")) ?? [];
  // New before standing (engine/lastPeriod.ts): the last period's changes the stage was given; "- and N more" counts N.
  const fresh = prompt.split("NEW SINCE THE LAST PERIOD")[1]?.split("\n\n")[0]?.split("\n").filter((l) => l.startsWith("- ")) ?? [];
  const more = Number(/^- and (\d+) more changes$/.exec(fresh.at(-1) ?? "")?.[1] ?? 0);
  const out = [];
  if (spots || stage.spots?.length) out.push(`    briefing: ${stage.spots?.length ?? spots} spots${left ? `, ${left} left to the engine` : ""}${stage.spots?.length ? ` (${cut(stage.spots.join(", "), 120)})` : ""}`);
  if (fresh.length) out.push(`    new since the last period: ${more ? `${fresh.length - 1} lines of ${fresh.length - 1 + more} changes` : `${fresh.length} lines`}`);
  if (heard.length) out.push(`    corrections heard: ${heard.length}`);
  return out;
}

/**
 * How the model's JSON fared in a stage, read from the server's notes (src/server/llm.ts completeJson): an answer
 * that was not JSON as written, one off its schema (made to fit or refused), one used in part, and a stage that gave
 * up on both answers (its note, or the try's error where the notes are missing).
 */
function jsonOf(stage) {
  const notes = stage.notes ?? [];
  const failedTries = (stage.tries ?? []).filter((t) => /could not be read twice/.test(t.error ?? "")).length;
  return {
    unreadable: notes.filter((n) => /^(first|second) answer: /.test(n) && !/: (did not fit its schema|used in part)/.test(n)).length,
    offSchema: notes.filter((n) => /: did not fit its schema/.test(n)).length,
    inPart: notes.filter((n) => /: used in part/.test(n)).length,
    givenUp: Math.max(notes.filter((n) => n.startsWith("given up:")).length, failedTries),
  };
}

const JSON_KEYS = ["unreadable", "offSchema", "inPart", "givenUp"];
const jsonWords = (j, all = false) =>
  [["unreadable", "unreadable"], ["offSchema", "off its schema"], ["inPart", "used in part"], ["givenUp", "given up"]]
    .filter(([key]) => all || j[key])
    .map(([key, word]) => `${j[key]} ${word}`)
    .join(", ");

function totals(log) {
  const stages = log.stages ?? [];
  const json = stages.map(jsonOf);
  return {
    requests: stages.length,
    retries: stages.reduce((n, st) => n + Math.max(0, (st.tries?.length ?? 1) - 1), 0),
    input: stages.reduce((n, st) => n + (st.input ?? 0), 0),
    output: stages.reduce((n, st) => n + (st.output ?? 0), 0),
    ms: log.ms ?? stages.reduce((n, st) => Math.max(n, st.ms ?? 0), 0),
    fallbacks: stages.filter((st) => st.fallback).map((st) => st.stage),
    notes: stages.reduce((n, st) => n + (st.notes?.length ?? 0), 0),
    ...Object.fromEntries(JSON_KEYS.map((key) => [key, json.reduce((n, j) => n + j[key], 0)])),
  };
}

function describeTurn(log, state) {
  const t = totals(log);
  const entry = (state?.chronicle ?? []).find((e) => e.turn === log.turn);
  const out = [
    `## Turn ${log.turn} – ${log.date} (${s(t.ms)}, ${t.requests} requests, ${t.retries} retries, in ${k(t.input)} / out ${k(t.output)} tokens${t.fallbacks.length ? `, FELL BACK: ${t.fallbacks.join(", ")}` : ""}${jsonWords(t) ? `, JSON: ${jsonWords(t)}` : ""})`,
    `plan: ${(log.plan ?? []).join(", ")} → text${log.seed ? ` · seed ${log.seed}` : ""}`,
    `orders: ${log.orders?.length ? log.orders.map((o, i) => `${i + 1}. ${cut(o, 80)}`).join(" | ") : "none"}`,
  ];
  if (entry) out.push(`chronicle: ${cut(entry.headline, 140)}${entry.verdicts?.length ? ` · verdicts ${entry.verdicts.map((v) => `${v.n}:${v.result}`).join(" ")}` : ""}`);
  for (const c of log.corrections ?? []) out.push(`correction carried: ${[c.spot, c.field].filter(Boolean).join(" ") || c.stage || "answer"}: ${cut(c.what, 100)} – ${cut(c.why, 100)}`);
  for (const st of log.stages ?? []) {
    const tries = st.tries ?? [];
    out.push(`- ${st.stage}: ${s(st.ms)} · ${tries.length} ${tries.length === 1 ? "try" : "tries"}${st.model ? ` · ${st.model}` : ""} · in ${k(st.input)} out ${k(st.output)} · request ${k(Math.round(((st.instructions?.length ?? 0) + (st.prompt?.length ?? 0)) / 4))} est.`);
    for (const tr of tries.filter((x) => x.error)) out.push(`    try failed after ${s(tr.ms)}: ${cut(tr.error, 140)}`);
    if (st.fallback) out.push("    FALLBACK: both tries failed; the engine's assessment decided this part");
    if (jsonWords(jsonOf(st))) out.push(`    JSON: ${jsonWords(jsonOf(st))}`);
    for (const n of st.notes ?? []) out.push(`    note: ${cut(n, 160)}`);
    out.push(...describeBriefing(st), ...describeAnswer(answerOf(st.answer)));
  }
  return out.join("\n");
}

async function main() {
  const opts = args(process.argv.slice(2));
  if (!opts.file) {
    console.error("Usage: node scripts/read-log.mjs <save.gotsave|save.json> [--turn N [--stage S]] [--out file]");
    process.exit(2);
  }
  const { state, logs } = partsOf(await openSave(readFileSync(opts.file, "utf8")));
  let text;
  if (opts.turn !== undefined && opts.stage) {
    const st = logs.find((l) => l.turn === opts.turn)?.stages?.find((x) => x.stage === opts.stage);
    if (!st) throw new Error(`No stage ${opts.stage} in turn ${opts.turn}.`);
    text = [`# Turn ${opts.turn}, stage ${st.stage}`, "", "## Instructions", st.instructions, "", "## Prompt", st.prompt, "", "## Answer", st.answer].join("\n");
  } else {
    const chosen = opts.turn === undefined ? logs : logs.filter((l) => l.turn === opts.turn);
    const all = chosen.map(totals);
    const sum = (key) => all.reduce((n, t) => n + t[key], 0);
    text = [
      `# ${state?.scenarioId ?? "game"} · ${state?.player ?? "?"} · ${state?.mode ?? "historical"} · turn ${state?.turn ?? "?"} · ${state?.date ?? ""}`,
      `${chosen.length} turns logged · ${sum("requests")} requests · ${sum("retries")} retries · in ${k(sum("input"))} / out ${k(sum("output"))} tokens · ${s(sum("ms"))} · ${all.filter((t) => t.fallbacks.length).length} turns fell back · ${sum("notes")} answer notes`,
      `JSON answers: ${jsonWords(Object.fromEntries(JSON_KEYS.map((key) => [key, sum(key)])), true)}`,
      "",
      ...chosen.map((l) => describeTurn(l, state) + "\n"),
    ].join("\n");
    if (!logs.length) text += "\nThis save carries no turn logs (exported before the log, or from a browser that kept none).\n";
  }
  if (opts.out) writeFileSync(opts.out, text + "\n");
  else process.stdout.write(text + "\n");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
