// What the last start left behind decides how this one starts. Pure, so that
// tests/launch.test.ts checks it without Electron; main.cjs keeps the record in
// launch.json beside the player's other settings.

const http = require("node:http");

/**
 * The reasons a graphics process ends that mean the card or its driver failed. A process the player or the
 * system killed, or one that ran out of memory, says nothing about the card.
 */
const GPU_FAILED = new Set(["crashed", "abnormal-exit", "launch-failed", "integrity-failure"]);

/**
 * The record for a start that begins now, from the one the last start left (`previous`, launch.json's contents or
 * anything unreadable). A start marks itself `starting` until the game has opened or the app quits as asked; a mark
 * still there means the last start died on the way – most often the graphics driver, which takes Chromium down with
 * "GPU process isn't usable" – so this one goes without hardware acceleration (`gpuOff`). Leaving the card out holds
 * until the app's next version, which may bring a Chromium that copes with the driver; a new version tries the card
 * again.
 */
function beginLaunch(previous, version) {
  const last = previous && typeof previous === "object" && previous.version === version ? previous : null;
  const died = last?.starting === true;
  const gpuOff = died || last?.gpuOff === true;
  // How the last run ended badly, for anonymous telemetry; one not sent yet waits on, the newest winning.
  const report = last ? (launchReport(last) ?? (typeof last.report === "string" ? last.report : null)) : null;
  return { version, starting: true, gpuOff, why: died ? "start" : gpuOff ? last.why || "start" : null, cardOffAtStart: gpuOff, report };
}

/** A process type or a reason as a short word of the error code's alphabet. */
function word(value, fallback) {
  const w = String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 20);
  return w || fallback;
}

/**
 * The record after a process of the app ended badly (`gone`: its type – Electron's for a child, "window" for the
 * page, "server" for the game's server, "port" for a port held by another program –, the reason and the exit
 * code). The first one of a run is kept, as the likeliest cause, with how many followed it and whether the game had
 * opened yet.
 */
function noteGone(record, gone) {
  const first = record.gone ?? null;
  const exitCode = Number.isInteger(gone?.exitCode) ? gone.exitCode : null;
  return {
    ...record,
    gone: first
      ? { ...first, count: Math.min(99, (first.count ?? 1) + 1) }
      : { type: word(gone?.type, "other"), reason: word(gone?.reason, "unknown"), exitCode, atStart: record.starting === true, count: 1 },
  };
}

/** An exit code as Windows writes it: a status such as 0xc0000005 (an access violation) in hex, a small code as it is. */
function exitWord(code) {
  return code < 0 || code > 0xffff ? `0x${(code >>> 0).toString(16)}` : String(code);
}

/**
 * The run's end as one telemetry error code (docs/telemetry.md), or null when it ended well:
 * `start_died` (before the game opened) or `later_gone` (once it had), the first process's type, its reason, its exit
 * code (`x` when none), `n` and how many processes ended badly, `g1` when the run began without the graphics card,
 * `r1` when the app restarted itself without it. E.g. `start_died.gpu.crashed.0xc0000005.n3.g0.r1`. A start that
 * died with nothing noted is `start_died.app.unknown.x.n0…`: the main process itself went down.
 */
function launchReport(last) {
  const died = last?.starting === true;
  const gone = last?.gone;
  if (!died && !gone) return null;
  const kind = died || gone?.atStart ? "start_died" : "later_gone";
  const parts = [
    kind,
    gone ? gone.type : "app",
    gone ? gone.reason : "unknown",
    gone && Number.isInteger(gone.exitCode) ? exitWord(gone.exitCode) : "x",
    `n${gone ? gone.count : 0}`,
    `g${last.cardOffAtStart ? 1 : 0}`,
    `r${last.restarted ? 1 : 0}`,
  ];
  return parts.join(".").slice(0, 64);
}

/** The record once the game has opened, or the app quits as asked: no start left under way. */
function launchEnded(record) {
  return { ...record, starting: false };
}

/**
 * The record after a child process ended (Electron's child-process-gone, `details`): a graphics process that crashed
 * leaves the card out from the next start, as a start that died does. Anything else leaves the record as it was.
 */
function afterProcessGone(record, details) {
  if (details?.type !== "GPU" || !GPU_FAILED.has(details.reason) || record.gpuOff) return record;
  return { ...record, gpuOff: true, why: "gpu" };
}

/**
 * Whether a graphics crash should restart the app at once, without the card, rather than wait for the next start:
 * only when this crash is the one that left the card out (`before` had it on, `after` has it off) and the game has not
 * opened yet. A driver that fails at the start crashes the graphics process again and again until Chromium gives up
 * with "GPU process isn't usable" and takes the whole app down – a burst of crash reports and a start that never
 * opens. Restarting at the first crash gives the player the game within seconds. Once the game is open, a restart
 * would lose the turn in progress, so the card waits for the next start as before. A start that already went without
 * the card never asks again, so the restart cannot loop.
 */
function restartWithoutCard(before, after) {
  return Boolean(before && after && !before.gpuOff && after.gpuOff && after.starting === true);
}

/**
 * Whether the process a start finds on record is this program's own, still
 * running: the listing of that process id (tasklist's line on Windows, ps's
 * elsewhere) names the program's executable. A window that crashed can leave
 * its server behind on the game's port; only a process this copy started,
 * and that is still this program, is ended to free it – never another
 * program that happens to hold the port or to have been given the id since.
 */
function isOwnProcess(listing, exe) {
  const name = String(exe ?? "")
    .split(/[\\/]/)
    .pop()
    .toLowerCase();
  return name.length > 0 && String(listing ?? "").toLowerCase().includes(name);
}

/**
 * Resolves once the game's server answers at `url`, rejects after `ms`. Each request has `attemptMs` of its own: one
 * the server accepted and never answered is dropped and asked again, where it used to be waited for with no end, `ms`
 * being looked at only after a failed request. A cold start on a slow disk takes its time – the longest first answer
 * seen was about 60 s (19 December 2026) – so `ms` is twice that.
 */
function waitForServer(url, { ms = 120_000, attemptMs = 10_000 } = {}) {
  const until = Date.now() + ms;
  return new Promise((resolve, reject) => {
    let answered = false;
    const attempt = () => {
      const request = http.get(url, { agent: false }, (response) => {
        answered = true;
        response.resume();
        resolve();
      });
      request.setTimeout(Math.max(1, Math.min(attemptMs, until - Date.now())), () => request.destroy(new Error("no answer")));
      request.on("error", () => {
        if (answered) return;
        if (Date.now() >= until) reject(new Error("timeout"));
        else setTimeout(attempt, 300);
      });
    };
    attempt();
  });
}

module.exports = { beginLaunch, launchEnded, afterProcessGone, noteGone, launchReport, restartWithoutCard, isOwnProcess, waitForServer };
