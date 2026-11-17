import { z } from "zod";
import { yearOf } from "./calendar";
import { leaderOf, rulersOf, samePerson } from "./people";
import { names, surnameStems } from "./repressions";
import type { AppliedChange, FateKind, GameState, PersonFate, PersonFreed } from "./types";
import { FATE_KINDS } from "./types";

/**
 * The people out of play. A game master forgets whom it arrested: the
 * plotters of August 1991 are taken on the first turn, and eight turns on one
 * of them is acting president. So the engine keeps the record – who was
 * arrested, imprisoned, driven abroad, executed, killed, dead or removed from
 * office – tells it to the game master every turn, and holds the turn to it.
 *
 * The record is written from what the turn itself did: the security
 * service's cases (engine/repressions.ts), every minister who left a post
 * (the turn's changes), and what the story reports of named people in
 * "fates" – an arrest the narrative makes, a death, a release.
 *
 * - Someone taken, abroad or dead holds no post and leads no government: an
 *   appointment or a new leader the turn names from among them is dropped,
 *   and whatever they still held – a ministry, a party's lead, the command
 *   of an army – they leave as the record takes them (a chief of staff shot
 *   in November does not hold the line in December).
 * - Someone removed from office comes back only by the government's own
 *   word: an order that names them, or an appointment the player made.
 * - The story may free those the story took. Those the engine's case took
 *   stay until the government clears them (a rehabilitation) or an order
 *   names them; the dead stay dead.
 * - Someone freed is told to the game master as free for a while. From a
 *   long game of 1991: a vice-president released and reinstated on the
 *   fourth turn "remained under arrest" on the seventh and was freed again
 *   on the eighth – the record dropped him and said nothing of his freedom.
 */

const shortText = z.string().trim().max(200);

/** What the story reports of named people this period: taken, dead, removed – or free again. */
export const fatesField = z
  .array(z.object({ name: shortText.min(2), fate: z.enum([...FATE_KINDS, "released"]), what: shortText.optional(), note: shortText.optional() }))
  .max(12)
  .catch([])
  .default([]);
export type FateWord = z.infer<typeof fatesField>[number];

/** How many people the record keeps: the latest. */
export const MAX_FATES = 80;
/** How many of them the game master is told each turn. */
const TOLD = 30;
/** How many of the freed the record keeps, and for how many years each – of the calendar, not of turns: a week's turn and a year's alike. */
const MAX_FREED = 20;
const FREED_YEARS = 2;

const DEAD: readonly FateKind[] = ["executed", "killed", "died"];
const HELD: readonly FateKind[] = ["arrested", "imprisoned", "exiled", ...DEAD];

type WithFates = Pick<GameState, "fates"> & Partial<Pick<GameState, "freed">>;

/** What the record holds of a person, if anything. */
export const fateOf = (state: WithFates, name: string): PersonFate | undefined => (state.fates ?? []).find((f) => samePerson(f.name, name));

/** Whether a person is taken, abroad or dead: no post, no government, no voice in freedom. */
export function outOfPlay(state: WithFates, name: string): boolean {
  const f = fateOf(state, name);
  return Boolean(f && HELD.includes(f.fate));
}

const namedIn = (orders: readonly string[], name: string) => {
  const stems = surnameStems(name);
  return orders.some((o) => names(o, stems));
};

/**
 * Whether the story may not put a person into a post on its own: one out of
 * play, unless the same answer frees them (and may); one removed from office,
 * unless the government's orders name them.
 */
export function barredFromOffice(state: WithFates, name: string, freed: readonly FateWord[], orders: readonly string[]): boolean {
  const f = fateOf(state, name);
  if (!f) return false;
  if (f.fate === "dismissed") return !namedIn(orders, f.name);
  if (DEAD.includes(f.fate)) return true;
  return !(freed.some((w) => w.fate === "released" && samePerson(w.name, f.name)) && mayFree(f, orders));
}

