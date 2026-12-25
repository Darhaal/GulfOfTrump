import type { Localized, MovementStage, ScenarioId } from "../types";

/**
 * National movements inside states that are not their own (engine/movements.ts): a nation's land, the state it would
 * found, and on each date how ready its people are to leave given the chance – `identity`, 0–1, read from the
 * referendums held, the vote of its parties and the polls, and from the wars fought for it. The state it lives in is
 * whoever holds most of its land on the day, so a movement follows its land from one state to the next (Chechnya from
 * the Soviet Union to Russia). A date it is missing from has no movement for it. The stage a date starts it at is the
 * one it had reached that day; what follows is the game's dice, and in the historical mode history's own steps
 * (MOVEMENT_HISTORY), held to their day where the movement's state is not the player's.
 */
export interface MovementSeed {
  /** Stable id. */
  id: string;
  /** The state it would found: its tag, and its names. */
  tag: string;
  /**
   * What else an order calls it by, where its name does not reach: its people ("the Kurds", «тамилам»), a shorter or an
   * older name of its land. Read from the start of a word of the order, in lower case and with ё as е (engine/outcome.ts).
   */
  called?: RegExp;
  name: Localized;
  /** Its provinces on the maps (the same ids on all four). */
  regions: string[];
  /** The bar a referendum must pass, % yes: 50 when missing (Montenegro's 55 in 2006). */
  bar?: number;
  /**
   * The law by which its state holds the land inseparable, cited: its constitution's words, as of the later dates (the
   * states before them held it so as well). Its state seldom lets it go or puts it to a vote (engine/movements.ts
   * integralOf); a state without such a law may part by agreement (Czechoslovakia in 1993).
   */
  inseparable?: string;
  /** A neighbour that claims the land from its state: its claim on that state, by its weight, makes the land dearer still (Pakistan's on Kashmir). */
  claimedBy?: string;
  /** By date: how ready its people are to leave, 0–1, and where it stands that day. */
  dates: Partial<Record<ScenarioId, MovementDate>>;
}

/** Where a movement stands on a date. */
export interface MovementDate {
  identity: number;
  /** Its stage (quiet when missing). */
  stage?: MovementStage;
  /** Force lately used against it, 0–100. */
  outrage?: number;
  /** A referendum already set that day. */
  referendum?: { day: string; agreed: boolean };
  /** The state that claims it, where it holds all its land itself (Abkhazia in 1999). */
  of?: string;
  /** Its fighters that day, thousands, where its insurgency is under way: the war the game finds starts with them. */
  fighters?: number;
  /**
   * A power whose troops stand on its land, or by it, that day and may fight beside it if it rises – where its ties and
   * interests bring it in (engine/movements.ts risingPatron, civilWar.ts joinPatron). Where they stand on the land itself,
   * out of reach of the power's own army (Russia's 14th Army in Transnistria), `troops`, thousands, stand there as a
   * garrison of the rising's; `source` gives the number, or the war. A claim alone (claimedBy) is not this: Pakistan
   * claimed Kashmir and sent no army into the insurgency of 1989.
   */
  patron?: MovementPatron;
}

/** A rising's patron on a date (MovementDate.patron). */
export interface MovementPatron {
  by: string;
  troops?: number;
  /** Its units stand on the land in numbers no source gives: an interest of its own there, with no garrison counted. */
  stands?: boolean;
  name?: Localized;
  source: string;
}

