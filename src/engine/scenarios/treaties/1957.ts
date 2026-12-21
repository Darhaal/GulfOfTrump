import type { AllianceSeed, Localized } from "../../types";
import { angloPortuguese, arabLeague, coe, L, montreuxModern, RIO_1950, usKorea } from "./shared";

// ---- 4 October 1957

export const TERMS_1957: Record<string, Localized> = {
  un: L(
    "The Charter of 1945; the Republic of China on Taiwan holds China's seat and veto. The first UN force (UNEF) stands between Egypt and Israel since the Suez war; the Assembly condemned the Soviet invasion of Hungary, to no effect.",
    "Устав 1945 года; место и вето Китая у Китайской Республики на Тайване. Первые войска ООН (ЧВС ООН) стоят между Египтом и Израилем после Суэцкой войны; Генассамблея осудила советское вторжение в Венгрию – без последствий.",
    "Статут 1945 року; місце й вето Китаю в Китайської Республіки на Тайвані. Перші війська ООН (НЗС ООН) стоять між Єгиптом та Ізраїлем після Суецької війни; Генасамблея засудила радянське вторгнення в Угорщину – без наслідків.",
  ),
  nato: L(
    "Article 5: an attack on one member in Europe or North America is an attack on all. West Germany joined in 1955 and is building the Bundeswehr; the strategy is massive nuclear retaliation, and American nuclear weapons are being placed in Europe.",
    "Статья 5: нападение на одного члена в Европе или Северной Америке – нападение на всех. ФРГ вступила в 1955 году и создаёт бундесвер; стратегия – массированный ядерный удар, американское ядерное оружие размещают в Европе.",
    "Стаття 5: напад на одного члена в Європі чи Північній Америці – напад на всіх. ФРН вступила 1955 року й створює бундесвер; стратегія – масований ядерний удар, американську ядерну зброю розміщують у Європі.",
  ),
  "warsaw-pact": L(
    "Mutual defence under a Soviet unified command since 1955, the answer to West Germany's entry into NATO. Hungary's attempt to leave it in November 1956 was crushed by Soviet tanks; Soviet troops stay in East Germany, Poland, Hungary and Romania.",
    "Взаимная оборона под единым советским командованием с 1955 года – ответ на вступление ФРГ в НАТО. Попытку Венгрии выйти из него в ноябре 1956 года подавили советские танки; советские войска стоят в ГДР, Польше, Венгрии и Румынии.",
    "Взаємна оборона під єдиним радянським командуванням з 1955 року – відповідь на вступ ФРН до НАТО. Спробу Угорщини вийти з нього в листопаді 1956 року придушили радянські танки; радянські війська стоять у НДР, Польщі, Угорщині та Румунії.",
  ),
};

