import "server-only";
import { isDemo } from "@/constants/app";
import { regimeFromText } from "@/engine/abroad";
import { plainBio } from "@/engine/bios";
import { STEP_LABEL_EN } from "@/engine/calendar";
import { STEP_YEARS } from "@/engine/economy";
import { FIGURES } from "@/engine/figures.data";
import { aliveIn, knownById } from "@/engine/people";
import { weekShare } from "@/engine/turnTime";
import type { Locale, TimeStep } from "@/engine/types";
import { countryName } from "@/engine/names";
import { leaderName } from "@/i18n/leaders";
import type { InputMessage } from "./chatgpt/responses";

/**
 * The stand-in game master. It answers instantly and changes almost nothing,
 * in the interface language, generic enough for any date and country: enough
 * to play the whole game loop without a ChatGPT account. It answers:
 *
 * - every request when GOT_MOCK_AI=1 (development, tests) or on the public
 *   demo site;
 * - a request the player sent in the app's offline demo (server/demo.ts).
 */
export function isMockEnabled(): boolean {
  return process.env.GOT_MOCK_AI === "1" || isDemo();
}

type Text = Record<Locale, string>;

/** Everything the stand-in says, in the three languages. */
const SAY = {
  headline: {
    en: "A quiet period: the government holds its course",
    ru: "Спокойный период: правительство держит курс",
    uk: "Спокійний період: уряд тримає курс",
  },
  calm: {
    en: "No great upheavals this period. The ministries go about their work, the embassies report a calm mood abroad, and the markets wait for news.",
    ru: "Больших потрясений за этот период не случилось. Министерства занимаются своей работой, посольства сообщают о спокойной обстановке за рубежом, рынки ждут новостей.",
    uk: "Великих потрясінь за цей період не сталося. Міністерства займаються своєю роботою, посольства повідомляють про спокійну обстановку за кордоном, ринки чекають на новини.",
  },
  // A country at war has no quiet period: the stand-in says so, though it moves no front.
  headlineWar: {
    en: "The war goes on: the front holds",
    ru: "Война продолжается: фронт держится",
    uk: "Війна триває: фронт тримається",
  },
  calmWar: {
    en: "The war goes on. The fighting along the front brought neither side a breakthrough this period; the ministries work for the army, and the embassies look for arms and allies.",
    ru: "Война продолжается. Бои на фронте за этот период не принесли прорыва ни одной из сторон; министерства работают на армию, посольства ищут оружие и союзников.",
    uk: "Війна триває. Бої на фронті за цей період не принесли прориву жодній зі сторін; міністерства працюють на армію, посольства шукають зброю й союзників.",
  },
  speechRegister: {
    en: "Plain and businesslike, in short sentences.",
    ru: "Просто и по-деловому, короткими фразами.",
    uk: "Просто й по-діловому, короткими фразами.",
  },
  speechArgues: {
    en: "Keeps to the point and to their own line; closes with what must be done.",
    ru: "Держится сути и своей линии; заканчивает тем, что нужно сделать.",
    uk: "Тримається суті й своєї лінії; закінчує тим, що треба зробити.",
  },
  speechArguesFrom: {
    en: "As their character leads them – {traits}: keeps to the point and to their own line.",
    ru: "Как велит характер – {traits}: держится сути и своей линии.",
    uk: "Як велить характер – {traits}: тримається суті й своєї лінії.",
  },
  speechAvoids: {
    en: "Promises they cannot keep, and matters outside their field.",
    ru: "Обещаний, которых не сдержать, и дел не по своей части.",
    uk: "Обіцянок, яких не дотримати, і справ не зі своєї частини.",
  },
  ordersUnderWay: { en: "The government's orders are under way:", ru: "Приказы правительства выполняются:", uk: "Накази уряду виконуються:" },
  actionsUnderWay: { en: "The movement's actions are under way:", ru: "Действия движения идут своим чередом:", uk: "Дії руху тривають:" },
  noOrders: {
    en: "The government gave no new orders; the country carries on as before.",
    ru: "Новых приказов правительство не отдавало, страна живёт прежним курсом.",
    uk: "Нових наказів уряд не віддавав, країна живе попереднім курсом.",
  },
  demoNote: {
    en: "This is the demo: an offline stand-in plays the world, so nothing is really simulated. Sign in with ChatGPT in Settings for the real game master.",
    ru: "Это демо: мир играет упрощённый офлайн-ведущий, поэтому по-настоящему ничего не моделируется. Войдите через ChatGPT в настройках, чтобы играл настоящий ведущий.",
    uk: "Це демо: світ грає спрощений офлайн-ведучий, тому насправді нічого не моделюється. Увійдіть через ChatGPT у налаштуваннях, щоб грав справжній ведучий.",
  },
  // The public demo site has no sign-in: the real game master is in the app.
  demoNoteSite: {
    en: "This is the demo: an offline stand-in plays the world, so nothing is really simulated. The real game master plays in the desktop app, on your own ChatGPT plan.",
    ru: "Это демо: мир играет упрощённый офлайн-ведущий, поэтому по-настоящему ничего не моделируется. Настоящий ведущий играет в приложении для компьютера, на вашей подписке ChatGPT.",
    uk: "Це демо: світ грає спрощений офлайн-ведучий, тому насправді нічого не моделюється. Справжній ведучий грає в застосунку для комп'ютера, на вашій підписці ChatGPT.",
  },
  agreed: { en: "Agreed.", ru: "Согласны.", uk: "Згодні." },
  passed: { en: "Passed by the majority.", ru: "Принят большинством.", uk: "Ухвалено більшістю." },
  notesTitle: { en: "Diplomats exchange notes", ru: "Дипломаты обмениваются нотами", uk: "Дипломати обмінюються нотами" },
  paperFrontBody: {
    en: "The government spent the period at its ordinary work. The ministries report that their instructions are being carried out, and the provinces are calm.\n\nThe cabinet met in the capital. It discussed the budget, the supply of the towns and the state of the borders; the decisions, sources in the government say, were taken unanimously.\n\nForeign envoys called on the foreign minister. The neighbours are watching our steps closely, but there is no open quarrel with any of them.\n\nPrices in the markets hardly moved. Traders are waiting for the harvest and for new orders from the treasury, and the banks report no rush on deposits.",
    ru: "Правительство провело период в обычной работе. Министерства докладывают, что распоряжения исполняются, а в провинциях спокойно.\n\nВ столице прошло заседание кабинета. Обсуждали бюджет, снабжение городов и положение на границах; решения, по словам источников в правительстве, приняты единогласно.\n\nИностранные послы побывали у министра иностранных дел. Соседи внимательно следят за нашими шагами, но открытых споров ни с кем нет.\n\nЦены на рынках почти не изменились. Торговцы ждут урожая и новых заказов от казны, а банки не видят наплыва вкладчиков.",
    uk: "Уряд провів період у звичайній роботі. Міністерства доповідають, що розпорядження виконуються, а в провінціях спокійно.\n\nУ столиці відбулося засідання кабінету. Обговорювали бюджет, постачання міст і становище на кордонах; рішення, за словами джерел в уряді, ухвалено одностайно.\n\nІноземні посли побували в міністра закордонних справ. Сусіди уважно стежать за нашими кроками, але відкритих суперечок ні з ким немає.\n\nЦіни на ринках майже не змінилися. Торговці чекають урожаю та нових замовлень від скарбниці, а банки не бачать напливу вкладників.",
  },
  paperFrontWar: {
    en: "The front's reports are restrained: our troops hold their positions, and the fighting is local. The command promises fuller news in the coming days.",
    ru: "Сводки с фронта сдержанны: войска удерживают позиции, бои идут местного значения. Командование обещает подробности в ближайшие дни.",
    uk: "Зведення з фронту стримані: війська утримують позиції, бої мають місцеве значення. Командування обіцяє подробиці найближчими днями.",
  },
  paperEconomyLong: {
    en: "Markets waited for news. Factories kept their orders, and the harvest is expected on time.\n\nThe finance ministry says revenue is coming in to plan. The army and public works remain the largest items of the budget, and the ministry does not expect to borrow more this year.\n\nThe bankers are cautious: credit is given reluctantly, but there is no panic. The currency hardly moved over the period, and the stock exchange closed quietly.",
    ru: "Рынки ждали новостей. Заводы сохранили заказы, урожай ожидают в срок.\n\nМинистерство финансов сообщает, что поступления в казну идут по плану. Армия и казённые стройки остаются главными статьями бюджета, новых займов в этом году министерство не ждёт.\n\nБанкиры осторожны: кредиты дают неохотно, но паники нет. Курс денег за период почти не изменился, биржа закрылась спокойно.",
    uk: "Ринки чекали новин. Заводи зберегли замовлення, урожай очікують вчасно.\n\nМіністерство фінансів повідомляє, що надходження до скарбниці йдуть за планом. Армія та державні будови лишаються головними статтями бюджету, нових позик цього року міністерство не чекає.\n\nБанкіри обережні: кредити дають неохоче, але паніки немає. Курс грошей за період майже не змінився, біржа закрилася спокійно.",
  },
  paperEconomyNoteBody: {
    en: "The finance ministry is drawing up next year's budget. A quarrel over taxes is expected in parliament.",
    ru: "Министерство финансов составляет бюджет на следующий год. В парламенте ждут спора о налогах.",
    uk: "Міністерство фінансів складає бюджет на наступний рік. У парламенті чекають суперечки про податки.",
  },
  paperArmyLong: {
    en: "The general staff reports the lines held. Reinforcements are on their way to the front.\n\nOn some sectors there was local fighting: the enemy probed our defences and fell back.\n\nSupply is working, though the roads are crowded. New units are being formed in the rear, and the wounded are being sent back to the towns.",
    ru: "Генштаб докладывает: позиции удержаны. Подкрепления идут к фронту.\n\nНа отдельных участках шли бои местного значения: противник прощупывал нашу оборону и отошёл.\n\nСнабжение налажено, хотя дороги перегружены. В тылу формируются новые части, раненых отправляют в города.",
    uk: "Генштаб доповідає: позиції утримано. Підкріплення йдуть до фронту.\n\nНа окремих ділянках точилися бої місцевого значення: противник промацував нашу оборону і відійшов.\n\nПостачання налагоджено, хоча дороги перевантажені. У тилу формуються нові частини, поранених відправляють до міст.",
  },
  paperArmyNoteBody: {
    en: "The recruiting offices report that the conscripts are reporting on time. Training goes on in camps behind the lines.",
    ru: "Призывные участки докладывают, что новобранцы являются в срок. Учения идут в тыловых лагерях.",
    uk: "Призовні дільниці доповідають, що новобранці з'являються вчасно. Навчання тривають у тилових таборах.",
  },
  paperHomeLong: {
    en: "Ministers reported on the period's work. The capital is calm; the opposition papers ask about the budget.\n\nThe deputies debated taxes and officials' pay. The argument went on for a long time, but it did not come to a vote.\n\nThe provinces report order. The police noted a few small meetings; they broke up peacefully.",
    ru: "Министры отчитались о работе за период. В столице спокойно; оппозиционные газеты спрашивают о бюджете.\n\nДепутаты обсуждали налоги и жалованье чиновникам. Спорили долго, но до голосования дело не дошло.\n\nИз провинций сообщают о порядке. Полиция отметила несколько небольших собраний; они разошлись мирно.",
    uk: "Міністри звітували про роботу за період. У столиці спокійно; опозиційні газети питають про бюджет.\n\nДепутати обговорювали податки та платню урядовцям. Сперечалися довго, але до голосування не дійшло.\n\nЗ провінцій повідомляють про порядок. Поліція помітила кілька невеликих зібрань; вони розійшлися мирно.",
  },
  paperHomeNoteBody: {
    en: "The capital's papers are divided: some call for change, others for caution. The government has not yet said which way it leans.",
    ru: "Столичные газеты разделились: одни зовут к переменам, другие – к осторожности. Правительство пока не сказало, к чему склоняется.",
    uk: "Столичні газети розділилися: одні кличуть до змін, інші – до обережності. Уряд поки не сказав, до чого схиляється.",
  },
  paperWorldLong: {
    en: "Embassies report a calm period and steady contacts.\n\nThe great powers are exchanging notes, but nothing has come to a break. The diplomats speak of new talks.\n\nTrade with the neighbours goes on as usual; ships and trains run to their timetables.",
    ru: "Посольства сообщают о спокойном периоде и ровных контактах.\n\nВеликие державы обмениваются нотами, но до разрыва дело не доходит. Дипломаты говорят о новых переговорах.\n\nТорговля с соседями идёт обычным порядком; суда и поезда ходят по расписанию.",
    uk: "Посольства повідомляють про спокійний період і рівні контакти.\n\nВеликі держави обмінюються нотами, але до розриву не доходить. Дипломати говорять про нові переговори.\n\nТоргівля із сусідами йде звичайним порядком; судна й потяги ходять за розкладом.",
  },
  paperWorldNoteBody: {
    en: "Travellers report troops on the move near a neighbour's border. Our diplomats have asked for an explanation.",
    ru: "Путешественники сообщают о передвижении войск у границы соседей. Наши дипломаты попросили объяснений.",
    uk: "Мандрівники повідомляють про пересування військ біля кордону сусідів. Наші дипломати попросили пояснень.",
  },
  // The paper's headlines as round 2 of its look asks: who, where and what, with a figure where there is one.
  hFrontWar: {
    en: "{enemy} attacks, {country} holds the line: reinforcements head for the front",
    ru: "{enemy} наступает, {country} держит фронт: подкрепления идут к линии боёв",
    uk: "{enemy} наступає, {country} тримає фронт: підкріплення йдуть до лінії боїв",
  },
  hFrontWarLoss: {
    en: "{enemy} attacks, {country} holds the line: {lost}, reinforcements on the way",
    ru: "{enemy} наступает, {country} держит фронт: {lost}, подкрепления в пути",
    uk: "{enemy} наступає, {country} тримає фронт: {lost}, підкріплення в дорозі",
  },
  hFrontOrders: {
    en: "{country}: {orders} – the ministries report progress",
    ru: "{country}: {orders} – министерства докладывают об исполнении",
    uk: "{country}: {orders} – міністерства доповідають про виконання",
  },
  hFrontQuiet: {
    en: "{country}: a quiet period – the cabinet meets, the provinces are calm",
    ru: "{country}: спокойный период – кабинет заседает, в провинциях тихо",
    uk: "{country}: спокійний період – кабінет засідає, у провінціях тихо",
  },
  hEconomy: {
    en: "{country}: prices hold, factories keep their orders, the harvest is due on time",
    ru: "{country}: цены держатся, заводы сохранили заказы, урожай ждут в срок",
    uk: "{country}: ціни тримаються, заводи зберегли замовлення, урожай чекають вчасно",
  },
  hEconomyNote: {
    en: "The finance ministry drafts next year's budget: a fight over taxes expected in parliament",
    ru: "Минфин составляет бюджет на будущий год: в парламенте ждут спора о налогах",
    uk: "Мінфін складає бюджет на наступний рік: у парламенті чекають суперечки про податки",
  },
  hArmy: {
    en: "General staff: the lines held, new units forming in the rear",
    ru: "Генштаб: позиции удержаны, в тылу формируются новые части",
    uk: "Генштаб: позиції утримано, у тилу формуються нові частини",
  },
  hArmyNote: {
    en: "The call-up on schedule: conscripts report on time, training in the rear camps",
    ru: "Призыв идёт по плану: новобранцы являются в срок, учения – в тыловых лагерях",
    uk: "Призов іде за планом: новобранці з'являються вчасно, навчання – у тилових таборах",
  },
  hHome: {
    en: "Deputies argue over taxes and officials' pay: the opposition calls the budget a fiction",
    ru: "Депутаты спорят о налогах и жалованье: оппозиция называет бюджет фикцией",
    uk: "Депутати сперечаються про податки й платню: опозиція називає бюджет фікцією",
  },
  hHomePraise: {
    en: "The nation stands behind the government: the provinces report order and unanimity",
    ru: "Народ поддерживает правительство: из провинций сообщают о порядке и единодушии",
    uk: "Народ підтримує уряд: з провінцій повідомляють про лад і одностайність",
  },
  hHomeNote: {
    en: "The capital's papers split over reform: some call for change, others for caution",
    ru: "Столичные газеты разошлись в оценке реформ: одни зовут к переменам, другие – к осторожности",
    uk: "Столичні газети розійшлися в оцінці реформ: одні кличуть до змін, інші – до обережності",
  },
  hWorld: {
    en: "{abroad}: diplomats exchange notes, no break in sight, new talks expected",
    ru: "{abroad}: дипломаты обмениваются нотами, до разрыва не доходит, ждут новых переговоров",
    uk: "{abroad}: дипломати обмінюються нотами, до розриву не доходить, чекають нових переговорів",
  },
  hWorldPlain: {
    en: "The great powers exchange notes: no break in sight, new talks expected",
    ru: "Великие державы обмениваются нотами: до разрыва не доходит, ждут новых переговоров",
    uk: "Великі держави обмінюються нотами: до розриву не доходить, чекають нових переговорів",
  },
  hWorldNote: {
    en: "Troops seen near a neighbour's border: our envoys ask for an explanation",
    ru: "У границы соседей замечены войска: наши дипломаты попросили объяснений",
    uk: "Біля кордону сусідів помічено війська: наші дипломати попросили пояснень",
  },
  paperHomePraise: {
    en: "The provinces report order and support for the government's course. Meetings in the factories and villages approved the cabinet's decisions unanimously.\n\nThe ministers thanked the people for their labour. The capital is calm, and the shops are open as usual.",
    ru: "Из провинций сообщают о порядке и поддержке курса правительства. Собрания на заводах и в сёлах единодушно одобрили решения кабинета.\n\nМинистры поблагодарили народ за труд. В столице спокойно, магазины работают как обычно.",
    uk: "З провінцій повідомляють про лад і підтримку курсу уряду. Збори на заводах і в селах одностайно схвалили рішення кабінету.\n\nМіністри подякували народові за працю. У столиці спокійно, крамниці працюють як звичайно.",
  },
  hProvinces: {
    en: "{country}: the provinces report order, the railways run to schedule",
    ru: "{country}: провинции докладывают о порядке, железные дороги работают по расписанию",
    uk: "{country}: провінції доповідають про лад, залізниці працюють за розкладом",
  },
  paperProvincesBody: {
    en: "Governors report that the provinces are calm. The railways run to schedule, and the post and the telegraph work without interruption.\n\nIn the towns the markets are open and the schools at work. The police note no disorder.",
    ru: "Губернаторы докладывают, что в провинциях спокойно. Железные дороги работают по расписанию, почта и телеграф – без перебоев.\n\nВ городах открыты рынки, работают школы. Полиция беспорядков не отмечает.",
    uk: "Губернатори доповідають, що в провінціях спокійно. Залізниці працюють за розкладом, пошта й телеграф – без перебоїв.\n\nУ містах відкриті ринки, працюють школи. Поліція заворушень не помічає.",
  },
  hCulture: {
    en: "The capital's theatre opens its season: the first night sold out",
    ru: "Столичный театр открыл сезон: на премьеру билетов не достать",
    uk: "Столичний театр відкрив сезон: на прем'єру квитків не дістати",
  },
  paperCultureBody: {
    en: "The capital's main theatre opened its season with a new production. The hall was full, and the critics are divided.\n\nThe university announced new courses, and the libraries report more readers than last year.",
    ru: "Главный театр столицы открыл сезон новой постановкой. Зал был полон, критики разошлись во мнениях.\n\nУниверситет объявил новые курсы, а библиотеки сообщают, что читателей больше, чем в прошлом году.",
    uk: "Головний театр столиці відкрив сезон новою виставою. Зала була повна, критики розійшлися в думках.\n\nУніверситет оголосив нові курси, а бібліотеки повідомляють, що читачів більше, ніж торік.",
  },
  quoteWatch: {
    en: "{country} says little of its plans; its neighbours are watching closely.",
    ru: "{country} мало говорит о своих планах; соседи внимательно следят.",
    uk: "{country} мало говорить про свої плани; сусіди уважно стежать.",
  },
  // The foreign press by its city and kind, never a real title (round 2).
  paperLondon: {
    en: "a London morning paper",
    ru: "лондонская утренняя газета",
    uk: "лондонська ранкова газета",
  },
  paperParis: {
    en: "a Paris weekly",
    ru: "парижский еженедельник",
    uk: "паризький тижневик",
  },
  paperNewYork: {
    en: "a New York evening paper",
    ru: "нью-йоркская вечерняя газета",
    uk: "нью-йоркська вечірня газета",
  },
  paperBerlin: {
    en: "the Berlin official organ",
    ru: "берлинский официоз",
    uk: "берлінський офіціоз",
  },
  quoteCourse: {
    en: "{country} keeps its course, but whether its treasury can pay for it is another matter.",
    ru: "{country} держит курс, но хватит ли на него казны – другой вопрос.",
    uk: "{country} тримає курс, але чи вистачить на нього скарбниці – інше питання.",
  },
  quoteWar: {
    en: "The front holds, but the country's papers do not name the price.",
    ru: "Фронт стоит, но цену этого газеты страны не называют.",
    uk: "Фронт стоїть, але ціну цього газети країни не називають.",
  },
  quoteHidden: {
    en: "Travellers speak of queues for bread that the country's papers never mention.",
    ru: "Приезжие рассказывают о хлебных очередях, о которых газеты страны молчат.",
    uk: "Приїжджі розповідають про хлібні черги, про які газети країни мовчать.",
  },
  quoteFree: {
    en: "The country's papers scold their government openly – a sign of health, or of weakness.",
    ru: "Газеты страны открыто бранят правительство – то ли признак здоровья, то ли слабости.",
    uk: "Газети країни відкрито лають уряд – чи то ознака здоров'я, чи то слабкості.",
  },
  paperSecret: {
    en: "The ministers report frankly: nothing of note was hidden this period. Reserves are as published; the mood in the provinces is calm.",
    ru: "Министры докладывают откровенно: за период ничего существенного не скрыто. Резервы такие, как опубликовано; настроение в провинциях спокойное.",
    uk: "Міністри доповідають відверто: за період нічого суттєвого не приховано. Резерви такі, як опубліковано; настрій у провінціях спокійний.",
  },
  paperSecretSoftened: {
    en: "The ministers report: the figures in the papers were softened this period. The ministries' own count is below, and it is worse than published; the mood in the provinces is calm.",
    ru: "Министры докладывают: цифры в газетах за период смягчены. Подсчёт самих министерств – ниже, и он хуже опубликованного; настроение в провинциях спокойное.",
    uk: "Міністри доповідають: цифри в газетах за період пом'якшено. Підрахунок самих міністерств – нижче, і він гірший за опублікований; настрій у провінціях спокійний.",
  },
  notesBody: {
    en: "Embassies report a calm period and steady contacts.",
    ru: "Посольства сообщают о спокойном периоде и ровных контактах.",
    uk: "Посольства повідомляють про спокійний період і рівні контакти.",
  },
  reshuffleTitle: { en: "A cabinet reshuffle", ru: "Перестановки в правительстве", uk: "Перестановки в уряді" },
  reshuffleBody: {
    en: "A minister resigns; the government carries on.",
    ru: "Один из министров ушёл в отставку, правительство продолжает работу.",
    uk: "Один із міністрів пішов у відставку, уряд продовжує роботу.",
  },
  rally: { en: "Rally against prices", ru: "Митинг против роста цен", uk: "Мітинг проти зростання цін" },
  bread: { en: "Cheaper bread", ru: "Дешёвый хлеб", uk: "Дешевий хліб" },
  war: { en: "the war", ru: "война", uk: "війна" },
  meetAgain: {
    en: "{title}: the sides agreed to meet again.",
    ru: "{title}: стороны договорились встретиться снова.",
    uk: "{title}: сторони домовилися зустрітися знову.",
  },
  hear: { en: "We hear you and are ready to talk.", ru: "Мы вас слышим и готовы к разговору.", uk: "Ми вас чуємо і готові до розмови." },
  reservations: { en: "We have reservations.", ru: "У нас есть оговорки.", uk: "У нас є застереження." },
  keepTalking: { en: "The sides agreed to keep talking.", ru: "Стороны договорились продолжить переговоры.", uk: "Сторони домовилися продовжити переговори." },
  workingGroup: {
    en: "A working group meets next month",
    ru: "Рабочая группа соберётся в следующем месяце",
    uk: "Робоча група збереться наступного місяця",
  },
  report: {
    en: "To my mind the period changed little for us. The work goes on, and our plans still hold.",
    ru: "По-моему, период мало что изменил для нас. Работа идёт, наши планы в силе.",
    uk: "На мою думку, період мало що змінив для нас. Робота триває, наші плани в силі.",
  },
  // A minister's view from their own field and the period's figures (engine/prompts.ts buildReportDigest), so the secret sheet's opinions differ.
  reportDeficit: {
    en: "The budget runs a deficit of {money} a year, and {economy}. The treasury can carry it a few months more; after that we must borrow or cut the army's share.",
    ru: "Дефицит бюджета – {money} в год, {economy}. Казна продержится ещё несколько месяцев; потом придётся занимать или урезать долю армии.",
    uk: "Дефіцит бюджету – {money} на рік, {economy}. Скарбниця протримається ще кілька місяців; потім доведеться позичати або урізати частку армії.",
  },
  reportSurplus: {
    en: "The budget is in surplus by {money} a year, and {economy}. I advise keeping the reserve for hard times rather than spending it now.",
    ru: "Бюджет сведён с профицитом в {money} в год, {economy}. Советую не тратить запас сейчас, а беречь его на трудные времена.",
    uk: "Бюджет зведено з профіцитом у {money} на рік, {economy}. Раджу не витрачати запас зараз, а берегти його на важкі часи.",
  },
  reportFront: {
    en: "{enemy} presses, but the front holds; we have {troops} thousand under arms. Supply is my worry: the roads are crowded, and the stocks of shells will not last a long campaign.",
    ru: "{enemy} давит, но фронт держится; под ружьём {troops} тыс. человек. Меня тревожит снабжение: дороги перегружены, а запасов снарядов на долгую кампанию не хватит.",
    uk: "{enemy} тисне, але фронт тримається; під рушницею {troops} тис. осіб. Мене тривожить постачання: дороги перевантажені, а запасів снарядів на довгу кампанію не вистачить.",
  },
  reportArmy: {
    en: "The army stands at {troops} thousand, and the call-up goes to plan. No neighbour is massing troops on our borders, but I advise keeping the reserves ready.",
    ru: "В армии {troops} тыс. человек, призыв идёт по плану. Соседи войск у наших границ не стягивают, но резервы советую держать наготове.",
    uk: "В армії {troops} тис. осіб, призов іде за планом. Сусіди військ біля наших кордонів не стягують, але резерви раджу тримати напоготові.",
  },
  reportCalm: {
    en: "The provinces are calm: unrest stands at {unrest} of 100, and the police report only small meetings. If bread grows dearer, I cannot promise the same next time.",
    ru: "В провинциях спокойно: недовольство – {unrest} из 100, полиция докладывает лишь о небольших собраниях. Если хлеб подорожает, в следующий раз я того же не обещаю.",
    uk: "У провінціях спокійно: невдоволення – {unrest} зі 100, поліція доповідає лише про невеликі зібрання. Якщо хліб подорожчає, наступного разу я того самого не обіцяю.",
  },
  reportRestless: {
    en: "The provinces are restless: unrest stands at {unrest} of 100. The police are stretched thin, and I ask for more of them in the towns before the next market day.",
    ru: "В провинциях неспокойно: недовольство – {unrest} из 100. Полиция на пределе; прошу усилить её в городах до следующего базарного дня.",
    uk: "У провінціях неспокійно: невдоволення – {unrest} зі 100. Поліція на межі; прошу посилити її в містах до наступного ярмаркового дня.",
  },
  // The verdicts on the orders: a result in words after the status ("partly: ..."), different from order to order.
  verdictPartial1: {
    en: "the first steps are taken, but those carrying it out ask for more time and money",
    ru: "первые шаги сделаны, но исполнители просят ещё времени и денег",
    uk: "перші кроки зроблено, але виконавці просять ще часу й грошей",
  },
  verdictSuccess1: {
    en: "the instruction has reached the provinces and is in force; the first reports are in",
    ru: "распоряжение доведено до губерний и уже действует, первые отчёты пришли",
    uk: "розпорядження доведено до губерній і вже діє, перші звіти надійшли",
  },
  verdictPartial2: {
    en: "it has moved, but officials on the ground slow it down",
    ru: "дело сдвинулось, но на местах его тормозят чиновники",
    uk: "справа зрушила, але на місцях її гальмують урядовці",
  },
  verdictSuccess2: {
    en: "done on time: the ministry reports the task closed",
    ru: "исполнено в срок: министерство доложило, что задача закрыта",
    uk: "виконано вчасно: міністерство доповіло, що завдання закрито",
  },
  verdictPartial3: {
    en: "half of it is done; the rest waits on a shortage of people",
    ru: "сделана половина задуманного, остальное упирается в нехватку людей",
    uk: "зроблено половину задуманого, решта впирається в брак людей",
  },
  reportForeign: {
    en: "The envoys are cautious but civil. No neighbour wants a quarrel with us now; we should use the calm to settle the old disputes on paper.",
    ru: "Послы осторожны, но вежливы. Ни один сосед сейчас не хочет ссоры с нами; затишьем стоит воспользоваться, чтобы закрепить старые споры на бумаге.",
    uk: "Посли обережні, але чемні. Жоден сусід зараз не хоче сварки з нами; затишшям варто скористатися, щоб закріпити старі суперечки на папері.",
  },
  reportFailed: {
    en: " One task failed, and I will not hide my concern.",
    ru: " Одна из задач провалена, и я не стану скрывать беспокойства.",
    uk: " Одне із завдань провалено, і я не приховуватиму занепокоєння.",
  },
  keepBudget: {
    en: "Keep the ministry's budget as it is",
    ru: "Сохранить бюджет министерства на прежнем уровне",
    uk: "Зберегти бюджет міністерства на колишньому рівні",
  },
  budgetReason: {
    en: "A little more in taxes and for the army, less for the administration: the deficit stays about where it is.",
    ru: "Чуть больше налогов и денег армии, меньше администрации: дефицит останется примерно прежним.",
    uk: "Трохи більше податків і грошей армії, менше адміністрації: дефіцит лишиться приблизно таким, як є.",
  },
  advice: {
    en: "Our assessment is cautious: hold the line, keep the budget in check and watch the neighbours.",
    ru: "Наша оценка осторожная: держать линию, следить за бюджетом и присматривать за соседями.",
    uk: "Наша оцінка обережна: тримати лінію, стежити за бюджетом і пильнувати сусідів.",
  },
  garrisons: {
    en: "Raise the readiness of the border garrisons",
    ru: "Повысить готовность пограничных гарнизонов",
    uk: "Підвищити готовність прикордонних гарнізонів",
  },
  opName: { en: "Operation Quiet Lantern", ru: "Операция «Тихий фонарь»", uk: "Операція «Тихий ліхтар»" },
  opTarget: { en: "the neighbouring capital", ru: "соседняя столица", uk: "сусідня столиця" },
  opGoal: {
    en: "Rally the opposition against its government",
    ru: "Сплотить оппозицию против её правительства",
    uk: "Згуртувати опозицію проти її уряду",
  },
  opMeans: {
    en: "Money to two opposition papers, organisers on the ground",
    ru: "Деньги двум оппозиционным газетам, организаторы на месте",
    uk: "Гроші двом опозиційним газетам, організатори на місці",
  },
  opTiming: { en: "Six weeks", ru: "Шесть недель", uk: "Шість тижнів" },
  cityShrug: {
    en: "Locals shrug; the old name is dear to some.",
    ru: "Горожане пожимают плечами, но старое имя кому-то дорого.",
    uk: "Містяни знизують плечима, але стара назва комусь дорога.",
  },
  caseMade: { en: "The case was made; most accept it.", ru: "Доводы прозвучали, большинство принимает.", uk: "Аргументи прозвучали, більшість погоджується." },
  colour: {
    en: "A curiosity abroad, a shrug at home.",
    ru: "За рубежом – любопытство, дома – равнодушие.",
    uk: "За кордоном – цікавість, удома – байдужість.",
  },
  note: {
    en: "We have received your note and will consider it carefully.",
    ru: "Мы получили вашу ноту и внимательно её рассмотрим.",
    uk: "Ми отримали вашу ноту й уважно її розглянемо.",
  },
  assembly: { en: "National Assembly", ru: "Национальное собрание", uk: "Національні збори" },
  plot: { en: "Officers' circle", ru: "Кружок офицеров", uk: "Гурток офіцерів" },
  plotBy: { en: "Army officers", ru: "Армейские офицеры", uk: "Армійські офіцери" },
  head: { en: "Head of state", ru: "Глава государства", uk: "Глава держави" },
  movementName: { en: "Civic Forum", ru: "Гражданский форум", uk: "Громадянський форум" },
  movementLeader: { en: "A. Varga", ru: "А. Варга", uk: "А. Варга" },
  figureName: { en: "L. Brandt", ru: "Л. Брандт", uk: "Л. Брандт" },
  frontName: { en: "Northern Front", ru: "Северный фронт", uk: "Північний фронт" },
  successorName: { en: "M. Horvath", ru: "М. Хорват", uk: "М. Горват" },
  regimeDemocracy: { en: "Parliamentary democracy", ru: "Парламентская демократия", uk: "Парламентська демократія" },
  regimeLimited: { en: "Authoritarian republic", ru: "Авторитарная республика", uk: "Авторитарна республіка" },
  regimeParty: { en: "One-party state", ru: "Однопартийное государство", uk: "Однопартійна держава" },
  regimeMilitary: { en: "Military rule", ru: "Военное правление", uk: "Військове правління" },
  regimeAutocracy: { en: "Dictatorship", ru: "Диктатура", uk: "Диктатура" },
  rubberStamp: { en: "Assembly of the nation", ru: "Собрание нации", uk: "Збори нації" },
  rulingParty: { en: "Party of the Nation", ru: "Партия нации", uk: "Партія нації" },
  backMotion: {
    en: "Our faction supports the government's motion: the country needs a firm hand now.",
    ru: "Наша фракция поддерживает предложение правительства: стране сейчас нужна твёрдая рука.",
    uk: "Наша фракція підтримує пропозицію уряду: країні зараз потрібна тверда рука.",
  },
  opposeMotion: {
    en: "We will vote against. The government brings this to the house without answering for what it has already done.",
    ru: "Мы будем голосовать против. Правительство несёт это в зал, не ответив за то, что уже сделало.",
    uk: "Ми голосуватимемо проти. Уряд несе це до залу, не відповівши за те, що вже зробив.",
  },
  talkReply: {
    en: "We have heard you. Put your promises on paper and name the date – until then we do not stand down.",
    ru: "Мы вас услышали. Изложите обещания на бумаге и назовите срок – до тех пор мы не отступим.",
    uk: "Ми вас почули. Викладіть обіцянки на папері й назвіть строк – доти ми не відступимо.",
  },
  talkDeal: {
    en: "They accepted the terms on paper and agreed to stand down while the government keeps its word.",
    ru: "Они приняли условия на бумаге и согласились отступить, пока правительство держит слово.",
    uk: "Вони прийняли умови на папері й погодилися відступити, поки уряд тримає слово.",
  },
} satisfies Record<string, Text>;

