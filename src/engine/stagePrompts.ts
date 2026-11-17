import { describeFates } from "./fates";
import { presidentialNote } from "./presidency";
import { describeAbroad, playerPauseNote } from "./abroad";
import { describeAnnals } from "./annals";
import { describeCaptivity } from "./captivity";
import { describeExodus } from "./exodus";
import { describeGenerations } from "./generations";
import { describeColonies, playerColonies } from "./colonies";
import { describeUnions, playerRepublic, playerUnion } from "./republics";
import { asksForActs } from "./acts";
import { ARMS_KIND_WORDS, describeArms } from "./arsenal";
import { describeIntrigues } from "./deputies";
import { describeEnvoys } from "./envoys";
import { describeFog } from "./fog";
import { describeIntentions } from "./intentions";
import { describeJoint } from "./joint";
import { describeCabinet } from "./intrigue";
import { describeFormations } from "./formations";
import { describeMinisters } from "./ministers";
import { describeRepressions } from "./repressions";
import { peopleIn } from "./population";
import {
  alliancesPart,
  borderingPart,
  countriesPart,
  crisesPart,
  describeDiplomacy,
  describeDirectives,
  describeHistory,
  describeOrders,
  domesticPart,
  economyPart,
  joinRules,
  LANGUAGE,
  meetingsPart,
  occupiedPart,
  OPPOSITION_ROLE,
  periodLine,
  playerFronts,
  playerInCrisis,
  playerPart,
  proposalsPart,
  provincesPart,
  shapeOf,
  summitsPart,
  turnRules,
  turnShape,
  warsPart,
  worldContext,
  type TurnRule,
  type WorldContext,
} from "./prompts";
import { describePartyLife } from "./partyLife";
import { CABINET_PLOT, describePolitics } from "./politics";
import { describeResearch } from "./research";
import { describeTechnology } from "./technology";
import { describeAtom } from "./atom";
import { describeStrategies } from "./strategy";
import { describeWithdrawals } from "./withdrawal";
import { describeNuclear } from "./nuclear";
import { castFate, describePerson, needsFigure } from "./fate";
import { FIGURE_ROLE, governs } from "./figures";
import { describeClients } from "./provisional";
import { regimeNote, roleOf } from "./role";
import { castSport, describeSport, sportNews } from "./sport";
import { describeSettlement, dictable } from "./warEnd";
import { scenarioOf } from "./scenarios";
import type { StoryCarry, TurnStage } from "./stages";
import { en } from "./text";
import { FALL_PLOT, FALL_UNREST, fallLine, LOYAL } from "./unrest";
import type { GameMode, GameState, Locale, MapIndex, RoleKind } from "./types";

/**
 * The instructions and the user message of each stage of a turn
 * (engine/stages.ts). The story stage judges the orders and tells the period
 * from the player's country, its wars, neighbours and partners; the world and
 * home stages carry that story out, each with only the sections it needs.
 * Every rule of the whole turn goes to the stage whose fields it governs
 * (engine/prompts.ts keeps them), and a rule about something the state does
 * not have — no bills, no deals, no act asked for — is left out.
 */

/** What the state and the orders hold, for the rules a stage needs. */
export interface TurnNeeds {
  acts: boolean;
  bills: boolean;
  deals: boolean;
  proposals: boolean;
  blocs: boolean;
  wars: boolean;
  atWar: boolean;
  exile: boolean;
  parliament: boolean;
  crisis: boolean;
  /** Unrest high enough, or protests under way, for the street's full rule. */
  street: boolean;
  /** The player's politics and government are described: their rules apply. */
  politics: boolean;
  officials: boolean;
  /** Little enough land that the turn may leave the government in exile. */
  exposed: boolean;
  /** The answer says what became of the player's person: a minister or a general, or someone falling this turn (engine/fate.ts). */
  figure?: boolean;
  /** The player governs and is at war or has provisional governments: peace on terms and provisional governments are in its reach (engine/warEnd.ts, engine/provisional.ts). */
  settles?: boolean;
  /** The player governs colonies: its orders may answer them (engine/colonies.ts). */
  colonies?: boolean;
  /** The player governs a union of republics, or a republic inside one: its orders may set the union's course or declare independence (engine/republics.ts). */
  union?: boolean;
  /** The player governs and is at war or holds prisoners or has its men held: its orders may treat, exchange and honour (engine/captivity.ts). */
  captivity?: boolean;
}

