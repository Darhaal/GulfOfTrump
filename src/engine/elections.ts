import { roll } from "./dice";
import type { Executive, HouseKind, Parliament, PartyStance, RegimeKind } from "./types";

/**
 * How a country votes. A parliament is not shared out by the parties'
 * support everywhere: who sits in it follows from how its members are
 * chosen, and the engine counts the seats by that.
 *
 * - `single`: one official list. Every seat is the ruling bloc's – the
 *   party and the parties it tolerates beside it; nobody else sits. The
 *   vote is a ritual and changes nothing (the Soviet Union, the Reich after
 *   1933, China).
 * - `appointed`: the rulers name the members (a junta's council, an
 *   autocrat's chamber). Every seat is theirs.
 * - `majoritarian`: one member a district, and the party ahead there takes
 *   the seat (the United States, Britain, France, India). Each district
 *   leans its own way, the same at every election of a game, so safe seats
 *   stay safe, the swing seats decide, a few points of the vote turn many
 *   seats, and a small party spread over the country wins next to nothing.
 * - `proportional`: party lists, shared out by D'Hondt above the threshold
 *   (Weimar, Italy, Israel, the Netherlands).
 * - `mixed`: half the seats in districts, half by lists (Russia from 1993,
 *   Ukraine, Japan from 1994).
 *
 * Where the vote is managed (a "limited" regime, or the law says so) the
 * ruling party's people also carry the districts they would have lost
 * narrowly (ADMIN).
 *
 * The executive stands apart from the house in a presidential republic: the
 * president is elected by the people on a day of their own, in one round or
 * two, and an election of the house changes its seats and nothing else – a
 * president can face a house the opposition holds. Elsewhere the government
 * is the house's: it falls when its parties lose their majority there.
 *
 * Which country votes how is a table by years (below), true to history in
 * broad strokes; a country it does not list follows its regime. The game
 * master may name the system of a house the table does not know.
 */

export type ElectoralSystem = Extract<HouseKind, "proportional" | "majoritarian" | "mixed">;
const OPEN_SYSTEMS: readonly HouseKind[] = ["proportional", "majoritarian", "mixed"];
export const isElectoral = (kind: HouseKind | undefined): kind is ElectoralSystem => kind !== undefined && OPEN_SYSTEMS.includes(kind);

type Span = [from: number, to: number];
/** "tag" (always), "tag@1947" (since), "tag@-1993" (until), "tag@1958-1985". */
function spans(list: string): Map<string, Span[]> {
  const out = new Map<string, Span[]>();
  for (const entry of list.trim().split(/\s+/)) {
    const [tag, years = ""] = entry.split("@");
    const [from, to] = years.includes("-") ? years.split("-") : [years, ""];
    const span: Span = [from ? Number(from) : -Infinity, to ? Number(to) : Infinity];
    out.set(tag, [...(out.get(tag) ?? []), span]);
  }
  return out;
}
const within = (table: Map<string, Span[]>, tag: string, year: number) => (table.get(tag) ?? []).some(([from, to]) => year >= from && year <= to);