const say = (locale: Locale, key: keyof typeof SAY, vars: Record<string, string> = {}) =>
  Object.entries(vars).reduce((text, [k, v]) => text.replace(`{${k}}`, v), SAY[key][locale]);

/** A stage of a turn, told apart by the fields its answer's shape asks for (engine/stagePrompts.ts). */
function turnStageOf(instructions: string): "story" | "world" | "home" | null {
  // The story's own field: an article of the paper has a headline too (engine/paper.ts).
  const headline = instructions.includes('"narrative": "string"');
  const transfers = instructions.includes('"transfers": [');
  const economy = instructions.includes('"economy": [');
  if (headline && !transfers && !economy) return "story";
  // A decision stage (engine/stages.ts): home by its own fields, else the world.
  if (instructions.includes("Yours is a decision:")) return /"(economy|politics|ministries|protests|bills|trade|funds)": /.test(instructions) ? "home" : "world";
  if (transfers && !headline) return "world";
  if (economy && !headline && !transfers) return "home";
  return null;
}

/** The fields each stage of a turn answers with. */
const STAGE_KEYS = {
  // The verdicts first, as the text writes them (engine/stagePrompts.ts SHAPE_FIELDS).
  story: ["orders", "headline", "narrative"],
  world: ["events", "transfers", "newCountries", "warsStarted", "warsJoined", "warsEnded", "alliancesFormed", "alliancesJoined", "alliancesLeft", "leaders", "invitations", "summitsHeld", "sessions", "population"],
  home: ["opposition", "figure", "economy", "politics", "ministries", "protests", "trade", "bills", "acts"],
} as const;

