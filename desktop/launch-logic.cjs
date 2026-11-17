// What the last start left behind decides how this one starts. Pure, so that
// tests/launch.test.ts checks it without Electron; main.cjs keeps the record in
// launch.json beside the player's other settings.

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
  return { version, starting: true, gpuOff, why: died ? "start" : gpuOff ? last.why || "start" : null };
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

module.exports = { beginLaunch, launchEnded, afterProcessGone, isOwnProcess };
