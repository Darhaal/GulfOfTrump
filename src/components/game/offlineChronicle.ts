import type { MessageKey } from "@/i18n/messages";
import { formatDate } from "@/engine/calendar";
import { peopleShort } from "./changes";
import type { AppliedChange, ChronicleEntry, GameState, Locale, SectorTurn, Text } from "@/engine/types";

type T = (key: MessageKey, vars?: Record<string, string | number>) => string;

interface RetellNames {
  t: T;
  text: (value: Text | undefined) => string;
  /** A province's name in the interface language. */
  region: (id: string) => string;
  locale: Locale;
}

/** How many places a sentence names before it says how many more. */
const PLACES = 4;

/** What a turn did to the player's land: each place once, under the first thing that happened to it. */
interface Ground {
  taken: string[];
  lost: string[];
  push: string[];
  pressed: string[];
  held: string[];
}

/** The player's side of a change of land: taken, lost, ground gained or given up, an attack held. */
function groundOf(applied: AppliedChange[], player: string): Ground {
  const ground: Ground = { taken: [], lost: [], push: [], pressed: [], held: [] };
  const seen = new Set<string>();
  const put = (where: keyof Ground, region: string) => {
    if (seen.has(region)) return;
    seen.add(region);
    ground[where].push(region);
  };
  for (const c of applied) {
    if (c.kind === "occupy" || c.kind === "annex" || c.kind === "behind" || c.kind === "liberate") {
      if (c.to === player) put("taken", c.region);
      else if (c.from === player) put("lost", c.region);
    }
  }
  for (const c of applied) {
    if (c.kind === "contest") {
      const gaining = (c.held ?? 0) >= (c.was ?? 0);
      if (c.by === player) put(gaining ? "push" : "pressed", c.region);
      else if (c.holder === player) put(gaining ? "pressed" : "push", c.region);
    } else if (c.kind === "repel") {
      if (c.by === player) put("pressed", c.region);
      else if (c.holder === player && !c.settled) put("held", c.region);
    }
  }
  return ground;
}

const moved = (g: Ground) => g.taken.length + g.lost.length + g.push.length + g.pressed.length + g.held.length > 0;

/**
 * The offline game master's story of a turn, told from what the engine
 * worked out for it rather than from the stand-in's fixed lines: the land
 * that changed hands and where the front moved, the player's formations and
 * their losses, wars, truces and alliances, the economy, and each order and
 * how it went. A turn when nothing moved says where the front stands and
 * since when. The headline is never the one of the turn before.
 */
export function retellOffline(before: GameState, after: GameState, names: RetellNames): GameState {
  const entry = after.chronicle.at(-1);
  if (!entry || before.chronicle.some((e) => e.turn === entry.turn)) return after;
  const told = tell(before, after, entry, names);
  return { ...after, chronicle: [...after.chronicle.slice(0, -1), { ...entry, ...told }] };
}

