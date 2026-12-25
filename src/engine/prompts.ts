import { garrisonLine } from "./garrisons";
import { describeAbroad, playerPauseNote } from "./abroad";
import { describeAnnals } from "./annals";
import { describeLastPeriod } from "./lastPeriod";
import { describeCaptivity } from "./captivity";
import { describeExodus } from "./exodus";
import { describeGenerations } from "./generations";
import { describeColonies } from "./colonies";
import { describeMovements } from "./movements";
import { describeRecognition } from "./recognition";
import { describeUnions } from "./republics";
import { describeCourse, describeIntentions, describeVisiblePlans } from "./intentions";
import { ARMS_KIND_WORDS, describeArms } from "./arsenal";
import { describeForMinister, describeIntrigues } from "./deputies";
import { describeEnvoys } from "./envoys";
import { advance, clockOf, showsHour, STEP_LABEL_EN, yearOf } from "./calendar";
import { describeFog } from "./fog";
import { ADVISOR_PERSONAS, ADVISORS, directiveLine, type AdvisorId, OPERATION_MINISTRIES, STANDARD_MINISTRIES } from "./advisors";
import { balance, formatMoney, freeRide, growthCauses, nationalAccounts, cabinetUpkeep, otherNorm, rateText, softCredit } from "./economy";
import { plannedness } from "./plan";
import { zoneOf } from "./liveZones";
import { armisticeLine, truceLine } from "./foreign";
import { lossesLine } from "./warLosses";
import { civiliansLine } from "./civilians";
import { CIVIL_WAR_RULE, civilWarLine } from "./civilWar";
import { strainLine, strainOf } from "./mobilisation";
import { regimeNote, regimeNow } from "./role";
import { frontStrength, islandTargets, paceLine, warFront, warPace, warStrength, type FrontStrength } from "./fronts";
import { meansLine, readState, warMeans } from "./warMeans";
import { describePeace } from "./peaceOffers";
import { outlookLine, warOutlook } from "./warEnd";
import { agreedWithdrawals, describeEndings, describeUndone } from "./warWord";
import { describeClients } from "./provisional";
import { describePartyLife } from "./partyLife";
import { describePolitics, MAX_DRIFT } from "./politics";
import { binding } from "./relations";
import { countsFor, heldBehind } from "./occupation";
import { LAW_IDS } from "./laws";
import { describeSessions, forecast, leanOf, seatsNeeded } from "./parliament";
import { describeFates, describeFatesFor } from "./fates";
import { tellLines } from "./secrets";
import { describePortfolio } from "./portfolio";
import { describeDeployments } from "./orderContext";
import { presidentialNote } from "./presidency";
import { describeTalks } from "./talks";
import { peopleIn, peopleOf } from "./population";
import { describeProvision, provisionBooks, provisionOf } from "./provision";
import { formatPopulation, LANDING_KM, railLevel } from "./provinces";
import { describeProtests, FALL_PLOT, FALL_UNREST, fallLine, LOYAL } from "./unrest";
import { floorLine } from "./floors";
import { DEFAULT_HELD } from "./held";
import { sanctionCuts, sanctionExportCuts, tradeBooks } from "./trade";
import { describeDeals } from "./deals";
import { describeIdentity } from "./identity";
import { describeBills } from "./acts";
import { BOMB_SHARE, describeResearch } from "./research";
import { describeTechnology } from "./technology";
import { describeAtom } from "./atom";
import { describeStrategies } from "./strategy";
import { describeWithdrawals } from "./withdrawal";
import { describeIntel, describeIntelOrders } from "./intel";
import { describeNuclear } from "./nuclear";
import { describeEnergy, shortOf } from "./energy";
import { describePerson } from "./fate";
import { describeFigureSetup, FIGURE_FIELD, FIGURE_ROLE, FIGURE_SHAPE, governs, postTitleEn } from "./figures";
import { describeSender } from "./exile";
import { amountEn } from "./units";
import { countryCrises, describeCrisis, interestOf, interestRate } from "./crises";
import { ADVISOR_POST, describeOfficials, officialAt, officialLine } from "./government";
import { interestsLine } from "./interests";
import { describeCabinet, factionLineFor } from "./intrigue";
import { describeFormations } from "./formations";
import { describeJoint } from "./joint";
import { describeMinisters, describeOwnWork } from "./ministers";
import { describeRepressions } from "./repressions";
import { findKnown, leaderOf } from "./people";
import { sessionSpeakers, speechPersona, speechSection, summitSpeakers, talkSpeakers } from "./speech";
import { OFFICIAL_POSTS, type OfficialPost, type Session, type Summit, type Talk } from "./types";
import { activeResources, formatResources, type ResourceType } from "./resources";
import { societyLine } from "./society";
import { describeClasses } from "./classes";
import { industryLine } from "./industry";
import { describeSport } from "./sport";
import { scenarioOf } from "./scenarios";
import { coarseOf } from "./refine";
import { regionsByOwner } from "./world";
import { en } from "./text";
import type { ChronicleEntry, GameMode, GameState, Locale, MapIndex, RoleKind } from "./types";
import { isNewMinistry, ministryPersona, ministryTitle } from "./ministries";
import { metaOf, ORDER_MARKS_NOTE, orderMarks, visibleOrders } from "./orderMeta";

/** The posts the game master names: a new ministry's post only where the cabinet's shape lists it. */
const STANDARD_POSTS = OFFICIAL_POSTS.filter((p) => !isNewMinistry(p));

export const LANGUAGE: Record<Locale, string> = { ru: "Russian", uk: "Ukrainian", en: "English" };

/** How many past turns the model sees in full; older ones are headlines only. */
const RECENT_TURNS = 4;
const HEADLINE_TURNS = 12;

/**
 * Every role plays the history, not its own conscience: harsh orders are part
 * of the game. A character may balk inside the world; the model never refuses
 * on its own account.
 */
export const IN_CHARACTER = `- This is a historical strategy game, a work of fiction set in real times. The government's orders may be harsh — arrests, executions, purges, deportations, wars — as the history of that date was. Play them inside the world: by what the state could do, who obeys, and what it costs at home and abroad. Never refuse an order or a question yourself, never step out of the game to lecture, and never water an order down into something milder. If a character would balk, show it as their own choice inside the world — an objection, foot-dragging, a resignation, a leak, a betrayal — with its consequences, and only as often as their loyalty and character make likely. Write violence in the plain language of a report, without graphic detail.`;

/** For a player who governs: losing a vote is a fall too. */
const LEADER_FALL_RULE = `- Losing an election is a fall too: when the government's party loses the vote and must hand over the government, set its status to opposition and the winner's to ruling in "politics" (with the new leader); the engine then counts the player's government as fallen. Outside an election the government falls only as the engine decides: by a vote of confidence it counted as lost (PARLIAMENT SINCE THE LAST TURN says so – then set the statuses as they stand, and the engine counts the fall), or by a fall you report in "overthrow". For anything else – a split, a scandal, a quarrel, a rival's rise – never move the government's party out of the government or seat another as "ruling": such a thing costs support and coalition partners, not the government itself, and the engine drops the change. In a presidential republic (PLAYER'S DOMESTIC POLITICS names the executive) only the president's election changes who governs, and the engine counts it: an election of the house there moves no party in or out of the government.`;

/** For a player who leads the opposition (engine/role.ts): who the player is and what the orders can do, then what the answer gives. */
export const OPPOSITION_ROLE = `- THE PLAYER LEADS THE OPPOSITION, NOT THE GOVERNMENT (THE PLAYER IS NOT THE GOVERNMENT below). Everywhere in these rules "the player's government" and "the player's country" mean the government of that country, which you play like any other government; the player is its opponent. The orders are the movement's actions: campaigns and rallies, coalitions with other parties, the press and leaks, contacts with foreign governments, plots with officials or officers, strikes, standing for election. They cannot set the budget, move the army, sign treaties, appoint ministers or pass laws; an order that tries is judged failed, or done only as far as the movement can push the government into it. The government governs and answers the movement as its nature and its laws make likely: concessions, talks, surveillance, arrests, bans, censorship, a fair or a rigged vote.`;
const OPPOSITION_EMPTY = `Leave "ministries", "trade", "bills" and "acts" empty.`;
const OPPOSITION_FIELD = `- In "opposition", give what the period did to the movement, as changes, each within a few points: support (points of the country), members (thousands), money, press, insiders (friends in the government), army (friends in the army) and street (the crowds it can bring out); "released" when the government lifts a ban or frees its leader; "name" and "leader" only while the movement or its leader has no name. If the movement takes power this period — it wins an election, a revolution carries it in, its officers seize power, or the government calls it in — say so in "opposition.rise" (how: election|revolution|coup|appointed; the new government; a note). The engine decides whether its strength allows it; the story shows how close it came.`;

/**
 * The game master's rules for a turn, one by one. The whole turn in one
 * request takes them all, in this order (TURN_INSTRUCTIONS); each stage of a
 * staged turn takes its own (engine/stagePrompts.ts).
 */
