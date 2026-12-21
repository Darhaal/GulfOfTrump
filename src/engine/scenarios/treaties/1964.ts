import type { AllianceSeed, Localized } from "../../types";
import { angloPortuguese, arabLeague, asean, chinaDprk, coe, L, montreuxModern, opec, RIO_1950, usJapan, usKorea } from "./shared";

// ---- 2 August 1964

export const TERMS_1964: Record<string, Localized> = {
  un: L(
    "The Charter of 1945; the Republic of China on Taiwan still holds China's seat and veto. UN troops keep the peace in Cyprus and on the Israeli–Egyptian line and are leaving the Congo.",
    "Устав 1945 года; место и вето Китая по-прежнему у Китайской Республики на Тайване. Войска ООН поддерживают мир на Кипре и на египетско-израильской линии и уходят из Конго.",
    "Статут 1945 року; місце й вето Китаю досі в Китайської Республіки на Тайвані. Війська ООН підтримують мир на Кіпрі та на єгипетсько-ізраїльській лінії і виходять із Конго.",
  ),
  nato: L(
    "Article 5: an attack on one member in Europe or North America is an attack on all. Its strategy is still massive nuclear retaliation, moving to 'flexible response'; de Gaulle is pulling France's fleet out of its command.",
    "Статья 5: нападение на одного члена в Европе или Северной Америке – нападение на всех. Стратегия – по-прежнему массированный ядерный удар, на смену идёт «гибкое реагирование»; де Голль выводит французский флот из-под командования альянса.",
    "Стаття 5: напад на одного члена в Європі чи Північній Америці – напад на всіх. Стратегія – досі масований ядерний удар, на зміну йде «гнучке реагування»; де Голль виводить французький флот з-під командування альянсу.",
  ),
  "warsaw-pact": L(
    "Mutual defence under a Soviet unified command; Soviet troops are stationed in East Germany, Poland and Hungary. Albania, siding with China, has stopped taking part since 1961.",
    "Взаимная оборона под единым советским командованием; советские войска стоят в ГДР, Польше и Венгрии. Албания, вставшая на сторону Китая, с 1961 года в работе не участвует.",
    "Взаємна оборона під єдиним радянським командуванням; радянські війська стоять у НДР, Польщі та Угорщині. Албанія, що стала на бік Китаю, з 1961 року в роботі не бере участі.",
  ),
};

