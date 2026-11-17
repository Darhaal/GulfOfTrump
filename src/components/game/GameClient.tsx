"use client";

import Link from "next/link";
import { Briefcase, Clapperboard, Coins, Crosshair, Download, Flag as ReportIcon, FlaskConical, Globe, IdCard, Image as ImageIcon, Landmark, Loader2, MapPin, Megaphone, MessageSquare, PanelLeftClose, Play, ScrollText, Swords, TriangleAlert, Users } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import AppHeader from "@/components/AppHeader";
import DocumentTitle from "@/components/DocumentTitle";
import DownloadButton from "@/components/DownloadButton";
import Flag from "@/components/Flag";
import WorldMap from "@/components/map/WorldMap";
import { changedRegions, headquartersGround } from "@/components/map/overlays";
import Dialog from "@/components/ui/Dialog";
import ResizeHandle from "@/components/ui/ResizeHandle";
import { ui } from "@/components/ui/classes";
import { addStep, advance, clockOf, formatAt, formatDate, formatShortDate, formatTurnDay, showsHour, yearOf } from "@/engine/calendar";
import { setColonyCourse } from "@/engine/colonies";
import { APP_NAME, CONTENT_REPORT_URL, isDemo, MAX_ORDERS as MAX_TURN_ORDERS } from "@/constants/app";
import { coupRiskIn, incomes, lostShares } from "@/engine/abroad";
import { borderingPlayer, fogOn, foreignView } from "@/engine/fog";
import { sidesOf } from "@/engine/sides";
import { applyProposal, takeAdvice } from "@/engine/advice";
import { addAdvice, type AdvisorId } from "@/engine/advisors";
import { countryCrises } from "@/engine/crises";
import { nationalAccounts, seedEconomies, setBudget } from "@/engine/economy";
import { heldGround, setArmyOrganisation } from "@/engine/army";
import { regionsAfter, undoTurn } from "@/engine/history";
import { setShares } from "@/engine/research";
import { sitesOf } from "@/engine/space";
import { cancelDeal, declineOffer, signOffer } from "@/engine/deals";
import { acceptTerms, counterOffer, leaveTalks, proposeTerms, reviseTerms } from "@/engine/negotiation";
import { answerJointOffer, proposeJoint, withdrawJoint } from "@/engine/joint";
import EconomyCenter from "./EconomyCenter";
import ArmyPanel from "./ArmyPanel";
import { ordinal } from "./army/common";
import { giveArmyOrder, withdrawArmyOrder } from "@/engine/formations";
import SciencePanel from "./SciencePanel";
import ReviewPrompt from "./ReviewPrompt";
import type { Suggest } from "./Suggestions";
import { OrderBadges, OrderModifiersDialog } from "./OrderModifiers";
import { carryOrderMeta, modifyOrder, startedOrders } from "@/engine/orderMeta";
import { addDiplomacyExchange } from "@/engine/diplomacy";
import { applyOutcome, ownedRegions, type HomePart, type WorldPart } from "@/engine/outcome";
import { completeOutcome, missingStages, pendingFor, previewEntry, storyCarry, turnKey, type PendingTurn, type TurnStage } from "@/engine/stages";
import { fitToMap, isMigrated, migrateSave, refreshSave } from "@/engine/migrations";
import { needsRefining } from "@/engine/refine";
import { peopleByOwner, provinceName } from "@/engine/provinces";
import { dropCoalition, goAbroad, intoExile, intoOpposition, isOpposition, offerCoalition, returnHome, withCountry } from "@/engine/role";
import { accessTo, addProposal, canPropose, economyParts, withdrawProposal } from "@/engine/remit";
import { seenEconomy } from "@/engine/official";
import { setSplit } from "@/engine/industry";
import { abandonStrategy, adoptStrategy, promoteStrategy, strategyChoices } from "@/engine/strategy";
import { afterFall, awaitingChoice, resign, withdrawResignation } from "@/engine/fate";
import { governs, isFigure, ownFormation } from "@/engine/figures";
import { canWriteLetters } from "@/engine/exile";
import { scenarioOf } from "@/engine/scenarios";
import { peopleScale } from "@/engine/world";
import type { ChronicleEntry, GameState, Locale, Motion, OfficialPost, SpeechProfile, Summit, Talk, TimeStep } from "@/engine/types";
import { errorKey, useI18n } from "@/i18n/useI18n";
import type { MessageKey } from "@/i18n/messages";
import { ApiError, askAdvisor, findCandidates, suggest, learnArmy, playTurnStage, requestBio, requestReport, requestSpeech, sendDiplomacy, sessionTalk, setupDeputies, setupPolitics, summitClose, summitTalk, talksFinish, talksSpeak } from "@/lib/api";
import { addSpeech, sessionSpeakers, SPEECH_PER_TURN, speechKey, speechWanted, summitSpeakers, talkSpeakers } from "@/engine/speech";
import { knownName, leaderOf } from "@/engine/people";
import { convene, speakInSession, takeVote } from "@/engine/parliament";
import { openTalks, settleTalks, speakInTalks } from "@/engine/talks";
import SessionDialog from "./politics/SessionDialog";
import TalkDialog from "./politics/TalkDialog";
import { addBio, bioKey, bioOf } from "@/engine/bios";
import { seedInterests } from "@/engine/interests";
import { applyMinisterReport, chooseVoices, reportsDue, voicesFrom, type MinisterReport } from "@/engine/reports";
import { societyEstimates, societyOf } from "@/engine/society";
import LiveSummitDialog from "./LiveSummitDialog";
import { ADVISOR_POST, appoint, officialAt, type Candidate } from "@/engine/government";
import { addDeputyAdvice, deputyById, startDeputies } from "@/engine/deputies";
import { useMap } from "@/lib/maps";
import { loadPeople } from "@/lib/people";
import { openPlayed, playedById, playedGameOf } from "@/lib/played";
import { readPreference, setPreference, usePreference } from "@/lib/preferences";
import { ministryTitle, openMinistries, withSpaceHead } from "@/engine/ministries";
import { chronicleMarkdown, downloadFile } from "@/lib/exports";
import { saveFileName, sealSave } from "@/lib/saveFile";
import { isHeld, loadSave, sendToCloud, writeHeld, writeSave } from "@/lib/saves";
// The save's checks travel with the game's own code: lib/saves.ts and lib/played.ts fetch them when they first read a
// save, which here is the moment the page opens, so the game does not wait for a second download.
import "@/engine/schema";
import { notePlanLimit, PLAN_LIMIT_CODE } from "@/lib/planUsage";
import { clearPendingTurn, readPendingTurn, writePendingTurn } from "@/lib/pendingTurn";
import { trackError, turnTally, useGameTelemetry } from "@/lib/telemetry/game";
import { readNewTurn } from "@/lib/voice/speaker";
import VoiceLayer from "@/components/voice/VoiceLayer";
import { useGameMaster } from "@/lib/gameMaster";
import GameMasterChoice, { GameMasterOffer } from "@/components/GameMasterChoice";
import { PortraitImages, PortraitYear } from "./Portrait";
import CountryDetails from "./CountryDetails";
import SettlementCard from "./SettlementCard";
import LeaderButton from "./LeaderButton";
import OppositionPanel from "./OppositionPanel";
import FigurePanel from "./FigurePanel";
import RoleView, { ProposalBox } from "./RoleView";
import DefeatDialog from "./DefeatDialog";
import FallDialog from "./FallDialog";
import ResignButton from "./ResignButton";
import AdvisorStrip from "./AdvisorStrip";
import { tabAdvisors } from "./advisorTabs";
import CabinetPanel, { type ReportStatus } from "./CabinetPanel";
import ForeignPanel, { type ForeignSection } from "./ForeignPanel";
import { closeSummit, dueSessions, speakAtSummit } from "@/engine/foreign";
import PoliticsPanel from "./PoliticsPanel";
import SportPanel from "./SportPanel";
import SocietyTab from "./SocietyTab";
import Tour, { Guide, GUIDE_STEPS, markTourSeen, type NarratorOf, tourSeen, type GuideStep } from "./Tour";
import { openAppDialog } from "@/components/AppDialogs";
import { TUTORIAL_SUGGESTIONS } from "@/engine/scenarios/tutorial";
import { isTutorial, scriptedNow, scriptedTurn } from "@/engine/tutorial";
import { finishTutorial, readGuide, writeGuide } from "@/lib/tutorial";
import type { StoryDraft } from "@/lib/partialStory";
import { useRouter } from "next/navigation";
import SummitDialog from "./SummitDialog";
import OperationsPanel from "./OperationsPanel";
import OrdersPanel from "./OrdersPanel";
import TurnLength from "./TurnLength";
import ProvinceDetails from "./ProvinceDetails";
import ResourceBar from "./ResourceBar";
import TurnQuote from "./TurnQuote";
import SharePicture from "./SharePicture";
import Timelapse from "./Timelapse";
import TurnReport from "./TurnReport";
import WorldNews from "./WorldNews";

/** Panels that open on the left, from the rail; the right side shows the selection. */
type LeftPanel = "orders" | "opposition" | "post" | "chronicle" | "cabinet" | "politics" | "foreign" | "economy" | "army" | "science";
type RightTab = "country";

interface Busy {
  kind: "turn" | "diplomacy" | "advice" | "politics" | "candidates" | "summit" | "deputies" | "deputy" | "army" | "parliament" | "talks";
  /** The minister being asked, for "advice"; the ministry, for "deputies" and "deputy". */
  advisor?: AdvisorId;
  /** The deputy being spoken to in private, for "deputy". */
  deputy?: string;
  chars: number;
  startedAt: number;
  controller: AbortController;
  /** For a turn: the stages still being written (engine/stages.ts). */
  stages?: TurnStage[];
}

/**
 * The left panel's width, dragged by its edge: never narrower than its two
 * rows of ministers need, never so wide that the map is left less than its
 * zoom buttons need (the 30rem in the panel's CSS cap is MAP_MIN).
 */
const LEFT_MIN = 320;
const LEFT_MAX = 720;
const MAP_MIN = 480;

function Elapsed({ since }: { since: number }) {
  const { t } = useI18n();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return <span className="tabular-nums">{t("game.seconds", { n: Math.max(0, Math.round((now - since) / 1000)) })}</span>;
}

/**
 * The game screen: the state of the nation along the top, a rail on the left
 * that opens orders, the chronicle or the cabinet, the map in the middle, and
 * the selected country or diplomacy on the right. On a phone the map comes
 * first and one panel at a time fills the space below it.
 */
/** How many of the rail's tabs have a key: F1 to F9. */
const TAB_KEYS = 9;

/**
 * F1 to F9 open the rail's tabs in their order, as clicks on them do – the open one, pressed again, puts the
 * panels away. Only the bare keys: with Ctrl, Alt or Shift the browser keeps its own (a reload, say).
 */
function TabKeys<T extends string>({ tabs, onKey }: { tabs: T[]; onKey: (id: T) => void }) {
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return;
      const m = /^F([1-9])$/.exec(e.key);
      const id = m ? tabs[Number(m[1]) - 1] : undefined;
      if (!id) return;
      e.preventDefault();
      onKey(id);
    };
    window.addEventListener("keydown", onDown);
    return () => window.removeEventListener("keydown", onDown);
  }, [tabs, onKey]);
  return null;
}

