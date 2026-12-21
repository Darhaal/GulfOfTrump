import { z } from "zod";
import { ADVISOR_POST, ADVISOR_TITLES, ADVISORS } from "./advisors";
import { dealInterests, interestsLine } from "./interests";
import { dressOfficial, placeholderName, samePerson, seatOf, syncRulers, type Seat } from "./people";
import { en, traitsOf, unfictional } from "./text";
import { describeCabinetShape, newMinistry } from "./ministries";
import type { AppliedChange, Gender, GameState, Locale, Localized, Official, OfficialPost, Text } from "./types";
import { OFFICIAL_POSTS } from "./types";
import { yearOf } from "./calendar";

/**
 * The people of the player's government: the head of state and of
 * government, the leader's chief of staff, the ministers the cabinet talks
 * to (the economy and industry among them), the head of intelligence and
 * the central banker. Each has a name,
 * traits, a manner of speaking, competence and loyalty (1–5) and maybe a
 * faction. The game master first names them for the country and date; the
 * player appoints and dismisses them between turns (the turn then judges
 * what it did); turns can also take them away — resignations, deaths,
 * arrests, defections.
 */

const shortText = z.string().trim().max(300);
const traits = z.array(z.string().trim().min(1).max(60)).max(5).catch([]).default([]);
const score = z.number().finite().catch(3).default(3);

const person = z.object({
  name: shortText.min(1),
  traits,
  manner: shortText.default(""),
  competence: score,
  loyalty: score,
  faction: shortText.optional(),
  bio: z.string().trim().max(500).optional(),
  gender: z.enum(["male", "female"]).optional().catch(undefined),
});

/** The government as the game master first describes it. */
export const OfficialsSetupSchema = z.object({
  officials: z.array(person.extend({ post: z.enum(OFFICIAL_POSTS), title: shortText.min(1) })).min(3).max(12),
});

/** Candidates for a post, for the appointment dialog. */
export const CandidatesSchema = z.object({
  candidates: z
    .array(person.extend({ background: shortText.default(""), pros: z.array(shortText).max(4).catch([]).default([]), cons: z.array(shortText).max(4).catch([]).default([]) }))
    .min(1)
    .max(5),
});
export type Candidate = z.infer<typeof CandidatesSchema>["candidates"][number];

export const OFFICIAL_CHANGES = ["appointed", "resigned", "dismissed", "died", "arrested", "fled", "retitled"] as const;

/** A turn's changes to the government by events (merged into OutcomeSchema as `officials`). */
export const officialsField = z
  .array(
    person.partial().extend({
      post: z.enum(OFFICIAL_POSTS),
      name: shortText.min(1),
      title: shortText.optional(),
      change: z.enum(OFFICIAL_CHANGES).catch("appointed").default("appointed"),
      note: shortText.default(""),
      /** Who arrested or removed them: an arrest without it does not stand (engine/fates.ts BY_SOMEONE). */
      by: shortText.optional(),
    }),
  )
  // A coup or a purge changes many posts at once; an answer with more is cut to fit, not refused (engine/json.ts fitAnswer).
  .max(12)
  .default([]);

// The post each minister of the cabinet holds lives with the ministers (engine/advisors.ts), kept here for its many readers.
export { ADVISOR_POST } from "./advisors";

/** What a post is called when the game gave it no title of its own: the cabinet's titles for the ministries. */
export const POST_TITLES = {
  head: { ru: "Глава государства", uk: "Глава держави", en: "Head of State" },
  government: { ru: "Глава правительства", uk: "Глава уряду", en: "Head of Government" },
  bank: { ru: "Председатель центрального банка", uk: "Голова центрального банку", en: "Governor of the Central Bank" },
  ...Object.fromEntries(ADVISORS.map((a) => [ADVISOR_POST[a], ADVISOR_TITLES[a]])),
} as Record<OfficialPost, Localized>;

/** No title at all, or only the post's id (appointing to an empty post used to store it, so a cabinet showed "chief"). */
const untitled = (title: string | undefined, post: OfficialPost) => !title?.trim() || title.trim().toLowerCase() === post;

/**
 * The title an official holds, or the post's usual one in the reader's language when the game named none: both through
 * the reader's `text`, which shows a title the game master gave in the reader's language (engine/givenNames.ts).
 */
export function officialTitle(o: Pick<Official, "post" | "title">, text: (title: Text) => string): string {
  return untitled(o.title, o.post) ? text(POST_TITLES[o.post]) : text(o.title);
}

const clampScore = (v: number) => Math.min(5, Math.max(1, Math.round(v)));


