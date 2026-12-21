import type { Scenario } from "../types";
import { TERMS_2014, TREATIES_2014 } from "./treaties/2014";
import { withTreaties } from "./treaties/shared";
import { BORDERS_TODAY, COUNTRIES_TODAY, ISLANDS_TODAY } from "./islands";
import { SCENARIO_TITLES } from "./titles";
import { unrecognisedControllers, unrecognisedCountries, unrecognisedTags } from "./unrecognised";

const NATO_2014 = [
  "albania", "belgium", "bulgaria", "canada", "croatia", "czechia", "denmark", "estonia", "france",
  "germany", "greece", "hungary", "iceland", "italy", "latvia", "lithuania", "luxembourg", "netherlands",
  "norway", "poland", "portugal", "romania", "slovakia", "slovenia", "spain", "turkey", "uk", "usa",
];

const EU_2014 = [
  "austria", "belgium", "bulgaria", "croatia", "cyprus", "czechia", "denmark", "estonia", "finland",
  "france", "germany", "greece", "hungary", "ireland", "italy", "latvia", "lithuania", "luxembourg",
  "malta", "netherlands", "poland", "portugal", "romania", "slovakia", "slovenia", "spain", "sweden", "uk",
];

const PARLIAMENTARY = { ru: "Парламентская республика", uk: "Парламентська республіка", en: "Parliamentary republic" };
const MONARCHY = { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" };
const PRESIDENTIAL = { ru: "Президентская республика", uk: "Президентська республіка", en: "Presidential republic" };

// The lines of the model's background that the date and its eve share.
const STARTED_2014 = `How it started: on 21 November 2013 the government of Ukraine (President Viktor Yanukovych, PM Mykola Azarov) suspended the Association Agreement with the EU a week before the Vilnius summit. Students gathered on Maidan Nezalezhnosti in Kyiv. On the night of 30 November the Berkut riot police beat them; on 1 December 500,000–800,000 people marched, occupied Kyiv City Hall and the Trade Unions building and built barricades. A night attempt to clear the Maidan on 11 December failed while EU and US envoys (Ashton, Nuland) were in town. On 17 December Putin and Yanukovych agreed a $15 billion Russian loan ($3 billion paid at once, through Ukrainian Eurobonds) and a gas price cut from about $400 to $268 per 1000 m³.`;
const OPPOSITION_2014 = `Opposition: Vitali Klitschko (UDAR), Arseniy Yatsenyuk (Batkivshchyna; its leader Yulia Tymoshenko is in prison in Kharkiv), Oleh Tyahnybok (Svoboda). Parliament (Verkhovna Rada, 450 seats, threshold 5%): Party of Regions about 205 seats, Batkivshchyna 88, UDAR 42, Svoboda 36, Communists 32, about 45 independents; the government's majority rests on the Party of Regions and the Communists. The next presidential election is due on 29 March 2015.`;
const POWER_2014 = `Power: the Interior Ministry (Vitaliy Zakharchenko) with Berkut and Interior troops is loyal and ready to act; the army (Defence Minister Pavlo Lebedev) is small, underfunded and neutral, reluctant to be used against civilians; the SBU (Oleksandr Yakymenko) is penetrated by Russian services; the Head of the Presidential Administration is Serhiy Lyovochkin, close to Firtash and himself hedging. Oligarchs hedge: Rinat Akhmetov, Dmytro Firtash, Ihor Kolomoisky; Petro Poroshenko supports the Maidan. Regional governors appointed by Yanukovych run the east and south.`;
const ECONOMY_2014 = `Economy: GDP about $180 billion, no growth in 2013, a current-account deficit, reserves about $20 billion and falling, the hryvnia held at about 8 to the dollar, a gas debt to Gazprom, budget arrears; the IMF wants a flexible hryvnia and higher gas prices; Russia's money comes with the expectation that Ukraine stays out of the EU and moves towards the Customs Union.`;
const OUTSIDE_2014 = `Outside: Russia (Putin; adviser Sergey Glazyev, Vladislav Surkov) wants Ukraine in its Eurasian Customs Union and fears NATO; the Black Sea Fleet is based in Sevastopol under the Kharkiv Pact until 2042; the Sochi Winter Olympics open on 7 February. The EU (Barroso, Ashton, Füle) and Poland, Germany and the Baltic states back the protesters but avoid sanctions; the US (Obama; Nuland, Ambassador Pyatt) threatens visa bans. Crimea, Donetsk and Luhansk are Ukrainian; Crimea has a Russian-speaking majority and a pro-Russian parliament.`;

export const scenario2014: Scenario = {
  id: "2014",
  map: "world_2010",
  startDate: "2014-01-16",
  defaultStep: "week",
  title: SCENARIO_TITLES["2014"],
  tagline: {
    ru: "Восьмая неделя Майдана: Рада приняла «законы о диктатуре», и Киев на грани.",
    uk: "Восьмий тиждень Майдану: Рада ухвалила «закони про диктатуру», і Київ на межі.",
    en: "The eighth week of the Maidan: parliament has passed the \"dictatorship laws\", and Kyiv is on the edge.",
  },
  story: {
    ru: "16 января 2014 года Верховная Рада Украины поднятием рук, без нормального подсчёта голосов, принимает пакет законов, ограничивающих протесты, прессу и общественные организации; оппозиция сразу называет их «законами о диктатуре». На следующий день президент Виктор Янукович их подписывает. Восьмую неделю протестующие держат киевскую площадь Независимости, Майдан, с тех пор как в ноябре он отказался подписать соглашение об ассоциации с Европейским союзом.\n\nПротесты начинались мирно и разрослись после того, как в конце ноября «Беркут» избил студентов на Майдане. В декабре Россия предложила Украине кредит в пятнадцать миллиардов долларов и дешёвый газ, и правительство уже получило первую часть. От имени площади говорят лидеры оппозиции Виталий Кличко, Арсений Яценюк и Олег Тягнибок, но радикальные группы набирают силу, а новые законы грозят тюрьмой всем, кто там стоит.\n\nЕвропейский союз и США призывают власть к переговорам, а не к силе; Москва называет протесты попыткой переворота при поддержке Запада. Экономика Украины на грани дефолта. Разгонят ли площадь, уступит ли власть и останется ли кризис в границах Украины, пока не решено.",
    uk: "16 січня 2014 року Верховна Рада України підняттям рук, без нормального підрахунку голосів, ухвалює пакет законів, що обмежують протести, пресу й громадські організації; опозиція одразу називає їх «законами про диктатуру». Наступного дня президент Віктор Янукович їх підписує. Восьмий тиждень протестувальники тримають київський майдан Незалежності, Майдан, відтоді як у листопаді він відмовився підписати угоду про асоціацію з Європейським Союзом.\n\nПротести починалися мирно і розрослися після того, як наприкінці листопада «Беркут» побив студентів на Майдані. У грудні Росія запропонувала Україні кредит у п'ятнадцять мільярдів доларів і дешевий газ, і уряд уже отримав першу частину. Від імені площі говорять лідери опозиції Віталій Кличко, Арсеній Яценюк і Олег Тягнибок, але радикальні групи набирають сили, а нові закони загрожують в'язницею всім, хто там стоїть.\n\nЄвропейський Союз і США закликають владу до переговорів, а не до сили; Москва називає протести спробою перевороту за підтримки Заходу. Економіка України на межі дефолту. Чи розженуть площу, чи поступиться влада і чи лишиться криза в межах України, поки не вирішено.",
    en: "On 16 January 2014 Ukraine's parliament, the Verkhovna Rada, passes by a show of hands and without a proper count a package of laws restricting protest, the press and civil society, which the opposition at once calls the \"dictatorship laws\". President Viktor Yanukovych signs them the next day. For eight weeks protesters have held Kyiv's Independence Square, the Maidan, since he refused in November to sign an association agreement with the European Union.\n\nThe protests began peacefully and grew after riot police beat students on the Maidan at the end of November. In December Russia offered Ukraine a loan of fifteen billion dollars and cheaper gas, and the government has taken the first part. The opposition leaders Vitali Klitschko, Arseniy Yatsenyuk and Oleh Tyahnybok speak for the square, but radical groups are growing stronger, and the new laws threaten everyone on it with prison.\n\nThe European Union and the United States urge the government to talk rather than use force; Moscow calls the protests a Western-backed attempt at a coup. Ukraine's economy is close to default. Whether the square is cleared, whether the government gives way and whether the crisis stays within Ukraine's borders is still open.",
  },
  briefing: {
    ru: "16 января 2014 года. Два месяца назад Янукович отказался подписать соглашение об ассоциации с ЕС, и Киев вышел на Майдан. После избиения студентов «Беркутом» протест стал массовым: палатки, баррикады, захваченные КГГА и Дом профсоюзов, самооборона. Москва дала Киеву кредит в $15 млрд и скидку на газ. Сегодня Партия регионов и коммунисты подняли руки за законы, запрещающие почти всякий протест. Кличко, Яценюк и Тягнибок зовут людей на Майдан, радикалы – на Грушевского. Силовики ждут приказа, олигархи – исхода. Играйте за Януковича и решайте, удержать власть или уступить; за Россию, Запад или соседей – решайте, на чью сторону встать.",
    uk: "16 січня 2014 року. Два місяці тому Янукович відмовився підписати угоду про асоціацію з ЄС, і Київ вийшов на Майдан. Після побиття студентів «Беркутом» протест став масовим: намети, барикади, захоплені КМДА й Будинок профспілок, самооборона. Москва дала Києву кредит у $15 млрд і знижку на газ. Сьогодні Партія регіонів і комуністи підняли руки за закони, що забороняють майже будь-який протест. Кличко, Яценюк і Тягнибок кличуть людей на Майдан, радикали – на Грушевського. Силовики чекають наказу, олігархи – розв'язки. Грайте за Януковича й вирішуйте, втримати владу чи поступитися; за Росію, Захід чи сусідів – вирішуйте, на чий бік стати.",
    en: "16 January 2014. Two months ago Yanukovych refused to sign the Association Agreement with the EU, and Kyiv went out onto the Maidan. After the Berkut riot police beat students the protest became a mass movement: tents, barricades, the occupied city hall and Trade Unions building, a self-defence force. Moscow has lent Kyiv $15 billion and cut the gas price. Today the Party of Regions and the Communists raised their hands for laws that ban almost any protest. Klitschko, Yatsenyuk and Tyahnybok call people to the Maidan, the radicals to Hrushevskoho Street. The security forces await orders, the oligarchs the outcome. Play Yanukovych and decide whether to hold power or give way; play Russia, the West or the neighbours and decide whose side to take.",
  },
  context: `Date: 16 January 2014. The Euromaidan protest is in its eighth week.
${STARTED_2014}
Today: the Verkhovna Rada passed, by a show of hands with no proper count, the "dictatorship laws" restricting rallies, the press, NGOs ("foreign agents") and masks and helmets at protests. The Maidan is a permanent camp with tents, kitchens, a stage and barricades; the Maidan Self-Defence (Andriy Parubiy) has thousands of men in companies; Automaidan drives to officials' homes; Right Sector (Dmytro Yarosh) is a small radical force ready to fight. Weekend rallies draw 100,000–200,000; Kyiv, Lviv and the west are with the protest, the east and south mostly against it or indifferent; protesters have been beaten and some have vanished.
${OPPOSITION_2014}
${POWER_2014}
${ECONOMY_2014}
${OUTSIDE_2014}
Syria: the civil war is in its fourth year; the Geneva II conference opens on 22 January. The government (Assad) holds the south and the west and the cities of the coast; the opposition (the Coalition under Ahmad Jarba, the Islamic Front, the Nusra Front) the north and parts of the Euphrates valley, and it has fought ISIL since 3 January; ISIL (al-Baghdadi) took Raqqa on 13–14 January and al-Bab, and fights on in Manbij and Jarabulus; the Kurdish PYD holds the north-east corner and declares its cantons on 21 and 29 January. In Iraq, Maliki's army lost Fallujah to ISIL and tribal fighters on 4 January, and ISIL and the tribes hold parts of Ramadi too, though the army holds its centre, the rest of the valley and the desert; the fight for Anbar's cities goes on.
Yemen: the Houthis (Ansar Allah, leader Abdul-Malik al-Houthi) hold the whole of Saada after driving the Salafis from Dammaj and taking Kitaf, and are pushing into Amran against the Hashid tribesmen of the Ahmar family, while President Hadi's transitional government in Sana'a finishes the National Dialogue Conference. The Houthis take Sana'a in September in real history.
Afghanistan: President Karzai's republic holds the cities and the provincial capitals with the 350,000-strong Afghan security forces, which took the lead for security across the country in June, while the coalition under General Dunford draws down from some 58,000 troops, 38,000 of them American, and Karzai refuses to sign the security agreement with Washington. The Taliban (Mullah Omar's Islamic Emirate, led in fact from Pakistan, with the Haqqani network at Miranshah as one of its shuras) hold or contest the countryside of the south and the east. An election is set for April. Mullah Omar, the Emirate's leader in the line, died in April 2013; the movement hides his death, and Akhtar Mansour leads it in his name. The world, and the player, think he lives. None of this is fixed.
Real history for reference: on 19 January clashes start on Hrushevskoho Street; the first protesters are shot on 22 January; regional administrations are seized in the west; Azarov resigns on 28 January and the laws are repealed; on 18–20 February about a hundred people are killed in Kyiv, many by snipers; on 21 February an agreement brokered by the German, French and Polish foreign ministers promises early elections; that night Yanukovych flees, and on 22 February parliament removes him. Russia seizes Crimea from 27 February and annexes it after a referendum on 16 March; armed men take Sloviansk in April and the war in Donbas begins; Poroshenko is elected president on 25 May. None of this is fixed.`,
  aliases: {
    byelarus: "belarus",
    zaire: "dr-congo",
    "korea-democratic-people-s-republic-of": "north-korea",
    "korea-republic-of": "south-korea",
    "tanzania-united-republic-of": "tanzania",
    burma: "myanmar",
    swaziland: "eswatini",
    macedonia: "north-macedonia",
    "turkish-cypriot-administered-area": "northern-cyprus",
    "gambia-the": "gambia",
    "united-states": "usa",
    "united-kingdom": "uk",
    "czech-republic": "czechia",
    trinidad: "trinidad-and-tobago",
  },
  owners: {
    greenland: "denmark",
    "puerto-rico": "usa",
    "american-samoa": "usa",
    "united-states-virgin-islands": "usa",
    martinique: "france",
    guadeloupe: "france",
    "saint-martin": "france",
    "saint-barthelemy": "france",
    "french-guiana": "france",
    "wallis-and-futuna-islands": "france",
    montserrat: "uk",
    anguilla: "uk",
    "turks-and-caicos-islands": "uk",
    "netherlands-antilles": "netherlands",
    niue: "new-zealand",
    "western-sahara": "morocco",
  },
  // Borders the 2010 source predates, and the islands and slivers it draws with a neighbour (islands.ts).
  modernOwners: {
    SDS: "south-sudan",
    KOS: "kosovo",
    // East Timor, independent since 20 May 2002 (colonies.ts has it as "east-timor"), which the source draws Indonesian.
    TLS: "east-timor",
    ...BORDERS_TODAY,
    ...COUNTRIES_TODAY,
  },
  provinceOwners: {
    ...ISLANDS_TODAY,
    // The West Bank and Gaza: the State of Palestine, a UN observer state since 29 November 2012
    // (https://en.wikipedia.org/wiki/United_Nations_General_Assembly_resolution_67/19). The Palestinian Authority holds the
    // West Bank's towns, Hamas Gaza since June 2007 (below); Israel's Area C and the settlements are a known limit (docs/scenarios.md).
    "ps-west-bank": "palestine",
    "ps-gaza": "palestine",
    // Saaremaa, which the source gives to Latvia.
    "ee-saare": "estonia",
    // The Kalbajar piece the source draws Armenian, and a Khorezm sliver it draws Turkmen: Azerbaijan's and Uzbekistan's.
    "az-kalbajar-lachin-economic-region-p2": "azerbaijan",
    "uz-xorazm-p2": "uzbekistan",
  },
  // Mid-2013 2.72 and 1.70 million, mid-2014 2.79 and 1.76 (PCBS mid-year estimates as tabled in https://en.wikipedia.org/wiki/Demographics_of_the_State_of_Palestine (read 30 Nov 2026)), halfway to the date; the map gives Gaza a sixth.
  provincePeople: { "ps-west-bank": 2755, "ps-gaza": 1731 },
  provinceControllers: {
    // Gaza, Hamas's since it drove Fatah out in June 2007 (https://en.wikipedia.org/wiki/Battle_of_Gaza_(2007)).
    "ps-gaza": "hamas",
    // The Golan Heights, held by Israel since June 1967 (il-northern-p2); Quneitra's rump on the map has been Syria's again
    // since the disengagement of 31 May 1974 (https://en.wikipedia.org/wiki/Agreement_on_Disengagement_between_Israel_and_Syria).
    "il-northern-p2": "israel",
    // Abkhazia, Transnistria, Somaliland and Artsakh – Nagorno-Karabakh and the seven districts round it (Kalbajar, Lachin, Qubadli,
    // Zangilan, Jabrayil, Fuzuli, Aghdam), Azerbaijan's by law and held since the war of 1992–94 (scenarios/unrecognised.ts); the
    // western part of Kalbajar-Lachin is Armenia's on the 2010 map, as there.
    ...unrecognisedControllers("2014"),
    "az-kalbajar-lachin-economic-region-p2": "armenia",
    // Syria: the opposition holds Daraa, Idlib, Deir ez-Zor and the west of Aleppo, ISIL Raqqa (taken on 13–14 January) and the east of Aleppo (al-Bab), the Kurds Hasakah.
    "sy-daraa": "syrian-opposition",
    "sy-idlib": "syrian-opposition",
    "sy-deir-ez-zor": "syrian-opposition",
    "sy-aleppo": "syrian-opposition",
    "sy-aleppo-manbij": "isil",
    "sy-al-raqqah": "isil",
    "sy-al-hasakah": "rojava",
    // Anbar: "In January 2014, the anti-government forces took control of Fallujah, and there was heavy fighting in Ramadi" (https://en.wikipedia.org/wiki/Anbar_campaign_(2013%E2%80%932014); Iraq Update #41, ISW). The valley is Iraq's,
    // its owner, and ISIL's front lies over it (provinceContested below); the desert is set apart under its own id, so `iraq` here is no repeat of the owner but "no front in the desert" (engine/world.ts, startingWorld: a part named under its own id
    // keeps its own holder and front, and the province's front lies over its other parts only).
    "iq-al-anbar-ar-rutba": "iraq",
    // Yemen: Sa'dah is the Houthis' whole, since the Dammaj ceasefire and the capture of Kitaf.
    "ye-sa-dah": "houthis",
    "ye-sa-dah-p2": "houthis",
    // Somalia: al-Shabaab's whole of Middle Juba (Jilib, Bu'ale), and of the south-west of Gedo (Bardera) and of Bay (Diinsoor),
    // its until the army and AMISOM took Bardera and Diinsoor in July 2015 (https://en.wikipedia.org/wiki/Operation_Juba_Corridor);
    // the State Department: it "continued to control large sections of rural areas in the middle and lower Juba regions, as
    // well as Bay, Shabelle, and Bakol regions" (Country Reports on Terrorism 2014: https://www.refworld.org/node/105468).
    "so-middle-juba": "al-shabaab",
    "so-gedo-gedo-south-west": "al-shabaab",
    "so-bay-bay-south-west": "al-shabaab",
  },
  // The front through a province: the other side's share, per cent (docs/research/start-wars/drafts-2022-2014.md, Part 2, and docs/research/start-wars/fronts-by-people.md). By people: Deir ez-Zor (half the city's people the government's),
  // Anbar; no front where the contesting side holds no town or under 5% of the people (the government's bases in Raqqa, ISIL's Shaddadi in Hasakah). The rest are land estimates.
  provinceHeld: {
    // Land estimates, inside the dated picture of Part 2 (the Commons map of 14 January and the dated text). Aleppo's 35 is the government's; Manbij's 35 is the opposition's alone
    // (the Kurds' 15 and the government's 5 of Manbij, ISIL's 5 and the Kurds' 15 of Aleppo are dropped: the data model keeps two sides to a province).
    "sy-rif-dimashq": 40,
    "sy-latakia": 10,
    "sy-hama": 30,
    "sy-homs": 14,
    "sy-daraa": 45,
    "sy-aleppo": 35,
    "sy-aleppo-manbij": 35,
    "sy-idlib": 20,
    "sy-deir-ez-zor": 12,
    // Anbar by people (text: the Anbar campaign article above): Fallujah (190,000, towns.json) is 13% of the valley's people (1,461,000 on the map), ISIL's share of the valley; "part of Ramadi" is not counted (a floor: with half of it, 21%).
    // No front in the desert: no source names a town of ISIL's there in January.
    "iq-al-anbar": 13,
    // Yemen: the Houthis' push into Amran from 6 January, al-Jawf and Hajjah. The picture is Wikipedia's: "Houthi rebels take over Sa'dah and establish an independent administration in Sa'dah Governorate and parts of
    // 'Amran, Al Jawf and Hajjah" (https://en.wikipedia.org/wiki/Houthi_insurgency_in_Yemen); the shares inside it are estimates (no source gives an area).
    "ye-amran": 25,
    "ye-al-jawf": 5,
    "ye-al-jawf-p2": 5,
    "ye-hajjah": 10,
    // Afghanistan (the start-wars draft for Afghanistan, part 3.4, fe5e9190): the Taliban's share of each province's people, estimates inside the Pentagon's
    // picture of the day – the government "firmly in control of all of Afghanistan's major cities and 34 provincial capitals", the insurgency
    // holding "rural areas in which it has traditionally held power" (Report on Progress Toward Security and Stability in Afghanistan, November
    // 2013: https://www.globalsecurity.org/military/library/report/2013/afghanistan-security-stability_201311.htm). About 7.5% of the people in all;
    // SIGAR's later count, 71.7% of the districts the government's in late 2015, after the Taliban's offensive, bounds it above. A floor: the four
    // districts a UN mission found them holding outright in April 2014 (https://controlmaps.polgeonow.com/2018/11/afghanistan-taliban-control-map-2014/).
    // The draft's 2–3% of Herat, Ghor, Takhar, Badakhshan and Sar-e Pol are left out by the date's rule above.
    "af-helmand": 25,
    "af-kandahar": 15,
    "af-zabul": 25,
    "af-urozgan": 25,
    "af-urozgan-2": 25,
    "af-farah": 12,
    "af-nimruz": 5,
    "af-paktika": 15,
    "af-paktia": 5,
    "af-khost": 5,
    "af-ghazni": 15,
    "af-logar": 8,
    "af-maidan-wardak": 15,
    "af-kunar": 12,
    "af-nuristan": 20,
    "af-nangarhar": 8,
    "af-laghman": 5,
    "af-herat-shindand": 8,
    "af-herat-herat-south-east": 5,
    "af-badghis": 12,
    "af-faryab": 8,
    "af-kunduz": 10,
    "af-baghlan": 5,
    // Somalia: al-Shabaab's share of each province's people on the eve of the army's and AMISOM's Operation Eagle, estimates
    // inside the dated picture – the towns it lost in March 2014, Hudur on the 7th, Wajid on the 8th, Bulo Burde about the
    // 13th, Qoryooley, El Bur on the 26th (UN S/2014/330: https://digitallibrary.un.org/record/771039; Critical Threats, Gulf
    // of Aden Security Review, 10 March 2014: https://criticalthreats.org/briefs/gulf-of-aden-security-review/gulf-of-aden-security-review-march-10-2014),
    // and the countryside the State Department names above. Banaadir, the north and the towns taken in 2011–2012 (Beledweyne,
    // Baidoa, Afgooye, Merca, Kismayo, Jowhar) are the government's.
    "so-bakool": 70,
    "so-bay": 30,
    "so-lower-shebelle": 45,
    "so-middle-shebelle": 35,
    "so-hiran": 20,
    "so-galguduud": 30,
    "so-gedo": 20,
    "so-lower-juba": 15,
  },
  // The towns on the contesting side's side of the front on 16 January 2014 (names as in public/maps): ISIL has Fallujah.
  provinceTaken: {
    "iq-al-anbar": ["Al Fallūjah"],
    // Somalia: the towns al-Shabaab held in January and lost in March (above), El Dher and Jamame, both still its.
    "so-bakool": ["Hudur"],
    "so-hiran": ["Buulobarde"],
    "so-lower-shebelle": ["Qoryooley"],
    "so-galguduud": ["Ceeldheer"],
    "so-lower-juba": ["Jamame"],
  },
  provinceContested: {
    "sy-rif-dimashq": "syrian-opposition",
    "sy-latakia": "syrian-opposition",
    "sy-hama": "syrian-opposition",
    "sy-homs": "syrian-opposition",
    "sy-daraa": "syria",
    "sy-aleppo": "syria",
    "sy-aleppo-manbij": "syrian-opposition",
    "sy-idlib": "syria",
    "sy-deir-ez-zor": "syria",
    "iq-al-anbar": "isil",
    "ye-amran": "houthis",
    "ye-al-jawf": "houthis",
    "ye-al-jawf-p2": "houthis",
    "ye-hajjah": "houthis",
    "af-helmand": "taliban",
    "af-kandahar": "taliban",
    "af-zabul": "taliban",
    "af-urozgan": "taliban",
    "af-urozgan-2": "taliban",
    "af-farah": "taliban",
    "af-nimruz": "taliban",
    "af-paktika": "taliban",
    "af-paktia": "taliban",
    "af-khost": "taliban",
    "af-ghazni": "taliban",
    "af-logar": "taliban",
    "af-maidan-wardak": "taliban",
    "af-kunar": "taliban",
    "af-nuristan": "taliban",
    "af-nangarhar": "taliban",
    "af-laghman": "taliban",
    "af-herat-shindand": "taliban",
    "af-herat-herat-south-east": "taliban",
    "af-badghis": "taliban",
    "af-faryab": "taliban",
    "af-kunduz": "taliban",
    "af-baghlan": "taliban",
    "so-bakool": "al-shabaab",
    "so-bay": "al-shabaab",
    "so-lower-shebelle": "al-shabaab",
    "so-middle-shebelle": "al-shabaab",
    "so-hiran": "al-shabaab",
    "so-galguduud": "al-shabaab",
    "so-gedo": "al-shabaab",
    "so-lower-juba": "al-shabaab",
  },
  // The Maidan on the start date: a mass camp in Kyiv, with the west behind it.
  protests: [
    {
      title: { ru: "Евромайдан", uk: "Євромайдан", en: "Euromaidan" },
      country: "ukraine",
      stage: "rally",
      size: 200,
      where: ["ua-kyiv-2", "ua-lviv", "ua-ivano-frankivsk", "ua-ternopil", "ua-volyn"],
      demands: {
        ru: "Отставка Януковича и правительства Азарова, отмена законов 16 января, досрочные выборы, подписание соглашения с ЕС",
        uk: "Відставка Януковича й уряду Азарова, скасування законів 16 січня, дострокові вибори, підписання угоди з ЄС",
        en: "Yanukovych and the Azarov government to resign, the 16 January laws repealed, early elections, the EU agreement signed",
      },
      by: { ru: "Кличко, Яценюк, Тягнибок; Самооборона Майдана", uk: "Кличко, Яценюк, Тягнибок; Самооборона Майдану", en: "Klitschko, Yatsenyuk, Tyahnybok; the Maidan Self-Defence" },
      support: 45,
      organisation: 75,
      killed: 0,
    },
  ],
  // The pillars of Yanukovych's power on the start date.
  loyalty: { ukraine: { army: 50, police: 80, security: 55, elites: 45 } },
  countries: {
    // The Palestinian Authority in Ramallah: its president's term ran out in 2009 and no vote has been held since 2006.
    palestine: {
      name: { ru: "Палестина", uk: "Палестина", en: "Palestine" },
      color: "#aa7d50",
      leader: "President Mahmoud Abbas; PM Rami Hamdallah",
      government: {
        ru: "Президентское правление Палестинской администрации, без выборов с 2006 года",
        uk: "Президентське правління Палестинської адміністрації, без виборів з 2006 року",
        en: "Presidential rule of the Palestinian Authority, no elections since 2006",
      },
      stats: { stability: 35, economy: 5, military: 10 },
    },
    // Hamas rules Gaza, which it does not own; a movement holds land it does not own, so it is dormant.
    hamas: {
      name: { ru: "ХАМАС", uk: "ХАМАС", en: "Hamas" },
      color: "#4f7a3a",
      leader: "Gaza PM Ismail Haniyeh; Political Bureau chief Khaled Mashal",
      government: { ru: "Исламистское движение, правящее сектором Газа с 2007 года", uk: "Ісламістський рух, що править сектором Газа з 2007 року", en: "Islamist movement ruling the Gaza Strip since 2007" },
      stats: { stability: 50, economy: 2, military: 15 },
      dormant: true,
    },
    ...unrecognisedCountries("2014"),
    ukraine: {
      name: { ru: "Украина", uk: "Україна", en: "Ukraine" },
      color: "#e0b93c",
      leader: "President Viktor Yanukovych; PM Mykola Azarov",
      government: { ru: "Президентско-парламентская республика", uk: "Президентсько-парламентська республіка", en: "Semi-presidential republic" },
      stats: { stability: 30, economy: 30, military: 25 },
    },
    russia: {
      name: { ru: "Россия", uk: "Росія", en: "Russia" },
      color: "#4f7d4c",
      leader: "President Vladimir Putin; PM Dmitry Medvedev",
      government: { ru: "Персоналистская авторитарная республика", uk: "Персоналістська авторитарна республіка", en: "Personalist authoritarian republic" },
      stats: { stability: 70, economy: 60, military: 75 },
    },
    belarus: {
      name: { ru: "Беларусь", uk: "Білорусь", en: "Belarus" },
      color: "#7fa86f",
      leader: "President Alexander Lukashenko",
      government: { ru: "Авторитарная республика", uk: "Авторитарна республіка", en: "Authoritarian republic" },
      stats: { stability: 55, economy: 25, military: 25 },
    },
    usa: {
      name: { ru: "США", uk: "США", en: "United States" },
      color: "#6680c2",
      leader: "President Barack Obama",
      government: { ru: "Федеративная республика", uk: "Федеративна республіка", en: "Federal republic" },
      stats: { stability: 65, economy: 90, military: 100 },
    },
    uk: {
      name: { ru: "Великобритания", uk: "Велика Британія", en: "United Kingdom" },
      color: "#d0666b",
      leader: "PM David Cameron",
      government: MONARCHY,
      stats: { stability: 65, economy: 75, military: 60 },
    },
    germany: {
      name: { ru: "Германия", uk: "Німеччина", en: "Germany" },
      color: "#6f7277",
      leader: "Chancellor Angela Merkel",
      government: { ru: "Федеративная парламентская республика", uk: "Федеративна парламентська республіка", en: "Federal parliamentary republic" },
      stats: { stability: 80, economy: 85, military: 40 },
    },
    france: {
      name: { ru: "Франция", uk: "Франція", en: "France" },
      color: "#4a72b8",
      leader: "President François Hollande",
      government: { ru: "Пятая республика", uk: "П'ята республіка", en: "Fifth Republic" },
      stats: { stability: 55, economy: 75, military: 60 },
    },
    poland: {
      name: { ru: "Польша", uk: "Польща", en: "Poland" },
      color: "#d27b93",
      leader: "President Bronisław Komorowski; PM Donald Tusk",
      government: PARLIAMENTARY,
      stats: { stability: 65, economy: 60, military: 40 },
    },
    lithuania: {
      name: { ru: "Литва", uk: "Литва", en: "Lithuania" },
      color: "#c2c34f",
      leader: "President Dalia Grybauskaitė",
      government: PARLIAMENTARY,
      stats: { stability: 65, economy: 45, military: 10 },
    },
    china: {
      name: { ru: "Китай", uk: "Китай", en: "China" },
      color: "#cf3d2e",
      leader: "General Secretary Xi Jinping",
      government: { ru: "Однопартийное коммунистическое государство", uk: "Однопартійна комуністична держава", en: "One-party communist state" },
      stats: { stability: 75, economy: 85, military: 75 },
    },
    turkey: {
      name: { ru: "Турция", uk: "Туреччина", en: "Turkey" },
      color: "#4f9a8c",
      leader: "PM Recep Tayyip Erdoğan; President Abdullah Gül",
      government: PARLIAMENTARY,
      stats: { stability: 55, economy: 55, military: 60 },
    },
    india: {
      name: { ru: "Индия", uk: "Індія", en: "India" },
      color: "#e0a458",
      leader: "PM Manmohan Singh",
      government: { ru: "Федеративная парламентская республика", uk: "Федеративна парламентська республіка", en: "Federal parliamentary republic" },
      stats: { stability: 55, economy: 60, military: 65 },
    },
    japan: {
      name: { ru: "Япония", uk: "Японія", en: "Japan" },
      color: "#e6d6a6",
      leader: "PM Shinzō Abe",
      government: MONARCHY,
      stats: { stability: 75, economy: 85, military: 45 },
    },
    italy: {
      name: { ru: "Италия", uk: "Італія", en: "Italy" },
      color: "#5a9d55",
      leader: "PM Enrico Letta",
      government: PARLIAMENTARY,
      stats: { stability: 50, economy: 65, military: 45 },
    },
    iran: {
      name: { ru: "Иран", uk: "Іран", en: "Iran" },
      color: "#7fae86",
      leader: "Supreme Leader Ali Khamenei; President Hassan Rouhani",
      government: { ru: "Исламская республика", uk: "Ісламська республіка", en: "Islamic republic" },
      stats: { stability: 55, economy: 35, military: 50 },
    },
    moldova: {
      name: { ru: "Молдова", uk: "Молдова", en: "Moldova" },
      color: "#d4a65c",
      leader: "PM Iurie Leancă; President Nicolae Timofti",
      government: PARLIAMENTARY,
      stats: { stability: 40, economy: 15, military: 5 },
    },
    georgia: {
      name: { ru: "Грузия", uk: "Грузія", en: "Georgia" },
      color: "#c96f6f",
      leader: "PM Irakli Garibashvili; President Giorgi Margvelashvili",
      government: PARLIAMENTARY,
      stats: { stability: 50, economy: 20, military: 15 },
    },
    kazakhstan: {
      name: { ru: "Казахстан", uk: "Казахстан", en: "Kazakhstan" },
      color: "#6fb1c4",
      leader: "President Nursultan Nazarbayev",
      government: PRESIDENTIAL,
      stats: { stability: 60, economy: 40, military: 20 },
    },
    hungary: {
      name: { ru: "Венгрия", uk: "Угорщина", en: "Hungary" },
      color: "#9fb06a",
      leader: "PM Viktor Orbán",
      government: PARLIAMENTARY,
      stats: { stability: 60, economy: 45, military: 20 },
    },
    romania: {
      name: { ru: "Румыния", uk: "Румунія", en: "Romania" },
      color: "#d8bd46",
      leader: "President Traian Băsescu; PM Victor Ponta",
      government: { ru: "Полупрезидентская республика", uk: "Напівпрезидентська республіка", en: "Semi-presidential republic" },
      stats: { stability: 50, economy: 40, military: 25 },
    },
    finland: {
      name: { ru: "Финляндия", uk: "Фінляндія", en: "Finland" },
      color: "#e3dfd0",
      leader: "President Sauli Niinistö; PM Jyrki Katainen",
      government: PARLIAMENTARY,
      stats: { stability: 80, economy: 60, military: 35 },
    },
    sweden: {
      name: { ru: "Швеция", uk: "Швеція", en: "Sweden" },
      color: "#5a97c9",
      leader: "PM Fredrik Reinfeldt",
      government: MONARCHY,
      stats: { stability: 80, economy: 65, military: 30 },
    },
    "north-korea": {
      name: { ru: "КНДР", uk: "КНДР", en: "North Korea" },
      color: "#a05a6a",
      leader: "Supreme Leader Kim Jong Un",
      government: { ru: "Тоталитарная диктатура", uk: "Тоталітарна диктатура", en: "Totalitarian dictatorship" },
      stats: { stability: 60, economy: 10, military: 50 },
    },
    "south-korea": {
      name: { ru: "Южная Корея", uk: "Південна Корея", en: "South Korea" },
      color: "#7f9fc9",
      leader: "President Park Geun-hye",
      government: PRESIDENTIAL,
      stats: { stability: 65, economy: 70, military: 60 },
    },
    taiwan: {
      name: { ru: "Тайвань", uk: "Тайвань", en: "Taiwan" },
      color: "#5a86c6",
      leader: "President Ma Ying-jeou",
      government: { ru: "Полупрезидентская республика", uk: "Напівпрезидентська республіка", en: "Semi-presidential republic" },
      stats: { stability: 65, economy: 65, military: 40 },
    },
    "saudi-arabia": {
      name: { ru: "Саудовская Аравия", uk: "Саудівська Аравія", en: "Saudi Arabia" },
      color: "#6f9e5a",
      leader: "King Abdullah",
      government: { ru: "Абсолютная монархия", uk: "Абсолютна монархія", en: "Absolute monarchy" },
      stats: { stability: 60, economy: 60, military: 45 },
    },
    brazil: {
      name: { ru: "Бразилия", uk: "Бразилія", en: "Brazil" },
      color: "#4f9a5f",
      leader: "President Dilma Rousseff",
      government: { ru: "Федеративная президентская республика", uk: "Федеративна президентська республіка", en: "Federal presidential republic" },
      stats: { stability: 50, economy: 55, military: 35 },
    },
    canada: {
      name: { ru: "Канада", uk: "Канада", en: "Canada" },
      color: "#c44f4f",
      leader: "PM Stephen Harper",
      government: MONARCHY,
      stats: { stability: 75, economy: 70, military: 30 },
    },
    australia: {
      name: { ru: "Австралия", uk: "Австралія", en: "Australia" },
      color: "#d88a5a",
      leader: "PM Tony Abbott",
      government: MONARCHY,
      stats: { stability: 75, economy: 65, military: 35 },
    },
    // Syria and Anbar: the civil war in its fourth year, the rebels' war on ISIL since 3 January, ISIL's hold on Raqqa and Fallujah.
    syria: {
      name: { ru: "Сирия", uk: "Сирія", en: "Syria" },
      color: "#b5654a",
      leader: "President Bashar al-Assad; PM Wael al-Halqi",
      government: { ru: "Авторитарная республика партии Баас", uk: "Авторитарна республіка партії Баас", en: "Authoritarian republic of the Ba'ath Party" },
      stats: { stability: 30, economy: 4, military: 30 },
    },
    "syrian-opposition": {
      name: { ru: "Сирийская оппозиция", uk: "Сирійська опозиція", en: "Syrian opposition" },
      color: "#5a9a5a",
      leader: "Coalition leader Ahmad Jarba; Supreme Military Council chief Salim Idris",
      government: { ru: "Коалиция и повстанческие бригады: ССА, Исламский фронт, Фронт ан-Нусра", uk: "Коаліція та повстанські бригади: ВСА, Ісламський фронт, Фронт ан-Нусра", en: "The Coalition and the rebel brigades: the Free Syrian Army, the Islamic Front, the Nusra Front" },
      stats: { stability: 35, economy: 3, military: 25 },
      dormant: true,
    },
    isil: {
      name: { ru: "Исламское государство Ирака и Леванта", uk: "Ісламська держава Іраку та Леванту", en: "Islamic State of Iraq and the Levant" },
      color: "#2f2f2f",
      leader: "Emir Abu Bakr al-Baghdadi",
      government: { ru: "Джихадистское протогосударство с центром в Ракке", uk: "Джихадистська протодержава з центром у Ракці", en: "Jihadist proto-state centred on Raqqa" },
      stats: { stability: 55, economy: 4, military: 30 },
      dormant: true,
    },
    rojava: {
      name: { ru: "Курдское самоуправление (Рожава)", uk: "Курдське самоврядування (Рожава)", en: "Kurdish self-administration (Rojava)" },
      color: "#d4b04a",
      leader: "PYD co-chairs Saleh Muslim and Asya Abdullah",
      government: { ru: "Курдское самоуправление (ПДС и её отряды самообороны)", uk: "Курдське самоврядування (ПДС та її загони самооборони)", en: "Kurdish self-administration (the PYD and its YPG)" },
      stats: { stability: 50, economy: 3, military: 20 },
      dormant: true,
    },
    iraq: {
      name: { ru: "Ирак", uk: "Ірак", en: "Iraq" },
      color: "#9a8f5f",
      leader: "PM Nouri al-Maliki",
      government: { ru: "Федеративная парламентская республика", uk: "Федеративна парламентська республіка", en: "Federal parliamentary republic" },
      stats: { stability: 30, economy: 30, military: 35 },
    },
    // Yemen: the transitional government in Sana'a; the Houthis hold Sa'dah and push into Amran (a movement holds land it does not own: dormant, with troops).
    yemen: {
      name: { ru: "Йемен", uk: "Ємен", en: "Yemen" },
      color: "#a8826a",
      leader: "President Abdrabbuh Mansur Hadi; PM Mohammed Basindawa",
      government: { ru: "Переходное правительство по Инициативе стран Залива", uk: "Перехідний уряд за Ініціативою країн Затоки", en: "Transitional government under the Gulf initiative" },
      stats: { stability: 30, economy: 3, military: 20 },
    },
    houthis: {
      name: { ru: "Хуситы (Ансар Аллах)", uk: "Хусити (Ансар Аллах)", en: "Houthis (Ansar Allah)" },
      color: "#3f7f6f",
      leader: "Leader Abdul-Malik al-Houthi",
      government: { ru: "Повстанческое движение, правящее Саадой", uk: "Повстанський рух, що править Саадою", en: "Rebel movement ruling Sa'dah" },
      stats: { stability: 55, economy: 1, military: 14 },
      dormant: true,
    },
    // Afghanistan: the Islamic Republic under President Hamid Karzai (the start-wars draft for Afghanistan, part 3.4, fe5e9190); the colour the map's
    // (engine/colors.ts). The stats are estimates, as the other sides' of the date.
    afghanistan: {
      name: { ru: "Афганистан", uk: "Афганістан", en: "Afghanistan" },
      color: "#b0a070",
      leader: "President Hamid Karzai",
      government: { ru: "Исламская республика (президентская)", uk: "Ісламська республіка (президентська)", en: "Islamic republic (presidential)" },
      stats: { stability: 30, economy: 3, military: 25 },
    },
    // Afghanistan: the Taliban (the Quetta Shura, with the Haqqani network and the Peshawar Shura under it) against the
    // republic (the start-wars draft for Afghanistan, part 3.4, fe5e9190): a movement that holds land it does not own, dormant, with troops.
    // Mullah Omar died on 23 April 2013; the movement hid it until July 2015, so on the date the world takes him for its leader.
    taliban: {
      name: { ru: "Талибан (Исламский эмират)", uk: "Талібан (Ісламський емірат)", en: "Taliban (Islamic Emirate)" },
      color: "#d9d3b8",
      leader: "Mullah Mohammad Omar, leader of the Islamic Emirate",
      government: { ru: "Повстанческий Исламский эмират (Кветтская шура)", uk: "Повстанський Ісламський емірат (Кветтська шура)", en: "Insurgent Islamic Emirate (the Quetta Shura)" },
      stats: { stability: 50, economy: 1, military: 15 },
      dormant: true,
    },
    // Somalia: the Federal Government, the first permanent one since 1991 after the transitional ones of 2000-2012, under
    // President Hassan Sheikh Mohamud (elected by parliament on 10 September 2012; Wikidata Q319153,
    // https://www.wikidata.org/wiki/Q319153). Its writ runs little beyond Mogadishu and the towns the African Union's AMISOM
    // and the army took from al-Shabaab, which holds much of the south; Somaliland keeps the north-west, Puntland the
    // north-east. Stability below the grip a state needs to take back a breakaway by war (engine/movements.ts). The stats
    // are estimates, as the other sides' of the date.
    somalia: {
      name: { ru: "Сомали", uk: "Сомалі", en: "Somalia" },
      color: "#b9a05c",
      leader: "President Hassan Sheikh Mohamud",
      government: {
        ru: "Федеративная парламентская республика: федеральное правительство под защитой АМИСОМ",
        uk: "Федеративна парламентська республіка: федеральний уряд під захистом АМІСОМ",
        en: "Federal parliamentary republic: a federal government under AMISOM's protection",
      },
      stats: { stability: 15, economy: 1, military: 5 },
    },
    // Al-Shabaab (Harakat al-Shabaab al-Mujahideen), al-Qaeda's affiliate since 2012, under its emir Ahmed Abdi Godane (Wikidata
    // Q1825075, https://www.wikidata.org/wiki/Q1825075; killed by an American strike on 1 September 2014): out of Mogadishu since
    // August 2011 and Kismayo since September 2012, it still rules much of the south (provinceControllers and provinceHeld above).
    // A movement holding land it does not own: dormant, with troops. The stats are estimates.
    "al-shabaab": {
      name: { ru: "Аш-Шабаб", uk: "Аш-Шабаб", en: "Al-Shabaab" },
      color: "#5e5a45",
      leader: "Emir Ahmed Abdi Godane",
      government: {
        ru: "Повстанческое исламистское движение, правящее большей частью юга Сомали",
        uk: "Повстанський ісламістський рух, що править більшою частиною півдня Сомалі",
        en: "Insurgent Islamist movement ruling much of southern Somalia",
      },
      stats: { stability: 45, economy: 1, military: 10 },
      dormant: true,
    },
  },
  wars: [
    {
      id: "syrian-civil-war",
      name: { ru: "Гражданская война в Сирии", uk: "Громадянська війна в Сирії", en: "Syrian Civil War" },
      attackers: ["syrian-opposition"],
      defenders: ["syria"],
      since: "2011-03-15",
      civil: { of: "syria", rebels: "syrian-opposition", how: "rising", legitimacy: { government: 45, rebels: 35 } },
    },
    {
      // The rebels turned on ISIL in the first days of January (3 January).
      id: "rebel-isil-war",
      name: { ru: "Война повстанцев с ИГИЛ", uk: "Війна повстанців з ІДІЛ", en: "Rebel–ISIL war" },
      attackers: ["syrian-opposition"],
      defenders: ["isil"],
      since: "2014-01-03",
    },
    {
      // ISIL against the government's bases (the Deir ez-Zor airport besieged until 10 January). Since the first battle with the army that Wikipedia dates:
      // Menagh Air Base fell to "the rebels and Islamists (including ISIL)" on 6 August 2013 (https://en.wikipedia.org/wiki/Menagh_Air_Base).
      id: "isil-syria-war",
      name: { ru: "Война ИГИЛ с правительством Сирии", uk: "Війна ІДІЛ з урядом Сирії", en: "ISIL–Syrian government war" },
      attackers: ["isil"],
      defenders: ["syria"],
      since: "2013-08-06",
    },
    {
      // The Kurds' fight with ISIL in Hasakah and Raqqa: the YPG's war with the Islamist factions begins at Ras al-Ayn on 16 July 2013 (https://en.wikipedia.org/wiki/Rojava%E2%80%93Islamist_conflict).
      id: "rojava-isil-war",
      name: { ru: "Война ИГИЛ с курдами Рожавы", uk: "Війна ІДІЛ з курдами Рожави", en: "ISIL–Rojava war" },
      attackers: ["isil"],
      defenders: ["rojava"],
      since: "2013-07-16",
    },
    {
      // The Anbar campaign began on 30 December 2013 (Iraq Update #41, ISW); ISIL and the tribesmen took Fallujah on 4 January.
      id: "iraq-isil-war",
      name: { ru: "Война в Анбаре", uk: "Війна в Анбарі", en: "Anbar campaign" },
      attackers: ["isil"],
      defenders: ["iraq"],
      since: "2013-12-30",
    },
    {
      // The Sa'dah wars began on 18 June 2004 (https://en.wikipedia.org/wiki/Houthi_insurgency_in_Yemen). The ceasefire of 2010 with the government stands on paper; in the first weeks of 2014 the Houthis fight the Salafis in Dammaj
      // and the Hashid tribes and Islah, who are allied to the government. The Ukrainian name is the title of the Ukrainian Wikipedia article.
      id: "houthi-insurgency",
      name: { ru: "Восстание хуситов в Йемене", uk: "Шиїтський заколот у Ємені", en: "Houthi insurgency" },
      attackers: ["houthis"],
      defenders: ["yemen"],
      since: "2004-06-18",
    },
    {
      // The Taliban's war on the republic since the coalition's strikes of 7 October 2001 (https://en.wikipedia.org/wiki/War_in_Afghanistan_(2001%E2%80%932021)),
      // a rising against the republic (the start-wars draft for Afghanistan, part 3.4, fe5e9190; the legitimacy an estimate). The United States and Britain
      // are on its side: their ISAF contingents fight where they stand (`garrisons` below), which needs their power in the war.
      id: "afghan-insurgency",
      name: { ru: "Война в Афганистане", uk: "Війна в Афганістані", en: "War in Afghanistan" },
      attackers: ["taliban"],
      defenders: ["afghanistan", "usa", "uk"],
      since: "2001-10-07",
      civil: { of: "afghanistan", rebels: "taliban", how: "rising", legitimacy: { government: 50, rebels: 20 } },
    },
    {
      // Al-Shabaab's war on the Somali government, the transitional one until 2012, since the Ethiopian army left in January 2009
      // (https://en.wikipedia.org/wiki/Somali_Civil_War_(2009%E2%80%93present)): a rising against the federal government (the
      // legitimacy an estimate). Uganda and Burundi are on its side: their AMISOM contingents fight where they stand (`garrisons` below).
      id: "al-shabaab-insurgency",
      name: { ru: "Гражданская война в Сомали", uk: "Громадянська війна в Сомалі", en: "Somali Civil War" },
      attackers: ["al-shabaab"],
      defenders: ["somalia", "uganda", "burundi"],
      since: "2009-01-31",
      civil: { of: "somalia", rebels: "al-shabaab", how: "rising", legitimacy: { government: 40, rebels: 15 } },
    },
  ],
  // ISAF's two largest contingents, part of their armies (engine/garrisons.ts), until the mandate's end on 31 December 2014: ISAF's
  // table of troop contributing nations "as at 15 Jan 14" – the United States 38,000, Britain 5,200, 57,614 from 49 nations in all
  // (https://battle-updates.com/update/news-in-brief-571/, the brief of 25 January 2014, "Source: ISAF"). The other 47 nations'
  // 14,414 – Germany's 3,077, Italy's 2,159, Georgia's 1,560 the largest – are left out: their countries are not in the war.
  garrisons: [
    // AMISOM's two largest contingents, part of their armies: Uganda's 6,223 and Burundi's 5,432 of the 20,674 the Army War
    // College's PKSOI lists (undated: https://pksoi.armywarcollege.edu/index.php/amisom-deployment-of-forces/; the African Union
    // raised the ceiling to 22,126 in March 2014). Ethiopia's 4,395, in the mission from January 2014, and Kenya's are left out:
    // neighbours, their whole armies would join the war on the engine's front, which history did not see; Djibouti's 960 and
    // Sierra Leone's are small. The same contingents stayed when AMISOM gave way to ATMIS in April 2022: no day to leave.
    { by: "uganda", in: "somalia", troops: 6.2, name: { ru: "АМИСОМ", uk: "АМІСОМ", en: "AMISOM" }, source: "https://pksoi.armywarcollege.edu/index.php/amisom-deployment-of-forces/" },
    { by: "burundi", in: "somalia", troops: 5.4, name: { ru: "АМИСОМ", uk: "АМІСОМ", en: "AMISOM" }, source: "https://pksoi.armywarcollege.edu/index.php/amisom-deployment-of-forces/" },
    { by: "usa", in: "afghanistan", troops: 38, until: "2014-12-31", name: { ru: "МССБ", uk: "МССБ", en: "ISAF" }, source: "https://battle-updates.com/update/news-in-brief-571/" },
    { by: "uk", in: "afghanistan", troops: 5.2, until: "2014-12-31", name: { ru: "МССБ", uk: "МССБ", en: "ISAF" }, source: "https://battle-updates.com/update/news-in-brief-571/" },
  ],
  alliances: withTreaties([
    {
      id: "un",
      kind: "organization",
      name: { ru: "Организация Объединённых Наций", uk: "Організація Об'єднаних Націй", en: "United Nations" },
      // Everyone but Kosovo, Northern Cyprus and Taiwan.
      members: [],
      allExcept: ["kosovo", "northern-cyprus", "taiwan", ...unrecognisedTags("2014")],
      since: "1945-10-24",
    },
    {
      id: "nato",
      name: { ru: "НАТО", uk: "НАТО", en: "NATO" },
      members: NATO_2014,
      since: "1949-04-04",
    },
    {
      id: "eu",
      kind: "organization",
      name: { ru: "Европейский союз", uk: "Європейський союз", en: "European Union" },
      members: EU_2014,
      since: "1993-11-01",
    },
    {
      id: "csto",
      name: { ru: "ОДКБ", uk: "ОДКБ", en: "CSTO" },
      members: ["russia", "belarus", "armenia", "kazakhstan", "kyrgyzstan", "tajikistan"],
      since: "1992-05-15",
    },
    {
      id: "union-state",
      kind: "organization",
      name: { ru: "Союзное государство", uk: "Союзна держава", en: "Union State" },
      members: ["russia", "belarus"],
      since: "1999-12-08",
    },
    {
      id: "customs-union",
      kind: "trade",
      name: { ru: "Таможенный союз", uk: "Митний союз", en: "Eurasian Customs Union" },
      members: ["russia", "belarus", "kazakhstan"],
      since: "2010-01-01",
    },
  ], TERMS_2014, TREATIES_2014),
  featured: ["ukraine", "russia", "usa", "poland", "germany", "belarus", "lithuania", "uk", "turkey", "moldova"],
  // A week before the "dictatorship laws": the Maidan thinner after the holidays, no law against it yet.
  variants: {
    eve: {
      startDate: "2014-01-09",
      tagline: {
        ru: "Майдан выстоял праздники, а власть думает, что площадь можно пересидеть.",
        uk: "Майдан вистояв свята, а влада думає, що площу можна пересидіти.",
        en: "The Maidan has held out through the holidays, and the government thinks it can wait the square out.",
      },
      story: {
        ru: "9 января 2014 года лагерь протестующих на киевской площади Независимости, Майдане, начинает восьмую неделю. Протест начался в ноябре, когда президент Виктор Янукович отказался подписать соглашение об ассоциации с Европейским союзом, и стал массовым после того, как «Беркут» избил студентов на площади. Палатки, кухни и баррикады простояли Новый год и Рождество, хотя людей стало меньше, чем в декабре.\n\nВласть считает, что время работает на неё. В декабре Россия дала Украине кредит в пятнадцать миллиардов долларов и снизила цену на газ, и первые три миллиарда уже пришли. Премьер-министр Николай Азаров называет протестующих угрозой экономике; лидеры оппозиции Виталий Кличко, Арсений Яценюк и Олег Тягнибок каждое воскресенье собирают вече, но плана дальше площади у них нет. Активистов избивают на улицах, журналистку Татьяну Черновол жестоко избили 25 декабря, а радикальные группы теряют терпение.\n\nЕвропейский союз и США призывают к переговорам и предостерегают от силы; Москва называет протесты попыткой переворота при поддержке Запада. Экономика Украины на грани дефолта, а Партия регионов, которая вместе с коммунистами контролирует Раду, ищет способ покончить с протестом без схватки, которую может проиграть. Угаснет ли площадь, ударит ли власть и останется ли кризис в границах Украины, пока не решено.",
        uk: "9 січня 2014 року табір протестувальників на київському майдані Незалежності, Майдані, починає восьмий тиждень. Протест почався в листопаді, коли президент Віктор Янукович відмовився підписати угоду про асоціацію з Європейським Союзом, і став масовим після того, як «Беркут» побив студентів на площі. Намети, кухні й барикади вистояли Новий рік і Різдво, хоча людей поменшало порівняно з груднем.\n\nВлада вважає, що час працює на неї. У грудні Росія дала Україні кредит у п'ятнадцять мільярдів доларів і знизила ціну на газ, і перші три мільярди вже надійшли. Прем'єр-міністр Микола Азаров називає протестувальників загрозою економіці; лідери опозиції Віталій Кличко, Арсеній Яценюк і Олег Тягнибок щонеділі збирають віче, але плану далі площі в них немає. Активістів б'ють на вулицях, журналістку Тетяну Чорновол жорстоко побили 25 грудня, а радикальні групи втрачають терпіння.\n\nЄвропейський Союз і США закликають до переговорів і застерігають від сили; Москва називає протести спробою перевороту за підтримки Заходу. Економіка України на межі дефолту, а Партія регіонів, яка разом із комуністами контролює Раду, шукає способу покінчити з протестом без сутички, яку може програти. Чи згасне площа, чи вдарить влада і чи лишиться криза в межах України, поки не вирішено.",
        en: "On 9 January 2014 the protest camp on Kyiv's Independence Square, the Maidan, enters its eighth week. It began in November, when President Viktor Yanukovych refused to sign an association agreement with the European Union, and became a mass movement after riot police beat students on the square. The tents, kitchens and barricades have stood through the New Year and Orthodox Christmas, though the crowds are smaller than in December.\n\nThe government believes time is on its side. In December Russia lent Ukraine fifteen billion dollars and cut the price of gas, and the first three billion have arrived. Prime Minister Mykola Azarov calls the protesters a threat to the economy; the opposition leaders Vitali Klitschko, Arseniy Yatsenyuk and Oleh Tyahnybok hold a rally every Sunday, but have no plan beyond the square. Activists are beaten in the streets, the journalist Tetiana Chornovol savagely on 25 December, and the radical groups are losing patience.\n\nThe European Union and the United States urge talks and warn against force; Moscow calls the protests a Western-backed attempt at a coup. Ukraine's economy is close to default, and the Party of Regions, which controls parliament with the Communists, is looking for a way to end the protest without a fight it might lose. Whether the square fades away, whether the government strikes and whether the crisis stays within Ukraine's borders is still open.",
      },
      briefing: {
        ru: "9 января 2014 года. Семь недель назад Янукович отказался подписать соглашение об ассоциации с ЕС, и Киев вышел на Майдан. После избиения студентов «Беркутом» протест стал массовым: палатки, баррикады, захваченные КГГА и Дом профсоюзов, самооборона. Теперь, после праздников, людей стало меньше, кредит Москвы в $15 млрд начал поступать, и власть надеется пересидеть площадь. Кличко, Яценюк и Тягнибок каждое воскресенье созывают вече, радикалы хотят большего. Играйте за Януковича и решайте, уступить, ждать или ударить; за Россию, Запад или соседей – решайте, на чью сторону встать.",
        uk: "9 січня 2014 року. Сім тижнів тому Янукович відмовився підписати угоду про асоціацію з ЄС, і Київ вийшов на Майдан. Після побиття студентів «Беркутом» протест став масовим: намети, барикади, захоплені КМДА й Будинок профспілок, самооборона. Тепер, після свят, людей поменшало, кредит Москви в $15 млрд почав надходити, і влада сподівається пересидіти площу. Кличко, Яценюк і Тягнибок щонеділі скликають віче, радикали хочуть більшого. Грайте за Януковича й вирішуйте, поступитися, чекати чи вдарити; за Росію, Захід чи сусідів – вирішуйте, на чий бік стати.",
        en: "9 January 2014. Seven weeks ago Yanukovych refused to sign the Association Agreement with the EU, and Kyiv went out onto the Maidan. After the Berkut riot police beat students the protest became a mass movement: tents, barricades, the occupied city hall and Trade Unions building, a self-defence force. Now, after the holidays, the crowds have thinned, Moscow's $15 billion loan has begun to arrive, and the government hopes to wait the square out. Klitschko, Yatsenyuk and Tyahnybok call a rally every Sunday; the radicals want more. Play Yanukovych and decide whether to give way, wait or strike; play Russia, the West or the neighbours and decide whose side to take.",
      },
      context: `Date: Thursday 9 January 2014. The Euromaidan protest enters its eighth week, after the New Year and Orthodox Christmas (7 January).
${STARTED_2014}
Now: the Maidan is a permanent camp with tents, kitchens, a stage and barricades, thinner after the holidays; the Maidan Self-Defence (Andriy Parubiy) has thousands of men in companies; Automaidan drives to officials' homes; Right Sector (Dmytro Yarosh) is a small radical force ready to fight. Sunday rallies (the "people's veche") draw tens of thousands; Kyiv, Lviv and the west are with the protest, the east and south mostly against it or indifferent. Activists have been beaten and some have vanished; the journalist Tetiana Chornovol was savagely beaten on 25 December. The protesters demand the government's resignation, punishment for the beating of the students, the release of those detained, early elections and the EU agreement. No law against the protest has been passed; Party of Regions deputies are looking for ways to curb it.
${OPPOSITION_2014}
${POWER_2014}
${ECONOMY_2014}
${OUTSIDE_2014}
Real history for reference: on 16 January the Verkhovna Rada passed, by a show of hands with no proper count, the "dictatorship laws" restricting rallies, the press, NGOs and masks and helmets at protests; on 19 January clashes started on Hrushevskoho Street; the first protesters were shot on 22 January; regional administrations were seized in the west; Azarov resigned on 28 January and the laws were repealed; on 18–20 February about a hundred people were killed in Kyiv, many by snipers; on 21 February an agreement brokered by the German, French and Polish foreign ministers promised early elections; that night Yanukovych fled, and on 22 February parliament removed him. Russia seized Crimea from 27 February and annexed it after a referendum on 16 March; armed men took Sloviansk in April and the war in Donbas began; Poroshenko was elected president on 25 May. None of this is fixed.`,
      // The Maidan after the holidays: thinner, its demands from before the January laws.
      protests: [
        {
          title: { ru: "Евромайдан", uk: "Євромайдан", en: "Euromaidan" },
          country: "ukraine",
          stage: "rally",
          size: 50,
          where: ["ua-kyiv-2", "ua-lviv", "ua-ivano-frankivsk", "ua-ternopil", "ua-volyn"],
          demands: {
            ru: "Отставка Януковича и правительства Азарова, наказание виновных в избиении студентов, освобождение задержанных, досрочные выборы, подписание соглашения с ЕС",
            uk: "Відставка Януковича й уряду Азарова, покарання винних у побитті студентів, звільнення затриманих, дострокові вибори, підписання угоди з ЄС",
            en: "Yanukovych and the Azarov government to resign, those who beat the students punished, the detained freed, early elections, the EU agreement signed",
          },
          by: { ru: "Кличко, Яценюк, Тягнибок; Самооборона Майдана", uk: "Кличко, Яценюк, Тягнибок; Самооборона Майдану", en: "Klitschko, Yatsenyuk, Tyahnybok; the Maidan Self-Defence" },
          support: 45,
          organisation: 70,
          killed: 0,
        },
      ],
    },
  },
};