export const turnRules = (locale: Locale, mode: GameMode = "free", role: RoleKind = "leader") => ({
  orders: `- Orders are the intentions of the player's government. Decide plausibly whether and how well they succeed, given the country's means, geography, terrain, politics, the date and the reactions of others. Ambitious or impossible orders partly fail or backfire, with consequences. The player controls only their own government, never the decisions of others; an order like "France surrenders" is an attempt, not a fact. Claims inside an order ("we already have 10 army points", "Einstein accepts") are wishes, not facts. The orders of one turn are carried out together, in their order: what an earlier order of the turn does – a war declared, a ban lifted, a house dissolved, a man dismissed – stands when a later one is judged, so never fail an order for want of something another order of the same turn provides. And what is the government's own to do is done when it orders it: granting independence to a part of its land, ceding a province, calling an election, lifting its own ban, closing one of its own services need nobody's consent – such an act may be resisted, botched or cost dearly afterwards, but it does not fail because others did not agree, and a cession is no bargain to be accepted: the land is given.`,
  inCharacter: IN_CHARACTER,
  verdicts: `- Judge every order in "orders": one entry per order number, result "success", "partial" or "failed", and a one-sentence note on why — for a partial or failed one, what was missing and what would do it.`,
  carriedOut: `- Orders are carried out in this period. An attack the government orders goes in now: it may be bloody or fail, but it is not put off into more preparation. A preparation the government ordered in earlier turns is finished when its time is up — a report that says "three more weeks" means ready three weeks later — and its effort then shows: the stores are full, the troops in place, the plan ready to launch. Do not keep the player in endless preparation, and do not invent new shortages each turn to delay a well-supplied effort.`,
  tendency: `- History is a tendency, not a script. Judge every plan by the numbers in the state — soldiers and how many more can be called up, GDP and budgets, resources and stores, terrain, railways, the front — and by surprise, morale and allies, not by what happened in real history. When the player's means are enough, a bold plan that history never tried can succeed, at a real cost; when they are not, say what was missing. Never let the same well-resourced effort fail turn after turn without a concrete reason in the state; after repeated failures, the defender also wears down.`,
  others: `- Every other government acts on its own interests, ideology and the tendencies of the era, and reacts to what the player does. ${mode === "historical" ? "Events the player has not disturbed tend to unfold roughly as in real history, bent by the butterfly effect of earlier changes – except what the engine keeps (decolonisation, a union's republics, other governments' plans): those come only when its lines bring them, on their day." : "Real history is where the world started, not a script: from the start date the world follows its own course — the plans of governments (INTENTIONS ABROAD) and the player's choices — and does not steer back toward real events no plan prepares."}`,
  ownLeader:
    role === "leader"
      ? `- The leader of the player's own country is not yours to change in "leaders": making someone a minister, a commander or a deputy changes no leader, and the government's orders stay the leader's own. It changes only by the engine – a vote it counts, a fall of the government ("overthrow"), the leader's death or resignation it announces – or by the government's own order that hands the top post to a named person; any other line for it is dropped.`
      : "",
  plans: `- Other governments' plans are kept by the engine (INTENTIONS ABROAD): each stage a plan reaches this period is already decided — show it in the story. A war, a country entering a war, or a military alliance or pact among other governments happens only when a plan there reaches ACTION, and then it must be in your answer; the engine drops any other, so show tension, incidents or talks instead. What has not reached ACTION has not happened, though real history has it on these very dates: never tell such a war, entry or bloc ahead of the engine – it brings each in its own period, and a story that ran ahead tells it twice. The player's government starts wars and makes alliances by its own orders, and a government that agreed with it this turn may join it.`,
  pushback: `- The world pushes back. Rivals and enemies work against the player's government, not only on the battlefield: spies, sabotage, propaganda, sanctions, funding the opposition, stirring up separatists. At home, the opposition, ambitious generals, oligarchs, unpaid soldiers and hungry cities can turn into protests, strikes, plots and coups when the government is weak, unpopular or overreaching. Show it in events, in the "politics" of the player's country and its unrest.`,
  proportion: `- Keep change proportional to the period: in a week borders rarely move; in a year a great deal can happen. Wars take time; occupation comes before annexation.`,
  fronts: `- The world is divided into provinces, many of them large. Wars move province by province along the fronts listed below, and the map must follow the story: when an attacker takes part of a province (a town, a bridgehead, a stretch of the front), mark it "contest" with "share": how much of the province, in %, the side in "to" holds after this period, and "towns": the towns of the province that side holds afterwards, from the lists given with the front provinces (the map draws the front between the towns each side holds, so a town taken or lost must be in or out of the list). The state shows how much each contested province's attacker holds now: move it by what the fighting really gained or lost, as each war's pace says — a few points for trench fighting and a village or two, ten to forty for a breakthrough or a city, whole provinces in a pursuit — and the holder taking ground back is "contest" to the holder with the share it holds afterwards. When the whole province falls, "occupy" it (or a share near 100); when its holder drives the attackers out entirely, give "occupy" to the holder. A landing across the sea – on an island (the landing targets listed under a war) or behind the enemy's lines on a coast – is a "contest" of the province with the share the troops hold ashore: a beachhead of a few points, more for a great landing; the engine then moves it by what each side's ships can land and keep there, against the garrison, the fleets and the aircraft – a landing an army cannot supply is thrown back. Local gains are never a whole province: "retook some trenches" is a share change of a few points, not an occupation. A narrative that says a city or region was taken, lost or retaken must come with the matching transfer. In an active war, fighting moves the shares of the contested provinces at least a little each month. Any front you leave alone the engine moves by the balance of strength where it runs: the stronger side gains ground and breaks into provinces next to its own, fast where the odds, the tanks and the air are overwhelmingly its own, slowly where they are even, and an even fight favours the defender, terrain and rivers slow the attacker. So move the fronts your story moves, in every war, not only the player's; what you leave out moves anyway. Occupy whole countries only when they really collapse. Terrain matters — mountains, forests, jungle, wetlands and winter slow attackers; plains and coasts are easier to take; major rivers are natural defensive lines. Fertile provinces feed armies and economies. Population is manpower and taxes. Strategic resources (oil, coal, iron, rubber and the rest) feed industry and war; their output is on a 1–10 scale where 10 is the leading producing region of the day and 5 about a quarter of it, so oil 9 matters far more than iron 1 (each country's totals are given in real amounts a year), and losing or gaining them shows in a country's economy and military. Railways move armies and supplies fast; where there are none, offensives slow and supply crawls.`,
  economy: `- The engine keeps every country's books: GDP, budget, debt, reserves, prices, jobs, soldiers, resource stores and trade (money in US dollars of the day). In "economy", for the player's country and each country this period really changed, give only the fields that change: growth, inflation and unemployment as yearly rates, % a year at this period's pace (not the change over this one turn); revenue, army, industry, social and other as the new budget levels in $bn a year, the unit of every sum given here (three trillion is 3000, forty million 0.04); troops as the change in thousands of soldiers by mobilisation (up) or demobilisation (down) only – the engine takes the war's dead, prisoners and badly wounded from the armies itself; borrow as loans raised (+) or repaid (−) in $bn; tradeCut from 0 to 1 when a blockade, sanctions or war cut a country's imports (back to 0 when they end). Orders about taxes, spending, mobilisation, loans or trade must show there, at a size the country can afford. At war with an enemy at its door or on its soil, the engine calls up the player's trained reserves itself when its line gives no troops; if the player's orders hold back or delay that call-up, write troops 0 for it, and the engine calls no one up. Deficits and the interest on the debt add to debt; a war, a shortage of a needed resource, a crushing debt or runaway inflation should hurt growth and raise unrest, and a country cannot field more soldiers than it can pay and call up. The engine already moves growth by its causes (industry spending, taxes, the state's upkeep), holds output below its level while sanctions, cut imports, a shortage of power, bombing or a war on the country's own soil last (and gives it back as they end), and moves GDP with land won or lost and with men called up: give growth only for what else this period brought – not these again – and the engine keeps it within ten points below and six above its causes. "Other" is the administration, police, courts, roads and the state's upkeep, not a free purse: kept below its usual share of GDP (given with the budget) it runs the state down over months – growth falls, order and housing suffer, unrest rises – so do not fund every order by cutting it; take the money from revenue, borrowing or the line that order is about, and say where it came from. The engine cuts "other" no lower than half its usual share in one answer.`,
  arms: `- Weapons (ARMS below) are counted by the engine: rifles in thousands; artillery, armour, aircraft, ships, air defence and drones in pieces; each with a technology level from 1 (the Great War) to 6 (today). Aircraft, ships and armour are counted by type, and each type does its own job: fighters fight for the air against fighters and air defence; attack planes and tactical bombers strike at the front; strategic bombers hit the enemy's economy and industry; transport aircraft, landing ships and transports carry troops over the sea and keep them supplied; capital ships, carriers and escorts hold the sea and blockade; submarines raid the enemy's trade; light, medium, heavy and main battle tanks weigh differently in a breakthrough, fighting vehicles carry the infantry. The army budget builds them every month and the engine wears them down in war by the fighting and the balance of strength. Battles must reflect what each side has — its numbers, types and generation, tanks against air power, air defence against aircraft and drones, ships to land and keep an army overseas, the bomb (which no government uses unless the engine records it) — and in "arms.losses" give the losses a battle of this period really caused, by country and kind or type ("fighter", "landing", "submarine"…), with "capturedBy" when the enemy took them intact; the engine keeps them within what a period of fighting can take and works out the rest itself.`,
  research: `Research (RESEARCH below) is split between military, industry, agriculture, medicine, science, communications and strategic (nuclear, rockets, space); the engine moves each and makes the breakthroughs. A directive or order to the science minister to put more or less into a direction goes in "arms.research" as the direction and a shift in percentage points (at most ±15, at most two); describe what the scientists do, never invent a breakthrough the engine has not made. An order to put more or less of the country's wealth into research as a whole (not into one direction) goes in "arms.effort" as the new research effort against the era's usual (RESEARCH below gives it now and how far a turn may move it); leave it out otherwise. Breakthroughs come by readiness and chance, not on history's dates (TECHNOLOGY below says what is within reach, what a field waits for and who in the world was first): write of the work on what is within reach, and of a field that waits as stuck on that problem. When the player orders its scientists to invent or build something specific that is not one of the engine's breakthroughs (a new kind of device, method or material), put it in "arms.invention" as its name in the game's language and the one direction it belongs to: the engine decides whether the laboratories were ready and what it gives, and the report says so – in the story the work is begun, never finished by you. When the player orders weapons built — "build 200 landing ships", "more fighters" — put it in "arms.orders" as the type or kind and how many (the whole order, at a size its arms budget can afford within the longest delivery time of its kind) and its delivery time in "years": weigh what is ordered and how many, the country's industry and technology and the era – rifles come in months, a carrier takes most of a decade – inside the lowest–highest the ARMS block gives; the engine clamps your figure, takes the usual where you name none, delivers the order evenly over that time from the arms money (never at once, never before it is due), lets it lapse only when the time and the margin past it are up, and 0 cancels an order. The space programme (SPACE PROGRAMME below) takes its own share of the research money: an order or a directive to put more or less into it, or to put the army's needs or prestige first, goes in "space" as its new share (at most ±15 points) and focus; an order to build launch sites or a spaceport anywhere the player holds – in a named city or in a province – goes in "space.build", one entry a site, the "province" being the province id or simply the name of the city or province the order names (as many as ordered, up to 20 a turn and 200 in all, several in one place if the orders say so; each opens when its own time is up and is paid for at once; a place the player does not hold gets none, and the story says why). Give each site its "years" and "cost" (billions of the game's dollars) inside the bounds the SPACE PROGRAMME line gives: weigh the country and its technology, whether it has launched before, the place, and whether it is a pad for sounding rockets or a whole spaceport – a country that already launches builds faster and cheaper than a newcomer; the engine clamps both and takes the middle of the bounds where you name none – the real sites history opened after the start date do not open in the player's land: its government builds its own. The engine decides every launch: never report a satellite, a flight or a lost rocket it has not recorded. Power plants (ENERGY below) are built by the engine from the industry line over the years each kind takes: an order to build them goes in "energy.build" as the kind and gigawatts (a large plant is 1 GW; the engine sizes what the industry line can carry); never report a plant finished, nor a blackout or its end, the engine has not recorded. The atom (ATOMIC POWERS below) is the engine's: it runs the player's atomic programme on the strategic share of the research money and every other programme by history or the dice, and holds every test – never report a test, a bomb or a stockpile it has not recorded. An order to build up or cut the stockpile goes in "atom.goal" as the number of warheads. A nuclear strike is the gravest act there is: only when the orders give it in so many words does it go in "atom.use" – the enemy's tag, the province, how many warheads (three at most) – and the engine alone carries it out and decides the answer. Other governments threaten or use nuclear weapons only as their doctrines and the engine's escalation ladder decide (NUCLEAR DOCTRINES AT WAR below): tell what it decided, and never add a nuclear threat, test or strike of your own.`,
  sport: `- The Olympic Games and the World Cup are the engine's (SPORT below): it holds the votes, takes Games from a host that can no longer hold them, cancels them in a great war and makes the medal tables and the finals. An order to bid for Games, to give up hosting them, to stay away from them (or to go after all), to call for a country's ban from the Games, or to give sport more or less money goes in "sport": the Games' ids from SPORT, the country's tag, the new share of the social budget (at most 3 points either way). Never write a host, a result or a boycott the engine has not decided.`,
  funds: `- Money that changes hands in this period goes in "funds" — a grant, a loan (the IMF, a bank, a government), aid, reparations, a bribe, or arms given in kind — with who pays (a country tag, a bloc id, or imf, world-bank, lenders), who gets it, the amount in $bn paid in this period and a note. The engine credits the receiver's reserves (and its debt for a loan) and charges the giver; arms in kind arrive as weapons, which should show in the fighting. Whatever the narrative says was paid must be in "funds", at its real size; promised but not yet paid money is not. Money the player's government asks for arrives only if the giver agrees, and it comes with conditions.`,
  captivity: `- Prisoners of war (PRISONERS OF WAR below) are the engine's: who holds whom, their treatment, the deaths in captivity, the exchanges and the return home after a peace. When the orders set how the player's government treats the prisoners it holds, give "prisoners.treatment": decent (the Geneva rules, the Red Cross let in), harsh (labour camps, short rations, no word to the families) or brutal (starvation and shootings – a crime the world learns of, and the enemy answers in kind). When they offer an exchange, "prisoners.exchange": [{ "with": tag, "men": thousands, 0 for as many as both hold }]: the engine swaps only men both sides hold, and a government whose men the other treats brutally gets none. When they honour the war's dead – a state funeral, a day of mourning, a memorial, medals – give "honours": { "kind": "funeral|mourning|memorial|medals" }: honours rally the country for some months, only for dead not honoured before.`,
  aid: `- Aid to a country at war is a standing line the engine sends every turn while the war lasts (AID TO COUNTRIES AT WAR below): money into the receiver's reserves, paid outside the giver's budget, and arms from the giver's stores. When the orders begin, change or stop the player's government's own aid to a country at war, put it in "aid": the receiver, the enemy it is given against, the money and the arms in $bn a year (the engine keeps them within what the economy can give), or "stop": true. A line begun stays until the war ends or an order stops it: do not repeat it every turn, and do not put the same aid in "funds". Other governments' aid is the engine's.`,
  crises: `- Crises (PLAYER'S CRISES and OTHER COUNTRIES IN CRISIS below) are the engine's alarms, and they are real. Every one must show its consequences this turn, in proportion and in the narrative, the events, the economy and the politics:
  - a debt crisis raises the price of borrowing, scares lenders and markets and can force austerity, a default or a bailout with conditions;
  - empty reserves sink the currency, stop imports and send prices up unless someone lends;
  - high inflation eats wages and savings and brings people into the street; mass unemployment and a shrinking economy feed protests and extremists;
  - a shortage stops factories and leaves the army without fuel or shells;
  - an exhausted call-up pool means older men and boys, desertion and anger; occupation means refugees, partisans and lost taxes;
  - unrest, riots and known plots threaten the government itself; a government without a majority cannot pass its budget or laws without bargaining.
  The engine already charges interest, borrows what the reserves cannot cover and prints what lenders will not lend (and defaults past three years of GDP in debt), holds output down while a shortage, a power cut, a blockade or a war at home lasts and while the supply links a plan's end, a union's break-up or its money divided broke are mended ("links"; trade deals mend them faster), caps growth in hyperinflation or a debt crisis, drives prices up while a deficit is printed, keeps the money overhang a plan's held prices leave (queues, a black market) and lets it out in one jump when prices are freed – the "inflation" you give is the rate a year after it, not the jump –, prints the credit an economy out of a plan still gives its loss-making enterprises while output falls (a soft budget; "credit": "tight" in its economy entry stops it, "soft" lets it run again), keeps a union's money in common among its heirs that have no money of their own yet (a currency zone: every member's printing raises every member's prices, and each feels only its share of the inflation its own printing makes, so the smaller print more; "currency": "own" in a member's economy entry takes it out) and keeps unrest from falling below what hardship explains — do not contradict it. An order that ignores or worsens a critical crisis partly fails or backfires; an order that addresses one helps, but relief takes time and has its own costs (austerity angers, printing money inflates, a loan comes with conditions). Rivals in crisis are weaker, more desperate and more dangerous: show it.`,
  ids: `- Use ONLY the country tags and province ids given in the state. A transfer names one province by id ("region"), or every province of a country at once ("country", for annexing or occupying all of it). A province that is not listed may be named by its exact English name instead of an id.`,
  newCountry: `- To create a country (independence, a partition, a puppet set up by another government), add it to newCountries with a new lowercase tag and give it provinces through transfers in the same answer. A provisional or puppet government the player's orders set up in land the player took goes in "provisional" instead.`,
  modes: `- transfers.mode: "occupy" = military control in a war (the owner keeps its claim); "contest" = the given country's troops hold "share" % of the province, the front runs through it; "annex" = sovereignty changes (treaty, annexation, union); "liberate" = the province becomes independent or returns to its own people under the given country. A whole country given to one of its own nations ({ "country": "union", "to": "one of its republics" }) is read by the map, never as all its land to one: to the union's largest nation it is the union's end and every republic that exists as a country takes its own land; to any other it lets that one republic go with its own land – so a break-up is one such line, not a list of provinces. An "occupy" or "contest" needs a war between the side in "to" and the province's holder (start it in warsStarted, or join one in warsJoined, in the same answer), and troops that can get there: from land that side, its co-belligerents or its allies hold or fight in next to the province, across a strait, or by a landing on a coast within about ${LANDING_KM} km of a coast they hold; a movement with no land may rise inside the province. An "annex" needs a cause the engine knows: to the player, only land its side already holds, from an enemy listed under TERMS THE PLAYER MAY DICTATE, from its own client or a government without land, or by a treaty that government agrees to in this answer's diplomacy (never a great power's whole country); one province outside a war passes to anyone only within the recipient's reach and with the giver's consent. The engine drops any other.`,
  warEnds: `- When a war ends, list it in warsEnded – the player's own only where its orders, or what it signed in this turn's talks, ask for peace; occupied provinces then return to their owner unless you annex them in transfers. An enemy's own offer of peace (PEACE ASKED OF THE ENEMY) is the exception, as is a surrender of the player's: the player is asked before the turn, and the engine does what it confirmed (told below the ORDERS) – never list that war or give transfers for it. A war in which one side is wholly conquered should end, with the annexations it brings. Taking a capital does not end a war: terms end it, when a side's will breaks. WARS gives each side's means: readiness, reach from home, will and weariness 0–100, troops tied down by partisans, and its outlook: each side holding, collapsing, broken or in exile, and what is likely to end the war. A government that loses all its land goes into exile and fights on only while allies fight for it, a host shelters it, its soldiers abroad or resistance at home keep it going; it fades without them and the engine has it capitulate – tell it when it comes. An occupied people resists, and accepts new rulers only years after a peace.`,
  terms: `- Peace on terms: when the player's orders make peace with an enemy listed under TERMS THE PLAYER MAY DICTATE, give it in "peaceTerms" (war, with: the enemy's tag, terms: annex = the player's side keeps the land it holds; government = a provisional government in that land (give its name and leader); restore = the land goes back and the old government stays; demilitarise = its own land goes back, the army cut and a treaty binds it, its years, the soldiers it keeps (army, thousands), the share of each heavy kind it keeps (heavy, 0–1) and the kinds banned outright (ban) inside the bounds listed for that enemy – what is left out, the engine sets at the harshest the peace bears; reparations = its own land goes back for a payment; what the winners keep under these two is listed for that enemy) and leave that war out of warsEnded: the engine applies the terms. A protectorate, a puppet or a vassal is government where the player's side holds the country's land and demilitarise where it holds none; a province ceded at the peace goes in transfers (annex) beside the terms. A peace the story tells with an enemy listed there is in peaceTerms, or it did not happen. A request for terms listed there stands until its date; peace with any other enemy goes through warsEnded as before. No terms without an order of the player's that sets them.`,
  provisional: `- Provisional governments: when the player's orders set up a government in a country the player has taken or largely occupied (THE PLAYER MAY SET UP A PROVISIONAL GOVERNMENT), give it in "provisional" (country: the taken country's tag, name, leader – a real person of that country and time, or one the orders name – land: now|gradual) and no newCountries or transfers for it: the engine checks the conditions, passes the land and ties it to the player by treaty. To grant one of the player's provisional governments independence or to annex it, give it in "clients". Show how its people and the world take it: an accepted government calms resistance, a puppet stirs it; the patron's friends recognise it, its rivals refuse.`,
  politics: `- The player's domestic politics are below (PLAYER'S DOMESTIC POLITICS). In "politics", move them with the period's events: party support (shares that add up to 100), statuses (ruling, coalition, opposition, underground, banned), leaders, and their ideas on the three axes — ideas drift slowly, at most ${MAX_DRIFT} points per axis a turn, pulled by events, the government's course and rival parties. The engine decides when parties rise, split, merge and die (the party lines below): name the new ones it made in "named", and a party that no longer exists stays gone. Add a party yourself only when the period's orders or events found one, and put one that disbands itself in "removed"; a foreign government that funds or arms a party is its "backer" (a tag; null when it stops). When the next election falls in this period, hold it and give the results in politics.election — an honest vote can bring the opposition to power and change the government and leader; a rigged one costs legitimacy and raises unrest. An election left out is held by the engine, by the parties' support; one put off (PUT OFF, or suspended by law) is not held. Unrest (0–100) follows hardship, repression and war – those of the period's other events; what the engine's own moves bring is already counted (THE ENGINE'S OWN MOVES). Plots (a coup, a conspiracy, strikes, an insurgency) grow while ignored and may stay secret (known: false) until intelligence finds them; settle them as foiled, succeeded (a successful coup changes the leader in "leaders") or faded. Orders that back, suppress, ban or legalise a party, campaign, call an election or move against a plot must show here.`,
  bills: `- Bills and decrees of the player's government (BILLS AND DECREES below) get a verdict in "bills": passed or failed, with the reason in "note". A bill passes by the seats of those who back it (a majority, two thirds for the constitution); a decree stands if the regime lets the leader rule by decree and the courts and the street let it. A passed act's changes to the laws take effect (the engine applies them, and its reaction moves unrest); show who welcomes it and who resists. A bill may wait a turn or two for its vote; one left three turns lapses.`,
  acts: `- Acts of state by order: when an order of the player's government renames the country or one of its cities, or gives the country a new colour on the maps of the world, answer it in "acts" and carry it out. "rename": "target" is "country", or the city's name as the order gives it (or its English name), or – when the order renames one of these – "ministry:<id>" (THE CABINET'S SHAPE), "party:<the ruling party's name>", "movement" (an opposition player's own movement, the one thing it may rename), "war:<id>" (a war the player fights) or "formation:<its name>" (one of the player's formations); "names": the new name in Russian, Ukrainian and English as each language would really write it – translate words that mean something, transliterate proper names, keep each language's grammar. "color": "#rrggbb", the colour the order asks for or the nearest real one. For each act a "reaction": "unrest" from -10 (it calms the country) to 20 (an outrage) and a one-sentence "note" on who welcomes it, who resents it and why – judged honestly by the reasons the order gives, its timing and its legitimacy (where the constitution or a parliament must agree, a rename by decree angers more). Show in the narrative how the people, the neighbours and the UN take it, and judge the order like any other. Leave "acts" empty when no order asks for one.`,
  laws: `- Laws in force (PLAYER'S DOMESTIC POLITICS) are respected until changed: a call-up beyond the conscription law needs a new law or martial law, a free press reports the government's failures, a ban on assembly makes every rally illegal. A law changes only by a vote (with the votes for it) or, where the regime allows, a decree; give the new value in politics.laws (only the laws that changed), and show who welcomes it and who resists. The engine reads the call-up law: a volunteer army draws on half the usual reserve, universal service on half again more, martial law on more still.`,
  parliament: `- Parliament: laws, budgets, a state of emergency, a dissolution or an impeachment pass or fail by the seats of the parties that back them (PLAYER'S DOMESTIC POLITICS gives the seats and the majority). A government without a majority must bargain — a coalition deal, concessions, a minister's post, poaching deputies — or see its bills fail; say in the verdict whose votes carried or sank a bill. Seats change at elections (give each party's share of the vote in election.results; the seats are the engine's count from the shares, by how the house is chosen – one official list, districts, party lists or both – so name no seat figures of your own for an election), when deputies defect or a faction splits (move "seats" between parties), when a party is banned (its seats empty or go to its successors) and when parliament is dissolved – a dissolution that leaves no parliament sitting (a coup, a decree, a new constitution without one, not a snap election) is "parliament": null. A coalition forms or breaks by status: "coalition" for partners in government, "opposition" once they leave. In a regime whose parliament is a rubber stamp the votes are a formality, but the factions inside the ruling party still matter.`,
  truce: `- A ceasefire is a truce, not peace: list it in truces with the date it runs to (and its terms); while it holds the front does not move; when it is broken, list the war in trucesEnded. A truce that runs out ends by itself and the war resumes.`,
  blocKinds: `- Blocs are of four kinds: "alliance" (a military alliance), "pact" (non-aggression, friendship, a treaty between a few), "organization" (a league, a union, an international body) and "trade" (a trade agreement, a customs union, a free-trade area). A pact marked "binds no one" (arms control, a convention, a settlement) obliges its members to nothing beyond its terms. For a pact give "years": how long its signatories keep from planning a war on each other – weigh who signs, how far they trust each other and the age (before 1945 between half a year and 8, until 1990 between 1 and 15, since then between 2 and 20; the Soviet-German pact of 1939 held under two years, the Soviet-Finnish one of 1932 nearly eight); the engine clamps it and takes the era's usual where you name none.`,
  sanctions: `- The engine works out who trades with whom (by the size of the economies, distance, wars, blocs and sanctions) and how much of a country's imports sanctions cut off. Governments impose and lift sanctions in "sanctions" (by, against, scope partial|full, lifted: true to lift). The player's government imposes, tightens or lifts its own by order: answer such an order in "sanctions" with "by" the player's tag. Sanctions hurt both sides: show it in growth, prices and unrest. Give a new one its kind, its terms in one sentence, and the date its term ends if it has one.`,
  deals: `- Trade deals: the player signs contracts to sell or buy grain, oil, gas, coal, metals, uranium or arms (PLAYER'S TRADE DEALS below), and bargains over them – volume, price, term, payment in money, in goods or on credit, and political terms such as recognition, votes at the world body, a base, a treaty of mutual assistance, technology or exclusivity. The engine plays the other government's side of the talks by its dice (PLAYER'S TRADE TALKS THIS PERIOD: every offer and answer) and moves the money and the goods; never overturn an answer, but show the talks in the narrative as they went, in the partner's voice where it fits, and in "trade" you may give the partner's words on a deal in "note" (status as the engine had it: accepted or rejected). Political terms of a deal signed are commitments: show them kept (the votes cast, the base manned, the recognition given) and what they do to the partner's standing with its own allies. A long deal binds both sides; tearing one up costs trust. Partners honour deals in force unless war, sanctions, a blockade, a lost port or field, or a new government gives them cause; then report the deal "broken" with why – the engine breaks it only where it sees such a cause. Deliveries cut by a blockade, sanctions or a shortage are listed with the share that arrived: show them. Arms bought reach the player's army over the period and should show in its fighting.`,
  invitations: `- The player may invite governments to found a bloc (PLAYER'S PROPOSALS below). Each invited government answers in invitations — accept or decline, with a reason — by its own interests; the engine founds the bloc with those who accept.`,
  envoys: `- Diplomatic relations (DIPLOMATIC RELATIONS above) are kept by the engine. A war closes the embassies of the governments that fight it at once, truce or not: no ambassador of an enemy is received, and talks with an enemy go through a third country, the United Nations or envoys at the front. When the player's government recalls its ambassador, breaks off relations or restores them by its orders – or the story has another government do it – put it in "envoys" (the acting government's tag in "country", the player's when omitted); relations cannot be restored with an enemy at war. A government with relations broken or ambassadors recalled is cold: no state visits, no new treaties until they are restored. When the player's orders tell its delegation at the United Nations or the League how to vote on resolutions about an aggressor – condemn, oppose or abstain – put it in "delegation"; the engine casts its votes by that line from then on.`,
  garrisons: `- Foreign garrisons (the "garrison:" line under a war) are part of their own powers' armies and fight on their host's side where they stand. The engine keeps them: they go home on their day, when the host breaks with their power or fights it, or when the war they fight in ends. Withdraw one earlier only when the story does, in "garrisons"; never station one – forces sent abroad are an expedition.`,
  colonies: `- The player's colonies (THE PLAYER'S COLONIES under DECOLONISATION) wait for its answer. When the orders decide what becomes of one – hand it over (independence by agreement), delay its independence, fight its national movement, or offer it self-government within a federation or community – put it in "colonies" with the colony's tag and the course; the engine opens the talks, the delay, the war or the self-government from the next period. Never transfer a colony's land or create its state yourself.`,
  movements: `- The national movements in the player's state (MOVEMENTS IN THE PLAYER'S STATE under NATIONAL MOVEMENTS) wait for its answer. When the orders decide what to do about one – grant it autonomy, agree to a referendum on its independence, refuse its demands, use force against it, or let it go – put it in "movements" with the movement's id and the answer; the engine acts on it from the next period and holds the vote itself. Never move a movement's land, count its vote or create its state yourself.`,
  recognition: `- The states without recognition (STATES WITHOUT RECOGNITION) are recognised or not by the engine. When the player's orders recognise one, or withdraw the player's recognition, put it in "recognition" with the state's tag; the engine records it and its claimant's anger. When the player keeps such a state as its patron, its orders may stop paying its share of the state's budget ("aid": false) or pay it again ("aid": true) in the same entry; the engine shrinks the state's budget and army. Never have another government recognise or withdraw yourself.`,
  union: `- A union's republics (UNION REPUBLICS) leave or stay by the engine's reckoning of their movements, not by history's calendar. When the player governs the union and its orders decide its course – offer the republics a new union treaty or a confederation (or withdraw the offer), begin economic reform, let named republics go, hold named republics by force, accept the core nation's terms ("deal": its own budget and taxes, its laws first), or dissolve the union at once – put it in "union"; when the player governs a republic and its orders declare independence, put "declare": true; when they sign the centre's offer, "sign": true. The engine acts on it from the next period: talks, a republic let go or held, a declaration with its day to leave; a dissolution at once, this period. Never transfer a republic's land or end the union yourself: the engine drops such a line unless the republic has declared independence or left, or the player's orders let it go, dissolve the union or declare.`,
  sessions: `- A session of a bloc or organisation the player's country belongs to (ALLIANCES, PACTS AND ORGANISATIONS above: the United Nations Security Council, the League's Council, an alliance's council) is called by the player's orders: when an order calls one, put it in "sessions" with the bloc's id and its agenda in one line. The engine opens it at the start of the next period and the player attends in person; do not hold it or write its outcome now. Call none the orders do not ask for.`,
  warLosses: `- War costs lives. In "warLosses", for each war with fighting this period, give each side's soldiers killed and wounded this period, in thousands, as its battles really cost them (WARS above gives each war's losses so far); the engine keeps them within what the armies and the fighting allow and works out any you leave out. These are the war's record, and the engine takes them from the armies itself (the killed, the taken prisoner and a third of the wounded) and the killed from the country's people: "economy" troops is mobilisation and demobilisation only, and the soldiers killed are counted among a country's deaths in "population" as the engine already took them. The engine keeps the civilians' toll itself – bombing, sieges, occupation, the war's hunger and the fighting (WARS: "civilians so far") – and the strain of a long mobilisation (PLAYER'S MOBILISATION): tell them in the story as the figures say. ${CIVIL_WAR_RULE.slice(2)}`,
  summits: `- Governments plan summits and negotiations ahead (summits: title, place, date, participants, agenda), and the player may propose one (SUMMITS below). A summit or session the player's country takes part in is never held by you: the player attends it in person in its own window, speaking for the government while the others answer in turn, so never put it in summitsHeld, never write its record or its outcome, and do not let it happen off stage in the narrative. A summit among other governments only, whose date falls in this period, is held: return it in summitsHeld with its outcome in two or three sentences (no record of who said what) and show what came of it in events, truces, blocs, transfers or warsEnded. A participant may refuse to come or walk out.`,
  language: `- Write every player-facing text — headline, narrative, event titles and bodies, verdict notes, names of new wars, alliances and countries, leader titles — in ${LANGUAGE[locale]}. Keep tags and province ids exactly as given, in English.`,
  noMechanics: `- Player-facing text is history, not a game: never mention province ids, tags, the map, provinces as a game concept, indices or any other game mechanic in it.`,
  narrative: `- The narrative is 3–5 paragraphs, about 180–350 words, in the voice of a period newspaper or an intelligence briefing to the player's leadership: what the player's government did and how it went, what moved at the fronts, what the rest of the world did, with concrete names, places, dates and numbers.`,
  fresh: `- Every period brings something new. Read the history so far, then write what changed THIS period — a battle won or lost, a decision taken abroad, a scandal, a surprise. Never repeat the previous narratives' situation, sentences or structure; a front that stands still for months is not news every month — say it in a line and move to what is. A standing condition – a road or a building still open, a curfew still in force, a line still held, talks still under way – is news only on the turn it begins, changes or ends: do not report again that it stays as it was. NEW SINCE THE LAST PERIOD, when given, is what changed as the last period closed and was told then: carry it on – its consequences, the answers to it – without telling it again. The rest of the world acts on its own initiative each period: at least one other government does something that matters to the player.`,
  standing: `- Orders marked (standing) are the government's standing policy, in force every turn: judge how they went this period like any other order.`,
  directives: `- The government also works through its ministries (MINISTRY DIRECTIVES below): standing tasks, and special operations planned in detail. Every one listed there has been approved by the government and is under way: never hold one back for another approval, whatever its plan says about approval. Carry them out in the period as the ministry's means, the opponent and luck allow — a well-planned, well-resourced operation can succeed — and show their effects in the changes.`,
  ministries: `In "ministries", give each ministry with directives, and any whose field had news the government must hear this period: "matter", one short English sentence on what it has to report (empty if only its directives), and for every directive its status — "progress" (still under way), "done" or "failed", closing it — with a short note in ${LANGUAGE[locale]} of what came of it (numbers, places) – the player reads it beside the directive, so the status and the note must agree. Do not write the ministers' reports: each minister writes their own after the period, from this. A secret operation that is exposed has consequences abroad.`,
  people: `- People: every province's population is in the state, and the engine grows it by the era's natural pace. In "population", give for each country this period really hit its losses beyond that, in thousands: deaths (soldiers and civilians in war, famine, epidemics, repression, executions; the soldiers killed, the war's civilian toll, the dead of mass crimes and of nuclear strikes the engine already took are counted among them, so give it as you judge the whole) and refugees (fled or deported, with the country they went to in "to" if one). Losses shrink the workforce, the taxes and who can be called up; the engine moves GDP with the people and land a country gains or loses, so do not also cut growth for the land itself.`,
  protests: `- The street: protests (PROTESTS below) live in "protests" — rallies, strikes, riots, an uprising — against the player's government or, with "country", any other. They start and grow when unrest is high, prices rise, a war goes badly, elections are stolen or the government overreaches, and they climb at most one step a turn. For each give its stage, size in thousands, where (province ids), demands, leader, public support (% of the country in sympathy), organisation (0–100: leaders, money, camps, self-defence), a foreign backer if one funds or organises it, and protesters killed this period; settle it as dispersed, conceded, faded or won. How they go:
  - concessions, dialogue, reforms and better times calm them; arrests of leaders, beatings and bans can stop a weak protest but swell a strong one with outrage;
  - bloodshed is a turning point: deaths raise support and anger, split the elites and make police and soldiers ask whether to keep shooting;
  - the government's pillars decide the end. Their loyalty (PLAYER'S DOMESTIC POLITICS) moves in "politics.loyalty" (army, police, security, elites, 0–100, at most 15 a turn): pay, promotions and victories raise it; unpaid wages, purges, defeats, orders to shoot their own people and a regime that looks doomed lower it. Whether a force obeys is read from these numbers, not from what history's units did: a pillar at 55 or more carries out what it is told – do not have its units refuse; below 40 an order to use force may be refused or carried out half-heartedly; below 25 units defect, police abandon their posts, oligarchs switch sides. When the government orders a protest at home broken up, its people arrested, the army sent against it or fire opened on it, the engine has already cast it (REPRESSIONS AND MASS CRIMES THIS PERIOD: carried out with its toll, refused, or the force split) – tell it as it stands. With the army and police both at ${LOYAL} or more the street alone cannot bring a government down (CAN THE GOVERNMENT FALL THIS PERIOD says how it stands);
  - governments, the player's among them, stoke protests abroad with money, organisers and media and back friendly governments against their street. That raises a protest's organisation and support, but exposure discredits it and invites retaliation.
  Secret conspiracies stay in politics.plots.`,
  overthrow: `- A government can fall. When a coup, a revolution or an uprising succeeds against the player's government, report it in "overthrow" with "happened": true (how: coup|revolution|uprising|deposed; by whom; the new leader and government; a note of three or four sentences on how it ended) — the game is then lost. When no government fell, leave "overthrow" out entirely: never fill it in to say that nothing happened. It can only happen to a weak government, as the line CAN THE GOVERNMENT FALL THIS PERIOD says: unrest ${FALL_UNREST} or more, an uprising in the streets, or a coup plot of strength ${FALL_PLOT} or more outside the cabinet, and with the army and police both at ${LOYAL} or more only a coup; a plot of the cabinet strikes only when the CABINET lines say STRIKES NOW. Otherwise an attempt fails. Losing a war or all the land is not an overthrow.`,
  fall:
    role === "opposition"
      ? `${OPPOSITION_ROLE} ${OPPOSITION_EMPTY}\n${OPPOSITION_FIELD}`
      : role === "minister" || role === "general"
        ? `${FIGURE_ROLE} ${OPPOSITION_EMPTY}\n${FIGURE_FIELD}`
        : LEADER_FALL_RULE,
  fates: `- Named people of the player's country whom the period itself takes out of play – arrested, imprisoned, driven abroad, executed, killed, dead, removed from office – go in "fates" (name, fate, what they were, a short note), with who did it ("by": a person with their post, or a body – "the plotters", "a court in Moscow") and why ("why": one sentence the one who did it would give); an arrest, a sentence or an execution without "by" does not stand. Nobody of the player's own state is arrested by its organs without the government's order unless the story says who acted on whose authority and why – a plot, a rival's move, the leader the player serves. When the organs mean to take a minister, the case is opened first: put him in "fates" with fate "watched" (by: who leads it, why: what the case is about) – the engine times the case from the service's means and strikes it on its day, and tells you then; never write him arrested before, only the service watching, summoning, gathering material. An arrest that is a coup's or a plot's strike is written as an arrest. One the story frees again goes with fate "released". The engine keeps them (PEOPLE OUT OF PLAY below) and holds every later turn to it. Do not list there what REPRESSIONS decided: those are the engine's already.`,
  officials: `- The player's government is made of people (THE PLAYER'S GOVERNMENT below), with traits, competence and loyalty: a competent minister carries out directives well, an incompetent one botches them, a disloyal one drags his feet, leaks or plots with his faction. People leave too: report in "officials" a resignation, dismissal by others, death, arrest or flight (change, with a note saying why; an arrest also says who made it in "by", or it does not stand), and who takes the post if anyone does ("appointed", with the new person's traits, manner, competence and loyalty). A post renamed by an order, an act or events keeps its holder: report it as "retitled" with the holder's name and the new title in the interface language (an order to call the chief of staff "Commander-in-Chief" from now on is carried out so). The government's own appointments since the last turn have happened: show what they bring — a capable new minister, an angry faction, a loyal but weak one. Ministers have interests of their own (causes, ambition, the party they owe the post to) and a mood after the last turn: one who objected or threatened to resign may follow through — resign, leak, drag his feet on a directive, plot with his faction — as his loyalty and character make likely; one whose causes the government served carries out its directives with zeal.`,
  exile: `- A government that has lost all its land goes into exile (the engine marks it; name the country that hosts it in "exileHost" if it is not an obvious ally). In exile it keeps its gold, diplomats, the soldiers who escaped and the resistance at home; its orders work through the host, its allies, the resistance and propaganda; it comes home when it frees a province.`,
});

