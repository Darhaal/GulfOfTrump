import type { Localized, WeaponKind } from "./types";

/**
 * The weapons that stand for each generation (LEVEL_YEARS, engine/forces.ts), each with the year it entered service and
 * where that year is from: the player is shown none before its year (engine/forces.ts generationOf), and none from a
 * later generation than its own (tests/forces.test.ts). Names and years only – no number of the game reads them.
 */
export interface Example {
  name: Localized;
  /** The year it entered service; for a few, its first use or first flight, as the source puts it. */
  year: number;
  source: string;
  /** The countries whose own it was – its makers, for some its first users too. Who is shown it: engine/forces.ts generationOf. */
  of?: string[];
  /**
   * Set where its owner's own line of the kind ended with this generation and later it flew what others made, with the
   * source that says so: the owner is shown it still, but does not count as arming itself (engine/forces.ts OWN_ARMS).
   */
  lineEnded?: string;
}

export interface GenerationData {
  name: Localized;
  examples: Example[];
  /** Where the machines changed within a generation: each with its own name and weapons, from its year. */
  stages?: { from: number; name: Localized; examples: Example[] }[];
}

const L = (en: string, ru: string = en, uk: string = ru): Localized => ({ en, ru, uk });
const x = (year: number, name: Localized, source: string, of?: string[]): Example => ({ name, year, source, ...(of ? { of } : {}) });
const wp = (title: string) => `https://en.wikipedia.org/wiki/${title}`;
const G = (name: Localized, examples: Example[]): GenerationData => ({ name, examples });
const staged = (name: Localized, stages: NonNullable<GenerationData["stages"]>): GenerationData => ({ name, examples: stages.flatMap((s) => s.examples), stages });

/** The aeroplanes of 1911–1929 by what they could do: the machines changed with the war, not on a generation's round year. */
const BIPLANES = staged(L("biplanes", "бипланы", "біплани"), [
  {
    from: 1911,
    name: L("early aeroplanes", "первые аэропланы", "перші аероплани"),
    examples: [
      x(1910, L("Blériot XI", "«Блерио XI»", "«Блеріо XI»"), wp("Bl%C3%A9riot_XI"), ["france", "italy"]),
      x(1911, L("Taube", "«Таубе»"), wp("Etrich_Taube"), ["germany", "austria-hungary"]),
      x(1912, L("B.E.2"), wp("Royal_Aircraft_Factory_B.E.2"), ["uk"]),
      x(1914, L("Farman MF.11", "«Фарман» MF.11"), wp("Farman_MF.11"), ["france"]),
      x(1911, L("Nieuport IV", "«Ньюпор-4»"), wp("Nieuport_IV"), ["russia"]),
    ],
  },
  {
    from: 1915,
    // The row counts every aeroplane in service, most of them two-seat scouts: neither the name nor the examples are fighters alone.
    name: L("armed aeroplanes", "вооружённые аэропланы", "озброєні аероплани"),
    examples: [
      x(1915, L("Albatros C.I", "«Альбатрос C.I»"), wp("Albatros_C.I"), ["germany", "austria-hungary"]),
      x(1914, L("Farman MF.11", "«Фарман» MF.11"), wp("Farman_MF.11"), ["france"]),
      x(1912, L("B.E.2"), wp("Royal_Aircraft_Factory_B.E.2"), ["uk"]),
      x(1915, L("Fokker E.III", "«Фоккер E.III»"), wp("Fokker_E.III"), ["germany", "austria-hungary"]),
      x(1915, L("Morane-Saulnier N", "«Моран-Солнье» N", "«Моран-Сольньє» N"), wp("Morane-Saulnier_N"), ["france", "russia", "uk"]),
      x(1916, L("Nieuport 11", "«Ньюпор 11»"), wp("Nieuport_11"), ["france", "italy", "russia"]),
      x(1916, L("DH.2"), wp("Airco_DH.2"), ["uk"]),
    ],
  },
  {
    from: 1917,
    name: L("war biplanes", "боевые бипланы", "бойові біплани"),
    examples: [
      x(1917, L("SPAD S.XIII"), wp("SPAD_S.XIII"), ["france", "usa", "italy"]),
      x(1917, L("Sopwith Camel", "«Сопвич Кэмел»", "«Сопвіч Кемел»"), wp("Sopwith_Camel"), ["uk"]),
      x(1916, L("Albatros D.III", "«Альбатрос D.III»"), wp("Albatros_D.III"), ["germany", "austria-hungary"]),
      x(1918, L("Fokker D.VII", "«Фоккер D.VII»"), wp("Fokker_D.VII"), ["germany"]),
    ],
  },
  {
    from: 1919,
    name: L("biplanes", "бипланы", "біплани"),
    examples: [
      x(1922, L("Nieuport-Delage NiD 29", "«Ньюпор-Деляж» NiD 29"), wp("Nieuport-Delage_NiD_29"), ["france"]),
      x(1924, L("Fiat CR.1", "«Фиат» CR.1", "«Фіат» CR.1"), wp("Fiat_CR.1"), ["italy"]),
      x(1926, L("Gloster Gamecock", "«Глостер Геймкок»"), wp("Gloster_Gamecock"), ["uk"]),
      x(1929, L("Polikarpov I-3", "И-3", "І-3"), wp("Polikarpov_I-3"), ["ussr"]),
    ],
  },
]);

