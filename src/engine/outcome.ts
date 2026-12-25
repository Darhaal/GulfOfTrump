import { z } from "zod";
import { garrisonsField, moveGarrisons, sanitizeGarrisons, type GarrisonWord } from "./garrisons";
import { applyAbroad, castAbroad, postponePlayerElection } from "./abroad";
import { decide } from "./decisions";
import { aidField, applyAidOrders, keepAid, sendAid } from "./aid";
import { recordAnnals } from "./annals";
import { rationNeutrals, seaOpenings } from "./seaTrade";
import { MAX_TURN_ORDERS } from "./turnLimits";
import { endPlayerUnion, freeRepublics, inheritUnion, inheritUnionMoney, leaveUnion, markUnionLeaves, nationOf, republicOf, splitByNations, wakeRepublics } from "./union";
import { emigrate, evadeDraft, withoutEmigrants } from "./exodus";
import { recordGenerations } from "./generations";
import { advanceCaptivity, captivesOfPeriod, honourFallen, honoursField, prisonersField, rallyNow, sanitizePrisoners } from "./captivity";
import { advanceArsenals, armsField, armsRoom, placeOrders, routeShare, sanitizeArms, sanitizeOrders, treatyRoom, type ArmsLoss, type Delivery } from "./arsenal";
import { ADVISORS } from "./advisors";
import { applyIntrigues, castIntrigues } from "./deputies";
import { applyMinisters, castMinisters, keepLevers, watchedParties } from "./ministers";
import { countryColor, isHexColor } from "./colors";
import { advance, fightDays, foughtShare, leavesDayOpen, showsHour, turnDays, warSpan, yearOf, type TurnParts } from "./calendar";
import { advanceCommand } from "./command";
import { roll } from "./dice";
import { roundTurn, shortTurn, weekShare } from "./turnTime";
import { unrestFloor } from "./crises";
import { capSwing, holdUnrest, playerCrises, unrestCauses, type Floors } from "./floors";
import { advanceEconomies, budgetColonies, budgetInBillions, dealCeiling, followLand, foundBooks, goneCountries, jumpUnrest, limitChange, mobiliseNorm, nationalAccounts, seedEconomies, snapshot, STEP_YEARS, towardOnShortTurn } from "./economy";
import { applyForeign, BLOC_KINDS, endArmisticesAtWar, endWar, foreignFields, historyTruceParts, historyTreaties, historyTruces, sanitizeForeign } from "./foreign";
import { scenarioOf } from "./scenarios";
import { mergeCuts, type SeaCut, seaCutsOf } from "./forces";
import { frontMoves, frontStrength } from "./fronts";
import { planStances, planTurn, settleUnits, type TurnPlan } from "./formations";
import { BEHIND_CALL_UP, clearOrphanFronts, landOwners, markBehind, returnToAllies } from "./occupation";
import { withdrawAfterHandover } from "./handover";
import { advanceStrategies } from "./strategy";
import { applyWithdrawals, landOrders } from "./withdrawal";
import { advanceIntel, castIntelOrders } from "./intel";
import { costsByCountry, periodCosts, recordWarLosses, reportLosses, sanitizeWarLosses, takeWarLosses, warExchange, warLossesField, type WarLossEntry } from "./warLosses";
import { applyWarMeans, readState, willToFight } from "./warMeans";
import { advanceIntentions, agreedWithPlayer, agreementNames, carryOutPlans, castPlans, plannedWars, planGate, recordWill, standsBy, warName, type PlanMove } from "./intentions";
import { castIncidents } from "./incidents";
import { plannedness } from "./plan";
import { foundZone, zoneTurn } from "./zones";
import type { Laws } from "./laws";
import { turnShocks, widenOf } from "./shocks";
import { applyCabinet, cabinetField, cabinetStrikes, castCabinet, holdUpDirectives, markDownVerdicts, sanitizeSway } from "./intrigue";
import { takeOffer } from "./peaceOffers";
import { samePerson, syncRulers } from "./people";
import { advanceParties, sanitizePartyWords } from "./partyLife";
import { applyPolitics, holdPlayerElection, loyaltyOf, politicsField } from "./politics";
import { holdsElections, seatHouse, seatingOf, withElectionDay } from "./parliament";
import { applyPresidential, castPresidential } from "./presidency";
import { briefsFor, hearsMinister, ministriesField, sanitizeMinistries } from "./reports";
import { castTells, withTells } from "./secrets";
import { applyOfficials, officialsField } from "./government";
import { DEFAULT_HELD } from "./held";
import { turnArmies } from "./turnArmies";
import { growPopulation, losePopulation, peopleIn, peopleOf, takeDead } from "./population";
import { populationField } from "./population.schema";
import { allied, endPactsAtWar, greatPowers, landNeighbours, leastTrust, pactBan, powers, warBetween } from "./relations";
import { tradeUntil } from "./treatyTerms";
import { renewTrades } from "./policies";
import { placesNamed } from "./whereabouts";
import { applySanctions, sanctionCuts, sanctionExportCuts, sanctionsField } from "./trade";
import { applyDeals, booksNow, dealsField, settleDeals } from "./deals";
import { answerProposals } from "./negotiation";
import { applyFunds, fundsField, keepFunds } from "./funds";
import { applyProclamation } from "./identity";
import { advanceResearch, applyResearchWords, playerAtomRate, sanitizeResearch } from "./research";
import { advanceAtom, answerWar, applyAtomWords, applyStrikes, atomField, castStrikes, openStrikeWars, sanitizeAtom, strikeDeaths, strikeVerdicts, type AtomWords } from "./atom";
import { applyLadder, applyNuclearFront, applyNuclearRestraint, castLadder, deterrence, deterStances, haltPlan, haltStances, haltTransfers, nuclearTruces } from "./nuclear";
import { advanceEnergy, beginPlants, energyField, sanitizeEnergy, type EnergyWords } from "./energy";
import { populationBonus } from "./researchEffects";
import { applyEffort, sanitizeEffort } from "./researchEffort";
import { advanceSpace, applySpaceWords, sanitizeSpace, spaceField, type SpaceWords } from "./space";
import { advanceJoint, castJoint } from "./joint";
import { advanceTechnology, applyInvention, sanitizeInvention, type InventionWord } from "./technology";
import { applySport, castSport, sanitizeSport, sportField, type SportWords } from "./sport";
import { applyOpposition, castRepression, checkElectionDefeat, isOpposition, keepGovernment, maxShift, oppositionField, regimeNow, sanitizeOpposition } from "./role";
import { capitalOf, moveSeats } from "./capitals";
import { applyCivilians, civilianToll } from "./civilians";
import { clockPockets } from "./pockets";
import { advanceCivilWars, castCivilWars, overthrowSplits, riseSplits, settleCivilWar, startCivilWar, type Split } from "./civilWar";
import { applyStrain, peopleByCountry, strainOf, trackMobilisation } from "./mobilisation";
import { figureField, governs, isFigure, sanitizeFigure, withoutPlayerPost } from "./figures";
import { applyFate, castFate } from "./fate";
import { markFiles } from "./files";
import { barredFromOffice, fatesField, markTold, mayLead, outOfPlay, recordFates, watchArrests } from "./fates";
import { actsField, applyBills, billsField, type CityName, proclamationOf, sanitizeActs, type TurnAct } from "./acts";
import { adjustTaken, carry, matchTown, townShare } from "./towns";
import { distanceKm, mapIndexOf, reachableProvinces, STRAIT_KM, withinReach } from "./provinces";
import { leaveOutForeign } from "./fieldLanguage";
import { applyDelegation, applyEnvoys, delegationField, envoysField, sanitizeDelegation, sanitizeEnvoys, type EnvoyWord } from "./envoys";
import { applyOverthrow, applyProtests, endOrphanedProtests, overthrowField, protestsField, updateExile } from "./unrest";
import { applyPeaceTerms, canDictate, inWar, otherSide, peaceAsked, peaceTermsField, playerPeace, payExileArmies, sanitizePeaceTerms, settleWars, standingOffers, yieldWar, type PeaceAnswer, type PeaceTermsEntry } from "./warEnd";
import { saysName } from "./warOrders";
import { liveEnemies } from "./warSides";
import { agreedCessions, agreedEnds, agreedWithdrawals, applyCession, confirmedEnds, dictatedTerms, freePeaces, landKept, leaverBy, leaving, madeEnds, orderedEnds, seeksTruce, settlesWar, speaking, stillShown, truceAnswer, undoneOrders, whyVoid, type FreePeace } from "./warWord";
import {
  advanceClients,
  applyClientActions,
  clientsField,
  installOnCapitulation,
  provisionalChance,
  provisionalField,
  sanitizeClients,
  sanitizeProvisional,
  setUpProvisional,
  type ClientAction,
  type ProvisionalEntry,
} from "./provisional";
import { bordersBefore } from "./history";
import { applyRepressions, castRepressions, enforceOperations, enforceVerdicts, withoutDeported } from "./repressions";
import { applyColonies, castColonies, coloniesField, colonyName, colonySeed, playerColonies, sanitizeColonyWords } from "./colonies";
import { applyMovements, castMovements, linkMovementWars, movementCalled, movementName, movementSplits, movementsField, playerMovements, sanitizeMovementWords } from "./movements";
import { advanceRecognition, applyRecognitionWords, payPatrons, recognitionField, sanitizeRecognitionWords, strikeOnGuard } from "./recognition";
import { applyUnions, castUnions, dissolveTransfers, gateUnionLines, holdDealRevenue, sanitizeUnionWords, unionField, unionTransfers, type UnionWords } from "./republics";
import { advanceSociety } from "./society";
import { plantsOf } from "./plants";
import { advancePeople } from "./societyRecord";
import { withoutNulls } from "./json";
import { slug, tr } from "./text";
import { EVENT_KINDS, REGIME_KINDS } from "./types";
import type { AppliedChange, ChronicleEntry, ColonyCourse, Correction, DelegationVote, GameState, Locale, Localized, MapIndex, MapRegion, MovementAnswer, OrderVerdict, RegionState, War, WeaponKind } from "./types";
import { applyCabinetShape, ministryOpen, nameNewMinistries, postClosed } from "./ministries";
import { entrust, lapseOrders, marksOfTurn } from "./orderMeta";
import { paperField, sanitizePaper } from "./paper";

/**
 * What the model returns for a turn. The schema is lenient on purpose:
 * missing arrays become empty and unknown enum values fall back, so a
 * slightly-off answer still plays. Whether a change is *allowed* is decided
 * afterwards by sanitizeOutcome, against the state.
 */
const tag = z.string().trim().min(1).max(80);
const shortText = z.string().trim().max(300);

/**
 * The master's choice at one of the briefing's hot spots (engine/briefing.ts): one of the options the engine priced for it,
 * or "own" with its figures inside the spot's bounds, and the cause in one sentence for the log and the secret report. A
 * spot the answer leaves out takes the engine's own assessment.
 */
export const DecisionSchema = z.object({
  spot: z.string().min(1).max(80),
  option: z.string().min(1).max(40),
  figures: z.record(z.string(), z.number().finite()).optional().catch(undefined),
  cause: z.string().max(400).catch(""),
});
export type Decision = z.infer<typeof DecisionSchema>;

/** The choices of a turn's answer, or of one stage's: those that do not read are dropped, not the answer. */
export const decisionsField = z
  .array(z.unknown())
  .max(120)
  .catch([])
  .default([])
  .transform((items) => items.flatMap((item) => {
    const read = DecisionSchema.safeParse(item);
    return read.success ? [read.data] : [];
  }));

export const OutcomeFields = z.object({
  headline: z.string().trim().min(1).max(400),
  narrative: z.string().trim().min(1).max(8000),
  events: z
    .array(
      z.object({
        title: shortText.min(1),
        body: z.string().trim().max(2000).default(""),
        kind: z.enum(EVENT_KINDS).catch("other"),
        countries: z.array(tag).default([]),
      }),
    )
    .max(16)
    .default([]),
  // A province by id (or exact name), or every province of a country at once.
  transfers: z
    .array(
      z.object({
        region: tag.optional(),
        country: tag.optional(),
        to: tag,
        mode: z.enum(["annex", "occupy", "liberate", "contest"]).catch("annex"),
        // For a contest: how much of the province the side named in "to" holds after the period, %.
        share: z.number().finite().optional().catch(undefined),
        // For a contest: the towns of the province the side named in "to" holds after the period.
        towns: z.array(z.string().trim().min(1).max(80)).max(60).optional().catch(undefined),
      }),
    )
    .max(120)
    .default([]),
  orders: z
    .array(
      z.object({
        n: z.coerce.number().int(),
        result: z.enum(["success", "partial", "failed"]).catch("partial"),
        note: shortText.default(""),
        // The ministry that carried the order out, asked for when one drags its feet (engine/intrigue.ts).
        by: z.enum(ADVISORS).optional().catch(undefined),
      }),
    )
    // One verdict an order: as many as a turn may carry (engine/turnLimits.ts).
    .max(MAX_TURN_ORDERS)
    .default([]),
  newCountries: z
    .array(
      z.object({
        tag,
        name: shortText.min(1),
        color: z.string().optional(),
        leader: shortText.optional(),
        government: shortText.optional(),
        // How it is governed (engine/abroad.ts); read from "government" when left out.
        regime: z.enum(REGIME_KINDS).optional().catch(undefined),
      }),
    )
    .max(8)
    .default([]),
  warsStarted: z
    .array(z.object({ name: shortText.min(1), attackers: z.array(tag).default([]), defenders: z.array(tag).default([]) }))
    .max(6)
    .default([]),
  warsJoined: z
    .array(z.object({ war: shortText.min(1), country: tag, side: z.enum(["attackers", "defenders"]).catch("defenders") }))
    .max(12)
    .default([]),
  warsEnded: z.array(z.object({ war: shortText.min(1) })).max(8).default([]),
  alliancesFormed: z
    .array(
      z.object({
        name: shortText.min(1),
        members: z.array(tag).default([]),
        kind: z.enum(BLOC_KINDS).catch("alliance").default("alliance"),
        until: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional().catch(undefined),
        terms: shortText.optional(),
        // For a pact: the years it keeps its signatories from planning war on each other; clamped by the era (relations.ts pactBan).
        years: z.number().finite().optional().catch(undefined),
      }),
    )
    .max(6)
    .default([]),
  alliancesJoined: z.array(z.object({ alliance: shortText.min(1), country: tag })).max(12).default([]),
  alliancesLeft: z.array(z.object({ alliance: shortText.min(1), country: tag })).max(12).default([]),
  // Elections and coups abroad can bring many new leaders in a long turn (engine/abroad.ts).
  leaders: z.array(z.object({ country: tag, leader: shortText.min(1), government: shortText.optional(), gender: z.enum(["male", "female"]).optional().catch(undefined) })).max(48).default([]),
  // New levels and rates for economies this period changed; the engine limits them.
  economy: z
    .array(
      z.object({
        country: tag,
        growth: z.number().finite().optional(),
        inflation: z.number().finite().optional(),
        unemployment: z.number().finite().optional(),
        revenue: z.number().finite().optional(),
        army: z.number().finite().optional(),
        industry: z.number().finite().optional(),
        social: z.number().finite().optional(),
        other: z.number().finite().optional(),
        troops: z.number().finite().optional(),
        borrow: z.number().finite().optional(),
        tradeCut: z.number().finite().optional(),
        credit: z.enum(["tight", "soft"]).optional(),
        currency: z.enum(["own"]).optional(),
        haircut: z.number().finite().optional(),
      }),
    )
    .max(24)
    .default([]),
  ...foreignFields,
  politics: politicsField,
  ministries: ministriesField,
  population: populationField,
  officials: officialsField,
  // Whose causes the period's orders served or trampled, for their loyalty (engine/intrigue.ts).
  cabinet: cabinetField,
  sanctions: sanctionsField,
  trade: dealsField,
  funds: fundsField,
  // Aid the player's government begins, changes or stops for a country at war (engine/aid.ts).
  aid: aidField,
  // How the player's government treats the prisoners it holds, the exchanges it offers, and honours to the war's dead (engine/captivity.ts).
  prisoners: prisonersField,
  honours: honoursField,
  bills: billsField,
  // A new name or colour the player's orders asked for (engine/acts.ts).
  acts: actsField,
  // What the story did to named people: taken, dead, removed, or free again (engine/fates.ts).
  fates: fatesField,
  protests: protestsField,
  envoys: envoysField,
  // A garrison the story withdraws: the answer never stations one (engine/garrisons.ts).
  garrisons: garrisonsField,
  delegation: delegationField,
  // The course the orders set for one of the player's colonies (engine/colonies.ts).
  colonies: coloniesField,
  // The answer the orders give a national movement in the player's state (engine/movements.ts).
  movements: movementsField,
  // The player's government recognises a state without recognition, or withdraws its recognition (engine/recognition.ts).
  recognition: recognitionField,
  // The course the orders set for the player's union of republics, or its republic's declaration (engine/republics.ts).
  union: unionField,
  overthrow: overthrowField,
  arms: armsField,
  // What the orders changed in the player's space programme: its share and focus, a launch site to build (engine/space.ts).
  space: spaceField,
  // What the orders said of the Olympic Games and the World Cup: bids, a host's withdrawal, boycotts, a call for a ban, the money for sport (engine/sport.ts).
  sport: sportField,
  // Power plants the orders begin, and the player's atomic arsenal: a goal for the stockpile, a strike the orders ask for (engine/energy.ts, engine/atom.ts).
  energy: energyField,
  atom: atomField,
  // Soldiers killed and wounded this period, by war and side (engine/warLosses.ts).
  warLosses: warLossesField,
  // The player's opposition movement, when the player leads one (engine/role.ts).
  opposition: oppositionField,
  // The player's standing as a minister or a general, and who takes over when the player's person falls (engine/figures.ts, engine/fate.ts).
  figure: figureField,
  // Where the player's government goes when it loses all its land.
  exileHost: tag.optional().catch(undefined),
  // The peace the player's orders dictated to an enemy that collapsed (engine/warEnd.ts).
  peaceTerms: peaceTermsField,
  // A provisional government the player's orders set up in land it took, and what they do with those it has (engine/provisional.ts).
  provisional: provisionalField,
  clients: clientsField,
  // The master's choices at the briefing's hot spots (engine/briefing.ts).
  decisions: decisionsField,
  // The player's country's newspaper and the secret report, written by the text after the decisions (engine/paper.ts).
  paper: paperField,
});

/** A turn's answer as the model may write it: nulls for "nothing" are read as left out. */
export const OutcomeSchema = z.preprocess(withoutNulls, OutcomeFields);

/** A contested province's share held by the other side, %: below the first it is driven out, above the second the province falls. */
const MIN_HELD = 5;
const MAX_HELD = 95;
export { DEFAULT_HELD };

/**
 * The answer's war lines on a turn shorter than a week (PM's rule 3b, 16 November). A week's step is a whole province, so a line
 * moves a contest's share by at most 100 × the turn's part of a week, either way – the holder's answer too – and the province falls
 * only when the share passes MAX_HELD. The engine's own steps for a line without a share – a contest begun at 20, one carried on by
 * 10 – shrink the same way, rounded by the dice, and so does MIN_HELD, the share under which a contest does not begin or grow and its
 * side is driven out. An annexation and a liberation pass at a stroke; the fronts (engine/fronts.ts) are pro rata already.
 */
function paceTransfers(state: GameState, transfers: Transfer[], years: number): Transfer[] {
  if (!shortTurn(years)) return transfers;
  const w = weekShare(years);
  const step = 100 * w;
  const floor = MIN_HELD * w;
  const within = (v: number, was: number, key: string) => roundTurn(Math.min(was + step, Math.max(was - step, v)), years, roll(state.seed ?? state.id, state.turn, `pace:${key}`));
  return transfers.map((t): Transfer => {
    const region = state.regions[t.region];
    if ((t.mode !== "occupy" && t.mode !== "contest") || !region) return t;
    if (region.controller === t.to) {
      // The holder fights back: the side in the province loses at most a step of it, driven out only under the floor.
      if (!region.contested) return t;
      const left = within(t.mode === "contest" && t.share !== undefined ? 100 - t.share : 0, region.held ?? DEFAULT_HELD, t.region);
      return { ...t, mode: "contest", share: 100 - left, floor };
    }
    const mine = region.contested === t.to;
    const was = mine ? (region.held ?? DEFAULT_HELD) : 0;
    const share = within(t.mode === "occupy" ? 100 : (t.share ?? was + (mine ? 10 : 20) * w), was, t.region);
    // Past MAX_HELD the province falls, as on any turn.
    if (share > MAX_HELD) return t.mode === "occupy" ? t : { ...t, share };
    return { ...t, mode: "contest", share, floor };
  });
}

/**
 * Whoever holds more than half of a contested province holds the province:
 * the other side becomes the one contesting it, with the rest of it and
 * its own towns (when known). Returns whether the province changed hands.
 */
export function settleMajority(region: RegionState, rest?: string[]): boolean {
  const held = region.held ?? DEFAULT_HELD;
  if (!region.contested || held <= 50) return false;
  const holder = region.controller;
  region.controller = region.contested;
  region.contested = holder;
  region.held = 100 - held;
  if (rest?.length) region.taken = rest;
  else delete region.taken;
  return true;
}

/** A save from before the rule above, brought in line with it. */
export function settleFronts<T extends Pick<GameState, "regions">>(state: T): T {
  if (!Object.values(state.regions).some((r) => r.contested && (r.held ?? DEFAULT_HELD) > 50)) return state;
  const regions = structuredClone(state.regions);
  for (const r of Object.values(regions)) settleMajority(r);
  return { ...state, regions };
}

export type RawOutcome = z.infer<typeof OutcomeSchema>;

