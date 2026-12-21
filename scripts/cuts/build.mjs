// Hand-drawn cuts for the map rebuild: writes scripts/cuts/<file>.geojson from the vertex lists below, each vertex
// placed by the source its comment names, and checks each cut against the maps – the provinces it overlaps (its
// parents) and its land area there, against the area the sources give. The parents are set by hand (`parent`): the
// rebuild cuts only from them, and a province outside the list that the cut overlaps by more than 5 km² is warned of
// (on today's coarse coasts and rivers some overlap is noise). Usage: node scripts/cuts/build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const ROOT = path.resolve(import.meta.dirname, "..", "..");
const require = createRequire(ROOT + "/package.json");
const { feature } = require("topojson-client");
// polygon-clipping comes with mapshaper (a dev dependency, through @turf/intersect); the check needs it, the cuts do not.
const pc = require("polygon-clipping");

const W = (title, lang = "en") => `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_")).replace(/%2C/g, ",").replace(/%28/g, "(").replace(/%29/g, ")")}`;
const VERSAILLES_III = "https://avalon.law.yale.edu/imt/partiii.asp";
const VERSAILLES_II = "https://avalon.law.yale.edu/imt/partii.asp";
const PARIS_1947 = "https://it.wikisource.org/wiki/Trattato_di_pace_fra_l%27Italia_e_le_Potenze_Alleate_ed_Associate_-_Parigi,_10_febbraio_1947";
const USNI = "https://www.usni.org/magazines/naval-history-magazine/2009/october/performed-all-their-duties-well";

