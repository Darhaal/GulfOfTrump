import type { AllianceSeed, Localized, TreatyArea } from "../../types";

/**
 * The treaties and organisations of each start date beyond the great
 * alliances: what each one says, in a sentence or two, so the player and
 * the game master can read what binds whom — the Budapest Memorandum, the
 * Kharkiv Pact, Montreux, the arms treaties, the clubs of the rich and the
 * regional bodies. Terms for the blocs a scenario already has go in by id.
 *
 * What every date shares lives here – the areas, the builders of the modern bodies –, each date's own terms and treaties
 * in treaties/<year>.ts, imported by that date alone, so a page that loads one date carries one date's treaties.
 */

export const L = (en: string, ru: string, uk: string): Localized => ({ en, ru, uk });

/** The scenario's blocs with their terms, then the treaties of the day it lacks; each with the area it covers, whether it takes members and whether it binds anyone. */
export function withTreaties(blocs: AllianceSeed[], terms: Record<string, Localized>, extra: AllianceSeed[]): AllianceSeed[] {
  return [...blocs.map((b) => (terms[b.id] && !b.terms ? { ...b, terms: terms[b.id] } : b)), ...extra.filter((e) => !blocs.some((b) => b.id === e.id))].map(annotated);
}

/**
 * The parts of the world a treaty's guarantee covers, as boxes of longitude
 * and latitude [west, south, east, north]: an attack on a member there binds
 * the others (engine/intentions.ts). NATO's Article 6 is Europe, North America
 * and the islands of the North Atlantic north of the Tropic of Cancer, Turkey
 * included; the Rio Pact the Americas, the Falklands within; ANZUS and
 * America's treaties with Japan, Korea, the Republic of China and the
 * Philippines the Pacific; SEATO South-East Asia, Pakistan and the
 * South-West Pacific below 21°30′ N; the Baghdad Pact and CENTO the Middle
 * East; the Warsaw Pact, the Brussels Treaty and the old European alliances
 * Europe to the Urals; the Anglo-Japanese alliance East Asia and India.
 */
export const AREAS: Record<TreatyArea, [number, number, number, number][]> = {
  "north-atlantic": [[-180, 23.4, 45, 90]],
  americas: [[-180, -60, -25, 90]],
  pacific: [
    [95, -50, 180, 66],
    [-180, -50, -115, 66],
  ],
  "southeast-asia": [
    [60, -50, 180, 21.5],
    [60, 21.5, 78, 37.5],
  ],
  "middle-east": [[25, 22, 78, 43]],
  europe: [[-25, 34, 60, 72]],
  "east-asia": [[60, -10, 180, 60]],
};

/** The area each treaty of the dates covers, by its id; a military alliance not listed binds for its members' home land only. */
export const TREATY_AREA: Record<string, TreatyArea> = {
  nato: "north-atlantic",
  "rio-pact": "americas",
  anzus: "pacific",
  "us-japan": "pacific",
  "us-korea": "pacific",
  "us-roc": "pacific",
  "us-philippines": "pacific",
  seato: "southeast-asia",
  "baghdad-pact": "middle-east",
  cento: "middle-east",
  "warsaw-pact": "europe",
  "soviet-bloc": "europe",
  "brussels-treaty": "europe",
  weu: "europe",
  "triple-alliance": "europe",
  entente: "europe",
  "franco-russian": "europe",
  "dual-alliance": "europe",
  "romania-secret": "europe",
  "little-entente": "europe",
  "anglo-japanese": "east-asia",
};

/**
 * The powers a military treaty of the dates was aimed at, by its id: an
 * attack by one of them binds its members, another's does not. A treaty not
 * listed binds against any aggressor.
 * - The Dual Alliance (1879) bound Germany and Austria-Hungary to each other
 *   against Russia; against another power, to benevolent neutrality only.
 * - The Triple Alliance against France, and against Russia beside another.
 * - The Franco-Russian convention (1892) against the Triple Alliance.
 * - Romania's secret treaty (1883) against Russia.
 * - The Serbo-Greek treaty (1913) against Bulgaria: Greece stayed out in 1914.
 * - The Little Entente against Hungary (and Romania's and Yugoslavia's
 *   against Bulgaria too).
 * - The Polish–Romanian alliance (1921) against Soviet Russia.
 * - The Franco-Polish alliance and its military convention (1921) against
 *   Germany and Soviet Russia; the Franco-Czechoslovak treaty (1924) against
 *   Germany and Hungary.
 * - The Sino-Soviet treaty (1950) against Japan "or any state allied with
 *   it" – America.
 */
