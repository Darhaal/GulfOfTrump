import type { AllianceSeed, Localized } from "../../types";
import { angloPortuguese, L, NONE } from "./shared";

// ---- 28 June 1914

export const TERMS_1914: Record<string, Localized> = {
  entente: L(
    "Not one treaty but three: France and Russia are allies; Britain is bound to each only by agreements on colonies, and to France by naval talks.",
    "Не один договор, а три: Франция и Россия – союзники; Британию с каждой связывают лишь соглашения о колониях, а с Францией – морские переговоры.",
    "Не один договір, а три: Франція й Росія – союзниці; Британію з кожною пов'язують лише угоди про колонії, а з Францією – морські переговори.",
  ),
  "triple-alliance": L(
    "Germany, Austria-Hungary and Italy defend each other if attacked by two great powers; renewed in 1912. Italy is bound only to a defensive war and has secretly promised France neutrality (1902).",
    "Германия, Австро-Венгрия и Италия защищают друг друга при нападении двух великих держав; продлён в 1912 году. Италия обязана лишь к оборонительной войне и тайно обещала Франции нейтралитет (1902).",
    "Німеччина, Австро-Угорщина та Італія захищають одна одну в разі нападу двох великих держав; продовжений 1912 року. Італія зобов'язана лише до оборонної війни й таємно пообіцяла Франції нейтралітет (1902).",
  ),
  "british-empire": L(
    "When the King declares war, the whole Empire is at war; the dominions decide only how much they send.",
    "Когда король объявляет войну, воюет вся империя; доминионы решают лишь, сколько отправить.",
    "Коли король оголошує війну, воює вся імперія; домініони вирішують лише, скільки відправити.",
  ),
  "anglo-japanese": L(
    "If either is attacked in East Asia or India, the other comes to its aid; renewed in 1911 for ten years, a war with the United States excepted.",
    "Если на одну из сторон нападут в Восточной Азии или Индии, другая приходит на помощь; продлён в 1911 году на десять лет, за исключением войны с США.",
    "Якщо на одну зі сторін нападуть у Східній Азії чи Індії, інша приходить на допомогу; продовжений 1911 року на десять років, за винятком війни зі США.",
  ),
};

