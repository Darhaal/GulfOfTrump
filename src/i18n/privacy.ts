import type { Locale } from "@/engine/types";

/**
 * The privacy policy, in three languages. Prose like the About page, so it
 * lives apart from messages.ts. The Microsoft Store links to it (policy
 * 10.5.1): what it says must match what the game does – check it whenever
 * sign-in, saves, updates, the AI services and API keys (src/server/providers),
 * the anonymous statistics (src/lib/telemetry, docs/telemetry.md) or the
 * Telegram bot (i18n/privacyBot.ts, its own page) change.
 */
export interface PrivacyContent {
  title: string;
  updated: string;
  intro: string;
  sections: { title: string; body: string[] }[];
}

const en: PrivacyContent = {
  title: "Privacy",
  updated: "Last updated 17 December 2026.",
  intro:
    "Gulf of Trump is made by Artem Okhten. The game has no advertising. Its anonymous statistics stay off unless you agree to them; the demo website counts visits until you turn that off. What follows is everything the game sends anywhere, and why.",
  sections: [
    {
      title: "The game master: ChatGPT or your own API key",
      body: [
        "The game master is an AI you bring yourself, chosen in Settings: your ChatGPT account; your own API key for Google Gemini, Anthropic Claude, OpenAI, OpenRouter, xAI Grok, DeepSeek, Mistral or Groq; or a model you run yourself with Ollama or LM Studio.",
        "With ChatGPT you sign in with your own account. The sign-in tokens are kept encrypted on your computer and go only to OpenAI; the developer never sees them.",
        "An API key you enter in Settings is kept encrypted on your computer, beside those tokens. It goes only to the service it belongs to, with each request to that service. The game never shows it again and never writes it into a save, an error message or a log, and the developer never sees it. \"Forget the key\" in Settings deletes it.",
        "To write each turn, the game sends the service you chose your orders, your messages to other governments and ministers, and the part of the game's state the turn needs. Requests to OpenAI, through ChatGPT or with an OpenAI key, are sent with storage turned off. Each service handles what it receives under its own privacy policy and terms; OpenAI's is at openai.com/policies/privacy-policy. Ollama or LM Studio on your own computer receives the same, and then nothing leaves the computer.",
      ],
    },
    {
      title: "Saves",
      body: [
        "Your games are saved on your computer. Nobody else can read them.",
        "If you sign in with Google (optional), the game keeps your name, email address, profile picture and saves in a database run for the developer by Supabase, so you can continue on another computer. Signing out stops that; deleting a game deletes its cloud copy. To have your account and all its saves erased, write to the address below.",
      ],
    },
    {
      title: "Anonymous statistics, only if you agree",
      body: [
        "On its first start the game asks whether you want to help with anonymous statistics. They stay off until you say yes, and you can turn them on or off at any time in Settings → Anonymous statistics. A copy of the game built without the developer's database never asks and never sends.",
        "If you agree, the game sends these events to the same Supabase database that keeps cloud saves: the game started; a game begun or opened, with its date, start, country, mode and role; a turn played, with its number and length, how long it took, how many tokens it used, which model wrote it, and whether it succeeded or the code of its error; an error shown to you, by its code alone; which of the game's main panels and actions you used. Each event also carries the game's version, where it runs (the Windows app, the Microsoft Store copy, the demo website or a browser), the interface language and a random id of this copy of the game. A game is named by an anonymous key that cannot be matched to its save.",
        "Never sent: your orders, letters and speeches, the game master's text, names you type, your email, your Google or ChatGPT account, any tokens or API keys, your saves. The random id is made on your computer, is linked to no account, and is replaced by a new one when you turn statistics off and on again. The database has no place for IP addresses; like any server, Supabase sees the address a request comes from and may keep it briefly in its own request logs.",
        "Events are deleted automatically after 12 months. Turning statistics off stops all sending at once and forgets the random id. To have the events of your copy erased sooner, write to the address below with the id that Settings shows while statistics are on.",
      ],
    },
    {
      title: "Updates",
      body: [
        "The Windows app downloaded from GitHub checks the project's GitHub releases for a new version; GitHub sees that request. The Microsoft Store copy is updated by the Store.",
      ],
    },
    {
      title: "Voice",
      body: [
        "Reading aloud uses the voices of your system or browser. The voices that come with Windows work on your computer; the online voices of Microsoft Edge and Google Chrome send the text being read to Microsoft or Google.",
        "Voice input in the Windows app works on your computer: the speech model (Whisper, about 100 MB) is downloaded once, when you agree, from jsDelivr and Hugging Face, and after that your voice never leaves the computer. In a browser that recognises speech itself (Chrome, Edge, Safari) the recording goes to the browser maker's service – Google, Microsoft or Apple – under its own policy. The microphone is on only while its button is lit.",
      ],
    },
    {
      title: "The demo website",
      body: [
        "The demo at thegulfoftrump.com runs without an AI and without sign-in. Its host, Vercel, keeps ordinary server logs such as IP addresses.",
        "Only the demo website counts visits with Google Analytics, so the developer can see how many people come and how they find the site: the pages opened, the site that sent you, your country and city, your device, browser and language. It counts until you turn it off – with the bar at the foot of the page on your first visit, or in Settings → Anonymous statistics. Visitors in the EU, the EEA, the UK and Switzerland are asked first, and it starts for them only after a yes. Ad features, ad personalisation and Google signals are off, no account or id of yours is sent, and Google Analytics keeps no IP addresses. Its cookies (_ga) are set only while it counts. The visits are kept for two months. Google handles them under its own privacy policy: policies.google.com/privacy. Turning it off stops it at once and deletes those cookies. The Windows app and a game run on your own computer never load Google Analytics.",
      ],
    },
    {
      title: "Reporting the game master's text",
      body: [
        "The game master's text is written by an AI as you play. If it is offensive, harmful or breaks the law, report it from the game (the flag button) or from Settings. Reports are public GitHub issues: copy the offending passage, not your personal details.",
      ],
    },
    {
      title: "The Telegram bot",
      body: [
        "You can write to the author through the Telegram bot @GulfOfTrumpBot. The game itself sends nothing to Telegram: the bot sees only what you write to it, with the Telegram ID, name, @username and app language that Telegram gives every bot. It passes your message to the author's own Telegram chat so that he can answer; it keeps no database and writes no message's text to a log. Its own page says exactly what it receives and keeps: thegulfoftrump.com/privacy/telegram-bot.",
      ],
    },
    {
      title: "Children",
      body: ["The game is not meant for children under 13, and it collects nothing about anyone's age."],
    },
    {
      title: "Contact",
      body: ["Questions, requests to erase data: artem@okhten.com, or the Telegram bot @GulfOfTrumpBot."],
    },
  ],
};

