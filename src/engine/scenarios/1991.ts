import type { CountrySeed, Localized, Scenario, Stats } from "../types";
import { TERMS_1991, TREATIES_1991 } from "./treaties/1991";
import { withTreaties } from "./treaties/shared";
import { BORDERS_TODAY, COUNTRIES_TODAY, ISLANDS_TODAY } from "./islands";
import { KARABAKH_CEASEFIRE } from "./movements";
import { SCENARIO_TITLES } from "./titles";
import { unrecognisedControllers, unrecognisedCountries, unrecognisedTags } from "./unrecognised";

/** A Soviet republic's government while it is part of the Union; engine/union.ts gives it its own once it holds land. */
export const SOVIET_REPUBLIC: Localized = {
  ru: "Союзная республика в составе СССР",
  uk: "Союзна республіка у складі СРСР",
  en: "Union republic of the USSR",
};

/** A Yugoslav republic's government while it is part of the federation; engine/union.ts gives it its own once it holds land. */
export const YUGOSLAV_REPUBLIC: Localized = {
  ru: "Республика в составе Югославии",
  uk: "Республіка у складі Югославії",
  en: "Republic of Yugoslavia",
};

/** A republic that exists politically but holds no land until it breaks away. */
function republic(name: Localized, color: string, leader: string, government: Localized, stats: Stats): CountrySeed {
  return { name, color, leader, government, stats, dormant: true };
}

const SOVIET_REPUBLICS = [
  "russia", "byelarus", "ukraine", "moldova", "estonia", "latvia", "lithuania", "georgia",
  "armenia", "azerbaijan", "kazakhstan", "uzbekistan", "turkmenistan", "kyrgyzstan", "tajikistan",
];

const YUGOSLAV_REPUBLICS = ["slovenia", "croatia", "serbia", "bosnia-and-herzegovina", "macedonia", "montenegro"];

// The lines of the model's background that the date and its eve share.
const REPUBLICS_1991 = `In the map, all fifteen Soviet republics are regions owned by the USSR. They exist as dormant countries (Russia/RSFSR, Ukraine, Byelarus, Kazakhstan, the Baltic states and others) that hold no land until they break away. Whether and when each declares independence and leaves, and whether the Union ends, the engine decides by the strength of each republic's movement and the centre's course (UNION REPUBLICS): tell what its lines bring, and never transfer a republic's land or end the Union yourself. Lithuania declared independence in March 1990, Latvia and Estonia are in transition, Georgia declared independence in April 1991; Armenia and Azerbaijan are fighting over Nagorno-Karabakh.`;
const YUGOSLAVIA_1991 = `Yugoslavia is drawn as one country; its republics are dormant countries too, and leave or stay by the engine's reckoning as the Soviet ones do (UNION REPUBLICS). Slovenia and Croatia declared independence on 25 June 1991 and hold their land, though it is still formally Yugoslavia's: Slovenia all of it since the Ten-Day War and the Brioni Declaration of 7 July, which suspended both declarations for three months (the federal army is leaving its barracks there); Croatia all but the Serb-held parts of Krajina and eastern Slavonia, held by the Serb autonomous regions – SAO Krajina (President Milan Babić, his police under Milan Martić) and SAO Eastern Slavonia, Baranja and Western Syrmia (Goran Hadžić), dormant sides of the war beside the Yugoslav People's Army – where the fighting with Croatian forces is escalating; Western Slavonia's Serbs proclaimed an SAO of their own on 12 August. There is no Republic of Serbian Krajina yet. Milošević wants the Serb-populated parts of Croatia rather than Croatia itself, while the generals still speak of saving Yugoslavia. Czechoslovakia (Havel) is still one state; its Czech and Slovak parts can separate. Eritrea's EPLF has held Eritrea since May 1991 though it is still formally part of Ethiopia; Ethiopia's transitional charter of July grants every nation self-determination, and Eritrea is to vote on its future.`;

/** The land of the republics that hold it on the date, by the 1994 map's provinces. */
const CROATIA = [
  "hr-bjelovar-bilogora", "hr-brod-posavina", "hr-dubrovnik-neretva", "hr-istria", "hr-karlovac", "hr-koprivnica-krizevci", "hr-krapina-zagorje",
  "hr-lika-senj", "hr-me-imurje", "hr-osijek-baranja", "hr-pozega-slavonia", "hr-primorje-gorski", "hr-sibenik-knin", "hr-sisak-moslavina",
  "hr-split-dalmatia", "hr-varazdin", "hr-virovitica-podravina", "hr-vukovar-syrmia", "hr-zadar", "hr-zagreb", "hr-zagreb-2",
  // The Buje district of the Free Territory's Zone B, a province of its own on the 1994 map.
  "hr-trieste-zone-b",
];
const SLOVENIA = [
  "si-gorenjska", "si-goriska", "si-jugovzhodna-slovenija", "si-koroska", "si-notranjsko-kraska", "si-obalno-kraska", "si-osrednjeslovenska",
  "si-podravska", "si-pomurska", "si-savinjska", "si-spodnjeposavska", "si-zasavska",
  // The Koper district of the Free Territory's Zone B.
  "si-trieste-zone-b",
];
const ERITREA = ["er-anseba", "er-debub", "er-debub-af-abet", "er-gash-barka", "er-gash-barka-teseney", "er-maekel", "er-northern-red-sea", "er-southern-red-sea"];
/**
 * The Serb-held part of Croatia on 19 August 1991, as a share of each province's people (the 1991 census, by the
 * municipalities of the day): the municipalities that had joined SAO Krajina – Knin (42,954 people), Benkovac and
 * Obrovac (their Serb-majority parts), Gračac, Donji Lapac, Titova Korenica, Dvor, Glina (23,040), Vojnić and the Serb part
 * of Kostajnica (https://en.wikipedia.org/wiki/Battles_of_Glina_(1991)) – with Vrginmost, which joined on 27 July
 * (https://en.wikipedia.org/wiki/SAO_Krajina); Dalj, Erdut and Aljmaš, taken on 1 August, and the Serb villages around
 * Vukovar (https://en.wikipedia.org/wiki/Eastern_Slavonia_front). Baranja fell only on 22 August, Kostajnica town on
 * 13 September, Petrinja on 21 September: still Croatia's on the date. About a twentieth of Croatia's people and a fifth
 * of its land; a third of the land by the year's end (https://ucdp.uu.se/conflict/385). The Vukovar share is an estimate.
 * Karlovac's is Vojnić with Plaški (8,236 and 4,317 of 182,884), whose police swore to the SAO in March (SAO_LANDS_1991).
 * The two SAOs that had governments of their own hold it (SAO_SIDES_1991): Krajina the five western provinces, Eastern
 * Slavonia the two eastern ones.
 */
const KRAJINA_1991: Record<string, number> = {
  "hr-sibenik-knin": 28,
  "hr-zadar": 17,
  "hr-lika-senj": 23,
  "hr-karlovac": 7,
  "hr-sisak-moslavina": 25,
  "hr-vukovar-syrmia": 10,
  "hr-osijek-baranja": 3,
};
/**
 * What Belgrade's side fights for in Croatia (the croatian-war goal): the land the Serb autonomous regions had declared
 * by 19 August 1991, as a share of each province's people by the 1991 census – what was known on the date, not the line
 * the war later ended on. Milošević preferred a Serbia enlarged by these lands to a Yugoslavia kept whole
 * (https://en.wikipedia.org/wiki/1991_Yugoslav_campaign_in_Croatia, citing Hoare 2010, p. 119).
 *
 * - SAO Krajina (proclaimed 21 December 1990): the eleven municipalities where it held its referendum on joining Serbia
 *   on 12 May 1991 – Benkovac, Vojnić, Vrginmost, Donji Lapac, Dvor, Glina, Gračac, Korenica, Kostajnica, Knin, Obrovac
 *   (the SAO's referendum commission, Knin, 14 May 1991: ICJ, Croatia v. Serbia, Memorial, vol. II part 3, annex 402,
 *   https://www.icj-cij.org/node/142008). Whole. Beyond them its statute took in Serb-majority municipalities and villages
 *   that voted to join; the one the ICTY dates before the day is Plaški, cut out of Ogulin, whose police swore to the
 *   SAO after the Plitvice clash of March 1991 (Martić trial judgement, IT-95-11-T, paras 129, 197-199:
 *   https://www.worldcourts.com/icty/eng/decisions/2007.06.12_Prosecutor_v_Martic_2.htm).
 * - SAO Eastern Slavonia, Baranja and Western Syrmia (its Serbian National Council founded on 7 January 1991, the SAO on
 *   25 June: https://en.wikipedia.org/wiki/SAO_Eastern_Slavonia,_Baranja_and_Western_Syrmia): Baranja is Beli Manastir
 *   and Western Syrmia Vukovar, whole; in Osijek and Vinkovci its Serb villages.
 * - SAO Western Slavonia (12 August 1991): the Serb settlements of Pakrac, Daruvar, Grubišno Polje, Nova Gradiška and
 *   Novska, none of them whole (https://en.wikipedia.org/wiki/SAO_Western_Slavonia).
 *
 * Where only a municipality's Serb settlements were claimed, its Serbs stand for their people – the census counts the
 * nations, not the villages; it says too much where Serbs lived in the town (Osijek). Municipalities of 1991
 * (https://en.wikipedia.org/wiki/1991_Croatian_census) summed into today's counties: Šibenik-Knin 152,125 against the
 * census office's 152,477. About 429,000 people in all, 9% of Croatia's. Petrinja, Slunj and Drniš, taken in the autumn,
 * were no SAO's on the date and are no aim here: the Martić judgement gives no joining of theirs before it (Drniš and
 * Vrlika got the SAO's police only after their fall in September). The Serb villages of Osijek and Vinkovci stand by
 * the proxy until the 1991 census by settlement is read.
 */
