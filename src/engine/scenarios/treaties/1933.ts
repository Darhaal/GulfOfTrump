import type { AllianceSeed, Localized } from "../../types";
import { angloPortuguese, L, NONE } from "./shared";

// ---- 30 January 1933

export const TERMS_1933: Record<string, Localized> = {
  "league-of-nations": L(
    "Collective security by the Covenant: members submit their disputes to arbitration or the Council and may answer an aggressor with sanctions. Manchuria is its test: the Assembly is about to judge the Lytton Report, and Japan threatens to leave; the United States and the Soviet Union stay outside.",
    "Коллективная безопасность по Уставу: члены передают споры на арбитраж или в Совет и могут ответить агрессору санкциями. Маньчжурия – её испытание: Ассамблея вот-вот вынесет решение по докладу Литтона, а Япония грозит выйти; США и Советский Союз остаются вне Лиги.",
    "Колективна безпека за Статутом: члени передають суперечки на арбітраж або до Ради й можуть відповісти агресорові санкціями. Маньчжурія – її випробування: Асамблея от-от ухвалить рішення щодо доповіді Літтона, а Японія погрожує вийти; США і Радянський Союз лишаються поза Лігою.",
  ),
  commonwealth: L(
    "The Statute of Westminster (1931) made the dominions equal to Britain under one crown; each decides its own foreign policy. The Irish Free State under de Valera is in an economic war with London over the land annuities.",
    "Вестминстерский статут (1931) уравнял доминионы с Британией под одной короной; каждый сам решает свою внешнюю политику. Ирландское Свободное государство при де Валере ведёт с Лондоном экономическую войну из-за земельных выплат.",
    "Вестмінстерський статут (1931) зрівняв домініони з Британією під однією короною; кожен сам вирішує свою зовнішню політику. Ірландська Вільна держава за де Валери веде з Лондоном економічну війну через земельні виплати.",
  ),
};