/**
 * How long the stand-in waits before each stage of a turn, so the stages can
 * be watched arrive (GOT_MOCK_STAGE_MS: one figure for all, or three for the
 * story, the world and home); the story is written over its time instead,
 * so the report fills in as it would from a model, and so are translated
 * names (the story's figure). Nothing by default.
 */
function stageDelay(stage: "story" | "world" | "home"): number {
  const figures = (process.env.GOT_MOCK_STAGE_MS ?? "").split(",").map((x) => Number(x.trim())).filter((x) => Number.isFinite(x) && x > 0);
  if (!figures.length) return 0;
  return figures.length >= 3 ? figures[["story", "world", "home"].indexOf(stage)] : figures[0];
}

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (!ms || signal?.aborted) return resolve();
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      resolve();
    });
  });

export async function mockComplete(instructions: string, input: InputMessage[], onDelta?: (d: string) => void, locale: Locale = "en", signal?: AbortSignal): Promise<string> {
  const prompt = input.map((m) => m.content).join("\n");
  // A stage of a turn answers with its own fields of the whole turn's answer.
  const stage = turnStageOf(instructions);
  if (stage) {
    // The story is written over its delay, as a model writes it, so the report can be watched filling in; the others wait, then come at once.
    const delay = stageDelay(stage);
    if (stage !== "story") await wait(delay, signal);
    const whole = mockTurn(prompt, locale);
    const part: Record<string, unknown> = Object.fromEntries(STAGE_KEYS[stage].filter((k) => k in whole).map((k) => [k, whole[k]]));
    const arms = whole.arms as { losses: unknown[]; research: unknown[] };
    if (stage === "world") part.arms = { losses: arms.losses };
    if (stage === "home") part.arms = { research: arms.research };
    // The paper where the stage's shape asks for it (the text, engine/stagePrompts.ts); the secret report only where asked.
    if (instructions.includes('"paper": {')) {
      const { secret, ...paper } = whole.paper as { secret?: unknown };
      part.paper = { ...paper, ...(instructions.includes('"secret"') ? { secret } : {}) };
    }
    const text = JSON.stringify(part);
    return stage === "story" && delay ? streamOut(text, onDelta, { size: 40, ms: (delay * 40) / text.length }) : streamOut(text, onDelta);
  }
  // Each request kind is told apart by the answer shape its instructions ask for.
  const officials = instructions.includes('{ "officials": [');
  // The start's batched requests (engine/setupBatch.ts) first: their shapes hold the lazy requests' own.
  const answer = mockSetupBatch(instructions, prompt, locale) ?? (instructions.includes('{ "bio": "string"')
    ? mockBio(locale)
    : instructions.includes('{ "register": "string"')
    ? mockSpeech(prompt, locale)
    : instructions.includes('{ "formations": [')
    ? mockArmy(prompt, locale)
    : instructions.includes('{ "speeches": [')
    ? mockSession(prompt, locale)
    : instructions.includes('{ "speaker": "string", "said": "string" }')
    ? JSON.stringify({ speaker: /Their spokesman: ([^\n]+?)\.\n/.exec(prompt)?.[1] ?? "", said: say(locale, "talkReply") })
    : instructions.includes('"result": "deal|concession')
    ? JSON.stringify({ result: "deal", note: say(locale, "talkDeal") })
    : instructions.includes('{ "deputies": [')
    ? JSON.stringify({ deputies: deputiesIn(locale, prompt) })
    : instructions.includes('{ "texts": { "id": "string" } }')
    ? mockRewrite(prompt)
    : instructions.includes('{ "names": { "id": "string" } }')
    ? mockNames(prompt, locale)
    : instructions.includes('{ "report": "string"')
    ? mockReport(prompt, locale)
    : instructions.includes('{ "answer": "string"')
      ? mockAdvice(instructions, prompt, locale)
        : instructions.includes('{ "lines": [')
          ? JSON.stringify({ lines: mockSummitLines(prompt, locale) })
          : instructions.includes('{ "outcome": "string", "agreements"')
            ? JSON.stringify({ outcome: say(locale, "keepTalking"), agreements: [say(locale, "workingGroup")] })
            : instructions.includes('{ "candidates": [')
              ? mockCandidates(locale)
              : instructions.includes('{ "options": [')
                ? mockSuggestions(instructions, prompt, locale)
              : instructions.includes('"regime": "string"')
                ? mockPolitics(prompt, locale, officials)
                : officials
                  ? JSON.stringify({ officials: mockOfficials(prompt, locale) })
                  : instructions.includes('"reply"')
                    ? mockDiplomacy(locale)
                    : JSON.stringify(mockTurn(prompt, locale)));
  // The names are written over the story's delay too, so the button's count can be watched (GOT_MOCK_STAGE_MS).
  const pacedNames = instructions.includes('{ "names": { "id": "string" } }') ? stageDelay("story") : 0;
  return pacedNames ? streamOut(answer, onDelta, { size: 12, ms: (pacedNames * 12) / answer.length }) : streamOut(answer, onDelta);
}