export const TREATIES_1964: AllianceSeed[] = [
  {
    id: "seato",
    name: L("SEATO", "СЕАТО", "СЕАТО"),
    members: ["usa", "uk", "france", "australia", "new-zealand", "pakistan", "philippines", "thailand"],
    since: "1955-02-19",
    terms: L(
      "Article IV: each member acts against aggression in Southeast Asia 'in accordance with its constitutional processes'. A protocol extends its protection to South Vietnam, Laos and Cambodia; Cambodia has refused it, France and Pakistan are lukewarm.",
      "Статья IV: каждый член действует против агрессии в Юго-Восточной Азии «в соответствии со своими конституционными процедурами». Протокол распространяет защиту на Южный Вьетнам, Лаос и Камбоджу; Камбоджа от неё отказалась, Франция и Пакистан охладели.",
      "Стаття IV: кожен член діє проти агресії в Південно-Східній Азії «відповідно до своїх конституційних процедур». Протокол поширює захист на Південний В'єтнам, Лаос і Камбоджу; Камбоджа від нього відмовилася, Франція й Пакистан охололи.",
    ),
  },
  {
    id: "cento",
    name: L("CENTO", "СЕНТО", "СЕНТО"),
    members: ["uk", "turkey", "iran", "pakistan"],
    since: "1959-08-21",
    terms: L(
      "The Baghdad Pact without Iraq, which left after its revolution: mutual co-operation for defence along the Soviet Union's southern flank. The US is an associate bound by bilateral agreements.",
      "Багдадский пакт без Ирака, вышедшего после революции: сотрудничество в обороне вдоль южного фланга СССР. США – ассоциированный участник, связанный двусторонними соглашениями.",
      "Багдадський пакт без Іраку, що вийшов після революції: співпраця в обороні вздовж південного флангу СРСР. США – асоційований учасник, пов'язаний двосторонніми угодами.",
    ),
  },
  {
    id: "anzus",
    name: L("ANZUS", "АНЗЮС", "АНЗЮС"),
    members: ["usa", "australia", "new-zealand"],
    since: "1952-04-29",
    terms: L(
      "Australia, New Zealand and the US act together against a common danger in the Pacific; Australia expects it to cover Borneo against Indonesia.",
      "Австралия, Новая Зеландия и США действуют вместе против общей опасности на Тихом океане; Австралия рассчитывает, что он прикроет Борнео от Индонезии.",
      "Австралія, Нова Зеландія та США діють разом проти спільної небезпеки на Тихому океані; Австралія розраховує, що він прикриє Борнео від Індонезії.",
    ),
  },
  usJapan("46,000"),
  usKorea("63,000"),
  {
    id: "us-roc",
    name: L("US–Republic of China Mutual Defense Treaty", "Американо-тайваньский договор о взаимной обороне", "Американо-тайванський договір про взаємну оборону"),
    members: ["usa", "taiwan"],
    since: "1954-12-02",
    terms: L(
      "The US defends Taiwan and the Pescadores; the Seventh Fleet patrols the strait. Kinmen and Matsu are covered only by the Formosa Resolution of 1955.",
      "США защищают Тайвань и Пэнхуледао; Седьмой флот патрулирует пролив. Цзиньмэнь и Мацзу прикрыты лишь Формозской резолюцией 1955 года.",
      "США захищають Тайвань і Пенху; Сьомий флот патрулює протоку. Цзіньмень і Мацзу прикриті лише Формозькою резолюцією 1955 року.",
    ),
  },
  {
    id: "us-philippines",
    name: L("US–Philippines Mutual Defense Treaty", "Договор о взаимной обороне США и Филиппин", "Договір про взаємну оборону США та Філіппін"),
    members: ["usa", "philippines"],
    since: "1951-08-30",
    terms: L(
      "Mutual defence in the Pacific; the US keeps Clark Air Base and the naval base at Subic Bay.",
      "Взаимная оборона на Тихом океане; США сохраняют авиабазу Кларк и военно-морскую базу в Субик-Бей.",
      "Взаємна оборона на Тихому океані; США зберігають авіабазу Кларк і військово-морську базу в Субік-Бей.",
    ),
  },
  chinaDprk,
  {
    id: "ussr-dprk",
    name: L("Soviet–North Korean Treaty of Friendship", "Советско-корейский договор о дружбе", "Радянсько-корейський договір про дружбу"),
    members: ["ussr", "north-korea"],
    since: "1961-07-06",
    terms: L(
      "Immediate military aid if either is attacked. Pyongyang plays Moscow and Beijing against each other and leans to Beijing.",
      "Немедленная военная помощь при нападении на одну из сторон. Пхеньян играет на противоречиях Москвы и Пекина и склоняется к Пекину.",
      "Негайна військова допомога в разі нападу на одну зі сторін. Пхеньян грає на суперечностях Москви та Пекіна й схиляється до Пекіна.",
    ),
  },
  {
    id: "sino-soviet",
    kind: "pact",
    name: L("Sino-Soviet Treaty of Friendship", "Советско-китайский договор о дружбе", "Радянсько-китайський договір про дружбу"),
    members: ["ussr", "china"],
    since: "1950-02-14",
    terms: L(
      "In force in name only: the split is open since 1960, Soviet experts have gone home, and the two parties trade public insults.",
      "Действует лишь на бумаге: раскол открыт с 1960 года, советские специалисты уехали, а партии обмениваются публичными оскорблениями.",
      "Діє лише на папері: розкол відкритий з 1960 року, радянські фахівці поїхали, а партії обмінюються публічними образами.",
    ),
  },
  {
    id: "geneva-1954",
    kind: "pact",
    name: L("Geneva Accords on Indochina", "Женевские соглашения по Индокитаю", "Женевські угоди щодо Індокитаю"),
    members: ["north-vietnam", "france", "uk", "ussr", "china", "laos", "cambodia"],
    since: "1954-07-21",
    terms: L(
      "Vietnam divided at the 17th parallel pending elections in 1956, which never took place; no new foreign troops or bases in Indochina. An international commission of India, Poland and Canada watches; Saigon and Washington did not sign.",
      "Вьетнам разделён по 17-й параллели до выборов 1956 года, которые так и не прошли; никаких новых иностранных войск и баз в Индокитае. Следит международная комиссия Индии, Польши и Канады; Сайгон и Вашингтон соглашения не подписали.",
      "В'єтнам поділено по 17-й паралелі до виборів 1956 року, які так і не відбулися; жодних нових іноземних військ і баз в Індокитаї. Стежить міжнародна комісія Індії, Польщі та Канади; Сайгон і Вашингтон угод не підписали.",
    ),
  },
  {
    id: "geneva-laos",
    kind: "pact",
    name: L("Geneva Agreement on Laos", "Женевское соглашение по Лаосу", "Женевська угода щодо Лаосу"),
    members: ["laos", "usa", "ussr", "china", "uk", "france", "north-vietnam", "south-vietnam", "thailand", "burma", "cambodia", "india", "poland", "canada"],
    since: "1962-07-23",
    terms: L(
      "Laos neutral under a coalition government; all foreign troops to leave and none to use its territory. North Vietnam's troops never left, and the Trail runs through it.",
      "Лаос нейтрален под коалиционным правительством; все иностранные войска уходят, и никто не использует его территорию. Северовьетнамские войска так и не ушли, через страну идёт «тропа».",
      "Лаос нейтральний під коаліційним урядом; усі іноземні війська виходять, і ніхто не використовує його територію. Північнов'єтнамські війська так і не вийшли, країною йде «стежка».",
    ),
  },
  {
    id: "test-ban",
    kind: "pact",
    name: L("Partial Test Ban Treaty", "Договор о запрещении ядерных испытаний в трёх средах", "Договір про заборону ядерних випробувань у трьох середовищах"),
    members: ["usa", "uk", "ussr", "west-germany", "japan", "india", "italy", "canada", "australia", "yugoslavia", "poland", "czechoslovakia", "hungary", "romania", "bulgaria", "east-germany", "egypt", "israel", "mexico", "brazil"],
    since: "1963-08-05",
    terms: L(
      "No nuclear tests in the atmosphere, in space or under water; underground tests go on. France and China have not signed, and China is preparing its first test.",
      "Никаких ядерных испытаний в атмосфере, космосе и под водой; подземные продолжаются. Франция и Китай не подписали, Китай готовит своё первое испытание.",
      "Жодних ядерних випробувань в атмосфері, космосі та під водою; підземні тривають. Франція й Китай не підписали, Китай готує своє перше випробування.",
    ),
  },
  {
    id: "berlin",
    kind: "pact",
    name: L("Four-power status of Berlin", "Четырёхсторонний статус Берлина", "Чотиристоронній статус Берліна"),
    members: ["usa", "ussr", "uk", "france"],
    since: "1945-06-05",
    terms: L(
      "The four powers keep their rights over Berlin; the Wall has cut the city since August 1961. West Berlin, an enclave of the West the map draws with the GDR, is reached by three air corridors and the transit roads.",
      "Четыре державы сохраняют права в Берлине; с августа 1961 года город разрезан Стеной. Западный Берлин – анклав Запада, который карта рисует в составе ГДР, – связан с ним тремя воздушными коридорами и транзитными дорогами.",
      "Чотири держави зберігають права в Берліні; з серпня 1961 року місто розрізане Стіною. Західний Берлін – анклав Заходу, який мапа малює у складі НДР, – пов'язаний із ним трьома повітряними коридорами та транзитними дорогами.",
    ),
  },
  {
    id: "eec",
    kind: "trade",
    name: L("European Economic Community", "Европейское экономическое сообщество", "Європейська економічна спільнота"),
    members: ["france", "west-germany", "italy", "netherlands", "belgium", "luxembourg"],
    since: "1958-01-01",
    terms: L(
      "A customs union of the Six, complete by 1968, with a common farm policy since 1962. De Gaulle vetoed Britain's entry in January 1963.",
      "Таможенный союз шести стран, который будет завершён к 1968 году, с общей аграрной политикой с 1962 года. В январе 1963 года де Голль заблокировал вступление Британии.",
      "Митний союз шести країн, який буде завершено до 1968 року, зі спільною аграрною політикою з 1962 року. У січні 1963 року де Голль заблокував вступ Британії.",
    ),
  },
  {
    id: "efta",
    kind: "trade",
    name: L("EFTA", "Европейская ассоциация свободной торговли", "Європейська асоціація вільної торгівлі"),
    members: ["uk", "sweden", "norway", "denmark", "austria", "switzerland", "portugal"],
    since: "1960-05-03",
    terms: L(
      "Free trade in industrial goods among the Seven, Britain's answer to the Common Market.",
      "Свободная торговля промышленными товарами между «семёркой» – ответ Британии на Общий рынок.",
      "Вільна торгівля промисловими товарами між «сімкою» – відповідь Британії на Спільний ринок.",
    ),
  },
  {
    id: "comecon",
    kind: "trade",
    name: L("Comecon", "СЭВ", "РЕВ"),
    members: ["ussr", "poland", "czechoslovakia", "hungary", "romania", "bulgaria", "east-germany", "mongolia"],
    since: "1949-01-25",
    terms: L(
      "The Soviet bloc's division of labour; Romania refused in April 1964 to be its granary and declared its own course.",
      "Разделение труда в советском блоке; в апреле 1964 года Румыния отказалась быть его житницей и объявила о собственном курсе.",
      "Поділ праці в радянському блоці; у квітні 1964 року Румунія відмовилася бути його житницею й оголосила власний курс.",
    ),
  },
  {
    id: "elysee",
    kind: "pact",
    name: L("Élysée Treaty", "Елисейский договор", "Єлисейський договір"),
    members: ["france", "west-germany"],
    since: "1963-01-22",
    terms: L(
      "Franco-German friendship: regular consultations on foreign policy and defence, youth exchanges; the Bundestag added a preamble binding Bonn to NATO and Washington.",
      "Франко-германская дружба: регулярные консультации по внешней политике и обороне, молодёжные обмены; бундестаг добавил преамбулу, привязывающую Бонн к НАТО и Вашингтону.",
      "Франко-німецька дружба: регулярні консультації щодо зовнішньої політики й оборони, молодіжні обміни; бундестаг додав преамбулу, що прив'язує Бонн до НАТО й Вашингтона.",
    ),
  },
  {
    id: "cyprus-guarantee",
    kind: "pact",
    name: L("Treaty of Guarantee (Cyprus)", "Договор о гарантиях (Кипр)", "Договір про гарантії (Кіпр)"),
    members: ["cyprus", "uk", "greece", "turkey"],
    since: "1960-08-16",
    terms: L(
      "Britain, Greece and Turkey guarantee Cyprus's independence and constitution and may act, together or alone, to restore them. The constitution broke down in December 1963; Turkey has threatened to land.",
      "Британия, Греция и Турция гарантируют независимость и конституцию Кипра и могут действовать, вместе или по отдельности, чтобы их восстановить. Конституция рухнула в декабре 1963 года; Турция грозила высадкой.",
      "Британія, Греція й Туреччина гарантують незалежність і конституцію Кіпру й можуть діяти, разом чи окремо, щоб їх відновити. Конституція впала в грудні 1963 року; Туреччина погрожувала висадкою.",
    ),
  },
  {
    id: "rio-pact",
    name: L("Rio Pact", "Пакт Рио", "Пакт Ріо"),
    members: RIO_1950.filter((m) => m !== "cuba"),
    since: "1947-09-02",
    terms: L(
      "An attack on one American state is an attack on all. Cuba was expelled from the OAS in 1962; in July 1964 the OAS voted to break relations and trade with it.",
      "Нападение на одно американское государство – нападение на всех. Куба исключена из ОАГ в 1962 году; в июле 1964 года ОАГ решила разорвать с ней отношения и торговлю.",
      "Напад на одну американську державу – напад на всіх. Кубу виключено з ОАД 1962 року; у липні 1964 року ОАД вирішила розірвати з нею відносини й торгівлю.",
    ),
  },
  arabLeague(
    ["egypt", "iraq", "jordan", "lebanon", "saudi-arabia", "syria", "yemen", "libya", "sudan", "morocco", "tunisia", "kuwait", "algeria"],
    L(
      "Nasser's stage: the Cairo summit of January 1964 set up a joint command against Israel and founded the PLO; Egypt and Saudi Arabia fight a proxy war in Yemen.",
      "Сцена Насера: Каирский саммит в январе 1964 года создал объединённое командование против Израиля и основал ООП; Египет и Саудовская Аравия ведут войну чужими руками в Йемене.",
      "Сцена Насера: Каїрський саміт у січні 1964 року створив об'єднане командування проти Ізраїлю й заснував ОВП; Єгипет і Саудівська Аравія ведуть війну чужими руками в Ємені.",
    ),
  ),
  {
    id: "oau",
    kind: "organization",
    name: L("Organisation of African Unity", "Организация африканского единства", "Організація африканської єдності"),
    members: [
      "algeria", "benin", "burkina-faso", "burundi", "cameroon", "central-african-republic", "chad", "congo", "dr-congo", "egypt", "ethiopia",
      "gabon", "ghana", "guinea", "ivory-coast", "kenya", "liberia", "libya", "madagascar", "malawi", "mali", "mauritania", "morocco", "niger",
      "nigeria", "rwanda", "senegal", "sierra-leone", "somalia", "sudan", "tanzania", "togo", "tunisia", "uganda",
    ],
    since: "1963-05-25",
    terms: L(
      "Founded in Addis Ababa in 1963: the colonial borders are untouchable (Cairo, July 1964); it backs the liberation movements against Portugal, Rhodesia and South Africa.",
      "Основана в Аддис-Абебе в 1963 году: колониальные границы неприкосновенны (Каир, июль 1964); поддерживает освободительные движения против Португалии, Родезии и ЮАР.",
      "Заснована в Аддис-Абебі 1963 року: колоніальні кордони недоторканні (Каїр, липень 1964); підтримує визвольні рухи проти Португалії, Родезії та ПАР.",
    ),
  },
  {
    id: "non-aligned",
    kind: "organization",
    name: L("Non-Aligned Movement", "Движение неприсоединения", "Рух неприєднання"),
    members: [
      "yugoslavia", "india", "egypt", "indonesia", "ghana", "afghanistan", "algeria", "burma", "cambodia", "ceylon", "cuba", "cyprus",
      "ethiopia", "guinea", "iraq", "lebanon", "mali", "morocco", "nepal", "saudi-arabia", "somalia", "sudan", "tunisia", "yemen",
    ],
    since: "1961-09-01",
    terms: L(
      "Tito, Nehru, Nasser, Sukarno and Nkrumah's club outside both blocs; no obligations. Its second summit meets in Cairo in October.",
      "Клуб Тито, Неру, Насера, Сукарно и Нкрумы вне обоих блоков; обязательств нет. Второй саммит соберётся в Каире в октябре.",
      "Клуб Тіто, Неру, Насера, Сукарно й Нкруми поза обома блоками; зобов'язань немає. Другий саміт збереться в Каїрі в жовтні.",
    ),
  },
  opec(
    ["iran", "iraq", "kuwait", "saudi-arabia", "venezuela", "indonesia", "libya"],
    L(
      "Founded in Baghdad in 1960 to stop the oil companies cutting the posted price; it has not yet set output.",
      "Основана в Багдаде в 1960 году, чтобы не дать нефтяным компаниям снижать справочные цены; квот на добычу пока не устанавливает.",
      "Заснована в Багдаді 1960 року, щоб не дати нафтовим компаніям знижувати довідкові ціни; квот на видобуток поки не встановлює.",
    ),
  ),
  {
    id: "commonwealth",
    kind: "organization",
    name: L("Commonwealth of Nations", "Содружество наций", "Співдружність націй"),
    members: [
      "uk", "canada", "australia", "new-zealand", "india", "pakistan", "ceylon", "ghana", "malaysia", "nigeria", "cyprus", "sierra-leone",
      "tanzania", "jamaica", "trinidad-and-tobago", "uganda", "kenya", "malawi",
    ],
    since: "1931-12-11",
    terms: L(
      "Britain and its former colonies; South Africa left in 1961 over apartheid, and the new African members press London on Rhodesia.",
      "Британия и её бывшие колонии; ЮАР вышла в 1961 году из-за апартеида, а новые африканские члены давят на Лондон из-за Родезии.",
      "Британія та її колишні колонії; ПАР вийшла 1961 року через апартеїд, а нові африканські члени тиснуть на Лондон через Родезію.",
    ),
  },
  coe(
    ["austria", "belgium", "cyprus", "denmark", "france", "west-germany", "greece", "iceland", "ireland", "italy", "luxembourg", "netherlands", "norway", "sweden", "switzerland", "turkey", "uk"],
    L(
      "The European Convention on Human Rights and its court in Strasbourg; Western Europe's democracies only.",
      "Европейская конвенция о защите прав человека и её суд в Страсбурге; только демократии Западной Европы.",
      "Європейська конвенція з прав людини та її суд у Страсбурзі; лише демократії Західної Європи.",
    ),
  ),
  {
    ...montreuxModern,
    members: ["turkey", "uk", "france", "ussr", "bulgaria", "romania", "greece", "yugoslavia", "japan", "australia"],
  },
  angloPortuguese(
    L(
      " Portugal's colonial wars strain it: Britain will not help hold Angola, Guinea or Mozambique.",
      " Колониальные войны Португалии испытывают его на прочность: удерживать Анголу, Гвинею и Мозамбик Британия не поможет.",
      " Колоніальні війни Португалії випробовують його на міцність: утримувати Анголу, Гвінею та Мозамбік Британія не допоможе.",
    ),
  ),
  // Founded in play on the day of the Bangkok Declaration, 8 August 1967, by the five that signed it (engine/foreign.ts historyTreaties).
  asean(
    ["indonesia", "malaysia", "philippines", "singapore", "thailand"],
    L(
      "The Bangkok Declaration of five states of South-East Asia: cooperation for growth, and regional peace through respect for justice and the rule of law. No defence pledge.",
      "Бангкокская декларация пяти государств Юго-Восточной Азии: сотрудничество ради роста и мир в регионе через уважение к справедливости и праву. Обязательств обороны нет.",
      "Бангкоцька декларація п'яти держав Південно-Східної Азії: співпраця заради зростання і мир у регіоні через повагу до справедливості й права. Зобов'язань оборони немає.",
    ),
  ),
];
