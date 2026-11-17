import type { Localized, OfficialPost } from "./types";

// A leaf module: the cabinet's ids, posts and titles without the advisers' schemas (engine/advisors.ts re-exports
// them), so the date page shows a minister's post without loading zod.

/**
 * The cabinet: the leader's chief of staff and seven ministries the player governs through, in the order the
 * cabinet shows them (ids stay as saves have them: "finance" is the economy). Each minister can
 * be questioned between turns (answers in character and advises; the orders
 * are the player's own, though asked for one a minister drafts up to two for
 * the player to add or not), given standing directives — special operations planned
 * in detail among them — and reports on them after every turn, in a request
 * of its own once the turn is played (engine/reports.ts). Asked to, the
 * economy minister proposes a whole budget (engine/budgetAdvice.ts) and the
 * science minister a research split (engine/advice.ts); the player applies
 * each or not. The turn's game master sees the directives, not the
 * conversations.
 */
export const STANDARD_MINISTRIES = ["chief", "foreign", "interior", "military", "intelligence", "finance", "industry", "science"] as const;
/**
 * Places for ministries the government creates in play (engine/ministries.ts):
 * eleven, so the cabinet may hold twelve ministries whichever it closed – the
 * chief of staff's office is never closed. The same ids are posts (OFFICIAL_POSTS).
 */
export const NEW_MINISTRIES = ["m1", "m2", "m3", "m4", "m5", "m6", "m7", "m8", "m9", "m10", "m11"] as const;
export type NewMinistryId = (typeof NEW_MINISTRIES)[number];
/** The same value for every new ministry's place, for the tables kept by ministry. */
export const forNew = <T,>(value: T) => Object.fromEntries(NEW_MINISTRIES.map((m) => [m, value])) as Record<NewMinistryId, T>;
export type StandardMinistry = (typeof STANDARD_MINISTRIES)[number];
// The head of the space programme (engine/space.ts) sits after the standard ministries, and only while the government runs one (cabinetAdvisors).
export const ADVISORS = [...STANDARD_MINISTRIES, "space", ...NEW_MINISTRIES] as const;
export type AdvisorId = (typeof ADVISORS)[number];

/** The post each minister of the cabinet holds. */
export const ADVISOR_POST: Record<AdvisorId, OfficialPost> = {
  chief: "chief",
  foreign: "foreign",
  interior: "interior",
  military: "military",
  intelligence: "intelligence",
  finance: "finance",
  industry: "industry",
  science: "science",
  space: "space",
  ...(Object.fromEntries(NEW_MINISTRIES.map((m) => [m, m])) as Record<NewMinistryId, NewMinistryId>),
};

/** A new ministry's name until the government's own (engine/ministries.ts) is read. */
const NEW_TITLE: Localized = { ru: "Новое министерство", uk: "Нове міністерство", en: "New ministry" };

/** The standard ministries' names; a new one's is its own (`ministryTitle`, engine/ministries.ts). */
export const ADVISOR_TITLES: Record<AdvisorId, Localized> = {
  chief: { ru: "Глава администрации", uk: "Глава адміністрації", en: "Chief of Staff" },
  military: { ru: "Начальник генштаба", uk: "Начальник генштабу", en: "Chief of the General Staff" },
  finance: { ru: "Министр экономики", uk: "Міністр економіки", en: "Minister of the Economy" },
  industry: { ru: "Министр промышленности", uk: "Міністр промисловості", en: "Minister of Industry" },
  foreign: { ru: "Министр иностранных дел", uk: "Міністр закордонних справ", en: "Foreign Minister" },
  interior: { ru: "Министр внутренних дел", uk: "Міністр внутрішніх справ", en: "Minister of the Interior" },
  intelligence: { ru: "Глава разведки", uk: "Голова розвідки", en: "Head of Intelligence" },
  science: { ru: "Министр науки", uk: "Міністр науки", en: "Minister of Science" },
  space: { ru: "Глава космической программы", uk: "Голова космічної програми", en: "Head of the Space Programme" },
  ...forNew(NEW_TITLE),
};
