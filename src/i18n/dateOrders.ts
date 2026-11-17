import type { Localized, ScenarioId } from "@/engine/types";

/**
 * Three orders a player might give on each date, each by the country that
 * gives it: the date's page shows them as examples of what the game takes
 * (components/pick/DateFacts.tsx). Each works on both of the date's starts,
 * the week before and the day itself.
 */
export interface DateOrder {
  by: string;
  order: Localized;
}

export const DATE_ORDERS: Record<ScenarioId, DateOrder[]> = {
  "1914": [
    {
      by: "serbia",
      order: {
        en: "Arrest the Black Hand's leaders and let Austrian investigators work in Belgrade.",
        ru: "Арестовать главарей Чёрной руки и допустить австрийских следователей в Белград.",
        uk: "Заарештувати ватажків Чорної руки й допустити австрійських слідчих до Белграда.",
      },
    },
    {
      by: "germany",
      order: {
        en: "Refuse Vienna a free hand against Serbia and call a conference of the powers in London.",
        ru: "Отказать Вене в свободе рук против Сербии и созвать конференцию держав в Лондоне.",
        uk: "Відмовити Відню у свободі рук проти Сербії й скликати конференцію держав у Лондоні.",
      },
    },
    {
      by: "russia",
      order: {
        en: "Mobilise only the districts facing Austria-Hungary and assure Berlin we will not cross its border.",
        ru: "Мобилизовать только округа против Австро-Венгрии и заверить Берлин, что мы не перейдём его границу.",
        uk: "Мобілізувати лише округи проти Австро-Угорщини й запевнити Берлін, що ми не перейдемо його кордон.",
      },
    },
  ],
  "1933": [
    {
      by: "poland",
      order: {
        en: "Propose to Paris a preventive war against Hitler and mass troops on the border of East Prussia.",
        ru: "Предложить Парижу превентивную войну против Гитлера и стянуть войска к границе Восточной Пруссии.",
        uk: "Запропонувати Парижу превентивну війну проти Гітлера й стягнути війська до кордону Східної Пруссії.",
      },
    },
    {
      by: "ussr",
      order: {
        en: "Stop the grain requisitions in Ukraine and buy wheat abroad to end the famine.",
        ru: "Прекратить хлебозаготовки в Украине и закупить зерно за границей, чтобы остановить голод.",
        uk: "Припинити хлібозаготівлі в Україні й закупити зерно за кордоном, щоб зупинити голод.",
      },
    },
    {
      by: "usa",
      order: {
        en: "Close the banks for a week, guarantee deposits and start public works across the country.",
        ru: "Закрыть банки на неделю, гарантировать вклады и начать общественные работы по всей стране.",
        uk: "Закрити банки на тиждень, гарантувати вклади й почати громадські роботи по всій країні.",
      },
    },
  ],
  "1939": [
    {
      by: "poland",
      order: {
        en: "Pull the army back behind the Vistula and the San and hold the Romanian bridgehead until France attacks.",
        ru: "Отвести армию за Вислу и Сан и держать румынский плацдарм, пока Франция не ударит.",
        uk: "Відвести армію за Віслу й Сян і тримати румунський плацдарм, доки Франція не вдарить.",
      },
    },
    {
      by: "france",
      order: {
        en: "Attack in the Saar with everything we have while the Wehrmacht is busy in Poland.",
        ru: "Наступать в Сааре всеми силами, пока вермахт занят в Польше.",
        uk: "Наступати в Саарі всіма силами, поки вермахт зайнятий у Польщі.",
      },
    },
    {
      by: "ussr",
      order: {
        en: "Keep the Red Army on the border and leave the secret protocol unused.",
        ru: "Держать Красную армию на границе и не пользоваться секретным протоколом.",
        uk: "Тримати Червону армію на кордоні й не користатися таємним протоколом.",
      },
    },
  ],
  "1950": [
    {
      by: "south-korea",
      order: {
        en: "Move the army up to the 38th parallel and ask Washington for tanks at once.",
        ru: "Выдвинуть армию к 38-й параллели и сразу просить у Вашингтона танки.",
        uk: "Висунути армію до 38-ї паралелі й одразу просити у Вашингтона танки.",
      },
    },
    {
      by: "usa",
      order: {
        en: "Stop at the 38th parallel once the North is thrown back, and tell Beijing so.",
        ru: "Остановиться на 38-й параллели, когда Север будет отброшен, и сообщить об этом Пекину.",
        uk: "Зупинитися на 38-й паралелі, коли Північ буде відкинуто, і повідомити про це Пекін.",
      },
    },
    {
      by: "ussr",
      order: {
        en: "Return to the Security Council and veto any resolution on Korea.",
        ru: "Вернуться в Совет Безопасности и наложить вето на любую резолюцию по Корее.",
        uk: "Повернутися до Ради Безпеки й накласти вето на будь-яку резолюцію щодо Кореї.",
      },
    },
  ],
  "1957": [
    {
      by: "usa",
      order: {
        en: "Give the Army's rocket team at Huntsville the go-ahead to launch a satellite within ninety days.",
        ru: "Дать ракетчикам армии в Хантсвилле добро на запуск спутника в течение девяноста дней.",
        uk: "Дати ракетникам армії в Гантсвіллі дозвіл на запуск супутника протягом дев'яноста днів.",
      },
    },
    {
      by: "ussr",
      order: {
        en: "Prepare a manned flight for 1960 and offer the Americans a joint Moon programme.",
        ru: "Готовить полёт человека к 1960 году и предложить американцам совместную лунную программу.",
        uk: "Готувати політ людини до 1960 року й запропонувати американцям спільну місячну програму.",
      },
    },
    {
      by: "uk",
      order: {
        en: "Offer the Americans our bases and scientists in return for a share of their missiles.",
        ru: "Предложить американцам наши базы и учёных в обмен на долю в их ракетах.",
        uk: "Запропонувати американцям наші бази й науковців в обмін на частку в їхніх ракетах.",
      },
    },
  ],
  "1964": [
    {
      by: "usa",
      order: {
        en: "Seek talks with Hanoi through the Canadians instead of asking Congress for war powers.",
        ru: "Вместо военных полномочий от Конгресса искать переговоров с Ханоем через канадцев.",
        uk: "Замість воєнних повноважень від Конгресу шукати переговорів із Ханоєм через канадців.",
      },
    },
    {
      by: "north-vietnam",
      order: {
        en: "Keep the torpedo boats in port and ask Moscow and Beijing for air defence.",
        ru: "Держать торпедные катера в порту и просить у Москвы и Пекина ПВО.",
        uk: "Тримати торпедні катери в порту й просити в Москви та Пекіна ППО.",
      },
    },
    {
      by: "south-vietnam",
      order: {
        en: "Hold elections in the South and offer the Viet Cong a ceasefire.",
        ru: "Провести выборы на Юге и предложить Вьетконгу перемирие.",
        uk: "Провести вибори на Півдні й запропонувати В'єтконгу перемир'я.",
      },
    },
  ],
  "1973": [
    {
      by: "israel",
      order: {
        en: "Call up all the reserves today and hold the Golan at any cost.",
        ru: "Призвать сегодня все резервы и любой ценой удержать Голаны.",
        uk: "Призвати сьогодні всі резерви й будь-якою ціною втримати Голани.",
      },
    },
    {
      by: "egypt",
      order: {
        en: "Stop at the edge of the missile umbrella and offer Israel talks on the canal.",
        ru: "Остановиться на краю зонтика ПВО и предложить Израилю переговоры о канале.",
        uk: "Зупинитися на краю парасольки ППО й запропонувати Ізраїлю переговори про канал.",
      },
    },
    {
      by: "saudi-arabia",
      order: {
        en: "Cut oil exports to the United States by five percent a month until Israel withdraws.",
        ru: "Сокращать экспорт нефти в США на пять процентов в месяц, пока Израиль не отступит.",
        uk: "Скорочувати експорт нафти до США на п'ять відсотків на місяць, доки Ізраїль не відступить.",
      },
    },
  ],
  "1979": [
    {
      by: "ussr",
      order: {
        en: "Keep the troops at home and send Amin advisers and grain instead.",
        ru: "Не вводить войска, а послать Амину советников и зерно.",
        uk: "Не вводити війська, а надіслати Аміну радників і зерно.",
      },
    },
    {
      by: "usa",
      order: {
        en: "Arm the mujahideen through Pakistan and boycott the Moscow Olympics.",
        ru: "Вооружать моджахедов через Пакистан и бойкотировать Олимпиаду в Москве.",
        uk: "Озброювати моджахедів через Пакистан і бойкотувати Олімпіаду в Москві.",
      },
    },
    {
      by: "iran",
      order: {
        en: "Free the American hostages and ask Washington to hold Iraq back.",
        ru: "Освободить американских заложников и попросить Вашингтон сдержать Ирак.",
        uk: "Звільнити американських заручників і попросити Вашингтон стримати Ірак.",
      },
    },
  ],
  "1991": [
    {
      by: "ussr",
      order: {
        en: "Sign the new Union Treaty and give the republics their own budgets and armies.",
        ru: "Подписать новый Союзный договор и дать республикам свои бюджеты и армии.",
        uk: "Підписати новий Союзний договір і дати республікам власні бюджети й армії.",
      },
    },
    {
      by: "russia",
      order: {
        en: "Should the hardliners move, call the people to the White House and take command of the troops on Russian soil.",
        ru: "Если консерваторы выступят, позвать людей к Белому дому и принять командование войсками на территории России.",
        uk: "Якщо консерватори виступлять, покликати людей до Білого дому й узяти командування військами на території Росії.",
      },
    },
    {
      by: "ukraine",
      order: {
        en: "Declare independence and call a referendum for December.",
        ru: "Провозгласить независимость и назначить референдум на декабрь.",
        uk: "Проголосити незалежність і призначити референдум на грудень.",
      },
    },
  ],
  "1999": [
    {
      by: "yugoslavia",
      order: {
        en: "Accept the Rambouillet terms, pull the police out of Kosovo and let the OSCE monitors back in.",
        ru: "Принять условия Рамбуйе, вывести полицию из Косова и вернуть наблюдателей ОБСЕ.",
        uk: "Прийняти умови Рамбує, вивести поліцію з Косова й повернути спостерігачів ОБСЄ.",
      },
    },
    {
      by: "russia",
      order: {
        en: "Send a squadron to the Adriatic and sell Belgrade S-300 missiles.",
        ru: "Отправить эскадру в Адриатику и продать Белграду С-300.",
        uk: "Відправити ескадру в Адріатику й продати Белграду С-300.",
      },
    },
    {
      by: "usa",
      order: {
        en: "Stop the bombing after a week and send ground troops into Kosovo from Macedonia.",
        ru: "Прекратить бомбардировки через неделю и ввести сухопутные войска в Косово из Македонии.",
        uk: "Припинити бомбардування за тиждень і ввести сухопутні війська в Косово з Македонії.",
      },
    },
  ],
  "2014": [
    {
      by: "ukraine",
      order: {
        en: "Repeal the January laws, dismiss the government and call early elections.",
        ru: "Отменить январские законы, отправить правительство в отставку и назначить досрочные выборы.",
        uk: "Скасувати січневі закони, відправити уряд у відставку й призначити дострокові вибори.",
      },
    },
    {
      by: "russia",
      order: {
        en: "Keep Kyiv's loan and gas discount whoever governs there, and leave Crimea alone.",
        ru: "Сохранить Киеву кредит и скидку на газ, кто бы там ни правил, и не трогать Крым.",
        uk: "Зберегти Києву кредит і знижку на газ, хто б там не правив, і не чіпати Крим.",
      },
    },
    {
      by: "poland",
      order: {
        en: "Send our foreign minister to Kyiv with Germany's and France's to broker a deal between Yanukovych and the Maidan.",
        ru: "Отправить нашего министра иностранных дел в Киев вместе с немецким и французским, чтобы примирить Януковича и Майдан.",
        uk: "Відправити нашого міністра закордонних справ до Києва разом із німецьким і французьким, щоб примирити Януковича й Майдан.",
      },
    },
  ],
  "2022": [
    {
      by: "ukraine",
      order: {
        en: "Mobilise now, hold Kyiv and ask the West for long-range missiles.",
        ru: "Объявить мобилизацию сейчас, удержать Киев и просить у Запада дальнобойные ракеты.",
        uk: "Оголосити мобілізацію зараз, утримати Київ і просити в Заходу далекобійні ракети.",
      },
    },
    {
      by: "russia",
      order: {
        en: "Pull the troops back from the border and offer talks in Istanbul.",
        ru: "Отвести войска от границы и предложить переговоры в Стамбуле.",
        uk: "Відвести війська від кордону й запропонувати переговори в Стамбулі.",
      },
    },
    {
      by: "usa",
      order: {
        en: "Give Ukraine HIMARS and Abrams in the first month, not the first year.",
        ru: "Дать Украине HIMARS и Abrams в первый месяц, а не в первый год.",
        uk: "Дати Україні HIMARS і Abrams у перший місяць, а не в перший рік.",
      },
    },
  ],
};
