import { INSTITUTIONS } from "./funds";
import { getScenario } from "./scenarios";
import type { AppliedChange, ChronicleEntry, EventKind, GameEvent, GameState, PlanKind, PolicyKind } from "./types";

/**
 * The world's news, read from the chronicle: what the game master reported
 * and what the engine changed, for the countries other than the player's,
 * turn by turn. Nothing new is kept in a save, so older games have their
 * news too. Each item names its countries and, for a war or a bloc, the war
 * or the bloc, so it can open on the thread of what came before and after.
 */

export const NEWS_SECTIONS = ["war", "politics", "diplomacy", "economy", "other"] as const;
export type NewsSection = (typeof NEWS_SECTIONS)[number];

/** Land that changed hands in a turn, one line per side that took it from another. */
export interface LandNews {
  /** "leave": land a union's part takes with it as it leaves or the union ends (a peaceful "liberate" change). */
  kind: "annex" | "occupy" | "liberate" | "leave";
  from: string;
  to: string;
  regions: string[];
}

interface NewsBase {
  /** Unique within a game: the turn and the item's place in it. */
  id: string;
  turn: number;
  /** The period the turn covered. */
  from: string;
  to: string;
  section: NewsSection;
  /** The countries it is about. */
  countries: string[];
  /** What it belongs to, for its thread: "country:<tag>", "war:<id>", "bloc:<id>". */
  topics: string[];
}

export type NewsItem =
  | (NewsBase & { type: "event"; event: GameEvent })
  | (NewsBase & { type: "change"; change: AppliedChange })
  | (NewsBase & { type: "land"; land: LandNews });

const EVENT_SECTION: Record<EventKind, NewsSection> = {
  war: "war",
  military: "war",
  diplomacy: "diplomacy",
  politics: "politics",
  economy: "economy",
  disaster: "other",
  other: "other",
};

/** A bloc this large (a world body) is news for its members, but not part of each member's story. */
const STORY_MEMBERS = 30;

/** Where a plan's stages go: wars to the war pages, policies to the economy or politics, sanctions and trade to the economy, the rest to diplomacy. */
const PLAN_SECTION: Partial<Record<PlanKind | "economy" | "politics", NewsSection>> = { war: "war", join: "war", economy: "economy", politics: "politics", sanction: "economy", deal: "economy", talks: "diplomacy" };
/** Policies that are politics rather than the economy: the regime and the army. */
const POLITICAL = new Set<PolicyKind>(["liberalise", "crackdown", "armament", "disarmament"]);

interface Lookup {
  /** A war's sides, as recorded when it began or ended, else as it stands or as the scenario began it. */
  sides: (war: string) => string[];
  /** A bloc's members, the same way. */
  members: (bloc: string) => string[];
  /** A summit's participants. */
  participants: (summit: string) => string[];
  isCountry: (tag: string) => boolean;
  elsewhere: (countries: string[]) => boolean;
}

interface Placed {
  section: NewsSection;
  countries: string[];
  /** Stories it belongs to besides its countries'. */
  topics: string[];
  /** Whether it is part of each of its countries' stories (not for a world body's hundred members). */
  stories?: boolean;
}

