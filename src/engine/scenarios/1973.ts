import type { Scenario } from "../types";
import { ADEN, all, CZECHOSLOVAK, EAST_GERMAN, L, MODERN, seed, SOVIET, vietnamWarGoal, YUGOSLAV } from "./coldwar";
import { TERMS_1973, TREATIES_1973 } from "./treaties/1973";
import { withTreaties } from "./treaties/shared";
import { SCENARIO_TITLES } from "./titles";

const COMMUNIST = L("One-party communist state", "Однопартийное коммунистическое государство", "Однопартійна комуністична держава");
const PEOPLES_REPUBLIC = L("People's republic", "Народная республика", "Народна республіка");
const JUNTA = L("Military government", "Военное правительство", "Військовий уряд");
const PARLIAMENTARY = L("Parliamentary republic", "Парламентская республика", "Парламентська республіка");
const MONARCHY = L("Constitutional monarchy", "Конституционная монархия", "Конституційна монархія");
const PRESIDENTIAL = L("Presidential republic", "Президентская республика", "Президентська республіка");
const ONE_PARTY = L("One-party republic", "Однопартийная республика", "Однопартійна республіка");
const ABSOLUTE = L("Absolute monarchy", "Абсолютная монархия", "Абсолютна монархія");
const DOMINION = L("Parliamentary monarchy of the Commonwealth", "Парламентская монархия Содружества", "Парламентська монархія Співдружності");
const INSURGENCY = L("Liberation movement at war", "Освободительное движение в войне", "Визвольний рух у війні");

/** The provinces of the map north of the 17th parallel (the line runs through the north-central coast, held by the North). */
const NORTH_VIETNAM = ["vn-tay-bac", "vn-ong-bac", "vn-northeast-vietnam", "vn-ong-b-c", "vn-ong-bang-song-hong", "vn-red-river-delta", "vn-bac-trung-bo"];

// The lines of the model's background that the date and its eve share.
const MIDEAST_1973 = `The Middle East since the Six-Day War (June 1967): Israel holds the Sinai to the Suez Canal, the Gaza Strip, the West Bank with East Jerusalem and the Golan Heights. The Suez Canal has been closed since 1967; the War of Attrition along it ended with a ceasefire in August 1970. Israel's line on the canal is the Bar-Lev Line, a chain of strongpoints behind a sand rampart; on the Golan, an anti-tank ditch and two brigades. Egypt (Anwar Sadat, president since Nasser's death in 1970) expelled most of its Soviet advisers in July 1972 but keeps Soviet arms: SA-2, SA-3 and mobile SA-6 missiles, Sagger anti-tank missiles and bridging equipment. Syria (Hafez al-Assad) is armed by Moscow too. Saudi Arabia (King Faisal) has warned Washington that oil may be used as a weapon. Israel (Golda Meir; Moshe Dayan at defence; David Elazar chief of staff) trusts in "the concept": Egypt will not attack until it has the aircraft to strike Israel's airfields. Jordan (King Hussein) stayed out of war since Black September (1970). Lebanon shelters the PLO (Yasser Arafat) after its expulsion from Jordan. Iraq (al-Bakr, with Saddam Hussein as vice-president) nationalised its oil in 1972. Iran (the Shah) is America's policeman of the Gulf, its troops helping Sultan Qaboos against the Dhofar rebels in Oman. Libya's Gaddafi took the Aouzou Strip of Chad this year.`;
const POWERS_1973 = `The United States: President Richard Nixon, re-elected in a landslide in 1972, is sinking in the Watergate affair (the Senate hearings ran all summer; the special prosecutor wants the White House tapes); Vice-President Spiro Agnew is under investigation for bribery; Henry Kissinger became Secretary of State on 22 September and remains National Security Adviser. The last US troops left Vietnam in March under the Paris Peace Accords of 27 January; Congress cut off funds for bombing in Indochina from 15 August. The dollar floats since the end of Bretton Woods (1971–73). Détente: Nixon visited Beijing and Moscow in 1972; SALT I and the ABM Treaty were signed; Brezhnev visited the US in June 1973; the Conference on Security and Co-operation in Europe opened in Helsinki in July. The Soviet Union: Leonid Brezhnev, General Secretary, with Kosygin as premier, Podgorny as head of state, Gromyko abroad and Grechko at defence; Soviet Jews press to emigrate. China: Mao Zedong is old and ill; Zhou Enlai governs, Deng Xiaoping was restored as vice-premier in April; the Gang of Four leads the radicals; China and the Soviet Union have been enemies since the border war of 1969. Western Europe: the EEC took in Britain, Ireland and Denmark in January; Edward Heath's Britain faces the miners; Willy Brandt's Ostpolitik made treaties with Moscow, Warsaw and East Germany, and both Germanys joined the UN on 18 September; Georges Pompidou is gravely ill. Japan (Kakuei Tanaka) imports nearly all its oil.`;
const WORLD_1973 = `Indochina: despite the Paris Accords, North Vietnamese troops (about 150,000) stay in the South and the war goes on at a lower level; President Thieu holds the cities and most of the people; the Provisional Revolutionary Government holds pockets in the Central Highlands, along the Cambodian border and in the Mekong Delta. In Cambodia Lon Nol's Khmer Republic holds Phnom Penh and the provincial towns against the Khmer Rouge, who hold most of the countryside; American bombing ended on 15 August. In Laos a ceasefire since February; a coalition government with the Pathet Lao is being negotiated. Africa: Portugal (Marcelo Caetano) fights three colonial wars with 150,000 troops – in Angola (MPLA, FNLA, UNITA), Mozambique (FRELIMO, strong in Cabo Delgado, Niassa and Tete) and Guinea (the PAIGC, which holds much of the countryside and declared the Republic of Guinea-Bissau on 24 September; its founder Amílcar Cabral was murdered in January); discontented young officers have begun to meet as the Captains' Movement. Rhodesia (Ian Smith) faces ZANU's guerrillas in the north-east since December 1972; South Africa (Vorster) helps both. Ethiopia's old emperor faces famine in Wollo and the Eritrean fronts. Latin America: in Chile General Augusto Pinochet's junta overthrew Salvador Allende on 11 September and rules by terror; Juan Perón won Argentina's election on 23 September and takes office on 12 October; Uruguay's parliament was closed in June. Asia: India (Indira Gandhi) is supreme after the 1971 war that made Bangladesh; Pakistan (Bhutto) is rebuilding; the Shah and Saudi Arabia lead OPEC, which meets the oil companies in Vienna on 8 October to demand a higher price. Europe: Greece's junta under Papadopoulos is crumbling; Spain's Franco is 80, with Admiral Carrero Blanco as prime minister.`;

