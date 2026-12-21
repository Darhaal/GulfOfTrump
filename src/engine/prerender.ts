import { z } from "zod";
import { ArmyOrganisationSchema, sanitizeArmyOrganisation, setArmyOrganisation } from "./army";
import { addBio } from "./bios";
import { ADVISOR_POST, ADVISORS } from "./cabinet";
import { DeputiesSetupSchema, startDeputies } from "./deputies";
import { seatFigure } from "./figures";
import { OfficialsSetupSchema, startOfficials } from "./government";
import { seedInterests } from "./interests";
import { stampFromData } from "./namesKept";
import { isLocalized, localize } from "./localize";
import { ministryOpen } from "./ministries";
import { electoralAtStart } from "./parliament";
import { samePerson, seatOf } from "./people";
import { PoliticsSetupSchema, startPolitics } from "./politics";
import { withSpaceHead } from "./space";
import { addSpeech, SpeechSchema } from "./speech";
import { LOCALES, type GameState, type Locale, type Localized, type ScenarioId } from "./types";

/**
 * A prerendered start: what the game master says of a featured country
 * before its first turn – the parties and the cabinet, the army and the
 * deputies, the leader's and the ministers' lives and ways of speaking –
 * written once by the master model in the three languages, checked against
 * the record, and kept as a static file the browser fetches when the game
 * begins (public/prerender/<date>/<country>.json, scripts/prerender.mjs). The
 * game applies it with the same functions as the model's answer to the lazy
 * requests: the model proposes, the engine decides. A country without one
 * asks the same three requests on the loading screen (engine/setupBatch.ts).
 */

export const PRERENDER_VERSION = 1;

/** One person of the start: their name, life and way of speaking. */
export const StartPersonSchema = z.object({ name: z.string().trim().min(1), bio: z.string().trim().min(1), speech: SpeechSchema });
export type StartPerson = z.infer<typeof StartPersonSchema>;
export const StartPeopleSchema = z.array(StartPersonSchema).max(40);

/** The file as it is kept: every text a Localized, picked into the game's language when the game begins. */
export interface PrerenderFile {
  version: number;
  scenario: ScenarioId;
  country: string;
  /** The start's date: a file made for another start is not applied. */
  date: string;
  /** The model that wrote it, and when (ISO). */
  model: string;
  made: string;
  /** The fingerprints of the start requests' schemas and instructions it was made under (engine/prerenderVersion.ts). */
  schemas: string;
  prompts: string;
  government: unknown;
  forces: unknown;
  people: unknown;
}

/** The government's answer: the politics request's with the cabinet (engine/setupBatch.ts). */
export const GovernmentSetupSchema = PoliticsSetupSchema.extend({ officials: OfficialsSetupSchema.shape.officials });
export type GovernmentReply = z.infer<typeof GovernmentSetupSchema>;

/** The forces' answer: each ministry's deputies are read by DeputiesSetupSchema when they are applied, so one bad list costs only its ministry. */
export const ForcesSetupSchema = z.object({
  formations: z.array(z.unknown()).max(16).catch([]).default([]),
  deputies: z.record(z.string(), z.unknown()).catch({}).default({}),
});
export type ForcesReply = z.infer<typeof ForcesSetupSchema>;

// --- Applying the parts: the same for a prerendered start and for the loading screen's answers. ---

/** The parties and the cabinet, as /api/game/politics and the cabinet's setup apply them. */
export function applyGovernment(state: GameState, raw: GovernmentReply, locale: Locale): GameState {
  // How the country votes is the engine's table before the game master's word, and a parliament named without its members is seated (engine/parliament.ts).
  const politics = electoralAtStart({ ...state, politics: startPolitics(raw, state.date) }).politics;
  // The player's minister holds their own post (engine/figures.ts); the head of the space programme is history's where the game master left the post out (engine/space.ts).
  const officials = seatFigure(withSpaceHead(startOfficials(raw, state.date, seatOf(state)), state, locale), state);
  return seedInterests({ ...state, politics, ...(officials.length ? { officials } : {}) });
}