export const AIMED_AT: Record<string, string[]> = {
  "dual-alliance": ["russia"],
  "triple-alliance": ["france", "russia"],
  "franco-russian": ["germany", "austria-hungary", "italy"],
  "romania-secret": ["russia"],
  "serbo-greek": ["bulgaria"],
  "little-entente": ["hungary", "bulgaria"],
  "polish-romanian": ["ussr"],
  "franco-polish": ["germany", "ussr"],
  "franco-czechoslovak": ["germany", "hungary"],
  "sino-soviet": ["japan", "usa"],
};

/**
 * The hegemon-led pledges of defence of the dates, by id: each binds its members to stand by one that is attacked
 * ("an armed attack against one or more of them ... shall be considered an attack against them all", NATO's Article 5,
 * https://www.nato.int/cps/en/natohq/official_texts_17120.htm; the Warsaw Pact's Article 4 "in the event of armed attack
 * in Europe"; the Rio Treaty's Article 3, ANZUS's IV, SEATO's IV, the Baghdad Pact's 1, America's treaties with Japan,
 * Korea, the Republic of China and the Philippines, the Collective Security Treaty's Article 4), and one power carries
 * each: the United States, the Soviet Union, Russia; the Soviet treaties of 1943–48 too, against Germany. Through it the
 * leader holds its allies back from a war over a skirmish – America over Greece and Turkey at Imia in 1996, no member
 * of NATO marching on Yugoslavia over a shot (engine/relations.ts freeHand). Not listed: the alliances before 1945 –
 * the Pact of Steel bound Italy to Germany's wars, aggressive ones too, and restrained no one; Italy took Albania in
 * 1939 and attacked Greece in 1940 while allied.
 */
export const DEFENSIVE_BLOCS: ReadonlySet<string> = new Set([
  "nato",
  "warsaw-pact",
  "soviet-bloc",
  "rio-pact",
  "anzus",
  "seato",
  "baghdad-pact",
  "cento",
  "us-japan",
  "us-korea",
  "us-roc",
  "us-philippines",
  "cst",
  "csto",
]);

/**
 * Whether a treaty takes new members, where its size would say otherwise:
 * the great open alliances and organisations take them; ANZUS, a closed
 * treaty of three, does not. A bloc of three or more not listed is open, a
 * bilateral treaty never.
 */
export const OPEN_BLOCS: Record<string, boolean> = {
  nato: true,
  "warsaw-pact": true,
  seato: true,
  "baghdad-pact": true,
  cento: true,
  "rio-pact": true,
  "arab-league": true,
  "league-of-nations": true,
  un: true,
  csto: true,
  cst: true,
  "anti-comintern": true,
  anzus: false,
  "triple-alliance": false,
  "little-entente": false,
  "romania-secret": false,
};

/**
 * Treaties that bind no one to anyone: arms control, conventions, guarantees
 * of a settlement and the settlements themselves. Their terms reach the game
 * master, but they settle no trust between their members, ease no threat and
 * make no war between them a broken pact (engine/relations.ts).
 */
export const NON_BINDING = new Set([
  "salt",
  "new-start",
  "inf",
  "start-1",
  "cfe",
  "test-ban",
  "berlin",
  "paris-accords",
  "geneva-1954",
  "geneva-laos",
  "montreux",
  "budapest-memorandum",
  "dayton",
  "two-plus-four",
  "austrian-state-treaty",
  "lancaster-house",
  "occupation",
  "japan-occupation",
  "tripartite-declaration",
  "cyprus-guarantee",
  "bucharest-1913",
  "basic-treaty",
  "kharkiv-pact",
]);

