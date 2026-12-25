import { seedDomestic } from "./abroad";
import { aidFromCases } from "./aid";
import { annalsFromChronicle } from "./annals";
import { captivesFromWars } from "./captivity";
import { seedMen } from "./army";
import { seedArsenals } from "./arsenal";
import { seedCivilWars } from "./civilWar";
import { ensureDeputies } from "./deputies";
import { recolor } from "./colors";
import { chooseHost } from "./exile";
import { boundEconomies, budgetColonies, followLand, nationalAccounts, seedEconomies } from "./economy";
import { STAGE_WORK, startingAtom } from "./atom";
import { startingEnergy } from "./energy";
import { gensFromLevel, splitArsenals, withGens } from "./forces";
import { yearOf } from "./calendar";
import { acrossArmistice, atWarNow, ensureWorldBodies, fillBlocKinds, fillTreaties } from "./foreign";
import { planAhead, seedIntentions } from "./intentions";
import { seedStrategies } from "./strategy";
import { seedTechnology } from "./technology";
import { settleFronts } from "./outcome";
import { seedInterests } from "./interests";
import { withPeople } from "./people";
import { seedPartyStrength } from "./partyLife";
import { settleElectoral } from "./parliament";
import { ensurePolitics, partyKey } from "./politics";
import { migrateToProvinces, startingOwner } from "./provinces";
import { refineSave } from "./refine";
import { intentionsOf } from "./scenarios/intentions";
import { START_SANCTIONS } from "./scenarios/sanctions";
import { migrateResearch } from "./research";
import { roleOf } from "./role";
import { mendBrokenUnions } from "./union";
import { dropFalseDefeat } from "./unrest";
import { dissolve, holdingLand, inWar } from "./warEnd";
import { seedResistance } from "./warMeans";
import { startingSpace } from "./space";
import { startingSport } from "./sport";
import type { AdviceMessage, AdviceProposal } from "./advisors";
import type { Arsenal, ArmsStock, GameState, MapRegion, Party, Research, Scenario, War, WeaponKind } from "./types";

/**
 * Saves are upgraded by numbered steps. A save's `migration` is the number
 * of the last step it has been through (none when it is missing); the steps
 * it has not been through run once, in order, when the game opens. A step
 * that needs the map waits until the map has loaded, and the steps after it
 * wait with it, so the order always holds.
 *
 * A change to what a save holds adds a step at the end. A released step is
 * never edited, renumbered or removed: saves in the wild have been through
 * it as it was.
 */

export interface MigrationContext {
  /** The save's scenario as it was begun, with its start (scenarios/index.ts scenarioOf). */
  scenario: Scenario;
  /** The scenario's map, once it has loaded. */
  map?: { regions: MapRegion[]; byId: Record<string, MapRegion> };
}

interface Migration {
  /** The save's `migration` once this step has run. */
  n: number;
  /** What the step does, for whoever reads the list. */
  what: string;
  /** It needs the map. */
  map?: boolean;
  run: (state: GameState, context: Required<MigrationContext>) => GameState;
}