/** A title as written, or nothing when it is empty or only a post's id ("chief"), as older saves could keep. */
export function realTitle(title: string | undefined): string | undefined {
  const t = title?.trim();
  return t && !(OFFICIAL_POSTS as readonly string[]).includes(t) ? t : undefined;
}

/**
 * The language the government's titles are written in – the interface's when
 * the game master named them: Ukrainian by its own letters, Russian by
 * Cyrillic, else English.
 */
function titlesLocale(state: Pick<GameState, "officials" | "deputies">): Locale {
  const all = [...(state.officials ?? []).map((o) => o.title), ...(state.deputies ?? []).map((d) => d.title)].join(" ");
  if (/[іїєґІЇЄҐ]/.test(all)) return "uk";
  if (/[а-яёА-ЯЁ]/.test(all)) return "ru";
  return "en";
}

/**
 * What a post is called now: its holder's title; else the one it had when it
 * was last filled or left – this turn's appointments and the cabinet's moves,
 * then the chronicle, newest first; else the post's own name in the
 * government's language. Never a post's id.
 */
export function postTitle(state: Pick<GameState, "officials" | "deputies" | "personnel" | "cabinet" | "chronicle" | "cabinetShape">, post: OfficialPost, locale?: Locale): string {
  const held = realTitle(officialAt(state, post)?.title);
  if (held) return held;
  // A ministry the government created goes by its own name until its minister has a title of their own.
  const created = newMinistry(state, post);
  if (created) return created.names?.[locale ?? titlesLocale(state)] ?? created.name;
  for (const p of [...(state.personnel ?? [])].reverse()) if (p.post === post && realTitle(p.title)) return realTitle(p.title)!;
  for (const m of [...(state.cabinet?.moves ?? [])].reverse()) for (const o of m.removed ?? []) if (o.post === post && realTitle(o.title)) return realTitle(o.title)!;
  for (let i = (state.chronicle?.length ?? 0) - 1; i >= 0; i--) {
    for (const c of state.chronicle[i].applied ?? []) if (c.kind === "official" && c.post === post && realTitle(c.title)) return realTitle(c.title)!;
  }
  return POST_TITLES[post][locale ?? titlesLocale(state)];
}

function official(raw: z.infer<typeof person> & { post: OfficialPost; title: string }, since: string): Official {
  return {
    post: raw.post,
    title: raw.title,
    name: raw.name,
    traits: traitsOf(raw.traits),
    manner: raw.manner,
    competence: clampScore(raw.competence),
    loyalty: clampScore(raw.loyalty),
    ...(raw.faction ? { faction: raw.faction } : {}),
    ...(raw.bio && unfictional(raw.bio) ? { bio: unfictional(raw.bio) } : {}),
    ...(raw.gender ? { gender: raw.gender } : {}),
    since,
  };
}


/** The posts that lead: whoever holds them is the country's leader line. */
const LEADING: OfficialPost[] = ["head", "government"];

/**
 * After a change at the top, the player's leader line is the cabinet's:
 * "President X; Prime Minister Y", read again into people.
 */
function retitlePlayer(state: GameState, replaced?: { post: OfficialPost; name: string }): GameState {
  const top = LEADING.flatMap((post) => state.officials?.filter((o) => o.post === post) ?? []);
  const player = state.countries[state.player];
  if (!top.length || !player) return state;
  // The ruler goes first: whoever led before, if still at the top, or whoever now holds the post they held —
  // a president named in the president's place leads; a new ceremonial head under a ruling premier does not.
  const lead = player.rulers?.people[player.rulers.lead];
  let ruling: Official | undefined;
  if (lead) {
    ruling = top.find((o) => samePerson(o.name, lead.name));
    if (!ruling && replaced && samePerson(replaced.name, lead.name)) ruling = top.find((o) => o.post === replaced.post);
    // The ruler holds neither top post (a premier over a Presidium's chairman the cabinet calls head): the line stays.
    if (!ruling) return state;
  }
  const ordered = ruling ? [ruling, ...top.filter((o) => o !== ruling)] : top;
  const line = ordered.map((o) => (untitled(o.title, o.post) ? o.name : `${o.title} ${o.name}`)).join("; ");
  if (player.leader === line) return state;
  const next = { ...state, countries: { ...state.countries, [state.player]: { ...player, leader: line } } };
  syncRulers(next);
  return next;
}

/** The cabinet with someone on a post: whoever held it leaves, and so does the newcomer's old post — one person, one post. */
function seat(officials: Official[] | undefined, taken: Official): Official[] {
  return [...(officials ?? []).filter((o) => o.post !== taken.post && !samePerson(o.name, taken.name)), taken].sort((a, b) => OFFICIAL_POSTS.indexOf(a.post) - OFFICIAL_POSTS.indexOf(b.post));
}

