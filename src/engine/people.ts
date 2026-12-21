import { fixed } from "./dice";
import type { CountryState, GameState, Gender, Locale, Localized, Official, Person, Rulers } from "./types";
import { yearOf } from "./calendar";
import type { FIGURES } from "./figures.data";

/**
 * The people of the game as people: who a leader line names, their sex and
 * their portrait. A name the portrait data knows (scripts/portraits/
 * people.json, in English, Russian and Ukrainian) gets that person's
 * portrait; anyone else gets a shadow of their sex and era. Anyone can lead: a
 * leader line the game master writes is read again, and a minister named to
 * the top post takes their own portrait with them. A name is read by its
 * words, in any order and with or without the patronymic, and the year tells
 * namesakes of different eras apart.
 */

/** Someone the portrait data knows (generated into people.data.ts). */
export interface KnownPerson {
  id: string;
  name: { en: string; ru?: string; uk?: string };
  /** Every other name the person goes by, in any of the three languages: other spellings, the patronymic, surname first. */
  names: string[];
  gender: Gender;
  /** A painted portrait exists in public/portraits. */
  portrait?: true;
  /** The years of birth and death, when known: they tell namesakes of different eras apart. */
  born?: number;
  died?: number;
}

/**
 * Text the accents' rule below leaves as it is but for Й, Ё and Ї: Latin
 * without accents, Russian and Ukrainian letters, the usual dashes, quotes and
 * apostrophes. Most of the seven thousand people's names are such, and the
 * name index is built from them all on a page's first look (a phone spent a
 * tenth of a second on it): they skip the decomposition, which gives the same.
 */
const PLAIN = /^[\x20-\x7eА-яЁёЄєІіЇїҐґ–—’ʼ«»]*$/;
const UNACCENTED: Record<string, string> = { й: "и", Й: "И", ё: "е", Ё: "Е", ї: "і", Ї: "І" };
/** What separates the words of such a text once lowercased: anything but its letters (the apostrophe ʼ is one) and digits. */
const PLAIN_GAPS = /[^a-z0-9а-яєіґʼ]+/;

