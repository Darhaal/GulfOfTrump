import { forNew, type AdvisorId } from "@/engine/advisors";
import { dressing, officialFigure, secretDressing, secretFigure, trueFigures, type HomeFigure } from "@/engine/official";
import type { Provision, ProvisionCause } from "@/engine/provision";
import { hearsMinister, seesMinistry } from "@/engine/reports";
import type { TurnArea } from "@/engine/stages";
import type { AppliedChange, ChronicleEntry, EventKind, GameState, OrderVerdict, RoutineAct } from "@/engine/types";
import type { MessageKey } from "@/i18n/messages";
import { changedRegions } from "@/components/map/overlays";
import { frontCounts, groupTerritory, isFrontChange, reportStage, sortChanges, type ReportStage } from "../changes";
import type { Article, PaperSubject } from "@/engine/paper";
import type { PhotoKind } from "./photos";

/**
 * The turn's report as a newspaper (docs/master-and-engine-plan.md, rounds 3–8 and "The look, round 2"): four to ten
 * pages by how much happened, the turn's main news on the front page and the rest down by weight, and a secret report
 * from the ministers and intelligence after the last. Under censorship the paper prints what the government lets it –
 * the figures dressed up as far as the kind of rule and the press law let it (engine/official.ts), the story told the
 * state press's way – and the truth is in the secret report; in a free country the paper prints the truth.
 *
 * The game master writes the articles on their pages with their weight, the foreign press and a line on the market
 * (`entry.paper`, engine/paper.ts); the engine adds its own short items beside them – the economy's figures, the
 * fronts, politics at home, the world's notes – and the market's prices. A turn written before that, or by the offline
 * game master, gets its paper made here by subject from what the entry holds: the story, what changed, the world's
 * news, the ministers' views.
 */

/** A page of the paper by its number, from 1 (the front page); the secret report is the sheet after the last. */
export type PaperPage = number;
/** What the engine's own articles are about: the front page's main news, the economy, the army, politics at home, the world. */
export const PRINTED_PAGES = ["front", "economy", "army", "politics", "world"] as const;
export type PrintedPage = (typeof PRINTED_PAGES)[number];

/** How many pages a turn's paper has, by how much happened (owner, 1 December: «от хода, но от 4 до 10»). */
export const MIN_PAGES = 4;
export const MAX_PAGES = 10;
/** A page holds a lead article and two or three small ones. */
const PAGE_ITEMS = 4;
/** The world's short notes show this many of the weightiest; the rest fold under "N more". */
export const WORLD_NOTES = 6;
/** The world's events set as articles in a paper the engine makes; the rest go to the notes. */
const WORLD_ARTICLES = 3;

/** From this much dressing up (engine/official.ts dressing) the paper is the government's: it tells the story its way and keeps the failures quiet. */
export const CENSORED = 0.4;

/** A figure an article gives: as the paper prints it, what it was before the period, and the truth where the paper dresses it up. */
export interface PaperFigure {
  key: HomeFigure;
  /** Missing: the government keeps it secret. */
  printed?: number;
  before?: number;
  truth?: number;
}

export interface PaperArticle {
  id: string;
  /** What it is about: the engine's own articles go beside the game master's on their subject. */
  page: PrintedPage;
  headline: string;
  /** The text, paragraphs split by blank lines; names and terms are marked when shown. */
  body?: string;
  /** Short lines: what changed, in the engine's words. */
  lines?: string[];
  /** The minor lines (the numbers), folded until asked for. */
  folded?: string[];
  /** What the ministers did on their own in the period (engine/ministers.ts). */
  routine?: RoutineAct[];
  photo?: PhotoKind;
  /** Where it happened, for "show on the map": provinces, else countries. */
  regions?: string[];
  countries?: string[];
  figures?: PaperFigure[];
  /** Other figures it rests on, in words: the front's provinces, the votes. */
  facts?: { label: string; value: string }[];
  /** The page's main story: first, large. */
  lead?: boolean;
  /** The page the game master set it on, from 1. */
  n?: number;
  /** How much it weighs, 1 (a note) to 5 (the period's main news), as the game master weighed it. */
  weight?: number;
  /** Written by the game master, or made from the engine's record. */
  by: "master" | "engine";
}

/** One page as printed: its number, its articles with the lead first, and whether it is still being set. */
export interface PaperSheet {
  n: PaperPage;
  articles: PaperArticle[];
  setting: boolean;
  /** The subjects of the engine's own articles on it. */
  subjects: PrintedPage[];
  /** The boxes it carries beside its articles: the market's prices, the foreign press. */
  boxes: PaperBox[];
}

/** A foreign paper on the player's country, as the game master quotes it, under a generic attribution: no real titles. */
export interface AbroadQuote {
  source: string;
  text: string;
  /** The foreign paper's country. */
  country?: string;
}

/**
 * A line of "prices on the market", from the engine's own figures (Ivan, 1 December): the engine keeps one level of
 * prices and how well each need is supplied, never a price of bread or a rate of exchange.
 */
export interface PriceLine {
  item: "prices" | "bread" | "fuel" | "queues";
  /** prices: the change over the period as printed, %. */
  change?: number;
  /** bread, fuel: the share of need the market covers, %; missing where the paper prints the plan, not the figure. */
  level?: number;
  /** bread, fuel: what holds the supply back most. */
  cause?: ProvisionCause;
}

/** Bread or fuel as supplied in truth, for the secret report where the paper prints the plan. */
export interface SupplyTruth {
  item: "bread" | "fuel";
  level: number;
  cause?: ProvisionCause;
}

/** The player's orders as the paper prints them: under censorship without the verdicts, which the secret report keeps. */
export interface PaperDecision {
  text: string;
  verdict?: OrderVerdict;
}

