import type { CountryState, GameState } from "./types";

/**
 * What the player's orders say of ending a war: a surrender, the enemy's terms or its peace taken, a peace asked for, a
 * ceasefire taken. One reader for all of them (engine/warWord.ts orderedEnds).
 *
 * The reading decides nothing (PM, 22 December 2026, after a second review found ten more orders misread): the page asks
 * the player before the turn goes out, and the engine ends a war only on the answer (engine/warWord.ts confirmedEnds). So a
 * doubt may be read as an end – a question more costs a click – while a refusal said in plain words is still none.
 *
 * What a reader of such an order needs (PM, 22 December 2026, after eight misread orders of one cause: lists of words held
 * against the whole order):
 *
 * 1. The clause that carries the act: a verb of giving in, of taking or of making, and what hangs on that verb – the terms,
 *    the offer, the peace, the ceasefire. "Take" and "ceasefire" in one order are no ceasefire taken.
 * 2. Who does it: the player's own government – a bare order, "we", "our government", the country's name, its envoy. A
 *    garrison, a militia, or the enemy the order speaks to is another.
 * 3. To whom: the enemy by any name it goes by, "them" where the order has spoken of the war, or nobody. Every word of that
 *    phrase has to be accounted for: what is left over ("on Danzig", "loan", "is treason") makes it about something else.
 * 4. What turns it round, said in that clause or of it: a negation, a condition, an "or", a price, a verdict after a dash
 *    («– предательство», «– значит погибнуть»), an attack on the same enemy ordered beside it. Why it is done ("resistance
 *    is impossible", "to prevent more deaths") and how soon ("at once", «пока не поздно») turn nothing round, and neither
 *    does what another sentence says of something else.
 *
 * The lists below say what is understood, and a word in none of them leaves the clause unread – not the other way round.
 * Pure.
 */

/**
 * `surrender` and `terms` give in: `terms` accepts the enemy's, which are its standing offer where it has made one. `offer`
 * accepts an offer, a treaty or an ultimatum, and `peace` asks for peace: both take an offer that stands, and are nothing
 * without one. `ceasefire` takes a ceasefire the enemy has proposed, or asks for one.
 */
export type EndingAct = "surrender" | "terms" | "offer" | "peace" | "ceasefire";
export interface Ending {
  act: EndingAct;
  /**
   * The enemies it is with, by the words that name them: those the act was given to, up to a reason ("Surrender to Germany
   * | so that we can fight the Soviet Union"), in brackets after it, or in the clause that spoke of the offer. None: nobody is named.
   */
  with: string[];
  /** The enemies the same order fights on against: "Accept Egypt's terms and fight on against Syria". */
  against: string[];
  /** Where a ceasefire is said to be, with the preposition, where no enemy is named: whose it is, the place decides (engine/warWord.ts endingsOf). */
  place?: string;
  /** Beside a place: it says that the guns stop ("cease fire"), where a truce may be anybody's. */
  fire?: true;
}

/** The camps of the world wars, whose names are the enemy's only for a player that fights against them. */
export type Camp = "allies" | "axis";
/** How an order speaks of a side: the countries of it that a text names, whether a word is part of such a name, and the camps it is. */
export interface Naming {
  who: (text: string) => readonly string[];
  part: (word: string) => boolean;
  camps?: readonly Camp[];
  /** The enemies in the wars a text names by the war's own name or by where it is fought, all its words told: "in Vietnam". */
  war?: (text: string) => readonly string[];
  /** Whether the player holds the land a text names, all of it an enemy's: "return the Sinai" gives it, and asks for nothing. */
  holds?: (text: string) => boolean;
}

export interface Word {
  raw: string;
  low: string;
}
/** A clause of an order, with the word or mark that joins it to the one before ("" at the start of a sentence). */
export interface Clause {
  words: Word[];
  by: string;
  sentence: number;
  question: boolean;
}
type Whom = "enemy" | "them" | "bare";
interface Read {
  act: EndingAct;
  /** Whether the player's side is named as the one who does it. */
  own: boolean;
  to: Whom;
  /** The words of the clause that say with whom: all of them up to a reason. */
  said: readonly Word[];
  /** It speaks of peace or a ceasefire by itself: "their peace offer" is the enemy's, whoever the order has spoken of before. */
  peaceful?: boolean;
  /** The enemies, where the war is named and not they: "End the war in Vietnam". */
  with?: readonly string[];
  /** Where a ceasefire is said to be: "in Sinai", «на занятых рубежах», "in the cabinet". */
  place?: readonly Word[];
  /** It says that the guns stop, and not only "a truce". */
  fire?: boolean;
  /** Only stops the fighting: beside another act of the same order it is that act's own beginning ("Cease fire and surrender"). */
  soft?: boolean;
}

export const wordSet = (words: string): ReadonlySet<string> => new Set(words.split(/\s+/).filter(Boolean));
export const raw = (words: readonly Word[]) => words.map((w) => w.raw).join(" ");
export const lowered = (words: readonly Word[]) => ` ${words.map((w) => w.low.replaceAll("-", " ")).join(" ")} `;
export const anyIn = (words: readonly Word[], what: ReadonlySet<string> | RegExp) => words.some((w) => (what instanceof RegExp ? what.test(w.low) : what.has(w.low)));

// ── The act: its verbs, and what hangs on them ───────────────────────────────────────────────────────────────────────────

/** Verbs of giving in, by who they need: an order or an infinitive stands bare; "I" or "we" is in the ending; or a subject is named. */
const YIELD_BARE = wordSet("surrender capitulate капитулировать сдаться сдатся сдаваться капітулювати здатися здатись здаватися");
const YIELD_WE = wordSet("капитулируем сдаемся сдадимся капитулирую сдаюсь капітулюємо здаємося здаємось здамося капітулюю здаюсь здаюся");
const YIELD_NAMED = wordSet("surrenders capitulates surrendering capitulating капитулирует сдается капітулює");
const YIELD_NOUN = wordSet("surrender capitulation капитуляция капитуляцию капитуляции капітуляція капітуляцію капітуляції");
/** The orders that make a capitulation the government's own act: "announce our surrender", «подписать капитуляцию». */
const YIELD_ACT = wordSet("announce declare proclaim sign offer подписать подписываем объявить объявляем провозгласить заявить согласиться підписати підписуємо оголосити оголошуємо проголосити заявити погодитися");
/** What says that a surrender is a whole one: "Unconditional surrender", «Безоговорочная капитуляция». */
const WHOLE_YIELD = /^(?:unconditional|full|total|complete|general|безоговорочн|безусловн|полн|общ|беззастережн|безумовн|повн|загальн)/;
/** What stands between the verb and the surrender it makes the government's own: "sign the act of", «подписать акт о». */
const OF_YIELD = /^(?:our|a|an|the|act|instrument|document|of|formal|о|об|на|про|акт|акта|документ|нашу|нашей|нашої|свою|своей|своєї)$/;
/** Verbs that accept the enemy's terms, which gives in; and those that only take what is offered. */
const ACCEPT = wordSet(`accept accepts accepting agree agrees принять принимаем примем принимаю принимает примите согласиться соглашаемся согласимся соглашаюсь согласны согласен
  прийняти приймаємо приймемо приймаю приймає прийміть погодитися погодитись погоджуємося погоджуємось погодимося погодимось погоджуюся згодні згоден`);
const SIGN = wordSet("take grant grants удовлетворить удовлетворяем задовольнити задовольняємо sign signs signing подписать подписываем подпишем подписывает подпишите пойти підписати підписуємо підпишемо підписує підпишіть піти");
const MAKE = wordSet("make makes making conclude concludes reach заключить заключаем заключим заключаю заключает заключите укласти укладаємо укладемо укладаю укладає укладіть досягти");
const ASK = wordSet(`sue ask seek offer propose beg plead want просить просим попросить попросим запросить предложить предлагаем искать ищем хотим желаем
  просити просимо попросити попросимо запропонувати пропонуємо шукати шукаємо хочемо прагнемо`);
const RECONCILE = /^(?:помир|замир)(?:иться|имся|ись|итися|итись|имося|имось)$/;
/** «Закончить войну», "leave the war", «вывести страну из войны». Not "finish", which may be by winning it. */
const OUT_OF_WAR = /^(?:withdraw|pull$|вывест|вывед|выводи|вивест|вивед|виводи)/;
const END_WAR = /^(?:(?:ends?|stops?|leaves?|exit|quit)$|законч|заверш|прекра|останов|выйти|выходим|выйдем|покинуть|закінч|припин|зупин|вийти|виходимо|вийдемо)/;
export const WAR = /^(?:war|войну|войны|війну|війни|conflict|конфликта?|конфлікту?)$/;
/** What stops the guns and makes no peace: "stop the fighting", «прекратить огонь», «припинити бойові дії». */
const STOP_FIRE = /^(?:cease|halt|suspend|приостан|призупин)/;
const FIRE = /^(?:fighting|hostilities|огонь|огня|вогонь|вогню)$/;
const COMBAT = /^(?:combat|military|боевые|боевых|бойові|бойових|военные|военных|воєнні|воєнних)$/;
/** A ceasefire by a word of guns and armies: «перемирие» and "truce" are said of a quarrel too. */
const GUNS = /^(?:armistice|cease-?fire|fire$|огня$|вогню$)/;
const ACTIONS = /^(?:operations|actions|действия|действий|дії|дій)$/;
/** The surrender of a town or a garrison, in Russian and Ukrainian one word with the handing over of anything: «сдача жилья». */
const HANDING = /^(?:сдач|здач)/;
/** Verbs by which a government stops its own guns in so many words: "declare a ceasefire", «объявить перемирие». */
const DECLARE = wordSet("declare declares announce announces proclaim order объявить объявляем объявим объявляю провозгласить оголосити оголошуємо оголосимо проголосити");

/** Verbs that bring a ceasefire about, and of nothing else say no such thing: "Request a ceasefire", «Ввести режим прекращения огня». */
const PAUSING = wordSet(`request call establish introduce start begin implement institute enact arrange secure
  ввести вводим введем начать начинаем начнем установить устанавливаем установим обеспечить запросить
  запровадити запроваджуємо запровадимо увести вводимо почати починаємо почнемо розпочати встановити встановлюємо встановимо забезпечити`);

const TERMS = /^(?:terms|условия|условиями|условиям|умови|умовами|умовам)$/;
const OFFER = /^(?:offers?$|proposals?$|requests?$|предложени|пропозиц|просьб|прохан)/;
/** What the enemy asks of the player: granted, it gives nobody in. */
const REQUEST = /^(?:requests?$|просьб|прохан)/;
const DEMANDED = /^(?:demands|требовани|вимог)/;
const TREATY = /^(?:treaty|договор|договір|угод)/;
/** An agreement is of anything unless it is said to be of peace. */
const AGREEMENT = /^(?:agreement|settlement|соглашени)/;
const ULTIMATUM = /^(?:ultimatum|ультиматум)/;
const PEACE = /^(?:peace|мира?|миру|миром|мире|мирі)$/;
const PEACEFUL = /^(?:peace$|мирн|мира?$|миру$|миром$|мире$|мирі$)/;
const YIELDED = /^(?:surrender|capitul|капитул|сдач|капітул|здач)/;
/** Whether a word opens the name of a ceasefire: it stops the war where it stands, and is no surrender and no peace. */
const isPause = (words: readonly Word[], j: number) => {
  const [low, next] = [words[j].low, words[j + 1]?.low];
  return /^(?:armistice|truce|cease-?fire|перемир)/.test(low) || (low === "cease" && next === "fire") || (/^прекращени/.test(low) && next === "огня") || (/^припиненн/.test(low) && next === "вогню");
};
const isObject = (words: readonly Word[], j: number) => [TERMS, OFFER, DEMANDED, TREATY, AGREEMENT, ULTIMATUM, PEACE].some((re) => re.test(words[j].low)) || isPause(words, j);

// ── Who does it, and to whom ─────────────────────────────────────────────────────────────────────────────────────────────

/** Words that change nothing about who gives in or how. */
export const PLAIN = wordSet(`please now then so just simply immediately finally today unconditionally fully completely formally officially peacefully ok okay honourably honorably
  немедленно сейчас сегодня срочно безоговорочно полностью просто официально пожалуйста наконец все уже тогда сразу
  негайно зараз сьогодні терміново беззастережно безумовно повністю офіційно будь ласка нарешті вже тоді одразу`);
/** The player's government as the subject, and what stands between it and the verb. */
export const SUBJECT = wordSet("we we'll we're we've i our my government cabinet мы я нам наше наша нашей нашему правительство правительству кабинет ми наш нашого нашій уряд уряду кабінет");
const HOMELAND = wordSet("country nation state страна стране государство государству країна країні держава державі");
const HOMELAND_OURS = wordSet("our my наша нашей наше нашему нашій");
export const BETWEEN = wordSet(`the will shall must should have has to are is am need decided agree agreed ready want choose forced let us let's time that
  должны должно должна вынуждены вынуждено вынуждена готовы готово согласны решили решило решаем надо нужно нужен придется пора время давайте будем хотим что у нас
  мусимо мусить повинні повинен повинна змушені змушений готові готовий згодні вирішили вирішив треба потрібно потрібен доведеться час будемо хочемо що`);
/** Who signs for the government: its envoys and ministers, those who send them, and where they are sent. */
const ENVOY = /^(?:ambassador|envoys?$|delegat|diplomat|negotiator|ministers?$|plenipotentiar|пос(?:ол|ла|лу|лом|лы|лов|лам|лів|лові|ли)$|посланник|делегац|дипломат|министр|переговорщик|парламентер|делегаці|міністр|посланц)/;
export const SENDING = wordSet("order instruct direct authorise authorize empower send appoint ask tell поручить поручаем приказать уполномочить отправить послать направить велеть доручити доручаємо наказати уповноважити відправити надіслати направити послати");
const OFFICE = wordSet("a an of foreign affairs prime иностранных дел закордонних справ");
const PLACE = wordSet("to in at from в во у до на");
/** The enemy without a name, as one gives in to it, and the pronouns that may stand for it. */
export const THEM = wordSet("them him her their his its им ими ними нему ему ей ею ней нею их его ее нее їм їхні їхній їхню їх нього йому його їй нею неї її");
const FOE = wordSet(`enemy enemy's enemies invader invaders invader's aggressor aggressors aggressor's occupiers victors
  врагу врагом врагам врагами врага противнику противником противника агрессору агрессором агрессора захватчикам захватчиками оккупантам оккупантами победителю победителям победителя вражеские
  ворогу ворогові ворогом ворогам ворогами ворога супротивнику супротивником супротивника противникові агресору агресором агресора загарбникам загарбниками окупантам окупантами переможцю переможця ворожі`);
/** The camps by the words for them (Naming.camps): "the Allied terms" are the enemy's for Germany, and a friend's for Poland beside Britain. */
const CAMP_WORDS: Record<Camp, RegExp> = {
  allies: /^(?:allies|allied|entente|coalition|союзник(?:ам|ами|ов|ів)|антант(?:е|ой|ы|і|ою|и)|коалици[ией]|коаліці[їйює]+)$/,
  axis: /^axis$/,
};
/** Whether a word is one for the enemy without its name. */
const isFoe = (w: Word, foe: Naming) => FOE.has(w.low) || (foe.camps ?? []).some((c) => CAMP_WORDS[c].test(w.low));
export const anyFoe = (words: readonly Word[], foe: Naming) => words.some((w) => isFoe(w, foe));
/** What may stand beside the enemy's name where one gives in to it: «перед Советским Союзом», where the game's name is «СССР». */
const BESIDE = wordSet(`the of with army armies government command high forces troops mercy demands terms on union empire kingdom republic states
  армии армией правительству правительством командованию командованием милость условиях требованиям с союзу союзом союза империи империей королевству королевством королевства республике республикой республики штатам штатами штатов
  армії армією уряду урядом командуванню командуванням милість ласку умовах вимогам з імперії імперією королівству королівством королівства республіці республікою республіки`);
/** The noun of a state's full name, before which its adjective stands: «Соединённым Королевством». */
const REALM = /^(?:union|empire|kingdom|republic|states|союз|импери|королевств|республик|штат|імпері|королівств|республік)/;
/** The adjective two states share: which of them, the noun says. */
const UNITED = /^(?:united|соединенн|сполучен)/;
/** What people put before a country's name: "Great Britain", "the Third Reich", «фашистской Германии». Only just before the name. */
const EPITHETS = wordSet("great third new imperial royal fascist communist mighty victorious almighty hated damned cursed");
const NO_EPITHET = wordSet("north south east west northern southern eastern western not neither other another every all any our my anti");
const NO_EPITHET_CYRILLIC = /^(?:север|южн|восточн|западн|північ|півден|східн|західн|наш|сво|друг|інш|люб|всяк)/;
function epithet(w: Word): boolean {
  if (/^\p{Script=Cyrillic}/u.test(w.low)) return !NO_EPITHET_CYRILLIC.test(w.low) && /(?:ой|ей|ою|ею|ым|им|ім|ому|ему|ого|его|ій|ої)$/.test(w.low);
  return !NO_EPITHET.has(w.low) && (EPITHETS.has(w.low) || /(?:ist|less)$/.test(w.low) || (/^\p{Lu}/u.test(w.raw) && w.raw !== w.raw.toUpperCase()));
}

// ── What turns it round, and what does not ───────────────────────────────────────────────────────────────────────────────