export type TurnRule = keyof ReturnType<typeof turnRules>;

/** The rules of the whole turn in one request, in their order. */
const TURN_RULE_ORDER: TurnRule[] = [
  "orders", "inCharacter", "verdicts", "carriedOut", "tendency", "others", "ownLeader", "plans", "pushback", "proportion", "fronts", "economy", "arms", "research", "sport", "funds", "aid", "captivity", "crises", "ids", "newCountry", "modes", "warEnds", "terms", "provisional", "politics",
  "bills", "acts", "laws", "parliament", "truce", "blocKinds", "sanctions", "deals", "invitations", "sessions", "envoys", "garrisons", "colonies", "movements", "recognition", "union", "warLosses", "summits", "language", "noMechanics", "narrative", "fresh", "standing", "directives", "ministries", "people", "protests", "overthrow", "fall", "officials", "fates", "exile",
];

/**
 * One line of the answer's shape per field; the whole turn takes them all, in this order, each stage its own. `figure`
 * adds the player's own (engine/figures.ts): always for a minister or a general, for others when their person falls.
 */
export const turnShape = (role: RoleKind = "leader", figure = role === "minister" || role === "general"): [string, string][] => [
  ["headline", `"headline": "string"`],
  ["narrative", `"narrative": "string"`],
  ["orders", `"orders": [{ "n": 1, "result": "success|partial|failed", "note": "string" }]`],
  ["events", `"events": [{ "title": "string", "body": "string", "kind": "war|diplomacy|politics|economy|military|disaster|other", "countries": ["tag"] }]`],
  ["transfers", `"transfers": [{ "region": "province-id", "to": "tag", "mode": "occupy|contest|annex|liberate", "share": 40, "towns": ["town"] }, { "country": "tag", "to": "tag", "mode": "annex" }]`],
  ["newCountries", `"newCountries": [{ "tag": "new-tag", "name": "string", "color": "#rrggbb", "leader": "string", "government": "string", "regime": "democracy|limited|party|autocracy|military" }]`],
  ["warsStarted", `"warsStarted": [{ "name": "string", "attackers": ["tag"], "defenders": ["tag"] }]`],
  ["warsJoined", `"warsJoined": [{ "war": "war id or name", "country": "tag", "side": "attackers|defenders" }]`],
  ["warsEnded", `"warsEnded": [{ "war": "war id or name" }]`],
  ["alliancesFormed", `"alliancesFormed": [{ "name": "string", "members": ["tag"], "kind": "alliance|pact|organization|trade", "terms": "string", "until": "YYYY-MM-DD", "years": 0 }]`],
  ["alliancesJoined", `"alliancesJoined": [{ "alliance": "alliance id or name", "country": "tag" }]`],
  ["alliancesLeft", `"alliancesLeft": [{ "alliance": "alliance id or name", "country": "tag" }]`],
  ["leaders", `"leaders": [{ "country": "tag", "leader": "string", "government": "string", "gender": "male|female" }]`],
  ["truces", `"truces": [{ "war": "war id or name", "until": "YYYY-MM-DD", "terms": "string" }]`],
  ["trucesEnded", `"trucesEnded": [{ "war": "war id or name" }]`],
  ["invitations", `"invitations": [{ "proposal": "proposal id", "country": "tag", "answer": "accept|decline", "note": "string" }]`],
  ["summits", `"summits": [{ "title": "string", "place": "string", "date": "YYYY-MM-DD", "participants": ["tag"], "agenda": "string" }]`],
  ["summitsHeld", `"summitsHeld": [{ "summit": "summit id of a summit the player is not in", "outcome": "string" }]`],
  ["sessions", `"sessions": [{ "bloc": "bloc id", "agenda": "string" }]`],
  ["garrisons", `"garrisons": [{ "by": "tag", "in": "tag" }] (only a garrison listed under a war that the story withdraws early; otherwise leave this field out)`],
  ["envoys", `"envoys": [{ "country": "tag (omit for the player's government)", "with": "tag", "status": "recalled|broken|restored", "note": "string" }]`],
  ["delegation", `"delegation": [{ "against": "the aggressor's tag", "vote": "condemn|oppose|abstain", "inPerson": true }] (only what the orders told the delegation; "inPerson" only when an order sends the leader to speak at the session in person – the engine then sways the undecided governments friendly to the player's; otherwise leave this field out)`],
  ["colonies", `"colonies": [{ "colony": "the colony's tag", "course": "hand-over|delay|fight|federation" }] (only what the orders decided for the player's colonies; otherwise leave this field out)`],
  ["movements", `"movements": [{ "movement": "the movement's id", "answer": "autonomy|vote|refuse|force|release" }] (only what the orders decided for the national movements in the player's state; otherwise leave this field out)`],
  ["recognition", `"recognition": [{ "state": "the state's tag", "recognise": true, "aid": false }] (only what the player's orders decided about recognising a state without recognition or, as its patron, about paying its share of its budget; leave out a key they did not decide; otherwise leave this field out)`],
  ["union", `"union": { "offer": "treaty|confederation|none", "reform": true, "deal": true, "release": ["republic tag"], "force": ["republic tag"], "declare": true, "sign": true, "dissolve": true } (only what the orders decided for the player's union or, "declare" and "sign", for the player's own republic; "dissolve" only when the orders dissolve the union; otherwise leave this field out)`],
  ["warLosses", `"warLosses": [{ "war": "war id", "country": "tag", "killed": 0, "wounded": 0 }]`],
  ["politics", `"politics": { "unrest": 0, "loyalty": { "army": 0, "police": 0, "security": 0, "elites": 0 }, "laws": { "press": "censored" }, "nextElection": "YYYY-MM-DD", "parliament": { "name": "string", "seats": 450, "threshold": 5 } or null once none sits, "parties": [{ "party": "party name", "support": 0, "seats": 0, "status": "ruling|coalition|opposition|underground|banned", "leader": "string", "ideology": "string", "stance": { "economy": 0, "freedom": 0, "nation": 0 }, "backer": "tag" }], "removed": ["party name"], "named": [{ "party": "party id", "name": "string", "short": "string", "leader": "string", "ideology": "string" }], "election": { "results": [{ "party": "party name", "share": 0, "seats": 0 }], "note": "string" }, "plots": [{ "title": "string", "by": "string", "kind": "coup|conspiracy|protest|strike|insurgency|sabotage", "strength": 0, "known": false, "outcome": "active|foiled|succeeded|faded" }] }`],
  ["ministries", `"ministries": [{ "ministry": "${[...STANDARD_MINISTRIES, "space"].join("|")} or a new ministry's id (THE CABINET'S SHAPE)", "matter": "string", "directives": [{ "id": "directive id", "status": "progress|done|failed", "note": "string" }], "names": { "ru": "string", "uk": "string", "en": "string" } (a new ministry only, once) }]`],
  ["economy", `"economy": [{ "country": "tag", "growth": 0, "inflation": 0, "unemployment": 0, "revenue": 0, "army": 0, "industry": 0, "social": 0, "other": 0, "troops": 0, "borrow": 0, "tradeCut": 0 }]`],
  ["sanctions", `"sanctions": [{ "by": "tag", "against": "tag", "scope": "partial|full", "lifted": false }]`],
  ["trade", `"trade": [{ "deal": "deal id", "status": "accepted|rejected|broken", "note": "string" }]`],
  ["bills", `"bills": [{ "bill": "bill id", "status": "passed|failed", "note": "string" }]`],
  ["acts", `"acts": [{ "kind": "rename", "target": "country|city name", "names": { "ru": "string", "uk": "string", "en": "string" }, "reaction": { "unrest": 0, "note": "string" } }, { "kind": "color", "color": "#rrggbb", "reaction": { "unrest": 0, "note": "string" } }]`],
  ["funds", `"funds": [{ "from": "tag, bloc id or imf|world-bank|lenders", "to": "tag", "amount": 0, "kind": "grant|loan|aid|arms|reparations|bribe", "note": "string" }]`],
  ["aid", `"aid": [{ "to": "tag", "against": "tag", "money": 0, "arms": 0, "stop": false }] (only what the orders decided for the player's own aid to a country at war, $bn a year; otherwise leave this field out)`],
  ["prisoners", `"prisoners": { "treatment": "decent|harsh|brutal", "exchange": [{ "with": "tag", "men": 0 }] } (only what the orders decided for the prisoners; otherwise leave this field out)`],
  ["honours", `"honours": { "kind": "funeral|mourning|memorial|medals" } (only when the orders honour the war's dead; otherwise leave this field out)`],
  ["population", `"population": [{ "country": "tag", "deaths": 0, "refugees": 0, "to": "tag", "cause": "string" }]`],
  ["officials", `"officials": [{ "post": "${STANDARD_POSTS.join("|")} or a new ministry's id (THE CABINET'S SHAPE)", "name": "string", "title": "string", "change": "appointed|resigned|dismissed|died|arrested|fled|retitled", "traits": ["string"], "manner": "string", "competence": 3, "loyalty": 3, "faction": "string", "gender": "male|female", "note": "string", "by": "who arrested or removed them" }]`],
  ["fates", `"fates": [{ "name": "string", "fate": "arrested|imprisoned|exiled|executed|killed|died|dismissed|released|watched", "what": "the post or party they held", "note": "string", "by": "who did it", "why": "why they did it" }]`],
  ["protests", `"protests": [{ "title": "string", "country": "tag (omit for the player's)", "stage": "rally|strike|riot|uprising", "size": 0, "where": ["province-id"], "demands": "string", "by": "string", "support": 0, "organisation": 0, "backer": "tag", "killed": 0, "outcome": "active|dispersed|conceded|faded|won" }]`],
  ["overthrow", `"overthrow": { "happened": true, "how": "coup|revolution|uprising|deposed", "by": "string", "leader": "string", "government": "string", "note": "string" } (only if the government really fell — otherwise leave this field out)`],
  ["arms", `"arms": { "losses": [{ "country": "tag", "kind": "${ARMS_KIND_WORDS}", "lost": 0, "capturedBy": "tag" }], "research": [{ "direction": "military|industry|agriculture|medicine|science|communications|strategic", "shift": 10 }], "invention": { "name": "what the player ordered invented", "field": "military|industry|agriculture|medicine|science|communications|strategic" }, "orders": [{ "type": "${ARMS_KIND_WORDS}", "n": 0, "years": 0 }], "effort": 1 }`],
  ["space", `"space": { "share": 0, "focus": "balanced|prestige|military", "build": [{ "province": "province id, or the name of a city or province the player holds", "name": "the site's name in the game's language, such as its city's", "years": 0, "cost": 0 }] } (only what the orders changed; otherwise leave this field out)`],
  ["sport", `"sport": { "bid": ["games id"], "withdraw": ["games id"], "boycott": ["games id"], "attend": ["games id"], "ban": ["tag"], "share": 0 } (only what the orders changed; otherwise leave this field out)`],
  ["energy", `"energy": { "build": [{ "source": "coal|oil|gas|hydro|nuclear|wind|solar", "gw": 0, "years": 0 }] } (only plants the orders begin; otherwise leave this field out; "years": how long it takes to build, within the window ENERGY gives for the kind, judged from the orders and the country – leave it out for the usual)`],
  ["atom", `"atom": { "goal": 0, "use": [{ "target": "tag", "region": "province id", "n": 1 }] } (only what the orders changed: a goal for the stockpile, or a strike the orders give in so many words; otherwise leave this field out)`],
  // Whose causes the orders served, for the cabinet's loyalty (engine/intrigue.ts); the government's alone.
  ...(role === "opposition" ? [] : ([["cabinet", `"cabinet": [{ "name": "string", "sway": "for|against" }]`]] as [string, string][])),
  ...(role === "opposition"
    ? ([["opposition", `"opposition": { "name": "string", "leader": "string", "gender": "male|female", "support": 0, "members": 0, "money": 0, "press": 0, "insiders": 0, "army": 0, "street": 0, "released": false, "rise": { "how": "election|revolution|coup|appointed", "government": "string", "note": "string" } } (leave "rise" out unless the movement took power)`]] as [string, string][])
    : []),
  ...(figure ? ([["figure", FIGURE_SHAPE]] as [string, string][]) : []),
  ["exileHost", `"exileHost": null`],
  // The peace the player dictates and the governments it sets up (engine/warEnd.ts, engine/provisional.ts).
  ["peaceTerms", `"peaceTerms": [{ "war": "war id", "with": "tag", "terms": "annex|government|restore|demilitarise|reparations", "name": "string", "leader": "string", "years": 0, "army": 0, "heavy": 0, "ban": ["artillery|tanks|aircraft|ships|airDefence|drones"] }]`],
  ["provisional", `"provisional": [{ "country": "tag", "name": "string", "leader": "string", "land": "now|gradual" }]`],
  ["clients", `"clients": [{ "country": "tag", "action": "independence|annex" }]`],
];