export interface SecretReport {
  /** The game master's secret report, when it wrote one. */
  text?: string;
  /** How far the ministers dressed up even this report, 0–1, for fear of the leader. */
  dressed: number;
  /** The turn is not applied yet: the report's figures, and how far they are dressed up, are still to come. */
  setting?: true;
  /** The story as it happened, where the paper told it the government's way. */
  story?: string;
  /** The orders' fate with its reasons. */
  verdicts?: PaperDecision[];
  /** What the paper kept quiet: the country's own dead, those who fled, the camps. */
  hushed?: string[];
  /** The figures the paper dresses up: printed against the truth. */
  figures: PaperFigure[];
  /** Bread and fuel short of need, where the paper prints only "as planned". */
  supply?: SupplyTruth[];
  /** The ministries whose views the player hears. */
  ministries: AdvisorId[];
}

export interface Paper {
  /** 0 (a free press) to 1 (a one-party state with a state press). */
  dressing: number;
  press: "free" | "restricted" | "censored" | "state";
  articles: PaperArticle[];
  decisions: PaperDecision[];
  /** Whether the decisions are printed with their verdicts. */
  verdictsPrinted: boolean;
  /** Missing for a role that hears no minister (the opposition). */
  secret: SecretReport | null;
  /** The subjects still being set while the turn is written, in a paper the engine lays out. */
  setting: PrintedPage[];
  /** The pages, MIN_PAGES to MAX_PAGES when there is that much to print. */
  sheets: PaperSheet[];
  /** What the foreign press writes about the country, when the game master quoted it. */
  abroad: AbroadQuote[];
  /** The market's prices; empty when the engine has nothing to print. */
  prices: PriceLine[];
  /** The game master's line on the market, without figures: the prices are the engine's. */
  market?: string;
}

/** The game master's subject as this paper names it: its "home" (the country's politics and society) is politics. */
const MASTER_SUBJECT: Record<PaperSubject, PrintedPage> = { front: "front", economy: "economy", army: "army", home: "politics", world: "world" };
/** Where an article written before the pages by weight stands: its subject's place, the front page first and the world fifth. */
const SUBJECT_PAGE: Record<PaperSubject, number> = { front: 1, economy: 2, army: 3, home: 4, world: 5 };

interface MasterArticle {
  page: PrintedPage;
  headline: string;
  body: string;
  photo?: PhotoKind;
  countries: string[];
  regions: string[];
  n: number;
  weight: number;
}

/**
 * The game master's paper (engine/paper.ts): its articles on their pages, numbered from 1 with no gaps as it wrote
 * them, the foreign press, the line on the market and the secret report; null for a turn written before the paper. An
 * article from before the pages by weight takes its subject's place.
 */
export function readMasterPaper(entry: ChronicleEntry): { articles: MasterArticle[]; abroad: AbroadQuote[]; market?: string; secret?: { text: string } } | null {
  if (!entry.paper) return null;
  const pageOf = (a: Article) => a.n ?? SUBJECT_PAGE[a.page] ?? 1;
  const numbers = [...new Set(entry.paper.articles.map(pageOf))].sort((x, y) => x - y);
  return {
    articles: entry.paper.articles.map((a) => ({
      page: MASTER_SUBJECT[a.page] ?? "front",
      headline: a.headline,
      body: a.body,
      photo: a.photo,
      countries: a.countries ?? [],
      regions: a.regions ?? [],
      n: numbers.indexOf(pageOf(a)) + 1,
      weight: a.weight ?? 1,
    })),
    abroad: (entry.paper.abroad ?? []).map((q) => ({ source: q.source, text: q.text, ...(q.country ? { country: q.country } : {}) })),
    ...(entry.paper.market ? { market: entry.paper.market } : {}),
    ...(entry.paper.secret ? { secret: entry.paper.secret } : {}),
  };
}

/** A sheet as it is laid out, before its number. */
type Laid = { articles: PaperArticle[]; setting: boolean; subjects: PrintedPage[]; boxes: PaperBox[] };

/** A page's articles in the order it sets them: the lead, then the game master's heaviest first, then the engine's. */
function ordered(articles: PaperArticle[]): PaperArticle[] {
  const masters = articles.filter((a) => a.by === "master").sort((x, y) => (y.weight ?? 0) - (x.weight ?? 0));
  const lead = articles.find((a) => a.lead) ?? masters[0] ?? articles[0];
  if (!lead) return [];
  return [lead, ...masters.filter((a) => a !== lead), ...articles.filter((a) => a.by === "engine" && a !== lead)];
}

/** The subjects of a page's articles of the engine's own, in the paper's order. */
function subjectsOf(articles: PaperArticle[], also: PrintedPage[] = []): PrintedPage[] {
  return PRINTED_PAGES.filter((s) => also.includes(s) || articles.some((a) => a.page === s));
}

/**
 * How far a piece of the paper runs down a page: its type's rough area on a desktop's sheet (790 px of type across),
 * in pixels of the sheet's full width. Summed, they let each page be set about as full as its sheet (owner, 1
 * December: no page half empty). The figures are per character of each kind of type.
 */
export const PER_CHAR = { body: 0.235, small: 0.176, note: 0.274, lead: 0.555, front: 1.01 } as const;
/** A page's head: the running head of an inner page; the front page's name across the sheet and its issue line. */
const PAGE_HEAD = 34;
const FRONT_HEAD = 290;

/** An article's run down the page, set as the page's lead (the front page's larger) or as a small article. */
function articleHeight(a: PaperArticle, lead: boolean, front: boolean): number {
  const headline = a.headline ? a.headline.length * (lead ? (front ? PER_CHAR.front : PER_CHAR.lead) : PER_CHAR.note) + (lead ? 24 : 14) : 0;
  const body = (a.body?.length ?? 0) * (lead ? PER_CHAR.body : PER_CHAR.small * 1.15);
  const lines = a.lines ?? [];
  const shown = a.page === "world" && lines.length > WORLD_NOTES + 1 ? lines.slice(0, WORLD_NOTES) : lines;
  const digest = shown.reduce((sum, l) => sum + l.length * PER_CHAR.small + 6, 0) + (shown.length < lines.length ? 22 : 0);
  const routine = a.routine?.length ? 22 + a.routine.length * 34 : 0;
  // The photo as a paper prints it (owner, 1 December): the front's two fifths of the sheet, an inner lead's a third,
  // the text running beside it, so it adds about its area over the page's width.
  const photo = lead && a.photo ? (front ? 100 : 80) : 0;
  return headline + body + digest + routine + photo + (lead ? 16 : 30);
}

