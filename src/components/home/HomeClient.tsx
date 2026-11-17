"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Bug, Cloud, CodeXml, Copy, Download, FolderOpen, HardDrive, Loader2, MoreHorizontal, Pencil, Play, Search, Store, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import AppHeader from "@/components/AppHeader";
import SiteFooter from "@/components/SiteFooter";
import DownloadButton from "@/components/DownloadButton";
import PhoneHandoff from "@/components/PhoneHandoff";
import Flag from "@/components/Flag";
import StartPills from "@/components/home/StartPills";
import { TutorialPreparing } from "@/components/home/TutorialStart";
import Dialog from "@/components/ui/Dialog";
import SupportBanner from "@/components/ui/SupportBanner";
import { ui } from "@/components/ui/classes";
import { APP_NAME, APP_VERSION, DOWNLOAD_URL, isDemo, ISSUES_URL, REPO_URL, STORE_URL } from "@/constants/app";
import { formatAt, formatDate, formatDayMonth, yearOf } from "@/engine/calendar";
import { getScenario, newGamePath, SCENARIO_ORDER, startsOf } from "@/engine/scenarios";
import { newGameId } from "@/engine/gameId";
import type { ScenarioId, StartVariant } from "@/engine/types";
import type { MessageKey } from "@/i18n/messages";
import { useLocalePath } from "@/i18n/routeLocale";
import { useI18n } from "@/i18n/useI18n";
import { gaEvent } from "@/lib/analytics";
import { faqEntries } from "@/lib/faq";
import { whenIdle } from "@/lib/idle";
import { openPlayed, PLAYED_GAMES, type PlayedGame } from "@/lib/played";
import { openSave, SAVE_EXTENSION, saveFileName, sealSave, SaveFileError } from "@/lib/saveFile";
import { deleteSave, duplicateSave, importGame, listSaves, loadSave, renameSave, writeSave, type ListedSave } from "@/lib/saves";
import { screenSrc } from "@/lib/screens";
import { useUser } from "@/lib/supabase";
import { isFirstVisit, startTutorial } from "@/lib/tutorial";
import { useSeenOnce } from "@/lib/useSeenOnce";

type Sort = "recent" | "turn" | "name";

/**
 * The public demo's tour of the game, screenshots of four games – 1939,
 * 1914, 1964 and 2022 – in public/screens (scripts/screens.mjs). Each row's
 * columns follow its pictures' proportions, so the pictures in a row come out
 * the same height.
 */
const HOW = [
  {
    cols: "md:grid-cols-2",
    cards: [
      { name: "orders", width: 1600, height: 1000 },
      { name: "turn", width: 1600, height: 1000 },
    ],
  },
  {
    cols: "sm:grid-cols-2 lg:grid-cols-3",
    cards: [
      { name: "cabinet", width: 760, height: 950 },
      { name: "parliament", width: 760, height: 950 },
      { name: "economy", width: 760, height: 950 },
      { name: "army", width: 760, height: 950 },
      { name: "science", width: 760, height: 950 },
      { name: "foreign", width: 760, height: 950 },
    ],
  },
  {
    cols: "md:grid-cols-[minmax(0,1.6fr)_minmax(0,0.8fr)]",
    cards: [
      { name: "diplomacy", width: 1600, height: 1000 },
      { name: "modes", width: 900, height: 1124 },
    ],
  },
  {
    cols: "md:grid-cols-[minmax(0,1.78fr)_minmax(0,1.37fr)]",
    cards: [
      { name: "picture", width: 1600, height: 900 },
      { name: "timelapse", width: 996, height: 727 },
    ],
  },
] as const;

/** "2 hours ago" in the interface language. */
function useAgo() {
  const { locale } = useI18n();
  return (iso: string) => {
    const seconds = (new Date(iso).getTime() - Date.now()) / 1000;
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    const steps: [Intl.RelativeTimeFormatUnit, number][] = [
      ["year", 31536000],
      ["month", 2592000],
      ["week", 604800],
      ["day", 86400],
      ["hour", 3600],
      ["minute", 60],
    ];
    for (const [unit, size] of steps) if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
    return rtf.format(0, "minute");
  };
}

