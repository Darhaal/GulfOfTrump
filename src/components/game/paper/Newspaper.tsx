"use client";

import { ArrowLeft, ArrowRight, ChevronDown, Loader2, Lock, MapPin } from "lucide-react";
import { Fragment, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ui } from "@/components/ui/classes";
import SpeakButton from "@/components/voice/SpeakButton";
import { ADVISOR_TITLES, type AdvisorId } from "@/engine/advisors";
import { formatAt, formatDate, formatMonth } from "@/engine/calendar";
import { ministryTitle } from "@/engine/ministries";
import type { HomeFigure } from "@/engine/official";
import { PAPER_PAGES_MIN } from "@/engine/paper";
import { provisionBooks, provisionOf } from "@/engine/provision";
import { cityLabel, regionLabel, withinLabel } from "@/engine/provinces";
import type { TurnArea } from "@/engine/stages";
import type { AppliedChange, ChronicleEntry, GameState, MapIndex, MinistryReport, RoutineAct } from "@/engine/types";
import type { MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/useI18n";
import type { ReportStatus } from "../CabinetPanel";
import { describeChange } from "../changes";
import { MarkedText, useGameMarker } from "../Marked";
import { routineLine } from "../MinisterRoutine";
import { FIGURE_LABEL } from "../RoleView";
import { ChangeList, speakerOf } from "../TurnReport";
import { buildPaper, holdsTurn, WORLD_NOTES, type AbroadQuote, type Paper, type PaperArticle, type PaperDecision, type PaperFigure, type PaperPage, type PriceLine } from "./build";
import { paperFont } from "./font";
import Halftone from "./Halftone";
import { PHOTOS_READY, photoCaption, photoSrc, type PhotoKind } from "./photos";
import { figureParts, typeset } from "./typeset";

/** A rule between the columns of type, as a newspaper sets them. */
const COLUMN_RULE = "[column-rule:1px_solid_var(--color-divider)]";
/**
 * The narrowest column set justified, in rem (PM, 1 December): a column of 320px or less – the one under the front's
 * photo among them – stays ragged, as justifying it opens holes between the words.
 */
const JUSTIFY_FROM = 20.25;
/**
 * Whether an article's text is set justified: only where its column is JUSTIFY_FROM wide or more. The article's width
 * in rem sets how many columns the text runs in, up to `most`: two from 28rem (@md), three from 42rem (@2xl), with a
 * column rule's gap of 1.25rem between them.
 */
function justifies(width: number, most: 1 | 2 | 3): boolean {
  if (!width) return false;
  const n = most === 3 && width >= 42 ? 3 : most >= 2 && width >= 28 ? 2 : 1;
  return (width - (n - 1) * 1.25) / n >= JUSTIFY_FROM;
}
/**
 * A lead's photo on a wide sheet, as wide as a paper prints it (owner, 1 December): the front's main story about two
 * fifths of the 790px sheet, an inner page's lead about a third. In rem, and never more than two fifths of the text.
 */
const PHOTO_WIDTH = { front: 20, lead: 16.25 } as const;
const PHOTO_FLOAT = { front: "md:@2xs:w-[min(20rem,40%)]", lead: "md:@2xs:w-[min(16.25rem,33.333%)]" } as const;
/**
 * How a long lead with a photo is set on a wide sheet: in two or three even columns, the photo one column wide, when a
 * column comes within 15% of the photo's width; otherwise the photo heads a track of its own, the first paragraphs
 * under it and the rest of the text beside it – where the track comes nearer the photo's width than a column does and
 * leaves the text a column of 17rem (a lead beside a column is too narrow for one: its photo stays a column wide).
 */
function photoSetting(width: number, photo: number): { columns: 2 | 3 } | { track: number } {
  const column = (n: number) => (width - (n - 1) * 1.25) / n;
  const n: 2 | 3 = Math.abs(column(3) - photo) < Math.abs(column(2) - photo) ? 3 : 2;
  const off = Math.abs(column(n) - photo);
  if (off <= photo * 0.15) return { columns: n };
  const track = Math.min(photo, width * 0.4);
  return width - track - 1.25 >= 17 && Math.abs(track - photo) < off ? { track } : { columns: n };
}
/** About how tall paragraphs of the stories' type run `width` rem wide, in rem: some 1.75 characters a rem, 1.54rem a line. */
const textHeight = (paragraphs: string[], width: number) => paragraphs.reduce((sum, p) => sum + Math.ceil(p.length / (width * 1.75)) * 1.54 + 0.5, 0);
/** How many paragraphs run under the photo in its track, so that the two tracks end about level (the last ones when the photo stands inside). */
function underPhoto(paragraphs: string[], track: number, text: number, inside: boolean): number {
  const photo = track * 0.75 + 2.25;
  let best = 0;
  let tallest = Infinity;
  for (let k = 0; k < paragraphs.length; k++) {
    const cut = inside ? paragraphs.length - k : k;
    const under = inside ? paragraphs.slice(cut) : paragraphs.slice(0, cut);
    const beside = inside ? paragraphs.slice(0, cut) : paragraphs.slice(cut);
    const height = Math.max(photo + textHeight(under, track), textHeight(beside, text));
    if (height < tallest - 0.01) [best, tallest] = [k, height];
  }
  return best;
}
/**
 * Justified type, its lines broken plainly: "pretty" lengthens a short last line by shortening the line before it,
 * which justification then stretches.
 */
const JUSTIFIED = "text-justify text-wrap";

/** An element's width in rem (to a quarter), as it is laid out now; 0 until it is. */
function useRemWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const watch = new ResizeObserver(([e]) => setWidth(Math.round((e.contentRect.width / rem) * 4) / 4));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [ref, width] as const;
}
/** A drop cap: the first letter of a long story, three lines high. */
const DROP_CAP = "first-letter:float-left first-letter:mr-1.5 first-letter:text-[3.25rem] first-letter:font-bold first-letter:leading-[0.8] first-letter:text-ink";
/** How long a sheet takes to turn, the half of the turn a reader sees (owner: «листать с анимацией короткой»). */
const TURN_MS = 300;
/** How long the wheel falls still, in frames drawn, before a new gesture begins; a trackpad's inertia has no gaps. */
const SWIPE_GAP_MS = 200;
/** How far a gesture goes sideways before the page turns. */
const SWIPE_PX = 80;
/** How far a gesture goes before its way is locked, and how much more sideways than up and down it must go to turn. */
const SWIPE_AXIS_PX = 8;
const SWIPE_SIDEWAYS = 1.2;

/** Whether something under the pointer, below `stop`, can still scroll sideways the way the wheel goes. */
function scrollsSideways(from: Element, dx: number, stop: Element | null): boolean {
  for (let el: Element | null = from; el && el !== stop; el = el.parentElement) {
    if (el.scrollWidth <= el.clientWidth) continue;
    const { overflowX } = getComputedStyle(el);
    if (overflowX !== "auto" && overflowX !== "scroll") continue;
    if (dx > 0 ? el.scrollLeft + el.clientWidth < el.scrollWidth - 1 : el.scrollLeft > 0) return true;
  }
  return false;
}

const REDUCED = "(prefers-reduced-motion: reduce)";
function watchReduced(change: () => void) {
  const media = window.matchMedia(REDUCED);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}
const useReduced = () => useSyncExternalStore(watchReduced, () => window.matchMedia(REDUCED).matches, () => false);

/** A figure in the interface's units: money, people, a share of 100 or a percentage. */
function useFigure() {
  const { moneyFine, money, people, num } = useI18n();
  return (k: HomeFigure, n: number) =>
    k === "gdp" || k === "debt" || k === "reserves" ? moneyFine(n) : k === "balance" ? `${n < 0 ? "−" : "+"}${money(Math.abs(n))}` : k === "troops" ? people(n) : k === "unrest" ? `${Math.round(n)}/100` : `${num(n)}%`;
}

/** Which way a figure goes bad: prices, joblessness, debt and unrest up; output, growth, reserves, the balance and the army down. */
const WORSE_UP: ReadonlySet<HomeFigure> = new Set<HomeFigure>(["inflation", "unemployment", "debt", "unrest"]);

