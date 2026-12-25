"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Copy, Download, Loader2, LogIn, MoreHorizontal, Pencil, Play, Search, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as KeyEvent, type ReactNode } from "react";
import AiStatusChip from "@/components/AiStatusChip";
import AppHeader from "@/components/AppHeader";
import Flag from "@/components/Flag";
import PaintingCaption from "@/components/PaintingCaption";
import QuitButton from "@/components/QuitButton";
import MenuReel from "@/components/menu/MenuReel";
import { AddTile, GUTTER, LibraryBar, Poster, Shelf, VEIL, VEIL_CLASS, WhereSwitch, type LibraryWindow } from "@/components/menu/Library";
import { HelpWindow, SettingsWindow } from "@/components/menu/MenuPanels";
import type { HelpContents, HelpTab } from "@/components/menu/helpTabs";
import type { SettingsTab } from "@/components/settings/SettingsClient";
import SupportLink from "@/components/ui/SupportLink";
import StartPills from "@/components/home/StartPills";
import { TutorialPreparing } from "@/components/home/TutorialStart";
import { usePlayedGame } from "@/components/home/usePlayedGame";
import Dialog from "@/components/ui/Dialog";
import UpdateToast from "@/components/UpdateToast";
import SupportBanner from "@/components/ui/SupportBanner";
import { ui } from "@/components/ui/classes";
import { APP_NAME, APP_VERSION } from "@/constants/app";
import { daysBetween, formatAt, formatDate, yearOf } from "@/engine/calendar";
import { dateCard, getScenario, loadScenario, newGamePath, SCENARIO_ORDER, startsOf, TUTORIAL_START } from "@/engine/scenarios";
import type { ScenarioId, StartVariant } from "@/engine/types";
import { useLocalePath } from "@/i18n/routeLocale";
import type { MessageKey } from "@/i18n/messages";
import { loadMessages } from "@/i18n/tables";
import { useI18n } from "@/i18n/useI18n";
import { gaEvent } from "@/lib/analytics";
import { CLOUD_GAMES } from "@/lib/cloudPack";
import { COVERS, coverOf } from "@/lib/covers";
import { whenIdle } from "@/lib/idle";
import { PLAYED_GAMES, type PlayedGame } from "@/lib/played";
import { openSaveWithLog, SAVE_EXTENSION, saveFileName, sealSave, SaveFileError } from "@/lib/saveFile";
import { dropTurnLogs, keepTurnLog, readTurnLogs } from "@/lib/turnLogs";
import { deleteSave, duplicateSave, hasTwoCopies, importGame, listedGame, listSaves, loadSave, metaOf, renameSave, type ListedSave } from "@/lib/saves";
import { isCloudEnabled, useUser } from "@/lib/supabase";
import { finishTutorial, isFirstVisit, startTutorial } from "@/lib/tutorial";

/** The prefix of a played game's key among Load's choices. */
const PLAYED = "played:";

/** How long a delete waits for the cloud before the player is told its copy there goes later. */
const CLOUD_DELETE_WAIT_MS = 10_000;

/** The actions that fetch code when first used, each named by its own label: the error dialog's title. */
const FAILED_TITLE = { rename: "home.rename", duplicate: "home.duplicate", export: "home.export", import: "home.import", played: "played.title" } as const;
type SaveAction = keyof typeof FAILED_TITLE;
/** A save action that did not work: its code did not come (`load`), the game has two copies to choose from first (`copies`), or it could not be read or written. */
type Failed = { action: SaveAction; load: boolean; copies?: boolean };

