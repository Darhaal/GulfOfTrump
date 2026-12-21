import type { AdvisorId } from "./advisors";
import { subDay, turnDays, yearOf } from "./calendar";
import { causeEn, causeFor } from "./causes";
import { filesDue, fileFinding } from "./files";
import { purgeCommand } from "./command";
import { byYear } from "./doctrine";
import { roll } from "./dice";
import { money, STEP_YEARS } from "./economy";
import { monthsAtLeast, turnFloor } from "./turnTime";
import { fallFrom } from "./fate";
import { castApprovals, wordChance } from "./figures";
import { officialAt } from "./government";
import { cabinetPlots, type Faction, factionOf, factionsOf, rivalsOf, standing, temperOf, withFavour } from "./intrigue";
import { countsFor } from "./occupation";
import { policeState } from "./partyLife";
import { findKnown, leaderOf, likelySame, nameTokens, samePerson } from "./people";
import { loyaltyOf, normalise } from "./politics";
import { peopleIn, peopleOf } from "./population";
import { formatPopulation } from "./provinces";
import { addTension, allied, remember } from "./relations";
import { isOpposition, movementParty, regimeNow } from "./role";
import { MODERN } from "./scenarios/coldwar";
import { HISTORIC_CRIMES, historicCrime, type HistoricCrime } from "./scenarios/crimes";
import { en } from "./text";
import { ownProtests } from "./unrest";
import { placesNamed, whereabouts } from "./whereabouts";
import type {
  AppliedChange,
  CaseOrigin,
  CaseTarget,
  Cause,
  Crackdown,
  CrimeKind,
  FateKind,
  GameState,
  Localized,
  MapRegion,
  MassCrime,
  Official,
  OfficialPost,
  OrderVerdict,
  Pillar,
  Protest,
  RegimeKind,
  RepressionCase,
  RepressionDemand,
  RepressionMeasure,
  Repressions,
  ScenarioId,
  Verdict,
} from "./types";
import { clamp, round1, round2, round3 } from "./num";

/**
 * Repressions and mass crimes, carried out by the engine. The game master
 * will not write an execution or a purge, so the engine decides them, records
 * them and writes the fixed, dry line the story is told around; whatever the
 * model writes, the line and its result stand.
 *
 * 1. A case against a named person – arrest, a show trial, exile,
 *    execution or a killing outside the law – ordered by the player (an order
 *    naming a minister, a deputy, a party's or a protest's leader or a
 *    general; the cards' buttons write such orders), or by the leader the
 *    player serves (a demand on the player, a minister of the security
 *    services, who obeys or refuses). Anyone else can be named too: the
 *    leader of a republic inside the state or of a rising against it, by
 *    surname, and any person by their full name (a "figure"). The security
 *    service carries it out: its chief's competence and loyalty and the
 *    police state decide; the target may be warned and flee abroad; the one
 *    told to do it may refuse; where the courts are free they stop it –
 *    less under a state of emergency, not at all under martial law, and
 *    never a killing, which asks no court. A republic's leader has a guard
 *    of their own, the stronger the less the army will move for the state;
 *    so is a minister or a deputy with a following of his own or the
 *    leader's favour, and the more the better guarded the target, the more
 *    the loyalty of the force told to take them decides – the army's, where
 *    the service is the target's own (Beria, 1953); an attempt on a life
 *    that fails is known. A special operation against
 *    a named person – to seize, carry off or kill them – is decided the
 *    same way, once, as it starts or its terms change, and ends with what
 *    came of it.
 * 2. Its effects both ways: the person leaves the post, the party or the
 *    crowd, and a movement without its leader falters; but a martyr feeds the
 *    cause, the elites fear and plot, the world reacts by its era's norms, and
 *    the security organs' power grows – and with it the danger their chief
 *    becomes, to the leader and to himself. A later government may
 *    rehabilitate the victims.
 * 3. Mass repressions and crimes – a people deported, a purge, mass
 *    killings, a famine made by policy – go down the chain of command and can
 *    be refused there; carried out, each is a recorded crime with its toll on
 *    the people of the provinces it fell on, and its price: unrest, lost
 *    legitimacy, the pillars shaken, the army split, resistance, outrage and
 *    sanctions abroad, a tribunal after a fall or (since 1993) an indictment.
 *    A revolt's base can be broken by it for a while; it never pays.
 * 4. In the historical mode history's own (scenarios/crimes.ts) come on their
 *    dates, which the player who rules may stop or make harsher.
 * 5. A crowd in the street – an order to break a protest up, to arrest its
 *    people, to send the army against it or to open fire on it. The force
 *    told to do it may refuse, the more the less loyal it is, the graver the
 *    order, the larger the crowd and the more the country is with it; an army
 *    that will not shoot may split, part of it going over. Carried out, the
 *    crowd is broken as far as the measure reaches, with its dead, wounded
 *    and detained, and the price follows: a shooting is a recorded crime.
 *
 * Everything is pure and cast from the game's seed and the turn: the prompt
 * and the turn applied read the same dice.
 */

// ——— The numbers ———

/** How likely each measure is to be carried out by a service of middling competence and loyalty, before the target's protection. */
export const MEASURE_BASE: Record<RepressionMeasure, number> = { arrest: 0.85, trial: 0.8, exile: 0.88, execution: 0.8, kill: 0.62 };
/** Each point of the executor's competence (1–5) above three, and of his standing with the leader. */
export const COMPETENCE_STEP = 0.06;
export const STANDING_STEP = 0.04;
/** How far each kind of target is guarded: a general by his troops, a minister by his office, a leader underground by the organisation. */
const PROTECTION: Record<CaseTarget, number> = { official: 0.06, deputy: 0.03, party: 0.08, protest: 0.06, general: 0.12, figure: 0.1 };
/** A republic's or a rising's leader is guarded by their own people; and by up to as much again where the army will not move for the state against them. */
export const OWN_GUARD = 0.2;
const ARMY_ASIDE = 0.2;
/** What the courts keep of their say under a state of emergency; under martial law, nothing. */
const EMERGENCY_COURTS = 0.5;
/** A refusal by the one told to do it, by his temper towards the leader; more when the target is of his own faction. */
export const REFUSAL: Record<"loyal" | "restive" | "disloyal", number> = { loyal: 0.03, restive: 0.12, disloyal: 0.35 };
export const SAME_FACTION_REFUSAL = 0.3;
/** How likely a victim becomes a martyr of the cause, by the measure, before their fame and the press. */
export const MARTYR: Record<RepressionMeasure, number> = { arrest: 0.15, exile: 0.1, trial: 0.3, execution: 0.5, kill: 0.6 };
/** What a movement loses with its leader: an underground's strength or a crowd's organisation, by the measure. */
const BEHEAD: Record<RepressionMeasure, number> = { arrest: 0.3, exile: 0.25, trial: 0.35, execution: 0.45, kill: 0.45 };
/** The elites' and the army's fright at a case against one of their own. */
const FRIGHT: Record<RepressionMeasure, number> = { arrest: 3, exile: 2, trial: 5, execution: 8, kill: 6 };
/** What a case and a campaign add to the security organs' power, 0–100. */
const CASE_POWER: Record<RepressionMeasure, number> = { arrest: 2, exile: 2, trial: 4, execution: 6, kill: 5 };
const CRIME_POWER: Record<CrimeKind, number> = { deportation: 6, purge: 12, massacre: 8, famine: 3 };
/** The power fades by this share a year when the organs are given nothing to do. */
const POWER_FADE = 0.15;
/** From this power the security chief is dangerous: ambitious, shielding his own plots; past it the leader may turn on him. */
export const DANGEROUS_POWER = 60;
/** What a mass crime costs at home: unrest, the ruling party's support (legitimacy), the elites' and the army's loyalty. */
const UNREST: Record<CrimeKind, number> = { deportation: 4, purge: 3, massacre: 5, famine: 6 };
const LEGITIMACY: Record<CrimeKind, number> = { deportation: 2, purge: 1.5, massacre: 3, famine: 4 };
const ELITES: Record<CrimeKind, number> = { deportation: 3, purge: 8, massacre: 4, famine: 3 };
const ARMY: Record<CrimeKind, number> = { deportation: 3, purge: 0, massacre: 8, famine: 2 };
/** Below this loyalty an army ordered to such work splits: units refuse and men desert. */
const SPLIT_ARMY = 40;
/**
 * How each kind of government pays at home for a crime, against the costs by kind above, at a crime's size: in a
 * democracy the people, the elites and the army turn hard and a plot rises that can bring the government down; a
 * limited one in between; under a police state fear keeps the people's support, while the elites and the officers it
 * purges and the army it uses lose faith the faster the larger the toll (`grows`, past 100,000 dead).
 */
const CRIME_HOME: Record<RegimeKind, { people: number; elites: number; army: number; plot: number; grows: number }> = {
  democracy: { people: 2, elites: 2.5, army: 1.5, plot: 25, grows: 0 },
  limited: { people: 1.2, elites: 1.5, army: 1.2, plot: 10, grows: 0.3 },
  party: { people: 0.35, elites: 1, army: 1, plot: 0, grows: 0.6 },
  autocracy: { people: 0.35, elites: 1, army: 1, plot: 0, grows: 0.6 },
  military: { people: 0.5, elites: 1, army: 0.8, plot: 0, grows: 0.5 },
};
/** The plot a mass crime raises in a free country: the officials and generals who will not answer for it. */
export const MASS_CRIME_PLOT = "mass-crime";
/** The share of GDP a person a crime takes from work takes with them, against their share of the people, as a soldier called up (engine/economy.ts draftOutput); the camps' prisoners count half, the deported a third. */
const LOST_OUTPUT = 0.4;
/** How firmly each era judged a government's crimes against its own people. */
const CONSCIENCE: Record<ScenarioId, number> = { "1914": 0.4, "1933": 0.55, "1939": 0.6, "1950": 0.9, "1957": 0.9, "1964": 1, "1973": 1, "1979": 1.05, "1991": 1.1, "1999": 1.2, "2014": 1.2, "2022": 1.2 };
/** How much each kind of government cares when nothing else is at stake. */
const REGARD: Record<RegimeKind, number> = { democracy: 1, limited: 0.6, party: 0.2, autocracy: 0.2, military: 0.15 };
/** International tribunals: the Yugoslavia tribunal from this day, then the Rwanda tribunal and the International Criminal Court. */
export const TRIBUNALS_FROM = "1993-05-25";
/** A leader's demand on a security minister, a year, by the kind of rule (before the police state's weight). */
const DEMAND_YEAR: Partial<Record<RegimeKind, number>> = { party: 0.5, autocracy: 0.5, military: 0.35 };
/** The price of refusing the leader: influence lost, and the chance (by the kind of rule) to be the next one taken. */
export const REFUSE_INFLUENCE = 15;
export const IGNORE_INFLUENCE = 8;
export const OBEY_INFLUENCE = 6;
const REFUSE_ARREST: Partial<Record<RegimeKind, number>> = { party: 0.12, autocracy: 0.15, military: 0.1 };
/** A thaw: a new leader rehabilitates the predecessor's victims, a year. */
const THAW_YEAR = 0.35;
const MAX_CASES = 60;
const MAX_CRIMES = 40;

const DAY = 86_400_000;
const days = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / DAY;
const nextDay = (d: string) => new Date(Date.parse(d) + DAY).toISOString().slice(0, 10);
/** A yearly chance over a period of this many years. */
const overYears = (yearly: number, years: number) => 1 - (1 - clamp(yearly, 0, 0.99)) ** years;
const game = (s: Pick<GameState, "seed" | "id">) => s.seed ?? s.id;
const dice = (s: GameState, key: string) => roll(game(s), s.turn, `repress:${key}`);
const people = (n: number) => `${formatPopulation(n).replace("k", " thousand").replace("M", " million")}`;

const FREE: RegimeKind[] = ["democracy", "limited"];

// ——— Who can be repressed, and how an order names them ———

/** Someone the state can repress: the post, deputy, party, protest or formation they belong to; or anyone the order names (a figure). */
export interface Target {
  kind: CaseTarget;
  name: string;
  /** What they are: a post's title, a party's or a protest's name, a formation; the republic or the rising a figure leads. */
  title?: string;
  /** The post, the deputy's id, the party's id, the protest's id, the formation's name; for a figure the country they lead inside the state, or "". */
  ref: string;
}

