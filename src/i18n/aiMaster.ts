import { MAX_ORDERS } from "@/constants/app";
import type { Locale } from "@/engine/types";
import type { InfoPageContent } from "./infoPage";
import { translate } from "./translate";

/**
 * The page "How the AI game master works" (/ai-game-master), in three
 * languages (i18n/infoPage.ts). What it says of sign-in and data must agree
 * with i18n/privacy.ts; "{orders}" is the cap on orders a turn
 * (constants/app.ts).
 */
interface AiMasterContent {
  title: string;
  lead: string;
  turnTitle: string;
  turn: { title: string; body: string }[];
  questions: { q: string; a: string[] }[];
  ctaTitle: string;
  ctaBody: string;
}

const en: AiMasterContent = {
  title: "How the AI game master works",
  lead: "You govern one country; the game master plays everyone else. What it does on each turn, what the game's engine keeps for itself, and what it costs you.",
  turnTitle: "One turn",
  turn: [
    { title: "Your orders", body: "Up to {orders} orders in plain words, letters to governments, questions to ministers." },
    { title: "The game master writes", body: "In three parts: the story of your turn and a verdict on each order, the world's moves, then your country's economy and politics." },
    { title: "The engine checks", body: "Every change goes through the game's rules against the state before the turn; what does not fit is cut or corrected." },
    { title: "The new turn", body: "The map, the fronts, the books and the news change, and your ministers give their views." },
  ],
  questions: [
    {
      q: "What does the game master do?",
      a: [
        "It reads your orders and writes how the world answers: the turn's story and a verdict on every order, what every other country does, the news, the replies to your letters, your ministers' advice, the speeches in parliament and at the UN.",
        "A turn is written in three parts, so the first news comes long before the world is settled.",
      ],
    },
    {
      q: "Who decides what really happens?",
      a: [
        "The engine. The model proposes, the engine decides: the game master's answer must fit a strict form and is checked against the state before the turn – borders, armies, money, people – and what breaks the rules is cut or corrected before anything is applied.",
        "The map, the wars, the economy and the books are counted by the engine every turn, so the world stays consistent however long you play.",
      ],
    },
    {
      q: "Why ChatGPT, and why on my own plan?",
      a: [
        "The game signs in through OpenAI's official Sign in with ChatGPT. You use your own ChatGPT account, and turns count against your plan like any chat; you can choose which of your account's models plays.",
        "There is no API key to set up, no tokens to buy and no subscription to the game. The game is free.",
        "Prefer not to use a ChatGPT plan? Settings also takes your own API key: Gemini (it has a free tier), Claude, OpenAI, OpenRouter, xAI, DeepSeek, Mistral or Groq – or a model on your own computer through Ollama or LM Studio, which costs nothing. Whichever model plays, its answer goes through the same checks.",
      ],
    },
    {
      q: "What is sent, and to whom?",
      a: [
        "To write a turn, the game sends OpenAI your orders, your messages and the part of the game's state the turn needs, with storage turned off. Your sign-in is kept encrypted on your computer and goes only to OpenAI; the developer never sees it.",
        "On your own API key the same goes to the service you chose, under its terms: some free tiers use what they receive to improve their models. The key is kept encrypted on your computer, goes only to that service and never comes back to the game's pages.",
        "Your orders, letters and the game master's text never go to the developer; anonymous statistics only if you agree (see Privacy).",
      ],
    },
    {
      q: "Can it get things wrong?",
      a: [
        "Yes – it is a language model: it may misjudge an order, exaggerate a reaction or mix up a name. The engine keeps the numbers and the map honest, and history is followed as a tendency: in the historical mode governments keep to history's plans unless your moves stop them.",
        "Text that is wrong or offensive can be reported from the game.",
      ],
    },
    {
      q: "And the demo on this site?",
      a: [
        "The demo has the whole game, but an offline game master plays the world, so turns change little and nothing is saved. To see what the real one writes, open a played game on the front page, or install the game for Windows.",
      ],
    },
  ],
  ctaTitle: "Play with the real game master",
  ctaBody: "Free for Windows 10 and 11: the Microsoft Store or the installer. You need a ChatGPT account or an API key.",
};

