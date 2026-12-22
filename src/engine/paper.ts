import { z } from "zod";
import type { HomePart, WorldPart } from "./outcome";
import type { GameState } from "./types";

/**
 * The turn's newspaper (docs/master-and-engine-plan.md, rounds 3–5 and 8, and the look's round 2 of 1 December): the
 * player's own country's press, its pages by weight (the fields agreed with Petr on 1 December: `page` the subject, `n`
 * the page it is set on), two or three quotes of the foreign press, a line on the market, and
 * the secret report after the last page. The text stage writes it after the decisions are settled, page by page, so the
 * paper fills in as it is written (round 8). The figures are not the master's – the client adds them from the engine, the
 * published figure on a page and the market's prices (engine/official.ts) and the true one in the secret report.
 */

/**
 * How many pages a turn's paper has, the owner's «от хода, но от 4 до 10» (round 2): the number follows how much happened
 * within these bounds, plus the secret report.
 */
export const PAPER_PAGES_MIN = 4;
export const PAPER_PAGES_MAX = 10;

/**
 * News a page holds: a lead article and two or three small ones (the owner's layout, round 2), so about three items of
 * news, the low end, fill a page.
 */
const NEWS_PER_PAGE = 3;

/** At most this many articles on one page: its lead and three small ones (round 2). */
const PER_PAGE = 4;

/**
 * An article's subject, its `page` (the sections the paper had before round 2): the government and the country as a
 * whole, the economy, the army and the war, politics and the street, the world. The client sets the engine's own figures
 * and briefs beside the article of their subject; an article with no page number of its own goes to its subject's place.
 */
export const PAPER_SUBJECTS = ["front", "economy", "army", "home", "world"] as const;
export type PaperSubject = (typeof PAPER_SUBJECTS)[number];

/**
 * The outcomes the owner draws as black-and-white press photos, one fits any country and era (round 4). An article names
 * the one that fits; the client shows it when it is drawn.
 */
export const PAPER_PHOTOS = [
  "war",
  "battle",
  "ruins",
  "refugees",
  "peace",
  "treaty",
  "summit",
  "speech",
  "elections",
  "parliament",
  "coup",
  "protest",
  "strike",
  "famine",
  "crisis",
  "factory",
  "harvest",
  "rocket",
  "parade",
  "funeral",
  // The owner's own picks among the outcomes (PM, 30 November): the sea, disasters, disease, the bomb, an oath, a nation's day, sport.
  "naval",
  "disaster",
  "epidemic",
  "atom",
  "oath",
  "independence",
  "sport",
] as const;
export type PaperPhoto = (typeof PAPER_PHOTOS)[number];

const ArticleSchema = z.object({
  page: z.enum(PAPER_SUBJECTS),
  /**
   * The page it is set on, 1 the front page; an old save's article has none and takes its subject's place. A number off
   * the paper is no page: the article is dropped, never set on the front page ahead of the lead.
   */
  n: z.coerce.number().int().min(1).max(PAPER_PAGES_MAX * 2).optional(),
  /** 5 the period's main news, 1 a note: the heaviest leads its page. */
  weight: z.coerce.number().int().min(1).max(5).catch(1).default(1),
  headline: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(1500),
  photo: z.enum(PAPER_PHOTOS).optional().catch(undefined),
  countries: z.array(z.string().trim().min(1).max(80)).max(8).catch([]).default([]),
  regions: z.array(z.string().trim().min(1).max(80)).max(8).catch([]).default([]),
});
export type Article = z.infer<typeof ArticleSchema>;

/** A foreign paper's words about the player's country, under a generic attribution ("a London morning paper"), and the paper's country. */
const QuoteSchema = z.object({
  source: z.string().trim().min(1).max(80),
  text: z.string().trim().min(1).max(300),
  country: z.string().trim().min(1).max(80).optional().catch(undefined),
});
export type AbroadQuote = z.infer<typeof QuoteSchema>;

/** At most this many articles in one answer: every page full. */
const MAX_ARTICLES = PAPER_PAGES_MAX * PER_PAGE;

/** Two or three quotes of the foreign press (round 2). */
const MAX_QUOTES = 3;

/** Items of a list that read; one that does not is dropped, not the answer. */
const readable = <T extends z.ZodTypeAny>(schema: T, max: number) =>
  z
    .array(z.unknown())
    .max(max)
    .catch([])
    .default([])
    .transform((items) =>
      items.flatMap((item) => {
        const read = schema.safeParse(item);
        return read.success ? [read.data as z.infer<T>] : [];
      }),
    );

/** The paper as an answer writes it; an article that does not read is dropped, not the answer. */
export const paperField = z
  .object({
    articles: readable(ArticleSchema, MAX_ARTICLES * 2),
    abroad: readable(QuoteSchema, MAX_QUOTES * 2).optional(),
    market: z.string().trim().min(1).max(200).optional().catch(undefined),
    secret: z.object({ text: z.string().trim().min(1).max(3000) }).optional().catch(undefined),
  })
  .catch({ articles: [] })
  .default({ articles: [] });
export type Paper = z.infer<typeof paperField>;

/**
 * A text of a saved paper: room for twice the answer's own limit, since a text the player had written again in the game's
 * language may run to 1.75 times the one it replaced and 20 characters (engine/language.ts longestFor). A longer one is cut.
 */
const savedText = (max: number) => z.string().min(1).transform((s) => s.slice(0, 2 * max));

