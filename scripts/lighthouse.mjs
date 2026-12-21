/**
 * Lighthouse on a production build of the public demo, phone and desktop, for the release freeze (docs/seo.md):
 *
 *   npm run lighthouse                          build the demo (NEXT_PUBLIC_GOT_DEMO=1), serve it, measure, stop it
 *   npm run lighthouse -- --no-build            measure the demo build already in .next
 *   npm run lighthouse -- --base https://thegulfoftrump.com   a site already up: nothing is built or served
 *   npm run lighthouse -- --runs 3              each page three times, the median by performance kept
 *   npm run lighthouse -- --pages /,/ru/new/1939 --form mobile
 *   npm run lighthouse -- --block "*relief-phone.webp,*people.json"   what the page would score without those requests
 *
 * It writes .lighthouse/<date>-<commit>/: every run's report (.report.html to open, .report.json) and summary.md,
 * the table for docs/seo.md. The pages are the ones that table has followed since 29 October 2026.
 *
 * Lighthouse is not a dependency of the project: it is taken from node_modules if it is there, else from
 * LIGHTHOUSE_DIR, else from npx's cache (where `npx lighthouse@12` left it). Nothing is downloaded: if no copy is
 * found the script stops and says so.
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const PAGES = ["/", "/ru", "/uk", "/new/1939", "/ru/new/1939", "/uk/new/1939"];
const PORT = 3070;
const MARK = path.join(".next", "lighthouse-demo-build");

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const own = option("--base") === null;
const base = (option("--base") ?? `http://127.0.0.1:${PORT}`).replace(/\/$/, "");
const runs = Math.max(1, Number(option("--runs") ?? 1));
const pages = option("--pages")?.split(",") ?? PAGES;
const forms = (option("--form") ?? "mobile,desktop").split(",");
const blocked = option("--block")?.split(",") ?? [];
if (forms.some((form) => form !== "mobile" && form !== "desktop")) throw new Error("--form: mobile, desktop or both");
// Git Bash turns a lone "/" into its own folder: MSYS_NO_PATHCONV=1, or run it from PowerShell.
if (pages.some((page) => !page.startsWith("/"))) throw new Error(`--pages: site paths such as /ru/new/1939, not ${pages.join(",")}`);

/** A Lighthouse 12 on this machine, never fetched. */
function findLighthouse() {
  const npx = process.env.LOCALAPPDATA
    ? path.join(process.env.LOCALAPPDATA, "npm-cache", "_npx")
    : path.join(os.homedir(), ".npm", "_npx");
  const dirs = [path.resolve("node_modules", "lighthouse"), process.env.LIGHTHOUSE_DIR];
  if (existsSync(npx)) for (const dir of readdirSync(npx)) dirs.push(path.join(npx, dir, "node_modules", "lighthouse"));
  for (const dir of dirs) {
    if (!dir || !existsSync(path.join(dir, "package.json"))) continue;
    const { version } = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8"));
    if (version.startsWith("12.")) return { dir, version };
  }
  return null;
}

const git = (...a) => spawnSync("git", a, { encoding: "utf8" }).stdout.trim();
const next = path.join("node_modules", "next", "dist", "bin", "next");
const demo = { ...process.env, NEXT_PUBLIC_GOT_DEMO: "1" };
let server = null;

function stopServer() {
  if (!server || server.exitCode !== null) return;
  // next start runs a worker of its own: the whole tree goes.
  if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(server.pid), "/T", "/F"], { stdio: "ignore" });
  else process.kill(-server.pid, "SIGTERM");
}
process.on("SIGINT", () => {
  stopServer();
  process.exit(130);
});

