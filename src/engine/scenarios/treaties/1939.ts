import type { AllianceSeed, Localized } from "../../types";
import { angloPortuguese, L } from "./shared";

// ---- 1 September 1939

export const TERMS_1939: Record<string, Localized> = {
  "league-of-nations": L(
    "Collective security that failed over Manchuria, Abyssinia and Czechoslovakia; Germany, Japan and Italy have left, and its sanctions are on paper only.",
    "Коллективная безопасность, не выдержавшая Маньчжурии, Абиссинии и Чехословакии; Германия, Япония и Италия вышли, а её санкции – лишь на бумаге.",
    "Колективна безпека, що не витримала Маньчжурії, Абіссінії та Чехословаччини; Німеччина, Японія та Італія вийшли, а її санкції – лише на папері.",
  ),
  "pact-of-steel": L(
    "An offensive alliance: if one goes to war, the other joins at once with all its forces. Italy has told Germany it cannot be ready before 1942.",
    "Наступательный союз: если одна сторона вступает в войну, другая немедленно присоединяется всеми силами. Италия предупредила Германию, что не будет готова раньше 1942 года.",
    "Наступальний союз: якщо одна сторона вступає у війну, інша негайно приєднується всіма силами. Італія попередила Німеччину, що не буде готова раніше 1942 року.",
  ),
  "slovak-protection": L(
    "Germany guarantees Slovakia's independence for 25 years and keeps troops in a protected zone in its west; Slovakia's army and foreign policy follow Berlin.",
    "Германия гарантирует независимость Словакии на 25 лет и держит войска в «защитной зоне» на её западе; армия и внешняя политика Словакии следуют за Берлином.",
    "Німеччина гарантує незалежність Словаччини на 25 років і тримає війська в «захисній зоні» на її заході; армія та зовнішня політика Словаччини йдуть за Берліном.",
  ),
  "polish-guarantee": L(
    "The Anglo-Polish agreement of mutual assistance of 25 August: if a European power attacks Poland, Britain gives all the support in its power. France is bound by its own alliance of 1921.",
    "Англо-польское соглашение о взаимопомощи от 25 августа: если европейская держава нападёт на Польшу, Великобритания окажет всю возможную поддержку. Францию связывает собственный союз 1921 года.",
    "Англо-польська угода про взаємодопомогу від 25 серпня: якщо європейська держава нападе на Польщу, Велика Британія надасть усю можливу підтримку. Францію пов'язує власний союз 1921 року.",
  ),
  "molotov-ribbentrop": L(
    "Ten years of non-aggression, and neutrality if either goes to war. A secret protocol divides Eastern Europe: Finland, Estonia, Latvia, eastern Poland and Bessarabia to the Soviet sphere, western Poland and Lithuania to the German.",
    "Десять лет ненападения и нейтралитет, если одна из сторон вступит в войну. Секретный протокол делит Восточную Европу: Финляндия, Эстония, Латвия, восточная Польша и Бессарабия – советская сфера, западная Польша и Литва – германская.",
    "Десять років ненападу й нейтралітет, якщо одна зі сторін вступить у війну. Таємний протокол ділить Східну Європу: Фінляндія, Естонія, Латвія, східна Польща та Бессарабія – радянська сфера, західна Польща й Литва – німецька.",
  ),
  commonwealth: L(
    "Since the Statute of Westminster (1931) each dominion decides on war for itself; the South African cabinet is split.",
    "Со времён Вестминстерского статута (1931) каждый доминион сам решает, вступать ли в войну; кабинет Южной Африки расколот.",
    "Від Вестмінстерського статуту (1931) кожен домініон сам вирішує, чи вступати у війну; кабінет Південної Африки розколотий.",
  ),
  "soviet-mongolian": L(
    "Mutual military aid; Soviet and Mongolian troops have just routed the Japanese at Khalkhin Gol.",
    "Взаимная военная помощь; советские и монгольские войска только что разгромили японцев на Халхин-Голе.",
    "Взаємна військова допомога; радянські та монгольські війська щойно розгромили японців на Халхін-Голі.",
  ),
};