/** The section of an engine change, the countries it concerns and the stories it belongs to; null for what only concerns the player's own state. */
function placeChange(c: AppliedChange, ctx: Lookup): Placed | null {
  switch (c.kind) {
    case "vote":
    case "coup":
      return { section: "politics", countries: [c.country], topics: [] };
    case "leader":
      return { section: "politics", countries: [c.country], topics: [] };
    case "new-country":
      return { section: "politics", countries: [c.country], topics: [] };
    case "war":
      return { section: "war", countries: ctx.sides(c.war), topics: [`war:${c.war}`, ...(c.plan ? [`plan:${c.plan}`] : []), ...(c.colony ? [`colony:${c.colony}`] : [])] };
    case "peace":
    case "truce":
    case "truce-ended":
    case "word-void":
      return { section: "war", countries: ctx.sides(c.war), topics: [`war:${c.war}`] };
    case "enter":
      return { section: "war", countries: [c.country], topics: [`war:${c.war}`, ...(c.plan ? [`plan:${c.plan}`] : [])] };
    case "plan":
    case "plan-end":
      // A plan's own thread: incident, escalation, preparation, the brink, then the war or bloc it led to; talks that
      // would defuse a crisis belong to the crisis's thread too.
      return {
        section: PLAN_SECTION[c.type === "policy" ? (POLITICAL.has(c.policy ?? "infrastructure") ? "politics" : "economy") : c.type] ?? "diplomacy",
        countries: [c.by, ...(c.target ? [c.target] : [])],
        topics: [`plan:${c.plan}`, ...(c.crisis ? [`plan:${c.crisis}`] : [])],
      };
    case "policy":
      return { section: POLITICAL.has(c.policy) ? "politics" : "economy", countries: [c.country], topics: c.plan ? [`plan:${c.plan}`] : [] };
    case "accord":
      return { section: "diplomacy", countries: [c.by, c.with], topics: [...(c.plan ? [`plan:${c.plan}`] : []), ...(c.crisis ? [`plan:${c.crisis}`] : []), ...(c.pact ? [`bloc:${c.pact}`] : [])] };
    case "incident":
      // An incident opens the thread of the plan it led to: the war, the sanctions, the talks.
      return { section: c.what === "border" || c.what === "naval" || c.what === "airspace" ? "war" : "diplomacy", countries: [c.by, c.target], topics: c.plan ? [`plan:${c.plan}`] : [] };
    case "contest":
    case "repel":
      // The fronts' movements are the ministers' to tell, not the news'.
      return null;
    case "alliance":
    case "alliance-ended": {
      const members = ctx.members(c.alliance);
      const plan = c.kind === "alliance" && c.plan ? [`plan:${c.plan}`] : [];
      return { section: "diplomacy", countries: members, topics: [`bloc:${c.alliance}`, ...plan], stories: members.length <= STORY_MEMBERS };
    }
    case "leave":
      return { section: "diplomacy", countries: [c.country], topics: [`bloc:${c.alliance}`] };
    case "accession":
      return { section: "diplomacy", countries: [c.country], topics: [`bloc:${c.alliance}`, ...(c.plan ? [`plan:${c.plan}`] : [])] };
    case "summit-planned":
      return { section: "diplomacy", countries: ctx.participants(c.summit), topics: [] };
    case "invitation":
      return { section: "diplomacy", countries: [c.country], topics: [] };
    case "sanction":
      return { section: "economy", countries: [c.by, c.against], topics: c.plan ? [`plan:${c.plan}`] : [] };
    // Joint actions of allies (engine/joint.ts): an offensive or an operation is the war's, a project or a programme the economy's or the world's other news, the rest diplomacy.
    case "joint": {
      const section: NewsSection = c.type === "offensive" || c.type === "operation" ? "war" : c.type === "project" || c.type === "sanctions" ? "economy" : c.type === "research" || c.type === "space" || c.type === "atom" ? "other" : "diplomacy";
      return { section, countries: [...c.members, ...(c.target ? [c.target] : [])], topics: [] };
    }
    // The world's answer to an aggression (engine/aggression.ts): on the war's thread, a world body's votes on its own too.
    case "outcry":
      return { section: "diplomacy", countries: [c.by, c.against], topics: [`war:${c.war}`] };
    case "session":
    case "resolution":
      return { section: "diplomacy", countries: [c.by, c.against], topics: [`war:${c.war}`, `bloc:${c.body}`] };
    case "aid":
      return { section: "war", countries: [c.by, c.to], topics: [`war:${c.war}`] };
    case "pledge":
      return { section: "diplomacy", countries: [c.by, c.to], topics: [`country:${c.against}`] };
    case "funds": {
      // The payer may be a country, a lender (the IMF, banks) or a bloc: only a country is a country, a bloc has its own story.
      const bloc = !ctx.isCountry(c.from) && !(INSTITUTIONS as readonly string[]).includes(c.from);
      return { section: "economy", countries: [c.from, c.to].filter(ctx.isCountry), topics: bloc ? [`bloc:${c.from}`] : [] };
    }
    case "population":
      return { section: "other", countries: [c.country, ...(c.to ? [c.to] : [])], topics: [] };
    // A garrison home (engine/garrisons.ts): its power's and its host's story.
    case "garrison":
      return { section: "war", countries: [c.by, c.in].filter(ctx.isCountry), topics: [] };
    // A war's toll on the people (engine/civilians.ts), on the war's thread.
    case "civilians":
      return { section: "war", countries: [c.country], topics: [`war:${c.war}`] };
    // A long mobilisation's strain abroad is told by the governments' support; the player's own is its chronicle.
    case "mobilisation":
      return null;
    // A country split, its civil war's defections, recognition, volunteers and end (engine/civilWar.ts).
    case "civil":
      return { section: c.change === "recognised" || c.change === "seat" ? "diplomacy" : "war", countries: [c.country, c.rebels, ...(c.by && c.by !== c.country && c.by !== c.rebels ? [c.by] : [])].filter(ctx.isCountry), topics: [`war:${c.war}`] };
    // The space race (engine/space.ts): every feat is the world's news, a launch site lost with its province the war's.
    case "space":
      return { section: c.change === "captured" ? "war" : "other", countries: [c.country, ...(c.from ? [c.from] : [])], topics: [] };
    // The Olympic Games and the World Cup (engine/sport.ts): a boycott or a ban is diplomacy, the rest the world's other news.
    case "sport": {
      const countries = [...new Set([...(c.hosts ?? []), ...(c.from ?? []), ...(c.countries ?? []), ...(c.leader ? [c.leader] : []), ...(c.winner ? [c.winner, c.runnerUp ?? ""] : [])])].filter(ctx.isCountry);
      const diplomatic = c.change === "boycott" || c.change === "ban" || c.change === "unban" || c.change === "refused";
      return { section: diplomatic ? "diplomacy" : "other", countries, topics: [] };
    }
    // Electricity (engine/energy.ts): a great power's plants, its first reactors, its shortages.
    case "energy":
      return { section: "economy", countries: [c.country], topics: [] };
    // The atom (engine/atom.ts): only what the world could know – a test, the hydrogen bomb, a programme given up, a strike, a nuclear threat, alert or demonstration (engine/nuclear.ts); the secret stages stay secret.
    case "atom":
      if (c.change === "strike" || c.change === "ladder") return { section: "war", countries: [c.country, ...(c.against ? [c.against] : [])], topics: c.war ? [`war:${c.war}`] : [] };
      if (c.change === "begun" || (c.change === "stage" && c.stage !== "test" && c.stage !== "hydrogen")) return null;
      return { section: "other", countries: [c.country], topics: [] };
    // How wars end and the governments set up in taken land (engine/warEnd.ts, engine/provisional.ts).
    case "capitulation":
      return { section: "war", countries: [c.country, ...(c.to ? [c.to] : [])], topics: [] };
    case "terms":
      return { section: "war", countries: [c.by, c.with], topics: [`war:${c.war}`] };
    case "offer":
      return { section: "war", countries: [c.by], topics: [`war:${c.war}`] };
    case "provisional":
      return { section: "politics", countries: [c.country, c.patron, ...(c.of ? [c.of] : [])], topics: [] };
    // A government's mass crimes and what came of them (engine/repressions.ts).
    case "crime":
      return { section: "politics", countries: [c.by], topics: [] };
    // A union's republics (engine/republics.ts): each republic's thread from its sovereignty to its leaving, the centre's offers and force.
    case "republic":
      return { section: "politics", countries: [c.country, c.union].filter(ctx.isCountry), topics: [`union:${c.union}`] };
    // Decolonisation (engine/colonies.ts): a colony's thread from its demands to its independence, a rising on its war's.
    case "colony":
      return {
        section: c.change === "rising" || c.change === "crushed" || c.change === "agreement" ? "war" : "politics",
        countries: [c.country, c.of, ...(c.movement && c.movement !== c.country ? [c.movement] : [])].filter(ctx.isCountry),
        topics: [`colony:${c.colony}`, ...(c.war ? [`war:${c.war}`] : [])],
      };
    // National movements (engine/movements.ts): a movement's thread from its demands to its independence.
    case "national":
      return {
        section: c.change === "force" || c.change === "crushed" ? "war" : "politics",
        countries: [c.country, c.of].filter(ctx.isCountry),
        topics: [`movement:${c.movement}`, ...(c.war ? [`war:${c.war}`] : [])],
      };
    case "exile":
    case "return":
      // Another government's exile or return is the world's news; the player's own is its chronicle.
      return { section: "politics", countries: [c.country], topics: [] };
    default:
      // The player's own affairs, already in its chronicle: parties, its elections, plots, laws, bills, officials, the
      // budget, its name and colours, its deals, its fall and exile. Protests are left out too: their changes do not say
      // whose streets they fill.
      return null;
  }
}