/** Lowercase words of a name, without accents, so "Мосцицкий" and "Mościcki" each match themselves however written. */
export function nameTokens(text: string): string[] {
  if (PLAIN.test(text)) {
    return text
      .replace(/[йЙёЁїЇ]/g, (c) => UNACCENTED[c])
      .toLowerCase()
      .split(PLAIN_GAPS)
      .filter(Boolean);
  }
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

interface Variant {
  person: KnownPerson;
  tokens: string[];
}

let index: Map<string, Variant[]> | null = null;
/** The same index with each word folded (foldWord), built when a name is not found as written. */
let folded: Map<string, Variant[]> | null = null;
const byId = new Map<string, KnownPerson>();

/**
 * Everyone the game knows by name: public/data/people.json, written by scripts/portraits.mjs. Whoever runs the engine
 * hands it in before anything asks for a person – the server reads the file (src/server/people.ts), the browser fetches
 * it once (src/lib/people.ts), the tests read it in their setup – so the engine stays pure and the data, seven thousand
 * people, is neither in the first script of every page nor copied into each of the server's routes.
 */
let KNOWN_PEOPLE: readonly KnownPerson[] = [];

/** Who held each post on each start date (engine/figures.data.ts): ids among the people, so handed in with them. */
export type Seats = typeof FIGURES;
let SEATS: Seats = {};

/**
 * Hands the engine its people (public/data/people.json) and the posts they held on each date (engine/figures.data.ts),
 * which name nobody without them: a date's page that never loads the people goes without both. The name index is built
 * again when first wanted.
 */
export function setKnownPeople(people: readonly KnownPerson[], seats: Seats): void {
  KNOWN_PEOPLE = people;
  SEATS = seats;
  index = null;
  folded = null;
  byId.clear();
  ownWords.clear();
}

/** Whether the engine has been handed its people. */
export const knownPeopleLoaded = (): boolean => KNOWN_PEOPLE.length > 0;

/** A Russian or Ukrainian patronymic, as the last word of "Surname Name Patronymic". */
const PATRONYMIC = /(вич|вна|ична|івна|ївна)$/;

/** The id of someone the data does not know starts with a sign no portrait id has. */
export const NEW_PERSON = "~";

/** Names by their longest word; a one-word name counts only when it is long enough to be someone's (Sukarno, Hirohito). */
function variants(): Map<string, Variant[]> {
  if (index) return index;
  index = new Map();
  const add = (person: KnownPerson, tokens: string[]) => {
    const key = tokens.reduce((a, b) => (b.length > a.length ? b : a));
    const list = index!.get(key);
    if (list) list.push({ person, tokens });
    else index!.set(key, [{ person, tokens }]);
  };
  for (const person of KNOWN_PEOPLE) {
    for (const name of [person.name.en, person.name.ru, person.name.uk, ...person.names]) {
      if (!name) continue;
      const tokens = [...new Set(nameTokens(name))];
      if (tokens.length < 2 && (tokens[0]?.length ?? 0) < 5) continue;
      add(person, tokens);
      // "Олексій Юрійович Резніков" and "Резніков Олексій Юрійович" are also "Олексій Резніков": the given name and the
      // surname, without the patronymic or middle names. Only for three words or more apart, so "Kim Jong-il" stays
      // whole; never for a monarch's number.
      const last = tokens.at(-1)!;
      if (name.trim().split(/\s+/).length >= 3 && !/\d|^(i|ii|iii|iv|v|vi|vii|viii)$/.test(last)) {
        add(person, PATRONYMIC.test(last) ? [tokens[1], tokens[0]] : [tokens[0], last]);
      }
    }
  }
  return index;
}

/** How long after someone's death a game may still have them alive: a campaign that started before it can run on for decades. */
const OUTLIVED = 30;

/**
 * Whether someone can be meant in a year: born by then and not dead long
 * before the game could have kept them alive. Unknown years count as possible.
 */
export function aliveIn(p: Pick<KnownPerson, "born" | "died">, year: number): boolean {
  return !(p.born && p.born > year) && !(p.died && p.died + OUTLIVED < year);
}

/**
 * 0 for someone of working age in the year as history has it, 1 for someone
 * the game may have kept alive or still a youth: the first is meant before the
 * second ("Gerhard Schröder" in 1964 is the foreign minister, not the student).
 */
const lateness = (p: KnownPerson, year?: number) => (year && ((p.died && p.died < year) || (p.born && year - p.born < 25)) ? 1 : 0);

/**
 * Everyone the text names, the fullest names first; a name inside a fuller one
 * ("George W. Bush" in "George H. W. Bush") is not counted. Given the year,
 * people who cannot be meant then are left out, and of two people with the
 * same name the one alive then comes first: "King Abdullah" in 2014 is the
 * Saudi king, not Jordan's of 1950.
 */
export function findAllKnown(text: string, year?: number): KnownPerson[] {
  return knownIn(text, year).map((v) => v.person);
}

/** Everyone the text names (findAllKnown), each with the name of theirs it was found by. */
function knownIn(text: string, year?: number): Variant[] {
  const words = new Set(nameTokens(text));
  const found = new Map<string, Variant>();
  for (const word of words) {
    for (const v of variants().get(word) ?? []) {
      if (!v.tokens.every((t) => words.has(t))) continue;
      if (year && !aliveIn(v.person, year)) continue;
      const before = found.get(v.person.id);
      if (!before || v.tokens.length > before.tokens.length) found.set(v.person.id, v);
    }
  }
  const all = [...found.values()];
  const kept = all.filter((v) => !all.some((o) => o !== v && o.tokens.length > v.tokens.length && v.tokens.every((t) => o.tokens.includes(t))));
  // Namesakes named by the same words: the one alive in the year, the other only if no one is.
  const same = (a: Variant, b: Variant) => a.tokens.length === b.tokens.length && a.tokens.every((t) => b.tokens.includes(t));
  const best = kept.filter((v) => !kept.some((o) => o !== v && same(o, v) && lateness(o.person, year) < lateness(v.person, year)));
  // In the order the text names them.
  const at = (v: Variant) => Math.min(...v.tokens.map((t) => [...words].indexOf(t)));
  return best.sort((a, b) => at(a) - at(b) || lateness(a.person, year) - lateness(b.person, year));
}

/** Every word a person goes by, in any of their names (nameTokens): built once a person is asked about. */
const ownWords = new Map<string, Set<string>>();
function wordsOf(person: KnownPerson): Set<string> {
  let words = ownWords.get(person.id);
  if (!words) ownWords.set(person.id, (words = new Set([person.name.en, person.name.ru, person.name.uk, ...person.names].flatMap((n) => (n ? nameTokens(n) : [])))));
  return words;
}

/**
 * The person a name means: the first it names (findAllKnown). Found by a name of theirs of two words or more, they are
 * meant whatever else the name holds – a post («Председатель Госплана Максим Захарович Сабуров»), a given name the data
 * lacks («Джеймс Говард Макграт»). Found by a one-word name of theirs, only when every other word of the name, its
 * titles off (bareName), is theirs too, an initial standing for a word of theirs it begins: «Ленин», «В. Ленин», but
 * not «Душан Петрович», a Serbian minister, for Prigozhin, one of whose names is "Петрович" (a run on a small local
 * model, 12 Dec 2026). A form of address that names a sex means someone of it: «Madame Chiang Kai-shek» is his wife.
 */
export function findKnown(text: string, year?: number): KnownPerson | undefined {
  const words = nameTokens(bareName(text) || text);
  const sex = addressedSex(text);
  return knownIn(text, year).find((v) => {
    if (sex && v.person.gender !== sex) return false;
    if (v.tokens.length > 1) return true;
    const theirs = wordsOf(v.person);
    return words.every((word) => theirs.has(word) || (word.length === 1 && [...theirs].some((own) => own.startsWith(word))));
  })?.person;
}

/**
 * A word of a name as two transliterations both write it: Г and Х alike (Hans is «Ганс» in the data and «Ханс» in a
 * model's text, Hess «Гесс» and «Хесс»), Э as Е, the Ukrainian and Russian vowels alike, a doubled letter as one
 * («Ламмерс», «Ламерс»). Latin is left as it is: a name in it has one spelling.
 */
export function foldWord(word: string): string {
  return word
    .replace(/[хґ]/g, "г")
    .replace(/[эє]/g, "е")
    .replace(/[іы]/g, "и")
    .replace(/ʼ/g, "")
    .replace(/(\p{L})\1+/gu, "$1");
}

/** The name index again, each word folded (foldWord). */
function foldedVariants(): Map<string, Variant[]> {
  if (folded) return folded;
  folded = new Map();
  for (const list of variants().values()) {
    for (const v of list) {
      const tokens = [...new Set(v.tokens.map(foldWord))];
      const key = tokens.reduce((a, b) => (b.length > a.length ? b : a));
      const at = folded.get(key);
      if (at) at.push({ person: v.person, tokens });
      else folded.set(key, [{ person: v.person, tokens }]);
    }
  }
  return folded;
}

/** Everyone a name means written in another transliteration (foldWord): for a name the exact index does not know. */
function findAllLoose(text: string, year?: number): KnownPerson[] {
  const words = new Set(nameTokens(text).map(foldWord));
  const found = new Map<string, Variant>();
  for (const word of words) {
    for (const v of foldedVariants().get(word) ?? []) {
      if (!v.tokens.every((t) => words.has(t)) || (year && !aliveIn(v.person, year))) continue;
      const before = found.get(v.person.id);
      if (!before || v.tokens.length > before.tokens.length) found.set(v.person.id, v);
    }
  }
  const all = [...found.values()];
  const most = Math.max(0, ...all.map((v) => v.tokens.length));
  return all.filter((v) => v.tokens.length === most).sort((a, b) => lateness(a.person, year) - lateness(b.person, year)).map((v) => v.person);
}

/** Where an official sits: the date the game started on and the country, whose people the data has by post (figures.data.ts). */
export interface Seat {
  date: string;
  country: string;
}

/** The player's seat in a game: its start date and the player's country. */
export const seatOf = (state: Pick<GameState, "scenarioId" | "player">): Seat => ({ date: state.scenarioId, country: state.player });

/**
 * The posts of a country on a start date and who held them (engine/figures.data.ts), as handed in with the people: none
 * before them, when no id would name anyone anyway. The engine reads the data here only, so the browser fetches it once.
 */
export const seatsOn = (date: string, country: string): Partial<Record<string, string[]>> | undefined => SEATS[date]?.[country];

/** The people the data has in a country on a start date: the post's own first, then the rest of the country's. */
function seatPeople(seat: Seat, post: string): string[] {
  const posts = seatsOn(seat.date, seat.country);
  if (!posts) return [];
  return [...new Set([...(posts[post] ?? []), ...Object.values(posts).flatMap((ids) => ids ?? [])])];
}

/** Words after a surname that are not it. */
const SUFFIX = /^(jr|sr|ii|iii|iv|младший|старший|молодший|мл|ст)$/;

/** A name's words folded (foldWord), without the number or "Jr." after the surname: folded first, "III" would read "i". */
function surnameWords(name: string): string[] {
  const words = nameTokens(bareName(name));
  while (words.length > 1 && SUFFIX.test(words.at(-1)!)) words.pop();
  return words.map(foldWord);
}

/**
 * One of a seat's people by the surname, in any transliteration: «Г. Ламмерс», «Хайнрих Ламмерс» for Hans Heinrich
 * Lammers in Germany of 1939. An initial must agree with the given name's; a full given name may be spelt any way.
 */
function bySurname(name: string, year: number, ids: readonly string[]): KnownPerson | undefined {
  const words = surnameWords(name);
  const surname = words.at(-1);
  if (!surname || surname.length < 3) return undefined;
  const initial = words.length > 1 && words[0].length === 1 ? words[0] : undefined;
  return ids
    .map((id) => knownById(id))
    .find((p): p is KnownPerson => {
      if (!p || !aliveIn(p, year)) return false;
      return [p.name.en, p.name.ru, p.name.uk, ...p.names].some((n) => {
        const own = surnameWords(n ?? "");
        return own.length > 1 && own.at(-1) === surname && (!initial || own[0][0] === initial);
      });
    });
}

/**
 * The person an official's name means: the exact name first, then the name in another transliteration, then – where
 * the seat is known – the surname among the people of that country, date and post. Of namesakes, the seat's own.
 */
function officialKnown(name: string, year: number, post: string, seat?: Seat): KnownPerson | undefined {
  const ids = seat ? seatPeople(seat, post) : [];
  const exact = findAllKnown(name, year);
  const loose = exact.length ? [] : findAllLoose(name, year);
  const own = [...exact, ...loose].find((p) => ids.includes(p.id));
  if (own) return own;
  const seated = ids.length ? bySurname(name, year, ids) : undefined;
  // An initial and a surname («Р. Кеннеди») match a one-word name of someone else (John Kennedy): the seat's namesake with
  // that initial is meant (Robert Kennedy, the Attorney General of 1964).
  const initialled = (nameTokens(bareName(name))[0]?.length ?? 0) === 1;
  return (initialled ? seated : undefined) ?? exact[0] ?? loose[0] ?? seated;
}

export function knownById(id: string): KnownPerson | undefined {
  if (!byId.size) for (const p of KNOWN_PEOPLE) byId.set(p.id, p);
  return byId.get(id);
}

/** The share of women among the people in power, by year: few before the 1970s. */
export function womenShare(year: number): number {
  if (year < 1920) return 0.01;
  if (year < 1960) return 0.02;
  if (year < 1980) return 0.04;
  if (year < 2000) return 0.1;
  if (year < 2015) return 0.2;
  return 0.25;
}

/** The sex of someone nobody has described, by a roll fixed for the name, so it never changes. */
export function guessGender(name: string, year: number): Gender {
  return fixed(`gender:${nameTokens(name).join(" ")}`) < womenShare(year) ? "female" : "male";
}

/**
 * Forms of address, in English, Russian and Ukrainian and the foreign ones the game's prose borrows, by the sex they
 * name. One place for them all: a name is meant without them, as without a title («Товарищ Сталин» is Stalin), and
 * one that names a sex means only someone of it – «Madame Mao» is not Mao Zedong (findKnown).
 */
const ADDRESS: Record<Gender | "any", string> = {
  any: "comrade citizen doctor dr товарищ доктор товариш",
  male: "mr mister monsieur herr señor senor signor гражданин господин пан мистер месье мсье герр сеньор синьор громадянин добродій містер гер сеньйор синьйор",
  female:
    "mrs ms miss madam madame mme frau señora senora signora гражданка госпожа пани миссис мисс мадам фрау сеньора синьора громадянка добродійка пані місіс міс сеньйора синьйора",
};
const ADDRESS_WORDS = Object.values(ADDRESS).join(" ");
const ADDRESS_SEX = new Map<string, Gender>((["male", "female"] as const).flatMap((sex) => ADDRESS[sex].split(" ").map((word) => [word, sex] as const)));

const TITLE_WORDS = new Set(
  `president pm premier prime minister king queen emperor kaiser tsar sultan shah emir chancellor chairman general secretary first party leader supreme paramount field marshal generalissimo führer duce caudillo regent prince crown chief of state the high representative transitional vice-president acting head commander army sir mullah
  президент президентка премьер-министр премьер прем'єр-міністр прем'єр прем'єрка премьерша председательница головуюча король королева император імператор кайзер царь цар султан шах канцлер канцлерка председатель голова генерал генеральный генеральний секретарь секретар первый перший лидер лідер партии партії верховный верховний руководитель керівник маршал фюрер дуче регент принц министр міністр глава государства держави временный тимчасовий командующий командувач сэр сер фельдмаршал и.о. в.о.
  ${ADDRESS_WORDS}`
    .split(/\s+/)
    .filter(Boolean),
);

/** A word that stands before a name as a title or a form of address; "Mr." as "Mr". */
const isTitleWord = (word: string) => {
  const lower = word.toLowerCase();
  return TITLE_WORDS.has(lower) || TITLE_WORDS.has(lower.replace(/\.$/, ""));
};

/** The sex the forms of address before a name name («Mrs», «пані»), when they name one (ADDRESS). */
function addressedSex(part: string): Gender | undefined {
  for (const word of part.replace(/\([^)]*\)/g, " ").trim().split(/\s+/)) {
    if (!isTitleWord(word)) return undefined;
    const sex = ADDRESS_SEX.get(word.toLowerCase().replace(/\.$/, ""));
    if (sex) return sex;
  }
  return undefined;
}

