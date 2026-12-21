import type { AllianceSeed, Localized } from "../../types";
import { AFRICA_MODERN, anzus, ARAB_LEAGUE, arabLeague, asean, brics, budapest, chinaDprk, cis, coe, COE_MODERN, g20, G7, gcc, guam, L, mercosur, montreuxModern, opec, osce, russiaChina, sco, un, usJapan, usKorea } from "./shared";

// ---- 24 February 2022

export const TERMS_2022: Record<string, Localized> = {
  un,
  nato: L(
    "Article 5: an armed attack on one member in Europe or North America is an attack on all. Since Bucharest (2008) Ukraine and Georgia are promised membership, with no date. Allied battlegroups stand in the Baltic states and Poland.",
    "Статья 5: вооружённое нападение на одного члена в Европе или Северной Америке – нападение на всех. С Бухареста (2008) Украине и Грузии обещано членство без срока. В Прибалтике и Польше стоят батальонные группы альянса.",
    "Стаття 5: збройний напад на одного члена в Європі чи Північній Америці – напад на всіх. Від Бухареста (2008) Україні й Грузії обіцяно членство без строку. У Балтії та Польщі стоять батальйонні групи альянсу.",
  ),
  eu: L(
    "A single market and customs union; sanctions need all 27. Article 42.7: members owe one under armed attack aid and assistance by all the means in their power. Ukraine has had an association agreement and free trade with the EU since 2016.",
    "Единый рынок и таможенный союз; санкции принимаются единогласно всеми 27. Статья 42.7: члены обязаны оказать подвергшемуся нападению помощь всеми доступными средствами. С 2016 года у Украины соглашение об ассоциации и зона свободной торговли с ЕС.",
    "Єдиний ринок і митний союз; санкції ухвалюють одностайно всі 27. Стаття 42.7: члени зобов'язані надати тому, хто зазнав нападу, допомогу всіма доступними засобами. З 2016 року Україна має угоду про асоціацію та зону вільної торгівлі з ЄС.",
  ),
  csto: L(
    "Article 4: aggression against one member is aggression against all. A collective rapid reaction force under Russian command; in January 2022 it went into Kazakhstan for the first time.",
    "Статья 4: агрессия против одного члена – агрессия против всех. Коллективные силы быстрого реагирования под российским командованием; в январе 2022 года они впервые вошли в Казахстан.",
    "Стаття 4: агресія проти одного члена – агресія проти всіх. Колективні сили швидкого реагування під російським командуванням; у січні 2022 року вони вперше ввійшли до Казахстану.",
  ),
  "union-state": L(
    "A common economic space, a joint defence doctrine and a regional grouping of forces. Russian troops came to Belarus for the Union Resolve exercises in February 2022 and stayed.",
    "Общее экономическое пространство, единая оборонная доктрина и региональная группировка войск. Российские войска пришли в Беларусь на учения «Союзная решимость» в феврале 2022 года и остались.",
    "Спільний економічний простір, єдина оборонна доктрина й регіональне угруповання військ. Російські війська прибули до Білорусі на навчання «Союзна рішучість» у лютому 2022 року й залишилися.",
  ),
};

