// Russian and Ukrainian spellings for the Latin names of places that no source names (scripts/towns.mjs, for the towns of towns.json):
// a practical transcription by the language the place's country writes in, the way a Russian or a Ukrainian map spells foreign
// names – Pinyin by Palladius's table, Hepburn by Polivanov's, French, Spanish, Portuguese, Italian, German … by their spelling rules.
// It is the last resort, after GeoNames' own tagged names, Wikidata's labels and the Cyrillic alternates: every rule here is measured
// on the places that do have a name from those sources (tests/translit.test.ts keeps the rate per language).
//
// A rule is [what is read, Russian, Ukrainian (omitted: the same), where it applies]; at each place the longest rule that applies wins.
// `where` is { before: a regular expression on the letters read so far, after: on the letters still to read, word: "start" | "end" | "only" }.

/** The letters of a transcription that are vowels (for the rules that depend on a vowel before or after). */
const VOWELS = "aeiouyáàâãäåæéèêëíìîïóòôõöøúùûüýœāēīōū";
const V = `[${VOWELS}]`;
const C = `[^${VOWELS}\\s'-]`;

/** Each Russian letter Ukrainian spells another way, for the same sound (Шеффилд – Шеффілд, Нуэво-Ларедо – Нуево-Ларедо). */
const TO_UKRAINIAN = { и: "і", ы: "и", э: "е", ъ: "'", И: "І", Ы: "И", Э: "Е", Ъ: "'" };

/** A Russian spelling of a name turned into the Ukrainian one of the same sounds, letter for letter (all at once, so и and ы do not meet). */
export function ukrainian(ru) {
  return ru.replace(/[иыэъИЫЭЪ]/g, (c) => TO_UKRAINIAN[c]).replace(/ё/g, "йо").replace(/Ё/g, "Йо");
}

/** A Ukrainian name as a source gives it: kept, unless it is written with letters only Russian has (ы э ё ъ), as Natural Earth's is for a few places. */
export function ukrainianForm(name) {
  return /[ыэёъЫЭЁЪ]/.test(name) ? ukrainian(name) : name;
}

/** A language's rules, read longest first. */
function compile(rules) {
  const list = rules.map(([read, ru, uk, where]) => ({ read, ru, uk: uk ?? null, where: where ?? {} }));
  list.sort((a, b) => b.read.length - a.read.length);
  const index = new Map();
  for (const rule of list) {
    const letter = rule.read[0];
    index.set(letter, [...(index.get(letter) ?? []), rule]);
  }
  return index;
}

function fits(rule, text, at) {
  const where = rule.where;
  if (where.before && !new RegExp("(?:" + where.before + ")$").test(text.slice(0, at))) return false;
  const after = text.slice(at + rule.read.length);
  if (where.after && !new RegExp("^(?:" + where.after + ")").test(after)) return false;
  if (where.word === "start" && at !== 0) return false;
  if (where.word === "end" && after !== "") return false;
  if (where.word === "only" && (at !== 0 || after !== "")) return false;
  return true;
}

/** One lowercase word through compiled rules: [Russian, Ukrainian]. */
function read(word, index, uk) {
  let ru = "";
  let ua = "";
  let at = 0;
  while (at < word.length) {
    const rule = (index.get(word[at]) ?? []).find((r) => word.startsWith(r.read, at) && fits(r, word, at));
    if (rule) {
      ru += rule.ru;
      ua += rule.uk ?? uk(rule.ru);
      at += rule.read.length;
    } else {
      const ch = word[at];
      ru += /[\p{L}]/u.test(ch) && /[Ѐ-ӿ]/.test(ch) ? ch : "";
      ua += /[Ѐ-ӿ]/.test(ch) ? ch : "";
      at += 1;
    }
  }
  return [ru, ua];
}

// ---------------------------------------------------------------------------------------------------------------------------
// Chinese: Pinyin by Palladius's table. A syllable is an initial and a final; the final's Russian form depends on the initial.

const PINYIN_INITIALS = { b: "б", p: "п", m: "м", f: "ф", d: "д", t: "т", n: "н", l: "л", g: "г", k: "к", h: "х", j: "цз", q: "ц", x: "с", zh: "чж", ch: "ч", sh: "ш", r: "ж", z: "цз", c: "ц", s: "с" };
/** Finals after an initial, and alone (the initial y or w, or none). */
const PINYIN_FINALS = {
  a: "а", ai: "ай", an: "ань", ang: "ан", ao: "ао", e: "э", ei: "эй", en: "энь", eng: "эн", er: "эр", i: "и", ia: "я", ian: "янь", iang: "ян", iao: "яо", ie: "е", in: "инь", ing: "ин",
  iong: "юн", iu: "ю", o: "о", ong: "ун", ou: "оу", u: "у", ua: "уа", uai: "уай", uan: "уань", uang: "уан", ui: "уй", un: "унь", uo: "о", "ü": "юй", "üan": "юань", "üe": "юэ", "ün": "юнь",
  ue: "юэ", van: "юань", v: "юй", ve: "юэ", vn: "юнь",
};
/** Syllables that are not initial plus final: the zero initial (y, w) and the apical vowels. */
const PINYIN_ZERO = {
  yi: "и", ya: "я", yan: "янь", yang: "ян", yao: "яо", ye: "е", yin: "инь", ying: "ин", yo: "ё", yong: "юн", you: "ю", yu: "юй", yuan: "юань", yue: "юэ", yun: "юнь",
  wu: "у", wa: "ва", wai: "вай", wan: "вань", wang: "ван", wei: "вэй", wen: "вэнь", weng: "вэн", wo: "во", a: "а", ai: "ай", an: "ань", ang: "ан", ao: "ао", e: "э", ei: "эй", en: "энь", eng: "эн", er: "эр", o: "о", ou: "оу",
};
/** Stands for the apostrophe inside a Chinese or Japanese word while a name is cut into its words. */
const BREAK = "\u0001";
const PINYIN_RE = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcs])?(iang|iong|uang|ueng|ang|eng|ian|iao|ing|ong|uai|uan|ia|ie|in|iu|ua|ui|un|uo|an|ai|ao|ei|en|er|ou|a|e|i|o|u|ü|v)/;