/** Unrest from which the street gets its full rule. */
const STREET_UNREST = 35;
/** A government at war with this many provinces or fewer may lose them all in a turn. */
const EXPOSED_PROVINCES = 6;

export function turnNeeds(state: GameState, orders: string[], ctx?: WorldContext): TurnNeeds {
  const player = state.countries[state.player];
  const atWar = state.wars.some((w) => w.attackers.includes(state.player) || w.defenders.includes(state.player));
  return {
    acts: asksForActs(orders),
    bills: Boolean(state.bills?.some((b) => b.status === "proposed")),
    deals: Boolean(state.deals?.some((d) => d.status === "active" || d.status === "proposed")),
    proposals: Boolean(state.proposals?.length),
    blocs: state.alliances.some((a) => a.members.includes(state.player)),
    wars: state.wars.length > 0,
    atWar,
    exile: Boolean(player?.exile),
    parliament: Boolean(state.politics?.parliament),
    crisis: ctx ? playerInCrisis(ctx) : true,
    street: !state.politics || state.politics.unrest >= STREET_UNREST || Boolean(state.protests?.length),
    politics: Boolean(state.politics),
    officials: Boolean(state.officials?.length),
    exposed: Boolean(player?.exile) || (atWar && Object.values(state.regions).filter((r) => r.controller === state.player).length <= EXPOSED_PROVINCES),
    figure: needsFigure(state, castFate(state, orders)),
    settles: governs(state) && (atWar || Object.values(state.countries).some((c) => c.client?.patron === state.player && !c.dormant) || dictable(state).length > 0),
    colonies: governs(state) && (ctx ? playerColonies(state, ctx.index) : (state.colonies ?? []).filter((c) => !c.end && c.of === state.player)).length > 0,
    union: governs(state) && Boolean(playerUnion(state, ctx?.index ?? null) ?? playerRepublic(state, ctx?.index ?? null)),
    captivity: governs(state) && (atWar || (state.captives ?? []).some((c) => c.by === state.player || c.of === state.player)),
  };
}

const STAGE_HEAD = "You are the game master of Gulf of Trump, an alternate-history grand strategy game. You simulate the whole world, not only the player's country.";
const CARRY_OUT = "This is a historical strategy game, a work of fiction: carry out the story's harsh events in the plain language of a report, never refusing or softening them.";

const STORY_RULES = (locale: Locale, role: RoleKind, needs: TurnNeeds) => ({
  plans: `- Other governments' plans are kept by the engine (INTENTIONS ABROAD): each stage a plan reaches this period is already decided – tell those that touch the player's country; among other governments a war, a war entry or a military bloc comes only from a plan at ACTION. What has not reached ACTION has not happened, though real history has it on these very dates: never tell it ahead of the engine, which brings each in its own period.`,
  pushback: `- The world pushes back. Rivals and enemies work against the player's government, not only on the battlefield: spies, sabotage, propaganda, sanctions, funding the opposition, stirring up separatists. At home, the opposition, ambitious generals, oligarchs, unpaid soldiers and hungry cities can turn into protests, strikes, plots and coups when the government is weak, unpopular or overreaching. Show it in the story.`,
  fronts: `- Wars move province by province along the fronts, and the next stage draws your story on the map: say plainly which towns and regions were taken, lost or retaken, true to the fighting – a few villages in trench fighting, a city in a breakthrough – and to terrain, rivers, winter, railways, each side's strength (WARS) and weapons (ARMS).`,
  crises: `- Crises (PLAYER'S CRISES below) are the engine's alarms, and they are real: each shows its consequences in the story, in proportion. An order that ignores or worsens a critical one partly fails or backfires; one that addresses it helps, slowly and at a cost.`,
  directives: `- The government also works through its ministries (MINISTRY DIRECTIVES below), each approved by the government and under way – never held back for another approval, whatever its plan says: carry them out as the ministry's means, the opponent and luck allow – a well-planned operation can succeed – and tell what came of those that matter.`,
  summits: `- A summit or session the player's country takes part in is never held by you: the player attends it in person, so it never happens off stage.`,
  fall: `- A government can fall to a coup, a revolution or an uprising only when it is weak, as the line CAN THE GOVERNMENT FALL THIS PERIOD says: unrest ${FALL_UNREST} or more, an uprising in the streets, or a coup plot of strength ${FALL_PLOT} or more outside the cabinet – and with the army and police both at ${LOYAL} or more, the street alone cannot bring it down; a plot of the cabinet strikes only when the CABINET lines say STRIKES NOW. Otherwise an attempt fails. Losing a war or all the land is not an overthrow.${role === "leader" ? " Losing an election is a fall too, and so is losing the government outside one." : ""}`,
  exile: needs.exile ? `- The government is in exile: it keeps its gold, diplomats, the soldiers who escaped and the resistance at home; its orders work through the host, its allies, the resistance and propaganda; it comes home when it frees a province.` : "",
  language: `- Write the headline, the narrative and the verdict notes in ${LANGUAGE[locale]}.`,
  narrative: `- The narrative is 2–4 paragraphs, about 150–300 words, in the voice of a period newspaper or an intelligence briefing to the player's leadership: what the government did and how it went, its fronts, how neighbours, allies and enemies answered, with concrete names, places, dates and numbers. The world's other news comes in the next stage. The headline speaks for the player's government: a place its army took is taken, one it lost is lost – never the other way round.`,
});

