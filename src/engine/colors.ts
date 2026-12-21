import { FLAG_APART, FLAG_ATLAS } from "./flagColors";
import { flagOf } from "./flags";
import type { ScenarioId } from "./types";

/**
 * Country colours as atlases and strategy games taught everyone to read
 * them: Britain rose-red, France blue, Germany grey, Russia green, the Soviet
 * Union crimson, China red, Japan cream, the Habsburgs yellow, the
 * Netherlands orange. Muted enough to sit together and stay readable under a
 * dark label. The scenarios seed their countries from this table; a save is
 * brought up to date with it when opened.
 */
export const COUNTRY_COLORS: Record<string, string> = {
  // Great powers
  uk: "#d0666b",
  france: "#4a72b8",
  germany: "#6f7277",
  russia: "#4f7d4c",
  ussr: "#a3292c",
  "austria-hungary": "#d9b65c",
  italy: "#5a9d55",
  ottoman: "#4f9a8c",
  turkey: "#4f9a8c",
  usa: "#6680c2",
  japan: "#e6d6a6",
  china: "#cf3d2e",
  // Europe
  spain: "#d9ab45",
  portugal: "#3f8a64",
  netherlands: "#e38b3f",
  belgium: "#e0c855",
  luxembourg: "#7fa3d0",
  switzerland: "#c44e4e",
  austria: "#dcd6c4",
  hungary: "#9fb06a",
  czechoslovakia: "#6d9bd0",
  czechia: "#6d9bd0",
  slovakia: "#8aa6d6",
  poland: "#d27b93",
  denmark: "#c75b6c",
  norway: "#b25a4e",
  sweden: "#5a97c9",
  finland: "#e3dfd0",
  iceland: "#86abd8",
  ireland: "#62a45e",
  romania: "#d8bd46",
  bulgaria: "#6c9a50",
  serbia: "#ad5b52",
  montenegro: "#9e7b6b",
  yugoslavia: "#8873b3",
  croatia: "#7f8fc9",
  slovenia: "#6aa0a0",
  "bosnia-and-herzegovina": "#c9a46a",
  macedonia: "#d98c5f",
  "north-macedonia": "#d98c5f",
  kosovo: "#8aa0c4",
  albania: "#a4453f",
  greece: "#79a9d4",
  cyprus: "#d8a76b",
  malta: "#c97e86",
  estonia: "#4d7fb8",
  latvia: "#8f4652",
  lithuania: "#c2c34f",
  // The former Soviet Union
  byelarus: "#7fa86f",
  belarus: "#7fa86f",
  ukraine: "#e0b93c",
  moldova: "#d4a65c",
  georgia: "#c96f6f",
  armenia: "#d9895c",
  azerbaijan: "#4f9bb0",
  kazakhstan: "#6fb1c4",
  uzbekistan: "#5f8fd0",
  turkmenistan: "#7fae7a",
  kyrgyzstan: "#c45a5a",
  tajikistan: "#d8a76b",
  // Asia
  mongolia: "#9a78b8",
  tibet: "#d8c9a8",
  manchukuo: "#c9a35a",
  taiwan: "#5a86c6",
  "north-korea": "#a05a6a",
  "south-korea": "#7f9fc9",
  persia: "#7fae86",
  iran: "#7fae86",
  afghanistan: "#b0a070",
  india: "#e0a458",
  pakistan: "#3f7f4f",
  bangladesh: "#5a9a6a",
  "sri-lanka": "#c98c6b",
  nepal: "#c46b6b",
  bhutan: "#e0a86a",
  siam: "#6a8fc9",
  thailand: "#6a8fc9",
  myanmar: "#c9b04a",
  vietnam: "#d0a43a",
  laos: "#8fae6a",
  cambodia: "#6a9ab0",
  malaysia: "#5f7fb5",
  indonesia: "#c4614f",
  philippines: "#6a8fd0",
  // Middle East and Africa
  iraq: "#9a8f5f",
  syria: "#b8866a",
  lebanon: "#6fae8a",
  israel: "#7fa8d4",
  jordan: "#c4a46a",
  nejd: "#6f9e5a",
  "saudi-arabia": "#6f9e5a",
  yemen: "#c48a7a",
  oman: "#b56a5a",
  "united-arab-emirates": "#8fa36a",
  kuwait: "#6a9a8a",
  qatar: "#8f4a5a",
  egypt: "#d6c27a",
  libya: "#5a9a5a",
  ethiopia: "#7aaa5a",
  liberia: "#d4795f",
  "south-africa": "#c48a5a",
  // The Americas and Oceania
  canada: "#c44f4f",
  mexico: "#3f8f6a",
  cuba: "#5a7fbf",
  brazil: "#4f9a5f",
  argentina: "#8fbfe0",
  chile: "#c4554f",
  peru: "#cf8a8a",
  colombia: "#e0c45c",
  venezuela: "#b85a5a",
  ecuador: "#e0b850",
  bolivia: "#d4a65c",
  paraguay: "#8aa0c4",
  uruguay: "#7fb0d8",
  australia: "#d88a5a",
  "new-zealand": "#4f8a8a",
};

