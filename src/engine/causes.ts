import { shownName, type NameMap } from "./namesKept";
import { knownName, samePerson } from "./people";
import type { CaseTarget, Cause, CauseKind, GameState, Locale, Localized } from "./types";

/**
 * Why people are taken. Every arrest, sentence, exile or killing has a cause on the record, never empty: the case's own, the
 * story's when it gave one, else the engine's reading of the person from the state – a plot they stand in, the banned
 * organisation they lead, the protest, an open objection, a rival faction, doubt of their loyalty, a rise too high – or, where
 * nothing of these fits, the private judgement of whoever did it. From a game of 1985: the KGB's chairman arrested Gromyko with
 * no order, and nobody, he least of all, could say why.
 *
 * The cause stays secret from the government. It comes out by an inquiry, or from a minister who knows it when his own danger
 * or the ruler's calls for it (engine/secrets.ts). A cause is derived from the state alone – the people, their factions, their
 * mood, the plots and the parties – never from a date or a country.
 */

type Known = Pick<GameState, "officials" | "politics"> & Partial<Pick<GameState, "deputies" | "protests">>;

/** Who is taken: a name and what they were, as the case or the record names them. */
export interface Taken {
  name: string;
  title?: string;
  kind?: CaseTarget;
}

/** A person's standing needs ambition and ability both for the rise to be a danger; below this the doer had other reasons. */
const DANGEROUS_RISE = 4;
/** Loyalty (1–5) at or below which a minister is doubted. */
const DOUBTED = 2;

/** The engine's reading of why someone is taken by `doer` (a name), from the state before the act. */
export function causeFor(state: Known, who: Taken, doer?: string): Cause {
  const plot = (state.politics?.plots ?? []).find((p) => p.cabinet?.members.some((m) => samePerson(m, who.name)));
  if (plot) return { kind: "plot", with: plot.title };
  if (who.kind === "party") return { kind: "organisation", with: who.title ?? who.name };
  if (who.kind === "protest") return { kind: "unrest", with: who.title ?? who.name };
  const led = (state.politics?.parties ?? []).find((p) => (p.status === "banned" || p.status === "underground") && p.leader && samePerson(p.leader, who.name));
  if (led) return { kind: "organisation", with: led.name };
  const person = (state.officials ?? []).find((o) => samePerson(o.name, who.name));
  if (person?.mood && (person.mood.stance === "opposed" || person.mood.stance === "resigning")) return { kind: "objection" };
  const other = doer ? (state.officials ?? []).find((o) => samePerson(o.name, doer)) : undefined;
  if (person?.faction && other?.faction && person.faction !== other.faction) return { kind: "rival" };
  if (person && person.loyalty <= DOUBTED) return { kind: "doubt" };
  if (person && person.competence >= DANGEROUS_RISE && (person.interests?.ambition ?? 0) >= DANGEROUS_RISE) return { kind: "standing" };
  return { kind: "private" };
}

/** The cause as one English line, for the record and the game master. */
export function causeEn(cause: Cause): string {
  const named = cause.with ? `"${cause.with}"` : "";
  switch (cause.kind) {
    case "plot":
      return `named in the plot ${named}`;
    case "organisation":
      return `ties to the banned organisation ${named}`;
    case "unrest":
      return `the protest ${named}`;
    case "objection":
      return "open objection to the government's course";
    case "rival":
      return "a rival of the one who acted, from a faction opposed to his";
    case "doubt":
      return "doubt of their loyalty to the leader";
    case "standing":
      return "a rise in standing that threatened those above them";
    case "seat":
      return "the plotters want the leader's seat";
    case "post":
      return `the plotters want the post${cause.with ? ` of ${cause.with}` : ""}`;
    case "private":
      return "the personal judgement of the one who acted – no order, no proof";
  }
}