/** Texts written again in the game's language (engine/language.ts): given back as they are – the stand-in knows no other words. */
function mockRewrite(prompt: string): string {
  const texts: Record<string, string> = {};
  for (const m of prompt.matchAll(/^([\w.-]+): (".*")$/gm)) texts[m[1]] = JSON.parse(m[2]) as string;
  return JSON.stringify({ texts });
}

/** A war a game master named in play (a 1914 game, 12 Dec 2026), for the stand-in to know beside its own names. */
const PLAYED_NAMES: Text[] = [{ en: "First World War", ru: "Первая мировая война", uk: "Перша світова війна" }];

/**
 * Names put into the player's language (engine/givenNames.ts): the stand-in knows its own parties, people, posts and
 * lines (a protest's title among them) and a name met in play; any other it gives back as it is, and the engine drops it.
 */
function mockNames(prompt: string, locale: Locale): string {
  const known: Text[] = [
    ...PARTIES.flatMap((p) => [p.name, p.leader, p.ideology]),
    ...Object.values(NEW_PARTIES).flatMap((p) => [p.name, p.ideology]),
    ...NEW_LEADERS,
    ...CABINET.flatMap((o) => [o.title, o.name]),
    ...Object.values(SAY),
    ...PLAYED_NAMES,
  ];
  const names: Record<string, string> = {};
  for (const m of prompt.matchAll(/^(n\d+) \((?:person|body|title)\): (".*")$/gm)) {
    const name = JSON.parse(m[2]) as string;
    names[m[1]] = known.find((t) => Object.values(t).includes(name))?.[locale] || name;
  }
  return JSON.stringify({ names });
}

/**
 * The start's batched requests (engine/setupBatch.ts): the army and every
 * listed ministry's deputies; each listed person's life and way of speaking;
 * a prerendered start's texts "translated" as they are (the stand-in knows
 * no other words).
 * Null for any other request.
 */
function mockSetupBatch(instructions: string, prompt: string, locale: Locale): string | null {
  if (instructions.includes('"deputies": { "ministry id"')) {
    const army = JSON.parse(mockArmy(prompt.split("=== FOR TASK 2 ===")[0], locale)) as { formations: unknown[] };
    const ministries = [...prompt.matchAll(/^- \[([\w-]+)\] /gm)].map((m) => m[1]);
    return JSON.stringify({ formations: army.formations, deputies: Object.fromEntries(ministries.map((m, i) => [m, deputiesIn(locale, prompt, i)])) });
  }
  if (instructions.includes('{ "people": [')) {
    const people = [...prompt.matchAll(/^(\d+)\.$/gm)].map((m) => Number(m[1]));
    // No notes come with the batched lives, so the neutral biography goes as its words, its marks read out.
    const bio = plainBio((JSON.parse(mockBio(locale)) as { bio: string }).bio);
    return JSON.stringify({ people: people.map((n) => ({ n, bio, speech: JSON.parse(mockSpeech("", locale)) as unknown })) });
  }
  if (instructions.includes('{ "texts": { "id": {')) {
    const texts = Object.fromEntries([...prompt.matchAll(/^(t\d+): (".*")$/gm)].map((m) => [m[1], { en: JSON.parse(m[2]) as string, ru: JSON.parse(m[2]) as string, uk: JSON.parse(m[2]) as string }]));
    return JSON.stringify({ texts });
  }
  return null;
}

/**
 * A neutral biography (engine/bios.ts) that shows how its marks work: one note
 * on the game master, whose text marks the next one, on the engine.
 */
function mockBio(locale: Locale): string {
  const bio: Text = {
    en: "The ChatGPT [[game-master|game master]] writes this person's life and marks what a player may not know; the offline demo keeps it to this line.",
    ru: "Жизнь этого человека описывает [[game-master|ведущий]] ChatGPT и помечает то, что игроку может быть незнакомо; в офлайн-демо – только эта строка.",
    uk: "Життя цієї людини описує [[game-master|ведучий]] ChatGPT і позначає те, що гравцеві може бути незнайоме; в офлайн-демо – лише цей рядок.",
  };
  const notes: { id: string; title: Text; text: Text }[] = [
    {
      id: "game-master",
      title: { en: "Game master", ru: "Ведущий", uk: "Ведучий" },
      text: {
        en: "The language model that tells each turn's story. It proposes; the [[engine|engine]] decides.",
        ru: "Языковая модель, которая пишет историю каждого хода. Она предлагает, а [[engine|движок]] решает.",
        uk: "Мовна модель, що пише історію кожного ходу. Вона пропонує, а [[engine|рушій]] вирішує.",
      },
    },
    {
      id: "engine",
      title: { en: "The engine", ru: "Движок", uk: "Рушій" },
      text: {
        en: "The game's own rules: they weigh every figure the game master proposes and apply only what fits.",
        ru: "Собственные правила игры: они взвешивают каждую цифру ведущего и применяют только то, что сходится.",
        uk: "Власні правила гри: вони зважують кожну цифру ведучого й застосовують лише те, що сходиться.",
      },
    },
  ];
  return JSON.stringify({ bio: bio[locale], notes: notes.map((n) => ({ id: n.id, title: n.title[locale], text: n.text[locale] })) });
}

/**
 * A plain way of speaking (engine/speech.ts) from the traits and manner the
 * prompt gives: the manner is the register, the traits lead the argument,
 * and no turns of phrase – the stand-in cannot know anyone's.
 */
function mockSpeech(prompt: string, locale: Locale): string {
  const found = /^Traits: ([^;\n]*); manner: (.*?)\.?$/m.exec(prompt);
  const traits = found?.[1]?.trim() ?? "";
  const manner = found?.[2]?.trim() ?? "";
  const register = manner && manner !== "plain" ? `${manner[0].toUpperCase()}${manner.slice(1)}.` : say(locale, "speechRegister");
  return JSON.stringify({
    register,
    phrases: [],
    argues: traits && traits !== "reserved" ? say(locale, "speechArguesFrom", { traits }) : say(locale, "speechArgues"),
    avoids: say(locale, "speechAvoids"),
    tics: "",
  });
}

/** Streams an answer in a few pieces so the progress indicator has something to show; paced, in smaller pieces at a model's speed. */
export async function streamOut(answer: string, onDelta?: (d: string) => void, pace: { size: number; ms: number } = { size: 400, ms: 15 }): Promise<string> {
  for (let i = 0; i < answer.length; i += pace.size) {
    onDelta?.(answer.slice(i, i + pace.size));
    await new Promise((r) => setTimeout(r, pace.ms));
  }
  return answer;
}

/**
 * Acts of state for the orders that ask for them: "Rename X to Y" (or
 * "Переименовать X в Y", "Перейменувати X на Y") gives X the name Y in every
 * language; an order to recolour the country gives it a blue.
 */