/** A seed with its area, openness, binding, aim and pledge read from the tables, where it says nothing itself. */
export function annotated(b: AllianceSeed): AllianceSeed {
  const area = b.area ?? TREATY_AREA[b.id];
  const open = b.open ?? OPEN_BLOCS[b.id];
  const binds = b.binds ?? (NON_BINDING.has(b.id) ? false : undefined);
  const aimedAt = b.aimedAt ?? AIMED_AT[b.id];
  const defensive = b.defensive ?? (DEFENSIVE_BLOCS.has(b.id) ? true : undefined);
  return area === b.area && open === b.open && binds === b.binds && aimedAt === b.aimedAt && defensive === b.defensive
    ? b
    : {
        ...b,
        ...(area ? { area } : {}),
        ...(open !== undefined ? { open } : {}),
        ...(binds === false ? { binds } : {}),
        ...(aimedAt ? { aimedAt } : {}),
        ...(defensive !== undefined ? { defensive } : {}),
      };
}

// ---- shared membership lists

export const OSCE_MODERN = [
  "albania", "andorra", "armenia", "austria", "azerbaijan", "belarus", "belgium", "bosnia-and-herzegovina", "bulgaria", "canada", "croatia",
  "cyprus", "czechia", "denmark", "estonia", "finland", "france", "georgia", "germany", "greece", "hungary", "iceland", "ireland", "italy",
  "kazakhstan", "kyrgyzstan", "latvia", "liechtenstein", "lithuania", "luxembourg", "malta", "moldova", "mongolia", "montenegro", "netherlands",
  "north-macedonia", "norway", "poland", "portugal", "romania", "russia", "serbia", "slovakia", "slovenia", "spain", "sweden", "switzerland",
  "tajikistan", "turkey", "turkmenistan", "ukraine", "uk", "usa", "uzbekistan",
];
export const COE_MODERN = [
  "albania", "andorra", "armenia", "austria", "azerbaijan", "belgium", "bosnia-and-herzegovina", "bulgaria", "croatia", "cyprus", "czechia",
  "denmark", "estonia", "finland", "france", "georgia", "germany", "greece", "hungary", "iceland", "ireland", "italy", "latvia", "liechtenstein",
  "lithuania", "luxembourg", "malta", "moldova", "montenegro", "netherlands", "north-macedonia", "norway", "poland", "portugal", "romania",
  "russia", "serbia", "slovakia", "slovenia", "spain", "sweden", "switzerland", "turkey", "ukraine", "uk",
];
export const AFRICA_MODERN = [
  "algeria", "angola", "benin", "botswana", "burkina-faso", "burundi", "cameroon", "central-african-republic", "chad", "congo", "djibouti",
  "dr-congo", "egypt", "equatorial-guinea", "eritrea", "eswatini", "ethiopia", "gabon", "gambia", "ghana", "guinea", "guinea-bissau",
  "ivory-coast", "kenya", "lesotho", "liberia", "libya", "madagascar", "malawi", "mali", "mauritania", "mozambique", "namibia", "niger",
  "nigeria", "rwanda", "senegal", "sierra-leone", "somalia", "south-africa", "south-sudan", "sudan", "tanzania", "togo", "tunisia", "uganda",
  "zambia", "zimbabwe",
];
export const ARAB_LEAGUE = [
  "algeria", "djibouti", "egypt", "iraq", "jordan", "kuwait", "lebanon", "libya", "mauritania", "morocco", "oman", "qatar", "saudi-arabia",
  "somalia", "sudan", "syria", "tunisia", "united-arab-emirates", "yemen",
];
export const GCC = ["saudi-arabia", "kuwait", "qatar", "united-arab-emirates", "oman"];
export const G20_REST = ["argentina", "australia", "brazil", "china", "india", "indonesia", "mexico", "russia", "saudi-arabia", "south-africa", "south-korea", "turkey"];
export const G7 = ["usa", "uk", "france", "germany", "italy", "canada", "japan"];

// ---- treaties that read the same on several dates

export const un = L(
  "The Charter of 1945: sovereign equality and no force against another state's territory. Only the Security Council – the US, Russia, China, Britain and France hold vetoes – can order sanctions or force.",
  "Устав 1945 года: суверенное равенство и запрет силы против территории другого государства. Только Совет Безопасности – с правом вето у США, России, Китая, Великобритании и Франции – может ввести обязательные санкции или применить силу.",
  "Статут 1945 року: суверенна рівність і заборона сили проти території іншої держави. Лише Рада Безпеки – з правом вето у США, Росії, Китаю, Великої Британії та Франції – може запровадити обов'язкові санкції чи застосувати силу.",
);

