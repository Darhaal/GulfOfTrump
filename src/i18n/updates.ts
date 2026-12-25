import { REPO_URL } from "@/constants/app";
import { formatDate } from "@/engine/calendar";
import type { Locale } from "@/engine/types";
import type { InfoPageContent } from "./infoPage";
import { ROADMAP, ROADMAP_PAGE } from "./roadmap";

/**
 * The updates (/updates) and a page for each version worth one
 * (/updates/<version>), in three languages (i18n/infoPage.ts). The list
 * comes from the roadmap (i18n/roadmap.ts): each released version with its
 * day and its main features, newest first, and the version in progress on
 * top. A version gets its own page when it is a minor release or brings five
 * or more notable changes: a summary of its changelog in five to nine points,
 * never the whole of it. Its day is the roadmap's, so releasing it (the
 * roadmap's date and status) dates its page too.
 */
const CHANGELOG_URL = `${REPO_URL}/blob/main/CHANGELOG.md`;

const LIST: Record<Locale, { title: string; description: string; lead: string; versionsTitle: string; version: string; more: string; cta: { title: string; body: string } }> = {
  en: {
    title: "Updates",
    description: "What each version of Gulf of Trump brought, newest first: from the first public beta of 19 October 2026 to today, in a few words each.",
    lead: "Every version in a few words, newest first. The full list of changes is in the changelog on GitHub.",
    versionsTitle: "Versions",
    version: "Version {version}",
    more: "What is new",
    cta: { title: "Get version {version}", body: "Free for Windows 10 and 11: the Microsoft Store or the installer. An installed game updates itself." },
  },
  ru: {
    title: "Обновления",
    description: "Что принесла каждая версия Gulf of Trump, от новых к старым: с первой публичной беты 19 октября 2026 года до сегодня, в нескольких словах.",
    lead: "Каждая версия в нескольких словах, от новых к старым. Полный список изменений – в журнале изменений на GitHub.",
    versionsTitle: "Версии",
    version: "Версия {version}",
    more: "Что нового",
    cta: { title: "Скачать версию {version}", body: "Бесплатно для Windows 10 и 11: Microsoft Store или установщик. Установленная игра обновляется сама." },
  },
  uk: {
    title: "Оновлення",
    description: "Що принесла кожна версія Gulf of Trump, від нових до старих: з першої публічної бети 19 жовтня 2026 року до сьогодні, кількома словами.",
    lead: "Кожна версія кількома словами, від нових до старих. Повний список змін – у журналі змін на GitHub.",
    versionsTitle: "Версії",
    version: "Версія {version}",
    more: "Що нового",
    cta: { title: "Завантажити версію {version}", body: "Безкоштовно для Windows 10 і 11: Microsoft Store або інсталятор. Встановлена гра оновлюється сама." },
  },
};

interface ReleaseText {
  description: string;
  lead: string;
  highlightsTitle: string;
  highlights: [string, string][];
}

