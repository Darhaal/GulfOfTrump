# Hand-drawn cuts

Areas the province maps lack, drawn by hand for the map rebuild (1.0.9): one GeoJSON FeatureCollection per cut, WGS84
`[lon, lat]`, each polygon of at most 36 vertices and within about 5 km. The sea side is rough: the rebuild cuts each
polygon by its parent provinces and the coast. `node scripts/cuts/build.mjs` writes the files from the vertex lists in
it (each vertex's comment names what places it) and checks every cut against the maps.

Properties: `id` (the future stable province id), `parent` (the provinces of today's maps it is cut from, set by hand: the rebuild cuts only from them),
`name` (`en`, `ru`, `uk`), `from` and `to` (the dates it existed), `sources` (an HTML link for each part of the border)
and `note` (how precise it is, and what was estimated).

| File | Features | From – to | Land area: cut / sources |
| --- | --- | --- | --- |
| `pl-danzig.geojson` | `pl-danzig` | 1920-11-15 – 1939-09-01 | 1,957 km² on world_1938.json (1,892 km² as built) / 1,892.9 km² |
| `trieste.geojson` | `it-trieste-zone-a`, `si-trieste-zone-b` | 1947-09-15 – 1954-10-26 | about 204 and 526 km² along a hand coast / 222.5 and 515.5 km² |

The rebuild (scripts/build-maps.mjs, `HAND_CUTS`) keeps Zone B's Buje district, the part in `hr-istria`, apart as
`hr-trieste-zone-b`, since the map of 1950 also plays 1991, when the Dragonja is the border of Slovenia and Croatia.
Zone A also takes `it-friuli-venezia-giulia`, Trieste's province on the standard maps.
| `mx-veracruz-port.geojson` | `mx-veracruz-port` | 1914-04-21 – 1914-11-23 | 140 km² on world_1914.json / no figure found |

No OpenStreetMap, no PDFs and no downloaded files: the coordinates are those of Wikipedia's articles on the places the
treaties and accounts name.
