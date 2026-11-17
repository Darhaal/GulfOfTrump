/**
 * How the game speaks of Ukraine in Russian and Ukrainian: «в Украине», «в
 * Украину», «из Украины» – never «на Украине», «на Украину», «с Украины». The
 * game master is told so (WORDING_RULE, in every request's instructions) and
 * its text is put right as it streams (server/chatgpt/responses.ts), the way
 * its long dashes are shortened.
 *
 * Only the preposition of place is changed. Where «на» or «с» belongs to the
 * verb – «напала на Украину», «давление на Украину», «ответственность лежит
 * на Украине», «снять с Украины санкции», «начать с Украины» – it stays:
 * - «на Украине» is the place nearly always, so it changes unless a word that
 *   takes «на» stands before it (KEEP_AT);
 * - «на Украину» and «с Украины» change only where a word of movement stands
 *   near them (TO, FROM) – the nearest such word within the clause decides,
 *   and one that governs the preposition (KEEP_TO, KEEP_FROM) leaves it.
 * A phrase the rules do not know is left as the model wrote it.
 */

/** The line for the game master's instructions. */
export const WORDING_RULE =
  'In Russian write «в Украине», «в Украину», «из Украины» – never «на Украине», «на Украину», «с Украины» – and in Ukrainian «в Україні» (or «в Україну», «з України»), never «на Україні». This is the preposition of place only: where the verb takes «на» or «с» it stays («напала на Украину», «давление на Украину», «снять с Украины санкции»).';

