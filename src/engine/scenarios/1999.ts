import type { Scenario } from "../types";
import { L, MODERN, seed } from "./coldwar";
import { TERMS_1999, TREATIES_1999 } from "./treaties/1999";
import { withTreaties } from "./treaties/shared";
import { SCENARIO_TITLES } from "./titles";
import { unrecognisedControllers, unrecognisedCountries, unrecognisedTags } from "./unrecognised";

const REPUBLIC = L("Presidential republic", "Президентская республика", "Президентська республіка");
const PARLIAMENTARY = L("Parliamentary republic", "Парламентская республика", "Парламентська республіка");
/** Montenegro's government while it is part of Yugoslavia; engine/union.ts gives it its own once it holds land. */
export const MONTENEGRO_IN_YUGOSLAVIA = L("Republic of Yugoslavia drifting away from it", "Республика в составе Югославии, отдаляющаяся от неё", "Республіка у складі Югославії, що віддаляється від неї");

/** A movement or a breakaway state that holds land it does not own (dormant: it owns none until it breaks away). */
const movement = (name: ReturnType<typeof L>, color: string, leader: string, government: ReturnType<typeof L>) => ({
  ...seed(name, color, leader, government, { stability: 50, economy: 5, military: 10 }),
  dormant: true,
});

// The lines of the model's background that the date and its eve share.
const NEIGHBOURS_1999 = `Neighbours: Albania (President Rexhep Meidani, PM Pandeli Majko) and Macedonia (President Kiro Gligorov, PM Ljubčo Georgievski; NATO troops are stationed there) will receive the refugees; Bosnia lives under the Dayton Agreement (1995) with SFOR troops and High Representative Carlos Westendorp; Croatia (Franjo Tuđman, gravely ill) and Slovenia are calm; Hungary, the Czech Republic and Poland joined NATO on 12 March 1999; Bulgaria and Romania want to; Greece is in NATO but its people oppose the war.`;
const WORLD_1999 = `The world: the US (President Bill Clinton, acquitted by the Senate in February; Secretary of State Madeleine Albright); Britain (Tony Blair), France (Jacques Chirac, PM Lionel Jospin), Germany (Gerhard Schröder, Foreign Minister Joschka Fischer of the Greens), Italy (Massimo D'Alema). The euro was launched in January; the European Commission resigned on 16 March. China (Jiang Zemin, Zhu Rongji) condemns the strikes. India and Pakistan tested nuclear weapons in 1998 and signed the Lahore Declaration in February. The Taliban hold about nine tenths of Afghanistan; Ahmad Shah Massoud's Northern Alliance holds the north-east and the Panjshir. Iraq (Saddam Hussein) is under sanctions; US and British aircraft patrol the no-fly zones after Operation Desert Fox in December. The Second Congo War (since August 1998): Rwanda and Uganda, with rebel movements, hold the east and north of the Congo against Laurent-Désiré Kabila, backed by Angola, Zimbabwe and Namibia. Eritrea and Ethiopia fight over Badme. Armenian forces hold Nagorno-Karabakh and the land around it since the 1994 ceasefire; Abkhazia is outside Georgia's control since 1993. Angola: the war resumed in December 1998 after the Lusaka peace broke down; Jonas Savimbi's UNITA holds the central plateau around Bailundo and Andulo, the diamond fields of the Lundas and much of the countryside, and shells besieged Kuito and Malanje, while President José Eduardo dos Santos's army holds the cities, the coast and the oil. Sri Lanka: Velupillai Prabhakaran's Tamil Tigers rule the Wanni from Kilinochchi and fight the army in the east; the army holds the Jaffna peninsula, the road through the Wanni is contested, and President Chandrika Kumaratunga offers devolution and fights on. Colombia: President Andrés Pastrana has given Manuel Marulanda's FARC a zone without troops round San Vicente del Caguán, 42,000 km², to talk peace; the talks opened in January and the war goes on outside the zone, with the AUC paramilitaries against the guerrillas. Sudan: John Garang's SPLA holds most of the south outside the garrison towns – Juba, Wau, Malakal, Bentiu – and fights in the Nuba Mountains and Blue Nile; President Omar al-Bashir rules with Hassan al-Turabi's Islamists and pumps the first oil from Unity with the southern militias that signed with Khartoum in 1997. Sierra Leone: after the RUF and the army's mutineers of the AFRC broke into Freetown in January, ECOMOG's Nigerians drove them out and hold the capital and the south for President Ahmad Tejan Kabbah; the rebels, commanded by Sam Bockarie while Foday Sankoh sits in prison, hold the north and the diamond fields of the east.`;

/** The allies of Operation Allied Force, from 24 March 1999. */
const ALLIED_FORCE = ["usa", "uk", "france", "germany", "italy", "netherlands", "canada", "belgium", "spain", "denmark", "norway", "portugal", "turkey"];

/**
 * What NATO fought Yugoslavia for (War.goal): Kosovo, not Yugoslavia's land – its conditions were an end to the military
 * action and repression in Kosovo, the withdrawal of Yugoslavia's forces from it and an international military presence
 * there, and the campaign was flown from the air for 78 days until Belgrade accepted them
 * (www.nato.int/cps/en/natohq/topics_49602.htm, "Kosovo Air Campaign (March–June 1999)"). With Kosovo its only aim the
 * allies open no ground front and land no army on the Montenegrin coast (engine/fronts.ts: goalAt bounds every advance
 * and landing); Kosovo has no shore, and no member's land touches it.
 */
const ALLIED_FORCE_GOAL: Record<string, number> = { "xk-pec": 100, "xk-akovica": 100, "xk-pristina": 100, "xk-kosovska-mitrovica": 100, "xk-prizren": 100, "xk-urosevac": 100, "xk-gnjilane": 100 };