/** A box a page may carry beside its articles: the market's prices, the foreign press. */
export type PaperBox = "prices" | "abroad";

/** What the pages hold besides the articles, in the units of the articles' heights: for the fill. */
export interface PaperRoom {
  /** The front page's decisions. */
  decisions: number;
  /** Whether the secret report follows the paper, a sheet of its own after the last page. */
  secret: boolean;
  prices: number;
  abroad: number;
}

/** A page holds at most this many articles, however short. */
const MOST = 6;
/**
 * A page this full (the units of the heights) fills the portrait sheet the paper opens on, one page at a time (owner,
 * 1 December: «по одной как газета»); fewer, fuller pages beat many thin ones. The sheet holds about 1160 px of type
 * (830 × 7/5); the estimates run some 15% under the type as set (measured on the Poland 1939 paper, 1 December), so
 * 1000 of them fill it.
 */
const PAGE_TARGET = 1000;
/** A page led by a digest with no headline of its own. */
const UNTITLED = 1e8;

/**
 * The paper's articles in reading order: the game master's by its pages and weights, each of the engine's items after
 * the last article on its subject (else at the end); a paper the engine makes, by subject.
 */
function readingOrder(articles: PaperArticle[]): PaperArticle[] {
  if (!articles.some((a) => a.n !== undefined)) return PRINTED_PAGES.flatMap((s) => ordered(articles.filter((a) => a.page === s)));
  const numbered = articles.filter((a) => a.n !== undefined);
  const out = [...new Set(numbered.map((a) => a.n!))].sort((x, y) => x - y).flatMap((n) => ordered(numbered.filter((a) => a.n === n)));
  for (const a of articles.filter((x) => x.n === undefined)) {
    let at = -1;
    for (let i = out.length - 1; i > 0 && at < 0; i--) if (out[i].page === a.page) at = i;
    if (at < 0) out.push(a);
    else out.splice(at + 1, 0, a);
  }
  return out;
}

/**
 * The finished paper's pages, filled (PM, 1 December: "no empty half"): the articles in reading order cut into pages so
 * each page, read alone on its sheet, runs about as long as the sheet – the front page with its name, "today in this
 * issue" and the decisions counted in it – and as few pages as fill well, MIN_PAGES at least with the secret report's
 * sheet. The market's prices go with the economy's item and the foreign press with the world's notes, both counted in
 * their page. Null when there are too few articles to choose.
 */
function fill(articles: PaperArticle[], room: PaperRoom): Laid[] | null {
  const seq = readingOrder(articles);
  const m = seq.length;
  if (m < 2) return null;
  const host = (box: PaperBox) => {
    const subject: PrintedPage = box === "prices" ? "economy" : "world";
    const own = seq.findIndex((a) => a.page === subject && a.by === "engine");
    if (own >= 0) return own;
    for (let i = m - 1; i >= 0; i--) if (seq[i].page === subject) return i;
    return m - 1;
  };
  const boxes = (["prices", "abroad"] as const).filter((b) => room[b] > 0).map((b) => ({ box: b, at: host(b) }));
  const note = seq.map((a, i) => articleHeight(a, false, false) + boxes.reduce((s, b) => s + (b.at === i ? room[b.box] : 0), 0));
  const leadOf = (a: number, b: number) => seq.indexOf(ordered(seq.slice(a, b))[0]);
  // A page's run and its penalty, for each run of articles a page may hold.
  const key = (a: number, b: number) => a * (m + 1) + b;
  const runs = new Map<number, { inner: number; front: number; penalty: number }>();
  for (let a = 0; a < m; a++)
    for (let b = a + 1; b <= Math.min(m, a + MOST); b++) {
      let sum = 0;
      for (let i = a; i < b; i++) sum += note[i];
      const lead = leadOf(a, b);
      const base = sum - articleHeight(seq[lead], false, false);
      runs.set(key(a, b), { inner: base + articleHeight(seq[lead], true, false), front: base + articleHeight(seq[lead], true, true), penalty: seq[lead].headline ? 0 : UNTITLED });
    }
  const titled = seq.map((a) => (a.headline ? 1 : 0));
  const heads = seq.map((a) => a.headline.length);
  const secret = room.secret;
  // The front page's own matter: its head, the decisions and "today in this issue", which names up to two headlines a later page.
  const frontBase = (pages: number, from: number) => {
    let lines = 0;
    let chars = 0;
    for (let i = from; i < m && lines < 2 * (pages - 1); i++)
      if (titled[i]) {
        lines += 1;
        chars += heads[i];
      }
    return FRONT_HEAD + room.decisions + (lines || secret ? 54 + chars * 0.17 + (lines + (secret ? 1 : 0)) * 8 : 0);
  };
  const size = (w: number) => (w - PAGE_TARGET) ** 2;

  const least = Math.min(m, MIN_PAGES - (secret ? 1 : 0));
  const most = Math.min(m, MAX_PAGES - (secret ? 1 : 0));
  let best: { cost: number; starts: number[] } | null = null;
  for (let pages = Math.max(1, least); pages <= most; pages++) {
    const weight = (p: number, a: number, b: number) => {
      const run = runs.get(key(a, b))!;
      return p === 1 ? frontBase(pages, b) + run.front : PAGE_HEAD + run.inner;
    };
    // cost[p] by the page's run [a, b): the least cost of pages 1..p over seq[0, b).
    // parents[p]: for page p's run, where page p - 1 began.
    let layer = new Map<number, number>();
    const parents: Map<number, number>[] = [];
    for (let b = 1; b <= Math.min(m, MOST); b++) {
      if (m - b < pages - 1 || m - b > (pages - 1) * MOST) continue;
      layer.set(key(0, b), size(weight(1, 0, b)) + runs.get(key(0, b))!.penalty);
    }
    for (let p = 2; p <= pages; p++) {
      const next = new Map<number, number>();
      const parent = new Map<number, number>();
      for (const [k, prev] of layer) {
        const a = Math.floor(k / (m + 1));
        const b = k % (m + 1);
        for (let c = b + 1; c <= Math.min(m, b + MOST); c++) {
          if (m - c < pages - p || m - c > (pages - p) * MOST) continue;
          const cost = prev + size(weight(p, b, c)) + runs.get(key(b, c))!.penalty;
          const at = next.get(key(b, c));
          if (at === undefined || cost < at) {
            next.set(key(b, c), cost);
            parent.set(key(b, c), a);
          }
        }
      }
      parents[p] = parent;
      layer = next;
    }
    for (const [k, cost] of layer) {
      if (k % (m + 1) !== m) continue;
      const a = Math.floor(k / (m + 1));
      if (best && cost >= best.cost) continue;
      // Each page's first article, from the last page back.
      const starts = [a];
      let start = a;
      let stop = m;
      for (let p = pages; p > 1; p--) {
        const before = parents[p]!.get(key(start, stop))!;
        stop = start;
        start = before;
        starts.unshift(start);
      }
      best = { cost, starts };
    }
  }
  if (!best) return null;
  const starts = best.starts;
  return starts.map((s, i) => {
    const on = seq.slice(s, starts[i + 1] ?? m);
    const idx = on.map((a) => seq.indexOf(a));
    return { articles: on, setting: false, subjects: subjectsOf(on), boxes: boxes.filter((b) => idx.includes(b.at)).map((b) => b.box) };
  });
}

