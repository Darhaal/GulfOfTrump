import type { Scenario } from "../types";
import { ADEN } from "./coldwar";
import { TERMS_1939, TREATIES_1939 } from "./treaties/1939";
import { withTreaties } from "./treaties/shared";
import { SCENARIO_TITLES } from "./titles";

const COMMONWEALTH_DOMINION = {
  ru: "Доминион Британского Содружества",
  uk: "Домініон Британської Співдружності",
  en: "Dominion of the British Commonwealth",
};

/**
 * Manchuria as Manchukuo held it in 1939 (provinceOwners below), with Japan's Kwantung lease at Dairen and Port Arthur:
 * what China fought to have back. "Restored to the Republic of China" with Formosa and the Pescadores in the Cairo
 * Declaration of 1 December 1943 (avalon.law.yale.edu/wwii/cairo.asp). Konoe's terms of December 1938 asked China to
 * recognise Manchukuo: Chiang Kai-shek refused them, and Wang Jingwei left Chongqing to take them
 * (en.wikipedia.org/wiki/Second_Sino-Japanese_War). Formosa, Japan's since 1895, came into the aims only at Cairo.
 */
const MANCHURIA_1939 = [
  "cn-heilongjiang", "cn-jilin", "cn-liaoning", "cn-inner-mongolia-p2", "cn-liaoning-dalian", "cn-hebei-chengde", "cn-hebei-hebei-north-east",
  "cn-hebei-hebei-north-east-hebei", "cn-hebei-hebei-north-east-hebei-north-east", "cn-inner-mongolia-chifeng", "cn-inner-mongolia-baarin-left-banner",
  "cn-inner-mongolia-tongliao-p2", "cn-liaoning-chaoyang-p2", "cn-liaoning-liaoning-west", "cn-liaoning-lingyuan",
];