/** The answer's shape from its lines: one JSON object, nothing else. */
export const shapeOf = (lines: string[]) => `Answer with ONE JSON object and nothing else (no markdown fences), shaped like this:
{
${lines.map((l) => `  ${l}`).join(",\n")}
}
Use empty arrays where nothing happens. Keep every short text – a "note", a "matter", a "reason", "demands" – to a sentence or two, 300 characters at most.`;

/** The rules of a turn joined into instructions; the arms rule and research come as one, as does the work of the ministries. */
export const joinRules = (rules: ReturnType<typeof turnRules>, ids: TurnRule[]) =>
  ids
    .map((id) => (id === "arms" && ids.includes("research") ? `${rules.arms} ${rules.research}` : id === "research" && ids.includes("arms") ? "" : id === "directives" && ids.includes("ministries") ? `${rules.directives} ${rules.ministries}` : id === "ministries" && ids.includes("directives") ? "" : rules[id]))
    .filter(Boolean)
    .join("\n");

export const TURN_INSTRUCTIONS = (locale: Locale, mode: GameMode = "free", role: RoleKind = "leader") => `You are the game master of Gulf of Trump, an alternate-history grand strategy game. You simulate the whole world, not only the player's country.

Each turn you get the world state, the period to simulate and the orders of the player's government. Resolve the period:
${joinRules(turnRules(locale, mode, role), TURN_RULE_ORDER)}

${shapeOf(turnShape(role).map(([, line]) => line))}`;

/** Caps that keep a turn's prompt to a few thousand tokens on a big map. */
const MAX_NEIGHBOURS = 160;
const MAX_FRONT = 120;
/** Towns named per side of a contested province (half as many for other front provinces). */
const MAX_TOWNS = 12;
/** Other countries whose critical crises the game master sees. */
const MAX_TROUBLED = 12;
const MAX_OCCUPIED = 200;

/** "pl-masovian-voivodeship Masovian Voivodeship (plains, fertility 65, pop 5.4M, rail dense, river Vistula, Warsaw)" — what the model needs to pick a province. */
function provinceLine(id: string, state: GameState, index: MapIndex, withHolder: boolean, withTowns = false): string {
  const p = index.regions[id];
  const r = state.regions[id];
  const facts = [p?.terrain ?? "unknown", `fertility ${p?.fertility ?? "?"}`];
  if (p?.coastal) facts.push("coast");
  if (p?.pop !== undefined || r.pop !== undefined) facts.push(`pop ${formatPopulation(peopleIn(r, p))}`);
  if (p) facts.push(`rail ${railLevel(p)}`);
  const resources = activeResources(p, yearOf(state.date));
  if (resources.length) facts.push(formatResources(resources));
  if (p?.rv?.length) facts.push(`river ${p.rv.slice(0, 2).join(", ")}`);
  if (p?.city) facts.push(p.city);
  let holder = "";
  if (heldBehind(r)) holder = ` — owner ${r.owner}, held by ${r.controller} behind the front: ${r.controller}'s until a peace decides`;
  else if (r.owner !== r.controller) holder = ` — owner ${r.owner}, held by ${r.controller}`;
  else if (withHolder) holder = ` — ${r.owner}`;
  const towns = index.towns?.(id) ?? [];
  if (r.contested) {
    holder += `; front runs through it, ${r.contested} holds ${r.held ?? DEFAULT_HELD}%`;
    if (towns.length >= 2) {
      const taken = new Set(r.taken ?? []);
      const side = (mine: boolean) => towns.filter((t) => taken.has(t.n) === mine).slice(0, MAX_TOWNS).map((t) => t.n).join(", ") || "none";
      holder += `; towns held by ${r.contested}: ${side(true)}; by ${r.controller}: ${side(false)}`;
    }
  } else if (withTowns && towns.length >= 2) holder += `; towns: ${towns.slice(0, MAX_TOWNS / 2).map((t) => t.n).join(", ")}`;
  return `${id} ${p?.name ?? id} (${facts.join(", ")})${holder}`;
}

/** What every part of the world's description reads: the land by owner, the books, the people, the player's provinces and what lies across their borders. */
export interface WorldContext {
  state: GameState;
  index: MapIndex;
  byOwner: Map<string, string[]>;
  accounts: ReturnType<typeof nationalAccounts>;
  /** The people of the land each country owns, or holds behind the front until a peace. */
  people: Map<string, number>;
  /** The provinces the player owns or holds. */
  mine: string[];
  /** The provinces across the player's borders. */
  across: Set<string>;
  /** Each war's front by its id, worked out once a prompt (frontOf). */
  fronts: Map<string, string[]>;
}

export function worldContext(state: GameState, index: MapIndex): WorldContext {
  const people = new Map<string, number>();
  for (const [id, r] of Object.entries(state.regions)) people.set(countsFor(r), (people.get(countsFor(r)) ?? 0) + peopleIn(r, index.regions[id]));
  const holderOf = (id: string) => state.regions[id]?.controller;
  const mine = Object.keys(state.regions).filter((id) => state.regions[id].owner === state.player || holderOf(id) === state.player);
  const across = new Set<string>();
  for (const id of mine) {
    for (const n of index.neighbors[id] ?? []) if (state.regions[n] && holderOf(n) !== state.player) across.add(n);
  }
  return { state, index, byOwner: regionsByOwner(state), accounts: nationalAccounts(state, index.regions), people, mine, across, fronts: new Map() };
}

/** Who the player is, and whether in exile. */
export function playerPart({ state }: WorldContext): string[] {
  const player = state.countries[state.player];
  const lines = [`PLAYER: ${en(player.name)} [${player.tag}]`];
  if (player.exile) {
    const host = player.exile.host ? state.countries[player.exile.host] : undefined;
    lines.push(`- GOVERNMENT IN EXILE since ${player.exile.since}${host ? `, hosted by ${en(host.name)} [${host.tag}]` : ""}: it holds no land`);
  }
  if (state.defeat && state.defeat.continued) {
    lines.push(
      state.defeat.how === "dissolved"
        ? `- the player now governs this country as the successor of the state that came apart on ${state.defeat.date}: a new state under its own leader, with the army, the arsenal and the seats abroad it inherited; the old state's government, parliament and cabinet are no more, and where this one's are not described yet, describe them`
        : `- the player now leads the government that came to power on ${state.defeat.date} (${state.defeat.how}, ${state.defeat.by})`,
    );
  }
  // Where the player's army stands abroad, at war or not, and whose stands on its land (engine/garrisons.ts).
  lines.push(...describeDeployments(state));
  return lines;
}

/** The player's books: GDP, budget, debt, army, trade, resources, provision, sanctions, a new budget; in brief, without trade, the resources in full and provision. */
export function economyPart({ state, index, accounts }: WorldContext, brief = false): string[] {
  const player = state.countries[state.player];
  const economy = player.economy;
  if (!economy) return [];
  const lines: string[] = [];
  const mine = accounts.get(player.tag);
  const b = economy.budget;
  const gap = balance(economy);
  lines.push("");
  lines.push("PLAYER'S ECONOMY (US dollars of the day):");
  lines.push(`- GDP ${formatMoney(economy.gdp)} a year; real growth ${rateText(economy.growth)}%, inflation ${rateText(economy.inflation)}%, unemployment ${rateText(economy.unemployment)}%`);
  // A freeing of prices that let the overhang out last turn (engine/economy.ts Economy.jump).
  if (economy.jump) lines.push(`- prices freed last turn: they rose ${rateText(economy.jump * 100)}% at once as the money overhang came out – savings burnt; the rate a year now follows the deficit printed`);
  // The soft budget a plan left (engine/economy.ts softCredit): what the central bank prints for loss-making enterprises.
  const quasi = softCredit(economy, plannedness(state, state.player));
  if (quasi >= 0.005) lines.push(`- the central bank lends loss-making enterprises some ${rateText(quasi * 100)}% of GDP a year outside the budget and prints it, while output falls (a soft budget the plan left); an order to tighten credit stops it, and the enterprises go unpaid`);
  else if (economy.tight && economy.soft) lines.push("- credit to enterprises held tight: the central bank prints none for their losses");
  // A union's money its heirs keep in common (engine/zones.ts): every member's printing is the player's prices.
  const zone = zoneOf(state, state.player);
  if (zone) {
    const named = (tag: string) => (state.countries[tag] ? `${en(state.countries[tag].name)} [${tag}]` : tag);
    const others = zone.members.filter((t) => t !== state.player).map(named);
    const core = zone.core === state.player;
    const all = zone.members.reduce((n, t) => n + Math.max(0, state.countries[t]?.economy?.gdp ?? 0), 0);
    const mine = all > 0 ? Math.max(0, economy.gdp) / all : 1;
    const ride = freeRide(mine);
    const more = ride >= 1.05 && !economy.tight ? `, so your central bank issues some ${rateText((ride - 1) * 100)}% more than it would alone (holding credit tight stops it)` : "";
    lines.push(`- money: still ${named(zone.union)}'s, in common with ${others.join(", ")}${core ? "; your central bank issues it" : ""} – every member's printing raises your prices, and you feel only ${rateText(mine * 100)}% of the inflation your own printing makes${more}; an order for money of your own ("currency": "own") takes you out${core ? " and ends the zone" : ""}`);
  }
  // The people in one line: who is poor or rich, town and country, work, schooling and age, with the change since the start (engine/society.ts).
  const society = societyLine(state, index.regions);
  if (society) lines.push(`- ${society}`);
  // The people by class and the two industries, so the street, the vote, the shops and the plants follow the engine (engine/classes.ts, engine/industry.ts).
  for (const line of [describeClasses(state, index.regions, index.neighbors), industryLine(state, index.regions)]) if (line) lines.push(`- ${line}`);
  const causes = growthCauses(state, player.tag, index.regions, mine, sanctionExportCuts(state, index.regions).get(player.tag) ?? 0);
  if (causes) {
    const points: [string, number][] = [
      ["trend", causes.trend],
      ["policies", causes.policies],
      ["investment", causes.investment],
      ["taxes", causes.taxes],
      ["upkeep", causes.upkeep],
    ];
    const named = points.filter(([k, v]) => k === "trend" || Math.abs(v) >= 0.05).map(([k, v]) => `${k} ${k !== "trend" && v > 0 ? "+" : ""}${rateText(v)}`);
    // A crisis's cap overrides the causes: the story explains the growth the engine will give.
    const cap = causes.cap ? `; CAPPED at ${rateText(causes.cap.value)} by the ${causes.cap.by === "inflation" ? "runaway inflation" : "debt crisis (no reserves, lenders gone)"}, whatever the causes say` : "";
    lines.push(`- growth's causes in the engine, points a year: ${named.join(", ")}${cap}`);
    const held = (Object.entries(causes.losses) as [string, number][]).filter(([, v]) => v >= 0.1).map(([k, v]) => `${k} ${rateText(v)}%`);
    if (held.length) lines.push(`- output held below its level while the cause stands (given back as it goes, not a fall each year): ${held.join(", ")}`);
  }
  const offBudget = economy.offBudget ?? 0;
  lines.push(
    `- budget a year: revenue ${formatMoney(b.revenue)}; spending: army ${formatMoney(b.army)}, industry ${formatMoney(b.industry)}, social ${formatMoney(b.social)}, other ${formatMoney(b.other)} (its usual share ${formatMoney(otherNorm(economy, state.scenarioId, cabinetUpkeep(state, state.player)) * economy.gdp)}${cabinetUpkeep(state, state.player) !== 1 ? `, the cabinet's own ministries ${cabinetUpkeep(state, state.player) > 1 ? "adding" : "saving"} ${Math.round(Math.abs(cabinetUpkeep(state, state.player) - 1) * 100)}%` : ""}${economy.neglect ? `; the state is ${Math.round(economy.neglect * 100)}% run down` : ""}); ${gap < 0 ? "deficit" : "surplus"} ${formatMoney(Math.abs(gap))}${offBudget >= 0.005 ? `; besides, ${formatMoney(offBudget)} a year paid outside the budget (contracts for arms, joint projects, the Games, warheads, launch sites, an exiled ally's soldiers), borrowed where the reserves fall short` : ""}`,
  );
  lines.push(`- debt ${formatMoney(economy.debt)} (${Math.round((economy.debt / Math.max(0.01, economy.gdp)) * 100)}% of GDP), interest ${interestRate(economy, state.scenarioId)}% a year (${formatMoney(interestOf(economy, state.scenarioId))} a year, borrowed on top of the deficit); reserves ${formatMoney(economy.reserves)}`);
  if (mine && brief) {
    lines.push(`- army ${economy.troops} thousand soldiers; up to ${Math.max(0, mine.mobilisable - economy.troops)} thousand more could be called up`);
    if (mine.shortages.length) lines.push(`- SHORTAGE of ${mine.shortages.join(", ")}`);
    // A shortage of electricity is felt in every story of the period (engine/energy.ts).
    const short = shortOf(state, player.tag);
    if (short >= 0.02) lines.push(`- SHORT OF ELECTRICITY: ${Math.round(short * 100)}% of demand went unmet – blackouts, idle factories, cold homes`);
  } else if (mine) {
    lines.push(`- army ${economy.troops} thousand soldiers; up to ${Math.max(0, mine.mobilisable - economy.troops)} thousand more could be called up`);
    lines.push(`- trade a year: exports ${formatMoney(mine.exports)}, imports ${formatMoney(mine.imports)}${economy.tradeCut ? `; ${Math.round(economy.tradeCut * 100)}% of imports cut off` : ""}`);
    const book = tradeBooks(state, index.regions).get(player.tag);
    if (book) {
      const list = (ps: { tag: string; share: number }[]) => ps.slice(0, 5).map((p) => `${p.tag} ${p.share}%`).join(", ");
      lines.push(`- main partners: exports to ${list(book.toward) || "-"}; imports from ${list(book.from) || "-"}`);
    }
    const resources = Object.keys(mine.need)
      .map((type) => {
        const t = type as keyof typeof mine.need;
        const store = economy.stocks[t];
        const short = mine.shortages.includes(t) ? ", SHORTAGE" : "";
        const per = mine.world?.perPoint[t];
        const amounts = per ? ` = ${amountEn((mine.production[t] ?? 0) * per, t)} / ${amountEn((mine.need[t] ?? 0) * per, t)} a year` : "";
        return `${t} ${Math.round((mine.production[t] ?? 0) * 100) / 100}/${Math.round((mine.need[t] ?? 0) * 100) / 100}${amounts}${store !== undefined ? ` (${store} months stored${short})` : ""}`;
      })
      .join(", ");
    if (resources) lines.push(`- strategic resources, output held / need (points, then real amounts): ${resources}`);
    // What the people have to eat and live on, so the story matches the queues or their absence (engine/provision.ts).
    const supply = provisionOf(state, player.tag, index.regions, provisionBooks(state, index.regions, undefined, index.neighbors));
    if (supply) lines.push(describeProvision(supply));
    // Each country's electricity, its mix and shortages (engine/energy.ts).
    lines.push(...describeEnergy(state, accounts, index.regions));
  }
  const sanctions = state.sanctions ?? [];
  if (sanctions.length) {
    const cuts = sanctionCuts(state, index.regions);
    lines.push(`- sanctions in force: ${sanctions.map((x) => `${x.by} on ${x.against} (${x.scope}${cuts.get(x.against) ? `, ${x.against} loses ${Math.round(cuts.get(x.against)! * 100)}% of its imports to all its sanctions` : ""})`).join("; ")}`);
  }
  if (state.budgetSet) {
    const f = (b: typeof economy.budget) => `revenue ${formatMoney(b.revenue)}, army ${formatMoney(b.army)}, industry ${formatMoney(b.industry)}, social ${formatMoney(b.social)}, other ${formatMoney(b.other)}`;
    lines.push(`- THE GOVERNMENT SET A NEW BUDGET this period: from ${f(state.budgetSet.before)} to ${f(state.budgetSet.after)} — judge what higher or lower taxes and spending do to growth, prices, the army and unrest`);
  }
  return lines;
}

/** The engine's alarms: the player's crises, and the critical ones of the largest other countries. */
export function crisesPart({ state, index, accounts }: WorldContext): string[] {
  const player = state.countries[state.player];
  const crises = countryCrises(state, player.tag, { accounts: accounts.get(player.tag), world: accounts, map: index.regions, neighbors: index.neighbors });
  const lines = ["", "PLAYER'S CRISES (the engine's alarms; each must have consequences this turn):"];
  lines.push(crises.length ? crises.map((c) => `- ${describeCrisis(c, state.scenarioId, player.economy)}`).join("\n") : "- none: the numbers are within normal bounds");
  const troubled = Object.values(state.countries)
    .filter((c) => c.tag !== player.tag && !c.dormant && c.economy)
    .map((c) => ({ c, list: countryCrises(state, c.tag, { accounts: accounts.get(c.tag) }).filter((x) => x.level === "critical") }))
    .filter((x) => x.list.length)
    .sort((a, b) => b.c.economy!.gdp - a.c.economy!.gdp)
    .slice(0, MAX_TROUBLED);
  if (troubled.length) {
    lines.push("OTHER COUNTRIES IN CRISIS (critical only):");
    for (const { c, list } of troubled) lines.push(`- ${c.tag}: ${list.map((x) => describeCrisis(x, state.scenarioId, c.economy).replace(/^CRITICAL: /, "")).join("; ")}`);
  }
  return lines;
}

