import type { ScenarioId, Treatment } from "../types";

/**
 * How the captors of history treated their prisoners where it was worse than
 * their kind of state alone would say (engine/captivity.ts treatmentOf): by
 * the date, the captor and whose prisoners, "*" for anyone's. It holds while
 * the captor's kind of state is still the one it had on the date, and never
 * for the player's government, whose own orders decide.
 *
 * - 1914: the Ottoman marches of prisoners (of the garrison taken at Kut, most
 *   of the rank and file died), and the camps of Russia and Austria-Hungary,
 *   where one prisoner in six or seven died.
 * - 1933 and 1939: Germany starved and shot the Soviet prisoners (3.3 of 5.7
 *   million died) and treated the Poles harshly, the Western prisoners by the
 *   Geneva rules; Japan's camps were brutal to all; the Soviet camps harsh.
 * - 1950: North Korea's camps and death marches killed some four in ten of
 *   the Americans taken in 1950–51; China's were harsh.
 */
export const CAPTORS: Partial<Record<ScenarioId, Record<string, Record<string, Treatment>>>> = {
  "1914": { ottoman: { "*": "brutal" }, russia: { "*": "harsh" }, "austria-hungary": { "*": "harsh" } },
  "1933": { germany: { ussr: "brutal", poland: "harsh", "*": "decent" }, japan: { "*": "brutal" }, ussr: { "*": "harsh" } },
  "1939": { germany: { ussr: "brutal", poland: "harsh", "*": "decent" }, japan: { "*": "brutal" }, ussr: { "*": "harsh" } },
  "1950": { "north-korea": { "*": "brutal" }, china: { "*": "harsh" } },
};