/**
 * Every news item of a game, newest turn first; within a turn, the game
 * master's events first, then the engine's changes. Items about the player's
 * country alone are left out: they are its own chronicle.
 */
export function worldNews(state: Pick<GameState, "chronicle" | "wars" | "alliances" | "summits" | "countries" | "scenarioId" | "player">): NewsItem[] {
  const seeds = getScenario(state.scenarioId);
  // Who fought a war and who belonged to a bloc, as the chronicle recorded it: a war or bloc that is over keeps its countries.
  const recordedSides = new Map<string, Set<string>>();
  const recordedMembers = new Map<string, Set<string>>();
  const add = (map: Map<string, Set<string>>, key: string, tags: string[]) => {
    const set = map.get(key) ?? new Set<string>();
    for (const tag of tags) set.add(tag);
    map.set(key, set);
  };
  for (const entry of state.chronicle) {
    for (const c of entry.applied) {
      if ((c.kind === "war" || c.kind === "peace") && c.sides) add(recordedSides, c.war, c.sides);
      if ((c.kind === "alliance" || c.kind === "alliance-ended") && c.members) add(recordedMembers, c.alliance, c.members);
      if (c.kind === "leave" || c.kind === "accession") add(recordedMembers, c.alliance, [c.country]);
      if (c.kind === "enter") add(recordedSides, c.war, [c.country]);
    }
  }
  const everyone = Object.keys(state.countries);
  const lookup: Lookup = {
    sides: (war) => {
      const recorded = recordedSides.get(war);
      if (recorded) return [...recorded];
      const w = state.wars.find((x) => x.id === war) ?? seeds.wars.find((x) => x.id === war);
      return w ? [...w.attackers, ...w.defenders] : [];
    },
    members: (bloc) => {
      const recorded = recordedMembers.get(bloc);
      const live = state.alliances.find((a) => a.id === bloc)?.members;
      if (recorded || live) return [...new Set([...(recorded ?? []), ...(live ?? [])])];
      const seed = seeds.alliances.find((a) => a.id === bloc);
      if (!seed) return [];
      return seed.allExcept ? everyone.filter((tag) => !seed.allExcept!.includes(tag)) : seed.members.filter((tag) => state.countries[tag]);
    },
    participants: (summit) => (state.summits ?? []).find((s) => s.id === summit)?.participants ?? [],
    isCountry: (tag) => Boolean(state.countries[tag]),
    elsewhere: (countries) => countries.some((tag) => tag !== state.player),
  };
  const out: NewsItem[] = [];
  for (const entry of [...state.chronicle].reverse()) out.push(...turnNews(entry, lookup));
  return out;
}

