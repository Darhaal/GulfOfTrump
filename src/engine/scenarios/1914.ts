import type { Scenario } from "../types";
import { TERMS_1914, TREATIES_1914 } from "./treaties/1914";
import { withTreaties } from "./treaties/shared";
import { SCENARIO_TITLES } from "./titles";

export const scenario1914: Scenario = {
  id: "1914",
  map: "world_1914",
  startDate: "1914-06-28",
  defaultStep: "month",
  title: SCENARIO_TITLES["1914"],
  tagline: {
    ru: "Эрцгерцог убит, и до мировой войны остаётся месяц, если её никто не остановит.",
    uk: "Ерцгерцога вбито, і до світової війни лишається місяць, якщо її ніхто не зупинить.",
    en: "The Archduke is dead, and a world war is a month away unless someone stops it.",
  },
  story: {
    ru: "28 июня 1914 года в Сараеве убиты наследник австро-венгерского престола эрцгерцог Франц Фердинанд и его жена София. Стрелял Гаврило Принцип, молодой боснийский серб из «Молодой Боснии»; оружие заговорщикам помогли достать офицеры сербского тайного общества «Чёрная рука». Босния, аннексированная Австро-Венгрией в 1908 году, – самая беспокойная провинция империи, и Вена винит во всём Белград.\n\nЕвропа разделена на два вооружённых лагеря. Германия и Австро-Венгрия держатся вместе, Италия – их сомнительный третий союзник; Франция и Россия связаны союзом, а Британия примыкает к ним через более свободную Антанту. Россия считает себя защитницей Сербии и славян, Германия обещала поддержать Вену. У каждой великой державы есть планы мобилизации, которые, раз начавшись, идут по расписанию железных дорог и дней.\n\nБалканские войны 1912 и 1913 годов только что перекроили полуостров: Османская империя потеряла почти все европейские земли, а Сербия выросла вдвое и обрела уверенность. В столицах мало кто ждёт большой войны, начались летние отпуска. Что Вена потребует от Белграда и как ответят Берлин, Петербург, Париж и Лондон, решит, останется ли это балканской ссорой или станет мировой войной.",
    uk: "28 червня 1914 року в Сараєві вбито спадкоємця австро-угорського престолу ерцгерцога Франца Фердинанда та його дружину Софію. Стріляв Гаврило Принцип, молодий боснійський серб із «Молодої Боснії»; зброю змовникам допомогли дістати офіцери сербського таємного товариства «Чорна рука». Боснія, анексована Австро-Угорщиною 1908 року, – найнеспокійніша провінція імперії, і Відень у всьому звинувачує Белград.\n\nЄвропа поділена на два озброєні табори. Німеччина й Австро-Угорщина тримаються разом, Італія – їхній сумнівний третій союзник; Франція й Росія пов'язані союзом, а Британія долучається до них через вільнішу Антанту. Росія вважає себе захисницею Сербії та слов'ян, Німеччина пообіцяла підтримати Відень. Кожна велика держава має плани мобілізації, які, раз почавшись, ідуть за розкладом залізниць і днів.\n\nБалканські війни 1912 і 1913 років щойно перекроїли півострів: Османська імперія втратила майже всі європейські землі, а Сербія виросла вдвічі й набула впевненості. У столицях мало хто чекає великої війни, почалися літні відпустки. Що Відень вимагатиме від Белграда і як відповідять Берлін, Петербург, Париж і Лондон, вирішить, чи лишиться це балканською сваркою, чи стане світовою війною.",
    en: "On 28 June 1914 Archduke Franz Ferdinand, heir to the Austro-Hungarian throne, and his wife Sophie are shot dead in Sarajevo by Gavrilo Princip, a young Bosnian Serb of the Young Bosnia movement, armed with the help of officers from Serbia's secret Black Hand society. Bosnia, annexed by Austria-Hungary in 1908, is the empire's most restless province, and Vienna holds Belgrade to blame.\n\nEurope is split into two armed camps. Germany and Austria-Hungary stand together, with Italy a doubtful third partner; France and Russia are allies, and Britain is tied to them by the looser Entente. Russia sees itself as the protector of Serbia and the Slavs, and Germany has promised to stand by Vienna. Every great power has mobilisation plans which, once begun, run on timetables of railways and days.\n\nThe Balkan Wars of 1912 and 1913 have just redrawn the peninsula: the Ottoman Empire has lost nearly all its European lands, and Serbia has doubled in size and confidence. In the capitals few expect a general war, and the summer holidays have begun. What Vienna demands of Belgrade, and how Berlin, St Petersburg, Paris and London answer, will decide whether this stays a Balkan quarrel or becomes a world war.",
  },
  briefing: {
    ru: "28 июня 1914 года. В Сараеве боснийский серб Гаврило Принцип застрелил наследника австро-венгерского престола Франца Фердинанда. Европа разделена на Антанту и Тройственный союз, флоты и армии растут, а Балканы после двух войн похожи на пороховой погреб. В реальной истории Вена предъявит Сербии ультиматум, и к 4 августа воевать будут все великие державы. У вас есть шанс сыграть иначе.",
    uk: "28 червня 1914 року. У Сараєві боснійський серб Гаврило Принцип застрелив спадкоємця австро-угорського престолу Франца Фердинанда. Європа поділена на Антанту й Троїстий союз, флоти й армії ростуть, а Балкани після двох воєн схожі на пороховий льох. У реальній історії Відень висуне Сербії ультиматум, і до 4 серпня воюватимуть усі великі держави. У вас є шанс зіграти інакше.",
    en: "28 June 1914. In Sarajevo the Bosnian Serb Gavrilo Princip has shot Franz Ferdinand, heir to the Austro-Hungarian throne. Europe is split between the Entente and the Triple Alliance, fleets and armies keep growing, and the Balkans after two wars are a powder keg. In real history Vienna sends Serbia an ultimatum and by 4 August every great power is at war. You have the chance to play it differently.",
  },
  context: `Date: 28 June 1914, the day Archduke Franz Ferdinand and his wife Sophie were assassinated in Sarajevo by Gavrilo Princip of Young Bosnia, armed with help from Serbian military intelligence officers of the Black Hand (Colonel Dragutin Dimitrijević, "Apis").
Blocs: the Triple Entente (France, Russia, Britain – the Franco-Russian alliance is a firm military pact; Britain's commitment is informal) and the Triple Alliance (Germany, Austria-Hungary, Italy – Italy is unreliable and has a secret understanding with France). Romania is secretly tied to the Triple Alliance but its public mood is anti-Hungarian.
Military plans: Germany's Schlieffen-Moltke plan means war with Russia also means an attack on France through Belgium, whose neutrality Britain guarantees (1839 treaty). Russia's Great Programme will make its army far stronger by 1917, which German generals fear. The Anglo-German naval race has cooled.
Tensions: Austria-Hungary wants to crush Serbia, emboldened by German support; Russia sees itself as protector of the Slavs and the Straits. The Ottoman Empire, weakened by the Balkan Wars of 1912–13, leans toward Germany (Liman von Sanders mission). Bulgaria wants revenge for 1913. Britain faces the Irish Home Rule crisis; France the Caillaux affair. Mexico: Victoriano Huerta, who seized power by murdering Madero in February 1913, is losing the civil war. Villa's Division of the North took Zacatecas on 23 June, Obregón marches down the Pacific coast and Pablo González holds the north-east and Tampico; Carranza, the First Chief, distrusts Villa, and Zapata holds Morelos and wants land, not offices. American marines and sailors have held the port of Veracruz since 21 April, after the Tampico Affair, with no war declared. Albania: the Great Powers' prince, Wilhelm of Wied, has ruled six months and holds little beyond Durrës, which the Muslim peasants of central Albania under Haxhi Qamili besiege, demanding the Sultan back; the Greeks of the south have won autonomy for Gjirokastër and Korçë by the Protocol of Corfu, and Essad Pasha, the strongman, was expelled in May. China is a weak republic under Yuan Shikai. Japan is allied with Britain (1902).
Real history for reference: Austria's ultimatum to Serbia on 23 July; war declared on 28 July; Russian general mobilisation 30 July; Germany declares war on Russia 1 August and France 3 August; Britain enters 4 August after Germany invades Belgium; Japan joins the Entente in August; the Ottomans join Germany in November; Italy stays neutral until 1915. In Mexico Huerta resigns on 15 July and Carranza enters Mexico City in August, before the victors turn on each other; the Americans leave Veracruz on 23 November. In Albania Wilhelm leaves on 3 September and the rebels take Durrës. None of this is fixed – the player's actions change it.`,
  aliases: {
    "united-kingdom-of-great-britain-and-ireland": "uk",
    "united-kingdom": "uk",
    "german-empire": "germany",
    "german-south-west-africa": "germany",
    togoland: "germany",
    kamerun: "germany",
    "austro-hungarian-empire": "austria-hungary",
    "ottoman-empire": "ottoman",
    "empire-of-japan": "japan",
    "manchu-empire": "china",
    "united-states": "usa",
    "rattanakosin-kingdom": "siam",
    abyssinia: "ethiopia",
    "arabia-nejd": "nejd",
    "netherlands-indies": "netherlands",
    "portuguese-guinea": "portugal",
    "spanish-morocco": "spain",
    "rio-de-oro": "spain",
    "gambia-the": "uk",
  },
  owners: {
    georgia: "russia",
    azerbaijan: "russia",
    armenia: "russia",
    finland: "russia",
    philippines: "usa",
    "puerto-rico": "usa",
    "american-samoa": "usa",
    tunisia: "france",
    morocco: "france",
    "french-guiana": "france",
    martinique: "france",
    guadeloupe: "france",
    "saint-martin": "france",
    "saint-barthelemy": "france",
    "wallis-and-futuna-islands": "france",
    malaya: "uk",
    ceylon: "uk",
    "sierra-leone": "uk",
    guyana: "uk",
    belize: "uk",
    uganda: "uk",
    swaziland: "uk",
    lesotho: "uk",
    kuwait: "uk",
    brunei: "uk",
    malta: "uk",
    fiji: "uk",
    tonga: "uk",
    "antigua-and-barbuda": "uk",
    barbados: "uk",
    dominica: "uk",
    grenada: "uk",
    montserrat: "uk",
    anguilla: "uk",
    "saint-kitts-and-nevis": "uk",
    "saint-lucia": "uk",
    "saint-vincent-and-the-grenadines": "uk",
    "gambia-the": "uk",
    qatar: "ottoman",
    "south-africa": "south-africa",
    "papua-new-guinea": "australia",
    suriname: "netherlands",
    "netherlands-antilles": "netherlands",
    iceland: "denmark",
    "united-states-virgin-islands": "denmark",
    "equatorial-guinea": "spain",
    samoa: "germany",
    niue: "new-zealand",
    xinjiang: "china",
  },
  // The source draws New Caledonia with Fiji (French since 1853) and the
  // Solomon Islands with New Guinea (a British protectorate).
  modernOwners: {
    NCL: "france",
    SLB: "uk",
    // Borneo's north rim, which the finer map cuts off with British Malaya, and every Dutch island.
    IDN: "netherlands",
    // Macau, which the source draws with the Manchu empire, was Portuguese (until December 1999).
    MAC: "portugal",
    // Norfolk Island, which the source draws with New Zealand, was still a British possession administered from New South Wales: it
    // became a territory of the Commonwealth on 1 July 1914, three days after the start. The US naval base at Guantánamo, leased from
    // Cuba since 1903, which the source draws Cuban.
    NFK: "uk",
    USG: "usa",
    // Small territories the source draws with a neighbour or another power: Aruba and Sint Maarten Dutch, Andorra its own, British
    // possessions (the Cayman Islands, Pitcairn, the Falklands and South Georgia, Gibraltar, Jersey and Guernsey, Bahrain, Heard Island,
    // Ashmore and Cartier, Christmas and the Cocos Islands), Portuguese Timor, and the American Pacific islands. Clipperton stays as
    // drawn: Mexico claimed and garrisoned it (the survivors were taken off in 1917), and the award that gave it to France is of 1931.
    ABW: "netherlands",
    AND: "andorra",
    ATC: "uk",
    BHR: "uk",
    CYM: "uk",
    FLK: "uk",
    GGY: "uk",
    GIB: "uk",
    HMD: "uk",
    IOA: "uk",
    JEY: "uk",
    PCN: "uk",
    SGS: "uk",
    SXM: "netherlands",
    TLS: "portugal",
    UMI: "usa",
    // Colonies and protectorates the source draws wrongly whole: Italian Somaliland (it draws Somalia British), Oman a sultanate of its
    // own, German South West Africa and Nyasaland (Lake Malawi) without the slivers drawn Portuguese or German.
    SOM: "italy",
    // British Somaliland, which the source labels Italian (it swaps the two Somalilands).
    SOL: "uk",
    OMN: "oman",
    NAM: "germany",
    MWI: "uk",
    // Libya, which the treaty of Ouchy (October 1912) gave to Italy whole (the source draws Fezzan French and Kufra British); the Syrian,
    // Jordanian and Iraqi deserts, which the source draws as Nejd's (Ibn Saud held only Nejd and al-Hasa) and which were Ottoman land
    // with their Bedouin.
    LBY: "italy",
    JOR: "ottoman",
    SYR: "ottoman",
    IRQ: "ottoman",
  },
  // The 1914 source draws Romania with its post-1920 borders and Kars as
  // Ottoman; in 1914 Bessarabia and Kars were Russian, Transylvania Hungarian.
  // It also misplaces islands: the Riau Islands were Dutch, Madeira and the
  // Azores Portuguese, Lesbos and Chios Greek since 1912, the Chatham and
  // Kermadec Islands New Zealand's, Macquarie Australia's, Annobón Spain's,
  // San Andrés Colombia's; Perlis was British since 1909, Rason Japanese.
  provinceOwners: {
    md: "russia",
    "ua-chernivtsi-p2": "russia",
    "ua-odessa-p2": "russia",
    "ro-hunedoara": "austria-hungary",
    "ro-brasov": "austria-hungary",
    "ro-sibiu": "austria-hungary",
    "ro-covasna": "austria-hungary",
    "ro-harghita-p2": "austria-hungary",
    "ro-caras-severin-p2": "austria-hungary",
    "tr-kars": "russia",
    "tr-ardahan": "russia",
    "tr-artvin": "russia",
    // Eastern Thrace, Constantinople and Adrianople were Ottoman again after
    // the Second Balkan War (1913); the source keeps them Bulgarian.
    "tr-istanbul": "ottoman",
    "tr-edirne": "ottoman",
    "tr-k-rklareli": "ottoman",
    // Slivers the finer map cuts along the source's loose borders: Belfort stayed French in 1871, Trieste was Austrian,
    // Nuevo Laredo Mexican, Qasr-e Shirin Persian, the Isan bank of the Mekong Siamese, the rims of Jilin and the Altai
    // Chinese, the Rub' al Khali's unmarked sands Nejd's as the rest of the province.
    "fr-territoire-de-belfort": "france",
    // Metz and the west of the Moselle, German since 1871, which the source's border leaves French.
    "fr-moselle-p2": "germany",
    "it-trieste": "austria-hungary",
    "mx-tamaulipas-laredo-p2": "mexico",
    "ir-kermanshah-qasr-e-shirin-p2": "persia",
    "th-ubon-ratchathani-p2": "siam",
    "th-nakhon-phanom-p2": "siam",
    "cn-jilin-jilin-south-east-p2": "china",
    "cn-xinjiang-koktokay-p2": "china",
    "sa-eastern-rub-al-khali-eastern-p2": "nejd",
    "sa-eastern-rub-al-khali-eastern-south-east-p2": "nejd",
    "tr-tekirdag": "ottoman",
    "id-riau-islands": "netherlands",
    "pt-madeira": "portugal",
    "pt-azores": "portugal",
    "gr-north-aegean": "greece",
    "nz-chatham-islands": "new-zealand",
    "nz-kermadec-islands": "new-zealand",
    "au-macquarie-island": "australia",
    "gq-annobon": "spain",
    "co-archipelago-of-saint-andrews": "colombia",
    "my-perlis": "uk",
    "kp-rason": "japan",
    // Corsica (French since 1768), Kie-Ntem (the Spanish Río Muni since 1900), Bouvet Island (a British claim until 1928) and al-Jahra
    // (Kuwait, a British protectorate), which the source draws Italian, German, South African and Ottoman; the slivers it cuts off
    // Colombia (drawn Panamanian) and Guatemala (drawn Mexican); and the parts of the French protectorate of Morocco it draws Spanish:
    // the Spanish zone was the strip from Tetouan to the Rif and Nador, not the Taza corridor, the Gharb or the Oriental plain.
    "fr-haute-corse": "france",
    "fr-corse-du-sud": "france",
    "gq-kie-ntem": "spain",
    "no-bouvet-island": "uk",
    "kw-al-jahra-p2": "uk",
    "co-col-99": "colombia",
    "gt-peten-p2": "guatemala",
    "ma-taza-al-hoceima-taounate": "france",
    "ma-gharb-chrarda-beni-hssen": "france",
    "ma-oriental-p2": "france",
    // Island territories the source draws with the United States or the Dutch: Bermuda and the Virgin Islands British, the Cook Islands
    // New Zealand's since 1901, the Gilbert Islands a British protectorate, French Polynesia French, Guam American, Palau German until
    // Japan took it in October 1914. The Spratlys were nobody's (France claimed them only in 1930); no tag stands for that, so the
    // nearest honest owner is Britain, which had annexed Spratly Island and Amboyna Cay in 1877.
    bm: "uk",
    ck: "new-zealand",
    ki: "uk",
    pf: "france",
    vg: "uk",
    gu: "usa",
    pw: "germany",
    pga: "uk",
    // Saint-Pierre and Miquelon were French, not Canadian. Newfoundland, with Labrador, was a self-governing dominion of its own, which the
    // source draws with Canada; no tag stands for it, so Britain does.
    pm: "france",
    "ca-newfoundland-and-labrador": "uk",
    // Saint Helena was British, São Tomé and Príncipe Portuguese, Zanzibar a British protectorate under its sultan (the source gives them to
    // Germany with the colonies it draws them with; Pemba is British in it already); Liechtenstein was independent, not Austrian.
    sh: "uk",
    st: "portugal",
    "tz-unguja-south": "uk",
    "tz-unguja-north": "uk",
    li: "liechtenstein",
    // German New Guinea, which the source gives to Australia whole: Kaiser-Wilhelmsland (Sandaun, East Sepik, Madang, Morobe and the
    // highlands behind them), the Bismarck Archipelago and Bougainville; Papua in the south stays Australian.
    "pg-sandaun": "germany",
    "pg-east-sepik": "germany",
    "pg-madang": "germany",
    "pg-morobe": "germany",
    "pg-eastern-highlands": "germany",
    "pg-chimbu": "germany",
    "pg-western-highlands": "germany",
    "pg-enga": "germany",
    "pg-west-new-britain": "germany",
    "pg-east-new-britain": "germany",
    "pg-new-ireland": "germany",
    "pg-manus": "germany",
    "pg-of-bougainville": "germany",
    // German Micronesia (the Carolines, the Marianas but Guam, the Marshalls) and Nauru, which the source gives to Australia and the Dutch
    // (Palau is above); Japan and Australia take them in the autumn of 1914.
    fm: "germany",
    mp: "germany",
    mh: "germany",
    nr: "germany",
    // Kiautschou, the German lease on Jiaozhou Bay: Qingdao lies in the finer map's Pingdu province, the only part of it the map can show.
    "cn-shandong-pingdu": "germany",
    // Portuguese and French India, which the source draws as British: Goa and Dadra and Nagar Haveli were Portugal's, Puducherry France's.
    // Daman, Diu, Pondicherry town, Karaikal, Mahé and Yanam lie inside British provinces of thousands of square kilometres or are not
    // drawn at all, so they stay as the source has them.
    "in-goa": "portugal",
    "in-dadra-and-nagar-haveli-and-daman-and-diu": "portugal",
    "in-puducherry": "france",
    // Colonies the source gives to the wrong power: the Seychelles and Mauritius were British, the Comoros French, Cape Verde Portuguese.
    sc: "uk",
    mu: "uk",
    km: "france",
    cv: "portugal",
    // The north of Bhutan's Gasa district (Laya and Lunana, 1,703 km²), which the source draws with Tibet; it lies inside the line Bhutan
    // administers, the disputed Jakarlung and Pasamlung valleys beyond it.
    "bt-gasa-p2": "bhutan",
    // Tan-Tan and the Tarfaya strip (Cape Juby), the south of Spanish Morocco, which the source draws French.
    "ma-guelmim-es-semara-tan-tan-p2": "spain",
    // Jubaland, west of the Juba river (Gedo, Lower Juba, the larger part of Middle Juba), was British East Africa's until 29 June 1925; the
    // Italian side of the river keeps the rest of Somalia. Jamaame, on the Italian bank, lies inside the Lower Juba province and is not
    // drawn apart.
    "so-gedo": "uk",
    "so-gedo-gedo-south-west": "uk",
    "so-lower-juba": "uk",
    "so-lower-juba-buur-gaabo": "uk",
    "so-middle-juba": "uk",
    // Gorizia and the south of Trentino, which the source draws Italian: they were Austrian until 1918.
    "it-gorizia": "austria-hungary",
    "it-trentino-south-tyrol-p2": "austria-hungary",
    // Southern Dobruja (Silistra and Dobrich), which the source draws Bulgarian: Romania's since the Treaty of Bucharest (10 August 1913).
    "bg-silistra": "romania",
    "bg-dobrich": "romania",
    // The Kwantung Leased Territory (Dairen and Port Arthur), Japan's since 1905.
    "cn-liaoning-dalian": "japan",
  },
  provinceControllers: {
    // Mexico on the day: the Constitutionalists hold the north, the Zapatistas Morelos (estimates). The port of Veracruz
    // is American from 21 April to 23 November 1914 (scripts/cuts/mx-veracruz-port.geojson).
    "mx-veracruz-port": "usa",
    "mx-sonora": "constitutionalists",
    "mx-chihuahua": "constitutionalists",
    "mx-coahuila": "constitutionalists",
    "mx-durango": "constitutionalists",
    "mx-nuevo-leon": "constitutionalists",
    "mx-sinaloa": "constitutionalists",
    "mx-tamaulipas": "constitutionalists",
    "mx-zacatecas": "constitutionalists",
    "mx-nayarit": "constitutionalists",
    "mx-morelos": "zapatistas",
    "mx-guerrero": "zapatistas",
    // Albania: the peasant revolt holds Tirana and the plain round Durrës, which it besieges; Elbasan and Berat are the government's (Berat falls on 12 July). Northern Epirus holds Gjirokastër, not Korçë, and is at war with no one.
    "al-tirana": "albanian-rebels",
    "al-fier": "albanian-rebels",
    "al-gjirokaster": "northern-epirus",
  },
  provinceContested: {
    "mx-coahuila": "mexico",
    "mx-durango": "mexico",
    "mx-nuevo-leon": "mexico",
    "mx-sinaloa": "mexico",
    "mx-tamaulipas": "mexico",
    "mx-zacatecas": "mexico",
    "mx-nayarit": "mexico",
    "mx-san-luis-potosi": "constitutionalists",
    "mx-morelos": "mexico",
    "mx-guerrero": "mexico",
    "mx-puebla": "zapatistas",
    "mx-state-of-mexico": "zapatistas",
    "al-tirana": "albania",
    "al-elbasan": "albanian-rebels",
    "al-fier": "albania",
    "al-berat": "albanian-rebels",
    "al-diber": "albanian-rebels",
    "al-durres": "albanian-rebels",
  },
  provinceHeld: {
    "mx-coahuila": 10,
    "mx-durango": 10,
    "mx-nuevo-leon": 20,
    "mx-sinaloa": 20,
    "mx-tamaulipas": 30,
    "mx-zacatecas": 30,
    "mx-nayarit": 50,
    "mx-san-luis-potosi": 30,
    "mx-morelos": 10,
    "mx-guerrero": 30,
    "mx-puebla": 15,
    "mx-state-of-mexico": 15,
    "al-tirana": 10,
    "al-elbasan": 30,
    "al-fier": 30,
    "al-berat": 20,
    "al-diber": 50,
    "al-durres": 50,
  },
  countries: {
    "austria-hungary": {
      name: { ru: "Австро-Венгрия", uk: "Австро-Угорщина", en: "Austria-Hungary" },
      color: "#d9b65c",
      leader: "Emperor Franz Joseph I",
      government: { ru: "Дуалистическая монархия", uk: "Дуалістична монархія", en: "Dual monarchy" },
      stats: { stability: 45, economy: 55, military: 60 },
    },
    serbia: {
      name: { ru: "Сербия", uk: "Сербія", en: "Serbia" },
      color: "#ad5b52",
      leader: "King Peter I (Regent Crown Prince Alexander); PM Nikola Pašić",
      government: { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" },
      stats: { stability: 55, economy: 25, military: 40 },
    },
    germany: {
      name: { ru: "Германская империя", uk: "Німецька імперія", en: "German Empire" },
      color: "#6f7277",
      leader: "Kaiser Wilhelm II; Chancellor Theobald von Bethmann Hollweg",
      government: { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" },
      stats: { stability: 70, economy: 85, military: 90 },
    },
    russia: {
      name: { ru: "Российская империя", uk: "Російська імперія", en: "Russian Empire" },
      color: "#4f7d4c",
      leader: "Emperor Nicholas II",
      government: { ru: "Самодержавие с Думой", uk: "Самодержавство з Думою", en: "Autocracy with a Duma" },
      stats: { stability: 40, economy: 50, military: 70 },
    },
    france: {
      name: { ru: "Франция", uk: "Франція", en: "France" },
      color: "#4a72b8",
      leader: "President Raymond Poincaré; PM René Viviani",
      government: { ru: "Третья республика", uk: "Третя республіка", en: "Third Republic" },
      stats: { stability: 60, economy: 75, military: 75 },
    },
    uk: {
      name: { ru: "Великобритания", uk: "Велика Британія", en: "United Kingdom" },
      color: "#d0666b",
      leader: "King George V; PM H. H. Asquith",
      government: { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" },
      stats: { stability: 70, economy: 90, military: 70 },
    },
    italy: {
      name: { ru: "Италия", uk: "Італія", en: "Italy" },
      color: "#5a9d55",
      leader: "King Victor Emmanuel III; PM Antonio Salandra",
      government: { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" },
      stats: { stability: 50, economy: 55, military: 50 },
    },
    ottoman: {
      name: { ru: "Османская империя", uk: "Османська імперія", en: "Ottoman Empire" },
      color: "#4f9a8c",
      leader: "Sultan Mehmed V; the CUP triumvirate (Enver, Talat, Djemal Pasha)",
      government: { ru: "Правление младотурок", uk: "Правління младотурків", en: "Young Turk one-party rule" },
      stats: { stability: 35, economy: 30, military: 45 },
    },
    usa: {
      name: { ru: "США", uk: "США", en: "United States" },
      color: "#6680c2",
      leader: "President Woodrow Wilson",
      government: { ru: "Федеративная республика", uk: "Федеративна республіка", en: "Federal republic" },
      stats: { stability: 75, economy: 90, military: 40 },
    },
    japan: {
      name: { ru: "Японская империя", uk: "Японська імперія", en: "Empire of Japan" },
      color: "#e6d6a6",
      leader: "Emperor Taishō; PM Ōkuma Shigenobu",
      government: { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" },
      stats: { stability: 65, economy: 55, military: 60 },
    },
    belgium: {
      name: { ru: "Бельгия", uk: "Бельгія", en: "Belgium" },
      color: "#e0c855",
      leader: "King Albert I",
      government: { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" },
      stats: { stability: 65, economy: 60, military: 25 },
    },
    bulgaria: {
      name: { ru: "Болгария", uk: "Болгарія", en: "Bulgaria" },
      color: "#6c9a50",
      leader: "Tsar Ferdinand I; PM Vasil Radoslavov",
      government: { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" },
      stats: { stability: 45, economy: 30, military: 40 },
    },
    romania: {
      name: { ru: "Румыния", uk: "Румунія", en: "Romania" },
      color: "#d8bd46",
      leader: "King Carol I; PM Ion I. C. Brătianu",
      government: { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" },
      stats: { stability: 55, economy: 35, military: 35 },
    },
    greece: {
      name: { ru: "Греция", uk: "Греція", en: "Greece" },
      color: "#79a9d4",
      leader: "King Constantine I; PM Eleftherios Venizelos",
      government: { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" },
      stats: { stability: 50, economy: 30, military: 35 },
    },
    montenegro: {
      name: { ru: "Черногория", uk: "Чорногорія", en: "Montenegro" },
      color: "#9e7b6b",
      leader: "King Nicholas I",
      government: { ru: "Монархия", uk: "Монархія", en: "Monarchy" },
      stats: { stability: 50, economy: 10, military: 15 },
    },
    netherlands: {
      name: { ru: "Нидерланды", uk: "Нідерланди", en: "Netherlands" },
      color: "#e38b3f",
      leader: "Queen Wilhelmina",
      government: { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" },
      stats: { stability: 75, economy: 65, military: 25 },
    },
    spain: {
      name: { ru: "Испания", uk: "Іспанія", en: "Spain" },
      color: "#d9ab45",
      leader: "King Alfonso XIII; PM Eduardo Dato",
      government: { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" },
      stats: { stability: 45, economy: 40, military: 35 },
    },
    portugal: {
      name: { ru: "Португалия", uk: "Португалія", en: "Portugal" },
      color: "#3f8a64",
      leader: "President Manuel de Arriaga",
      government: { ru: "Первая республика", uk: "Перша республіка", en: "First Republic" },
      stats: { stability: 30, economy: 25, military: 20 },
    },
    sweden: {
      name: { ru: "Швеция", uk: "Швеція", en: "Sweden" },
      color: "#5a97c9",
      leader: "King Gustaf V",
      government: { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" },
      stats: { stability: 70, economy: 55, military: 30 },
    },
    china: {
      name: { ru: "Китайская Республика", uk: "Китайська Республіка", en: "Republic of China" },
      color: "#cf3d2e",
      leader: "President Yuan Shikai",
      government: { ru: "Республика (диктатура Юань Шикая)", uk: "Республіка (диктатура Юань Шикая)", en: "Republic under Yuan Shikai's dictatorship" },
      stats: { stability: 25, economy: 30, military: 35 },
    },
    persia: {
      name: { ru: "Персия", uk: "Персія", en: "Persia" },
      color: "#7fae86",
      leader: "Ahmad Shah Qajar",
      government: { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" },
      stats: { stability: 25, economy: 15, military: 10 },
    },
    canada: {
      name: { ru: "Канада", uk: "Канада", en: "Canada" },
      color: "#c44f4f",
      leader: "PM Robert Borden",
      government: { ru: "Доминион Британской империи", uk: "Домініон Британської імперії", en: "Dominion of the British Empire" },
      stats: { stability: 70, economy: 55, military: 15 },
    },
    australia: {
      name: { ru: "Австралия", uk: "Австралія", en: "Australia" },
      color: "#d88a5a",
      leader: "PM Joseph Cook",
      government: { ru: "Доминион Британской империи", uk: "Домініон Британської імперії", en: "Dominion of the British Empire" },
      stats: { stability: 70, economy: 50, military: 15 },
    },
    "new-zealand": {
      name: { ru: "Новая Зеландия", uk: "Нова Зеландія", en: "New Zealand" },
      color: "#4f8a8a",
      leader: "PM William Massey",
      government: { ru: "Доминион Британской империи", uk: "Домініон Британської імперії", en: "Dominion of the British Empire" },
      stats: { stability: 75, economy: 40, military: 10 },
    },
    "south-africa": {
      name: { ru: "Южно-Африканский Союз", uk: "Південно-Африканський Союз", en: "Union of South Africa" },
      color: "#c48a5a",
      leader: "PM Louis Botha",
      government: { ru: "Доминион Британской империи", uk: "Домініон Британської імперії", en: "Dominion of the British Empire" },
      stats: { stability: 50, economy: 40, military: 15 },
    },
    mexico: {
      name: { ru: "Мексика", uk: "Мексика", en: "Mexico" },
      color: "#5f9e6a",
      leader: "President Victoriano Huerta",
      government: { ru: "Военная диктатура", uk: "Військова диктатура", en: "Military dictatorship" },
      stats: { stability: 15, economy: 12, military: 20 },
    },
    constitutionalists: {
      name: { ru: "Конституционалисты", uk: "Конституціоналісти", en: "Constitutionalists" },
      color: "#a8603a",
      leader: "First Chief Venustiano Carranza; General Francisco Villa; General Álvaro Obregón",
      government: { ru: "Революционная армия севера", uk: "Революційна армія півночі", en: "Revolutionary army of the north" },
      stats: { stability: 45, economy: 4, military: 15 },
      dormant: true,
    },
    zapatistas: {
      name: { ru: "Сапатисты", uk: "Сапатисти", en: "Zapatistas" },
      color: "#c8a04a",
      leader: "General Emiliano Zapata",
      government: { ru: "Крестьянская армия юга (план Айялы)", uk: "Селянська армія півдня (план Аяли)", en: "Peasant army of the south (Plan of Ayala)" },
      stats: { stability: 60, economy: 1, military: 5 },
      dormant: true,
    },
    albania: {
      name: { ru: "Албания", uk: "Албанія", en: "Albania" },
      color: "#b5443a",
      leader: "Prince Wilhelm of Wied; PM Turhan Pasha Përmeti",
      government: { ru: "Княжество под покровительством великих держав", uk: "Князівство під заступництвом великих держав", en: "Principality under the Great Powers' protection" },
      stats: { stability: 10, economy: 1, military: 2 },
    },
    "albanian-rebels": {
      name: { ru: "Повстанцы Центральной Албании", uk: "Повстанці Центральної Албанії", en: "Rebels of Central Albania" },
      color: "#6a8a4a",
      leader: "Haxhi Qamili",
      government: { ru: "Крестьянское восстание за возвращение султана", uk: "Селянське повстання за повернення султана", en: "Peasant uprising for the Sultan's return" },
      stats: { stability: 40, economy: 1, military: 2 },
      dormant: true,
    },
    "northern-epirus": {
      name: { ru: "Северный Эпир", uk: "Північний Епір", en: "Northern Epirus" },
      color: "#4a6aa8",
      leader: "President Georgios Christakis-Zografos",
      government: { ru: "Автономная греческая область по Корфскому протоколу", uk: "Автономна грецька область за Корфським протоколом", en: "Autonomous Greek region under the Protocol of Corfu" },
      stats: { stability: 50, economy: 1, military: 2 },
      dormant: true,
    },
  },
  wars: [
    // Two civil wars, one per rebel side: the Constitutionalists and the Zapatistas are neither allies nor enemies on the day. No ceasefire in either.
    {
      id: "constitutionalist-revolution",
      name: { ru: "Конституционалистская революция", uk: "Конституціоналістська революція", en: "Constitutionalist Revolution" },
      attackers: ["constitutionalists"],
      defenders: ["mexico"],
      since: "1913-03-26",
      civil: { of: "mexico", rebels: "constitutionalists", how: "revolution", legitimacy: { government: 25, rebels: 50 } },
    },
    {
      id: "zapatista-rising",
      name: { ru: "Восстание сапатистов", uk: "Повстання сапатистів", en: "Zapatista rising" },
      attackers: ["zapatistas"],
      defenders: ["mexico"],
      // The Zapatistas' war under the Plan of Ayala (25 November 1911), against Madero and then Huerta.
      since: "1911-11-25",
      civil: { of: "mexico", rebels: "zapatistas", how: "rising", legitimacy: { government: 25, rebels: 35 } },
    },
    {
      id: "albanian-peasant-revolt",
      name: { ru: "Крестьянское восстание в Албании", uk: "Селянське повстання в Албанії", en: "Peasant Revolt in Albania" },
      attackers: ["albanian-rebels"],
      defenders: ["albania"],
      // The first fight of the revolt that Wikipedia dates: the gendarmes taken at Shijak on 23 May (the revolt began in early May).
      since: "1914-05-23",
      civil: { of: "albania", rebels: "albanian-rebels", how: "rising", legitimacy: { government: 30, rebels: 30 } },
    },
  ],
  alliances: withTreaties([
    {
      id: "entente",
      name: { ru: "Антанта", uk: "Антанта", en: "Triple Entente" },
      members: ["france", "russia", "uk"],
      since: "1907-08-31",
    },
    {
      id: "triple-alliance",
      name: { ru: "Тройственный союз", uk: "Троїстий союз", en: "Triple Alliance" },
      members: ["germany", "austria-hungary", "italy"],
      since: "1882-05-20",
    },
    {
      id: "british-empire",
      kind: "organization",
      name: { ru: "Британская империя", uk: "Британська імперія", en: "British Empire" },
      members: ["uk", "canada", "australia", "new-zealand", "south-africa"],
      since: "1910-05-31",
    },
    {
      id: "anglo-japanese",
      name: { ru: "Англо-японский союз", uk: "Англо-японський союз", en: "Anglo-Japanese Alliance" },
      members: ["uk", "japan"],
      since: "1902-01-30",
    },
  ], TERMS_1914, TREATIES_1914),
  featured: ["serbia", "austria-hungary", "germany", "russia", "france", "uk", "ottoman", "italy", "usa", "japan"],
  // A week before Sarajevo: the Archduke alive, Europe at peace, the conspirators already in the city.
  variants: {
    eve: {
      startDate: "1914-06-21",
      defaultStep: "week",
      tagline: {
        ru: "Европа живёт в мире, а через неделю наследник Австро-Венгрии проедет по Сараеву.",
        uk: "Європа живе в мирі, а за тиждень спадкоємець Австро-Угорщини проїде Сараєвом.",
        en: "Europe is at peace, and in a week the heir to Austria-Hungary drives through Sarajevo.",
      },
      story: {
        ru: "21 июня 1914 года в Европе мир. Эрцгерцог Франц Фердинанд, наследник австро-венгерского престола и генеральный инспектор её армии, в своём чешском замке Конопиште, где неделю назад у него гостил кайзер Вильгельм II. Через два дня он отправится в Боснию смотреть летние манёвры армии, а в воскресенье 28-го, в Видовдан – годовщину поражения сербов на Косовом поле в 1389 году, – они с женой Софией посетят Сараево.\n\nВ Сараеве его ждут несколько молодых боснийских сербов из «Молодой Боснии». Гаврило Принцип и двое его товарищей в начале июня перешли из Сербии с пистолетами и бомбами из сербского армейского арсенала, которые им помогли достать офицеры тайного общества «Чёрная рука». До правительства Пашича доходят слухи о заговоре, и в Вену оно передаёт лишь смутное предупреждение; австрийская полиция в Боснии не знает ничего, а программа визита эрцгерцога ни для кого не секрет.\n\nДва вооружённых лагеря Европы – Тройственный союз Германии, Австро-Венгрии и Италии и Антанта Франции, России и Британии – на лето затихли. Британию поглотила Ирландия, где гомруль поставил Ольстер на грань гражданской войны; во Франции новое правительство Рене Вивиани; британские линкоры идут в Киль на кайзеровскую регату. Если поездка эрцгерцога пройдёт спокойно, это будет просто ещё одно лето; если нет, Вена обвинит Белград, а у каждой великой державы есть план войны.",
        uk: "21 червня 1914 року в Європі мир. Ерцгерцог Франц Фердинанд, спадкоємець австро-угорського престолу й генеральний інспектор її армії, у своєму чеському замку Конопіште, де тиждень тому в нього гостював кайзер Вільгельм II. За два дні він вирушить до Боснії дивитися літні маневри армії, а в неділю 28-го, на Відовдан – річницю поразки сербів на Косовому полі 1389 року, – вони з дружиною Софією відвідають Сараєво.\n\nУ Сараєві на нього чекають кілька молодих боснійських сербів із «Молодої Боснії». Гаврило Принцип і двоє його товаришів на початку червня перейшли із Сербії з пістолетами й бомбами із сербського армійського арсеналу, які їм допомогли дістати офіцери таємного товариства «Чорна рука». До уряду Пашича доходять чутки про змову, і до Відня він передає лише туманне попередження; австрійська поліція в Боснії не знає нічого, а програма візиту ерцгерцога ні для кого не таємниця.\n\nДва озброєні табори Європи – Троїстий союз Німеччини, Австро-Угорщини та Італії й Антанта Франції, Росії та Британії – на літо притихли. Британію поглинула Ірландія, де гомруль поставив Ольстер на межу громадянської війни; у Франції новий уряд Рене Вівіані; британські лінкори йдуть до Кіля на кайзерівську регату. Якщо поїздка ерцгерцога мине спокійно, це буде просто ще одне літо; якщо ні, Відень звинуватить Белград, а кожна велика держава має план війни.",
        en: "On 21 June 1914 Europe is at peace. Archduke Franz Ferdinand, heir to the Austro-Hungarian throne and inspector general of its army, is at his castle of Konopiště in Bohemia, where Kaiser Wilhelm II visited him a week ago. In two days he leaves for Bosnia to watch the army's summer manoeuvres, and on Sunday the 28th, St Vitus's Day, the anniversary of the Serbs' defeat at Kosovo in 1389, he and his wife Sophie are to visit Sarajevo.\n\nIn Sarajevo a handful of young Bosnian Serbs of the Young Bosnia movement are waiting for him. Gavrilo Princip and two friends crossed from Serbia at the start of June with pistols and bombs from the Serbian army's stores, obtained with the help of officers of the secret Black Hand society. Pašić's government has heard rumours of a plot and passes Vienna no more than a vague warning; the Austrian police in Bosnia know nothing, and the Archduke's programme is no secret.\n\nThe two armed camps of Europe, the Triple Alliance of Germany, Austria-Hungary and Italy and the Entente of France, Russia and Britain, are quiet for the summer. Britain is absorbed by Ireland, where Home Rule has brought Ulster to the edge of civil war; France has a new government under René Viviani; British battleships are on their way to Kiel for the Kaiser's regatta week. If the Archduke's journey passes off, this may be just another summer; if it does not, Vienna will hold Belgrade to blame, and every great power has a plan for war.",
      },
      briefing: {
        ru: "21 июня 1914 года. Европа в мире и уходит в летние отпуска. Наследник австро-венгерского престола эрцгерцог Франц Фердинанд через два дня едет в Боснию и 28 июня посетит Сараево, где его ждут молодые заговорщики, вооружённые в Белграде. Европа разделена на Антанту и Тройственный союз, за Сербией стоит Россия. В реальной истории выстрелы в Сараеве через шесть недель приведут к мировой войне. У вас неделя, чтобы изменить ход событий: предупредить, уберечь, спровоцировать или подготовиться.",
        uk: "21 червня 1914 року. Європа в мирі й іде у літні відпустки. Спадкоємець австро-угорського престолу ерцгерцог Франц Фердинанд за два дні їде до Боснії і 28 червня відвідає Сараєво, де на нього чекають молоді змовники, озброєні в Белграді. Європа поділена на Антанту й Троїстий союз, за Сербією стоїть Росія. У реальній історії постріли в Сараєві за шість тижнів приведуть до світової війни. У вас тиждень, щоб змінити хід подій: попередити, вберегти, спровокувати чи підготуватися.",
        en: "21 June 1914. Europe is at peace and leaving for its summer holidays. Archduke Franz Ferdinand, heir to the Austro-Hungarian throne, leaves for Bosnia in two days and visits Sarajevo on 28 June, where young conspirators armed in Belgrade are waiting. Europe is split between the Entente and the Triple Alliance, and Russia stands behind Serbia. In real history the shots in Sarajevo lead to a world war within six weeks. You have a week to change the course: warn, guard, provoke or prepare.",
      },
      context: `Date: Sunday 21 June 1914. Europe is at peace. Archduke Franz Ferdinand (50), heir to the Austro-Hungarian throne and Inspector General of the armed forces, is alive, at his castle of Konopiště in Bohemia, where Kaiser Wilhelm II and Admiral Tirpitz visited him on 12–13 June. On 23 June he leaves for Bosnia (by train to Trieste, then aboard the battleship Viribus Unitis) to watch the manoeuvres of the XV and XVI Corps near Sarajevo on 26–27 June, and on Sunday 28 June, Vidovdan, the anniversary of Kosovo 1389, he visits Sarajevo with his wife Sophie. The governor of Bosnia, General Oskar Potiorek, arranges the visit; security is light and the programme is public.
The conspiracy: Gavrilo Princip, Nedeljko Čabrinović and Trifko Grabež of Young Bosnia, armed in Belgrade with Browning pistols and army bombs through Major Vojislav Tankosić and Milan Ciganović of the Black Hand (Colonel Dragutin Dimitrijević, "Apis", head of Serbian military intelligence), crossed into Bosnia at the start of June and wait in Sarajevo with local recruits gathered by Danilo Ilić (Muhamed Mehmedbašić, Vaso Čubrilović, Cvjetko Popović). Prime Minister Nikola Pašić has learned something of the crossing and is in open conflict with the Black Hand over civilian control of the army; Serbia's minister in Vienna, Jovan Jovanović, gives no more than a vague hint that the visit is unwise.
Blocs: the Triple Entente (France, Russia, Britain – the Franco-Russian alliance is a firm military pact; Britain's commitment is informal) and the Triple Alliance (Germany, Austria-Hungary, Italy – Italy is unreliable and has a secret understanding with France). Romania is secretly tied to the Triple Alliance but its public mood is anti-Hungarian.
Military plans: Germany's Schlieffen-Moltke plan means war with Russia also means an attack on France through Belgium, whose neutrality Britain guarantees (1839 treaty). Russia's Great Programme will make its army far stronger by 1917, which German generals fear. The Anglo-German naval race has cooled; British battleships are due at Kiel for the Kaiser's regatta week from 23 June.
Tensions: Austria-Hungary's Chief of Staff, Conrad von Hötzendorf, has urged war on Serbia for years, and the Foreign Ministry is drafting a memorandum for a diplomatic offensive in the Balkans, with Bulgaria, against Serbia; Franz Ferdinand himself is the strongest voice in Vienna against war with Serbia and Russia. Russia sees itself as protector of the Slavs and the Straits. The Ottoman Empire, weakened by the Balkan Wars of 1912–13, leans toward Germany (Liman von Sanders mission). Bulgaria wants revenge for 1913. Albania: the Great Powers' prince, Wilhelm of Wied, has ruled six months and holds little beyond Durrës, which the Muslim peasants of central Albania under Haxhi Qamili besiege, demanding the Sultan back; the Greeks of the south have won autonomy for Gjirokastër and Korçë by the Protocol of Corfu, and Essad Pasha, the strongman, was expelled in May. Britain faces the Irish Home Rule crisis (the Ulster Volunteers armed since the Larne gun-running in April); France has a new government under René Viviani (13 June) and awaits the trial of Madame Caillaux in July. Mexico: Victoriano Huerta, who seized power by murdering Madero in February 1913, is losing the civil war. Villa's Division of the North closes on Zacatecas, Obregón marches down the Pacific coast and Pablo González holds the north-east and Tampico; Carranza, the First Chief, distrusts Villa, and Zapata holds Morelos and wants land, not offices. American marines and sailors have held the port of Veracruz since 21 April, after the Tampico Affair, with no war declared. China is a weak republic under Yuan Shikai. Japan is allied with Britain (1902).
Real history for reference: on 24 June the ailing King Peter I made Crown Prince Alexander regent of Serbia; on 28 June Čabrinović's bomb missed, and after a wrong turn of their car Princip shot the Archduke and Sophie dead; Austria's ultimatum to Serbia came on 23 July and war on 28 July; Russian general mobilisation on 30 July; Germany declared war on Russia on 1 August and France on 3 August; Britain entered on 4 August after Germany invaded Belgium. In Mexico Villa takes Zacatecas on 23 June, Huerta resigns on 15 July and Carranza enters Mexico City in August; the Americans leave Veracruz on 23 November. In Albania Wilhelm leaves on 3 September and the rebels take Durrës. None of this is fixed – the player's actions change it.`,
      leaders: {
        "austria-hungary": "Emperor Franz Joseph I; heir Archduke Franz Ferdinand",
        // The regency began on 24 June.
        serbia: "King Peter I; PM Nikola Pašić",
      },
    },
  },
};