/**
 * A deputy named to a post — even the top one — leaves the deputies and comes
 * as who they are: their sex, their portrait, their traits if the naming gave
 * none. `deputies` is the list without them, when one was taken.
 */
function fromDeputies(state: Pick<GameState, "deputies">, taken: Official): { taken: Official; deputies?: GameState["deputies"] } {
  const deputy = state.deputies?.find((d) => samePerson(d.name, taken.name));
  if (!deputy) return { taken };
  return {
    taken: {
      ...taken,
      ...(deputy.gender ? { gender: deputy.gender } : {}),
      ...(deputy.portrait ? { portrait: deputy.portrait } : {}),
      ...(taken.traits.length ? {} : { traits: deputy.traits }),
    },
    deputies: state.deputies!.filter((d) => d !== deputy),
  };
}

/**
 * The government as first described, one person per post, in the order of
 * OFFICIAL_POSTS. A post the game master filled with no name ("Officeholder
 * not verified", «вакансия») is left vacant rather than given to a placeholder.
 */
export function startOfficials(raw: z.infer<typeof OfficialsSetupSchema>, date: string, seat?: Seat): Official[] {
  const byPost = new Map<OfficialPost, Official>();
  for (const o of raw.officials) if (!byPost.has(o.post) && !placeholderName(o.name)) byPost.set(o.post, dressOfficial(official(o, date), yearOf(date), seat));
  return OFFICIAL_POSTS.flatMap((p) => (byPost.has(p) ? [byPost.get(p)!] : []));
}

export const officialAt = (state: Pick<GameState, "officials">, post: OfficialPost) => state.officials?.find((o) => o.post === post);

/**
 * The player appoints someone to a post: the person takes it now, and the
 * change waits in `personnel` for the next turn, whose game master judges
 * what it does (and whom it angers).
 */
export function appoint(state: GameState, post: OfficialPost, person: Omit<Official, "post" | "since" | "title"> & { title?: string; gender?: Gender }, note = "", now = new Date()): GameState {
  const before = officialAt(state, post);
  // A post left empty keeps its name: the title it last had, never its id.
  const title = realTitle(person.title) ?? postTitle(state, post);
  const next: Official = {
    post,
    title,
    name: person.name.trim(),
    traits: traitsOf(person.traits),
    manner: person.manner,
    competence: clampScore(person.competence),
    loyalty: clampScore(person.loyalty),
    ...(person.faction ? { faction: person.faction } : {}),
    ...(person.bio && unfictional(person.bio) ? { bio: unfictional(person.bio) } : {}),
    ...(person.gender ? { gender: person.gender } : {}),
    since: state.date,
  };
  const interests = dealInterests(state, next);
  if (interests) next.interests = interests;
  const { taken, deputies } = fromDeputies(state, dressOfficial(next, yearOf(state.date), seatOf(state)));
  const officials = seat(state.officials, taken);
  const appointed: GameState = {
    ...state,
    officials,
    ...(deputies ? { deputies } : {}),
    personnel: [...(state.personnel ?? []), { date: state.date, post, title, ...(before ? { from: before.name } : {}), to: next.name, ...(note ? { note } : {}) }],
    updatedAt: now.toISOString(),
  };
  return LEADING.includes(post) ? retitlePlayer(appointed, before ? { post, name: before.name } : undefined) : appointed;
}

/** The longest title the player may give a post. */
export const TITLE_CHARS = 120;

/**
 * The player renames a post between turns, its holder kept: "the chief of
 * staff is now the Commander-in-Chief". It waits in `personnel` for the next
 * game master like an appointment. Nothing when the post is empty or the
 * title is not a new one.
 */
export function retitle(state: GameState, post: OfficialPost, title: string, now = new Date()): GameState {
  const holder = officialAt(state, post);
  const next = realTitle(title.replace(/\s+/g, " ").slice(0, TITLE_CHARS));
  if (!holder || !next || next === holder.title) return state;
  const renamed: GameState = {
    ...state,
    officials: (state.officials ?? []).map((o) => (o === holder ? { ...o, title: next } : o)),
    personnel: [...(state.personnel ?? []), { date: state.date, post, title: next, to: holder.name, renamed: holder.title }],
    updatedAt: now.toISOString(),
  };
  return LEADING.includes(post) ? retitlePlayer(renamed) : renamed;
}