/** The army's organisation, checked against the soldiers and the land, and each open ministry's deputies; a part that does not read is left to be asked for later. */
export function applyForces(state: GameState, raw: ForcesReply, now = new Date()): GameState {
  let next = state;
  const army = ArmyOrganisationSchema.safeParse({ formations: raw.formations });
  if (army.success && army.data.formations.length) next = setArmyOrganisation(next, sanitizeArmyOrganisation(next, army.data), now);
  for (const ministry of ADVISORS) {
    const listed = raw.deputies[ministry];
    if (!listed || !ministryOpen(next, ministry)) continue;
    const deputies = DeputiesSetupSchema.safeParse({ deputies: listed });
    if (deputies.success) next = startDeputies(next, ADVISOR_POST[ministry], deputies.data);
  }
  return seatGeneral(next);
}

const LAND = new Set(["front", "army", "corps"]);

/**
 * The general the player named commands a formation of their own
 * (engine/figures.ts ownFormation): a prerendered start was written for the
 * leader and names history's commanders. The front they asked for – a
 * formation of that name or theatre – else the largest on land gets them as
 * its commander, without the character of the one they replace. A general
 * of all the armed forces, or one who gave no name and so is history's
 * holder, changes nothing.
 */
export function seatGeneral(state: GameState): GameState {
  const role = state.role;
  const person = role?.kind === "general" && role.command?.scope === "front" ? role.person : undefined;
  const country = state.countries[state.player];
  const organisation = country?.arsenal?.organisation;
  if (!person || !organisation?.formations.length || organisation.formations.some((f) => f.commander && samePerson(f.commander, person.name))) return state;
  const formations = organisation.formations;
  const wanted = role?.command?.name?.trim().toLowerCase();
  const fits = (text: string | undefined) => {
    const t = text?.trim().toLowerCase();
    return Boolean(wanted && t && (t.includes(wanted) || wanted.includes(t)));
  };
  const named = formations.findIndex((f) => fits(f.name) || fits(f.theatre));
  const largest = formations.reduce((best, f, i) => (LAND.has(f.kind) && (best < 0 || f.divisions > formations[best].divisions) ? i : best), -1);
  const at = named >= 0 ? named : largest;
  if (at < 0) return state;
  const next = formations.map((f, i) => (i === at ? { ...f, commander: person.name, character: undefined } : f));
  return { ...state, countries: { ...state.countries, [state.player]: { ...country, arsenal: { ...country.arsenal!, organisation: { ...organisation, formations: next } } } } };
}

/** The people's lives and ways of speaking, in the game's language, kept by person as the lazy requests keep them. */
export function applyPeople(state: GameState, people: readonly StartPerson[], locale: Locale): GameState {
  let next = state;
  for (const p of people) {
    next = addBio(next, p.name, locale, p.bio);
    next = addSpeech(next, p.name, locale, p.speech);
  }
  return next;
}

/**
 * A new game with its prerendered start applied, in the game's language.
 * Each part is read by its schema on its own: one that does not read is
 * skipped and asked for later, as now. A file of another version or another
 * date changes nothing.
 */
export function withPrerender(state: GameState, file: PrerenderFile, locale: Locale, now = new Date()): GameState {
  if (file.version !== PRERENDER_VERSION || file.scenario !== state.scenarioId || file.country !== state.player || file.date !== state.date) return state;
  let next = state;
  const government = GovernmentSetupSchema.safeParse(localize(file.government, locale));
  if (government.success) next = applyGovernment(next, government.data, locale);
  const forces = ForcesSetupSchema.safeParse(localize(file.forces, locale));
  if (forces.success && next.officials?.length) next = applyForces(next, forces.data, now);
  const people = StartPeopleSchema.safeParse(localize(file.people, locale));
  if (people.success) next = applyPeople(next, people.data, locale);
  // Its people, posts and parties as the file spells them in each language: never asked of the model (engine/givenNames.ts).
  return stampFromData(next, file);
}

// --- Making a file: a three-language answer made fit to keep. ---