export const TREATIES_1914: AllianceSeed[] = [
  {
    id: "franco-russian",
    name: L("Franco-Russian Alliance", "Франко-русский союз", "Франко-російський союз"),
    members: ["france", "russia"],
    since: "1894-01-04",
    terms: L(
      "If Germany attacks either, both fight it: France with 1.3 million men, Russia at once with 700,000–800,000. French loans built Russia's strategic railways to the west.",
      "Если Германия нападёт на одну из сторон, воюют обе: Франция – 1,3 миллиона человек, Россия – сразу 700–800 тысяч. На французские займы Россия построила стратегические дороги на запад.",
      "Якщо Німеччина нападе на одну зі сторін, воюють обидві: Франція – 1,3 мільйона людей, Росія – одразу 700–800 тисяч. На французькі позики Росія збудувала стратегічні залізниці на захід.",
    ),
  },
  {
    id: "entente-cordiale",
    kind: "pact",
    name: L("Entente Cordiale", "Сердечное согласие", "Сердечна згода"),
    members: ["uk", "france"],
    since: "1904-04-08",
    terms: L(
      "Colonial quarrels settled – Egypt to Britain, Morocco to France. Since 1912 the French fleet holds the Mediterranean and the British the Channel, but Britain has signed no promise to fight.",
      "Колониальные споры улажены: Египет – Британии, Марокко – Франции. С 1912 года французский флот держит Средиземное море, а британский – Ла-Манш, но обязательства воевать Британия не подписывала.",
      "Колоніальні суперечки владнано: Єгипет – Британії, Марокко – Франції. З 1912 року французький флот тримає Середземне море, а британський – Ла-Манш, але зобов'язання воювати Британія не підписувала.",
    ),
  },
  {
    id: "anglo-russian",
    kind: "pact",
    name: L("Anglo-Russian Convention", "Англо-русское соглашение", "Англо-російська угода"),
    members: ["uk", "russia"],
    since: "1907-08-31",
    terms: L(
      "Persia divided into a Russian north, a British south and a neutral middle; Afghanistan in Britain's sphere, Tibet left to China.",
      "Персия поделена на русский север, британский юг и нейтральную середину; Афганистан – в британской сфере, Тибет оставлен Китаю.",
      "Персію поділено на російську північ, британський південь і нейтральну середину; Афганістан – у британській сфері, Тибет залишено Китаю.",
    ),
  },
  {
    id: "london-1839",
    kind: "pact",
    name: L("Treaty of London (1839)", "Лондонский договор 1839 года", "Лондонський договір 1839 року"),
    members: ["belgium", "uk", "france", "germany", "austria-hungary", "russia", "netherlands"],
    since: "1839-04-19",
    terms: L(
      "The great powers guarantee Belgium's independence and perpetual neutrality; Prussia signed, so Germany is bound by it.",
      "Великие державы гарантируют независимость и вечный нейтралитет Бельгии; Пруссия подписала – значит, связана и Германия.",
      "Великі держави гарантують незалежність і вічний нейтралітет Бельгії; Пруссія підписала – отже, пов'язана й Німеччина.",
    ),
  },
  {
    id: "dual-alliance",
    name: L("Dual Alliance", "Двойственный союз", "Подвійний союз"),
    members: ["germany", "austria-hungary"],
    since: "1879-10-07",
    terms: L(
      "If Russia attacks either, the other comes to its aid with all its forces; if another power attacks, the ally at least stays neutral. The core of the Triple Alliance.",
      "Если Россия нападёт на одну из сторон, другая приходит на помощь всеми силами; если нападёт другая держава – союзник по меньшей мере сохраняет нейтралитет. Ядро Тройственного союза.",
      "Якщо Росія нападе на одну зі сторін, інша приходить на допомогу всіма силами; якщо нападе інша держава – союзник щонайменше зберігає нейтралітет. Ядро Троїстого союзу.",
    ),
  },
  {
    id: "romania-secret",
    name: L("Romania's secret alliance", "Тайный союз Румынии с Центральными державами", "Таємний союз Румунії з Центральними державами"),
    members: ["romania", "austria-hungary", "germany"],
    since: "1883-10-30",
    terms: L(
      "Romania is secretly bound to the Triple Alliance (renewed in 1913) – known only to the king and a few ministers, while the public wants Transylvania from Austria-Hungary.",
      "Румыния тайно связана с Тройственным союзом (продлено в 1913 году) – об этом знают лишь король и несколько министров, а общество мечтает отнять у Австро-Венгрии Трансильванию.",
      "Румунія таємно пов'язана з Троїстим союзом (продовжено 1913 року) – про це знають лише король і кілька міністрів, а суспільство мріє відібрати в Австро-Угорщини Трансильванію.",
    ),
  },
  {
    id: "serbo-greek",
    name: L("Serbo-Greek Alliance", "Сербско-греческий союз", "Сербсько-грецький союз"),
    members: ["serbia", "greece"],
    since: "1913-06-01",
    terms: L(
      "Mutual defence against an attack by Bulgaria, made before the Second Balkan War; Greece reads it as not binding if a great power attacks Serbia.",
      "Взаимная оборона на случай нападения Болгарии, заключена перед Второй Балканской войной; Греция считает, что он не обязывает её, если на Сербию нападёт великая держава.",
      "Взаємна оборона на випадок нападу Болгарії, укладена перед Другою балканською війною; Греція вважає, що він не зобов'язує її, якщо на Сербію нападе велика держава.",
    ),
  },
  // Serbia and Montenegro allied for the First Balkan War in 1912, between the Serbo-Bulgarian treaty of 13 March and
  // Montenegro's declaration of 8 October (en.wikipedia.org/wiki/Balkan_League, oldid 1385896431; the day of signing is
  // not given there, so `since` is the latest it can be). Montenegro kept to it in 1914: its National Assembly voted on 1 August to join the war beside
  // Serbia, and on 6 August two thirds of its army came under the Serbian High Command (R. Raspopović, "Montenegro",
  // 1914-1918-online, 2014).
  {
    id: "serbo-montenegrin",
    name: L("Serbo-Montenegrin Alliance", "Сербско-черногорский союз", "Сербсько-чорногорський союз"),
    members: ["serbia", "montenegro"],
    since: "1912-10-08",
    terms: L(
      "Made for the war on the Ottomans in 1912; two Serb kingdoms that fight side by side, and talk of union.",
      "Заключён для войны с османами в 1912 году; два сербских королевства воюют бок о бок и говорят об объединении.",
      "Укладений для війни з османами 1912 року; два сербські королівства воюють пліч-о-пліч і говорять про об'єднання.",
    ),
  },
  {
    id: "bucharest-1913",
    kind: "pact",
    name: L("Treaty of Bucharest (1913)", "Бухарестский мир 1913 года", "Бухарестський мир 1913 року"),
    members: ["romania", "serbia", "greece", "montenegro", "bulgaria"],
    since: "1913-08-10",
    terms: L(
      "Ended the Second Balkan War: Bulgaria lost most of Macedonia to Serbia and Greece and Southern Dobruja to Romania, and wants them back.",
      "Закончил Вторую Балканскую войну: Болгария потеряла большую часть Македонии в пользу Сербии и Греции и Южную Добруджу в пользу Румынии – и хочет их вернуть.",
      "Завершив Другу балканську війну: Болгарія втратила більшу частину Македонії на користь Сербії та Греції й Південну Добруджу на користь Румунії – і хоче їх повернути.",
    ),
  },
  {
    id: "franco-italian",
    kind: "pact",
    name: L("Franco-Italian Agreement (1902)", "Франко-итальянское соглашение 1902 года", "Франко-італійська угода 1902 року"),
    members: ["france", "italy"],
    since: "1902-11-01",
    terms: L(
      "A secret promise: Italy stays neutral if France is attacked, or goes to war after a provocation – which hollows out its place in the Triple Alliance.",
      "Тайное обещание: Италия сохранит нейтралитет, если на Францию нападут или если Франция начнёт войну после провокации, – это выхолащивает её место в Тройственном союзе.",
      "Таємна обіцянка: Італія збереже нейтралітет, якщо на Францію нападуть або якщо Франція почне війну після провокації, – це вихолощує її місце в Троїстому союзі.",
    ),
  },
  {
    id: "russo-japanese",
    kind: "pact",
    name: L("Russo-Japanese agreements", "Русско-японские соглашения", "Російсько-японські угоди"),
    members: ["russia", "japan"],
    since: "1907-07-30",
    terms: L(
      "After the war of 1904–05 the old enemies divided Manchuria and Inner Mongolia into spheres – the north to Russia, the south to Japan (1907, 1910, 1912).",
      "После войны 1904–1905 годов бывшие враги поделили Маньчжурию и Внутреннюю Монголию на сферы: север – России, юг – Японии (1907, 1910, 1912).",
      "Після війни 1904–1905 років колишні вороги поділили Маньчжурію та Внутрішню Монголію на сфери: північ – Росії, південь – Японії (1907, 1910, 1912).",
    ),
  },
  angloPortuguese(NONE),
];