const LETTER = "А-Яа-яЁёІіЇїЄєҐґ";
/** The preposition, the space after it and the country's name in the three cases (Russian), and the place and the direction in Ukrainian. */
const PHRASE = new RegExp(`(на|с)([ \\u00A0]+)(Украине|Украину|Украины|Україні|Україну)(?![${LETTER}])`, "giu");
const WORD = new RegExp(`[${LETTER}]+(?:-[${LETTER}]+)*`, "gu");
/** A clause ends here: a word beyond it does not govern the preposition. */
const CLAUSE = /[,.;:!?()«»"–—\n\\]/u;
/** How many words back, and forward, a governing word is looked for. */
const REACH = 4;
/** The longest stretch a decision waits for: the words after the phrase are awaited this far. */
const HOLD = 72;
/** The start of a phrase at the very end of what has come: the preposition or its first letter, and as much of the name as is there. */
const BEGUN = /(?:н|(?:на|с)(?:[  ]+(?:У(?:к(?:р(?:а(?:[иї](?:н[еуыі]?)?)?)?)?)?)?)?)$/iu;
/** How much of what was given out is kept for the words before a phrase: a clause's last four, with room to spare. */
const KEPT = 240;

const stems = (list: string) => new RegExp(`^(?:${list.trim().split(/\s+/).join("|")})`, "iu");

/** Words that take «на» with the place they stand on: the phrase is not about where. */
const KEEP_AT = stems("сказ скаж отраз отраж сосредото сфокус зацикл помеш леж ляж ляг лёг легл вис повис настаив настоя специализ нажи паразит спекул завяз замкн клином");
/** Movement to a place: with these «на Украину» is the direction. */
const TO = stems(
  "поех поед едет едут еду едем ехал езд приех приед приезж уех уед уезж выех выезж въех въезж заех переех переезж прибы прибуд верну вернё возвра возвращ отправ направ посла посыл ввоз ввез ввёз ввод введ ввел ввёл вторг вторж поставк постав экспорт вывоз вывез вывёз достав переброс перебр перевод перевед перевел перевёл перемест эваку бежа бегут сбежа убежа эмигр мигр депорт высла высыл выдвор прилет прилёт лете лети вылет вылете визит поездк командиров въезд выезд рейс транзит приглас попа проник прорва вош войд войти вход заш зайд зайти отступ отош отойти",
);
/** Words that take «на» with their object: an attack, pressure, a claim, a burden, a share. */
const KEEP_TO = stems(
  "напа нападе наступ давл дави давя надав нажим нажа влия повлия воздейств претен посяг покуш атак удар обруш поход возлож возлаг налож наклад свали перелож взгляд виды право права правом ставк расч надежд наде рассчит полага полож опира ориент оглядк похож работа нацел распростр приходи приходя пришл придётся пада падё ложи ляж легл жал ссыл указ намек намёк обмен трат потрат выдел спрос цены цена цену ценам эмбарго запрет санкц ответ реакц смотр равня зол$ злит обид охот клевет монопол заявк мандат квот тариф пошлин",
);
/** Movement from a place, and what comes from one: with these «с Украины» is where from. */
const FROM = stems(
  "верну вернё возвра возвращ приех приед приезж прибы прибуд уех уед уезж выех выезж бежа бегут сбежа убежа эмигр мигр вывоз вывез вывёз вывод вывед вывел вывёл импорт поставк постав экспорт привез привёз привоз достав эваку депорт высла высыл выдвор изгна прилет прилёт вылет отступ отош отойти ушл ушёл уход уйти уйд выш выход выйти выйд переех переезж переброс перебр перевод перевед перевел перевёл поступ приход прихож пришл пришёл приш идут идёт шли шёл новост вест извести сообщ сведен донесен телеграмм репортаж кадр беженц беженк выходц родом уроженц гост делегац товар зерн газ нефт угол уголь продукц хлеб рабоч специалист родственник звон письм",
);
/** Words that take «с» with whom a thing is taken from, or where a row begins. */
const KEEP_FROM = stems("начина начн нача начат начин сня сним снят взыск треб спрос спраш пример бер брать брал взя возьм получ взима собира содра стряс списа списыв хват довольно");

/** The nearest word that decides, among `words` taken from the phrase outwards: true to change, false to keep, null when none does. */
function decides(words: string[], change: RegExp, keep: RegExp): boolean | null {
  for (const w of words.slice(0, REACH)) {
    if (keep.test(w)) return false;
    if (change.test(w)) return true;
  }
  return null;
}

/** The words of the clause before the phrase, the nearest first; and those after it. */
function around(before: string, after: string): { back: string[]; ahead: string[] } {
  const left = before.split(CLAUSE).pop() ?? "";
  const right = after.split(CLAUSE)[0] ?? "";
  return { back: (left.match(WORD) ?? []).reverse(), ahead: right.match(WORD) ?? [] };
}

/** The preposition the phrase should have, in its own case of letters; null to leave it. */
function better(preposition: string, name: string, before: string, after: string): string | null {
  const on = preposition.toLowerCase() === "на";
  const form = name.toLowerCase();
  const { back, ahead } = around(before, after);
  let change: boolean;
  if (form === "украине" || form === "україні") {
    if (!on) return null;
    change = !(back[0] && KEEP_AT.test(back[0]));
  } else if (form === "украину" || form === "україну") {
    if (!on) return null;
    change = decides(back, TO, KEEP_TO) ?? decides(ahead, TO, KEEP_TO) ?? false;
  } else {
    if (on) return null;
    change = decides(back, FROM, KEEP_FROM) ?? decides(ahead, FROM, KEEP_FROM) ?? false;
  }
  if (!change) return null;
  const word = on ? "в" : "из";
  return preposition[0] === preposition[0].toUpperCase() ? word[0].toUpperCase() + word.slice(1) : word;
}

/**
 * The game master's text put right piece by piece. `push` takes what has
 * come and gives what is settled: all of it, but for a phrase still waiting
 * for the words after it or one just begun, so the stream runs behind only
 * around the country's name; `end` gives the rest.
 */
export function wordingStream(): { push: (delta: string) => string; end: () => string } {
  // The text not given out yet, as the model wrote it; and the end of what was given out, for the words before a phrase.
  let held = "";
  let given = "";
  /** Where the settled text ends: before the first phrase the last HOLD characters hold, and before one begun at the very end. */
  const settled = (): number => {
    PHRASE.lastIndex = Math.max(0, held.length - HOLD);
    const waiting = PHRASE.exec(held)?.index ?? held.length;
    return Math.min(waiting, BEGUN.exec(held)?.index ?? held.length);
  };
  const give = (final: boolean): string => {
    const limit = final ? held.length : settled();
    if (limit <= 0) return "";
    let out = "";
    let at = 0;
    let stop = limit;
    PHRASE.lastIndex = 0;
    for (let m = PHRASE.exec(held); m && m.index < limit; m = PHRASE.exec(held)) {
      const [whole, preposition, space, name] = m;
      const before = given + held.slice(0, m.index);
      // Only a word of its own counts, not the end of a longer one («страна Украине»); an escape of the answer's JSON (\n) before it is no word.
      const own = !new RegExp(`[${LETTER}A-Za-z]$`, "u").test(before) || /\\[nrtbf]$/.test(before);
      const word = own ? better(preposition, name, before, held.slice(m.index + whole.length)) : null;
      const end = m.index + whole.length;
      out += held.slice(at, m.index) + (word ? word + space + name : whole);
      at = end;
      // A phrase that crosses the limit goes out whole.
      if (end > stop) stop = end;
    }
    if (at < stop) out += held.slice(at, stop);
    given = (given + held.slice(0, stop)).slice(-KEPT);
    held = held.slice(stop);
    return out;
  };
  return {
    push: (delta) => {
      held += delta;
      return give(false);
    },
    end: () => give(true),
  };
}

/** A whole text put right at once. */
export function inUkraine(text: string): string {
  const stream = wordingStream();
  return stream.push(text) + stream.end();
}

/** Letters the Latin and the Cyrillic alphabets draw alike, each way. */
const LATIN_AS_CYRILLIC: Record<string, string> = { a: "а", c: "с", e: "е", o: "о", p: "р", x: "х", y: "у", A: "А", B: "В", C: "С", E: "Е", H: "Н", K: "К", M: "М", O: "О", P: "Р", T: "Т", X: "Х" };
const CYRILLIC_AS_LATIN: Record<string, string> = Object.fromEntries(Object.entries(LATIN_AS_CYRILLIC).map(([latin, cyrillic]) => [cyrillic, latin]));
const MIXED_WORD = /[A-Za-z\u0400-\u04FF]+/g;

/**
 * A word written in two alphabets at once is written in one: a model that
 * spells a foreign name letter by letter now and then leaves a look-alike of
 * the other alphabet in it ("Срджa Божович" with a Latin a, "Тage" with a
 * Cyrillic Т) – the same to the eye, wrong to a search, a sort and a voice.
 * The word takes the alphabet most of its letters are in, and only when its
 * odd letters all have a twin there; anything else is left as it stands.
 */
export function oneScript(text: string): string {
  if (!/[A-Za-z]/.test(text) || !/[\u0400-\u04FF]/.test(text)) return text;
  return text.replace(MIXED_WORD, (word) => {
    const latin = word.match(/[A-Za-z]/g)?.length ?? 0;
    const cyrillic = word.length - latin;
    if (!latin || !cyrillic) return word;
    const table = cyrillic >= latin ? LATIN_AS_CYRILLIC : CYRILLIC_AS_LATIN;
    const odd = cyrillic >= latin ? /[A-Za-z]/ : /[\u0400-\u04FF]/;
    let out = "";
    for (const ch of word) {
      if (!odd.test(ch)) out += ch;
      else if (table[ch]) out += table[ch];
      else return word;
    }
    return out;
  });
}

/** Every text of an answer, each word in one alphabet (oneScript); keys and the answer's shape are left alone. */
export function oneScriptDeep<T>(value: T): T {
  if (typeof value === "string") return oneScript(value) as T;
  if (Array.isArray(value)) return value.map(oneScriptDeep) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, oneScriptDeep(v)])) as T;
  return value;
}
