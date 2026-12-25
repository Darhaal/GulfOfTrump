import {
  anyFoe,
  anyIn,
  AND,
  ASKED,
  BUT,
  clausesOf,
  denies,
  endingsIn,
  forbids,
  GIVE_LAND,
  givesBackAll,
  hangs,
  LAND,
  NEGATED,
  onlyDenies,
  ordersPeace,
  PLAIN,
  PRESSED,
  presses,
  raw,
  SUBJECT,
  THEM,
  THEY,
  toThatGovernment,
  BETWEEN,
  VERDICT,
  WAR,
  WHY,
  WITHOUT,
  wordSet,
  type Naming,
  type Word,
} from "./warOrders";

/**
 * What the player's orders say of leaving land: an army withdrawn from it, or the land handed to an enemy. Read clause by
 * clause with the tools of engine/warOrders.ts, after a review of 22 December 2026 found that "Do not withdraw our troops from
 * Crimea" gave Crimea away: the words were there, and nobody asked who withdraws, how many, or whether the order forbids it.
 *
 * The reading decides nothing. What it finds is looked up on the map (engine/withdrawal.ts) and put to the player before the
 * turn goes out (engine/warWord.ts), so a doubt may be read as a withdrawal; a refusal, a demand on another army, a few
 * divisions moved and a border are plain words that are none. What speaks of leaving and cannot be acted on – under a condition,
 * or with no land told – is `open`: the land stays, and the game master is told (engine/warWord.ts undoneOrders). Pure.
 */
export interface Leaving {
  /** What the land left is called, phrase by phrase. */
  from: string[];
  /** The land the order keeps: "except Crimea", «но не из Крыма». */
  but: string[];
  /** "From its territory": the enemies the order names; none named is the one whose land is held. */
  its?: readonly string[];
  /** "From the occupied territories": all that is held, of those enemies or, where none is named, of everyone. */
  held?: true;
  /** One army by its number leaves, "the 40th Army": all there is in an ally's land, and a part of what holds an enemy's. */
  one?: true;
  /** It says that an army leaves, and not only "leave X". */
  troops: boolean;
  /** Not to be acted on by its words: a condition, an offer to leave, no land told. */
  open: boolean;
}

/** Verbs and nouns of an army going out of a land. */
const LEAVE =
  /^(?:withdraw|evacuat|recall|retreat|remov|вывест|вывед|вывод|вывож|отвест|отвед|отвод|отозв|отозов|отзыв|отзов|эвакуир|увест|увед|увод|убрать$|убрат|убер|забрать$|забер|отступ|вивест|вивед|вивод|відвест|відвед|відвод|відклик|евакую|забрати$|прибрати$|прибер|відступ)/;
/** Verbs that say so with an "out" or a "home": "Pull our troops out of Ukraine", "Bring the boys home". */
const HAUL = /^(?:pull|pulls|pulling|bring|brings|bringing|take|taking|get|getting|ship|return|returning|call|calling)$/;
/** To have one's own army back, by which it leaves: «Вернуть войска из Украины». */
const HAVE_BACK = /^(?:верн(?:уть|ем|ите)|возвра(?:тить|щать|щаем|тим)|поверн(?:ути|емо|іть)|поверта(?:ти|ємо))$/;
/** To go out of a land oneself. */
const GO = /^(?:уйти$|уйдем$|уйдите$|уходим$|уходите$|выйти$|выйдем$|выходим$|піти$|підемо$|йдемо$|вийти$|вийдемо$|виходимо$)/;
/** To leave a land, which is their object: "Leave Ukraine", «Покинуть Крым». */
const QUIT =
  /^(?:leaves?|leaving|abandon|abandoning|vacate|vacating|exit|exiting|quit|покинуть|покинем|покинут|покиньте|покида(?:ем|ют|ть|йте)|покинути|покинемо|покида(?:ємо|ти)|полишити|полиша(?:ємо|ють)|оставить|оставля(?:ем|ют)|оставим|оставьте|залишити|залиша(?:ємо|ють)|залишимо|залиште)$/;
/** Those that also leave a thing as it is, or to somebody: "Leave Crimea undefended", «Оставить Крым под нашим контролем». */
const LEAVE_BE = /^(?:leav|остав|залиш)/;
/** How a land is left as it is, beside its name: kept, or in some state. */
const AS_IT_IS = /^(?:un\p{L}+|\p{L}+(?:ed|less|al)|intact|us|base|capital|баз\p{L}*|столиц\p{L}*|\p{Script=Cyrillic}+(?:ой|ей|ою|ым|им|ими|ыми))$/u;
/** The same by words that also stand beside a land that is left: "Leave Crimea out", "our own", "under martial law". */
const KEPT_AS = /^(?:out|alone|as|be|is|ours|our|own|under|под|під|поко[ей]|споко[їєюі]|наш\p{L}*|сво\p{L}*)$/u;
/** Without what a land is left as it is, and not how it is left: "without power", not "without a fight". */
const NO_LOSS = /^(?:fight|fighting|battle|loss|losses|бо[яюйеі]\p{L}*|потер\p{L}*|втрат\p{L}*)$/u;
/** When it is left, and not where or to whom. */
const BY_THEN = /^(?:by|before|within|after|during|через|після|после|до|протягом|впродовж)$/;
/** After a "to" or a "for", why it is left or for how long, and not to whom: "to save our soldiers", "for good". */
const TO_SAVE = /^(?:save|avoid|spare|end|stop|prevent|protect|preserve|rescue|good|now|ever)$/;