/** The cause as a noun phrase in each language, to follow "the cause:" (no declension of names: only quoted titles stand in it). */
const REASON: Record<CauseKind, Localized> = {
  plot: { en: "the case of the plot “{with}”", ru: "дело о заговоре «{with}»", uk: "справа про змову «{with}»" },
  organisation: { en: "ties to the banned organisation “{with}”", ru: "связи с запрещённой организацией «{with}»", uk: "зв'язки із забороненою організацією «{with}»" },
  unrest: { en: "the protest “{with}”", ru: "протест «{with}»", uk: "протест «{with}»" },
  objection: { en: "open objection to the government's course", ru: "открытое несогласие с курсом правительства", uk: "відкрита незгода з курсом уряду" },
  rival: { en: "a struggle between rival factions for influence", ru: "борьба соперничающих группировок за влияние", uk: "боротьба суперницьких угруповань за вплив" },
  doubt: { en: "doubt of loyalty to the leader", ru: "сомнения в верности первому лицу", uk: "сумніви у вірності першій особі" },
  standing: { en: "a rise in standing that threatened those above", ru: "рост влияния, опасный для вышестоящих", uk: "зростання впливу, небезпечне для вищих" },
  seat: { en: "the plotters' wish for the leader's seat", ru: "стремление заговорщиков занять место первого лица", uk: "прагнення змовників посісти місце першої особи" },
  post: { en: "the plotters' wish for the post", ru: "стремление заговорщиков занять этот пост", uk: "прагнення змовників посісти цю посаду" },
  private: { en: "the personal judgement of the one who acted – no order, no proof", ru: "личное решение того, кто действовал, – без приказа и без доказательств", uk: "особисте рішення того, хто діяв, – без наказу й без доказів" },
};

/** The same causes with no title to quote: said so when the title cannot be put in the reader's language (titleIn). */
const REASON_BARE: Partial<Record<CauseKind, Localized>> = {
  plot: { en: "the case of a plot", ru: "дело о заговоре", uk: "справа про змову" },
  organisation: { en: "ties to a banned organisation", ru: "связи с запрещённой организацией", uk: "зв'язки із забороненою організацією" },
  unrest: { en: "a protest", ru: "протест", uk: "протест" },
};

/**
 * The cause in a language: with the title quoted where it names one and the reader's language has it (`title`, from titleIn);
 * the English line where the story gave a cause the engine does not know.
 */
export function reasonIn(cause: Cause | undefined, why: string, locale: Locale, title?: string): string {
  if (!cause) return why;
  const bare = REASON_BARE[cause.kind];
  if (bare && title === undefined) return bare[locale];
  return REASON[cause.kind][locale].replace("{with}", title ?? "");
}

/**
 * What the names the game keeps are read from. The people data spells a known person in all three languages (engine/people.ts); a
 * name or title the game master gave is kept as written and read through the names the game keeps for the reader's language
 * (GameState.names, engine/namesKept.ts shownName) once the player asked for them. The one entry the engine's own words name
 * people and titles by, so they plug into that map without another change.
 */
type Names = { names?: NameMap };

/** A person as the reader's language names them: the people data's spelling, the kept translation, else as written. */
export function nameIn(state: Names, value: string, locale: Locale): string {
  const known = knownName(value, locale);
  return known !== value ? known : shownName(state.names, value, locale);
}

/**
 * A title (a plot's, a protest's, an organisation's) in the reader's language: the kept translation, or as written when its
 * letters are the reader's own script; none when it is only written in another language – a sentence quotes no foreign title.
 */
export function titleIn(state: Names, value: string | undefined, locale: Locale): string | undefined {
  if (!value) return undefined;
  const mapped = shownName(state.names, value, locale);
  if (mapped !== value || state.names?.[value]?.[locale]) return mapped;
  const cyrillic = /\p{Script=Cyrillic}/u.test(value);
  const latin = /\p{Script=Latin}/u.test(value);
  return locale === "en" ? (cyrillic ? undefined : value) : latin && !cyrillic ? undefined : value;
}