/** Every step, oldest first. */
const MIGRATIONS: Migration[] = [
  { n: 1, what: "Politics at home for a save from before them.", run: (s) => ensurePolitics(s) },
  { n: 2, what: "The scenario's kinds for the blocs a save from before bloc kinds started with.", run: (s, { scenario }) => fillBlocKinds(s, scenario.alliances) },
  {
    n: 3,
    what: "A defeat whose note says nothing happened, from before an overthrow had to be said to happen, is dropped.",
    run: (s) => dropFalseDefeat(s),
  },
  { n: 4, what: "A front past half of a province hands the province to the side holding most of it.", run: (s) => settleFronts(s) },
  { n: 5, what: "Provinces instead of one region per country (schema 2).", map: true, run: (s, { scenario, map }) => migrateToProvinces(s, scenario, map.regions) },
  { n: 6, what: "An economy for every country, for a save from before the economy.", map: true, run: (s, { map }) => seedEconomies(s, map.byId) },
  { n: 7, what: "Politics in brief for every country but the player's, with elections already past moved to their next date.", run: (s, { scenario }) => seedDomestic(s, scenario) },
  {
    n: 8,
    what: "Fog of war, off for a game begun before it: its player has seen the true figures and planned by them. The eye in the game's header turns it on.",
    run: (s) => ({ ...s, fog: s.fog ?? false }),
  },
  { n: 9, what: "Interests of their own for the cabinet's ministers, dealt by the game's dice.", run: (s) => seedInterests(s) },
  {
    n: 10,
    what: "Foreign courses for the countries that matter, the historical mode (what the game master was told before), and the date's plans for a save not yet past them.",
    run: (s, { scenario }) => seedIntentions(s, scenario, { mode: s.mode ?? "historical" }),
  },
  {
    n: 12,
    what: "Weapons for every country by the counts of its start date, and an empty research list for the player; the science post stays vacant until someone is appointed.",
    map: true,
    // The research list of the day, empty; step 16 turns it into directions.
    run: (s, { map }) => seedArsenals({ ...s, research: s.research ?? ({ active: [], done: [] } as unknown as Research) }, map.byId),
  },
  { n: 13, what: "Leaders and ministers as people: who each leader line names, their sex and their portrait.", run: (s) => withPeople(s) },
  { n: 14, what: "Deputies in the ministries and the government's own plots against their chiefs: empty lists, filled when the player first asks after a ministry's people.", run: (s) => ensureDeputies(s) },
  { n: 15, what: "The player's role: a game begun before roles is played as the country's leader, as it always was.", run: (s) => ({ ...s, role: s.role ?? { ...roleOf(s), how: "start" } }) },
  {
    n: 16,
    what: "Research directions instead of projects: the default split, each direction as far ahead as the save's projects took it (unfinished ones by their progress), an unfinished bomb as the atomic programme, finished projects kept as breakthroughs.",
    run: (s) => migrateResearch(s),
  },
  {
    n: 17,
    what: "Soldiers by training for every army: career soldiers, trained conscripts and recruits, by the split of the era and, for the player, the conscription law.",
    run: (s) => seedMen(s),
  },
  {
    n: 21,
    what: "An eighth ministry, industry, split from the economy: in a game begun before it the post stays vacant until someone is appointed, and the economy (still the finance ministry underneath) keeps its minister, directives and conversations.",
    run: (s) => s,
  },
  {
    n: 22,
    what: "Peaceful plans (policies, sanctions, trade agreements, talks), programmes at work and incidents: a save from before them has none, and the first turn opens them.",
    run: (s) => s,
  },
  {
    n: 23,
    what: "Industry builds no kind of weapon first any more: the player's two kinds and the general staff's proposals of them are dropped, and the arms money is split by the era's mix.",
    run: (s) => dropArmsFocus(s),
  },
  {
    n: 24,
    what: "The start a game was begun on, chosen on its date's card: a save from before the choice has none and plays its date's own day, as it always did.",
    run: (s) => s,
  },
  {
    n: 25,
    what: "A crisis climbs incident, escalation, preparation, the decision at the brink and war: a war plan saved at its old secret decision, which came before mobilising, goes back to escalation, as the panel showed it.",
    run: (s) => crisisLadder(s),
  },
  {
    n: 26,
    what: "Resistance in occupied land: every province an enemy took in play, by the chronicle's record of its occupation, gets its people's resistance, grown for the time it has been held; land held since the start date has none.",
    run: (s) => seedResistance(s),
  },
  {
    n: 27,
    what: "Ministers and generals as roles, exile with a host government, resignation and death as falls: a save from before them keeps its role as it was, and a movement already in exile is sheltered by the government that would take it in.",
    run: (s) => hostExiles(s),
  },
  {
    n: 28,
    what: "A cabinet that intrigues: factions follow from the ministers' causes, so a save from before has them at once; its people start with no favour gathered, the government with no moves in its cabinet, and its politics with no plots inside the cabinet.",
    run: (s) => s,
  },
  {
    n: 31,
    what: "Society in numbers: every country's people are derived from its land and economy, so a save from before needs nothing at once; the player's record (the trend arrows' base, the poverty line's anchor) opens from the save as it was loaded when its next turn is played.",
    run: (s) => s,
  },
  {
    n: 33,
    what: "The world's answer to aggression: acts of aggression, who condemned, sanctioned, armed or pledged, and the world body's resolutions are kept from the next turn on; a save from before has none, and wars begun before it are not judged again.",
    run: (s) => s,
  },
  {
    n: 35,
    what: "The finer maps every era plays: a save of the standard map has each province shared out among its parts – owner, holder, people, occupation and resistance to every part, a front laid out again from the side holding part of it – and its chronicle, formations and protests moved to the parts. Without the map at hand it passes, and the load carries the save over once the map is there (fitToMap), so the steps after it need not wait.",
    run: (s, context) => {
      const map = (context as MigrationContext).map;
      return map ? fitToMap(s, context.scenario, map.regions) : s;
    },
  },
  {
    n: 37,
    what: "Aircraft, ships and tanks by type: each old total is split by the era's mix (the great powers' own on the start date), and the support types – transport aircraft, landing ships, infantry fighting vehicles – are added on top at the era's ratio, as a new game has them.",
    run: (s) => splitArsenals(s),
  },
  {
    n: 38,
    what: "Demography that follows the game: every country's age cohorts are opened from history as of the save's own year, with the gaps its wars left (engine/society.ts seedDemography), and age, are born and die by the game's conditions from then on. A save from before needs nothing at once – until then its pyramid is that same history – and its cohorts open from the save as it was loaded when its next turn is played, so the step waits for no map.",
    run: (s) => s,
  },
  {
    n: 39,
    what: "The space race: every country's rocket programme as history had it on the save's date, its feats and the world's firsts so far; launch sites follow their provinces, and the space programme takes its share of the research money from the next turn.",
    run: (s) => (s.space ? s : { ...s, space: startingSpace(s) }),
  },
  {
    n: 40,
    what: "Parties that live and die: every banned or underground party gets the strength of its organisation from its support, for the engine to wear down; a save from before has no ended parties and no parties the engine made.",
    run: (s) => seedPartyStrength(s),
  },
  // Steps 41 and 42 were held for the finer map and repressions, which needed none.
  {
    n: 43,
    what: "Sport: the Olympic Games and the World Cup as history had chosen them by the save's date – the last held of each kind with its champion, the hosts of the next twelve years, history's bans in force; the player's government gives sport the era's usual share of its social budget.",
    run: (s) => (s.sport ? s : { ...s, sport: startingSport(s) }),
  },
  {
    n: 45,
    what: "Decolonisation as a process: a save from before has no colonies; they are read from the map as the save stands when its next turn is played (engine/colonies.ts) – the calendar's in the historical mode, a dated independence already past its day coming in the first turns – so the step waits for no map.",
    run: (s) => s,
  },
  {
    n: 47,
    what: "Energy and the atom: every country's power plants and demand for electricity as history had them on the start date, grown into the save's own date (engine/energy.ts); every atomic programme with its stages and stockpile as of the save's date, the bombs the save already counts kept, and the player's old atomic progress carried into its programme's stages (engine/atom.ts). Needs no map: the plants lean on the land once it is there.",
    run: (s, context) => seedEnergyAndAtom(s, (context as MigrationContext).map?.byId ?? null),
  },
  // Steps 48 and 49 are held for the branches merged alongside this one.
  {
    n: 50,
    what: "People and society: the society tab's record opens with the save as it stands when its next turn is played (engine/societyRecord.ts), the classes take their moods from that turn's conditions (engine/classes.ts), and every economy's two industries stand at the usual split and structure for its era, income and system until the government or a new system moves them (engine/industry.ts); refugees leave by age and sex from that turn on. A save from before needs nothing at once, so the step waits for no map.",
    run: (s) => s,
  },
  // Step 51 is held for the rest of the war; 48 for the new dates.
  {
    n: 52,
    what: "Joint actions with allies (engine/joint.ts): a save from before has none and needs nothing – its sanctions are each government's own; in the historical mode history's joint programmes and projects under way on the save's date open with their progress on its next turn, and the rest on their days.",
    run: (s) => s,
  },
  {
    n: 53,
    what: "Civil wars under way on the date (China's of 1933 and 1950, Laos's, Cambodia's, Angola's, Afghanistan's): a save from before has them as ordinary wars; those still fought are recorded as civil wars – legitimacy, defections, recognition, volunteers, their end – and a rump smaller than the usual threshold loses only below half of what it holds on its next turn.",
    run: (s, { scenario }) => {
      const add = seedCivilWars(s, scenario.wars);
      return add.length ? { ...s, civilWars: [...(s.civilWars ?? []), ...add] } : s;
    },
  },
  {
    n: 54,
    what: "Weapons by generation (engine/forces.ts): every stock is counted by the generations in service instead of one average level – a stock at the save's level takes the era's mix, one a level behind a poor army's, one ahead of it the two generations it lies between. New ones are built as the next generation is reached and the oldest retire first. Needs no map.",
    run: (s) => countGenerations(s),
  },
  {
    n: 55,
    what: "Aid to countries at war as lines of its own (engine/aid.ts): the arms the givers of an open aggression case sent its victim become their lines, at the same share of their output; from the next turn computer governments also begin aid for allies, friends and against rivals, and the player's government by order. Needs no map.",
    run: (s) => (s.aid ? s : { ...s, aid: aidFromCases(s) }),
  },
  {
    n: 56,
    what: "The world's memory (engine/annals.ts): the game's major events – wars begun, peaces and their terms, land ceded, blocs, coups, new states, capitulations – read from the save's chronicle, so the game master builds on them from the next turn; the treaties broken before are not in the chronicle and stay out. Needs no map.",
    run: (s) => (s.annals ? s : { ...s, annals: annalsFromChronicle(s) }),
  },
  {
    n: 57,
    what: "Prisoners of war held (engine/captivity.ts): each war's soldiers taken prisoner so far are held by the enemies they fought, in proportion to their soldiers, none of them dead yet; from the next turn the captors treat them their way, exchange them and free them after a peace. Needs no map.",
    run: (s) => (s.captives ? s : { ...s, captives: captivesFromWars(s) }),
  },
  {
    n: 58,
    what: "Short dashes everywhere: a save from before the player's text took the short dash (–) keeps long ones (—) in names and words, and a party the game master then wrote with the short dash stood twice. Every long dash in the save becomes a short one. Needs no map.",
    run: (s) => shortDashes(s),
  },
  {
    n: 59,
    what: "A union that came apart under the old rules (engine/union.ts mendBrokenUnions): the provinces the old one line gave its largest nation go back to their nations' countries where the record shows nothing touched them since, and the union is no more – its army to its republics by their people, the bomb, the rockets and the seats abroad to the successor, a player in it on in the successor. Needs the map: the nations are the map's.",
    map: true,
    run: (s, { map }) => mendBrokenUnions(s, map.byId),
  },
  {
    n: 60,
    what: "A union whose republics took all its land while its army held others' provinces (engine/union.ts mendBrokenUnions): the end passed only for a union that neither owned nor held a province, so the Soviet Union of a force campaign lived on with no land, the player, the army, the bomb and its wars. It ends now: its wars with its own nations end and their land goes back to them, the rest pass to the successor with what it holds, the army to its republics by their people, a player in it on in the successor. Needs the map.",
    map: true,
    run: (s, { map }) => mendBrokenUnions(s, map.byId),
  },
  {
    n: 61,
    what: "A party the save holds twice under one name (mergeDoubledParties): a save from before the short dashes, played on, held «X — Y» with its seats and «X – Y» the game master wrote since without them, and step 58 gave both one name. They are one party again: the one with seats keeps its id, seats and status, takes the other's support, and the record's mentions of the other point to it. Needs no map.",
    run: (s) => mergeDoubledParties(s),
  },
  {
    n: 62,
    what: "What saves of the 1.0.9 beta lost each time they were loaded, as far as the date's own data holds it (refillStripped): the regime a start sanction answers – the American embargoes on Cuba, North Korea, Iran, Myanmar and Sudan faded with nothing left of their cause – and the enemies a plan of history's was made amid – Germany's of May 1940. The newspapers of turns saved after a load are gone. Needs no map.",
    run: (s) => refillStripped(s),
  },
  {
    n: 63,
    what: "Land left with a side that had left its war (returnStuckLand): until 1.0.10 an enemy the player dictated a peace to kept the provinces it held of the player's side, with no war left to win them back in. Where the record shows such a peace and nothing has touched the province since, it goes back to its owner, with its output and taxes. Land the player itself kept after a surrender stays with it. Needs the map: the output is the map's.",
    map: true,
    run: (s, { scenario, map }) => returnStuckLand(s, scenario, map.byId),
  },
];

