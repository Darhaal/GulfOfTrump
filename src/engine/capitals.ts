import { peopleIn } from "./population";
import { distanceKm } from "./provinces";
import type { GameState, MapRegion } from "./types";

/**
 * Where a country is ruled from: the atomic powers' capitals, which their
 * red lines are drawn around (engine/nuclear.ts), and the colonial powers',
 * whose heartland sends the army over the sea to their colonies
 * (engine/warMeans.ts `core`). A leaf module, so both import it.
 */

/** Capitals, [longitude, latitude]: the province nearest is the capital's; any other country's is the province of most output. */
const CAPITALS: Record<string, [number, number]> = {
  ussr: [37.6, 55.75],
  russia: [37.6, 55.75],
  usa: [-77.0, 38.9],
  uk: [-0.1, 51.5],
  france: [2.35, 48.85],
  china: [116.4, 39.9],
  india: [77.2, 28.6],
  pakistan: [73.05, 33.7],
  israel: [35.2, 31.8],
  "north-korea": [125.75, 39.0],
  "south-africa": [28.2, -25.75],
  // The colonial powers whose land overseas could outweigh their own soil in output (Java against Holland).
  netherlands: [4.9, 52.37],
  belgium: [4.35, 50.85],
  portugal: [-9.14, 38.72],
};
/** The capital's province lies within this distance of its city, km. */
const CAPITAL_KM = 300;

/** The capital's province: the one nearest the capital's city, else the one of most output. */
export function capitalOf(state: Pick<GameState, "regions">, tag: string, map: Record<string, MapRegion> | null | undefined): { id?: string; at?: [number, number] } {
  const city = CAPITALS[tag];
  let best: string | undefined;
  let bestKm = Infinity;
  let top: string | undefined;
  let most = -1;
  for (const [id, r] of Object.entries(state.regions)) {
    if (r.owner !== tag) continue;
    const m = map?.[id];
    const out = peopleIn(r, m) * (m?.inc ?? 3000);
    if (out > most || (out === most && top !== undefined && id < top)) {
      most = out;
      top = id;
    }
    if (city && m?.at) {
      const km = distanceKm(city, m.at);
      if (km < bestKm) {
        bestKm = km;
        best = id;
      }
    }
  }
  const id = best && bestKm <= CAPITAL_KM ? best : top;
  return { id, at: (best && bestKm <= CAPITAL_KM ? city : undefined) ?? (id ? map?.[id]?.at : undefined) };
}