export interface Transfer {
  region: string;
  to: string;
  /** "contest": the side's troops hold part of the province; the front runs through it. */
  mode: "annex" | "occupy" | "liberate" | "contest";
  /** For a contest: the share of the province the side in "to" holds afterwards, %. */
  share?: number;
  /** For a contest: the towns the attacking side (not the holder) holds afterwards, by their English names. */
  taken?: string[];
  /** For a contest: the towns the holder keeps — the contested ones if the attacker comes to hold most of the province. */
  rest?: string[];
  /** The union this province leaves as it comes apart along its nations (engine/union.ts): once it holds no land, it is no more. */
  ends?: string;
  /** The union one republic leaves alone with this province, its own land (engine/union.ts leaveUnion). */
  leaves?: string;
  /**
   * Below a week's turn, the share under which a contest does not begin or grow and its side is driven out (MIN_HELD × the
   * turn's part of a week); for a ring fortress's garrison, the last of its ring (engine/fronts.ts FrontMove.floor).
   */
  floor?: number;
}

/** A turn outcome whose every reference is known to exist in the state. */
export type Outcome = Omit<RawOutcome, "transfers" | "orders" | "acts" | "warLosses" | "peaceTerms" | "provisional" | "clients" | "arms" | "space" | "sport" | "envoys" | "garrisons" | "delegation" | "energy" | "atom" | "colonies" | "movements" | "union"> & {
  /** The delegation's line on resolutions about an aggressor, as the orders set it (engine/envoys.ts); missing in outcomes written before it. */
  delegation?: { against: string; vote: DelegationVote }[];
  /** The course the orders set for the player's colonies, by the colony's id (engine/colonies.ts); missing in outcomes written before it. */
  colonies?: { colony: string; course: ColonyCourse }[];
  /** The answers the orders give the national movements in the player's state, by the movement's id (engine/movements.ts); missing in outcomes written before them. */
  movements?: { movement: string; answer: MovementAnswer }[];
  /** The course the orders set for the player's union, or its republic's declaration, checked (engine/republics.ts); missing when none. */
  union?: UnionWords;
  /** Ambassadors recalled, relations broken or restored, between governments that exist (engine/envoys.ts); missing in outcomes written before it. */
  envoys?: EnvoyWord[];
  /** Garrisons the story withdrew, of those standing (engine/garrisons.ts); missing in outcomes written before them. */
  garrisons?: GarrisonWord[];
  /** What the orders changed in the player's space programme, checked (engine/space.ts); missing in outcomes written before it. */
  space?: SpaceWords;
  /** What the orders said of sport, checked (engine/sport.ts); missing in outcomes written before it. */
  sport?: SportWords;
  /** The plants the orders begin and the player's arsenal, checked (engine/energy.ts, engine/atom.ts); missing in outcomes written before them. */
  energy?: EnergyWords;
  atom?: AtomWords;
  transfers: Transfer[];
  /** The player's peace on terms, the governments its orders set up and what it does with its client governments, checked; missing in outcomes written before them. */
  peaceTerms?: PeaceTermsEntry[];
  provisional?: ProvisionalEntry[];
  /** The countries the answer set a government up in on land that stays the player's (engine/warWord.ts landKept): told in the report. Missing when none. */
  unfounded?: string[];
  clients?: ClientAction[];
  /** Weapons lost (by kind, and by type where the answer named one), research shifts and the player's orders to industry, checked (engine/arsenal.ts); orders missing in outcomes written before them. */
  arms: { losses: ArmsLoss[]; research: RawOutcome["arms"]["research"]; orders?: ReturnType<typeof sanitizeOrders>; invention?: InventionWord; effort?: number };
  /** The acts of state the orders asked for, checked (engine/acts.ts); missing in outcomes written before them. */
  acts?: TurnAct[];
  /** The period's losses by war (its id) and side, within what the fighting allows. */
  warLosses: WarLossEntry[];
  /** The engine's own moves on the fronts the answer left alone (engine/fronts.ts), applied after the answer's. */
  fronts?: Transfer[];
  /** The formations of the wars being fought and how they fight this turn (engine/formations.ts), cast with the front moves; missing without the map. */
  plan?: TurnPlan;
  verdicts: OrderVerdict[];
  dropped: number;
  /** What the checks dropped, with the reason, at most CUTS_KEPT (keeper); the next turn hears them. Missing in outcomes written before it. */
  cuts?: Correction[];
};

/**
 * A key at least this long may still find its war or bloc through a typo, at most FUZZY_EDITS single-character edits away
 * (PM's brief of 18 December 2026: a local model wrote "ruusso-ukrainian-war" and the war's losses were dropped). Shorter
 * keys are too near each other to guess at.
 */
const FUZZY_FROM = 10;
const FUZZY_EDITS = 2;

/** The edit (Levenshtein) distance of two strings, or `cap + 1` as soon as it must exceed `cap`. */
function editsWithin(a: string, b: string, cap: number): number {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let least = i;
    for (let j = 1; j <= b.length; j++) {
      const d = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      row.push(d);
      least = Math.min(least, d);
    }
    if (least > cap) return cap + 1;
    prev = row;
  }
  return prev[b.length];
}

/** Finds a war or alliance by id or by (case-insensitive) name. */
export function matchByName<T extends { id: string; name: unknown }>(list: T[], key: string): T | undefined {
  const needle = key.trim().toLowerCase();
  const names = (item: T) =>
    typeof item.name === "string" ? [item.name] : Object.values(item.name as Record<string, string>);
  const exact =
    list.find((item) => item.id.toLowerCase() === needle) ??
    list.find((item) => names(item).some((n) => n.toLowerCase() === needle));
  if (exact || needle.length < 5) return exact;
  // The model sometimes shortens a name ("Sino-Japanese War" for "Second
  // Sino-Japanese War"); a containment match is accepted only when unique.
  const loose = list.filter((item) =>
    names(item).some((n) => n.toLowerCase().includes(needle) || needle.includes(n.toLowerCase())),
  );
  if (loose.length || needle.length < FUZZY_FROM) return loose.length === 1 ? loose[0] : undefined;
  // A misspelt id or name: the one war or bloc within FUZZY_EDITS edits of it. With two within reach it is none, as a
  // wrong war's losses or peace are worse than a dropped line the next turn hears of.
  const near = list.filter((item) => [item.id, ...names(item)].some((n) => editsWithin(needle, n.toLowerCase(), FUZZY_EDITS) <= FUZZY_EDITS));
  return near.length === 1 ? near[0] : undefined;
}

/** Province ids by lowercased English, Russian and Ukrainian name. */
function namesIndex(index: MapIndex | undefined): Map<string, string[]> {
  const byName = new Map<string, string[]>();
  if (!index) return byName;
  for (const r of Object.values(index.regions)) {
    for (const n of [r.name, r.ru, r.uk]) {
      if (!n) continue;
      const key = n.trim().toLowerCase();
      const list = byName.get(key) ?? [];
      if (!list.includes(r.id)) list.push(r.id);
      byName.set(key, list);
    }
  }
  return byName;
}

/**
 * Province ids by lowercased name of a city in them, in English, Russian and Ukrainian: each province's largest city
 * and the map's other cities that lie in it (MapRegion.cities, put on when the map is loaded with its cities).
 */
function citiesIndex(index: MapIndex | undefined): Map<string, string[]> {
  const byName = new Map<string, string[]>();
  if (!index) return byName;
  const add = (name: string | undefined, id: string) => {
    const key = name?.trim().toLowerCase();
    if (!key) return;
    const list = byName.get(key) ?? [];
    if (!list.includes(id)) list.push(id);
    byName.set(key, list);
  };
  for (const r of Object.values(index.regions)) {
    for (const n of [r.city, r.cityRu, r.cityUk]) add(n, r.id);
    for (const c of r.cities ?? []) for (const n of [c.n, c.ru, c.uk]) add(n, r.id);
  }
  return byName;
}

/**
 * The towns behind a contest. The game master names those the side in "to"
 * holds afterwards (for the holder, the ones it keeps), checked against the
 * province's towns; or it gives only a share, and the attacker's towns are
 * adjusted to it — nearest its side taken first, farthest given up first.
 * Shares are of the province's land, towns' people are another measure,
 * so each moves the other in proportion: taking half of the towns the
 * holder still had takes about half of the land it still had. Without a share the attacker gains
 * ten points from where it stood, as the engine does anyway.
 */
function frontTowns(state: GameState, index: MapIndex | undefined, t: Transfer, named: string[] | undefined): void {
  const towns = index?.towns?.(t.region) ?? [];
  const region = state.regions[t.region];
  if (towns.length < 2 || !region) return;
  const holderPushes = region.controller === t.to;
  const attacker = holderPushes ? region.contested : t.to;
  if (!attacker) return;
  const was = region.contested === attacker ? (region.held ?? DEFAULT_HELD) : 0;
  // Where the attacker's own land lies, for the order in which towns change hands; for a side with no land beside the
  // province (the SAO Eastern Slavonia at Vukovar in 1991), where the land of its partners against the holder lies.
  const p = index?.regions[t.region];
  const around = index?.neighbors[t.region] ?? [];
  const partners = new Set<string>();
  for (const w of state.wars) {
    const mine = w.attackers.includes(attacker) ? w.attackers : w.defenders.includes(attacker) ? w.defenders : null;
    if (mine && (mine === w.attackers ? w.defenders : w.attackers).includes(region.controller)) mine.forEach((x) => partners.add(x));
  }
  const own = around.filter((n) => state.regions[n]?.controller === attacker);
  const near = (own.length ? own : around.filter((n) => partners.has(state.regions[n]?.controller ?? ""))).map((n) => index?.regions[n]?.at).filter((a): a is [number, number] => Boolean(a));
  const toward: [number, number] | null = near.length ? [near.reduce((s, a) => s + a[0], 0) / near.length, near.reduce((s, a) => s + a[1], 0) / near.length] : null;
  const adjust = (from: string[], target: number) => (p?.at && toward ? adjustTaken(towns, from, target, p.at, toward) : from);
  // What it held: the towns on record, or for an older save, as many as its share.
  let before = region.contested === attacker ? (region.taken ?? []) : [];
  if (!before.length && was > 0) before = adjust([], was);

  const names = [...new Set((named ?? []).map((n) => matchTown(towns, n)).filter((n): n is string => Boolean(n)))];
  if (names.length) {
    t.taken = holderPushes ? towns.map((x) => x.n).filter((n) => !names.includes(n)) : names;
    t.rest = towns.map((x) => x.n).filter((n) => !t.taken!.includes(n));
    if (t.share === undefined) {
      const share = Math.round(carry(townShare(towns, before), townShare(towns, t.taken), was));
      t.share = holderPushes ? 100 - share : share;
    }
    return;
  }
  const share = holderPushes ? (t.share === undefined ? undefined : 100 - t.share) : (t.share ?? (region.contested === t.to ? Math.min(MAX_HELD, was + 10) : 20));
  if (share === undefined) return;
  if (!holderPushes && t.share === undefined) t.share = share;
  t.taken = adjust(before, carry(was, share, townShare(towns, before)));
  t.rest = towns.map((x) => x.n).filter((n) => !t.taken!.includes(n));
}

interface Sides {
  attackers: string[];
  defenders: string[];
}

/**
 * Who can stage the troops of `country` against `enemy` once the answer
 * lands: itself, everyone on its side of a war against `enemy` (counting wars
 * that start or gain members in the same answer), and its military allies.
 * Empty when the two are not at war.
 */
function sideAgainst(wars: Sides[], blocs: string[][], country: string, enemy: string): Set<string> {
  const side = new Set<string>();
  for (const w of wars) {
    if (w.attackers.includes(country) && w.defenders.includes(enemy)) w.attackers.forEach((t) => side.add(t));
    if (w.defenders.includes(country) && w.attackers.includes(enemy)) w.defenders.forEach((t) => side.add(t));
  }
  if (side.size) for (const members of blocs) if (members.includes(country)) members.forEach((t) => side.add(t));
  return side;
}

/** How many times the economy of the government it yields to a computer government's land in peace needs (expandTransfers). */
const COERCE = 3;

/** An order that sends the army to fight, whomever it names or leaves unnamed ("launch the operation at dawn"). */
const MARTIAL =
  /\bwar\b|invade|invasion|attack|offensive|assault|strike|bomb|shell|march on|cross the border|declare|ultimatum|operation|mobili[sz]|blockade|войн|вторг|вторж|напас|нападен|атак|наступ|штурм|удар|бомб|обстрел|перейти границ|ультиматум|операци|мобилиз|блокад|війн|вторгн|напад|наступ|штурм|обстріл|перейти кордон|операці|мобіліз/i;

/**
 * Turns the model's transfers into one entry per province: an id is taken
 * as is; a name is looked up (preferring a province the recipient does not
 * hold yet); a whole country expands to every province it owns — for an
 * occupation or a contest, only those the recipient can reach from where it
 * stands (see reachableProvinces), and not those it already holds.
 * An occupation or a contest needs a war with the province's holder; one
 * province alone must also be within reach of the recipient's side (see
 * withinReach), unless the recipient holds no land at all: a rising comes
 * from within. Annexing and liberating by treaty go anywhere – but a whole
 * country does not vanish by a line of the answer: between other
 * governments it passes in peace only to a stronger one, and never a great
 * power (the Anschluss, not Russia handed to Estonia). A war between the
 * two, land the recipient already holds, a state being born, a union coming
 * apart along its nations and the player's own treaties are causes of their
 * own. (The audit of 10 November: annexation went unchecked.)
 *
 * The player's government takes land – a country or a province – only by a
 * cause the engine knows (playerMayTake): a peace it may dictate after
 * victory (engine/warEnd.ts canDictate), land its side already holds whole, a
 * client's accession, a government without land, or a willing union by a
 * treaty that government agreed to in this turn's diplomacy and would go so
 * far for (engine/intentions.ts agreedWithPlayer, standsBy) – never a great
 * power by a treaty. A line of the answer alone is no cause. One province
 * outside a war passes to anyone only within the recipient's reach
 * (provinces.ts withinReach) and with the giver's consent: the player's by
 * its treaty, a computer government's as its client, as a weaker state that
 * is no great power, or giving back land of the recipient's own nation. (The
 * audit of 16 November: any country, a great power across the world
 * included, passed to the player by one line of the answer.)
 */
function expandTransfers(
  state: GameState,
  raw: RawOutcome["transfers"],
  index: MapIndex | undefined,
  exists: (t: string) => boolean,
  sides: (country: string, enemy: string) => Set<string>,
  /** Told each line dropped, with the rule it broke and whether it concerns only other governments (keeper's `note`). */
  note: (what: unknown, why: string, theirs: boolean) => void = () => undefined,
) {
  const great = greatPowers(powers(state));
  const gdpOf = (tag: string) => state.countries[tag]?.economy?.gdp ?? 0;
  const player = state.player;
  // Held whole by the recipient's side: its own troops, or a co-belligerent's in a war against the owner; no fight in it.
  const heldBy = (id: string, to: string) => {
    const r = state.regions[id];
    return !r.contested && (r.controller === to || (r.controller !== r.owner && sides(to, r.owner).has(r.controller)));
  };
  // The player's treaty: the government agreed in this turn's diplomacy and would go so far.
  const cedes = (from: string) => agreedWithPlayer(state, from) && standsBy(state, from, "treaty");
  const mayDictate = new Map<string, boolean>();
  const dictates = (from: string) => {
    if (!mayDictate.has(from)) mayDictate.set(from, state.wars.some((w) => [...w.attackers, ...w.defenders].includes(player) && [...w.attackers, ...w.defenders].includes(from) && canDictate(state, w, from, index?.regions) !== null));
    return mayDictate.get(from)!;
  };
  // A computer government yields land in peace only to a much stronger one it is not allied with, and never as a great power:
  // the Anschluss and the Baltic states in 1940, not Moselle to Germany by a line of the answer.
  const coerces = (from: string, to: string) => !great.has(from) && gdpOf(to) >= COERCE * gdpOf(from) && !allied(state, from, to);
  const playerMayTake = (from: string, ids: readonly string[], whole: boolean): boolean => {
    // A player not yet a state – a republic of a union, a movement – comes by its own rules (engine/republics.ts, colonies.ts).
    if (state.countries[player]?.dormant) return true;
    const giver = state.countries[from];
    if (!giver || giver.dormant || giver.exile || giver.client?.patron === player) return true;
    if (!Object.values(state.regions).some((r) => r.owner === from && r.controller === from)) return true;
    if (ids.length > 0 && ids.every((id) => heldBy(id, player))) return true;
    if (sides(player, from).size > 0) return dictates(from);
    // A treaty reaches anywhere – Alaska was bought – but no great power gives itself away.
    return cedes(from) && (!whole || !great.has(from));
  };
  // One province outside a war, given by consent: the player's treaty; a computer government's as a client, giving back land of
  // the recipient's own nation, or yielding to a much stronger neighbour within its reach.
  const mayCede = (id: string, from: string, to: string): boolean => {
    if (from === to || from === player) return true;
    if (to === player) return playerMayTake(from, [id], false);
    const giver = state.countries[from];
    if (!state.countries[to] || state.countries[to].dormant || !giver || giver.dormant || giver.exile) return true;
    if (sides(to, from).size > 0 || heldBy(id, to) || giver.client?.patron === to) return true;
    if (index && nationOf(state.countries, index.regions[id]) === to) return true;
    return coerces(from, to) && (!index || withinReach(state, index, id, new Set([to])));
  };
  const mayAbsorb = (from: string, to: string): boolean => {
    if (from === to || from === state.player) return true;
    if (to === state.player) return playerMayTake(from, Object.keys(state.regions).filter((id) => state.regions[id].owner === from), true);
    const giver = state.countries[from];
    if (!state.countries[to] || state.countries[to].dormant || giver?.dormant || giver?.exile) return true;
    if (sides(to, from).size > 0) return true;
    const land = Object.values(state.regions).filter((r) => r.owner === from);
    if (land.length > 0 && land.every((r) => r.controller === to)) return true;
    return coerces(from, to) && near(from, to);
  };
  // Within reach: a neighbour by land, or land of the two within a strait's width of each other – no power takes in a small
  // state from across the world by a line of the answer.
  const near = (from: string, to: string): boolean => {
    if (!index) return true;
    if (landNeighbours(state, index.neighbors, from).has(to)) return true;
    const at = (tag: string) => Object.entries(state.regions).flatMap(([id, r]) => (r.owner === tag && index.regions[id]?.at ? [index.regions[id].at!] : []));
    const theirs = at(to);
    return at(from).some((a) => theirs.some((b) => distanceKm(a, b) <= STRAIT_KM));
  };
  const byName = namesIndex(index);
  const out: Transfer[] = [];
  let dropped = 0;
  // The player's side in its wars, found once a line is dropped: a line that gives land to it or takes land from it is
  // of the player's wars, any other of the world's.
  let ourSide: Set<string> | undefined;
  const ours = (...tags: (string | undefined)[]) => {
    ourSide ??= new Set([player, ...Object.keys(state.countries).flatMap((tag) => [...sides(player, tag)])]);
    return tags.some((tag) => tag !== undefined && ourSide!.has(tag));
  };
  const drop = (what: unknown, why: string, mine: boolean) => {
    dropped += 1;
    note(what, why, !mine);
  };
  const seen = new Set<string>();
  const atWar = (id: string, to: string) => sides(to, state.regions[id].controller).size > 0;
  const landless = (tag: string) => !Object.values(state.regions).some((r) => r.controller === tag || r.contested === tag);
  // The holder fighting in its own province needs neither.
  const canTake = (id: string, to: string) => {
    const holder = state.regions[id].controller;
    if (holder === to) return true;
    const side = sides(to, holder);
    return side.size > 0 && (!index || landless(to) || withinReach(state, index, id, side));
  };
  const push = (region: string, to: string, mode: Transfer["mode"], share?: number, towns?: string[], ends?: string, leaves?: string) => {
    if (seen.has(region)) return;
    seen.add(region);
    const t: Transfer = { region, to, mode, ...(mode === "contest" && share !== undefined ? { share: Math.min(100, Math.max(0, share)) } : {}), ...(ends ? { ends } : {}), ...(leaves ? { leaves } : {}) };
    if (mode === "contest") frontTowns(state, index, t, towns);
    out.push(t);
  };
  for (const t of raw) {
    if (!exists(t.to)) {
      drop(t, "the country it gives the land to does not exist", ours(t.country));
      continue;
    }
    const military = t.mode === "occupy" || t.mode === "contest";
    if (t.region) {
      let id: string | undefined = state.regions[t.region] ? t.region : undefined;
      if (!id) {
        const candidates = (byName.get(t.region.trim().toLowerCase()) ?? []).filter((r) => state.regions[r]);
        id = candidates.find((r) => state.regions[r].controller !== t.to) ?? candidates[0];
      }
      if (id && (!military || canTake(id, t.to))) push(id, t.to, t.mode, t.share, t.towns);
      else drop(t, id ? "out of reach: its side is not at war with the province's holder, or the province lies beyond the front" : "no province of that name", ours(t.to, id && state.regions[id].controller, id && state.regions[id].owner));
      continue;
    }
    if (t.country && state.countries[t.country]) {
      const reach = military && index ? reachableProvinces(state, index, t.country, t.to) : null;
      const ids = (reach ?? Object.keys(state.regions).filter((id) => state.regions[id].owner === t.country)).filter(
        (id) => !military || (state.regions[id].controller !== t.to && atWar(id, t.to)),
      );
      if (!ids.length) drop(t, military ? "no province of that country its side is at war over and can reach" : "that country holds no province", ours(t.to, t.country));
      // A whole country given to one of its own nations comes apart along them, by the map: a union's end, or one republic's leave (engine/union.ts).
      const split = !military && index ? splitByNations(state, index.regions, t.country, t.to, ids) : null;
      if (!military && !split && !mayAbsorb(t.country, t.to)) {
        drop(t, "a whole country passes only by a war, to a side holding all its land, or by a consent the engine knows (a treaty, a much stronger neighbour; never a great power)", ours(t.to, t.country));
        continue;
      }
      if (split) for (const [id, to] of split.moves) push(id, exists(to) ? to : t.to, t.mode, undefined, undefined, split.ends ? t.country : undefined, split.ends ? undefined : t.country);
      else ids.forEach((id) => push(id, t.to, t.mode));
      continue;
    }
    drop(t, "names neither a province nor a country that exists", ours(t.to));
  }
  // A run of provinces that adds up to most of a country is held to the country's rule – the same line written province by
  // province; any other province given outside a war, to the province's (mayCede).
  const runs = new Map<string, Transfer[]>();
  for (const t of out) {
    if (t.mode === "occupy" || t.mode === "contest" || t.ends || t.leaves) continue;
    const owner = state.regions[t.region].owner;
    if (owner === t.to) continue;
    const key = `${owner}>${t.to}`;
    (runs.get(key) ?? runs.set(key, []).get(key)!).push(t);
  }
  const gone = new Set<Transfer>();
  const named = (ts: Transfer[], owner: string, to: string) => `${owner} to ${to}: ${ts.map((t) => index?.regions[t.region]?.name ?? t.region).join(", ")}`;
  for (const [key, run] of runs) {
    const [owner, to] = key.split(">");
    const all = Object.values(state.regions).filter((r) => r.owner === owner).length;
    if (run.length >= 2 && run.length * 2 >= all) {
      if (to === player ? playerMayTake(owner, run.map((t) => t.region), true) : mayAbsorb(owner, to)) continue;
      run.forEach((t) => gone.add(t));
      drop(named(run, owner, to), "most of a country given province by province is held to the rule for the whole country", ours(owner, to));
    } else
      for (const t of run)
        if (!mayCede(t.region, owner, to)) {
          gone.add(t);
          drop(named([t], owner, to), "a province changes hands outside a war only by a consent the engine knows: a treaty, a client's, land of the receiver's own nation, or a much stronger neighbour within reach", ours(owner, to));
        }
  }
  const kept = gone.size ? out.filter((t) => !gone.has(t)) : out;
  // A union's republic given its own land province by province is leaving the union, as the one line for the whole would be
  // (engine/union.ts) – read on the lines that stand, so a union all of whose land goes ends. No run above drops such a line:
  // a dormant republic may take any land.
  if (index) markUnionLeaves(state, index.regions, kept);
  return { transfers: kept, dropped };
}

