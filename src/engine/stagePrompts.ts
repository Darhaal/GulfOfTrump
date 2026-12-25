import { describeFates } from "./fates";
import { dressing, secretDressing } from "./official";
import { PAPER_PAGES_MAX, PAPER_PAGES_MIN, PAPER_PHOTOS, PAPER_SUBJECTS, paperPages, type PaperPhoto } from "./paper";
import { briefTurn } from "./briefing";
import { BRIEFING_RULE, correctionsFor, DECISIONS_SHAPE, describeBriefing, planTurn, spotsByStage } from "./briefingPrompt";
import { presidentialNote } from "./presidency";
import { describeAbroad, playerPauseNote } from "./abroad";
import { describeAnnals } from "./annals";
import { describeLastPeriod } from "./lastPeriod";
import { describeCaptivity } from "./captivity";
import { describeExodus } from "./exodus";
import { describeGenerations } from "./generations";
import { describeColonies, playerColonies } from "./colonies";
import { describeMovements, playerMovements } from "./movements";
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
import { agreedWithdrawals, describeUndone, describeVoided, saidYes } from "./warWord";
import { describeWithdrawals } from "./withdrawal";
import { describeNuclear } from "./nuclear";
import { castFate, describePerson, needsFigure } from "./fate";
import { FIGURE_ROLE, governs } from "./figures";
import { describeClients } from "./provisional";
import { regimeNote, roleOf } from "./role";
import { castSport, describeSport, sportNews } from "./sport";
import { describePeace } from "./peaceOffers";
import { dictable } from "./warEnd";
import { scenarioOf } from "./scenarios";
import { recognitionsOf } from "./recognition";
import { aheadTurn, kindOf, stageFields, type TurnStage } from "./stages";
import type { HomePart, WorldPart } from "./outcome";
import { capText } from "./turnLog";
import { describeOrderContext } from "./orderContext";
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
  /** National movements in the player's state wait for its answer (engine/movements.ts). */
  movements?: boolean;
  /** States without recognition stand, which the player's orders may recognise (engine/recognition.ts). */
  recognition?: boolean;
  /** The player governs a union of republics, or a republic inside one: its orders may set the union's course or declare independence (engine/republics.ts). */
  union?: boolean;
  /** The player governs and is at war or holds prisoners or has its men held: its orders may treat, exchange and honour (engine/captivity.ts). */
  captivity?: boolean;
  /** The player governs: the ministers and intelligence send it the secret report on the paper's last page (engine/paper.ts). */
  secret?: boolean;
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
    settles: governs(state) && (atWar || Object.values(state.countries).some((c) => c.client?.patron === state.player && !c.dormant) || dictable(state, ctx?.index.regions).length > 0),
    colonies: governs(state) && (ctx ? playerColonies(state, ctx.index) : (state.colonies ?? []).filter((c) => !c.end && c.of === state.player)).length > 0,
    movements: governs(state) && (ctx ? playerMovements(state, ctx.index) : (state.movements ?? []).filter((m) => !m.end && m.of === state.player && m.stage !== "quiet")).length > 0,
    recognition: governs(state) && recognitionsOf(state).length > 0,
    union: governs(state) && Boolean(playerUnion(state, ctx?.index ?? null) ?? playerRepublic(state, ctx?.index ?? null)),
    captivity: governs(state) && (atWar || (state.captives ?? []).some((c) => c.by === state.player || c.of === state.player)),
    secret: governs(state),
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
  events: `- "events" are the period's news, the player's country's and the world's: four to ten, each with a title, two or three sentences and the countries it concerns – battles, the moves of other governments, elections and coups (POLITICS ELSEWHERE gives the engine's dice), summits, disasters, scandals. Begin with what the story tells, then the rest of the world: at least one other government does something that matters to the player. Never repeat earlier periods' news (NEW SINCE THE LAST PERIOD names the last period's by title): a standing situation – talks or a mediation under way, a warning repeated, a line still held – is news only on the turn it begins, changes or ends. Give other countries' figures as the player's government would know them – estimates and rumours where it knows little.`,
  language: `- Write every player-facing text — event titles and bodies, outcomes and notes, names of new wars, alliances and countries, leader titles — in ${LANGUAGE[locale]}. Keep tags and province ids exactly as given, in English.`,
});

