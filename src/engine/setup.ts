import { seedGarrisons } from "./garrisons";
import { chooseHost } from "./exile";
import { regimeAtStart, seedDomestic } from "./abroad";
import { withRulers } from "./people";
import { seedIntentions } from "./intentions";
import { openStartCases } from "./aggression";
import { seedArsenals } from "./arsenal";
import { seedCommand } from "./command";
import { seedCivilWars } from "./civilWar";
import { nationalAccounts, seedEconomies } from "./economy";
import { startingAtom } from "./atom";
import { startingEnergy } from "./energy";
import { SAVE_MIGRATION } from "./migrations";
import { startingPolitics } from "./politics";
import { startingResearch } from "./research";
import { seedEffort } from "./researchEffort";
import { startingSpace } from "./space";
import { startingSport } from "./sport";
import { type OppositionStart, startingRole } from "./role";
import { startingFigure } from "./figures";
import { seedStrategies } from "./strategy";
import { seedTechnology } from "./technology";
import { seedSociety } from "./society";
import { tr } from "./text";
import type { CommandScope, CountryState, GameMode, GameState, Gender, Locale, MapRegion, RoleKind, Scenario, TimeStep, War, WarGoal } from "./types";
import { newGameId } from "./gameId";
import { DEFAULT_HELD } from "./held";
import { goalHeld } from "./warGoal";
import { startingWorld } from "./world";
import { startSanctions } from "./scenarios/sanctions";

export { newGameId };
// The start's world without the game: in engine/world.ts, light enough for a date's page before a game is started.
export { peopleScale, regionsByOwner, startingWorld } from "./world";

/** What the player chooses for a new game besides the country. */
export interface GameOptions {
  /** Fog of war (engine/fog.ts): always on in a new game; off only where a caller asks, as tests do. */
  fog?: boolean;
  /** The game's id, which is also the seed of its dice: a new one unless a caller gives it, as tests do to play the same game each run. */
  id?: string;
  /** The length its first turn is set to; the scenario's own (Scenario.defaultStep) without one. A player's game gets a week at most (engine/calendar.ts firstStep). */
  step?: TimeStep;
  /** Historical or free history (engine/intentions.ts); the country picker starts on historical (GAME_MODES[0]), and a game made without a choice is free. */
  mode?: GameMode;
  /**
   * Who the player is (engine/role.ts): the country's leader unless the player picks its opposition, with the names they gave or a paragraph on who they are,
   * or a minister of a ministry (`post`) or a general (`scope`, `front`), a person of the date by id (`personId`) or one of their own (engine/figures.ts).
   */
  role?: { kind: RoleKind; person?: string; personId?: string; gender?: Gender; movement?: string; about?: string; post?: string; scope?: CommandScope; front?: string; as?: OppositionStart };
}

/**
 * A war's historical goal with what its keeping members hold of the enemy's land on the first day (WarSeed.keepsHistory):
 * each province it controls, less the share an enemy contests, or the share it contests itself – on top of what its own
 * goal names, where it names one (Russia's Crimea beside Kyiv and the Donbas in 2022), the more of the two.
 */
function keptOf(w: Scenario["wars"][number], regions: GameState["regions"], goal: WarGoal | undefined): WarGoal | undefined {
  if (!w.keepsHistory?.length) return goal;
  const out: WarGoal = { ...goal };
  for (const tag of w.keepsHistory) {
    const enemy = w.attackers.includes(tag) ? w.defenders : w.attackers;
    const kept: Record<string, number> = {};
    for (const [id, r] of Object.entries(regions)) {
      if (!enemy.includes(r.owner)) continue;
      const share = r.controller === tag ? (r.contested !== undefined && r.contested !== tag ? 100 - (r.held ?? DEFAULT_HELD) : 100) : r.contested === tag ? (r.held ?? DEFAULT_HELD) : 0;
      if (share > 0) kept[id] = share;
    }
    const named = goal?.[tag];
    out[tag] = named ? { ...named, ...Object.fromEntries(Object.entries(kept).map(([id, n]) => [id, Math.max(n, named[id] ?? 0)])) } : kept;
  }
  return out;
}