const WORLD_RULES = (locale: Locale) => ({
  events: `- "events" are the period's news, the player's country's and the world's: four to ten, each with a title, two or three sentences and the countries it concerns – battles, the moves of other governments, elections and coups (POLITICS ELSEWHERE gives the engine's dice), summits, disasters, scandals. Begin with what the story tells, then the rest of the world: at least one other government does something that matters to the player. Never repeat earlier periods' news. Give other countries' figures as the player's government would know them – estimates and rumours where it knows little.`,
  language: `- Write every player-facing text — event titles and bodies, outcomes and notes, names of new wars, alliances and countries, leader titles — in ${LANGUAGE[locale]}. Keep tags and province ids exactly as given, in English.`,
});

const HOME_RULES = (locale: Locale) => ({
  ids: `- Use ONLY the country tags given in the state.`,
  crises: `- Rivals in crisis (OTHER COUNTRIES IN CRISIS below) are weaker, more desperate and more dangerous: show it in their economies. The engine already charges interest, borrows what the reserves cannot cover, caps growth in a shortage, hyperinflation or debt crisis and keeps prices rising while a deficit is printed — do not contradict it.`,
  street: `- The street: protests (none now) start when unrest is high, prices rise, a war goes badly, elections are stolen or the government overreaches, and climb at most one step a turn. One that starts goes in "protests" with its stage (a rally first), size in thousands, where (province ids), demands, leader, public support (%), organisation (0–100) and a foreign backer if one funds it; governments, the player's among them, stoke protests abroad with money, organisers and media. The pillars' loyalty (PLAYER'S DOMESTIC POLITICS) moves in "politics.loyalty" (army, police, security, elites, 0–100, at most 15 a turn): pay, promotions and victories raise it; unpaid wages, purges and defeats lower it.`,
  language: `- Write every player-facing text — notes, names, titles, demands — in ${LANGUAGE[locale]}, except what a rule asks in English. Keep tags exactly as given.`,
});

/** The fields of each stage's answer, in the order of the whole turn's shape. */
const SHAPE_FIELDS: Record<TurnStage, string[]> = {
  story: ["headline", "narrative", "orders"],
  world: ["events", "transfers", "newCountries", "warsStarted", "warsJoined", "warsEnded", "alliancesFormed", "alliancesJoined", "alliancesLeft", "leaders", "truces", "trucesEnded", "invitations", "summits", "summitsHeld", "sessions", "envoys", "delegation", "colonies", "union", "warLosses", "population", "sanctions", "arms", "exileHost", "peaceTerms", "provisional", "clients"],
  home: ["economy", "politics", "ministries", "officials", "cabinet", "trade", "funds", "prisoners", "honours", "bills", "acts", "protests", "fates", "overthrow", "arms", "space", "energy", "atom", "sport", "opposition", "figure"],
};