function actsFor(orderLines: string[], locale: Locale): unknown[] {
  const acts: unknown[] = [];
  for (const line of orderLines.map((l) => l.trim().replace(/^\d+\.\s*/, ""))) {
    const rename = /(?:rename|переименовать|перейменувати)\s+(.+?)\s+(?:to|into|в|во|на)\s+(.+?)[.!]?$/i.exec(line);
    if (rename) {
      const unquote = (t: string) => t.replace(/[«»"“”„']/g, "").trim();
      const target = /^(the country|our country|страну|нашу страну|країну|нашу країну)$/i.test(unquote(rename[1])) ? "country" : unquote(rename[1]);
      const name = unquote(rename[2]);
      acts.push({ kind: "rename", target, names: { ru: name, uk: name, en: name }, reaction: { unrest: target === "country" ? 6 : 3, note: say(locale, target === "country" ? "caseMade" : "cityShrug") } });
    } else if (/цвет|колір|кольор|перекрас|перефарб|colou?r/i.test(line)) {
      acts.push({ kind: "color", color: "#2a6f97", reaction: { unrest: 1, note: say(locale, "colour") } });
    }
  }
  return acts;
}

function mockTurn(prompt: string, locale: Locale): Record<string, unknown> {
  const player = /PLAYER: .*\[([a-z0-9-]+)\]/.exec(prompt)?.[1] ?? "";
  const period = /PERIOD TO SIMULATE: (\S+) to (\S+)/.exec(prompt);
  // A turn shorter than a week (engine/turnTime.ts): what the stand-in adds – troops, losses, a movement's points – is a week's,
  // spread over the week's turns in whole numbers that add up to it (PM's decision of 16 November); a week and longer as written.
  const periodLine = /PERIOD TO SIMULATE: [^\n]*/.exec(prompt)?.[0] ?? "";
  const step = (Object.keys(STEP_LABEL_EN) as TimeStep[]).find((k) => periodLine.includes(`(${STEP_LABEL_EN[k]})`));
  const share = step ? weekShare(STEP_YEARS[step]) : 1;
  const turnNo = Number(/Turn (\d+)\./.exec(periodLine)?.[1] ?? 0);
  const spread = (x: number) => (share < 1 ? Math.round((turnNo + 1) * x * share) - Math.round(turnNo * x * share) : x);
  const orderLines = (prompt.split("PLAYER ORDERS FOR THIS PERIOD:")[1] ?? "").split("\n").filter((l) => /^\d+\. /.test(l.trim()));
  // Every invited government accepts.
  const section = (title: string) => prompt.split(title)[1]?.split("\n\n")[0] ?? "";
  const proposals = [...section("PLAYER'S PROPOSALS").matchAll(/^- ([\w-]+) \| \w+ \| [^|]+ \| ([^|\n]+)/gm)].flatMap(([, id, invited]) =>
    invited.split(",").map((country) => ({ proposal: id, country: country.trim(), answer: "accept", note: say(locale, "agreed") })),
  );
  // Each ministry with directives has them still under way; its minister writes the report afterwards.
  const ministries = section("MINISTRY DIRECTIVES")
    .split(/\n- /)
    .map((block) => /^-?\s*(chief|military|finance|foreign|interior|intelligence|science) /.exec(block.trim()) && block)
    .filter((block): block is string => Boolean(block))
    .map((block) => {
      const ministry = /(chief|military|finance|foreign|interior|intelligence|science)/.exec(block)![1] as keyof typeof DOING;
      // The note says the work in hand, two lines a ministry in turn (DOING).
      const directives = [...block.matchAll(/^\s+(d[\w-]+):/gm)].map(([, id], i) => ({ id, status: "progress", note: DOING[ministry][locale][i % 2] }));
      return { ministry, matter: "", directives };
    });
  // Summits among other governments only, by their outcome: the player's own wait for the player to attend.
  const summitsHeld = [...section("SUMMITS PLANNED").matchAll(/^- ([\w-]+) \| ([^|]+) \| [^|]* \| (\d{4}-\d{2}-\d{2}) \| ([^|\n]+)/gm)]
    .filter(([, , , date, participants]) => (!period || date < period[2]) && !participants.split(",").map((c) => c.trim()).includes(player))
    .map(([, id, title]) => ({ summit: id, outcome: say(locale, "meetAgain", { title: title.trim() }) }));
  // An order that calls a session: of the bloc it names, or else the first organisation the player belongs to.
  const blocs = [...section("ALLIANCES, PACTS AND ORGANISATIONS").matchAll(/^- ([\w-]+) \| ([^|]+) \| (\w+) \| ([^|\n]+)/gm)]
    .map(([, id, name, kind, members]) => {
      // A bloc most of the world belongs to is written by the countries outside it (engine/prompts.ts blocMembers).
      const but = /every country but (.*)$/.exec(members.trim());
      const listed = (but ? but[1] : members).split(",").map((m) => m.trim());
      return { id, name: name.trim().toLowerCase(), kind, member: but ? !listed.includes(player) : listed.includes(player) };
    })
    .filter((b) => b.member);
  const calling = orderLines.map((l) => l.trim().replace(/^\d+\.\s*/, "")).find((o) => /заседан|засідан|session|созва|скликат|convene/i.test(o));
  const called = calling ? (blocs.find((b) => calling.toLowerCase().includes(b.name) || calling.includes(b.id)) ?? blocs.find((b) => b.kind === "organization")) : undefined;
  const sessions = calling && called ? [{ bloc: called.id, agenda: calling.slice(0, 200) }] : [];
  // A rally about prices in the player's first province; one already under way stays as it is.
  const home = /PLAYER'S PROVINCES[^\n]*\n- ([\w-]+)/.exec(prompt)?.[1];
  const protest = /PROTESTS AGAINST THE GOVERNMENT[^\n]*\n- ([^|]+) \| (\w+)/.exec(prompt);
  const protests = home
    ? [{ title: protest ? protest[1].trim() : say(locale, "rally"), stage: protest ? protest[2] : "rally", size: 20, where: [home], demands: say(locale, "bread") }]
    : [];
  // Every bill and decree passes.
  const bills = [...section("BILLS AND DECREES OF THE PLAYER'S GOVERNMENT").matchAll(/^- (bill-[\w-]+) \|/gm)].map(([, bill]) => ({ bill, status: "passed", note: say(locale, "passed") }));
  // Every trade proposal is accepted.
  const trade = [...section("PLAYER'S TRADE PROPOSALS").matchAll(/^- (deal-[\w-]+) \|/gm)].map(([, deal]) => ({ deal, status: "accepted", note: say(locale, "agreed") }));
  const atWar = player !== "" && section("WARS").includes(player);
  // One piece of news from abroad: the first other country in the list, so the world's news always has an item.
  const abroad = [...section("COUNTRIES (tag").matchAll(/^- ([\w-]+) \|/gm)].map(([, tag]) => tag).find((tag) => tag !== player);
  const population = atWar && (spread(12) || spread(30)) ? [{ country: player, deaths: spread(12), refugees: spread(30), cause: say(locale, "war") }] : [];
  const narrative = [
    say(locale, atWar ? "calmWar" : "calm"),
    orderLines.length ? `${say(locale, /THE PLAYER IS NOT THE GOVERNMENT/.test(prompt) ? "actionsUnderWay" : "ordersUnderWay")}\n${orderLines.map((l) => l.trim()).join("\n")}` : say(locale, "noOrders"),
    say(locale, isDemo() ? "demoNoteSite" : "demoNote"),
  ].join("\n\n");
  // A war costs a few tanks; a directive to the science ministry puts ten more points into the direction furthest behind.
  const split = /RESEARCH OF THE PLAYER'S GOVERNMENT \([^)]*\): ([^\n]*)/.exec(prompt)?.[1] ?? "";
  const behind = [...split.matchAll(/(\w+) \d+% \(([+−])([\d.]+) yr\)/g)]
    .map(([, direction, sign, years]) => ({ direction, ahead: (sign === "−" ? -1 : 1) * Number(years) }))
    .reduce<{ direction: string; ahead: number } | undefined>((worst, d) => (!worst || d.ahead < worst.ahead ? d : worst), undefined);
  const research = ministries.some((m) => m.ministry === "science") && behind && spread(10) ? [{ direction: behind.direction, shift: spread(10) }] : [];
  const arms = { losses: atWar && spread(3) ? [{ country: player, kind: "tanks", lost: spread(3) }] : [], research };
  // A player who leads the opposition: the movement grows a little, and gets a name and a leader if it has none (engine/role.ts).
  const role = /THE PLAYER IS NOT THE GOVERNMENT: [^\n]*/.exec(prompt)?.[0];
  const opposition = role
    ? {
        ...(role.includes("name it in opposition.name") ? { name: say(locale, "movementName") } : {}),
        ...(role.includes("name them in opposition.leader") ? { leader: say(locale, "movementLeader"), gender: "male" } : {}),
        support: spread(1),
        members: spread(2),
        street: spread(2),
        press: spread(1),
      }
    : undefined;
  // A minister or a general: a point more of the leader's ear, a name if they have none; anyone who falls gets a successor (engine/figures.ts, engine/fate.ts).
  const figureRole = /THE PLAYER IS NOT THE LEADER: [^\n]*/.exec(prompt)?.[0];
  const successor = /name the successor in figure\.successor/.test(prompt);
  const figure =
    figureRole || successor
      ? {
          ...(figureRole?.includes("name them in figure.name") ? { name: say(locale, "figureName"), gender: "male" } : {}),
          ...(figureRole?.includes("name it in figure.front") ? { front: say(locale, "frontName") } : {}),
          ...(figureRole ? { influence: spread(1), loyalty: spread(1) } : {}),
          ...(successor ? { successor: say(locale, "successorName") } : {}),
        }
      : undefined;
  // The parties the engine made get their names (engine/partyLife.ts).
  const named = mockNamed(prompt, locale);
  // The enemy in the player's war: the other side's first government in the WARS lines ("- id | name | a, b vs c, d | ...").
  const sides = [...section("WARS").matchAll(/^- [\w-]+ \| [^|]+ \| ([^|]+) vs ([^|]+) \|/gm)].map(([, a, d]) => [a.split(", ").map((t) => t.trim()), d.split(", ").map((t) => t.trim())]);
  const enemy = sides.map(([a, d]) => (a.includes(player) ? d[0] : d.includes(player) ? a[0] : undefined)).find(Boolean);
  const paper = mockPaper(prompt, locale, { player, atWar, enemy, abroad, orders: orderLines.length, tanks: arms.losses.length ? spread(3) : 0 });
  return {
    ...(opposition ? { opposition } : {}),
    ...(figure ? { figure } : {}),
    ...(named.length ? { politics: { named } } : {}),
    headline: paper.articles[0]?.headline ?? say(locale, atWar ? "headlineWar" : "headline"),
    narrative,
    events: [
      { title: say(locale, "notesTitle"), body: say(locale, "notesBody"), kind: "diplomacy", countries: player ? [player] : [] },
      ...(abroad ? [{ title: say(locale, "reshuffleTitle"), body: say(locale, "reshuffleBody"), kind: "politics", countries: [abroad] }] : []),
    ],
    orders: orderLines.map((_, i) => ({ n: i + 1, result: VERDICTS[i % VERDICTS.length][0], note: say(locale, VERDICTS[i % VERDICTS.length][1]) })),
    paper,
    acts: actsFor(orderLines, locale),
    transfers: [],
    newCountries: [],
    warsStarted: [],
    warsJoined: [],
    warsEnded: [],
    alliancesFormed: [],
    alliancesJoined: [],
    alliancesLeft: [],
    leaders: [],
    // The player's books are the engine's: its growth by its causes, its call-up against an enemy at its door. A fixed
    // 2.5% a year and five thousand men a turn read as peace at war (Liza's freeze game of 19 December 2026: France 1914
    // at 888,000 a month into the war, growing).
    economy: [],
    invitations: proposals,
    summitsHeld,
    sessions,
    ministries,
    protests,
    population,
    trade,
    bills,
    arms,
  };
}

/** Two participants answer the player, picked from the meeting's list. */
function mockSummitLines(prompt: string, locale: Locale) {
  const player = /\[([a-z0-9-]+)\]/.exec(prompt)?.[1];
  const tags = [...prompt.matchAll(/^- ([a-z0-9-]+) \|/gm)].map((m) => m[1]).filter((t) => t !== player).slice(0, 2);
  return tags.map((country, i) => ({ country, speaker: "", text: say(locale, i ? "reservations" : "hear") }));
}

/** Two names for each ministry's deputies: the engine seats nobody in two of them (engine/deputies.ts startDeputies). */
const DEPUTY_NAMES: Text[] = [
  { en: "V. Kramer", ru: "В. Крамер", uk: "В. Крамер" },
  { en: "P. Lind", ru: "П. Линд", uk: "П. Лінд" },
  { en: "A. Berger", ru: "А. Бергер", uk: "А. Бергер" },
  { en: "J. Varga", ru: "Й. Варга", uk: "Й. Варга" },
  { en: "M. Costa", ru: "М. Коста", uk: "М. Коста" },
  { en: "T. Nielsen", ru: "Т. Нильсен", uk: "Т. Нільсен" },
  { en: "L. Marek", ru: "Л. Марек", uk: "Л. Марек" },
  { en: "H. Vogel", ru: "Х. Фогель", uk: "Г. Фогель" },
  { en: "C. Dumont", ru: "К. Дюмон", uk: "К. Дюмон" },
  { en: "N. Petrov", ru: "Н. Петров", uk: "Н. Петров" },
  { en: "I. Sorel", ru: "И. Сорель", uk: "І. Сорель" },
  { en: "K. Holm", ru: "К. Хольм", uk: "К. Гольм" },
  { en: "B. Rossi", ru: "Б. Росси", uk: "Б. Россі" },
  { en: "W. Keller", ru: "В. Келлер", uk: "В. Келлер" },
  { en: "Z. Horvat", ru: "З. Хорват", uk: "З. Горват" },
  { en: "E. Falk", ru: "Э. Фальк", uk: "Е. Фальк" },
  { en: "R. Dietz", ru: "Р. Диц", uk: "Р. Діц" },
  { en: "S. Mercier", ru: "С. Мерсье", uk: "С. Мерсьє" },
  { en: "O. Lang", ru: "О. Ланг", uk: "О. Ланг" },
  { en: "G. Toth", ru: "Г. Тот", uk: "Г. Тот" },
  { en: "F. Navarro", ru: "Ф. Наварро", uk: "Ф. Наварро" },
  { en: "D. Steen", ru: "Д. Стен", uk: "Д. Стен" },
  { en: "Y. Baran", ru: "Я. Баран", uk: "Я. Баран" },
  { en: "U. Fischer", ru: "У. Фишер", uk: "У. Фішер" },
  { en: "J. Roth", ru: "Й. Рот", uk: "Й. Рот" },
  { en: "M. Lacroix", ru: "М. Лакруа", uk: "М. Лакруа" },
  { en: "A. Winter", ru: "А. Винтер", uk: "А. Вінтер" },
  { en: "L. Blom", ru: "Л. Блом", uk: "Л. Блом" },
  { en: "T. Kovač", ru: "Т. Ковач", uk: "Т. Ковач" },
  { en: "N. Adler", ru: "Н. Адлер", uk: "Н. Адлер" },
];

/** Two deputies for any ministry, in the interface language: an ambitious climber and the minister's protégé. */
const DEPUTIES: { title: Text; traits: Text[]; manner: Text; competence: number; loyalty: number; bio: Text }[] = [
  {
    title: { en: "First Deputy Minister", ru: "Первый заместитель министра", uk: "Перший заступник міністра" },
    traits: [
      { en: "ambitious", ru: "честолюбивый", uk: "честолюбний" },
      { en: "sharp", ru: "острый ум", uk: "гострий розум" },
    ],
    manner: { en: "quick, a little too eager", ru: "быстро, чуть слишком охотно", uk: "швидко, трохи надто охоче" },
    competence: 4,
    loyalty: 3,
    bio: { en: "Rose fast through the ministry.", ru: "Быстро поднялся в министерстве.", uk: "Швидко піднявся в міністерстві." },
  },
  {
    title: { en: "Deputy Minister", ru: "Заместитель министра", uk: "Заступник міністра" },
    traits: [
      { en: "careful", ru: "осторожный", uk: "обережний" },
      { en: "devoted", ru: "преданный", uk: "відданий" },
    ],
    manner: { en: "measured, formal", ru: "сдержанно, официально", uk: "стримано, офіційно" },
    competence: 3,
    loyalty: 4,
    bio: { en: "Brought in by the minister.", ru: "Его привёл министр.", uk: "Його привів міністр." },
  },
];

/** The deputies of the `nth` ministry of a request, under names its prompt does not have: it lists everyone who serves. */
const deputiesIn = (locale: Locale, prompt: string, nth = 0) => {
  const free = DEPUTY_NAMES.map((name) => name[locale]).filter((name) => !prompt.includes(name)).slice(nth * DEPUTIES.length);
  return DEPUTIES.slice(0, free.length).map((d, i) => ({ name: free[i], title: d.title[locale], traits: d.traits.map((t) => t[locale]), manner: d.manner[locale], competence: d.competence, loyalty: d.loyalty, bio: d.bio[locale] }));
};

/** A cabinet for any date: its posts in the interface language, plain names, the country's own leader at the head. */
const CABINET: { post: string; title: Text; name: Text; traits: Text[]; manner: Text; competence: number; loyalty: number; faction?: Text }[] = [
  {
    post: "chief",
    title: { en: "Chief of Staff", ru: "Глава администрации", uk: "Голова адміністрації" },
    name: { en: "D. Novak", ru: "Д. Новак", uk: "Д. Новак" },
    traits: [
      { en: "schemer", ru: "интриган", uk: "інтриган" },
      { en: "tireless", ru: "неутомимый", uk: "невтомний" },
    ],
    manner: { en: "quiet, knowing", ru: "тихо и со знанием дела", uk: "тихо й зі знанням справи" },
    competence: 4,
    loyalty: 4,
    faction: { en: "The inner circle", ru: "Ближний круг", uk: "Близьке коло" },
  },
  {
    post: "military",
    title: { en: "Chief of the General Staff", ru: "Начальник Генерального штаба", uk: "Начальник Генерального штабу" },
    name: { en: "G. Brandt", ru: "Г. Брандт", uk: "Г. Брандт" },
    traits: [
      { en: "blunt", ru: "прямой", uk: "прямий" },
      { en: "cautious", ru: "осторожный", uk: "обережний" },
    ],
    manner: { en: "short sentences, maps", ru: "коротко, с картами", uk: "коротко, з мапами" },
    competence: 4,
    loyalty: 3,
  },
  {
    post: "finance",
    title: { en: "Minister of the Economy", ru: "Министр экономики", uk: "Міністр економіки" },
    name: { en: "F. Weber", ru: "Ф. Вебер", uk: "Ф. Вебер" },
    traits: [{ en: "pedantic", ru: "педант", uk: "педант" }],
    manner: { en: "numbers first", ru: "сначала цифры", uk: "спершу цифри" },
    competence: 3,
    loyalty: 3,
  },
  {
    post: "industry",
    title: { en: "Minister of Industry", ru: "Министр промышленности", uk: "Міністр промисловості" },
    name: { en: "O. Krause", ru: "О. Краузе", uk: "О. Краузе" },
    traits: [{ en: "practical", ru: "практичный", uk: "практичний" }],
    manner: { en: "tonnes and shifts", ru: "тоннами и сменами", uk: "тоннами й змінами" },
    competence: 3,
    loyalty: 3,
  },
  {
    post: "foreign",
    title: { en: "Foreign Minister", ru: "Министр иностранных дел", uk: "Міністр закордонних справ" },
    name: { en: "E. Moreau", ru: "Э. Моро", uk: "Е. Моро" },
    traits: [
      { en: "polished", ru: "лощёный", uk: "вишуканий" },
      { en: "vain", ru: "тщеславный", uk: "марнославний" },
    ],
    manner: { en: "diplomatic", ru: "дипломатично", uk: "дипломатично" },
    competence: 4,
    loyalty: 2,
    faction: { en: "The westernisers", ru: "Западники", uk: "Західники" },
  },
  {
    post: "interior",
    title: { en: "Minister of the Interior", ru: "Министр внутренних дел", uk: "Міністр внутрішніх справ" },
    name: { en: "P. Hansen", ru: "П. Хансен", uk: "П. Гансен" },
    traits: [
      { en: "hard", ru: "жёсткий", uk: "жорсткий" },
      { en: "suspicious", ru: "подозрительный", uk: "підозріливий" },
    ],
    manner: { en: "curt", ru: "отрывисто", uk: "уривчасто" },
    competence: 3,
    loyalty: 4,
  },
  {
    post: "intelligence",
    title: { en: "Head of Intelligence", ru: "Глава разведки", uk: "Голова розвідки" },
    name: { en: "S. Ilić", ru: "С. Илич", uk: "С. Ілич" },
    traits: [{ en: "secretive", ru: "скрытный", uk: "потайний" }],
    manner: { en: "in estimates", ru: "оценками", uk: "оцінками" },
    competence: 5,
    loyalty: 3,
  },
  {
    post: "science",
    title: { en: "Minister of Science", ru: "Министр науки", uk: "Міністр науки" },
    name: { en: "R. Lindqvist", ru: "Р. Линдквист", uk: "Р. Ліндквіст" },
    traits: [
      { en: "curious", ru: "любознательный", uk: "допитливий" },
      { en: "absent-minded", ru: "рассеянный", uk: "неуважний" },
    ],
    manner: { en: "with caveats", ru: "с оговорками", uk: "із застереженнями" },
    competence: 4,
    loyalty: 3,
  },
];

/** The leader the prompt names ("…, led by Chancellor Adolf Hitler (…)"), without a second office after a semicolon. */
const leaderIn = (prompt: string) => /led by ([^(;\n]+?)(?: \(|;|\. The date|\n|$)/.exec(prompt)?.[1]?.trim();

function mockOfficials(prompt: string, locale: Locale) {
  // The prompt names the leader in English; the cabinet shows them in the player's language.
  const named = leaderIn(prompt);
  const leader = named && leaderName(named, locale);
  return [
    ...(leader
      ? [{ post: "head", title: say(locale, "head"), name: leader, traits: [{ en: "resolute", ru: "решительный", uk: "рішучий" }[locale]], manner: { en: "measured", ru: "взвешенно", uk: "виважено" }[locale], competence: 3, loyalty: 5 }]
      : []),
    ...CABINET.map((o) => ({
      post: o.post,
      title: o.title[locale],
      name: o.name[locale],
      traits: o.traits.map((t) => t[locale]),
      manner: o.manner[locale],
      competence: o.competence,
      loyalty: o.loyalty,
      ...(o.faction ? { faction: o.faction[locale] } : {}),
    })),
  ];
}

/** Names for a rename, or an order tidied: enough to try the buttons without a plan (engine/suggest.ts). */
function mockSuggestions(instructions: string, prompt: string, locale: Locale): string {
  if (instructions.includes("choose a new name")) {
    const current = /now called "([^"]*)"/.exec(prompt)?.[1] ?? "";
    const words = { en: ["National", "Supreme", "People's", "State"], ru: ["Национальный", "Верховный", "Народный", "Государственный"], uk: ["Національний", "Верховний", "Народний", "Державний"] }[locale];
    return JSON.stringify({ options: words.map((w) => `${w} ${current}`.trim()) });
  }
  if (instructions.includes("You correct the description of a ministry")) {
    // Without a game master the correction only tidies: a capital, one space, a full stop.
    const text = (/THE PLAYER'S DESCRIPTION: (.*)/.exec(prompt)?.[1] ?? "").replace(/\s+/g, " ").trim().replace(/[.;,]+$/, "");
    return JSON.stringify({ options: [`${text.replace(/^./, (c) => c.toUpperCase())}.`] });
  }
  if (instructions.includes("You tidy a text the player wrote")) {
    // Any other text, tidied as plainly: a question keeps its question mark.
    const text = (prompt.split("THE PLAYER'S TEXT:")[1] ?? "").replace(/\s+/g, " ").trim().replace(/^./, (c) => c.toUpperCase());
    const ended = /[.!?…]$/.test(text) ? text : `${text}.`;
    const formal = { en: "With respect: ", ru: "Со всем уважением: ", uk: "З повагою: " }[locale];
    return JSON.stringify({ options: [ended, `${formal}${ended.replace(/^./, (c) => c.toLowerCase())}`] });
  }
  const draft = prompt.split("THE DRAFT ORDER:")[1]?.trim() ?? "";
  const tidy = draft.replace(/\s+/g, " ").replace(/^./, (c) => c.toUpperCase()).replace(/[.!]*$/, ".");
  return JSON.stringify({ options: [tidy, tidy.replace(/\.$/, ` – ${{ en: "without delay", ru: "без промедления", uk: "без зволікання" }[locale]}.`)] });
}

function mockCandidates(locale: Locale): string {
  const pick = (t: Text) => t[locale];
  return JSON.stringify({
    candidates: [
      {
        name: pick({ en: "L. Varga", ru: "Л. Варга", uk: "Л. Варга" }),
        background: pick({ en: "Party veteran", ru: "Ветеран партии", uk: "Ветеран партії" }),
        traits: [pick({ en: "loyal", ru: "преданный", uk: "відданий" }), pick({ en: "cautious", ru: "осторожный", uk: "обережний" })],
        manner: pick({ en: "agrees", ru: "соглашается", uk: "погоджується" }),
        competence: 2,
        loyalty: 5,
        pros: [pick({ en: "Never betrays", ru: "Никогда не предаст", uk: "Ніколи не зрадить" })],
        cons: [pick({ en: "Out of his depth", ru: "Не тянет должность", uk: "Не тягне посаду" })],
      },
      {
        name: pick({ en: "T. Lind", ru: "Т. Линд", uk: "Т. Лінд" }),
        background: pick({ en: "Career professional", ru: "Профессионал с карьерой", uk: "Професіонал із кар'єрою" }),
        traits: [pick({ en: "able", ru: "способный", uk: "здібний" }), pick({ en: "independent", ru: "независимый", uk: "незалежний" })],
        manner: pick({ en: "precise", ru: "точно", uk: "точно" }),
        competence: 5,
        loyalty: 2,
        pros: [pick({ en: "Knows the job", ru: "Знает дело", uk: "Знає справу" })],
        cons: [pick({ en: "Has his own views", ru: "Имеет свои взгляды", uk: "Має свої погляди" })],
      },
    ],
  });
}

/** A sitting of parliament: the government's first party backs the motion, the largest opposition party fights it; the government's speech wins over a waverer. */
function mockSession(prompt: string, locale: Locale): string {
  const rows = [...prompt.matchAll(/^- ([^|\n]+?) \| ([^|\n]*?) \| [^|\n]*? \| (\d+) \| (\w+) \| [^|\n]*? \| (for|against|wavering)$/gm)].map((m) => ({ name: m[1], leader: m[2], status: m[4], lean: m[5] }));
  const government = rows.find((r) => r.status === "ruling") ?? rows[0];
  const opposition = rows.find((r) => r.status === "opposition");
  const spoke = /\[GOVERNMENT\][^\n]*$/.test(prompt.trim());
  const waverer = rows.find((r) => r.lean === "wavering");
  return JSON.stringify({
    speeches: [
      ...(government ? [{ party: government.name, speaker: government.leader === "-" ? "" : government.leader, text: say(locale, "backMotion") }] : []),
      ...(opposition ? [{ party: opposition.name, speaker: opposition.leader === "-" ? "" : opposition.leader, text: say(locale, "opposeMotion") }] : []),
    ].slice(0, Math.max(1, rows.length)),
    sway: spoke && waverer ? [{ party: waverer.name, shift: 0.6 }] : [],
  });
}

/** Six parties of any parliament, named plainly; the ruling one is led by the country's own leader. */
const PARTIES: { name: Text; short: string; color: string; leader: Text; ideology: Text; support: number; seats: number; status: string; stance: { economy: number; freedom: number; nation: number } }[] = [
  { name: { en: "Party of Order", ru: "Партия порядка", uk: "Партія порядку" }, short: "PO", color: "#1f5fbf", leader: { en: "", ru: "", uk: "" }, ideology: { en: "Conservative", ru: "Консерваторы", uk: "Консерватори" }, support: 38, seats: 201, status: "ruling", stance: { economy: 4, freedom: -2, nation: 5 } },
  { name: { en: "Farmers' Union", ru: "Крестьянский союз", uk: "Селянська спілка" }, short: "FU", color: "#3d9a4a", leader: { en: "M. Sorel", ru: "М. Сорель", uk: "М. Сорель" }, ideology: { en: "Agrarian", ru: "Аграрии", uk: "Аграрії" }, support: 9, seats: 31, status: "coalition", stance: { economy: -1, freedom: 0, nation: 6 } },
  { name: { en: "Labour", ru: "Рабочая партия", uk: "Робітнича партія" }, short: "LAB", color: "#d23a2f", leader: { en: "J. Baum", ru: "Я. Баум", uk: "Я. Баум" }, ideology: { en: "Social democratic", ru: "Социал-демократы", uk: "Соціал-демократи" }, support: 27, seats: 118, status: "opposition", stance: { economy: -5, freedom: 3, nation: -2 } },
  { name: { en: "Free Voice", ru: "Свободный голос", uk: "Вільний голос" }, short: "FV", color: "#c9a227", leader: { en: "C. Lenz", ru: "К. Ленц", uk: "К. Ленц" }, ideology: { en: "Liberal", ru: "Либералы", uk: "Ліберали" }, support: 15, seats: 62, status: "opposition", stance: { economy: 2, freedom: 8, nation: -6 } },
  { name: { en: "Red Front", ru: "Красный фронт", uk: "Червоний фронт" }, short: "RF", color: "#8b1a1a", leader: { en: "E. Roth", ru: "Э. Рот", uk: "Е. Рот" }, ideology: { en: "Communist", ru: "Коммунисты", uk: "Комуністи" }, support: 6, seats: 0, status: "underground", stance: { economy: -9, freedom: -6, nation: -3 } },
  { name: { en: "Homeland First", ru: "Родина прежде всего", uk: "Батьківщина понад усе" }, short: "HF", color: "#5b3a8c", leader: { en: "F. Kral", ru: "Ф. Краль", uk: "Ф. Краль" }, ideology: { en: "Nationalist", ru: "Националисты", uk: "Націоналісти" }, support: 5, seats: 18, status: "opposition", stance: { economy: 3, freedom: -7, nation: 9 } },
];

/** A name for a party of each camp the engine makes (engine/partyLife.ts), with a leader of no particular country. */
const NEW_PARTIES: Record<string, { name: Text; short: Text; ideology: Text }> = {
  communist: { name: { en: "Workers' Vanguard", ru: "Рабочий авангард", uk: "Робітничий авангард" }, short: { en: "WV", ru: "РА", uk: "РА" }, ideology: { en: "Revolutionary communist", ru: "Революционные коммунисты", uk: "Революційні комуністи" } },
  socialist: { name: { en: "Movement for Social Justice", ru: "Движение за социальную справедливость", uk: "Рух за соціальну справедливість" }, short: { en: "MSJ", ru: "ДСС", uk: "РСС" }, ideology: { en: "Democratic socialist", ru: "Демократические социалисты", uk: "Демократичні соціалісти" } },
  agrarian: { name: { en: "Land and Bread League", ru: "Лига «Земля и хлеб»", uk: "Ліга «Земля і хліб»" }, short: { en: "LBL", ru: "ЗХ", uk: "ЗХ" }, ideology: { en: "Agrarian populist", ru: "Аграрные популисты", uk: "Аграрні популісти" } },
  liberal: { name: { en: "Union of Free Citizens", ru: "Союз свободных граждан", uk: "Союз вільних громадян" }, short: { en: "UFC", ru: "ССГ", uk: "СВГ" }, ideology: { en: "Liberal", ru: "Либералы", uk: "Ліберали" } },
  conservative: { name: { en: "Order and Tradition", ru: "Порядок и традиция", uk: "Порядок і традиція" }, short: { en: "OT", ru: "ПТ", uk: "ПТ" }, ideology: { en: "Conservative", ru: "Консерваторы", uk: "Консерватори" } },
  nationalist: { name: { en: "National Revival", ru: "Национальное возрождение", uk: "Національне відродження" }, short: { en: "NR", ru: "НВ", uk: "НВ" }, ideology: { en: "Nationalist", ru: "Националисты", uk: "Націоналісти" } },
  religious: { name: { en: "Faith and Family", ru: "Вера и семья", uk: "Віра і родина" }, short: { en: "FF", ru: "ВС", uk: "ВР" }, ideology: { en: "Religious conservative", ru: "Религиозные консерваторы", uk: "Релігійні консерватори" } },
  green: { name: { en: "Green Alternative", ru: "Зелёная альтернатива", uk: "Зелена альтернатива" }, short: { en: "GA", ru: "ЗА", uk: "ЗА" }, ideology: { en: "Green", ru: "Зелёные", uk: "Зелені" } },
};
const NEW_LEADERS: Text[] = [
  { en: "N. Veres", ru: "Н. Верес", uk: "Н. Верес" },
  { en: "I. Dorn", ru: "И. Дорн", uk: "І. Дорн" },
  { en: "L. Marek", ru: "Л. Марек", uk: "Л. Марек" },
  { en: "S. Halden", ru: "С. Халден", uk: "С. Халден" },
];

/**
 * Names for the parties the engine made, as the turn's prompt lists them
 * ("- [id] a new movement of the socialist camp …"): the camp's name, and a
 * number after it when another party has that name already.
 */
function mockNamed(prompt: string, locale: Locale): unknown[] {
  const section = prompt.split("NEW PARTIES THE ENGINE MADE")[1]?.split("\n\n")[0] ?? "";
  return [...section.matchAll(/^- \[([\w-]+)\] .*? of the (\w+) camp/gm)].map(([, id, camp], i) => {
    const pick = NEW_PARTIES[camp] ?? NEW_PARTIES.socialist;
    let name = pick.name[locale];
    for (let n = 2; prompt.includes(`- ${name} |`); n += 1) name = `${pick.name[locale]} ${n}`;
    return { party: id, name, short: pick.short[locale], leader: NEW_LEADERS[i % NEW_LEADERS.length][locale], ideology: pick.ideology[locale] };
  });
}

/** A date some years after another. */
const yearsAfter = (date: string, years: number) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + Math.round(years * 365.25));
  return d.toISOString().slice(0, 10);
};

/**
 * Politics as the country's kind of government has them, read from the
 * description the prompt gives: a democracy's six parties and its next
 * election in a couple of years; a dominant party under managed elections;
 * one party in a rubber-stamp assembly, the rest underground or banned and
 * no elections at all, under a dictator, a single party or a junta.
 */
function mockPolitics(prompt: string, locale: Locale, withOfficials = false): string {
  const named = leaderIn(prompt);
  const leader = named ? leaderName(named, locale) : { en: "A. Rector", ru: "А. Ректор", uk: "А. Ректор" }[locale];
  const government = /^The player's country: [^\n]*?\(([^)]*)\)\. The date is/m.exec(prompt)?.[1];
  const date = /The date is (\d{4}-\d{2}-\d{2})/.exec(prompt)?.[1] ?? "2000-01-01";
  const kind = government ? regimeFromText(government) : "limited";
  const parties = PARTIES.map((p) => ({ ...p, name: p.name[locale], leader: p.leader[locale] || leader, ideology: p.ideology[locale] }));
  const base = {
    ...(withOfficials ? { officials: mockOfficials(prompt, locale) } : {}),
    unrest: 25,
    loyalty: { army: 55, police: 75, security: 60, elites: 50 },
    plots: [{ title: say(locale, "plot"), by: say(locale, "plotBy"), kind: "conspiracy", strength: 15, known: true }],
  };
  if (kind === "democracy" || kind === "limited") {
    const managed = kind === "limited";
    // Under managed elections the ruling party holds most of the house.
    const seats: Record<string, number> = managed ? { PO: 290, FU: 31, LAB: 70, FV: 41, RF: 0, HF: 18 } : {};
    return JSON.stringify({
      ...base,
      regime: say(locale, managed ? "regimeLimited" : "regimeDemocracy"),
      nextElection: yearsAfter(date, managed ? 3.1 : 2.3),
      laws: { conscription: "selective", martial: "none", press: managed ? "restricted" : "free", assembly: managed ? "permit" : "free", elections: managed ? "managed" : "free", economy: "mixed", language: "single", alignment: "nonbloc", deathPenalty: "moratorium", exit: "open" },
      parliament: { name: say(locale, "assembly"), seats: 450, threshold: 5 },
      parties: parties.map((p) => (managed ? { ...p, seats: seats[p.short] } : p)),
    });
  }
  // One party sits; the others are underground or banned, and nobody votes.
  return JSON.stringify({
    ...base,
    regime: say(locale, kind === "party" ? "regimeParty" : kind === "military" ? "regimeMilitary" : "regimeAutocracy"),
    laws: { conscription: "universal", martial: "none", press: "state", assembly: "banned", elections: "suspended", economy: "mixed", language: "single", alignment: "aligned", deathPenalty: "applied", exit: "permit" },
    parliament: { name: say(locale, "rubberStamp"), seats: 450 },
    parties: [
      { ...parties[0], name: say(locale, "rulingParty"), short: "PN", support: 70, seats: 450, status: "ruling" },
      { ...parties[2], support: 18, seats: 0, status: "underground" },
      { ...parties[3], support: 7, seats: 0, status: "banned" },
      { ...parties[4], support: 5, seats: 0, status: "underground" },
    ],
  });
}

/** The pages the stand-in fills at least, for the layout's shots. */
const SHOWN_PAGES = 6;

/** Foreign papers the stand-in quotes, by their city's country (the player's own is never foreign): a city and a kind, never a real title (round 2). */
const FOREIGN_PAPERS: { tag: string; key: keyof typeof SAY }[] = [
  { tag: "uk", key: "paperLondon" },
  { tag: "france", key: "paperParis" },
  { tag: "usa", key: "paperNewYork" },
  { tag: "germany", key: "paperBerlin" },
];

/**
 * The stand-in's paper as the master writes it (round 2 of the look, docs/master-and-engine-plan.md): informative headlines,
 * the pages by weight as far as the PAPER line's count, the voice the PRESS line allows, three quotes of the foreign
 * press, and the secret report, frank only where the papers print the truth. No line on the market: the master writes
 * none until the engine's prices reach its prompt.
 */
function mockPaper(
  prompt: string,
  locale: Locale,
  turn: { player: string; atWar: boolean; enemy?: string; abroad?: string; orders: number; tanks: number },
): { articles: { n: number; page: string; weight: number; headline: string; body: string; photo?: string; countries: string[] }[]; abroad: { source: string; text: string; country: string }[]; secret: { text: string } } {
  const name = (tag: string | undefined) => (tag ? (countryName(tag)?.[locale] ?? tag) : "");
  const vars = { country: name(turn.player), enemy: name(turn.enemy), abroad: name(turn.abroad), n: String(turn.tanks || turn.orders) };
  // A press that dresses up the news by 0.3 or more praises the government and keeps silent on the bad (engine/stagePrompts.ts describePress).
  const press = Number(/dresses up the news by ([\d.]+) of 1/.exec(prompt)?.[1] ?? 0);
  const praise = press >= 0.3;
  // The stand-in fills six pages at least, so the layout's shots show a full paper (Petr, 1 December); a live master
  // writes as many as the PAPER line says.
  const pages = Math.max(SHOWN_PAGES, Number(/PAPER: (\d+) pages/.exec(prompt)?.[1] ?? 0));
  const about = turn.player ? [turn.player] : [];
  const story = (page: string, weight: number, headline: string, body: string, photo?: string) => ({ page, weight, headline, body, ...(photo ? { photo } : {}), countries: about });
  const front = turn.atWar
    ? say(locale, turn.tanks ? "hFrontWarLoss" : "hFrontWar", { ...vars, lost: counted(locale, TANKS_LOST[locale], turn.tanks) })
    : say(locale, turn.orders ? "hFrontOrders" : "hFrontQuiet", { ...vars, orders: counted(locale, ORDERS_UNDER_WAY[locale], turn.orders) });
  // The pages by weight: the period's main news first, related subjects together.
  const groups = [
    [story(turn.atWar ? "army" : "front", 5, front, [...(turn.atWar ? [say(locale, "paperFrontWar")] : []), say(locale, "paperFrontBody")].join("\n\n"), turn.atWar ? "war" : "speech")],
    ...(turn.atWar ? [[story("army", 4, say(locale, "hArmy"), say(locale, "paperArmyLong"), "battle"), story("army", 2, say(locale, "hArmyNote"), say(locale, "paperArmyNoteBody"))]] : []),
    [story("economy", 3, say(locale, "hEconomy", vars), say(locale, "paperEconomyLong")), story("economy", 1, say(locale, "hEconomyNote"), say(locale, "paperEconomyNoteBody"))],
    praise
      ? [story("home", 3, say(locale, "hHomePraise"), say(locale, "paperHomePraise"), "parliament")]
      : [story("home", 3, say(locale, "hHome"), say(locale, "paperHomeLong"), "parliament"), story("home", 1, say(locale, "hHomeNote"), say(locale, "paperHomeNoteBody"))],
    [story("home", 2, say(locale, "hProvinces", vars), say(locale, "paperProvincesBody"))],
    [story("world", 2, turn.abroad ? say(locale, "hWorld", vars) : say(locale, "hWorldPlain"), say(locale, "paperWorldLong")), story("world", 1, say(locale, "hWorldNote"), say(locale, "paperWorldNoteBody"))],
    [story("front", 1, say(locale, "hCulture"), say(locale, "paperCultureBody"))],
  ];
  const articles = groups.slice(0, pages).flatMap((group, i) => group.map((a) => ({ n: i + 1, ...a })));
  const papers = FOREIGN_PAPERS.filter((f) => f.tag !== turn.player).slice(0, 3);
  const quotes = [turn.atWar ? "quoteWar" : "quoteCourse", praise ? "quoteHidden" : "quoteFree", "quoteWatch"] as const;
  return {
    articles,
    abroad: papers.map((f, i) => ({ source: say(locale, f.key), text: say(locale, quotes[i], vars), country: f.tag })),
    // Frank only when the papers print the truth: a press that dresses up the news leaves the published figures short of
    // the real ones, and the report's table shows the gap.
    secret: { text: say(locale, press > 0 ? "paperSecretSoftened" : "paperSecret") },
  };
}

/** The verdicts the stand-in gives the orders in turn: a result and its words, never the same twice running. */
const VERDICTS: ["success" | "partial", keyof typeof SAY][] = [
  ["partial", "verdictPartial1"],
  ["success", "verdictSuccess1"],
  ["partial", "verdictPartial2"],
  ["success", "verdictSuccess2"],
  ["partial", "verdictPartial3"],
];

/** Tanks lost, in each language's plural forms. */
const TANKS_LOST: Record<Locale, Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }> = {
  en: { one: "{n} tank lost", other: "{n} tanks lost" },
  ru: { one: "потерян {n} танк", few: "потеряны {n} танка", many: "потеряно {n} танков", other: "потеряно {n} танка" },
  uk: { one: "втрачено {n} танк", few: "втрачено {n} танки", many: "втрачено {n} танків", other: "втрачено {n} танка" },
};

