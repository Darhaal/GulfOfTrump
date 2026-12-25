// Gulf of Trump as a desktop app. Electron runs the game's own server (the
// Next.js standalone build) on a fixed local port and shows it in a window.
// Signing in with ChatGPT opens the system browser and returns to the server's
// loopback listener, as OpenAI's guide for open-source apps describes; the
// tokens stay on this computer, in ~/.gulf-of-trump.
const { app, BrowserWindow, crashReporter, dialog, ipcMain, Menu, nativeTheme, shell } = require("electron");
const { execFileSync, spawn } = require("node:child_process");
const fs = require("node:fs");
const net = require("node:net");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const launchLogic = require("./launch-logic.cjs");
const splashLogic = require("./splash-logic.cjs");

const HOST = "127.0.0.1";
// A fixed port: the game keeps its saves in the browser storage of this origin.
// GOT_PORT moves it only for a test run beside an installed copy.
const PORT = Number(process.env.GOT_PORT) || 41914;
const ORIGIN = `http://${HOST}:${PORT}`;
/** The game's Store ID (Partner Center, docs/store.md), for its reviews. */
const STORE_ID = "9N07JX2CHMW0";

/** The few words the app itself says, in the game's three languages. */
const TEXT = {
  en: {
    portBusy: `Another program is using port ${PORT}, which the game needs. Close it and start the game again.`,
    stopped: (code, logs) => `The game's server stopped (code ${code}). Its log is in ${logs}.`,
    noStart: (logs) => `The game's server did not start. Its log is in ${logs}.`,
    updateReady: (v) => `Gulf of Trump ${v} is ready`,
    updateDetail: "Restart to update. Your games are kept.",
    restart: "Restart now",
    later: "Later",
    phasePort: "Checking the game's port…",
    phaseServer: "Starting the game's server…",
    phaseWaiting: "Loading the maps and the world…",
    phaseOpening: "Opening the game…",
    author: "Artem Okhten",
    madeBy: (name) => `Made by ${name}`,
    tip: "Author's tip",
  },
  ru: {
    portBusy: `Порт ${PORT}, нужный игре, занят другой программой. Закройте её и запустите игру снова.`,
    stopped: (code, logs) => `Сервер игры остановился (код ${code}). Журнал лежит в ${logs}.`,
    noStart: (logs) => `Сервер игры не запустился. Журнал лежит в ${logs}.`,
    updateReady: (v) => `Gulf of Trump ${v} готов к установке`,
    updateDetail: "Перезапустите, чтобы обновиться. Партии сохранятся.",
    restart: "Перезапустить",
    later: "Позже",
    phasePort: "Проверяем порт игры…",
    phaseServer: "Запускаем сервер игры…",
    phaseWaiting: "Загружаем карты и мир…",
    phaseOpening: "Открываем игру…",
    author: "Артём Охтень",
    madeBy: (name) => `Сделал ${name}`,
    tip: "Совет автора",
  },
  uk: {
    portBusy: `Порт ${PORT}, потрібний грі, зайнятий іншою програмою. Закрийте її й запустіть гру знову.`,
    stopped: (code, logs) => `Сервер гри зупинився (код ${code}). Журнал лежить у ${logs}.`,
    noStart: (logs) => `Сервер гри не запустився. Журнал лежить у ${logs}.`,
    updateReady: (v) => `Gulf of Trump ${v} готовий до встановлення`,
    updateDetail: "Перезапустіть, щоб оновитися. Партії збережуться.",
    restart: "Перезапустити",
    later: "Пізніше",
    phasePort: "Перевіряємо порт гри…",
    phaseServer: "Запускаємо сервер гри…",
    phaseWaiting: "Завантажуємо мапи й світ…",
    phaseOpening: "Відкриваємо гру…",
    author: "Артем Охтень",
    madeBy: (name) => `Зробив ${name}`,
    tip: "Порада автора",
  },
};
const text = () => TEXT[splashLogic.localeOf(app.getLocale())];