/**
 * The provinces a dictated peace left with the beaten side, given back (step 63; WAR-1 of docs/audits/2026-12-21-full.md): the
 * player's own, and those of whoever else fought in that war. Land held with no war between holder and owner is mostly lawful –
 * a date's occupation, a war frozen on its line, an armistice, a hand-over –, so only that one end of a war is undone, which
 * now gives the land back itself (warEnd.ts partLand): the player's `terms` for a country that left the war by them. A later
 * war of the two that ended with both in it settled the land its own way.
 *
 * Nothing is taken from the player (PM, 22 December 2026): the foreign land a player kept after its own surrender, which that
 * peace gives back now too, stays with it. A game that opens smaller than it was left is worse than an old mistake.
 *
 * What the peace of today does with the land goes with it: its output and taxes move (economy.ts followLand, which only ever
 * sees a turn's own changes), an armistice of a holder that is out of the war is settled, and a beaten country left with no land
 * and no war is no more (warEnd.ts applyPeaceTerms).
 */
function returnStuckLand(state: GameState, scenario: Scenario, map: Record<string, MapRegion>): GameState {
  const me = state.player;
  const chronicle = state.chronicle ?? [];
  const fought = new Map<string, Set<string>>();
  const join = (war: string, tags: readonly string[]) => fought.set(war, new Set([...(fought.get(war) ?? []), ...tags]));
  for (const w of [...scenario.wars, ...state.wars]) join(w.id, [...w.attackers, ...w.defenders]);
  /** The countries the player has dictated a peace to, by whose land each was left holding, and the entry that says so. */
  const left = new Map<string, Map<string, number>>();
  /** The last entry that changed a province. */
  const touched = new Map<string, number>();
  chronicle.forEach((entry, at) => {
    for (const id of Object.keys(entry.borders ?? {})) touched.set(id, at);
    for (const c of entry.applied) {
      if ("region" in c && typeof c.region === "string") touched.set(c.region, at);
      if (c.kind === "war" && c.sides) join(c.war, c.sides);
      if (c.kind === "enter") join(c.war, [c.country]);
      if (c.kind === "terms" && c.by === me) {
        const of = left.get(c.with) ?? new Map<string, number>();
        for (const t of [me, ...(fought.get(c.war) ?? [])]) if (t !== c.with) of.set(t, at);
        left.set(c.with, of);
      }
      if (c.kind === "peace") {
        const sides = c.sides ?? [...(fought.get(c.war) ?? [])];
        for (const holder of sides) for (const owner of sides) left.get(holder)?.delete(owner);
      }
    }
  });
  const lawful = (id: string, holder: string, owner: string) =>
    atWarNow(state, holder, owner) ||
    (owner !== me && scenario.provinceControllers?.[id] === holder) ||
    // An armistice holds the land only while the side it was made with still fights that war: northern France, and Germany in it.
    state.wars.some((w) => w.armistices?.some((a) => a.land.includes(id) && acrossArmistice(a, { owner, controller: holder }) && inWar(w, a.tag === holder ? owner : holder))) ||
    (state.handovers ?? []).some((h) => h.by === holder && h.to === owner) ||
    (state.movements ?? []).some((m) => !m.end && m.tag === holder && m.of === owner) ||
    state.countries[holder]?.client?.patron === owner ||
    state.countries[owner]?.client?.patron === holder;
  const regions = { ...state.regions };
  const freed = new Set<string>();
  for (const [id, r] of Object.entries(regions)) {
    if (r.controller === r.owner || r.controller === me || r.contested) continue;
    const at = left.get(r.controller)?.get(r.owner);
    const owner = state.countries[r.owner];
    if (at === undefined || (touched.get(id) ?? -1) > at || !owner || owner.dormant || lawful(id, r.controller, r.owner)) continue;
    regions[id] = { ...r, controller: r.owner };
    delete regions[id].behind;
    freed.add(r.controller);
  }
  if (!freed.size) return state;
  const economies = Object.fromEntries(Object.entries(state.countries).flatMap(([tag, c]) => (c.economy ? [[tag, { ...c.economy, budget: { ...c.economy.budget } }] as const] : [])));
  const next: GameState = { ...state, regions };
  followLand(state.regions, regions, map, state.scenarioId, economies, (tag) => Boolean(economies[tag]), { before: budgetColonies(state, map), after: budgetColonies(next, map) });
  next.countries = Object.fromEntries(Object.entries(state.countries).map(([tag, c]) => [tag, economies[tag] ? { ...c, economy: economies[tag] } : c]));
  next.wars = state.wars.map((w) => {
    if (!w.armistices) return w;
    const armistices = w.armistices.flatMap((a) => {
      const rest = { ...a, with: a.with.filter((t) => !freed.has(t) || inWar(w, t)) };
      const land = a.land.filter((id) => regions[id] && acrossArmistice(rest, regions[id]));
      return rest.with.length && land.length ? [{ ...rest, land }] : [];
    });
    const war: War = { ...w, armistices };
    if (!armistices.length) delete war.armistices;
    return war;
  });
  const holders = holdingLand(next);
  const gone = [...freed].filter((t) => next.countries[t] && !next.countries[t].dormant && !next.countries[t].client && !holders.has(t) && !next.wars.some((w) => inWar(w, t)));
  if (!gone.length) return next;
  // The state's own objects stay as they were: the ending of a country writes in place.
  const ended = structuredClone(next);
  for (const t of gone) dissolve(ended, t, { turn: state.turn, to: state.date }, []);
  return ended;
}