/** Houses elected in districts, one member each: by plurality, in two rounds, or by a vote that works much the same. */
const DISTRICTS = spans(
  "usa uk canada australia new-zealand@-1995 south-africa@-1993 india pakistan bangladesh sri-lanka@-1977 nepal@-2007 myanmar malaysia singapore philippines thailand@-1996 japan@-1993 france@-1918 france@1928-1939 france@1958-1985 france@1988 germany@-1918 italy@-1918 russia@-1917 ussr byelarus belarus ukraine@1991-1997 persia iran egypt@-2011 syria ethiopia kenya uganda tanzania zambia zimbabwe ghana nigeria sierra-leone gambia malawi botswana jamaica trinidad-and-tobago bahamas barbados belize papua-new-guinea fiji cuba@-1958 haiti liberia",
);
/** Houses elected half in districts and half by lists, counted apart. */
const MIXED = spans(
  "russia@1993-2006 russia@2016 ukraine@1998-2005 ukraine@2012 japan@1994 south-korea taiwan@1992 lithuania@1992 hungary@1990 italy@1994-2005 italy@2018 mexico venezuela@1993 thailand@1997 georgia@1992 armenia@1995-2016 kazakhstan@1999-2006 kyrgyzstan@1995-2006 tajikistan@2000 azerbaijan@1995-2001 albania@1992-2008 croatia@1992-1999 senegal egypt@2012",
);
/** Houses filled from one official list on these years though the country's regime is counted otherwise then: the Supreme Soviet to its end. */
const ONE_LIST = spans("ussr@-1991");
/** Republics where a president elected by the people heads the executive. */
const PRESIDENTIAL = spans(
  "usa mexico brazil@-1929 brazil@1945-1963 brazil@1985 argentina chile colombia peru venezuela bolivia ecuador paraguay uruguay costa-rica panama honduras guatemala el-salvador nicaragua dominican-republic cuba@-1958 haiti philippines@1935 south-korea@1948 taiwan@1996 indonesia@2004 france@1962 russia@1991 ukraine@1991 byelarus@1994 belarus@1994 kazakhstan@1991 uzbekistan@1991 turkmenistan@1991 kyrgyzstan@1991 tajikistan@1991 azerbaijan@1991 georgia@1991-2012 armenia@1991-2017 moldova@1991-1999 turkey@2018 egypt@1956 syria@1971 nigeria@1979 ghana@1979 kenya@1964 zambia@1964 tanzania@1962 uganda zimbabwe@1987 liberia sierra-leone@1971 senegal@1960 ivory-coast@1960 cameroon@1960 gabon@1961 congo dr-congo@1960 angola@1992 mozambique@1990 namibia@1990 sri-lanka@1978 afghanistan@2004",
);
/** Presidents elected in one round, by the most votes (or by electors that follow them); the rest go to a second round between the first two. */
const ONE_ROUND = spans(
  "usa mexico philippines south-korea taiwan venezuela honduras panama paraguay dominican-republic@-1993 colombia@-1990 peru@-1978 brazil@-1963 chile@-1972 argentina@-1993 uruguay@-1996 bolivia@-2008 kenya@-2009 zambia@-2015 tanzania cameroon gabon nigeria@-1978 uganda@-1994 sri-lanka",
);
/** Years between a president's elections where they are not five: "tag:years", with the years it held after an @. */
const PRESIDENT_TERM = spans(
  "usa:4 colombia:4 costa-rica:4 honduras:4 bolivia:4@-2008 ecuador:4 brazil:4@1994 argentina:4@1995 argentina:6@-1994 chile:4@2006 chile:6@-2005 russia:4@-2011 russia:6@2012 mexico:6 philippines:6@1987 philippines:4@-1986 france:7@-2001 venezuela:6@1999 kazakhstan:7@-2021 egypt:6 syria:7 nigeria:4 ghana:4 taiwan:4",
);
/** Years between elections of the house where they are not the regime's usual. */
const HOUSE_TERM: Record<string, number> = { usa: 2, mexico: 3, philippines: 3, australia: 3, "new-zealand": 3, "el-salvador": 3, argentina: 2 };

/** A table entry "tag:n" read as the number for the year, if any. */
function numberAt(table: Map<string, Span[]>, tag: string, year: number): number | undefined {
  for (const [key, list] of table) {
    const [name, n] = key.split(":");
    if (name === tag && list.some(([from, to]) => year >= from && year <= to)) return Number(n);
  }
  return undefined;
}

/** Whether the table knows how a country's house is chosen on a year; where it does not, the game master's word is taken. */
export const knownSystem = (tag: string, year: number): boolean => within(DISTRICTS, tag, year) || within(MIXED, tag, year) || within(ONE_LIST, tag, year);

/** How a free or managed vote for the house is held in a country on a year. */
export function electoralSystem(tag: string, year: number): ElectoralSystem {
  if (within(MIXED, tag, year)) return "mixed";
  return within(DISTRICTS, tag, year) ? "majoritarian" : "proportional";
}

