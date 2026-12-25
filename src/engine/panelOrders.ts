import { tr } from "./text";
import { LOCALES, type GameState, type Locale, type PeaceTerms } from "./types";

/**
 * The orders the war panel writes when the player presses a button of its terms (components/game/WarOutlook.tsx), to the
 * letter: the interface strings `terms.order.*`, kept here as well because the engine reads no interface text
 * (tests/warActs.test.ts holds the two equal). A free text never settles whether land goes back without a question (PM,
 * 22 December 2026: three reviews in a row found words its reader took wrongly); these do, since the button says what it does.
 * To annex needs no text of its own here: by it the player gives nothing away (engine/warWord.ts).
 */
export const PANEL_ORDERS: Record<Exclude<PeaceTerms, "annex">, Record<Locale, string>> = {
  restore: {
    en: "Make peace with {country}: give back its land and leave its government in place",
    ru: "Заключить мир с противником ({country}): вернуть его земли и оставить его правительство",
    uk: "Укласти мир із супротивником ({country}): повернути його землі й залишити його уряд",
  },
  demilitarise: {
    en: "Make peace with {country}: disarm it and give back its own land",
    ru: "Заключить мир с противником ({country}): разоружить его и вернуть ему его собственную землю",
    uk: "Укласти мир із супротивником ({country}): роззброїти його й повернути йому його власну землю",
  },
  reparations: {
    en: "Make peace with {country}: take reparations and give back its own land",
    ru: "Заключить мир с противником ({country}): взять репарации и вернуть ему его собственную землю",
    uk: "Укласти мир із супротивником ({country}): взяти репарації й повернути йому його власну землю",
  },
  government: {
    en: "Make peace with {country}: set up a provisional government in the land we hold",
    ru: "Заключить мир с противником ({country}): создать временное правительство на удерживаемых нами землях",
    uk: "Укласти мир із супротивником ({country}): створити тимчасовий уряд на утримуваних нами землях",
  },
};

/** The terms an order sets an enemy where it is the panel's own text for that enemy, letter for letter; undefined for any other words. */
export function panelTerms(state: Pick<GameState, "countries">, order: string, enemy: string): Exclude<PeaceTerms, "annex"> | undefined {
  const name = state.countries[enemy]?.name;
  const said = order.trim();
  return (Object.keys(PANEL_ORDERS) as (keyof typeof PANEL_ORDERS)[]).find((terms) => LOCALES.some((locale) => PANEL_ORDERS[terms][locale].replaceAll("{country}", tr(name, locale)) === said));
}