/** Keys under which a save names a party by its id: a person's party, a motion's, a speaker's, a vote's, a protest's leader, a movement's allies. */
const PARTY_REFS = new Set(["party", "by", "allies"]);

/** A party's standing, the highest first: of two twins made one, the one in power keeps it. */
const PARTY_RANK: readonly Party["status"][] = ["ruling", "coalition", "opposition", "underground", "banned"];

/** The player's own looks for parties, kept by party id. */
const PARTY_LOOKS = ["partyEmblems", "partyImages", "partyColours"] as const;

/**
 * A party the save holds twice under one name made one again (step 61; the PM's review S1): the one with seats – the
 * parliament's – keeps its id and seats, takes the higher status of the two (a ruling twin without seats keeps the party in
 * power) and the other's support, so the shares still add up; the record's mentions of the other (a person's party, a
 * motion, a speech, a vote, a protest's leader, a movement's allies, the parties a rising outlawed) point to it, and so do
 * the emblem, picture and colour the player chose for it where the one kept has none of its own (the PM's P3 on S1).
 */
export function mergeDoubledParties(state: GameState): GameState {
  const parties = state.politics?.parties;
  if (!parties?.length) return state;
  const at = new Map<string, number>();
  const into = new Map<string, string>();
  const out: Party[] = [];
  for (const p of parties) {
    const key = partyKey(p.name);
    const i = at.get(key);
    if (i === undefined) {
      at.set(key, out.length);
      out.push(p);
      continue;
    }
    const had = out[i];
    const [main, other] = (p.seats ?? 0) > (had.seats ?? 0) ? [p, had] : [had, p];
    const seats = (main.seats ?? 0) + (other.seats ?? 0);
    const status = PARTY_RANK[Math.min(PARTY_RANK.indexOf(main.status), PARTY_RANK.indexOf(other.status))] ?? main.status;
    out[i] = { ...main, status, support: Math.round((main.support + other.support) * 100) / 100, ...(seats ? { seats } : {}) };
    into.set(other.id, main.id);
  }
  if (!into.size) return state;
  const looks: Partial<Pick<GameState, (typeof PARTY_LOOKS)[number]>> = {};
  for (const field of PARTY_LOOKS) {
    const had = state[field];
    if (!had) continue;
    const kept: Record<string, string> = {};
    for (const [id, look] of Object.entries(had)) if (!into.has(id)) kept[id] = look;
    for (const [id, look] of Object.entries(had)) {
      const to = into.get(id);
      if (to && kept[to] === undefined) kept[to] = look;
    }
    (looks as Record<string, Record<string, string>>)[field] = kept;
  }
  const walk = (x: unknown, key?: string, parent?: string): unknown => {
    if (typeof x === "string") return (key && PARTY_REFS.has(key)) || (key === "id" && parent === "outlawed") ? (into.get(x) ?? x) : x;
    if (Array.isArray(x)) {
      const list = x.map((v) => walk(v, key, key));
      return key === "allies" ? [...new Set(list)] : list;
    }
    if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, walk(v, k, key)]));
    return x;
  };
  const merged = walk({ ...state, ...looks, politics: { ...state.politics!, parties: [] } }) as GameState;
  return { ...merged, politics: { ...merged.politics!, parties: out } };
}