/**
 * The paper's pages by weight (plan, "The look, round 2"): the front page with the turn's main news, then down by
 * weight, MIN_PAGES to MAX_PAGES as much as happened. A finished paper is filled (`fill`); while the game master still
 * writes, its whole pages stand as it set them, the engine's own short items on the first pages after the front with
 * room, and a page being set follows the last, holding the items with none. A paper the engine makes is laid out by subject. A
 * page never invents what to print: a thin turn has as many pages as it has articles to lead them.
 */
export function paginate(articles: PaperArticle[], setting: PrintedPage[], writing: boolean, room?: PaperRoom): Laid[] {
  const filled = room && !writing && !setting.length ? fill(articles, room) : null;
  const sheets: Laid[] = filled ?? [];
  if (!filled) {
    const add = (on: PaperArticle[], subjects: PrintedPage[] = [], set = false) => sheets.push({ articles: on, setting: set, subjects: subjectsOf(on, subjects), boxes: [] });
    if (articles.some((a) => a.n !== undefined)) {
      const numbers = [...new Set(articles.flatMap((a) => (a.n === undefined ? [] : [a.n])))].sort((x, y) => x - y);
      for (const n of numbers) add(articles.filter((a) => a.n === n));
      // While the master writes, an item with no room on its pages waits on the page being set rather than opening a
      // page of its own that the next of the master's would take: the pages and "today in this issue" only grow.
      const waiting: PaperArticle[] = [];
      for (const a of articles.filter((x) => x.n === undefined)) {
        const room = sheets.find((s, i) => i > 0 && s.articles.length < PAGE_ITEMS && s.articles.some((b) => b.by === "master" && b.page === a.page)) ?? sheets.find((s, i) => i > 0 && s.articles.length < PAGE_ITEMS);
        if (room) {
          room.articles.push(a);
          room.subjects = subjectsOf(room.articles);
        } else if (writing) waiting.push(a);
        else if (sheets.length < MAX_PAGES) add([a]);
        else {
          const last = sheets[sheets.length - 1];
          last.articles.push(a);
          last.subjects = subjectsOf(last.articles);
        }
      }
      if (writing && sheets.length < MAX_PAGES) add(waiting, [], true);
      else if (waiting.length) {
        const last = sheets[sheets.length - 1];
        last.articles.push(...waiting);
        last.subjects = subjectsOf(last.articles);
      }
    } else {
      for (const subject of PRINTED_PAGES) {
        const set = setting.includes(subject);
        // The front page being set is a proof of its lead alone: the rest waits for the game master's pages.
        const on = ordered(articles.filter((a) => a.page === subject && (!set || subject !== "front" || a.lead)));
        if (!on.length && (set || subject === "front")) add([], [subject], set);
        for (let i = 0; i < on.length; i += PAGE_ITEMS) add(on.slice(i, i + PAGE_ITEMS), [subject], set);
      }
      // A page with a single item of the engine's own, nothing to lead it, joins the page before it if there is room.
      for (let i = sheets.length - 1; i > 1; i--) {
        const s = sheets[i];
        const before = sheets[i - 1];
        if (s.setting || before.setting || s.articles.length !== 1 || s.articles[0].by !== "engine" || s.articles[0].lead) continue;
        if (before.articles.length >= PAGE_ITEMS) continue;
        before.articles.push(...s.articles);
        before.subjects = subjectsOf(before.articles, before.subjects);
        sheets.splice(i, 1);
      }
    }
    // Too few pages: the fullest page after the front gives its last articles to a page of their own beside it – not
    // while the master writes, whose next page would join them again.
    while (!writing && sheets.length < MIN_PAGES) {
      let at = -1;
      for (let i = 1; i < sheets.length; i++) if (!sheets[i].setting && sheets[i].articles.length >= 3 && (at < 0 || sheets[i].articles.length > sheets[at].articles.length)) at = i;
      if (at < 0) break;
      const s = sheets[at];
      const kept = ordered(s.articles);
      const moved = kept.splice(Math.ceil(kept.length / 2));
      s.articles = kept;
      s.subjects = subjectsOf(kept);
      sheets.splice(at + 1, 0, { articles: moved, setting: false, subjects: subjectsOf(moved), boxes: [] });
    }
    // The prices on the economy's page; the foreign press on the world's while it has room, else on the shortest page
    // after the front (the later one on a tie).
    if (room?.prices) sheets.find((s) => s.subjects.includes("economy"))?.boxes.push("prices");
    if (room?.abroad) {
      const world = sheets.find((s) => s.subjects.includes("world"));
      const shortest = sheets.slice(1).reduce<Laid | undefined>((b, s) => (!b || s.articles.length <= b.articles.length ? s : b), undefined);
      (world && world.articles.length <= 2 ? world : (shortest ?? world ?? sheets[sheets.length - 1]))?.boxes.push("abroad");
    }
  }
  // One lead a page, first; only the lead carries a photo, so a page has one at most.
  for (const s of sheets) {
    s.articles = ordered(s.articles);
    s.articles.forEach((a, i) => {
      a.lead = i === 0;
      if (i > 0) a.photo = undefined;
    });
  }
  return sheets;
}

