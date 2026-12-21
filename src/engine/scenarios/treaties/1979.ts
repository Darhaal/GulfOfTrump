import type { AllianceSeed, Localized } from "../../types";
import { angloPortuguese, arabLeague, asean, chinaDprk, L, montreuxModern, NONE, opec, RIO_1950, usJapan, usKorea } from "./shared";

// ---- 25 December 1979

export const TERMS_1979: Record<string, Localized> = {
  un: L(
    "The Charter of 1945; the General Assembly will condemn the Soviet intervention in Afghanistan by 104 votes in January, while the Soviet veto blocks the Security Council. The Assembly gave Cambodia's seat to the Khmer Rouge's Democratic Kampuchea, not the Vietnamese-installed government.",
    "Устав 1945 года; в январе Генеральная Ассамблея 104 голосами осудит советское вмешательство в Афганистан, а советское вето блокирует Совет Безопасности. Место Камбоджи Ассамблея оставила за Демократической Кампучией красных кхмеров, а не за правительством, поставленным Вьетнамом.",
    "Статут 1945 року; у січні Генеральна Асамблея 104 голосами засудить радянське втручання в Афганістан, а радянське вето блокує Раду Безпеки. Місце Камбоджі Асамблея залишила за Демократичною Кампучією червоних кхмерів, а не за урядом, поставленим В'єтнамом.",
  ),
  nato: L(
    "Article 5: an attack on one member is an attack on all. On 12 December NATO decided on the 'double track': 572 Pershing II and cruise missiles in Western Europe from 1983 unless the Soviets withdraw their SS-20s.",
    "Статья 5: нападение на одного члена – нападение на всех. 12 декабря НАТО приняло «двойное решение»: 572 «Першинга-2» и крылатые ракеты в Западной Европе с 1983 года, если Советы не уберут свои СС-20.",
    "Стаття 5: напад на одного члена – напад на всіх. 12 грудня НАТО ухвалило «подвійне рішення»: 572 «Першинги-2» і крилаті ракети в Західній Європі з 1983 року, якщо Совєти не приберуть свої СС-20.",
  ),
  "warsaw-pact": L(
    "Mutual defence under a Soviet unified command; the SS-20s aimed at Western Europe are its newest weapon. Romania refused to raise its arms spending.",
    "Взаимная оборона под единым советским командованием; ракеты СС-20, нацеленные на Западную Европу, – его новейшее оружие. Румыния отказалась повышать военные расходы.",
    "Взаємна оборона під єдиним радянським командуванням; ракети СС-20, націлені на Західну Європу, – його найновіша зброя. Румунія відмовилася підвищувати військові видатки.",
  ),
};