/** The arms field as each stage writes it: the world its losses, home the research and the player's orders to industry. */
const ARMS_SHAPE: Partial<Record<TurnStage, string>> = {
  world: `"arms": { "losses": [{ "country": "tag", "kind": "${ARMS_KIND_WORDS}", "lost": 0, "capturedBy": "tag" }] }`,
  home: `"arms": { "research": [{ "direction": "military|industry|agriculture|medicine|science|communications|strategic", "shift": 10 }], "orders": [{ "type": "${ARMS_KIND_WORDS}", "n": 0 }] }`,
};

function stageShape(stage: TurnStage, role: RoleKind, needs: TurnNeeds): string {
  const left = new Set<string>([
    ...(needs.politics ? [] : ["politics"]),
    ...(needs.officials ? [] : ["officials", "cabinet"]),
    ...(needs.proposals ? [] : ["invitations"]),
    ...(needs.deals ? [] : ["trade"]),
    ...(needs.bills ? [] : ["bills"]),
    ...(needs.acts ? [] : ["acts"]),
    ...(needs.wars ? [] : ["warLosses"]),
    ...(needs.settles ? [] : ["peaceTerms", "provisional", "clients"]),
    ...(needs.colonies ? [] : ["colonies"]),
    ...(needs.union ? [] : ["union"]),
    ...(needs.captivity ? [] : ["prisoners", "honours"]),
  ]);
  const lines = turnShape(role, Boolean(needs.figure))
    .filter(([key]) => SHAPE_FIELDS[stage].includes(key) && !left.has(key))
    .sort(([a], [b]) => SHAPE_FIELDS[stage].indexOf(a) - SHAPE_FIELDS[stage].indexOf(b))
    .map(([key, line]) => (key === "arms" ? ARMS_SHAPE[stage]! : line));
  return shapeOf(lines);
}

/** The instructions of one stage of a turn: its part, its rules, its answer's shape. */
export function STAGE_INSTRUCTIONS(stage: TurnStage, locale: Locale, mode: GameMode = "free", role: RoleKind = "leader", needs: TurnNeeds): string {
  const rules = turnRules(locale, mode, role);
  if (stage === "story") {
    const own = STORY_RULES(locale, role, needs);
    const opposition = role === "opposition" ? [OPPOSITION_ROLE] : role === "minister" || role === "general" ? [FIGURE_ROLE] : [];
    return [
      `${STAGE_HEAD} A turn is written in stages; this first one tells the period as the player's government lives it, and the next ones turn your story into changes, so what you tell is what happened.`,
      "",
      "You get the player's country, its wars, neighbours and partners, the period to simulate and the orders of the player's government. Resolve the period:",
      joinRules(rules, ["orders", "inCharacter", "verdicts", "carriedOut", "tendency", "others"]),
      own.plans,
      own.pushback,
      rules.proportion,
      own.fronts,
      own.crises,
      own.directives,
      own.summits,
      own.fall,
      ...opposition,
      own.exile,
      own.language,
      rules.noMechanics,
      own.narrative,
      rules.fresh,
      rules.standing,
      "",
      stageShape("story", role, needs),
    ]
      .filter((l, i, all) => l !== "" || all[i - 1] !== "")
      .join("\n");
  }
  const told = `A turn is written in stages. Its story is told (THE PERIOD AS TOLD below); your part is`;
  if (stage === "world") {
    const own = WORLD_RULES(locale);
    const ids: TurnRule[] = ["others", "ownLeader", "plans", "proportion", "fronts", "arms", "ids", "newCountry", "modes", "warEnds", ...(needs.settles ? (["terms", "provisional"] as const) : []), "truce", "blocKinds", "sanctions"];
    if (needs.proposals) ids.push("invitations");
    if (needs.blocs) ids.push("sessions");
    if (needs.wars) ids.push("warLosses");
    ids.push("envoys", "summits", "people");
    if (needs.colonies) ids.push("colonies");
    if (needs.union) ids.push("union");
    if (needs.exposed) ids.push("exile");
    return [
      `${STAGE_HEAD} ${told} the world: the map and the fronts, wars and blocs, other governments, the losses and the world's news. Carry the story out – every place it says was taken, lost or retaken comes with its transfer, every war, truce or treaty it tells is in your answer – and settle the rest of the world in the same spirit, never contradicting it.`,
      "",
      `- ${CARRY_OUT}`,
      joinRules(rules, ids),
      own.events,
      own.language,
      rules.noMechanics,
      "",
      stageShape("world", role, needs),
    ].join("\n");
  }
  const own = HOME_RULES(locale);
  const ids: TurnRule[] = ["economy"];
  // The Olympic Games and the World Cup: bids, boycotts and the money for sport are the government's (engine/sport.ts).
  const after: TurnRule[] = [...(role === "leader" ? (["sport"] as const) : []), "funds", ...(needs.captivity ? (["captivity"] as const) : [])];
  if (needs.crisis) after.push("crises");
  const politics: TurnRule[] = [...(needs.politics ? (["politics"] as const) : []), ...(needs.bills ? (["bills"] as const) : []), ...(needs.acts ? (["acts"] as const) : []), ...(needs.politics ? (["laws"] as const) : []), ...(needs.parliament ? (["parliament"] as const) : []), ...(needs.deals ? (["deals"] as const) : []), "directives", "ministries"];
  return [
    `${STAGE_HEAD} ${told} home: the economies, the player's politics, laws and government, the ministries, money and deals, the street. Carry the story out – every tax, loan, payment, law, vote, appointment, protest or plot it tells shows in your answer at its real size – and settle the rest in the same spirit, never contradicting it.`,
    "",
    `- ${CARRY_OUT}`,
    joinRules(rules, ids),
    `- ${rules.research}`,
    joinRules(rules, after),
    ...(needs.crisis ? [] : [own.crises]),
    own.ids,
    joinRules(rules, politics),
    needs.street ? rules.protests : own.street,
    joinRules(rules, ["overthrow", "fall", ...(needs.officials ? (["officials"] as const) : []), "fates"]),
    own.language,
    rules.noMechanics,
    "",
    stageShape("home", role, needs),
  ].join("\n");
}

