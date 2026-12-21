import type { AllianceSeed, Localized } from "../../types";
import { angloPortuguese, arabLeague, coe, L, montreuxModern, RIO_1950 } from "./shared";

// ---- 25 June 1950

export const TERMS_1950: Record<string, Localized> = {
  un: L(
    "The Charter of 1945: no force against another state's territory; only the Security Council can order sanctions or force. China's seat and veto are held by the Republic of China on Taiwan; the Soviet Union has boycotted the Council since January in protest, so it cannot veto.",
    "Устав 1945 года: запрет силы против территории другого государства; только Совет Безопасности может ввести санкции или применить силу. Место и вето Китая – у Китайской Республики на Тайване; Советский Союз с января бойкотирует Совет в знак протеста и потому не может наложить вето.",
    "Статут 1945 року: заборона сили проти території іншої держави; лише Рада Безпеки може запровадити санкції чи застосувати силу. Місце й вето Китаю – у Китайської Республіки на Тайвані; Радянський Союз із січня бойкотує Раду на знак протесту, тож не може накласти вето.",
  ),
  nato: L(
    "Article 5 (April 1949): an armed attack on one member in Europe or North America is an attack on all. It has no integrated command yet and few divisions; America's bomb is its shield.",
    "Статья 5 (апрель 1949): вооружённое нападение на одного члена в Европе или Северной Америке – нападение на всех. Объединённого командования ещё нет, дивизий мало; щит союза – американская бомба.",
    "Стаття 5 (квітень 1949): збройний напад на одного члена в Європі чи Північній Америці – напад на всіх. Об'єднаного командування ще немає, дивізій мало; щит союзу – американська бомба.",
  ),
  "sino-soviet": L(
    "Signed in Moscow in February 1950 for thirty years: military aid if Japan or a state allied with it attacks either; a $300 million Soviet credit; the Soviet Union keeps Port Arthur and the Manchurian railway until 1952.",
    "Подписан в Москве в феврале 1950 года на тридцать лет: военная помощь, если Япония или союзное ей государство нападёт на одну из сторон; советский кредит в 300 миллионов долларов; СССР сохраняет Порт-Артур и КВЖД до 1952 года.",
    "Підписаний у Москві в лютому 1950 року на тридцять років: військова допомога, якщо Японія чи союзна їй держава нападе на одну зі сторін; радянський кредит у 300 мільйонів доларів; СРСР зберігає Порт-Артур і КСЗ до 1952 року.",
  ),
};

