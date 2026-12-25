import { countryName } from "./names";
import { countsFor } from "./occupation";
import { nameTokens } from "./people";
import { peopleIn } from "./population";
import { MODERN } from "./scenarios/coldwar";
import type { GameState, MapRegion } from "./types";

/**
 * The places an order speaks of, read off the map: which provinces it names,
 * and – for an order that moves people – where from and where to.
 *
 * A province is named by its own name or its largest city's, in the three
 * languages and any case ending. So is a land: a nation by its name ("from
 * Ukraine" is the provinces that are Ukraine's by the map's modern borders,
 * whoever holds them), a part of one by a point of the compass ("Western
 * Ukraine" is its western third), and the historical regions no province is
 * called after – the Baltic, the Caucasus, Central Asia, Siberia, the Far
 * East, the Volga, the Donbas, Galicia, Bessarabia.
 *
 * From a game of 1939: "deport the Poles from Western Ukraine to Kazakhstan"
 * found no province called Western Ukraine, fell back on every place the
 * order named, and deported a quarter of a million people from Kazakhstan
 * and Siberia – from where they were being sent. The source and the
 * destination are read apart: what follows "from" is the source, what
 * follows the last "to" the destination, and the destination is never a
 * source. An order whose source names no land the state holds has none.
 */

type Lands = Pick<GameState, "regions" | "countries" | "player">;
type Provinces = Record<string, MapRegion>;
type Compass = "west" | "east" | "north" | "south" | "centre";

/** Words of a province's name that name nothing by themselves, spelt as the tokens are (nameTokens: "край" is read "краи"). */
const GENERIC = new Set(
  nameTokens(
    "republic oblast region province krai kray autonomous okrug district state voivodeship governorate county city territory the of and республика республіка область края край автономная автономна автономный автономний округ район губерния губернія воеводство воєводство штат провинция провінція город місто",
  ),
);

/** The endings a word of kind takes in a sentence, as the tokens spell them: "по городу", "в штате", "of the cities". */
const KIND_ENDING = /^(?:а|я|у|ю|е|є|і|и|ы|ои|еи|ом|ем|ою|ею|ью|ам|ям|ах|ях|ами|ями|ов|ев|ів|s|es)$/;
const kindWords = new Map<string, boolean>();

/**
 * Whether a word names a kind of place, not a place: a word of GENERIC with its ending ("городу", "области", "штате", "cities").
 * From the live recheck of 16 November: «по городу Норфолк» named Taiwan's «Города центрального подчинения», and a strike
 * fell on Taipei with the one on Norfolk. The word's stem must be four letters at least: «краю» is not Kraków's.
 */
const isKind = (t: string): boolean => {
  let known = kindWords.get(t);
  if (known === undefined) {
    known =
      GENERIC.has(t) ||
      [...GENERIC].some((g) => {
        if (g.length < 4) return false;
        const stems = /[аяоеиыуюьєіaeiouy]$/.test(g) && g.length >= 5 ? [g, g.slice(0, -1)] : [g];
        if (stems.some((s) => t.startsWith(s) && KIND_ENDING.test(t.slice(s.length)))) return true;
        // "county", "territory", "city": "counties", "territories", "cities".
        return g.endsWith("y") && t === `${g.slice(0, -1)}ies`;
      });
    kindWords.set(t, known);
  }
  return known;
};

/** The points of the compass in an order's words: which part of a land, never a land by themselves. */
const COMPASS: [RegExp, Compass][] = [
  [/^(west|запад|захід|західн)/, "west"],
  [/^(east|восто|схід|східн)/, "east"],
  [/^(north|север|північ)/, "north"],
  [/^(south|южн|півден)|^(юг|юга|юге|югу)$/, "south"],
  [/^(centr|центр|средн|середн)/, "centre"],
];
export const compassOf = (token: string): Compass | undefined => COMPASS.find(([re]) => re.test(token))?.[1];

/** Names a nation goes by that its country's name in the game does not give. */
const ALSO_CALLED: Record<string, string[]> = {
  belarus: ["белорус", "білорус", "byeloruss", "belorus"],
  moldova: ["молдав", "moldav", "бессараб", "бесараб", "bessarab"],
  kyrgyzstan: ["киргиз", "kirghiz", "kirgiz"],
  "united-kingdom": ["британ", "англи", "britain", "england"],
  uk: ["британ", "англи", "britain", "england"],
  usa: ["америк", "америц", "сша", "america"],
  germany: ["немец", "німеч", "german"],
};

