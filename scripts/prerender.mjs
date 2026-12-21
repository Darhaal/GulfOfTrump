#!/usr/bin/env node
/**
 * Makes the prerendered starts of the featured countries (engine/prerender.ts)
 * through a local server signed in to ChatGPT: the owner's plan pays for
 * them, so they are made in small batches, one country at a time.
 *
 *   GOT_PRERENDER=1 npx next dev -p 3031        (no GOT_MOCK_AI)
 *   node scripts/prerender.mjs 1979:ussr                 one start
 *   node scripts/prerender.mjs 1979 2022:usa             a date's featured countries, and one more
 *   node scripts/prerender.mjs --all --skip-made         every featured country not made yet
 *
 * Options: --port 3031, --model <slug>, --skip-made, --out <dir> (instead of
 * public/prerender), --restamp (the kept files get today's schemas' fingerprint,
 * asking nothing), --log <file> (one JSON line per start: its requests,
 * tokens and time).
 *
 * Each file lands in public/prerender/<date>/<country>.json. Three requests a
 * start, every text in the three languages at once (a fourth, short, when an
 * answer left some text in one language); a failed start is told
 * and skipped, never retried by itself.
 */
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  if (i < 0) return fallback;
  const [value] = args.splice(i, 2).slice(1);
  return value;
};
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  if (i < 0) return false;
  args.splice(i, 1);
  return true;
};

const port = option("port", "3031");
const model = option("model", undefined);
const log = option("log", undefined);
const skipMade = flag("skip-made");
const restamp = flag("restamp");
const everything = flag("all");
const base = `http://127.0.0.1:${port}/api/dev/prerender`;
const out = option("out", path.join(process.cwd(), "public", "prerender"));

const featuredResponse = await fetch(base).catch(() => null);
if (!featuredResponse?.ok) {
  console.error(`No prerender server on port ${port}: start it with GOT_PRERENDER=1 and without GOT_MOCK_AI.`);
  process.exit(1);
}
const { dates: featured, schemas, prompts } = await featuredResponse.json();

// --restamp: the files kept get the fingerprint of today's schemas, without asking the model – only where a change of
// the schemas still reads their answers the same (tests/prerender.test.ts says which files were made under others).
if (restamp) {
  let stamped = 0;
  for (const date of readdirSync(out)) {
    for (const name of readdirSync(path.join(out, date)).filter((f) => f.endsWith(".json"))) {
      const file = path.join(out, date, name);
      const kept = JSON.parse(readFileSync(file, "utf8"));
      if (kept.schemas === schemas) continue;
      writeFileSync(file, `${JSON.stringify({ ...kept, schemas }, null, 2)}\n`);
      stamped += 1;
    }
  }
  console.log(`Restamped ${stamped} files with the schemas ${schemas}.`);
  process.exit(0);
}

/**
 * The plan's usage as the server last heard it (/api/ai/usage): logged after each start; a window at 60% or more, or a
 * limit, stops the batch so the owner's own games keep their share. ChatGPT may send no usage at all: then the batch
 * stops on the first refusal for the limit (HTTP 429 or the plan's limit code).
 */
async function planUsage() {
  const response = await fetch(`http://127.0.0.1:${port}/api/ai/usage`).catch(() => null);
  if (!response?.ok) return { line: "usage unknown", full: false };
  const { usage } = await response.json();
  const windows = usage?.windows ?? [];
  const line = windows.length
    ? windows.map((w) => `${w.kind} ${w.usedPercent}%${w.windowMinutes ? ` of ${w.windowMinutes} min` : ""}${w.resetsAt ? `, resets ${new Date(w.resetsAt).toISOString()}` : ""}`).join("; ")
    : "no usage sent";
  return { line: usage?.limit ? `${line}; LIMIT until ${usage.limit.resetsAt ? new Date(usage.limit.resetsAt).toISOString() : "unknown"}` : line, full: Boolean(usage?.limit) || windows.some((w) => w.usedPercent >= STOP_AT), usage };
}
const STOP_AT = 60;
const limitHit = (message) => /\b429\b|usage_limit|usage limit|rate_limit_exceeded|subscription_sharing_usage/i.test(message);

