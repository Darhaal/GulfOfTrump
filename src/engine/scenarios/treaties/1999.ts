import type { AllianceSeed, Localized } from "../../types";
import { AFRICA_MODERN, anzus, ARAB_LEAGUE, arabLeague, asean, budapest, chinaDprk, cis, coe, guam, L, mercosur, montreuxModern, opec, usJapan, usKorea } from "./shared";

// ---- 24 March 1999

const NATO_1999 = [
  "usa", "uk", "france", "germany", "italy", "canada", "netherlands", "belgium", "luxembourg", "denmark", "norway", "iceland", "portugal",
  "spain", "greece", "turkey", "poland", "czechia", "hungary",
];

export const TERMS_1999: Record<string, Localized> = {
  un: L(
    "The Charter of 1945: force only in self-defence or with the Security Council's leave. NATO strikes Yugoslavia without it, because Russia and China would veto; Yugoslavia's seat is suspended in a dispute over the old federation's succession.",
    "Устав 1945 года: сила – только для самообороны или с санкции Совета Безопасности. НАТО бьёт по Югославии без неё, потому что Россия и Китай наложили бы вето; место Югославии заморожено в споре о правопреемстве старой федерации.",
    "Статут 1945 року: сила – лише для самооборони або з дозволу Ради Безпеки. НАТО б'є по Югославії без нього, бо Росія й Китай наклали б вето; місце Югославії заморожене в суперечці про правонаступництво старої федерації.",
  ),
  nato: L(
    "Article 5: an attack on one member is an attack on all – but Allied Force is a war of choice, not of defence, waged by consensus of nineteen. Poland, the Czech Republic and Hungary joined on 12 March 1999; a new Strategic Concept is due at the Washington summit in April.",
    "Статья 5: нападение на одного члена – нападение на всех, но «Союзническая сила» – война по выбору, а не оборона, и ведётся консенсусом девятнадцати. Польша, Чехия и Венгрия вступили 12 марта 1999 года; новая стратегическая концепция ожидается на саммите в Вашингтоне в апреле.",
    "Стаття 5: напад на одного члена – напад на всіх, але «Союзницька сила» – війна за вибором, а не оборона, і ведеться консенсусом дев'ятнадцяти. Польща, Чехія та Угорщина вступили 12 березня 1999 року; нова стратегічна концепція очікується на саміті у Вашингтоні у квітні.",
  ),
  eu: L(
    "A single market of fifteen; eleven of them share the euro since January 1999. Its Commission resigned on 16 March over a corruption report; a common foreign and security policy is still mostly words.",
    "Единый рынок пятнадцати стран; одиннадцать из них с января 1999 года пользуются евро. Комиссия ушла в отставку 16 марта из-за доклада о коррупции; общая внешняя политика и политика безопасности пока в основном на словах.",
    "Єдиний ринок п'ятнадцяти країн; одинадцять із них із січня 1999 року користуються євро. Комісія пішла у відставку 16 березня через доповідь про корупцію; спільна зовнішня політика й політика безпеки поки здебільшого на словах.",
  ),
};

