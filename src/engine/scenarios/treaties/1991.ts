import type { AllianceSeed, Localized } from "../../types";
import { anzus, ARAB_LEAGUE, arabLeague, asean, chinaDprk, coe, gcc, inf, L, mercosur, usJapan, usKorea } from "./shared";

// ---- 19 August 1991

const NATO_1991 = ["usa", "uk", "france", "germany", "italy", "canada", "netherlands", "belgium", "luxembourg", "denmark", "norway", "iceland", "portugal", "spain", "greece", "turkey"];

export const TERMS_1991: Record<string, Localized> = {
  un: L(
    "The Charter of 1945; the Security Council authorised force against Iraq in 1990. The Soviet Union holds a permanent seat with a veto, and Ukraine and Byelorussia have seats of their own.",
    "Устав 1945 года; в 1990 году Совет Безопасности разрешил применить силу против Ирака. У Советского Союза – постоянное место с правом вето, у Украины и Белоруссии – собственные места.",
    "Статут 1945 року; 1990 року Рада Безпеки дозволила застосувати силу проти Іраку. Радянський Союз має постійне місце з правом вето, Україна та Білорусь – власні місця.",
  ),
  nato: L(
    "Article 5: an armed attack on one member is an attack on all. The Warsaw Pact dissolved on 1 July 1991; in London in 1990 NATO declared its old adversaries no longer enemies.",
    "Статья 5: вооружённое нападение на одного члена – нападение на всех. Варшавский договор распущен 1 июля 1991 года; в Лондоне в 1990 году НАТО объявило, что бывшие противники больше не враги.",
    "Стаття 5: збройний напад на одного члена – напад на всіх. Варшавський договір розпущено 1 липня 1991 року; у Лондоні 1990 року НАТО оголосило, що колишні супротивники більше не вороги.",
  ),
  "european-communities": L(
    "A common market of twelve; a treaty on European Union with a single currency is being negotiated, to be agreed in Maastricht in December.",
    "Общий рынок двенадцати стран; идут переговоры о договоре о Европейском союзе с единой валютой – его должны согласовать в Маастрихте в декабре.",
    "Спільний ринок дванадцяти країн; тривають переговори про договір про Європейський союз зі спільною валютою – його мають погодити в Маастрихті в грудні.",
  ),
};

