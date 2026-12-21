/**
 * Fortified lines: the concrete, steel and wire a state built along a border, by how far it was built at each date. A
 * line serves only its builder while the builder holds the province (engine/fronts.ts fortAt): it multiplies a garrison's
 * defence and holds nothing without one, it does not move, and once the builder loses the province it is gone for the
 * rest of the game (engine/types.ts RegionState.breached) – the Maginot Line taken in June 1940 did not hold for Germany,
 * and the Bar Lev Line overrun on 6 October 1973 was not rebuilt. Where a line lay is whole provinces of the map that use
 * it (engine/scenarios/1939.ts and others); how far it was built is a share of what its builders planned, from what the
 * sources say of it at the dates the scenarios start, evenly between them. A game reads that once, on the day it began
 * (`begunOn`): in play a line keeps what it had then. No programme builds or razes one (engine/programmes.ts has none), so
 * a game begun in 1933 keeps the Maginot Line as far built as it was that January and a game begun in 1939 has no
 * Atlantic Wall, and Liège stands while the war of 1914 goes on, past the day history razed it; a line falls only when its
 * builder loses the province, to an attack or to a peace that gives it away (`breachLines`).
 */
import { DEFAULT_HELD, FALLS } from "../held";
import type { GameState } from "../types";
import { scenarioOf } from "./index";
export interface FortLine {
  name: string;
  /** The state that built it: only it uses the line. */
  by: string;
  regions: string[];
  /**
   * How far it was built, 0–1, at dates in order: evenly between two, the first's before it, the last's after it. A line
   * history razed or gave up ends at 0, so a later scenario has none of it where its builder still holds the land: the
   * West Wall and the Atlantic Wall after 1945, the Soviet lines with them, the Czechoslovak forts after March 1939, the
   * Bar Lev Line after the disengagement of January 1974 left the canal's east bank to Egypt. Read on the day a game began
   * (`begunOn`), never as its calendar runs on.
   */
  built: [string, number][];
  /**
   * The heaviest shell its works were built to stand, by calibre in cm: heavier siege guns break it (siegeHold). None where
   * no siege gun of its day did, or the sources do not say.
   */
  proof?: number;
  /**
   * A fortress around a town, not a line across its province: how far its ring of forts stands from the town, km. Its works
   * hold the town and the ground within the ring; an army takes the open ground around it and stops at the ring, which
   * falls only to a siege (`fortOf`'s `ring`). The Germans went between Liège's forts into the town on 7 August 1914 while
   * the forts held to the 16th (en.wikipedia.org/wiki/Battle_of_Liège), and round Verdun, Toul, Épinal and Belfort.
   */
  ring?: number;
  /** A ring fortress's forts, which a siege reduces one by one (siegeDays). */
  forts?: number;
}

