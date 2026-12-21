// The tutorial's branching turns as a real game master answered them
// (scenarios/tutorial.ts TUTORIAL_BRANCHES): written by tests/record-demo.test.ts
// from a ChatGPT run, never by hand. Each answer is the model's own JSON for
// a turn's three stages, in each language; the engine reads it through the
// same schema and sanitizer as a live answer (engine/tutorial.ts).
import type { Locale } from "../types";

/** One stage's answer as the model sent it. */
export type RecordedStage = Record<string, unknown>;

/** A turn's three stages for one choice in one language. */
export interface RecordedAnswer {
  story: RecordedStage;
  world: RecordedStage;
  home: RecordedStage;
}

/** By "<turn>:<choice id>" (turn 1 to 4), each language's answer. A turn plays from them once every choice has all three languages. */
export const RECORDED_TURNS: Record<string, Partial<Record<Locale, RecordedAnswer>>> = {
  "1:kyiv": {
    "ru": {
      "story": {
        "headline": "Киев удержан, аэродром Гостомеля потерян",
        "narrative": "К утру 3 марта Киев остаётся под контролем Украины. Владимир Зеленский остался в столице. По распоряжению правительства резервы и территориальная оборона вступили в бой за Гостомель и на северных подступах к Киеву. Российские войска удерживают аэродром, сам Гостомель остаётся спорным. Чернобыль и Иванков заняты российскими войсками, но в Киев они за неделю не вошли.\n\nУкраина удержала Чернигов, Конотоп, Сумы, Харьков, Купянск и Лисичанск. Украинские армии сохранили рубежи в Донбассе, у Мариуполя и на Геническом направлении. На другом участке южного фронта Россия заняла Херсон. Из занятых районов поступают сообщения о перебоях со связью и доставкой лекарств: местные службы не могут добраться до части жителей. Кабинет сохранил парламентское большинство, выборы при военном положении не проводятся.\n\nАндрей Ермак поставил доклады Генштаба первыми в повестке президента; Валерий Залужный исполнил распоряжение правительства. Денис Монастырский следил за оппозиционными партиями, Кирилл Буданов продолжал разведывательную работу по России. Сергей Марченко увеличил годовое финансирование промышленности на 50 млн долларов, Юлия Свириденко разместила заказ на 90 артиллерийских орудий. Михаил Фёдоров пока не менял распределение средств. Посольства продолжили обычную работу.\n\nСША, Великобритания и страны ЕС объявили финансовые санкции против России. НАТО усиливает восточный фланг, но в войну не вступает. Беларусь предоставила России свою территорию для вторжения, сама формально в войну не вступив. Швеция и Финляндия начали консультации о возможном вступлении в НАТО. Литва выразила протест после высылки её дипломатов из России; дальнейших мер не последовало. Москва отказала движению Ичкерии в автономии, а Шри-Ланка удовлетворила требование Тамил-Илама об автономии.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Резервы и тероборона помогли удержать Киев, но сил не хватило, чтобы вернуть аэродром Гостомеля и взять под контроль северные подступы; для этого нужны дополнительные подготовленные части."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Киев удержан, аэродром Гостомеля потерян",
            "body": "К утру 3 марта Киев остаётся под контролем Украины, Владимир Зеленский не покинул столицу. Резервы и территориальная оборона помогли удержать Киев, но не смогли вернуть аэродром и установить контроль над северными подступами. Российские войска удерживают аэродром, Чернобыль и Иванков; за сам Гостомель продолжаются бои.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Российские войска заняли Херсон",
            "body": "На других участках украинские армии удержали Чернигов, Конотоп, Сумы, Харьков, Купянск и Лисичанск, а также свои рубежи в Донбассе, у Мариуполя и на Геническом направлении. В занятых районах перебои со связью и доставкой лекарств мешают местным службам помочь части жителей.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Кабинет сохраняет большинство",
            "body": "При военном положении выборы не проводятся; кабинет сохранил парламентское большинство, а посольства продолжили обычную работу. Андрей Ермак поставил доклады Генштаба первыми в повестке президента, Валерий Залужный исполнил распоряжение правительства. Денис Монастырский следил за деятельностью оппозиционных партий, Кирилл Буданов продолжал разведывательную работу по России.",
            "kind": "politics",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Правительство увеличило финансирование промышленности",
            "body": "Сергей Марченко увеличил годовое финансирование промышленности на 50 млн долларов, а Юлия Свириденко разместила заказ на 90 артиллерийских орудий. Михаил Фёдоров пока не менял распределение средств.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "США, Великобритания и ЕС объявили финансовые санкции",
            "body": "Ограничения затронули операции с рядом российских банков и доступ к западному финансированию; в России усилилось давление на рубль, а европейские компании пересматривают расчёты с российскими контрагентами. НАТО усиливает восточный фланг, но в войну не вступает. Беларусь предоставила России свою территорию для вторжения, формально оставшись вне войны.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "russia",
              "belarus",
              "usa",
              "uk",
              "poland",
              "germany",
              "france"
            ]
          },
          {
            "title": "Стокгольм и Хельсинки начали консультации о НАТО",
            "body": "Шведские и финские дипломаты выясняют, какую поддержку получило бы возможное вступление в альянс; решения о членстве нет. Литва выразила протест после высылки её дипломатов из России, но дальнейших мер не последовало.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland",
              "lithuania",
              "russia"
            ]
          },
          {
            "title": "Москва и Коломбо по-разному ответили на требования автономии",
            "body": "Россия отказала движению Ичкерии в автономии. Власти Шри-Ланки удовлетворили требование движения Тамил-Илама об автономии.",
            "kind": "politics",
            "countries": [
              "russia",
              "sri-lanka"
            ]
          },
          {
            "title": "Правительственные силы Йемена продвинулись в Эль-Джауфе",
            "body": "Правительственные силы заняли часть позиций хуситов в Эль-Джауфе и на севере Мариба. Хуситы сохранили контроль над Саной, и продвижение не изменило общего положения сторон.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "saudi-arabia",
              "stc"
            ]
          },
          {
            "title": "На севере Сирии продолжились локальные бои",
            "body": "Сирийские демократические силы расширили зону своего контроля в районе Манбиджа, но сам город остался под контролем Турции. Перемирие в Идлибе сохранилось.",
            "kind": "war",
            "countries": [
              "syria",
              "sdf",
              "turkey",
              "hts"
            ]
          },
          {
            "title": "Эфиопские силы продвинулись в нагорье Тыграя",
            "body": "Эфиопские силы при поддержке Эритреи вытеснили подразделения Тыграя с части позиций в нагорье. Мэкэле остался под контролем тыграйских властей.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-kyiv-2",
            "to": "russia",
            "mode": "contest",
            "share": 24,
            "towns": [
              "Chornobyl",
              "Ivankiv"
            ]
          },
          {
            "region": "ua-kherson",
            "to": "russia",
            "mode": "contest",
            "share": 32,
            "towns": [
              "Kherson"
            ]
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 39,
            "towns": []
          },
          {
            "region": "ye-ma-rib-p2",
            "to": "yemen",
            "mode": "contest",
            "share": 60,
            "towns": []
          },
          {
            "region": "sy-aleppo-manbij",
            "to": "sdf",
            "mode": "contest",
            "share": 43,
            "towns": []
          },
          {
            "region": "et-tigray-ethiopian-highlands-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 75,
            "towns": [
              "Sheraro",
              "May Cadera",
              "Abala",
              "Adebaye"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 1.12,
            "refugees": 540,
            "to": "poland",
            "cause": "Боевые действия и массовый выезд жителей из Украины."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 105,
            "to": "hungary",
            "cause": "Выезд беженцев из Украины."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 83,
            "to": "moldova",
            "cause": "Выезд беженцев из Украины."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 69,
            "to": "slovakia",
            "cause": "Выезд беженцев из Украины."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 57,
            "to": "romania",
            "cause": "Выезд беженцев из Украины."
          },
          {
            "country": "russia",
            "deaths": 1.35,
            "refugees": 0,
            "cause": "Военные потери в Украине."
          },
          {
            "country": "yemen",
            "deaths": 0.18,
            "refugees": 0,
            "cause": "Боевые действия в Эль-Джауфе и Марибе."
          },
          {
            "country": "turkey",
            "deaths": 0.016,
            "refugees": 0,
            "cause": "Военные потери на севере Сирии."
          },
          {
            "country": "syria",
            "deaths": 0.029,
            "refugees": 0,
            "cause": "Бои в районе Манбиджа."
          },
          {
            "country": "ethiopia",
            "deaths": 0.27,
            "refugees": 0,
            "cause": "Боевые действия в Тыграе."
          },
          {
            "country": "eritrea",
            "deaths": 0.024,
            "refugees": 0,
            "cause": "Военные потери в Тыграе."
          }
        ],
        "sanctions": [
          {
            "by": "usa",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "uk",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "austria",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "belgium",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "bulgaria",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "croatia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "cyprus",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "czechia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "denmark",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "estonia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "finland",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "france",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          }
        ],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.35,
            "wounded": 3.2
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.72,
            "wounded": 1.85
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.11,
            "wounded": 0.21
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.045,
            "wounded": 0.11
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.016,
            "wounded": 0.047
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.022,
            "wounded": 0.058
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.09,
            "wounded": 0.21
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.024,
            "wounded": 0.058
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.14,
            "wounded": 0.3
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 45
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 72
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 14,
              "capturedBy": "ukraine"
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 23
            },
            {
              "country": "russia",
              "kind": "fighter",
              "lost": 4
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 5
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 31
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 43
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 24
            },
            {
              "country": "ukraine",
              "kind": "fighter",
              "lost": 5
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 9
            },
            {
              "country": "houthis",
              "kind": "artillery",
              "lost": 3
            },
            {
              "country": "turkey",
              "kind": "ifv",
              "lost": 2
            },
            {
              "country": "ethiopia",
              "kind": "tanks",
              "lost": 2
            },
            {
              "country": "tigray",
              "kind": "artillery",
              "lost": 3
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "inflation": 11
          },
          {
            "country": "russia",
            "tradeCut": 0.08
          },
          {
            "country": "turkey",
            "inflation": 71
          }
        ],
        "politics": {
          "unrest": 16,
          "loyalty": {
            "army": 93
          },
          "parties": [
            {
              "party": "Слуга народа",
              "support": 60.1
            },
            {
              "party": "Европейская солидарность",
              "support": 16
            },
            {
              "party": "Батькивщина",
              "support": 9.9
            },
            {
              "party": "Голос",
              "support": 5.7
            },
            {
              "party": "Платформа за жизнь и мир",
              "support": 3.8
            },
            {
              "party": "За будущее",
              "support": 2.3
            },
            {
              "party": "Доверие",
              "support": 1.1
            },
            {
              "party": "Восстановление Украины",
              "support": 1.1
            }
          ],
          "removed": [],
          "plots": [
            {
              "title": "Российская агентура в спецслужбах",
              "by": "ФСБ России",
              "kind": "sabotage",
              "strength": 25,
              "known": true,
              "outcome": "active"
            }
          ]
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Yermak put General Staff briefings first on the president’s agenda; Zelensky stayed in Kyiv, the government retained its 282-seat majority, and elections remained suspended under martial law.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "The order was partly fulfilled: Kyiv held, but Russian forces retained Hostomel airfield, the town remained contested, and Kherson fell.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "Monastyrsky monitored opposition parties as displacement from occupied areas strained reception services and disrupted access to medicines and communications.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov continued intelligence work on Russia, and the known sabotage network within the security services remained active without striking this week.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Marchenko added $50 million to annual industry funding within available budget room, while occupation disrupted tax collection in areas home to about a tenth of the population.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Svyrydenko placed an order with domestic plants for 90 artillery pieces, none of which were reported delivered this week.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov left research allocations unchanged and intends to give communications a larger share later.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Embassies continued routine work as Western financial sanctions disrupted Russian import payments, NATO reinforced its eastern flank without entering the war, and Belarus provided territory for the invasion without formally joining it.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "uk": {
      "story": {
        "headline": "Київ утримано, за аеродром у Гостомелі тривають бої",
        "narrative": "Станом на 3 березня Київ залишається під контролем України. Володимир Зеленський залишився у столиці, а Генеральний штаб залучив резерви й територіальну оборону до її захисту. Російські війська зайняли Чорнобиль і вийшли до Іванкова, але до Києва не прорвалися. Селище Гостомель утримує Україна; аеродром після російського десанту залишається спірним. Бої та обстріли змусили частину мешканців північних передмість виїхати.\n\nУкраїна утримала Чернігів, Конотоп, Суми, Харків, Куп’янськ, Лисичанськ, Авдіївку, Маріуполь і Генічеськ. На Донбасі російські сили та їхні підконтрольні формування зберегли контроль над Донецьком і Луганськом. Близько десятої частини населення України живе під окупацією; у захоплених районах навколо Чорнобиля місцева влада вже не може гарантувати підвезення ліків і роботу соціальних служб. Росія продовжує наступ із території Білорусі, але білоруські війська у війну не вступили.\n\nСША, Велика Британія та Євросоюз оголосили обмеження проти російських банків і заморозили доступ російського центробанку до частини його закордонних резервів. НАТО посилило східний фланг, не вступаючи у війну. Фінляндія та Швеція з’ясовують позиції членів НАТО щодо можливого вступу. Москва вислала литовських дипломатів; Вільнюс заявив протест, і далі дипломатичної суперечки справа не пішла. Москва відмовила у вимозі автономії чеченському рухові Ічкерії, тоді як уряд Шрі-Ланки погодився надати автономію Таміл-Іламу.\n\nАндрій Єрмак поставив доповіді Генштабу першими в порядку денному президента. Дмитро Кулеба залишив посольства на звичному режимі роботи. Денис Монастирський стежив за опозицією, а Кирило Буданов – за настроями генералів і впливових посадовців; відома російська агентурна мережа цього тижня не вдалася до саботажу. Сергій Марченко збільшив річне фінансування промисловості на 50 млн доларів, Юлія Свириденко підняла частку важкої промисловості з 38% до 39%, а Михайло Федоров збільшив частку дослідницьких коштів на зв’язок на один відсотковий пункт.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Резерви й тероборона допомогли втримати Київ, але контроль над Гостомельським аеродромом не відновлено: для повного виконання наказу потрібне завершення боїв за аеродром на користь України."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Київ утримано, за аеродром у Гостомелі тривають бої",
            "body": "Станом на 3 березня Київ залишається під контролем України, а президент Володимир Зеленський перебуває у столиці. Резерви й територіальна оборона допомогли втримати столицю та селище Гостомель, але після російського десанту контроль над аеродромом не відновлено. Російські війська зайняли Чорнобиль і вийшли до Іванкова, проте до Києва не прорвалися.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Україна втримала ключові міста від Чернігова до Генічеська",
            "body": "Під російськими атаками українські армії втримали Чернігів, Конотоп, Суми, Харків, Куп’янськ, Лисичанськ, Авдіївку, Маріуполь і Генічеськ. Донецьк і Луганськ залишилися під контролем російських сил та підконтрольних їм формувань. Росія продовжила наступ із території Білорусі, але білоруські війська у війну не вступили.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia",
              "belarus"
            ]
          },
          {
            "title": "Мешканці північних передмість залишають домівки",
            "body": "Бої та обстріли змусили частину мешканців північних передмість Києва виїхати, а сусідні країни приймають людей, які тікають від війни. Близько десятої частини населення України живе під окупацією; у захоплених районах навколо Чорнобиля місцева влада вже не може гарантувати підвезення ліків і роботу соціальних служб.",
            "kind": "disaster",
            "countries": [
              "ukraine",
              "russia",
              "poland",
              "romania",
              "moldova",
              "hungary",
              "slovakia"
            ]
          },
          {
            "title": "США, Британія та ЄС обмежують доступ Росії до резервів",
            "body": "США, Велика Британія та Євросоюз оголосили обмеження проти російських банків і заблокували доступ російського центробанку до частини його закордонних резервів. Тиск на рубль загрожує подорожчанням імпорту в Росії, а європейські покупці готуються до різких коливань цін на енергоносії.",
            "kind": "economy",
            "countries": [
              "ukraine",
              "russia",
              "usa",
              "uk",
              "germany",
              "france",
              "italy",
              "poland"
            ]
          },
          {
            "title": "НАТО посилює східний фланг, Гельсінкі та Стокгольм з’ясовують позиції союзників",
            "body": "НАТО посилило оборону своїх східних членів, не вступаючи у війну. Фінські та шведські дипломати з’ясовують, якою була б реакція членів Альянсу на можливий вступ; рішення про членство цього тижня не ухвалювали.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "poland",
              "romania",
              "finland",
              "sweden"
            ]
          },
          {
            "title": "Київ ставить оборону першою в порядку денному й збільшує фінансування промисловості",
            "body": "Андрій Єрмак поставив доповіді Генштабу першими в порядку денному президента, а Дмитро Кулеба залишив посольства у звичному режимі роботи. Денис Монастирський стежив за опозицією, Кирило Буданов – за настроями генералів і впливових посадовців; відома російська агентурна мережа цього тижня не вдалася до саботажу. Сергій Марченко збільшив річне фінансування промисловості на 50 млн доларів, Юлія Свириденко підняла частку важкої промисловості з 38% до 39%, а Михайло Федоров збільшив частку дослідницьких коштів на зв’язок на один відсотковий пункт.",
            "kind": "politics",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Вільнюс протестує проти вислання дипломатів",
            "body": "Москва вислала литовських дипломатів на тлі давньої недовіри між урядами. Вільнюс заявив протест; суперечка не вийшла за межі дипломатичних заяв і самого вислання.",
            "kind": "diplomacy",
            "countries": [
              "russia",
              "lithuania"
            ]
          },
          {
            "title": "Москва відмовляє Ічкерії, Коломбо погоджується на автономію Таміл-Іламу",
            "body": "Чеченський рух Ічкерії зажадав автономії від Росії, але Москва відхилила вимогу. Уряд Шрі-Ланки погодився надати автономію Таміл-Іламу у відповідь на вимогу тамільського руху.",
            "kind": "politics",
            "countries": [
              "russia",
              "sri-lanka"
            ]
          },
          {
            "title": "Бої тривають у Ємені, на півночі Сирії та в Ефіопії",
            "body": "У Ємені тривали бої в Хаджі та поблизу Маріба, а сили сирійського уряду й курдські формування продовжили зіткнення з турецькими силами на півночі Сирії; перемир’я в Ідлібі збереглося. На заході Тиграю урядові сили посилили тиск на тиграйські формування, однак підтверджень падіння великих міст не було.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "saudi-arabia",
              "syria",
              "turkey",
              "sdf",
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-kyiv-2",
            "to": "russia",
            "mode": "contest",
            "share": 11,
            "towns": [
              "Chornobyl"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 0.85,
            "refugees": 0,
            "cause": "Загиблі військові та цивільні внаслідок вторгнення."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 500,
            "to": "poland",
            "cause": "Виїзд через вторгнення."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 110,
            "to": "hungary",
            "cause": "Виїзд через вторгнення."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 75,
            "to": "moldova",
            "cause": "Виїзд через вторгнення."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 55,
            "to": "slovakia",
            "cause": "Виїзд через вторгнення."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 55,
            "to": "romania",
            "cause": "Виїзд через вторгнення."
          },
          {
            "country": "russia",
            "deaths": 1.2,
            "refugees": 0,
            "cause": "Втрати російських військ у війні проти України."
          },
          {
            "country": "yemen",
            "deaths": 0.15,
            "refugees": 0,
            "cause": "Загиблі військові та цивільні внаслідок бойових дій."
          },
          {
            "country": "saudi-arabia",
            "deaths": 0.005,
            "refugees": 0,
            "cause": "Втрати військових у Єменській війні."
          },
          {
            "country": "turkey",
            "deaths": 0.004,
            "refugees": 0,
            "cause": "Втрати військових на півночі Сирії."
          },
          {
            "country": "syria",
            "deaths": 0.022,
            "refugees": 0,
            "cause": "Загиблі бійці та цивільні внаслідок зіткнень на півночі країни."
          },
          {
            "country": "ethiopia",
            "deaths": 0.18,
            "refugees": 0,
            "cause": "Загиблі бійці та цивільні у війні в Тиграї."
          },
          {
            "country": "eritrea",
            "deaths": 0.013,
            "refugees": 0,
            "cause": "Втрати військових у війні в Тиграї."
          }
        ],
        "sanctions": [
          {
            "by": "usa",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "uk",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "austria",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "belgium",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "bulgaria",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "croatia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "cyprus",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "czechia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "denmark",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "estonia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "finland",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "france",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          }
        ],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.2,
            "wounded": 3.1
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.55,
            "wounded": 1.65
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.08,
            "wounded": 0.18
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.04,
            "wounded": 0.1
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.005,
            "wounded": 0.012
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.004,
            "wounded": 0.011
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.009,
            "wounded": 0.022
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.004,
            "wounded": 0.01
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.06,
            "wounded": 0.16
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.013,
            "wounded": 0.035
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.085,
            "wounded": 0.2
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 62
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 13,
              "capturedBy": "ukraine"
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 82
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 17,
              "capturedBy": "ukraine"
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 19
            },
            {
              "country": "russia",
              "kind": "fighter",
              "lost": 4
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 6
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 12
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 29
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 34
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 14
            },
            {
              "country": "ukraine",
              "kind": "fighter",
              "lost": 3
            },
            {
              "country": "ukraine",
              "kind": "attack",
              "lost": 2
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 7
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 8
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "inflation": 12,
            "revenue": 35.9
          },
          {
            "country": "russia",
            "tradeCut": 0.08
          },
          {
            "country": "japan",
            "growth": 1.2
          },
          {
            "country": "turkey",
            "inflation": 71
          },
          {
            "country": "libya",
            "growth": 1.5
          },
          {
            "country": "north-korea",
            "growth": -1.5
          }
        ],
        "politics": {
          "unrest": 15,
          "loyalty": {
            "army": 94
          },
          "parties": [
            {
              "party": "Слуга народу",
              "support": 60
            },
            {
              "party": "Європейська солідарність",
              "support": 16
            },
            {
              "party": "Батьківщина",
              "support": 10
            },
            {
              "party": "Голос",
              "support": 5.7
            },
            {
              "party": "Платформа за життя та мир",
              "support": 3.9
            },
            {
              "party": "За майбутнє",
              "support": 2.3
            },
            {
              "party": "Довіра",
              "support": 1.1
            },
            {
              "party": "Відновлення України",
              "support": 1
            }
          ],
          "removed": [],
          "named": [],
          "plots": [
            {
              "title": "Російська агентура в спецслужбах",
              "by": "ФСБ Росії",
              "kind": "sabotage",
              "strength": 25,
              "known": true,
              "outcome": "active"
            }
          ]
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "The president stayed in Kyiv, and Yermak put General Staff briefings first on his agenda.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Kyiv and the town of Hostomel remain under Ukrainian control, but the airfield is still contested and Belarusian troops have not entered the war.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "The ministry monitored opposition offices as residents fled Kyiv's northern suburbs and local authorities around occupied Chornobyl could no longer guarantee medicine deliveries or social services.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov monitored senior officers and officials; the known Russian network carried out no sabotage this week.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "With roughly one in ten residents under occupation, missed tax payments reduced expected receipts; retail prices rose, and Marchenko added $50 million to annual industrial funding.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Svyrydenko shifted one percentage point of industrial output toward heavy industry, bringing its share to 39%.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov raised the communications share of research funding from 23% to 24%.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Kuleba kept embassies on normal duty as Western sanctions froze access to some Russian central bank reserves and NATO reinforced its eastern flank without entering the war.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Finland and Sweden sounded out NATO members, Lithuania protested Moscow's expulsions, Russia rejected Ichkeria's autonomy demand, and Sri Lanka agreed to autonomy for Tamil Eelam.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Lenders sought higher yields in Japan, inflation eroded Turkish wages and savings, and budget shortfalls delayed payments to public suppliers in Libya and North Korea.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "en": {
      "story": {
        "headline": "Kyiv holds through the first week; Russia takes Hostomel airfield and Kherson",
        "narrative": "Kyiv remained under Ukrainian control on 3 March. President Volodymyr Zelenskyy stayed in the capital as reserves and Territorial Defence units took up duty on its northern outskirts. Ukrainian troops contested Hostomel on the first day, but by week's end Russian forces held the airfield. The capital itself was not encircled.\n\nUkrainian formations held their assigned lines at Chernihiv, Konotop and Sumy, Kharkiv, Kupiansk and Lysychansk, and in the Donetsk, Luhansk, Mariupol and Henichesk sectors. Mariupol remained Ukrainian, but shelling interrupted supplies. Elsewhere in the south, Russian forces took Melitopol and entered Kherson on 2 March. Around one in ten Ukrainians already lived under occupation when the invasion began. The loss of more towns cut more families off from Ukrainian public services, and displaced families began arriving at reception centres farther west.\n\nAndrii Yermak put military reports first on the president's agenda. Serhii Marchenko added $50 million a year to industry spending, and Yulia Svyrydenko shifted one percentage point of industrial output toward heavy industry. The Interior Ministry monitored opposition offices, while intelligence watched senior officers and business elites. No sabotage by the known Russian network was reported.\n\nWestern governments moved to freeze Russian central-bank assets and cut selected banks off from SWIFT. Belarus continued to let Russian forces operate from its territory without formally entering the war. Sweden and Finland sounded out NATO members without joining. Lithuania protested Russia's expulsion of its diplomats; the dispute went no further. Moscow rejected Chechen autonomy demands, while Sri Lanka granted autonomy to Tamil Eelam. No nuclear alert, threat, test or strike was reported.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Reserves and Territorial Defence helped keep Kyiv in Ukrainian hands, but the northern defence was incomplete: Russian forces secured Hostomel airfield and still held it on 3 March."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Kyiv holds through the first week; Russia takes Hostomel airfield and enters Kherson",
            "body": "President Volodymyr Zelenskyy stayed in Kyiv as reserves and Territorial Defence units reported for duty on its northern outskirts. Their deployment helped keep the capital in Ukrainian hands, but after fighting on the first day Russian forces secured Hostomel airfield and still held it on 3 March. Kyiv was not encircled.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Ukrainian armies hold their assigned lines as Russia gains ground in the south",
            "body": "Ukrainian formations held their lines at Chernihiv, Konotop, Sumy, Kharkiv, Kupiansk and Lysychansk, and in the Donetsk, Luhansk, Mariupol and Henichesk sectors. Mariupol remained under Ukrainian control, although shelling interrupted supplies. Elsewhere in the south, Russian forces took Melitopol and entered Kherson on 2 March.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Displaced families reach western reception centres",
            "body": "Around one in ten Ukrainians already lived under occupation at the start of the invasion. The loss of more towns cut families off from Ukrainian public services, and reception centres farther west began taking in displaced people. Others crossed into Poland, Romania, Moldova, Slovakia and Hungary.",
            "kind": "other",
            "countries": [
              "ukraine",
              "poland",
              "romania",
              "moldova",
              "slovakia",
              "hungary"
            ]
          },
          {
            "title": "Kyiv shifts spending toward heavy industry",
            "body": "Andrii Yermak put military reports first on the president’s agenda, while Serhii Marchenko raised annual industry spending by $50 million and Yulia Svyrydenko shifted one percentage point of industrial output toward heavy industry. The Interior Ministry monitored opposition offices, and intelligence watched senior officers and business elites. No sabotage by the known Russian network was reported.",
            "kind": "politics",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Western governments restrict Russia’s access to reserves and payments",
            "body": "Western governments moved to freeze Russian central-bank assets and cut selected Russian banks off from SWIFT. The restrictions put pressure on the ruble and made cross-border payments harder for businesses dealing with the affected banks.",
            "kind": "economy",
            "countries": [
              "russia",
              "ukraine",
              "usa",
              "uk",
              "canada",
              "france",
              "germany",
              "italy",
              "japan"
            ]
          },
          {
            "title": "Belarus allows Russian operations without formally entering the war",
            "body": "Belarus continued to let Russian forces operate from its territory but did not formally enter the war. No nuclear alert, threat, test or strike was reported.",
            "kind": "diplomacy",
            "countries": [
              "belarus",
              "russia",
              "ukraine"
            ]
          },
          {
            "title": "Sweden and Finland sound out NATO members",
            "body": "Swedish and Finnish envoys consulted NATO governments about their countries’ relations with the alliance; neither country joined. Lithuania protested Russia’s expulsion of Lithuanian diplomats, and the dispute went no further.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland",
              "lithuania",
              "russia"
            ]
          },
          {
            "title": "Moscow refuses Chechen autonomy as Sri Lanka grants it to Tamil Eelam",
            "body": "The Chechen movement for Ichkeria demanded autonomy, which Moscow refused. Sri Lanka granted autonomy to Tamil Eelam following a demand from the Tamil national movement.",
            "kind": "politics",
            "countries": [
              "russia",
              "sri-lanka"
            ]
          },
          {
            "title": "Fighting continues in Yemen and Tigray without a settlement",
            "body": "Yemen’s government and its partners continued fighting the Houthis, with the front still running through Hajjah. In northern Ethiopia, fighting continued in the Tigrayan highlands, while Mek’ele remained under Tigrayan control.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "stc",
              "saudi-arabia",
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "Hostomel",
            "to": "russia",
            "mode": "contest",
            "share": 15,
            "towns": []
          },
          {
            "region": "ua-zaporizhzhia-melitopol",
            "to": "russia",
            "mode": "contest",
            "share": 38,
            "towns": [
              "Melitopol"
            ]
          },
          {
            "region": "ua-kherson",
            "to": "russia",
            "mode": "contest",
            "share": 30,
            "towns": [
              "Kherson"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 1.25,
            "refugees": 550,
            "to": "poland",
            "cause": "Military and civilian deaths in the invasion; civilians fled across the Polish border."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 88,
            "to": "moldova",
            "cause": "Civilians fled the invasion."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 80,
            "to": "romania",
            "cause": "Civilians fled the invasion."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 65,
            "to": "slovakia",
            "cause": "Civilians fled the invasion."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 105,
            "to": "hungary",
            "cause": "Civilians fled the invasion."
          },
          {
            "country": "russia",
            "deaths": 2.3,
            "refugees": 0,
            "cause": "Military deaths in the invasion of Ukraine."
          },
          {
            "country": "yemen",
            "deaths": 0.21,
            "refugees": 0,
            "cause": "Fighting and civilian deaths in the civil war."
          },
          {
            "country": "ethiopia",
            "deaths": 0.24,
            "refugees": 0,
            "cause": "Military and civilian deaths in the Tigray war."
          },
          {
            "country": "eritrea",
            "deaths": 0.025,
            "refugees": 0,
            "cause": "Military deaths in the Tigray war."
          }
        ],
        "sanctions": [
          {
            "by": "usa",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "uk",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "canada",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "france",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "germany",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "italy",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "japan",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          }
        ],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 2.3,
            "wounded": 4.8
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.9,
            "wounded": 2.1
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.12,
            "wounded": 0.24
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.05,
            "wounded": 0.11
          },
          {
            "war": "yemeni-civil-war",
            "country": "stc",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.004,
            "wounded": 0.012
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.004,
            "wounded": 0.012
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.006,
            "wounded": 0.015
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.008,
            "wounded": 0.019
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.09,
            "wounded": 0.19
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.025,
            "wounded": 0.055
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.11,
            "wounded": 0.23
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 75
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 18,
              "capturedBy": "ukraine"
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 105
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 24,
              "capturedBy": "ukraine"
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 27
            },
            {
              "country": "russia",
              "kind": "fighter",
              "lost": 7
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 8
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 12
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 33
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 54
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 23
            },
            {
              "country": "ukraine",
              "kind": "fighter",
              "lost": 9
            },
            {
              "country": "ukraine",
              "kind": "attack",
              "lost": 5
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 14
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 9
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "inflation": 12,
            "unemployment": 10,
            "revenue": 35.8
          },
          {
            "country": "russia",
            "tradeCut": 0.08
          },
          {
            "country": "turkey",
            "inflation": 71
          }
        ],
        "politics": {
          "unrest": 15,
          "loyalty": {
            "army": 93
          },
          "parties": [
            {
              "party": "Servant of the People",
              "support": 60.3
            },
            {
              "party": "European Solidarity",
              "support": 16
            },
            {
              "party": "Batkivshchyna",
              "support": 9.8
            },
            {
              "party": "Holos",
              "support": 5.6
            },
            {
              "party": "Platform for Life and Peace",
              "support": 3.8
            },
            {
              "party": "For the Future",
              "support": 2.3
            },
            {
              "party": "Dovira",
              "support": 1.1
            },
            {
              "party": "Restoration of Ukraine",
              "support": 1.1
            }
          ],
          "removed": [],
          "plots": [
            {
              "title": "Russian agents in the security services",
              "by": "Russia's FSB",
              "kind": "sabotage",
              "strength": 25,
              "known": true,
              "outcome": "active"
            }
          ]
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Zelenskyy stayed in Kyiv, and Yermak put military reports first on his agenda; the capital held, but displacement and shortages raised public anxiety despite a rally in support for the president's party.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Reserves and Territorial Defence helped keep Kyiv open and under Ukrainian control, but Russia held Hostomel airfield by 3 March; Ukrainian lines held in the north and east and at Henichesk, while Russia took Melitopol and entered Kherson on 2 March.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "Newly occupied towns added to the roughly one in ten Ukrainians already cut off from Ukrainian public services; displaced families reached reception centres farther west as the ministry kept watch on opposition offices.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Interrupted tax collections lowered expected revenue, job interruptions and shortages put pressure on households, and Marchenko added $50 million a year to industry spending from existing budget headroom.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Svyrydenko shifted industrial output from 38% to 39% heavy industry, while shelling interrupted deliveries to Mariupol, which remained under Ukrainian control.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov watched senior officers and business elites; the known Russian network was not reported to have carried out sabotage, and there was no nuclear alert, threat, test or strike.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Embassies kept to routine work as Western governments moved to freeze Russian central-bank assets and exclude selected banks from SWIFT, disrupting import payments; Belarus kept allowing Russian forces to operate from its territory without entering the war.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Sweden and Finland sounded out NATO without joining; Lithuania protested Russia's expulsion of its diplomats without further escalation, Moscow rejected Chechen autonomy demands, and Sri Lanka granted autonomy to Tamil Eelam.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Lenders sought higher rates on new Japanese debt as Turkey's inflation eroded wages and savings; deep deficits squeezed Libya's room to fund services and narrowed North Korea's ability to pay for imports.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov left research allocations unchanged while intending to give science a greater share later.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    }
  },
  "1:allies": {
    "ru": {
      "story": {
        "headline": "Киев удержан, Херсон потерян; Запад вводит санкции против российских банков",
        "narrative": "К 3 марта первые партии противотанкового оружия из США и Великобритании прибыли в Украину. Союзники пообещали переносные средства ПВО, но пока не подтвердили передачу комплексов, способных прикрывать крупные города. США и ЕС ограничили операции ряда российских банков и заблокировали доступ российского Центробанка к части его зарубежных резервов. Отключение отдельных банков от SWIFT объявлено, но ещё не вступило в силу. НАТО усиливает восточный фланг, не вступая в войну.\n\nКиев остаётся под контролем Украины, аэродром в Гостомеле удерживают российские войска. Украинские армии удержали позиции под Черниговом, Конотопом, Сумами и Харьковом, а также на участках Купянска, Лисичанска, Донецка, Мариуполя и Геническа. Мариуполь остаётся украинским, но сообщение с городом нарушено. На отдельном направлении российские части, наступавшие из Крыма, 2 марта заняли Херсон. Беларусь позволила России наступать со своей территории, но сама в войну не вступила.\n\nУже в начале вторжения около десятой части населения страны жило на оккупированной территории. С потерей Херсона стало ещё больше семей, которым Киев не может обеспечить регулярный подвоз лекарств и выплату пенсий. Залужный сосредоточился на удержании позиций, а Ермак поставил сводки Генштаба первыми в повестке президента. Буданов продолжил разведывательную работу по России, Монастырский – наблюдение за оппозицией. Марченко увеличил годовые ассигнования промышленности на 50 млн долларов; Фёдоров пока не перераспределял средства в пользу связи.\n\nШвеция и Финляндия начали консультации о вступлении в НАТО, но решений о членстве нет. Россия выслала литовских дипломатов; Вильнюс ответил протестом, дальнейших мер не последовало. Москва отклонила требование движения Ичкерии об автономии, а Шри-Ланка удовлетворила требование об автономии Тамил-Илама.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Противотанковое оружие начало поступать, банковские санкции введены, но для прикрытия городов ещё нужны согласие союзников на передачу комплексов ПВО и сами поставки."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Киев удержан, Херсон потерян; Запад вводит санкции против российских банков",
            "body": "К 3 марта в Украину прибыли первые партии противотанкового оружия из США и Великобритании. Партнёры пообещали переносные средства ПВО, но передачу комплексов для защиты крупных городов пока не подтвердили. США и ЕС ограничили операции ряда российских банков и заблокировали доступ Центробанка России к части зарубежных резервов; отключение отдельных банков от SWIFT объявлено, но ещё не вступило в силу.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "russia",
              "usa",
              "uk",
              "germany",
              "france"
            ]
          },
          {
            "title": "Российские войска заняли Херсон 2 марта",
            "body": "Российские части, наступавшие из Крыма, заняли Херсон, тогда как 7-я украинская армия удержала позиции на Геническом направлении. Киев остался под контролем Украины, но аэродром в Гостомеле удерживают российские войска. Беларусь предоставила России свою территорию для наступления, но сама в войну не вступила.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia",
              "belarus"
            ]
          },
          {
            "title": "Украинские армии удержали позиции; связь с Мариуполем нарушена",
            "body": "Украинские армии удержали позиции под Черниговом, Конотопом, Сумами и Харьковом, а также на участках Купянска, Лисичанска и Донецка. Позиции у Мариуполя удержаны, и город остаётся украинским, но сообщение с ним нарушено.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "После потери Херсона осложнились поставки лекарств и выплата пенсий",
            "body": "К началу вторжения около десятой части населения Украины уже жило на оккупированной территории; после занятия Херсона стало больше семей, которым Киев не может регулярно доставлять лекарства и выплачивать пенсии. Залужный сосредоточился на удержании позиций, Ермак поставил сводки Генштаба первыми в повестке президента, Буданов продолжил разведывательную работу по России, а Монастырский – наблюдение за оппозицией. Марченко увеличил годовые ассигнования промышленности на 50 млн долларов; Фёдоров пока не перераспределял средства в пользу связи.",
            "kind": "politics",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Страны НАТО усиливают восточный фланг",
            "body": "Страны НАТО усиливают восточный фланг, не вступая в войну. Швеция и Финляндия начали консультации с партнёрами о возможном вступлении в альянс, но решений о членстве нет.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "poland",
              "romania",
              "sweden",
              "finland"
            ]
          },
          {
            "title": "Россия выслала литовских дипломатов",
            "body": "Москва выслала литовских дипломатов на фоне давнего недоверия между двумя странами. Вильнюс заявил протест; дальнейших мер не последовало.",
            "kind": "diplomacy",
            "countries": [
              "russia",
              "lithuania"
            ]
          },
          {
            "title": "Москва отказала Ичкерии в автономии, Коломбо согласился на автономию Тамил-Илама",
            "body": "Россия отклонила требование движения Ичкерии об автономии. Правительство Шри-Ланки удовлетворило требование движения Тамил-Илама и предоставило ему автономию в составе страны.",
            "kind": "politics",
            "countries": [
              "russia",
              "sri-lanka"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-kyiv-2",
            "to": "russia",
            "mode": "contest",
            "share": 3,
            "towns": []
          },
          {
            "region": "ua-kherson",
            "to": "russia",
            "mode": "contest",
            "share": 35,
            "towns": [
              "Kherson"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 1.1,
            "refugees": 540,
            "to": "poland",
            "cause": "Гибель военных и мирных жителей; массовый выезд из Украины после начала вторжения."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 95,
            "to": "moldova",
            "cause": "Выезд семей из районов боевых действий."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 85,
            "to": "hungary",
            "cause": "Выезд семей из районов боевых действий."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 65,
            "to": "romania",
            "cause": "Выезд семей из районов боевых действий."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 50,
            "to": "slovakia",
            "cause": "Выезд семей из районов боевых действий."
          },
          {
            "country": "russia",
            "deaths": 1.2,
            "refugees": 0,
            "cause": "Гибель военнослужащих в ходе вторжения в Украину."
          }
        ],
        "sanctions": [
          {
            "by": "usa",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "austria",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "belgium",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "bulgaria",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "croatia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "cyprus",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "czechia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "denmark",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "estonia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "finland",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "france",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "germany",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          }
        ],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.2,
            "wounded": 2.9
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.75,
            "wounded": 1.9
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 46
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 12,
              "capturedBy": "ukraine"
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 83
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 19
            },
            {
              "country": "russia",
              "kind": "fighter",
              "lost": 4
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 5
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 23
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 31
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 17
            },
            {
              "country": "ukraine",
              "kind": "fighter",
              "lost": 5
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 8
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "inflation": 12,
            "unemployment": 9.5,
            "industry": 7.35
          },
          {
            "country": "russia",
            "tradeCut": 0.03
          },
          {
            "country": "japan",
            "growth": 1.5
          },
          {
            "country": "turkey",
            "inflation": 71
          },
          {
            "country": "libya",
            "growth": -2
          },
          {
            "country": "north-korea",
            "growth": -1
          }
        ],
        "politics": {
          "unrest": 13,
          "parties": [
            {
              "party": "Слуга народа",
              "support": 60.2
            },
            {
              "party": "Европейская солидарность",
              "support": 16.1
            },
            {
              "party": "Батькивщина",
              "support": 9.9
            },
            {
              "party": "Голос",
              "support": 5.7
            },
            {
              "party": "Платформа за жизнь и мир",
              "support": 3.6
            },
            {
              "party": "За будущее",
              "support": 2.3
            },
            {
              "party": "Доверие",
              "support": 1.1
            },
            {
              "party": "Восстановление Украины",
              "support": 1.1
            }
          ],
          "removed": [],
          "plots": [
            {
              "title": "Российская агентура в спецслужбах",
              "by": "ФСБ России",
              "kind": "sabotage",
              "strength": 25,
              "known": true,
              "outcome": "active"
            }
          ]
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Yermak put General Staff briefings first on the president’s agenda: Kyiv held, Russian forces held Hostomel airfield, and Belarus let Russia attack from its territory without entering the war.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Zaluzhnyi held positions near Chernihiv, Konotop, Sumy, Kharkiv, Kupiansk, Lysychansk, Donetsk, Mariupol and Henichesk, gathering reserves without launching an attack; Mariupol remained Ukrainian but links to the city were disrupted.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "Russia took Kherson on March 2, leaving more families beyond regular medicine deliveries and pension payments in a country where roughly one in ten already lived under occupation; Monastyrskyi kept opposition offices under watch.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "NATO reinforced its eastern flank without entering the war; Sweden and Finland opened accession talks without deciding to join. Lithuania protested Russia’s expulsion of its diplomats without further action, Moscow denied Ichkerian autonomy, and Sri Lanka granted Tamil Eelam autonomy.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Marchenko added $50 million a year to industry within existing borrowing capacity; US and EU bank and reserve restrictions took effect, but announced SWIFT exclusions did not. Lenders sought higher yields from Japan, and firms delayed investment.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Disrupted deliveries raised costs and forced some Ukrainian businesses to cut shifts; Libya’s deficit delayed contractor payments, and North Korea’s deficit delayed state purchases of industrial inputs.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov continued intelligence work on Russia; the known sabotage network inside Ukraine’s security services remained active.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov kept research allocations unchanged while considering a future shift toward communications.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [
          {
            "name": "Дмитрий Кулеба",
            "sway": "for"
          }
        ],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.015,
            "kind": "arms",
            "note": "Оценочная стоимость первой партии противотанкового оружия, прибывшей к 3 марта; это поставка, а не денежный перевод."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.01,
            "kind": "arms",
            "note": "Оценочная стоимость прибывшей британской партии противотанкового оружия. Запрос выполнен частично: союзники обещали переносные средства ПВО, но не подтвердили поставку комплексов для прикрытия крупных городов."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [
          {
            "title": "Митинг против роста цен в Стамбуле",
            "stage": "rally",
            "size": 1.2,
            "where": [],
            "demands": "Повысить зарплаты вслед за ценами и снизить стоимость основных продуктов.",
            "by": "Местные профсоюзные активисты",
            "country": "turkey",
            "support": 36,
            "organisation": 24,
            "outcome": "active"
          }
        ],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "uk": {
      "story": {
        "headline": "Київ вистояв, Херсон втрачено; Захід погодив банківські санкції",
        "narrative": "24 лютого Росія завдала ударів по Україні й розпочала наступ, зокрема з території Білорусі. Мінськ надав свою територію, але формально у війну не вступив. Станом на 3 березня Київ залишається під українським контролем, а аеродром у Гостомелі утримують російські війська. Президент Зеленський залишається в столиці. Чернігів, Конотоп, Суми й Харків утримано; українські війська втримали рубежі біля Куп’янська, Лисичанська, на Донеччині та в районі Генічеська. Росія захопила Мелітополь, а 2 березня – Херсон. Маріуполь залишається українським, але місто в облозі.\n\nДмитро Кулеба передав запит Києва через посольства. США й Велика Британія підтвердили подальші поставки, і до кінця тижня в Україну надійшли перші додаткові партії протитанкової зброї. Партнери пообіцяли переносні комплекси ППО, але нових систем середньої чи великої дальності не погодили. США, ЄС і Велика Британія обмежили операції з російським центробанком; ЄС погодив відключення окремих російських банків від SWIFT, але воно ще не набуло чинності. НАТО посилило східний фланг і не вступило у війну.\n\nУже на початку вторгнення близько десятої частини населення жило під окупацією; нові захоплення ускладнили доставку ліків і виплату пенсій. Єрмак поставив доповіді Генштабу першими в порядку денному. Залужний зосередився на утриманні рубежів і збиранні резервів. Марченко збільшив річне фінансування промисловості на 50 млн доларів, а Федоров спрямував ще один відсотковий пункт дослідницького бюджету на зв’язок. Монастирський стежив за опозицією, Буданов – за генералами й елітами; відома агентурна мережа цього тижня не завдала удару.\n\nШвеція та Фінляндія почали попередні консультації щодо вступу до НАТО. Росія вислала литовських дипломатів; Вільнюс відповів протестом. Москва відхилила вимогу Ічкерії про автономію, тоді як Шрі-Ланка задовольнила вимогу про автономію Таміл-Іламу.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Запит передано: протитанкова зброя надійшла, банківські санкції погоджено, а щодо ППО отримано лише обіцянки переносних комплексів; для ширшого прикриття потрібна окрема згода партнерів на передачу систем більшої дальності."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Київ вистояв у перший тиждень вторгнення",
            "body": "24 лютого Росія завдала ударів по Україні й розпочала наступ, зокрема з території Білорусі, яка формально не вступила у війну. Станом на 3 березня українські війська утримують Київ, Чернігів, Конотоп, Суми й Харків, а російські – аеродром у Гостомелі. Президент Володимир Зеленський залишається у столиці.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia",
              "belarus"
            ]
          },
          {
            "title": "Херсон і Мелітополь захоплено, Маріуполь в облозі",
            "body": "Російські війська захопили Мелітополь, а 2 березня – Херсон; Маріуполь залишається під українським контролем, але місто в облозі. Українські війська втримали рубежі біля Куп’янська, Лисичанська, на Донеччині та в районі Генічеська.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Протитанкова зброя надійшла, рішення щодо ширшої ППО немає",
            "body": "Дмитро Кулеба передав запит через посольства; США й Велика Британія підтвердили подальші поставки, і перші додаткові партії протитанкової зброї надійшли до кінця тижня. Партнери пообіцяли переносні комплекси ППО, але передачі систем середньої чи великої дальності не погодили. Запит Києва виконано частково.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk"
            ]
          },
          {
            "title": "Захід обмежив операції з російським центробанком",
            "body": "США, ЄС і Велика Британія обмежили операції з російським центробанком, звузивши його доступ до валютних резервів за кордоном. ЄС погодив відключення окремих російських банків від SWIFT, але станом на 3 березня цей захід ще не набув чинності.",
            "kind": "economy",
            "countries": [
              "ukraine",
              "russia",
              "usa",
              "uk",
              "germany",
              "france",
              "italy"
            ]
          },
          {
            "title": "Окупація ускладнила доставку ліків і виплату пенсій",
            "body": "На початку вторгнення близько десятої частини населення вже жило під окупацією; нові захоплення ускладнили доставку ліків і виплату пенсій. Єрмак поставив доповіді Генштабу першими в порядку денному, Залужний зосередився на утриманні рубежів і збиранні резервів, а Марченко збільшив річне фінансування промисловості на 50 млн доларів. Федоров спрямував на зв’язок ще один відсотковий пункт дослідницького бюджету; Монастирський стежив за опозицією, Буданов – за генералами й елітами, а відома агентурна мережа цього тижня не завдала удару.",
            "kind": "politics",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Швеція та Фінляндія почали консультації щодо НАТО",
            "body": "Шведські й фінські дипломати з’ясовують позиції партнерів щодо можливого вступу до Альянсу; рішення про членство ще немає. НАТО посилило східний фланг, але у війну не вступило.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland",
              "poland",
              "romania",
              "ukraine"
            ]
          },
          {
            "title": "Вільнюс протестує проти вислання дипломатів",
            "body": "На тлі давньої напруженості Москва вислала литовських дипломатів. Вільнюс заявив протест; подальших заходів цього тижня не було.",
            "kind": "diplomacy",
            "countries": [
              "russia",
              "lithuania"
            ]
          },
          {
            "title": "Москва відмовила Ічкерії, Шрі-Ланка погодила автономію Таміл-Іламу",
            "body": "Російська влада відхилила вимогу руху Ічкерії про автономію Чечні. Уряд Шрі-Ланки, натомість, задовольнив вимогу руху Таміл-Іламу про автономію.",
            "kind": "politics",
            "countries": [
              "russia",
              "sri-lanka"
            ]
          },
          {
            "title": "Урядові сили просунулися в Ємені та на заході Тиграю",
            "body": "Єменські урядові сили розширили контроль над частинами Маріба й Аль-Джауфа, але хусити й далі утримують Сану. Ефіопські урядові сили просунулися на заході Тиграю; Мекеле залишається під контролем тиграйської влади.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "saudi-arabia",
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          },
          {
            "title": "На півночі Сирії тривають бої, перемир’я в Ідлібі зберігається",
            "body": "Сирійські демократичні сили розширили контроль над частиною району Манбіджа, але саме місто не перейшло під їхній контроль. Перемир’я в Ідлібі та домовленості між Дамаском і Сирійськими демократичними силами залишаються чинними.",
            "kind": "war",
            "countries": [
              "syria",
              "sdf",
              "turkey",
              "hts"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-kyiv-2",
            "to": "russia",
            "mode": "contest",
            "share": 7,
            "towns": [
              "Hostomel Airport"
            ]
          },
          {
            "region": "ua-zaporizhzhia-melitopol",
            "to": "russia",
            "mode": "contest",
            "share": 42,
            "towns": [
              "Melitopol"
            ]
          },
          {
            "region": "ua-kherson",
            "to": "russia",
            "mode": "contest",
            "share": 38,
            "towns": [
              "Kherson"
            ]
          },
          {
            "region": "ua-donetsk-mariupol",
            "to": "russia",
            "mode": "contest",
            "share": 13,
            "towns": []
          },
          {
            "region": "ye-ma-rib",
            "to": "houthis",
            "mode": "contest",
            "share": 39,
            "towns": []
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 34,
            "towns": []
          },
          {
            "region": "et-tigray-ethiopian-highlands-tigray",
            "to": "tigray",
            "mode": "contest",
            "share": 29,
            "towns": []
          },
          {
            "region": "sy-aleppo-manbij",
            "to": "sdf",
            "mode": "contest",
            "share": 41,
            "towns": []
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 1,
            "refugees": 560,
            "to": "poland",
            "cause": "Загиблі внаслідок вторгнення; основний потік біженців виїхав до Польщі."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 95,
            "to": "moldova",
            "cause": "Виїзд цивільних до Молдови через вторгнення."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 170,
            "to": "romania",
            "cause": "Виїзд цивільних до Румунії через вторгнення."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 130,
            "to": "hungary",
            "cause": "Виїзд цивільних до Угорщини через вторгнення."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 70,
            "to": "slovakia",
            "cause": "Виїзд цивільних до Словаччини через вторгнення."
          },
          {
            "country": "russia",
            "deaths": 1.6,
            "refugees": 0,
            "cause": "Військові втрати внаслідок вторгнення в Україну."
          }
        ],
        "sanctions": [
          {
            "by": "usa",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "uk",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "austria",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "belgium",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "bulgaria",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "croatia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "cyprus",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "czechia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "denmark",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "estonia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "finland",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "france",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          }
        ],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.6,
            "wounded": 3.7
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.65,
            "wounded": 1.55
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.12,
            "wounded": 0.24
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.06,
            "wounded": 0.14
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.018,
            "wounded": 0.044
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.022,
            "wounded": 0.055
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.08,
            "wounded": 0.19
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.15,
            "wounded": 0.31
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 54
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 12,
              "capturedBy": "ukraine"
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 86
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 24
            },
            {
              "country": "russia",
              "kind": "fighter",
              "lost": 4
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 5
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 27
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 39
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 19
            },
            {
              "country": "ukraine",
              "kind": "fighter",
              "lost": 4
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 8
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "inflation": 14,
            "unemployment": 10.5,
            "revenue": 35.7,
            "tradeCut": 0.16
          },
          {
            "country": "russia",
            "inflation": 13.5,
            "tradeCut": 0.08
          },
          {
            "country": "japan",
            "growth": 1.4
          },
          {
            "country": "turkey",
            "inflation": 71
          },
          {
            "country": "libya",
            "growth": 0.4
          },
          {
            "country": "north-korea",
            "growth": -1.2
          }
        ],
        "politics": {
          "unrest": 16,
          "loyalty": {
            "army": 93,
            "police": 88,
            "security": 86,
            "elites": 77
          },
          "parties": [
            {
              "party": "Слуга народу",
              "support": 60.4
            },
            {
              "party": "Європейська солідарність",
              "support": 15.8
            },
            {
              "party": "Батьківщина",
              "support": 9.9
            },
            {
              "party": "Голос",
              "support": 5.6
            },
            {
              "party": "Платформа за життя та мир",
              "support": 3.8
            },
            {
              "party": "За майбутнє",
              "support": 2.3
            },
            {
              "party": "Довіра",
              "support": 1.1
            },
            {
              "party": "Відновлення України",
              "support": 1.1
            }
          ],
          "removed": [],
          "plots": [
            {
              "title": "Російська агентура в спецслужбах",
              "by": "ФСБ Росії",
              "kind": "sabotage",
              "strength": 25,
              "known": true,
              "outcome": "active"
            }
          ]
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "General Staff briefings took priority on the president's agenda.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Kyiv held and reserves were gathered, but Kherson fell and Mariupol is besieged.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Embassies conveyed Kyiv's request, and partners delivered anti-tank weapons, promised portable air defences and agreed on bank sanctions.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "Opposition monitoring continued as displacement and disrupted services put pressure on local authorities.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "The known Russian network did not strike, and monitoring of senior officers and elites continued.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Annual industry funding rose by $50 million while tax receipts and pension payments were disrupted in newly occupied areas.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Wartime disruption to imports put pressure on fuel supplies and industrial deliveries.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Communications research gained one percentage point of the research budget.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [
          {
            "name": "Дмитро Кулеба",
            "sway": "for"
          }
        ],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.015,
            "kind": "arms",
            "note": "Оціночна вартість першої додаткової партії протитанкової зброї, доставленої до 3 березня."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.01,
            "kind": "arms",
            "note": "Оціночна вартість першої додаткової партії протитанкової зброї, доставленої до 3 березня."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "en": {
      "story": {
        "headline": "Kyiv Holds as Kherson Falls; Allies Send Arms and Freeze Russian Central Bank Assets",
        "narrative": "KYIV, 3 March – President Volodymyr Zelenskyy remained in Kyiv as Russian forces took Hostomel airfield but failed to enter the capital. Ukrainian formations held their assigned lines in the Chernihiv, Konotop, Sumy, Kharkiv, Kupiansk, Lysychansk, Donetsk, Mariupol, Luhansk and Henichesk sectors. Russian forces advancing from Crimea nevertheless took Melitopol and entered Kherson on 2 March. Mariupol remained in Ukrainian hands but came under siege. In newly occupied areas, disrupted road access made it harder for residents to leave and for municipal services to get supplies.\n\nAt Kyiv’s request, the United States and Britain expedited anti-tank shipments, and the first consignments reached Ukraine. Western partners pledged portable air-defence weapons but made no commitment to supply longer-range systems. The United States, European Union and Britain froze Russian central-bank assets under their jurisdiction and sanctioned major Russian banks. Selected banks were marked for removal from SWIFT, but the cutoffs had not yet taken effect. NATO did not enter the war.\n\nAndrii Yermak put General Valerii Zaluzhnyi’s reports first on the president’s agenda, while Dmytro Kuleba kept the embassies working on Ukraine’s requests. Serhii Marchenko added $50 million a year to industry spending. Denys Monastyrskyi monitored opposition offices, and Kyrylo Budanov kept watch on senior officers and business elites. The known Russian sabotage network did not strike this week. Prisoner treatment remained harsh.\n\nSwedish and Finnish envoys sounded out NATO members without securing accession. Lithuania protested Russia’s expulsion of Lithuanian diplomats, but the dispute went no further. Moscow rejected an autonomy demand from the Chechen movement for Ichkeria; Sri Lanka granted autonomy to Tamil Eelam.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Anti-tank shipments arrived and bank sanctions took effect, but air defence remained a pledge for portable weapons; deliveries and a separate commitment on longer-range systems are still needed."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Kyiv Holds as Russian Forces Enter Kherson",
            "body": "President Volodymyr Zelenskyy remained in Kyiv after Russian forces seized Hostomel airfield but failed to enter the capital. Ukrainian formations held their assigned lines; separately, Russian forces advancing from Crimea took Melitopol and entered Kherson on 2 March. Mariupol remained in Ukrainian hands under siege, while disrupted roads in newly occupied areas hampered evacuations and deliveries to municipal services.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Anti-Tank Arms Arrive; Air Defence Remains a Pledge",
            "body": "The first expedited American and British anti-tank consignments reached Ukraine. Western partners pledged portable air-defence weapons, but none of those pledged weapons arrived this week and no partner committed to longer-range systems. Ukraine's request was therefore only partly met; NATO did not enter the war.",
            "kind": "military",
            "countries": [
              "ukraine",
              "usa",
              "uk"
            ]
          },
          {
            "title": "Western Governments Freeze Russian Central-Bank Assets",
            "body": "The United States, European Union and Britain froze Russian central-bank assets under their jurisdiction and imposed sanctions on major Russian banks. Selected banks were marked for removal from SWIFT, but the cutoffs had not yet taken effect. The restrictions put pressure on the rouble and complicated payments for European firms trading with Russia.",
            "kind": "economy",
            "countries": [
              "russia",
              "usa",
              "uk",
              "germany",
              "france",
              "italy"
            ]
          },
          {
            "title": "Kyiv Adds $50 Million a Year to Industry Spending",
            "body": "Andrii Yermak put General Valerii Zaluzhnyi's reports first on the president's agenda, while Dmytro Kuleba kept embassies pressing Ukraine's requests and Serhii Marchenko raised annual industry spending by $50 million. Denys Monastyrskyi monitored opposition offices, and Kyrylo Budanov kept watch on senior officers and business elites. The known Russian sabotage network did not strike this week, and prisoner treatment remained harsh.",
            "kind": "politics",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Sweden and Finland Sound Out NATO Members",
            "body": "Swedish and Finnish envoys sounded out allied governments without securing accession. Lithuania protested Russia's expulsion of Lithuanian diplomats, but the dispute went no further.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland",
              "lithuania",
              "russia"
            ]
          },
          {
            "title": "Moscow Refuses Autonomy Demand; Colombo Grants One",
            "body": "Moscow rejected an autonomy demand from the Chechen movement for Ichkeria. Sri Lanka granted autonomy to Tamil Eelam without creating a separate state.",
            "kind": "politics",
            "countries": [
              "russia",
              "sri-lanka"
            ]
          },
          {
            "title": "Yemeni Government Forces Gain Ground in Hajjah",
            "body": "Saudi-backed Yemeni government forces made gains in Hajjah and Al Jawf without taking either area outright. The Houthis retained Sana'a, and the fighting produced no political settlement.",
            "kind": "war",
            "countries": [
              "yemen",
              "saudi-arabia"
            ]
          },
          {
            "title": "Clashes Continue in Northern Ethiopia and Syria",
            "body": "Ethiopian forces made local gains in the Tigray highlands, while the Tigrayan authorities retained Mek'ele. In northern Syria, the Syrian Democratic Forces gained a little ground near Manbij; the separate ceasefire in Idlib held.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "syria",
              "turkey"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-kyiv-2",
            "to": "russia",
            "mode": "contest",
            "share": 5,
            "towns": [
              "Hostomel Airfield"
            ]
          },
          {
            "region": "ua-zaporizhzhia-melitopol",
            "to": "russia",
            "mode": "contest",
            "share": 38,
            "towns": [
              "Melitopol"
            ]
          },
          {
            "region": "ua-kherson",
            "to": "russia",
            "mode": "contest",
            "share": 27,
            "towns": [
              "Kherson"
            ]
          },
          {
            "region": "ua-donetsk-mariupol",
            "to": "russia",
            "mode": "contest",
            "share": 11,
            "towns": [
              "Dokuchayevsk"
            ]
          },
          {
            "region": "ye-hajjah",
            "to": "yemen",
            "mode": "contest",
            "share": 13,
            "towns": []
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 31,
            "towns": []
          },
          {
            "region": "et-tigray-ethiopian-highlands-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 68,
            "towns": [
              "Sheraro",
              "May Cadera",
              "Abala",
              "Adebaye"
            ]
          },
          {
            "region": "sy-aleppo-manbij",
            "to": "sdf",
            "mode": "contest",
            "share": 38,
            "towns": []
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 0.95,
            "refugees": 500,
            "to": "poland",
            "cause": "Military and civilian deaths in the invasion, and flight across the Polish border."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 95,
            "to": "hungary",
            "cause": "Flight from the invasion."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 80,
            "to": "moldova",
            "cause": "Flight from the invasion."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 65,
            "to": "slovakia",
            "cause": "Flight from the invasion."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 55,
            "to": "romania",
            "cause": "Flight from the invasion."
          },
          {
            "country": "russia",
            "deaths": 1.4,
            "refugees": 0,
            "cause": "Military deaths in the invasion of Ukraine."
          },
          {
            "country": "yemen",
            "deaths": 0.28,
            "refugees": 0,
            "cause": "Combat deaths and civilian deaths from the fighting."
          },
          {
            "country": "ethiopia",
            "deaths": 0.34,
            "refugees": 0,
            "cause": "Military and civilian deaths in the Tigray war."
          }
        ],
        "sanctions": [
          {
            "by": "usa",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "uk",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "austria",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "belgium",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "bulgaria",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "croatia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "cyprus",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "czechia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "denmark",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "estonia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "finland",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "france",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          }
        ],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.4,
            "wounded": 3.8
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.7,
            "wounded": 1.9
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.16,
            "wounded": 0.31
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.07,
            "wounded": 0.16
          },
          {
            "war": "yemeni-civil-war",
            "country": "stc",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.01,
            "wounded": 0.02
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.012,
            "wounded": 0.038
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.008,
            "wounded": 0.024
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.004,
            "wounded": 0.01
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.11,
            "wounded": 0.25
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.03,
            "wounded": 0.07
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.18,
            "wounded": 0.36
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 54
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 12,
              "capturedBy": "ukraine"
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 81
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 15,
              "capturedBy": "ukraine"
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 19
            },
            {
              "country": "russia",
              "kind": "fighter",
              "lost": 4
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 5
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 9
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 28
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 39
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 19
            },
            {
              "country": "ukraine",
              "kind": "fighter",
              "lost": 5
            },
            {
              "country": "ukraine",
              "kind": "attack",
              "lost": 3
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 8
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 5
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "inflation": 14,
            "unemployment": 10,
            "industry": 7.35,
            "tradeCut": 0.06
          },
          {
            "country": "russia",
            "inflation": 16,
            "tradeCut": 0.08
          },
          {
            "country": "japan",
            "growth": 0.9
          },
          {
            "country": "turkey",
            "inflation": 71
          },
          {
            "country": "libya",
            "growth": -1.5
          },
          {
            "country": "north-korea",
            "growth": -1
          }
        ],
        "politics": {
          "unrest": 15,
          "loyalty": {
            "army": 93,
            "elites": 77
          },
          "parties": [
            {
              "party": "Servant of the People",
              "support": 60
            },
            {
              "party": "European Solidarity",
              "support": 15.9
            },
            {
              "party": "Batkivshchyna",
              "support": 10
            },
            {
              "party": "Holos",
              "support": 5.7
            },
            {
              "party": "Platform for Life and Peace",
              "support": 3.9
            },
            {
              "party": "For the Future",
              "support": 2.3
            },
            {
              "party": "Dovira",
              "support": 1.1
            },
            {
              "party": "Restoration of Ukraine",
              "support": 1.1
            }
          ],
          "removed": [],
          "named": [],
          "plots": [
            {
              "title": "Russian agents in the security services",
              "by": "Russia's FSB",
              "kind": "sabotage",
              "strength": 25,
              "known": true,
              "outcome": "active"
            }
          ]
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Yermak put Zaluzhnyi’s briefings first on the president’s agenda as Zelenskyy stayed in Kyiv.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "U.S. and British anti-tank shipments began arriving and Western bank sanctions took effect, but SWIFT cutoffs were still pending, portable air defence remained a pledge, and no longer-range systems were promised.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Kyiv held after Russian forces took Hostomel airfield, but Melitopol and Kherson fell, Mariupol came under siege, and Ukraine’s treatment of prisoners of war remained harsh.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "Occupation cut municipal tax receipts and disrupted supply and evacuation routes, leaving more families in need of shelter and medicine, while Monastyrskyi continued monitoring opposition offices.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov watched senior officers and business elites, and the known Russian sabotage network did not strike.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Russian banks faced payment delays after the asset freezes, Japanese lenders demanded higher yields, and rising prices in Turkey further eroded wages and savings.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Marchenko added $50 million a year to industry spending without cutting other budget lines, while wider fiscal strains delayed public purchasing in Libya and North Korea.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov left research allocations unchanged this week.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [
          {
            "name": "Valerii Zaluzhnyi",
            "sway": "for"
          }
        ],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.025,
            "kind": "arms",
            "note": "Estimated value of the first expedited U.S. anti-tank consignments received this week, excluding pledged air-defence equipment."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.015,
            "kind": "arms",
            "note": "Estimated value of the first expedited British anti-tank consignments received this week, excluding pledged air-defence equipment."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    }
  },
  "1:civilians": {
    "ru": {
      "story": {
        "headline": "Киев и Харьков удержаны, западные переходы открыты для эвакуации",
        "narrative": "К 3 марта из Харькова, Сум и других районов востока вывезли десятки тысяч человек. Из Харькова людей вывозили поездами, из Сум – также автобусами. Украина открыла западные переходы для эвакуированных; Польша, Словакия и Румыния начали принимать беженцев. На переходах выросли очереди, а во Львове не хватало мест для ночлега. Из районов под российским контролем, где живёт около десятой части населения страны, организованный выезд почти не наладился: местные власти сообщают о перебоях с лекарствами.\n\nКиев остался под контролем Украины, Зеленский не покинул столицу. Российские войска заняли Чернобыльскую зону; за аэродром в Гостомеле шли бои. Украинские части удержали Чернигов, Конотоп, Сумы, Харьков, Купянск и Лисичанск. В Донбассе Донецк и Луганск остались под российским контролем, Авдеевка и Мариуполь – под украинским. На юге украинская линия у Геническа устояла; Херсон и Мелитополь остались за Украиной. Беларусь предоставила России свою территорию для наступления, но сама в войну не вступила.\n\nЕрмак поставил доклад Генштаба первым в повестке президента. Залужный укреплял оборону и собирал резервы. Свириденко разместила заказ на 90 артиллерийских орудий, Марченко добавил промышленности 50 млн долларов в год. Монастырский усилил наблюдение за оппозицией, а разведка Буданова продолжила работу по российским сетям. Известная российская агентура в украинских спецслужбах на этой неделе не нанесла удара.\n\nСША и ЕС объявили об ограничениях на операции с российским Центробанком. Швеция и Финляндия начали консультации с членами НАТО, не вступая в альянс. Россия выслала литовских дипломатов; Вильнюс заявил протест, дальнейших мер не последовало. Москва отвергла требование автономии Чечни, тогда как Шри-Ланка предоставила автономию Тамил-Иламу.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Западные переходы открыли и десятки тысяч жителей вывезли, но для продолжения эвакуации нужны дополнительные поезда, автобусы и безопасный выезд из районов под российским контролем."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Западные переходы открыты, но эвакуация охватила не всех",
            "body": "К 3 марта из Харькова, Сум и других районов востока вывезли десятки тысяч человек: из Харькова – поездами, из Сум – также автобусами. Польша, Словакия и Румыния начали принимать беженцев; на переходах выросли очереди, а во Львове не хватало мест для ночлега. Для продолжения эвакуации нужны дополнительные поезда и автобусы и договорённости о безопасном выезде из районов под российским контролем: там живёт около десятой части населения страны, организованный выезд почти не налажен, местные власти сообщают о перебоях с лекарствами.",
            "kind": "other",
            "countries": [
              "ukraine",
              "poland",
              "slovakia",
              "romania",
              "russia"
            ]
          },
          {
            "title": "Киев удержан, за аэродром в Гостомеле идут бои",
            "body": "Киев остался под контролем Украины, президент Владимир Зеленский не покинул столицу. Российские войска заняли Чернобыльскую зону; за аэродром в Гостомеле шли бои. Беларусь предоставила России свою территорию для наступления, но сама в войну не вступила.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia",
              "belarus"
            ]
          },
          {
            "title": "Харьков и Мариуполь остаются под украинским контролем",
            "body": "Украинские части удержали Чернигов, Конотоп, Сумы, Харьков, Купянск и Лисичанск, хотя российские войска заняли часть территории вокруг нескольких из этих городов. В Донбассе Донецк и Луганск остались под российским контролем, Авдеевка и Мариуполь – под украинским. На юге украинская линия у Геническа устояла; Херсон и Мелитополь остались за Украиной.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Киев разместил заказ на 90 артиллерийских орудий",
            "body": "Андрей Ермак поставил доклад Генштаба первым в повестке президента, а Валерий Залужный укреплял оборону и собирал резервы. Юлия Свириденко разместила заказ на 90 артиллерийских орудий, Сергей Марченко увеличил финансирование промышленности на 50 млн долларов в год. Денис Монастырский усилил наблюдение за оппозицией, разведка Кирилла Буданова продолжила работу по российским сетям, а известная российская агентура в украинских спецслужбах на этой неделе не нанесла удара.",
            "kind": "politics",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "США и ЕС ограничили операции с российским Центробанком",
            "body": "Вашингтон и Евросоюз объявили об ограничениях на операции с российским Центробанком, затруднив ему доступ к части валютных резервов. Падение рубля усилило давление на цены в России, а европейские предприятия столкнулись с перебоями в расчётах с российскими контрагентами.",
            "kind": "economy",
            "countries": [
              "usa",
              "russia",
              "germany",
              "france",
              "italy",
              "ukraine"
            ]
          },
          {
            "title": "Швеция и Финляндия начали консультации с членами НАТО",
            "body": "Стокгольм и Хельсинки через своих посланников выясняют позиции правительств стран НАТО; ни одна из двух стран не вступила в альянс. Россия выслала литовских дипломатов, Вильнюс заявил протест, и дальнейших мер не последовало.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland",
              "lithuania",
              "russia"
            ]
          },
          {
            "title": "Москва отвергла требование автономии, Коломбо согласилось",
            "body": "Движение Чечни (Ичкерии) потребовало автономии, но российские власти отказались. Шри-Ланка, напротив, удовлетворила требование движения Тамил-Илама об автономии.",
            "kind": "politics",
            "countries": [
              "russia",
              "sri-lanka"
            ]
          },
          {
            "title": "Правительственные силы Йемена продвинулись в Хадже и Эль-Джауфе",
            "body": "Йеменские правительственные силы расширили контролируемую территорию в Хадже и западной части Эль-Джауфа, но хуситы по-прежнему удерживают большую часть обоих районов. Бои в Марибе продолжились без перехода крупных населённых пунктов из рук в руки.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "stc",
              "saudi-arabia"
            ]
          },
          {
            "title": "Под Манбиджем линия фронта сдвинулась, в Идлибе перемирие устояло",
            "body": "Сирийские демократические силы заняли несколько позиций в районе Манбиджа, но сам город остался под турецким контролем. Перемирие в Идлибе и отдельное перемирие между Дамаском и Сирийскими демократическими силами сохранились; в Ливии также продолжало действовать соглашение о прекращении огня.",
            "kind": "war",
            "countries": [
              "turkey",
              "syria",
              "sdf",
              "hts",
              "syrian-national-army",
              "libya",
              "lna"
            ]
          },
          {
            "title": "Эфиопские силы продвинулись на северо-западе Тыграя",
            "body": "Федеральные силы Эфиопии расширили зону контроля в северо-западной части Тыграя, но Мэкэле и Адиграт остались за тыграйской администрацией. Сообщения о новых боях поступали из сельских районов, где гуманитарные организации уже испытывали трудности с доставкой продовольствия.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "Chernobyl Exclusion Zone",
            "to": "russia",
            "mode": "occupy"
          },
          {
            "region": "ua-chernihiv",
            "to": "russia",
            "mode": "contest",
            "share": 8,
            "towns": []
          },
          {
            "region": "ua-sumy-konotop",
            "to": "russia",
            "mode": "contest",
            "share": 9,
            "towns": []
          },
          {
            "region": "ua-sumy",
            "to": "russia",
            "mode": "contest",
            "share": 7,
            "towns": []
          },
          {
            "region": "ua-kharkiv",
            "to": "russia",
            "mode": "contest",
            "share": 6,
            "towns": []
          },
          {
            "region": "ua-kharkiv-kupiansk",
            "to": "russia",
            "mode": "contest",
            "share": 5,
            "towns": []
          },
          {
            "region": "ua-luhansk",
            "to": "russia",
            "mode": "contest",
            "share": 64,
            "towns": [
              "Luhansk",
              "Alchevsk",
              "Khrustalnyi",
              "Kadiyivka",
              "Dovzhansk",
              "Antratsyt",
              "Donetsk",
              "Sorokyne",
              "Rovenky",
              "Bryanka",
              "Perevalsk",
              "Otamanivka"
            ]
          },
          {
            "region": "ua-donetsk",
            "to": "russia",
            "mode": "contest",
            "share": 51,
            "towns": [
              "Donetsk",
              "Makiyivka",
              "Horlivka",
              "Yenakiyeve",
              "Shakhtarsk",
              "Snizhne",
              "Khartsyzk",
              "Chystyakove",
              "Khanzhonkivskyi",
              "Yasynuvata",
              "Khrestivka",
              "Debaltseve"
            ]
          },
          {
            "region": "ye-hajjah",
            "to": "yemen",
            "mode": "contest",
            "share": 14
          },
          {
            "region": "ye-al-jawf-p2",
            "to": "yemen",
            "mode": "contest",
            "share": 38
          },
          {
            "region": "sy-aleppo-manbij",
            "to": "sdf",
            "mode": "contest",
            "share": 39,
            "towns": []
          },
          {
            "region": "et-tigray-ethiopian-highlands-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 76,
            "towns": [
              "Sheraro",
              "May Cadera",
              "Abala",
              "Adebaye"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 0.87,
            "refugees": 48,
            "to": "poland",
            "cause": "Гибель военных и мирных жителей в ходе вторжения; выезд беженцев в Польшу."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 9,
            "to": "slovakia",
            "cause": "Выезд беженцев в Словакию."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 13,
            "to": "romania",
            "cause": "Выезд беженцев в Румынию."
          },
          {
            "country": "russia",
            "deaths": 0.95,
            "refugees": 0,
            "cause": "Гибель военнослужащих в ходе вторжения в Украину."
          },
          {
            "country": "yemen",
            "deaths": 0.24,
            "refugees": 0,
            "cause": "Гибель бойцов обеих сторон и мирных жителей в ходе гражданской войны."
          },
          {
            "country": "saudi-arabia",
            "deaths": 0.004,
            "refugees": 0,
            "cause": "Потери военнослужащих в войне в Йемене."
          },
          {
            "country": "syria",
            "deaths": 0.03,
            "refugees": 0,
            "cause": "Гибель бойцов и мирных жителей в столкновениях на севере страны."
          },
          {
            "country": "turkey",
            "deaths": 0.012,
            "refugees": 0,
            "cause": "Потери военнослужащих в боях на севере Сирии."
          },
          {
            "country": "ethiopia",
            "deaths": 0.27,
            "refugees": 0,
            "cause": "Гибель бойцов обеих сторон и мирных жителей в ходе войны в Тыграе."
          },
          {
            "country": "eritrea",
            "deaths": 0.018,
            "refugees": 0,
            "cause": "Потери военнослужащих в войне в Тыграе."
          }
        ],
        "sanctions": [
          {
            "by": "usa",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "austria",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "belgium",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "bulgaria",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "croatia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "cyprus",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "czechia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "denmark",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "estonia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "finland",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "france",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "germany",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          }
        ],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 0.95,
            "wounded": 2.4
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.62,
            "wounded": 1.55
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.12,
            "wounded": 0.23
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.07,
            "wounded": 0.15
          },
          {
            "war": "yemeni-civil-war",
            "country": "stc",
            "killed": 0.014,
            "wounded": 0.035
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.004,
            "wounded": 0.012
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.012,
            "wounded": 0.033
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.018,
            "wounded": 0.043
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.005,
            "wounded": 0.013
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.09,
            "wounded": 0.21
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.018,
            "wounded": 0.046
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.13,
            "wounded": 0.29
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 44
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 9,
              "capturedBy": "ukraine"
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 63
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 16
            },
            {
              "country": "russia",
              "kind": "fighter",
              "lost": 4
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 5
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 29
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 36
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 18
            },
            {
              "country": "ukraine",
              "kind": "fighter",
              "lost": 5
            },
            {
              "country": "ukraine",
              "kind": "attack",
              "lost": 3
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 12
            },
            {
              "country": "houthis",
              "kind": "artillery",
              "lost": 4
            },
            {
              "country": "yemen",
              "kind": "ifv",
              "lost": 2
            },
            {
              "country": "turkey",
              "kind": "ifv",
              "lost": 2
            },
            {
              "country": "sdf",
              "kind": "artillery",
              "lost": 1
            },
            {
              "country": "ethiopia",
              "kind": "ifv",
              "lost": 3
            },
            {
              "country": "tigray",
              "kind": "artillery",
              "lost": 4
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "inflation": 14,
            "unemployment": 10.2
          },
          {
            "country": "russia",
            "tradeCut": 0.08
          },
          {
            "country": "turkey",
            "inflation": 71
          }
        ],
        "politics": {
          "unrest": 15,
          "loyalty": {
            "army": 93
          },
          "parties": [
            {
              "party": "Слуга народа",
              "support": 60
            },
            {
              "party": "Европейская солидарность",
              "support": 15.9
            },
            {
              "party": "Батькивщина",
              "support": 9.8
            },
            {
              "party": "Голос",
              "support": 5.7
            },
            {
              "party": "Платформа за жизнь и мир",
              "support": 4.1
            },
            {
              "party": "За будущее",
              "support": 2.3
            },
            {
              "party": "Доверие",
              "support": 1.1
            },
            {
              "party": "Восстановление Украины",
              "support": 1.1
            }
          ],
          "removed": [],
          "plots": [
            {
              "title": "Российская агентура в спецслужбах",
              "by": "ФСБ России",
              "kind": "sabotage",
              "strength": 25,
              "known": true,
              "outcome": "active"
            }
          ]
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Yermak put the General Staff briefing first; Zelensky stayed in Kyiv, and the cabinet kept evacuation within existing appropriations despite rising prices, lost work and pressure on shelters.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "The evacuation order was partly fulfilled: trains from Kharkiv and buses from Sumy helped evacuate tens of thousands from the east, but western crossings backed up, Lviv ran short of beds, and most residents under Russian control had no safe way out and faced medicine shortages.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov continued intelligence work in Russia; the known Russian network did not strike, and Interior monitored opposition offices without making arrests.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Svyrydenko placed a factory order for 90 artillery pieces, not yet delivered; occupation interrupted tax receipts and supplies in areas home to about a tenth of the population, with Donetsk and Luhansk still under Russian control.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Marchenko gave industry another $50 million a year; abroad, Japan faced higher borrowing costs, Turkey's inflation eroded wages and savings, and deficits squeezed contractor payments in Libya and civilian procurement in North Korea.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Poland, Slovakia and Romania admitted refugees; US and EU curbs on Russia's central bank complicated import payments, Sweden and Finland opened NATO talks without joining, and Lithuania protested Russia's expulsions without taking further action.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov kept research shares unchanged while weighing a shift toward communications.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [
          {
            "name": "Юлия Свириденко",
            "sway": "for"
          }
        ],
        "trade": [],
        "funds": [],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "uk": {
      "story": {
        "headline": "Київ утримано, Херсон втрачено; із Харкова та Сум почалася евакуація",
        "narrative": "24 лютого Росія розпочала повномасштабний наступ, зокрема з території Білорусі. Станом на 3 березня Київ, Чернігів, Конотоп, Суми й Харків залишаються під контролем України, хоча російські війська захопили аеродром у Гостомелі. Українські армії тримають свої рубежі, але на півдні Росія зайняла Мелітополь, а 2 березня – Херсон. Маріуполь залишається українським, проте опинився в облозі. На Донбасі Авдіївка й Лисичанськ залишаються за Україною, міста Донецьк і Луганськ – під російським контролем; Крим і Севастополь залишаються окупованими.\n\nУряд організував евакуаційні поїзди з Харкова й автобусні рейси із Сум та інших міст сходу. Десятки тисяч людей дісталися західних областей. Україна спростила виїзд через західні пункти пропуску для евакуйованих, які мають право перетинати кордон за воєнного стану. Польща, Словаччина, Угорщина та Румунія приймають людей, але на переходах утворилися черги. Обстріли зривали рейси, а на окупованих територіях, де ще до наступу жила десята частина населення країни, місцеві служби не могли забезпечити регулярного вивезення людей і постачання ліків.\n\nЗеленський залишився в Києві. Андрій Єрмак поставив доповідь Генштабу першою на порядку денному; Валерій Залужний зосередився на обороні та зборі резервів. Денис Монастирський стежив за опозицією, Кирило Буданов – за генералітетом та елітами. Сергій Марченко збільшив річне фінансування промисловості на 50 млн доларів; Юлія Свириденко підвищила частку важкої промисловості на один відсотковий пункт, а Михайло Федоров на стільки ж збільшив частку дослідницьких коштів на зв’язок.\n\nДмитро Кулеба залишив посольства працювати у звичному режимі. США та європейські партнери оголосили фінансові санкції проти Росії; НАТО не вступило у війну. Швеція й Фінляндія почали попередні консультації щодо вступу до НАТО. Москва вислала литовських дипломатів; Вільнюс відповів протестом, без подальшої ескалації. Москва відхилила вимогу руху Ічкерії про автономію, тоді як Шрі-Ланка надала автономію Таміл-Іламу.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Західний кордон відкрито для евакуйованих, які мають право на виїзд, але для завершення евакуації з Харкова, Сум та інших районів сходу бракує безпечного проїзду й додаткових рейсів."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Київ утримано, Херсон втрачено",
            "body": "24 лютого Росія розпочала повномасштабний наступ, зокрема з території Білорусі: російські війська захопили аеродром у Гостомелі, але станом на 3 березня Київ, Чернігів, Конотоп, Суми й Харків залишаються під контролем України. На півдні російські війська зайняли Мелітополь, а 2 березня – Херсон; Маріуполь залишився під українським контролем, але опинився в облозі. Українські армії тримають свої рубежі; Авдіївка й Лисичанськ залишаються за Україною, Донецьк і Луганськ – під російським контролем, а Крим і Севастополь – під російською окупацією.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia",
              "belarus"
            ]
          },
          {
            "title": "Із Харкова та Сум почалася евакуація",
            "body": "Уряд організував евакуаційні поїзди з Харкова й автобусні рейси із Сум та інших міст сходу; десятки тисяч людей дісталися західних областей. Україна спростила перетин кордону для евакуйованих, які мають право на виїзд за воєнного стану; Польща, Словаччина, Угорщина й Румунія приймають людей, але на переходах утворилися черги. Евакуацію не завершено: обстріли зривають рейси, бракує безпечного проїзду й транспорту, а на окупованих територіях місцеві служби не можуть регулярно вивозити людей і доправляти ліки.",
            "kind": "other",
            "countries": [
              "ukraine",
              "poland",
              "slovakia",
              "hungary",
              "romania"
            ]
          },
          {
            "title": "Уряд продовжує роботу в Києві",
            "body": "Володимир Зеленський залишився в столиці; Андрій Єрмак поставив доповідь Генштабу першою на порядку денному, а Валерій Залужний зосередився на обороні та зборі резервів. Денис Монастирський стежив за опозицією, Кирило Буданов – за генералітетом та елітами; Дмитро Кулеба залишив українські посольства працювати у звичному режимі.",
            "kind": "politics",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Київ збільшує фінансування промисловості",
            "body": "Сергій Марченко збільшив річне фінансування промисловості на 50 млн доларів, а Юлія Свириденко підвищила частку важкої промисловості на один відсотковий пункт. Михайло Федоров на стільки ж збільшив частку дослідницьких коштів, спрямованих на зв’язок.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Фінансові санкції проти Росії",
            "body": "США, Велика Британія та ЄС оголосили обмеження на операції з окремими російськими банками й доступ російських установ до західних ринків капіталу. У Росії рубль опинився під тиском, а європейські компанії переглядають розрахунки з російськими контрагентами. НАТО не вступило у війну.",
            "kind": "economy",
            "countries": [
              "ukraine",
              "russia",
              "usa",
              "uk",
              "france",
              "germany",
              "italy",
              "poland"
            ]
          },
          {
            "title": "Швеція та Фінляндія почали консультації щодо НАТО",
            "body": "Шведські й фінські дипломати почали попередньо з’ясовувати, як партнери поставилися б до їхнього вступу в НАТО. Цього тижня справа не вийшла за межі консультацій.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland"
            ]
          },
          {
            "title": "Москва вислала литовських дипломатів",
            "body": "Росія вислала литовських дипломатів на тлі давньої напруженості у відносинах із Литвою. Вільнюс заявив протест; подальшої ескалації цього тижня не сталося.",
            "kind": "diplomacy",
            "countries": [
              "russia",
              "lithuania"
            ]
          },
          {
            "title": "Москва відмовила Ічкерії, Коломбо погодилося на автономію Таміл-Іламу",
            "body": "Російська влада відхилила вимогу руху Ічкерії про автономію Чечні. У Шрі-Ланці уряд задовольнив вимогу руху Таміл-Іламу й надав йому автономію.",
            "kind": "politics",
            "countries": [
              "russia",
              "sri-lanka"
            ]
          },
          {
            "title": "Бої в Ємені та на півночі Ефіопії",
            "body": "Єменські урядові сили розширили контроль над частинами Аль-Джауфа й Хаджі, проте хусити зберегли контроль над Саною. На півночі Ефіопії федеральні сили просунулися на околицях Тиграйського нагір’я, але Мекеле залишилося під контролем тиграйської влади.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "saudi-arabia",
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          },
          {
            "title": "На півночі Сирії тривають бої поблизу Манбіджа",
            "body": "Сирійські демократичні сили розширили контроль над сільською місцевістю поблизу Манбіджа, не змінивши контролю над самим містом. Перемир’я в Ідлібі залишилося чинним.",
            "kind": "war",
            "countries": [
              "syria",
              "sdf",
              "turkey"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-kyiv-2",
            "to": "russia",
            "mode": "contest",
            "share": 6,
            "towns": []
          },
          {
            "region": "ua-kherson",
            "to": "russia",
            "mode": "contest",
            "share": 39,
            "towns": [
              "Kherson"
            ]
          },
          {
            "region": "ua-zaporizhzhia-melitopol",
            "to": "russia",
            "mode": "contest",
            "share": 37,
            "towns": [
              "Melitopol"
            ]
          },
          {
            "region": "ua-kherson-henichesk",
            "to": "russia",
            "mode": "contest",
            "share": 31,
            "towns": []
          },
          {
            "region": "ua-donetsk-mariupol",
            "to": "russia",
            "mode": "contest",
            "share": 23,
            "towns": []
          },
          {
            "region": "ua-luhansk",
            "to": "russia",
            "mode": "contest",
            "share": 64,
            "towns": [
              "Luhansk",
              "Alchevsk",
              "Khrustalnyi",
              "Kadiyivka",
              "Dovzhansk",
              "Antratsyt",
              "Donetsk",
              "Sorokyne",
              "Rovenky",
              "Bryanka",
              "Perevalsk",
              "Otamanivka"
            ]
          },
          {
            "region": "ua-donetsk",
            "to": "russia",
            "mode": "contest",
            "share": 51,
            "towns": [
              "Donetsk",
              "Makiyivka",
              "Horlivka",
              "Yenakiyeve",
              "Shakhtarsk",
              "Snizhne",
              "Khartsyzk",
              "Chystyakove",
              "Khanzhonkivskyi",
              "Yasynuvata",
              "Khrestivka",
              "Debaltseve"
            ]
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 38,
            "towns": []
          },
          {
            "region": "ye-hajjah",
            "to": "yemen",
            "mode": "contest",
            "share": 17,
            "towns": []
          },
          {
            "region": "et-tigray-ethiopian-highlands-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 71,
            "towns": [
              "Sheraro",
              "May Cadera",
              "Abala",
              "Adebaye"
            ]
          },
          {
            "region": "sy-aleppo-manbij",
            "to": "sdf",
            "mode": "contest",
            "share": 41,
            "towns": []
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 1.12,
            "refugees": 0,
            "cause": "Бої, обстріли та удари по населених пунктах."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 220,
            "to": "poland",
            "cause": "Виїзд від бойових дій."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 53,
            "to": "hungary",
            "cause": "Виїзд від бойових дій."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 44,
            "to": "romania",
            "cause": "Виїзд від бойових дій."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 31,
            "to": "slovakia",
            "cause": "Виїзд від бойових дій."
          },
          {
            "country": "russia",
            "deaths": 1.65,
            "refugees": 0,
            "cause": "Військові втрати в Україні."
          },
          {
            "country": "yemen",
            "deaths": 0.32,
            "refugees": 0,
            "cause": "Бойові дії та обстріли."
          },
          {
            "country": "saudi-arabia",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Військові втрати в Ємені."
          },
          {
            "country": "ethiopia",
            "deaths": 0.43,
            "refugees": 0,
            "cause": "Бої та гуманітарна криза на півночі країни."
          },
          {
            "country": "eritrea",
            "deaths": 0.03,
            "refugees": 0,
            "cause": "Військові втрати в Ефіопії."
          },
          {
            "country": "syria",
            "deaths": 0.023,
            "refugees": 0,
            "cause": "Бої та обстріли поблизу Манбіджа."
          },
          {
            "country": "turkey",
            "deaths": 0.013,
            "refugees": 0,
            "cause": "Військові втрати на півночі Сирії."
          }
        ],
        "sanctions": [
          {
            "by": "usa",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "uk",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "austria",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "belgium",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "bulgaria",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "croatia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "cyprus",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "czechia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "denmark",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "estonia",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "finland",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "france",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          }
        ],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.65,
            "wounded": 4.3
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.72,
            "wounded": 1.9
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.15,
            "wounded": 0.33
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.09,
            "wounded": 0.21
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.13,
            "wounded": 0.32
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.03,
            "wounded": 0.08
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.19,
            "wounded": 0.42
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.013,
            "wounded": 0.039
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.017,
            "wounded": 0.044
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 49
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 13,
              "capturedBy": "ukraine"
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 81
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 21,
              "capturedBy": "ukraine"
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 18
            },
            {
              "country": "russia",
              "kind": "fighter",
              "lost": 3
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 4
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 9
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 22
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 31
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 5,
              "capturedBy": "russia"
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 14
            },
            {
              "country": "ukraine",
              "kind": "fighter",
              "lost": 4
            },
            {
              "country": "ukraine",
              "kind": "attack",
              "lost": 2
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 7
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 8
            },
            {
              "country": "yemen",
              "kind": "ifv",
              "lost": 3
            },
            {
              "country": "houthis",
              "kind": "artillery",
              "lost": 4
            },
            {
              "country": "ethiopia",
              "kind": "ifv",
              "lost": 3
            },
            {
              "country": "tigray",
              "kind": "artillery",
              "lost": 3
            },
            {
              "country": "turkey",
              "kind": "ifv",
              "lost": 2
            },
            {
              "country": "sdf",
              "kind": "artillery",
              "lost": 1
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "inflation": 12,
            "unemployment": 9.4,
            "revenue": 36
          },
          {
            "country": "russia",
            "tradeCut": 0.1
          },
          {
            "country": "japan",
            "growth": 1.4
          },
          {
            "country": "turkey",
            "inflation": 71
          },
          {
            "country": "libya",
            "growth": 0.4
          },
          {
            "country": "north-korea",
            "growth": -1.1
          }
        ],
        "politics": {
          "unrest": 16,
          "parties": [
            {
              "party": "Слуга народу",
              "support": 60.3
            },
            {
              "party": "Європейська солідарність",
              "support": 16
            },
            {
              "party": "Батьківщина",
              "support": 10
            },
            {
              "party": "Голос",
              "support": 5.7
            },
            {
              "party": "Платформа за життя та мир",
              "support": 3.5
            },
            {
              "party": "За майбутнє",
              "support": 2.3
            },
            {
              "party": "Довіра",
              "support": 1.1
            },
            {
              "party": "Відновлення України",
              "support": 1.1
            }
          ],
          "removed": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Zelenskyy stayed in Kyiv, and Yermak put Zaluzhnyi’s briefing first while the cabinet dealt with overcrowded reception centres in western Ukraine.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "Evacuation trains from Kharkiv and buses from Sumy and other eastern towns brought tens of thousands west, but shelling interrupted departures and queues persisted at border crossings despite simpler checks for people eligible to leave under martial law.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Kyiv, Chernihiv, Konotop, Sumy, Kharkiv, Avdiivka and Lysychansk remained under Ukrainian control; Russia took Hostomel airfield, Melitopol and Kherson, while Mariupol was besieged but still held by Ukraine.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Occupation interrupted tax collection, and Marchenko raised annual industry funding by $50 million while evacuation transport and shelters drew on existing appropriations.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Svyrydenko shifted one percentage point of industrial output toward heavy industry, while freight disruption raised food and fuel prices in eastern towns.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov shifted one percentage point of research funding to communications as civilian agencies struggled to stay in touch with communities under fire.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov monitored senior officers and elites, while occupation cut communities already home to a tenth of the population before the invasion off from regular evacuation and medicine deliveries.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Embassies kept regular hours as US and European sanctions disrupted Russian import payments, NATO stayed out of the fighting, and Sweden and Finland began preliminary talks on joining the alliance.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "en": {
      "story": {
        "headline": "Kyiv holds, Kherson falls, and Ukraine opens its western crossings to evacuees",
        "narrative": "Ukraine waived its own exit-permit requirement for civilian evacuees at western crossings. Poland and Romania admitted people fleeing the invasion, while Lviv opened shelters for those staying in Ukraine. Trains carried tens of thousands west from Kharkiv and other eastern cities, but departures from Sumy were less regular. Shelling cut road access in several districts, and in Russian-held areas, where roughly one in ten Ukrainians already lived at the start of the turn, local officials could not reach many families or keep relief deliveries running.\n\nKyiv remained under Ukrainian control on 3 March. Russian forces held the Chernobyl site and Hostomel airport but had not taken the capital. Ukrainian formations held their lines in the Chernihiv, Konotop–Sumy, Kharkiv, Kupiansk–Lysychansk, Donetsk, Mariupol–Luhansk and Henichesk sectors. Russian troops advancing separately from Crimea took Kherson on 2 March. Mariupol remained Ukrainian-held but was besieged. Zaluzhnyi gathered reserves without ordering a counterattack, and Yermak put front reports first on the president’s agenda.\n\nMarchenko added $50 million a year to industry spending, and Svyrydenko shifted one percentage point of industrial output toward heavy industry. Monastyrskyi kept opposition offices under watch; no sabotage by the suspected Russian agents in the security services was reported.\n\nThe United States and European partners announced financial sanctions on Russia, while NATO reinforced its eastern members without entering the war. Swedish and Finnish envoys sounded out NATO partners but made no commitments. Russia expelled Lithuanian diplomats; Vilnius protested, and the dispute went no further. Moscow rejected an autonomy demand from Chechen activists, while Sri Lanka granted autonomy to Tamil Eelam.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Ukraine opened its western crossings to evacuees and moved tens of thousands west, but reaching civilians still stranded in Sumy and other eastern districts requires secure passage and more transport."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Ukraine opens western crossings to civilian evacuees",
            "body": "Ukraine waived its own exit-permit requirement for civilian evacuees; Poland and Romania admitted people fleeing the invasion, and Lviv opened shelters for those staying in Ukraine. Trains carried tens of thousands west from Kharkiv and other eastern cities, but departures from Sumy were irregular. Shelling cut roads, and in Russian-held areas local officials could not reach many families or keep relief deliveries running; further evacuations depended on safe passage and more transport.",
            "kind": "other",
            "countries": [
              "ukraine",
              "poland",
              "romania"
            ]
          },
          {
            "title": "Kyiv remains under Ukrainian control",
            "body": "Russian forces held the Chernobyl site and Hostomel Airport, but Kyiv remained under Ukrainian control on 3 March. Ukrainian formations held their lines in Chernihiv, Konotop–Sumy, Kharkiv, Kupiansk–Lysychansk, Donetsk, Mariupol–Luhansk and Henichesk. Valerii Zaluzhnyi gathered reserves without ordering a counterattack, and Andriy Yermak put front reports first on the president’s agenda.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Kherson falls and Mariupol comes under siege",
            "body": "Russian troops advancing separately from Crimea took the city of Kherson on 2 March. Mariupol remained under Ukrainian control but was besieged, making it harder for civilians to leave and for relief supplies to get in.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Kyiv increases industry spending",
            "body": "Finance Minister Serhiy Marchenko raised annual industry spending by $50 million, and Yuliia Svyrydenko shifted one percentage point of industrial output toward heavy industry. Interior Minister Denys Monastyrskyi kept opposition offices under watch; no sabotage by suspected Russian agents in the security services was reported.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "United States and European partners announce financial sanctions",
            "body": "Washington and European partners announced restrictions on Russian banks and access to Western finance. The measures put pressure on the ruble and complicated payments for firms on both sides, while NATO reinforced its eastern members without entering the war.",
            "kind": "diplomacy",
            "countries": [
              "usa",
              "uk",
              "france",
              "germany",
              "italy",
              "poland",
              "russia",
              "ukraine"
            ]
          },
          {
            "title": "Sweden and Finland sound out NATO partners",
            "body": "Swedish and Finnish envoys asked NATO partners how they would respond to possible membership bids. Neither government made a commitment or submitted an application during the week.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland"
            ]
          },
          {
            "title": "Russia expels Lithuanian diplomats",
            "body": "Moscow expelled Lithuanian diplomats amid longstanding distrust between the two governments. Vilnius protested, but the dispute went no further this week.",
            "kind": "diplomacy",
            "countries": [
              "russia",
              "lithuania"
            ]
          },
          {
            "title": "Moscow rejects Chechen autonomy as Sri Lanka grants Tamil autonomy",
            "body": "Russia rejected an autonomy demand from Chechen activists speaking in the name of Ichkeria. Sri Lanka granted autonomy to Tamil Eelam in response to a separate campaign; the decision did not create an independent state.",
            "kind": "politics",
            "countries": [
              "russia",
              "sri-lanka"
            ]
          },
          {
            "title": "Fighting shifts lines in Yemen and northern Syria",
            "body": "Yemeni government forces made gains in Hajjah and Al Jawf, though Houthi forces still held most of both areas. In northern Syria, the Syrian Democratic Forces gained ground around Manbij without taking the city; the separate Idlib ceasefire held.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "syria",
              "sdf",
              "turkey",
              "hts"
            ]
          },
          {
            "title": "Ethiopian forces gain ground in the Tigray highlands",
            "body": "Ethiopian forces gained ground in the contested highlands, but mountain terrain slowed the advance. Tigrayan authorities retained control of Mek’ele, and humanitarian access remained limited.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "Chernobyl",
            "to": "russia",
            "mode": "occupy"
          },
          {
            "region": "Hostomel Airport",
            "to": "russia",
            "mode": "occupy"
          },
          {
            "region": "ua-kherson",
            "to": "russia",
            "mode": "contest",
            "share": 28,
            "towns": [
              "Kherson"
            ]
          },
          {
            "region": "ua-donetsk-mariupol",
            "to": "russia",
            "mode": "contest",
            "share": 12,
            "towns": []
          },
          {
            "region": "ye-hajjah",
            "to": "yemen",
            "mode": "contest",
            "share": 20,
            "towns": []
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 38,
            "towns": []
          },
          {
            "region": "sy-aleppo-manbij",
            "to": "sdf",
            "mode": "contest",
            "share": 44,
            "towns": []
          },
          {
            "region": "et-tigray-ethiopian-highlands-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 74,
            "towns": [
              "Sheraro",
              "May Cadera",
              "Abala",
              "Adebaye"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 0.98,
            "refugees": 0,
            "cause": "Military and civilian deaths from the invasion."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 520,
            "to": "poland",
            "cause": "People fleeing the invasion across the Polish border."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 42,
            "to": "romania",
            "cause": "People fleeing the invasion across the Romanian border."
          },
          {
            "country": "russia",
            "deaths": 1.1,
            "refugees": 0,
            "cause": "Military deaths in Ukraine."
          },
          {
            "country": "yemen",
            "deaths": 0.28,
            "refugees": 0,
            "cause": "Military and civilian deaths in the civil war."
          },
          {
            "country": "syria",
            "deaths": 0.05,
            "refugees": 0,
            "cause": "Military and civilian deaths in northern Syria."
          },
          {
            "country": "turkey",
            "deaths": 0.02,
            "refugees": 0,
            "cause": "Military deaths in northern Syria."
          },
          {
            "country": "ethiopia",
            "deaths": 0.29,
            "refugees": 0,
            "cause": "Military and civilian deaths in the Tigray War."
          },
          {
            "country": "eritrea",
            "deaths": 0.02,
            "refugees": 0,
            "cause": "Military deaths in the Tigray War."
          }
        ],
        "sanctions": [
          {
            "by": "usa",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "uk",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "france",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "germany",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "italy",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          },
          {
            "by": "poland",
            "against": "russia",
            "scope": "partial",
            "lifted": false
          }
        ],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.1,
            "wounded": 2.8
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.62,
            "wounded": 1.7
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.14,
            "wounded": 0.28
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.07,
            "wounded": 0.16
          },
          {
            "war": "yemeni-civil-war",
            "country": "stc",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0,
            "wounded": 0.01
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.01,
            "wounded": 0.02
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.09,
            "wounded": 0.21
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.13,
            "wounded": 0.27
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 52
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 13,
              "capturedBy": "ukraine"
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 78
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 20
            },
            {
              "country": "russia",
              "kind": "fighter",
              "lost": 4
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 6
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 9
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 31
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 46
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 28
            },
            {
              "country": "ukraine",
              "kind": "fighter",
              "lost": 7
            },
            {
              "country": "ukraine",
              "kind": "attack",
              "lost": 4
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 13
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 8
            },
            {
              "country": "houthis",
              "kind": "artillery",
              "lost": 3
            },
            {
              "country": "yemen",
              "kind": "ifv",
              "lost": 2
            },
            {
              "country": "turkey",
              "kind": "ifv",
              "lost": 2
            },
            {
              "country": "sdf",
              "kind": "artillery",
              "lost": 1
            },
            {
              "country": "ethiopia",
              "kind": "mbt",
              "lost": 2
            },
            {
              "country": "tigray",
              "kind": "artillery",
              "lost": 3
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "inflation": 13,
            "unemployment": 10.5,
            "revenue": 36.1
          },
          {
            "country": "russia",
            "inflation": 11,
            "tradeCut": 0.08
          },
          {
            "country": "japan",
            "growth": 0.7
          },
          {
            "country": "turkey",
            "inflation": 71
          },
          {
            "country": "libya",
            "growth": -2
          },
          {
            "country": "north-korea",
            "growth": -1.5
          }
        ],
        "politics": {
          "unrest": 17,
          "loyalty": {
            "army": 91
          },
          "laws": {},
          "parties": [
            {
              "party": "Servant of the People",
              "support": 60
            },
            {
              "party": "European Solidarity",
              "support": 15.8
            },
            {
              "party": "Batkivshchyna",
              "support": 10
            },
            {
              "party": "Holos",
              "support": 5.7
            },
            {
              "party": "Platform for Life and Peace",
              "support": 4
            },
            {
              "party": "For the Future",
              "support": 2.3
            },
            {
              "party": "Dovira",
              "support": 1.1
            },
            {
              "party": "Restoration of Ukraine",
              "support": 1.1
            }
          ],
          "removed": [],
          "plots": [
            {
              "title": "Russian agents in the security services",
              "by": "Russia's FSB",
              "kind": "sabotage",
              "strength": 25,
              "known": true,
              "outcome": "active"
            }
          ]
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Yermak put front reports first on the president’s agenda; the cabinet stayed united as Kyiv held, but Kherson’s fall and uncertainty over stranded relatives increased public anxiety.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "Tens of thousands went west by rail; Poland and Romania admitted evacuees without Ukrainian exit permits, and Lviv opened shelters. Sumy departures were irregular, shelling cut roads, and occupation blocked relief deliveries.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Kyiv held, Kherson fell on 2 March, and Mariupol remained Ukrainian-held under siege; Zaluzhnyi gathered reserves but did not order a counterattack.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov watched the generals and elites, and Monastyrskyi kept opposition offices under watch; no sabotage by the suspected Russian agents was reported.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Embassies kept working as US and European financial sanctions disrupted Russian imports and NATO reinforced its eastern members without entering the war. Sweden and Finland made no commitments, and Lithuania protested Russia’s expulsions without further escalation.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Occupation interrupted tax collections, and displacement cost people work as prices rose. Marchenko added $50 million a year to industry spending, while trains and shelters drew on existing budgets.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Svyrydenko shifted one percentage point of industrial output toward heavy industry, bringing its share to 39 percent.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov kept research allocations unchanged while considering a larger share for science.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    }
  },
  "2:counter": {
    "ru": {
      "story": {
        "headline": "Киев удержан, контратака не вернула Бучу",
        "narrative": "К 10 марта украинская контратака северо-западнее Киева дала ограниченный результат. У Макарова российское продвижение остановилось, посёлок остался под контролем Украины. В Ирпене украинские войска удержали южную часть города, на севере закрепились российские подразделения. Буча и аэродром Гостомеля остались под контролем России. Армия Сергея Наева удержала рубеж обороны столицы, но отбросить российские войска от Киева не удалось.\n\nНа остальных направлениях украинские армии удержали свои рубежи. Чернигов, Конотоп, Сумы, Харьков, Купянск, Краматорск и Лисичанск остались под контролем Украины; Мариуполь не пал. Россия удерживает Херсон, Украина – Новую Каховку, Каховку и Олешки. В занятых районах, где живёт 13,4% населения страны, перебои со связью и поставками лекарств сорвали часть выездов социальных служб. При безработице в 12,3% в городах, принимающих переселенцев, на временные вакансии стало больше претендентов, а спрос на помощь с жильём вырос.\n\nАндрей Ермак поставил доклад Генштаба первым в повестке президента. Валерий Залужный исполнил приказ о контратаке, Юлия Свириденко заказала заводам 71 танк взамен потерянных, а Сергей Марченко оставил бюджет без изменений. Красный Крест получил имена около 1 300 украинских военнослужащих, находящихся в российском плену.\n\nСША, Великобритания и Польша начали поставки вооружений и перечисление финансовой помощи Украине. Швеция и Финляндия начали предварительные консультации с членами НАТО о возможном вступлении; решений о приёме пока нет.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Контратака остановила продвижение у Макарова, но российское превосходство в силах не позволило вернуть Бучу и север Ирпеня; для этого Украине не хватило боеспособных резервов."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Киев удержан, контратака не вернула Бучу",
            "body": "К 10 марта российское продвижение у Макарова остановилось: посёлок остался под контролем Украины, как и южная часть Ирпеня. Север Ирпеня, Буча и аэродром Гостомеля остались под российским контролем. Армия Сергея Наева удержала рубеж обороны столицы, но боеспособных резервов для дальнейшего продвижения не хватило.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Чернигов, Харьков и Мариуполь удержаны",
            "body": "На остальных направлениях украинские армии удержали свои рубежи: Чернигов, Конотоп, Сумы, Харьков, Купянск, Краматорск и Лисичанск остались под контролем Украины, Мариуполь не пал. Россия удержала Херсон, а Новая Каховка, Каховка и Олешки остались под контролем Украины.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Киев заказал танки взамен потерянных",
            "body": "Андрей Ермак поставил доклад Генштаба об исполнении приказа о контратаке первым в повестке президента. Юлия Свириденко разместила на заводах заказ на 71 танк взамен потерянных, а Сергей Марченко оставил бюджет без изменений. Красный Крест получил имена около 1 300 украинских военнослужащих, находящихся в российском плену.",
            "kind": "politics",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "В городах, принимающих переселенцев, вырос спрос на жильё",
            "body": "На занятых территориях, где живёт 13,4% населения Украины, перебои со связью и поставками лекарств сорвали часть выездов социальных служб. При безработице в 12,3% в городах, принимающих переселенцев, на временные вакансии стало больше претендентов, а число обращений за помощью с жильём выросло.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "США, Великобритания и Польша начали поставки Украине",
            "body": "Три страны начали поставлять Украине вооружения и перечислять финансовую помощь. Самый крупный пакет предоставили США.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Швеция и Финляндия начали консультации с членами НАТО",
            "body": "Стокгольм и Хельсинки выясняют, готовы ли страны НАТО поддержать их возможное вступление. Консультации остаются предварительными: решений о приёме нет.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland"
            ]
          },
          {
            "title": "Анкара и Дамаск взвешивают переговоры",
            "body": "Из-за усталости от войны оба правительства в закрытом порядке обсуждают, стоит ли запрашивать условия мира; сербские посредники поддерживают связь с обеими сторонами и предлагают Белград, но конференция ещё не назначена. В районе Манбиджа Сирийские демократические силы немного расширили контролируемую территорию без смены контроля над городом. После истечения перемирия в Идлибе возобновились столкновения, но ни один из крупных населённых пунктов не перешёл из рук в руки.",
            "kind": "diplomacy",
            "countries": [
              "turkey",
              "syria",
              "serbia",
              "sdf",
              "hts"
            ]
          },
          {
            "title": "Йемен и Саудовская Аравия начали совместное наступление",
            "body": "Йеменские и саудовские части одновременно атаковали позиции хуситов в Эль-Джауфе, где сходятся их линии. Правительственные силы расширили контролируемую территорию, но не взяли весь район.",
            "kind": "war",
            "countries": [
              "yemen",
              "saudi-arabia",
              "houthis"
            ]
          },
          {
            "title": "Тыграйские силы отступили на части высокогорья",
            "body": "В боях с эфиопскими и эритрейскими войсками тыграйские силы потеряли часть позиций в высокогорье. Мэкэле остался под контролем тыграйской администрации.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          },
          {
            "title": "Правящая партия Южной Кореи сохранила президентский пост",
            "body": "На президентских выборах 9 марта победил кандидат правящей партии. Мун Чжэ Ин продолжает исполнять обязанности до передачи полномочий.",
            "kind": "politics",
            "countries": [
              "south-korea"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-kyiv-2",
            "to": "ukraine",
            "mode": "contest",
            "share": 78,
            "towns": [
              "Kyiv",
              "Vyshneve",
              "Bilychi",
              "Vyshhorod",
              "Sofiivska Borschahivka",
              "Kotsyubynske",
              "Hostomel",
              "Bortnychi",
              "Svyatopetrivske"
            ]
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 48,
            "towns": []
          },
          {
            "region": "sy-aleppo-manbij",
            "to": "sdf",
            "mode": "contest",
            "share": 48,
            "towns": [
              "Manbij",
              "Kabbasin",
              "Jarābulus"
            ]
          },
          {
            "region": "sy-idlib",
            "to": "syria",
            "mode": "contest",
            "share": 46,
            "towns": []
          },
          {
            "region": "et-tigray-ethiopian-highlands-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 84,
            "towns": [
              "Sheraro",
              "May Cadera",
              "Abala",
              "Adebaye"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 1.35,
            "refugees": 24,
            "to": "poland",
            "cause": "Боевые потери, гибель мирных жителей и выезд семей из районов боёв."
          },
          {
            "country": "russia",
            "deaths": 1.1,
            "refugees": 0,
            "cause": "Военные потери в Украине."
          },
          {
            "country": "yemen",
            "deaths": 0.34,
            "refugees": 0.8,
            "cause": "Боевые потери, перебои с продовольствием и бегство жителей из районов боёв."
          },
          {
            "country": "saudi-arabia",
            "deaths": 0.02,
            "refugees": 0,
            "cause": "Военные потери в Йемене."
          },
          {
            "country": "syria",
            "deaths": 0.17,
            "refugees": 0.6,
            "cause": "Столкновения в Идлибе и на севере страны."
          },
          {
            "country": "turkey",
            "deaths": 0.02,
            "refugees": 0,
            "cause": "Военные потери на севере Сирии."
          },
          {
            "country": "ethiopia",
            "deaths": 0.43,
            "refugees": 0.7,
            "cause": "Боевые потери, нехватка продовольствия и бегство жителей из зоны боёв."
          },
          {
            "country": "eritrea",
            "deaths": 0.02,
            "refugees": 0,
            "cause": "Военные потери в боях в Тыграе."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.1,
            "wounded": 2.8
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.6,
            "wounded": 1.6
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.08,
            "wounded": 0.21
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.03,
            "wounded": 0.09
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "syrian-civil-war",
            "country": "syria",
            "killed": 0.02,
            "wounded": 0.04
          },
          {
            "war": "syrian-civil-war",
            "country": "hts",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.03,
            "wounded": 0.08
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.05,
            "wounded": 0.14
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.08,
            "wounded": 0.19
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 35
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 29
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 14
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 2
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 8
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 17
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 21
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 15
            },
            {
              "country": "ukraine",
              "kind": "fighter",
              "lost": 1
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 3
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 5
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "unemployment": 12.4
          },
          {
            "country": "japan",
            "growth": 0.8
          },
          {
            "country": "turkey",
            "inflation": 68.2
          },
          {
            "country": "libya",
            "growth": -1.1
          },
          {
            "country": "north-korea",
            "growth": -0.7
          }
        ],
        "politics": {
          "unrest": 19,
          "parties": [
            {
              "party": "Слуга народа",
              "support": 59.9
            },
            {
              "party": "Европейская солидарность",
              "support": 16.1
            },
            {
              "party": "Батькивщина",
              "support": 10
            },
            {
              "party": "Голос",
              "support": 5.7
            },
            {
              "party": "Платформа за жизнь и мир",
              "support": 3.8
            },
            {
              "party": "За будущее",
              "support": 2.3
            },
            {
              "party": "Доверие",
              "support": 1.1
            },
            {
              "party": "Восстановление Украины",
              "support": 1.1
            }
          ],
          "removed": [],
          "plots": [
            {
              "title": "Российская агентура в спецслужбах",
              "by": "ФСБ России",
              "kind": "sabotage",
              "strength": 25,
              "known": true,
              "outcome": "active"
            }
          ]
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Andriy Yermak put the General Staff briefing first on the president’s agenda.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Kyiv and Makariv held, but the counterattack did not retake Bucha or northern Irpin, and Russia retained Hostomel airfield.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "Displaced families faced longer housing queues and stiffer competition for temporary jobs, while communications failures and medicine shortages interrupted social-service visits in occupied areas.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Intelligence continued its work in Russia, and the known sabotage network did not strike this week.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Yuliia Svyrydenko placed factory orders for 71 replacement tanks; none were delivered against those orders this week.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Marchenko left the budget unchanged as Japanese borrowing costs rose, Turkish wages lost purchasing power, and payment delays held up public works in Libya and North Korea.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Sweden and Finland began informal NATO consultations without accession decisions, and the Red Cross received the names of about 1,300 Ukrainian soldiers held by Russia.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov kept research allocations unchanged while considering a later shift toward communications.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.1,
            "kind": "grant",
            "note": "Первый перечисленный транш финансовой помощи."
          },
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.12,
            "kind": "arms",
            "note": "Стоимость первой партии вооружений, поступившей в Украину за неделю."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.035,
            "kind": "grant",
            "note": "Первый перечисленный транш финансовой помощи."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.04,
            "kind": "arms",
            "note": "Стоимость первой партии вооружений, поступившей в Украину за неделю."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.015,
            "kind": "grant",
            "note": "Первый перечисленный транш финансовой помощи."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.025,
            "kind": "arms",
            "note": "Стоимость первой партии вооружений, поступившей в Украину за неделю."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "uk": {
      "story": {
        "headline": "Київ утримано, контратака під Бучею не відкинула російські війська",
        "narrative": "З 3 до 10 березня українські війська провели обмежені контратаки на північний захід від Києва. Російський наступ на цій ділянці сповільнився, але відкинути російські колони не вдалося. Станом на 10 березня Київ, Ірпінь і Макарів під контролем України; за Бучу та аеродром у Гостомелі тривають бої. 2-га армія Сергія Наєва втримала рубіж оборони столиці. На інших ділянках українські армії також утримали свої рубежі; Чернігів, Суми, Харків і Маріуполь залишилися під українським контролем.\n\nОбстріли змусили нові родини виїхати з Ірпеня. В окупованих населених пунктах довкола Чорнобиля перебої з доставкою ліків залишили частину хворих без регулярного лікування. Безробіття у 12,1% ускладнило становище переселенців: у громадах, що їх приймають, бракує вакансій. Сергій Марченко збільшив річне фінансування промисловості на 40 млн доларів, а Юлія Свириденко спрямувала більшу частку промислового виробництва на сталь, машини й озброєння. Ці рішення не дали негайного полегшення на ринку праці.\n\nСША, Велика Британія та Польща цього тижня розпочали постачання озброєння й перекази фінансової допомоги Україні. Ця підтримка поповнює державні резерви, але не означає вступу союзників у війну. Фінські та шведські дипломати почали консультації з членами НАТО щодо можливого вступу; рішень про членство ще немає.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Контратаки сповільнили російський наступ, але місцевих сил вистачило лише на утримання рубежу: для відтиснення російських військ від Бучі бракувало резервів."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Київ утримано, контратака під Бучею не відкинула російські війська",
            "body": "Обмежені українські контратаки сповільнили російський наступ на північний захід від столиці, але резервів для відтиснення російських військ від Бучі забракло. На 10 березня Київ, Ірпінь і Макарів залишалися під контролем України, а за Бучу та аеродром у Гостомелі тривали бої. 2-га армія Сергія Наєва втримала рубіж оборони столиці; на інших ділянках українські армії також утримали свої рубежі, і Чернігів, Суми, Харків та Маріуполь залишилися під українським контролем.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Обстріли змушують родини залишати Ірпінь",
            "body": "Нові родини виїхали з Ірпеня через обстріли, а в громадах, що приймають переселенців, бракує вакансій. В окупованих населених пунктах довкола Чорнобиля перебої з доставкою ліків залишили частину хворих без регулярного лікування.",
            "kind": "disaster",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Уряд збільшив фінансування промисловості",
            "body": "Сергій Марченко збільшив річне фінансування промисловості на 40 млн доларів, а Юлія Свириденко спрямувала більшу частку промислового виробництва на сталь, машини й озброєння. Ці рішення не дали негайного полегшення на ринку праці: безробіття становило 12,1%.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "США, Велика Британія та Польща розпочали постачання Україні",
            "body": "Три країни цього тижня розпочали постачання озброєння й перекази фінансової допомоги Україні. Фінансові перекази поповнюють державні резерви, але жодна з трьох країн не вступила у війну.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Фінляндія та Швеція почали консультації з членами НАТО",
            "body": "Фінські й шведські дипломати з’ясовують позиції країн НАТО щодо можливого вступу. Рішень про членство немає.",
            "kind": "diplomacy",
            "countries": [
              "finland",
              "sweden"
            ]
          },
          {
            "title": "Правлячий табір Південної Кореї зберіг владу",
            "body": "На загальнонаціональних виборах 9 березня переміг правлячий табір. Зміни уряду впродовж тижня не відбулося.",
            "kind": "politics",
            "countries": [
              "south-korea"
            ]
          },
          {
            "title": "Белград з’ясовує, чи готові Анкара й Дамаск до переговорів",
            "body": "Через виснаження війною уряди Туреччини та Сирії окремо й непублічно зважують, чи запитувати про умови миру. Сербські посередники передають сигнали між столицями й пропонують Белград як місце можливої конференції, але зустрічі ще не призначено. Після завершення перемир’я в Ідлібі відновилися локальні сутички, а біля Манбіджа Сирійські демократичні сили дещо розширили контрольовану територію.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria",
              "sdf",
              "hts"
            ]
          },
          {
            "title": "Єменські та саудівські сили разом просунулися в Ель-Джауфі",
            "body": "Єменські урядові й саудівські сили провели спільний наступ там, де сходяться їхні рубежі, і відтіснили хуситів на частині території Ель-Джауфа. Хусити зберегли контроль над Саною.",
            "kind": "war",
            "countries": [
              "yemen",
              "saudi-arabia",
              "houthis"
            ]
          },
          {
            "title": "Урядові сили Ефіопії розширили контроль у Тиграї",
            "body": "За неповними повідомленнями, ефіопські війська за підтримки Еритреї просунулися довкола Мекеле та на півночі Тиграю. Сили Тиграю утримали Вікро й Адіграт, а бої змусили нові родини залишити домівки.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-kyiv-2",
            "to": "russia",
            "mode": "contest",
            "share": 13,
            "towns": []
          },
          {
            "region": "sy-idlib",
            "to": "syria",
            "mode": "contest",
            "share": 46,
            "towns": []
          },
          {
            "region": "sy-aleppo-manbij",
            "to": "sdf",
            "mode": "contest",
            "share": 38,
            "towns": [
              "Manbij",
              "Jarābulus"
            ]
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 85,
            "towns": []
          },
          {
            "region": "et-tigray-mek-ele",
            "to": "ethiopia",
            "mode": "contest",
            "share": 84,
            "towns": [
              "Mek'ele",
              "Alamata",
              "Maych’ew",
              "Dolo",
              "Korem",
              "Mehoni"
            ]
          },
          {
            "region": "et-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 81,
            "towns": [
              "Inda Silasē",
              "Aksum",
              "Adwa",
              "Ābīy Ādī",
              "Idaga Hamus",
              "Indabaguna"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 1.25,
            "refugees": 18.4,
            "cause": "Бойові втрати, обстріли та вимушений виїзд із районів бойових дій."
          },
          {
            "country": "russia",
            "deaths": 0.95,
            "refugees": 0,
            "cause": "Бойові втрати в Україні."
          },
          {
            "country": "yemen",
            "deaths": 0.22,
            "refugees": 0.7,
            "cause": "Бойові втрати та переміщення цивільних через бої."
          },
          {
            "country": "saudi-arabia",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Бойові втрати в Ємені."
          },
          {
            "country": "syria",
            "deaths": 0.07,
            "refugees": 0.8,
            "cause": "Бойові втрати й переміщення цивільних на півночі країни."
          },
          {
            "country": "turkey",
            "deaths": 0.012,
            "refugees": 0,
            "cause": "Бойові втрати в Сирії."
          },
          {
            "country": "ethiopia",
            "deaths": 0.25,
            "refugees": 2.6,
            "cause": "Бойові втрати та вимушене переміщення в Тиграї."
          },
          {
            "country": "eritrea",
            "deaths": 0.015,
            "refugees": 0,
            "cause": "Бойові втрати в Тиграї."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 0.95,
            "wounded": 2.5
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.55,
            "wounded": 1.45
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.08,
            "wounded": 0.22
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.04,
            "wounded": 0.11
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.01,
            "wounded": 0.035
          },
          {
            "war": "syrian-civil-war",
            "country": "syria",
            "killed": 0.01,
            "wounded": 0.025
          },
          {
            "war": "syrian-civil-war",
            "country": "hts",
            "killed": 0.012,
            "wounded": 0.028
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.012,
            "wounded": 0.033
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.07,
            "wounded": 0.19
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.015,
            "wounded": 0.045
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.09,
            "wounded": 0.24
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 9
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 13
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 17
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 6
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 12
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 24
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 32
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 11
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "inflation": 12.1
          },
          {
            "country": "japan",
            "growth": 0.8
          },
          {
            "country": "turkey",
            "inflation": 68
          },
          {
            "country": "libya",
            "growth": -1.4
          },
          {
            "country": "north-korea",
            "growth": -0.8
          }
        ],
        "politics": {
          "unrest": 20,
          "loyalty": {
            "army": 95
          },
          "parties": [
            {
              "party": "Слуга народу",
              "support": 60.2
            },
            {
              "party": "Європейська солідарність",
              "support": 16
            },
            {
              "party": "Батьківщина",
              "support": 10.1
            },
            {
              "party": "Голос",
              "support": 5.7
            },
            {
              "party": "Платформа за життя та мир",
              "support": 3.6
            },
            {
              "party": "За майбутнє",
              "support": 2.3
            },
            {
              "party": "Довіра",
              "support": 1.1
            },
            {
              "party": "Відновлення України",
              "support": 1
            }
          ],
          "removed": [],
          "named": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Andriy Yermak put the military briefing first on the president's agenda.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Kyiv's outer defence held, but the counterattack did not dislodge Russian forces from Bucha.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "More families fled shelling in Irpin, and host communities had few jobs to offer them.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Allied cash transfers added $80 million to reserves, and annual industry funding rose by $40 million.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Heavy industry gained one percentage point in production priorities, with no immediate relief for job seekers.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "The United States, the United Kingdom and Poland began arms deliveries and sent financial aid without entering the war.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.05,
            "kind": "aid",
            "note": "Перший грошовий переказ до державних резервів України."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.02,
            "kind": "aid",
            "note": "Грошова допомога на невідкладні державні видатки."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.01,
            "kind": "aid",
            "note": "Перший польський переказ фінансової допомоги."
          },
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.12,
            "kind": "arms",
            "note": "Початкова партія озброєння, передана в натуральній формі."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.035,
            "kind": "arms",
            "note": "Перша партія британського озброєння, передана в натуральній формі."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.02,
            "kind": "arms",
            "note": "Перша партія польського озброєння, передана в натуральній формі."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "en": {
      "story": {
        "headline": "Counterattack checks Russian advance at Irpin; Bucha remains in Russian hands",
        "narrative": "By 10 March, Ukraine’s counterattack northwest of Kyiv had checked the Russian advance at Irpin but had not dislodged the Russian forces threatening the capital. Ukraine held central Irpin and Makariv, though fighting continued on their outskirts. Russia held Bucha and Hostomel airfield. Kyiv remained in Ukrainian hands and was not encircled.\n\nThe armies assigned to Chernihiv, Sumy, Kharkiv and the Donbas held their lines. In the south, Russia retained Kherson and Melitopol, while Ukraine held Tokmak and Mariupol. Shelling further disrupted deliveries to Mariupol. With roughly 12 percent of Ukrainians living under occupation, families arriving at reception centres in western Ukraine reported running short of medicines and losing access to pension payments.\n\nThe United States, Britain and Poland began deliveries of military aid and provided about $360 million in financial support between them this week. Sweden and Finland sounded out NATO governments about membership; neither joined. In Kyiv, Andrii Yermak gave battlefield reports first place on the president’s agenda. Serhii Marchenko increased annual industry funding by $40 million, and Yulia Svyrydenko shifted another percentage point of industrial output toward heavy industry. The Interior Ministry kept opposition offices under watch, but the government’s parliamentary majority held.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "The counterattack checked the advance at Irpin and kept Makariv in Ukrainian hands, but retaking Bucha and driving back the columns would have required a greater shift in the local balance of forces."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Counterattack checks Russian advance at Irpin; Bucha remains in Russian hands",
            "body": "By 10 March, Ukraine’s counterattack had checked the Russian advance at Irpin, leaving central Irpin and Makariv in Ukrainian hands as fighting continued on their outskirts. Russia retained Bucha and Hostomel airfield, and its forces still threatened the capital. Kyiv remained in Ukrainian hands and was not encircled.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Ukrainian lines hold as supplies run short in Mariupol",
            "body": "Ukraine’s armies held their lines in Chernihiv, Sumy, Kharkiv and the Donbas; in the south, Russia retained Kherson and Melitopol while Ukraine held Tokmak and Mariupol. Shelling further disrupted deliveries to Mariupol. With roughly 12 percent of Ukrainians living under occupation, families reaching reception centres in western Ukraine reported running short of medicines and losing access to pension payments.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "United States, Britain and Poland begin aid deliveries",
            "body": "The United States, Britain and Poland began delivering military aid to Ukraine this week. Together they provided about $360 million in financial support.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Kyiv raises industry funding as battlefield reports take priority",
            "body": "Andrii Yermak put battlefield reports first on President Volodymyr Zelenskyy’s agenda. Serhii Marchenko increased annual industry funding by $40 million, and Yulia Svyrydenko shifted another percentage point of industrial output toward heavy industry. The Interior Ministry kept opposition offices under watch, but the government’s parliamentary majority held.",
            "kind": "politics",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Sweden and Finland sound out NATO governments",
            "body": "Swedish and Finnish envoys asked NATO governments how they would receive a bid for membership. The contacts remained exploratory, and neither country joined the alliance.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland"
            ]
          },
          {
            "title": "Serbia sounds out Ankara and Damascus on peace talks",
            "body": "With both governments weary of the war, Turkish and Syrian officials privately weighed asking for terms, while Serbian envoys sounded them out about a possible conference in Belgrade. No conference convened and no agreement was reached. Separately, the Idlib truce expired on 5 March, and sporadic fighting resumed without a confirmed change in control of any town.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria",
              "hts",
              "syrian-national-army"
            ]
          },
          {
            "title": "South Korea’s governing side retains power",
            "body": "South Korea’s governing side retained power in the 9 March national election. President Moon Jae-in remained in office following the vote.",
            "kind": "politics",
            "countries": [
              "south-korea"
            ]
          },
          {
            "title": "Yemeni and Saudi forces advance together in Al Jawf",
            "body": "Yemeni government and Saudi formations attacked together where their lines met in Al Jawf, taking back some ground from Houthi forces. The Houthis retained their administration in Sana’a, and the fighting brought no political settlement.",
            "kind": "war",
            "countries": [
              "yemen",
              "saudi-arabia",
              "houthis"
            ]
          },
          {
            "title": "Federal forces gain ground in Tigray",
            "body": "Ethiopian federal forces, backed by Eritrea, gained ground in fighting in Tigray. Mekele remained in federal hands, while Tigrayan forces retained Wik’ro and Adigrat.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-kyiv-2",
            "to": "ukraine",
            "mode": "contest",
            "share": 86,
            "towns": [
              "Irpin",
              "Makariv"
            ]
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 86,
            "towns": []
          },
          {
            "region": "et-tigray-mek-ele",
            "to": "ethiopia",
            "mode": "contest",
            "share": 84,
            "towns": [
              "Mek'ele",
              "Alamata",
              "Maych’ew",
              "Dolo",
              "Korem",
              "Mehoni"
            ]
          },
          {
            "region": "et-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 81,
            "towns": [
              "Inda Silasē",
              "Aksum",
              "Adwa",
              "Ābīy Ādī",
              "Idaga Hamus",
              "Indabaguna"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 0.7,
            "refugees": 18,
            "cause": "Civilian deaths and internal displacement from shelling, fighting and siege conditions."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 8,
            "to": "poland",
            "cause": "Families fleeing the invasion crossed into Poland."
          },
          {
            "country": "yemen",
            "deaths": 0.07,
            "refugees": 0.6,
            "cause": "Fighting and shortages displaced civilians in northern Yemen."
          },
          {
            "country": "ethiopia",
            "deaths": 0.09,
            "refugees": 2.4,
            "cause": "Fighting displaced civilians in Tigray."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.6,
            "wounded": 3.5
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.8,
            "wounded": 1.9
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.11,
            "wounded": 0.23
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.04,
            "wounded": 0.1
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "syrian-civil-war",
            "country": "syria",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "syrian-civil-war",
            "country": "hts",
            "killed": 0.01,
            "wounded": 0.02
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.02,
            "wounded": 0.04
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.08,
            "wounded": 0.18
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.11,
            "wounded": 0.24
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 31
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 48
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 15
            },
            {
              "country": "russia",
              "kind": "fighter",
              "lost": 2
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 2
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 13
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 18
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 31
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 16
            },
            {
              "country": "ukraine",
              "kind": "fighter",
              "lost": 2
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 5
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 8
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "inflation": 12.3,
            "industry": 6.74
          },
          {
            "country": "turkey",
            "inflation": 68
          }
        ],
        "politics": {
          "unrest": 19,
          "loyalty": {
            "army": 94
          },
          "parties": [
            {
              "party": "Servant of the People",
              "support": 60.5
            },
            {
              "party": "European Solidarity",
              "support": 16
            },
            {
              "party": "Batkivshchyna",
              "support": 9.8
            },
            {
              "party": "Holos",
              "support": 5.6
            },
            {
              "party": "Platform for Life and Peace",
              "support": 3.6
            },
            {
              "party": "For the Future",
              "support": 2.3
            },
            {
              "party": "Dovira",
              "support": 1.1
            },
            {
              "party": "Restoration of Ukraine",
              "support": 1.1
            }
          ],
          "removed": [],
          "named": [],
          "plots": [
            {
              "title": "Russian agents in the security services",
              "by": "Russia's FSB",
              "kind": "sabotage",
              "strength": 25,
              "known": true,
              "outcome": "active"
            }
          ]
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Andrii Yermak put military briefings first on the president’s agenda. The governing bloc retained its 282-seat majority, and national elections remained suspended under martial law.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Ukraine checked the advance at Irpin and held central Irpin and Makariv, but Russia kept Bucha and Hostomel airfield. Kyiv was not encircled; the northern and eastern lines held, Russia kept Kherson and Melitopol, and Ukraine held Tokmak and Mariupol.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "With nearly 12% of Ukrainians under occupation, western reception centres reported medicine shortages and missed pensions, while occupied districts remitted less tax. Shelling further disrupted deliveries to Mariupol, and the ministry kept opposition offices under watch.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Marchenko found room in the budget for another $40 million a year for industry. Japanese lenders demanded higher rates, while large deficits in Libya and North Korea squeezed funding for public services and state purchases.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Svyrydenko shifted another percentage point of industrial output toward steel, machinery and arms. Shortages put upward pressure on Ukrainian prices, while surging inflation in Turkey eroded wages and savings and made import quotes less reliable.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "The US, Britain and Poland began military aid deliveries and paid about $360 million in financial support; Sweden and Finland approached NATO governments but neither joined. Embassies continued routine work, and about 2,400 people left Ethiopia for the US.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov monitored senior officers and elites; the known FSB sabotage network did not strike. Russia reported the names of about 2,100 Ukrainian prisoners through the Red Cross; Ukraine’s own detention policy remained harsh.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov kept the research split unchanged while considering a larger share for science.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.24,
            "kind": "aid",
            "note": "US share of this week’s financial support, separate from military deliveries."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.08,
            "kind": "aid",
            "note": "British share of this week’s financial support, separate from military deliveries."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.04,
            "kind": "aid",
            "note": "Polish share of this week’s financial support, separate from military deliveries."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    }
  },
  "2:mariupol": {
    "ru": {
      "story": {
        "headline": "Мариуполь удержан, но эвакуация сорвалась после первых рейсов",
        "narrative": "К утру 10 марта Мариуполь остаётся под контролем Украины. 6-я армия удержала рубежи у города, хотя обстрелы продолжались. По распоряжению правительства городские службы начали вывозить мирных жителей: несколько сотен человек добрались до Запорожья. Следующие рейсы отменили после возобновления обстрелов. Согласовать с российской стороной паузу, достаточную для продолжения эвакуации, не удалось. В Мариуполе больницы сообщили о перебоях с водой и нехватке лекарств.\n\nПод Черниговом и Харьковом украинские части удержали свои позиции. Херсон остаётся под российским контролем, Новая Каховка – под украинским. На занятых территориях живёт 13,4% населения страны; местные службы сообщают, что из-за перебоев со связью не могут проверить, кто из одиноких жителей остался без лекарств. Безработица в 12,3% уже сказывается на городах приёма: семьи, выехавшие из районов боёв, обращаются за пособиями, а работы на всех не хватает.\n\nСША, Великобритания и Польша начали поставки вооружений и перечислили Украине за неделю около 360 млн долларов финансовой помощи. Юлия Свириденко разместила на заводах заказ на 71 танк взамен потерянных; на фронт эти машины пока не поступили. Тем временем финские и шведские дипломаты начали выяснять, готовы ли страны НАТО поддержать их вступление; решения о членстве ещё нет.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Мариуполь удержан, несколько сотен жителей вывезены, но для возобновления рейсов нужна согласованная с российской стороной пауза в обстрелах, которую обе стороны будут соблюдать."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Мариуполь удержан, но эвакуация сорвалась после первых рейсов",
            "body": "К утру 10 марта Мариуполь остаётся под контролем Украины: 6-я армия удержала позиции, а городские службы вывезли несколько сотен жителей в Запорожье. После возобновления обстрелов следующие рейсы отменили: согласовать с российской стороной паузу не удалось. Больницы сообщают о перебоях с водой и нехватке лекарств.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Чернигов и Харьков удержаны, Херсон остаётся под российским контролем",
            "body": "Украинские части удержали позиции под Черниговом и Харьковом; под Киевом российские войска заняли ещё несколько участков местности, но столица осталась под контролем Украины. Херсон по-прежнему контролирует Россия, Новую Каховку – Украина.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "В городах приёма растёт число обращений за пособиями",
            "body": "На занятых территориях проживает 13,4% населения Украины, и из-за перебоев со связью местные службы не могут выяснить, кто из одиноких жителей остался без лекарств. Безработица достигла 12,3%: выехавшие из районов боёв семьи обращаются за пособиями, а рабочих мест не хватает.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Партнёры начали поставки, украинские заводы получили заказ",
            "body": "США, Великобритания и Польша начали поставки вооружений и перечислили Украине за неделю около 360 млн долларов финансовой помощи. Юлия Свириденко разместила заказ на 71 танк взамен потерянных; новые машины пока не поступили в войска.",
            "kind": "economy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Финляндия и Швеция выясняют позицию стран НАТО",
            "body": "Финские и шведские дипломаты начали выяснять, готовы ли страны НАТО поддержать их вступление. Решения о членстве пока нет.",
            "kind": "diplomacy",
            "countries": [
              "finland",
              "sweden"
            ]
          },
          {
            "title": "Белград прощупывает почву для переговоров Анкары и Дамаска",
            "body": "На фоне затяжных боёв правительства Турции и Сирии по отдельности обсуждают за закрытыми дверями, стоит ли запрашивать условия мира. Сербские посредники поддерживают связь с обеими столицами и готовы принять переговоры в Белграде, но конференция не назначена.",
            "kind": "diplomacy",
            "countries": [
              "turkey",
              "syria",
              "serbia"
            ]
          },
          {
            "title": "После истечения перемирия в Идлибе вновь слышна стрельба",
            "body": "Срок перемирия истёк 5 марта; затем поступили сообщения о локальных столкновениях между сирийскими правительственными силами и отрядами «Хайят Тахрир аш-Шам». Ни одна сторона не сообщила о переходе крупных населённых пунктов под свой контроль.",
            "kind": "war",
            "countries": [
              "syria",
              "hts",
              "turkey"
            ]
          },
          {
            "title": "Йеменские и саудовские войска продвинулись в Эль-Джауфе",
            "body": "Правительственные войска Йемена и саудовские части совместно атаковали позиции хуситов там, где соприкасались их участки фронта в Эль-Джауфе. Они заняли часть района, но бои за него продолжаются.",
            "kind": "war",
            "countries": [
              "yemen",
              "saudi-arabia",
              "houthis"
            ]
          },
          {
            "title": "Эфиопские войска продвинулись в Тыграйском нагорье",
            "body": "Эфиопские правительственные силы расширили подконтрольную территорию в Тыграйском нагорье. Мэкэле остаётся под контролем властей Тыграя, а доступ гуманитарной помощи в регион по-прежнему ограничен.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          },
          {
            "title": "Правящий лагерь Южной Кореи сохранил власть",
            "body": "По итогам президентских выборов 9 марта правящий лагерь Южной Кореи сохранил власть. Мун Чжэ Ин остаётся президентом до окончания своего срока.",
            "kind": "politics",
            "countries": [
              "south-korea"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-kyiv-2",
            "to": "russia",
            "mode": "contest",
            "share": 27,
            "towns": []
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 53,
            "towns": []
          },
          {
            "region": "et-tigray-ethiopian-highlands-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 83,
            "towns": [
              "Sheraro",
              "May Cadera",
              "Abala",
              "Adebaye"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 1.04,
            "refugees": 14,
            "to": "poland",
            "cause": "Боевые потери, гибель мирных жителей при обстрелах и выезд семей из районов боёв."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 3,
            "to": "moldova",
            "cause": "Выезд мирных жителей из районов боёв."
          },
          {
            "country": "russia",
            "deaths": 1.1,
            "refugees": 0,
            "cause": "Погибшие военнослужащие."
          },
          {
            "country": "yemen",
            "deaths": 0.25,
            "refugees": 1.2,
            "cause": "Боевые потери, гибель мирных жителей и перемещение семей из районов боёв."
          },
          {
            "country": "saudi-arabia",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Погибшие военнослужащие."
          },
          {
            "country": "syria",
            "deaths": 0.13,
            "refugees": 0.7,
            "cause": "Гибель военных и мирных жителей и перемещение населения на севере страны."
          },
          {
            "country": "turkey",
            "deaths": 0.03,
            "refugees": 0,
            "cause": "Погибшие военнослужащие."
          },
          {
            "country": "ethiopia",
            "deaths": 0.32,
            "refugees": 0.9,
            "cause": "Боевые потери, нехватка продовольствия и перемещение мирных жителей в районах боёв."
          },
          {
            "country": "eritrea",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Погибшие военнослужащие."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.1,
            "wounded": 2.7
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.62,
            "wounded": 1.58
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.08,
            "wounded": 0.18
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.03,
            "wounded": 0.09
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.01,
            "wounded": 0.04
          },
          {
            "war": "syrian-civil-war",
            "country": "syria",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "syrian-civil-war",
            "country": "hts",
            "killed": 0.01,
            "wounded": 0.02
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.03,
            "wounded": 0.09
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.04,
            "wounded": 0.1
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.05,
            "wounded": 0.15
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.01,
            "wounded": 0.04
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.07,
            "wounded": 0.19
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 23
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 25
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 18
            },
            {
              "country": "ukraine",
              "kind": "fighter",
              "lost": 2
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 4
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 5
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 31
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 39
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 14
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 3
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 8
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "inflation": 11.1
          },
          {
            "country": "japan",
            "growth": 1.6
          },
          {
            "country": "turkey",
            "inflation": 68
          },
          {
            "country": "libya",
            "growth": -3.2
          },
          {
            "country": "north-korea",
            "growth": -0.8
          }
        ],
        "politics": {
          "unrest": 19,
          "loyalty": {
            "army": 94
          },
          "parties": [
            {
              "party": "Слуга народа",
              "support": 59.8
            },
            {
              "party": "Европейская солидарность",
              "support": 16.1
            },
            {
              "party": "Батькивщина",
              "support": 10.1
            }
          ],
          "removed": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Yermak put the General Staff first on the president’s agenda as Mariupol’s hospitals reported water and medicine shortages.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Mariupol remained under Ukrainian control, as did the positions near Chernihiv and Kharkiv; Kherson remained under Russian control and Nova Kakhovka under Ukrainian control.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "Several hundred Mariupol evacuees reached Zaporizhzhia before renewed shelling halted departures; with unemployment at 12.3%, displaced families are turning to benefits and rents are rising in host cities.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "No pause in shelling was agreed to resume the evacuation; arms shipments from the US, UK and Poland began, and Finland and Sweden sounded out NATO members without a decision on accession.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov continued intelligence work on Russia while communications outages left local services unable to check which isolated residents in occupied areas, home to 13.4% of the population, lacked medicine.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Marchenko left Ukraine’s budget unchanged; lenders sought higher yields in Japan, Turkish wages lost purchasing power, Libya delayed contractor payments, and North Korea deferred civilian purchases.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Svyrydenko placed orders for 71 replacement tanks, none of which had reached the front by March 10.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov kept research allocations unchanged while considering a later shift toward communications.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.24,
            "kind": "aid",
            "note": "Денежная помощь за неделю; вместе с переводами Великобритании и Польши Украина получила около 360 млн долларов."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.08,
            "kind": "aid",
            "note": "Британский денежный перевод за неделю, отдельно от поставок вооружений."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.04,
            "kind": "aid",
            "note": "Польский денежный перевод за неделю, отдельно от поставок вооружений."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "uk": {
      "story": {
        "headline": "Маріуполь утримано, гуманітарний коридор не відкрито",
        "narrative": "Станом на 10 березня Маріуполь залишається під контролем України. 6-та армія втримала свої позиції, але обстріли ускладнили роботу лікарень і підвезення води. Міська влада підготувала автобуси й почала записувати охочих виїхати. Погодженого з російською стороною припинення вогню на час евакуації домогтися не вдалося, тож автобуси не вирушили. На інших напрямках українські війська втримали Київ, Чернігів, Суми, Харків і Генічеськ; аеродром у Гостомелі залишається спірним.\n\nБезробіття на рівні 12,1% ускладнило розміщення переселенців: у містах, що їх приймають, місць у тимчасових притулках бракує, а знайти оплачувану роботу дедалі важче. На окупованих територіях, де живе 11,6% населення України, перебої зі зв’язком і доставкою ліків обмежили допомогу людям із хронічними захворюваннями. Сергій Марченко збільшив річне фінансування промисловості на 40 млн доларів, а Юлія Свириденко спрямувала більшу частку промислових потужностей на сталь, машинобудування й озброєння. Ці рішення не дали негайного полегшення сім’ям, які втратили заробіток.\n\nСША, Велика Британія та Польща розпочали регулярні поставки озброєння й фінансову підтримку України. За тиждень їхня грошова допомога разом становила близько 358 млн доларів. Фінські та шведські дипломати почали з’ясовувати, чи підтримають члени НАТО їхній можливий вступ; рішення про вступ ще немає.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Маріуполь утримано, але гуманітарний коридор не відкрито: для виїзду підготовлених автобусів бракувало погодженого й дотриманого обома сторонами припинення вогню."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Маріуполь утримано, гуманітарний коридор не відкрито",
            "body": "Станом на 10 березня Маріуполь залишається під контролем України: 6-та армія втримала свої позиції, але обстріли ускладнили роботу лікарень і підвезення води. Міська влада підготувала автобуси й почала записувати охочих виїхати. Російська сторона не погодилася на припинення вогню на час евакуації, тож автобуси не вирушили.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Київ, Чернігів, Суми, Харків і Генічеськ залишаються під контролем України",
            "body": "Українські армії втримали свої рубежі, хоча російські війська зайняли ще трохи місцевості за межами міст на Київщині та Чернігівщині. Остаточного контролю над аеродромом у Гостомелі не встановила жодна сторона.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Переселенцям бракує житла й роботи",
            "body": "За безробіття на рівні 12,1% переселенцям дедалі важче знайти роботу, а в містах, які їх приймають, бракує місць у тимчасових притулках. На окупованих територіях, де живе 11,6% населення України, перебої зі зв’язком і постачанням ліків обмежують допомогу людям із хронічними захворюваннями. Сергій Марченко збільшив річне фінансування промисловості на 40 млн доларів, а Юлія Свириденко спрямувала більшу частку промислових потужностей на виробництво сталі, машинобудування й озброєння; родинам, які втратили заробіток, ці рішення негайно не допомогли.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "США, Велика Британія та Польща почали регулярні поставки Україні",
            "body": "Три країни розпочали регулярні поставки озброєння та фінансову підтримку України. За тиждень їхня грошова допомога разом склала близько 358 млн доларів.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Фінляндія та Швеція з’ясовують позиції членів НАТО",
            "body": "Фінські й шведські дипломати почали консультації, щоб з’ясувати, чи підтримають члени НАТО можливий вступ їхніх країн. Рішення про вступ ще немає.",
            "kind": "diplomacy",
            "countries": [
              "finland",
              "sweden"
            ]
          },
          {
            "title": "Сербія пропонує Белград для переговорів Анкари й Дамаска",
            "body": "Через виснаження війною уряди Туреччини й Сирії окремо та непублічно зважують, чи запитувати в іншої сторони про умови миру. Сербські посередники підтримують контакт з обома столицями й запропонували Белград для можливої зустрічі, але переговори там ще не почалися. Біля Манбіджа Сирійські демократичні сили здобули трохи місцевості без зміни контролю над містами.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria",
              "sdf"
            ]
          },
          {
            "title": "Після завершення перемир’я в Ідлібі відновилися сутички",
            "body": "Термін перемир’я сплив 5 березня, і на лінії зіткнення відновилися локальні бої. Місто Ідліб залишається під контролем «Хаят Тахрір аш-Шам», а сирійські урядові сили не здобули жодного великого населеного пункту.",
            "kind": "war",
            "countries": [
              "syria",
              "hts",
              "syrian-national-army"
            ]
          },
          {
            "title": "Єменські та саудівські сили спільно наступають в Ель-Джауфі",
            "body": "Єменські урядові війська й саудівські сили почали спільний наступ на ділянці, де сходяться їхні позиції. Хусити втратили частину контрольованої місцевості в Ель-Джауфі, але зберегли контроль над Саною.",
            "kind": "war",
            "countries": [
              "yemen",
              "saudi-arabia",
              "houthis"
            ]
          },
          {
            "title": "Урядові сили Ефіопії просунулися в Тиграї",
            "body": "Ефіопські війська за підтримки Еритреї відтіснили сили Тиграю на частині фронту поблизу Мекеле й Адіграта. Мекеле залишається під контролем уряду, а Адіграт – під контролем сил Тиграю.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          },
          {
            "title": "Урядовий табір Південної Кореї втримав владу",
            "body": "За підсумками загальнонаціональних виборів 9 березня урядовий табір залишився при владі. Зміни політичного курсу Сеул не оголосив.",
            "kind": "politics",
            "countries": [
              "south-korea"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-kyiv-2",
            "to": "russia",
            "mode": "contest",
            "share": 14,
            "towns": []
          },
          {
            "region": "ua-chernihiv",
            "to": "russia",
            "mode": "contest",
            "share": 15,
            "towns": [
              "Novhorod-Siverskyi"
            ]
          },
          {
            "region": "sy-aleppo-manbij",
            "to": "sdf",
            "mode": "contest",
            "share": 38,
            "towns": [
              "Manbij",
              "Jarābulus"
            ]
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 89,
            "towns": []
          },
          {
            "region": "et-tigray-mek-ele",
            "to": "ethiopia",
            "mode": "contest",
            "share": 86,
            "towns": [
              "Mek'ele",
              "Alamata",
              "Maych’ew",
              "Dolo",
              "Korem",
              "Mehoni"
            ]
          },
          {
            "region": "et-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 83,
            "towns": [
              "Inda Silasē",
              "Aksum",
              "Adwa",
              "Ādīy Ādī",
              "Idaga Hamus",
              "Indabaguna"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 2.2,
            "refugees": 18,
            "cause": "Бойові втрати, обстріли міст і вимушене переміщення в межах України."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 14,
            "to": "poland",
            "cause": "Виїзд цивільних через бойові дії."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 3,
            "to": "romania",
            "cause": "Виїзд цивільних через бойові дії."
          },
          {
            "country": "russia",
            "deaths": 1.3,
            "refugees": 0,
            "cause": "Втрати російських військ у боях в Україні."
          },
          {
            "country": "yemen",
            "deaths": 0.25,
            "refugees": 0.8,
            "cause": "Бойові втрати й переміщення цивільних в Ель-Джауфі."
          },
          {
            "country": "saudi-arabia",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Втрати саудівських військ у Ємені."
          },
          {
            "country": "syria",
            "deaths": 0.09,
            "refugees": 0.9,
            "cause": "Бойові втрати й переміщення цивільних на півночі Сирії."
          },
          {
            "country": "turkey",
            "deaths": 0.02,
            "refugees": 0,
            "cause": "Втрати турецьких військ у Сирії."
          },
          {
            "country": "ethiopia",
            "deaths": 0.38,
            "refugees": 3.4,
            "cause": "Бойові втрати та втеча цивільних із районів боїв у Тиграї."
          },
          {
            "country": "eritrea",
            "deaths": 0.02,
            "refugees": 0,
            "cause": "Втрати еритрейських військ у Тиграї."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.3,
            "wounded": 3.2
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.7,
            "wounded": 1.8
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.07,
            "wounded": 0.16
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.03,
            "wounded": 0.08
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "syrian-civil-war",
            "country": "hts",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "syrian-civil-war",
            "country": "syria",
            "killed": 0.01,
            "wounded": 0.02
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.01,
            "wounded": 0.04
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.06,
            "wounded": 0.16
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.11,
            "wounded": 0.24
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 18
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 23
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 12
            },
            {
              "country": "ukraine",
              "kind": "fighter",
              "lost": 1
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 7
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 31
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 42
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 15
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 2
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 11
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "industry": 6.74
          }
        ],
        "politics": {
          "unrest": 20,
          "loyalty": {
            "army": 95
          },
          "parties": [
            {
              "party": "Слуга народу",
              "support": 59.8
            },
            {
              "party": "Європейська солідарність",
              "support": 16
            },
            {
              "party": "Батьківщина",
              "support": 10.2
            },
            {
              "party": "Голос",
              "support": 5.7
            },
            {
              "party": "Платформа за життя та мир",
              "support": 3.9
            },
            {
              "party": "За майбутнє",
              "support": 2.3
            },
            {
              "party": "Довіра",
              "support": 1.1
            },
            {
              "party": "Відновлення України",
              "support": 1
            }
          ],
          "removed": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Yermak put Zaluzhnyi first on the president’s agenda as communications failures and medicine shortages disrupted chronic care in occupied areas, home to 11.6% of Ukraine’s population.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Ukraine held Mariupol, Kyiv, Chernihiv, Sumy, Kharkiv and Henichesk; Hostomel airfield remained contested, and Mariupol’s evacuation buses stayed put for lack of an agreed ceasefire as shelling disrupted hospital care and water deliveries.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "Monastyrskyi kept opposition offices under surveillance, while towns receiving displaced families reported too few shelter beds and scarce paid work with unemployment at 12.1%.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov monitored senior officers and elites; Russia reports the names of 600 Ukrainian POWs through the Red Cross, while Syria’s 300 Turkish POWs face forced labour and short rations, with no word reaching their families.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Marchenko added $40 million a year to industry without immediate relief for families out of work; Japanese lenders demanded higher rates, and Turkey’s 67.5% inflation eroded wages and savings.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Svyrydenko shifted one percentage point of capacity to heavy industry; Libya’s deficit delayed payments to public suppliers, and North Korea’s deficit narrowed room for civilian purchases.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Kuleba kept embassies on routine work as US, British and Polish support began arriving, Finnish and Swedish diplomats sounded out NATO members without an accession decision, and 2,400 Ethiopians left for the United States amid unrest.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov kept the research allocations unchanged.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [
          {
            "name": "Валерій Залужний",
            "sway": "for"
          }
        ],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.25,
            "kind": "aid",
            "note": "Грошова допомога, отримана за тиждень; разом із британським і польським внесками – близько 358 млн доларів."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.068,
            "kind": "aid",
            "note": "Британська грошова допомога, отримана за тиждень."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.04,
            "kind": "aid",
            "note": "Польська грошова допомога, отримана за тиждень."
          },
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.045,
            "kind": "arms",
            "note": "Оціночна вартість озброєння, отриманого за тиждень; до грошової допомоги не входить."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.018,
            "kind": "arms",
            "note": "Оціночна вартість озброєння, отриманого за тиждень; до грошової допомоги не входить."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.012,
            "kind": "arms",
            "note": "Оціночна вартість озброєння, отриманого за тиждень; до грошової допомоги не входить."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "en": {
      "story": {
        "headline": "Mariupol holds, but no safe corridor opens",
        "narrative": "Mariupol remained under Ukrainian control on 10 March. Ukraine’s 6th Army held its line as Russian shelling disrupted hospital services and left more households without running water. City officials assembled buses and requested a temporary pause in fighting through humanitarian intermediaries. Some residents reached Ukrainian-held territory on their own, but no pause held long enough for the buses to leave. Families who had gathered to board were sent back to shelters.\n\nUkrainian forces held their positions around Chernihiv, Sumy, Kharkiv and Kramatorsk. In the south, Russia held Kherson city and Melitopol, while Ukraine retained Oleshky and Tokmak. An estimated 11.6% of Ukrainians were living under occupation. Reports from Kherson described interruptions to pension payments and medicine deliveries, while reception centres farther west took in more displaced families.\n\nThe United States, Britain and Poland began sending arms and financial aid, with the first week’s cash support adding about $360 million to Ukraine’s reserves. Sweden and Finland sounded out NATO members about joining, but neither entered the alliance. In Kyiv, Yermak put military reports first on the president’s agenda, Marchenko added $40 million a year to industry spending, and Svyrydenko shifted another percentage point of industrial capacity toward heavy industry.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Mariupol held, but the buses could not leave; a safe corridor requires both sides to observe a pause long enough for civilians to pass."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Mariupol holds, but no safe corridor opens",
            "body": "Mariupol remained under Ukrainian control on 10 March, and the 6th Army held its line as Russian shelling disrupted hospital services and cut running water to more homes. City officials assembled buses and sought a pause through humanitarian intermediaries, but no pause lasted long enough for the buses to leave. Some residents reached Ukrainian-held territory independently; families waiting to board were sent back to shelters.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Ukrainian lines hold as occupation disrupts civilian services",
            "body": "Ukrainian forces held their positions around Chernihiv, Sumy, Kharkiv and Kramatorsk; in the south, Russia retained Kherson city and Melitopol, while Ukraine retained Oleshky and Tokmak. An estimated 11.6% of Ukrainians were living under occupation, with reports of interrupted pension payments and medicine deliveries in Kherson as reception centres farther west took in more displaced families.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "First week of allied cash support adds about $360 million",
            "body": "The United States, Britain and Poland began sending arms and financial aid to Ukraine. The first week's cash support added about $360 million to Ukrainian reserves.",
            "kind": "economy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Kyiv gives military reports priority and shifts industrial spending",
            "body": "Andriy Yermak put military reports first on President Zelenskyy's agenda. Serhiy Marchenko added $40 million a year to industry spending, and Yulia Svyrydenko shifted another percentage point of industrial capacity toward heavy industry.",
            "kind": "politics",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Sweden and Finland sound out NATO members",
            "body": "Swedish and Finnish envoys separately sounded out NATO governments about the prospects for membership. Neither country joined the alliance this week.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland"
            ]
          },
          {
            "title": "Serbia quietly sounds out Ankara and Damascus",
            "body": "Turkish and Syrian officials separately weighed asking for peace terms in private as war-weariness mounted. Serbian envoys carried messages and offered Belgrade as a venue, but no conference took place and no agreement was reached. Separately, the scheduled Idlib truce expired on 5 March without a replacement this week.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria"
            ]
          },
          {
            "title": "South Korea's governing camp retains power",
            "body": "South Korea's governing camp retained power in the national election on 9 March. The result left President Moon Jae-in in office for the remainder of his term.",
            "kind": "politics",
            "countries": [
              "south-korea"
            ]
          },
          {
            "title": "Yemeni and Saudi forces gain ground in Al Jawf",
            "body": "Yemeni government and Saudi forces attacked together in Al Jawf, reducing the area held there by Houthi forces. The advance did not dislodge the Houthis from the district entirely, and their administration remained in Sana'a.",
            "kind": "war",
            "countries": [
              "yemen",
              "saudi-arabia",
              "houthis"
            ]
          },
          {
            "title": "Tigrayan forces lose ground near Mek'ele",
            "body": "Ethiopian and Eritrean forces gained ground in the Mek'ele area, but Tigrayan forces still held Wik’ro at the end of the week. Fighting continued without a political settlement.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 86,
            "towns": []
          },
          {
            "region": "et-tigray-mek-ele",
            "to": "ethiopia",
            "mode": "contest",
            "share": 84,
            "towns": [
              "Mek'ele",
              "Alamata",
              "Maych’ew",
              "Dolo",
              "Korem",
              "Mehoni"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 1.8,
            "refugees": 12,
            "cause": "Military losses and civilian deaths and displacement from shelling and siege conditions."
          },
          {
            "country": "russia",
            "deaths": 1.5,
            "refugees": 0,
            "cause": "Military deaths in Ukraine."
          },
          {
            "country": "yemen",
            "deaths": 0.23,
            "refugees": 0.6,
            "cause": "Fighting and civilian displacement in and around Al Jawf."
          },
          {
            "country": "saudi-arabia",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Military deaths in Al Jawf."
          },
          {
            "country": "ethiopia",
            "deaths": 0.23,
            "refugees": 2.4,
            "cause": "Fighting and civilian displacement in the Mek'ele area."
          },
          {
            "country": "eritrea",
            "deaths": 0.02,
            "refugees": 0,
            "cause": "Military deaths in Tigray."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.5,
            "wounded": 3.1
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.8,
            "wounded": 1.8
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.09,
            "wounded": 0.18
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.05,
            "wounded": 0.11
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.06,
            "wounded": 0.14
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.08,
            "wounded": 0.19
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 34
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 46
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 16
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 3
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 11
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 19
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 29
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 14
            },
            {
              "country": "ukraine",
              "kind": "fighter",
              "lost": 2
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 5
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 8
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "revenue": 30.76,
            "industry": 6.74
          },
          {
            "country": "turkey",
            "inflation": 68
          }
        ],
        "politics": {
          "unrest": 19,
          "parties": [
            {
              "party": "Servant of the People",
              "support": 60
            },
            {
              "party": "European Solidarity",
              "support": 16.2
            },
            {
              "party": "Batkivshchyna",
              "support": 10
            },
            {
              "party": "Holos",
              "support": 5.6
            },
            {
              "party": "Platform for Life and Peace",
              "support": 3.7
            },
            {
              "party": "For the Future",
              "support": 2.3
            },
            {
              "party": "Dovira",
              "support": 1.1
            },
            {
              "party": "Restoration of Ukraine",
              "support": 1.1
            }
          ],
          "removed": [],
          "plots": [
            {
              "title": "Russian agents in the security services",
              "by": "Russia's FSB",
              "kind": "sabotage",
              "strength": 25,
              "known": true,
              "outcome": "active"
            }
          ]
        },
        "ministries": [
          {
            "ministry": "military",
            "matter": "Mariupol and the lines around Chernihiv, Sumy, Kharkiv and Kramatorsk held; Russia held Kherson city and Melitopol, while Ukraine retained Oleshky and Tokmak.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "Shelling disrupted Mariupol’s hospitals and water supply; some residents escaped on their own, but no pause held long enough for the buses to leave, and waiting families returned to shelters.",
            "directives": []
          },
          {
            "ministry": "chief",
            "matter": "Yermak put military reports first on Zelenskyy’s agenda; with 11.6% of Ukrainians under occupation, Kherson reported pension and medicine interruptions, and reception centres farther west took in more displaced families.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Occupation interrupted tax collection, and Marchenko’s $40 million annual industry increase widened the deficit; Japan faced costlier refinancing, while Libya and North Korea struggled to cover routine spending.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Svyrydenko shifted one percentage point of industrial capacity toward steel, machinery and arms, leaving less capacity for consumer goods.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Sweden and Finland consulted NATO members without joining; embassy briefs also noted that rising prices were eroding Turkish wages and savings and that 2,400 people had left Ethiopia for the United States.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov kept watch on senior officers and business elites; the known Russian sabotage network remained active.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [
          {
            "name": "Valerii Zaluzhnyi",
            "sway": "for"
          }
        ],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.24,
            "kind": "grant",
            "note": "First cash disbursement to Ukraine’s reserves."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.08,
            "kind": "grant",
            "note": "Emergency cash support paid this week."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.04,
            "kind": "grant",
            "note": "Emergency cash support paid this week."
          },
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.06,
            "kind": "arms",
            "note": "Estimated value of the first weapons deliveries; they did not open a corridor to Mariupol."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.03,
            "kind": "arms",
            "note": "Estimated value of initial weapons deliveries."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.02,
            "kind": "arms",
            "note": "Estimated value of initial weapons deliveries."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    }
  },
  "2:economy": {
    "ru": {
      "story": {
        "headline": "Первые заводские грузы прибыли на запад, выплаты продолжились",
        "narrative": "К 10 марта первые партии оборудования и часть персонала пищевых и швейных предприятий из Харькова и Краматорска прибыли во Львовскую и Тернопольскую области. Юлия Свириденко согласовала с местными властями приём предприятий, но вывезенные цеха ещё не заработали: станки предстоит смонтировать, а для тяжёлого оборудования пока не хватает вагонов и подготовленных площадок. При безработице в 12,3% переезд сохранил часть рабочих мест, но не компенсировал остановку цехов на востоке.\n\nКазначейство продолжило перечислять пенсии и зарплаты бюджетникам там, где работают банки. На частных заводах, остановивших производство, часть работников осталась без зарплаты. Из Херсона поступают сообщения, что жители не могут снять даже уже начисленные деньги: некоторые отделения закрыты, наличных не хватает. По оценке правительства, под российским контролем живут 13,4% населения страны; перебои с выплатами и доставкой лекарств там особенно заметны. Сергей Марченко не менял утверждённый бюджет.\n\nРоссийские атаки не привели к падению новых крупных городов. Украина удержала Киев, Чернигов, Конотоп, Сумы, Харьков, Купянск, Краматорск, Лисичанск, Мариуполь и рубежи на Геническом направлении. Посёлок Гостомель удерживают украинские части, аэродром – российские. Херсон остаётся под контролем России, Новая Каховка, Каховка и Олешки – под контролем Украины. Валерий Залужный докладывал об укреплении позиций и сборе резервов; контратак не начинали. Через Красный Крест переданы имена примерно 1 300 украинских военнопленных, которых удерживает Россия.\n\nСША, Великобритания и Польша начали поставки оружия и перечисление финансовой помощи: за неделю на резервы Украины пришлось около 358 млн долларов. Швеция и Финляндия начали консультации со странами НАТО о возможном вступлении, но решений о приёме нет. Сербия предложила Анкаре и Дамаску посредничество и переговоры в Белграде; соглашения пока нет.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Часть предприятий начала переезд, пенсии и зарплаты бюджетникам перечислялись, но для вывоза тяжёлых цехов нужны вагоны и готовые площадки, а для выплат в занятых районах и на остановленных заводах – доступ к деньгам и средства у работодателей."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Первые заводские грузы прибыли на запад, выплаты продолжились",
            "body": "К 10 марта первые партии оборудования и часть работников пищевых и швейных предприятий из Харькова и Краматорска прибыли во Львовскую и Тернопольскую области. Юлия Свириденко согласовала приём предприятий с местными властями, но вывезенные цеха ещё не заработали: станки предстоит смонтировать, а для тяжёлого оборудования не хватает вагонов и подготовленных площадок. При безработице в 12,3% переезд сохранил часть рабочих мест, но не возместил потери от остановки производства на востоке.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Казначейство перечисляет пенсии и зарплаты, но доступ к деньгам не везде есть",
            "body": "Пенсии и зарплаты бюджетникам продолжали поступать там, где работают банки, но часть работников остановившихся частных заводов осталась без зарплаты. В Херсоне из-за закрытых отделений и нехватки наличных жители не всегда могут снять даже уже начисленные деньги; по оценке правительства, в районах под российским контролем живут 13,4% населения Украины, и там особенно заметны перебои с выплатами и доставкой лекарств. Сергей Марченко не менял утверждённый бюджет.",
            "kind": "economy",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Российские атаки не привели к падению новых крупных городов",
            "body": "Украина удержала Киев, Чернигов, Конотоп, Сумы, Харьков, Купянск, Краматорск, Лисичанск и Мариуполь; рубежи на Геническом направлении также устояли. Посёлок Гостомель остаётся под украинским контролем, аэродром и Херсон – под российским, а Новая Каховка, Каховка и Олешки – под украинским. Валерий Залужный доложил об укреплении позиций и сборе резервов; украинские части контратак не начинали.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Через Красный Крест передан список украинских военнопленных",
            "body": "Через Красный Крест передали имена примерно 1 300 украинских военнослужащих, которых удерживает Россия. Передача списка не означала освобождения пленных или договорённости об обмене.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "США, Великобритания и Польша начали поставки и денежные перечисления",
            "body": "Соединённые Штаты, Великобритания и Польша начали поставлять Украине вооружение и перечислять финансовую помощь. За неделю в украинские резервы поступило около 358 млн долларов.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Финляндия и Швеция начали консультации со странами НАТО",
            "body": "Хельсинки и Стокгольм выясняют, как союзники отнесутся к возможному вступлению обеих стран в НАТО. Решений о приёме нет.",
            "kind": "diplomacy",
            "countries": [
              "finland",
              "sweden"
            ]
          },
          {
            "title": "Белград предложил посредничество Анкаре и Дамаску",
            "body": "На фоне затяжной войны правительства Турции и Сирии непублично взвешивают, стоит ли запрашивать условия мира; сербские посредники связались с обеими столицами и предложили переговоры в Белграде, но встречи и соглашения пока нет. В районе Манбиджа Сирийские демократические силы заняли небольшие участки без смены контроля над городами. Италия, Канада, Испания, Нидерланды и Польша начали оказывать Турции военную и финансовую помощь.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria",
              "sdf",
              "italy",
              "canada",
              "spain",
              "netherlands",
              "poland"
            ]
          },
          {
            "title": "В Идлибе после истечения срока перемирия возобновились столкновения",
            "body": "Срок перемирия истёк 5 марта, после чего в Идлибе возобновились локальные столкновения. Дамаск не вернул ни одного из крупных населённых пунктов, которые удерживает «Хайят Тахрир аш-Шам».",
            "kind": "war",
            "countries": [
              "syria",
              "hts",
              "syrian-national-army"
            ]
          },
          {
            "title": "Йемен и Саудовская Аравия совместно атаковали в Эль-Джауфе",
            "body": "Йеменские правительственные и саудовские части впервые за эту неделю совместно атаковали на участке Эль-Джауфа, где сходятся их позиции, и расширили подконтрольную правительству территорию. В Эфиопии правительственные силы оттеснили силы Тыграя на отдельных участках нагорья, но Мэкэле остался под контролем властей Тыграя.",
            "kind": "war",
            "countries": [
              "yemen",
              "saudi-arabia",
              "houthis",
              "ethiopia",
              "tigray"
            ]
          },
          {
            "title": "Правящий лагерь Южной Кореи сохранил власть",
            "body": "На общенациональных выборах 9 марта правящий лагерь Южной Кореи сохранил власть. Итоги голосования не привели к смене правительства на этой неделе.",
            "kind": "politics",
            "countries": [
              "south-korea"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 52,
            "towns": []
          },
          {
            "region": "sy-aleppo-manbij",
            "to": "sdf",
            "mode": "contest",
            "share": 45,
            "towns": [
              "Manbij",
              "Kabbasin",
              "Jarābulus"
            ]
          },
          {
            "region": "et-tigray-ethiopian-highlands-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 84,
            "towns": [
              "Sheraro",
              "May Cadera",
              "Abala",
              "Adebaye"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.2,
            "wounded": 2.9
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.6,
            "wounded": 1.7
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.05,
            "wounded": 0.14
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.02,
            "wounded": 0.07
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.01,
            "wounded": 0.04
          },
          {
            "war": "syrian-civil-war",
            "country": "hts",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "syrian-civil-war",
            "country": "syria",
            "killed": 0.01,
            "wounded": 0.02
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.03,
            "wounded": 0.08
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.06,
            "wounded": 0.15
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.01,
            "wounded": 0.04
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.05,
            "wounded": 0.12
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 33
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 45
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 14
            },
            {
              "country": "russia",
              "kind": "aircraft",
              "lost": 3
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 21
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 31
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 18
            },
            {
              "country": "ukraine",
              "kind": "aircraft",
              "lost": 2
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 4
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "growth": 2.9
          },
          {
            "country": "japan",
            "growth": 1.5
          },
          {
            "country": "turkey",
            "inflation": 68.1
          },
          {
            "country": "libya",
            "growth": -0.5
          },
          {
            "country": "north-korea",
            "growth": -0.5
          }
        ],
        "politics": {
          "unrest": 20,
          "parties": [
            {
              "party": "Слуга народа",
              "support": 59.9
            },
            {
              "party": "Батькивщина",
              "support": 10.1
            }
          ],
          "removed": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "industry",
            "matter": "The first food and garment equipment and some staff from Kharkiv and Kramatorsk reached Lviv and Ternopil regions, saving some jobs, but the workshops are not yet running and heavy equipment still needs railcars and prepared sites.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "The approved budget stayed unchanged and Treasury pensions and public wages continued where banks worked, but closed branches and cash shortages blocked withdrawals in Kherson and some idled private plants missed payroll.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "Unemployment remained at 12.3%, cash and medicine were harder to obtain for the 13.4% living under occupation, and the ministry continued to monitor opposition offices.",
            "directives": []
          },
          {
            "ministry": "chief",
            "matter": "Yermak put Zaluzhnyi's briefing first, as Sweden and Finland opened NATO consultations without an accession decision and Serbia offered Ankara and Damascus talks in Belgrade without securing an agreement.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "No new major city fell and Ukraine launched no counterattacks, while the Red Cross relayed the names of about 1,300 Ukrainian prisoners held by Russia.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Embassies reported costlier borrowing in Japan, falling purchasing power in Turkey, delayed state payments in Libya and tighter civilian allocations in North Korea.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Intelligence continued to gather information through its networks in Russia.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov kept the research allocations unchanged and is considering shifting funding toward communications.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [
          {
            "name": "Юлия Свириденко",
            "sway": "for"
          }
        ],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.25,
            "kind": "aid",
            "note": "Оценка американской доли в 358 млн долларов, поступивших в резервы за неделю. Поставки оружия начались отдельно; их стоимость в эту сумму не входит."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.075,
            "kind": "aid",
            "note": "Оценка британской доли в денежных поступлениях за неделю, без учёта начавшихся поставок оружия."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.033,
            "kind": "aid",
            "note": "Оценка польской доли в денежных поступлениях за неделю, без учёта начавшихся поставок оружия."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "uk": {
      "story": {
        "headline": "Перші заводські верстати вивезли на захід, пенсії та бюджетні зарплати профінансували",
        "narrative": "До 10 березня з Харкова до Львівської й Тернопільської областей доправили перші партії обладнання харчових і швейних підприємств. Частина працівників виїхала разом із заводами, але на нових майданчиках ще готують цехи: виробництво цього тижня не відновилося, а важке обладнання залишилося на сході. Сергій Марченко збільшив річні видатки на промисловість на 40 млн доларів. Безробіття, що сягнуло 12,1%, швидко не знизиться: працівники зупинених підприємств уже звертаються до центрів зайнятості на заході.\n\nКазначейство профінансувало пенсії й зарплати бюджетників за графіком. Проте в окупованих районах, де живе 11,6% населення України, частина пенсіонерів не отримала готівки через перебої в роботі пошти та банків. Уряд не зміг забезпечити виплату зарплат на всіх приватних підприємствах, які зупинили роботу.\n\nГенштаб доповів, що російські атаки цього тижня не змінили контролю над ключовими містами на фронті. Україна утримує Київ, Чернігів, Суми, Харків, Маріуполь і Генічеськ. Селище Гостомель під українським контролем, а аеродром залишається спірним. Донецьк і Луганськ утримують підконтрольні Росії сили. Росія тримає в полоні близько 600 українських військових; їхні імена передано через Червоний Хрест.\n\nСША, Велика Британія та Польща почали надавати Україні фінансову й військову допомогу. За оголошеними обсягами, на тиждень припадає близько 360 млн доларів фінансової підтримки й озброєння на 830 млн доларів. Шведські й фінські дипломати з’ясовують позиції членів НАТО щодо можливого вступу; рішень про приєднання ще немає.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Перші верстати вивезено, пенсії й бюджетні зарплати профінансовано, але для решти заводів потрібні вагони й готові цехи, для виплат в окупації – доступні банки чи пошта, а для зарплат на зупинених приватних підприємствах – окреме фінансування."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Перші заводські верстати вивезли на захід, пенсії та бюджетні зарплати профінансували",
            "body": "До 10 березня з Харкова до Львівської й Тернопільської областей доправили перші партії обладнання харчових і швейних підприємств; частина працівників виїхала разом із заводами. Важкі верстати залишилися на сході, а на нових майданчиках ще готують цехи, тож виробництво цього тижня не відновилося. Міністр фінансів Сергій Марченко збільшив річні видатки на промисловість на 40 млн доларів; безробіття сягнуло 12,1%, і працівники зупинених підприємств уже звертаються до центрів зайнятості на заході.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Перебої з готівкою затримали частину пенсій в окупації",
            "body": "Казначейство профінансувало пенсії та зарплати бюджетників за графіком, але в окупованих районах, де живе 11,6% населення України, частина пенсіонерів не отримала готівки через перебої в роботі банків і пошти. На зупинених приватних підприємствах уряд не зміг забезпечити виплату всіх зарплат: для цього потрібне окреме фінансування.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Україна втримала ключові міста, аеродром у Гостомелі залишається спірним",
            "body": "Українські армії продовжували обороняти свої рубежі: російські війська просунулися на окремих ділянках під Києвом і Черніговом, але Україна утримала обидва міста, а також Суми, Харків, Маріуполь і Генічеськ. Селище Гостомель залишається під українським контролем, а контроль над аеродромом досі спірний; Донецьк і Луганськ утримують підконтрольні Росії сили. Росія тримає в полоні близько 600 українських військових, чиї імена передали через Червоний Хрест.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "США, Велика Британія й Польща почали надавати допомогу Україні",
            "body": "Три країни почали надавати фінансову й військову допомогу, найбільшу частку якої взяли на себе Сполучені Штати. В оголошених обсягах на тиждень припадає близько 360 млн доларів фінансової підтримки й озброєння на 830 млн доларів.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Швеція та Фінляндія з’ясовують позиції членів НАТО",
            "body": "Шведські й фінські дипломати розпочали консультації з країнами НАТО щодо можливого вступу. Рішень про приєднання цього тижня не ухвалили.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland"
            ]
          },
          {
            "title": "Сербія пропонує Белград для переговорів Туреччини й Сирії",
            "body": "За дипломатичними оцінками, Анкара й Дамаск окремо та непублічно зважують, чи запитувати про умови миру: обидва уряди втомилися від тривалої війни. Сербські посередники підтримують зв’язок з обома столицями й пропонують зустріч у Белграді, але конференцію ще не скликали. Сутички поблизу Манбіджа дали Сирійським демократичним силам невеликий приріст території без зміни контролю над містами, а Туреччина почала отримувати фінансову й військову допомогу від Італії, Канади, Іспанії, Нідерландів і Польщі.",
            "kind": "diplomacy",
            "countries": [
              "turkey",
              "syria",
              "serbia",
              "sdf",
              "italy",
              "canada",
              "spain",
              "netherlands",
              "poland"
            ]
          },
          {
            "title": "Після завершення перемир’я в Ідлібі відновилися сутички",
            "body": "Термін дії перемир’я сплив 5 березня, і на околицях Ідліба знову почалися бої. Урядові сили зайняли невелику ділянку, але місто Ідліб залишилося під контролем «Хаят Тахрір аш-Шам».",
            "kind": "war",
            "countries": [
              "syria",
              "hts",
              "syrian-national-army"
            ]
          },
          {
            "title": "Ємен і Саудівська Аравія провели спільний наступ в Ель-Джауфі",
            "body": "Єменські й саудівські підрозділи одночасно атакували на ділянці, де сходяться їхні рубежі, і відтіснили хуситів із частини зайнятої ними території в Ель-Джауфі. У гірській Сааді єменські урядові сили також трохи просунулися, але бої тривають.",
            "kind": "war",
            "countries": [
              "yemen",
              "saudi-arabia",
              "houthis"
            ]
          },
          {
            "title": "Урядові сили Ефіопії просунулися поблизу Мекеле",
            "body": "Ефіопські сили відтіснили тиграйські підрозділи з частини території поблизу Мекеле. За польовими повідомленнями, контроль над найбільшими населеними пунктами на цій ділянці не змінився.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "tigray"
            ]
          },
          {
            "title": "Після виборів у Південній Кореї уряд зберіг владу",
            "body": "Загальнонаціональні вибори 9 березня в Південній Кореї не призвели до зміни влади. Чинний уряд залишається при владі.",
            "kind": "politics",
            "countries": [
              "south-korea"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-chernihiv",
            "to": "russia",
            "mode": "contest",
            "share": 17,
            "towns": [
              "Novhorod-Siverskyi"
            ]
          },
          {
            "region": "ua-kyiv-2",
            "to": "russia",
            "mode": "contest",
            "share": 15,
            "towns": []
          },
          {
            "region": "sy-aleppo-manbij",
            "to": "sdf",
            "mode": "contest",
            "share": 38,
            "towns": [
              "Manbij",
              "Jarābulus"
            ]
          },
          {
            "region": "sy-idlib",
            "to": "syria",
            "mode": "contest",
            "share": 47,
            "towns": []
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 91,
            "towns": []
          },
          {
            "region": "ye-sa-dah",
            "to": "yemen",
            "mode": "contest",
            "share": 41,
            "towns": []
          },
          {
            "region": "et-tigray-mek-ele",
            "to": "ethiopia",
            "mode": "contest",
            "share": 85,
            "towns": [
              "Mek'ele",
              "Alamata",
              "Maych’ew",
              "Dolo",
              "Korem",
              "Mehoni"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.05,
            "wounded": 2.7
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.56,
            "wounded": 1.46
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.09,
            "wounded": 0.18
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.04,
            "wounded": 0.1
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "syrian-civil-war",
            "country": "syria",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "syrian-civil-war",
            "country": "hts",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.08,
            "wounded": 0.19
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.09,
            "wounded": 0.22
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 16
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 24
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 12
            },
            {
              "country": "ukraine",
              "kind": "fighter",
              "lost": 1
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 2
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 7
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 31
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 43
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 16
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 2
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 10
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "industry": 6.74
          },
          {
            "country": "japan",
            "growth": 1.1
          },
          {
            "country": "turkey",
            "inflation": 68.2
          },
          {
            "country": "libya",
            "growth": 0.4
          },
          {
            "country": "north-korea",
            "growth": -0.6
          }
        ],
        "politics": {
          "unrest": 20,
          "parties": [
            {
              "party": "Слуга народу",
              "support": 59.9
            },
            {
              "party": "Європейська солідарність",
              "support": 16
            },
            {
              "party": "Батьківщина",
              "support": 10.1
            },
            {
              "party": "Голос",
              "support": 5.7
            },
            {
              "party": "Платформа за життя та мир",
              "support": 3.9
            },
            {
              "party": "За майбутнє",
              "support": 2.3
            },
            {
              "party": "Довіра",
              "support": 1.1
            },
            {
              "party": "Відновлення України",
              "support": 1
            }
          ],
          "removed": [],
          "named": [],
          "plots": [
            {
              "title": "Російська агентура в спецслужбах",
              "by": "ФСБ Росії",
              "kind": "sabotage",
              "strength": 25,
              "known": true,
              "outcome": "active"
            }
          ]
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Yermak put the General Staff briefing first on the president's agenda.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Treasury funded pensions and public salaries on time, but bank and postal disruptions blocked some pension payments in occupied areas, home to 11.6% of the population.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "The first food and garment machinery reached Lviv and Ternopil from Kharkiv, but workshops are not ready, heavy equipment remains in the east, and laid-off workers are registering for jobs.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Control of the main front-line cities did not change; Hostomel town remains Ukrainian-held, its airfield contested, and the Red Cross has the names of about 600 Ukrainian soldiers held by Russia.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Embassies continued routine work as Swedish and Finnish diplomats sounded out NATO members without an accession decision.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "Police continued monitoring opposition offices; anger over unpaid private wages and inaccessible pensions rose without a street rally.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov kept watch on senior officers and domestic elites.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [
          {
            "name": "Юлія Свириденко",
            "sway": "for"
          }
        ],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.26,
            "kind": "aid",
            "note": "Фінансова допомога, отримана цього тижня."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.06,
            "kind": "aid",
            "note": "Фінансова допомога, отримана цього тижня."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.04,
            "kind": "aid",
            "note": "Фінансова допомога, отримана цього тижня."
          },
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.55,
            "kind": "arms",
            "note": "Вартість переданого озброєння, не грошовий переказ."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.16,
            "kind": "arms",
            "note": "Вартість переданого озброєння, не грошовий переказ."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.12,
            "kind": "arms",
            "note": "Вартість переданого озброєння, не грошовий переказ."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "en": {
      "story": {
        "headline": "Eastern factories begin moving west; pensions and public wages stay on schedule",
        "narrative": "By 10 March, the first machinery and crews from workshops in Kharkiv and food plants in Kramatorsk had reached Lviv and Ternopil. Yulia Svyrydenko’s ministry secured space for the first arrivals, but most large plants stayed put: their equipment could not be dismantled in a week, and passenger evacuations took priority on the railways. Serhii Marchenko increased annual industry spending by $40 million.\n\nThe Treasury released public wages and pensions on schedule where Ukrainian banks and post offices could operate. Some private employers missed payroll as production stopped. In occupied areas, home to roughly 12% of Ukrainians, missing cash deliveries and closed post offices left some pensioners unable to collect even though their payments were still due. Displaced families queued to transfer their payments to branches in western towns.\n\nZaluzhnyi reported no major change in the lines. Kyiv, Chernihiv, Sumy, Kharkiv and Kramatorsk remained Ukrainian, as did Lysychansk and Mariupol. Supply interruptions worsened in Mariupol. Russia still held Hostomel airfield and the cities of Kherson and Melitopol; Ukraine retained Nova Kakhovka, Kakhovka, Oleshky and Tokmak. The Red Cross channel carried the names of about 2,100 Ukrainian soldiers held by Russia.\n\nThe United States, Britain and Poland began sending arms and financial aid, giving the Treasury more room to keep payments going. Sweden and Finland sounded out NATO members without joining the alliance. Serbia offered Belgrade as a venue for possible Turkish–Syrian talks, but no conference took place.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "The first factories moved equipment west and the Treasury kept public payments on schedule where services worked, but heavier plants need more time and rail capacity, while interrupted wages and pensions need working payment channels."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Eastern factories begin moving west; pensions and public wages stay on schedule",
            "body": "By 10 March, the first machinery and crews from Kharkiv workshops and Kramatorsk food plants had reached Lviv and Ternopil, where Yulia Svyrydenko’s ministry had secured premises for them. Finance Minister Serhii Marchenko raised annual industry spending by $40 million. Most large plants stayed put: their equipment could not be dismantled in a week, and passenger evacuations took priority on the railways.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Payments go out, but some pensioners cannot collect",
            "body": "The Treasury released public wages and pensions on schedule where Ukrainian banks and post offices could operate, while some private employers missed payroll as production stopped. In occupied areas, home to roughly 12% of Ukrainians, missing cash deliveries and closed post offices left some pensioners unable to collect payments still due to them. Displaced families queued to transfer their payments to branches in western towns.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Ukrainian armies hold their lines as shortages deepen in Mariupol",
            "body": "Valerii Zaluzhnyi reported no major change in the lines: Kyiv, Chernihiv, Sumy, Kharkiv, Kramatorsk, Lysychansk and Mariupol remained under Ukrainian control. Russia still held Hostomel airfield and the cities of Kherson and Melitopol, while Ukraine retained Nova Kakhovka, Kakhovka, Oleshky and Tokmak. Supply interruptions worsened in Mariupol, and the Red Cross channel relayed the names of about 2,100 Ukrainian soldiers held by Russia.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "American, British and Polish aid begins arriving",
            "body": "The United States, Britain and Poland began sending arms and financial aid to Ukraine. The financial assistance gave the Treasury more room to keep public payments going, but it could not reopen post offices or restore cash deliveries in occupied towns.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Sweden and Finland sound out NATO members",
            "body": "Swedish and Finnish envoys canvassed NATO capitals about how the alliance would receive a membership bid. Neither country joined, and the consultations produced no new defence commitments.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland"
            ]
          },
          {
            "title": "Serbia offers Belgrade for possible Turkish–Syrian talks",
            "body": "With both governments weary of the war, officials in Ankara and Damascus privately weighed asking for terms. Serbian envoys approached both capitals and offered Belgrade as a venue, but no conference took place. Fighting continued around Manbij, while scattered clashes were reported in Idlib after the ceasefire there expired on 5 March.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria",
              "sdf",
              "hts"
            ]
          },
          {
            "title": "Yemeni and Saudi forces attack together at Al Jawf",
            "body": "Yemeni government and Saudi formations attacked together where their lines met at Al Jawf, reducing the area held there by the Houthis. Fighting also continued in Sa’dah, with no decisive change in control there.",
            "kind": "war",
            "countries": [
              "yemen",
              "saudi-arabia",
              "houthis"
            ]
          },
          {
            "title": "Fighting continues in Tigray without a major town changing hands",
            "body": "Ethiopian and Eritrean forces gained ground outside Tigrayan-held towns, but the defenders retained Wik’ro and Adigrat. Relief workers warned that access remained unreliable for civilians displaced by the fighting.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          },
          {
            "title": "South Korea’s governing party retains the presidency",
            "body": "South Korea’s governing party held the presidency in the 9 March election. Moon Jae-in remained in office pending the scheduled handover.",
            "kind": "politics",
            "countries": [
              "south-korea"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-chernihiv",
            "to": "russia",
            "mode": "contest",
            "share": 13,
            "towns": [
              "Novhorod-Siverskyi"
            ]
          },
          {
            "region": "ua-kherson",
            "to": "russia",
            "mode": "contest",
            "share": 32,
            "towns": [
              "Kherson"
            ]
          },
          {
            "region": "ua-zaporizhzhia-melitopol",
            "to": "russia",
            "mode": "contest",
            "share": 41,
            "towns": [
              "Melitopol"
            ]
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 88,
            "towns": []
          },
          {
            "region": "sy-aleppo-manbij",
            "to": "sdf",
            "mode": "contest",
            "share": 38,
            "towns": [
              "Manbij",
              "Jarābulus"
            ]
          },
          {
            "region": "et-tigray-mek-ele",
            "to": "ethiopia",
            "mode": "contest",
            "share": 83,
            "towns": [
              "Mek'ele",
              "Alamata",
              "Maych’ew",
              "Dolo",
              "Korem",
              "Mehoni"
            ]
          },
          {
            "region": "et-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 79,
            "towns": [
              "Inda Silasē",
              "Aksum",
              "Adwa",
              "Ādīy Ābīy",
              "Idaga Hamus",
              "Indabaguna"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 1.6,
            "refugees": 280,
            "to": "poland",
            "cause": "Military and civilian deaths from the war, and civilians fleeing across the Polish border."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 65,
            "to": "romania",
            "cause": "Civilians fleeing the invasion."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 45,
            "to": "moldova",
            "cause": "Civilians fleeing the invasion."
          },
          {
            "country": "russia",
            "deaths": 1.5,
            "refugees": 0,
            "cause": "Military deaths in Ukraine."
          },
          {
            "country": "yemen",
            "deaths": 0.22,
            "refugees": 0,
            "cause": "Military and civilian deaths in the civil war."
          },
          {
            "country": "saudi-arabia",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Military deaths in Yemen."
          },
          {
            "country": "syria",
            "deaths": 0.09,
            "refugees": 0,
            "cause": "Deaths in the fighting around Idlib and Manbij."
          },
          {
            "country": "turkey",
            "deaths": 0.02,
            "refugees": 0,
            "cause": "Military deaths around Manbij."
          },
          {
            "country": "ethiopia",
            "deaths": 0.35,
            "refugees": 0,
            "cause": "Military and civilian deaths in the Tigray war."
          },
          {
            "country": "eritrea",
            "deaths": 0.03,
            "refugees": 0,
            "cause": "Military deaths in Tigray."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.5,
            "wounded": 3.4
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.7,
            "wounded": 1.8
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.09,
            "wounded": 0.18
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.04,
            "wounded": 0.09
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "syrian-civil-war",
            "country": "syria",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "syrian-civil-war",
            "country": "hts",
            "killed": 0.01,
            "wounded": 0.02
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.09,
            "wounded": 0.21
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.03,
            "wounded": 0.08
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.12,
            "wounded": 0.24
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 43
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 65
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 18
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 3
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 22
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 33
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 14
            },
            {
              "country": "ukraine",
              "kind": "fighter",
              "lost": 2
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 4
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 7
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "inflation": 12.2,
            "unemployment": 10.2
          },
          {
            "country": "japan",
            "growth": 2.1
          },
          {
            "country": "turkey",
            "inflation": 68
          },
          {
            "country": "libya",
            "growth": 2.4
          },
          {
            "country": "north-korea",
            "growth": -0.8
          }
        ],
        "politics": {
          "unrest": 19,
          "loyalty": {
            "police": 89
          },
          "parties": [
            {
              "party": "Servant of the People",
              "support": 60.5
            },
            {
              "party": "European Solidarity",
              "support": 16.1
            },
            {
              "party": "Batkivshchyna",
              "support": 9.8
            },
            {
              "party": "Holos",
              "support": 5.6
            },
            {
              "party": "Platform for Life and Peace",
              "support": 3.5
            },
            {
              "party": "For the Future",
              "support": 2.3
            },
            {
              "party": "Dovira",
              "support": 1.1
            },
            {
              "party": "Restoration of Ukraine",
              "support": 1.1
            }
          ],
          "removed": [],
          "plots": [
            {
              "title": "Russian agents in the security services",
              "by": "Russia's FSB",
              "kind": "sabotage",
              "strength": 25,
              "known": true,
              "outcome": "active"
            }
          ]
        },
        "ministries": [
          {
            "ministry": "industry",
            "matter": "The factory move is under way: the first machinery and crews from Kharkiv workshops and Kramatorsk food plants reached Lviv and Ternopil, but most large plants stayed put because dismantling takes time and civilian evacuations had priority on the railways.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Marchenko added $40 million a year to industry; existing appropriations and incoming aid kept public pay and pensions on time where banks and post offices worked, but private pay slipped, occupied towns lost tax receipts and cash deliveries, and displaced families queued to transfer payments.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "The lines held: Kyiv, Chernihiv, Sumy, Kharkiv, Kramatorsk, Lysychansk and Mariupol stayed Ukrainian, though supplies worsened in Mariupol; Russia held Hostomel airfield, Kherson and Melitopol, while Ukraine retained Nova Kakhovka, Kakhovka, Oleshky and Tokmak.",
            "directives": []
          },
          {
            "ministry": "chief",
            "matter": "Yermak put Zaluzhnyi's briefing first, and the Red Cross channel carried the names of about 2,100 Ukrainian soldiers held by Russia.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Kuleba kept embassies on routine work as Sweden and Finland sounded out NATO without joining, Serbia offered Belgrade for Turkish–Syrian talks that did not take place, and the families of about 300 Turkish troops held in harsh captivity in Syria still had no word.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "Monastyrskyi kept opposition offices under watch, while in occupied districts home to 11.6% of Ukrainians some pensioners could not collect payments still owed to them.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov watched senior officers and influential figures at home; the known Russian sabotage network remained active.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov left research allocations unchanged while preparing a case for a larger share for science.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [
          {
            "name": "Serhii Marchenko",
            "sway": "for"
          }
        ],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.08,
            "kind": "arms",
            "note": "The first American arms deliveries arrived this week without a major change in the lines."
          },
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.025,
            "kind": "grant",
            "note": "An initial cash installment helped the Treasury maintain scheduled payments."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.035,
            "kind": "arms",
            "note": "Britain began delivering arms in kind."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.015,
            "kind": "grant",
            "note": "Britain transferred an initial installment of financial aid."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.015,
            "kind": "arms",
            "note": "Poland began delivering arms in kind."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.005,
            "kind": "grant",
            "note": "Poland made an initial cash transfer to Ukraine."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    }
  },
  "3:talks": {
    "ru": {
      "story": {
        "headline": "Киев продолжил переговоры без уступок; Москва отвергла перемирие",
        "narrative": "К 17 марта украинская делегация продолжила переговоры с Россией и предложила прекратить огонь. Киев не согласился ни на передачу территорий, ни на сокращение вооружённых сил. Москва отвергла перемирие на этих условиях, но переговорный канал не закрыла. Боевые действия продолжаются.\n\nЗа неделю ни один из ключевых городов не сменил хозяина. Украина удерживает Киев, Макаров, юг Ирпеня и посёлок Гостомель; Россия – Бучу, север Ирпеня и Гостомельский аэродром. Чернигов, Конотоп, Сумы, Харьков, Купянск, Краматорск, Лисичанск и Мариуполь остаются под украинским контролем. Россия удерживает Херсон, Украина – Новую Каховку, Каховку и Олешки. Российские власти сообщили о задержании украинского разведчика на своей территории и использовали этот случай для публичных обвинений в адрес Киева.\n\nПод российским контролем находятся районы, где живёт 17,3% населения Украины. Из нескольких занятых общин перестали поступать заявки на лекарства: местные службы сообщают, что из-за перебоев со связью не могут уточнить, кому нужна помощь в первую очередь. На фоне безработицы в 12,4% центры занятости в городах, принимающих переселенцев, отмечают рост очередей даже на временную работу. Сергей Марченко оставил бюджет без изменений; США, Великобритания и Польша перечислили за неделю около 360 млн долларов помощи и продолжили поставки вооружений.\n\nШвеция и Финляндия начали выяснять у стран НАТО, готовы ли те поддержать их вступление; формальных решений пока нет. По дипломатическим сообщениям из Белграда, сербские посредники прощупывают возможность переговоров между Турцией и Сирией: обе стороны, по этим сведениям, взвешивают, стоит ли запрашивать условия мира. Конференция не назначена.",
        "orders": [
          {
            "n": 1,
            "result": "success",
            "note": "Переговоры продолжились без территориальных уступок и обязательств сократить армию; Россия отвергла предложенное перемирие."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Киев продолжил переговоры без уступок; Москва отвергла перемирие",
            "body": "К 17 марта украинская делегация продолжила переговоры с Россией и предложила прекратить огонь, не соглашаясь ни на передачу территорий, ни на сокращение вооружённых сил. Москва отвергла предложение на этих условиях, но не закрыла переговорный канал; боевые действия продолжаются.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Украинские армии удержали позиции, ключевые города не сменили хозяина",
            "body": "Украина удерживает Киев, Макаров, юг Ирпеня и посёлок Гостомель; Россия – Бучу, север Ирпеня и Гостомельский аэродром. Чернигов, Конотоп, Сумы, Харьков, Купянск, Краматорск, Лисичанск и Мариуполь остаются под украинским контролем. Россия удерживает Херсон, а Украина – Новую Каховку, Каховку, Олешки и Геническ.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Москва сообщила о задержании украинского разведчика",
            "body": "Российские власти заявили, что задержали на своей территории человека, которого назвали украинским разведчиком. Москва использовала это сообщение для публичных обвинений в адрес Киева.",
            "kind": "politics",
            "countries": [
              "russia",
              "ukraine"
            ]
          },
          {
            "title": "Перебои со связью затруднили доставку лекарств",
            "body": "Под российским контролем находятся районы, где живёт 17,3% населения Украины. Из нескольких занятых общин перестали поступать заявки на лекарства: местные службы сообщают, что из-за перебоев со связью не могут уточнить, кому помощь нужна в первую очередь.",
            "kind": "other",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Киев сохранил бюджет без изменений",
            "body": "Министр финансов Сергей Марченко оставил бюджет без изменений; США, Великобритания и Польша перечислили Украине за неделю около 360 млн долларов и продолжили поставки вооружений. При безработице в 12,4% центры занятости в городах, принимающих переселенцев, отмечают рост очередей даже на временную работу.",
            "kind": "economy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Швеция и Финляндия выясняют позицию стран НАТО",
            "body": "Шведские и финские дипломаты начали выяснять, готовы ли страны НАТО поддержать их возможное вступление. Ни Стокгольм, ни Хельсинки пока не приняли формального решения о подаче заявки.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland"
            ]
          },
          {
            "title": "Белград прощупывает возможность переговоров между Турцией и Сирией",
            "body": "По дипломатическим сообщениям из Белграда, турецкое и сирийское правительства на фоне усталости от войны по отдельности взвешивают, стоит ли запрашивать условия мира. Сербские посредники поддерживают контакт с обеими сторонами, но конференция не назначена. В районе Манбиджа Сирийские демократические силы немного расширили контролируемую территорию; города не сменили хозяина.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria",
              "sdf"
            ]
          },
          {
            "title": "Правительственные силы Йемена продвинулись в Эль-Джауфе",
            "body": "Йеменские правительственные силы расширили подконтрольную им часть Эль-Джауфа. Хуситы сохранили позиции в части района и по-прежнему удерживают Сану.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "saudi-arabia"
            ]
          },
          {
            "title": "Федеральные силы Эфиопии продвинулись в нагорье Тыграя",
            "body": "Федеральные силы вернули часть территории в нагорье, но не вытеснили оттуда силы Тыграя. Мэкэле и Адиграт остались под контролем региональных властей.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "sy-aleppo-manbij",
            "to": "sdf",
            "mode": "contest",
            "share": 50,
            "towns": [
              "Manbij",
              "Kabbasin",
              "Jarābulus"
            ]
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 64,
            "towns": []
          },
          {
            "region": "et-tigray-ethiopian-highlands-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 92,
            "towns": [
              "Sheraro",
              "May Cadera",
              "Abala",
              "Adebaye"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 1.29,
            "refugees": 8.4,
            "to": "poland",
            "cause": "Боевые потери, гибель мирных жителей и бегство из районов боевых действий."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 2.1,
            "to": "romania",
            "cause": "Бегство мирных жителей из районов боевых действий."
          },
          {
            "country": "russia",
            "deaths": 0.96,
            "refugees": 0,
            "cause": "Гибель военнослужащих в боях в Украине."
          },
          {
            "country": "yemen",
            "deaths": 0.34,
            "refugees": 0.5,
            "cause": "Бои и нехватка продовольствия в осаждённых районах."
          },
          {
            "country": "syria",
            "deaths": 0.12,
            "refugees": 0.4,
            "cause": "Боевые потери и перемещение семей из района боёв."
          },
          {
            "country": "ethiopia",
            "deaths": 0.39,
            "refugees": 0.7,
            "cause": "Боевые потери и гибель мирных жителей на фоне нехватки продовольствия в Тыграе."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 0.96,
            "wounded": 2.4
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.55,
            "wounded": 1.38
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.07,
            "wounded": 0.16
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.03,
            "wounded": 0.08
          },
          {
            "war": "yemeni-civil-war",
            "country": "stc",
            "killed": 0,
            "wounded": 0.01
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.01,
            "wounded": 0.02
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.03,
            "wounded": 0.08
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.04,
            "wounded": 0.11
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.06,
            "wounded": 0.14
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "ukraine",
              "kind": "rifles",
              "lost": 12
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 12
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 11
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 18
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 2
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 5
            },
            {
              "country": "russia",
              "kind": "rifles",
              "lost": 19
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 17
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 27
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 39
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 2
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 9
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "unemployment": 12.5
          },
          {
            "country": "turkey",
            "inflation": 65.4
          }
        ],
        "politics": {
          "unrest": 20,
          "parties": [
            {
              "party": "Слуга народа",
              "support": 59.7
            },
            {
              "party": "Европейская солидарность",
              "support": 16.2
            },
            {
              "party": "Батькивщина",
              "support": 10.1
            }
          ],
          "removed": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Yermak put the general staff briefing first on the president's agenda.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Kyiv offered a ceasefire without ceding territory or cutting its armed forces; Moscow refused but kept talks open, Sweden and Finland sounded out NATO members without deciding to apply, and Serbian contacts explored Turkish–Syrian talks without setting a date.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "With 12.4% unemployment at the start of the week, job centres in cities receiving displaced people saw longer queues even for temporary work, while the ministry kept opposition offices under watch.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "No key city changed hands, allied arms deliveries continued, and the Red Cross continued to receive the names of Ukrainian prisoners held by Russia.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "An intelligence operation failed when Russia detained a Ukrainian agent on its territory and used the arrest to make public accusations against Kyiv.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Marchenko kept the budget unchanged; lenders sought higher rates from Japan, while cash shortfalls delayed supplier payments in Syria, maintenance in Libya and civilian procurement in North Korea.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Factories kept to their shift and delivery schedules, but broken communications in several occupied communities cut off medicine requests and left local services unable to identify the most urgent cases.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov kept research allocations unchanged and intends to give communications a larger share later.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.24,
            "kind": "aid",
            "note": "Денежная помощь за неделю; поставки вооружений продолжились отдельно и в эту сумму не включены."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.08,
            "kind": "aid",
            "note": "Денежная помощь за неделю, без учёта поставок вооружений."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.04,
            "kind": "aid",
            "note": "Денежная помощь за неделю, без учёта поставок вооружений."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "uk": {
      "story": {
        "headline": "Україна продовжила переговори без поступок, Росія відмовилася від перемир’я",
        "narrative": "До 17 березня українська делегація передала Москві письмову позицію: Україна не визнає російського суверенітету над окупованими територіями й не погодиться на скорочення своїх Збройних сил. Російська сторона не зняла вимоги про обмеження української армії та відхилила пропозицію про перемир’я. Делегації залишили канал зв’язку відкритим, але жодної угоди не уклали.\n\nРосійські атаки не змінили контролю над ключовими містами: Київ, Чернігів, Суми, Харків і Маріуполь утримує Україна. За Бучу й аеродром у Гостомелі тривають бої; Тростянець і Новгород-Сіверський залишаються під російським контролем. На окупованих територіях живе 15,4% населення України. У громадах довкола Чорнобиля через перебої з постачанням амбулаторії відкладають планові прийоми й бережуть запаси ліків для невідкладних випадків.\n\nБезробіття сягнуло 12,2%: у громадах, які приймають переселенців, на ті самі вакансії претендує дедалі більше людей. Сергій Марченко додав 40 млн доларів до річного фінансування промисловості, а Юлія Свириденко замовила заводам 30 танків на заміну втраченим. Це завантажить окремі підприємства, але цього тижня не компенсувало втрати робочих місць.\n\nСША, Велика Британія та Польща продовжили постачання озброєння й переказали Україні близько 360 млн доларів фінансової допомоги за тиждень. Фінські та шведські дипломати з’ясовували в столицях країн НАТО, чи підтримає Альянс їхній можливий вступ; рішення про вступ ще немає.",
        "orders": [
          {
            "n": 1,
            "result": "success",
            "note": "Україна продовжила переговори без територіальних чи військових поступок; перемир’я не набуло чинності, бо Росія його відхилила."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Україна продовжила переговори без поступок, Росія відмовилася від перемир’я",
            "body": "До 17 березня українська делегація письмово підтвердила, що не визнає російського суверенітету над окупованими територіями й не погодиться на скорочення Збройних сил України. Москва не зняла вимоги обмежити українську армію та відхилила пропозицію про перемир’я. Делегації залишили канал зв’язку відкритим, але угоди не уклали.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Україна втримала Київ, Чернігів, Суми, Харків і Маріуполь",
            "body": "Усі сім українських армій утримали свої рубежі: російські атаки дали лише незначні місцеві просування й не змінили контролю над ключовими містами. За Бучу й аеродром у Гостомелі тривають бої; Тростянець і Новгород-Сіверський залишаються під російським контролем.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Амбулаторії довкола Чорнобиля відкладають планові прийоми",
            "body": "На окупованих територіях живе 15,4% населення України. Через перебої з постачанням амбулаторії в громадах довкола Чорнобиля відкладають планові прийоми й бережуть ліки для невідкладних випадків.",
            "kind": "other",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Безробіття в Україні сягнуло 12,2%",
            "body": "У громадах, які приймають переселенців, дедалі більше людей претендують на ті самі вакансії. Сергій Марченко збільшив річне фінансування промисловості на 40 млн доларів, а Юлія Свириденко замовила заводам 30 танків на заміну втраченим. Замовлення забезпечить роботою окремі підприємства, але цього тижня не компенсувало втрати робочих місць.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Україна отримала близько 360 млн доларів фінансової допомоги за тиждень",
            "body": "США, Велика Британія та Польща продовжили постачати Україні озброєння. Окремо три країни переказали близько 360 млн доларів фінансової допомоги, найбільшу частку надали США.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Фінляндія і Швеція з’ясовують, чи підтримає НАТО їхній вступ",
            "body": "Фінські й шведські дипломати обговорили зі столицями країн НАТО, чи готові ті підтримати їхній можливий вступ. Рішення про вступ ще немає.",
            "kind": "diplomacy",
            "countries": [
              "finland",
              "sweden"
            ]
          },
          {
            "title": "Сербія запропонувала Белград для турецько-сирійських переговорів",
            "body": "На тлі затяжної війни Анкара й Дамаск окремо і непублічно зважують, чи запитувати про умови миру. Сербські посередники підтримують зв’язок з обома столицями й запропонували Белград як місце для можливої зустрічі. Згоди на перемир’я немає, а в районі Манбіджа Сирійські демократичні сили здобули трохи території без зміни контролю над містами.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria",
              "sdf"
            ]
          },
          {
            "title": "Урядові сили Ємену просунулися в Ель-Джауфі",
            "body": "Єменські урядові війська повернули частину території в Ель-Джауфі, тоді як у гірських районах Саади просування було повільнішим. Хусити зберегли контроль над Саною, і бої на півночі тривають.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "saudi-arabia"
            ]
          },
          {
            "title": "Урядові війська Ефіопії просунулися в Тиграї",
            "body": "Ефіопські війська за підтримки Еритреї повернули частину території в районах Мекеле й Адіграта. Адіграт і Вікро залишилися під контролем тиграйських сил, а Мекеле утримав уряд.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-kyiv-2",
            "to": "russia",
            "mode": "contest",
            "share": 15,
            "towns": []
          },
          {
            "region": "ua-chernihiv",
            "to": "russia",
            "mode": "contest",
            "share": 18,
            "towns": [
              "Novhorod-Siverskyi"
            ]
          },
          {
            "region": "ua-sumy",
            "to": "russia",
            "mode": "contest",
            "share": 19,
            "towns": [
              "Trostyanets"
            ]
          },
          {
            "region": "sy-aleppo-manbij",
            "to": "sdf",
            "mode": "contest",
            "share": 40,
            "towns": [
              "Manbij",
              "Jarābulus"
            ]
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 96,
            "towns": []
          },
          {
            "region": "ye-sa-dah",
            "to": "yemen",
            "mode": "contest",
            "share": 59,
            "towns": []
          },
          {
            "region": "et-tigray-mek-ele",
            "to": "ethiopia",
            "mode": "contest",
            "share": 92,
            "towns": [
              "Mek'ele",
              "Alamata",
              "Maych’ew",
              "Dolo",
              "Korem",
              "Mehoni"
            ]
          },
          {
            "region": "et-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 91,
            "towns": [
              "Inda Silasē",
              "Aksum",
              "Adwa",
              "Ādī Grat",
              "Idaga Hamus",
              "Indabaguna"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 1.2,
            "refugees": 8,
            "to": "poland",
            "cause": "Бойові втрати, загибель цивільних і втеча від війни."
          },
          {
            "country": "russia",
            "deaths": 1.05,
            "refugees": 0,
            "cause": "Бойові втрати."
          },
          {
            "country": "yemen",
            "deaths": 0.19,
            "refugees": 0,
            "cause": "Бойові втрати та загибель цивільних."
          },
          {
            "country": "syria",
            "deaths": 0.09,
            "refugees": 0,
            "cause": "Бойові втрати та загибель цивільних."
          },
          {
            "country": "turkey",
            "deaths": 0.02,
            "refugees": 0,
            "cause": "Бойові втрати."
          },
          {
            "country": "ethiopia",
            "deaths": 0.31,
            "refugees": 0,
            "cause": "Бойові втрати та загибель цивільних у Тиграї."
          },
          {
            "country": "eritrea",
            "deaths": 0.02,
            "refugees": 0,
            "cause": "Бойові втрати."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.05,
            "wounded": 2.7
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.55,
            "wounded": 1.55
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.08,
            "wounded": 0.22
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.04,
            "wounded": 0.11
          },
          {
            "war": "yemeni-civil-war",
            "country": "stc",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0,
            "wounded": 0.01
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.03,
            "wounded": 0.08
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.06,
            "wounded": 0.19
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.09,
            "wounded": 0.24
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 12
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 17
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 8
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 2
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 6
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 22
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 30
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 11
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 1
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 8
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "unemployment": 12.2
          },
          {
            "country": "turkey",
            "inflation": 65.4
          }
        ],
        "politics": {
          "unrest": 21,
          "parties": [
            {
              "party": "Слуга народу",
              "support": 60.1
            },
            {
              "party": "Батьківщина",
              "support": 10.2
            }
          ],
          "removed": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "foreign",
            "matter": "Ukraine ruled out recognizing Russian sovereignty over occupied territory or reducing its armed forces; Moscow rejected the ceasefire, but talks remain open, while Finland and Sweden sounded out NATO capitals without deciding to apply.",
            "directives": []
          },
          {
            "ministry": "chief",
            "matter": "Yermak put the General Staff first on the president’s agenda as fighting continued in Bucha and at Hostomel airfield, with Trostianets and Novhorod-Siverskyi still under Russian control.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Ukraine held Kyiv, Chernihiv, Sumy, Kharkiv and Mariupol during the week, while Russia still held 2,500 Ukrainian soldiers whose names had been reported through the Red Cross.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "With 15.4% of the population under occupation, clinics around Chornobyl deferred routine visits to save medicine for emergencies, while displaced people faced growing competition for jobs.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Marchenko added $40 million a year to industry funding and Svyrydenko ordered 30 replacement tanks, but the extra factory work did not offset job losses this week.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Japan faced higher borrowing costs, and persistent deficits in Syria, Libya and North Korea squeezed cash for routine public spending.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov kept watch on senior officers and elites at home, while reports from Turkey showed wages and savings losing purchasing power and 1,600 draft evaders fleeing to Iran.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [
          {
            "name": "Дмитро Кулеба",
            "sway": "for"
          }
        ],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.24,
            "kind": "aid",
            "note": "Фінансову допомогу переказано цього тижня окремо від постачання озброєння."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.08,
            "kind": "aid",
            "note": "Фінансова допомога, перерахована Україні до 17 березня."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.04,
            "kind": "aid",
            "note": "Польська частка фінансової допомоги, отриманої Україною цього тижня."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "en": {
      "story": {
        "headline": "Ukraine keeps talks open without concessions; Russia refuses a ceasefire",
        "narrative": "By 17 March, Ukrainian and Russian delegations had held another round of talks by video. Kyiv sought safe passage for civilians and made clear it would neither cede territory nor accept limits on its armed forces. Moscow kept its delegation at the table but refused a ceasefire. The talks produced no general agreement on evacuations, and families in Mariupol still faced uncertainty over when they could leave.\n\nRussian attacks did not take a major town this week. Ukraine held Kyiv, central Irpin and Makariv; Russia held Bucha and Hostomel airfield. Ukrainian armies held their lines around Chernihiv, Konotop, Sumy, Kharkiv, Kupiansk and across the Donbas, including Mariupol. In the south, Ukraine held Tokmak, Nova Kakhovka and Kakhovka, while Russia retained Kherson and Melitopol. About 15 percent of Ukrainians lived under occupation. Displaced families reaching reception centres reported interrupted pension payments and difficulty getting prescription medicines.\n\nWashington, London and Warsaw continued arms deliveries and provided about $360 million in financial support between them this week. In Kyiv, Andrii Yermak put the general staff’s reports first on the president’s agenda. Serhii Marchenko increased annual industry funding by $40 million, while Yulia Svyrydenko shifted one percentage point of industrial capacity toward heavy industry. The Interior Ministry kept opposition offices under watch, and military intelligence monitored senior officers and business figures. About 3,600 Ukrainian soldiers remained in Russian captivity, with names reported through the Red Cross.",
        "orders": [
          {
            "n": 1,
            "result": "success",
            "note": "Kyiv kept negotiations going without ceding territory or accepting limits on its armed forces; Russia refused a ceasefire."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Ukraine keeps talks open without concessions; Russia refuses a ceasefire",
            "body": "Ukrainian and Russian delegations met again by video, with Kyiv seeking safe passage for civilians while ruling out territorial concessions and limits on its armed forces. Moscow kept talking but refused a ceasefire, and no general evacuation agreement was reached.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Ukrainian lines hold under Russian attack",
            "body": "Russia took no major town: Ukraine held Kyiv, central Irpin and Makariv, while Russia retained Bucha and Hostomel airfield. Ukrainian armies held their lines at Chernihiv, Konotop, Sumy, Kharkiv, Kupiansk, Kramatorsk, Lysychansk, Donetsk and Mariupol despite Russia's advantage in armour, artillery and aircraft. In the south, Ukraine held Henichesk, Tokmak, Nova Kakhovka and Kakhovka, while Russia retained Kherson and Melitopol.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Mariupol families still waiting for safe passage",
            "body": "Families in Mariupol still had no assurance of when they could leave, and displaced people reaching reception centres reported missed pension payments and trouble getting prescription medicines. About 15 percent of Ukrainians lived under occupation, and the names of roughly 3,600 Ukrainian soldiers still in Russian captivity were reported through the Red Cross.",
            "kind": "other",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "United States, Britain and Poland sustain aid to Ukraine",
            "body": "Washington, London and Warsaw continued arms deliveries and provided about $360 million in financial support between them this week. The aid reached Kyiv without a commitment by any of the three governments to enter the war.",
            "kind": "diplomacy",
            "countries": [
              "usa",
              "uk",
              "poland",
              "ukraine"
            ]
          },
          {
            "title": "Kyiv raises industry funding as wartime scrutiny continues",
            "body": "Andrii Yermak put the general staff's reports first on the president's agenda, while Serhii Marchenko raised annual industry funding by $40 million and Yulia Svyrydenko shifted one percentage point of industrial capacity toward heavy industry. Recovering occupied territory remained Kyiv's first priority, while the Interior Ministry kept opposition offices under watch and military intelligence monitored senior officers and business figures.",
            "kind": "politics",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Finland and Sweden sound out NATO members",
            "body": "Finnish and Swedish envoys asked allied capitals how they would respond if either country sought NATO membership. Neither government submitted an application or announced a decision to join.",
            "kind": "diplomacy",
            "countries": [
              "finland",
              "sweden"
            ]
          },
          {
            "title": "Serbia explores a venue for Turkish–Syrian peace talks",
            "body": "With the line near Manbij little changed, Ankara and Damascus privately weighed whether to ask for terms after years of fighting. Serbian envoys shuttled between the two governments and offered Belgrade as a possible venue, but neither agreed to a conference or ceasefire.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria",
              "sdf"
            ]
          },
          {
            "title": "Yemeni government forces gain ground in Al Jawf and Sa'dah",
            "body": "Government forces backed by Saudi Arabia reduced Houthi-held ground in Al Jawf and Sa'dah without taking a major town. The Houthis retained Sana'a, and civilians in the contested districts continued to flee.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "saudi-arabia"
            ]
          },
          {
            "title": "Ethiopian forces advance outside Mek'ele and Adigrat",
            "body": "Ethiopian forces, backed by Eritrea, gained ground in the countryside around Mek'ele and Adigrat. Tigrayan forces retained Adigrat and Wik’ro, and families continued to leave villages affected by the fighting.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ye-al-jawf",
            "to": "houthis",
            "mode": "contest",
            "share": 6,
            "towns": []
          },
          {
            "region": "ye-sa-dah",
            "to": "houthis",
            "mode": "contest",
            "share": 37,
            "towns": []
          },
          {
            "region": "et-tigray-mek-ele",
            "to": "tigray",
            "mode": "contest",
            "share": 9,
            "towns": [
              "Wik’ro"
            ]
          },
          {
            "region": "et-tigray",
            "to": "tigray",
            "mode": "contest",
            "share": 12,
            "towns": [
              "Ādīgrat",
              "Intich’o"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 1.25,
            "refugees": 4.8,
            "to": "poland",
            "cause": "Military losses, shelling, siege conditions and flight from combat areas."
          },
          {
            "country": "russia",
            "deaths": 1.1,
            "refugees": 0,
            "cause": "Military deaths in Ukraine."
          },
          {
            "country": "yemen",
            "deaths": 0.21,
            "refugees": 0,
            "cause": "Fighting and civilian deaths in contested districts."
          },
          {
            "country": "saudi-arabia",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Military deaths in Yemen."
          },
          {
            "country": "turkey",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Military deaths in northern Syria."
          },
          {
            "country": "syria",
            "deaths": 0.05,
            "refugees": 0,
            "cause": "Military and civilian deaths in northern Syria."
          },
          {
            "country": "ethiopia",
            "deaths": 0.38,
            "refugees": 0,
            "cause": "Military and civilian deaths in Tigray."
          },
          {
            "country": "eritrea",
            "deaths": 0.02,
            "refugees": 0,
            "cause": "Military deaths in Tigray."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.1,
            "wounded": 2.4
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.55,
            "wounded": 1.25
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.09,
            "wounded": 0.19
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.04,
            "wounded": 0.1
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.01,
            "wounded": 0.02
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.02,
            "wounded": 0.04
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.09,
            "wounded": 0.21
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.15,
            "wounded": 0.34
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 31
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 37
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 19
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 3
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 9
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 12
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 20
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 13
            },
            {
              "country": "ukraine",
              "kind": "fighter",
              "lost": 2
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 4
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 7
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "unemployment": 10.4,
            "revenue": 30.46
          },
          {
            "country": "turkey",
            "inflation": 65.5
          }
        ],
        "politics": {
          "unrest": 20,
          "parties": [
            {
              "party": "Servant of the People",
              "support": 60.6
            },
            {
              "party": "European Solidarity",
              "support": 16
            },
            {
              "party": "Batkivshchyna",
              "support": 9.8
            },
            {
              "party": "Holos",
              "support": 5.6
            },
            {
              "party": "Platform for Life and Peace",
              "support": 3.5
            },
            {
              "party": "For the Future",
              "support": 2.3
            },
            {
              "party": "Dovira",
              "support": 1.1
            },
            {
              "party": "Restoration of Ukraine",
              "support": 1.1
            }
          ],
          "removed": [],
          "plots": [
            {
              "title": "Russian agents in the security services",
              "by": "Russia's FSB",
              "kind": "sabotage",
              "strength": 25,
              "known": true,
              "outcome": "active"
            }
          ]
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Andrii Yermak put the general staff first on the president’s agenda; Kyiv kept the video talks open without conceding land or accepting limits on its armed forces, but Moscow refused a ceasefire and no general evacuation agreement followed.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "No major town changed hands, allied arms deliveries continued, and about 3,600 Ukrainian soldiers remained in Russian captivity, with their names reported through the Red Cross.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "With 15.2% of Ukrainians under occupation, reception centres reported missed pension payments and trouble filling prescriptions, while Denys Monastyrskyi kept opposition offices under surveillance.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Kyrylo Budanov monitored senior officers and business figures, and the known Russian sabotage network remained active without a reported strike.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Serhii Marchenko added $40 million to annual industry funding, while delayed tax remittances from occupied districts weakened receipts and $360 million in allied grants eased the immediate cash pressure.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Yulia Svyrydenko shifted one percentage point of industrial capacity toward heavy industry, with no immediate gain in output.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Mykhailo Fedorov moved one percentage point of the research budget to science.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Embassy reporting flagged dearer borrowing in Japan, delayed public payments in Syria and Libya, tighter civilian allocations in North Korea, and mounting wage pressure in Turkey, where inflation continued to erode pay and savings.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [
          {
            "name": "Dmytro Kuleba",
            "sway": "for"
          },
          {
            "name": "Valerii Zaluzhnyi",
            "sway": "for"
          }
        ],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.24,
            "kind": "grant",
            "note": "Financial support paid this week."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.08,
            "kind": "grant",
            "note": "Financial support paid this week."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.04,
            "kind": "grant",
            "note": "Financial support paid this week."
          },
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.075,
            "kind": "arms",
            "note": "Estimated value of weapons delivered in kind this week, separate from the cash grant."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.025,
            "kind": "arms",
            "note": "Estimated value of weapons delivered in kind this week, separate from the cash grant."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.01,
            "kind": "arms",
            "note": "Estimated value of weapons delivered in kind this week, separate from the cash grant."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    }
  },
  "3:supply": {
    "ru": {
      "story": {
        "headline": "Киев удержан, удары по российскому снабжению дали временный эффект",
        "narrative": "К 17 марта Генштаб доложил, что удары по российскому тылу задержали доставку грузов на нескольких участках фронта. Перебои продолжались недолго: российские войска возобновили подвоз и не прекратили атак. Ни один город за неделю не перешёл из рук в руки. Киев, Чернигов, Конотоп, Сумы, Харьков и Купянск остаются под контролем Украины. Украинские войска удержали Краматорск, Лисичанск и осаждённый Мариуполь. Россия удерживает Херсон, а Украина – Новую Каховку, Каховку и Олешки.\n\nВ занятых районах, на которые приходится 17,3% населения страны, некоторые поликлиники отложили плановые приёмы из-за нехватки лекарств. При безработице в 12,4% в городах, принимающих переселенцев, выросли очереди в центрах занятости: временных вакансий не хватало даже там, где продолжали работать предприятия. Сергей Марченко оставил бюджет без изменений. Тем временем российская сторона предала огласке задержание украинского агента. Андрей Ермак поставил доклад Генштаба первым в повестке президента; Денис Монастырский продолжил наблюдение за оппозиционными партиями.\n\nСША, Великобритания и Польша продолжили поставки вооружений и финансовую помощь Киеву. Шведские и финские дипломаты начали выяснять позицию стран НАТО по вопросу о возможном вступлении; решения о приёме нет. По дипломатическим сведениям, Белград предложил посредничество между Анкарой и Дамаском: обе стороны взвешивают возможность переговоров, но конференция не созвана. По данным Красного Креста, в российском плену остаются около 3 600 украинских военнослужащих.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Удары по российским складам и снабжению ненадолго задержали подвоз, но, чтобы ослабить давление на фронте, перебои должны были продлиться дольше."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Киев удержан, удары по российскому снабжению дали временный эффект",
            "body": "К 17 марта Генштаб Украины доложил, что удары по российскому тылу ненадолго задержали подвоз грузов на нескольких участках фронта. Российские войска восстановили снабжение и продолжили атаки, а украинские армии удержали свои рубежи: за неделю ни один город не перешёл из рук в руки.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Мариуполь остаётся в осаде, Херсон удерживает Россия",
            "body": "Киев, Чернигов, Конотоп, Сумы, Харьков и Купянск остались под контролем Украины; украинские войска также удержали Краматорск, Лисичанск и осаждённый Мариуполь. Херсон остался под российским контролем, а Новая Каховка, Каховка и Олешки – под украинским. По данным Красного Креста, в российском плену остаются около 3 600 украинских военнослужащих.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Поликлиники откладывают приём, центры занятости не справляются с наплывом",
            "body": "В занятых районах, на которые приходится 17,3% населения Украины, некоторые поликлиники отложили плановые приёмы из-за нехватки лекарств. При безработице в 12,4% в городах, принимающих переселенцев, выросли очереди в центрах занятости: временных вакансий не хватало даже там, где продолжали работать предприятия. Министр финансов Сергей Марченко оставил бюджет без изменений.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Москва сообщила о задержании украинского агента",
            "body": "Российская сторона предала огласке задержание украинского агента. В Киеве Андрей Ермак поставил доклад Генштаба первым в повестке президента, а Денис Монастырский продолжил наблюдение за оппозиционными партиями.",
            "kind": "politics",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "США, Великобритания и Польша продолжили помощь Украине",
            "body": "Все три страны продолжили поставки вооружений и перечисление финансовой помощи Киеву. Крупнейшим поставщиком вооружений и источником финансовой поддержки среди них остались Соединённые Штаты.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Швеция и Финляндия выясняют позицию стран НАТО",
            "body": "Шведские и финские дипломаты начали консультации с представителями стран НАТО о возможном вступлении. Решения о приёме ни одной из двух стран не принято.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland"
            ]
          },
          {
            "title": "Белград предложил посредничество Анкаре и Дамаску",
            "body": "По дипломатическим сведениям, правительства Турции и Сирии взвешивают возможность переговоров, но конференция в Белграде не созвана. Бои в районе Манбиджа продолжались: Сирийские демократические силы немного продвинулись, однако ни один из крупных населённых пунктов не сменил хозяина.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria",
              "sdf"
            ]
          },
          {
            "title": "Правительственные силы Йемена продвинулись в Эль-Джауфе",
            "body": "Йеменские правительственные силы расширили подконтрольную территорию в Эль-Джауфе, но не вытеснили оттуда хуситов. Бои продолжались, и сведений о перемирии не поступало.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "saudi-arabia",
              "stc"
            ]
          },
          {
            "title": "Эфиопские войска потеснили силы Тыграя в нагорье",
            "body": "Федеральные войска заняли часть позиций, которые силы Тыграя ещё удерживали в нагорье. Мэкэле остался под контролем властей Тыграя; договорённости о гуманитарном перемирии нет.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-chernihiv",
            "to": "russia",
            "mode": "contest",
            "share": 18,
            "towns": [
              "Novhorod-Siverskyi"
            ]
          },
          {
            "region": "ua-sumy-konotop",
            "to": "russia",
            "mode": "contest",
            "share": 18,
            "towns": [
              "Hlukhiv"
            ]
          },
          {
            "region": "ua-kyiv-2",
            "to": "russia",
            "mode": "contest",
            "share": 23,
            "towns": []
          },
          {
            "region": "ua-sumy",
            "to": "russia",
            "mode": "contest",
            "share": 19,
            "towns": [
              "Trostyanets"
            ]
          },
          {
            "region": "ua-kherson",
            "to": "russia",
            "mode": "contest",
            "share": 42,
            "towns": [
              "Kherson"
            ]
          },
          {
            "region": "sy-aleppo-manbij",
            "to": "sdf",
            "mode": "contest",
            "share": 50,
            "towns": [
              "Manbij",
              "Kabbasin",
              "Jarābulus"
            ]
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 64,
            "towns": []
          },
          {
            "region": "et-tigray-ethiopian-highlands-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 94,
            "towns": [
              "Sheraro",
              "May Cadera",
              "Abala",
              "Adebaye"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.02,
            "wounded": 2.38
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.62,
            "wounded": 1.49
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.08,
            "wounded": 0.19
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.03,
            "wounded": 0.08
          },
          {
            "war": "yemeni-civil-war",
            "country": "stc",
            "killed": 0,
            "wounded": 0.01
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.01,
            "wounded": 0.02
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.03,
            "wounded": 0.08
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.06,
            "wounded": 0.15
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.02,
            "wounded": 0.04
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.09,
            "wounded": 0.22
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 13
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 12
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 20
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 5
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 20
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 22
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 36
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 2
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 8
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "inflation": 11.1
          },
          {
            "country": "turkey",
            "inflation": 65.4
          }
        ],
        "politics": {
          "unrest": 20,
          "parties": [
            {
              "party": "Слуга народа",
              "support": 59.7
            },
            {
              "party": "Батькивщина",
              "support": 10.1
            },
            {
              "party": "Платформа за жизнь и мир",
              "support": 3.9
            }
          ],
          "removed": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Yermak put the General Staff briefing first on the president’s agenda.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Russian supply disruptions were brief, attacks continued, Kyiv and besieged Mariupol held, and no city changed hands.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "At 12.4% unemployment, job-centre queues grew in cities receiving displaced people because too few temporary jobs were available.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "Some clinics in occupied districts postponed routine appointments for lack of medicine, while the ministry continued monitoring opposition parties.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Russia detained a Ukrainian agent and publicized the arrest.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Marchenko kept Ukraine’s budget unchanged as Japan faced costlier borrowing and deficits strained public payments in Syria, Libya and North Korea.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Sweden and Finland sounded out NATO members without an accession decision, and Serbia offered to mediate between Turkey and Syria without convening talks.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov kept the research allocation unchanged while considering a shift toward communications.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.05,
            "kind": "arms",
            "note": "Партия вооружений, переданная за неделю."
          },
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.02,
            "kind": "grant",
            "note": "Перечисленный транш чрезвычайной помощи."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.015,
            "kind": "arms",
            "note": "Партия вооружений, переданная за неделю."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.005,
            "kind": "grant",
            "note": "Перечисленный транш на неотложные гражданские нужды."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.01,
            "kind": "arms",
            "note": "Партия вооружений, переданная за неделю."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.003,
            "kind": "grant",
            "note": "Перечисленная помощь на нужды переселенцев в Украине."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "uk": {
      "story": {
        "headline": "Київ утримано, перебої з російським постачанням були короткими",
        "narrative": "З 10 до 17 березня українські війська завдали ударів по російському тилу. За оцінкою Генерального штабу, на окремих ділянках постачання російських військ сповільнилося, але до кінця тижня відновилося. Перебої не зупинили російських атак, і жодного населеного пункту внаслідок ударів Україна не повернула.\n\n2-га армія Сергія Наєва втримала рубіж оборони столиці. Київ, Ірпінь, Макарів і селище Гостомель залишилися під контролем України; за Бучу й аеродром у Гостомелі тривали бої. Українські війська також утримали Чернігів, Суми, Харків і Маріуполь. Новгород-Сіверський і Тростянець залишилися під російським контролем.\n\nУ громадах, що приймають переселенців, люди дедалі частіше звертаються по матеріальну допомогу: за безробіття у 12,2% знайти роботу після переїзду важко. На окупованих територіях, де живе 15,4% населення країни, українські соціальні служби не можуть регулярно діставатися до підопічних. З околиць Чорнобиля надходять повідомлення, що хворі пропускають чергові прийоми ліків. Сергій Марченко додав до річного фінансування промисловості 40 млн доларів, але за тиждень це не позначилося на зайнятості.\n\nСША, Велика Британія й Польща надіслали Україні чергові партії озброєння та переказали близько 358 млн доларів фінансової допомоги. Кошти поповнили державні резерви; жодна з трьох країн не вступила у війну. Шведські та фінські представники з’ясовували позиції членів НАТО щодо можливого вступу, але рішень про членство цього тижня не було.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Удари спричинили короткі перебої, але російські війська відновили постачання раніше, ніж затримки помітно вплинули на їхні дії на фронті."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Київ утримано, перебої з російським постачанням були короткими",
            "body": "За оцінкою Генерального штабу, українські удари по російському тилу сповільнили постачання на окремих ділянках, але до 17 березня воно відновилося. Російські атаки тривали, і внаслідок ударів Україна не повернула жодного населеного пункту.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "За Бучу й аеродром у Гостомелі тривають бої",
            "body": "2-га армія Сергія Наєва втримала рубіж оборони столиці: Київ, Ірпінь, Макарів і селище Гостомель залишилися під українським контролем. Російські війська зайняли кілька ділянок поза населеними пунктами, але бої за Бучу й аеродром у Гостомелі не завершилися.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Чернігів, Суми, Харків і Маріуполь залишилися під українським контролем",
            "body": "Російські війська дещо розширили зайняту територію поза містами на Чернігівщині й Сумщині, але Чернігів і Суми втрималися; Новгород-Сіверський і Тростянець залишилися під російським контролем. Українські армії втримали оборону в районах Куп’янська, Краматорська, Лисичанська й Генічеська, а також у Харкові та Маріуполі.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Переселенці частіше звертаються по допомогу",
            "body": "У громадах, що приймають переселенців, побільшало звернень по матеріальну допомогу: за безробіття у 12,2% знайти роботу після переїзду важко. Українські соціальні служби не можуть регулярно діставатися до підопічних на окупованих територіях, де живе 15,4% населення країни; з околиць Чорнобиля повідомляють, що хворі пропускають черговий прийом ліків. Міністр фінансів Сергій Марченко збільшив річне фінансування промисловості на 40 млн доларів, однак за тиждень це не позначилося на зайнятості.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "США, Велика Британія й Польща продовжили допомогу Україні",
            "body": "Три країни надіслали чергові партії озброєння та переказали близько 358 млн доларів, які поповнили державні резерви України. Жодна з них не вступила у війну.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Швеція й Фінляндія з’ясовують позиції членів НАТО",
            "body": "Шведські та фінські представники провели консультації з членами Альянсу щодо можливого вступу. Рішень про членство цього тижня не було.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland"
            ]
          },
          {
            "title": "Сербія з’ясовує, чи готові Анкара й Дамаск до переговорів",
            "body": "За дипломатичними відомостями, уряди Туреччини й Сирії через втому від війни окремо й непублічно зважують, чи запитувати про умови миру. Сербські представники підтримують зв’язок з обома столицями й пропонують Белград як місце можливої зустрічі, але дати ще немає. Тим часом Сирійські демократичні сили трохи розширили контроль у районі Манбіджа, не змінивши контролю над містами.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria",
              "sdf"
            ]
          },
          {
            "title": "Урядові сили Ємену просунулися на півночі",
            "body": "Єменські урядові сили за підтримки Саудівської Аравії відтіснили хуситів на окремих ділянках в Ель-Джауфі та Сааді. Хусити зберегли контроль над Саною й портом Ходейда.",
            "kind": "war",
            "countries": [
              "yemen",
              "saudi-arabia",
              "houthis"
            ]
          },
          {
            "title": "Урядові сили Ефіопії розширили контроль довкола Мекеле",
            "body": "Ефіопські війська за підтримки Еритреї відтіснили сили Тиграю на підступах до Мекеле й на півночі регіону. За наявними повідомленнями, сили Тиграю втримали Вікро й Адіграт.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-kyiv-2",
            "to": "russia",
            "mode": "contest",
            "share": 14,
            "towns": []
          },
          {
            "region": "ua-chernihiv",
            "to": "russia",
            "mode": "contest",
            "share": 19,
            "towns": [
              "Novhorod-Siverskyi"
            ]
          },
          {
            "region": "ua-sumy",
            "to": "russia",
            "mode": "contest",
            "share": 20,
            "towns": [
              "Trostyanets"
            ]
          },
          {
            "region": "sy-aleppo-manbij",
            "to": "sdf",
            "mode": "contest",
            "share": 41,
            "towns": [
              "Manbij",
              "Jarābulus"
            ]
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 95,
            "towns": []
          },
          {
            "region": "ye-sa-dah",
            "to": "yemen",
            "mode": "contest",
            "share": 73,
            "towns": []
          },
          {
            "region": "et-tigray-mek-ele",
            "to": "tigray",
            "mode": "contest",
            "share": 8,
            "towns": [
              "Wik’ro"
            ]
          },
          {
            "region": "et-tigray",
            "to": "tigray",
            "mode": "contest",
            "share": 10,
            "towns": [
              "Ādīgrat",
              "Intich’o"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 1.06,
            "refugees": 6.4,
            "to": "poland",
            "cause": "Бої, обстріли, облога й евакуація."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 1.2,
            "to": "romania",
            "cause": "Виїзд із районів бойових дій."
          },
          {
            "country": "russia",
            "deaths": 0.85,
            "refugees": 0,
            "cause": "Бойові втрати російських військ в Україні."
          },
          {
            "country": "yemen",
            "deaths": 0.25,
            "refugees": 0.45,
            "cause": "Бої та облога на півночі Ємену."
          },
          {
            "country": "saudi-arabia",
            "deaths": 0.004,
            "refugees": 0,
            "cause": "Бойові втрати саудівських військ у Ємені."
          },
          {
            "country": "turkey",
            "deaths": 0.025,
            "refugees": 0,
            "cause": "Бойові втрати турецьких військ у Сирії."
          },
          {
            "country": "syria",
            "deaths": 0.12,
            "refugees": 0.9,
            "cause": "Бої на півночі Сирії."
          },
          {
            "country": "ethiopia",
            "deaths": 0.39,
            "refugees": 2.3,
            "cause": "Бої в Тиграї та втеча цивільних із районів бойових дій."
          },
          {
            "country": "eritrea",
            "deaths": 0.015,
            "refugees": 0,
            "cause": "Бойові втрати еритрейських військ у Тиграї."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 0.85,
            "wounded": 2.3
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.48,
            "wounded": 1.35
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.09,
            "wounded": 0.23
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.04,
            "wounded": 0.12
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.004,
            "wounded": 0.014
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.025,
            "wounded": 0.065
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.03,
            "wounded": 0.08
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.07,
            "wounded": 0.19
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.015,
            "wounded": 0.04
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.11,
            "wounded": 0.27
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 22
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 27
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 11
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 2
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 9
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 9
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 14
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 8
            },
            {
              "country": "ukraine",
              "kind": "fighter",
              "lost": 1
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 2
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 6
            },
            {
              "country": "houthis",
              "kind": "artillery",
              "lost": 3
            },
            {
              "country": "turkey",
              "kind": "ifv",
              "lost": 2
            },
            {
              "country": "syria",
              "kind": "artillery",
              "lost": 1
            },
            {
              "country": "ethiopia",
              "kind": "ifv",
              "lost": 2
            },
            {
              "country": "tigray",
              "kind": "artillery",
              "lost": 4
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "japan",
            "growth": 1.8
          },
          {
            "country": "turkey",
            "inflation": 65.4
          },
          {
            "country": "syria",
            "growth": -3.1
          },
          {
            "country": "libya",
            "growth": -2.4
          },
          {
            "country": "north-korea",
            "growth": -1.4
          }
        ],
        "politics": {
          "unrest": 21,
          "parties": [
            {
              "party": "Слуга народу",
              "support": 60.1
            },
            {
              "party": "Європейська солідарність",
              "support": 16
            },
            {
              "party": "Батьківщина",
              "support": 10.2
            },
            {
              "party": "Голос",
              "support": 5.7
            },
            {
              "party": "Платформа за життя та мир",
              "support": 3.6
            },
            {
              "party": "За майбутнє",
              "support": 2.3
            },
            {
              "party": "Довіра",
              "support": 1.1
            },
            {
              "party": "Відновлення України",
              "support": 1
            }
          ],
          "removed": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Andriy Yermak put the commander-in-chief's briefing first on the president's agenda.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Russian supplies resumed before the delays affected the fighting; Kyiv, Chernihiv, Sumy, Kharkiv and Mariupol held, but Ukraine retook no settlements and fighting continued for Bucha and Hostomel airfield.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Serhiy Marchenko added $40 million to annual industry funding without any immediate lift to employment, while about $358 million in partner grants went into reserves.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "At 12.2% unemployment, displaced people struggled to find work and sought more assistance, while services could not reliably reach the 15.4% living under occupation and patients near Chornobyl missed doses.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "The US, UK and Poland delivered arms without entering the war, while Sweden and Finland sounded out NATO members and received no membership decision.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Higher borrowing costs delayed Japanese investment, Turkish price increases eroded wages and savings, and overdue state payments disrupted suppliers in Syria, Libya and North Korea.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Kyrylo Budanov kept watch on senior officers and political elites; the known Russian sabotage network remained active.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.12,
            "kind": "grant",
            "note": "Орієнтовна частка в спільному переказі трьох країн на близько 358 млн доларів. Окремо надійшла партія озброєння, вартість якої не зазначено."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.119,
            "kind": "grant",
            "note": "Орієнтовна частка в спільному переказі трьох країн на близько 358 млн доларів. Окремо надійшла партія озброєння, вартість якої не зазначено."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.119,
            "kind": "grant",
            "note": "Орієнтовна частка в спільному переказі трьох країн на близько 358 млн доларів. Окремо надійшла партія озброєння, вартість якої не зазначено."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "en": {
      "story": {
        "headline": "Ukrainian strikes briefly slow Russian supplies; no towns change hands",
        "narrative": "By 17 March, Ukraine’s strikes behind the front had delayed some Russian deliveries, the General Staff reported. The delays were brief: Russian attacks continued, and no town changed hands. Ukraine held Kyiv, central Irpin and Makariv; Russia held Bucha and Hostomel airfield. Ukrainian armies held their assigned lines around Chernihiv, Konotop, Sumy, Kharkiv and in the Donbas. In the south, Russia retained Kherson and Melitopol, while Ukraine held Tokmak and Mariupol. In Mariupol, interrupted deliveries forced hospitals to ration some medicines.\n\nUkrainian officials estimated that just over 15 percent of the country’s population was living under Russian control. Displaced families arriving in Ukrainian-held territory reported missed pension payments and difficulty replacing lost prescriptions. The Red Cross remained the channel for names of the roughly 3,600 Ukrainian soldiers held by Russia. In Kyiv, Andrii Yermak put the General Staff’s reports first on the president’s agenda. Serhii Marchenko added $40 million in annual industry funding, while Yulia Svyrydenko shifted one percentage point of industrial output toward heavy industry.\n\nThe United States, Britain and Poland sent another week’s military aid and about $360 million in financial support between them. Swedish and Finnish envoys continued sounding out NATO governments; neither country joined. Separately, diplomatic contacts indicated that Serbia was sounding out Ankara and Damascus about possible peace talks in Belgrade. No conference or ceasefire was announced.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "The strikes briefly delayed Russian deliveries, but the disruption was too limited and short-lived to slow the offensives."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Ukrainian strikes briefly slow Russian supplies; no towns change hands",
            "body": "Ukraine’s General Staff reported that strikes behind the front delayed some Russian deliveries, but the disruption was too brief to slow the offensives. Ukraine held Kyiv, central Irpin and Makariv, while Russia retained Bucha and Hostomel airfield.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Mariupol hospitals ration medicines as Ukrainian lines hold",
            "body": "Ukrainian armies held their lines around Chernihiv, Konotop, Sumy, Kharkiv and in the Donbas. Russia retained Kherson and Melitopol, while Ukraine held Tokmak and Mariupol, where interrupted deliveries forced hospitals to ration some medicines.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Displaced families report missed pensions and lost prescriptions",
            "body": "Ukrainian officials estimated that just over 15 percent of the country’s population was living under Russian control. Families arriving in Ukrainian-held territory reported missed pension payments and trouble replacing prescriptions. The Red Cross remained the channel for passing on the names of roughly 3,600 Ukrainian soldiers held by Russia.",
            "kind": "other",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Kyiv adds industry funding and shifts output toward heavy industry",
            "body": "Andrii Yermak put General Staff reports first on President Zelenskyy’s agenda. Serhii Marchenko added $40 million in annual industry funding, and Yulia Svyrydenko shifted one percentage point of industrial output toward heavy industry.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "United States, Britain and Poland send another week of aid",
            "body": "The three countries sent another week’s military aid to Ukraine. Their financial support for the week totaled about $360 million.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Sweden and Finland sound out NATO governments",
            "body": "Swedish and Finnish envoys continued consultations with NATO governments about possible membership. Neither country joined the alliance this week.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland"
            ]
          },
          {
            "title": "Serbia explores possible peace talks between Turkey and Syria",
            "body": "Diplomatic contacts indicated that Serbian envoys were sounding out Ankara and Damascus about talks in Belgrade. Both governments privately weighed asking for terms as the fighting dragged on, but no conference or ceasefire was announced.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria"
            ]
          },
          {
            "title": "Yemeni government makes gains in Al Jawf and Sa’dah",
            "body": "Government forces backed by Saudi Arabia reduced Houthi-held territory in Al Jawf and Sa’dah. The Houthis retained Sana’a, and there was no agreement to stop the fighting.",
            "kind": "war",
            "countries": [
              "yemen",
              "saudi-arabia",
              "houthis"
            ]
          },
          {
            "title": "Ethiopian forces tighten pressure in Tigray",
            "body": "Ethiopian and Eritrean forces pushed back Tigrayan positions outside Mek’ele and Adigrat. The Tigray Defence Forces still held Adigrat and Wik’ro at week’s end.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 94,
            "towns": []
          },
          {
            "region": "ye-sa-dah",
            "to": "yemen",
            "mode": "contest",
            "share": 64,
            "towns": []
          },
          {
            "region": "et-tigray-mek-ele",
            "to": "ethiopia",
            "mode": "contest",
            "share": 91,
            "towns": [
              "Mek'ele",
              "Alamata",
              "Maych’ew",
              "Dolo",
              "Korem",
              "Mehoni"
            ]
          },
          {
            "region": "et-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 90,
            "towns": [
              "Inda Silasē",
              "Aksum",
              "Adwa",
              "Ādī Ābīy",
              "Idaga Hamus",
              "Indabaguna"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.1,
            "wounded": 2.5
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.65,
            "wounded": 1.6
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.08,
            "wounded": 0.19
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.03,
            "wounded": 0.08
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.05,
            "wounded": 0.13
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.08,
            "wounded": 0.2
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 31
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 38
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 16
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 12
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 15
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 22
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 13
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 3
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 7
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "unemployment": 10.4
          },
          {
            "country": "japan",
            "growth": 0.8
          },
          {
            "country": "turkey",
            "inflation": 65.5
          },
          {
            "country": "syria",
            "growth": -3.6
          },
          {
            "country": "libya",
            "growth": -1.2
          },
          {
            "country": "north-korea",
            "growth": -1.8
          }
        ],
        "politics": {
          "unrest": 20,
          "parties": [],
          "removed": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "military",
            "matter": "Ukrainian strikes briefly delayed some Russian deliveries, but Russian attacks continued and no town changed hands.",
            "directives": []
          },
          {
            "ministry": "chief",
            "matter": "Andrii Yermak put the General Staff’s reports first on the president’s agenda; Sweden and Finland continued consulting NATO governments without joining.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "With 15.2% of the population under Russian control, displaced families reported missed pensions and trouble replacing prescriptions, while hospitals in Mariupol rationed some medicines.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Kyrylo Budanov monitored senior officers and political elites; the Red Cross remained the channel for names of the roughly 3,600 Ukrainian soldiers held by Russia.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Serhii Marchenko added $40 million a year to industry funding, and Yulia Svyrydenko shifted one percentage point of industrial output toward heavy industry.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Mykhailo Fedorov shifted one percentage point of the research budget to science.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Lenders sought higher yields on Japanese debt, prompting firms to defer investment, while cash shortfalls delayed payments to public suppliers in Syria and Libya and slowed state factory orders in North Korea.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Serbia sounded out Turkey and Syria about talks in Belgrade, but no conference or ceasefire was announced; 3,900 Turkish conscripts failed to report, 1,600 of them fleeing to Iran, while 2,300 Ethiopians left for the United States amid unrest.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.12,
            "kind": "aid",
            "note": "Estimated U.S. share of roughly $360 million in financial support delivered by the three partners this week; the donor breakdown was not reported."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.12,
            "kind": "aid",
            "note": "Estimated British share of the three partners’ financial support delivered this week."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.12,
            "kind": "aid",
            "note": "Estimated Polish share of the three partners’ financial support delivered this week."
          },
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0,
            "kind": "arms",
            "note": "U.S. military aid arrived in kind; no dollar value was reported."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0,
            "kind": "arms",
            "note": "British military aid arrived in kind; no dollar value was reported."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0,
            "kind": "arms",
            "note": "Polish military aid arrived in kind; no dollar value was reported."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [
          {
            "title": "Istanbul cost-of-living rally",
            "stage": "rally",
            "size": 0.4,
            "where": [],
            "demands": "Raise wages and ease the cost of bread and heating as prices erode pay and savings.",
            "by": "Local labour organisers",
            "country": "turkey",
            "support": 18,
            "organisation": 24,
            "outcome": "active"
          }
        ],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    }
  },
  "3:jets": {
    "ru": {
      "story": {
        "headline": "Киев запросил истребители и дальнюю ПВО, но поставок пока нет",
        "narrative": "К 17 марта Дмитрий Кулеба передал Варшаве и союзникам по НАТО запрос на истребители и системы ПВО дальнего действия. Польша согласилась обсуждать передачу МиГ-29, но отказалась передавать их в одностороннем порядке. В НАТО общего решения не приняли. Несколько союзников согласились проверить, какие комплексы ПВО они могли бы выделить, но не назвали ни количества, ни сроков. Тем временем США, Великобритания и Польша продолжили уже действующие поставки вооружений и финансовой помощи.\n\nВалерий Залужный доложил президенту, что украинские армии удержали рубежи под Киевом, Черниговом, Конотопом, Сумами, Харьковом и Купянском. В Ирпене юг остался за Украиной, север – за Россией; Буча и аэродром Гостомеля остаются под российским контролем. Украина удерживает Краматорск, Лисичанск и Мариуполь, а также рубеж на Геническом направлении. Россия удерживает Херсон, Украина – Новую Каховку, Каховку и Олешки. За неделю ни один из этих городов не сменил сторону.\n\nНа занятых территориях, где живёт 17,3% населения страны, украинские социальные службы не смогли доставить часть лекарств и выплат. При безработице 12,4% в городах, принимающих переселенцев, на временные вакансии стало больше претендентов, а муниципалитеты получили больше заявок на помощь с жильём. Сергей Марченко оставил бюджет без изменений.\n\nКирилл Буданов доложил о провале разведывательной операции: украинского агента задержали в России. Москва предала задержание огласке. Тем временем Швеция и Финляндия начали выяснять у союзников условия возможного вступления в НАТО; решения о приёме нет.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Запрос передан, но для передачи МиГ-29 Варшава ждёт согласия ключевых союзников, а для поставки дальнобойной ПВО пока ни одна страна не обязалась выделить комплексы."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Киев запросил истребители и дальнюю ПВО, но поставок пока нет",
            "body": "К 17 марта Дмитрий Кулеба передал Варшаве и союзникам по НАТО запрос на истребители и системы ПВО дальнего действия; Польша готова обсуждать МиГ-29, но не передаст их без согласия ключевых союзников. Общего решения в НАТО нет: несколько стран проверят, какие комплексы могут выделить, не называя ни количества, ни сроков. США, Великобритания и Польша продолжили уже действующие поставки вооружений и финансовой помощи.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "poland",
              "usa",
              "uk"
            ]
          },
          {
            "title": "Украинские армии удержали рубежи на севере и востоке",
            "body": "Валерий Залужный доложил президенту, что украинские армии удержали рубежи под Киевом, Черниговом, Конотопом, Сумами, Харьковом и Купянском. Юг Ирпеня остался за Украиной, север – за Россией; Буча и аэродром Гостомеля остаются под российским контролем.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "На юге и в Донбассе города не сменили сторону",
            "body": "Украина удержала Краматорск, Лисичанск, Мариуполь и рубеж на Геническом направлении. Херсон остался под российским контролем, а Новая Каховка, Каховка и Олешки – под украинским.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Города, принимающие переселенцев, получили больше заявок на жильё",
            "body": "На оккупированных территориях, где живёт 17,3% населения Украины, социальные службы не смогли доставить часть лекарств и выплат. При безработице в 12,4% в городах, принимающих переселенцев, выросло число претендентов на временные вакансии и заявок на помощь с жильём. Сергей Марченко оставил бюджет без изменений.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Москва предала огласке задержание украинского агента",
            "body": "Кирилл Буданов доложил о провале разведывательной операции: украинского агента задержали в России. Российские власти публично сообщили о задержании.",
            "kind": "military",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Швеция и Финляндия выясняют условия вступления в НАТО",
            "body": "Шведские и финские дипломаты начали выяснять у стран НАТО, на каких условиях те готовы поддержать их возможное вступление. Решения о приёме ни одной из двух стран нет.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland"
            ]
          },
          {
            "title": "Белград прощупывает возможность переговоров между Турцией и Сирией",
            "body": "На фоне затяжных боёв Анкара и Дамаск по отдельности и непублично взвешивают, стоит ли запрашивать условия мира. Сербские посредники поддерживают контакт с обеими столицами и предлагают Белград для возможной встречи. Конференция пока не назначена, бои в районе Манбиджа продолжаются.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria",
              "sdf"
            ]
          },
          {
            "title": "Правительственные силы Йемена продвинулись в Эль-Джауфе",
            "body": "По предварительным сообщениям, правительственные силы расширили контролируемую часть Эль-Джауфа. Хуситы сохранили контроль над Саной; сведений о падении крупных населённых пунктов за неделю нет.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "saudi-arabia",
              "stc"
            ]
          },
          {
            "title": "Федеральные силы Эфиопии продвинулись в нагорье Тыграя",
            "body": "По неполным сообщениям, федеральные войска вернули часть горной территории, которую удерживали силы Тыграя. Мэкэле остался под контролем регионального правительства Дебрециона Гебремикаэля.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 55,
            "towns": []
          },
          {
            "region": "et-tigray-ethiopian-highlands-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 90,
            "towns": [
              "Sheraro",
              "May Cadera",
              "Abala",
              "Adebaye"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 0.88,
            "refugees": 11,
            "cause": "Боевые потери, гибель мирных жителей и вынужденное перемещение."
          },
          {
            "country": "russia",
            "deaths": 0.91,
            "refugees": 0,
            "cause": "Боевые потери."
          },
          {
            "country": "yemen",
            "deaths": 0.23,
            "refugees": 0.6,
            "cause": "Боевые потери, гибель мирных жителей и бегство из районов боёв."
          },
          {
            "country": "syria",
            "deaths": 0.08,
            "refugees": 0.35,
            "cause": "Потери и перемещение жителей в районе Манбиджа."
          },
          {
            "country": "turkey",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Боевые потери."
          },
          {
            "country": "ethiopia",
            "deaths": 0.22,
            "refugees": 0.45,
            "cause": "Боевые потери, нехватка продовольствия и бегство из районов боёв."
          },
          {
            "country": "eritrea",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Боевые потери."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 0.91,
            "wounded": 2.13
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.46,
            "wounded": 1.22
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.04,
            "wounded": 0.11
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "yemeni-civil-war",
            "country": "stc",
            "killed": 0,
            "wounded": 0.01
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0,
            "wounded": 0.01
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.03,
            "wounded": 0.09
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.01,
            "wounded": 0.02
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.04,
            "wounded": 0.11
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 12
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 11
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 17
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 2
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 4
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 17
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 24
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 31
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 2
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 9
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "japan",
            "growth": 0.9
          },
          {
            "country": "turkey",
            "inflation": 65.5
          },
          {
            "country": "syria",
            "growth": -3.4
          },
          {
            "country": "libya",
            "growth": -1.8
          },
          {
            "country": "north-korea",
            "growth": -0.7
          }
        ],
        "politics": {
          "unrest": 21,
          "parties": [
            {
              "party": "Слуга народа",
              "support": 59.7
            },
            {
              "party": "Европейская солидарность",
              "support": 16.1
            },
            {
              "party": "Батькивщина",
              "support": 10.2
            },
            {
              "party": "Голос",
              "support": 5.7
            },
            {
              "party": "Платформа за жизнь и мир",
              "support": 3.8
            },
            {
              "party": "За будущее",
              "support": 2.3
            },
            {
              "party": "Доверие",
              "support": 1.1
            },
            {
              "party": "Восстановление Украины",
              "support": 1.1
            }
          ],
          "removed": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Yermak put Zaluzhnyi's briefing first on the president's agenda.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Kuleba conveyed the request: Poland would not transfer MiG-29s alone, NATO reached no common decision, and no ally committed long-range air defences or a delivery date; Sweden and Finland began asking about NATO accession.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Zaluzhnyi reported that the lines held and no reported town changed hands; Russia still holds 3,600 Ukrainian prisoners whose names were reported through the Red Cross.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "Monastyrskyi kept opposition offices under watch as municipal housing appeals and competition for temporary jobs rose and some medicine and benefit deliveries failed in occupied areas, home to 17.3% of the population.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov reported that a Ukrainian agent was caught in Russia and that Moscow publicised the arrest.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Marchenko left the Ukrainian budget unchanged, while Japanese lenders demanded higher yields on new debt, raising financing costs and delaying some investment.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Svyrydenko kept Ukrainian factories on schedule as rising prices eroded Turkish wages and savings, and budget gaps delayed payments to public suppliers in Syria, Libya and North Korea.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov kept the research shares unchanged while considering a later shift toward communications.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.06,
            "kind": "arms",
            "note": "За неделю поступила очередная партия по действующей программе военной помощи стоимостью 60 млн долларов."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.025,
            "kind": "arms",
            "note": "Доставлена ранее согласованная партия вооружений стоимостью 25 млн долларов."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.012,
            "kind": "arms",
            "note": "По действующим договорённостям доставлены вооружения на 12 млн долларов; истребителей в партии не было."
          },
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.025,
            "kind": "grant",
            "note": "По действующей программе перечислено 25 млн долларов на неотложные гражданские расходы."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.01,
            "kind": "grant",
            "note": "Перечислено 10 млн долларов из ранее согласованной финансовой помощи."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.005,
            "kind": "grant",
            "note": "Перечислено 5 млн долларов на помощь гражданским больницам и переселенцам."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "uk": {
      "story": {
        "headline": "Варшава обговорить запит Києва, але винищувачів і далекобійної ППО поки не буде",
        "narrative": "10–17 березня Дмитро Кулеба передав Польщі та НАТО запит на винищувачі й системи протиповітряної оборони великої дальності. Варшава погодилася обговорити передачу літаків із союзниками, але не дала зобов’язань: польський уряд не хоче ухвалювати це рішення самостійно. Спільної згоди в НАТО немає і щодо далекобійної ППО. За тиждень Україна не отримала жодної із запитаних систем. Водночас США, Велика Британія та Польща продовжили постачання озброєння й перекази коштів за чинними програмами допомоги.\n\nНа фронті російські атаки не змінили контролю над містами. Київ, Чернігів, Суми, Харків, Маріуполь і Генічеськ залишилися під контролем України; Тростянець і Новгород-Сіверський – під російським. Буча й аеродром у Гостомелі залишилися спірними. Валерій Залужний доповів, що українські армії втримали рубежі. За даними, переданими через Червоний Хрест, Росія утримує близько 2,5 тисячі українських військовополонених.\n\nПід окупацією живуть 15,4% населення України. У захоплених громадах Чернігівщини виїзні медичні бригади скасували частину прийомів, а в громадах, які приймають переселенців, за безробіття у 12,2% служби зайнятості не змогли запропонувати роботу всім новим заявникам. Сергій Марченко додав 40 млн доларів до річного фінансування промисловості, а Юлія Свириденко замовила заводам 30 танків на заміну втраченим. Негайного полегшення на ринку праці ці рішення не дали.\n\nФінляндія та Швеція з’ясовують позиції членів НАТО щодо можливого вступу; рішень про членство немає. За дипломатичними повідомленнями, Анкара й Дамаск через втому від війни окремо зважують, чи просити про мирні переговори. Сербія запропонувала Белград як місце можливої зустрічі, але її ще не призначено.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Запит передано обом адресатам, і Варшава погодилася на консультації, але для передачі літаків і далекобійної ППО ще потрібні рішення урядів-постачальників."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Варшава обговорить запит Києва, але винищувачів і далекобійної ППО поки не буде",
            "body": "Дмитро Кулеба передав Польщі та НАТО запит на винищувачі й системи протиповітряної оборони великої дальності. Варшава погодилася обговорити передачу літаків із союзниками, але не готова вирішувати це самостійно. У НАТО немає спільної згоди щодо далекобійної ППО, і за тиждень Україна не отримала ані запитаних літаків, ані систем ППО.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "poland"
            ]
          },
          {
            "title": "Чинні програми допомоги Україні тривають",
            "body": "США, Велика Британія та Польща продовжили постачати озброєння й переказувати кошти за чинними програмами. Ця допомога надійшла окремо від нового запиту Києва, щодо якого рішення ще немає.",
            "kind": "military",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Українські армії втримали рубежі, контроль над містами не змінився",
            "body": "Валерій Залужний доповів, що українські армії втримали рубежі: Київ, Чернігів, Суми, Харків, Маріуполь і Генічеськ залишилися під контролем України. Росія утримує Тростянець і Новгород-Сіверський, а контроль над Бучею та аеродромом у Гостомелі залишається спірним. За даними, переданими через Червоний Хрест, Росія утримує близько 2,5 тисячі українських військовополонених.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Окупація обмежує доступ до лікарів, а переселенцям бракує роботи",
            "body": "Під окупацією живуть 15,4% населення України, а в захоплених громадах Чернігівщини виїзні медичні бригади скасували частину прийомів. За безробіття у 12,2% служби зайнятості в громадах, які приймають переселенців, не змогли запропонувати роботу всім новим заявникам.",
            "kind": "other",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Уряд додав кошти промисловості й замовив 30 танків",
            "body": "Сергій Марченко збільшив річне фінансування промисловості на 40 млн доларів, а Юлія Свириденко замовила заводам 30 танків на заміну втраченим. За цей тиждень рішення ще не полегшили становища на ринку праці.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Фінляндія та Швеція з’ясовують позиції членів НАТО",
            "body": "Фінські та шведські дипломати з’ясовують, як члени НАТО поставилися б до можливого вступу їхніх країн. Консультації не привели до рішень про членство.",
            "kind": "diplomacy",
            "countries": [
              "finland",
              "sweden"
            ]
          },
          {
            "title": "Сербія запропонувала Белград для можливої зустрічі Анкари й Дамаска",
            "body": "За дипломатичними повідомленнями, Анкара й Дамаск через втому від війни окремо зважують, чи просити про мирні переговори. Сербські дипломати підтримують зв’язок з обома сторонами й запропонували Белград як місце зустрічі, але її ще не призначено. Біля Манбіджа тим часом тривали бої без зміни контролю над містами.",
            "kind": "diplomacy",
            "countries": [
              "turkey",
              "syria",
              "serbia",
              "sdf"
            ]
          },
          {
            "title": "Урядові сили Ємену просунулися в Аль-Джауфі та Сааді",
            "body": "За повідомленнями з Ємену, урядові сили та їхні союзники відтіснили хуситів на окремих ділянках Аль-Джауфа та Саади. Сана залишилася під контролем хуситів.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "stc",
              "saudi-arabia"
            ]
          },
          {
            "title": "Бої в Тиграї тривають поблизу Мекеле й Адіграта",
            "body": "За неповними повідомленнями, ефіопські сили та їхні союзники відтіснили тиграйські формування на кількох ділянках поблизу Мекеле й Адіграта. Мекеле залишився під контролем уряду, а Адіграт – під контролем тиграйських сил.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-chernihiv",
            "to": "russia",
            "mode": "contest",
            "share": 18,
            "towns": [
              "Novhorod-Siverskyi"
            ]
          },
          {
            "region": "ua-kyiv-2",
            "to": "russia",
            "mode": "contest",
            "share": 13,
            "towns": []
          },
          {
            "region": "ua-sumy",
            "to": "russia",
            "mode": "contest",
            "share": 19,
            "towns": [
              "Trostyanets"
            ]
          },
          {
            "region": "sy-aleppo-manbij",
            "to": "sdf",
            "mode": "contest",
            "share": 40,
            "towns": [
              "Manbij",
              "Jarābulus"
            ]
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 92,
            "towns": []
          },
          {
            "region": "ye-sa-dah",
            "to": "yemen",
            "mode": "contest",
            "share": 62,
            "towns": []
          },
          {
            "region": "et-tigray-mek-ele",
            "to": "ethiopia",
            "mode": "contest",
            "share": 91,
            "towns": [
              "Mek'ele",
              "Alamata",
              "Maych’ew",
              "Dolo",
              "Korem",
              "Mehoni"
            ]
          },
          {
            "region": "et-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 87,
            "towns": [
              "Inda Silasē",
              "Aksum",
              "Adwa",
              "Idaga Hamus",
              "Indabaguna"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 0.81,
            "refugees": 6.4,
            "to": "poland",
            "cause": "Бої, обстріли та евакуація цивільних."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 1.2,
            "to": "romania",
            "cause": "Виїзд цивільних із районів бойових дій."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 0.8,
            "to": "moldova",
            "cause": "Виїзд цивільних із районів бойових дій."
          },
          {
            "country": "russia",
            "deaths": 0.96,
            "refugees": 0,
            "cause": "Загибель військових у боях в Україні."
          },
          {
            "country": "yemen",
            "deaths": 0.24,
            "refugees": 0.4,
            "cause": "Бої в Аль-Джауфі й Сааді та переміщення цивільних."
          },
          {
            "country": "saudi-arabia",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Загибель військових у боях у Ємені."
          },
          {
            "country": "turkey",
            "deaths": 0.03,
            "refugees": 0,
            "cause": "Загибель військових у боях на півночі Сирії."
          },
          {
            "country": "syria",
            "deaths": 0.09,
            "refugees": 0.7,
            "cause": "Бої та переміщення цивільних на півночі країни."
          },
          {
            "country": "ethiopia",
            "deaths": 0.31,
            "refugees": 1.3,
            "cause": "Бої в Тиграї та переміщення цивільних."
          },
          {
            "country": "eritrea",
            "deaths": 0.02,
            "refugees": 0,
            "cause": "Загибель військових у боях у Тиграї."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 0.96,
            "wounded": 2.4
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.49,
            "wounded": 1.28
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.12,
            "wounded": 0.28
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.05,
            "wounded": 0.14
          },
          {
            "war": "yemeni-civil-war",
            "country": "stc",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.01,
            "wounded": 0.02
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.03,
            "wounded": 0.09
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.08,
            "wounded": 0.21
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.13,
            "wounded": 0.32
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "ukraine",
              "kind": "rifles",
              "lost": 14
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 7
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 13
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 10
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 2
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 4
            },
            {
              "country": "russia",
              "kind": "rifles",
              "lost": 22
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 12
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 24
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 28
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 2
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 8
            },
            {
              "country": "houthis",
              "kind": "artillery",
              "lost": 3
            },
            {
              "country": "yemen",
              "kind": "ifv",
              "lost": 2
            },
            {
              "country": "turkey",
              "kind": "ifv",
              "lost": 2
            },
            {
              "country": "sdf",
              "kind": "artillery",
              "lost": 1
            },
            {
              "country": "ethiopia",
              "kind": "ifv",
              "lost": 3
            },
            {
              "country": "tigray",
              "kind": "artillery",
              "lost": 3
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "industry": 6.84
          },
          {
            "country": "japan",
            "growth": 1.4
          },
          {
            "country": "turkey",
            "inflation": 65.4
          },
          {
            "country": "syria",
            "growth": -2.8
          },
          {
            "country": "libya",
            "growth": -1.5
          },
          {
            "country": "north-korea",
            "growth": -1.2
          }
        ],
        "politics": {
          "unrest": 21,
          "parties": [
            {
              "party": "Слуга народу",
              "support": 60.1
            },
            {
              "party": "Європейська солідарність",
              "support": 16
            },
            {
              "party": "Батьківщина",
              "support": 10.2
            },
            {
              "party": "Голос",
              "support": 5.7
            },
            {
              "party": "Платформа за життя та мир",
              "support": 3.6
            },
            {
              "party": "За майбутнє",
              "support": 2.3
            },
            {
              "party": "Довіра",
              "support": 1.1
            },
            {
              "party": "Відновлення України",
              "support": 1
            }
          ],
          "removed": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "foreign",
            "matter": "Poland agreed to consult allies on Kyiv’s request, but neither fighters nor long-range air defenses arrived, and NATO reached no agreement.",
            "directives": []
          },
          {
            "ministry": "chief",
            "matter": "Yermak put Zaluzhnyi’s briefing first on the president’s agenda, and the Red Cross relayed records of about 2,500 Ukrainian troops held by Russia.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Kyiv, Chernihiv, Sumy, Kharkiv, Mariupol and Henichesk remained under Ukrainian control, Trostianets and Novhorod-Siverskyi under Russian control, and Bucha and Hostomel airfield contested.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "With 15.4% of the population under occupation, mobile clinics canceled some visits in occupied Chernihiv communities, while employment offices in towns hosting displaced families ran short of vacancies.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov monitored senior officers and political elites at home while the Interior Ministry kept opposition offices under surveillance.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Marchenko added $40 million to annual industry funding, but unemployment remained at 12.2%.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Svyrydenko placed a factory order for 30 replacement tanks, with no deliveries or immediate relief for job seekers this week.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov kept research allocations unchanged.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Finland and Sweden sounded out NATO members without a membership decision, while Turkey and Syria separately weighed peace talks and Serbia offered Belgrade as a venue without a date being set.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Lenders asked for higher yields on Japanese debt, Turkish wages and savings lost purchasing power, and budget gaps squeezed public purchases in Syria, Libya and North Korea.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "In Turkey, 3,900 conscripts failed to report and 1,600 fled to Iran, while 2,300 people left Ethiopia for the United States amid unrest.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [
          {
            "name": "Дмитро Кулеба",
            "sway": "for"
          }
        ],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.045,
            "kind": "arms",
            "note": "Оціночна вартість поставок за чинною програмою; винищувачів і далекобійної ППО в них не було."
          },
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.025,
            "kind": "aid",
            "note": "Тижневий переказ за чинною програмою; сума оціночна."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.012,
            "kind": "arms",
            "note": "Оціночна вартість поставок озброєння за чинною програмою."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.008,
            "kind": "aid",
            "note": "Тижневий переказ за чинною програмою; сума оціночна."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.01,
            "kind": "arms",
            "note": "Оціночна вартість поставок за чинною програмою, окремо від консультацій про літаки."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.004,
            "kind": "aid",
            "note": "Тижневий переказ за чинною програмою; сума оціночна."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "en": {
      "story": {
        "headline": "Poland withholds fighter jets as allies review Ukraine’s air-defence request",
        "narrative": "Foreign Minister Dmytro Kuleba asked Poland and Ukraine’s NATO partners for fighter jets and long-range air defence. Warsaw declined to transfer fighters on its own, saying it would only reconsider with allied backing. NATO did not agree to a joint transfer, but several member governments agreed to review what air-defence equipment they could spare. No fighters or long-range systems were pledged by 17 March. Separately, existing American, British and Polish aid continued, including about $360 million in financial support this week.\n\nRussian forces pressed Ukrainian lines without taking a major town. Ukraine held Kyiv, central Irpin, Makariv, Chernihiv, Sumy and Kharkiv; Russia held Bucha and Hostomel airfield. In the south, Ukrainian troops held Tokmak and Mariupol, where shelling further reduced deliveries of food and medicine. Russia retained Kherson and Melitopol.\n\nKyiv estimated that 15.2 percent of Ukrainians now lived under Russian control. Reception centres in western Ukraine reported more families arriving without prescriptions or access to their pensions, adding to the demand for emergency cash and medical care. The Red Cross was receiving names of Ukrainian prisoners held by Russia, whom Kyiv numbered at about 3,600.\n\nAndrii Yermak put the General Staff’s reports first on the president’s agenda. Serhii Marchenko added $40 million a year to industry funding, Yulia Svyrydenko shifted another percentage point toward heavy industry, and Mykhailo Fedorov moved one point of research funding toward science. The Interior Ministry monitored opposition offices while military intelligence watched senior officers and business elites. Sweden and Finland sounded out NATO capitals about membership; neither joined.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Kyiv made both requests and secured an air-defence review, but Poland wanted allied backing before releasing fighters and no government committed long-range systems this week."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Poland withholds fighter jets as allies review Ukraine’s air-defence request",
            "body": "Foreign Minister Dmytro Kuleba asked Poland and Ukraine’s NATO partners for fighter jets and long-range air defence. Warsaw said it would reconsider a fighter transfer only with allied backing, and NATO did not agree to a joint transfer. Several allies agreed to review what air-defence equipment they could spare, but by 17 March no government had pledged fighters or long-range systems.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "poland",
              "usa",
              "uk",
              "germany",
              "france"
            ]
          },
          {
            "title": "Existing aid continues despite the impasse over aircraft",
            "body": "The United States, the United Kingdom and Poland continued deliveries under existing arms commitments and provided about $360 million in financial support this week. The money came through existing programmes, separate from the review of Ukraine’s new request.",
            "kind": "economy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Russian attacks gain ground without taking a major town",
            "body": "Ukrainian formations held their lines under Russian pressure, although Russian forces gained some ground outside the towns. Ukraine retained Kyiv, central Irpin, Makariv, Chernihiv, Sumy and Kharkiv, while Russia held Bucha and Hostomel airfield. In the south, Ukraine held Tokmak and Mariupol and Russia retained Kherson and Melitopol; shelling further reduced deliveries of food and medicine to Mariupol.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Displaced families arrive without prescriptions or pension access",
            "body": "Kyiv estimated that 15.2 percent of Ukrainians now lived under Russian control. Reception centres in western Ukraine reported more arrivals without prescriptions or access to pensions, increasing demand for emergency cash and medical care. The Red Cross continued to receive names of Ukrainian prisoners held by Russia; Kyiv put their number at about 3,600.",
            "kind": "other",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Kyiv shifts funding toward heavy industry and science",
            "body": "Andrii Yermak put General Staff reports first on the president’s agenda. Serhii Marchenko added $40 million a year to industry funding, Yulia Svyrydenko shifted another percentage point toward heavy industry, and Mykhailo Fedorov shifted one percentage point of research funding toward science. The Interior Ministry monitored opposition offices, while military intelligence watched senior officers and business elites.",
            "kind": "politics",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Sweden and Finland sound out NATO capitals",
            "body": "Swedish and Finnish envoys asked allied governments how they would respond to a bid for NATO membership. Neither country joined, and the contacts yielded no accession agreement.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland"
            ]
          },
          {
            "title": "Belgrade explores talks between Ankara and Damascus",
            "body": "Serbian envoys sounded out Turkey and Syria separately about possible peace talks in Belgrade. Both governments privately weighed asking for terms as the fighting around Manbij produced no appreciable change, but no conference convened and no ceasefire was agreed.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria",
              "sdf"
            ]
          },
          {
            "title": "Yemeni government forces gain ground in Al Jawf and Sa’dah",
            "body": "Government forces and their allies pushed back Houthi positions in Al Jawf and Sa’dah, without dislodging the Houthi administration from Sana’a. The fighting brought no settlement, and the UN-monitored redeployment around Hodeidah remained incomplete.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "stc",
              "saudi-arabia"
            ]
          },
          {
            "title": "Federal forces push back Tigrayan positions",
            "body": "Ethiopian forces backed by Eritrea gained ground in the mountains, narrowing the areas held by Tigrayan forces near Mek’ele and Adigrat. Mek’ele remained in federal hands and Adigrat stayed under Tigrayan control.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-chernihiv",
            "to": "russia",
            "mode": "contest",
            "share": 21,
            "towns": [
              "Novhorod-Siverskyi"
            ]
          },
          {
            "region": "ua-sumy-konotop",
            "to": "russia",
            "mode": "contest",
            "share": 22,
            "towns": [
              "Hlukhiv"
            ]
          },
          {
            "region": "ua-sumy",
            "to": "russia",
            "mode": "contest",
            "share": 20,
            "towns": [
              "Trostyanets"
            ]
          },
          {
            "region": "ua-donetsk",
            "to": "russia",
            "mode": "contest",
            "share": 93,
            "towns": [
              "Donetsk",
              "Makiyivka",
              "Horlivka",
              "Yenakiyeve",
              "Shakhtarsk",
              "Snizhne",
              "Khartsyzk",
              "Chystyakove",
              "Khanzhonkivskyi",
              "Yasynuvata",
              "Avdiyivka",
              "Khrestivka"
            ]
          },
          {
            "region": "ua-kherson",
            "to": "russia",
            "mode": "contest",
            "share": 44,
            "towns": [
              "Kherson"
            ]
          },
          {
            "region": "ua-zaporizhzhia-melitopol",
            "to": "russia",
            "mode": "contest",
            "share": 58,
            "towns": [
              "Melitopol"
            ]
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 96,
            "towns": []
          },
          {
            "region": "ye-sa-dah",
            "to": "yemen",
            "mode": "contest",
            "share": 65,
            "towns": []
          },
          {
            "region": "et-tigray-mek-ele",
            "to": "ethiopia",
            "mode": "contest",
            "share": 92,
            "towns": [
              "Mek'ele",
              "Alamata",
              "Maych’ew",
              "Dolo",
              "Korem",
              "Mehoni"
            ]
          },
          {
            "region": "et-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 90,
            "towns": [
              "Inda Silasē",
              "Aksum",
              "Adwa",
              "Ābīy Ādī",
              "Idaga Hamus",
              "Indabaguna"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 1.2,
            "refugees": 5.4,
            "cause": "Military losses, shelling and siege conditions; civilians fled the fighting."
          },
          {
            "country": "russia",
            "deaths": 1.3,
            "refugees": 0,
            "cause": "Military losses in Ukraine."
          },
          {
            "country": "yemen",
            "deaths": 0.28,
            "refugees": 0.7,
            "cause": "Deaths and displacement from fighting and siege conditions."
          },
          {
            "country": "saudi-arabia",
            "deaths": 0,
            "refugees": 0,
            "cause": "No confirmed fatalities in the week’s fighting."
          },
          {
            "country": "syria",
            "deaths": 0.04,
            "refugees": 0.1,
            "cause": "Fighting around Manbij."
          },
          {
            "country": "turkey",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Military losses in Syria."
          },
          {
            "country": "ethiopia",
            "deaths": 0.36,
            "refugees": 2.4,
            "cause": "Fighting and displacement in Tigray."
          },
          {
            "country": "eritrea",
            "deaths": 0.02,
            "refugees": 0,
            "cause": "Military losses in Tigray."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.3,
            "wounded": 2.9
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.6,
            "wounded": 1.5
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.07,
            "wounded": 0.17
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.03,
            "wounded": 0.08
          },
          {
            "war": "yemeni-civil-war",
            "country": "stc",
            "killed": 0.01,
            "wounded": 0.02
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0,
            "wounded": 0.01
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.01,
            "wounded": 0.02
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.01,
            "wounded": 0.02
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.09,
            "wounded": 0.22
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.12,
            "wounded": 0.28
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "ukraine",
              "kind": "rifles",
              "lost": 14
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 12
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 15
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 19
            },
            {
              "country": "ukraine",
              "kind": "fighter",
              "lost": 1
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 4
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 7
            },
            {
              "country": "russia",
              "kind": "rifles",
              "lost": 23
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 21
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 37
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 48
            },
            {
              "country": "russia",
              "kind": "fighter",
              "lost": 1
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 2
            },
            {
              "country": "russia",
              "kind": "airDefence",
              "lost": 3
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 13
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "unemployment": 10.4
          },
          {
            "country": "japan",
            "growth": 1.6
          },
          {
            "country": "turkey",
            "inflation": 65.4
          },
          {
            "country": "syria",
            "growth": -2.1
          },
          {
            "country": "libya",
            "growth": -1.2
          },
          {
            "country": "north-korea",
            "growth": -0.8
          }
        ],
        "politics": {
          "unrest": 20,
          "parties": [
            {
              "party": "Servant of the People",
              "support": 60.4
            },
            {
              "party": "European Solidarity",
              "support": 16
            },
            {
              "party": "Batkivshchyna",
              "support": 9.9
            },
            {
              "party": "Holos",
              "support": 5.6
            },
            {
              "party": "Platform for Life and Peace",
              "support": 3.6
            },
            {
              "party": "For the Future",
              "support": 2.3
            },
            {
              "party": "Dovira",
              "support": 1.1
            },
            {
              "party": "Restoration of Ukraine",
              "support": 1.1
            }
          ],
          "removed": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Yermak put the General Staff's reports first on the president's agenda, with worsening food and medicine deliveries to Mariupol the most urgent civilian concern.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Poland withheld fighters without allied backing and several NATO members agreed to review their air-defence stocks, but none pledged long-range systems by 17 March; Sweden and Finland sounded out allies without joining.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Russia took no major town: Ukraine held Kyiv, central Irpin, Makariv, Chernihiv, Sumy, Kharkiv, Tokmak and Mariupol, while Russia retained Bucha, Hostomel airfield, Kherson and Melitopol.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "With 15.2 percent of Ukrainians under Russian control, western reception centres saw more families arrive without prescriptions or access to pensions, while the ministry continued monitoring opposition offices.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov kept watch on senior officers and business elites, while the Red Cross continued receiving names of the roughly 3,600 Ukrainian soldiers held by Russia.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Marchenko used existing budget room to add $40 million a year to industry funding, while pension interruptions and job losses among displaced families increased demand for emergency cash.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Svyrydenko shifted one more percentage point of industrial capacity toward steel, machinery and arms.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov shifted one percentage point of research funding toward science.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [
          {
            "name": "Valerii Zaluzhnyi",
            "sway": "for"
          }
        ],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.25,
            "kind": "aid",
            "note": "Estimated American share of the week's existing financial support; no fighter or long-range air-defence transfer was agreed."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.08,
            "kind": "aid",
            "note": "Estimated British share of the week's financial support under existing arrangements."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.03,
            "kind": "aid",
            "note": "Estimated Polish share of the week's financial support, separate from Warsaw's decision to withhold fighters."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [
          {
            "title": "Cost-of-living rally",
            "stage": "rally",
            "size": 0.6,
            "where": [],
            "demands": "Raise wages and pensions to keep up with food and fuel prices.",
            "by": "Local labour organisers",
            "country": "turkey",
            "support": 33,
            "organisation": 21,
            "outcome": "active"
          }
        ],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    }
  },
  "4:north": {
    "ru": {
      "story": {
        "headline": "Киев и Чернигов удержаны, российские войска не отброшены",
        "narrative": "К 24 марта приказ отбросить российские войска от Киева и Чернигова не выполнен. В Генштабе отметили, что российское продвижение замедлилось, но атаки не прекратились. Вторая армия Сергея Наева удержала рубежи Киева, а Первая армия Александра Сырского – Чернигов. Украина удерживает посёлок Гостомель и юг Ирпеня; Россия – Гостомельский аэродром, Бучу, север Ирпеня и Новгород-Северский. На остальных направлениях рубежи не изменились: Мариуполь остаётся под украинским контролем, Херсон – под российским.\n\nПод российским контролем находятся районы, где живёт 18,1% населения страны. Из нескольких занятых общин медики сообщили, что пациенты пропускают плановое лечение: лекарства не доходят, а выехать на приём удаётся не всем. При безработице в 12,5% в городах, принимающих переселенцев, центры занятости уже не могут предложить даже временную работу всем обратившимся. Сергей Марченко оставил бюджет без изменений, а Юлия Свириденко сохранила действующий график заводских смен и поставок.\n\nСША, Великобритания и Польша продолжили поставки вооружений и финансовую помощь Украине. Швеция и Финляндия начали предварительные консультации с партнёрами по вопросу вступления в НАТО; решений о приёме нет. По данным, переданным через Красный Крест, в российском плену числятся около 3,7 тысячи украинских военнослужащих. Украина не изменила суровый режим содержания пленных.",
        "orders": [
          {
            "n": 1,
            "result": "failed",
            "note": "Обе армии удержали свои рубежи, но не отбросили противника: замедление российского наступления не устранило его превосходства, а для освобождения занятых районов Украине не хватило сил."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Киев и Чернигов удержаны, российские войска не отброшены",
            "body": "К 24 марта Вторая армия Сергея Наева удержала рубежи Киева, а Первая армия Александра Сырского – Чернигов; российское продвижение замедлилось, но атаки продолжались, и приказ отбросить противника не выполнен. Посёлок Гостомель и юг Ирпеня остались под контролем Украины, а Гостомельский аэродром, Буча, север Ирпеня и Новгород-Северский – под российским контролем. На остальных направлениях рубежи не изменились: Мариуполь удерживает Украина, город Херсон – Россия.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "В занятых общинах пациенты пропускают лечение",
            "body": "В районах под российским контролем живёт 18,1% населения Украины. Медики из нескольких занятых общин сообщили, что пациенты пропускают плановое лечение: лекарства не доходят, а выехать на приём удаётся не всем.",
            "kind": "other",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Бюджет и график заводских смен оставлены без изменений",
            "body": "При безработице в 12,5% центры занятости в городах, принимающих переселенцев, уже не могут предложить даже временную работу всем обратившимся. Сергей Марченко оставил бюджет без изменений, а Юлия Свириденко сохранила действующий график заводских смен и поставок.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "США, Великобритания и Польша продолжили помощь Украине",
            "body": "Все три страны продолжили поставки вооружений и перечисление финансовой помощи. На Соединённые Штаты пришлась крупнейшая доля и поставок, и денежных переводов.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Через Красный Крест переданы сведения о пленных",
            "body": "По данным, переданным через Красный Крест, в российском плену числятся около 3,7 тысячи украинских военнослужащих. Украина не изменила суровый режим содержания пленных.",
            "kind": "other",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Швеция и Финляндия начали консультации о вступлении в НАТО",
            "body": "Стокгольм и Хельсинки начали предварительные консультации с партнёрами по вопросу вступления в НАТО. Решений о приёме ни одной из двух стран не принято.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland"
            ]
          },
          {
            "title": "Сербия предложила Белград для переговоров Турции и Сирии",
            "body": "Сербские посредники поддерживают связь с Анкарой и Дамаском: обе столицы на фоне усталости от войны непублично обсуждают, стоит ли запрашивать условия мира. Белград предложен как место встречи, но конференция не состоялась. В районе Манбиджа Сирийские демократические силы немного расширили зону контроля; ни один из крупных населённых пунктов не сменил сторону.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria",
              "sdf"
            ]
          },
          {
            "title": "Правительственные силы Йемена продвинулись в Эль-Джауфе",
            "body": "Йеменские правительственные силы при поддержке Саудовской Аравии вернули часть территории в Эль-Джауфе. Хуситы сохранили контроль над Саной, и продвижение не приблизило стороны к соглашению.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "saudi-arabia"
            ]
          },
          {
            "title": "Войска Эфиопии вернули часть Тыграйского нагорья",
            "body": "Федеральные войска сократили территорию, которую силы Тыграя удерживали на нагорье. Мэкэле остался под контролем администрации Дебрециона Гебремикаэля, а перебои с гуманитарной помощью продолжились.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "sy-aleppo-manbij",
            "to": "sdf",
            "mode": "contest",
            "share": 52,
            "towns": [
              "Manbij",
              "Kabbasin",
              "Jarābulus"
            ]
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 76,
            "towns": []
          },
          {
            "region": "et-tigray-ethiopian-highlands-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 97,
            "towns": [
              "Sheraro",
              "May Cadera",
              "Abala",
              "Adebaye"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 0.83,
            "refugees": 4.8,
            "cause": "Гибель военных и мирных жителей, бегство из районов боёв."
          },
          {
            "country": "russia",
            "deaths": 0.64,
            "refugees": 0,
            "cause": "Потери российских войск в боях в Украине."
          },
          {
            "country": "yemen",
            "deaths": 0.26,
            "refugees": 0.28,
            "cause": "Бои и нехватка продовольствия в осаждённых районах."
          },
          {
            "country": "saudi-arabia",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Потери саудовских войск в Йемене."
          },
          {
            "country": "syria",
            "deaths": 0.11,
            "refugees": 0.52,
            "cause": "Боевые потери и перемещение жителей на севере Сирии."
          },
          {
            "country": "turkey",
            "deaths": 0.02,
            "refugees": 0,
            "cause": "Потери турецких войск в Сирии."
          },
          {
            "country": "ethiopia",
            "deaths": 0.31,
            "refugees": 0.38,
            "cause": "Боевые потери и гибель мирных жителей на фоне нехватки продовольствия и лекарств."
          },
          {
            "country": "eritrea",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Потери эритрейских войск в боях в Тыграе."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 0.64,
            "wounded": 1.58
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.38,
            "wounded": 0.95
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.04,
            "wounded": 0.11
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.01,
            "wounded": 0.02
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.03,
            "wounded": 0.08
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.04,
            "wounded": 0.12
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.04,
            "wounded": 0.1
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 10
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 9
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 14
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 2
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 5
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 14
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 22
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 28
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 2
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 9
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "inflation": 11
          },
          {
            "country": "turkey",
            "inflation": 63.5
          }
        ],
        "politics": {
          "unrest": 22,
          "parties": [
            {
              "party": "Слуга народа",
              "support": 59.5
            },
            {
              "party": "Европейская солидарность",
              "support": 16.3
            },
            {
              "party": "Батькивщина",
              "support": 10.2
            },
            {
              "party": "Голос",
              "support": 5.7
            },
            {
              "party": "Платформа за жизнь и мир",
              "support": 3.8
            },
            {
              "party": "За будущее",
              "support": 2.3
            },
            {
              "party": "Доверие",
              "support": 1.1
            },
            {
              "party": "Восстановление Украины",
              "support": 1.1
            }
          ],
          "removed": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Yermak put the General Staff first on the president's agenda; the coalition retained its 282 seats and no new legislation was put to a vote.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Naiev's Second Army held Kyiv and Syrskyi's First Army held Chernihiv, but Russian attacks continued and neither army drove the attackers back; Mariupol remained Ukrainian-held and Kherson Russian-held.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "In Russian-held areas, home to 18.1% of the population, patients missed treatment because medicine and transport were scarce; with unemployment at 12.5%, job centres in cities receiving evacuees ran short of temporary placements as local prices edged up.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov kept his Russia networks working, while Monastyrskyi continued monitoring opposition offices without any change in their legal status.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Marchenko left the budget unchanged as Japanese lenders demanded higher yields, Turkish pay and savings lost purchasing power, and financing gaps in Syria, Libya and North Korea delayed public payments.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Svyrydenko kept factory shifts, supplies and deliveries on the existing schedule.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov kept the research allocations unchanged while considering a larger share for communications.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Embassies stayed on routine duties as Sweden and Finland began informal NATO consultations, 1,400 of Turkey's 3,400 draft no-shows fled to Iran, and unrest and lost hope drove 2,300 Ethiopians to the United States.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.12,
            "kind": "arms",
            "note": "На неделе поступила очередная партия вооружений; поставки помогли удержать рубежи, но не позволили отбросить противника."
          },
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.05,
            "kind": "aid",
            "note": "Получен транш финансовой помощи на текущие гражданские расходы."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.025,
            "kind": "arms",
            "note": "Получена очередная партия вооружений по действующей программе помощи."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.02,
            "kind": "aid",
            "note": "Перечислен транш на поддержание работы гражданских служб."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.015,
            "kind": "arms",
            "note": "Польша передала очередную партию вооружений."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.005,
            "kind": "aid",
            "note": "Получена финансовая помощь на нужды общин, принимающих переселенцев."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "uk": {
      "story": {
        "headline": "Під Києвом російські війська відступили на окремих ділянках, під Черніговом рубіж не змінився",
        "narrative": "17–24 березня українські війська контратакували під Києвом і Черніговом. На північний захід від столиці російські підрозділи відступили з кількох передових позицій, але 2-га армія Сергія Наєва не змогла відкинути їх від міста. Київ і селище Гостомель утримує Україна; за Бучу й аеродром у Гостомелі тривають бої. Під Черніговом 1-ша армія Олександра Сирського втримала свій рубіж, але російські війська не відступили. Чернігів і Славутич під українським контролем, Новгород-Сіверський і Тростянець – під російським. На інших ділянках українські армії втримали свої рубежі.\n\nПід окупацією живе 15,7% населення України. У захоплених громадах довкола Чорнобиля зриви постачання залишили частину пацієнтів без ліків для тривалого лікування. За безробіття у 12,2% переселенці в приймаючих громадах дедалі частіше погоджуються на тимчасові підробітки, бо постійних вакансій бракує. Сергій Марченко збільшив річне фінансування промисловості на 40 млн доларів, а Юлія Свириденко збільшила частку важкої промисловості у виробничих планах на один відсотковий пункт. Ці рішення не дали негайного полегшення на ринку праці.\n\nСША, Велика Британія та Польща цього тижня надіслали чергові партії озброєння й переказали фінансову допомогу, яка поповнила українські резерви. Фінські та шведські дипломати продовжили консультації з членами НАТО щодо можливого вступу; рішення про членство ще немає.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Під Києвом росіяни відступили з кількох позицій, але під Черніговом не відступили; щоб відкинути їх від обох міст, українським військам забракло сил за збереженої чисельної переваги противника."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Під Києвом російські війська відступили з кількох позицій, під Черніговом рубіж не змінився",
            "body": "Унаслідок української контратаки російські підрозділи залишили кілька передових позицій на північний захід від столиці, але 2-га армія Сергія Наєва не змогла відкинути їх від міста. Київ і селище Гостомель залишилися під українським контролем; бої за Бучу й Гостомельський аеродром тривали. Під Черніговом 1-ша армія Олександра Сирського втримала рубіж, але не змусила противника відступити: Чернігів і Славутич залишилися під українським контролем, а Новгород-Сіверський – під російським.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "На інших ділянках українські війська втримали рубежі",
            "body": "Від Сумщини до Приазов’я російські атаки не прорвали української оборони. Суми й Охтирка залишилися під українським контролем, а Тростянець – під російським.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "В окупованих громадах довкола Чорнобиля бракує ліків",
            "body": "Під російською окупацією живе 15,7% населення України. Через перебої з постачанням частина пацієнтів у громадах довкола Чорнобиля залишилася без препаратів, які їм потрібно приймати регулярно.",
            "kind": "other",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Уряд збільшив фінансування промисловості",
            "body": "Сергій Марченко збільшив річне фінансування промисловості на 40 млн доларів, а Юлія Свириденко підвищила частку важкої промисловості у виробничих планах на один відсотковий пункт. Негайного полегшення на ринку праці це не дало: за безробіття у 12,2% переселенці в приймаючих громадах дедалі частіше погоджуються на тимчасові підробітки, бо постійних вакансій бракує.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "США, Велика Британія та Польща надіслали чергову допомогу Україні",
            "body": "Усі три країни цього тижня надіслали чергові партії озброєння. Їхні фінансові перекази поповнили українські резерви.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Фінляндія та Швеція продовжили консультації з членами НАТО",
            "body": "Фінські та шведські дипломати з’ясовували, чи готові союзники підтримати можливий вступ їхніх країн. Рішення про членство жодної з них не ухвалено.",
            "kind": "diplomacy",
            "countries": [
              "finland",
              "sweden"
            ]
          },
          {
            "title": "Анкара й Дамаск зважують можливість переговорів",
            "body": "На тлі затяжних боїв і незмінного рубежу біля Манбіджа обидва уряди непублічно обмірковують, чи варто запитати іншу сторону про умови миру. Сербія передає попередні сигнали й пропонує Белград як місце можливої зустрічі, але сторони ще не домовилися про переговори.",
            "kind": "diplomacy",
            "countries": [
              "turkey",
              "syria",
              "serbia",
              "sdf"
            ]
          },
          {
            "title": "Урядові сили Ємену просунулися в Сааді",
            "body": "Єменські урядові сили за підтримки коаліції відтіснили хуситів на кількох ділянках у Сааді. Жодне велике місто не перейшло під інший контроль.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "saudi-arabia",
              "stc"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-kyiv-2",
            "to": "ukraine",
            "mode": "contest",
            "share": 87,
            "towns": [
              "Kyiv",
              "Vyshneve",
              "Bilychi",
              "Vyshhorod",
              "Sofiivska Borschahivka",
              "Kotsyubynske",
              "Hostomel",
              "Bortnychi",
              "Svyatopetrivske"
            ]
          },
          {
            "region": "ye-sa-dah",
            "to": "yemen",
            "mode": "contest",
            "share": 66,
            "towns": []
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 0.96,
            "refugees": 6.1,
            "to": "poland",
            "cause": "Бойові дії, обстріли й облоги."
          },
          {
            "country": "russia",
            "deaths": 0.76,
            "refugees": 0,
            "cause": "Втрати військових у боях в Україні."
          },
          {
            "country": "yemen",
            "deaths": 0.13,
            "refugees": 0.31,
            "cause": "Бої й переміщення мирних мешканців у Сааді."
          },
          {
            "country": "syria",
            "deaths": 0.03,
            "refugees": 0.12,
            "cause": "Бойові дії поблизу Манбіджа."
          },
          {
            "country": "turkey",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Втрати військових поблизу Манбіджа."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 0.76,
            "wounded": 1.92
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.39,
            "wounded": 1.08
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.05,
            "wounded": 0.13
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "yemeni-civil-war",
            "country": "stc",
            "killed": 0,
            "wounded": 0.01
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0,
            "wounded": 0.01
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.01,
            "wounded": 0.02
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0,
            "wounded": 0.01
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "ukraine",
              "kind": "rifles",
              "lost": 3
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 7
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 8
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 15
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 1
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 6
            },
            {
              "country": "russia",
              "kind": "rifles",
              "lost": 4
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 11
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 16
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 27
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 10
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "unemployment": 12.3
          },
          {
            "country": "japan",
            "growth": 1.8
          },
          {
            "country": "turkey",
            "inflation": 63.5
          },
          {
            "country": "syria",
            "inflation": 72.4
          },
          {
            "country": "libya",
            "inflation": 9.1
          },
          {
            "country": "north-korea",
            "inflation": 14.2
          }
        ],
        "politics": {
          "unrest": 22,
          "loyalty": {
            "army": 96
          },
          "parties": [
            {
              "party": "Слуга народу",
              "support": 60
            },
            {
              "party": "Європейська солідарність",
              "support": 16
            },
            {
              "party": "Батьківщина",
              "support": 10.3
            },
            {
              "party": "Голос",
              "support": 5.7
            },
            {
              "party": "Платформа за життя та мир",
              "support": 3.6
            },
            {
              "party": "За майбутнє",
              "support": 2.3
            },
            {
              "party": "Довіра",
              "support": 1.1
            },
            {
              "party": "Відновлення України",
              "support": 1
            }
          ],
          "removed": [],
          "named": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Andriy Yermak put the military briefing first on the president’s agenda.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Russian forces withdrew from several positions northwest of Kyiv, but were not driven away from either city; Chernihiv’s line held, and fighting continued for Bucha and Hostomel airfield.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "Unemployment edged up as displaced people struggled to find permanent work, and supply failures left some patients near occupied Chornobyl without their regular medication.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Allied transfers added $270 million to reserves, while Serhiy Marchenko raised annual industry funding by $40 million without an immediate effect on hiring.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Yuliia Svyrydenko raised heavy industry’s share of production plans by one percentage point to 40%.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Finnish and Swedish consultations with NATO members continued without a membership decision.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.2,
            "kind": "aid",
            "note": "Кошти надійшли цього тижня й поповнили державні резерви."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.05,
            "kind": "aid",
            "note": "Переказ зараховано до державних резервів."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.02,
            "kind": "aid",
            "note": "Польська фінансова допомога надійшла цього тижня."
          },
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.15,
            "kind": "arms",
            "note": "Вартість доставленої партії озброєння; до грошових резервів її не зараховано."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.04,
            "kind": "arms",
            "note": "Чергову британську партію озброєння доставлено цього тижня."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.03,
            "kind": "arms",
            "note": "Чергову польську партію озброєння доставлено цього тижня."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "en": {
      "story": {
        "headline": "Ukraine gains ground at Irpin but cannot push Russia back from Chernihiv",
        "narrative": "By 24 March, Ukrainian forces had regained several blocks on the outskirts of Irpin, giving Kyiv a small gain but not forcing a wider Russian retreat. Ukraine held Kyiv, central Irpin and Makariv; Russia still held Bucha and Hostomel airfield. At Chernihiv, Oleksandr Syrskyi’s 1st Army held its line under renewed Russian attacks but gained no ground. Chernihiv and Slavutych remained Ukrainian, while Novhorod-Siverskyi stayed in Russian hands. No major town changed hands elsewhere.\n\nNearly 16 percent of Ukrainians now lived under occupation. Reception centres in western Ukraine reported that families arriving from occupied towns needed help replacing prescriptions and restoring access to pension payments. Russia reported the names of Ukrainian prisoners through the Red Cross; about 3,800 soldiers remained in Russian custody. Washington, London and Warsaw continued arms deliveries and provided about $360 million in financial support between them. Swedish and Finnish envoys sounded out NATO members, but neither country joined the alliance.\n\nIn Kyiv, Andrii Yermak put the general staff’s reports first on the president’s agenda. Serhii Marchenko added $40 million a year to industry funding, Yulia Svyrydenko shifted another percentage point toward heavy industry, and Mykhailo Fedorov shifted one point of research funding toward science. The Interior Ministry kept watch on opposition offices, while military intelligence monitored senior officers and influential business figures.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Ukraine gained ground at Irpin but held rather than advanced at Chernihiv; a wider rollback would require more combat strength than Ukraine could bring to bear this week."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Ukraine regains several blocks at Irpin but holds at Chernihiv",
            "body": "Ukrainian forces regained several blocks on the outskirts of Irpin without forcing a wider Russian retreat; central Irpin, Makariv and Kyiv remained Ukrainian, while Russia kept Bucha and Hostomel airfield. Oleksandr Syrskyi’s 1st Army held its line against renewed attacks near Chernihiv but gained no ground: Chernihiv and Slavutych remained Ukrainian, Novhorod-Siverskyi stayed in Russian hands, and no major town changed hands elsewhere.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Displaced families seek medicine and pension access",
            "body": "Nearly 16 percent of Ukrainians lived under occupation, and reception centres in western Ukraine reported that families arriving from occupied towns needed replacement prescriptions and help restoring access to pension payments. Russia passed names of Ukrainian prisoners to the Red Cross; about 3,800 Ukrainian soldiers remained in Russian custody.",
            "kind": "other",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Washington, London and Warsaw sustain aid to Ukraine",
            "body": "The United States, United Kingdom and Poland continued arms deliveries and together provided about $360 million in financial support during the week. Washington accounted for most of the funding.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Kyiv shifts funding toward heavy industry and science",
            "body": "Andrii Yermak put the general staff’s reports first on President Zelenskyy’s agenda. Serhii Marchenko raised annual industry funding by $40 million, Yulia Svyrydenko shifted another percentage point of industry funding toward heavy industry, and Mykhailo Fedorov shifted one percentage point of research funding toward science.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Wartime monitoring continues in Kyiv",
            "body": "The Interior Ministry kept watch on opposition offices. Military intelligence separately monitored senior officers and influential business figures.",
            "kind": "politics",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Sweden and Finland sound out NATO members",
            "body": "Swedish and Finnish envoys consulted NATO governments about the prospects for membership. Neither country joined the alliance this week.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland"
            ]
          },
          {
            "title": "Serbia explores talks between Turkey and Syria",
            "body": "Serbian envoys made discreet contacts with Ankara and Damascus about possible talks in Belgrade, as both governments privately weighed whether to seek terms after years of fighting. Neither committed to a conference, and the fighting around Manbij brought no appreciable change in control.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria",
              "sdf"
            ]
          },
          {
            "title": "Houthi forces lose ground in northern Yemen",
            "body": "Yemeni government forces made limited gains in Al Jawf and Sa’dah, reducing the ground held there by the Houthis. Control of Sana’a and the Red Sea port of Al Hudaydah did not change.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "saudi-arabia"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-kyiv-2",
            "to": "ukraine",
            "mode": "contest",
            "share": 82,
            "towns": [
              "Irpin",
              "Makariv"
            ]
          },
          {
            "region": "ua-chernihiv",
            "to": "russia",
            "mode": "contest",
            "share": 21,
            "towns": [
              "Novhorod-Siverskyi"
            ]
          },
          {
            "region": "ye-al-jawf",
            "to": "houthis",
            "mode": "contest",
            "share": 3,
            "towns": []
          },
          {
            "region": "ye-sa-dah",
            "to": "houthis",
            "mode": "contest",
            "share": 33,
            "towns": []
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 0.79,
            "refugees": 0,
            "cause": "Military and civilian deaths from fighting, shelling and sieges."
          },
          {
            "country": "russia",
            "deaths": 0.81,
            "refugees": 0,
            "cause": "Military deaths in Ukraine."
          },
          {
            "country": "yemen",
            "deaths": 0.08,
            "refugees": 0,
            "cause": "Combat deaths and civilian deaths in northern Yemen."
          },
          {
            "country": "turkey",
            "deaths": 0.002,
            "refugees": 0,
            "cause": "Military deaths near Manbij."
          },
          {
            "country": "syria",
            "deaths": 0.006,
            "refugees": 0,
            "cause": "Combatant and civilian deaths near Manbij."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 0.81,
            "wounded": 1.76
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.47,
            "wounded": 1.05
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.03,
            "wounded": 0.09
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0,
            "wounded": 0.01
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.002,
            "wounded": 0.008
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.004,
            "wounded": 0.012
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 19
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 27
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 12
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 9
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 11
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 17
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 11
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 7
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "unemployment": 10.5,
            "revenue": 30.15
          },
          {
            "country": "turkey",
            "inflation": 63.2
          }
        ],
        "politics": {
          "unrest": 21,
          "loyalty": {
            "army": 95
          },
          "parties": [
            {
              "party": "Servant of the People",
              "support": 60.5
            },
            {
              "party": "European Solidarity",
              "support": 16
            },
            {
              "party": "Batkivshchyna",
              "support": 9.9
            },
            {
              "party": "Holos",
              "support": 5.6
            },
            {
              "party": "Platform for Life and Peace",
              "support": 3.5
            },
            {
              "party": "For the Future",
              "support": 2.3
            },
            {
              "party": "Dovira",
              "support": 1.1
            },
            {
              "party": "Restoration of Ukraine",
              "support": 1.1
            }
          ],
          "removed": [],
          "plots": [
            {
              "title": "Russian agents in the security services",
              "by": "Russia's FSB",
              "kind": "sabotage",
              "strength": 25,
              "known": true,
              "outcome": "active"
            }
          ]
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Yermak put the general staff's reports first on the president's agenda; the Rada majority held, though pension delays gave Batkivshchyna's demands for relief more traction.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Ukraine regained several blocks on Irpin's outskirts and held Kyiv, central Irpin and Makariv, but Russia held Bucha and Hostomel airfield. Ukraine held Chernihiv and Slavutych without advancing; Novhorod-Siverskyi stayed in Russian hands.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "With 15.9% of Ukrainians under occupation, western reception centres reported trouble replacing prescriptions and restoring pension payments. The ministry kept opposition offices under watch.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov kept watch on senior officers and influential business figures; the known Russian sabotage network remained active but did not strike this week.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Interrupted tax remittances from occupied towns lowered revenue, and Marchenko added $40 million a year to industry funding. Japan faced higher borrowing costs, while financing gaps squeezed public services in Libya, Syria and North Korea.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Svyrydenko shifted one more percentage point of industrial output toward heavy industry; the change did not ease this week's shortages of consumer goods.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov shifted one percentage point of research funding toward science.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Kuleba kept the embassies at their usual work as US, British and Polish arms deliveries continued and Sweden and Finland sounded out NATO members without joining. Russia reported the names of about 3,800 Ukrainian prisoners through the Red Cross.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Turkey's rising prices eroded pay and savings; 3,400 men missed the call-up, including 1,400 who fled to Iran, and families of 500 troops held by Syria still had no word. Unrest and lost hope drove 4,600 Ethiopians to the United States.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.25,
            "kind": "grant",
            "note": "Washington paid $250 million in wartime financial support."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.075,
            "kind": "grant",
            "note": "London paid $75 million in wartime financial support."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.035,
            "kind": "grant",
            "note": "Warsaw paid $35 million in wartime financial support."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    }
  },
  "4:donbas": {
    "ru": {
      "story": {
        "headline": "Украина усилила оборону Донбасса, но не создала новый резерв",
        "narrative": "К 24 марта Генштаб частично выполнил приказ об усилении Донбасса. Части, обороняющие Краматорск и Лисичанск, получили пополнение и запасные части для ремонта техники. Это позволило восполнить часть потерь, но отдельного резерва не создали: свободных подготовленных частей не хватило, а снимать войска с других направлений правительство не стало. Украинские армии удержали рубежи, в том числе у Мариуполя. Ни один крупный город за неделю не сменил хозяина: Киев и Мариуполь остаются под контролем Украины, Херсон – под контролем России. Украинская разведка пока не подтвердила крупной переброски российских войск в Донбасс.\n\nПри безработице в 12,5% центры занятости в городах, принимающих переселенцев, сообщают, что временных вакансий не хватает даже на тех, кто записался в начале недели. В районах под российским контролем, где живёт 18,1% населения страны, перебои со связью уже сказываются на выплатах: часть общин не смогла передать обновлённые списки получателей помощи. Сергей Марченко оставил бюджет без изменений.\n\nСША, Великобритания и Польша продолжили поставки вооружений; за неделю от трёх стран поступило около 360 млн долларов финансовой помощи. Шведские и финские дипломаты начали выяснять позиции стран НАТО по вопросу вступления; до решения дело не дошло. По дипломатическим каналам в Киеве узнали, что Анкара и Дамаск по отдельности обсуждают возможность запросить условия мира, а Сербия предложила Белград как место встречи. Переговоры там ещё не начались.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Части у Краматорска и Лисичанска пополнили людьми и запасными частями, но для создания отдельного резерва нужны дополнительные подготовленные подразделения."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Украина усилила оборону Донбасса, но не создала новый резерв",
            "body": "К 24 марта части у Краматорска и Лисичанска получили пополнение и запчасти для ремонта техники. Приказ выполнили частично: подготовленных подразделений для отдельного резерва не хватило, а с других направлений войска не снимали. Украинская разведка не подтвердила крупной переброски российских войск в Донбасс.",
            "kind": "military",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Киев и Мариуполь остались под контролем Украины",
            "body": "Украинские армии удержали рубежи на всех направлениях, в том числе у Мариуполя. Ни один крупный город за неделю не сменил хозяина: российские войска по-прежнему контролируют Херсон. Россия не повышала уровень ядерной готовности и не выступала с ядерными угрозами.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Переселенцам не хватает временной работы",
            "body": "При безработице в 12,5% центрам занятости в городах, принимающих переселенцев, не хватило временных вакансий даже для тех, кто зарегистрировался в начале недели. На территориях под российским контролем, где живёт 18,1% населения Украины, перебои со связью помешали части общин передать обновлённые списки получателей помощи. Министр финансов Сергей Марченко оставил бюджет без изменений.",
            "kind": "economy",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "США, Великобритания и Польша продолжили помощь Украине",
            "body": "Все три страны продолжили поставки вооружений. За неделю от них поступило около 360 млн долларов финансовой помощи.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Швеция и Финляндия начали консультации о вступлении в НАТО",
            "body": "Шведские и финские дипломаты выясняют, как члены НАТО отнесутся к возможному вступлению двух стран. Ни Стокгольм, ни Хельсинки пока не приняли решения о подаче заявки.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland"
            ]
          },
          {
            "title": "Сербия предложила Белград для переговоров Анкары и Дамаска",
            "body": "По дипломатическим сведениям, полученным в Киеве, Анкара и Дамаск по отдельности обсуждают, стоит ли запросить условия мира: обе стороны устали от затяжной войны. Сербские посредники передали предложение о встрече в Белграде, но переговоры ещё не начались. Тем временем Сирийские демократические силы заняли небольшой участок в районе Манбиджа, не изменив контроля над городами.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria",
              "sdf",
              "ukraine"
            ]
          },
          {
            "title": "Правительственные силы Йемена продвинулись в Эль-Джауфе",
            "body": "Подразделения международно признанного правительства вернули часть территории в Эль-Джауфе. Хуситы сохранили контроль над Саной, и бои в Эль-Джауфе не изменили положения в столице.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "stc",
              "saudi-arabia"
            ]
          },
          {
            "title": "Федеральные войска Эфиопии продвинулись в Тыграе",
            "body": "По поступившим сообщениям, федеральные силы вернули большую часть участка нагорья, который ещё удерживали силы Тыграя. Мэкэле остался под контролем регионального правительства, а перебои с доставкой продовольствия сохранялись.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "sy-aleppo-manbij",
            "to": "sdf",
            "mode": "contest",
            "share": 52,
            "towns": [
              "Manbij",
              "Kabbasin",
              "Jarābulus"
            ]
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 71,
            "towns": []
          },
          {
            "region": "et-tigray-ethiopian-highlands-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 98,
            "towns": [
              "Sheraro",
              "May Cadera",
              "Abala",
              "Adebaye"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 0.99,
            "refugees": 6.2,
            "to": "poland",
            "cause": "Боевые действия, обстрелы и осада."
          },
          {
            "country": "russia",
            "deaths": 0.82,
            "refugees": 0,
            "cause": "Потери российских войск в Украине."
          },
          {
            "country": "yemen",
            "deaths": 0.24,
            "refugees": 0.8,
            "cause": "Бои и нехватка продовольствия."
          },
          {
            "country": "saudi-arabia",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Потери среди военнослужащих в Йемене."
          },
          {
            "country": "syria",
            "deaths": 0.14,
            "refugees": 0.9,
            "cause": "Бои в районе Манбиджа и прилегающих районах."
          },
          {
            "country": "turkey",
            "deaths": 0.02,
            "refugees": 0,
            "cause": "Потери турецких войск в Сирии."
          },
          {
            "country": "ethiopia",
            "deaths": 0.37,
            "refugees": 0.7,
            "cause": "Бои и нехватка продовольствия в Тыграе."
          },
          {
            "country": "eritrea",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Потери среди военнослужащих в Тыграе."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 0.82,
            "wounded": 1.97
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.46,
            "wounded": 1.17
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.05,
            "wounded": 0.14
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.03,
            "wounded": 0.08
          },
          {
            "war": "yemeni-civil-war",
            "country": "stc",
            "killed": 0,
            "wounded": 0.01
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.01,
            "wounded": 0.02
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.02,
            "wounded": 0.04
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.05,
            "wounded": 0.12
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.04,
            "wounded": 0.11
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 11
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 9
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 15
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 2
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 5
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 16
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 21
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 29
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 2
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 8
            },
            {
              "country": "houthis",
              "kind": "artillery",
              "lost": 2
            },
            {
              "country": "turkey",
              "kind": "ifv",
              "lost": 1
            },
            {
              "country": "sdf",
              "kind": "artillery",
              "lost": 1
            },
            {
              "country": "ethiopia",
              "kind": "ifv",
              "lost": 1
            },
            {
              "country": "tigray",
              "kind": "artillery",
              "lost": 2
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "growth": 2.9
          },
          {
            "country": "turkey",
            "inflation": 63.2
          },
          {
            "country": "syria",
            "inflation": 0
          }
        ],
        "politics": {
          "unrest": 22,
          "parties": [
            {
              "party": "Слуга народа",
              "support": 59.5
            },
            {
              "party": "Батькивщина",
              "support": 10.2
            },
            {
              "party": "Голос",
              "support": 5.8
            }
          ],
          "removed": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Andriy Yermak put the General Staff briefing first on the president's agenda.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Units near Kramatorsk and Lysychansk received replacements and spare parts, partly making up losses, but there were too few trained units to form a separate reserve without drawing from other fronts; Kyiv and Mariupol remained under Ukrainian control and Kherson under Russian control.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Kyrylo Budanov kept intelligence networks in Russia at work, but a major Russian redeployment to the Donbas was not confirmed.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "The ministry continued monitoring opposition offices, while communications failures in occupied communities delayed aid payments because updated recipient lists could not be sent.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Yuliia Svyrydenko kept plant shifts and deliveries on schedule, but job centres in cities hosting displaced people ran out of temporary openings before clearing their waiting lists, even with unemployment at 12.5%.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Serhiy Marchenko left the budget unchanged. Lenders sought higher yields in Japan; cash shortages delayed payments to public suppliers in Syria and Libya and squeezed civilian procurement in North Korea.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Embassies kept to routine work as Sweden and Finland sounded out NATO members without a decision; Ankara and Damascus separately considered asking for peace terms, and Serbia offered Belgrade as a venue, but no talks opened.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Mykhailo Fedorov left research allocations unchanged and still favoured a larger share for communications.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.2,
            "kind": "aid",
            "note": "Выплаченная за неделю доля США в финансовой помощи трёх стран на общую сумму около 360 млн долларов."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.1,
            "kind": "aid",
            "note": "Выплаченная за неделю доля Великобритании в общей финансовой помощи."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.06,
            "kind": "aid",
            "note": "Выплаченная за неделю доля Польши в общей финансовой помощи."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [
          {
            "title": "Митинг против роста цен в Стамбуле",
            "stage": "rally",
            "size": 0.8,
            "where": [],
            "demands": "Повысить зарплаты вслед за ценами и помочь семьям оплачивать продукты и коммунальные услуги.",
            "by": "Местные профсоюзные активисты",
            "country": "turkey",
            "support": 29,
            "organisation": 24,
            "outcome": "active"
          }
        ],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "uk": {
      "story": {
        "headline": "Україна частково посилила оборону Донбасу й утримала Краматорськ, Лисичанськ і Маріуполь",
        "narrative": "До 24 березня Генеральний штаб частково посилив оборону Донбасу. Поповнення надійшло, але його вистачило лише на зміцнення наявних позицій, а не на створення окремого резерву. Під російськими атаками українські війська втримали Краматорськ, Лисичанськ і Маріуполь. Донецьк і Луганськ залишилися під контролем підконтрольних Москві формувань. За тиждень українська розвідка не підтвердила великого перекидання російських військ на Донбас.\n\nПід окупацією вже живуть 15,7% населення України. У захоплених громадах довкола Чорнобиля перебої з ліками змушують родини шукати препарати для хронічно хворих через волонтерів. У громадах, що приймають переселенців, за безробіття у 12,2% людям дедалі важче знайти постійну роботу, тож більше сімей звертаються по допомогу з житлом і харчами. Сергій Марченко додав 40 млн доларів до річного фінансування промисловості, а Юлія Свириденко збільшила частку важкої промисловості у виробничих планах на один відсотковий пункт. Негайного полегшення на ринку праці це не дало.\n\nСША, Велика Британія та Польща цього тижня надали Україні озброєння на суму близько 830 млн доларів і переказали близько 360 млн доларів фінансової допомоги. Фінляндія та Швеція через дипломатичні канали з’ясовували, чи підтримають члени НАТО їхній можливий вступ; рішення про вступ не ухвалено.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Оборону Донбасу посилили, але для створення окремого резерву забракло підготовленого поповнення."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Україна частково посилила оборону Донбасу й утримала Краматорськ, Лисичанськ і Маріуполь",
            "body": "До 24 березня підготовленого поповнення вистачило, щоб зміцнити наявні позиції, але не щоб створити окремий резерв. Українські війська втримали всі три міста під російськими атаками, а Донецьк і Луганськ залишилися під контролем підпорядкованих Москві формувань. Українська розвідка за тиждень не підтвердила масштабного перекидання російських військ на Донбас.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Українські війська утримали позиції на інших ділянках фронту",
            "body": "Російські атаки тривали, але українські війська втримали свої рубежі біля Києва, Чернігова, Сум, Конотопа, Харкова, Куп’янська та Генічеська. Жодне з цих міст за тиждень не перейшло під російський контроль.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Громадам довкола Чорнобиля бракує ліків",
            "body": "Під окупацією живуть 15,7% населення України. У захоплених громадах довкола Чорнобиля родини через волонтерів шукають ліки для людей із хронічними захворюваннями.",
            "kind": "other",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Уряд збільшив фінансування промисловості",
            "body": "Сергій Марченко додав 40 млн доларів до річного фінансування промисловості, а Юлія Свириденко збільшила частку важкої промисловості у виробничих планах на один відсотковий пункт. Негайного полегшення це не дало: за безробіття у 12,2% більше родин у громадах, які приймають переселенців, зверталися по допомогу з житлом і харчами.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "США, Велика Британія та Польща продовжили допомогу Україні",
            "body": "За тиждень три країни надали Україні озброєння приблизно на 830 млн доларів. Окремо вони переказали близько 360 млн доларів фінансової допомоги.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Фінляндія та Швеція з’ясовують позиції членів НАТО",
            "body": "Фінські та шведські дипломати окремо з’ясовували, чи підтримають члени НАТО їхній можливий вступ. Рішення про вступ не ухвалено.",
            "kind": "diplomacy",
            "countries": [
              "finland",
              "sweden"
            ]
          },
          {
            "title": "Анкара й Дамаск окремо зважують можливість переговорів",
            "body": "Біля Манбіджа лінія зіткнення майже не змінилася, а втома від війни спонукала Анкару й Дамаск окремо та непублічно зважувати, чи варто запитувати про умови миру. Сербія підтримувала контакти з обома сторонами й запропонувала Белград як місце можливої зустрічі, але конференція не відбулася.",
            "kind": "diplomacy",
            "countries": [
              "turkey",
              "syria",
              "sdf",
              "serbia"
            ]
          },
          {
            "title": "Урядові сили просунулися в Сааді",
            "body": "Урядові сили Ємену відтіснили хуситів на частині фронту в Сааді, не встановивши контролю над усією місцевістю. Хусити зберегли контроль над Саною, а бойові дії тривали.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "saudi-arabia"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ye-sa-dah",
            "to": "yemen",
            "mode": "contest",
            "share": 62
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 0.98,
            "refugees": 6.5,
            "cause": "Бойові дії, обстріли й облоги."
          },
          {
            "country": "russia",
            "deaths": 0.8,
            "refugees": 0,
            "cause": "Загибель військових у боях в Україні."
          },
          {
            "country": "yemen",
            "deaths": 0.1,
            "refugees": 0.3,
            "cause": "Бойові дії та нестача життєво необхідних запасів."
          },
          {
            "country": "saudi-arabia",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Загибель військових у боях у Ємені."
          },
          {
            "country": "syria",
            "deaths": 0.06,
            "refugees": 0.25,
            "cause": "Бойові дії поблизу Манбіджа."
          },
          {
            "country": "turkey",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Загибель військових у боях у Сирії."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 0.8,
            "wounded": 2.1
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.45,
            "wounded": 1.25
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.05,
            "wounded": 0.14
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.02,
            "wounded": 0.06
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.01,
            "wounded": 0.02
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 7
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 9
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 14
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 5
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 12
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 18
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 27
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 9
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "inflation": 12.1
          },
          {
            "country": "turkey",
            "inflation": 63.1
          }
        ],
        "politics": {
          "unrest": 23,
          "parties": [
            {
              "party": "Слуга народу",
              "support": 59.9
            },
            {
              "party": "Європейська солідарність",
              "support": 16
            },
            {
              "party": "Батьківщина",
              "support": 10.4
            },
            {
              "party": "Голос",
              "support": 5.7
            },
            {
              "party": "Платформа за життя та мир",
              "support": 3.6
            },
            {
              "party": "За майбутнє",
              "support": 2.3
            },
            {
              "party": "Довіра",
              "support": 1.1
            },
            {
              "party": "Відновлення України",
              "support": 1
            }
          ],
          "removed": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Yermak put the General Staff first on the president’s agenda, while municipalities hosting displaced families reported more requests for food and housing as unemployment held at 12.2%.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Ukraine partly reinforced its existing positions but lacked trained personnel for a separate reserve; Kramatorsk, Lysychansk and Mariupol held, while Donetsk and Luhansk remained under Moscow-backed control.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Intelligence did not confirm a major Russian redeployment to Donbas this week.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "With 15.7% of Ukrainians living under occupation, families in occupied communities around Chornobyl relied on volunteers to find medicines for chronic conditions.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Marchenko added $40 million to annual industry funding without immediate relief for job seekers, while higher borrowing costs in Japan led firms to defer some investment.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Svyrydenko shifted production plans one percentage point toward heavy industry, while budget shortfalls delayed supplier payments in Syria and Libya and forced North Korea to defer civilian purchases.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "Finland and Sweden sounded out NATO members without deciding to join, while 3,400 Turkish conscripts failed to report, including 1,400 who fled to Iran, and 4,600 Ethiopians left for the United States.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [
          {
            "name": "Валерій Залужний",
            "sway": "for"
          }
        ],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.65,
            "kind": "arms",
            "note": "Вартість озброєння, переданого США цього тижня."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.12,
            "kind": "arms",
            "note": "Вартість озброєння, переданого Великою Британією цього тижня."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.06,
            "kind": "arms",
            "note": "Вартість озброєння, переданого Польщею цього тижня."
          },
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.25,
            "kind": "grant",
            "note": "Фінансова допомога, переказана США цього тижня."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.06,
            "kind": "grant",
            "note": "Фінансова допомога, переказана Великою Британією цього тижня."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.05,
            "kind": "grant",
            "note": "Фінансова допомога, переказана Польщею цього тижня."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "en": {
      "story": {
        "headline": "Ukraine reinforces the Donbas front without giving up ground",
        "narrative": "By 24 March, Ukraine had strengthened its positions around Lysychansk and Kramatorsk. General Valerii Zaluzhnyi reported that the formations there held their lines under Russian pressure. There was no general Russian shift to the Donbas this week, and attacks continued on other fronts. No major town changed hands: Ukraine held Mariupol and Tokmak, while Russia held Kherson and Melitopol.\n\nWith nearly one in six Ukrainians living under occupation, local officials outside occupied areas began taking reports of missed pension payments from displaced residents. Mariupol’s hospitals reported dwindling medical stocks as shelling interrupted deliveries. In Kyiv, Andrii Yermak put the general staff’s report first on the president’s agenda. Serhii Marchenko raised annual industry funding by $40 million, and Yulia Svyrydenko shifted another percentage point of industrial capacity toward heavy industry.\n\nThe United States, Britain and Poland continued arms deliveries and provided about $360 million in financial support between them. Swedish and Finnish envoys continued sounding out NATO governments about membership, but neither country joined. Russia issued no new nuclear warning and did not raise its nuclear alert.",
        "orders": [
          {
            "n": 1,
            "result": "success",
            "note": "Ukraine reinforced the Donbas front around Lysychansk and Kramatorsk this week while its other formations held their lines."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Ukraine reinforces the Donbas front without giving up ground",
            "body": "By 24 March, General Valerii Zaluzhnyi reported that Ukrainian formations around Lysychansk and Kramatorsk had been reinforced and held their lines under Russian pressure. Russian attacks continued on other fronts without a general shift toward the Donbas. No major town changed hands: Ukraine held Mariupol and Tokmak, while Russia held Kherson and Melitopol.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Mariupol hospitals report dwindling supplies",
            "body": "Shelling interrupted deliveries to Mariupol, and hospitals reported that their medical stocks were running low. With nearly one in six Ukrainians living under occupation, local officials in Ukrainian-held areas began taking reports from displaced residents whose pension payments had stopped.",
            "kind": "war",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Kyiv raises industry funding",
            "body": "Andrii Yermak put the General Staff report first on President Volodymyr Zelenskyy's agenda. Serhii Marchenko raised annual industry funding by $40 million, while Yulia Svyrydenko shifted another percentage point of industrial capacity toward heavy industry.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Allied arms deliveries and financial support continue",
            "body": "The United States, Britain and Poland continued delivering arms to Ukraine and provided about $360 million in financial support between them over the week. Russia issued no new nuclear warning and did not raise its nuclear alert.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland",
              "russia"
            ]
          },
          {
            "title": "Sweden and Finland sound out NATO governments",
            "body": "Swedish and Finnish envoys continued asking NATO governments how they would receive bids for membership. The discussions remained exploratory, and neither country joined the alliance.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland"
            ]
          },
          {
            "title": "Serbia sounds out Ankara and Damascus on talks",
            "body": "Serbian envoys contacted Ankara and Damascus separately about possible talks in Belgrade. Both governments privately weighed asking for terms as the fighting dragged on, but neither committed to a conference and no ceasefire was agreed.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria"
            ]
          },
          {
            "title": "Houthi forces lose ground in northern Yemen",
            "body": "Yemeni government forces reduced the territory held by the Houthis in Al Jawf and Sa'dah, but the Houthis retained their hold on Sana'a. There was no new agreement to complete the stalled redeployments around Hodeidah.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "saudi-arabia"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 98,
            "towns": []
          },
          {
            "region": "ye-sa-dah",
            "to": "yemen",
            "mode": "contest",
            "share": 75,
            "towns": []
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 0.91,
            "refugees": 4.5,
            "to": "poland",
            "cause": "Military and civilian deaths from the fighting and siege conditions; civilians fled across the Polish border."
          },
          {
            "country": "russia",
            "deaths": 1.1,
            "refugees": 0,
            "cause": "Military deaths in Ukraine."
          },
          {
            "country": "yemen",
            "deaths": 0.15,
            "refugees": 0,
            "cause": "Deaths from fighting and siege conditions."
          },
          {
            "country": "syria",
            "deaths": 0.04,
            "refugees": 0,
            "cause": "Military and civilian deaths from fighting in northern Syria."
          },
          {
            "country": "turkey",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Military deaths in northern Syria."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.1,
            "wounded": 2.5
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.55,
            "wounded": 1.35
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.06,
            "wounded": 0.17
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.03,
            "wounded": 0.08
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.015,
            "wounded": 0.04
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.005,
            "wounded": 0.02
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "ukraine",
              "kind": "rifles",
              "lost": 5
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 10
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 8
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 17
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 2
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 6
            },
            {
              "country": "russia",
              "kind": "rifles",
              "lost": 7
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 13
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 19
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 31
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 2
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 11
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "turkey",
            "inflation": 63.1
          }
        ],
        "politics": {
          "unrest": 21,
          "loyalty": {
            "army": 95
          },
          "parties": [
            {
              "party": "Servant of the People",
              "support": 60.7
            },
            {
              "party": "European Solidarity",
              "support": 16
            },
            {
              "party": "Batkivshchyna",
              "support": 9.8
            },
            {
              "party": "Holos",
              "support": 5.6
            },
            {
              "party": "Platform for Life and Peace",
              "support": 3.4
            },
            {
              "party": "For the Future",
              "support": 2.3
            },
            {
              "party": "Dovira",
              "support": 1.1
            },
            {
              "party": "Restoration of Ukraine",
              "support": 1.1
            }
          ],
          "removed": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Andrii Yermak put the general staff's report first on the president's agenda; Mariupol's hospitals reported dwindling medical stocks after shelling interrupted deliveries.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Zaluzhnyi reported that the reinforced positions around Lysychansk and Kramatorsk held, with no general Russian shift to the Donbas; no major town changed hands, and Ukraine still held Mariupol and Tokmak while Russia held Kherson and Melitopol.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "With 15.9% of Ukrainians under occupation, local officials began logging displaced residents' missed pension payments as tax collection remained disrupted in occupied areas; Monastyrskyi continued monitoring opposition offices.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Marchenko used existing budget room to raise annual industry funding by $40 million; abroad, Japan faced higher borrowing costs, Turkish wages and savings lost purchasing power, and large deficits squeezed payments to public suppliers in Syria, Libya and North Korea.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Svyrydenko shifted one more percentage point of industrial capacity toward steel, machinery and arms, leaving less capacity for consumer goods.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov increased science's share of research funding by one percentage point.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "US, British and Polish arms deliveries continued; Swedish and Finnish envoys consulted NATO governments without joining. Russia reported the names of the 3,800 Ukrainian soldiers it held through the Red Cross.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov kept watch on generals and political elites, and Russia issued no new nuclear warning or change in alert. Turkey recorded 3,400 call-up no-shows, including 1,400 who fled to Iran; 4,600 Ethiopians left for the United States amid unrest.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.24,
            "kind": "grant",
            "note": "Financial support disbursed this week, separate from arms deliveries."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.08,
            "kind": "grant",
            "note": "Financial support disbursed this week, separate from arms deliveries."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.04,
            "kind": "grant",
            "note": "Financial support disbursed this week, separate from arms deliveries."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    }
  },
  "4:weapons": {
    "ru": {
      "story": {
        "headline": "Союзники готовы обсуждать поставки артиллерии, но не одобрили танки и дальнобойные ракеты",
        "narrative": "К 24 марта Киев запросил у партнёров артиллерию, танки и ракеты дальнего действия. Вашингтон и Лондон согласились рассмотреть артиллерийскую часть запроса, но не назвали ни объёмов, ни сроков. Варшава поддержала обращение Киева в разговорах с союзниками, не взяв на себя новых обязательств. Решений о передаче танков и дальнобойных ракет за неделю не приняли: партнёры опасаются эскалации. Помощь США, Великобритании и Польши по прежним обязательствам продолжила поступать.\n\nЗалужный доложил президенту, что ни один крупный город за неделю не перешёл из рук в руки. Украина удерживает Киев, Чернигов, Конотоп, Сумы, Харьков и Мариуполь. Под Киевом посёлок Гостомель удерживает Украина, а аэродром и Бучу – Россия. На юге Россия удерживает Херсон, Украина – Новую Каховку, Каховку и Олешки.\n\nВ районах под российским контролем живёт 18,1% населения страны. Из нескольких занятых общин местные службы не смогли подтвердить, что больницы получили лекарства. При безработице в 12,5% центры занятости в городах, принимающих переселенцев, сообщают, что часть соискателей уже вторую неделю не может найти даже временную работу.\n\nШведские и финские дипломаты начали выяснять, как страны НАТО отнесутся к возможному вступлению; решений о членстве нет. По сведениям дипломатических источников, Анкара и Дамаск по отдельности взвешивают, стоит ли запрашивать условия мира. Сербия предложила посредничество и переговоры в Белграде, но до конференции дело пока не дошло.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Запрос передан: США и Великобритания готовы обсуждать артиллерию, но новых поставок не утвердили, а для передачи танков и дальнобойных ракет нужно отдельное согласие партнёров."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "США и Великобритания готовы обсуждать артиллерию, но новых поставок пока не одобрили",
            "body": "Киев запросил у союзников артиллерию, танки и ракеты дальнего действия. Вашингтон и Лондон согласились рассмотреть артиллерийскую часть запроса, не назвав ни объёмов, ни сроков. Варшава поддержала обращение без новых обязательств; решения по танкам и дальнобойным ракетам отложили из-за опасений эскалации, а помощь по прежним обязательствам продолжила поступать из всех трёх стран.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "За неделю ни один крупный город не перешёл из рук в руки",
            "body": "Залужный доложил президенту, что украинские армии удержали свои рубежи; Киев, Чернигов, Конотоп, Сумы, Харьков и Мариуполь остались под контролем Украины. Под Киевом Украина удерживает посёлок Гостомель, а Россия – аэродром и Бучу. На юге Херсон остаётся под российским контролем, Новая Каховка, Каховка и Олешки – под украинским.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Из занятых общин не удаётся получить сведения о поставках лекарств",
            "body": "По оценке украинских властей, в районах под российским контролем живёт 18,1% населения страны. Местные службы в нескольких занятых общинах не смогли подтвердить, что больницы получили лекарства.",
            "kind": "other",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Переселенцам трудно найти даже временную работу",
            "body": "Безработица в Украине составляет 12,5%. Центры занятости в городах, принимающих переселенцев, сообщают, что часть соискателей уже вторую неделю не может найти даже временную работу.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Швеция и Финляндия выясняют позицию стран НАТО",
            "body": "Дипломаты двух стран начали консультации с партнёрами о том, как те отнесутся к возможному вступлению. Решений о членстве ни Стокгольм, ни Хельсинки не приняли.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland"
            ]
          },
          {
            "title": "Белград предложил посредничество Анкаре и Дамаску",
            "body": "По сведениям дипломатических источников, Анкара и Дамаск по отдельности взвешивают, стоит ли запрашивать условия мира: обе стороны устали от войны. Сербия предложила провести переговоры в Белграде, но конференцию пока не созвали.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria"
            ]
          },
          {
            "title": "Правительственные силы Йемена продвинулись в Эль-Джауфе",
            "body": "По поступившим за неделю сообщениям, правительственные силы вернули часть территории в Эль-Джауфе. Хуситы сохраняют контроль над Саной, и местное продвижение не изменило положения в столице.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "saudi-arabia"
            ]
          },
          {
            "title": "Бои в Тыграе не изменили положения в Мэкэле",
            "body": "По неполным сообщениям из Эфиопии, правительственные силы вернули часть территории на Тыграйском нагорье. Мэкэле остаётся под контролем региональных властей, а сведения о положении мирных жителей поступают с перебоями.",
            "kind": "war",
            "countries": [
              "ethiopia",
              "eritrea",
              "tigray"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 72,
            "towns": []
          },
          {
            "region": "et-tigray-ethiopian-highlands-tigray",
            "to": "ethiopia",
            "mode": "contest",
            "share": 96,
            "towns": [
              "Sheraro",
              "May Cadera",
              "Abala",
              "Adebaye"
            ]
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 0.83,
            "wounded": 2.08
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.49,
            "wounded": 1.21
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.06,
            "wounded": 0.15
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.03,
            "wounded": 0.07
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.02,
            "wounded": 0.05
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.04,
            "wounded": 0.1
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "tigray-war",
            "country": "ethiopia",
            "killed": 0.04,
            "wounded": 0.1
          },
          {
            "war": "tigray-war",
            "country": "eritrea",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "tigray-war",
            "country": "tigray",
            "killed": 0.05,
            "wounded": 0.13
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 19
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 25
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 12
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 8
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 10
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 15
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 10
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 2
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 5
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine",
            "growth": 2.8
          },
          {
            "country": "japan",
            "growth": 0.8
          },
          {
            "country": "turkey",
            "inflation": 63.3
          },
          {
            "country": "syria",
            "growth": -3.2
          },
          {
            "country": "libya",
            "growth": -2.1
          },
          {
            "country": "north-korea",
            "growth": -1.1
          }
        ],
        "politics": {
          "unrest": 22,
          "parties": [
            {
              "party": "Слуга народа",
              "support": 59.5
            },
            {
              "party": "Европейская солидарность",
              "support": 16.2
            },
            {
              "party": "Батькивщина",
              "support": 10.3
            },
            {
              "party": "Голос",
              "support": 5.7
            },
            {
              "party": "Платформа за жизнь и мир",
              "support": 3.8
            },
            {
              "party": "За будущее",
              "support": 2.3
            },
            {
              "party": "Доверие",
              "support": 1.1
            },
            {
              "party": "Восстановление Украины",
              "support": 1.1
            }
          ],
          "removed": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "foreign",
            "matter": "Washington and London agreed to discuss artillery without naming quantities or dates; Warsaw backed Kyiv’s request, but no partner made a new commitment on artillery, tanks or long-range missiles.",
            "directives": []
          },
          {
            "ministry": "chief",
            "matter": "Yermak put Zaluzhnyi’s briefing first on the president’s agenda: no major city changed hands, and the army held its lines without launching a new offensive.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Ukraine held Kyiv, Chernihiv, Konotop, Sumy, Kharkiv, Mariupol, Hostomel town, Nova Kakhovka, Kakhovka and Oleshky; Russia held Hostomel airfield, Bucha and Kherson.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Unemployment stayed at 12.5%, and job centres in cities receiving displaced families reported that some applicants had gone two weeks without finding even temporary work.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "With 18.1% of the population under Russian control, local officials could not confirm medicine deliveries to hospitals in several occupied communities; the ministry continued monitoring opposition parties.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Intelligence continued its work in Russia and saw no peace initiative yet from Ankara or Damascus; Serbia offered to mediate, but no Belgrade conference was convened.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Ukraine left its budget unchanged as lenders demanded higher yields from Japan, Turkish wages lost purchasing power, and payment delays squeezed state suppliers in Syria, Libya and North Korea.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov kept research allocations unchanged while weighing a future shift toward communications.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [
          {
            "name": "Дмитрий Кулеба",
            "sway": "for"
          }
        ],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.035,
            "kind": "aid",
            "note": "Помощь поступила по прежним обязательствам; решение по новому запросу не принято."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.015,
            "kind": "aid",
            "note": "Очередная партия ранее согласованной помощи поступила без изменений в программе поставок."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.01,
            "kind": "aid",
            "note": "Варшава продолжила ранее согласованные поставки, не взяв на себя новых обязательств."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "uk": {
      "story": {
        "headline": "Союзники готові обговорювати артилерію, але танків і далекобійних ракет не обіцяють",
        "narrative": "До 24 березня Дмитро Кулеба передав США, Великій Британії та Польщі запит на артилерію, танки й далекобійні ракети. Вашингтон і Лондон погодилися розглянути, які артилерійські системи можуть передати, але не назвали ані кількості, ані строків. Варшава не взяла зобов’язань щодо танків, а далекобійних ракет не пообіцяв жоден із трьох урядів. Раніше погоджені поставки озброєнь і фінансова допомога тривали: за тиждень до українських резервів надійшло близько 360 млн доларів.\n\nГенштаб не змінив завдань арміям у розрахунку на нові поставки. Російські атаки не прорвали українських рубежів під Києвом, Черніговом і Сумами. Україна також утримала Харків, Куп’янськ, Краматорськ, Лисичанськ, Маріуполь і Генічеськ. Буча й аеродром у Гостомелі залишилися спірними; Тростянець і Новгород-Сіверський – під російським контролем. Фінляндія та Швеція з’ясовували позиції членів НАТО щодо можливого вступу; рішення про членство цього тижня не було.\n\nЗа оцінкою уряду, під окупацією живе 15,7% населення України. Через перебої зі зв’язком і роботою банків частина пенсіонерів в окупованих громадах не змогла отримати виплати. За безробіття у 12,2% родини переселенців, які не знайшли роботи, довше залишаються залежними від допомоги громад. Сергій Марченко додав 40 млн доларів до річного фінансування промисловості, але цього тижня це ще не дало нових робочих місць.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Запит передано: США й Велика Британія готові розглянути передачу артилерії, але для поставок потрібні окремі рішення урядів, а зобов’язань щодо танків і далекобійних ракет немає."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "США й Велика Британія розглянуть запит на артилерію",
            "body": "До 24 березня Дмитро Кулеба передав США, Великій Британії та Польщі запит на артилерію, танки й далекобійні ракети. Вашингтон і Лондон погодилися розглянути, які артилерійські системи можуть передати, але не назвали кількості чи строків. Польща не зобов’язалася передати танки, а далекобійних ракет не пообіцяв жоден із трьох урядів.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Раніше погоджена допомога надходить",
            "body": "США, Велика Британія та Польща продовжили поставки за попередніми домовленостями. За тиждень до українських резервів надійшло близько 360 млн доларів фінансової допомоги.",
            "kind": "economy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Українські армії втримали рубежі",
            "body": "Генштаб не змінив завдань арміям у розрахунку на нові поставки, а російські атаки не прорвали рубежів під Києвом, Черніговом і Сумами. Україна також утримала Харків, Куп’янськ, Краматорськ, Лисичанськ, Маріуполь і Генічеськ. Буча й аеродром у Гостомелі залишилися спірними, а Тростянець і Новгород-Сіверський – під російським контролем.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Перебої з виплатами в окупованих громадах",
            "body": "За оцінкою уряду, під окупацією живе 15,7% населення України; через перебої зі зв’язком і роботою банків частина пенсіонерів там не отримала виплат. За безробіття у 12,2% родини переселенців, які не знайшли роботи, довше залежать від допомоги громад. Сергій Марченко збільшив річне фінансування промисловості на 40 млн доларів, але цього тижня це ще не дало нових робочих місць.",
            "kind": "economy",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Фінляндія і Швеція з’ясовують позиції членів НАТО",
            "body": "Фінські та шведські дипломати провели попередні консультації з урядами країн НАТО щодо можливого вступу. Рішення про членство цього тижня не ухвалили.",
            "kind": "diplomacy",
            "countries": [
              "finland",
              "sweden"
            ]
          },
          {
            "title": "Белград пропонує посередництво між Туреччиною та Сирією",
            "body": "На тлі затяжних боїв біля Манбіджа Анкара й Дамаск окремо та непублічно зважували, чи запитувати про умови миру. Сербські посередники підтримували контакт з обома столицями й запропонували Белград як місце можливої зустрічі, але дати не погодили.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria",
              "sdf"
            ]
          },
          {
            "title": "Урядові сили Ємену відтіснили хуситів у Сааді",
            "body": "За попередніми повідомленнями, урядові сили повернули під свій контроль частину території Саади, але бої там тривали. Сана залишилася під владою хуситів.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "stc",
              "saudi-arabia"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ye-sa-dah",
            "to": "yemen",
            "mode": "contest",
            "share": 69,
            "towns": []
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 0.72,
            "refugees": 5.8,
            "to": "poland",
            "cause": "Бої, обстріли та виїзд цивільних із районів бойових дій."
          },
          {
            "country": "russia",
            "deaths": 0.9,
            "refugees": 0,
            "cause": "Загиблі військові в боях в Україні."
          },
          {
            "country": "yemen",
            "deaths": 0.28,
            "refugees": 0,
            "cause": "Загиблі в боях і серед цивільного населення."
          },
          {
            "country": "syria",
            "deaths": 0.07,
            "refugees": 0,
            "cause": "Загиблі внаслідок бойових дій біля Манбіджа."
          },
          {
            "country": "turkey",
            "deaths": 0.01,
            "refugees": 0,
            "cause": "Загиблі військові в Сирії."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 0.9,
            "wounded": 2.3
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.4,
            "wounded": 1.1
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.06,
            "wounded": 0.16
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.03,
            "wounded": 0.08
          },
          {
            "war": "yemeni-civil-war",
            "country": "stc",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "yemeni-civil-war",
            "country": "saudi-arabia",
            "killed": 0,
            "wounded": 0.02
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.01,
            "wounded": 0.03
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "syria",
            "killed": 0.03,
            "wounded": 0.08
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.01,
            "wounded": 0.03
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 23
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 27
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 11
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 9
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 8
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 13
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 7
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 5
            },
            {
              "country": "houthis",
              "kind": "artillery",
              "lost": 2
            },
            {
              "country": "yemen",
              "kind": "ifv",
              "lost": 1
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "ukraine"
          }
        ],
        "politics": {
          "unrest": 22,
          "parties": [],
          "removed": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "chief",
            "matter": "Andriy Yermak put the General Staff briefing first on the president’s agenda.",
            "directives": []
          },
          {
            "ministry": "foreign",
            "matter": "The US and UK agreed to consider artillery but gave no quantities or dates; Poland made no tank commitment, and none of the three governments pledged long-range missiles.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Previously agreed arms deliveries continued, but the General Staff did not change its orders in anticipation of new aid, and Russian attacks failed to break the lines near Kyiv, Chernihiv or Sumy.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "Banking and communications disruptions kept some pensioners in occupied communities from receiving payments, while 12.2% unemployment prolonged displaced families’ reliance on local aid.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Serhiy Marchenko raised annual industry funding by $40 million without cutting other budget lines, but the increase created no jobs this week.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Japan faced higher borrowing costs, inflation eroded Turkish wages and savings, and large deficits tightened the funds available for public services in Syria, Libya and North Korea.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.36,
            "kind": "aid",
            "note": "Близько 360 млн доларів раніше погодженої фінансової допомоги надійшло до резервів України. Нових зобов’язань щодо важкого озброєння цей платіж не передбачав."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    },
    "en": {
      "story": {
        "headline": "Kyiv asks partners for heavy weapons; no new deliveries agreed",
        "narrative": "By 24 March, Foreign Minister Dmytro Kuleba had formally asked the United States, Britain and Poland for artillery, tanks and long-range rockets. Washington and London agreed to review the artillery request but made no commitment on long-range rockets. Warsaw said it would examine whether it could spare tanks but did not authorize a transfer. Existing arms deliveries continued, and the three governments provided about $360 million in financial support this week. None of that was a new pledge in response to Kyiv’s request.\n\nRussian attacks took no major town this week. Ukraine held Kyiv, Chernihiv, Sumy and Kharkiv; Mariupol remained in Ukrainian hands, but shelling kept relief deliveries irregular. Russia held Bucha, Hostomel airfield, Kherson and Melitopol, while Ukraine held Tokmak and Nova Kakhovka. With nearly 16 percent of Ukrainians living under occupation, relief offices in government-held towns reported that they could not verify the whereabouts of some pensioners whose payments had stopped. Clinics receiving displaced families had to reissue prescriptions because patients arrived without their medical records.\n\nAndrii Yermak gave the General Staff the first slot on the president’s agenda. Valerii Zaluzhnyi reported that the armies had held their lines. Serhii Marchenko added $40 million to annual industry funding, and Mykhailo Fedorov shifted one percentage point of research funding toward science. Swedish and Finnish envoys continued sounding out NATO capitals separately; neither country joined the alliance.",
        "orders": [
          {
            "n": 1,
            "result": "partial",
            "note": "Kyiv made all three requests and secured reviews of artillery and tanks, but new deliveries still require donor approval and no partner committed to long-range rockets."
          }
        ]
      },
      "world": {
        "events": [
          {
            "title": "Kyiv asks for heavy weapons; allies agree to reviews, not deliveries",
            "body": "Foreign Minister Dmytro Kuleba formally asked the United States, Britain and Poland for artillery, tanks and long-range rockets. Washington and London agreed to review the artillery request, while Warsaw said it would examine whether it could spare tanks without authorizing a transfer. No partner committed to long-range rockets or approved any new deliveries in response.",
            "kind": "diplomacy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Existing allied aid continues",
            "body": "Previously authorized arms shipments continued, and the United States, Britain and Poland provided about $360 million in financial support over the week. The money came from existing commitments, not from Kyiv’s new request.",
            "kind": "economy",
            "countries": [
              "ukraine",
              "usa",
              "uk",
              "poland"
            ]
          },
          {
            "title": "Russian attacks take no major town",
            "body": "Ukraine held Kyiv, Chernihiv, Sumy and Kharkiv despite minor shifts in the fighting outside northern towns. Russia retained Bucha, Hostomel airfield, Kherson and Melitopol, while Tokmak and Nova Kakhovka stayed in Ukrainian hands. Mariupol also remained in Ukrainian hands, but shelling kept relief deliveries irregular.",
            "kind": "war",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Occupation interrupts pensions and medical care",
            "body": "With nearly 16 percent of Ukrainians living under occupation, relief offices in government-held towns could not establish the whereabouts of some pensioners whose payments had stopped. Clinics receiving displaced families had to reissue prescriptions because patients arrived without their medical records.",
            "kind": "other",
            "countries": [
              "ukraine",
              "russia"
            ]
          },
          {
            "title": "Zaluzhnyi reports that the armies held their lines",
            "body": "Andrii Yermak put the General Staff first on President Volodymyr Zelenskyy’s agenda, and Valerii Zaluzhnyi reported that the armies had held their lines. Finance Minister Serhii Marchenko added $40 million to annual industry funding, while Mykhailo Fedorov shifted one percentage point of research funding toward science.",
            "kind": "politics",
            "countries": [
              "ukraine"
            ]
          },
          {
            "title": "Sweden and Finland sound out NATO capitals",
            "body": "Swedish and Finnish envoys separately asked NATO governments how they would respond to a membership bid. The consultations yielded no accession decision, and both countries remained outside the alliance.",
            "kind": "diplomacy",
            "countries": [
              "sweden",
              "finland",
              "usa",
              "uk",
              "germany"
            ]
          },
          {
            "title": "Serbia tests prospects for Turkish–Syrian talks",
            "body": "Weary of the fighting, Ankara and Damascus privately weighed whether to ask for peace terms. Serbian envoys sounded out both governments about possible talks in Belgrade, but no conference was convened and the front around Manbij barely moved.",
            "kind": "diplomacy",
            "countries": [
              "serbia",
              "turkey",
              "syria",
              "sdf"
            ]
          },
          {
            "title": "Government forces regain ground in Al Jawf and Sa’dah",
            "body": "Yemeni government forces recovered ground in Al Jawf and Sa’dah without taking a major town. Ansar Allah retained control of Sana’a and Al Hudaydah, and the fighting continued without a settlement.",
            "kind": "war",
            "countries": [
              "yemen",
              "houthis",
              "saudi-arabia",
              "stc"
            ]
          }
        ],
        "transfers": [
          {
            "region": "ua-chernihiv",
            "to": "russia",
            "mode": "contest",
            "share": 23,
            "towns": [
              "Novhorod-Siverskyi"
            ]
          },
          {
            "region": "ua-sumy-konotop",
            "to": "russia",
            "mode": "contest",
            "share": 23,
            "towns": [
              "Hlukhiv"
            ]
          },
          {
            "region": "ua-sumy",
            "to": "russia",
            "mode": "contest",
            "share": 18,
            "towns": [
              "Trostyanets"
            ]
          },
          {
            "region": "ye-al-jawf",
            "to": "yemen",
            "mode": "contest",
            "share": 97,
            "towns": []
          },
          {
            "region": "ye-sa-dah",
            "to": "yemen",
            "mode": "contest",
            "share": 70,
            "towns": []
          }
        ],
        "newCountries": [],
        "warsStarted": [],
        "warsJoined": [],
        "warsEnded": [],
        "alliancesFormed": [],
        "alliancesJoined": [],
        "alliancesLeft": [],
        "leaders": [],
        "truces": [],
        "trucesEnded": [],
        "invitations": [],
        "summits": [],
        "summitsHeld": [],
        "sessions": [],
        "envoys": [],
        "delegation": [],
        "colonies": [],
        "movements": [],
        "population": [
          {
            "country": "ukraine",
            "deaths": 0.89,
            "refugees": 4.8,
            "to": "poland",
            "cause": "Combat, shelling and siege conditions caused deaths, and civilians fled the fighting."
          },
          {
            "country": "ukraine",
            "deaths": 0,
            "refugees": 1.1,
            "to": "romania",
            "cause": "Civilians fled the fighting and disruption of essential services."
          },
          {
            "country": "russia",
            "deaths": 1.1,
            "refugees": 0,
            "cause": "Combat deaths in Ukraine."
          },
          {
            "country": "yemen",
            "deaths": 0.13,
            "refugees": 0,
            "cause": "Combat deaths on both sides and civilian deaths in the fighting."
          }
        ],
        "sanctions": [],
        "warLosses": [
          {
            "war": "russo-ukrainian-war",
            "country": "russia",
            "killed": 1.1,
            "wounded": 2.4
          },
          {
            "war": "russo-ukrainian-war",
            "country": "ukraine",
            "killed": 0.55,
            "wounded": 1.3
          },
          {
            "war": "yemeni-civil-war",
            "country": "houthis",
            "killed": 0.07,
            "wounded": 0.19
          },
          {
            "war": "yemeni-civil-war",
            "country": "yemen",
            "killed": 0.03,
            "wounded": 0.08
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "turkey",
            "killed": 0.004,
            "wounded": 0.015
          },
          {
            "war": "turkish-intervention-in-syria",
            "country": "sdf",
            "killed": 0.006,
            "wounded": 0.017
          }
        ],
        "peaceTerms": [],
        "provisional": [],
        "clients": [],
        "arms": {
          "losses": [
            {
              "country": "russia",
              "kind": "rifles",
              "lost": 9
            },
            {
              "country": "russia",
              "kind": "mbt",
              "lost": 25
            },
            {
              "country": "russia",
              "kind": "ifv",
              "lost": 31
            },
            {
              "country": "russia",
              "kind": "artillery",
              "lost": 14
            },
            {
              "country": "russia",
              "kind": "attack",
              "lost": 2
            },
            {
              "country": "russia",
              "kind": "drones",
              "lost": 12
            },
            {
              "country": "ukraine",
              "kind": "rifles",
              "lost": 6
            },
            {
              "country": "ukraine",
              "kind": "mbt",
              "lost": 11
            },
            {
              "country": "ukraine",
              "kind": "ifv",
              "lost": 16
            },
            {
              "country": "ukraine",
              "kind": "artillery",
              "lost": 10
            },
            {
              "country": "ukraine",
              "kind": "airDefence",
              "lost": 2
            },
            {
              "country": "ukraine",
              "kind": "drones",
              "lost": 8
            }
          ],
          "research": [],
          "orders": []
        }
      },
      "home": {
        "economy": [
          {
            "country": "turkey",
            "inflation": 63.1
          }
        ],
        "politics": {
          "unrest": 21,
          "parties": [],
          "removed": [],
          "plots": []
        },
        "ministries": [
          {
            "ministry": "foreign",
            "matter": "Kyiv asked for artillery, tanks and long-range rockets: Washington and London will review artillery and Warsaw will assess what tanks it can spare, but no new deliveries were approved and no partner committed to rockets; existing shipments continued.",
            "directives": []
          },
          {
            "ministry": "chief",
            "matter": "Yermak put the General Staff first on the president’s agenda; Swedish and Finnish envoys continued separate consultations with NATO capitals, and neither country joined the alliance.",
            "directives": []
          },
          {
            "ministry": "military",
            "matter": "Zaluzhnyi reported no major town lost: Ukraine held Kyiv, Chernihiv, Sumy, Kharkiv, Mariupol, Tokmak and Nova Kakhovka; Russia still held Bucha, Hostomel airfield, Kherson and Melitopol, and shelling disrupted relief deliveries to Mariupol.",
            "directives": []
          },
          {
            "ministry": "interior",
            "matter": "With 15.9% of Ukrainians under occupation, relief offices could not trace some pensioners whose payments had stopped, and clinics had to reissue prescriptions for displaced patients who arrived without records; Monastyrskyi kept opposition offices under watch.",
            "directives": []
          },
          {
            "ministry": "finance",
            "matter": "Marchenko found room in the existing budget for another $40 million a year for industry; Japanese lenders demanded higher borrowing rates, while Turkey’s rising prices eroded wages and savings.",
            "directives": []
          },
          {
            "ministry": "industry",
            "matter": "Svyrydenko carried out existing orders; Libya’s deficit strained payments to public contractors, Syria’s squeezed public services, and North Korea’s narrowed room for civilian spending.",
            "directives": []
          },
          {
            "ministry": "science",
            "matter": "Fedorov shifted one percentage point of research funding toward science.",
            "directives": []
          },
          {
            "ministry": "intelligence",
            "matter": "Budanov kept generals and elites under watch; Russia reported the names of the 3,800 Ukrainian prisoners it held through the Red Cross, while families of 500 Turkish soldiers held by Syria still had no word.",
            "directives": []
          }
        ],
        "officials": [],
        "cabinet": [
          {
            "name": "Valerii Zaluzhnyi",
            "sway": "for"
          }
        ],
        "trade": [],
        "funds": [
          {
            "from": "usa",
            "to": "ukraine",
            "amount": 0.24,
            "kind": "aid",
            "note": "Estimated U.S. share of the roughly $360 million received this week under existing support arrangements, not a new pledge in response to the weapons request."
          },
          {
            "from": "uk",
            "to": "ukraine",
            "amount": 0.09,
            "kind": "aid",
            "note": "Estimated British share of the week’s financial support, separate from the artillery review."
          },
          {
            "from": "poland",
            "to": "ukraine",
            "amount": 0.03,
            "kind": "aid",
            "note": "Estimated Polish share of the week’s financial support; Warsaw did not authorize a tank transfer."
          }
        ],
        "aid": [],
        "bills": [],
        "acts": [],
        "protests": [],
        "fates": [],
        "arms": {
          "losses": [],
          "research": [],
          "orders": []
        }
      }
    }
  }
};
