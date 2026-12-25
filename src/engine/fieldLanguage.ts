import { mixedWords, wrongLanguage } from "./letters";
import { REGIME_NAMES, regimeFromText } from "./regimeWords";
import type { Locale } from "./types";

/**
 * The game master's short texts beside the story and the paper that the player reads: a government's form in a
 * country's card, the cause of a change in the population, a truce's terms, a summit's agenda, a party's ideology.
 * engine/language.ts asks again only the story, the paper and the ministers' reports (entryTexts); these it never saw.
 * On 18 Dec 2026 qwen3.5:4b, in a Russian game, wrote South Korea's government as "Presidential republic" and two
 * causes of the dead as "war casualties", and the player read them as written.
 *
 * One that reads in another language than the game's is left out as the answer is checked, as a field that breaks
 * another rule is: what stood before stands (a leader's government, an ideology), or nothing is said (a cause, a note, a
 * line of a summit's talks). A government the engine reads its kind from – a new country's, the player's regime, the
 * one that takes power – is named instead by that kind in the game's language (engine/regimeWords.ts), so a coup the
 * model wrote in English still brings a junta. It is never asked again: a request for a few words would cost the player's plan as much as one for
 * the whole paper, and these live in the state, which the model changes only through the outcome (OutcomeSchema →
 * sanitizeOutcome → applyOutcome), not through a rewrite after it.
 *
 * Names are not here: a person's, a party's, war's or bloc's, a post's or a protest's title is kept as it was given and
 * shown in the player's language through the names it was translated into when the player asked (engine/givenNames.ts).
 * Nor is a text the engine reads for more than its words, whose loss would change what happens: who did a deed ("by":
 * an arrest without one does not stand, engine/fates.ts; a protest someone leads, engine/unrest.ts), why (a secret
 * act needs one, and a fate's note stands for it), an official's faction, a summit's place (a name), and an overthrow's
 * note (engine/unrest.ts reads it for "nothing happened").
 *
 * Each field below leaves out only what its readers take missing or empty: an optional one ("omit") is read with a
 * fallback (`?? ""`, `|| current.regime`, `if (l.government)`), a "blank" one is a string the save takes empty.
 * tests/field-language.test.ts walks the list against the stages' schemas and fails on a path that breaks this.
 */

/**
 * What stands when a text is left out: an empty one where the schema defaults it, none where it is optional, the item
 * of its list goes, or a government is named by its kind (REGIME_NAMES).
 */
type Empty = "blank" | "omit" | "line" | "regime";

/**
 * The texts the player reads, by path in a stage's answer (engine/outcome.ts WORLD_FIELDS and HOME_FIELDS): "/" steps
 * into an object, "[]" into each item of a list. Where each shows is beside it.
 */
export const FIELD_TEXTS: readonly (readonly [path: string, empty: Empty])[] = [
  // The world's answer.
  ["newCountries[]/government", "regime"], // the country's card (components/game/countryParts.tsx); its kind (abroad.ts newDomestic)
  ["leaders[]/government", "omit"], // the country's card: the form it had stays
  ["alliancesFormed[]/terms", "omit"], // the turn's changes (components/game/changes.ts)
  ["truces[]/terms", "omit"], // the foreign panel's truces (components/game/ForeignPanel.tsx)
  ["invitations[]/note", "blank"], // the turn's changes: an answer to a proposal
  ["summits[]/agenda", "blank"], // the summit's card (components/game/SummitDialog.tsx), the foreign panel
  ["summitsHeld[]/outcome", "blank"], // the summit's card
  ["summitsHeld[]/transcript[]/text", "line"], // the summit's talks, line by line
  ["sessions[]/agenda", "blank"], // the foreign panel's bloc sessions
  ["population[]/cause", "blank"], // the turn's changes: "–" for no cause
  ["provisional[]/government", "omit"], // the country's card
  // The home answer.
  ["politics/regime", "regime"], // the politics panel; the player's kind of regime (role.ts regimeNow)
  ["politics/parties[]/ideology", "omit"], // the politics panel's parties (components/game/PoliticsPanel.tsx)
  ["politics/named[]/ideology", "omit"],
  ["politics/election/note", "blank"],
  // A ministry's "matter" is asked in English, for its minister to report from (engine/prompts.ts): not here.
  ["ministries[]/directives[]/note", "blank"], // beside the directive in the ministry's panel
  ["officials[]/note", "blank"], // the cabinet's changes
  ["officials[]/manner", "omit"], // the cabinet's card: read as `c.manner ?? ""` (government.ts applyOfficials)
  ["officials[]/bio", "omit"],
  ["fates[]/what", "omit"], // the turn's changes: what befell a person; else the post they held (fates.ts)
  ["protests[]/demands", "blank"], // the politics panel, the protest's card on the map
  ["overthrow/government", "regime"], // the player's country's card after a fall
  ["trade[]/note", "blank"], // a deal's answer
  ["funds[]/note", "blank"],
  ["bills[]/note", "blank"], // a bill's vote
  ["acts[]/reaction/note", "blank"], // how the country took an act of state
  ["opposition/rise/government", "regime"], // the player's country's card when the opposition takes power
  ["opposition/rise/note", "blank"],
  ["figure/rise/government", "regime"],
  ["figure/rise/note", "blank"],
];