export const TREATIES_1933: AllianceSeed[] = [
  {
    id: "locarno",
    kind: "pact",
    name: L("Locarno Treaties", "Локарнские договоры", "Локарнські договори"),
    members: ["germany", "france", "belgium", "uk", "italy"],
    since: "1925-12-01",
    terms: L(
      "Germany, France and Belgium accept their common borders and the demilitarised Rhineland; Britain and Italy guarantee them against whichever side breaks them. Germany's eastern borders are left open.",
      "Германия, Франция и Бельгия признают общие границы и демилитаризованную Рейнскую область; Британия и Италия гарантируют их против той стороны, что их нарушит. Восточные границы Германии оставлены открытыми.",
      "Німеччина, Франція та Бельгія визнають спільні кордони й демілітаризовану Рейнську область; Британія та Італія гарантують їх проти тієї сторони, що їх порушить. Східні кордони Німеччини залишено відкритими.",
    ),
  },
  {
    id: "franco-polish",
    name: L("Franco-Polish Alliance", "Франко-польский союз", "Франко-польський союз"),
    members: ["france", "poland"],
    since: "1921-02-19",
    terms: L(
      "Mutual aid if either is attacked without provocation, with a secret military convention; Piłsudski doubts that France would march.",
      "Взаимная помощь, если одна из сторон подвергнется неспровоцированному нападению, с секретной военной конвенцией; Пилсудский сомневается, что Франция выступит.",
      "Взаємна допомога, якщо одна зі сторін зазнає неспровокованого нападу, із таємною військовою конвенцією; Пілсудський сумнівається, що Франція виступить.",
    ),
  },
  {
    id: "franco-czechoslovak",
    name: L("Franco-Czechoslovak Alliance", "Франко-чехословацкий союз", "Франко-чехословацький союз"),
    members: ["france", "czechoslovakia"],
    since: "1924-01-25",
    terms: L(
      "France and Czechoslovakia consult on any threat to the peace settlement and, since Locarno, aid each other against an unprovoked German attack.",
      "Франция и Чехословакия совещаются при любой угрозе мирному урегулированию и, после Локарно, помогают друг другу против неспровоцированного германского нападения.",
      "Франція та Чехословаччина радяться за будь-якої загрози мирному врегулюванню і, після Локарно, допомагають одна одній проти неспровокованого німецького нападу.",
    ),
  },
  {
    id: "little-entente",
    name: L("Little Entente", "Малая Антанта", "Мала Антанта"),
    members: ["czechoslovakia", "romania", "yugoslavia"],
    since: "1921-06-07",
    terms: L(
      "Czechoslovakia, Romania and Yugoslavia defend each other against Hungary's claims and a Habsburg restoration; a permanent council is about to be set up.",
      "Чехословакия, Румыния и Югославия защищают друг друга от притязаний Венгрии и реставрации Габсбургов; вот-вот будет учреждён постоянный совет.",
      "Чехословаччина, Румунія та Югославія захищають одна одну від претензій Угорщини й реставрації Габсбургів; от-от буде засновано постійну раду.",
    ),
  },
  {
    id: "polish-romanian",
    name: L("Polish–Romanian Alliance", "Польско-румынский союз", "Польсько-румунський союз"),
    members: ["poland", "romania"],
    since: "1921-03-03",
    terms: L(
      "Mutual defence against an attack from the east.",
      "Взаимная оборона от нападения с востока.",
      "Взаємна оборона від нападу зі сходу.",
    ),
  },
  {
    id: "treaty-of-berlin",
    kind: "pact",
    name: L("German–Soviet Treaty of Berlin", "Берлинский договор (Германия и СССР)", "Берлінський договір (Німеччина та СРСР)"),
    members: ["germany", "ussr"],
    since: "1926-04-24",
    terms: L(
      "Rapallo's friendship confirmed: neutrality if either is attacked by a third power, and no part in a boycott of the other. The Reichswehr's secret schools for tanks and gas in Russia are winding down.",
      "Подтверждение рапалльской дружбы: нейтралитет, если на одну из сторон нападёт третья держава, и неучастие в бойкоте другой. Тайные танковая и химическая школы рейхсвера в России сворачиваются.",
      "Підтвердження рапалльської дружби: нейтралітет, якщо на одну зі сторін нападе третя держава, і неучасть у бойкоті іншої. Таємні танкова та хімічна школи рейхсверу в Росії згортаються.",
    ),
  },
  {
    id: "soviet-polish",
    kind: "pact",
    name: L("Soviet–Polish Non-Aggression Pact", "Советско-польский договор о ненападении", "Радянсько-польський договір про ненапад"),
    members: ["ussr", "poland"],
    since: "1932-07-25",
    terms: L("Three years of non-aggression and neutrality if either is attacked.", "Три года ненападения и нейтралитет, если на одну из сторон нападут.", "Три роки ненападу й нейтралітет, якщо на одну зі сторін нападуть."),
  },
  {
    id: "franco-soviet-nonaggression",
    kind: "pact",
    name: L("Franco-Soviet Non-Aggression Pact", "Франко-советский договор о ненападении", "Франко-радянський договір про ненапад"),
    members: ["france", "ussr"],
    since: "1932-11-29",
    terms: L(
      "Non-aggression and neutrality; Paris begins to look to Moscow against a rearming Germany.",
      "Ненападение и нейтралитет; Париж начинает смотреть на Москву как на противовес вооружающейся Германии.",
      "Ненапад і нейтралітет; Париж починає дивитися на Москву як на противагу Німеччині, що озброюється.",
    ),
  },
  {
    id: "soviet-baltic",
    kind: "pact",
    name: L("Soviet non-aggression pacts with Finland and the Baltic states", "Советские договоры о ненападении с Финляндией и Прибалтикой", "Радянські договори про ненапад із Фінляндією та Прибалтикою"),
    members: ["ussr", "finland", "estonia", "latvia", "lithuania"],
    since: "1932-01-21",
    terms: L(
      "Each neighbour promises not to attack the Soviet Union and to stay out of any coalition against it, and Moscow the same.",
      "Каждый сосед обещает не нападать на Советский Союз и не входить в коалиции против него, а Москва – то же самое.",
      "Кожен сусід обіцяє не нападати на Радянський Союз і не входити до коаліцій проти нього, а Москва – те саме.",
    ),
  },
  {
    id: "japan-manchukuo",
    name: L("Japan–Manchukuo Protocol", "Японо-маньчжурский протокол", "Японсько-маньчжурський протокол"),
    members: ["japan", "manchukuo"],
    since: "1932-09-15",
    // Japan's army stationed in Manchukuo for its defence (en.wikipedia.org/wiki/Japan–Manchukuo_Protocol; treaties/1939.ts).
    garrison: "japan",
    terms: L(
      "Japan recognises Manchukuo; its army is stationed there to defend it, and Japanese officials run its ministries and railways.",
      "Япония признаёт Маньчжоу-го; её армия размещена там для его обороны, а японские чиновники управляют его министерствами и железными дорогами.",
      "Японія визнає Маньчжоу-го; її армія розміщена там для його оборони, а японські урядовці керують його міністерствами й залізницями.",
    ),
  },
  {
    id: "tirana",
    name: L("Second Treaty of Tirana", "Второй Тиранский договор", "Другий Тиранський договір"),
    members: ["italy", "albania"],
    since: "1927-11-22",
    terms: L(
      "A defensive alliance for twenty years: Italy trains Albania's army and lends its money, and Zog pays in independence.",
      "Оборонительный союз на двадцать лет: Италия обучает албанскую армию и даёт деньги, а Зогу платит независимостью.",
      "Оборонний союз на двадцять років: Італія навчає албанську армію й дає гроші, а Зогу платить незалежністю.",
    ),
  },
  {
    id: "italo-hungarian",
    kind: "pact",
    name: L("Italo-Hungarian Treaty of Friendship", "Итало-венгерский договор о дружбе", "Італо-угорський договір про дружбу"),
    members: ["italy", "hungary"],
    since: "1927-04-05",
    terms: L(
      "Friendship and consultation: Rome backs Budapest's case against Trianon, and Italian arms reach Hungary in secret.",
      "Дружба и консультации: Рим поддерживает притязания Будапешта против Трианона, а итальянское оружие тайно идёт в Венгрию.",
      "Дружба й консультації: Рим підтримує претензії Будапешта проти Тріанону, а італійська зброя таємно йде до Угорщини.",
    ),
  },
  {
    id: "anglo-iraqi",
    name: L("Anglo-Iraqi Treaty", "Англо-иракский договор", "Англо-іракський договір"),
    members: ["uk", "iraq"],
    since: "1930-06-30",
    terms: L(
      "Independence with an alliance: Britain keeps its air bases at Habbaniya and Shaibah, and in war Iraq gives it every facility.",
      "Независимость в обмен на союз: Британия сохраняет авиабазы в Хаббании и Шуайбе, а в войну Ирак предоставляет ей все возможности.",
      "Незалежність в обмін на союз: Британія зберігає авіабази в Хаббанії та Шуайбі, а у війну Ірак надає їй усі можливості.",
    ),
  },
  {
    id: "ottawa",
    kind: "trade",
    name: L("Ottawa Agreements (imperial preference)", "Оттавские соглашения (имперские преференции)", "Оттавські угоди (імперські преференції)"),
    members: ["uk", "canada", "australia", "new-zealand", "south-africa"],
    since: "1932-08-20",
    terms: L(
      "Lower duties within the Empire and higher ones against the rest of the world: a sterling bloc behind a tariff wall.",
      "Пониженные пошлины внутри империи и повышенные для остального мира: стерлинговый блок за таможенной стеной.",
      "Знижені мита всередині імперії й підвищені для решти світу: стерлінговий блок за митною стіною.",
    ),
  },
  angloPortuguese(NONE),
];