/** A war's goal for the countries on the map (War.goal). */
function goalOf(goal: WarGoal | undefined, countries: Record<string, unknown>): { goal?: WarGoal } {
  return goal ? { goal: Object.fromEntries(Object.entries(goal).filter(([tag]) => countries[tag]).map(([tag, g]) => [tag, { ...g }])) } : {};
}

export function createGame(scenario: Scenario, mapRegions: MapRegion[], player: string, now = new Date(), locale: Locale = "en", options: GameOptions = {}): GameState {
  const { regions, countries } = startingWorld(scenario, mapRegions);
  if (!countries[player]) throw new Error(`Unknown country: ${player}`);
  const known = (tags: string[]) => tags.filter((t) => countries[t]);
  const stamp = now.toISOString();
  const byId = Object.fromEntries(mapRegions.map((r) => [r.id, r]));
  const id = options.id ?? newGameId();
  // A war frozen on the date keeps its ceasefire: its front stands from the first turn.
  const wars: War[] = scenario.wars.map((w) => ({
    id: w.id,
    name: w.name,
    attackers: known(w.attackers),
    defenders: known(w.defenders),
    since: w.since,
    // Its truce counted from the start: the game's first sight of it (War.truce.since). One history agreed after the start
    // is not in force yet: the historical mode lays it on its day (engine/foreign.ts historyTruces).
    ...(w.truce && !(w.truce.from && w.truce.from > scenario.startDate) ? { truce: { until: w.truce.until, ...(w.truce.terms ? { terms: w.truce.terms } : {}), since: scenario.startDate } } : {}),
    ...goalOf(options.mode === "historical" ? keptOf(w, regions, w.goalHistory ?? w.goal) : w.goal, countries),
  }));
  // The sides that hold all their goal names on the first day: the war's cause, not its result (War.heldAtStart).
  for (const w of wars) {
    if (!w.goal) continue;
    const held = (["attackers", "defenders"] as const).filter((k) => w[k].length && goalHeld({ regions, date: scenario.startDate }, w, w[k]));
    if (held.length) w.heldAtStart = [...held];
  }
  const role =
    options.role?.kind === "minister" || options.role?.kind === "general"
      ? startingFigure(regimeAtStart(scenario.id, player), scenario.startDate, { ...options.role, kind: options.role.kind })
      : startingRole(regimeAtStart(scenario.id, player), scenario.startDate, options.role);
  // Foreign forces on a government's land with its consent on the date (engine/garrisons.ts).
  const garrisons = seedGarrisons(scenario.garrisons, scenario.startDate, countries);
  // The civil wars under way on the date are recorded as civil wars from the first day (engine/civilWar.ts).
  const civilWars = seedCivilWars({ wars, countries, player, date: scenario.startDate, role }, scenario.wars);
  // Sanctions in force on the start date: facts of the world before it, the same in both modes (scenarios/sanctions.ts).
  const sanctions = startSanctions(scenario.startDate, (tag) => Boolean(countries[tag]));
  const game = seedEconomies({
    schema: 2,
    // A new game is in today's shape: no migration is for it.
    migration: SAVE_MIGRATION,
    id,
    seed: id,
    createdAt: stamp,
    updatedAt: stamp,
    // The language its start is written in (engine/givenNames.ts).
    lang: locale,
    scenarioId: scenario.id,
    // The start chosen on the date's card: the scenario comes laid out for it (getScenario).
    ...(scenario.variant ? { variant: scenario.variant } : {}),
    player,
    date: scenario.startDate,
    ...(scenario.startHour ? { hour: scenario.startHour } : {}),
    turn: 1,
    step: options.step ?? scenario.defaultStep,
    countries,
    regions,
    wars,
    ...(sanctions.length ? { sanctions } : {}),
    ...(garrisons.length ? { garrisons } : {}),
    ...(civilWars.length ? { civilWars } : {}),
    // A bloc history founded after the start date waits for its day (engine/foreign.ts historyTreaties); its later members are its own data.
    alliances: scenario.alliances
      .filter((a) => a.since <= scenario.startDate)
      .map(({ allExcept, ...a }) => {
        const bloc = { ...a, members: allExcept ? worldBody(countries, allExcept) : known(a.members) };
        delete bloc.joined;
        return bloc;
      }),
    chronicle: [],
    diplomacy: {},
    draft: [],
    fog: options.fog ?? true,
    role,
    politics: { ...startingPolitics(scenario.countries[player]?.stats?.stability), ...(scenario.loyalty?.[player] ? { loyalty: scenario.loyalty[player] } : {}) },
    ...(scenario.protests?.length
      ? {
          protests: scenario.protests.map((p, i) => ({
            id: `protest-0-${i + 1}`,
            title: tr(p.title, locale),
            stage: p.stage,
            size: p.size,
            where: p.where.filter((id) => regions[id]),
            demands: tr(p.demands, locale),
            ...(p.by ? { by: tr(p.by, locale) } : {}),
            since: scenario.startDate,
            ...(p.country && p.country !== player ? { country: p.country } : {}),
            ...(p.support !== undefined ? { support: p.support } : {}),
            ...(p.organisation !== undefined ? { organisation: p.organisation } : {}),
            ...(p.backer ? { backer: p.backer } : {}),
            ...(p.killed ? { killed: p.killed } : {}),
          })),
        }
      : {}),
  } satisfies GameState, byId);
  // Every other country's politics in brief (engine/abroad.ts), the courses and plans of those that matter (engine/intentions.ts),
  // every country's weapons and the player's research (arsenal.ts, research.ts), and the people each leader line names (people.ts).
  // And the aggression cases of the wars it starts in, judged once the courses look at the world (engine/aggression.ts).
  const seeded = openStartCases(seedIntentions(seedDomestic(game, scenario), scenario, { map: byId, mode: options.mode ?? "free" }), byId);
  // The player's society on the start date: the base of its trend arrows (engine/society.ts).
  // And every country's rocket programme as history had it on the start date (engine/space.ts), and the Games of the coming years (engine/sport.ts).
  // And every country's power plants and atomic programme as history had them (engine/energy.ts, engine/atom.ts).
  // And every country's research effort against its era's usual, from its read figure or its income (engine/researchEffort.ts).
  // And each army's command and doctrine, from the sources or its state (engine/command.ts).
  const armed = seedCommand(seedArsenals({ ...seedEffort(seeded, byId), research: startingResearch(seeded), space: startingSpace(seeded), sport: startingSport(seeded) }, byId), byId);
  const powered = { ...armed, energy: startingEnergy(armed, byId, nationalAccounts(armed, byId)), atom: startingAtom(armed) };
  // And what each of the countries that matter is after for decades (engine/strategy.ts): read once the fleets and the
  // atomic programmes are in place, which a project's stage is measured by.
  // And the effort each of those countries' knowledge is measured against (engine/technology.ts).
  const started = seedSociety(withRulers(seedTechnology(seedStrategies(powered, byId))), byId);
  // An émigré starts abroad, sheltered by the government that would take them in; with none, the first turn looks again (engine/role.ts).
  const m = started.role?.movement;
  if (m?.kind === "exile" && !m.host) {
    const host = chooseHost(started);
    if (host) started.role = { ...started.role!, movement: { ...m, host } };
  }
  return started;
}

/** The members of a world body: every country in the game but those left out (the scenario lists them, republics without a seat among them). */
export function worldBody(countries: Record<string, CountryState>, except: string[]): string[] {
  return Object.keys(countries).filter((tag) => !except.includes(tag));
}
