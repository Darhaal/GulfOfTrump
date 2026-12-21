import type { AllianceSeed, Localized } from "../../types";
import { angloPortuguese, arabLeague, asean, chinaDprk, L, montreuxModern, opec, RIO_1950, usJapan, usKorea } from "./shared";

// ---- 6 October 1973

export const TERMS_1973: Record<string, Localized> = {
  un: L(
    "The Charter of 1945; Beijing has held China's seat and veto since 1971, and both Germanys joined on 18 September. Resolution 242 (1967) asks Israel to withdraw from territories it occupied in exchange for peace; UN observers watch the canal and the Golan.",
    "Устав 1945 года; с 1971 года место и вето Китая у Пекина, а 18 сентября в ООН вступили обе Германии. Резолюция 242 (1967) требует от Израиля уйти с оккупированных территорий в обмен на мир; наблюдатели ООН следят за каналом и Голанами.",
    "Статут 1945 року; з 1971 року місце й вето Китаю в Пекіна, а 18 вересня до ООН вступили обидві Німеччини. Резолюція 242 (1967) вимагає від Ізраїлю піти з окупованих територій в обмін на мир; спостерігачі ООН стежать за каналом і Голанами.",
  ),
  nato: L(
    "Article 5: an attack on one member in Europe or North America is an attack on all; flexible response since 1967. France left the integrated command in 1966; Greece is a junta, and Turkey and Greece quarrel over Cyprus.",
    "Статья 5: нападение на одного члена в Европе или Северной Америке – нападение на всех; с 1967 года – «гибкое реагирование». Франция вышла из военной организации в 1966 году; в Греции хунта, а Турция и Греция ссорятся из-за Кипра.",
    "Стаття 5: напад на одного члена в Європі чи Північній Америці – напад на всіх; з 1967 року – «гнучке реагування». Франція вийшла з військової організації 1966 року; у Греції хунта, а Туреччина й Греція сваряться через Кіпр.",
  ),
  "warsaw-pact": L(
    "Mutual defence under a Soviet unified command; the pact crushed the Prague Spring in 1968 (the Brezhnev doctrine). Albania left in 1968, Romania goes its own way.",
    "Взаимная оборона под единым советским командованием; в 1968 году пакт раздавил Пражскую весну (доктрина Брежнева). Албания вышла в 1968 году, Румыния идёт своим путём.",
    "Взаємна оборона під єдиним радянським командуванням; 1968 року пакт розчавив Празьку весну (доктрина Брежнєва). Албанія вийшла 1968 року, Румунія йде своїм шляхом.",
  ),
};