const has = (text: string | undefined, re: RegExp) => Boolean(text && re.test(text));
const named = (r: MapRegion, re: RegExp) => has(r.name, re) || has(r.ru, re) || has(r.uk, re) || has(r.city, re);
const lon = (r: MapRegion) => r.at?.[0] ?? 0;

/** The historical regions no province is called after: the stems an order names them by, the compass word they need, the provinces they are. */
const REGIONS: { stems: string[]; needs?: Compass; of?: string; where: (r: MapRegion) => boolean; sides?: Partial<Record<Compass, (r: MapRegion) => boolean>> }[] = [
  // Western Ukraine and Western Belarus are lands with borders of their own – what was Poland's until 1939, and with it
  // Transcarpathia and Bukovina – not the western third of the republic (`of`: the nation whose compass part they replace). From
  // a game of 1939: "from Western Ukraine" took Korosten, Khmelnytskyi and Vinnytsia, Soviet since 1920, and not Lviv or Volhynia.
  {
    // "україн" as the tokens spell it: without the diaeresis.
    stems: ["украин", "украін", "ukrain"],
    needs: "west",
    of: "ukraine",
    where: (r) => r.adm0 === "UKR" && (/^ua-(lviv|ternopil|ivano-frankivsk|volyn|rivne|zakarpattia|chernivtsi)(-|$)/.test(r.id) || r.owner === "poland"),
  },
  {
    stems: ["белорус", "беларус", "білорус", "belarus", "byeloruss", "belorus"],
    needs: "west",
    of: "belarus",
    where: (r) => r.adm0 === "BLR" && (/^by-(brest|grodno)(-|$)/.test(r.id) || r.owner === "poland"),
  },
  { stems: ["прибалт", "балти", "baltic"], where: (r) => ["EST", "LVA", "LTU"].includes(r.adm0) },
  { stems: ["закавказ", "transcaucas"], where: (r) => ["GEO", "ARM", "AZE"].includes(r.adm0) },
  {
    stems: ["кавказ", "caucas"],
    where: (r) => ["GEO", "ARM", "AZE"].includes(r.adm0) || (r.adm0 === "RUS" && named(r, /chech|dagest|ingush|osset|kabard|karach|adyg|stavropol|krasnodar|чеч|дагест|ингуш|осет|кабард|карача|адыг|ставроп|краснодар/i)),
    // The North Caucasus is the range's Russian side, the South its three republics: names of their own, not thirds of the whole.
    sides: { north: (r) => r.adm0 === "RUS", south: (r) => r.adm0 !== "RUS" },
  },
  { stems: ["ази", "азі", "asia"], needs: "centre", where: (r) => ["UZB", "TKM", "KGZ", "TJK", "KAZ"].includes(r.adm0) },
  { stems: ["туркестан", "turkestan"], where: (r) => ["UZB", "TKM", "KGZ", "TJK", "KAZ"].includes(r.adm0) },
  { stems: ["дальн", "далек", "far"], needs: "east", where: (r) => r.adm0 === "RUS" && lon(r) >= 120 },
  { stems: ["сибир", "сибір", "siberi"], where: (r) => r.adm0 === "RUS" && lon(r) >= 60 && lon(r) < 130 },
  { stems: ["урал", "ural"], where: (r) => r.adm0 === "RUS" && lon(r) >= 53 && lon(r) < 66 },
  {
    stems: ["поволж", "повол", "volga"],
    where: (r) => r.adm0 === "RUS" && named(r, /saratov|samara|volgograd|astrakhan|ulyanovsk|tatarstan|nizhny|chuvash|mari el|penza|саратов|самар|волгоград|астрахан|ульянов|татарстан|нижегород|чуваш|марий|пенз/i),
  },
  { stems: ["донбас", "donbas"], where: (r) => named(r, /donets|luhans|донец|луган/i) },
  { stems: ["галици", "галичин", "galici"], where: (r) => r.adm0 === "UKR" && /^ua-(lviv|ternopil|ivano-frankivsk)(-|$)/.test(r.id) },
  // Volhynia is two oblasts, not the one that bears its name; Bukovina is Chernivtsi and, south of today's border, Suceava.
  { stems: ["волын", "волин", "volhyn", "volyn"], where: (r) => r.adm0 === "UKR" && /^ua-(volyn|rivne)(-|$)/.test(r.id) },
  { stems: ["буковин", "bukovin", "bucovin"], where: (r) => /^(ua-chernivtsi|ro-suceava)(-|$)/.test(r.id) },
  // Bessarabia lies between the Prut and the Dniester: Moldova without the left bank that was Soviet before 1940, and the Budjak.
  { stems: ["бессараб", "бесараб", "bessarab"], where: (r) => (r.adm0 === "MDA" && r.owner !== "ussr") || /^ua-odessa-izmail(-|$)/.test(r.id) },
  // East Prussia: Königsberg's land, Warmia and Masuria, Memel. "East" is part of its name, not a third of Prussia.
  { stems: ["прусс", "prussia"], needs: "east", where: (r) => /^(ru-kaliningrad|pl-warmian-masurian-voivodeship|lt-klaipeda)(-|$)/.test(r.id) },
  // The Sudetenland: the Czech border lands, by the three regions of today and what Germany held of them after Munich.
  { stems: ["судет", "sudeten", "sudet"], where: (r) => r.adm0 === "CZE" && (r.owner === "germany" || /^cz-(usti-nad-labem|liberec|karlovy-vary)(-|$)/.test(r.id)) },
  { stems: ["силез", "сілез", "silesia"], where: (r) => /^(pl-(lower-silesian|silesian|opole)-voivodeship|cz-moravian-silesian)(-|$)/.test(r.id) },
  { stems: ["трансильван", "трансільван", "transylvan"], where: (r) => /^ro-(maramures|satu-mare|salaj|bihor|arad|alba|hunedoara|timis|cluj|caras-severin|harghita|mures|bistrita-nasaud|brasov|sibiu|covasna)(-|$)/.test(r.id) },
  { stems: ["маньчжур", "манчжур", "manchuri"], where: (r) => /^cn-(heilongjiang|jilin|liaoning)(-|$)/.test(r.id) },
  { stems: ["эльзас", "ельзас", "alsace", "лотаринг", "lorrain"], where: (r) => /^fr-(bas-rhin|haut-rhin|moselle)(-|$)/.test(r.id) },
  // Karelia on both sides of the border, the isthmus with it.
  { stems: ["карел", "kareli"], where: (r) => /^(ru-karelia|ru-leningrad-vyborg|fi-south-karelia|fi-north-karelia)(-|$)/.test(r.id) },
  // The Golan: what Israel took of it in 1967, and Quneitra beside it, Syria's again since 1974 (scenarios/1973.ts, 1979.ts).
  { stems: ["голан", "golan"], where: (r) => /^(il-northern-p2|sy-quneitra)(-|$)/.test(r.id) },
  { stems: ["крым", "крим", "crimea"], where: (r) => named(r, /crimea|sevastopol|крым|крим|севастопол/i) },
];