const TROOPS = /^(?:troops?$|army$|armies$|forces?$|soldiers?$|garrisons?$|divisions$|contingents?$|units$|army's$|войск|арми|солдат|гарнизон|част(?:и|ей|ями)$|дивизии$|дивизий$|контингент|группировк|військ|армі|гарнізон|частини$|частин$|дивізії$|дивізій$|угрупован)/;
/** A part of an army, whose going leaves no land. */
const PART =
  /^(?:\d.*|one|two|three|four|five|six|seven|eight|nine|ten|twenty|dozen|half|third|quarter|several|some|few|part|parts|portion|partial|partially|partly|most|majority|division|brigades?|corps|battalions?|regiments?|wounded|sick|одн(?:у|о|ин)|дв(?:а|е|і|ух)|три|тр[её]х|трьох|четыре|чотири|пять|п'ять|шесть|шість|десять|часть|частью|частину|частина|частично|частково|половин|трет|третин|четверт|чверт|несколько|кілька|декілька|больш(?:ую|инство)|більшість|дивизию|дивізію|бригад|корпус|батальон|полк|раненых|поранених)/;
/** The parts of an army by their own names, without a number. */
const UNIT = /^(?:division|brigades?$|corps$|battalions?$|regiments?$|дивизи|дивізі|бригад|корпус|батальон|полк)/;
/** What else is taken out of a land: people, embassies, money. */
const ELSE =
  /^(?:civilian|citizen|people|population|refugee|resident|inhabitant|children|famil|embass|ambassador|diplomat|consul|observer|capital|money|gold|factor|industr|equipment|weapon|missile|граждан|мирных|жител|населен|бежен|дет(?:ей|и)|семь|посольств|пос(?:ла|лов)|дипломат|консул|наблюдател|капитал|деньги|золот|завод|промышлен|техник|оружи|вооружени|ракет|громадян|мешкан|біжен|дітей|сім|амбасад|диплом|спостерігач|капітал|гроші|промислов|технік|збро|озброєн)/;
/** Soldiers who are brought home and hold no land: prisoners, and the dead. */
const LOST_MEN = /^(?:captives?$|prisoners?$|bod(?:y|ies)$|пленн|тел(?:а|о)?$|останк|погибш|павш|полонен|тіл(?:а|о)?$|загибл|полегл)/;
/** The same by a word that is of land as well, before the troops: "our captured soldiers", and not "the captured territories". */
const LOST_BEFORE = /^(?:captured|fallen|dead|killed|missing|захваченн|захоплен)/;
/** Whether they are what a clause brings home (`thing`): not "leave Egypt in exchange for prisoners". */
const lostMen = (words: readonly Word[], thing: readonly Word[]) => anyIn(thing, LOST_MEN) || words.some((w, j) => (LOST_MEN.test(w.low) || LOST_BEFORE.test(w.low)) && TROOPS.test(words[j + 1]?.low ?? ""));
/** Out of order and out of a balance, and out of no land: «Вывести из строя аэродромы Египта». */
const OUT_OF_ORDER = /^(?:строя|равновесия|игры|ладу|рівноваги|гри)$/;
const putOut = (words: readonly Word[]) => words.some((w, j) => OUT_OF_ORDER.test(w.low) && /^(?:из|з|із)$/.test(words[j - 1]?.low ?? ""));
/** What else is withdrawn from a country and is no army, where the order names none: "Withdraw our recognition of it". */
const OTHER_THING =
  /^(?:mines?$|ships?$|fleet|navy$|aircraft|planes?$|bombers?$|jets?$|general$|generals$|commander|agents?$|spies$|governor|mayor|мин(?:ы|а)?$|корабл|флот|самолет|авиац|генерал|командующ|агент|шпион|губернатор|мэр|міни$|літак|авіац|командувач|шпигун|губернатор|мер(?:а|ів)$|sanction|recogni|invest|support|aid$|subsid|claim|offer|proposal|bid|request|candidat|signature|objection|санкц|признан|инвест|поддерж|помощ|претенз|предложен|заявк|кандидат|подпис|возражен|визнан|інвест|підтрим|допомог|пропозиц|підпис|заперечен)/;
/** "The 40th Army" is an army, and not forty divisions of one. */
const numbered = (words: readonly Word[], j: number) => /^\d/.test(words[j].low) && /^(?:army$|army's$|арми|армі)/.test(words[j + 1]?.low ?? "");
/** A kind of troops, right before the army or the troops: "the tank army", «ударную армию» are a part of what holds a land. */
const KIND = /^(?:tank$|panzer$|armou?red$|motori[sz]ed$|mechani[sz]ed$|shock$|guards$|airborne$|cavalry$|reserve$|(?:броне)?танков|моторизован|механизирован|механізован|ударн|гвардейск|гвардійськ|(?:воздушно-|повітряно-)?десантн|конн(?:ая|ую|ой|ые|ых)$|кінн(?:а|у|ої|і|их)$|кавалерийск|кавалерійськ|резервн)/;
const kindOfTroops = (words: readonly Word[], j: number) => KIND.test(words[j].low) && TROOPS.test(words[j + 1]?.low ?? "");
const partOfArmy = (words: readonly Word[]) => words.some((w, j) => (PART.test(w.low) && !numbered(words, j)) || kindOfTroops(words, j));
/** What stands beside the army and says nothing against the reading. */
const FILL = wordSet(`of all whole entire every everyone everything remaining last rest armed military occupation occupying ground expeditionary own back out home away off there troops boys completely
  quickly swiftly быстро скорее постепенно организованно добровольно швидко скоріше поступово організовано добровільно
  весь все всю всех всего оставшиеся остальные последние свои своих собственные оккупационные вооруженные сухопутные экспедиционный обратно назад домой оттуда туда
  усі всі всіх решту решта останні свої своїх власні окупаційні збройні сухопутні додому звідти геть`);
/** "From" in the three languages; «с» and «з» are "with" too (alongside). */
const FROM = wordSet("from из изо із");
const FROM_OR_WITH = wordSet("с со з зі");
/** Where a phrase that names a land ends. */
const CUT = wordSet("to into toward towards by before until within behind beyond during over after for under в во на к ко до за по через под під у от від перед для");
/** "With Ukraine" and not "from" it: the instrumental after «с» and «з» – of the noun, where an adjective stands before it. */
const INSTRUMENTAL = /(?:ой|ою|ею|єю|ией|ьей|ом|ем|єм|ами|ями|им|ым)$/;
const alongside = (words: readonly Word[], j: number): boolean => {
  const [first, second] = [words[j]?.low ?? "", words[j + 1]?.low ?? ""];
  const adjective = second !== "" && !CUT.has(second) && /(?:ой|ей|ою|им|ым|ими|ыми)$/.test(first);
  return INSTRUMENTAL.test(adjective ? second : first);
};
/** A place on a front, and no land: troops drawn back from it, or to it, are moved. */
const POSITION =
  /^(?:borders?$|frontiers?$|front$|frontline|line$|lines$|positions?$|rear$|reserves?$|barracks$|quarters$|bases?$|city$|cities$|behind$|beyond$|границ|фронт|лини|позици|передов|тыл|резерв|казарм|баз[уыа]?$|город|квартир|рубеж|кордон|ліні|тил|міст[оаі]|рубіж|за$)/;
const HOME = /^(?:home$|домой$|додому$|родин|батьківщин)/;
/** Out of a danger and not out of a land: «вывести войска из-под удара». */
const FROM_UNDER = /^(?:из-под|з-під|із-під)$/;

/** What only offers it to the enemy: nothing is ordered. */
const OFFERED = /^(?:offer|propos|promis|pledg|предлож|предлаг|обеща|пообеща|запропон|пропон|обіця|пообіця)/;
const REFUSED =
  /^(?:exclud|исключ|виключ|refus|cancel|stop$|halt$|forbid|prohibit|ban$|postpon|delay|suspend|reject|rul(?:e|ing)$|avoid|prevent|oppos|revers|revok|block$|отказ|отмен|прекра|запре|запрет|отлож|приостан|воздерж|останов|нельзя|предотвра|отклон|відмов|скасу|припин|заборон|відклад|відклас|призупин|утрима|зупин|запоб|відхил)/;
const PLANNED =
  /^(?:prepar|plan|plans|planning|threat|consider|discuss|debat|study|simulat|feign|pretend|announc\S*ment|подготов|подготав|план|разработ|угроз|пригроз|обсу|рассмотр|изуч|имитир|підгот|розроб|погроз|обговор|розгля|вивч|імітув)/;
const KEEP = /^(?:keep|keeping|hold|holding|retain|retaining|удерж|сохран|остав|утрим|збере|залиш)/;
const OURS = /^(?:our|ours|my|own|наш|мо(?:и|их|ю|ї|їх)$|сво)/;

const bare = (w: Word) => PLAIN.has(w.low) || SUBJECT.has(w.low) || BETWEEN.has(w.low) || FILL.has(w.low);
const isPlace = (w: Word) => /^\p{Lu}/u.test(w.raw);
/** The verb of a clause by which an army or a government leaves a land, by its place in it; -1 where there is none. */
function leavesBy(words: readonly Word[]): number {
  return words.findIndex(({ low }, j) => {
    if (LEAVE.test(low) || GO.test(low) || QUIT.test(low)) return true;
    if (low === "give" || low === "giving") return words[j + 1]?.low === "up";
    if (low === "return" && words[j + 1]?.low === "fire") return false;
    if (HAVE_BACK.test(low)) return anyIn(words, TROOPS) && words.some((w) => FROM.has(w.low) || FROM_OR_WITH.has(w.low) || HOME.test(w.low));
    if (!HAUL.test(low)) return false;
    const [next, rest] = [words[j + 1]?.low ?? "", words.slice(j + 1)];
    // "Get out of Ukraine", "Pull our troops out of Ukraine", "Bring the troops home"; "take back Crimea" is no leaving.
    return /^(?:pull|get)/.test(low) && next === "out" ? true : rest.some((w) => TROOPS.test(w.low)) && anyIn(rest, /^(?:return|call)/.test(low) ? /^(?:from|back|home|away|off)$/ : /^(?:out|back|home|away|off)$/);
  });
}

/** «Из восточной части Польши»: a part of a land, and no units of an army. */
const partOfLand = (words: readonly Word[], j: number) => /^(?:части|частини)$/.test(words[j].low) && /(?:ой|ей|ої|ій)$/.test(words[j - 1]?.low ?? "");
/** The words of a clause sorted: before the verb, what leaves, the land left and the land kept. */
function sorted(words: readonly Word[], verb: number): { head: Word[]; thing: Word[]; from: Word[][]; but: Word[][]; moved: boolean } {
  const [head, thing, from, but]: [Word[], Word[], Word[][], Word[][]] = [[], [], [], []];
  let into: Word[] | null = null;
  let moved = false;
  words.forEach((w, j) => {
    if (j === verb) return void (into = null);
    // Before the verb a "to" only leads to it: "Appeal to Egypt to withdraw".
    if (j < verb && CUT.has(w.low)) into = null;
    if (w.low === "out" && words[j + 1]?.low === "of") return;
    if (FROM.has(w.low) || (w.low === "of" && words[j - 1]?.low === "out") || (FROM_OR_WITH.has(w.low) && !alongside(words, j + 1))) return void from.push((into = []));
    if (WITHOUT.test(w.low)) return void but.push((into = []));
    if (j > verb && CUT.has(w.low)) {
      moved = true;
      into = [];
      return;
    }
    if (into && TROOPS.test(w.low) && !partOfLand(words, j) && !but.includes(into)) into = null;
    // «Вывести из Польши | две дивизии»: a unit after the land, with its number, is of the army; "in two weeks" is not.
    if (into?.length && from.includes(into) && !numbered(words, j) && (UNIT.test(w.low) || kindOfTroops(words, j) || (PART.test(w.low) && words.slice(j + 1, j + 4).some((x) => UNIT.test(x.low) || TROOPS.test(x.low))))) into = null;
    (into ?? (j < verb ? head : thing)).push(w);
  });
  return { head, thing, from: from.filter((p) => p.length > 0), but: but.filter((p) => p.length > 0), moved };
}

/** Land by how it came to be held: "the occupied territories". */
const TAKEN = /^(?:occupied|conquered|captured|seized|оккупированн|захваченн|занят|завоеванн|окупован|загарбан|захоплен|зайнят|завойован)/;
const COUNTRY = /^(?:country|countries|soil|стран|країн)/;
/** Whether a phrase is of the enemy's land without its name: "its territory", «їхньої землі»; or of all the land held, by its being occupied. */
const itsLand = (words: readonly Word[]) => (anyIn(words, THEM) || takenLand(words)) && words.every((w) => THEM.has(w.low) || LAND.test(w.low) || COUNTRY.test(w.low) || TAKEN.test(w.low) || bare(w));
const takenLand = (words: readonly Word[]) => anyIn(words, TAKEN) && anyIn(words, LAND);
/** A verb in Russian or Ukrainian, before which its object may stand: «Крым вернуть Украине», «Синай покинем». */
const LAST = /^\p{Script=Cyrillic}+(?:ть|ти|ться|тись|тися|ем|им|ємо|емо|имо)$/u;
/** A word that begins an order, and is no name for its capital letter: «Потребовать», «Готовимся». */
const VERBISH = /^\p{Script=Cyrillic}+(?:ть|ти|ся|сь|ємо|емо|аем|уем|яем|аю|ую)$/u;
/** Whether a word is of a land's name or of what stands beside it. */
const ofPlace = (w: Word, foe: Naming) => isPlace(w) || GEOGRAPHY.test(w.low) || LAND.test(w.low) || COUNTRY.test(w.low) || TAKEN.test(w.low) || THEM.has(w.low) || bare(w) || foe.part(w.raw);
/** What stands beside a land's name and is no part of it: "give back | the Sinai". */
const NO_NAME = /^(?:the|of|all|whole|entire|back|over|up|away|обратно|назад|весь|вся|всю|все|увесь|усю|усі|всі)$/;
/** What a land is called, for the map to find. */
const landName = (words: readonly Word[]) => raw(words.filter((w) => !NO_NAME.test(w.low)));
/** What a phrase after "from" is of, without what it is done with: "from the talks | with Egypt" is out of no land, "from Crimea | with all our guns" is. */
const beforeWith = (words: readonly Word[]) => {
  const at = words.findIndex((w, j) => j > 0 && /^(?:with|с|со|з|із|зі)$/.test(w.low));
  return at < 0 ? words : words.slice(0, at);
};
/** The names among some words, for a land that is told of and not read. */
const placesIn = (words: readonly Word[]) => raw(words.filter(isPlace));

/**
 * The withdrawals an order gives to the player's own army, clause by clause. `foe` are the countries whose land it may leave,
 * `named` whether a text names any other country.
 */
export function leavingIn(order: string, foe: Naming, own: Naming, named: (text: string) => boolean = () => false): Leaving[] {
  const clauses = clausesOf(order);
  return clauses.flatMap((c, i): Leaving[] => {
    const { words } = c;
    const verb = c.question ? -1 : leavesBy(words);
    if (verb < 0) return [];
    const quit = QUIT.test(words[verb].low) || words[verb].low.startsWith("giv");
    const { from, but, moved, ...said } = sorted(words, verb);
    // «Синай покинуть»: the land before the verb.
    const first = quit && LAST.test(words[verb].low) && said.thing.every(bare) && said.head.every((w) => (ofPlace(w, foe) && !VERBISH.test(w.low)) || TROOPS.test(w.low)) && said.head.some((w) => isPlace(w) && !bare(w));
    const [head, thing] = first ? [[], said.head] : [said.head, said.thing];
    // "Leave the war", «Вывести страну из войны»: that ends one (engine/warOrders.ts).
    if ([...from, thing].some((p) => anyIn(p.slice(0, 3), WAR))) return [];
    const before = clauses.filter((x, j) => j < i && x.sentence === c.sentence);
    const last = before[before.length - 1];
    const troops = anyIn(words, TROOPS);
    const ours = anyIn(head, OURS) || anyIn(thing, OURS) || own.who(raw(thing)).length > 0;

    // Forbidden, called off, or a thing nobody will do.
    if (denies(head) || anyIn(thing, NEGATED) || anyIn(words.slice(verb), VERDICT)) return [];
    if (anyIn(head, REFUSED) && words[verb - 1]?.low !== "by" && !/ом$/.test(words[verb].low)) return [];
    const next = clauses[i + 1];
    if (next && next.sentence === c.sentence && /^[–—-]$/.test(next.by) && (anyIn(next.words, VERDICT) || NEGATED.has(next.words[0].low))) return [];
    // "Do not, under any circumstances, withdraw", "Do not retreat or withdraw"; «не» is of its own verb.
    const barred = before.filter((x) => forbids(x.words) && !anyIn(x.words, VERDICT));
    const carried = barred.length > 0 && /^[a-z]/.test(words[0].low) && !anyIn(head, SUBJECT);
    if (carried && (/^(?:or|nor)$/.test(c.by) || before.every((x) => onlyDenies(x.words)))) return [];
    // Planned, threatened or talked over.
    if (anyIn(head, PLANNED)) return [];

    // Another's army: the enemy told to go, or a third country.
    const theirs = (part: readonly Word[]) => anyIn(part, THEM) || anyIn(part, THEY) || anyFoe(part, foe) || foe.who(raw(part)).length > 0;
    const ownHead = own.who(raw(head)).length > 0;
    const offered = anyIn(head, OFFERED);
    if (!offered) {
      // What a verb of leaving is said of is the land left, and no army: "Leave Ukraine".
      if (theirs(anyIn(head, PRESSED) ? words.slice(0, verb) : head) || (!quit && theirs(thing) && !ownHead && !ours)) return [];
      if (!ours && (anyIn(head, PRESSED) || (before.some((x) => presses(x.words, foe, named)) && !/(?:ть|ти)$/.test(words[verb].low)))) return [];
      if (!ours && last && (last.words.every((w) => foe.part(w.raw)) || (c.by === ":" && (theirs(last.words) || anyIn(last.words, ASKED))))) return [];
      if ([...head, ...thing].some((w) => isPlace(w) && !own.part(w.raw)) && (named(raw(head)) || (named(raw(thing)) && !quit))) return [];
    }

    // A part of the army, or something else than an army.
    if (partOfArmy(head) || (partOfArmy(thing) && (troops || !quit)) || anyIn(words, ELSE) || lostMen(words, thing) || putOut(words)) return [];
    const one = words.some((_, j) => numbered(words, j));
    const strange = thing.filter((w) => !bare(w) && !TROOPS.test(w.low) && !own.part(w.raw) && (isPlace(w) || !/ly$/.test(w.low)));
    /** A land named in words that are not followed: it stays, and the game master is told (PM, 22 December 2026). */
    const unread = (land: string): Leaving[] => (land ? [{ from: [land], but: [], troops: false, open: true }] : []);
    if (quit) {
      // "Leave a garrison in Crimea", «Оставить Крым за собой» keep it; the land is what the verb is said of.
      const land = thing.filter((w) => !bare(w) && !TROOPS.test(w.low) && (isPlace(w) || !/ly$/.test(w.low)));
      const be = LEAVE_BE.test(words[verb].low);
      /** Whether words after the verb keep the land, as it is or as the player's own: "in Russian hands". */
      const kept = (x: readonly Word[]) => anyIn(x, KEPT_AS) || x.some((w) => own.part(w.raw)) || anyIn(x.filter((w) => !ofPlace(w, foe)), AS_IT_IS);
      /** Whether they go on to say to whom it is left, or for what: "to its fate". */
      const goesOn = (x: readonly Word[]) => x.some((w, j) => CUT.has(w.low) && !BY_THEN.test(w.low) && !TO_SAVE.test(x[j + 1]?.low ?? ""));
      // "Leave Kherson | and Crimea under our control" keeps both.
      const list = clauses.slice(i + 1);
      const end = list.findIndex((x) => x.sentence !== c.sentence || !(AND.has(x.by) || x.by === ",") || !isPlace(x.words[0]) || leavesBy(x.words) >= 0);
      // Why it is left is no part of it: "Leave Ukraine | to save our soldiers".
      const why = words.findIndex((w, j) => j > verb && (WHY.has(w.low) || (CUT.has(w.low) && TO_SAVE.test(words[j + 1]?.low ?? ""))));
      const rest = words.slice(verb + 1, why < 0 ? words.length : why);
      const tail = [rest, ...(end < 0 ? list : list.slice(0, end)).map((x) => x.words)];
      if (first ? anyIn(words, OURS) : anyIn(rest, TROOPS)) return [];
      if (land.length) {
        if (!land.some((w) => isPlace(w) || LAND.test(w.low))) return [];
        if (be && (from.length > 0 || tail.some(kept) || (anyIn(words, /^(?:without|без)$/) && !anyIn(words, NO_LOSS)))) return [];
        // «Оставить Крым Украине» gives it to her (cededIn).
        if (be && land.some((w) => isPlace(w) && !foe.part(w.raw)) && land.some((w) => foe.part(w.raw))) return [];
        if (be && tail.some(goesOn)) return tail.some((x) => anyFoe(x, foe) || anyIn(x, DATIVE) || foe.who(raw(x)).length > 0) ? [] : unread(placesIn([...land, ...tail.slice(1).flat()]));
        if (partOfArmy(thing) || !land.every((w) => ofPlace(w, foe))) return unread(placesIn(land));
        from.push(land);
      } else if (!from.length) return [];
    } else if (!troops && strange.length) {
      // "Evacuate Crimea" may be of its people, and "Withdraw in good order from Crimea" of the army.
      if (anyIn(thing, OTHER_THING)) return [];
      return unread(placesIn(/^(?:evacuat|эваку|евакую)/.test(words[verb].low) ? [...thing, ...from.flat()] : from.flat()));
    }
    // A line or a town is drawn back from, and a border is no land.
    if (from.length && from.every((p) => p.slice(0, 3).some((w) => /^(?:border|frontier|front|границ|рубеж|фронт|кордон)/.test(w.low)))) return [];

    const its = from.some(itsLand) || anyIn(thing, /^(?:there|оттуда|звідти)$/) ? foe.who(order) : undefined;
    const held = from.some((p) => itsLand(p) && takenLand(p));
    const left = from.filter((p) => !itsLand(p)).map((p) => landName(beforeWith(p)));
    const kept = but.map(raw);
    // The rest of the sentence: more land left, or land kept.
    for (const x of clauses.slice(i + 1)) {
      if (x.sentence !== c.sentence) break;
      if (BUT.has(x.by) || WITHOUT.test(x.words[0].low) || NEGATED.has(x.words[0].low) || KEEP.test(x.words[0].low)) {
        if (anyIn(x.words, NEGATED) || anyIn(x.words, WITHOUT) || anyIn(x.words, KEEP)) kept.push(raw(x.words));
        continue;
      }
      const list = x.words.filter((w) => !FROM.has(w.low) && !FROM_OR_WITH.has(w.low) && w.low !== "the");
      if (!left.length || !(AND.has(x.by) || x.by === "," || x.by === "(") || leavesBy(x.words) >= 0 || list.length > 4 || !list.length || !isPlace(list[0])) break;
      const cut = list.findIndex((w) => CUT.has(w.low));
      left.push(landName(cut < 0 ? list : list.slice(0, cut)));
    }
    if (!left.length && !its) {
      // "Withdraw our troops": from where, nobody is told; from a line, or to a town, they are moved.
      const told = troops && (anyIn(words, HOME) || (!moved && !anyIn(words, POSITION) && !anyIn(words, FROM_UNDER)));
      return told ? [{ from: [], but: kept, troops, open: true }] : [];
    }
    return [{ from: left, but: kept, ...(its ? { its } : {}), ...(held ? { held } : {}), ...(one ? { one } : {}), troops, open: hangs(clauses, i) || offered || (carried && AND.has(c.by)) }];
  });
}

/** Land an order hands to an enemy, or gives back. */
export interface Ceded {
  /** What the land is called. */
  what: string;
  /** All that is held of those enemies, by whose it is and no name: "Give Ukraine back its land". None of them named: of everyone. */
  all?: true;
  /** The enemies it goes to, by the clause or, where that names none, by the order. None: nobody is named, and whose the land is says it. */
  to: readonly string[];
  /** Under a condition, only offered, or in words that are not followed. */
  open: boolean;
  /** With nobody named, the verb may also mean to have it back, or to make it what it was: «вернуть Карелию», "Return Detroit to its glory". */
  regain?: true;
  /** It goes back by the peace the same order asks of that enemy: one order, one act. */
  byPeace?: true;
  /** The enemies the same order asks for peace, where the land is a place by name and whose it is the map says; none listed is all of them. */
  peace?: readonly string[];
  /** It passes to the government the same order sets up, and to no enemy. */
  founding?: true;
}

/** Verbs that give land away only where a land and an enemy hang on them: "Surrender Danzig to Germany", "Leave Crimea to Ukraine". */
const YIELD_LAND = /^(?:surrender|leave|сдать|сдадим|здати|здамо|оставить|залишити)$/;
/** An order to give, and not what was given or who gives: "return", «вернуть», «отдаём»; not "the returned land", «возвращение». */
const GIVING = /^(?:return|give|hand|cede|transfer|surrender|\p{Script=Cyrillic}+(?:ть|ти|ем|им|ємо|емо|имо|ите|йте|іть))$/u;
/** The same done to the land: "must be returned", «должен быть возвращён». */
const GIVEN = /^(?:returned|given|handed|ceded|transferred|surrendered|(?:возвращ|передан|отдан|уступл|поверн|відда|поступл)\p{L}*)$/u;
const BE = /^(?:be|быть|бути)$/;
/** Of these, the verbs that mean to have back as well as to give back. */
const REGAIN = /^(?:return|restor|giv|верн|возвра|поверн|поверта)/;
/** What sets such a thing going, where it is said by its noun: "Start returning the Sinai"; not «Отметить годовщину возвращения Крыма». */
const STARTING = /^(?:start|begin|agree|accept|order|carry|organi[sz]|complet|allow|permit|approv|ensur|начать|начин|начн|согла|приня|прим|разреш|прика|одобр|заверш|осуществ|организ|обеспеч|почат|почин|почн|погод|прийн|дозвол|наказ|схвал|здійсн|забезпеч)/;
/** The common words a piece of land may be called by, beside its name. */
const GEOGRAPHY =
  /^(?:the|of|all|whole|entire|back|over|up|away|city|cities|town|region|regions|province|provinces|area|areas|district|territory|territories|land|lands|island|islands|peninsula|heights|strip|sector|state|coast|bank|northern|southern|eastern|western|north|south|east|west|part|весь|вся|всю|все|обратно|назад|город\p{L}*|област\p{L}*|кра[йяюе]|провинц\p{L}*|район\p{L}*|территор\p{L}*|земл\p{L}*|земель|остров\p{L}*|полуостров\p{L}*|высот\p{L}*|сектор\p{L}*|берег\p{L}*|(?:северо|юго)?-?(?:северн|южн|восточн|западн)\p{L}*|увесь|усю|усі|всі|назад|міст\p{L}*|област\p{L}*|провінц\p{L}*|терит\p{L}*|острів|острови|півострів|висот\p{L}*|півн\p{L}*|півд\p{L}*|схід\p{L}*|захід\p{L}*)$/u;

const PEACE_WORD = /^(?:peace|мир|мира|миру|миром)$/;
const DATIVE = /^(?:it|them|him|им|ему|ей|їм|йому|їй)$/;
/** Before the one it goes to, or the place where something is done. */
const TOWARDS = /^(?:to|into|in|at|on|for|over|в|во|на|к|ко|до|у|над|для|о|об|про|за|по)$/;

/** A piece of what is given: the land, and to whom; null where a word of it is neither. */
interface Given {
  land: Word[];
  to: readonly string[];
  /** "It", "them", "the enemy": whom the order has named. */
  them: boolean;
}
/** Under whom a land comes, beside the name: "to the Egyptian government", "to Ukrainian control". */
const RULE = /^(?:government|people|state|rule|control|sovereignty|authorities|administration|правительств\p{L}*|народ\p{L}*|власт\p{L}*|уряд\p{L}*|влад\p{L}*)$/u;
/** Reads the words that hang on a verb of giving: land by its name or as land, whom it goes to, and nothing else. */
function givenIn(words: readonly Word[], foe: Naming, own: Naming): Given | null {
  const land: Word[] = [];
  const them = anyIn(words, DATIVE) || anyIn(words, THEM) || anyFoe(words, foe);
  for (let j = 0; j < words.length; j++) {
    const [w, next] = [words[j], words.slice(j + 1).find((x) => !/^(?:the|all|of)$/.test(x.low))];
    if (DATIVE.test(w.low) || THEM.has(w.low) || PLAIN.has(w.low) || SUBJECT.has(w.low) || anyFoe([w], foe) || (RULE.test(w.low) && words.slice(0, j).some((x) => foe.part(x.raw)))) continue;
    if (TOWARDS.test(w.low)) {
      // "To Egypt" says to whom; "to Crimea", «в Крыму» name no land that is given.
      if (w.low !== "to" || !next || !(foe.part(next.raw) || DATIVE.test(next.low) || THEM.has(next.low) || anyFoe([next], foe))) return null;
    } else if (foe.part(w.raw)) continue;
    else if (isPlace(w) || GEOGRAPHY.test(w.low)) land.push(w);
    else return null;
  }
  if (land.length > 0 && land.every((w) => own.part(w.raw) || (!isPlace(w) && !LAND.test(w.low)))) return land.some((w) => own.part(w.raw)) ? null : { land: [], to: foe.who(raw(words)), them };
  return { land, to: foe.who(raw(words)), them };
}

/**
 * The land an order cedes or gives back to an enemy, in so many words: "Cede Karelia to Finland", «Вернуть Египту Синай». `named`:
 * whether a text names any other country, whose affair with the player the game master settles: "Cede Alaska to Canada".
 */
export function cededIn(order: string, foe: Naming, own: Naming, named: (text: string) => boolean = () => false): Ceded[] {
  const clauses = clausesOf(order);
  /** Whether a peace is spoken of beside it: "Make peace with Finland and cede Vyborg" says to whom. */
  const peace = clauses.some((c) => c.words.some((w) => PEACE_WORD.test(w.low) || WAR.test(w.low)));
  return clauses.flatMap((c, i): Ceded[] => {
    const { words } = c;
    const verb = c.question ? -1 : words.findIndex((w, j) => (GIVE_LAND.test(w.low) || YIELD_LAND.test(w.low) || (GIVEN.test(w.low) && BE.test(words[j - 1]?.low ?? ""))) && !(w.low.startsWith("giv") && words[j + 1]?.low === "up"));
    if (verb < 0 || denies(words) || anyIn(words, VERDICT)) return [];
    if (toThatGovernment(clauses, i, foe)) return [{ what: "", all: true, to: foe.who(order), open: false, founding: true }];
    const { low } = words[verb];
    // «Крым вернуть Украине», "The Sinai must be returned to Egypt": the land, or the enemy, before the verb.
    const passive = GIVEN.test(low) && BE.test(words[verb - 1]?.low ?? "");
    // «Быть» of «должен быть возвращён» is a verb by its ending, and stands there by itself.
    const leading = (w: Word) => (passive && BE.test(w.low)) || ((ofPlace(w, foe) || anyFoe([w], foe)) && !VERBISH.test(w.low) && ![PRESSED, REFUSED, PLANNED, OFFERED].some((re) => re.test(w.low)));
    const first =
      (passive ? words.slice(0, verb).every((w) => leading(w) || /^(?:должен|повинен)$/.test(w.low)) : LAST.test(low) && words.slice(0, verb).every((w) => leading(w) && (!SUBJECT.has(w.low) || /^(?:мы|ми|я)$/.test(w.low)) && (!BETWEEN.has(w.low) || /^(?:надо|нужно|пора|треба|потрібно|время|час)$/.test(w.low)))) &&
      (takenLand(words.slice(0, verb)) || words.slice(0, verb).some((w) => foe.part(w.raw) || (isPlace(w) && !bare(w))));
    const [head, after] = first ? [[], [...words.slice(0, verb).filter((w) => !bare(w) && !BE.test(w.low) && !/^(?:должен|повинен)$/.test(w.low)), ...words.slice(verb + 1)]] : [words.slice(0, verb), words.slice(verb + 1)];
    const before = clauses.filter((x, j) => j < i && x.sentence === c.sentence);
    // "Offer Egypt the return of the Sinai" is only an offer, and is told of.
    const offered = anyIn(head, OFFERED);
    if (anyIn(head, PRESSED) || anyIn(head, REFUSED) || anyIn(head, PLANNED) || (!offered && (anyIn(head, THEM) || anyIn(head, THEY) || anyFoe(head, foe) || foe.who(raw(head)).length > 0))) return [];
    if (before.some((x) => presses(x.words, foe) || (forbids(x.words) && /^[a-z]/.test(words[0].low) && (AND.has(c.by) || /^(?:or|nor)$/.test(c.by) || onlyDenies(x.words))) || x.words.every((w) => foe.part(w.raw)))) return [];
    if (!offered && head.some((w) => isPlace(w) && !own.part(w.raw) && !bare(w) && w !== words[0])) return [];
    // From whom it is had back: "Return Karelia from Finland", «Вернуть Крым у Украины».
    const at = after.findIndex((w) => /^(?:from|из|у|от|з|із|від)$/.test(w.low));
    // "Cede Lublin to Germany for peace": what it is given for is not carried out by itself, and the player is told.
    const ofPeace = (x: Word) => PEACE_WORD.test(x.low) || WAR.test(x.low);
    const price = after.findIndex((w, j) => (/^(?:for|in|to|за|ради|в|во|на|заради|у)$/.test(w.low) || WHY.has(w.low)) && after.slice(j + 1, j + 5).some(ofPeace) && !after.slice(j + 1).some(isPlace));
    const ends = [at, price].filter((x) => x >= 0);
    const given = ends.length ? after.slice(0, Math.min(...ends)) : after;
    // "Give Ukraine back its land", «вернуть Египту оккупированные земли», "Return the land we took from Egypt": all that is held of it.
    const whole = price < 0 ? after : after.slice(0, price);
    const all = givesBackAll(low, whole, foe);
    // Land is given to that enemy in words not followed – "Give Egypt the land around the canal" –: it stays, and the player is told.
    const ofLand = whole.some((w) => /^(?:lands?$|territor|provinc|region|island|земл|территор|провинц|остров|терит|провінц|остр[іо]в)/.test(w.low));
    // "The land to the people" names no People's Republic: a word in small letters is an enemy's name only by itself.
    const theirs = whole.findIndex((w) => foe.part(w.raw) && (isPlace(w) || foe.who(w.raw).length > 0));
    const unread = !all && ofLand && theirs >= 0 && whole[0].low !== "to" && !anyIn(whole, TROOPS) && !whole.some((w) => isPlace(w) && !foe.part(w.raw)) && (theirs === 0 || whole.slice(Math.max(0, theirs - 4), theirs).some((w) => w.low === "to"));

    // "The Sinai to Egypt | and the Golan to Syria", "the Sinai | and the Golan to Egypt and Syria": the clauses after it that name land or
    // an enemy and nothing more. One that names both beside other words is told of.
    const parts: (Given | null)[] = [givenIn(given, foe, own)];
    const lost: string[] = [];
    let end = i + 1;
    if (!ends.length && parts[0] && (parts[0].land.length > 0 || (parts[0].to.length > 0 && low !== "surrender")))
      for (; end < clauses.length; end++) {
        const x = clauses[end];
        if (x.sentence !== c.sentence || !(AND.has(x.by) || x.by === "," || x.by === "а") || !x.words.some((w) => isPlace(w) || LAND.test(w.low) || foe.part(w.raw))) break;
        const part = givenIn(x.words, foe, own);
        if (!part) {
          const names = x.words.filter((w) => isPlace(w) && !foe.part(w.raw));
          if ((x.words[0].low === "the" || isPlace(x.words[0])) && names.length && !denies(x.words) && !anyIn(x.words, KEEP) && !anyIn(x.words, /^(?:stay|remain|оста)/) && (foe.who(raw(x.words)).length > 0 || anyFoe(x.words, foe))) lost.push(raw(names));
          break;
        }
        parts.push(part);
      }
    // «Уступить Люблин Германии, чтобы закончить войну».
    const next = clauses[end];
    const priced = price >= 0 || (next !== undefined && next.sentence === c.sentence && (WHY.has(next.words[0].low) || next.words[0].low === "to") && next.words.some(ofPeace));
    const open = priced || hangs(clauses, i) || offered;
    if (!foe.who(raw(whole)).length && named(raw(whole))) return [];

    // To whom, where the clause names nobody: the map says whose the land is, where a plain order gives it. "The return of the Sinai" is none.
    const cedes = /^(?:cede|ceding|уступ|поступ)/.test(low);
    const orders = (passive || GIVING.test(low)) && !LEAVE_BE.test(low) && !/^(?:the|our)$/.test(words[verb - 1]?.low ?? "");
    const plain = orders && head.every((w) => bare(w) || w.low === "to");
    const spokenOf = !orders && !offered && !head.every((w) => bare(w) || w.low === "to" || STARTING.test(w.low));
    const regain = REGAIN.test(low) ? { regain: true as const } : {};
    // The reader that makes the peace is asked first: "Peace with Poland, return its land" was two acts, and a no to this one was
    // stepped round by that one. A peace with a price beside it is no act to it, and is set to a beaten enemy all the same
    // (warWord.ts soughtIn).
    const peaces = [
      ...endingsIn(order, foe, own).flatMap((e) => (e.act === "peace" || e.act === "offer" ? [e.with] : [])),
      ...clauses.flatMap((x) => (x !== c && !x.question && ordersPeace(x.words) ? [foe.who(raw(x.words))] : [])),
    ];
    if (all || unread) {
      const said = foe.who(raw(whole));
      const to = said.length ? said : foe.who(order);
      // Where the order asks a peace of that enemy, the land goes back by the peace: one order, one act.
      const settled = peaces.some((who) => !who.length || who.some((t) => to.includes(t)));
      return !to.length && !plain ? [] : [{ what: "", all: true, to, open: unread || open, ...(to.length ? {} : regain), ...(settled ? { byPeace: true as const } : {}) }];
    }
    if (parts[0] === null) {
      // «Вернуть все оккупированные территории»: all that is held, whoever's it is.
      if (plain && at < 0 && takenLand(whole) && !foe.who(raw(whole)).length && whole.every((w) => TAKEN.test(w.low) || GEOGRAPHY.test(w.low) || bare(w))) return [{ what: "", all: true, to: [], open, ...regain }];
      // Land given in words that are not followed: "Return Crimea to its rightful owner". Not "Give Crimea autonomy", nor what is done there.
      const until = whole.findIndex((w) => /^(?:from|из|у|от|з|із|від)$/.test(w.low) || w.low === "except" || KEEP.test(w.low) || /^(?:without|кроме|крім|окрім|без)$/.test(w.low));
      const said = until < 0 ? whole : whole.slice(0, until);
      const object = said.filter((w, j) => isPlace(w) && !foe.part(w.raw) && !own.part(w.raw) && !/'s?$/.test(w.low) && said.slice(0, j).every((x) => ofPlace(x, foe) || PART.test(x.low)) && !said.slice(Math.max(0, j - 2), j).some((x) => TOWARDS.test(x.low)));
      const who = foe.who(raw(said)).length > 0 || anyFoe(said, foe);
      // By the case of the name it is given away, and nothing is given to it: «Вернуть Крыму статус курорта».
      const away = /^(?:return|cede|hand|surrender|transfer|отда|уступ|переда|верн|возвра|сда|поступ|відда|поверн|зда)/.test(low) && object.length > 0 && !/^\p{Script=Cyrillic}.*(?:у|ю|е|і|ам|ям)$/u.test(object[0].low);
      const goes = who || away || (!low.startsWith("restor") && anyIn(said, /^(?:to|back|обратно|назад)$/));
      if (!object.length || !goes || (spokenOf && !who) || (LEAVE_BE.test(low) && (!who || anyIn(said, AS_IT_IS))) || anyIn(said, TROOPS) || anyIn(said, ELSE) || anyIn(said, /^\d/)) return [];
      return [{ what: landName(object), to: foe.who(raw(said)), open: true, ...(who ? {} : regain) }];
    }
    const read = parts.filter((p) => p !== null);
    const everyone = [...new Set(read.flatMap((p) => p.to))];
    const spoken = read.some((p) => p.them) || (cedes && peace) ? foe.who(order) : [];
    // With those named alone beside it: "the Golan to Egypt | and Syria", "Give Egypt | and Syria back their land".
    const whose = read.map((p, k) => {
      if (!p.to.length || !p.land.length) return p.to;
      let [from, to] = [k, k + 1];
      while (from > 0 && !read[from - 1].land.length) from--;
      while (to < read.length && !read[to].land.length) to++;
      return [...new Set(read.slice(from, to).flatMap((x) => x.to))];
    });
    let last: readonly string[] = [];
    const out = read.flatMap((p, k): Ceded[] => {
      if (whose[k].length) last = whose[k];
      if (!p.land.length) return [];
      const to = last.length ? last : everyone.length ? everyone : spoken;
      // "Leave Crimea" is a withdrawal (leavingIn), and "Restore Crimea" builds it up again.
      if (!to.length && (LEAVE_BE.test(low) || low.startsWith("restor") || spokenOf)) return [];
      const what = landName(p.land);
      // "Give Egypt | and Syria back their land".
      if (!p.land.some(isPlace)) return read.length > 1 && to.length ? [{ what: "", all: true, to, open }] : [];
      // "Start returning", "the return of the Sinai" are no plain order, and are told of.
      return [{ what, to, open: open || (!to.length && (!plain || p.them)), ...(to.length ? {} : regain), ...(peaces.length ? { peace: peaces.some((who) => !who.length) ? [] : peaces.flat() } : {}) }];
    });
    return [...out, ...lost.map((what) => ({ what, to: [], open: true }))];
  });
}
/** What else speaks of a land being left or given away, in forms that are no order this reader follows: "Crimea must be abandoned", «Уход из Крыма». */
const GOES =
  /^(?:relinquish|renounc|handover|yield$|concede$|уход$|ухода$|уходить$|покинут$|оставлен[аоы]?$|эвакуирован[аоы]?$|сдач|здач|відхід$|покинут[оаі]$|залишен[оаі]$|отрекаемся$|отречься$|зректися$)/;
/** To give a claim or a land up, by what stands right after it: «Отказаться от Крыма»; not «отказаться от вывода войск». */
const RENOUNCE = /^(?:отказаться|откажемся|отказываемся|відмовитися|відмовитись|відмовляємося)$/;

/**
 * The land an order speaks of leaving or giving away in none of the forms above, clause by clause. No list of verbs is ever whole, so what
 * is left of them is told to the game master, and the land stays (PM, 22 December 2026). Not a refusal, a plan or
 * another's doing.
 */
export function unreadLand(order: string, foe: Naming): string[] {
  const clauses = clausesOf(order);
  return clauses.flatMap(({ words, question }, i): string[] => {
    if (question || denies(words) || anyIn(words, PLANNED) || anyIn(words, PRESSED) || anyIn(words, THEY) || anyIn(words, ELSE) || partOfArmy(words)) return [];
    const up = words.findIndex((w, j) => RENOUNCE.test(w.low) && /^(?:от|від)$/.test(words[j + 1]?.low ?? "") && words[j + 2] !== undefined && isPlace(words[j + 2]));
    if (up >= 0) return [placesIn(words.slice(up + 2))];
    if (anyIn(words, REFUSED) || anyIn(words, VERDICT) || clauses.some((x, j) => j < i && x.sentence === clauses[i].sentence && (presses(x.words, foe) || forbids(x.words)))) return [];
    const goes = words.findIndex((w, j) => GOES.test(w.low) || (/^(?:abandoned|vacated|evacuated|left)$/.test(w.low) && words[j - 1]?.low === "be"));
    if (goes < 0 || leavesBy(words) >= 0) return [];
    // Not what goes on in a land, or on the way to it: "the handover of prisoners in Crimea".
    const land = words.filter((w, j) => j !== goes && isPlace(w) && !words.slice(Math.max(0, j - 2), j).some((x) => TOWARDS.test(x.low)));
    return land.length ? [placesIn(land)] : [];
  });
}