export const TREATIES_1950: AllianceSeed[] = [
  {
    id: "brussels-treaty",
    name: L("Western Union (Brussels Treaty)", "Западный союз (Брюссельский договор)", "Західний союз (Брюссельський договір)"),
    members: ["uk", "france", "belgium", "netherlands", "luxembourg"],
    since: "1948-03-17",
    terms: L(
      "Article IV: all the military aid in their power to a member attacked in Europe. Its staff under Field Marshal Montgomery at Fontainebleau is passing into NATO.",
      "Статья IV: вся возможная военная помощь члену, подвергшемуся нападению в Европе. Его штаб под началом фельдмаршала Монтгомери в Фонтенбло переходит в НАТО.",
      "Стаття IV: уся можлива військова допомога члену, на якого напали в Європі. Його штаб під орудою фельдмаршала Монтгомері у Фонтенбло переходить до НАТО.",
    ),
  },
  {
    id: "oeec",
    kind: "trade",
    name: L("OEEC (Marshall Plan)", "ОЕЭС (план Маршалла)", "ОЄЕС (план Маршалла)"),
    members: ["austria", "belgium", "denmark", "france", "greece", "iceland", "ireland", "italy", "luxembourg", "netherlands", "norway", "portugal", "sweden", "switzerland", "turkey", "uk", "west-germany"],
    since: "1948-04-16",
    terms: L(
      "Shares out the American Marshall Plan – some $13 billion over four years – and lowers trade barriers among its members; a European Payments Union starts in July.",
      "Распределяет американский план Маршалла – около 13 миллиардов долларов за четыре года – и снижает торговые барьеры между членами; в июле начинает работу Европейский платёжный союз.",
      "Розподіляє американський план Маршалла – близько 13 мільярдів доларів за чотири роки – і знижує торговельні бар'єри між членами; у липні починає роботу Європейський платіжний союз.",
    ),
  },
  coe(
    ["belgium", "denmark", "france", "ireland", "italy", "luxembourg", "netherlands", "norway", "sweden", "uk", "greece", "turkey", "iceland"],
    L(
      "Founded in London in May 1949 for democracy and human rights; its Convention on Human Rights is being drafted. West Germany is to join as an associate.",
      "Основан в Лондоне в мае 1949 года ради демократии и прав человека; его Конвенция о правах человека в работе. Западная Германия вступает как ассоциированный член.",
      "Заснована в Лондоні в травні 1949 року задля демократії та прав людини; її Конвенція з прав людини в роботі. Західна Німеччина вступає як асоційований член.",
    ),
  ),
  {
    id: "comecon",
    kind: "trade",
    name: L("Comecon", "СЭВ", "РЕВ"),
    members: ["ussr", "poland", "czechoslovakia", "hungary", "romania", "bulgaria", "albania"],
    since: "1949-01-25",
    terms: L(
      "Moscow's answer to the Marshall Plan: trade within the bloc on Soviet terms. The Soviet Union also takes reparations and runs joint companies in East Germany, Hungary and Romania.",
      "Ответ Москвы на план Маршалла: торговля внутри блока на советских условиях. СССР к тому же берёт репарации и управляет смешанными обществами в ГДР, Венгрии и Румынии.",
      "Відповідь Москви на план Маршалла: торгівля всередині блоку на радянських умовах. СРСР до того ж бере репарації та керує спільними товариствами в НДР, Угорщині й Румунії.",
    ),
  },
  {
    id: "soviet-bloc",
    name: L("Soviet treaties of friendship and mutual aid", "Советские договоры о дружбе и взаимопомощи", "Радянські договори про дружбу та взаємодопомогу"),
    members: ["ussr", "poland", "czechoslovakia", "hungary", "romania", "bulgaria"],
    since: "1943-12-12",
    terms: L(
      "Bilateral treaties of 1943–48: mutual aid against Germany or any state allied with it. Soviet troops stay in Poland, Hungary, Romania and East Germany.",
      "Двусторонние договоры 1943–1948 годов: взаимная помощь против Германии или любого её союзника. Советские войска остаются в Польше, Венгрии, Румынии и Восточной Германии.",
      "Двосторонні договори 1943–1948 років: взаємна допомога проти Німеччини чи будь-якого її союзника. Радянські війська залишаються в Польщі, Угорщині, Румунії та Східній Німеччині.",
    ),
  },
  {
    id: "finno-soviet",
    kind: "pact",
    name: L("Finno-Soviet Treaty of 1948", "Советско-финляндский договор 1948 года", "Радянсько-фінляндський договір 1948 року"),
    members: ["finland", "ussr"],
    since: "1948-04-06",
    terms: L(
      "Finland must resist an attack on the Soviet Union across its territory, with Soviet help if needed, and stays out of the blocs; the Soviet Union leases the Porkkala base near Helsinki.",
      "Финляндия обязана отражать нападение на СССР через свою территорию, при необходимости с советской помощью, и остаётся вне блоков; СССР арендует базу Порккала под Хельсинки.",
      "Фінляндія зобов'язана відбивати напад на СРСР через свою територію, за потреби з радянською допомогою, і залишається поза блоками; СРСР орендує базу Порккала під Гельсінкі.",
    ),
  },
  {
    id: "occupation",
    kind: "pact",
    name: L("Four-power occupation of Germany and Austria", "Оккупация Германии и Австрии четырьмя державами", "Окупація Німеччини та Австрії чотирма державами"),
    members: ["usa", "ussr", "uk", "france"],
    since: "1945-06-05",
    terms: L(
      "The victors keep occupation rights in both Germanies, Berlin and Austria; Western High Commissioners can overrule the Federal Republic, Soviet officers the GDR. Western access to Berlin by road and air was restored in May 1949.",
      "Победители сохраняют права оккупантов в обеих Германиях, Берлине и Австрии; западные верховные комиссары могут отменять решения ФРГ, советские офицеры – ГДР. Доступ Запада в Берлин по дорогам и воздуху восстановлен в мае 1949 года.",
      "Переможці зберігають права окупантів в обох Німеччинах, Берліні та Австрії; західні верховні комісари можуть скасовувати рішення ФРН, радянські офіцери – НДР. Доступ Заходу до Берліна дорогами й повітрям відновлено в травні 1949 року.",
    ),
  },
  {
    id: "japan-occupation",
    kind: "pact",
    name: L("Occupation of Japan", "Оккупация Японии", "Окупація Японії"),
    members: ["usa", "japan"],
    since: "1945-09-02",
    terms: L(
      "Japan is governed under General MacArthur, Supreme Commander for the Allied Powers; its 1947 constitution renounces war and armed forces (Article 9). A peace treaty and a security pact are being negotiated.",
      "Япония управляется под началом генерала Макартура, Верховного командующего союзных держав; её конституция 1947 года отказывается от войны и вооружённых сил (статья 9). Идут переговоры о мирном договоре и договоре о безопасности.",
      "Японія управляється під орудою генерала Макартура, Верховного командувача союзних держав; її конституція 1947 року відмовляється від війни та збройних сил (стаття 9). Тривають переговори про мирний договір і договір про безпеку.",
    ),
  },
  {
    id: "french-union",
    kind: "organization",
    name: L("French Union", "Французский союз", "Французький союз"),
    members: ["france", "vietnam", "laos", "cambodia"],
    since: "1946-10-27",
    terms: L(
      "The associated states of Indochina have their own governments, but France keeps their armies, foreign policy and much of their economy, and fights the Viet Minh in their name.",
      "Ассоциированные государства Индокитая имеют свои правительства, но Франция ведает их армиями, внешней политикой и значительной частью экономики и воюет с Вьетминем от их имени.",
      "Асоційовані держави Індокитаю мають свої уряди, але Франція відає їхніми арміями, зовнішньою політикою та значною частиною економіки й воює з В'єтміном від їхнього імені.",
    ),
  },
  {
    id: "commonwealth",
    kind: "organization",
    name: L("Commonwealth of Nations", "Содружество наций", "Співдружність націй"),
    members: ["uk", "canada", "australia", "new-zealand", "south-africa", "india", "pakistan", "ceylon"],
    since: "1931-12-11",
    terms: L(
      "Britain's former dominions; India stays in as a republic under the London Declaration of 1949. No duty to fight for each other, but the sterling area and imperial preference bind their trade.",
      "Бывшие британские доминионы; Индия остаётся в нём как республика по Лондонской декларации 1949 года. Обязанности воевать друг за друга нет, но торговлю связывают стерлинговая зона и имперские преференции.",
      "Колишні британські домініони; Індія залишається в ній як республіка за Лондонською декларацією 1949 року. Обов'язку воювати одне за одного немає, але торгівлю пов'язують стерлінгова зона та імперські преференції.",
    ),
  },
  {
    id: "anglo-egyptian",
    kind: "pact",
    name: L("Anglo-Egyptian Treaty of 1936", "Англо-египетский договор 1936 года", "Англо-єгипетський договір 1936 року"),
    members: ["uk", "egypt"],
    since: "1936-08-26",
    terms: L(
      "Britain may keep 10,000 troops in the Suez Canal Zone until 1956 – in fact it keeps far more; Egypt wants them gone and claims the Sudan.",
      "Британия может держать 10 тысяч солдат в зоне Суэцкого канала до 1956 года – на деле держит куда больше; Египет требует их ухода и претендует на Судан.",
      "Британія може тримати 10 тисяч солдатів у зоні Суецького каналу до 1956 року – насправді тримає значно більше; Єгипет вимагає їхнього виходу й претендує на Судан.",
    ),
  },
  {
    id: "tripartite-declaration",
    kind: "pact",
    name: L("Tripartite Declaration", "Трёхсторонняя декларация", "Тристороння декларація"),
    members: ["usa", "uk", "france"],
    since: "1950-05-25",
    terms: L(
      "The three powers ration arms to Israel and the Arab states and will act against any attempt to change the 1949 armistice lines by force.",
      "Три державы дозируют поставки оружия Израилю и арабским странам и выступят против любой попытки силой изменить линии перемирия 1949 года.",
      "Три держави дозують постачання зброї Ізраїлю та арабським країнам і виступлять проти будь-якої спроби силою змінити лінії перемир'я 1949 року.",
    ),
  },
  arabLeague(
    ["egypt", "iraq", "jordan", "lebanon", "saudi-arabia", "syria", "yemen"],
    L(
      "Defeated in Palestine in 1948–49 and divided over Jordan's annexation of the West Bank; a treaty of joint defence was signed in April 1950.",
      "Потерпела поражение в Палестине в 1948–1949 годах и расколота аннексией Западного берега Иорданией; в апреле 1950 года подписан договор о совместной обороне.",
      "Зазнала поразки в Палестині 1948–1949 років і розколота анексією Західного берега Йорданією; у квітні 1950 року підписано договір про спільну оборону.",
    ),
  ),
  {
    id: "rio-pact",
    name: L("Rio Pact", "Пакт Рио", "Пакт Ріо"),
    members: RIO_1950,
    since: "1947-09-02",
    terms: L(
      "An armed attack on one American state is an attack on all; joint measures need two thirds of the members. The Organization of American States (1948) is its political body.",
      "Вооружённое нападение на одно американское государство – нападение на всех; совместные меры требуют двух третей членов. Организация американских государств (1948) – его политический орган.",
      "Збройний напад на одну американську державу – напад на всіх; спільні заходи потребують двох третин членів. Організація американських держав (1948) – його політичний орган.",
    ),
  },
  {
    ...montreuxModern,
    members: ["turkey", "uk", "france", "ussr", "bulgaria", "romania", "greece", "yugoslavia", "japan", "australia"],
  },
  angloPortuguese(
    L(
      " Portugal let the Allies use the Azores in the war and joined NATO in 1949.",
      " Португалия дала союзникам Азорские острова во время войны и в 1949 году вступила в НАТО.",
      " Португалія надала союзникам Азорські острови під час війни й 1949 року вступила до НАТО.",
    ),
  ),
];