/** Orders in hand, in each language's plural forms. */
const ORDERS_UNDER_WAY: Record<Locale, Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }> = {
  en: { one: "{n} order under way", other: "{n} orders under way" },
  ru: { one: "{n} указ в работе", few: "{n} указа в работе", many: "{n} указов в работе", other: "{n} указа в работе" },
  uk: { one: "{n} указ у роботі", few: "{n} укази у роботі", many: "{n} указів у роботі", other: "{n} указу у роботі" },
};

/** A count in its plural form. */
function counted(locale: Locale, forms: Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }, n: number): string {
  return (forms[new Intl.PluralRules(locale).select(n)] ?? forms.other).replace("{n}", n.toLocaleString(locale));
}

/** A digest's money ("$3700 bn") in the player's language and a readable unit ("$3.7 tn"). */
function moneyIn(locale: Locale, money: string): string {
  return money.replace(/\$([\d.]+) bn/, (_, bn: string) => {
    const abs = Number(bn);
    const [n, unit] = abs >= 1000 ? [abs / 1000, "tn"] : abs >= 1 ? [abs, "bn"] : [abs * 1000, "M"];
    const text = String(Math.round(n * 10) / 10);
    const units: Record<string, string> = { tn: "трлн", bn: "млрд", M: "млн" };
    return locale === "en" ? `$${text} ${unit}` : `${text.replace(".", ",")} ${units[unit]} $`;
  });
}