/**
 * The fields a load dropped before the save's shape had them (step 62; engine/schema.ts EveryKeySaved), put back from the
 * date's data: `answers` of a start sanction left empty, by its sender, target and day, and `amid` of a seeded plan. A
 * sanction whose regime has fallen since is gone already (engine/aggression.ts lapseSanctions reads an empty cause too).
 */
export function refillStripped(state: GameState): GameState {
  const sanctions = state.sanctions?.map((s) => {
    if (!s.answers || Object.keys(s.answers).length) return s;
    const row = START_SANCTIONS.find((r) => r.answers?.regime && r.against === s.against && r.since === s.since && r.by.includes(s.by));
    return row ? { ...s, answers: { ...row.answers } } : s;
  });
  const { live, dated, follow } = intentionsOf(state.scenarioId, state.variant);
  const amid = new Map<string, string[]>([...live, ...dated, ...(follow ?? [])].flatMap((seed) => (seed.amid ? [[`seed-${seed.id}`, seed.amid] as const] : [])));
  const plans = state.plans?.map((p) => (!p.amid && amid.has(p.id) ? { ...p, amid: [...amid.get(p.id)!] } : p));
  return { ...state, ...(sanctions ? { sanctions } : {}), ...(plans ? { plans } : {}) };
}

/** Every long dash in a save made a short one (step 58): names, leader lines, the record's words. */
function shortDashes(state: GameState): GameState {
  const text = JSON.stringify(state);
  return text.includes("\u2014") ? (JSON.parse(text.replaceAll("\u2014", "\u2013")) as GameState) : state;
}