/**
 * A turn is written in three stages (engine/stages.ts): the story, the world
 * and home. Each stage's answer holds only its own fields and is checked by
 * its own sanitizer below, against the state before the turn; none needs
 * another stage's answer, so the stages can be written apart and merged in
 * any order. The whole answer of one request is checked by running all three.
 */
/** The turn's orders, map and cities, and its language: a rename of what keeps one name is written in it (engine/acts.ts). */
export type SanitizeOptions = {
  orders?: string[];
  index?: MapIndex;
  cities?: CityName[];
  locale?: Locale;
  /**
   * The answer sets the player's army itself (a troops line for it in "economy", its home part): its government calls up no
   * one of itself, at the turn's end (engine/economy.ts) or over its days (engine/turnArmies.ts).
   */
  playerArmy?: boolean;
};

/** Whether an answer's economy lines set the player's army (SanitizeOptions.playerArmy). */
export const setsPlayerArmy = (state: Pick<GameState, "player">, economy: { country: string; troops?: number }[] | undefined): boolean =>
  (economy ?? []).some((c) => c.country === state.player && c.troops !== undefined);

/** The fields of each stage's answer (the keys of OutcomeFields). */
export const STORY_FIELDS = ["headline", "narrative", "orders", "paper"] as const;
export const WORLD_FIELDS = [
  "events",
  "transfers",
  "newCountries",
  "warsStarted",
  "warsJoined",
  "warsEnded",
  "alliancesFormed",
  "alliancesJoined",
  "alliancesLeft",
  "leaders",
  "truces",
  "trucesEnded",
  "invitations",
  "summits",
  "summitsHeld",
  "sessions",
  "envoys",
  "garrisons",
  "delegation",
  "colonies",
  "movements",
  "recognition",
  "union",
  "population",
  "sanctions",
  "warLosses",
  "exileHost",
  "peaceTerms",
  "provisional",
  "clients",
  "arms",
  "decisions",
] as const;
export const HOME_FIELDS = ["economy", "politics", "ministries", "officials", "cabinet", "opposition", "figure", "trade", "funds", "aid", "prisoners", "honours", "bills", "acts", "protests", "fates", "overthrow", "arms", "space", "energy", "atom", "sport"] as const;

type Mask<K extends readonly string[]> = { [P in K[number]]: true };
const mask = <K extends readonly (keyof typeof OutcomeFields.shape)[]>(keys: K) => Object.fromEntries(keys.map((k) => [k, true])) as Mask<K>;

/** Each stage's answer as the model may write it: its own fields only, as lenient as the whole. */
export const StorySchema = z.preprocess(withoutNulls, OutcomeFields.pick(mask(STORY_FIELDS)));
export const WorldSchema = z.preprocess(withoutNulls, OutcomeFields.pick(mask(WORLD_FIELDS)));
export const HomeSchema = z.preprocess(withoutNulls, OutcomeFields.pick(mask(HOME_FIELDS)));
export type RawStory = z.infer<typeof StorySchema>;
export type RawWorld = z.infer<typeof WorldSchema>;
export type RawHome = z.infer<typeof HomeSchema>;

/** The story, checked: the headline, the narrative and one verdict per order. */
export type StoryPart = Pick<Outcome, "headline" | "narrative" | "verdicts" | "paper"> & { dropped: number };
/** The world, checked: the map, wars and blocs, other governments, the world's news, the losses. */
export type WorldPart = Pick<Outcome, Exclude<(typeof WORLD_FIELDS)[number], "arms"> | "fronts" | "plan"> & { arms: Pick<Outcome["arms"], "losses">; dropped: number; cuts?: Correction[] };
/** Home, checked: the economies, the player's politics and government, money and deals, the street. */
export type HomePart = Pick<Outcome, Exclude<(typeof HOME_FIELDS)[number], "arms" | "space" | "sport" | "energy" | "atom">> & { space?: SpaceWords; sport?: SportWords; energy?: EnergyWords; atom?: AtomWords; arms: Omit<Outcome["arms"], "losses">; dropped: number; cuts?: Correction[] };

/**
 * At most this many of a turn's drops are kept with their reasons (Outcome.cuts → GameState.corrections → the next turn's
 * briefing and the turn's log, docs/master-and-engine-plan.md idea 3): enough to tell the master what the engine refused
 * and why, few enough to stay a few lines of a save. The count in `dropped` stays whole.
 */
export const CUTS_KEPT = 16;
/** What the answer proposed, as a correction quotes it. */
const PROPOSED = 120;

/** A count of drops as a record names it, where the part tells no more. */
const entries = (n: number) => `${n} ${n === 1 ? "entry" : "entries"}`;

const proposed = (what: unknown): string => {
  const text = (typeof what === "string" ? what : (JSON.stringify(what) ?? String(what))).replace(/\s+/g, " ").trim();
  return text.length > PROPOSED ? `${text.slice(0, PROPOSED - 1)}…` : text;
};

/**
 * A stage's answer with the short texts the player reads left out where they read in another language than the game's
 * (engine/fieldLanguage.ts): counted as drops, one record a field, so the next turn's stage hears of it.
 */
function inLanguage<T extends object>(answer: T, locale: Locale | undefined, counted: (field: string, n: number, why: string) => void): T {
  if (!locale) return answer;
  const { answer: kept, left } = leaveOutForeign(answer, locale);
  for (const [field, n] of Object.entries(left)) counted(field, n, "a text the player reads, written in another language than the game's: left out, or a government named by its kind");
  return kept;
}

/**
 * A filter that counts what it drops and keeps the first CUTS_KEPT drops with their reasons: the answer's field, what it
 * proposed and the rule it broke. Counting is as before; the record only says why.
 *
 * A drop that concerns only other governments is marked as the world's (stage "world"): the next turn's world stage
 * wrote it and hears it, not the stage of the player's wars or acts abroad that also writes the field (engine/stages.ts,
 * engine/briefingPrompt.ts correctionStage).
 */
function keeper(state: Pick<GameState, "turn">) {
  const counter = { dropped: 0 };
  const cuts: Correction[] = [];
  /** Records a drop counted elsewhere. */
  const note = (field: string, what: unknown, why: string, theirs = false) => {
    if (cuts.length < CUTS_KEPT) cuts.push({ turn: state.turn, ...(theirs ? { stage: "world" } : {}), field, what: proposed(what), why });
  };
  const keep = <T>(items: T[], ok: (item: T) => boolean, field: string, why: string | ((item: T) => string), theirs?: (item: T) => boolean): T[] =>
    items.filter((item) => {
      const pass = ok(item);
      if (!pass) {
        counter.dropped += 1;
        note(field, item, typeof why === "string" ? why : why(item), theirs?.(item) ?? false);
      }
      return pass;
    });
  /** A part checked in its own module, which tells only how many it dropped: counted, and one record for them all. */
  const counted = (field: string, n: number, why: string) => {
    counter.dropped += n;
    if (n > 0) note(field, entries(n), why);
  };
  return { counter, cuts, keep, note, counted };
}

/**
 * The wars a turn's fronts fight (sanitizeWorld): those under way at its start and those it begins – the game master's,
 * dated from the turn's start as applyOutcome dates them, and the plans' at action, from the day each strikes
 * (engine/intentions.ts plannedWars). A war begun inside the turn fights its share of it from that day (`parts`,
 * engine/calendar.ts foughtShare), as a truce history dates inside one stops its war on that day: the battles of the
 * frontiers of August 1914 are fought in August. A government that enters a war under way fights on its own fronts from
 * the day it enters, as a war begun inside the turn does (`joined`, its entry's point of the turn, from 0 at the start to 1
 * at the end): France's declaration of 3 September 1939 opens its front on the 3rd in a week's turn and in a day's. The
 * game master's joins, undated as its wars are, fight from the turn's start; how fast the entrant's army comes to the
 * front is the formations' and the war's means to say, not the turn's length.
 */
function turnWars(
  state: GameState,
  answer: {
    started: Pick<War, "name" | "attackers" | "defenders">[];
    joined: { war: string; country: string; side: "attackers" | "defenders" }[];
    ended: string[];
    /** Who goes out of a war that goes on without it: the player, or an enemy it has made its own peace with. */
    out: { war: string; tag: string }[];
  },
  moves: PlanMove[],
  neighbors: Record<string, string[]>,
  days: { from: string; to: string },
): { state: GameState; parts: Map<string, number>; resumed: Record<string, string>; joined: Map<string, number> } {
  const wars: War[] = state.wars.map((w) => ({ ...w, attackers: [...w.attackers], defenders: [...w.defenders] }));
  answer.started.forEach((w, i) => wars.push({ id: `w${state.turn}-${i + 1}`, name: w.name, attackers: [...w.attackers], defenders: [...w.defenders], since: state.date }));
  // The plans are carried out after the answer's joins, peaces and surrenders (applyOutcome), and are read against them:
  // a joiner fights from the turn's start, a plan's from its day; a war the answer ends or the player leaves stands as it
  // was, its fronts still (`pausing`). An enemy that makes its own peace fights nobody in it, and the others fight on.
  for (const j of answer.joined) {
    const war = wars.find((w) => w.id === j.war);
    if (!war || war.attackers.includes(j.country) || war.defenders.includes(j.country)) continue;
    war[j.side].push(j.country);
    war.entered = { ...war.entered, [j.country]: state.date };
  }
  const ended = new Set<string>(answer.ended.filter((id) => wars.some((w) => w.id === id)));
  const left: { id: string; side: "attackers" | "defenders" }[] = [];
  for (const { war: id, tag } of answer.out) {
    const war = wars.find((w) => w.id === id);
    const side = war?.attackers.includes(tag) ? "attackers" : war?.defenders.includes(tag) ? "defenders" : null;
    if (!war || !side || ended.has(id)) continue;
    war[side] = war[side].filter((t) => t !== tag);
    if (tag === state.player) left.push({ id: war.id, side });
  }
  const planned = plannedWars(
    state,
    moves,
    wars.filter((w) => !ended.has(w.id)),
    { turn: state.turn, from: state.date, neighbors },
  );
  const parts = new Map<string, number>();
  for (const [id, day] of [...planned.opened, ...planned.resumed]) parts.set(id, foughtShare(day, days));
  // Where in the turn each plan's entrant comes in (engine/calendar.ts foughtShare): from its day to the turn's end.
  const joined = new Map([...planned.entered].map(([key, day]) => [key, 1 - foughtShare(day, days)] as const));
  for (const { id, side } of left) {
    const war = planned.wars.find((w) => w.id === id);
    if (war && !war[side].includes(state.player)) war[side].push(state.player);
  }
  // In the order they stood, the turn's new ones after.
  const order = new Map(wars.map((w, i) => [w.id, i]));
  const fighting = [...planned.wars, ...wars.filter((w) => ended.has(w.id))].sort((a, b) => (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity));
  return { state: { ...state, wars: fighting }, parts, resumed: Object.fromEntries(planned.resumed), joined };
}

/** The story's verdicts: one per order, in order, for orders that were given. */
export function sanitizeStory(state: GameState, raw: RawStory, options: SanitizeOptions = {}): StoryPart {
  const orderCount = options.orders?.length ?? 12;
  // An order an obstructing ministry carried out comes off at best partly (engine/intrigue.ts).
  const verdicts = markDownVerdicts(
    state,
    // An order entrusted to a ministry was carried out by it, whoever the story named (engine/orderMeta.ts).
    entrust(
      state,
      options.orders,
      raw.orders
        .filter((v) => v.n >= 1 && v.n <= orderCount)
        .filter((v, i, list) => list.findIndex((o) => o.n === v.n) === i)
        .sort((a, b) => a.n - b.n),
    )
      // A closed ministry carried nothing out.
      .map((v) => (v.by && !ministryOpen(state, v.by) ? { ...v, by: undefined } : v)),
  );
  const paper = sanitizePaper(state, raw.paper);
  return { headline: raw.headline, narrative: raw.narrative, verdicts, paper: paper.paper, dropped: paper.dropped };
}

/**
 * The world's answer checked: provinces resolved and checked against wars and
 * reach, wars and military blocs among other governments only as their plans
 * allow, the engine's own front moves added, references to countries, wars
 * and blocs that do not exist dropped.
 */