/** How long a delete waits for the cloud before the player is told its copy there goes later. */
const CLOUD_DELETE_WAIT_MS = 10_000;

/** The actions that fetch code when first used, each named by its own label: the error dialog's title. */
const FAILED_TITLE = { rename: "home.rename", duplicate: "home.duplicate", export: "home.export", import: "home.import", played: "played.title" } as const;
type SaveAction = keyof typeof FAILED_TITLE;
/** A save action that did not work: its code did not come (`load`), or the game could not be read or written. */
type Failed = { action: SaveAction; load: boolean };

/** The actions of one save behind a "…" button. */
function SaveMenu({ onRename, onDuplicate, onExport, onDelete }: { onRename: () => void; onDuplicate: () => void; onExport: () => void; onDelete: () => void }) {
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
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="menu" aria-label={t("home.more")} title={t("home.more")} className={`${ui.iconButton} ${open ? "border-accent/30" : ""}`}>
        <MoreHorizontal className="h-4 w-4 text-muted group-hover:text-ink" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-20 mt-1.5 w-52 rounded-xl border border-line sheet p-1.5 shadow-lg shadow-shade/10">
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

/**
 * The front page: the last game to pick up, the dates to start from, each
 * on its scene painted in oil with the world of that day behind "More",
 * and every saved game — searched, sorted, filtered by date, renamed,
 * copied, downloaded, deleted, or brought in from a file. The played games
 * the site ships (lib/played.ts) open from here: on the demo first of all,
 * as "Open a played game"; in the app, quietly below the player's own games.
 */
export default function HomeClient() {
  const { t, text, locale } = useI18n();
  // Links stay in the language of the address: /ru's dates are /ru/new/….
  const localized = useLocalePath();
  const ago = useAgo();
  const { user, ready } = useUser();
  const demo = isDemo();
  // The demo's funnel (lib/analytics.ts): the "Play for real" block seen, between playing and downloading.
  const realRef = useSeenOnce<HTMLElement>(() => gaEvent("real_view", { page: window.location.pathname }));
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
  const [sort, setSort] = useState<Sort>("recent");
  const [era, setEra] = useState<ScenarioId | "all">("all");
  // The start chosen on each date's card (the date's own day until another is picked), and the story open behind "More".
  const [starts, setStarts] = useState<Partial<Record<ScenarioId, StartVariant | null>>>({});
  const startOf = (id: ScenarioId) => starts[id] ?? null;
  const [story, setStory] = useState<{ id: ScenarioId; start: StartVariant | null } | null>(null);
  const storyScenario = story ? getScenario(story.id, story.start) : null;
  const fileInput = useRef<HTMLInputElement>(null);
  const router = useRouter();
  // The played game being opened, and whether the last one failed to open.
  const [opening, setOpening] = useState<string | null>(null);
  const [playedFailed, setPlayedFailed] = useState(false);

  const refresh = () => listSaves().then(setSaves, () => setSaves([]));

  // A player's first visit opens the tutorial instead of this page (lib/tutorial.ts); if it cannot be set up, the page stays.
  const [launching, setLaunching] = useState(false);
  useEffect(() => {
    let alive = true;
    isFirstVisit()
      .then(async (first) => {
        if (!alive || !first) return;
        setLaunching(true);
        const id = await startTutorial();
        gaEvent("tutorial_start", { via: "first_visit" });
        if (alive) router.replace(`/play/${id}`);
      })
      .catch(() => alive && setLaunching(false));
    return () => {
      alive = false;
    };
    // Decided once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The save's checks, which opening, renaming, copying and bringing in a game read, and the exports' code a download
  // needs: in the app fetched once the browser is idle rather than with the page, so the first click does not wait for
  // them. The demo, whose phones would pay for the checks in the page's first seconds, fetches them when a played game
  // is pointed at, touched or focused (warmPlayed), and has no games of the player's to download.
  useEffect(() => {
    if (demo) return;
    return whenIdle(() => {
      void import("@/engine/schema").catch(() => undefined);
      void import("@/lib/exports").catch(() => undefined);
    });
  }, [demo]);
  const warmPlayed = () => void import("@/engine/schema").catch(() => undefined);

  useEffect(() => {
    // The public demo keeps no games, so it lists none.
    if (!ready || demo) return;
    let alive = true;
    listSaves().then((list) => alive && setSaves(list), () => alive && setSaves([]));
    return () => {
      alive = false;
    };
  }, [ready, user, demo]);

  /** What a save is called: the player's name for it, or its country and year. */
  const nameOf = (s: ListedSave) => s.title || `${text(s.playerName)} · ${yearOf(s.date)}`;

  /** A save downloaded from the chronicle (here or on a friend's machine) goes back in as is. */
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
      const state = schema.parseGameState(await openSave(await file.text()));
      if (!state) throw new SaveFileError("notSave");
      await importGame(state);
      router.push(`/play/${state.id}`);
    } catch (error) {
      setImportError(error instanceof SaveFileError ? error.reason : "notSave");
    }
  };

  /**
   * A played game in the visitor's language. The demo opens the game itself,
   * kept in memory only (a reload opens it again from its file). The app adds
   * a copy to the player's games, so a game played on from an earlier
   * opening stays as it was; the copy keeps the game's dice.
   */
  const openPlayedGame = async (game: PlayedGame) => {
    setOpening(game.file);
    setPlayedFailed(false);
    // The save's checks (warmPlayed, or the app's idle fetch), fetched alongside the game's file: when they do not come –
    // the network dropped, or the site was updated under an open tab – trying again cannot help, a reload does, and the
    // dialog says so.
    const checks = import("@/engine/schema").then(
      () => true,
      () => false,
    );
    try {
      const state = await openPlayed(game, locale);
      const now = new Date().toISOString();
      const opened = demo ? state : { ...state, id: newGameId(), seed: state.seed ?? state.id, createdAt: now, updatedAt: now };
      await writeSave(opened, { cloud: "later" });
      router.push(`/play/${opened.id}`);
    } catch {
      if (await checks) setPlayedFailed(true);
      else setFailed({ action: "played", load: true });
      setOpening(null);
    }
  };

  /** The country a played game is played as, in the interface language. */
  const playedName = (game: PlayedGame) => text(getScenario(game.scenarioId).countries[game.player]?.name) || game.player;
  /** The days a played game covers: "1–15 September 1939", "24 February – 24 November 2022" (the day comes first in all three languages). */
  const playedPeriod = (game: PlayedGame) => {
    const to = formatDate(game.to, locale);
    if (game.from.slice(0, 7) === game.to.slice(0, 7)) return `${Number(game.from.slice(8, 10))}–${to}`;
    return `${yearOf(game.from) === yearOf(game.to) ? formatDayMonth(game.from, locale) : formatDate(game.from, locale)} – ${to}`;
  };
  const playedError = playedFailed && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{t("played.failed")}</p>;

  /**
   * Runs a save action on one of the player's games; true when it was done. Its code comes first, so a download that
   * fails (the network dropped, or the site was updated under an open tab) is told apart from the action's own
   * failure: a game listed but not read (only in the cloud, with no connection) or not written (no room left).
   */
  const attempt = async (action: SaveAction, run: () => Promise<boolean>) => {
    try {
      // lib/exports.ts (with the map's province labels and the chronicle's changes) comes when a save is taken out.
      await Promise.all([import("@/engine/schema"), action === "export" ? import("@/lib/exports") : null]);
    } catch {
      setFailed({ action, load: true });
      return false;
    }
    const done = await run().catch(() => false);
    if (!done) setFailed({ action, load: false });
    return done;
  };

  const exportSave = async (save: ListedSave) => {
    const state = await loadSave(save.id);
    if (!state) return false;
    const slug = (save.title ?? `${state.scenarioId}-${state.player}`).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
    const [{ downloadFile }, sealed] = await Promise.all([import("@/lib/exports"), sealSave(state)]);
    downloadFile(saveFileName(slug, state.turn), sealed, "application/octet-stream");
    return true;
  };

  const confirmDelete = async () => {
    if (!toDelete || deleting) return;
    const { id, updatedAt } = toDelete;
    setDeleting(true);
    const { cloud } = await deleteSave(id, updatedAt);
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
    if (!(await attempt("rename", async () => (await renameSave(toRename.save.id, toRename.name)) !== null))) return;
    setToRename(null);
    await refresh();
  };

  const shown = useMemo(() => {
    if (!saves) return null;
    const q = query.trim().toLowerCase();
    const list = saves.filter(
      (s) => (era === "all" || s.scenarioId === era) && (!q || [s.title ?? "", text(s.playerName), s.scenarioId, s.player].some((v) => v.toLowerCase().includes(q))),
    );
    const by: Record<Sort, (a: ListedSave, b: ListedSave) => number> = {
      recent: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
      turn: (a, b) => b.turn - a.turn || b.updatedAt.localeCompare(a.updatedAt),
      name: (a, b) => nameOf(a).localeCompare(nameOf(b), locale),
    };
    return [...list].sort(by[sort]);
    // nameOf depends only on text, already listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saves, query, era, sort, text, locale]);

  const last = saves && saves.length ? [...saves].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0] : null;
  const eras = saves ? SCENARIO_ORDER.filter((id) => saves.some((s) => s.scenarioId === id)) : [];

  // The year chips scroll sideways in their own row on a phone; the chosen one is brought fully into view.
  const chips = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = chips.current;
    const chip = row?.querySelector(`[data-era="${era}"]`);
    if (!row || !chip) return;
    const box = row.getBoundingClientRect();
    const at = chip.getBoundingClientRect();
    if (at.left < box.left) row.scrollLeft -= box.left - at.left + 4;
    else if (at.right > box.right) row.scrollLeft += at.right - box.right + 4;
  }, [era, eras.length]);

  return (
    <div className="min-h-screen">
      {launching && <TutorialPreparing />}
      <AppHeader
        title={
          <span className="flex items-center gap-2">
            <Image src="/brand/emblem.webp" alt="" width={28} height={28} unoptimized className="h-7 w-7 shrink-0" />
            {APP_NAME}
            <span className="rounded-md bg-accent px-1.5 py-0.5 text-2xs font-black uppercase tracking-widest text-on-ink">
              {t("app.stage")} {APP_VERSION}
            </span>
          </span>
        }
      />

      <main className="mx-auto max-w-6xl px-4 pb-16">
        <section
          className={`grid gap-6 pt-10 pb-8 md:pt-16 md:pb-12 animate-in fade-in slide-in-from-bottom-2 duration-500 ${
            demo ? "lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-center lg:gap-10" : "md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:items-end"
          }`}
        >
          <div>
            {/* The name as the logo draws it, and what the game is: the page's main heading says its topic, not only a name nobody searches for yet. */}
            <h1 className="text-4xl md:text-7xl font-black tracking-tighter leading-none text-ink">
              {APP_NAME}
              <span className="text-accent">.</span>{" "}
              <span className="mt-3 block text-base md:text-xl font-bold tracking-tight leading-snug text-muted">{t("home.topic")}</span>
            </h1>
            <p className="mt-4 max-w-2xl text-base md:text-lg font-medium text-muted">{t("app.tagline")}</p>
            <DownloadButton variant="primary" why className="mt-6" />
            <div className="mt-6 flex flex-wrap gap-2">
              {demo && (
                <a href="#played" className={`${ui.secondary} px-4 py-2.5 text-sm`}>
                  <FolderOpen className="h-4 w-4" />
                  {t("played.title")}
                </a>
              )}
              <a href="#dates" className={`${ui.secondary} px-4 py-2.5 text-sm`}>
                {t("home.newGame")}
                <ArrowRight className="h-4 w-4" />
              </a>
              {demo && (
                <a href="#how" className={`${ui.secondary} px-4 py-2.5 text-sm`}>
                  {t("home.how.title")}
                </a>
              )}
            </div>
          </div>
          {demo && (
            // The game itself, where a visitor sees it first: the turn's chronicle beside the front it moved.
            <a href="#how" className="group block min-w-0 lg:row-span-2">
              <figure>
                <div className={`${ui.card} overflow-hidden shadow-xl shadow-shade/10 transition-all duration-300 group-hover:-translate-y-1 group-hover:border-accent/20`}>
                  {/* The page's largest picture: sized for the column it fills, and fetched first. */}
                  <Image
                    src={screenSrc("turn", locale)}
                    alt={t("home.how.turn.title")}
                    width={1600}
                    height={1000}
                    sizes="(min-width: 1152px) 620px, (min-width: 1024px) 54vw, calc(100vw - 2rem)"
                    preload
                    className="h-auto w-full"
                  />
                </div>
                <figcaption className="mt-2.5 flex items-center gap-1.5 px-1 text-xs font-bold text-muted transition-colors group-hover:text-accent">
                  {t("home.hero.caption")}
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </figcaption>
              </figure>
            </a>
          )}
          {last && !demo && (
            <Link href={`/play/${last.id}`} className={`${ui.row} group flex flex-col gap-3 p-5 ${demo ? "lg:max-w-md" : ""}`}>
              <div className={ui.label}>{t("home.lastGame")}</div>
              <div className="flex items-center gap-3">
                <Flag tag={last.player} scenario={last.scenarioId} size="xl" />
                <div className="min-w-0">
                  <div className="truncate text-lg font-black leading-tight text-ink">{nameOf(last)}</div>
                  <div className="mt-0.5 text-xs font-medium text-muted">
                    {formatAt(last.date, last.hour, locale)} · {t("home.turn", { n: last.turn })}
                  </div>
                </div>
              </div>
              <span className={`${ui.primary} px-4 py-3 text-xs`}>
                <Play className="h-4 w-4" />
                {t("home.continue")}
              </span>
            </Link>
          )}
        </section>

        {demo && (
          // The games already played come first: what the game does is in their chronicles, not in a turn of the offline game master.
          <section id="played" className="mb-14 scroll-mt-20">
            <h2 className={`${ui.label} mb-1`}>{t("played.title")}</h2>
            <p className="mb-4 max-w-3xl text-sm font-medium text-muted">{t("played.lead")}</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PLAYED_GAMES.map((game) => {
                const scenario = getScenario(game.scenarioId);
                return (
                  <button
                    key={game.file}
                    type="button"
                    onClick={() => void openPlayedGame(game)}
                    onPointerEnter={warmPlayed}
                    onFocus={warmPlayed}
                    disabled={opening !== null}
                    aria-busy={opening === game.file}
                    className={`${ui.row} flex flex-col gap-3 p-5 text-left disabled:cursor-wait`}
                  >
                    <span className="flex items-center gap-3">
                      <Flag tag={game.player} scenario={game.scenarioId} color={scenario.countries[game.player]?.color} size="xl" />
                      <span className="min-w-0">
                        <span className="block truncate text-lg font-black leading-tight text-ink">{playedName(game)}</span>
                        <span className="mt-0.5 block text-xs font-medium text-muted tabular-nums">{playedPeriod(game)}</span>
                      </span>
                    </span>
                    <span className="text-sm font-medium leading-relaxed text-muted">{t(game.line)}</span>
                    <span className="mt-auto flex items-center justify-between gap-2 pt-1">
                      <span className={ui.label}>{t("home.turn", { n: game.turn })}</span>
                      <span className={`${ui.primary} px-3 py-2 text-xs`}>
                        {opening === game.file ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FolderOpen className="h-3.5 w-3.5" />}
                        {t("played.open")}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            {playedError}
            {/* Before a game is opened: who plays on from its last turn, and where the real game master is. */}
            <div className="mt-4 flex flex-col gap-2 rounded-2xl bg-accent/10 px-4 py-3 text-xs font-medium leading-relaxed text-ink">
              <p className="max-w-3xl">{t("played.offline")}</p>
              <DownloadButton variant="link" />
            </div>
          </section>
        )}

        <section id="dates" className="scroll-mt-20">
          <h2 className={`${ui.label} mb-1`}>{t("home.chooseDate")}</h2>
          <p className="mb-4 text-sm text-muted font-medium">{t("home.chooseDateHint")}</p>
          {/* Twelve dates: three rows of four on a wide screen. */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SCENARIO_ORDER.map((id, i) => {
              const start = startOf(id);
              const s = getScenario(id, start);
              const href = localized(newGamePath(id, start));
              return (
                <div
                  key={id}
                  className="group flex flex-col overflow-hidden rounded-[28px] border border-line sheet shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-accent/20 hover:shadow-xl hover:shadow-shade/5 animate-in fade-in slide-in-from-bottom-3"
                  style={{ animationDelay: `${i * 70}ms`, animationFillMode: "both" }}
                >
                  {/* The date over its scene, painted in oil (npm run scenes); the scrim keeps the year readable. The whole scene is the link, the start pills sit above it. */}
                  <div className="relative overflow-hidden bg-night px-5 pt-6 pb-5 text-white">
                    <Image
                      src={`/scenes/${id}.webp`}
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
                        {s.featured.slice(0, 6).map((tag) => (
                          <Flag key={tag} tag={tag} scenario={id} color={s.countries[tag]?.color} size="md" className="border-white/20" />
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
          <SupportBanner place="home" dismissible={!demo} className="mt-6" />
        </section>

        {demo && (
          <section id="how" className="mt-14 scroll-mt-20">
            <h2 className={`${ui.label} mb-1`}>{t("home.how.title")}</h2>
            <p className="mb-4 text-sm font-medium text-muted">{t("home.how.lead")}</p>
            <div className="flex flex-col gap-4">
              {HOW.map(({ cols, cards }) => (
                <div key={cards[0].name} className={`grid gap-4 ${cols}`}>
                  {cards.map(({ name, width, height }) => (
                    <figure key={name} className={`${ui.card} flex flex-col overflow-hidden`}>
                      <Image
                        src={screenSrc(name, locale)}
                        alt={t(`home.how.${name}.title` as MessageKey)}
                        width={width}
                        height={height}
                        sizes="(min-width: 1152px) 720px, (min-width: 768px) 62vw, calc(100vw - 2rem)"
                        loading="lazy"
                        className="h-auto w-full border-b border-line"
                      />
                      <figcaption className="p-5">
                        <h3 className="text-lg font-black leading-tight text-ink">{t(`home.how.${name}.title` as MessageKey)}</h3>
                        <p className="mt-1.5 text-sm font-medium leading-relaxed text-muted">{t(`home.how.${name}.body` as MessageKey)}</p>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              ))}
            </div>
            <Link href={localized("/how-to-play")} className={`${ui.secondary} mt-4 px-4 py-2.5 text-xs`}>
              {t("home.how.more")}
              <ArrowRight className="h-3.5 w-3.5 text-muted" />
            </Link>
          </section>
        )}

        {demo && (
          <section id="real" ref={realRef} className={`${ui.card} mt-12 scroll-mt-20 p-6 md:p-8`}>
            <div className="max-w-2xl">
              <h2 className="text-2xl font-black tracking-tight text-ink">{t("home.real.title")}</h2>
              <p className="mt-2 text-sm font-medium leading-relaxed text-muted">{t("home.real.body")}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <a href={DOWNLOAD_URL} target="_blank" rel="noreferrer" className={`${ui.primary} px-5 py-3 text-sm`}>
                  <Download className="h-4 w-4" />
                  {t("home.real.download")}
                </a>
                <a href={STORE_URL} target="_blank" rel="noreferrer" className={`${ui.secondary} px-5 py-3 text-sm`}>
                  <Store className="h-4 w-4" />
                  {t("download.store")}
                </a>
              </div>
              <p className="mt-2 text-xs font-medium leading-relaxed text-muted">{t("home.real.unsigned")}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link href={localized("/download")} className={`${ui.secondary} px-4 py-2.5 text-xs`}>
                  <Download className="h-4 w-4" />
                  {t("nav.download")}
                </Link>
                <a href={REPO_URL} target="_blank" rel="noreferrer" className={`${ui.secondary} px-4 py-2.5 text-xs`}>
                  <CodeXml className="h-4 w-4" />
                  {t("home.real.source")}
                </a>
                <a href={ISSUES_URL} target="_blank" rel="noreferrer" className={`${ui.secondary} px-4 py-2.5 text-xs`}>
                  <Bug className="h-4 w-4" />
                  {t("home.real.report")}
                </a>
              </div>
            </div>
          </section>
        )}

        {demo && <PhoneHandoff className="mt-4" />}

        {demo && (
          // What a visitor asks first; the page's structured data repeats these words (lib/seo.ts).
          <section id="faq" className="mt-12 scroll-mt-20">
            <h2 className={`${ui.label} mb-4`}>{t("home.faq.title")}</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {faqEntries(locale).map(({ id, question, answer }) => (
                <div key={id} className={`${ui.card} p-5`}>
                  <h3 className="text-base font-black leading-tight text-ink">{question}</h3>
                  <p className="mt-1.5 text-sm font-medium leading-relaxed text-muted">{answer}</p>
                </div>
              ))}
            </div>
            <Link href={localized("/faq")} className={`${ui.secondary} mt-4 px-4 py-2.5 text-xs`}>
              {t("home.faq.all")}
              <ArrowRight className="h-3.5 w-3.5 text-muted" />
            </Link>
          </section>
        )}

        {/* Your games: the public demo keeps none, so it shows none. */}
        {!demo && (
          <section
            className={`mt-12 rounded-3xl transition-colors ${dragging ? "bg-accent/5 ring-2 ring-accent/40 ring-offset-8 ring-offset-page" : ""}`}
            onDragOver={(e) => {
              if (!e.dataTransfer.types.includes("Files")) return;
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void importSave(e.dataTransfer.files?.[0]);
            }}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className={ui.label}>
                {t("home.saves")}
                {saves && saves.length > 0 && <span className="ml-2 rounded-md bg-page px-1.5 py-0.5 tabular-nums">{saves.length}</span>}
              </h2>
              <button type="button" onClick={() => fileInput.current?.click()} className={`${ui.secondary} px-3 py-2 text-xs`}>
                <Upload className="h-3.5 w-3.5" />
                {t("home.import")}
              </button>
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
            </div>

            {saves && saves.length > 1 && (
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-line sheet px-3 focus-within:border-ink sm:max-w-xs">
                  <Search className="h-4 w-4 shrink-0 text-muted" />
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("home.search")} className="w-full bg-transparent py-2 text-sm font-medium text-ink outline-none placeholder:text-muted" />
                </label>
                {eras.length > 1 && (
                  <div ref={chips} className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-page p-1 [scrollbar-width:none]">
                    {(["all", ...eras] as const).map((id) => (
                      <button key={id} type="button" data-era={id} onClick={() => setEra(id)} className={`${ui.segment} ${era === id ? ui.segmentOn : ui.segmentOff} shrink-0 tabular-nums`}>
                        {id === "all" ? t("home.filter.all") : id}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex gap-1 rounded-xl bg-page p-1">
                  {(["recent", "turn", "name"] as const).map((id) => (
                    <button key={id} type="button" onClick={() => setSort(id)} className={`${ui.segment} ${sort === id ? ui.segmentOn : ui.segmentOff}`}>
                      {t(`home.sort.${id}`)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {importError && <p className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{t(importError === "tampered" ? "home.importTampered" : "home.importFailed")}</p>}
            {shown === null ? (
              <div className="h-20 animate-pulse rounded-2xl border border-line sheet" />
            ) : saves!.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-1 rounded-3xl border-2 border-dashed border-line px-6 py-10 text-center text-sm font-medium text-muted">
                {t("home.noSaves")}
                <span className="text-xs">{t("home.dropHere")}</span>
              </div>
            ) : shown.length === 0 ? (
              <p className="rounded-2xl border border-line sheet px-4 py-6 text-center text-sm font-medium text-muted">{t("home.nothingFound")}</p>
            ) : (
              <ul className="grid gap-3">
                {shown.map((save) => (
                  <li key={save.id} className={`${ui.row} flex min-w-0 items-center gap-4 p-4`}>
                    <div className="relative shrink-0">
                      <Flag tag={save.player} scenario={save.scenarioId} size="xl" />
                      <span title={formatDate(getScenario(save.scenarioId, save.variant).startDate, locale)} className="absolute -bottom-2 -right-2 rounded-md bg-night px-1 text-[10px] font-black leading-4 text-white tabular-nums">
                        {save.scenarioId}
                      </span>
                    </div>
                    <Link href={`/play/${save.id}`} className="min-w-0 flex-1">
                      <div className="truncate font-black text-ink">{nameOf(save)}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-muted">
                        {save.title && <span className="truncate font-bold text-ink/70">{text(save.playerName)}</span>}
                        <span className="truncate tabular-nums">{formatAt(save.date, save.hour, locale)}</span>
                        <span className="truncate">{t("home.turn", { n: save.turn })}</span>
                        <span className="truncate">{t("home.updated", { when: ago(save.updatedAt) })}</span>
                        {save.sources.includes("local") && (
                          <span className="inline-flex items-center gap-1" title={t("home.local")}>
                            <HardDrive className="h-3 w-3" />
                            <span className="max-sm:hidden">{t("home.local")}</span>
                          </span>
                        )}
                        {save.sources.includes("cloud") && (
                          <span className="inline-flex items-center gap-1" title={t("home.cloud")}>
                            <Cloud className="h-3 w-3" />
                            <span className="max-sm:hidden">{t("home.cloud")}</span>
                          </span>
                        )}
                      </div>
                    </Link>
                    <SaveMenu
                      onRename={() => setToRename({ save, name: save.title ?? "" })}
                      onDuplicate={() =>
                        void attempt("duplicate", async () => {
                          const copy = await duplicateSave(save.id, t("home.copyOf", { name: nameOf(save) }));
                          await refresh();
                          return copy !== null;
                        })
                      }
                      onExport={() => void attempt("export", () => exportSave(save))}
                      onDelete={() => setToDelete(save)}
                    />
                    <Link href={`/play/${save.id}`} className={`${ui.primary} shrink-0 px-4 py-2.5 text-xs max-sm:px-3`}>
                      <Play className="h-4 w-4" />
                      <span className="max-sm:hidden">{t("home.play")}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {!demo && (
          // The played games as examples, below the player's own: each opens as a copy among them.
          <section className="mt-10">
            <h2 className={`${ui.label} mb-1`}>{t("played.examples")}</h2>
            <p className="mb-3 text-xs font-medium text-muted">{t("played.examplesHint")}</p>
            <div className="flex flex-wrap gap-2">
              {PLAYED_GAMES.map((game) => (
                <button
                  key={game.file}
                  type="button"
                  onClick={() => void openPlayedGame(game)}
                  disabled={opening !== null}
                  title={`${playedPeriod(game)} · ${t(game.line)}`}
                  className={`${ui.secondary} px-3 py-2 text-xs`}
                >
                  {opening === game.file ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Flag tag={game.player} scenario={game.scenarioId} size="sm" />}
                  {playedName(game)} · {yearOf(game.from)}
                </button>
              ))}
            </div>
            {playedError}
          </section>
        )}

        {/* The dates are the page's own cards above. */}
        <SiteFooter dates={false} support={false} className="mt-16" />
      </main>

      <Dialog
        open={story !== null}
        onClose={() => setStory(null)}
        wide
        title={storyScenario ? text(storyScenario.title) : ""}
        footer={
          story && (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <DownloadButton />
              <Link href={localized(newGamePath(story.id, story.start))} className={`${ui.primary} px-4 py-2.5 text-sm`}>
                {t(storyScenario?.player ? "tutorial.begin" : "home.story.choose")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )
        }
      >
        {story && storyScenario && (
          <>
            <div className="relative overflow-hidden rounded-2xl bg-night text-white">
              <Image src={`/scenes/${story.id}.webp`} alt="" width={720} height={432} unoptimized className="h-auto w-full" />
              <div className="absolute inset-0 bg-linear-to-t from-night/80 via-night/10 to-transparent" />
              <div className="absolute bottom-4 left-5">
                <div className="text-4xl font-black tracking-tighter leading-none tabular-nums">{yearOf(storyScenario.startDate)}</div>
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
                  <div className="mt-1.5 text-xs font-bold uppercase tracking-widest text-white/75">{formatDate(storyScenario.startDate, locale)}</div>
                )}
              </div>
            </div>
            <div key={story.start ?? "day"} className="mt-4 grid gap-3 text-sm font-medium leading-relaxed text-ink animate-in fade-in duration-300">
              {text(storyScenario.story)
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
        <p className="text-sm font-medium text-ink">{t(failed && !failed.load ? "home.actionFailed" : "home.loadFailed")}</p>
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
    </div>
  );
}