/** The versions with a page of their own; each must be on the roadmap, released or in progress. */
export const RELEASE_PAGES: Record<string, Record<Locale, ReleaseText>> = {
  "1.0.10": {
    en: {
      description: "Gulf of Trump 1.0.10: the game asks before your war ends, safer cloud saves, arms deals paid in full, ready starts on every date, faster turns in the world wars.",
      lead: "Your war ends only when you say so, your turns are kept, and the heaviest of them are faster: the main changes of 1.0.10.",
      highlightsTitle: "What is new",
      highlights: [
        ["Your war ends when you say so", "When your orders read as a surrender, a peace or a withdrawal that gives land away, the game asks first and shows what it costs."],
        ["Long games stay in the cloud", "Every finished turn goes there by itself, and a game that outgrew its place is sent packed. An account keeps 20 games."],
        ["Two copies of one game", "When a game was played on in two places, both copies are shown with their turn, date and time: you say which one goes on, and the other stays as a separate game."],
        ["Old games open again", "After years of play the prices of a conquered country could spoil a save so that it no longer opened. It cannot happen now, and a save spoiled this way opens again."],
        ["Nothing you do is lost", "What you order, appoint or type while a minister is still answering stays, and the report of a turn being written can be closed."],
        ["Arms deals at their whole price", "A buyer pays for what arrives, with money it has or can borrow. Arms on credit are a risk, and an unpaid debt is remembered."],
        ["A freed country starts anew", "A country that was conquered whole and freed comes back with working money and the output of its own land, not with ruined books."],
        ["Ready starts on every date", "The ten featured countries of 1914, 1933, 1939 and 1950 open without waiting for the game master, as on the other eight dates."],
        ["The first turn is a week", "A new game no longer runs a month ahead of your first orders. Any other length is one click away."],
        ["Faster turns in the world wars", "The engine's part of a historical turn in January 1942 went from 25.4 to 9.3 seconds on the test machine."],
        ["Armies of their own time", "Only the countries that flew the newest aircraft have them, and each generation names what was in service that year."],
        ["A painting while the app starts", "The Windows app opens on one of the menu's paintings, and its installer copies a handful of files instead of twelve thousand."],
      ],
    },
    ru: {
      description: "Gulf of Trump 1.0.10: вопрос перед концом вашей войны, надёжные сохранения в облаке, оружие за полную цену, готовые старты всех дат, быстрые ходы мировых войн.",
      lead: "Война кончается только по вашему слову, ходы не теряются, а самые тяжёлые считаются быстрее: главное в версии 1.0.10.",
      highlightsTitle: "Что нового",
      highlights: [
        ["Война кончается по вашему слову", "Если приказы читаются как капитуляция, мир или отвод войск, который отдаёт землю, игра сначала спрашивает и показывает цену."],
        ["Долгие партии остаются в облаке", "Каждый законченный ход уходит туда сам, а игра, которая переросла своё место, отправляется в сжатом виде. На аккаунт – 20 игр."],
        ["Две копии одной игры", "Если партию продолжили в двух местах, игра показывает обе копии с ходом, датой и временем: вы выбираете, какую продолжить, а другая остаётся отдельной игрой."],
        ["Старые партии снова открываются", "Через годы игры цены завоёванной страны могли испортить сохранение, и оно переставало открываться. Теперь такого не бывает, а испорченное так сохранение открывается."],
        ["Ничего из сделанного не теряется", "Приказы, назначения и набранный текст сохраняются, пока министр ещё отвечает, а отчёт о ходе, который пишется, можно закрыть."],
        ["Оружие за полную цену", "Покупатель платит за то, что дошло, и только деньгами, которые у него есть или которые ему дадут в долг. Поставка в кредит – риск, а неоплаченный долг помнят."],
        ["Освобождённая страна начинает заново", "Страна, которую завоевали целиком, а потом освободили, возвращается с рабочими деньгами и хозяйством своей земли, а не с разорёнными счетами."],
        ["Готовые старты всех дат", "Десять главных стран 1914, 1933, 1939 и 1950 годов открываются, не дожидаясь ведущего, как и на остальных восьми датах."],
        ["Первый ход – неделя", "Новая игра больше не убегает на месяц вперёд от первых приказов. Другую длину можно выбрать одним нажатием."],
        ["Мировые войны считаются быстрее", "Работа движка над историческим ходом января 1942 года сократилась на тестовой машине с 25,4 до 9,3 секунды."],
        ["Армии своего времени", "Новейшие самолёты есть только у стран, которые на них летали, а каждое поколение названо по технике, стоявшей на вооружении в том году."],
        ["Картина, пока игра запускается", "Приложение для Windows открывается одной из картин меню, а установщик копирует считаные файлы вместо двенадцати тысяч."],
      ],
    },
    uk: {
      description: "Gulf of Trump 1.0.10: запитання перед кінцем вашої війни, надійні збереження в хмарі, зброя за повну ціну, готові старти всіх дат, швидкі ходи світових воєн.",
      lead: "Війна закінчується лише за вашим словом, ходи не губляться, а найважчі рахуються швидше: головне у версії 1.0.10.",
      highlightsTitle: "Що нового",
      highlights: [
        ["Війна закінчується за вашим словом", "Якщо накази читаються як капітуляція, мир або відведення військ, що віддає землю, гра спершу питає й показує ціну."],
        ["Довгі партії лишаються в хмарі", "Кожен завершений хід іде туди сам, а гра, що переросла своє місце, надсилається стисненою. На обліковий запис – 20 ігор."],
        ["Дві копії однієї гри", "Якщо партію продовжили у двох місцях, гра показує обидві копії з ходом, датою й часом: ви обираєте, яку продовжити, а інша лишається окремою грою."],
        ["Старі партії знову відкриваються", "Через роки гри ціни завойованої країни могли зіпсувати збереження, і воно переставало відкриватися. Тепер такого не буває, а зіпсоване так збереження відкривається."],
        ["Ніщо зі зробленого не губиться", "Накази, призначення й набраний текст зберігаються, поки міністр іще відповідає, а звіт про хід, який пишеться, можна закрити."],
        ["Зброя за повну ціну", "Покупець платить за те, що дійшло, і лише грошима, які має або які йому позичать. Постачання в кредит – ризик, а несплачений борг пам'ятають."],
        ["Звільнена країна починає заново", "Країна, яку завоювали цілком, а потім звільнили, повертається з робочими грошима й господарством своєї землі, а не з розореними рахунками."],
        ["Готові старти всіх дат", "Десять головних країн 1914, 1933, 1939 і 1950 років відкриваються, не чекаючи ведучого, як і на решті восьми дат."],
        ["Перший хід – тиждень", "Нова гра більше не тікає на місяць уперед від перших наказів. Іншу тривалість можна обрати одним натисканням."],
        ["Світові війни рахуються швидше", "Робота рушія над історичним ходом січня 1942 року скоротилася на тестовій машині з 25,4 до 9,3 секунди."],
        ["Армії свого часу", "Найновіші літаки є лише в країн, які на них літали, а кожне покоління назване за технікою, що стояла на озброєнні того року."],
        ["Картина, поки гра запускається", "Застосунок для Windows відкривається однією з картин меню, а інсталятор копіює лічені файли замість дванадцяти тисяч."],
      ],
    },
  },
  "1.0.9": {
    en: {
      description: "Gulf of Trump 1.0.9: your own API key or a local model, a newspaper for every turn, a map with relief, wars fought as they were, money and prices, national movements.",
      lead: "The game master runs on more than ChatGPT, and wars are fought and paid for as they were: the main changes of 1.0.9.",
      highlightsTitle: "What is new",
      highlights: [
        ["Your own API key", "Besides Sign in with ChatGPT, the game master runs on a key from Gemini, Claude, the OpenAI API, OpenRouter, xAI, DeepSeek, Mistral or Groq – or free, with no key, on a model on your computer through Ollama or LM Studio. The key is stored encrypted on your computer."],
        ["A newspaper for every turn", "Each turn comes as your country's paper, page by page, and fills in as you watch."],
        ["A map with relief", "Mountains, sea depths and sea names on every zoom, a strategy look, and a map that moves without stalls."],
        ["Wars as they were fought", "Fronts, reserves and breakthroughs, plans with a main axis, landings that need ships, fortresses and trenches, supply and hunger, prisoners and refugees."],
        ["Money and prices", "A war is paid for with taxes, debt and printed money – up to inflation and default – and a planned economy finds its own way out to the market."],
        ["National movements and unrecognised states", "Movements recruit where their fighters stand, risings have patrons, and the frozen conflicts keep history's ceasefires."],
        ["History on its day", "In the historical mode wars begin on their day and plans follow history – Plan XVII, the Ardennes in 1940, Korea in 1950 – and each can still fail; 2014 and 2022 hold the wars of Syria, Yemen, Libya and Tigray."],
        ["People with a past", "A biography and a card on every portrait, an intelligence file on a foreign leader, and leaders who may die in office."],
      ],
    },
    ru: {
      description: "Gulf of Trump 1.0.9: свой API-ключ или модель на компьютере, газета каждого хода, карта с рельефом, войны как их вели, деньги и цены, национальные движения.",
      lead: "Ведущий работает не только на ChatGPT, а войны ведут и оплачивают так, как это было: главное в версии 1.0.9.",
      highlightsTitle: "Что нового",
      highlights: [
        ["Свой API-ключ", "Кроме входа через ChatGPT, ведущий работает на ключе Gemini, Claude, OpenAI API, OpenRouter, xAI, DeepSeek, Mistral или Groq – или бесплатно и без ключа на модели на вашем компьютере через Ollama или LM Studio. Ключ хранится зашифрованным на компьютере."],
        ["Газета каждого хода", "Каждый ход приходит газетой вашей страны, страница за страницей, и заполняется на глазах."],
        ["Карта с рельефом", "Горы, глубины и названия морей на любом масштабе, стратегический вид и карта, которая движется без рывков."],
        ["Войны – как их вели", "Фронты, резервы и прорывы, планы с главным направлением, десанты, которым нужны корабли, крепости и окопы, снабжение и голод, пленные и беженцы."],
        ["Деньги и цены", "За войну платят налогами, долгом и печатным станком – вплоть до инфляции и дефолта, – а плановая экономика сама ищет путь к рынку."],
        ["Национальные движения и непризнанные государства", "Движения набирают бойцов там, где стоят их отряды, у восстаний есть покровители, а замороженные конфликты держат исторические перемирия."],
        ["История в свой день", "В историческом режиме войны начинаются в свой день, а планы идут по истории – план XVII, Арденны в 1940-м, Корея в 1950-м, – и каждый может провалиться; в 2014 и 2022 – войны в Сирии, Йемене, Ливии и Тыграе."],
        ["Люди с прошлым", "Биография и карточка у каждого портрета, досье разведки на иностранного лидера и лидеры, которые могут умереть на посту."],
      ],
    },
    uk: {
      description: "Gulf of Trump 1.0.9: власний API-ключ або модель на комп'ютері, газета кожного ходу, мапа з рельєфом, війни як їх вели, гроші й ціни, національні рухи.",
      lead: "Ведучий працює не лише на ChatGPT, а війни ведуть і оплачують так, як це було: головне у версії 1.0.9.",
      highlightsTitle: "Що нового",
      highlights: [
        ["Власний API-ключ", "Окрім входу через ChatGPT, ведучий працює на ключі Gemini, Claude, OpenAI API, OpenRouter, xAI, DeepSeek, Mistral або Groq – або безкоштовно й без ключа на локальній моделі на вашому комп'ютері через Ollama чи LM Studio. Ключ зберігається на комп'ютері в зашифрованому вигляді."],
        ["Газета кожного ходу", "Кожен хід приходить газетою вашої країни, сторінка за сторінкою, і наповнюється на ваших очах."],
        ["Мапа з рельєфом", "Гори, глибини й назви морів у будь-якому масштабі, стратегічний вигляд і мапа, що рухається без ривків."],
        ["Війни – як їх вели", "Фронти, резерви й прориви, плани з головним напрямом, десанти, яким потрібні кораблі, фортеці й окопи, постачання й голод, полонені та біженці."],
        ["Гроші й ціни", "За війну платять податками, боргом і друкарським верстатом – аж до інфляції та дефолту, – а планова економіка сама шукає шлях до ринку."],
        ["Національні рухи й невизнані держави", "Рухи набирають бійців там, де стоять їхні загони, повстання мають покровителів, а заморожені конфлікти тримають історичні перемир'я."],
        ["Історія у свій день", "В історичному режимі війни починаються у свій день, а плани відтворюють історію – план XVII, Арденни 1940-го, Корея 1950-го, – і кожен може провалитися; у 2014-му й 2022-му – війни в Сирії, Ємені, Лівії та Тиграї."],
        ["Люди з минулим", "Біографія й картка на кожному портреті, досьє розвідки на іноземного лідера і лідери, які можуть померти на посаді."],
      ],
    },
  },
  "1.0.8": {
    en: {
      description: "Gulf of Trump 1.0.8: strategies for decades, technology without a tree, intelligence in the fog of war, voting systems, nuclear strikes, mobilisation, hour and day turns.",
      lead: "The world plans further ahead and counts more for itself: the main changes of 1.0.8.",
      highlightsTitle: "What is new",
      highlights: [
        ["Strategies for decades", "Each country that matters holds up to three strategies that outlast its governments – a goal to reach, a line to keep, a way to live: France wants Alsace back under every cabinet."],
        ["Technology without a tree", "A breakthrough is no longer a date on a list: it comes where knowledge, the neighbouring fields, money and need meet – radar wants signals and physics, a war hastens what armies need – about when history made it, not on its day."],
        ["Intelligence in the fog", "Each foreign figure is a report with its date and sources – the press, agents, intercepts, satellites – marked confirmed, one source or stale; an enemy feeds false figures through its agents until a second source exposes them."],
        ["Elections by how a country votes", "The engine counts the seats by the system: one official list changes nothing, in districts the party ahead takes the seat and safe seats stay safe, lists share the seats above the threshold."],
        ["Repressions by name", "Anyone can be arrested by full name, and the leader of a republic or a rising by surname; such leaders have guards of their own."],
        ["A nuclear strike by name", "An order that names whom to strike is carried out by the engine before the turn is written, and the story is given the toll as a fact."],
        ["General mobilisation", "A country at war calls up its trained reserves at the era's pace – a month in 1914, three and a half in 2022 – and neighbours answer each other's call-ups."],
        ["A union comes apart, or holds", "In 1991 each Soviet and Yugoslav republic has a movement fed by the centre's weakness: a new treaty, a confederation or reform can keep a smaller union, force drives it apart, and each republic that leaves takes its land and its share of the army."],
        ["Turns of hours and days", "A turn can be an hour, six hours, a day or three days as well as a week to a year: the August putsch of 1991 plays out over its three days, and a week of short turns comes out like one week turn."],
        ["A faster map", "The 6,300 provinces draw in a fraction of the time, and a game opened from its date draws at once."],
      ],
    },
    ru: {
      description: "Gulf of Trump 1.0.8: стратегии на десятилетия, технологии без дерева, разведка в тумане войны, выборы по системе страны, ядерный удар, мобилизация, ходы по часам и дням.",
      lead: "Мир планирует дальше и больше считает сам: главное в версии 1.0.8.",
      highlightsTitle: "Что нового",
      highlights: [
        ["Стратегии на десятилетия", "У каждой заметной страны до трёх стратегий, которые переживают её правительства, – цель, черта, которую держат, и образ жизни: Франция хочет вернуть Эльзас при любом кабинете."],
        ["Технологии без дерева", "Открытие больше не дата в списке: оно приходит там, где сходятся знания, соседние области, деньги и нужда, – радару нужны связь и физика, война торопит то, что нужно армии, – примерно тогда, когда его сделала история, а не в тот же день."],
        ["Разведка в тумане войны", "Каждая чужая цифра – донесение со своей датой и источниками: пресса, агенты, перехваты, спутники, – с пометкой «подтверждено», «один источник» или «устарело»; враг подсовывает ложные цифры через агентов, пока их не разоблачит второй источник."],
        ["Выборы по избирательной системе", "Места считает движок по системе страны: единый список ничего не меняет, в округах место берёт лидер округа и надёжные округа остаются надёжными, списки делят места выше барьера."],
        ["Репрессии по имени", "Арестовать можно любого по полному имени, а лидера республики или восстания – по фамилии; у таких лидеров своя охрана."],
        ["Ядерный удар по названию", "Приказ, который называет, по кому бить, движок исполняет до того, как написан ход, а история получает число жертв как факт."],
        ["Всеобщая мобилизация", "Воюющая страна призывает обученных резервистов в темпе своей эпохи – месяц в 1914-м, три с половиной в 2022-м, – и соседи отвечают на призыв друг друга."],
        ["Союз распадается – или держится", "В 1991 году у каждой советской и югославской республики своё движение, и его питает слабость центра: новый договор, конфедерация или реформа могут сохранить меньший союз, сила его разваливает, а каждая уходящая республика забирает свою землю и свою часть армии."],
        ["Ходы по часам и дням", "Ход может длиться час, шесть часов, сутки или три дня, а не только от недели до года: августовский путч 1991 года идёт свои три дня, а неделя коротких ходов складывается так же, как один недельный ход."],
        ["Быстрая карта", "6300 провинций рисуются за малую долю прежнего времени, а партия, открытая со своей даты, рисуется сразу."],
      ],
    },
    uk: {
      description: "Gulf of Trump 1.0.8: стратегії на десятиліття, технології без дерева, розвідка в тумані війни, вибори за системою, ядерний удар, мобілізація, ходи по годинах і днях.",
      lead: "Світ планує далі й більше рахує сам: головне у версії 1.0.8.",
      highlightsTitle: "Що нового",
      highlights: [
        ["Стратегії на десятиліття", "У кожної помітної країни до трьох стратегій, які переживають її уряди, – мета, межа, яку тримають, і спосіб життя: Франція хоче повернути Ельзас за будь-якого кабінету."],
        ["Технології без дерева", "Відкриття більше не дата у списку: воно приходить там, де сходяться знання, сусідні галузі, гроші й потреба, – радару потрібні зв'язок і фізика, війна квапить те, що потрібно армії, – приблизно тоді, коли його зробила історія, а не того ж дня."],
        ["Розвідка в тумані війни", "Кожна чужа цифра – донесення зі своєю датою й джерелами: преса, агенти, перехоплення, супутники, – з позначкою «підтверджено», «одне джерело» чи «застаріло»; ворог підсовує хибні цифри через агентів, доки їх не викриє друге джерело."],
        ["Вибори за виборчою системою", "Місця рахує рушій за системою країни: єдиний список нічого не змінює, в округах місце бере лідер округу й надійні округи лишаються надійними, списки ділять місця понад бар'єр."],
        ["Репресії на ім'я", "Заарештувати можна будь-кого за повним ім'ям, а лідера республіки чи повстання – за прізвищем; у таких лідерів власна охорона."],
        ["Ядерний удар за назвою", "Наказ, який називає, по кому бити, рушій виконує до того, як написано хід, а історія отримує кількість жертв як факт."],
        ["Загальна мобілізація", "Країна у війні призиває навчених резервістів у темпі своєї доби – місяць у 1914-му, три з половиною у 2022-му, – і сусіди відповідають на призов одне одного."],
        ["Союз розпадається – або тримається", "У 1991 році кожна радянська та югославська республіка має свій рух, і його живить слабкість центру: новий договір, конфедерація чи реформа можуть зберегти менший союз, сила його розвалює, а кожна республіка, що виходить, забирає свою землю і свою частину армії."],
        ["Ходи по годинах і днях", "Хід може тривати годину, шість годин, добу або три дні, а не лише від тижня до року: серпневий путч 1991 року триває свої три дні, а тиждень коротких ходів складається так само, як один тижневий хід."],
        ["Швидка мапа", "6300 провінцій малюються за малу частку колишнього часу, а партія, відкрита зі своєї дати, малюється одразу."],
      ],
    },
  },
};

