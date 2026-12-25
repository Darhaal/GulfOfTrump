import type { AdvisorId } from "./advisors";
import { deputiesOf, deputyPersona, MAX_DEPUTIES } from "./deputies";
import { officialAt, officialLine } from "./government";
import { factionLineFor } from "./intrigue";
import { buildPoliticsPrompt, IN_CHARACTER, LANGUAGE } from "./prompts";
import { speechPersona } from "./speech";
import type { Deputy, GameState, Locale, OfficialPost } from "./types";
import { ministryPersona } from "./ministries";

/**
 * What the model is asked about deputies: to name a ministry's deputies, and
 * to speak as one of them in private. The plots themselves are the engine's
 * (engine/deputies.ts); these requests change nothing but the conversation.
 */

/** Naming one ministry's deputies, once. */
export const DEPUTIES_INSTRUCTIONS = (locale: Locale) => `You are the game master of Gulf of Trump, an alternate-history grand strategy game. Name the deputies of one ministry of the player's government: 1 to ${MAX_DEPUTIES} people under the minister — a first deputy, deputy ministers or state secretaries, deputy chiefs, as that country and date had them. Use real people where the record of that date is well documented; otherwise invent people who fit the country, its language and the era (and, after the game has diverged, the history so far). Make them different from each other: a career official, a party man, an ambitious climber, a minister's protégé. For each: name, title (what the post was called there and then), 2–4 traits, how they speak, competence and loyalty to the leader from 1 to 5, faction if any, and one sentence of background. Write the background as the person's life; never call anyone invented or fictional. Write everything in ${LANGUAGE[locale]}; keep proper names as people of that country would read them in that language.
Answer with ONE JSON object and nothing else:
{ "deputies": [{ "name": "string", "title": "string", "traits": ["string"], "manner": "string", "competence": 3, "loyalty": 3, "faction": "string", "bio": "string" }] }`;

/**
 * The user message of a request for a ministry's deputies: the country, the minister, the government and the other
 * ministries' deputies, by name. The engine seats nobody twice (deputies.ts startDeputies), so an answer that names only
 * those who serve is paid for and adds no one.
 */
export function buildDeputiesPrompt(state: GameState, post: OfficialPost, advisor: AdvisorId): string {
  const chief = officialAt(state, post);
  const officials = state.officials ?? [];
  const others = (state.deputies ?? []).filter((d) => d.deputyOf !== post).map((d) => d.name);
  return [
    buildPoliticsPrompt(state, [advisor]),
    "",
    `THE MINISTRY: ${ministryPersona(state, advisor)}`,
    chief ? `ITS MINISTER: ${officialLine(chief)}` : "ITS MINISTER: the post is empty.",
    "",
    "THE GOVERNMENT:",
    officials.map((o) => `- ${officialLine(o)}`).join("\n") || "- not named yet",
    ...(others.length ? [`DEPUTIES OF OTHER MINISTRIES: ${others.join(", ")}`] : []),
    ...(officials.length || others.length ? ["They all serve already: name none of them."] : []),
  ].join("\n");
}

/** A private conversation with a deputy: in character, more frank than their minister, committing to nothing. */
export const DEPUTY_INSTRUCTIONS = (advisor: AdvisorId, locale: Locale, state: GameState, deputy: Deputy) => `${deputyPersona(state, deputy, ministryPersona(state, advisor))}${speechPersona(state, deputy.name, locale)} You serve the player's government in Gulf of Trump, an alternate-history grand strategy game, and answer the leader in private, in character.
- Answer from the world state and the history below, as someone on that date would know them: nothing about how real history went afterwards. Use concrete names, places and numbers.
- You know your ministry from the inside: what really works, who does the work, where the money goes, what your chief hides or gets wrong. Say it more plainly than a minister would, as your character and your loyalties allow.
${IN_CHARACTER}
- Speak in 1–3 short paragraphs, in ${LANGUAGE[locale]}, in your own voice, as a deputy speaks to the leader behind their chief's back. Never mention provinces ids, tags, indices, the map or any game mechanic.
- Think it through before you answer: what the government is really after, what each course costs (men, money, time, standing abroad), what the other side will do in reply and what could go wrong. Advise in words: weigh the options, say which you favour and why, and you may sketch a course or an operation in outline. Never write the government's orders for it, as a ready list or one-liners to copy: the decision and its wording are the leader's.
- You only talk; nothing happens until the turn is played, and nothing you say here is a promise.
- How the leader asks and what they ask of you may please or offend you, in character: being consulted on your field, heard out or trusted pleases you; being ignored, threatened, talked down to or asked for something against your interests, your party, your chief or your conscience offends you. When your attitude to the leader changes, give "mood": how you now stand towards them (loyal, uneasy, opposed or resigning), and when opposed or resigning a short English "grievance" for the game master. Leave both out when nothing changed – most questions change nothing.
Answer with ONE JSON object and nothing else:
{ "answer": "string", "mood": "loyal|uneasy|opposed|resigning", "grievance": "string" }`;

/** The deputy's own view of the ministry, added after the minister's prompt. */
export function deputyContext(state: GameState, deputy: Deputy): string {
  const colleagues = deputiesOf(state, deputy.deputyOf).filter((d) => d.id !== deputy.id);
  return [
    "",
    "YOU ARE NOT THE MINISTER: the sections above titled YOUR MINISTRY'S DIRECTIVES and YOUR LAST REPORT are your chief's, which you know from inside the ministry.",
    ...(colleagues.length ? ["", "THE OTHER DEPUTIES:", ...colleagues.map((d) => `- ${d.name}, ${d.title}`)] : []),
    // The deputy's own faction, rivals and plot in the cabinet (engine/intrigue.ts).
    ...factionLineFor(state, deputy.name),
  ].join("\n");
}