/** One Pinyin word (several syllables run together) into Russian by Palladius; null if it does not parse as Pinyin. */
export function pinyin(word) {
  const w = word.toLowerCase().normalize("NFC").replace(/ü/g, "v");
  const out = [];
  let rest = w;
  while (rest) {
    // The mark between two syllables of one word ("Xi'an"): the syllables are read apart.
    if (rest[0] === BREAK) {
      rest = rest.slice(1);
      continue;
    }
    // A syllable may stand alone (y-, w-) – try those first.
    const zero = /^(yuan|yong|yang|ying|yin|yao|you|yue|yun|yan|ya|ye|yi|yo|yu|weng|wang|wai|wan|wei|wen|wa|wo|wu)/.exec(rest);
    let syllable;
    if (zero && PINYIN_ZERO[zero[1]]) {
      syllable = zero[1];
      out.push(PINYIN_ZERO[syllable]);
    } else {
      const m = PINYIN_RE.exec(rest);
      if (!m) return null;
      let [, initial = "", final] = m;
      // -n or -ng glued to the next syllable's vowel ("xi'an"): n goes with the next syllable when a vowel follows.
      let take = (m[0] ?? "").length;
      if (/n$/.test(final) && !/ng$/.test(final) && /^[aeiouv]/.test(rest.slice(take))) {
        final = final.slice(0, -1);
        take -= 1;
      }
      if (/ng$/.test(final) && /^[aeiouv]/.test(rest.slice(take))) {
        final = final.slice(0, -1);
        take -= 1;
      }
      if (!initial && !PINYIN_ZERO[final]) return null;
      syllable = rest.slice(0, take);
      let cyr;
      const i = PINYIN_INITIALS[initial] ?? "";
      if (!initial) cyr = PINYIN_ZERO[final];
      else if (final === "i") cyr = i + (/^(zh|ch|sh|r)$/.test(initial) ? "и" : /^(z|c|s)$/.test(initial) ? "ы" : "и");
      else if (final === "e" || final === "eng" || final === "en" || final === "ei") cyr = i + PINYIN_FINALS[final];
      else if (final === "u" && /^[jqxy]$/.test(initial)) cyr = i + "юй";
      else if (final === "uan" && /^[jqx]$/.test(initial)) cyr = i + "юань";
      else if (final === "un" && /^[jqx]$/.test(initial)) cyr = i + "юнь";
      else if (final === "ue" || final === "ve") cyr = i + (/^[ln]$/.test(initial) ? "юэ" : "юэ");
      else if (final === "v") cyr = i + (/^[ln]$/.test(initial) ? "юй" : "юй");
      else if (final === "ui") cyr = i + (/^[ghk]$/.test(initial) ? (initial === "h" ? "уэй" : "уй") : "уй");
      else if (final === "uo") cyr = i + (/^[b-df-hj-np-tvwxz]$/.test(initial) || /^(zh|ch|sh)$/.test(initial) ? "о" : "о");
      else if (final === "o" && /^[bpmf]$/.test(initial)) cyr = i + "о";
      else if (final === "ou") cyr = i + "оу";
      else if (final === "ie") cyr = i + "е";
      else if (final === "ia") cyr = i + (/^(zh|ch|sh)$/.test(initial) ? "я" : "я");
      else if (/^[jqx]$/.test(initial) && /^(ia|ian|iang|iao|ie|in|ing|iong|iu)$/.test(final)) cyr = i + PINYIN_FINALS[final];
      else if (final in PINYIN_FINALS) cyr = i + PINYIN_FINALS[final];
      else return null;
      // After the soft consonants of j, q, x and the apical i's of zh, ch, sh, r, z, c, s the vowels look different: "ia" becomes "я" already.
      out.push(cyr);
    }
    rest = rest.slice(syllable.length);
  }
  // Palladius separates a syllable that starts with a vowel from a consonant before it with a hard sign.
  return out.reduce((text, cyr) => (/[^аэоуеёиюя]$/.test(text) && /^[аэоеёиюя]/.test(cyr) && text ? text + "ъ" + cyr : text + cyr), "");
}

// ---------------------------------------------------------------------------------------------------------------------------
// Japanese: Hepburn by Polivanov's system.

const KANA_ROWS = {
  k: ["ка", "ки", "ку", "кэ", "ко"], s: ["са", "си", "су", "сэ", "со"], t: ["та", "ти", "цу", "тэ", "то"], n: ["на", "ни", "ну", "нэ", "но"], h: ["ха", "хи", "фу", "хэ", "хо"],
  m: ["ма", "ми", "му", "мэ", "мо"], r: ["ра", "ри", "ру", "рэ", "ро"], g: ["га", "ги", "гу", "гэ", "го"], z: ["дза", "дзи", "дзу", "дзэ", "дзо"], d: ["да", "дзи", "дзу", "дэ", "до"],
  b: ["ба", "би", "бу", "бэ", "бо"], p: ["па", "пи", "пу", "пэ", "по"], w: ["ва", "и", "у", "э", "о"], y: ["я", "", "ю", "", "ё"],
};
const JA_COMBO = { ky: "к", gy: "г", ny: "н", hy: "х", by: "б", py: "п", my: "м", ry: "р" };
const JA_PALATAL = { a: "я", u: "ю", o: "ё" };