const SAO_LANDS_1991: Record<string, number> = {
  "hr-osijek-baranja": 24, // Beli Manastir (54,265) whole; Osijek's 33,146 Serbs. Of 366,774.
  "hr-vukovar-syrmia": 42, // Vukovar (84,189) whole; Vinkovci's 13,170 Serbs. Of 231,660.
  "hr-brod-posavina": 7, // Nova Gradiška's 12,572 Serbs, around Okučani. Of 174,998.
  "hr-pozega-slavonia": 13, // Pakrac's 12,813 Serbs. Of 99,334.
  "hr-bjelovar-bilogora": 10, // Daruvar's 10,074 and Grubišno Polje's 4,540 Serbs. Of 144,042.
  "hr-sisak-moslavina": 29, // Glina (23,040), Kostajnica (14,851), Dvor (14,555), Vrginmost (16,599) whole; Novska's 5,402 Serbs. Of 253,174.
  "hr-karlovac": 7, // Vojnić (8,236); Plaški, 4,317 in its present bounds (https://sr.wikipedia.org/wiki/Плашки). Of 182,884.
  "hr-lika-senj": 23, // Korenica (11,393), Donji Lapac (8,054). Of 85,135 with Novalja.
  "hr-zadar": 26, // Benkovac (33,378), Obrovac (11,557), Gračac (10,434). Of 214,772.
  "hr-sibenik-knin": 28, // Knin (42,954). Of 152,125.
};
/** SAO Krajina's part of that land, its own goal: the eleven municipalities and Plaški, without Novska's Serbs (27 of Sisak-Moslavina's 29). */
const SAO_KRAJINA_LANDS_1991: Record<string, number> = {
  "hr-sisak-moslavina": 27,
  "hr-karlovac": 7,
  "hr-lika-senj": 23,
  "hr-zadar": 26,
  "hr-sibenik-knin": 28,
};
/** SAO Eastern Slavonia's part, its own goal: Beli Manastir and Vukovar whole, the Serbs of Osijek and Vinkovci. */
const SAO_SBWS_LANDS_1991: Record<string, number> = {
  "hr-osijek-baranja": 24,
  "hr-vukovar-syrmia": 42,
};
/**
 * Who holds the Serb part of each province on the date: the SAO whose government ran it. Two of the three SAOs had one.
 *
 * - SAO Krajina: its government was formed on 29 May 1991 with Milan Babić as President; Milan Martić, its Minister of
 *   Defence, was Minister of the Interior from 27 June, over the Krajina police (Milicija Krajine) set up on 29 May
 *   (Martić trial judgement, IT-95-11-T, para 135: https://www.worldcourts.com/icty/eng/decisions/2007.06.12_Prosecutor_v_Martic_2.htm).
 * - SAO Eastern Slavonia, Baranja and Western Syrmia: on 25–26 June 1991 its Serbian National Council became its
 *   government, with Goran Hadžić as President of the Government designate, acting from 25 June and confirmed on
 *   25 September, and de jure commander of its Territorial Defence from 26 June; it had a police of its own (Hadžić
 *   second amended indictment, IT-04-75: https://icty.org/x/cases/hadzic/ind/en/had-ii040716e.htm).
 * - SAO Western Slavonia (12 August) has no tag: its provisional government (Veljko Džakula) was constituted "after" the
 *   proclamation, with no day in the source that dates it (https://sr.wikipedia.org/sr-el/Српска_аутономна_област_Западна_Славонија,
 *   citing Miškulin 2011 and Petrović 1996), and the front of the date (KRAJINA_1991) holds none of its land. Its villages stay in Belgrade's goal.
 *
 * No Republic of Serbian Krajina: it was proclaimed on 19 December 1991.
 */
const SAO_SIDES_1991: Record<string, string> = Object.fromEntries(
  Object.keys(KRAJINA_1991).map((id) => [id, id in SAO_SBWS_LANDS_1991 ? "sao-sbws" : "sao-krajina"]),
);
/**
 * The JNA's line, not the RSK's, and no Serb land: the push of the JNA and Montenegro's reservists on Dubrovnik from
 * 1 October 1991, which held Konavle, Župa and the coast to Slano at the ceasefire and left in October 1992
 * (https://en.wikipedia.org/wiki/Siege_of_Dubrovnik) – about 17,000 of 128,124, an estimate. Not known on the date
 * either; kept in the goal as the line the JNA stopped at.
 */
const JNA_DUBROVNIK_1991: Record<string, number> = { "hr-dubrovnik-neretva": 13 };

/**
 * What Armenia and Azerbaijan fought for from 1988: Nagorno-Karabakh, and Lachin and Kalbajar between it and Armenia, which
 * Armenian forces took in May 1992 and April 1993 – not each other's land (the movement's land, scenarios/movements.ts
 * artsakh; https://en.wikipedia.org/wiki/First_Nagorno-Karabakh_War).
 */
const KARABAKH_1991: Record<string, number> = { "az-yukhari-garabakh-economic-region": 100, "az-kalbajar-lachin-economic-region": 100 };
/**
 * Afghanistan on 19 August 1991: the share of each province's people under the mujahideen, the rest under President
 * Najibullah's republic. An estimate inside two pictures: "by the beginning of 1991 the government controlled only 10 percent
 * of Afghanistan" – by land: the army held the cities, the roads between them and Jowzjan, where Dostum's militia stood
 * (https://en.wikipedia.org/wiki/Afghan_mujahideen) – and Khost, which fell to the mujahideen at the end of March 1991 after
 * an eleven-year siege (https://www.hrw.org/reports/1992/WR92/ASW-01.htm;
 * https://en.wikipedia.org/wiki/Afghan_Civil_War_(1989%E2%80%931992)). No dated map or list of districts for the day was found.
 * By people the government keeps more than by land, for its people live in the cities: Kabul, Balkh (Mazar-i-Sharif), Jowzjan
 * and Nangarhar (Jalalabad) lowest; the north-east, the east and the mountain interior almost wholly the mujahideen's.
 */
const MUJAHIDEEN_1991: Record<string, number> = {
  "af-nuristan": 100,
  "af-khost": 100,
  "af-badakhshan": 90,
  "af-kunar": 90,
  "af-takhar": 80,
  "af-maidan-wardak": 80,
  "af-logar": 80,
  "af-paktika": 80,
  "af-ghor": 85,
  "af-urozgan": 85,
  "af-urozgan-2": 85,
  "af-kapisa": 70,
  "af-laghman": 70,
  "af-zabul": 70,
  "af-ghazni": 70,
  "af-paktia": 70,
  "af-badghis": 70,
  "af-helmand": 70,
  "af-bamyan": 60,
  "af-parwan": 60,
  "af-parwan-2": 60,
  "af-herat": 60,
  "af-farah": 60,
  "af-nimruz": 60,
  "af-kandahar": 60,
  "af-nangarhar": 50,
  "af-baghlan": 50,
  "af-sar-e-pol": 50,
  "af-kunduz": 40,
  "af-samangan": 40,
  "af-faryab": 40,
  "af-balkh": 20,
  "af-kabul": 20,
  "af-jowzjan": 10,
};
/**
 * The interior of Liberia on 19 August 1991, all the regions but Montserrado (Monrovia), held by the National Patriotic Front:
 * Monrovia is the interim government's under ECOMOG, and to move between it and "the interior of the country, a special pass must
 * be obtained from the NPFL" (https://www.hrw.org/reports/1992/WR92/AFW-04.htm); "Taylor's National Patriotic Reconstruction
 * Assembly Government, set up in January 1991, held almost 90 percent of Liberia's territory (but not Monrovia)"
 * (https://dl.tufts.edu/downloads/kp78gs840?filename=qj72pj113.pdf, "Ending Civil Wars: The Case of Liberia"; a 1993 HRW report
 * says nine-tenths: https://www.hrw.org/reports/1993/liberia/). On the map the interior is 98 % of the land but 32 % of the
 * people, Montserrado being 1,425 of 2,100 thousand: the other eight points of the land are pockets (Prince Johnson's INPFL at
 * Caldwell, the army's bases in Monrovia) that no side-pair can draw. ULIMO enters in September, after the date.
 */