export const FORT_LINES: FortLine[] = [
  // The fortresses of 1914. Belgium's ring forts of Liège and Namur, built by Brialmont in 1888–92, were designed to stand
  // shellfire equal to their own heaviest guns, 21 cm, under 3–4 m of unreinforced concrete (en.wikipedia.org/wiki/
  // Fortified_Position_of_Liège, /Fortified_position_of_Namur): German 42 cm and Austro-Hungarian 30.5 cm howitzers broke
  // Liège from 5 to 16 August 1914 and Namur from 21 to 25 August. Liège's twelve forts stood 7–9 km from the city, Namur's
  // nine about 7 km (the same pages).
  { name: "Liège", by: "belgium", regions: ["be-liege"], built: [["1888-01-01", 0], ["1892-01-01", 1], ["1918-11-11", 1], ["1918-11-12", 0]], proof: 21, ring: 8, forts: 12 },
  { name: "Namur", by: "belgium", regions: ["be-namur"], built: [["1888-01-01", 0], ["1892-01-01", 1], ["1918-11-11", 1], ["1918-11-12", 0]], proof: 21, ring: 7, forts: 9 },
  // Antwerp's National Redoubt, its forts built to stand 21 cm siege guns (en.wikipedia.org/wiki/Siege_of_Antwerp_(1914);
  // the newer Fort of Stabroek up to 22 cm, /Fort_of_Stabroek): besieged with 42 and 30.5 cm howitzers from 28 September,
  // its outer ring broken on 6 October, the city entered on 10 October 1914. Its outer ring built from 1906 to the war [est.],
  // its 21 forts 10–15 km outside the city (/National_Redoubt_(Belgium)).
  { name: "Antwerp", by: "belgium", regions: ["be-antwerp"], built: [["1906-01-01", 0], ["1914-08-01", 1], ["1918-11-11", 1], ["1918-11-12", 0]], proof: 21, ring: 12.5, forts: 21 },
  // Maubeuge: six forts and seven ouvrages of the 1870s–80s, pre-1885 masonry all but du Bourdiau, which had a concrete
  // shell (en.wikipedia.org/wiki/Siege_of_Maubeuge): one fort in six brought up to the concrete of its day [est.], taken
  // between 24 August and 7 September 1914. Its ring as far out as Liège's [est.].
  { name: "Maubeuge", by: "france", regions: ["fr-nord"], built: [["1874-01-01", 0], ["1885-01-01", 1 / 6], ["1918-11-11", 1 / 6], ["1918-11-12", 0]], proof: 21, ring: 8, forts: 6 },
  // The eastern curtains, Verdun–Toul on the Meuse heights and Épinal–Belfort on the upper Moselle: after the high-explosive
  // shell of 1885 their most important forts were given a shell of concrete over the masonry
  // (en.wikipedia.org/wiki/Séré_de_Rivières_system; Toul's Villey-le-Sec with concrete and armour, /Fort_de_Villey-le-Sec).
  // Verdun's Douaumont, under reinforced concrete on a sand cushion, stood the 42 cm howitzers that had crushed the Belgian
  // forts, and was taken in February 1916 only because it had been disarmed (/Fort_Douaumont); Vaux's concrete stood 400 mm
  // shells (/Fort_Vaux). Toul, Épinal and Belfort, brought up in the same programme, were not besieged; all four held.
  // Brought up evenly from 1885 to 1900 [est.]; they end with the war, their place taken by the Maginot Line. Their rings as
  // far out as Liège's [est.]: Verdun's first ring, finished in 1877, was found too close to the town in 1879 and a wider
  // second ring built through the 1880s (fr.wikipedia.org/wiki/Place_fortifiée_de_Verdun).
  { name: "Verdun", by: "france", regions: ["fr-meuse"], built: [["1885-01-01", 0], ["1900-01-01", 1], ["1918-11-11", 1], ["1918-11-12", 0]], proof: 42, ring: 8 },
  { name: "Toul", by: "france", regions: ["fr-meurthe-et-moselle"], built: [["1885-01-01", 0], ["1900-01-01", 1], ["1918-11-11", 1], ["1918-11-12", 0]], proof: 42, ring: 8 },
  { name: "Épinal", by: "france", regions: ["fr-vosges"], built: [["1885-01-01", 0], ["1900-01-01", 1], ["1918-11-11", 1], ["1918-11-12", 0]], proof: 42, ring: 8 },
  { name: "Belfort", by: "france", regions: ["fr-territoire-de-belfort"], built: [["1885-01-01", 0], ["1900-01-01", 1], ["1918-11-11", 1], ["1918-11-12", 0]], proof: 42, ring: 8 },
  // Austria-Hungary's works in the Trentino, built against Italy before 1915 (en.wikipedia.org/wiki/
  // Austro-Hungarian_fortifications_on_the_Italian_border): the Folgaria–Lavarone group of seven, 1907–1915, "among the
  // most modern fortresses in Austria-Hungary", the Tonale barrier's four new works (1905–12), Carriola at Lardaro
  // (1911–15), Garda and Tombio at Riva (1905–10); Valmorbia in Vallarsa unfinished in May 1915, and the Vallarsa
  // projects – Mattassone, Coni Zugna, Pasubio, Cornale, Vignola – never past the plan. Built 14 of 20 with half of
  // Valmorbia, 0.72 of the plan, from 1905 to Italy's declaration of war on 23 May 1915 [est., the list's count]. The older
  // Vogl works of the 1880s–90s in the Dolomite passes are left out: "by the First World War many of them were
  // obsolete". Italy took the Trentino at the armistice of Villa Giusti, 3 November 1918.
  { name: "Trentino works", by: "austria-hungary", regions: ["it-trentino"], built: [["1905-01-01", 0], ["1915-05-23", 0.72], ["1918-11-03", 0.72], ["1918-11-04", 0]] },
  // The Maginot Line from Longuyon to the Rhine: decided in 1929, "the main construction was largely completed by 1939",
  // 142 ouvrages and 352 casemates; in June 1940 Operation Tiger broke through between St Avold and Saarbrücken only as
  // the defenders retreated southward, and the main works were "still mostly intact" at the armistice
  // (en.wikipedia.org/wiki/Maginot_Line, oldid 1388039668). Whole by September 1939; evenly from 1929 [est.].
  { name: "Maginot Line", by: "france", regions: ["fr-meurthe-et-moselle", "fr-moselle", "fr-bas-rhin"], built: [["1929-01-01", 0], ["1939-09-01", 1]] },
  // Along the Rhine "the casemates were … the only defensive works" (ibid.), no ouvrages: the German Seventh Army crossed
  // there on 15 June 1940 and took Colmar. Half the line's strength [est.].
  { name: "Maginot Line (Rhine)", by: "france", regions: ["fr-haut-rhin"], built: [["1929-01-01", 0], ["1939-09-01", 0.5]] },
  // The Alpine Line, built with it on the border with Italy (ibid.): "the Italian advance had been contained" in June 1940.
  { name: "Alpine Line", by: "france", regions: ["fr-haute-savoie", "fr-savoie", "fr-hautes-alpes", "fr-alpes-de-haute-provence", "fr-alpes-maritimes"], built: [["1929-01-01", 0], ["1939-09-01", 1]] },
  // The West Wall from Kleve to Basel, begun in 1936: Jodl called it "little better than a building site in 1939", and the
  // propaganda showed foreigners test positions as finished; after the French campaign its weapons and steel doors went
  // to the Atlantic Wall until it was reactivated in 1944 (en.wikipedia.org/wiki/Siegfried_Line, oldid 1387659357). A
  // third built in September 1939, half by May 1940, a third again after it was stripped [est.].
  {
    name: "West Wall",
    by: "germany",
    regions: ["de-saarland", "de-rhineland-palatinate", "de-rhineland-palatinate-koblenz", "de-baden-wurttemberg-karlsruhe", "de-baden-wurttemberg-freiburg-im-breisgau", "de-north-rhine-westphalia-north-rhine-westphalia-west"],
    built: [["1936-05-01", 0], ["1939-09-01", 0.35], ["1940-05-10", 0.5], ["1941-06-01", 0.35], ["1945-05-08", 0.35], ["1945-12-31", 0]],
  },
  // The Mannerheim Line across the Karelian Isthmus: a hundred small bunkers of unreinforced concrete in 1920–24, larger
  // ones from 1932, "by no means complete" in November 1939 (en.wikipedia.org/wiki/Mannerheim_Line, oldid 1365032539);
  // its strongest stretch at Summa had 41 reinforced bunkers, and it held the Seventh Army's nine divisions and tank corps
  // in December 1939 until 460,000 men with 3,000 tanks broke it there in February 1940 after ten days of bombardment
  // (/Winter_War, oldid 1387035589). Four tenths built in 1939 [est.]. Proof against the heavy field howitzer, FIELD_HEAVY:
  // its first bunkers' concrete was "too low to offer resistance to anything larger than medium artillery", the later
  // ones had a roof of two to three metres of soil and one to three of rubble (/Mannerheim_Line), and the Soviet 20.3 cm
  // B-4 turned its pillboxes "into a hodge-podge of concrete chunks" in February 1940, 142 of them on the front on 1 March
  // (en.wikipedia.org/wiki/203_mm_howitzer_M1931_(B-4), oldid 1374045756).
  { name: "Mannerheim Line", by: "finland", regions: ["ru-leningrad-vyborg"], built: [["1920-01-01", 0], ["1924-12-31", 0.15], ["1932-01-01", 0.15], ["1939-11-30", 0.4]], proof: 15 },
  // Czechoslovakia's border fortifications, begun in 1935 to be finished in the early 1950s: at Munich 264 heavy blockhouses
  // and 10,014 light pillboxes stood, "about 20 percent of the heavy objects and 70 percent of the" light planned
  // (en.wikipedia.org/wiki/Czechoslovak_border_fortifications, oldid 1385892617). Four tenths in September 1938 [est.];
  // the Sudetenland they stood in went to Germany with them.
  {
    name: "Czechoslovak border fortifications",
    by: "czechoslovakia",
    regions: ["cz-karlovy-vary", "cz-usti-nad-labem", "cz-liberec", "cz-hradec-kralove", "cz-pardubice", "cz-olomouc", "cz-moravian-silesian", "cz-south-moravian", "cz-south-bohemian", "cz-plzen"],
    built: [["1935-03-01", 0], ["1938-09-29", 0.4], ["1939-03-15", 0.4], ["1939-03-16", 0]],
  },
  // The Metaxas Line on the Bulgarian border, begun in 1936, unfinished when Greece went to war in 1940: its forts held the
  // XVIII Mountain and XXX Corps from 6 April 1941 until the 2nd Panzer Division came round through Yugoslavia and took
  // Thessaloniki on the 9th (en.wikipedia.org/wiki/Metaxas_Line, oldid 1381586395). Seven tenths built [est.].
  { name: "Metaxas Line", by: "greece", regions: ["gr-east-macedonia-and-thrace", "gr-centre-macedonia"], built: [["1936-01-01", 0], ["1940-10-28", 0.7]] },
  // The Stalin Line, fortified districts on the old western border from the 1920s – north of Leningrad, Pskov, Polotsk,
  // Minsk, Mozyr, Korosten, Novohrad-Volynskyi, Letychiv, Mohyliv-Podilskyi, Kyiv, Tiraspol – abandoned for the Molotov Line
  // after 1939 and "largely abandoned and in disrepair" in June 1941 (en.wikipedia.org/wiki/Stalin_Line, oldid
  // 1383907519). Six tenths built by 1938, three in 1941 [est.].
  {
    name: "Stalin Line",
    by: "ussr",
    regions: ["ru-leningrad", "ru-pskov", "by-vitebsk-polotsk", "by-minsk", "by-gomel-mazyr", "ua-zhytomyr-korosten", "ua-zhytomyr", "ua-khmelnytskyi-p2", "ua-vinnytsia-mohyliv-podilskyy", "ua-kyiv", "md-tiraspol-p2"],
    built: [["1928-01-01", 0], ["1938-12-31", 0.6], ["1940-06-15", 0.6], ["1941-06-22", 0.3], ["1945-05-08", 0.3], ["1945-12-31", 0]],
  },
  // The Molotov Line on the border of 1940: "most of the line remained unfinished" on 22 June 1941 and "posed a negligible
  // obstacle"; the Grodno district had 42 bunkers operational, 98 built and 606 building (en.wikipedia.org/wiki/
  // Molotov_Line, oldid 1374495325). A tenth [est.].
  {
    name: "Molotov Line",
    by: "ussr",
    regions: ["lt-telsiai", "lt-taurage", "lt-marijampole", "by-grodno", "by-brest", "ua-volyn", "ua-volyn-kovel", "ua-lviv", "ua-lviv-drohobych", "ua-chernivtsi", "md-balti", "md-cahul"],
    built: [["1940-07-01", 0], ["1941-06-22", 0.1], ["1945-05-08", 0.1], ["1945-12-31", 0]],
  },
  // The Atlantic Wall, ordered by Directive 40 in March 1942, "concentrated around ports until late in 1943", taken in
  // hand by Rommel early in 1944, its strength "usually exaggerated" (en.wikipedia.org/wiki/Atlantic_Wall, oldid
  // 1380971888). Half built by June 1944 [est.].
  {
    name: "Atlantic Wall",
    by: "germany",
    regions: ["fr-pas-de-calais", "fr-nord", "fr-somme", "fr-seine-maritime", "fr-calvados", "fr-manche", "be-west-flanders", "nl-zeeland", "nl-south-holland", "nl-north-holland"],
    built: [["1942-03-23", 0], ["1944-06-06", 0.5], ["1945-05-08", 0.5], ["1945-12-31", 0]],
  },
  // The Bar Lev Line on the Suez Canal, built from the War of Attrition: 22 forts with 35 strongpoints, each for a platoon,
  // on 150 km; 441 soldiers held 16 of them on 6 October 1973, and it was overrun in under two hours
  // (en.wikipedia.org/wiki/Bar_Lev_Line, oldid 1381270804). Whole by the ceasefire of August 1970: it fell for want of men.
  // The disengagement of 18 January 1974 gave the canal's east bank to Egypt (/Yom_Kippur_War).
  { name: "Bar Lev Line", by: "israel", regions: ["eg-north-sinai", "eg-south-sinai"], built: [["1968-11-01", 0], ["1970-08-07", 1], ["1974-01-18", 1], ["1974-01-19", 0]] },
];