/** A name without the titles in front of it and the clauses after it: "PM Shigeru Yoshida, under …" → "Shigeru Yoshida". */
export function bareName(part: string): string {
  const head = part.replace(/\([^)]*\)/g, " ").split(/,| under | при | під /)[0];
  const words = head.trim().split(/\s+/);
  let i = 0;
  while (i < words.length - 1 && isTitleWord(words[i])) i += 1;
  return words.slice(i).join(" ").trim();
}

/** Leader lines of a land with no government at all: Somalia from 1991 until the Transitional National Government of 2000. */
export const NO_GOVERNMENT: ReadonlySet<string> = new Set(["No central government since 1991"]);

/** Lines of a scenario that name nobody in power. */
const NOBODY = new Set(["directed from Hanoi", "Georges Bidault's government fell on 24 June", ...NO_GOVERNMENT]);

const asPerson = (k: KnownPerson): Person => ({ id: k.id, name: k.name.en, gender: k.gender, ...(k.portrait ? { portrait: k.id } : {}) });

/** Someone by name: the known person if the data has them, otherwise a new one, shown as a shadow of their sex. */
export function personFor(name: string, year: number, gender?: Gender): Person {
  const known = findKnown(name, year);
  if (known) return asPerson(known);
  const bare = bareName(name) || name.trim();
  return { id: `${NEW_PERSON}${nameTokens(bare).join("-").slice(0, 60) || "unknown"}`, name: bare, gender: gender ?? addressedSex(name) ?? guessGender(bare, year) };
}

