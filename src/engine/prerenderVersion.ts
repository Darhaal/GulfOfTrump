import { z } from "zod";
import { ArmyOrganisationSchema } from "./army";
import { BioSchema } from "./bios";
import { DeputiesSetupSchema } from "./deputies";
import { GovernmentSetupSchema } from "./prerender";
import { FORCES_INSTRUCTIONS, GOVERNMENT_INSTRUCTIONS, PEOPLE_INSTRUCTIONS, THREE_LANGUAGES } from "./setupBatch";
import { SpeechSchema } from "./speech";

/**
 * What a prerendered start was made under (engine/prerender.ts): a
 * fingerprint of the start requests' schemas – the politics and the cabinet,
 * the army, the deputies, the biography and the way of speaking – and one of
 * their instructions. Each file carries both. tests/prerender.test.ts fails
 * when the schemas are no longer those a file was made under: its answers
 * may no longer read, so it is made again (scripts/prerender.mjs), or, where
 * the change keeps old answers reading the same, restamped (--restamp). The
 * instructions' fingerprint only tells which files an older wording wrote.
 * Kept apart from engine/prerender.ts, which the browser loads: the
 * instructions are server-side text.
 */

/** FNV-1a over UTF-16 code units, 32 bits, as 8 hex digits: a fingerprint, not a secret. */
function fingerprint(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

/**
 * The schemas the start's answers are read by, each as JSON Schema. Of a biography only its text: the people request
 * reads that alone (engine/setupBatch.ts), the notes come with the lazy request (engine/bios.ts).
 */
const START_SCHEMAS = {
  government: GovernmentSetupSchema,
  army: ArmyOrganisationSchema,
  deputies: DeputiesSetupSchema,
  bio: BioSchema.pick({ bio: true }),
  speech: SpeechSchema,
};

export function schemasFingerprint(): string {
  return fingerprint(JSON.stringify(Object.entries(START_SCHEMAS).map(([name, schema]) => [name, z.toJSONSchema(schema, { unrepresentable: "any" })])));
}

export function promptsFingerprint(): string {
  return fingerprint([GOVERNMENT_INSTRUCTIONS("en"), FORCES_INSTRUCTIONS("en"), PEOPLE_INSTRUCTIONS("en", "START", "DATE"), THREE_LANGUAGES].join("\n"));
}

/**
 * Where a prerendered file stands against today's requests: made under them
 * ("current"); under today's schemas but an older wording of the instructions
 * ("older wording" – its answers read the same, so it stays, its stamp saying
 * which wording wrote it); or under other schemas ("other schemas" – made
 * again or restamped, and tests/prerender.test.ts fails until then).
 */
export type PrerenderStanding = "current" | "older wording" | "other schemas";

export function prerenderStanding(file: { schemas: string; prompts: string }, today = { schemas: schemasFingerprint(), prompts: promptsFingerprint() }): PrerenderStanding {
  if (file.schemas !== today.schemas) return "other schemas";
  return file.prompts === today.prompts ? "current" : "older wording";
}