const HOME_RULES = (locale: Locale) => ({
  ids: `- Use ONLY the country tags given in the state.`,
  crises: `- Rivals in crisis (OTHER COUNTRIES IN CRISIS below) are weaker, more desperate and more dangerous: show it in their economies. The engine already charges interest, borrows what the reserves cannot cover, caps growth in a shortage, hyperinflation or debt crisis and keeps prices rising while a deficit is printed — do not contradict it.`,
  street: `- The street: protests (none now) start when unrest is high, prices rise, a war goes badly, elections are stolen or the government overreaches, and climb at most one step a turn. One that starts goes in "protests" with its stage (a rally first), size in thousands, where (province ids), demands, leader, public support (%), organisation (0–100) and a foreign backer if one funds it; governments, the player's among them, stoke protests abroad with money, organisers and media. The pillars' loyalty (PLAYER'S DOMESTIC POLITICS) moves in "politics.loyalty" (army, police, security, elites, 0–100, at most 15 a turn): pay, promotions and victories raise it; unpaid wages, purges and defeats lower it.`,
  language: `- Write every player-facing text — notes, names, titles, demands — in ${LANGUAGE[locale]}, except what a rule asks in English. Keep tags exactly as given.`,
});

/** The fields of each stage's answer, in the order of the whole turn's shape. */
type ShapeKind = "story" | "world" | "home";
const SHAPE_FIELDS: Record<ShapeKind, string[]> = {
  // The verdicts first: the engine applies the turn with them while the story and the paper are written (engine/stages.ts aheadTurn).
  story: ["orders", "headline", "narrative"],
  world: ["events", "transfers", "newCountries", "warsStarted", "warsJoined", "warsEnded", "alliancesFormed", "alliancesJoined", "alliancesLeft", "leaders", "truces", "trucesEnded", "invitations", "summits", "summitsHeld", "sessions", "envoys", "delegation", "colonies", "movements", "recognition", "union", "warLosses", "population", "sanctions", "arms", "exileHost", "peaceTerms", "provisional", "clients"],
  home: ["economy", "politics", "ministries", "officials", "cabinet", "trade", "funds", "prisoners", "honours", "bills", "acts", "protests", "fates", "overthrow", "arms", "space", "energy", "atom", "sport", "opposition", "figure"],
};

/** The arms field as each stage writes it: the world its losses, home the research and the player's orders to industry. */
const ARMS_SHAPE: Partial<Record<ShapeKind, string>> = {
  world: `"arms": { "losses": [{ "country": "tag", "kind": "${ARMS_KIND_WORDS}", "lost": 0, "capturedBy": "tag" }] }`,
  home: `"arms": { "research": [{ "direction": "military|industry|agriculture|medicine|science|communications|strategic", "shift": 10 }], "orders": [{ "type": "${ARMS_KIND_WORDS}", "n": 0 }] }`,
};

/** When each press photo fits (engine/paper.ts PAPER_PHOTOS), in one line for the master. */
const PHOTO_WORDS: Record<PaperPhoto, string> = {
  war: "troops marching off, a war declared",
  battle: "fighting at the front",
  ruins: "a town after an air raid or shelling – war damage only",
  refugees: "people fleeing",
  peace: "a war's end celebrated",
  treaty: "a signing",
  summit: "leaders meeting",
  speech: "a leader addressing the nation",
  elections: "voting",
  parliament: "a session of the chamber",
  coup: "a coup, tanks in the capital",
  protest: "crowds demonstrating",
  strike: "a strike",
  famine: "hunger, queues for bread",
  crisis: "a crash, a shortage, panic",
  factory: "industry, a new plant",
  harvest: "the fields, a harvest",
  rocket: "a launch, space, missiles",
  parade: "a march-past",
  funeral: "a leader's death, mourning",
  naval: "the fleet at sea, a sea battle, a blockade",
  disaster: "an earthquake, a flood, an accident",
  epidemic: "an epidemic, a hospital",
  atom: "an atomic test",
  oath: "a new leader sworn in",
  independence: "independence, unification or liberation celebrated",
  sport: "a stadium, the Games, a national team's win",
};