export const TREATIES_1991: AllianceSeed[] = [
  {
    id: "csce",
    kind: "organization",
    name: L("CSCE", "СБСЕ", "НБСЄ"),
    members: [
      "albania", "austria", "belgium", "bulgaria", "canada", "cyprus", "czechoslovakia", "denmark", "finland", "france", "germany", "greece",
      "hungary", "iceland", "ireland", "italy", "liechtenstein", "luxembourg", "malta", "netherlands", "norway", "poland", "portugal", "romania",
      "spain", "sweden", "switzerland", "turkey", "uk", "usa", "ussr", "yugoslavia",
    ],
    since: "1975-08-01",
    terms: L(
      "The Helsinki Final Act (1975): borders are inviolable and change only by agreement; human rights are everyone's business. The Charter of Paris (1990) declared the end of Europe's division.",
      "Хельсинкский заключительный акт (1975): границы нерушимы и меняются только по согласию; права человека – общее дело. Парижская хартия (1990) объявила конец разделения Европы.",
      "Гельсінський заключний акт (1975): кордони непорушні й змінюються лише за згодою; права людини – спільна справа. Паризька хартія (1990) проголосила кінець поділу Європи.",
    ),
  },
  {
    id: "weu",
    name: L("Western European Union", "Западноевропейский союз", "Західноєвропейський союз"),
    members: ["belgium", "france", "germany", "italy", "luxembourg", "netherlands", "uk", "spain", "portugal"],
    since: "1954-10-23",
    terms: L(
      "Article V: automatic military aid, with all means, to a member attacked in Europe – a stronger pledge than NATO's, though in practice it leans on NATO.",
      "Статья V: автоматическая военная помощь всеми средствами члену, подвергшемуся нападению в Европе, – обязательство сильнее, чем у НАТО, хотя на деле союз опирается на НАТО.",
      "Стаття V: автоматична військова допомога всіма засобами члену, на якого напали в Європі, – зобов'язання сильніше, ніж у НАТО, хоча на ділі союз спирається на НАТО.",
    ),
  },
  coe(
    [
      "austria", "belgium", "cyprus", "czechoslovakia", "denmark", "finland", "france", "germany", "greece", "hungary", "iceland", "ireland",
      "italy", "liechtenstein", "luxembourg", "malta", "netherlands", "norway", "portugal", "spain", "sweden", "switzerland", "turkey", "uk",
    ],
    L(
      "The European Convention on Human Rights; Hungary (1990) and Czechoslovakia (1991) are its first members from the East, and Poland is next.",
      "Европейская конвенция о защите прав человека; Венгрия (1990) и Чехословакия (1991) – первые члены с Востока, следующая – Польша.",
      "Європейська конвенція з прав людини; Угорщина (1990) і Чехословаччина (1991) – перші члени зі Сходу, наступна – Польща.",
    ),
  ),
  {
    id: "visegrad",
    kind: "organization",
    name: L("Visegrád Group", "Вишеградская группа", "Вишеградська група"),
    members: ["poland", "czechoslovakia", "hungary"],
    since: "1991-02-15",
    terms: L(
      "Poland, Czechoslovakia and Hungary coordinate their way out of the Soviet bloc and into the European Communities and NATO.",
      "Польша, Чехословакия и Венгрия согласуют выход из советского блока и путь в Европейские сообщества и НАТО.",
      "Польща, Чехословаччина й Угорщина узгоджують вихід із радянського блоку та шлях до Європейських співтовариств і НАТО.",
    ),
  },
  {
    id: "two-plus-four",
    kind: "pact",
    name: L("Two Plus Four Treaty", "Договор «2+4» об окончательном урегулировании в отношении Германии", "Договір «2+4» про остаточне врегулювання щодо Німеччини"),
    members: ["germany", "ussr", "usa", "uk", "france"],
    since: "1990-09-12",
    terms: L(
      "Germany unites within its present borders; Soviet troops leave the former GDR by the end of 1994; the German army is capped at 370,000 and Germany renounces nuclear, biological and chemical weapons.",
      "Германия объединяется в нынешних границах; советские войска уходят из бывшей ГДР до конца 1994 года; бундесвер ограничен 370 тысячами, а Германия отказывается от ядерного, биологического и химического оружия.",
      "Німеччина об'єднується в нинішніх кордонах; радянські війська виходять із колишньої НДР до кінця 1994 року; бундесвер обмежено 370 тисячами, а Німеччина відмовляється від ядерної, біологічної та хімічної зброї.",
    ),
  },
  {
    id: "cfe",
    kind: "pact",
    name: L("CFE Treaty", "Договор об обычных вооружённых силах в Европе", "Договір про звичайні збройні сили в Європі"),
    members: [...NATO_1991, "ussr", "poland", "czechoslovakia", "hungary", "romania", "bulgaria"],
    since: "1990-11-19",
    terms: L(
      "Ceilings from the Atlantic to the Urals: each bloc at most 20,000 tanks, 30,000 armoured vehicles, 20,000 guns, 6,800 combat aircraft and 2,000 attack helicopters, with inspections.",
      "Потолки от Атлантики до Урала: у каждого блока не более 20 тысяч танков, 30 тысяч бронемашин, 20 тысяч орудий, 6800 боевых самолётов и 2000 ударных вертолётов, с инспекциями.",
      "Стелі від Атлантики до Уралу: у кожного блоку не більше 20 тисяч танків, 30 тисяч бронемашин, 20 тисяч гармат, 6800 бойових літаків і 2000 ударних гелікоптерів, з інспекціями.",
    ),
  },
  inf(
    ["usa", "ussr"],
    L(
      "Bans ground-launched missiles with a range of 500 to 5,500 km; the last of them were destroyed in May 1991.",
      "Запрещает ракеты наземного базирования дальностью от 500 до 5500 км; последние из них уничтожены в мае 1991 года.",
      "Забороняє ракети наземного базування дальністю від 500 до 5500 км; останні з них знищено в травні 1991 року.",
    ),
  ),
  {
    id: "start-1",
    kind: "pact",
    name: L("START I", "Договор СНВ-I", "Договір СНО-I"),
    members: ["usa", "ussr"],
    since: "1991-07-31",
    terms: L(
      "Signed in Moscow on 31 July and not yet ratified: each side is to cut to 6,000 strategic warheads and 1,600 launchers within seven years.",
      "Подписан в Москве 31 июля и ещё не ратифицирован: каждая сторона должна сократить стратегические силы до 6000 боезарядов и 1600 носителей за семь лет.",
      "Підписаний у Москві 31 липня й ще не ратифікований: кожна сторона має скоротити стратегічні сили до 6000 боєзарядів і 1600 носіїв за сім років.",
    ),
  },
  {
    id: "indo-soviet",
    kind: "pact",
    name: L("Indo-Soviet Treaty of Friendship", "Советско-индийский договор о мире, дружбе и сотрудничестве", "Радянсько-індійський договір про мир, дружбу та співробітництво"),
    members: ["ussr", "india"],
    since: "1971-08-09",
    terms: L(
      "If either is attacked or threatened, both consult at once to remove the threat. Its first twenty years ran out on 9 August 1991; both still keep to it, and the USSR is India's main arms supplier.",
      "Если на одну сторону нападут или ей будут угрожать, обе немедленно совещаются, чтобы устранить угрозу. Первые двадцать лет истекли 9 августа 1991 года; обе стороны его соблюдают, а СССР – главный поставщик оружия Индии.",
      "Якщо на одну сторону нападуть або їй погрожуватимуть, обидві негайно радяться, щоб усунути загрозу. Перші двадцять років спливли 9 серпня 1991 року; обидві сторони його дотримуються, а СРСР – головний постачальник зброї Індії.",
    ),
  },
  usJapan("45,000"),
  usKorea("40,000"),
  chinaDprk,
  anzus,
  {
    id: "efta",
    kind: "trade",
    name: L("EFTA", "Европейская ассоциация свободной торговли", "Європейська асоціація вільної торгівлі"),
    members: ["austria", "finland", "iceland", "liechtenstein", "norway", "sweden", "switzerland"],
    since: "1960-05-03",
    terms: L(
      "Free trade among Western Europe's outsiders; it is negotiating a European Economic Area with the Communities, and Austria and Sweden have applied to join them.",
      "Свободная торговля западноевропейских «аутсайдеров»; ведёт переговоры о Европейском экономическом пространстве с сообществами, а Австрия и Швеция подали заявки на вступление в них.",
      "Вільна торгівля західноєвропейських «аутсайдерів»; веде переговори про Європейський економічний простір зі співтовариствами, а Австрія та Швеція подали заявки на вступ до них.",
    ),
  },
  arabLeague(
    ARAB_LEAGUE,
    L(
      "Split by the Gulf War: Egypt, Syria and the Gulf states fought in the coalition against Iraq, while Jordan, Yemen and the PLO stood by Baghdad.",
      "Расколота войной в Заливе: Египет, Сирия и страны Залива воевали в коалиции против Ирака, а Иордания, Йемен и ООП поддержали Багдад.",
      "Розколота війною в Затоці: Єгипет, Сирія та країни Затоки воювали в коаліції проти Іраку, а Йорданія, Ємен і ОВП підтримали Багдад.",
    ),
  ),
  gcc(
    L(
      "The Gulf monarchies, Bahrain too; Kuwait was freed from Iraqi occupation in February 1991 by the coalition.",
      "Монархии Залива, а также Бахрейн; в феврале 1991 года коалиция освободила Кувейт от иракской оккупации.",
      "Монархії Затоки, а також Бахрейн; у лютому 1991 року коаліція звільнила Кувейт від іракської окупації.",
    ),
  ),
  {
    id: "oau",
    kind: "organization",
    name: L("Organisation of African Unity", "Организация африканского единства", "Організація африканської єдності"),
    members: [
      "algeria", "angola", "benin", "botswana", "burkina-faso", "burundi", "cameroon", "central-african-republic", "chad", "congo", "djibouti",
      "egypt", "equatorial-guinea", "ethiopia", "gabon", "gambia", "ghana", "guinea", "guinea-bissau", "ivory-coast", "kenya", "lesotho",
      "liberia", "libya", "madagascar", "malawi", "mali", "mauritania", "mozambique", "namibia", "niger", "nigeria", "rwanda", "senegal",
      "sierra-leone", "somalia", "sudan", "swaziland", "tanzania", "togo", "tunisia", "uganda", "zaire", "zambia", "zimbabwe",
    ],
    since: "1963-05-25",
    terms: L(
      "The borders left by the colonial powers are untouchable; it fights apartheid, and South Africa is outside it. Morocco left in 1984 over Western Sahara.",
      "Границы, оставленные колонизаторами, неприкосновенны; организация борется с апартеидом, ЮАР вне её. Марокко вышло в 1984 году из-за Западной Сахары.",
      "Кордони, залишені колонізаторами, недоторканні; організація бореться з апартеїдом, ПАР поза нею. Марокко вийшло 1984 року через Західну Сахару.",
    ),
  },
  asean(
    ["brunei", "indonesia", "malaysia", "philippines", "singapore", "thailand"],
    L(
      "Six Southeast Asian states, Singapore too, deciding by consensus; Vietnam, whose army left Cambodia in 1989, is still outside.",
      "Шесть государств Юго-Восточной Азии, включая Сингапур, решают консенсусом; Вьетнам, чья армия ушла из Камбоджи в 1989 году, пока вне организации.",
      "Шість держав Південно-Східної Азії, зокрема Сінгапур, ухвалюють рішення консенсусом; В'єтнам, чия армія пішла з Камбоджі 1989 року, поки поза організацією.",
    ),
  ),
  mercosur(
    ["argentina", "brazil", "paraguay", "uruguay"],
    L(
      "Signed in Asunción in March 1991: a common market of the southern cone by the end of 1994.",
      "Подписан в Асунсьоне в марте 1991 года: общий рынок юга континента к концу 1994 года.",
      "Підписаний в Асунсьйоні в березні 1991 року: спільний ринок півдня континенту до кінця 1994 року.",
    ),
  ),
  {
    // https://en.wikipedia.org/wiki/Brioni_Agreement; https://www.peaceagreements.org/agreements/422/
    id: "brioni-declaration",
    kind: "pact",
    binds: false,
    name: L("Brioni Declaration", "Брионская декларация", "Брійонська декларація"),
    members: ["yugoslavia", "slovenia", "croatia"],
    since: "1991-07-07",
    until: "1991-10-07",
    terms: L(
      "Signed on the Brijuni Islands with the European Community's troika: a ceasefire in Slovenia, the federal army back to its barracks, and Slovenia and Croatia suspend their declarations of independence for three months. The army leaves Slovenia, its last troops sailing from Koper on 25 October; in Croatia the fighting goes on.",
      "Подписана на Брионских островах при посредничестве тройки Европейского сообщества: перемирие в Словении, федеральная армия возвращается в казармы, Словения и Хорватия на три месяца приостанавливают свои декларации о независимости. Армия уходит из Словении – последние части отплывают из Копера 25 октября; в Хорватии бои продолжаются.",
      "Підписана на Брійонських островах за посередництва трійки Європейського співтовариства: перемир'я в Словенії, федеральна армія повертається до казарм, Словенія і Хорватія на три місяці призупиняють свої декларації про незалежність. Армія йде зі Словенії – останні частини відпливають із Копера 25 жовтня; у Хорватії бої тривають.",
    ),
  },
  {
    // https://www.peaceagreements.org/view/1300/; https://en.wikipedia.org/wiki/Transitional_Government_of_Ethiopia
    id: "transitional-charter",
    kind: "pact",
    binds: false,
    name: L("Transitional Period Charter of Ethiopia", "Хартия переходного периода Эфиопии", "Хартія перехідного періоду Ефіопії"),
    members: ["ethiopia", "eritrea"],
    since: "1991-07-22",
    terms: L(
      "Adopted at the July conference in Addis Ababa by the EPRDF, the EPLF and the OLF: a transitional government under the EPRDF, and every nation's right to self-determination up to independence. Eritrea, held by the EPLF, is to vote on its future.",
      "Принята на июльской конференции в Аддис-Абебе РДФЭН, НФОЭ и ФОО: переходное правительство во главе с РДФЭН и право каждого народа на самоопределение вплоть до независимости. Эритрея, которую удерживает НФОЭ, должна проголосовать о своём будущем.",
      "Ухвалена на липневій конференції в Аддис-Абебі РДФЕН, НФВЕ і ФВО: перехідний уряд на чолі з РДФЕН і право кожного народу на самовизначення аж до незалежності. Еритрея, яку утримує НФВЕ, має проголосувати про своє майбутнє.",
    ),
  },
];