export function sanitizeWorld(state: GameState, answer: RawWorld, options: SanitizeOptions = {}): WorldPart {
  const { counter, cuts, keep, note, counted } = keeper(state);
  const raw = inLanguage(answer, options.locale, counted);
  const newCountries = keep(
    raw.newCountries.map((c) => ({ ...c, tag: slug(c.tag) })),
    (c) => c.tag.length > 0 && !state.countries[c.tag],
    "newCountries",
    "an empty tag, or a country that already exists",
  ).filter((c, i, list) => list.findIndex((o) => o.tag === c.tag) === i);
  const isNew = (t: string) => newCountries.some((c) => c.tag === t);
  const exists = (t: string) => Boolean(state.countries[t]) || isNew(t);
  const knownTags = (tags: string[]) => [...new Set(tags.filter(exists))];
  // Wars and military blocs among other governments come only from the plans that reach action (engine/intentions.ts).
  // The player's own wars come by its orders: one of the turn, or a directive under way, that names whom it attacks – by name or
  // by a place of theirs – or that orders fighting at all. With no orders given to the check (a caller that has none), as before.
  const said = options.orders ? speaking(state, options.orders) : undefined;
  const ordered = said
    ? (defenders: string[]) =>
        said.some(
          (text) =>
            MARTIAL.test(text) ||
            defenders.some((d) => agreementNames(state, text, d)) ||
            placesNamed(text, state, options.index?.regions, null).some((id) => defenders.includes(state.regions[id].owner) || defenders.includes(state.regions[id].controller)),
        )
    : undefined;
  // The master's choices at the hot spots move the plans as the turn will (engine/decisions.ts).
  const decided = decide(state, raw.decisions ?? [], options.index?.regions ?? null);
  const gate = planGate(state, isNew, decided.choices.plans.size ? castPlans(state, decided.choices.plans, { neighbors: options.index?.neighbors }) : undefined, ordered, options.index?.neighbors);

  // A drop that is not the player's own act or war is the world stage's to hear (keeper).
  const notPlayer = (tag: string) => tag !== state.player;
  const playersWar = (w: { attackers: string[]; defenders: string[] }) => w.attackers.includes(state.player) || w.defenders.includes(state.player);
  // Each war and bloc as its plans allow it, gated once and in order; a drop quotes what the answer proposed.
  const gatedWars = new Map(
    raw.warsStarted.map((w) => {
      const known = { attackers: knownTags(w.attackers), defenders: knownTags(w.defenders) };
      return [w, { ...w, ...(gate.war(known) ?? { attackers: [], defenders: [] }) }] as const;
    }),
  );
  // A war begins only between countries not yet at war with each other (a truce does not end a war): one proposed twice –
  // by two stages of the turn, or again once it has begun – stands once. A played 1939 game opened "Soviet invasion of
  // Poland" beside "Soviet Invasion of Poland", the same sides. A country joining a war goes in warsJoined, and a war
  // under a truce begins again by trucesEnded, as a plan's war does (engine/intentions.ts carryOut).
  const begun: Sides[] = [...state.wars];
  const fought = (w: Sides) =>
    w.attackers.some((a) => w.defenders.some((d) => begun.some((x) => (x.attackers.includes(a) && x.defenders.includes(d)) || (x.defenders.includes(a) && x.attackers.includes(d)))));
  const twice = new Set<object>();
  const warsStarted = keep(
    raw.warsStarted,
    (r) => {
      const w = gatedWars.get(r)!;
      if (!w.attackers.length || !w.defenders.length || w.attackers.some((a) => w.defenders.includes(a))) return false;
      if (fought(w)) {
        twice.add(r);
        return false;
      }
      begun.push(w);
      return true;
    },
    "warsStarted",
    (r) =>
      twice.has(r)
        ? "its sides are already at war with each other: that war goes on under its name, a country joining it goes in warsJoined, and one under a truce begins again by trucesEnded"
        : "no plan of the attacker's reaches this war and no order of the player's begins it, or a side is unknown",
    (r) => !playersWar(r),
  ).map((r) => gatedWars.get(r)!);
  const warsJoined = keep(raw.warsJoined, (j) => {
    const war = matchByName(state.wars, j.war);
    return exists(j.country) && Boolean(war) && gate.join(j.country, war!, j.side);
  }, "warsJoined", "an unknown country or war, or no plan of the country's reaches joining it on that side", (j) => notPlayer(j.country));
  // A trade agreement's term: the game master's inside the era's bounds, or the one the partners' trust gives
  // (engine/treatyTerms.ts tradeUntil); other treaties keep the term they were given.
  const gatedBlocs = new Map(raw.alliancesFormed.map((a) => [a, { ...a, members: gate.bloc(knownTags(a.members), a.kind) ?? [] }] as const));
  const alliancesFormed = keep(
    raw.alliancesFormed,
    (r) => gatedBlocs.get(r)!.members.length >= 2,
    "alliancesFormed",
    "fewer than two known members whose plans allow the bloc",
    (r) => r.members.every(notPlayer),
  )
    .map((r) => gatedBlocs.get(r)!)
    .map((a) => (a.kind === "trade" ? { ...a, until: tradeUntil(state.date, leastTrust(state, a.members), a.until) } : a));
  const alliancesJoined = keep(raw.alliancesJoined, (j) => {
    const bloc = matchByName(state.alliances, j.alliance);
    return exists(j.country) && Boolean(bloc) && gate.accession(j.country, bloc!);
  }, "alliancesJoined", "an unknown country or bloc, or no plan of the country's reaches joining it", (j) => notPlayer(j.country));

  // The wars and military alliances as they stand once this answer lands, for what troops may take.
  const wars = new Map<string, Sides>(state.wars.map((w) => [w.id, { attackers: [...w.attackers], defenders: [...w.defenders] }]));
  for (const j of warsJoined) wars.get(matchByName(state.wars, j.war)!.id)![j.side].push(j.country);
  const militaryBloc = (a: { kind?: string }) => (a.kind ?? "alliance") === "alliance";
  const blocs = new Map<string, string[]>(state.alliances.filter(militaryBloc).map((a) => [a.id, [...a.members]]));
  for (const j of alliancesJoined) blocs.get(matchByName(state.alliances, j.alliance)!.id)?.push(j.country);
  const sides = (country: string, enemy: string) =>
    sideAgainst([...wars.values(), ...warsStarted], [...blocs.values(), ...alliancesFormed.filter(militaryBloc).map((a) => a.members)], country, enemy);

  const expanded = expandTransfers(state, raw.transfers, options.index, exists, sides, (what, why, theirs) => note("transfers", what, why, theirs));
  counter.dropped += expanded.dropped;
  // The course the government's orders set for its union of republics, or its own republic's declaration (engine/republics.ts);
  // the answer's own lines that take a republic out of its union or end the union stand only by a cause the engine knows.
  const unionWords = sanitizeUnionWords(
    state,
    raw.union,
    options.index ?? null,
    (tag) => {
      const n = state.countries[tag]?.name;
      return typeof n === "string" ? [n] : n ? Object.values(n) : [];
    },
    options.orders ?? [],
  );
  const unionGate = gateUnionLines(state, options.index ?? null, expanded.transfers, unionWords, decided.choices.unions);
  counted("transfers", unionGate.dropped, "a republic's land leaves its union only by a cause the engine knows (engine/republics.ts)");
  expanded.transfers = unionGate.kept;
  // The computer governments' escalation ladders, cast before the turn (engine/nuclear.ts): a tactical strike stops the struck side's advance in its war.
  const ladder = castLadder(state, options.index ?? null);
  const halted = haltTransfers(state, expanded.transfers, ladder);
  expanded.transfers = paceTransfers(state, halted.kept, STEP_YEARS[state.step]);
  counted("transfers", halted.dropped, "a tactical nuclear strike stopped the struck side's advance there (engine/nuclear.ts)");
  // A war ends by the answer only where the player fights it, a peace plan of it reaches action, or a side has no land left (engine/intentions.ts);
  // the player's own only with the enemy's word, decided before the turn (engine/warEnd.ts peaceAsked), and the player's, by its
  // orders or by what it signed in this turn's talks, with the enemy they name (engine/warWord.ts freePeaces). A truce likewise.
  // A surrender, an enemy's standing offer and a peace that gives back land or reaches further than its order says are the
  // player's alone: the page asks before the turn goes out, and the engine does what was confirmed (applyOutcome), never what an
  // order's text or the answer says of it (engine/warWord.ts). A war given in or made peace in so is not the answer's to end for
  // all: the player leaves it, allies fighting on – or one enemy does, and the player fights the others on.
  const map = options.index?.regions;
  const orders = options.orders ?? [];
  // What the player asks for: the turn's orders, and those of earlier turns still under way.
  const spoken = speaking(state, orders);
  const spokenOf = (name: Localized, tag?: string) => spoken.some((o) => saysName({ countries: { it: { name } } }, o, "it") || Boolean(tag && state.countries[tag] && agreementNames(state, o, tag)));
  // By what else it is called, where the name does not reach: "Grant the Kurds autonomy" speaks of Kurdistan.
  const spokenAs = (called?: RegExp) => Boolean(called && spoken.some((o) => called.test(o.toLowerCase().replaceAll("ё", "е"))));
  const given = madeEnds(confirmedEnds(state, orders, map));
  // The wars that are over for the player by its word; in the others one enemy has made its peace.
  const yielded = new Set(given.filter((e) => settlesWar(state, e.how, e.shown)).map((e) => e.war.id));
  // A ceasefire taken: the war stops where it stands.
  const ceased = given.filter((e) => e.how === "truce").map((e) => e.war.id);
  /** A war the player fights somebody in: with no enemy left in play, it is nobody's to agree to. */
  const ownWar = (war: War) => playersWar(war) && liveEnemies(state, war).length > 0;
  const free = new Map<string, PeaceAnswer[]>();
  /** The peaces the answer's line makes in a war of the player's (freePeaces), beside those it confirmed. */
  const peacesIn = (war: War): PeaceAnswer[] => {
    const was = free.get(war.id) ?? freePeaces(state, war, orders, map).filter((a) => !given.some((e) => e.war.id === war.id && e.with === a.enemy));
    free.set(war.id, was);
    return was;
  };
  const agreed = (war: War, what: "agrees" | "truce" = "agrees") => {
    if (!gate.peace(war) || yielded.has(war.id)) return false;
    if (!ownWar(war)) return true;
    if (what === "agrees") return peacesIn(war).length > 0;
    if (ceased.includes(war.id)) return true;
    // A truce that stands already is carried on as the two sides agree.
    const answer = truceAnswer(state, war, leaving(state, war, given, peacesIn(war)), map);
    if (!answer) return false;
    return answer.truce && !standingOffers(state, war, map).some((o) => o.kind === "truce") && (Boolean(war.truce) || seeksTruce(state, war, orders, map));
  };
  const theirWar = (key: string) => {
    const war = matchByName(state.wars, key);
    return !war || !playersWar(war);
  };
  const warsEnded = keep(raw.warsEnded, (e) => {
    const war = matchByName(state.wars, e.war);
    return Boolean(war) && agreed(war!);
  }, "warsEnded", (e) => {
    const war = matchByName(state.wars, e.war);
    if (war && !yielded.has(war.id) && peaceAsked(state, war, map)?.offer) return "the enemy's own offer of peace stands, and only the player's own word takes it: it has given none, and the war goes on (engine/warWord.ts)";
    return "an unknown war, or no side's plan reaches peace, the player has not asked this enemy for it, its enemy has not agreed, the peace would give back land the player holds or take others out of the war and the player has not confirmed that, or the player has confirmed how the war ends (the engine settles that)";
  }, (e) => theirWar(e.war));
  // The land of a peace the enemy has offered is the engine's to move, taken or not (engine/peaceOffers.ts): the answer's own
  // treaty lines between the two sides of that war would sign away more than the offer asks, or land no order gave.
  // Not land taken from an enemy the player may dictate to, whose terms name it beside them.
  const facing = (w: War) => (w.attackers.includes(state.player) ? { war: w, ours: w.attackers, theirs: w.defenders } : { war: w, ours: w.defenders, theirs: w.attackers });
  const settled = state.wars
    .filter((w) => (yielded.has(w.id) || raw.warsEnded.some((e) => matchByName(state.wars, e.war)?.id === w.id)) && standingOffers(state, w, map).some((o) => o.kind !== "truce"))
    .map(facing);
  // An end the player confirmed is the one it was shown: between it and that enemy no line of the answer moves land before it.
  // Beside the terms its order sets a beaten enemy the answer may annex land of it: that is no more than the player gave up.
  const confirmed = given.map((e) => ({ terms: e.terms, theirs: e.how === "truce" || settlesWar(state, e.how, e.shown) ? facing(e.war).theirs : [e.with] }));
  // The player's own land goes to an enemy by no line of the answer, annexed or "liberated": only by an act the player confirmed,
  // and that the engine carries out (applyOutcome).
  const foes = new Set(governs(state) ? [...state.wars, ...warsStarted].filter(playersWar).flatMap((w) => (w.attackers.includes(state.player) ? w.defenders : w.attackers)) : []);
  // The land of an act the player has not said yes to, or of an order that could not be read, stays: the answer gives none of it back either.
  const staying = landKept(state, orders, map);
  // A government set up in it is one more way out of the player's hands.
  const stays = (country: string) => staying.size > 0 && Boolean(provisionalChance(state, state.player, country)?.land.some((id) => staying.has(id)));
  const unfounded = governs(state) ? [...new Set(raw.provisional.map((p) => p.country))].filter(stays) : [];
  // "Set up a government in Poland and hand the land over to it": that government gets it (setUpProvisional), and not Poland.
  const { founding } = landOrders(state, orders, map);
  if (settled.length || confirmed.length || foes.size || staying.size || founding.size) {
    const kept = expanded.transfers.filter((t) => {
      const { owner, controller } = state.regions[t.region];
      const [mine, me] = [owner === state.player || controller === state.player, t.to === state.player];
      if (confirmed.some(({ theirs, terms }) => (mine && theirs.includes(t.to)) || (me && !(terms && t.mode === "annex") && [owner, controller].some((x) => theirs.includes(x))))) {
        note("transfers", t, "the player has confirmed how this war ends, and the land is the engine's to settle, as it was shown (engine/warWord.ts)");
        return false;
      }
      if (controller === state.player && t.to === owner && t.mode !== "contest" && founding.has(t.region)) {
        note("transfers", t, "the order hands this land to the government it sets up, and not back to its owner: write `provisional` for that (engine/provisional.ts)");
        return false;
      }
      if (controller === state.player && !me && t.mode !== "contest" && staying.has(t.region)) {
        note("transfers", t, "the player has not confirmed the act that gives this land back, or its words do not say so, and its troops stay (engine/warWord.ts)");
        return false;
      }
      if (t.mode !== "annex" && t.mode !== "liberate") return true;
      if (owner === state.player && foes.has(t.to) && !t.leaves && !t.ends) {
        note("transfers", t, "the player's own land goes to an enemy only by an act the player has confirmed, which the engine carries out (engine/warWord.ts)");
        return false;
      }
      const across = settled.some(({ war, ours, theirs }) =>
        theirs.includes(t.to)
          ? ours.includes(owner) || ours.includes(controller)
          : ours.includes(t.to) && [owner, controller].some((x) => theirs.includes(x) && !canDictate(state, war, x, map)),
      );
      if (across) note("transfers", t, "the land of a peace the enemy has offered is moved by the engine, as the offer says (engine/peaceOffers.ts)");
      return !across;
    });
    counter.dropped += expanded.transfers.length - kept.length;
    expanded.transfers = kept;
  }
  // The fronts the answer left alone move by the balance of strength (engine/fronts.ts) and the formations' postures (engine/formations.ts);
  // not those of a war it ends or pauses.
  const fronts: Transfer[] = [];
  let plan: TurnPlan | undefined;
  // A truce is broken as a war is begun: the player's by its order, another's by a plan that reaches action – from either side.
  const mayResume = (key: string) => {
    const war = matchByName(state.wars, key);
    return Boolean(war && (gate.war({ attackers: war.attackers, defenders: war.defenders }) ?? gate.war({ attackers: war.defenders, defenders: war.attackers })));
  };
  const foreign = sanitizeForeign(state, raw, (w) => Boolean(matchByName(state.wars, w)), exists, mayResume, (w) => {
    const war = matchByName(state.wars, w);
    return Boolean(war) && agreed(war!, "truce");
  });
  if (options.index) {
    // And a truce agreed after the bomb was used in a war (engine/nuclear.ts nuclearTruces).
    // Of the answer's truces only those it is allowed: one it is not stops no front.
    const over = warsEnded.flatMap((e) => matchByName(state.wars, e.war) ?? []);
    const out = [
      ...[...yielded].map((war) => ({ war, tag: state.player })),
      ...given.filter((e) => e.how !== "truce" && !yielded.has(e.war.id)).map((e) => ({ war: e.war.id, tag: e.with })),
      ...over.filter(ownWar).flatMap((w) => peacesIn(w).map((a) => ({ war: w.id, tag: leaverBy(state, w, a) ?? state.player }))),
    ];
    const pausing = [
      ...over.filter((w) => !ownWar(w)).map((w) => w.id),
      ...out.filter((o) => o.tag === state.player).map((o) => o.war),
      ...foreign.result.truces.flatMap((t) => matchByName(state.wars, t.war)?.id ?? []),
      ...ceased,
      ...nuclearTruces(state, options.index.regions),
    ];
    const days = turnDays(state);
    // The wars this turn begins are fought from their days, as those under way are (turnWars).
    const turn = turnWars(
      state,
      {
        started: warsStarted,
        joined: warsJoined.map((j) => ({ war: matchByName(state.wars, j.war)!.id, country: j.country, side: j.side })),
        ended: over.filter((w) => !ownWar(w)).map((w) => w.id),
        out,
      },
      castPlans(state, decided.choices.plans, { neighbors: options.index?.neighbors }),
      options.index.neighbors,
      fightDays(state),
    );
    // A truce history dates inside the turn stops its war's fronts on that day (engine/foreign.ts historyTruceParts); a war
    // the turn begins fights from its day to the turn's end.
    const truceParts = historyTruceParts(state, scenarioOf(state), days);
    // The armies fight at their mean over the turn's days of fighting, as their call-up comes in (engine/turnArmies.ts).
    const fighting = turnArmies(turn.state, options.index, days, turn.parts, truceParts, options.playerArmy);
    const strength = frontStrength(fighting, options.index);
    plan = planTurn(fighting, options.index, options.orders ?? [], strength);
    // A war a plan resumes across a ceasefire bleeds from the plan's day too (applyOutcome, engine/warLosses.ts warSpan).
    if (Object.keys(turn.resumed).length) plan.resumed = turn.resumed;
    haltPlan(plan, ladder, fighting);
    // The tanks and guns the formations massed weigh where they attack (engine/fronts.ts mass).
    strength.mass(plan.units);
    // Deterrence holds a computer government back from more of a nuclear power's own land (engine/nuclear.ts deterrence).
    const stances = deterStances(haltStances(planStances(plan, fighting, options.index), ladder, fighting), deterrence(fighting, options.index));
    // A government that entered a war inside the turn fights on its own fronts the part of the war's span after its day
    // (engine/calendar.ts warSpan): France's front of 3 September 1939 its last five days of a week's turn from the 1st.
    const fightSpan = fightDays(state);
    const span: TurnParts = { truces: truceParts, late: new Map(Object.entries(turn.resumed).map(([id, day]) => [id, foughtShare(day, fightSpan)] as const)) };
    const joined = new Map<string, number>();
    for (const [key, from] of turn.joined) {
      const war = fighting.wars.find((w) => w.id === key.split("|")[0]);
      if (!war) continue;
      const [a, b] = warSpan(war, fightSpan, span);
      joined.set(key, b > a ? Math.max(0, b - Math.max(a, from)) / (b - a) : 0);
    }
    const parts = new Map([...truceParts, ...turn.parts]);
    for (const move of frontMoves(fighting, options.index, new Set(expanded.transfers.map((t) => t.region)), new Set(pausing), stances, strength, parts, joined)) {
      const t: Transfer = { ...move };
      if (t.mode === "contest") frontTowns(state, options.index, t, undefined);
      fronts.push(t);
    }
  }

  return {
    events: raw.events.map((e) => ({ ...e, countries: knownTags(e.countries) })),
    transfers: expanded.transfers,
    fronts,
    ...(plan ? { plan } : {}),
    newCountries,
    warsStarted,
    warsJoined,
    warsEnded,
    alliancesFormed,
    alliancesJoined,
    alliancesLeft: keep(raw.alliancesLeft, (l) => exists(l.country) && Boolean(matchByName(state.alliances, l.alliance)), "alliancesLeft", "an unknown country or bloc", (l) => notPlayer(l.country)),
    // Nobody the record holds out of play – taken, abroad or dead – is made a leader (engine/fates.ts).
    leaders: keep(raw.leaders, (l) => exists(l.country) && !outOfPlay(state, l.leader), "leaders", (l) => (exists(l.country) ? "the person is out of play: taken, abroad or dead" : "an unknown country")),
    ...(() => {
      // Counted whole as before; each part's drops are recorded under their own field (engine/foreign.ts tells only the count).
      counter.dropped += foreign.dropped;
      const kept = foreign.result;
      for (const t of raw.truces) if (!kept.truces.includes(t)) note("truces", t, "a truce of a war that does not exist, one ending before today, of a war whose peace no side's plan reaches or the player's enemy has not agreed to, or a ceasefire the enemy has proposed and the player has not confirmed", theirWar(t.war));
      for (const t of raw.trucesEnded) if (!kept.trucesEnded.includes(t)) note("trucesEnded", t, "a truce of a war that does not exist, or broken with no plan or order that begins the war again", theirWar(t.war));
      for (const i of raw.invitations) if (!kept.invitations.includes(i)) note("invitations", i, "an answer to a proposal that does not exist or did not invite that country");
      const summits = raw.summits.length - kept.summits.length;
      if (summits > 0) note("summits", entries(summits), "a summit of fewer than two known countries, or dated before today");
      const held = raw.summitsHeld.length - kept.summitsHeld.length;
      // Only summits among other governments are held by the answer.
      if (held > 0) note("summitsHeld", entries(held), "a summit that is not planned, or one the player attends: that waits for the player", true);
      const sessions = foreign.dropped - (raw.truces.length - kept.truces.length) - (raw.trucesEnded.length - kept.trucesEnded.length) - (raw.invitations.length - kept.invitations.length) - summits - held;
      if (sessions > 0) note("sessions", entries(sessions), "a session of a bloc the player is not in");
      // A yes to the player's invitation into an alliance or a pact is weighed as any yes that binds (engine/intentions.ts standsBy):
      // where the engine says the government would not go so far, it declines.
      const binds = (id: string) => ["alliance", "pact"].includes((state.proposals ?? []).find((p) => p.id === id)?.kind ?? "");
      foreign.result.invitations = foreign.result.invitations.map((i) => (i.answer === "accept" && binds(i.proposal) && !standsBy(state, i.country, "treaty") ? { ...i, answer: "decline" as const } : i));
      return foreign.result;
    })(),
    population: keep(raw.population, (p) => exists(p.country), "population", "an unknown country").map((p) => (p.to && !exists(p.to) ? { ...p, to: undefined } : p)),
    sanctions: keep(raw.sanctions, (s) => exists(s.by) && exists(s.against) && s.by !== s.against, "sanctions", "an unknown country, or one sanctioning itself", (s) => notPlayer(s.by)),
    exileHost: raw.exileHost && exists(raw.exileHost) ? raw.exileHost : undefined,
    // The master's choices, as given: the turn checks them against the briefing as it lands (engine/decisions.ts decide),
    // where the first for each spot stands and a second comes back as a correction.
    decisions: raw.decisions ?? [],
    // Relations recalled, broken or restored between governments that exist, never restored in a war (engine/envoys.ts).
    envoys: sanitizeEnvoys(state, raw.envoys),
    // Only a garrison that stands may be withdrawn; none is stationed by the answer (engine/garrisons.ts).
    garrisons: sanitizeGarrisons(state, raw.garrisons),
    // The delegation's line on the world body's resolutions, only as the government's orders set it.
    delegation: governs(state) ? sanitizeDelegation(state, raw.delegation) : [],
    // The course the government's orders set for its own colonies (engine/colonies.ts).
    // One it fights is given up, or fought on, only by an order that speaks of it: its war ends by that answer.
    colonies: keep(
      sanitizeColonyWords(state, raw.colonies, options.index ?? null),
      (w) => {
        const c = playerColonies(state, options.index ?? null).find((x) => x.id === w.colony);
        return !c?.war || spokenOf(colonyName(c), c.movement) || spokenAs(colonySeed(c)?.called) || spoken.some((o) => /колон|colon/i.test(o));
      },
      "colonies",
      "a colony the player fights for is given up, or fought on, only by an order that speaks of it: nothing was settled (engine/colonies.ts)",
    ),
    // The answers the government's orders give the national movements in its own state (engine/movements.ts).
    // One it fights is answered only by an order that speaks of it.
    movements: keep(
      sanitizeMovementWords(state, raw.movements, options.index ?? null),
      (w) => {
        const m = playerMovements(state, options.index ?? null).find((x) => x.id === w.movement);
        return !m?.war || spokenOf(movementName(m), m.tag) || spokenAs(movementCalled(m.id));
      },
      "movements",
      "a movement the player fights is answered only by an order that speaks of it: nothing was settled (engine/movements.ts)",
    ),
    // Its recognition of the states without recognition, by its orders (engine/recognition.ts).
    recognition: sanitizeRecognitionWords(state, raw.recognition),
    union: unionWords,
    // The peace the player dictates, only to an enemy that has collapsed or asked for terms (engine/warEnd.ts).
    // Only a player who governs makes peace and sets up governments.
    peaceTerms: (() => {
      const r = sanitizePeaceTerms(state, governs(state) ? raw.peaceTerms : [], (key) => matchByName(state.wars, key), (t) => Boolean(provisionalChance(state, state.player, t)), options.index?.regions);
      counted("peaceTerms", r.dropped, "a peace the player dictates only to an enemy that has collapsed or asked for terms, by a player who governs (engine/warEnd.ts)");
      // And only by its orders: not where they set none, nor in a war whose end it has confirmed as it was shown – unless that is
      // the peace these terms make. What becomes of the land held is the order's to say, not the answer's.
      const own = r.terms.flatMap((t): PeaceTermsEntry[] => {
        const war = state.wars.find((w) => w.id === t.war);
        const asked = given.find((e) => e.war.id === t.war && e.with === t.with);
        if (!war || (asked ? !asked.terms : yielded.has(t.war))) return [];
        const terms = dictatedTerms(state, war, t.with, t.terms, orders, map);
        if (!terms || terms === t.terms) return terms ? [t] : [];
        const kept: PeaceTermsEntry = { ...t, terms };
        delete kept.disarm;
        return [kept];
      });
      counted("peaceTerms", r.terms.length - own.length, "the player's orders set this enemy no terms, or it has confirmed another end of that war (engine/warWord.ts)");
      r.terms = own;
      return r.terms;
    })(),
    // A provisional government only where the player has taken the country or most of it; client governments only its own (engine/provisional.ts).
    provisional: (() => {
      const r = sanitizeProvisional(state, governs(state) ? raw.provisional : []);
      counted("provisional", r.dropped, "a provisional government only where the player has taken the country or most of it (engine/provisional.ts)");
      // Nor in land the player has not said yes to giving up.
      const ruled = r.entries.filter((p) => !unfounded.includes(p.country));
      counted("provisional", r.entries.length - ruled.length, "the player has not confirmed the act that gives this land up (engine/warWord.ts)");
      return ruled;
    })(),
    ...(unfounded.length ? { unfounded } : {}),
    clients: (() => {
      const r = sanitizeClients(state, governs(state) ? raw.clients : []);
      counted("clients", r.dropped, "only the player's own client governments (engine/provisional.ts)");
      return r.actions;
    })(),
    // Weapons lost and captured only by countries at war, within a turn of the hardest fighting (engine/arsenal.ts).
    arms: (() => {
      const fighting = new Set<string>([...state.wars.filter((w) => !w.truce), ...warsStarted].flatMap((w) => [...w.attackers, ...w.defenders]));
      for (const j of warsJoined) fighting.add(j.country);
      return { losses: sanitizeArms(state, { losses: raw.arms.losses }, fighting).losses };
    })(),
    // Losses only of wars that exist and countries that fight them, within a period of the hardest fighting (engine/warLosses.ts).
    // A line naming no war is dropped with the reason, so the next turn hears it: the player's own war's stage when the
    // country is the player or fights in one of its wars, else the world's.
    warLosses: sanitizeWarLosses(
      state,
      keep(raw.warLosses, (l) => Boolean(matchByName(state.wars, l.war)), "warLosses", "no war of that id or name", (l) => notPlayer(l.country) && !state.wars.some((w) => playersWar(w) && (w.attackers.includes(l.country) || w.defenders.includes(l.country)))),
      (key) => matchByName(state.wars, key),
      STEP_YEARS[state.step],
    ),
    dropped: counter.dropped,
    cuts,
  };
}