/** The economy's growth, or its fall, in a minister's words. */
const GROWS: Record<Locale, string> = { en: "growth is {n}%", ru: "рост экономики – {n}%", uk: "зростання економіки – {n}%" };
const SHRINKS: Record<Locale, string> = { en: "the economy shrinks by {n}%", ru: "спад экономики – {n}%", uk: "спад економіки – {n}%" };

/**
 * What a ministry is doing on a directive still under way. The note says the work, never the status the sheet already
 * shows beside it ("in progress. Under way." – PM, 1 December); two lines a ministry, taken in turn.
 */
const DOING: Record<"chief" | "military" | "finance" | "foreign" | "interior" | "intelligence" | "science", Record<Locale, [string, string]>> = {
  chief: {
    en: ["The chancellery has sent the orders to the ministries and checks how they are carried out.", "The government's office meets the ministers on it every week."],
    ru: ["Канцелярия разослала распоряжения по министерствам и следит за исполнением.", "Аппарат правительства каждую неделю собирает по нему министров."],
    uk: ["Канцелярія розіслала розпорядження міністерствам і стежить за виконанням.", "Апарат уряду щотижня збирає з цього міністрів."],
  },
  military: {
    en: ["The staff is moving units up and squaring the plan with the commanders.", "The general staff is checking the stocks of shells and fuel for it."],
    ru: ["Штаб перебрасывает части и сводит план с командующими.", "Генштаб проверяет под это запасы снарядов и горючего."],
    uk: ["Штаб перекидає частини і зводить план із командувачами.", "Генштаб перевіряє під це запаси снарядів і пального."],
  },
  finance: {
    en: ["The ministry is finding the money in the budget and drawing up the estimate.", "The treasury has opened the credit and pays it out month by month."],
    ru: ["Министерство ищет деньги в бюджете и составляет смету.", "Казначейство открыло кредит и платит помесячно."],
    uk: ["Міністерство шукає гроші в бюджеті й складає кошторис.", "Казначейство відкрило кредит і платить щомісяця."],
  },
  foreign: {
    en: ["The envoys are sounding out the capitals concerned.", "The ministry is drafting the notes and arranging the talks."],
    ru: ["Послы выясняют позицию в нужных столицах.", "Министерство готовит ноты и договаривается о переговорах."],
    uk: ["Посли з'ясовують позицію в потрібних столицях.", "Міністерство готує ноти й домовляється про переговори."],
  },
  interior: {
    en: ["The police have stepped up patrols, and the local authorities report every week.", "The ministry has sent instructions to the regions and checks them."],
    ru: ["Полиция усилила патрули, местные власти докладывают каждую неделю.", "Министерство разослало инструкции на места и проверяет исполнение."],
    uk: ["Поліція посилила патрулі, місцева влада звітує щотижня.", "Міністерство розіслало інструкції на місця й перевіряє виконання."],
  },
  intelligence: {
    en: ["Agents are in place and gathering what is needed.", "The service is recruiting sources and checking them."],
    ru: ["Агенты на месте и собирают нужные сведения.", "Служба вербует источники и перепроверяет их."],
    uk: ["Агенти на місці й збирають потрібні відомості.", "Служба вербує джерела й перевіряє їх."],
  },
  science: {
    en: ["The laboratories have the task, and the first trials have begun.", "The institutes are drawing up the programme, and the equipment is ordered."],
    ru: ["Лаборатории получили задачу, начались первые опыты.", "Институты составляют программу, оборудование заказано."],
    uk: ["Лабораторії отримали завдання, почалися перші досліди.", "Інститути складають програму, обладнання замовлено."],
  },
};