/** One Hepburn word into Russian by Polivanov. */
export function hepburn(word) {
  const w = word.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ou/g, "o").replace(/uu/g, "u").replace(/oo/g, "o").replace(/ii/g, "i");
  let out = "";
  for (let at = 0; at < w.length; ) {
    const rest = w.slice(at);
    let m;
    if ((m = /^(sh|ch|j)(i|a|u|e|o)/.exec(rest))) {
      const [, c, v] = m;
      const table = { sh: { i: "си", a: "ся", u: "сю", e: "сиэ", o: "сё" }, ch: { i: "ти", a: "тя", u: "тю", e: "тиэ", o: "тё" }, j: { i: "дзи", a: "дзя", u: "дзю", e: "дзиэ", o: "дзё" } };
      out += table[c][v];
      at += m[0].length;
    } else if ((m = /^(ky|gy|ny|hy|by|py|my|ry)(a|u|o)/.exec(rest))) {
      out += JA_COMBO[m[1]] + JA_PALATAL[m[2]];
      at += m[0].length;
    } else if ((m = /^ts(u)/.exec(rest))) {
      out += "цу";
      at += 3;
    } else if ((m = /^f(u)/.exec(rest))) {
      out += "фу";
      at += 2;
    } else if ((m = /^([ksthmrgzdbpwyn])([aiueo])/.exec(rest))) {
      const row = KANA_ROWS[m[1]];
      const cell = row["aiueo".indexOf(m[2])];
      if (!cell) return null;
      // A diphthong: "Хоккайдо", "Мэйдзи", "Сэндай".
      const diphthong = /^[aeo]$/.test(m[2]) && rest[2] === "i" && !/^[aeiou]$/.test(rest[3] ?? "");
      out += diphthong ? `${cell}й` : cell;
      at += diphthong ? 3 : 2;
    } else if ((m = /^([ksthmrgzdbp])\1/.exec(rest))) {
      // A doubled consonant: written doubled in the Cyrillic too ("Саппоро"); it is read with the vowel that follows.
      const next = /^[ksthmrgzdbp]/.exec(rest.slice(1));
      const cyr = (KANA_ROWS[m[1]] ?? [""])[0][0];
      out += cyr;
      at += 1;
      void next;
    } else if ((m = /^n'(?=[aiueoy])/.exec(rest))) {
      out += "н";
      at += m[0].length;
    } else if ((m = /^n'?(?=[^aiueoy]|$)/.exec(rest))) {
      out += "н";
      at += m[0].length;
    } else if ((m = /^[aiueo]/.exec(rest))) {
      out += { a: "а", i: "и", u: "у", e: "э", o: "о" }[m[0]];
      at += 1;
    } else if (/^\s|^-/.test(rest)) {
      out += rest[0];
      at += 1;
    } else {
      return null;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------------
// The languages written in Latin letters by spelling: one rule table each.

const ES = compile([
  ["gue", "ге"], ["gui", "ги"], ["que", "ке"], ["qui", "ки"], ["ge", "хе"], ["gi", "хи"], ["ce", "се"], ["ci", "си"], ["cy", "си"],
  ["ll", "й", undefined, { before: V, after: V }], ["ll", "ль"], ["ñ", "нь"], ["ch", "ч"], ["rr", "рр"], ["qu", "к"], ["gu", "гу"], ["ü", "у"], ["ps", "пс"], ["sh", "ш"],
  ["j", "х"], ["z", "с"], ["c", "к"], ["h", ""], ["v", "в"], ["w", "в"], ["x", "кс"], ["y", "й", undefined, { after: V }], ["y", "и"], ["q", "к"], ["k", "к"],
  ["á", "а"], ["é", "е"], ["í", "и", "і"], ["ó", "о"], ["ú", "у"], ["ia", "ия", undefined, { word: "end" }], ["l", "ль", undefined, { after: C + "|$" }], ["a", "а"], ["b", "б"], ["d", "д"], ["e", "э", "е", { word: "start" }], ["e", "е"], ["f", "ф"], ["g", "г"], ["i", "и", "і"], ["l", "л"], ["m", "м"], ["n", "н"],
  ["o", "о"], ["p", "п"], ["r", "р"], ["s", "с"], ["t", "т"], ["u", "у"],
]);

const PT = compile([
  ["ões", "оинш"], ["ães", "аинш"], ["ão", "ан"], ["õe", "ои"], ["ã", "ан"], ["ç", "с"], ["nha", "нья"], ["nhe", "нье"], ["nhi", "ни"], ["nho", "ньо"], ["nhu", "ню"], ["lha", "лья"], ["lhe", "лье"], ["lhi", "ли"], ["lho", "льо"], ["lhu", "лью"],
  ["ch", "ш"], ["gue", "ги", undefined, { word: "end" }], ["gue", "ге"], ["gui", "ги"], ["que", "ки", undefined, { word: "end" }], ["que", "ке"], ["qui", "ки"], ["ge", "же"], ["gi", "жи"],
  ["ce", "се"], ["ci", "си"], ["ss", "сс"], ["rr", "рр"], ["qu", "ку"], ["gu", "гу"], ["sc", "ск"], ["j", "ж"], ["x", "ш"], ["z", "з"], ["c", "к"], ["h", ""], ["v", "в"], ["w", "в"], ["y", "и"], ["q", "к"], ["k", "к"],
  ["ei", "ей"], ["ai", "ай"], ["oi", "ой"], ["au", "ау"], ["eu", "эу"], ["ou", "оу"], ["ui", "уи"],
  ["ns", "нс"], ["m", "н", undefined, { word: "end" }], ["s", "з", undefined, { before: V, after: V }], ["s", "с"],
  ["á", "а"], ["â", "а"], ["à", "а"], ["é", "е"], ["ê", "е"], ["í", "и", "і"], ["ó", "о"], ["ô", "о"], ["ú", "у"],
  ["ia", "ия", undefined, { word: "end" }], ["o", "у", undefined, { word: "end" }], ["e", "и", undefined, { word: "end" }], ["e", "э", "е", { word: "start" }],
  ["a", "а"], ["b", "б"], ["d", "д"], ["e", "е"], ["f", "ф"], ["g", "г"], ["i", "и", "і"], ["l", "л"], ["m", "м"], ["n", "н"], ["o", "о"], ["p", "п"], ["r", "р"], ["t", "т"], ["u", "у"],
]);

const IT = compile([
  ["ggi", "джи"], ["gge", "дже"], ["ge", "дже"], ["gi", "джи"], ["cce", "чче"], ["cci", "ччи"], ["ce", "че"], ["ci", "чи"], ["ghe", "ге"], ["ghi", "ги"], ["che", "ке"], ["chi", "ки"], ["gli", "льи"], ["gn", "нь"],
  ["sce", "ше"], ["sci", "ши"], ["sch", "ск"], ["qu", "кв"], ["gu", "гу"], ["zz", "цц"], ["z", "ц"], ["j", "й"], ["h", ""], ["c", "к"], ["v", "в"], ["w", "в"], ["x", "кс"], ["y", "и"], ["q", "к"], ["k", "к"],
  ["à", "а"], ["è", "е"], ["é", "е"], ["ì", "и", "і"], ["ò", "о"], ["ó", "о"], ["ù", "у"], ["ia", "ия", undefined, { word: "end" }],
  ["a", "а"], ["b", "б"], ["d", "д"], ["e", "э", "е", { word: "start" }], ["e", "е"], ["f", "ф"], ["g", "г"], ["i", "и", "і"], ["l", "л"], ["m", "м"], ["n", "н"], ["o", "о"], ["p", "п"], ["r", "р"], ["s", "с"], ["t", "т"], ["u", "у"],
]);

const FR = compile([
  ["eaux", "о"], ["eau", "о"], ["aux", "о"], ["ais", "э", undefined, { word: "end" }], ["ait", "э", undefined, { word: "end" }], ["ou", "у"], ["oi", "уа"], ["oy", "уа"], ["ai", "э"], ["ei", "э"], ["au", "о"], ["eu", "ё", "е"], ["œu", "ё", "е"],
  ["ch", "ш"], ["ph", "ф"], ["gn", "нь"], ["qu", "к"], ["gu", "г", undefined, { after: "[eiy]" }], ["ge", "же"], ["gi", "жи"], ["gy", "жи"], ["ce", "с"], ["ci", "си"], ["cy", "си"], ["ç", "с"], ["ss", "с"],
  ["tion", "сьон"], ["an", "ан", undefined, { after: "[^aeiouyhn]|$" }], ["am", "ам", undefined, { after: "[^aeiouyhm]|$" }], ["en", "ан", undefined, { after: "[^aeiouyhn]|$" }], ["em", "ам", undefined, { after: "[^aeiouyhm]|$" }],
  ["in", "ен", undefined, { after: "[^aeiouyhn]|$" }], ["on", "он", undefined, { after: "[^aeiouyhn]|$" }], ["un", "ен", undefined, { after: "[^aeiouyhn]|$" }],
  ["é", "е"], ["è", "э"], ["ê", "э"], ["ë", "э"], ["à", "а"], ["â", "а"], ["î", "и", "і"], ["ï", "и", "і"], ["ô", "о"], ["û", "ю"], ["ù", "у"], ["ü", "у"],
  ["s", "з", undefined, { before: V, after: V }], ["s", "", undefined, { word: "end" }], ["t", "", undefined, { word: "end", before: V }], ["x", "", undefined, { word: "end" }], ["z", "", undefined, { word: "end" }], ["d", "", undefined, { word: "end", before: V }],
  ["e", "", undefined, { word: "end", before: C }], ["h", ""], ["j", "ж"], ["w", "в"], ["y", "и", "і"], ["k", "к"], ["q", "к"], ["x", "кс"], ["c", "к"], ["g", "г"],
  ["a", "а"], ["b", "б"], ["d", "д"], ["e", "е"], ["f", "ф"], ["i", "и", "і"], ["l", "л"], ["m", "м"], ["n", "н"], ["o", "о"], ["p", "п"], ["r", "р"], ["t", "т"], ["u", "ю"], ["v", "в"], ["z", "з"],
]);

const DE = compile([
  ["tsch", "ч"], ["sch", "ш"], ["chs", "кс"], ["ch", "х"], ["ck", "к"], ["pf", "пф"], ["sp", "шп", undefined, { word: "start" }], ["st", "шт", undefined, { word: "start" }], ["qu", "кв"], ["ei", "ай"], ["ie", "и", "і"], ["eu", "ой"], ["äu", "ой"],
  ["au", "ау"], ["th", "т"], ["ph", "ф"], ["tz", "ц"], ["z", "ц"], ["ß", "сс"], ["ss", "сс"], ["sh", "ш"], ["s", "з", undefined, { after: V, word: undefined }], ["s", "с"], ["v", "ф"], ["w", "в"], ["j", "й"], ["y", "и", "і"],
  ["ä", "е", "е"], ["ö", "ё", "е"], ["ü", "ю"], ["h", "", undefined, { before: V }], ["h", "х"], ["c", "к"], ["x", "кс"], ["q", "к"],
  ["a", "а"], ["b", "б"], ["d", "д"], ["e", "е"], ["f", "ф"], ["g", "г"], ["i", "и", "і"], ["k", "к"], ["l", "л"], ["m", "м"], ["n", "н"], ["o", "о"], ["p", "п"], ["r", "р"], ["t", "т"], ["u", "у"],
]);

const NL = compile([
  ["sch", "сх"], ["burg", "бург"], ["ij", "ей"], ["ei", "ей"], ["ui", "ёй", "уй"], ["eu", "ё", "е"], ["ou", "ау"], ["au", "ау"], ["oe", "у"], ["ie", "и", "і"], ["aa", "а"], ["ee", "е"], ["oo", "о"], ["uu", "ю"],
  ["ch", "х"], ["ck", "к"], ["ng", "нг"], ["sj", "ш"], ["tj", "ч"], ["g", "х"], ["j", "й"], ["v", "ф", undefined, { word: "start" }], ["v", "в"], ["w", "в"], ["z", "з"], ["c", "к"], ["q", "к"], ["x", "кс"], ["y", "и", "і"], ["h", "х"],
  ["a", "а"], ["b", "б"], ["d", "д"], ["e", "е"], ["f", "ф"], ["i", "и", "і"], ["k", "к"], ["l", "л"], ["m", "м"], ["n", "н"], ["o", "о"], ["p", "п"], ["r", "р"], ["s", "с"], ["t", "т"], ["u", "у"],
]);

const SCAND = compile([
  ["skj", "ш"], ["sj", "ш"], ["kj", "щ", "ч"], ["tj", "щ", "ч"], ["ck", "кк"], ["ng", "нг"], ["gj", "й"], ["hj", "й"], ["lj", "льй"], ["ei", "эй"], ["ey", "эй"], ["øy", "ей"], ["au", "ау"], ["aa", "о"], ["å", "о"], ["æ", "е"], ["ä", "е"], ["ø", "ё", "е"], ["ö", "ё", "е"],
  ["ge", "ге"], ["j", "й"], ["w", "в"], ["z", "с"], ["c", "к"], ["x", "кс"], ["q", "к"], ["y", "ю", "и"], ["h", "х"], ["v", "в"],
  ["a", "а"], ["b", "б"], ["d", "д"], ["e", "е"], ["f", "ф"], ["g", "г"], ["i", "и", "і"], ["k", "к"], ["l", "л"], ["m", "м"], ["n", "н"], ["o", "у", "о", { before: "[^aeiouyáéíóúäöåø]$" }], ["o", "о"], ["p", "п"], ["r", "р"], ["s", "с"], ["t", "т"], ["u", "у"],
]);

const PL = compile([
  ["szcz", "щ"], ["sz", "ш"], ["cz", "ч"], ["rz", "ж"], ["ch", "х"], ["dz", "дз"], ["dź", "дзь"], ["dż", "дж"], ["ci", "ць"], ["si", "сь"], ["zi", "зь"], ["ni", "нь"], ["ć", "ць"], ["ś", "сь"], ["ź", "зь"], ["ń", "нь"],
  ["ą", "он"], ["ę", "ен"], ["ó", "у"], ["ł", "л"], ["ż", "ж"], ["w", "в"], ["j", "й"], ["y", "ы", "и"], ["c", "ц"], ["z", "з"], ["x", "кс"], ["q", "к"], ["v", "в"], ["h", "г"],
  ["a", "а"], ["b", "б"], ["d", "д"], ["e", "е"], ["f", "ф"], ["g", "г"], ["i", "и", "і"], ["k", "к"], ["l", "л"], ["m", "м"], ["n", "н"], ["o", "о"], ["p", "п"], ["r", "р"], ["s", "с"], ["t", "т"], ["u", "у"],
]);

const CS = compile([
  ["ch", "х"], ["š", "ш"], ["č", "ч"], ["ž", "ж"], ["ř", "рж"], ["ě", "е"], ["ď", "дь"], ["ť", "ть"], ["ň", "нь"], ["á", "а"], ["é", "е"], ["í", "и", "і"], ["ó", "о"], ["ú", "у"], ["ů", "у"], ["ý", "ы", "и"],
  ["dz", "дз"], ["c", "ц"], ["j", "й"], ["w", "в"], ["x", "кс"], ["q", "к"], ["y", "ы", "и"], ["h", "г"], ["v", "в"], ["z", "з"],
  ["a", "а"], ["b", "б"], ["d", "д"], ["e", "е"], ["f", "ф"], ["g", "г"], ["i", "и", "і"], ["k", "к"], ["l", "л"], ["m", "м"], ["n", "н"], ["o", "о"], ["p", "п"], ["r", "р"], ["s", "с"], ["t", "т"], ["u", "у"],
]);

const HU = compile([
  ["ccs", "ччш"], ["cs", "ч"], ["dzs", "джь"], ["gy", "дь"], ["ly", "й"], ["ny", "нь"], ["sz", "с"], ["ty", "ть"], ["zs", "ж"], ["s", "ш"], ["á", "а"], ["é", "е"], ["í", "и", "і"], ["ó", "о"], ["ö", "ё", "е"], ["ő", "ё", "е"], ["ú", "у"], ["ü", "ю"], ["ű", "ю"],
  ["c", "ц"], ["j", "й"], ["w", "в"], ["x", "кс"], ["y", "и", "і"], ["h", "х"], ["v", "в"], ["z", "з"], ["q", "к"],
  ["a", "о"], ["b", "б"], ["d", "д"], ["e", "е"], ["f", "ф"], ["g", "г"], ["i", "и", "і"], ["k", "к"], ["l", "л"], ["m", "м"], ["n", "н"], ["o", "о"], ["p", "п"], ["r", "р"], ["t", "т"], ["u", "у"],
]);

const RO = compile([
  ["ce", "че"], ["ci", "чи"], ["ge", "дже"], ["gi", "джи"], ["che", "ке"], ["chi", "ки"], ["ghe", "ге"], ["ghi", "ги"], ["ș", "ш"], ["ş", "ш"], ["ț", "ц"], ["ţ", "ц"], ["ă", "э", "е"], ["â", "ы", "и"], ["î", "ы", "и"], ["j", "ж"], ["x", "кс"], ["w", "в"], ["y", "и", "і"], ["h", "х"], ["c", "к"], ["q", "к"],
  ["a", "а"], ["b", "б"], ["d", "д"], ["e", "е"], ["f", "ф"], ["g", "г"], ["i", "и", "і"], ["k", "к"], ["l", "л"], ["m", "м"], ["n", "н"], ["o", "о"], ["p", "п"], ["r", "р"], ["s", "с"], ["t", "т"], ["u", "у"], ["v", "в"], ["z", "з"],
]);

const TR = compile([
  ["ç", "ч"], ["ğ", "", undefined, { before: V }], ["ğ", "г"], ["ı", "ы", "и"], ["ö", "ё", "е"], ["ü", "ю"], ["ş", "ш"], ["c", "дж"], ["j", "ж"], ["h", "х"], ["â", "а"], ["î", "и", "і"], ["û", "у"], ["x", "кс"], ["w", "в"], ["q", "к"],
  ["a", "а"], ["b", "б"], ["d", "д"], ["e", "е", undefined, { word: "start" }], ["e", "е"], ["f", "ф"], ["g", "г"], ["i", "и", "і"], ["k", "к"], ["l", "л"], ["m", "м"], ["n", "н"], ["o", "о"], ["p", "п"], ["r", "р"], ["s", "с"], ["t", "т"], ["u", "у"], ["v", "в"], ["y", "й", undefined, { after: V }], ["y", "й"], ["z", "з"],
]);

const ID = compile([
  ["ng", "нг"], ["ny", "нь"], ["sy", "ш"], ["kh", "х"], ["gh", "г"], ["dj", "дж"], ["tj", "ч"], ["oe", "у"], ["ai", "ай"], ["au", "ау"], ["ei", "эй"], ["ua", "уа"], ["sh", "ш"], ["ch", "ч"], ["th", "т"],
  ["c", "ч"], ["j", "дж"], ["h", "х"], ["q", "к"], ["x", "кс"], ["w", "в"], ["y", "й"], ["z", "з"], ["f", "ф"], ["v", "в"],
  ["a", "а"], ["b", "б"], ["d", "д"], ["e", "е", undefined, { word: "start" }], ["e", "е"], ["g", "г"], ["i", "и", "і"], ["k", "к"], ["l", "л"], ["m", "м"], ["n", "н"], ["o", "о"], ["p", "п"], ["r", "р"], ["s", "с"], ["t", "т"], ["u", "у"],
]);

/** Indian and Pakistani names as the Latin letters spell them: the aspirates written with an h, double vowels long. */
const IN = compile([
  ["lya", "лья"], ["lyo", "льё"], ["lyu", "лью"], ["nya", "нья"], ["nyo", "ньё"], ["nyu", "нью"], ["ya", "я", undefined, { before: C }], ["yo", "ё", undefined, { before: C }], ["yu", "ю", undefined, { before: C }], ["ye", "е", undefined, { before: C }],
  ["chh", "чх"], ["bh", "бх"], ["dh", "дх"], ["gh", "гх"], ["jh", "джх"], ["kh", "кх"], ["ph", "пх"], ["th", "тх"], ["sh", "ш"], ["ch", "ч"], ["ng", "нг"], ["nj", "ндж"], ["ny", "нь"], ["aa", "а"], ["ee", "и", "і"], ["oo", "у"], ["ai", "ай"], ["au", "ау"], ["ay", "ай"], ["ey", "ей"],
  ["w", "в"], ["v", "в"], ["y", "й", undefined, { after: V }], ["y", "и", "і"], ["j", "дж"], ["c", "к"], ["q", "к"], ["x", "кс"], ["z", "з"], ["f", "ф"], ["h", "х"],
  ["a", "а"], ["b", "б"], ["d", "д"], ["e", "е", undefined, { word: "start" }], ["e", "е"], ["g", "г"], ["i", "и", "і"], ["k", "к"], ["l", "л"], ["m", "м"], ["n", "н"], ["o", "о"], ["p", "п"], ["r", "р"], ["s", "с"], ["t", "т"], ["u", "у"],
]);

/** English spelling read the way Russian maps spell English names. */
const EN = compile([
  ["tch", "тч"], ["sch", "ск"], ["ough", "о"], ["igh", "ай"], ["ph", "ф"], ["sh", "ш"], ["ch", "ч"], ["th", "т"], ["wh", "в"], ["kn", "н", undefined, { word: "start" }], ["wr", "р", undefined, { word: "start" }], ["gh", "г"], ["ck", "к"], ["qu", "кв"], ["x", "кс"], ["ee", "и", "і"], ["oo", "у"], ["oa", "оу"],
  ["ai", "ей"], ["ay", "ей"], ["ey", "ей"], ["ea", "и", "і"], ["ou", "ау"], ["ow", "ау"], ["oy", "ой"], ["oi", "ой"], ["au", "о"], ["aw", "о"],
  ["ce", "се"], ["ci", "си"], ["cy", "си"], ["ge", "дже"], ["gi", "джи"], ["gy", "джи"], ["c", "к"], ["j", "дж"], ["q", "к"], ["w", "в"], ["y", "й", undefined, { word: "start" }], ["y", "и", "і"], ["h", "х"], ["z", "з"],
  ["a", "а"], ["b", "б"], ["d", "д"], ["e", "е"], ["f", "ф"], ["g", "г"], ["i", "и", "і"], ["k", "к"], ["l", "л"], ["m", "м"], ["n", "н"], ["o", "о"], ["p", "п"], ["r", "р"], ["s", "с"], ["t", "т"], ["u", "а"], ["v", "в"],
]);

/** Arabic names in Latin: the article, the guttural digraphs. */
const AR = compile([
  ["kh", "х"], ["gh", "г"], ["sh", "ш"], ["th", "с"], ["dh", "з"], ["ch", "ч"], ["aa", "а"], ["ee", "и", "і"], ["oo", "у"], ["ou", "у"], ["ai", "ай"], ["ay", "ай"], ["aw", "ау"], ["ei", "ей"],
  ["w", "в"], ["v", "в"], ["y", "й", undefined, { after: V }], ["y", "и", "і"], ["j", "дж"], ["c", "к"], ["q", "к"], ["x", "кс"], ["z", "з"], ["f", "ф"], ["h", "х"], ["'", "ъ"],
  ["a", "а"], ["b", "б"], ["d", "д"], ["e", "е"], ["g", "г"], ["i", "и", "і"], ["k", "к"], ["l", "л"], ["m", "м"], ["n", "н"], ["o", "о"], ["p", "п"], ["r", "р"], ["s", "с"], ["t", "т"], ["u", "у"],
]);

const VI = compile([
  ["ngh", "нг"], ["ng", "нг"], ["nh", "нь"], ["ph", "ф"], ["th", "т"], ["tr", "ч"], ["gi", "зи"], ["kh", "х"], ["gh", "г"], ["ch", "ч"], ["qu", "куа"], ["đ", "д"], ["d", "з"], ["x", "с"], ["s", "с"], ["r", "з"], ["c", "к"], ["k", "к"], ["q", "к"], ["y", "и", "і"], ["h", "х"], ["v", "в"],
  ["a", "а"], ["ă", "а"], ["â", "а"], ["b", "б"], ["e", "е"], ["ê", "е"], ["g", "г"], ["i", "и", "і"], ["l", "л"], ["m", "м"], ["n", "н"], ["o", "о"], ["ô", "о"], ["ơ", "о"], ["p", "п"], ["t", "т"], ["u", "у"], ["ư", "у"],
]);

const KO = compile([
  ["kk", "кк"], ["tt", "тт"], ["pp", "пп"], ["ss", "сс"], ["jj", "чч"], ["ch", "чх"], ["ng", "н", undefined, { word: "end" }], ["ng", "н"], ["eo", "о"], ["eu", "ы", "и"], ["ae", "э"], ["oe", "ве"], ["wi", "юи"], ["ui", "ый"], ["ya", "я"], ["yeo", "ё"], ["yo", "ё"], ["yu", "ю"], ["wa", "ва"], ["wo", "во"],
  ["g", "к", undefined, { word: "start" }], ["g", "г"], ["d", "т", undefined, { word: "start" }], ["d", "д"], ["b", "п", undefined, { word: "start" }], ["b", "б"], ["j", "чж"], ["h", "х"], ["l", "р"], ["s", "с"], ["k", "кх"], ["t", "тх"], ["p", "пх"],
  ["a", "а"], ["e", "э", "е"], ["i", "и", "і"], ["m", "м"], ["n", "н"], ["o", "о"], ["r", "р"], ["u", "у"],
]);

const TH = compile([
  ["ph", "п"], ["th", "т"], ["kh", "х"], ["ch", "ч"], ["ng", "нг"], ["ao", "ао"], ["ai", "ай"], ["ae", "э"], ["oe", "э"], ["ue", "ы", "и"],
  ["j", "ч"], ["h", "х"], ["w", "в"], ["y", "й"], ["c", "к"], ["q", "к"], ["x", "кс"], ["f", "ф"], ["v", "в"], ["z", "з"],
  ["a", "а"], ["b", "б"], ["d", "д"], ["e", "э", "е"], ["g", "г"], ["i", "и", "і"], ["k", "к"], ["l", "л"], ["m", "м"], ["n", "н"], ["o", "о"], ["p", "п"], ["r", "р"], ["s", "с"], ["t", "т"], ["u", "у"],
]);

/** A generic table for what no language above fits: the letters one by one. */
const GENERIC = compile([
  ["lya", "лья"], ["lyo", "льё"], ["lyu", "лью"], ["nya", "нья"], ["nyo", "ньё"], ["nyu", "нью"], ["ya", "я", undefined, { before: C }], ["yo", "ё", undefined, { before: C }], ["yu", "ю", undefined, { before: C }], ["ye", "е", undefined, { before: C }],
  ["sh", "ш"], ["ch", "ч"], ["zh", "ж"], ["kh", "х"], ["gh", "г"], ["th", "т"], ["ph", "ф"], ["ng", "нг"], ["ts", "ц"], ["ai", "ай"], ["au", "ау"], ["ei", "ей"], ["oo", "у"], ["ee", "и", "і"], ["aa", "а"], ["ou", "у"],
  ["w", "в"], ["y", "й", undefined, { after: V }], ["y", "и", "і"], ["j", "дж"], ["c", "к"], ["q", "к"], ["x", "кс"], ["z", "з"], ["f", "ф"], ["h", "х"],
  ["a", "а"], ["b", "б"], ["d", "д"], ["e", "е"], ["g", "г"], ["i", "и", "і"], ["k", "к"], ["l", "л"], ["m", "м"], ["n", "н"], ["o", "о"], ["p", "п"], ["r", "р"], ["s", "с"], ["t", "т"], ["u", "у"], ["v", "в"],
]);

// ---------------------------------------------------------------------------------------------------------------------------
// Whole names: words, the particles, the languages by country.

const TABLES = { es: ES, pt: PT, it: IT, fr: FR, de: DE, nl: NL, scand: SCAND, pl: PL, cs: CS, hu: HU, ro: RO, tr: TR, id: ID, in: IN, en: EN, ar: AR, vi: VI, ko: KO, th: TH, generic: GENERIC };

/** The profile each country's names are read by (ISO 3166 alpha-2). */
const BY_COUNTRY = {
  CN: "zh", TW: "zh", HK: "zh", MO: "zh", JP: "ja", KP: "ko", KR: "ko", VN: "vi", TH: "th",
  ES: "es", MX: "es", CO: "es", AR: "es", CL: "es", PE: "es", VE: "es", EC: "es", BO: "es", UY: "es", PY: "es", GT: "es", HN: "es", SV: "es", NI: "es", CR: "es", PA: "es", CU: "es", DO: "es", PR: "es", GQ: "es", PH: "es",
  BR: "pt", PT: "pt", AO: "pt", MZ: "pt", GW: "pt", CV: "pt", ST: "pt", IT: "it", SM: "it", VA: "it",
  FR: "fr", BE: "fr", LU: "fr", MC: "fr", CI: "fr", SN: "fr", ML: "fr", BF: "fr", NE: "fr", BJ: "fr", TG: "fr", CM: "fr", CD: "fr", CG: "fr", GA: "fr", GN: "fr", MG: "fr", HT: "fr", CF: "fr", TD: "fr", DJ: "fr", BI: "fr", RW: "fr", GP: "fr", MQ: "fr", RE: "fr", GF: "fr", NC: "fr", PF: "fr", DZ: "fr", MA: "fr", TN: "fr", MR: "fr",
  DE: "de", AT: "de", CH: "de", LI: "de", NL: "nl", SR: "nl", DK: "scand", NO: "scand", SE: "scand", IS: "scand", FI: "scand", PL: "pl", CZ: "cs", SK: "cs", HU: "hu", RO: "ro", MD: "ro", TR: "tr", CY: "tr",
  ID: "id", MY: "id", BN: "id", SG: "id", TL: "id",
  IN: "in", PK: "in", BD: "in", NP: "in", LK: "in", AF: "in",
  GB: "en", IE: "en", US: "en", CA: "en", AU: "en", NZ: "en", ZA: "en", SD: "ar", NG: "generic", KE: "generic", UG: "generic", TZ: "generic", ET: "generic", GH: "generic", ZM: "generic", ZW: "generic", MW: "generic", BW: "generic", NA: "generic", LR: "generic", SL: "generic", SS: "generic",
  EG: "ar", SA: "ar", IQ: "ar", SY: "ar", JO: "ar", LB: "ar", YE: "ar", AE: "ar", KW: "ar", QA: "ar", OM: "ar", BH: "ar", LY: "ar", PS: "ar", IL: "ar", IR: "ar",
};

/** Words that are one thing wherever they stand, by profile. */
const WORDS = {
  es: { san: ["сан", "сан"], santa: ["санта", "санта"], santo: ["санто", "санто"], de: ["де", "де"], del: ["дель", "дель"], la: ["ла", "ла"], las: ["лас", "лас"], los: ["лос", "лос"], el: ["эль", "ель"], y: ["и", "і"], villa: ["вилья", "вілья"], puerto: ["пуэрто", "пуерто"], ciudad: ["сьюдад", "сьюдад"], rio: ["рио", "ріо"], río: ["рио", "ріо"], nueva: ["нуэва", "нуева"], nuevo: ["нуэво", "ново"] },
  pt: { são: ["сан", "сан"], sao: ["сан", "сан"], santa: ["санта", "санта"], santo: ["санту", "санту"], de: ["ди", "ді"], da: ["да", "да"], do: ["ду", "ду"], dos: ["дус", "дус"], das: ["даш", "даш"], e: ["и", "і"], rio: ["риу", "ріу"], nova: ["нова", "нова"], novo: ["нову", "нову"], porto: ["порту", "порту"], vila: ["вила", "віла"] },
  fr: { saint: ["сен", "сен"], sainte: ["сент", "сент"], le: ["ле", "ле"], la: ["ла", "ла"], les: ["ле", "ле"], de: ["де", "де"], du: ["дю", "дю"], des: ["де", "де"], sur: ["сюр", "сюр"], en: ["ан", "ан"], aux: ["о", "о"], sous: ["су", "су"], et: ["э", "е"], port: ["пор", "пор"], mont: ["мон", "мон"], bourg: ["бур", "бур"], ville: ["виль", "віль"], fort: ["фор", "фор"] },
  it: { san: ["сан", "сан"], santa: ["санта", "санта"], santo: ["санто", "санто"], di: ["ди", "ді"], del: ["дель", "дель"], della: ["делла", "делла"], dei: ["дей", "дей"], delle: ["делле", "делле"], il: ["иль", "іль"], la: ["ла", "ла"], le: ["ле", "ле"], lo: ["ло", "ло"], in: ["ин", "ін"], sul: ["суль", "суль"], monte: ["монте", "монте"], porto: ["порто", "порто"], castel: ["кастель", "кастель"], marina: ["марина", "марина"] },
  de: { sankt: ["санкт", "санкт"], von: ["фон", "фон"], der: ["дер", "дер"], den: ["ден", "ден"], an: ["ан", "ан"], am: ["ам", "ам"], im: ["им", "ім"], in: ["ин", "ін"], bad: ["бад", "бад"], neu: ["нойе", "ной"], und: ["унд", "унд"], ob: ["об", "об"], bei: ["бай", "бай"], ober: ["обер", "обер"], unter: ["унтер", "унтер"], groß: ["гросс", "гросс"], gross: ["гросс", "гросс"], klein: ["кляйн", "кляйн"] },
  en: { saint: ["сент", "сент"], st: ["сент", "сент"], mount: ["маунт", "маунт"], port: ["порт", "порт"], new: ["нью", "нью"], north: ["норт", "норт"], south: ["саут", "саут"], east: ["ист", "іст"], west: ["уэст", "вест"], upon: ["апон", "апон"], on: ["он", "он"], of: ["оф", "оф"], the: ["зе", "зе"], and: ["энд", "енд"], le: ["ле", "ле"], la: ["ла", "ла"], de: ["де", "де"], fort: ["форт", "форт"], lake: ["лейк", "лейк"], city: ["сити", "сіті"], beach: ["бич", "біч"], hill: ["хилл", "гілл"], hills: ["хиллс", "гілс"], springs: ["спрингс", "спрінгс"], grove: ["гроув", "гроув"], park: ["парк", "парк"], heights: ["хейтс", "гейтс"], valley: ["вэлли", "веллі"], falls: ["фоллс", "фоллс"], mills: ["миллс", "міллс"], junction: ["джанкшен", "джанкшен"], harbor: ["харбор", "гарбор"], river: ["ривер", "рівер"], old: ["олд", "олд"], great: ["грейт", "грейт"], little: ["литтл", "літтл"], big: ["биг", "біг"], upper: ["аппер", "аппер"], lower: ["лоуэр", "лоуер"], bay: ["бей", "бей"], cape: ["кейп", "кейп"], island: ["айленд", "айленд"], village: ["виллидж", "віллідж"], town: ["таун", "таун"], ville: ["вилль", "вілль"] },
  generic: {},
};
for (const key of ["id", "tr", "nl", "scand", "pl", "cs", "hu", "ro", "in", "ar", "vi", "ko", "th"]) WORDS[key] = WORDS.generic;

const PLAIN_PROFILES = new Set(["in", "ar", "generic", "id", "th", "en"]);
const HYPHENATED = new Set(["es", "pt", "it", "fr", "de", "nl", "scand", "en"]);
const FOLD = (s) => s.normalize("NFC");

/** Scholarly marks of Indian and Arabic names (ā, ṭ, ś, ʿ …) turned into the plain letters a reader of Latin would take them for. */
const PLAIN = { ś: "sh", ṣ: "sh", ṭ: "t", ḍ: "d", ṇ: "n", ṅ: "n", ñ: "ny", ḥ: "h", ṛ: "ri", ḷ: "l", ṃ: "m", ṁ: "m", ḵ: "kh", ġ: "gh", ẓ: "z", ṯ: "th", ḏ: "dh", ḳ: "q", ʿ: "", ʾ: "", ʻ: "", ʼ: "", "‘": "", "`": "" };
function plain(word) {
  const flat = [...word.normalize("NFC")].map((c) => PLAIN[c.toLowerCase()] ?? c).join("");
  return flat.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC");
}
const capital = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** A word's pieces: the letters and the marks between them (a hyphen, an apostrophe), each read or kept. */
function transliterateWord(word, profile) {
  const lower = FOLD(word).toLowerCase();
  // A word that is not Pinyin or Hepburn (Mongolian, Uyghur and Tibetan names in China, Ainu ones in Japan) is read by its letters.
  if (profile === "zh") {
    const done = reading(pinyin(lower));
    if (done) return done;
  } else if (profile === "ja") {
    const done = reading(hepburn(lower.replaceAll(BREAK, "'")));
    if (done) return done;
  }
  if (profile === "zh" || profile === "ja") return read(plain(lower.replaceAll(BREAK, "")), GENERIC, ukrainian);
  const table = TABLES[profile] ?? GENERIC;
  const [ru, uk] = read(PLAIN_PROFILES.has(profile) ? plain(lower) : lower, table, ukrainian);
  return [ru, uk];
}
const reading = (ru) => (ru === null ? null : [ru, ukrainian(ru)]);

/**
 * The Russian and Ukrainian spelling of a place's name in Latin letters, by the language of its country: { ru, uk }, or null when the
 * name cannot be read (a letter outside the Latin alphabets). Spelling is kept as the pieces of the name are: words apart, hyphens
 * where the Latin has them.
 */
export function transliterate(name, country) {
  const profile = BY_COUNTRY[country] ?? "generic";
  // Pinyin and Hepburn keep an apostrophe inside a word ("Xi'an", "Shin'ya") as the break between syllables.
  name = name.replace(/[‘‛ʻʿʾʼ`´]/g, "");
  const tokens = (profile === "zh" || profile === "ja" ? FOLD(name).replace(/(\p{L})['’](\p{L})/gu, `$1${BREAK}$2`) : FOLD(name)).split(/(\s+|[-–—‒/.,()&:;"“”]|’|')/);
  const dictionary = WORDS[profile === "zh" || profile === "ja" ? "generic" : profile] ?? {};
  const out = { ru: "", uk: "" };
  for (const token of tokens) {
    if (!token) continue;
    if (/^(\s+|[-–—‒/.,()&:;"“”]|’|')$/.test(token)) {
      // Russian and Ukrainian join the words of a foreign name with hyphens (Сан-Бернарду-ду-Кампу, Нью-Йорк) except Chinese and Japanese ones.
      const mark = /^\s+$/.test(token) && HYPHENATED.has(profile) ? "-" : token === "’" || token === "'" ? "'" : token === "—" || token === "‒" ? "–" : token;
      out.ru += mark === "." ? "." : mark;
      out.uk += mark === "." ? "." : mark;
      continue;
    }
    if (/^\d+$/.test(token)) {
      out.ru += token;
      out.uk += token;
      continue;
    }
    // A number stays; an ordinal ("6th", "2da") takes the Cyrillic ordinal ending.
    const ordinal = /^(\d+)(?:st|nd|rd|th|da|ra|ma|ta|a|o|ª|º)?$/.exec(token);
    if (ordinal) {
      out.ru += token === ordinal[1] ? token : `${ordinal[1]}-й`;
      out.uk += token === ordinal[1] ? token : `${ordinal[1]}-й`;
      continue;
    }
    if (/[^\p{Script=Latin}\p{M}]/u.test(token.replaceAll(BREAK, ""))) return null;
    // "Nara-shi", "Wenshan City", "Pingwu County": the kind of place is no part of the name.
    if ((profile === "zh" || profile === "ja") && /^(shi|ku|city|county|district|prefecture|xian|qu)$/i.test(token) && out.ru) continue;
    if (profile !== "en" && profile !== "generic" && /^(city|poblacion|cantonment|cantt)$/i.test(token) && out.ru) continue;
    const known = dictionary[token.toLowerCase()];
    const cased = (s) => (token[0] === token[0].toUpperCase() && token[0] !== token[0].toLowerCase() ? capital(s) : s);
    if (known) {
      out.ru += cased(known[0]);
      out.uk += cased(known[1]);
      continue;
    }
    const pair = transliterateWord(token, profile);
    if (!pair || !pair[0]) return null;
    out.ru += cased(pair[0]);
    out.uk += cased(pair[1]);
  }
  out.ru = tidy(out.ru);
  out.uk = tidy(out.uk);
  return out.ru && out.uk ? out : null;
}

/** What the rules leave behind: a doubled mark, a soft sign after a vowel, a "й" that stands doubled. */
function tidy(text) {
  return text
    .replace(/([аеёиоуыэюя])ь/g, "$1й")
    .replace(/ъ(?=[^аеёиоуыэюя])/g, "")
    .replace(/\.$/, "")
    .replace(/(.)\1\1+/g, "$1$1");
}