/**
 * Home's answer checked: one economic change per country, limited against
 * its economy now; the government's word on ministries, deals, bills, acts
 * and research only while the player governs; places of protests resolved; the
 * fall of a government the player's movement brought about read as its rise.
 */
export function sanitizeHome(state: GameState, answer: RawHome, options: SanitizeOptions = {}): HomePart {
  const { counter, cuts, keep, note, counted } = keeper(state);
  const raw = inLanguage(answer, options.locale, counted);
  let names: ReturnType<typeof namesIndex> | undefined;
  const placeNames = () => (names ??= namesIndex(options.index));
  let cities: ReturnType<typeof citiesIndex> | undefined;
  // A province by its name first, else by a city in it: an order to build "near Odesa" names a city, not a province.
  const provinceOf = (name: string) => [...(placeNames().get(name) ?? []), ...((cities ??= citiesIndex(options.index)).get(name) ?? [])];
  // A player who does not govern — the opposition, a minister, a general — does not set the state's ministries, contracts, bills and research (engine/role.ts, engine/figures.ts).
  const opposition = isOpposition(state);
  const ruling = governs(state);
  const figure = isFigure(state);
  // A fall of the government the movement brought about is its rise; so is one a general's own troops brought about.
  const movementName = state.role?.movement?.name?.trim().toLowerCase();
  const personName = state.role?.person?.name.trim().toLowerCase();
  const theirs = (by: string) => {
    const b = by.trim().toLowerCase();
    return Boolean((movementName && (b.includes(movementName) || movementName.includes(b))) || (personName && b.includes(personName)));
  };
  const risenBy = (opposition || figure) && raw.overthrow && theirs(raw.overthrow.by) ? raw.overthrow : undefined;
  const figureWord = risenBy && figure ? { ...(raw.figure ?? {}), rise: { how: "coup" as const, government: risenBy.government, note: risenBy.note } } : raw.figure;
  const oppositionWord = risenBy && opposition
    ? { ...(raw.opposition ?? {}), rise: { how: risenBy.how === "coup" ? ("coup" as const) : risenBy.how === "deposed" ? ("appointed" as const) : ("revolution" as const), government: risenBy.government, note: risenBy.note } }
    : raw.opposition;
  // An arrest of a seated minister by the organs is a case first: opened, ripening, struck by the engine on its day (engine/files.ts).
  // A coup or a plot's strike this turn is not the organs' procedure and stays as written.
  const arrests = watchArrests(state, withoutPlayerPost(state, raw.officials).filter((c) => !postClosed(state, c.post)), raw.fates, Boolean(raw.overthrow) || castCabinet(state).plots.some((r) => r.event === "strikes"));
  for (const c of arrests.cuts) {
    counter.dropped += 1;
    note("fates", { name: c.name, fate: "arrested", by: c.by }, c.days ? `the organs do not take a minister the day the story says: the case is opened and ripens (about ${c.days} days), the engine strikes it on its day – ${c.name} is WATCHED now, not arrested; write the service watching, summoning, gathering material (engine/files.ts)` : `a case against ${c.name} is open already: the engine decides the day it strikes, the story does not arrest them (engine/files.ts)`);
  }

  return {
    // The player's politics, limited when applied (engine/politics.ts); an ended party stays gone, and only the engine's new parties take names (engine/partyLife.ts).
    politics: (() => {
      const words = sanitizePartyWords(state, raw.politics);
      counted("politics", words.dropped, "a party that has ended, or a new party the engine did not found (engine/partyLife.ts)");
      // What a player who does not govern does by their own orders – a letter, a strike, a fire – is no plot of the state's list:
      // from a game of 1979, the dissident's own letter came back as "Plot uncovered: the anti-war letter – succeeded".
      if (words.politics && (opposition || figure)) words.politics = { ...words.politics, plots: words.politics.plots.filter((p) => !(p.by.trim() && theirs(p.by))) };
      // Who governs is not the story's to relabel: a vote, a lost confidence, the government's own order or a fall changes it (engine/role.ts).
      if (words.politics && ruling) words.politics = { ...words.politics, parties: keepGovernment(state, words.politics.parties, { election: Boolean(raw.politics?.election), orders: options.orders ?? [] }) };
      return words.politics;
    })(),
    // One word per ministry, about directives that exist; the ministers write their reports after the turn.
    // Directives an obstructing ministry holds up stay under way (engine/intrigue.ts).
    ministries: ruling ? holdUpDirectives(state, sanitizeMinistries(state, raw.ministries)) : [],
    // Places of protests as province ids: an id the state knows, or a province's name.
    protests: raw.protests.map((p) => ({
      ...p,
      where: p.where
        .map((w) => (state.regions[w] ? w : (placeNames().get(w.trim().toLowerCase()) ?? []).find((id) => state.regions[id]?.owner === state.player)))
        .filter((id): id is string => Boolean(id)),
    })),
    overthrow: risenBy ? undefined : raw.overthrow,
    // What becomes of the player's own post is the engine's to decide (engine/fate.ts); a closed ministry has no post to fill.
    // Nor is one the record holds out of play or removed from office appointed by the story alone (engine/fates.ts).
    officials: keep(
      arrests.officials,
      (c) => !(c.change === "appointed" && barredFromOffice(state, c.name, raw.fates, options.orders ?? [])),
      "officials",
      "the person is out of play or removed from office, and no order brings them back (engine/fates.ts)",
    ),
    fates: arrests.fates,
    cabinet: ruling ? sanitizeSway(state, raw.cabinet) : [],
    opposition: sanitizeOpposition(state, oppositionWord),
    figure: sanitizeFigure(state, figureWord),
    trade: keep(raw.trade, (c) => ruling && Boolean(state.deals?.some((d) => d.id === c.deal)), "trade", ruling ? "no deal of that id" : "only a player who governs signs trade deals"),
    funds: keepFunds(state, raw.funds),
    aid: ruling ? keepAid(state, raw.aid) : [],
    // Prisoners and honours only by the government's orders: exchanges with an enemy it holds prisoners of (engine/captivity.ts).
    prisoners: ruling ? sanitizePrisoners(state, raw.prisoners) : undefined,
    honours: ruling ? raw.honours : undefined,
    bills: keep(raw.bills, (b) => ruling && Boolean(state.bills?.some((x) => x.id === b.bill && x.status === "proposed")), "bills", ruling ? "no proposed bill of that id" : "only a player who governs moves bills"),
    // Acts of state only as the orders asked for them, pointing at the country or a city it has.
    acts: (() => {
      const acts = sanitizeActs(state, raw.acts, { orders: options.orders, cities: options.cities, opposition: !ruling, locale: options.locale });
      counted("acts", acts.dropped, "an act of state the orders did not ask for, or one pointing at a country or city the state does not have (engine/acts.ts)");
      return acts.acts;
    })(),
    // The player's research by what exists (engine/research.ts).
    arms: (() => {
      // An invention of the player's own, where its government ordered one (engine/technology.ts).
      const invention = ruling ? sanitizeInvention(state, raw.arms.invention) : undefined;
      // The share of GDP put into research, moved toward what the orders asked at the pace the record allows (engine/researchEffort.ts).
      const effort = ruling ? sanitizeEffort(state, raw.arms.effort, STEP_YEARS[state.step]) : undefined;
      return { research: ruling ? sanitizeResearch(state, raw.arms.research) : [], orders: ruling ? sanitizeOrders(state, raw.arms.orders) : [], ...(invention ? { invention } : {}), ...(effort !== undefined ? { effort } : {}) };
    })(),
    // The space programme by what exists: a share within reach, a site in land the player holds (engine/space.ts).
    ...(ruling ? { space: sanitizeSpace(state, raw.space, provinceOf) } : {}),
    // Bids, boycotts, a withdrawal and a call for a ban on Games and countries that allow them; the money for sport within reach (engine/sport.ts).
    ...(ruling ? { sport: sanitizeSport(state, raw.sport) } : {}),
    // Plants of kinds the country can build, sized to its industry line; a strike only as the orders ask, at war, with warheads in store (engine/energy.ts, engine/atom.ts).
    ...(ruling ? { energy: sanitizeEnergy(state, raw.energy, options.index?.regions), atom: sanitizeAtom(state, raw.atom, { orders: options.orders, map: options.index?.regions, lookup: (name) => placeNames().get(name) }) } : {}),
    // One change per country, limited against its economy now; new countries start from their land.
    economy: keep(raw.economy, (c) => Boolean(state.countries[c.country]?.economy), "economy", "a country the engine keeps no books for")
      .filter((c, i, list) => list.findIndex((o) => o.country === c.country) === i)
      .map((c) => {
        const economy = state.countries[c.country].economy!;
        const toward = towardOnShortTurn(budgetInBillions(c, economy), economy, STEP_YEARS[state.step], (key) => roll(state.seed ?? state.id, state.turn, `toward:${c.country}:${key}`));
        return limitChange(toward, economy, state.scenarioId, undefined, STEP_YEARS[state.step]);
      }),
    dropped: counter.dropped,
    cuts,
  };
}

/** The three checked stages as one outcome, ready for applyOutcome. */
export function mergeStages(story: StoryPart, world: WorldPart, home: HomePart): Outcome {
  return { ...story, ...world, ...home, arms: { ...world.arms, ...home.arms }, dropped: story.dropped + world.dropped + home.dropped, cuts: shareCuts(world.cuts ?? [], home.cuts ?? []) };
}

/** Of the CUTS_KEPT records, home's drops keep this many however busy the world's turn: each part hears its own. */
const HOME_CUTS = 4;

/** The world's and home's drops in CUTS_KEPT records: home keeps its share, either takes the room the other leaves. */
function shareCuts(world: Correction[], home: Correction[]): Correction[] {
  const kept = world.slice(0, CUTS_KEPT - Math.min(home.length, HOME_CUTS));
  return [...kept, ...home.slice(0, CUTS_KEPT - kept.length)];
}

/**
 * Drops every change that points at a region or country the state does not
 * know, normalises new country tags, and clamps stat deltas. The count of
 * what was dropped is kept, so a test or a log can tell a sloppy turn.
 * With the map index, provinces may also be named instead of given by id;
 * with the player's cities, an act may rename one of them by any of its names.
 * A whole answer is checked as its three stages are, so a turn written in
 * one request and one written in stages come to the same outcome.
 */
export function sanitizeOutcome(state: GameState, raw: RawOutcome, options: SanitizeOptions = {}): Outcome {
  const home = sanitizeHome(state, raw, options);
  return mergeStages(sanitizeStory(state, raw, options), sanitizeWorld(state, raw, { ...options, playerArmy: setsPlayerArmy(state, home.economy) }), home);
}

/**
 * The share of its plan the player's orders freed this turn, 0–1: how far the economic law `law` (where the laws were already
 * written – the first account of them is the country as the game found it) and the union's economic reform, when `reform`
 * begins it, lower its plannedness (engine/plan.ts). One measure for the price jump and for the shock that widens the
 * turn's bands. From the PM's review of 16 November: a reform under a mixed economy was counted as freeing REFORM_FREED of a
 * plan the law had already freed, and the shock tripled the bands on a turn that freed nothing.
 */
function freedShare(state: GameState, law: Laws["economy"], reform: boolean): number {
  const politics = law && state.politics ? { ...state.politics, laws: { ...state.politics.laws, economy: law } } : state.politics;
  // The union's reform begun: on a game's first turn the union is not yet in the state.
  const unions = reform ? [{ union: state.player, reform: state.date }] : state.unions;
  return Math.max(0, Math.round((plannedness(state, state.player) - plannedness({ ...state, politics, unions }, state.player)) * 100) / 100);
}

/** The three languages a name of the game is kept in. */
const LOCALES = ["ru", "uk", "en"] as const;

/**
 * Whether an actor the game keeps as a country is of `country`'s land or people: a republic of its union, the rebels of its
 * civil war, the nation of land it owns (a dormant republic of a union that is gone), or a movement – an actor owning no land of
 * its own – that holds some of its land (the PM's P3 on R5). A foreign government is none of these.
 */
function insideOf(state: GameState, map: Record<string, MapRegion> | null, actor: string, country: string): boolean {
  if (state.unions?.some((u) => u.union === country && u.republics.some((r) => r.tag === actor))) return true;
  if (state.civilWars?.some((cw) => cw.of === country && cw.rebels === actor)) return true;
  const landless = !Object.values(state.regions).some((r) => r.owner === actor);
  return Object.entries(state.regions).some(
    ([id, r]) => r.owner === country && ((landless && (r.controller === actor || r.contested === actor)) || (map !== null && nationOf(state.countries, map[id]) === actor)),
  );
}

/**
 * Applies a sanitized outcome: the world moves to the end of the period, the
 * changes land in order, and the turn goes into the chronicle with the list
 * of what actually changed. Pure — returns a new state. With the map's
 * `neighbors`, land the front has left behind counts as its captor's until a
 * peace (engine/occupation.ts); without them the marks stay as they were.
 */
