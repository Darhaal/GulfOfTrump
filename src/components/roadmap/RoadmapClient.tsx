"use client";

import type { CSSProperties } from "react";
import { ExternalLink } from "lucide-react";
import AppHeader from "@/components/AppHeader";
import SiteFooter from "@/components/SiteFooter";
import { ui } from "@/components/ui/classes";
import { APP_NAME, APP_VERSION, REPO_URL } from "@/constants/app";
import { formatShortDate } from "@/engine/calendar";
import type { Locale } from "@/engine/types";
import { ROADMAP, ROADMAP_PAGE, type RoadmapPage, type RoadmapStatus } from "@/i18n/roadmap";
import { useLocalePath } from "@/i18n/routeLocale";
import { useI18n } from "@/i18n/useI18n";

/**
 * The line's colour by status, in oil pigments (globals.css): sap green for
 * what is out, yellow ochre for what is being made, crimson lake for what is
 * not done yet – which is also dashed, and the version being made has a live
 * dot in its ring.
 */
const PAINT: Record<RoadmapStatus, { border: string; text: string; fill: string }> = {
  released: { border: "border-oil-green", text: "text-oil-green", fill: "bg-oil-green" },
  current: { border: "border-oil-ochre", text: "text-oil-ochre", fill: "bg-oil-ochre" },
  planned: { border: "border-oil-red", text: "text-oil-red", fill: "bg-oil-red" },
};

const paint = (index: number) => PAINT[ROADMAP[index].status];

/** A version's line: its colour, dashed when only planned. */
function line(index: number) {
  return `${paint(index).border} ${ROADMAP[index].status === "planned" ? "border-dashed" : "border-solid"}`;
}

/*
 * The geometry of the snake on a wide screen: every row is 150 px tall (a
 * version takes one, or more when it has many features), its line 54 px
 * from the row's top (under a 36 px band for the
 * version's number); the turn to the next row is a half-round outside the
 * row, 48 px wide. On a phone the line runs straight down.
 */
const SEGMENT = "absolute border-l-4 md:top-[52px] md:h-0 md:w-1/2 md:border-l-0 md:border-t-4";

/** The line through a station: in from the previous one, out to the next (each a version's line, by index). */
function Segments({ into, out }: { into?: number; out?: number }) {
  return (
    <>
      {into !== undefined && <span aria-hidden className={`${SEGMENT} start-[17px] top-0 h-1/2 md:start-0 ${line(into)}`} />}
      {out !== undefined && <span aria-hidden className={`${SEGMENT} start-[17px] top-1/2 h-1/2 md:start-1/2 ${line(out)}`} />}
    </>
  );
}

/** A version's station: a larger ring, the number above it and the date or status below. */
function VersionStop({ index, out, page, locale }: { index: number; out: boolean; page: RoadmapPage; locale: Locale }) {
  const step = ROADMAP[index];
  const colour = paint(index);
  const status = step.status === "released" && step.date ? formatShortDate(step.date, locale) : page.status[step.status];
  return (
    <li className="relative flex items-center gap-3 py-3 md:flex-col md:gap-0 md:py-0">
      <Segments into={index > 0 ? index - 1 : undefined} out={out ? index : undefined} />
      <span className="relative z-10 grid w-[38px] shrink-0 place-items-center md:h-9">
        <span className={`grid h-8 w-8 place-items-center rounded-full border-[5px] bg-surface ${colour.border}`}>
          {step.status === "current" && <span className={`h-2.5 w-2.5 rounded-full ${colour.fill}`} />}
        </span>
      </span>
      <span className="text-xl font-black tracking-tight tabular-nums text-ink [direction:ltr] md:order-first md:flex md:h-9 md:items-end md:pb-1">{step.version ?? page.later}</span>
      <span className={`text-2xs font-bold uppercase tracking-wider [direction:ltr] md:mt-2 md:max-w-[8.5rem] md:text-center md:leading-snug ${colour.text}`}>{status}</span>
    </li>
  );
}

/** A feature's station: a small ring and its name. */
function FeatureStop({ name, index, last }: { name: string; index: number; last: boolean }) {
  return (
    <li className="relative flex items-center gap-3 py-1.5 md:flex-col md:gap-0 md:py-0">
      <Segments into={index} out={last ? undefined : index} />
      <span aria-hidden className="hidden md:block md:h-9" />
      <span className="relative z-10 grid w-[38px] shrink-0 place-items-center md:h-9">
        <span className={`h-4 w-4 rounded-full border-[3px] bg-surface ${paint(index).border}`} />
      </span>
      <span className="text-sm font-bold leading-tight text-ink [direction:ltr] md:mt-2 md:px-2 md:text-center md:text-[13px]">{name}</span>
    </li>
  );
}

/** The half-round from the end of one row down to the start of the next, outside the rows, in the row's own line. */
function Turn({ index, left }: { index: number; left: boolean }) {
  return (
    <span
      aria-hidden
      className={`absolute top-[52px] hidden h-[154px] w-12 border-y-4 md:block ${left ? "right-full rounded-l-[48px] border-l-4" : "left-full rounded-r-[48px] border-r-4"} ${line(index)}`}
    />
  );
}

