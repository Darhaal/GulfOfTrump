import type { Locale, TimeStep, War } from "./types";

export const TIME_STEPS: TimeStep[] = ["hour", "hours6", "day", "days3", "week", "month", "quarter", "half", "year"];

/**
 * The length a player's first turn is set to: a week at most, on every date (owner, 22 December 2026), so the first
 * orders are answered before the world has moved far. A date told in shorter steps keeps its own – August 1991 goes by
 * days. The player picks any other length on the map.
 */
export const firstStep = (own: TimeStep): TimeStep => (TIME_STEPS.indexOf(own) > TIME_STEPS.indexOf("week") ? "week" : own);

/** English, for the model's prompt. */
export const STEP_LABEL_EN: Record<TimeStep, string> = {
  hour: "one hour",
  hours6: "six hours",
  day: "one day",
  days3: "three days",
  week: "one week",
  month: "one month",
  quarter: "three months",
  half: "six months",
  year: "one year",
};

function parse(date: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new Error(`Invalid date: ${date}`);
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

function format(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** The steps of a fixed number of hours: a week and shorter. */
const STEP_HOURS: Partial<Record<TimeStep, number>> = { hour: 1, hours6: 6, day: 24, days3: 72, week: 168 };

/** A step's hours, for a week and shorter; none for calendar months. */
export const stepHours = (step: TimeStep): number | undefined => STEP_HOURS[step];

/** Hours since 1970 at `hour` of `date`: to count and compare times within a day. */
export const hoursAt = (date: string, hour = 0): number => parse(date).getTime() / 3_600_000 + hour;

/**
 * The date and hour one step later, from `hour` of `date` (0–23): hours roll
 * the day over. Months are calendar months, clamped to the last day: 31
 * January plus a month is 28/29 February, not 3 March; the hour stays.
 */
export function advance(date: string, hour: number, step: TimeStep): { date: string; hour: number } {
  const hours = STEP_HOURS[step];
  if (hours === undefined) return { date: addMonths(date, { month: 1, quarter: 3, half: 6, year: 12 }[step as "month"]), hour };
  const total = hour + hours;
  return { date: addDays(date, Math.floor(total / 24)), hour: total % 24 };
}

/** The date one step later, from `hour` of `date` (midnight when not given). */
export function addStep(date: string, step: TimeStep, hour = 0): string {
  return advance(date, hour, step).date;
}

/** Whether a game's dates show their hour: on a turn of hours, or a game that stands at an hour other than midnight. */
export const showsHour = (state: { step: TimeStep; hour?: number }): boolean => state.step === "hour" || state.step === "hours6" || Boolean(state.hour);

/** "06:00". */
export const clockOf = (hour: number | undefined): string => `${String(hour ?? 0).padStart(2, "0")}:00`;

/** A date with its hour: "19 августа 1991 г., 06:00" / "19 August 1991, 06:00". */
export function formatDateTime(date: string, hour: number | undefined, locale: Locale): string {
  return `${formatDate(date, locale)}, ${clockOf(hour)}`;
}

/** Whether a turn is shorter than a day: an hour or six. */
export const subDay = (step: TimeStep): boolean => step === "hour" || step === "hours6";

/**
 * The days a turn covers for what is dated by the day, as `from` (not counted) and `to`: a turn of a day or longer from the
 * day it began to the day it ends, as ever; a shorter one to the day of its last hour – a day belongs to the first turn that
 * covers part of it, so a turn that ends at midnight leaves the new day open (`leavesDayOpen`) and the next turn, whatever
 * its length, takes it (`dayOpen`). A game's first day is never taken: it is the start's.
 */
export function eventDays(date: string, hour: number, step: TimeStep, dayOpen = false): { from: string; to: string } {
  const end = advance(date, hour, step);
  return { from: hour === 0 && dayOpen ? addDays(date, -1) : date, to: leavesDayOpen(date, hour, step) ? addDays(end.date, -1) : end.date };
}

/** Whether a turn leaves the day it ends at open, its dated events still to come (eventDays): one shorter than a day that ends at midnight. */
export const leavesDayOpen = (date: string, hour: number, step: TimeStep): boolean => subDay(step) && advance(date, hour, step).hour === 0;

/**
 * The days the turn a game stands at covers (eventDays). Every dated event in the engine – history's days, the Games', the
 * colonies' and the republics', a truce's or a deal's end – is reckoned by them; the dates a turn stamps stay its own.
 */
export const turnDays = (state: { date: string; hour?: number; step: TimeStep; dayOpen?: boolean }): { from: string; to: string } =>
  eventDays(state.date, state.hour ?? 0, state.step, Boolean(state.dayOpen));

/**
 * turnDays for a function told the turn's end: on turns of a day and longer the end it is given is the last day it takes, as
 * it was before short turns (a test may walk a game by quarters on its own); shorter turns take their days from turnDays.
 */
export const turnDaysTo = (state: { date: string; hour?: number; step: TimeStep; dayOpen?: boolean }, to: string): { from: string; to: string } =>
  subDay(state.step) ? turnDays(state) : { from: turnDays(state).from, to };

/**
 * The days a war's share of a turn is reckoned over (foughtShare): from the turn's own start to its last day. A turn begun at
 * midnight after one that left its day open takes the day before for its dated events (eventDays), but a war under way or
 * begun at its start fights all of it.
 */
export const fightDays = (state: { date: string; hour?: number; step: TimeStep; dayOpen?: boolean }): { from: string; to: string } => ({ from: state.date, to: turnDays(state).to });

/**
 * The share of a turn's `days` (fightDays) a war fights that began on `since`: all of it for one under way at the turn's start,
 * from its day to the turn's end for one opened inside it – Germany's war on Belgium of 4 August 1914 fights 24 of the 31
 * days of a month's turn from 28 July. A turn shorter than a day is fought whole.
 */
export function foughtShare(since: string, days: { from: string; to: string }): number {
  if (since <= days.from) return 1;
  const total = daysBetween(days.from, days.to);
  return total > 0 ? Math.min(1, Math.max(0, daysBetween(since, days.to)) / total) : 1;
}

/**
 * What of a turn a war was fought on top of its days (warSpan): `truces`, the part before a truce history dates inside it
 * (engine/foreign.ts historyTruceParts); `late`, the part at its end, for a war resumed across a ceasefire on a plan's day
 * (engine/intentions.ts plannedWars) – none for one a strike opened, which the turn's fronts never saw (engine/atom.ts).
 */
export interface TurnParts {
  truces?: ReadonlyMap<string, number>;
  late?: ReadonlyMap<string, number>;
}

/**
 * The span of a turn a war was fought, from 0 (the turn's start) to 1 (its end): from its day for one begun inside it
 * (foughtShare), to a truce history dates, from the day a plan resumed it.
 */
export function warSpan(war: Pick<War, "id" | "since">, days: { from: string; to: string }, parts?: TurnParts): readonly [number, number] {
  const a = 1 - foughtShare(war.since, days);
  const late = parts?.late?.get(war.id);
  if (late !== undefined) return [1 - (1 - a) * late, 1];
  const truce = parts?.truces?.get(war.id);
  return truce !== undefined ? [a, a + (1 - a) * truce] : [a, 1];
}

/** A date, with its hour when it has one to show (`hour` given): the turn's header, its report, the saves list. */
export function formatAt(date: string, hour: number | undefined, locale: Locale): string {
  return hour === undefined ? formatDate(date, locale) : formatDateTime(date, hour, locale);
}

/**
 * When a turn was, for its card in the chronicle: a turn shorter than a day by its hours – "20 August 1991, 00:00–06:00",
 * in full across midnight but for one ending at it – and any other by the day it began, as before.
 */
export function formatTurnDay(from: string, to: string, hours: [number, number] | undefined, locale: Locale): string {
  if (!hours || hoursAt(to, hours[1]) - hoursAt(from, hours[0]) >= 24) return formatDate(from, locale);
  const oneDay = to === from || (hours[1] === 0 && to === addDays(from, 1));
  return oneDay ? `${formatDateTime(from, hours[0], locale)}–${clockOf(hours[1])}` : `${formatDateTime(from, hours[0], locale)} – ${formatDateTime(to, hours[1], locale)}`;
}

/** A date by calendar months, clamped to the month's last day. */
function addMonths(date: string, months: number): string {
  const d = parse(date);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return format(d);
}

/**
 * The day some whole years after a date by the calendar – its anniversary, as twelve monthly turns reach it; 29 February
 * goes on to 28 February, as a month's turn does (`addMonths`).
 */
export const anniversary = (date: string, years: number): string => addMonths(date, 12 * years);

/**
 * Whether some whole years have passed between two dates by the calendar: a rule that waits a year waits to the
 * anniversary, not 365.25 days (PM, 12 December 2026). A fraction of a year is measured as before (abroad.ts yearsBetween).
 */
export const yearsPassed = (from: string, to: string, years: number): boolean => to >= anniversary(from, years);

/** The date so many days later (or earlier, for a negative number). */
export function addDays(date: string, days: number): string {
  const d = parse(date);
  d.setUTCDate(d.getUTCDate() + Math.round(days));
  return format(d);
}

/** Whole days from one date to another. */
export function daysBetween(from: string, to: string): number {
  return Math.round((parse(to).getTime() - parse(from).getTime()) / 86_400_000);
}

const INTL_LOCALE: Record<Locale, string> = { ru: "ru-RU", uk: "uk-UA", en: "en-GB" };

/**
 * One formatter of a kind per language, made when first asked for: making
 * one is what costs – a date's page wrote its dates with a new one each and
 * spent 0.17 s of a phone's time on it.
 */
function formatter(options: Intl.DateTimeFormatOptions): (locale: Locale) => Intl.DateTimeFormat {
  const made = new Map<Locale, Intl.DateTimeFormat>();
  return (locale) => {
    let f = made.get(locale);
    if (!f) {
      f = new Intl.DateTimeFormat(INTL_LOCALE[locale], { ...options, timeZone: "UTC" });
      made.set(locale, f);
    }
    return f;
  };
}
const LONG = formatter({ day: "numeric", month: "long", year: "numeric" });
const SHORT = formatter({ day: "2-digit", month: "2-digit", year: "numeric" });
const MONTH = formatter({ month: "long", year: "numeric" });
const DAY_MONTH = formatter({ day: "numeric", month: "long" });

/** "28 июня 1914 г." / "28 June 1914". */
export function formatDate(date: string, locale: Locale): string {
  return LONG(locale).format(parse(date));
}

export function formatShortDate(date: string, locale: Locale): string {
  return SHORT(locale).format(parse(date));
}

/** The month and year, "May 2024" / "май 2024 г.": when an incident a crisis grew from began. Takes "2024-05" or a whole date. */
export function formatMonth(date: string, locale: Locale): string {
  return MONTH(locale).format(parse(date.length === 7 ? `${date}-01` : date));
}

/** The day and month alone, "25 August": two starts of one year side by side. */
export function formatDayMonth(date: string, locale: Locale): string {
  return DAY_MONTH(locale).format(parse(date));
}

export function yearOf(date: string): number {
  return parse(date).getUTCFullYear();
}