// [lat, lon] in order round each cut; a "sea" vertex lies off the coast, where the parent's coast cuts it.
const CUTS = [
  {
    file: "pl-danzig",
    maps: ["1938", "1938_fine"],
    knownArea: 1893,
    features: [
      {
        id: "pl-danzig",
        // The whole Free City lies in today's Pomeranian Voivodeship; the overlap with Warmian-Masurian is the coarse Nogat.
        parent: ["pl-pomeranian-voivodeship"],
        name: { en: "Free City of Danzig", ru: "Вольный город Данциг", uk: "Вільне місто Данциг" },
        from: "1920-11-15",
        to: "1939-09-01",
        note:
          "The land border follows the villages Article 100 of the Treaty of Versailles names on either side of it, placed by their Wikipedia coordinates; the line between two such villages is straight, so it may lie up to about 2 km off. The Lonkener See, the Pollenziner See and the point 6 km north-north-west of Schöneck are placed by the distances the treaty gives or between the villages round them (up to about 3 km). The border on the Vistula Spit is the one after 24 December 1920, when Pröbbernau went back to East Prussia: halfway between Bodenwinkel (Kąty Rybackie, Danzig) and Pröbbernau (Przebrno, German), up to about 3.5 km off. The Nogat and the Vistula are drawn through a few points of their course (up to about 2 km). The sea side is rough. Land area 1,892.9 km² (de.wikipedia); this cut clipped to world_1938.json is 1,957 km², to world_1938_fine.json 1,928 km².",
        sources: [
          { part: "The whole border, west and south (Article 100)", url: VERSAILLES_III },
          { part: "The east: Elbing channel light at 54°19.5' N 19°26' E, the Nogat mouth and the Nogat (Article 28)", url: VERSAILLES_II },
          { part: "The Vistula Spit after 24 December 1920 (Pröbbernau back to East Prussia); land area 1,892.9 km²", url: W("Freie Stadt Danzig", "de") },
          { part: "Sea border at Kolibki: the stream 1 km south of Koliebken church (Kolibki)", url: W("Kolibki", "pl") },
          { part: "North-west: Schäferei (Owczarnia) and Mattern (Matarnia) Polish, Kokoschken (Kokoszki) Danzig", url: W("Matarnia", "pl") },
          { part: "North-west: Kokoszki", url: W("Kokoszki (Gdańsk)", "pl") },
          { part: "West: Sulmin Polish", url: W("Sulmin", "pl") },
          { part: "West: Łapino Kartuskie (Polish) beside Łapino (Danzig)", url: W("Łapino Kartuskie", "en") },
          { part: "West: Łapino", url: W("Łapino", "pl") },
          { part: "West: Czapielken (Czapielsk) Danzig", url: W("Czapielsk", "pl") },
          { part: "West: Marschau (Marszewo) Danzig", url: W("Marszewo (województwo pomorskie)", "pl") },
          { part: "West: Kamehlen (Kamela) Polish", url: W("Kamela", "pl") },
          { part: "West: Neuendorf (Nowa Wieś Przywidzka) Danzig", url: W("Nowa Wieś Przywidzka", "pl") },
          { part: "South-west: the Pollenziner See at Pollenzin (Połęczyno)", url: W("Połęczyno", "pl") },
          { part: "South-west: Bärenhütte (Borowina) Danzig, Schatarpi (Szatarpy) Polish", url: W("Borowina, Pomeranian Voivodeship", "en") },
          { part: "South-west: Szatarpy", url: W("Szatarpy", "pl") },
          { part: "South: Schöneck (Skarszewy), whence the salient 8.5 km north-east and the re-entrant 6 km north-north-west", url: W("Skarszewy", "en") },
          { part: "South: Rambeltsch (Rębielcz) Danzig", url: W("Rębielcz", "en") },
          { part: "South: Mühlbanz (Miłobądz) Polish", url: W("Miłobądz (powiat tczewski)", "pl") },
          { part: "South: Güttland (Koźliny) Danzig", url: W("Koźliny (województwo pomorskie)", "pl") },
          { part: "South: the Vistula 6.5 km north of the Dirschau (Tczew) bridge", url: W("Tczew", "en") },
          { part: "East: the Nogat past Marienburg (Malbork, German)", url: W("Malbork", "en") },
          { part: "Spit: Bodenwinkel (Kąty Rybackie) Danzig", url: W("Kąty Rybackie", "pl") },
          { part: "Spit: Pröbbernau (Przebrno) German after 1920", url: W("Przebrno", "pl") },
        ],
        ring: [
          [54.4655, 18.5660], // coast at the stream south of Kolibki
          [54.5, 18.62, "sea"],
          [54.46, 18.95, "sea"],
          [54.41, 19.29, "sea"],
          [54.356, 19.293], // spit, sea side: between Kąty Rybackie (Danzig) and Przebrno (German)
          [54.333, 19.293], // spit, lagoon side
          [54.3, 19.36], // in the Vistula Lagoon towards the Nogat mouth
          [54.27, 19.38], // the easternmost Nogat mouth, 209° from the Elbing channel light
          [54.23, 19.305],
          [54.17, 19.2],
          [54.11, 19.11],
          [54.04, 19.025], // the Nogat at Malbork
          [53.98, 18.97],
          [53.917, 18.917], // the Nogat leaves the Vistula (Biała Góra)
          [53.98, 18.86],
          [54.03, 18.83],
          [54.092, 18.812], // the Vistula at the Tczew bridge
          [54.148, 18.835], // 6.5 km north of the bridge
          [54.142, 18.775],
          [54.146, 18.695], // between Miłobądz (Polish) and Rębielcz (Danzig)
          [54.121, 18.539], // the salient 8.5 km north-east of Skarszewy
          [54.117, 18.406], // the re-entrant 6 km north-north-west of Skarszewy
          [54.149, 18.3], // between Szatarpy (Polish) and Borowina (Danzig)
          [54.17, 18.25], // Lonkener See (estimate)
          [54.19, 18.215], // the south end of the Pollenziner See
          [54.208, 18.22], // its north end
          [54.232, 18.252], // between Kamela (Polish) and Nowa Wieś Przywidzka (Danzig)
          [54.262, 18.355], // north-west of Marszewo
          [54.276, 18.405], // north-west of Czapielsk
          [54.287, 18.436], // between Łapino Kartuskie (Polish) and Łapino (Danzig)
          [54.312, 18.48], // south-east of Sulmin
          [54.35, 18.483], // west of Kokoszki
          [54.372, 18.497], // south-east of Matarnia
          [54.394, 18.536], // south-east of Owczarnia
          [54.4604, 18.548], // 1 km south of Kolibki church, where the railway crosses the stream
        ],
      },
    ],
  },
  {
    file: "trieste",
    maps: MAPS_ALL(),
    features: [
      {
        id: "it-trieste-zone-a",
        // it-friuli-venezia-giulia is touched only by the coarse coast of the standard maps.
        // The standard maps have no it-trieste: the city lies in it-friuli-venezia-giulia there.
        parent: ["it-trieste", "it-friuli-venezia-giulia", "si-obalno-kraska"],
        knownArea: 222.5,
        name: { en: "Free Territory of Trieste – Zone A", ru: "Свободная территория Триест – зона A", uk: "Вільна територія Трієст – зона A" },
        from: "1947-09-15",
        to: "1954-10-26",
        note:
          "The border with Italy and Yugoslavia follows Articles 4 and 22 of the Treaty of Peace with Italy, placed by the villages they name and by today's Italian–Slovenian border, which keeps the 1947 line here (up to about 2 km off; the hills the treaty names by height are placed between the villages round them). The line between Zone A and Zone B (the Morgan Line) has no text of its own: it is drawn about 1 km south of today's border from Debeli Rtič to Socerb, so that the villages the London Memorandum moved from Zone A to Yugoslavia in 1954 (Plavje, Škofije, Elerji, Hrvatini, Kolomban, Cerej, Premančan, Barizoni, Socerb) fall in Zone A and the area comes near the 222.5 km² sources give; up to about 2 km off. The sea side is rough. Closed along a coast of a dozen points the cut holds about 204 km² of land. Today's maps are too coarse here to check it on (it-trieste is a shape of four corners whose border with Slovenia is one straight line), so the cut overlaps si-obalno-kraska by much more than the 1954 strip.",
        sources: [
          { part: "Border with Italy, from the Gulf of Panzano to the tripoint north-east of San Giovanni di Duino (Article 4)", url: PARIS_1947 },
          { part: "Border with Yugoslavia, from the tripoint to Socerb (Article 22, i–ii)", url: PARIS_1947 },
          { part: "Area 222.5 km²; the villages moved to Yugoslavia in 1954, which fix the Morgan Line", url: W("Free Territory of Trieste") },
          { part: "San Giovanni di Duino and Duino, the north end", url: W("San Giovanni di Duino", "it") },
          { part: "Monrupino, inside, on the line past Zolla", url: W("Monrupino", "it") },
          { part: "Sežana: the line crosses road 58 3.3 km south-west of it", url: W("Sežana") },
          { part: "Basovizza, inside", url: W("Basovizza", "it") },
          { part: "Socerb, the east end of Zone A", url: W("Socerb") },
          { part: "Plavje, south edge", url: W("Plavje") },
          { part: "Hrvatini (Crevatini), south edge", url: W("Crevatini", "it") },
          { part: "Debeli Rtič, the west end of today's border", url: W("Debeli Rtič") },
        ],
        ring: [
          [45.786, 13.585], // the coast about 2 km north-west of Duino (Article 4)
          [45.756, 13.57, "sea"], // the point in the Gulf of Panzano
          [45.68, 13.62, "sea"],
          [45.6, 13.66, "sea"],
          [45.577, 13.7, "sea"],
          [45.572, 13.722], // the coast south of Debeli Rtič
          [45.568, 13.76], // south of Hrvatini
          [45.564, 13.8], // south of Plavje
          [45.572, 13.84],
          [45.58, 13.862], // between Socerb (Zone A) and Osp (Zone B)
          [45.6, 13.866], // today's border north from Socerb
          [45.63, 13.872],
          [45.645, 13.878], // east of Basovizza
          [45.665, 13.865],
          [45.683, 13.845], // road 58, 3.3 km south-west of Sežana
          [45.703, 13.84],
          [45.725, 13.805], // east of Monrupino
          [45.75, 13.73], // Monte Lanaro
          [45.775, 13.67],
          [45.802, 13.607], // the tripoint 2 km north-east of San Giovanni di Duino
          [45.792, 13.596],
        ],
      },
      {
        id: "si-trieste-zone-b",
        parent: ["si-obalno-kraska", "hr-istria"],
        knownArea: 515.5,
        name: { en: "Free Territory of Trieste – Zone B", ru: "Свободная территория Триест – зона B", uk: "Вільна територія Трієст – зона B" },
        from: "1947-09-15",
        to: "1954-10-26",
        note:
          "The border with Yugoslavia follows Article 22 of the Treaty of Peace with Italy, placed by the villages it names (up to about 2 km off; Cernova, Bucciai, Truscolo, Monte Braico and Sterna Filaria are placed between Tersecco and Piemonte, which have coordinates). The Quieto (Mirna) is drawn through a few points of its course. The line with Zone A is the Morgan Line as drawn for Zone A, and north of Socerb today's border up to Monte Cocusso, so that Grozzana, which the treaty leaves inside the Territory and the 1954 list does not move, falls in Zone B. The sea side is rough. Closed along a coast of a dozen points the cut holds about 526 km² of land, against 515.5.",
        sources: [
          { part: "Border with Yugoslavia from Monte Cocusso to the Quieto, and the Quieto to the sea (Article 22, ii–iv)", url: PARIS_1947 },
          { part: "Area 515.5 km²; the extreme points (Porto Quieto 45°18', Punta Salvore 13°29', Grozzana 13°55')", url: W("Free Territory of Trieste") },
          { part: "The districts of Capodistria and Buie, split by the Dragonja", url: W("Territorio Libero di Trieste", "it") },
          { part: "Risano (Rižana): the line 350 m west of it", url: W("Risano (Capodistria)", "it") },
          { part: "Kastelec, Yugoslav", url: W("Kastelec") },
          { part: "Tersecco (Trsek), Yugoslav", url: W("Tersecco", "it") },
          { part: "Piemonte d'Istria (Završje): the line 0.4 km west of it", url: W("Piemonte d'Istria", "it") },
          { part: "Cittanova (Novigrad), the south-west corner", url: W("Cittanova (Croazia)", "it") },
          { part: "Savudrija, the west coast", url: W("Savudrija") },
        ],
        ring: [
          [45.572, 13.722], // the coast south of Debeli Rtič (Morgan Line)
          [45.568, 13.76],
          [45.564, 13.8],
          [45.572, 13.84],
          [45.58, 13.862],
          [45.6, 13.866],
          [45.63, 13.872],
          [45.627, 13.893], // Monte Cocusso
          [45.615, 13.925], // Grozzana left to the west
          [45.598, 13.925], // Monte Goli
          [45.589, 13.893], // the road Trieste–Kozina and the railway
          [45.583, 13.866], // west of Kastelec
          [45.566, 13.857], // 100 m south-east of Osp
          [45.543, 13.845], // the Rižana 350 m west of Risano
          [45.515, 13.83],
          [45.481, 13.822], // west of Tersecco
          [45.455, 13.812], // the Dragonja
          [45.445, 13.81], // east of Cernova
          [45.4, 13.785], // west of Sterna Filaria
          [45.373, 13.768], // 0.4 km west of Piemonte
          [45.366, 13.744], // the Quieto 1.6 km south-west of Castagna
          [45.362, 13.7],
          [45.345, 13.66],
          [45.33, 13.63],
          [45.318, 13.6], // the mouth of the Quieto
          [45.3, 13.5, "sea"],
          [45.45, 13.44, "sea"],
          [45.53, 13.47, "sea"],
          [45.565, 13.6, "sea"],
          [45.578, 13.69, "sea"],
        ],
      },
    ],
  },
  {
    file: "mx-veracruz-port",
    maps: ["1914", "1914_fine"],
    features: [
      {
        id: "mx-veracruz-port",
        parent: ["mx-veracruz"],
        name: { en: "Veracruz (US-held)", ru: "Веракрус (под властью США)", uk: "Веракрус (під владою США)" },
        from: "1914-04-21",
        to: "1914-11-23",
        note:
          "No source in HTML gives the American outpost line; this is an estimate from what the sources do say. The city and port, with San Juan de Ulúa, were held from 21 April; Mexican troops withdrew to Tejería, 10 km inland (en.wikipedia), so the line runs about 5 km inland; on 2 May Major Russell held the El Tejar pumping station, which the aviators reached by the coast to Boca del Río and up the river (USNI), so the cut reaches south along the Jamapa to El Tejar and Boca del Río; on 6 May a Mexican company was reported at Punta Gorda, a mile north of the city (USNI), so the line stops short of it. Up to about 5 km off inland; the sea side is rough. The Mexican Navy's histories of the occupation (semar.gob.mx) are PDFs and were not read.",
        sources: [
          { part: "The dates, 21 April – 23 November 1914", url: W("Ocupación estadounidense de Veracruz de 1914", "es") },
          { part: "West: the Mexican army withdrew to Tejería, 10 km inland", url: W("United States occupation of Veracruz") },
          { part: "South-west and south: El Tejar pumping station held, reached by Boca del Río and the river; north: Mexicans at Punta Gorda, a mile north", url: USNI },
          { part: "El Tejar", url: W("El Tejar (Veracruz)", "es") },
          { part: "Boca del Río and the mouth of the Jamapa", url: W("Boca del Río (Veracruz)", "es") },
          { part: "San Juan de Ulúa (sea side)", url: W("San Juan de Ulúa", "es") },
        ],
        ring: [
          [19.214, -96.152], // the coast north of the 1914 city, short of Punta Gorda
          [19.205, -96.185],
          [19.17, -96.2], // about 5 km inland, halfway to Tejería
          [19.12, -96.198],
          [19.082, -96.176], // west of El Tejar
          [19.068, -96.16], // south of El Tejar
          [19.084, -96.13], // along the Jamapa
          [19.097, -96.106], // Boca del Río, the mouth of the Jamapa
          [19.1, -96.07, "sea"],
          [19.17, -96.075, "sea"],
          [19.23, -96.12, "sea"],
        ],
      },
    ],
  },
];