/** How far a line was built at a date, 0–1 (`FortLine.built`): at the day a game began, the line as that game has it. */
export function builtBy(line: Pick<FortLine, "built">, date: string): number {
  const b = line.built;
  if (!b.length || date <= b[0][0]) return b[0]?.[1] ?? 0;
  for (let i = 1; i < b.length; i++) {
    if (date > b[i][0]) continue;
    const [d0, v0] = b[i - 1];
    const [d1, v1] = b[i];
    const t = (Date.parse(date) - Date.parse(d0)) / (Date.parse(d1) - Date.parse(d0));
    return v0 + (v1 - v0) * t;
  }
  return b[b.length - 1][1];
}

const BY_REGION = new Map<string, FortLine[]>();
for (const line of FORT_LINES) for (const id of line.regions) BY_REGION.set(id, [...(BY_REGION.get(id) ?? []), line]);

/** The fortified lines at a province. */
export const linesAt = (id: string): readonly FortLine[] => BY_REGION.get(id) ?? [];

/** The heavy field howitzer of 1914, cm: Germany's 15 cm sFH 13 (en.wikipedia.org/wiki/15_cm_sFH_13), France's 155 mm, Russia's 152 mm. */
const FIELD_HEAVY = 15;
/**
 * The heaviest siege guns a state had, by calibre in cm, from the day they were in its arsenal: read on the day a game
 * began (`begunOn`), as its forts are – guns built after it are the game's own doing, not the calendar's. Germany's 42 cm
 * howitzers, the Gamma tested to 1911 and the first M-Gerät ("Big Bertha") delivered in December 1912 (en.wikipedia.org/
 * wiki/Big_Bertha_(howitzer), oldid 1386059343), gone with the treaty that came into force on 10 January 1920, which
 * limited the type of its weapons and had its heavy guns broken up (/Treaty_of_Versailles, oldid 1390441685); then the
 * Škoda 30.5 cm mortars of Czechoslovakia's arsenal, taken on 15 March 1939 and used by Germany in the Second World War
 * (en.wikipedia.org/wiki/Škoda_305_mm_Model_1911, oldid 1316241488), and the 35.5 cm Haubitze M1, which fought in the
 * Battle of France (/35.5_cm_Haubitze_M1, oldid 1282851537). Austria-Hungary's Škoda 30.5 cm mortars, in service from
 * 1911, with which Namur was battered (/Fortified_position_of_Namur). The Soviet Union's 20.3 cm B-4, made from 1932,
 * which broke the Mannerheim Line's pillboxes in 1940 (/203_mm_howitzer_M1931_(B-4), oldid 1374045756). Any other state's
 * heaviest guns are its heavy field howitzers, FIELD_HEAVY.
 */