export const montreuxModern: AllianceSeed = {
  id: "montreux",
  kind: "pact",
  name: L("Montreux Convention", "Конвенция Монтрё", "Конвенція Монтре"),
  members: ["turkey", "uk", "france", "russia", "bulgaria", "romania", "greece", "japan", "australia"],
  since: "1936-07-20",
  terms: L(
    "Turkey controls the Bosporus and the Dardanelles. Merchant ships pass freely; warships of powers outside the Black Sea are limited in size and may stay 21 days. In war Turkey may close the straits to the warships of the warring sides.",
    "Турция контролирует Босфор и Дарданеллы. Торговые суда проходят свободно; военные корабли нечерноморских держав ограничены тоннажем и сроком в 21 день. Во время войны Турция может закрыть проливы для военных кораблей воюющих сторон.",
    "Туреччина контролює Босфор і Дарданелли. Торговельні судна проходять вільно; військові кораблі нечорноморських держав обмежені тоннажем і строком у 21 день. Під час війни Туреччина може закрити протоки для військових кораблів сторін, що воюють.",
  ),
};

export const budapest: AllianceSeed = {
  id: "budapest-memorandum",
  kind: "pact",
  name: L("Budapest Memorandum", "Будапештский меморандум", "Будапештський меморандум"),
  members: ["ukraine", "usa", "uk", "russia"],
  since: "1994-12-05",
  terms: L(
    "Ukraine gave up the world's third-largest nuclear arsenal. The US, Britain and Russia undertook to respect its independence and borders and never to threaten or use force against it – assurances, not a promise to defend it.",
    "Украина отказалась от третьего по величине ядерного арсенала в мире. США, Великобритания и Россия обязались уважать её независимость и границы и никогда не угрожать ей силой и не применять её – это заверения, а не обязательство защищать.",
    "Україна відмовилася від третього за розміром ядерного арсеналу у світі. США, Велика Британія та Росія зобов'язалися поважати її незалежність і кордони й ніколи не погрожувати їй силою та не застосовувати її – це запевнення, а не зобов'язання захищати.",
  ),
};

export const usKorea = (troops: string): AllianceSeed => ({
  id: "us-korea",
  name: L("US–South Korea Mutual Defense Treaty", "Договор о взаимной обороне США и Южной Кореи", "Договір про взаємну оборону США та Південної Кореї"),
  members: ["usa", "south-korea"],
  since: "1953-10-01",
  terms: L(
    `Mutual defence since the Korean War; about ${troops} American troops stay in the South.`,
    `Взаимная оборона со времён Корейской войны; на Юге стоят около ${troops.replace(",", " ")} американских военных.`,
    `Взаємна оборона з часів Корейської війни; на Півдні стоять близько ${troops.replace(",", " ")} американських військових.`,
  ),
});

export const usJapan = (troops: string): AllianceSeed => ({
  id: "us-japan",
  name: L("US–Japan Security Treaty", "Американо-японский договор о безопасности", "Американо-японський договір про безпеку"),
  members: ["usa", "japan"],
  since: "1960-06-23",
  terms: L(
    `Article 5: the US defends the territories under Japan's administration; about ${troops} American troops are based in Japan.`,
    `Статья 5: США защищают территории под управлением Японии; в Японии размещено около ${troops.replace(",", " ")} американских военных.`,
    `Стаття 5: США захищають території під управлінням Японії; в Японії розміщено близько ${troops.replace(",", " ")} американських військових.`,
  ),
});

export const chinaDprk: AllianceSeed = {
  id: "china-dprk",
  name: L("Sino-North Korean Treaty of Friendship", "Китайско-корейский договор о дружбе", "Китайсько-корейський договір про дружбу"),
  members: ["china", "north-korea"],
  since: "1961-07-11",
  terms: L(
    "Article 2: if one is attacked, the other gives immediate military aid. China's only formal alliance.",
    "Статья 2: если на одну сторону нападут, другая немедленно окажет военную помощь. Единственный формальный союз Китая.",
    "Стаття 2: якщо на одну сторону нападуть, інша негайно надасть військову допомогу. Єдиний формальний союз Китаю.",
  ),
};