/** How far the truth is from the printed figure, in the figure's units («+2,9 п.», «−$140 млн»), and whether it is worse. */
function useGap() {
  const { t, moneyFine, people, num } = useI18n();
  return (k: HomeFigure, printed: number, truth: number) => {
    const d = truth - printed;
    if (Math.abs(d) < (k === "unrest" ? 0.5 : 0.05)) return null;
    const a = Math.abs(d);
    const size = k === "gdp" || k === "debt" || k === "reserves" || k === "balance" ? moneyFine(a) : k === "troops" ? people(a) : k === "unrest" ? num(Math.round(a)) : t("paper.secret.points", { n: num(a) });
    return { text: typeset(`${d < 0 ? "−" : "+"}${size}`), worse: WORSE_UP.has(k) ? d > 0 : d < 0 };
  };
}

/** The paper's text between the marks, typeset, its figures (losses, prices, shares) in semi-bold for play (owner, 1 December). */
function figured(text: string, justified = false): ReactNode {
  return figureParts(typeset(text, justified)).map((p, i) =>
    p.figure ? (
      <span key={i} className="font-semibold text-ink">
        {p.text}
      </span>
    ) : (
      <Fragment key={i}>{p.text}</Fragment>
    ),
  );
}

/**
 * How a page is set, as the left or the right page it was in round 2's spreads: odd pages as left-hand ones, even as
 * right-hand. The paper now opens on one page at a time (owner, 1 December: «по одной как газета»), but each page
 * keeps its own setting: its number at the outer edge, its lead across the page or beside a column, its photo higher
 * or lower.
 */
type Side = "left" | "right";
const sideOf = (n: PaperPage): Side => (n % 2 === 1 ? "left" : "right");

/** A line of "today in this issue": a later page's headline and its number. */
interface IndexLine {
  n: PaperPage;
  headline?: string;
  setting: boolean;
  secret?: boolean;
}

/**
 * The paper's name across the whole width of the front page, in any language. Its width is measured once at 100px; the
 * size that fills the page follows as a share of the page's width (cqi), so it holds at any width and on the leaf.
 */
function Nameplate({ title }: { title: string }) {
  const name = useRef<HTMLHeadingElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = probe.current;
    let live = true;
    const fit = () => {
      if (live && el?.offsetWidth && name.current) name.current.style.fontSize = `${9900 / el.offsetWidth}cqi`;
    };
    fit();
    document.fonts?.ready.then(fit, () => undefined);
    return () => {
      live = false;
    };
  }, [title]);
  return (
    <h2 ref={name} className="relative whitespace-nowrap text-center text-6xl font-bold leading-[0.95] tracking-tight text-ink">
      {title}
      {/* Its own tracking: an em's spacing is inherited as the name's pixels, which would measure it short at 100px. */}
      <span ref={probe} aria-hidden className="invisible absolute left-0 top-0 text-[100px] tracking-tight">
        {title}
      </span>
    </h2>
  );
}

/**
 * The front page's head, in the owner's order (1 December): the paper's name alone across the page; right under it the
 * issue, the country and the date with what kind of press it is («одобрено цензурой»); then "today in this issue"
 * across the page, whole headlines in two or three columns with their pages, each line turning to its page. `room`: the
 * lines it keeps room for, each as long as three, while the paper is written; `keep`: it never grows shorter. In one
 * column (a phone) the list folds into a line of its own height and opens on a tap – nothing above the front page's lead
 * grows while the paper is written, and no room stands empty (PM, 19 December). It counts the pages only once the paper
 * is laid out for good: while it is written a spinner says more is coming, and no number shows that could later fall.
 */