const common = (a: string, b: string) => {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
  return i;
};

/** Whether a word of an order is a province's name itself: the name with an ending on it, or a shortened form of it. */
const ownName = (t: string, p: string): boolean => {
  // An ending is a few letters: "Красноярский" is not Красн. Кут with seven more.
  if (t.startsWith(p) && t.length - p.length <= 5) return true;
  if (t.length >= 5 && p.startsWith(t) && p.length - t.length <= 3) return true;
  // A name in -й (read as -и, people.ts nameTokens) changes that letter in its cases: Синай, "с Синая", "на Синаї".
  return /[аеоуы]и$/.test(p) && t.startsWith(p.slice(0, -1)) && /^(?:[яюеиі]|[еє]м)$/.test(t.slice(p.length - 1));
};

/**
 * Whether a word of an order is a province's name: the name with an ending on it, or a shortened form of it, or the two alike
 * but for their endings – never a shorter word the name merely begins with (the Tatars are not Tatarstan, and "крымских татар"
 * names the Crimea alone).
 */
const sameName = (t: string, p: string): boolean => {
  if (ownName(t, p)) return true;
  const same = common(t, p);
  return same >= Math.max(5, Math.min(t.length, p.length) - 3) && Math.max(t.length, p.length) - same <= 3;
};

/** A word of a place's name without its ending. */
const stemOf = (t: string): string => {
  const s = t.replace(/(ская|ский|ское|ской|ська|ський|ське|ського)$/, "");
  return s.length >= 6 && /[аяоеиыуюйьaeiouy]$/.test(s) ? s.slice(0, -1) : s;
};