function tell(before: GameState, after: GameState, entry: ChronicleEntry, { t, text, region, locale }: RetellNames): { headline: string; narrative: string } {
  const player = after.player;
  const country = (tag: string) => text(after.countries[tag]?.name) || tag;
  const places = (ids: string[]) => {
    const named = ids.slice(0, PLACES).map(region);
    return ids.length > PLACES ? t("offline.more", { places: named.join(", "), n: ids.length - PLACES }) : named.join(", ");
  };
  // Soldiers are counted in thousands, as the army tab shows them (army/common.tsx soldiers).
  const num = (thousands: number) => (thousands < 1 ? Math.round(thousands * 1000).toLocaleString(locale) : peopleShort(thousands, t));
  const ground = groundOf(entry.applied, player);
  const atWar = after.wars.some((w) => w.attackers.includes(player) || w.defenders.includes(player));
  const sectors = entry.sectors ?? [];
  const lost = sectors.reduce((n, s) => n + s.lost, 0);
  const enemyLost = sectors.reduce((n, s) => n + s.enemyLost, 0);
  const prisoners = sectors.reduce((n, s) => n + (s.taken ?? 0), 0);
  const best = sectors.reduce<SectorTurn | undefined>((b, s) => (s.km > 0 && (!b || s.km > b.km) ? s : b), undefined);
  const worst = sectors.reduce<SectorTurn | undefined>((w, s) => (s.km < 0 && (!w || s.km < w.km) ? s : w), undefined);
  const unit = (s: SectorTurn) => s.name || t("offline.unit", { n: s.n });
  const km = (x: number) => (Math.round(Math.abs(x) * 10) / 10).toLocaleString(locale);

  // Where the front runs now, and since when it has stood where it is.
  const front = Object.entries(after.regions)
    .filter(([, r]) => r.contested && (r.controller === player || r.contested === player))
    .map(([id]) => id);
  const still = [...before.chronicle].reverse().findIndex((e) => moved(groundOf(e.applied, player)));
  const quietTurns = (still < 0 ? before.chronicle.length : still) + 1;
  const since = still < 0 ? (before.chronicle[0]?.from ?? entry.from) : before.chronicle[before.chronicle.length - still - 1].to;

  // The world's wars, truces and alliances the turn began or ended, the player's first.
  const mine = (sides?: string[], also?: string) => (sides ?? []).includes(player) || also === player;
  const world: { line: string; head?: { key: MessageKey; vars: Record<string, string | number> }; ours: boolean }[] = [];
  for (const c of entry.applied) {
    const name = "name" in c ? text(c.name as Text) : "";
    if (c.kind === "peace") world.push({ line: t(c.ante ? "offline.n.ante" : c.frozen ? "offline.n.frozen" : "offline.n.peace", { war: name }), head: { key: c.ante ? "offline.h.ante" : c.frozen ? "offline.h.frozen" : "offline.h.peace", vars: { war: name } }, ours: mine(c.sides) });
    else if (c.kind === "war") world.push({ line: t("offline.n.war", { war: name }), head: { key: "offline.h.war", vars: { war: name } }, ours: mine(c.sides) });
    else if (c.kind === "enter") world.push({ line: t("offline.n.enter", { country: country(c.country), war: name }), head: { key: "offline.h.enter", vars: { country: country(c.country) } }, ours: c.country === player || after.wars.some((w) => w.id === c.war && (w.attackers.includes(player) || w.defenders.includes(player))) });
    else if (c.kind === "truce" && !c.prolonged) world.push({ line: t("offline.n.truce", { war: name, date: formatDate(c.until, locale) }), head: { key: "offline.h.truce", vars: { war: name } }, ours: after.wars.some((w) => w.id === c.war && (w.attackers.includes(player) || w.defenders.includes(player))) });
    else if (c.kind === "alliance") world.push({ line: t("offline.n.alliance", { name }), ours: mine(c.members) });
    else if (c.kind === "accession") world.push({ line: t("offline.n.accession", { country: country(c.country), name }), ours: c.country === player });
  }
  world.sort((a, b) => Number(b.ours) - Number(a.ours));

  // The economy: the change in output over the turn.
  const eco = entry.economy;
  const growth = eco && eco.before.gdp > 0 ? ((eco.after.gdp - eco.before.gdp) / eco.before.gdp) * 100 : null;
  const pct = (x: number) => `${x >= 0 ? "+" : "−"}${(Math.round(Math.abs(x) * 10) / 10).toLocaleString(locale)}%`;

  // Each order and what came of it.
  const verdicts = new Map((entry.verdicts ?? []).map((v) => [v.n, v]));
  const orderLines = entry.orders.map((o, i) => {
    const v = verdicts.get(i + 1);
    return v ? t("offline.n.order", { order: o, verdict: t(`verdict.${v.result}` as MessageKey).toLowerCase() }) : o;
  });

  // The story: the front, the formations, the world, the economy, the orders.
  const paragraphs: string[] = [];
  const frontLines: string[] = [];
  if (ground.taken.length) frontLines.push(t("offline.n.taken", { places: places(ground.taken) }));
  if (ground.lost.length) frontLines.push(t("offline.n.lost", { places: places(ground.lost) }));
  if (ground.push.length) frontLines.push(t("offline.n.push", { places: places(ground.push) }));
  if (ground.pressed.length) frontLines.push(t("offline.n.pressed", { places: places(ground.pressed) }));
  if (ground.held.length) frontLines.push(t("offline.n.held", { places: places(ground.held) }));
  if (!moved(ground) && atWar) frontLines.push(t("offline.n.static", { date: formatDate(since, locale), n: quietTurns, places: front.length ? places(front) : "–" }));
  if (best) frontLines.push(t("offline.n.best", { unit: unit(best), km: km(best.km), place: best.at ? region(best.at) : "–" }));
  if (worst) frontLines.push(t("offline.n.worst", { unit: unit(worst), km: km(worst.km), place: worst.at ? region(worst.at) : "–" }));
  if (lost || enemyLost) frontLines.push(t("offline.n.losses", { lost: num(lost), enemy: num(enemyLost), prisoners: prisoners ? t("offline.n.prisoners", { n: num(prisoners) }) : "" }));
  if (frontLines.length) paragraphs.push(frontLines.join(" "));
  if (world.length) paragraphs.push(world.slice(0, 4).map((w) => w.line).join(" "));
  if (growth !== null && Math.abs(growth) >= 0.05) paragraphs.push(t("offline.n.economy", { change: pct(growth) }));
  if (!paragraphs.length) paragraphs.push(t("offline.n.calm"));
  paragraphs.push(orderLines.length ? [t("offline.n.orders"), ...orderLines].join("\n") : t("offline.n.noOrders"));
  // The stand-in's own last word (server/mock.ts): that this game master is offline.
  const note = entry.narrative.split("\n\n").at(-1);
  if (note) paragraphs.push(note);

  // The headline: the biggest thing that happened, in a form the last turns did not use – not the same words with
  // another place in them either ("Our troops push on: X" twice running).
  const first = (ids: string[]) => region(ids[0]);
  // Every line about the front names a place: the sector it is about, or else where the front runs.
  const fightAt = sectors.find((s) => s.at)?.at;
  const where = front.length ? region(front[entry.turn % front.length]) : fightAt ? region(fightAt) : country(player);
  const candidates: Line[] = [];
  const say = (key: MessageKey, vars: Record<string, string | number> = {}) => candidates.push(line(t, key, vars));
  for (const w of world.filter((w) => w.ours && w.head)) say(w.head!.key, w.head!.vars);
  if (ground.taken.length) for (const k of ["offline.h.taken.a", "offline.h.taken.b"] as const) say(k, { place: first(ground.taken) });
  if (ground.lost.length) for (const k of ["offline.h.lost.a", "offline.h.lost.b"] as const) say(k, { place: first(ground.lost) });
  if (ground.push.length) say("offline.h.push.a", { place: first(ground.push) });
  if (best) say("offline.h.push.b", { km: km(best.km), place: best.at ? region(best.at) : where });
  if (ground.push.length) say("offline.h.push.c", { place: ground.push.length > 1 ? region(ground.push[1]) : first(ground.push) });
  if (ground.pressed.length) say("offline.h.pressed.a", { place: first(ground.pressed) });
  if (worst) say("offline.h.pressed.b", { km: km(worst.km), place: worst.at ? region(worst.at) : where });
  if (ground.pressed.length) say("offline.h.pressed.c", { place: ground.pressed.length > 1 ? region(ground.pressed[1]) : first(ground.pressed) });
  if (ground.held.length) say("offline.h.held", { place: first(ground.held) });
  if (atWar && !moved(ground)) {
    const quiet: [MessageKey, Record<string, string | number>][] = [
      ["offline.h.static.a", { date: formatDate(since, locale), place: where }],
      ["offline.h.static.b", { n: quietTurns, place: where }],
      ...(front.length ? [["offline.h.static.c", { place: region(front[entry.turn % front.length]) }] as [MessageKey, Record<string, string | number>]] : []),
    ];
    // Turn by turn the quiet headline takes another form.
    for (const [k, vars] of [...quiet.slice(entry.turn % quiet.length), ...quiet.slice(0, entry.turn % quiet.length)]) say(k, vars);
  }
  if (lost) say("offline.h.losses", { lost: num(lost), place: (worst ?? best)?.at ? region((worst ?? best)!.at!) : where });
  for (const w of world.filter((w) => !w.ours && w.head)) say(w.head!.key, w.head!.vars);
  if (growth !== null && Math.abs(growth) >= 0.05) say("offline.h.economy", { change: pct(growth) });
  if (entry.orders.length) {
    const o = entry.orders[0];
    const v = verdicts.get(1);
    if (v) say("offline.h.order", { order: o.length > 60 ? `${o.slice(0, 59).trimEnd()}…` : o, verdict: t(`verdict.${v.result}` as MessageKey).toLowerCase() });
  }
  say("offline.h.quiet", { country: country(player) });
  say("offline.h.quiet.b", { date: formatDate(entry.to, locale) });
  const lastTwo = before.chronicle.slice(-2).map((e) => e.headline);
  const lastThree = new Set(before.chronicle.slice(-3).map((e) => e.headline));
  const fresh = candidates.find((c) => !lastThree.has(c.text) && !lastTwo.some((h) => c.form.test(h)));
  const headline = (fresh ?? candidates.find((c) => !lastThree.has(c.text)) ?? candidates[0]).text;
  // A sentence that ends on an abbreviation (Russian "5 тыс.") takes no second full stop.
  return { headline, narrative: paragraphs.join("\n\n").replace(/(?<!\.)\.\.(?=\s|$)/g, ".") };
}

/** A headline and its form: the message with any words in its places, to tell the same form with another place in it. */
interface Line {
  text: string;
  form: RegExp;
}

const SLOT = "\u0001";

function line(t: T, key: MessageKey, vars: Record<string, string | number>): Line {
  const shape = t(key, Object.fromEntries(Object.keys(vars).map((k) => [k, SLOT])));
  const pattern = shape
    .split(SLOT)
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join(".+");
  return { text: t(key, vars), form: new RegExp(`^${pattern}$`) };
}