/** Which ministry a view is asked of, by the persona its brief opens with (engine/advisors.ts ADVISOR_PERSONAS). */
const MINISTRY_BY_PERSONA: [RegExp, "finance" | "military" | "foreign" | "interior"][] = [
  [/the minister of the economy/, "finance"],
  [/the chief of the general staff/, "military"],
  [/the foreign minister/, "foreign"],
  [/the minister of the interior/, "interior"],
];

/**
 * A minister's view from their own field and the period's figures in the digest the request carries (engine/prompts.ts
 * buildReportDigest): the economy on the budget and growth, the general staff on the front and the army, the interior on
 * the provinces' unrest; the rest a general view. Unrest from 50 of 100 is restless – a stand-in's cut, not a game rule.
 */
function reportText(prompt: string, locale: Locale): string {
  const persona = /THE MINISTER WHO SPEAKS[^\n]*/.exec(prompt)?.[0] ?? "";
  const ministry = MINISTRY_BY_PERSONA.find(([re]) => re.test(persona))?.[1];
  const decimal = (x: string) => (locale === "en" ? x : x.replace(".", ","));
  if (ministry === "finance") {
    const budget = /; (deficit|surplus) (\$[\d.]+ bn);/.exec(prompt);
    const growth = /a year; growth ([−-]?[\d.]+)%/.exec(prompt)?.[1];
    if (budget && growth) {
      const rate = Number(growth.replace("−", "-"));
      const economy = (rate < 0 ? SHRINKS : GROWS)[locale].replace("{n}", decimal(String(Math.abs(rate))));
      return say(locale, budget[1] === "deficit" ? "reportDeficit" : "reportSurplus", { money: moneyIn(locale, budget[2]), economy });
    }
  }
  if (ministry === "military") {
    const troops = /soldiers [\d.]+ → ([\d.]+) thousand/.exec(prompt)?.[1];
    const player = /The government of [^[\n]+\[([a-z0-9-]+)\]/.exec(prompt)?.[1] ?? "";
    const war = /- wars: [^(\n]*\(([^)]*?) vs ([^)]*?), since/.exec(prompt);
    const sides = war ? [war[1].split(", "), war[2].split(", ")] : [];
    const enemy = sides.find((side) => !side.includes(player))?.[0];
    if (troops) {
      const count = Math.round(Number(troops)).toLocaleString(locale);
      return enemy ? say(locale, "reportFront", { enemy: countryName(enemy)?.[locale] ?? enemy, troops: count }) : say(locale, "reportArmy", { troops: count });
    }
  }
  if (ministry === "interior") {
    const unrest = /unrest (\d+)\/100/.exec(prompt)?.[1];
    if (unrest) return say(locale, Number(unrest) >= 50 ? "reportRestless" : "reportCalm", { unrest });
  }
  return say(locale, ministry === "foreign" ? "reportForeign" : "report");
}

/** A minister gives their view after the turn, from their own field and without their name: the card heads it with them. One whose directive failed is uneasy about it. */
function mockReport(prompt: string, locale: Locale): string {
  const failed = /— failed/.test(prompt);
  // A secret the minister must tell comes first, in the engine's own wording (engine/secrets.ts tellLines).
  const secret = [...prompt.matchAll(/The engine's own wording of it: «([^\n]+)»$/gm)].map((m) => m[1]).join(" ");
  return JSON.stringify({
    report: `${secret ? `${secret} ` : ""}${reportText(prompt, locale)}${failed ? say(locale, "reportFailed") : ""}`,
    stance: failed ? "uneasy" : "loyal",
    grievance: "",
  });
}

/** A question that asks a minister to change something: the stand-in proposes only then, as a minister does. */
const ASKS_CHANGE = /(измен|перераспредел|сдвин|поменя|раздели|приоритет|змін|перерозпод|пріоритет|change|shift|split|redistribut|prioriti)/i;

/** A question that asks for an order or what to do: the stand-in drafts one only then. */
const ASKS_ORDER = /(что делать|что нам делать|приказ|подготовь|составь|що робити|наказ|підготуй|склади|what should|what do we do|draft|an order)/i;

function mockAdvice(instructions: string, prompt: string, locale: Locale): string {
  // Ministers who plan operations always sketch one, so the approval card can be tried.
  const operation = instructions.includes('"operation": {')
    ? { name: say(locale, "opName"), target: say(locale, "opTarget"), goal: say(locale, "opGoal"), means: say(locale, "opMeans"), timing: say(locale, "opTiming"), secrecy: "deniable" }
    : undefined;
  const question = prompt.slice(prompt.lastIndexOf("ASKS:") + 5);
  const asked = ASKS_CHANGE.test(question);
  const proposal =
    asked && instructions.includes('"proposal": { "research"') ? { research: { military: 20, industry: 20, agriculture: 10, medicine: 10, science: 20, communications: 10, strategic: 10 } } : undefined;
  const orders = ASKS_ORDER.test(question) ? [say(locale, "garrisons")] : undefined;
  return JSON.stringify({
    answer: say(locale, "advice"),
    ...(orders ? { orders } : {}),
    ...(operation ? { operation } : {}),
    ...(proposal ? { proposal } : {}),
    ...(instructions.includes('"budget": {') ? mockBudget(prompt, locale) : {}),
  });
}

/** Asked about the budget, the economy minister proposes a modest shift: a little more tax and army, less administration. */
function mockBudget(prompt: string, locale: Locale): { budget?: Record<string, number | string> } {
  const asked = prompt.slice(prompt.lastIndexOf("ASKS:"));
  if (!/бюдж|budget|налог|податк|tax|деньг|грош|money|дефицит|дефіцит|deficit|расход|видат|spend/i.test(asked)) return {};
  const now = /THE BUDGET NOW \(\$bn a year\): revenue ([\d.]+); army ([\d.]+); industry ([\d.]+); social ([\d.]+); other ([\d.]+)/.exec(prompt);
  if (!now) return {};
  const [revenue, army, industry, social, other] = now.slice(1).map(Number);
  const r = (v: number) => Math.round(v * 100) / 100;
  return { budget: { revenue: r(revenue * 1.03), army: r(army * 1.1), industry: r(industry), social: r(social), other: r(other * 0.9), reason: say(locale, "budgetReason") } };
}

/** The army as a plausible split of its field strength: two armies on the front (or the borders), a reserve near the capital, a fleet and an air force. */
function mockArmy(prompt: string, locale: Locale): string {
  const field = Number(/about (\d+) divisions/.exec(prompt)?.[1] ?? 0);
  const section = (title: string) => {
    const at = prompt.indexOf(title);
    if (at < 0) return [];
    const ids: string[] = [];
    for (const line of prompt.slice(at).split("\n").slice(1)) {
      const m = /^- ([^:\s]+):/.exec(line);
      if (!m) break;
      ids.push(m[1]);
    }
    return ids;
  };
  const front = section("FRONT PROVINCES");
  const own = section("PROVINCES YOU MAY NAME");
  const line = front.length ? front : own;
  const half = Math.max(1, Math.ceil(line.length / 2));
  const NAMES = {
    first: { en: "1st Army", ru: "1-я армия", uk: "1-ша армія" },
    second: { en: "2nd Army", ru: "2-я армия", uk: "2-га армія" },
    reserve: { en: "Reserve Army", ru: "Резервная армия", uk: "Резервна армія" },
    fleet: { en: "The Fleet", ru: "Флот", uk: "Флот" },
    air: { en: "Air Force", ru: "Военно-воздушные силы", uk: "Військово-повітряні сили" },
    front: { en: "The main front", ru: "Главный фронт", uk: "Головний фронт" },
    rear: { en: "Around the capital", ru: "Под столицей", uk: "Біля столиці" },
    note: { en: "An offline estimate: sign in with ChatGPT for the real picture.", ru: "Оценка офлайн-ведущего: войдите через ChatGPT, чтобы узнать точнее.", uk: "Оцінка офлайн-ведучого: увійдіть через ChatGPT, щоб дізнатися точніше." },
  } satisfies Record<string, Text>;
  const formations = [
    { name: NAMES.first[locale], kind: "army", divisions: Math.round(field * 0.4), theatre: NAMES.front[locale], provinces: line.slice(0, half).slice(0, 8), note: NAMES.note[locale] },
    { name: NAMES.second[locale], kind: "army", divisions: Math.round(field * 0.3), theatre: NAMES.front[locale], provinces: line.slice(half).slice(0, 8), note: "" },
    { name: NAMES.reserve[locale], kind: "reserve", divisions: Math.round(field * 0.2), theatre: NAMES.rear[locale], provinces: own.slice(0, 3), note: "" },
    { name: NAMES.fleet[locale], kind: "fleet", divisions: 0, theatre: "", provinces: [], note: "" },
    { name: NAMES.air[locale], kind: "air", divisions: 0, theatre: "", provinces: [], note: "" },
  ];
  // The date's real generals command the armies, as the engine names them (engine/formations.ts generalFor).
  const generals = generalsIn(prompt, locale);
  formations.forEach((f, i) => {
    if (i < 3 && generals[i]) (f as { commander?: string }).commander = generals[i];
  });
  return JSON.stringify({ formations });
}

/** The military people of the army's country on the start date nearest before its date (engine/figures.data.ts), in the player's language. */
function generalsIn(prompt: string, locale: Locale): string[] {
  const tag = /^COUNTRY: .*\[([a-z0-9-]+)\]/m.exec(prompt)?.[1];
  const year = Number(/^DATE: (\d{4})/m.exec(prompt)?.[1] ?? 0);
  if (!tag || !year) return [];
  const date = Object.keys(FIGURES).filter((d) => Number(d) <= year).sort().at(-1);
  return (date ? (FIGURES[date]?.[tag]?.military ?? []) : []).flatMap((id) => {
    const p = knownById(id);
    return p && aliveIn(p, year) ? [p.name[locale] ?? p.name.en] : [];
  });
}

function mockDiplomacy(locale: Locale): string {
  return JSON.stringify({
    reply: say(locale, "note"),
    stance: "neutral",
    summary: "The government acknowledged the message without committing to anything.",
  });
}
