import { isMilitary, isPact } from "./relations";
import { en } from "./text";
import type { Annal, AppliedChange, GameState, MapRegion, PeaceTerms, Text } from "./types";

/**
 * The world's memory of a game (`GameState.annals`): its major events kept
 * for every later answer, long after the chronicle the game master reads has
 * moved on (twelve headlines, four turns in full). Each turn the engine adds
 * what it applied that counts for later: a war begun and by whom, a peace and
 * its terms, land ceded from one country to another, a treaty broken by an
 * attack on a partner, a bloc formed, joined, left or ended, a successful
 * coup, a new state, a capitulation. Land ceded and not regained is a claim
 * the loser keeps. The game master is given the latest of each kind and the
 * claims; a government answering a letter, its own part of them.
 */

/** Annals kept at most; the oldest go first. */
export const ANNALS_KEPT = 160;
/** Provinces kept on one cession: enough to name the land and tell a claim from what was won back. */
const REGIONS_KEPT = 60;
/** Major events and minor ones told the game master at most, the latest first, and the claims. */
const MAJOR_SHOWN = 16;
const MINOR_SHOWN = 8;
const CLAIMS_SHOWN = 8;

const MAJOR = new Set<Annal["kind"]>(["war", "peace", "ceded", "broke-pact", "capitulation"]);

/** The treaty two governments shared before a turn, a military alliance or a pact (engine/relations.ts allied, pacted): its name. */
function treatyBetween(state: Pick<GameState, "alliances">, a: string, b: string): Text | undefined {
  const shared = state.alliances.filter((x) => x.members.includes(a) && x.members.includes(b));
  return (shared.find(isMilitary) ?? shared.find(isPact))?.name;
}

/** What a turn's applied changes leave in the world's memory. Pure: the annals to add. */
export function annalsOf(before: Pick<GameState, "alliances" | "wars">, after: Pick<GameState, "wars">, applied: AppliedChange[], date: string): Annal[] {
  const out: Annal[] = [];
  const ceded = new Map<string, string[]>();
  const terms = new Map<string, { by: string; with: string; terms: PeaceTerms[] }>();
  for (const c of applied) if (c.kind === "terms") {
    const t = terms.get(c.war) ?? { by: c.by, with: c.with, terms: [] };
    if (!t.terms.includes(c.terms)) t.terms.push(c.terms);
    terms.set(c.war, t);
  }
  for (const c of applied) {
    switch (c.kind) {
      case "war": {
        const war = after.wars.find((w) => w.id === c.war);
        const attackers = war?.attackers ?? (c.sides ?? []).slice(0, 1);
        const defenders = war?.defenders ?? (c.sides ?? []).slice(1);
        out.push({ kind: "war", date, war: c.war, name: c.name, attackers, defenders });
        // An attack on an ally or a pact partner breaks the treaty between them.
        for (const a of attackers)
          for (const d of defenders) {
            const treaty = treatyBetween(before, a, d);
            if (treaty) out.push({ kind: "broke-pact", date, by: a, against: d, treaty, war: c.war });
          }
        break;
      }
      case "peace": {
        const t = terms.get(c.war);
        out.push({ kind: "peace", date, war: c.war, name: c.name, ...(t ? { by: t.by, with: t.with, terms: t.terms } : {}) });
        break;
      }
      case "annex": {
        const key = `${c.from}>${c.to}`;
        const list = ceded.get(key) ?? [];
        list.push(c.region);
        ceded.set(key, list);
        break;
      }
      case "alliance":
        out.push({ kind: "bloc", date, alliance: c.alliance, name: c.name, members: c.members ?? [] });
        break;
      case "accession":
        out.push({ kind: "joined", date, alliance: c.alliance, name: c.name, country: c.country });
        break;
      case "leave":
        out.push({ kind: "left", date, alliance: c.alliance, name: c.name, country: c.country });
        break;
      case "alliance-ended":
        out.push({ kind: "bloc-ended", date, alliance: c.alliance, name: c.name });
        break;
      case "coup":
        if (c.succeeded) out.push({ kind: "coup", date, country: c.country });
        break;
      case "new-country":
        out.push({ kind: "new-country", date, country: c.country });
        break;
      case "capitulation":
        out.push({ kind: "capitulation", date, country: c.country, ...(c.to ? { to: c.to } : {}) });
        break;
    }
  }
  for (const [key, regions] of ceded) {
    const [from, to] = key.split(">");
    out.push({ kind: "ceded", date, from, to, regions: regions.slice(0, REGIONS_KEPT), count: regions.length });
  }
  return out;
}

/** Adds a turn's annals to the state, keeping the latest. */
export function recordAnnals(before: GameState, next: GameState, applied: AppliedChange[], date: string): void {
  const added = annalsOf(before, next, applied, date);
  if (!added.length && next.annals) return;
  next.annals = [...(next.annals ?? []), ...added].slice(-ANNALS_KEPT);
}

/** The annals a save's chronicle holds, for a save from before they were kept: the treaties broken are not told there and stay out. */
export function annalsFromChronicle(state: Pick<GameState, "chronicle" | "wars">): Annal[] {
  const out: Annal[] = [];
  for (const e of state.chronicle) out.push(...annalsOf({ alliances: [], wars: [] }, state, e.applied ?? [], e.from));
  return out.slice(-ANNALS_KEPT);
}

