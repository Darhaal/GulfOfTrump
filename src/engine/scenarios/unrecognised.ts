import type { CountrySeed, Localized, ScenarioId } from "../types";
import { L, seed } from "./coldwar";

/**
 * States without recognition on each date (docs/roles-and-regions-plan.md, "Unrecognised states"): a government that
 * rules land of its own which the state claiming it has not let go, recognised by few of the UN's members or none. The
 * cases and their years follow Florea's dataset of de facto states ("De Facto States in International Politics
 * (1945–2011): A New Data Set", International Interactions 40:5, 2014), Pegg (International Society and the De Facto
 * State, 1998) and Caspersen (Unrecognized States, 2012); each entry names its own sources for its dates, leaders and
 * recognitions. Decision 2 of the plan: a state stands where it already had its own government on the date; where it
 * did not yet, it is a movement (scenarios/movements.ts) or an autonomy (scenarios/regional.ts).
 *
 * Puppet states the dates already seed stay as they are (Manchukuo). Taiwan and Kosovo, recognised by many, are states
 * of their dates and not listed. Rhodesia on the 1979 date is not listed: Lord Soames took office as Governor on 12
 * December 1979 and the colony was under British rule again until Zimbabwe's independence (Lancaster House agreement,
 * 21 December 1979).
 *
 * Land is the date's provinces the state holds; a state whose land the map has no unit for (South Ossetia inside
 * Shida Kartli, the DPR and LPR, Artsakh after 2020) has none and a `cut` naming what the map build must cut first
 * (`npm run maps`, after the owner allows the rebuild). Its claimant keeps the land until then.
 */
export interface UnrecognisedSeed {
  tag: string;
  name: Localized;
  /** The state that claims its land. */
  of: string;
  /** The day its government came to rule its land, or declared its independence. */
  since: string;
  /** The date's provinces it holds, or a modern country's code for all of them (Natural Earth adm0_a3); none where the map has to be cut first. */
  land: string[];
  /** What the map build has to cut for its land, where the map has no unit for it yet. */
  cut?: string;
  /** Its head on the date, for a state the date does not seed itself. */
  leader?: string;
  /**
   * The state that keeps it: its troops, its money, its passports. While it stands it guards the state's land, and its
   * claimant's will to answer it by force falls the more, the more what the state's side can bring there outweighs the
   * claimant (engine/movements.ts guardHolds) – the patron's part only while it is bound to fight: by a treaty in force on
   * the date (scenarios/treaties), or with its troops on the land that the claimant's force would strike (`garrison`).
   * Else it pays its share of the budget (`aid`). No patron, no rule.
   */
  patron?: string;
  /**
   * Others whose troops stand on its line beside its patron's, thousands: Russia's peacekeepers in Karabakh from November
   * 2020. They guard it by standing there – only those troops count, not the army behind them (engine/movements.ts
   * guardHolds).
   */
  guard?: { tag: string; troops: number }[];
  /**
   * Its patron's troops stand on its land on the date, peacekeepers or a base: the claimant's force strikes them, and the
   * patron is a party to that war by the attack, no treaty needed – Georgia's assault on Tskhinvali on 7–8 August 2008 hit
   * Russia's peacekeepers, and Russia went to war (engine/recognition.ts strikeOnGuard).
   */
  garrison?: boolean;
  /** The UN's members that recognise it on the date, the date's countries or not. */
  recognisers: string[];
  /**
   * The share of its budget its patron pays, 0–1, where public figures give one (their sources beside it); its own
   * army and budget are the engine's for the era from its people and land (economy.ts startingEconomy).
   */
  aid?: number;
  currency: Localized;
  /** Its seed, for a state the date does not seed itself: a colour on the map. */
  color?: string;
}

const RUBLE = L("Russian ruble", "российский рубль", "російський рубль");
const LIRA = L("Turkish lira", "турецкая лира", "турецька ліра");
const DRAM = L("Armenian dram", "армянский драм", "вірменський драм");
const PMR_RUBLE = L("Transnistrian ruble", "приднестровский рубль", "придністровський рубль");
const SOMALILAND_SHILLING = L("Somaliland shilling", "сомалилендский шиллинг", "сомалілендський шилінг");