export const anzus: AllianceSeed = {
  id: "anzus",
  name: L("ANZUS", "АНЗЮС", "АНЗЮС"),
  members: ["usa", "australia", "new-zealand"],
  since: "1952-04-29",
  terms: L(
    "Australia, New Zealand and the US act together against a common danger in the Pacific. The US suspended its obligations to New Zealand in 1986 over its ban on nuclear ships.",
    "Австралия, Новая Зеландия и США действуют вместе против общей опасности на Тихом океане. В 1986 году США приостановили обязательства перед Новой Зеландией из-за её запрета на заход атомных кораблей.",
    "Австралія, Нова Зеландія та США діють разом проти спільної небезпеки на Тихому океані. 1986 року США призупинили зобов'язання перед Новою Зеландією через її заборону на захід атомних кораблів.",
  ),
};

export const guam: AllianceSeed = {
  id: "guam",
  kind: "organization",
  name: L("GUAM", "ГУАМ", "ГУАМ"),
  members: ["georgia", "ukraine", "azerbaijan", "moldova"],
  since: "1997-10-10",
  terms: L(
    "Georgia, Ukraine, Azerbaijan and Moldova – the post-Soviet states outside Moscow's blocs – on transit, energy and their unresolved conflicts.",
    "Грузия, Украина, Азербайджан и Молдова – постсоветские государства вне блоков Москвы – о транзите, энергетике и неурегулированных конфликтах.",
    "Грузія, Україна, Азербайджан і Молдова – пострадянські держави поза блоками Москви – про транзит, енергетику та неврегульовані конфлікти.",
  ),
};

export const coe = (members: string[], terms: Localized): AllianceSeed => ({ id: "coe", kind: "organization", name: L("Council of Europe", "Совет Европы", "Рада Європи"), members, since: "1949-05-05", terms });
export const brics: AllianceSeed = {
  id: "brics",
  kind: "organization",
  name: L("BRICS", "БРИКС", "БРІКС"),
  members: ["brazil", "russia", "india", "china", "south-africa"],
  since: "2009-06-16",
  terms: L(
    "A club of the largest emerging economies: yearly summits and its own New Development Bank. No binding obligations; its members rarely join Western sanctions.",
    "Клуб крупнейших развивающихся экономик: ежегодные саммиты и собственный Новый банк развития. Обязательств нет; к западным санкциям его члены, как правило, не присоединяются.",
    "Клуб найбільших економік, що розвиваються: щорічні саміти й власний Новий банк розвитку. Зобов'язань немає; до західних санкцій його члени, як правило, не приєднуються.",
  ),
};
export const arabLeague = (members: string[], terms: Localized): AllianceSeed => ({ id: "arab-league", kind: "organization", name: L("Arab League", "Лига арабских государств", "Ліга арабських держав"), members, since: "1945-03-22", terms });
export const gcc = (terms: Localized): AllianceSeed => ({
  id: "gcc",
  kind: "organization",
  name: L("Gulf Cooperation Council", "Совет сотрудничества арабских государств Персидского залива", "Рада співробітництва арабських держав Перської затоки"),
  members: GCC,
  since: "1981-05-25",
  terms,
});
/**
 * ASEAN's members after the five founders of the Bangkok Declaration of 8 August 1967 (Indonesia, Malaysia, the Philippines,
 * Singapore, Thailand), each with the day it joined. Source: the ASEAN Secretariat, "Member States"
 * (asean.org/category/about-asean/member-states).
 */
const ASEAN_JOINED: Record<string, string> = {
  brunei: "1984-01-07",
  vietnam: "1995-07-28",
  laos: "1997-07-23",
  myanmar: "1997-07-23",
  cambodia: "1999-04-30",
  "east-timor": "2025-10-26",
};
/**
 * ASEAN of a date: a scenario that starts before the Bangkok Declaration gives the five founders, and the declaration's day
 * founds it in play (engine/foreign.ts historyTreaties). Not done: the Treaty of Amity and Cooperation of 24 February 1976,
 * by which the members renounced the threat or use of force among themselves (Art. 10, 13), as a pact of its own.
 */