/**
 * A digest's headline from its first line, the way a paper heads a note by what happened («Каталония: национальное
 * движение требует автономии»), and the lines after it; no headline when the first line is too long to head it.
 */
function headOf(lines: string[]): { headline: string; lines: string[] } {
  const first = lines[0];
  const head = first?.replace(/\s*\([^()]*\)\s*$/, "").replace(/[.;]\s*$/, "");
  if (!head || head.length > 90) return { headline: "", lines };
  return { headline: head.charAt(0).toLocaleUpperCase() + head.slice(1), lines: lines.slice(1) };
}

/** The subject each minister's doings are printed with. */
const MINISTRY_PAGE: Record<AdvisorId, PrintedPage> = {
  chief: "politics",
  interior: "politics",
  finance: "economy",
  industry: "economy",
  science: "economy",
  space: "economy",
  military: "army",
  foreign: "world",
  intelligence: "world",
  ...forNew<PrintedPage>("politics"),
};

const STAGE_PAGE: Record<ReportStage, PrintedPage> = { politics: "politics", economy: "economy", army: "army", world: "world" };

/** The photo a world event's kind calls for. */
const EVENT_PHOTO: Partial<Record<EventKind, PhotoKind>> = { war: "war", diplomacy: "summit", politics: "elections", economy: "crisis", military: "parade", disaster: "disaster" };

/** The figures the economy's article prints, in order. */
const ECONOMY_FIGURES: HomeFigure[] = ["gdp", "growth", "inflation", "unemployment", "debt", "balance", "reserves"];

/** The interface's words and names, from the component (useI18n): the builder keeps no hooks. */
export interface PaperTools {
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  /** A change told in a line (changes.ts describeChange). */
  describe: (change: AppliedChange) => string;
  region: (id: string) => string;
  country: (tag: string) => string;
  /** A number in the interface's locale, with one decimal at most. */
  num: (n: number) => string;
  /** A figure in its own unit: money, people or a percentage. */
  figure: (key: HomeFigure, n: number) => string;
}

/**
 * The country's own bad news that the state press keeps quiet: its war dead, the people who fled or were moved, the
 * camps. Under censorship they are the secret report's.
 */
function hushed(change: AppliedChange, player: string): boolean {
  switch (change.kind) {
    case "war-losses":
      return change.sides.some((s) => s.country === player);
    case "population":
    case "civilians":
    case "emigration":
    case "evasion":
      return change.country === player;
    case "camps":
      return change.by === player || change.of === player;
    default:
      return false;
  }
}

/** The photo for the player's own main story: the turn's biggest change at home. */
function leadPhoto(entry: ChronicleEntry, player: string, lostLand: number, gainedLand: number): PhotoKind | undefined {
  for (const c of entry.applied) {
    if (c.kind === "war" && (c.sides ?? []).includes(player)) return "war";
    if (c.kind === "peace" && (c.sides ?? []).includes(player)) return "peace";
  }
  for (const c of entry.applied) {
    if (c.kind === "leader" && c.country === player) return "speech";
    if (c.kind === "election") return "elections";
    if (c.kind === "crackdown") return "protest";
  }
  if (lostLand) return "refugees";
  if (gainedLand) return "war";
  return undefined;
}

/**
 * Whether a state's own figures are a turn's: the turn is the last it holds, played or applied ahead of its text
 * (engine/stages.ts bringAhead). Until a turn being written is applied, the state is the one before it.
 */
export const holdsTurn = (state: Pick<GameState, "chronicle">, entry: Pick<ChronicleEntry, "turn">): boolean => state.chronicle.at(-1)?.turn === entry.turn;

/**
 * The newspaper for a turn. `latest`: the game's last turn, whose figures are the state's own (holdsTurn); another turn
 * prints the figures its entry kept, and one not yet applied has none, its economy page still being set.
 * `pending`: the stages still being written, while the turn is under way.
 */