const ru: AiMasterContent = {
  title: "Как работает ИИ-ведущий",
  lead: "Вы правите одной страной, ведущий играет за всех остальных. Что он делает каждый ход, что движок игры оставляет за собой и во что это вам обходится.",
  turnTitle: "Один ход",
  turn: [
    { title: "Ваши приказы", body: "До {orders} приказов обычными словами, письма правительствам, вопросы министрам." },
    { title: "Ведущий пишет", body: "В три приёма: история хода и вердикт по каждому приказу, ходы остального мира, затем экономика и политика вашей страны." },
    { title: "Движок проверяет", body: "Каждое изменение сверяется с правилами игры и состоянием до хода; что не сходится, отсекается или поправляется." },
    { title: "Новый ход", body: "Меняются карта, фронты, бюджет и новости, министры высказывают своё мнение." },
  ],
  questions: [
    {
      q: "Что делает ведущий?",
      a: [
        "Читает ваши приказы и пишет, как отвечает мир: историю хода и вердикт по каждому приказу, действия всех остальных стран, новости, ответы на ваши письма, советы министров, речи в парламенте и в ООН.",
        "Ход пишется в три приёма, поэтому первые новости приходят задолго до того, как мир уляжется.",
      ],
    },
    {
      q: "Кто решает, что произошло на самом деле?",
      a: [
        "Движок. Модель предлагает, движок решает: ответ ведущего должен уложиться в строгую форму и сверяется с состоянием до хода – границы, армии, деньги, население, – а то, что нарушает правила, отсекается или поправляется, прежде чем что-то применится.",
        "Карту, войны, экономику и бюджет движок считает каждый ход, поэтому мир остаётся связным, сколько бы вы ни играли.",
      ],
    },
    {
      q: "Почему ChatGPT и почему на моём плане?",
      a: [
        "Игра входит через официальный вход OpenAI – Sign in with ChatGPT. Вы входите своим аккаунтом ChatGPT, и ходы расходуют лимиты вашего плана, как обычный чат; можно выбрать, какая из моделей аккаунта играет.",
        "Не нужно ни API-ключа, ни покупки токенов, ни подписки на игру. Игра бесплатна.",
        "Не хотите тратить план ChatGPT? В настройках можно вставить свой API-ключ: Gemini (есть бесплатный уровень), Claude, OpenAI, OpenRouter, xAI, DeepSeek, Mistral или Groq – или подключить модель на своём компьютере через Ollama или LM Studio, это ничего не стоит. Какая бы модель ни играла, её ответ проходит те же проверки.",
      ],
    },
    {
      q: "Что отправляется и кому?",
      a: [
        "Чтобы написать ход, игра отправляет в OpenAI ваши приказы, ваши письма и ту часть состояния игры, что нужна ходу, – с отключённым хранением. Ключи входа хранятся зашифрованными на вашем компьютере и уходят только в OpenAI; разработчик их не видит.",
        "На своём API-ключе то же уходит в выбранный сервис по его правилам: некоторые бесплатные уровни используют полученное для улучшения своих моделей. Ключ хранится зашифрованным на вашем компьютере, уходит только этому сервису и никогда не возвращается на страницы игры.",
        "Ваши приказы, письма и текст ведущего разработчику не отправляются никогда; анонимная статистика – только с вашего согласия (см. «Конфиденциальность»).",
      ],
    },
    {
      q: "Может ли он ошибаться?",
      a: [
        "Да, это языковая модель: может неверно оценить приказ, преувеличить реакцию или перепутать имя. Цифры и карту держит движок, а историю игра соблюдает как тенденцию: в историческом режиме правительства следуют планам истории, пока ваши ходы их не остановят.",
        "Неверный или оскорбительный текст ведущего можно отправить жалобой прямо из игры.",
      ],
    },
    {
      q: "А демо на этом сайте?",
      a: [
        "В демо вся игра, но мир ведёт офлайн-ведущий: ходы меняют мало, и ничего не сохраняется. Что пишет настоящий ведущий, видно в сыгранных партиях на главной – или установите игру для Windows.",
      ],
    },
  ],
  ctaTitle: "Играть с настоящим ведущим",
  ctaBody: "Бесплатно для Windows 10 и 11: Microsoft Store или установщик. Нужен аккаунт ChatGPT или API-ключ.",
};

