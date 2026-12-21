// The little the game's page may ask of the desktop app's window: full screen,
// quitting, the system's sound and speech settings, the Store's review page and the updates (src/lib/desktop.ts, src/lib/updates.ts). Nothing
// else crosses over, and main.cjs answers only the game's own page.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("gulfDesktop", {
  isFullScreen: () => ipcRenderer.invoke("window:is-full-screen"),
  setFullScreen: (on) => ipcRenderer.invoke("window:set-full-screen", on === true),
  onFullScreen: (listener) => {
    const handler = (_event, on) => listener(on === true);
    ipcRenderer.on("window:full-screen", handler);
    return () => ipcRenderer.removeListener("window:full-screen", handler);
  },
  quit: () => ipcRenderer.invoke("app:quit"),
  // The voice reads through the system's speaker, chosen in Windows.
  openSoundSettings: () => ipcRenderer.invoke("system:sound-settings"),
  // A voice for the game's language is added in Windows' speech settings.
  openSpeechSettings: () => ipcRenderer.invoke("system:speech-settings"),
  // The game's reviews in the Microsoft Store, for the Store copy (src/components/game/ReviewPrompt.tsx).
  openStoreReview: () => ipcRenderer.invoke("store:review"),
  // How an earlier run ended badly, as one error code, for anonymous statistics (src/components/Telemetry.tsx).
  launch: {
    report: () => ipcRenderer.invoke("launch:report"),
    reported: () => ipcRenderer.invoke("launch:reported"),
  },
  updates: {
    get: () => ipcRenderer.invoke("updates:get"),
    check: () => ipcRenderer.invoke("updates:check"),
    restart: () => ipcRenderer.invoke("updates:restart"),
    seen: () => ipcRenderer.invoke("updates:seen"),
    onEvent: (listener) => {
      const handler = (_event, update) => listener(update);
      ipcRenderer.on("updates:event", handler);
      return () => ipcRenderer.removeListener("updates:event", handler);
    },
  },
});