export function buildPaper(entry: ChronicleEntry, state: GameState, tools: PaperTools, { latest, pending, supply }: { latest: boolean; pending?: readonly TurnArea[]; supply?: Provision | null }): Paper {
  const { t, describe, region, country, num, figure: fmt } = tools;
  const player = state.player;
  const d = dressing(state);
  const censored = d >= CENSORED;
  const pressLaw = (state.politics?.laws?.press as Paper["press"] | undefined) ?? (d >= 0.85 ? "state" : d >= CENSORED ? "censored" : d > 0 ? "restricted" : "free");
  const master = readMasterPaper(entry);
  // While the text is written, a page of the game master's prints once it is whole – the page of the last article
  // written is still being set – so a page's lead, the heaviest of it as the checked paper has it (engine/paper.ts
  // sanitizePaper), never changes once shown, nor its articles beside it (PM, 18 December: the paper jumped as it filled).
  const texting = Boolean(pending?.includes("story"));
  const unfinished = texting ? master?.articles.at(-1)?.n : undefined;
  const whole = (master?.articles ?? []).filter((a) => a.n !== unfinished);
  // The game master set the paper's pages: the engine's own articles are short items beside its.
  const own = whole.length > 0;
  const articles: PaperArticle[] = [];
  let n = 0;
  const id = () => `a${entry.turn}-${(n += 1)}`;

  // The fronts: land the player lost and took, and where the line moved.
  const atWar = state.wars.some((w) => w.attackers.includes(player) || w.defenders.includes(player));
  let lostLand = 0;
  let gainedLand = 0;
  for (const c of entry.applied) {
    if (c.kind !== "occupy" && !(c.kind === "liberate" && !c.peaceful)) continue;
    if (c.from === player && c.to !== player) lostLand += 1;
    else if (c.to === player && c.from !== player) gainedLand += 1;
  }

  // The figures: the truth (the latest turn's state, or what the entry kept), and as the paper prints them.
  const truthNow = latest ? trueFigures(state) : {};
  const after = entry.economy?.after;
  const before = entry.economy?.before;
  const truthOf = (k: HomeFigure): number | undefined => truthNow[k] ?? (after && k in after ? (after as unknown as Record<string, number>)[k] : undefined);
  const beforeOf = (k: HomeFigure): number | undefined => (before && k in before ? (before as unknown as Record<string, number>)[k] : undefined);
  const figure = (k: HomeFigure): PaperFigure | null => {
    const truth = truthOf(k);
    if (truth === undefined) return null;
    const was = beforeOf(k);
    return { key: k, printed: officialFigure(k, truth, d), truth, ...(was !== undefined ? { before: officialFigure(k, was, d) } : {}) };
  };
  const figures = ECONOMY_FIGURES.map(figure).filter((f): f is PaperFigure => f !== null);
  const printedGrowth = figures.find((f) => f.key === "growth")?.printed;
  const printedInflation = figures.find((f) => f.key === "inflation")?.printed;

  // What changed, by subject; the numbers (stat swings) fold away; the fronts are their own article.
  const staged: Record<PrintedPage, { lines: string[]; folded: string[] }> = { front: { lines: [], folded: [] }, economy: { lines: [], folded: [] }, army: { lines: [], folded: [] }, politics: { lines: [], folded: [] }, world: { lines: [], folded: [] } };
  const world: AppliedChange[] = [];
  const quiet: string[] = [];
  for (const c of sortChanges(entry.applied)) {
    const stage = reportStage(c, player, atWar);
    if (!stage) continue;
    if (censored && hushed(c, player)) {
      quiet.push(describe(c));
      continue;
    }
    if (stage === "world") world.push(c);
    else (c.kind === "stats" ? staged[STAGE_PAGE[stage]].folded : staged[STAGE_PAGE[stage]].lines).push(describe(c));
  }
  const { lines: worldLines, groups } = groupTerritory(world);
  const worldRegions: string[] = [];
  for (const g of groups) {
    const names = g.regions.map(region);
    worldRegions.push(...g.regions);
    const shown = names.slice(0, 6).join(", ") + (names.length > 6 ? ` +${names.length - 6}` : "");
    staged.world.lines.push(t(g.kind === "leave" ? "change.leaves" : "change.annex", { region: shown, from: country(g.from), to: country(g.to) }));
  }
  for (const c of worldLines) (c.kind === "stats" ? staged.world.folded : staged.world.lines).push(describe(c));
  const routineOn = (page: PrintedPage) => (entry.routine ?? []).filter((a) => MINISTRY_PAGE[a.ministry] === page && a.held !== "toggle" && seesMinistry(state, a.ministry));

  // The game master's articles, on its pages with its weights.
  for (const a of whole) {
    articles.push({
      id: id(),
      page: a.page,
      headline: a.headline,
      body: a.body,
      photo: a.photo,
      regions: a.regions.length ? a.regions : undefined,
      countries: a.countries.length ? a.countries : undefined,
      n: a.n,
      weight: a.weight,
      by: "master",
    });
  }

  // The front page of a paper the engine makes: the story, the government's way under censorship. While the text is
  // written it stands as a proof, the front page being set, until the game master's first page is whole and takes its
  // place (PM, 19 December: the front should not stand empty while the master writes).
  const story = entry.narrative.trim();
  const storyToSecret = censored && Boolean(story) && !master?.secret?.text;
  if (!own && (entry.headline || story)) {
    const photo = leadPhoto(entry, player, lostLand, gainedLand);
    const home = changedRegions(entry.applied).filter((r) => state.regions[r]?.owner === player || state.regions[r]?.controller === player);
    if (censored) {
      const headline = lostLand ? t("paper.state.holds") : gainedLand ? t("paper.state.victories") : t("paper.state.united");
      const bits = [t("paper.state.body")];
      if (printedGrowth !== undefined) bits.push(t(printedGrowth >= 0 ? "paper.state.growth" : "paper.state.growthPlan", { n: num(printedGrowth) }));
      if (atWar) bits.push(t(lostLand ? "paper.state.front.hold" : "paper.state.front.win"));
      articles.push({ id: id(), page: "front", headline, body: bits.join(" "), photo, countries: [player], regions: home.length ? home : undefined, lead: true, by: "engine" });
    } else {
      articles.push({ id: id(), page: "front", headline: entry.headline || t("paper.front.untitled"), body: story, photo, countries: [player], regions: home.length ? home : undefined, lead: true, by: "engine" });
    }
  }

  // The economy: the period's lines and the figures as printed.
  {
    const fell = printedGrowth !== undefined && printedGrowth < 0;
    const dear = printedInflation !== undefined && printedInflation >= 10;
    const grew = printedGrowth !== undefined && printedGrowth >= 0.05;
    const said = headOf(staged.economy.lines);
    const headline = censored
      ? t("paper.economy.state")
      : fell
        ? t("paper.economy.fell", { n: num(Math.abs(printedGrowth!)) })
        : dear
          ? t("paper.economy.prices", { n: num(printedInflation!) })
          : grew
            ? t("paper.economy.grew", { n: num(printedGrowth!) })
            : printedInflation !== undefined
              ? t("paper.economy.steady", { n: num(printedInflation) })
              : said.headline;
    const economyLines = headline === said.headline ? said.lines : staged.economy.lines;
    const routine = routineOn("economy");
    // A paragraph from the figures as printed: output, growth and prices.
    const printed = (k: HomeFigure) => figures.find((f) => f.key === k)?.printed;
    const gdp = printed("gdp");
    const told = [
      gdp !== undefined ? t("paper.economy.gdp", { gdp: fmt("gdp", gdp) }) : "",
      printedGrowth !== undefined ? t(printedGrowth >= 0 ? "paper.economy.growth" : "paper.economy.shrink", { n: num(Math.abs(printedGrowth)) }) : "",
      printedInflation !== undefined ? t("paper.economy.inflation", { n: num(printedInflation) }) : "",
    ].filter(Boolean);
    const body = told.length ? `${censored ? t("paper.economy.official") : t("paper.economy.lead")} ${told.join(", ")}.` : undefined;
    if (staged.economy.lines.length || staged.economy.folded.length || figures.length || routine.length)
      articles.push({ id: id(), page: "economy", headline, body, lines: economyLines, folded: staged.economy.folded, routine, figures, countries: [player], by: "engine" });
  }

  // The army: the fronts in one article, the orders to the armies and the army's other news.
  // The player's own fronts: land that changed hands with them, and fights in provinces they hold or attack.
  const involves = (c: AppliedChange): boolean => {
    switch (c.kind) {
      case "occupy":
      case "liberate":
      case "behind":
        return c.from === player || c.to === player;
      case "contest":
      case "repel":
        return c.by === player || c.holder === player;
      default:
        return false;
    }
  };
  const ownFront = entry.applied.filter((c) => isFrontChange(c) && involves(c));
  const fronts = frontCounts(ownFront);
  const frontRegions = [...new Set(ownFront.map((c) => ("region" in c ? c.region : "")).filter(Boolean))];
  // Under censorship the paper prints only the orders carried out; how the rest went is the secret report's.
  const armyOrders = (entry.sectors ?? []).flatMap((s) =>
    s.order && (!censored || s.order.fate === "done") ? [t("paper.army.order", { order: t(`order.kind.${s.order.kind}` as MessageKey), fate: t(`order.fate.${s.order.fate}` as MessageKey) })] : [],
  );
  const armyRoutine = routineOn("army");
  const fronted = Boolean(fronts.taken || fronts.moved || armyOrders.length);
  if (fronted) {
    const headline = censored ? (lostLand ? t("paper.army.state.hold") : t("paper.army.state.win")) : lostLand && lostLand >= gainedLand ? t("paper.army.lost", { n: lostLand }) : gainedLand ? t("paper.army.gained", { n: gainedLand }) : t("paper.army.moved", { n: fronts.moved });
    // Under censorship the paper counts only the land taken; in a free press, every way the line went.
    const counts = censored
      ? gainedLand
        ? t("paper.army.state.gained", { n: gainedLand })
        : t("paper.army.state.body")
      : [gainedLand ? t("paper.army.body.gained", { n: gainedLand }) : "", lostLand ? t("paper.army.body.lost", { n: lostLand }) : "", fronts.moved ? t("paper.army.body.moved", { n: fronts.moved }) : ""].filter(Boolean).join(" ");
    // The front's figures as printed: under censorship the land taken and the army's strength where it is published.
    const troops = truthOf("troops");
    const troopsPrinted = troops === undefined ? undefined : officialFigure("troops", troops, d);
    const facts = [
      gainedLand ? { label: t("paper.fact.taken"), value: num(gainedLand) } : null,
      !censored && lostLand ? { label: t("paper.fact.lost"), value: num(lostLand) } : null,
      !censored && fronts.moved ? { label: t("paper.fact.moved"), value: num(fronts.moved) } : null,
      troopsPrinted !== undefined ? { label: t("economy.troops"), value: fmt("troops", troopsPrinted) } : null,
    ].filter((f): f is { label: string; value: string } => f !== null);
    const regions = frontRegions.length ? frontRegions : undefined;
    // A text that only says the headline again is left out.
    const told = counts && counts.replace(/[.\s]+$/, "") !== headline ? counts : undefined;
    // Beside the game master's pages one short item holds the fronts and the army's news; a paper the engine makes leads its army page with the fronts.
    articles.push(
      own
        ? { id: id(), page: "army", headline, body: told, lines: [...armyOrders, ...staged.army.lines], folded: staged.army.folded, routine: armyRoutine, regions, facts, by: "engine" }
        : { id: id(), page: "army", headline, body: told, lines: armyOrders, photo: atWar ? "war" : undefined, regions, facts, lead: true, by: "engine" },
    );
  }
  if (!(own && fronted) && (staged.army.lines.length || staged.army.folded.length || armyRoutine.length)) {
    const said = headOf(staged.army.lines);
    articles.push({ id: id(), page: "army", headline: said.headline, lines: said.lines, folded: staged.army.folded, routine: armyRoutine, by: "engine" });
  }

  // Politics at home.
  const politicsRoutine = routineOn("politics");
  if (staged.politics.lines.length || staged.politics.folded.length || politicsRoutine.length) {
    const photo = entry.applied.some((c) => c.kind === "election") ? "elections" : entry.applied.some((c) => c.kind === "crackdown") ? "protest" : undefined;
    const said = headOf(staged.politics.lines);
    articles.push({ id: id(), page: "politics", headline: said.headline, lines: said.lines, folded: staged.politics.folded, routine: politicsRoutine, photo: own ? undefined : photo, countries: [player], by: "engine" });
  }
  // The votes: each election's winner and share.
  const votes = entry.applied.flatMap((c) => (c.kind === "election" ? [{ label: t("paper.fact.votes"), value: `${c.candidate ?? c.winner} – ${num(c.share)}%` }] : []));
  if (votes.length) {
    const on = articles.find((a) => a.page === "politics");
    if (on) on.facts = [...(on.facts ?? []), ...votes];
  }

  // The world: in a paper the engine makes, the weightiest of the game master's news as articles; the rest, and every
  // one beside the master's own pages, as short notes with the map's changes abroad, under no headline of their own.
  const eventArticles = own ? [] : entry.events.slice(0, WORLD_ARTICLES);
  const otherNews = entry.events.slice(eventArticles.length).map((e) => e.title);
  eventArticles.forEach((e, i) => articles.push({ id: id(), page: "world", headline: e.title, body: e.body, photo: i === 0 ? EVENT_PHOTO[e.kind] : undefined, countries: e.countries, lead: i === 0, by: "master" }));
  staged.world.lines.unshift(...otherNews);
  const worldRoutine = routineOn("world");
  if (staged.world.lines.length || staged.world.folded.length || worldRoutine.length)
    articles.push({ id: id(), page: "world", headline: "", lines: staged.world.lines, folded: staged.world.folded, routine: worldRoutine, regions: worldRegions.length ? worldRegions : undefined, by: "engine" });

  // The orders, as the paper prints them.
  const verdictsPrinted = !censored;
  const decisions: PaperDecision[] = entry.orders.map((text, i) => ({ text, verdict: entry.verdicts?.find((v) => v.n === i + 1) }));

  // The secret report, for those who hear the ministers.
  const role = state.role;
  const hears = !role || role.kind !== "opposition";
  const ministries = [...new Set([...(entry.reports ?? []).map((r) => r.ministry), ...(entry.briefs ?? []).map((b) => b.ministry)])].filter((m) => hearsMinister(state, m));
  // Ministers who fear the leader dress up even this report (engine/official.ts secretDressing): its figures are their
  // version of the truth, the worse the news the further from it.
  const reported = (k: HomeFigure, truth: number | undefined) => (truth === undefined ? undefined : secretFigure(k, truth, secretDressing(state, k)));
  // The market: the engine's supply as it stands now, so only on the latest turn's paper; under censorship the paper
  // prints the plan, and the secret report the shortfall and the queues.
  const market = marketLines(printedInflation, entry, latest ? supply : null, censored, latest ? state.countries[player]?.economy?.overhang : undefined);
  const shortfalls = censored ? market.truth : [];
  if (censored && market.queues) quiet.push(t("paper.prices.queues"));
  const unapplied = Boolean(pending?.length) && !latest;
  const secret: SecretReport | null = hears
    ? {
        text: master?.secret?.text || undefined,
        dressed: unapplied ? 0 : secretDressing(state),
        ...(unapplied ? { setting: true as const } : {}),
        story: storyToSecret ? story : undefined,
        // The orders' fate with the reasons, which the paper never prints, in a free country as under censorship.
        verdicts: decisions.some((x) => x.verdict) ? decisions : undefined,
        hushed: quiet.length ? quiet : undefined,
        figures: d > 0 ? figures.filter((f) => f.printed !== f.truth).map((f) => ({ ...f, truth: reported(f.key, f.truth) })) : [],
        ...(shortfalls.length ? { supply: shortfalls } : {}),
        ministries,
      }
    : null;

  // The pages still being set (engine/stages.ts): the decisions come first and the text that writes the paper last.
  // Until the game master's first page is whole, the engine's paper stands with its subjects being set, its front page
  // among them while the text is written; then the master's whole pages, with one being set after the last.
  const setting: PrintedPage[] = [];
  if (pending?.length && !own) {
    if (texting) setting.push("front");
    setting.push("economy", "army", "politics", "world");
  }
  const writing = own && texting;

  const abroad = master?.abroad ?? [];
  const prices = market.lines;
  const room: PaperRoom = {
    decisions: decisions.length ? 40 + decisions.reduce((sum, x) => sum + (x.text.length + (verdictsPrinted && x.verdict ? 14 : 0)) * PER_CHAR.small + 8, 0) : 0,
    secret: Boolean(secret),
    prices: prices.length || master?.market ? 34 + prices.length * 26 + prices.filter((p) => p.cause).length * 18 + (master?.market?.length ?? 0) * PER_CHAR.small : 0,
    abroad: abroad.length ? 34 + abroad.reduce((sum, q) => sum + q.text.length * PER_CHAR.small + 24, 0) : 0,
  };
  const sheets: PaperSheet[] = paginate(articles, setting, writing, room).map((s, i) => ({ ...s, n: i + 1 }));
  return {
    dressing: d,
    press: pressLaw,
    articles,
    decisions,
    verdictsPrinted,
    secret,
    setting,
    sheets,
    abroad,
    prices,
    ...(master?.market ? { market: master.market } : {}),
  };
}