export const scenario1939: Scenario = {
  id: "1939",
  map: "world_1938",
  startDate: "1939-09-01",
  defaultStep: "month",
  title: SCENARIO_TITLES["1939"],
  tagline: {
    ru: "Вермахт перешёл польскую границу, и через два дня Лондон и Париж решат, воевать ли.",
    uk: "Вермахт перейшов польський кордон, і за два дні Лондон і Париж вирішать, чи воювати.",
    en: "The Wehrmacht has crossed into Poland, and in two days London and Paris must decide whether to fight.",
  },
  story: {
    ru: "На рассвете 1 сентября 1939 года Германия нападает на Польшу. Старый линкор «Шлезвиг-Гольштейн» открывает огонь по польскому складу на Вестерплатте в Данциге, люфтваффе бомбят аэродромы и города, немецкие армии переходят границу с запада, из Восточной Пруссии и из Словакии. Гитлер утверждает, что первой ударила Польша, и ссылается на инсценировки вроде нападения на радиостанцию в Гляйвице.\n\nНеделей раньше, 23 августа, Германия и Советский Союз подписали договор о ненападении; его секретный протокол делит между ними Восточную Европу, а Красная армия стоит у восточной границы Польши. Британия и Франция гарантировали независимость Польши и требуют, чтобы Германия отвела войска. Если она этого не сделает, они обязаны объявить ей войну.\n\nОстальной мир ещё не воюет, но и мира в нём нет. Япония с 1937 года ведёт войну в Китае и всё ещё сражается с советскими войсками на Халхин-Голе в Монголии. Италия в апреле захватила Албанию и пока остаётся в стороне. Соединённые Штаты нейтральны по закону, а Рузвельта сдерживает изоляционистский Конгресс. Останется ли война в Польше или охватит Европу, решится в ближайшие дни.",
    uk: "На світанку 1 вересня 1939 року Німеччина нападає на Польщу. Старий лінкор «Шлезвіг-Гольштейн» відкриває вогонь по польському складу на Вестерплатте в Данцигу, люфтваффе бомбардують аеродроми й міста, німецькі армії перетинають кордон із заходу, зі Східної Пруссії та зі Словаччини. Гітлер стверджує, що першою вдарила Польща, і посилається на інсценування на кшталт нападу на радіостанцію в Гляйвіці.\n\nТижнем раніше, 23 серпня, Німеччина й Радянський Союз підписали договір про ненапад; його таємний протокол ділить між ними Східну Європу, а Червона армія стоїть біля східного кордону Польщі. Британія і Франція гарантували незалежність Польщі та вимагають, щоб Німеччина відвела війська. Якщо вона цього не зробить, вони зобов'язані оголосити їй війну.\n\nРешта світу ще не воює, але й миру в ньому немає. Японія з 1937 року веде війну в Китаї і досі б'ється з радянськими військами на Халхин-Голі в Монголії. Італія у квітні захопила Албанію і поки лишається осторонь. Сполучені Штати нейтральні за законом, а Рузвельта стримує ізоляціоністський Конгрес. Чи лишиться війна в Польщі, чи охопить Європу, вирішиться найближчими днями.",
    en: "At dawn on 1 September 1939 Germany invades Poland. The old battleship Schleswig-Holstein opens fire on the Polish depot at Westerplatte in Danzig, the Luftwaffe bombs airfields and towns, and German armies cross the border from the west, from East Prussia and from Slovakia. Hitler claims that Poland struck first, pointing to staged incidents such as the raid on the Gleiwitz radio station.\n\nA week earlier, on 23 August, Germany and the Soviet Union signed a pact of non-aggression; its secret protocol divides Eastern Europe between them, and the Red Army waits on Poland's eastern border. Britain and France have guaranteed Poland's independence and demand that Germany withdraw. If it does not, they are bound to declare war.\n\nThe rest of the world is not yet at war, but far from at peace. Japan has been fighting in China since 1937 and is still battling the Soviet army at Khalkhin Gol in Mongolia. Italy took Albania in April and stays out for now. The United States is neutral by law, and Roosevelt is held back by an isolationist Congress. Whether the war stays in Poland or spreads across Europe will be settled within days.",
  },
  briefing: {
    ru: "1 сентября 1939 года. Германия напала на Польшу. Неделю назад Берлин и Москва подписали пакт о ненападении с секретным протоколом о разделе Восточной Европы. Великобритания и Франция дали Польше гарантии, но не готовы к войне. Япония третий год воюет в Китае и только что проиграла бои на Халхин-Голе. США держатся нейтралитета. Мир ещё можно повернуть – в любую сторону.",
    uk: "1 вересня 1939 року. Німеччина напала на Польщу. Тиждень тому Берлін і Москва підписали пакт про ненапад із секретним протоколом про поділ Східної Європи. Велика Британія та Франція дали Польщі гарантії, але не готові до війни. Японія третій рік воює в Китаї й щойно програла бої на Халхин-Голі. США тримаються нейтралітету. Світ ще можна повернути – в будь-який бік.",
    en: "1 September 1939. Germany has invaded Poland. A week ago Berlin and Moscow signed a non-aggression pact with a secret protocol dividing Eastern Europe. Britain and France have guaranteed Poland but are not ready for war. Japan is in its third year of war in China and has just lost the battles at Khalkhin Gol. The United States stays neutral. The world can still be turned – either way.",
  },
  context: `Date: 1 September 1939. At 04:45 Germany invaded Poland (Fall Weiss) after the staged Gleiwitz incident; the battleship Schleswig-Holstein shelled Westerplatte. Danzig declared its return to the Reich.
On 23 August the Molotov–Ribbentrop non-aggression pact was signed; its secret protocol splits Poland along the Narew–Vistula–San and assigns Finland, Estonia, Latvia and Bessarabia to the Soviet sphere, Lithuania to Germany's.
Britain (PM Neville Chamberlain) and France (PM Édouard Daladier) guaranteed Poland in March 1939; the Anglo-Polish mutual assistance agreement was signed 25 August. Both mobilise but their armies are not ready for an offensive; the French rely on the Maginot Line.
Germany already annexed Austria (March 1938) and the Sudetenland (October 1938), occupied Bohemia-Moravia as a protectorate and made Slovakia a client state (March 1939), and took Memel. On the map the Czech lands are German-held (the Protectorate), Slovakia is its own client state that joins the attack on Poland, and Carpatho-Ukraine belongs to Hungary. Italy annexed Albania in April 1939, is bound to Germany by the Pact of Steel (May 1939) but declares "non-belligerence". Spain's civil war ended in April with Franco's victory. Hungary and Romania hesitate.
The USSR is fighting Japan at Khalkhin Gol in Mongolia (Zhukov's offensive of 20 August has encircled the Japanese 6th Army; ceasefire comes 15 September in real history). Japan has been at war with China since July 1937 and holds the coast and Manchukuo; Chiang Kai-shek's government sits in Chongqing; Mao Zedong's Communists, allies of the Kuomintang since 1937 in a United Front that is more a truce than an alliance, govern the Shaan–Gan–Ning Border Region from Yan'an, and their Eighth Route Army holds the countryside of Hebei and Shanxi behind the Japanese lines.
The United States (Roosevelt) is bound by the Neutrality Acts; public opinion is isolationist.
Real history for reference: Britain and France declare war on 3 September; the USSR invades eastern Poland on 17 September; Warsaw falls 28 September; the USSR attacks Finland in November; Germany attacks Denmark and Norway in April 1940 and France in May 1940. Clashes between the two Chinese armies grow through 1939 and 1940, and the New Fourth Army Incident of January 1941 all but ends the United Front. None of this is fixed.`,
  aliases: {
    "united-kingdom": "uk",
    "united-kingdom-of-great-britain-and-ireland": "uk",
    "empire-of-japan": "japan",
    "united-states": "usa",
    "union-of-south-africa": "south-africa",
    "chinese-warlords": "china",
    siam: "thailand",
    "gambia-the": "uk",
  },
  owners: {
    czechoslovakia: "germany",
    albania: "italy",
    libya: "italy",
    israel: "uk",
    "yemen-uk": "yemen",
    "mesopotamia-gb": "iraq",
    "muscat-and-oman": "oman",
    qatar: "uk",
    "trucial-oman": "uk",
    brunei: "uk",
    ceylon: "uk",
    "sierra-leone": "uk",
    guyana: "uk",
    belize: "uk",
    jamaica: "uk",
    trinidad: "uk",
    bahamas: "uk",
    "turks-and-caicos-islands": "uk",
    "antigua-and-barbuda": "uk",
    barbados: "uk",
    dominica: "uk",
    grenada: "uk",
    montserrat: "uk",
    anguilla: "uk",
    "saint-kitts-and-nevis": "uk",
    "saint-lucia": "uk",
    "saint-vincent-and-the-grenadines": "uk",
    malawi: "uk",
    "gambia-the": "uk",
    fiji: "uk",
    tonga: "uk",
    "dominion-of-newfoundland": "uk",
    sudan: "uk",
    laos: "france",
    cambodia: "france",
    "cochin-china": "france",
    "french-somaliland": "france",
    togo: "france",
    "french-guiana": "france",
    martinique: "france",
    guadeloupe: "france",
    "saint-martin": "france",
    "saint-barthelemy": "france",
    "wallis-and-futuna-islands": "france",
    tunisia: "france",
    suriname: "netherlands",
    "netherlands-antilles": "netherlands",
    "guinea-bissau": "portugal",
    burundi: "belgium",
    "puerto-rico": "usa",
    "american-samoa": "usa",
    "united-states-virgin-islands": "usa",
    samoa: "new-zealand",
    niue: "new-zealand",
    xinjiang: "china",
  },
  // March 1939: the Slovak State under German protection, Carpatho-Ukraine
  // taken by Hungary, Memel by Germany. The rest of the Czech lands are the
  // German Protectorate (the czechoslovakia polygon above).
  provinceOwners: {
    // Danzig: Gauleiter Forster proclaimed it part of the Reich on the morning of 1 September 1939, and the Reichstag's law
    // of that day made it so (https://de.wikipedia.org/wiki/Freie_Stadt_Danzig). On the eve the Senate had made Forster its
    // head of state (23 August). A week before, the Free City is its own state (the eve's start below).
    "pl-danzig": "germany",
    "sk-bratislava": "slovakia",
    "sk-trnava": "slovakia",
    "sk-trencin": "slovakia",
    "sk-nitra-p2": "slovakia",
    "sk-zilina": "slovakia",
    "sk-banska-bystrica": "slovakia",
    "sk-presov": "slovakia",
    "sk-kosice": "slovakia",
    "ua-zakarpattia": "hungary",
    "lt-klaipeda": "germany",
    // Islands the source gives to a neighbour: the Riau Islands were Dutch,
    // Ceuta and Melilla Spanish, Madeira and the Azores Portuguese, Lesbos
    // and Chios Greek, Saaremaa Estonian, the Chatham and Kermadec Islands
    // New Zealand's, Macquarie Australia's, Bouvet Norway's, Annobón Spain's,
    // San Andrés Colombia's; Perlis was British, Rason Japanese.
    "id-riau-islands": "netherlands",
    "es-ceuta": "spain",
    "es-melilla": "spain",
    "pt-madeira": "portugal",
    "pt-azores": "portugal",
    "gr-north-aegean": "greece",
    "ee-saare": "estonia",
    "nz-chatham-islands": "new-zealand",
    "nz-kermadec-islands": "new-zealand",
    "au-macquarie-island": "australia",
    "no-bouvet-island": "norway",
    "gq-annobon": "spain",
    "co-archipelago-of-saint-andrews": "colombia",
    "my-perlis": "uk",
    "kp-rason": "japan",
    // A sliver of Iranian Azerbaijan that the same Sèvres-era layer gives to the USSR.
    "ir-west-azerbaijan-p2": "iran",
    // Manchukuo, Japan's puppet empire under Puyi: the source draws Manchuria as Japan's own. Kwantung at Dairen and Port Arthur
    // was Japan's leased territory. The source's Manchuria stops short of the west: Jehol (Chengde, Chifeng; taken in February
    // and March 1933) and the banners of the Juu Uda league and Horqin (Bairin, Kailu) were Manchukuo's too; Xilingol was
    // Mengjiang's, Japan's other client: China's land, held by Japan (below).
    "cn-heilongjiang": "manchukuo",
    "cn-jilin": "manchukuo",
    "cn-liaoning": "manchukuo",
    "cn-inner-mongolia-p2": "manchukuo",
    "cn-liaoning-dalian": "japan",
    "cn-hebei-chengde": "manchukuo",
    // The rest of Chengde prefecture north of the Great Wall, which the source gives to China: Weichang, Fengning and Pingquan were Jehol too ("Jehol Province ... was subsequently annexed by the Empire of Manchukuo":
    // Wikipedia, Rehe Province, after Operation Nekka of 21 January 1933). The part at the wall (Songlingcun, Kuancheng and Qianxi) stays China's.
    "cn-hebei-hebei-north-east": "manchukuo",
    "cn-hebei-hebei-north-east-hebei": "manchukuo",
    "cn-hebei-hebei-north-east-hebei-north-east": "manchukuo",
    "cn-inner-mongolia-chifeng": "manchukuo",
    "cn-inner-mongolia-baarin-left-banner": "manchukuo",
    "cn-inner-mongolia-tongliao-p2": "manchukuo",
    // Slivers the finer map cuts along the source's loose borders: Jehol was Manchukuo's from 1933, Erigavo in British
    // Somaliland, the Isan bank of the Mekong Thai, Qasr-e Shirin Iranian, Nuevo Laredo Mexican, the Altai rim of
    // Xinjiang Chinese, the Rub' al Khali Saudi, the Dniester bank of Khmelnytskyi with the rest of the province.
    "cn-liaoning-chaoyang-p2": "manchukuo",
    "cn-liaoning-liaoning-west": "manchukuo",
    "cn-liaoning-lingyuan": "manchukuo",
    "sol-somaliland-erigavo-p2": "uk",
    "th-ubon-ratchathani-p2": "thailand",
    "th-nakhon-phanom-p2": "thailand",
    "ir-kermanshah-qasr-e-shirin-p2": "iran",
    "mx-tamaulipas-laredo-p2": "mexico",
    "cn-xinjiang-koktokay-p2": "china",
    "sa-eastern-rub-al-khali-eastern-p2": "saudi-arabia",
    "sa-eastern-rub-al-khali-eastern-south-east-p2": "saudi-arabia",
    "ua-khmelnytskyi-kamianets-podilskyi-p3": "poland",
    // Island territories the 1938 source draws with the United States: Bermuda and the Virgin Islands British, the Cook Islands New
    // Zealand's, the Gilbert Islands British, French Polynesia French, Palau Japan's (the South Seas Mandate), the Spratlys Japan's since
    // March 1939. Guam is American in the source already.
    bm: "uk",
    ck: "new-zealand",
    ki: "uk",
    pf: "france",
    vg: "uk",
    pw: "japan",
    pga: "japan",
    // Saint-Pierre and Miquelon were French; the source draws them with Newfoundland, which Britain governs by commission since 1934.
    pm: "france",
    // Saint Helena was British, not South African, São Tomé and Príncipe Portuguese, not French; the Carolines and the Marshalls were
    // Japan's South Seas Mandate, which the source gives to Australia and Britain (Nauru, a mandate of the British Empire, is left as drawn).
    sh: "uk",
    st: "portugal",
    fm: "japan",
    mh: "japan",
    // Portuguese and French India, which the source draws as British (as in 1914.ts: only Goa, Dadra and Nagar Haveli and Puducherry are
    // provinces of their own).
    "in-goa": "portugal",
    "in-dadra-and-nagar-haveli-and-daman-and-diu": "portugal",
    "in-puducherry": "france",
    // Colonies the source gives to the wrong power: the Seychelles and Mauritius were British, the Comoros French, Cape Verde Portuguese.
    sc: "uk",
    mu: "uk",
    km: "france",
    cv: "portugal",
    // The north of Bhutan's Gasa district (Laya and Lunana), which the source draws with Tibet; it lies inside the line Bhutan administers.
    "bt-gasa-p2": "bhutan",
    // Aden and its protectorates were British; the Southern Cameroons (the north-west and south-west of the map's Cameroon) a British
    // mandate run from Nigeria; Tan-Tan and the Tarfaya strip (Cape Juby) the south of Spanish Morocco, not French.
    ...Object.fromEntries(ADEN.map((id) => [id, "uk"])),
    "cm-northwest": "uk",
    "cm-southwest": "uk",
    "ma-guelmim-es-semara-tan-tan-p2": "spain",
    // The Spanish zone of Morocco (Tetouan, with Tangier's international zone inside it), which the source draws French.
    "ma-tangier-tetouan": "spain",
    // East Prussia's Warmia and Masuria (Allenstein, Elbing, Lyck), which the source draws Polish: German from 1871 to 1945.
    "pl-warmian-masurian-voivodeship": "germany",
    "pl-warmian-masurian-voivodeship-e-k": "germany",
    // The slivers the source cuts off Colombia (drawn Panamanian) and Guatemala (drawn Mexican); both hold in 1933 too.
    "co-col-99": "colombia",
    "gt-peten-p2": "guatemala",
  },
  // The Solomon Islands and Kuwait were British protectorates; the source
  // draws the first with the New Hebrides and Australia, the second with Iraq.
  // It also draws Turkey within the Sèvres lines of 1920 — the east Soviet,
  // the south-east French, Smyrna Greek — while the Treaty of Lausanne gave
  // it its present land, and Hatay joined in June 1939.
  modernOwners: {
    // The Kingdom of Iceland, sovereign since 1 December 1918 in a personal union with Denmark, which ran its foreign affairs
    // under the Act of Union (Sambandslögin); the source draws it Danish.
    ISL: "iceland",
    SLB: "uk",
    KWT: "uk",
    // Liechtenstein, which the source draws with Germany, was independent.
    LIE: "liechtenstein",
    // Malta, which the source draws Italian, was a British colony; Imam Yahya's Yemen, which it draws Saudi, a kingdom of its own (Aden
    // and its protectorates below).
    MLT: "uk",
    YEM: "yemen",
    TUR: "turkey",
    // Borneo's north rim, which the finer map cuts off with British Malaya, and every Dutch island.
    IDN: "netherlands",
    // Macau, which the source draws with the warlords' China, was Portuguese (until December 1999).
    MAC: "portugal",
    // Norfolk Island, which the source draws with New Caledonia, was an Australian territory. Nauru, which it draws British, a mandate of
    // the British Empire that Australia administered (it named the administrator). The US naval base at Guantánamo, leased from Cuba since
    // 1903, which the source draws Cuban.
    NFK: "australia",
    NRU: "australia",
    USG: "usa",
    // Small territories the source draws with a neighbour or another power: Aruba and Sint Maarten Dutch, British islands and Bahrain,
    // Ashmore and Cartier Australian (the 1931 order in council took effect with Australia's acceptance in 1933-34), Clipperton French
    // by the arbitral award of 28 January 1931, Portuguese Timor, the American Pacific islands.
    ABW: "netherlands",
    ATC: "australia",
    BHR: "uk",
    CLP: "france",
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
    // Mandates, protectorates and colonies the source draws wrongly or in part: Transjordan (a British mandate, drawn Iraqi), the Trucial
    // States, Oman, South West Africa and Nyasaland whole (slivers drawn Portuguese or Omani), the New Hebrides British as in 1914 and
    // 1950 (a British and French condominium).
    JOR: "uk",
    ARE: "uk",
    OMN: "oman",
    NAM: "south-africa",
    MWI: "uk",
    VUT: "uk",
  },
  // Japan's occupation of China on 1 September 1939 (the provinces stay China's, the holder is Japan; Manchukuo is its own above): Beijing,
  // Tianjin, Hebei, Shanghai and Jiangsu (Nanjing) held; a front through the provinces where it held the cities and railways and the
  // countryside was fought over (estimates, in per cent of the province).
  provinceControllers: {
    // Chengde, Jehol's capital, and the rest of its prefecture north of the Great Wall are Manchukuo's, not occupied China.
    "cn-hebei-chengde": "manchukuo",
    "cn-hebei-hebei-north-east": "manchukuo",
    "cn-hebei-hebei-north-east-hebei": "manchukuo",
    "cn-hebei-hebei-north-east-hebei-north-east": "manchukuo",
    "cn-beijing": "japan",
    "cn-tianjin": "japan",
    "cn-hebei": "japan",
    "cn-shanghai": "japan",
    "cn-jiangsu": "japan",
    // Mengjiang, Japan's other client, holds Chahar and the east of Suiyuan on 1 September 1939, the day the Mongol United Autonomous Government merges with the South Chahar and North Shanxi governments into the
    // Mengjiang United Autonomous Government (Wikipedia, Mengjiang). The land stays China's (the Wang Jingwei regime takes the sovereignty only in 1940), so the holder is Japan, as with the rest of the occupied north. The key
    // names Hohhot and every part of the standard province without a key of its own: Baotou, Bayan Obo, Jining and Xilingol (Xilinhot, Erenhot, the Gobi south of them) are held; the parts below are not. The west of Suiyuan stays
    // China's: Wuyuan holds against the Japanese attacks of 1940 (Wikipedia, Battle of West Suiyuan, January to February 1940, a Chinese victory; Battle of Wuyuan, March to April 1940), and Alxa and the Gobi west are beyond Suiyuan.
    // Arxan (cn-inner-mongolia-arxan, 23,331 km², the strip the finer map cuts west of Manchukuo's arxan-p2) is left China's: the sources read put the town of Arshan (Halun Arshan, the end of the Paichengtzu–Arshaan railway) in Manchuria,
    // which arxan-p2 already is, but none places this strip in Manchukuo's Xing'an provinces; it lies on the Xilingol side of the source's border, near East Ujimqin Banner (Pacific Wrecks, Arshaan; Wikipedia, Hinggan League, East Ujimqin Banner).
    "cn-inner-mongolia": "japan",
    "cn-inner-mongolia-wuhai": "china",
    "cn-inner-mongolia-hanggin-rear-banner": "china",
    "cn-inner-mongolia-alxa-left-banner": "china",
    "cn-inner-mongolia-gobi-desert-inner-mongolia-west": "china",
    "cn-inner-mongolia-gobi-desert-inner-mongolia-west-2": "china",
    "cn-inner-mongolia-gobi-desert-inner-mongolia": "china",
    "cn-inner-mongolia-arxan": "china",
    "cn-inner-mongolia-chifeng": "manchukuo",
    "cn-inner-mongolia-baarin-left-banner": "manchukuo",
    "cn-inner-mongolia-tongliao-p2": "manchukuo",
    // The Communists' Shaan-Gan-Ning Border Region round Yan'an, by the fine map's parts (an estimate of its edge, erring small): allies of China in the United Front, so no front with it.
    "cn-shaanxi-yan-an": "ccp",
    "cn-shaanxi-wayaobu": "ccp",
    "cn-shaanxi-loess-plateau-shaanxi-north": "ccp",
    "cn-shaanxi-loess-plateau-shaanxi-north-2": "ccp",
    "cn-shaanxi-loess-plateau-shaanxi-north-3": "ccp",
    "cn-shaanxi-loess-plateau-shaanxi-north-west": "ccp",
    "cn-gansu-qingyang": "ccp",
    "cn-ningxia-loess-plateau-ningxia": "ccp",
  },
  provinceContested: {
    "cn-shandong": "japan",
    "cn-shanxi": "japan",
    "cn-henan": "japan",
    "cn-anhui": "japan",
    "cn-zhejiang": "japan",
    "cn-hubei": "japan",
    "cn-jiangxi": "japan",
    "cn-guangdong": "japan",
    "cn-hainan": "japan",
    "cn-hebei": "ccp",
  },
  provinceHeld: {
    "cn-shandong": 75,
    "cn-shanxi": 50,
    "cn-henan": 40,
    "cn-anhui": 40,
    "cn-zhejiang": 25,
    "cn-hubei": 45,
    "cn-jiangxi": 25,
    "cn-guangdong": 30,
    "cn-hainan": 70,
    "cn-hebei": 30,
  },
  countries: {
    germany: {
      name: { ru: "Германия", uk: "Німеччина", en: "Germany" },
      color: "#6f7277",
      leader: "Führer Adolf Hitler",
      government: { ru: "Национал-социалистическая диктатура", uk: "Націонал-соціалістична диктатура", en: "National Socialist dictatorship" },
      stats: { stability: 80, economy: 75, military: 90 },
    },
    poland: {
      name: { ru: "Польша", uk: "Польща", en: "Poland" },
      color: "#d27b93",
      leader: "President Ignacy Mościcki; Marshal Edward Rydz-Śmigły",
      government: { ru: "Авторитарная республика (санация)", uk: "Авторитарна республіка (санація)", en: "Authoritarian republic (Sanation)" },
      stats: { stability: 60, economy: 40, military: 45 },
    },
    uk: {
      name: { ru: "Великобритания", uk: "Велика Британія", en: "United Kingdom" },
      color: "#d0666b",
      leader: "King George VI; PM Neville Chamberlain",
      government: { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" },
      stats: { stability: 70, economy: 85, military: 65 },
      // The Army's reservists called up on 24 August; the complete mobilisation of the Navy, Army and Air Force ordered on
      // the morning of 1 September (Chamberlain in the Commons, HC Deb 1 September 1939; en.wikipedia, "Timeline of the
      // United Kingdom home front during the Second World War"), the Territorial Army embodied the same day.
      mobilising: "1939-09-01",
    },
    france: {
      name: { ru: "Франция", uk: "Франція", en: "France" },
      color: "#4a72b8",
      leader: "President Albert Lebrun; PM Édouard Daladier",
      government: { ru: "Третья республика", uk: "Третя республіка", en: "Third Republic" },
      stats: { stability: 50, economy: 65, military: 70 },
      // General mobilisation decreed by the Council of Ministers on 1 September, from midnight on the 2nd, after the fortress
      // reservists of 24 August and the "couverture générale" of 27 August (fr.wikipedia, "Mobilisation française de 1939";
      // en.wikipedia, "Maurice Gamelin").
      mobilising: "1939-09-01",
    },
    ussr: {
      name: { ru: "СССР", uk: "СРСР", en: "Soviet Union" },
      color: "#a3292c",
      leader: "General Secretary Joseph Stalin; Premier Vyacheslav Molotov",
      government: { ru: "Однопартийное коммунистическое государство", uk: "Однопартійна комуністична держава", en: "One-party communist state" },
      stats: { stability: 65, economy: 60, military: 75 },
    },
    italy: {
      name: { ru: "Италия", uk: "Італія", en: "Italy" },
      color: "#5a9d55",
      leader: "Duce Benito Mussolini; King Victor Emmanuel III",
      government: { ru: "Фашистская диктатура", uk: "Фашистська диктатура", en: "Fascist dictatorship" },
      stats: { stability: 60, economy: 50, military: 50 },
    },
    japan: {
      name: { ru: "Японская империя", uk: "Японська імперія", en: "Empire of Japan" },
      color: "#e6d6a6",
      leader: "Emperor Hirohito; PM Nobuyuki Abe",
      government: { ru: "Милитаристская монархия", uk: "Мілітаристська монархія", en: "Militarist monarchy" },
      stats: { stability: 65, economy: 60, military: 70 },
    },
    usa: {
      name: { ru: "США", uk: "США", en: "United States" },
      color: "#6680c2",
      leader: "President Franklin D. Roosevelt",
      government: { ru: "Федеративная республика", uk: "Федеративна республіка", en: "Federal republic" },
      stats: { stability: 70, economy: 85, military: 35 },
    },
    china: {
      name: { ru: "Китайская Республика", uk: "Китайська Республіка", en: "Republic of China" },
      color: "#cf3d2e",
      leader: "Generalissimo Chiang Kai-shek",
      // Nanking, the capital since 18 April 1928 (Japan's since 13 December 1937); the government sat at Chungking, its
      // wartime capital since 20 November 1937 (en.wikipedia.org/wiki/Nanjing_decade, /Chongqing#Republic_of_China).
      capital: [118.8, 32.05],
      seat: [106.55, 29.56],
      government: { ru: "Однопартийное правление Гоминьдана", uk: "Однопартійне правління Гоміньдану", en: "Kuomintang one-party rule" },
      stats: { stability: 30, economy: 25, military: 40 },
    },
    spain: {
      name: { ru: "Испания", uk: "Іспанія", en: "Spain" },
      color: "#d9ab45",
      leader: "Caudillo Francisco Franco",
      government: { ru: "Франкистская диктатура", uk: "Франкістська диктатура", en: "Francoist dictatorship" },
      stats: { stability: 40, economy: 20, military: 30 },
    },
    hungary: {
      name: { ru: "Венгрия", uk: "Угорщина", en: "Hungary" },
      color: "#9fb06a",
      leader: "Regent Miklós Horthy; PM Pál Teleki",
      government: { ru: "Регентство", uk: "Регентство", en: "Regency" },
      stats: { stability: 55, economy: 35, military: 30 },
    },
    romania: {
      name: { ru: "Румыния", uk: "Румунія", en: "Romania" },
      color: "#d8bd46",
      leader: "King Carol II; PM Armand Călinescu",
      government: { ru: "Королевская диктатура", uk: "Королівська диктатура", en: "Royal dictatorship" },
      stats: { stability: 40, economy: 40, military: 35 },
    },
    finland: {
      name: { ru: "Финляндия", uk: "Фінляндія", en: "Finland" },
      color: "#e3dfd0",
      leader: "President Kyösti Kallio; Marshal Carl Gustaf Mannerheim",
      government: { ru: "Республика", uk: "Республіка", en: "Republic" },
      stats: { stability: 70, economy: 40, military: 30 },
    },
    turkey: {
      name: { ru: "Турция", uk: "Туреччина", en: "Turkey" },
      color: "#4f9a8c",
      leader: "President İsmet İnönü",
      government: { ru: "Однопартийная республика", uk: "Однопартійна республіка", en: "One-party republic" },
      stats: { stability: 65, economy: 35, military: 40 },
    },
    yugoslavia: {
      name: { ru: "Югославия", uk: "Югославія", en: "Yugoslavia" },
      color: "#8873b3",
      leader: "Prince Regent Paul",
      government: { ru: "Королевство (регентство)", uk: "Королівство (регентство)", en: "Kingdom under a regency" },
      stats: { stability: 40, economy: 30, military: 35 },
    },
    greece: {
      name: { ru: "Греция", uk: "Греція", en: "Greece" },
      color: "#79a9d4",
      leader: "King George II; PM Ioannis Metaxas",
      government: { ru: "Диктатура 4 августа", uk: "Диктатура 4 серпня", en: "4th of August Regime" },
      stats: { stability: 50, economy: 25, military: 30 },
    },
    netherlands: {
      name: { ru: "Нидерланды", uk: "Нідерланди", en: "Netherlands" },
      color: "#e38b3f",
      leader: "Queen Wilhelmina; PM Dirk Jan de Geer",
      government: { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" },
      stats: { stability: 70, economy: 60, military: 20 },
      // General mobilisation of all its forces on 28 August 1939 (German invasion of the Netherlands, en.wikipedia, read 12
      // December 2026): the army of the start is mobilised, and ready by May 1940 (engine/warMeans.ts readiness).
      mobilising: "1939-08-28",
    },
    belgium: {
      name: { ru: "Бельгия", uk: "Бельгія", en: "Belgium" },
      color: "#e0c855",
      leader: "King Leopold III; PM Hubert Pierlot",
      government: { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" },
      stats: { stability: 60, economy: 55, military: 25 },
    },
    sweden: {
      name: { ru: "Швеция", uk: "Швеція", en: "Sweden" },
      color: "#5a97c9",
      leader: "King Gustaf V; PM Per Albin Hansson",
      government: { ru: "Конституционная монархия", uk: "Конституційна монархія", en: "Constitutional monarchy" },
      stats: { stability: 75, economy: 60, military: 25 },
    },
    lithuania: {
      name: { ru: "Литва", uk: "Литва", en: "Lithuania" },
      color: "#c2c34f",
      leader: "President Antanas Smetona",
      government: { ru: "Авторитарная республика", uk: "Авторитарна республіка", en: "Authoritarian republic" },
      stats: { stability: 55, economy: 25, military: 15 },
    },
    canada: {
      name: { ru: "Канада", uk: "Канада", en: "Canada" },
      color: "#c44f4f",
      leader: "PM William Lyon Mackenzie King",
      government: COMMONWEALTH_DOMINION,
      stats: { stability: 70, economy: 60, military: 15 },
    },
    australia: {
      name: { ru: "Австралия", uk: "Австралія", en: "Australia" },
      color: "#d88a5a",
      leader: "PM Robert Menzies",
      government: COMMONWEALTH_DOMINION,
      stats: { stability: 70, economy: 50, military: 15 },
    },
    "new-zealand": {
      name: { ru: "Новая Зеландия", uk: "Нова Зеландія", en: "New Zealand" },
      color: "#4f8a8a",
      leader: "PM Michael Joseph Savage",
      government: COMMONWEALTH_DOMINION,
      stats: { stability: 75, economy: 40, military: 10 },
    },
    "south-africa": {
      name: { ru: "Южно-Африканский Союз", uk: "Південно-Африканський Союз", en: "Union of South Africa" },
      color: "#c48a5a",
      leader: "PM J. B. M. Hertzog",
      government: COMMONWEALTH_DOMINION,
      stats: { stability: 45, economy: 45, military: 10 },
    },
    slovakia: {
      name: { ru: "Словакия", uk: "Словаччина", en: "Slovak Republic" },
      color: "#8aa6d6",
      leader: "President Jozef Tiso",
      government: { ru: "Однопартийное государство под защитой Германии", uk: "Однопартійна держава під захистом Німеччини", en: "One-party state under German protection" },
      stats: { stability: 50, economy: 20, military: 15 },
    },
    mongolia: {
      name: { ru: "Монгольская Народная Республика", uk: "Монгольська Народна Республіка", en: "Mongolian People's Republic" },
      color: "#9a78b8",
      leader: "PM Khorloogiin Choibalsan",
      government: { ru: "Советский сателлит", uk: "Радянський сателіт", en: "Soviet satellite" },
      stats: { stability: 50, economy: 10, military: 15 },
    },
    // Puyi has been Emperor Kangde since 1 March 1934 and Zhang Jinghui prime minister since May 1935; the Kwantung Army and
    // Japanese vice-ministers run the state.
    manchukuo: {
      name: { ru: "Маньчжоу-го", uk: "Маньчжоу-го", en: "Manchukuo" },
      color: "#c9b26a",
      leader: "Emperor Aisin-Gioro Puyi; PM Zhang Jinghui",
      government: { ru: "Марионеточная империя Квантунской армии", uk: "Маріонеткова імперія Квантунської армії", en: "Puppet empire of the Kwantung Army" },
      stats: { stability: 35, economy: 15, military: 12 },
    },
    // Neutral and unarmed under the Act of Union of 1918; the national government of Hermann Jónasson since April 1939.
    iceland: {
      name: { ru: "Королевство Исландия", uk: "Королівство Ісландія", en: "Kingdom of Iceland" },
      color: "#86abd8",
      leader: "King Christian X; PM Hermann Jónasson",
      government: {
        ru: "Конституционная монархия в личной унии с Данией",
        uk: "Конституційна монархія в особистій унії з Данією",
        en: "Constitutional monarchy in personal union with Denmark",
      },
      stats: { stability: 70, economy: 2, military: 0 },
    },
    ccp: {
      name: { ru: "Коммунисты Китая (пограничные районы)", uk: "Комуністи Китаю (прикордонні райони)", en: "Chinese Communists (border regions)" },
      color: "#c0302a",
      leader: "Chairman Mao Zedong; Commander Zhu De",
      government: { ru: "Коммунистические базы в едином фронте против Японии", uk: "Комуністичні бази в єдиному фронті проти Японії", en: "Communist base areas in the United Front against Japan" },
      stats: { stability: 75, economy: 1, military: 10 },
      // Yan'an, the Communists' seat from January 1937 (en.wikipedia.org/wiki/Yan%27an#History).
      seat: [109.49, 36.6],
      dormant: true,
    },
  },
  // Britain's garrison in Egypt under the treaty of 1936, which allowed no more than 10,000 soldiers and 400 pilots in
  // peacetime and more in a war (en.wikipedia.org/wiki/Anglo-Egyptian_treaty_of_1936, revision 1388708614). By 28 August
  // 1939 the Armoured Division stood at Matruh and Maaten Baggush, the Cairo Brigade held Matruh itself, troops for
  // Alexandria and the Canal were in position and the 18th Infantry Brigade was in reserve at Abbassia, Cairo (Playfair,
  // The Mediterranean and Middle East I, ch. III). At the establishments Playfair gives (ch. V: an armoured division
  // 9,634, an infantry brigade 2,525) the three formations make 14,684 [est.: the troops at Alexandria and the Canal are
  // not counted, and the formations were not complete]; Wavell had some 36,000 men in Egypt by June 1940 (ch. V). Britain
  // fought Italy from Egypt from June 1940 while Egypt stayed out of the war until February 1945: a base.
  garrisons: [
    {
      by: "uk",
      in: "egypt",
      troops: 14.7,
      regions: ["eg-matrouh", "eg-alexandria", "eg-cairo", "eg-ismailia", "eg-port-said", "eg-suez"],
      base: true,
      name: { en: "British Troops in Egypt", ru: "Британские войска в Египте", uk: "Британські війська в Єгипті" },
      source: "https://www.ibiblio.org/hyperwar/UN/UK/UK-Med-I/UK-Med-I-3.html and UK-Med-I-5.html (read 13 December 2026)",
    },
  ],
  wars: [
    {
      id: "invasion-of-poland",
      name: { ru: "Германо-польская война", uk: "Німецько-польська війна", en: "German invasion of Poland" },
      attackers: ["germany", "slovakia"],
      defenders: ["poland"],
      since: "1939-09-01",
    },
    {
      id: "sino-japanese-war",
      name: { ru: "Японо-китайская война", uk: "Японсько-китайська війна", en: "Second Sino-Japanese War" },
      attackers: ["japan"],
      // The Communists fight Japan beside the Kuomintang in the Second United Front; their clashes come in 1940-41.
      defenders: ["china", "ccp"],
      since: "1937-07-07",
      // In the historical mode China fights for its own land, Manchuria with it (MANCHURIA_1939), never for Japan's home
      // islands, Korea or Formosa. Japan fights to keep occupied China as it holds it on 1 September 1939, under client
      // governments, not annexed: Konoe's statement of 3 November 1938 proclaimed a New Order in East Asia binding Japan,
      // Manchukuo and China; his third, of 22 December, asked China to recognise Manchukuo and to let Japanese troops stay
      // in North China and Inner Mongolia against communism. Wang Jingwei's Reorganized National Government at Nanjing, set
      // up on 30 March 1940 over the occupied provinces, was that order (en.wikipedia.org/wiki/New_Order_in_East_Asia,
      // /Reorganized_National_Government_of_the_Republic_of_China). How a peace leaves them is the engine's. The free mode's
      // war sets its own aims.
      goalHistory: { china: Object.fromEntries(MANCHURIA_1939.map((id) => [id, 100])), ccp: {} },
      keepsHistory: ["japan"],
    },
    {
      id: "khalkhin-gol",
      name: { ru: "Бои на Халхин-Голе", uk: "Бої на Халхин-Голі", en: "Battles of Khalkhin Gol" },
      // Manchukuo's cavalry fought beside the Kwantung Army from the first clash of 11 May.
      attackers: ["japan", "manchukuo"],
      defenders: ["ussr", "mongolia"],
      since: "1939-05-11",
      // Zhukov's August offensive threw the Japanese back to the border Mongolia claimed and stopped there: the ceasefire of
      // 16 September left Manchukuo's land as it was (en.wikipedia.org/wiki/Battles_of_Khalkhin_Gol). Defenders only.
      goal: { ussr: {}, mongolia: {} },
    },
  ],
  alliances: withTreaties([
    {
      id: "league-of-nations",
      kind: "organization",
      name: { ru: "Лига Наций", uk: "Ліга Націй", en: "League of Nations" },
      // Members on 1 September 1939: Germany, Japan, Italy, Spain, Hungary and much of Latin America had left.
      members: [
        "uk", "france", "poland", "ussr", "china", "sweden", "norway", "denmark", "netherlands", "belgium", "switzerland", "finland",
        "estonia", "latvia", "lithuania", "yugoslavia", "romania", "bulgaria", "greece", "turkey", "iran", "iraq", "afghanistan",
        "thailand", "australia", "new-zealand", "canada", "south-africa", "ireland", "portugal", "luxembourg", "egypt", "argentina",
        "uruguay", "bolivia", "colombia", "ecuador", "mexico", "panama", "cuba", "dominican-republic", "haiti", "liberia",
      ],
      since: "1920-01-10",
    },
    {
      id: "pact-of-steel",
      name: { ru: "Стальной пакт", uk: "Сталевий пакт", en: "Pact of Steel" },
      members: ["germany", "italy"],
      since: "1939-05-22",
    },
    {
      id: "slovak-protection",
      kind: "pact",
      name: { ru: "Договор о защите Словакии", uk: "Договір про захист Словаччини", en: "Treaty of Protection (Slovakia)" },
      members: ["germany", "slovakia"],
      since: "1939-03-23",
    },
    {
      id: "polish-guarantee",
      kind: "pact",
      name: { ru: "Англо-французские гарантии Польше", uk: "Англо-французькі гарантії Польщі", en: "Anglo-French guarantee of Poland" },
      members: ["uk", "france", "poland"],
      since: "1939-08-25",
    },
    {
      id: "molotov-ribbentrop",
      kind: "pact",
      name: { ru: "Пакт Молотова – Риббентропа (ненападение)", uk: "Пакт Молотова – Ріббентропа (ненапад)", en: "Molotov–Ribbentrop Pact (non-aggression)" },
      members: ["germany", "ussr"],
      since: "1939-08-23",
      // Hitler told his commanders on 31 Jul 1940 that the Soviet Union would be attacked, 0.9 years after signing; the pact bars
      // a plan for about that long (Wikipedia, Operation Barbarossa: the planning of summer–winter 1940; not re-fetched).
      ban: 0.9,
    },
    {
      id: "commonwealth",
      kind: "organization",
      name: { ru: "Британское Содружество", uk: "Британська Співдружність", en: "British Commonwealth" },
      members: ["uk", "canada", "australia", "new-zealand", "south-africa"],
      since: "1931-12-11",
    },
    {
      id: "soviet-mongolian",
      name: { ru: "Советско-монгольский договор", uk: "Радянсько-монгольський договір", en: "Soviet–Mongolian mutual assistance" },
      members: ["ussr", "mongolia"],
      since: "1936-03-12",
    },
  ], TERMS_1939, TREATIES_1939),
  featured: ["germany", "poland", "uk", "france", "ussr", "italy", "japan", "usa", "china", "finland"],
  // The evening of 25 August: the pact signed, the Anglo-Polish alliance signed, the attack set for dawn and called off.
  variants: {
    eve: {
      startDate: "1939-08-25",
      defaultStep: "week",
      tagline: {
        ru: "Гитлер в последний час отменил завтрашнее нападение на Польшу, и никто не знает, надолго ли.",
        uk: "Гітлер в останню годину скасував завтрашній напад на Польщу, і ніхто не знає, чи надовго.",
        en: "Hitler has called off tomorrow's attack on Poland at the last hour, and nobody knows for how long.",
      },
      story: {
        ru: "Вечером 25 августа 1939 года германская армия стоит вдоль польской границы с приказом наступать на рассвете. За несколько часов на план Гитлера обрушиваются два удара: в Лондоне Британия и Польша подписывают договор о взаимопомощи, а из Рима Муссолини пишет, что Италия к войне не готова. Гитлер отменяет наступление. Приказ догоняет части, уже выдвигающиеся к границе, и мир не знает, как близко подошла война.\n\nДва дня назад в Москве Риббентроп и Молотов к изумлению всего мира подписали договор о ненападении между Германией и Советским Союзом; его секретный протокол делит Польшу и Восточную Европу между ними. Британия и Франция, в марте гарантировавшие независимость Польши, сами вели переговоры со Сталиным. В Вольном городе Данциге, возвращения которого требует Гитлер, нацистский гауляйтер объявлен главой государства, а старый линкор «Шлезвиг-Гольштейн» только что встал там на якорь с визитом вежливости.\n\nБритания и Франция призывают резервистов, Польша тайно мобилизуется, Рузвельт призывает все стороны сохранить мир. Япония, с 1937 года воюющая в Китае, потрясена пактом своего германского друга с Москвой, а её армию тем временем громит наступление Жукова на Халхин-Голе в Монголии. Италия, связанная с Германией Стальным пактом, колеблется. Начнётся ли нападение через несколько дней, будут ли Лондон и Париж воевать всерьёз или найдётся новый Мюнхен, пока не решено.",
        uk: "Увечері 25 серпня 1939 року німецька армія стоїть уздовж польського кордону з наказом наступати на світанку. За кілька годин на план Гітлера падають два удари: у Лондоні Британія і Польща підписують договір про взаємодопомогу, а з Рима Муссоліні пише, що Італія до війни не готова. Гітлер скасовує наступ. Наказ наздоганяє частини, що вже висуваються до кордону, і світ не знає, як близько підійшла війна.\n\nДва дні тому в Москві Ріббентроп і Молотов на подив усього світу підписали договір про ненапад між Німеччиною та Радянським Союзом; його таємний протокол ділить Польщу та Східну Європу між ними. Британія і Франція, які в березні гарантували незалежність Польщі, самі вели переговори зі Сталіним. У Вільному місті Данцигу, повернення якого вимагає Гітлер, нацистського гауляйтера оголошено главою держави, а старий лінкор «Шлезвіг-Гольштейн» щойно став там на якір із візитом ввічливості.\n\nБританія і Франція закликають резервістів, Польща таємно мобілізується, Рузвельт закликає всі сторони зберегти мир. Японія, яка з 1937 року воює в Китаї, приголомшена пактом свого німецького друга з Москвою, а її армію тим часом громить наступ Жукова на Халхин-Голі в Монголії. Італія, пов'язана з Німеччиною Сталевим пактом, вагається. Чи почнеться напад за кілька днів, чи воюватимуть Лондон і Париж усерйоз, чи знайдеться новий Мюнхен, поки не вирішено.",
        en: "On the evening of 25 August 1939 the German army stands along the Polish border, ordered to attack at dawn. Within hours two blows fall on Hitler's plan: in London, Britain and Poland sign a treaty of mutual assistance, and from Rome Mussolini writes that Italy is not ready for war. Hitler calls the attack off. The order races after units already moving up to the border, and the world does not know how close war has come.\n\nTwo days ago in Moscow, Ribbentrop and Molotov signed a pact of non-aggression between Germany and the Soviet Union, to the world's astonishment; its secret protocol divides Poland and Eastern Europe between them. Britain and France, who guaranteed Poland's independence in March, had been negotiating with Stalin themselves. In the Free City of Danzig, whose return Hitler demands, the Nazi Gauleiter has been made head of state, and the old battleship Schleswig-Holstein has just tied up there on a courtesy visit.\n\nBritain and France are calling up reservists, Poland mobilises in secret, and Roosevelt appeals to all sides to keep the peace. Japan, at war in China since 1937, is stunned by its German friend's pact with Moscow, while Zhukov's offensive at Khalkhin Gol in Mongolia is crushing its army. Italy, bound to Germany by the Pact of Steel, hesitates. Whether the attack comes within days, whether London and Paris will truly fight, or whether a new Munich can be found is still open.",
      },
      briefing: {
        ru: "25 августа 1939 года, вечер. На рассвете вермахт должен был перейти польскую границу, но Гитлер отменил наступление: Британия только что подписала союз с Польшей, а Муссолини сообщает, что Италия не готова. Два дня назад Берлин и Москва подписали пакт о ненападении с секретным протоколом о разделе Восточной Европы. Данциг ждёт, Красная армия громит японцев на Халхин-Голе, США держатся нейтралитета. За неделю до войны её ещё можно остановить – или начать на своих условиях.",
        uk: "25 серпня 1939 року, вечір. На світанку вермахт мав перейти польський кордон, але Гітлер скасував наступ: Британія щойно підписала союз із Польщею, а Муссоліні повідомляє, що Італія не готова. Два дні тому Берлін і Москва підписали пакт про ненапад із таємним протоколом про поділ Східної Європи. Данциг чекає, Червона армія громить японців на Халхин-Голі, США тримаються нейтралітету. За тиждень до війни її ще можна зупинити – або почати на своїх умовах.",
        en: "25 August 1939, evening. The Wehrmacht was to cross into Poland at dawn, but Hitler has called the attack off: Britain has just signed an alliance with Poland, and Mussolini says Italy is not ready. Two days ago Berlin and Moscow signed a non-aggression pact with a secret protocol dividing Eastern Europe. Danzig waits, the Red Army is crushing the Japanese at Khalkhin Gol, and the United States stays neutral. A week before the war it can still be stopped – or started on your own terms.",
      },
      context: `Date: Friday 25 August 1939, evening. Germany is not yet at war. Fall Weiss, the attack on Poland, was set for dawn on 26 August: Hitler gave the order at about 15:00 and called it off at about 19:30 after two blows – the Anglo-Polish Agreement of Mutual Assistance was signed in London in the late afternoon, and Mussolini wrote that Italy could not fight without vast deliveries of German war materials. Some units already on the move are hard to stop. Hitler has also made a "last offer" to Britain through Ambassador Nevile Henderson. The Wehrmacht's armies stand on the Polish border, in East Prussia and in Slovakia. Danzig's Senate made Gauleiter Albert Forster head of state on 23 August, and the battleship Schleswig-Holstein arrived in Danzig harbour today on a "courtesy visit". Poland (Marshal Edward Rydz-Śmigły) has called up some reservists in secret; its general mobilisation has not been declared.
On 23 August the Molotov–Ribbentrop non-aggression pact was signed in Moscow; its secret protocol splits Poland along the Narew–Vistula–San and assigns Finland, Estonia, Latvia and Bessarabia to the Soviet sphere, Lithuania to Germany's. The Anglo-French military mission to Moscow has failed.
Britain (PM Neville Chamberlain) and France (PM Édouard Daladier) guaranteed Poland in March 1939; today's Anglo-Polish treaty binds Britain to fight if Poland is attacked. Parliament passed the Emergency Powers Act on 24 August; France is recalling reservists. Neither army is ready for an offensive; the French rely on the Maginot Line. Roosevelt sent appeals for peace to Hitler, President Mościcki and King Victor Emmanuel on 24 August.
Germany already annexed Austria (March 1938) and the Sudetenland (October 1938), occupied Bohemia-Moravia as a protectorate and made Slovakia a client state (March 1939), and took Memel. On the map the Czech lands are German-held (the Protectorate), Slovakia is its own client state, ready to join an attack on Poland, and Carpatho-Ukraine belongs to Hungary. Italy annexed Albania in April 1939 and is bound to Germany by the Pact of Steel (May 1939) but is not ready for war. Spain's civil war ended in April with Franco's victory. Hungary and Romania hesitate.
The USSR is fighting Japan at Khalkhin Gol in Mongolia: Zhukov's offensive of 20 August has encircled the Japanese 23rd Division, which is being destroyed. Japan (PM Kiichirō Hiranuma, whose cabinet wanted an alliance with Germany against the Soviet Union and is stunned by the pact) has been at war with China since July 1937 and holds the coast and Manchukuo; Chiang Kai-shek's government sits in Chongqing; Mao Zedong's Communists, allies of the Kuomintang since 1937 in a United Front that is more a truce than an alliance, govern the Shaan–Gan–Ning Border Region from Yan'an, and their Eighth Route Army holds the countryside of Hebei and Shanxi behind the Japanese lines.
The United States (Roosevelt) is bound by the Neutrality Acts; public opinion is isolationist.
Real history for reference: Hitler set the attack again for 1 September; after the staged Gleiwitz incident Germany invaded Poland at dawn on 1 September, and the same morning Forster proclaimed Danzig part of the Reich, made law by the Reichstag that day, while the Danzig police and the SS-Heimwehr Danzig stormed the Polish post office; Britain and France declared war on 3 September; Hiranuma's cabinet resigned over the pact on 28 August and General Nobuyuki Abe became Prime Minister on 30 August; a ceasefire at Khalkhin Gol came on 15 September; the USSR invaded eastern Poland on 17 September; Warsaw fell on 28 September; the USSR attacked Finland in November. Clashes between the two Chinese armies grow through 1939 and 1940, and the New Fourth Army Incident of January 1941 all but ends the United Front. None of this is fixed.`,
      leaders: {
        japan: "Emperor Hirohito; PM Hiranuma Kiichirō",
      },
      // The Free City of Danzig (Versailles, art. 100–108; under the League's High Commissioner Carl Burckhardt since 1937):
      // the Nazi Senate of Arthur Greiser governs since 1934, and on 23 August the Senate made Gauleiter Albert Forster head of
      // state; Poland keeps its customs, the post office and the depot at Westerplatte. It became part of the Reich only on
      // 1 September, by Forster's proclamation and the Reichstag's law (https://de.wikipedia.org/wiki/Freie_Stadt_Danzig).
      provinceOwners: { "pl-danzig": "danzig" },
      countries: {
        danzig: {
          name: { ru: "Вольный город Данциг", uk: "Вільне місто Данциг", en: "Free City of Danzig" },
          color: "#d4574a",
          leader: "Head of State Albert Forster; Senate President Arthur Greiser",
          government: {
            ru: "Вольный город под защитой Лиги Наций, нацистский сенат",
            uk: "Вільне місто під захистом Ліги Націй, нацистський сенат",
            en: "Free City under the League of Nations, Nazi Senate",
          },
          stats: { stability: 60, economy: 2, military: 1 },
        },
      },
    },
  },
};
