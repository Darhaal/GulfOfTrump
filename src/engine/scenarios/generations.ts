import type { Generation, ScenarioId, Text } from "../types";

/** A generation history had shaped by the start date: its weight is read from the war (engine/generations.ts weightOf). */
export type GenerationSeed = Omit<Generation, "weight">;

const WWI: Text = { ru: "Первая мировая война", uk: "Перша світова війна", en: "the Great War" };
const WWII: Text = { ru: "Вторая мировая война", uk: "Друга світова війна", en: "the Second World War" };
const PATRIOTIC: Text = { ru: "Великая Отечественная война", uk: "Німецько-радянська війна", en: "the Great Patriotic War" };
const SINO_JAPANESE: Text = { ru: "Японо-китайская война", uk: "Японсько-китайська війна", en: "the war against Japan" };
const PACIFIC: Text = { ru: "Тихоокеанская война", uk: "Тихоокеанська війна", en: "the Pacific War" };
const FRANCO_PRUSSIAN: Text = { ru: "Франко-прусская война", uk: "Франко-прусська війна", en: "the Franco-Prussian War" };
const RUSSO_JAPANESE: Text = { ru: "Русско-японская война", uk: "Російсько-японська війна", en: "the Russo-Japanese War" };
const BALKAN: Text = { ru: "Балканские войны", uk: "Балканські війни", en: "the Balkan Wars" };
const KOREA: Text = { ru: "Корейская война", uk: "Корейська війна", en: "the Korean War" };
const ALGERIA: Text = { ru: "Алжирская война", uk: "Алжирська війна", en: "the Algerian War" };
const SIX_DAY: Text = { ru: "Шестидневная война", uk: "Шестиденна війна", en: "the Six-Day War" };
const VIETNAM: Text = { ru: "Война во Вьетнаме", uk: "Війна у В'єтнамі", en: "the Vietnam War" };
const AFGHAN: Text = { ru: "Афганская война", uk: "Афганська війна", en: "the Soviet–Afghan War" };
const IRAN_IRAQ: Text = { ru: "Ирано-иракская война", uk: "Ірано-іракська війна", en: "the Iran–Iraq War" };
const GULF: Text = { ru: "Война в Заливе", uk: "Війна в Перській затоці", en: "the Gulf War" };
const KARABAKH: Text = { ru: "Карабахская война", uk: "Карабаська війна", en: "the Karabakh War" };
const KARABAKH_2020: Text = { ru: "Вторая карабахская война", uk: "Друга карабаська війна", en: "the Second Karabakh War" };
const CHECHNYA: Text = { ru: "Первая чеченская война", uk: "Перша чеченська війна", en: "the First Chechen War" };
const CHECHNYA_2: Text = { ru: "Вторая чеченская война", uk: "Друга чеченська війна", en: "the Second Chechen War" };
const GEORGIA: Text = { ru: "Война в Грузии", uk: "Війна в Грузії", en: "the Russo-Georgian War" };
const IRAQ: Text = { ru: "Война в Ираке", uk: "Війна в Іраку", en: "the Iraq War" };
const AFGHANISTAN: Text = { ru: "Война в Афганистане", uk: "Війна в Афганістані", en: "the war in Afghanistan" };

const wwi = (outcome: Generation["outcome"], dead: number, ceded?: string[]): GenerationSeed => ({
  war: WWI,
  from: "1914-08-01",
  to: "1918-11-11",
  outcome,
  dead,
  ...(ceded ? { ceded: true, foes: ceded } : {}),
});
const wwii = (outcome: Generation["outcome"], dead: number, from = "1939-09-01", to = "1945-05-08", ceded?: string[], war = WWII): GenerationSeed => ({
  war,
  from,
  to,
  outcome,
  dead,
  ...(ceded ? { ceded: true, foes: ceded } : {}),
});

/** The interwar dates: the Great War's generation. The dead are soldiers and civilians, per cent of the people of the time. */
const INTERWAR: Record<string, GenerationSeed[]> = {
  france: [wwi("won", 4.3)],
  uk: [wwi("won", 2.2)],
  italy: [wwi("won", 3.5)],
  belgium: [wwi("won", 1.6)],
  yugoslavia: [wwi("won", 8)],
  germany: [wwi("lost", 3.8, ["france", "poland", "belgium", "uk"])],
  ussr: [wwi("lost", 1.9, ["germany", "poland", "romania", "finland"])],
  hungary: [wwi("lost", 3, ["romania", "czechoslovakia", "yugoslavia"])],
  austria: [wwi("lost", 3, ["italy", "yugoslavia", "czechoslovakia"])],
};

/** 1939: Austria is Germany's since the Anschluss. */
const ANSCHLUSS = Object.fromEntries(Object.entries(INTERWAR).filter(([tag]) => tag !== "austria"));