export const TREATIES_1979: AllianceSeed[] = [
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
  usJapan("46,000"),
  usKorea("39,000"),
  {
    id: "us-roc",
    name: L("US–Republic of China Mutual Defense Treaty", "Американо-тайваньский договор о взаимной обороне", "Американо-тайванський договір про взаємну оборону"),
    members: ["usa", "taiwan"],
    since: "1954-12-02",
    until: "1980-01-01",
    terms: L(
      "Ending on 1 January 1980: Washington recognised Beijing a year ago; the Taiwan Relations Act keeps arms sales and an unofficial tie.",
      "Истекает 1 января 1980 года: Вашингтон признал Пекин год назад; Закон об отношениях с Тайванем сохраняет поставки оружия и неофициальную связь.",
      "Спливає 1 січня 1980 року: Вашингтон визнав Пекін рік тому; Закон про відносини з Тайванем зберігає постачання зброї та неофіційний зв'язок.",
    ),
  },
  {
    id: "us-philippines",
    name: L("US–Philippines Mutual Defense Treaty", "Договор о взаимной обороне США и Филиппин", "Договір про взаємну оборону США та Філіппін"),
    members: ["usa", "philippines"],
    since: "1951-08-30",
    terms: L(
      "Mutual defence in the Pacific; a new agreement this year kept Clark and Subic Bay for the US.",
      "Взаимная оборона на Тихом океане; новое соглашение этого года сохранило за США Кларк и Субик-Бей.",
      "Взаємна оборона на Тихому океані; нова угода цього року зберегла за США Кларк і Субік-Бей.",
    ),
  },
  chinaDprk,
  {
    id: "sino-soviet",
    kind: "pact",
    name: L("Sino-Soviet Treaty of Friendship", "Советско-китайский договор о дружбе", "Радянсько-китайський договір про дружбу"),
    members: ["ussr", "china"],
    since: "1950-02-14",
    until: "1980-04-11",
    terms: L(
      "China gave notice in April 1979 that it will lapse in April 1980; Beijing calls Moscow the greatest threat to peace.",
      "В апреле 1979 года Китай уведомил, что не продлит договор после апреля 1980 года; Пекин называет Москву главной угрозой миру.",
      "У квітні 1979 року Китай повідомив, що не продовжить договір після квітня 1980 року; Пекін називає Москву головною загрозою миру.",
    ),
  },
  {
    id: "soviet-afghan",
    kind: "pact",
    name: L("Soviet–Afghan Treaty of Friendship", "Советско-афганский договор о дружбе", "Радянсько-афганський договір про дружбу"),
    members: ["ussr", "afghanistan"],
    since: "1978-12-05",
    terms: L(
      "Friendship, good-neighbourliness and co-operation; its fourth article lets the two take measures to ensure each other's security – Moscow's legal ground for sending its army.",
      "Дружба, добрососедство и сотрудничество; его четвёртая статья позволяет сторонам принимать меры для обеспечения безопасности друг друга – правовое основание Москвы для ввода войск.",
      "Дружба, добросусідство й співпраця; його четверта стаття дозволяє сторонам вживати заходів для забезпечення безпеки одна одної – правова підстава Москви для введення військ.",
    ),
  },
  {
    id: "soviet-vietnamese",
    kind: "pact",
    name: L("Soviet–Vietnamese Treaty of Friendship", "Советско-вьетнамский договор о дружбе", "Радянсько-в'єтнамський договір про дружбу"),
    members: ["ussr", "vietnam"],
    since: "1978-11-03",
    terms: L(
      "Consultation and 'effective measures' if either is threatened; signed before Vietnam invaded Cambodia, it held China's punitive war in February to a month.",
      "Консультации и «эффективные меры» при угрозе одной из сторон; подписан перед вторжением Вьетнама в Камбоджу и удержал карательную войну Китая в феврале в пределах месяца.",
      "Консультації та «ефективні заходи» в разі загрози одній зі сторін; підписаний перед вторгненням В'єтнаму до Камбоджі й утримав каральну війну Китаю в лютому в межах місяця.",
    ),
  },
  {
    id: "soviet-ethiopian",
    kind: "pact",
    name: L("Soviet–Ethiopian Treaty of Friendship", "Советско-эфиопский договор о дружбе", "Радянсько-ефіопський договір про дружбу"),
    members: ["ussr", "ethiopia"],
    since: "1978-11-20",
    terms: L(
      "Soviet arms and Cuban troops won the Ogaden war for Mengistu in 1978; the treaty binds them to his revolution.",
      "Советское оружие и кубинские войска выиграли для Менгисту огаденскую войну в 1978 году; договор привязывает их к его революции.",
      "Радянська зброя та кубинські війська виграли для Менгісту огаденську війну 1978 року; договір прив'язує їх до його революції.",
    ),
  },
  {
    id: "indo-soviet",
    kind: "pact",
    name: L("Indo-Soviet Treaty of Friendship", "Советско-индийский договор о дружбе", "Радянсько-індійський договір про дружбу"),
    members: ["ussr", "india"],
    since: "1971-08-09",
    terms: L("Consultation and no help to the other's enemy.", "Консультации и никакой помощи врагу другой стороны.", "Консультації й жодної допомоги ворогові іншої сторони."),
  },
  {
    id: "soviet-iraqi",
    kind: "pact",
    name: L("Soviet–Iraqi Treaty of Friendship", "Советско-иракский договор о дружбе", "Радянсько-іракський договір про дружбу"),
    members: ["ussr", "iraq"],
    since: "1972-04-09",
    terms: L(
      "Friendship and Soviet arms; Saddam Hussein has cooled toward Moscow and buys French aircraft.",
      "Дружба и советское оружие; Саддам Хусейн охладел к Москве и покупает французские самолёты.",
      "Дружба й радянська зброя; Саддам Хусейн охолов до Москви й купує французькі літаки.",
    ),
  },
  {
    id: "egypt-israel",
    kind: "pact",
    name: L("Egypt–Israel Peace Treaty", "Египетско-израильский мирный договор", "Єгипетсько-ізраїльський мирний договір"),
    members: ["egypt", "israel"],
    since: "1979-03-26",
    terms: L(
      "Peace and recognition after Camp David: Israel leaves the Sinai in stages by April 1982, Egypt lets Israeli ships through the canal. The Arab League has expelled Egypt for it.",
      "Мир и признание после Кэмп-Дэвида: Израиль поэтапно уходит с Синая к апрелю 1982 года, Египет пропускает израильские суда через канал. За это Лига арабских государств исключила Египет.",
      "Мир і визнання після Кемп-Девіда: Ізраїль поетапно йде із Синаю до квітня 1982 року, Єгипет пропускає ізраїльські судна через канал. За це Ліга арабських держав виключила Єгипет.",
    ),
  },
  {
    id: "salt",
    kind: "pact",
    name: L("SALT II", "ОСВ-2", "ОСО-2"),
    members: ["usa", "ussr"],
    since: "1979-06-18",
    terms: L(
      "Signed by Carter and Brezhnev in Vienna: 2,400 strategic launchers each, falling to 2,250. The Senate has not ratified it, and Afghanistan will bury it.",
      "Подписан Картером и Брежневым в Вене: по 2400 стратегических носителей с сокращением до 2250. Сенат его не ратифицировал, и Афганистан его похоронит.",
      "Підписаний Картером і Брежнєвим у Відні: по 2400 стратегічних носіїв зі скороченням до 2250. Сенат його не ратифікував, і Афганістан його поховає.",
    ),
  },
  {
    id: "helsinki",
    kind: "organization",
    name: L("Helsinki Final Act (CSCE)", "Хельсинкский заключительный акт (СБСЕ)", "Гельсінський заключний акт (НБСЄ)"),
    members: [
      "usa", "canada", "ussr", "uk", "france", "west-germany", "east-germany", "italy", "spain", "portugal", "greece", "turkey", "poland",
      "czechoslovakia", "hungary", "romania", "bulgaria", "yugoslavia", "austria", "switzerland", "sweden", "finland", "norway", "denmark",
      "netherlands", "belgium", "luxembourg", "ireland", "iceland", "cyprus", "malta",
    ],
    since: "1975-08-01",
    terms: L(
      "Europe's borders are inviolable and human rights a common concern; dissidents from Moscow to Prague hold their governments to it.",
      "Границы Европы нерушимы, а права человека – общее дело; диссиденты от Москвы до Праги ловят свои правительства на слове.",
      "Кордони Європи непорушні, а права людини – спільна справа; дисиденти від Москви до Праги ловлять свої уряди на слові.",
    ),
  },
  {
    id: "eec",
    kind: "trade",
    name: L("European Economic Community", "Европейское экономическое сообщество", "Європейська економічна спільнота"),
    members: ["france", "west-germany", "italy", "netherlands", "belgium", "luxembourg", "uk", "ireland", "denmark"],
    since: "1958-01-01",
    terms: L(
      "Nine members, the European Monetary System since March 1979, the first direct elections to the European Parliament in June; Greece joins in 1981.",
      "Девять членов, Европейская валютная система с марта 1979 года, первые прямые выборы в Европарламент в июне; Греция вступит в 1981 году.",
      "Дев'ять членів, Європейська валютна система з березня 1979 року, перші прямі вибори до Європарламенту в червні; Греція вступить 1981 року.",
    ),
  },
  {
    id: "comecon",
    kind: "trade",
    name: L("Comecon", "СЭВ", "РЕВ"),
    members: ["ussr", "poland", "czechoslovakia", "hungary", "romania", "bulgaria", "east-germany", "mongolia", "cuba", "vietnam"],
    since: "1949-01-25",
    terms: L(
      "The Soviet bloc's division of labour; Poland is deep in Western debt, and Soviet oil is no longer cheap.",
      "Разделение труда в советском блоке; Польша глубоко в долгах перед Западом, а советская нефть больше не дешёвая.",
      "Поділ праці в радянському блоці; Польща глибоко в боргах перед Заходом, а радянська нафта вже не дешева.",
    ),
  },
  {
    id: "lancaster-house",
    kind: "pact",
    name: L("Lancaster House Agreement", "Ланкастер-хаусское соглашение", "Ланкастер-гаузька угода"),
    members: ["uk", "rhodesia", "zanu"],
    since: "1979-12-21",
    terms: L(
      "Signed four days ago: a ceasefire from 28 December, the guerrillas gathered in assembly points under a Commonwealth force, elections in February under the British governor, then independence as Zimbabwe.",
      "Подписано четыре дня назад: прекращение огня с 28 декабря, партизаны собираются в пунктах сбора под охраной сил Содружества, выборы в феврале под властью британского губернатора, затем независимость под именем Зимбабве.",
      "Підписано чотири дні тому: припинення вогню з 28 грудня, партизани збираються в пунктах збору під охороною сил Співдружності, вибори в лютому під владою британського губернатора, потім незалежність під назвою Зімбабве.",
    ),
  },
  arabLeague(
    ["iraq", "jordan", "lebanon", "saudi-arabia", "syria", "north-yemen", "south-yemen", "libya", "sudan", "morocco", "tunisia", "kuwait", "algeria", "united-arab-emirates", "qatar", "bahrain", "oman", "mauritania", "somalia", "djibouti"],
    L(
      "Without Egypt, suspended and moved from Cairo to Tunis after its peace with Israel; Iraq and Syria lead the 'Steadfastness Front'.",
      "Без Египта, исключённого после мира с Израилем; штаб-квартира перенесена из Каира в Тунис, Ирак и Сирия возглавляют «Фронт стойкости».",
      "Без Єгипту, виключеного після миру з Ізраїлем; штаб-квартиру перенесено з Каїра до Тунісу, Ірак і Сирія очолюють «Фронт стійкості».",
    ),
  ),
  opec(
    ["iran", "iraq", "kuwait", "saudi-arabia", "venezuela", "indonesia", "libya", "qatar", "united-arab-emirates", "algeria", "nigeria", "ecuador", "gabon"],
    L(
      "Iran's revolution has cut its output by half and sent the price past thirty dollars; the Caracas meeting this month failed to agree on a single price.",
      "Иранская революция вдвое урезала его добычу и подняла цену выше тридцати долларов; встреча в Каракасе в этом месяце не договорилась о единой цене.",
      "Іранська революція вдвічі урізала його видобуток і підняла ціну понад тридцять доларів; зустріч у Каракасі цього місяця не домовилася про єдину ціну.",
    ),
  ),
  {
    id: "oau",
    kind: "organization",
    name: L("Organisation of African Unity", "Организация африканского единства", "Організація африканської єдності"),
    members: [
      "algeria", "angola", "benin", "botswana", "burkina-faso", "burundi", "cameroon", "central-african-republic", "chad", "congo", "dr-congo",
      "egypt", "equatorial-guinea", "ethiopia", "gabon", "gambia", "ghana", "guinea", "guinea-bissau", "ivory-coast", "kenya", "lesotho",
      "liberia", "libya", "madagascar", "malawi", "mali", "mauritania", "morocco", "mozambique", "niger", "nigeria", "rwanda", "senegal",
      "sierra-leone", "somalia", "sudan", "swaziland", "tanzania", "togo", "tunisia", "uganda", "zambia",
    ],
    since: "1963-05-25",
    terms: L(
      "Divided over the Western Sahara, where most members back Polisario's republic against Morocco, and over Tanzania's overthrow of Idi Amin.",
      "Расколота из-за Западной Сахары, где большинство поддерживает республику Полисарио против Марокко, и из-за свержения Иди Амина Танзанией.",
      "Розколота через Західну Сахару, де більшість підтримує республіку Полісаріо проти Марокко, і через повалення Іді Аміна Танзанією.",
    ),
  },
  asean(
    ["indonesia", "malaysia", "philippines", "singapore", "thailand"],
    L(
      "Five states standing together against Vietnam's occupation of Cambodia; Thailand takes in the refugees and the Khmer Rouge's remnants.",
      "Пять государств вместе против вьетнамской оккупации Камбоджи; Таиланд принимает беженцев и остатки красных кхмеров.",
      "П'ять держав разом проти в'єтнамської окупації Камбоджі; Таїланд приймає біженців і рештки червоних кхмерів.",
    ),
  ),
  {
    id: "non-aligned",
    kind: "organization",
    name: L("Non-Aligned Movement", "Движение неприсоединения", "Рух неприєднання"),
    members: [
      "yugoslavia", "india", "egypt", "indonesia", "algeria", "cuba", "sri-lanka", "afghanistan", "iraq", "syria", "libya", "tanzania", "zambia",
      "ethiopia", "somalia", "sudan", "morocco", "tunisia", "saudi-arabia", "kuwait", "burma", "nepal", "cyprus", "malaysia", "singapore",
      "bangladesh", "nigeria", "iran", "pakistan", "nicaragua", "vietnam", "laos", "angola", "mozambique",
    ],
    since: "1961-09-01",
    terms: L(
      "Castro chaired its Havana summit in September and leans it toward Moscow; Burma walked out, and Afghanistan will split it.",
      "Кастро председательствовал на его саммите в Гаване в сентябре и тянет его к Москве; Бирма вышла, а Афганистан его расколет.",
      "Кастро головував на його саміті в Гавані у вересні й тягне його до Москви; Бірма вийшла, а Афганістан його розколе.",
    ),
  },
  {
    id: "commonwealth",
    kind: "organization",
    name: L("Commonwealth of Nations", "Содружество наций", "Співдружність націй"),
    members: [
      "uk", "canada", "australia", "new-zealand", "india", "bangladesh", "sri-lanka", "malaysia", "singapore", "nigeria", "ghana", "kenya",
      "tanzania", "uganda", "zambia", "malawi", "sierra-leone", "cyprus", "jamaica", "trinidad-and-tobago", "bahamas", "botswana", "lesotho",
      "swaziland", "gambia", "guyana", "fiji", "papua-new-guinea",
    ],
    since: "1931-12-11",
    terms: L(
      "Its Lusaka meeting in August set Thatcher on the road to Lancaster House; a Commonwealth force will watch Rhodesia's ceasefire.",
      "Его встреча в Лусаке в августе вывела Тэтчер на путь к Ланкастер-хаусу; силы Содружества будут следить за перемирием в Родезии.",
      "Його зустріч у Лусаці в серпні вивела Тетчер на шлях до Ланкастер-гаузу; сили Співдружності стежитимуть за перемир'ям у Родезії.",
    ),
  },
  {
    id: "rio-pact",
    name: L("Rio Pact", "Пакт Рио", "Пакт Ріо"),
    members: RIO_1950.filter((m) => m !== "cuba"),
    since: "1947-09-02",
    terms: L(
      "An attack on one American state is an attack on all; the Sandinistas' Nicaragua stays in it for now.",
      "Нападение на одно американское государство – нападение на всех; сандинистская Никарагуа пока остаётся в пакте.",
      "Напад на одну американську державу – напад на всіх; сандиністська Нікарагуа поки лишається в пакті.",
    ),
  },
  {
    ...montreuxModern,
    members: ["turkey", "uk", "france", "ussr", "bulgaria", "romania", "greece", "yugoslavia", "japan", "australia"],
  },
  angloPortuguese(NONE),
];