export default function GameClient({ id }: { id: string }) {
  const { t, text, locale } = useI18n();
  const [model] = usePreference("model");
  // ChatGPT, or the offline demo the player chose (lib/gameMaster.ts).
  const { status, ready: aiReady, chatgpt, setDemo } = useGameMaster();
  const router = useRouter();
  // The tutorial's guide (Tour.tsx): its step in this game, and what it puts into the orders and the letter boxes.
  const [guide, setGuide] = useState<GuideStep | null>(null);
  const [orderFill, setOrderFill] = useState<{ text: string; n: number } | null>(null);
  const [letterDraft, setLetterDraft] = useState<{ target: string; text: string; n: number } | null>(null);
  const [choosingMaster, setChoosingMaster] = useState(false);
  const [state, setState] = useState<GameState | null>(null);
  const [missing, setMissing] = useState(false);
  const [left, setLeft] = useState<LeftPanel | null>("orders");
  // A protest picked on the map: the street in domestic politics opens on it.
  const [protestFocus, setProtestFocus] = useState<{ key: number; id: string } | null>(null);
  const [right, setRight] = useState<RightTab>("country");
  // Both panels put away by pressing the open tab again: the map alone, until a tab is opened or another place picked on it.
  const [hiddenAt, setHiddenAt] = useState<string | null>(null);
  // Summits held in the last turn open one by one before its report; any summit can be reread.
  const [summitQueue, setSummitQueue] = useState<string[]>([]);
  const [rereading, setRereading] = useState<Summit | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [selectedProvince, setSelectedProvince] = useState<string | null>(null);
  const [openTurns, setOpenTurns] = useState<Set<number>>(new Set());
  // The chronicle shows the player's own turns, or the world's news (engine/news.ts).
  const [chronicleView, setChronicleView] = useState<"ours" | "world">("ours");
  const [diplomacyTarget, setDiplomacyTarget] = useState<string | null>(null);
  // The foreign policy panel's section: with the talks open, a click on the map picks whom to write to.
  const [foreignSection, setForeignSection] = useState<ForeignSection>("wars");
  const [busy, setBusy] = useState<Busy | null>(null);
  // A question for a minister prepared elsewhere (a protest abroad, a plot): the cabinet opens on it.
  const [consult, setConsult] = useState<{ advisor: AdvisorId; question: string; n: number } | null>(null);
  // The first-run tour, once the game has loaded.
  const [touring, setTouring] = useState(false);
  // The order whose settings are open: who carries it out, who must not know, how long it runs (engine/orderMeta.ts).
  const [configuring, setConfiguring] = useState<string | null>(null);
  const [report, setReport] = useState<ChronicleEntry | null>(null);
  // A turn being made into a picture, and the timelapse of the whole game.
  const [picture, setPicture] = useState<ChronicleEntry | null>(null);
  const [timelapse, setTimelapse] = useState(false);
  // The turn whose changes the map shows (null: the last one), a counter that
  // replays their highlight, and where the camera was last asked to go.
  const [mapTurn, setMapTurn] = useState<number | null>(null);
  const [pulse, setPulse] = useState(0);
  const [focus, setFocus] = useState<{ key: number; regions?: string[]; country?: string } | null>(null);
  // The turn whose front changes the army tab shows, and the latest turn when it was picked: a new turn shows its own again.
  const [armyTurn, setArmyTurn] = useState<{ turn: number; at: number } | null>(null);
  // The meeting the player is holding in person, if any.
  const [live, setLive] = useState<string | null>(null);
  // The sitting of parliament and the talks shown in their dialogs, if any.
  const [sitting, setSitting] = useState<string | null>(null);
  const [talksOpen, setTalksOpen] = useState<string | null>(null);
  // A session or summit due this period that the player has not attended yet: it opens once the turn's report is closed.
  const [autoLive, setAutoLive] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The ministers' views of the last turn, given in the background after it (engine/reports.ts).
  const [reporting, setReporting] = useState<Partial<Record<AdvisorId, ReportStatus>>>({});
  // Reports that have arrived: every update keeps them, so an answer begun before one arrived cannot drop it.
  const arrived = useRef(new Map<string, MinisterReport>());
  const latest = useRef<GameState | null>(null);
  // The side panels stay where they were across a turn: their scroll is held when the turn begins
  // and put back when it lands and when its report closes, whatever came in meanwhile.
  const leftScroll = useRef<HTMLDivElement>(null);
  const rightScroll = useRef<HTMLDivElement>(null);
  const heldScroll = useRef<{ left: number; right: number } | null>(null);
  // The left panel's width as the player left it ("" for the breakpoint's); the drag itself moves it without a render.
  const [savedLeftWidth, setSavedLeftWidth] = usePreference("leftWidth");
  const leftWidth = Number(savedLeftWidth) ? Math.min(LEFT_MAX, Math.max(LEFT_MIN, Number(savedLeftWidth))) : null;
  const leftPanel = useRef<HTMLElement>(null);
  const mapPanel = useRef<HTMLElement>(null);
  const leftWidest = () => {
    const panel = leftPanel.current?.offsetWidth ?? 0;
    const map = mapPanel.current?.offsetWidth ?? 0;
    return Math.min(LEFT_MAX, panel + map - MAP_MIN);
  };
  useLayoutEffect(() => {
    const held = heldScroll.current;
    if (!held) return;
    if (leftScroll.current) leftScroll.current.scrollTop = held.left;
    if (rightScroll.current) rightScroll.current.scrollTop = held.right;
    if (!busy && !report) heldScroll.current = null;
  }, [state?.turn, report, busy]);
  // Biographies that have arrived, applied again on every update so a change made from an older state keeps them.
  const bios = useRef(new Map<string, { name: string; locale: Locale; text: string }>());
  const biosAsked = useRef(new Set<string>());
  const [bioStatus, setBioStatus] = useState<Record<string, "loading" | "failed">>({});
  // Ways of speaking that have arrived (engine/speech.ts), applied again on every update like the biographies;
  // each asked for once per person and language, and no more than SPEECH_PER_TURN in a turn.
  const speeches = useRef(new Map<string, { name: string; locale: Locale; profile: SpeechProfile }>());
  const speechAsked = useRef(new Set<string>());
  const speechBudget = useRef({ turn: -1, left: 0 });
  const reportsRun = useRef<AbortController | null>(null);
  // The turn under way: the stages that landed, and its report before it is applied.
  const pendingTurn = useRef<PendingTurn | null>(null);
  const [preview, setPreview] = useState<ChronicleEntry | null>(null);
  // Anonymous statistics, once the player said yes (lib/telemetry): the game opened, the panels and requests used.
  useGameTelemetry(state, { panel: left, request: busy?.kind ?? null, timelapse, picture: picture !== null });

  useEffect(() => {
    latest.current = state;
  }, [state]);
  useEffect(() => () => reportsRun.current?.abort(), []);
  // Leaving the game sends it to the cloud (lib/saves.ts), with a change still waiting for its local save, or a new game not written yet.
  useEffect(
    () => () => {
      const unsaved = saveTimer.current;
      const last = latest.current;
      if (unsaved) clearTimeout(unsaved);
      void (async () => {
        if (unsaved && last) await writeSave(last, { cloud: "later" }).catch(() => undefined);
        else await writeHeld(id).catch(() => undefined);
        await sendToCloud(id);
      })();
    },
    [id],
  );

  useEffect(() => {
    let alive = true;
    // A played game the site ships (lib/played.ts) opens from its file when it is not stored: on the demo a reload brings it back as it was.
    const played = playedById(id);
    // The engine names people from the data fetched once (lib/people.ts): the game opens once it has them, or without them
    // if they cannot be fetched.
    Promise.all([loadSave(id), loadPeople().catch(() => undefined)])
      .then(([s]) => s ?? (played ? openPlayed(played, readPreference("locale")).catch(() => null) : null))
      .then((s) => {
        if (!alive) return;
        if (s) {
          // The save's migrations that need no map run now, the rest once the map is here.
          const scenario = scenarioOf(s);
          setState(refreshSave(migrateSave(s, { scenario }), scenario));
          setSelected(s.player);
          // The tutorial has its guide instead of the tour, from the step it was left at.
          setTouring(!tourSeen() && !isTutorial(s));
          const step = isTutorial(s) ? readGuide(s.id) : "off";
          setGuide(step === "off" ? null : GUIDE_STEPS.find((g) => g === step) ?? "welcome");
        } else setMissing(true);
      });
    return () => {
      alive = false;
    };
  }, [id]);

  const scenario = state ? scenarioOf(state) : null;
  const { map, error: mapFailed } = useMap(scenario?.map ?? null);

  // A game just begun comes in memory (lib/saves.ts holdNewGame), whose write began as the page loaded. If that write failed, the
  // game is written again once the map has painted – not before, where on a slow phone it would hold the first picture back – and a
  // second failure is said. The player's first change writes it sooner (persist), as do hiding the tab and leaving.
  const loaded = state !== null;
  useEffect(() => {
    if (!loaded || (!map && !mapFailed)) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // A task after the next frame: the commit that drew the map has been painted by then.
    const frame = requestAnimationFrame(() => {
      timer = setTimeout(() => {
        writeHeld(id).catch(() => setNotice(t("game.saveFailed")));
      }, 0);
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [id, loaded, map, mapFailed, t]);

  /** The guide moves to a step, remembered for this game; the first order's step opens the orders. */
  const guideTo = useCallback(
    (step: GuideStep) => {
      setGuide(step);
      writeGuide(id, step);
      if (step === "order") setLeft("orders");
      // A suggestion is put in once: the next step starts with empty boxes of its own.
      setOrderFill(null);
    },
    [id],
  );
  /** Out of the tutorial: to the front page, which shows from now on. Its game stays among the saves. */
  const skipTutorial = () => {
    finishTutorial();
    writeGuide(id, "off");
    setGuide(null);
    router.push("/");
  };
  /** The tutorial done: the tour it replaces is behind the player too. */
  const finishGuide = () => {
    finishTutorial();
    markTourSeen();
    writeGuide(id, "off");
    setGuide(null);
  };
  // The people a province had when the game began: a map drawn for a later year is scaled to the start date (engine/setup.ts).
  const startScale = useMemo(() => (scenario && map ? peopleScale(scenario, Object.values(map.index.regions)) : null), [scenario, map]);

  // The migrations that need the map run once it is here; a country still without an economy gets one.
  useEffect(() => {
    if (!state || !map || !scenario) return;
    const needsEconomy = Object.values(state.countries).some((c) => !c.economy);
    // A save of the standard map is carried over to the finer one every era plays, whatever its step (engine/refine.ts).
    const refit = needsRefining(state, map.regions);
    if (isMigrated(state) && !needsEconomy && !refit) return;
    const migrated = seedEconomies(fitToMap(migrateSave(state, { scenario, map: { regions: map.regions, byId: map.index.regions } }), scenario, map.regions), map.index.regions);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time upgrade of loaded data
    setState(migrated);
    void writeSave(migrated, { cloud: "later" });
  }, [state, map, scenario]);

  const persist = useCallback(
    async (next: GameState, immediate = false) => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      const run = async () => {
        try {
          await writeSave(next, { cloud: "later" });
        } catch {
          setNotice(t("game.saveFailed"));
        }
      };
      // A game not written yet (lib/saves.ts holdNewGame) is written at the player's first change at once, not 600 ms later: a game played in is never only in memory.
      if (immediate || isHeld(next.id)) await run();
      else saveTimer.current = setTimeout(run, 600);
    },
    [t],
  );

  const update = (next: GameState, immediate = false) => {
    const reported = [...arrived.current.values()].reduce((s, report) => applyMinisterReport(s, report), next);
    const told = [...bios.current.values()].reduce((s, b) => addBio(s, b.name, b.locale, b.text), reported);
    const merged = [...speeches.current.values()].reduce((s, v) => addSpeech(s, v.name, v.locale, v.profile), told);
    latest.current = merged;
    setState(merged);
    void persist(merged, immediate);
  };

  const explain = (error: unknown) => {
    trackError(error instanceof ApiError ? error.code : "client_error");
    if (error instanceof ApiError) {
      if (error.code === "cancelled") return null;
      // The plan's usage limit has its own dialog, with the time until it resets (components/PlanLimitDialog.tsx).
      if (error.code === PLAN_LIMIT_CODE) {
        notePlanLimit(error.resetsAt);
        return null;
      }
      const key = errorKey(error.code);
      return key ? t(key) : error.message || t("error.generic");
    }
    return t("error.generic");
  };


  /**
   * The ways of speaking of people about to speak (engine/speech.ts): each
   * asked for once per person and language, in the background, and no more
   * than SPEECH_PER_TURN in a turn. Nothing waits for them but a minister's
   * view of the turn, which is written in the background anyway; one that
   * fails is not asked for again this session – the person speaks from their
   * traits and manner meanwhile.
   */
  const askSpeech = (names: (string | undefined)[]): Promise<void> => {
    const base = latest.current;
    if (!base || !aiReady) return Promise.resolve();
    if (speechBudget.current.turn !== base.turn) speechBudget.current = { turn: base.turn, left: SPEECH_PER_TURN };
    const wanted = speechWanted(base, names, locale, speechAsked.current, speechBudget.current.left);
    speechBudget.current.left -= wanted.length;
    const asking = wanted.map(async (name) => {
      const key = `${speechKey(base, name)}:${locale}`;
      speechAsked.current.add(key);
      try {
        const { profile } = await requestSpeech(base, name, { locale, model });
        if (!profile) return;
        speeches.current.set(key, { name, locale, profile });
        if (latest.current) update(latest.current, true);
      } catch {
        // Not this time: the person keeps speaking from their traits and manner.
      }
    });
    return Promise.all(asking).then(() => undefined);
  };

  /**
   * The ministers give their views of a turn one after another, in the
   * background: the game goes on meanwhile, and each report lands in its
   * minister's window as it comes. One that fails can be asked for again.
   */
  const writeReports = async (turn: number, ministries: AdvisorId[], fresh = false) => {
    if (!ministries.length) return;
    if (fresh) {
      // A new turn: the reports still owed on the one before are not waited for.
      reportsRun.current?.abort();
      reportsRun.current = null;
      setReporting({});
    }
    const run = (reportsRun.current ??= new AbortController());
    setReporting((r) => ({ ...r, ...Object.fromEntries(ministries.map((m) => [m, { turn, status: "writing", chars: 0 }])) }));
    for (const ministry of ministries) {
      // The minister's own way of speaking first, while it is still to be written (engine/speech.ts).
      if (latest.current && !run.signal.aborted) await askSpeech([officialAt(latest.current, ADVISOR_POST[ministry])?.name]);
      const base = latest.current;
      if (!base || run.signal.aborted) return;
      try {
        const { report } = await requestReport(base, ministry, turn, {
          locale,
          model,
          signal: run.signal,
          onProgress: (chars) => setReporting((r) => (r[ministry] ? { ...r, [ministry]: { ...r[ministry]!, chars } } : r)),
        });
        if (report) {
          arrived.current.set(`${turn}:${ministry}`, report);
          if (latest.current) update(latest.current, true);
        }
        setReporting((r) => Object.fromEntries(Object.entries(r).filter(([m]) => m !== ministry)));
      } catch {
        if (run.signal.aborted) return;
        setReporting((r) => ({ ...r, [ministry]: { turn, status: "failed", chars: 0 } }));
      }
    }
  };

  /**
   * A person's short biography (engine/bios.ts), asked for once per person
   * and language, in the background: the cabinet shows it when it comes.
   */
  const requestBioFor = async (name: string) => {
    const base = latest.current;
    if (!base || !aiReady || bioOf(base, name, locale)) return;
    const key = `${bioKey(base, name)}:${locale}`;
    if (biosAsked.current.has(key)) return;
    biosAsked.current.add(key);
    setBioStatus((s) => ({ ...s, [key]: "loading" }));
    try {
      const { bio } = await requestBio(base, name, { locale, model });
      bios.current.set(key, { name, locale, text: bio });
      if (latest.current) update(latest.current, true);
      setBioStatus((s) => Object.fromEntries(Object.entries(s).filter(([k]) => k !== key)));
    } catch {
      setBioStatus((s) => ({ ...s, [key]: "failed" }));
    }
  };

  /**
   * A turn is written in stages (engine/stages.ts): the story first — the
   * waiting screen gives way to its report as soon as the headline is written,
   * and the narrative fills in as the model writes it (lib/partialStory.ts) —
   * then the world and home side by side, filling the report in. Nothing is applied until all three
   * are in, so the map and the panels change once. A turn cancelled or cut
   * off keeps the stages that landed, and played again for the same state and
   * orders it asks only for the rest.
   */
  const endTurn = async () => {
    if (!state || busy) return;
    const base = state;
    // Standing orders go first, every turn; the turn's own follow. One set to begin later waits, untold (engine/orderMeta.ts).
    const orders = startedOrders(base, [...new Set([...(base.standing ?? []), ...base.draft])]).slice(0, MAX_TURN_ORDERS);
    const controller = new AbortController();
    heldScroll.current = { left: leftScroll.current?.scrollTop ?? 0, right: rightScroll.current?.scrollTop ?? 0 };
    setNotice(null);
    const pending = pendingFor(pendingTurn.current ?? readPendingTurn(base.id), turnKey(base, orders, locale), base.turn);
    pendingTurn.current = pending;
    const landed = () => {
      writePendingTurn(base.id, pending);
      const entry = previewEntry(base, orders, pending.parts);
      setPreview(entry);
      setReport(entry);
      setBusy((b) => (b ? { ...b, stages: missingStages(pending.parts) } : b));
    };
    setBusy({ kind: "turn", chars: 0, startedAt: Date.now(), controller, stages: missingStages(pending.parts) });
    const tally = turnTally(base, model);
    try {
      if (!pending.parts.story) {
        // The story as it is written: the report opens on the headline once, then follows the narrative while it stays open.
        let opened = false;
        const draft = (chars: number, story?: StoryDraft) => {
          setBusy((b) => (b ? { ...b, chars } : b));
          if (!story?.headline) return;
          const entry = previewEntry(base, orders, { story: { headline: story.headline, narrative: story.narrative ?? "", verdicts: [], dropped: 0 } });
          setPreview(entry);
          if (opened) setReport((r) => (r && r.turn === entry.turn && !base.chronicle.some((e) => e.turn === r.turn) ? entry : r));
          else setReport(entry);
          opened = true;
        };
        const { part, usage } = await playTurnStage(base, orders, "story", { locale, model, signal: controller.signal, onProgress: draft });
        tally.add(usage);
        pending.parts.story = part;
        readNewTurn(previewEntry(base, orders, pending.parts), locale);
      }
      landed();
      // The world and home carry the story out side by side; one that fails leaves the other's work kept.
      const story = storyCarry(pending.parts.story);
      const rest = (["world", "home"] as const).filter((stage) => !pending.parts[stage]);
      const settled = await Promise.allSettled(
        rest.map(async (stage) => {
          const { part, usage } = await playTurnStage(base, orders, stage, { locale, model, signal: controller.signal, onProgress: () => {}, story });
          tally.add(usage);
          if (stage === "world") pending.parts.world = part as WorldPart;
          else pending.parts.home = part as HomePart;
          landed();
        }),
      );
      const failed = settled.find((r): r is PromiseRejectedResult => r.status === "rejected");
      if (failed) throw failed.reason;
      const outcome = completeOutcome(pending.parts);
      if (!outcome) throw new ApiError("network_error", "The turn is incomplete.", true);
      pendingTurn.current = null;
      clearPendingTurn(base.id);
      const applied = applyOutcome(base, outcome, orders, new Date(), map?.index.regions ?? null, map?.index.neighbors ?? null);
      // As many ministers report on their own as Settings asks, the most touched by the turn first (engine/reports.ts).
      const next = chooseVoices(applied, applied.turn - 1, voicesFrom(readPreference("reports")));
      const entry = next.chronicle[next.chronicle.length - 1];
      // Reports written for an earlier try at this turn belong to another outcome.
      for (const [key, r] of arrived.current) if (r.turn >= entry.turn) arrived.current.delete(key);
      update(next, true);
      tally.end();
      setSummitQueue(entry.summits ?? []);
      setAutoLive(dueSessions(next, addStep(next.date, next.step, next.hour))[0]?.id ?? null);
      setReport(entry);
      if (!next.defeat || next.defeat.continued) void writeReports(entry.turn, reportsDue(entry), true);
    } catch (error) {
      tally.end(error);
      // The unfinished report closes; it opens again when the turn is played on.
      setReport((r) => (r && r.turn === base.turn && !base.chronicle.some((e) => e.turn === r.turn) ? null : r));
      const message = explain(error);
      if (message) setNotice(message);
    } finally {
      setPreview(null);
      setBusy(null);
    }
  };

  /** Shows a turn's changes on the map and brings them into view, or only some of its provinces (the army tab's front changes). */
  const showOnMap = (entry: ChronicleEntry, regions?: string[]) => {
    const last = state?.chronicle.at(-1)?.turn;
    setMapTurn(entry.turn === last ? null : entry.turn);
    setPulse((p) => p + 1);
    setFocus({ key: Date.now(), regions: regions ?? changedRegions(entry.applied) });
  };

  /** Opens the army tab on its fronts, at a turn's front changes (the report's "see the army tab"); the latest turn's follow new turns. */
  const openFronts = (turn: number) => {
    const last = state?.chronicle.at(-1)?.turn ?? -1;
    setPreference("armySection", "fronts");
    setArmyTurn(turn === last ? null : { turn, at: last });
    setLeft("army");
  };

  const send = async (target: string, message: string) => {
    if (!state || busy) return false;
    // Their leader's own way of speaking, for the letters after this one if it is not written yet (engine/speech.ts).
    void askSpeech([leaderOf(state, target)?.name]);
    const controller = new AbortController();
    setNotice(null);
    setBusy({ kind: "diplomacy", chars: 0, startedAt: Date.now(), controller });
    try {
      const { reply } = await sendDiplomacy(state, target, message, {
        locale,
        model,
        signal: controller.signal,
        onProgress: (chars) => setBusy((b) => (b ? { ...b, chars } : b)),
      });
      update(addDiplomacyExchange(state, target, message, reply), true);
      return true;
    } catch (error) {
      const text = explain(error);
      if (text) setNotice(text);
      return false;
    } finally {
      setBusy(null);
    }
  };

  const ask = async (advisor: AdvisorId, question: string, context?: string) => {
    if (!state || busy) return false;
    void askSpeech([officialAt(state, ADVISOR_POST[advisor])?.name]);
    const controller = new AbortController();
    setNotice(null);
    setBusy({ kind: "advice", advisor, chars: 0, startedAt: Date.now(), controller });
    try {
      const { reply } = await askAdvisor(state, advisor, question, {
        locale,
        model,
        signal: controller.signal,
        onProgress: (chars) => setBusy((b) => (b ? { ...b, chars } : b)),
        context,
      });
      update(takeAdvice(state, advisor, question, reply), true);
      return true;
    } catch (error) {
      const text = explain(error);
      if (text) setNotice(text);
      return false;
    } finally {
      setBusy(null);
    }
  };

  /** A ministry's deputies, named once by the game master; the dice deal the rest (engine/deputies.ts). */
  const setupDeputiesFor = async (advisor: AdvisorId) => {
    if (!state || busy) return;
    const controller = new AbortController();
    setNotice(null);
    setBusy({ kind: "deputies", advisor, chars: 0, startedAt: Date.now(), controller });
    try {
      const { deputies } = await setupDeputies(state, advisor, { locale, model, signal: controller.signal, onProgress: (chars) => setBusy((b) => (b ? { ...b, chars } : b)) });
      update({ ...startDeputies(state, ADVISOR_POST[advisor], { deputies }), updatedAt: new Date().toISOString() }, true);
    } catch (error) {
      const text = explain(error);
      if (text) setNotice(text);
    } finally {
      setBusy(null);
    }
  };

  /** A word in private with a deputy, behind their minister's back. */
  const askDeputy = async (advisor: AdvisorId, deputy: string, question: string) => {
    if (!state || busy) return false;
    void askSpeech([deputyById(state, deputy)?.name]);
    const controller = new AbortController();
    setNotice(null);
    setBusy({ kind: "deputy", advisor, deputy, chars: 0, startedAt: Date.now(), controller });
    try {
      const { reply } = await askAdvisor(state, advisor, question, { locale, model, signal: controller.signal, onProgress: (chars) => setBusy((b) => (b ? { ...b, chars } : b)), deputy });
      update(addDeputyAdvice(state, deputy, question, reply), true);
      return true;
    } catch (error) {
      const text = explain(error);
      if (text) setNotice(text);
      return false;
    } finally {
      setBusy(null);
    }
  };

  /** The parties, the people of the government, or both — whatever is asked and still missing comes in one request. */
  const setupGovernment = async (wanted: ("politics" | "officials")[]) => {
    if (!state || busy) return;
    const parts = [...new Set([...wanted, ...(state.politics?.parties.length ? [] : (["politics"] as const)), ...(state.officials?.length ? [] : (["officials"] as const))])];
    const controller = new AbortController();
    setNotice(null);
    setBusy({ kind: "politics", chars: 0, startedAt: Date.now(), controller });
    try {
      const { politics, officials } = await setupPolitics(state, parts, {
        locale,
        model,
        signal: controller.signal,
        onProgress: (chars) => setBusy((b) => (b ? { ...b, chars } : b)),
      });
      update(seedInterests({ ...state, ...(politics ? { politics } : {}), ...(officials?.length ? { officials } : {}), updatedAt: new Date().toISOString() }), true);
    } catch (error) {
      const text = explain(error);
      if (text) setNotice(text);
    } finally {
      setBusy(null);
    }
  };

  /** The game master describes the player's army as it stands now: its armies, their divisions and where they are. */
  const describeArmy = async () => {
    if (!state || busy) return;
    const controller = new AbortController();
    setNotice(null);
    setBusy({ kind: "army", chars: 0, startedAt: Date.now(), controller });
    try {
      const { organisation } = await learnArmy(state, { locale, model, signal: controller.signal, onProgress: (chars) => setBusy((b) => (b ? { ...b, chars } : b)) });
      update(setArmyOrganisation(state, organisation), true);
    } catch (error) {
      const text = explain(error);
      if (text) setNotice(text);
    } finally {
      setBusy(null);
    }
  };

  /** The player speaks at a meeting held in person; the others answer. */
  // The meeting the player sits at: one opened by hand, or a due one once the turn's report and the records are closed.
  const liveId = live ?? (report === null && summitQueue.length === 0 && !rereading ? autoLive : null);
  // The record on screen: one reread by hand, else the next held while the turn was played.
  const rereadingNow = rereading ?? (summitQueue.length && report === null ? ((state?.summits ?? []).find((s) => s.id === summitQueue[0]) ?? null) : null);
  // A bloc's session reads as the session of that bloc, in the player's language.
  const summitHeading = (s: Summit) => {
    const bloc = s.bloc ? state?.alliances.find((a) => a.id === s.bloc) : undefined;
    return bloc ? t("live.sessionOf", { name: text(bloc.name) }) : s.title;
  };

  const speakLive = async (line: string) => {
    if (!state || busy || !liveId) return false;
    const controller = new AbortController();
    setNotice(null);
    setBusy({ kind: "summit", chars: 0, startedAt: Date.now(), controller });
    try {
      const { lines } = await summitTalk(state, liveId, line, { locale, model, signal: controller.signal, onProgress: (chars) => setBusy((b) => (b ? { ...b, chars } : b)) });
      update(speakAtSummit(state, liveId, { country: state.player, speaker: state.countries[state.player]?.leader ?? "", text: line }, lines), true);
      return true;
    } catch (error) {
      const text = explain(error);
      if (text) setNotice(text);
      return false;
    } finally {
      setBusy(null);
    }
  };

  const finishLive = async () => {
    if (!state || busy || !liveId) return false;
    const controller = new AbortController();
    setNotice(null);
    setBusy({ kind: "summit", chars: 0, startedAt: Date.now(), controller });
    try {
      const { outcome, agreements } = await summitClose(state, liveId, { locale, model, signal: controller.signal, onProgress: (chars) => setBusy((b) => (b ? { ...b, chars } : b)) });
      update(closeSummit(state, liveId, outcome, agreements), true);
      return true;
    } catch (error) {
      const text = explain(error);
      if (text) setNotice(text);
      return false;
    } finally {
      setBusy(null);
    }
  };

  /** The house speaks at a sitting: at its opening (no line) or after the government's speech; the engine applies the sway (engine/parliament.ts). */
  const speakSession = async (from: GameState, id: string, line: string | null) => {
    if (busy) return false;
    const controller = new AbortController();
    setNotice(null);
    setBusy({ kind: "parliament", chars: 0, startedAt: Date.now(), controller });
    try {
      const answer = await sessionTalk(from, id, line, { locale, model, signal: controller.signal, onProgress: (chars) => setBusy((b) => (b ? { ...b, chars } : b)) });
      update(speakInSession(from, id, line, answer), true);
      return true;
    } catch (error) {
      const text = explain(error);
      if (text) setNotice(text);
      return false;
    } finally {
      setBusy(null);
    }
  };

  /** The player brings a motion to parliament: the sitting opens and the house gives its first speeches. */
  const openSitting = (motion: Motion) => {
    if (!state || busy) return;
    const { state: next, session } = convene(state, motion);
    if (!session) return;
    update(next, true);
    setSitting(session.id);
    void speakSession(next, session.id, null);
  };

  /**
   * The interior minister drafts the government's words for a sitting or
   * talks, on request. The draft goes into the player's box to edit and give;
   * it is never said for them. It also stays in the cabinet's thread.
   */
  const draftWords = async (question: string, context: string): Promise<string | null> => {
    if (!state || busy) return null;
    const controller = new AbortController();
    setNotice(null);
    setBusy({ kind: "advice", advisor: "interior", chars: 0, startedAt: Date.now(), controller });
    try {
      const { reply } = await askAdvisor(state, "interior", question, { locale, model, signal: controller.signal, onProgress: (chars) => setBusy((b) => (b ? { ...b, chars } : b)), context });
      update(addAdvice(state, "interior", question, reply), true);
      return reply.answer;
    } catch (error) {
      const text = explain(error);
      if (text) setNotice(text);
      return null;
    } finally {
      setBusy(null);
    }
  };

  const draftForSitting = () => {
    const s = sitting ? state?.politics?.sessions?.find((x) => x.id === sitting) : undefined;
    if (!s || !state) return Promise.resolve(null);
    const name = (party?: string) => state.politics?.parties.find((p) => p.id === party)?.name ?? "chair";
    const context = [
      `The government is at a sitting of parliament on: ${s.motion.kind}${s.motion.law ? ` (${s.motion.law} → ${s.motion.option})` : ""}${s.motion.text ? ` – ${s.motion.text}` : ""}.`,
      "What has been said:",
      ...s.transcript.slice(-10).map((l) => (l.player ? `[GOVERNMENT] ${l.text}` : `[${name(l.party)}] ${l.speaker}: ${l.text}`)),
    ].join("\n");
    return draftWords(t("politics.draft.ask.session"), context);
  };

  const draftForTalks = () => {
    const x = talksOpen ? state?.politics?.talks?.find((y) => y.id === talksOpen) : undefined;
    if (!x) return Promise.resolve(null);
    const context = [`The government is in talks with ${x.counterpart} ("${x.title}", a ${x.with}).`, "What has been said:", ...x.transcript.slice(-10).map((l) => (l.player ? `[GOVERNMENT] ${l.text}` : `[${l.speaker || x.counterpart}] ${l.text}`))].join("\n");
    return draftWords(t("politics.draft.ask.talks"), context);
  };

  /** The player opens talks with a protest's leaders or with plotters, or takes them up again (engine/talks.ts). */
  const startTalks = (kind: Talk["with"], target: string) => {
    if (!state) return;
    const { state: next, talk } = openTalks(state, kind, target);
    if (!talk) return;
    if (next !== state) update(next, true);
    setTalksOpen(talk.id);
  };

  const sayInTalks = async (line: string) => {
    if (!state || busy || !talksOpen) return false;
    const controller = new AbortController();
    setNotice(null);
    setBusy({ kind: "talks", chars: 0, startedAt: Date.now(), controller });
    try {
      const reply = await talksSpeak(state, talksOpen, line, { locale, model, signal: controller.signal, onProgress: (chars) => setBusy((b) => (b ? { ...b, chars } : b)) });
      update(speakInTalks(state, talksOpen, line, reply), true);
      return true;
    } catch (error) {
      const text = explain(error);
      if (text) setNotice(text);
      return false;
    } finally {
      setBusy(null);
    }
  };

  const finishTalks = async () => {
    if (!state || busy || !talksOpen) return false;
    const controller = new AbortController();
    setNotice(null);
    setBusy({ kind: "talks", chars: 0, startedAt: Date.now(), controller });
    try {
      const end = await talksFinish(state, talksOpen, { locale, model, signal: controller.signal, onProgress: (chars) => setBusy((b) => (b ? { ...b, chars } : b)) });
      update(settleTalks(state, talksOpen, end), true);
      return true;
    } catch (error) {
      const text = explain(error);
      if (text) setNotice(text);
      return false;
    } finally {
      setBusy(null);
    }
  };

  const candidatesFor = async (post: OfficialPost, wishes: string): Promise<Candidate[] | null> => {
    if (!state || busy) return null;
    const controller = new AbortController();
    setNotice(null);
    setBusy({ kind: "candidates", chars: 0, startedAt: Date.now(), controller });
    try {
      const { candidates } = await findCandidates(state, post, wishes, {
        locale,
        model,
        signal: controller.signal,
        onProgress: (chars) => setBusy((b) => (b ? { ...b, chars } : b)),
      });
      return candidates;
    } catch (error) {
      const text = explain(error);
      if (text) setNotice(text);
      return null;
    } finally {
      setBusy(null);
    }
  };

  const counts = useMemo(() => {
    const result = new Map<string, number>();
    if (state) for (const r of Object.values(state.regions)) result.set(r.owner, (result.get(r.owner) ?? 0) + 1);
    return result;
  }, [state]);
  const population = useMemo(() => (state ? peopleByOwner(state.regions, map?.index) : new Map<string, number>()), [state, map]);
  const accounts = useMemo(() => (state && map ? nationalAccounts(state, map.index.regions) : null), [state, map]);
  const crises = useMemo(() => (state ? countryCrises(state, state.player, { accounts: accounts?.get(state.player), world: accounts ?? undefined, map: map?.index.regions }) : []), [state, accounts, map]);
  // What a coup's risk is read from, once for the state rather than at each drawing of the card: the land each country has lost, its income against the world's (engine/abroad.ts).
  const coupBooks = useMemo(() => (state ? { lost: lostShares(state, map?.index.regions), income: incomes(state, map?.index.regions) } : null), [state, map]);
  // Fog of war: the selected foreign country as the player's government knows it this turn.
  const borders = useMemo(() => (state && fogOn(state) ? borderingPlayer(state, map?.index.neighbors) : undefined), [state, map]);
  const fogView = useMemo(
    () => (state && fogOn(state) && selected && selected !== state.player && state.countries[selected] ? foreignView(state, selected, { borders, map: map?.index.regions }) : undefined),
    [state, selected, borders, map],
  );
  // The selected country's people (engine/society.ts); another country under fog of war as estimates.
  const society = useMemo(() => {
    if (!state || !map || !selected) return undefined;
    const s = societyOf(state, map.index.regions, selected);
    if (!s) return undefined;
    return fogView ? { society: s, estimates: societyEstimates(state, selected, s, fogView.knowledge.score), level: fogView.knowledge.level } : { society: s };
  }, [state, map, selected, fogView]);
  // The map's diplomatic view: the selected country's friends and foes, or the player's when none is picked.
  const diplomacy = useMemo(() => {
    if (!state) return null;
    const subject = selected && state.countries[selected] ? selected : state.player;
    return { subject, sides: sidesOf(state, subject, { state, borders }) };
  }, [state, selected, borders]);
  // The map before the turn the map shows: its arrows start where each side stood then (engine/history.ts).
  const mapBefore = useMemo(() => {
    if (!state) return undefined;
    const entry = (mapTurn !== null ? state.chronicle.find((e) => e.turn === mapTurn) : undefined) ?? state.chronicle.at(-1);
    return entry ? undoTurn(regionsAfter(state, entry.turn), entry) : undefined;
  }, [state, mapTurn]);
  // The headquarters of the player's armies and fronts as the game master last described them, where they still stand (engine/army.ts).
  const headquarters = useMemo(() => {
    if (!state) return undefined;
    const formations = state.countries[state.player]?.arsenal?.organisation?.formations;
    // A headquarters stands behind the player's lines, never in occupied land (engine/army.ts heldGround).
    const held = heldGround(state);
    const centre = (id: string) => map?.index.regions[id]?.at;
    const ground = (provinces: string[]) => headquartersGround(provinces, held, centre);
    if (!formations?.length) {
      // Not described yet ("Learn about the army"): the formations the engine fights its wars with stand on the map,
      // each at its sector of the front, with its commander (engine/formations.ts).
      const units = state.wars.flatMap((w) =>
        (w.units ?? [])
          .filter((u) => u.tag === state.player)
          .map((u) => ({ name: u.name ?? t("units.army", { n: ordinal(u.n, locale) }), kind: u.kind, divisions: 0, commander: u.commander.name ? knownName(u.commander.name, locale) : undefined, theatre: text(w.name), provinces: ground(u.sector) })),
      );
      const standing = units.filter((u) => u.provinces.length > 0);
      return standing.length ? standing : undefined;
    }
    const own = ownFormation(state);
    return formations
      .filter((f) => f.kind !== "fleet" && f.kind !== "air")
      .map((f) => ({ name: f.name, kind: f.kind, divisions: f.divisions, commander: f.commander, theatre: f.theatre, provinces: ground(f.provinces), own: f === own }))
      .filter((f) => f.provinces.length > 0);
  }, [state, map, t, text, locale]);
  // The people about to speak in what is open – a meeting, a sitting, talks, the letters to a government – get their own way of speaking, once (engine/speech.ts).
  const sceneSpeakers = useMemo(() => {
    if (!state) return "";
    const summit = liveId ? state.summits?.find((s) => s.id === liveId) : undefined;
    const session = sitting ? state.politics?.sessions?.find((s) => s.id === sitting) : undefined;
    const talk = talksOpen ? state.politics?.talks?.find((x) => x.id === talksOpen) : undefined;
    const writingTo = left === "foreign" && foreignSection === "talks" && canWriteLetters(state) && diplomacyTarget && diplomacyTarget !== state.player ? diplomacyTarget : null;
    const names = [...(summit ? summitSpeakers(state, summit) : []), ...(session ? sessionSpeakers(state, session) : []), ...(talk ? talkSpeakers(talk) : []), ...(writingTo ? [leaderOf(state, writingTo)?.name] : [])];
    return names.filter(Boolean).join("\n");
  }, [state, liveId, sitting, talksOpen, left, foreignSection, diplomacyTarget]);
  useEffect(() => {
    if (sceneSpeakers && aiReady) void askSpeech(sceneSpeakers.split("\n"));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- asked once per person; askSpeech keeps no state of its own
  }, [sceneSpeakers, aiReady]);

  if (missing) {
    return (
      <div className="min-h-screen">
        <AppHeader back="/" title={t("nav.home")} />
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          {/* The public demo keeps games only while the page is open. */}
          <p className="text-sm font-medium text-muted">{t(isDemo() ? "demo.gone" : "game.notFound")}</p>
          <div className="mt-6 flex flex-wrap items-start justify-center gap-3">
            <Link href="/" className={`${ui.primary} px-5 py-3 text-sm`}>
              {t("nav.home")}
            </Link>
            <DownloadButton variant="primary" />
          </div>
        </div>
      </div>
    );
  }

  if (!state || !scenario || state.schema !== 2) {
    return (
      <div className="grid min-h-screen place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-accent" />
      </div>
    );
  }

  const player = state.countries[state.player];
  // The union the player's republic is still inside, holding no land of its own yet (engine/republics.ts).
  const insideUnion = player?.dormant ? state.countries[state.unions?.find((u) => !u.end && u.republics.some((r) => r.tag === state.player && !r.end))?.union ?? ""] : undefined;
  const writing = busy?.kind === "turn" && report && !state.chronicle.some((e) => e.turn === report.turn) ? (busy.stages ?? []) : null;
  const shownTurn = (mapTurn !== null ? state.chronicle.find((e) => e.turn === mapTurn) : undefined) ?? state.chronicle.at(-1);
  const nextAt = advance(state.date, state.hour ?? 0, state.step);
  const nextDate = nextAt.date;
  // A game of hours, or one standing at an hour other than midnight, shows the hour beside its dates.
  const hours = showsHour(state);
  // A save from before exile has no mark of it; a country with no land of its own is in exile all the same.
  const exile = player.exile ?? (ownedRegions(state, state.player) === 0 && !player.dormant ? { since: state.date } : undefined);
  // A fallen government or a fallen person waits on the player's choice (engine/fate.ts).
  const lost = awaitingChoice(state);
  const selectedCountry = selected ? state.countries[selected] : null;
  // A player in opposition, a minister or a general does not govern: no cabinet, and the state's panels are only to look at (engine/role.ts, engine/figures.ts).
  const opposition = isOpposition(state);
  const figure = isFigure(state);
  const ruling = governs(state);
  // Letters to governments: the government's, the movement's contacts abroad, the foreign minister's (engine/exile.ts).
  const letters = canWriteLetters(state);
  // A played game (lib/played.ts) says in the demo strip which turns were written for it and who plays on from there.
  const played = playedGameOf(state);
  // The tutorial's first turns, and what is asked before them, are written in advance (engine/tutorial.ts): they need no game master.
  const written = scriptedNow(state);
  const canPlay = aiReady || written;
  const demoNote = played ? t(isDemo() ? "played.banner" : "played.bannerLocal", { date: formatDate(played.to, locale) }) : written ? t("tutorial.note") : undefined;
  const allTabs: { id: LeftPanel; label: string; icon: typeof ScrollText }[] = [
    { id: "orders", label: t("game.tab.orders"), icon: ScrollText },
    // A legal party's own panel is the party's; a movement underground or abroad keeps the opposition's name.
    { id: "opposition", label: t(state.role?.movement?.kind === "party" ? "game.tab.party" : "game.tab.opposition"), icon: Megaphone },
    { id: "post", label: t("game.tab.post"), icon: IdCard },
    { id: "chronicle", label: t("game.tab.chronicle"), icon: Swords },
    { id: "cabinet", label: t("game.tab.cabinet"), icon: Briefcase },
    { id: "politics", label: t("game.tab.politics"), icon: Landmark },
    { id: "foreign", label: t("game.tab.foreign"), icon: Globe },
    { id: "economy", label: t("game.tab.economy"), icon: Coins },
    { id: "army", label: t("game.tab.army"), icon: Crosshair },
    { id: "science", label: t("game.tab.science"), icon: FlaskConical },
  ];
  // Each role its own panel: the opposition's, a minister's or a general's post, or the leader's cabinet.
  const ownTab: LeftPanel = opposition ? "opposition" : figure ? "post" : "cabinet";
  const leftTabs = allTabs.filter((tab) => !(["opposition", "post", "cabinet"] as LeftPanel[]).includes(tab.id) || tab.id === ownTab);
  // A panel the role no longer has (the opposition's after taking power, the cabinet after a fall) gives way to the orders.
  const leftNow: LeftPanel | null = left && !leftTabs.some((tab) => tab.id === left) ? "orders" : left;
  const picked = `${selected ?? ""}|${selectedProvince ?? ""}`;
  // The tutorial's narrators: the minister of each part as the government stands, the post alone while it is vacant.
  const narratorOf: NarratorOf = (advisor) => {
    const o = state.officials?.find((x) => x.post === ADVISOR_POST[advisor]);
    return { title: text(ministryTitle(state, advisor)), ...(o ? { name: o.name, portrait: o.portrait, gender: o.gender } : {}) };
  };
  const rightHidden = hiddenAt !== null && hiddenAt === picked;
  // A tab opens its panel; the open one, pressed again, puts both panels away.
  const toggleTab = (id: LeftPanel) => {
    if (leftNow === id) {
      setLeft(null);
      setHiddenAt(picked);
    } else {
      setLeft(id);
      setHiddenAt(null);
    }
  };
  // Each role its own game (engine/remit.ts): what it governs, plays from the opposition, or only reads; and its own country's figures as it knows them (engine/official.ts).
  const seen = seenEconomy(state);
  const reads = (area: Parameters<typeof accessTo>[1]) => accessTo(state, area) === "read";
  const propose = (words: string, area: Parameters<typeof accessTo>[1]) => update(addProposal(state, words, area), true);
  const withdraw = (id: string) => update(withdrawProposal(state, id), true);
  // Talks with governments live in the foreign policy panel.
  const rightTabs: { id: RightTab; label: string; icon: typeof ScrollText }[] = [{ id: "country", label: t("game.tab.country"), icon: Users }];

  /** Lines from the game master to pick from – names for a rename by order, an order drafted as a decree (engine/suggest.ts) – while one is connected. */
  const suggestLines: Suggest | undefined = aiReady ? async (request) => (await suggest(state, request, { locale, model })).options : undefined;

  /** An order added to the turn from a panel or a minister's draft: once, and while the turn has room. */
  const addOrder = (order: string) => {
    if (state.draft.includes(order) || state.draft.length + (state.standing?.length ?? 0) >= MAX_TURN_ORDERS) return;
    update({ ...state, draft: [...state.draft, order], updatedAt: new Date().toISOString() });
  };

  const endTurnButton = (className: string) => (
    <button type="button" data-tour="end-turn" onClick={canPlay ? endTurn : () => setChoosingMaster(true)} disabled={Boolean(busy) || lost || (!status && !written)} className={`${ui.primary} ${className}`}>
      {busy?.kind === "turn" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
      {t("game.endTurn")}
    </button>
  );

  const screen = (
    <div className="flex h-dvh flex-col overflow-hidden">
      {/* The tab in the player's language, as the header names the game. */}
      <DocumentTitle title={`${state.title || text(player.name)} · ${APP_NAME}`} />
      <AppHeader
        back="/"
        demoNote={demoNote}
        title={
          <span className="flex items-center gap-2">
            <Flag tag={state.player} scenario={state.scenarioId} color={player.color} />
            <span className="truncate">{state.title || text(player.name)}</span>
            <LeaderButton
              state={state}
              onOpen={() => {
                setSelected(state.player);
                setSelectedProvince(null);
                setRight("country");
              }}
              onOpposition={() => setLeft("opposition")}
              onPost={() => setLeft("post")}
            />
          </span>
        }
        subtitle={
          // The date with its hour and the turn are never cut: a phone's header cut the hour of a short turn (16 Nov 2026).
          <span className="@container block tabular-nums">
            {/* A narrow header (a phone): the date in figures; with an hour, the turn on a line of its own. The header's height holds both. */}
            <span className={`block @3xs:hidden ${hours ? "leading-tight" : ""}`}>
              <span className="flex min-w-0">
                {state.title && <span className="min-w-0 truncate">{`${text(player.name)} · `}</span>}
                <span className="shrink-0 whitespace-nowrap">
                  {formatShortDate(state.date, locale)}
                  {hours ? `, ${clockOf(state.hour ?? 0)}` : ` · ${t("game.turn", { n: state.turn })}`}
                </span>
              </span>
              {hours && <span className="block whitespace-nowrap">{t("game.turn", { n: state.turn })}</span>}
            </span>
            {/* A wider one: the name, the date in words and the turn whole, then the date's title and the mode while there is room. */}
            <span className="hidden min-w-0 items-baseline @3xs:flex">
              <span className="shrink-0 whitespace-nowrap">
                {state.title ? `${text(player.name)} · ` : ""}
                {formatAt(state.date, hours ? (state.hour ?? 0) : undefined, locale)} · {t("game.turn", { n: state.turn })}
              </span>
              <span className="min-w-0 truncate @max-md:hidden">
                {" · "}
                {text(scenario.title)} · {t(state.mode === "historical" ? "game.mode.historical" : "game.mode.free")}
              </span>
            </span>
          </span>
        }
        actions={endTurnButton("max-md:hidden px-4 py-2.5 text-xs")}
        trailing={
          // The game master's text can be reported (Microsoft Store policy 11.16).
          <a href={CONTENT_REPORT_URL} target="_blank" rel="noreferrer" className={ui.iconButton} aria-label={t("report.ai")} title={t("report.ai")}>
            <ReportIcon className="h-5 w-5 text-muted group-hover:text-accent" />
          </a>
        }
      />
      {insideUnion ? (
        // A republic still inside its union has no budget or army of its own: its figures are a placeholder, so the bar says why
        // instead of showing GDP $50 million and an army of a thousand (the Junior's live run of 16 November, run 5).
        <div className="relative z-30 border-b border-line sheet">
          <div className="flex h-9 items-center px-3 text-xs font-bold text-muted xl:h-10">{t("bar.insideUnion", { union: text(insideUnion.name) })}</div>
        </div>
      ) : (
        player.economy &&
        (seen ? (
          // A role that does not govern sees the figures it knows, and only the crises anyone can see in the street and the shops.
          <ResourceBar economy={seen.economy} seen={seen.view} crises={crises.filter((c) => c.kind === "street" || c.kind === "shortage")} era={state.scenarioId} unrest={seen.view.unrest.value} />
        ) : (
          <ResourceBar economy={player.economy} accounts={accounts?.get(state.player)} crises={crises} era={state.scenarioId} unrest={state.politics?.unrest} before={state.chronicle.at(-1)?.economy?.before} />
        ))
      )}

      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <nav className="hidden w-[4.5rem] shrink-0 flex-col gap-1 border-r border-line sheet p-1.5 lg:flex" aria-label={t("game.tab.panel")}>
          <TabKeys tabs={leftTabs.map((tab) => tab.id)} onKey={toggleTab} />
          {leftTabs.map(({ id, label, icon: Icon }, i) => (
            <button
              key={id}
              type="button"
              data-tour={`tab-${id}`}
              aria-pressed={left === id}
              aria-keyshortcuts={i < TAB_KEYS ? `F${i + 1}` : undefined}
              onClick={() => toggleTab(id)}
              title={i < TAB_KEYS ? `${label} · F${i + 1}` : label}
              className={`flex flex-col items-center gap-1 rounded-xl px-0 py-2.5 text-[9.5px] font-bold leading-tight tracking-tight transition-all ${left === id ? "bg-ink text-on-ink" : "text-muted hover:bg-page hover:text-ink"}`}
            >
              <Icon className="h-4.5 w-4.5" />
              {/* Whole words only: break-words split «Внутренняя» without a hyphen where the browser has no hyphenation dictionary (the desktop app). */}
              <span className="w-full text-center">{label}</span>
            </button>
          ))}
        </nav>

        {leftNow && (
          <aside
            ref={leftPanel}
            style={leftWidth ? ({ "--left-w": `${leftWidth}px` } as CSSProperties) : undefined}
            className="order-3 flex min-h-0 flex-1 flex-col paper lg:relative lg:order-none lg:w-[var(--left-w,360px)] lg:max-w-[calc(100vw_-_4.5rem_-_30rem)] lg:flex-none lg:border-r lg:border-line xl:w-[var(--left-w,380px)] 2xl:max-w-[calc(100vw_-_4.5rem_-_400px_-_30rem)]"
          >
            <ResizeHandle
              label={t("panel.resize")}
              hint={t("panel.resize.hint")}
              min={LEFT_MIN}
              max={leftWidest}
              onResize={(width) => leftPanel.current?.style.setProperty("--left-w", `${width}px`)}
              onCommit={(width) => setSavedLeftWidth(String(width))}
              onReset={() => {
                leftPanel.current?.style.removeProperty("--left-w");
                setSavedLeftWidth("");
              }}
            />
            <div className="hidden items-center justify-between border-b border-line sheet px-4 py-2.5 lg:flex">
              <span className={ui.label}>{leftTabs.find((x) => x.id === leftNow)?.label}</span>
              <button type="button" onClick={() => setLeft(null)} title={t("panel.close")} aria-label={t("panel.close")} className="rounded-lg p-1 text-muted hover:bg-page hover:text-ink">
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </div>
            {/* Keyed by the tab: each opens at its own top, not where the last one was scrolled to. */}
            <div ref={leftScroll} key={leftNow ?? "closed"} className="min-h-0 flex-1 overflow-y-auto p-4">
            {ruling && !lost && tabAdvisors(leftNow, withSpaceHead(openMinistries(state))).length > 0 && (
              <AdvisorStrip
                key={leftNow}
                state={state}
                advisors={tabAdvisors(leftNow, withSpaceHead(openMinistries(state)))}
                busy={busy?.kind === "advice" && busy.advisor ? { advisor: busy.advisor, chars: busy.chars } : null}
                askDisabled={!canPlay || Boolean(busy)}
                disabled={Boolean(busy)}
                setupBusy={busy?.kind === "politics"}
                onAsk={ask}
                onSetup={() => void setupGovernment(["officials"])}
                onApply={(advisor, at) => update(applyProposal(state, advisor, at), true)}
                onAddOrder={addOrder}
              />
            )}
            {leftNow === "orders" && (
              <OrdersPanel
                orders={state.draft}
                standing={state.standing ?? []}
                previous={state.chronicle.at(-1)?.orders ?? []}
                disabled={Boolean(busy)}
                // Only the turn being played closes the box: during a question to a minister or the opening description the player writes on.
                locked={busy?.kind === "turn"}
                as={state.role?.kind ?? "leader"}
                draftKey={state.id}
                // From the latest state: pinning an order changes both lists in one click. The orders' marks follow them.
                onChange={(draft) => update(carryOrderMeta(latest.current ?? state, { ...(latest.current ?? state), draft, updatedAt: new Date().toISOString() }))}
                onStanding={(standing) => update(carryOrderMeta(latest.current ?? state, { ...(latest.current ?? state), standing, updatedAt: new Date().toISOString() }))}
                badges={(order) => <OrderBadges state={state} order={order} disabled={Boolean(busy)} onOpen={() => setConfiguring(order)} />}
                onConfigure={setConfiguring}
                fill={orderFill}
                onSuggest={suggestLines}
                operationsCount={(state.directives ?? []).filter((d) => d.operation).length}
                operations={
                  !ruling ? undefined : (
                    <OperationsPanel
                      state={state}
                      disabled={Boolean(busy)}
                      onDirectives={(directives) => update({ ...state, directives, updatedAt: new Date().toISOString() })}
                      onConsult={(advisor) => {
                        setConsult((c) => ({ advisor, question: "", n: (c?.n ?? 0) + 1 }));
                        setLeft("cabinet");
                      }}
                    />
                  )
                }
              />
            )}

            {leftNow === "chronicle" && state.chronicle.length > 0 && (
              <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-page p-1">
                {(["ours", "world"] as const).map((view) => (
                  <button
                    key={view}
                    type="button"
                    aria-pressed={chronicleView === view}
                    onClick={() => setChronicleView(view)}
                    className={`rounded-lg px-1 py-2 text-2xs font-bold transition-all ${chronicleView === view ? `${ui.segmentOn} bg-surface shadow-sm` : ui.segmentOff}`}
                  >
                    {t(view === "ours" ? "news.view.ours" : "news.view.world")}
                  </button>
                ))}
              </div>
            )}

            {leftNow === "chronicle" && chronicleView === "world" && state.chronicle.length > 0 && (
              <WorldNews
                state={state}
                index={map?.index ?? null}
                onCountry={(tag) => {
                  setSelected(tag);
                  setSelectedProvince(null);
                  if (tag !== state.player) setDiplomacyTarget(tag);
                  setRight("country");
                  setFocus({ key: Date.now(), country: tag });
                  // Where both side panels do not fit, the country replaces the chronicle, as a click on the map does.
                  if (!window.matchMedia("(min-width: 1536px)").matches) setLeft(null);
                }}
              />
            )}

            {leftNow === "chronicle" &&
              (chronicleView === "ours" || state.chronicle.length === 0) &&
              (state.chronicle.length === 0 ? (
                <p className="rounded-xl border-2 border-dashed border-line px-4 py-8 text-center text-xs font-medium text-muted">{t("game.chronicle.empty")}</p>
              ) : (
                <div className="grid gap-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void sealSave(state).then((sealed) => downloadFile(saveFileName(`${state.scenarioId}-${state.player}`, state.turn), sealed, "application/octet-stream"))}
                      className={`${ui.secondary} px-3 py-2 text-xs`}
                    >
                      <Download className="h-3.5 w-3.5" />
                      {t("game.export.save")}
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadFile(`gulf-of-trump-${state.scenarioId}-${state.player}-chronicle.md`, chronicleMarkdown(state, map?.index ?? null, locale, t, text), "text/markdown")}
                      className={`${ui.secondary} px-3 py-2 text-xs`}
                    >
                      <Download className="h-3.5 w-3.5" />
                      {t("game.export.chronicle")}
                    </button>
                    {map && (
                      <button type="button" onClick={() => setTimelapse(true)} className={`${ui.secondary} px-3 py-2 text-xs`}>
                        <Clapperboard className="h-3.5 w-3.5" />
                        {t("timelapse.open")}
                      </button>
                    )}
                  </div>
                  {[...state.chronicle].reverse().map((entry, i) => {
                    const open = i === 0 ? !openTurns.has(-entry.turn) : openTurns.has(entry.turn);
                    const toggle = () =>
                      setOpenTurns((prev) => {
                        const next = new Set(prev);
                        const key = i === 0 ? -entry.turn : entry.turn;
                        if (next.has(key)) next.delete(key);
                        else next.add(key);
                        return next;
                      });
                    return (
                      <div key={entry.turn} className={`${ui.card} p-4`}>
                        {open ? (
                          <>
                            <TurnReport entry={entry} state={state} index={map?.index ?? null} compact reporting={reporting} onArmy={() => openFronts(entry.turn)} />
                            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                              <button type="button" onClick={toggle} className="text-2xs font-black uppercase tracking-wider text-muted hover:text-accent">
                                {t("game.chronicle.collapse")}
                              </button>
                              {/* The whole report, as it opened at the end of its turn. */}
                              <button type="button" onClick={() => setReport(entry)} className="inline-flex items-center gap-1 text-2xs font-black uppercase tracking-wider text-muted hover:text-accent">
                                <ScrollText className="h-3 w-3" />
                                {t("game.chronicle.full")}
                              </button>
                              {changedRegions(entry.applied).length > 0 && (
                                <button type="button" onClick={() => showOnMap(entry)} className="inline-flex items-center gap-1 text-2xs font-black uppercase tracking-wider text-muted hover:text-accent">
                                  <MapPin className="h-3 w-3" />
                                  {t("chronicle.onMap")}
                                </button>
                              )}
                              {map && (
                                <button type="button" onClick={() => setPicture(entry)} className="inline-flex items-center gap-1 text-2xs font-black uppercase tracking-wider text-muted hover:text-accent">
                                  <ImageIcon className="h-3 w-3" />
                                  {t("share.turn")}
                                </button>
                              )}
                            </div>
                          </>
                        ) : (
                          <button type="button" onClick={toggle} className="block w-full text-left">
                            <div className={`${ui.label} tabular-nums`}>
                              {t("game.turn", { n: entry.turn })} · {formatTurnDay(entry.from, entry.to, entry.hours, locale)}
                            </div>
                            <div className="mt-1 text-sm font-black leading-snug text-ink">{entry.headline}</div>
                            <div className="mt-1 text-2xs font-black uppercase tracking-wider text-muted">{t("game.chronicle.expand")}</div>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}

            {leftNow === "opposition" && opposition && (
              <OppositionPanel
                onSuggest={suggestLines}
                state={state}
                disabled={Boolean(busy) || lost}
                onOrder={addOrder}
                onAbroad={() => update(goAbroad(state), true)}
                onReturn={() => update(returnHome(state), true)}
                onLetters={() => {
                  setForeignSection("talks");
                  setLeft("foreign");
                }}
                onResign={() => update(resign(state), true)}
                onStay={() => update(withdrawResignation(state), true)}
                onOffer={(party) => update(offerCoalition(state, party), true)}
                onDrop={(party) => update(dropCoalition(state, party), true)}
              />
            )}
            {leftNow === "post" && figure && (
              <FigurePanel
                state={state}
                disabled={Boolean(busy) || lost}
                onOrder={addOrder}
                onResign={() => update(resign(state), true)}
                onStay={() => update(withdrawResignation(state), true)}
                onWithdraw={withdraw}
              />
            )}
            {leftNow === "cabinet" && ruling && (
              <CabinetPanel
                onSuggest={suggestLines}
                key={consult?.n ?? 0}
                prefill={consult ?? undefined}
                state={state}
                busy={busy?.kind === "advice" && busy.advisor ? { chars: busy.chars, advisor: busy.advisor } : null}
                disabled={!canPlay}
                onAsk={ask}
                onAddOrder={addOrder}
                onApply={(advisor, at) => update(applyProposal(state, advisor, at), true)}
                onDirectives={(directives) => update({ ...state, directives, updatedAt: new Date().toISOString() })}
                anyBusy={busy ? { kind: busy.kind, chars: busy.chars, advisor: busy.advisor, deputy: busy.deputy } : null}
                onSetup={() => void setupGovernment(["officials"])}
                onSetupDeputies={(advisor) => void setupDeputiesFor(advisor)}
                onAskDeputy={askDeputy}
                onChange={(next) => update(next, true)}
                onFind={candidatesFor}
                onAppoint={(post, person, note) => update(appoint(state, post, person, note), true)}
                reporting={reporting}
                onRequestReport={lost || !(aiReady || scriptedTurn(state, state.chronicle.at(-1)?.turn ?? 0)) ? undefined : (ministry) => void writeReports(state.chronicle.at(-1)?.turn ?? 0, [ministry])}
                bioStatus={bioStatus}
                onRequestBio={(name) => void requestBioFor(name)}
                onRequestSpeech={(name) => void askSpeech([name])}
              />
            )}
            {leftNow === "politics" && (
              <PoliticsPanel
                onSuggest={suggestLines}
                onChange={(next) => update(next, true)}
                state={state}
                busy={busy?.kind === "politics" ? busy : null}
                disabled={!aiReady || Boolean(busy)}
                onLoad={() => void setupGovernment(["politics"])}
                regionName={(id) => (map?.index.regions[id] ? provinceName(map.index.regions[id], locale) : id)}
                onConvene={openSitting}
                onResumeSession={setSitting}
                onTalks={startTalks}
                focusProtest={protestFocus ?? undefined}
                onOrder={(order) => {
                  if (state.draft.includes(order) || state.draft.length + (state.standing?.length ?? 0) >= MAX_TURN_ORDERS) return;
                  update({ ...state, draft: [...state.draft, order], updatedAt: new Date().toISOString() });
                }}
                mode={accessTo(state, "politics")}
                // The people, their classes and how they moved turn by turn, as the role would know them (engine/societyRecord.ts).
                society={map ? <SocietyTab state={state} regions={map.index.regions} /> : undefined}
                // The Olympic Games and the World Cup: the government bids, stays away and sets the money; another role reads (engine/sport.ts).
                sport={
                  state.sport ? (
                    <SportPanel
                      state={state}
                      regions={map?.index.regions}
                      disabled={Boolean(busy) || lost}
                      mode={accessTo(state, "politics") === "govern" ? "govern" : "read"}
                      onState={(next) => update({ ...next, updatedAt: new Date().toISOString() }, true)}
                      onOrder={addOrder}
                    />
                  ) : undefined
                }
              />
            )}
            {/* The interior minister governs politics, yet the motions of state are the leader's: proposed, not brought (engine/remit.ts canPropose). */}
            {leftNow === "politics" && figure && canPropose(state, "politics") && <div className="mt-4"><ProposalBox state={state} area="politics" disabled={Boolean(busy) || lost} onPropose={propose} onWithdraw={withdraw} /></div>}
            {/* A part of the state the role only reads: the figures it knows, never a button that does the government's work. */}
            {(["economy", "army", "science"] as const).map(
              (area) => leftNow === area && reads(area) && <RoleView key={area} state={state} area={area} disabled={Boolean(busy) || lost} onPropose={propose} onWithdraw={withdraw} />,
            )}
            {leftNow === "economy" && !reads("economy") && (
              <EconomyCenter
                state={state}
                accounts={accounts?.get(state.player)}
                regions={map?.index.regions ?? null}
                disabled={Boolean(busy) || lost}
                parts={economyParts(state)}
                seen={seen}
                onBudget={(budget) => update(setBudget(state, budget), true)}
                onSplit={(tilt) => update(setSplit(state, tilt), true)}
                onSign={(offer) => map && update(signOffer(state, offer.id, map.index.regions), true)}
                onDecline={(offer) => update(declineOffer(state, offer), true)}
                onCancel={(id) => update(cancelDeal(state, id), true)}
                onTalks={{
                  counter: (offer, terms) => map && update(counterOffer(state, map.index.regions, offer, terms), true),
                  propose: (talk, terms) => map && update(proposeTerms(state, map.index.regions, talk, terms), true),
                  revise: (id, terms) => map && update(reviseTerms(state, map.index.regions, id, terms), true),
                  accept: (id) => update(acceptTerms(state, id), true),
                  leave: (id) => update(leaveTalks(state, id), true),
                }}
              />
            )}
            {leftNow === "army" && !reads("army") && (
              <ArmyPanel
                onSuggest={suggestLines}
                state={state}
                accounts={accounts?.get(state.player)}
                regions={map?.index.regions}
                index={map?.index ?? null}
                // The leader, a general or the general staff's minister commands the army (engine/remit.ts).
                disabled={Boolean(busy) || lost}
                learning={busy?.kind === "army"}
                onLearn={() => void describeArmy()}
                onShowRegions={(regions) => setFocus({ key: Date.now(), regions })}
                // The turn's front changes light up on the map as the chronicle's "On the map" lights them.
                onShowTurn={(turn, regions) => {
                  const entry = state.chronicle.find((e) => e.turn === turn);
                  if (entry) showOnMap(entry, regions);
                }}
                frontTurn={armyTurn && armyTurn.at === state.chronicle.at(-1)?.turn ? armyTurn.turn : null}
                onFrontTurn={(turn) => setArmyTurn(turn === null ? null : { turn, at: state.chronicle.at(-1)?.turn ?? -1 })}
                onOrder={(order) => {
                  if (state.draft.includes(order) || state.draft.length + (state.standing?.length ?? 0) >= MAX_TURN_ORDERS) return false;
                  update({ ...state, draft: [...state.draft, order], updatedAt: new Date().toISOString() });
                  return true;
                }}
                // Orders to the formations, for the general staff to carry out as it can (engine/formations.ts).
                onArmyOrder={(order) => update(giveArmyOrder(state, order), true)}
                onCancelArmyOrder={(war, unit) => update(withdrawArmyOrder(state, war, unit), true)}
              />
            )}
            {leftNow === "science" && !reads("science") && (
              <SciencePanel
                state={state}
                disabled={Boolean(busy) || lost}
                onShares={(shares) => update({ ...setShares(state, shares), updatedAt: new Date().toISOString() }, true)}
                onState={(next) => update({ ...next, updatedAt: new Date().toISOString() }, true)}
                regions={map?.index.regions}
              />
            )}
            {leftNow === "foreign" && (
              <ForeignPanel
                state={state}
                disabled={Boolean(busy) || lost}
                readOnly={reads("foreign")}
                onPropose={(proposal) => update({ ...state, proposals: [...(state.proposals ?? []), proposal], updatedAt: new Date().toISOString() })}
                onWithdraw={(id) => update({ ...state, proposals: (state.proposals ?? []).filter((p) => p.id !== id), updatedAt: new Date().toISOString() })}
                onSchedule={(summit) => update({ ...state, summits: [...(state.summits ?? []), summit], updatedAt: new Date().toISOString() })}
                onOpenSummit={setRereading}
                onLive={(summit) => setLive(summit.id)}
                onOrder={addOrder}
                onColonyCourse={(colony, course) => update({ ...setColonyCourse(state, colony, course, map?.index ?? null), updatedAt: new Date().toISOString() }, true)}
                // Joint actions with allies: the ally answers at once by the engine's dice (engine/joint.ts).
                onJoint={{
                  propose: (draft) => update(proposeJoint(state, draft, map?.index ?? null), true),
                  answer: (id, yes) => update(answerJointOffer(state, id, yes), true),
                  withdraw: (id) => update(withdrawJoint(state, id), true),
                }}
                section={foreignSection}
                onSection={setForeignSection}
                places={map ? (id) => (map.index.regions[id] ? provinceName(map.index.regions[id], locale) : id) : undefined}
                index={map?.index ?? null}
                talkTarget={diplomacyTarget}
                onTalkTarget={setDiplomacyTarget}
                talking={busy?.kind === "diplomacy" ? busy : null}
                canTalk={canPlay}
                talksOff={!letters}
                onSend={send}
                letterDraft={letterDraft}
              />
            )}
            {leftNow === "foreign" && figure && reads("foreign") && <div className="mt-4"><ProposalBox state={state} area="foreign" disabled={Boolean(busy) || lost} onPropose={propose} onWithdraw={withdraw} /></div>}

            </div>
          </aside>
        )}

        <section ref={mapPanel} data-tour="map" className="relative order-1 h-[42vh] shrink-0 border-b border-line lg:order-none lg:h-auto lg:min-w-0 lg:flex-1 lg:border-b-0">
          {map ? (
            <WorldMap
              // The tutorial's written turns are a week each.
              controls={<TurnLength step={state.step} disabled={Boolean(busy) || written} onStep={(step: TimeStep) => update({ ...state, step, updatedAt: new Date().toISOString() })} />}
              topology={map.topology}
              regions={state.regions}
              countries={state.countries}
              selected={selected}
              selectedProvince={selectedProvince}
              player={state.player}
              era={state.scenarioId}
              year={yearOf(state.date)}
              wars={state.wars}
              protests={state.protests}
              sites={sitesOf(state)}
              onProtest={ruling ? (id) => {
                setProtestFocus({ key: Date.now(), id });
                setLeft("politics");
              } : undefined}
              placeNames={state.placeNames}
              // Every change of the turn, the fronts' movements included: the map draws each as a highlight and an arrow.
              changes={shownTurn ? { key: `${shownTurn.turn}-${pulse}`, applied: shownTurn.applied, before: mapBefore, turn: shownTurn.turn, onLatest: mapTurn !== null ? () => setMapTurn(null) : undefined, onShow: () => showOnMap(shownTurn) } : null}
              headquarters={headquarters}
              focus={focus ?? { key: 0, country: state.player }}
              diplomacy={diplomacy}
              onSelect={(tag, province) => {
                if (!tag) {
                  setSelectedProvince(null);
                  setSelected((now) => now ?? state.player);
                  return;
                }
                // With the talks open, a country picked on the map is the one to write to; the panel stays.
                if (leftNow === "foreign" && foreignSection === "talks" && letters && tag !== state.player) {
                  setDiplomacyTarget(tag);
                  setSelected(tag);
                  setSelectedProvince(province);
                  return;
                }
                setSelected(tag);
                setSelectedProvince(province);
                if (tag !== state.player) setDiplomacyTarget(tag);
                setRight("country");
                // Where both side panels do not fit, the selection replaces the open one.
                if (!window.matchMedia("(min-width: 1536px)").matches) setLeft(null);
              }}
              className="h-full w-full bg-sea map-frame"
            />
          ) : (
            <div className="grid h-full place-items-center">
              <Loader2 className="h-5 w-5 animate-spin text-muted" />
            </div>
          )}

          {notice && (
            <div className="absolute inset-x-3 top-3 z-20 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-bold text-red-700 shadow-lg animate-in fade-in slide-in-from-top-2">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="flex-1">{notice}</span>
              <button type="button" onClick={() => setNotice(null)} className="text-xs font-black uppercase tracking-wider hover:underline">
                ×
              </button>
            </div>
          )}

          {!canPlay && status && !guide && (
            <div className="absolute inset-x-3 bottom-3 z-20 flex flex-wrap items-center gap-3 rounded-2xl border border-amber-500/40 sheet p-3 shadow-lg sm:right-auto">
              <span className="text-sm font-bold text-ink">{t("game.needAi")}</span>
              <GameMasterOffer compact />
            </div>
          )}
          <GameMasterChoice open={choosingMaster} onClose={() => setChoosingMaster(false)} onDemo={() => void endTurn()} />

          {busy?.kind === "turn" && !report && (
            <div className="absolute inset-0 z-30 grid place-items-center bg-page/55 backdrop-blur-[2px] animate-in fade-in">
              <div className={`${ui.card} w-[min(92%,26rem)] p-6 text-center shadow-2xl`}>
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-accent" />
                <div className="mt-4 text-lg font-black text-ink">{t("game.resolving")}</div>
                <div className="mt-1 text-xs font-medium text-muted tabular-nums">
                  {t("game.period", { from: formatAt(state.date, hours ? (state.hour ?? 0) : undefined, locale), to: formatAt(nextDate, hours ? nextAt.hour : undefined, locale) })}
                </div>
                <div className="mt-3 flex justify-center gap-3 text-xs font-bold text-muted">
                  <Elapsed since={busy.startedAt} />
                  {busy.chars > 0 && <span>{t("game.received", { n: busy.chars })}</span>}
                </div>
                {preview && <div className="mt-3 text-xs font-bold text-ink">{t("turn.storyIn")}</div>}
                <div className="mt-5 flex justify-center gap-2">
                  {preview && (
                    <button type="button" onClick={() => setReport(preview)} className={`${ui.primary} px-4 py-2 text-xs`}>
                      {t("game.report.read")}
                    </button>
                  )}
                  <button type="button" onClick={() => busy.controller.abort()} className={`${ui.secondary} px-4 py-2 text-xs`}>
                    {t("game.cancel")}
                  </button>
                </div>
                <TurnQuote date={state.date} />
              </div>
            </div>
          )}
        </section>

        <nav className="order-2 flex gap-1 border-b border-line sheet p-1.5 lg:hidden" role="tablist">
          {[...leftTabs, ...rightTabs].map(({ id, label, icon: Icon }) => {
            const on = left ? left === id : right === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => {
                  if (id === "country") {
                    setLeft(null);
                    setRight(id);
                  } else setLeft(id as LeftPanel);
                }}
                title={label}
                aria-label={label}
                className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-1 py-2 text-2xs font-bold transition-all ${on ? ui.segmentOn : ui.segmentOff}`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 sm:hidden" />
                <span className="hidden truncate sm:inline">{label}</span>
              </button>
            );
          })}
        </nav>

        <aside className={`order-3 min-h-0 flex-1 flex-col paper lg:order-none lg:w-[360px] lg:flex-none lg:border-l lg:border-line xl:w-[400px] ${rightHidden ? "flex lg:hidden" : left ? "hidden 2xl:flex" : "flex"}`}>
          <nav className="hidden gap-1 border-b border-line sheet p-1.5 lg:flex" role="tablist">
            {rightTabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                data-tour={`tab-${id}`}
                type="button"
                role="tab"
                aria-selected={right === id}
                onClick={() => setRight(id as RightTab)}
                className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-1 py-2 text-2xs font-bold transition-all ${right === id ? ui.segmentOn : ui.segmentOff}`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </nav>
          <div ref={rightScroll} className="min-h-0 flex-1 overflow-y-auto p-4">
            {exile && (
              <div className="mb-4 rounded-xl bg-amber-50 p-3 text-xs font-bold text-amber-700">
                <div>
                  {exile.host
                    ? t("game.exileIn", { host: text(state.countries[exile.host]?.name ?? exile.host), date: formatDate(exile.since, locale) })
                    : t("game.exile", { date: formatDate(exile.since, locale) })}
                </div>
                <div className="mt-1 font-medium">{t("game.exileNote")}</div>
              </div>
            )}

            {right === "country" && selectedCountry && (
              <CountryDetails
                // A role that does not govern has its own country's figures along the top as it knows them: the card keeps the truth out, and the weapons unless it commands the army.
                country={selectedCountry.tag === state.player && seen ? { ...selectedCountry, economy: undefined, ...(reads("army") ? { arsenal: undefined } : {}) } : selectedCountry}
                scenario={state.scenarioId}
                regionCount={counts.get(selectedCountry.tag) ?? 0}
                population={map ? population.get(selectedCountry.tag) ?? 0 : undefined}
                accounts={selectedCountry.tag === state.player && seen ? undefined : accounts?.get(selectedCountry.tag)}
                detailed={selectedCountry.tag === state.player && !seen}
                wars={state.wars}
                alliances={state.alliances}
                countries={state.countries}
                isPlayer={selectedCountry.tag === state.player}
                coupRisk={selectedCountry.domestic && !selectedCountry.dormant && (counts.get(selectedCountry.tag) ?? 0) > 0 && coupBooks ? coupRiskIn(state, selectedCountry.tag, coupBooks.lost, coupBooks.income) : undefined}
                plans={state.plans ?? []}
                player={state.player}
                envoys={state.envoys}
                view={fogView}
                society={society}
                laws={selectedCountry.tag === state.player ? (state.politics?.laws ?? null) : undefined}
                strategy={
                  selectedCountry.tag === state.player && governs(state) && !seen
                    ? {
                        date: state.date,
                        choices: () => strategyChoices(state, map?.index.regions, map?.index.neighbors),
                        onAdopt: (choice) => update(adoptStrategy(state, choice, map?.index.regions, new Date(), map?.index.neighbors), true),
                        onAbandon: (index) => update(abandonStrategy(state, index), true),
                        onPromote: (index) => update(promoteStrategy(state, index), true),
                      }
                    : undefined
                }
                provinceKey={selectedProvince}
                province={
                  selectedProvince && map?.index.regions[selectedProvince] && state.regions[selectedProvince] ? (
                    <ProvinceDetails
                      province={map.index.regions[selectedProvince]}
                      region={state.regions[selectedProvince]}
                      countries={state.countries}
                      year={yearOf(state.date)}
                      start={startScale && map.index.regions[selectedProvince].pop !== undefined ? map.index.regions[selectedProvince].pop! * startScale(map.index.regions[selectedProvince].adm0) : undefined}
                      topology={map.topology}
                      era={state.scenarioId}
                      placeNames={state.placeNames}
                    />
                  ) : undefined
                }
                footer={
                  (selectedCountry.tag !== state.player && letters && (
                    <button
                      type="button"
                      onClick={() => {
                        setDiplomacyTarget(selectedCountry.tag);
                        setForeignSection("talks");
                        setLeft("foreign");
                      }}
                      className={`${ui.secondary} w-full py-3 text-sm`}
                    >
                      <MessageSquare className="h-4 w-4" />
                      {t("country.message")}
                    </button>
                  )) ||
                  // The leader may step down: it happens as the next turn is played (engine/fate.ts).
                  (selectedCountry.tag === state.player && ruling && !lost && (
                    <ResignButton
                      resigning={Boolean(state.role?.resigning)}
                      disabled={Boolean(busy)}
                      label={t("leader.resign")}
                      body={t("leader.resign.body")}
                      onResign={() => update(resign(state), true)}
                      onStay={() => update(withdrawResignation(state), true)}
                    />
                  ))
                }
                // A provisional government, a government in exile, or the order to set one up in a country taken (engine/provisional.ts).
                settlement={<SettlementCard state={state} tag={selectedCountry.tag} onOrder={addOrder} disabled={Boolean(busy) || lost || !ruling} />}
              />
            )}
          </div>
        </aside>

        <div className="order-4 border-t border-line sheet p-3 md:hidden">{endTurnButton("w-full py-3.5 text-sm")}</div>
      </main>

      <SummitDialog
        summit={rereadingNow}
        heading={rereadingNow ? summitHeading(rereadingNow) : undefined}
        countries={state.countries}
        scenario={state.scenarioId}
        onClose={() => (rereading ? setRereading(null) : setSummitQueue((q) => q.slice(1)))}
      />

      <LiveSummitDialog
        state={state}
        summit={liveId ? ((state.summits ?? []).find((s) => s.id === liveId) ?? null) : null}
        busy={busy ? { kind: busy.kind, chars: busy.chars, advisor: busy.advisor } : null}
        disabled={!aiReady}
        onSpeak={speakLive}
        onFinish={finishLive}
        onAsk={ask}
        onClose={() => {
          setLive(null);
          setAutoLive(null);
        }}
      />

      <SessionDialog
        state={state}
        session={sitting ? (state.politics?.sessions?.find((s) => s.id === sitting) ?? null) : null}
        busy={busy ? { kind: busy.kind, chars: busy.chars } : null}
        disabled={!aiReady}
        onSpeak={(line) => (sitting ? speakSession(state, sitting, line) : Promise.resolve(false))}
        onVote={() => sitting && update(takeVote(state, sitting), true)}
        onDraft={ruling ? draftForSitting : undefined}
        onClose={() => setSitting(null)}
      />

      <TalkDialog
        talk={talksOpen ? (state.politics?.talks?.find((x) => x.id === talksOpen) ?? null) : null}
        busy={busy ? { kind: busy.kind, chars: busy.chars } : null}
        disabled={!aiReady}
        onSay={sayInTalks}
        onFinish={finishTalks}
        onDraft={draftForTalks}
        onClose={() => setTalksOpen(null)}
      />

      {guide && isTutorial(state) && (
        <Guide
          narrator={narratorOf}
          step={guide}
          progress={{
            draft: state.draft.length,
            played: state.chronicle.length,
            turnBusy: busy?.kind === "turn",
            reportOpen: report !== null,
            left: leftNow,
            advice: Object.values(state.advice ?? {}).reduce((n, thread) => n + (thread ?? []).filter((m) => m.from === "player").length, 0),
            letters: Object.values(state.diplomacy).reduce((n, thread) => n + thread.filter((m) => m.from === "player").length, 0),
            ready: aiReady,
          }}
          briefing={text(scenario.briefing)}
          country={text(player.name)}
          chatgpt={chatgpt}
          suggestions={{
            order: TUTORIAL_SUGGESTIONS.order[locale],
            question: TUTORIAL_SUGGESTIONS.question[locale],
            letter: TUTORIAL_SUGGESTIONS.letter.text[locale],
            ideas: TUTORIAL_SUGGESTIONS.ideas.map((idea) => idea[locale]),
          }}
          onStep={guideTo}
          onUse={(what, value = "") => {
            if (what === "order") {
              setLeft("orders");
              setOrderFill({ text: value, n: Date.now() });
            } else if (what === "question") {
              setConsult((c) => ({ advisor: "military", question: value, n: (c?.n ?? 0) + 1 }));
              setLeft("cabinet");
            } else if (what === "letter") {
              const to = TUTORIAL_SUGGESTIONS.letter.to;
              setDiplomacyTarget(to);
              setSelected(to);
              setForeignSection("talks");
              setLeft("foreign");
              setLetterDraft({ target: to, text: value, n: Date.now() });
            } else if (what === "signIn") openAppDialog("settings");
            else setDemo(true);
          }}
          onSkip={skipTutorial}
          onFinish={finishGuide}
        />
      )}

      {touring && (
        <Tour
          scenario={state.scenarioId}
          country={text(player.name)}
          opposition={!ruling}
          narrator={ruling ? narratorOf : undefined}
          onClose={() => setTouring(false)}
        />
      )}

      <VoiceLayer />

      <DefeatDialog
        state={state}
        onContinue={() => update(withCountry(state), true)}
        onOpposition={() => {
          update(intoOpposition(state), true);
          setLeft("opposition");
        }}
        onExile={() => {
          update(intoExile(state), true);
          setLeft("opposition");
        }}
      />

      <FallDialog
        state={state}
        onChoose={(choice) => {
          const next = afterFall(state, choice);
          update(next, true);
          setLeft(next.role?.kind === "opposition" ? "opposition" : next.role?.kind === "leader" ? "orders" : "post");
        }}
      />

      <Dialog
        open={report !== null && !rereading && !lost}
        tourId="report"
        onClose={() => {
          setReport(null);
          setPulse((p) => p + 1);
        }}
        wide
        title={t("game.report")}
        footer={
          writing ? (
            // The rest of the turn is still being written: how long, what is left, and a way to stop.
            <div className="flex items-center gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-2 text-xs font-bold text-muted">
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent" />
                <span className="min-w-0 truncate">{writing.length ? t("turn.stages.writing", { list: writing.map((s) => t(`turn.stage.${s}` as MessageKey)).join(", ") }) : t("turn.stages.counting")}</span>
                {busy && <Elapsed since={busy.startedAt} />}
              </div>
              <button type="button" onClick={() => busy?.controller.abort()} className={`${ui.secondary} shrink-0 px-4 py-2.5 text-xs`}>
                {t("game.cancel")}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setReport(null);
                setPulse((p) => p + 1);
              }}
              className={`${ui.primary} w-full py-3 text-sm`}
            >
              {t("game.report.close")}
            </button>
          )
        }
      >
        {/* The entry as it stands now: the ministers' reports come in while it is open, and a turn still being written fills in. */}
        {report && (
          <TurnReport
            entry={state.chronicle.find((e) => e.turn === report.turn) ?? report}
            state={state}
            index={map?.index ?? null}
            reporting={reporting}
            pending={writing ?? undefined}
            // The fronts are told in the army tab: the report closes onto its fronts and that turn's changes.
            onArmy={
              writing
                ? undefined
                : () => {
                    setReport(null);
                    setPulse((p) => p + 1);
                    openFronts(report.turn);
                  }
            }
          />
        )}
      </Dialog>

      {/* The Store copy's request for a review, after half an hour of play – never over a turn, its report, the tour or the tutorial. */}
      <ReviewPrompt quiet={Boolean(busy) || report !== null || touring || isTutorial(state)} />

      {configuring && (state.draft.includes(configuring) || (state.standing ?? []).includes(configuring)) && (
        <OrderModifiersDialog
          key={configuring}
          state={state}
          order={configuring}
          onClose={() => setConfiguring(null)}
          onSave={(change) => {
            update(modifyOrder(state, configuring, change));
            setConfiguring(null);
          }}
        />
      )}

      {picture && map && <SharePicture key={picture.turn} state={state} entry={picture} topology={map.topology} onClose={() => setPicture(null)} />}
      {timelapse && map && <Timelapse state={state} topology={map.topology} onClose={() => setTimelapse(false)} />}
    </div>
  );
  // People without a portrait dress for the game's year.
  return (
    <PortraitYear.Provider value={yearOf(state.date)}>
      <PortraitImages.Provider value={state.portraitImages}>{screen}</PortraitImages.Provider>
    </PortraitYear.Provider>
  );
}