/** How the regime fills a house, whatever the electoral law: one list under a ruling party, by appointment where nobody votes; null where a vote decides. */
export const closedKind = (regime: RegimeKind): HouseKind | null => (regime === "party" ? "single" : regime === "autocracy" || regime === "military" ? "appointed" : null);

/** How the house that sits in a country on a year was filled, when nothing else says. */
export function houseKindAt(tag: string, year: number, regime: RegimeKind): HouseKind {
  if (within(ONE_LIST, tag, year)) return "single";
  return closedKind(regime) ?? electoralSystem(tag, year);
}

/** How the next vote for a house is held: by the regime where it leaves no choice, else by the house's own system, or the country's when the house was filled without a vote. */
export function nextHouseKind(house: Pick<Parliament, "system"> | undefined, tag: string, year: number, regime: RegimeKind): HouseKind {
  return closedKind(regime) ?? (isElectoral(house?.system) ? house.system : electoralSystem(tag, year));
}

/** Who heads the executive of a country on a year: a president elected apart from the house, where the people elect one and votes count at all. */
export function executiveAt(tag: string, year: number, regime: RegimeKind): Executive {
  return (regime === "democracy" || regime === "limited") && within(PRESIDENTIAL, tag, year) ? "presidential" : "parliamentary";
}

/** Whether a president is elected in two rounds there. */
export const twoRounds = (tag: string, year: number): boolean => !within(ONE_ROUND, tag, year);
/** Years between a president's elections. */
export const presidentTerm = (tag: string, year: number): number => numberAt(PRESIDENT_TERM, tag, year) ?? 5;
/** Years between elections of the house, where the country has its own count. */
export const houseTerm = (tag: string): number | undefined => HOUSE_TERM[tag];

/**
 * Seats shared out by the D'Hondt method among the parties above the
 * threshold (all of them if none clears it).
 */
export function allocateSeats(shares: { id: string; share: number }[], total: number, threshold = 5): Map<string, number> {
  const above = shares.filter((s) => s.share >= threshold && s.share > 0);
  const pool = above.length ? above : shares.filter((s) => s.share > 0);
  const out = new Map(shares.map((s) => [s.id, 0]));
  if (!pool.length) return out;
  for (let i = 0; i < total; i++) {
    let best = pool[0];
    let quotient = -1;
    for (const s of pool) {
      const q = s.share / ((out.get(s.id) ?? 0) + 1);
      if (q > quotient) {
        quotient = q;
        best = s;
      }
    }
    out.set(best.id, (out.get(best.id) ?? 0) + 1);
  }
  return out;
}

/**
 * How far a party's vote in one district strays from its vote in the
 * country: with 0.42 two parties near each other follow history's cube law
 * (a lead of three points in votes gives some 54% of the seats, fifteen
 * points some 70%), and a party of 5% carries almost no district.
 */
const SPREAD = 0.42;
/** What the administration adds to the ruling bloc's vote in every district where the vote is managed. */
const ADMIN = 0.3;