const ru: PrivacyContent = {
  title: "Конфиденциальность",
  updated: "Обновлено 17 декабря 2026 года.",
  intro:
    "Gulf of Trump делает Артем Охтень. В игре нет рекламы. Её анонимная статистика выключена, пока вы на неё не согласитесь; демо-сайт считает посещения, пока вы это не выключите. Ниже – всё, что игра куда-либо отправляет, и зачем.",
  sections: [
    {
      title: "Ведущий игры: ChatGPT или ваш API-ключ",
      body: [
        "Ведущий игры – ИИ, которого вы приводите сами и выбираете в настройках: ваш аккаунт ChatGPT; ваш API-ключ Google Gemini, Anthropic Claude, OpenAI, OpenRouter, xAI Grok, DeepSeek, Mistral или Groq; или модель, которую вы запускаете сами в Ollama или LM Studio.",
        "С ChatGPT вы входите своим аккаунтом. Ключи входа хранятся зашифрованными на вашем компьютере и уходят только в OpenAI; разработчик их не видит.",
        "API-ключ, который вы вводите в настройках, хранится зашифрованным на вашем компьютере, рядом с ключами входа. Он уходит только в тот сервис, которому принадлежит, с каждым запросом к нему. Игра больше его не показывает и не записывает ни в сохранение, ни в сообщение об ошибке, ни в журнал, а разработчик его не видит. «Забыть ключ» в настройках удаляет его.",
        "Чтобы написать каждый ход, игра отправляет выбранному сервису ваши приказы, ваши сообщения правительствам и министрам и ту часть состояния игры, которая нужна для хода. Запросы в OpenAI – через ChatGPT или с ключом OpenAI – отправляются с выключенным хранением. Каждый сервис обрабатывает полученное по своей политике конфиденциальности и условиям; политика OpenAI: openai.com/policies/privacy-policy. Ollama или LM Studio на вашем компьютере получают то же самое, и тогда ничего не покидает компьютер.",
      ],
    },
    {
      title: "Сохранения",
      body: [
        "Партии сохраняются на вашем компьютере. Никто другой их не прочитает.",
        "Если вы входите через Google (по желанию), игра хранит ваше имя, адрес почты, аватар и сохранения в базе данных, которую для разработчика ведёт Supabase, – чтобы продолжить на другом компьютере. Выход из аккаунта это прекращает; удаление партии удаляет и её облачную копию. Чтобы стереть аккаунт и все его сохранения, напишите на адрес ниже.",
      ],
    },
    {
      title: "Анонимная статистика, только с вашего согласия",
      body: [
        "При первом запуске игра спрашивает, хотите ли вы помочь анонимной статистикой. Она выключена, пока вы не ответите «да», и её можно включить или выключить в любой момент: Настройки → Анонимная статистика. Копия игры, собранная без базы данных разработчика, не спрашивает и ничего не отправляет.",
        "Если вы согласны, игра отправляет такие события в ту же базу Supabase, где хранятся облачные сохранения: игра запущена; партия начата или открыта – с её датой, стартом, страной, режимом и ролью; ход сыгран – с его номером и длиной, сколько он длился, сколько токенов потратил, какая модель его написала и удался ли он или каков код ошибки; ошибка, которую вы увидели, – только её код; какими главными панелями и действиями игры вы пользовались. Каждое событие несёт ещё версию игры, где она работает (приложение для Windows, копия из Microsoft Store, демо-сайт или браузер), язык интерфейса и случайный номер этой копии игры. Партия обозначена анонимным ключом, который нельзя сопоставить с её сохранением.",
        "Никогда не отправляются: ваши приказы, письма и речи, текст ведущего, имена, которые вы вводите, ваша почта, аккаунты Google и ChatGPT, какие-либо ключи, ваши сохранения. Случайный номер создаётся на вашем компьютере, ни с каким аккаунтом не связан и меняется на новый, если выключить статистику и включить снова. В базе нет места для IP-адресов; как любой сервер, Supabase видит адрес, с которого пришёл запрос, и может недолго хранить его в собственных журналах запросов.",
        "События удаляются автоматически через 12 месяцев. Выключение статистики сразу прекращает всякую отправку и забывает случайный номер. Чтобы стереть события вашей копии раньше, напишите на адрес ниже и приложите номер, который показывают настройки, пока статистика включена.",
      ],
    },
    {
      title: "Обновления",
      body: [
        "Приложение для Windows, скачанное с GitHub, проверяет релизы проекта на GitHub; GitHub видит этот запрос. Копию из Microsoft Store обновляет Store.",
      ],
    },
    {
      title: "Голос",
      body: [
        "Чтение вслух использует голоса вашей системы или браузера. Голоса, встроенные в Windows, работают на вашем компьютере; онлайн-голоса Microsoft Edge и Google Chrome отправляют читаемый текст в Microsoft или Google.",
        "Голосовой ввод в приложении для Windows работает на вашем компьютере: модель распознавания (Whisper, около 100 МБ) скачивается один раз, с вашего согласия, с jsDelivr и Hugging Face, и после этого ваш голос не покидает компьютер. В браузере, который сам распознаёт речь (Chrome, Edge, Safari), запись уходит в сервис его производителя – Google, Microsoft или Apple – по его собственным правилам. Микрофон включён, только пока горит его кнопка.",
      ],
    },
    {
      title: "Демо-сайт",
      body: [
        "Демо на thegulfoftrump.com работает без ИИ и без входа. Его хостинг, Vercel, ведёт обычные журналы сервера, например IP-адреса.",
        "Только демо-сайт считает посещения через Google Analytics, чтобы разработчик видел, сколько людей заходит и как они находят сайт: открытые страницы, сайт, с которого вы пришли, страну и город, устройство, браузер и язык. Он считает, пока вы это не выключите – плашкой внизу страницы при первом посещении или в «Настройки → Анонимная статистика». Посетителей из ЕС, ЕЭЗ, Великобритании и Швейцарии сначала спрашивают, и для них подсчёт начинается только после «да». Рекламные функции, персонализация рекламы и Google Signals выключены, ваш аккаунт и номер не передаются, а IP-адреса Google Analytics не хранит. Его cookie (_ga) ставятся, только пока он считает. Посещения хранятся два месяца. Google обрабатывает их по своей политике конфиденциальности: policies.google.com/privacy. При выключении отправка сразу прекращается, а эти cookie удаляются. Приложение для Windows и игра на вашем компьютере Google Analytics никогда не загружают.",
      ],
    },
    {
      title: "Жалобы на текст ведущего",
      body: [
        "Текст ведущего пишет ИИ прямо во время игры. Если он оскорбительный, вредный или нарушает закон, пожалуйтесь из игры (кнопка с флажком) или из настроек. Жалобы – открытые issues на GitHub: копируйте сам отрывок, а не свои личные данные.",
      ],
    },
    {
      title: "Telegram-бот",
      body: [
        "Написать автору можно через Telegram-бота @GulfOfTrumpBot. Сама игра ничего не отправляет в Telegram: бот видит только то, что вы ему пишете, вместе с вашим ID в Telegram, именем, @username и языком приложения, которые Telegram сообщает любому боту. Он передаёт ваше сообщение в личный Telegram-чат автора, чтобы тот ответил; базы данных у него нет, и текст сообщений он ни в какой журнал не записывает. Что именно он получает и хранит, сказано на его странице: thegulfoftrump.com/ru/privacy/telegram-bot.",
      ],
    },
    {
      title: "Дети",
      body: ["Игра не предназначена для детей младше 13 лет и ничего не узнаёт о возрасте игроков."],
    },
    {
      title: "Связь",
      body: ["Вопросы и просьбы стереть данные: artem@okhten.com или Telegram-бот @GulfOfTrumpBot."],
    },
  ],
};