let server = null;
let window = null;
let quitting = false;

// Packaged, the server is one archive, read as a folder (build.mjs); from the source tree it is a folder.
const serverDir = () => (app.isPackaged ? path.join(process.resourcesPath, "server.asar") : path.join(__dirname, "server"));
// Packaged, public/ is an archive of its own (build.mjs).
const publicFiles = () => (app.isPackaged ? path.join(process.resourcesPath, "public.asar") : path.join(serverDir(), "public"));
const logDir = () => path.join(app.getPath("userData"), "logs");

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}
function writeJson(file, value) {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(value));
  } catch {
    // Not kept: the next start guesses again.
  }
}

/**
 * Crashes stay on this computer: Crashpad writes a minidump of any of the app's
 * processes that dies into logs/crashes, beside the server's log, and sends
 * nothing anywhere. A player who reports a crash can attach it.
 */
function keepCrashDumps() {
  const dir = path.join(logDir(), "crashes");
  try {
    fs.mkdirSync(dir, { recursive: true });
    app.setPath("crashDumps", dir);
  } catch {
    // Electron's own folder for them, then.
  }
  crashReporter.start({ uploadToServer: false });
}

/** A line in logs/app.log: what the app decided about its start, and processes that died. */
function appLog(line) {
  try {
    fs.mkdirSync(logDir(), { recursive: true });
    fs.appendFileSync(path.join(logDir(), "app.log"), `${new Date().toISOString()} · ${app.getVersion()} · ${line}\n`);
  } catch {
    // A log that cannot be written changes nothing.
  }
}

/** How starts went (launch-logic.cjs): whether the last one died on the way, and so whether the graphics card is left out. */
const launchFile = () => path.join(app.getPath("userData"), "launch.json");
let launch = null;
function noteLaunch(record) {
  launch = record;
  writeJson(launchFile(), record);
}

/** The window as the player left it: full screen unless they chose a window. */
const windowFile = () => path.join(app.getPath("userData"), "window.json");
function fullScreenWanted() {
  try {
    return JSON.parse(fs.readFileSync(windowFile(), "utf8")).fullScreen !== false;
  } catch {
    return true;
  }
}
function rememberFullScreen(on) {
  try {
    fs.writeFileSync(windowFile(), JSON.stringify({ fullScreen: on }));
  } catch {
    // Not remembered: the next start is full screen again.
  }
}

/** The server this copy started last, by its process id: a window that crashed may have left it on the port. */
const serverFile = () => path.join(app.getPath("userData"), "server.json");

/**
 * Ends the server a crashed window left behind, if it still runs: the
 * process on record from this copy's last start, and only while it is still
 * this program (launch-logic.cjs isOwnProcess) – this copy holds the single
 * instance, so no living window owns it. Whether one was ended.
 */
function endLeftoverServer() {
  const pid = readJson(serverFile(), {}).pid;
  if (!Number.isInteger(pid) || pid <= 0 || pid === process.pid) return false;
  try {
    const listing =
      process.platform === "win32"
        ? execFileSync("tasklist", ["/FI", `PID eq ${pid}`, "/FO", "CSV", "/NH"], { encoding: "utf8", windowsHide: true, timeout: 5000 })
        : execFileSync("ps", ["-p", String(pid), "-o", "comm="], { encoding: "utf8", timeout: 5000 });
    if (!launchLogic.isOwnProcess(listing, process.execPath)) return false;
    process.kill(pid);
    appLog(`ended the server left by an earlier start (process ${pid})`);
    return true;
  } catch {
    return false;
  }
}

/**
 * Starts the app again, now without the graphics card: the server is ended
 * first (a start finds a leftover on record and frees the port anyway), and
 * the start is marked as ended so the next one reads "the card failed", not
 * "the start died". Electron starts the new copy once this one has exited,
 * after the single-instance lock is free.
 */
