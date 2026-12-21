import type { Locale, RegimeKind } from "./types";

/**
 * How a country that appears in play is governed, read from the words the
 * game master gave it, in any of the game's languages (it writes them in the
 * player's). Used when its answer names no kind of government.
 */
export function regimeFromText(government: string | undefined): RegimeKind {
  const g = (government ?? "").toLowerCase();
  if (/junta|military|martial law|army|хунт|военн|військов|воєнн/.test(g)) return "military";
  if (/one-party|communis|people's|socialist|однопарти|однопартій|коммунист|комуніст|социалист|соціаліст|народн/.test(g)) return "party";
  if (
    /dictator|totalitarian|absolute|fascis|theocra|emirate|caliphate|sultanate|insurgen|resistance|protectorate|occupation|puppet|satellite|диктат|тоталит|тоталіт|абсолют|фашист|теократ|эмират|емірат|халифат|халіфат|султан|повстан|сопротивл|опір|протекторат|оккупац|окупац|марионет|маріонет|сателлит|сателіт/.test(
      g,
    )
  )
    return "autocracy";
  if (/islamic|provisional|transitional|revolutionary|authoritarian|guided|dominant|council|исламск|ісламськ|временн|тимчасов|переходн|перехідн|революц|авторитар/.test(g)) return "limited";
  if (/parliament|democra|federal|presidential|constitutional|republic|commonwealth|dominion|парламент|демократ|федерат|федерал|президент|конституц|республик|республік|содружеств|співдружн|доминион|домініон/.test(g)) return "democracy";
  return "limited";
}

/**
 * A kind of government named in each of the game's languages, in words regimeFromText reads back as that kind: what a
 * government the game master wrote in another language than the game's is shown as (engine/fieldLanguage.ts), so its
 * kind, which the engine reads from its words, stays.
 */
export const REGIME_NAMES: Record<RegimeKind, Record<Locale, string>> = {
  democracy: { en: "Democracy", ru: "Демократия", uk: "Демократія" },
  limited: { en: "Authoritarian regime", ru: "Авторитарный режим", uk: "Авторитарний режим" },
  party: { en: "One-party state", ru: "Однопартийное государство", uk: "Однопартійна держава" },
  autocracy: { en: "Dictatorship", ru: "Диктатура", uk: "Диктатура" },
  military: { en: "Military junta", ru: "Военная хунта", uk: "Військова хунта" },
};