const CONTESTED: Record<string, string> = {
  "eg-north-sinai": "egypt",
  "eg-south-sinai": "egypt",
  "il-northern-p2": "syria",
  "vn-quang-tri": "north-vietnam",
  "vn-thua-thien-hue": "north-vietnam",
  "vn-tay-nguyen": "viet-cong",
  "vn-quang-nam": "viet-cong",
  "vn-ong-nam-bo": "viet-cong",
  "vn-ong-bang-song-cuu-long": "viet-cong",
  "vn-hau-giang": "viet-cong",
  "kh-kampong-thom": "khmer-rouge",
  "kh-kampong-cham": "khmer-rouge",
  "kh-siem-reap": "khmer-rouge",
  "kh-kampong-chhnang": "khmer-rouge",
  "kh-takeo": "khmer-rouge",
  "kh-kampot": "khmer-rouge",
  "kh-prey-veng": "khmer-rouge",
  "kh-kandal": "khmer-rouge",
  "la-salavan": "pathet-lao",
  "la-savannakhet": "pathet-lao",
  "la-khammouane": "pathet-lao",
  "ao-moxico": "mpla",
  "ao-uige": "mpla",
  "ao-cabinda": "mpla",
  "mz-cabo-delgado": "frelimo",
  "mz-niassa": "frelimo",
  "mz-tete": "frelimo",
  "gw-gabu": "paigc",
  "gw-bafata": "paigc",
  "gw-tombali": "paigc",
  "gw-oio": "paigc",
  "gw-cacheu": "paigc",
  "gw-quinara": "paigc",
  "zw-mashonaland-central": "zanu",
  "er-northern-red-sea": "eplf",
  "er-anseba": "eplf",
  "er-gash-barka": "eplf",
};
const HELD: Record<string, number> = {
  "eg-north-sinai": 8,
  "eg-south-sinai": 3,
  "il-northern-p2": 35,
  "vn-quang-tri": 60,
  "vn-thua-thien-hue": 20,
  "vn-tay-nguyen": 30,
  "vn-quang-nam": 25,
  "vn-ong-nam-bo": 25,
  "vn-ong-bang-song-cuu-long": 25,
  "vn-hau-giang": 30,
  "kh-kampong-thom": 55,
  "kh-kampong-cham": 50,
  "kh-siem-reap": 45,
  "kh-kampong-chhnang": 40,
  "kh-takeo": 45,
  "kh-kampot": 45,
  "kh-prey-veng": 45,
  "kh-kandal": 25,
  "la-salavan": 50,
  "la-savannakhet": 40,
  "la-khammouane": 45,
  "ao-moxico": 30,
  "ao-uige": 20,
  "ao-cabinda": 10,
  "mz-cabo-delgado": 45,
  "mz-niassa": 40,
  "mz-tete": 35,
  // The PAIGC held the countryside and the Portuguese the towns: sources put its share of the colony between a third and two thirds (estimates).
  "gw-gabu": 60,
  "gw-bafata": 40,
  "gw-tombali": 75,
  "gw-oio": 55,
  "gw-cacheu": 25,
  "gw-quinara": 70,
  "zw-mashonaland-central": 20,
  "er-northern-red-sea": 30,
  "er-anseba": 35,
  "er-gash-barka": 25,
};
/** The fronts of the Yom Kippur War's first afternoon, which its eve has not. */
const BADR = ["eg-north-sinai", "eg-south-sinai", "il-northern-p2"];
const before = <T>(table: Record<string, T>) => Object.fromEntries(Object.entries(table).filter(([id]) => !BADR.includes(id)));