function restartWithoutCard() {
  if (quitting) return;
  quitting = true;
  appLog("restarting without hardware acceleration after a graphics crash at the start");
  noteLaunch({ ...launchLogic.launchEnded(launch), restarted: true });
  clearInterval(startup.timer);
  try {
    server?.kill();
  } catch {
    // Already gone.
  }
  app.relaunch();
  app.exit(0);
}

/** Waits for a port to come free, looking a few times a second. */
async function portFreed(port, ms = 4000) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    if (await portFree(port)) return true;
    await new Promise((r) => setTimeout(r, 200));
  }
  return portFree(port);
}

function portFree(port) {
  return new Promise((resolve) => {
    const probe = net.createServer();
    probe.once("error", () => resolve(false));
    probe.once("listening", () => probe.close(() => resolve(true)));
    probe.listen(port, HOST);
  });
}

/** The game's server, on Electron's own Node.js; its output goes to a log for bug reports. */
function startServer() {
  fs.mkdirSync(logDir(), { recursive: true });
  const log = fs.createWriteStream(path.join(logDir(), "server.log"), { flags: "a" });
  log.write(`\n--- ${new Date().toISOString()} · ${app.getVersion()}\n`);
  // No process can stand inside an archive: server-preload.cjs answers for the server's folder, in its workers too.
  const preload = path.join(app.isPackaged ? process.resourcesPath : __dirname, "server-preload.cjs");
  server = spawn(process.execPath, ["--require", preload, path.join(serverDir(), "server.js")], {
    cwd: app.isPackaged ? process.resourcesPath : serverDir(),
    env: { ...process.env, ELECTRON_RUN_AS_NODE: "1", NODE_ENV: "production", PORT: String(PORT), HOSTNAME: HOST, GOT_DESKTOP: "1", GOT_SERVER_DIR: serverDir(), GOT_PUBLIC_DIR: publicFiles() },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  server.stdout.pipe(log);
  server.stderr.pipe(log);
  // On record until it ends, so that a start after a crash can find it and free the port.
  writeJson(serverFile(), { pid: server.pid });
  server.on("exit", (code) => {
    server = null;
    writeJson(serverFile(), {});
    if (quitting) return;
    noteLaunch(launchLogic.noteGone(launch, { type: "server", reason: "exit", exitCode: code }));
    dialog.showErrorBox("Gulf of Trump", text().stopped(code, logDir()));
    app.quit();
  });
}

const isGame = (url) => url === ORIGIN || url.startsWith(`${ORIGIN}/`);
const openOutside = (url) => {
  // Pages in the browser, and a letter in the mail app (the author's address: the About page, the review prompt).
  if (/^https?:\/\//.test(url) || /^mailto:[^\s]+$/.test(url)) void shell.openExternal(url);
};

/**
 * What the game's own page may use: the microphone for voice input (sound,
 * never the camera), the clipboard for a shared picture, full screen. Any
 * other page, and anything else, is refused.
 */
function guardPermissions() {
  const { session } = require("electron");
  const ALLOWED = new Set(["media", "clipboard-sanitized-write", "fullscreen"]);
  const allowed = (permission, url, media) => ALLOWED.has(permission) && isGame(url ?? "") && (permission !== "media" || (media.length > 0 && media.every((m) => m === "audio")));
  session.defaultSession.setPermissionRequestHandler((_contents, permission, callback, details) => callback(allowed(permission, details.requestingUrl, details.mediaTypes ?? [])));
  // A check (listing devices, permissions.query) grants nothing by itself; it only must not say yes to the camera.
  session.defaultSession.setPermissionCheckHandler((_contents, permission, origin, details) => allowed(permission, details?.requestingUrl || origin, details?.mediaType === "video" ? ["video"] : ["audio"]));
}

/** The page colour of the system's theme. */
const pageColour = () => (nativeTheme.shouldUseDarkColors ? "#12100D" : "#F5F0E6");

/**
 * The painting this start stands on (owner, 22 December: the new paintings on the first screen too): one of the main
 * menu's, of any era, none again until all have been seen, with the menu's words for it (build.mjs writes them beside
 * the app). Picked before the page loads, so it is there with the first frame; null, and the paper, if it is missing.
 */
function splashPainting() {
  const words = readJson(path.join(__dirname, "splash-paintings.json"), {})[splashLogic.localeOf(app.getLocale())] ?? {};
  const seenFile = path.join(app.getPath("userData"), "paintings-seen.json");
  const { picked, seen } = splashLogic.pickQuotes(Object.keys(words), readJson(seenFile, []), 1);
  const file = picked[0] && path.join(publicFiles(), "paintings", `${picked[0]}.webp`);
  if (!file || !fs.existsSync(file)) return null;
  writeJson(seenFile, seen);
  return { src: pathToFileURL(file).href, ...words[picked[0]] };
}

function createWindow() {
  const painting = splashPainting();
  window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1100,
    minHeight: 680,
    title: "Gulf of Trump",
    // The start screen's night or the theme's page colour from the first frame, so a dark screen never flashes white.
    backgroundColor: painting ? "#1E1B17" : pageColour(),
    icon: path.join(__dirname, "build", "icon.png"),
    fullscreen: fullScreenWanted(),
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false, preload: path.join(__dirname, "preload.cjs") },
  });
  // F11 switches between full screen and a window, as in a browser; the choice holds for the next start.
  window.webContents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown" || input.key !== "F11") return;
    event.preventDefault();
    window?.setFullScreen(!window.isFullScreen());
  });
  for (const [name, on] of [["enter-full-screen", true], ["leave-full-screen", false]]) {
    window.on(name, () => {
      rememberFullScreen(on);
      window?.webContents.send("window:full-screen", on);
    });
  }
  // Everything outside the game — ChatGPT's sign-in, GitHub, the docs — opens in the system browser.
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (!isGame(url)) openOutside(url);
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (event, url) => {
    if (isGame(url)) return;
    event.preventDefault();
    openOutside(url);
  });
  window.on("closed", () => {
    window = null;
  });
  splashReady = new Promise((resolve) => window.webContents.once("did-finish-load", resolve));
  void window.loadFile(path.join(__dirname, "splash.html"), painting ? { query: { painting: JSON.stringify(painting) } } : undefined);
}