/** The stems of names, without their endings: the words long enough to name a place, never a word of kind or of the compass. */
const stemsOf = (names: (string | undefined)[]): string[] =>
  names
    .flatMap((n) => nameTokens(n ?? ""))
    .filter((t) => t.length >= 4 && !isKind(t) && !compassOf(t))
    .map(stemOf)
    .filter((t) => t.length >= 4);

/**
 * The stems of a province's or a city's names, read once for each of them: an order is read against every province of the
 * world, several times over (whereabouts), and the names do not change while it is played. Kept with the names they were
 * read from, so a city named in Russian and Ukrainian after the map loaded (src/lib/maps.ts nameCities) is read again.
 * Shared: never changed by a caller.
 */
const keptStems = new WeakMap<object, { names: string; stems: readonly string[] }>();
const stemsKept = (of: object, names: (string | undefined)[]): readonly string[] => {
  const key = names.join("\u0000");
  const kept = keptStems.get(of);
  if (kept?.names === key) return kept.stems;
  const stems = stemsOf(names);
  keptStems.set(of, { names: key, stems });
  return stems;
};

/** The stems a province goes by: its names in the three languages and its largest city's, without their endings. */
const placeStems = (r: MapRegion): readonly string[] => stemsKept(r, [r.name, r.ru, r.uk, r.city, r.cityRu, r.cityUk]);

/** Words before a name that leave it the same place: Greater London is London, as East London is not. */
const SAME_PLACE = new Set(nameTokens("greater metropolitan capital federal большой большая большое великий велика велике столичный столичная столичний столична федеральный федеральная"));

/** A province's names, each as its words: what an order must say in full to mean a place whose name another bears in part. */
const nameWords = (r: MapRegion): string[][] =>
  [r.name, r.ru ?? "", r.uk ?? "", r.city ?? "", r.cityRu ?? "", r.cityUk ?? ""].map((n) => nameTokens(n).filter((t) => !isKind(t) && !SAME_PLACE.has(t))).filter((words) => words.length > 0);

/** How a name several places bear is settled where one place is meant. */
export interface OnePlace {
  /** Whose place is likelier meant among namesakes of a like size: an enemy's in a war. */
  prefer?: (tag: string) => boolean;
}

/** A namesake counts beside the largest when it has this share of its people: London in Kentucky does not stand beside London. */
const LIKE_SIZE = 1 / 3;

/** A province a word named by one of its cities that is not its largest (engine/towns.ts placeCities): the city, its names' words and stems. */
interface ByCity {
  city: string;
  words: string[][];
  stems: readonly string[];
}

/**
 * The one place a name means among the provinces that bear it. A name said
 * in full is that place: "East London" is the port on the Cape, "London" is
 * not. The province a place was cut from, named beside it, settles it:
 * "London, Kentucky". Otherwise the largest – and among namesakes of a like
 * size, the one in a country the text names, then the one `prefer` picks.
 * From a game of 2022: a strike "on London" fell on Greater London, on East
 * London in South Africa and on London in Kentucky, and opened a war with
 * each. Where the map knows the city a name means in a province, the
 * province is weighed by that city's people (`size`), not its own; and a
 * province named by a city of its own that is not its largest (`byCity`) is
 * where the city lies: "Norfolk" is the port of a million in Virginia, not
 * the province of Nebraska called Norfolk; "Norfolk, Nebraska" is that one.
 */