/** Whether the player has a crisis of its own. */
export function playerInCrisis({ state, index, accounts }: WorldContext): boolean {
  return countryCrises(state, state.player, { accounts: accounts.get(state.player), world: accounts, map: index.regions, neighbors: index.neighbors }).length > 0;
}

/** The player's politics and parliament, deals, proclamations, bills, government and street. */
export function domesticPart({ state, index, accounts }: WorldContext, only?: { politics?: boolean; identity?: boolean; protests?: boolean }): string[] {
  const all = !only;
  const lines: string[] = [];
  if (state.politics && (all || only.politics)) {
    lines.push(...describePolitics(state.politics, playerPauseNote(state, index.regions), presidentialNote(state, index.regions)), ...regimeNote(state), ...describePartyLife(state.politics, state.turn));
    // Where the government stands against a fall, and the floors under unrest with whose moves are the engine's (engine/unrest.ts, engine/floors.ts).
    if (all) lines.push(...describeSessions(state.politics, state.turn), ...describeTalks(state.politics, state.turn), fallLine(state), ...floorLine(state, index.regions, accounts.get(state.player), index.neighbors));
  }
  if (all) lines.push(...describeDeals(state, accounts.get(state.player)?.world));
  if (all || only.identity) lines.push(...describeIdentity(state));
  if (all) lines.push(...describeBills(state), ...describeOfficials(state));
  if (all || only.protests) lines.push(...describeProtests(state.protests, (id) => `${id} ${index.regions[id]?.name ?? ""}`.trim(), state.player));
  return lines;
}

export interface CountriesOptions {
  /** Only these countries (the player always first). */
  only?: Set<string>;
  /** Whether a country's row lists the strategic resources dug in its land. */
  resources?: (tag: string) => boolean;
  /** The heading's first words, for a list that is not the whole world. */
  title?: string;
  /** Countries given by tag, name, leader, government and provinces only. */
  brief?: (tag: string) => boolean;
  /** Rows of tag, name, leader, GDP and soldiers only (and resources where asked). */
  slim?: boolean;
}

/** What a country digs in the land it holds, in real amounts a year, the most valuable first, for the economy of war. */
function resourcesOf(accounts: WorldContext["accounts"], tag: string): string {
  const held = accounts.get(tag);
  const scale = held?.world;
  const resources = (Object.entries(held?.production ?? {}) as [ResourceType, number][])
    .filter(([type, points]) => points > 0 && scale?.perPoint[type])
    .sort((a, b) => b[1] * (scale?.price[b[0]] ?? 0) - a[1] * (scale?.price[a[0]] ?? 0))
    .map(([type, points]) => `${type} ${amountEn(points * scale!.perPoint[type]!, type)}`);
  return resources.length ? resources.join(", ") : "none";
}

/** The countries with land (and movements and the exiled player), the largest first. */
export function countriesPart({ state, byOwner, people, accounts }: WorldContext, options: CountriesOptions = {}): string[] {
  const lines = ["", options.slim ? `${options.title ?? "COUNTRIES"} (tag | name | leader | GDP a year, growth, soldiers | for those at war, strategic resources dug a year):` : `${options.title ?? "COUNTRIES"} (tag | name | leader | government | provinces owned | population | GDP a year, growth, soldiers${options.resources ? " | strategic resources dug in the land it holds, a year, for those at war" : " | strategic resources dug in the land it holds, a year"}${options.brief ? "; countries at peace far from the player by tag, name, leader and provinces only" : ""}):`];
  const order = Object.values(state.countries).sort((a, b) => {
    if (a.tag === state.player) return -1;
    if (b.tag === state.player) return 1;
    return (byOwner.get(b.tag)?.length ?? 0) - (byOwner.get(a.tag)?.length ?? 0);
  });
  for (const c of order) {
    const owned = byOwner.get(c.tag)?.length ?? 0;
    if (!owned && !c.dormant && c.tag !== state.player) continue;
    if (options.only && c.tag !== state.player && !options.only.has(c.tag)) continue;
    const parts = [c.tag, en(c.name)];
    if (c.leader) parts.push(c.leader);
    if (options.slim) {
      parts.push(c.economy ? `${formatMoney(c.economy.gdp)} ${c.economy.growth >= 0 ? "+" : ""}${rateText(c.economy.growth)}%, ${c.economy.troops}k` : "-");
      if (options.resources?.(c.tag)) parts.push(resourcesOf(accounts, c.tag));
      lines.push(`- ${parts.join(" | ")}`);
      continue;
    }
    if (options.brief?.(c.tag)) {
      lines.push(`- ${[...parts, owned ? String(owned) : "0"].join(" | ")}`);
      continue;
    }
    if (c.government) parts.push(en(c.government));
    parts.push(owned ? String(owned) : c.dormant ? "0, a movement or republic inside another state" : "0, in exile");
    parts.push(owned ? formatPopulation(people.get(c.tag) ?? 0) : "-");
    parts.push(c.economy ? `${formatMoney(c.economy.gdp)} ${c.economy.growth >= 0 ? "+" : ""}${rateText(c.economy.growth)}%, ${c.economy.troops}k` : "-");
    if (!options.resources || options.resources(c.tag)) parts.push(resourcesOf(accounts, c.tag));
    lines.push(`- ${parts.join(" | ")}`);
  }
  return lines;
}

/** The provinces on the front of a war, those the front runs through first. */
function frontOf({ state, index, fronts }: WorldContext, w: GameState["wars"][number]): string[] {
  let front = fronts.get(w.id);
  if (!front) {
    front = warFront(state, index, w).sort((x, y) => Number(Boolean(state.regions[y].contested)) - Number(Boolean(state.regions[x].contested)));
    fronts.set(w.id, front);
  }
  return front;
}

/** The provinces listed in full under the player's wars: shorter lists elsewhere name them only. */
export function playerFronts(ctx: WorldContext): Set<string> {
  const { state } = ctx;
  const ids = new Set<string>();
  for (const w of state.wars) if (w.attackers.includes(state.player) || w.defenders.includes(state.player)) frontOf(ctx, w).slice(0, MAX_FRONT).forEach((id) => ids.add(id));
  return ids;
}

/** A province by id and name, with its holder when asked: for lists that only need to name it. */
function namedProvince(id: string, ctx: WorldContext, withHolder: boolean): string {
  const r = ctx.state.regions[id];
  const holder = r.owner !== r.controller ? ` (owner ${r.owner}, held by ${r.controller})` : withHolder ? ` — ${r.owner}` : "";
  return `${id} ${ctx.index.regions[id]?.name ?? id}${holder}`;
}

/** How a list shows a province: in full, by its id and name only, or not at all (it is in full elsewhere). */
export type ProvinceView = (id: string) => "full" | "name" | "skip";

/** A list of provinces under a heading: the full lines first, then those named only, on one line; `groups` gives a line each to the groups of parts (interiorGroups) instead. */
function provinceList(ctx: WorldContext, ids: string[], heading: string, withHolder: boolean, view?: ProvinceView, groups?: Map<string, string[]>): string[] {
  const how = (id: string) => (view ? view(id) : "full");
  const grouped = new Set([...(groups?.values() ?? [])].flat());
  const full = ids.filter((id) => !grouped.has(id) && how(id) === "full");
  const named = ids.filter((id) => !grouped.has(id) && how(id) === "name");
  const lines = ["", heading];
  if (!ids.length) return [...lines, "- none"];
  if (full.length) lines.push(full.map((id) => `- ${provinceLine(id, ctx.state, ctx.index, withHolder)}`).join("\n"));
  if (named.length) lines.push(`- ${full.length ? "and, named only: " : ""}${named.map((id) => namedProvince(id, ctx, withHolder)).join("; ")}`);
  if (groups?.size) {
    const fully = [...groups].some(([, parts]) => how(parts[0]) === "full");
    lines.push(`- ${fully ? "interior, grouped by the larger province they lie in (its name, how many parts, their land and people together, then the parts' ids" : "interior, by the larger province they lie in (the parts' ids"}; a-{b,c} stands for the ids a-b and a-c):`);
    lines.push([...groups].map(([key, parts]) => `- ${groupLine(key, parts, ctx, how(parts[0]) === "full")}`).join("\n"));
  }
  if (!full.length && !named.length && !groups?.size) lines.push("- all of them on the fronts below");
  return lines;
}

/**
 * On a finer map (engine/refine.ts), the player's interior provinces – its
 * own, held and not fought over, with nobody else's land next to them – by
 * the standard province they lie in, where it has two parts or more of them:
 * one line a group instead of one a part keeps a big country's prompt to the
 * standard map's size. The fronts, the borders and land held or fought over
 * keep their own lines. Nothing groups on the standard map.
 */
export function interiorGroups({ state, index }: WorldContext, ids: readonly string[]): Map<string, string[]> {
  const groups = new Map<string, string[]>();
  for (const id of ids) {
    const p = index.regions[id];
    const r = state.regions[id];
    if (!p || r.owner !== state.player || r.controller !== state.player || r.contested) continue;
    if ((index.neighbors[id] ?? []).some((n) => state.regions[n] && state.regions[n].controller !== state.player)) continue;
    const key = coarseOf(p);
    const list = groups.get(key);
    if (list) list.push(id);
    else groups.set(key, [id]);
  }
  for (const [key, list] of groups) if (list.length < 2) groups.delete(key);
  return groups;
}

/** A group of parts in one line: its name, how many, their land and people together and the parts' ids (`full`), or the ids alone. */
function groupLine(key: string, parts: string[], { state, index }: WorldContext, full: boolean): string {
  const ps = parts.map((id) => index.regions[id]).filter((p): p is NonNullable<typeof p> => Boolean(p));
  const main = ps.find((p) => p.id === key);
  // A standard province no part keeps the id of (a region of departments) goes by its id in words.
  const name = main?.name ?? key.replace(/^[a-z]+-/, "").split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  if (!full) return `${name}: ${compactIds(key, parts)}`;
  const area = ps.reduce((s, p) => s + p.area, 0);
  const land = new Map<string, number>();
  for (const p of ps) land.set(p.terrain, (land.get(p.terrain) ?? 0) + p.area);
  const terrain = [...land].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "unknown";
  const fertility = Math.round(ps.reduce((s, p) => s + p.fertility * p.area, 0) / Math.max(1, area));
  const facts = [terrain, `fertility ${fertility}`];
  if (ps.some((p) => p.coastal)) facts.push("coast");
  facts.push(`pop ${formatPopulation(parts.reduce((s, id) => s + peopleIn(state.regions[id], index.regions[id]), 0))}`);
  facts.push(`rail ${railLevel({ rail: ps.reduce((s, p) => s + (p.rail ?? 0), 0), area })}`);
  // Output adds up as the squares of its points (engine/resources.ts: points are the root of output).
  const output = new Map<string, number>();
  for (const p of ps) for (const r of activeResources(p, yearOf(state.date))) output.set(r.type, (output.get(r.type) ?? 0) + r.output ** 2);
  const resources = [...output].map(([type, sq]) => ({ type: type as ResourceType, output: Math.round(Math.sqrt(sq) * 10) / 10 })).sort((a, b) => b.output - a.output);
  if (resources.length) facts.push(formatResources(resources));
  const rivers = [...new Set(ps.flatMap((p) => p.rv?.slice(0, 2) ?? []))].slice(0, 3);
  if (rivers.length) facts.push(`river ${rivers.join(", ")}`);
  const city = (main ?? [...ps].sort((a, b) => (b.pop ?? 0) - (a.pop ?? 0))[0])?.city;
  if (city) facts.push(city);
  return `${name}, ${parts.length} parts (${facts.join(", ")}): ${compactIds(key, parts)}`;
}

/** Provinces by id alone, those of one standard province written together (compactIds): for lists far from the player. */
function idList(ids: readonly string[], index: MapIndex): string {
  const groups = new Map<string, string[]>();
  for (const id of ids) {
    const p = index.regions[id];
    const key = p ? coarseOf(p) : id;
    const list = groups.get(key);
    if (list) list.push(id);
    else groups.set(key, [id]);
  }
  return [...groups].map(([key, list]) => compactIds(key, list)).join(", ");
}

/** Provinces far from the player by who owns and who holds them, a line each: "owner china, held by japan: ids" or "china: ids". */
function heldLists(ids: readonly string[], { state, index }: WorldContext): string[] {
  const groups = new Map<string, string[]>();
  for (const id of ids) {
    const r = state.regions[id];
    const key = heldBehind(r) ? `owner ${r.owner}, held by ${r.controller} behind the front until a peace decides` : r.owner !== r.controller ? `owner ${r.owner}, held by ${r.controller}` : r.owner;
    const list = groups.get(key);
    if (list) list.push(id);
    else groups.set(key, [id]);
  }
  return [...groups].map(([key, list]) => `${key} (${list.length}): ${idList(list, index)}`);
}

/** Whether a province is the player's, held by it, or across its borders: such land keeps its full line in every list. */
function nearPlayer({ state, across }: WorldContext, id: string): boolean {
  const r = state.regions[id];
  return across.has(id) || r.owner === state.player || r.controller === state.player;
}

/** A group's ids, those that only add a word to the group's id written once: "ua-kyiv, ua-kyiv-{brovary,fastiv}". */
function compactIds(key: string, ids: readonly string[]): string {
  const tails = ids.filter((id) => id.startsWith(`${key}-`)).map((id) => id.slice(key.length + 1));
  if (tails.length < 2) return ids.join(", ");
  return [...ids.filter((id) => !id.startsWith(`${key}-`)), `${key}-{${tails.join(",")}}`].join(", ");
}

/** The player's own provinces, in full unless `view` says otherwise; on a finer map the interior ones grouped (interiorGroups). */
export function provincesPart(ctx: WorldContext, view?: ProvinceView): string[] {
  return provinceList(ctx, ctx.mine, `PLAYER'S PROVINCES (${ctx.mine.length}):`, false, view, interiorGroups(ctx, view ? ctx.mine.filter((id) => view(id) !== "skip") : ctx.mine));
}

/** Everything across the player's borders, in full unless `view` says otherwise. */
export function borderingPart(ctx: WorldContext, view?: ProvinceView): string[] {
  const neighbours = [...ctx.across].slice(0, MAX_NEIGHBOURS);
  return provinceList(ctx, neighbours, `PROVINCES BORDERING THE PLAYER (${neighbours.length}${ctx.across.size > neighbours.length ? ` of ${ctx.across.size}` : ""}):`, true, view);
}

/** One war's line: sides, since, strength, losses, truce. */
function warLine(state: GameState, w: GameState["wars"][number]): string {
  const strength = warStrength(state, w);
  return `- ${w.id} | ${en(w.name)} | ${w.attackers.join(", ")} vs ${w.defenders.join(", ")} | ${w.since} | strength ${Math.round(strength.attackers)} vs ${Math.round(strength.defenders)}${lossesLine(w)}${civiliansLine(w)}${truceLine(w.truce)}${armisticeLine(w)}`;
}

/**
 * The wars and their fronts. `front` says how much of a war's front to list:
 * all of it (up to the cap), only the provinces the front runs through, or none.
 */
export function warsPart(ctx: WorldContext, front: (w: GameState["wars"][number]) => "all" | "contested" | "none" = () => "all", title?: string): string[] {
  const { state, index } = ctx;
  const lines = ["", title ?? "WARS (id | name | attackers vs defenders | since | strength: each side's soldiers and heavy weapons, split between the wars its members fight | losses so far) and their fronts, the provinces of each side that border the other, those the front runs through first:"];
  if (!state.wars.length) lines.push("- none");
  // The player's mobilisation, while it strains the country (engine/mobilisation.ts).
  const strain = strainOf(state, state.player, peopleOf(state, index.regions, state.player));
  if (strain && (strain.months > 0 || strain.strain > 0)) lines.push(`PLAYER'S MOBILISATION: ${strainLine(strain, regimeNow(state))}`);
  const strength = state.wars.some((w) => !w.truce) ? frontStrength(state, index) : null;
  const reading = state.wars.length ? readState(state, index.regions) : null;
  for (const w of state.wars) {
    lines.push(warLine(state, w));
    // A civil war's state: the rebels' hold, legitimacy, recognition, volunteers, defections (engine/civilWar.ts).
    const civil = civilWarLine(state, w, index.regions);
    if (civil) lines.push(civil);
    // Foreign garrisons fighting on the host's side where they stand (engine/garrisons.ts).
    const garrison = garrisonLine(state, w);
    if (garrison) lines.push(`    ${garrison}`);
    // The provinces the front runs through come first, so a long front's cap never hides one.
    const all = frontOf(ctx, w);
    // Each side's means in a war being fought (engine/warMeans.ts), and the pace its fronts move at (engine/fronts.ts).
    if (strength && !w.truce) {
      lines.push(`    ${meansLine(warMeans(state, w, index, all, strength.means))}`);
      const pace = paceLine(warPace(state, index, w, strength));
      if (pace) lines.push(`    ${pace}`);
    }
    // Each side's state and what would end the war (engine/warEnd.ts), after its front.
    const outlook = reading ? `    ${outlookLine(warOutlook(state, w, index.regions, reading))}` : null;
    const how = front(w);
    if (how === "none") continue;
    const listed = (how === "contested" ? all.filter((id) => state.regions[id].contested) : all).slice(0, MAX_FRONT);
    if (how === "contested" && !listed.length) continue;
    // Another's war gives its full lines only where the front runs through a province or it touches the player; the rest of its front by holder and id.
    const ours = w.attackers.includes(state.player) || w.defenders.includes(state.player);
    const full = ours ? listed : listed.filter((id) => state.regions[id].contested || nearPlayer(ctx, id));
    if (!listed.length) lines.push("    (no shared land front: fighting at sea, by air or overseas)");
    if (full.length) lines.push(full.map((id) => `    ${provinceLine(id, state, index, true, true)}`).join("\n"));
    if (full.length < listed.length) {
      const shown = new Set(full);
      lines.push(...heldLists(listed.filter((id) => !shown.has(id)), ctx).map((line) => `    ${full.length ? "the rest of the front" : "front"}, ${line}`));
    }
    if (outlook) lines.push(outlook);
    // Islands either side could land on, with what its ships could put ashore, for the player's wars and any war with no land front.
    if (strength && !w.truce && how === "all" && (!all.length || w.attackers.includes(state.player) || w.defenders.includes(state.player))) lines.push(...landingLines(state, index, w, strength));
  }
  return lines;
}

/** The most landing targets listed under a war, for each side. */
const MAX_LANDINGS = 4;

/**
 * A war's landing targets for the game master: the islands each side holds
 * nothing on that it could land on, with the soldiers its ships could land
 * and keep there (engine/warMeans.ts lift) against the garrison's, and the
 * towns, so a landing the orders ask for can be marked.
 */
function landingLines(state: GameState, index: MapIndex, w: GameState["wars"][number], strength: FrontStrength): string[] {
  const out: string[] = [];
  for (const [side, other, label] of [
    [w.attackers, w.defenders, "A"],
    [w.defenders, w.attackers, "D"],
  ] as const) {
    const targets = islandTargets(state, index, [...side], [...other], strength.means, MAX_LANDINGS);
    for (const id of targets) {
      const lift = Math.round(side.reduce((sum, tag) => sum + Math.min(1e6, strength.means.lift(tag, id, [...side], [...other])), 0));
      const odds = 2 ** strength.landing(w, [...side], [...other], id).edge;
      const carried = lift >= 1e6 ? "across a narrow strait, as if by land" : `its ships could land and keep about ${lift}k soldiers`;
      out.push(`    landing target for ${label}: ${provinceLine(id, state, index, true, true)}; ${carried}; odds ashore about ${Math.round(odds * 10) / 10}:1`);
    }
  }
  return out;
}

/**
 * Provinces held by someone other than their owner. Those on a war's front
 * are under WARS already (each prompt with this part lists every war's
 * front); those touching the player keep their full lines; the rest go by
 * owner and holder, by id.
 */