function MAPS_ALL() {
  return ["1914", "1914_fine", "1938", "1938_fine", "1994", "1994_fine", "2010", "2010_fine"];
}

function ringArea(ring) {
  // Shoelace on (lon·cos(lat0), lat) in degrees, then to km².
  const lat0 = ring.reduce((a, p) => a + p[1], 0) / ring.length;
  const c = Math.cos((lat0 * Math.PI) / 180);
  let s = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) s += ring[j][0] * c * ring[i][1] - ring[i][0] * c * ring[j][1];
  return (s / 2) * 111.32 * 110.57;
}
const polyArea = (multi) => multi.reduce((sum, rings) => sum + Math.abs(ringArea(rings[0])) - rings.slice(1).reduce((h, r) => h + Math.abs(ringArea(r)), 0), 0);

const toRing = (pts) => {
  const ring = pts.map(([lat, lon]) => [lon, lat]);
  ring.push(ring[0]);
  // RFC 7946: the outer ring runs counter-clockwise.
  if (ringArea(ring) < 0) ring.reverse();
  return ring;
};

const mapCache = {};
const provinces = (map) =>
  (mapCache[map] ??= (() => {
    const t = JSON.parse(readFileSync(`${ROOT}/public/maps/world_${map}.json`, "utf8"));
    return feature(t, t.objects.regions).features.filter((f) => f.geometry);
  })());