/** The fields that are never texts: ids, kinds, laws, dates, colours, tags. */
const KEEP = new Set(["post", "kind", "status", "system", "executive", "laws", "loyalty", "stance", "color", "backer", "provinces", "gender", "nextElection", "nextPresidential"]);

/** A text worth translating: one with letters in it. */
const wordy = (s: string) => /\p{L}/u.test(s);

/** A three-language answer as it is kept: the fields that are never texts in English only, where the model wrote them in three; long dashes shortened. */
export function keptTree(value: unknown, key = ""): unknown {
  if (typeof value === "string") return value.replaceAll("—", "–").trim();
  // An empty text is empty in every language: kept as one.
  if (isLocalized(value)) return KEEP.has(key) ? keptTree(value.en, key) : !value.en.trim() && !value.ru.trim() && !value.uk.trim() ? "" : { en: keptTree(value.en), ru: keptTree(value.ru), uk: keptTree(value.uk) };
  if (Array.isArray(value)) return value.map((v) => keptTree(v, key));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, keptTree(v, KEEP.has(key) ? key : k)]));
  return value;
}

/** The texts a three-language answer left in one language, once each. */
export function plainTexts(value: unknown, out: Set<string> = new Set(), key = ""): Set<string> {
  if (KEEP.has(key) || isLocalized(value)) return out;
  if (typeof value === "string") {
    if (wordy(value)) out.add(value);
  } else if (Array.isArray(value)) {
    for (const v of value) plainTexts(v, out, key);
  } else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) plainTexts(v, out, k);
  }
  return out;
}

/** The tree with each text left in one language put into three, where `fill` has it. */
export function filledTree(value: unknown, fill: (text: string) => Localized | undefined, key = ""): unknown {
  if (KEEP.has(key) || isLocalized(value)) return value;
  if (typeof value === "string") return wordy(value) ? (fill(value) ?? value) : value;
  if (Array.isArray(value)) return value.map((v) => filledTree(v, fill, key));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, filledTree(v, fill, k)]));
  return value;
}

/** Every text of a file's tree, by path, that is not in all three languages: what the data test looks for. */
export function untranslated(value: unknown, path = "", key = ""): string[] {
  if (KEEP.has(key)) return [];
  if (typeof value === "string") return wordy(value) ? [path] : [];
  if (isLocalized(value)) return value.ru && value.uk ? [] : [path];
  if (Array.isArray(value)) return value.flatMap((v, i) => untranslated(v, `${path}[${i}]`, key));
  if (value && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => untranslated(v, path ? `${path}.${k}` : k, k));
  return [];
}

/** Where a part does not read in a language: the schema's first complaints, by path, or nothing when it reads in all three. */
export function misreadings(part: "government" | "forces" | "people", tree: unknown): string[] {
  const out: string[] = [];
  for (const locale of LOCALES) {
    const value = localize(tree, locale);
    const checks: [string, z.ZodType, unknown][] =
      part === "government"
        ? [["", GovernmentSetupSchema, value]]
        : part === "people"
          ? [["", StartPeopleSchema, value]]
          : (() => {
              const forces = ForcesSetupSchema.parse(value);
              return [
                ["formations", ArmyOrganisationSchema, { formations: forces.formations }] as [string, z.ZodType, unknown],
                ...Object.entries(forces.deputies).map(([m, d]) => [`deputies.${m}`, DeputiesSetupSchema, { deputies: d }] as [string, z.ZodType, unknown]),
              ];
            })();
    for (const [at, schema, v] of checks) {
      const read = schema.safeParse(v);
      if (!read.success) out.push(...read.error.issues.slice(0, 3).map((i) => `${locale} ${at}${at && i.path.length ? "." : ""}${i.path.join(".")}: ${i.message}`));
      // The army's list gives way whole where one formation does not read (a name past its length): seen by its count.
      else if (at === "formations") {
        const given = (v as { formations: unknown[] }).formations.length;
        const kept = (read.data as { formations: unknown[] }).formations.length;
        if (kept !== given) out.push(`${locale} formations: ${given - kept} of ${given} do not read (a text past its length?)`);
      }
    }
  }
  return out;
}