/** A saved list, at most `max` items of it: one that does not read is dropped, not the paper. */
const saved = <T extends z.ZodTypeAny>(schema: T, max: number) =>
  z.array(z.unknown()).transform((items) =>
    items.slice(0, max).flatMap((item) => {
      const read = schema.safeParse(item);
      return read.success ? [read.data as z.infer<T>] : [];
    }),
  );

/**
 * The paper on a turn of a save (engine/schema.ts): a file a player brings in is not to be trusted, so every list and text
 * has its limit. A paper that does not read is dropped, never the save; a turn without one keeps none.
 */
export const savedPaper = z
  .object({
    articles: saved(ArticleSchema.extend({ headline: savedText(200), body: savedText(1500) }), MAX_ARTICLES),
    abroad: saved(QuoteSchema.extend({ source: savedText(80), text: savedText(300) }), MAX_QUOTES).optional(),
    market: savedText(200).optional().catch(undefined),
    secret: z.object({ text: savedText(3000) }).optional().catch(undefined),
  })
  .optional()
  .catch(undefined);

/**
 * Real papers' titles, in the languages the master writes: a quote is never put in a real paper's mouth (round 2), so an
 * attribution that names one is dropped. Not every paper there was – the ones a model reaches for first.
 */
const REAL_TITLE =
  /\b(times|pravda|izvestia|guardian|telegraph|daily (mail|express|mirror|herald)|le monde|le figaro|figaro|le temps|washington post|wall street journal|economist|spiegel|frankfurter|beobachter|corriere|stampa|el pa[ií]s|asahi|yomiuri|xinhua|people's daily|reuters|associated press|tass|bbc|cnn|bild|z[uü]rcher|financial times|kommersant|vedomosti)\b|(правд|известия|таймс|гардиан|телеграф|монд|фигаро|шпигель|франкфуртер|беобахтер|синьхуа|жэньминь|рейтер|тасс|коммерсант|ведомост|известі)/i;

/** A line on the market carries no figure: the engine prints the prices beside it (round 2). */
const FIGURE = /\d/;

/**
 * The paper checked: page numbers in order with no gaps, 1 the front, at most PAPER_PAGES_MAX pages and PER_PAGE articles
 * a page, the heaviest first on each (an article without a number takes its subject's place); countries and provinces
 * that exist; quotes without a real paper's title; a market line without figures. What it drops is counted.
 */
export function sanitizePaper(state: Pick<GameState, "countries" | "regions">, raw: Paper | undefined): { paper: Paper; dropped: number } {
  const all = raw?.articles ?? [];
  const at = (a: Article) => a.n ?? PAPER_SUBJECTS.indexOf(a.page) + 1;
  const sorted = [...all].sort((x, y) => at(x) - at(y) || y.weight - x.weight);
  // The pages as written, renumbered from 1 with no gaps; an article past the last page or on a full page is dropped.
  const numbers = [...new Set(sorted.map(at))].slice(0, PAPER_PAGES_MAX);
  const onPage = new Map<number, number>();
  const articles = sorted.flatMap((a) => {
    const n = numbers.indexOf(at(a)) + 1;
    const count = onPage.get(n) ?? 0;
    if (n < 1 || count >= PER_PAGE) return [];
    onPage.set(n, count + 1);
    return [{ ...a, n, countries: a.countries.filter((c) => state.countries[c]), regions: a.regions.filter((r) => state.regions[r]) }];
  });
  const quotes = raw?.abroad ?? [];
  const abroad = quotes
    .filter((q) => !REAL_TITLE.test(q.source))
    .slice(0, MAX_QUOTES)
    .map(({ country, ...q }) => (country && state.countries[country] ? { ...q, country } : q));
  const market = raw?.market && !FIGURE.test(raw.market) ? raw.market : undefined;
  const dropped = all.length - articles.length + quotes.length - abroad.length + (raw?.market && !market ? 1 : 0);
  return {
    paper: { articles, ...(abroad.length ? { abroad } : {}), ...(market ? { market } : {}), ...(raw?.secret ? { secret: raw.secret } : {}) },
    dropped,
  };
}

/** Items of news in one decided field: a list's entries, an object's lists and its own words. */
function news(value: unknown): number {
  if (Array.isArray(value)) return value.length;
  if (value === null || value === undefined || value === "") return 0;
  if (typeof value !== "object") return 1;
  const values = Object.values(value);
  const nested = values.filter((v) => v !== null && typeof v === "object").reduce<number>((n, v) => n + news(v), 0);
  return nested + (values.some((v) => v !== null && v !== undefined && v !== "" && typeof v !== "object") ? 1 : 0);
}

/**
 * The paper's pages this period, by how much happened (round 2): the player's orders and what the decisions settled,
 * NEWS_PER_PAGE to a page, within PAPER_PAGES_MIN–PAPER_PAGES_MAX. The engine's own moves on quiet fronts are not news.
 */
export function paperPages(settled: { world: WorldPart; home: HomePart }, orders: readonly string[]): number {
  const fields: Record<string, unknown> = { ...settled.world, ...settled.home };
  const count = Object.entries(fields)
    .filter(([key]) => key !== "dropped" && key !== "plan" && key !== "fronts")
    .reduce((n, [, value]) => n + news(value), orders.length);
  return Math.max(PAPER_PAGES_MIN, Math.min(PAPER_PAGES_MAX, Math.ceil(count / NEWS_PER_PAGE)));
}