/**
 * How a foreign paper is named in "paper.abroad" – by its city and kind, never a real title – given in the game's
 * language: a small model copies an example as it stands, and qwen3.5:4b printed "a London morning paper" in a Russian
 * game's paper (night run, 19 December 2026; PM: per-locale examples).
 */
const ABROAD_EXAMPLES: Record<Locale, readonly [string, string]> = {
  en: ["a London morning paper", "the Berlin official organ"],
  ru: ["лондонская утренняя газета", "берлинский официоз"],
  uk: ["лондонська ранкова газета", "берлінський офіціоз"],
};

/**
 * The rule for the paper (round 2 of its look, 1 December): its pages by weight, the front page the period's main news
 * from any field, informative headlines, the voice its press is allowed, the foreign press; the
 * text writes it after the decisions, page by page, so each page shows as soon as it is written (round 8), and the secret
 * report last, for a player who governs.
 */
function paperRule(locale: Locale, needs: TurnNeeds): string {
  return [
    `- "paper" is the player's country's newspaper for this period, as many pages as PAPER says. Page 1 carries the period's main news from any field – a war, the economy, politics or the world; the rest go down by weight, related subjects on the same or facing pages. Each page has a lead article (two or three short paragraphs) and two or three short ones (a sentence or two). An article gives its page number ("n", 1 the front page), its subject ("page": front – the government and the country as a whole, economy, army – the army and the war, home – politics and the street, world), its weight (5 the period's main news, 1 a note), the countries (tags) and provinces (ids) it is about, and a photo only where one fits – not on every page. Write the pages in order.`,
    `- A headline says who, where and what, with a figure from DECIDED THIS PERIOD where there is one – "Warsaw holds: the Germans at Praga, 30,000 taken prisoner" – never a topic like "The army stands ready". Sentence case, no capitals, no section names. Give no figure of your own: the engine prints the paper's figures.`,
    `- The paper's voice is the one PRESS allows: a free press writes about the government's failures and argues with it; a censored or state paper praises the government, inflates its successes and keeps silent on defeats, famine, purges and unrest, never hinting at what it leaves out.`,
    `- "paper.abroad": two or three short quotes of foreign papers about the player's country, often not what its own paper says, each with the paper's country (tag). Name a paper by its city and kind only ("${ABROAD_EXAMPLES[locale][0]}", "${ABROAD_EXAMPLES[locale][1]}"), never by a real title, and never put words in a real paper's mouth.`,
    // No line on the market yet (paper.market): it may only retell the engine's prices (PM, 1 December), and they are not in
    // the prompt until Ivan's prices exist.
    `- All of the paper in ${LANGUAGE[locale]}. Photos: ${PAPER_PHOTOS.map((p) => `${p} – ${PHOTO_WORDS[p]}`).join("; ")}.`,
    ...(needs.secret
      ? [`- "paper.secret.text", written last, is the secret report from the ministers and intelligence to the leadership: what really happened this period and what the paper hides, in three to six sentences – plainly, or dressed up as far as MINISTERS' FEAR says, the way frightened ministers soften losses, promise recovery and blame others.`]
      : []),
  ].join("\n");
}

/** The paper's size this period, the engine's count of how much happened (engine/paper.ts paperPages). */
function describePaper(settled: { world: WorldPart; home: HomePart }, orders: string[]): string {
  return `PAPER: ${paperPages(settled, orders)} pages (${PAPER_PAGES_MIN}–${PAPER_PAGES_MAX} by how much happened)`;
}