const LIBERIA_INTERIOR = [
  "lr-lofa", "lr-gbarpolu", "lr-grand-cape-mount", "lr-nimba", "lr-bong", "lr-bomi", "lr-grand-gedeh",
  "lr-sinoe", "lr-river-cess", "lr-grand-bassa", "lr-river-gee", "lr-maryland", "lr-grand-kru", "lr-margibi",
];
// Where the mujahideen hold half or more, they hold the province and the government contests it; below half the reverse.
const MUJAHIDEEN_HOLD = Object.fromEntries(Object.entries(MUJAHIDEEN_1991).filter(([, share]) => share >= 50).map(([id]) => [id, "mujahideen"]));
const AFGHAN_CONTESTED = Object.fromEntries(Object.entries(MUJAHIDEEN_1991).filter(([, share]) => share < 100).map(([id, share]) => [id, share >= 50 ? "afghanistan" : "mujahideen"]));
const AFGHAN_HELD = Object.fromEntries(Object.entries(MUJAHIDEEN_1991).filter(([, share]) => share < 100).map(([id, share]) => [id, share >= 50 ? 100 - share : share]));
/**
 * The wars of the date that the model is told of beside the republics' (a line each; the engine plays them out). Sources
 * are in the comments of the seeds and the wars below and in docs/research/start-wars/drafts-1991.md.
 */
const WARS_1991 = `Elsewhere in the field: in Afghanistan President Najibullah's republic holds Kabul and the big cities with its army and Dostum's Jowzjani militia, the 53rd Infantry Division, but the mujahideen hold most of the countryside, Khost since the end of March; the Soviet Union that has fed his government is itself falling apart. In Somalia Siad Barre fled Mogadishu on 26 January and the United Somali Congress made Ali Mahdi Muhammad interim president, whom Djibouti, Egypt, Saudi Arabia and Italy have recognised, though the movement is already split between him and General Aidid; the Somali National Front of Barre's loyalists holds Bardera and part of Gedo after the spring's fighting with the USC, and the north has declared itself Somaliland. In Cambodia the Vietnamese army left in September 1989; Hun Sen's State of Cambodia holds Phnom Penh and most of the country, and the Khmer Rouge Pailin and their bases on the Thai border, while the four factions sit in a Supreme National Council. In Angola President dos Santos and Jonas Savimbi signed a ceasefire in Lisbon on 31 May, the Bicesse Accords, promising elections between September and November 1992 under a UN mission; UNITA keeps its base at Jamba in the south-east. In Rwanda the Rwandan Patriotic Front, Tutsi exiles from Uganda under Paul Kagame, has fought President Habyarimana's army since 1 October 1990 and signed the N'Sélé ceasefire on 29 March 1991; no source gives the land it holds on the date, so none is drawn. In Liberia the West African force ECOMOG, some 4,000 troops, guards Amos Sawyer's interim government in Monrovia, while Charles Taylor's National Patriotic Front holds the interior; the peace talks of Yamoussoukro began in June and July. In Mozambique FRELIMO and RENAMO have talked since about 1990 through the Mozambican Church Council and the Italian government; no source gives the land RENAMO held on the date, so none is drawn. In Iraq the Kurdish uprising of March 1991, begun on 5 March at Rania, was followed by a safe haven and an air exclusion zone north of the 36th parallel from 19 April; no source dates the land the Kurdish forces held on the day, so no front is drawn. In Nagorno-Karabakh Soviet troops with the Azerbaijani OMON expelled the Armenians of villages in the Shahumyan region in Operation Ring in April–May 1991 and the OMON seized more Armenian villages in May–July, while the Armenians of the oblast resist in volunteer detachments. None of this is fixed.`;
const WORLD_1991 = `Elsewhere: Germany reunified in October 1990. The Warsaw Pact dissolved on 1 July 1991 and COMECON in June. The Gulf War ended in February 1991; Saddam Hussein holds on in Iraq. START I was signed on 31 July. China (Deng Xiaoping, General Secretary Jiang Zemin) is recovering from Tiananmen. Japan's bubble has just burst. India faces a balance-of-payments crisis and has begun liberalising.`;