export const asean = (members: string[], terms: Localized): AllianceSeed => ({
  id: "asean",
  kind: "organization",
  name: L("ASEAN", "АСЕАН", "АСЕАН"),
  members,
  since: "1967-08-08",
  terms,
  joined: Object.fromEntries(Object.entries(ASEAN_JOINED).filter(([tag]) => !members.includes(tag))),
});
export const mercosur = (members: string[], terms: Localized): AllianceSeed => ({ id: "mercosur", kind: "trade", name: L("Mercosur", "МЕРКОСУР", "МЕРКОСУР"), members, since: "1991-03-26", terms });
export const inf = (members: string[], terms: Localized): AllianceSeed => ({
  id: "inf",
  kind: "pact",
  name: L("INF Treaty", "Договор о ракетах средней и меньшей дальности", "Договір про ракети середньої та меншої дальності"),
  members,
  since: "1988-06-01",
  terms,
});
export const sco = (members: string[], terms: Localized): AllianceSeed => ({
  id: "sco",
  kind: "organization",
  name: L("Shanghai Cooperation Organisation", "Шанхайская организация сотрудничества", "Шанхайська організація співробітництва"),
  members,
  since: "2001-06-15",
  terms,
});
export const cis = (members: string[], terms: Localized): AllianceSeed => ({
  id: "cis",
  kind: "organization",
  name: L("Commonwealth of Independent States", "Содружество Независимых Государств", "Співдружність Незалежних Держав"),
  members,
  since: "1991-12-08",
  terms,
});
export const osce = (terms: Localized): AllianceSeed => ({ id: "osce", kind: "organization", name: L("OSCE", "ОБСЕ", "ОБСЄ"), members: OSCE_MODERN, since: "1975-08-01", terms });
export const opec = (members: string[], terms: Localized): AllianceSeed => ({ id: "opec", kind: "trade", name: L("OPEC", "ОПЕК", "ОПЕК"), members, since: "1960-09-14", terms });
export const g20 = (terms: Localized): AllianceSeed => ({ id: "g20", kind: "organization", name: L("G20", "Большая двадцатка", "Велика двадцятка"), members: [...G7, ...G20_REST], since: "1999-09-26", terms });
export const russiaChina = (extra: Localized): AllianceSeed => ({
  id: "russia-china",
  kind: "pact",
  name: L("Sino-Russian Treaty of Friendship", "Российско-китайский договор о добрососедстве", "Російсько-китайський договір про добросусідство"),
  members: ["russia", "china"],
  since: "2001-07-16",
  terms: L(
    `Good-neighbourliness and consultations when either is threatened, but no duty to fight for each other.${extra.en}`,
    `Добрососедство и консультации при угрозе одной из сторон, но без обязательства воевать друг за друга.${extra.ru}`,
    `Добросусідство й консультації в разі загрози одній зі сторін, але без зобов'язання воювати одне за одного.${extra.uk}`,
  ),
});
export const angloPortuguese = (extra: Localized): AllianceSeed => ({
  id: "anglo-portuguese",
  name: L("Anglo-Portuguese Alliance", "Англо-португальский союз", "Англо-португальський союз"),
  members: ["uk", "portugal"],
  since: "1386-05-09",
  terms: L(
    `The oldest alliance in the world, from the Treaty of Windsor (1386), renewed over the centuries: each defends the other.${extra.en}`,
    `Старейший союз в мире, от Виндзорского договора (1386), подтверждаемый веками: каждая сторона защищает другую.${extra.ru}`,
    `Найстаріший союз у світі, від Віндзорського договору (1386), що підтверджується століттями: кожна сторона захищає іншу.${extra.uk}`,
  ),
});
export const NONE = L("", "", "");

/** Used by several dates (moved from 1950's treaties). */
export const RIO_1950 = [
  "usa", "mexico", "cuba", "haiti", "dominican-republic", "guatemala", "honduras", "el-salvador", "nicaragua", "costa-rica", "panama",
  "colombia", "venezuela", "ecuador", "peru", "brazil", "bolivia", "paraguay", "chile", "argentina", "uruguay",
];