/** Each technology level of LEVEL_YEARS by name: the generation of weapons it stands for. */
export const GENERATIONS: Record<WeaponKind, GenerationData[]> = {
  rifles: [
    G(L("bolt-action rifles", "магазинные винтовки", "магазинні гвинтівки"), [
      x(1891, L("Mosin", "Мосин", "Мосін"), wp("Mosin%E2%80%93Nagant"), ["russia", "ussr"]),
      x(1898, L("Mauser 98", "«Маузер 98»"), wp("Gewehr_98"), ["germany"]),
      x(1895, L("Lee-Enfield", "«Ли-Энфилд»", "«Лі-Енфілд»"), wp("Lee%E2%80%93Enfield"), ["uk"]),
    ]),
    G(L("self-loaders and SMGs", "самозарядки и пистолеты-пулемёты", "самозарядки й пістолети-кулемети"), [
      x(1936, L("M1 Garand", "M1 «Гаранд»"), wp("M1_Garand"), ["usa"]),
      x(1940, L("SVT-40", "СВТ-40"), wp("SVT-40"), ["ussr", "russia"]),
      x(1941, L("PPSh-41", "ППШ-41"), wp("PPSh-41"), ["ussr", "russia"]),
      x(1939, L("MP 40"), wp("MP_40"), ["germany"]),
    ]),
    G(L("assault rifles", "автоматы", "автомати"), [
      x(1949, L("AK-47", "АК-47"), wp("AK-47"), ["ussr", "russia"]),
      x(1953, L("FN FAL"), wp("FN_FAL"), ["belgium"]),
      x(1957, L("M14"), wp("M14_rifle"), ["usa"]),
    ]),
    G(L("second-generation assault rifles", "автоматы второго поколения", "автомати другого покоління"), [
      x(1959, L("AKM", "АКМ"), wp("AKM"), ["ussr", "russia"]),
      x(1964, L("M16"), wp("M16_rifle"), ["usa"]),
      x(1959, L("G3"), wp("Heckler_%26_Koch_G3"), ["germany", "west-germany"]),
    ]),
    G(L("optics and night sights", "оптика и ночные прицелы", "оптика й нічні приціли"), [
      x(1991, L("AK-74M", "АК-74М"), wp("AK-74"), ["russia"]),
      x(1994, L("M4"), wp("M4_carbine"), ["usa"]),
    ]),
    G(L("modern infantry kits", "современная экипировка", "сучасне спорядження"), [
      x(2010, L("M27 IAR"), wp("M27_Infantry_Automatic_Rifle"), ["usa"]),
      x(2018, L("AK-12", "АК-12"), wp("AK-12"), ["russia"]),
      x(2019, L("QBZ-191"), wp("QBZ-191"), ["china"]),
    ]),
  ],
  artillery: [
    G(L("horse-drawn guns", "пушки на конной тяге", "гармати на кінній тязі"), [
      x(1898, L("French 75", "французская 75-мм", "французька 75-мм"), wp("Canon_de_75_mod%C3%A8le_1897"), ["france"]),
      // First saw action in the Russo-Japanese War.
      x(1904, L("the Russian three-inch gun", "трёхдюймовка", "тридюймівка"), wp("76_mm_divisional_gun_M1902"), ["russia", "ussr"]),
    ]),
    G(L("motorised artillery", "артиллерия на мехтяге", "артилерія на мехтязі"), [
      x(1936, L("A-19 122 mm gun", "122-мм пушка А-19", "122-мм гармата А-19"), wp("122_mm_gun_M1931_(A-19)"), ["ussr", "russia"]),
      x(1935, L("leFH 18"), wp("10.5_cm_leFH_18"), ["germany"]),
      x(1939, L("M-30 howitzer", "гаубица М-30", "гаубиця М-30"), wp("122_mm_howitzer_M1938_(M-30)"), ["ussr", "russia"]),
      x(1940, L("25-pounder", "25-фунтовка", "25-фунтівка"), wp("Ordnance_QF_25-pounder"), ["uk"]),
    ]),
    G(L("rocket launchers", "реактивная артиллерия", "реактивна артилерія"), [
      x(1941, L("Katyusha", "«Катюша»"), wp("Katyusha_rocket_launcher"), ["ussr", "russia"]),
      x(1940, L("Nebelwerfer", "«Небельверфер»"), wp("Nebelwerfer"), ["germany"]),
    ]),
    G(L("self-propelled guns", "самоходная артиллерия", "самохідна артилерія"), [
      x(1963, L("M109"), wp("M109_howitzer"), ["usa"]),
      x(1972, L("2S1 Gvozdika", "2С1 «Гвоздика»"), wp("2S1_Gvozdika"), ["ussr", "russia"]),
      x(1971, L("2S3 Akatsiya", "2С3 «Акация»", "2С3 «Акація»"), wp("2S3_Akatsiya"), ["ussr", "russia"]),
    ]),
    G(L("MLRS and counter-battery radar", "РСЗО и контрбатарейные радары", "РСЗВ і контрбатарейні радари"), [
      x(1983, L("M270"), wp("M270_Multiple_Launch_Rocket_System"), ["usa"]),
      x(1975, L("BM-27 Uragan", "«Ураган»"), wp("BM-27_Uragan"), ["ussr", "russia"]),
      x(1989, L("BM-30 Smerch", "«Смерч»"), wp("BM-30_Smerch"), ["ussr", "russia"]),
    ]),
    G(L("guided shells", "управляемые снаряды", "керовані снаряди"), [
      x(2007, L("Excalibur", "«Эскалибур»", "«Екскалібур»"), wp("M982_Excalibur"), ["usa", "sweden"]),
      x(2005, L("HIMARS"), wp("M142_HIMARS"), ["usa"]),
      x(2016, L("Tornado-S", "«Торнадо-С»"), wp("Tornado_(multiple_rocket_launcher)"), ["russia"]),
    ]),
  ],
  tanks: [
    G(L("the first tanks", "первые танки", "перші танки"), [
      x(1916, L("Mark I"), wp("Mark_I_tank"), ["uk"]),
      x(1917, L("Renault FT", "«Рено FT»"), wp("Renault_FT"), ["france"]),
    ]),
    G(L("interwar tanks", "межвоенные танки", "міжвоєнні танки"), [
      x(1931, L("T-26", "Т-26"), wp("T-26"), ["ussr", "russia"]),
      x(1935, L("BT-7", "БТ-7"), wp("BT-7"), ["ussr", "russia"]),
      x(1936, L("Panzer II", "Pz II"), wp("Panzer_II"), ["germany"]),
    ]),
    G(L("wartime medium tanks", "средние танки войны", "середні танки війни"), [
      x(1944, L("T-34-85", "Т-34-85"), "https://rostec.ru/en/news/80th-anniversary-of-the-tank-symbol-of-victory-/", ["ussr", "russia"]),
      x(1943, L("Panther", "«Пантера»"), wp("Panther_tank"), ["germany"]),
      x(1942, L("Sherman", "«Шерман»"), wp("M4_Sherman"), ["usa"]),
    ]),
    G(L("early main battle tanks", "первые основные боевые танки", "перші основні бойові танки"), [
      x(1953, L("M48 Patton", "M48 «Паттон»"), "https://tankmuseum.org/tank-nuts/tank-collection/m48-tank-medium/", ["usa"]),
      x(1958, L("T-55", "Т-55"), "https://www.tanks-encyclopedia.com/coldwar/ussr/soviet_t-55.php", ["ussr", "russia"]),
      x(1961, L("T-62", "Т-62"), wp("T-62"), ["ussr", "russia"]),
      x(1959, L("M60"), wp("M60_tank"), ["usa"]),
      x(1965, L("Leopard 1", "«Леопард 1»"), wp("Leopard_1"), ["germany", "west-germany"]),
    ]),
    G(L("third-generation MBTs", "ОБТ третьего поколения", "ОБТ третього покоління"), [
      x(1980, L("M1 Abrams", "M1 «Абрамс»"), wp("M1_Abrams"), ["usa"]),
      x(1979, L("Leopard 2", "«Леопард 2»"), wp("Leopard_2"), ["germany", "west-germany"]),
      x(1976, L("T-80", "Т-80"), wp("T-80"), ["ussr", "russia"]),
      x(1985, L("T-72B", "Т-72Б"), wp("T-72"), ["ussr", "russia"]),
    ]),
    G(L("MBTs with active protection", "ОБТ с активной защитой", "ОБТ з активним захистом"), [
      x(2010, L("Merkava IV with Trophy", "«Меркава IV» с «Трофи»", "«Меркава IV» з «Трофі»"), wp("Merkava"), ["israel"]),
      x(2019, L("T-90M", "Т-90М"), wp("T-90"), ["russia"]),
      x(2014, L("Leopard 2A7", "«Леопард 2А7»"), wp("Leopard_2"), ["germany"]),
    ]),
  ],
  aircraft: [
    BIPLANES,
    G(L("fast monoplanes", "скоростные монопланы", "швидкісні моноплани"), [
      x(1933, L("P-26"), wp("Boeing_P-26_Peashooter"), ["usa"]),
      // Poland's own fighters up to 1939, Soviet types after the war.
      { ...x(1933, L("PZL P.7"), wp("PZL_P.7"), ["poland"]), lineEnded: wp("Polish_Air_Force") },
      x(1937, L("Bf 109"), wp("Messerschmitt_Bf_109"), ["germany"]),
      x(1938, L("Spitfire", "«Спитфайр»", "«Спітфайр»"), wp("Supermarine_Spitfire"), ["uk"]),
      x(1940, L("Yak-1", "Як-1"), wp("Yakovlev_Yak-1"), ["ussr", "russia"]),
    ]),
    G(L("the first jets", "первые реактивные", "перші реактивні"), [
      x(1944, L("Me 262"), wp("Messerschmitt_Me_262"), ["germany"]),
      x(1949, L("MiG-15", "МиГ-15", "МіГ-15"), wp("Mikoyan-Gurevich_MiG-15"), ["ussr", "russia"]),
      x(1949, L("F-86 Sabre", "F-86 «Сейбр»"), wp("North_American_F-86_Sabre"), ["usa"]),
    ]),
    G(L("supersonic jets", "сверхзвуковые", "надзвукові"), [
      x(1954, L("F-100"), wp("North_American_F-100_Super_Sabre"), ["usa"]),
      x(1955, L("MiG-19", "МиГ-19", "МіГ-19"), wp("Mikoyan-Gurevich_MiG-19"), ["ussr", "russia"]),
      x(1959, L("MiG-21", "МиГ-21", "МіГ-21"), wp("Mikoyan-Gurevich_MiG-21"), ["ussr", "russia"]),
      x(1960, L("F-4 Phantom", "F-4 «Фантом»"), wp("McDonnell_Douglas_F-4_Phantom_II"), ["usa"]),
      x(1961, L("Mirage III", "«Мираж III»", "«Міраж III»"), wp("Dassault_Mirage_III"), ["france"]),
    ]),
    G(L("the fourth generation", "четвёртое поколение", "четверте покоління"), [
      x(1976, L("F-15"), wp("McDonnell_Douglas_F-15_Eagle"), ["usa"]),
      x(1978, L("F-16"), wp("General_Dynamics_F-16_Fighting_Falcon"), ["usa"]),
      x(1985, L("Su-27", "Су-27"), wp("Sukhoi_Su-27"), ["ussr", "russia"]),
      x(1983, L("MiG-29", "МиГ-29", "МіГ-29"), wp("Mikoyan_MiG-29"), ["ussr", "russia"]),
      x(1984, L("Mirage 2000", "«Мираж 2000»", "«Міраж 2000»"), wp("Dassault_Mirage_2000"), ["france"]),
      x(2001, L("Rafale", "«Рафаль»"), wp("Dassault_Rafale"), ["france"]),
    ]),
    G(L("the fifth generation", "пятое поколение", "п'яте покоління"), [
      x(2005, L("F-22"), wp("Lockheed_Martin_F-22_Raptor"), ["usa"]),
      x(2015, L("F-35"), wp("Lockheed_Martin_F-35_Lightning_II"), ["usa"]),
      x(2020, L("Su-57", "Су-57"), wp("Sukhoi_Su-57"), ["russia"]),
      x(2017, L("J-20"), wp("Chengdu_J-20"), ["china"]),
    ]),
  ],
  ships: [
    G(L("dreadnought fleets", "флот дредноутов", "флот дредноутів"), [
      x(1906, L("Dreadnought", "«Дредноут»"), wp("HMS_Dreadnought_(1906)"), ["uk"]),
      x(1915, L("Sevastopol", "«Севастополь»"), wp("Gangut-class_battleship"), ["russia", "ussr"]),
      x(1914, L("König", "«Кёниг»", "«Кеніг»"), wp("K%C3%B6nig-class_battleship"), ["germany"]),
    ]),
    G(L("fast battleships and carriers", "быстроходные линкоры и авианосцы", "швидкохідні лінкори й авіаносці"), [
      x(1937, L("Dunkerque", "«Дюнкерк»"), wp("Dunkerque-class_battleship"), ["france"]),
      x(1939, L("Scharnhorst", "«Шарнхорст»"), wp("Scharnhorst-class_battleship"), ["germany"]),
      x(1940, L("Bismarck", "«Бисмарк»", "«Бісмарк»"), wp("Bismarck-class_battleship"), ["germany"]),
      x(1941, L("Yamato", "«Ямато»"), wp("Yamato-class_battleship"), ["japan"]),
      x(1942, L("Essex", "«Эссекс»", "«Ессекс»"), wp("Essex-class_aircraft_carrier"), ["usa"]),
    ]),
    G(L("radar fleets", "флот с радарами", "флот із радарами"), [
      x(1943, L("Iowa", "«Айова»"), wp("Iowa-class_battleship"), ["usa"]),
      x(1945, L("Midway", "«Мидуэй»", "«Мідвей»"), wp("Midway-class_aircraft_carrier"), ["usa"]),
      x(1952, L("Sverdlov", "«Свердлов»"), wp("Sverdlov-class_cruiser"), ["ussr", "russia"]),
    ]),
    G(L("missile ships and nuclear submarines", "ракетные корабли и атомные подлодки", "ракетні кораблі й атомні підводні човни"), [
      x(1962, L("Project 58 cruisers", "крейсера проекта 58", "крейсери проєкту 58"), wp("Kynda-class_cruiser"), ["ussr", "russia"]),
      x(1959, L("George Washington", "«Джордж Вашингтон»"), wp("USS_George_Washington_(SSBN-598)"), ["usa"]),
      x(1961, L("Enterprise", "«Энтерпрайз»", "«Ентерпрайз»"), wp("USS_Enterprise_(CVN-65)"), ["usa"]),
    ]),
    G(L("late Cold War fleets", "флот конца холодной войны", "флот кінця холодної війни"), [
      x(1983, L("Ticonderoga with Aegis", "«Тикондерога» с «Иджисом»", "«Тікондерога» з «Іджисом»"), wp("Ticonderoga-class_cruiser"), ["usa"]),
      x(1980, L("Kirov", "«Киров»", "«Кіров»"), wp("Kirov-class_battlecruiser"), ["ussr", "russia"]),
      x(1975, L("Nimitz", "«Нимиц»", "«Німіц»"), wp("Nimitz-class_aircraft_carrier"), ["usa"]),
    ]),
    G(L("today's fleets", "современный флот", "сучасний флот"), [
      x(2014, L("Type 052D", "тип 052D"), wp("Type_052D_destroyer"), ["china"]),
      x(2018, L("Admiral Gorshkov", "«Адмирал Горшков»", "«Адмірал Горшков»"), wp("Admiral_Gorshkov-class_frigate"), ["russia"]),
      x(2020, L("Type 055", "тип 055"), wp("Type_055_destroyer"), ["china"]),
      x(2023, L("Arleigh Burke Flight III", "«Арли Бёрк» серии III", "«Арлі Берк» серії III"), "https://www.navy.mil/Press-Office/News-Stories/Article/3552326/uss-jack-h-lucas-commissions-in-the-sun-state-at-port-tampa-bay/", ["usa"]),
    ]),
  ],
  airDefence: [
    G(L("anti-aircraft guns", "зенитные пушки", "зенітні гармати"), [
      x(1915, L("Lender's 76 mm gun", "76-мм пушка Лендера", "76-мм гармата Лендера"), wp("76_mm_air-defense_gun_M1914/15"), ["russia", "ussr"]),
      x(1914, L("the British 3-inch", "британская 3-дюймовая", "британська 3-дюймова"), wp("QF_3-inch_20_cwt"), ["uk"]),
    ]),
    G(L("guns with fire directors", "зенитки с ПУАЗО", "зенітки з ПУАЗО"), [
      x(1936, L("8.8 cm Flak", "8,8-см «Флак»"), wp("8.8_cm_Flak_18/36/37/41"), ["germany"]),
      x(1939, L("85 mm 52-K", "85-мм 52-К"), wp("85_mm_air_defense_gun_M1939_(52-K)"), ["ussr", "russia"]),
      x(1936, L("Bofors 40 mm", "40-мм «Бофорс»"), wp("Bofors_40_mm_gun"), ["sweden", "uk", "usa"]),
    ]),
    G(L("radar-laid guns", "зенитки с радарами", "зенітки з радарами"), [
      x(1944, L("90 mm guns on SCR-584", "90-мм пушки с SCR-584", "90-мм гармати з SCR-584"), wp("SCR-584_radar"), ["usa"]),
      x(1948, L("KS-19", "КС-19"), wp("KS-19"), ["ussr", "russia"]),
    ]),
    G(L("surface-to-air missiles", "зенитные ракеты", "зенітні ракети"), [
      x(1957, L("S-75 Dvina", "С-75 «Двина»", "С-75 «Двіна»"), wp("S-75_Dvina"), ["ussr", "russia"]),
      x(1958, L("Nike Hercules", "«Найк-Геркулес»"), wp("MIM-14_Nike_Hercules"), ["usa"]),
      x(1960, L("HAWK", "«Хок»", "«Гок»"), wp("MIM-23_Hawk"), ["usa"]),
    ]),
    G(L("multi-channel SAMs", "многоканальные ЗРК", "багатоканальні ЗРК"), [
      x(1978, L("S-300", "С-300"), wp("S-300_missile_system"), ["ussr", "russia"]),
      x(1981, L("Patriot", "«Пэтриот»", "«Петріот»"), wp("MIM-104_Patriot"), ["usa"]),
      x(1980, L("Buk", "«Бук»"), wp("Buk_missile_system"), ["ussr", "russia"]),
    ]),
    G(L("layered air defence", "эшелонированная ПВО", "ешелонована ППО"), [
      x(2007, L("S-400", "С-400"), wp("S-400_missile_system"), ["russia"]),
      x(2008, L("THAAD"), wp("Terminal_High_Altitude_Area_Defense"), ["usa"]),
      x(2011, L("Iron Dome", "«Железный купол»", "«Залізний купол»"), wp("Iron_Dome"), ["israel"]),
    ]),
  ],
  drones: [
    G(L("reconnaissance drones", "разведывательные дроны", "розвідувальні дрони"), [
      // First used in combat in 1981.
      x(1981, L("Scout", "«Скаут»"), wp("IAI_Scout"), ["israel"]),
      x(1986, L("Pioneer", "«Пионер»", "«Піонер»"), wp("AAI_RQ-2_Pioneer"), ["israel", "usa"]),
      x(1976, L("Tu-143 Reis", "Ту-143 «Рейс»"), wp("Tupolev_Tu-143"), ["ussr", "russia"]),
    ]),
    G(L("armed drones", "ударные дроны", "ударні дрони"), [
      // The year it first fired a Hellfire.
      x(2001, L("Predator", "«Предатор»"), wp("General_Atomics_MQ-1_Predator"), ["usa"]),
      x(2007, L("Reaper", "«Рипер»", "«Ріпер»"), wp("General_Atomics_MQ-9_Reaper"), ["usa"]),
      x(1998, L("Hermes 450", "«Гермес 450»"), wp("Elbit_Hermes_450"), ["israel"]),
    ]),
    G(L("cheap long-range drones", "дешёвые дальние дроны", "дешеві далекі дрони"), [
      // First flight.
      x(2014, L("Bayraktar TB2", "«Байрактар TB2»"), wp("Bayraktar_TB2"), ["turkey"]),
      x(2010, L("Orlan-10", "«Орлан-10»"), "https://www.airforce-technology.com/projects/orlan-10-unmanned-aerial-vehicle-uav/", ["russia"]),
      // Into mass production.
      x(2018, L("Mohajer-6", "«Мохаджер-6»"), wp("Qods_Mohajer-6"), ["iran"]),
    ]),
    G(L("loitering munitions and FPV", "барражирующие боеприпасы и FPV", "баражувальні боєприпаси й FPV"), [
      x(2020, L("Lancet", "«Ланцет»"), wp("ZALA_Lancet"), ["russia"]),
      // First shown in public.
      x(2021, L("Shahed-136", "«Шахед-136»"), wp("HESA_Shahed_136"), ["iran"]),
    ]),
  ],
};