/** A clause of an order: what stands between its commas and its "and"s. */
const CLAUSE = /[,;.!?\n]+|\s(?:and|then|but|и|а|та|і|й)\s/i;
/** The country's top post, or the handing of it over, in an order's words. */
const TOP_POST =
  /\b(?:presiden|head of (?:state|government)|leader of the (?:country|state|nation)|ruler|chancellor|king\b|queen\b|emperor|empress|regent|monarch|general secretary|first secretary|dictator|successor|hand(?:s|ing)? (?:over|the)|transfer(?:s|ring)? power|power to\b|takes? over|succeeds?\b)|президент|глав\S* (?:государств|правительств|стран|держав|уряд)|лидер\S* (?:стран|государств|наци)|лідер\S* (?:країн|держав|наці)|правител|канцлер|корол|император|імператор|регент|монарх|генеральн\S* секретар|генсек|перв\S* секретар|перш\S* секретар|диктатор|преемник|наступник|переда\S* (?:пост|власть|полномочия|посаду|владу|повноваження)|(?:власть|владу) \S* ?переда/i;
/** The head of government: the top post where no head of state governs above it. */
const PREMIER = /prime minister|\bpremier|премьер|прем['’]єр|председател\S* (?:совета министров|правительства|совнаркома)|голов\S* (?:ради міністрів|уряду)/i;
/** The leader's own leaving, in an order's words. */
const LEAVES = /\b(?:resign|step(?:s|ping)? down|abdicat)|уйти в отставку|ухожу в отставку|пода\S+ в отставку|уйти с поста|покинуть пост|отречься|отрекаюсь|сложить полномочия|піти у відставку|йду у відставку|зректися|скласти повноваження/i;
/** A clause that makes someone else leave, not the leader. */
const MADE_TO = /\b(?:force|make|made|demand|order|tell|ask|must|should)\b|застав|потреб|вимага|приказ|наказ|должен|должна|повинен|повинна|мусить/i;

/**
 * Whether the story may name this person the leader of the player's own
 * country. The government the player leads changes its leader by the engine –
 * a vote it counts, a fall, the leader's death or resignation (engine/fate.ts,
 * engine/role.ts) – or by its own order: one that names the person and, in
 * the same clause, the top post or the handing over of power, or one by
 * which the leader leaves of their own accord (the story then says who
 * follows). An order that makes someone a minister or a commander names no
 * leader: from a game of 2022, "arrest Shoigu, Prigozhin as defence minister"
 * made Prigozhin the president, and the government's orders his.
 */
export function mayLead(state: Pick<GameState, "player" | "countries" | "officials" | "date">, name: string, orders: readonly string[]): boolean {
  const line = state.countries[state.player]?.leader;
  if (!line) return true;
  const now = leaderOf(state, state.player)?.name ?? line;
  // The line may name several people and their titles ("President X; Premier Y"): who it puts in charge is the one that counts.
  const named = rulersOf(name, state.player, yearOf(state.date));
  const lead = named.people[named.lead]?.name ?? name;
  if (name === line || samePerson(now, lead) || samePerson(now, name)) return true;
  const stems = [...new Set([...surnameStems(lead), ...surnameStems(name)])];
  // A premier is the top post only where the leader is one: not under a head of state who governs.
  const seat = state.officials?.find((o) => (o.post === "head" || o.post === "government") && samePerson(o.name, now));
  const premier = seat?.post !== "head";
  const ministers = (state.officials ?? []).filter((o) => !samePerson(o.name, now)).map((o) => surnameStems(o.name));
  return orders.some((order) =>
    order.split(CLAUSE).some((part) => {
      if (!part?.trim()) return false;
      if (stems.length && names(part, stems) && (TOP_POST.test(part) || (premier && PREMIER.test(part)))) return true;
      return LEAVES.test(part) && !MADE_TO.test(part) && !ministers.some((m) => names(part, m));
    }),
  );
}

/** Everything a person out of play still held is left: the ministry, the party's lead, the command of a formation. In place. */
function leavePosts(next: GameState, name: string, self: string | undefined): void {
  if (self && samePerson(self, name)) return;
  if (next.officials?.some((o) => samePerson(o.name, name))) next.officials = next.officials.filter((o) => !samePerson(o.name, name));
  if (next.politics?.parties.some((p) => p.leader && samePerson(p.leader, name))) {
    next.politics = {
      ...next.politics,
      parties: next.politics.parties.map((p) => {
        if (!p.leader || !samePerson(p.leader, name)) return p;
        const left = { ...p };
        delete left.leader;
        return left;
      }),
    };
  }
  const country = next.countries[next.player];
  const org = country?.arsenal?.organisation;
  if (org?.formations.some((f) => f.commander && samePerson(f.commander, name))) {
    const formations = org.formations.map((f) => {
      if (!f.commander || !samePerson(f.commander, name)) return f;
      const left = { ...f };
      delete left.commander;
      return left;
    });
    next.countries = { ...next.countries, [next.player]: { ...country, arsenal: { ...country.arsenal!, organisation: { ...org, formations } } } };
  }
}

/** The story frees those the story took; one a case of the engine took, only when the government's orders name them. */
const mayFree = (f: PersonFate, orders: readonly string[]) => !DEAD.includes(f.fate) && (Boolean(f.story) || namedIn(orders, f.name));

const CASE_FATE = { arrest: "arrested", trial: "imprisoned", exile: "exiled", execution: "executed", kill: "killed" } as const;
const OFFICIAL_FATE: Partial<Record<Extract<AppliedChange, { kind: "official" }>["change"], FateKind>> = { dismissed: "dismissed", resigned: "dismissed", died: "died", arrested: "arrested", fled: "exiled" };

/**
 * The record brought up to the turn: from the turn's own changes and from
 * what the story reports. A minister or a party's leader the story took
 * leaves the post with it. In place.
 */
export function recordFates(state: Pick<GameState, "player" | "countries" | "officials" | "date" | "role">, next: GameState, applied: AppliedChange[], words: readonly FateWord[], orders: readonly string[], ctx: { turn: number; to: string }): void {
  let list: PersonFate[] = [...(next.fates ?? [])];
  const since = `${Number(ctx.to.slice(0, 4)) - FREED_YEARS}${ctx.to.slice(4)}`;
  let freed: PersonFreed[] = (next.freed ?? []).filter((f) => f.date > since);
  const self = state.role?.person?.name;
  const drop = (name: string) => {
    list = list.filter((f) => !samePerson(f.name, name));
  };
  // Free again: off the record of the taken, and on the record of the freed for a while.
  const free = (before: PersonFate) => {
    drop(before.name);
    freed = [...freed.filter((f) => !samePerson(f.name, before.name)), { name: before.name, ...(before.what ? { what: before.what } : {}), was: before.fate, date: ctx.to, turn: ctx.turn }];
  };
  const put = (entry: Omit<PersonFate, "date" | "turn">) => {
    const before = list.find((f) => samePerson(f.name, entry.name));
    // The dead stay dead, whatever a later line says of them.
    if (before && DEAD.includes(before.fate)) return false;
    drop(entry.name);
    if (HELD.includes(entry.fate)) freed = freed.filter((f) => !samePerson(f.name, entry.name));
    list.push({ ...entry, date: ctx.to, turn: ctx.turn });
    // Taken, abroad or dead, they leave whatever they still held.
    if (HELD.includes(entry.fate)) leavePosts(next, entry.name, self);
    return true;
  };
  // What the engine did this turn.
  for (const c of [...applied]) {
    if (c.kind === "official") {
      if (c.change === "appointed") {
        const before = list.find((f) => samePerson(f.name, c.name));
        if (before?.fate === "dismissed") drop(c.name);
        continue;
      }
      const fate = OFFICIAL_FATE[c.change];
      if (fate) put({ name: c.name, fate, what: c.title });
    } else if (c.kind === "case") {
      if (c.result === "rehabilitated") {
        const before = list.find((f) => samePerson(f.name, c.name));
        if (before && !DEAD.includes(before.fate)) free(before);
      } else if (c.result === "done" && c.measure in CASE_FATE) put({ name: c.name, fate: CASE_FATE[c.measure as keyof typeof CASE_FATE], ...(c.title ? { what: c.title } : {}) });
      else if (c.result === "fled") put({ name: c.name, fate: "exiled", ...(c.title ? { what: c.title } : {}) });
    }
  }
  // What the story reports: never of the state's own leader or the player – their fate is the engine's own (engine/fate.ts).
  const leader = leaderOf(state, state.player)?.name ?? state.countries[state.player]?.leader;
  for (const w of words) {
    if ((leader && samePerson(leader, w.name)) || (self && samePerson(self, w.name))) continue;
    const before = list.find((f) => samePerson(f.name, w.name));
    if (w.fate === "released") {
      if (!before || !mayFree(before, orders)) continue;
      if (before.fate === "dismissed") drop(w.name);
      else free(before);
      applied.push({ kind: "person", name: before.name, fate: "released", ...(before.what ? { what: before.what } : {}) });
      continue;
    }
    // An engine's case stands as it was decided: the story adds to the record, it does not rewrite it.
    if (before && !before.story && before.fate !== "dismissed") continue;
    if (before && before.fate === w.fate) continue;
    const holds = next.officials?.find((o) => samePerson(o.name, w.name));
    const what = w.what ?? holds?.title ?? before?.what;
    if (!put({ name: w.name, fate: w.fate, ...(what ? { what } : {}), ...(w.note ? { note: w.note } : {}), story: true })) continue;
    applied.push({ kind: "person", name: w.name, fate: w.fate, ...(what ? { what } : {}) });
    // Removed from office, the post is left; the rest a person out of play leaves is left by the record itself (leavePosts).
    if (holds && next.officials?.includes(holds)) next.officials = next.officials.filter((o) => o !== holds);
  }
  if (list.length) next.fates = list.slice(-MAX_FATES);
  else delete next.fates;
  if (freed.length) next.freed = freed.slice(-MAX_FREED);
  else delete next.freed;
}

const FATE_EN: Record<FateKind, string> = { arrested: "under arrest", imprisoned: "sentenced, in prison", exiled: "abroad, driven out", executed: "executed", killed: "killed", died: "dead", dismissed: "removed from office" };

/** The record for the game master: who is out of play, and who was removed from office. */
export function describeFates(state: WithFates): string[] {
  const list = (state.fates ?? []).slice(-TOLD);
  const freed = (state.freed ?? []).map((f) => `${f.name}${f.what ? ` (${f.what})` : ""} – ${FATE_EN[f.was]} before, free since ${f.date}`);
  // Those free again are told whoever else is on the record or not: a game master that remembers the arrest must hear of the release.
  const again = freed.length
    ? ["", `PEOPLE FREE AGAIN (released or cleared since – at liberty, and holding whatever post THE GOVERNMENT lists them in; never write of them as still held, tried or awaiting release): ${freed.join("; ")}.`]
    : [];
  if (!list.length) return again;
  const line = (f: PersonFate) => `${f.name}${f.what ? ` (${f.what})` : ""} – ${FATE_EN[f.fate]} since ${f.date}`;
  const held = list.filter((f) => f.fate !== "dismissed");
  const removed = list.filter((f) => f.fate === "dismissed");
  return [
    ...again,
    "",
    'PEOPLE OUT OF PLAY (the engine\'s record of what the security service and your own story did to named people; it stands until a turn changes it. Nobody on it holds a post, leads a party, a republic or a government, signs, commands or speaks in freedom, and the dead stay dead – the engine drops any appointment or new leader named from it. When the story itself arrests, imprisons, kills, drives abroad or removes a named person of this country, add them in "fates"; to free one the story took, list them with fate "released" – one a case of REPRESSIONS took is freed only by the government\'s own order):',
    ...(held.length ? [`- Taken, abroad or dead: ${held.map(line).join("; ")}.`] : []),
    ...(removed.length ? [`- Removed from office (back only by the government's own appointment or order): ${removed.map(line).join("; ")}.`] : []),
  ];
}
