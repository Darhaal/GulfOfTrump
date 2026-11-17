import { chooseHost } from "./exile";
import { regimeAtStart, seedDomestic } from "./abroad";
import { withRulers } from "./people";
import { seedIntentions } from "./intentions";
import { seedArsenals } from "./arsenal";
import { seedCivilWars } from "./civilWar";
import { nationalAccounts, seedEconomies } from "./economy";
import { startingAtom } from "./atom";
import { startingEnergy } from "./energy";
import { SAVE_MIGRATION } from "./migrations";
import { startingPolitics } from "./politics";
import { startingResearch } from "./research";
import { startingSpace } from "./space";
import { startingSport } from "./sport";
import { type OppositionStart, startingRole } from "./role";
import { startingFigure } from "./figures";
import { seedStrategies } from "./strategy";
import { seedTechnology } from "./technology";
import { seedSociety } from "./society";
import { tr } from "./text";
import type { CommandScope, CountryState, GameMode, GameState, Gender, Locale, MapRegion, RoleKind, Scenario } from "./types";
import { newGameId } from "./gameId";
import { startingWorld } from "./world";

export { newGameId };
// The start's world without the game: in engine/world.ts, light enough for a date's page before a game is started.
export { peopleScale, regionsByOwner, startingWorld } from "./world";

/** What the player chooses for a new game besides the country. */
export interface GameOptions {
  /** Fog of war (engine/fog.ts): always on in a new game; off only where a caller asks, as tests do. */
  fog?: boolean;
  /** Historical or free history (engine/intentions.ts); the country picker starts on historical (GAME_MODES[0]), and a game made without a choice is free. */
  mode?: GameMode;
  /**
   * Who the player is (engine/role.ts): the country's leader unless the player picks its opposition, with the names they gave or a paragraph on who they are,
   * or a minister of a ministry (`post`) or a general (`scope`, `front`), a person of the date by id (`personId`) or one of their own (engine/figures.ts).
   */
  role?: { kind: RoleKind; person?: string; personId?: string; gender?: Gender; movement?: string; about?: string; post?: string; scope?: CommandScope; front?: string; as?: OppositionStart };
}

export function createGame(scenario: Scenario, mapRegions: MapRegion[], player: string, now = new Date(), locale: Locale = "en", options: GameOptions = {}): GameState {
  const { regions, countries } = startingWorld(scenario, mapRegions);
  if (!countries[player]) throw new Error(`Unknown country: ${player}`);
  const known = (tags: string[]) => tags.filter((t) => countries[t]);
  const stamp = now.toISOString();
  const byId = Object.fromEntries(mapRegions.map((r) => [r.id, r]));
  const id = newGameId();
  const wars = scenario.wars.map((w) => ({ id: w.id, name: w.name, attackers: known(w.attackers), defenders: known(w.defenders), since: w.since }));
  const role =
    options.role?.kind === "minister" || options.role?.kind === "general"
      ? startingFigure(regimeAtStart(scenario.id, player), scenario.startDate, { ...options.role, kind: options.role.kind })
      : startingRole(regimeAtStart(scenario.id, player), scenario.startDate, options.role);
  // The civil wars under way on the date are recorded as civil wars from the first day (engine/civilWar.ts).
  const civilWars = seedCivilWars({ wars, countries, player, date: scenario.startDate, role }, scenario.wars);
  const game = seedEconomies({
    schema: 2,
    // A new game is in today's shape: no migration is for it.
    migration: SAVE_MIGRATION,
    id,
    seed: id,
    createdAt: stamp,
    updatedAt: stamp,
    scenarioId: scenario.id,
    // The start chosen on the date's card: the scenario comes laid out for it (getScenario).
    ...(scenario.variant ? { variant: scenario.variant } : {}),
    player,
    date: scenario.startDate,
    ...(scenario.startHour ? { hour: scenario.startHour } : {}),
    turn: 1,
    step: scenario.defaultStep,
    countries,
    regions,
    wars,
    ...(civilWars.length ? { civilWars } : {}),
    alliances: scenario.alliances.map(({ allExcept, ...a }) => ({ ...a, members: allExcept ? worldBody(countries, allExcept) : known(a.members) })),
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
  const seeded = seedIntentions(seedDomestic(game, scenario), scenario, { map: byId, mode: options.mode ?? "free" });
  // The player's society on the start date: the base of its trend arrows (engine/society.ts).
  // And every country's rocket programme as history had it on the start date (engine/space.ts), and the Games of the coming years (engine/sport.ts).
  // And every country's power plants and atomic programme as history had them (engine/energy.ts, engine/atom.ts).
  const armed = seedArsenals({ ...seeded, research: startingResearch(seeded), space: startingSpace(seeded), sport: startingSport(seeded) }, byId);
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