const stepOf = (version: string) => ROADMAP.find((s) => s.version === version);

export function updatesPage(locale: Locale): InfoPageContent {
  const c = LIST[locale];
  const steps = ROADMAP.filter((s) => s.version && s.status !== "planned").reverse();
  return {
    path: "/updates",
    title: c.title,
    description: c.description,
    lead: c.lead,
    blocks: [
      {
        kind: "releases",
        title: c.versionsTitle,
        more: c.more,
        items: steps.map((s) => ({
          version: s.version!,
          title: c.version.replace("{version}", s.version!),
          date: s.date ? formatDate(s.date, locale) : ROADMAP_PAGE[locale].status.current,
          features: s.features[locale],
          href: RELEASE_PAGES[s.version!] ? `/updates/${s.version}` : undefined,
        })),
      },
      {
        kind: "links",
        items: [
          { label: ROADMAP_PAGE[locale].title, href: "/roadmap" },
          { label: ROADMAP_PAGE[locale].changelog, href: CHANGELOG_URL },
        ],
      },
    ],
  };
}

/** A version's own page: its summary, dated by the roadmap. */
export function releasePage(version: string) {
  return (locale: Locale): InfoPageContent => {
    const c = RELEASE_PAGES[version][locale];
    const date = stepOf(version)?.date;
    return {
      path: `/updates/${version}`,
      title: LIST[locale].version.replace("{version}", version),
      description: c.description,
      published: date,
      lead: `${date ? formatDate(date, locale) : ROADMAP_PAGE[locale].status.current} · ${c.lead}`,
      blocks: [
        { kind: "features", title: c.highlightsTitle, items: c.highlights.map(([title, body]) => ({ title, body })) },
        {
          kind: "links",
          items: [
            { label: LIST[locale].title, href: "/updates" },
            { label: ROADMAP_PAGE[locale].title, href: "/roadmap" },
            { label: ROADMAP_PAGE[locale].changelog, href: CHANGELOG_URL },
          ],
        },
      ],
      cta: { title: LIST[locale].cta.title.replace("{version}", version), body: LIST[locale].cta.body },
    };
  };
}