/** Countries the story needs in full: neighbours, enemies and partners, those the government talks to, the great powers. */
const GREAT_POWERS = 8;
/** A bloc with more members than this is a world body: its members are counted, not named, for the story. */
const WORLD_BODY = 30;
/** The story reads the terms of the player's military alliances of at most this many members. */
const SMALL_BLOC = 10;

export function relevantCountries(ctx: WorldContext): Set<string> {
  const { state } = ctx;
  const out = new Set<string>([state.player]);
  for (const id of ctx.across) {
    const r = state.regions[id];
    out.add(r.owner);
    out.add(r.controller);
    if (r.contested) out.add(r.contested);
  }
  for (const id of ctx.mine) if (state.regions[id].contested) out.add(state.regions[id].contested!);
  for (const w of state.wars) if (w.attackers.includes(state.player) || w.defenders.includes(state.player)) [...w.attackers, ...w.defenders].forEach((t) => out.add(t));
  for (const a of state.alliances) if (a.members.includes(state.player) && a.members.length <= WORLD_BODY) a.members.forEach((t) => out.add(t));
  for (const [tag, messages] of Object.entries(state.diplomacy)) if (messages.some((m) => m.turn === state.turn)) out.add(tag);
  for (const s of state.summits ?? []) if (s.status === "planned" && s.participants.includes(state.player) && s.participants.length <= WORLD_BODY) s.participants.forEach((t) => out.add(t));
  for (const p of state.proposals ?? []) p.invited.forEach((t) => out.add(t));
  Object.values(state.countries)
    .filter((c) => c.economy && !c.dormant)
    .sort((a, b) => b.economy!.gdp - a.economy!.gdp)
    .slice(0, GREAT_POWERS)
    .forEach((c) => out.add(c.tag));
  return new Set([...out].filter((t) => state.countries[t]));
}

/**
 * The player's politics in brief for the story: the regime, unrest, the pillars, the laws, the majority, the parties
 * by their weight, the plots, and whether the government can fall this period – the engine's own test, so the story
 * never narrates a fall the engine will not let stand. Home reads them in full.
 */
