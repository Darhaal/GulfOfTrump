/**
 * Will-to-fight thresholds shared by the war, mobilisation and intentions modules. Kept in a module with no imports so
 * that mobilisation can read them without loading warMeans (warMeans → parliament → figures → advisors → … → mobilisation
 * would otherwise close an import cycle).
 */

/** Below this will to fight, a side's principal weighs asking for terms, about this often a year. */
export const BROKEN = 25;