export function applyOutcome(
  state: GameState,
  outcome: Outcome,
  orders: string[],
  now: Date,
  /**
   * The map's provinces and their neighbours, both or neither: without the neighbours nobody stands at anybody's door
   * (engine/mobilisation.ts homeBorders) and a war's stakes, call-up and fronts read wrong – given apart, they cannot be
   * left out by accident (the PM's rule of 5 December).
   */
  regions: Record<string, MapRegion> | null,
  neighbors: Record<string, string[]> | null,
): GameState {
  let next: GameState = structuredClone(state);
  // Each member's will at the first turn it fights a war, before this turn's blows (intentions.ts recordWill).
  recordWill(next, regions);
  const from = state.date;
  const end = advance(state.date, state.hour ?? 0, state.step);
  const to = end.date;
  // The days the turn covers for what is dated (calendar.ts turnDays): elections, terms, history's days. Its stamps stay `to`.
  const days = turnDays(state);
  const applied: AppliedChange[] = [];
  const years = STEP_YEARS[state.step];
  const peopleBefore = peopleOf(state, regions, state.player);
  // The master's choices at the hot spots stand in for the engine's dice on them; what the engine cut of them comes back
  // next turn, with the reason (engine/decisions.ts).
  const decided = decide(state, outcome.decisions ?? [], regions);
  // The elections and coups abroad, and how other governments' plans move, were decided before the turn was written (engine/abroad.ts, engine/intentions.ts).
  const abroad = castAbroad(state, regions, decided.choices);
  // So were the countries that split into civil war: a coup abroad that half succeeded, a rising, a secession (engine/civilWar.ts).
  const splits: Split[] = castCivilWars(state, abroad, regions);
  const plans = castPlans(state, decided.choices.plans, { neighbors });
  // So were the period's incidents between states (engine/incidents.ts).
  const incidents = castIncidents(state, regions, neighbors);
  // So were the government's own plots in its ministries (engine/deputies.ts), and the state's hand against the player's opposition (engine/role.ts).
  const intrigues = castIntrigues(state);
  const repression = castRepression(state);
  // And what became of the player's person: the government's word on a minister's or a general's orders, a resignation, a dismissal, a death (engine/fate.ts).
  const fate = castFate(state, orders);
  // And the repressions and crimes the orders ask for, the leader's demands on the player, history's own on their dates (engine/repressions.ts): the engine, not the story, carries them out.
  const repressions = castRepressions(state, orders, regions);
  // And what each minister does on his own, unasked: his ministry's routine, within its means (engine/ministers.ts) – not one the period's own case takes from his desk.
  const takenNow = repressions.cases.filter((c) => c.record.result === "done" || c.record.result === "fled").map((c) => c.record.name);
  const routine = castMinisters(state, orders, regions).filter((r) => !takenNow.some((name) => samePerson(name, r.act.by)));
  // The orders the engine itself carried out carry its verdict: the repressions', and a nuclear strike given by name (engine/atom.ts).
  const withdrawals = agreedWithdrawals(state, orders, regions);
  const verdicts = strikeVerdicts(enforceVerdicts(outcome.verdicts, repressions), [...(outcome.atom?.use.length ? castStrikes(state, orders, regions) : []), ...withdrawals.cast]);
  // And the period's Games: votes, hosts lost, cancellations, boycotts, medal tables and finals (engine/sport.ts).
  const sport = castSport(state, regions);
  // And the colonies on their way: demands, answers, risings and independences (engine/colonies.ts).
  const colonial = castColonies(state, regions ? { regions, neighbors } : null);
  // And the national movements: their demands, the answers of their states, votes, insurgencies and independences
  // (engine/movements.ts); an insurgency is a civil war on the movement's land.
  const national = castMovements(state, regions ? { regions } : null, colonial.colonies);
  splits.push(...movementSplits(national));
  // And the unions' republics on their way: sovereignty, declarations, the centre's offers and force, a republic leaving with
  // its land, a union's end (engine/republics.ts). Their land moves as the union's own lines, before the game master's.
  const unionCast = castUnions(state, regions ? { regions } : null, decided.choices.unions);
  // The decisions it cut, then what the checks dropped, each with its reason: the next turn's stages hear them
  // (engine/briefingPrompt.ts) and its log carries them. The decisions' stay whole, as before.
  const corrections = [...decided.corrections, ...(outcome.cuts ?? []).slice(0, Math.max(0, CUTS_KEPT - decided.corrections.length))];
  if (corrections.length) next.corrections = corrections;
  else delete next.corrections;
  // A union the player's centre dissolves by its orders ends now, every republic with its own land.
  const dissolved = outcome.union?.dissolve ? dissolveTransfers(state, regions, state.player) : [];
  const unionLand = [...dissolved, ...unionTransfers(state, unionCast, regions).filter((t) => !dissolved.length || (t.leaves ?? t.ends) !== state.player)];
  if (unionLand.length) {
    const taken = new Set(unionLand.map((t) => t.region));
    outcome = { ...outcome, transfers: [...unionLand, ...outcome.transfers.filter((t) => !taken.has(t.region))] };
  }
  // And the joint actions with allies: notes and manoeuvres answered, what other governments begin and offer (engine/joint.ts).
  const joint = castJoint(state, neighbors ? { neighbors } : null);
  // And every atomic power's escalation ladder at war: threats, alerts, demonstrations, strikes and the answers they draw (engine/nuclear.ts).
  const ladder = castLadder(state, regions ? { regions, ...(neighbors ? { neighbors } : {}) } : null);

  // People grow before the borders move; GDP then follows the land and the
  // losses measured from here, so natural growth does not count twice.
  // The map's pace, moved by each country's own births and deaths (engine/society.ts drift; the player's medicine is in them once its cohorts are kept).
  if (regions) growPopulation(next.regions, regions, years, (owner) => (state.society?.[owner]?.drift ?? 0) + (owner === state.player && !state.society?.[owner]?.ages ? populationBonus(state) : 0), (key) => roll(state.seed ?? state.id, state.turn, `people:${key}`));
  const grown = regions ? structuredClone(next.regions) : null;

  for (const c of outcome.newCountries) {
    next.countries[c.tag] = {
      tag: c.tag,
      name: c.name,
      color: isHexColor(c.color) ? c.color : countryColor(c.tag, next.scenarioId),
      ...(c.leader ? { leader: c.leader } : {}),
      ...(c.government ? { government: c.government } : {}),
    };
    applied.push({ kind: "new-country", country: c.tag });
  }

  for (const t of [...outcome.transfers, ...(outcome.fronts ?? [])]) {
    const region = next.regions[t.region];
    let falls = false;
    if (t.mode === "contest" || (t.mode === "occupy" && region.controller === t.to && region.contested)) {
      // The front through a province moves by shares: how much of it the attacking side holds.
      const was = region.contested ? (region.held ?? DEFAULT_HELD) : 0;
      if (region.controller === t.to) {
        // The holder fights back: with a share it holds that much and the other side keeps the rest; by occupying, or nearly all, it drives them out.
        const kept = t.mode === "contest" && t.share !== undefined ? 100 - t.share : 0;
        if (region.contested && kept >= (t.floor ?? MIN_HELD)) {
          const held = Math.round(Math.min(kept, MAX_HELD));
          if (held !== was) applied.push({ kind: "contest", region: t.region, by: region.contested, holder: t.to, held, was });
          region.held = held;
          if (t.taken) region.taken = t.taken;
          settleMajority(region, t.rest);
        } else {
          if (region.contested) applied.push({ kind: "repel", region: t.region, by: region.contested, holder: t.to });
          delete region.contested;
          delete region.held;
          delete region.taken;
        }
        continue;
      }
      const share = t.share ?? (region.contested === t.to ? Math.min(MAX_HELD, was + 10) : 20);
      if (share > MAX_HELD) falls = true;
      else if (share < (t.floor ?? MIN_HELD)) {
        // The side fighting in the province is left with almost nothing of it: it is driven out.
        if (region.contested === t.to) {
          applied.push({ kind: "repel", region: t.region, by: t.to, holder: region.controller });
          delete region.contested;
          delete region.held;
          delete region.taken;
        }
        continue;
      } else {
        const held = Math.round(share);
        const before = region.contested === t.to ? was : 0;
        if (region.contested !== t.to || held !== before) applied.push({ kind: "contest", region: t.region, by: t.to, holder: region.controller, held, ...(before ? { was: before } : {}) });
        region.contested = t.to;
        region.held = held;
        if (t.taken) region.taken = t.taken;
        else delete region.taken;
        settleMajority(region, t.rest);
        continue;
      }
    }
    const mode = falls ? "occupy" : t.mode;
    // A union's part going with its nation where the nation is at war over it – the union's army, or a side it fights,
    // holding it or a part of it: only the owner changes, and the holder and the front stay. Krajina held against
    // Croatia in 1991 stays the union's when Croatia leaves; the land Croatia holds is its own outright.
    const enemy = (tag: string | undefined) => Boolean(tag && tag !== t.to && warBetween(next, tag, t.to));
    if (mode !== "occupy" && (t.ends || t.leaves) && (enemy(region.controller) || enemy(region.contested))) {
      if (region.owner === t.to) continue;
      applied.push({ kind: mode as "annex" | "liberate", region: t.region, from: region.owner, to: t.to });
      region.owner = t.to;
      if (next.countries[t.to]?.dormant) delete next.countries[t.to].dormant;
      continue;
    }
    // Taking the whole province ends the fight for it.
    delete region.contested;
    delete region.held;
    delete region.taken;
    if (mode === "occupy") {
      // Taking back your own land under occupation is a liberation, not an occupation.
      if (region.owner === t.to) {
        if (region.controller === t.to) continue;
        applied.push({ kind: "liberate", region: t.region, from: region.controller, to: t.to });
      } else {
        if (region.controller === t.to) continue;
        // Land taken from a holder not its owner, where the taker is at peace with the owner, goes back to the owner: the
        // taker has no war to hold it by. Japan, at peace with China, taking a Communist base in Shaanxi from the CCP it
        // still fights, would hold China's land without a war (tests/world-run.test.ts, 1939).
        const owner = next.countries[region.owner];
        if (owner && !owner.dormant && region.controller !== region.owner && warBetween(next, region.controller, t.to) && !warBetween(next, region.owner, t.to)) {
          applied.push({ kind: "liberate", region: t.region, from: region.controller, to: region.owner });
          region.controller = region.owner;
          delete region.behind;
          continue;
        }
        applied.push({ kind: "occupy", region: t.region, from: region.controller, to: t.to });
      }
      region.controller = t.to;
    } else {
      if (region.owner === t.to && region.controller === t.to) continue;
      // A union's part going with its nation – the union ending, or one republic leaving it – is a parting, not a liberation.
      applied.push({ kind: mode as "annex" | "liberate", region: t.region, from: region.owner, to: t.to, ...(mode === "liberate" && (t.ends || t.leaves) ? { peaceful: true as const } : {}) });
      region.owner = t.to;
      region.controller = t.to;
      // A country that gains land of its own is no longer a movement without territory. An insurgency that only
      // holds land stays one: a state with nothing of its own would count as conquered and its war would end.
      if (next.countries[t.to]?.dormant) delete next.countries[t.to].dormant;
    }
  }
  // An ally's land the fighting took back from the enemy goes back to the ally now, while they still fight the same enemy –
  // before a peace in the same turn leaves the liberator holding a country's land it is at war with no longer.
  for (const { id, from: holder } of returnToAllies(next, state.regions)) applied.push({ kind: "liberate", region: id, from: holder, to: next.regions[id].owner });
  // A republic that left its union alone takes its part of the union's army with its land, the share of the union's people it took –
  // before a union that ends in the same turn divides the rest (engine/union.ts). Only a republic of that union – waiting without land
  // until now, or gone with part of its land, the rest coming now: a state that takes its nation's land from another by a peace takes
  // none of that country's soldiers.
  for (const union of new Set(outcome.transfers.flatMap((t) => (t.leaves ? [t.leaves] : [])))) {
    const took = new Map<string, number>();
    for (const t of outcome.transfers) {
      if (t.leaves !== union || !republicOf(state, union, t.to)) continue;
      if (state.regions[t.region]?.owner === union && next.regions[t.region]?.owner === t.to) took.set(t.to, (took.get(t.to) ?? 0) + peopleIn(state.regions[t.region], regions?.[t.region]));
    }
    if (!took.size) continue;
    let people = 0;
    for (const id of Object.keys(state.regions)) if (state.regions[id].owner === union) people += peopleIn(state.regions[id], regions?.[id]);
    leaveUnion(next, union, took, people);
  }
  // A union that came apart along its nations and holds no land is no more: a name without a country, not a government in exile (engine/union.ts).
  let playerSuccessor: string | undefined;
  // The unions that ended, with the people each heir took: their debt and gold are divided once the heirs' economies have
  // followed their land (engine/union.ts inheritUnionMoney).
  const ended: { union: string; took: Map<string, number>; successor?: string }[] = [];
  for (const union of new Set(outcome.transfers.flatMap((t) => (t.ends ? [t.ends] : [])))) {
    const country = next.countries[union];
    // It owns no land: what its army holds of others' passes on or goes back (engine/union.ts inheritUnion).
    if (!country || country.dormant || Object.values(next.regions).some((r) => r.owner === union)) continue;
    country.dormant = true;
    const heirs = [...new Set(outcome.transfers.filter((t) => t.ends === union).map((t) => t.to))];
    applied.push({ kind: "breakup", country: union, into: heirs });
    // What was the union's alone goes to its heirs – the army by the people each took, the bomb and the seats abroad to the successor –
    // and a player who governed it goes on in the successor (engine/union.ts).
    const took = new Map<string, number>();
    for (const t of outcome.transfers) if (t.ends === union) took.set(t.to, (took.get(t.to) ?? 0) + peopleIn(next.regions[t.region], regions?.[t.region]));
    const successor = inheritUnion(next, union, took, applied, false);
    ended.push({ union, took, ...(successor ? { successor } : {}) });
    // The player's own union: the turn is finished as the union's last, and the player crosses to the successor at its end.
    if (successor && union === state.player) playerSuccessor = successor;
  }
  // A republic with land of its own is part of its union no more; the leader lines below may still name its government.
  freeRepublics(next);

  outcome.warsStarted.forEach((w, i) => {
    const war: War = { id: `w${state.turn}-${i + 1}`, name: w.name, attackers: w.attackers, defenders: w.defenders, since: from };
    next.wars.push(war);
    applied.push({ kind: "war", war: war.id, name: war.name, sides: [...war.attackers, ...war.defenders] });
  });
  // A nuclear strike on a government the player is not at war with is that war's first act (engine/atom.ts).
  const unstruck = new Set(next.wars.filter((w) => !w.truce).map((w) => w.id));
  openStrikeWars(next, outcome.atom, { turn: state.turn, since: from, name: (a, b) => warName(next, a, b) }, applied);
  // The world's answer, given beside the home's that holds the strike, never saw it: the war's fronts open on the next turn,
  // and its soldiers bleed from then (engine/warLosses.ts warSpan).
  const strikeWars = next.wars.filter((w) => !w.truce && !unstruck.has(w.id)).map((w) => w.id);

  for (const j of outcome.warsJoined) {
    const war = matchByName(next.wars, j.war);
    if (!war || war.attackers.includes(j.country) || war.defenders.includes(j.country)) continue;
    war[j.side].push(j.country);
    war.entered = { ...war.entered, [j.country]: state.date };
    applied.push({ kind: "enter", war: war.id, name: war.name, country: j.country, side: j.side });
  }

  // Peace returns occupied land to its owner unless the treaty annexed it,
  // which the model reports as an annex transfer in the same turn.
  // The player's own peace is with one enemy (engine/warEnd.ts peaceAsked): a separate peace where a side fights on without it.
  // A war the player has confirmed the end of is settled by that alone, below; one whose enemy's own offer stands, by nothing else.
  // Each only as the player was shown it, and by itself: where the turn has changed the war or its terms by now, that one ends
  // nothing, and the report says so (engine/warWord.ts stillShown). All are held against their own lines before the first is done.
  // A peace the enemy refuses is refused, whatever the fronts have done since.
  const said = confirmedEnds(state, orders, regions);
  const refused = said.filter((e) => e.ask && !e.ask.agrees);
  const given = madeEnds(said).filter((e) => stillShown(next, e, regions, state));
  const voided = agreedEnds(state, orders).filter((a) => ![...given, ...refused].some((e) => e.id === a.id));
  /** Whether a yes that no longer counts was to an act with that enemy, in that war: the war's other acts stand by themselves. */
  const voidWith = (war: string, enemy: string) => voided.some((a) => a.war === war && a.with === enemy);
  // Each is told by the order it was read in, and with its reason.
  for (const a of voided) {
    const war = state.wars.find((w) => w.id === a.war);
    if (war) applied.push({ kind: "word-void", war: war.id, name: war.name, order: a.orders[0], why: whyVoid(next, a, said.find((e) => e.id === a.id), regions) });
  }
  // Who stood in the player's wars before its own word on them: whoever is out of one after it has left by that word.
  const stood = next.wars.filter((w) => inWar(w, state.player)).map((w) => ({ id: w.id, sides: [...w.attackers, ...w.defenders] }));
  const settle = { turn: state.turn, to, days };
  const dictated = (war: string, enemy: string) => (outcome.peaceTerms ?? []).some((t) => t.war === war && t.with === enemy);
  /** Land the player has said yes to leaving is left before a peace annexes the rest of that enemy's: Warsaw's troops go home, and Warsaw stays Poland's. */
  const leaveFirst = (enemy: string) => {
    for (const w of withdrawals.cast)
      for (const id of w.from === enemy ? w.regions : []) {
        const r = next.regions[id];
        if (!r || r.owner !== enemy || r.controller !== state.player) continue;
        r.controller = enemy;
        for (const key of ["behind", "contested", "held", "taken"] as const) delete r[key];
        applied.push({ kind: "liberate", region: id, from: state.player, to: enemy });
      }
  };
  /** Makes a peace the player asked for (freePeaces): the land held stays with it where its order annexes that. */
  const makePeace = (war: War, peace: FreePeace) => {
    if (peace.annex) leaveFirst(peace.enemy);
    if (peace.annex) applyPeaceTerms(next, { war: war.id, with: peace.enemy, terms: "annex" }, { ...settle, map: regions }, applied, { setUp: setUpProvisional });
    else playerPeace(next, war, state.player, peace, applied, regions);
  };
  for (const e of outcome.warsEnded) {
    const war = matchByName(next.wars, e.war);
    if (!war) continue;
    const was = state.wars.find((w) => w.id === war.id);
    if (!was || !inWar(was, state.player) || !liveEnemies(state, was).length) {
      endWar(next, war, applied);
      continue;
    }
    // The peaces the player asked for that cost nothing its orders do not say, each with the enemy they name.
    if (given.some((g) => g.war.id === war.id && settlesWar(state, g.how, g.shown))) continue;
    // Not one the answer gives the terms of, below.
    for (const peace of freePeaces(state, was, orders, regions)) if (!given.some((g) => g.war.id === war.id && g.with === peace.enemy) && !voidWith(war.id, peace.enemy) && !dictated(war.id, peace.enemy)) makePeace(war, peace);
  }
  // What the player has confirmed (engine/warWord.ts), an enemy's own peace before what ends the war for the player: a surrender
  // – the enemy keeps what it holds, and the player is out (engine/warEnd.ts yieldWar) –, an enemy's standing offer, as it was
  // made (engine/peaceOffers.ts; left to the answer where it dates that ceasefire), or the peace asked of an enemy that takes it.
  const last = (e: (typeof given)[number]) => (settlesWar(state, e.how, e.shown) ? 2 : e.how === "truce" ? 1 : 0);
  const lands = agreedCessions(state, orders, regions);
  for (const c of lands.given) if (!c.forPeace) applyCession(next, c, applied);
  for (const { war, how, offer, ask, terms, government, with: enemy } of [...given].sort((a, b) => last(a) - last(b))) {
    const live = next.wars.find((w) => w.id === war.id);
    // The terms the player's order set, where the answer gives them, make that peace: below.
    if (!live || (terms && dictated(war.id, enemy))) continue;
    if (ask && government) applyPeaceTerms(next, { war: live.id, with: enemy, terms: "government" }, { ...settle, map: regions }, applied, { setUp: setUpProvisional });
    else if (ask) playerPeace(next, live, state.player, ask, applied, regions);
    else if (!offer) yieldWar(next, live, state.player, applied, regions);
    else if (how === "truce" && outcome.truces.some((t) => matchByName(next.wars, t.war)?.id === war.id)) {
      // The answer dates it: a truce the player had never agreed to is not the one carried on.
      if (live.truce?.unasked) delete live.truce;
    } else takeOffer(next, live, offer, { turn: state.turn, to, map: regions ?? null }, applied, { setUp: setUpProvisional });
  }
  // The player's peace on terms with an enemy that collapsed (engine/warEnd.ts): not where the yes its terms stand on is void.
  for (const t of outcome.peaceTerms ?? []) {
    if (voidWith(t.war, t.with)) continue;
    if (t.terms === "annex") leaveFirst(t.with);
    applyPeaceTerms(next, t, { ...settle, map: regions }, applied, { setUp: setUpProvisional });
  }

  // Land the player ceded for a peace goes with that peace alone. And what was ordered and not done is told, never passed over.
  const undone = (order: string, why: Extract<AppliedChange, { kind: "order-undone" }>["why"], tag?: string) => {
    if (!applied.some((c) => c.kind === "order-undone" && c.order === order)) applied.push({ kind: "order-undone", order, why, ...(tag ? { with: tag } : {}) });
  };
  const answers = state.warWord?.turn === state.turn ? state.warWord.answers : [];
  for (const e of orderedEnds(state, orders, regions)) if (e.ask && !answers.some((a) => a.id === e.id)) undone(e.orders[0], "unanswered", e.with);
  for (const e of refused) undone(answers.find((a) => a.id === e.id)?.orders[0] ?? "", "refused", e.with);
  const fighting = (war: War, enemy: string) => next.wars.find((w) => w.id === war.id && inWar(w, state.player) && otherSide(w, state.player).includes(enemy));
  for (const c of lands.given) {
    if (!c.forPeace) continue;
    // The enemy takes the peace this land is given for: an answer that forgot its line does not undo what both have agreed to.
    const [live, peace] = [fighting(c.war, c.to), freePeaces(state, c.war, orders, regions).find((p) => p.enemy === c.to)];
    if (live && peace) makePeace(live, peace);
    if (!fighting(c.war, c.to)) applyCession(next, c, applied);
    // That peace may have had the player's no, or a yes that no longer counts: neither is the enemy's refusal.
    else if (!answers.some((a) => a.how === "ask" && a.war === c.war.id && a.with === c.to && !a.yes) && !voidWith(c.war.id, c.to)) undone(c.text, "refused", c.to);
  }
  for (const c of lands.held) if (!c.asked) undone(c.text, "unanswered", c.to);
  // An order that only may speak of this is the game master's to judge, and no line of the player's (engine/warWord.ts describeUndone).
  for (const o of undoneOrders(state, orders, regions)) if (o.part) undone(o.order, "part");
  delete next.warWord;
  const wentOut = new Map(stood.map(({ id, sides }) => {
    const war = next.wars.find((w) => w.id === id);
    return [id, new Set(war ? sides.filter((t) => !war.attackers.includes(t) && !war.defenders.includes(t)) : [])] as const;
  }));

  // The governments its orders set up or set free (engine/provisional.ts).
  // A war a whole side has lost all its land in ends once the borders are settled, below: in exile while something keeps it fighting, given up when nothing does.
  // Land the player has said yes to giving back goes to its owner, as the window showed, and to no government set up there: a
  // whole withdrawal leaves nothing for one, with what the army takes this turn, and one from Warsaw leaves it the rest.
  for (const country of outcome.unfounded ?? []) applied.push({ kind: "no-government", country, why: "kept" });
  for (const p of outcome.provisional ?? []) {
    const possible = provisionalChance(next, next.player, p.country) !== null;
    const left = withdrawals.cast.filter((w) => w.from === p.country && w.regions.length > 0);
    leaveFirst(p.country);
    const made = left.some((w) => w.whole) ? null : setUpProvisional(next, { ...p, by: next.player }, settle, applied);
    if (possible && left.length && !made) applied.push({ kind: "no-government", country: p.country, why: "returned" });
  }
  applyClientActions(next, outcome.clients ?? [], settle, applied);

  outcome.alliancesFormed.forEach((a, i) => {
    const id = `a${state.turn}-${i + 1}`;
    next.alliances.push({
      id,
      name: a.name,
      members: a.members,
      since: from,
      ...(a.kind !== "alliance" ? { kind: a.kind } : {}),
      ...(a.until && a.until > from ? { until: a.until } : {}),
      ...(a.terms ? { terms: a.terms } : {}),
      ...(a.kind === "pact" ? { ban: pactBan(next, a.members, from, a.years) } : {}),
    });
    applied.push({ kind: "alliance", alliance: id, name: a.name, members: [...a.members] });
  });

  for (const j of outcome.alliancesJoined) {
    const alliance = matchByName(next.alliances, j.alliance);
    if (!alliance || alliance.members.includes(j.country)) continue;
    alliance.members.push(j.country);
    applied.push({ kind: "accession", alliance: alliance.id, name: alliance.name, country: j.country });
  }

  for (const l of outcome.alliancesLeft) {
    const alliance = matchByName(next.alliances, l.alliance);
    if (!alliance || !alliance.members.includes(l.country)) continue;
    alliance.members = alliance.members.filter((m) => m !== l.country);
    applied.push({ kind: "leave", alliance: alliance.id, name: alliance.name, country: l.country });
  }
  // A bloc that members' leaving brings below two is over; one that never had two is dropped without a word.
  for (const a of next.alliances) {
    const was = state.alliances.find((x) => x.id === a.id);
    if (a.members.length < 2 && was && was.members.length >= 2) applied.push({ kind: "alliance-ended", alliance: a.id, name: a.name, members: [...was.members] });
  }
  next.alliances = next.alliances.filter((a) => a.members.length >= 2);
  // Plans at action are carried out: what the answer did counts, what it left out the engine does. A peace's terms may
  // leave a nation its land (movements.ts leaveLand), so the movements are on the state for them, the first turn's too,
  // when the save holds none yet.
  next.movements ??= national.movements.map((m) => ({ ...m }));
  if (next.plans) carryOutPlans(next, plans, { turn: state.turn, from, neighbors, map: regions }, applied);

  // Who has a new leader this turn, and of those who replaced one in office (rather than filling a name a fall left empty).
  const named = new Set<string>();
  const replaced = new Set<string>();
  // The government the player leads changes its leader by the engine – a vote, a fall, the leader's death or resignation – or by its own
  // order that hands the post over (engine/fates.ts mayLead). A line naming another for anything else – a minister appointed, a general
  // promoted – waits, and stands only if the government falls this turn with nobody named to follow it.
  let waiting: (typeof outcome.leaders)[number] | undefined;
  for (const l of outcome.leaders) {
    const country = next.countries[l.country];
    if (country.leader === l.leader) continue;
    if (l.country === state.player && governs(state) && !fate.death && !fate.resigned && !mayLead(state, l.leader, orders)) {
      waiting = l;
      continue;
    }
    if (country.leader) replaced.add(l.country);
    named.add(l.country);
    country.leader = l.leader;
    if (l.government) country.government = l.government;
    applied.push({ kind: "leader", country: l.country, leader: l.leader });
  }

  // A treaty the foreign minister renewed does not run out with the period's expiries.
  applyMinisters(state, next, routine, "treaties");
  // History's truces on their day in the historical mode, then the game master's (engine/foreign.ts).
  historyTruces(next, scenarioOf(state), days, applied);
  // And the blocs it founded and joined after the start date (engine/foreign.ts).
  historyTreaties(next, scenarioOf(state), days, applied);
  // Trade agreements at their term renew unless the partners fell out, before the period's expiries (engine/policies.ts).
  renewTrades(next, days.to);
  const truces = outcome.truces.filter((t) => !voided.some((a) => a.how === "truce" && a.war === matchByName(next.wars, t.war)?.id));
  const held = applyForeign(next, { ...outcome, truces }, { from, to, days, turn: state.turn, findWar: (key) => matchByName(next.wars, key) }, applied);
  // An election of the turn fills the house by the engine's count, as the regime the turn began under holds its votes (engine/elections.ts);
  // a house the turn left with nobody in it – named without its members, or convened again – is seated by the engine too (engine/parliament.ts).
  // The turn's shocks to the player's country widen the bands the engine holds the game master's figures in (engine/shocks.ts).
  const capitalId = regions ? capitalOf(state, state.player, regions).id : undefined;
  // The player's union as the turn found it – on a game's first turn not yet in the state, only in the turn's cast.
  const ownUnion = unionCast.unions.find((u) => u.union === state.player && !u.end);
  // The laws' first description (applyLaws) is not a change of them.
  const lawsKnown = Boolean(state.politics?.laws && Object.keys(state.politics.laws).length);
  const lawNow = lawsKnown ? outcome.politics?.laws?.economy : undefined;
  const shocks = turnShocks({
    death: Boolean(fate.death),
    overthrow: Boolean(outcome.overthrow),
    crimeDead: repressions.crimes.reduce((n, c) => n + Object.values(c.dead).reduce((a, b) => a + b, 0), 0),
    crackdownKilled: repressions.crackdowns.reduce((n, c) => n + (c.result === "done" ? c.killed : 0), 0),
    nuclear: Boolean(outcome.atom?.use.length) || ladder.some((m) => (m.act?.kind === "tactical" || m.act?.kind === "cities") && m.act.against === state.player),
    capital: Boolean(capitalId && outcome.transfers.some((t) => t.region === capitalId && t.to !== state.player)),
    freed: freedShare(state, lawNow, Boolean(outcome.union?.reform && ownUnion && !ownUnion.reform)) > 0,
  });
  const widen = widenOf(shocks);
  const swing = maxShift(state.step) * widen;
  // The crises the turn began with: the floor they bind unrest to, and with the rest of its causes the level it heads for.
  const crisesStart = next.politics && regions ? playerCrises(state, regions, undefined, neighbors) : [];
  const crisesNow = unrestFloor(crisesStart);
  const causes = next.politics && regions ? unrestCauses(state, crisesStart, regions) : undefined;
  if (next.politics) {
    next.politics = applyPolitics(
      next.politics,
      outcome.politics,
      { turn: state.turn, to, tag: state.player, seed: state.seed ?? state.id, regime: regimeNow(state), swing, floor: crisesNow, causes, base: maxShift(state.step), band: maxShift("week"), years, era: state.scenarioId },
      applied,
    );
    next.politics = seatHouse(next.politics, seatingOf(next));
  }
  const answered = Boolean(outcome.politics?.election);
  // An election that fell due while elections are suspended by law, under martial law or with war on the country's soil, and was not held, is put off (engine/abroad.ts);
  const put = postponePlayerElection(state, next, { to, days, map: regions, held: answered }, applied);
  // one that fell due with nothing to stop it and that the answer left out the engine holds, by the parties' support (engine/politics.ts).
  const engineVote = !answered && !put && holdsElections(next) && holdPlayerElection(state, next, { turn: state.turn, to, days, seed: state.seed ?? state.id, regime: regimeNow(next) }, applied);
  // The president's election, where the people elect one: counted from the country as the turn found it, as the game master was told it (engine/presidency.ts).
  const presidentVote = applyPresidential(state, next, castPresidential(state, regions), { to, days }, applied);
  const election = answered || engineVote || presidentVote;
  // A state that votes always has a day for its next election: where the answer and the vote left none, the constitution's (engine/parliament.ts).
  if (next.politics) next.politics = withElectionDay(next.politics, next, days?.to ?? to);
  // A government whose party lost the vote – or lost the government outside one – has fallen with it (engine/role.ts).
  checkElectionDefeat(state, next, { turn: state.turn, to, election }, applied);
  // Hardship keeps people restless whatever the game master writes: the crises' floor, read from the crises the turn began with, held with the turn's other floors below.
  const floors: Floors = { crises: crisesNow, war: 0, classes: 0, strain: 0 };
  next.protests = applyProtests(state.protests ?? [], outcome.protests, { turn: state.turn, to, resolve: (id) => (next.regions[id] ? id : undefined), player: state.player, exists: (t) => Boolean(next.countries[t]),
    swing,
    // A step up the ladder a turn of a week or more; a shorter turn, by its part of a week (engine/turnTime.ts).
    share: weekShare(years),
    rise: (id) => !shortTurn(years) || roll(state.seed ?? state.id, state.turn, `protest:rise:${id}`) < weekShare(years),
    // A new protest's causes: its country's unrest – the player's bounded this turn, a foreign government's the share not behind it –,
    // whether an organisation of the country leads it, and its people (engine/unrest.ts newProtestBand).
    unrest: (t) => (t && t !== state.player ? (next.countries[t] ? 100 - (next.countries[t].domestic?.support ?? 50) : undefined) : next.politics?.unrest),
    // At home, a party of the player's politics. Abroad, where the game keeps no parties, an actor it keeps as a country, named in
    // any of the three languages, whose land or people are inside the protest's country (insideOf): a republic of its union, its
    // civil war's rebels, a movement holding its land (Ukraine in 1991, Afghanistan's mujahideen) – never a foreign government
    // (the PM's review R5 and its P3).
    organised: (by, country) => {
      const name = by.trim().toLowerCase();
      if (!country || country === state.player) return (next.politics?.parties ?? []).some((p) => p.name.trim().toLowerCase() === name || p.id === name);
      const called = (t: string) => LOCALES.some((l) => tr(next.countries[t].name, l).trim().toLowerCase() === name);
      const actor = next.countries[name] ? name : Object.keys(next.countries).find(called);
      return Boolean(actor && actor !== country && insideOf(next, regions, actor, country));
    },
    people: (t) => (regions ? peopleOf(next, regions, t && next.countries[t] ? t : state.player) : undefined),
  }, applied);
  if (!next.protests.length) delete next.protests;
  // A cabinet plot against the leader that the dice say strikes and succeeds this period brings the government down as the engine decided:
  // the overthrow the game master reports for it stands without the government's weakness being asked again (engine/intrigue.ts).
  const struck = Boolean(outcome.overthrow) && cabinetStrikes(state);
  // An overthrow the engine's dice leave half done splits the country instead, the government fighting on (engine/civilWar.ts).
  const fallSplit = outcome.overthrow && !struck && regions && neighbors ? overthrowSplits(state, next, outcome.overthrow.how) : null;
  if (fallSplit) splits.push(fallSplit);
  else if (outcome.overthrow) applyOverthrow(next, outcome.overthrow, { turn: state.turn, to, struck }, applied);
  updateExile(next, outcome.exileHost, { to }, applied);
  // The player's movement rising may take only a part of the country: the player then leads the rebels (engine/civilWar.ts).
  const riseSplit = regions && neighbors ? riseSplits(state, next, outcome.opposition?.rise?.how, election) : null;
  if (riseSplit) splits.push(riseSplit);
  // The player's movement, when the player leads the opposition: the state's dice, the period's changes, and power if it is taken.
  applyOpposition(next, riseSplit && outcome.opposition ? { ...outcome.opposition, rise: undefined } : outcome.opposition, repression, { to, election }, applied);
  // The ministries the government closed, reopened and created, and its appointments since the last turn, go into its record; events then change the government.
  applyCabinetShape(next, state, applied);
  for (const p of state.personnel ?? [])
    applied.push(p.renamed ? { kind: "official", post: p.post, title: p.title, name: p.to, change: "retitled", from: p.renamed } : { kind: "official", post: p.post, title: p.title, name: p.to, change: "appointed" });
  delete next.personnel;
  applyOfficials(next, outcome.officials, { to }, applied);
  applyIntrigues(next, intrigues, { turn: state.turn, to, seed: state.seed ?? state.id }, applied);
  // The player's person: a minister's or a general's standing and way up, and the falls the dice decided (engine/fate.ts).
  applyFate(state, next, outcome.figure, fate, { turn: state.turn, to }, applied);
  // A government that fell this turn with nobody named to follow it takes the leader the story named.
  if (waiting && next.defeat && !state.defeat && next.countries[next.player].leader === state.countries[state.player]?.leader) {
    const country = next.countries[next.player];
    country.leader = waiting.leader;
    if (waiting.government) country.government = waiting.government;
    applied.push({ kind: "leader", country: next.player, leader: waiting.leader });
  }
  applySanctions(next, outcome.sanctions, { to }, applied);
  // The player's proclamations take effect as the turn ends, the acts the orders asked for with them; bills get their verdicts.
  applyProclamation(next, state.proclamation, applied);
  applyProclamation(next, proclamationOf(outcome.acts ?? []), applied);
  applyBills(next, outcome.bills, { turn: state.turn, to }, applied);
  // Proposals from a save made before the talks get the engine's answer; then the turn's deals are told and settled (engine/negotiation.ts, engine/deals.ts).
  if (regions) answerProposals(next, regions);
  const dealBooks = regions && outcome.trade.some((c) => c.status === "broken") ? booksNow(next, regions) : null;
  const endedUnions = new Set(ended.map((x) => x.union));
  applyDeals(next, outcome.trade, { turn: state.turn, to, from, books: dealBooks, ended: endedUnions }, applied);
  // Money paid this period arrives before the books are kept.
  applyFunds(next, outcome.funds, applied);
  // Aid the orders began, changed or stopped; it is sent with every line below (engine/aid.ts).
  applyAidOrders(next, outcome.aid, applied, { turn: state.turn, to });
  if (state.budgetSet && governs(state)) applied.push({ kind: "budget", country: state.player });
  // The cabinet's factions and plots, once the turn's government, laws, deals and budget have landed (engine/intrigue.ts).
  applyCabinet(next, state, outcome.cabinet ?? [], { turn: state.turn, to }, applied);
  // The ministers' own work lands once the street, the cabinet and the budget are settled, before the economies move.
  applyMinisters(state, next, routine, "rest");
  // Repressions and crimes land once the government and the street are settled, before the people and the economies move.
  applyRepressions(state, next, repressions, { turn: state.turn, to, years, map: regions }, applied);
  // The cases the organs had open that ended this turn – struck, lapsed or stopped – leave the list; new ones are opened by the story's word below (engine/files.ts).
  // A case the government had learned the cause of by an inquiry, then struck, leaves the cause known on the record it makes.
  let learned: string[] = [];
  if (repressions.files.length && next.files) {
    const gone = new Set(repressions.files.map((f) => f.id));
    learned = next.files.filter((f) => gone.has(f.id) && f.told !== undefined).map((f) => f.name);
    next.files = next.files.filter((f) => !gone.has(f.id));
    if (!next.files.length) delete next.files;
  }
  delete next.budgetSet;
  // What the period's fighting cost each side, province by province, once the fronts have moved and the answer's peaces are made
  // (engine/warLosses.ts); with the map only. A war that ends later in the turn – a capitulation, a civil war's end – is still fought
  // here, and one that ended earlier fought on its line until it ended. The soldiers it killed leave their country's people once.
  // Each war for its part of the turn: one history pauses inside it until the truce, one a plan resumes from its day, one a
  // strike opened not at all (engine/calendar.ts warSpan).
  const fightingDays = fightDays(state);
  const late = new Map(Object.entries(outcome.plan?.resumed ?? {}).map(([id, day]) => [id, foughtShare(day, fightingDays)] as const));
  for (const id of strikeWars) late.set(id, 0);
  const turnParts: TurnParts = { truces: historyTruceParts(state, scenarioOf(state), days), late };
  // The map as the plan read it, its shores with it where it was built whole: a strait measured otherwise changes who
  // reaches a province by land, and so whose soldiers stand and fall there (engine/warMeans.ts straitsOf).
  const whole = regions && neighbors ? (mapIndexOf(regions) ?? { neighbors, regions }) : null;
  const exchange = whole ? warExchange(state, next, whole, years, outcome.plan?.units, turnParts) : undefined;
  // The pockets' clock: the stores each cut-off army has left and what the air brings it (engine/pockets.ts).
  if (exchange && regions) clockPockets(next, regions, exchange.pockets, years * 365.25);
  const costs = periodCosts(next, state, outcome.warLosses ?? [], years, exchange, undefined, turnParts);
  const soldiersDead = new Map([...costsByCountry(costs)].filter(([, l]) => l.killed > 0).map(([tag, l]) => [tag, l.killed] as const));
  if (regions) takeDead(next.regions, regions, soldiersDead);
  // What the wars cost the people beside the soldiers – bombing, sieges, occupation, famine, the fighting – leaves their provinces (engine/civilians.ts).
  const civilToll = regions ? civilianToll(state, next, regions, neighbors, years, turnParts) : null;
  if (civilToll && regions) applyCivilians(next, civilToll, regions, applied);
  // Every toll the engine takes this turn is part of the game master's figure for a country's dead, never on top of it: the war's
  // civilians and soldiers, the dead of mass crimes, and the nuclear strikes' (carried out once the economies have moved).
  const taken = new Map<string, number>();
  const took = (tag: string, n: number) => n > 0 && taken.set(tag, (taken.get(tag) ?? 0) + n);
  for (const [tag, n] of civilToll?.byCountry ?? []) took(tag, n);
  for (const [tag, n] of soldiersDead) took(tag, n);
  for (const c of repressions.crimes) if (c.record.status !== "refused") for (const [id, n] of Object.entries(c.dead)) if (state.regions[id]) took(state.regions[id].owner, n);
  const ladderStrikes = ladder.flatMap((m) => {
    const act = m.act && m.act.region && (m.act.kind === "tactical" || m.act.kind === "cities") ? [{ against: m.act.against, region: m.act.region, n: m.act.n, tactical: m.act.kind === "tactical" }] : [];
    return act.length && m.answer && answerWar(next, m.answer.by, m.answer.against, m.act!.against, m.war) ? [...act, { against: m.answer.against, region: m.answer.region, n: m.answer.n, tactical: m.answer.tactical }] : act;
  });
  for (const [tag, n] of strikeDeaths(state, next, outcome.atom, { to, map: regions }, ladderStrikes)) took(tag, n);
  // People leave a front only where the war is fought, and for the part of the turn it was: a truce's line is quiet.
  const fought = (a: string, b: string) => {
    const w = warBetween(next, a, b);
    if (!w || w.truce) return false;
    const [s, e] = warSpan(w, fightingDays, turnParts);
    return e - s;
  };
  // The people a deportation of the engine's moved this period are not counted again from the story's word; nor are the
  // emigrants the engine moves itself (engine/exodus.ts).
  if (regions) losePopulation(next.regions, regions, withoutEmigrants(withoutDeported(outcome.population, repressions), state, regions, years, neighbors), years, applied, fought, taken, (key) => roll(state.seed ?? state.id, state.turn, `people:${key}`), yearOf(next.date));
  // Each ministry's brief for the report its minister writes after the turn; what is done or failed leaves the list of directives.
  // A special operation the engine decided ends as it decided (engine/repressions.ts).
  const ministries = enforceOperations(outcome.ministries, repressions);
  const briefs = briefsFor(state, ministries);
  // A new ministry's name in each language, as the game master gave it (engine/ministries.ts).
  nameNewMinistries(next, ministries);
  const closed = new Set(briefs.flatMap((b) => b.directives.filter((d) => d.status !== "progress").map((d) => d.id)));
  if (next.directives) next.directives = next.directives.filter((d) => !closed.has(d.id));
  // Once the borders are settled, an army that has stayed its time on a friendly government's land since a war's end
  // goes home and hands the land to the side it favours (engine/handover.ts), a side with no war against a province's
  // holder leaves its fight there, an ally's land taken back from the enemy goes back to the ally,
  for (const { id, from: holder, to: heir } of withdrawAfterHandover(next, to, applied)) applied.push({ kind: "liberate", region: id, from: holder, to: heir });
  for (const { id, by, holder } of clearOrphanFronts(next)) applied.push({ kind: "repel", region: id, by, holder, settled: true });
  for (const { id, from: holder } of returnToAllies(next, state.regions)) applied.push({ kind: "liberate", region: id, from: holder, to: next.regions[id].owner });
  // the land the government's own order leaves goes back to its owner (engine/withdrawal.ts),
  applyWithdrawals(next, state.player, withdrawals, applied, to, wentOut);
  // and the land the front has left behind counts as its captor's until a peace.
  if (neighbors) for (const id of markBehind(next.regions, next.wars, neighbors)) applied.push({ kind: "behind", region: id, from: next.regions[id].owner, to: next.regions[id].controller });
  // Governments with no land go into exile, fade or give up, a war with a side left empty ends, and requests for terms stand or lapse (engine/warEnd.ts);
  // then the land still to pass reaches the provisional governments – before the economies follow the borders (engine/provisional.ts).
  // A government whose capital fell moves its seat, and goes back once it holds it again (engine/capitals.ts).
  if (regions) moveSeats(next, regions);
  settleWars(next, { ...settle, years, map: regions }, applied, { install: installOnCapitulation });
  // Governments in exile have their soldiers paid by their patrons (engine/warEnd.ts).
  payExileArmies(next, years);
  advanceClients(next, { ...settle, years }, applied);
  // Colonies rise, are crushed or come free, the new states taking their land before the economies follow it (engine/colonies.ts).
  applyColonies(state, next, colonial, { turn: state.turn, to, regions, words: outcome.colonies }, applied);
  // The unions' republics: their records, the centre's course and the orders' words for the next period (engine/republics.ts).
  applyUnions(state, next, unionCast, { turn: state.turn, to, words: outcome.union }, applied);
  // The national movements: their records, the votes held, the wars their states settle, the nations let go with their land.
  applyMovements(
    next,
    national,
    {
      turn: state.turn,
      to,
      regions,
      before: state.regions,
      words: outcome.movements,
      settle: (war) => {
        if (regions && neighbors) settleCivilWar(next, war, { turn: state.turn, to, years, map: regions, neighbors }, applied);
      },
      endWar: (war) => endWar(next, war, applied),
    },
    applied,
  );
  // A claimant's war on a state whose patron's troops stand on its land strikes them: the patron is a party to it (engine/recognition.ts).
  strikeOnGuard(next, from, applied);
  // Who recognises the states without recognition, once the movements have moved: the player's orders, then the world's (engine/recognition.ts).
  applyRecognitionWords(next, outcome.recognition);
  advanceRecognition(next, { years });
  payPatrons(next, { years });
  // Countries split into civil war; the civil wars go on: legitimacy, defections, recognition, volunteers, and their end (engine/civilWar.ts).
  if (regions && neighbors) {
    const before = new Set(next.wars.map((w) => w.id));
    for (const s of splits) {
      if (startCivilWar(next, s, { turn: state.turn, to, map: regions, neighbors }, applied)) continue;
      // Nothing to split: a coup abroad simply failed, and the player's government fell as the game master wrote it.
      for (const e of abroad) if (e.kind === "coup" && e.country === s.country && e.split) e.split = false;
      if (s === fallSplit && outcome.overthrow) applyOverthrow(next, outcome.overthrow, { turn: state.turn, to }, applied);
    }
    // Each movement that rose is tied to its war; one with too little land to split falls back to its demands.
    linkMovementWars(next);
    // A war history pauses in the turn it began (a long step: South Ossetia's rising of 12 May 1992 and the Sochi ceasefire
    // of 24 June in one quarter) has its ceasefire now, not lost to the next turn; the wars before it had theirs above.
    historyTruces(next, scenarioOf(state), days, applied, (w) => !before.has(w.id));
    advanceCivilWars(state, next, { turn: state.turn, to, years, map: regions, neighbors }, applied);
  }

  // Economies move after the borders do, so production follows who holds the land.
  if (regions) next = seedEconomies(next, regions);
  const sanctionCut = regions ? sanctionCuts(next, regions) : new Map<string, number>();
  // Where the map's whole index is known, the waters a country's ports open on decide its sea trade (engine/seaTrade.ts).
  const sea = regions && neighbors ? mapIndexOf(regions) : undefined;
  const trade = sea?.sea ? seaOpenings(next, sea) : undefined;
  const seaRead = regions ? seaCutsOf(next, regions, neighbors, trade) : new Map<string, SeaCut>();
  const seaCut = new Map([...seaRead].map(([tag, c]) => [tag, c.cut] as const));
  // A fleet that commands a neutral's waters rations it further over the turn, and lets it go where it no longer does.
  if (trade) {
    const rationed = rationNeutrals(next.rationed, seaRead, years * 12);
    if (rationed) next.rationed = rationed;
    else delete next.rationed;
  }
  // A currency zone's turn before the books: members that leave, and those the core's freed prices leave with held prices
  // follow it or defend their market (engine/zones.ts).
  const zones = zoneTurn(state, next, new Set(outcome.economy.filter((c) => c.currency === "own").map((c) => c.country)), years, to);
  // How planned each economy is, and the plan each government freed this turn: a planned economy prints its deficit into a
  // money overhang, and freed prices let it out in a jump (economy.ts PRINT_PULL, MONEY_KEPT).
  const planned = new Map(Object.keys(next.countries).filter((t) => next.countries[t].economy).map((t) => [t, plannedness(next, t)] as const));
  // Freed this turn: for the player, as far as the economic law moved away from the plan, or the player's union began its
  // economic reform ("free prices"); for every other government, as far as its market course or its union's reform lowered
  // its plan (engine/plan.ts freeMarket, castUnions) – not a republic that only now takes its union's plan, whose prices
  // were the union's (the PM's answer of 19 November: prices freed for all governments).
  const reformBegan = Boolean(next.unions?.some((u) => u.union === state.player && u.reform && !state.unions?.find((w) => w.union === u.union)?.reform));
  const freed = freedShare(state, lawsKnown ? next.politics?.laws?.economy : undefined, reformBegan);
  // How far each plan fell, whatever the account of it – for the player too, the game master's first account of its laws:
  // a market to borrow in at home is missing all the same (economy.ts Economy.unbanked).
  const freedAll = new Map<string, number>(freed > 0 ? [[state.player, freed]] : []);
  const dropped = new Map<string, number>();
  const restored = new Map<string, number>();
  for (const [t, now] of planned) {
    const was = state.countries[t];
    if (!was?.economy || was.dormant) continue;
    const drop = Math.round((plannedness(state, t) - now) * 100) / 100;
    if (drop < 0) restored.set(t, -drop);
    if (drop <= 0) continue;
    dropped.set(t, drop);
    if (t !== state.player) freedAll.set(t, drop);
  }
  // A union's economic reform begun this turn, the player's or a centre's abroad, revises prices the state still sets: its
  // jump is not remembered, every other freeing's is (economy.ts JUMP_MEMORY). The player's law with it is the same act.
  const unionReform = new Set([...freedAll.keys()].filter((t) => next.unions?.some((u) => u.union === t && u.reform && !state.unions?.find((w) => w.union === t)?.reform)));
  // Administrative rises of prices a government ordered this turn (engine/policies.ts): its books read them once.
  const raised = new Map<string, number>();
  for (const [t, c] of Object.entries(next.countries)) {
    if (c.economy?.raise === undefined) continue;
    if (c.economy.raise > 0) raised.set(t, c.economy.raise);
    delete c.economy.raise;
  }
  // The core nation's terms hold the centre's taxes before its books are kept (economy.ts dealCeiling).
  const dealTake = dealCeiling(next, next.player);
  // Each warring country's will to fight: how far its people pay their taxes and lend to its war (economy.ts compliance).
  const wills = new Map<string, number>();
  const warring = new Set(next.wars.filter((w) => !w.truce).flatMap((w) => [...w.attackers, ...w.defenders]));
  if (warring.size) {
    const reading = readState(next, regions);
    for (const t of warring) if (next.countries[t]?.economy) wills.set(t, willToFight(next, t, regions, reading));
  }
  // The countries that were no more when the turn began keep their books closed through it, and those with land again are
  // then given new ones (economy.ts advanceEconomies, foundBooks): run once more on no output, the old ones would default on
  // what the country owes. The rebels of a civil war begun this turn have theirs already (civilWar.ts startCivilWar).
  const gone = goneCountries(state);
  for (const c of next.civilWars ?? []) if (!state.civilWars?.some((x) => x.war === c.war)) gone.delete(c.rebels);
  // Each country's plants, read once a turn for what its war's arms money can buy (economy.ts) and what it builds (arsenal.ts).
  let plants: ReturnType<typeof plantsOf> | undefined;
  const economies = advanceEconomies(next, outcome.economy, years, regions, regions ? mergeCuts(sanctionCut, seaCut) : new Map(), regions ? sanctionExportCuts(next, regions) : new Map(), neighbors, {
    planned,
    ...(freedAll.size ? { freed: freedAll } : {}),
    ...(dropped.size ? { dropped } : {}),
    ...(widen > 1 ? { widen: new Map([[state.player, widen]]) } : {}),
    ...(zones.members.length ? { zones: zones.members } : {}),
    ...(zones.outflow.size ? { outflow: zones.outflow } : {}),
    ...(restored.size ? { restored } : {}),
    ...(raised.size ? { raised } : {}),
    ...(unionReform.size ? { unionReform } : {}),
  }, { gone, ...(dealTake !== undefined ? { revenueCap: new Map([[next.player, dealTake]]) } : {}), ...(wills.size ? { will: wills } : {}), ...(regions ? { arms: (t: string) => (plants ??= plantsOf(next, regions))(t)?.cap ?? null } : {}) }, regions ? { cutBefore: mergeCuts(sanctionCuts(state, regions), new Map([...seaCutsOf(state, regions, neighbors, sea?.sea ? seaOpenings(state, sea) : undefined)].map(([tag, c]) => [tag, c.cut] as const))) } : {});
  // GDP and taxes follow land and people gained or lost (economy.ts), a colony's at a colony's rates.
  const exiles = new Set(Object.keys(next.countries).filter((t) => t !== state.player && (state.countries[t]?.exile || next.countries[t].exile)));
  if (regions && grown) followLand(grown, next.regions, regions, state.scenarioId, economies, (tag) => Boolean(state.countries[tag]?.economy), { before: budgetColonies(state, regions), after: budgetColonies(next, regions) }, exiles);
  // Deals in force pay out and deliver over the turn, as far as blockade, sanctions and the player's own stores let them: what
  // blockade and raiders cut of a country's sea trade is the war at sea's cut, or the game master's cut of a country at war beyond its sanctions.
  let armsShipped: ReturnType<typeof settleDeals> = [];
  // Debts past their day are collected with no contract in force too.
  if (next.deals?.length || Object.values(economies).some((e) => e.arrears)) {
    const blockade = new Map<string, number>();
    for (const [tag, e] of Object.entries(economies)) {
      const fights = next.wars.some((w) => !w.truce && (w.attackers.includes(tag) || w.defenders.includes(tag)));
      const cut = Math.max(seaCut.get(tag) ?? 0, fights ? e.tradeCut - (sanctionCut.get(tag) ?? 0) : 0);
      if (cut >= 0.01) blockade.set(tag, cut);
    }
    const byLand = neighbors ? landNeighbours(next, neighbors, next.player) : new Set<string>();
    const overland = (a: string, b: string) => (a === next.player ? byLand.has(b) : b === next.player && byLand.has(a));
    armsShipped = settleDeals(next, economies, years, regions, { blockade, overland, applied, seed: state.seed ?? state.id, turn: state.turn, to, days, ended: endedUnions, room: (a, b) => treatyRoom(next, a, b, regions) });
  }
  // The soldiers each economy's answer called up (+) or sent home (−): a cut is read against the war's own losses below.
  const drafted = new Map(Object.entries(economies).map(([tag, e]) => [tag, e.troops - (next.countries[tag].economy?.troops ?? e.troops)] as const));
  for (const [tag, economy] of Object.entries(economies)) next.countries[tag].economy = economy;
  // A freeing of prices that let an overhang out burns savings: a one-off push of the player's unrest, and abroad of the
  // government's support and, by half, its stability – bounded (economy.ts jumpUnrest).
  for (const [tag, economy] of Object.entries(economies)) {
    const push = jumpUnrest(economy.jump);
    if (!push) continue;
    if (tag === next.player) {
      if (next.politics) next.politics = { ...next.politics, unrest: Math.min(100, Math.round((next.politics.unrest + push) * 10) / 10) };
      continue;
    }
    const d = next.countries[tag].domestic;
    if (d) next.countries[tag].domestic = { ...d, support: Math.max(0, Math.round(d.support - push)), stability: Math.max(0, Math.round(d.stability - push / 2)) };
  }
  // A country back from nothing starts new books, in the money its land comes from (economy.ts foundBooks).
  if (regions) foundBooks(state, next, regions, gone, budgetColonies(state, regions));
  // Republics that took a union's land wake with its economy, and an ended union's debt and gold go to its heirs by the
  // output their land brought them (engine/union.ts).
  wakeRepublics(state, next);
  for (const { union, took } of ended) inheritUnionMoney(next, union, took);
  // An ended union's heirs keep its money: a currency zone, the successor its core; with no successor the money divides them
  // at once (engine/zones.ts).
  for (const { union, successor } of ended) foundZone(state, next, union, successor, to);
  // The core nation's terms keep its taxes its own: the centre's revenue stays within the share of output it kept (engine/republics.ts).
  holdDealRevenue(next);
  // People who react: men called up to a war they no longer believe in stay away, some fleeing abroad, and the army is short of them;
  // unrest past hope and a deep slump send people abroad to a richer open country, as far as the exit law and the era let them (engine/exodus.ts).
  if (regions) {
    evadeDraft(next, drafted, { map: regions, neighbors }, applied);
    emigrate(next, { years, map: regions, neighbors }, applied);
  }
  // A nuclear strike the orders gave, carried out by the engine alone, and the answer the dice cast (engine/atom.ts).
  applyStrikes(state, next, outcome.atom, applied, { to, map: regions });
  applyAtomWords(next, outcome.atom);
  // The computer governments' ladders as cast: the rungs climbed, the strikes their doctrines decided and the answers in kind (engine/nuclear.ts).
  applyLadder(state, next, ladder, applied, { to, map: regions });
  applyNuclearRestraint(state, next, applied, { to, index: regions ? { regions, ...(neighbors ? { neighbors } : {}) } : null });
  // The plants the orders began, then every country's electricity: the war's toll, demand, plants built and planned, the shortage (engine/energy.ts).
  if (outcome.energy) beginPlants(next, outcome.energy.build, "order", applied, to);
  advanceEnergy(state, next, years, applied, to, { map: regions, accounts: regions ? nationalAccounts(next, regions) : null });
  // The split of the research money a directive shifted; weapons are then built at the level research had reached, retired and lost.
  applyResearchWords(next, outcome.arms.research, applied);
  applyEffort(next, outcome.arms.effort, applied);
  // Something the government ordered invented that is on no list: made where its laboratories were ready, and lucky (engine/technology.ts).
  applyInvention(next, outcome.arms.invention, applied);
  // What the player's orders told industry to build is served first from the arms money (engine/arsenal.ts).
  placeOrders(state, next, outcome.arms.orders ?? [], from);
  applySpaceWords(next, outcome.space, applied, to);
  // Arms given in kind come out of the giver's stores; arms bought by contract are newly made for the buyer, as many as it
  // paid for: what blockade and sanctions let through (engine/deals.ts settleDeals).
  // Arms given to a country at war reach it over a land border with the giver or a country at peace with it, else as far as the blockade
  // lets them through its ports (engine/arsenal.ts routeShare).
  const aidArms = sendAid(next, years);
  const routed = (d: Delivery): Delivery => ({ ...d, money: d.money * routeShare(next, d.from, d.to, seaCut.get(d.to) ?? 0, neighbors, regions) });
  const deliveries = [
    ...outcome.funds.filter((f) => f.kind === "arms").map((f) => routed({ from: f.from, to: f.to, money: f.amount, fromStock: Boolean(state.countries[f.from]) })),
    // Aid to countries at war: its money moves now, its arms come from the givers' stores (engine/aid.ts).
    ...aidArms.map(routed),
    ...armsShipped.map((d) => ({ ...d, fromStock: false })),
  ];
  const armsLost = new Map<string, Partial<Record<WeaponKind, number>>>();
  // What each country's own plants can make, its home incomes read once, when the arsenals first ask (engine/plants.ts).
  advanceArsenals(next, state, outcome.arms, years, regions, applied, deliveries, armsLost, exchange, regions ? (s, tag, money) => (plants ??= plantsOf(s, regions))(tag, money) : undefined);
  // Each army's command and doctrine: peace, war, a reform the player ordered (engine/command.ts).
  advanceCommand(next, { years, to, map: regions, orders });
  // Each war's record of what it cost: the answer's dead and wounded within what the fighting allows, else the engine's; the weapons lost split between a country's wars.
  // The killed, the taken prisoner and the badly wounded then leave the armies (engine/army.ts).
  // A government the engine plays calls up recruits in their place while it has people left to call up and rifles to arm
  // them (engine/arsenal.ts armsRoom). A holder that owns no land – a rising, the army of a government not yet a state
  // (the Chinese Communists in 1939) – calls up from the people of the land it holds, at the share captured land gives,
  // as the economy's accounts count it (engine/economy.ts nationalAccounts).
  const owners = landOwners(next.regions);
  const callable = (tag: string) => {
    if (!regions) return 0;
    const people = owners.has(tag) ? peopleOf(next, regions, tag) : Object.entries(next.regions).reduce((n, [id, r]) => (r.controller === tag ? n + peopleIn(r, regions[id]) : n), 0) * BEHIND_CALL_UP;
    return Math.max(0, Math.min(people * mobiliseNorm(next.scenarioId) - (next.countries[tag]?.economy?.troops ?? 0), armsRoom(next, tag)));
  };
  takeWarLosses(next, recordWarLosses(next, state, outcome.warLosses ?? [], years, armsLost, exchange, costs), drafted, callable);
  // The prisoners the period's fighting took go to their captors; then the prisoners' turn – deaths in captivity, the camps the world learns
  // of, the orders on their treatment and exchanges, the computer governments' exchanges, the men a peace freed going home – and the honours
  // the orders gave the war's dead (engine/captivity.ts).
  captivesOfPeriod(next, state, costs.values(), from);
  advanceCaptivity(next, outcome.prisoners, { turn: state.turn, to, years, map: regions }, applied);
  honourFallen(next, outcome.honours, to, applied);
  // The soldiers a tactical strike killed and wounded where it fell (engine/nuclear.ts).
  applyNuclearFront(next, ladder);
  // The formations keep their sectors and guns, the lines that stood dig in, and the player's formations' turns are told (engine/formations.ts).
  const sectors = settleUnits(state, next, outcome.plan, exchange, whole, years);
  // Research runs on the period's budget (engine/research.ts).
  advanceResearch(next, years, applied, to);
  // So does the space race, every programme with it; launch sites follow their provinces (engine/space.ts).
  advanceSpace(state, next, years, applied, to);
  // The Games as they were cast, their prestige, ties and costs, then what the orders said for the Games to come (engine/sport.ts).
  applySport(state, next, sport, outcome.sport, applied);
  // And the atom: every programme's stages, tests and stockpiles (engine/atom.ts); the player's at the pace its strategic research buys.
  advanceAtom(state, next, years, applied, to, playerAtomRate(state));
  // Joint actions with allies: offensives fought, notes answered, research and programmes pooled, projects paid for and built,
  // what other governments began and offer the player, sanctions allies join (engine/joint.ts).
  advanceJoint(state, next, joint, { turn: state.turn, to, years, map: regions, plan: outcome.plan, exchange }, applied);
  // Technology, once every laboratory has done its period's work: the world's knowledge moves, the player's
  // breakthroughs are made by readiness and chance, and the world's firsts with them (engine/technology.ts).
  advanceTechnology(next, years, applied, to);
  // Intelligence under fog of war: networks built, worn and caught; each country's figures reported with their sources,
  // planted ones believed until a second source or a check exposes them (engine/intel.ts).
  advanceIntel(next, state, castIntelOrders(state, orders), years, applied, to);
  // Politics abroad follow the economies and the war; then the dice land.
  const regimes = new Map(outcome.newCountries.flatMap((c) => (c.regime ? [[c.tag, c.regime] as const] : [])));
  applyAbroad(next, abroad, { to, days, years, named, replaced, map: regions, neighbors, regimes }, applied);
  // Occupied land resists, partisans take their toll, war-weariness holds support down, and a side whose will has broken seeks terms (engine/warMeans.ts).
  floors.war = applyWarMeans(state, next, { to, years, map: regions, neighbors });
  // The people the war took and the births it cost, refugees by age and sex, the sectors programmes moved (engine/society.ts).
  const vitals = regions ? advanceSociety(state, next, years, regions, applied) : undefined;
  // Light and heavy industry, the classes' moods and the society tab's record of the turn (engine/societyRecord.ts).
  floors.classes = advancePeople(state, next, { years, to, map: regions, neighbors, applied, vitals });
  // The strain of a long mobilisation: the floor it puts under unrest, the families' protest, and the months under arms kept (engine/mobilisation.ts).
  const people = regions ? peopleByCountry(next, regions) : null;
  const strain = people ? (strainOf(next, next.player, people.get(next.player) ?? 0)?.strain ?? 0) : 0;
  if (people) {
    floors.strain = applyStrain(next, { turn: state.turn, to, days, regime: regimeNow(next), people: people.get(next.player) ?? 0, map: regions, rise: !shortTurn(years) || roll(state.seed ?? state.id, state.turn, "families:rise") < weekShare(years) }, applied);
    trackMobilisation(next, years, people);
  }
  // Unrest no lower than the highest of the floors – hardship, war-weariness, the classes, the strain – in one step once every move of the turn has
  // landed, and the pillars moved no more than MAX_TURN_SWING in all, the game master's moves and the engine's together (engine/floors.ts).
  // Honours paid to the fallen ease the floors the war puts under unrest for some months (engine/captivity.ts).
  const eased = 1 - rallyNow(next, to);
  floors.war *= eased;
  floors.strain *= eased;
  holdUnrest(next, floors);
  capSwing(state, next, state.politics ? loyaltyOf(state.politics) : undefined);
  // The parties live and die: the outlawed are worn down, the divided split, the small merge, a camp no one speaks for gives rise to a new one (engine/partyLife.ts);
  // the orders the repressions carried out as cases struck there, and the interior minister's watch adds to the blows.
  const cases = { orders: repressions.cases.flatMap((c) => (c.n ? [c.n] : [])), parties: repressions.cases.flatMap((c) => (c.target.kind === "party" && c.target.ref ? [c.target.ref] : [])) };
  advanceParties(state, next, { turn: state.turn, to, years, orders, verdicts, strain, cases, watched: watchedParties(routine) }, applied);
  // A crowd against a government that rules no land any more goes home: conquered, annexed, gone or in exile (engine/unrest.ts).
  endOrphanedProtests(next, applied);
  // The delegation's line at the world body holds from this turn: the votes on this turn's aggressions are cast by it (engine/envoys.ts).
  applyDelegation(next, outcome.delegation ?? []);
  // Courses and plans follow: what the turn taught each government, new governments' courses, new plans.
  // When each leader took office, as the engine sees the change: a party regime's market road opens under a new one
  // (engine/policies.ts marketRoadOpen).
  for (const [t, c] of Object.entries(next.countries)) {
    const was = state.countries[t]?.leader;
    if (was && c.leader && c.leader !== was) next.countries[t] = { ...c, leaderSince: to };
  }
  advanceIntentions(state, next, { turn: state.turn, from, to, years, regions, neighbors, events: outcome.events, incidents }, applied);
  // Relations once the turn's wars are begun and ended: a war closes the embassies, a peace brings the ambassadors back in a year, orders recall, break or restore (engine/envoys.ts).
  applyEnvoys(state, next, outcome.envoys ?? [], to, applied, days);
  // Garrisons once wars and relations are set: withdrawn by the story, their day come, their host broken with, their war over (engine/garrisons.ts).
  moveGarrisons(state, next, { to, turn: state.turn }, applied, outcome.garrisons ?? []);
  const before = state.countries[state.player]?.economy;
  const after = next.countries[state.player]?.economy;
  const borders = bordersBefore(state.regions, next.regions);

  // What the turn's orders were kept from stays with them: the history a minister reads leaves those out (engine/orderMeta.ts).
  const marks = marksOfTurn(state, orders);
  // Who the turn took, killed, drove abroad or removed, by the engine's cases and by the story's word: kept out of play from now on (engine/fates.ts).
  recordFates(state, next, applied, outcome.fates ?? [], orders, { turn: state.turn, to });
  markTold(next, learned, state.turn);
  // The government learns a cause by an inquiry it ordered, or from a minister who tells it out of his own danger or the ruler's;
  // a minister who holds a secret reports this turn, never quietly (engine/secrets.ts).
  // The tells are cast first: the one an inquiry accuses defends himself with the cause the inquiry is about to find.
  const tells = castTells(next, { cast: repressions, applied, turn: state.turn, speaks: (m) => ministryOpen(next, m) && hearsMinister(next, m) });
  markTold(next, [...repressions.inquiries.map((q) => q.name), ...tells.filter((t) => t.tell.role !== "target").map((t) => t.tell.about)], state.turn);
  // A minister who saw a case coming has said so; an inquiry into a case open has found it (engine/files.ts).
  markFiles(next, { seen: tells.flatMap((t) => (t.tell.parts.matter === "file" && t.tell.ref ? [t.tell.ref] : [])), told: repressions.inquiries.map((q) => q.name) }, state.turn);
  const reported = withTells(briefs, tells);
  // The union the player governed came apart this turn: its government ended with it, and the game goes on in the successor – also when
  // the story brought the government down in the same turn, as the Soviet Union ended with Gorbachev's resignation (engine/union.ts).
  if (playerSuccessor && next.player === state.player) endPlayerUnion(state, next, playerSuccessor, { turn: state.turn, to }, applied);
  // A minister the period took, drove out or buried is not shown doing his ministry's routine in it.
  const told = routine.filter((r) => !(next.fates ?? []).some((f) => f.turn === state.turn && f.fate !== "dismissed" && samePerson(f.name, r.act.by)));
  const entry: ChronicleEntry = {
    turn: state.turn,
    from,
    to,
    ...(showsHour(state) || end.hour ? { hours: [state.hour ?? 0, end.hour] as [number, number] } : {}),
    orders,
    ...(marks ? { orderMeta: marks } : {}),
    ...(verdicts.length ? { verdicts } : {}),
    headline: outcome.headline,
    narrative: outcome.narrative,
    events: outcome.events,
    // The newspaper, when the master wrote one (engine/paper.ts).
    ...(outcome.paper?.articles.length || outcome.paper?.secret ? { paper: outcome.paper } : {}),
    applied,
    ...(before && after
      ? { economy: { before: { ...snapshot(before), ...(regions ? { people: Math.round(peopleBefore) } : {}) }, after: { ...snapshot(after), ...(regions ? { people: Math.round(peopleOf(next, regions, state.player)) } : {}) } } }
      : {}),
    ...(held.length ? { summits: held } : {}),
    ...(reported.length ? { briefs: reported } : {}),
    ...(told.length ? { routine: told.map((r) => r.act) } : {}),
    ...(Object.keys(borders).length ? { borders } : {}),
    ...(sectors.length ? { sectors } : {}),
  };
  // The turn's major events join the world's memory, kept after the chronicle the game master reads moves on (engine/annals.ts).
  recordAnnals(state, next, applied, from);
  // A heavy war a peace ended leaves its mark on a generation: losses weigh more there, and land lost is wanted back (engine/generations.ts).
  recordGenerations(state, next, applied, regions, to);
  next.chronicle.push(entry);
  next.date = to;
  if (end.hour) next.hour = end.hour;
  else delete next.hour;
  // A turn shorter than a day that ended at midnight leaves the new day to the next turn (calendar.ts eventDays); written only
  // then, so a game of days and longer keeps its state as it was.
  if (leavesDayOpen(state.date, state.hour ?? 0, state.step)) next.dayOpen = true;
  else delete next.dayOpen;
  next.turn = state.turn + 1;
  next.draft = [];
  // A standing order whose date has come lapses, into this turn's record.
  lapseOrders(next, applied);
  next.updatedAt = now.toISOString();
  // What the period's fighting cost, told in the report as the government knows it now – the figures the army tab shows (engine/warLosses.ts).
  applied.push(...reportLosses(next, state.turn, { wars: state.wars, costs }));
  // A treaty of non-aggression does not outlive a war between its own (engine/relations.ts).
  endPactsAtWar(state, next, applied);
  // Nor an armistice a war between its two sides again, or the last of its land held across it (engine/foreign.ts).
  endArmisticesAtWar(next);
  // What each country is after for decades, measured against the world the turn left, and what its government did for it (engine/strategy.ts).
  advanceStrategies(state, next, regions, applied, years);
  // The levers as the turn left them: what the government changes by hand before the next is its own (engine/ministers.ts).
  keepLevers(next, state, routine);
  // Every leader line that changed is read again into people, with the sex the game master gave a new leader.
  syncRulers(next, new Map(outcome.leaders.flatMap((l) => (l.gender ? [[l.country, l.gender] as const] : []))));
  return next;
}

/** Regions a country owns; zero means it has fallen (it can still play on, in exile). */
export function ownedRegions(state: GameState, country: string): number {
  let n = 0;
  for (const region of Object.values(state.regions)) if (region.owner === country) n += 1;
  return n;
}
