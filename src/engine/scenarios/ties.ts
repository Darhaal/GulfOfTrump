/**
 * Treaties in force before a date that tie governments to a country without a defence clause: facts of the world a game
 * starts in, the same in both modes. Each member of `by` starts with a course (engine/intentions.ts courseHolders) and
 * with `trust` in `to`, unless the date's seeds set its trust there; time eases it back like any tie (relations.ts
 * easeTies). Each row carries its source.
 */
export interface StartTie {
  by: readonly string[];
  to: string;
  since: string;
  until?: string;
  /** Where trust starts: the level the engine gives a treaty partner bound without a defence clause (relations.ts baseOf, a pact). */
  trust: number;
  source: string;
}

/** Where trust settles between partners of a treaty without a defence clause (relations.ts baseOf for a pact). */
const TREATY_TRUST = 15;

/** The members of the European Union when the agreement came into force, without Britain, which left on 31 January 2020. */
const EU_2017 = [
  "austria", "belgium", "bulgaria", "croatia", "cyprus", "czechia", "denmark", "estonia", "finland", "france", "germany", "greece", "hungary", "ireland",
  "italy", "latvia", "lithuania", "luxembourg", "malta", "netherlands", "poland", "portugal", "romania", "slovakia", "slovenia", "spain", "sweden",
];

export const START_TIES: readonly StartTie[] = [
  {
    by: EU_2017,
    to: "ukraine",
    since: "2017-09-01",
    trust: TREATY_TRUST,
    source: "EU–Ukraine Association Agreement, in force 1 September 2017 (OJ L 161, 29.5.2014): political association and a deep and comprehensive free trade area",
  },
  {
    by: ["norway", "iceland", "switzerland", "liechtenstein"],
    to: "ukraine",
    since: "2012-07-01",
    trust: TREATY_TRUST,
    source: "EFTA–Ukraine Free Trade Agreement, signed 24 June 2010, in force for its parties by 1 July 2012 (efta.int)",
  },
  {
    by: ["canada"],
    to: "ukraine",
    since: "2017-08-01",
    trust: TREATY_TRUST,
    source: "Canada–Ukraine Free Trade Agreement, in force 1 August 2017 (international.gc.ca, CUFTA)",
  },
  {
    by: ["uk"],
    to: "ukraine",
    since: "2021-01-01",
    trust: TREATY_TRUST,
    source: "UK–Ukraine Political, Free Trade and Strategic Partnership Agreement, signed 8 October 2020, in force 1 January 2021 (gov.uk)",
  },
];

/** Each government's start ties on a date: the trust it starts with in the countries its treaties tie it to. */
export function startTies(date: string): Record<string, [string, number][]> {
  if (last?.date === date) return last.ties;
  const out: Record<string, [string, number][]> = {};
  for (const row of START_TIES) {
    if (row.since > date || (row.until && row.until <= date)) continue;
    for (const by of row.by) if (by !== row.to) (out[by] ??= []).push([row.to, row.trust]);
  }
  last = { date, ties: out };
  return out;
}

/** The last date's ties: aid reads them for every giver and receiver of a turn (engine/aid.ts aidStake). Callers do not change them. */
let last: { date: string; ties: Record<string, [string, number][]> } | undefined;