const ABKHAZIA = L("Abkhazia", "Абхазия", "Абхазія");
const SOUTH_OSSETIA = L("South Ossetia", "Южная Осетия", "Південна Осетія");
const TRANSNISTRIA = L("Transnistria", "Приднестровье", "Придністров'я");
const ARTSAKH = L("Artsakh (Nagorno-Karabakh)", "Арцах (Нагорный Карабах)", "Арцах (Нагірний Карабах)");
const SOMALILAND = L("Somaliland", "Сомалиленд", "Сомаліленд");
const NORTHERN_CYPRUS = L("Northern Cyprus", "Северный Кипр", "Північний Кіпр");

// Somaliland declared its independence of Somalia at Burao on 18 May 1991 and holds the north-west; Sool and eastern
// Sanaag stayed with their own clans and from 1998 Puntland's claim, until Somaliland took Las Anod on 15 October 2007
// (Bradbury, Becoming Somaliland, 2008). Its shilling from 18 October 1994.
const SOMALILAND_WEST = ["sol-somaliland", "sol-somaliland-borama", "sol-somaliland-berbera", "sol-somaliland-burao"];
const SOMALILAND_ALL = [...SOMALILAND_WEST, "sol-somaliland-erigavo", "sol-somaliland-las-anod"];
// Karabakh and the districts around it, held since the ceasefire of 12 May 1994 (the Bishkek Protocol).
const KARABAKH_1994 = ["az-yukhari-garabakh-economic-region", "az-kalbajar-lachin-economic-region"];
// The same on the map of 2010, which cuts out what the war of 2020 left Artsakh (az-yukhari-garabakh-economic-region-p2).
const KARABAKH_1994_2010 = [...KARABAKH_1994, "az-yukhari-garabakh-economic-region-p2"];
// South Ossetia before the war of August 2008: Shida Kartli's part of it (ge-shida-kartli-p2); Akhalgori
// (ge-mtskheta-mtianeti-p2) stayed under Tbilisi until South Ossetia's forces took it on 16 August 2008
// (https://en.wikipedia.org/wiki/Akhalgori_Municipality).
const SOUTH_OSSETIA_2008 = ["ge-shida-kartli-p2", "ge-mtskheta-mtianeti-p2"];

// Russia recognised Abkhazia and South Ossetia on 26 August 2008, Nicaragua on 5 September 2008, Venezuela on 10
// September 2009, Nauru on 15–16 December 2009; Tuvalu on 18–19 September 2011, withdrawn on 31 March 2014; Syria on 29
// May 2018 (Caspersen 2012; the governments' acts).
const GEORGIA_BREAKAWAYS_2014 = ["russia", "nicaragua", "venezuela", "nauru", "tuvalu"];
const GEORGIA_BREAKAWAYS_2022 = ["russia", "nicaragua", "venezuela", "nauru", "syria"];