export const NATIONAL_SEEDS: readonly MovementSeed[] = [
  {
    // Scottish devolution from 1999 (74% for a parliament in the 1997 referendum); the 2014 referendum, agreed in the
    // Edinburgh Agreement of 2012, gave 44.7% yes; polls of 2020–22 near half (Ipsos, YouGov).
    // Before: the SNP's 30% of October 1974; the devolution referendum of 1 March 1979 (51.6% yes, short of the 40% of the
    // electorate it needed); the Scottish Constitutional Convention of 1989.
    id: "scotland",
    tag: "scotland",
    called: /(?<!\p{L})(?:scots?(?!\p{L})|scottish|шотланд)/u,
    name: { ru: "Шотландия", uk: "Шотландія", en: "Scotland" },
    regions: ["gb-highlands-and-islands", "gb-highlands-and-islands-fort-william", "gb-north-eastern", "gb-eastern", "gb-eastern-dundee", "gb-south-western", "gb-south-western-dumfries"],
    dates: { "1973": { identity: 0.15, stage: "demands" }, "1979": { identity: 0.2, stage: "demands" }, "1991": { identity: 0.3, stage: "demands" }, "1999": { identity: 0.35, stage: "autonomy" }, "2014": { identity: 0.45, stage: "referendum", referendum: { day: "2014-09-18", agreed: true } }, "2022": { identity: 0.47, stage: "autonomy" } },
  },
  {
    // Catalonia's Statute of Autonomy of 1979; parties for independence 11–14% of the vote until 2010, 47–48% in 2015 and
    // 2017; the unilateral referendum of 1 October 2017 (90% yes on 43% turnout); CEO polls 2014–22, 40–49% for.
    // Before: the Mancomunitat of April 1914; the Statute of 1932, abolished by Franco in April 1938, Barcelona taken in
    // January 1939; the Assemblea de Catalunya of 1971 for the Statute's return.
    id: "catalonia",
    tag: "catalonia",
    called: /(?<!\p{L})(?:catalan|каталон|каталан)/u,
    name: { ru: "Каталония", uk: "Каталонія", en: "Catalonia" },
    regions: ["es-barcelona", "es-girona", "es-lleida", "es-tarragona"],
    inseparable: "Constitution of Spain (1978), article 2: \"the indissoluble unity of the Spanish Nation\"",
    dates: {
      "1914": { identity: 0.1, stage: "autonomy" },
      "1933": { identity: 0.25, stage: "autonomy" },
      "1939": { identity: 0.2, outrage: 60 },
      "1964": { identity: 0.15 },
      "1973": { identity: 0.2, stage: "demands" },
      "1979": { identity: 0.2, stage: "autonomy" },
      "1991": { identity: 0.22, stage: "autonomy" },
      "1999": { identity: 0.25, stage: "autonomy" },
      "2014": { identity: 0.45, stage: "autonomy" },
      "2022": { identity: 0.42, stage: "autonomy" },
    },
  },
  {
    // The Basque Country: ETA's armed campaign 1968–2011 (some 850 dead), autonomy from 1979; Euskobarometro polls 25–35%
    // for independence in the 1990s–2000s, near 20% after ETA's end.
    // Before: the Statute's referendum of November 1933 (84% yes), autonomy of October 1936 ended by Bilbao's fall in June
    // 1937; the strikes of 1947 and 1951 under Franco.
    id: "basque-country",
    tag: "basque-country",
    called: /(?<!\p{L})(?:basques?(?!\p{L})|баск(?:и|ів|ов|ам|ами|ах)?(?!\p{L})|баскс)/u,
    name: { ru: "Страна Басков", uk: "Країна Басків", en: "Basque Country" },
    regions: ["es-araba-alava", "es-biscay", "es-gipuzkoa"],
    inseparable: "Constitution of Spain (1978), article 2: \"the indissoluble unity of the Spanish Nation\"",
    dates: {
      "1933": { identity: 0.3, stage: "demands" },
      "1939": { identity: 0.3, outrage: 60 },
      "1950": { identity: 0.25, outrage: 30 },
      "1957": { identity: 0.25 },
      "1964": { identity: 0.3, stage: "demands" },
      // ETA's bombs and the Burgos trial of 1970 – a campaign, not land held: force lately used, not an insurgency.
      "1973": { identity: 0.35, stage: "demands", outrage: 40 },
      "1979": { identity: 0.35, stage: "autonomy" },
      "1991": { identity: 0.32, stage: "autonomy" },
      "1999": { identity: 0.3, stage: "autonomy" },
      "2014": { identity: 0.22, stage: "autonomy" },
      "2022": { identity: 0.2, stage: "autonomy" },
    },
  },
  {
    // Quebec: the Quiet Revolution of the 1960s, the FLQ's crisis of October 1970, the Parti Québécois in power from 1976;
    // referendums of 1980 (40.4% yes) and 1995 (49.4%); Léger polls 2014–22, 30–36% for.
    id: "quebec",
    tag: "quebec",
    called: /(?<!\p{L})(?:qu[eé]b[eé]c|франкоканад|french[ -]canad)/u,
    name: { ru: "Квебек", uk: "Квебек", en: "Quebec" },
    regions: [
      "ca-quebec",
      "ca-quebec-canadian-shield-quebec",
      "ca-quebec-canadian-shield-quebec-north",
      "ca-quebec-canadian-shield-quebec-north-2",
      "ca-quebec-canadian-shield-quebec-north-3",
      "ca-quebec-chicoutimi",
      "ca-quebec-eastmain",
      "ca-quebec-gaspe",
      "ca-quebec-inukjuak",
      "ca-quebec-kangirsuk",
      "ca-quebec-kuujjuaq",
      "ca-quebec-kuujjuarapik",
      "ca-quebec-laurentides",
      "ca-quebec-matagami",
      "ca-quebec-mistissini",
      "ca-quebec-natashquan",
      "ca-quebec-pembroke",
      "ca-quebec-quebec-city",
      "ca-quebec-rimouski",
      "ca-quebec-rouyn-noranda",
      "ca-quebec-saint-augustin",
      "ca-quebec-salluit",
      "ca-quebec-schefferville",
      "ca-quebec-sept-iles",
    ],
    dates: {
      "1964": { identity: 0.25 },
      "1973": { identity: 0.32, stage: "demands" },
      "1979": { identity: 0.4, stage: "demands" },
      "1991": { identity: 0.45, stage: "demands" },
      "1999": { identity: 0.42, stage: "demands" },
      "2014": { identity: 0.33, stage: "demands" },
      "2022": { identity: 0.32, stage: "demands" },
    },
  },
  {
    // Chechnya: Dudayev's declaration of November 1991, the wars of 1994–96 and 1999–2009, Ichkeria independent in all but
    // name 1996–99 (the 1999 date's own "chechnya" holds it); under Kadyrov from 2007 no open movement (Memorial, HRW).
    id: "chechnya",
    tag: "chechnya",
    called: /(?<!\p{L})(?:chechen|ichker|чечен|ичкер|ічкер)/u,
    name: { ru: "Чечня (Ичкерия)", uk: "Чечня (Ічкерія)", en: "Chechnya (Ichkeria)" },
    regions: ["ru-chechen-republic", "ru-chechen-republic-pontic-caspian-steppe-chechen-republic"],
    inseparable: "Constitution of Russia (1993), articles 4 and 65: the integrity and inviolability of its territory, the Chechen Republic among its subjects",
    dates: { "1991": { identity: 0.75, stage: "demands" }, "1999": { identity: 0.7, stage: "declared", outrage: 50 }, "2014": { identity: 0.25 }, "2022": { identity: 0.25 } },
  },
  {
    // Abkhazia: the war of 1992–93 drove Georgia out; independent in all but name after (the 1999 date's own "abkhazia").
    id: "abkhazia",
    tag: "abkhazia",
    called: /(?<!\p{L})(?:abkhaz|абхаз)/u,
    name: { ru: "Абхазия", uk: "Абхазія", en: "Abkhazia" },
    regions: ["ge-abkhazia"],
    inseparable: "Constitution of Georgia (1995), article 1: \"an independent, unified and indivisible state\"",
    // The referendum of 3 October 1999 on its constitution and the act of independence of the 12th, held without the
    // Georgians the war drove out (Caspersen 2012); the 2014 and 2022 dates' own "abkhazia" holds it.
    dates: {
      "1991": {
        identity: 0.6,
        stage: "demands",
        // Russia borders it: its own army reaches the land. Its units at Gudauta stood on it, their number unsourced.
        patron: {
          by: "russia",
          stands: true,
          source:
            "The 643rd anti-aircraft missile regiment and a supply unit at Gudauta armed the Abkhaz (https://en.wikipedia.org/wiki/Battle_of_Gagra, https://en.wikipedia.org/wiki/Gudauta); Russian units and the Russian air force fought beside them in 1992–93, to the fall of Sukhumi on 27 September 1993 (https://en.wikipedia.org/wiki/War_in_Abkhazia_(1992%E2%80%931993))",
        },
      },
      "1999": { identity: 0.8, stage: "declared", of: "georgia" },
      "2014": { identity: 0.85, stage: "declared", of: "georgia" },
      "2022": { identity: 0.85, stage: "declared", of: "georgia" },
    },
  },
  {
    // South Ossetia: the South Ossetian Soviet Democratic Republic proclaimed on 20 September 1990, Georgia's abolition of
    // its autonomy on 11 December 1990, the war from Georgia's entry into Tskhinvali on 5 January 1991 to the Sochi
    // agreement of 24 June 1992 (https://en.wikipedia.org/wiki/South_Ossetia_war_(1991%E2%80%931992)). On the 1991 date its
    // state is still the Union: it demands its republic, and its war with Georgia is history's step once Georgia holds
    // its land (MOVEMENT_HISTORY). The later dates' unrecognised state is scenarios/unrecognised.ts; its readiness and
    // the outrage of the war already fought are estimates.
    id: "south-ossetia",
    tag: "south-ossetia",
    called: /(?<!\p{L})(?:osset|осет[иі])/u,
    name: { ru: "Южная Осетия", uk: "Південна Осетія", en: "South Ossetia" },
    regions: ["ge-shida-kartli-p2"],
    dates: {
      "1991": {
        identity: 0.75,
        stage: "demands",
        outrage: 50,
        // Russia borders it: its own army reaches the land. Its units stood in Tskhinvali, their number unsourced.
        patron: {
          by: "russia",
          stands: true,
          source:
            "Russian troops stood in Tskhinvali from the start of the conflict, former Soviet units under Russian command helping the Ossetians (https://en.wikipedia.org/wiki/Georgian%E2%80%93Ossetian_conflict); the Sochi agreement of 24 June 1992 names Russia's 37th engineering and 292nd helicopter regiments there (https://www.peaceagreements.org/view/1699)",
        },
      },
    },
  },
  {
    // Transnistria: the Pridnestrovian Moldavian Republic of 2 September 1990, the war of 1992, the ceasefire of 21 July
    // 1992; the referendum of 17 September 2006, 97% for independence and union with Russia, unrecognised (Caspersen
    // 2012). The 1999, 2014 and 2022 dates' own state. On the 1991 date it wanted the Union kept and Moldova left, a
    // Soviet republic of its own on the left bank: it demands that, and leaves the Moldova that leaves the Union – the
    // local referendums of 1989–90 and the vote of 1 December 1991, 97.7% for its independence on a 78% turnout
    // (https://en.wikipedia.org/wiki/1991_Transnistrian_independence_referendum); its readiness an estimate from them.
    // Without it the 1991 date never had the war of 1992: Tiraspol was Moldova's in every run (stats M1, 29 Nov 2026).
    id: "transnistria",
    tag: "transnistria",
    called: /(?<!\p{L})(?:transnistri|приднестров|придністров)/u,
    name: { ru: "Приднестровье", uk: "Придністров'я", en: "Transnistria" },
    regions: ["md-tiraspol"],
    dates: {
      "1991": {
        identity: 0.7,
        stage: "demands",
        patron: {
          by: "russia",
          troops: 14,
          name: { en: "14th Army", ru: "14-я армия", uk: "14-та армія" },
          source:
            "The 14th Guards Army in Moldova, about 14,000 professional soldiers, Russia's from April 1992; it fought at Bender in June 1992 and held the left bank to the ceasefire of 21 July 1992 (https://en.wikipedia.org/wiki/Transnistria_War, read 30 November 2026)",
        },
      },
      "1999": { identity: 0.75, stage: "declared" },
      "2014": { identity: 0.75, stage: "declared" },
      "2022": { identity: 0.7, stage: "declared" },
    },
  },
  {
    // Artsakh: the Nagorno-Karabakh Republic of 2 September 1991, the referendum of 10 December 1991 (99.9% yes, the
    // Azerbaijanis boycotting it), the war to the ceasefire of 12 May 1994. On the 2022 date the map has no unit for what
    // the war of 2020 left it (scenarios/unrecognised.ts), so no movement. On the 1991 date it demands to join Armenia, as
    // the regional council asked on 20 February 1988; Armenia claims it (its Supreme Soviet's act of unification, 1
    // December 1989). Its readiness then is less than after the war: Armenians were 77% of the autonomous region in 1989
    // (the Soviet census), none of Kalbajar and Lachin. Operation Ring, the Soviet and Azerbaijani troops' deportation of
    // Armenian villages of April–August 1991, is the force lately used against it; its weight an estimate. The 1991
    // date's war between Armenia and Azerbaijan alone held none of its land, both republics without land until they
    // leave the Union, and Azerbaijan kept all of it in every run (stats M1, 29 Nov 2026).
    id: "artsakh",
    tag: "artsakh",
    called: /(?<!\p{L})(?:artsakh|karabakh|арцах|карабах|карабась)/u,
    name: { ru: "Арцах (Нагорный Карабах)", uk: "Арцах (Нагірний Карабах)", en: "Artsakh (Nagorno-Karabakh)" },
    regions: ["az-yukhari-garabakh-economic-region", "az-yukhari-garabakh-economic-region-p2", "az-kalbajar-lachin-economic-region"],
    claimedBy: "armenia",
    dates: {
      "1991": {
        identity: 0.65,
        stage: "demands",
        outrage: 40,
        // Armenia borders it: its own army reaches the land.
        patron: { by: "armenia", source: "Armenia's forces fought in Karabakh and took Lachin and Kalbajar, the land between it and Armenia, to the ceasefire of 12 May 1994 (https://en.wikipedia.org/wiki/First_Nagorno-Karabakh_War)" },
      },
      "1999": { identity: 0.9, stage: "declared" },
      "2014": { identity: 0.9, stage: "declared" },
    },
  },
  {
    // Somaliland: the declaration at Burao on 18 May 1991, the constitutional referendum of 31 May 2001 (97% yes);
    // Sool and eastern Sanaag, Dhulbahante and Warsangeli land, did not follow (Bradbury, Becoming Somaliland, 2008).
    id: "somaliland",
    tag: "somaliland",
    name: { ru: "Сомалиленд", uk: "Сомаліленд", en: "Somaliland" },
    regions: ["sol-somaliland", "sol-somaliland-borama", "sol-somaliland-berbera", "sol-somaliland-burao", "sol-somaliland-erigavo", "sol-somaliland-las-anod"],
    dates: {
      "1991": { identity: 0.7, stage: "declared" },
      "1999": { identity: 0.75, stage: "declared" },
      "2014": { identity: 0.75, stage: "declared" },
      "2022": { identity: 0.75, stage: "declared" },
    },
  },
  {
    // Iraqi Kurdistan: the wars of 1961–70 and 1974–75, the Anfal of 1986–89, self-rule from the 1991 uprising under the
    // no-fly zone, the Kurdistan Region in the constitution of 2005; the referendum of 25 September 2017, 92.7% yes.
    // Before: Sheikh Ahmed Barzani's revolt of 1931–32, put down with the Royal Air Force.
    id: "kurdistan-iraq",
    tag: "kurdistan",
    called: /(?<!\p{L})(?:kurd|курд(?!ю))/u,
    name: { ru: "Курдистан", uk: "Курдистан", en: "Kurdistan" },
    regions: ["iq-duhok", "iq-erbil", "iq-sulaymaniyah"],
    inseparable: "Constitution of Iraq (2005), article 1: \"a single federal, independent and fully sovereign state\"",
    dates: {
      "1933": { identity: 0.45, stage: "demands", outrage: 40 },
      "1939": { identity: 0.45, stage: "demands" },
      "1950": { identity: 0.5 },
      "1957": { identity: 0.55 },
      // The First Iraqi–Kurdish War, 1961–70, under the ceasefire of February 1964.
      "1964": { identity: 0.6, stage: "demands", outrage: 50 },
      "1973": { identity: 0.6, stage: "autonomy" },
      "1979": { identity: 0.65, stage: "demands" },
      // The Peshmerga of the KDP and the PUK at their offensive on Erbil and Sulaymaniyah in July 1991: some 20,000
      // (Wikipedia, Battle of Sulaymaniyah (1991)).
      "1991": { identity: 0.8, stage: "insurgency", fighters: 20 },
      "1999": { identity: 0.8, stage: "autonomy" },
      "2014": { identity: 0.85, stage: "autonomy" },
      "2022": { identity: 0.85, stage: "autonomy" },
    },
  },
  {
    // Tamil Eelam: the Vaddukoddai resolution of 1976, the war of 1983–2009 (the LTTE held much of the north and east),
    // its defeat in May 2009; the north and east as the LTTE claimed them.
    // Before: the Sinhala Only Act of 1956 and the riots at Gal Oya, the pact of July 1957 abandoned in 1958, the satyagraha
    // of 1961 broken by the army.
    id: "tamil-eelam",
    tag: "tamil-eelam",
    called: /(?<!\p{L})(?:tamil|тамил|таміл)/u,
    name: { ru: "Тамил-Илам", uk: "Таміл-Іллам", en: "Tamil Eelam" },
    regions: ["lk-jaffna", "lk-kilinochchi", "lk-mullaitivu", "lk-mannar", "lk-vavuniya", "lk-trincomalee", "lk-batticaloa", "lk-ampara"],
    inseparable: "Constitution of Sri Lanka (1978), article 2: \"a Unitary State\"; the Sixth Amendment (1983) bars working for a separate state",
    dates: {
      "1957": { identity: 0.2, stage: "demands", outrage: 30 },
      "1964": { identity: 0.25, stage: "demands", outrage: 30 },
      "1973": { identity: 0.4, stage: "demands" },
      "1979": { identity: 0.5, stage: "demands" },
      // The LTTE: about 10,000 armed combatants, 3,000–6,000 of them a trained cadre (CIA World Factbook, 1996–99 editions);
      // 5,000 active in 1985 (SAGE Encyclopedia of Terrorism).
      "1991": { identity: 0.65, stage: "insurgency", fighters: 10 },
      "1999": { identity: 0.65, stage: "insurgency", fighters: 10 },
      "2014": { identity: 0.3 },
      "2022": { identity: 0.3 },
    },
  },
  {
    // Biafra: Nigeria's Eastern Region, which declared itself Biafra on 30 May 1967; the war of 1967–70.
    // After: IPOB from 2012, the protesters killed in 2016–17 (Amnesty International), the crackdown of 2021 and Nnamdi
    // Kanu's arrest.
    id: "biafra",
    tag: "biafra",
    called: /(?<!\p{L})(?:(?:igbos?|ibos?|игбо|ігбо)(?!\p{L}))/u,
    name: { ru: "Биафра", uk: "Біафра", en: "Biafra" },
    regions: [
      "ng-anambra-state",
      "ng-enugu-state",
      "ng-ebonyi-state",
      "ng-imo-state",
      "ng-abia-state",
      "ng-rivers-state",
      "ng-rivers-state-elele",
      "ng-bayelsa-state",
      "ng-cross-river-state",
      "ng-cross-river-state-ikom",
      "ng-akwa-ibom-state",
    ],
    dates: { "1964": { identity: 0.5 }, "1973": { identity: 0.2 }, "2014": { identity: 0.2 }, "2022": { identity: 0.25, stage: "demands", outrage: 40 } },
  },
  {
    // Kosovo: its autonomy ended in 1989, the unofficial referendum of September 1991 (99% yes), the war of 1998–99;
    // independence declared on 17 February 2008.
    // Before: the autonomous region of 1946 under Ranković's police (the arms searches of 1955–56) until his fall in 1966,
    // the demonstrations of 1968 for a republic, the amendments of 1968–71.
    id: "kosovo",
    tag: "kosovo",
    called: /(?<!\p{L})(?:albanians?(?!\p{L})|албанц)/u,
    name: { ru: "Косово", uk: "Косово", en: "Kosovo" },
    regions: ["xk-akovica", "xk-gnjilane", "xk-kosovska-mitrovica", "xk-pec", "xk-pristina", "xk-prizren", "xk-urosevac"],
    dates: { "1957": { identity: 0.3, stage: "autonomy", outrage: 30 }, "1964": { identity: 0.35, stage: "autonomy", outrage: 30 }, "1973": { identity: 0.4, stage: "autonomy" }, "1979": { identity: 0.6, stage: "autonomy" }, "1991": { identity: 0.85, stage: "demands" }, "1999": { identity: 0.9, stage: "insurgency" } },
  },
  {
    // The Kashmir valley: the militancy from 1989 (some 40,000 dead by 2010, SATP) held no land – force used, not an
    // insurgency of land; autonomy under Article 370 until its repeal in August 2019.
    // Before: Sheikh Abdullah's arrest of 1953, the Hazratbal unrest of 1963–64, the accord of 1975 that brought him back.
    id: "kashmir",
    tag: "kashmir",
    name: { ru: "Кашмир", uk: "Кашмір", en: "Kashmir" },
    regions: ["in-jammu-and-kashmir", "in-jammu-and-kashmir-baramulla", "in-jammu-and-kashmir-dooru-verinag"],
    inseparable: "Constitution of Jammu and Kashmir (1957), section 3: \"an integral part of the Union of India\"",
    claimedBy: "pakistan",
    dates: {
      "1957": { identity: 0.4, stage: "autonomy", outrage: 30 },
      "1964": { identity: 0.4, stage: "autonomy", outrage: 20 },
      "1973": { identity: 0.3, stage: "autonomy" },
      "1979": { identity: 0.3, stage: "autonomy" },
      "1991": { identity: 0.6, stage: "autonomy", outrage: 60 },
      "1999": { identity: 0.55, stage: "autonomy", outrage: 50 },
      "2014": { identity: 0.45, stage: "autonomy", outrage: 20 },
      "2022": { identity: 0.4, stage: "demands", outrage: 40 },
    },
  },
  {
    // The Grand Duchy of Finland: its own Diet, Senate and currency under the Tsar from 1809; the Russification of 1899–1905
    // and from 1908; the Jäger volunteers trained in Germany from 1915; independence declared on 6 December 1917.
    id: "finland",
    tag: "finland",
    called: /(?<!\p{L})(?:finn(?:s|ish)?(?!\p{L})|финн|финск|фінськ|фін(?:и|ам|ами|ів|ах)?(?!\p{L}))/u,
    name: { ru: "Финляндия", uk: "Фінляндія", en: "Finland" },
    regions: ["fi-lapland", "fi-south-karelia", "fi-north-karelia", "fi-kainuu", "fi-northern-ostrobothnia", "fi-kymenlaakso", "fi-northern-savonia", "fi-central-finland", "fi-central-ostrobothnia", "fi-southern-savonia", "fi-uusimaa", "fi-paijanne-tavastia", "fi-finland-proper", "fi-tavastia-proper", "fi-satakunta", "fi-pirkanmaa", "fi-ostrobothnia", "fi-southern-ostrobothnia"],
    dates: { "1914": { identity: 0.4, stage: "autonomy" } },
  },
  {
    // Croatia in the Kingdom of Yugoslavia: King Alexander's dictatorship of 1929, the Peasant Party's Zagreb Points of
    // November 1932 and Maček's arrest of January 1933, the Ustaše's Velebit raid of 1932; the Banovina of Croatia, self-rule
    // under the Cvetković–Maček agreement of 26 August 1939. From 1991 a republic of the union (engine/republics.ts).
    id: "croatia",
    tag: "croatia",
    called: /(?<!\p{L})(?:croat|хорват)/u,
    name: { ru: "Хорватия", uk: "Хорватія", en: "Croatia" },
    regions: ["hr-osijek-baranja", "hr-koprivnica-krizevci", "hr-me-imurje", "hr-virovitica-podravina", "hr-vukovar-syrmia", "hr-varazdin", "hr-pozega-slavonia", "hr-bjelovar-bilogora", "hr-zagreb", "hr-brod-posavina", "hr-istria", "hr-primorje-gorski", "hr-dubrovnik-neretva", "hr-split-dalmatia", "hr-sisak-moslavina", "hr-karlovac", "hr-zadar", "hr-lika-senj", "hr-sibenik-knin", "hr-krapina-zagorje", "hr-zagreb-2"],
    dates: { "1933": { identity: 0.45, stage: "demands", outrage: 30 }, "1939": { identity: 0.4, stage: "autonomy" } },
  },
  {
    // Slovakia: Hlinka's Slovak People's Party for autonomy (about 30% of Slovakia's vote in 1925 and 1935), autonomy of
    // 6 October 1938 and a German-sponsored state from 14 March 1939; a republic of the Czechoslovak federation from 1969; its
    // parties' agreement on the split, Czechoslovakia dissolved on 1 January 1993 without a referendum (polls of 1991–92,
    // about a third of Slovaks for independence).
    id: "slovakia",
    tag: "slovakia",
    called: /(?<!\p{L})(?:slovak|словак|словац|словач)/u,
    name: { ru: "Словакия", uk: "Словаччина", en: "Slovakia" },
    regions: ["sk-kosice", "sk-presov", "sk-zilina", "sk-trencin", "sk-trnava", "sk-bratislava", "sk-nitra", "sk-banska-bystrica"],
    dates: {
      "1933": { identity: 0.3, stage: "demands" },
      "1973": { identity: 0.15, stage: "autonomy" },
      "1979": { identity: 0.15, stage: "autonomy" },
      "1991": { identity: 0.35, stage: "autonomy" },
    },
  },
  {
    // Tibet: the Seventeen Point Agreement of May 1951 (the Dalai Lama's government kept in Lhasa), the Kham revolt of 1956
    // and the Lhasa uprising of March 1959, the Dalai Lama in exile; the Cultural Revolution; the protests of 1987–89 and
    // martial law; the unrest of March 2008 and some 150 self-immolations from 2009 (ICT, Human Rights Watch).
    id: "tibet",
    tag: "tibet",
    name: { ru: "Тибет", uk: "Тибет", en: "Tibet" },
    regions: ["cn-tibet"],
    inseparable: "Constitution of the People's Republic of China (1982), preamble: \"a unitary multi-national State\"",
    dates: {
      "1957": { identity: 0.6, stage: "autonomy", outrage: 30 },
      "1964": { identity: 0.6, stage: "demands", outrage: 80 },
      "1973": { identity: 0.55, stage: "demands", outrage: 60 },
      "1979": { identity: 0.55, stage: "demands", outrage: 30 },
      "1991": { identity: 0.55, stage: "demands", outrage: 50 },
      "1999": { identity: 0.5, stage: "demands", outrage: 30 },
      "2014": { identity: 0.5, stage: "demands", outrage: 50 },
      "2022": { identity: 0.45, stage: "demands", outrage: 40 },
    },
  },
  {
    // Aceh: the Free Aceh Movement's declaration of 4 December 1976, the military operations zone of 1989–98, the rally for
    // a referendum of November 1999; the Helsinki agreement of 15 August 2005 and self-rule since.
    id: "aceh",
    tag: "aceh",
    name: { ru: "Ачех", uk: "Ачех", en: "Aceh" },
    regions: ["id-aceh"],
    inseparable: "Constitution of Indonesia (1945), article 1: \"a unitary state in the form of a republic\"",
    dates: {
      "1979": { identity: 0.35, stage: "demands", outrage: 40 },
      "1991": { identity: 0.45, stage: "demands", outrage: 60 },
      "1999": { identity: 0.6, stage: "demands", outrage: 60 },
      "2014": { identity: 0.25, stage: "autonomy" },
      "2022": { identity: 0.2, stage: "autonomy" },
    },
  },
  {
    // Balochistan: the insurgency of 1973–77 after its government's dismissal (some 55,000 fighters against 80,000 troops)
    // fought from the mountains, not for the province's towns – force used, not land held; the rising from 2004, Akbar
    // Bugti's death in 2006, the Balochistan Liberation Army's attacks since.
    id: "balochistan",
    tag: "balochistan",
    called: /(?<!\p{L})(?:baloch|baluch|белудж)/u,
    name: { ru: "Белуджистан", uk: "Белуджистан", en: "Balochistan" },
    regions: ["pk-balochistan"],
    dates: {
      "1973": { identity: 0.35, stage: "demands", outrage: 60 },
      "1979": { identity: 0.3, stage: "demands", outrage: 40 },
      "1991": { identity: 0.25 },
      "1999": { identity: 0.25 },
      "2014": { identity: 0.35, stage: "demands", outrage: 50 },
      "2022": { identity: 0.35, stage: "demands", outrage: 50 },
    },
  },
  {
    // Bougainville: the Bougainville Revolutionary Army's war from 1988, its declaration of 17 May 1990, the island held
    // under blockade; the ceasefire of 1998, the peace agreement of 2001 and self-rule from 2005; the referendum of
    // November–December 2019, 97.7% for independence, not yet ratified by Papua New Guinea's parliament.
    id: "bougainville",
    tag: "bougainville",
    name: { ru: "Бугенвиль", uk: "Бугенвіль", en: "Bougainville" },
    regions: ["pg-of-bougainville"],
    dates: {
      // The Bougainville Revolutionary Army: about 2,000 (Wikipedia, Bougainville conflict), holding the island but Buka
      // from the end of 1990.
      "1991": { identity: 0.75, stage: "insurgency", fighters: 2 },
      "1999": { identity: 0.75, stage: "demands" },
      "2014": { identity: 0.85, stage: "autonomy" },
      "2022": { identity: 0.9, stage: "autonomy" },
    },
  },
  {
    // Bangsamoro: the Moro National Liberation Front's war from 1972, which held much of the countryside until the Tripoli
    // Agreement of 1976; the Autonomous Region in Muslim Mindanao from 1990; the MILF's war, the agreement of March 2014 and
    // the Bangsamoro region of 2019.
    id: "bangsamoro",
    tag: "bangsamoro",
    called: /(?<!\p{L})(?:moros?(?!\p{L})|моро(?!\p{L})|mindanao|минданао|мінданао)/u,
    name: { ru: "Бангсаморо", uk: "Бангсаморо", en: "Bangsamoro" },
    regions: ["ph-autonomous-region-in-muslim-mindanao-armm"],
    dates: {
      // The Bangsa Moro Army fielded some 30,000 at the war's height in 1973–75 (GlobalSecurity; Britannica).
      "1973": { identity: 0.45, stage: "insurgency", fighters: 30 },
      "1979": { identity: 0.4, stage: "demands", outrage: 50 },
      "1991": { identity: 0.35, stage: "autonomy" },
      "1999": { identity: 0.4, stage: "autonomy", outrage: 30 },
      "2014": { identity: 0.35, stage: "autonomy" },
      "2022": { identity: 0.3, stage: "autonomy" },
    },
  },
  {
    // Turkey's Kurds: the PKK's war from August 1984 (some 40,000 dead) fought from the mountains – force used, not land
    // held; Öcalan's capture in February 1999 and the ceasefire after; the peace process of 2013–15 and the fighting in the
    // towns of 2015–16; KONDA polls, under a fifth for a state of their own.
    id: "kurdistan-turkey",
    tag: "north-kurdistan",
    called: /(?<!\p{L})(?:kurd|курд(?!ю))/u,
    name: { ru: "Северный Курдистан", uk: "Північний Курдистан", en: "Northern Kurdistan" },
    regions: ["tr-diyarbak-r", "tr-mardin", "tr-batman", "tr-siirt", "tr-s-rnak", "tr-hakkari", "tr-van", "tr-bitlis", "tr-mus", "tr-bingol", "tr-tunceli", "tr-agr"],
    inseparable: "Constitution of Turkey (1982), article 3: the state \"is an indivisible entity\" with its territory and nation",
    dates: {
      "1991": { identity: 0.3, stage: "demands", outrage: 60 },
      "1999": { identity: 0.3, stage: "demands", outrage: 60 },
      "2014": { identity: 0.25, stage: "demands" },
      "2022": { identity: 0.25, stage: "demands", outrage: 50 },
    },
  },
  {
    // Tatarstan: its declaration of sovereignty of 30 August 1990, the referendum of 21 March 1992 (61.4% for a sovereign
    // state), the treaty with Russia of February 1994; its powers taken back by 2017.
    id: "tatarstan",
    tag: "tatarstan",
    called: /(?<!\p{L})(?:tatar|татар)/u,
    name: { ru: "Татарстан", uk: "Татарстан", en: "Tatarstan" },
    regions: ["ru-republic-of-tatarstan"],
    inseparable: "Constitution of Russia (1993), articles 4 and 65: the integrity and inviolability of its territory, the Republic of Tatarstan among its subjects",
    dates: {
      "1991": { identity: 0.4, stage: "demands" },
      "1999": { identity: 0.3, stage: "autonomy" },
      "2014": { identity: 0.15, stage: "autonomy" },
      "2022": { identity: 0.12 },
    },
  },
];