export const scenario1991: Scenario = {
  id: "1991",
  map: "world_1994",
  startDate: "1991-08-19",
  // A day a turn from six in the morning, Moscow time – the GKChP's announcement: the coup takes three turns, not one.
  defaultStep: "day",
  startHour: 6,
  title: SCENARIO_TITLES["1991"],
  tagline: {
    ru: "Горбачёв заперт в Форосе, в Москве танки, а Союз ещё жив – пока.",
    uk: "Горбачов замкнений у Форосі, у Москві танки, а Союз ще живий – поки що.",
    en: "Gorbachev is locked up in Foros, tanks are in Moscow, and the Union is still alive – for now.",
  },
  story: {
    ru: "Ранним утром 19 августа 1991 года советское радио сообщает, что Михаил Горбачёв не может исполнять обязанности «по состоянию здоровья» и власть перешла к Государственному комитету по чрезвычайному положению во главе с вице-президентом Геннадием Янаевым, куда вошли руководители КГБ, армии и МВД. Горбачёв заперт на даче в Форосе в Крыму, в Москву входят танки.\n\nПутчисты хотят сорвать новый Союзный договор, который должны подписать 20 августа и который передаёт республикам большую часть власти Москвы. Борис Ельцин, в июне избранный президентом России, отказывается подчиниться: с танка у здания российского парламента, Белого дома, он призывает к сопротивлению, и люди начинают строить баррикады. Прибалтийские республики, Грузия и другие уже объявили независимость или идут к ней.\n\nЗа рубежом холодная война заканчивается. В прошлом октябре объединилась Германия, в июле распался Варшавский договор, а в советских магазинах не хватает еды и товаров. Западные правительства поддерживали реформы Горбачёва словами и кредитами. Подчинится ли армия комитету, пойдут ли республики за Москвой или за Ельциным и как ответит мир, решит судьбу Союза.",
    uk: "Рано-вранці 19 серпня 1991 року радянське радіо повідомляє, що Михайло Горбачов не може виконувати обов'язки «за станом здоров'я» і влада перейшла до Державного комітету з надзвичайного стану на чолі з віцепрезидентом Геннадієм Янаєвим, до якого ввійшли керівники КДБ, армії та МВС. Горбачов замкнений на дачі у Форосі в Криму, до Москви входять танки.\n\nПутчисти хочуть зірвати новий Союзний договір, який мають підписати 20 серпня і який передає республікам більшу частину влади Москви. Борис Єльцин, у червні обраний президентом Росії, відмовляється підкоритися: з танка біля будівлі російського парламенту, Білого дому, він закликає до опору, і люди починають будувати барикади. Балтійські республіки, Грузія та інші вже проголосили незалежність або йдуть до неї.\n\nЗа кордоном холодна війна закінчується. Торік у жовтні об'єдналася Німеччина, у липні розпався Варшавський договір, а в радянських крамницях бракує їжі й товарів. Західні уряди підтримували реформи Горбачова словами й кредитами. Чи підкориться армія комітетові, чи підуть республіки за Москвою чи за Єльциним і як відповість світ, вирішить долю Союзу.",
    en: "Early on 19 August 1991 Soviet radio announces that Mikhail Gorbachev cannot carry out his duties \"for reasons of health\" and that a State Committee on the State of Emergency has taken power, led by Vice-President Gennady Yanayev with the heads of the KGB, the army and the interior ministry. Gorbachev is held at his dacha at Foros in the Crimea, and tanks roll into Moscow.\n\nThe plotters want to stop the new Union Treaty, due to be signed on 20 August, which would hand much of Moscow's power to the republics. Boris Yeltsin, elected President of Russia in June, refuses to obey: from a tank outside the Russian parliament, the White House, he calls for resistance, and crowds begin to build barricades. The Baltic republics, Georgia and others have already declared independence or are moving towards it.\n\nAbroad the Cold War is ending. Germany was reunited last October, the Warsaw Pact dissolved in July, and the Soviet shops are short of food and goods. Western governments have backed Gorbachev's reforms with words and credit. Whether the army obeys the committee, whether the republics follow Moscow or Yeltsin, and how the world answers will decide what becomes of the Union.",
  },
  briefing: {
    ru: "19 августа 1991 года. ГКЧП объявил, что Горбачёв «по состоянию здоровья» не может исполнять обязанности, и ввёл чрезвычайное положение. Ельцин призывает к сопротивлению с танка у Белого дома. Завтра должны были подписать новый Союзный договор. Прибалтика, Грузия и Молдова рвутся к независимости, Югославия уже воюет. Сохраните Союз, развалите его или постройте что-то третье – страны и республики доступны все.",
    uk: "19 серпня 1991 року. ДКНС оголосив, що Горбачов «за станом здоров'я» не може виконувати обов'язки, і запровадив надзвичайний стан. Єльцин закликає до опору з танка біля Білого дому. Завтра мали підписати новий Союзний договір. Балтія, Грузія та Молдова рвуться до незалежності, Югославія вже воює. Збережіть Союз, розваліть його або збудуйте щось третє – доступні всі країни й республіки.",
    en: "19 August 1991. The State Committee on the State of Emergency has announced that Gorbachev cannot serve \"for health reasons\" and declared a state of emergency. Yeltsin calls for resistance from a tank outside the White House. The new Union Treaty was to be signed tomorrow. The Baltics, Georgia and Moldova push for independence; Yugoslavia is already at war. Save the Union, break it up or build something else – every country and republic is playable.",
  },
  context: `Date: 19 August 1991, first day of the August Coup. The State Committee on the State of Emergency (GKChP) – Vice-President Gennady Yanayev, KGB chief Vladimir Kryuchkov, Defence Minister Dmitry Yazov, Interior Minister Boris Pugo, Premier Valentin Pavlov and others – has isolated President Mikhail Gorbachev at his dacha in Foros, Crimea, declared him incapacitated and sent troops and tanks into Moscow. Russian President Boris Yeltsin (elected June 1991) has denounced the coup from atop a tank outside the Russian White House; crowds are gathering. The new Union Treaty (a looser "Union of Sovereign States") was to be signed on 20 August.
${REPUBLICS_1991}
${YUGOSLAVIA_1991}
${WARS_1991}
${WORLD_1991}
Real history for reference – what happened, not what must; each republic's way and the Union's end are the engine's, by the state of the Union (UNION REPUBLICS): the coup collapses on 21 August; Ukraine declares independence on 24 August; the Communist Party is banned; the Baltics are recognised in September; the Belovezha Accords of 8 December create the CIS; the USSR is dissolved on 26 December. None of this is fixed.`,
  aliases: {
    "korea-democratic-people-s-republic-of": "north-korea",
    "korea-republic-of": "south-korea",
    "tanzania-united-republic-of": "tanzania",
    burma: "myanmar",
    "gambia-the": "gambia",
    "turkish-cypriot-administered-area": "northern-cyprus",
    "united-states": "usa",
    "united-kingdom": "uk",
    trinidad: "trinidad-and-tobago",
  },
  owners: {
    ...Object.fromEntries(SOVIET_REPUBLICS.map((r) => [r, "ussr"])),
    ...Object.fromEntries(YUGOSLAV_REPUBLICS.map((r) => [r, "yugoslavia"])),
    "czech-republic": "czechoslovakia",
    slovakia: "czechoslovakia",
    eritrea: "ethiopia",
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
  // Islands and slivers the 1994 source draws with a neighbour (islands.ts).
  // Macau is still Portuguese (until December 1999).
  modernOwners: { ...BORDERS_TODAY, ...COUNTRIES_TODAY, MAC: "portugal" },
  // Palau is still a US trust territory (the compact of free association takes effect on 1 October 1994).
  // The West Bank and Gaza: the State of Palestine the PLO declared on 15 November 1988, after Jordan gave up its claim to the
  // West Bank on 31 July 1988 (https://en.wikipedia.org/wiki/Palestinian_Declaration_of_Independence,
  // https://en.wikipedia.org/wiki/Jordanian_disengagement_from_the_West_Bank); Israel holds both since 1967 (below).
  provinceOwners: { ...ISLANDS_TODAY, pw: "usa", "ps-west-bank": "palestine", "ps-gaza": "palestine" },
  // Mid-1990 1.25 and 0.65 million (US Census Bureau's IDB and the PCBS, tabled in
  // https://en.wikipedia.org/wiki/Demographics_of_the_State_of_Palestine, read 30 Nov 2026), a year's growth on to the date;
  // the map gives Gaza a fifth of them.
  provincePeople: { "ps-west-bank": 1300, "ps-gaza": 680 },
  // The Golan, which Israel holds (the map's Quneitra stands for it), and the Aouzou Strip of Chad's Tibesti, held by Libya's army until the
  // withdrawal of April–May 1994; Somaliland's north-west (scenarios/unrecognised.ts).
  // Slovenia, Croatia and Eritrea hold their land while still formally Yugoslavia's and Ethiopia's (YUGOSLAVIA_1991); the
  // federal army's barracks in Slovenia, left by 25 October, hold nothing.
  provinceControllers: {
    // The West Bank and Gaza, occupied since June 1967; the first intifada since December 1987.
    "ps-west-bank": "israel",
    "ps-gaza": "israel",
    // The Golan Heights, held by Israel since June 1967 (il-northern-p2); Quneitra's rump on the map has been Syria's again
    // since the disengagement of 31 May 1974 (https://en.wikipedia.org/wiki/Agreement_on_Disengagement_between_Israel_and_Syria).
    "il-northern-p2": "israel",
    "td-tibesti": "libya",
    ...Object.fromEntries(CROATIA.map((id) => [id, "croatia"])),
    ...Object.fromEntries(SLOVENIA.map((id) => [id, "slovenia"])),
    ...Object.fromEntries(ERITREA.map((id) => [id, "eritrea"])),
    // The Somali National Front holds Gedo: after the spring's fighting with the USC "the SNF lost control of Kismayo ... and
    // was consequently forced to withdraw to the city of Bardera and parts of the Gedo region"; "for most of the civil war, the
    // SNF governed and conducted operations in the Gedo region" (https://en.wikipedia.org/wiki/Somali_National_Front). The
    // other regions of its later five (Bay, Middle and Lower Juba, Lower Shabelle) it retook from November 1991 to March 1992.
    "so-gedo": "snf",
    // The Khmer Rouge hold Pailin, which they took on 17 September 1989 as the Vietnamese left and kept as their headquarters
    // until August 1996 (https://en.wikipedia.org/wiki/Battle_of_Pailin). Their other bases, Phnom Malai and Anlong Veng, are
    // named without an extent (https://en.wikipedia.org/wiki/Khmer_Rouge): none is drawn.
    "kh-pailin": "khmer-rouge",
    // UNITA keeps Jamba, its headquarters in Cuando Cubango, under the Bicesse ceasefire (https://en.wikipedia.org/wiki/UNITA).
    // No page read gives its land elsewhere on the date, so nothing else is drawn.
    "ao-cuando-cubango": "unita",
    ...Object.fromEntries(LIBERIA_INTERIOR.map((id) => [id, "npfl"])),
    ...MUJAHIDEEN_HOLD,
    ...unrecognisedControllers("1991"),
  },
  provinceContested: { ...SAO_SIDES_1991, ...AFGHAN_CONTESTED },
  provinceHeld: { ...KRAJINA_1991, ...AFGHAN_HELD },
  countries: {
    ...unrecognisedCountries("1991"),
    // The PLO, in Tunis since 1982, holds none of its land (Israel does, above): the Madrid conference of October 1991
    // seats it inside Jordan's delegation.
    palestine: {
      name: { ru: "Палестина", uk: "Палестина", en: "Palestine" },
      color: "#aa7d50",
      leader: "PLO Chairman Yasser Arafat",
      government: {
        ru: "Организация освобождения Палестины в изгнании, в Тунисе",
        uk: "Організація визволення Палестини у вигнанні, в Тунісі",
        en: "Palestine Liberation Organization in exile, in Tunis",
      },
      stats: { stability: 50, economy: 5, military: 10 },
    },
    ussr: {
      name: { ru: "СССР", uk: "СРСР", en: "Soviet Union" },
      color: "#a3292c",
      leader: "President Mikhail Gorbachev (isolated in Foros); the GKChP under acting President Gennady Yanayev claims power",
      government: { ru: "Союзное государство в кризисе", uk: "Союзна держава в кризі", en: "Federal union in crisis" },
      stats: { stability: 15, economy: 25, military: 80 },
    },
    usa: {
      name: { ru: "США", uk: "США", en: "United States" },
      color: "#6680c2",
      leader: "President George H. W. Bush",
      government: { ru: "Федеративная республика", uk: "Федеративна республіка", en: "Federal republic" },
      stats: { stability: 70, economy: 90, military: 95 },
    },
    uk: {
      name: { ru: "Великобритания", uk: "Велика Британія", en: "United Kingdom" },
      color: "#d0666b",
      leader: "PM John Major",
      government: { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" },
      stats: { stability: 65, economy: 75, military: 55 },
    },
    france: {
      name: { ru: "Франция", uk: "Франція", en: "France" },
      color: "#4a72b8",
      leader: "President François Mitterrand",
      government: { ru: "Пятая республика", uk: "П'ята республіка", en: "Fifth Republic" },
      stats: { stability: 60, economy: 75, military: 55 },
    },
    germany: {
      name: { ru: "Германия", uk: "Німеччина", en: "Germany" },
      color: "#6f7277",
      leader: "Chancellor Helmut Kohl",
      government: { ru: "Федеративная парламентская республика", uk: "Федеративна парламентська республіка", en: "Federal parliamentary republic" },
      stats: { stability: 70, economy: 85, military: 45 },
    },
    china: {
      name: { ru: "КНР", uk: "КНР", en: "China" },
      color: "#cf3d2e",
      leader: "Paramount leader Deng Xiaoping; General Secretary Jiang Zemin",
      government: { ru: "Однопартийное коммунистическое государство", uk: "Однопартійна комуністична держава", en: "One-party communist state" },
      stats: { stability: 60, economy: 50, military: 65 },
    },
    japan: {
      name: { ru: "Япония", uk: "Японія", en: "Japan" },
      color: "#e6d6a6",
      leader: "PM Toshiki Kaifu",
      government: { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" },
      stats: { stability: 75, economy: 90, military: 30 },
    },
    yugoslavia: {
      name: { ru: "Югославия", uk: "Югославія", en: "Yugoslavia" },
      color: "#8873b3",
      leader: "Federal Presidency (Stjepan Mesić, disputed); PM Ante Marković",
      government: { ru: "Федерация в распаде", uk: "Федерація в розпаді", en: "Collapsing federation" },
      stats: { stability: 10, economy: 25, military: 45 },
    },
    czechoslovakia: {
      name: { ru: "Чехословакия", uk: "Чехословаччина", en: "Czechoslovakia" },
      color: "#6d9bd0",
      leader: "President Václav Havel",
      government: { ru: "Федеративная республика", uk: "Федеративна республіка", en: "Federal republic" },
      stats: { stability: 55, economy: 40, military: 30 },
    },
    poland: {
      name: { ru: "Польша", uk: "Польща", en: "Poland" },
      color: "#d27b93",
      leader: "President Lech Wałęsa",
      government: { ru: "Парламентская республика", uk: "Парламентська республіка", en: "Parliamentary republic" },
      stats: { stability: 50, economy: 30, military: 30 },
    },
    iraq: {
      name: { ru: "Ирак", uk: "Ірак", en: "Iraq" },
      color: "#9a8f5f",
      leader: "President Saddam Hussein",
      government: { ru: "Баасистская диктатура", uk: "Баасистська диктатура", en: "Ba'athist dictatorship" },
      stats: { stability: 30, economy: 15, military: 35 },
    },
    india: {
      name: { ru: "Индия", uk: "Індія", en: "India" },
      color: "#e0a458",
      leader: "PM P. V. Narasimha Rao",
      government: { ru: "Федеративная парламентская республика", uk: "Федеративна парламентська республіка", en: "Federal parliamentary republic" },
      stats: { stability: 45, economy: 35, military: 55 },
    },
    ethiopia: {
      name: { ru: "Эфиопия", uk: "Ефіопія", en: "Ethiopia" },
      color: "#7aaa5a",
      leader: "Transitional President Meles Zenawi",
      government: { ru: "Переходное правительство", uk: "Перехідний уряд", en: "Transitional government" },
      stats: { stability: 30, economy: 10, military: 30 },
    },
    russia: republic(
      { ru: "Россия (РСФСР)", uk: "Росія (РРФСР)", en: "Russia (RSFSR)" },
      "#4f7d4c",
      "President Boris Yeltsin",
      SOVIET_REPUBLIC,
      { stability: 40, economy: 30, military: 10 },
    ),
    ukraine: republic(
      { ru: "Украина", uk: "Україна", en: "Ukraine" },
      "#e0b93c",
      "Chairman of the Verkhovna Rada Leonid Kravchuk",
      SOVIET_REPUBLIC,
      { stability: 50, economy: 30, military: 5 },
    ),
    byelarus: republic(
      { ru: "Белоруссия", uk: "Білорусь", en: "Byelorussia" },
      "#7fa86f",
      "Chairman of the Supreme Soviet Mikalay Dzyemyantsyey",
      SOVIET_REPUBLIC,
      { stability: 55, economy: 25, military: 5 },
    ),
    kazakhstan: republic(
      { ru: "Казахстан", uk: "Казахстан", en: "Kazakhstan" },
      "#6fb1c4",
      "President Nursultan Nazarbayev",
      SOVIET_REPUBLIC,
      { stability: 55, economy: 20, military: 5 },
    ),
    estonia: republic(
      { ru: "Эстония", uk: "Естонія", en: "Estonia" },
      "#4d7fb8",
      "Chairman of the Supreme Council Arnold Rüütel",
      SOVIET_REPUBLIC,
      { stability: 60, economy: 20, military: 2 },
    ),
    latvia: republic(
      { ru: "Латвия", uk: "Латвія", en: "Latvia" },
      "#8f4652",
      "Chairman of the Supreme Council Anatolijs Gorbunovs",
      SOVIET_REPUBLIC,
      { stability: 55, economy: 20, military: 2 },
    ),
    lithuania: republic(
      { ru: "Литва", uk: "Литва", en: "Lithuania" },
      "#c2c34f",
      "Chairman of the Supreme Council Vytautas Landsbergis",
      SOVIET_REPUBLIC,
      { stability: 60, economy: 20, military: 3 },
    ),
    georgia: republic(
      { ru: "Грузия", uk: "Грузія", en: "Georgia" },
      "#c96f6f",
      "President Zviad Gamsakhurdia",
      SOVIET_REPUBLIC,
      { stability: 30, economy: 15, military: 5 },
    ),
    armenia: republic(
      { ru: "Армения", uk: "Вірменія", en: "Armenia" },
      "#d9895c",
      "Chairman of the Supreme Council Levon Ter-Petrosyan",
      SOVIET_REPUBLIC,
      { stability: 40, economy: 15, military: 5 },
    ),
    azerbaijan: republic(
      { ru: "Азербайджан", uk: "Азербайджан", en: "Azerbaijan" },
      "#4f9bb0",
      "President Ayaz Mutallibov",
      SOVIET_REPUBLIC,
      { stability: 35, economy: 20, military: 5 },
    ),
    moldova: republic(
      { ru: "Молдавия", uk: "Молдова", en: "Moldova" },
      "#d4a65c",
      "President Mircea Snegur",
      SOVIET_REPUBLIC,
      { stability: 35, economy: 15, military: 2 },
    ),
    uzbekistan: republic(
      { ru: "Узбекистан", uk: "Узбекистан", en: "Uzbekistan" },
      "#5f8fd0",
      "President Islam Karimov",
      SOVIET_REPUBLIC,
      { stability: 50, economy: 15, military: 3 },
    ),
    turkmenistan: republic(
      { ru: "Туркмения", uk: "Туркменістан", en: "Turkmenistan" },
      "#7fae7a",
      "President Saparmurat Niyazov",
      SOVIET_REPUBLIC,
      { stability: 55, economy: 15, military: 2 },
    ),
    kyrgyzstan: republic(
      { ru: "Киргизия", uk: "Киргизстан", en: "Kyrgyzstan" },
      "#c45a5a",
      "President Askar Akayev",
      SOVIET_REPUBLIC,
      { stability: 45, economy: 10, military: 2 },
    ),
    tajikistan: republic(
      { ru: "Таджикистан", uk: "Таджикистан", en: "Tajikistan" },
      "#d8a76b",
      "Chairman of the Supreme Soviet Kahar Makhkamov",
      SOVIET_REPUBLIC,
      { stability: 30, economy: 10, military: 2 },
    ),
    slovenia: republic(
      { ru: "Словения", uk: "Словенія", en: "Slovenia" },
      "#6aa0a0",
      "President of the Presidency Milan Kučan",
      YUGOSLAV_REPUBLIC,
      { stability: 65, economy: 35, military: 5 },
    ),
    croatia: republic(
      { ru: "Хорватия", uk: "Хорватія", en: "Croatia" },
      "#7f8fc9",
      "President Franjo Tuđman",
      YUGOSLAV_REPUBLIC,
      { stability: 35, economy: 25, military: 10 },
    ),
    serbia: republic(
      { ru: "Сербия", uk: "Сербія", en: "Serbia" },
      "#ad5b52",
      "President Slobodan Milošević",
      YUGOSLAV_REPUBLIC,
      { stability: 45, economy: 20, military: 15 },
    ),
    "bosnia-and-herzegovina": republic(
      { ru: "Босния и Герцеговина", uk: "Боснія і Герцеговина", en: "Bosnia and Herzegovina" },
      "#c9a46a",
      "President of the Presidency Alija Izetbegović",
      YUGOSLAV_REPUBLIC,
      { stability: 25, economy: 15, military: 3 },
    ),
    macedonia: republic(
      { ru: "Македония", uk: "Македонія", en: "Macedonia" },
      "#d98c5f",
      "President Kiro Gligorov",
      YUGOSLAV_REPUBLIC,
      { stability: 45, economy: 10, military: 2 },
    ),
    montenegro: republic(
      { ru: "Черногория", uk: "Чорногорія", en: "Montenegro" },
      "#9e7b6b",
      "President Momir Bulatović",
      YUGOSLAV_REPUBLIC,
      { stability: 50, economy: 10, military: 2 },
    ),
    eritrea: republic(
      { ru: "Эритрея", uk: "Еритрея", en: "Eritrea" },
      "#6fb09a",
      "EPLF leader Isaias Afwerki",
      { ru: "Де-факто независимая территория", uk: "Де-факто незалежна територія", en: "De facto independent territory" },
      { stability: 50, economy: 5, military: 10 },
    ),
    // Afghanistan: Mohammad Najibullah has been President since 30 November 1987 (https://en.wikipedia.org/wiki/Mohammad_Najibullah);
    // the mujahideen are the Peshawar Seven and the northern commanders (https://en.wikipedia.org/wiki/Islamic_Unity_of_Afghanistan_Mujahideen),
    // with no single leader: the line of 1979 names the two best known.
    afghanistan: {
      name: { ru: "Афганистан", uk: "Афганістан", en: "Afghanistan" },
      color: "#a3876a",
      leader: "President Mohammad Najibullah",
      government: { ru: "Республика Афганистан партии Ватан", uk: "Республіка Афганістан партії Ватан", en: "Republic of Afghanistan of the Watan Party" },
      stats: { stability: 25, economy: 3, military: 35 },
    },
    mujahideen: {
      name: { ru: "Моджахеды", uk: "Моджахеди", en: "Mujahideen" },
      color: "#4f6f4f",
      leader: "Burhanuddin Rabbani; Gulbuddin Hekmatyar",
      government: { ru: "Исламское повстанческое движение многих партий", uk: "Ісламський повстанський рух багатьох партій", en: "Islamic insurgency of many parties" },
      stats: { stability: 25, economy: 1, military: 15 },
      dormant: true,
    },
    // Somalia: the USC toppled Siad Barre on 26 January 1991 and Ali Mahdi Muhammad has been its interim president since then,
    // recognised by Djibouti, Egypt, Saudi Arabia and Italy (https://en.wikipedia.org/wiki/Ali_Mahdi_Muhammad). The Somali
    // National Front, founded in March 1991 by Barre's loyalists, has Omar Haji Mohamed (Masallah) as its political leader
    // (https://en.wikipedia.org/wiki/Somali_National_Front).
    somalia: {
      name: { ru: "Сомали", uk: "Сомалі", en: "Somalia" },
      color: "#b9a05c",
      leader: "Interim President Ali Mahdi Muhammad",
      government: { ru: "Временное правительство Объединённого сомалийского конгресса", uk: "Тимчасовий уряд Об'єднаного сомалійського конгресу", en: "Interim government of the United Somali Congress" },
      stats: { stability: 8, economy: 1, military: 5 },
    },
    snf: {
      name: { ru: "Сомалийский национальный фронт", uk: "Сомалійський національний фронт", en: "Somali National Front" },
      color: "#7a5a3a",
      leader: "SNF political leader Omar Haji Mohamed",
      government: { ru: "Ополчение сторонников Сиада Барре", uk: "Ополчення прихильників Сіада Барре", en: "Militia of Siad Barre's loyalists" },
      stats: { stability: 25, economy: 1, military: 8 },
      dormant: true,
    },
    // Cambodia: Hun Sen has been Prime Minister since 14 January 1985 and Heng Samrin President of the Council of State since
    // 27 June 1981 (https://en.wikipedia.org/wiki/Hun_Sen, https://en.wikipedia.org/wiki/Heng_Samrin). The Khmer Rouge's
    // military leaders are Pol Pot and Khieu Samphan (https://en.wikipedia.org/wiki/Khmer_Rouge).
    cambodia: {
      name: { ru: "Камбоджа", uk: "Камбоджа", en: "Cambodia" },
      color: "#6a9ab0",
      leader: "PM Hun Sen; President of the Council of State Heng Samrin",
      government: { ru: "Государство Камбоджа (Народно-революционная партия Кампучии)", uk: "Держава Камбоджа (Народно-революційна партія Кампучії)", en: "State of Cambodia (Kampuchean People's Revolutionary Party)" },
      stats: { stability: 35, economy: 3, military: 25 },
    },
    "khmer-rouge": {
      name: { ru: "Красные кхмеры", uk: "Червоні кхмери", en: "Khmer Rouge" },
      color: "#a33a3a",
      leader: "Khieu Samphan; Pol Pot",
      government: { ru: "Красные кхмеры в коалиционном правительстве Демократической Кампучии", uk: "Червоні кхмери в коаліційному уряді Демократичної Кампучії", en: "Khmer Rouge in the Coalition Government of Democratic Kampuchea" },
      stats: { stability: 55, economy: 1, military: 12 },
      dormant: true,
    },
    // Angola: dos Santos and Savimbi signed the Bicesse Accords in Lisbon on 31 May 1991 (https://en.wikipedia.org/wiki/Bicesse_Accords).
    angola: {
      name: { ru: "Ангола", uk: "Ангола", en: "Angola" },
      color: "#b34a3a",
      leader: "President José Eduardo dos Santos",
      government: { ru: "Народная Республика МПЛА под перемирием", uk: "Народна Республіка МПЛА під перемир'ям", en: "People's Republic of the MPLA under a ceasefire" },
      stats: { stability: 35, economy: 6, military: 25 },
    },
    unita: {
      name: { ru: "УНИТА", uk: "УНІТА", en: "UNITA" },
      color: "#8a6a3a",
      leader: "Jonas Savimbi",
      government: { ru: "Повстанческое движение юго-востока с базой в Жамбе", uk: "Повстанський рух південного сходу з базою в Жамбі", en: "Rebel movement of the south-east, based at Jamba" },
      stats: { stability: 55, economy: 2, military: 12 },
      dormant: true,
    },
    // Rwanda: President Habyarimana's one-party state (the MRND) announces multi-party politics in mid-1991
    // (https://en.wikipedia.org/wiki/Rwandan_Civil_War). The RPF has no seed: no source gives its land.
    rwanda: {
      name: { ru: "Руанда", uk: "Руанда", en: "Rwanda" },
      color: "#8fae6a",
      leader: "President Juvénal Habyarimana",
      government: { ru: "Однопартийное государство, идущее к многопартийности, в войне с ФПР", uk: "Однопартійна держава, що йде до багатопартійності, у війні з РПФ", en: "One-party state moving to multi-party politics, at war with the RPF" },
      stats: { stability: 35, economy: 4, military: 15 },
    },
    // Liberia: Amos Sawyer, interim president since 22 November 1990, "voted into office by 35 leaders" (https://en.wikipedia.org/wiki/Amos_Sawyer);
    // his government "governs the capital of Monrovia but has no army" (HRW World Report 1992). ECOMOG is its ally, not a holder.
    liberia: {
      name: { ru: "Либерия", uk: "Ліберія", en: "Liberia" },
      color: "#7a8fb0",
      leader: "Interim President Amos Sawyer",
      government: { ru: "Временное правительство национального единства в Монровии под охраной ЭКОМОГ", uk: "Тимчасовий уряд національної єдності в Монровії під охороною ЕКОМОГ", en: "Interim Government of National Unity in Monrovia, guarded by ECOMOG" },
      stats: { stability: 10, economy: 2, military: 3 },
    },
    npfl: {
      name: { ru: "Национальный патриотический фронт Либерии", uk: "Національний патріотичний фронт Ліберії", en: "National Patriotic Front of Liberia" },
      color: "#8a5a3a",
      leader: "NPFL leader Charles Taylor",
      government: { ru: "Правительство Национальной патриотической ассамблеи реконструкции", uk: "Уряд Національної патріотичної асамблеї відбудови", en: "National Patriotic Reconstruction Assembly Government" },
      stats: { stability: 40, economy: 1, military: 10 },
      dormant: true,
    },
    // Mozambique: Joaquim Chissano, President. RENAMO has no seed: no source gives its land on the date.
    mozambique: {
      name: { ru: "Мозамбик", uk: "Мозамбік", en: "Mozambique" },
      color: "#c9a35a",
      leader: "President Joaquim Chissano",
      government: { ru: "Республика ФРЕЛИМО в переговорах с РЕНАМО", uk: "Республіка ФРЕЛІМО в переговорах з РЕНАМО", en: "Republic of FRELIMO in talks with RENAMO" },
      stats: { stability: 30, economy: 2, military: 20 },
    },
    // The Serb autonomous regions in Croatia that had governments of their own on the date (SAO_SIDES_1991): dormant,
    // they hold the Serb part of their provinces and fight beside the Yugoslav People's Army.
    "sao-krajina": {
      name: { ru: "САО Краина", uk: "САО Країна", en: "SAO Krajina" },
      color: "#8f5f6a",
      leader: "President Milan Babić; Interior Minister Milan Martić",
      government: { ru: "Сербская автономная область (правительство в Книне, своя милиция)", uk: "Сербська автономна область (уряд у Кніні, власна міліція)", en: "Serb autonomous region (government in Knin, its own police)" },
      stats: { stability: 50, economy: 1, military: 12 },
      dormant: true,
    },
    "sao-sbws": {
      name: { ru: "САО Восточная Славония, Бараня и Западный Срем", uk: "САО Східна Славонія, Баранья і Західний Срем", en: "SAO Eastern Slavonia, Baranja and Western Syrmia" },
      color: "#a0707a",
      leader: "President of the Government Goran Hadžić",
      government: { ru: "Сербская автономная область (Сербский национальный совет, своя территориальная оборона)", uk: "Сербська автономна область (Сербська національна рада, власна територіальна оборона)", en: "Serb autonomous region (the Serbian National Council, its own Territorial Defence)" },
      stats: { stability: 45, economy: 1, military: 4 },
      dormant: true,
    },
  },
  // Four of the federal army's barracks in Croatia with a sourced strength, each part of the JNA (Yugoslavia's army counts
  // them already, engine/garrisons.ts). The figures are those of the blockade that took them in September (Gospić's from 29
  // August), taken as the garrisons of 19 August: none of these pages records a reinforcement in between (the 128 Serbian
  // Guard volunteers who came to Gospić from Serbia were paramilitaries and are not counted). Their host is SAO Krajina, the
  // Croatian Serbs' side beside the JNA in the war: a garrison on Croatia's own land would go home on the first turn, its
  // host at war with its power (garrisons.ts leaving). Each stands in its own province: where that province holds the war's
  // front (Gospić in Lika, Bjelovar by Western Slavonia) it fights there; elsewhere it only stands, out of the rest of the
  // army, as a blockaded barracks did. The JNA's other garrisons in Croatia (33 large ones were blockaded on 14 September)
  // have no sourced strength for the date and stay inside the army as the engine deploys it (docs/scenarios.md, Known limits).
  garrisons: [
    // The 32nd Corps' seat: "Approximately 1,000 JNA officers and soldiers surrendered" on 22 September (the siege's infobox: 1,000).
    { by: "yugoslavia", in: "sao-krajina", troops: 1, regions: ["hr-varazdin"], name: { ru: "Гарнизон ЮНА, Вараждин", uk: "Гарнізон ЮНА, Вараждин", en: "JNA garrison, Varaždin" }, source: "https://en.wikipedia.org/wiki/Siege_of_Vara%C5%BEdin_Barracks" },
    // The Božidar Adžija barracks, the 265th Armoured-Mechanised Brigade: 550 (the infobox); 60 officers and 365 soldiers were taken on 29 September.
    { by: "yugoslavia", in: "sao-krajina", troops: 0.55, regions: ["hr-bjelovar-bilogora"], name: { ru: "Гарнизон ЮНА, Бьеловар", uk: "Гарнізон ЮНА, Б'єловар", en: "JNA garrison, Bjelovar" }, source: "https://en.wikipedia.org/wiki/Siege_of_Bjelovar_Barracks" },
    // The Stanko Opsenica barracks and four smaller sites: "70 officers and 200 soldiers" when the battle began on 29 August.
    { by: "yugoslavia", in: "sao-krajina", troops: 0.27, regions: ["hr-lika-senj"], name: { ru: "Гарнизон ЮНА, Госпич", uk: "Гарнізон ЮНА, Госпич", en: "JNA garrison, Gospić" }, source: "https://en.wikipedia.org/wiki/Battle_of_Gospi%C4%87" },
    // The Kalnik barracks, the 411th Mixed Anti-Armour Artillery Brigade: 78 men ("78 pripadnika"), freed on 17 September.
    { by: "yugoslavia", in: "sao-krajina", troops: 0.078, regions: ["hr-koprivnica-krizevci"], name: { ru: "Гарнизон ЮНА, Крижевци", uk: "Гарнізон ЮНА, Крижевці", en: "JNA garrison, Križevci" }, source: "https://hr.wikipedia.org/wiki/Bitka_za_vojarne" },
  ],
  wars: [
    {
      id: "croatian-war",
      name: { ru: "Война в Хорватии", uk: "Війна в Хорватії", en: "Croatian War of Independence" },
      // The two SAOs beside Belgrade, each for its own land; Belgrade for all three's and the Dubrovnik line.
      attackers: ["yugoslavia", "sao-krajina", "sao-sbws"],
      defenders: ["croatia"],
      since: "1991-03-31",
      goal: { yugoslavia: { ...SAO_LANDS_1991, ...JNA_DUBROVNIK_1991 }, "sao-krajina": SAO_KRAJINA_LANDS_1991, "sao-sbws": SAO_SBWS_LANDS_1991 },
    },
    {
      id: "karabakh",
      name: { ru: "Карабахский конфликт", uk: "Карабаський конфлікт", en: "Nagorno-Karabakh conflict" },
      attackers: ["armenia"],
      defenders: ["azerbaijan"],
      since: "1988-02-20",
      goal: { armenia: KARABAKH_1991, azerbaijan: KARABAKH_1991 },
      // The ceasefire of 12 May 1994, open-ended: laid for a year, carried on while it holds (engine/foreign.ts).
      truce: { from: "1994-05-12", until: "1995-05-12", terms: KARABAKH_CEASEFIRE },
    },
    {
      // The Afghan Civil War of 1989–1992 runs from the Soviet withdrawal of 15 February 1989, the article's own dates
      // (https://en.wikipedia.org/wiki/Afghan_Civil_War_(1989%E2%80%931992)); the legitimacies are estimates.
      id: "afghan-civil-war",
      name: { ru: "Гражданская война в Афганистане", uk: "Громадянська війна в Афганістані", en: "Afghan Civil War" },
      attackers: ["mujahideen"],
      defenders: ["afghanistan"],
      since: "1989-02-15",
      civil: { of: "afghanistan", rebels: "mujahideen", how: "rising", legitimacy: { government: 30, rebels: 45 } },
    },
    {
      // "In March to April 1991, heavy fighting broke out between the USC and SNF forces"; the SNF was founded in March 1991:
      // the page gives the month, not the day (https://en.wikipedia.org/wiki/Somali_National_Front). The legitimacies are estimates.
      id: "somali-civil-war",
      name: { ru: "Гражданская война в Сомали", uk: "Громадянська війна в Сомалі", en: "Somali Civil War" },
      attackers: ["snf"],
      defenders: ["somalia"],
      since: "1991-03-01",
      civil: { of: "somalia", rebels: "snf", how: "rising", legitimacy: { government: 40, rebels: 15 } },
    },
    {
      // The war with the Khmer Rouge is that of 1979: Phnom Penh fell to the Vietnamese on 7 January 1979 and the Khmer Rouge
      // went back to the jungle on the Thai border (https://en.wikipedia.org/wiki/Cambodian%E2%80%93Vietnamese_War). No ceasefire
      // of the summer is read in a source, so none is seeded; the legitimacies are estimates.
      id: "cambodian-civil-war",
      name: { ru: "Гражданская война в Камбодже", uk: "Громадянська війна в Камбоджі", en: "Cambodian Civil War" },
      attackers: ["khmer-rouge"],
      defenders: ["cambodia"],
      since: "1979-01-07",
      civil: { of: "cambodia", rebels: "khmer-rouge", how: "rising", legitimacy: { government: 35, rebels: 30 } },
    },
    {
      // Independence on 11 November 1975, when the civil war began (https://en.wikipedia.org/wiki/Angolan_Civil_War); the Bicesse
      // ceasefire of 31 May 1991 holds to the end of the window its Protocol of Estoril set for the elections, 1 September to
      // 30 November 1992 (https://www.peaceagreements.org/agreements/1319/, https://en.wikipedia.org/wiki/Bicesse_Accords): the
      // day the vote was held is history's, not the accords'.
      id: "angolan-civil-war",
      name: { ru: "Гражданская война в Анголе", uk: "Громадянська війна в Анголі", en: "Angolan Civil War" },
      attackers: ["unita"],
      defenders: ["angola"],
      since: "1975-11-11",
      truce: {
        until: "1992-11-30",
        terms: {
          en: "The Bicesse Accords of 31 May 1991: a ceasefire, the armies to be demobilised and merged into one of 50,000 under the UN mission UNAVEM II, and multi-party elections between 1 September and 30 November 1992",
          ru: "Соглашения Бисесе от 31 мая 1991 года: прекращение огня, демобилизация армий и их слияние в одну численностью 50 тысяч под наблюдением миссии ООН UNAVEM II, многопартийные выборы между 1 сентября и 30 ноября 1992 года",
          uk: "Угоди Бісесе від 31 травня 1991 року: припинення вогню, демобілізація армій та їх злиття в одну чисельністю 50 тисяч під наглядом місії ООН UNAVEM II, багатопартійні вибори між 1 вересня та 30 листопада 1992 року",
        },
      },
      civil: { of: "angola", rebels: "unita", how: "rising", legitimacy: { government: 55, rebels: 35 } },
    },
    {
      // The infobox's own start, the invasion from Côte d'Ivoire on 24 December 1989 (https://en.wikipedia.org/wiki/First_Liberian_Civil_War);
      // the Lomé agreement of 13 February 1991 and the talks of Yamoussoukro brought no ceasefire that held. Legitimacies are estimates:
      // the interim government was chosen by 35 delegates, not by a vote.
      id: "liberian-civil-war",
      name: { ru: "Первая гражданская война в Либерии", uk: "Перша громадянська війна в Ліберії", en: "First Liberian Civil War" },
      attackers: ["npfl"],
      defenders: ["liberia"],
      since: "1989-12-24",
      civil: { of: "liberia", rebels: "npfl", how: "rising", legitimacy: { government: 30, rebels: 40 } },
    },
  ],
  alliances: withTreaties([
    {
      id: "un",
      kind: "organization",
      name: { ru: "Организация Объединённых Наций", uk: "Організація Об'єднаних Націй", en: "United Nations" },
      // Everyone but the Soviet republics (Ukraine and Byelarus held seats of their own), Yugoslavia's republics, both Koreas (they joined in September), Switzerland, Taiwan and a few small states.
      members: [],
      allExcept: ["estonia","latvia","lithuania","armenia","azerbaijan","georgia","kazakhstan","kyrgyzstan","moldova","russia","tajikistan","turkmenistan","uzbekistan","bosnia-and-herzegovina","croatia","macedonia","montenegro","serbia","slovenia","eritrea","sao-krajina","sao-sbws","north-korea","south-korea","switzerland","taiwan","northern-cyprus","tonga","andorra", "mujahideen", "snf", "khmer-rouge", "unita", "npfl", ...unrecognisedTags("1991")],
      since: "1945-10-24",
    },
    {
      id: "nato",
      name: { ru: "НАТО", uk: "НАТО", en: "NATO" },
      members: [
        "usa", "uk", "france", "germany", "italy", "canada", "netherlands", "belgium", "luxembourg",
        "denmark", "norway", "iceland", "portugal", "spain", "greece", "turkey",
      ],
      since: "1949-04-04",
    },
    {
      id: "european-communities",
      kind: "organization",
      name: { ru: "Европейские сообщества", uk: "Європейські співтовариства", en: "European Communities" },
      members: [
        "france", "germany", "italy", "netherlands", "belgium", "luxembourg",
        "uk", "ireland", "denmark", "greece", "spain", "portugal",
      ],
      since: "1957-03-25",
    },
  ], TERMS_1991, TREATIES_1991),
  featured: ["ussr", "russia", "ukraine", "usa", "yugoslavia", "china", "germany", "kazakhstan", "lithuania", "georgia"],
  // A week before the coup: Gorbachev on holiday in the Crimea, the Union Treaty due on 20 August, the hardliners still in their offices.
  variants: {
    eve: {
      startDate: "1991-08-12",
      defaultStep: "week",
      startHour: 0,
      tagline: {
        ru: "Горбачёв отдыхает в Крыму, а через восемь дней республики подпишут новый Союзный договор.",
        uk: "Горбачов відпочиває в Криму, а за вісім днів республіки підпишуть новий Союзний договір.",
        en: "Gorbachev is on holiday in the Crimea, and in eight days the republics sign a new Union Treaty.",
      },
      story: {
        ru: "12 августа 1991 года Михаил Горбачёв отдыхает на даче в Форосе на крымском побережье. К 20 августа он должен вернуться в Москву: в этот день Россия, Казахстан и Узбекистан подпишут новый Союзный договор, а за ними и другие республики. Договор превратит Советский Союз в более свободный Союз Суверенных Государств и передаст республикам большую часть власти Москвы над налогами, ресурсами и собственными делами.\n\nМногие в Кремле видят в договоре конец государства. Председатель КГБ Владимир Крючков, министр обороны Дмитрий Язов, премьер-министр Валентин Павлов и другие месяцами смотрят, как Горбачёв уступает, и Крючков поручил своим офицерам изучить, что потребуется для чрезвычайного положения. Борис Ельцин, в июне избранный президентом России, выводит её из-под власти Союза; Прибалтика, Грузия и Молдова хотят уйти совсем, а Армения и Азербайджан воюют за Карабах.\n\nЗа рубежом холодная война заканчивается. В прошлом октябре объединилась Германия, в июле распался Варшавский договор, а две недели назад Буш и Горбачёв подписали договор о сокращении стратегических вооружений; в Киеве Буш предостерёг украинцев от «самоубийственного национализма». В советских магазинах не хватает еды, цены растут. Будет ли подписан договор, опередят ли его люди из окружения Горбачёва и как ответят республики и мир, решит судьбу Союза.",
        uk: "12 серпня 1991 року Михайло Горбачов відпочиває на дачі у Форосі на кримському узбережжі. До 20 серпня він має повернутися до Москви: того дня Росія, Казахстан і Узбекистан підпишуть новий Союзний договір, а за ними й інші республіки. Договір перетворить Радянський Союз на вільніший Союз Суверенних Держав і передасть республікам більшу частину влади Москви над податками, ресурсами й власними справами.\n\nБагато хто в Кремлі бачить у договорі кінець держави. Голова КДБ Володимир Крючков, міністр оборони Дмитро Язов, прем'єр-міністр Валентин Павлов та інші місяцями дивляться, як Горбачов поступається, і Крючков доручив своїм офіцерам вивчити, що знадобиться для надзвичайного стану. Борис Єльцин, у червні обраний президентом Росії, виводить її з-під влади Союзу; Балтія, Грузія та Молдова хочуть піти зовсім, а Вірменія й Азербайджан воюють за Карабах.\n\nЗа кордоном холодна війна закінчується. Торік у жовтні об'єдналася Німеччина, у липні розпався Варшавський договір, а два тижні тому Буш і Горбачов підписали договір про скорочення стратегічних озброєнь; у Києві Буш застеріг українців від «самогубчого націоналізму». У радянських крамницях бракує їжі, ціни зростають. Чи буде підписано договір, чи випередять його люди з оточення Горбачова і як відповідять республіки та світ, вирішить долю Союзу.",
        en: "On 12 August 1991 Mikhail Gorbachev is on holiday at his dacha at Foros on the Crimean coast. He is due back in Moscow for 20 August, when Russia, Kazakhstan and Uzbekistan are to sign a new Union Treaty, with other republics to follow. It would turn the Soviet Union into a looser Union of Sovereign States and hand the republics much of Moscow's power over taxes, resources and their own affairs.\n\nMany in the Kremlin see the treaty as the end of the state. KGB chairman Vladimir Kryuchkov, Defence Minister Dmitry Yazov, Prime Minister Valentin Pavlov and others have watched Gorbachev give ground for months, and Kryuchkov has had his officers study what a state of emergency would take. Boris Yeltsin, elected President of Russia in June, is pulling Russia out from under the Union's rule; the Baltic republics, Georgia and Moldova want to leave altogether, and Armenia and Azerbaijan are fighting over Karabakh.\n\nAbroad the Cold War is ending. Germany was reunited last October, the Warsaw Pact dissolved in July, and two weeks ago Bush and Gorbachev signed a treaty cutting their strategic arms; in Kyiv Bush warned the Ukrainians against 'suicidal nationalism'. In the Soviet shops food is short and prices climb. Whether the treaty is signed, whether the men around Gorbachev act first, and how the republics and the world answer will decide what becomes of the Union.",
      },
      briefing: {
        ru: "12 августа 1991 года. Горбачёв в отпуске в Форосе, а 20 августа должны подписать новый Союзный договор, который передаёт республикам большую часть власти Москвы. Руководители КГБ, армии и правительства считают, что он погубит государство. Ельцин правит Россией по-своему, Прибалтика, Грузия и Молдова рвутся к независимости, Югославия уже воюет. За неделю до путча: сохраните Союз, развалите его или постройте что-то третье – страны и республики доступны все.",
        uk: "12 серпня 1991 року. Горбачов у відпустці у Форосі, а 20 серпня мають підписати новий Союзний договір, що передає республікам більшу частину влади Москви. Керівники КДБ, армії та уряду вважають, що він занапастить державу. Єльцин править Росією по-своєму, Балтія, Грузія та Молдова рвуться до незалежності, Югославія вже воює. За тиждень до путчу: збережіть Союз, розваліть його або збудуйте щось третє – доступні всі країни й республіки.",
        en: "12 August 1991. Gorbachev is on holiday at Foros, and on 20 August the new Union Treaty is to be signed, handing the republics most of Moscow's power. The heads of the KGB, the army and the government believe it will destroy the state. Yeltsin runs Russia his own way, the Baltics, Georgia and Moldova push for independence, and Yugoslavia is already at war. A week before the coup: save the Union, break it up or build something else – every country and republic is playable.",
      },
      context: `Date: Monday 12 August 1991, a week before the August Coup. President Mikhail Gorbachev has been on holiday at his dacha in Foros, Crimea, since 4 August, and is to fly to Moscow for the signing of the new Union Treaty on 20 August: a looser "Union of Sovereign States" with a common president, army and foreign policy, the republics keeping most taxes and resources. Russia, Kazakhstan and Uzbekistan are to sign first, Byelorussia, Tajikistan and others later; Ukraine has not agreed, and the Baltic states, Georgia, Moldova and Armenia refuse. Vice-President Gennady Yanayev stands in for Gorbachev in Moscow.
The hardliners: KGB chairman Vladimir Kryuchkov, Defence Minister Dmitry Yazov, Interior Minister Boris Pugo, Premier Valentin Pavlov, Gorbachev's chief of staff Valery Boldin, Oleg Baklanov of the defence industry and others see the treaty as the end of the USSR. On 29 July at Novo-Ogaryovo, Gorbachev, Yeltsin and Nazarbayev privately discussed replacing Pavlov, Kryuchkov and Yazov after the signing, and the KGB recorded it. Since early August Kryuchkov has had KGB officers draft the measures of a state of emergency. Gorbachev was warned of a coup in June, through the US ambassador, and dismissed it. Russian President Boris Yeltsin (elected June 1991) banned Communist Party cells from Russia's state bodies by his decree of 20 July. On 1 August President Bush, in Kyiv, warned against "suicidal nationalism".
${REPUBLICS_1991}
${YUGOSLAVIA_1991}
${WARS_1991}
${WORLD_1991}
Real history for reference – what happened, not what must; each republic's way and the Union's end are the engine's, by the state of the Union (UNION REPUBLICS): on 18 August the plotters cut off Gorbachev at Foros, and on 19 August the State Committee on the State of Emergency (GKChP) under Yanayev declared him unable to serve and sent tanks into Moscow; Yeltsin resisted from the Russian White House, and the coup collapsed on 21 August; Ukraine declared independence on 24 August; the Communist Party was banned; the Baltics were recognised in September; the Belovezha Accords of 8 December created the CIS; the USSR was dissolved on 26 December. None of this is fixed.`,
      leaders: {
        ussr: "President Mikhail Gorbachev (on holiday at Foros); Premier Valentin Pavlov",
      },
    },
  },
};