const coords = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates);

for (const cut of CUTS) {
  const out = { type: "FeatureCollection", features: [] };
  for (const f of cut.features) {
    const ring = toRing(f.ring);
    const warnings = [];
    const report = [];
    for (const map of cut.maps) {
      let land = 0;
      const ids = [];
      for (const p of provinces(map)) {
        const [w, s, e, n] = [Math.min(...ring.map((q) => q[0])), Math.min(...ring.map((q) => q[1])), Math.max(...ring.map((q) => q[0])), Math.max(...ring.map((q) => q[1]))];
        const pc0 = coords(p.geometry);
        const flat = pc0.flat(2);
        if (Math.max(...flat.map((q) => q[0])) < w || Math.min(...flat.map((q) => q[0])) > e || Math.max(...flat.map((q) => q[1])) < s || Math.min(...flat.map((q) => q[1])) > n) continue;
        const inter = pc.intersection([[ring]], pc0);
        const a = polyArea(inter);
        if (a >= 1) {
          ids.push(`${p.properties.id} ${Math.round(a)}`);
          if (!f.parent.includes(p.properties.id) && a > 5) warnings.push(`${map}: ${p.properties.id} ${Math.round(a)} km² is not a parent`);
          land += a;
        }
      }
      report.push(`${map}: land ${Math.round(land)} km² in ${ids.join(", ")}`);
    }
    out.features.push({
      type: "Feature",
      properties: { id: f.id, parent: f.parent, name: f.name, from: f.from, to: f.to, sources: f.sources, note: f.note },
      geometry: { type: "Polygon", coordinates: [ring.map(([x, y]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4])] },
    });
    console.log(`${f.id}: ${f.ring.length} vertices, polygon ${Math.round(Math.abs(ringArea(ring)))} km², known ${f.knownArea ?? cut.knownArea ?? "?"} km²`);
    for (const line of report) console.log("   ", line);
    for (const line of warnings) console.warn("    warning:", line);
  }
  writeFileSync(`${ROOT}/scripts/cuts/${cut.file}.geojson`, JSON.stringify(out, null, 1) + "\n");
}