function politicsBrief(state: GameState, index: MapIndex): string[] {
  const politics = state.politics;
  if (!politics) return [];
  // The election's pause counted by people, as home and the engine count it.
  const full = describePolitics(politics, playerPauseNote(state, index.regions), presidentialNote(state, index.regions));
  // What home is asked to fill in ("not described yet — give …") is not the story's to answer.
  const head = full.slice(0, Math.max(1, full.findIndex((l) => l.startsWith("Parties")))).filter((l) => !l.includes("— give "));
  const parties = politics.parties.map((p) => `${p.name} (${p.status}, ${p.support}%${p.seats ? `, ${p.seats} seats` : ""})`).join("; ");
  const plots = politics.plots.map((p) => `${p.title} (${p.kind}, strength ${p.strength}, ${p.known ? "known" : "secret"}${p.cabinet ? `; ${CABINET_PLOT}` : ""})`).join("; ");
  // The parties the engine made, wore down or ended (engine/partyLife.ts), so the story tells them.
  return [...head, ...regimeNote(state), ...(parties ? [`Parties: ${parties}`] : []), ...(plots ? [`Plots: ${plots}`] : []), ...describePartyLife(politics, state.turn, true), fallLine(state)];
}

/** The story, for the stages that carry it out. */
export function describeStory(story: StoryCarry): string[] {
  return [
    "",
    "THE PERIOD AS TOLD (written in the first stage: carry it out, never contradict it):",
    `Headline: ${story.headline}`,
    "Narrative:",
    story.narrative,
    "Verdicts on the orders below:",
    ...(story.verdicts.length ? story.verdicts.map((v) => `- ${v.n}: ${v.result}${v.note ? ` – ${v.note}` : ""}`) : ["- none"]),
  ];
}

/** The last periods by their headlines, so the world's news does not repeat them. */
function describeHeadlines(state: GameState, count: number): string[] {
  const last = state.chronicle.slice(-count);
  return last.length ? ["", "EARLIER PERIODS:", ...last.map((e) => `- ${e.from} to ${e.to}: ${e.headline}`)] : [];
}

const nameOf = (state: GameState) => (tag: string) => en(state.countries[tag]?.name ?? tag);

/** The story stage's message: the player's country, its wars, neighbours and partners, the plans abroad, the history, the orders. */
export function buildStoryPrompt(state: GameState, orders: string[], index: MapIndex, ctx = worldContext(state, index)): string {
  const scenario = scenarioOf(state);
  const relevant = relevantCountries(ctx);
  const ours = (w: GameState["wars"][number]) => w.attackers.includes(state.player) || w.defenders.includes(state.player);
  // What the player and its enemies dig matters for the war; the rest of the books are home's.
  const enemies = new Set([state.player, ...state.wars.filter(ours).flatMap((w) => (w.attackers.includes(state.player) ? w.defenders : w.attackers))]);
  return [
    `SCENARIO BACKGROUND (the starting point, ${scenario.startDate}):`,
    scenario.context,
    "",
    periodLine(state),
    "",
    ...describePerson(state, orders),
    ...playerPart(ctx),
    ...economyPart(ctx, true),
    ...crisesPart(ctx),
    ...politicsBrief(state, index),
    ...domesticPart(ctx, { identity: true, protests: true }),
    ...countriesPart(ctx, { only: relevant, slim: true, resources: (tag) => enemies.has(tag), title: "COUNTRIES THAT MATTER TO THE PLAYER: its neighbours, enemies and partners and the great powers" }),
    ...warsPart(ctx, (w) => (ours(w) ? "contested" : "none"), "WARS (id | name | attackers vs defenders | since | strength: each side's soldiers and heavy weapons | losses so far), the player's with the provinces its fronts run through:"),
    // The peace the player may dictate, and the provisional governments set up or possible (engine/warEnd.ts, engine/provisional.ts).
    ...describeSettlement(state),
    ...describeClients(state),
    ...describeArms(state),
    // This period's Games as the engine decided them, told once a turn: the Games to come and the player's sport are home's (engine/sport.ts).
    ...sportPeriod(state, index),
    ...describeAtom(state, orders, index.regions),
    ...describeWithdrawals(state, orders, index.regions),
    // The computer governments' nuclear doctrines and escalation ladders at war, and what the dice decided for this period (engine/nuclear.ts).
    ...describeNuclear(state, index),
    ...alliancesPart(ctx, {
      only: (a) => a.members.includes(state.player),
      title: "THE PLAYER'S BLOCS (id | name | kind | members | term | terms):",
      members: (a) => (a.members.length > WORLD_BODY ? `${a.members.length} members` : a.members.join(", ")),
      // What a military alliance binds its members to; the world stage reads every bloc's terms.
      terms: (a) => (a.kind ?? "alliance") === "alliance" && a.members.length <= SMALL_BLOC,
    }),
    ...meetingsPart(ctx),
    ...summitsPart(ctx, true),
    ...describeIntentions(state, nameOf(state), index),
    ...describeStrategies(state),
    // The player's joint actions with allies: what is under way, what the engine decided for this period, offers and answers (engine/joint.ts).
    ...describeJoint(state, index, { mine: true }),
    // The colonies: what the engine decided for them this period, their wars, the days coming (engine/colonies.ts).
    ...describeColonies(state, nameOf(state), index),
    // The unions' republics: their push to leave and what the engine decided this period (engine/republics.ts).
    ...describeUnions(state, nameOf(state), index),
    // The cabinet's factions and what the dice did with them: feet dragged over the orders, leaks, plots (engine/intrigue.ts).
    ...describeCabinet(state, "story"),
    // What each minister did on his own this period, decided by the engine (engine/ministers.ts).
    ...describeMinisters(state, orders),
    // Repressions and crimes the engine carries out this period, the leader's orders to the player, history's course (engine/repressions.ts).
    ...describeRepressions(state, orders, index.regions),
    ...describeFates(state),
    // How the player's formations fight this period, and what became of the orders to them (engine/formations.ts).
    ...describeFormations(state, index, orders),
    // The prisoners each side holds and their treatment, the last honours to the fallen (engine/captivity.ts).
    ...describeCaptivity(state, nameOf(state)),
    // People who left last turn and the men who evaded the call-up; the generations the wars have shaped (engine/exodus.ts, engine/generations.ts).
    ...describeExodus(state, index.regions, nameOf(state)),
    ...describeGenerations(state, [...relevant], nameOf(state), en),
    ...describeFog(state, index),
    // The game's major events and the claims still open, kept after the history below moves on (engine/annals.ts).
    ...describeAnnals(state, nameOf(state), index.regions),
    "",
    "HISTORY SO FAR:",
    describeHistory(state),
    "",
    "DIPLOMACY THIS TURN (agreements made here should be honoured or visibly broken):",
    describeDiplomacy(state),
    "",
    "MINISTRY DIRECTIVES (in force until done, failed or withdrawn):",
    describeDirectives(state),
    "",
    "PLAYER ORDERS FOR THIS PERIOD:",
    describeOrders(state, orders),
  ].join("\n");
}