function theOne(ids: string[], words: string[], tokens: string[], state: Lands, map: Provinces, one: OnePlace, byCity?: ReadonlyMap<string, ByCity>, size?: ReadonlyMap<string, number>): string | undefined {
  if (ids.length === 1) return ids[0];
  const said = (word: string) => words.includes(word) || (word.length >= 4 && tokens.some((t) => sameName(t, stemOf(word))));
  // The longest name said in full is the place meant: "East London" over "London" where the text says East.
  const full = (id: string) => Math.max(0, ...[...nameWords(map[id]), ...(byCity?.get(id)?.words ?? [])].filter((name) => name.every(said)).map((name) => name.length));
  const longest = Math.max(...ids.map(full));
  // A word that is only a part of several places' names names none of them: "the enemy's capital" is no Capital Territory.
  if (longest <= 0) return undefined;
  const pool = ids.filter((id) => full(id) === longest);
  // The province it was cut from, by a name the place does not share; for a city of a province, the province too.
  const own = (id: string) => new Set(byCity?.get(id)?.stems ?? placeStems(map[id]));
  const parent = (id: string) => {
    const from = map[id].was && map[id].was !== id ? map[map[id].was!] : undefined;
    const stems = from ? [...placeStems(from)] : nameTokens((map[id].was ?? "").split("-").slice(1).join(" ")).filter((t) => t.length >= 4);
    if (byCity?.has(id)) stems.push(...placeStems(map[id]));
    const mine = own(id);
    return stems.filter((s) => !mine.has(s)).some((s) => tokens.some((t) => sameName(t, s)));
  };
  const within = pool.filter(parent);
  const people = (id: string) => size?.get(id) ?? peopleIn(state.regions[id], map[id]);
  const byPeople = (a: string, b: string) => people(b) - people(a) || a.localeCompare(b);
  if (within.length) return [...within].sort(byPeople)[0];
  const most = Math.max(...pool.map(people));
  const like = pool.filter((id) => people(id) >= LIKE_SIZE * most);
  const landSaid = (id: string) => {
    const tags = new Set([state.regions[id].controller, state.regions[id].owner, MODERN[map[id].adm0]].filter(Boolean));
    return [...tags].some((tag) => {
      const name = countryName(tag);
      const stems = [...landStems([name?.en, name?.ru, name?.uk]), ...(ALSO_CALLED[tag] ?? [])];
      return stems.length > 0 && says(tokens, stems);
    });
  };
  const score = (id: string) => (landSaid(id) ? 2 : 0) + (one.prefer?.(state.regions[id].controller) ? 1 : 0);
  return [...like].sort((a, b) => score(b) - score(a) || byPeople(a, b))[0];
}

/** The stems a land's name gives: long enough to mean it, without the last vowel a case ending changes. */
const landStems = (names: (string | undefined)[]): string[] =>
  names
    .flatMap((n) => nameTokens(n ?? ""))
    .filter((t) => t.length >= 4 && !isKind(t) && !compassOf(t))
    .map((t) => (t.length >= 6 && /[аяоеиыуюйьaeiouy]$/.test(t) ? t.slice(0, -1) : t));

/** Whether the words name a land by one of its stems: the stem with a case ending or an adjective's on it, not a longer word that merely begins so. */
const says = (tokens: string[], stems: string[]) =>
  tokens.some((t) => stems.some((s) => (t.startsWith(s) && t.length - s.length <= 4) || (s.length >= 5 && t.length - s.length <= 4 && common(t, s) >= Math.max(4, s.length - 1))));

/** A part of a set of provinces by a point of the compass: its third on that side, by the provinces' centres; the middle for the centre. */
function partOf(ids: readonly string[], map: Provinces, side: Compass): string[] {
  const at = ids.filter((id) => map[id]?.at);
  if (at.length < 3) return [...ids];
  const sorted = (axis: 0 | 1) => at.map((id) => map[id].at![axis]).sort((a, b) => a - b);
  const cut = (list: number[], q: number) => list[Math.min(list.length - 1, Math.max(0, Math.round(q * (list.length - 1))))];
  const lons = sorted(0);
  const lats = sorted(1);
  const keep = (id: string) => {
    const [x, y] = map[id].at!;
    if (side === "west") return x <= cut(lons, 1 / 3);
    if (side === "east") return x >= cut(lons, 2 / 3);
    if (side === "north") return y >= cut(lats, 2 / 3);
    if (side === "south") return y <= cut(lats, 1 / 3);
    return x >= cut(lons, 0.25) && x <= cut(lons, 0.75) && y >= cut(lats, 0.25) && y <= cut(lats, 0.75);
  };
  return at.filter(keep);
}

/** Every land's stems – the nations of the map's modern borders and the historical regions – found once. */
let LAND_STEMS: string[][] | undefined;
function landWords(): string[][] {
  if (!LAND_STEMS) {
    LAND_STEMS = [...new Set(Object.values(MODERN))].map((tag) => {
      const name = countryName(tag);
      return [...landStems([name?.en, name?.ru, name?.uk]), ...(ALSO_CALLED[tag] ?? [])];
    });
    LAND_STEMS.push(...REGIONS.map((r) => r.stems));
    LAND_STEMS = LAND_STEMS.filter((stems) => stems.length > 0);
  }
  return LAND_STEMS;
}

