# Map data

Four province maps, one per historical base year, built by
[`scripts/build-maps.mjs`](../../scripts/build-maps.mjs) (`npm run maps`)
from two pinned sources:

| Source | Used for | License |
|--------|----------|---------|
| [Natural Earth](https://www.naturalearthdata.com/) 10m admin-1, geography regions, populated places, railroads and ports, 50m admin-0, via [nvkelso/natural-earth-vector](https://github.com/nvkelso/natural-earth-vector) at `ca96624a56bd078437bca8184e78163e5039ad19` | Province shapes and names (with Russian and Ukrainian names), terrain, fertility, largest city, population, railways, ports | Public domain |
| [aourednik/historical-basemaps](https://github.com/aourednik/historical-basemaps) at `da7a4b735ecef70aebdc9c73e409d8a2500d50f3` (Ourednik, A. 2021, *Historical Basemaps*) | Borders of 1914, 1938, 1994 and 2010 | GPL-3.0 |

| File | Historical borders | Used by |
|------|--------------------|---------|
| `world_1914.json` | `world_1914.geojson` | 1914 — The Shot at Sarajevo |
| `world_1938.json` | `world_1938.geojson` | 1939 — The Invasion of Poland |
| `world_1994.json` | `world_1994.geojson` | 1991 — The August Coup |
| `world_2010.json` | `world_2010.geojson` | 2022 — The Invasion of Ukraine |

**How a map is made.**

1. Natural Earth's first-level divisions become provinces. Where a country's
   divisions are tiny they are merged by region (England's regions instead of
   232 councils) or into one province; microstates are one province;
   Antarctica is left out.
2. Each province gets a terrain and a fertility from points sampled on a grid
   inside it ([`scripts/land.mjs`](../../scripts/land.mjs)): Natural Earth's
   geography regions, a few of them reclassified; hand-drawn climate zones for
   the dry lands Natural Earth leaves unnamed (Arabia, Iran, the Horn of
   Africa, Patagonia) and the savannas; the latitude elsewhere; and great
   rivers watering the dry land along them. A short table sets the few
   provinces the samples still misread. Each also gets an area, a coast flag
   and its largest city.
3. The historical borders are cleaned (unnamed islets merged into their
   neighbours, same-name pieces dissolved, overlapping duplicates removed) and
   every province is cut along them. A side that holds at least 15% and
   1,500 km² of a province becomes its own province, named after the side it
   lies on ("Minsk (west)"); smaller slivers go to the main part.
4. Each province gets its population on the scenario's start date
   (`pop`, thousands), its people's natural growth in the era (`gr`, % a
   year: the country's pace from the start to the next date in the table, or
   the last thirty years' pace slowed a quarter after 2022), its centre
   (`at`, [lon, lat]) and its kilometres of main railway then (`rail`). The
   country totals for today's borders are written by hand in
   [`scripts/population.mjs`](../../scripts/population.mjs) (Natural Earth's
   2019 estimate scaled by regional growth for the rest); within a country the
   cities' people go to the provinces they stand in and the rest follows
   settlement (every town counts by the square root of its size), or today's
   census shares for China, India, Russia and Nigeria. Railways are Natural
   Earth's network dated by the boxes in
   [`scripts/transport.mjs`](../../scripts/transport.mjs). Both are
   estimates for a game, not data for research.
5. The result is simplified and written as TopoJSON. Each province records
   the historical polygon it lies in (`hist`, `owner`); the scenarios turn
   those into owners for their own date, in code (`src/engine/scenarios/`).

**The finer maps, which the game plays.** `world_<year>_fine.json` (`npm
run maps -- --fine <year>`, after the standard map of that year) is the
era's map with about 6,300 provinces instead of 2,700: the divisions step 1
merges by region are kept where they average 2,500 km² or more, and the
large ones are split by land and people into parts seeded at their towns
([`scripts/split.mjs`](../../scripts/split.mjs)), named after their largest
Natural Earth place, else their largest town in `towns.json` (GeoNames, CC
BY 4.0), else the Natural Earth landform they lie in. A historical side
holding enough of a whole division for a province of its own keeps one
though no single part holds enough of it, and the output of a region whose
mines the table places (`RESOURCE_POINTS` in `scripts/resources.mjs`) goes
to the provinces holding them. Each province records the province of
`world_<year>.json` it lies in (`was`, where the id differs), so every
standard id stays resolvable for saves and scenario data
(docs/map-plan.md, "Finer provinces"). The standard files stay: the finer
ones are built from them.

**Shared layers.** `water.json` holds Natural Earth rivers (scale rank up to
7) and lakes (up to 5); `transport.json` the railways of scale rank up to 8
(`r`, and `s`, the year a line opened where after 1914) and about 1,100 ports
(`n` English, `ru` and `uk` Russian and Ukrainian: the name of the place of that name in Natural Earth's list or in
`towns.json`, else spelled out in Cyrillic, [`scripts/ports.mjs`](../../scripts/ports.mjs));
`cities.json` about 3,900 places (scale rank up to 6, every national and
provincial capital — `adm1` — and a few flashpoints) with names in three
languages and their populations in 1950, 1990 and 2020, in thousands. All are
public domain.

**The detail layer for close zoom.** `detail/` ([`scripts/detail.mjs`](../../scripts/detail.mjs),
built with the maps or alone by `npm run maps -- --detail`) puts back the
Natural Earth points the map files' simplification took out: each step of a
finer map's arcs (two points in a row) that lies on a source line (admin-1,
the era's historical borders, the disputed areas; for `water.json` its rivers
and lakes) gets that line's points between its ends, simplified to half a
pixel at zoom 8 (`m` tiles) and at zoom 64 (`d` tiles). It is drawing only:
ids, neighbours, centres and areas stay the map files', an arc is refined once
for both provinces along it, and eras quantized alike share one set
(`index.json` names each file's set and gives each set a version, a hash of
its tiles). A rebuild with unchanged sources writes the same bytes.
Generated, never hand-edited, and under the same licenses as the files it
refines.

**Relief and sea.** [`scripts/build-relief.mjs`](../../scripts/build-relief.mjs)
(`npm run relief`) makes the map's relief and sea from Natural Earth, public
domain: the 1:50m shaded relief raster (`GRAY_50M_SR`, from naciscdn.org), and
the 10m bathymetry at 200, 2,000 and 4,000 metres and marine areas from
nvkelso/natural-earth-vector at the commit above. The downloads stay in
`scripts/.cache` (not in git); only the results are kept here.

| File | What it holds |
|------|---------------|
| `relief.webp` | The relief, 3000 px wide, in the map projection's own units (Natural Earth 1 at scale 1): its light and shade, softened over neighbouring pixels, over a tint of the land – browner on rough ground, sandier on the provinces of desert terrain – as one picture with its strength in the alpha, only on the land the maps draw (Greenland's ice at 45%) |
| `relief-phone.webp` | The same, 1500 px wide, for phones |
| `sea.json` | Where the relief lies; the sea deeper than 200, 2,000 and 4,000 metres as one path each; 272 sea names in Russian, Ukrainian and English with the zoom each shows from |

