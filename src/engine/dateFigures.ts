import { FIGURES } from "./figures.data";
import { knownById } from "./people";
import type { OfficialPost, Person, ScenarioId } from "./types";

// A leaf module: the people of a date without the roles' machinery (engine/figures.ts re-exports figuresOn), so the
// date page lists who a player may start as without loading zod.

/** A person of the portrait data, as a role or an official holds them. */
export const asPerson = (id: string): Person | undefined => {
  const k = knownById(id);
  return k ? { id: k.id, name: k.name.en, gender: k.gender, ...(k.portrait ? { portrait: k.id } : {}) } : undefined;
};

/**
 * Who held a post in a country on a start date, as the portrait data has them
 * (engine/figures.data.ts): the people a player may start as. Each comes with
 * their own portrait or none; those with one first. The generals of a date are
 * the military post's people.
 */
export function figuresOn(date: ScenarioId, country: string, post: OfficialPost): Person[] {
  const people = (FIGURES[date]?.[country]?.[post] ?? []).flatMap((id) => asPerson(id) ?? []);
  return [...people.filter((p) => p.portrait), ...people.filter((p) => !p.portrait)];
}