/**
 * The places a text names by their own names – a city, a province – one for
 * each name (theOne), without the lands: a word that names a nation or a
 * region is that land's, not a town's of the same name (Georgia is the
 * country). For an order that strikes: where it names a city, the city is
 * the target, and a country named beside it is why, not where – "a strike
 * on Warsaw to frighten Germany" fell on Berlin, the country outweighing
 * the city by its provinces.
 */
export function citiesNamed(text: string, state: Lands, map: Provinces | null | undefined, one: OnePlace = {}): string[] {
  return cityPlacesNamed(text, state, map, one).map((p) => p.id);
}

/**
 * citiesNamed, with the city that named each place where a city did and not
 * the province's own name: its largest city's, or another of the map's
 * cities that lies in it (engine/towns.ts placeCities) – so a strike says
 * which Norfolk it fell on. A province named only as where another place
 * lies is not a place of its own: "London, Kentucky" is the town, not the
 * state around it too.
 */
export function cityPlacesNamed(text: string, state: Lands, map: Provinces | null | undefined, one: OnePlace = {}): { id: string; city?: string }[] {
  if (!map) return [];
  const words = nameTokens(text);
  const lands = landWords();
  const tokens = words.filter((t) => t.length >= 4 && !isKind(t) && !compassOf(t));
  // A name, not a common word that a town somewhere also bears ("mobile launchers" and Mobile in Alabama): written with a capital
  // letter, or standing after a word of place ("по лондону", "on london") for those who type without capitals.
  const proper = new Set<string>();
  for (const m of text.matchAll(/(\p{L}[\p{L}\p{N}'’-]*)/gu)) {
    const word = m[1];
    const before = text.slice(Math.max(0, m.index - 12), m.index).toLowerCase();
    if (/^\p{Lu}/u.test(word) || /(?:^|[^\p{L}])(?:по|на|в|во|у|из|до|on|at|in|into|against|upon|near|from|of)\s+$/u.test(before)) for (const t of nameTokens(word)) proper.add(t);
  }
  const own = tokens.filter((t) => proper.has(t) && !lands.some((stems) => says([t], stems)));
  if (!own.length) return [];
  const bearers = new Map<string, string[]>();
  // How each province was named: by its own name, by its largest city's, or by another city of its own (ByCity); and the
  // people of the city the word means there, where the map knows it.
  const byName = new Set<string>();
  const byCity = new Map<string, ByCity>();
  const size = new Map<string, number>();
  const names = (word: string, stems: readonly string[]) => stems.some((p) => sameName(word, p));
  for (const id of Object.keys(state.regions)) {
    const r = map[id];
    if (!r) continue;
    const stems = placeStems(r);
    let word = own.find((t) => names(t, stems));
    if (word && names(word, stemsOf([r.name, r.ru, r.uk]))) byName.add(id);
    for (const c of r.cities ?? []) {
      const cityStems = stemsKept(c, [c.n, c.ru, c.uk]);
      const said = word ? names(word, cityStems) && word : own.find((t) => names(t, cityStems));
      if (!said) continue;
      size.set(id, c.pop);
      if (!word) {
        word = said;
        const cityWords = [c.n, c.ru ?? "", c.uk ?? ""].map((n) => nameTokens(n).filter((t) => !isKind(t) && !SAME_PLACE.has(t))).filter((w) => w.length > 0);
        byCity.set(id, { city: c.n, words: cityWords, stems: cityStems });
      }
      break;
    }
    if (word) (bearers.get(word) ?? bearers.set(word, []).get(word)!).push(id);
  }
  const out: string[] = [];
  for (const ids of bearers.values()) {
    const meant = theOne(ids, words, tokens, state, map, one, byCity, size);
    if (meant && !out.includes(meant)) out.push(meant);
  }
  // A province named by its own name as where another of the places lies – the one it was cut from – is no place of its own.
  const around = new Set(out.flatMap((id) => (map[id].was && map[id].was !== id ? [map[id].was!] : [])));
  return out
    .filter((id) => !(around.has(id) && byName.has(id)))
    .map((id) => {
      const city = byCity.get(id)?.city ?? (byName.has(id) ? undefined : map[id].city);
      return city ? { id, city } : { id };
    });
}

/**
 * The provinces a text names, of those `holder` holds (anyone's with null):
 * by a province's or its city's name, by a nation's, by a historical
 * region's – a compass word beside a land's name takes that part of it.
 * With `one`, a name several provinces bear means one of them (theOne).
 * `occupied`: land the holder's troops stand in counts too, though it is
 * not its own yet and the front has not passed on – for what is done to the
 * people there; never land the two sides still fight over.
 */
/** The provinces of each nation by the map's modern borders (MODERN), grouped once for each map. */
const modernKept = new WeakMap<Provinces, ReadonlyMap<string, readonly string[]>>();
function modernLands(map: Provinces): ReadonlyMap<string, readonly string[]> {
  let lands = modernKept.get(map);
  if (!lands) {
    const grouped = new Map<string, string[]>();
    for (const [id, r] of Object.entries(map)) {
      const tag = MODERN[r.adm0];
      if (tag) (grouped.get(tag) ?? grouped.set(tag, []).get(tag)!).push(id);
    }
    modernKept.set(map, (lands = grouped));
  }
  return lands;
}

/** The land of the nations a text names by the map's modern borders, but for `without`: "Russia", where the game has the Soviet Union. */
export function modernLand(text: string, map: Provinces, without: readonly string[]): string[] {
  const tokens = nameTokens(text).filter((t) => t.length >= 4 && !isKind(t) && !compassOf(t));
  return [...modernLands(map)].flatMap(([tag, ids]) => {
    const name = countryName(tag);
    const stems = without.includes(tag) ? [] : [...landStems([name?.en, name?.ru, name?.uk]), ...(ALSO_CALLED[tag] ?? [])];
    return stems.length && says(tokens, stems) ? ids : [];
  });
}

export function placesNamed(text: string, state: Lands, map: Provinces | null | undefined, holder: string | null = state.player, one?: OnePlace, occupied = false): string[] {
  if (!map) return [];
  const words = nameTokens(text);
  const sides = [...new Set(words.flatMap((t) => compassOf(t) ?? []))];
  const tokens = words.filter((t) => t.length >= 4 && !isKind(t) && !compassOf(t));
  if (!tokens.length) return [];
  const mine = (r: Lands["regions"][string]) => countsFor(r) === holder || (occupied && r.controller === holder && !r.contested);
  const held = (id: string) => Boolean(state.regions[id] && map[id]) && (holder === null || mine(state.regions[id]));
  const out = new Set<string>();
  // A province or its city by name: every bearer of it, or the one meant.
  const bearers = new Map<string, string[]>();
  for (const id of Object.keys(state.regions)) {
    if (!held(id)) continue;
    const stems = placeStems(map[id]);
    const word = tokens.find((t) => stems.some((p) => sameName(t, p)));
    if (word) (bearers.get(word) ?? bearers.set(word, []).get(word)!).push(id);
  }
  for (const ids of bearers.values()) {
    const meant = one ? theOne(ids, words, tokens, state, map, one) : undefined;
    for (const id of one ? (meant ? [meant] : []) : ids) out.add(id);
  }
  // A land by name: a nation by the map's modern borders, a historical region; with a point of the compass, that part of it.
  const part = (ids: readonly string[], which: Compass[]) => {
    const picked = which.length ? which.flatMap((side) => partOf(ids, map, side)) : ids;
    for (const id of picked) if (held(id)) out.add(id);
  };
  for (const [tag, ids] of modernLands(map)) {
    if (!ids.some(held)) continue;
    const name = countryName(tag);
    const stems = [...landStems([name?.en, name?.ru, name?.uk]), ...(ALSO_CALLED[tag] ?? [])];
    if (!stems.length || !says(tokens, stems)) continue;
    // A part of it with a name and borders of its own is that land (REGIONS `of`), not a third of the whole by the compass.
    const own = REGIONS.flatMap((g) => (g.of === tag && g.needs && sides.includes(g.needs) ? [g.needs] : []));
    const rest = sides.filter((s) => !own.includes(s));
    if (own.length && !rest.length) continue;
    part(ids, rest);
  }
  for (const region of REGIONS) {
    if (region.needs && !sides.includes(region.needs)) continue;
    if (!says(tokens, region.stems)) continue;
    const ids = Object.keys(map).filter((id) => region.where(map[id]));
    // The compass word a region needs is part of its name, not a part of it; a part with a name of its own is that part.
    const asked = sides.filter((s) => s !== region.needs);
    const picked = asked.length ? asked.flatMap((side) => (region.sides?.[side] ? ids.filter((id) => region.sides![side]!(map[id])) : partOf(ids, map, side))) : ids;
    for (const id of picked) if (held(id)) out.add(id);
  }
  return [...out];
}

/**
 * Of the places a text names (placesNamed), those it does not mean: a word that is one place's own name is no likeness of another's.
 * "Karabakh" is Azerbaijan's, and Karabük in Turkey only sounds like it. The name of a land is that land's, and rules nothing out.
 */
export function soundsLike(text: string, ids: readonly string[], map: Provinces): ReadonlySet<string> {
  const lands = landWords();
  const tokens = nameTokens(text).filter((t) => t.length >= 4 && !isKind(t) && !compassOf(t) && !lands.some((stems) => says([t], stems)));
  const by = (id: string, same: (t: string, p: string) => boolean) => tokens.filter((t) => placeStems(map[id]).some((p) => same(t, p)));
  const own = new Set(ids.flatMap((id) => by(id, ownName)));
  return new Set(ids.filter((id) => !by(id, ownName).length && by(id, sameName).some((t) => own.has(t))));
}

const FROM = /(?:^|[\s,;(])(from|out of|из|изо|с|со|з|із|зі)\s/giu;
// A "to": the word, or an arrow drawn in its place ("Прибалтика → Сибирь").
const TO = /[\s,;(](to|into|towards|в|во|на|до|у|к)\s|\s*(?:→|⇒|[-–—=]>)\s*/giu;

/** Where an order that moves people takes them from, and where it sends them. */
export interface Whereabouts {
  /** The provinces of the state's own it takes them from: none when the order names no such land. */
  from: string[];
  /** The provinces of the state's own it sends them to, when it names any. */
  to: string[];
  /** The country it sends them to, when that is abroad. */
  abroad?: string;
}

/**
 * The source and the destination of an order that moves people. The
 * destination is the last land the order names after a "to" – the state's
 * own provinces, or a country abroad – and it is never the source. What
 * follows a "from" is the source; without one, whatever the order names
 * before its first "to", and failing that the lands named after an earlier
 * "to" ("in the Crimea … to Uzbekistan"). A source that names no land the
 * state holds is none: the order did not say from where – and where its
 * "from" names somebody else's land, the destination is not taken for the
 * source ("from Western Ukraine to Siberia", with Western Ukraine not held,
 * emptied Siberia). The source is land the state holds, its own or occupied;
 * the destination is its own.
 */
export function whereabouts(order: string, state: Lands, map: Provinces | null | undefined, by: string = state.player): Whereabouts {
  if (!map) return { from: [], to: [] };
  const tos = [...order.matchAll(TO)];
  const head = order.slice(0, tos[0]?.index ?? order.length);
  // What stands after each "to", up to the next: the lands it names of the state's own, or the country abroad it names.
  const after = tos.map((m, i) => {
    const text = order.slice(m.index + m[0].length, tos[i + 1]?.index ?? order.length);
    const own = placesNamed(text, state, map, by);
    let abroad: string | undefined;
    if (!own.length) {
      const count = new Map<string, number>();
      for (const id of placesNamed(text, state, map, null)) {
        const holder = countsFor(state.regions[id]);
        if (holder !== by) count.set(holder, (count.get(holder) ?? 0) + 1);
      }
      abroad = [...count].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))[0]?.[0];
    }
    return { own, abroad };
  });
  const last = after.findLastIndex((x) => x.own.length > 0 || x.abroad !== undefined);
  const to = last >= 0 ? after[last].own : [];
  const abroad = last >= 0 ? after[last].abroad : undefined;
  const not = new Set(to);
  let from: string[] = [];
  // Whether a "from" named land at all: then that land is the source or there is none.
  let said = false;
  // Each "from" up to the next "to": the first that names land of the state's is the source ("с семьями" names none).
  for (const m of order.matchAll(FROM)) {
    const start = m.index + m[0].length;
    const stop = tos.find((t) => t.index >= start)?.index ?? order.length;
    const text = order.slice(start, stop);
    from = placesNamed(text, state, map, by, undefined, true).filter((id) => !not.has(id));
    if (from.length) break;
    if (placesNamed(text, state, map, null).some((id) => !not.has(id))) said = true;
  }
  // No "from" that names a land: what the order names before its first "to", then where it says the people are ("in …") before the destination.
  if (!from.length && !said) from = placesNamed(head, state, map, by, undefined, true).filter((id) => !not.has(id));
  if (!from.length && !said) from = [...new Set(after.slice(0, Math.max(0, last)).flatMap((x) => x.own))].filter((id) => !not.has(id));
  return { from, to, ...(abroad ? { abroad } : {}) };
}
