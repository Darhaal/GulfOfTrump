"use client";

import { Activity, Banknote, ChevronDown, Gem, Percent, PiggyBank, Scale, Shield, TrendingUp, TriangleAlert, type LucideIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { RESOURCE_COLORS } from "@/components/map/colors";
import { GlossaryText, Term, TextTip } from "@/components/ui/Term";
import { type Crisis, interestRate } from "@/engine/crises";
import { balance, type Accounts } from "@/engine/economy";
import type { HomeFigure, HomeView } from "@/engine/official";
import type { Economy, EconomyFigures, ScenarioId } from "@/engine/types";
import type { TermId } from "@/i18n/glossary";
import type { MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/useI18n";
import ResourceLedger, { ledgerTypes, resourceState, STATE_TONE } from "./ResourceLedger";

/**
 * The player's state of the nation along the top of the game screen: GDP,
 * the budget, debt, reserves, prices and the army in one row, then the
 * country's tension (unrest, 0–100) and its crises, then the strategic
 * resources folded into one chip — how many the country has enough of,
 * imports or lacks — that drops down into the list. The full accounts are on
 * the player's own country card. Each figure explains itself on hover, focus
 * or a tap (components/ui/Tip.tsx): what it is and what moves it, with the
 * glossary's terms inside opening hints of their own.
 *
 * When the row runs out of room it gives up details step by step (STEPS):
 * short names, then no names, then the turn's changes and side figures, then
 * GDP's own; the hints and the country card still hold all of them. Past the
 * last step the row scrolls (the mouse wheel too), and a figure it cannot
 * show whole fades out instead of being cut mid-value. The bar keeps one
 * height, so none of this moves the screen below it.
 *
 * A player who does not govern sees the figures their role knows
 * (engine/official.ts): an estimate marked "≈", a secret as "?", and the
 * row says whether these are the official figures or the post's estimates.
 */

/** A figure's look: a button with an icon, a name and a value. One the row cannot show whole (`data-cut`) fades out but stays focusable. */
const FIGURE =
  "flex shrink-0 cursor-help items-center gap-1.5 rounded-md px-0.5 outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-accent/50 data-cut:pointer-events-none data-cut:opacity-0";

/**
 * How many details the bar can give up while its row does not fit: 1 short names, 2 no names (the tension's too),
 * 3 the turn's changes and the side figures of debt, reserves and the army, 4 GDP's turn change, 5 GDP's growth.
 */
const STEPS = 5;
/**
 * The widths where the bar's parts change size: sm (the chips' names and the tension's meter), md (turn changes),
 * xl (text, the tension's name) and 2xl (side figures). The remembered widths are the whole bar's, so all of them count.
 */
const TIERS = [640, 768, 1280, 1536];

/** What a figure's hint says: a glossary term, with the bar's own words on what stands beside the figure; or a sentence of its own. */
type FigureTip = { term: TermId; extra?: MessageKey } | { text: MessageKey };

/** The country's crises behind one chip: how many, the worst in red, and what each leads to. */
function CrisisChip({ crises, economy, era }: { crises: Crisis[]; economy: Economy; era: ScenarioId }) {
  const { t, locale } = useI18n();
  const num = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 1 });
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
  if (!crises.length) return null;
  const critical = crises.some((c) => c.level === "critical");
  const value = (c: Crisis) =>
    c.kind === "shortage"
      ? (c.detail ?? "").split(", ").map((r) => t(`resource.${r}` as MessageKey)).join(", ")
      : c.kind === "street"
        ? t(`politics.protest.${c.detail ?? "riot"}` as MessageKey)
        : c.kind === "provision"
          ? `${t(`supply.${c.detail ?? "food"}` as MessageKey).toLowerCase()} ${num(c.value)}%`
          : num(c.value);
  return (
    <div ref={box} className="relative shrink-0">
      <TextTip
        as="button"
        label={t("crisis.title")}
        text={t("bar.hint.crises")}
        pinnable={false}
        silent={open}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-2xs font-black transition-colors ${critical ? "bg-red-600 text-white hover:bg-red-700" : "bg-amber-50 text-amber-700 hover:bg-amber-100"}`}
      >
        <TriangleAlert className="h-3.5 w-3.5" />
        <span className="max-sm:hidden">{t("crisis.title")}</span>
        <span className="tabular-nums">{crises.length}</span>
        <ChevronDown className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`} />
      </TextTip>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-1.5 max-h-[min(72vh,640px)] w-[min(400px,calc(100vw-24px))] overflow-y-auto overscroll-contain rounded-xl border border-line sheet p-3 shadow-lg shadow-shade/10">
          <div className="mb-2 text-2xs font-black uppercase tracking-widest text-muted">{t("crisis.title")}</div>
          <ul className="flex flex-col gap-2.5">
            {crises.map((c) => (
              <li key={c.kind} className="flex gap-2.5">
                <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${c.level === "critical" ? "bg-red-600" : "bg-amber-500"}`} />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2 text-xs font-black text-ink">
                    {t(`crisis.${c.kind}` as MessageKey, { value: value(c) })}
                    <span className={`text-2xs font-black uppercase tracking-wider ${c.level === "critical" ? "text-red-600" : "text-amber-700"}`}>{t(`crisis.${c.level}` as MessageKey)}</span>
                  </div>
                  <p className="mt-0.5 text-xs font-medium leading-snug text-muted">
                    {c.kind === "debt" ? t("crisis.debt.effect", { rate: num(interestRate(economy, era)) }) : t(`crisis.${c.kind}.effect` as MessageKey)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function ResourceBar({
  economy,
  accounts,
  crises = [],
  era,
  unrest,
  before,
  seen,
}: {
  economy: Economy;
  accounts?: Accounts;
  crises?: Crisis[];
  era: ScenarioId;
  /** The country's tension, 0–100 (its politics' unrest); missing until the politics are described. */
  unrest?: number;
  /** The books at the start of the last turn (its chronicle entry), for what the turn changed. */
  before?: EconomyFigures;
  /** How a role that does not govern knows each figure; `economy` then holds the figures it knows. */
  seen?: HomeView;
}) {
  const { t, money, moneyFine, moneyMoved, people, locale } = useI18n();
  const [shelf, setShelf] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const figures = useRef<HTMLDivElement>(null);
  const chip = useRef<HTMLDivElement>(null);
  const gap = seen ? (seen.balance.value ?? 0) : balance(economy);
  /** A figure as the role knows it: "≈" before an estimate, "?" for a secret. */
  const shown = (key: HomeFigure, value: string) => (seen?.[key].sight === "secret" ? "?" : seen?.[key].sight === "estimated" ? `≈ ${value}` : value);
  const known = (key: HomeFigure) => seen?.[key].sight !== "secret";
  const official = seen && Object.values(seen).some((v) => v.sight === "official");
  const pct = (n: number) => `${n > 0 ? "+" : ""}${n.toLocaleString(locale, { maximumFractionDigits: 1 })}%`;
  const resources = accounts ? ledgerTypes(accounts) : [];
  const counts = { own: 0, import: 0, short: 0 };
  for (const type of resources) counts[resourceState(accounts!, type)]++;

  // The details the row gives up while it does not fit, one step at a time up to STEPS: full names ("Под ружьём"),
  // short ones ("Армия"), none (the hints still give them), then the turn's changes and side figures, then GDP's.
  // `needed` keeps, for each step, how wide the whole bar must be for the row to fit at it – the bar's width, not the
  // row's, because hiding the tension's name widens the row and would make the ladder swing. Widths are measured only
  // inside the observer, where the layout is already done, so the bar never forces one; the observer also sees the
  // figures change width when the economy moves, so the economy is not a dependency (a role's copy is new each render).
  const [step, setStep] = useState(0);
  const needed = useRef<number[]>([]);
  // What the remembered widths hold for: a language, a crisis chip, the resources, the tension or a role changes them all.
  const shape = `${locale}|${crises.length}|${resources.length}|${unrest === undefined ? 0 : 1}|${seen ? (official ? 2 : 1) : 0}`;
  const shaped = useRef("");
  const tier = useRef(-1);
  useLayoutEffect(() => {
    const outer = bar.current;
    const el = row.current;
    const inner = figures.current;
    if (!outer || !el || !inner) return;
    if (shaped.current !== shape) {
      shaped.current = shape;
      needed.current = [];
    }
    const sizes = TIERS.map((w) => window.matchMedia(`(min-width: ${w}px)`));
    // A new observer reports once after the next layout, so each step is checked again even when it hid nothing visible.
    const watch = new ResizeObserver(() => {
      // Past a breakpoint the text and the hidden parts differ: forget the widths and probe again.
      const now = sizes.filter((q) => q.matches).length;
      if (now !== tier.current) {
        tier.current = now;
        needed.current = [];
      }
      const whole = outer.clientWidth;
      const room = el.clientWidth;
      const need = inner.offsetWidth;
      // A row that overflows even at the last step never steps back: a lower step shows more, and the probe would flash the faded figures.
      const over = need > room + 1;
      if (step < STEPS && over) {
        needed.current[step] = whole + need - room;
        setStep(step + 1);
      } else if (!over && step > 0 && whole >= (needed.current[step - 1] ?? 0)) setStep(step - 1);
    });
    watch.observe(outer);
    watch.observe(el);
    watch.observe(inner);
    return () => watch.disconnect();
  }, [step, shape]);

  // A vertical wheel scrolls the row sideways.
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      el.scrollLeft += e.deltaY;
      e.preventDefault();
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  // Past the last step, a figure the row cannot show whole (a phone, a narrow window, a scrolled row) fades out instead of
  // being cut mid-value; scrolling or the focus brings it back. GDP, the first, always stays, so the row is never empty.
  // Before the last step the row only overflows for the frame the ladder takes to step on, so nothing fades (no flicker).
  // A figure wider than the whole row (a phone with every chip) could never show whole, so it is cut, not hidden for good.
  // The figures are keyed by their names, so a new language mounts new ones to watch.
  useEffect(() => {
    const el = row.current;
    const inner = figures.current;
    if (!el || !inner) return;
    const nodes = Array.from(inner.children).slice(1);
    if (step < STEPS) {
      for (const node of nodes) node.removeAttribute("data-cut");
      return;
    }
    // A report queued before the cleanup could otherwise fade a figure after the ladder stepped back, where nothing clears it.
    let live = true;
    const watch = new IntersectionObserver(
      (entries) => {
        if (!live) return;
        for (const e of entries) e.target.toggleAttribute("data-cut", e.intersectionRatio < 1 && e.boundingClientRect.width <= (e.rootBounds?.width ?? Infinity));
      },
      // The 2 px margin is a figure's own padding: losing only that cuts nothing.
      { root: el, rootMargin: "2px", threshold: 1 },
    );
    for (const node of nodes) watch.observe(node);
    // The intersection observer reports only crossings, but the row's width (and the figures', which can grow past it) decides what fits whole: on a resize, look afresh.
    const again = new ResizeObserver(() => {
      for (const node of nodes) {
        watch.unobserve(node);
        watch.observe(node);
      }
    });
    again.observe(el);
    again.observe(inner);
    return () => {
      live = false;
      watch.disconnect();
      again.disconnect();
    };
  }, [locale, step]);

  // The shelf closes on a click elsewhere or Escape.
  useEffect(() => {
    if (!shelf) return;
    const away = (e: MouseEvent) => {
      if (!chip.current?.contains(e.target as Node)) setShelf(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setShelf(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", key);
    };
  }, [shelf]);

  /** What the last turn did to a figure, if it moved: "▲+$370 M", green when it went the good way. */
  const turned = (now: number, then: number | undefined, good: "up" | "down", text: (from: number, to: number) => string) =>
    then === undefined || Math.abs(now - then) < 1e-6 ? undefined : { text: `${now > then ? "▲" : "▼"}${text(then, now)}`, good: now > then === (good === "up") };
  const moneyTurned = (now: number, then: number | undefined, good: "up" | "down") => turned(now, then, good, (from, to) => moneyMoved(from, to).delta);
  /** A figure with its hint on hover, focus or a tap; a second tap hides it. Its name is the label and then the figure as shown, so a screen reader and a voice command both find it by what it says. */
  const figure = (tip: FigureTip, label: string, body: ReactNode) =>
    "term" in tip ? (
      <Term key={label} id={tip.term} as="button" label={label} extra={tip.extra && <GlossaryText text={t(tip.extra)} />} className={FIGURE}>
        <span className="sr-only">{label}</span>
        {body}
      </Term>
    ) : (
      <TextTip key={label} as="button" label={label} text={t(tip.text)} className={FIGURE}>
        <span className="sr-only">{label}</span>
        {body}
      </TextTip>
    );
  const item = (tip: FigureTip, Icon: LucideIcon, label: string, short: string, value: string, sub?: string, tone = "", minor = false, change?: { text: string; good: boolean }) =>
    figure(
      tip,
      label,
      <>
        <Icon className="h-3.5 w-3.5 text-muted" />
        {step < 2 && <span className="text-2xs font-bold text-muted">{step === 0 ? label : short}</span>}
        <span className={`text-xs font-black tabular-nums ${tone || "text-ink"}`}>{value}</span>
        {sub && <span className={`text-2xs font-bold tabular-nums text-muted ${minor ? "max-2xl:hidden" : ""}`}>{sub}</span>}
        {change && (
          <span className={`text-2xs font-bold tabular-nums max-md:hidden ${change.good ? "text-emerald-700" : "text-red-600"}`} title={t("econ.sinceTurn")}>
            {change.text}
          </span>
        )}
      </>,
    );
  const TONE = STATE_TONE;
  // GDP carries two figures: its real growth, a yearly rate, and what the last turn added in dollars – each says which it is.
  const gdpTurned = moneyTurned(economy.gdp, before?.gdp, "up");

  return (
    <div className="relative z-30 border-b border-line sheet">
      {/* One height whatever the step or the chips, so nothing below the bar moves. */}
      <div ref={bar} className="flex h-9 items-center gap-2 px-3 xl:h-10">
        {seen && (
          <TextTip
            as="span"
            label={t(official ? "sight.bar.official" : "sight.bar.estimates")}
            text={t(official ? "sight.bar.officialHint" : "sight.bar.estimatesHint")}
            className="shrink-0 cursor-help rounded-md bg-page px-1.5 py-0.5 text-2xs font-black uppercase tracking-wider text-muted"
          >
            {t(official ? "sight.bar.official" : "sight.bar.estimates")}
          </TextTip>
        )}
        <div ref={row} className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none]">
          {/* As wide as the figures, so the ladder can compare what they need with what the row has. */}
          <div ref={figures} className="flex w-max items-center gap-4">
            {item(
              { term: "gdp", extra: "bar.hint.gdp" },
              TrendingUp,
              t("economy.gdp"),
              t("economy.gdp.short"),
              shown("gdp", moneyFine(economy.gdp)),
              step < 5 && known("growth") ? t("economy.perYear", { n: shown("growth", pct(economy.growth)) }) : undefined,
              economy.growth < 0 ? "text-red-600" : "",
              false,
              step < 4 && gdpTurned ? { ...gdpTurned, text: t("economy.perTurn", { n: gdpTurned.text }) } : undefined,
            )}
            {item({ term: "budget" }, Banknote, t("economy.budget"), t("economy.budget.short"), shown("balance", `${gap < 0 ? "−" : "+"}${money(Math.abs(gap))}`), undefined, !known("balance") ? "" : gap < 0 ? "text-red-600" : "text-emerald-700")}
            {item(
              { term: "debt" },
              Scale,
              t("economy.debt"),
              t("economy.debt.short"),
              shown("debt", moneyFine(economy.debt)),
              step < 3 && known("debt") && known("gdp") ? t("economy.debtShare", { n: Math.round((economy.debt / Math.max(0.01, economy.gdp)) * 100) }) : undefined,
              "",
              true,
              step < 3 ? moneyTurned(economy.debt, before?.debt, "down") : undefined,
            )}
            {item(
              { term: "reserves" },
              PiggyBank,
              t("economy.reserves"),
              t("economy.reserves"),
              shown("reserves", moneyFine(economy.reserves)),
              undefined,
              "",
              false,
              step < 3 ? moneyTurned(economy.reserves, before?.reserves, "up") : undefined,
            )}
            {item({ term: "inflation" }, Percent, t("economy.inflation"), t("economy.inflation"), shown("inflation", pct(economy.inflation)))}
            {item(
              { text: "bar.hint.troops" },
              Shield,
              t("economy.troops"),
              t("economy.troops.short"),
              shown("troops", people(economy.troops)),
              step < 3 && accounts ? `/ ${people(Math.max(0, accounts.mobilisable - economy.troops))}` : undefined,
              "",
              true,
              step < 3 ? turned(economy.troops, before?.troops, "up", (from, to) => `${to >= from ? "+" : "−"}${people(Math.abs(to - from))}`) : undefined,
            )}
          </div>
        </div>

        {unrest !== undefined &&
          (() => {
            const level = unrest >= 70 ? "high" : unrest >= 40 ? "raised" : "calm";
            return figure(
              { term: "unrest" },
              t("politics.unrest"),
              <>
                <Activity className="h-3.5 w-3.5 text-muted" />
                {step < 2 && <span className="text-2xs font-bold text-muted max-xl:hidden">{t("politics.unrest")}</span>}
                <span className={`text-xs font-black tabular-nums ${level === "high" ? "text-red-600" : level === "raised" ? "text-amber-700" : "text-ink"}`}>{shown("unrest", String(unrest))}</span>
                <span className="h-1 w-10 overflow-hidden rounded-full bg-divider max-sm:hidden">
                  <span
                    className={`block h-full rounded-full ${level === "high" ? "bg-red-600" : level === "raised" ? "bg-amber-500" : "bg-emerald-600"}`}
                    style={{ width: `${Math.max(0, Math.min(100, unrest))}%` }}
                  />
                </span>
              </>,
            );
          })()}

        <CrisisChip crises={crises} economy={economy} era={era} />

        {resources.length > 0 && (
          <div ref={chip} className="relative shrink-0">
            <TextTip
              as="button"
              label={t("bar.resources")}
              text={t("bar.hint.resources")}
              pinnable={false}
              silent={shelf}
              onClick={() => setShelf((v) => !v)}
              aria-expanded={shelf}
              className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 transition-colors ${shelf ? "border-accent/40 bg-page" : "border-line hover:bg-page"}`}
            >
              <Gem className="h-3.5 w-3.5 text-muted" />
              <span className="flex -space-x-1">
                {resources.slice(0, 5).map((type) => (
                  <span key={type} className="h-2.5 w-2.5 rounded-full ring-1 ring-surface" style={{ background: RESOURCE_COLORS[type] }} />
                ))}
              </span>
              <span className="text-2xs font-bold text-muted max-sm:hidden">{t("bar.resources")}</span>
              <span className="flex items-center gap-1 text-2xs font-black tabular-nums">
                <span className={TONE.own}>{counts.own}</span>
                {counts.import > 0 && <span className={TONE.import}>· {counts.import}</span>}
                {counts.short > 0 && <span className={TONE.short}>· {counts.short}</span>}
              </span>
              <ChevronDown className={`h-3 w-3 text-muted transition-transform ${shelf ? "rotate-180" : ""}`} />
            </TextTip>
            {shelf && (
              <div className="absolute right-0 top-full z-40 mt-1.5 max-h-[min(72vh,640px)] w-[min(380px,calc(100vw-24px))] overflow-y-auto overscroll-contain rounded-xl border border-line sheet p-3 shadow-lg shadow-shade/10">
                <div className="mb-3">
                  <div className="text-2xs font-black uppercase tracking-widest text-muted">{t("bar.resources")}</div>
                  <div className="mt-0.5 text-2xs font-bold leading-snug text-muted">{t("bar.res.made")}</div>
                </div>
                <ResourceLedger accounts={accounts!} economy={economy} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