// The Sahrawi Arab Democratic Republic, proclaimed on 27 February 1976 by the Polisario Front; a member of the OAU from
// 1984, Morocco leaving it over that; Algeria keeps it, its government and camps at Tindouf, where the Algerian dinar
// is spent. It holds the land east of Morocco's berm (built 1980–87) – a cut the map does not have yet; on the 1979 date
// its war contests Western Sahara (scenarios/1979.ts). Who recognises it on each date: the table of recognitions and
// withdrawals in "International recognition of the Sahrawi Arab Democratic Republic" (Wikipedia, read 23 November
// 2026, after the OAU's and the governments' records), 34 states on the 1979 date, 71 in 1991, 61 in 1999, 44 in 2014
// and 40 in 2022; South Yemen and Yugoslavia while they lasted.
const SADR = L("Sahrawi Arab Democratic Republic", "Сахарская Арабская Демократическая Республика", "Сахарська Арабська Демократична Республіка");
const DINAR = L("Algerian dinar", "алжирский динар", "алжирський динар");
const BERM = "the land east of the berm inside eh-western-sahara";
const SADR_RECOGNISERS: Partial<Record<ScenarioId, string[]>> = {
  "1979": ["algeria", "angola", "mozambique", "north-korea", "rwanda", "tanzania", "ethiopia", "vietnam", "laos", "nicaragua", "uganda", "mexico", "lesotho", "madagascar", "burundi", "benin", "guinea-bissau", "togo", "seychelles", "congo", "sao-tome-and-principe", "panama", "equatorial-guinea", "cambodia", "afghanistan", "cape-verde", "grenada", "ghana", "dominica", "guyana", "saint-lucia", "jamaica", "zambia", "south-yemen"],
  "1991": ["algeria", "angola", "mozambique", "north-korea", "rwanda", "tanzania", "ethiopia", "vietnam", "laos", "nicaragua", "uganda", "mexico", "lesotho", "cuba", "iran", "libya", "botswana", "zimbabwe", "vanuatu", "mauritius", "venezuela", "mauritania", "nigeria", "trinidad-and-tobago", "belize", "namibia", "madagascar", "burundi", "benin", "guinea-bissau", "togo", "seychelles", "congo", "sao-tome-and-principe", "panama", "cambodia", "afghanistan", "cape-verde", "grenada", "ghana", "dominica", "guyana", "jamaica", "zambia", "sierra-leone", "syria", "swaziland", "chad", "mali", "costa-rica", "papua-new-guinea", "tuvalu", "kiribati", "nauru", "suriname", "bolivia", "ecuador", "burkina-faso", "peru", "colombia", "liberia", "india", "guatemala", "dominican-republic", "saint-kitts-and-nevis", "antigua-and-barbuda", "albania", "barbados", "el-salvador", "honduras", "yugoslavia"],
  "1999": ["algeria", "angola", "mozambique", "north-korea", "rwanda", "tanzania", "ethiopia", "vietnam", "laos", "nicaragua", "uganda", "mexico", "lesotho", "cuba", "iran", "libya", "botswana", "zimbabwe", "vanuatu", "mauritius", "venezuela", "mauritania", "nigeria", "trinidad-and-tobago", "belize", "namibia", "madagascar", "burundi", "seychelles", "panama", "cambodia", "afghanistan", "cape-verde", "grenada", "ghana", "dominica", "guyana", "jamaica", "zambia", "sierra-leone", "syria", "mali", "costa-rica", "papua-new-guinea", "tuvalu", "kiribati", "nauru", "suriname", "bolivia", "ecuador", "peru", "colombia", "india", "dominican-republic", "saint-kitts-and-nevis", "antigua-and-barbuda", "albania", "barbados", "honduras", "malawi", "yugoslavia"],
  "2014": ["algeria", "angola", "mozambique", "north-korea", "rwanda", "tanzania", "ethiopia", "vietnam", "laos", "nicaragua", "uganda", "mexico", "lesotho", "cuba", "iran", "libya", "botswana", "zimbabwe", "vanuatu", "mauritius", "venezuela", "mauritania", "nigeria", "trinidad-and-tobago", "belize", "namibia", "east-timor", "south-africa", "kenya", "uruguay", "south-sudan", "panama", "ghana", "guyana", "jamaica", "zambia", "syria", "mali", "suriname", "bolivia", "ecuador", "peru", "colombia", "honduras"],
  "2022": ["algeria", "angola", "mozambique", "north-korea", "rwanda", "tanzania", "ethiopia", "vietnam", "laos", "nicaragua", "uganda", "mexico", "lesotho", "cuba", "iran", "libya", "botswana", "zimbabwe", "vanuatu", "mauritius", "venezuela", "mauritania", "nigeria", "trinidad-and-tobago", "belize", "namibia", "east-timor", "south-africa", "kenya", "uruguay", "south-sudan", "panama", "ghana", "syria", "mali", "bolivia", "ecuador", "peru", "colombia", "honduras"],
};
const sadr = (id: ScenarioId, leader: string): UnrecognisedSeed => ({ tag: "polisario", name: SADR, of: "morocco", since: "1976-02-27", land: [], cut: BERM, leader, patron: "algeria", recognisers: SADR_RECOGNISERS[id]!, currency: DINAR });