/** The actions of one save behind a "…" button. */
function SaveMenu({ onWarm, onRename, onDuplicate, onExport, onDelete }: { onWarm: () => void; onRename: () => void; onDuplicate: () => void; onExport: () => void; onDelete: () => void }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  const item = (Icon: typeof Pencil, label: string, run: () => void, danger = false) => (
    <button
      type="button"
      role="menuitem"
      onClick={() => {
        setOpen(false);
        run();
      }}
      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-bold transition-colors ${danger ? "text-red-600 hover:bg-red-50" : "text-ink hover:bg-page"}`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
  return (
    <div ref={box} className="relative shrink-0">
      <button type="button" onClick={() => setOpen((v) => !v)} onPointerEnter={onWarm} onFocus={onWarm} aria-expanded={open} aria-haspopup="menu" aria-label={t("home.more")} title={t("home.more")} className={`grid h-[54px] w-[54px] place-items-center rounded-[14px] border bg-surface/60 transition-colors ${open ? "border-ink" : "border-line hover:border-ink"}`}>
        <MoreHorizontal className="h-5 w-5 text-ink" />
      </button>
      {open && (
        <div role="menu" className="absolute left-0 top-full z-20 mt-1.5 w-52 rounded-xl border border-line sheet p-1.5 shadow-lg shadow-shade/10">
          {item(Pencil, t("home.rename"), onRename)}
          {item(Copy, t("home.duplicate"), onDuplicate)}
          {item(Download, t("home.export"), onExport)}
          <div className="my-1 h-px bg-divider" />
          {item(Trash2, t("home.delete"), onDelete, true)}
        </div>
      )}
    </div>
  );
}

/** One item of the app's menu: ▸ and a line in ink mark it when pointed at or chosen, never a painted button. */
function MenuItem({ label, sub, href, onClick, first = false }: { label: string; sub?: ReactNode; href?: string; onClick?: () => void; first?: boolean }) {
  const body = (
    <>
      <span aria-hidden className="text-sm opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        ▸
      </span>
      <span className="underline decoration-transparent decoration-2 underline-offset-[7px] transition-colors group-hover:decoration-ink group-focus-visible:decoration-ink">{label}</span>
      {sub && <small className="col-start-2 mt-1 flex min-w-0 items-center gap-2 text-sm font-medium tracking-normal text-muted">{sub}</small>}
    </>
  );
  const look = `group grid w-full grid-cols-[1.375rem_minmax(0,1fr)] items-baseline py-1.5 text-left font-bold tracking-tight text-ink outline-none md:py-2 ${first ? "text-xl md:text-2xl" : "text-lg md:text-xl"}`;
  return href ? (
    <Link data-menu-item href={href} className={look}>
      {body}
    </Link>
  ) : (
    <button data-menu-item type="button" onClick={onClick} className={look}>
      {body}
    </button>
  );
}

/** A panel open over the menu. */
export type MenuPanel = { kind: "load" } | { kind: "settings"; tab: SettingsTab } | { kind: "help"; tab: HelpTab };
type Panel = MenuPanel;

/**
 * The app's main menu (docs/app-menu-redesign-plan.md; the public site's main page is SiteHome). Formerly the lobby: the last game to
 * pick up, the dates to start from, each on its scene painted in oil with the
 * world of that day behind "More", and every saved game — searched, sorted,
 * filtered by date, renamed, copied, downloaded, deleted, or brought in from a
 * file. The played games the site ships (lib/played.ts) sit quietly below the
 * player's own games, each opening as a copy among them. Now the menu over the owner's paintings (MenuReel): Continue,
 * New game – the present date choice on its own screen (#dates) –, Load – the games as a list with a preview –,
 * the tutorial, the help and the settings as panels over the menu, and Quit in the desktop app. `open`: the panel the
 * address opens (/settings, the help pages), its prose pages' words in `help`.
 */
export default function LobbyClient({ open, help = {} }: { open?: Panel; help?: HelpContents }) {
  const { t, text, locale } = useI18n();
  // Links stay in the language of the address: /ru's dates are /ru/new/….
  const localized = useLocalePath();
  const { user, ready } = useUser();
  const [saves, setSaves] = useState<ListedSave[] | null>(null);
  const [toDelete, setToDelete] = useState<ListedSave | null>(null);
  const [toRename, setToRename] = useState<{ save: ListedSave; name: string } | null>(null);
  const [importError, setImportError] = useState<"notSave" | "tampered" | null>(null);
  // A save action that did not work, said in a dialog rather than left to do nothing.
  const [failed, setFailed] = useState<Failed | null>(null);
  // A game deleted here whose cloud copy waits for the connection (lib/saves.ts, pending deletes).
  const [deleteLater, setDeleteLater] = useState(false);
  // A delete under way on this device (a moment: the cloud's part goes on after the dialog has closed).
  const [deleting, setDeleting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [query, setQuery] = useState("");
  // Where the listed games are kept: this computer or the cloud.
  const [where, setWhere] = useState<"local" | "cloud">("local");
  const [panel, setPanel] = useState<Panel | null>(open ?? null);
  // The present date choice, on its own screen behind New game (and #dates, where a game sends its player).
  const [screen, setScreen] = useState<"menu" | "dates">("menu");
  // The game chosen in Load (a save's id, or PLAYED and a played game's file), and its last news once read.
  const [chosen, setChosen] = useState<string | null>(null);
  const [news, setNews] = useState<{ id: string; text: string } | null>(null);
  const menu = useRef<HTMLUListElement>(null);
  const windowScroll = useRef<HTMLDivElement>(null);
  // The start chosen on each date's card (the date's own day until another is picked), and the story open behind "More".
  const [starts, setStarts] = useState<Partial<Record<ScenarioId, StartVariant | null>>>({});
  const startOf = (id: ScenarioId) => starts[id] ?? null;
  const [story, setStory] = useState<{ id: ScenarioId; start: StartVariant | null } | null>(null);
  // The story's title and day come with the page (engine/scenarios/catalogue.ts); its words with its date, fetched as it
  // opens (engine/scenarios/dates.browser.ts).
  const storyCard = story ? dateCard(story.id, story.start) : null;
  const [storyIn, setStoryIn] = useState<ScenarioId | null>(null);
  useEffect(() => {
    if (!story) return;
    let alive = true;
    loadScenario(story.id).then(
      () => alive && setStoryIn(story.id),
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [story]);
  const storyScenario = story && storyIn === story.id ? getScenario(story.id, story.start) : null;
  const fileInput = useRef<HTMLInputElement>(null);
  const router = useRouter();
  // The played games open as copies among the player's own; code that did not come is the failed-action dialog's.
  const played = usePlayedGame({ copy: true, onCodeMissing: () => setFailed({ action: "played", load: true }) });

  const refresh = () => listSaves().then(setSaves, () => setSaves([]));

  // A player's first visit asks whether to take the tutorial (lib/tutorial.ts) – nothing opens by itself (owner,
  // 1 December): taking it sets it up and goes into it, playing at once puts it behind the player, who finds it in the
  // menu still. If it cannot be set up, the page stays and asks on the next visit.
  const [offer, setOffer] = useState(false);
  const [launching, setLaunching] = useState(false);
  useEffect(() => {
    let alive = true;
    isFirstVisit().then(
      (first) => alive && first && setOffer(true),
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, []);
  const takeTutorial = () => {
    setOffer(false);
    setLaunching(true);
    startTutorial().then(
      (id) => {
        gaEvent("tutorial_start", { via: "first_visit" });
        router.replace(`/play/${id}`);
      },
      () => setLaunching(false),
    );
  };
  const playAtOnce = () => {
    setOffer(false);
    finishTutorial();
  };

  // The save's checks, which opening, renaming, copying and bringing in a game read, and the exports' code a download
  // needs, come when the control that needs them is pointed at, touched or focused – a game's menu, "Load from file", a
  // played game – so the first click does not wait for them and a visit that only looks or plays on fetches neither.
  // The page is drawn with the first part of the strings alone; the game, and a save's export, wait for the whole language
  // (i18n/pageStrings.ts), which played.warm fetches too.
  const warmPlayed = played.warm;
  const warmSaves = () => {
    warmPlayed();
    void import("@/lib/exports").catch(() => undefined);
  };

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    listSaves().then((list) => alive && setSaves(list), () => alive && setSaves([]));
    return () => {
      alive = false;
    };
  }, [ready, user]);

  // A player with a game here is likely to go on with it: the rest of the language comes in idle time, before the click.
  const hasSaves = Boolean(saves?.length);
  useEffect(() => {
    if (!hasSaves) return;
    return whenIdle(() => void loadMessages(locale, true).catch(() => undefined));
  }, [hasSaves, locale]);

  /** What a save is called: the player's name for it, or its country and year. */
  const nameOf = (s: Omit<ListedSave, "sources" | "seen">) => s.title || `${text(s.playerName)} · ${yearOf(s.date)}`;
  // The version that wrote a save; an older one, or a cloud copy newer than this device's, says it is not known.
  const versionOf = (s: ListedSave, unknown: "home.versionUnknown" | "menu.load.versionUnknown") => (s.version ? (unknown === "home.versionUnknown" ? t("home.version", { v: s.version }) : s.version) : t(unknown));

  /** A save downloaded from the chronicle (here or on a friend's machine) goes back in as is – beside the game, as its copy, when the player has that game still. */
  const importSave = async (file: File | undefined) => {
    if (!file) return;
    setImportError(null);
    // The save's checks (engine/schema.ts) come when a file is brought in, not with the page; when they cannot be
    // fetched, the player is told so, not that the file is not a save.
    const schema = await import("@/engine/schema").catch(() => null);
    if (!schema) {
      setFailed({ action: "import", load: true });
      return;
    }
    try {
      // A sealed file opens only as it was exported; a plain one only from before sealed files.
      const opened = await openSaveWithLog(await file.text());
      const state = schema.parseGameState(opened.state);
      if (!state) throw new SaveFileError("notSave");
      const imported = await importGame(state, t("home.copyOf", { name: nameOf(metaOf(state)) }));
      // The turns' logs the file carries come in with the game (lib/turnLogs.ts); a file from before the log brings none.
      if (opened.log) await Promise.all(opened.log.map((log) => keepTurnLog(imported.id, log)));
      router.push(`/play/${imported.id}`);
    } catch (error) {
      setImportError(error instanceof SaveFileError ? error.reason : "notSave");
    }
  };

  const playedError = played.failed && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{t("played.failed")}</p>;

  /**
   * Runs a save action on one of the player's games; true when it was done. Its code comes first, so a download that
   * fails (the network dropped, or the site was updated under an open tab) is told apart from the action's own
   * failure: a game listed but not read (only in the cloud, with no connection) or not written (no room left).
   */
  const attempt = async (action: SaveAction, run: () => Promise<boolean>, id?: string) => {
    try {
      // lib/exports.ts (with the map's province labels and the chronicle's changes) comes when a save is taken out, with
      // the whole language its strings are in (the page has only the first part, i18n/pageStrings.ts).
      await Promise.all([import("@/engine/schema"), action === "export" ? Promise.all([import("@/lib/exports"), loadMessages(locale, true)]) : null]);
    } catch {
      setFailed({ action, load: true });
      return false;
    }
    const done = await run().catch(() => false);
    if (!done) setFailed({ action, load: false, copies: id !== undefined && hasTwoCopies(id) });
    return done;
  };

  const exportSave = async (save: ListedSave) => {
    const state = await listedGame(save.id);
    if (!state) return false;
    const slug = (save.title ?? `${state.scenarioId}-${state.player}`).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
    const [{ downloadFile }, sealed] = await Promise.all([import("@/lib/exports"), readTurnLogs(state.id).then((log) => sealSave(state, log))]);
    downloadFile(saveFileName(slug, state.turn, state.appVersion), sealed, "application/octet-stream");
    return true;
  };

  const confirmDelete = async () => {
    if (!toDelete || deleting) return;
    const { id, seen } = toDelete;
    setDeleting(true);
    const { cloud } = await deleteSave(id, seen);
    void dropTurnLogs(id);
    setDeleting(false);
    setSaves((list) => list?.filter((s) => s.id !== id) ?? null);
    setToDelete((open) => (open?.id === id ? null : open));
    // Gone from this device and the list. Its cloud copy: the player hears of it only when the cloud has not taken the
    // delete within a few seconds (it keeps it waiting, and tries again, either way).
    const taken = await Promise.race([cloud, new Promise<boolean>((resolve) => setTimeout(() => resolve(false), CLOUD_DELETE_WAIT_MS))]);
    if (!taken) setDeleteLater(true);
  };

  const confirmRename = async () => {
    if (!toRename) return;
    // A rename that fails keeps its dialog, with the name typed in it, under the error.
    if (!(await attempt("rename", async () => (await renameSave(toRename.save.id, toRename.name)) !== null, toRename.save.id))) return;
    setToRename(null);
    await refresh();
  };

  const shown = useMemo(() => {
    if (!saves) return null;
    const q = query.trim().toLowerCase();
    const list = saves.filter(
      (s) => s.sources.includes(where) && (!q || [s.title ?? "", text(s.playerName), s.scenarioId, s.player].some((v) => v.toLowerCase().includes(q))),
    );
    return [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [saves, query, where, text]);

  const last = saves && saves.length ? [...saves].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0] : null;
  const chosenPlayed = chosen?.startsWith(PLAYED) ? (PLAYED_GAMES.find((g) => PLAYED + g.file === chosen) ?? null) : null;
  const current = chosenPlayed ? null : (shown?.find((s) => s.id === chosen) ?? shown?.[0] ?? null);
  // With none of the player's own games here, the banner shows the first played game.
  const featPlayed = chosenPlayed ?? (!current && shown !== null && where === "local" ? (PLAYED_GAMES[0] ?? null) : null);
  const cloud = isCloudEnabled();
  const cloudFull = (saves ?? []).filter((s) => s.sources.includes("cloud")).length >= CLOUD_GAMES;

  // The first paragraph of the chosen game's last news, read when Load shows it.
  const loading = panel?.kind === "load";
  const currentId = current?.id;
  useEffect(() => {
    if (!loading || !currentId) return;
    let alive = true;
    loadSave(currentId).then(
      (state) => alive && setNews({ id: currentId, text: state?.chronicle.at(-1)?.narrative.split(/\n+/).find((p) => p.trim())?.trim() ?? "" }),
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [loading, currentId]);

  // #dates opens the date choice (a game's "New game" sends its player there); Back in the window returns to the menu.
  useEffect(() => {
    const read = () => setScreen(window.location.hash === "#dates" ? "dates" : "menu");
    read();
    window.addEventListener("popstate", read);
    window.addEventListener("hashchange", read);
    return () => {
      window.removeEventListener("popstate", read);
      window.removeEventListener("hashchange", read);
    };
  }, []);
  const openDates = () => {
    window.history.pushState(null, "", "#dates");
    setScreen("dates");
    window.scrollTo(0, 0);
  };
  const backToMenu = () => {
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    setScreen("menu");
  };

  // A panel opened from the menu is a step in the window's history, so Back closes it as Escape and ✕ do.
  const pushed = useRef(false);
  const openPanel = (next: Panel) => {
    if (!panel && !pushed.current) {
      window.history.pushState(null, "", window.location.href);
      pushed.current = true;
    }
    setPanel(next);
  };
  useEffect(() => {
    const back = () => {
      if (!pushed.current) return;
      pushed.current = false;
      setPanel(null);
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  const closePanel = () => {
    // Its own step goes back out of the history (the popstate above closes it).
    if (pushed.current) return window.history.back();
    setPanel(null);
    // A panel the address opened (/settings, a help page) closes back to the menu's own address, in place, without
    // loading the menu again (Next keeps its router in step with the window's history).
    if (open) window.history.replaceState(null, "", localized("/"));
  };

  // An arrow with nothing focused steps into the menu.
  const onMenu = screen === "menu" && panel === null;
  useEffect(() => {
    if (!onMenu) return;
    const step = (e: globalThis.KeyboardEvent) => {
      if ((e.key !== "ArrowDown" && e.key !== "ArrowUp") || (document.activeElement && document.activeElement !== document.body)) return;
      e.preventDefault();
      const items = menu.current?.querySelectorAll<HTMLElement>("[data-menu-item]");
      items?.[e.key === "ArrowDown" ? 0 : items.length - 1]?.focus();
    };
    window.addEventListener("keydown", step);
    return () => window.removeEventListener("keydown", step);
  }, [onMenu]);

  // The arrows move through the menu's items; Enter opens one.
  const moveInMenu = (e: KeyEvent) => {
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const items = [...(menu.current?.querySelectorAll<HTMLElement>("[data-menu-item]") ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    items[(at + step + items.length) % items.length]?.focus();
  };

  const tutorialHref = localized(newGamePath(TUTORIAL_START.scenario, TUTORIAL_START.variant));
  const lastNews = current && news?.id === current.id ? news.text || t("menu.load.noNews") : null;
  // When the game was last played (a day of the player's own calendar), and how many days of its history have passed.
  const playedOn = (iso: string) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
  const daysText = (n: number) => t(`menu.load.days.${new Intl.PluralRules(locale).select(n)}` as MessageKey, { n: n.toLocaleString(locale) });
  const gameDays = (save: ListedSave) => daysText(Math.max(0, daysBetween(dateCard(save.scenarioId, save.variant).startDate, save.date)));

  // The window open over the menu, and the switch between them in its top bar.
  const windowOf: LibraryWindow = panel?.kind ?? "load";
  const switchWindow = (next: LibraryWindow) => {
    setPanel(next === "load" ? { kind: "load" } : next === "settings" ? { kind: "settings", tab: "gm" } : { kind: "help", tab: "/how-to-play" });
    windowScroll.current?.scrollTo({ top: 0 });
  };
  // New game from Load: the window's step in the history becomes the date choice's, so Back returns to the menu.
  const newGameFromLoad = () => {
    setPanel(null);
    if (pushed.current) {
      pushed.current = false;
      window.history.replaceState(null, "", "#dates");
      setScreen("dates");
      window.scrollTo(0, 0);
      return;
    }
    if (open) window.history.replaceState(null, "", localized("/"));
    openDates();
  };
  // A poster chosen further down brings its banner back into view.
  const choose = (id: string) => {
    setChosen(id);
    windowScroll.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  // The banner's game: one of the player's own, or a played game the site ships (opened as a copy).
  const feat = current
    ? {
        key: current.id,
        scenario: current.scenarioId,
        flag: <Flag tag={current.player} scenario={current.scenarioId} size="md" />,
        country: text(current.playerName),
        date: formatDate(current.date, locale),
        title: nameOf(current),
        last: playedOn(current.updatedAt),
        days: gameDays(current),
        turn: current.turn,
        // The player's own save says which version wrote it; the played games the site ships do not.
        version: versionOf(current, "menu.load.versionUnknown"),
        news: lastNews,
      }
    : featPlayed
      ? {
          key: PLAYED + featPlayed.file,
          scenario: featPlayed.scenarioId,
          flag: <Flag tag={featPlayed.player} scenario={featPlayed.scenarioId} color={featPlayed.color} size="md" />,
          country: played.name(featPlayed),
          date: formatDate(featPlayed.to, locale),
          title: `${played.name(featPlayed)} · ${yearOf(featPlayed.from)}`,
          last: t("menu.load.ready"),
          days: daysText(Math.max(0, daysBetween(featPlayed.from, featPlayed.to))),
          turn: featPlayed.turn,
          version: null,
          news: t(featPlayed.line),
        }
      : null;
  const playLook =
    "inline-flex items-center justify-center gap-2.5 rounded-[14px] bg-ink px-10 py-4 text-[15px] font-black text-on-ink transition-opacity hover:opacity-90 disabled:opacity-60";
  const playedFlag = (game: PlayedGame) => <Flag tag={game.player} scenario={game.scenarioId} color={game.color} size="lg" />;

  // Load: the chosen game's banner on its date's cover, then the shelves of the player's games and the played ones.
  const loadWindow = (
    <>
      {/* Above the shelves that follow (z-10): a game's "…" menu opens down over the first row of posters. */}
      <section className="relative isolate z-10 flex flex-col md:min-h-[min(70vh,640px)]">
        {/* Not clipped: a clip on a fractional pixel lets the cover bleed through its edge as a line over the shelves. */}
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[260px] md:bottom-0 md:h-auto">
          {feat && (where === "local" || user) && (
            <Image key={feat.scenario} src={coverOf(feat.scenario, "full")} alt="" fill unoptimized sizes="100vw" className="object-cover object-[60%_40%] animate-in fade-in duration-700" />
          )}
          <div className={`absolute inset-0 ${VEIL_CLASS}`} style={VEIL} />
          {/* The cover's last row of pixels, softened by its edge, under the page colour. */}
          <div className="absolute inset-x-0 -bottom-px h-1 bg-page" />
        </div>
        {/* What the cover shows, at the banner's foot on the right, where the veil leaves the painting clear; its hint tells the date's story. Only where the window is wide enough to keep it off the text. */}
        {feat && (where === "local" || user) && (
          <p className={`${GUTTER} pointer-events-none absolute inset-x-0 bottom-[26px] hidden justify-end xl:flex`}>
            <span className="pointer-events-auto max-w-xs text-right text-sm font-bold leading-snug text-white drop-shadow">
              <PaintingCaption id={COVERS[feat.scenario]} />
            </span>
          </p>
        )}
        <div className={`${GUTTER} flex flex-wrap justify-end gap-2.5 pt-1`}>
          {where === "local" && saves !== null && saves.length > 0 && (
            <label className="relative flex w-full items-center md:w-[260px]">
              <Search className="pointer-events-none absolute left-3.5 z-10 h-4 w-4 text-muted" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("home.search")}
                aria-label={t("home.search")}
                className="w-full rounded-full border border-line bg-surface/80 py-2.5 pr-4 pl-10 text-sm font-medium text-ink outline-none backdrop-blur-sm placeholder:text-muted focus:border-ink"
              />
            </label>
          )}
          {cloud && <WhereSwitch where={where} onWhere={setWhere} />}
        </div>
        {where === "cloud" && !user ? (
          // The cloud without a sign-in: what it would hold, and the way in (the settings' Data tab signs in).
          <div className={`${GUTTER} grid justify-items-start gap-3 pt-[60px] pb-[120px]`}>
            <h1 className="text-[34px] font-black leading-none tracking-[-0.04em] text-ink">{t("menu.load.cloudOff")}</h1>
            <p className="text-base font-medium text-muted">{t("menu.load.cloudOffHint")}</p>
            <button
              type="button"
              onClick={() => setPanel({ kind: "settings", tab: "data" })}
              className="mt-1 inline-flex items-center gap-2 rounded-xl border border-line px-5 py-2.5 text-sm font-bold text-ink transition-colors hover:border-ink"
            >
              <LogIn className="h-4 w-4" />
              {t("menu.load.signIn")}
            </button>
          </div>
        ) : feat ? (
          <div aria-live="polite" className={`${GUTTER} mt-auto grid max-w-[820px] gap-[18px] pt-[120px] pb-[26px] md:pt-10`}>
            <span className="inline-flex items-center gap-2 justify-self-start rounded-full border border-line bg-surface/70 py-1.5 pr-3 pl-[7px] text-[11px] font-black uppercase tracking-[0.14em] text-muted backdrop-blur-sm">
              {feat.flag}
              <span>
                <b className="text-ink">{feat.country}</b> · {feat.date}
              </span>
            </span>
            <h1 className="max-w-[13ch] text-[42px] font-black leading-[0.92] tracking-[-0.06em] text-balance text-ink md:text-[clamp(46px,6.6vw,100px)]">{feat.title}</h1>
            <dl className={`grid ${feat.version ? "grid-cols-2" : "grid-cols-3"} gap-3 md:flex md:flex-wrap md:gap-x-0 md:gap-y-2.5`}>
              {[
                [t("menu.load.lastPlayed"), feat.last],
                [t("menu.load.inGame"), feat.days],
                [t("menu.load.turn"), String(feat.turn)],
                ...(feat.version ? [[t("menu.load.version"), feat.version]] : []),
              ].map(([label, value]) => (
                <div key={label} className="min-w-0 md:mr-7 md:border-r md:border-line md:pr-7 md:last:mr-0 md:last:border-r-0 md:last:pr-0">
                  <dt className={ui.label}>{label}</dt>
                  <dd className="mt-1.5 text-[17px] font-black leading-none tracking-[-0.035em] text-ink tabular-nums md:text-2xl">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="grid max-w-[64ch] gap-2">
              <span className={ui.label}>{t("menu.load.news")}</span>
              <p className={`line-clamp-5 text-base font-medium leading-relaxed md:text-[17px] ${feat.news && feat.news !== t("menu.load.noNews") ? "text-ink" : "text-muted"}`}>{feat.news ?? "…"}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {current ? (
                <Link href={`/play/${current.id}`} className={playLook}>
                  <Play className="h-4 w-4 fill-current" />
                  {t("home.play")}
                </Link>
              ) : (
                featPlayed && (
                  <button type="button" onClick={() => void played.open(featPlayed)} onPointerEnter={warmPlayed} onFocus={warmPlayed} disabled={played.opening !== null} className={playLook}>
                    {played.opening === featPlayed.file ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4 fill-current" />}
                    {t("home.play")}
                  </button>
                )
              )}
              {current && (
                <SaveMenu
                  onWarm={warmSaves}
                  onRename={() => setToRename({ save: current, name: current.title ?? "" })}
                  onDuplicate={() =>
                    void attempt("duplicate", async () => {
                      const copy = await duplicateSave(current.id, t("home.copyOf", { name: nameOf(current) }));
                      await refresh();
                      return copy !== null;
                    }, current.id)
                  }
                  onExport={() => void attempt("export", () => exportSave(current), current.id)}
                  onDelete={() => setToDelete(current)}
                />
              )}
              <span className="inline-flex w-full items-center gap-2 text-[13px] font-medium text-muted md:ml-2.5 md:w-auto">
                <span className={`h-2 w-2 shrink-0 rounded-full ${current ? "bg-emerald-500" : "bg-muted"}`} />
                {current ? current.sources.map((place) => t(place === "local" ? "home.local" : "home.cloud")).join(" · ") : t("menu.load.copyNote")}
              </span>
            </div>
            {playedError}
          </div>
        ) : shown === null ? (
          <div className={`${GUTTER} pt-[120px] pb-[26px] md:pt-24`}>
            <div className="h-24 max-w-[520px] animate-pulse rounded-2xl bg-divider/60" />
          </div>
        ) : (
          <p className={`${GUTTER} pt-[60px] pb-[26px] text-base font-medium text-muted`}>{t("menu.load.cloudEmpty")}</p>
        )}
      </section>

      {(where === "local" || user) && (
        <>
          {importError && (
            <p className={`${GUTTER} pt-4`}>
              <span className="block rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{t(importError === "tampered" ? "home.importTampered" : "home.importFailed")}</span>
            </p>
          )}
          {where === "cloud" && cloudFull && <p className={`${GUTTER} max-w-[820px] pt-4 text-sm font-medium text-muted`}>{t("menu.load.cloudFull", { n: CLOUD_GAMES })}</p>}
          <Shelf title={t("menu.load.mine")} note={shown?.length ? shown.length : undefined} className={where === "cloud" ? "pb-[100px]" : ""}>
            {shown === null ? (
              <div className="aspect-[16/10] w-[240px] shrink-0 animate-pulse rounded-2xl bg-divider/60 md:w-[300px]" />
            ) : (
              shown.map((save) => (
                <Poster
                  key={save.id}
                  cover={coverOf(save.scenarioId)}
                  flag={<Flag tag={save.player} scenario={save.scenarioId} size="lg" />}
                  year={yearOf(save.date)}
                  name={nameOf(save)}
                  sub={`${formatDate(save.date, locale)} · ${t("home.turn", { n: save.turn })}`}
                  note={versionOf(save, "home.versionUnknown")}
                  on={feat?.key === save.id}
                  onChoose={() => choose(save.id)}
                  onOpen={() => router.push(`/play/${save.id}`)}
                />
              ))
            )}
            {query.trim() && shown?.length === 0 && <p className="shrink-0 self-center px-3 text-sm font-medium text-muted">{t("home.nothingFound")}</p>}
            <AddTile mark="＋" title={t("menu.newGame")} hint={t("menu.load.newHint")} onClick={newGameFromLoad} />
            <AddTile mark="⤓" title={t("home.import")} hint={t("menu.load.importHint")} onClick={() => fileInput.current?.click()} onWarm={warmPlayed} />
          </Shelf>
          {where === "local" && (
            <Shelf title={t("played.examples")} note={t("menu.load.playedHint")} className="pb-[100px]">
              {PLAYED_GAMES.map((game) => (
                <Poster
                  key={game.file}
                  small
                  cover={coverOf(game.scenarioId)}
                  flag={playedFlag(game)}
                  year={yearOf(game.from)}
                  name={played.name(game)}
                  sub={`${formatDate(game.to, locale)} · ${t("home.turn", { n: game.turn })}`}
                  on={feat?.key === PLAYED + game.file}
                  busy={played.opening === game.file}
                  onChoose={() => choose(PLAYED + game.file)}
                  onOpen={() => void played.open(game)}
                  onWarm={warmPlayed}
                />
              ))}
            </Shelf>
          )}
        </>
      )}
      <input
        ref={fileInput}
        type="file"
        accept={`${SAVE_EXTENSION},application/json,.json`}
        className="hidden"
        onChange={(e) => {
          void importSave(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </>
  );

  return (
    <div className="relative isolate">
      {launching && <TutorialPreparing />}
      {screen === "dates" ? (
        // New game: the present date choice, unchanged, with Back to the menu.
        <div className="min-h-screen">
          <AppHeader
            onBack={backToMenu}
            title={
              <span className="flex items-center gap-2">
                <Image src="/brand/emblem.webp" alt="" width={28} height={28} unoptimized className="h-7 w-7 shrink-0" />
                {t("menu.newGame")}
              </span>
            }
          />
          <main className="mx-auto max-w-6xl px-4 pt-8 pb-16 md:pt-10">
        <section id="dates" className="scroll-mt-20">
          <h2 className={`${ui.label} mb-1`}>{t("home.chooseDate")}</h2>
          <p className="mb-4 text-sm text-muted font-medium">{t("home.chooseDateHint")}</p>
          {/* Twelve dates: three rows of four on a wide screen. */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SCENARIO_ORDER.map((id, i) => {
              const start = startOf(id);
              const s = dateCard(id, start);
              const href = localized(newGamePath(id, start));
              return (
                <div
                  key={id}
                  className="group flex flex-col overflow-hidden rounded-[28px] border border-line sheet shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-accent/20 hover:shadow-xl hover:shadow-shade/5 animate-in fade-in slide-in-from-bottom-3"
                  style={{ animationDelay: `${i * 70}ms`, animationFillMode: "both" }}
                >
                  {/* The date over its cover (lib/covers.ts); the scrim keeps the year readable. The whole cover is the link, the start pills sit above it. */}
                  <div className="relative overflow-hidden bg-night px-5 pt-6 pb-5 text-white">
                    <Image
                      src={coverOf(id)}
                      alt=""
                      fill
                      unoptimized
                      sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-linear-to-br from-night/85 via-night/50 to-night/15" />
                    <Link href={href} aria-label={`${text(s.title)} · ${formatDate(s.startDate, locale)}`} className="absolute inset-0 z-10" />
                    <div className="pointer-events-none relative z-20">
                      <div className="text-6xl font-black tracking-tighter leading-none tabular-nums">{yearOf(s.startDate)}</div>
                      <StartPills id={id} value={start} onChange={(v) => setStarts((all) => ({ ...all, [id]: v }))} className="pointer-events-auto mt-3" />
                      <div className="mt-4 flex gap-1.5">
                        {s.featured.map(([tag, color]) => (
                          <Flag key={tag} tag={tag} scenario={id} color={color || undefined} size="md" className="border-white/20" />
                        ))}
                      </div>
                    </div>
                    <ArrowRight className="pointer-events-none absolute right-5 top-6 z-20 h-5 w-5 text-white/60 transition-all group-hover:translate-x-1 group-hover:text-white" />
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-5">
                    <h3 className="text-lg font-black leading-tight text-ink">
                      <Link href={href} className="transition-colors hover:text-accent">
                        {text(s.title)}
                      </Link>
                    </h3>
                    <p key={start ?? "day"} className="text-sm font-medium text-muted animate-in fade-in duration-300">
                      {text(s.tagline)}
                    </p>
                    <button type="button" onClick={() => setStory({ id, start })} className={`${ui.secondary} mt-auto self-start px-3 py-1.5 text-xs`}>
                      <BookOpen className="h-3.5 w-3.5" />
                      {t("home.story")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {/* The author's support page, once, under the dates: a card to be seen (the owner's word, 16 Nov 2026); in the app its cross hides it for the session. */}
          <SupportBanner place="home" dismissible className="mt-6" />
        </section>
          </main>
        </div>
      ) : (
        <div className="flex min-h-dvh flex-col px-6 pt-10 pb-5 md:px-14 md:pt-16 md:pb-8">
          <div>
            <div className="flex items-center gap-3">
              <Image src="/brand/emblem.webp" alt="" width={44} height={44} unoptimized preload className="h-10 w-10 shrink-0 md:h-12 md:w-12" />
              <h1 className="text-3xl font-black uppercase leading-none tracking-tighter text-ink md:text-5xl">{APP_NAME}</h1>
            </div>
            <p className="mt-2 text-sm font-medium text-muted md:mt-3">
              {t("app.stage")} {APP_VERSION}
            </p>
          </div>

          <nav aria-label={t("menu.title")} className="mt-10 w-full md:mt-14 md:max-w-md">
            <ul ref={menu} onKeyDown={moveInMenu} className="grid">
              {last && (
                <li>
                  <MenuItem
                    first
                    href={`/play/${last.id}`}
                    label={t("home.continue")}
                    sub={
                      <>
                        <Flag tag={last.player} scenario={last.scenarioId} size="sm" />
                        <span className="truncate">
                          {nameOf(last)} · {formatAt(last.date, last.hour, locale)} · {t("home.turn", { n: last.turn })}
                        </span>
                      </>
                    }
                  />
                </li>
              )}
              <li>
                <MenuItem first={!last} label={t("menu.newGame")} onClick={openDates} />
              </li>
              <li>
                <MenuItem label={t("menu.load")} onClick={() => openPanel({ kind: "load" })} />
              </li>
              <li>
                <MenuItem label={t("menu.tutorial")} href={tutorialHref} />
              </li>
              <li>
                <MenuItem label={t("menu.howToPlay")} onClick={() => openPanel({ kind: "help", tab: "/how-to-play" })} />
              </li>
              <li>
                <MenuItem label={t("menu.settings")} onClick={() => openPanel({ kind: "settings", tab: "gm" })} />
              </li>
              <QuitButton
                item={(ask) => (
                  <li>
                    <MenuItem label={t("menu.quit")} onClick={ask} />
                  </li>
                )}
              />
            </ul>
          </nav>

          {/* The corners: the game master's state and the author's page on the left, the painting's caption on the right. */}
          <div className="mt-auto flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pt-10">
            <div className="flex flex-wrap items-center gap-2">
              <AiStatusChip />
              <SupportLink place="home" />
            </div>
            <MenuReel held={panel !== null} />
          </div>
          {/* The desktop app's update – downloading, ready to restart, what's new – which the header shows elsewhere; the menu has no header. */}
          <UpdateToast />
        </div>
      )}

      {/* The windows over the menu – Load, Settings, How to play – in the Library look: one top bar with the windows as tabs. */}
      <Dialog
        open={panel !== null}
        onClose={closePanel}
        panel
        title={t(windowOf === "load" ? "menu.load" : windowOf === "settings" ? "menu.settings" : "menu.howToPlay")}
        bar={<LibraryBar current={windowOf} onWindow={switchWindow} />}
      >
        <div
          ref={windowScroll}
          data-window-scroll
          className={`h-full overflow-y-auto overscroll-contain transition-colors ${dragging ? "bg-divider/50" : ""}`}
          onDragOver={(e) => {
            if (panel?.kind !== "load" || !e.dataTransfer.types.includes("Files")) return;
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false);
          }}
          onDrop={(e) => {
            if (panel?.kind !== "load") return;
            e.preventDefault();
            setDragging(false);
            void importSave(e.dataTransfer.files?.[0]);
          }}
        >
          {panel?.kind === "load" ? (
            loadWindow
          ) : panel?.kind === "settings" ? (
            <SettingsWindow tab={panel.tab} onTab={(tab) => setPanel({ kind: "settings", tab })} />
          ) : panel?.kind === "help" ? (
            <HelpWindow tab={panel.tab} onTab={(tab) => setPanel({ kind: "help", tab })} contents={help} tutorialHref={tutorialHref} />
          ) : null}
        </div>
      </Dialog>

      <Dialog
        open={story !== null}
        onClose={() => setStory(null)}
        wide
        title={storyCard ? text(storyCard.title) : ""}
        footer={
          story && (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Link href={localized(newGamePath(story.id, story.start))} className={`${ui.primary} px-4 py-2.5 text-sm`}>
                {t(storyCard?.player ? "tutorial.begin" : "home.story.choose")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )
        }
      >
        {story && storyCard && (
          <>
            <div className="relative overflow-hidden rounded-2xl bg-night text-white">
              <Image src={coverOf(story.id)} alt="" width={720} height={405} unoptimized className="h-auto w-full" />
              <div className="absolute inset-0 bg-linear-to-t from-night/80 via-night/10 to-transparent" />
              <div className="absolute bottom-4 left-5">
                <div className="text-4xl font-black tracking-tighter leading-none tabular-nums">{yearOf(storyCard.startDate)}</div>
                {startsOf(story.id).length > 1 ? (
                  // The story of the start chosen on the card, and the other a click away; the card follows the choice.
                  <StartPills
                    id={story.id}
                    value={story.start}
                    onChange={(v) => {
                      setStory({ id: story.id, start: v });
                      setStarts((all) => ({ ...all, [story.id]: v }));
                    }}
                    className="mt-2.5"
                  />
                ) : (
                  <div className="mt-1.5 text-xs font-bold uppercase tracking-widest text-white/75">{formatDate(storyCard.startDate, locale)}</div>
                )}
              </div>
            </div>
            <div key={story.start ?? "day"} className="mt-4 grid gap-3 text-sm font-medium leading-relaxed text-ink animate-in fade-in duration-300">
              {(storyScenario ? text(storyScenario.story) : "")
                .split(/\n\s*\n/)
                .map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
            </div>
          </>
        )}
      </Dialog>

      <Dialog
        open={toDelete !== null}
        onClose={() => {
          if (!deleting) setToDelete(null);
        }}
        title={t("home.delete")}
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" disabled={deleting} onClick={() => setToDelete(null)} className={`${ui.secondary} px-4 py-2.5 text-sm`}>
              {t("home.cancel")}
            </button>
            <button type="button" disabled={deleting} onClick={confirmDelete} className={`${ui.primary} inline-flex items-center gap-2 px-4 py-2.5 text-sm`}>
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("home.delete")}
            </button>
          </div>
        }
      >
        <p className="text-sm font-medium text-ink">{t("home.deleteConfirm")}</p>
        {toDelete && (
          <p className="mt-2 text-sm text-muted">
            {nameOf(toDelete)} · {formatDate(toDelete.date, locale)}
          </p>
        )}
      </Dialog>

      <Dialog
        open={toRename !== null}
        onClose={() => setToRename(null)}
        title={t("home.rename")}
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setToRename(null)} className={`${ui.secondary} px-4 py-2.5 text-sm`}>
              {t("home.cancel")}
            </button>
            <button type="button" onClick={confirmRename} className={`${ui.primary} px-4 py-2.5 text-sm`}>
              {t("home.save")}
            </button>
          </div>
        }
      >
        {toRename && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void confirmRename();
            }}
          >
            <input
              autoFocus
              value={toRename.name}
              maxLength={120}
              onChange={(e) => setToRename({ ...toRename, name: e.target.value })}
              placeholder={`${text(toRename.save.playerName)} · ${yearOf(toRename.save.date)}`}
              className={ui.input}
            />
            <p className="mt-2 text-xs font-medium text-muted">{t("home.renameHint")}</p>
          </form>
        )}
      </Dialog>

      <Dialog
        open={failed !== null}
        onClose={() => setFailed(null)}
        title={failed ? t(FAILED_TITLE[failed.action]) : ""}
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFailed(null)} className={`${ui.secondary} px-4 py-2.5 text-sm`}>
              {t("common.close")}
            </button>
            {/* Code that did not come comes with a reload; a game not read or written is tried again from the list. */}
            {failed?.load && (
              <button type="button" onClick={() => window.location.reload()} className={`${ui.primary} px-4 py-2.5 text-sm`}>
                {t("home.reload")}
              </button>
            )}
          </div>
        }
      >
        <p className="text-sm font-medium text-ink">{t(failed?.copies ? "home.twoCopies" : failed && !failed.load ? "home.actionFailed" : "home.loadFailed")}</p>
      </Dialog>

      <Dialog
        open={deleteLater}
        onClose={() => setDeleteLater(false)}
        title={t("home.delete")}
        footer={
          <div className="flex justify-end">
            <button type="button" onClick={() => setDeleteLater(false)} className={`${ui.secondary} px-4 py-2.5 text-sm`}>
              {t("common.close")}
            </button>
          </div>
        }
      >
        <p className="text-sm font-medium text-ink">{t("home.deleteLater")}</p>
      </Dialog>

      {/* Closed without a choice, it counts as playing at once: asked once, never again. */}
      <Dialog
        open={offer}
        onClose={playAtOnce}
        title={t("tutorial.offer.title")}
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={playAtOnce} className={`${ui.secondary} px-4 py-2.5 text-sm`}>
              {t("tutorial.offer.play")}
            </button>
            <button type="button" onClick={takeTutorial} className={`${ui.primary} px-4 py-2.5 text-sm`}>
              {t("tutorial.offer.take")}
            </button>
          </div>
        }
      >
        <p className="text-sm font-medium text-ink">{t("tutorial.offer.body")}</p>
      </Dialog>
    </div>
  );
}