/** Every weapons stock of a save from before by its generations (step 54), read from its average level. */
function countGenerations(state: GameState): GameState {
  const year = yearOf(state.date);
  const countries = Object.fromEntries(
    Object.entries(state.countries).map(([tag, c]) => {
      if (!c.arsenal || Object.values(c.arsenal.stock).every((s) => !s || s.gens)) return [tag, c];
      const stock = Object.fromEntries(
        (Object.entries(c.arsenal.stock) as [WeaponKind, ArmsStock][]).map(([kind, s]) => {
          if (!s || s.gens || !s.n) return [kind, s];
          const { n, types } = s;
          return [kind, withGens({ n, ...(types ? { types } : {}) }, gensFromLevel(kind, s.level, year))];
        }),
      ) as Arsenal["stock"];
      return [tag, { ...c, arsenal: { ...c.arsenal, stock } }];
    }),
  );
  return { ...state, countries };
}

/** Power plants and atomic programmes for a save from before them (step 47). */
export function seedEnergyAndAtom(state: GameState, map: Record<string, MapRegion> | null): GameState {
  const energy = state.energy ?? startingEnergy(state, map, map ? nationalAccounts(state, map) : null);
  if (state.atom) return { ...state, energy };
  const atom = startingAtom(state);
  // The player's progress from before: research's share of the way to the bomb, as the stages' work.
  const progress = state.research?.bomb;
  const mine = atom.programmes[state.player];
  if (progress && mine && !state.countries[state.player]?.arsenal?.nuclear) {
    let left = progress * TO_BOMB_WORK;
    for (const s of ["reactor", "material", "device", "test"] as const) {
      if (mine.done.some((d) => d.id === s)) {
        left -= STAGE_WORK[s];
        continue;
      }
      if (left <= 0) break;
      const w = Math.min(STAGE_WORK[s], left);
      if (w >= STAGE_WORK[s] && s !== "test") mine.done.push({ id: s, date: state.date });
      else mine.work[s] = Math.round(w * 1000) / 1000;
      left -= w;
      if (w < STAGE_WORK[s]) break;
    }
  }
  const research = state.research ? { ...state.research } : undefined;
  if (research) delete research.bomb;
  return { ...state, energy, atom, ...(research ? { research } : {}) };
}

