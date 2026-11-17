import { z } from "zod";

/**
 * The game master's word on a period's losses, as the outcome's schema reads
 * it (engine/outcome.ts OutcomeSchema). Apart from engine/population.ts, so a
 * page that reads people – the map, its overlays – does not carry zod.
 */

const tag = z.string().trim().min(1).max(80);

/** A period's losses for one country (merged into OutcomeSchema as `population`). */
export const populationField = z
  .array(
    z.object({
      country: tag,
      /** Thousands dead beyond the normal: soldiers and civilians, famine, epidemics, repression. */
      deaths: z.number().finite().min(0).catch(0).default(0),
      /** Thousands who fled or were deported. */
      refugees: z.number().finite().min(0).catch(0).default(0),
      /** Where the refugees went, if to one country. */
      to: tag.optional(),
      cause: z.string().trim().max(160).default(""),
    }),
  )
  .max(16)
  .default([]);

export type PopulationChange = z.infer<typeof populationField>[number];
