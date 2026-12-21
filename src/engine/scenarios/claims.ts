import type { ScenarioId } from "../types";

/**
 * Land a government holds on a start date that another state lost to it and still claims as its own: ceded under a
 * treaty it was made to sign, or carved out of it as a state of the taker's making. When the taker is beaten the
 * claimant takes it back (engine/warEnd.ts restoreClaims), as the winners' terms gave it: Versailles returned
 * Alsace-Lorraine to France (art. 51), and the Cairo Declaration of 1 December 1943 named Manchuria, Formosa and the
 * Pescadores as Chinese land to be restored, which Japan accepted at Potsdam. A state carved out of the claimant gives
 * back all its land when it is gone, whoever beat it: Manchukuo's ended with Japan's surrender in August 1945 and was
 * China's again (the Sino-Soviet treaty of 14 August 1945 recognised China's sovereignty over the three north-eastern
 * provinces).
 */
export interface ClaimSeed {
  /** The claimant. */
  by: string;
  /** The government holding the land. */
  from: string;
  /** Provinces, by id or the start of their ids; all `from` owns when missing – a state carved out of the claimant. */
  regions?: string[];
  /** When the claimant lost it. */
  since: string;
  source: string;
}

const SHIMONOSEKI = "Ceded to Japan by the Treaty of Shimonoseki, 17 April 1895; named for restoration to China by the Cairo Declaration, 1 December 1943";
const PORTSMOUTH = "Passed to Japan by the Treaty of Portsmouth, 5 September 1905";
const MANCHUKUO = "Carved out of China's three north-eastern provinces in 1932 and Jehol in 1933 (Lytton Report, 1932); named for restoration to China by the Cairo Declaration, 1 December 1943";

/** Japan's gains from China and Russia, and the state it carved out of China, as of the 1930s. */
const PACIFIC: ClaimSeed[] = [
  { by: "china", from: "manchukuo", since: "1932-03-01", source: MANCHUKUO },
  // Formosa and the Pescadores.
  { by: "china", from: "japan", regions: ["tw-"], since: "1895-04-17", source: SHIMONOSEKI },
  // Kwantung: leased by China to Russia in 1898, its lease passed to Japan in 1905.
  { by: "china", from: "japan", regions: ["cn-liaoning-dalian"], since: "1905-09-05", source: `${PORTSMOUTH} (the lease of Kwantung, Chinese land leased to Russia in 1898)` },
  // Karafuto, the south of Sakhalin, which Yalta (11 February 1945) promised back to the Soviet Union.
  { by: "ussr", from: "japan", regions: ["ru-sakhalin"], since: "1905-09-05", source: `${PORTSMOUTH} (the south of Sakhalin, Russia's); promised back by the Yalta agreement, 11 February 1945` },
];

export const CLAIMS: Partial<Record<ScenarioId, ClaimSeed[]>> = {
  "1914": [{ by: "france", from: "germany", regions: ["fr-moselle", "fr-bas-rhin", "fr-haut-rhin"], since: "1871-05-10", source: "Ceded to Germany by the Treaty of Frankfurt, 10 May 1871; returned by the Treaty of Versailles, art. 51" }],
  "1933": PACIFIC,
  "1939": PACIFIC,
};

/** Whether a claim covers a province. */
export const claimCovers = (claim: Pick<ClaimSeed, "regions">, id: string): boolean => !claim.regions || claim.regions.some((r) => id === r || id.startsWith(r.endsWith("-") ? r : `${r}-`));