function turnNews(entry: ChronicleEntry, ctx: Lookup): NewsItem[] {
  const base = (n: string, section: NewsSection, countries: string[], topics: string[], stories = true) => {
    const unique = [...new Set(countries)];
    return { id: `${entry.turn}-${n}`, turn: entry.turn, from: entry.from, to: entry.to, section, countries: unique, topics: [...topics, ...(stories ? unique.map((tag) => `country:${tag}`) : [])] };
  };
  const items: NewsItem[] = [];
  entry.events.forEach((event, i) => {
    if (event.countries.length && !ctx.elsewhere(event.countries)) return;
    items.push({ ...base(`e${i}`, EVENT_SECTION[event.kind] ?? "other", event.countries, []), type: "event", event });
  });
  // Land is grouped by who took it from whom, as the turn report does.
  const land = new Map<string, LandNews>();
  entry.applied.forEach((change, i) => {
    if (change.kind === "annex" || change.kind === "occupy" || change.kind === "liberate") {
      const kind = change.kind === "liberate" && change.peaceful ? "leave" : change.kind;
      const key = `${kind}|${change.from}|${change.to}`;
      const group = land.get(key) ?? { kind, from: change.from, to: change.to, regions: [] };
      group.regions.push(change.region);
      land.set(key, group);
      return;
    }
    const place = placeChange(change, ctx);
    if (!place || (place.countries.length && !ctx.elsewhere(place.countries))) return;
    items.push({ ...base(`c${i}`, place.section, place.countries, place.topics, place.stories), type: "change", change });
  });
  [...land.values()].forEach((group, i) => {
    if (!ctx.elsewhere([group.from, group.to])) return;
    items.push({ ...base(`l${i}`, group.kind === "leave" ? "politics" : "war", [group.from, group.to], []), type: "land", land: group });
  });
  return items;
}

/**
 * A routine policy elsewhere: a programme of a government without a foreign
 * course (the light tier) that is not the player's neighbour. The world
 * adopts many; the feed folds them into one line a turn, as it does elections
 * a government keeps. A political opening or a crackdown is always news.
 */
export function routinePolicy(item: NewsItem, state: Pick<GameState, "countries">, near: ReadonlySet<string>): boolean {
  if (item.type !== "change" || item.change.kind !== "policy") return false;
  const c = item.change;
  return c.policy !== "liberalise" && c.policy !== "crackdown" && !state.countries[c.country]?.course && !near.has(c.country);
}

/** The thread of a topic: every item that belongs to it, oldest first. */
export function newsThread(news: NewsItem[], topic: string): NewsItem[] {
  return news.filter((item) => item.topics.includes(topic)).sort((a, b) => a.turn - b.turn);
}