// The Bantustans South Africa declared independent – Transkei on 26 October 1976, Bophuthatswana on 6 December 1977,
// Venda on 13 September 1979, Ciskei on 4 December 1981 – recognised by South Africa alone (and by each other); the UN
// General Assembly called on every government to deny them recognition (Resolution 31/6 A, 26 October 1976). They spent
// the rand and went back into South Africa on 27 April 1994. Their land is many enclaves inside South Africa's
// provinces, which the map would have to cut.
const RAND = L("South African rand", "южноафриканский рэнд", "південноафриканський ранд");
const homeland = (tag: string, name: Localized, since: string, leader: string): UnrecognisedSeed => ({ tag, name, of: "south-africa", since, land: [], cut: `${name.en}'s enclaves inside South Africa`, leader, patron: "south-africa", recognisers: ["south-africa"], currency: RAND });
const TRANSKEI = L("Transkei", "Транскей", "Транскей");
const BOPHUTHATSWANA = L("Bophuthatswana", "Бопутатсвана", "Бопутатсвана");
const VENDA = L("Venda", "Венда", "Венда");
const CISKEI = L("Ciskei", "Сискей", "Сіскей");

/** Each date's states without recognition. */
export const UNRECOGNISED: Partial<Record<ScenarioId, UnrecognisedSeed[]>> = {
  "1973": [
    // The unilateral declaration of independence of 11 November 1965, a republic from 2 March 1970; no state recognised
    // it, and UN Security Council Resolution 253 (1968) put it under sanctions. South Africa kept it supplied and sent
    // police until 1975 (Pegg 1998). Its dollar from 17 February 1970.
    { tag: "rhodesia", name: L("Rhodesia", "Родезия", "Родезія"), of: "uk", since: "1965-11-11", land: ["ZWE"], patron: "south-africa", recognisers: [], currency: L("Rhodesian dollar", "родезийский доллар", "родезійський долар") },
  ],
  "1979": [
    sadr("1979", "Secretary-General Mohamed Abdelaziz"),
    homeland("transkei", TRANSKEI, "1976-10-26", "President Kaiser Matanzima"),
    homeland("bophuthatswana", BOPHUTHATSWANA, "1977-12-06", "President Lucas Mangope"),
    homeland("venda", VENDA, "1979-09-13", "President Patrick Mphephu"),
  ],
  "1991": [
    sadr("1991", "President Mohamed Abdelaziz"),
    homeland("transkei", TRANSKEI, "1976-10-26", "Major-General Bantu Holomisa"),
    homeland("bophuthatswana", BOPHUTHATSWANA, "1977-12-06", "President Lucas Mangope"),
    homeland("venda", VENDA, "1979-09-13", "Brigadier Gabriel Ramushwana"),
    homeland("ciskei", CISKEI, "1981-12-04", "Brigadier Oupa Gqozo"),
    // The Turkish Republic of Northern Cyprus, declared on 15 November 1983, recognised by Turkey alone; UN Security
    // Council Resolution 541 (1983) called the declaration invalid. Turkey's subsidy: 30 to 40% of its budget by 1990,
    // down from 80% after 1974 (Library of Congress, Cyprus: A Country Study, 1991, "The 'TRNC'").
    // Turkey's army keeps it: the 28th and 39th infantry divisions since the invasion of 1974, with an armoured brigade –
    // 17,500 men by Turkey's count in early 1990, 35,000 by the Greek Cypriots' (Library of Congress, 1991, "Forces in the
    // Turkish-Administered Area").
    { tag: "northern-cyprus", name: NORTHERN_CYPRUS, of: "cyprus", since: "1983-11-15", land: ["cyn"], patron: "turkey", garrison: true, recognisers: ["turkey"], aid: 0.35, currency: LIRA },
    { tag: "somaliland", name: SOMALILAND, of: "somalia", since: "1991-05-18", land: SOMALILAND_WEST, leader: "President Abdirahman Ahmed Ali Tuur", recognisers: [], currency: L("Somali shilling", "сомалийский шиллинг", "сомалійський шилінг"), color: "#5f8f6a" },
  ],
  "1999": [
    sadr("1999", "President Mohamed Abdelaziz"),
    // Abkhazia since Georgia's forces left on 30 September 1993; Russian troops keep the ceasefire line as the CIS
    // peacekeeping force under the Moscow agreement of 14 May 1994. The date seeds it itself. No money from Russia, as
    // it was: the CIS blockade of 19 January 1996, which Russia left only in March 2008; its budget is its own.
    { tag: "abkhazia", name: ABKHAZIA, of: "georgia", since: "1993-09-30", land: ["ge-abkhazia"], patron: "russia", garrison: true, recognisers: [], currency: RUBLE },
    // Ichkeria as the Khasavyurt accord of 31 August 1996 left it; the Taliban's recognition came in January 2000. The
    // date seeds it itself. No patron and no one's money, as it was.
    { tag: "chechnya", name: L("Chechnya (Ichkeria)", "Чечня (Ичкерия)", "Чечня (Ічкерія)"), of: "russia", since: "1996-08-31", land: ["ru-chechen-republic"], recognisers: [], currency: RUBLE },
    // The Pridnestrovian Moldavian Republic, proclaimed on 2 September 1990; the war ended with the ceasefire of 21 July
    // 1992, kept by Russia's troops, the 14th Army's Operational Group. Its ruble from 1994. Russia's hidden subsidy:
    // gas "practically free since the end of 1992" (Kommersant, "Gazprom left the debt with Moldova", 13 February 2017),
    // debts for it past $960 million by 2004 (International Crisis Group, Europe Report N°157, 17 June 2004). No count
    // of its budget's share for the 1990s: the quarter of 2014 as a guide.
    { tag: "transnistria", name: TRANSNISTRIA, of: "moldova", since: "1990-09-02", land: ["md-tiraspol"], leader: "President Igor Smirnov", patron: "russia", garrison: true, recognisers: [], aid: 0.25, currency: PMR_RUBLE, color: "#9c4f4a" },
    // The Nagorno-Karabakh Republic, declared on 2 September 1991; Armenia's forces and its own hold Karabakh and the
    // districts around it. Armenia never recognised it, and pays three fourths of its budget (Congressional Research
    // Service, Issue Brief IB92109, Armenia-Azerbaijan Conflict, updated 8 August 2003).
    { tag: "artsakh", name: ARTSAKH, of: "azerbaijan", since: "1991-09-02", land: [...KARABAKH_1994, "az-kalbajar-lachin-economic-region-p2"], leader: "President Arkadi Ghukasyan", patron: "armenia", garrison: true, recognisers: [], aid: 0.75, currency: DRAM, color: "#b3704f" },
    // Turkey's subsidy: no count of the share for 1999, the 30 to 40% of 1990 as a guide (Library of Congress, 1991).
    // Turkey's two divisions stand in it as in 1991 (Library of Congress, 1991).
    { tag: "northern-cyprus", name: NORTHERN_CYPRUS, of: "cyprus", since: "1983-11-15", land: ["cyn"], patron: "turkey", garrison: true, recognisers: ["turkey"], aid: 0.35, currency: LIRA },
    { tag: "somaliland", name: SOMALILAND, of: "somalia", since: "1991-05-18", land: SOMALILAND_WEST, leader: "President Muhammad Haji Ibrahim Egal", recognisers: [], currency: SOMALILAND_SHILLING, color: "#5f8f6a" },
    // South Ossetia declared its independence on 21 December 1991; the Sochi agreement of 24 June 1992 put a joint
    // peacekeeping force between it and Georgia.
    { tag: "south-ossetia", name: SOUTH_OSSETIA, color: "#8f6fa8", of: "georgia", since: "1991-12-21", land: ["ge-shida-kartli-p2"], leader: "President Lyudvig Chibirov", patron: "russia", garrison: true, recognisers: [], currency: RUBLE },
  ],
  "2014": [
    sadr("2014", "President Mohamed Abdelaziz"),
    // Russia's 7th Military Base stands in it, some 5,000 men, and the 4th Guards Military Base in South Ossetia, as many
    // (en.wikipedia, "Russian-occupied territories in Georgia"); the Treaty of Friendship, Cooperation and Mutual
    // Assistance of 17 September 2008 binds Russia to come to its aid if it is attacked (treaties/2014.ts).
    // Russia's money: 60% of the budget in 2009 (Civil.ge), some 70% (International Crisis Group, 2013), two thirds
    // (The Moscow Times, 4 June 2014).
    { tag: "abkhazia", name: ABKHAZIA, of: "georgia", since: "1993-09-30", land: ["ge-abkhazia"], leader: "President Alexander Ankvab", patron: "russia", garrison: true, recognisers: GEORGIA_BREAKAWAYS_2014, aid: 0.65, currency: RUBLE, color: "#6f9e8a" },
    // Russia's treaty of 17 September 2008 binds it to South Ossetia too; with no land on the map until the cut, it is
    // no country of the date's, and the treaty waits with it.
    { tag: "south-ossetia", name: SOUTH_OSSETIA, color: "#8f6fa8", of: "georgia", since: "1991-12-21", land: SOUTH_OSSETIA_2008, leader: "President Leonid Tibilov", patron: "russia", garrison: true, recognisers: GEORGIA_BREAKAWAYS_2014, currency: RUBLE },
    // Russia's troops: the Operational Group and the peacekeepers of the ceasefire of 21 July 1992. No treaty binds
    // Russia to it: Russia does not recognise it.
    // Russian gas it never pays for, the bills its people pay kept in its budget: a quarter to 30% of its spending
    // (Friedrich-Ebert-Stiftung's non-paper on the disruption of Russian gas for Moldova, 2022; PISM, January 2025).
    { tag: "transnistria", name: TRANSNISTRIA, of: "moldova", since: "1990-09-02", land: ["md-tiraspol"], leader: "President Yevgeny Shevchuk", patron: "russia", garrison: true, recognisers: [], aid: 0.25, currency: PMR_RUBLE, color: "#9c4f4a" },
    // The western part of Kalbajar-Lachin is Armenia's on the source's map of 2010; the rest as in 1994.
    // Armenia's "interstate loan", more than half its revenue in 2011 (Asbarez, "Karabakh to boost public spending in 2011").
    // Armenia's forces hold the line with its own, as in 1999; no treaty binds Armenia to it, which it never recognised.
    { tag: "artsakh", name: ARTSAKH, of: "azerbaijan", since: "1991-09-02", land: KARABAKH_1994_2010, leader: "President Bako Sahakyan", patron: "armenia", garrison: true, recognisers: [], aid: 0.55, currency: DRAM, color: "#b3704f" },
    // Turkey's transfers: a seventh of the budget in 2013, 15% in 2022 and up to a third by other counts (Al-Monitor,
    // "Breakaway north Cyprus reels from Turkish lira collapse", February 2022).
    // Turkey's Cyprus Turkish Peace Force, 30,000 to 40,000 men of the 28th and 39th divisions (en.wikipedia, Northern Cyprus).
    { tag: "northern-cyprus", name: NORTHERN_CYPRUS, of: "cyprus", since: "1983-11-15", land: ["cyn"], patron: "turkey", garrison: true, recognisers: ["turkey"], aid: 0.15, currency: LIRA },
    { tag: "somaliland", name: SOMALILAND, of: "somalia", since: "1991-05-18", land: SOMALILAND_ALL, leader: "President Ahmed Mohamed Mohamoud (Silanyo)", recognisers: [], currency: SOMALILAND_SHILLING, color: "#5f8f6a" },
  ],
  "2022": [
    sadr("2022", "President Brahim Ghali"),
    // Russia's bases as in 2014; the Treaty on Alliance and Strategic Partnership of 24 November 2014 puts its forces
    // under Russian command and binds Russia to defend it (treaties/2022.ts), beside the treaty of 2008.
    // 43.6% of the budget in 2021, by the Abkhaz budget's own figures; a little under half in 2023 (JAM News, "Deficit:
    // the budget in Abkhazia").
    { tag: "abkhazia", name: ABKHAZIA, of: "georgia", since: "1993-09-30", land: ["ge-abkhazia"], leader: "President Aslan Bzhania", patron: "russia", garrison: true, recognisers: GEORGIA_BREAKAWAYS_2022, aid: 0.45, currency: RUBLE, color: "#6f9e8a" },
    // Russia's Treaty on Alliance and Integration of 18 March 2015 (en.wikipedia, "Russian-occupied territories in
    // Georgia"); it waits with the land for the map's cut.
    { tag: "south-ossetia", name: SOUTH_OSSETIA, color: "#8f6fa8", of: "georgia", since: "1991-12-21", land: SOUTH_OSSETIA_2008, leader: "President Anatoly Bibilov", patron: "russia", garrison: true, recognisers: GEORGIA_BREAKAWAYS_2022, currency: RUBLE },
    // Russia's troops as in 2014, and no treaty.
    { tag: "transnistria", name: TRANSNISTRIA, of: "moldova", since: "1990-09-02", land: ["md-tiraspol"], leader: "President Vadim Krasnoselsky", patron: "russia", garrison: true, recognisers: [], aid: 0.25, currency: PMR_RUBLE, color: "#9c4f4a" },
    // What the war of 2020 and the statement of 10 November 2020 left it: Stepanakert and the centre of Karabakh, under
    // Russia's peacekeepers – less than the economic region the map has. The statement's point 3: 1,960 Russian troops
    // and 90 armoured vehicles along the contact line and the Lachin corridor, for five years renewed of themselves
    // (http://en.kremlin.ru/events/president/news/64384); they guard it beside Armenia, still its patron, whose troops
    // leave as they come (point 4): no garrison of the patron's.
    { tag: "artsakh", name: ARTSAKH, of: "azerbaijan", since: "1991-09-02", land: ["az-yukhari-garabakh-economic-region-p2"], leader: "President Arayik Harutyunyan", color: "#b3704f", patron: "armenia", guard: [{ tag: "russia", troops: 1.96 }], recognisers: [], currency: DRAM },
    // Turkey's Cyprus Turkish Peace Force as in 2014 (en.wikipedia, Northern Cyprus).
    { tag: "northern-cyprus", name: NORTHERN_CYPRUS, of: "cyprus", since: "1983-11-15", land: ["cyn"], patron: "turkey", garrison: true, recognisers: ["turkey"], aid: 0.15, currency: LIRA },
    { tag: "somaliland", name: SOMALILAND, of: "somalia", since: "1991-05-18", land: SOMALILAND_ALL, leader: "President Muse Bihi Abdi", recognisers: [], currency: SOMALILAND_SHILLING, color: "#5f8f6a" },
    // The Donetsk and Luhansk "people's republics", proclaimed on 7 and 27 April 2014; Russia recognised both on 21
    // February 2022. The 2014–22 line needs a cut.
    { tag: "dpr", name: L("Donetsk People's Republic", "Донецкая народная республика", "Донецька народна республіка"), of: "ukraine", since: "2014-04-07", land: [], cut: "the line of 2014–22 inside ua-donetsk", leader: "Head Denis Pushilin", patron: "russia", recognisers: ["russia"], currency: RUBLE },
    { tag: "lpr", name: L("Luhansk People's Republic", "Луганская народная республика", "Луганська народна республіка"), of: "ukraine", since: "2014-04-27", land: [], cut: "the line of 2014–22 inside ua-luhansk", leader: "Head Leonid Pasechnik", patron: "russia", recognisers: ["russia"], currency: RUBLE },
  ],
};

const BREAKAWAY = L("Unrecognised breakaway republic", "Непризнанная отделившаяся республика", "Невизнана відокремлена республіка");

/** A date's states without recognition that hold land and that the date does not seed itself: their country seeds. */
export function unrecognisedCountries(id: ScenarioId): Record<string, CountrySeed> {
  const out: Record<string, CountrySeed> = {};
  for (const u of UNRECOGNISED[id] ?? []) {
    if (!u.color || !u.leader || !u.land.length) continue;
    out[u.tag] = { ...seed(u.name, u.color, u.leader, BREAKAWAY, { stability: 50, economy: 5, military: 10 }), dormant: true };
  }
  return out;
}

/** A date's states without recognition that the date seeds: their land, held from the state that claims it. */
export function unrecognisedControllers(id: ScenarioId): Record<string, string> {
  const out: Record<string, string> = {};
  for (const u of UNRECOGNISED[id] ?? []) if (u.color) for (const p of u.land) out[p] = u.tag;
  return out;
}

/** A date's states without recognition: none of them sits in the UN. */
export function unrecognisedTags(id: ScenarioId): string[] {
  return (UNRECOGNISED[id] ?? []).map((u) => u.tag);
}