/** At most this many features on one row; a longer version goes on, without its station, over the next rows. */
const ROW_STOPS = 8;

interface RowOfLine {
  /** The version, by index. */
  index: number;
  /** The row that opens with the version's station. */
  first: boolean;
  features: string[];
}

/** The snake's rows: each version's features in rows of up to ROW_STOPS, split evenly. */
function rowsOf(locale: Locale): RowOfLine[] {
  return ROADMAP.flatMap((step, index) => {
    const all = step.features[locale];
    const count = Math.max(1, Math.ceil(all.length / ROW_STOPS));
    const size = Math.ceil(all.length / count);
    return Array.from({ length: count }, (_, r) => ({ index, first: r === 0, features: all.slice(r * size, (r + 1) * size) }));
  });
}

/** One row: a version's station and its features, or the rest of its features; left to right or, on every second row, right to left. */
function Row({ row, number, last, page, locale }: { row: RowOfLine; number: number; last: boolean; page: RoadmapPage; locale: Locale }) {
  const { index, first, features } = row;
  const back = number % 2 === 1;
  const columns = { "--stops": features.length } as CSSProperties;
  return (
    <li className="relative md:h-[150px]" data-status={ROADMAP[index].status}>
      <ol
        style={columns}
        className={`grid ${first ? "md:grid-cols-[9rem_repeat(var(--stops),minmax(0,1fr))]" : "md:grid-cols-[repeat(var(--stops),minmax(0,1fr))]"} ${back ? "md:[direction:rtl]" : ""}`}
      >
        {first && <VersionStop index={index} out={features.length > 0 || !last} page={page} locale={locale} />}
        {features.map((name, i) => (
          <FeatureStop key={name} name={name} index={index} last={last && i === features.length - 1} />
        ))}
      </ol>
      {!last && <Turn index={index} left={back} />}
    </li>
  );
}

/** A short piece of line with a station, for the legend: each status in its colour and stroke. */
function Sample({ status }: { status: RoadmapStatus }) {
  const colour = PAINT[status];
  return (
    <span aria-hidden className="relative inline-flex h-5 w-11 items-center">
      <span className={`w-full border-t-4 ${colour.border} ${status === "planned" ? "border-dashed" : "border-solid"}`} />
      <span className={`absolute left-1/2 grid h-5 w-5 -translate-x-1/2 place-items-center rounded-full border-4 bg-surface ${colour.border}`}>
        {status === "current" && <span className={`h-1.5 w-1.5 rounded-full ${colour.fill}`} />}
      </span>
    </span>
  );
}

/**
 * The roadmap: one line through every version, its main features as stations, from what is out to what is planned;
 * `embedded` is the menu's help panel, without a header or footer.
 */
export default function RoadmapClient({ embedded = false }: { embedded?: boolean }) {
  const { locale, t } = useI18n();
  const localized = useLocalePath();
  const page = ROADMAP_PAGE[locale];
  const rows = rowsOf(locale);
  return (
    <div className={embedded ? "" : "min-h-screen"}>
      {!embedded && <AppHeader back={localized("/")} title={page.title} subtitle={`${APP_NAME} · ${t("app.stage")} ${APP_VERSION}`} />}
      <main className={embedded ? "grid gap-8" : "mx-auto grid max-w-[1400px] gap-8 px-4 py-8"}>
        <section>
          <h1 className={`font-black leading-none text-ink ${embedded ? "text-[28px] tracking-[-0.04em] md:text-[34px]" : "text-3xl md:text-5xl tracking-tighter"}`}>
            {page.title}
            {!embedded && <span className="text-accent">.</span>}
          </h1>
          <p className="mt-4 max-w-2xl text-base font-medium leading-relaxed text-muted">{page.lead}</p>
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
            {(["released", "current", "planned"] as const).map((s) => (
              <li key={s} className="flex items-center gap-2 text-xs font-bold text-ink">
                <Sample status={s} />
                {page.status[s]}
              </li>
            ))}
          </ul>
        </section>

        {/* Room on both sides for the turns. */}
        <ol className="md:px-12">
          {rows.map((row, i) => (
            <Row key={`${ROADMAP[row.index].version ?? "later"}-${i}`} row={row} number={i} last={i === rows.length - 1} page={page} locale={locale} />
          ))}
        </ol>

        <section className="flex flex-wrap items-center justify-between gap-3 text-sm font-medium text-muted">
          <p className="max-w-2xl">{page.note}</p>
          <a href={`${REPO_URL}/blob/main/CHANGELOG.md`} target="_blank" rel="noreferrer" className={`${ui.secondary} px-3 py-2 text-xs`}>
            {page.changelog}
            <ExternalLink className="h-3 w-3 text-muted" />
          </a>
        </section>

        {!embedded && <SiteFooter />}
      </main>
    </div>
  );
}