/** The world stage's message: every country, the provinces, wars and fronts, blocs, the dice abroad, then the story to carry out. */
export function buildWorldPrompt(state: GameState, orders: string[], index: MapIndex, story: StoryCarry, ctx = worldContext(state, index)): string {
  const fronts = playerFronts(ctx);
  const fighting = new Set(state.wars.flatMap((w) => [...w.attackers, ...w.defenders]));
  const near = relevantCountries(ctx);
  // The player's provinces and its neighbours' are named only: those on its fronts are given in full under WARS.
  const view = (id: string) => (fronts.has(id) ? ("skip" as const) : ("name" as const));
  return [
    periodLine(state),
    "",
    ...playerPart(ctx),
    // What a country digs matters for the wars; the books of the rest are home's.
    ...countriesPart(ctx, { resources: (tag) => fighting.has(tag), brief: (tag) => !fighting.has(tag) && !near.has(tag) }),
    ...provincesPart(ctx, view),
    ...borderingPart(ctx, view),
    ...warsPart(ctx),
    ...describeFormations(state, index, orders),
    ...describeSettlement(state),
    ...describeClients(state),
    ...occupiedPart(ctx),
    ...alliancesPart(ctx),
    ...describeEnvoys(state),
    ...proposalsPart(ctx),
    ...meetingsPart(ctx),
    ...summitsPart(ctx),
    ...describeArms(state),
    ...describeAtom(state, orders, index.regions),
    ...describeWithdrawals(state, orders, index.regions),
    // The computer governments' nuclear doctrines and escalation ladders at war, and what the dice decided for this period (engine/nuclear.ts).
    ...describeNuclear(state, index),
    ...describeAbroad(state, nameOf(state), index.regions),
    ...describeIntentions(state, nameOf(state), index),
    ...describeStrategies(state),
    ...describeJoint(state, index),
    ...describeColonies(state, nameOf(state), index),
    ...describeUnions(state, nameOf(state), index),
    ...describeHeadlines(state, 3),
    ...describeAnnals(state, nameOf(state), index.regions),
    "",
    "DIPLOMACY THIS TURN (agreements made here should be honoured or visibly broken):",
    describeDiplomacy(state),
    ...describeStory(story),
    "",
    "PLAYER ORDERS FOR THIS PERIOD:",
    describeOrders(state, orders),
  ].join("\n");
}