const uk: AiMasterContent = {
  title: "Як працює ШІ-ведучий",
  lead: "Ви керуєте однією країною, ведучий грає за всіх інших. Що він робить щоходу, що рушій гри лишає за собою і скільки це вам коштує.",
  turnTitle: "Один хід",
  turn: [
    { title: "Ваші накази", body: "До {orders} наказів звичайними словами, листи урядам, запитання міністрам." },
    { title: "Ведучий пише", body: "У три прийоми: історія ходу й вердикт щодо кожного наказу, ходи решти світу, потім економіка й політика вашої країни." },
    { title: "Рушій перевіряє", body: "Кожна зміна звіряється з правилами гри та станом до ходу; що не сходиться, відтинається або виправляється." },
    { title: "Новий хід", body: "Змінюються мапа, фронти, бюджет і новини, міністри висловлюють свою думку." },
  ],
  questions: [
    {
      q: "Що робить ведучий?",
      a: [
        "Читає ваші накази й пише, як відповідає світ: історію ходу й вердикт щодо кожного наказу, дії всіх інших країн, новини, відповіді на ваші листи, поради міністрів, промови в парламенті та в ООН.",
        "Хід пишеться у три прийоми, тож перші новини надходять задовго до того, як світ устоїться.",
      ],
    },
    {
      q: "Хто вирішує, що сталося насправді?",
      a: [
        "Рушій. Модель пропонує, рушій вирішує: відповідь ведучого має вкластися в сувору форму й звіряється зі станом до ходу – кордони, армії, гроші, населення, – а те, що порушує правила, відтинається або виправляється, перш ніж щось застосується.",
        "Мапу, війни, економіку й бюджет рушій рахує щоходу, тож світ лишається зв'язним, скільки б ви не грали.",
      ],
    },
    {
      q: "Чому ChatGPT і чому на моєму плані?",
      a: [
        "Гра входить через офіційний вхід OpenAI – Sign in with ChatGPT. Ви входите своїм акаунтом ChatGPT, і ходи витрачають ліміти вашого плану, як звичайний чат; можна обрати, яка з моделей акаунта грає.",
        "Не потрібні ні API-ключ, ні купівля токенів, ні підписка на гру. Гра безкоштовна.",
        "Не хочете витрачати план ChatGPT? У налаштуваннях можна вставити власний API-ключ: Gemini (є безкоштовний рівень), Claude, OpenAI, OpenRouter, xAI, DeepSeek, Mistral або Groq – чи підключити модель на своєму комп'ютері через Ollama або LM Studio, це нічого не коштує. Хоч яка модель грає, її відповідь проходить ті самі перевірки.",
      ],
    },
    {
      q: "Що надсилається і кому?",
      a: [
        "Щоб написати хід, гра надсилає до OpenAI ваші накази, ваші листи й ту частину стану гри, що потрібна ходу, – з вимкненим зберіганням. Ключі входу зберігаються зашифрованими на вашому комп'ютері й надходять лише до OpenAI; розробник їх не бачить.",
        "На власному API-ключі те саме йде до вибраного сервісу за його правилами: деякі безкоштовні рівні використовують отримане для покращення своїх моделей. Ключ зберігається зашифрованим на вашому комп'ютері, іде лише цьому сервісу й ніколи не повертається на сторінки гри.",
        "Ваші накази, листи й текст ведучого розробникові не надсилаються ніколи; анонімна статистика – лише з вашої згоди (див. «Конфіденційність»).",
      ],
    },
    {
      q: "Чи може він помилятися?",
      a: [
        "Так, це мовна модель: може хибно оцінити наказ, перебільшити реакцію чи переплутати ім'я. Цифри й мапу тримає рушій, а історії гра дотримується як тенденції: в історичному режимі уряди йдуть за планами історії, доки ваші ходи їх не зупинять.",
        "Хибний чи образливий текст ведучого можна надіслати скаргою просто з гри.",
      ],
    },
    {
      q: "А демо на цьому сайті?",
      a: [
        "У демо вся гра, але світ веде офлайн-ведучий: ходи змінюють мало, і нічого не зберігається. Що пише справжній ведучий, видно в зіграних партіях на головній – або встановіть гру для Windows.",
      ],
    },
  ],
  ctaTitle: "Грати зі справжнім ведучим",
  ctaBody: "Безкоштовно для Windows 10 і 11: Microsoft Store або інсталятор. Потрібен акаунт ChatGPT або API-ключ.",
};

const AI_MASTER: Record<Locale, AiMasterContent> = { en, ru, uk };

/** The page in a language, as the site's prose pages are shaped. */
export function aiMasterPage(locale: Locale): InfoPageContent {
  const c = AI_MASTER[locale];
  const fill = (text: string) => text.replaceAll("{orders}", String(MAX_ORDERS));
  return {
    path: "/ai-game-master",
    title: c.title,
    description: translate(locale, "seo.ai.description"),
    definition: true,
    lead: c.lead,
    blocks: [
      { kind: "steps", title: c.turnTitle, items: c.turn.map((step) => ({ title: step.title, body: fill(step.body) })) },
      { kind: "questions", items: c.questions },
      { kind: "facts" },
    ],
    cta: { title: c.ctaTitle, body: c.ctaBody },
  };
}