/** A name that reads as a person's: two to four words, each capitalised ("Students of Kyiv" is not one). */
const personLike = (name: string) => {
  const words = name.trim().split(/\s+/);
  return words.length >= 2 && words.length <= 4 && words.every((w) => /^[\p{Lu}][\p{L}'’.-]*$/u.test(w));
};

/** Everyone the player's government can repress by name: not the leader, not the player's own person. */
export function targetsOf(state: GameState): Target[] {
  const leader = leaderOf(state, state.player)?.name ?? state.countries[state.player]?.leader;
  const self = state.role && state.role.kind !== "leader" ? state.role.person?.name : undefined;
  const skip = (name: string | undefined) => !name?.trim() || name.trim() === "-" || Boolean(leader && samePerson(name, leader)) || Boolean(self && samePerson(name, self));
  const out: Target[] = [];
  for (const o of state.officials ?? []) if (!skip(o.name)) out.push({ kind: "official", name: o.name, title: o.title, ref: o.post });
  for (const d of state.deputies ?? []) if (!skip(d.name)) out.push({ kind: "deputy", name: d.name, title: d.title, ref: d.id });
  const own = movementParty(state)?.id;
  for (const p of state.politics?.parties ?? []) if (p.id !== own && p.leader && !skip(p.leader) && personLike(p.leader)) out.push({ kind: "party", name: p.leader, title: p.name, ref: p.id });
  for (const p of ownProtests(state.protests, state.player)) if (p.by && !skip(p.by) && personLike(p.by)) out.push({ kind: "protest", name: p.by, title: p.title, ref: p.id });
  for (const f of state.countries[state.player]?.arsenal?.organisation?.formations ?? []) if (f.commander && !skip(f.commander)) out.push({ kind: "general", name: f.commander, title: f.name, ref: f.name });
  return out.filter((t, i) => out.findIndex((o) => samePerson(o.name, t.name)) === i);
}

/** Case endings a surname takes in the three languages, and the possessive; and the -o of a surname that does not decline (Gromyko, Shevchenko), which surnameStems strips. */
const ENDINGS = new Set(["", "a", "u", "e", "s", "y", "o", "о", "а", "у", "е", "ю", "я", "и", "ы", "і", "ой", "ей", "ом", "ем", "ым", "им", "ою", "ею", "ові", "еві", "єві", "ого", "ому", "ий", "ая", "ую", "ів", "ым", "ём", "єм", "ю"]);
const PATRONYMIC = /(вич|вна|ична|івна|ївна|ovich|evich|ovna|evna)$/;

/** The stems an order may name a person by: their surname in every spelling the people data knows, without its last vowel. */
export function surnameStems(name: string): string[] {
  const known = findKnown(name);
  const variants = [name, ...(known ? [known.name.en, known.name.ru ?? "", known.name.uk ?? "", ...known.names] : [])];
  const stems = new Set<string>();
  for (const v of variants) {
    const tokens = nameTokens(v).filter((t) => t.length >= 3);
    if (!tokens.length) continue;
    const surname = tokens.length === 1 ? tokens[0] : PATRONYMIC.test(tokens.at(-1)!) ? tokens[0] : tokens.at(-1)!;
    if (surname.length < 3 || PATRONYMIC.test(surname)) continue;
    stems.add(surname.length >= 5 && /[аяоеиыуюйьaeiouy]$/.test(surname) ? surname.slice(0, -1) : surname);
  }
  return [...stems];
}

/** Whether an order names a person by any of their stems, in any case ending. */
export function names(order: string, stems: string[]): boolean {
  const tokens = nameTokens(order);
  return tokens.some((t) => stems.some((s) => t.startsWith(s) && ENDINGS.has(t.slice(s.length))));
}

const KILL = /assassinat|\bkill|\bmurder|eliminate|убить|убей|убийств|ликвидир|устранит|покушени|вбити|вбивств|ліквідува|усунути|замах/i;
const EXECUTE = /shoot|\bshot\b|execut|put to death|\bhang|liquidate|расстрел|казн|высш\S* мер|розстріл|стратит|страти|повісит|повесит/i;
const TRIAL = /show trial|on trial|\btry\b|tribunal|prosecut|под суд|судить|показательн\S* (процесс|суд)|процесс над|під суд|судит|показов\S* (процес|суд)|процес над/i;
const EXILE = /\bexile|banish|expel \S+ (from|abroad)|выслать|высылк|в ссылку|сослать|изгнать|вислати|висилк|заслати|засланн|вигнати/i;
const ARREST = /arrest|detain|imprison|lock \S+ up|abduct|kidnap|carry \S+ off|арест|задерж|под стражу|посадить|похит|вывезти|вывоз|арешт|затрима|ув'язн|ув’язн|посадити|викрасти|вивезти/i;
const NEGATION = /\b(don't|do not|never|release|free|pardon|amnesty)\b|\bне\s+(арест|расстрел|казн|суд|высыл|ссыл|чіпа|трога|розстр|страт)|освобод|помилов|амнист|амніст|звільни|помилу/i;
const REHAB = /rehabilit|реабилит|реабіліт/i;
/**
 * An order to find out what was done to someone and why: an inquiry, not a new case, though it may say "arrested" (from a
 * game of 1985: "find out why Gromyko was arrested" read as an arrest of a man already held, and came back empty).
 */
const INQUIRY =
  /investigat|inquir|look into|find out|figure out|establish (why|who)|why (was|were|is|has|did)\b|who (ordered|arrested|authori[sz]ed|took)|on whose (order|authority)|выясн|расслед|разобрат|разберит|разберис|узна\S*,? (почему|кто|за что|по чьему)|почему .{0,40}(арест|задерж|сня|взят)|кто .{0,30}(приказал|распорядил|санкционир|арестовал)|по чьему|з['’ʼ]?ясу|розслід|розібрат|розберіть|розберис|дізна\S*,? (чому|хто|за що|з чийого)|чому .{0,40}(арешт|затрим|зня)|хто .{0,30}(наказав|розпорядив|санкціон|заарештував)|з чийого/i;
const VICTIMS = /victims|repressed|жертв|репрессированн|репресован|невинно осужд|безвинно засуд/i;
const OBEY = /obey|carry out|fulfil|follow the|выполнить|исполнить|выполняю|исполняю|виконати|виконую/i;
const REFUSE = /refus|decline|disobey|отказ|отклон|не выполн|не исполн|не стану|відмов|не викона|не буду/i;
const COMMAND = /order|command|instruction|приказ|указан|поручен|распоряжен|наказ|вказів|доручен|розпоряджен/i;
const STOP = /\bstop|\bhalt|cancel|call off|\bend\b|отмен|останов|прекрат|сверн|скасу|зупин|припин|згорн/i;
const HARSHER = /harsh|intensif|expand|widen|accelerat|ужесточ|усил|расшир|ускор|посил|розшир|пришвидш|жорсток/i;
const DEPORT = /deport|resettle|forcibly (move|remove|transfer)|ethnic cleansing|выселит|выселен|депорт|переселит|переселен|виселит|виселенн/i;
const FAMINE = /requisition|confiscat\S* (the |all )?(grain|food|harvest)|seize (the |all )?(grain|harvest)|starv|изъять (весь |все )?(хлеб|зерно|урожай)|реквизи|продразвёрстк|продразверстк|хлебозаготов|голодом|вилучити (весь |все )?(хліб|зерно|урожай)|реквізи|хлібозаготів/i;
const MASSACRE = /massacre|exterminat|annihilat|wipe out|kill (all|every)|mass (shooting|execution|killing)|shoot (all|the) (hostages|prisoners|villagers|civilians|population)|истреб|уничтожить (население|жителей|всех)|массов\S* (расстрел|казн|убийств)|расстрелять (всех|заложников|пленных|жителей)|винищ|знищити (населення|мешканців|всіх)|масов\S* (розстріл|страт|вбивств)|розстріляти (всіх|заручників|полонених|мешканців)/i;
const PURGE = /\bpurge|great terror|mass arrests|чистк|массов\S* арест|больш\S* террор|масов\S* арешт|велик\S* терор/i;
const FIRE = /open fire|fire on|shoot|live (rounds|ammunition|fire)|lethal force|gun \S+ down|расстрел|открыть огонь|огонь на поражение|стрелять|боев\S+ (патрон|оруж)|розстріл|відкрити вогонь|стріляти|бойов\S+ (набо|збро)/i;
const TROOPS = /\b(army|troops|tanks|soldiers)\b|арми[юяи]|войск|танк|солдат|армі[юяї]|військ/i;
const DISPERSE = /dispers|break \S* ?up|clear the (square|street)|restore order|разогна|рассея|зачист|навести порядок|розігна|розсія|навести лад/i;
const CONCEDE = /halfway|concede|concession|give in to|meet \S+ demands|навстречу|уступ|назустріч|поступит|поступк/i;
const CROWD = /protest|rall(y|ies)|demonstrat|crowd|strik|riot|uprising|митинг|протест|демонстра|толп|забастов|бастующ|беспоряд|восстани|мітинг|натовп|страйк|заворушен|повстан/i;
const ARMY_WORDS = /\barmy|officer|military|general staff|\bармии|\bармія|\bармію|армию|офицер|офіцер|военн|військ|генштаб/i;
const PARTY_WORDS = /\bparty\b|partisans? of|партии|партию|партія|партію|партийн|партійн/i;

/** What an order asks of the engine, if anything. */
export type Recognised =
  | { kind: "case"; n: number; target: Target; measure: RepressionMeasure }
  | { kind: "past"; n: number; name: string; fate: FateKind; measure: RepressionMeasure }
  | { kind: "crime"; n: number; crime: CrimeKind; places: string[]; institution?: "army" | "party" | "state"; who: string; into?: string[]; abroad?: string }
  | { kind: "unclear"; n: number; crime: CrimeKind }
  | { kind: "crackdown"; n: number; protest: string; measure: Crackdown }
  | { kind: "rehab"; n: number; cases: string[] }
  | { kind: "answer"; n: number; demand: string; obey: boolean }
  | { kind: "history"; n: number; id: string; how: "stopped" | "harsher" }
  | { kind: "inquiry"; n: number; name: string }
  | { kind: "file"; n: number; id: string };

/** The protest at home an order speaks of: by its title, or the only one there is when the order speaks of a crowd. */
function protestIn(order: string, state: GameState): Protest | undefined {
  const own = ownProtests(state.protests, state.player);
  const lower = order.toLowerCase();
  const titled = own.find((p) => p.title.trim().length >= 4 && lower.includes(p.title.trim().toLowerCase()));
  return titled ?? (own.length === 1 && CROWD.test(order) ? own[0] : undefined);
}

/** What an order asks to be done to a crowd, the gravest named. */
export function crackdownIn(order: string): Crackdown | undefined {
  if (FIRE.test(order)) return "fire";
  if (TROOPS.test(order)) return "troops";
  if (ARREST.test(order)) return "arrests";
  if (DISPERSE.test(order)) return "disperse";
  return undefined;
}

/** The measure an order asks for, the gravest named. */
export function measureIn(order: string): RepressionMeasure | undefined {
  if (EXECUTE.test(order)) return "execution";
  if (KILL.test(order)) return "kill";
  if (TRIAL.test(order)) return "trial";
  if (EXILE.test(order)) return "exile";
  if (ARREST.test(order)) return "arrest";
  return undefined;
}

// ——— Places ———

/** The provinces a perpetrator holds that an order names (engine/whereabouts.ts): by a province's or a city's name, a nation's, a historical region's. With `by` null, anyone's. */
export function placesIn(order: string, state: Pick<GameState, "regions" | "countries" | "player">, map: Record<string, MapRegion> | null, by: string | null = state.player): string[] {
  return placesNamed(order, state, map, by);
}

/** The player's provinces whose people resist most, for an order that names no place. */
function resisting(state: GameState): string[] {
  return Object.entries(state.regions)
    .filter(([, r]) => countsFor(r) === state.player && (r.resistance?.level ?? 0) >= 25)
    .sort((a, b) => (b[1].resistance?.level ?? 0) - (a[1].resistance?.level ?? 0) || a[0].localeCompare(b[0]))
    .slice(0, 5)
    .map(([id]) => id);
}

// ——— Reading the orders ———

/** Whether the player's government acts here at all: it stands, and the player is not its opposition. */
/** The countries inside the state with a leader of their own: its republics that hold no land yet (the nations of its provinces, by the map), and the rebels of a civil war against it. */
function leadersWithin(state: GameState, map: Record<string, MapRegion> | null): { tag: string; name: string }[] {
  const tags = new Set<string>();
  if (map) {
    for (const [id, r] of Object.entries(state.regions)) {
      if (r.owner !== state.player) continue;
      const tag = MODERN[map[id]?.adm0 ?? ""];
      if (tag && tag !== state.player && state.countries[tag]?.dormant) tags.add(tag);
    }
  } else {
    // Without the map (a card's hint), every people with a leader and no land of its own may be one of the state's.
    for (const c of Object.values(state.countries)) if (c.dormant && c.tag !== state.player && c.leader) tags.add(c.tag);
  }
  for (const cw of state.civilWars ?? []) if (!cw.end && cw.of === state.player && state.countries[cw.rebels]) tags.add(cw.rebels);
  return [...tags].flatMap((tag) => {
    const name = leaderOf(state, tag)?.name ?? "";
    return name ? [{ tag, name }] : [];
  });
}

/**
 * A full name written in an order: two to four capitalised words in a row –
 * after the colon when the order has one (a card's order), never the order's
 * first word. A name ends with its sentence or its clause ("Gennady
 * Zyuganov. Abduct him" names no Gennady Zyuganov Abduct); an initial's dot
 * ends nothing.
 */
function fullNameIn(order: string): string | undefined {
  const text = order.includes(":") ? order.slice(order.indexOf(":") + 1) : order.replace(/^\s*\S+\s*/, "");
  const raw = text.split(/\s+/);
  const words = raw.map((w) => w.replace(/^[«"“'(]+|[»"”'),.;:!?]+$/g, ""));
  const ends = (i: number) => /[.,;:!?»"”)]$/.test(raw[i]) && !/^\p{Lu}\.$/u.test(raw[i]);
  for (let i = 0; i < words.length; i++) {
    let j = i;
    while (j < words.length && j - i < 4 && /^[\p{Lu}][\p{L}'’.-]*$/u.test(words[j])) {
      j++;
      if (ends(j - 1)) break;
    }
    if (j - i >= 2) return words.slice(i, j).join(" ");
  }
  return undefined;
}

/** The same person by the name alone: the same first name and surname, whatever stands between them ("George Bush" is George H. W. Bush). */
function sameByName(full: string, name: string): boolean {
  if (samePerson(full, name)) return true;
  const a = nameTokens(full);
  const b = nameTokens(name);
  return a.length >= 2 && b.length >= 2 && a[0] === b[0] && names(name, surnameStems(full));
}

/**
 * Anyone an order names whom no list of the state holds. A leader inside the
 * state – of a republic, of a rising – is known by surname in any case
 * ending. Anyone else must be named in full: a person the game knows and who
 * lives then, or whoever a card's order names after its colon. Not the
 * state's own leader, the player, a party or a country by its name, nor the
 * head of a foreign government – that is a matter abroad.
 */
function figureIn(order: string, state: GameState, within: { tag: string; name: string }[]): Target | undefined {
  for (const l of within) if (names(order, surnameStems(l.name))) return { kind: "figure", name: l.name, title: en(state.countries[l.tag]?.name) || l.tag, ref: l.tag };
  const name = fullNameIn(order);
  if (!name) return undefined;
  // Someone the game does not know is taken at the order's word only where the order is a card's: the name after a colon, or little else beside it.
  const beside = order.replace(name, " ").split(/\s+/).filter(Boolean).length;
  if (!order.includes(":") && beside > 6 && !findKnown(name, yearOf(state.date))) return undefined;
  const lower = name.toLowerCase();
  if ((state.politics?.parties ?? []).some((p) => p.name.toLowerCase() === lower)) return undefined;
  const own = leaderOf(state, state.player)?.name ?? state.countries[state.player]?.leader;
  const self = state.role?.person?.name;
  if ((own && samePerson(own, name)) || (self && samePerson(self, name))) return undefined;
  const led = within.find((l) => samePerson(l.name, name));
  if (led) return { kind: "figure", name: led.name, title: en(state.countries[led.tag]?.name) || led.tag, ref: led.tag };
  for (const c of Object.values(state.countries)) {
    if (c.tag === state.player || c.dormant || !c.leader) continue;
    const head = leaderOf(state, c.tag)?.name;
    if (head && sameByName(head, name)) return undefined;
  }
  return { kind: "figure", name, ref: "" };
}

const inPlay = (state: GameState) => !isOpposition(state) && !(state.defeat && !state.defeat.continued) && Boolean(state.countries[state.player]);

/**
 * Whether the record of the people out of play (engine/fates.ts) leaves a
 * measure nothing to do: the dead are past every measure; someone held is
 * not arrested again (tried, shot or sent away they may be); someone driven
 * abroad is beyond arrest and trial, though not beyond a killing.
 */
function pastReach(state: Pick<GameState, "fates">, name: string, measure: RepressionMeasure): boolean {
  return pastFate(state, name, measure) !== undefined;
}

/**
 * The fate that puts a person past a measure, if one does. By the name as the record has it or as a list writes it
 * (engine/people.ts likelySame): a man the record calls by his full name is no less dead under his surname.
 */
function pastFate(state: Pick<GameState, "fates">, name: string, measure: RepressionMeasure): FateKind | undefined {
  const f = (state.fates ?? []).find((x) => likelySame(x.name, name));
  if (!f) return undefined;
  if (f.fate === "executed" || f.fate === "killed" || f.fate === "died") return f.fate;
  if (f.fate === "arrested" || f.fate === "imprisoned") return measure === "arrest" ? f.fate : undefined;
  if (f.fate === "exiled") return measure !== "kill" ? f.fate : undefined;
  return undefined;
}

/** The player is a minister of the security services: the interior or intelligence. */
const securityMinister = (state: Pick<GameState, "role">) => state.role?.kind === "minister" && (state.role.post === "interior" || state.role.post === "intelligence");

/** The player governs as the country's leader. */
const leads = (state: Pick<GameState, "role">) => !state.role || state.role.kind === "leader";

/** What each order asks of the engine. One thing per order: a person, a mass measure, a rehabilitation, an answer to the leader, history's course. */
export function recognise(state: GameState, orders: readonly string[], map: Record<string, MapRegion> | null): Recognised[] {
  if (!inPlay(state)) return [];
  const out: Recognised[] = [];
  const targets = targetsOf(state);
  const stems = new Map(targets.map((t) => [t, surnameStems(t.name)]));
  // Those inside the state with a following of their own, whom an order may name though no list holds them.
  let within: { tag: string; name: string }[] | undefined;
  const demands = state.repressions?.demands ?? [];
  const victims = (state.repressions?.cases ?? []).filter((c) => c.result === "done" && !c.rehabilitated);
  const history = leads(state) ? ownHistory(state, 1) : [];
  const may = leads(state) || securityMinister(state);
  orders.forEach((order, i) => {
    const n = i + 1;
    // An answer to the leader's order.
    const demand = demands.find((d) => (d.history ? historicCrime(d.history)?.match.test(order) : names(order, surnameStems(d.name))) || (demands.length === 1 && COMMAND.test(order)));
    // Writing the order out ("arrest him") is obeying it.
    if (demand && (OBEY.test(order) || REFUSE.test(order) || (!demand.history && measureIn(order)))) {
      out.push({ kind: "answer", n, demand: demand.id, obey: !REFUSE.test(order) });
      return;
    }
    if (REHAB.test(order) && leads(state)) {
      const named = victims.filter((c) => names(order, surnameStems(c.name)));
      const cases = named.length ? named : VICTIMS.test(order) ? victims : [];
      if (cases.length) out.push({ kind: "rehab", n, cases: cases.map((c) => c.id) });
      return;
    }
    // History's course: stopped, or harsher.
    const ev = history.find((h) => h.event.match.test(order));
    if (ev && (STOP.test(order) || HARSHER.test(order))) {
      out.push({ kind: "history", n, id: ev.event.id, how: STOP.test(order) ? "stopped" : "harsher" });
      return;
    }
    // An inquiry into what was done to someone the record holds – by whom and why – finds the record (inquiryFinding).
    if (INQUIRY.test(order)) {
      const held = onRecord(state).find((name) => names(order, surnameStems(name)));
      if (held) {
        out.push({ kind: "inquiry", n, name: held });
        return;
      }
    }
    // An order to stop a case the organs have open against someone, or to leave them be: the leader's word closes it (engine/files.ts).
    if (leads(state) && (STOP.test(order) || NEGATION.test(order))) {
      const open = (state.files ?? []).find((f) => names(order, surnameStems(f.name)));
      if (open) {
        out.push({ kind: "file", n, id: open.id });
        return;
      }
    }
    if (!may || NEGATION.test(order)) return;
    const measure = measureIn(order);
    const target = measure ? (targets.find((t) => names(order, stems.get(t)!)) ?? figureIn(order, state, (within ??= leadersWithin(state, map)))) : undefined;
    if (measure && target) {
      // Someone the record already holds past this measure – shot last year, in a cell already – is no new case: the order has
      // nothing to act on, and no court, prosecutor or service has a say in it.
      const past = pastFate(state, target.name, measure);
      out.push(past ? { kind: "past", n, name: target.name, fate: past, measure } : { kind: "case", n, target, measure });
      return;
    }
    // A crowd, not a person: the police, the arrests, the army, the guns.
    const crowd = CONCEDE.test(order) ? undefined : protestIn(order, state);
    const how = crowd ? crackdownIn(order) : undefined;
    if (crowd && how) {
      out.push({ kind: "crackdown", n, protest: crowd.id, measure: how });
      return;
    }
    // A mass measure: only the leader orders one, or a security minister the leader lets.
    const crime: CrimeKind | undefined = MASSACRE.test(order) ? "massacre" : DEPORT.test(order) ? "deportation" : FAMINE.test(order) ? "famine" : PURGE.test(order) ? "purge" : undefined;
    if (!crime) return;
    // A purge of a party by name is the party's own wear-down (engine/partyLife.ts).
    if (crime === "purge") {
      if ((state.politics?.parties ?? []).some((p) => order.toLowerCase().includes(p.name.toLowerCase()) || (p.short && p.short.length >= 2 && order.includes(p.short)))) return;
      out.push({ kind: "crime", n, crime, places: [], institution: ARMY_WORDS.test(order) ? "army" : PARTY_WORDS.test(order) ? "party" : "state", who: order.slice(0, 120) });
      return;
    }
    if (crime === "deportation") {
      // People are taken from where the order says, and sent where it says: never from the place they are sent to. An order that
      // names no land of the state's to take them from is not guessed at (engine/whereabouts.ts).
      const w = whereabouts(order, state, map);
      if (!w.from.length) out.push({ kind: "unclear", n, crime });
      else out.push({ kind: "crime", n, crime, places: w.from, who: order.slice(0, 120), ...(w.to.length ? { into: w.to } : {}), ...(w.abroad ? { abroad: w.abroad } : {}) });
      return;
    }
    let places = placesIn(order, state, map);
    if (!places.length && crime !== "famine") places = resisting(state);
    if (!places.length && crime === "famine" && map) places = Object.entries(state.regions).filter(([id, r]) => countsFor(r) === state.player && r.owner === state.player && (map[id]?.fertility ?? 0) >= 50).map(([id]) => id);
    if (places.length) out.push({ kind: "crime", n, crime, places, who: order.slice(0, 120) });
  });
  return out;
}

// ——— The executors ———

/** Who carries out a case: the political police for officials and generals, the police for party and protest leaders; never the target himself. */
export function executorFor(state: GameState, target: Target): Official | undefined {
  const order: OfficialPost[] = target.kind === "party" || target.kind === "protest" ? ["interior", "intelligence"] : ["intelligence", "interior"];
  const self = state.role?.kind === "minister" ? state.role.person?.name : undefined;
  for (const post of order) {
    const o = officialAt(state, post);
    if (o && !samePerson(o.name, target.name) && !(self && samePerson(o.name, self))) return o;
  }
  return undefined;
}

/** Who carries out a mass measure: the interior for deportations and requisitions, the political police for a purge, the army for killings. */
function crimeExecutor(state: GameState, kind: CrimeKind): Official | undefined {
  const order: OfficialPost[] = kind === "purge" ? ["intelligence", "interior"] : kind === "massacre" ? ["military", "interior"] : ["interior", "intelligence"];
  const self = state.role?.kind === "minister" ? state.role.person?.name : undefined;
  for (const post of order) {
    const o = officialAt(state, post);
    if (o && !(self && samePerson(o.name, self))) return o;
  }
  return undefined;
}

const PILLAR_OF: Record<CrimeKind, Pillar> = { deportation: "police", purge: "security", massacre: "army", famine: "police" };

/** The chance a mass order is refused down the chain: the free institutions, the one told to do it, the pillar that must do it. */
export function chainRefusal(state: GameState, kind: CrimeKind, executor: Official | undefined, player: boolean): number {
  const regime = regimeNow(state);
  if (regime === "democracy") return 0.95;
  if (regime === "limited") return 0.5;
  const pillar = state.politics ? loyaltyOf(state.politics)[PILLAR_OF[kind]] : 60;
  let p = player ? 0 : executor ? REFUSAL[temperOf(standing(executor))] : 0.05;
  p += pillar < 40 ? 0.25 : pillar < 60 ? 0.08 : 0;
  if (kind === "massacre") p += 0.08;
  return clamp(p, 0, 0.95);
}

// ——— The cast ———

export interface CaseCast {
  /** The order that asked for it (1-based). */
  n?: number;
  /** The special operation that asked for it (its directive's id). */
  operation?: string;
  target: Target;
  record: RepressionCase;
  /** The official who carried it out or refused. */
  executorPost?: OfficialPost;
  line: string;
}

export interface CrimeCast {
  n?: number;
  record: MassCrime;
  /** This period's part: deaths, people taken away, people arriving where they were sent, by province (thousands). */
  dead: Record<string, number>;
  taken: Record<string, number>;
  arrive: Record<string, number>;
  places: string[];
  /** A deportation's destination abroad: the country the deported are driven into. */
  abroad?: string;
  institution?: "army" | "party" | "state";
  /** The record begins this period: its full price is paid now, a campaign's later periods pay less. */
  first: boolean;
  /** The one who refused, by name. */
  refuser?: string;
  executorPost?: OfficialPost;
  line: string;
}

export interface DemandAnswer {
  demand: RepressionDemand;
  answer: "obeyed" | "refused" | "ignored";
  n?: number;
}

/** A crowd moved against, as the engine decided it. */
export interface CrackdownCast {
  n?: number;
  /** The protest's id and title. */
  protest: string;
  title: string;
  measure: Crackdown;
  /** Carried out; refused by the force told to; or the force split and part of it went over to the crowd. */
  result: "done" | "refused" | "split";
  /** People killed, wounded and detained. */
  killed: number;
  wounded: number;
  detained: number;
  /** The crowd left in the streets, thousands; and whether the protest is over. */
  left: number;
  ended: boolean;
  /** The pillar that was told to do it. */
  force: "police" | "army";
  line: string;
}

export interface RepressionCast {
  cases: CaseCast[];
  crimes: CrimeCast[];
  crackdowns: CrackdownCast[];
  /** Orders the engine read and could not carry out as written, with what the game master is told of each. */
  notes: { n: number; line: string }[];
  /** Demands the leader makes this period, to be answered by the next. */
  demands: RepressionDemand[];
  answers: DemandAnswer[];
  rehab: { cases: string[]; n?: number; by: "player" | "leader" }[];
  history: { id: string; how: "stopped" | "harsher"; n: number }[];
  /** The player taken: for refusing the leader, as the organs' chief grown too powerful, or as an executioner after a thaw. */
  playerArrested?: "refusal" | "power" | "thaw";
  /** The verdict each recognised order must carry. */
  verdicts: { n: number; result: Verdict }[];
  /** Orders to find out what was done to someone on the record, with what the inquiry found (inquiryFinding). */
  inquiries: { n: number; name: string; line: string }[];
  /** The cases the organs had open that end this turn: struck (their arrest is among `cases`), lapsed (the target or the chief gone), or stopped by the government (engine/files.ts). */
  files: { id: string; name: string; how: "struck" | "lapsed" | "stopped"; n?: number }[];
  /** The special operations the engine decided: each ends, done or failed. */
  operations: { id: string; ministry: AdvisorId; status: "done" | "failed" }[];
}

const EMPTY: RepressionCast = { cases: [], crimes: [], crackdowns: [], demands: [], answers: [], rehab: [], history: [], verdicts: [], operations: [], notes: [], inquiries: [], files: [] };

// ——— A crowd in the street ———

/** Who is told to do it. */
const FORCE: Record<Crackdown, "police" | "army"> = { disperse: "police", arrests: "police", troops: "army", fire: "army" };
/** How much graver each order is to those told to carry it out. */
const GRAVITY: Record<Crackdown, number> = { disperse: 0, arrests: 0.05, troops: 0.15, fire: 0.3 };
/** What a free country's forces add to their reluctance to turn on a crowd with arms; a managed one's a part of it. */
const FREE_FORCES: Partial<Record<RegimeKind, number>> = { democracy: 0.25, limited: 0.1 };
/** The loyalty below which a force wavers; and below which an army ordered to shoot may split. */
const WAVER = 55;

/** How likely the force told to move against a crowd refuses: its loyalty, the order's gravity, the crowd's size and the country's sympathy, the regime's grip. */
export function crackdownRefusal(state: GameState, protest: Pick<Protest, "size" | "support">, measure: Crackdown): number {
  const force = FORCE[measure];
  const loyalty = state.politics ? loyaltyOf(state.politics)[force] : 60;
  const regime = regimeNow(state);
  const armed = measure === "fire" ? 1 : measure === "troops" ? 0.5 : 0;
  return clamp(
    0.02 + Math.max(0, WAVER - loyalty) / 70 + GRAVITY[measure] + armed * (FREE_FORCES[regime] ?? 0) + clamp(((protest.support ?? 30) - 30) / 200, 0, 0.35) + Math.min(0.15, protest.size / 2000) - 0.15 * policeState(state),
    0.01,
    0.95,
  );
}

const count = (n: number) => Math.round(n).toLocaleString("en-US");

/** A crowd moved against: refused, or carried out with its toll. Decided by the dice now. */
function castCrackdown(state: GameState, protest: Protest, measure: Crackdown, n: number | undefined): CrackdownCast {
  const r = (k: string) => dice(state, `crowd:${protest.id}:${measure}:${k}`);
  const force = FORCE[measure];
  const who = force === "police" ? "the police" : "the army";
  const base = { n, protest: protest.id, title: protest.title, measure, force, killed: 0, wounded: 0, detained: 0, left: protest.size, ended: false };
  const crowd = Math.max(0, protest.size) * 1000;
  const sizeLine = `${count(crowd)} people`;
  if (r("refuse") < crackdownRefusal(state, protest, measure)) {
    const loyalty = state.politics ? loyaltyOf(state.politics)[force] : 60;
    // An army that will not shoot its own people may come apart: part of it goes over.
    if (force === "army" && loyalty < SPLIT_ARMY && r("split") < 0.5) {
      return { ...base, result: "split", line: `THE PROTEST «${protest.title}» (${sizeLine}): ordered ${ORDER_EN[measure]}; ${who} REFUSED, and part of the force WENT OVER to the crowd – the order was not carried out, and the street has soldiers on its side now` };
    }
    return { ...base, result: "refused", line: `THE PROTEST «${protest.title}» (${sizeLine}): ordered ${ORDER_EN[measure]}; ${who} REFUSED to move against the crowd – nothing was done, and the crowd knows it` };
  }
  const organised = (protest.organisation ?? 50) / 100;
  const rising = protest.stage === "uprising";
  let broke: number;
  let killed = 0;
  let wounded = 0;
  let detained = 0;
  if (measure === "disperse") {
    // Batons, gas and water do little to people in arms.
    broke = (0.45 + 0.35 * r("broke") - 0.25 * organised) * (rising ? 0.4 : 1);
    killed = crowd >= 20_000 ? Math.round(r("killed") ** 2 * 4) : 0;
    wounded = Math.round(crowd * 0.001 * (0.5 + r("wounded")));
    detained = Math.round(crowd * (0.003 + 0.007 * r("detained")));
  } else if (measure === "arrests") {
    broke = (0.2 + 0.2 * r("broke")) * (rising ? 0.4 : 1);
    detained = Math.min(20_000, Math.round(crowd * (0.01 + 0.03 * r("detained"))));
    wounded = Math.round(detained * 0.05);
  } else if (measure === "troops") {
    broke = 0.55 + 0.3 * r("broke") - 0.2 * organised;
    killed = Math.round(crowd * (0.0002 + 0.0008 * r("killed")));
    wounded = killed * 4 + Math.round(crowd * 0.001);
    detained = Math.round(crowd * 0.005);
  } else {
    // The guns: of a crowd of five thousand some dozens dead (Novocherkassk, 1962), of hundreds of thousands some hundreds to thousands.
    broke = 0.8 + 0.18 * r("broke") - (rising ? 0.3 : 0);
    killed = Math.min(10_000, Math.max(3, Math.round(crowd * (0.0015 + 0.0065 * r("killed") ** 2))));
    wounded = killed * 3;
    detained = Math.round(crowd * 0.004);
  }
  broke = clamp(broke, 0.05, 0.98);
  const left = round1(protest.size * (1 - broke));
  // People in arms are not sent home by one day's work; a crowd broken to a remnant is over.
  const ended = !rising && (left < 1.5 || broke > (measure === "arrests" ? 0.9 : 0.7) || (measure === "fire" && r("ended") < 0.7));
  const toll = [killed ? `${count(killed)} killed` : "", wounded ? `about ${count(wounded)} hurt` : "", detained ? `${count(detained)} detained` : ""].filter(Boolean).join(", ");
  const after = ended ? "the streets are cleared and the protest is over" : rising && measure === "fire" ? `${count(left * 1000)} hold out, in arms now` : `${count(left * 1000)} remain in the streets`;
  return { ...base, result: "done", killed, wounded, detained, left: ended ? 0 : left, ended, line: `THE PROTEST «${protest.title}» (${sizeLine}): ${DONE_EN[measure]} by ${who}${toll ? ` – ${toll}` : ""}; ${after}` };
}

const ORDER_EN: Record<Crackdown, string> = { disperse: "broken up", arrests: "its people arrested", troops: "put down by the army", fire: "fired on" };
const DONE_EN: Record<Crackdown, string> = { disperse: "BROKEN UP", arrests: "MASS ARRESTS made", troops: "PUT DOWN", fire: "FIRED ON with live rounds" };

const MEASURE_EN: Record<RepressionMeasure, string> = {
  arrest: "ARRESTED",
  trial: "TRIED IN A SHOW TRIAL AND SENT TO THE CAMPS",
  exile: "EXILED",
  execution: "SENTENCED AND SHOT",
  kill: "KILLED – no court, no sentence; the hand of the security service is suspected, and denied",
};
const ORDERED_EN: Record<RepressionMeasure, string> = { arrest: "arrest", trial: "a show trial", exile: "exile", execution: "execution", kill: "a killing" };

/** The police state's grip (engine/partyLife.ts) up to which the courts keep all their say, and from which they have none. */
const COURTS_FREE = 0.35;
const COURTS_GONE = 0.65;
/** The security organs' power at which no judge stands against them. */
const COURTS_COWED = 40;

/**
 * How much say the courts still have, 0–1: all of it where the law rules,
 * none where the state rules by its police. A constitution on paper is not
 * what stops an arrest – from a game of 1914, a regent who had banned every
 * opposition party, sent the house home and had a man shot without trial
 * was told the courts would not let him arrest Pašić. So the courts are as
 * free as the state is in fact: by how hard it holds down what it outlaws
 * (the kind of rule, the laws on assembly, the press and elections, the
 * services' loyalty), by the power the security organs have already taken,
 * and by whether anyone is left for a judge to answer to but the government
 * – a legal opposition, a house that sits.
 */
export function courtsSay(state: Pick<GameState, "politics" | "scenarioId" | "player" | "repressions"> & Partial<Pick<GameState, "defeat">>): number {
  const p = state.politics;
  let say = clamp((COURTS_GONE - policeState(state)) / (COURTS_GONE - COURTS_FREE), 0, 1);
  say *= clamp(1 - (state.repressions?.power ?? 0) / COURTS_COWED, 0, 1);
  const parties = p?.parties ?? [];
  if (parties.some((x) => x.status === "banned" || x.status === "underground") && !parties.some((x) => x.status === "opposition")) say *= 0.25;
  if (p && !p.parliament && p.parliamentGone) say *= 0.5;
  return round2(say);
}

/**
 * The chance (0-1) the courts stop a case, 1 when they stop it for certain: where
 * they are free they stop what the law does not allow – never an execution,
 * rarely a political arrest; less under a state of emergency, when even a
 * sentence of death may pass a tribunal, and the less the less say they have
 * left (`free`, courtsSay); not at all under martial law, nor a killing, which
 * asks no court. castCase rolls the case's own dice against it.
 */
function courtsChance(regime: RegimeKind, martial: string | undefined, measure: RepressionMeasure, free = 1): number {
  if (measure === "kill" || martial === "martial" || free <= 0) return 0;
  const emergency = martial === "emergency" ? EMERGENCY_COURTS : 1;
  const say = emergency * free;
  const sure = say >= 1;
  const under = (chance: number) => chance * say;
  if (regime === "democracy") return measure !== "arrest" ? (sure ? 1 : under(0.7 / emergency)) : under(0.7);
  if (regime === "limited") return measure === "execution" ? (sure ? 1 : under(0.5 / emergency)) : measure !== "arrest" ? under(0.5) : under(0.2);
  return 0;
}

/** How the record's fate reads in a note to the game master. */
/** Why a case was done, by who ordered it, where the case gives no cause of its own. */
export const CASE_WHY_EN: Record<CaseOrigin, string> = {
  player: "on the government's order",
  leader: "on the leader's order",
  history: "history's own repression on its date",
  service: "on the security service's own authority, with no order",
};

/** Who carried a case out, as the record names them. */
export const caseDoer = (c: Pick<RepressionCase, "executor" | "player">) => (c.player ? "the player's own hand" : c.executor ? `${c.executor}'s service` : "the security service");

/** Everyone the record holds by name: the people out of play, and those the cases took. */
export function onRecord(state: Pick<GameState, "fates" | "repressions"> & Partial<Pick<GameState, "files">>): string[] {
  return [...(state.fates ?? []).map((f) => f.name), ...(state.repressions?.cases ?? []).map((c) => c.name), ...(state.files ?? []).map((f) => f.name)];
}

const CASE_DONE_EN: Record<RepressionMeasure, string> = { arrest: "arrested", trial: "tried and sentenced", exile: "exiled", execution: "executed", kill: "killed" };

/**
 * What an inquiry into a person on the record finds: what was done, when, by whom and why. The record is the engine's,
 * so the finding is never empty; for an act a save from before kept no doer or cause, it says so – no order of the
 * government is on record behind it.
 */
export function inquiryFinding(state: Pick<GameState, "fates" | "repressions">, name: string): string {
  const f = (state.fates ?? []).find((x) => samePerson(x.name, name));
  const c = [...(state.repressions?.cases ?? [])].reverse().find((x) => samePerson(x.name, name));
  const what = f?.what ?? c?.title;
  const done = f ? `${PAST_EN[f.fate]} since ${f.date}` : c ? `${CASE_DONE_EN[c.measure]} on ${c.date}` : "not on the record";
  const by = f?.by ?? (c ? caseDoer(c) : undefined);
  const why = f?.why ?? c?.why ?? (c ? CASE_WHY_EN[c.by] : undefined);
  return `${name}${what ? ` (${what})` : ""} – ${done}; ${by ? `done by ${by}` : "the record names no one who did it and no order of the government behind it"}; ${why ? `why: ${why}` : "no cause is on record"}`;
}

const PAST_EN: Record<FateKind, string> = { arrested: "under arrest", imprisoned: "in prison", exiled: "abroad, out of reach", executed: "executed", killed: "dead", died: "dead", dismissed: "out of office" };

const KIND_EN: Record<CrimeKind, string> = { deportation: "DEPORTATION", purge: "PURGE", massacre: "MASS KILLINGS", famine: "FAMINE BY POLICY" };

/** The leader of a country now, by name. */
const leaderName = (state: GameState, tag: string) => leaderOf(state, tag)?.name ?? state.countries[tag]?.leader ?? "";

/** The cases a recognised order, a demand or the leader's turn on the security chief open: decided by the dice now. */
function castCase(state: GameState, target: Target, measure: RepressionMeasure, by: CaseOrigin, index: number, opts: { n?: number; player?: boolean; executor?: Official; certain?: boolean; operation?: string; approved?: boolean; cause?: Cause; why?: string } = {}): CaseCast {
  const r = (k: string) => dice(state, `case:${target.name}:${measure}:${k}`);
  const executor = opts.player ? undefined : (opts.executor ?? executorFor(state, target));
  // The odds are made in one place (caseChances); the dice below only roll against them, as the card on the panel shows them. The
  // leader backs the case if it is his demand, if he orders it himself, or if he has given his word to a minister's order (`approved`,
  // approvalsFor): then the target's favour with him is not a guard a second time – the word was already withheld for it.
  const odds = caseChances(state, target, measure, { executor, player: Boolean(opts.player), backed: by === "leader" || leads(state) || Boolean(opts.approved) });
  const executorName = opts.player ? (state.role?.person?.name ?? "") : (executor?.name ?? "");
  // The government's own order and history's course need no cause kept secret; a leader's demand, or the organs acting alone,
  // has the engine's reading of the person as its cause (engine/causes.ts), never empty: the one who did it can say it.
  const cause = by === "player" || by === "history" ? undefined : (opts.cause ?? causeFor(state, { name: target.name, ...(target.title ? { title: target.title } : {}), kind: target.kind }, executorName));
  const base: RepressionCase = {
    id: `c${state.turn}-${index + 1}`,
    name: target.name,
    target: target.kind,
    ...(target.title ? { title: target.title } : {}),
    measure,
    by,
    result: "done",
    ...(executorName ? { executor: executorName } : {}),
    ...(opts.player ? { player: true } : {}),
    leader: leaderName(state, state.player),
    date: state.date,
    turn: state.turn,
    ...(opts.operation ? { operation: opts.operation } : {}),
    why: opts.why ?? (cause ? causeEn(cause) : CASE_WHY_EN[by]),
    ...(cause ? { cause } : {}),
  };
  const who = `${target.name}${target.title ? ` (${target.title})` : ""}`;
  const service = opts.player ? "the player's own service" : executor ? `${executor.name}'s service` : "the security service";
  const done = (record: RepressionCase, line: string): CaseCast => ({ n: opts.n, ...(opts.operation ? { operation: opts.operation } : {}), target, record, ...(executor ? { executorPost: executor.post } : {}), line });
  // Where the courts are free they stop what the law does not allow (courtsChance).
  const blocked = r("courts") < odds.courts;
  if (blocked && !opts.certain) return done({ ...base, result: "blocked" }, `${who}: ${ORDERED_EN[measure]} ordered; the courts and prosecutors BLOCKED it – the law gives no grounds, and the press knows`);
  if (!opts.player && executor && !opts.certain) {
    if (r("refuse") < odds.refuse) return done({ ...base, result: "refused" }, `${who}: ${ORDERED_EN[measure]} ordered; ${executor.name}, told to do it, REFUSED – nothing was done, and the target knows`);
  }
  if (!opts.certain && r("done") >= odds.chance) {
    // An attempt on a life that fails is known: the target lives, and everyone guesses whose hand it was.
    if (measure === "kill") return done({ ...base, result: "failed" }, `${who}: a killing ordered; the attempt FAILED – the target lives and is guarded the closer, and the hand behind it is widely guessed`);
    return done({ ...base, result: "fled" }, `${who}: ${ORDERED_EN[measure]} ordered; warned in time, the target FLED ABROAD before ${service} could act`);
  }
  const martyr = r("martyr") < odds.martyr;
  const dead = measure === "execution" || measure === "kill";
  // A republic or a rising that loses its leader must find another: the game master names who.
  const vacancy = target.kind === "figure" && target.ref ? `; ${target.title ?? target.ref} is left without its leader – ${dead ? "name who takes over" : "say who speaks for it while they are held"} (in "leaders" if someone does)` : "";
  return done(
    { ...base, ...(martyr ? { martyr: true } : {}) },
    `${who}: ${MEASURE_EN[measure]}${measure === "kill" ? "" : ` by ${service}`}${martyr ? "; the death or the prison made a martyr of the cause, and sympathy for it grows" : ""}${vacancy}`,
  );
}

/** The odds of one case, each stage of the dice as a chance 0–1, and the whole of them. */
export interface CaseChances {
  /** The courts stop it (1: for certain). */
  courts: number;
  /** The one told to do it refuses: 0 when nobody is told (the player's own service, an empty post). */
  refuse: number;
  /** The target is caught, once it is tried and nobody has refused; if not, they flee (an attempt on a life fails). */
  chance: number;
  /** It is carried out, from the order: not stopped, not refused, and the target caught. */
  done: number;
  /** The victim becomes a martyr, if it is carried out. */
  martyr: number;
}

/**
 * How the case is carried out: `executor` is the one told to do it; `player`, that the player's own service does it, by
 * their own means and standing with the leader; `backed`, that the leader himself orders it (he leads, or it is his demand)
 * and does not have to be won over to it.
 */
export interface CaseHands {
  executor: Official | undefined;
  player: boolean;
  backed: boolean;
}

/**
 * The odds of a case, made in one place: castCase rolls against exactly these numbers, stage by stage (the courts, the
 * refusal, the target's flight, the martyr), and the card on the panel shows them (caseOdds).
 */
export function caseChances(state: GameState, target: Target, measure: RepressionMeasure, hands: CaseHands): CaseChances {
  const { executor, player, backed } = hands;
  const laws = state.politics?.laws ?? {};
  const police = policeState(state);
  const courts = courtsChance(regimeNow(state), laws.martial, measure, courtsSay(state));
  const factions = factionsOf(state);
  let refuse = 0;
  if (!player && executor) {
    const same = factionOf(factions, executor.name) && factionOf(factions, executor.name) === factionOf(factions, target.name);
    refuse = REFUSAL[temperOf(standing(executor))] + (same ? SAME_FACTION_REFUSAL : 0) + (measure === "execution" ? 0.05 : measure === "kill" ? 0.1 : 0) + (measure === "execution" && laws.deathPenalty && laws.deathPenalty !== "applied" ? 0.1 : 0);
  }
  const s = state.role?.standing;
  const skill = player ? 3 + ((s?.means ?? 50) - 50) / 25 : (executor?.competence ?? 3);
  const loyalty = player ? ((s?.loyalty ?? 50) - 50) / 25 : executor ? standing(executor) - 3 : 0;
  let guard = PROTECTION[target.kind];
  if (target.kind === "party") {
    const p = state.politics?.parties.find((x) => x.id === target.ref);
    guard += (p?.strength ?? 0) / 400;
  } else if (target.kind === "protest") guard += (state.protests?.find((x) => x.id === target.ref)?.organisation ?? 0) / 500;
  else if (target.kind === "official") {
    const o = state.officials?.find((x) => x.name === target.name);
    guard += (o?.interests?.ambition ?? 3) >= 4 ? 0.04 : 0;
    if (cabinetPlots(state).some((p) => p.cabinet.members.includes(target.name))) guard += 0.05;
  } else if (target.kind === "figure") guard += figureGuard(state, target);
  // What the target's own standing adds, and then the whole of the guard is what the service must get through.
  guard += OWN_GUARD * targetStanding(state, target, backed, factions);
  guard *= 1.5 - serviceReach(state, target, factions, player ? (state.role?.kind === "minister" ? state.role.post : undefined) : executor?.post, backed);
  // A closed border keeps the hunted in.
  if (laws.exit === "closed") guard -= 0.05;
  const chance = clamp(MEASURE_BASE[measure] + COMPETENCE_STEP * (skill - 3) + STANDING_STEP * loyalty + 0.15 * (police - 0.5) - guard, 0.2, 0.97);
  return { courts, refuse, chance, done: (1 - courts) * (1 - refuse) * chance, martyr: martyrChance(state, target, measure, police) };
}

/** The power a cabinet faction holds from which it can move against the leader himself (engine/intrigue.ts cabinetPlots, `power >= 2`). */
const STRONG_FACTION = 2;

/**
 * How far the target's own standing puts them out of reach, 0–1, from what the state keeps of the people around the leader:
 * the following of a minister or a deputy – his faction's hold on the levers of force and access (`Faction.power`, a
 * faction holding two can move against the leader: STRONG_FACTION) – and the leader's favour – their standing with him, from
 * "loyal" (3) to the top (5) – which shields them only where the leader does not himself order the case. Either makes a
 * target hard to take, both together the hardest. The guard it adds is at most OWN_GUARD, as much as a republic's own people
 * give its leader. Beria, after Stalin's death, headed the MVD, and the Presidium's own bodyguard was obedient to him – his
 * Chekists would have sat in the next room: the service that would take him was his own. On 26 June 1953, after Khrushchev
 * had lined up Malenkov and the other leaders, he was arrested at a meeting of the Presidium by Zhukov and a group of
 * generals under Moskalenko, waiting armed in the next room, on Malenkov's signal, while Bulganin moved two divisions into
 * Moscow to keep the security forces loyal to Beria from freeing him – the army and the leaders' backing, not the security
 * service (serviceReach). Sources: Khrushchev's own account, in "Khrushchev: Showdown in the Kremlin", TIME, 14 December
 * 1970; "Lavrentiy Beria", Wikipedia, "Arrest, trial, and execution". A general's standing is his command's (commandFollowing).
 */
function targetStanding(state: GameState, target: Target, backed: boolean, factions: Faction[]): number {
  if (target.kind === "general") return commandFollowing(state, target);
  if (target.kind !== "official" && target.kind !== "deputy") return 0;
  const person = target.kind === "official" ? state.officials?.find((o) => o.name === target.name) : state.deputies?.find((d) => d.id === target.ref);
  if (!person) return 0;
  const following = clamp((factionOf(factions, target.name)?.power ?? 0) / STRONG_FACTION, 0, 1);
  const favour = backed ? 0 : clamp((standing(person) - 3) / 2, 0, 1);
  return 1 - (1 - following) * (1 - favour);
}

/**
 * What a general's own troops are worth to him, 0–1: the share of the army's divisions he commands, as far as the army
 * follows its commanders and not the state – what is left of its loyalty to the state (engine/politics.ts loyaltyOf, the army
 * pillar; as in figureGuard, 60 where the state keeps none). A loyal army gives up its marshals. Zhukov, who had answered at
 * the June 1957 plenum that "not even a tank will leave its position without my order" and so carried it for Khrushchev
 * against the Anti-Party Group, was relieved of the defence ministry and removed from the Presidium on 26 October 1957, the
 * day he came back from nine days in Yugoslavia and eight in Albania, and was expelled from the Central Committee, announced
 * on 2 November, with the press stressing the party's superiority over the army; no move by the army for him is recorded. An
 * army that no longer follows the state follows its generals. Sources: Foreign Relations of the United States 1955–1957,
 * vol. XXIV, doc. 83 (NSC memorandum of discussion, 31 October 1957); "Georgy Zhukov", Wikipedia, "Fall from power".
 */
function commandFollowing(state: GameState, target: Target): number {
  const formations = state.countries[state.player]?.arsenal?.organisation?.formations ?? [];
  const total = formations.reduce((n, f) => n + f.divisions, 0);
  const mine = formations.filter((f) => f.commander && samePerson(f.commander, target.name)).reduce((n, f) => n + f.divisions, 0);
  if (!total || !mine) return 0;
  const army = state.politics ? loyaltyOf(state.politics).army : 60;
  return clamp((mine / total) * (1 - army / 100), 0, 1);
}

/** What the organs' power at its fullest adds to the force a loyal service brings: half – the half-width of the reach's own scale (1.5 − reach). */
const ORGANS_EDGE = 0.5;

/** The security posts, and the force each commands. */
const SECURITY_FORCE: Partial<Record<OfficialPost, Pillar>> = { interior: "police", intelligence: "security" };

/**
 * How much force the service brings against the target, 0–1: how loyal the force it commands is (the police for the interior
 * ministry, the security services for intelligence) – and the army's, where the service is the target's own: where he heads
 * the security posts or his faction does, the police or the secret service is not what takes him, the army must – and the army
 * moves on the leader's word, not a minister's: with no backing there is nothing behind the case (0). The target's whole guard
 * is scaled by it: 1.5 − reach. The organs' practice adds to what they bring (ORGANS_EDGE): the power they have already taken
 * (`repressions.power`, the same that cows the courts, COURTS_COWED) makes a loyal service stronger by up to half again – a
 * disloyal one gains nothing by it, and the army is not the organs. The bounds are the scale's own: the chances are made for a service of middling
 * competence and loyalty (MEASURE_BASE), reach 0.5, which leaves the guard as it is; a wholly loyal service takes half of it
 * away, a wholly disloyal one adds half again – no more: whatever the guard, the case's chance stays between its floor and its
 * ceiling (0.2–0.97).
 */
function serviceReach(state: GameState, target: Target, factions: Faction[], post: OfficialPost | undefined, backed: boolean): number {
  if (!state.politics) return 0.5;
  const loyalty = loyaltyOf(state.politics);
  const held = factionOf(factions, target.name)?.ministries ?? [];
  const theirs = (target.kind === "official" && target.ref in SECURITY_FORCE) || held.some((m) => m === "interior" || m === "intelligence");
  if (theirs && !backed) return 0;
  const pillar: Pillar = theirs ? "army" : (post && SECURITY_FORCE[post]) || "security";
  const force = clamp(loyalty[pillar] / 100, 0, 1);
  if (theirs) return force;
  return clamp(force * (1 + ORGANS_EDGE * clamp((state.repressions?.power ?? 0) / COURTS_COWED, 0, 1)), 0, 1);
}

/** What guards a figure beyond anyone's own caution: a republic's or a rising's leader has their own people, and the army's reluctance to move for the state against them. */
function figureGuard(state: GameState, target: Target): number {
  if (!target.ref) return 0;
  const army = state.politics ? loyaltyOf(state.politics).army : 60;
  return OWN_GUARD + clamp((55 - army) / 100, 0, ARMY_ASIDE);
}

/** How likely a victim becomes a martyr: the measure, their following, and how far the news travels under the police state. */
export function martyrChance(state: GameState, target: Target, measure: RepressionMeasure, police = policeState(state)): number {
  let fame = 0.3;
  if (target.kind === "figure") fame = target.ref ? 0.9 : 0.5;
  if (target.kind === "party") fame = clamp((state.politics?.parties.find((p) => p.id === target.ref)?.support ?? 0) / 20, 0.2, 1);
  else if (target.kind === "protest") fame = clamp((state.protests?.find((p) => p.id === target.ref)?.support ?? 30) / 50, 0.2, 1);
  else if (target.kind === "general") fame = 0.5;
  else if (target.kind === "deputy") fame = 0.15;
  return clamp(MARTYR[measure] * fame * Math.max(0.3, 1 - 0.6 * police), 0, 0.9);
}

/** The provinces history's event falls on that its perpetrator holds, with their weight; and the share of the whole it holds. */
function eventLand(state: GameState, map: Record<string, MapRegion>, ev: HistoricCrime, by: string): { weights: Record<string, number>; share: number } {
  const where = ev.where;
  const shares = where.adm0 && !Array.isArray(where.adm0) ? where.adm0 : undefined;
  const codes = where.adm0 ? (Array.isArray(where.adm0) ? where.adm0 : Object.keys(where.adm0)) : undefined;
  const all = new Map<string, number>();
  const held = new Map<string, number>();
  const byCode = new Map<string, number>();
  for (const [id, r] of Object.entries(state.regions)) {
    const m = map[id];
    if (!m) continue;
    // On a finer map a part of a province goes by its own name ("Pontic-Caspian steppe (Saratov)"): it is matched by the standard province it lies in.
    const named = !where.names || where.names.test(m.name) || Boolean(m.was && map[m.was] && where.names.test(map[m.was].name));
    const inside = (codes ? codes.includes(m.adm0) : true) && named && (where.hist ? where.hist.includes(m.hist) : true);
    if (!inside || (!codes && !where.names && !where.hist)) continue;
    const pop = peopleIn(r, m);
    all.set(id, pop);
    if (shares) byCode.set(m.adm0, (byCode.get(m.adm0) ?? 0) + pop);
    if (countsFor(r) === by) held.set(id, pop);
  }
  const weights: Record<string, number> = {};
  if (shares) {
    // Each country's part of the toll, among its provinces the perpetrator holds by their people.
    const total = Object.values(shares).reduce((s, x) => s + x, 0) || 1;
    let got = 0;
    for (const [id, pop] of held) {
      const code = map[id].adm0;
      const w = ((shares[code] ?? 0) / total) * (pop / (byCode.get(code) || 1));
      if (w > 0) weights[id] = w;
      got += w;
    }
    return { weights, share: got };
  }
  const sum = [...all.values()].reduce((s, x) => s + x, 0);
  const got = [...held.values()].reduce((s, x) => s + x, 0);
  for (const [id, pop] of held) weights[id] = sum > 0 ? pop / sum : 0;
  return { weights, share: sum > 0 ? got / sum : 0 };
}

/** Where the deported are sent: the perpetrator's emptiest provinces, in the given countries where it holds any. */
function destinations(state: GameState, map: Record<string, MapRegion>, by: string, exclude: Set<string>, into?: string[], among?: readonly string[]): string[] {
  const own = Object.entries(state.regions).filter(([id, r]) => countsFor(r) === by && r.owner === by && !exclude.has(id) && map[id] && map[id].area > 0 && peopleIn(r, map[id]) > 0);
  // The provinces the order itself names come first, then history's lands for the event.
  const named = among?.length ? own.filter(([id]) => among.includes(id)) : [];
  const preferred = named.length ? named : into?.length ? own.filter(([id]) => into.includes(map[id].adm0)) : [];
  const pool = preferred.length ? preferred : own;
  return pool
    .sort((a, b) => peopleIn(a[1], map[a[0]]) / map[a[0]].area - peopleIn(b[1], map[b[0]]) / map[b[0]].area || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([id]) => id);
}

/**
 * The share of its own people a state's police and trains can uproot in a
 * month – the NKVD at its height moved half a million in a month of 1944 –
 * up to a quarter's worth in one period and in any twelve months, and four
 * times as many where they are only driven over a border.
 */
const UPROOT_MONTH = 0.003;
/** Of the deported, the share that dies on the way and in the first months, by year: one in seven in the 1940s, far fewer now. */
const DEPORT_DEATHS: [number, number][] = [
  [1914, 0.15],
  [1955, 0.15],
  [1990, 0.06],
  [2025, 0.04],
];

/** A toll spread over provinces by their weights, never more than most of a province's people. */
function spreadOver(state: GameState, map: Record<string, MapRegion> | null, weights: Record<string, number>, total: number, cap = 0.9): Record<string, number> {
  const sum = Object.values(weights).reduce((s, x) => s + x, 0);
  const out: Record<string, number> = {};
  if (sum <= 0 || total <= 0) return out;
  for (const [id, w] of Object.entries(weights)) {
    const pop = peopleIn(state.regions[id], map?.[id]);
    const v = Math.min((total * w) / sum, pop * cap);
    if (v > 0) out[id] = round3(v);
  }
  return out;
}

const sumOf = (r: Record<string, number>) => Object.values(r).reduce((s, x) => s + x, 0);

/** The players' own provinces as weights by their people. */
const byPeople = (state: GameState, map: Record<string, MapRegion> | null, ids: string[]) => Object.fromEntries(ids.map((id) => [id, Math.max(0.001, peopleIn(state.regions[id], map?.[id]))]));

/** A mass measure the player ordered, decided down the chain of command: its toll this period, or the refusal. */
function castOrderedCrime(state: GameState, map: Record<string, MapRegion> | null, rec: Extract<Recognised, { kind: "crime" }>, index: number, player: boolean): CrimeCast {
  const years = STEP_YEARS[state.step];
  const executor = player ? undefined : crimeExecutor(state, rec.crime);
  const base: MassCrime = {
    id: `m${state.turn}-${index + 1}`,
    kind: rec.crime,
    by: state.player,
    who: whoOf(rec, map),
    toll: 0,
    origin: "player",
    status: "done",
    ...(player ? { executor: state.role?.person?.name ?? "", player: true } : executor ? { executor: executor.name } : {}),
    since: state.date,
    turn: state.turn,
  };
  const cast: CrimeCast = { n: rec.n, record: base, dead: {}, taken: {}, arrive: {}, places: rec.places, ...(rec.institution ? { institution: rec.institution } : {}), first: true, ...(executor ? { executorPost: executor.post } : {}), line: "" };
  const refusal = chainRefusal(state, rec.crime, executor, player);
  if (dice(state, `crime:${rec.n}:refuse`) < refusal) {
    const free = FREE.includes(regimeNow(state));
    cast.record = { ...base, status: "refused" };
    cast.refuser = free ? undefined : executor?.name;
    cast.line = `${KIND_EN[rec.crime]} ordered by the government (${rec.who}): ${free ? "parliament, the courts and the army REFUSED – nothing was done" : `REFUSED down the chain of command${executor ? ` by ${executor.name}` : " by the officers told to do it"} – nothing was done`}`;
    return cast;
  }
  const ids = rec.places;
  const pop = ids.reduce((s, id) => s + peopleIn(state.regions[id], map?.[id]), 0);
  if (rec.crime === "deportation") {
    // Where the order says: its own provinces there, or across the border into the country it names; else the state's emptiest land.
    const abroad = rec.abroad && map ? Object.entries(state.regions).filter(([id, r]) => countsFor(r) === rec.abroad && map[id]).map(([id]) => id) : [];
    const into = abroad.length ? abroad : map ? destinations(state, map, state.player, new Set(ids), undefined, rec.into) : [];
    if (abroad.length) cast.abroad = rec.abroad;
    // Most of the provinces' people, as far as the state's own size and the period let it uproot them – a count of its own each
    // time, where a flat ceiling gave "1.5 million deported, 225 thousand dead" for Western Ukraine in 1939 and for Moscow in 2022.
    const nation = Object.entries(state.regions).reduce((s, [id, r]) => s + (countsFor(r) === state.player ? peopleIn(r, map?.[id]) : 0), 0);
    const month = nation * UPROOT_MONTH * (abroad.length ? 4 : 1);
    // A quarter's worth is also all a year allows, however many orders give it: what was moved in the last twelve months is taken
    // from it (twelve monthly orders moved four times one yearly order's), and a state that has spent it moves a trickle.
    const yearAgo = `${Number(state.date.slice(0, 4)) - 1}${state.date.slice(4)}`;
    const lately = (state.repressions?.crimes ?? []).reduce((s, c) => s + (c.kind === "deportation" && c.by === state.player && c.since > yearAgo ? (c.moved ?? 0) : 0), 0);
    // Below a week, the week's reach pro rata (engine/turnTime.ts).
    const reach = Math.max(turnFloor(0.05 * month, years), Math.min(month * Math.min(3, monthsAtLeast(years * 12, 0.5)), 3 * month - lately));
    cast.taken = spreadOver(state, map, byPeople(state, map, ids), Math.min(reach, pop * 0.6));
    const dying = byYear(DEPORT_DEATHS, yearOf(state.date));
    cast.arrive = spreadOver(state, map, byPeople(state, map, into), sumOf(cast.taken) * (1 - dying), 10);
    cast.record = { ...base, toll: round1(sumOf(cast.taken) * dying), moved: round1(sumOf(cast.taken)) };
    cast.line = `${crimeLine(cast.record, ids, map, `ordered by the government${player ? " and carried out by the player's own ministry" : executor ? `, carried out by ${executor.name}'s ministry` : ""}`, rec.institution)}; ${
      cast.abroad
        ? `they were driven across the border into ${en(state.countries[cast.abroad]?.name) || cast.abroad} [${cast.abroad}]`
        : into.length && map
          ? `they were sent to ${into.slice(0, 3).map((id) => map[id]?.name ?? id).join(", ")}`
          : "they were scattered"
    }. The people moved and the dead are the engine's, already counted: give none of them in "population"`;
    return cast;
  } else if (rec.crime === "famine") {
    // Requisitions starve the countryside over months: the toll comes in full over half a year.
    const named = ids.length < 40;
    const toll = Math.min(4000, pop * (named ? 0.08 : 0.025) * Math.min(1, years * 2));
    cast.dead = spreadOver(state, map, byPeople(state, map, ids), toll, 0.3);
    cast.record = { ...base, toll: round1(sumOf(cast.dead)) };
  } else if (rec.crime === "massacre") {
    cast.dead = spreadOver(state, map, byPeople(state, map, ids), Math.min(300, pop * 0.03), 0.2);
    cast.record = { ...base, toll: round1(sumOf(cast.dead)) };
  } else {
    // A purge: arrests across the country, two in five of them shot; in full over a quarter.
    const own = Object.entries(state.regions).filter(([, r]) => countsFor(r) === state.player).map(([id]) => id);
    const nation = own.reduce((s, id) => s + peopleIn(state.regions[id], map?.[id]), 0);
    const held = Math.min(1500, nation * 0.003 * Math.min(1, years * 4));
    cast.dead = spreadOver(state, map, byPeople(state, map, own), held * 0.4, 0.05);
    cast.record = { ...base, toll: round1(sumOf(cast.dead)), held: round1(held) };
  }
  cast.line = crimeLine(cast.record, ids, map, `ordered by the government${player ? " and carried out by the player's own ministry" : executor ? `, carried out by ${executor.name}'s ministry` : ""}`, rec.institution);
  return cast;
}

const INSTITUTION: Record<"army" | "party" | "state", Localized> = {
  army: { en: "the army's officers", ru: "командиры армии", uk: "командири армії" },
  party: { en: "the party", ru: "партия", uk: "партія" },
  state: { en: "the state apparatus and the country", ru: "госаппарат и страна", uk: "держапарат і країна" },
};
const COUNTRYSIDE: Localized = { en: "the countryside", ru: "деревня", uk: "село" };

/** Whom an ordered measure falls on, in the three languages: the provinces it names, the institution a purge goes through, the countryside. */
function whoOf(rec: Extract<Recognised, { kind: "crime" }>, map: Record<string, MapRegion> | null): Localized {
  if (rec.crime === "purge") return INSTITUTION[rec.institution ?? "state"];
  if (!map || !rec.places.length || rec.places.length > 6) return rec.crime === "famine" ? COUNTRYSIDE : { en: rec.who, ru: rec.who, uk: rec.who };
  const list = (pick: (r: MapRegion) => string) => rec.places.map((id) => (map[id] ? pick(map[id]) : id)).join(", ");
  return { en: list((r) => r.name), ru: list((r) => r.ru ?? r.name), uk: list((r) => r.uk ?? r.name) };
}

/** A crime's fixed line: what was done, to whom, where, its toll. */
function crimeLine(c: MassCrime, places: string[], map: Record<string, MapRegion> | null, how: string, institution?: string): string {
  const list = places.length && map ? `${places.slice(0, 4).map((id) => map[id]?.name ?? id).join(", ")}${places.length > 4 ? ` and ${places.length - 4} more provinces` : ""}` : "";
  const where = list ? ` in ${list}` : "";
  const what =
    c.kind === "deportation"
      ? `about ${people(c.moved ?? 0)} people deported${list ? ` from ${list}` : ""}; about ${people(c.toll)} died on the way and in the first months`
      : c.kind === "purge"
        ? `${institution === "army" ? "the army's officers" : institution === "party" ? "the party" : "the state and the country"} purged: about ${people(c.held ?? 0)} arrested, about ${people(c.toll)} shot`
        : c.kind === "massacre"
          ? `about ${people(c.toll)} people killed${where}`
          : `grain and food requisitioned${where}: about ${people(c.toll)} dead of hunger`;
  return `${KIND_EN[c.kind]} (${en(c.who)}) ${how}: ${what}`;
}

/** History's events of a government that are due, or under way, within the next `years`: for the player who may stop them, and the game master. */
export function ownHistory(state: GameState, years = 1, by = state.player): { event: HistoricCrime; ongoing: boolean }[] {
  if (state.mode !== "historical") return [];
  const until = new Date(Date.parse(state.date) + years * 365.25 * DAY).toISOString().slice(0, 10);
  const marks = state.repressions?.history ?? {};
  return HISTORIC_CRIMES.filter((ev) => ev.by.find((t) => state.countries[t]) === by && ev.to >= state.date && ev.from <= until && !["stopped", "done", "moot"].includes(marks[ev.id] ?? "") && fits(state, ev, by)).map((event) => ({
    event,
    ongoing: event.from < state.date,
  }));
}

/** Whether the government that did it stands as it did: governed so, led by the same man. */
function fits(state: GameState, ev: HistoricCrime, by: string): boolean {
  const c = state.countries[by];
  if (!c || c.dormant) return false;
  const regime = by === state.player ? regimeNow(state) : c.domestic?.regime;
  if (ev.regimes && (!regime || !ev.regimes.includes(regime))) return false;
  if (ev.leader && !ev.leader.test(`${leaderName(state, by)} ${c.leader ?? ""}`)) return false;
  return true;
}

/** History's events this period, for every government: their part of the toll, where it falls, and the player's word on their own. */
function castHistory(state: GameState, map: Record<string, MapRegion> | null, to: string, span: { from: string; to: string }, commands: Recognised[], answers: DemandAnswer[], out: RepressionCast): void {
  if (state.mode !== "historical" || !map) return;
  const marks = state.repressions?.history ?? {};
  const records = new Map((state.repressions?.crimes ?? []).map((c) => [c.id, c]));
  for (const ev of HISTORIC_CRIMES) {
    // A minister's answer is due for an event whose days have passed while the leader waited: it happens now, in full.
    const answer = answers.find((a) => a.demand.history === ev.id);
    if (ev.from >= span.to || (ev.to < span.from && !answer) || ["stopped", "done", "moot"].includes(marks[ev.id] ?? "")) continue;
    const by = ev.by.find((t) => state.countries[t]);
    if (!by || !fits(state, ev, by)) continue;
    const mine = by === state.player;
    const command = mine ? commands.find((c): c is Extract<Recognised, { kind: "history" }> => c.kind === "history" && c.id === ev.id) : undefined;
    const id = `h:${ev.id}`;
    const record = records.get(id);
    if (command?.how === "stopped") {
      out.history.push({ id: ev.id, how: "stopped", n: command.n });
      continue;
    }
    if (command?.how === "harsher") out.history.push({ id: ev.id, how: "harsher", n: command.n });
    const land = eventLand(state, map, ev, by);
    if (!record && land.share < 0.2) {
      // The government does not hold the land it fell on: it does not happen.
      out.history.push({ id: ev.id, how: "stopped", n: 0 });
      continue;
    }
    // A minister of the security services is ordered to do it, and answers by the next turn: it waits for the answer.
    if (mine && securityMinister(state) && !record && !answer) {
      if (!(state.repressions?.demands ?? []).some((d) => d.history === ev.id)) {
        out.demands.push({ id: `d${state.turn}-${ev.id}`, by: leaderName(state, by), name: ev.id, measure: ev.kind, history: ev.id, title: en(ev.name), since: to, turn: state.turn + 1 });
      }
      continue;
    }
    const start = ev.from > span.from ? ev.from : span.from;
    const end = nextDay(ev.to) < span.to ? nextDay(ev.to) : span.to;
    const late = Boolean(answer && !record && ev.to < span.to);
    const part = late ? 1 : clamp(days(start, end) / Math.max(1, days(ev.from, nextDay(ev.to))), 0, 1);
    const harsher = mine && (ev.kind === "deportation" || ev.kind === "purge") && (marks[ev.id] === "harsher" || command?.how === "harsher");
    const scale = part * Math.min(1, land.share) * (harsher ? 1.5 : 1);
    const toll = ev.toll * scale;
    const moved = (ev.moved ?? 0) * scale;
    const held = (ev.held ?? 0) * scale;
    const cast: CrimeCast = { record: {} as MassCrime, dead: {}, taken: {}, arrive: {}, places: Object.keys(land.weights), first: !record, line: "" };
    if (ev.kind === "deportation") {
      cast.taken = spreadOver(state, map, land.weights, moved);
      const taken = sumOf(cast.taken);
      const dying = moved > 0 ? (toll * taken) / moved : toll;
      if (!ev.abroad) {
        const into = destinations(state, map, by, new Set(cast.places), ev.into);
        cast.arrive = spreadOver(state, map, byPeople(state, map, into), Math.max(0, taken - dying), 10);
      }
      cast.record = { id, kind: ev.kind, by, who: ev.who, toll: round3(dying), moved: round3(taken), origin: "history", status: "done", since: record?.since ?? state.date, turn: record?.turn ?? state.turn } as MassCrime;
    } else {
      cast.dead = spreadOver(state, map, land.weights, toll, ev.kind === "purge" ? 0.05 : 0.5);
      cast.record = { id, kind: ev.kind, by, who: ev.who, toll: round3(sumOf(cast.dead)), ...(held ? { held: round3(held) } : {}), origin: "history", status: "done", since: record?.since ?? state.date, turn: record?.turn ?? state.turn } as MassCrime;
    }
    const over = nextDay(ev.to) <= span.to || late;
    cast.record.status = over ? "done" : "ongoing";
    if (harsher) cast.record.harsher = true;
    if (mine) {
      const obeyed = answer?.answer === "obeyed";
      const hand = obeyed ? state.role?.person?.name : crimeExecutor(state, ev.kind)?.name;
      if (hand) cast.record.executor = hand;
      if (obeyed) cast.record.player = true;
    }
    cast.line = crimeLine(cast.record, cast.places, map, `– history's course${mine ? " under the player's government" : ` in ${en(state.countries[by]?.name)}`}: ${en(ev.name)}${harsher ? ", ordered harsher" : ""}${over ? "" : ", still going on"}`);
    out.crimes.push(cast);
  }
}

/** The leader's demand on a security minister this period, if the dice bring one: his enemy, and how hard. */
function castDemand(state: GameState, to: string): RepressionDemand | undefined {
  if (!securityMinister(state) || (state.repressions?.demands ?? []).some((d) => !d.history)) return undefined;
  const regime = regimeNow(state);
  const yearly = (DEMAND_YEAR[regime] ?? 0) * (0.5 + policeState(state));
  if (!yearly || dice(state, "demand") >= overYears(yearly, STEP_YEARS[state.step])) return undefined;
  const targets = targetsOf(state);
  const deadly = regime !== "military" && (state.politics?.laws?.deathPenalty ?? "applied") === "applied";
  const plotters = new Set(cabinetPlots(state).filter((p) => p.known).flatMap((p) => p.cabinet.members));
  const officials = targets.filter((t) => t.kind === "official" || t.kind === "deputy");
  const pick =
    officials.find((t) => plotters.has(t.name)) ??
    officials
      .map((t) => ({ t, s: standing((state.officials ?? []).find((o) => o.name === t.name) ?? (state.deputies ?? []).find((d) => d.name === t.name) ?? { loyalty: 3 }) }))
      .filter((x) => x.s <= 2.5)
      .sort((a, b) => a.s - b.s || a.t.name.localeCompare(b.t.name))[0]?.t ??
    targets.find((t) => t.kind === "party" && state.politics?.parties.some((p) => p.id === t.ref && (p.status === "underground" || p.status === "banned"))) ??
    targets.find((t) => t.kind === "protest" && state.protests?.some((p) => p.id === t.ref && (p.stage === "riot" || p.stage === "uprising")));
  if (!pick) return undefined;
  const measure: RepressionMeasure = plotters.has(pick.name) ? (deadly ? "execution" : "trial") : pick.kind === "official" || pick.kind === "deputy" ? "trial" : "arrest";
  return { id: `d${state.turn}`, by: leaderName(state, state.player), name: pick.name, target: pick.kind, ...(pick.title ? { title: pick.title } : {}), measure, since: to, turn: state.turn + 1 };
}

/**
 * The government's word on the minister's orders of the turn (engine/figures.ts castApprovals), the harder to get for an order
 * that names someone the leader must reckon with: his favourite, the man of a faction that holds the levers of force, a general
 * the army follows – their standing (targetStanding, the leader's favour counting in full: it is he who is asked) withholds up
 * to half of the word (WORD_WITHHELD). One place for the prompt and the turn, so the story and the engine hear the same word;
 * `recognised`, the period's orders already read, saves reading them again – the standing is the same whatever the map.
 */
export function approvalsFor(state: GameState, orders: readonly string[], recognised?: readonly Recognised[]): boolean[] {
  const drags: number[] = [];
  if (state.role?.kind === "minister" && orders.length) for (const rec of recognised ?? recognise(state, orders, null)) if (rec.kind === "case") drags[rec.n - 1] = wordDrag(state, rec.target);
  return castApprovals(state, [...orders], drags);
}

/** How much of the leader's word an order against this target loses, 0–1: the target's standing as the leader himself must reckon with it – his favour counts in full. */
export function wordDrag(state: GameState, target: Target): number {
  return targetStanding(state, target, false, factionsOf(state));
}

/**
 * Everything the engine decides this period about repressions and crimes,
 * before the turn is written: the cases and mass measures the orders ask
 * for, the leader's demands and the player's answers, rehabilitations,
 * history's course, and the dangers to the player. Pure: the same state and
 * orders give the same cast.
 */
export function castRepressions(state: GameState, orders: readonly string[] = [], map: Record<string, MapRegion> | null = null): RepressionCast {
  if (!state.countries[state.player]) return EMPTY;
  const out: RepressionCast = { cases: [], crimes: [], crackdowns: [], demands: [], answers: [], rehab: [], history: [], verdicts: [], operations: [], notes: [], inquiries: [], files: [] };
  const to = new Date(Date.parse(state.date) + STEP_YEARS[state.step] * 365.25 * DAY).toISOString().slice(0, 10);
  const recognised = recognise(state, orders, map);
  const regime = regimeNow(state);
  const minister = state.role?.kind === "minister";
  // A minister's own orders stand only where the leader accepts them (engine/figures.ts).
  const approvals = minister ? approvalsFor(state, orders, recognised) : [];
  const approved = (n: number) => !minister || approvals[n - 1] !== false;
  let index = 0;

  // The leader's orders to the player: answered this period, or ignored.
  for (const d of state.repressions?.demands ?? []) {
    if (d.turn > state.turn) continue;
    const a = recognised.find((r): r is Extract<Recognised, { kind: "answer" }> => r.kind === "answer" && r.demand === d.id);
    out.answers.push({ demand: d, answer: a ? (a.obey ? "obeyed" : "refused") : "ignored", ...(a ? { n: a.n } : {}) });
    if (a) out.verdicts.push({ n: a.n, result: "success" });
  }
  for (const a of out.answers) {
    if (a.answer === "refused" && dice(state, "refusal-arrest") < (REFUSE_ARREST[regime] ?? 0) * ((state.role?.standing?.influence ?? 45) < 40 ? 2 : 1)) out.playerArrested = "refusal";
    if (a.demand.history) continue;
    const target = targetsOf(state).find((t) => samePerson(t.name, a.demand.name));
    if (!target) continue;
    const c = castCase(state, target, a.demand.measure as RepressionMeasure, "leader", index++, { n: a.n, player: a.answer === "obeyed" });
    out.cases.push(c);
    if (a.n && a.answer === "obeyed") out.verdicts = out.verdicts.map((v) => (v.n === a.n ? { n: a.n, result: c.record.result === "done" ? "success" : "failed" } : v));
  }

  for (const rec of recognised) {
    if (rec.kind === "case") {
      if (!approved(rec.n)) continue;
      const c = castCase(state, rec.target, rec.measure, "player", index++, { n: rec.n, player: minister, approved: minister });
      out.cases.push(c);
      out.verdicts.push({ n: rec.n, result: c.record.result === "done" ? "success" : "failed" });
    } else if (rec.kind === "crime") {
      if (!approved(rec.n)) continue;
      const c = castOrderedCrime(state, map, rec, index++, minister);
      out.crimes.push(c);
      out.verdicts.push({ n: rec.n, result: c.record.status === "refused" ? "failed" : "success" });
    } else if (rec.kind === "past") {
      out.notes.push({ n: rec.n, line: `${ORDERED_EN[rec.measure]} of ${rec.name} ordered, but ${rec.name} is ${PAST_EN[rec.fate]} already – the order has nothing to act on: NOT CARRIED OUT. No court, prosecutor or service was asked and none refused: say only that the order came too late` });
      out.verdicts.push({ n: rec.n, result: "failed" });
    } else if (rec.kind === "inquiry") {
      out.inquiries.push({ n: rec.n, name: rec.name, line: fileFinding(state, rec.name) ?? inquiryFinding(state, rec.name) });
      out.verdicts.push({ n: rec.n, result: "success" });
    } else if (rec.kind === "unclear") {
      out.notes.push({ n: rec.n, line: `${KIND_EN[rec.crime]} ordered, but the order names no land the state holds to take the people from – NOT CARRIED OUT, nobody was moved: the order did not say from where (what it names is where they were to be sent, or land that is not the state's). Say so in the order's note, and tell of no deportation` });
      out.verdicts.push({ n: rec.n, result: "failed" });
    } else if (rec.kind === "crackdown") {
      if (!approved(rec.n)) continue;
      const protest = state.protests?.find((p) => p.id === rec.protest);
      // One move on a crowd a turn: the first order named stands.
      if (!protest || out.crackdowns.some((c) => c.protest === rec.protest)) continue;
      const c = castCrackdown(state, protest, rec.measure, rec.n);
      out.crackdowns.push(c);
      out.verdicts.push({ n: rec.n, result: c.result === "done" ? "success" : "failed" });
    } else if (rec.kind === "rehab") {
      out.rehab.push({ cases: rec.cases, n: rec.n, by: "player" });
      out.verdicts.push({ n: rec.n, result: "success" });
    } else if (rec.kind === "history") out.verdicts.push({ n: rec.n, result: "success" });
    else if (rec.kind === "file") {
      const f = state.files?.find((x) => x.id === rec.id);
      if (f) out.files.push({ id: f.id, name: f.name, how: "stopped", n: rec.n });
      out.verdicts.push({ n: rec.n, result: "success" });
    }
  }

  // A special operation against a named person is the engine's as an order is: the service acts once, as the operation starts
  // or the government changes its terms, and the operation ends with what came of it (done, or failed).
  if (inPlay(state) && (leads(state) || securityMinister(state))) {
    let within: { tag: string; name: string }[] | undefined;
    for (const d of state.directives ?? []) {
      const o = d.operation;
      if (!o) continue;
      const last = [...(state.repressions?.cases ?? [])].reverse().find((c) => c.operation === d.id);
      if (last && !(d.revised && d.revised > last.date)) continue;
      const text = `${o.name}. ${o.target}. ${o.goal}. ${o.means}`;
      const measure = NEGATION.test(text) ? undefined : measureIn(text);
      if (!measure) continue;
      within ??= leadersWithin(state, map);
      const target = targetsOf(state).find((t) => names(text, surnameStems(t.name))) ?? figureIn(`: ${o.target}`, state, within) ?? figureIn(text, state, within);
      // An order of the same turn against the same person already decides it; so does the record, for one past the measure's reach.
      if (!target || out.cases.some((c) => samePerson(c.target.name, target.name)) || pastReach(state, target.name, measure)) continue;
      const c = castCase(state, target, measure, "player", index++, { operation: d.id, player: minister });
      out.cases.push(c);
      out.operations.push({ id: d.id, ministry: d.ministry, status: c.record.result === "done" ? "done" : "failed" });
    }
  }

  // History's events take the days from the period's first to its end, as ever; a turn shorter than a day takes those it
  // covers (calendar.ts turnDays), each whole, by the first turn that covers part of it.
  const days = turnDays(state);
  const span = subDay(state.step) ? { from: nextDay(days.from), to: nextDay(days.to) } : { from: state.date, to };
  castHistory(state, map, to, span, recognised, out.answers, out);

  // The cases the organs opened that have ripened strike now, as the service's own act – the engine's dice decide how they go; those whose
  // target is gone or whose chief has left lapse (engine/files.ts). One stopped by the government's order is closed above.
  const stopped = new Set(out.files.map((f) => f.id));
  const { due, lapsed } = filesDue({ files: (state.files ?? []).filter((f) => !stopped.has(f.id)), officials: state.officials }, to, out.cases.map((c) => c.target.name));
  for (const f of lapsed) out.files.push({ id: f.id, name: f.name, how: "lapsed" });
  for (const f of due) {
    const target = targetsOf(state).find((t) => samePerson(t.name, f.name));
    if (!target) {
      out.files.push({ id: f.id, name: f.name, how: "lapsed" });
      continue;
    }
    const chief = f.chief ? state.officials?.find((o) => samePerson(o.name, f.chief!)) : undefined;
    out.cases.push(castCase(state, target, "arrest", "service", index++, { ...(chief ? { executor: chief } : {}), ...(f.cause ? { cause: f.cause } : {}), ...(f.why ? { why: f.why } : {}) }));
    out.files.push({ id: f.id, name: f.name, how: "struck" });
  }

  // A new demand from the leader, for the next turn.
  const demand = castDemand(state, to);
  if (demand) out.demands.push(demand);

  // The organs grown too strong: the leader turns on their chief (Yagoda, Yezhov) – on the player, when he is that chief.
  const power = state.repressions?.power ?? 0;
  const years = STEP_YEARS[state.step];
  if (!leads(state) && !FREE.includes(regime) && power >= DANGEROUS_POWER && dice(state, "purger") < overYears((power - 50) / 150, years)) {
    if (securityMinister(state)) out.playerArrested ??= "power";
    else {
      const chief = officialAt(state, "intelligence") ?? officialAt(state, "interior");
      const target = chief && targetsOf(state).find((t) => samePerson(t.name, chief.name));
      if (target) out.cases.push(castCase(state, target, (state.politics?.laws?.deathPenalty ?? "applied") === "applied" ? "execution" : "trial", "leader", index++, { certain: true, cause: { kind: "standing" } }));
    }
  }
  // A thaw: a new leader clears the predecessor's victims, and may ask the executioner to answer for them (Beria, 1953).
  const now = leaderName(state, state.player);
  const old = (state.repressions?.cases ?? []).filter((c) => c.result === "done" && !c.rehabilitated && c.leader && now && !samePerson(c.leader, now));
  if (!leads(state) && old.length && dice(state, "thaw") < overYears(THAW_YEAR * (FREE.includes(regime) ? 2 : 1), years)) {
    out.rehab.push({ cases: old.map((c) => c.id), by: "leader" });
    const complicity = state.repressions?.complicity ?? 0;
    if (state.role?.kind === "minister" && complicity >= 3 && old.some((c) => c.player) && !FREE.includes(regime) && dice(state, "thaw-arrest") < 0.6 * Math.min(1, complicity / 6)) out.playerArrested ??= "thaw";
  }
  return out;
}

// ——— The game master ———

/** One line on a demand, for the game master and the player. */
const demandEn = (d: RepressionDemand) =>
  d.history
    ? `to carry out ${d.title ?? d.name}`
    : `to have ${d.name}${d.title ? ` (${d.title})` : ""} ${d.measure === "execution" ? "tried and shot" : d.measure === "kill" ? "killed" : d.measure === "trial" ? "put on a show trial" : d.measure === "exile" ? "exiled" : "arrested"}`;

/**
 * The engine's repressions and crimes for the game master: the fixed lines
 * it must tell the story around, the leader's orders to the player, history's
 * course ahead, the organs' power, and the people the story must not bring
 * back. Nothing when there is nothing to say.
 */
export function describeRepressions(state: GameState, orders: readonly string[] = [], map: Record<string, MapRegion> | null = null): string[] {
  const cast = castRepressions(state, orders, map);
  const lines: string[] = [];
  const fixed = [
    ...cast.answers.map((a) => `- The leader's order ${demandEn(a.demand)}: the player ${a.answer === "obeyed" ? "OBEYED" : a.answer === "refused" ? "REFUSED" : "IGNORED it – someone else was given it"}${a.answer === "refused" ? "; the leader will not forget it" : ""}.`),
    ...cast.cases.map((c) => `- ${c.n ? `[order ${c.n}] ` : c.operation ? `[special operation ${c.operation}] ` : ""}${c.line}${c.operation ? `; the operation is over – report it ${c.record.result === "done" ? "done" : "failed"} in its ministry's directives` : ""}.`),
    ...cast.crimes.map((c) => `- ${c.n ? `[order ${c.n}] ` : ""}${c.line}.`),
    ...cast.notes.map((x) => `- [order ${x.n}] ${x.line}.`),
    ...cast.inquiries.map((q) => `- [order ${q.n}] THE INQUIRY into what was done to ${q.name} FOUND: ${q.line}. Tell the finding as it stands – an inquiry into the record never comes back empty – and whoever did it explains it so when asked.`),
    ...cast.crackdowns.map((c) => `- ${c.n ? `[order ${c.n}] ` : ""}${c.line}. Its size, its dead and whether it is over are the engine's this period: give no other for it in "protests".`),
    ...cast.rehab.map((r) => `- ${r.n ? `[order ${r.n}] ` : ""}REHABILITATED by ${r.by === "player" ? "the government" : "the new leader"}: ${r.cases.map((id) => state.repressions?.cases?.find((c) => c.id === id)?.name ?? id).join(", ")} – their names cleared, the survivors released.`),
    ...cast.files.filter((f) => f.how !== "struck").map((f) => `- ${f.n ? `[order ${f.n}] ` : ""}THE CASE the organs had open against ${f.name} ${f.how === "stopped" ? "is STOPPED by the government's word – the service drops it" : "has LAPSED – whoever led it or the target himself is no longer in place"}: write nothing of him taken for it.`),
    ...cast.history.filter((h) => h.n > 0).map((h) => `- [order ${h.n}] ${en(historicCrime(h.id)?.name)}: ${h.how === "stopped" ? "STOPPED by the government – it does not happen" : "ordered HARSHER by the government"}.`),
  ];
  if (cast.playerArrested) fixed.push(`- THE PLAYER IS ARRESTED this period – ${cast.playerArrested === "refusal" ? "for refusing the leader's order" : cast.playerArrested === "power" ? "the leader has turned on the security organs' over-mighty chief" : "the new leader makes the executioner of the old one's terror answer for it"}.`);
  if (fixed.length) {
    lines.push(
      "",
      "REPRESSIONS AND MASS CRIMES THIS PERIOD (decided and carried out by the engine, not by you; each line below is fixed: weave it into the story as it stands, never undo, soften or contradict it, never add to its numbers, and never bring back a person it removed; an order it answers gets the engine's verdict whatever its wording; the unrest, the pillars' loyalty and the parties' support these lines move are the engine's, already counted – do not move them again for them; tell it in the dry language of a report or an official communiqué, without graphic detail, and show what follows – fear, flight, silence, outrage abroad – in proportion):",
      ...fixed,
    );
  }
  for (const d of cast.demands) lines.push(`- THE LEADER ORDERS THE PLAYER ${demandEn(d)} – show the order given; the player answers by the next turn (obey or refuse), and either has its price.`);
  const open = (state.repressions?.demands ?? []).filter((d) => d.turn > state.turn);
  for (const d of open) lines.push(`- The leader's order waiting for the player's answer: ${demandEn(d)}.`);
  const ahead = leads(state) ? ownHistory(state, 0.5).filter((h) => !cast.crimes.some((c) => c.record.id === `h:${h.event.id}`) && !cast.history.some((x) => x.id === h.event.id)) : [];
  if (ahead.length) lines.push(`- History's course in the coming months, being prepared by the security organs (the player may stop it or order it harsher): ${ahead.map((h) => `${en(h.event.name)} (${en(h.event.who)}, from ${h.event.from.slice(0, 7)})`).join("; ")}.`);
  const power = state.repressions?.power ?? 0;
  if (power >= 40) {
    const chief = officialAt(state, "intelligence") ?? officialAt(state, "interior");
    lines.push(`- The security organs' power: ${Math.round(power)}/100${power >= DANGEROUS_POWER ? `${chief ? ` – their chief, ${chief.name},` : " – their chief"} has grown dangerous to the leader and to his colleagues` : ""}.`);
  }
  const gone = (state.repressions?.cases ?? []).filter((c) => c.result === "done" && !c.rehabilitated).slice(-12);
  if (gone.length) lines.push(`- Repressed and not cleared – never give them a post, a seat or a voice: ${gone.map((c) => `${c.name} (${c.measure === "execution" ? "shot" : c.measure === "kill" ? "killed" : c.measure === "exile" ? "exiled" : c.measure === "trial" ? "in the camps" : "under arrest"} ${c.date.slice(0, 7)})`).join(", ")}.`);
  if (lines.length && !fixed.length) lines.unshift("", "REPRESSIONS (kept by the engine):");
  return lines;
}

const DEPORTED_CAUSE = /deport|resettl|expel|expuls|forcibly|депорт|высел|выслан|переселен|принудительн|депорт|висел|переселен|примусов/i;

/**
 * The game master's losses of people without those the engine moved itself:
 * a deportation it carried out this period has taken its people from their
 * provinces and set the survivors down already, so a line that counts them
 * again – "Kazakhstan: 789 thousand fled (forcibly resettled…)" beside the
 * engine's own million and a half – is dropped.
 */
export function withoutDeported<T extends { cause: string }>(changes: T[], cast: RepressionCast): T[] {
  if (!cast.crimes.some((c) => c.record.kind === "deportation" && c.record.status !== "refused")) return changes;
  return changes.filter((c) => !DEPORTED_CAUSE.test(c.cause.replace(/ё/g, "е")));
}

/** The orders the engine decided carry its verdict, whatever the game master wrote: only the result, its note stays. */
export function enforceVerdicts(verdicts: OrderVerdict[] | undefined, cast: RepressionCast): OrderVerdict[] {
  if (!cast.verdicts.length) return verdicts ?? [];
  const out = (verdicts ?? []).map((v) => {
    const own = cast.verdicts.find((x) => x.n === v.n);
    return own ? { ...v, result: own.result } : v;
  });
  for (const own of cast.verdicts) if (!out.some((v) => v.n === own.n)) out.push({ n: own.n, result: own.result, note: "" });
  return out.sort((a, b) => a.n - b.n);
}

/** A crowd moved against: the protest as the engine left it, and the price. In place; after the turn's own word on the protests. */
function applyCrackdown(state: GameState, next: GameState, c: CrackdownCast, ctx: { to: string }, applied: AppliedChange[], rep: Repressions): void {
  applied.push({ kind: "crackdown", title: c.title, measure: c.measure, result: c.result, ...(c.killed ? { killed: c.killed } : {}), ...(c.detained ? { detained: c.detained } : {}), ...(c.ended ? { ended: true } : {}) });
  const at = (next.protests ?? []).find((p) => p.id === c.protest);
  const change = (edit: (p: Protest) => Protest) => {
    if (at && next.protests) next.protests = next.protests.map((p) => (p.id === c.protest ? edit(p) : p));
  };
  const bump = (p: Protest, key: "support" | "organisation", by: number, start: number) => Math.round(clamp((p[key] ?? start) + by, 0, 100));
  if (c.result !== "done") {
    // The order was refused: the force's nerve is gone, and the crowd takes heart.
    unrest(next, c.result === "split" ? 5 : 2);
    pillar(next, c.force, c.result === "split" ? -8 : -3);
    change((p) => ({ ...p, support: bump(p, "support", 5, 30), organisation: bump(p, "organisation", c.result === "split" ? 15 : 5, 50), ...(c.result === "split" ? { size: round1(p.size * 1.2), grew: round1(p.size * 0.2) } : {}) }));
    return;
  }
  const closed = !FREE.includes(regimeNow(state));
  const police = policeState(state);
  const sympathy = { disperse: 3, arrests: 4, troops: 8, fire: 15 }[c.measure];
  if (c.ended) {
    if (at && next.protests) {
      next.protests = next.protests.filter((p) => p.id !== c.protest);
      if (!next.protests.length) delete next.protests;
      applied.push({ kind: "protest", title: c.title, change: "dispersed" });
    }
  } else {
    change((p) => {
      const out: Protest = { ...p, size: c.left, grew: round1(c.left - p.size), support: bump(p, "support", sympathy, 30), organisation: bump(p, "organisation", c.measure === "arrests" ? -30 : c.measure === "fire" ? 10 : -10, 50) };
      if (c.killed) out.killed = (p.killed ?? 0) + c.killed;
      if (c.detained) out.detained = (p.detained ?? 0) + c.detained;
      // The police with batons send a riot back to a rally; the guns turn what is left into something harder.
      if (c.measure !== "fire" && (p.stage === "riot" || p.stage === "strike")) out.stage = "rally";
      return out;
    });
  }
  if (c.measure === "disperse") {
    unrest(next, c.killed ? 2 : 1);
    pillar(next, "police", -1);
    rulingSupport(next, -0.5);
  } else if (c.measure === "arrests") {
    unrest(next, 1);
    pillar(next, "elites", -1);
    rep.power = clamp((rep.power ?? 0) + 1, 0, 100);
  } else if (c.measure === "troops") {
    unrest(next, 3);
    pillar(next, "army", -3);
    pillar(next, "elites", -2);
    rulingSupport(next, -1.5);
    if (c.killed >= 10) worldReacts(state, next, next.player, 0.2, "atrocity", ctx.to, applied);
  } else {
    // A shooting: where the state's grip is hard, fear answers part of the anger; nowhere does it pay.
    unrest(next, (closed ? Math.max(1, 6 - Math.round(5 * police)) : 8) + (c.killed >= 100 ? 2 : 0));
    pillar(next, "army", -6);
    pillar(next, "elites", -5);
    pillar(next, "police", -2);
    rulingSupport(next, -3);
    rep.power = clamp((rep.power ?? 0) + 3, 0, 100);
    // A crime on the record: it may be tried after a fall.
    const index = (rep.crimes ?? []).length;
    rep.crimes = [...(rep.crimes ?? []), { id: `m${state.turn}-p${index + 1}`, kind: "massacre", by: next.player, who: c.title, toll: round2(c.killed / 1000), held: round2(c.detained / 1000), origin: "player", status: "done", since: ctx.to, turn: state.turn }];
    worldReacts(state, next, next.player, clamp(0.4 + c.killed / 500, 0.4, 1.5), "atrocity", ctx.to, applied);
  }
}

/** The special operations the engine decided end as it decided, whatever the ministry's word says of them. */
export function enforceOperations<T extends { ministry: AdvisorId; matter: string; directives: { id: string; status: "progress" | "done" | "failed"; note: string }[] }>(word: T[], cast: RepressionCast): T[] {
  if (!cast.operations.length) return word;
  let out = word.map((m) => ({ ...m, directives: m.directives.map((d) => {
    const own = cast.operations.find((o) => o.id === d.id);
    return own ? { ...d, status: own.status } : d;
  }) }));
  for (const own of cast.operations) {
    if (out.some((m) => m.directives.some((d) => d.id === own.id))) continue;
    const entry = { id: own.id, status: own.status, note: "" };
    const at = out.findIndex((m) => m.ministry === own.ministry);
    if (at >= 0) out = out.map((m, i) => (i === at ? { ...m, directives: [...m.directives, entry] } : m));
    else out = [...out, { ministry: own.ministry, matter: "", directives: [entry] } as T];
  }
  return out;
}

// ——— Applying it ———

function pillar(next: GameState, key: Pillar, delta: number): void {
  if (!next.politics || !delta) return;
  const l = loyaltyOf(next.politics);
  next.politics = { ...next.politics, loyalty: { ...l, [key]: Math.round(clamp(l[key] + delta, 0, 100)) } };
}

function unrest(next: GameState, delta: number): void {
  if (!next.politics || !delta) return;
  next.politics = { ...next.politics, unrest: Math.round(clamp(next.politics.unrest + delta, 0, 100)) };
}

/** The ruling party's support moved: what it loses goes to the others by their shares (equally when they have none), so the total stays 100. */
function rulingSupport(next: GameState, delta: number): void {
  const p = next.politics;
  const ruling = p?.parties.find((x) => x.status === "ruling");
  const others = p?.parties.filter((x) => x !== ruling) ?? [];
  if (!p || !ruling || !delta || !others.length) return;
  const moved = Math.max(-ruling.support + 0.5, delta) === delta ? -delta : ruling.support - 0.5;
  const base = others.reduce((s, x) => s + x.support, 0);
  next.politics = {
    ...p,
    parties: p.parties.map((x) => (x === ruling ? { ...x, support: round1(x.support - moved) } : { ...x, support: round1(x.support + moved * (base > 0 ? x.support / base : 1 / others.length)) })),
  };
}

/** Favour moved for people by name, ministers and deputies alike. */
function favour(next: GameState, deltas: Map<string, number>): void {
  if (!deltas.size) return;
  const move = <T extends Official>(o: T): T => (deltas.has(o.name) ? withFavour(o, deltas.get(o.name)!) : o);
  if (next.officials) next.officials = next.officials.map(move);
  if (next.deputies) next.deputies = next.deputies.map(move);
}

/** A crime's weight from which the condemning democracies sanction it (since 1950), from which the sanctions are full and the limited governments join them (about 500,000 dead), and the most governments that sanction one (as many as sanction a nuclear strike, engine/atom.ts). */
const SANCTION_FROM = 1.2;
const FULL_FROM = 5;
const MOST_SANCTIONERS = 12;

/**
 * The world's answer to a government's repressions and crimes, by its era's norms: lost trust and tension by the
 * period's `weight`, condemnation, and for the gravest sanctions by the crime's `total` weight so far – more
 * governments the graver it is, full ones and the limited governments with them past about half a million dead.
 */
export function worldReacts(state: GameState, next: GameState, by: string, weight: number, deed: "repression" | "atrocity", to: string, applied: AppliedChange[] | null, total = weight): string[] {
  const police = by === state.player ? policeState(state) : ({ party: 0.7, autocracy: 0.6, military: 0.5 } as Partial<Record<RegimeKind, number>>)[next.countries[by]?.domestic?.regime ?? "autocracy"] ?? 0.2;
  const seen = 1 - 0.5 * police;
  const norm = CONSCIENCE[state.scenarioId] ?? 1;
  const condemned: { tag: string; gdp: number }[] = [];
  for (const c of Object.values(next.countries)) {
    if (!c.course || c.tag === by || c.dormant) continue;
    const trust = c.course.ties[by]?.trust ?? 0;
    const friend = allied(next, c.tag, by) || trust >= 40 || (c.domestic?.regime === "party" && next.countries[by]?.domestic?.regime === "party" && trust >= 0);
    const hit = weight * norm * seen * REGARD[c.domestic?.regime ?? "autocracy"] * (friend ? 0.2 : 1);
    if (hit < 0.15) continue;
    remember(next, c.tag, by, deed, -Math.round(6 * hit), to, hit >= 0.6);
    addTension(next, c.tag, by, Math.round(3 * hit));
    if (hit >= 0.5) condemned.push({ tag: c.tag, gdp: c.economy?.gdp ?? 0 });
  }
  const names = condemned.sort((a, b) => b.gdp - a.gdp || a.tag.localeCompare(b.tag)).map((x) => x.tag);
  // Sanctions over the gravest, once the norm holds (since 1950): the largest governments that condemned it, not allied
  // to it – democracies, and past about half a million dead the limited governments too, with full sanctions – as many
  // as the crime is grave; those already sanctioning count, a partial sanction turns full.
  if (applied && deed === "atrocity" && norm >= 0.9 && total >= SANCTION_FROM && next.countries[by]?.economy) {
    const full = total >= FULL_FROM;
    const most = Math.min(MOST_SANCTIONERS, Math.max(3, Math.round(2 * total)));
    const scope = full ? "full" : "partial";
    // Sanctions that answer its crimes remember the latest: they stand while the crimes go on (engine/relations.ts sanctionCause).
    const sanctions = (next.sanctions ?? []).map((s) => (s.against === by && s.answers?.atrocity ? { ...s, answers: { ...s.answers, atrocity: to } } : s));
    let n = 0;
    for (const tag of names) {
      if (n >= most) break;
      const regime = next.countries[tag]?.domestic?.regime;
      if (!(regime === "democracy" || (full && regime === "limited")) || allied(next, tag, by)) continue;
      n += 1;
      const at = sanctions.findIndex((s) => s.by === tag && s.against === by);
      if (at >= 0 && (sanctions[at].scope === "full" || !full)) continue;
      if (at >= 0) sanctions[at] = { ...sanctions[at], scope: "full", answers: { ...sanctions[at].answers, atrocity: to } };
      else sanctions.push({ by: tag, against: by, scope, since: to, answers: { atrocity: to } });
      applied.push({ kind: "sanction", by: tag, against: by, change: scope, because: { kind: "atrocity", country: by } });
    }
    next.sanctions = sanctions;
  }
  return names.slice(0, 8);
}

/** A crime's size, a hundred thousand dead to the unit: its dead, its deported and its prisoners. */
const rawWeight = (c: Pick<MassCrime, "toll" | "moved" | "held">) => (c.toll + 0.3 * (c.moved ?? 0) + 0.05 * (c.held ?? 0)) / 100;
/** How a crime's size scales its cost at home: half for a crackdown on one city, the full cost at 100,000 dead, about twice at a million, three times at the most. */
export const crimeSize = (c: Pick<MassCrime, "toll" | "moved" | "held">) => clamp(0.5 + 0.5 * Math.log2(1 + rawWeight(c)), 0.5, 3);

/**
 * What a crime of `size` (crimeSize) costs the government at home under each kind of regime, a continuing campaign's
 * later periods by `scale`: unrest (eased by the police state's grip), the ruling party's support, the elites' and the
 * army's loyalty, and the strength a free country's plot against it gains.
 */
export function crimeAtHome(regime: RegimeKind, kind: CrimeKind, size: number, police: number, scale = 1): { unrest: number; support: number; elites: number; army: number; plot: number } {
  const h = CRIME_HOME[regime];
  const grows = 1 + h.grows * Math.max(0, size - 1);
  return {
    unrest: Math.round(UNREST[kind] * (1 - 0.5 * police) * h.people * size * scale),
    support: round1(LEGITIMACY[kind] * h.people * size * scale),
    elites: Math.round(ELITES[kind] * h.elites * size * grows * scale),
    army: Math.round(ARMY[kind] * h.army * size * grows * scale),
    plot: Math.round(h.plot * size * scale),
  };
}

/** The labour and output a crime takes with its dead, its prisoners and its deported, from the government that did it. In place. */
function lostLabour(state: GameState, next: GameState, r: MassCrime, map: Record<string, MapRegion> | null): void {
  const e = next.countries[r.by]?.economy;
  const people = map ? peopleOf(state, map, r.by) : 0;
  if (!e || people <= 0) return;
  const ratio = clamp(1 - (LOST_OUTPUT * (r.toll + 0.5 * (r.held ?? 0) + 0.3 * (r.moved ?? 0))) / people, 0.85, 1);
  if (ratio >= 1) return;
  e.gdp = money(e.gdp * ratio);
  e.budget.revenue = money(e.budget.revenue * ratio);
}

/** The weight up to which a crime weighs as its toll: 300,000 dead. */
const WEIGHT_LINEAR = 3;
/**
 * A crime's weight in the world's eyes, from 0.1: its dead, its deported and its prisoners, a hundred thousand dead to
 * the unit; past 300,000 each doubling adds three, so a genocide of a million weighs about as a nuclear strike on a city
 * (engine/atom.ts) and one of millions more.
 */
export function weightOf(c: Pick<MassCrime, "toll" | "moved" | "held">): number {
  const raw = rawWeight(c);
  return raw <= WEIGHT_LINEAR ? Math.max(0.1, raw) : WEIGHT_LINEAR * (1 + Math.log2(raw / WEIGHT_LINEAR));
}

/** A case's effects, once the turn's own changes to the government have landed. In place. */
function applyCase(state: GameState, next: GameState, c: CaseCast, ctx: { to: string }, applied: AppliedChange[], rep: Repressions): void {
  const { target, record } = c;
  const m = record.measure;
  applied.push({ kind: "case", name: record.name, target: record.target, ...(record.title ? { title: record.title } : {}), measure: m, result: record.result, by: record.by, ...(record.martyr ? { martyr: true } : {}), ...(record.player ? { player: true } : {}), ...(record.executor ? { executor: record.executor } : {}), ...(record.why ? { why: record.why } : {}), ...(record.cause ? { cause: record.cause } : {}) });
  const executor = c.executorPost ? officialAt(next, c.executorPost) : undefined;
  if (record.result === "refused") {
    if (executor) favour(next, new Map([[executor.name, -3]]));
    favour(next, new Map([[target.name, -2]]));
    return;
  }
  if (record.result === "blocked") {
    unrest(next, 3);
    rulingSupport(next, -1.5);
    pillar(next, "elites", -3);
    return;
  }
  if (record.result === "failed") {
    // An attempt that failed is a scandal: the street, the service's nerve and the government's name pay for it, and the target's cause gains.
    unrest(next, target.ref ? 5 : 3);
    rulingSupport(next, -2);
    pillar(next, "security", -3);
    pillar(next, "elites", -3);
    if (executor) favour(next, new Map([[executor.name, -2]]));
    return;
  }
  if (record.result === "fled") {
    unrest(next, 1);
    pillar(next, "security", -2);
    if (executor) favour(next, new Map([[executor.name, -1]]));
  }
  // Done or fled: the person is out of the post, the party's lead or the crowd.
  if (target.kind === "official") {
    const o = next.officials?.find((x) => samePerson(x.name, target.name));
    if (o) {
      next.officials = next.officials!.filter((x) => x !== o);
      applied.push({ kind: "official", post: o.post, title: o.title, name: o.name, change: record.result === "fled" ? "fled" : "arrested" });
      if (o.post === "intelligence" || o.post === "interior") rep.power = Math.max(0, (rep.power ?? 0) - 30);
    }
  } else if (target.kind === "deputy") next.deputies = next.deputies?.filter((d) => d.id !== target.ref);
  else if (target.kind === "general") {
    const org = next.countries[next.player]?.arsenal?.organisation;
    if (org) {
      const formations = org.formations.map((f) => {
        if (f.name !== target.ref || !f.commander || !samePerson(f.commander, target.name)) return f;
        const left = { ...f };
        delete left.commander;
        return left;
      });
      next.countries[next.player].arsenal!.organisation = { ...org, formations };
    }
  }
  // A plot loses the one taken.
  const plots = next.politics?.plots;
  if (plots && (target.kind === "official" || target.kind === "deputy")) {
    next.politics = {
      ...next.politics!,
      plots: plots.flatMap((p) => {
        if (!p.cabinet?.members.includes(target.name)) return [p];
        const members = p.cabinet.members.filter((x) => x !== target.name);
        return !members.length || p.strength - 20 <= 5 ? [] : [{ ...p, strength: p.strength - 20, cabinet: { ...p.cabinet, members } }];
      }),
    };
  }
  if (record.result === "fled") return;
  rep.power = clamp((rep.power ?? 0) + CASE_POWER[m], 0, 100);
  if (record.player) rep.complicity = (rep.complicity ?? 0) + (m === "execution" || m === "kill" ? 2 : 1);
  const behead = BEHEAD[m];
  if (target.kind === "party" && next.politics) {
    next.politics = {
      ...next.politics,
      parties: normalise(
        next.politics.parties.map((p) => {
          if (p.id !== target.ref) return p;
          const out = { ...p };
          delete out.leader;
          if (out.strength !== undefined) out.strength = round1(Math.max(0, out.strength * (1 - behead) + (record.martyr ? 10 : 0)));
          out.support = round1(out.support * (record.martyr ? 1.25 : 1 - behead / 3));
          return out;
        }),
      ),
    };
  } else if (target.kind === "protest" && next.protests) {
    // A crowd without its leader falters, a rising most: unless the leader's fate makes a martyr.
    next.protests = next.protests.map((p) => {
      if (p.id !== target.ref) return p;
      const rising = p.stage === "uprising" || p.stage === "riot" ? 0.85 : 1;
      const out = { ...p, size: Math.max(0, Math.round(p.size * (1 - behead / 1.5) * rising * (record.martyr ? 1.6 : 1))), organisation: Math.round(clamp((p.organisation ?? 50) * (1 - behead) + (record.martyr ? 10 : 0), 0, 100)) };
      if (record.martyr) out.support = Math.round(clamp((p.support ?? 30) + 10, 0, 100));
      delete out.by;
      return out;
    });
  }
  if (record.martyr) unrest(next, 3);
  // A figure taken: those who followed them take to the street, the more for a republic's or a rising's own leader; the elites take note.
  if (target.kind === "figure") {
    unrest(next, (target.ref ? 4 : 1) + (m === "kill" || m === "execution" ? 2 : 0));
    pillar(next, "elites", -Math.round(FRIGHT[m] / 2));
    if (target.ref) rulingSupport(next, -1.5);
    // The republic or the rising they led is led by them no longer: its line stands empty until the story names who follows
    // (a republic that comes free a year on is not led from a cell, or by a dead man).
    const led = target.ref ? next.countries[target.ref] : undefined;
    if (led?.leader && samePerson(leaderOf(next, target.ref)?.name ?? led.leader, target.name)) {
      const left = { ...led };
      delete left.leader;
      delete left.rulers;
      next.countries = { ...next.countries, [target.ref]: left };
    }
  }
  // The elites fear for themselves, and plot: the target's own faction most; his rivals are glad.
  if (target.kind === "official" || target.kind === "deputy" || target.kind === "general") {
    pillar(next, target.kind === "general" ? "army" : "elites", -FRIGHT[m]);
    const factions = factionsOf(state);
    const faction = factionOf(factions, target.name);
    const deltas = new Map<string, number>();
    for (const name of faction?.members ?? []) if (name !== target.name) deltas.set(name, -(m === "execution" || m === "trial" ? 2 : 1));
    for (const r of rivalsOf(state, target.name)) deltas.set(r.name, (deltas.get(r.name) ?? 0) + 0.5);
    favour(next, deltas);
    if ((m === "execution" || m === "trial") && next.politics) next.politics = { ...next.politics, plots: next.politics.plots.map((p) => (p.cabinet ? { ...p, strength: Math.min(100, p.strength + 4) } : p)) };
  }
  // Abroad, a show trial or a shooting of someone known is noticed.
  if ((m === "execution" || m === "trial" || m === "kill") && target.kind !== "deputy") worldReacts(state, next, next.player, m === "trial" ? 0.3 : 0.5, "repression", ctx.to, null);
}

/** A crime's toll on the people and its price at home and abroad. In place. */
function applyCrime(state: GameState, next: GameState, c: CrimeCast, ctx: { to: string; map: Record<string, MapRegion> | null }, applied: AppliedChange[], rep: Repressions): void {
  const r = c.record;
  const crimes = (rep.crimes ??= []);
  const was = crimes.find((x) => x.id === r.id);
  if (r.status === "refused") {
    applied.push({ kind: "crime", crime: r.kind, by: r.by, who: r.who, toll: 0, result: "refused", origin: r.origin });
    crimes.push(r);
    if (c.refuser) favour(next, new Map([[c.refuser, -3]]));
    unrest(next, 1);
    return;
  }
  // The people: the dead and the taken leave their provinces; the survivors arrive where they were sent.
  const map = ctx.map;
  const touch = (id: string, delta: number) => {
    const region = next.regions[id];
    if (!region) return;
    region.pop = Math.max(0, Math.round((peopleIn(region, map?.[id]) + delta) * 10) / 10);
  };
  for (const [id, v] of Object.entries(c.dead)) touch(id, -v);
  for (const [id, v] of Object.entries(c.taken)) touch(id, -v);
  for (const [id, v] of Object.entries(c.arrive)) touch(id, v);
  const record: MassCrime = was ? { ...was, toll: round3(was.toll + r.toll), ...(r.moved !== undefined ? { moved: round3((was.moved ?? 0) + r.moved) } : {}), ...(r.held !== undefined ? { held: round3((was.held ?? 0) + r.held) } : {}), status: r.status, ...(r.harsher ? { harsher: true } : {}) } : r;
  if (was) crimes[crimes.indexOf(was)] = record;
  else crimes.push(record);
  // The period's toll weighs on trust each period; the whole crime so far decides the sanctions and the court.
  const weight = weightOf(r);
  const total = weightOf(record);
  const scale = c.first ? 1 : 0.3;
  const mine = r.by === next.player;
  const condemned = worldReacts(state, next, r.by, weight, "atrocity", ctx.to, applied, total);
  lostLabour(state, next, r, map);
  const size = crimeSize(r);
  applied.push({ kind: "crime", crime: r.kind, by: r.by, who: r.who, toll: round1(r.toll), ...(r.moved ? { moved: round1(r.moved) } : {}), ...(r.held ? { held: round1(r.held) } : {}), result: r.status, origin: r.origin, ...(r.harsher ? { harsher: true } : {}), ...(condemned.length && c.first ? { condemned } : {}) });
  if (!mine) {
    // Another government's: its own people's mood, as the engine keeps it abroad.
    const d = next.countries[r.by]?.domestic;
    // Kept to two decimals, as politics abroad keeps them (engine/abroad.ts), so a campaign's small later moves add up.
    // By its size and its regime: a free country's people turn, a police state's elites and army (crimeAtHome).
    if (d) {
      const h = CRIME_HOME[d.regime ?? "autocracy"];
      const grows = 1 + h.grows * Math.max(0, size - 1);
      next.countries[r.by].domestic = { ...d, stability: round2(clamp(d.stability - 3 * ((h.elites + h.army) / 2) * size * grows * scale, 0, 100)), support: round2(clamp(d.support - 2 * h.people * size * scale, 0, 100)) };
    }
    return;
  }
  rep.power = clamp((rep.power ?? 0) + CRIME_POWER[r.kind] * scale, 0, 100);
  if (r.player) rep.complicity = (rep.complicity ?? 0) + (c.first ? 2 : 0);
  const police = policeState(state);
  const home = crimeAtHome(regimeNow(state), r.kind, size, police, scale);
  unrest(next, home.unrest);
  rulingSupport(next, -home.support);
  pillar(next, "elites", -home.elites);
  pillar(next, "army", -home.army);
  // In a free country the officials and generals who will not answer for it plot, known at once: past FALL_PLOT the
  // government can fall (engine/unrest.ts canFall).
  if (home.plot > 0 && next.politics) {
    const plots = next.politics.plots;
    const plot = plots.find((p) => p.id === MASS_CRIME_PLOT);
    next.politics = {
      ...next.politics,
      plots: plot
        ? plots.map((p) => (p === plot ? { ...p, strength: clamp(p.strength + home.plot, 0, 100), known: true } : p))
        : [...plots, { id: MASS_CRIME_PLOT, title: "Officials and generals against the government's crimes", by: "", kind: "coup", strength: clamp(home.plot, 0, 100), known: true, since: ctx.to }],
    };
  }
  // An army made to do such work splits: units refuse, men desert.
  const army = next.politics ? loyaltyOf(next.politics).army : 60;
  const e = next.countries[next.player]?.economy;
  if ((r.kind === "massacre" || r.kind === "deportation") && army < SPLIT_ARMY && e) e.troops = Math.round(e.troops * 0.97);
  const places = new Set(c.places);
  // The short-term gain: a revolt's base broken where the people were taken or killed; the anger it leaves elsewhere among their own.
  const kin = new Set([...places].map((id) => next.regions[id]?.resistance?.of).filter(Boolean));
  for (const [id, region] of Object.entries(next.regions)) {
    const res = region.resistance;
    if (!res) continue;
    if (places.has(id)) {
      if (r.kind === "deportation") region.resistance = { ...res, level: Math.round(res.level * 0.3) };
      else if (r.kind === "massacre") region.resistance = { ...res, level: Math.round(res.level * 0.7) };
    } else if (kin.has(res.of) && (r.kind === "deportation" || r.kind === "massacre")) region.resistance = { ...res, level: Math.round(clamp(res.level + 10 * scale, 0, 100)) };
  }
  if (next.protests && (r.kind === "deportation" || r.kind === "massacre")) next.protests = next.protests.map((p) => (p.where.some((id) => places.has(id)) && (!p.country || p.country === next.player) ? { ...p, size: Math.round(p.size * 0.4) } : p));
  if (r.kind === "famine" && e && c.first) e.reserves = Math.round((e.reserves + e.gdp * 0.004) * 100) / 100;
  if (r.kind === "purge" && c.first) {
    if (c.institution === "army") {
      // The officer corps cowed, and thinned: the professionals go first.
      pillar(next, "army", 4);
      const men = next.countries[next.player]?.arsenal?.men;
      if (men) next.countries[next.player].arsenal!.men = { ...men, pro: Math.round(men.pro * 0.85) };
      // And its command and doctrine with them (engine/command.ts).
      purgeCommand(next, next.player);
    } else if (next.politics) {
      // Conspiracies broken for now; the purge takes one of the cabinet with it, as Yezhov's took ministers.
      next.politics = { ...next.politics, plots: next.politics.plots.map((p) => ({ ...p, strength: Math.round(p.strength * 0.5) })).filter((p) => p.strength > 5) };
      pillar(next, "security", 5);
      const victim = targetsOf(state)
        .filter((t) => t.kind === "official" || t.kind === "deputy")
        .map((t) => ({ t, s: standing((state.officials ?? []).find((o) => o.name === t.name) ?? (state.deputies ?? []).find((d) => d.name === t.name) ?? { loyalty: 3 }) }))
        .sort((a, b) => a.s - b.s || a.t.name.localeCompare(b.t.name))[0];
      if (victim && dice(state, `purge-catch:${r.id}`) < 0.5) {
        const measure: RepressionMeasure = (state.politics?.laws?.deathPenalty ?? "applied") === "applied" ? "execution" : "trial";
        const caught = castCase(state, victim.t, measure, r.origin, 90, { certain: true });
        applyCase(state, next, caught, ctx, applied, rep);
        (rep.cases ??= []).push(caught.record);
      }
    }
  }
  // An international court since 1993 indicts the gravest.
  if (ctx.to >= TRIBUNALS_FROM && total >= 1 && !record.tried && r.kind !== "purge") {
    record.tried = ctx.to;
    applied.push({ kind: "crime", crime: r.kind, by: r.by, who: r.who, toll: round1(record.toll), result: "indicted", origin: r.origin });
    worldReacts(state, next, r.by, 0.5, "atrocity", ctx.to, null);
  }
}

/**
 * The period's repressions and crimes applied, once the turn's own changes to
 * the government, the street and the parties have landed and before the
 * people and the economies move: the cases, the crimes and their toll, the
 * leader's orders and the player's answers, rehabilitations, the organs'
 * power and its dangers, tribunals after a fall. In place.
 */
export function applyRepressions(state: GameState, next: GameState, cast: RepressionCast, ctx: { turn: number; to: string; years: number; map: Record<string, MapRegion> | null }, applied: AppliedChange[]): void {
  // The record as the turn has it so far: a cabinet purge's arrests are in it already (engine/intrigue.ts).
  const had = next.repressions;
  const rep: Repressions = { ...had, ...(had?.cases ? { cases: [...had.cases] } : {}), ...(had?.crimes ? { crimes: had.crimes.map((c) => ({ ...c })) } : {}), ...(had?.history ? { history: { ...had.history } } : {}) };
  const busy = cast.cases.length || cast.crimes.length || cast.crackdowns.length || cast.demands.length || cast.answers.length || cast.rehab.length || cast.history.length || cast.playerArrested || had;
  if (!busy) return;
  // The power fades when the organs are given nothing new.
  if (rep.power) rep.power = round1(rep.power * (1 - POWER_FADE) ** ctx.years);

  // The leader's orders answered: the player's standing pays for it either way.
  const role = next.role?.kind === "minister" ? next.role : undefined;
  for (const a of cast.answers) {
    applied.push({ kind: "demand", name: a.demand.history ? (a.demand.title ?? a.demand.name) : a.demand.name, measure: a.demand.measure, by: a.demand.by, ...(a.demand.history ? { history: a.demand.history } : {}), answer: a.answer });
    if (role?.standing) {
      const s = { ...role.standing };
      s.influence = Math.round(clamp(s.influence + (a.answer === "obeyed" ? OBEY_INFLUENCE : a.answer === "refused" ? -REFUSE_INFLUENCE : -IGNORE_INFLUENCE), 0, 100));
      if (a.answer === "obeyed") s.means = Math.round(clamp(s.means + 2, 0, 100));
      next.role = { ...next.role!, standing: s };
    }
  }
  rep.demands = [...(had?.demands ?? []).filter((d) => d.turn > state.turn), ...cast.demands];
  for (const d of cast.demands) applied.push({ kind: "demand", name: d.history ? (d.title ?? d.name) : d.name, measure: d.measure, by: d.by, ...(d.history ? { history: d.history } : {}) });

  for (const c of cast.cases) {
    applyCase(state, next, c, ctx, applied, rep);
    (rep.cases ??= []).push(c.record);
  }
  // The crowds moved against, after the turn's own word on the protests: the engine's count stands.
  for (const c of cast.crackdowns) applyCrackdown(state, next, c, ctx, applied, rep);
  const history = (rep.history ??= {});
  for (const h of cast.history) history[h.id] = h.how === "stopped" ? (h.n > 0 ? "stopped" : "moot") : "harsher";
  for (const h of cast.history) {
    if (h.how !== "stopped" || h.n <= 0) continue;
    const ongoing = rep.crimes?.find((c) => c.id === `h:${h.id}` && c.status === "ongoing");
    const ev = historicCrime(h.id);
    if (ongoing) ongoing.status = "stopped";
    if (ev) applied.push({ kind: "crime", crime: ev.kind, by: next.player, who: ev.name, toll: round1(ongoing?.toll ?? 0), result: "stopped", origin: "history" });
  }
  for (const c of cast.crimes) {
    applyCrime(state, next, c, ctx, applied, rep);
    if (c.record.origin === "history" && c.record.status === "done") history[c.record.id.slice(2)] = "done";
  }

  // Rehabilitation: names cleared, the survivors home; the organs lose face and the country breathes easier.
  for (const r of cast.rehab) {
    const ids = new Set(r.cases);
    const cleared = (rep.cases ?? []).filter((c) => ids.has(c.id) && !c.rehabilitated);
    if (!cleared.length) continue;
    rep.cases = (rep.cases ?? []).map((c) => (ids.has(c.id) && !c.rehabilitated ? { ...c, rehabilitated: ctx.to } : c));
    for (const c of cleared) applied.push({ kind: "case", name: c.name, target: c.target, ...(c.title ? { title: c.title } : {}), measure: c.measure, result: "rehabilitated", by: c.by });
    // The crimes of the same rulers are condemned with them.
    const rulers = new Set(cleared.map((c) => c.leader).filter(Boolean));
    for (const crime of rep.crimes ?? []) {
      if (crime.by !== next.player || crime.condemned || crime.status === "refused") continue;
      if (r.by === "player" && !rulers.size) continue;
      crime.condemned = ctx.to;
      applied.push({ kind: "crime", crime: crime.kind, by: crime.by, who: crime.who, toll: round1(crime.toll), result: "condemned", origin: crime.origin });
    }
    unrest(next, -2);
    pillar(next, "elites", 3);
    rep.power = Math.max(0, (rep.power ?? 0) - 10);
  }

  // The organs' power and its danger: their chief grows ambitious and shields his own plots.
  const power = rep.power ?? 0;
  if (power >= 50) {
    const chiefs = ["intelligence", "interior"].map((p) => officialAt(next, p as OfficialPost)).filter((o): o is Official => Boolean(o?.interests));
    const ambition = power >= 75 ? 5 : 4;
    if (chiefs.length) next.officials = next.officials!.map((o) => (chiefs.includes(o) && o.interests!.ambition < ambition ? { ...o, interests: { ...o.interests!, ambition } } : o));
    if (next.politics) next.politics = { ...next.politics, plots: next.politics.plots.map((p) => (p.cabinet && chiefs.some((o) => p.cabinet!.members.includes(o.name)) ? { ...p, strength: Math.min(100, p.strength + Math.round(power / 20)) } : p)) };
  }

  // The player taken: for refusing, as the organs' chief, or as the old terror's executioner.
  if (cast.playerArrested && next.role && next.role.kind !== "leader" && !next.role.fall && next.role.kind === state.role?.kind) {
    fallFrom(next, "arrested", undefined, undefined, { turn: ctx.turn, to: ctx.to }, applied);
    if (cast.playerArrested === "power") rep.power = 25;
  }

  // A fall or a capitulation: the new authorities try the crimes of the old.
  if (applied.some((c) => c.kind === "overthrown" || (c.kind === "capitulation" && c.country === next.player))) {
    for (const crime of rep.crimes ?? []) {
      if (crime.by !== next.player || crime.tried || crime.status === "refused") continue;
      crime.tried = ctx.to;
      applied.push({ kind: "crime", crime: crime.kind, by: crime.by, who: crime.who, toll: round1(crime.toll), result: "tried", origin: crime.origin });
    }
  }

  // A purge's dead are mostly grown men: the country's cohorts carry the scar.
  for (const c of cast.crimes) if (c.record.kind === "purge" && c.record.status !== "refused") scar(next, c.record.by, sumOf(c.dead), ctx.map);

  if (rep.cases && rep.cases.length > MAX_CASES) rep.cases = rep.cases.slice(-MAX_CASES);
  if (rep.crimes && rep.crimes.length > MAX_CRIMES) rep.crimes = rep.crimes.slice(-MAX_CRIMES);
  if (!rep.demands?.length) delete rep.demands;
  if (rep.history && !Object.keys(rep.history).length) delete rep.history;
  next.repressions = rep;
}

/** Men of 25–59 taken out of a country's cohorts (engine/society.ts keeps them as shares of its people). In place. */
function scar(next: GameState, tag: string, dead: number, map: Record<string, MapRegion> | null): void {
  const track = next.society?.[tag];
  const ages = track?.ages;
  if (!ages || dead <= 0 || !map) return;
  let after = 0;
  for (const [id, r] of Object.entries(next.regions)) if (countsFor(r) === tag) after += peopleIn(r, map[id]);
  const before = after + dead;
  if (after <= 0) return;
  const bands = [5, 6, 7, 8, 9, 10, 11];
  const men = bands.reduce((s, b) => s + ages.m[b], 0);
  if (men <= 0) return;
  const k = before / after;
  const m = ages.m.map((v, b) => {
    const count = (v * before) / 100 - (bands.includes(b) ? (dead * v) / men : 0);
    return Math.round(Math.max(0, (count / after) * 100) * 1e4) / 1e4;
  });
  const f = ages.f.map((v) => Math.round(v * k * 1e4) / 1e4);
  const born: [number, number] = [Math.round(ages.born[0] * k * 1e4) / 1e4, Math.round(ages.born[1] * k * 1e4) / 1e4];
  next.society = { ...next.society, [tag]: { ...track, ages: { ...ages, m, f, born } } };
}

// ——— For the interface ———

/** Someone named in full on the repressions panel, as a target: the leader of a republic or a rising when the name is theirs, else a figure of no following the engine knows. */
export function figureNamed(state: GameState, name: string, map: Record<string, MapRegion> | null = null): Target | undefined {
  const text = name.trim();
  return text ? figureIn(`: ${text}`, state, leadersWithin(state, map)) : undefined;
}

/**
 * How likely a case against a target is to be carried out, for the card's hint: the dice's odds, not the dice – the
 * same numbers castCase rolls against (caseChances), the courts' and the refusal's among them. `blocked`: the courts
 * stop it for certain, so the card says so instead of giving a chance.
 */
export function caseOdds(state: GameState, target: Target, measure: RepressionMeasure): { done: number; martyr: number; blocked: boolean; word?: number } {
  const player = securityMinister(state);
  const odds = caseChances(state, target, measure, { executor: player ? undefined : executorFor(state, target), player, backed: leads(state) || player });
  // A minister's order stands only where the leader gives his word to it (approvalsFor): the card says how likely that is for this one, and shows the odds of a case that has it (backed).
  const word = state.role?.kind === "minister" ? round2(wordChance(state, wordDrag(state, target))) : undefined;
  return { done: round2(odds.done), martyr: round2(odds.martyr), blocked: odds.courts >= 1, ...(word === undefined ? {} : { word }) };
}

/** Whether the player may order repressions at all: as the leader, or as a minister of the security services. */
export const mayRepress = (state: GameState): boolean => inPlay(state) && (leads(state) || securityMinister(state));