export const scenario1973: Scenario = {
  id: "1973",
  map: "world_1994",
  startDate: "1973-10-06",
  defaultStep: "month",
  title: SCENARIO_TITLES["1973"],
  tagline: {
    ru: "Египет и Сирия бьют в самый святой день еврейского года, и нефть арабов вот-вот станет оружием.",
    uk: "Єгипет і Сирія б'ють у найсвятіший день єврейського року, і нафта арабів от-от стане зброєю.",
    en: "Egypt and Syria strike on the holiest day of the Jewish year, and Arab oil is about to become a weapon.",
  },
  story: {
    ru: "В два часа дня 6 октября 1973 года, в Йом-Кипур, египетская артиллерия обрушивается на израильские укрепления вдоль Суэцкого канала, и тысячи солдат переправляются на резиновых лодках; водомёты размывают песчаный вал, сапёры наводят мосты. В тот же час сирийские танки идут на Голанские высоты. Израиль, чьи резервисты молятся в синагогах, застигнут врасплох: его разведка до последнего считала войну маловероятной. Ракетный зонтик советского производства прикрывает египтян от израильской авиации.\n\nС Шестидневной войны 1967 года Израиль держит Синай, Голаны, Западный берег и Газу. Президент Египта Анвар Садат, сменивший Насера, ведёт войну не ради победы, а чтобы сдвинуть мир с мёртвой точки; Сирия Хафеза Асада хочет вернуть Голаны. Саудовский король Фейсал предупредил, что нефть может стать оружием, а через два дня в Вене ОПЕК потребует у нефтяных компаний новых цен.\n\nВ Вашингтоне президент Никсон тонет в Уотергейте, и только что назначенный госсекретарь Киссинджер ведёт разрядку с Москвой. Советский Союз вооружил Египет и Сирию, но не хочет рисковать разрядкой. Мир за пределами Ближнего Востока неспокоен: Чили три недели живёт под хунтой Пиночета, Португалия воюет в трёх африканских колониях, в Индокитае после Парижских соглашений война продолжается без американцев. Чем кончится война на Синае, решит не только судьба Израиля, но и цена нефти во всём мире.",
    uk: "О другій годині дня 6 жовтня 1973 року, у Йом-Кіпур, єгипетська артилерія обрушується на ізраїльські укріплення вздовж Суецького каналу, і тисячі солдатів переправляються гумовими човнами; водомети розмивають піщаний вал, сапери наводять мости. Тієї ж години сирійські танки йдуть на Голанські висоти. Ізраїль, чиї резервісти моляться в синагогах, заскочений зненацька: його розвідка до останнього вважала війну малоймовірною. Ракетна парасолька радянського виробництва прикриває єгиптян від ізраїльської авіації.\n\nІз Шестиденної війни 1967 року Ізраїль тримає Синай, Голани, Західний берег і Газу. Президент Єгипту Анвар Садат, який змінив Насера, веде війну не заради перемоги, а щоб зрушити мир із мертвої точки; Сирія Хафеза Асада хоче повернути Голани. Саудівський король Фейсал попередив, що нафта може стати зброєю, а за два дні у Відні ОПЕК вимагатиме від нафтових компаній нових цін.\n\nУ Вашингтоні президент Ніксон тоне в Вотергейті, а щойно призначений держсекретар Кіссінджер веде розрядку з Москвою. Радянський Союз озброїв Єгипет і Сирію, але не хоче ризикувати розрядкою. Світ за межами Близького Сходу неспокійний: Чилі три тижні живе під хунтою Піночета, Португалія воює в трьох африканських колоніях, в Індокитаї після Паризьких угод війна триває без американців. Чим закінчиться війна на Синаї, вирішить не лише долю Ізраїлю, а й ціну нафти в усьому світі.",
    en: "At two in the afternoon on 6 October 1973, Yom Kippur, Egyptian guns open up on the Israeli strongpoints along the Suez Canal, and thousands of soldiers cross in rubber boats; water cannon wash breaches in the sand rampart and engineers throw bridges across. At the same hour Syrian tanks roll onto the Golan Heights. Israel, its reservists at prayer in the synagogues, is caught by surprise: its intelligence judged war unlikely to the last. A Soviet-made missile umbrella shields the Egyptians from the Israeli air force.\n\nSince the Six-Day War of 1967 Israel has held the Sinai, the Golan, the West Bank and Gaza. Egypt's president Anwar Sadat, Nasser's successor, fights not for victory but to break the deadlock; Hafez al-Assad's Syria wants the Golan back. King Faisal of Saudi Arabia has warned that oil may become a weapon, and in two days OPEC meets the oil companies in Vienna to demand new prices.\n\nIn Washington President Nixon is drowning in Watergate, and his new Secretary of State, Henry Kissinger, conducts détente with Moscow. The Soviet Union armed Egypt and Syria but does not want to risk détente. The world beyond the Middle East is restless: Chile has lived three weeks under Pinochet's junta, Portugal fights in three African colonies, and in Indochina the war goes on without the Americans after the Paris Accords. How the war in Sinai ends will decide not only Israel's fate but the price of oil everywhere.",
  },
  briefing: {
    ru: "6 октября 1973 года, Йом-Кипур. Египет форсирует Суэцкий канал, Сирия наступает на Голанах, израильские резервисты только начинают мобилизацию. Арабские нефтедобывающие страны готовы ответить Западу эмбарго, Никсон тонет в Уотергейте, СССР вооружает арабов, но держится за разрядку. Чили под хунтой Пиночета, Португалия воюет в Африке, в Индокитае война идёт без американцев. Победа, перемирие или нефтяной шок – решать вам.",
    uk: "6 жовтня 1973 року, Йом-Кіпур. Єгипет форсує Суецький канал, Сирія наступає на Голанах, ізраїльські резервісти тільки починають мобілізацію. Арабські нафтовидобувні країни готові відповісти Заходу ембарго, Ніксон тоне у Вотергейті, СРСР озброює арабів, але тримається за розрядку. Чилі під хунтою Піночета, Португалія воює в Африці, в Індокитаї війна триває без американців. Перемога, перемир'я чи нафтовий шок – вирішувати вам.",
    en: "6 October 1973, Yom Kippur. Egypt is crossing the Suez Canal, Syria attacks on the Golan, and Israel's reservists are only beginning to mobilise. The Arab oil producers stand ready to answer the West with an embargo; Nixon is drowning in Watergate; the Soviet Union arms the Arabs but clings to détente. Chile lives under Pinochet's junta, Portugal fights in Africa, and in Indochina the war goes on without the Americans. Victory, truce or an oil shock – it is yours to decide.",
  },
  context: `Date: Saturday 6 October 1973, Yom Kippur. At 14:00 Egypt and Syria attacked Israel together (Operation Badr). On the canal some 2,000 Egyptian guns fired, 32,000 infantry crossed in boats in the first wave, and water cannon cut breaches in the sand rampart for bridges; the Bar-Lev strongpoints hold about 450 men. On the Golan about 1,400 Syrian tanks attack 177 Israeli tanks; in the south of the Golan the Syrians break through toward the Jordan bridges. Israel began to call up its reserves only this morning, after warnings from Ashraf Marwan in London; Golda Meir refused a pre-emptive strike so as not to be seen as the aggressor. The Egyptian and Syrian SAM umbrellas cost the Israeli air force heavily. The Arab oil ministers meet in Kuwait on 16–17 October.
${MIDEAST_1973}
${POWERS_1973}
${WORLD_1973}
Real history for reference: Israel held the Golan, counter-attacked toward Damascus and, after the Egyptian armoured attack of 14 October failed, crossed the canal at Deversoir (15–16 October) and encircled the Egyptian Third Army; the US airlifted arms to Israel (Operation Nickel Grass) and the Soviets to the Arabs; Iraq and Jordan sent troops to Syria. The UN ceasefire (Resolution 338) came on 22 October and held from 25 October after a US nuclear alert. OPEC raised the posted price from $3 to $5.12 on 16 October; the Arab producers cut output and embargoed the US and the Netherlands from 17–20 October, and oil reached $11.65 in January 1974. Israel's election went on 31 December; Golda Meir resigned in April 1974; disengagement agreements with Egypt (January 1974) and Syria (May 1974). Portugal's Carnation Revolution came on 25 April 1974 and its colonies were free by 1975; Nixon resigned on 9 August 1974; Turkey invaded Cyprus in July 1974 after a Greek-backed coup; Haile Selassie was deposed in September 1974; Saigon fell on 30 April 1975, Phnom Penh on 17 April 1975 and Vientiane's Pathet Lao took power in December 1975; Franco died in November 1975; Sadat went to Jerusalem in November 1977 and signed the Camp David Accords in 1978. None of this is fixed.`,
  aliases: {},
  owners: {},
  // Every modern country given its owner of October 1973 (coldwar.ts): Bangladesh and the Gulf states free, Portugal's colonies at war, Rhodesia under
  // Smith, Spanish Sahara, Djibouti, Suriname and Papua New Guinea still ruled from Europe and Australia, Brunei and the last West Indian islands British.
  modernOwners: {
    ...MODERN,
    ...all("ussr", SOVIET),
    ...all("yugoslavia", YUGOSLAV),
    ...all("czechoslovakia", CZECHOSLOVAK),
    DEU: "west-germany",
    // The Spratlys on 6 October 1973: no clear holder, so the map's owner stands. "From 1971 to 1973, the Philippines began occupying five features and South Vietnam began occupying six" (Wikipedia: Territorial disputes in the
    // South China Sea); with Northeast Cay (1968, the list of maritime features) the Philippines has six too, and Taiwan holds Itu Aba, the largest. South Vietnam stations troops on the unoccupied islands from February 1974
    // (Operation Tran Hung Dao 48; its troops are absent from Spratly Island until 1974: Wikipedia, Spratly Island).
    PGA: "philippines",
    VNM: "south-vietnam",
    MMR: "burma",
    ERI: "ethiopia",
    SDS: "sudan",
    PSX: "jordan",
    ZWE: "rhodesia",
    YEM: "north-yemen",
    ...all("portugal", ["AGO", "MOZ", "GNB"]),
    ...all("uk", ["BRN", "BLZ", "ATG", "DMA", "GRD", "KNA", "LCA", "VCT", "SLB", "SYC"]),
    DJI: "france",
    SUR: "netherlands",
    PNG: "australia",
    NAM: "south-africa",
    // Free since 1965 (the Maldives), 1968 (Mauritius, Nauru).
    MDV: "maldives",
    MUS: "mauritius",
    NRU: "nauru",
  },
  provinceOwners: {
    ...all("east-germany", EAST_GERMAN),
    ...all("north-vietnam", NORTH_VIETNAM),
    // The Golan Heights (il-northern-p2, cut along Natural Earth's line out of Israel's Northern District): Syria's.
    "il-northern-p2": "syria",
    ...all("south-yemen", ADEN),
    "ps-gaza": "egypt",
    // Saguia el-Hamra and Río de Oro, which the map's Morocco includes, were Spanish Sahara until 1976.
    "ma-laayoune-boujdour-sakia-el-hamra": "spain",
    "ma-oued-ed-dahab": "spain",
    // Smara, in the map's Tan-Tan province, with them.
    "ma-guelmim-es-semara-tan-tan": "spain",
    // Hue and Quang Tri lie south of the 17th parallel (the Ben Hai river): South Vietnam's, though the source draws them with the North;
    // the Communists hold the north and west of both after the Easter Offensive of 1972.
    "vn-thua-thien-hue": "south-vietnam",
    "vn-quang-tri": "south-vietnam",
  },
  // What Israel has held since 1967; Libya's army in the Aouzou Strip of Chad's Tibesti (taken in 1972–73, held until 1994); the Pathet Lao's
  // north and east of Laos; the Khmer Rouge's north-east of Cambodia.
  provinceControllers: {
    "eg-north-sinai": "israel",
    "eg-south-sinai": "israel",
    "ps-west-bank": "israel",
    "ps-gaza": "israel",
    // The Golan Heights (il-northern-p2) and Quneitra, held until the disengagement of 1974.
    "il-northern-p2": "israel",
    "sy-quneitra": "israel",
    "td-tibesti": "libya",
    "la-phongsaly": "pathet-lao",
    "la-houaphanh": "pathet-lao",
    "la-houaphanh-p2": "pathet-lao",
    "la-xiangkhouang": "pathet-lao",
    "la-oudomxay": "pathet-lao",
    "la-sekong": "pathet-lao",
    "la-sekong-p2": "pathet-lao",
    "la-attapeu": "pathet-lao",
    "kh-ratanakiri": "khmer-rouge",
    "kh-mondulkiri": "khmer-rouge",
    "kh-stung-treng": "khmer-rouge",
    "kh-preah-vihear": "khmer-rouge",
    "kh-kratie": "khmer-rouge",
  },
  // The Egyptian bridgeheads across the canal and the Syrian breakthrough on the Golan, the first afternoon; Indochina's fronts; Portugal's three wars;
  // ZANU in the Rhodesian north-east; the Eritrean fronts.
  provinceContested: CONTESTED,
  provinceHeld: HELD,
  protests: [
    {
      title: L("Students demand a constitution", "Студенты требуют конституции", "Студенти вимагають конституції"),
      country: "thailand",
      stage: "rally",
      size: 20,
      where: ["th-central"],
      demands: L(
        "A permanent constitution, the release of the thirteen arrested today, an end to Thanom's rule",
        "Постоянная конституция, освобождение тринадцати арестованных сегодня, конец правления Танома",
        "Постійна конституція, звільнення тринадцяти заарештованих сьогодні, кінець правління Танома",
      ),
      by: L("The National Student Center of Thailand; Thirayuth Boonmee", "Национальный студенческий центр Таиланда; Тирают Бунми", "Національний студентський центр Таїланду; Тирают Бунмі"),
      support: 55,
      organisation: 55,
      killed: 0,
    },
    {
      title: L("Students against the junta", "Студенты против хунты", "Студенти проти хунти"),
      country: "greece",
      stage: "rally",
      size: 5,
      where: ["gr-attica"],
      demands: L("Free elections, the junta's fall, freedom for the universities", "Свободные выборы, падение хунты, свобода университетов", "Вільні вибори, падіння хунти, свобода університетів"),
      by: L("Students of the Athens Polytechnic and the Law School", "Студенты Афинского политехнического института и юридического факультета", "Студенти Афінського політехнічного інституту та юридичного факультету"),
      support: 45,
      organisation: 30,
      killed: 0,
    },
  ],
  // Portugal's captains are organising against the war; Pinochet's junta holds Chile by terror; Thanom's army is split; the Emperor's rule is fraying.
  loyalty: {
    portugal: { army: 45, police: 70, security: 75, elites: 55 },
    chile: { army: 85, police: 85, security: 80, elites: 75 },
    thailand: { army: 50, police: 65, security: 55, elites: 45 },
    greece: { army: 55, police: 70, security: 70, elites: 40 },
    "south-vietnam": { army: 55, police: 60, security: 55, elites: 45 },
    cambodia: { army: 40, police: 45, security: 40, elites: 35 },
    ethiopia: { army: 45, police: 55, security: 50, elites: 50 },
  },
  // People in 1973 within today's borders: a third of the way, by growth, from the counts of 1964 (UN estimates) to the map's of 1991; China's grew faster early.
  // The West Bank and Gaza: the map gives Gaza about a fifth of their people, against a third. Mid-1970 0.69 and 0.34 million,
  // mid-1980 0.90 and 0.46 (US Census Bureau's IDB and the PCBS, tabled in
  // https://en.wikipedia.org/wiki/Demographics_of_the_State_of_Palestine, read 2 Dec 2026), at an even rate to the date.
  provincePeople: { "ps-west-bank": 752, "ps-gaza": 375 },
  people: {
    others: 0.71,
    byCountry: {
      CHN: 880000, IND: 591600, USA: 210100, RUS: 132900, IDN: 121700, JPN: 105400, BRA: 99700, DEU: 77000, BGD: 70100, PAK: 66600,
      NGA: 61800, GBR: 55200, MEX: 53300, ITA: 53100, FRA: 51500, UKR: 46900, VNM: 44400, PHL: 37600, TUR: 36800, EGY: 36500, THA: 36500,
      ESP: 33900, POL: 33400, KOR: 32100, IRN: 31700, ETH: 30800, MMR: 27900, ARG: 25000, ZAF: 23900, COL: 22500, COD: 22000, CAN: 21800,
      ROU: 20200, MAR: 16000, DZA: 15300, TZA: 14900, TWN: 14600, PRK: 14500, PER: 13800, KAZ: 13100, NLD: 13000, UZB: 12900, AUS: 12900,
      KEN: 12800, LKA: 12800, NPL: 12500, MYS: 11400, VEN: 11400, SDN: 10900, AFG: 11800, UGA: 10300, IRQ: 10300, HUN: 10200, CZE: 9800,
      CHL: 9800, BEL: 9600, GHA: 9600, MOZ: 9600, PRT: 9200, GRC: 9000, BLR: 9000, CUB: 8600, BGR: 8400, SWE: 7900, SRB: 7600, MDG: 7500,
      AUT: 7400, YEM: 7300, AGO: 7300, CMR: 7200, KHM: 7100, SYR: 6900, SAU: 6800, MLI: 6400, ECU: 6400, BFA: 6200, CHE: 6100, CIV: 5900,
      ZWE: 5800, GTM: 5800, TUN: 5500, MWI: 5400, AZE: 5200, HTI: 5000, DNK: 4900, GEO: 4700, NER: 4700, ZMB: 4700, BOL: 4700, FIN: 4700,
      SVK: 4600, DOM: 4600, SEN: 4500, HRV: 4400, GIN: 4300, SOM: 4100, RWA: 4100, HKG: 4100, TCD: 3900, NOR: 3900, SDS: 3800, BIH: 3800,
      BDI: 3700, SLV: 3600, MDA: 3500, BEN: 3200, LTU: 3100, TJK: 3100, ISR: 3100, IRL: 3100, KGZ: 3000, HND: 3000, NZL: 2900, PRI: 2900,
      LAO: 2900, SLE: 2800, URY: 2800, PRY: 2600, ARM: 2500, LBN: 2400, NIC: 2400, LVA: 2300, TKM: 2300, TGO: 2200, ALB: 2200, SGP: 2100,
      LBY: 2100, CRI: 2000, CAF: 1900, ERI: 1900, JAM: 1900, SVN: 1700, MKD: 1700, PAN: 1600, JOR: 1500, LBR: 1400, COG: 1400, MNG: 1400,
      EST: 1300, PSX: 1300, KOS: 1200, MRT: 1200, NAM: 900, LSO: 900, TTO: 900, BWA: 800, GAB: 600, GUY: 600, CYP: 600, MNE: 500,
      MLT: 400,
    },
  },
  countries: {
    usa: seed(L("United States", "США", "США"), "#6680c2", "President Richard Nixon", L("Federal republic", "Федеративная республика", "Федеративна республіка"), { stability: 50, economy: 95, military: 90 }),
    ussr: seed(L("Soviet Union", "СССР", "СРСР"), "#a3292c", "General Secretary Leonid Brezhnev; Premier Alexei Kosygin", COMMUNIST, { stability: 75, economy: 60, military: 95 }),
    uk: seed(L("United Kingdom", "Великобритания", "Велика Британія"), "#d0666b", "PM Edward Heath; Queen Elizabeth II", MONARCHY, { stability: 55, economy: 55, military: 50 }),
    france: seed(L("France", "Франция", "Франція"), "#4a72b8", "President Georges Pompidou; PM Pierre Messmer", L("Fifth Republic", "Пятая республика", "П'ята республіка"), { stability: 65, economy: 60, military: 55 }),
    "west-germany": seed(L("West Germany", "ФРГ", "ФРН"), "#6f7277", "Chancellor Willy Brandt", L("Federal parliamentary republic", "Федеративная парламентская республика", "Федеративна парламентська республіка"), { stability: 75, economy: 70, military: 45 }),
    "east-germany": seed(L("East Germany", "ГДР", "НДР"), "#a4646a", "First Secretary Erich Honecker; Chairman of the State Council Willi Stoph", PEOPLES_REPUBLIC, { stability: 60, economy: 40, military: 25 }),
    italy: seed(L("Italy", "Италия", "Італія"), "#5a9d55", "PM Mariano Rumor; President Giovanni Leone", PARLIAMENTARY, { stability: 40, economy: 45, military: 25 }),
    spain: seed(L("Spain", "Испания", "Іспанія"), "#d9ab45", "Caudillo Francisco Franco; PM Luis Carrero Blanco", L("Dictatorship in its last years", "Диктатура в последние годы", "Диктатура в останні роки"), { stability: 55, economy: 35, military: 25 }),
    portugal: seed(L("Portugal", "Португалия", "Португалія"), "#4e8a5e", "PM Marcelo Caetano; President Américo Tomás", L("Dictatorship (the Estado Novo) at war in Africa", "Диктатура («Новое государство») в войне в Африке", "Диктатура («Нова держава») у війні в Африці"), { stability: 35, economy: 15, military: 25 }),
    greece: seed(L("Greece", "Греция", "Греція"), "#5b8fd6", "President Georgios Papadopoulos", L("Military dictatorship (the junta)", "Военная диктатура («чёрные полковники»)", "Військова диктатура («чорні полковники»)"), { stability: 35, economy: 18, military: 25 }),
    turkey: seed(L("Turkey", "Турция", "Туреччина"), "#4f9a8c", "President Fahri Korutürk; PM Naim Talu", PARLIAMENTARY, { stability: 40, economy: 20, military: 40 }),
    cyprus: seed(L("Cyprus", "Кипр", "Кіпр"), "#d9a35a", "President Makarios III", PRESIDENTIAL, { stability: 35, economy: 4, military: 3 }),
    netherlands: seed(L("Netherlands", "Нидерланды", "Нідерланди"), "#e38b3f", "PM Joop den Uyl", MONARCHY, { stability: 70, economy: 30, military: 15 }),
    austria: seed(L("Austria", "Австрия", "Австрія"), "#c96f6f", "Chancellor Bruno Kreisky", L("Neutral federal republic", "Нейтральная федеративная республика", "Нейтральна федеративна республіка"), { stability: 80, economy: 20, military: 5 }),
    sweden: seed(L("Sweden", "Швеция", "Швеція"), "#5a97c9", "PM Olof Palme", MONARCHY, { stability: 80, economy: 30, military: 15 }),
    poland: seed(L("Poland", "Польша", "Польща"), "#d27b93", "First Secretary Edward Gierek", PEOPLES_REPUBLIC, { stability: 60, economy: 30, military: 30 }),
    czechoslovakia: seed(L("Czechoslovakia", "Чехословакия", "Чехословаччина"), "#6d9bd0", "General Secretary Gustáv Husák; President Ludvík Svoboda", PEOPLES_REPUBLIC, { stability: 55, economy: 35, military: 25 }),
    hungary: seed(L("Hungary", "Венгрия", "Угорщина"), "#9fb06a", "First Secretary János Kádár", PEOPLES_REPUBLIC, { stability: 65, economy: 25, military: 10 }),
    romania: seed(L("Romania", "Румыния", "Румунія"), "#d8bd46", "General Secretary Nicolae Ceaușescu", L("One-party state of Ceaușescu, independent of Moscow", "Однопартийное государство Чаушеску, независимое от Москвы", "Однопартійна держава Чаушеску, незалежна від Москви"), { stability: 65, economy: 22, military: 20 }),
    bulgaria: seed(L("Bulgaria", "Болгария", "Болгарія"), "#6c9a50", "First Secretary Todor Zhivkov", PEOPLES_REPUBLIC, { stability: 70, economy: 18, military: 18 }),
    yugoslavia: seed(L("Yugoslavia", "Югославия", "Югославія"), "#8873b3", "President Josip Broz Tito", L("Non-aligned communist federation", "Неприсоединившаяся коммунистическая федерация", "Неприєднана комуністична федерація"), { stability: 60, economy: 25, military: 35 }),
    albania: seed(L("Albania", "Албания", "Албанія"), "#a4453f", "Enver Hoxha", PEOPLES_REPUBLIC, { stability: 70, economy: 4, military: 8 }),
    israel: seed(L("Israel", "Израиль", "Ізраїль"), "#7fa8d4", "PM Golda Meir; Defence Minister Moshe Dayan", PARLIAMENTARY, { stability: 70, economy: 30, military: 70 }),
    egypt: seed(L("Egypt", "Египет", "Єгипет"), "#d6c27a", "President Anwar Sadat", ONE_PARTY, { stability: 60, economy: 20, military: 55 }),
    syria: seed(L("Syria", "Сирия", "Сирія"), "#8c9a5a", "President Hafez al-Assad", L("Ba'athist one-party republic", "Баасистская однопартийная республика", "Баасистська однопартійна республіка"), { stability: 60, economy: 10, military: 45 }),
    jordan: seed(L("Jordan", "Иордания", "Йорданія"), "#c4a46a", "King Hussein", MONARCHY, { stability: 60, economy: 6, military: 20 }),
    iraq: seed(L("Iraq", "Ирак", "Ірак"), "#9a8f5f", "President Ahmed Hassan al-Bakr; Vice-President Saddam Hussein", L("Ba'athist one-party republic", "Баасистская однопартийная республика", "Баасистська однопартійна республіка"), { stability: 55, economy: 15, military: 35 }),
    "saudi-arabia": seed(L("Saudi Arabia", "Саудовская Аравия", "Саудівська Аравія"), "#6f9e5a", "King Faisal bin Abdulaziz", ABSOLUTE, { stability: 70, economy: 25, military: 12 }),
    kuwait: seed(L("Kuwait", "Кувейт", "Кувейт"), "#6aa38f", "Emir Sabah Al-Salim Al-Sabah", L("Emirate", "Эмират", "Емірат"), { stability: 70, economy: 12, military: 3 }),
    iran: seed(L("Iran", "Иран", "Іран"), "#7fae86", "Shah Mohammad Reza Pahlavi; PM Amir-Abbas Hoveyda", L("Monarchy ruled by the Shah", "Монархия под властью шаха", "Монархія під владою шаха"), { stability: 60, economy: 25, military: 35 }),
    libya: seed(L("Libya", "Ливия", "Лівія"), "#9fb07a", "Colonel Muammar Gaddafi", L("Revolutionary military regime", "Революционный военный режим", "Революційний військовий режим"), { stability: 60, economy: 12, military: 10 }),
    lebanon: seed(L("Lebanon", "Ливан", "Ліван"), "#7fb58a", "President Suleiman Frangieh", L("Confessional parliamentary republic", "Конфессиональная парламентская республика", "Конфесійна парламентська республіка"), { stability: 35, economy: 8, military: 4 }),
    algeria: seed(L("Algeria", "Алжир", "Алжир"), "#5f8f6a", "President Houari Boumediène", ONE_PARTY, { stability: 65, economy: 15, military: 15 }),
    morocco: seed(L("Morocco", "Марокко", "Марокко"), "#a0523d", "King Hassan II", MONARCHY, { stability: 55, economy: 12, military: 12 }),
    tunisia: seed(L("Tunisia", "Тунис", "Туніс"), "#c26b5a", "President Habib Bourguiba", ONE_PARTY, { stability: 60, economy: 8, military: 4 }),
    oman: seed(L("Oman", "Оман", "Оман"), "#b5735a", "Sultan Qaboos bin Said", ABSOLUTE, { stability: 45, economy: 4, military: 5 }),
    "north-yemen": seed(L("North Yemen", "Северный Йемен", "Північний Ємен"), "#a8826a", "President Abdul Rahman al-Iryani", L("Yemen Arab Republic", "Йеменская Арабская Республика", "Єменська Арабська Республіка"), { stability: 35, economy: 3, military: 6 }),
    "south-yemen": seed(L("South Yemen", "Южный Йемен", "Південний Ємен"), "#b06a5a", "President Salim Rubai Ali", L("People's Democratic Republic of Yemen", "Народная Демократическая Республика Йемен", "Народна Демократична Республіка Ємен"), { stability: 45, economy: 2, military: 5 }),
    china: seed(L("People's Republic of China", "КНР", "КНР"), "#cf3d2e", "Chairman Mao Zedong; Premier Zhou Enlai", COMMUNIST, { stability: 50, economy: 25, military: 70 }),
    taiwan: seed(L("Republic of China", "Китайская Республика", "Китайська Республіка"), "#5a86c6", "President Chiang Kai-shek; Premier Chiang Ching-kuo", L("One-party state under martial law", "Однопартийное государство на военном положении", "Однопартійна держава на воєнному стані"), { stability: 65, economy: 30, military: 35 }),
    japan: seed(L("Japan", "Япония", "Японія"), "#e6d6a6", "PM Kakuei Tanaka", MONARCHY, { stability: 70, economy: 75, military: 20 }),
    "north-korea": seed(L("North Korea", "КНДР", "КНДР"), "#a05a6a", "President Kim Il-sung", COMMUNIST, { stability: 80, economy: 20, military: 55 }),
    "south-korea": seed(L("South Korea", "Республика Корея", "Республіка Корея"), "#7f9fc9", "President Park Chung-hee", L("Authoritarian presidential republic (the Yushin constitution)", "Авторитарная президентская республика (конституция «Юсин»)", "Авторитарна президентська республіка (конституція «Юсін»)"), { stability: 55, economy: 25, military: 45 }),
    "north-vietnam": seed(L("North Vietnam", "Северный Вьетнам", "Північний В'єтнам"), "#b8453a", "First Secretary Le Duan; Premier Pham Van Dong", COMMUNIST, { stability: 75, economy: 8, military: 55 }),
    "south-vietnam": seed(L("South Vietnam", "Южный Вьетнам", "Південний В'єтнам"), "#d0a43a", "President Nguyen Van Thieu", L("Authoritarian presidential republic", "Авторитарная президентская республика", "Авторитарна президентська республіка"), { stability: 35, economy: 10, military: 45 }),
    "viet-cong": {
      ...seed(L("Viet Cong (PRG)", "Вьетконг (ВРП)", "В'єтконг (ТРУ)"), "#8e2f36", "Chairman Nguyen Huu Tho; directed from Hanoi", L("Provisional Revolutionary Government", "Временное революционное правительство", "Тимчасовий революційний уряд"), { stability: 70, economy: 2, military: 15 }),
      dormant: true,
    },
    cambodia: seed(L("Khmer Republic", "Кхмерская Республика", "Кхмерська Республіка"), "#6a9ab0", "President Lon Nol", L("Military-backed republic at war", "Республика военных в гражданской войне", "Республіка військових у громадянській війні"), { stability: 20, economy: 4, military: 15 }),
    "khmer-rouge": {
      ...seed(L("Khmer Rouge", "Красные кхмеры", "Червоні кхмери"), "#5a2a2a", "Secretary Pol Pot; Prince Norodom Sihanouk, in exile in Beijing", L("Communist insurgency under the banner of Sihanouk's government in exile", "Коммунистические повстанцы под знаменем правительства Сианука в изгнании", "Комуністичні повстанці під прапором уряду Сіанука у вигнанні"), { stability: 70, economy: 1, military: 15 }),
      dormant: true,
    },
    laos: seed(L("Laos", "Лаос", "Лаос"), "#8fae6a", "PM Prince Souvanna Phouma; King Savang Vatthana", L("Kingdom under a ceasefire with the Pathet Lao", "Королевство в перемирии с Патет Лао", "Королівство в перемир'ї з Патет Лао"), { stability: 25, economy: 3, military: 8 }),
    "pathet-lao": {
      ...seed(L("Pathet Lao", "Патет Лао", "Патет Лао"), "#7f4b6e", "Prince Souphanouvong", L("Communist-led movement", "Движение под руководством коммунистов", "Рух під проводом комуністів"), { stability: 70, economy: 2, military: 12 }),
      dormant: true,
    },
    thailand: seed(L("Thailand", "Таиланд", "Таїланд"), "#6a8fc9", "PM Field Marshal Thanom Kittikachorn", JUNTA, { stability: 35, economy: 20, military: 25 }),
    burma: seed(L("Burma", "Бирма", "Бірма"), "#c9b04a", "General Ne Win", L("One-party socialist state of the army", "Однопартийное социалистическое государство армии", "Однопартійна соціалістична держава армії"), { stability: 45, economy: 8, military: 20 }),
    india: seed(L("India", "Индия", "Індія"), "#e0a458", "PM Indira Gandhi", L("Federal parliamentary republic", "Федеративная парламентская республика", "Федеративна парламентська республіка"), { stability: 55, economy: 25, military: 50 }),
    pakistan: seed(L("Pakistan", "Пакистан", "Пакистан"), "#3f7f4f", "PM Zulfikar Ali Bhutto; President Fazal Ilahi Chaudhry", L("Parliamentary republic", "Парламентская республика", "Парламентська республіка"), { stability: 40, economy: 12, military: 35 }),
    bangladesh: seed(L("Bangladesh", "Бангладеш", "Бангладеш"), "#2f7f5f", "PM Sheikh Mujibur Rahman", PARLIAMENTARY, { stability: 35, economy: 6, military: 5 }),
    "sri-lanka": seed(L("Sri Lanka", "Шри-Ланка", "Шрі-Ланка"), "#c98c6b", "PM Sirimavo Bandaranaike", L("Republic", "Республика", "Республіка"), { stability: 45, economy: 6, military: 4 }),
    indonesia: seed(L("Indonesia", "Индонезия", "Індонезія"), "#c4614f", "President Suharto", L("Military-backed New Order", "«Новый порядок» военных", "«Новий порядок» військових"), { stability: 60, economy: 18, military: 35 }),
    malaysia: seed(L("Malaysia", "Малайзия", "Малайзія"), "#5f7fb5", "PM Abdul Razak", L("Federal constitutional monarchy", "Федеративная конституционная монархия", "Федеративна конституційна монархія"), { stability: 60, economy: 15, military: 12 }),
    singapore: seed(L("Singapore", "Сингапур", "Сінгапур"), "#c94f5f", "PM Lee Kuan Yew", L("Parliamentary republic of the People's Action Party", "Парламентская республика Партии народного действия", "Парламентська республіка Партії народної дії"), { stability: 80, economy: 10, military: 6 }),
    philippines: seed(L("Philippines", "Филиппины", "Філіппіни"), "#6a8fd0", "President Ferdinand Marcos", L("Presidential republic under martial law", "Президентская республика на военном положении", "Президентська республіка на воєнному стані"), { stability: 45, economy: 15, military: 15 }),
    afghanistan: seed(L("Afghanistan", "Афганистан", "Афганістан"), "#a3876a", "President Mohammad Daoud Khan", L("Republic proclaimed after the coup of July 1973", "Республика, провозглашённая после переворота в июле 1973 года", "Республіка, проголошена після перевороту в липні 1973 року"), { stability: 45, economy: 3, military: 8 }),
    mongolia: seed(L("Mongolia", "Монголия", "Монголія"), "#9a78b8", "Yumjaagiin Tsedenbal, Chairman of the Council of Ministers", PEOPLES_REPUBLIC, { stability: 70, economy: 3, military: 6 }),
    ethiopia: seed(L("Ethiopia", "Эфиопия", "Ефіопія"), "#7f9a4f", "Haile Selassie, Emperor of Ethiopia; PM Aklilu Habte-Wold", L("Empire", "Империя", "Імперія"), { stability: 30, economy: 5, military: 12 }),
    eplf: {
      ...seed(L("Eritrean fronts (EPLF and ELF)", "Фронты Эритреи (НФОЭ и ФОЭ)", "Фронти Еритреї (НФВЕ і ФВЕ)"), "#4f8f7a", "EPLF leader Isaias Afwerki", INSURGENCY, { stability: 60, economy: 1, military: 5 }),
      dormant: true,
    },
    somalia: seed(L("Somalia", "Сомали", "Сомалі"), "#6fa0d0", "President Siad Barre", L("Military regime of 'scientific socialism'", "Военный режим «научного социализма»", "Військовий режим «наукового соціалізму»"), { stability: 55, economy: 2, military: 10 }),
    sudan: seed(L("Sudan", "Судан", "Судан"), "#b0905a", "President Gaafar Nimeiry", ONE_PARTY, { stability: 45, economy: 6, military: 10 }),
    nigeria: seed(L("Nigeria", "Нигерия", "Нігерія"), "#5aa36a", "General Yakubu Gowon", JUNTA, { stability: 50, economy: 15, military: 20 }),
    "dr-congo": seed(L("Zaire", "Заир", "Заїр"), "#6f8fb0", "President Mobutu Sese Seko", ONE_PARTY, { stability: 45, economy: 8, military: 10 }),
    uganda: seed(L("Uganda", "Уганда", "Уганда"), "#c78f3f", "President Idi Amin", L("Military dictatorship", "Военная диктатура", "Військова диктатура"), { stability: 25, economy: 3, military: 6 }),
    tanzania: seed(L("Tanzania", "Танзания", "Танзанія"), "#4fa0a0", "President Julius Nyerere", ONE_PARTY, { stability: 65, economy: 4, military: 5 }),
    zambia: seed(L("Zambia", "Замбия", "Замбія"), "#5f9e5a", "President Kenneth Kaunda", ONE_PARTY, { stability: 55, economy: 6, military: 4 }),
    rhodesia: seed(L("Rhodesia", "Родезия", "Родезія"), "#7a9a6e", "PM Ian Smith", L("Unrecognised republic ruled by the white minority", "Непризнанная республика под властью белого меньшинства", "Невизнана республіка під владою білої меншості"), { stability: 45, economy: 8, military: 12 }),
    zanu: {
      ...seed(L("ZANU", "ЗАНУ", "ЗАНУ"), "#3f6f3a", "Herbert Chitepo, chairman of ZANU in exile", INSURGENCY, { stability: 55, economy: 1, military: 2 }),
      dormant: true,
    },
    "south-africa": seed(L("South Africa", "ЮАР", "ПАР"), "#c48a5a", "PM B. J. Vorster", L("Republic ruled by the white minority (apartheid)", "Республика под властью белого меньшинства (апартеид)", "Республіка під владою білої меншості (апартеїд)"), { stability: 60, economy: 35, military: 30 }),
    mpla: {
      ...seed(L("MPLA (Angola)", "МПЛА (Ангола)", "МПЛА (Ангола)"), "#b34a3a", "President Agostinho Neto", INSURGENCY, { stability: 50, economy: 1, military: 3 }),
      dormant: true,
    },
    frelimo: {
      ...seed(L("FRELIMO (Mozambique)", "ФРЕЛИМО (Мозамбик)", "ФРЕЛІМО (Мозамбік)"), "#3a7f5a", "President Samora Machel", INSURGENCY, { stability: 65, economy: 1, military: 5 }),
      dormant: true,
    },
    paigc: {
      ...seed(L("Guinea-Bissau (PAIGC)", "Гвинея-Бисау (ПАИГК)", "Гвінея-Бісау (ПАІГК)"), "#c9a03a", "President Luís Cabral; Secretary-General Aristides Pereira", L("Republic proclaimed by the liberation movement on 24 September", "Республика, провозглашённая освободительным движением 24 сентября", "Республіка, проголошена визвольним рухом 24 вересня"), { stability: 70, economy: 1, military: 4 }),
      dormant: true,
    },
    cuba: seed(L("Cuba", "Куба", "Куба"), "#5a7fbf", "PM Fidel Castro", COMMUNIST, { stability: 70, economy: 12, military: 25 }),
    chile: seed(L("Chile", "Чили", "Чилі"), "#b04a5a", "General Augusto Pinochet, President of the Junta", L("Military junta since the coup of 11 September", "Военная хунта после переворота 11 сентября", "Військова хунта після перевороту 11 вересня"), { stability: 40, economy: 10, military: 15 }),
    argentina: seed(L("Argentina", "Аргентина", "Аргентина"), "#8fbfe0", "Interim President Raúl Lastiri; President-elect Juan Perón", PRESIDENTIAL, { stability: 35, economy: 25, military: 20 }),
    brazil: seed(L("Brazil", "Бразилия", "Бразилія"), "#4f9a5f", "President Emílio Garrastazu Médici", L("Military regime", "Военный режим", "Військовий режим"), { stability: 60, economy: 35, military: 25 }),
    mexico: seed(L("Mexico", "Мексика", "Мексика"), "#5f9e6a", "President Luis Echeverría", L("One-party republic (the PRI)", "Однопартийная республика (ИРП)", "Однопартійна республіка (ІРП)"), { stability: 60, economy: 30, military: 10 }),
    venezuela: seed(L("Venezuela", "Венесуэла", "Венесуела"), "#c9a65a", "President Rafael Caldera", PRESIDENTIAL, { stability: 60, economy: 20, military: 10 }),
    canada: seed(L("Canada", "Канада", "Канада"), "#c44f4f", "PM Pierre Trudeau", DOMINION, { stability: 75, economy: 55, military: 20 }),
    australia: seed(L("Australia", "Австралия", "Австралія"), "#d88a5a", "PM Gough Whitlam", DOMINION, { stability: 70, economy: 45, military: 15 }),
    "new-zealand": seed(L("New Zealand", "Новая Зеландия", "Нова Зеландія"), "#4f7fb0", "PM Norman Kirk", DOMINION, { stability: 75, economy: 20, military: 5 }),
  },
  wars: [
    {
      id: "yom-kippur-war",
      name: L("Yom Kippur War", "Война Судного дня", "Війна Судного дня"),
      attackers: ["egypt", "syria"],
      defenders: ["israel"],
      since: "1973-10-06",
      // Egypt crossed the canal for the Sinai and Syria struck for the Golan Heights, both lost in 1967; Iraq's divisions
      // fought on the Golan (en.wikipedia.org/wiki/Yom_Kippur_War). Israel, without a goal, fights for all of theirs: it
      // crossed the canal and came within 40 km of Damascus.
      goal: {
        egypt: { "eg-north-sinai": 100, "eg-south-sinai": 100 },
        syria: { "sy-quneitra": 100 },
        iraq: { "sy-quneitra": 100 },
      },
    },
    {
      id: "vietnam-war",
      name: L("Vietnam War", "Война во Вьетнаме", "В'єтнамська війна"),
      attackers: ["north-vietnam", "viet-cong"],
      defenders: ["south-vietnam"],
      since: "1955-11-01",
      goal: vietnamWarGoal(),
    },
    {
      id: "cambodian-civil-war",
      name: L("Cambodian Civil War", "Гражданская война в Камбодже", "Громадянська війна в Камбоджі"),
      attackers: ["khmer-rouge"],
      defenders: ["cambodia"],
      since: "1970-03-18",
      civil: { of: "cambodia", rebels: "khmer-rouge", how: "rising", legitimacy: { government: 45, rebels: 35 } },
    },
    {
      id: "laotian-civil-war",
      name: L("Laotian Civil War", "Гражданская война в Лаосе", "Громадянська війна в Лаосі"),
      attackers: ["pathet-lao", "north-vietnam"],
      defenders: ["laos"],
      since: "1959-05-23",
      civil: { of: "laos", rebels: "pathet-lao", how: "rising", legitimacy: { government: 45, rebels: 40 } },
    },
    {
      id: "angolan-war",
      name: L("Angolan War of Independence", "Война за независимость Анголы", "Війна за незалежність Анголи"),
      attackers: ["mpla"],
      defenders: ["portugal"],
      since: "1961-02-04",
    },
    {
      id: "mozambican-war",
      name: L("Mozambican War of Independence", "Война за независимость Мозамбика", "Війна за незалежність Мозамбіку"),
      attackers: ["frelimo"],
      defenders: ["portugal"],
      since: "1964-09-25",
    },
    {
      id: "guinea-bissau-war",
      name: L("Guinea-Bissau War of Independence", "Война за независимость Гвинеи-Бисау", "Війна за незалежність Гвінеї-Бісау"),
      attackers: ["paigc"],
      defenders: ["portugal"],
      since: "1963-01-23",
    },
    {
      id: "rhodesian-bush-war",
      name: L("Rhodesian Bush War", "Война в Родезии", "Війна в Родезії"),
      attackers: ["zanu"],
      defenders: ["rhodesia"],
      since: "1966-04-28",
    },
    {
      id: "eritrean-war",
      name: L("Eritrean War of Independence", "Война за независимость Эритреи", "Війна за незалежність Еритреї"),
      attackers: ["eplf"],
      defenders: ["ethiopia"],
      since: "1961-09-01",
    },
  ],
  alliances: withTreaties(
    [
      {
        id: "un",
        kind: "organization",
        name: L("United Nations", "Организация Объединённых Наций", "Організація Об'єднаних Націй"),
        // Beijing holds China's seat since 1971; both Germanys joined on 18 September; the Koreas, the Vietnams, Switzerland and Bangladesh are outside.
        members: [],
        allExcept: [
          "taiwan", "north-korea", "south-korea", "north-vietnam", "south-vietnam", "viet-cong", "khmer-rouge", "pathet-lao", "switzerland",
          "bangladesh", "rhodesia", "zanu", "mpla", "frelimo", "paigc", "eplf", "andorra", "liechtenstein", "samoa",
        ],
        since: "1945-10-24",
      },
      {
        id: "nato",
        name: L("NATO", "НАТО", "НАТО"),
        members: ["usa", "uk", "france", "italy", "canada", "netherlands", "belgium", "luxembourg", "denmark", "norway", "iceland", "portugal", "greece", "turkey", "west-germany"],
        since: "1949-04-04",
      },
      {
        id: "warsaw-pact",
        name: L("Warsaw Pact", "Организация Варшавского договора", "Організація Варшавського договору"),
        members: ["ussr", "poland", "czechoslovakia", "hungary", "romania", "bulgaria", "east-germany"],
        since: "1955-05-14",
      },
    ],
    TERMS_1973,
    TREATIES_1973,
  ),
  featured: ["egypt", "israel", "usa", "ussr", "syria", "saudi-arabia", "south-vietnam", "portugal", "chile", "uk"],
  // A week before Yom Kippur: the Egyptian and Syrian armies massing under cover of exercises, Israel's intelligence sure there will be no war.
  variants: {
    eve: {
      startDate: "1973-09-29",
      defaultStep: "week",
      provinceContested: before(CONTESTED),
      provinceHeld: before(HELD),
      tagline: {
        ru: "Египетская армия у канала проводит «учения», сирийцы стягивают танки к Голанам, а израильская разведка уверена, что войны не будет.",
        uk: "Єгипетська армія біля каналу проводить «навчання», сирійці стягують танки до Голан, а ізраїльська розвідка певна, що війни не буде.",
        en: "Egypt's army holds 'exercises' on the canal, Syria masses tanks below the Golan, and Israel's intelligence is sure there will be no war.",
      },
      story: {
        ru: "29 сентября 1973 года на западном берегу Суэцкого канала египетская армия начинает манёвры «Тахрир-41»: подвозят понтоны, разворачивают зенитные ракеты, а солдатам говорят, что это очередные учения. Президент Садат и сирийский президент Асад ещё в августе тайно назначили день удара; знают его единицы. Сирийские танковые дивизии подтягиваются к линии прекращения огня на Голанах, и израильские наблюдатели видят это своими глазами.\n\nИзраиль спокоен. Его военная разведка держится «концепции»: Египет не нападёт, пока у него нет самолётов, чтобы бить по израильским аэродромам. Премьер-министр Голда Меир собирается в Страсбург, а страна готовится к выборам в конце октября. В Австрии палестинские боевики только что захватили поезд с советскими евреями-эмигрантами, и канцлер Крайский, чтобы освободить заложников, обещает закрыть транзитный лагерь Шёнау.\n\nВ Вашингтоне Никсон отбивается от Уотергейта, вице-президента Агню уличают во взятках, Киссинджер неделю как госсекретарь. Саудовский король Фейсал предупреждает американские нефтяные компании, что терпение арабов на исходе. Чили третью неделю под хунтой, Перон только что победил на выборах в Аргентине. До удара осталась неделя: его ещё можно предотвратить, предупредить – или нанести.",
        uk: "29 вересня 1973 року на західному березі Суецького каналу єгипетська армія починає маневри «Тахрір-41»: підвозять понтони, розгортають зенітні ракети, а солдатам кажуть, що це чергові навчання. Президент Садат і сирійський президент Асад ще в серпні таємно призначили день удару; знають його одиниці. Сирійські танкові дивізії підтягуються до лінії припинення вогню на Голанах, і ізраїльські спостерігачі бачать це на власні очі.\n\nІзраїль спокійний. Його військова розвідка тримається «концепції»: Єгипет не нападе, поки не має літаків, щоб бити по ізраїльських аеродромах. Прем'єр-міністерка Голда Меїр збирається до Страсбурга, а країна готується до виборів наприкінці жовтня. В Австрії палестинські бойовики щойно захопили поїзд із радянськими євреями-емігрантами, і канцлер Крайський, щоб звільнити заручників, обіцяє закрити транзитний табір Шенау.\n\nУ Вашингтоні Ніксон відбивається від Вотергейту, віцепрезидента Еґню викривають у хабарях, Кіссінджер тиждень як держсекретар. Саудівський король Фейсал попереджає американські нафтові компанії, що терпіння арабів вичерпується. Чилі третій тиждень під хунтою, Перон щойно переміг на виборах в Аргентині. До удару лишився тиждень: його ще можна відвернути, попередити – або завдати.",
        en: "On 29 September 1973, on the west bank of the Suez Canal, the Egyptian army begins the 'Tahrir 41' manoeuvres: pontoons are brought up, missile batteries deployed, and the soldiers are told it is one more exercise. Presidents Sadat and Assad fixed the day of the attack in secret in August; only a handful know it. Syria's armoured divisions are moving up to the ceasefire line on the Golan, and Israeli observers can see them.\n\nIsrael is calm. Its military intelligence holds to 'the concept': Egypt will not attack until it has the aircraft to strike Israel's airfields. Golda Meir is about to leave for Strasbourg, and the country prepares for an election at the end of October. In Austria Palestinian gunmen have just seized a train carrying Soviet Jewish emigrants, and Chancellor Kreisky, to free the hostages, promises to close the transit camp at Schönau.\n\nIn Washington Nixon fights off Watergate, Vice-President Agnew is accused of taking bribes, and Kissinger has been Secretary of State for a week. King Faisal warns the American oil companies that Arab patience is running out. Chile is in its third week under the junta, and Perón has just won Argentina's election. The attack is a week away: it can still be prevented, pre-empted – or launched.",
      },
      briefing: {
        ru: "29 сентября 1973 года. Египет проводит у канала «учения» с понтонами и ракетами, Сирия стягивает танки к Голанам; день удара знают Садат, Асад и горстка генералов. Израильская разведка уверена, что войны не будет, Голда Меир уезжает в Европу, Никсон тонет в Уотергейте, король Фейсал грозит нефтью. За неделю до Йом-Кипура войну можно предотвратить, упредить или начать на своих условиях.",
        uk: "29 вересня 1973 року. Єгипет проводить біля каналу «навчання» з понтонами й ракетами, Сирія стягує танки до Голан; день удару знають Садат, Асад і жменька генералів. Ізраїльська розвідка певна, що війни не буде, Голда Меїр їде до Європи, Ніксон тоне у Вотергейті, король Фейсал погрожує нафтою. За тиждень до Йом-Кіпуру війну можна відвернути, випередити або почати на своїх умовах.",
        en: "29 September 1973. Egypt holds 'exercises' with pontoons and missiles on the canal, and Syria masses tanks below the Golan; only Sadat, Assad and a handful of generals know the day. Israel's intelligence is sure there will be no war, Golda Meir is leaving for Europe, Nixon is drowning in Watergate and King Faisal threatens with oil. A week before Yom Kippur the war can be prevented, pre-empted or begun on your own terms.",
      },
      context: `Date: Saturday 29 September 1973, a week before the Yom Kippur War. Egypt and Syria are at peace with Israel along the 1970 ceasefire lines. On the canal Egypt's "Tahrir 41" exercise (from 1 October) covers the concentration of bridging equipment and five infantry divisions; on the Golan three Syrian divisions are moving forward. Sadat and Assad agreed the date (6 October, Yom Kippur and the tenth of Ramadan) in August; Jordan's King Hussein secretly warned Golda Meir on 25 September of Syrian preparations. Israeli military intelligence (Eli Zeira) rates war "low probability"; the Israeli election is set for 30 October. On 28 September Palestinian gunmen of as-Sa'iqa took hostage Soviet Jewish emigrants on a train at Marchegg in Austria; Chancellor Bruno Kreisky agreed to close the Schönau transit camp; Golda Meir will fly to Vienna on 2 October to protest. Vice-President Agnew asked the House on 25 September to investigate him; Kissinger was sworn in as Secretary of State on 22 September. Juan Perón won Argentina's election on 23 September with 62%.
${MIDEAST_1973}
${POWERS_1973}
${WORLD_1973.replace(" and declared the Republic of Guinea-Bissau on 24 September", " and declared the Republic of Guinea-Bissau five days ago")}
Real history for reference: Egypt and Syria attacked on 6 October at 14:00; Israel mobilised that morning on a last warning and did not strike first. The war ended with UN ceasefires on 22–25 October after Israel crossed the canal and encircled the Egyptian Third Army; the Arab oil embargo began on 17–20 October and quadrupled the price of oil by January 1974. None of this is fixed.`,
    },
  },
};