export const TREATIES_1939: AllianceSeed[] = [
  {
    id: "japan-manchukuo",
    name: L("Japan–Manchukuo Protocol", "Японо-маньчжурский протокол", "Японсько-маньчжурський протокол"),
    members: ["japan", "manchukuo"],
    since: "1932-09-15",
    // The protocol stationed Japan's army in Manchukuo for its defence (en.wikipedia.org/wiki/Japan–Manchukuo_Protocol):
    // the Kwantung Army, which the Soviet Union struck there on 9 August 1945, the day after it declared war on Japan
    // (en.wikipedia.org/wiki/Soviet_invasion_of_Manchuria).
    garrison: "japan",
    terms: L(
      "Japan recognises Manchukuo; its army is stationed there to defend it, and Japanese officials run its ministries and railways.",
      "Япония признаёт Маньчжоу-го; её армия размещена там для его обороны, а японские чиновники управляют его министерствами и железными дорогами.",
      "Японія визнає Маньчжоу-го; її армія розміщена там для його оборони, а японські урядовці керують його міністерствами й залізницями.",
    ),
  },
  {
    id: "anti-comintern",
    kind: "pact",
    name: L("Anti-Comintern Pact", "Антикоминтерновский пакт", "Антикомінтернівський пакт"),
    // Manchukuo and Hungary joined on 24 February 1939, Spain on 27 March.
    members: ["germany", "japan", "italy", "hungary", "manchukuo", "spain"],
    since: "1936-11-25",
    terms: L(
      "Against the Communist International; a secret protocol promises neutrality if the USSR attacks one of them. Germany's pact with Moscow has outraged Tokyo, and the Japanese cabinet has resigned.",
      "Против Коммунистического интернационала; секретный протокол обещает нейтралитет, если СССР нападёт на одного из них. Пакт Германии с Москвой возмутил Токио – японский кабинет ушёл в отставку.",
      "Проти Комуністичного інтернаціоналу; таємний протокол обіцяє нейтралітет, якщо СРСР нападе на одного з них. Пакт Німеччини з Москвою обурив Токіо – японський кабінет пішов у відставку.",
    ),
  },
  {
    id: "franco-polish",
    name: L("Franco-Polish Alliance", "Франко-польский союз", "Франко-польський союз"),
    members: ["france", "poland"],
    since: "1921-02-19",
    terms: L(
      "The alliance of 1921; by the convention of May 1939 France is to attack Germany with the bulk of its army by the fifteenth day of mobilisation.",
      "Союз 1921 года; по конвенции мая 1939 года Франция должна ударить по Германии основными силами армии на пятнадцатый день мобилизации.",
      "Союз 1921 року; за конвенцією травня 1939 року Франція має вдарити по Німеччині основними силами армії на п'ятнадцятий день мобілізації.",
    ),
  },
  {
    id: "polish-romanian",
    name: L("Polish–Romanian Alliance", "Польско-румынский союз", "Польсько-румунський союз"),
    members: ["poland", "romania"],
    since: "1921-03-03",
    terms: L(
      "Mutual defence against an attack from the east only – it does not bind Romania to fight Germany.",
      "Взаимная оборона только от нападения с востока – воевать с Германией он Румынию не обязывает.",
      "Взаємна оборона лише від нападу зі сходу – воювати з Німеччиною він Румунію не зобов'язує.",
    ),
  },
  {
    id: "franco-soviet",
    kind: "pact",
    name: L("Franco-Soviet Treaty of Mutual Assistance", "Франко-советский договор о взаимопомощи", "Франко-радянський договір про взаємодопомогу"),
    members: ["france", "ussr"],
    since: "1935-05-02",
    terms: L(
      "Mutual aid against unprovoked aggression – never backed by a military convention, and hollow since the Soviet pact with Germany.",
      "Взаимная помощь против неспровоцированной агрессии – так и не подкреплённая военной конвенцией и пустая после советского пакта с Германией.",
      "Взаємна допомога проти неспровокованої агресії – так і не підкріплена військовою конвенцією й порожня після радянського пакту з Німеччиною.",
    ),
  },
  {
    id: "balkan-entente",
    kind: "pact",
    name: L("Balkan Pact", "Балканская Антанта", "Балканська Антанта"),
    members: ["greece", "romania", "turkey", "yugoslavia"],
    since: "1934-02-09",
    terms: L(
      "Greece, Romania, Turkey and Yugoslavia guarantee each other's Balkan borders – against Bulgaria, not against a great power.",
      "Греция, Румыния, Турция и Югославия гарантируют друг другу балканские границы – против Болгарии, а не против великой державы.",
      "Греція, Румунія, Туреччина та Югославія гарантують одна одній балканські кордони – проти Болгарії, а не проти великої держави.",
    ),
  },
  {
    id: "baltic-entente",
    kind: "organization",
    name: L("Baltic Entente", "Балтийская Антанта", "Балтійська Антанта"),
    members: ["estonia", "latvia", "lithuania"],
    since: "1934-09-12",
    terms: L(
      "Estonia, Latvia and Lithuania coordinate their foreign policy and have declared strict neutrality; there is no common defence.",
      "Эстония, Латвия и Литва согласуют внешнюю политику и объявили строгий нейтралитет; общей обороны нет.",
      "Естонія, Латвія та Литва узгоджують зовнішню політику й оголосили суворий нейтралітет; спільної оборони немає.",
    ),
  },
  {
    id: "saadabad",
    kind: "pact",
    name: L("Saadabad Pact", "Саадабадский пакт", "Саадабадський пакт"),
    members: ["turkey", "iran", "iraq", "afghanistan"],
    since: "1937-07-08",
    terms: L(
      "Non-aggression and consultation among Turkey, Iran, Iraq and Afghanistan; each keeps the Kurdish movements along its borders in check.",
      "Ненападение и консультации между Турцией, Ираном, Ираком и Афганистаном; каждая сторона сдерживает курдские движения у своих границ.",
      "Ненапад і консультації між Туреччиною, Іраном, Іраком та Афганістаном; кожна сторона стримує курдські рухи біля своїх кордонів.",
    ),
  },
  {
    id: "anglo-egyptian",
    name: L("Anglo-Egyptian Treaty", "Англо-египетский договор", "Англо-єгипетський договір"),
    members: ["uk", "egypt"],
    since: "1936-08-26",
    terms: L(
      "An alliance for twenty years: 10,000 British troops guard the Suez Canal, and in war Egypt opens its ports, airfields and roads to Britain.",
      "Союз на двадцать лет: 10 тысяч британских солдат охраняют Суэцкий канал, а в войну Египет открывает Британии порты, аэродромы и дороги.",
      "Союз на двадцять років: 10 тисяч британських солдатів охороняють Суецький канал, а у війну Єгипет відкриває Британії порти, аеродроми й дороги.",
    ),
  },
  {
    id: "anglo-iraqi",
    name: L("Anglo-Iraqi Treaty", "Англо-иракский договор", "Англо-іракський договір"),
    members: ["uk", "iraq"],
    since: "1930-06-30",
    terms: L(
      "Britain keeps its air bases at Habbaniya and Shaibah, and in war Iraq gives it every facility, railways and rivers included.",
      "Британия сохраняет авиабазы в Хаббании и Шуайбе, а в войну Ирак предоставляет ей все возможности, включая железные дороги и реки.",
      "Британія зберігає авіабази в Хаббанії та Шуайбі, а у війну Ірак надає їй усі можливості, включно із залізницями й річками.",
    ),
  },
  {
    id: "anglo-french-turkish",
    kind: "pact",
    name: L("Anglo-French–Turkish declarations", "Англо-франко-турецкие декларации", "Англо-франко-турецькі декларації"),
    members: ["uk", "france", "turkey"],
    since: "1939-05-12",
    terms: L(
      "Mutual aid if war comes to the Mediterranean, until a full treaty is signed; France ceded Hatay to Turkey in June to win it.",
      "Взаимная помощь, если война придёт в Средиземноморье, до подписания полного договора; ради этого Франция в июне уступила Турции Хатай.",
      "Взаємна допомога, якщо війна прийде в Середземномор'я, до підписання повного договору; задля цього Франція в червні поступилася Туреччині Хатаєм.",
    ),
  },
  {
    id: "montreux",
    kind: "pact",
    name: L("Montreux Convention", "Конвенция Монтрё", "Конвенція Монтре"),
    members: ["turkey", "uk", "france", "ussr", "bulgaria", "romania", "greece", "japan", "yugoslavia", "australia"],
    since: "1936-07-20",
    terms: L(
      "Turkey controls the straits and has fortified them again. Merchant ships pass freely; warships of powers outside the Black Sea are limited in size and to 21 days; while Turkey is neutral in a war, the warring sides' warships may not pass.",
      "Турция контролирует проливы и вновь их укрепила. Торговые суда проходят свободно; военные корабли нечерноморских держав ограничены тоннажем и сроком в 21 день; пока Турция нейтральна в войне, военные корабли воюющих сторон через проливы не проходят.",
      "Туреччина контролює протоки й знову їх укріпила. Торговельні судна проходять вільно; військові кораблі нечорноморських держав обмежені тоннажем і строком у 21 день; поки Туреччина нейтральна у війні, військові кораблі сторін, що воюють, протоками не проходять.",
    ),
  },
  {
    id: "german-soviet-credit",
    kind: "trade",
    name: L("German–Soviet Credit Agreement", "Германо-советское кредитное соглашение", "Німецько-радянська кредитна угода"),
    members: ["germany", "ussr"],
    since: "1939-08-19",
    terms: L(
      "Germany lends 200 million Reichsmarks for machinery and arms; the USSR pays in grain, oil, timber and ores – a way around a British blockade.",
      "Германия даёт кредит в 200 миллионов рейхсмарок на станки и вооружение; СССР платит зерном, нефтью, лесом и рудой – путь в обход британской блокады.",
      "Німеччина дає кредит у 200 мільйонів рейхсмарок на верстати й озброєння; СРСР платить зерном, нафтою, лісом і рудою – шлях в обхід британської блокади.",
    ),
  },
  {
    id: "german-romanian",
    kind: "trade",
    name: L("German–Romanian Economic Treaty", "Германо-румынский экономический договор", "Німецько-румунський економічний договір"),
    members: ["germany", "romania"],
    since: "1939-03-23",
    terms: L(
      "Romania's oil, grain and timber for German industrial goods and arms; joint companies shape its economy to Germany's needs.",
      "Румынская нефть, зерно и лес в обмен на германские промышленные товары и оружие; совместные компании подстраивают её хозяйство под нужды Германии.",
      "Румунська нафта, зерно й ліс в обмін на німецькі промислові товари та зброю; спільні компанії підлаштовують її господарство під потреби Німеччини.",
    ),
  },
  angloPortuguese(
    L(
      " Portugal means to stay neutral, but Britain may call on its ports and the Azores.",
      " Португалия намерена сохранить нейтралитет, но Британия может попросить её порты и Азорские острова.",
      " Португалія має намір зберегти нейтралітет, але Британія може попросити її порти й Азорські острови.",
    ),
  ),
];