/** The work up to a first test, years at history's pace. */
const TO_BOMB_WORK = STAGE_WORK.reactor + STAGE_WORK.material + STAGE_WORK.device + STAGE_WORK.test;

/**
 * A save carried over to the map it is played on (engine/refine.ts): step 35,
 * and on every load where the map's provinces are not the save's, since a
 * save could pass step 35 unchanged while the finer maps were a prototype
 * behind a flag.
 */
export function fitToMap(state: GameState, scenario: Scenario, map: readonly MapRegion[]): GameState {
  // A province the save lacks (one a rebuild cut out, as the Golan) starts as its date has it, holder and all.
  return refineSave(state, map, (r) => {
    const owner = startingOwner(scenario, r);
    return { owner, controller: scenario.provinceControllers?.[r.id] ?? owner };
  });
}

/** War plans on the crisis ladder (step 25): the old decision before preparation is the new escalation. */
function crisisLadder(state: GameState): GameState {
  if (!state.plans?.some((p) => p.kind === "war" && p.stage === "decision" && !p.end)) return state;
  return { ...state, plans: state.plans.map((p) => (p.kind === "war" && p.stage === "decision" && !p.end ? { ...p, stage: "tension" as const } : p)) };
}

/** A movement in exile from before hosts (step 27): sheltered by whoever would take it in now (engine/exile.ts). */
function hostExiles(state: GameState): GameState {
  const m = state.role?.movement;
  if (state.role?.kind !== "opposition" || !m || m.kind !== "exile" || m.host) return state;
  const host = chooseHost(state);
  return host ? { ...state, role: { ...state.role, movement: { ...m, host } } } : state;
}