export const TREATIES_2022: AllianceSeed[] = [
  osce(
    L(
      "The Helsinki Final Act (1975): borders are inviolable and change only by peaceful agreement. Its Special Monitoring Mission has watched the line in Donbas since 2014. Decisions need the consensus of all 57.",
      "Хельсинкский заключительный акт (1975): границы нерушимы и меняются только мирным соглашением. Специальная мониторинговая миссия наблюдает за линией в Донбассе с 2014 года. Решения – консенсусом всех 57.",
      "Гельсінський заключний акт (1975): кордони непорушні й змінюються лише мирною угодою. Спеціальна моніторингова місія спостерігає за лінією на Донбасі з 2014 року. Рішення – консенсусом усіх 57.",
    ),
  ),
  coe(
    COE_MODERN,
    L(
      "The European Convention on Human Rights: the Strasbourg court's judgements bind every member, and the death penalty is banned. Russia is a member the court often finds in breach.",
      "Европейская конвенция о защите прав человека: решения Страсбургского суда обязательны для всех членов, смертная казнь запрещена. Россия – член, которого суд часто признаёт нарушителем.",
      "Європейська конвенція з прав людини: рішення Страсбурзького суду обов'язкові для всіх членів, смертна кара заборонена. Росія – член, якого суд часто визнає порушником.",
    ),
  ),
  cis(
    ["russia", "belarus", "armenia", "azerbaijan", "kazakhstan", "kyrgyzstan", "moldova", "tajikistan", "uzbekistan"],
    L(
      "Founded at Belovezha as the Soviet Union ended: a free-trade zone and coordination without binding defence. Georgia left in 2009, Ukraine stopped taking part in 2018, Turkmenistan is an associate.",
      "Создано в Беловежье на обломках СССР: зона свободной торговли и координация без обязательств обороны. Грузия вышла в 2009 году, Украина прекратила участие в 2018-м, Туркменистан – ассоциированный член.",
      "Створена в Біловежжі на уламках СРСР: зона вільної торгівлі й координація без оборонних зобов'язань. Грузія вийшла 2009 року, Україна припинила участь 2018-го, Туркменистан – асоційований член.",
    ),
  ),
  {
    id: "eaeu",
    kind: "trade",
    name: L("Eurasian Economic Union", "Евразийский экономический союз", "Євразійський економічний союз"),
    members: ["russia", "belarus", "kazakhstan", "armenia", "kyrgyzstan"],
    since: "2015-01-01",
    terms: L(
      "A customs union and single market: one external tariff, free movement of goods, capital and workers. Russia makes up about four fifths of its economy.",
      "Таможенный союз и единый рынок: общий внешний тариф, свободное движение товаров, капитала и рабочей силы. Около четырёх пятых его экономики – российские.",
      "Митний союз і єдиний ринок: спільний зовнішній тариф, вільний рух товарів, капіталу й робочої сили. Близько чотирьох п'ятих його економіки – російські.",
    ),
  },
  sco(
    ["china", "russia", "kazakhstan", "kyrgyzstan", "tajikistan", "uzbekistan", "india", "pakistan"],
    L(
      "Security cooperation against terrorism, separatism and extremism, and joint exercises – but no duty of mutual defence. India and Pakistan joined in 2017.",
      "Сотрудничество в безопасности против терроризма, сепаратизма и экстремизма, совместные учения – но без обязательства взаимной обороны. Индия и Пакистан вступили в 2017 году.",
      "Співпраця в безпеці проти тероризму, сепаратизму й екстремізму, спільні навчання – але без зобов'язання взаємної оборони. Індія та Пакистан вступили 2017 року.",
    ),
  ),
  brics,
  {
    id: "g7",
    kind: "organization",
    name: L("G7", "Большая семёрка", "Велика сімка"),
    members: G7,
    since: "1975-11-15",
    terms: L(
      "The largest Western economies, with the EU at the table: they coordinate sanctions, aid and money. Russia was dropped from the G8 over Crimea in 2014.",
      "Крупнейшие западные экономики, за столом также ЕС: согласуют санкции, помощь и финансы. Россию исключили из «восьмёрки» в 2014 году из-за Крыма.",
      "Найбільші західні економіки, за столом також ЄС: узгоджують санкції, допомогу й фінанси. Росію виключили з «вісімки» 2014 року через Крим.",
    ),
  },
  g20(
    L(
      "A forum of the largest economies and the EU – about 85% of world output. Indonesia holds the presidency in 2022, with the summit on Bali in November.",
      "Форум крупнейших экономик и ЕС – около 85% мирового производства. В 2022 году председательствует Индонезия, саммит – на Бали в ноябре.",
      "Форум найбільших економік і ЄС – близько 85% світового виробництва. 2022 року головує Індонезія, саміт – на Балі в листопаді.",
    ),
  ),
  opec(
    ["algeria", "angola", "congo", "equatorial-guinea", "gabon", "iran", "iraq", "kuwait", "libya", "nigeria", "saudi-arabia", "united-arab-emirates", "venezuela"],
    L(
      "Oil exporters set output quotas. Since 2016 OPEC+ decides together with Russia, Kazakhstan, Mexico and others; Saudi Arabia and Russia lead it.",
      "Экспортёры нефти устанавливают квоты добычи. С 2016 года ОПЕК+ решает вместе с Россией, Казахстаном, Мексикой и другими; ведут её Саудовская Аравия и Россия.",
      "Експортери нафти встановлюють квоти видобутку. З 2016 року ОПЕК+ вирішує разом із Росією, Казахстаном, Мексикою та іншими; ведуть її Саудівська Аравія та Росія.",
    ),
  ),
  budapest,
  {
    id: "new-start",
    kind: "pact",
    name: L("New START", "Договор СНВ-III", "Договір СНО-III"),
    members: ["usa", "russia"],
    since: "2011-02-05",
    until: "2026-02-05",
    terms: L(
      "Each side keeps at most 1,550 deployed strategic warheads and 700 deployed missiles and bombers, with inspections on the ground. Extended in February 2021 for five years – the last arms treaty between them.",
      "У каждой стороны – не более 1550 развёрнутых стратегических боезарядов и 700 развёрнутых ракет и бомбардировщиков, с инспекциями на местах. Продлён в феврале 2021 года на пять лет – последний договор о вооружениях между ними.",
      "У кожної сторони – не більше 1550 розгорнутих стратегічних боєзарядів і 700 розгорнутих ракет і бомбардувальників, з інспекціями на місцях. Продовжений у лютому 2021 року на п'ять років – останній договір про озброєння між ними.",
    ),
  },
  montreuxModern,
  usJapan("55,000"),
  usKorea("28,500"),
  chinaDprk,
  // The Treaty on Alliance and Strategic Partnership of 24 November 2014, beside the treaty of 17 September 2008: it put
  // Abkhazia's forces under Russian command (en.wikipedia, "Russian-occupied territories in Georgia"). Abkhazia's patron
  // fights at its side by it alone (scenarios/unrecognised.ts); South Ossetia's treaty of 18 March 2015 waits for the
  // map's cut.
  {
    id: "russia-abkhazia",
    name: L(
      "Russian–Abkhaz Treaty on Alliance and Strategic Partnership",
      "Договор между Россией и Абхазией о союзничестве и стратегическом партнёрстве",
      "Договір між Росією та Абхазією про союзництво і стратегічне партнерство",
    ),
    members: ["russia", "abkhazia"],
    since: "2014-11-24",
    terms: L(
      "An alliance: Abkhazia's forces stand under Russian command, and Russia defends it, as the treaty of 2008 already bound it to. Georgia calls it creeping annexation.",
      "Союз: войска Абхазии – под российским командованием, и Россия её защищает, к чему её обязывал ещё договор 2008 года. Грузия называет это ползучей аннексией.",
      "Союз: війська Абхазії – під російським командуванням, і Росія її захищає, до чого її зобов'язував ще договір 2008 року. Грузія називає це повзучою анексією.",
    ),
  },
  anzus,
  {
    id: "aukus",
    kind: "pact",
    name: L("AUKUS", "AUKUS", "AUKUS"),
    members: ["australia", "uk", "usa"],
    since: "2021-09-15",
    terms: L(
      "A security pact: Britain and the US help Australia build nuclear-powered submarines and share missile, cyber and AI technology.",
      "Оборонное партнёрство: Великобритания и США помогают Австралии построить атомные подводные лодки и делятся ракетными, кибер- и ИИ-технологиями.",
      "Оборонне партнерство: Велика Британія та США допомагають Австралії збудувати атомні підводні човни й діляться ракетними, кібер- та ШІ-технологіями.",
    ),
  },
  {
    id: "quad",
    kind: "organization",
    name: L("Quadrilateral Security Dialogue (Quad)", "Четырёхсторонний диалог (Quad)", "Чотиристоронній діалог (Quad)"),
    members: ["usa", "japan", "india", "australia"],
    since: "2017-11-12",
    terms: L(
      "Talks and the Malabar naval exercises of four democracies wary of China; no treaty and no duty of defence.",
      "Встречи и военно-морские учения «Малабар» четырёх демократий, настороженных к Китаю; ни договора, ни обязательств обороны.",
      "Зустрічі та військово-морські навчання «Малабар» чотирьох демократій, насторожених щодо Китаю; ні договору, ні зобов'язань оборони.",
    ),
  },
  russiaChina(
    L(
      " On 4 February 2022 the two leaders declared a friendship without limits.",
      " 4 февраля 2022 года лидеры объявили о дружбе «без границ».",
      " 4 лютого 2022 року лідери оголосили про дружбу «без меж».",
    ),
  ),
  {
    id: "shusha",
    name: L("Shusha Declaration", "Шушинская декларация", "Шушинська декларація"),
    members: ["turkey", "azerbaijan"],
    since: "2021-06-15",
    terms: L(
      "An alliance: if a third state attacks either, the other gives aid, military aid included. Signed in Shusha, retaken by Azerbaijan in 2020.",
      "Союз: если третье государство нападёт на одну сторону, другая окажет помощь, в том числе военную. Подписана в Шуше, которую Азербайджан вернул в 2020 году.",
      "Союз: якщо третя держава нападе на одну сторону, інша надасть допомогу, зокрема військову. Підписана в Шуші, яку Азербайджан повернув 2020 року.",
    ),
  },
  {
    id: "lublin-triangle",
    kind: "organization",
    name: L("Lublin Triangle", "Люблинский треугольник", "Люблінський трикутник"),
    members: ["poland", "lithuania", "ukraine"],
    since: "2020-07-28",
    terms: L(
      "Poland, Lithuania and Ukraine coordinate their policy on Russia and Ukraine's way into the EU and NATO; they already share a brigade, LITPOLUKRBRIG.",
      "Польша, Литва и Украина согласуют политику в отношении России и путь Украины в ЕС и НАТО; у них уже есть общая бригада LITPOLUKRBRIG.",
      "Польща, Литва й Україна узгоджують політику щодо Росії та шлях України до ЄС і НАТО; у них уже є спільна бригада LITPOLUKRBRIG.",
    ),
  },
  guam,
  arabLeague(
    ARAB_LEAGUE,
    L(
      "Twenty-two Arab states; Syria's seat has been suspended since 2011. Decisions bind only those who vote for them.",
      "Двадцать два арабских государства; членство Сирии приостановлено с 2011 года. Решения обязательны только для голосовавших за них.",
      "Двадцять дві арабські держави; членство Сирії призупинено з 2011 року. Рішення обов'язкові лише для тих, хто за них голосував.",
    ),
  ),
  gcc(
    L(
      "The Gulf monarchies, Bahrain too: a customs union and the joint Peninsula Shield Force. The blockade of Qatar ended in January 2021.",
      "Монархии Залива, а также Бахрейн: таможенный союз и совместные силы «Щит полуострова». Блокада Катара закончилась в январе 2021 года.",
      "Монархії Затоки, а також Бахрейн: митний союз і спільні сили «Щит півострова». Блокада Катару скінчилася в січні 2021 року.",
    ),
  ),
  {
    id: "african-union",
    kind: "organization",
    name: L("African Union", "Африканский союз", "Африканський союз"),
    members: [...AFRICA_MODERN, "morocco"],
    since: "2002-07-09",
    terms: L(
      "Every African state; a member is suspended after a coup – Mali, Guinea, Sudan and Burkina Faso are in early 2022. Its Peace and Security Council may send troops.",
      "Все государства Африки; после переворота членство приостанавливают – в начале 2022 года приостановлены Мали, Гвинея, Судан и Буркина-Фасо. Совет мира и безопасности может направлять войска.",
      "Усі держави Африки; після перевороту членство призупиняють – на початку 2022 року призупинено Малі, Гвінею, Судан і Буркіна-Фасо. Рада миру та безпеки може направляти війська.",
    ),
  },
  asean(
    ["brunei", "cambodia", "indonesia", "laos", "malaysia", "myanmar", "philippines", "singapore", "thailand", "vietnam"],
    L(
      "Ten Southeast Asian states, Singapore too, decide by consensus and keep out of each other's affairs; a free-trade area since 1992.",
      "Десять государств Юго-Восточной Азии, включая Сингапур, решают консенсусом и не вмешиваются в дела друг друга; зона свободной торговли с 1992 года.",
      "Десять держав Південно-Східної Азії, зокрема Сінгапур, ухвалюють рішення консенсусом і не втручаються в справи одна одної; зона вільної торгівлі з 1992 року.",
    ),
  ),
  mercosur(
    ["argentina", "brazil", "paraguay", "uruguay"],
    L(
      "A customs union of South America's southern cone with a common external tariff; Venezuela has been suspended since 2016.",
      "Таможенный союз юга Южной Америки с общим внешним тарифом; Венесуэла приостановлена с 2016 года.",
      "Митний союз півдня Південної Америки зі спільним зовнішнім тарифом; Венесуелу призупинено з 2016 року.",
    ),
  ),
  {
    id: "usmca",
    kind: "trade",
    name: L("USMCA", "Соглашение США – Мексика – Канада", "Угода США – Мексика – Канада"),
    members: ["usa", "mexico", "canada"],
    since: "2020-07-01",
    terms: L(
      "Free trade across North America in place of NAFTA, with stricter rules of origin for cars.",
      "Свободная торговля в Северной Америке на смену НАФТА, со строгими правилами происхождения для автомобилей.",
      "Вільна торгівля в Північній Америці на зміну НАФТА, із суворими правилами походження для автомобілів.",
    ),
  },
  // The settlements of the Syrian, Yemeni and Libyan wars the movements of the date are party to or named in: pacts that bind no one (a ceasefire or a settlement, no trust it settles, no pact broken by a war).
  {
    id: "idlib-protocol",
    kind: "pact",
    binds: false,
    name: L("Moscow protocol on Idlib", "Московский протокол по Идлибу", "Московський протокол щодо Ідлібу"),
    members: ["turkey", "russia"],
    since: "2020-03-05",
    terms: L(
      "A ceasefire in Idlib, a security corridor along the M4 highway and joint Russian–Turkish patrols. Hayat Tahrir al-Sham is no party to it; the line has stood since.",
      "Прекращение огня в Идлибе, коридор безопасности вдоль трассы М4 и совместное патрулирование российских и турецких военных. «Хайят Тахрир аш-Шам» в нём не участвует; линия фронта с тех пор стоит.",
      "Припинення вогню в Ідлібі, коридор безпеки вздовж траси М4 і спільне патрулювання російських і турецьких військових. «Хайят Тахрір аш-Шам» у ньому не бере участі; лінія фронту відтоді стоїть.",
    ),
  },
  {
    id: "sochi-memorandum",
    kind: "pact",
    binds: false,
    name: L("Sochi memorandum", "Сочинский меморандум", "Сочинський меморандум"),
    members: ["turkey", "russia"],
    since: "2019-10-22",
    terms: L(
      "Signed by Putin and Erdoğan after Turkey's offensive of October 2019: the strip Turkey took from Tell Abyad to Ras al-Ayn stays with it, the SDF draw back 30 km from the border, Russian and Syrian army patrols take their place, and Russian and Turkish forces patrol the line together.",
      "Подписан Путиным и Эрдоганом после турецкого наступления октября 2019 года: занятая Турцией полоса от Телль-Абьяда до Рас-эль-Айна остаётся за ней, СДС отходят на 30 км от границы, их место занимают российские и сирийские патрули, а российские и турецкие военные вместе патрулируют линию.",
      "Підписаний Путіним та Ердоганом після турецького наступу жовтня 2019 року: смуга від Телль-Абьяда до Рас-ель-Айна, яку зайняла Туреччина, лишається за нею, СДС відходять на 30 км від кордону, їхнє місце займають російські й сирійські патрулі, а російські й турецькі військові разом патрулюють лінію.",
    ),
  },
  {
    id: "riyadh-agreement",
    kind: "pact",
    binds: false,
    name: L("Riyadh Agreement", "Эр-Риядское соглашение", "Ер-Ріядська угода"),
    members: ["yemen", "stc"],
    since: "2019-11-05",
    terms: L(
      "The government recognises the Southern Transitional Council and lets it into the cabinet; the STC pulls its forces out of Aden and gives up part of its control of security in the south. Saudi Arabia mediates; the unity government comes only in December 2020.",
      "Правительство признаёт Южный переходный совет и допускает его в кабинет; совет выводит свои силы из Адена и отказывается от части контроля над безопасностью на юге. Посредник – Саудовская Аравия; правительство единства появляется только в декабре 2020 года.",
      "Уряд визнає Південну перехідну раду й допускає її до кабінету; рада виводить свої сили з Адена й відмовляється від частини контролю над безпекою на півдні. Посередник – Саудівська Аравія; уряд єдності з'являється лише в грудні 2020 року.",
    ),
  },
  {
    id: "turkey-libya-maritime",
    kind: "pact",
    binds: false,
    name: L("Turkey–Libya maritime memorandum", "Турецко-ливийский морской меморандум", "Турецько-лівійський морський меморандум"),
    members: ["turkey", "libya"],
    since: "2019-11-27",
    terms: L(
      "A memorandum signed in Istanbul between Turkey and the Government of National Accord, the Tripoli government the Government of National Unity replaced in 2021: it delimits their maritime jurisdictions in the Mediterranean and sets an exclusive economic zone between the two coasts.",
      "Меморандум, подписанный в Стамбуле между Турцией и Правительством национального согласия – властью Триполи, которую в 2021 году сменило Правительство национального единства: он разграничивает морские зоны двух стран в Средиземном море и создаёт исключительную экономическую зону между их берегами.",
      "Меморандум, підписаний у Стамбулі між Туреччиною та Урядом національної злагоди – владою Тріполі, яку 2021 року змінив Уряд національної єдності: він розмежовує морські зони двох країн у Середземному морі й створює виключну економічну зону між їхніми берегами.",
    ),
  },
  {
    id: "stockholm-agreement",
    kind: "pact",
    binds: false,
    name: L("Stockholm Agreement", "Стокгольмское соглашение", "Стокгольмська угода"),
    members: ["yemen", "houthis"],
    since: "2018-12-13",
    terms: L(
      "A ceasefire in Hodeidah and a mutual redeployment of forces from the city and the ports of Salif and Ras Isa, with a UN mission (UNMHA) to watch it. The redeployment was never fully carried out.",
      "Прекращение огня в Ходейде и взаимный вывод сил из города и портов Салиф и Рас-Иса, за выполнением следит миссия ООН (UNMHA). Вывод войск так и не был проведён полностью.",
      "Припинення вогню в Ходейді та взаємний відвід сил із міста й портів Саліф і Рас-Іса, за виконанням стежить місія ООН (UNMHA). Відвід військ так і не був проведений повністю.",
    ),
  },
];