export const scenario1999: Scenario = {
  id: "1999",
  map: "world_1994",
  startDate: "1999-03-24",
  defaultStep: "month",
  title: SCENARIO_TITLES["1999"],
  tagline: {
    ru: "Переговоры в Рамбуйе провалены, и на Югославию падают первые крылатые ракеты НАТО.",
    uk: "Переговори в Рамбуйє провалено, і на Югославію падають перші крилаті ракети НАТО.",
    en: "Rambouillet has failed, and NATO's first cruise missiles fall on Yugoslavia.",
  },
  story: {
    ru: "Вечером 24 марта 1999 года НАТО начинает воздушные удары по Союзной Республике Югославии: переговоры в Рамбуйе и Париже не заставили Белград принять урегулирование для Косова с войсками НАТО на своей территории. Крылатые ракеты и самолёты бьют по ПВО и военным объектам в Сербии, Черногории и Косове. Впервые альянс воюет против суверенного государства, и делает это без мандата Совета Безопасности ООН.\n\nВ Косове, где большинство населения – албанцы, бои между Армией освобождения Косова и югославскими и сербскими силами с 1998 года только росли, сотни тысяч людей изгнаны из домов. Президент Слободан Милошевич считает Косово частью Сербии и отказывается пускать иностранные войска. Наблюдатели ОБСЕ только что покинули край.\n\nРоссия осуждает бомбардировки: накануне премьер-министр Евгений Примаков, летевший в Вашингтон, развернул самолёт над Атлантикой. Протестуют Китай и многие другие страны. Венгрия, Польша и Чехия вступили в НАТО всего двенадцать дней назад. Сломит ли воздушная кампания Белград быстро, пошлёт ли НАТО наземные войска и что сделает Россия, определит облик Балкан и Европы после холодной войны.",
    uk: "Увечері 24 березня 1999 року НАТО починає повітряні удари по Союзній Республіці Югославії: переговори в Рамбуйє і Парижі не змусили Белград прийняти врегулювання для Косова з військами НАТО на своїй території. Крилаті ракети й літаки б'ють по ППО та військових об'єктах у Сербії, Чорногорії й Косові. Уперше альянс воює проти суверенної держави, і робить це без мандата Ради Безпеки ООН.\n\nУ Косові, де більшість населення – албанці, бої між Армією визволення Косова та югославськими й сербськими силами з 1998 року лише зростали, сотні тисяч людей вигнано з домівок. Президент Слободан Мілошевич вважає Косово частиною Сербії і відмовляється пускати іноземні війська. Спостерігачі ОБСЄ щойно залишили край.\n\nРосія засуджує бомбардування: напередодні прем'єр-міністр Євгеній Примаков, який летів до Вашингтона, розвернув літак над Атлантикою. Протестують Китай і багато інших країн. Угорщина, Польща і Чехія вступили до НАТО лише дванадцять днів тому. Чи зламає повітряна кампанія Белград швидко, чи пошле НАТО наземні війська і що зробить Росія, визначить обличчя Балкан і Європи після холодної війни.",
    en: "On the evening of 24 March 1999 NATO begins air strikes on the Federal Republic of Yugoslavia, after talks at Rambouillet and Paris failed to bring Belgrade to accept a settlement for Kosovo with NATO troops on its soil. Cruise missiles and aircraft strike air defences and military targets across Serbia, Montenegro and Kosovo. It is the first time the alliance goes to war against a sovereign state, and it does so without a mandate from the UN Security Council.\n\nIn Kosovo, where most people are Albanian, fighting between the Kosovo Liberation Army and Yugoslav and Serbian forces has grown since 1998, and hundreds of thousands have been driven from their homes. President Slobodan Milošević holds Kosovo to be part of Serbia and refuses foreign troops. The OSCE monitors have just left the province.\n\nRussia condemns the bombing: Prime Minister Yevgeny Primakov, flying to Washington, turned his plane round over the Atlantic the day before. China and many other countries protest too. Hungary, Poland and the Czech Republic joined NATO only twelve days ago. Whether the air campaign breaks Belgrade quickly, whether NATO sends ground troops and what Russia does will shape the Balkans and Europe after the Cold War.",
  },
  briefing: {
    ru: "24 марта 1999 года. Милошевич отверг соглашение в Рамбуйе, наблюдатели ОБСЕ покинули Косово, сербская армия и полиция начали наступление на Армию освобождения Косова. Вечером НАТО – девятнадцать стран, из них трое приняты две недели назад, – начинает операцию «Союзническая сила» без мандата ООН. Россия в ярости, Черногория Джукановича держится в стороне, сотни тысяч косоваров бегут в Албанию и Македонию. Удержите Косово, сломайте Белград или остановите войну – играть можно за любую страну.",
    uk: "24 березня 1999 року. Мілошевич відкинув угоду в Рамбуйє, спостерігачі ОБСЄ залишили Косово, сербська армія й поліція почали наступ на Армію визволення Косова. Увечері НАТО – дев'ятнадцять країн, троє з них прийняті два тижні тому, – розпочинає операцію «Союзницька сила» без мандата ООН. Росія в люті, Чорногорія Джукановича тримається осторонь, сотні тисяч косоварів тікають до Албанії та Македонії. Утримайте Косово, зламайте Белград або зупиніть війну – грати можна за будь-яку країну.",
    en: "24 March 1999. Milošević has rejected the Rambouillet accords, the OSCE monitors have left Kosovo, and the Yugoslav army and police have opened an offensive against the Kosovo Liberation Army. Tonight NATO – nineteen countries, three of them members for two weeks – launches Operation Allied Force without a UN mandate. Russia is furious, Đukanović's Montenegro keeps its distance, and hundreds of thousands of Kosovars flee to Albania and Macedonia. Hold Kosovo, break Belgrade or stop the war – every country is playable.",
  },
  context: `Date: 24 March 1999. At about 19:00 GMT NATO began Operation Allied Force: cruise missiles and aircraft of thirteen allies (the US, Britain, France, Germany, Italy, the Netherlands, Canada, Belgium, Spain, Denmark, Norway, Portugal, Turkey) strike Yugoslav air defences and the army, without a UN Security Council mandate, which Russia and China would veto. Secretary General Javier Solana ordered the strikes; SACEUR General Wesley Clark commands. It is the first time Germany's forces have fought since 1945. The allies expect Milošević to give in after a few days of bombing; no ground invasion is planned.
Yugoslavia (the Federal Republic of Serbia and Montenegro): President Slobodan Milošević; Serbian President Milan Milutinović; the Yugoslav Army (about 110,000) and the special police (MUP). Kosovo, 90 % Albanian, lost its autonomy in 1989; the Kosovo Liberation Army (KLA, political head Hashim Thaçi) has fought an insurgency since 1998 and holds part of the countryside – Drenica, the west near Albania, the Llap – drawn as its share of the provinces; Ibrahim Rugova leads the non-violent "Republic of Kosova". The Račak massacre (January) led to the Rambouillet talks; the Kosovo Albanians signed on 18 March, Belgrade refused; the OSCE Kosovo Verification Mission left on 20 March. Yugoslav forces are now driving Albanians out of Kosovo in large numbers. Montenegro (President Milo Đukanović) is pro-Western, refuses the war and runs its own police and economy inside the federation.
${NEIGHBOURS_1999}
Russia: President Boris Yeltsin (ill, impeachment pending); Prime Minister Yevgeny Primakov, flying to Washington, turned his plane round over the Atlantic on hearing of the strikes. The economy is recovering from the default of August 1998. Chechnya is de facto independent since 1996 (President Aslan Maskhadov). Russia threatens to leave the NATO–Russia Founding Act and to send its fleet; its 200 paratroopers serve in Bosnia.
${WORLD_1999}
Real history for reference: the bombing lasted 78 days; some 850,000 Kosovo Albanians were expelled; NATO struck the Chinese embassy in Belgrade on 7 May; Milošević accepted a peace plan on 3 June, brokered by Finland's Ahtisaari and Russia's Chernomyrdin; KFOR entered Kosovo on 12 June, Russian paratroopers raced to Pristina airport first; UN Resolution 1244 put Kosovo under UN administration. None of this is fixed.`,
  aliases: {},
  owners: {},
  // Every modern country as itself (coldwar.ts), with what was different in March 1999.
  modernOwners: {
    ...MODERN,
    // The Spratlys on 24 March 1999: Vietnam holds the most of them. By the dates of the Summary table of https://en.wikipedia.org/wiki/List_of_maritime_features_in_the_Spratly_Islands:
    // Vietnam 24 features (21 by the end of 1988, the last three banks in 1989), the Philippines 10 (the earliest 1968; Irving Reef "1970-1980"; Second Thomas Shoal is "1999", the day not given), China 6 (five in 1988, Mischief Reef 1995;
    // Subi Reef is 2013), Malaysia 4 (Swallow 1983, Ardasier and Mariveles 1986, Dallas 1987; Erica Reef and Investigator Shoal are "1999"), Taiwan 2 (Itu Aba and Ban Than Reef, 1946).
    PGA: "vietnam",
    SRB: "yugoslavia",
    KOS: "yugoslavia",
    MNE: "yugoslavia",
    SDS: "sudan",
    TLS: "indonesia",
    HKG: "china",
    SAH: "morocco",
    CYN: "northern-cyprus",
    // The West Bank and Gaza: the Palestinian Authority's under the Oslo Accords (Gaza and Jericho from May 1994, the West Bank's
    // towns from late 1995); Israel keeps Area C, the settlements and the borders (docs/scenarios.md, Known limits).
    PSX: "palestine",
    MDV: "maldives",
    MUS: "mauritius",
    COM: "comoros",
    CPV: "cape-verde",
    STP: "sao-tome-and-principe",
    SYC: "seychelles",
    VUT: "vanuatu",
    KIR: "kiribati",
    FSM: "micronesia",
    MHL: "marshall-islands",
    PLW: "palau",
    NRU: "nauru",
    TUV: "tuvalu",
  },
  provinceOwners: {
    // The Golan Heights (il-northern-p2, cut along Natural Earth's line out of Israel's Northern District): Syria's.
    "il-northern-p2": "syria",
    // The Panjshir valley and the north-east, Massoud's.
    "af-badakhshan": "northern-alliance",
    "af-takhar": "northern-alliance",
    "af-parwan": "northern-alliance",
    "af-kapisa": "northern-alliance",
  },
  provinceControllers: {
    // The Golan Heights, held by Israel since June 1967 (il-northern-p2); Quneitra's rump on the map has been Syria's again
    // since the disengagement of 31 May 1974 (https://en.wikipedia.org/wiki/Agreement_on_Disengagement_between_Israel_and_Syria).
    "il-northern-p2": "israel",
    // Transnistria, Artsakh – Nagorno-Karabakh and the districts around it, held since the 1994 ceasefire – and
    // Somaliland (scenarios/unrecognised.ts).
    ...unrecognisedControllers("1999"),
    "ge-abkhazia": "abkhazia",
    "ru-chechen-republic": "chechnya",
    // The Second Congo War: Rwanda and its allies hold the Kivus and Maniema.
    "cd-north-kivu": "rwanda",
    "cd-south-kivu": "rwanda",
    "cd-maniema": "rwanda",
    "ao-huambo": "unita",
    "ao-bie": "unita",
    "ao-cuando-cubango": "unita",
    "ao-moxico": "unita",
    "lk-kilinochchi": "ltte",
    "lk-mullaitivu": "ltte",
    "ss-western-equatoria": "spla",
    "ss-lakes": "spla",
    "ss-jonglei": "spla",
    "ss-eastern-equatoria": "spla",
    "ss-warrap": "spla",
    "ss-northern-bahr-el-ghazal": "spla",
    "ss-central-equatoria": "spla",
    "ss-western-bahr-el-ghazal": "spla",
    "sl-northern": "ruf",
    "sl-eastern": "ruf",
  },
  provinceContested: {
    // The KLA's share of Kosovo's countryside.
    "xk-pec": "kosovo",
    "xk-akovica": "kosovo",
    "xk-pristina": "kosovo",
    "xk-kosovska-mitrovica": "kosovo",
    "xk-prizren": "kosovo",
    "xk-urosevac": "kosovo",
    "xk-gnjilane": "kosovo",
    // Uganda and its rebels in the north of the Congo.
    "cd-orientale": "uganda",
    "cd-equateur": "uganda",
    // The front on the Shomali plain north of Kabul.
    "af-parwan-2": "northern-alliance",
    "ao-huambo": "angola",
    "ao-bie": "angola",
    "ao-cuando-cubango": "angola",
    "ao-moxico": "angola",
    "ao-malanje": "unita",
    "ao-cuanza-sul": "unita",
    "ao-lunda-norte": "unita",
    "ao-lunda-sul": "unita",
    "ao-uige": "unita",
    "lk-kilinochchi": "sri-lanka",
    "lk-mullaitivu": "sri-lanka",
    "lk-mannar": "ltte",
    "lk-vavuniya": "ltte",
    "lk-batticaloa": "ltte",
    "lk-trincomalee": "ltte",
    "lk-ampara": "ltte",
    "co-caqueta": "farc",
    "co-meta": "farc",
    "ss-western-equatoria": "sudan",
    "ss-lakes": "sudan",
    "ss-jonglei": "sudan",
    "ss-eastern-equatoria": "sudan",
    "ss-warrap": "sudan",
    "ss-northern-bahr-el-ghazal": "sudan",
    "ss-central-equatoria": "sudan",
    "ss-western-bahr-el-ghazal": "sudan",
    "ss-upper-nile": "spla",
    "ss-unity": "spla",
    "sd-south-kordofan": "spla",
    "sd-blue-nile": "spla",
    "sl-northern": "sierra-leone",
    "sl-eastern": "sierra-leone",
    "sl-southern": "ruf",
  },
  provinceHeld: {
    "xk-pec": 30,
    "xk-akovica": 30,
    "xk-pristina": 25,
    "xk-kosovska-mitrovica": 25,
    "xk-prizren": 15,
    "xk-urosevac": 20,
    "xk-gnjilane": 10,
    "cd-orientale": 45,
    "cd-equateur": 35,
    "af-parwan-2": 40,
    "ao-huambo": 40,
    "ao-bie": 40,
    "ao-cuando-cubango": 40,
    "ao-moxico": 40,
    "ao-malanje": 30,
    "ao-cuanza-sul": 30,
    "ao-lunda-norte": 40,
    "ao-lunda-sul": 30,
    "ao-uige": 20,
    "lk-kilinochchi": 10,
    "lk-mullaitivu": 10,
    "lk-mannar": 50,
    "lk-vavuniya": 50,
    "lk-batticaloa": 40,
    "lk-trincomalee": 40,
    "lk-ampara": 15,
    "co-caqueta": 20,
    "co-meta": 28,
    "ss-western-equatoria": 20,
    "ss-lakes": 20,
    "ss-jonglei": 30,
    "ss-eastern-equatoria": 30,
    "ss-warrap": 30,
    "ss-northern-bahr-el-ghazal": 30,
    "ss-central-equatoria": 40,
    "ss-western-bahr-el-ghazal": 40,
    "ss-upper-nile": 40,
    "ss-unity": 40,
    "sd-south-kordofan": 15,
    "sd-blue-nile": 10,
    "sl-northern": 40,
    "sl-eastern": 40,
    "sl-southern": 10,
  },
  // The Kosovo Albanians' protest against Belgrade, as old as the end of autonomy in 1989.
  protests: [
    {
      title: L("Kosovo Albanians against Belgrade's rule", "Косовские албанцы против власти Белграда", "Косовські албанці проти влади Белграда"),
      country: "yugoslavia",
      stage: "uprising",
      size: 300,
      where: ["xk-pristina", "xk-pec", "xk-akovica", "xk-prizren"],
      demands: L("Independence for Kosovo", "Независимость Косова", "Незалежність Косова"),
      by: L("The KLA (Hashim Thaçi); Ibrahim Rugova's Democratic League", "АОК (Хашим Тачи); Демократический союз Ибрагима Руговы", "АВК (Хашим Тачі); Демократичний союз Ібрагіма Ругови"),
      support: 18,
      organisation: 70,
      backer: "albania",
      killed: 2000,
    },
  ],
  loyalty: { yugoslavia: { army: 75, police: 85, security: 80, elites: 60 } },
  // People in 1999 (UN estimates, thousands); the rest a tenth more than in 1991.
  // Mid-2000 1.98 and 1.13 million (US Census Bureau's IDB and the PCBS, tabled in
  // https://en.wikipedia.org/wiki/Demographics_of_the_State_of_Palestine, read 30 Nov 2026), a year and a quarter's growth back to
  // the date; the map gives Gaza a fifth of them.
  provincePeople: { "ps-west-bank": 1880, "ps-gaza": 1070 },
  people: {
    others: 1.1,
    byCountry: {
      RUS: 146300, UKR: 49700, DEU: 82100, CHN: 1253000, IND: 1016000, USA: 279000, JPN: 126700, BRA: 171000, PAK: 138000, NGA: 119000,
      BGD: 128000, IDN: 206000, SRB: 7600, KOS: 1900, MNE: 610, BIH: 3750, HRV: 4500, SVN: 1990, MKD: 2020, ALB: 3100, COD: 47000,
      ETH: 64500, AFG: 19500, IRQ: 23000, BLR: 10000, KAZ: 15000, POL: 38600, ROU: 22500, BGR: 8200, HUN: 10200, CZE: 10300,
      GEO: 4800, ARM: 3100, AZE: 8000, MDA: 3600, EST: 1400, LVA: 2400, LTU: 3500,
    },
  },
  countries: {
    ...unrecognisedCountries("1999"),
    yugoslavia: seed(L("Yugoslavia (FRY)", "Югославия (СРЮ)", "Югославія (СРЮ)"), "#8873b3", "President Slobodan Milošević; Serbian President Milan Milutinović", L("Authoritarian federal republic", "Авторитарная федеративная республика", "Авторитарна федеративна республіка"), { stability: 40, economy: 15, military: 35 }),
    kosovo: movement(L("Kosovo (KLA)", "Косово (АОК)", "Косово (АВК)"), "#8aa0c4", "KLA political head Hashim Thaçi; Ibrahim Rugova, President of the self-declared Republic of Kosova", L("Insurgency and a parallel state", "Повстанцы и параллельное государство", "Повстанці й паралельна держава")),
    montenegro: movement(L("Montenegro", "Черногория", "Чорногорія"), "#9e7b6b", "President Milo Đukanović", MONTENEGRO_IN_YUGOSLAVIA),
    usa: seed(L("United States", "США", "США"), "#6680c2", "President Bill Clinton; Secretary of State Madeleine Albright", L("Federal republic", "Федеративная республика", "Федеративна республіка"), { stability: 70, economy: 95, military: 98 }),
    russia: seed(L("Russia", "Россия", "Росія"), "#4f7d4c", "President Boris Yeltsin; PM Yevgeny Primakov", L("Semi-presidential republic", "Президентско-парламентская республика", "Президентсько-парламентська республіка"), { stability: 30, economy: 20, military: 60 }),
    uk: seed(L("United Kingdom", "Великобритания", "Велика Британія"), "#d0666b", "PM Tony Blair", L("Constitutional monarchy", "Конституционная монархия", "Конституційна монархія"), { stability: 75, economy: 75, military: 55 }),
    france: seed(L("France", "Франция", "Франція"), "#4a72b8", "President Jacques Chirac; PM Lionel Jospin", L("Fifth Republic", "Пятая республика", "П'ята республіка"), { stability: 65, economy: 75, military: 55 }),
    germany: seed(L("Germany", "Германия", "Німеччина"), "#6f7277", "Chancellor Gerhard Schröder; Foreign Minister Joschka Fischer", L("Federal parliamentary republic", "Федеративная парламентская республика", "Федеративна парламентська республіка"), { stability: 70, economy: 80, military: 40 }),
    italy: seed(L("Italy", "Италия", "Італія"), "#5a9d55", "PM Massimo D'Alema", PARLIAMENTARY, { stability: 55, economy: 65, military: 35 }),
    greece: seed(L("Greece", "Греция", "Греція"), "#79a9d4", "PM Costas Simitis", PARLIAMENTARY, { stability: 60, economy: 45, military: 30 }),
    china: seed(L("China", "КНР", "КНР"), "#cf3d2e", "President Jiang Zemin; Premier Zhu Rongji", L("One-party communist state", "Однопартийное коммунистическое государство", "Однопартійна комуністична держава"), { stability: 65, economy: 45, military: 70 }),
    "bosnia-and-herzegovina": seed(L("Bosnia and Herzegovina", "Босния и Герцеговина", "Боснія і Герцеговина"), "#c9a46a", "Presidency of Alija Izetbegović (chair), Živko Radišić and Ante Jelavić; High Representative Carlos Westendorp", L("Federation of two entities under international supervision", "Союз двух образований под международным надзором", "Союз двох утворень під міжнародним наглядом"), { stability: 35, economy: 10, military: 10 }),
    croatia: seed(L("Croatia", "Хорватия", "Хорватія"), "#7f8fc9", "President Franjo Tuđman", REPUBLIC, { stability: 50, economy: 30, military: 25 }),
    slovenia: seed(L("Slovenia", "Словения", "Словенія"), "#6aa0a0", "President Milan Kučan; PM Janez Drnovšek", PARLIAMENTARY, { stability: 70, economy: 45, military: 5 }),
    macedonia: seed(L("Macedonia", "Македония", "Македонія"), "#d98c5f", "President Kiro Gligorov; PM Ljubčo Georgievski", PARLIAMENTARY, { stability: 40, economy: 10, military: 5 }),
    albania: seed(L("Albania", "Албания", "Албанія"), "#a4453f", "President Rexhep Meidani; PM Pandeli Majko", PARLIAMENTARY, { stability: 25, economy: 5, military: 5 }),
    bulgaria: seed(L("Bulgaria", "Болгария", "Болгарія"), "#6c9a50", "President Petar Stoyanov; PM Ivan Kostov", PARLIAMENTARY, { stability: 50, economy: 15, military: 15 }),
    romania: seed(L("Romania", "Румыния", "Румунія"), "#d8bd46", "President Emil Constantinescu; PM Radu Vasile", L("Semi-presidential republic", "Президентско-парламентская республика", "Президентсько-парламентська республіка"), { stability: 40, economy: 15, military: 20 }),
    hungary: seed(L("Hungary", "Венгрия", "Угорщина"), "#9fb06a", "PM Viktor Orbán", PARLIAMENTARY, { stability: 65, economy: 30, military: 15 }),
    ukraine: seed(L("Ukraine", "Украина", "Україна"), "#e0b93c", "President Leonid Kuchma", L("Semi-presidential republic", "Президентско-парламентская республика", "Президентсько-парламентська республіка"), { stability: 45, economy: 10, military: 35 }),
    belarus: seed(L("Belarus", "Беларусь", "Білорусь"), "#7fa86f", "President Alexander Lukashenko", L("Authoritarian republic", "Авторитарная республика", "Авторитарна республіка"), { stability: 55, economy: 15, military: 20 }),
    turkey: seed(L("Turkey", "Турция", "Туреччина"), "#4f9a8c", "PM Bülent Ecevit; President Süleyman Demirel", PARLIAMENTARY, { stability: 45, economy: 35, military: 55 }),
    india: seed(L("India", "Индия", "Індія"), "#e0a458", "PM Atal Bihari Vajpayee", L("Federal parliamentary republic", "Федеративная парламентская республика", "Федеративна парламентська республіка"), { stability: 50, economy: 35, military: 55 }),
    pakistan: seed(L("Pakistan", "Пакистан", "Пакистан"), "#3f7f4f", "PM Nawaz Sharif; army chief General Pervez Musharraf", PARLIAMENTARY, { stability: 35, economy: 15, military: 45 }),
    afghanistan: seed(L("Afghanistan (Taliban)", "Афганистан (талибы)", "Афганістан (таліби)"), "#b0a070", "Mullah Mohammad Omar, leader of the Islamic Emirate", L("Islamic emirate", "Исламский эмират", "Ісламський емірат"), { stability: 40, economy: 2, military: 25 }),
    "northern-alliance": seed(L("Northern Alliance", "Северный альянс", "Північний альянс"), "#5f8a7a", "President Burhanuddin Rabbani; commander Ahmad Shah Massoud", L("The internationally recognised Islamic State of Afghanistan", "Признанное в мире Исламское Государство Афганистан", "Визнана у світі Ісламська Держава Афганістан"), { stability: 50, economy: 2, military: 10 }),
    iraq: seed(L("Iraq", "Ирак", "Ірак"), "#9a8f5f", "President Saddam Hussein", L("Ba'athist dictatorship under sanctions", "Баасистская диктатура под санкциями", "Баасистська диктатура під санкціями"), { stability: 45, economy: 10, military: 30 }),
    iran: seed(L("Iran", "Иран", "Іран"), "#7fae86", "Supreme Leader Ali Khamenei; President Mohammad Khatami", L("Islamic republic", "Исламская республика", "Ісламська республіка"), { stability: 55, economy: 25, military: 40 }),
    palestine: seed(
      L("Palestine", "Палестина", "Палестина"),
      "#aa7d50",
      "President Yasser Arafat",
      L("Palestinian Authority, self-rule under the Oslo Accords", "Палестинская национальная администрация, самоуправление по соглашениям Осло", "Палестинська національна адміністрація, самоврядування за угодами Осло"),
      { stability: 45, economy: 8, military: 10 },
    ),
    israel: seed(L("Israel", "Израиль", "Ізраїль"), "#7fa8d4", "PM Benjamin Netanyahu", PARLIAMENTARY, { stability: 55, economy: 55, military: 65 }),
    "dr-congo": seed(L("DR Congo", "ДР Конго", "ДР Конго"), "#6f8fb0", "President Laurent-Désiré Kabila", L("Presidential regime at war", "Президентский режим в состоянии войны", "Президентський режим у стані війни"), { stability: 15, economy: 5, military: 15 }),
    rwanda: seed(L("Rwanda", "Руанда", "Руанда"), "#8fae6a", "Vice-President Paul Kagame; President Pasteur Bizimungu", L("Transitional government led by the RPF", "Переходное правительство во главе с РПФ", "Перехідний уряд на чолі з РПФ"), { stability: 50, economy: 5, military: 25 }),
    uganda: seed(L("Uganda", "Уганда", "Уганда"), "#c4a46a", "President Yoweri Museveni", REPUBLIC, { stability: 50, economy: 10, military: 20 }),
    ethiopia: seed(L("Ethiopia", "Эфиопия", "Ефіопія"), "#7aaa5a", "PM Meles Zenawi", L("Federal parliamentary republic", "Федеративная парламентская республика", "Федеративна парламентська республіка"), { stability: 45, economy: 5, military: 35 }),
    // Somalia has had no central government since Siad Barre fell in January 1991: clan militias hold Mogadishu and the
    // south, Somaliland the north-west, Puntland the north-east (autonomous since August 1998). The Transitional National
    // Government comes of the Arta conference in August 2000.
    somalia: seed(
      L("Somalia", "Сомали", "Сомалі"),
      "#b9a05c",
      "No central government since 1991",
      L("No central government: clan militias and regional administrations", "Нет центрального правительства: клановые ополчения и власти регионов", "Немає центрального уряду: кланові ополчення й влада регіонів"),
      { stability: 5, economy: 1, military: 4 },
    ),
    eritrea: seed(L("Eritrea", "Эритрея", "Еритрея"), "#6fb09a", "President Isaias Afwerki", L("One-party state", "Однопартийное государство", "Однопартійна держава"), { stability: 55, economy: 3, military: 25 }),
    armenia: seed(L("Armenia", "Армения", "Вірменія"), "#d9895c", "President Robert Kocharyan", REPUBLIC, { stability: 45, economy: 10, military: 20 }),
    azerbaijan: seed(L("Azerbaijan", "Азербайджан", "Азербайджан"), "#4f9bb0", "President Heydar Aliyev", REPUBLIC, { stability: 55, economy: 15, military: 15 }),
    georgia: seed(L("Georgia", "Грузия", "Грузія"), "#c96f6f", "President Eduard Shevardnadze", REPUBLIC, { stability: 35, economy: 8, military: 8 }),
    abkhazia: movement(L("Abkhazia", "Абхазия", "Абхазія"), "#6f9e8a", "President Vladislav Ardzinba", L("Unrecognised breakaway republic", "Непризнанная отделившаяся республика", "Невизнана відокремлена республіка")),
    chechnya: movement(L("Chechnya (Ichkeria)", "Чечня (Ичкерия)", "Чечня (Ічкерія)"), "#5f7a5a", "President Aslan Maskhadov", L("Unrecognised breakaway republic", "Непризнанная отделившаяся республика", "Невизнана відокремлена республіка")),
    japan: seed(L("Japan", "Япония", "Японія"), "#e6d6a6", "PM Keizō Obuchi", L("Constitutional monarchy", "Конституционная монархия", "Конституційна монархія"), { stability: 70, economy: 80, military: 35 }),
    "north-korea": seed(L("North Korea", "КНДР", "КНДР"), "#a05a6a", "Kim Jong-il, Chairman of the National Defence Commission", L("Communist dynasty", "Коммунистическая династия", "Комуністична династія"), { stability: 50, economy: 3, military: 45 }),
    "south-korea": seed(L("South Korea", "Республика Корея", "Республіка Корея"), "#7f9fc9", "President Kim Dae-jung", REPUBLIC, { stability: 60, economy: 50, military: 45 }),
    taiwan: seed(L("Taiwan", "Тайвань", "Тайвань"), "#5a86c6", "President Lee Teng-hui", REPUBLIC, { stability: 65, economy: 60, military: 35 }),
    indonesia: seed(L("Indonesia", "Индонезия", "Індонезія"), "#c4614f", "President B. J. Habibie", L("Presidential republic in transition", "Президентская республика в переходный период", "Президентська республіка в перехідний період"), { stability: 25, economy: 15, military: 30 }),
    angola: seed(L("Angola", "Ангола", "Ангола"), "#b34a3a", "President José Eduardo dos Santos", L("Presidential republic of the MPLA at war", "Президентская республика МПЛА в состоянии войны", "Президентська республіка МПЛА у стані війни"), { stability: 35, economy: 6, military: 25 }),
    unita: { ...seed(L("UNITA", "УНИТА", "УНІТА"), "#8a6a3a", "Jonas Savimbi", L("Rebel movement holding the central plateau", "Повстанческое движение, удерживающее центральное плато", "Повстанський рух, що утримує центральне плато"), { stability: 50, economy: 2, military: 12 }), dormant: true },
    "sri-lanka": seed(L("Sri Lanka", "Шри-Ланка", "Шрі-Ланка"), "#c98c6b", "President Chandrika Kumaratunga; PM Sirimavo Bandaranaike", L("Presidential republic at war in the north", "Президентская республика, воюющая на севере", "Президентська республіка, що воює на півночі"), { stability: 40, economy: 6, military: 12 }),
    ltte: { ...seed(L("Tamil Tigers (LTTE)", "Тигры освобождения Тамил-Илама", "Тигри визволення Таміл-Іламу"), "#c06a2a", "Velupillai Prabhakaran", L("Separatist movement ruling the Wanni", "Сепаратистское движение, правящее Ванни", "Сепаратистський рух, що править Ванні"), { stability: 70, economy: 1, military: 8 }), dormant: true },
    colombia: seed(L("Colombia", "Колумбия", "Колумбія"), "#d9b44a", "President Andrés Pastrana", L("Presidential republic", "Президентская республика", "Президентська республіка"), { stability: 35, economy: 15, military: 20 }),
    farc: { ...seed(L("FARC", "ФАРК", "ФАРК"), "#a33a3a", "Commander Manuel Marulanda", L("Marxist guerrilla army", "Марксистская партизанская армия", "Марксистська партизанська армія"), { stability: 60, economy: 2, military: 8 }), dormant: true },
    sudan: seed(L("Sudan", "Судан", "Судан"), "#b0905a", "President Omar al-Bashir; Speaker Hassan al-Turabi", L("Military-Islamist regime", "Военно-исламистский режим", "Військово-ісламістський режим"), { stability: 35, economy: 5, military: 20 }),
    spla: { ...seed(L("SPLA", "НОАС", "НВАС"), "#3a7a4a", "Chairman John Garang", L("Rebel movement of the south", "Повстанческое движение юга", "Повстанський рух півдня"), { stability: 55, economy: 1, military: 10 }), dormant: true },
    "sierra-leone": seed(L("Sierra Leone", "Сьерра-Леоне", "Сьєрра-Леоне"), "#5a9a7a", "President Ahmad Tejan Kabbah", L("Elected government restored by ECOMOG", "Избранное правительство, восстановленное ЭКОМОГ", "Обраний уряд, відновлений ЕКОМОГ"), { stability: 20, economy: 1, military: 3 }),
    ruf: { ...seed(L("RUF and AFRC", "ОРФ и РСВС", "ОРФ і РРЗС"), "#7a3a5a", "RUF commander Sam Bockarie; AFRC leader Johnny Paul Koroma", L("Rebel alliance of the RUF and the army's mutineers", "Повстанческий союз ОРФ и мятежников армии", "Повстанський союз ОРФ і заколотників армії"), { stability: 40, economy: 1, military: 5 }), dormant: true },
  },
  wars: [
    {
      id: "allied-force",
      name: L("NATO's war against Yugoslavia", "Война НАТО против Югославии", "Війна НАТО проти Югославії"),
      attackers: [...ALLIED_FORCE],
      defenders: ["yugoslavia"],
      since: "1999-03-24",
      goal: Object.fromEntries(ALLIED_FORCE.map((tag) => [tag, { ...ALLIED_FORCE_GOAL }])),
    },
    {
      id: "kosovo-war",
      name: L("Kosovo War", "Война в Косове", "Війна в Косові"),
      attackers: ["kosovo"],
      defenders: ["yugoslavia"],
      since: "1998-02-28",
      // Both sides fought for Kosovo: the KLA for its independence, Belgrade to hold the province (Security Council
      // Resolution 1199, 23 September 1998; en.wikipedia.org/wiki/Kosovo_War).
      goal: Object.fromEntries(
        ["kosovo", "yugoslavia"].map((tag) => [
          tag,
          Object.fromEntries(["xk-akovica", "xk-gnjilane", "xk-kosovska-mitrovica", "xk-pec", "xk-prizren", "xk-pristina", "xk-urosevac"].map((id) => [id, 100])),
        ]),
      ),
    },
    {
      id: "second-congo-war",
      name: L("Second Congo War", "Вторая конголезская война", "Друга конголезька війна"),
      attackers: ["rwanda", "uganda", "burundi"],
      defenders: ["dr-congo", "angola", "zimbabwe", "namibia"],
      since: "1998-08-02",
    },
    {
      id: "eritrean-ethiopian-war",
      name: L("Eritrean–Ethiopian War", "Эритрейско-эфиопская война", "Еритрейсько-ефіопська війна"),
      attackers: ["eritrea"],
      defenders: ["ethiopia"],
      since: "1998-05-06",
    },
    {
      id: "afghan-civil-war",
      name: L("Afghan Civil War", "Гражданская война в Афганистане", "Громадянська війна в Афганістані"),
      attackers: ["afghanistan"],
      defenders: ["northern-alliance"],
      since: "1996-09-27",
      // The Taliban's emirate holds the country's name; the Northern Alliance fights on in the north-east.
      civil: { of: "afghanistan", rebels: "northern-alliance", how: "rising", legitimacy: { government: 45, rebels: 35 } },
    },
    // No ceasefire on the date: the Lusaka peace of 1994 broke down in December 1998.
    {
      id: "angolan-civil-war",
      name: L("Angolan Civil War", "Гражданская война в Анголе", "Громадянська війна в Анголі"),
      attackers: ["unita"],
      defenders: ["angola"],
      since: "1998-12-04",
      civil: { of: "angola", rebels: "unita", how: "rising", legitimacy: { government: 50, rebels: 25 } },
    },
    {
      id: "sri-lankan-civil-war",
      name: L("Sri Lankan Civil War", "Гражданская война на Шри-Ланке", "Громадянська війна на Шрі-Ланці"),
      attackers: ["ltte"],
      defenders: ["sri-lanka"],
      since: "1983-07-23",
      civil: { of: "sri-lanka", rebels: "ltte", how: "secession", legitimacy: { government: 55, rebels: 25 } },
    },
    // No ceasefire: the El Caguán zone is a zone without troops for the talks, and the war goes on outside it.
    {
      id: "colombian-conflict",
      name: L("Colombian conflict", "Гражданская война в Колумбии", "Громадянська війна в Колумбії"),
      attackers: ["farc"],
      defenders: ["colombia"],
      since: "1964-05-27",
      civil: { of: "colombia", rebels: "farc", how: "rising", legitimacy: { government: 55, rebels: 15 } },
    },
    {
      id: "second-sudanese-civil-war",
      name: L("Second Sudanese Civil War", "Вторая гражданская война в Судане", "Друга громадянська війна в Судані"),
      attackers: ["spla"],
      defenders: ["sudan"],
      since: "1983-05-16",
      civil: { of: "sudan", rebels: "spla", how: "secession", legitimacy: { government: 40, rebels: 40 } },
    },
    // Nigeria fights as ECOMOG's troop-giver; the ceasefire of 18 May 1999 and the Lomé peace come after the date.
    {
      id: "sierra-leone-civil-war",
      name: L("Sierra Leone Civil War", "Гражданская война в Сьерра-Леоне", "Громадянська війна в Сьєрра-Леоне"),
      attackers: ["ruf"],
      defenders: ["sierra-leone", "nigeria"],
      since: "1991-03-23",
      civil: { of: "sierra-leone", rebels: "ruf", how: "rising", legitimacy: { government: 50, rebels: 10 } },
    },
  ],
  alliances: withTreaties(
    [
      {
        id: "un",
        kind: "organization",
        name: L("United Nations", "Организация Объединённых Наций", "Організація Об'єднаних Націй"),
        // Yugoslavia's seat is suspended in a dispute over succession; Afghanistan's is held by the Northern Alliance's government, not the Taliban.
        members: [],
        allExcept: ["yugoslavia", "afghanistan", "kosovo", "montenegro", "abkhazia", "chechnya", "taiwan", "northern-cyprus", "switzerland", "tonga", "kiribati", "nauru", "tuvalu", ...unrecognisedTags("1999")],
        since: "1945-10-24",
      },
      {
        id: "nato",
        name: L("NATO", "НАТО", "НАТО"),
        members: [
          "usa", "uk", "france", "germany", "italy", "canada", "netherlands", "belgium", "luxembourg", "denmark", "norway", "iceland",
          "portugal", "spain", "greece", "turkey", "poland", "czechia", "hungary",
        ],
        since: "1949-04-04",
      },
      {
        id: "eu",
        kind: "organization",
        name: L("European Union", "Европейский союз", "Європейський союз"),
        members: [
          "france", "germany", "italy", "netherlands", "belgium", "luxembourg", "uk", "ireland", "denmark", "greece", "spain", "portugal",
          "austria", "finland", "sweden",
        ],
        since: "1993-11-01",
      },
    ],
    TERMS_1999,
    TREATIES_1999,
  ),
  featured: ["yugoslavia", "usa", "russia", "kosovo", "montenegro", "albania", "macedonia", "germany", "uk", "china"],
  // A week before the bombing: the talks in Paris, the OSCE monitors still in Kosovo, NATO's aircraft ready but not yet flying.
  variants: {
    eve: {
      startDate: "1999-03-17",
      defaultStep: "week",
      tagline: {
        ru: "В Париже проваливаются последние переговоры о Косове, а бомбардировщики НАТО ждут приказа.",
        uk: "У Парижі провалюються останні переговори про Косово, а бомбардувальники НАТО чекають наказу.",
        en: "In Paris the last talks on Kosovo are failing, and NATO's bombers wait for the word.",
      },
      story: {
        ru: "17 марта 1999 года в Париже, в конференц-центре на авеню Клебер, возобновляются переговоры о Косове после первого раунда в замке Рамбуйе. Контактная группа предлагает урегулирование: широкая автономия Косова в составе Югославии на три года под охраной войск НАТО. Делегация косовских албанцев готова подписать; делегация Белграда отвергает иностранные войска и пересматривает то, что считалось согласованным.\n\nВ Косове, где большинство населения – албанцы, Армия освобождения Косова с 1998 года воюет с югославскими и сербскими силами, а убийство сорока пяти албанцев в Рачаке в январе привело мир в Рамбуйе. Наблюдатели ОБСЕ ещё патрулируют край, но части югославской армии и полиции стягиваются в него и к его границам. Президент Слободан Милошевич считает Косово частью Сербии и уверен, что НАТО не решится бомбить или скоро остановится.\n\nСамолёты НАТО готовы с октября, когда альянс разрешил удары, если Белград не уступит; Венгрия, Польша и Чехия вступили в альянс всего пять дней назад. Россия предостерегает от любого нападения, а премьер-министр Евгений Примаков на следующей неделе летит в Вашингтон. Если Париж провалится, бомбардировки могут начаться через несколько дней без мандата Совета Безопасности ООН, и никто не знает, сколько продержится Белград.",
        uk: "17 березня 1999 року в Парижі, у конференц-центрі на авеню Клебер, відновлюються переговори про Косово після першого раунду в замку Рамбуйє. Контактна група пропонує врегулювання: широка автономія Косова у складі Югославії на три роки під охороною військ НАТО. Делегація косовських албанців готова підписати; делегація Белграда відкидає іноземні війська й переглядає те, що вважалося погодженим.\n\nУ Косові, де більшість населення – албанці, Армія визволення Косова з 1998 року воює з югославськими й сербськими силами, а вбивство сорока п'яти албанців у Рачаку в січні привело світ до Рамбуйє. Спостерігачі ОБСЄ ще патрулюють край, але частини югославської армії й поліції стягуються в нього та до його кордонів. Президент Слободан Мілошевич вважає Косово частиною Сербії й певен, що НАТО не наважиться бомбити або скоро зупиниться.\n\nЛітаки НАТО готові з жовтня, коли альянс дозволив удари, якщо Белград не поступиться; Угорщина, Польща й Чехія вступили до альянсу лише п'ять днів тому. Росія застерігає від будь-якого нападу, а прем'єр-міністр Євгеній Примаков наступного тижня летить до Вашингтона. Якщо Париж провалиться, бомбардування можуть початися за кілька днів без мандата Ради Безпеки ООН, і ніхто не знає, скільки протримається Белград.",
        en: "On 17 March 1999 the Kosovo talks resume in Paris, at the conference centre on the Avenue Kléber, after a first round at the château of Rambouillet. The Contact Group offers a settlement: wide autonomy for Kosovo inside Yugoslavia for three years, guarded by NATO troops. The Kosovo Albanian delegation is ready to sign; Belgrade's delegation rejects foreign troops and reopens what was thought to be settled.\n\nIn Kosovo, where most people are Albanian, the Kosovo Liberation Army has fought Yugoslav and Serbian forces since 1998, and the killing of forty-five Albanians at Račak in January brought the world to Rambouillet. OSCE monitors still patrol the province, but Yugoslav army and police units are massing in and around it. President Slobodan Milošević holds Kosovo to be part of Serbia and believes NATO will not dare to bomb, or will soon stop.\n\nNATO's aircraft have stood ready since October, when the alliance authorised air strikes should Belgrade not yield; Hungary, Poland and the Czech Republic joined the alliance only five days ago. Russia warns against any attack, and Prime Minister Yevgeny Primakov is due in Washington next week. If Paris fails, the bombing can begin within days, without a mandate from the UN Security Council, and no one knows how long Belgrade would hold out.",
      },
      briefing: {
        ru: "17 марта 1999 года. В Париже косовские албанцы готовы подписать соглашение из Рамбуйе, а делегация Милошевича отказывается пустить войска НАТО. Наблюдатели ОБСЕ ещё в Косове, югославские силы стягиваются к нему, самолёты НАТО готовы с октября. Венгрия, Польша и Чехия пять дней как в НАТО, Россия грозит, Черногория Джукановича держится в стороне от Белграда. За неделю до бомбардировок: подпишите, сорвите переговоры или остановите войну до её начала – играть можно за любую страну.",
        uk: "17 березня 1999 року. У Парижі косовські албанці готові підписати угоду з Рамбуйє, а делегація Мілошевича відмовляється пустити війська НАТО. Спостерігачі ОБСЄ ще в Косові, югославські сили стягуються до нього, літаки НАТО готові з жовтня. Угорщина, Польща й Чехія п'ять днів як у НАТО, Росія погрожує, Чорногорія Джукановича тримається осторонь від Белграда. За тиждень до бомбардувань: підпишіть, зірвіть переговори або зупиніть війну до її початку – грати можна за будь-яку країну.",
        en: "17 March 1999. In Paris the Kosovo Albanians are ready to sign the Rambouillet accords, while Milošević's delegation refuses NATO troops. OSCE monitors are still in Kosovo, Yugoslav forces are massing around it, and NATO's aircraft have stood ready since October. Hungary, Poland and the Czech Republic joined NATO five days ago, Russia threatens, and Đukanović's Montenegro keeps its distance from Belgrade. A week before the bombing: sign, break off the talks or stop the war before it starts – every country is playable.",
      },
      context: `Date: Wednesday 17 March 1999, a week before NATO's bombing. NATO is not at war with Yugoslavia. The Kosovo peace talks resumed on 15 March in Paris (the Kléber centre) after the first round at Rambouillet (6–23 February): the Contact Group's plan gives Kosovo wide autonomy within Yugoslavia for three years, with a NATO-led force to enforce it and an annex letting it move through all of Yugoslavia. The Kosovo Albanian delegation (Hashim Thaçi) is ready to sign; Belgrade's delegation (Milan Milutinović) refuses any foreign troops. NATO's activation order of 13 October 1998 stands: the allies (the US, Britain, France, Germany, Italy, the Netherlands, Canada, Belgium, Spain, Denmark, Norway, Portugal, Turkey) have hundreds of aircraft and cruise missiles ready to strike Yugoslavia without a UN Security Council mandate, which Russia and China would veto; Secretary General Javier Solana and SACEUR General Wesley Clark wait for the political word. No ground invasion is planned. The OSCE Kosovo Verification Mission (about 1,400 monitors) is still in the province.
Yugoslavia (the Federal Republic of Serbia and Montenegro): President Slobodan Milošević; Serbian President Milan Milutinović; the Yugoslav Army (about 110,000) and the special police (MUP). Kosovo, 90 % Albanian, lost its autonomy in 1989; the Kosovo Liberation Army (KLA, political head Hashim Thaçi) has fought an insurgency since 1998 and holds part of the countryside – Drenica, the west near Albania, the Llap – drawn as its share of the provinces; Ibrahim Rugova leads the non-violent "Republic of Kosova". The Račak massacre (15 January, 45 Albanians killed) led to the Rambouillet talks. Fighting goes on in the countryside, tens of thousands are displaced, and Yugoslav army and police units (some 40,000 men with hundreds of tanks) are massing in and around Kosovo. Montenegro (President Milo Đukanović) is pro-Western, keeps out of Belgrade's quarrel and runs its own police and economy inside the federation.
${NEIGHBOURS_1999}
Russia: President Boris Yeltsin (ill, impeachment pending); Prime Minister Yevgeny Primakov is due in Washington on 23 March. The economy is recovering from the default of August 1998. Chechnya is de facto independent since 1996 (President Aslan Maskhadov). Russia warns that strikes on Yugoslavia would wreck its ties with NATO; its 200 paratroopers serve in Bosnia.
${WORLD_1999}
Real history for reference: the Kosovo Albanians signed the accords alone on 18 March; the OSCE monitors left on 20 March; Richard Holbrooke's last mission to Belgrade failed on 22–23 March; NATO began Operation Allied Force on 24 March, and Primakov turned his plane round over the Atlantic; the bombing lasted 78 days; some 850,000 Kosovo Albanians were expelled; NATO struck the Chinese embassy in Belgrade on 7 May; Milošević accepted a peace plan on 3 June; KFOR entered Kosovo on 12 June. None of this is fixed.`,
    },
  },
};