/**
 * The loading screen (splash.html): quotes of the game's eras with their
 * speakers' portraits and the author's tips by turns, who made the game, and a bar that follows the start —
 * the port, the server, the wait for it to answer (paced by how long the
 * last start took), opening the game. The sums are in splash-logic.cjs.
 */
const startup = { phase: "port", since: Date.now(), expected: splashLogic.FIRST_GUESS_MS, timer: null };
let splashReady = Promise.resolve();
const startupFile = () => path.join(app.getPath("userData"), "startup.json");

function onSplash(script) {
  if (!window || window.webContents.getURL().startsWith(ORIGIN)) return;
  void window.webContents.executeJavaScript(`window.splash && ${script}`).catch(() => undefined);
}

function phase(name) {
  startup.phase = name;
  startup.since = Date.now();
  paintSplash();
}

function paintSplash() {
  const t = text();
  const share = splashLogic.startupProgress(startup.phase, Date.now() - startup.since, startup.expected);
  const status = { port: t.phasePort, server: t.phaseServer, waiting: t.phaseWaiting, opening: t.phaseOpening, done: t.phaseOpening }[startup.phase];
  onSplash(`window.splash.progress(${share}, ${JSON.stringify(status)})`);
}

/**
 * The lines for this start: quotes and the author's tips by turns (none
 * repeats until all of its kind have been seen), the made-by line and the
 * version. No game is open yet, so a quote of any year may show. Only the
 * system language's lines are read (public/quotes/<locale>.json).
 */