/** A save without what industry was told to build first (step 23): in any country's arsenal, or proposed in the general staff's conversation. */
function dropArmsFocus(state: GameState): GameState {
  const countries = Object.fromEntries(
    Object.entries(state.countries).map(([tag, c]) => {
      if (!c.arsenal || !("focus" in c.arsenal)) return [tag, c];
      const arsenal: Arsenal & { focus?: unknown } = { ...c.arsenal };
      delete arsenal.focus;
      return [tag, { ...c, arsenal }];
    }),
  );
  const thread = state.advice?.military;
  const military = thread?.map((m) => {
    if (!m.proposal || !("focus" in m.proposal)) return m;
    const proposal: AdviceProposal & { focus?: unknown } = { ...m.proposal };
    delete proposal.focus;
    const message: AdviceMessage = { ...m, proposal };
    if (!Object.keys(proposal).length) delete message.proposal;
    return message;
  });
  return { ...state, countries, ...(thread ? { advice: { ...state.advice, military } } : {}) };
}

/** The number of the last step: what a new game starts at. */
export const SAVE_MIGRATION = MIGRATIONS[MIGRATIONS.length - 1].n;

/** How far a save that has been through step `from` gets before the map has loaded: to the step before the first after it that needs the map. */
export const migrationWithoutMap = (from: number): number => {
  const waits = MIGRATIONS.findIndex((s) => s.n > from && s.map);
  return waits < 0 ? SAVE_MIGRATION : Math.max(from, MIGRATIONS[waits - 1]?.n ?? 0);
};

/** The steps a save has not been through, run in order as far as they can go: up to the first that needs a map it does not have. */
export function migrateSave(state: GameState, context: MigrationContext): GameState {
  let next = state;
  for (const step of MIGRATIONS) {
    if ((next.migration ?? 0) >= step.n) continue;
    if (!context.map && step.map) break;
    next = { ...step.run(next, context as Required<MigrationContext>), migration: step.n };
  }
  return next;
}

/** Whether a save has been through every step. */
export function isMigrated(state: Pick<GameState, "migration">): boolean {
  return (state.migration ?? 0) >= SAVE_MIGRATION;
}

/**
 * What the game ships as data, picked up on every load rather than once: the
 * palette (a colour the player chose stays), the world bodies, the terms of
 * treaties and the treaties added to a scenario since the save was made, the
 * politics of any country that has none, and a foreign course for any country
 * that matters and has none.
 */
export function refreshSave(state: GameState, scenario: Scenario): GameState {
  const seeds = scenario.alliances;
  // Politics abroad, the ministers' interests and the courses of the countries that matter fill in on every load as well as by steps 7, 9 and 10: a save an older build wrote back has lost them.
  // Leader lines are read into people on every load too (step 13), so a portrait added later reaches an old save.
  // An economy edited outside the game is brought back within what any country could have by this date (engine/economy.ts).
  const years = (Date.parse(state.date) - Date.parse(scenario.startDate)) / (365.25 * 86_400_000);
  // How the country votes, for a save from before the game kept it, and a parliament the game master named without its members seated
  // (engine/parliament.ts): in such a house every vote was all abstentions.
  const seated = settleElectoral(state);
  // And the strategies of the countries that matter, for a save from before them (engine/strategy.ts): measured on the first turn.
  // Last, history's plans the save's turn length reaches (engine/intentions.ts planAhead): a historical game saved at a long
  // turn by a build that seeded them only at a turn's end has them for the coming turn, on their days.
  return planAhead(seedTechnology(seedStrategies(boundEconomies(withPeople(seedIntentions(seedInterests(seedDomestic(fillTreaties(ensureWorldBodies(recolor(seated), seeds), seeds), scenario)), scenario)), years))));
}