/** A district's lean to a party: a standard normal draw fixed by the game, the district and the party (Box–Muller), the same at every election. */
function lean(seed: string, district: number, party: string): number {
  const u = Math.max(1e-9, roll(seed, 0, `district:${district}:${party}:a`));
  const v = roll(seed, 0, `district:${district}:${party}:b`);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** A party standing in an election: its share of the vote, and whether it is of the ruling bloc. */
export interface Contender {
  id: string;
  share: number;
  bloc?: boolean;
}

/** Seats won district by district: `seats` districts from `from` on, each taken by the party ahead in it. */
export function districtSeats(contenders: Contender[], seats: number, ctx: { seed: string; managed?: boolean; from?: number }): Map<string, number> {
  const out = new Map(contenders.map((c) => [c.id, 0]));
  const standing = contenders.filter((c) => c.share > 0);
  if (!standing.length) return out;
  for (let i = 0; i < seats; i++) {
    const district = (ctx.from ?? 0) + i;
    let best = standing[0];
    let most = -1;
    for (const c of standing) {
      const votes = c.share * Math.exp(SPREAD * lean(ctx.seed, district, c.id)) * (ctx.managed && c.bloc ? 1 + ADMIN : 1);
      if (votes > most) {
        most = votes;
        best = c;
      }
    }
    out.set(best.id, (out.get(best.id) ?? 0) + 1);
  }
  return out;
}

/** The seats of a house of `kind` after a vote with these shares: every contender's count, none for those left out. */
export function shareOut(kind: HouseKind, house: Pick<Parliament, "seats" | "threshold">, contenders: Contender[], ctx: { seed: string; managed?: boolean }): Map<string, number> {
  const none = new Map(contenders.map((c) => [c.id, 0]));
  if (kind === "single" || kind === "appointed") {
    // One list, or the rulers' pick: the bloc's parties share the house among themselves, and nobody else sits.
    const bloc = contenders.filter((c) => c.bloc && c.share > 0);
    return new Map([...none, ...allocateSeats(bloc, house.seats, 0)]);
  }
  if (kind === "proportional") return new Map([...none, ...allocateSeats(contenders, house.seats, house.threshold ?? 5)]);
  if (kind === "majoritarian") return districtSeats(contenders, house.seats, ctx);
  const inDistricts = Math.floor(house.seats / 2);
  const districts = districtSeats(contenders, inDistricts, ctx);
  const lists = allocateSeats(contenders, house.seats - inDistricts, house.threshold ?? 5);
  return new Map(contenders.map((c) => [c.id, (districts.get(c.id) ?? 0) + (lists.get(c.id) ?? 0)]));
}

/** A candidate for president: the party that fields them, its share of the vote and where it stands. */
export interface Candidate {
  id: string;
  share: number;
  stance: PartyStance;
}

/** Of a beaten candidate's voters, those who vote again in the second round. */
const TURNOUT_AGAIN = 0.8;

const distance = (a: PartyStance, b: PartyStance) => Math.hypot(a.economy - b.economy, a.freedom - b.freedom, a.nation - b.nation);
const round1 = (v: number) => Math.round(v * 10) / 10;

/**
 * A president elected: the first round by the candidates' shares; where the
 * country votes in two rounds and nobody has half, a second between the
 * first two, the beaten candidates' voters going to whichever stands nearer
 * their ideas (some stay at home). The rounds as counted, and who won.
 */
export function presidentialVote(candidates: Candidate[], runoff: boolean): { rounds: { id: string; share: number }[][]; winner: string } | null {
  const standing = candidates.filter((c) => c.share > 0);
  const total = standing.reduce((n, c) => n + c.share, 0);
  if (!standing.length || total <= 0) return null;
  const first = standing.map((c) => ({ ...c, share: (c.share / total) * 100 })).sort((a, b) => b.share - a.share || a.id.localeCompare(b.id));
  const rounds = [first.map((c) => ({ id: c.id, share: round1(c.share) }))];
  if (!runoff || first.length < 3 || first[0].share >= 50) return { rounds, winner: first[0].id };
  const [a, b, ...rest] = first;
  let forA = a.share;
  let forB = b.share;
  for (const c of rest) {
    const toA = distance(c.stance, a.stance);
    const toB = distance(c.stance, b.stance);
    const nearA = toA + toB > 0 ? toB / (toA + toB) : 0.5;
    forA += c.share * TURNOUT_AGAIN * nearA;
    forB += c.share * TURNOUT_AGAIN * (1 - nearA);
  }
  const second = [
    { id: a.id, share: round1((forA / (forA + forB)) * 100) },
    { id: b.id, share: round1((forB / (forA + forB)) * 100) },
  ].sort((x, y) => y.share - x.share || (x.id === a.id ? -1 : 1));
  rounds.push(second);
  return { rounds, winner: second[0].id };
}

/** A house's kind in a few words, for the game master. */
export const HOUSE_KIND_WORDS: Record<HouseKind, string> = {
  single: "filled from one official list: every seat is the ruling bloc's, and a vote for it changes nothing",
  appointed: "its members named by the rulers",
  majoritarian: "elected in single-member districts: the party ahead in a district takes its seat",
  proportional: "elected by party lists, in proportion to the vote",
  mixed: "elected half in districts and half by party lists",
};