/**
 * Muted tones for countries the table leaves out. The choice is a hash of the
 * tag, so a country keeps its colour across turns, saves and machines.
 */
const PALETTE = [
  "#b8a17a", "#9fb38a", "#c9a27e", "#8fa7b8", "#b48da3", "#a8b07a",
  "#c2b28f", "#8db3a8", "#b9967c", "#a39cbf", "#c7a96b", "#91a88c",
  "#b5838a", "#7fa3a0", "#c4b37a", "#9c8fb0", "#a9c08f", "#c39a8e",
  "#8aa0c4", "#b8b089", "#9fb9b2", "#c1918f", "#a0ad6f", "#b29f8c",
];

export function hashColor(tag: string): string {
  let h = 2166136261;
  for (let i = 0; i < tag.length; i += 1) {
    h ^= tag.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return PALETTE[(h >>> 0) % PALETTE.length];
}

/** The Republic of China's yellow: China's until the People's Republic, Taiwan's after it. */
const REPUBLIC_OF_CHINA = "#cc9c42";

/**
 * The colour people know a major country by, on every date it stands. Fixed, whatever its flag averages to; a
 * neighbour of nearly the same colour steps away from these (scripts/flag-colours/make-colours.ts, which also fails
 * when two of them touch without reading apart). Data, the same in both themes.
 */
export const ICONIC_COLORS: Record<string, string> = {
  // Blue: America's blue.
  usa: "#2f86e1",
  // Raspberry red: the Empire's red on the classroom map, cooler and lighter than the Soviet crimson.
  uk: "#c14460",
  // Blue: France's blue, deeper and more violet than America's.
  france: "#4374d6",
  // Dark warm grey: the army's field grey.
  germany: "#6e685f",
  "west-germany": "#6e685f",
  // Bottle green: Russia's, the Empire's and the Federation's, apart from the Soviet red; darker and bluer than Italy's.
  russia: "#277a55",
  // Crimson: the red banner, light enough to carry a label.
  ussr: "#ac3f3f",
  // Green: the tricolour's green.
  italy: "#437f3f",
  // Pale peach: the white field around the red sun, warmed.
  japan: "#e5b09a",
  // Sage: a pale grey green, the Empire's, kept by the Republic.
  ottoman: "#abbe98",
  turkey: "#abbe98",
  // Yellow: Spain's gold.
  spain: "#deba49",
  // Ochre orange: the House of Orange, darkened.
  netherlands: "#cb8a4a",
  // Dark saffron: the flag's saffron, deepened.
  india: "#cc6600",
  // Green: the flag's field.
  brazil: "#4c913f",
  // Lavender blue: the sky blue of la Albiceleste, toward violet.
  argentina: "#919dec",
  // Green: el Tri, lighter and yellower than Brazil's.
  mexico: "#689853",
  // Green: the green of green and gold, bluer than Brazil's.
  australia: "#398f61",
  // Brick red: the maple leaf's red, darkened.
  canada: "#9b5045",
  // Blue: the flag's sky.
  ukraine: "#3263c3",
  // Habsburg gold: the dynasty's black and gold.
  "austria-hungary": "#d6bf6a",
  // Red: the People's Republic's, softened to coral, lighter than Britain's and the Soviet red; before it, the Republic's
  // gold (ICONIC_ON).
  china: "#d87876",
  // Gold: the Republic of China's imperial yellow, toward ochre; kept on Taiwan.
  taiwan: REPUBLIC_OF_CHINA,
};

/** A major country's colour on a date when it was another state. */
const ICONIC_ON: Partial<Record<ScenarioId, Record<string, string>>> = {
  "1914": { china: REPUBLIC_OF_CHINA },
  "1933": { china: REPUBLIC_OF_CHINA },
  "1939": { china: REPUBLIC_OF_CHINA },
};

/** The fixed colour of a major country, on a date where it has one of its own then. */
export function iconicColour(tag: string, scenario?: ScenarioId): string | undefined {
  return (scenario ? ICONIC_ON[scenario]?.[tag] : undefined) ?? ICONIC_COLORS[tag];
}

/**
 * A colour chosen for a country that is not one of the majors, that reads as the country better than its flag's
 * average. Not fixed: next to a neighbour of nearly the same colour it steps away like a flag's (FLAG_APART). The
 * rest of the world takes its flag's colour. Data, the same in both themes.
 */
export const MAP_COLORS: Record<string, string> = {
  afghanistan: "#40a0a7",
  albania: "#a84e7b",
  angola: "#368a46",
  armenia: "#ad69b1",
  austria: "#b3b7c7",
  azerbaijan: "#549445",
  belarus: "#9cc3a6",
  belgium: "#bdab3c",
  bhutan: "#ac7a58",
  bolivia: "#cca66c",
  botswana: "#0c8470",
  bulgaria: "#559445",
  cambodia: "#7c5fb0",
  chile: "#9b656b",
  colombia: "#d6b353",
  congo: "#989fd1",
  "costa-rica": "#98802b",
  croatia: "#c66ea6",
  cuba: "#8f57a4",
  czechoslovakia: "#36a79c",
  denmark: "#99745d",
  ecuador: "#f59569",
  egypt: "#bdbe53",
  estonia: "#3287af",
  finland: "#b1b7c7",
  georgia: "#fe9595",
  greece: "#5db5e3",
  haiti: "#ae7171",
  honduras: "#809141",
  hungary: "#ed876f",
  iceland: "#647daf",
  indonesia: "#809e76",
  iran: "#527c6c",
  iraq: "#b27263",
  ireland: "#509f5a",
  jordan: "#985c74",
  kenya: "#936912",
  laos: "#b06688",
  latvia: "#6068bc",
  lebanon: "#82963c",
  libya: "#c8b45a",
  lithuania: "#bebe59",
  malaysia: "#d5a979",
  mongolia: "#777167",
  montenegro: "#657383",
  mozambique: "#935e7b",
  nicaragua: "#92b3bf",
  norway: "#8f6564",
  oman: "#9b656b",
  pakistan: "#5e7293",
  palestine: "#aa7d50",
  paraguay: "#4e76c5",
  persia: "#527c6c",
  peru: "#bbb4c3",
  poland: "#c35e6b",
  portugal: "#388354",
  romania: "#cab94c",
  serbia: "#a06e6e",
  slovakia: "#9ea1bc",
  "south-africa": "#c36ba0",
  sweden: "#4f88d4",
  switzerland: "#b85549",
  syria: "#6b6b9e",
  tibet: "#5a7e38",
  vietnam: "#c1bd51",
  yugoslavia: "#696ba3",
  zimbabwe: "#4b6ebd",
};

/** A country's colour on a date: the one people know it by, the one chosen for it, else its flag's; undefined when the game knows no colour for it then. */
export function flagColour(tag: string, scenario: ScenarioId): string | undefined {
  const known = iconicColour(tag, scenario) ?? FLAG_APART[scenario]?.[tag] ?? MAP_COLORS[tag];
  if (known) return known;
  const flag = flagOf(tag, scenario);
  if (!flag) return undefined;
  return FLAG_ATLAS[flag.kind === "iso" ? flag.code : flag.id];
}

/** The colour a country wears on the map: the one people know it by, the one chosen for it, its flag's on the date, its canonical one, or one from its tag. */
export function countryColor(tag: string, scenario?: ScenarioId): string {
  return (scenario ? flagColour(tag, scenario) : (ICONIC_COLORS[tag] ?? MAP_COLORS[tag])) ?? COUNTRY_COLORS[tag] ?? hashColor(tag);
}

/**
 * A save made with older colours, brought up to the colour on its date (the table's for a save without one); a colour
 * the player chose and countries the game knows no colour for keep theirs.
 */
export function recolor<T extends { scenarioId?: ScenarioId; countries: Record<string, { color: string; customColor?: boolean }> }>(state: T): T {
  // As a new game on the date colours it (engine/world.ts): the date's colour, else the scenario's own, left as it is;
  // the canonical table only for a save without a date.
  const wanted = (tag: string) => (state.scenarioId ? flagColour(tag, state.scenarioId) : COUNTRY_COLORS[tag]);
  const stale = Object.entries(state.countries).filter(([tag, c]) => !c.customColor && wanted(tag) && c.color !== wanted(tag));
  if (!stale.length) return state;
  const countries = { ...state.countries };
  for (const [tag, c] of stale) countries[tag] = { ...c, color: wanted(tag)! };
  return { ...state, countries };
}

const HEX = /^#[0-9a-f]{6}$/i;

export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX.test(value);
}