const SIEGE_GUNS: Readonly<Record<string, readonly [string, number][]>> = {
  germany: [["1912-12-01", 42], ["1920-01-10", FIELD_HEAVY], ["1939-03-15", 30.5], ["1940-05-10", 35.5]],
  "austria-hungary": [["1911-01-01", 30.5]],
  ussr: [["1932-01-01", 20.3]],
};

/** A state's heaviest siege guns in a game begun on `begun`, cm (SIEGE_GUNS): its last park in service by then, else FIELD_HEAVY. */
const parkOf = (tag: string, begun: string | undefined) => {
  let cm = FIELD_HEAVY;
  for (const [from, c] of SIEGE_GUNS[tag] ?? []) if (begun !== undefined && from <= begun) cm = c;
  return cm;
};

/** The heaviest siege guns a side brings in a game begun on `begun`, cm: its members' with artillery in their arsenal (`parkOf`); none without guns. */
export function siegeOf(countries: Readonly<Record<string, { arsenal?: { stock: { artillery?: { n: number } } } } | undefined>>, side: readonly string[], begun: string | undefined): number {
  let best = 0;
  for (const tag of side) if ((countries[tag]?.arsenal?.stock.artillery?.n ?? 0) > 0) best = Math.max(best, parkOf(tag, begun));
  return best;
}