/** How far the country's press dresses up the government's news (engine/official.ts), for the paper's voice. */
function describePress(state: GameState): string {
  const d = dressing(state);
  const kind = d === 0 ? "free – it reports and criticises the government" : d < 0.3 ? "restricted – it softens bad news" : d < 0.7 ? "censored – it praises the government and keeps silent on its failures" : "the state's – it prints only what the government wants";
  return `PRESS: ${kind} (it dresses up the news by ${d} of 1)`;
}

/** How far the ministers dress up the secret report, for fear of bringing bad news (engine/official.ts secretDressing). */
function describeFear(state: GameState): string {
  const d = secretDressing(state);
  return `MINISTERS' FEAR: ${d === 0 ? "none – the secret report tells the truth" : `they dress up bad news by ${d} of 1`}`;
}

function stageShape(stage: TurnStage, role: RoleKind, needs: TurnNeeds, briefed = false): string {
  const kind: ShapeKind = kindOf(stage) === "text" ? "story" : (kindOf(stage) as ShapeKind);
  const own = new Set(stageFields(stage));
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
    ...(needs.movements ? [] : ["movements"]),
    ...(needs.recognition ? [] : ["recognition"]),
    ...(needs.union ? [] : ["union"]),
    ...(needs.captivity ? [] : ["prisoners", "honours"]),
  ]);
  const lines = turnShape(role, Boolean(needs.figure))
    .filter(([key]) => SHAPE_FIELDS[kind].includes(key) && own.has(key) && !left.has(key))
    .sort(([a], [b]) => SHAPE_FIELDS[kind].indexOf(a) - SHAPE_FIELDS[kind].indexOf(b))
    .map(([key, line]) => (key === "arms" ? ARMS_SHAPE[kind]! : line));
  // The choices at the briefing's hot spots, only for a stage that has some (engine/briefingPrompt.ts).
  if (briefed && own.has("decisions")) lines.push(DECISIONS_SHAPE);
  if (own.has("paper")) {
    const secret = stage === "text" && needs.secret ? `, "secret": { "text": "string" }` : "";
    lines.push(`"paper": { "articles": [{ "n": 1, "page": "${PAPER_SUBJECTS.join("|")}", "weight": 1, "headline": "string", "body": "string", "photo": "photo-id", "countries": ["tag"], "regions": ["province-id"] }], "abroad": [{ "source": "string", "text": "string", "country": "tag" }]${secret} }`);
  }
  return shapeOf(lines);
}

/** The instructions of one stage of a turn: its part, its rules, its answer's shape. */
/** What each decision stage of the world decides, and what it leaves to the others (engine/stages.ts). */
const WORLD_SCOPE: Record<string, string> = {
  army: "the player's wars: its fronts – every province taken, lost or retaken on them, with its transfer – its losses, truces and peace. Leave the player's diplomacy and the other governments' wars to the other stages.",
  orders: "the player's acts abroad: the wars it declares or joins, its treaties and blocs, invitations, summits, sessions, envoys, sanctions and recognitions, as its orders ask and the others answer. Leave the fronts and the other governments' own affairs to the other stages.",
  world: "the other governments: their decisions, wars, fronts, truces and blocs among themselves, their leaders, and the world's news. Leave the player's own acts and fronts to the other stages.",
};
/** The world's rules the army and the orders stages need, by the fields they write (engine/stages.ts); the world's requests take all. */
const STAGE_RULES: Partial<Record<TurnStage, ReadonlySet<TurnRule>>> = {
  army: new Set<TurnRule>(["others", "ownLeader", "proportion", "fronts", "arms", "ids", "modes", "warEnds", "terms", "provisional", "truce", "warLosses", "exile"]),
  orders: new Set<TurnRule>(["others", "ownLeader", "plans", "proportion", "ids", "warEnds", "terms", "truce", "blocKinds", "sanctions", "invitations", "sessions", "envoys", "summits", "recognition", "exile"]),
};
/** What each decision stage at home decides. */
const HOME_SCOPE: Record<string, string> = {
  home: "home: the economies, the player's politics, laws and government, the ministries, money and deals, the street.",
  politics: "the player's politics: parties, parliament, bills and acts, the government and officials, plots, the street, fates. Leave the money and industry to the economy stage.",
  economy: "the economies: the player's budget, money, trade, deals and aid, research, industry and arms orders, energy, space and sport. Leave the politics to the politics stage.",
};

