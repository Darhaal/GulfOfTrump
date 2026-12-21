/**
 * Who borders whom by land, kept by a map's record of its provinces (engine/provinces.ts buildMapIndex keeps it), and the
 * landmasses that joins. A leaf, so engine/colonialLand.ts reads it without engine/provinces.ts's imports.
 */
const NEIGHBOURS = new WeakMap<object, Record<string, string[]>>();

/** Who borders whom, found by a map's record of its provinces: a reader given only the provinces (engine/warMeans.ts readState) still sees where a front runs along a holder's land. */
export const neighboursOf = (regions: object): Record<string, string[]> | undefined => NEIGHBOURS.get(regions);

export function keepNeighbours(regions: object, neighbours: Record<string, string[]>): void {
  NEIGHBOURS.set(regions, neighbours);
}

/** Each map's landmasses, found once. */
const MASSES = new WeakMap<object, Map<string, number>>();

/** The landmass each province lies on – the provinces joined to it by land, numbered; none without the map's neighbours. */
export function landmassesOf(regions: object): Map<string, number> | undefined {
  const near = NEIGHBOURS.get(regions);
  if (!near) return undefined;
  let mass = MASSES.get(near);
  if (mass) return mass;
  mass = new Map();
  let n = 0;
  for (const start of Object.keys(near)) {
    if (mass.has(start)) continue;
    n += 1;
    mass.set(start, n);
    const queue = [start];
    while (queue.length) {
      const x = queue.pop()!;
      for (const y of near[x] ?? []) {
        if (mass.has(y)) continue;
        mass.set(y, n);
        queue.push(y);
      }
    }
  }
  MASSES.set(near, mass);
  return mass;
}