export const TREATIES_1973: AllianceSeed[] = [
  {
    id: "seato",
    name: L("SEATO", "СЕАТО", "СЕАТО"),
    members: ["usa", "uk", "france", "australia", "new-zealand", "pakistan", "philippines", "thailand"],
    since: "1955-02-19",
    // Dissolved on 30 June 1977; Pakistan left in 1973–1974.
    until: "1977-06-30",
    terms: L(
      "A dying alliance: the Americans have left Indochina, France has stopped paying, and Pakistan is about to leave it.",
      "Умирающий союз: американцы ушли из Индокитая, Франция перестала платить взносы, а Пакистан вот-вот из него выйдет.",
      "Союз, що вмирає: американці пішли з Індокитаю, Франція перестала платити внески, а Пакистан от-от із нього вийде.",
    ),
  },
  {
    id: "cento",
    name: L("CENTO", "СЕНТО", "СЕНТО"),
    members: ["uk", "turkey", "iran", "pakistan"],
    since: "1959-08-21",
    // Iran and Pakistan left after Iran's revolution, and it was wound up in September 1979.
    until: "1979-09-28",
    terms: L(
      "Defence co-operation on the Soviet Union's southern flank; it did nothing for Pakistan in 1971. The US is an associate.",
      "Оборонное сотрудничество на южном фланге СССР; Пакистану в 1971 году оно ничем не помогло. США – ассоциированный участник.",
      "Оборонна співпраця на південному фланзі СРСР; Пакистанові 1971 року вона нічим не допомогла. США – асоційований учасник.",
    ),
  },
  {
    id: "anzus",
    name: L("ANZUS", "АНЗЮС", "АНЗЮС"),
    members: ["usa", "australia", "new-zealand"],
    since: "1952-04-29",
    terms: L(
      "Australia, New Zealand and the US act together against a common danger in the Pacific; Whitlam's and Kirk's Labour governments have brought their troops home from Vietnam.",
      "Австралия, Новая Зеландия и США действуют вместе против общей опасности на Тихом океане; лейбористские правительства Уитлэма и Кёрка вернули войска из Вьетнама.",
      "Австралія, Нова Зеландія та США діють разом проти спільної небезпеки на Тихому океані; лейбористські уряди Вітлема й Кірка повернули війська з В'єтнаму.",
    ),
  },
  usJapan("56,000"),
  usKorea("40,000"),
  {
    id: "us-roc",
    name: L("US–Republic of China Mutual Defense Treaty", "Американо-тайваньский договор о взаимной обороне", "Американо-тайванський договір про взаємну оборону"),
    members: ["usa", "taiwan"],
    since: "1954-12-02",
    // Ended by the American notice of 1 January 1979, a year on.
    until: "1980-01-01",
    terms: L(
      "The US defends Taiwan, though since the Shanghai Communiqué of 1972 it accepts that there is one China and is drawing its troops down.",
      "США защищают Тайвань, хотя после Шанхайского коммюнике 1972 года признают, что Китай один, и сокращают там войска.",
      "США захищають Тайвань, хоча після Шанхайського комюніке 1972 року визнають, що Китай один, і скорочують там війська.",
    ),
  },
  chinaDprk,
  {
    id: "sino-soviet",
    kind: "pact",
    name: L("Sino-Soviet Treaty of Friendship", "Советско-китайский договор о дружбе", "Радянсько-китайський договір про дружбу"),
    members: ["ussr", "china"],
    since: "1950-02-14",
    // Its thirty years ran out, and China did not renew it.
    until: "1980-04-11",
    terms: L(
      "A dead letter since the border war on the Ussuri in 1969: a million Soviet troops face China, and Beijing has opened to Washington.",
      "Мёртвая буква после пограничной войны на Уссури в 1969 году: миллион советских солдат стоит против Китая, а Пекин открылся Вашингтону.",
      "Мертва буква після прикордонної війни на Уссурі 1969 року: мільйон радянських солдатів стоїть проти Китаю, а Пекін відкрився Вашингтону.",
    ),
  },
  {
    id: "soviet-egyptian",
    kind: "pact",
    name: L("Soviet–Egyptian Treaty of Friendship", "Советско-египетский договор о дружбе", "Радянсько-єгипетський договір про дружбу"),
    members: ["ussr", "egypt"],
    since: "1971-05-27",
    // Sadat tore it up in March 1976.
    until: "1976-03-15",
    terms: L(
      "Fifteen years of friendship and Soviet arms; Sadat sent the Soviet advisers home in July 1972, but the missiles and the tanks stayed.",
      "Пятнадцать лет дружбы и советского оружия; в июле 1972 года Садат отправил советских советников домой, но ракеты и танки остались.",
      "П'ятнадцять років дружби й радянської зброї; у липні 1972 року Садат відправив радянських радників додому, але ракети й танки залишилися.",
    ),
  },
  {
    id: "soviet-iraqi",
    kind: "pact",
    name: L("Soviet–Iraqi Treaty of Friendship", "Советско-иракский договор о дружбе", "Радянсько-іракський договір про дружбу"),
    members: ["ussr", "iraq"],
    since: "1972-04-09",
    terms: L(
      "Friendship, consultation and Soviet arms for Ba'athist Iraq, which nationalised its oil two months later.",
      "Дружба, консультации и советское оружие для баасистского Ирака, через два месяца национализировавшего свою нефть.",
      "Дружба, консультації й радянська зброя для баасистського Іраку, що за два місяці націоналізував свою нафту.",
    ),
  },
  {
    id: "indo-soviet",
    kind: "pact",
    name: L("Indo-Soviet Treaty of Friendship", "Советско-индийский договор о дружбе", "Радянсько-індійський договір про дружбу"),
    members: ["ussr", "india"],
    since: "1971-08-09",
    terms: L(
      "Consultation and no help to the other's enemy; signed before the war that made Bangladesh, against the US–Chinese tilt to Pakistan.",
      "Консультации и никакой помощи врагу другой стороны; подписан перед войной, создавшей Бангладеш, против американо-китайского крена к Пакистану.",
      "Консультації й жодної допомоги ворогові іншої сторони; підписаний перед війною, що створила Бангладеш, проти американо-китайського нахилу до Пакистану.",
    ),
  },
  {
    id: "salt",
    kind: "pact",
    name: L("SALT I and the ABM Treaty", "ОСВ-1 и Договор по ПРО", "ОСО-1 і Договір про ПРО"),
    members: ["usa", "ussr"],
    since: "1972-05-26",
    terms: L(
      "A five-year freeze on strategic missile launchers and two missile-defence sites each: the arms race capped, not stopped.",
      "Замораживание числа стратегических пусковых установок на пять лет и по два района противоракетной обороны: гонка вооружений ограничена, но не остановлена.",
      "Заморожування кількості стратегічних пускових установок на п'ять років і по два райони протиракетної оборони: перегони озброєнь обмежено, але не зупинено.",
    ),
  },
  {
    id: "basic-treaty",
    kind: "pact",
    name: L("Basic Treaty (the two Germanys)", "Основной договор (два германских государства)", "Основний договір (дві німецькі держави)"),
    members: ["west-germany", "east-germany"],
    since: "1972-12-21",
    terms: L(
      "Brandt's Ostpolitik: the two German states recognise each other's borders and exchange permanent missions, short of full recognition.",
      "Восточная политика Брандта: два германских государства признают границы друг друга и обмениваются постоянными представительствами, не доходя до полного признания.",
      "Східна політика Брандта: дві німецькі держави визнають кордони одна одної й обмінюються постійними представництвами, не доходячи до повного визнання.",
    ),
  },
  {
    id: "paris-accords",
    kind: "pact",
    name: L("Paris Peace Accords", "Парижские мирные соглашения", "Паризькі мирні угоди"),
    members: ["usa", "north-vietnam", "south-vietnam", "viet-cong"],
    since: "1973-01-27",
    terms: L(
      "A ceasefire in place, the Americans out within sixty days, prisoners exchanged, a political settlement left to the Vietnamese; Hanoi's troops stay in the South, and both sides break the ceasefire.",
      "Прекращение огня на занятых позициях, вывод американцев за шестьдесят дней, обмен пленными, политическое урегулирование оставлено вьетнамцам; войска Ханоя остаются на Юге, и обе стороны нарушают перемирие.",
      "Припинення вогню на зайнятих позиціях, виведення американців за шістдесят днів, обмін полоненими, політичне врегулювання залишено в'єтнамцям; війська Ханоя лишаються на Півдні, і обидві сторони порушують перемир'я.",
    ),
  },
  {
    id: "berlin",
    kind: "pact",
    name: L("Four-Power Agreement on Berlin", "Четырёхстороннее соглашение по Западному Берлину", "Чотиристороння угода щодо Західного Берліна"),
    members: ["usa", "ussr", "uk", "france"],
    since: "1971-09-03",
    terms: L(
      "The four powers guarantee free transit to West Berlin and its ties to the Federal Republic; the Wall stands.",
      "Четыре державы гарантируют свободный транзит в Западный Берлин и его связи с ФРГ; Стена стоит.",
      "Чотири держави гарантують вільний транзит до Західного Берліна та його зв'язки з ФРН; Стіна стоїть.",
    ),
  },
  {
    id: "eec",
    kind: "trade",
    name: L("European Economic Community", "Европейское экономическое сообщество", "Європейська економічна спільнота"),
    members: ["france", "west-germany", "italy", "netherlands", "belgium", "luxembourg", "uk", "ireland", "denmark"],
    since: "1958-01-01",
    terms: L(
      "A customs union of nine since January 1973, with a common farm policy; it buys most of its oil from the Arabs and has no common energy policy.",
      "Таможенный союз девяти стран с января 1973 года с общей аграрной политикой; большую часть нефти он покупает у арабов, а общей энергетической политики у него нет.",
      "Митний союз дев'яти країн із січня 1973 року зі спільною аграрною політикою; більшість нафти він купує в арабів, а спільної енергетичної політики не має.",
    ),
  },
  {
    id: "comecon",
    kind: "trade",
    name: L("Comecon", "СЭВ", "РЕВ"),
    members: ["ussr", "poland", "czechoslovakia", "hungary", "romania", "bulgaria", "east-germany", "mongolia", "cuba"],
    since: "1949-01-25",
    terms: L(
      "The Soviet bloc's division of labour; Soviet oil reaches its members below the world price.",
      "Разделение труда в советском блоке; советская нефть идёт его членам дешевле мировой цены.",
      "Поділ праці в радянському блоці; радянська нафта йде його членам дешевше за світову ціну.",
    ),
  },
  {
    id: "alcora",
    kind: "pact",
    name: L("Alcora Exercise", "Учения «Алкора»", "Навчання «Алкора»"),
    members: ["south-africa", "portugal", "rhodesia"],
    since: "1970-10-14",
    terms: L(
      "A secret alliance of the white south: South Africa, Portugal and Rhodesia plan together against the liberation movements in Angola, Mozambique and Rhodesia.",
      "Тайный союз белого юга: ЮАР, Португалия и Родезия вместе планируют борьбу с освободительными движениями в Анголе, Мозамбике и Родезии.",
      "Таємний союз білого півдня: ПАР, Португалія та Родезія разом планують боротьбу з визвольними рухами в Анголі, Мозамбіку й Родезії.",
    ),
  },
  arabLeague(
    ["egypt", "iraq", "jordan", "lebanon", "saudi-arabia", "syria", "north-yemen", "south-yemen", "libya", "sudan", "morocco", "tunisia", "kuwait", "algeria", "united-arab-emirates", "qatar", "bahrain", "oman", "mauritania"],
    L(
      "The Khartoum resolution of 1967: no peace with Israel, no recognition, no negotiation. Saudi money now backs Egypt and Syria.",
      "Хартумская резолюция 1967 года: никакого мира с Израилем, никакого признания, никаких переговоров. Теперь Египет и Сирию поддерживают саудовские деньги.",
      "Хартумська резолюція 1967 року: жодного миру з Ізраїлем, жодного визнання, жодних переговорів. Тепер Єгипет і Сирію підтримують саудівські гроші.",
    ),
  ),
  opec(
    ["iran", "iraq", "kuwait", "saudi-arabia", "venezuela", "indonesia", "libya", "qatar", "united-arab-emirates", "algeria", "nigeria", "ecuador"],
    L(
      "The producers have won control of prices and a growing share of the oil companies; in two days they meet the companies in Vienna to demand that the posted price be doubled.",
      "Производители добились контроля над ценами и растущей доли в нефтяных компаниях; через два дня в Вене они потребуют у компаний удвоить справочную цену.",
      "Виробники домоглися контролю над цінами й дедалі більшої частки в нафтових компаніях; за два дні у Відні вони вимагатимуть від компаній подвоїти довідкову ціну.",
    ),
  ),
  {
    id: "oau",
    kind: "organization",
    name: L("Organisation of African Unity", "Организация африканского единства", "Організація африканської єдності"),
    members: [
      "algeria", "benin", "botswana", "burkina-faso", "burundi", "cameroon", "central-african-republic", "chad", "congo", "dr-congo", "egypt",
      "equatorial-guinea", "ethiopia", "gabon", "gambia", "ghana", "guinea", "ivory-coast", "kenya", "lesotho", "liberia", "libya", "madagascar",
      "malawi", "mali", "mauritania", "morocco", "niger", "nigeria", "rwanda", "senegal", "sierra-leone", "somalia", "sudan", "swaziland",
      "tanzania", "togo", "tunisia", "uganda", "zambia",
    ],
    since: "1963-05-25",
    terms: L(
      "The colonial borders are untouchable; its Liberation Committee in Dar es Salaam arms the movements fighting Portugal, Rhodesia and South Africa.",
      "Колониальные границы неприкосновенны; её Комитет освобождения в Дар-эс-Саламе вооружает движения, воюющие с Португалией, Родезией и ЮАР.",
      "Колоніальні кордони недоторканні; її Комітет визволення в Дар-ес-Саламі озброює рухи, що воюють із Португалією, Родезією та ПАР.",
    ),
  },
  asean(
    ["indonesia", "malaysia", "philippines", "singapore", "thailand"],
    L(
      "Five anti-communist states of South-East Asia; the Kuala Lumpur declaration of 1971 calls for a zone of peace, freedom and neutrality.",
      "Пять антикоммунистических государств Юго-Восточной Азии; Куала-Лумпурская декларация 1971 года призывает к зоне мира, свободы и нейтралитета.",
      "П'ять антикомуністичних держав Південно-Східної Азії; Куала-Лумпурська декларація 1971 року закликає до зони миру, свободи й нейтралітету.",
    ),
  ),
  {
    id: "non-aligned",
    kind: "organization",
    name: L("Non-Aligned Movement", "Движение неприсоединения", "Рух неприєднання"),
    members: [
      "yugoslavia", "india", "egypt", "indonesia", "algeria", "cuba", "sri-lanka", "afghanistan", "iraq", "syria", "libya", "tanzania", "zambia",
      "ethiopia", "somalia", "sudan", "morocco", "tunisia", "saudi-arabia", "kuwait", "burma", "nepal", "cyprus", "malaysia", "singapore",
      "bangladesh", "ghana", "nigeria", "uganda", "dr-congo",
    ],
    since: "1961-09-01",
    terms: L(
      "Its fourth summit, in Algiers in September, leaned toward the Arabs and called for a new international economic order; no obligations.",
      "Его четвёртый саммит в Алжире в сентябре встал на сторону арабов и призвал к новому международному экономическому порядку; обязательств нет.",
      "Його четвертий саміт в Алжирі у вересні став на бік арабів і закликав до нового міжнародного економічного порядку; зобов'язань немає.",
    ),
  },
  {
    id: "commonwealth",
    kind: "organization",
    name: L("Commonwealth of Nations", "Содружество наций", "Співдружність націй"),
    members: [
      "uk", "canada", "australia", "new-zealand", "india", "bangladesh", "sri-lanka", "malaysia", "singapore", "nigeria", "ghana", "kenya",
      "tanzania", "uganda", "zambia", "malawi", "sierra-leone", "cyprus", "jamaica", "trinidad-and-tobago", "bahamas", "botswana", "lesotho",
      "swaziland", "gambia", "guyana", "fiji",
    ],
    since: "1931-12-11",
    terms: L(
      "Britain and its former colonies; Pakistan left in January 1972 when the others recognised Bangladesh.",
      "Британия и её бывшие колонии; Пакистан вышел в январе 1972 года, когда остальные признали Бангладеш.",
      "Британія та її колишні колонії; Пакистан вийшов у січні 1972 року, коли решта визнала Бангладеш.",
    ),
  },
  {
    id: "rio-pact",
    name: L("Rio Pact", "Пакт Рио", "Пакт Ріо"),
    members: RIO_1950.filter((m) => m !== "cuba"),
    since: "1947-09-02",
    terms: L(
      "An attack on one American state is an attack on all; Cuba remains outside.",
      "Нападение на одно американское государство – нападение на всех; Куба остаётся вне пакта.",
      "Напад на одну американську державу – напад на всіх; Куба лишається поза пактом.",
    ),
  },
  {
    id: "cyprus-guarantee",
    kind: "pact",
    name: L("Treaty of Guarantee (Cyprus)", "Договор о гарантиях (Кипр)", "Договір про гарантії (Кіпр)"),
    members: ["cyprus", "uk", "greece", "turkey"],
    since: "1960-08-16",
    terms: L(
      "Britain, Greece and Turkey guarantee Cyprus's independence and may act to restore it; the Athens junta plots against Makarios through EOKA-B.",
      "Британия, Греция и Турция гарантируют независимость Кипра и могут действовать для её восстановления; афинская хунта плетёт заговор против Макариоса через ЭОКА-Б.",
      "Британія, Греція й Туреччина гарантують незалежність Кіпру й можуть діяти для її відновлення; афінська хунта плете змову проти Макаріоса через ЕОКА-Б.",
    ),
  },
  {
    ...montreuxModern,
    members: ["turkey", "uk", "france", "ussr", "bulgaria", "romania", "greece", "yugoslavia", "japan", "australia"],
  },
  angloPortuguese(
    L(
      " Britain will not help Portugal hold its African colonies, and Heath's government is embarrassed by reports of massacres in Mozambique.",
      " Британия не поможет Португалии удержать африканские колонии, а правительство Хита смущено сообщениями о бойнях в Мозамбике.",
      " Британія не допоможе Португалії втримати африканські колонії, а уряд Гіта збентежений повідомленнями про різанину в Мозамбіку.",
    ),
  ),
];