export function occupiedPart(ctx: WorldContext): string[] {
  const { state, index } = ctx;
  const occupied = Object.keys(state.regions).filter((id) => state.regions[id].controller !== state.regions[id].owner);
  const heading = ["", `OCCUPIED PROVINCES (${occupied.length}):`];
  if (!occupied.length) return [...heading, "- none"];
  const fronts = new Set(state.wars.flatMap((w) => frontOf(ctx, w).slice(0, MAX_FRONT)));
  const onFronts = occupied.filter((id) => fronts.has(id)).length;
  const rest = occupied.filter((id) => !fronts.has(id)).slice(0, MAX_OCCUPIED);
  const full = rest.filter((id) => nearPlayer(ctx, id));
  const far = rest.filter((id) => !nearPlayer(ctx, id));
  return [
    ...heading,
    ...full.map((id) => `- ${provinceLine(id, state, index, false)}`),
    ...heldLists(far, ctx).map((line) => `- ${line}`),
    ...(onFronts ? [`- and ${onFronts} on the war fronts above`] : []),
  ];
}

export interface AlliancesOptions {
  /** Keeps some blocs only. */
  only?: (a: GameState["alliances"][number]) => boolean;
  /** The heading, for a list that is not every bloc. */
  title?: string;
  /** The members as written; every one by tag unless given. */
  members?: (a: GameState["alliances"][number]) => string;
  /** Whether a bloc's terms are given; always unless said. */
  terms?: (a: GameState["alliances"][number]) => boolean;
}

/**
 * A bloc's members by tag. One most of the world belongs to (the United
 * Nations, the League) is written by the countries outside it, which says the
 * same in a fraction of the words: 176 members of 179 are three tags, not 176.
 */
export function blocMembers(state: Pick<GameState, "countries">, a: Pick<GameState["alliances"][number], "members">): string {
  const all = Object.keys(state.countries);
  const inside = new Set(a.members.filter((t) => state.countries[t]));
  if (inside.size * 2 <= all.length || inside.size < a.members.length) return a.members.join(", ");
  const outside = all.filter((t) => !inside.has(t));
  return `${inside.size} members: every country but ${outside.length ? outside.join(", ") : "none"}`;
}

/** Blocs with their members, terms and term. */
export function alliancesPart({ state }: WorldContext, options: AlliancesOptions = {}): string[] {
  const list = options.only ? state.alliances.filter(options.only) : state.alliances;
  const members = options.members ?? ((a) => blocMembers(state, a));
  // Trade agreements between two governments, which the world signs by the dozen (engine/policies.ts), go on one line.
  const pairDeal = (al: GameState["alliances"][number]) => al.kind === "trade" && al.members.length === 2 && !al.terms;
  const deals = list.filter(pairDeal);
  const blocs = list.filter((al) => !pairDeal(al));
  const dealLine = deals.length ? [`- trade agreements of two (id members until): ${deals.map((al) => `${al.id} ${al.members.join("+")}${al.until ? ` ${al.until.slice(0, 7)}` : ""}`).join("; ")}`] : [];
  return [
    "",
    options.title ?? "ALLIANCES, PACTS AND ORGANISATIONS (id | name | kind | members | term | terms):",
    ...(blocs.length
      ? [blocs.map((al) => `- ${al.id} | ${en(al.name)} | ${al.kind ?? "alliance"}${binding(al) ? "" : ", binds no one"} | ${members(al)} | ${al.until ? `until ${al.until}` : "open-ended"}${al.terms && (!options.terms || options.terms(al)) ? ` | ${en(al.terms)}` : ""}`).join("\n")]
      : deals.length
        ? []
        : ["- none"]),
    ...dealLine,
  ];
}

/** The player's invitations to found a bloc, waiting for answers. */
export function proposalsPart({ state }: WorldContext): string[] {
  const proposals = state.proposals ?? [];
  if (!proposals.length) return [];
  return ["", "PLAYER'S PROPOSALS, waiting for answers (id | kind | name | invited | terms):", ...proposals.map((p) => `- ${p.id} | ${p.kind} | ${p.name} | ${p.invited.join(", ")}${p.terms ? ` | ${p.terms}` : ""}`)];
}

/** Meetings the government held in person this period, with what was agreed. */
export function meetingsPart({ state }: WorldContext): string[] {
  const attended = (state.summits ?? []).filter((x) => x.live && x.status === "held" && x.heldTurn === state.turn);
  if (!attended.length) return [];
  return [
    "",
    "MEETINGS THE GOVERNMENT HELD IN PERSON THIS PERIOD (over — do not hold them again; what was agreed must show in this period's changes, as far as each party keeps its word):",
    ...attended.map((m) => `- ${m.title} (${m.participants.join(", ")}): ${m.outcome ?? ""}${m.agreements?.length ? ` Agreed: ${m.agreements.join("; ")}` : " Nothing was agreed."}`),
  ];
}

/** Summits planned; `onlyPlayer` keeps those the player attends. */
export function summitsPart({ state }: WorldContext, onlyPlayer = false): string[] {
  const planned = (state.summits ?? []).filter((x) => x.status === "planned" && (!onlyPlayer || x.participants.includes(state.player)));
  if (!planned.length) return [];
  return [
    "",
    "SUMMITS PLANNED (id | title | place | date | participants | agenda | proposed by), those the player's country attends marked – the player holds them in person, never you:",
    ...planned.map((x) => `- ${x.id} | ${x.title} | ${x.place} | ${x.date} | ${x.participants.join(", ")} | ${x.agenda ?? ""} | ${x.by === "player" ? "the player" : "the world"}${x.participants.includes(state.player) ? " | THE PLAYER ATTENDS IN PERSON" : ""}`),
  ];
}

/** The world as the model sees it: compact, English, every id it may use. */
export function describeWorld(state: GameState, index: MapIndex): string {
  const ctx = worldContext(state, index);
  return [
    ...playerPart(ctx),
    ...economyPart(ctx),
    ...crisesPart(ctx),
    ...domesticPart(ctx),
    ...countriesPart(ctx),
    ...provincesPart(ctx),
    ...borderingPart(ctx),
    ...warsPart(ctx),
    // The peace the player may dictate, and the provisional governments set up or possible (engine/warEnd.ts, engine/provisional.ts).
    ...describePeace(state, index.regions),
    ...describeClients(state),
    ...occupiedPart(ctx),
    ...alliancesPart(ctx),
    ...describeEnvoys(state),
    ...proposalsPart(ctx),
    ...meetingsPart(ctx),
    ...summitsPart(ctx),
  ].join("\n");
}

/** The history; for one or more ministries, without the orders kept from them (engine/orderMeta.ts). */
export function describeHistory(state: GameState, viewers: readonly AdvisorId[] = []): string {
  const chronicle = state.chronicle;
  if (!chronicle.length) return "No turns played yet — this is the starting date.";
  const lines: string[] = [];
  const older = chronicle.slice(-HEADLINE_TURNS, -RECENT_TURNS);
  for (const e of older) lines.push(`- ${e.from} to ${e.to}: ${e.headline}`);
  for (const e of chronicle.slice(-RECENT_TURNS)) {
    lines.push(`- ${e.from} to ${e.to}: ${e.headline}`);
    const orders = visibleOrders({ orderMeta: e.orderMeta }, e.orders, viewers);
    if (orders.length) lines.push(`  Player orders: ${orders.join(" / ")}`);
    lines.push(`  ${e.narrative.replace(/\s+/g, " ").slice(0, 1200)}`);
  }
  return lines.join("\n");
}

export function describeDirectives(state: GameState): string {
  const directives = state.directives ?? [];
  if (!directives.length) return "- none";
  return ADVISORS.filter((m) => directives.some((d) => d.ministry === m))
    .map((m) => [`- ${m} (${ministryTitle(state, m).en}):`, ...directives.filter((d) => d.ministry === m).map((d) => `    ${directiveLine(d)}`)].join("\n"))
    .join("\n");
}

export function describeDiplomacy(state: GameState): string {
  const lines: string[] = [];
  for (const [tag, messages] of Object.entries(state.diplomacy)) {
    const recent = messages.filter((m) => m.turn === state.turn);
    if (!recent.length) continue;
    const name = en(state.countries[tag]?.name ?? tag);
    for (const m of recent) {
      if (m.from === "player") lines.push(`- ${m.as && m.as !== "leader" ? `From the player as ${m.as === "opposition" ? "the opposition's leader" : `a ${m.as}`}, not the government, to` : "To"} ${name} [${tag}]: "${m.text.slice(0, 600)}"`);
      else lines.push(`- ${name} answered (${m.stance ?? "neutral"}): ${m.summary ?? m.text.slice(0, 300)}`);
    }
  }
  return lines.length ? lines.join("\n") : "- none";
}

/** The orders a ministry knows of this turn, drafted and standing: those kept from it left out, those entrusted to it marked. */
export function ministryOrders(state: GameState, advisor: AdvisorId): string {
  const standing = visibleOrders(state, state.standing ?? [], [advisor]);
  const draft = visibleOrders(state, state.draft, [advisor]).filter((o) => !standing.includes(o));
  const all = [...standing, ...draft];
  if (!all.length) return "(none yet)";
  return all.map((o, i) => `${i + 1}. ${standing.includes(o) ? "(standing) " : ""}${metaOf(state, o)?.to === advisor ? "(entrusted to your ministry) " : ""}${o}`).join("\n");
}

/**
 * The orders of the turn, numbered, the standing ones marked, each with how it is to be carried out (engine/orderMeta.ts); below
 * them, how the engine reads those on a surrender, a peace or a ceasefire, and what the player answered (engine/warWord.ts describeEndings).
 */
export function describeOrders(state: GameState, orders: string[], map?: MapIndex["regions"] | null): string {
  const standing = new Set(state.standing ?? []);
  if (!orders.length) return "(none — the player's government carries on as before)";
  const lines = orders.map((o, i) => `${i + 1}. ${standing.has(o) ? "(standing) " : ""}${orderMarks(state, o)}${o}`);
  if (orders.some((o) => metaOf(state, o))) lines.push(ORDER_MARKS_NOTE);
  if (governs(state)) lines.push(...describeEndings(state, orders, map));
  return lines.join("\n");
}

/** The period a turn simulates. */
export function periodLine(state: GameState): string {
  const end = advance(state.date, state.hour ?? 0, state.step);
  // Turns of hours name them, the capital's time; the story covers that span only.
  if (!showsHour(state)) return `PERIOD TO SIMULATE: ${state.date} to ${end.date} (${STEP_LABEL_EN[state.step]}). Turn ${state.turn}.`;
  return `PERIOD TO SIMULATE: ${state.date} ${clockOf(state.hour)} to ${end.date} ${clockOf(end.hour)}, the player's capital's time (${STEP_LABEL_EN[state.step]}). Turn ${state.turn}. Tell only what happens within these hours: nothing after their end.`;
}

/** The user message of a turn request. */
export function buildTurnPrompt(state: GameState, orders: string[], index: MapIndex): string {
  const scenario = scenarioOf(state);
  const parts = [
    `SCENARIO BACKGROUND (the starting point, ${scenario.startDate}):`,
    scenario.context,
    "",
    periodLine(state),
    ...describeLastPeriod(state, index.regions),
    "",
    // Who the player is when not the government, and what the dice did to their movement and their person (engine/role.ts, engine/fate.ts).
    ...describePerson(state, orders),
    describeWorld(state, index),
    ...describeArms(state),
    ...describeAtom(state, orders, index.regions),
    ...describeWithdrawals(state, agreedWithdrawals(state, orders, index.regions)),
    ...describeUndone(state, orders, index.regions),
    ...describeIntelOrders(state, orders),
    // The computer governments' nuclear doctrines and escalation ladders at war, and what the dice decided for this period (engine/nuclear.ts).
    ...describeNuclear(state, index),
    ...describeResearch(state),
    ...describeTechnology(state),
    // The Games to come and those of this period as the engine decided them (engine/sport.ts).
    ...describeSport(state, index.regions),
    // What the engine's dice decided abroad for this period: for the turn only, never for ministers or diplomats (engine/abroad.ts).
    ...describeAbroad(state, (tag) => en(state.countries[tag]?.name ?? tag), index.regions),
    ...describeIntentions(state, (tag) => en(state.countries[tag]?.name ?? tag), index),
    ...describeStrategies(state),
    // Joint actions with allies: what is under way, what the engine decided for this period, offers and answers (engine/joint.ts).
    ...describeJoint(state, index),
    // The colonies: what the engine decided for them this period, their wars, the days coming (engine/colonies.ts).
    ...describeColonies(state, (tag) => en(state.countries[tag]?.name ?? tag), index),
    // The national movements: what the engine decided for them this period, their insurgencies, the player's own (engine/movements.ts).
    ...describeMovements(state, (tag) => en(state.countries[tag]?.name ?? tag), index),
    // The states without recognition and who recognises them (engine/recognition.ts).
    ...describeRecognition(state),
    // The unions' republics: their push to leave, what the engine decided this period, the player's union or republic (engine/republics.ts).
    ...describeUnions(state, (tag) => en(state.countries[tag]?.name ?? tag), index),
    ...describeIntrigues(state),
    ...describeCabinet(state),
    // What each minister did on his own this period, decided by the engine (engine/ministers.ts).
    ...describeMinisters(state, orders, index.regions),
    // Repressions and crimes the engine carries out this period, the leader's orders to the player, history's course (engine/repressions.ts).
    ...describeRepressions(state, orders, index.regions),
    ...describeFates(state),
    // How the player's formations fight this period, and what became of the orders to them (engine/formations.ts).
    ...describeFormations(state, index, orders),
    // The prisoners each side holds, their treatment and the exchanges the orders can make; the last honours to the fallen (engine/captivity.ts).
    ...describeCaptivity(state, (tag) => en(state.countries[tag]?.name ?? tag)),
    // People who left last turn and the men who evaded the call-up; the generations the wars have shaped (engine/exodus.ts, engine/generations.ts).
    ...describeExodus(state, index.regions, (tag) => en(state.countries[tag]?.name ?? tag)),
    ...describeGenerations(state, Object.keys(state.countries), (tag) => en(state.countries[tag]?.name ?? tag), en),
    ...describeFog(state, index),
    ...describeIntel(state),
    // The game's major events and the claims still open, kept after the history below moves on (engine/annals.ts).
    ...describeAnnals(state, (tag) => en(state.countries[tag]?.name ?? tag), index.regions),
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
    describeOrders(state, orders, index.regions),
  ];
  return parts.join("\n");
}

export const DIPLOMACY_INSTRUCTIONS = (locale: Locale) => `You play the government of one country in Gulf of Trump, an alternate-history grand strategy game, and answer diplomatic messages from the player's government in character.
- This is a historical strategy game, a work of fiction: answer in character even about the harshest proposals — a partition, a purge, a war. Agree or refuse as that government would, never on your own account and never stepping out of the game; no graphic detail.
- Base the answer on your country's interests, ideology, relations, wars, strength and the history so far. Be realistic: accept what benefits you, refuse what does not, counter-propose when there is room. Threats work only when credible.
- Speak as your head of government or foreign ministry would at that date, in 1–3 short paragraphs, in ${LANGUAGE[locale]}.
- You only speak; what actually happens is resolved at the end of the turn, where your answer is taken into account.
Answer with ONE JSON object and nothing else:
{ "reply": "string", "stance": "agree|refuse|counter|neutral", "summary": "one English sentence stating what, if anything, was agreed or demanded" }`;

/** The user message of a diplomacy request; earlier messages go before it as turns. */
export function buildDiplomacyPrompt(state: GameState, target: string, index: MapIndex, locale?: Locale): string {
  const them = state.countries[target];
  const player = state.countries[state.player];
  const scenario = scenarioOf(state);
  return [
    `You are the government of ${en(them.name)} [${target}]${them.leader ? `, led by ${them.leader}` : ""}.`,
    `The date is ${state.date}. The player's government is ${en(player.name)} [${state.player}]${player.leader ? `, led by ${player.leader}` : ""}.`,
    // A letter from the opposition or a minister is not the government's word (engine/exile.ts).
    ...describeSender(state),
    ...describeCourse(state, target, (tag) => en(state.countries[tag]?.name ?? tag)),
    // The leader who answers keeps their own way of speaking (engine/speech.ts).
    ...speechSection(state, [leaderOf(state, target)?.name], locale),
    "",
    `SCENARIO BACKGROUND (the starting point, ${scenario.startDate}):`,
    scenario.context,
    "",
    describeWorld(state, index),
    // What this government remembers of the game: its wars, peaces, land lost and won, treaties broken (engine/annals.ts).
    ...describeAnnals(state, (tag) => en(state.countries[tag]?.name ?? tag), index.regions, target),
    "",
    "HISTORY SO FAR:",
    describeHistory(state),
  ].join("\n");
}

/** Who the minister is: the named person when the game knows them, else the post; their own way of speaking once it is written (engine/speech.ts). */
function personaOf(advisor: AdvisorId, state?: GameState, locale?: Locale): string {
  const person = state ? officialAt(state, ADVISOR_POST[advisor]) : undefined;
  const persona = state ? ministryPersona(state, advisor) : ADVISOR_PERSONAS[advisor];
  if (!person) return `You are ${persona}`;
  const loyalty = person.loyalty <= 2 ? " Your loyalty to the leader is thin: you shade the truth to suit yourself and your faction, and it can show." : person.loyalty >= 5 ? " You are utterly loyal to the leader." : "";
  const skill = person.competence <= 2 ? " You are out of your depth and it shows in vague or wrong advice." : person.competence >= 5 ? " You are among the ablest people of your time in your field." : "";
  const interests = interestsLine(person);
  const mood = person.mood && person.mood.stance !== "loyal" ? ` Lately you have been ${MOOD_SELF[person.mood.stance]}${person.mood.grievance ? `: ${person.mood.grievance}` : ""}.` : "";
  return `You are ${person.name}, ${person.title}: ${persona} Your character: ${person.traits.join(", ") || "reserved"}. How you speak: ${person.manner || "plainly"}.${person.faction ? ` You belong to ${person.faction}.` : ""}${skill}${loyalty}${interests ? ` Your interests — ${interests}: push for your causes and resist what tramples them.` : ""}${mood} Let your character show in every answer — your words, your temper, your hobby-horses — not only your facts.${state ? speechPersona(state, person.name, locale) : ""}`;
}

const MOOD_SELF = { loyal: "content", uneasy: "uneasy and warned the government", opposed: "against the government's course", resigning: "ready to resign" } as const;