`towns.json` adds about 25,000 towns of 15,000 people and more from
[GeoNames](https://www.geonames.org/) (`cities15000`, licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) that `cities.json`
does not hold: `[name, x, y, population today in thousands, seat, ru?, uk?]`.
Russian and Ukrainian names come from GeoNames' language-tagged alternate
names for every country, then Wikidata's labels (CC0) of the same place, then
a pick among its other Cyrillic names; every town has both: one no source
names is spelled out in Cyrillic by the language of its country (Pinyin by
Palladius, Hepburn by Polivanov, Spanish, Portuguese, French, German … by
their spelling rules, [`scripts/translit.mjs`](../../scripts/translit.mjs)). A
Latin spelling GeoNames tags as Russian is no name
([`scripts/towns.mjs`](../../scripts/towns.mjs)). `npm run maps -- --towns` and
`-- --transport` make towns.json and transport.json (railways and ports) alone.

`province-cities.json` holds the Russian and Ukrainian names of the cities the
province panel shows for a province (Natural Earth's largest place in it) that
neither `cities.json` nor `towns.json` has: Moengo, a place of 8,000, or Douma,
which GeoNames spells another way. Its records are town-shaped, `[name, x, y,
0, 0, ru, uk]`, but x and y are the province's centre, so the panel finds a
city that stands far from the middle of a large province. The names are
Natural Earth's own (public domain), else spelled out as above
([`scripts/province-cities.mjs`](../../scripts/province-cities.mjs));
`npm run maps -- --names` makes it, from the map files already built.

**Resources** (`res` on a province: `[type, [[year, output], …]]`, output 0–10
against the leading region of its day) come from
[`scripts/resources.mjs`](../../scripts/resources.mjs), a hand-written table
of about 230 fields and mines matched to provinces by country and name;
**rivers** (`rv`) are the major rivers whose line passes through the province.

**License.** These files are derived from the historical-basemaps data and are
distributed under the GNU General Public License v3.0 — full text in
[`LICENSE`](LICENSE) in this folder. The Natural Earth part is public domain.
The rest of the repository (the game's code) is under the GNU AGPL-3.0 (MIT up
to version 1.0.5); the
game reads these files as data at run time.
