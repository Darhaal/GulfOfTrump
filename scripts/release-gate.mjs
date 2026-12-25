// Before a release is built: may this commit reach every installed copy? They update themselves to whatever is released.
//
//   node scripts/release-gate.mjs 1.0.10-beta      on GitHub, first job of .github/workflows/desktop.yml
//
// It asks GitHub whether CI and Smoke passed on the very commit, reads the version from the commit itself, and looks
// that the repository's variables are set: without them the app builds in silence, and has no Google sign-in and no cloud
// saves. On 21 December 2026 a tag was put on a commit whose CI and Smoke had failed; only a build error in the same
// commit kept it from going out. tests/releaseGate.test.ts checks the rules.

import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/** The workflows a commit must have passed, by file and by the name GitHub shows. */
const CHECKS = { "ci.yml": "CI", "smoke.yml": "Smoke" };
/** The variables the app is built with (desktop.yml). */
const VARIABLES = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"];

/**
 * What stands against the release, a line each; nothing when it may go out.
 * @param {{
 *   asked: string,
 *   ref: string,
 *   commit: string,
 *   head: string,
 *   packageVersion: string,
 *   appVersion: string,
 *   checks: Record<string, { status: string, conclusion: string | null } | null>,
 *   tagged: boolean,
 *   released: boolean,
 *   emptyVariables: string[],
 * }} facts `head` is main's last commit; `checks` holds each workflow's latest run on the commit, null where it has not run;
 *   `released` means out with the app's files
 * @returns {string[]}
 */
export function standsAgainst({ asked, ref, commit, head, packageVersion, appVersion, checks, tagged, released, emptyVariables }) {
  const lines = [];
  if (ref !== "refs/heads/main") lines.push(`A release is made from main, not from ${ref}.`);
  else if (commit !== head) lines.push(`main has moved on from ${commit.slice(0, 8)} to ${head.slice(0, 8)}: start a new run, not this one again.`);
  if (asked !== packageVersion) lines.push(`Version ${asked} was asked for, and package.json on this commit says ${packageVersion}.`);
  if (packageVersion !== appVersion && packageVersion !== `${appVersion}-beta`) lines.push(`package.json says ${packageVersion} and the game itself ${appVersion} (src/constants/app.ts).`);
  for (const [name, run] of Object.entries(checks)) {
    if (!run) lines.push(`${name} has not run on this commit.`);
    else if (run.status !== "completed") lines.push(`${name} is still running on this commit: start the release again when it has passed.`);
    else if (run.conclusion !== "success") lines.push(`${name} did not pass on this commit (${run.conclusion}).`);
  }
  if (released) lines.push(`Version ${packageVersion} is out already.`);
  else if (tagged) lines.push(`The tag v${packageVersion} is there without the app's files, and installed copies already look for their update under it: delete it. A release on it turns back into a draft, which this workflow fills.`);
  for (const name of emptyVariables) lines.push(`The repository variable ${name} is empty: the app would go out without Google sign-in and cloud saves.`);
  return lines;
}

/** The version the game shows, out of src/constants/app.ts. */
export function appVersionIn(source) {
  const found = source.match(/export const APP_VERSION = "([^"]+)"/)?.[1];
  if (!found) throw new Error("No APP_VERSION in src/constants/app.ts.");
  return found;
}

/** What GitHub and the commit say, for standsAgainst. */
async function gather(asked, env) {
  const root = new URL("..", import.meta.url);
  const packageVersion = JSON.parse(readFileSync(new URL("package.json", root), "utf8")).version;
  /** An answer of the repository's API; null where there is no such thing. */
  const ask = async (path) => {
    const response = await fetch(`https://api.github.com/repos/${env.GITHUB_REPOSITORY}/${path}`, {
      headers: { accept: "application/vnd.github+json", authorization: `Bearer ${env.GH_TOKEN}` },
      signal: AbortSignal.timeout(30_000),
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`GitHub answered ${response.status} to ${path}.`);
    return response.json();
  };
  const checks = {};
  for (const [file, name] of Object.entries(CHECKS)) {
    const answer = await ask(`actions/workflows/${file}/runs?head_sha=${env.GITHUB_SHA}&per_page=50`);
    // A pull request's run has the commit's address too, but tests it merged into main.
    const runs = (answer?.workflow_runs ?? []).filter((run) => run.event === "push" || run.event === "workflow_dispatch");
    checks[name] = runs.sort((a, b) => b.run_number - a.run_number)[0] ?? null;
  }
  const release = await ask(`releases/tags/v${packageVersion}`);
  return {
    asked,
    ref: env.GITHUB_REF,
    commit: env.GITHUB_SHA,
    head: (await ask("commits/main"))?.sha ?? "",
    packageVersion,
    appVersion: appVersionIn(readFileSync(new URL("src/constants/app.ts", root), "utf8")),
    checks,
    tagged: (await ask(`git/ref/tags/v${packageVersion}`)) !== null,
    released: release?.assets.some((file) => file.name === "latest.yml" && file.state === "uploaded") ?? false,
    emptyVariables: VARIABLES.filter((name) => !env[name]),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lines = standsAgainst(await gather(process.argv[2] ?? "", process.env));
  for (const line of lines) console.error(`::error::${line}`);
  if (lines.length) process.exit(1);
  console.log(`Version ${process.argv[2]} may go out from ${process.env.GITHUB_SHA}.`);
}