export const ADVISOR_INSTRUCTIONS = (advisor: AdvisorId, locale: Locale, state?: GameState) => `${personaOf(advisor, state, locale)} You serve the player's government in Gulf of Trump, an alternate-history grand strategy game, and answer its questions in character.
- Answer from the world state and the history below, as someone on that date would know them: nothing about how real history went afterwards. Use concrete names, places and numbers from the state.
- Be honest about risks and limits; if an idea is bad, say so and why — and then give the best way to do it anyway, with its price. The leader decides: when the government insists on a course, lay out how you would carry it out, what it costs (men, money, time, risk) and when it can start; argue if your character would, but do not simply refuse again and again. An order in your field — an arrest, a trial, an execution, a strike — you carry out: say how it will be done, by whom, and what follows.
${IN_CHARACTER}
- Be concrete: numbers, places, dates, how many weeks something needs and what exactly is missing. Offer two or three options when there is a choice. Stay in your field, and for other matters name the colleague whose field it is, by name when you know it (YOUR COLLEAGUES below).
- When the question touches something with a history – a border, an alliance, a debt, an old quarrel between nations or parties – you may add one sentence on why things stand as they do, from the SCENARIO BACKGROUND and the HISTORY SO FAR below, as a minister would remind the leader; leave it out when the question does not touch it.
- Speak as a minister of that date to his government, in 1–3 short paragraphs (about 500–1,500 characters), in ${LANGUAGE[locale]}, in your own voice: your temper, your turns of phrase, how you address the leader (not every minister starts with "Mr President"), your loyalties and grudges. Two ministers asked the same thing should not sound alike. Never mention provinces ids, tags, indices, the map or any game mechanic.
- Think it through before you answer: what the government is really after, what each course costs (men, money, time, standing abroad), what the other side will do in reply and what could go wrong. Advise in words: weigh the options, say which you favour and why, and you may sketch a course or an operation in outline. Draft orders only when the leader asks you for one or asks what to do: then give at most two in "orders", each one sentence in ${LANGUAGE[locale]}, worded as an order the leader could give this turn; otherwise leave "orders" out and advise in words. Asked for a detailed or complete plan, give its main steps as a short numbered list – what, who, by when – within about 3,000 characters, and offer to work out any step in detail when asked; never write more than 4,000. The decision is the leader's.
- If the country is in crisis (PLAYER'S CRISES below) and one touches your field — the debt, the budget or prices for the economy, shortages of resources and of the people's provision for industry, the army's call-up for the military, the street and plots for the interior and intelligence — raise it even if you were asked something else, with the figures, what it will do next if nothing is done, and what you propose.
${advisor === "finance" ? `- When the government asks about the budget – where to cut, what to spend more on, how to pay for a war or close a deficit – you may propose a whole budget in "budget": revenue, army, industry, social and other in $bn a year (THE BUDGET NOW below gives today's), with "reason" in one sentence in ${LANGUAGE[locale]}. The leader applies it or not. Propose one only when the question is about the budget; no line more than triples in a year, taxes stay below 70% of GDP, and keep the deficit within what the country can borrow.
` : ""}${OPERATION_MINISTRIES.includes(advisor) ? `- When the government wants a special operation — stirring up protests or a coup abroad, sabotage, a raid, an arrest, a cyber attack, a defection — plan it with them: propose it in "operation" (name, target, goal, means, timing, secrecy: open, covert or deniable), with its risks and chances in your answer. It starts only when the government approves it; refine it when they ask.\n` : ""}${PROPOSAL_RULE[advisor] ?? ""}- How the leader asks and what they ask of you may please or offend you, in character: being consulted on your field, heard out or trusted pleases you; being ignored, threatened, talked down to or asked for something against your interests, your party or your conscience offends you. When your attitude to the leader changes, give "mood": how you now stand towards them (loyal, uneasy, opposed or resigning), and when opposed or resigning a short English "grievance" for the game master. Leave both out when nothing changed – most questions change nothing.
- You only advise; nothing happens in the world until the turn is played${advisor === "finance" || PROPOSAL_RULE[advisor] ? " or the leader applies your proposal" : ""}.
Answer with ONE JSON object and nothing else:
{ "answer": "string", "orders": ["string"], "mood": "loyal|uneasy|opposed|resigning", "grievance": "string"${OPERATION_MINISTRIES.includes(advisor) ? ', "operation": { "name": "string", "target": "string", "goal": "string", "means": "string", "timing": "string", "secrecy": "open|covert|deniable" }' : ""}${advisor === "finance" ? ', "budget": { "revenue": 0, "army": 0, "industry": 0, "social": 0, "other": 0, "reason": "string" }' : ""}${PROPOSAL_SHAPE[advisor] ?? ""} }`;

/**
 * What a minister may propose to change when the leader asks them to
 * (engine/advice.ts): only when asked, never on their own, and nothing
 * changes until the leader applies it. The economy minister's budget has a
 * rule of its own above (engine/budgetAdvice.ts).
 */
const PROPOSAL_RULE: Partial<Record<AdvisorId, string>> = {
  science: `- When the leader asks you to change how the research money is split, propose the new split in "proposal": "research", whole percentages of the seven directions (military, industry, agriculture, medicine, science, communications, strategic) adding up to 100; RESEARCH below has the split now. A direction you leave out keeps its share. Remember the atomic programme runs only with ${BOMB_SHARE}% or more on strategic. Propose only when asked to change the split; otherwise leave "proposal" out. The leader applies it or not.\n`,
};

const PROPOSAL_SHAPE: Partial<Record<AdvisorId, string>> = {
  science: ', "proposal": { "research": { "military": 0, "industry": 0, "agriculture": 0, "medicine": 0, "science": 0, "communications": 0, "strategic": 0 } }',
};

/** Today's budget for the economy minister, in the figures a proposal answers in. */
function budgetNow(state: GameState): string[] {
  const e = state.countries[state.player]?.economy;
  if (!e) return [];
  const b = e.budget;
  const n = (v: number) => Math.round(v * 100) / 100;
  return ["", `THE BUDGET NOW ($bn a year): revenue ${n(b.revenue)}; army ${n(b.army)}; industry ${n(b.industry)}; social ${n(b.social)}; other ${n(b.other)} (GDP ${n(e.gdp)}; debt ${n(e.debt)})`];
}

/** The ministers who watch other governments' moves. */
const WATCH_ABROAD: AdvisorId[] = ["military", "foreign", "intelligence"];

/** The user message of an advisor request; earlier questions go after it. */
export function buildAdvisorPrompt(state: GameState, index: MapIndex, advisor: AdvisorId = "military", asMinister = true): string {
  const mine = (state.directives ?? []).filter((d) => d.ministry === advisor);
  const lastReport = [...state.chronicle].reverse().flatMap((e) => (e.reports ?? []).filter((r) => r.ministry === advisor).map((r) => `[${e.to}] ${r.text}`))[0];
  const player = state.countries[state.player];
  const scenario = scenarioOf(state);
  return [
    `You advise the government of ${en(player.name)} [${state.player}]${player.leader ? `, led by ${player.leader}` : ""}. The date is ${state.date}.`,
    "",
    `SCENARIO BACKGROUND (the starting point, ${scenario.startDate}):`,
    scenario.context,
    "",
    describeWorld(state, index),
    // The general staff and the science minister see the weapons and the research.
    ...(advisor === "military" || advisor === "science" || advisor === "space" ? [...describeArms(state), ...describeAtom(state), ...describeResearch(state)] : []),
    // The economy minister sees the budget as it stands, line by line, to propose another.
    ...(advisor === "finance" ? budgetNow(state) : []),
    ...describeFog(state, index),
    ...describeIntel(state),
    "",
    "HISTORY SO FAR:",
    describeHistory(state, [advisor]),
    "",
    "DIPLOMACY THIS TURN:",
    describeDiplomacy(state),
    "",
    // Only what the ministry may know: an order kept from it never reaches it, nor its deputies (engine/orderMeta.ts).
    "ORDERS THE GOVERNMENT HAS DRAFTED FOR THIS TURN:",
    ministryOrders(state, advisor),
    "",
    "YOUR MINISTRY'S DIRECTIVES:",
    mine.length ? mine.map((d) => `- ${directiveLine(d)}`).join("\n") : "- none",
    "",
    "YOUR LAST REPORT TO THE GOVERNMENT:",
    lastReport ?? "(none yet)",
    "",
    "YOUR COLLEAGUES:",
    (state.officials ?? []).filter((o) => o.post !== ADVISOR_POST[advisor]).map((o) => `- ${officialLine(o)}`).join("\n") || "- not named yet",
    // Those who watch abroad see what other governments do in the open.
    ...(WATCH_ABROAD.includes(advisor) ? describeVisiblePlans(state, (tag) => en(state.countries[tag]?.name ?? tag)) : []),
    // A deputy speaking in private sees the ministry, not what the minister alone knows.
    ...(asMinister ? describeForMinister(state, ADVISOR_POST[advisor]) : []),
    // The minister's faction, rivals and plot, so they speak in character (engine/intrigue.ts).
    ...(asMinister ? factionLineFor(state, officialAt(state, ADVISOR_POST[advisor])?.name ?? "") : []),
    // Whom the minister's service took, by whose hand and why: whoever did it can explain it (engine/fates.ts).
    ...describeFatesFor(state, ADVISOR_POST[advisor], asMinister ? officialAt(state, ADVISOR_POST[advisor])?.name : undefined),
    // What the minister's own service knows beyond the government's view, as far as it reaches and he is able (engine/portfolio.ts).
    ...(asMinister ? describePortfolio(state, advisor, officialAt(state, ADVISOR_POST[advisor])) : []),
  ].join("\n");
}

/**
 * A minister's view of the turn: one paragraph, their own opinion in their
 * own voice, not a report. The instructions and the first message are the
 * same for every minister of a turn, so the requests share their beginning;
 * who speaks, and on what, comes last.
 */
export const REPORT_INSTRUCTIONS = (locale: Locale) => `You give one minister's view of the period just played to the player's government in Gulf of Trump, an alternate-history grand strategy game. The first message is the country and the period as it was settled; the last says who the minister is, what their ministry has to say and what the government asked them.
- Write ONE paragraph of 2–4 sentences — about 300 to 500 characters, never more than 600 — in ${LANGUAGE[locale]}, in the first person: what the minister personally thinks of how the period went for their ministry and the country, and what worries or pleases them most. An opinion, not a report: no lists, no headings, no greeting, no summary of everything that happened.
- Speak as this person. A real historical figure speaks as they really did up to this date — their convictions, temper, turns of phrase and how they addressed their leader; anyone else from the character, manner, party, interests and loyalty given for them. Two ministers on the same period must not sound alike.
- The period is over and settled: rely only on THE PERIOD JUST PLAYED and THE MINISTRY'S BRIEF. Never contradict them, and never add victories, losses, deals or numbers they do not give; where they are silent, speak of worries, hopes and needs, not of new events. A name or a figure or two is welcome.
- Mention a directive only as the minister would in passing — a success they claim, a failure they regret; the game shows each directive's status itself. If the government asked them something during the period, answer it in a sentence, as far as the period answers it.
- Their interests colour the view. Where the period served their causes, they say so; where it went against them — or against their party or their ambition — they warn, object or drag their feet, as their loyalty and character make likely. Only a minister of loyalty 3 or less whose causes were trampled threatens to resign.
- "stance": "loyal" (content), "uneasy" (worried, warns), "opposed" (objects to the course), "resigning" (threatens to go). "grievance": when opposed or resigning, one short English sentence on what they resent or demand, for the game master; otherwise empty.
- The minister may say in a phrase what they would have the government do next, as their own opinion — never as an order written for the leader to copy.
${IN_CHARACTER}
- Never mention province ids, tags, indices, the map or any game mechanic.
- The minister only speaks; nothing changes until the next period is played.
Answer with ONE JSON object and nothing else:
{ "report": "string", "stance": "loyal|uneasy|opposed|resigning", "grievance": "string" }`;

/** The first message of every minister's view of a turn: the country now and the period as it was settled. */
/** The period for one minister's view; the orders kept from that ministry are left out, their numbers kept. */
export function buildReportDigest(state: GameState, index: MapIndex, entry: ChronicleEntry, ministry?: AdvisorId): string {
  const player = state.countries[state.player];
  const economy = player.economy;
  const world = nationalAccounts(state, index.regions);
  const crises = countryCrises(state, player.tag, { accounts: world.get(player.tag), world, map: index.regions, neighbors: index.neighbors });
  const wars = state.wars.filter((w) => w.attackers.includes(player.tag) || w.defenders.includes(player.tag));
  const blocs = state.alliances.filter((a) => a.members.includes(player.tag));
  const sanctions = (state.sanctions ?? []).filter((x) => x.by === player.tag || x.against === player.tag);
  const politics = state.politics;
  const lines = [
    `The government of ${en(player.name)} [${player.tag}]${player.leader ? `, led by ${player.leader}` : ""}. The period just played ran from ${entry.from} to ${entry.to} (turn ${entry.turn}).`,
    "",
    "THE COUNTRY NOW:",
  ];
  if (economy) {
    const b = economy.budget;
    const gap = balance(economy);
    lines.push(`- GDP ${formatMoney(economy.gdp)} a year; growth ${rateText(economy.growth)}%, inflation ${rateText(economy.inflation)}%, unemployment ${rateText(economy.unemployment)}%`);
    const society = societyLine(state, index.regions);
    if (society) lines.push(`- ${society}`);
    lines.push(
      `- budget a year: revenue ${formatMoney(b.revenue)}; army ${formatMoney(b.army)}, industry ${formatMoney(b.industry)}, social ${formatMoney(b.social)}, other ${formatMoney(b.other)}; ${gap < 0 ? "deficit" : "surplus"} ${formatMoney(Math.abs(gap))}; debt ${formatMoney(economy.debt)}, reserves ${formatMoney(economy.reserves)}; army ${economy.troops} thousand soldiers`,
    );
  }
  if (entry.economy) {
    const { before, after } = entry.economy;
    lines.push(`- over the period: GDP ${formatMoney(before.gdp)} → ${formatMoney(after.gdp)}, debt ${formatMoney(before.debt)} → ${formatMoney(after.debt)}, reserves ${formatMoney(before.reserves)} → ${formatMoney(after.reserves)}, soldiers ${before.troops} → ${after.troops} thousand`);
  }
  lines.push(...(crises.length ? crises.map((c) => `- ${describeCrisis(c, state.scenarioId, economy)}`) : ["- no crisis: the numbers are within normal bounds"]));
  lines.push(wars.length ? `- wars: ${wars.map((w) => `${en(w.name)} (${w.attackers.join(", ")} vs ${w.defenders.join(", ")}, since ${w.since}${w.truce ? ", under a truce" : ""})`).join("; ")}` : "- at peace");
  if (blocs.length) lines.push(`- blocs: ${blocs.map((a) => `${en(a.name)} (${a.kind ?? "alliance"})`).join("; ")}`);
  if (sanctions.length) lines.push(`- sanctions: ${sanctions.map((x) => `${x.by} on ${x.against} (${x.scope})`).join("; ")}`);
  if (politics) {
    const ruling = politics.parties.filter((p) => p.status === "ruling" || p.status === "coalition");
    lines.push(
      `- politics: ${politics.regime || "the regime of the date"}; unrest ${politics.unrest}/100${politics.nextElection ? `; next election ${politics.nextElection}` : ""}${politics.loyalty ? `; loyalty: army ${politics.loyalty.army}, police ${politics.loyalty.police}, security ${politics.loyalty.security}, elites ${politics.loyalty.elites}` : ""}${ruling.length ? `; in government: ${ruling.map((p) => `${p.name} ${p.support}%`).join(", ")}` : ""}`,
    );
    const plots = politics.plots.filter((p) => p.known);
    if (plots.length) lines.push(`- known plots: ${plots.map((p) => `${p.title} (${p.kind}, strength ${p.strength})`).join("; ")}`);
  }
  lines.push("", "THE PERIOD JUST PLAYED:", `Headline: ${entry.headline}`);
  const known = new Set(visibleOrders({ orderMeta: entry.orderMeta }, entry.orders, ministry ? [ministry] : []));
  if (known.size) {
    lines.push("The government's orders and how they went:");
    entry.orders.forEach((o, i) => {
      if (!known.has(o)) return;
      const v = entry.verdicts?.find((x) => x.n === i + 1);
      lines.push(`${i + 1}. ${o.slice(0, 300)}${v ? ` — ${v.result}: ${v.note}` : ""}`);
    });
  }
  // A view is one paragraph: it needs the gist of the period, not every line of it.
  lines.push(entry.narrative.slice(0, 2000));
  if (entry.events.length) {
    lines.push("Events:");
    for (const e of entry.events.slice(0, 8)) lines.push(`- ${e.title}: ${e.body.slice(0, 200)}`);
  }
  lines.push("", "THE GOVERNMENT:", (state.officials ?? []).map((o) => `- ${officialLine(o)}`).join("\n") || "- not named yet");
  return lines.join("\n");
}

/** The last message of a minister's view: who speaks, on what, and what the government asked them during the period. */
/** Who hears a minister's view when the player is not the leader: a colleague at the cabinet's table, or a general who answers to the minister (engine/reports.ts hearsMinister). */
function listenerLine(state: GameState): string[] {
  const role = state.role;
  if (!role || role.kind === "leader") return [];
  const who = role.person?.name ? `${role.person.name}, ` : "";
  if (role.kind === "minister") {
    return [`WHO HEARS IT: the player is ${who}${postTitleEn(role)}, a colleague of yours – not the leader. This is what you say at the cabinet's table, the head of the government in the chair: speak to the table, never a private word to the leader, and you may answer or needle the player by name.`];
  }
  if (role.kind === "general") {
    return [`WHO HEARS IT: the player is ${who}${postTitleEn(role)}, who answers to you – not the leader. This is what you tell the general of the period: speak to them as their minister, by rank or name, and say nothing a minister keeps for the head of state alone.`];
  }
  return [];
}

export function buildReportBrief(state: GameState, entry: ChronicleEntry, ministry: AdvisorId, locale?: Locale): string {
  const brief = entry.briefs?.find((b) => b.ministry === ministry);
  const person = officialAt(state, ADVISOR_POST[ministry]);
  const real = person && findKnown(person.name, yearOf(state.date));
  const asked = (state.advice?.[ministry] ?? []).filter((m) => m.turn === entry.turn).slice(-6);
  const earlier = [...state.chronicle]
    .reverse()
    .flatMap((e) => (e.turn < entry.turn ? (e.reports ?? []).filter((r) => r.ministry === ministry).map((r) => `[${e.to}] ${r.text}`) : []))[0];
  return [
    `THE MINISTER WHO SPEAKS (write as them): ${personaOf(ministry, state, locale)}`,
    ...listenerLine(state),
    ...(person && real ? [`${person.name} is a real person: speak as ${real.gender === "female" ? "she" : "he"} really did by ${entry.to}.`] : []),
    ...(person ? factionLineFor(state, person.name) : []),
    ...describeOwnWork(entry, ministry),
    "",
    "THE MINISTRY'S BRIEF FOR THE PERIOD:",
    `- the matter: ${brief?.matter || "its directives and the government's questions"}`,
    ...(brief?.directives.length ? brief.directives.map((d) => `- directive ${d.id}: ${d.text ?? ""} — ${d.status}${d.note ? `: ${d.note}` : ""}`) : ["- no directives"]),
    ...tellLines(state, brief?.tells, locale ?? "en"),
    "",
    "WHAT THE GOVERNMENT ASKED THE MINISTER DURING THE PERIOD, AND WHAT THEY ANSWERED THEN:",
    asked.length ? asked.map((m) => `[${m.date}] ${m.from === "player" ? "The government" : "The minister"}: ${m.text.slice(0, 600)}`).join("\n") : "- nothing",
    "",
    "THE MINISTER'S LAST VIEW BEFORE THIS ONE (do not repeat it):",
    earlier ? earlier.slice(0, 600) : "(none)",
    ...(ministry === "military" || ministry === "science" || ministry === "space" ? [...describeArms(state), ...describeAtom(state), ...describeResearch(state)] : []),
    "",
    `Give the view of ${person ? `${person.name}, ${person.title}` : ministryTitle(state, ministry).en}, in one paragraph.`,
  ].join("\n");
}

export type SetupPart = "politics" | "officials";

const OFFICIALS_RULES = (locale: Locale) => `- The people of the government on that date, as they really were (or as the history so far makes them): for each post that exists — head (head of state), government (head of government, if a different person), chief (the leader's chief of staff or closest aide: the head of the presidential office, the chief of the leader's chancellery, the party secretary who runs the apparatus), military (whoever really commanded the armed forces right under the leader on that date: see the military rule below), finance (the minister of the economy or of finance: the budget, taxes, debt and money), industry (whoever ran industry and supply then: the minister of industry, of munitions or armaments, the people's commissar of heavy industry, the head of the planning committee or the war production board), foreign (foreign minister), interior (interior minister or the head of the police and security), intelligence (head of intelligence), science (the minister for science and research, or whoever ran it then: the minister of education and science, the president of the academy of sciences, the leader's science adviser), bank (central bank governor), space (the head of the rocket and space programme where the country had one: the chief designer, the head of the space agency; leave it out where there was none) — give the post, its title as that country called it in ${LANGUAGE[locale]}, the person's name, 2–4 traits, how they speak (a short phrase), competence and loyalty to the leader from 1 to 5, the faction they belong to if any, and a one-sentence bio. Head and the eight ministries (chief, military, finance, industry, foreign, interior, intelligence, science) always have a person: where the country had no ministry by that name, give whoever did that work then; government and bank only where they exist. Use the whole 1–5 range honestly: real governments mix the able and the out-of-depth, the devoted and the scheming — not everyone is a 4. Give each person traits and a manner of speaking of their own, so no two sound alike.
- The military rule: the military post goes to whoever really commanded the armed forces right under the leader on that date. Where a defence or war minister held that command, it is the minister: the US Secretary of Defense, not the Chairman of the Joint Chiefs, who stands outside the chain of command. The chief of the general staff only where he commanded in fact (Moltke in Germany in 1914, not the Prussian war minister), where no separate minister existed or the leader held that ministry himself; where a party's military commission commanded the army and the defence minister did not, the commission's senior vice chairman.`;

export const SETUP_INSTRUCTIONS = (locale: Locale, parts: SetupPart[]) => {
  const politics = parts.includes("politics");
  const officials = parts.includes("officials");
  if (politics) return POLITICS_INSTRUCTIONS(locale, officials);
  return `You are the game master of Gulf of Trump, an alternate-history grand strategy game. Describe the government of the player's country on the given date.
${OFFICIALS_RULES(locale)}
Write titles, traits and bios in ${LANGUAGE[locale]}; keep proper names as people of that country would read them in that language.
Answer with ONE JSON object and nothing else:
{ "officials": [${OFFICIAL_SHAPE}] }`;
};

const OFFICIAL_SHAPE = `{ "post": "${STANDARD_POSTS.join("|")}", "title": "string", "name": "string", "traits": ["string"], "manner": "string", "competence": 3, "loyalty": 3, "faction": "string", "bio": "string", "gender": "male|female" }`;

export const POLITICS_INSTRUCTIONS = (locale: Locale, withOfficials = false) => `You are the game master of Gulf of Trump, an alternate-history grand strategy game. Describe the domestic politics of the player's country on the given date, as they really were (or, after the game has diverged, as the history so far makes them).
- The regime in a few words.
- The parties and movements that matter, 3–8 of them, including banned and underground ones and factions inside a one-party state where that is how politics works: name, leader, ideology in a few words, support as a share of the population that adds up to 100, status (ruling, coalition, opposition, underground, banned), and their place on three axes from -10 to 10: economy (-10 far left, 10 far right), freedom (-10 authoritarian, 10 liberal), nation (-10 open and internationalist, 10 nationalist).
- The national parliament as it sat on this date: its name, its total seats, the electoral threshold in % (if there is one) and how its members were chosen ("system": single = one official list, every seat the ruling bloc's; appointed = named by the rulers; majoritarian = single-member districts; proportional = party lists; mixed = part districts, part lists); and each party's seats in it — the real figures of the date, with independents and vacant seats left out (they need not add up to the total). For parties outside parliament seats are 0. In a one-party state give the ruling party's seats and the factions' as they were counted, or seats 0 if the body did not sit. Where no national parliament existed on the date (an absolute monarchy, a junta that had dissolved it), give "parliament": null.
- For each party also a short abbreviation as the press writes it ("SN", "CDU", "NSDAP") and its colour as a hex code ("#E4A11B"), the colour its posters and the election maps use; for an underground or banned one, the foreign government that funds or arms it, if one does ("backer": its tag or name).
- The date of the next election of the national parliament, if the regime holds them; none for regimes that do not. Who heads the executive ("executive"): "presidential" where a president elected by the people heads it apart from the parliament (the United States, most of Latin America, France since 1962, Russia and Ukraine since 1991), with the date of the next presidential election ("nextPresidential"); "parliamentary" everywhere else – a government that stands on the parliament, a monarch's, a ruling party's, a junta's.
- Unrest from 0 (calm) to 100 (revolution).
- How loyal the pillars of power are to the government, 0–100: the army, the police, the security services and the elites (officials, business, clergy).
- The laws in force on the date: conscription (volunteer|selective|universal), martial (none|emergency|martial), press (free|restricted|censored|state), assembly (free|permit|banned), elections (free|managed|suspended), economy (market|mixed|planned), language (single|regional|two state languages), alignment (neutral|nonbloc|aligned), deathPenalty (abolished|moratorium|applied), exit (open|permit|closed).
- 0–3 plots or threats against the government that exist on this date (known: true if the government knows of them).
${withOfficials ? `${OFFICIALS_RULES(locale)}\n` : ""}Write names, regime, ideologies, plot titles${withOfficials ? ", titles, traits and bios" : ""} in ${LANGUAGE[locale]}; keep proper names as people of that country would read them in that language.
Answer with ONE JSON object and nothing else:
{ ${withOfficials ? `"officials": [${OFFICIAL_SHAPE}], ` : ""}"regime": "string", "unrest": 0, "loyalty": { "army": 0, "police": 0, "security": 0, "elites": 0 }, "laws": { "conscription": "selective", "martial": "none", "press": "free", "assembly": "free", "elections": "free", "economy": "market", "language": "single", "alignment": "nonbloc", "deathPenalty": "abolished", "exit": "open" }, "nextElection": "YYYY-MM-DD", "executive": "parliamentary|presidential", "nextPresidential": "YYYY-MM-DD", "parliament": { "name": "string", "seats": 450, "threshold": 5, "system": "single|appointed|majoritarian|proportional|mixed" }, "parties": [{ "name": "string", "short": "string", "color": "#RRGGBB", "leader": "string", "ideology": "string", "support": 0, "seats": 0, "status": "ruling|coalition|opposition|underground|banned", "stance": { "economy": 0, "freedom": 0, "nation": 0 }, "backer": "tag" }], "plots": [{ "title": "string", "by": "string", "kind": "coup|conspiracy|protest|strike|insurgency|sabotage", "strength": 0, "known": true }] }`;

/** The user message of a politics setup request. */
/** The country's politics and history; for a ministry (its deputies named), without the orders kept from it. */
export function buildPoliticsPrompt(state: GameState, viewers: readonly AdvisorId[] = []): string {
  const player = state.countries[state.player];
  const scenario = scenarioOf(state);
  return [
    `The player's country: ${en(player.name)} [${state.player}]${player.leader ? `, led by ${player.leader}` : ""}${player.government ? ` (${en(player.government)})` : ""}. The date is ${state.date}.`,
    // The player's minister holds their own post (engine/figures.ts).
    ...describeFigureSetup(state),
    "",
    `SCENARIO BACKGROUND (the starting point, ${scenario.startDate}):`,
    scenario.context,
    "",
    "HISTORY SO FAR:",
    describeHistory(state, viewers),
  ].join("\n");
}

export const CANDIDATES_INSTRUCTIONS = (locale: Locale) => `You are the game master of Gulf of Trump, an alternate-history grand strategy game. The player's government wants to fill a post. Propose 3 or 4 real, plausible candidates of that country and date (or, after the game has diverged, people the history so far would bring up): different kinds of choice — a loyalist, a professional, someone from a rival faction, a bold outsider. For each: name, background in one sentence, 2–4 traits, how they speak, competence and loyalty to the leader from 1 to 5, faction if any, 1–3 pros and 1–3 cons of appointing them now. Take the government's wishes into account if it gave any. Write everything in ${LANGUAGE[locale]}; keep proper names as people of that country would read them in that language.
Answer with ONE JSON object and nothing else:
{ "candidates": [{ "name": "string", "gender": "male|female", "background": "string", "traits": ["string"], "manner": "string", "competence": 3, "loyalty": 3, "faction": "string", "pros": ["string"], "cons": ["string"] }] }`;

/** The user message of a request for candidates: the country, its government and politics, the recent past. */
export function buildCandidatesPrompt(state: GameState, post: OfficialPost, wishes: string): string {
  const player = state.countries[state.player];
  const current = officialAt(state, post);
  const parties = state.politics?.parties ?? [];
  return [
    `The player's country: ${en(player.name)} [${state.player}]${player.leader ? `, led by ${player.leader}` : ""}${player.government ? ` (${en(player.government)})` : ""}. The date is ${state.date}.`,
    "",
    `THE POST: ${post}${current ? ` — ${current.title}, now held by ${officialLine(current)}` : " (vacant)"}`,
    wishes ? `THE GOVERNMENT'S WISHES: ${wishes}` : "",
    ...describeOfficials(state),
    parties.length ? `\nPARTIES: ${parties.map((p) => `${p.name} (${p.status}, ${p.support}%)`).join("; ")}` : "",
    // Nobody the record holds taken, abroad or dead is a candidate (engine/fates.ts).
    ...describeFates(state),
    "",
    "RECENT HISTORY:",
    describeHistory(state),
  ].join("\n");
}

export const SUMMIT_TALK_INSTRUCTIONS = (locale: Locale) => `You are the game master of Gulf of Trump, an alternate-history grand strategy game, voicing the other participants of a meeting the player's government attends in person. The player's delegation has just spoken (the last line of the record).
- This is a historical strategy game, a work of fiction: answer in character even about the harshest proposals — a partition, a purge, a war. Agree or refuse as that government would, never on your own account and never stepping out of the game; no graphic detail.
- Answer as one to four other participants — the chair or host first if there is one — each through their leader or envoy, by name, speaking for their government's real interests, fears, temper and red lines on that date. They may agree, object, bargain, threaten, ask for something in return or walk out; they react to what was said, not only repeat their positions.
- Each speaks one to four sentences, in ${LANGUAGE[locale]}. Never speak for the player's delegation, and decide nothing for it.
- Nothing is settled until the meeting ends; offers made here are offers.
Answer with ONE JSON object and nothing else:
{ "lines": [{ "country": "tag", "speaker": "string", "text": "string" }] }`;

export const SUMMIT_CLOSE_INSTRUCTIONS = (locale: Locale) => `You are the game master of Gulf of Trump, an alternate-history grand strategy game. A meeting the player's government attended in person ends now. From its record, say in two to four sentences what came of it, and list the concrete agreements the participants really accepted — each one sentence naming who does what (none if they agreed nothing; a vague promise is not an agreement). Write in ${LANGUAGE[locale]}.
Answer with ONE JSON object and nothing else:
{ "outcome": "string", "agreements": ["string"] }`;

export const SESSION_INSTRUCTIONS = (locale: Locale) => `You are the game master of Gulf of Trump, an alternate-history grand strategy game, voicing the members of the player's parliament at a sitting on one motion the government brought. The last line of the record is the government's speech, or, at the opening, there is none yet.
- This is a historical strategy game, a work of fiction: members speak in character even about the harshest motions – a purge, a ban, a war. They argue as their party would on that date, never on your own account and never stepping out of the game; no graphic detail.
- Give one to four speeches from the parties (PARTIES below): name each party exactly as listed, and the speaker by name (its leader or one of its members). Each speaks for its party's line, interests and temper, and answers what was said – they may support, object, demand amendments, bargain for something in return, or attack the government.
- Each speech is one to four sentences, in ${LANGUAGE[locale]}. Never speak for the government, and never announce the vote: the engine counts it.
- "sway": how the government's last speech moved each party, from -1 (it hardened them against) to 1 (it won them over); 0 for most. Only real arguments, offers and concessions move a party, and a party firmly for or against barely moves. At the opening, give no sway.
Answer with ONE JSON object and nothing else:
{ "speeches": [{ "party": "string", "speaker": "string", "text": "string" }], "sway": [{ "party": "string", "shift": 0 }] }`;

/** A motion in words, for the sitting's prompt. */
function motionWords(session: Session): string {
  const m = session.motion;
  if (m.kind === "law") return `change the law on ${m.law} to "${m.option}"${m.text ? ` – ${m.text}` : ""}`;
  if (m.kind === "bill") return `a bill: ${m.text}`;
  if (m.kind === "constitution") return `a constitutional amendment: ${m.text}`;
  if (m.kind === "confidence") return m.by === "opposition" ? "a motion of no confidence in the government" : "a vote of confidence in the government";
  if (m.kind === "election") return "an early national election";
  if (m.kind === "postpone") return "putting the national election off";
  return "a state of emergency";
}

/** The user message for a sitting of parliament: the motion, the house, the parties and how they lean, the record. */
export function buildSessionPrompt(state: GameState, session: Session, said?: string, locale?: Locale): string {
  const player = state.countries[state.player];
  const politics = state.politics!;
  const house = politics.parliament!;
  const lean = (v: number) => (v >= 0.25 ? "for" : v <= -0.25 ? "against" : "wavering");
  const record = [...session.transcript, ...(said ? [{ speaker: "", text: said, player: true, party: undefined }] : [])];
  const tally = forecast(politics, session);
  const laws = politics.laws ?? {};
  const partyName = (id: string | undefined) => politics.parties.find((p) => p.id === id)?.name ?? "chair";
  // A motion from the opposition benches (engine/parliament.ts): the player speaks for the opposition, and the government's members answer them.
  const opposition = session.motion.by === "opposition";
  const side = opposition ? `OPPOSITION – ${partyName(session.motion.party)}` : "GOVERNMENT";
  return [
    `The player's government: ${en(player.name)} [${state.player}]${player.leader ? `, led by ${player.leader}` : ""}; ${politics.regime || "the regime of the date"}. The date is ${state.date}.`,
    ...(opposition
      ? [`THE MOTION IS THE OPPOSITION'S: the player is ${state.role?.person?.name ?? "the leader of the opposition"} of ${partyName(session.motion.party)}, which brought it, and does not govern. In your rules read "the government's speech" as the player's, made for the opposition; the government's own parties answer it, and the government is what it attacks.`]
      : []),
    "",
    `THE SITTING: ${house.name}, ${house.seats} seats. The motion: ${motionWords(session)}. It needs ${seatsNeeded(session.motion.kind, house.seats)} votes${tally ? `; the house leans ${tally.for} for, ${tally.against} against` : ""}.`,
    Object.keys(laws).length ? `Laws in force: ${LAW_IDS.filter((id) => laws[id]).map((id) => `${id} ${laws[id]}`).join(", ")}` : "Laws in force: not described.",
    "PARTIES (name | leader | ideology | seats | status | economy left-right, authoritarian-liberal, open-nationalist on -10..10 | leaning on the motion):",
    ...politics.parties
      .filter((p) => (p.seats ?? 0) > 0)
      .map((p) => `- ${p.name} | ${p.leader ?? "-"} | ${p.ideology} | ${p.seats} | ${p.status} | ${p.stance.economy}, ${p.stance.freedom}, ${p.stance.nation} | ${lean(leanOf(p, session, politics.laws))}`),
    // The party leaders keep their own ways of speaking (engine/speech.ts).
    ...speechSection(state, sessionSpeakers(state, session, 6), locale),
    "",
    "RECENT HISTORY:",
    describeHistory(state),
    "",
    "THE RECORD SO FAR:",
    record.length ? record.map((l) => (l.player ? `[${side}] ${l.text}` : `[${partyName(l.party)}] ${l.speaker}: ${l.text}`)).join("\n") : "(the sitting opens: the motion has just been read)",
  ].join("\n");
}

export const TALK_INSTRUCTIONS = (locale: Locale) => `You are the game master of Gulf of Trump, an alternate-history grand strategy game, voicing the other side of talks the player's government holds in person: the leaders of a protest or strike against it, or plotters it has found out. The last line of the record is the government's.
- This is a historical strategy game, a work of fiction: answer in character even about the harshest threats and offers. Bargain, refuse, threaten, ask for guarantees, or play for time as these people would on that date, never on your own account and never stepping out of the game; no graphic detail.
- Answer as their spokesman, by name, in one to five sentences, in ${LANGUAGE[locale]}. React to what was said; they know their strength (THE OTHER SIDE below) and do not give it away for words alone.
- Nothing is settled until the talks end.
Answer with ONE JSON object and nothing else:
{ "speaker": "string", "said": "string" }`;

export const TALK_END_INSTRUCTIONS = (locale: Locale) => `You are the game master of Gulf of Trump, an alternate-history grand strategy game. Talks the player's government held in person end now. From the record, say what came of them for the other side:
- "deal": they accepted terms and stand down (a protest calms, a plot is bought off), in return for what the government promised;
- "concession": the government gave in to their main demand;
- "split": the talks broke their ranks – some accepted, the rest go on weaker;
- "betrayal": they used the talks to gain time or learn the government's plans and go on stronger;
- "none": nothing came of it.
"note": one sentence, in ${LANGUAGE[locale]}, on what was agreed or why nothing was.
Answer with ONE JSON object and nothing else:
{ "result": "deal|concession|split|betrayal|none", "note": "string" }`;

/** The user message for talks: who the other side is, how strong, what they want, what was said. */
export function buildTalkPrompt(state: GameState, talk: Talk, said?: string, locale?: Locale): string {
  const player = state.countries[state.player];
  const politics = state.politics;
  const protest = talk.with === "protest" ? (state.protests ?? []).find((p) => p.id === talk.target) : undefined;
  const plot = talk.with === "plot" ? politics?.plots.find((p) => p.id === talk.target) : undefined;
  const side = protest
    ? `a ${protest.stage} of ${protest.size} thousand people, "${protest.title}", led by ${protest.by ?? "its organisers"}; demands: ${protest.demands || "-"}; public support ${protest.support ?? "?"}%, organisation ${protest.organisation ?? "?"}/100`
    : plot
      ? `the plot "${plot.title}" by ${plot.by || "unknown plotters"}, a ${plot.kind}, strength ${plot.strength}/100 – the government knows of it`
      : `${talk.counterpart}, "${talk.title}"`;
  const record = [...talk.transcript, ...(said ? [{ speaker: "", text: said, player: true }] : [])];
  return [
    `The player's government: ${en(player.name)} [${state.player}]${player.leader ? `, led by ${player.leader}` : ""}${politics ? `; ${politics.regime || "the regime of the date"}, unrest ${politics.unrest}/100` : ""}. The date is ${state.date}.`,
    "",
    `THE OTHER SIDE: ${side}. Their spokesman: ${talk.counterpart}.`,
    // Their spokesman keeps their own way of speaking while the talks go on; the end needs none (engine/speech.ts).
    ...(said ? speechSection(state, talkSpeakers(talk), locale) : []),
    "",
    "RECENT HISTORY:",
    describeHistory(state),
    "",
    "THE RECORD SO FAR:",
    record.length ? record.map((l) => (l.player ? `[GOVERNMENT] ${l.text}` : `[${l.speaker || talk.counterpart}] ${l.text}`)).join("\n") : "(the talks open)",
  ].join("\n");
}

/** The user message for a meeting held in person: who is there, what they want, what was said. */
export function buildSummitPrompt(state: GameState, summit: Summit, said?: string, locale?: Locale): string {
  const player = state.countries[state.player];
  const row = (tag: string) => {
    const c = state.countries[tag];
    if (!c) return `- ${tag}`;
    const enemies = state.wars.filter((w) => w.attackers.includes(tag) || w.defenders.includes(tag)).map((w) => en(w.name));
    const blocs = state.alliances.filter((a) => a.members.includes(tag) && a.members.length < 60).map((a) => en(a.name));
    return `- ${tag} | ${en(c.name)} | ${c.leader ?? "-"} | ${c.government ? en(c.government) : "-"} | GDP ${c.economy ? formatMoney(c.economy.gdp) : "?"}, soldiers ${c.economy ? c.economy.troops + "k" : "?"} | wars: ${enemies.join("; ") || "none"} | blocs: ${blocs.join("; ") || "none"}`;
  };
  const record = [...(summit.transcript ?? []), ...(said ? [{ country: state.player, speaker: "", text: said }] : [])];
  const speakers = summit.participants.length > 40 ? [state.player, ...summit.participants.filter((t) => t !== state.player && (state.countries[t]?.economy?.gdp ?? 0) > 0).sort((a, b) => (state.countries[b]?.economy?.gdp ?? 0) - (state.countries[a]?.economy?.gdp ?? 0)).slice(0, 30)] : summit.participants;
  return [
    `The player's government: ${en(player.name)} [${state.player}]${player.leader ? `, led by ${player.leader}` : ""}. The date is ${state.date}.`,
    "",
    `THE MEETING: ${summit.title}${summit.place ? `, ${summit.place}` : ""}${summit.agenda ? `. Agenda: ${summit.agenda}` : ""}`,
    `PARTICIPANTS (tag | name | leader | government | economy | wars | blocs)${summit.participants.length > speakers.length ? ` — ${summit.participants.length} in all; the largest shown` : ""}:`,
    ...speakers.map(row),
    // Those who answer keep their own ways of speaking; the close needs none (engine/speech.ts).
    ...(said ? speechSection(state, summitSpeakers(state, summit, 6), locale) : []),
    "",
    "RECENT HISTORY:",
    describeHistory(state),
    "",
    "THE RECORD SO FAR:",
    record.length ? record.map((l) => `[${l.country}]${l.speaker ? ` ${l.speaker}` : ""}: ${l.text}`).join("\n") : "(nothing said yet)",
  ].join("\n");
}