/** After 1945: the world war's generation; Korea's from 1957. */
const POSTWAR: Record<string, GenerationSeed[]> = {
  ussr: [wwii("won", 13.7, "1941-06-22", "1945-05-09", undefined, PATRIOTIC)],
  poland: [wwii("won", 17)],
  yugoslavia: [wwii("won", 6.7, "1941-04-06", "1945-05-15")],
  "west-germany": [wwii("lost", 8.5, "1939-09-01", "1945-05-08", ["poland", "ussr"])],
  "east-germany": [wwii("lost", 8.5)],
  japan: [wwii("lost", 3.8, "1937-07-07", "1945-09-02", ["ussr"], PACIFIC)],
  china: [wwii("won", 3.5, "1937-07-07", "1945-09-02", undefined, SINO_JAPANESE)],
  france: [wwii("won", 1.4, "1939-09-03")],
  uk: [wwii("won", 0.9, "1939-09-03", "1945-08-15")],
  usa: [wwii("won", 0.3, "1941-12-07", "1945-09-02")],
  italy: [wwii("lost", 1.1, "1940-06-10", "1945-05-02", ["yugoslavia"])],
  hungary: [wwii("lost", 6, "1941-06-27", "1945-04-04", ["romania"])],
};
const korea = (dead: number): GenerationSeed => ({ war: KOREA, from: "1950-06-25", to: "1953-07-27", outcome: "drawn", dead });
const COLD_WAR: Record<string, GenerationSeed[]> = { ...POSTWAR, "north-korea": [korea(12)], "south-korea": [korea(5)] };
const algeria: GenerationSeed = { war: ALGERIA, from: "1954-11-01", to: "1962-03-19", outcome: "lost", dead: 0.06 };
const sixDay = (dead: number, foes = ["israel"]): GenerationSeed => ({ war: SIX_DAY, from: "1967-06-05", to: "1967-06-10", outcome: "lost", dead, ceded: true, foes });
const vietnam = (outcome: Generation["outcome"]): GenerationSeed => ({ war: VIETNAM, from: "1965-03-08", to: "1973-03-29", outcome, dead: 0.03 });
const afghan: GenerationSeed = { war: AFGHAN, from: "1979-12-25", to: "1989-02-15", outcome: "lost", dead: 0.01 };
const iranIraq = (dead: number): GenerationSeed => ({ war: IRAN_IRAQ, from: "1980-09-22", to: "1988-08-20", outcome: "drawn", dead });
const karabakh = (outcome: Generation["outcome"], dead: number, foes?: string[]): GenerationSeed => ({ war: KARABAKH, from: "1988-02-20", to: "1994-05-12", outcome, dead, ...(foes ? { ceded: true, foes } : {}) });
const chechnya: GenerationSeed = { war: CHECHNYA, from: "1994-12-11", to: "1996-08-31", outcome: "lost", dead: 0.03 };
const georgia: GenerationSeed = { war: GEORGIA, from: "2008-08-07", to: "2008-08-12", outcome: "lost", dead: 0.01, ceded: true, foes: ["russia"] };
const iraq: GenerationSeed = { war: IRAQ, from: "2003-03-20", to: "2011-12-18", outcome: "drawn", dead: 0.002 };

/**
 * The generations history had shaped on each date (engine/generations.ts):
 * the wars a country's living people fought or grew up in, which make it
 * feel a new war's losses more – France's lost generation of the Great War,
 * the Soviet people's war, the Vietnam and Afghan syndromes – and the lost
 * land a generation wants back from the side that took it: Hungary after
 * Trianon, Germany after Versailles, Bulgaria after 1913, France after 1871,
 * Egypt and Syria after 1967. A war won at little cost leaves no mark
 * (the United States in 1918, Azerbaijan in 2020); the mark fades with the
 * years (a quarter-century leaves a little over a third of it).
 */
export const GENERATIONS: Partial<Record<ScenarioId, Record<string, GenerationSeed[]>>> = {
  "1914": {
    france: [{ war: FRANCO_PRUSSIAN, from: "1870-07-19", to: "1871-05-10", outcome: "lost", dead: 0.6, ceded: true, foes: ["germany"] }],
    russia: [{ war: RUSSO_JAPANESE, from: "1904-02-08", to: "1905-09-05", outcome: "lost", dead: 0.05, ceded: true, foes: ["japan"] }],
    bulgaria: [{ war: BALKAN, from: "1912-10-08", to: "1913-08-10", outcome: "lost", dead: 1.5, ceded: true, foes: ["serbia", "greece", "romania"] }],
  },
  "1933": INTERWAR,
  "1939": ANSCHLUSS,
  "1950": POSTWAR,
  "1957": COLD_WAR,
  "1964": { ...COLD_WAR, france: [...POSTWAR.france, algeria] },
  "1973": { ...COLD_WAR, france: [...POSTWAR.france, algeria], usa: [...POSTWAR.usa, vietnam("drawn")], egypt: [sixDay(0.04)], syria: [sixDay(0.04)], jordan: [sixDay(0.03)] },
  "1979": { ...COLD_WAR, usa: [vietnam("lost")], syria: [sixDay(0.04)] },
  "1991": {
    ussr: [afghan],
    russia: [afghan],
    iran: [iranIraq(0.6)],
    iraq: [iranIraq(1.2), { war: GULF, from: "1991-01-17", to: "1991-02-28", outcome: "lost", dead: 0.15 }],
  },
  "1999": {
    russia: [afghan, chechnya],
    iran: [iranIraq(0.6)],
    iraq: [iranIraq(1.2)],
    armenia: [karabakh("won", 0.2)],
    azerbaijan: [karabakh("lost", 0.3, ["armenia"])],
  },
  "2014": {
    russia: [chechnya, { war: CHECHNYA_2, from: "1999-08-26", to: "2009-04-16", outcome: "won", dead: 0.03 }],
    georgia: [georgia],
    armenia: [karabakh("won", 0.2)],
    azerbaijan: [karabakh("lost", 0.3, ["armenia"])],
    usa: [iraq],
  },
  "2022": {
    georgia: [georgia],
    armenia: [{ war: KARABAKH_2020, from: "2020-09-27", to: "2020-11-10", outcome: "lost", dead: 0.13, ceded: true, foes: ["azerbaijan"] }],
    usa: [iraq, { war: AFGHANISTAN, from: "2001-10-07", to: "2021-08-30", outcome: "lost", dead: 0.001 }],
  },
};