/**
 * What a line keeps of its worth against siege guns heavier than it was built to stand (`FortLine.proof`): the cube of the
 * calibres' ratio, as a shell's weight and charge grow with the cube of its calibre, shells of one shape being alike at
 * every size. The 42 cm guns' shells weighed 400–1,160 kg, the high-explosive one twice the short one
 * (en.wikipedia.org/wiki/Big_Bertha_(howitzer)), the 21 cm Mörser 10's 114 kg (/21_cm_Mörser_10): 3.5–10 times as much,
 * the cube's eight between. Liège, built against 21 cm, keeps an eighth against 42 cm; Verdun, which stood them, keeps it all.
 */
export const siegeHold = (proof: number | undefined, siege: number | undefined) => (proof === undefined || !siege || siege <= proof ? 1 : (proof / siege) ** 3);

/**
 * The day a game began, its date's or the start its player chose: its lines stand as they were built then. A state that
 * names no date (a test's own) stands on its own day.
 */
export const begunOn = (state: { date?: string } & Partial<Pick<GameState, "scenarioId" | "variant">>): string | undefined =>
  state.scenarioId ? scenarioOf({ scenarioId: state.scenarioId, variant: state.variant }).startDate : state.date;

/** What a ring fortress (FortLine.ring) needs to know of the attack on its province: the attackers' share of it, %, and its area, km². */
export interface RingAt {
  held: number;
  area?: number;
}