const starts = [];
for (const arg of everything ? Object.keys(featured) : args) {
  const [date, country] = arg.split(":");
  if (!featured[date]) {
    console.error(`Unknown date: ${arg}`);
    process.exit(1);
  }
  for (const tag of country ? [country] : featured[date]) starts.push([date, tag]);
}
if (!starts.length) {
  console.error("Nothing to make: name a date, a date:country or --all.");
  process.exit(1);
}
console.log(`Schemas ${schemas}, instructions ${prompts}. Plan before: ${(await planUsage()).line}.`);

const fileOf = (date, tag) => path.join(out, date, `${tag}.json`);
let made = 0;
let failed = 0;
let requests = 0;
let stopped = "";
for (const [date, tag] of starts) {
  if (skipMade && existsSync(fileOf(date, tag))) continue;
  const started = Date.now();
  process.stdout.write(`${date}:${tag} `);
  try {
    const response = await fetch(base, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ scenario: date, country: tag, ...(model ? { model } : {}) }),
    });
    if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}: ${await response.text()}`);
    let result = null;
    let rest = "";
    const decoder = new TextDecoder();
    for await (const chunk of response.body) {
      rest += decoder.decode(chunk, { stream: true });
      let nl;
      while ((nl = rest.indexOf("\n")) >= 0) {
        const line = rest.slice(0, nl).trim();
        rest = rest.slice(nl + 1);
        if (!line) continue;
        const event = JSON.parse(line);
        if (event.type === "progress") process.stdout.write(".");
        else if (event.type === "done") result = event;
        else if (event.type === "error") throw new Error(`${event.code}: ${event.message}`);
      }
    }
    if (!result?.file) throw new Error("The stream ended without a result.");
    mkdirSync(path.join(out, date), { recursive: true });
    writeFileSync(fileOf(date, tag), `${JSON.stringify(result.file, null, 2)}\n`);
    const { stats } = result;
    const answers = stats.calls.reduce((n, c) => n + c.answers, 0);
    requests += answers;
    made += 1;
    const tokens = stats.calls.map((c) => `${c.label} ${c.answers}× ${Math.round(c.ms / 1000)}s in ${c.input} out ${c.output}`).join("; ");
    console.log(` ok in ${Math.round((Date.now() - started) / 1000)}s – ${answers} requests (${tokens}); ${stats.plain} texts in one language, ${stats.filled} filled, ${stats.untranslated} left; ${stats.people}/${stats.asked} people, ${stats.ministries} ministries`);
    if (stats.problems.length) console.log(`  does not read: ${stats.problems.join("; ")}`);
    const plan = await planUsage();
    console.log(`  plan: ${plan.line}`);
    if (log) appendFileSync(log, `${JSON.stringify({ date, country: tag, at: new Date().toISOString(), ms: Date.now() - started, ...stats, plan: plan.usage ?? null })}\n`);
    if (plan.full) {
      stopped = `${date}:${tag} made; the plan stands at ${plan.line}`;
      break;
    }
  } catch (error) {
    failed += 1;
    console.log(` FAILED after ${Math.round((Date.now() - started) / 1000)}s: ${error.message}`);
    const plan = await planUsage();
    if (log) appendFileSync(log, `${JSON.stringify({ date, country: tag, at: new Date().toISOString(), ms: Date.now() - started, failed: error.message, plan: plan.usage ?? null })}\n`);
    if (limitHit(error.message) || plan.full) {
      stopped = `${date}:${tag} refused for the plan's limit (${plan.line})`;
      break;
    }
  }
}
const left = starts.filter(([date, tag]) => !existsSync(fileOf(date, tag))).map(([date, tag]) => `${date}:${tag}`);
console.log(`Made ${made}, failed ${failed}, ${requests} requests to the model.${stopped ? ` STOPPED: ${stopped}. Not made: ${left.join(" ") || "none"}.` : ""}`);
process.exit(failed ? 1 : 0);
