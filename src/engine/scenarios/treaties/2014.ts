import type { AllianceSeed, Localized } from "../../types";
import { AFRICA_MODERN, anzus, ARAB_LEAGUE, arabLeague, asean, brics, budapest, chinaDprk, cis, coe, COE_MODERN, g20, G7, gcc, guam, inf, L, mercosur, montreuxModern, NONE, opec, osce, russiaChina, sco, un, usJapan, usKorea } from "./shared";

// ---- 16 January 2014

export const TERMS_2014: Record<string, Localized> = {
  un,
  nato: L(
    "Article 5: an armed attack on one member in Europe or North America is an attack on all. Since Bucharest (2008) Ukraine and Georgia are promised membership, with no date; Ukraine has been a non-bloc state by law since 2010.",
    "Статья 5: вооружённое нападение на одного члена в Европе или Северной Америке – нападение на всех. С Бухареста (2008) Украине и Грузии обещано членство без срока; Украина по закону внеблоковая с 2010 года.",
    "Стаття 5: збройний напад на одного члена в Європі чи Північній Америці – напад на всіх. Від Бухареста (2008) Україні й Грузії обіцяно членство без строку; Україна за законом позаблокова з 2010 року.",
  ),
  eu: L(
    "A single market and customs union; sanctions need all 28. The association agreement with Ukraine, ready to sign, was turned down by Yanukovych in Vilnius in November 2013 – the spark of the Maidan.",
    "Единый рынок и таможенный союз; санкции – единогласно всеми 28. Готовое соглашение об ассоциации Янукович отверг в Вильнюсе в ноябре 2013 года – это и зажгло Майдан.",
    "Єдиний ринок і митний союз; санкції – одностайно всіма 28. Готову угоду про асоціацію Янукович відкинув у Вільнюсі в листопаді 2013 року – це й запалило Майдан.",
  ),
  csto: L(
    "Article 4: aggression against one member is aggression against all. A collective rapid reaction force under Russian command, never yet used.",
    "Статья 4: агрессия против одного члена – агрессия против всех. Коллективные силы быстрого реагирования под российским командованием ещё ни разу не применялись.",
    "Стаття 4: агресія проти одного члена – агресія проти всіх. Колективні сили швидкого реагування під російським командуванням ще жодного разу не застосовувалися.",
  ),
  "union-state": L(
    "A common economic space and a joint defence doctrine; Russia keeps an early-warning radar and a naval communications station in Belarus.",
    "Общее экономическое пространство и единая оборонная доктрина; в Беларуси у России – радиолокационная станция предупреждения о ракетном нападении и узел связи флота.",
    "Спільний економічний простір і єдина оборонна доктрина; у Білорусі Росія має радіолокаційну станцію попередження про ракетний напад і вузол зв'язку флоту.",
  ),
  "customs-union": L(
    "One external tariff and no customs posts between Russia, Belarus and Kazakhstan. Moscow presses Kyiv to join it instead of signing with the EU.",
    "Общий внешний тариф и никакой таможни между Россией, Беларусью и Казахстаном. Москва добивается, чтобы Киев вступил в него вместо соглашения с ЕС.",
    "Спільний зовнішній тариф і жодної митниці між Росією, Білоруссю та Казахстаном. Москва домагається, щоб Київ вступив до нього замість угоди з ЄС.",
  ),
};