/** Land ceded and not regained: what each loser still claims from whoever holds it now. */
export function claimsOf(state: Pick<GameState, "annals" | "regions" | "countries">): { by: string; from: string; since: string; regions: string[] }[] {
  const out = new Map<string, { by: string; from: string; since: string; regions: string[] }>();
  for (const a of state.annals ?? []) {
    if (a.kind !== "ceded" || !state.countries[a.from] || !state.countries[a.to]) continue;
    // Still the winner's, still lost to the one who ceded it.
    const held = a.regions.filter((id) => state.regions[id]?.owner === a.to);
    if (!held.length) continue;
    const key = `${a.from}>${a.to}`;
    const claim = out.get(key) ?? { by: a.from, from: a.to, since: a.date, regions: [] };
    for (const id of held) if (!claim.regions.includes(id)) claim.regions.push(id);
    out.set(key, claim);
  }
  return [...out.values()];
}

const month = (iso: string) => iso.slice(0, 7);
const quote = (a: { name: Text }) => `"${en(a.name)}"`;

/** One annal as the game master reads it. */
function annalLine(a: Annal, name: (tag: string) => string, place: (id: string) => string): string {
  const who = (tag: string) => `${name(tag)} [${tag}]`;
  const list = (tags: string[]) => tags.map(who).join(", ");
  const at = month(a.date);
  switch (a.kind) {
    case "war":
      return `${at}: war ${quote(a)} begun – ${list(a.attackers)} against ${list(a.defenders)}`;
    case "peace":
      return `${at}: ${quote(a)} ended${a.terms?.length && a.by && a.with ? ` – ${who(a.by)} imposed on ${who(a.with)}: ${a.terms.join(", ")}` : ""}`;
    case "ceded": {
      const names = [...new Set(a.regions.slice(0, 3).map(place))].join(", ");
      return `${at}: ${who(a.from)} lost ${a.count} province${a.count === 1 ? "" : "s"} to ${who(a.to)} (${names}${a.count > 3 ? ", …" : ""})`;
    }
    case "broke-pact":
      return `${at}: ${who(a.by)} broke ${a.treaty ? `"${en(a.treaty)}"` : "its treaty"} by attacking ${who(a.against)}`;
    case "capitulation":
      return `${at}: ${who(a.country)} capitulated${a.to ? ` to ${who(a.to)}` : ""}`;
    case "bloc":
      return `${at}: ${quote(a)} formed${a.members.length ? ` – ${list(a.members.slice(0, 8))}${a.members.length > 8 ? ", …" : ""}` : ""}`;
    case "joined":
      return `${at}: ${who(a.country)} joined ${quote(a)}`;
    case "left":
      return `${at}: ${who(a.country)} left ${quote(a)}`;
    case "bloc-ended":
      return `${at}: ${quote(a)} dissolved`;
    case "coup":
      return `${at}: a coup overthrew the government of ${who(a.country)}`;
    case "new-country":
      return `${at}: ${who(a.country)} came into being`;
  }
}

/** Whether a country is a party to an annal. */
function involves(a: Annal, tag: string): boolean {
  switch (a.kind) {
    case "war":
      return a.attackers.includes(tag) || a.defenders.includes(tag);
    case "peace":
      return a.by === tag || a.with === tag;
    case "ceded":
      return a.from === tag || a.to === tag;
    case "broke-pact":
      return a.by === tag || a.against === tag;
    case "bloc":
      return a.members.includes(tag);
    case "joined":
    case "left":
    case "coup":
    case "new-country":
      return a.country === tag;
    case "capitulation":
      return a.country === tag || a.to === tag;
    case "bloc-ended":
      return false;
  }
}

/**
 * The world's memory for the game master: the latest major events (wars,
 * peaces, land ceded, treaties broken, capitulations) and minor ones (blocs,
 * coups, new states), oldest first, and the claims still open. With `only`,
 * what concerns one government – the memory it answers a letter with.
 */
export function describeAnnals(state: GameState, name: (tag: string) => string, regions: Record<string, MapRegion> | null, only?: string): string[] {
  const all = (state.annals ?? []).filter((a) => !only || involves(a, only));
  const place = (id: string) => regions?.[id]?.name ?? id;
  const major = all.filter((a) => MAJOR.has(a.kind)).slice(-MAJOR_SHOWN);
  const minor = all.filter((a) => !MAJOR.has(a.kind)).slice(-(only ? MINOR_SHOWN / 2 : MINOR_SHOWN));
  const shown = [...major, ...minor].sort((a, b) => a.date.localeCompare(b.date));
  const claims = claimsOf(state)
    .filter((c) => !only || c.by === only || c.from === only)
    .slice(-CLAIMS_SHOWN);
  if (!shown.length && !claims.length) return [];
  const out = ["", `WORLD MEMORY (this game's major events, kept by the engine: what happened stays happened – build on it; governments remember a treaty broken, and land lost is claimed):`];
  for (const a of shown) out.push(`- ${annalLine(a, name, place)}`);
  if (claims.length) {
    out.push("Claims (land ceded and not regained, held by another):");
    for (const c of claims) {
      const names = [...new Set(c.regions.slice(0, 3).map(place))].join(", ");
      out.push(`- ${name(c.by)} [${c.by}] claims ${c.regions.length} province${c.regions.length === 1 ? "" : "s"} held by ${name(c.from)} [${c.from}] since ${month(c.since)} (${names}${c.regions.length > 3 ? ", …" : ""})`);
    }
  }
  return out;
}