/**
 * A short text in another language than the game's: most of its letters in the other script, or the other language's
 * own letters, however few it has (engine/letters.ts wrongLanguage), or a word that mixes the scripts (mixedWords).
 */
export const foreignText = (text: string, locale: Locale): boolean => wrongLanguage(text, locale, 1, 1) || mixedWords(text).length > 0;

type Node = Record<string, unknown>;
const isNode = (value: unknown): value is Node => typeof value === "object" && value !== null && !Array.isArray(value);

/** `value` with the texts at `path` in another language than `locale` left out as `empty` says; `left.n` counts them. Unchanged parts keep their identity. */
function leaveOut(value: unknown, path: readonly string[], empty: Empty, locale: Locale, left: { n: number }): unknown {
  const [step, ...rest] = path;
  const many = step.endsWith("[]");
  const key = many ? step.slice(0, -2) : step;
  if (!isNode(value) || !(key in value)) return value;
  const child = value[key];
  if (!rest.length) {
    if (typeof child !== "string" || !foreignText(child, locale)) return value;
    left.n += 1;
    if (empty === "blank") return { ...value, [key]: "" };
    if (empty === "regime") return { ...value, [key]: REGIME_NAMES[regimeFromText(child)][locale] };
    const kept = { ...value };
    delete kept[key];
    return kept;
  }
  if (!many) {
    const next = leaveOut(child, rest, empty, locale, left);
    return next === child ? value : { ...value, [key]: next };
  }
  if (!Array.isArray(child)) return value;
  if (empty === "line" && rest.length === 1) {
    const kept = child.filter((item) => !(isNode(item) && typeof item[rest[0]] === "string" && foreignText(item[rest[0]] as string, locale)));
    left.n += child.length - kept.length;
    return kept.length === child.length ? value : { ...value, [key]: kept };
  }
  const next = child.map((item) => leaveOut(item, rest, empty, locale, left));
  return next.every((item, i) => item === child[i]) ? value : { ...value, [key]: next };
}

/**
 * A stage's answer with the short texts the player reads (FIELD_TEXTS) left out where they read in another language
 * than `locale`, and how many went from each field. A field the answer does not have is passed over.
 */
export function leaveOutForeign<T extends object>(answer: T, locale: Locale): { answer: T; left: Record<string, number> } {
  let value: unknown = answer;
  const left: Record<string, number> = {};
  for (const [path, empty] of FIELD_TEXTS) {
    const steps = path.split("/");
    const field = steps[0].replace("[]", "");
    if (!isNode(value) || !(field in value)) continue;
    const count = { n: 0 };
    value = leaveOut(value, steps, empty, locale, count);
    if (count.n) left[field] = (left[field] ?? 0) + count.n;
  }
  return { answer: value as T, left };
}