function fillSplash() {
  const t = text();
  const locale = splashLogic.localeOf(app.getLocale());
  const publicDir = publicFiles();
  const fileUrl = (file) => (file && fs.existsSync(file) ? pathToFileURL(file).href : null);
  const author = fileUrl(path.join(publicDir, "about", "artem-okhten-oil.webp"));
  const lines = readJson(splashLogic.linesFile(publicDir, locale), {});
  const pick = (all, seenName, count) => {
    const seenFile = path.join(app.getPath("userData"), seenName);
    const { picked, seen } = splashLogic.pickQuotes(all.map((q) => q.id), readJson(seenFile, []), count);
    writeJson(seenFile, seen);
    return picked.map((id) => all.find((q) => q.id === id)).filter(Boolean);
  };
  const quotes = pick(lines.quotes ?? [], "quotes-seen.json", 2).map((q) => ({ text: q.text, name: q.name, when: q.when, portrait: fileUrl(splashLogic.publicFile(publicDir, q.portrait)) }));
  const tips = pick(lines.tips ?? [], "tips-seen.json", 2).map((tip) => ({ text: tip.text, name: t.tip, portrait: author, tip: true }));
  const data = {
    quotes: splashLogic.interleave(quotes, tips).map((line) => ({ ...line, ms: splashLogic.readMs(line.text) })),
    marks: locale === "en" ? ["“", "”"] : ["«", "»"],
    madeBy: { name: t.author, line: t.madeBy(t.author), portrait: author },
    version: `v${app.getVersion()}`,
    status: t.phasePort,
  };
  onSplash(`window.splash.setup(${JSON.stringify(data)})`);
}

/**
 * Updates come from the public repository's releases. The page sees every
 * step (preload.cjs → src/lib/updates.ts): checking, downloading with its
 * percent, ready to restart, up to date, failed; it checks at start and every
 * four hours, and each event goes to logs/updater.log. "Later" installs the
 * update when the game quits. The first start of a new version tells the page
 * which version it came from. The Microsoft Store copy is updated by the Store
 * alone (its policy 10.2.5), so it never checks.
 */
const CHECK_EVERY_MS = 4 * 60 * 60 * 1000;
const updates = { status: "idle", version: null, percent: 0, bytesPerSecond: 0, error: null, checkedAt: null, updatedFrom: null };
let updater = null;
const versionFile = () => path.join(app.getPath("userData"), "version.json");

function updaterLog(level, message) {
  try {
    fs.mkdirSync(logDir(), { recursive: true });
    fs.appendFileSync(path.join(logDir(), "updater.log"), `${new Date().toISOString()} ${level} ${String(message).split("\n")[0]}\n`);
  } catch {
    // No log: the update still runs.
  }
}

/** The same steps as the page's reduceUpdate (src/lib/updates.ts), for the state a page asks for when it opens. */
function applyUpdate(state, event) {
  switch (event.type) {
    case "checking":
      return { ...state, status: state.status === "ready" ? "ready" : "checking", error: null };
    case "available":
      return { ...state, status: "downloading", version: event.version, percent: 0 };
    case "progress":
      return { ...state, status: "downloading", percent: event.percent, bytesPerSecond: event.bytesPerSecond };
    case "downloaded":
      return { ...state, status: "ready", version: event.version, percent: 100 };
    case "none":
      return { ...state, status: "none", checkedAt: event.at };
    case "error":
      return { ...state, status: state.status === "ready" ? "ready" : "error", error: event.message };
    default:
      return state;
  }
}

function updateEvent(event) {
  Object.assign(updates, applyUpdate(updates, event));
  updaterLog(event.type === "error" ? "error" : "info", `${event.type}${event.version ? ` ${event.version}` : ""}${event.percent !== undefined ? ` ${Math.round(event.percent)}%` : ""}${event.message ? ` ${event.message}` : ""}`);
  window?.webContents.send("updates:event", event);
}

function updatesSnapshot() {
  return { ...updates, current: app.getVersion(), store: Boolean(process.windowsStore), enabled: Boolean(updater) };
}

const errorText = (error) => String(error?.message ?? error).split("\n")[0].slice(0, 240);