/** The attackers' part of a province for a ring fortress: what they hold of it where they contest it, and the province's area. */
export const ringAt = (r: { contested?: string; held?: number } | undefined, attackers: readonly string[], map: { area: number } | undefined): RingAt => ({
  held: r?.contested && attackers.includes(r.contested) ? (r.held ?? DEFAULT_HELD) : 0,
  area: map?.area,
});

/**
 * Whether an attack stands at a ring fortress's ring: it holds the open ground – all of the province but the ground within
 * the ring, and no more than leaves the province standing (FALLS) – so what is left to take is the fortress. A line across
 * its province (no `ring`) stands against every attack, and so does a ring where the attack is not known.
 */
export function atRing(line: Pick<FortLine, "ring">, at: RingAt | undefined): boolean {
  if (line.ring === undefined || !at) return true;
  return at.held >= openOf(line.ring, at.area);
}

/** A ring fortress's open ground, % of its province: all but the ground within the ring (`ring` km, a circle), and no more than leaves the province standing (FALLS). */
const openOf = (ring: number, area: number | undefined) => Math.min(FALLS, 100 * (1 - (area ? Math.min(1, (Math.PI * ring ** 2) / area) : 0)));

/**
 * The forts a day a siege park reduces whose shells match the works' proof (siegeHold 1); its shells' weight against the
 * proof's multiplies it (the cube, siegeHold). Fitted on the two sieges of 1914 whose guns are dated, as forts reduced from
 * the super-heavy guns' first shells: Liège's ten left on 12 August, the last taken on the 16th – Barchon fell to the 21 cm
 * mortars on the 8th and Evegnée before the 12th (en.wikipedia.org/wiki/Battle_of_Liège, /Fort_de_Barchon) – and Namur's
 * nine, 21–25 August (/Siege_of_Namur_(1914)): nineteen forts in eight days at eight times the proof's shell. Out of the
 * fit it runs fast: Antwerp's 21 forts (/Siege_of_Antwerp_(1914)) in 8.8 days against 12, 28 September – 10 October
 * (−26%); Maubeuge's six forts (/Siege_of_Maubeuge) in 2.5 days against 9, 29 August – 7 September (−72%; with its seven
 * intermediate works, 5.5 days, −39%). There the siege park was split and came late – the 42 cm battery opened on Antwerp
 * on 30 September, two days into the bombardment, and at Maubeuge shelled an interval work in front of Fort des Sarts
 * (/Big_Bertha_(howitzer)) – which the park's size, not in this rate, would weigh.
 */
const FORTS_A_DAY = 19 / (8 * 8);

/**
 * The days siege guns of `siege` cm take to reduce a ring fortress's forts, once the attack stands at its ring: its forts
 * over the forts a day its siege park reduces (FORTS_A_DAY), the more the heavier its shells against the works' proof
 * (siegeHold) – about five days for Liège's twelve under 42 cm, four for Namur's nine; none where the guns do not outweigh
 * the works (Infinity). The days the siege park takes to come up are not in it: six at Liège, 6–12 August 1914, the forts
 * holding the railways – rail to the railhead, then road [est., unsourced as a rule; docs/todo.md, a siege park's bringing
 * up]. The guns decide it, not the infantry's balance around it.
 */