/**
 * A step history took, held to its day in the historical mode where the movement's state is not the player's, as history's
 * wars are (engine/intentions.ts heldToDay); in the player's state it only pushes, and the dice and the player decide; the
 * free mode has none (engine/movements.ts). Held only while the movement is in one of the states history had it in.
 */
export interface MovementMilestone {
  day: string;
  /** The movement's own step (its demands, a vote held, a rising, a declaration) or its state's answer. */
  what: "demands" | "voted" | "insurgency" | "declared" | "autonomy" | "refuse" | "force" | "release" | "ceasefire";
  /** The states it was in that day. */
  of: string[];
  /** A vote's yes, % of the votes cast, and whether its state agreed to the vote ("voted"). */
  yes?: number;
  agreed?: boolean;
  /** The day a release takes effect ("release"). */
  due?: string;
  /** A ceasefire's terms ("ceasefire"), as the war's truce shows them (engine/foreign.ts historyTruces). */
  terms?: Localized;
  /** Where the record is. */
  source: string;
}

/** The Karabakh ceasefire of 12 May 1994: the rising's war's (MOVEMENT_HISTORY) and Armenia's with Azerbaijan (scenarios/1991.ts). */
export const KARABAKH_CEASEFIRE: Localized = {
  en: "The Bishkek Protocol of 5 May 1994: a ceasefire from 12 May on the line held, the status of Karabakh left to talks",
  ru: "Бишкекский протокол от 5 мая 1994 года: прекращение огня с 12 мая по занятой линии, статус Карабаха оставлен переговорам",
  uk: "Бішкекський протокол від 5 травня 1994 року: припинення вогню з 12 травня по зайнятій лінії, статус Карабаху залишено переговорам",
};