function checkNow() {
  if (!updater || updates.status === "downloading" || updates.status === "ready") return;
  updater.checkForUpdates().catch((error) => {
    // The updater's own "error" event has usually said it already.
    if (updates.status !== "error" || updates.error !== errorText(error)) updateEvent({ type: "error", message: errorText(error) });
  });
}

/** With no window to show it in, the old question in a dialog. */
async function askToRestart(version) {
  const t = text();
  const { response } = await dialog.showMessageBox({ type: "info", buttons: [t.restart, t.later], defaultId: 0, cancelId: 1, message: t.updateReady(version), detail: t.updateDetail });
  if (response === 0) restartToUpdate();
}

function restartToUpdate() {
  if (!updater || updates.status !== "ready") return;
  quitting = true;
  updater.quitAndInstall();
}

function setUpUpdates() {
  const previous = readJson(versionFile(), {}).version;
  if (previous && previous !== app.getVersion()) updates.updatedFrom = previous;
  writeJson(versionFile(), { version: app.getVersion() });
  if (!app.isPackaged || process.windowsStore) return;
  try {
    const { autoUpdater } = require("electron-updater");
    updater = autoUpdater;
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.logger = { info: (m) => updaterLog("info", m), warn: (m) => updaterLog("warn", m), error: (m) => updaterLog("error", m), debug: () => undefined };
    autoUpdater.on("checking-for-update", () => updateEvent({ type: "checking" }));
    autoUpdater.on("update-available", (info) => updateEvent({ type: "available", version: info.version }));
    autoUpdater.on("update-not-available", () => updateEvent({ type: "none", at: Date.now() }));
    autoUpdater.on("download-progress", (p) => updateEvent({ type: "progress", percent: p.percent, bytesPerSecond: p.bytesPerSecond }));
    autoUpdater.on("update-downloaded", (info) => {
      updateEvent({ type: "downloaded", version: info.version });
      if (!window || !window.isVisible()) void askToRestart(info.version);
    });
    autoUpdater.on("error", (error) => updateEvent({ type: "error", message: errorText(error) }));
    checkNow();
    setInterval(checkNow, CHECK_EVERY_MS);
  } catch (error) {
    updaterLog("error", `no updater: ${error}`);
  }
}

/** What the game's page may ask (preload.cjs) — only the game's own page. */
function answerThePage() {
  const fromGame = (event) => isGame(event.senderFrame?.url ?? "");
  ipcMain.handle("window:is-full-screen", (event) => fromGame(event) && !!window?.isFullScreen());
  ipcMain.handle("window:set-full-screen", (event, on) => {
    if (fromGame(event)) window?.setFullScreen(on === true);
    return !!window?.isFullScreen();
  });
  ipcMain.handle("app:quit", (event) => {
    if (fromGame(event)) app.quit();
  });
  // Windows' sound settings, where the speaker the voice reads through is chosen; a fixed address, nothing from the page.
  ipcMain.handle("system:sound-settings", (event) => {
    if (fromGame(event) && process.platform === "win32") void shell.openExternal("ms-settings:sound");
  });
  // Windows' speech settings, where a voice for the game's language is added; a fixed address too.
  ipcMain.handle("system:speech-settings", (event) => {
    if (fromGame(event) && process.platform === "win32") void shell.openExternal("ms-settings:speech");
  });
  // The game's reviews in the Microsoft Store (Store ID in docs/store.md): the Store copy only, a fixed address.
  ipcMain.handle("store:review", (event) => {
    if (fromGame(event) && process.windowsStore) void shell.openExternal(`ms-windows-store://review/?ProductId=${STORE_ID}`);
  });
  // How an earlier run ended badly, as one error code (launch-logic.cjs launchReport); the page sends it only with the
  // player's yes to anonymous statistics (src/components/Telemetry.tsx), then says it is done with it.
  ipcMain.handle("launch:report", (event) => (fromGame(event) && typeof launch?.report === "string" ? launch.report : null));
  ipcMain.handle("launch:reported", (event) => {
    if (fromGame(event) && launch?.report) noteLaunch({ ...launch, report: null });
  });
  ipcMain.handle("updates:get", (event) => (fromGame(event) ? updatesSnapshot() : null));
  ipcMain.handle("updates:check", (event) => {
    if (fromGame(event)) checkNow();
    return fromGame(event) ? updatesSnapshot() : null;
  });
  ipcMain.handle("updates:restart", (event) => {
    if (fromGame(event)) restartToUpdate();
  });
  ipcMain.handle("updates:seen", (event) => {
    if (fromGame(event)) updates.updatedFrom = null;
  });
}

