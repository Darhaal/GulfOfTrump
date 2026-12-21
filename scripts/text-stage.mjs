#!/usr/bin/env node
/**
 * Asks only a turn's text stage again – the narrative, the verdicts and the paper – from a turn a development server
 * kept, and reads the entry's language as the game does (engine/language.ts). For checking a model's language, or a
 * fix to it, without playing a whole turn: a turn on qwen3.5:4b ran ~4 h in December 2026, its text ~20–25 min of it.
 *
 *   GOT_TEXT_STAGE=1 npx next dev -p 3042     (with the provider to test: a local model, a key, or GOT_MOCK_AI=1)
 *   play one turn to its end: the server keeps its text request in <home>/text-stage/<game>-turn<n>.json
 *   node scripts/text-stage.mjs <that file>                  the text again, in the game's language
 *   node scripts/text-stage.mjs <that file> --locale uk      the same turn's text asked in Ukrainian
 *
 * Options: --port 3042, --locale ru|uk|en (default the kept one), --model <slug>, --out <file> (default beside the
 * kept file), --demo (the offline game master, to try the script itself). The answer and its language go to the out
 * file. Exits 0 when the entry reads in the game's language, 2 when it does not, 1 when the stage failed.
 *
 * <home> is $GOT_HOME or ~/.gulf-of-trump. The kept file is the game's state as the client sent it: no key or token.
 * With --locale the decisions stay in the language they were settled in; only the text is asked in another.
 */
import { readFileSync, writeFileSync } from "node:fs";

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
const port = option("port", "3042");
const localeOption = option("locale", undefined);
const modelOption = option("model", undefined);
const outOption = option("out", undefined);
const demo = flag("demo");
const [file] = args;
if (!file) {
  console.error("Usage: node scripts/text-stage.mjs <kept text request> [--locale ru|uk|en] [--port 3042] [--model <slug>] [--out <file>] [--demo]");
  process.exit(1);
}
if (localeOption && !["ru", "uk", "en"].includes(localeOption)) {
  console.error(`Unknown locale: ${localeOption}`);
  process.exit(1);
}

const kept = JSON.parse(readFileSync(file, "utf8"));
const locale = localeOption ?? kept.locale;
const model = modelOption ?? kept.model;
const base = `http://127.0.0.1:${port}`;
const headers = { "content-type": "application/json", "x-got-text-replay": "1", ...(demo ? { "x-got-demo": "1" } : {}) };
const started = Date.now();
const clock = () => {
  const s = Math.round((Date.now() - started) / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

console.log(`Turn ${kept.state.turn} of ${kept.state.id}, kept ${kept.capturedAt}: ${kept.orders.length} orders, text asked in ${locale}${model ? ` (${model})` : ""}${demo ? ", offline game master" : ""}.`);

/** The text stage asked once, its stream read to the end: the server's `done` line, or a thrown error. */
async function askText() {
  const response = await fetch(`${base}/api/game/turn`, {
    method: "POST",
    headers,
    body: JSON.stringify({ state: kept.state, orders: kept.orders, stage: "text", decisions: kept.decisions, locale, ...(model ? { model } : {}) }),
  });
  if (!response.ok || !response.body) throw new Error(`The server answered ${response.status}: ${(await response.text()).slice(0, 300)}`);
  const decoder = new TextDecoder();
  let buffer = "";
  let told = 0;
  for await (const chunk of response.body) {
    buffer += decoder.decode(chunk, { stream: true });
    let end;
    while ((end = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, end).trim();
      buffer = buffer.slice(end + 1);
      if (!line) continue;
      const event = JSON.parse(line);
      if (event.type === "progress" && Date.now() - told >= 60_000) {
        told = Date.now();
        console.log(`[${clock()}] ${event.chars} characters`);
      } else if (event.type === "error") throw new Error(`${event.code}: ${event.message}`);
      else if (event.type === "done") return event;
    }
  }
  throw new Error("The server closed the stream before the text was done.");
}

let done;
try {
  done = await askText();
} catch (error) {
  console.error(`[${clock()}] The text stage failed: ${error.message}`);
  process.exit(1);
}
const seconds = Math.round((Date.now() - started) / 1000);
if (done.fallback) console.log(`[${clock()}] The model's text failed twice: the entry is the engine's own fallback text, not the model's.`);

const checked = await fetch(`${base}/api/dev/language`, {
  method: "POST",
  headers,
  body: JSON.stringify({ state: kept.state, orders: kept.orders, settled: done.settled, locale }),
});
if (!checked.ok) {
  console.error(`The language check answered ${checked.status}: ${(await checked.text()).slice(0, 300)}`);
  process.exit(1);
}
const language = await checked.json();

const out = outOption ?? `${file.replace(/\.json$/, "")}.${locale}.${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
writeFileSync(out, JSON.stringify({ at: new Date().toISOString(), locale, model: model ?? null, seconds, fallback: !!done.fallback, text: done.settled.text, language }, null, 2));

const { letters } = language;
console.log(`[${clock()}] Text in ${seconds} s. ${language.texts} texts in the entry: ${letters.cyrillic} Cyrillic letters, ${letters.latin} Latin, ${letters.ru} Russian-only (ы э ъ ё), ${letters.uk} Ukrainian-only (і ї є ґ).`);
// The events and the ministers' reports come from the decisions the file holds, settled in the kept locale: with --locale
// they stay in it, so they are told apart and only the text stage's own texts decide the exit code.
const settledEarlier = (id) => /^(event|report)\./.test(id);
const tag = (id) => (settledEarlier(id) ? `${id} (decisions)` : id);
console.log(language.otherLanguage ? `The entry reads in another language than ${locale}: the player would be offered a rewrite.` : `The entry reads in ${locale}.`);
for (const w of language.wrong) console.log(`  in another language: ${tag(w.id)} – ${w.start}`);
for (const m of language.mixed ?? []) console.log(`  words mixing the scripts: ${tag(m.id)} – ${m.words.join(", ")}`);
if (language.rewrite.length) console.log(`  a rewrite would ask for: ${language.rewrite.map(tag).join(", ")}`);
console.log(`Answer and language: ${out}`);
const textWrong = [...language.wrong, ...(language.mixed ?? [])].some((w) => !settledEarlier(w.id));
process.exit(textWrong || (language.otherLanguage && !localeOption) ? 2 : 0);