export const TREATIES_1957: AllianceSeed[] = [
  {
    id: "seato",
    name: L("SEATO", "СЕАТО", "СЕАТО"),
    members: ["usa", "uk", "france", "australia", "new-zealand", "pakistan", "philippines", "thailand"],
    since: "1955-02-19",
    terms: L(
      "The Manila Pact: each member acts against aggression in Southeast Asia 'in accordance with its constitutional processes'. A protocol extends its protection to South Vietnam, Laos and Cambodia.",
      "Манильский пакт: каждый член действует против агрессии в Юго-Восточной Азии «в соответствии со своими конституционными процедурами». Протокол распространяет защиту на Южный Вьетнам, Лаос и Камбоджу.",
      "Манільський пакт: кожен член діє проти агресії в Південно-Східній Азії «відповідно до своїх конституційних процедур». Протокол поширює захист на Південний В'єтнам, Лаос і Камбоджу.",
    ),
  },
  {
    id: "baghdad-pact",
    name: L("Baghdad Pact", "Багдадский пакт", "Багдадський пакт"),
    members: ["uk", "turkey", "iran", "pakistan", "iraq"],
    since: "1955-02-24",
    terms: L(
      "Mutual co-operation for defence along the Soviet Union's southern flank; the US sits on its military committee without joining. Nasser calls it a British plot, and Iraq is the only Arab member.",
      "Сотрудничество в обороне вдоль южного фланга СССР; США участвуют в его военном комитете, не вступая. Насер называет его британским заговором, Ирак – единственный арабский член.",
      "Співпраця в обороні вздовж південного флангу СРСР; США беруть участь у його військовому комітеті, не вступаючи. Насер називає його британською змовою, Ірак – єдиний арабський член.",
    ),
  },
  {
    id: "anzus",
    name: L("ANZUS", "АНЗЮС", "АНЗЮС"),
    members: ["usa", "australia", "new-zealand"],
    since: "1952-04-29",
    terms: L(
      "Australia, New Zealand and the US act together against a common danger in the Pacific.",
      "Австралия, Новая Зеландия и США действуют вместе против общей опасности на Тихом океане.",
      "Австралія, Нова Зеландія та США діють разом проти спільної небезпеки на Тихому океані.",
    ),
  },
  {
    id: "us-japan",
    name: L("US–Japan Security Treaty", "Американо-японский договор о безопасности", "Американо-японський договір про безпеку"),
    members: ["usa", "japan"],
    since: "1952-04-28",
    terms: L(
      "The treaty of 1951: American forces stay in Japan and may put down unrest there, but the US is not bound to defend it; Prime Minister Kishi wants it revised. About 77,000 American troops remain, and Okinawa is under American rule.",
      "Договор 1951 года: американские войска остаются в Японии и могут подавлять в ней беспорядки, но США не обязаны её защищать; премьер Киси добивается пересмотра. Остаются около 77 000 американских военных, Окинава под управлением США.",
      "Договір 1951 року: американські війська лишаються в Японії й можуть придушувати в ній заворушення, але США не зобов'язані її захищати; прем'єр Кісі домагається перегляду. Лишаються близько 77 000 американських військових, Окінава під управлінням США.",
    ),
  },
  usKorea("70,000"),
  {
    id: "us-roc",
    name: L("US–Republic of China Mutual Defense Treaty", "Американо-тайваньский договор о взаимной обороне", "Американо-тайванський договір про взаємну оборону"),
    members: ["usa", "taiwan"],
    since: "1954-12-02",
    terms: L(
      "The US defends Taiwan and the Pescadores; the Seventh Fleet patrols the strait. Kinmen and Matsu, shelled from the mainland, are covered only by the Formosa Resolution of 1955.",
      "США защищают Тайвань и Пэнхуледао; Седьмой флот патрулирует пролив. Цзиньмэнь и Мацзу, которые обстреливают с материка, прикрыты лишь Формозской резолюцией 1955 года.",
      "США захищають Тайвань і Пенху; Сьомий флот патрулює протоку. Цзіньмень і Мацзу, які обстрілюють з материка, прикриті лише Формозькою резолюцією 1955 року.",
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
  {
    id: "sino-soviet",
    name: L("Sino-Soviet Treaty of Friendship", "Советско-китайский договор о дружбе", "Радянсько-китайський договір про дружбу"),
    members: ["ussr", "china"],
    since: "1950-02-14",
    terms: L(
      "Mutual defence against Japan or any state allied with it. Soviet engineers build China's industry; on 15 October Moscow is to promise Beijing a sample atomic bomb. Mao resents Khrushchev's attack on Stalin.",
      "Взаимная оборона против Японии или любого её союзника. Советские инженеры строят промышленность Китая; 15 октября Москва должна пообещать Пекину образец атомной бомбы. Мао недоволен разоблачением Сталина Хрущёвым.",
      "Взаємна оборона проти Японії чи будь-якого її союзника. Радянські інженери будують промисловість Китаю; 15 жовтня Москва має пообіцяти Пекіну зразок атомної бомби. Мао невдоволений викриттям Сталіна Хрущовим.",
    ),
  },
  {
    id: "geneva-1954",
    kind: "pact",
    name: L("Geneva Accords on Indochina", "Женевские соглашения по Индокитаю", "Женевські угоди щодо Індокитаю"),
    members: ["north-vietnam", "france", "uk", "ussr", "china", "laos", "cambodia"],
    since: "1954-07-21",
    terms: L(
      "Vietnam divided at the 17th parallel pending elections in 1956, which Saigon refused to hold; no new foreign troops or bases in Indochina. A commission of India, Poland and Canada watches.",
      "Вьетнам разделён по 17-й параллели до выборов 1956 года, которые Сайгон отказался проводить; никаких новых иностранных войск и баз в Индокитае. Наблюдает комиссия Индии, Польши и Канады.",
      "В'єтнам поділено по 17-й паралелі до виборів 1956 року, які Сайгон відмовився проводити; жодних нових іноземних військ і баз в Індокитаї. Наглядає комісія Індії, Польщі та Канади.",
    ),
  },
  {
    id: "berlin",
    kind: "pact",
    name: L("Four-power status of Berlin", "Четырёхсторонний статус Берлина", "Чотиристоронній статус Берліна"),
    members: ["usa", "ussr", "uk", "france"],
    since: "1945-06-05",
    terms: L(
      "The four powers keep their rights over Berlin; the sector border is still open, and East Germans leave for the West through it by the hundred thousand a year. West Berlin is an enclave the map draws with the GDR.",
      "Четыре державы сохраняют права в Берлине; граница секторов ещё открыта, и через неё на Запад уходят сотни тысяч восточных немцев в год. Западный Берлин – анклав, который карта рисует вместе с ГДР.",
      "Чотири держави зберігають права в Берліні; межа секторів ще відкрита, і через неї на Захід ідуть сотні тисяч східних німців на рік. Західний Берлін – анклав, який мапа малює разом з НДР.",
    ),
  },
  {
    id: "austrian-state-treaty",
    kind: "pact",
    name: L("Austrian State Treaty", "Государственный договор о восстановлении Австрии", "Державний договір про відновлення Австрії"),
    members: ["austria", "usa", "ussr", "uk", "france"],
    since: "1955-05-15",
    terms: L(
      "Austria free and whole again, the occupation ended; it declared itself permanently neutral and may not unite with Germany.",
      "Австрия снова свободна и едина, оккупация окончена; она объявила себя постоянно нейтральной и не может объединиться с Германией.",
      "Австрія знову вільна й єдина, окупацію закінчено; вона оголосила себе постійно нейтральною й не може об'єднатися з Німеччиною.",
    ),
  },
  {
    id: "balkan-pact",
    kind: "pact",
    name: L("Balkan Pact", "Балканский пакт", "Балканський пакт"),
    members: ["yugoslavia", "greece", "turkey"],
    since: "1954-08-09",
    terms: L(
      "Tito's alliance with two NATO members against an attack from the Soviet bloc; it has gone quiet since Belgrade made up with Moscow and Greece and Turkey fell out over Cyprus.",
      "Союз Тито с двумя членами НАТО против нападения советского блока; он затих, с тех пор как Белград помирился с Москвой, а Греция и Турция поссорились из-за Кипра.",
      "Союз Тіто з двома членами НАТО проти нападу радянського блоку; він затих, відтоді як Белград помирився з Москвою, а Греція й Туреччина посварилися через Кіпр.",
    ),
  },
  {
    id: "ecsc",
    kind: "trade",
    name: L("European Coal and Steel Community", "Европейское объединение угля и стали", "Європейське об'єднання вугілля та сталі"),
    members: ["france", "west-germany", "italy", "netherlands", "belgium", "luxembourg"],
    since: "1952-07-23",
    terms: L(
      "A common market in coal and steel under a High Authority. The Six signed the Treaties of Rome in March 1957: the Common Market and Euratom begin on 1 January 1958.",
      "Общий рынок угля и стали под Высшим органом. В марте 1957 года шестёрка подписала Римские договоры: Общий рынок и Евратом начнут работу 1 января 1958 года.",
      "Спільний ринок вугілля та сталі під Вищим органом. У березні 1957 року шістка підписала Римські договори: Спільний ринок і Євратом почнуть роботу 1 січня 1958 року.",
    ),
  },
  {
    id: "comecon",
    kind: "trade",
    name: L("Comecon", "СЭВ", "РЕВ"),
    members: ["ussr", "poland", "czechoslovakia", "hungary", "romania", "bulgaria", "east-germany", "albania"],
    since: "1949-01-25",
    terms: L(
      "The Soviet bloc's economic council; since 1956 Moscow has softened its terms, after the risings in Poznań and Budapest.",
      "Экономический совет советского блока; после восстаний в Познани и Будапеште в 1956 году Москва смягчила условия.",
      "Економічна рада радянського блоку; після повстань у Познані й Будапешті 1956 року Москва пом'якшила умови.",
    ),
  },
  {
    id: "rio-pact",
    name: L("Rio Pact", "Пакт Рио", "Пакт Ріо"),
    members: RIO_1950,
    since: "1947-09-02",
    terms: L(
      "An attack on one American state is an attack on all; the US led the OAS against communism in Guatemala in 1954.",
      "Нападение на одно американское государство – нападение на всех; в 1954 году США повели ОАГ против коммунизма в Гватемале.",
      "Напад на одну американську державу – напад на всіх; 1954 року США повели ОАД проти комунізму в Гватемалі.",
    ),
  },
  arabLeague(
    ["egypt", "iraq", "jordan", "lebanon", "saudi-arabia", "syria", "yemen", "libya", "sudan"],
    L(
      "Divided: Nasser's Egypt and Syria against the Baghdad Pact's Iraq; King Hussein dismissed his pro-Nasser government in April and called on American help under the Eisenhower Doctrine.",
      "Расколота: Египет Насера и Сирия против Ирака из Багдадского пакта; король Хусейн в апреле отправил в отставку пронасеровское правительство и призвал помощь США по доктрине Эйзенхауэра.",
      "Розколота: Єгипет Насера й Сирія проти Іраку з Багдадського пакту; король Хусейн у квітні відправив у відставку пронасерівський уряд і покликав допомогу США за доктриною Ейзенгауера.",
    ),
  ),
  {
    id: "commonwealth",
    kind: "organization",
    name: L("Commonwealth of Nations", "Содружество наций", "Співдружність націй"),
    members: ["uk", "canada", "australia", "new-zealand", "south-africa", "india", "pakistan", "ceylon", "ghana", "malaysia"],
    since: "1931-12-11",
    terms: L(
      "Britain and its former dominions and colonies; Ghana and Malaya joined this year on independence. Suez split it: India, Pakistan and Canada condemned the British landing.",
      "Британия и её бывшие доминионы и колонии; Гана и Малайя вступили в этом году с независимостью. Суэц расколол его: Индия, Пакистан и Канада осудили британскую высадку.",
      "Британія та її колишні домініони й колонії; Гана й Малая вступили цього року з незалежністю. Суец розколов його: Індія, Пакистан і Канада засудили британську висадку.",
    ),
  },
  coe(
    ["austria", "belgium", "denmark", "france", "west-germany", "greece", "iceland", "ireland", "italy", "luxembourg", "netherlands", "norway", "sweden", "turkey", "uk"],
    L(
      "The European Convention on Human Rights and its commission in Strasbourg; Western Europe's democracies only.",
      "Европейская конвенция о защите прав человека и её комиссия в Страсбурге; только демократии Западной Европы.",
      "Європейська конвенція з прав людини та її комісія в Страсбурзі; лише демократії Західної Європи.",
    ),
  ),
  {
    ...montreuxModern,
    members: ["turkey", "uk", "france", "ussr", "bulgaria", "romania", "greece", "yugoslavia", "japan", "australia"],
  },
  angloPortuguese(
    L(
      " India presses Portugal over Goa, and Lisbon asks London what the alliance is worth.",
      " Индия давит на Португалию из-за Гоа, а Лиссабон спрашивает Лондон, чего стоит союз.",
      " Індія тисне на Португалію через Гоа, а Лісабон питає Лондон, чого вартий союз.",
    ),
  ),
];