async function main() {
  Menu.setApplicationMenu(null);
  answerThePage();
  app.setAppUserModelId("com.okhten.gulfoftrump");
  createWindow();
  startup.expected = readJson(startupFile(), {}).waitMs || splashLogic.FIRST_GUESS_MS;
  // The loading screen fills in once it has loaded; the start does not wait more than a moment for it.
  void Promise.race([splashReady, new Promise((r) => setTimeout(r, 1500))]).then(() => {
    fillSplash();
    paintSplash();
    startup.timer = setInterval(paintSplash, 150);
  });
  phase("port");
  // A window that crashed may have left its server on the port: this copy's own leftover is ended, and the port looked at again.
  if (!(await portFree(PORT)) && !(endLeftoverServer() && (await portFreed(PORT)))) {
    noteLaunch(launchLogic.noteGone(launch, { type: "port", reason: "busy" }));
    dialog.showErrorBox("Gulf of Trump", text().portBusy);
    app.quit();
    return;
  }
  phase("server");
  startServer();
  phase("waiting");
  const waitFrom = Date.now();
  try {
    await launchLogic.waitForServer(`${ORIGIN}/api/ai/status`);
  } catch {
    clearInterval(startup.timer);
    noteLaunch(launchLogic.noteGone(launch, { type: "server", reason: "timeout" }));
    dialog.showErrorBox("Gulf of Trump", text().noStart(logDir()));
    app.quit();
    return;
  }
  writeJson(startupFile(), { waitMs: splashLogic.nextEstimate(startup.expected, Date.now() - waitFrom) });
  phase("opening");
  // A click before the first page has finished loading aborts this load; the start goes on regardless.
  window?.setBackgroundColor(pageColour());
  if (window) await window.loadURL(ORIGIN).catch(() => undefined);
  noteLaunch(launchLogic.launchEnded(launch));
  clearInterval(startup.timer);
  setUpUpdates();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  keepCrashDumps();
  // A start that died on the way, or a graphics process that crashed, leaves the card out until the app's next version.
  noteLaunch(launchLogic.beginLaunch(readJson(launchFile(), null), app.getVersion()));
  if (launch.gpuOff) {
    app.disableHardwareAcceleration();
    appLog(`hardware acceleration off (${launch.why})`);
  }
  app.on("child-process-gone", (_event, details) => {
    if (quitting || details.reason === "clean-exit") return;
    appLog(`${details.type} process gone: ${details.reason} (${details.exitCode})`);
    const before = launch;
    noteLaunch(launchLogic.noteGone(launchLogic.afterProcessGone(launch, details), details));
    // A graphics crash before the game opened: start again now without the card (launch-logic.cjs restartWithoutCard).
    if (launchLogic.restartWithoutCard(before, launch)) restartWithoutCard();
  });
  app.on("render-process-gone", (_event, _contents, details) => {
    if (quitting || details.reason === "clean-exit") return;
    appLog(`page process gone: ${details.reason} (${details.exitCode})`);
    noteLaunch(launchLogic.noteGone(launch, { type: "window", reason: details.reason, exitCode: details.exitCode }));
  });
  app.on("second-instance", () => {
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.focus();
  });
  app.on("before-quit", () => {
    quitting = true;
    noteLaunch(launchLogic.launchEnded(launch));
    server?.kill();
  });
  app.on("window-all-closed", () => app.quit());
  app.whenReady().then(() => {
    guardPermissions();
    return main();
  });
}