async function serve() {
  if (!args.includes("--no-build")) {
    console.log("next build (NEXT_PUBLIC_GOT_DEMO=1)…");
    const built = spawnSync(process.execPath, [next, "build"], { env: demo, stdio: "inherit" });
    if (built.status !== 0) throw new Error(`next build failed (${built.status})`);
    writeFileSync(MARK, git("rev-parse", "--short", "HEAD"));
  } else if (!existsSync(MARK)) {
    throw new Error(".next holds no demo build made by this script: run it without --no-build");
  }
  server = spawn(process.execPath, [next, "start", "-H", "127.0.0.1", "-p", String(PORT)], {
    env: demo,
    stdio: "ignore",
    detached: process.platform !== "win32",
  });
  for (let tries = 0; ; tries++) {
    try {
      if ((await fetch(`${base}/`)).ok) break;
    } catch {
      // not listening yet
    }
    if (tries > 120 || server.exitCode !== null) throw new Error("next start did not answer within a minute");
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  // The first request of each page renders it on the server; Lighthouse should meet it as a visitor would.
  for (const page of pages) await fetch(base + page).then((response) => response.text());
}

/** One run's figures, from its JSON report. */
function figures(file) {
  const report = JSON.parse(readFileSync(file, "utf8"));
  const score = (id) => Math.round((report.categories[id]?.score ?? 0) * 100);
  const value = (id) => report.audits[id]?.numericValue ?? NaN;
  const resources = report.audits["resource-summary"]?.details?.items ?? [];
  return {
    perf: score("performance"),
    a11y: score("accessibility"),
    bp: score("best-practices"),
    seo: score("seo"),
    fcp: value("first-contentful-paint") / 1000,
    lcp: value("largest-contentful-paint") / 1000,
    tbt: value("total-blocking-time") / 1000,
    cls: value("cumulative-layout-shift"),
    total: value("total-byte-weight") / 1024,
    script: (resources.find((item) => item.resourceType === "script")?.transferSize ?? 0) / 1024,
    error: report.runtimeError?.message ?? null,
    file: path.basename(file).replace(".report.json", ".report.html"),
  };
}

async function main() {
  const lighthouse = findLighthouse();
  if (!lighthouse) {
    throw new Error("No Lighthouse 12 found (node_modules, LIGHTHOUSE_DIR, npx cache). Nothing is downloaded: install it with the owner's word.");
  }
  const { userAgents } = await import(pathToFileURL(path.join(lighthouse.dir, "core", "config", "constants.js")).href);
  const commit = git("rev-parse", "--short", "HEAD");
  const out = path.join(".lighthouse", `${new Date().toISOString().slice(0, 10)}-${own ? commit : new URL(base).hostname}`);
  mkdirSync(out, { recursive: true });
  if (own) await serve();

  const rows = [];
  try {
    for (const page of pages) {
      for (const form of forms) {
        const done = [];
        for (let run = 1; run <= runs; run++) {
          const name = `${page === "/" ? "home" : page.slice(1).replaceAll("/", "-")}-${form}${blocked.length ? "-blocked" : ""}${runs > 1 ? `-${run}` : ""}`;
          console.log(`${base}${page} ${form}${runs > 1 ? ` ${run}/${runs}` : ""}`);
          spawnSync(
            process.execPath,
            [
              path.join(lighthouse.dir, "cli", "index.js"),
              base + page,
              "--quiet",
              "--output=json",
              "--output=html",
              `--output-path=${path.join(out, name)}`,
              "--chrome-flags=--headless=new --no-first-run",
              ...(form === "desktop" ? ["--preset=desktop"] : []),
              ...blocked.map((pattern) => `--blocked-url-patterns=${pattern}`),
              // As PageSpeed Insights sends it: without "Chrome-Lighthouse" the front page takes a first visit into the
              // tutorial (src/lib/bots.ts), and Lighthouse would measure a game instead of the page.
              `--emulated-user-agent=${userAgents[form]} Chrome-Lighthouse`,
            ],
            { stdio: ["ignore", "inherit", "inherit"] },
          );
          const json = path.join(out, `${name}.report.json`);
          if (existsSync(json)) done.push(figures(json));
          else console.log(`  no report for ${page} ${form}`);
        }
        done.sort((a, b) => a.perf - b.perf);
        if (done.length) rows.push({ page, form, ...done[Math.floor(done.length / 2)] });
      }
    }
  } finally {
    stopServer();
  }

  const s = (seconds) => `${seconds.toFixed(1)} s`;
  const table = [
    "| Page | Form | Perf · A11y · BP · SEO | FCP | LCP | TBT | CLS | Total KiB | Script KiB | Report |",
    "|------|------|------------------------|-----|-----|-----|-----|-----------|------------|--------|",
    ...rows.map(
      (r) =>
        `| \`${r.page}\` | ${r.form} | ${r.perf} · ${r.a11y} · ${r.bp} · ${r.seo} | ${s(r.fcp)} | ${s(r.lcp)} | ${s(r.tbt)} | ` +
        `${r.cls.toFixed(3)} | ${Math.round(r.total).toLocaleString("en")} | ${Math.round(r.script).toLocaleString("en")} | ` +
        `${r.file}${r.error ? ` (error: ${r.error})` : ""} |`,
    ),
  ];
  const summary = [
    `# Lighthouse ${lighthouse.version}, ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`,
    "",
    own ? `Demo build of ${commit} (NEXT_PUBLIC_GOT_DEMO=1), next start on ${base}.` : `${base}, as served.`,
    ...(blocked.length ? [`Blocked: ${blocked.join(", ")} (what the page would score without them).`] : []),
    `${runs > 1 ? `Median of ${runs} runs by performance` : "One run"} per page and form; simulated throttling (mobile: slow 4G, 4x CPU; desktop: Lighthouse's desktop preset).`,
    "Other work on the machine makes TBT noisy: compare with a run made on a quiet machine.",
    "",
    ...table,
    "",
  ].join("\n");
  writeFileSync(path.join(out, "summary.md"), summary);
  console.log(`\n${summary}\nWritten to ${out}`);
  if (rows.length < pages.length * forms.length || rows.some((r) => r.error)) process.exitCode = 1;
}

main().catch((error) => {
  stopServer();
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