export const TREATIES_1999: AllianceSeed[] = [
  {
    id: "dayton",
    kind: "pact",
    name: L("Dayton Agreement", "Дейтонские соглашения", "Дейтонські угоди"),
    members: ["bosnia-and-herzegovina", "croatia", "yugoslavia", "usa", "uk", "france", "germany", "russia"],
    since: "1995-12-14",
    terms: L(
      "Ended the Bosnian war: one state of two entities, the Federation and Republika Srpska, under an international High Representative; NATO's SFOR (about 30,000 troops, Russians among them) keeps the peace.",
      "Закончили войну в Боснии: одно государство из двух образований – Федерации и Республики Сербской – под надзором международного Высокого представителя; мир поддерживают СФОР НАТО (около 30 тысяч военных, в том числе российские).",
      "Завершили війну в Боснії: одна держава з двох утворень – Федерації та Республіки Сербської – під наглядом міжнародного Високого представника; мир підтримують СФОР НАТО (близько 30 тисяч військових, серед них російські).",
    ),
  },
  {
    id: "osce",
    kind: "organization",
    name: L("OSCE", "ОБСЕ", "ОБСЄ"),
    members: [
      "albania", "andorra", "armenia", "austria", "azerbaijan", "belarus", "belgium", "bosnia-and-herzegovina", "bulgaria", "canada", "croatia",
      "cyprus", "czechia", "denmark", "estonia", "finland", "france", "georgia", "germany", "greece", "hungary", "iceland", "ireland", "italy",
      "kazakhstan", "kyrgyzstan", "latvia", "liechtenstein", "lithuania", "luxembourg", "malta", "moldova", "macedonia", "netherlands", "norway",
      "poland", "portugal", "romania", "russia", "slovakia", "slovenia", "spain", "sweden", "switzerland", "tajikistan", "turkey", "turkmenistan",
      "ukraine", "uk", "usa", "uzbekistan",
    ],
    since: "1975-08-01",
    terms: L(
      "Helsinki's principles: borders inviolable, human rights everyone's business. Its Kosovo Verification Mission, sent under the October 1998 deal with Milošević, withdrew on 20 March; Yugoslavia is suspended.",
      "Принципы Хельсинки: границы нерушимы, права человека – общее дело. Её Контрольная миссия в Косове, направленная по договорённости с Милошевичем в октябре 1998 года, ушла 20 марта; Югославия отстранена.",
      "Принципи Гельсінкі: кордони непорушні, права людини – спільна справа. Її Контрольна місія в Косові, направлена за домовленістю з Мілошевичем у жовтні 1998 року, пішла 20 березня; Югославію відсторонено.",
    ),
  },
  coe(
    [
      "albania", "andorra", "austria", "belgium", "bulgaria", "croatia", "cyprus", "czechia", "denmark", "estonia", "finland", "france",
      "germany", "greece", "hungary", "iceland", "ireland", "italy", "latvia", "liechtenstein", "lithuania", "luxembourg", "malta", "moldova",
      "netherlands", "norway", "poland", "portugal", "romania", "russia", "slovakia", "slovenia", "spain", "sweden", "switzerland", "macedonia",
      "turkey", "ukraine", "uk",
    ],
    L(
      "The European Convention on Human Rights, binding since 1998 on Russia too; Georgia joins in April.",
      "Европейская конвенция о защите прав человека, обязательная с 1998 года и для России; Грузия вступает в апреле.",
      "Європейська конвенція з прав людини, обов'язкова з 1998 року й для Росії; Грузія вступає у квітні.",
    ),
  ),
  {
    id: "weu",
    name: L("Western European Union", "Западноевропейский союз", "Західноєвропейський союз"),
    members: ["belgium", "france", "germany", "greece", "italy", "luxembourg", "netherlands", "portugal", "spain", "uk"],
    since: "1954-10-23",
    terms: L(
      "Automatic military aid to a member attacked in Europe; in practice the EU's would-be defence arm, leaning on NATO.",
      "Автоматическая военная помощь члену, подвергшемуся нападению в Европе; на деле будущая оборонная рука ЕС, опирающаяся на НАТО.",
      "Автоматична військова допомога члену, на якого напали в Європі; на ділі майбутня оборонна рука ЄС, що спирається на НАТО.",
    ),
  },
  {
    id: "euro",
    kind: "trade",
    name: L("Euro area", "Еврозона", "Єврозона"),
    members: ["france", "germany", "italy", "spain", "netherlands", "belgium", "austria", "portugal", "finland", "ireland", "luxembourg"],
    since: "1999-01-01",
    terms: L(
      "One currency since 1 January 1999 (notes and coins in 2002), run by the European Central Bank in Frankfurt; deficits capped at 3 % of GDP by the Stability Pact.",
      "Единая валюта с 1 января 1999 года (банкноты и монеты – в 2002-м), которой управляет Европейский центральный банк во Франкфурте; дефицит ограничен 3 % ВВП Пактом стабильности.",
      "Єдина валюта з 1 січня 1999 року (банкноти й монети – у 2002-му), якою керує Європейський центральний банк у Франкфурті; дефіцит обмежено 3 % ВВП Пактом стабільності.",
    ),
  },
  cis(
    ["russia", "ukraine", "belarus", "moldova", "armenia", "azerbaijan", "georgia", "kazakhstan", "kyrgyzstan", "tajikistan", "turkmenistan", "uzbekistan"],
    L(
      "Twelve former Soviet republics; a free-trade area mostly on paper. Ukraine, Georgia, Azerbaijan and Moldova keep their distance in GUAM.",
      "Двенадцать бывших советских республик; зона свободной торговли в основном на бумаге. Украина, Грузия, Азербайджан и Молдова держатся особняком в ГУАМ.",
      "Дванадцять колишніх радянських республік; зона вільної торгівлі здебільшого на папері. Україна, Грузія, Азербайджан і Молдова тримаються осторонь у ГУАМ.",
    ),
  ),
  {
    id: "cst",
    name: L("CIS Collective Security Treaty", "Договор о коллективной безопасности СНГ", "Договір про колективну безпеку СНД"),
    members: ["russia", "armenia", "belarus", "kazakhstan", "kyrgyzstan", "tajikistan", "azerbaijan", "georgia", "uzbekistan"],
    since: "1992-05-15",
    terms: L(
      "Aggression against one member is aggression against all. Its five-year term ends in April 1999, and Azerbaijan, Georgia and Uzbekistan will not renew it.",
      "Агрессия против одного участника – агрессия против всех. Его пятилетний срок истекает в апреле 1999 года, и Азербайджан, Грузия и Узбекистан продлевать его не будут.",
      "Агресія проти одного учасника – агресія проти всіх. Його п'ятирічний строк спливає у квітні 1999 року, і Азербайджан, Грузія та Узбекистан продовжувати його не будуть.",
    ),
  },
  {
    id: "union-russia-belarus",
    kind: "pact",
    name: L("Union of Russia and Belarus", "Союз Беларуси и России", "Союз Білорусі та Росії"),
    members: ["russia", "belarus"],
    since: "1997-04-02",
    terms: L(
      "A union with common bodies and a goal of one currency; a treaty on a union state is being negotiated, and Lukashenko eyes the top job.",
      "Союз с общими органами и целью единой валюты; идут переговоры о договоре о союзном государстве, Лукашенко присматривается к главной должности.",
      "Союз зі спільними органами й метою єдиної валюти; тривають переговори про договір про союзну державу, Лукашенко придивляється до головної посади.",
    ),
  },
  guam,
  budapest,
  {
    id: "russia-ukraine",
    kind: "pact",
    name: L("Russia–Ukraine Friendship Treaty", "Договор о дружбе между Россией и Украиной", "Договір про дружбу між Росією та Україною"),
    members: ["russia", "ukraine"],
    since: "1997-05-31",
    terms: L(
      "Each respects the other's borders; the Black Sea Fleet is divided and Russia leases its share of Sevastopol for twenty years.",
      "Стороны уважают границы друг друга; Черноморский флот разделён, Россия арендует свою часть Севастополя на двадцать лет.",
      "Сторони поважають кордони одна одної; Чорноморський флот поділено, Росія орендує свою частину Севастополя на двадцять років.",
    ),
  },
  {
    id: "start-1",
    kind: "pact",
    name: L("START I", "Договор СНВ-I", "Договір СНО-I"),
    members: ["usa", "russia", "ukraine", "belarus", "kazakhstan"],
    since: "1994-12-05",
    terms: L(
      "6,000 strategic warheads each by December 2001; Ukraine, Belarus and Kazakhstan have handed theirs to Russia. START II, signed in 1993, waits in the Duma, which shelved it again over the bombing.",
      "По 6000 стратегических боезарядов к декабрю 2001 года; Украина, Белоруссия и Казахстан передали свои России. СНВ-II, подписанный в 1993 году, лежит в Думе, которая снова отложила его из-за бомбардировок.",
      "По 6000 стратегічних боєзарядів до грудня 2001 року; Україна, Білорусь і Казахстан передали свої Росії. СНО-II, підписаний 1993 року, лежить у Думі, яка знову відклала його через бомбардування.",
    ),
  },
  {
    id: "cfe",
    kind: "pact",
    name: L("CFE Treaty", "Договор об обычных вооружённых силах в Европе", "Договір про звичайні збройні сили в Європі"),
    members: [...NATO_1999, "russia", "ukraine", "belarus", "moldova", "georgia", "armenia", "azerbaijan", "kazakhstan", "slovakia", "romania", "bulgaria"],
    since: "1990-11-19",
    terms: L(
      "Ceilings on tanks, armour, guns and aircraft from the Atlantic to the Urals, with inspections; an adapted treaty for national rather than bloc limits is being negotiated.",
      "Потолки на танки, бронемашины, артиллерию и авиацию от Атлантики до Урала, с инспекциями; идут переговоры об адаптированном договоре с национальными, а не блоковыми лимитами.",
      "Стелі на танки, бронемашини, артилерію та авіацію від Атлантики до Уралу, з інспекціями; тривають переговори про адаптований договір із національними, а не блоковими лімітами.",
    ),
  },
  usJapan("47,000"),
  usKorea("37,000"),
  chinaDprk,
  anzus,
  {
    id: "shanghai-five",
    kind: "pact",
    name: L("Shanghai Five", "Шанхайская пятёрка", "Шанхайська п'ятірка"),
    members: ["china", "russia", "kazakhstan", "kyrgyzstan", "tajikistan"],
    since: "1996-04-26",
    terms: L(
      "Confidence-building on the old Sino-Soviet border: troops pulled back and limited, manoeuvres announced in advance.",
      "Меры доверия на бывшей советско-китайской границе: войска отведены и ограничены, о манёврах уведомляют заранее.",
      "Заходи довіри на колишньому радянсько-китайському кордоні: війська відведено й обмежено, про маневри повідомляють заздалегідь.",
    ),
  },
  {
    id: "g8",
    kind: "organization",
    name: L("G8", "Большая восьмёрка", "Велика вісімка"),
    members: ["usa", "japan", "germany", "france", "uk", "italy", "canada", "russia"],
    since: "1997-06-20",
    terms: L(
      "The rich democracies' club, with Russia admitted to its political talks; its foreign ministers may yet be where a Kosovo peace is drafted.",
      "Клуб богатых демократий, куда допущена и Россия; возможно, именно его министры иностранных дел и напишут мир для Косова.",
      "Клуб багатих демократій, куди допущено й Росію; можливо, саме його міністри закордонних справ і напишуть мир для Косова.",
    ),
  },
  {
    id: "nafta",
    kind: "trade",
    name: L("NAFTA", "НАФТА", "НАФТА"),
    members: ["usa", "canada", "mexico"],
    since: "1994-01-01",
    terms: L(
      "Free trade in North America; tariffs among the three are being phased out over fifteen years.",
      "Свободная торговля в Северной Америке; пошлины между тремя странами отменяются в течение пятнадцати лет.",
      "Вільна торгівля в Північній Америці; мита між трьома країнами скасовуються протягом п'ятнадцяти років.",
    ),
  },
  arabLeague(
    ARAB_LEAGUE,
    L(
      "Twenty-two members; it condemns the strikes on Iraq and worries about Kosovo's Muslims at once.",
      "Двадцать два члена; осуждает удары по Ираку и одновременно тревожится за мусульман Косова.",
      "Двадцять два члени; засуджує удари по Іраку й водночас турбується за мусульман Косова.",
    ),
  ),
  {
    id: "gcc",
    kind: "organization",
    name: L("Gulf Cooperation Council", "Совет сотрудничества арабских государств Персидского залива", "Рада співробітництва арабських держав Перської затоки"),
    members: ["saudi-arabia", "kuwait", "bahrain", "qatar", "united-arab-emirates", "oman"],
    since: "1981-05-25",
    terms: L(
      "The six Gulf monarchies, sheltered by American forces since the Gulf War.",
      "Шесть монархий Залива под защитой американских войск со времён войны в Заливе.",
      "Шість монархій Затоки під захистом американських військ із часів війни в Затоці.",
    ),
  },
  {
    id: "oau",
    kind: "organization",
    name: L("Organisation of African Unity", "Организация африканского единства", "Організація африканської єдності"),
    members: [...AFRICA_MODERN.filter((m) => m !== "south-sudan" && m !== "eswatini"), "swaziland"],
    since: "1963-05-25",
    terms: L(
      "The colonial borders are untouchable; it mediates in the Congo war and between Eritrea and Ethiopia, with little to show.",
      "Колониальные границы неприкосновенны; посредничает в войне в Конго и между Эритреей и Эфиопией без особых успехов.",
      "Колоніальні кордони недоторканні; посередничає у війні в Конго та між Еритреєю й Ефіопією без особливих успіхів.",
    ),
  },
  asean(
    ["brunei", "indonesia", "malaysia", "philippines", "singapore", "thailand", "vietnam", "laos", "myanmar"],
    L(
      "Nine states after the Asian crisis of 1997; Cambodia joins in April.",
      "Девять государств после азиатского кризиса 1997 года; в апреле вступает Камбоджа.",
      "Дев'ять держав після азійської кризи 1997 року; у квітні вступає Камбоджа.",
    ),
  ),
  mercosur(
    ["argentina", "brazil", "paraguay", "uruguay"],
    L(
      "A customs union shaken by Brazil's devaluation in January 1999.",
      "Таможенный союз, потрясённый девальвацией в Бразилии в январе 1999 года.",
      "Митний союз, вражений девальвацією в Бразилії в січні 1999 року.",
    ),
  ),
  opec(
    ["algeria", "indonesia", "iran", "iraq", "kuwait", "libya", "nigeria", "qatar", "saudi-arabia", "united-arab-emirates", "venezuela"],
    L(
      "Oil fell to $10 a barrel in December 1998; on 23 March 1999 the members agreed to cut output by 1.7 million barrels a day.",
      "В декабре 1998 года нефть упала до 10 долларов за баррель; 23 марта 1999 года члены договорились сократить добычу на 1,7 миллиона баррелей в сутки.",
      "У грудні 1998 року нафта впала до 10 доларів за барель; 23 березня 1999 року члени домовилися скоротити видобуток на 1,7 мільйона барелів на добу.",
    ),
  ),
  montreuxModern,
];