export const TREATIES_2014: AllianceSeed[] = [
  osce(
    L(
      "The Helsinki Final Act (1975): borders are inviolable and change only by peaceful agreement. Decisions need the consensus of all 57; Ukraine holds the chairmanship in 2013 and Switzerland in 2014.",
      "Хельсинкский заключительный акт (1975): границы нерушимы и меняются только мирным соглашением. Решения – консенсусом всех 57; в 2013 году председательствовала Украина, в 2014-м – Швейцария.",
      "Гельсінський заключний акт (1975): кордони непорушні й змінюються лише мирною угодою. Рішення – консенсусом усіх 57; 2013 року головувала Україна, 2014-го – Швейцарія.",
    ),
  ),
  coe(
    COE_MODERN,
    L(
      "The European Convention on Human Rights: the Strasbourg court's judgements bind every member, and the death penalty is banned. It has condemned the jailing of Yulia Tymoshenko.",
      "Европейская конвенция о защите прав человека: решения Страсбургского суда обязательны для всех членов, смертная казнь запрещена. Суд осудил заключение Юлии Тимошенко.",
      "Європейська конвенція з прав людини: рішення Страсбурзького суду обов'язкові для всіх членів, смертна кара заборонена. Суд засудив ув'язнення Юлії Тимошенко.",
    ),
  ),
  cis(
    ["russia", "belarus", "ukraine", "armenia", "azerbaijan", "kazakhstan", "kyrgyzstan", "moldova", "tajikistan", "uzbekistan"],
    L(
      "Founded at Belovezha as the Soviet Union ended: a free-trade zone and coordination without binding defence. Ukraine takes part but never ratified the charter; Georgia left in 2009.",
      "Создано в Беловежье на обломках СССР: зона свободной торговли и координация без обязательств обороны. Украина участвует, но устав так и не ратифицировала; Грузия вышла в 2009 году.",
      "Створена в Біловежжі на уламках СРСР: зона вільної торгівлі й координація без оборонних зобов'язань. Україна бере участь, але статут так і не ратифікувала; Грузія вийшла 2009 року.",
    ),
  ),
  sco(
    ["china", "russia", "kazakhstan", "kyrgyzstan", "tajikistan", "uzbekistan"],
    L(
      "Security cooperation against terrorism, separatism and extremism, and joint exercises – but no duty of mutual defence. India and Pakistan are observers.",
      "Сотрудничество в безопасности против терроризма, сепаратизма и экстремизма, совместные учения – но без обязательства взаимной обороны. Индия и Пакистан – наблюдатели.",
      "Співпраця в безпеці проти тероризму, сепаратизму й екстремізму, спільні навчання – але без зобов'язання взаємної оборони. Індія та Пакистан – спостерігачі.",
    ),
  ),
  brics,
  {
    id: "g8",
    kind: "organization",
    name: L("G8", "Большая восьмёрка", "Велика вісімка"),
    members: [...G7, "russia"],
    since: "1997-06-20",
    terms: L(
      "The largest Western economies and Russia, with the EU at the table. Russia chairs it in 2014, with the summit in Sochi in June.",
      "Крупнейшие западные экономики и Россия, за столом также ЕС. В 2014 году председательствует Россия, саммит – в Сочи в июне.",
      "Найбільші західні економіки та Росія, за столом також ЄС. 2014 року головує Росія, саміт – у Сочі в червні.",
    ),
  },
  g20(
    L(
      "A forum of the largest economies and the EU – about 85% of world output. Australia holds the presidency in 2014, with the summit in Brisbane in November.",
      "Форум крупнейших экономик и ЕС – около 85% мирового производства. В 2014 году председательствует Австралия, саммит – в Брисбене в ноябре.",
      "Форум найбільших економік і ЄС – близько 85% світового виробництва. 2014 року головує Австралія, саміт – у Брисбені в листопаді.",
    ),
  ),
  opec(
    ["algeria", "angola", "ecuador", "iran", "iraq", "kuwait", "libya", "nigeria", "qatar", "saudi-arabia", "united-arab-emirates", "venezuela"],
    L(
      "Oil exporters set output quotas; with oil at about 110 dollars a barrel, Saudi Arabia holds the swing capacity.",
      "Экспортёры нефти устанавливают квоты добычи; при нефти около 110 долларов за баррель резервные мощности – у Саудовской Аравии.",
      "Експортери нафти встановлюють квоти видобутку; за нафти близько 110 доларів за барель резервні потужності – у Саудівської Аравії.",
    ),
  ),
  budapest,
  {
    id: "kharkiv-pact",
    kind: "pact",
    name: L("Kharkiv Pact", "Харьковские соглашения", "Харківські угоди"),
    members: ["russia", "ukraine"],
    since: "2010-04-21",
    until: "2042-05-28",
    terms: L(
      "Russia's Black Sea Fleet keeps its bases in Sevastopol and Crimea until 2042 – up to 25,000 personnel under the agreements of 1997; in return Ukraine pays 100 dollars less per thousand cubic metres of Russian gas.",
      "Черноморский флот России сохраняет базы в Севастополе и Крыму до 2042 года – по соглашениям 1997 года до 25 тысяч военнослужащих; взамен Украина платит за российский газ на 100 долларов меньше за тысячу кубометров.",
      "Чорноморський флот Росії зберігає бази в Севастополі та Криму до 2042 року – за угодами 1997 року до 25 тисяч військовослужбовців; натомість Україна платить за російський газ на 100 доларів менше за тисячу кубометрів.",
    ),
  },
  {
    id: "big-treaty",
    kind: "pact",
    name: L("Ukraine–Russia Friendship Treaty", "Большой договор Украины и России", "Великий договір України та Росії"),
    members: ["ukraine", "russia"],
    since: "1997-05-31",
    terms: L(
      "The Big Treaty: each respects the other's territorial integrity and the inviolability of their borders; renewed every ten years unless one side withdraws.",
      "«Большой договор»: стороны уважают территориальную целостность друг друга и нерушимость границ; продлевается каждые десять лет, если ни одна сторона не выйдет.",
      "«Великий договір»: сторони поважають територіальну цілісність одна одної й непорушність кордонів; продовжується кожні десять років, якщо жодна сторона не вийде.",
    ),
  },
  {
    id: "moscow-deal-2013",
    kind: "trade",
    name: L("Moscow deal of 17 December 2013", "Московские договорённости 17 декабря 2013 года", "Московські домовленості 17 грудня 2013 року"),
    members: ["russia", "ukraine"],
    since: "2013-12-17",
    terms: L(
      "After Yanukovych turned down the EU: Russia buys 15 billion dollars of Ukrainian bonds – the first 3 billion paid in December – and cuts the gas price from about 400 to 268.5 dollars per thousand cubic metres, reviewed every quarter.",
      "После отказа Януковича от соглашения с ЕС: Россия покупает украинские облигации на 15 миллиардов долларов – первые 3 миллиарда выплачены в декабре – и снижает цену газа примерно с 400 до 268,5 доллара за тысячу кубометров с пересмотром каждый квартал.",
      "Після відмови Януковича від угоди з ЄС: Росія купує українські облігації на 15 мільярдів доларів – перші 3 мільярди виплачено в грудні – і знижує ціну газу приблизно з 400 до 268,5 долара за тисячу кубометрів із переглядом щокварталу.",
    ),
  },
  {
    id: "new-start",
    kind: "pact",
    name: L("New START", "Договор СНВ-III", "Договір СНО-III"),
    members: ["usa", "russia"],
    since: "2011-02-05",
    until: "2021-02-05",
    terms: L(
      "Each side keeps at most 1,550 deployed strategic warheads and 700 deployed missiles and bombers, with inspections on the ground.",
      "У каждой стороны – не более 1550 развёрнутых стратегических боезарядов и 700 развёрнутых ракет и бомбардировщиков, с инспекциями на местах.",
      "У кожної сторони – не більше 1550 розгорнутих стратегічних боєзарядів і 700 розгорнутих ракет і бомбардувальників, з інспекціями на місцях.",
    ),
  },
  inf(
    ["usa", "russia"],
    L(
      "Bans ground-launched missiles with a range of 500 to 5,500 km. The US suspects Russia of testing a banned cruise missile.",
      "Запрещает ракеты наземного базирования дальностью от 500 до 5500 км. США подозревают Россию в испытаниях запрещённой крылатой ракеты.",
      "Забороняє ракети наземного базування дальністю від 500 до 5500 км. США підозрюють Росію у випробуваннях забороненої крилатої ракети.",
    ),
  ),
  montreuxModern,
  usJapan("50,000"),
  usKorea("28,500"),
  chinaDprk,
  // Signed in Moscow on 17 September 2008 (ru.wikipedia, "Грузино-абхазский конфликт") and ratified by Russia: each bound
  // to aid the other if attacked, the border guarded together, for ten years renewed of themselves (en.wikipedia,
  // "International recognition of Abkhazia and South Ossetia"). Abkhazia's patron fights at its side by this treaty
  // alone (scenarios/unrecognised.ts); South Ossetia's twin waits for the map's cut.
  {
    id: "russia-abkhazia",
    name: L(
      "Russian–Abkhaz Treaty of Friendship, Cooperation and Mutual Assistance",
      "Договор о дружбе, сотрудничестве и взаимной помощи между Россией и Абхазией",
      "Договір про дружбу, співробітництво і взаємну допомогу між Росією та Абхазією",
    ),
    members: ["russia", "abkhazia"],
    since: "2008-09-17",
    terms: L(
      "Each comes to the other's aid if it is attacked, and they guard Abkhazia's border together – for ten years, renewed of themselves. Georgia holds Abkhazia to be its land under occupation.",
      "Каждая сторона приходит на помощь другой, если на неё нападут, и границу Абхазии охраняют вместе – на десять лет с автоматическим продлением. Грузия считает Абхазию своей оккупированной землёй.",
      "Кожна сторона приходить на допомогу іншій, якщо на неї нападуть, і кордон Абхазії охороняють разом – на десять років з автоматичним продовженням. Грузія вважає Абхазію своєю окупованою землею.",
    ),
  },
  anzus,
  russiaChina(NONE),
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
      "The Gulf monarchies, Bahrain too: a customs union and the joint Peninsula Shield Force, which went into Bahrain in 2011.",
      "Монархии Залива, а также Бахрейн: таможенный союз и совместные силы «Щит полуострова», в 2011 году вошедшие в Бахрейн.",
      "Монархії Затоки, а також Бахрейн: митний союз і спільні сили «Щит півострова», що 2011 року ввійшли до Бахрейну.",
    ),
  ),
  {
    id: "african-union",
    kind: "organization",
    name: L("African Union", "Африканский союз", "Африканський союз"),
    members: AFRICA_MODERN,
    since: "2002-07-09",
    terms: L(
      "Every African state but Morocco; a member is suspended after a coup – Egypt, the Central African Republic and Guinea-Bissau are in early 2014. Its Peace and Security Council may send troops.",
      "Все государства Африки, кроме Марокко; после переворота членство приостанавливают – в начале 2014 года приостановлены Египет, ЦАР и Гвинея-Бисау. Совет мира и безопасности может направлять войска.",
      "Усі держави Африки, крім Марокко; після перевороту членство призупиняють – на початку 2014 року призупинено Єгипет, ЦАР і Гвінею-Бісау. Рада миру та безпеки може направляти війська.",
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
    ["argentina", "brazil", "paraguay", "uruguay", "venezuela"],
    L(
      "A customs union of South America's southern cone with a common external tariff; Venezuela joined in 2012.",
      "Таможенный союз юга Южной Америки с общим внешним тарифом; Венесуэла вступила в 2012 году.",
      "Митний союз півдня Південної Америки зі спільним зовнішнім тарифом; Венесуела вступила 2012 року.",
    ),
  ),
  {
    id: "nafta",
    kind: "trade",
    name: L("NAFTA", "НАФТА", "НАФТА"),
    members: ["usa", "canada", "mexico"],
    since: "1994-01-01",
    terms: L(
      "Twenty years of free trade across North America; Mexico's car industry grew on it.",
      "Двадцать лет свободной торговли в Северной Америке; на ней выросла автомобильная промышленность Мексики.",
      "Двадцять років вільної торгівлі в Північній Америці; на ній виросла автомобільна промисловість Мексики.",
    ),
  },
  {
    id: "us-afghanistan-partnership",
    kind: "pact",
    binds: false,
    name: L("Enduring Strategic Partnership Agreement", "Соглашение о прочном стратегическом партнёрстве", "Угода про міцне стратегічне партнерство"),
    members: ["usa", "afghanistan"],
    since: "2012-05-02",
    terms: L(
      "The framework of the relationship after the drawdown, for at least ten years: American aid and advice on governance and development, institution building, regional cooperation and security. No permanent American bases, the Afghan foreign minister told parliament; the Bilateral Security Agreement that would let American troops stay after 2014 is still unsigned.",
      "Рамка отношений после вывода войск, не менее чем на десять лет: американская помощь и советы по управлению и развитию, строительство институтов, региональное сотрудничество и безопасность. Постоянных американских баз не будет, сказал парламенту министр иностранных дел Афганистана; двустороннее соглашение о безопасности, которое позволило бы американским войскам остаться после 2014 года, всё ещё не подписано.",
      "Рамка стосунків після виведення військ, щонайменше на десять років: американська допомога й поради щодо управління та розвитку, розбудова інституцій, регіональна співпраця й безпека. Постійних американських баз не буде, сказав парламентові міністр закордонних справ Афганістану; двосторонню угоду про безпеку, яка дозволила б американським військам лишитися після 2014 року, досі не підписано.",
    ),
  },
];