/** History's steps by movement, each with its source. */
export const MOVEMENT_HISTORY: Readonly<Record<string, readonly MovementMilestone[]>> = {
  finland: [
    { day: "1917-12-06", what: "declared", of: ["russia"], source: "The Senate's declaration of independence, adopted by the Diet on 6 December 1917" },
    { day: "1917-12-31", what: "release", of: ["russia"], due: "1918-01-04", source: "Recognised by the Council of People's Commissars on 31 December 1917, confirmed by the Central Executive Committee on 4 January 1918" },
  ],
  croatia: [{ day: "1939-08-26", what: "autonomy", of: ["yugoslavia"], source: "The Cvetković–Maček agreement and the decree on the Banovina of Croatia, 26 August 1939" }],
  slovakia: [
    { day: "1938-10-06", what: "autonomy", of: ["czechoslovakia"], source: "The Žilina agreement of the Slovak parties, 6 October 1938; the constitutional law of 22 November 1938" },
    { day: "1992-11-25", what: "release", of: ["czechoslovakia"], due: "1993-01-01", source: "The Federal Assembly's act on the dissolution of Czechoslovakia, 25 November 1992, in force on 1 January 1993" },
  ],
  "basque-country": [{ day: "1979-10-25", what: "autonomy", of: ["spain"], source: "The referendum on the Statute of Gernika, 25 October 1979: 90.3% yes" }],
  catalonia: [
    { day: "1979-10-25", what: "autonomy", of: ["spain"], source: "The referendum on the Statute of Sau, 25 October 1979: 88.1% yes" },
    { day: "2017-10-01", what: "voted", of: ["spain"], yes: 90.2, agreed: false, source: "The referendum of 1 October 2017, suspended by the Constitutional Court: 90.2% yes on 43% turnout (Generalitat)" },
    { day: "2017-10-27", what: "force", of: ["spain"], source: "Direct rule under Article 155 of the Constitution, approved by the Senate on 27 October 2017; the leaders tried or abroad" },
  ],
  quebec: [
    { day: "1980-05-20", what: "voted", of: ["canada"], yes: 40.4, agreed: true, source: "The referendum on sovereignty-association, 20 May 1980: 40.4% yes (Directeur général des élections du Québec)" },
    { day: "1995-10-30", what: "voted", of: ["canada"], yes: 49.4, agreed: true, source: "The referendum on sovereignty, 30 October 1995: 49.4% yes (Directeur général des élections du Québec)" },
  ],
  scotland: [
    { day: "1997-09-11", what: "autonomy", of: ["uk"], source: "The devolution referendum of 11 September 1997: 74.3% for a Scottish Parliament" },
    { day: "2014-09-18", what: "voted", of: ["uk"], yes: 44.7, agreed: true, source: "The independence referendum of 18 September 2014: 44.7% yes (Electoral Commission)" },
  ],
  "kurdistan-iraq": [
    { day: "1970-03-11", what: "autonomy", of: ["iraq"], source: "The March Manifesto of 11 March 1970, autonomy within four years" },
    { day: "1974-03-11", what: "insurgency", of: ["iraq"], source: "The autonomy law imposed on 11 March 1974 and the Second Iraqi–Kurdish War that followed" },
    { day: "2017-09-25", what: "voted", of: ["iraq"], yes: 92.7, agreed: false, source: "The independence referendum of 25 September 2017, ruled unconstitutional by Iraq's Federal Supreme Court: 92.7% yes (IHERC)" },
    { day: "2017-10-16", what: "force", of: ["iraq"], source: "Iraq's army takes Kirkuk and the disputed areas, 16 October 2017" },
  ],
  biafra: [{ day: "1967-05-30", what: "insurgency", of: ["nigeria"], source: "Ojukwu's declaration of the Republic of Biafra, 30 May 1967; the war from 6 July 1967" }],
  "tamil-eelam": [{ day: "1983-07-23", what: "insurgency", of: ["sri-lanka", "ceylon"], source: "The LTTE's ambush at Thirunelveli and the Black July pogrom, 23–29 July 1983" }],
  kosovo: [
    { day: "1981-04-02", what: "force", of: ["yugoslavia"], source: "The state of emergency against the demonstrations of March–April 1981" },
    { day: "1991-09-30", what: "voted", of: ["yugoslavia", "serbia"], yes: 99.9, agreed: false, source: "The referendum of 26–30 September 1991, boycotted by the Serbs: 99.9% yes on 87% turnout" },
    { day: "1998-02-28", what: "insurgency", of: ["yugoslavia", "serbia"], source: "The fighting in the Drenica valley, 28 February – 7 March 1998: the Kosovo war begins" },
    { day: "2008-02-17", what: "declared", of: ["yugoslavia", "serbia"], source: "The Assembly of Kosovo's declaration of independence, 17 February 2008" },
  ],
  chechnya: [
    { day: "1991-11-01", what: "insurgency", of: ["ussr", "russia"], source: "Dudayev's seizure of power and his decree of independence, 1 November 1991; the Russian troops gone by June 1992" },
    { day: "1994-12-11", what: "force", of: ["russia"], source: "The Russian army enters Chechnya, 11 December 1994" },
    { day: "1999-10-01", what: "force", of: ["russia"], source: "The Russian ground offensive of the second war, 1 October 1999" },
  ],
  abkhazia: [
    { day: "1992-08-14", what: "insurgency", of: ["georgia"], source: "Georgia's troops enter Abkhazia, 14 August 1992; the war of 1992–93" },
    {
      day: "1994-05-14",
      what: "ceasefire",
      of: ["georgia"],
      terms: {
        en: "The Moscow agreement of 14 May 1994: a ceasefire and separation of forces, a security zone along the Inguri and CIS peacekeepers",
        ru: "Московское соглашение от 14 мая 1994 года: прекращение огня и разъединение сил, зона безопасности по Ингури и миротворцы СНГ",
        uk: "Московська угода від 14 травня 1994 року: припинення вогню та роз'єднання сил, зона безпеки вздовж Інгурі і миротворці СНД",
      },
      source: "The Agreement on a Ceasefire and Separation of Forces, signed in Moscow on 14 May 1994 (https://en.wikipedia.org/wiki/War_in_Abkhazia_(1992%E2%80%931993))",
    },
  ],
  "south-ossetia": [
    {
      // Not the declaration of 21 December 1991: the land was still the Union's then (Georgia left it on the 26th), and the
      // war with the Georgian state is counted from its first death.
      day: "1992-05-12",
      what: "insurgency",
      of: ["georgia"],
      source: "UCDP, Georgia: South Ossetia – the first battle-related death on 12 May 1992 in Tskhinvali, 25 reached with the shelling of 8 June 1992, after the declaration of 21 December 1991 and the referendum of 19 January 1992 (https://ucdp.uu.se/additionalinfo/393/1)",
    },
    {
      day: "1992-06-24",
      what: "ceasefire",
      of: ["georgia"],
      terms: {
        en: "The Sochi agreement of 24 June 1992: a ceasefire by 28 June, the armed formations withdrawn and a joint peacekeeping force",
        ru: "Сочинское соглашение от 24 июня 1992 года: прекращение огня к 28 июня, вывод вооружённых формирований и совместные миротворческие силы",
        uk: "Сочинська угода від 24 червня 1992 року: припинення вогню до 28 червня, виведення збройних формувань і спільні миротворчі сили",
      },
      source: "The Agreement on Principles of Settlement of the Georgian–Ossetian Conflict, Sochi, 24 June 1992 (https://www.peaceagreements.org/view/1699)",
    },
  ],
  transnistria: [
    { day: "1992-03-02", what: "insurgency", of: ["moldova"], source: "The fighting at Cocieri and Dubăsari of 2 March 1992: the War of Transnistria, to the ceasefire of 21 July 1992" },
    {
      day: "1992-07-21",
      what: "ceasefire",
      of: ["moldova"],
      terms: {
        en: "The Moscow agreement of 21 July 1992: a ceasefire, a security zone along the Dniester and joint peacekeeping forces",
        ru: "Московское соглашение от 21 июля 1992 года: прекращение огня, зона безопасности вдоль Днестра и совместные миротворческие силы",
        uk: "Московська угода від 21 липня 1992 року: припинення вогню, зона безпеки вздовж Дністра і спільні миротворчі сили",
      },
      source: "The agreement on the principles of a peaceful settlement signed by Yeltsin and Snegur in Moscow on 21 July 1992 (https://en.wikipedia.org/wiki/Transnistria_War)",
    },
  ],
  artsakh: [
    { day: "1991-12-10", what: "voted", of: ["ussr", "azerbaijan"], yes: 99.9, agreed: false, source: "The referendum of 10 December 1991 on the Nagorno-Karabakh Republic's independence, the Azerbaijanis boycotting it: 99.9% yes" },
    { day: "1992-02-26", what: "insurgency", of: ["azerbaijan"], source: "The full-scale war of the winter of 1992 after the Soviet troops left Karabakh: Khojaly taken on 26 February 1992; the war to the ceasefire of 12 May 1994" },
    {
      day: "1994-05-12",
      what: "ceasefire",
      of: ["azerbaijan"],
      terms: KARABAKH_CEASEFIRE,
      source: "The Bishkek Protocol of 5 May 1994 and the ceasefire in force from 12 May 1994 (https://en.wikipedia.org/wiki/First_Nagorno-Karabakh_War)",
    },
  ],
  tibet: [
    { day: "1959-03-10", what: "force", of: ["china"], source: "The Lhasa uprising of 10 March 1959, put down by the People's Liberation Army; the Dalai Lama's flight" },
    { day: "1989-03-08", what: "force", of: ["china"], source: "Martial law in Lhasa, 8 March 1989 – 1 May 1990" },
    { day: "2008-03-14", what: "force", of: ["china"], source: "The unrest of March 2008 in Lhasa and the Tibetan areas, put down by the armed police" },
  ],
  aceh: [
    { day: "2003-05-19", what: "force", of: ["indonesia"], source: "Martial law in Aceh and the military offensive, 19 May 2003" },
    { day: "2005-08-15", what: "autonomy", of: ["indonesia"], source: "The Helsinki memorandum of understanding, 15 August 2005" },
  ],
  bangsamoro: [{ day: "1976-12-23", what: "autonomy", of: ["philippines"], source: "The Tripoli Agreement of 23 December 1976" }],
  bougainville: [{ day: "2001-08-30", what: "autonomy", of: ["papua-new-guinea"], source: "The Bougainville Peace Agreement of 30 August 2001" }],
  tatarstan: [{ day: "1994-02-15", what: "autonomy", of: ["russia"], source: "The treaty on the division of powers between Russia and Tatarstan, 15 February 1994" }],
  kashmir: [
    { day: "1990-01-19", what: "force", of: ["india"], source: "Governor's rule under Jagmohan, 19 January 1990, and the Gawkadal shootings of the 21st" },
    { day: "2019-08-05", what: "force", of: ["india"], source: "Article 370 revoked and the valley locked down, 5 August 2019" },
  ],
  "kurdistan-turkey": [{ day: "2015-07-24", what: "force", of: ["turkey"], source: "The end of the PKK ceasefire and the curfews in the south-east from July 2015" }],
};