export function siegeDays(line: Pick<FortLine, "proof" | "forts">, siege: number | undefined): number {
  const hold = siegeHold(line.proof, siege);
  return hold < 1 && line.forts ? (line.forts * hold) / FORTS_A_DAY : Infinity;
}

/** The days `builder`'s ring fortress at a province holds against siege guns of `siege` cm (siegeDays): Infinity where none stands, or the guns do not outweigh it. */
export function ringSiegeDays(builder: string, id: string, begun: string | undefined, siege: number | undefined): number {
  let days = Infinity;
  if (!begun) return days;
  for (const line of linesAt(id)) if (line.by === builder && line.ring !== undefined && builtBy(line, begun) > 0) days = Math.min(days, siegeDays(line, siege));
  return days;
}

/** Whether `builder`'s ring fortress at a province stands there against siege guns of `siege` cm that outweigh its works (siegeHold below 1). */
export function ringOutgunned(builder: string, id: string, begun: string | undefined, siege: number | undefined): boolean {
  if (!begun) return false;
  return linesAt(id).some((line) => line.by === builder && line.ring !== undefined && builtBy(line, begun) > 0 && siegeHold(line.proof, siege) < 1);
}

/**
 * The open ground of a province whose holder has a ring fortress standing there against siege guns of `siege` cm, %: what
 * an attack takes before it stands at the ring (atRing); undefined where no ring stands.
 */
export function ringOpen(r: { controller: string; breached?: boolean } | undefined, id: string, begun: string | undefined, siege: number | undefined, area: number | undefined): number | undefined {
  if (!r || r.breached || !begun) return undefined;
  let open: number | undefined;
  for (const line of linesAt(id)) {
    if (line.by !== r.controller || line.ring === undefined || builtBy(line, begun) * siegeHold(line.proof, siege) <= 0) continue;
    open = Math.min(open ?? 100, openOf(line.ring, area));
  }
  return open;
}

/**
 * The fortified line a province's holder has there in a game begun on `begun` (`fortBuilt`), against the attacker's siege
 * guns (`siege`, cm) and, for a ring fortress, the attack's place (`ring`, atRing): none once its builder has lost it
 * (`breached`).
 */
export const fortOf = (r: { controller: string; breached?: boolean } | undefined, id: string, begun: string | undefined, siege?: number, ring?: RingAt) =>
  r && !r.breached && begun ? fortBuilt(id, r.controller, begun, siege, ring) : 0;

/**
 * Marks the provinces whose lines' builder lost them in a turn, in battle or by a peace: those lines are gone for the game.
 * A ring fortress (FortLine.ring) is lost only with the last of the province its builder held – its ring – not with the
 * majority of the province (outcome.ts settleMajority). Mutates `next`.
 */
export function breachLines(
  before: { regions: Record<string, { controller: string; contested?: string }> },
  next: { date?: string; regions: Record<string, { controller: string; contested?: string; breached?: boolean }> } & Partial<Pick<GameState, "scenarioId" | "variant">>,
): void {
  const begun = begunOn(next);
  for (const [id, r] of Object.entries(next.regions)) {
    const b = before.regions[id];
    const was = b?.controller;
    if (r.breached || !b || !was) continue;
    // Only a line that stood when the game began: Maubeuge's forts of 1914 are no line of 1940.
    const stood = (line: FortLine) => begun === undefined || builtBy(line, begun) > 0;
    const lost = (line: FortLine) =>
      line.ring === undefined ? line.by === was && was !== r.controller : (b.controller === line.by || b.contested === line.by) && r.controller !== line.by && r.contested !== line.by;
    if (linesAt(id).some((line) => stood(line) && lost(line))) r.breached = true;
  }
}

/**
 * How far the lines its holder built at a province stand in a game begun on `begun`, 0–1, against siege guns of `siege` cm
 * – a ring fortress only once the attack stands at its ring (`ring`, atRing): the most of them; 0 for anyone else.
 */
export function fortBuilt(id: string, holder: string, begun: string, siege?: number, ring?: RingAt): number {
  let best = 0;
  for (const line of linesAt(id)) if (line.by === holder && atRing(line, ring)) best = Math.max(best, builtBy(line, begun) * siegeHold(line.proof, siege));
  return best;
}