/** A turn's changes to the government: someone leaves a post, someone takes it. */
export function applyOfficials(next: GameState, changes: z.infer<typeof officialsField>, ctx: { to: string }, applied: AppliedChange[]): void {
  for (const c of changes) {
    const before = officialAt(next, c.post);
    // The post renamed, its holder kept: "the chief of staff is to be called Commander-in-Chief" (an order, an act, an event).
    const title = realTitle(c.title);
    if ((c.change === "retitled" || c.change === "appointed") && before && samePerson(before.name, c.name)) {
      if (!title || title === before.title) continue;
      next.officials = (next.officials ?? []).map((o) => (o === before ? { ...o, title } : o));
      applied.push({ kind: "official", post: c.post, title, name: before.name, change: "retitled", from: before.title });
      if (LEADING.includes(c.post)) Object.assign(next, { countries: retitlePlayer(next).countries });
      continue;
    }
    if (c.change === "retitled") continue;
    if (c.change === "appointed") {
      // No one is seated under a placeholder; the holder, if any, leaves only by a change of their own.
      if (placeholderName(c.name)) continue;
      const taken: Official = {
        post: c.post,
        title: title ?? postTitle(next, c.post),
        name: c.name,
        traits: traitsOf(c.traits ?? []),
        manner: c.manner ?? "",
        competence: clampScore(c.competence ?? 3),
        loyalty: clampScore(c.loyalty ?? 3),
        ...(c.faction ? { faction: c.faction } : {}),
        ...(c.gender ? { gender: c.gender } : {}),
        since: ctx.to,
      };
      const interests = dealInterests(next, taken);
      if (interests) taken.interests = interests;
      const seated = fromDeputies(next, dressOfficial(taken, yearOf(ctx.to), seatOf(next)));
      next.officials = seat(next.officials, seated.taken);
      if (seated.deputies) next.deputies = seated.deputies;
      applied.push({ kind: "official", post: c.post, title: taken.title, name: c.name, change: "appointed" });
      if (LEADING.includes(c.post)) Object.assign(next, { countries: retitlePlayer(next, before ? { post: c.post, name: before.name } : undefined).countries });
    } else if (before && before.name === c.name) {
      // An arrest is someone's act: one the story names no one for does not stand, and the minister keeps the post.
      if (c.change === "arrested" && !c.by) continue;
      // The post stays empty until someone is named; the cabinet falls back to a deputy.
      next.officials = (next.officials ?? []).filter((o) => o.post !== c.post);
      applied.push({ kind: "official", post: c.post, title: before.title, name: c.name, change: c.change, ...(c.by ? { by: c.by } : {}), ...(c.note ? { why: c.note } : {}) });
    }
  }
}

const MOOD_EN = { loyal: "content", uneasy: "uneasy, warned the government", opposed: "objected to the government's course", resigning: "threatened to resign" } as const;

/** The government as the model reads it, and the player's appointments since the last turn. */
export function describeOfficials(state: Pick<GameState, "officials" | "personnel" | "cabinetShape">): string[] {
  const lines: string[] = [...describeCabinetShape(state)];
  if (state.officials?.length) {
    lines.push("", "THE PLAYER'S GOVERNMENT (post | title | name | traits | manner | competence 1-5 | loyalty 1-5 | faction):");
    for (const o of state.officials) {
      lines.push(`- ${o.post} | ${officialTitle(o, en)} | ${o.name} | ${o.traits.join(", ") || "-"} | ${o.manner || "-"} | ${o.competence} | ${o.loyalty} | ${o.faction ?? "-"}`);
      const interests = interestsLine(o);
      if (interests) lines.push(`    interests: ${interests}`);
      if (o.mood && o.mood.stance !== "loyal") lines.push(`    after the last turn: ${MOOD_EN[o.mood.stance]}${o.mood.grievance ? ` — ${o.mood.grievance}` : ""}`);
    }
  }
  if (state.personnel?.length) {
    lines.push("", "APPOINTMENTS BY THE GOVERNMENT SINCE THE LAST TURN (they have happened; judge what they bring):");
    for (const p of state.personnel)
      lines.push(p.renamed ? `- ${p.date}: the post "${p.renamed}" renamed "${p.title}", ${p.to} keeping it` : `- ${p.date}: ${officialTitle(p, en)}: ${p.from ? `${p.from} replaced by ` : ""}${p.to}${p.note ? ` (${p.note})` : ""}`);
  }
  return lines;
}

/** One person in a line, for a minister's own prompt. */
export const officialLine = (o: Official) =>
  `${o.name}, ${officialTitle(o, en)}${o.faction ? ` (${o.faction})` : ""}; traits: ${o.traits.join(", ") || "—"}; manner: ${o.manner || "—"}; competence ${o.competence}/5, loyalty ${o.loyalty}/5`;