export function STAGE_INSTRUCTIONS(stage: TurnStage, locale: Locale, mode: GameMode = "free", role: RoleKind = "leader", needs: TurnNeeds, briefed = false): string {
  const rules = turnRules(locale, mode, role);
  if (stage === "text") {
    const own = STORY_RULES(locale, role, needs);
    const opposition = role === "opposition" ? [OPPOSITION_ROLE] : role === "minister" || role === "general" ? [FIGURE_ROLE] : [];
    return [
      `${STAGE_HEAD} The period is decided: DECIDED THIS PERIOD below is what happens, as the engine checked it. Your part is the last one – tell it as the player's government lives it: the headline, the narrative and a verdict on every order that matches what was decided. An order the decisions did not carry out failed or went only partly.`,
      "",
      "You get the player's country, its wars, neighbours and partners, the period, the orders of the player's government and what was decided:",
      joinRules(rules, ["inCharacter", "verdicts"]),
      rules.proportion,
      own.crises,
      own.summits,
      ...opposition,
      own.exile,
      own.language,
      rules.noMechanics,
      own.narrative,
      paperRule(locale, needs),
      rules.fresh,
      rules.standing,
      "",
      stageShape(stage, role, needs),
    ]
      .filter((l, i, all) => l !== "" || all[i - 1] !== "")
      .join("\n");
  }
  const decide = "A turn is written in stages: the decisions first, side by side, then one text that tells them. Yours is a decision:";
  if (kindOf(stage) === "world") {
    const own = WORLD_RULES(locale);
    const story = STORY_RULES(locale, role, needs);
    const ids: TurnRule[] = ["others", "ownLeader", "plans", "proportion", "fronts", "arms", "ids", "newCountry", "modes", "warEnds", ...(needs.settles ? (["terms", "provisional"] as const) : []), "truce", "blocKinds", "sanctions"];
    if (needs.proposals) ids.push("invitations");
    if (needs.blocs) ids.push("sessions");
    if (needs.wars) ids.push("warLosses");
    ids.push("envoys", "summits", "people");
    if (needs.colonies) ids.push("colonies");
    if (needs.movements) ids.push("movements");
    if (needs.recognition) ids.push("recognition");
    if (needs.union) ids.push("union");
    if (needs.exposed) ids.push("exile");
    // The army and the orders hear only the rules of their own fields; the world all of them.
    const asked = STAGE_RULES[stage];
    return [
      `${STAGE_HEAD} ${decide} ${WORLD_SCOPE[stage] ?? WORLD_SCOPE.world}`,
      "",
      `- ${CARRY_OUT}`,
      ...(stage === "world" || stage.startsWith("world-") ? [] : [joinRules(rules, ["orders", "inCharacter", "carriedOut", "tendency"])]),
      ...(stage === "orders" ? [story.pushback] : stage === "army" ? [story.directives] : []),
      joinRules(rules, asked ? ids.filter((id) => asked.has(id)) : ids),
      ...(briefed ? [BRIEFING_RULE(mode)] : []),
      own.events,
      own.language,
      rules.noMechanics,
      "",
      stageShape(stage, role, needs, briefed),
    ].join("\n");
  }
  const own = HOME_RULES(locale);
  const ids: TurnRule[] = ["economy"];
  // The Olympic Games and the World Cup: bids, boycotts and the money for sport are the government's (engine/sport.ts).
  const after: TurnRule[] = [...(role === "leader" ? (["sport"] as const) : []), "funds", ...(needs.captivity ? (["captivity"] as const) : [])];
  if (needs.crisis) after.push("crises");
  const politics: TurnRule[] = [...(needs.politics ? (["politics"] as const) : []), ...(needs.bills ? (["bills"] as const) : []), ...(needs.acts ? (["acts"] as const) : []), ...(needs.politics ? (["laws"] as const) : []), ...(needs.parliament ? (["parliament"] as const) : []), ...(needs.deals ? (["deals"] as const) : []), "directives", "ministries"];
  const money = stage !== "politics";
  const state = stage !== "economy";
  return [
    `${STAGE_HEAD} ${decide} ${HOME_SCOPE[stage]} The player's orders below are carried out here as far as they touch it.`,
    "",
    `- ${CARRY_OUT}`,
    joinRules(rules, ["orders", "inCharacter"]),
    ...(money ? [joinRules(rules, ids), `- ${rules.research}`, joinRules(rules, after), ...(needs.crisis ? [] : [own.crises])] : []),
    own.ids,
    ...(state ? [joinRules(rules, politics), needs.street ? rules.protests : own.street, joinRules(rules, ["overthrow", "fall", ...(needs.officials ? (["officials"] as const) : []), "fates"])] : []),
    own.language,
    rules.noMechanics,
    "",
    stageShape(stage, role, needs),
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

/** A decided field longer than this is cut for the text stage: it tells the period, it does not apply it. */
const DECIDED_CAP = 6000;

/**
 * What the decision stages decided, as the engine checked it and will apply it (engine/stages.ts settleDecisions):
 * the text stage tells this and nothing else. Empty fields and the engine's own plan are left out.
 */
export function describeDecided(settled: { world: WorldPart; home: HomePart }): string[] {
  const fields: Record<string, unknown> = { ...settled.world, ...settled.home, arms: { ...settled.world.arms, ...settled.home.arms } };
  const said = (v: unknown): boolean => (Array.isArray(v) ? v.length > 0 : v !== null && typeof v === "object" ? Object.values(v).some(said) : v !== undefined && v !== null && v !== "");
  const lines = Object.entries(fields)
    .filter(([key, value]) => key !== "dropped" && key !== "plan" && said(value))
    .map(([key, value]) => `- ${key}: ${capText(JSON.stringify(value), DECIDED_CAP)}`);
  return ["", "DECIDED THIS PERIOD (what happens, as the engine checked it; \"fronts\" are the engine's own moves on the fronts nobody changed):", ...(lines.length ? lines : ["- nothing changed"])];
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
    ...describeLastPeriod(state, index.regions),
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
    ...describePeace(state, index.regions),
    ...describeClients(state),
    ...describeArms(state),
    // This period's Games as the engine decided them, told once a turn: the Games to come and the player's sport are home's (engine/sport.ts).
    ...sportPeriod(state, index),
    ...describeAtom(state, orders, index.regions),
    ...describeWithdrawals(state, agreedWithdrawals(state, orders, index.regions)),
    ...describeUndone(state, orders, index.regions),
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
    // The national movements: what the engine decided for them this period, the player's own (engine/movements.ts).
    ...describeMovements(state, nameOf(state), index),
    // The unions' republics: their push to leave and what the engine decided this period (engine/republics.ts).
    ...describeUnions(state, nameOf(state), index),
    // The cabinet's factions and what the dice did with them: feet dragged over the orders, leaks, plots (engine/intrigue.ts).
    ...describeCabinet(state, "story"),
    // What each minister did on his own this period, decided by the engine (engine/ministers.ts).
    ...describeMinisters(state, orders, index.regions),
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
    ...describeOrderContext(state, orders),
    "",
    "PLAYER ORDERS FOR THIS PERIOD:",
    describeOrders(state, orders, index.regions),
  ].join("\n");
}

/** The sections of the world's message a world-kind stage can leave out. */
type WorldSection = "provinces" | "bordering" | "formations" | "settlement" | "occupied" | "alliances" | "envoys" | "proposals" | "meetings" | "summits" | "arms" | "atom" | "withdrawals" | "nuclear" | "intentions" | "strategies" | "colonies" | "movements" | "unions" | "annals" | "diplomacy";
/** What the army stage (the player's fronts) and the orders stage (its acts abroad) leave out: the other one's matters. */
const LEFT_OUT: Partial<Record<TurnStage, readonly WorldSection[]>> = {
  army: ["alliances", "envoys", "proposals", "meetings", "summits", "intentions", "strategies", "colonies", "movements", "unions", "annals", "diplomacy"],
  orders: ["provinces", "bordering", "formations", "occupied", "arms", "atom", "withdrawals", "nuclear", "colonies", "movements", "unions", "annals"],
};
/** With an army stage in the turn, the world's requests leave the player's own fronts and peace to it. */
const LEFT_TO_ARMY: readonly WorldSection[] = ["formations", "settlement", "withdrawals"];
const WORLD_ONLY: ReadonlySet<TurnStage> = new Set(["world", "world-2", "world-3", "world-4"]);

/**
 * A world-kind stage's message: every country, the provinces, wars and fronts, blocs, the dice abroad, the orders. The
 * army and the orders stages get only their own sections (each re-sent section costs the player's plan), and the world's
 * requests leave the player's fronts to the army when it has a stage.
 */
export function buildWorldPrompt(state: GameState, orders: string[], index: MapIndex, ctx = worldContext(state, index), stage: TurnStage = "world", armyStage = false): string {
  const out = new Set<WorldSection>([...(LEFT_OUT[stage] ?? []), ...(WORLD_ONLY.has(stage) && armyStage ? LEFT_TO_ARMY : [])]);
  const part = (name: WorldSection, lines: () => string[]) => (out.has(name) ? [] : lines());
  const fronts = playerFronts(ctx);
  const fighting = new Set(state.wars.flatMap((w) => [...w.attackers, ...w.defenders]));
  const near = relevantCountries(ctx);
  // The player's provinces and its neighbours' are named only: those on its fronts are given in full under WARS.
  const view = (id: string) => (fronts.has(id) ? ("skip" as const) : ("name" as const));
  return [
    periodLine(state),
    ...describeLastPeriod(state, index.regions),
    "",
    ...playerPart(ctx),
    // What a country digs matters for the wars; the books of the rest are home's.
    ...countriesPart(ctx, { resources: (tag) => fighting.has(tag), brief: (tag) => !fighting.has(tag) && !near.has(tag) }),
    ...part("provinces", () => provincesPart(ctx, view)),
    ...part("bordering", () => borderingPart(ctx, view)),
    ...warsPart(ctx),
    ...part("formations", () => describeFormations(state, index, orders)),
    ...part("settlement", () => describePeace(state, index.regions)),
    ...describeClients(state),
    ...part("occupied", () => occupiedPart(ctx)),
    ...part("alliances", () => alliancesPart(ctx)),
    ...part("envoys", () => describeEnvoys(state)),
    ...part("proposals", () => proposalsPart(ctx)),
    ...part("meetings", () => meetingsPart(ctx)),
    ...part("summits", () => summitsPart(ctx)),
    ...part("arms", () => describeArms(state)),
    ...part("atom", () => describeAtom(state, orders, index.regions)),
    ...part("withdrawals", () => [...describeWithdrawals(state, agreedWithdrawals(state, orders, index.regions)), ...describeUndone(state, orders, index.regions)]),
    // The computer governments' nuclear doctrines and escalation ladders at war, and what the dice decided for this period (engine/nuclear.ts).
    ...part("nuclear", () => describeNuclear(state, index)),
    ...describeAbroad(state, nameOf(state), index.regions),
    ...part("intentions", () => describeIntentions(state, nameOf(state), index)),
    ...part("strategies", () => describeStrategies(state)),
    ...describeJoint(state, index),
    ...part("colonies", () => describeColonies(state, nameOf(state), index)),
    ...part("movements", () => describeMovements(state, nameOf(state), index)),
    ...part("unions", () => describeUnions(state, nameOf(state), index)),
    ...describeHeadlines(state, 3),
    ...part("annals", () => describeAnnals(state, nameOf(state), index.regions)),
    ...part("diplomacy", () => ["", "DIPLOMACY THIS TURN (agreements made here should be honoured or visibly broken):", describeDiplomacy(state)]),
    // What each order names, from the engine's record: the stage that answers the orders reads it (engine/orderContext.ts).
    ...(stage === "orders" ? describeOrderContext(state, orders) : []),
    "",
    "PLAYER ORDERS FOR THIS PERIOD:",
    describeOrders(state, orders, index.regions),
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
export function buildHomePrompt(state: GameState, orders: string[], index: MapIndex, ctx = worldContext(state, index)): string {
  const relevant = [...relevantCountries(ctx)];
  const blocs = state.alliances.filter((a) => a.members.includes(state.player));
  const places = ctx.mine
    .filter((id) => state.regions[id].owner === state.player)
    .sort((a, b) => peopleIn(state.regions[b], index.regions[b]) - peopleIn(state.regions[a], index.regions[a]))
    .slice(0, HOME_PROVINCES);
  return [
    periodLine(state),
    ...describeLastPeriod(state, index.regions),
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
    ...describeMinisters(state, orders, index.regions),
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
    ...describeOrderContext(state, orders),
    "",
    "PLAYER ORDERS FOR THIS PERIOD:",
    describeOrders(state, orders, index.regions),
  ].join("\n");
}

/**
 * One stage's request: its instructions and its message. A decision stage reads its part of the engine's briefing (its
 * hot spots and the last period's corrections, engine/briefingPrompt.ts) after the state and the orders; the text needs what the decisions settled. `spots` names the hot spots the stage was asked, for the turn's log.
 */
export function stageRequest(stage: TurnStage, state: GameState, orders: string[], index: MapIndex, locale: Locale, settled?: { world: WorldPart; home: HomePart }): { instructions: string; prompt: string; spots?: string[] } {
  const ctx = worldContext(state, index);
  const needs = turnNeeds(state, orders, ctx);
  const role = roleOf(state).kind;
  if (stage === "text") {
    if (!settled) throw new Error("The text stage needs the decisions.");
    const instructions = STAGE_INSTRUCTIONS(stage, locale, state.mode, role, needs);
    // What the player confirmed may be void by what was decided since: the decisions applied ahead say so, with the report's own
    // reason (engine/warWord.ts). An apply takes seconds, so only on a turn with a yes in it.
    const voided = saidYes(state, orders) ? describeVoided(aheadTurn(state, orders, settled, [], index, new Date(state.date))?.entry.applied ?? []) : [];
    return { instructions, prompt: [buildStoryPrompt(state, orders, index, ctx), ...describeDecided(settled), ...voided, "", describePress(state), describePaper(settled, orders), ...(needs.secret ? [describeFear(state)] : [])].join(String.fromCharCode(10)) };
  }
  const briefing = briefTurn(state, index.regions);
  const plan = planTurn(state, briefing);
  const assigned = spotsByStage(state, briefing, plan);
  const spots = assigned.spots[stage] ?? [];
  const brief = describeBriefing(state, stage, briefing, assigned, correctionsFor(stage, briefing, plan, assigned));
  const instructions = STAGE_INSTRUCTIONS(stage, locale, state.mode, role, needs, spots.length > 0);
  const body = kindOf(stage) === "world" ? buildWorldPrompt(state, orders, index, ctx, stage, plan.decisions.includes("army")) : buildHomePrompt(state, orders, index, ctx);
  return { instructions, prompt: brief.length ? [body, ...brief].join(String.fromCharCode(10)) : body, ...(spots.length ? { spots: spots.map((s) => s.id) } : {}) };
}