export const NEGATED = wordSet("no not never none nobody nothing не нет ни никогда никому ничего нікому ніколи ні немає нічого жодних");
/** Whether words refuse what they speak of: by a plain "no", by "don't" or "cannot", by «никакого мира». */
export const denies = (words: readonly Word[]) => anyIn(words, NEGATED) || anyIn(words, /(?:n't$|^cannot$|^никак(?:ого|ой|их|ие)$|^жодн)/);
/** Whether a clause forbids what it says, and with it what is joined to it: "Don't give up and make peace". Not "We can't hold out". */
export const forbids = (words: readonly Word[]) => anyIn(words, NEGATED) || /^(?:don't|mustn't|shouldn't)$/.test(words.find((w) => !PLAIN.has(w.low) && !SUBJECT.has(w.low))?.low ?? "");
/** Whether a clause only opens a refusal, and leaves the verb to the next: "Do not, under any circumstances, make peace". */
export const onlyDenies = (words: readonly Word[]) => denies(words) && words.every((w) => denies([w]) || /^(?:do|under|any|circumstances|ever|at|all|in|way|on|account)$/.test(w.low));
const CONDITION = wordSet("if unless until till when whenever after soon once provided providing case condition resort если когда пока после случае условии якщо коли поки після доки щойно разі");
export const conditional = (words: readonly Word[]) =>
  words.some((w, j) => CONDITION.has(w.low) || (w.low === "умови" && words[j - 1]?.low === "за") || (w.low === "long" && /^(?:as|so)$/.test(words[j - 1]?.low ?? "")));
/** What may stand before the condition where it opens a clause: "only on condition", «но только при условии». */
const TO_CONDITION = wordSet("only even just as so on in the that except только лишь при в во том за у тому тій лише тільки");
export const opensCondition = (words: readonly Word[]) => {
  const at = words.findIndex((w) => !TO_CONDITION.has(w.low));
  return at >= 0 && conditional(words.slice(0, at + 1));
};
const OTHERWISE = wordSet("or или либо або чи");
export const AND = wordSet("and и й і та");
export const BUT = wordSet("but но однако але проте");
const JOINED = new Set([...AND, ...BUT, "then", "а"]);
export const WITHOUT = /^(?:except|excluding|without|кроме|без|крім|окрім)$/;
/** Said of an act, these refuse it: «Сдаться Германии – предательство». */
export const VERDICT = /^(?:refus|reject|forbid|treason|betray|impossib|unthinkab|madness|insult|shame$|crimes?$|death|нельзя|отказ|отвер|запре|невозмож|немысл|недопуст|предат|измен|позор|безум|оскорбл|преступ|смерт|відмов|відхил|заборон|неможлив|неприпуст|зрад|ганьб|образ|злочин)/;
/** What opens a predicate: "… – that is slavery", «Сдаться – значит погибнуть». */
const COPULA = /^(?:is|means|would|that|that's|this|значит|означает|это|есть|равносильно|значить|означає|це|є)$/;
/** After "to", why one gives in and not to whom: "surrender to save the city". */
const SAVING = /^(?:save|avoid|spare|end|stop|halt|prevent|protect|preserve|rescue)$/;
/** What opens a reason or the moment one acts before; nothing after it says what is done or to whom. */
export const WHY = wordSet("чтобы чтоб щоб ради заради потому поскольку ибо бо оскільки because since before so while rather instead lest");
/** Phrases that say how soon, or at what price to oneself: not the "once" and the "not" of a condition. */
const URGENT = [
  /(?<!\p{L})(?:at once|right (?:away|now)|once and for all|(?:as|so) (?:soon|quickly|fast) as (?:possible|we can|you can)|before it(?:['’ʼ]s| is| gets) too late|while (?:there(?:['’ʼ]s| is) still time|we still can)|without (?:any )?(?:further )?delay|at (?:any|all) (?:price|costs?)|whatever (?:it takes|the (?:price|cost)))(?!\p{L})/giu,
  /(?<!\p{L})(?:пока (?:ещ[её] )?(?:не (?:стало |слишком )*поздно|есть время)|как можно (?:скорее|быстрее)|без (?:промедлени[яй]|отлагательств\p{L}*)|не (?:медля|откладывая|теряя времени)|любой ценой)(?!\p{L})/giu,
  /(?<!\p{L})(?:поки (?:ще )?(?:не (?:стало |надто |занадто )*пізно|є час)|якнайшвидше|якомога (?:швидше|скоріше)|без зволікан\p{L}*|не (?:зволікаючи|відкладаючи|гаючи часу)|будь-якою ціною)(?!\p{L})/giu,
];
/** "We have no choice but to surrender": what is left to do, without the "no" of a refusal. */
const NO_CHOICE: readonly (readonly [RegExp, string])[] = [
  [/(?<!\p{L})(?:there(?:['’ʼ]s| is) )?(?:no (?:other )?(?:choice|option|alternative|way)(?: left)?|nothing (?:left|else)(?: to do)?)(?: for us)? but to(?!\p{L})/giu, " must "],
  [/(?<!\p{L})(?:ничего (?:другого |больше )?не оста[её]тся|нет (?:другого |иного )?(?:выбора|выхода)),? кроме(?: как)?(?!\p{L})/giu, " надо "],
  [/(?<!\p{L})(?:нічого (?:іншого |більше )?не (?:залиша|лиша)\p{L}*|нема(?:є)? (?:іншого )?(?:вибору|виходу)),? (?:крім|окрім)(?: як)?(?!\p{L})/giu, " треба "],
];

/** What is handed over instead of the war: a surrender of these is none of the country's. */
const HANDED = wordSet("weapons arms guns city town port province provinces region regions land territory territories island islands colony colonies fleet ships оружие город провинцию провинции области земли территорию територію території зброю місто провінцію провінції");
/** The start of an order put to another: what follows it in the sentence is asked of that other. */
export const ASKED = /^(?:demand|requir|insist|force$|forced$|forcing$|mak|compel|tell|ask|call|urg|expect|wait|order|convinc|persuad|press|warn|offer|propos|threat|command|треб|потреб|застав|принуд|вынуд|прика|сказ|передат|призв|призыв|прос|попрос|ждать|ждем|убед|предлож|вимаг|змус|примус|нака|закли|чека|перекон|запропон)/;
/** Orders that end the fighting, after which a bare "surrender" is still the government's own. */
const ENDING = /^(?:stop|cease|end$|halt|lay$|withdraw|recall|retreat|pull|disband|evacuat|cancel|suspend|прекра|останов|приостан|законч|слож|отвест|отозв|отступ|вывест|распуст|эвак|отмен|припин|зупин|призупин|закінч|склас|відвест|відклик|відступ|вивест|розпуст|евак|скасу)/;
const TELLING = /^(?:announc|declar|tell|inform|notif|broadcast|сообщ|объяв|заяв|повідом|оголос)/;
const TOLD = wordSet("that to the world people them him enemy allies all что миру народу врагу противнику всем що світу ворогу всім");

/** What is said of a cause that is lost, of whose cause it is, and of what there is none left of. */
const DEFEAT = /^(?:lost$|lose$|losing$|defeat|beaten$|broken$|crushed$|destroy|exhaust|collaps|fallen$|fell$|hopeless|impossib|useless|futile|pointless|senseless|doomed$|over$|finished$|betray|проигр|разбит|разгром|уничтож|истощ|рухн|пал[ао]?$|безнадеж|невозмож|бесполез|бессмысл|обречен|кончен|потерян|предал|програ|розбит|розгром|знищ|виснаж|впав$|впала$|безнадій|неможлив|марн|безглузд|приречен|скінчен|втрачен|зрадил)/;
const CAUSE = /^(?:we$|we've$|we're$|our$|us$|all$|everything$|it$|war$|fighting$|battle$|resistance$|struggle$|army$|armies$|front$|fleet$|capital$|мы$|нас$|наш|все$|войн|борьб|сопротивл|арми|фронт|флот|столиц|ми$|війн|боротьб|опір$|опор|армі|усе$)/;
const HOPE = /^(?:hope$|choice$|option$|alternative$|way$|strength$|надежд|выбор|выход|сил$|наді|вибор|вибір|вих[іо]д)/;
const lost = (words: readonly Word[]) => (anyIn(words, DEFEAT) && anyIn(words, CAUSE)) || (words.length > 2 && anyIn(words, NEGATED) && anyIn(words, HOPE));
/** Whether a clause speaks of the war, so that "them" after it are the enemy and not the miners on strike. */
const OF_WAR = /^(?:wars?$|fight|fought$|battle|offensives?$|advance|attack|наступ|атак|resist|army$|armies$|troops$|soldiers$|divisions?$|front$|войн|сраж|сопротивл|арми|войск|солдат|дивизи|фронт|війн|битв|опір$|опор|армі|військ|дивізі)/;

/** What the player would have of the enemy or keep from it: a price where it is said of land or of the enemy (priced). */
const PRICE = /^(?:demand|insist|requir|return|back$|restor|disarm|demilitari|withdraw|pull$|keep|hold$|holds$|holding$|retain|annex|cede|recover|regain|stays?$|remains?$|borders?$|треб|потреб|настаив|настоя|верн|возвра|отда|разоруж|демилитар|вывед|вывест|вывод|остав|останет|остает|сохран|удерж|аннекс|присоедин|уступ|границ|вимаг|наполяг|поверн|поверта|відда|роззбро|демілітар|вивед|вивест|залиш|збер|утрим|анекс|приєдн|поступ|кордон)/;
/** A price whatever it is said of, or a peace still to be talked over. */
const BARGAIN = new RegExp(
  " (?:exchange|reparation\\p{L}*|indemnit\\p{L}*|compensat\\p{L}*|status quo|white peace|pre ?war|(?:our|my) (?:own )?terms|negotiat\\p{L}*|talks?|mediat\\p{L}*" +
    "|взамен|обмен\\p{L}*|репарац\\p{L}*|контрибуц\\p{L}*|компенсац\\p{L}*|статус кво|бел\\p{L}* мир\\p{L}*|довоен\\p{L}*|(?:наш|сво|мо)их условиях|переговор\\p{L}*|посредн\\p{L}*" +
    "|натомість|обмін\\p{L}*|біл\\p{L}* мир\\p{L}*|довоєн\\p{L}*|(?:наш|сво|мо)їх умовах|перемов\\p{L}*|посеред\\p{L}*) ",
  "u",
);
export const LAND = /^(?:land|lands|territor|province|region|island|borders?$|земл|территор|провинц|област|остров|границ|терит|провінц|остр[іо]в|кордон)/;
export const OWN_FORCES = /^(?:army|armies|troops|soldiers|divisions?|reserves?|forces|fleet|navy|guards?|defen[cs]|mobili[sz]|line$|front$|positions?$|арми|войск|солдат|дивизи|резерв|флот|оборон|мобилиз|рубеж|позици|фронт|армі|військ|дивізі|мобіліз|рубіж|позиці)/;
/** What a government does with its own border: "fortify", «укрепить». */
const GUARDING = /^(?:fortif|strengthen|guard|close$|patrol|reinforc|secure$|defend|protect|open$|укреп|закрыт|закрыв|охран|усил|защи|открыт|зміцн|укріп|закрит|закрив|охорон|посил|захи|відкрит)/;
/** An army that leaves, and land given away: what the player pays with, where it is its own that go and the enemy that gets it. */
const LEAVE_LAND = /^(?:withdraw|pull$|recall|evacuat|вывест|вывед|выводи|отвест|отвед|отводи|отозва|отзыва|вивест|вивед|виводи|відвест|відвед|відводи|відклик)/;
export const GIVE_LAND = /^(?:give$|gives$|giving$|return|restor|hand$|hands$|cede|cedes|ceding|transfer|верн|возвра|отда|уступ|переда|поверн|поверта|відда|поступ)/;
/** To give land up, whoever gets it. */
const CEDE = /^(?:cede$|ceding$|уступ|поступ)/;
/** Yes, before the order itself: "Yes, accept their offer". */
const YES = wordSet("yes yeah sure alright agreed fine да хорошо ладно согласен согласны так добре гаразд згода");
/** An order to attack: beside a peace or a ceasefire with the same enemy it leaves open which is meant. */
const FIGHT =
  /^(?:attack|advance|assault|storm|bomb|bombard|invade|capture|seize|recapture|retake|counterattack|encircle|fight|(?:контр)?атак(?:овать|уем|увати|уємо)|наступа(?:ть|ем|ти|ємо)|штурм(?:овать|уем|увати|уємо)|бомбить|бомбим|бомбити|захватить|захватываем|захопити|отбить|отбиваем|відбити|вторгнуться|вторгнутися|сражаться|сражаемся|биться|битися|воевать|воюем|воювати|воюємо|боротися|боремося|разгромить|розгромити|окружить|оточити)$/;
const TAKE_PLACE = /^(?:take|liberate|взять|освободить|взяти|звільнити)$/;
const OFFENSIVE = /^(?:offensive|наступлени|наступ$)/;

/** The clauses of an order. Words quoted are another's, unless the whole order is; "U.S." is one word. */
export function clausesOf(order: string): Clause[] {
  let text = order
    .trim()
    .replace(/^["«“„']+([^"«»“”„]*)["»”“']+[.!]*$/u, "$1")
    .replace(/["«“„][^"»”“]*["»”“]/gu, " , ")
    .replace(/(?:\p{L}\.){2,}/gu, (m) => m.replaceAll(".", ""));
  for (const re of URGENT) text = text.replace(re, " ");
  for (const [re, by] of NO_CHOICE) text = text.replace(re, by);
  return (text.match(/[^.!?;\n]+[.!?;\n]*/gu) ?? []).flatMap((said, sentence) => {
    const here: Clause[] = [{ words: [], by: "", sentence, question: said.includes("?") }];
    for (const m of said.matchAll(/[\p{L}\p{N}]+(?:['’ʼ-][\p{L}\p{N}]+)*|[,:()–—]|\s-\s/gu)) {
      const word = m[0].trim();
      const low = word.toLowerCase().replaceAll("ё", "е").replace(/[’ʼ]/g, "'");
      const mark = !/[\p{L}\p{N}]/u.test(word);
      const last = here[here.length - 1];
      if (!mark && !JOINED.has(low) && !OTHERWISE.has(low)) last.words.push({ raw: word, low });
      else if (last.words.length) here.push({ ...last, words: [], by: low });
      // Of several joins in a row the word is the one that counts, else the mark that says more than a comma.
      else if (!mark || last.by === "," || last.by === ")") last.by = low;
    }
    return here.filter((c) => c.words.length > 0);
  });
}

/** What sets a condition for what was said before it, in a sentence of its own: "Only if it disarms." Not "When ready", which begins another order. */
const SETS_CONDITION = wordSet("if unless provided providing если случае условии якщо разі умови");
const ONLY = /^(?:only|but|except|только|лишь|но|кроме|лише|тільки|але|крім)$/;
/** The clauses of the sentence after a clause, where they open with a condition; none otherwise. */
const conditionAfter = (clauses: readonly Clause[], sentence: number): readonly Clause[] => {
  const after = clauses.filter((x) => x.sentence === sentence + 1);
  return after.length > 0 && opensCondition(after[0].words) ? after : [];
};
/**
 * Whether the next sentence is a condition of this one: all of it is ("If it recognises our borders and disarms."), or it begins with
 * an "only". One that goes on to an order of its own is that order's: "If they follow, strike back."
 */
const conditionedNext = (clauses: readonly Clause[], sentence: number): boolean => {
  const after = conditionAfter(clauses, sentence);
  return after.length === 1 || (after.length > 1 && (ONLY.test(after[0].words[0].low) || (after[0].words.slice(0, 4).some((w) => SETS_CONDITION.has(w.low)) && after.slice(1).every((x) => AND.has(x.by)))));
};

/** What opens a condition by its place: "Should Poland disarm, make peace with it". */
const INVERTED = /^(?:should|were|had)$/;
const EXCHANGED = /^(?:exchange|взамен|обмен|натомість|обмін)$/;
/** Whether something in the order makes the clause at `i` hang on a condition, or on something in return. */
export function hangs(clauses: readonly Clause[], i: number): boolean {
  const c = clauses[i];
  const rest = clauses.filter((x, j) => j > i && x.sentence === c.sentence);
  return (
    conditional(c.words) ||
    anyIn(c.words, EXCHANGED) ||
    c.words.some((w, j) => w.low === "return" && c.words[j - 1]?.low === "in") ||
    clauses.some((x, j) => j < i && x.sentence === c.sentence && conditional(x.words)) ||
    // "Should Poland disarm, make peace with it": the condition, and all that hangs on it.
    clauses.some((x, j) => j <= i && x.sentence === c.sentence && INVERTED.test(x.words[0].low) && clauses[j - 1]?.sentence !== x.sentence && (j < i || rest.length > 0)) ||
    // "Withdraw, and if they follow, strike back": that condition is the next order's.
    rest.some((x, k) => (opensCondition(x.words) && !(AND.has(x.by) && k + 1 < rest.length)) || EXCHANGED.test(x.words[0].low)) ||
    conditionedNext(clauses, c.sentence)
  );
}

/** Who is asked to do it: nobody asks its own army, but orders it. */
export const PRESSED = /^(?:demand|requir|insist|force$|forced$|forcing$|mak(?:e|ing)$|compel|ask|call|urg|expect|convinc|persuad|press|warn|потреб|треб|наста|застав|принуд|вынуд|призв|призыв|попрос|прос|убед|добит|добив|вимаг|наполяг|змус|примус|закли|перекон|домаг)/;
export const THEY = /^(?:it|they|he|she|он|она|они|оно|він|вона|вони|воно)$/;
/** Whether the verb at `i` asks for a peace and puts nothing else to anybody: "Make peace with Germany", "Ask Germany for peace"; not "Make them accept peace". */
function ofPeace(words: readonly Word[], i: number, foe: Naming): boolean {
  const at = words.findIndex((w, j) => j > i && (isObject(words, j) || /^мирн/.test(w.low)));
  if (at < 0) return false;
  const between = words.slice(i + 1, at).filter((w) => !/^(?:an?|the|lasting|separate|immediate|honou?rable)$/.test(w.low));
  return /^(?:for|о|об|про)$/.test(between[between.length - 1]?.low ?? "") || !(anyIn(between, THEM) || anyIn(between, THEY) || anyFoe(between, foe) || foe.who(raw(between)).length > 0);
}
/**
 * Whether a clause puts something to another, so that a verb after it is that one's to do: "Demand that Egypt recognise us and
 * withdraw". "Call up 100,000 reservists and withdraw from Kherson" asks nothing of anybody, and "Make peace with Germany and cede
 * Lublin" does both itself.
 */
export function presses(words: readonly Word[], foe: Naming, named: (text: string) => boolean = () => false): boolean {
  const at = words.findIndex((w, j) => PRESSED.test(w.low) && !ofPeace(words, j, foe));
  const to = at < 0 ? [] : words.slice(at + 1);
  return anyIn(to, THEM) || anyFoe(to, foe) || foe.who(raw(to)).length > 0 || named(raw(to));
}

/** Whether the words before the verb leave the act to the player's government, and whether they name it; null where they put it to another. */
function subject(head: readonly Word[], foe: Naming, own: Naming, envoys: boolean): "own" | "bare" | null {
  let rest = head;
  // "Tell Germany that we surrender": who is told is not who gives in.
  const we = rest.findIndex((w) => SUBJECT.has(w.low));
  if (we > 0 && TELLING.test(rest[0].low)) {
    const told = rest.slice(1, we).filter((w) => !TOLD.has(w.low) && !ENVOY.test(w.low));
    if (told.length && !(foe.who(raw(told)).length > 0 && told.every((w) => foe.part(w.raw)))) return null;
    rest = rest.slice(we);
  }
  // An envoy signs for the government that sends it: "Instruct our delegation in Moscow to sign". The enemy's does not.
  if (envoys && rest.some((w) => ENVOY.test(w.low))) {
    const sent = rest.every(
      (w, j) => ENVOY.test(w.low) || [SENDING, SUBJECT, BETWEEN, PLAIN, OFFICE, PLACE].some((s) => s.has(w.low)) || (foe.part(w.raw) && PLACE.has(rest[j - 1]?.low ?? "")),
    );
    return sent ? "own" : null;
  }
  // "US" is a country, "us" a word of the order.
  const others = rest.filter((w) => w.raw === "US" || ![SUBJECT, BETWEEN, PLAIN, HOMELAND].some((s) => s.has(w.low)));
  if (anyIn(rest, HOMELAND) && !anyIn(rest, HOMELAND_OURS) && !own.who(raw(rest)).length) return null;
  // The country's name and nothing else: "the Polish garrison" is not Poland.
  if (others.length) return own.who(raw(rest)).length > 0 && others.every((w) => own.part(w.raw)) && !foe.who(raw(others)).length ? "own" : null;
  return anyIn(rest, SUBJECT) ? "own" : "bare";
}

/** The words up to a reason: "to Germany | to save our people", "the offer | before they attack". */
function upToWhy(words: readonly Word[], foe: Naming, taking: boolean): readonly Word[] {
  const at = words.findIndex((w, j) => {
    const [next, then] = [words[j + 1]?.low ?? "", words.slice(j + 1, j + 4)];
    if (foe.part(w.raw)) return false;
    if (WHY.has(w.low)) return true;
    if (w.low === "во" || w.low === "в") return next === "имя" || next === "ім'я";
    if (w.low === "in") return next === "order";
    // An offer "to end the blockade" is of something, and "to end the war" a peace.
    if (w.low === "to") return SAVING.test(next) && (!taking || !/^(?:end|stop|halt)$/.test(next) || anyIn(then, /^(?:war|fighting|bloodshed|slaughter|suffering)$/));
    if (w.low === "for") return !taking || anyIn(then, /^(?:sake|people|children|nation)$/);
    if (w.low === "as") return !taking || /^(?:it|they|offered|proposed|we|our)$/.test(next);
    if (w.low === "как" || w.low === "як") return /^(?:он|оно|они|его|их|предложен|він|вони|його|їх|запропонован)/.test(next);
    return false;
  });
  return at < 0 ? words : words.slice(0, at);
}

/** Words with which one speaks of terms, an offer or a peace, and of whose they are. */
const ASIDE = wordSet(`против проти a an all any this that these its final last latest harsh hard tough lasting separate immediate full general formal to for about by from against at in which has have been is was were put forward cease fire
  на со от из об о про для к до в у во эти это этот эту огня із зі від ці цю це цей вогню`);
const ASIDE_FORMS = /^(?:offered$|proposed$|made$|предложен|предложил|выдвинут|запропонован|запропонував|висунут|жестк|жесток|тяжел|новые$|режим$|последн|окончательн|жорстк|важк|нові$|останн|остаточн|прекращени|припиненн)/;
const aside = (words: readonly Word[], j: number) => ASIDE.has(words[j].low) || ASIDE_FORMS.test(words[j].low) || PEACEFUL.test(words[j].low) || YIELDED.test(words[j].low) || isObject(words, j);

/**
 * Whom a phrase means: the enemy by a name or as "the enemy", "them", or nobody – and null where a word of it is none of these,
 * for then it speaks of something else. `spoken` are other words the phrase may hold.
 */
function whom(words: readonly Word[], foe: Naming, spoken: (words: readonly Word[], j: number) => boolean = () => false): Whom | null {
  const isName = (w: Word) => foe.part(w.raw) && !BESIDE.has(w.low) && !JOINED.has(w.low);
  const plain = (w: Word, j: number) => isFoe(w, foe) || THEM.has(w.low) || BESIDE.has(w.low) || PLAIN.has(w.low) || spoken(words, j);
  const known = (w: Word, j: number) => plain(w, j) || UNITED.test(w.low) || foe.part(w.raw);
  const named = foe.who(raw(words)).length > 0;
  if (!named && words.some((w, j) => !plain(w, j))) return null;
  const strange = words.filter((w, j) => !known(w, j));
  if (strange.length > 2) return null;
  for (const w of strange) {
    const at = words.indexOf(w);
    const next = words.slice(at + 1).find((x, k) => known(x, at + 1 + k));
    if (!epithet(w) || words.slice(0, at).some(isName) || !next || !(isName(next) || REALM.test(next.low))) return null;
  }
  // "Germany's enemies" and "the enemies of Germany" are not Germany.
  if (named && words.some((w, j) => /^(?:enemies|allies|союзник)/.test(w.low) && (words[j + 1]?.low === "of" || /'s?$/.test(words[j - 1]?.low ?? "") || (/^союзник/.test(w.low) && foe.part(words[j + 1]?.raw ?? ""))))) return null;
  return named || anyFoe(words, foe) ? "enemy" : anyIn(words, THEM) ? "them" : "bare";
}

/** To whom one gives in, by the words after the verb: the enemy, "them", or nobody where nothing but a reason follows. */
function yieldedTo(after: readonly Word[], dative: boolean, foe: Naming): Whom | null {
  const rest = upToWhy(after, foe, false).filter((w) => !PLAIN.has(w.low));
  if (!rest.length) return "bare";
  if (rest.some((w) => HANDED.has(w.low) && !foe.part(w.raw))) return null;
  const [first, second] = [rest[0].low, rest[1]?.low ?? ""];
  if ((first === "without" || first === "без") && rest.length <= 4) return "bare";
  const to = first === "to" || first === "перед" || (first === "on" && anyIn(rest, TERMS)) || (first === "на" && /^(?:условиях|милость|умовах|ласку)$/.test(second));
  const who = to ? whom(rest.slice(1), foe) : dative ? whom(rest, foe) : null;
  return who === "bare" ? null : who;
}

/** A clause that gives in by the verb or the noun at `i`. */
function yields(words: readonly Word[], i: number, foe: Naming, own: Naming): Read | null {
  const { low } = words[i];
  // "Give up", with nothing given up named after it: "give up Danzig" is of Danzig (yieldedTo).
  const giveIn = /^(?:give|gives|giving)$/.test(low) && /^(?:in|up)$/.test(words[i + 1]?.low ?? "");
  const bare = YIELD_BARE.has(low) || (giveIn && low === "give");
  const named = YIELD_NAMED.has(low) || (giveIn && low !== "give");
  const noun = YIELD_NOUN.has(low);
  if (!bare && !named && !noun && !YIELD_WE.has(low)) return null;
  const after = words.slice(i + (giveIn ? 2 : 1));
  const given = upToWhy(after, foe, false);
  if (anyIn(words.slice(0, i), NEGATED) || anyIn(given, NEGATED)) return null;
  const said = [...words.slice(0, i + 1), ...given];
  // "The surrender" is a thing, and a verb in the third person needs its subject.
  if ((bare || named || YIELD_WE.has(low)) && !(i > 0 && /^(?:the|our|my)$/.test(words[i - 1].low))) {
    const who = subject(words.slice(0, i), foe, own, false);
    const to = yieldedTo(after, /^(?:сда|зда)/.test(low), foe);
    if (who && to && !(named && who !== "own")) return { act: "surrender", own: who === "own" || YIELD_WE.has(low), to, said };
  }
  if (!noun) return null;
  // "Announce our surrender", «подписать акт о безоговорочной капитуляции», «капитуляция перед Германией», "Unconditional
  // surrender"; "the surrender of Germany" is not.
  const act = words.findIndex((w) => YIELD_ACT.has(w.low));
  const dets = words.slice(act + 1, i);
  const ours = anyIn(dets, /^(?:our|нашу|нашей|нашої|свою|своей|свій)$/);
  const plain = dets.every((w) => OF_YIELD.test(w.low) || WHOLE_YIELD.test(w.low));
  const whole = dets.length > 0 && dets.every((w) => WHOLE_YIELD.test(w.low));
  if (!(act < 0 ? whole || (i === 0 && !bare) : act < i && plain && (words[act].low !== "offer" || ours))) return null;
  const who = subject(words.slice(0, Math.max(0, act)), foe, own, true);
  const to = yieldedTo(after, false, foe);
  return who && to ? { act: "surrender", own: who === "own", to, said } : null;
}

/** What a place, or a time, is said by: "on the line held", «на занятых рубежах», "in Sinai". */
const PLACED = /^(?:on|along|in|at|across|на|в|во|по|вдоль|у|вздовж)$/;

/** What guns are aimed with: "cease fire on the port", «прекратить огонь по порту». */
const AIMED = /^(?:on|at|по)$/;
/** People who are no army, and the towns they live in, as what guns are aimed at. */
const NO_ARMY =
  /^(?:civilian|populat|people$|inhabitant|resident|refugee|evacuee|prisoner|captive|wounded|medic|doctor|women$|children$|journalist|urban$|жител|населен|гражданск|мирн|беженц|эвакуир|пленн|ранен|медик|врач|женщин|дет(?:и|ей|ям|ях)$|журналист|городск|цивіл|цивильн|мешкан|біжен|полонен|поранен|лікар(?!н)|жінк|жінок|діт(?:и|ей|ям|ях)$|журналіст|міськ)/;
/** What nobody means the war by, wherever the guns fall silent there: "in the hospitals of Warsaw", «в гуманитарных коридорах». */
const NO_TARGET =
  /^(?:hospital|clinic|school|kindergarten|orphanage|residential$|church(?:es)?$|monaster|shelter|больниц|госпитал|роддом|школ|детск|детсад|жил(?:ым|ых|ой|ому|ом)$|храм|церк|монастыр|убежищ|лікарн|шпитал|шкіл$|дитяч|житлов|укритт|сховищ)/;
/** A corridor for the wounded and the refugees, where the word for it stands beside: the Polish Corridor is land that is fought for. */
const RELIEF = /^(?:humanitarian$|evacuation$|гуманитарн|эвакуацион|гуманітарн|евакуаційн)/;
/** On whose word or for what the guns fall silent, said by the same prepositions: "on my order", «по гуманитарным соображениям». */
const BY_REASON =
  /^(?:orders?$|command|signal|request|wish|schedule$|terms$|authorit|initiative|behalf$|advice$|reasons?$|grounds$|basis$|principle|interests?$|приказ|распоряжен|команд|сигнал|просьб|инициатив|соображени|причин|основани|соглас|соглашени|договор|решени|резолюц|призыв|требовани|настоян|предложени|радио$|возможност|интерес|целях$|услови|перемири|желани|план(?:у|ам)$|график|истечени|окончани|завершени|наказ|розпорядж|прохан|ініціатив|міркуван|підстав|згод|угод|домовлен|рішенн|заклик|вимог|пропозиц|радіо$|можлив|закінченн|завершенн|інтерес|умов|перемир|бажанн|графік)/;
/** Where a phrase of a place goes on to say why or how long: "on all fronts | to let the wounded out". */
const GOES_ON_TO = /^(?:to|for|by|with|under|from|until|till|while|during|after|через|для|ради|заради|от|с|со|до|из-за|согласно|пока|после|від|з|із|зі|згідно|поки|після)$/;
/** The army fired at, beside the enemy's name: «по войскам Германии», "on the enemy's positions". */
const ITS_ARMY = /^(?:army|armies|armed$|troops|forces$|soldiers?$|units?$|positions?$|military$|арми|войск|сил(?:ам|ы)?$|вооружен|солдат|част(?:и|ям)$|подраздел|отряд|позици|армі|військ|збройн|озброєн|підрозділ|загон|позиці)/;
const ALL_WORDS = /^(?:all|any|every|whole|entire|of|вс(?:е|ем|ех|ему|ей|ю|его|ім|іх|ьому|ій)|ус(?:і|ім|іх|ьому|ій)|люб(?:ым|ой|ому)|будь-як\p{L}*)$/u;
/** The whole of a land by its name: «по всему Донбассу» is where, and no target. */
const ACROSS = /^(?:whole|entire|всему|всей|всьому|усьому|всій|усій)$/;
/** What else is said with "on" and "at" beside a ceasefire, and is no target: "on land and at sea", "on the Golan Heights", "on both sides", "at sunrise". */
const NO_AIM = /^(?:land$|soil$|heights$|peninsula$|islands?$|rivers?$|canal$|banks?$|coast$|plateau$|golan$|sinai$|world$|year's$|eve$|holidays?$|spot$|sides?$|part$|stage$|point$|moment$|last$|present$|home$|earliest$|perimeter$|sunrise$|sunset$|light$|zero$|o'clock$|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)$|мир[уе]$|периметр|сторон|світ[уі]$|сторін)/;

/**
 * Whether the guns only spare somebody, and the war goes on: fire is ceased on civilians, on hospitals, on a town or on one's own
 * («Прекратить огонь по мирным жителям»). What they are aimed at (`shot`) is the war only where it is the enemy itself, its army
 * or the line: a list of what may be spared would never be whole, and a war stopped by such an order was never asked for. Where a
 * place only says where the guns fall silent, the list decides. "clear": it says so by a word of the list, and the game master has
 * it carried out; "open": whom it means is not known, and the player is told (leftOpen).
 */
function spares(place: readonly Word[], shot: boolean, foe: Naming, own: Naming): "clear" | "open" | null {
  const phrases: { by: string; words: Word[] }[] = [];
  for (const w of place) {
    if (PLACED.test(w.low)) phrases.push({ by: w.low, words: [] });
    else if (!/^(?:the|an?)$/.test(w.low) && !PLAIN.has(w.low)) phrases.at(-1)?.words.push(w);
  }
  const read = phrases.map(({ by, words }): "clear" | "open" | null => {
    const end = words.findIndex((w) => GOES_ON_TO.test(w.low));
    const said = end < 0 ? words : words.slice(0, end);
    const at = (what: RegExp) => said.findIndex((w) => what.test(w.low));
    const spared = said.findIndex((w, j) => NO_TARGET.test(w.low) || (AIMED.test(by) && NO_ARMY.test(w.low) && !PEACEFUL_END.test(said[j + 1]?.low ?? "")) || (/^(?:corridor|коридор)/.test(w.low) && anyIn(said, RELIEF)));
    const [time, reason] = [at(WHEN), at(BY_REASON)];
    // "On the hospital grounds" is a place, "for the time of the refugees' flight" a time, and «по просьбе жителей» a reason.
    if (spared >= 0) return [time, reason].every((k) => k < 0 || k > spared) ? "clear" : null;
    if (!said.length || !shot || !AIMED.test(by) || time >= 0 || reason >= 0) return null;
    // One's own, fired at by mistake: «Прекратить огонь по своим», "Cease fire on our troops".
    if (anyIn(said, /^сво(?:и|е|ю|ї|є)/) || (anyIn(said, /^own$/) && said.some((w) => !/^(?:our|my|own)$/.test(w.low))) || (anyIn(said, /^(?:our|my|наш)/) && anyIn(said, ITS_ARMY))) return "clear";
    if (said.some((w) => [FRONT_LINE, ITS_LAND, HOMELAND_IN, NO_AIM].some((what) => what.test(w.low))) || WAR_ITSELF.test(said.map((w) => w.low).join(" "))) return null;
    if ((ACROSS.test(said[0].low) || (said[0].low === "all" && said[1]?.low === "of")) && said.some((w) => /^\p{Lu}/u.test(w.raw))) return null;
    const target = (w: Word) => ALL_WORDS.test(w.low) || /^(?:targets?$|целям$|цілям$|объектам$|об'єктам$)/.test(w.low);
    const itself = (w: Word) => target(w) || foe.part(w.raw) || isFoe(w, foe) || THEM.has(w.low) || own.part(w.raw) || BESIDE.has(w.low) || ITS_ARMY.test(w.low);
    if (said.every(itself) && (foe.who(raw(said)).length > 0 || anyFoe(said, foe) || anyIn(said, THEM) || own.who(raw(said)).length > 0)) return cityOnly(said, foe) ? "open" : null;
    return said.every(target) ? null : "open";
  });
  return read.includes("clear") ? "clear" : read.includes("open") ? "open" : null;
}
/** Whether a clause says of the guns themselves that they stop, and what follows is what they are aimed at: «прекращение огня | по порту», "order the fleet to cease fire | on the port". */
const isShot = (words: readonly Word[]) => words.some((w, j) => /^(?:огня|вогню)$/.test(w.low) || (w.low === "cease" && words[j - 1]?.low === "to" && words[j + 1]?.low === "fire"));
/** Where a clause says that the guns fall silent, by the word for them and what follows it: "cease fire | on the hospitals". */
function silentWhere(words: readonly Word[]): readonly Word[] {
  const at = words.findIndex((w, j) => FIRE.test(w.low) || w.low === "fire" || isPause(words, j));
  const where = at < 0 ? -1 : words.findIndex((w, j) => j > at && PLACED.test(w.low));
  return where < 0 ? [] : words.slice(where);
}

/** What hangs on a verb of taking or making: the ceasefire, the peace, the offer or the terms, and whose they are. */
function objectOf(after: readonly Word[], foe: Naming): { kind: "ceasefire" | "terms" | "offer" | "peace"; to: Whom; peaceful: boolean; place?: readonly Word[] } | null {
  let words = upToWhy(after, foe, true);
  const pause = words.some((_, j) => isPause(words, j));
  // The enemy's ceasefire may be the UN's too, as in October 1973 (Resolution 338).
  if (pause) words = words.filter((w) => !/^(?:un|un's|оон)$/.test(w.low));
  const at = words.findIndex((_, j) => isObject(words, j));
  if (at < 0 || anyIn(words, NEGATED)) return null;
  let place: readonly Word[] | undefined;
  if (pause) {
    // Where a ceasefire runs is no condition of it, and says whose it is.
    const where = words.findIndex((w, j) => j > at && PLACED.test(w.low));
    if (where > 0 && !anyIn(words.slice(where), /^(?:terms|conditions?|условиях|умовах)$/)) {
      if (BARGAIN.test(lowered(words.slice(where)))) return null;
      place = words.slice(where);
      words = words.slice(0, where);
    }
  }
  const [pre, post] = [words.slice(0, at), words.slice(at)];
  const [mine, theirs] = [whom(pre, foe, aside), whom(post, foe, aside)];
  if (!mine || !theirs) return null;
  const to: Whom = mine === "enemy" || theirs === "enemy" ? "enemy" : mine === "them" || theirs === "them" ? "them" : "bare";
  const peaceful = anyIn(words, PEACEFUL);
  if (pause) return { kind: "ceasefire", to, peaceful, place };
  const [terms, surrender] = [anyIn(words, TERMS), words.findIndex((w) => YIELDED.test(w.low))];
  // "The terms of Germany's surrender" and "Germany's surrender terms" are the ones it signs, "Germany's terms of surrender" the
  // player's own; an offer to surrender is the other side's.
  const itsOwn = surrender < at ? to === "enemy" : theirs === "enemy" && !/^(?:to|перед)$/.test(words[surrender + 1]?.low ?? "");
  if (surrender >= 0 && (!terms || itsOwn)) return null;
  if (terms && (to !== "bare" || peaceful || surrender >= 0 || anyIn(words, ULTIMATUM))) return { kind: "terms", to, peaceful };
  if (terms || anyIn(words, OFFER) || anyIn(words, TREATY) || anyIn(words, ULTIMATUM) || (anyIn(words, DEMANDED) && to !== "bare")) return { kind: "offer", to, peaceful };
  return peaceful ? { kind: "peace", to, peaceful } : null;
}

/** A garrison, a town or a formation, whose surrender is its commander's affair and ends no war. */
const GARRISON = /^(?:garrison|militia|weapons|arms$|city$|town$|fortress|divisions?$|corps$|regiment|brigade|fleet$|squadron|\d|гарнизон|ополчен|оружи|город|крепост|дивизи|корпус|полк|бригад|флот|эскадр|гарнізон|збро|міст[оа]$|фортец|дивізі)/;
/** The capitals among what the powers are called by (CALLED): of a surrender or an annexation the city is meant, not the country. */
export const CAPITAL = /^(?:berlin|vienna|moscow|washington|london|paris|tokyo|beijing|peking|rome|берлин|берлін|вена$|вены$|вену$|веной$|вене$|відень|відн|москв|вашингтон|лондон|париж|токио|токіо|пекин|пекін|рим[ауе]?$|римом$)/;
/** Whether a phrase names an enemy by nothing but its capital: "the surrender of Berlin". */
const cityOnly = (words: readonly Word[], foe: Naming) => foe.who(raw(words)).length > 0 && words.filter((w) => foe.part(w.raw) && !BESIDE.has(w.low)).every((w) => CAPITAL.test(w.low));
/** Whose surrender a clause accepts, by the words after the verb: the enemy's ends the war with it, and is a peace asked of it. "Its surrender terms" and "an offer of surrender" are still to be read (objectOf). */
function surrendered(after: readonly Word[], foe: Naming): Whom | null {
  const words = upToWhy(after, foe, true);
  if (!words.some((w) => YIELD_NOUN.has(w.low) || HANDING.test(w.low)) || words.some((_, j) => isObject(words, j))) return null;
  if (anyIn(words, NEGATED) || anyIn(words, GARRISON) || anyIn(words, /^(?:our|наш|сво)/) || cityOnly(words, foe)) return null;
  const who = whom(words, foe, (ws, j) => aside(ws, j) || WHOLE_YIELD.test(ws[j].low));
  return who === "bare" ? null : who;
}

/** A clause that takes what is offered, or makes or asks for peace, by the verb at `i`. */
function settles(words: readonly Word[], i: number, foe: Naming, own: Naming): Read | null {
  const { low } = words[i];
  // "Agree on terms with Germany" works them out, as "make peace" does; "agree to Germany's terms" takes them.
  const agreeing = agrees(words, i);
  const taking = !agreeing && (ACCEPT.has(low) || SIGN.has(low));
  const making = agreeing || MAKE.has(low);
  const said = [...words.slice(0, i + 1), ...upToWhy(words.slice(i + 1), foe, true)];
  // "The offer of peace" is a thing.
  const thing = /^(?:the|a|an|this|that|our)$/.test(words[i - 1]?.low ?? "");
  const asking = (ASK.has(low) || (low === "request" && words[i + 1]?.low !== "for")) && !thing;
  const war = END_WAR.test(low) || OUT_OF_WAR.test(low) ? words.findIndex((w, j) => j > i && WAR.test(w.low)) : -1;
  const fire = war < 0 && (END_WAR.test(low) || STOP_FIRE.test(low)) ? words.findIndex((w, j) => j > i && (FIRE.test(w.low) || (low === "cease" && w.low === "fire") || (ACTIONS.test(w.low) && COMBAT.test(words[j - 1].low)))) : -1;
  const declaring = (DECLARE.has(low) || (PAUSING.has(low) && !thing)) && words.some((_, j) => j > i && isPause(words, j));
  if (!taking && !making && !asking && !declaring && war < 0 && fire < 0 && !RECONCILE.test(low)) return null;
  if (anyIn(words.slice(0, i), NEGATED)) return null;
  const who = subject(words.slice(0, i), foe, own, true);
  if (!who) return null;
  const mine = who === "own";
  if (fire >= 0) {
    // "Stop the fighting" is a ceasefire; "stop fighting the fire in the port" is not.
    if (!words.slice(i + 1, fire).every((w) => /^(?:the|all|this|our|any|все|всякий|наш|этот|усі|всі|весь|будь-які)$/.test(w.low) || COMBAT.test(w.low))) return null;
    const after = upToWhy(words.slice(fire + 1), foe, true);
    const where = after.findIndex((w) => PLACED.test(w.low));
    const to = anyIn(after, NEGATED) ? null : whom(where >= 0 ? after.slice(0, where) : after, foe, aside);
    if (where >= 0 && spares(after.slice(where), /^(?:fire|ог|вог)/.test(words[fire].low), foe, own)) return null;
    return to && { act: "ceasefire", own: mine, to, said, soft: true, peaceful: true, place: where >= 0 ? after.slice(where) : undefined, fire: true };
  }
  if (war >= 0 || RECONCILE.test(low)) {
    const named = words.slice(i + 1, Math.max(war, 0)).filter((w) => !/^(?:the|this|our|a|out|of|from|эту|нашу|цю|из|з|із|этой|нашей|цієї|нашої|этот|этого|наш|нашего|цей|цього|нашого|страну|країну|country)$/.test(w.low) && !own.part(w.raw) && !(OUT_OF_WAR.test(low) && OWN_FORCES.test(w.low)));
    const called = named.length ? (foe.war?.(raw(named)) ?? []) : [];
    if (named.length && !called.length) return null;
    const after = upToWhy(words.slice((war >= 0 ? war : i) + 1), foe, true);
    if (anyIn(after, NEGATED)) return null;
    const to = whom(after, foe, aside);
    if (to && !called.length) return { act: "peace", own: mine, to, said, peaceful: true };
    // The war by its own name, or by where it is fought: "End the war in Vietnam", "End the Vietnam War".
    const fought = to === "bare" ? called : to ? [] : (foe.war?.(raw(after)) ?? []);
    return to === "enemy" || to === "them" ? { act: "peace", own: mine, to, said, peaceful: true } : fought.length ? { act: "peace", own: mine, to: "enemy", said, peaceful: true, with: fought } : null;
  }
  const giving = ACCEPT.has(low) && taking ? surrendered(words.slice(i + 1), foe) : null;
  if (giving) return { act: "peace", own: mine, to: giving, said, peaceful: true };
  const object = objectOf(words.slice(i + 1), foe);
  if (!object) return null;
  // "A ceasefire on the Golan" says where.
  if (object.place && spares(object.place, isShot(words), foe, own)) return null;
  if (object.kind === "ceasefire") return { act: "ceasefire", own: mine, to: object.to, said, peaceful: true, place: object.place, fire: words.some((w) => GUNS.test(w.low)) };
  if (declaring && !taking && !making && !asking) return null;
  // "Accept France's request for terms" grants what the enemy asks; "accept France's terms" gives in to them.
  if (taking) return { act: object.kind === "terms" && (!ACCEPT.has(low) || anyIn(words.slice(i + 1), REQUEST)) ? "offer" : object.kind, own: mine, to: object.to, said, peaceful: object.peaceful };
  // "Offer them terms of peace": those are the player's own.
  const ownTerms = object.kind === "terms" && /^(?:offer|propose|предл|запроп|пропон)/.test(low);
  return object.peaceful && !ownTerms ? { act: "peace", own: mine, to: object.to, said, peaceful: true } : null;
}

/** Whether "agree" at `i` is of what two sides work out: "agree on peace terms", "agree terms with", and not "agree to" what is offered. */
function agrees(words: readonly Word[], i: number): boolean {
  if (!/^agrees?$/.test(words[i].low)) return false;
  const rest = words.slice(i + 1);
  if (/^(?:on|upon|about)$/.test(rest[0]?.low ?? "")) return true;
  const at = rest.findIndex((_, j) => isObject(rest, j));
  return at >= 0 && !anyIn(rest.slice(0, at), /^(?:to|with)$/) && rest.slice(at).some((w) => w.low === "with");
}

/** Verbs that a Russian or Ukrainian order may put after what they are of. */
const endsBy = ({ low }: Word) =>
  /^\p{Script=Cyrillic}/u.test(low) && ([ACCEPT, SIGN, MAKE, ASK, DECLARE, PAUSING].some((s) => s.has(low)) || RECONCILE.test(low) || (/(?:ть|ти)$/.test(low) && [END_WAR, STOP_FIRE, OUT_OF_WAR].some((re) => re.test(low))));
/**
 * The words of a clause with its verb put first, as the readers take it, and the verb's place: «Перемирие принять», «С Египтом
 * заключить мир», «Войну прекратить». Null where it stands first already, or the clause refuses something.
 */
function verbFirst(words: readonly Word[]): { words: Word[]; at: number } | null {
  const [verb, first] = [words.findLastIndex(endsBy), words.findIndex((w) => ![PLAIN, SUBJECT, BETWEEN].some((s) => s.has(w.low)))];
  return verb > first && first >= 0 && !denies(words) ? { words: [...words.slice(0, first), ...words.slice(verb), ...words.slice(first, verb)], at: first } : null;
}

/** What a clause does towards the war's end, read by itself; null where it does nothing, or its words leave it open. */
function readClause(words: readonly Word[], foe: Naming, own: Naming): Read | null {
  if (conditional(words)) return null;
  for (let i = 0; i < words.length; i++) {
    const read = yields(words, i, foe, own) ?? settles(words, i, foe, own);
    if (read) return read;
  }
  const turnedRound = verbFirst(words);
  const read = turnedRound && settles(turnedRound.words, turnedRound.at, foe, own);
  if (read) return read;
  // "Peace with the Soviet Union", «Нам нужен мир»: the thing asked for and no verb. Not "Fight on for an honourable peace".
  const at = words.findIndex((w, j) => PEACE.test(w.low) || (/^мирн/.test(w.low) && j + 1 < words.length && isObject(words, j + 1)));
  if (at < 0 || anyIn(words, NEGATED)) return null;
  let head = words.slice(0, at);
  while (head.length && /^(?:a|an|the|lasting|separate|immediate)$/.test(head[head.length - 1].low)) head = head.slice(0, -1);
  const who = subject(head, foe, own, false);
  const object = who && objectOf(words.slice(at), foe);
  return object && object.kind === "peace" ? { act: "peace", own: who === "own", to: object.to, said: [...words.slice(0, at), ...upToWhy(words.slice(at), foe, true)], peaceful: true } : null;
}

const IT = wordSet("it them this его ее их это эту його її їх це цю");
/** "The Soviet Union has proposed a ceasefire. Accept it.": the act a clause leaves to what an earlier one said the enemy offers. */
function readReference(clauses: readonly Clause[], i: number, foe: Naming, own: Naming): Read | null {
  const { words } = clauses[i];
  const at = words.findIndex((w) => ACCEPT.has(w.low));
  if (at < 0 || conditional(words) || anyIn(words, NEGATED)) return null;
  const who = subject(words.slice(0, at), foe, own, true);
  if (!who || !upToWhy(words.slice(at + 1), foe, true).every((w) => IT.has(w.low) || PLAIN.has(w.low))) return null;
  const spoken = spokenOf(clauses, i, foe);
  if (!spoken || !anyIn(spoken.words, /^(?:offer|propos|предл|пропон|запропон|пропоз)/) || anyIn(spoken.words, NEGATED) || anyIn(spoken.words, VERDICT)) return null;
  return { act: spoken.words.some((_, j) => isPause(spoken.words, j)) ? "ceasefire" : "offer", own: who === "own", to: "enemy", said: words };
}
/** The last clause before one that names the enemy together with an offer, a peace or a ceasefire. */
const spokenOf = (clauses: readonly Clause[], i: number, foe: Naming) =>
  clauses.slice(0, i).reverse().find((c) => !c.question && c.words.some((_, j) => isObject(c.words, j)) && foe.who(raw(c.words)).length > 0);

/**
 * Whether a clause gives the enemy something for a peace: the player's own troops leave ("withdraw our troops from its
 * territory"), or land goes to it («вернуть ему Синай»). "Withdraw its troops" and «вернуть Карелию» ask for it.
 */
function concedes(words: readonly Word[], foe: Naming, own: Naming): boolean {
  if (anyIn(words, NEGATED)) return false;
  const toFoe = (w: Word) => isFoe(w, foe) || foe.part(w.raw);
  const leave = words.findIndex((w) => LEAVE_LAND.test(w.low));
  if (leave >= 0 && subject(words.slice(0, leave), foe, own, false)) {
    const forces = words.findIndex((w, j) => j > leave && OWN_FORCES.test(w.low));
    return forces > 0 && !words.slice(leave + 1, forces).some((w) => THEM.has(w.low) || toFoe(w));
  }
  const give = words.findIndex((w) => GIVE_LAND.test(w.low));
  if (give < 0 || !subject(words.slice(0, give), foe, own, false)) return false;
  const after = words.slice(give + 1);
  if (CEDE.test(words[give].low) && !anyIn(after, /^(?:from|из|у|от|з|із|від)$/)) return true;
  // "Give back its land", «вернуть её земли»: the enemy's own.
  if (after.some((w, j) => (THEM.has(w.low) || toFoe(w)) && after.slice(j + 1, j + 4).some((x) => LAND.test(x.low)))) return true;
  if (returnsHeld(words, foe)) return true;
  // To the enemy: after a "to", by the dative – «ему Синай», «Египту Синай» –, or as English puts it, "give Egypt the Sinai".
  return after.some((w, j) => (w.low === "to" ? after.slice(j + 1).some((x) => toFoe(x) || THEM.has(x.low)) : /^(?:им|ему|ей|їм|йому|їй|them|him)$/.test(w.low))) || after.some((w, j) => toFoe(w) && !/^(?:from|of|из|у|от|з|із|від)$/.test(after[j - 1]?.low ?? "") && !/'s$/.test(w.low));
}

/** Whether a clause gives back land by a name the map finds in the player's hands: "Make peace with Egypt and return the Sinai". */
const returnsHeld = (words: readonly Word[], foe: Naming): boolean => {
  const give = words.findIndex((w) => GIVE_LAND.test(w.low));
  return give >= 0 && Boolean(foe.holds?.(raw(words.slice(give + 1))));
};

/** Whether a clause beside a peace asks a price for it: land or anything else of the enemy's, or a peace still to be talked over. */
function priced(words: readonly Word[], foe: Naming, own: Naming): boolean {
  if (BARGAIN.test(lowered(words))) return true;
  if (!anyIn(words, PRICE) || concedes(words, foe, own)) return false;
  const theirs = anyIn(words, THEM) || anyFoe(words, foe) || foe.who(raw(words)).length > 0;
  if (theirs) return true;
  if (anyIn(words, OWN_FORCES) || anyIn(words, GUARDING) || /^(?:withdraw|pull)$/.test(words[0].low)) return false;
  // Land, or a place by its capital letter: "keep Vyborg", but not "keep prices low".
  return words.some((w) => LAND.test(w.low) || (!PRICE.test(w.low) && !SUBJECT.has(w.low) && !BETWEEN.has(w.low) && !PLAIN.has(w.low) && /^\p{Lu}/u.test(w.raw)));
}

/** Whether a clause orders an attack: "take Suez", «наступать», "We fight on". */
function fights(words: readonly Word[]): boolean {
  if (anyIn(words, NEGATED)) return false;
  const at = words.findIndex((w) => !PLAIN.has(w.low) && !SUBJECT.has(w.low) && !BETWEEN.has(w.low));
  if (at < 0 || ENDING.test(words[at].low)) return false;
  // «Наступление прекратить».
  if (/(?:ть|ти)$/.test(words[words.length - 1].low) && ENDING.test(words[words.length - 1].low)) return false;
  const next = words.slice(at + 1).find((w) => w.low !== "the");
  return FIGHT.test(words[at].low) || (TAKE_PLACE.test(words[at].low) && /^\p{Lu}/u.test(next?.raw ?? "")) || anyIn(words, OFFENSIVE);
}

/** Whether what the rest of the order says turns the act of clause `i` round, or leaves it open. */
function turned(read: Read, here: readonly string[], i: number, clauses: readonly Clause[], reads: readonly (Read | null)[], foe: Naming, own: Naming): boolean {
  const c = clauses[i];
  const final = read.act === "surrender" || read.act === "terms";
  const before = clauses.filter((x, j) => j < i && x.sentence === c.sentence);
  const rest = clauses.filter((x, j) => j > i && x.sentence === c.sentence);
  const after = clauses.filter((x) => x.sentence === c.sentence + 1);
  /** Whether a clause speaks of another enemy than the act does: "Surrender to Germany but fight on against the Soviet Union". */
  const elsewhere = (x: Clause) => {
    const there = foe.who(raw(x.words));
    return here.length > 0 && there.length > 0 && !there.some((t) => here.includes(t));
  };

  // A condition: before the act, after it, or as a sentence of its own ("Only if Karelia is returned."). One that opens a
  // further order is that order's: "Accept the ceasefire, and if they break it, strike back".
  if (INVERTED.test((before[0] ?? c).words[0].low) || before.some((x) => conditional(x.words))) return true;
  if (rest.some((x, k) => opensCondition(x.words) && !(AND.has(x.by) && k + 1 < rest.length))) return true;
  if (conditionedNext(clauses, c.sentence)) return true;
  // "Surrender or die" is said to another.
  if (OTHERWISE.has(c.by) || OTHERWISE.has(rest[0]?.by ?? "")) return true;

  // What is said of the act itself, after a dash, a colon or a "that is": a refusal, a verdict, or a price for the peace.
  const next = rest.find((x) => x.by !== "(");
  if (next && !JOINED.has(next.by)) {
    const first = next.words[0].low;
    const dash = /^[–—-]$/.test(next.by);
    const verdict = anyIn(next.words, VERDICT);
    const explains =
      next.words.every((w) => PLAIN.has(w.low) || BETWEEN.has(w.low) || w.low === "it") ||
      WHY.has(first) ||
      (first === "to" && SAVING.test(next.words[1]?.low ?? "")) ||
      lost(next.words) ||
      (/^[a-z]/.test(first) && ENDING.test(first)) ||
      (read.act !== "surrender" && !verdict && next.words.some((_, j) => isObject(next.words, j))) ||
      // "Make peace with Germany: cede Lublin" says what is given for it.
      (read.act === "peace" && (anyIn(next.words, CEDE) || returnsHeld(next.words, foe)) && concedes(next.words, foe, own));
    if (/^(?:never|никогда|ніколи)$/.test(first)) return true;
    if (/^(?:no|нет|ні)$/.test(first) && (dash || next.words.length <= 2)) return true;
    if (COPULA.test(first) && (verdict || (!read.own && (dash || read.act === "surrender")))) return true;
    if (!explains && dash && !read.own) return true;
    if (!explains && next.by === ":" && (read.act === "peace" || (verdict && !read.own))) return true;
  }
  // "But": a surrender stands unless it is denied, delayed or priced there; a peace or a ceasefire, unless it is of one's own army.
  for (const x of [...rest, ...after.slice(0, 1).filter((y) => BUT.has(y.by))]) {
    if ((!BUT.has(x.by) && (read.act === "surrender" || !WITHOUT.test(x.words[0].low))) || elsewhere(x)) continue;
    if (conditional(x.words)) return true;
    if (read.act === "surrender" ? anyIn(x.words, NEGATED) || anyIn(x.words, PRICE) || BARGAIN.test(lowered(x.words)) : !anyIn(x.words, OWN_FORCES) || priced(x.words, foe, own)) return true;
  }
  // A price for the peace one asks, or an attack on the same enemy, anywhere in the order.
  if (clauses.some((x, j) => j !== i && x.by !== "(" && !x.question && !elsewhere(x) && ((read.act === "peace" && priced(x.words, foe, own)) || (!reads[j] && fights(x.words))))) return true;

  // A verb with no subject is this government's only where nothing before it in the sentence puts it to another.
  if (!read.own) {
    const others = before.filter((x) => !reads[clauses.indexOf(x)]);
    for (const { words } of others) {
      const asked = words.findIndex((w) => ASKED.test(w.low));
      if (words.every((w) => foe.part(w.raw) || BESIDE.has(w.low)) && foe.who(raw(words)).length > 0) return true;
      if (asked >= 0 && !anyIn(words, ENVOY) && (final || anyIn(words.slice(asked + 1), /^(?:to|that)$|(?:ть|ться|ти|тись|тися)$/))) return true;
      // "Do not, under any circumstances, accept it", "Do not retreat and accept it"; in Russian and Ukrainian each verb has its own «не».
      const carried = /^[a-z]/.test(c.words[0].low) && (AND.has(c.by) || onlyDenies(words));
      if ((anyIn(words, NEGATED) || (forbids(words) && AND.has(c.by))) && !lost(words) && (final || carried)) return true;
    }
    if (final && read.to === "bare" && (c.by === ":" || !others.every((x) => ENDING.test(x.words[0].low) || x.words.every((w) => PLAIN.has(w.low)) || lost(x.words)))) return true;
    if (c.by === ":" && before.some((x) => TELLING.test(x.words[0].low) || anyIn(x.words, ASKED) || foe.who(raw(x.words)).length > 0)) return true;
  }
  // "They" are the enemy where the order opens with them, or has spoken of the war, of the enemy or of a defeat.
  const spoken = clauses.slice(0, i).filter((x) => !x.words.every((w) => YES.has(w.low) || PLAIN.has(w.low)));
  const ofWar = (words: readonly Word[]) =>
    anyFoe(words, foe) || anyIn(words, OF_WAR) || foe.who(raw(words)).length > 0 || (lost(words) && words.every((w) => [SUBJECT, BETWEEN, PLAIN, NEGATED].some((s) => s.has(w.low)) || [CAUSE, DEFEAT, HOPE].some((re) => re.test(w.low))));
  return read.to === "them" && !read.peaceful && spoken.length > 0 && !spoken.some((x) => ofWar(x.words));
}

/** What an order does towards a war's end: each act the player's own government does by it, and nothing its words leave open (above). */
export function endingsIn(order: string, foe: Naming, own: Naming): Ending[] {
  const clauses = clausesOf(order);
  const reads = clauses.map((c, i) => (c.question ? null : (readClause(c.words, foe, own) ?? readReference(clauses, i, foe, own))));
  return clauses.flatMap((c, i) => {
    let read = reads[i];
    if (!read || (read.soft && reads.some((r) => r && !r.soft))) return [];
    const rest = clauses.filter((x, j) => j > i && x.sentence === c.sentence);
    if (read.act === "terms" || read.act === "offer") {
      // What the terms are said to be: "Accept Germany's terms: a ceasefire on the line held".
      const end = rest.findIndex((x) => JOINED.has(x.by));
      const pause = (end < 0 ? rest : rest.slice(0, end)).find((x) => x.words.some((w, j) => w.low !== "cease" && isPause(x.words, j)));
      if (pause && anyIn(pause.words, NEGATED)) return [];
      if (pause) read = { ...read, act: "ceasefire" };
    }
    // With the clause goes who the enemy is, in brackets («условия противника (СССР)»), or a second one: "to Germany and Italy".
    const next = rest[0];
    const more = next && (next.by === "(" || next.words.length === 1) && !anyIn(next.words, NEGATED) ? next.words : [];
    const called = foe.who(raw([...read.said, ...more]));
    const named = called.length ? called : (read.with ?? []);
    // "Germany has named its terms of peace. Accept them.": the clause that spoke of them says whose they are.
    const spoken = named.length || read.act === "surrender" || (read.act === "terms" && read.to !== "them") ? undefined : spokenOf(clauses, i, foe);
    const here = spoken ? foe.who(raw(spoken.words)) : named;
    if (turned(read, here, i, clauses, reads, foe, own)) return [];
    const against = clauses.flatMap((x, j) => (j !== i && !reads[j] && !x.question && fights(x.words) ? foe.who(raw(x.words)) : []));
    return [{ act: read.act, with: [...here], against: [...new Set(against)].filter((t) => !here.includes(t)), ...(read.place && !called.length ? { place: raw(read.place), ...(read.fire ? { fire: true as const } : {}) } : {}) }];
  });
}

const WHOLE = wordSet("весь всего всему всем");
const PEACEABLE = /^(?:перегов|соглаш|урегулир|конференц|инициатив|план|врегулюв|ініціатив|угод)/;
/**
 * Whether an order speaks of a surrender, a peace or a ceasefire in the player's wars at all, whatever it does about them: the
 * game master is told how the engine read such an order, and also that it ends nothing (engine/warWord.ts describeEndings). A word
 * is enough here, since a line too many does no harm; but «всему миру» is the whole world, and «мирные жители» are civilians.
 */
export const speaksOfEnding = (order: string, foe: Naming): boolean => clausesOf(order).some(({ words }) => speaksOf(words, foe));

/** Whether a clause speaks of a surrender, a peace or a ceasefire (speaksOfEnding). */
function speaksOf(words: readonly Word[], foe: Naming): boolean {
  const theirs = anyIn(words, THEM) || anyFoe(words, foe) || foe.who(raw(words)).length > 0;
  return words.some((w, j) => {
    const [before, next] = [words[j - 1]?.low ?? "", words[j + 1]?.low ?? ""];
    if (YIELDED.test(w.low) || YIELD_BARE.has(w.low) || YIELD_WE.has(w.low) || YIELD_NAMED.has(w.low) || RECONCILE.test(w.low) || isPause(words, j)) return true;
    if ((/^(?:give|gives|giving)$/.test(w.low) && /^(?:in|up)$/.test(next)) || (/^(?:lay|сложить|сложим|скласти|складемо)$/.test(w.low) && words.slice(j + 1).some((x) => /^(?:arms|weapons|оружие|зброю)$/.test(x.low)))) return true;
    if (PEACE.test(w.low)) return !WHOLE.has(before);
    if (/^мирн/.test(w.low)) return j + 1 < words.length && (isObject(words, j + 1) || PEACEABLE.test(next));
    if (END_WAR.test(w.low) || STOP_FIRE.test(w.low) || OUT_OF_WAR.test(w.low))
      // A conflict is a war where the enemy or the war is named: "end the conflict in the cabinet" is none.
      return words.slice(j + 1).some((x, k, rest) => (WAR.test(x.low) && (theirs || !/^(?:conflict|конфл)/.test(x.low))) || FIRE.test(x.low) || (ACTIONS.test(x.low) && COMBAT.test(rest[k - 1]?.low ?? "")));
    return theirs && (TERMS.test(w.low) || OFFER.test(w.low) || ULTIMATUM.test(w.low));
  });
}

/** What turns an offer or a truce down, or breaks it. */
const SCORNED = /^(?:ignor|break|violat|reject|refus|declin|denounc|defy|наруш|сорва|срыв|игнор|отверг|отклон|разорв|зірва|зрив|поруш|ігнор|відхил|розірв|відмов)/;
/** What is done with a ceasefire that holds, or with an offer still to be weighed: neither ends a war. */
const USED =
  /^(?:us(?:e|ing)$|advantage$|honou?r|enforc|uphold|stick|adher|abid|comply|придерж|extend|prolong|renew|observ|respect$|maintain|keep|hold|monitor|stud(?:y|ies|ied)$|consider|discuss|examin|weigh|analy[sz]|repl(?:y|ies)$|answer|respond|использ|воспольз|продл|соблю|сохран|удерж|наблюд|изуч|рассмотр|обсу|обдум|ответ|використ|скорист|продовж|дотрим|збер|утрим|спостер|вивч|розгля|обговор|обмірк|відпов)/;
/** What makes a ceasefire a time or a place of something else: "during the ceasefire", «линия прекращения огня», "violations of the truce". */
const ABOUT_PAUSE =
  /^(?:during|after|before|under|despite|since|until|till|following|amid|throughout|behind|along|of|во|после|до|под|при|несмотря|вдоль|час|врем[яе]\p{L}*|період|период|лини[яиюей]\p{L}*|ліні[яїюєй]\p{L}*|зон\p{L}*|условиях|умовах|нарушени\p{L}*|порушен\p{L}*|після|під|попри|вздовж|уздовж)$/u;
/** And the thing named by it: "the ceasefire line", "ceasefire violations". */
const PAUSE_THING = /^(?:lines?|zones?|commission|monitor|observer|violat)/;
/** What an enemy, or anybody, is said to do about one, and is no order. */
const HAS_OFFERED = /^(?:offers|offered|proposes|proposed|asks|asked|wants|wanted|предложил[аио]?|предлагает|просит|просил[аи]?|хочет|запропонува(?:в|ла|ли|ло)|пропонує|просить|просив|хоче)$/;
/**
 * Whether the ceasefire at `j` is only spoken of. Turned round (PM, 22 December 2026): a clause that names one, and is no act this
 * reader knows, is told of unless it says something else of it. A list of verbs that bring a ceasefire about was never whole.
 */
function pauseAside(words: readonly Word[], j: number, foe: Naming): boolean {
  const head = words.slice(0, j);
  const before = head.filter((x) => !/^(?:the|an?|this|that|any)$/.test(x.low));
  const [last, prior] = [before.at(-1)?.low ?? "", before.at(-2)?.low ?? ""];
  if (anyIn(head, BREAKS_OFF) || words.some((x, k) => x.low === "call" && words[k + 1]?.low === "off")) return true;
  if (ABOUT_PAUSE.test(last) && !(last === "of" && /^(?:terms|conditions|favou?r|declaration|proclamation)$/.test(prior))) return true;
  // The Russian genitive hangs on a noun that is no verb of bringing it about: «соблюдение перемирия», «в случае прекращения огня».
  if (/^(?:перемирия|перемирии|прекращения|прекращении)$/.test(words[j].low)) return true;
  if (words.slice(j + 1, j + 4).some((x) => PAUSE_THING.test(x.low))) return true;
  return anyIn(head, HAS_OFFERED) && (foe.who(raw(head)).length > 0 || anyFoe(head, foe) || anyIn(head, THEY));
}
/** Whether the verb of ending at `j` is said of the war before it: "The war must end", «Война с Польшей должна закончиться». */
const warEnds = (words: readonly Word[], j: number, foe: Naming): boolean => {
  const at = words.findIndex((w) => WAR.test(w.low) || /^(?:война|війна)$/.test(w.low));
  return (
    at >= 0 &&
    at < j &&
    !conditional(words) &&
    words.slice(0, j).every((w, k) => k === at || PLAIN.has(w.low) || SUBJECT.has(w.low) || BETWEEN.has(w.low) || foe.part(w.raw) || isFoe(w, foe) || /^(?:this|with|of|be|с|со|з|із|зі|эта|эту|этой|ця|цю|цієї|всю|усю|из|свою)$/.test(w.low)) &&
    (WAR.test(words[at].low) ? isTheWar(words, at) : true)
  );
};

/** What says yes to an offer, beside the verbs that do (ACCEPT). */
const CONSENT = /^(?:consent|yes$|соглас|згод)/;
/** What brings a peace or a ceasefire about: only beside such a word is either ordered, and not a state of things. */
const BRINGING = /^(?:achiev|obtain|get$|gets$|getting$|need|arrang|broker|impos|dictat|ready$|добит|добь|добив|достич|достиг|нуж(?:ен|на|но|ны)$|пора$|установ|навяз|согла|готов|идти$|идем$|пойдем$|потріб|домог|домаг|досяг|встанов|нав'яз|погод|згод|іти$|йти$|піти$)/;
const brings = (w: Word) => [MAKE, ASK, ACCEPT, SIGN, DECLARE].some((s) => s.has(w.low)) || BRINGING.test(w.low);
/** "To win the war" ends it too, and asks nobody for anything: «Закончить войну победой». */
const VICTORY = /^(?:victor|win$|wins$|winning$|triumph|conquest|побед|перемог|перемож|розгром|разгром)/;
/** What peace is besides the end of a war: a prize, a march, a mission. */
const PEACE_THING = /^(?:movement|activis|march|rall|protest|keep|corps|prize|monument|day|museum|park|fund|mission|stud|dove|time|dividend)/;
const THING_OF_PEACE = /^(?:преми|защитник|сторонник|движени|д(?:ень|ня)$|борц|фонд|голуб|дело$|премі|захисник|прихильник|рух|борц|справ)/;
/** «Мир» is the world too, by the word before it: "the best in the world", «чемпионат мира», «весь мир». */
const WORLDLY = /^(?:(?:в|во|по|над|весь|всего|всем|всему)$|чемпион|лидер|лучш|сильн|крупн|стран|карт|рекорд|куб(?:ок|к)|перв|народ|част|столиц|рын|господств|велик|кра[йяюе]$)/;
/** Whether the word of peace at `j` is the world, or the name of a thing: «показать миру», "a peace prize". */
const noPeace = (words: readonly Word[], j: number): boolean => {
  const [{ low }, before, next] = [words[j], words[j - 1]?.low ?? "", words[j + 1]?.low ?? ""];
  if (PEACE_THING.test(next) || anyIn(words.slice(Math.max(0, j - 3), j), THING_OF_PEACE)) return true;
  if (low === "мире") return !/^(?:о|об)$/.test(before) && !/^(?:с|со)$/.test(next);
  if (low === "миру" && !/^(?:к|до)$/.test(before) && !anyIn(words, ASK)) return true;
  return /^мир/.test(low) && WORLDLY.test(before);
};

/** Whether the word of war at `k` is the war itself, by what stands beside it: not "war profiteering", nor «памятник героям войны». */
const isTheWar = (words: readonly Word[], k: number): boolean => {
  const [{ low }, next] = [words[k], words[k + 1]];
  // «Выйти из войны», and «прекращение этой войны»: the noun of ending it stands right before.
  if (/^(?:войны|війни|конфликта|конфлікту)$/.test(low)) return anyIn(words.slice(0, k), /^(?:из|з|із|с)$/) || words.slice(0, k).every((w) => PLAIN.has(w.low) || /^(?:эт|ц[ієи]|наш|вс|проклят|долг|довг)/.test(w.low));
  return low !== "war" || !next || !/^(?:effort|machine|profit|industr|econom|product|bond|crim|debt|loan|material|propagand|game|plan|cabinet|council|tax|work|film|memorial|museum|grave|widow|orphan|factor|report|correspond|veteran|hero|relief|footing|ration|song)/.test(next.low);
};

/** Whether a clause makes a peace, asks for one or ends the war, and not only speaks of it: not "rebuild the country after the war", nor "make no peace". */
export const ordersPeace = (words: readonly Word[]): boolean => {
  if (denies(words) || conditional(words)) return false;
  const end = words.findIndex((w) => END_WAR.test(w.low));
  const rest = end < 0 ? [] : words.slice(end + 1);
  return anyIn(words, RECONCILE) || (words.some(brings) && words.some((w, j) => PEACE.test(w.low) && !noPeace(words, j))) || rest.some((w, k) => WAR.test(w.low) && isTheWar(rest, k));
};

/**
 * Whether the word at `j` orders an end of the war, in a clause that is no act this reader knows: the thing, and what brings it
 * about. A ceasefire that is used, prolonged or ended, housing "handed over" and the world's best tank are none of that.
 */
function wantsEnd(words: readonly Word[], j: number, foe: Naming, named: boolean, offered: boolean): boolean {
  const [w, head, next] = [words[j], words.slice(0, j), words[j + 1]?.low ?? ""];
  if (isPause(words, j)) {
    if (w.low === "cease") return true;
    if (anyIn(words, USED) || anyIn(head, END_WAR)) return false;
    return words.some(brings) || head.every((x) => PLAIN.has(x.low) || SUBJECT.has(x.low) || BETWEEN.has(x.low) || /^(?:an?|full|immediate|total|general|немедленн\p{L}*|полн\p{L}*|негайн\p{L}*|повн\p{L}*)$/u.test(x.low)) || !pauseAside(words, j, foe);
  }
  if (/^(?:surrender|capitul|капитул|капітул)/.test(w.low) || YIELD_BARE.has(w.low) || YIELD_WE.has(w.low) || YIELD_NAMED.has(w.low) || RECONCILE.test(w.low)) return true;
  if (HANDING.test(w.low)) return named || anyIn(words, HOMELAND) || anyIn(words, /^(?:арми|войск|армі|військ)/);
  if (/^(?:give|gives|giving)$/.test(w.low) && /^(?:in|up)$/.test(next)) {
    // "Give up the gold standard", "Give in to the strikers".
    const up = upToWhy(words.slice(j + 2), foe, false);
    return named || up.every((x) => PLAIN.has(x.low)) || anyIn(up, WAR) || anyIn(up, /^(?:fight|fighting|struggle|resistance|arms|weapons)$/);
  }
  if (/^(?:lay|сложить|сложим|скласти|складемо)$/.test(w.low)) {
    // The player's own arms, before whomever: "Lay down our arms before Germany". Not "Germany must lay down its arms".
    const arms = words.findIndex((x, k) => k > j && /^(?:arms|weapons|оружие|зброю)$/.test(x.low));
    return arms > 0 && !anyIn(words.slice(0, arms), THEM) && !anyIn(head, THEY) && !anyFoe(head, foe) && !foe.who(raw(head)).length;
  }
  // "Peace" with somebody, or what is made, asked for or needed.
  if (PEACE.test(w.low) || (/^мирн/.test(w.low) && j + 1 < words.length && isObject(words, j + 1))) return !noPeace(words, j) && (words.some(brings) || (anyIn(head, PAUSING) && /^(?:|with|between|now|с|со|з|із|зі)$/.test(next)) || (named && anyIn(words, /^(?:with|between|с|со|з|із|зі)$/)));
  // «Положить конец войне», «покласти край війні».
  if (/^(?:конец|кінець|край)$/.test(w.low)) return anyIn(head, /^(?:полож|клад|покла)/) && /^(?:войн|війн|конфл)/.test(next);
  // What is done once the war is over ends nothing: «К окончанию войны построить флот».
  if (END_WAR.test(w.low) && /^(?:after|before|until|since|после|до|к|перед|після)$/.test(head.filter((x) => x.low !== "the").at(-1)?.low ?? "")) return false;
  if (END_WAR.test(w.low) && warEnds(words, j, foe)) return true;
  if (END_WAR.test(w.low) || STOP_FIRE.test(w.low) || OUT_OF_WAR.test(w.low))
    return words.slice(j + 1).some((x, k, rest) => {
      if (WAR.test(x.low)) return (named || !/^(?:conflict|конфл)/.test(x.low)) && isTheWar(rest, k);
      // «Вывести войска из-под огня» is out of a danger, and out of no war.
      if (FIRE.test(x.low)) return !(OUT_OF_WAR.test(w.low) && /^(?:ог|вог)/.test(x.low));
      return ACTIONS.test(x.low) && COMBAT.test(rest[k - 1]?.low ?? "");
    });
  // The enemy's terms or its offer: accepted in words that are not followed, or spoken of while an offer of its own stands.
  const yes = anyIn(words, ACCEPT) || anyIn(words, CONSENT);
  if (!named || (anyIn(words, USED) && !yes) || anyIn(words, /^(?:our|my|наш|сво|сдела|зроб|выдви|висун)/)) return false;
  if (TERMS.test(w.low) || ULTIMATUM.test(w.low)) return offered || yes || anyIn(words, SIGN);
  // "Offer them trade" is a verb, "their offer" a thing.
  return offered && OFFER.test(w.low) && (/^(?:предложени|пропозиц|просьб|прохан)/.test(w.low) || /^(?:the|their|its|his|this|that|peace|latest|last|final|enemy's)$|'s?$/.test(words[j - 1]?.low ?? "") || foe.part(words[j - 1]?.raw ?? ""));
}

/**
 * Whether an order that ends nothing speaks of ending the war in words this reader could not follow. The game master is told
 * that nothing of that was carried out, and judges what it asks (PM, 22 December 2026): the list of phrases will never be whole,
 * and an order passed over in silence is the worst of the misreadings. Not where its words are plain and end nothing: a refusal, a demand on the enemy, a garrison's
 * surrender, civilians to be spared, talks the game master holds, a fight for a better peace, a victory, or peace as a thing of its own. `offered`:
 * an enemy's offer stands. `beside`: the order moves troops or land, and only what else it says is asked about – not what the
 * land is given up for, nor "Surrender Danzig to Germany", which is that act.
 */
export function leftOpen(order: string, foe: Naming, offered = false, beside = false): boolean {
  const clauses = clausesOf(order).map((c) => (beside ? { ...c, words: [...upToWhy(c.words, foe, false)] } : c));
  return clauses.some(({ words, question, sentence }, i) => {
    if (question || denies(words) || [VERDICT, SCORNED, TALK, VICTORY].some((what) => anyIn(words, what)) || fights(words)) return false;
    if (words.some((w) => /^(?:demand|requir|insist|force|forcing|mak|compel|expect|wait|until|bomb|потреб|треб|застав|принуд|ждать|ждем|пока|вимаг|змус|примус|чека|поки|доки)/.test(w.low) && !MAKE.has(w.low))) return false;
    // "Cease fire on the hospitals" is plain, and ends nothing.
    if (spares(silentWhere(words), true, foe, NOBODY) === "clear") return false;
    const [named, before] = [foe.who(raw(words)).length > 0 || anyFoe(words, foe) || anyIn(words, THEM), clauses[i - 1]];
    const gives = words.findIndex((w) => YIELDED.test(w.low) || YIELD_BARE.has(w.low) || YIELD_NAMED.has(w.low));
    if (gives >= 0) {
      if (beside) return false;
      // A garrison's surrender or a city's, and the enemy's own, unless the order accepts it: "Berlin, surrender!", "Prepare for the
      // surrender of Germany".
      if (anyIn(words, GARRISON) || cityOnly(words, foe)) return false;
      const [{ low }, was, to] = [words[gives], words[gives - 1]?.low ?? "", words[gives + 1]?.low ?? ""];
      const noun = YIELD_NOUN.has(low) && (low !== "surrender" || /^(?:the|an?|of|for|on|after|before|unconditional|full|total|complete)$|'s?$/.test(was));
      const theirs = foe.who(raw(words.slice(0, gives))).length > 0 || (noun && foe.who(raw(words)).length > 0 && !/^(?:to|перед)$/.test(to)) || (before?.sentence === sentence && before.words.every((w) => foe.part(w.raw)));
      if (theirs && !anyIn(words, ACCEPT)) return false;
    }
    return words.some((_, j) => wantsEnd(words, j, foe, named, offered));
  });
}

/** Words of talking a peace over: "Open peace talks", «договориться о мире». */
const TALK = /^(?:negotiat|talks?$|mediat|settle$|settlement$|перегов|договорит|договарив|посредн|урегулир|врегул|перемов|домов|посеред)/;
/** Words of a peace dictated to a beaten enemy, beside the peace itself (engine/warEnd.ts PEACE_TERMS). */
const DICTATE =
  /^(?:annex|disarm|demilitar|reparation|dictat|impos|protectorate|vassal|puppet|terms$|treaty$|аннекс|присоедин|разоруж|демилитар|репарац|контрибуц|диктов|продикт|навяз|протекторат|марионет|условия$|договор$|анекс|приєдн|роззбро|демілітар|продикт|нав'яз|маріонет|умови$|договір$)/;
/** What is peaceful where a peace is talked over: "a peaceful settlement", «мирные переговоры». Not «мирный атом». */
const PEACEFUL_END =
  /^(?:перегов|перемов|соглаш|договор|договір|договар|домов|угод|урегулир|врегул|решени|рішенн|вирішенн|разрешени|розв'яз|конференц|инициатив|ініціатив|план|процесс?|диалог|діалог|предложен|пропозиц|услови|умов|settle|solution|resolution|end$|outcome|talks?$|negotiat|agreement|treaty|conference|accord|terms$|deal$|process$)/;
/** The same with the enemy named: "settle with Poland by peaceful means", «мирное сосуществование с Польшей». */
const PEACEFUL_WAY = /^(?:пут(?:ем|ь)$|шлях|способ|исход|сосуществ|жизн|житт|співіснув|means$|ways?$|coexist)/;
/** Who is made peace with at home, and in no war. */
const AT_HOME = /^(?:unions$|strike|профсоюз|профспіл|забастов|бастующ|страйк)/;
/** What ends a war, as a deed or a thing: "an end to the war", «о прекращении войны», «выход из войны». */
const ENDS_WAR =
  /^(?:end$|ends$|ended$|ending$|stop|finish|halt|cessation|terminat|conclu|leave$|leaving$|exit|quit$|out$|withdraw|оконч|законч|конец$|конц(?:а|у|е|ом)$|заверш|прекра|останов|выход|выйти|вывест|вывод|закінч|кінець$|кінц|припин|зупин|вихід|вийти|вивест|вивед)/;
/** Where its end is only a date: "until the end of the war", «после окончания войны», «на случай окончания войны». */
const DATED = /^(?:after|before|until|till|since|after|до|после|в|по|случа[йея]|перед|після|під|у|випад(?:ок|ку))$/;
/** What is done with a war that goes on, or with somebody else's part in it: "stop Italy entering the war", «помощь в войне». */
const WAR_GOES_ON =
  /^(?:enter|entry$|entrance$|join|prolong|continu|wag(?:e|ing)$|support|suppl|aid$|help|trade|trading|deliver|вступ|втяг|ввяз|продолж|затяг|помощ|помог|поддерж|постав|торгов|продовж|допомо|підтрим|постач|торгів)/;
const SETTLES = /^(?:settle|mediat|урегулир|врегул|посредн|посеред)/;
const MEDIATES = /^(?:mediat|посредн|посеред)/;
const ABOUT = /^(?:about|on|over|regarding|concerning|о|об|про|щодо|насчет|относительно|стосовно|по)$/;
/** What stands between two words and says when, where or for what: "stop the bombing | during | the war" ends no war. */
const APART = /^(?:during|for|while|throughout|into|before|after|until|till|на|за|по|при|во|время|ход[еу]?|под|під|час|протягом|впродовж|задля|заради|ради|для)$/;
/** One's own part in a war, and its fighting, whose end is the war's end for the one who takes it: "end our involvement in the war". */
const TAKING_PART = /^(?:involve|particip|part$|role$|fighting$|hostilit|killing$|bloodshed$|участ|боев|бойов|кровопролит)/;
/** The word before the one at `j`, without its articles and adjectives: "until | the very end", «до | скорого окончания». */
const wordBefore = (words: readonly Word[], j: number): string =>
  words.slice(0, Math.max(0, j)).findLast((w) => !/^(?:the|an?|its|this|that|our|very|full|эт\S+|наш\S*|ц(?:я|ю|ієї|ей|ього)|[а-яіїєґ]{3,}(?:ого|его|ому|ему|ой|ей|ої|ій))$/.test(w.low))?.low ?? "";
/** Whether talks are of the end of the war named at `k`, and not of something in it, during it or for it. */
function warTalked(words: readonly Word[], k: number, foe: Naming, named: boolean): boolean {
  const [{ low }, last, next] = [words[k], words[k - 1]?.low ?? "", words[k + 1]?.low ?? ""];
  if (AFFAIR.test(last) || /^(?:cold$|холодн)/.test(last) || (low === "war" && (!isTheWar(words, k) || /^(?:aims?$|goals?$|prison|captive|dead$|zones?$|guilt|suppl|loot|reparat)/.test(next)))) return false;
  // A conflict is a war where the enemy is named, or where nothing says whose it is: not "settle the conflict with Italy".
  const rest = words.slice(k + 1);
  const unsaid =
    (!last || /^(?:the|this|that|our|an?|to|of|armed|military|current|bloody|эт\S+|наш\S*|ц(?:ей|ього|ьому)|вооруженн\S+|военн\S+|нынешн\S+|кровав\S+|затянувш\S+|збройн\S+|воєнн\S+|нинішн\S+|кривав\S+)$/.test(last) || SETTLES.test(last) || ENDS_WAR.test(last)) &&
    (!next || PLAIN.has(next) || anyIn(rest, /^(?:diplom|politic|negotiat|peaceful|дипломат|политич|мирн|перегов|посредн|політич|перемов|посеред)/));
  if (/^(?:conflict|конфл)/.test(low) && !named && !unsaid && !foe.war?.(raw(rest)).length) return false;
  const near = (j: number) => words.slice(Math.min(j, k) + 1, Math.max(j, k));
  const goesOn = (j: number) => near(j).length > 5 || anyIn(near(j), WAR_GOES_ON) || anyIn(near(j), APART) || (anyIn(near(j), /^(?:in|в)$/) && !anyIn(near(j), TAKING_PART)) || (j > k && anyIn(words.slice(0, k), WAR_GOES_ON));
  const ended = words.some((w, j) => {
    if (!ENDS_WAR.test(w.low) || goesOn(j)) return false;
    const before = wordBefore(words, j);
    if (j > k) return !/^(?:until|till|до)$/.test(before) && !DATED.test(wordBefore(words, k));
    // "By the end of the war" is a date, and "talks aimed at ending the war" are not; «привести к окончанию войны» neither.
    if (/^(?:by|at)$/.test(before)) return w.low !== "end";
    if (/^ко?$/.test(before)) return anyIn(words.slice(0, j), /^(?:прийти|привест|привед|прийд|подвест)/);
    return !DATED.test(before);
  });
  if (ended && !anyIn(words, VICTORY)) return true;
  if (words.some((w, j) => SETTLES.test(w.low) && !goesOn(j) && (j > k || !anyIn(near(j), MEDIATES.test(w.low) ? /^(?:about|over|о|об|про)$/ : /^(?:with|between|about|over|on|in|с|со|между|о|об|в|во|з|із|між|про|у)$/)))) return true;
  return named && ABOUT.test(wordBefore(words, k)) && (!next || foe.part(words[k + 1].raw) || /^(?:with|between|in|on|at|by|through|now|с|со|между|в|на|з|із|між|у)$/.test(next));
}
/** Whose names are not at hand (peaceTalked). */
const NOBODY: Naming = { who: () => [], part: () => false };
/**
 * Whether talks in a clause are of a peace: a peace or a ceasefire named, talks said to be peaceful, or the war's own end. A word
 * of war alone is what they are held in: «Договориться с СССР о поставках нефти на время войны», "Negotiate with Italy about entering
 * the war", "Settle the conflict with the unions" ask the enemy for nothing (review of 23 December 2026, END-1).
 */
function peaceTalked(words: readonly Word[], foe: Naming): boolean {
  const named = foe.who(raw(words)).length > 0 || anyFoe(words, foe) || words.some((w, j) => THEM.has(w.low) && /^(?:with|с|со|з|із)$/.test(words[j - 1]?.low ?? ""));
  if (!named && anyIn(words, AT_HOME)) return false;
  return words.some((w, j) => {
    const [before, next, then] = [words[j - 1]?.low ?? "", words[j + 1]?.low ?? "", words[j + 2]?.low ?? ""];
    if (isPause(words, j)) {
      // «О прекращении огня по мирным жителям»: the civilians are spared, and the war goes on.
      if (spares(silentWhere(words.slice(j)), isShot(words), foe, NOBODY)) return false;
      return !/^(?:during|after|before|despite|since|until|till|following|после|при|несмотря|время|период|після|попри|час|період)$/.test(wordBefore(words, j));
    }
    if (PEACE.test(w.low)) {
      // «О лидерстве в мире» is the world. «Жить в мире с Польшей» and «переговоры по миру» are not.
      const worldly = WORLDLY.test(before) && !/^(?:с|со|з|із|зі)$/.test(next) && !(before === "по" && j > 1 && (TALK.test(words[j - 2].low) || foe.part(words[j - 2].raw)));
      if (/^мир/.test(w.low) && (worldly || /^(?:преми|фонд|движени)/.test(before))) return false;
      return !PEACE_THING.test(next) && (w.low !== "мире" || anyIn(words.slice(Math.max(0, j - 4), j), /^(?:о|об)$/));
    }
    if (/^(?:peaceful$|мирн)/.test(w.low))
      return PEACEFUL_END.test(next) || (next !== "" && isPause(words, j + 1)) || (/^(?:дипломат|политич|політич|справедлив|diplomatic$|political$|lasting$)/.test(next) && PEACEFUL_END.test(then)) || (named && (w.low === "мирно" || PEACEFUL_WAY.test(next)));
    return WAR.test(w.low) && warTalked(words, j, foe, named);
  });
}
/** The word a thing at `j` hangs on, before its articles, its adjectives and a preposition: "break | off the peace talks", «отказаться | от мирных переговоров». */
const hangsOn = (words: readonly Word[], j: number): number =>
  words.findLastIndex((w, k) => k < j && !/^(?:the|an?|any|all|our|these|those|this|further|new|peace|off|out|of|from|to|on|в|о|об|от|из|к|на|все|всех|любы\p{L}*|мирн\p{L}*|наш\p{L}*|эт\p{L}*|дальнейш\p{L}*|від|до|із|з|усі|всі|усіх|всіх|подальш\p{L}*|ці|цих)$/u.test(w.low));
const BREAKS_OFF =
  /^(?:break|end$|ends$|ending$|stop|halt|suspend|cancel|postpon|delay|drag|stall|walk|pull|withdraw|leave$|quit|abandon|refus|reject|declin|boycott|sabotag|ignor|прерв|прерыв|прекра|останов|приостан|сорва|срыв|отказ|отклон|отверг|отмен|отлож|затя|игнор|бойкот|разорв|выйти|выход|перерв|перерив|припин|зупин|призуп|зірва|зрив|відмов|відхил|відкла|скасу|ігнор|розірв|вийти)/;
/** Whether a clause ends, refuses or puts off the talks it speaks of: "Break off the peace talks", "Refuse to negotiate", «Затянуть переговоры». */
const endsTalks = (words: readonly Word[]): boolean =>
  words.some((w, j) => {
    const on = TALK.test(w.low) ? hangsOn(words, j) : -1;
    return on >= 0 && (BREAKS_OFF.test(words[on].low) || (words[on].low === "call" && words[on + 1].low === "off"));
  });
/** Clauses that order something by themselves: no question, no condition, no refusal in them. */
const plainly = (order: string) => clausesOf(order).filter((c) => !c.question && !conditional(c.words) && !denies(c.words));

/**
 * Whether an order has a peace talked over: "Negotiate an end to the war with Germany". No act of its own – nothing is signed by
 * it –, and enough for the enemy's own answer to count (engine/warWord.ts soughtIn). Not where the talks are broken off, nor
 * where the sentence is of a peace of others' (`theirs`): "Host peace talks between Russia and Ukraine in Istanbul".
 */
export const talksOfPeace = (order: string, foe: Naming, theirs: (sentence: string) => boolean = () => false): boolean => {
  const clauses = clausesOf(order);
  return plainly(order).some(({ words, sentence }) => anyIn(words, TALK) && peaceTalked(words, foe) && !endsTalks(words) && !theirs(clauses.filter((c) => c.sentence === sentence).map((c) => raw(c.words)).join(" ")));
};

/** The war itself, with no word beside it that makes it another: not "the trade war". */
const WAR_ITSELF = /^(?:(?:this|that|our|current|whole|entire|эт\S+|наш\S*|цій|цьому) )?(?:war|conflict|войне|конфликте|війні|конфлікті)$/;
/** What a ceasefire is said in and is no war: a quarrel at home, and a war of tariffs. */
const AFFAIR =
  /^(?:trade$|tariff|customs$|price|streets?$|quarters?$|gang|cabinet$|governments?$|parliament|part(?:y|ies)$|unions?$|court$|торгов|тариф|таможен|ценов|улиц|квартал|банд|кабинет|правительств|парламент|парти(?!з)|профсоюз|двор[еу]$|вулиц|кабінет|уряд|парті|профспіл|митн|цінов)/;
/** The line the armies stand on, or the war by the name its own side gives it («СВО»): a ceasefire there is the whole war's. */
const FRONT_LINE = /^(?:сво$|ато$|оос$|lines?$|fronts?$|frontline|positions?$|лини|рубеж|позици|фронт|ліні|рубіж|позиці)/;
/** The land the war crosses, by no name: "in the region", «на сході». Beside a name it is that name's: "in the Middle East region". */
const ITS_LAND = /^(?:borders?$|frontiers?$|ground$|place$|sea$|air$|sectors?$|regions?$|areas?$|zones?$|territor|территор|направлен|участк|район|регион|зон[аеуы]?$|напрям|ділян|регіон|терит|границ|мор[еяю]$|возду|кордон|мор[іюя]$|повітр|(?:сход|заход|півноч|півдн)і$)/;
/** When a ceasefire begins, how long it runs and by whose word: said by the same prepositions, and no place. */
const WHEN =
  /^(?:\d|once$|dawn|noon|midnight|night|morning|evening|hours?$|days?$|weeks?$|months?$|years?$|times?$|christmas|easter|basis$|grounds$|(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:january|february|march|april|may|june|july|august|september|october|november|december)$|полн(?:очь|очи)|полдень|рассвет|утр|ноч|вечер|час(?:а|у|ы|ов|и|і|ів)?$|сут(?:ки|ок)|дн(?:я|ей|и)$|день$|недел|месяц|год(?:а|у)?$|врем(?:я|ени)$|срок|термін|строк|рождеств|пасх|порядке$|основе$|північ|опівноч|світан|ранк|ніч|доб[уи]$|днів?$|тиж|місяц|р(?:ік|оку|оки)$|різдв|порядку$|основі$)/;
/** The player's own country, without its name. */
const HOMELAND_IN = /^(?:country$|стран[еу]$|країн[іу]$)/;
/**
 * The phrases of a place a ceasefire is said to be in, one by one, each with its own preposition cut: "in Ukraine | on Monday".
 * `front`: its words are of the line or of the war itself; `plain`: of the war's land, a time or one's own country; `names`: what else
 * in it has a capital letter; `time`: it begins with a time, and its names are that time's («День Победы»); `affair`: they are of
 * something that is no war.
 */
export function placesOf(place: string): { text: string; names: string; time: boolean; front: boolean; plain: boolean; affair: boolean }[] {
  const out: string[][] = [];
  for (const w of place.split(/\s+/)) {
    if (PLACED.test(w.toLowerCase())) out.push([]);
    else if (!/^(?:the|an?)$/i.test(w)) out.at(-1)?.push(w);
  }
  return out.filter((p) => p.length > 0).map((p) => {
    const low = p.map((w) => w.toLowerCase().replaceAll("ё", "е"));
    return {
      text: p.join(" "),
      names: p.filter((w, j) => /^\p{Lu}/u.test(w) && !WHEN.test(low[j]) && !FRONT_LINE.test(low[j]) && !ITS_LAND.test(low[j])).join(" "),
      time: WHEN.test(low[0]) || /^(?:new year|новый год|новий рік)/.test(low.join(" ")),
      front: WAR_ITSELF.test(low.join(" ")) || low.some((w) => FRONT_LINE.test(w)),
      plain: low.some((w) => ITS_LAND.test(w) || WHEN.test(w) || HOMELAND_IN.test(w)),
      affair: low.some((w) => AFFAIR.test(w)),
    };
  });
}

/**
 * The clauses that order something outright, with what the rest of the sentence makes of them: none that hangs on a condition set
 * beside it ("If Poland gives up Danzig, make peace with it and give back its land"), and none that is refused.
 */
const outright = (clauses: readonly Clause[]) =>
  clauses.filter(
    (c, i) => !c.question && !denies(c.words) && !anyIn(c.words, SCORNED) && !anyIn(c.words, VERDICT) && !hangs(clauses, i) && !clauses.some((x, j) => j < i && x.sentence === c.sentence && onlyDenies(x.words)),
  );

/** What an order makes of the land its army holds of a beaten enemy: it goes back, the player keeps it, or a government is set up in it. */
export type LandTerm = "back" | "annex" | "government";
const TO_RETURN = /^(?:return|restor|gives?$|giving$|hands?$|handing$|верн|возвра|отда|поверн|поверта|відда)/;
/** Of these, the verbs that mean to have back as well as to give back: «вернуть захваченные территории», "restore the occupied land". */
const REGAIN = /^(?:restor|верн|возвра|поверн|поверта)/;
const TO_KEEP = /^(?:annex|keep|retain|аннекс|присоедин|сохран|удерж|анекс|приєдн|збер|утрим)/;
const ANNEX = /^(?:annex|аннекс|присоедин|анекс|приєдн)/;
const TO_LEAVE_TO = /^(?:оставить|оставляем|залишити|залишаємо)$/;
const TO_SELF = /^(?:собой|себе|собою|собі)$/;
const TO_SET_UP = /^(?:sets?$|setting$|setup$|install|creat|establish|form$|forms$|impose|appoint|созда|установ|постав|образ|сформир|навяз|посад|створ|встанов|утвор|нав'яз)/;
const RULERS = /^(?:government|regime|administration|правительств|администраци|режим|уряд|адміністрац)/;
const DEPENDENT = /^(?:protectorate|vassal|puppet|satellite|протекторат|вассал|марионет|сателлит|васал|маріонет|сателіт)/;
/** What a government set up in a country may be called, and still be one: "a friendly provisional government". */
const RULER_KIND = /^(?:new$|provisional|temporary|interim|transitional|friendly|loyal|client|occupation$|military$|allied$|dependent|pro-|про-|временн|нов(?:ое|ую|ого|ый|е|у)$|переходн|дружествен|лояльн|оккупационн|военн(?:ое|ую|ой|ого|ый)$|союзн|зависим|тимчасов|перехідн|дружн|лояльн|окупаційн|військов(?:ий|у|ого|е)$|залежн)/;
/** What makes a country one: "turn Poland into a protectorate". Not "recognise its protectorate over Morocco", nor "become one". */
const TURN_INTO = /^(?:turn|declar|proclaim|vassali[sz]|сдела|преврат|объяв|провозгл|зроб|перетвор|оголос|проголос)/;
/** A verb said of another, where no "we" stands before it: "it returns the land", «она возвращает земли». */
const OF_ANOTHER = /^(?:(?:return|restore|give|hand|annexe|keep|retain|install|create|establishe|set|form|appoint|impose)s|(?!возврат$)\p{Script=Cyrillic}+(?:[аяеиую]т|аст|асть|[аяує]є|ерне|реже))$/u;
/** Land by how it came to be held: "the occupied territories", «все захваченное». */
const TAKEN = /^(?:held$|holds?$|holding$|occup|conquer|conquest|captur|taken$|took$|seiz|gains$|удерж|держ(?!ав)|занят|занял|взят[ыоу]|взял|захва|оккуп|завоев|утрим|трима|зайня|окуп|загарб|завойов|захоп)/;
const UNDER_CONTROL = /^(?:controls?$|controlled$|контролир|контролю)/;
/** A verb of taking with its subject, and no participle: «Польша захватила». */
const FINITE = /^\p{Script=Cyrillic}+(?:л[аио]?|[аеиуюя]т|ть)$/u;
const GAINS = /^(?:gains$|conquest|завоевани|приобретени|завоюванн|здобутк)/;
const ALL_OF = /^(?:all|everything|whole|entire|все|всего|всех|всю|вся|всей|весь|усе|усі|всі|усю|всіх|усіх)$/;
/** The words by which all the land held may be meant. Not "the islands" or "the border", which are a part of it, nor one province. */
const ALL_LAND = /^(?:lands?|territor(?:y|ies)|provinces|regions|земл\p{L}*|территори\p{L}*|територі\p{L}*|провинци(?:и|й|ях|ям)|провінці(?:ї|й|ях|ям)|област(?:и|і|ей|ях|ям))$/u;
const OUR = /^(?:our|my|наш(?:и|их|ими|им|а|у|ей|е|ою|ого|ему|і|ої|ій|их)?|сво(?:и|их|ими|им|ю|ей|е|й|ї|їх|їми|єю|я|є))$/;
/** The enemy as the one who does it: "it", "they", «ею», «ими», «Польшей». */
const BY_THEM = /^(?:it|they|he|she|он|она|они|оно|він|вона|вони|воно|им|ими|ею|ним|ними|нею|їми)$/;
const INSTRUMENTAL = /(?:ой|ей|ою|ею|єю|ією|ом|ем|єм|ами|ями|ими)$/;
/** What is said beside the enemy's name and leaves it all of the country. "Central Poland" is a part of it. */
const WHOLE_NAME = /^(?:great|third|imperial|royal|fascist|nazi|communist|фашист|нацист|коммунист|имперск|гитлеровск|комуніст|імперськ|гітлерівськ)/;
/** A side of a country, which is a word of some names too. */
const DIRECTION = /^(?:(?:north|south|east|west)(?:ern)?$|central$|upper$|lower$|север|южн|юг[ауе]?$|восточн|восток|западн?|центральн|верхн|нижн|північ|півден|східн|схід$|західн|захід$)/;
/** Names said the same in every case. */
const UNDECLINED = /^(?:перу|чили|чилі|мали|малі|гаити|гаїті|зимбабве|бурунди|бурунді|.*(?<![ео]г)о)$/;
const REALM_NOUN = /^(?:union|empire|kingdom|republic|states|союз|импери|королевств|республик|штат|імпері|королівств|республік)/;

/**
 * The words said of land, a letter each, for the grammar below; null where one is not among those that mean all of the land held:
 * a = all, L = land, T = taken or held, w = by us, G = our gains, c = under our control, o = own, r = "what", x = "have", d = no
 * weight, f = from, p = to, i = in; the enemy: N by an English name, C by a Cyrillic one, P by "its" or "to it", I where it may be the
 * one who took the land. `anywhere`: "in the land", "over it" are of the clause's verb (setsUp).
 */
function landLetters(words: readonly Word[], foe: Naming, anywhere = false): string | null {
  const named = (w: Word | undefined) => w !== undefined && (isFoe(w, foe) || (foe.part(w.raw) && !CAPITAL.test(w.low) && !/-\p{Ll}/u.test(w.raw)));
  // "North Korea", and not "the northern provinces" of it, nor "the Polish-occupied land".
  const isName = (w: Word | undefined, next?: Word, before?: Word) => {
    if (w === undefined || !named(w)) return false;
    if (DIRECTION.test(w.low)) return next !== undefined && named(next) && !DIRECTION.test(next.low);
    // A common word in small letters is a name only by itself or with the word beside it: "the people" is no People's Republic.
    const whole = () => foe.who(`${w.raw} ${next?.raw ?? ""}`).length > 0 || foe.who(`${before?.raw ?? ""} ${w.raw}`).length > 0;
    return /^\p{Script=Cyrillic}|^\p{Lu}/u.test(w.raw) || isFoe(w, foe) || (!ALL_LAND.test(next?.low ?? "") && whole());
  };
  let said = "";
  for (let j = 0; j < words.length; j++) {
    const [w, next, then] = [words[j], words[j + 1], words[j + 2]];
    const [{ low }, cyrillic] = [w, /^\p{Script=Cyrillic}/u.test(w.low)];
    const ours = (x: Word | undefined, of: Word | undefined) => x !== undefined && of !== undefined && OUR.test(x.low) && OWN_FORCES.test(of.low);
    if (ALL_OF.test(low)) said += "a";
    else if (/^(?:under|под|під)$/.test(low) && next && OUR.test(next.low) && /^(?:control|контролем)$/.test(then?.low ?? "")) [said, j] = [`${said}c`, j + 2];
    else if (/^(?:we|мы|ми|нами)$/.test(low)) said += "w";
    else if (low === "by" && next?.low === "us" && next.raw !== "US") [said, j] = [`${said}w`, j + 1];
    else if (low === "by" && ours(next, then)) [said, j] = [`${said}w`, j + 2];
    else if (ours(w, next)) [said, j] = [`${said}w`, j + 1];
    else if (OUR.test(low) && next && GAINS.test(next.low)) [said, j] = [`${said}G`, j + 1];
    else if (OUR.test(low)) return null;
    else if (/^(?:the|these|those|of|up|away|over|back|назад|обратно)$/.test(low)) said += "d";
    else if (/^(?:that|what|which|whatever|что|которые|которую|що|яке|які|яку)$/.test(low)) said += "r";
    // "The land we now hold", and "Annex it now", which says nothing of the land.
    else if (/^(?:have|had|has|still|already|currently|now|уже|еще|сейчас|теперь|вже|зараз|ще)$/.test(low) && (/wx*$/.test(said) || !PLAIN.has(low))) said += "x";
    else if (BY_THEM.test(low) || (/^(?:ей|їй)$/.test(low) && said.endsWith("T"))) said += "I";
    else if (THEM.has(low)) said += "P";
    // «У Польщі» is in it.
    else if (/^(?:from|из|от|у|із|від)$/.test(low)) said += anywhere && low === "у" ? "d" : "f";
    else if (/^(?:to|in|в|во|на|к|до)$/.test(low)) said += anywhere ? "d" : /^(?:to|к|до)$/.test(low) ? "p" : "i";
    // «Захваченные СССР земли»: a name that has no cases may be the one who took them.
    else if (isName(w, next, words[j - 1])) said += /(?:'s|s')$/.test(low) ? "P" : !cyrillic ? "N" : INSTRUMENTAL.test(low) || w.raw === w.raw.toUpperCase() || UNDECLINED.test(low) ? "I" : "C";
    else if ((WHOLE_NAME.test(low) && isName(next, then)) || (REALM_NOUN.test(low) && named(words[j - 1]))) continue;
    // "To the government of Egypt".
    else if (RULERS.test(low) && (named(next) || (next?.low === "of" && named(then)))) said += "d";
    else if (ALL_LAND.test(low)) said += "L";
    else if (/^(?:own$|собственн|власн)/.test(low)) said += "o";
    else if (TAKEN.test(low) || UNDER_CONTROL.test(low)) {
      if (FINITE.test(low) && !/wx*$/.test(said)) return null;
      said += "T";
    } else if (!PLAIN.has(low)) return null;
  }
  // The land, whoever's it is; what we hold; what is held, by us, or from the enemy; the enemy by itself, to it or in it.
  if (!/^(?:[aLodGc]|r?wx*T(?:fd*[NCPI])?|Tw?(?:fd*[NCPI])?|(?:[pi]d*)?[NCPI])*$/.test(said)) return null;
  // "The land it seized", «захваченные Польшей земли»: held by the enemy, and not of it.
  return /[NI][NCPI]*T/.test(said) || /T[NCPI]*I/.test(said) ? null : said;
}

/**
 * What a verb does with the land its words mean; none where a word of them leaves that open. To keep is of land held, and not of
 * what is left to the enemy ("keep its borders"). A verb that may also mean to have back needs it said that the land is the
 * enemy's, or was taken by us.
 */
function landBecomes(verb: string, words: readonly Word[], foe: Naming): LandTerm | null {
  const said = foe.who(raw(words)).length > 1 ? null : landLetters(words, foe);
  if (said === null) return null;
  const [land, held, theirs, byUs] = [/[LTGc]/.test(said), /[TGc]/.test(said), /[NCPI]/.test(said), /[wGc]|Tw?f/.test(said)];
  if (ANNEX.test(verb)) return !said || (land ? held || theirs : theirs) ? "annex" : null;
  if (TO_KEEP.test(verb)) return land && held && (byUs || !theirs) ? "annex" : null;
  const toThem = /[NCPI]/.test(said.replace(/[if]d*[NCPI]/g, ""));
  return land && (toThem || (REGAIN.test(verb) ? /w|Tw?f/.test(said) : held)) ? "back" : null;
}
/** Whether an order's words give an enemy back all the land held of it: "Give Ukraine back its land". */
export const givesBackAll = (verb: string, words: readonly Word[], foe: Naming): boolean => landBecomes(REGAIN.test(verb) ? verb : "return", words, foe) === "back";

const isPlainHead = (w: Word) => PLAIN.has(w.low) || SUBJECT.has(w.low) || BETWEEN.has(w.low) || /^(?:to|by|also|too|as|well|также|тоже|також|теж)$/.test(w.low);
/** Whether a clause sets up a government, or makes the country a dependent one, in all the land held or in all the country. */
function setsUp(words: readonly Word[], foe: Naming): boolean {
  if ((!anyIn(words, RULERS) && !anyIn(words, DEPENDENT)) || foe.who(raw(words)).length > 1) return false;
  const verb = words.findIndex((w) => TO_SET_UP.test(w.low) || TURN_INTO.test(w.low) || MAKE.has(w.low));
  if (verb < 0 || !words.slice(0, verb).every(isPlainHead)) return false;
  const ruler = (w: Word | undefined) => w !== undefined && [RULERS, DEPENDENT, RULER_KIND].some((re) => re.test(w.low));
  // "In occupied Poland" is in Poland.
  const taken = (w: Word, next: Word | undefined) => TAKEN.test(w.low) && next !== undefined && foe.part(next.raw);
  const where = words.slice(verb + 1).filter((w, j, all) => !ruler(w) && !taken(w, all[j + 1]) && !(OUR.test(w.low) && ruler(all[j + 1])) && !/^(?:an?|into|on|as|for|над|з|из|there|там|state|country|государств\p{L}*|держав\p{L}*|страну|країну)$/u.test(w.low));
  const said = landLetters(where, foe, true);
  if (said === null) return false;
  // In that country, and not at home: "form a government of national unity".
  return /[NCPITGc]/.test(said) || (!said.includes("L") && (anyIn(words, DEPENDENT) || anyIn(words, /^(?:there|там)$/)));
}

/**
 * Whether a clause gives land to the government an earlier one of the same order sets up: "Set up a government in Poland | and hand
 * the land over to it". "It" is that government, unless a clause between them names an enemy.
 */
export function toThatGovernment(clauses: readonly Clause[], i: number, foe: Naming): boolean {
  const { words } = clauses[i];
  const verb = words.findIndex((w) => GIVE_LAND.test(w.low));
  const last = clauses.slice(0, i).findLast((c) => setsUp(c.words, foe) || foe.who(raw(c.words)).length > 0);
  if (verb < 0 || !last || !setsUp(last.words, foe)) return false;
  // "Over to it", «передать ему», "give it the land"; not "give it back". «Ей» is Poland, where no administration is set up.
  const her = anyIn(last.words, /^(?:администраци|адміністраці)/);
  return words.some((w, j) =>
    /^(?:it|them)$/.test(w.low)
      ? words[j - 1]?.low === "to" || (j === verb + 1 && j + 1 < words.length && !/^(?:back|to|over|up|away)$/.test(words[j + 1].low))
      : /^(?:ему|йому)$/.test(w.low) || (her && /^(?:ей|їй)$/.test(w.low)),
  );
}

/** The words of a peace beside the land: to disarm the enemy, to take reparations, to leave it its government. */
const OF_TERMS = wordSet(`an a with in on into under place power leave leaving take taking get impose separate lasting final
  с со в на под взять берем получить оставить оставляем сепаратный прочный окончательный
  з із зі у під взяти беремо отримати залишити залишаємо сепаратний міцний остаточний`);
const DISARM = /^(?:disarm|demilitar|разоруж|демилитар|роззбро|демілітар)/;
/**
 * Whether a clause beside the land's says nothing of it, by words that are all known. "But not the corridor", "demobilise the soldiers"
 * before "and give them land", "for 500 million marks": of what this reader does not know it cannot say that it leaves the
 * land alone. Nor of a "not" that turns down no peace: "(not all)", "– not now", «– никогда».
 */
const besideLand = (c: Clause, words: readonly Word[], foe: Naming): boolean =>
  !BUT.has(c.by) &&
  (!anyIn(words, NEGATED) || anyIn(words, PEACE)) &&
  (!anyIn(words, OWN_FORCES) || anyIn(words, DISARM)) &&
  words.every(
    (w) =>
      isPlainHead(w) || [NEGATED, MAKE, SIGN, ASK, THEM, BESIDE, OF_TERMS].some((s) => s.has(w.low)) || [PEACE, TREATY, DICTATE, RULERS, BY_THEM].some((re) => re.test(w.low)) || isFoe(w, foe) || (foe.part(w.raw) && !CAPITAL.test(w.low)),
  );
/** Why the land goes, which changes nothing about it: "to end the war", «ради мира». Not a price for it. */
const REASON = /^(?:to|for|the|sake|of|end|stop|halt|avoid|save|spare|war|fighting|bloodshed|peace|our|people|lives|чтобы|чтоб|щоб|ради|заради|закончить|прекратить|остановить|закінчити|припинити|зупинити|войну|війну|кровопролитие|кровопролиття|мира|миру|спасти|врятувати|людей|наш\p{L}*)$/u;
/** Whose the land becomes by annexing it to something: the player's own state. */
const TO_OUR_STATE = /^(?:the|our|my|reich|empire|state|country|homeland|motherland|fatherland|наш\p{L}*|стран\p{L}*|государств\p{L}*|импери\p{L}*|рейх\p{L}*|країн\p{L}*|держав\p{L}*|імпері\p{L}*)$/u;
/** A peace without these is one all the same. */
const FREE_OF = /^(?:reparation|contribution|indemnit|condition|delay|bloodshed|репарац|контрибуц|услов|промедл|кровопрол|умов|затрим|зволік)/;

/** The verb of a clause that says what becomes of the land, by its place; -1 where there is none. */
const landVerb = (words: readonly Word[]) => words.findIndex((w) => [TO_RETURN, TO_KEEP, DEPENDENT, TO_LEAVE_TO].some((re) => re.test(w.low)) || (TO_SET_UP.test(w.low) && anyIn(words, RULERS)));
/** Whether that verb is the player's government's own: nobody else stands before it, nor is it said of another. "Make peace with Poland by annexing …" */
const ownDeed = (head: readonly Word[], verb: string, foe: Naming) =>
  (!OF_ANOTHER.test(verb) || anyIn(head, SUBJECT)) &&
  (head.every(isPlainHead) ||
    (anyIn(head, PEACE) &&
      /^(?:by|with|с|со|з|із|через|путем|шляхом)$/.test(head[head.length - 1].low) &&
      head.every((w) => isPlainHead(w) || MAKE.has(w.low) || SIGN.has(w.low) || PEACE.test(w.low) || TREATY.test(w.low) || isFoe(w, foe) || foe.part(w.raw) || /^(?:an?|with|с|со|з|із|через|путем|шляхом)$/.test(w.low))));
/** Whether a clause has the enemy do something, so that a bare verb after it may be the enemy's: "Get Poland to make peace and return the land". */
const ofTheirs = (words: readonly Word[], foe: Naming) => {
  const [who, at] = [words.findIndex((w) => THEM.has(w.low) || THEY.test(w.low) || isFoe(w, foe) || foe.part(w.raw)), words.findIndex((_, j) => isObject(words, j))];
  return presses(words, foe) || (who >= 0 && who < at && !ASK.has(words[0].low));
};
const onlyNames = (words: readonly Word[], foe: Naming) => words.every((w) => foe.part(w.raw) || BESIDE.has(w.low));
/** The enemies a clause names, with the names that follow it by themselves: "annex Poland | and France". */
const namedBy = (clauses: readonly Clause[], i: number, foe: Naming): readonly string[] => {
  const end = clauses.findIndex((x, j) => j > i && (x.sentence !== clauses[i].sentence || !onlyNames(x.words, foe)));
  return foe.who(raw(clauses.slice(i, end < 0 ? clauses.length : end).flatMap((x) => x.words)));
};
/**
 * The enemies a clause is of: those it names, or else those spoken of last before it: "Make peace with Poland, beat France and
 * annex it" is not of Poland. None where nobody is named.
 */
const enemiesOf = (clauses: readonly Clause[], i: number, foe: Naming): readonly string[] => {
  const own = namedBy(clauses, i, foe);
  if (own.length) return own;
  const out: string[] = [];
  for (let j = i - 1; j >= 0; j--) {
    const { words } = clauses[j];
    const who = foe.who(raw(words));
    out.push(...who);
    if ((out.length || anyFoe(words, foe)) && !(who.length && onlyNames(words, foe))) return out;
  }
  return out;
};

/**
 * What an order says of the land held of `enemy`, clause by clause; "part" for a clause that leaves something open.
 * Only an order that settles all the land is signed without a question (engine/warWord.ts asksIn), and land once signed away does
 * not come back. So this does not look for what makes the words doubtful, a list that would never be whole, but takes only
 * words it knows to be plain, every one of them, of the land (landLetters) and of whatever stands beside it (besideLand); any
 * other has the player asked. The clause orders it outright; the player's own government does it, and not the enemy ("make them
 * return the land", "the land it seized"); it is of this enemy, and not of another the order speaks of; and it is all the land held,
 * with no place, kind, price, exception or "rest" beside it.
 */
export function landSaid(order: string, foe: Naming, enemy?: string): (LandTerm | "part")[] {
  const clauses = clausesOf(order);
  const plain = new Set(outright(clauses).filter((c) => !conditionAfter(clauses, c.sentence).slice(0, 1).some((x) => ONLY.test(x.words[0].low) || x.words.slice(0, 4).some((w) => SETS_CONDITION.has(w.low)))));
  return clauses.flatMap((c, i): (LandTerm | "part")[] => {
    const who = enemiesOf(clauses, i, foe);
    if (enemy && who.length && !who.includes(enemy)) return [];
    if (toThatGovernment(clauses, i, foe)) return [plain.has(c) ? "government" : "part"];
    let { words } = c;
    const except = words.findIndex((w) => WITHOUT.test(w.low));
    if (except >= 0) {
      const of = words.slice(except + 1).filter((w) => !/^(?:any|further|more|всяких|каких-либо|будь-яких)$/.test(w.low));
      if (!/^(?:without|без)$/.test(words[except].low) || !of.length) return ["part"];
      // «Мир без аннексий».
      if (ANNEX.test(of[0].low) && landVerb(words) > except)
        return [plain.has(c) && (of.slice(1).every((w) => ALL_LAND.test(w.low) || /^(?:of|anything|any)$/.test(w.low)) || landBecomes("annex", of.slice(1), foe)) ? "back" : "part"];
      if (!of.every((w) => FREE_OF.test(w.low))) return ["part"];
      words = words.slice(0, except);
    }
    const at = landVerb(words);
    const open: "part"[] = besideLand(c, at < 0 ? words : words.filter((_, j) => j !== at), foe) ? [] : ["part"];
    if (at < 0) return open;
    const [{ low }, head, after] = [words[at], words.slice(0, at), upToWhy(words.slice(at + 1), foe, false)];
    const reason = words.slice(at + 1 + after.length);
    if (!plain.has(c) || !reason.every((w) => REASON.test(w.low)) || clauses.some((x, j) => j < i && x.sentence === c.sentence && ofTheirs(x.words, foe))) return ["part"];
    if (DEPENDENT.test(low) || TO_SET_UP.test(low)) return setsUp(upToWhy(words, foe, false), foe) ? ["government"] : open;
    // "The return of the occupied territories" is a thing, and says not whose deed it is.
    if (!ownDeed(head, low, foe) || (low === "return" && after[0]?.low === "of")) return open;
    if (TO_LEAVE_TO.test(low)) return !anyIn(after, TO_SELF) ? open : landBecomes("keep", after.filter((w) => !TO_SELF.test(w.low) && w.low !== "за"), foe) ? ["annex"] : ["part"];
    // "Restore Poland", "restore its independence".
    if (low.startsWith("restor") && after.length > 0 && foe.who(raw(after)).length <= 1 && after.every((w) => (foe.part(w.raw) && !DIRECTION.test(w.low)) || THEM.has(w.low) || /^(?:the$|of$|full$|independen|sovereign|statehood$|borders$)/.test(w.low))) return ["back"];
    // "Annex it to the Reich", "to Germany"; not "up to the Vistula".
    const to = ANNEX.test(low) ? after.findIndex((w, j) => j > 0 && /^(?:to|into|к|до)$/.test(w.low)) : -1;
    if (to >= 0) {
      const state = after.slice(to + 1);
      const ours = state.length > 0 && (state.every((w) => TO_OUR_STATE.test(w.low)) || (state.length === 1 && after[to].low !== "до" && /^\p{Lu}/u.test(state[0].raw) && !foe.part(state[0].raw)));
      if (!ours || after[to - 1].low === "up") return ["part"];
    }
    const term = landBecomes(low, to < 0 ? after : after.slice(0, to), foe);
    return term ? [term] : ANNEX.test(low) ? ["part"] : open;
  });
}
/** What an order makes of the land held of an enemy (landSaid); none where it does not say, or a word of it leaves that open. */
export function landTerms(order: string, foe: Naming, enemy?: string): LandTerm[] {
  const said = landSaid(order, foe, enemy);
  return said.includes("part") ? [] : said.filter((t) => t !== "part");
}
/** The enemies whose land an order speaks of by their names: "Make peace with Poland and annex France" says it of France. */
export const landNamed = (order: string, foe: Naming): string[] => {
  const clauses = clausesOf(order);
  return [...new Set(clauses.flatMap((c, i) => {
    const at = landVerb(c.words);
    return at >= 0 && (setsUp(c.words, foe) || landBecomes(c.words[at].low, upToWhy(c.words.slice(at + 1), foe, false), foe)) ? namedBy(clauses, i, foe) : [];
  }))];
};
/** Whether an order names terms of the peace it makes with an enemy, whatever it says of the land: a peace without them is another. */
export const namesTerms = (order: string, foe: Naming, enemy?: string): boolean =>
  landTerms(order, foe, enemy).length > 0 ||
  outright(clausesOf(order)).some(
    ({ words }) => words.some((w) => DICTATE.test(w.low) && !/^(?:terms|treaty|условия|договор|умови|договір)$/.test(w.low)) || (anyIn(words, TO_KEEP) && !anyIn(words, OWN_FORCES) && words.slice(1).some((w) => LAND.test(w.low) || /^\p{Lu}/u.test(w.raw))),
  );


const IMPOSING = /^(?:dictat|impos|диктов|продикт|навяз|нав'яз)/;
/** To keep the peace somewhere is a garrison's work: «Поддерживать мир в Польше». */
const KEEPS_PEACE = /^(?:keep|maintain|preserv|guard|enforc|protect|ensur|safeguard|сохран|поддерж|обеспеч|охран|збер|підтрим|забезпеч|охорон)/;
/** Whether the word at `j` is a peace to be had of an enemy: not the peaceful people of a country, a peace prize, nor the peace kept in it. */
const peaceToMake = (words: readonly Word[], j: number): boolean => {
  const [{ low }, next] = [words[j], words[j + 1]?.low ?? ""];
  if (/^(?:peaceful$|мирн)/.test(low)) return j + 1 < words.length && (isObject(words, j + 1) || PEACEABLE.test(next));
  if (!PEACE.test(low) || noPeace(words, j) || /^(?:in|inside|within|across|throughout|в|во|у)$/.test(next)) return false;
  const on = hangsOn(words, j);
  return on < 0 || !KEEPS_PEACE.test(words[on].low) || /^(?:with|с|со|з|із|зі)$/.test(next);
};
/** Whether what is disarmed at `j` is the enemy itself, and not its people or the partisans in it: "Disarm Poland", «Польшу разоружить». */
const disarmsFoe = (words: readonly Word[], j: number, foe: Naming): boolean => {
  const isIt = (w: Word) => isFoe(w, foe) || w.low === "it" || THEM.has(w.low) || foe.part(w.raw);
  const rest = words.slice(j + 1).filter((w) => !/^(?:the|of)$/.test(w.low) && !PLAIN.has(w.low));
  const until = rest.findIndex((w) => /^(?:by|for|in|under|with|within|after|to|for|в|во|на|под|до|к|за|с|по|у|під|з|із)$/.test(w.low));
  const what = until < 0 ? rest : rest.slice(0, until);
  return what.length ? what.every(isIt) : words.slice(0, j).some(isIt);
};
/**
 * Whether an order sets a beaten enemy its peace: "Annex Poland", "Make peace with Finland: disarm it", «Навязать мир». One that
 * turns a peace down sets it only by saying what becomes of all the land: "No peace with Poland: annex it". What an occupier
 * does in the country is none: a curfew, sanctions, partisans disarmed, its peaceful people fed.
 */
export function setsTerms(order: string, foe: Naming): boolean {
  const clauses = clausesOf(order);
  const ofPeace = (words: readonly Word[]) => words.some((_, j) => peaceToMake(words, j));
  const dictates = (words: readonly Word[]) =>
    words.some((w, j) => (DISARM.test(w.low) ? disarmsFoe(words, j, foe) : IMPOSING.test(w.low) ? words.some((_, k) => isObject(words, k)) : DICTATE.test(w.low)));
  const plain = outright(clauses);
  if (!clauses.some(({ words }) => (ofPeace(words) && (denies(words) || anyIn(words, SCORNED) || anyIn(words, VERDICT))) || endsTalks(words))) return plain.some(({ words }) => dictates(words) || ofPeace(words));
  return plain.some(({ words }) => dictates(words)) && landTerms(order, foe).length > 0;
}

// ── What the countries are called ────────────────────────────────────────────────────────────────────────────────────────

/** Peoples, capitals and short names of the powers, which the names of their countries do not cover (names). */
const CALLED: Record<string, RegExp> = {
  germany: /^(?:german|nazi|reich|berlin|нацист|рейх|берлин|немц|немец|берлін|німц|німец|німеч|герман|фрн$|фрг$)/,
  "austria-hungary": /^(?:austria|vienna|австр|відень|відн)/,
  ottoman: /^(?:turkey|turks?$|turkish|турци|турк(?:и|ам|ами)$|турец|туреч)/,
  ussr: /^(?:ussr$|soviet|russia|moscow|kremlin|совет|росси|русск|росі|москв|кремл|радян|ссср$|срср$)/,
  russia: /^(?:russia|moscow|kremlin|москв|кремл|росси|русск|росі)/,
  usa: /^(?:usa$|штат|america|washington|сша$|америк|америц|вашингтон)/,
  uk: /^(?:uk$|brit|engl|великобр|london|англи|англі|брит|лондон)/,
  france: /^(?:french|paris|франц|париж)/,
  japan: /^(?:japan|tokyo|япон|токио|токіо)/,
  china: /^(?:chinese|beijing|peking|кита[йяюеєї]|пекин|пекін|кнр$)/,
  italy: /^(?:italian|rome$|итал|рим$|риму$|римом$|італ)/,
  // The Slovak Republic of 1939, the Khmer Republic of 1973 and Kampuchea of 1979.
  slovakia: /^(?:slovak|словак|словац|словач)/,
  cambodia: /^(?:cambodia|камбодж)/,
};
/** Names whose words by themselves are another's too: «Соединённые Штаты» share the first, and Taiwan's Republic of China is not China. */
const CALLED_IN_FULL: Record<string, RegExp> = {
  uk: / (?:соединенн\p{L}* королевств|сполучен\p{L}* королівств)\p{L}*/u,
  // Whose names in the game are «КНДР», «Республика Корея», «ГДР» and «ФРГ».
  "north-korea": / (?:северн\p{L}* коре|північн\p{L}* коре)\p{L}*/u,
  "south-korea": / (?:южн\p{L}* коре|південн\p{L}* коре)\p{L}*/u,
  "east-germany": / (?:восточн\p{L}* герман|східн\p{L}* німеч)\p{L}*/u,
  "west-germany": / (?:западн\p{L}* герман|західн\p{L}* німеч)\p{L}*/u,
  taiwan: / (?:taiwan|formos|тайван|формоз)\p{L}*/u,
  // The Union of South Africa, and the Mongolian People's Republic: Inner Mongolia is China's.
  "south-africa": / (?:south africa|южн\p{L}* африк|південн\p{L}* афри[кц])\p{L}*/u,
  mongolia: /(?<! (?:inner|внутренн\p{L}*|внутрішн\p{L}*)) (?:mongol|монгол)\p{L}*/u,
};
/** The title before a country's own name, which an order leaves out: "Republic of China", «Королевство Исландия». */
const TITLED = /^(?:(?:united|people['’]s|democratic|federal)\s+)*(?:kingdom|republic|empire|union|federation)\s+of\s+(?:the\s+)?|^(?:(?:объедин|об['’]єдн|народн)\S*\s+)*(?:королевство|республика|федерация|королівство|республіка|федерація)\s+/iu;
/** What stands in a country's full name beside its own: «Советского Союза», «Соединённых Штатов». */
export const TITLE = /^(?:united$|union$|empire$|kingdom$|republic$|states$|federation$|reich$|соединенн|союз|импери|королевств|республик|штат|федерац|рейх|сполучен|імпері|королівств|республік)/;

type Countries = { countries: Record<string, Pick<CountryState, "name"> | undefined> };
type Named = Pick<GameState, "civilWars"> & Countries;

const nameList = (state: Countries, tag: string): string[] => {
  const name = state.countries[tag]?.name;
  return typeof name === "string" ? [name] : Object.values(name ?? {}).map(String);
};
const lettersOf = (text: string) => text.toLowerCase().replaceAll("ё", "е").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** A name's word without the letter a case ending changes. */
const stem = (word: string) => (word.length >= 6 ? word.slice(0, -1) : word);
/** What a case, in Russian or in Ukrainian, puts after the stem of a noun or an adjective. */
const CASE_ENDING =
  /^(?:[аяоеєуюыиіїйь]|[оеє]й|[оеє]ю|[оеє]м|[ая]м|[ая]х|[ая]ми|[ое]в|[ії]в|[оеє]ві|[ыиії]й|ая|яя|ое|ее|ые|ие|ую|юю|(?:о|е|ьо)го|(?:о|е|ьо)му|[ыиії]м|[ыиії]х|[ыиії]ми|ої|ьої|єї)$/;
/**
 * What the cases leave of a name's word: «Сири(я)», «Южн(ая)», «Египет» and «Египт(ом)», «Мексик(а)» and in Ukrainian
 * «Мексиц(і)». A name of one word that ends as no declined one does is said the same in every case: «Чили», «Перу».
 */
function stemsOf(token: string, alone: boolean): string[] {
  if (/(?:ая|яя|ое|ее|ые|ие|ый|ий|ій|ой)$/.test(token)) return [token.slice(0, -2)];
  if (/[еє]т$/.test(token)) return [token, `${token.slice(0, -2)}т`];
  if (/[кгх]а$/.test(token)) return [token.slice(0, -1), token.slice(0, -2) + { к: "ц", г: "з", х: "с" }[token.at(-2) as "к" | "г" | "х"]];
  if (/[аяйь]$/.test(token) || (/[оеєуюыиії]$/.test(token) && (token.length >= 6 || !alone))) return [token.slice(0, -1)];
  return [token];
}
/** Whether a word of an order is a word of a country's name, in any case: «з Росією», «Южной Кореей». `alone`: the name is that one word. */
function declined(token: string, word: string, alone: boolean): boolean {
  // After a whole word, or the most of a long one, anything may follow: «финляндские», «иранцам».
  if (word === token || (token.length >= 4 && word.startsWith(stem(token)))) return true;
  if (!/^\p{Script=Cyrillic}/u.test(token)) return false;
  // Of the short ones, those of three letters that end in a consonant: «Чад», and «Рух» in «Рух 26 липня».
  if (token.length < 4) return token.length === 3 && /[^аяоеєуюыиіїэйь]$/.test(token) && word.startsWith(token) && CASE_ENDING.test(word.slice(token.length));
  // Only a plural loses its ending whole: «Куба» is not «куб», nor «Данія» «дані».
  return stemsOf(token, alone).some((s) => word.startsWith(s) && (CASE_ENDING.test(word.slice(s.length)) || (word === s && /[ыиії]$/.test(token))));
}

/** Whether a word is one of a name's, in any of its languages and in any case: "Korea" of the "Korean War". */
export const wordOfName = (name: unknown, word: string): boolean =>
  (typeof name === "string" ? [name] : Object.values(name ?? {}).map(String)).some((n) => lettersOf(word).every((w) => lettersOf(n).some((t) => t.length > 3 && declined(t, w, false))));

/** Whether a word is part of a country's name in any language, or one of what its people and capital are called. */
export function partOfName(state: Named, word: string, tag: string): boolean {
  const names = nameList(state, tag).map(lettersOf);
  const parts = lettersOf(word);
  // "Germany's" and "d'Ivoire" are read by their parts.
  return (tag === "usa" && word === "US") || (parts.length > 0 && parts.every((w, i) => (i > 0 && w === "s") || CALLED[tag]?.test(w) || names.some((tokens) => tokens.some((t) => declined(t, w, tokens.length === 1)))));
}

/**
 * Whether a text says a country's name: one of its names in any of the three languages and in any case, all its words of four
 * letters and more, or all of them where none is so long (США, КНР), by what stands before a bracket in it ("Houthis (Ansar
 * Allah)") and without the title before it ("China" of the Republic of China, 1939).
 */
export function saysName(state: Countries, text: string, tag: string): boolean {
  const low = lettersOf(text);
  return nameList(state, tag).some((name) => {
    const tokens = lettersOf((CALLED_IN_FULL[tag] ? name : name.replace(TITLED, "")).split("(")[0]);
    const long = tokens.filter((t) => t.length >= 4);
    return tokens.length > 0 && (long.length ? long : tokens).every((t) => low.some((w) => declined(t, w, tokens.length === 1)));
  });
}

/** Whether a text names a country: by one of its names (saysName), or as its people and its capital are called. */
export function callsIt(state: Named, text: string, tag: string): boolean {
  if (tag === "usa" && /(?<!\p{L})US(?!\p{L})/u.test(text)) return true;
  const low = lettersOf(text);
  if (saysName(state, text, tag) || low.some((w) => CALLED[tag]?.test(w)) || CALLED_IN_FULL[tag]?.test(` ${low.join(" ")} `)) return true;
  return low.some((w) => /^(?:rebel|insurg|повстан|мятеж|бунт|заколот)/.test(w)) && (state.civilWars ?? []).some((c) => !c.end && c.rebels === tag);
}

/** The words by which a text says a country's name in full (CALLED_IN_FULL); none where it does not. */
export const fullName = (text: string, tag: string): string[] => lettersOf(CALLED_IN_FULL[tag]?.exec(` ${lettersOf(text).join(" ")} `)?.[0] ?? "");
/** How many letters a word shares with a name of the country's, from the first: «Нигерии» is Nigeria's, and begins as Niger's does. */
export const likeName = (state: Countries, word: string, tag: string): number => {
  const [low = ""] = lettersOf(word);
  const shared = (t: string) => { let n = 0; while (n < t.length && t[n] === low[n]) n++; return n; };
  return Math.max(0, ...nameList(state, tag).flatMap(lettersOf).map(shared));
};

/** What joins the words of one name: "Bosnia and Herzegovina", «САО Восточная Славония, Бараня и Западный Срем», «Папуа – Новая Гвинея». */
const NAME_JOINS = [" (?:and|и|й|та|і)", "(?:,| –)"];
/**
 * An order with the joins inside the countries' names taken out, in any case: "Bosnia and Herzegovina" is one name, not two
 * clauses.
 */
export function oneName(state: Named, order: string, tags: readonly string[]): string {
  /** What every case keeps of a word: «Западн(ый)», «Босн(ия)». Two such words with the join between them are the name. */
  const root = (word: string) => word.slice(0, Math.max(3, word.length - 2));
  let text = order;
  for (const name of tags.flatMap((t) => nameList(state, t)))
    for (const join of NAME_JOINS)
      for (const [, before, after] of name.matchAll(new RegExp(`([\\p{L}'-]+)${join} (?=(?:the )?([\\p{L}'-]+))`, "gu")))
        text = text.replace(new RegExp(`(?<!\\p{L})(${root(before)}[\\p{L}'-]*)${join} (?=(?:the )?${root(after)})`, "giu"), "$1 ");
  return text;
}