/** Supplied to this share of need or more, a need is met: the box says "no shortages". */
const MET = 99.5;
/** A money overhang from this share of GDP leaves queues in the shops (engine/economy.ts). */
const QUEUES = 0.01;

/**
 * The market as the paper prints it (Ivan, 1 December). The engine keeps no price of bread or fuel and no rate of
 * exchange, only the level of prices and how well each need is supplied (engine/provision.ts): so the box gives the
 * period's rise of prices as the printed inflation has it, bread and fuel as the share of need the market covers with
 * what holds it back most, and queues while money has nothing to buy. Supply has no official figure: a censored paper
 * prints "as planned" and keeps the shortfall and the queues for the secret report. Never a figure the engine does not
 * count.
 */
function marketLines(printedInflation: number | undefined, entry: ChronicleEntry, supply: Provision | null | undefined, censored: boolean, overhang: number | undefined): { lines: PriceLine[]; truth: SupplyTruth[]; queues: boolean } {
  const lines: PriceLine[] = [];
  const truth: SupplyTruth[] = [];
  if (printedInflation !== undefined) {
    const days = Math.max(1, (Date.parse(entry.to) - Date.parse(entry.from)) / 86_400_000);
    lines.push({ item: "prices", change: Math.round((Math.pow(1 + printedInflation / 100, days / 365) - 1) * 1000) / 10 });
  }
  for (const [item, kind] of [
    ["bread", "food"],
    ["fuel", "energy"],
  ] as const) {
    const line = supply?.lines.find((l) => l.kind === kind);
    if (!line) continue;
    const level = Math.round(line.level);
    const cause = level < MET ? line.causes.find((c) => !line.up.includes(c)) : undefined;
    lines.push(censored ? { item } : { item, level, ...(cause ? { cause } : {}) });
    if (level < MET) truth.push({ item, level, ...(cause ? { cause } : {}) });
  }
  const queues = (overhang ?? 0) >= QUEUES;
  if (queues && !censored) lines.push({ item: "queues" });
  return { lines, truth, queues };
}