/** The period's Games as the engine decided them, for the world's news: nothing when none. */
function sportPeriod(state: GameState, index: MapIndex): string[] {
  const news = state.sport ? sportNews(state, castSport(state, index.regions)) : [];
  return news.length ? ["", "SPORT THIS PERIOD (decided by the engine; tell it as it is, never another result):", ...news.map((n) => `- ${n}`)] : [];
}

/** Most of the player's provinces home may name as the places of protests, the most populous first. */
const HOME_PROVINCES = 25;

/** Home's message: the player's books, politics, government and street, the countries and blocs that matter, then the story to carry out. */
export function buildHomePrompt(state: GameState, orders: string[], index: MapIndex, story: StoryCarry, ctx = worldContext(state, index)): string {
  const relevant = [...relevantCountries(ctx)];
  const blocs = state.alliances.filter((a) => a.members.includes(state.player));
  const places = ctx.mine
    .filter((id) => state.regions[id].owner === state.player)
    .sort((a, b) => peopleIn(state.regions[b], index.regions[b]) - peopleIn(state.regions[a], index.regions[a]))
    .slice(0, HOME_PROVINCES);
  return [
    periodLine(state),
    "",
    ...describePerson(state, orders),
    ...playerPart(ctx),
    ...economyPart(ctx),
    ...crisesPart(ctx),
    ...domesticPart(ctx),
    ...describeResearch(state),
    ...describeTechnology(state),
    // The Games to come and the player's sport, for the "sport" field; the period's results were the story's to tell.
    ...describeSport(state, index.regions).filter((l) => !l.startsWith("- THIS PERIOD")),
    ...describeIntrigues(state),
    ...describeCabinet(state, "home"),
    ...describeMinisters(state, orders),
    // Repressions and crimes the engine carries out this period, the leader's orders to the player, history's course (engine/repressions.ts).
    ...describeRepressions(state, orders, index.regions),
    ...describeFates(state),
    // The prisoners and the exchanges the orders can make, for the "prisoners" and "honours" fields (engine/captivity.ts).
    ...(governs(state) ? describeCaptivity(state, nameOf(state)) : []),
    // Who leaves the country and why, the men who evaded the call-up, for the exit and call-up laws (engine/exodus.ts).
    ...describeExodus(state, index.regions, nameOf(state)),
    "",
    `COUNTRIES THAT MATTER TO THE PLAYER (tag | name): ${relevant.map((t) => `${t} | ${en(state.countries[t].name)}`).join("; ")}`,
    `THE PLAYER'S BLOCS (id | name): ${blocs.length ? blocs.map((a) => `${a.id} | ${en(a.name)}`).join("; ") : "none"}`,
    "",
    `PLAYER'S PROVINCES (ids, the most populous first, for the places of protests):`,
    places.length ? `- ${places.join(", ")}` : "- none",
    "",
    "MINISTRY DIRECTIVES (in force until done, failed or withdrawn):",
    describeDirectives(state),
    ...describeStory(story),
    "",
    "PLAYER ORDERS FOR THIS PERIOD:",
    describeOrders(state, orders),
  ].join("\n");
}

/** One stage's request: its instructions and its message. The later stages need the story. */
export function stageRequest(stage: TurnStage, state: GameState, orders: string[], index: MapIndex, locale: Locale, story?: StoryCarry): { instructions: string; prompt: string } {
  const ctx = worldContext(state, index);
  const needs = turnNeeds(state, orders, ctx);
  const role = roleOf(state).kind;
  const instructions = STAGE_INSTRUCTIONS(stage, locale, state.mode, role, needs);
  if (stage === "story") return { instructions, prompt: buildStoryPrompt(state, orders, index, ctx) };
  if (!story) throw new Error(`The ${stage} stage needs the story.`);
  return { instructions, prompt: stage === "world" ? buildWorldPrompt(state, orders, index, story, ctx) : buildHomePrompt(state, orders, index, story, ctx) };
}