/**
 * A crowned head's title at the start of a line, in English, Russian or Ukrainian. The title ends at a space, a comma, a
 * full stop, a bracket or the line's end, not at `\b`: JavaScript's word boundary knows only ASCII letters, so it found
 * none after «король». ISIL's emir (2014) is no crown.
 */
const MONARCH =
  /^(king|queen|emperor|kaiser|tsar|sultan|shah|prince regent|regent|grand duke|grand duchess|emir(?! abu bakr)|король|королева|император|імператор|кайзер|царь|цар|султан|шах|регент|принц-регент|великий герцог|великая герцогиня|велика герцогиня|эмир(?! абу бакр)|емір(?! абу бакр))(?=[\s,.(]|$)/i;
/** A title or a leader line that names a crowned head: "Emperor Franz Joseph I", "King George V". */
export const crownedTitle = (text: string): boolean => MONARCH.test(text.trim());
/** Where the crown still ruled in 1914 rather than reigned. */
const RULING_CROWNS_1914 = new Set(["germany", "russia", "austria-hungary", "ottoman", "bulgaria", "montenegro", "japan"]);

/** The people of a leader line, in its order, and which of them leads. */
export function rulersOf(line: string, tag: string, year: number, gender?: Gender): Rulers {
  const parts = line
    .split(";")
    .map((p) => p.trim())
    .filter(Boolean);
  const people: Person[] = [];
  const firstOf: number[] = [];
  for (const part of parts) {
    firstOf.push(people.length);
    if (NOBODY.has(part)) continue;
    const known = findAllKnown(part, year);
    if (known.length) {
      for (const k of known) if (!people.some((p) => p.id === k.id)) people.push(asPerson(k));
    } else {
      people.push(personFor(part, year, gender));
    }
  }
  // Under a king who reigns, the head of government leads.
  const crowned = parts.length > 1 && MONARCH.test(parts[0]) && !(year < 1918 && RULING_CROWNS_1914.has(tag));
  const leadPart = crowned ? 1 : 0;
  const lead = Math.min(firstOf[leadPart] ?? 0, Math.max(0, people.length - 1));
  return { line, people, lead };
}


/**
 * Reads every leader line that changed since its people were read (or never
 * were, or every line when `all`), in place. `genders` carries the sex the
 * game master gave a new leader, by country. Someone new keeps the record
 * they had — the sex the game master gave them; someone the data knows is
 * read afresh, so a portrait added in a later version reaches an old save.
 */
export function syncRulers(state: Pick<GameState, "countries" | "date">, genders?: Map<string, Gender>, all = false): void {
  const year = yearOf(state.date);
  for (const country of Object.values(state.countries)) {
    if (!country.leader) {
      delete country.rulers;
      continue;
    }
    if (!all && country.rulers?.line === country.leader) continue;
    const before = new Map((country.rulers?.people ?? []).map((p) => [p.id, p]));
    const next = rulersOf(country.leader, country.tag, year, genders?.get(country.tag));
    next.people = next.people.map((p) => (p.id.startsWith(NEW_PERSON) ? (before.get(p.id) ?? p) : p));
    country.rulers = next;
  }
}

/** A copy of the state with every leader line read again. */
export function withRulers<T extends Pick<GameState, "countries" | "date">>(state: T): T {
  const countries = Object.fromEntries(Object.entries(state.countries).map(([tag, c]) => [tag, { ...c }])) as Record<string, CountryState>;
  const next = { ...state, countries };
  syncRulers(next, undefined, true);
  return next;
}

/**
 * An official with their sex and portrait: the data's if it knows the name, else what the game master said, else a fixed
 * guess. With the seat (the start date and the country), a name the data does not have as written is looked for by the
 * surname among that country's people (officialKnown).
 */
export function dressOfficial<T extends Official>(o: T, year: number, seat?: Seat): T {
  const known = officialKnown(o.name, year, o.post, seat);
  if (known) {
    const dressed: T = { ...o, gender: known.gender };
    if (known.portrait) dressed.portrait = known.id;
    else delete dressed.portrait;
    return dressed;
  }
  // Someone the data no longer knows (dropped as a namesake, say) keeps no portrait from an older save.
  if (!o.portrait) return o.gender ? o : { ...o, gender: guessGender(o.name, year) };
  const plain: T = { ...o, gender: o.gender ?? guessGender(o.name, year) };
  delete plain.portrait;
  return plain;
}

/** A copy of the state with its leader lines read and its ministers and their deputies given their sex and portraits; safe to run on every load. */
export function withPeople(state: GameState): GameState {
  const year = yearOf(state.date);
  const next = withRulers(state);
  const seat = seatOf(state);
  return {
    ...next,
    ...(state.officials?.length ? { officials: state.officials.map((o) => dressOfficial(o, year, seat)) } : {}),
    ...(state.deputies?.length ? { deputies: state.deputies.map((d) => dressOfficial(d, year, seat)) } : {}),
  };
}

/** Whether two names are the same person: the same known person, or the same words. */
export function samePerson(a: string, b: string): boolean {
  const ka = findKnown(a);
  const kb = findKnown(b);
  if (ka || kb) return ka?.id === kb?.id;
  return nameTokens(bareName(a)).join(" ") === nameTokens(bareName(b)).join(" ");
}

// What a model writes in a name's place when it does not know the holder: whole words, and phrases of words, in the three
// languages. Words, not substrings, and no word a surname may be: "Неизвестный" (Ernst Neizvestny) and "Ганна Невідома"
// are names, so those forms make a placeholder only as the whole name («Невідомий»).
const PLACEHOLDER_WORDS = new Set([
  "unknown", "unnamed", "unidentified", "unverified", "unconfirmed", "vacant", "vacancy", "tbd", "tba", "tbc",
  "неизвестно", "неизвестен", "неизвестна", "неизвестное", "вакансия", "вакантно", "вакантен", "вакантна",
  "невідомо", "невідоме", "вакансія", "вакантний",
]);
const PLACEHOLDER_ALONE = new Set(["none", "нет", "немає", "неизвестный", "неизвестная", "неизвестные", "невідомий", "невідома", "невідомі"]);
const PLACEHOLDER_PHRASES = [
  "not verified", "not confirmed", "not known", "not named", "not established", "not identified", "not available", "not applicable",
  "to be determined", "to be announced", "to be confirmed", "no data", "no name",
  "не подтверждено", "не подтверждён", "не подтвержден", "не установлено", "не установлен", "не назван", "не названо", "нет данных",
  "не підтверджено", "не встановлено", "не встановлений", "не названо", "немає даних",
];

/**
 * Whether a name is no name: what a model puts where it does not know who
 * held a post – "Officeholder not verified", "Unknown", "TBD", «вакансия»,
 * «невідомо», "N/A", a dash. Such a "person" leaves the post vacant.
 */
export function placeholderName(name: string): boolean {
  const text = name.normalize("NFKC").toLowerCase().replace(/ё/g, "е").trim();
  if (/^(n\/a|n\.a\.|[-\u2013\u2014]+|\?+|\.+)$/.test(text)) return true;
  const words = text.split(/[^\p{L}\p{N}’']+/u).filter(Boolean);
  if (!words.length) return true;
  if (words.some((w) => PLACEHOLDER_WORDS.has(w)) || words.every((w) => PLACEHOLDER_ALONE.has(w))) return true;
  const joined = ` ${words.join(" ")} `;
  return PLACEHOLDER_PHRASES.some((p) => joined.includes(` ${p.replace(/ё/g, "е")} `));
}

/**
 * Whether a record's name and another are the same person where the two may be written differently – "Ruslan
 * Khasbulatov" in the record, "Khasbulatov" or "R. Khasbulatov" in a list: the known ones by who they are, the rest by
 * the surname and, where both give one, the first name's initial.
 */
export function likelySame(a: string, b: string): boolean {
  if (samePerson(a, b)) return true;
  if (findKnown(a) && findKnown(b)) return false;
  const ta = nameTokens(bareName(a));
  const tb = nameTokens(bareName(b));
  if (!ta.length || !tb.length || ta[ta.length - 1] !== tb[tb.length - 1]) return false;
  return ta.length === 1 || tb.length === 1 || ta[0][0] === tb[0][0];
}

/**
 * Who leads a country now, as a person: the one its leader line puts in
 * charge — the ruler, not a ceremonial head of state (Kim Il-sung, not the
 * Presidium's chairman; Stalin, not Kalinin). The line is rebuilt from the
 * cabinet when power changes hands, so it stays the record. For the player's
 * government the cabinet's entry for that person adds the title and portrait;
 * the cabinet's own head is used only when the line names nobody.
 */
export function leaderOf(state: Pick<GameState, "countries" | "player" | "officials" | "date">, tag: string): (Person & { title?: string }) | undefined {
  const rulers = state.countries[tag]?.rulers;
  const lead = rulers?.people[rulers.lead];
  if (tag !== state.player || !state.officials?.length) return lead;
  const year = yearOf(state.date);
  const dress = (o: Official) => {
    const dressed = dressOfficial(o, year);
    const known = findKnown(dressed.name, year);
    return { id: known?.id ?? lead?.id ?? `${NEW_PERSON}${nameTokens(dressed.name).join("-")}`, name: dressed.name, gender: dressed.gender ?? lead?.gender ?? "male", ...(dressed.portrait ? { portrait: dressed.portrait } : lead?.portrait ? { portrait: lead.portrait } : {}), title: dressed.title };
  };
  if (lead) {
    // The line may keep a title the name reader does not know ("Президентка …"): its end is the cabinet's name.
    const same = state.officials.find((o) => samePerson(o.name, lead.name) || lead.name.endsWith(` ${o.name}`));
    return same ? dress(same) : lead;
  }
  // A line naming nobody: the cabinet's head of government under a reigning king, else its head of state.
  const head = state.officials.find((o) => o.post === "head");
  const government = state.officials.find((o) => o.post === "government");
  const crowned = head && (MONARCH.test(head.title) || MONARCH.test(head.name));
  const chosen = crowned && government ? government : (head ?? government);
  return chosen ? dress(chosen) : undefined;
}

/**
 * The cabinet's entry for the player's own leader, when one of the two top
 * posts holds them: the leader's card shows it, and the list of ministers
 * leaves it out — the player does not replace themselves. The other top post
 * stays a minister's (a ceremonial head of state, a premier under a ruling
 * president).
 */
export function leaderOfficial(state: Pick<GameState, "countries" | "player" | "officials" | "date">): Official | undefined {
  const leader = leaderOf(state, state.player);
  if (!leader) return undefined;
  return state.officials?.find((o) => (o.post === "head" || o.post === "government") && samePerson(o.name, leader.name));
}

/**
 * A leader line as each language reads it: where the game knows everyone it
 * names, their names in that language without the line's English titles
 * ("President Kenneth Kaunda" is Кеннет Каунда in a Russian report); the
 * line as it stands otherwise.
 */
export function leaderLineIn(line: string, tag: string, year: number): Localized {
  const { people } = rulersOf(line, tag, year);
  const known = people.flatMap((p) => knownById(p.id) ?? []);
  if (!known.length || known.length < people.length) return { en: line, ru: line, uk: line };
  const names = (locale: "ru" | "uk") => known.map((k) => k.name[locale] ?? k.name.en).join(", ");
  return { en: line, ru: names("ru"), uk: names("uk") };
}

/** A person's name in the interface language, when the data knows it. */
/** A name as the player's language writes it, when it is a known person's (a commander the engine named); else as it stands. */
export function knownName(name: string, locale: Locale): string {
  const known = findKnown(name);
  return known ? (known.name[locale] ?? known.name.en) : name;
}

export function personName(p: Pick<Person, "id" | "name">, locale: Locale): string {
  const known = knownById(p.id);
  return known ? (known.name[locale] ?? known.name.en) : p.name;
}

/** The eras the shadows dress for. */
export type ShadowEra = 1910 | 1940 | 1960 | 1990 | 2020;

/**
 * How many shadows each era has, by sex: public/portraits/_shadow-<era>-<sex>-<n>.avif,
 * drawn by scripts/portraits/shadows.mjs (SHADOW_ERAS) and painted by npm run portraits.
 */
export const SHADOW_LOOKS: Record<ShadowEra, Record<Gender, number>> = {
  1910: { male: 6, female: 3 },
  1940: { male: 6, female: 3 },
  1960: { male: 6, female: 3 },
  1990: { male: 6, female: 3 },
  2020: { male: 6, female: 4 },
};

/** The era a year's people dress for: 1914; the forties; the fifties to seventies; the nineties; today. */
export function shadowEra(year: number): ShadowEra {
  if (year < 1930) return 1910;
  if (year < 1950) return 1940;
  if (year < 1980) return 1960;
  if (year < 2005) return 1990;
  return 2020;
}

/**
 * The picture to show: the person's portrait, or a shadow of their sex and
 * of the year's era, the same one for a name every time it is drawn.
 */
export function portraitSrc(p: { portrait?: string; gender?: Gender; name?: string; year?: number }): string {
  if (p.portrait) return `/portraits/${p.portrait}.avif`;
  const era = shadowEra(p.year ?? 2022);
  const sex = p.gender ?? "male";
  const look = Math.floor(fixed(`look:${nameTokens(p.name ?? "").join(" ")}`) * SHADOW_LOOKS[era][sex]);
  return `/portraits/_shadow-${era}-${sex}-${look}.avif`;
}