function Masthead({ entry, state, paper, contents, room, keep, writing, onPage }: { entry: ChronicleEntry; state: GameState; paper: Paper; contents: IndexLine[]; room: number; keep: boolean; writing: boolean; onPage: (n: PaperPage) => void }) {
  const { t, text, locale } = useI18n();
  const [unfolded, setUnfolded] = useState(false);
  const listId = useId();
  const printedPages = paper.sheets.filter((s) => !s.setting).length;
  // The list as tall as it has been, while it is kept: lines cut at the end, or longer than the room, leave it standing.
  const listRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    if (!keep) {
      el.style.minHeight = "";
      return;
    }
    let most = 0;
    const watch = new ResizeObserver(() => {
      const h = el.getBoundingClientRect().height;
      if (h > most + 0.5) {
        most = h;
        el.style.minHeight = `${h}px`;
      }
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [keep]);
  return (
    <header>
      <Nameplate title={t("paper.title")} />
      <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-y border-ink py-1 text-xs font-medium text-muted tabular-nums">
        <span className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="whitespace-nowrap">{t("paper.issue", { n: entry.turn })}</span>
          <span aria-hidden>·</span>
          <span className="text-ink">{text(state.countries[state.player]?.name ?? state.player)}</span>
          <span aria-hidden>·</span>
          <span className="whitespace-nowrap">{formatAt(entry.to, entry.hours?.[1], locale)}</span>
        </span>
        <span className="italic">{t(`paper.press.${paper.press}` as MessageKey)}</span>
      </div>
      {(contents.length > 0 || room > 0) && (
        <nav aria-label={t("paper.today")} className={`mt-3 border border-ink px-3 pt-1.5 ${unfolded ? "pb-2" : "pb-1.5 @md:pb-2"}`}>
          <div className="hidden border-b border-ink pb-1 text-center text-sm font-bold text-ink @md:block">{t("paper.today")}</div>
          <button
            type="button"
            aria-expanded={unfolded}
            aria-controls={listId}
            onClick={() => setUnfolded((u) => !u)}
            className={`flex w-full items-center justify-center gap-1.5 whitespace-nowrap text-sm font-bold text-ink @md:hidden ${unfolded ? "border-b border-ink pb-1" : ""}`}
          >
            <span className="min-w-0 truncate">
              {t("paper.today")}
              {!writing && printedPages > 0 && <span className="font-medium text-muted tabular-nums"> · {t("paper.today.pages", { n: printedPages })}</span>}
            </span>
            {writing && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-muted" />}
            <ChevronDown className={`h-4 w-4 shrink-0 text-muted transition-transform ${unfolded ? "rotate-180" : ""}`} />
          </button>
          <div ref={listRef} id={listId} className={`mt-2 ${unfolded ? "grid" : "hidden @md:grid"}`}>
          <ul className={`col-start-1 row-start-1 gap-5 @md:columns-2 @2xl:columns-3 ${COLUMN_RULE}`}>
            {contents.map((it, i) => (
              <li key={`${it.n}-${i}`} className="mb-1.5 break-inside-avoid">
                <button type="button" onClick={() => onPage(it.n)} className="group flex w-full items-baseline gap-2 text-left">
                  <span className={`min-w-0 flex-1 text-[0.8rem] font-semibold leading-snug hyphens-manual ${it.setting ? "text-muted" : "text-ink"} group-hover:underline group-hover:decoration-line group-hover:underline-offset-2`}>
                    {it.secret ? (
                      <span className="inline-flex items-center gap-1">
                        <Lock className="h-3 w-3 text-muted" />
                        {t("paper.secret.for")}
                      </span>
                    ) : it.setting ? (
                      t("paper.setting")
                    ) : (
                      typeset(it.headline ?? "")
                    )}
                  </span>
                  <span className="shrink-0 text-xs font-bold tabular-nums text-ink">{it.n}</span>
                </button>
              </li>
            ))}
          </ul>
          {/* The room kept: as many lines of three, unseen, in the same columns – the list as tall as it can grow. Not in one column: the list is folded there, and opened by the reader it may grow. */}
          {room > 0 && (
            <ul aria-hidden className="invisible col-start-1 row-start-1 hidden gap-5 @md:block @md:columns-2 @2xl:columns-3">
              {Array.from({ length: room }, (_, i) => (
                <li key={i} className="mb-1.5 h-[3lh] break-inside-avoid text-[0.8rem] leading-snug" />
              ))}
            </ul>
          )}
          </div>
        </nav>
      )}
      <div className="mt-3 border-t-[3px] border-double border-ink" />
    </header>
  );
}

/** An inner page's head: the paper, the issue and the date, the page's number at its outer edge; no section's name. */
function RunningHead({ entry, n }: { entry: ChronicleEntry; n: PaperPage }) {
  const { t, locale } = useI18n();
  const side = sideOf(n);
  const number = <span className="shrink-0 font-bold text-ink">{n}</span>;
  return (
    <header className="flex items-baseline justify-between gap-3 border-b border-ink pb-1 text-xs font-medium text-muted tabular-nums">
      {side === "left" && number}
      <span className={`min-w-0 truncate ${side === "left" ? "text-right" : ""}`}>
        <span className="font-bold text-ink">{t("paper.title")}</span> · {t("paper.issue", { n: entry.turn })} · {formatAt(entry.to, entry.hours?.[1], locale)}
      </span>
      {side !== "left" && number}
    </header>
  );
}

/**
 * A press photo in a column's width: the outcome's grey photo printed under a halftone screen (Halftone), a flat tone
 * while it loads or for a kind with no photo – never a stand-in picture – and the outcome named under it.
 */
function PhotoBlock({ kind }: { kind: PhotoKind }) {
  const { t } = useI18n();
  const caption = t(photoCaption(kind));
  return (
    <figure className="break-inside-avoid">
      {PHOTOS_READY.has(kind) ? (
        <div role="img" aria-label={caption} className="relative aspect-[4/3] overflow-hidden bg-divider">
          <Halftone src={photoSrc(kind)} />
        </div>
      ) : (
        <div role="img" aria-label={caption} className="aspect-[4/3] bg-divider" />
      )}
      <figcaption className="mt-1 text-xs italic leading-snug text-muted">{typeset(caption)}</figcaption>
    </figure>
  );
}

/** An article's figures, as the paper prints them, against the period's start. */
function Figures({ figures }: { figures: PaperFigure[] }) {
  const { t } = useI18n();
  const fmt = useFigure();
  if (!figures.length) return null;
  return (
    <dl className="grid gap-x-4 gap-y-1 @md:grid-cols-2">
      {figures.map((f) => (
        <div key={f.key} className="flex items-baseline justify-between gap-2 border-b border-divider py-1 text-xs">
          <dt className="text-muted">{t(FIGURE_LABEL[f.key])}</dt>
          <dd className="font-bold tabular-nums text-ink">
            {f.printed === undefined ? (
              <span className="font-normal italic text-muted">{t("paper.figure.secret")}</span>
            ) : f.before !== undefined && f.before !== f.printed ? (
              <>
                <span className="font-normal text-muted">{fmt(f.key, f.before)} → </span>
                {fmt(f.key, f.printed)}
              </>
            ) : (
              fmt(f.key, f.printed)
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** An article's place on the map, and the page it was read on to come back to. */
type OnMap = { regions?: string[]; country?: string; page?: PaperPage };

/** How an article is set: the front page's main story, a page's lead, or a small article beside it. */
type Setting = "front" | "lead" | "note";
const HEADLINE: Record<Setting, string> = {
  front: "text-[1.9rem] leading-[1.08] @md:text-[2.3rem]",
  lead: "text-2xl leading-[1.12] @md:text-[1.65rem]",
  note: "text-[1.05rem] leading-snug",
};

/**
 * One article: a bold headline, the text in narrow ruled columns as its length carries, and the lead's photo as wide
 * as a paper prints it, the text running round it by columns – at the top of the text, or further in on a page set the
 * other way; on a phone the photo takes the column's whole width. The headline itself opens what the article rests on: the figures,
 * the places on the map and the countries. A digest of short notes may run with no headline (PM, 1 December: no
 * section's name), its place on the map under it.
 */
function Article({ article, state, set, photoAt = "top", open, onToggle, onMap }: { article: PaperArticle; state: GameState; set: Setting; photoAt?: "top" | "inside"; open: boolean; onToggle: () => void; onMap?: (where: OnMap) => void }) {
  const { t } = useI18n();
  const marker = useGameMarker(state);
  const paragraphs = (article.body ?? "").split(/\n{1,}/).filter(Boolean);
  const long = paragraphs.join(" ").length;
  const columns = set !== "note" && long > 520;
  const titled = Boolean(article.headline);
  const hasDetails = titled && Boolean(article.figures?.length || article.facts?.length || article.regions?.length || article.countries?.length || article.folded?.length);
  const where = article.regions?.length ? { regions: article.regions } : article.countries?.length ? { country: article.countries[0] } : null;
  const drop = set !== "note" && long > 280;
  const headline = typeset(article.headline);
  const inside = photoAt === "inside";
  const [box, width] = useRemWidth<HTMLElement>();
  const wide = width >= 18 && window.matchMedia("(min-width: 768px)").matches;
  // On a wide sheet the photo is as wide as a paper prints it (PHOTO_WIDTH): a long lead is set by photoSetting, a
  // short one runs round its photo. On a phone the photo takes the column's whole width.
  const size = set === "front" ? "front" : "lead";
  const setting = set !== "note" && article.photo && columns && wide && width >= 28 ? photoSetting(width, PHOTO_WIDTH[size]) : null;
  const track = setting && "track" in setting ? setting.track : 0;
  const count = setting && "columns" in setting ? setting.columns : 0;
  const float = inside ? "md:@2xs:float-right md:@2xs:ml-4" : "md:@2xs:float-left md:@2xs:mr-4";
  const photo =
    set !== "note" && article.photo ? (
      <div className={`mb-3 ${setting ? "" : `${PHOTO_FLOAT[size]} ${float} ${columns ? "md:@md:float-none md:@md:m-0 md:@md:mb-3 md:@md:w-auto" : ""}`}`}>
        <PhotoBlock kind={article.photo} />
      </div>
    ) : null;
  // Justified where a column is wide enough: beside a floating photo the text has what the photo leaves it.
  const floats = Boolean(photo) && wide && !setting && !(columns && width >= 28);
  const beside = width - Math.min(PHOTO_WIDTH[size], width * (size === "front" ? 0.4 : 1 / 3)) - 1;
  const text = width - track - 1.25;
  const justified = count ? (width - (count - 1) * 1.25) / count >= JUSTIFY_FROM : justifies(floats ? beside : width, columns ? (long > 1100 ? 3 : 2) : 1);
  const linesJustified = justifies(width, 1);
  const para = (p: string, i: number, just: boolean) => (
    <p key={i} className={`mb-2 ${drop && i === 0 ? DROP_CAP : ""}`}>
      <MarkedText text={p} marker={marker} plain={(line: string) => figured(line, just)} />
    </p>
  );
  // A photo in a track of its own: the paragraphs under it and beside it end about level.
  const cut = track ? (inside ? paragraphs.length - underPhoto(paragraphs, track, text, true) : underPhoto(paragraphs, track, text, false)) : 0;
  const photoTrack = track ? (
    <div className={`min-w-0 ${track >= JUSTIFY_FROM ? JUSTIFIED : ""} ${inside ? "pl-2.5" : "pr-2.5"}`}>
      {photo}
      {paragraphs.map((p, i) => ((inside ? i >= cut : i < cut) ? para(p, i, track >= JUSTIFY_FROM) : null))}
    </div>
  ) : null;
  const textTrack = track ? (
    <div className={`min-w-0 ${text >= JUSTIFY_FROM ? JUSTIFIED : ""} ${inside ? "pr-2.5" : "pl-2.5"}`}>
      {paragraphs.map((p, i) => ((inside ? i < cut : i >= cut) ? para(p, i, text >= JUSTIFY_FROM) : null))}
    </div>
  ) : null;
  const type = `leading-relaxed text-ink/90 ${set === "note" ? "text-sm" : "text-[0.95rem]"}`;
  const flow = count ? `${count === 3 ? "columns-3" : "columns-2"} gap-5 ${COLUMN_RULE}` : columns ? `@md:columns-2 ${long > 1100 ? "@2xl:columns-3" : ""} gap-5 ${COLUMN_RULE}` : "";
  return (
    <article ref={box} className="@container min-w-0">
      {titled && (
        <h4 className={`text-balance font-bold tracking-tight text-ink hyphens-manual ${HEADLINE[set]}`}>
          {hasDetails ? (
            <button type="button" onClick={onToggle} aria-expanded={open} className="cursor-pointer text-left [text-wrap:inherit] hover:underline hover:decoration-line hover:underline-offset-4">
              {headline}
            </button>
          ) : (
            headline
          )}
        </h4>
      )}
      {track ? (
        <div className={`${titled ? "mt-2.5" : ""} grid divide-x divide-divider ${type}`} style={{ gridTemplateColumns: inside ? `minmax(0,1fr) ${track + 0.625}rem` : `${track + 0.625}rem minmax(0,1fr)` }}>
          {inside ? textTrack : photoTrack}
          {inside ? photoTrack : textTrack}
        </div>
      ) : (paragraphs.length > 0 || photo) && (
        <div className={`${titled ? "mt-2.5" : ""} flow-root ${type} ${justified ? JUSTIFIED : ""} ${flow}`}>
          {!inside && photo}
          {paragraphs.map((p, i) => (
            <Fragment key={i}>
              {para(p, i, justified)}
              {inside && i === 0 && photo}
            </Fragment>
          ))}
          {inside && !paragraphs.length && photo}
        </div>
      )}
      {Boolean(article.lines?.length || article.routine?.length) && (
        <div className={`${titled || paragraphs.length ? "mt-2" : ""} text-sm leading-snug text-ink/90 ${linesJustified ? JUSTIFIED : ""}`}>
          <NewsLines lines={article.lines} limit={article.page === "world" ? WORLD_NOTES : undefined} justified={linesJustified} />
          <RoutineText state={state} acts={article.routine} justified={linesJustified} />
        </div>
      )}
      {!titled && where && onMap && (
        <button type="button" onClick={() => onMap(where)} className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-muted underline decoration-line underline-offset-2 hover:text-ink">
          <MapPin className="h-3 w-3" />
          {article.regions?.length ? t("paper.map.regions", { n: article.regions.length }) : t("paper.map.country")}
        </button>
      )}
      {open && hasDetails && <Details article={article} state={state} onMap={onMap} />}
    </article>
  );
}

/** What an article rests on, opened from its headline: the figures, the facts, the changes, the countries, the map. */
function Details({ article, state, onMap }: { article: PaperArticle; state: GameState; onMap?: (where: OnMap) => void }) {
  const { t, text } = useI18n();
  const where = article.regions?.length ? { regions: article.regions } : article.countries?.length ? { country: article.countries[0] } : null;
  return (
    <div className="mt-3 grid gap-2.5 rounded-xl bg-page p-3 break-inside-avoid">
      {article.figures && article.figures.length > 0 && <Figures figures={article.figures} />}
      {article.facts && article.facts.length > 0 && (
        <dl className="grid gap-x-4 gap-y-1 @md:grid-cols-2">
          {article.facts.map((f, i) => (
            <div key={i} className="flex items-baseline justify-between gap-2 border-b border-divider py-1 text-xs">
              <dt className="text-muted">{f.label}</dt>
              <dd className="font-bold tabular-nums text-ink">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {article.folded && article.folded.length > 0 && <ChangeList lines={[]} folded={article.folded} />}
      {article.countries && article.countries.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {article.countries.map((tag) => (
            <span key={tag} className="inline-flex items-center gap-1 rounded-md sheet px-1.5 py-0.5 text-2xs font-semibold text-ink">
              <span className="h-2 w-2 rounded-sm" style={{ background: state.countries[tag]?.color }} />
              {text(state.countries[tag]?.name ?? tag)}
            </span>
          ))}
        </div>
      )}
      {where && onMap && (
        <button type="button" onClick={() => onMap(where)} className={`${ui.secondary} justify-self-start px-3 py-1.5 text-xs`}>
          <MapPin className="h-3.5 w-3.5" />
          {article.regions?.length ? t("paper.map.regions", { n: article.regions.length }) : t("paper.map.country")}
        </button>
      )}
    </div>
  );
}

/**
 * The lines of a news digest, the subject before the colon in bold; past `limit` (the world's short notes) the rest
 * fold under "N more".
 */
function NewsLines({ lines, limit, justified }: { lines?: string[]; limit?: number; justified?: boolean }) {
  const { t } = useI18n();
  const [all, setAll] = useState(false);
  if (!lines?.length) return null;
  const folded = !all && limit !== undefined && lines.length > limit + 1;
  const shown = folded ? lines.slice(0, limit) : lines;
  return (
    <>
      {shown.map((line, i) => {
        const cut = line.indexOf(": ");
        return (
          <p key={i} className="mt-1 break-inside-avoid first:mt-0">
            {cut > 0 && cut <= 60 ? (
              <>
                <span className="font-semibold text-ink">{typeset(line.slice(0, cut + 1), justified)}</span>
                {figured(line.slice(cut + 1), justified)}
              </>
            ) : (
              figured(line, justified)
            )}
          </p>
        );
      })}
      {folded && (
        <button type="button" onClick={() => setAll(true)} className="mt-1.5 text-xs font-semibold text-muted underline decoration-line underline-offset-2 hover:text-ink">
          {t("paper.more", { n: lines.length - limit })}
        </button>
      )}
    </>
  );
}

/** What the ministers did on their own, as plain lines under a small heading. */
function RoutineText({ state, acts, justified }: { state: GameState; acts?: RoutineAct[]; justified?: boolean }) {
  const i18n = useI18n();
  const { t, text } = i18n;
  const shown = (acts ?? []).filter((a) => a.held !== "toggle");
  if (!shown.length) return null;
  return (
    <>
      <p className="mt-2 break-after-avoid text-xs font-bold text-ink first:mt-0">{t("paper.ministries")}</p>
      {shown.map((a) => (
        <p key={a.ministry} className={`mt-1 break-inside-avoid ${a.held ? "text-muted" : ""}`}>
          <span className="font-semibold text-ink">{text(ADVISOR_TITLES[a.ministry])}</span> ({text(a.by)}): {figured(routineLine(a, state, i18n), justified)}
        </p>
      ))}
    </>
  );
}

/** The government's decisions of the period: with their fate in words in a free press, as decrees under censorship. */
function Decisions({ decisions, verdicts }: { decisions: PaperDecision[]; verdicts: boolean }) {
  const { t, locale } = useI18n();
  if (!decisions.length) return null;
  return (
    <section className="border-t-2 border-ink pt-2">
      <h4 className="text-base font-bold text-ink">{t(verdicts ? "paper.decisions" : "paper.decrees")}</h4>
      <ol className={`mt-2 gap-6 text-sm @md:columns-2 ${COLUMN_RULE}`}>
        {decisions.map((d, i) => (
          <li key={i} className="mb-1.5 flex break-inside-avoid gap-2">
            <span className="w-5 shrink-0 tabular-nums text-muted">{i + 1}.</span>
            <span className="min-w-0 flex-1 text-ink">
              {typeset(d.text)}
              {verdicts && d.verdict && (
                <>
                  {"\u00A0– "}
                  <span className="whitespace-nowrap font-semibold text-ink">{t(`verdict.${d.verdict.result}` as MessageKey).toLocaleLowerCase(locale)}</span>
                </>
              )}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * "Prices on the market", from the engine's own figures (Ivan, 1 December): the period's rise of prices as printed,
 * bread and fuel as the share of need the market covers with what holds it back most – "as planned" under censorship –
 * and the queues while money has nothing to buy; under the game master's line on the market, which carries no figure.
 */
function Prices({ lines, market }: { lines: PriceLine[]; market?: string }) {
  const { t, num } = useI18n();
  if (!lines.length && !market) return null;
  const quiet = "font-normal italic text-muted";
  const value = (l: PriceLine): ReactNode =>
    l.item === "prices" ? (
      l.change === undefined || Math.abs(l.change) < 0.05 ? (
        <span className={quiet}>{t("paper.prices.flat")}</span>
      ) : (
        `${l.change > 0 ? "+" : "−"}${num(Math.abs(l.change))}%`
      )
    ) : l.level === undefined ? (
      <span className={quiet}>{t("paper.prices.planned")}</span>
    ) : l.cause ? (
      typeset(t("paper.prices.level", { n: num(l.level, 0) }))
    ) : (
      <span className={quiet}>{t("paper.prices.full")}</span>
    );
  const rows = lines.filter((l) => l.item !== "queues");
  return (
    <section className="border-y-2 border-ink py-2 break-inside-avoid">
      <h4 className="flex items-baseline justify-between gap-2 text-sm font-bold text-ink">
        {t("paper.prices")}
        {lines.some((l) => l.item === "prices") && <span className="text-xs font-normal italic text-muted">{t("paper.prices.period")}</span>}
      </h4>
      {market && <p className="mt-1 text-sm leading-snug text-ink/90">{typeset(market)}</p>}
      {rows.length > 0 && (
        <dl className="mt-1.5 grid gap-1 text-sm">
          {rows.map((l) => (
            <div key={l.item}>
              <div className="flex items-baseline gap-2">
                <dt className="text-ink">{t(`paper.prices.${l.item}` as MessageKey)}</dt>
                <span aria-hidden className="flex-1 border-b border-dotted border-line" />
                <dd className="font-semibold tabular-nums text-ink">{value(l)}</dd>
              </div>
              {l.cause && <p className="text-xs leading-snug text-muted">{typeset(t("paper.prices.short", { cause: t(`supply.cause.${l.cause}` as MessageKey) }))}</p>}
            </div>
          ))}
        </dl>
      )}
      {lines.some((l) => l.item === "queues") && <p className="mt-1.5 text-sm italic leading-snug text-ink/90">{t("paper.prices.queues")}</p>}
    </section>
  );
}

/** "What the foreign press writes": short quotes of foreign papers about the country, often not what its own says. */
function Abroad({ quotes }: { quotes: AbroadQuote[] }) {
  const { t } = useI18n();
  if (!quotes.length) return null;
  return (
    <section className="border-t-2 border-ink pt-2 break-inside-avoid">
      <h4 className="text-sm font-bold text-ink">{t("paper.abroad")}</h4>
      <div className="mt-1.5 grid gap-2.5">
        {quotes.map((q, i) => (
          <figure key={i} className="text-sm">
            <blockquote className="italic leading-snug text-ink/90">{typeset(t("report.quote", { text: q.text }))}</blockquote>
            <figcaption className="mt-0.5 text-xs text-muted">– {q.source}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

/** A page still being set: the type's shape in grey – a headline, a photo block, two columns – and a spinner; the rest of a page (`more`), or the front page's column (`column`), one column of it. */
function SettingPage({ more, column }: { more?: boolean; column?: boolean }) {
  const { t } = useI18n();
  const bar = "block animate-pulse bg-line motion-reduce:animate-none";
  return (
    <div className={`grid gap-3 ${more ? "border-t border-divider pt-3" : ""}`} aria-busy>
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted" aria-live="polite">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        {t("paper.setting")}
      </p>
      {!more && !column && (
        <>
          <span className={`${bar} h-7 w-11/12`} />
          <span className={`${bar} h-7 w-2/3`} />
          <span className="block aspect-[4/3] w-1/2 animate-pulse bg-divider motion-reduce:animate-none" />
        </>
      )}
      <div className={`grid gap-6 ${column ? "" : "grid-cols-2"}`}>
        {(column ? [0] : [0, 1]).map((c) => (
          <div key={c} className="grid gap-2">
            {[96, 100, 88, 100, 72, 94].map((w, i) => (
              <span key={i} className={`${bar} h-2`} style={{ width: `${w}%` }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** One minister's view, typed as a signed paragraph: their words, what became of their directives, name and post. */
function SignedView({ state, entry, report }: { state: GameState; entry: ChronicleEntry; report: MinistryReport }) {
  const { t, text, locale } = useI18n();
  const marker = useGameMarker(state);
  const who = speakerOf(state, entry, report.ministry, report.by);
  const post = text(ministryTitle(state, report.ministry));
  const lower = (key: string) => t(key as MessageKey).toLocaleLowerCase(locale);
  // The post after the name, as a signature runs on: «– Имя Фамилия, министр финансов».
  const signed = post.charAt(0).toLocaleLowerCase(locale) + post.slice(1);
  return (
    <div className="mb-4 last:mb-0">
      <p>
        <MarkedText text={report.text} marker={marker} plain={figured} />
      </p>
      {report.directives.map((d) => (
        <p key={d.id} className="mt-1 text-muted">
          – {d.text ? `${typeset(d.text)}: ` : ""}
          <span className="whitespace-nowrap font-semibold">{lower(`cabinet.status.${d.status}`)}</span>
          {d.note ? `. ${typeset(d.note)}` : ""}
        </p>
      ))}
      <p className="mt-1.5 flex items-center justify-end gap-1 text-right italic">
        <span>
          – {who?.name ?? report.by ?? post}, {signed}
          {report.stance && report.stance !== "loyal" ? ` (${lower(`cabinet.stance.${report.stance}`)})` : ""}
        </span>
        <SpeakButton id={`report-${entry.turn}-${report.ministry}`} text={report.text} who={{ name: who?.name ?? report.by ?? report.ministry, gender: who?.gender }} className="-my-1 not-italic" />
      </p>
    </div>
  );
}

/** A part of the typed report under its own underlined heading. */
function TypedPart({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-4 last:mb-0">
      <h4 className="mb-1.5 font-bold text-ink underline decoration-1 underline-offset-4">{title}</h4>
      {children}
    </section>
  );
}

/**
 * The secret report, a typed sheet of its own "for the leadership only", with no stamps: the orders as numbered points
 * with their fate in words, the figures as lines "in the paper – in fact", the ministers' views as signed paragraphs.
 */
function SecretSheet({ paper, entry, state, reporting }: { paper: Paper; entry: ChronicleEntry; state: GameState; reporting?: Partial<Record<AdvisorId, ReportStatus>> }) {
  const { t, text, num, locale } = useI18n();
  const fmt = useFigure();
  const gapOf = useGap();
  const marker = useGameMarker(state);
  const secret = paper.secret!;
  const reports = (entry.reports ?? []).filter((r) => secret.ministries.includes(r.ministry));
  const owed = (entry.briefs ?? []).filter((b) => secret.ministries.includes(b.ministry) && !reports.some((r) => r.ministry === b.ministry) && (!b.quiet || b.directives.length > 0));
  const latest = state.chronicle.at(-1)?.turn === entry.turn;
  const lower = (key: string) => t(key as MessageKey).toLocaleLowerCase(locale);
  const paragraphs = (s: string) =>
    s
      .split(/\n{1,}/)
      .filter(Boolean)
      .map((p, i) => (
        <p key={i} className="mb-2 last:mb-0">
          <MarkedText text={p} marker={marker} plain={figured} />
        </p>
      ));
  return (
    <article className="border border-line bg-surface px-5 py-5 text-sm leading-relaxed text-ink/90 shadow-sm shadow-shade/10 @md:px-7 @md:py-6">
      <header className="mb-4 border-b border-ink pb-2">
        <h3 className="flex items-center gap-1.5 text-base font-bold text-ink">
          <Lock className="h-3.5 w-3.5" />
          {t("paper.secret.for")}
        </h3>
        <p className="text-xs text-muted">
          {t("paper.secret.title")} · {formatAt(entry.to, entry.hours?.[1], locale)}
        </p>
      </header>
      {secret.dressed > 0 && <p className="mb-4 italic text-muted">{t("paper.secret.dressed", { n: num(Math.round(secret.dressed * 100)) })}</p>}
      {secret.text && <section className="mb-4">{paragraphs(secret.text)}</section>}
      {secret.story && (
        <TypedPart title={t("paper.secret.story")}>
          {entry.headline && <p className="mb-2 font-semibold text-ink">{typeset(entry.headline)}</p>}
          {paragraphs(secret.story)}
        </TypedPart>
      )}
      {secret.verdicts && (
        <TypedPart title={t("paper.secret.verdicts")}>
          <ol className="grid gap-1">
            {secret.verdicts.map((d, i) => (
              <li key={i} className="flex gap-2">
                <span className="w-5 shrink-0 tabular-nums">{i + 1}.</span>
                <span className="min-w-0 flex-1">
                  {typeset(d.text)}
                  {d.verdict && (
                    <>
                      {"\u00A0– "}
                      <span className="whitespace-nowrap font-bold text-ink">{lower(`verdict.${d.verdict.result}`)}</span>
                      {d.verdict.note ? <>: {figured(d.verdict.note)}</> : null}
                    </>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </TypedPart>
      )}
      {secret.hushed && (
        <TypedPart title={t("paper.secret.hushed")}>
          {secret.hushed.map((line, i) => (
            <p key={i} className="mt-1 first:mt-0">
              – {figured(line)}
            </p>
          ))}
        </TypedPart>
      )}
      {(secret.figures.length > 0 || Boolean(secret.supply?.length)) && (
        <TypedPart title={t("paper.secret.figures")}>
          {secret.figures.map((f) => {
            // The truth in bold, the printed figure muted, and how far apart they are – in the war's colour when the truth is worse.
            const gap = f.printed !== undefined && f.truth !== undefined ? gapOf(f.key, f.printed, f.truth) : null;
            return (
              <p key={f.key} className="mt-1 tabular-nums first:mt-0">
                {t(FIGURE_LABEL[f.key])}:{" "}
                <span className="text-muted">{typeset(t("paper.secret.printed", { n: f.printed === undefined ? t("paper.figure.secret") : fmt(f.key, f.printed) }))}</span>
                {"\u00A0– "}
                <span className="font-bold text-ink">{typeset(t("paper.secret.truth", { n: f.truth === undefined ? "–" : fmt(f.key, f.truth) }))}</span>
                {gap && <span className={`ml-2 whitespace-nowrap font-semibold ${gap.worse ? "text-war" : "text-ink"}`}>{gap.text}</span>}
              </p>
            );
          })}
          {/* Supply has no published figure: the paper says "as planned", the truth is the share of need, the cause in the war's colour. */}
          {secret.supply?.map((x) => (
            <p key={x.item} className="mt-1 tabular-nums first:mt-0">
              {t(`paper.prices.${x.item}` as MessageKey)}:{" "}
              <span className="text-muted">{typeset(t("paper.secret.printed", { n: t("paper.prices.planned") }))}</span>
              {"\u00A0– "}
              <span className="font-bold text-ink">{typeset(t("paper.secret.truth", { n: t("paper.prices.level", { n: num(x.level, 0) }) }))}</span>
              {x.cause && <span className="ml-2 font-semibold text-war">{typeset(t("paper.prices.short", { cause: t(`supply.cause.${x.cause}` as MessageKey) }))}</span>}
            </p>
          ))}
        </TypedPart>
      )}
      {(reports.length > 0 || owed.length > 0) && (
        <TypedPart title={t("paper.secret.ministers")}>
          {reports.map((r) => (
            <SignedView key={r.ministry} state={state} entry={entry} report={r} />
          ))}
          {owed.map((b) => {
            const writing = latest && reporting?.[b.ministry]?.status === "writing";
            return (
              <div key={b.ministry} className="mb-4 last:mb-0">
                <p className="flex items-center gap-1.5">
                  <span className="font-semibold text-ink">{text(ministryTitle(state, b.ministry))}:</span>
                  {!b.quiet && <span className="text-muted">{writing ? t("report.writing") : t("report.missing")}</span>}
                  {writing && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted" />}
                </p>
                {b.directives.map((d) => (
                  <p key={d.id} className="mt-1 text-muted">
                    – {d.text ? `${typeset(d.text)}: ` : ""}
                    <span className="whitespace-nowrap font-semibold">{lower(`cabinet.status.${d.status}`)}</span>
                    {d.note ? `. ${typeset(d.note)}` : ""}
                  </p>
                ))}
              </div>
            );
          })}
        </TypedPart>
      )}
      {secret.setting && <SettingPage more />}
    </article>
  );
}

/** A page turning, from the page open to the one it opens on. */
interface Turn {
  from: PaperPage;
  to: PaperPage;
}

/**
 * The sheet that turns and the page under it, one sheet at a time: forward, the open page lifts over its left edge
 * until it stands edge on and the next lies under it; back, the page before comes down from edge on over the open one.
 * Past edge on a sheet would lie outside the paper, where nothing shows, so the turn stops there and wastes no time.
 */
function leafOf(turn: Turn) {
  return turn.to > turn.from ? { page: turn.from, under: turn.to, from: 0, to: -90 } : { page: turn.to, under: turn.from, from: -90, to: 0 };
}

/**
 * The turn's report as a newspaper (plan, "The look, round 2"): four to ten pages by how much happened, read one page
 * at a time on every screen, each a portrait sheet of newspaper (owner, 1 December: «по одной как газета»), scrolled
 * when it is taller than the window. A sheet turns like a book's – a click on its edge, the arrows, the keys, a swipe
 * anywhere over the paper or a drag, a line of "today in this issue" – without the animation under reduced motion. The
 * front page carries the name, "today in this issue" and the turn's main news; each page after it is laid out on its
 * own, a lead and two or three small articles, the secret report a typed sheet of its own after the last. A page still
 * being set while the turn is written shows the type's shape and fills in when its stage lands. A headline opens the
 * article's figures and its place on the map.
 */
export default function Newspaper({
  entry,
  state,
  index,
  reporting,
  pending,
  pages,
  onMap,
  startPage,
}: {
  entry: ChronicleEntry;
  state: GameState;
  index: MapIndex | null;
  /** The ministers' reports on the last turn still being written. */
  reporting?: Partial<Record<AdvisorId, ReportStatus>>;
  /** A turn not yet applied: the stages still being written (engine/stages.ts). */
  pending?: TurnArea[];
  /** The pages the game master is asked to write for a turn being written (engine/paper.ts paperPages), once known. */
  pages?: number;
  /** Shows an article's place on the map: its provinces, else its country; with the page it was read on. */
  onMap?: (where: OnMap) => void;
  /** The page to open on: the one an article was read on, coming back from the map. */
  startPage?: PaperPage;
}) {
  const { t, text, locale, num } = useI18n();
  const region = (id: string) => regionLabel(id, index, locale);
  const country = (tag: string) => text(state.countries[tag]?.name ?? tag);
  const describe = (c: AppliedChange) => describeChange(c, state, t, text, region, (iso) => formatDate(iso, locale), (iso) => formatMonth(iso, locale), (id, city) => cityLabel(id, city, index, locale), (id) => withinLabel(id, index, locale));
  // A turn being written and not yet applied has no figures: the state's are the last turn's, and the paper bears the new date.
  const latest = holdsTurn(state, entry);
  const figure = useFigure();
  // How well the people are supplied, as the engine reads it now (engine/provision.ts): the latest paper's market box.
  const supply = useMemo(() => (index && latest ? provisionOf(state, state.player, index.regions, provisionBooks(state, index.regions, undefined, index.neighbors)) : null), [state, index, latest]);
  const paper = buildPaper(entry, state, { t, describe, region, country, num: (n) => num(n), figure }, { latest, pending, supply });

  const reduced = useReduced();
  const secretAt: PaperPage = paper.secret ? paper.sheets.length + 1 : 0;
  const total = paper.sheets.length + (paper.secret ? 1 : 0);
  const [page, setPage] = useState<PaperPage>(startPage ?? 1);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const view = Math.max(1, Math.min(page, total));
  const rootRef = useRef<HTMLDivElement>(null);
  const leafRef = useRef<HTMLDivElement>(null);
  const regionRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const toggle = (id: string) => setOpen((o) => (o === id ? null : id));


  /** Turns to a page: the sheet over its edge, or at once under reduced motion; the sheet's top comes into view. */
  const go = (target: PaperPage) => {
    if (turn || target < 1 || target > total) return;
    setOpen(null);
    if (target === view) return;
    const box = rootRef.current?.closest<HTMLElement>(".overflow-y-auto");
    if (box && box.scrollTop > 0) box.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    if (reduced) setPage(target);
    else setTurn({ from: view, to: target });
  };
  const next = () => go(view + 1);
  const prev = () => go(view - 1);

  // The sheet turns over its edge, then the paper opens on the new page.
  useLayoutEffect(() => {
    if (!turn) return;
    const leaf = leafRef.current;
    const land = () => {
      setPage(turn.to);
      setTurn(null);
    };
    if (!leaf || typeof leaf.animate !== "function") {
      land();
      return;
    }
    const { from, to } = leafOf(turn);
    const motion = leaf.animate([{ transform: `rotateY(${from}deg)` }, { transform: `rotateY(${to}deg)` }], { duration: TURN_MS, easing: "cubic-bezier(0.45, 0.05, 0.35, 1)", fill: "forwards" });
    let live = true;
    motion.finished.then(
      () => {
        if (live) land();
      },
      () => undefined,
    );
    return () => {
      live = false;
      motion.cancel();
    };
  }, [turn]);

  // The arrow keys turn the pages while the paper is open, unless a field has the focus.
  const keys = useRef({ next, prev });
  useEffect(() => {
    keys.current = { next, prev };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        keys.current.next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        keys.current.prev();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // The wheel sideways turns the pages wherever the pointer stands while the paper is open – the sheet, its margins,
  // the window's head, the dim around it, a hint opened from it (owner, 1 December: «мне надо подвинуть курсор»): a
  // trackpad's two fingers, a tilting wheel, Shift with the wheel. A gesture is the wheel's run until it falls still,
  // its inertia with it, and turns one page at most. "Still" is counted in frames drawn (SWIPE_GAP_MS of them with no
  // wheel), not between the wheel's events: while a new page is drawn the browser holds the inertia back and hands it
  // over as one, which would look like a pause and a new gesture. Its first few pixels lock its way: one that goes more
  // up and down than sideways scrolls the page as ever and turns none; one that goes sideways no longer scrolls it.
  useEffect(() => {
    const overlay = rootRef.current?.closest("[role=dialog]")?.parentElement ?? null;
    let gx = 0;
    let gy = 0;
    let axis: "x" | "y" | null = null;
    let turned = false;
    let wheeled = 0;
    let frame = 0;
    const watch = () => {
      frame = requestAnimationFrame(() => {
        if (performance.now() - wheeled < SWIPE_GAP_MS) return watch();
        // The gesture is over: the next wheel begins another.
        frame = 0;
        gx = gy = 0;
        axis = null;
        turned = false;
      });
    };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.defaultPrevented) return;
      const target = e.target instanceof Element ? e.target : null;
      if (!target || !(overlay?.contains(target) || target.closest("[role=tooltip]"))) return;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      // Shift with an upright wheel goes sideways, where the browser has not turned it so already.
      const [dx, dy] = e.shiftKey && !e.deltaX ? [e.deltaY * unit, 0] : [e.deltaX * unit, e.deltaY * unit];
      wheeled = performance.now();
      if (!frame) watch();
      gx += dx;
      gy += dy;
      if (!axis && Math.abs(gx) + Math.abs(gy) >= SWIPE_AXIS_PX) axis = Math.abs(gx) > Math.abs(gy) * SWIPE_SIDEWAYS ? "x" : "y";
      if (axis === "y" || (!axis && Math.abs(dx) <= Math.abs(dy))) return;
      // Something under the pointer that scrolls sideways itself keeps the wheel.
      if (scrollsSideways(target, dx, overlay)) return;
      // Neither the page nor the browser's history goes sideways with it.
      e.preventDefault();
      if (axis !== "x" || turned || Math.abs(gx) < SWIPE_PX) return;
      turned = true;
      (gx > 0 ? keys.current.next : keys.current.prev)();
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.removeEventListener("wheel", onWheel);
      cancelAnimationFrame(frame);
    };
  }, []);

  // A paper opened while it is written keeps what the reader sees where it stands in the window (PM, 18 and 19
  // December: the paper jumped as it filled, and the masthead was scrolled away). "Today in this issue" keeps room for
  // the lines to come (below), so the masthead itself does not grow; what comes in above the paper (the notice of a
  // turn in another language) moves it, and the window scrolls by as much, the masthead whole at its top. Once the
  // reader has scrolled past the masthead, its own changes are made up too, out of sight. The browser's own scroll
  // anchoring does this only once the window has been scrolled, so it is off here. Measured in the window's content:
  // the reader's own scrolling leaves it where it is.
  const [printed] = useState(() => Boolean(pending?.length));
  const sectionRef = useRef<HTMLElement>(null);
  const hold = useRef<() => void>(() => undefined);
  useLayoutEffect(() => hold.current());
  useLayoutEffect(() => {
    const head = view === 1 && !turn ? sectionRef.current?.querySelector("header") : null;
    const box = rootRef.current?.closest<HTMLElement>(".overflow-y-auto");
    if (!printed || !head || !box) return;
    let at: { top: number; foot: number } | null = null;
    hold.current = () => {
      const origin = box.getBoundingClientRect().top - box.scrollTop;
      const r = head.getBoundingClientRect();
      const now = { top: r.top - origin, foot: r.bottom - origin };
      if (at) {
        const shift = at.foot <= box.scrollTop + 0.5 ? now.foot - at.foot : now.top - at.top;
        if (Math.abs(shift) >= 0.5) box.scrollTop += shift;
      }
      at = now;
    };
    hold.current();
    const watch = new ResizeObserver(() => hold.current());
    watch.observe(head);
    return () => {
      watch.disconnect();
      hold.current = () => undefined;
    };
  }, [printed, view, turn]);

  // "Today in this issue": each later page's lead and its next headline of the game master's, and the secret report.
  // While the turn is written the list only grows: the engine's pages standing in before the master's first whole page
  // give way to the master's, so it names none of them, only the next page as being set – as the page after the
  // master's whole pages is listed, whatever it holds yet.
  const standIn = paper.setting.length > 0;
  const contents: IndexLine[] = [
    ...(standIn ? paper.sheets.slice(1, 2) : paper.sheets.slice(1)).flatMap((s) => {
      if (s.setting || standIn) return [{ n: s.n, setting: true }];
      const [first, ...rest] = s.articles.filter((a) => a.headline);
      const second = rest.find((a) => a.by === "master");
      return [first, second].filter((a): a is PaperArticle => Boolean(a)).map((a) => ({ n: s.n, headline: a.headline, setting: false }));
    }),
    ...(paper.secret ? [{ n: secretAt, setting: false, secret: true }] : []),
  ];

  // While the turn is written "today in this issue" keeps room from the first for the lines of all the pages the game
  // master is asked to write – up to two a page after the front, and the secret report – each as long as three lines,
  // and never gives it up while the paper stays open (PM, 19 December): the front page under it does not move, nor
  // the window scroll. Only once the turn is written and the reader has scrolled past the masthead, or turned to another
  // page, does the list close up, out of sight (the hold above makes it up).
  const [room, setRoom] = useState(0);
  const [freed, setFreed] = useState(false);
  // The fewest pages the master is asked for stand until the count is known, so the front being set moves least then.
  const due = printed && !freed ? 2 * (Math.max(pages ?? 0, PAPER_PAGES_MIN) - 1) + (paper.secret ? 1 : 0) : 0;
  if (due > room) setRoom(due);
  const kept = freed ? 0 : Math.max(room, due);
  const written = !pending?.length;
  if (written && kept && view !== 1 && !turn) setFreed(true);
  useEffect(() => {
    const head = view === 1 && !turn ? sectionRef.current?.querySelector("header") : null;
    const box = rootRef.current?.closest<HTMLElement>(".overflow-y-auto");
    if (!written || !kept || !head || !box) return;
    const past = () => {
      if (head.getBoundingClientRect().bottom <= box.getBoundingClientRect().top + 0.5) setFreed(true);
    };
    box.addEventListener("scroll", past, { passive: true });
    return () => box.removeEventListener("scroll", past);
  }, [written, kept, view, turn]);

  /**
   * One page, laid out on its own: the front page's lead beside a column of small articles; on the others a lead across
   * the page with the small articles under it, or a lead beside them, odd and even pages set differently (sideOf), the
   * lead's photo at the top on the one and lower on the other.
   */
  const renderPage = (n: PaperPage) => {
    const side = sideOf(n);
    if (n === secretAt) return <SecretSheet paper={paper} entry={entry} state={state} reporting={reporting} />;
    const sheet = paper.sheets[n - 1];
    if (!sheet) return null;
    const front = n === 1;
    const [lead, ...smalls] = sheet.articles;
    const here = onMap && ((where: OnMap) => onMap({ ...where, page: n }));
    const boxes = [
      sheet.boxes.includes("prices") && (paper.prices.length || paper.market) ? <Prices key="prices" lines={paper.prices} market={paper.market} /> : null,
      sheet.boxes.includes("abroad") && paper.abroad.length ? <Abroad key="abroad" quotes={paper.abroad} /> : null,
    ].filter(Boolean);
    // The front page being set while the text is written stands as a proof: the engine's lead in pale ink, stamped,
    // until the game master's first page is whole and is printed over it (PM, 19 December).
    const proof = front && sheet.setting && Boolean(lead);
    const article = lead && <Article article={lead} state={state} set={front ? "front" : "lead"} photoAt={side === "right" ? "inside" : "top"} open={open === lead.id} onToggle={() => toggle(lead.id)} onMap={here} />;
    const leadEl = proof ? (
      <div className="relative">
        <div className="opacity-55">{article}</div>
        <span className="pointer-events-none absolute right-1 top-1 -rotate-6 rounded-sm border-2 border-muted bg-page/80 px-2 py-0.5 text-xs font-bold uppercase tracking-widest text-muted">{t("paper.proof")}</span>
      </div>
    ) : (
      article
    );
    const smallEls = smalls.map((a) => (
      <div key={a.id} className="mb-4 break-inside-avoid border-b border-divider pb-3 last:mb-0 last:border-b-0 last:pb-0">
        <Article article={a} state={state} set="note" open={open === a.id} onToggle={() => toggle(a.id)} onMap={here} />
      </div>
    ));
    // While the turn is written the front page's lead stands beside its column from the first, the column being set
    // until something lands in it: the finished paper gives the front a column, and the lead keeps its width.
    const waiting = front && Boolean(pending?.length) && !smallEls.length && !boxes.length;
    const aside = smallEls.length > 0 || boxes.length > 0 || waiting;
    // The front page and the even pages after the second set the lead beside a column; the others across the page.
    const beside = front || (side === "right" && n > 2);
    // Beside the lead the column keeps one small article and the boxes; the rest run under the lead in two columns.
    const [first, ...below] = smallEls;
    const body = !aside ? (
      leadEl
    ) : beside ? (
      <div className="grid gap-5 @lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] @lg:gap-0 @lg:divide-x @lg:divide-divider">
        <div className="min-w-0 @lg:pr-5">
          {leadEl}
          {below.length > 0 && (
            <div className={`mt-4 gap-5 border-t border-ink pt-3 @md:columns-2 ${COLUMN_RULE} ${below.length > 1 ? "" : "[&>div]:break-inside-auto"}`}>{below}</div>
          )}
        </div>
        <aside className="grid content-start gap-4 border-t border-ink pt-3 @lg:border-t-0 @lg:pl-5 @lg:pt-0">
          {first}
          {boxes}
          {waiting && <SettingPage column />}
        </aside>
      </div>
    ) : (
      <>
        {leadEl}
        <div className={`${smallEls.length ? "border-t border-ink pt-3" : ""} ${smallEls.length + boxes.length > 1 ? `gap-5 @md:columns-2 ${COLUMN_RULE}` : ""}`}>
          {smallEls}
          {boxes.map((b, i) => (
            <div key={i} className="mt-4 break-inside-avoid first:mt-0">
              {b}
            </div>
          ))}
        </div>
      </>
    );
    return (
      <div className="grid gap-4">
        {front ? <Masthead entry={entry} state={state} paper={paper} contents={contents} room={kept} keep={printed && !freed} writing={Boolean(pending?.length)} onPage={go} /> : <RunningHead entry={entry} n={n} />}
        {sheet.setting && !sheet.articles.length ? (
          <SettingPage />
        ) : (
          <>
            {/* The front page of a paper being written: the proof, then the master's page printed in its place, its top where the proof's was – the ink settles over it. */}
            {front && printed ? (
              <div key={proof ? "proof" : "print"} className={freed ? "" : "paper-print"}>
                {body}
              </div>
            ) : (
              body
            )}
            {front && <Decisions decisions={paper.decisions} verdicts={paper.verdictsPrinted} />}
            {sheet.setting && !front && <SettingPage more />}
            {!sheet.articles.length && !sheet.setting && !front && <p className="text-sm text-muted">{t("paper.quiet")}</p>}
          </>
        )}
      </div>
    );
  };

  const leaf = turn ? leafOf(turn) : null;
  const shown = leaf ? leaf.under : view;
  const sheet = "@container min-w-0 px-5";
  const flip = `${ui.secondary} h-10 min-w-16 gap-1.5 px-3 text-sm`;
  const pageLabel = (n: PaperPage) => (n === secretAt ? t("paper.secret.for") : t("paper.pageN", { n }));

  return (
    <div ref={rootRef} lang={locale} className={`${paperFont.className} flex shrink-0 grow flex-col gap-4 hyphens-auto text-pretty ${printed ? "[overflow-anchor:none]" : ""}`}>
      {/* A page is turned by dragging it sideways, with a mouse as with a finger; the drag selects no text, and the click
          that ends it opens nothing. */}
      <div
        ref={regionRef}
        role="region"
        aria-label={t("paper.pages")}
        className="relative -mx-5 touch-pan-y overflow-x-clip [perspective:2600px]"
        onPointerDown={(e) => {
          if (turn || (e.pointerType === "mouse" && e.button !== 0)) return;
          if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
          drag.current = { x: e.clientX, y: e.clientY, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x;
          // A short drag still selects a word; past the turn's distance it is a turn, and the selection goes.
          if (!d.moved && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - d.y) * 1.5) {
            d.moved = true;
            regionRef.current?.setPointerCapture?.(e.pointerId);
            regionRef.current?.style.setProperty("user-select", "none");
          }
          if (d.moved) window.getSelection()?.removeAllRanges();
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          regionRef.current?.style.removeProperty("user-select");
          if (!d) return;
          const dx = e.clientX - d.x;
          const dy = e.clientY - d.y;
          if (d.moved) {
            dragged.current = true;
            window.setTimeout(() => {
              dragged.current = false;
            }, 0);
          }
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) (dx < 0 ? next : prev)();
        }}
        onPointerCancel={() => {
          drag.current = null;
          regionRef.current?.style.removeProperty("user-select");
        }}
        onClickCapture={(e) => {
          if (!dragged.current) return;
          dragged.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        {/* The open page: a portrait sheet of newspaper, as tall as a sheet at the least and longer when it carries more. */}
        <section ref={sectionRef} aria-label={pageLabel(shown)} className={`${sheet} aspect-[5/7]`}>
          {renderPage(shown)}
        </section>

        {/* The turning sheet, the page leaving or coming back printed on it. */}
        {leaf && (
          <div ref={leafRef} aria-hidden className="pointer-events-none absolute inset-0 origin-left" style={{ transform: `rotateY(${leaf.from}deg)` }}>
            <div className={`absolute inset-0 overflow-hidden bg-surface shadow-xl shadow-shade/20 ${sheet}`}>{renderPage(leaf.page)}</div>
          </div>
        )}

        {/* The sheet's edges turn it, as a reader takes a page by its edge. */}
        {!turn && view > 1 && (
          <button type="button" onClick={prev} aria-label={t("paper.prev")} className="group absolute inset-y-0 left-0 w-5 cursor-pointer">
            <span className="absolute inset-0 bg-linear-to-r from-shade/15 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
          </button>
        )}
        {!turn && view < total && (
          <button type="button" onClick={next} aria-label={t("paper.next")} className="group absolute inset-y-0 right-0 w-5 cursor-pointer">
            <span className="absolute inset-0 bg-linear-to-l from-shade/15 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
          </button>
        )}
      </div>

      {/* The bar that turns the pages is in view wherever the page is scrolled (owner, 22 December: every page had to be
          scrolled to its end first). It sticks to the scrolling box rather than standing under it, so that the wheel and a
          finger on it scroll the page too; at the page's end it stands after the last line and covers none. One height,
          with one button, two or none. */}
      <footer className="sticky bottom-0 -mx-5 mt-auto sheet px-5">
        <div className="grid h-13 grid-cols-[1fr_auto_1fr] items-center gap-3 border-t border-ink text-xs font-medium text-muted tabular-nums">
          <span className="flex min-w-0">
            {view > 1 && (
              <button type="button" onClick={prev} aria-label={t("paper.prev")} className={flip}>
                <ArrowLeft className="h-5 w-5 shrink-0" />
                {view - 1}
              </button>
            )}
          </span>
          <span className="text-center">{t("paper.pageOf", { n: view, of: total })}</span>
          <span className="flex min-w-0 justify-end">
            {view < total && (
              <button type="button" onClick={next} aria-label={t("paper.next")} className={flip}>
                {view + 1}
                <ArrowRight className="h-5 w-5 shrink-0" />
              </button>
            )}
          </span>
        </div>
      </footer>
    </div>
  );
}
