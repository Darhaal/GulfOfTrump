/**
 * Will-to-fight thresholds shared by the war, mobilisation and intentions modules. Kept in a module with no imports so
 * that mobilisation can read them without loading warMeans (warMeans → parliament → figures → advisors → … → mobilisation
 * would otherwise close an import cycle).
 */

/** Below this will to fight, a side's principal weighs asking for terms, about this often a year. */
export const BROKEN = 25;

/**
 * A share of a country's home people in others' hands, its colonies aside (warMeans.ts Reading.people), from which it is
 * collapsing and takes the terms it is given: France signed the armistice of 22 June 1940 with some three-fifths of its
 * European territory to be occupied (en.wikipedia.org/wiki/Armistice_of_22_June_1940), its empire untouched.
 */
export const COLLAPSING = 0.6;