const uk: PrivacyContent = {
  title: "Конфіденційність",
  updated: "Оновлено 17 грудня 2026 року.",
  intro:
    "Gulf of Trump робить Артем Охтень. У грі немає реклами. Її анонімна статистика вимкнена, поки ви на неї не погодитеся; демосайт рахує відвідування, поки ви це не вимкнете. Нижче – усе, що гра кудись надсилає, і навіщо.",
  sections: [
    {
      title: "Ведучий гри: ChatGPT або ваш API-ключ",
      body: [
        "Ведучий гри – ШІ, якого ви приводите самі й обираєте в налаштуваннях: ваш акаунт ChatGPT; ваш API-ключ Google Gemini, Anthropic Claude, OpenAI, OpenRouter, xAI Grok, DeepSeek, Mistral або Groq; або модель, яку ви запускаєте самі в Ollama чи LM Studio.",
        "З ChatGPT ви входите своїм акаунтом. Ключі входу зберігаються зашифрованими на вашому комп'ютері й надходять лише до OpenAI; розробник їх не бачить.",
        "API-ключ, який ви вводите в налаштуваннях, зберігається зашифрованим на вашому комп'ютері, поруч із ключами входу. Він надходить лише до того сервісу, якому належить, з кожним запитом до нього. Гра більше його не показує й не записує ні в збереження, ні в повідомлення про помилку, ні в журнал, а розробник його не бачить. «Забути ключ» у налаштуваннях видаляє його.",
        "Щоб написати кожен хід, гра надсилає обраному сервісу ваші накази, ваші повідомлення урядам і міністрам і ту частину стану гри, яка потрібна для ходу. Запити до OpenAI – через ChatGPT або з ключем OpenAI – надсилаються з вимкненим зберіганням. Кожен сервіс обробляє отримане за власною політикою конфіденційності та умовами; політика OpenAI: openai.com/policies/privacy-policy. Ollama чи LM Studio на вашому комп'ютері отримують те саме, і тоді ніщо не залишає комп'ютер.",
      ],
    },
    {
      title: "Збереження",
      body: [
        "Партії зберігаються на вашому комп'ютері. Ніхто інший їх не прочитає.",
        "Якщо ви входите через Google (за бажанням), гра зберігає ваше ім'я, адресу пошти, аватар і збереження в базі даних, яку для розробника веде Supabase, – щоб продовжити на іншому комп'ютері. Вихід з акаунта це припиняє; видалення партії видаляє і її хмарну копію. Щоб стерти акаунт і всі його збереження, напишіть на адресу нижче.",
      ],
    },
    {
      title: "Анонімна статистика, лише з вашої згоди",
      body: [
        "Під час першого запуску гра питає, чи хочете ви допомогти анонімною статистикою. Вона вимкнена, поки ви не відповісте «так», і її можна ввімкнути або вимкнути будь-коли: Налаштування → Анонімна статистика. Копія гри, зібрана без бази даних розробника, не питає й нічого не надсилає.",
        "Якщо ви згодні, гра надсилає такі події до тієї самої бази Supabase, де зберігаються хмарні збереження: гру запущено; партію почато або відкрито – з її датою, стартом, країною, режимом і роллю; хід зіграно – з його номером і довжиною, скільки він тривав, скільки токенів витратив, яка модель його написала і чи вдався він або який код помилки; помилка, яку ви побачили, – лише її код; якими головними панелями й діями гри ви користувалися. Кожна подія несе ще версію гри, де вона працює (застосунок для Windows, копія з Microsoft Store, демосайт або браузер), мову інтерфейсу й випадковий номер цієї копії гри. Партію позначено анонімним ключем, який не можна зіставити з її збереженням.",
        "Ніколи не надсилаються: ваші накази, листи й промови, текст ведучого, імена, які ви вводите, ваша пошта, акаунти Google і ChatGPT, будь-які ключі, ваші збереження. Випадковий номер створюється на вашому комп'ютері, не пов'язаний з жодним акаунтом і змінюється на новий, якщо вимкнути статистику й увімкнути знову. У базі немає місця для IP-адрес; як будь-який сервер, Supabase бачить адресу, з якої надійшов запит, і може недовго зберігати її у власних журналах запитів.",
        "Події видаляються автоматично через 12 місяців. Вимкнення статистики одразу припиняє будь-яке надсилання й забуває випадковий номер. Щоб стерти події вашої копії раніше, напишіть на адресу нижче й додайте номер, який показують налаштування, поки статистика ввімкнена.",
      ],
    },
    {
      title: "Оновлення",
      body: [
        "Застосунок для Windows, завантажений з GitHub, перевіряє релізи проєкту на GitHub; GitHub бачить цей запит. Копію з Microsoft Store оновлює Store.",
      ],
    },
    {
      title: "Голос",
      body: [
        "Читання вголос використовує голоси вашої системи або браузера. Голоси, вбудовані у Windows, працюють на вашому комп'ютері; онлайн-голоси Microsoft Edge і Google Chrome надсилають текст, що читається, до Microsoft або Google.",
        "Голосове введення в застосунку для Windows працює на вашому комп'ютері: модель розпізнавання (Whisper, близько 100 МБ) завантажується один раз, з вашої згоди, з jsDelivr і Hugging Face, і після цього ваш голос не залишає комп'ютер. У браузері, який сам розпізнає мову (Chrome, Edge, Safari), запис іде до сервісу його виробника – Google, Microsoft або Apple – за його власними правилами. Мікрофон увімкнено, лише поки світиться його кнопка.",
      ],
    },
    {
      title: "Демосайт",
      body: [
        "Демо на thegulfoftrump.com працює без ШІ та без входу. Його хостинг, Vercel, веде звичайні журнали сервера, наприклад IP-адреси.",
        "Лише демосайт рахує відвідування через Google Analytics, щоб розробник бачив, скільки людей заходить і як вони знаходять сайт: відкриті сторінки, сайт, з якого ви прийшли, країну й місто, пристрій, браузер і мову. Він рахує, поки ви це не вимкнете – плашкою внизу сторінки під час першого відвідування або в «Налаштування → Анонімна статистика». Відвідувачів з ЄС, ЄЕЗ, Великої Британії та Швейцарії спершу питають, і для них підрахунок починається лише після «так». Рекламні функції, персоналізацію реклами та Google Signals вимкнено, ваш акаунт і номер не передаються, а IP-адрес Google Analytics не зберігає. Його cookie (_ga) ставляться, лише поки він рахує. Відвідування зберігаються два місяці. Google обробляє їх за власною політикою конфіденційності: policies.google.com/privacy. Після вимкнення надсилання одразу припиняється, а ці cookie видаляються. Застосунок для Windows і гра на вашому комп'ютері Google Analytics ніколи не завантажують.",
      ],
    },
    {
      title: "Скарги на текст ведучого",
      body: [
        "Текст ведучого пише ШІ просто під час гри. Якщо він образливий, шкідливий або порушує закон, поскаржтеся з гри (кнопка з прапорцем) або з налаштувань. Скарги – відкриті issues на GitHub: копіюйте сам уривок, а не свої особисті дані.",
      ],
    },
    {
      title: "Telegram-бот",
      body: [
        "Написати автору можна через Telegram-бота @GulfOfTrumpBot. Сама гра нічого не надсилає до Telegram: бот бачить лише те, що ви йому пишете, разом з вашим ID у Telegram, ім'ям, @username і мовою застосунку, які Telegram повідомляє будь-якому боту. Він передає ваше повідомлення в особистий Telegram-чат автора, щоб той відповів; бази даних у нього немає, і текст повідомлень він до жодного журналу не записує. Що саме він отримує й зберігає, сказано на його сторінці: thegulfoftrump.com/uk/privacy/telegram-bot.",
      ],
    },
    {
      title: "Діти",
      body: ["Гра не призначена для дітей до 13 років і нічого не дізнається про вік гравців."],
    },
    {
      title: "Зв'язок",
      body: ["Питання та прохання стерти дані: artem@okhten.com або Telegram-бот @GulfOfTrumpBot."],
    },
  ],
};

export const PRIVACY: Record<Locale, PrivacyContent> = { en, ru, uk };
