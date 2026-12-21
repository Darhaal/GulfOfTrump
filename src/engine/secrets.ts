import { ADVISOR_POST, ADVISORS, type AdvisorId } from "./advisors";
import { causeEn, nameIn, reasonIn, titleIn } from "./causes";
import { isSecret } from "./fates";
import { seesFile } from "./files";
import { officialAt } from "./government";
import { policeState } from "./partyLife";
import { leaderOf, samePerson } from "./people";
import { learns, sightOf } from "./portfolio";
import { caseDoer, names, surnameStems, type RepressionCast } from "./repressions";
import type { AppliedChange, Cause, FateKind, GameState, Locale, Localized, MinistryBrief, Official, PersonFate, Tell, TellRole } from "./types";

/**
 * Secret causes and who voices them. What the state does to a person has a cause on the record (engine/causes.ts) that stays
 * secret from the government: it learns it by an inquiry, or when someone who knows it tells it. Three dangers bring it out:
 *
 * - the target's own: a minister against whom a case was opened that did not take him, or at whose post a plot is aimed, comes
 *   to the government and says who is after him and why, as far as he knows;
 * - the ruler's: when a plot against him is afoot or has struck and failed, the security minister reports at once, with the
 *   causes of what his service did on its own authority;
 * - the doer's own: a minister accused of what he did – an inquiry into it, or a case or a plot against him – discloses the
 *   cause to defend himself.
 *
 * How far a target learns he is watched is not a measured figure: it is the reach of the service that watches times the
 * target's own sight (engine/portfolio.ts), cast from the game's dice so the same turn tells the same. No date and no country
 * triggers any of it.
 */

/** How many secrets one minister tells in a turn: the latest; a design bound, so the report stays one paragraph. */
const MAX_TELLS = 3;

const SERVICE: Localized = { en: "the security service", ru: "органы безопасности", uk: "органи безпеки" };
const PLOTTERS: Localized = { en: "the plotters", ru: "заговорщики", uk: "змовники" };

type Threat = { kind: "case" | "file" | "plot" | "inquiry"; by?: string; ref?: string; people: string[]; what: string; cause?: Cause; why?: string };

/** What a minister says of his own danger, in the first person, by what threatens him. */
const THREAT_ME: Record<"case" | "file" | "plot", Localized> = {
  case: { en: "a case is being opened against me", ru: "против меня заводят дело", uk: "проти мене порушують справу" },
  file: { en: "a case is being prepared against me", ru: "против меня готовят дело", uk: "проти мене готують справу" },
  plot: { en: "a plot is aimed at my post", ru: "против моего поста составлен заговор", uk: "проти моєї посади складено змову" },
};

/** What the security minister reports of the ruler's danger. */
const THREAT_RULER: Record<"afoot" | "failed", Localized> = {
  afoot: { en: "a plot against you is under way", ru: "против вас готовится заговор", uk: "проти вас готується змова" },
  failed: { en: "an attempt against you has just failed", ru: "только что провалилась попытка против вас", uk: "щойно провалилася спроба проти вас" },
};
const BEHIND: Localized = { en: "Behind it: {names}.", ru: "За ним: {names}.", uk: "За цим стоять: {names}." };

/** What was done to a person, as a bare noun, so no name or verb has to agree with a sex. */
const DONE: Partial<Record<FateKind, Localized>> = {
  arrested: { en: "arrested", ru: "арест", uk: "арешт" },
  imprisoned: { en: "sentenced and imprisoned", ru: "приговор и тюрьма", uk: "вирок і в'язниця" },
  exiled: { en: "driven abroad", ru: "высылка", uk: "вислання" },
  executed: { en: "executed", ru: "казнь", uk: "страта" },
  killed: { en: "killed", ru: "убийство", uk: "вбивство" },
};

const LEAD: Record<TellRole, Localized> = {
  target: { en: "I warn you: {what}. Who is behind it: {doer}.", ru: "Предупреждаю: {what}. Кто за этим: {doer}.", uk: "Попереджаю: {what}. Хто за цим: {doer}." },
  ruler: { en: "I report at once: {what}.", ru: "Докладываю немедленно: {what}.", uk: "Доповідаю негайно: {what}." },
  doer: { en: "Before I am judged, hear why: {about} – {what}.", ru: "Прежде чем меня судить, выслушайте, почему: {about} – {what}.", uk: "Перш ніж мене судити, вислухайте, чому: {about} – {what}." },
};
const CAUSE: Record<TellRole, Localized> = {
  target: { en: "As far as I know, the cause: {reason}.", ru: "Насколько мне известно, причина: {reason}.", uk: "Наскільки мені відомо, причина: {reason}." },
  ruler: { en: "The cause: {reason}.", ru: "Причина: {reason}.", uk: "Причина: {reason}." },
  doer: { en: "The cause: {reason}.", ru: "Причина: {reason}.", uk: "Причина: {reason}." },
};
const UNKNOWN: Localized = { en: "I do not know why.", ru: "Почему – мне неизвестно.", uk: "Чому – мені невідомо." };
/** The ruler's list of what his security service did on its own authority: one line a person. */
const ABOUT: Localized = { en: "{about} – {what}", ru: "{about} – {what}", uk: "{about} – {what}" };

const fill = (text: string, slots: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, key: string) => slots[key] ?? "");

/**
 * What the minister says in the engine's own words, in the reader's language: composed when it is spoken, so every person is named
 * as that language names them and a title is quoted only where the language has it (engine/causes.ts nameIn, titleIn). A cabinet plot
 * is never quoted by its English title: the interface titles it from its faction and target (components/game/changes.ts), and here
 * it is told by who is behind it and whom it aims at.
 */
export function voiceIn(state: object, tell: Tell, locale: Locale): string {
  const { parts, role } = tell;
  const about = nameIn(state, tell.about, locale);
  const people = (parts.people ?? []).map((n) => nameIn(state, n, locale));
  const title = titleIn(state, tell.cause?.with, locale);
  let what: string;
  let doer: string = SERVICE[locale];
  let behind = "";
  switch (parts.matter) {
    case "case":
    case "file":
      what = THREAT_ME[parts.matter][locale];
      if (people[0]) doer = people[0];
      break;
    case "plot":
      what = THREAT_ME.plot[locale];
      doer = `${PLOTTERS[locale]} – ${people.join(", ")}`;
      break;
    case "afoot":
    case "failed":
      what = THREAT_RULER[parts.matter][locale];
      if (people.length) behind = ` ${fill(BEHIND[locale], { names: people.join(", ") })}`;
      break;
    default: {
      const done = DONE[parts.fate ?? "arrested"]![locale];
      what = role === "ruler" ? fill(ABOUT[locale], { about, what: done }) : done;
    }
  }
  const head = fill(LEAD[role][locale], { doer, what, about });
  const reason = parts.known && (tell.cause || tell.why) ? fill(CAUSE[role][locale], { reason: reasonIn(tell.cause, tell.why, locale, title) }) : UNKNOWN[locale];
  return `${head}${behind} ${reason}`;
}

const posts = (state: Pick<GameState, "officials">, ministry: AdvisorId) => officialAt(state, ADVISOR_POST[ministry]);
const ministryOf = (o: Official): AdvisorId | undefined => ADVISORS.find((a) => ADVISOR_POST[a] === o.post);
const mine = (f: PersonFate, who: string) => Boolean(f.by) && names(f.by!, surnameStems(who));

/** The causes a target of his own danger knows: what he did or stood for himself; a rival's or a doer's reasons only as far as he sees. */
const OWN_DOING: readonly Cause["kind"][] = ["plot", "organisation", "unrest", "objection", "standing", "doubt"];

/** Whether a minister has already told this of a plot in an earlier turn: a plot is reported once, not every turn it stands. */
const heard = (next: Pick<GameState, "chronicle">, t: Tell) =>
  next.chronicle.some((e) => e.briefs?.some((b) => b.tells?.some((x) => x.role === t.role && x.by === t.by && x.about === t.about && x.what === t.what && x.doer === t.doer && x.ref === t.ref)));

type TurnFacts = {
  /** What the turn's cases did. */
  cast: Pick<RepressionCast, "cases" | "inquiries">;
  applied: readonly AppliedChange[];
  turn: number;
  /** Whether the player hears this ministry's minister (engine/reports.ts hearsMinister) and it is open. */
  speaks: (ministry: AdvisorId) => boolean;
};

/**
 * The secrets ministers tell about the turn that was just played, from the state after it. Each is a minister's own, in his
 * voice (`voice`), for the report he gives once the turn is applied (engine/reports.ts).
 */
export function castTells(next: GameState, facts: TurnFacts): { ministry: AdvisorId; tell: Tell }[] {
  const out: { ministry: AdvisorId; tell: Tell }[] = [];
  const reach = policeState(next);
  const threats = new Map<string, Threat[]>();
  const threaten = (name: string, t: Threat) => threats.set(name, [...(threats.get(name) ?? []), t]);

  // A case opened against a minister that did not take him: he knows someone is after him. A plot aimed at his post: he learns of it as far as it has come.
  for (const c of facts.cast.cases) {
    const rec = c.record;
    if (rec.by === "player" || rec.by === "history" || rec.player || !["refused", "blocked", "failed"].includes(rec.result)) continue;
    const m = next.officials?.find((o) => samePerson(o.name, rec.name));
    if (!m) continue;
    threaten(m.name, { kind: "case", by: caseDoer(rec), people: rec.executor ? [rec.executor] : [], what: "a case opened against him", cause: rec.cause, why: rec.why });
  }
  const plots = next.politics?.plots ?? [];
  for (const p of plots) {
    const cab = p.cabinet;
    if (!cab || cab.target === "leader") continue;
    const m = officialAt(next, cab.target);
    if (!m || !samePerson(m.name, cab.targetName) || cab.members.some((n) => samePerson(n, m.name))) continue;
    if (!learns(next, p.strength / 100, sightOf(m), `tell:plot:${p.id}`)) continue;
    const who = cab.members.join(", ");
    threaten(m.name, { kind: "plot", by: `the plotters: ${who}`, people: cab.members, what: "a plot aimed at his post", cause: { kind: "post", with: m.title }, why: causeEn({ kind: "post", with: m.title }) });
  }
  // A case the organs have open against a minister that has not struck: he may see it coming, his own sight against how well the service
  // keeps it (engine/files.ts). A case opened this very turn he has had no time to see.
  for (const f of next.files ?? []) {
    if (f.seen !== undefined || f.turn === next.turn) continue;
    const m = next.officials?.find((o) => samePerson(o.name, f.name));
    if (!m || !seesFile(next, f, m)) continue;
    threaten(m.name, { kind: "file", ref: f.id, by: f.by, people: f.chief ? [f.chief] : [], what: "a case being prepared against him", ...(f.cause ? { cause: f.cause } : {}), ...(f.why ? { why: f.why } : {}) });
  }
  // An inquiry into what a minister did: he is accused of it.
  for (const q of facts.cast.inquiries) {
    const f = next.fates?.find((x) => samePerson(x.name, q.name));
    const doer = f?.by ? next.officials?.find((o) => names(f.by!, surnameStems(o.name))) : undefined;
    if (doer) threaten(doer.name, { kind: "inquiry", people: [], what: `an inquiry into ${q.name}` });
  }

  const add = (ministry: AdvisorId, tell: Tell) => {
    if (!facts.speaks(ministry)) return;
    if (out.some((o) => o.ministry === ministry && o.tell.role === tell.role && samePerson(o.tell.about, tell.about))) return;
    if (out.filter((o) => o.ministry === ministry).length >= MAX_TELLS) return;
    out.push({ ministry, tell });
  };
  /** The secrets this minister holds: what his service did that the government has not learned the cause of, the latest first. */
  const secrets = (m: Official) => [...(next.fates ?? [])].reverse().filter((f) => isSecret(f) && mine(f, m.name));

  // The minister's own danger: he says who is after him and why, as far as he knows; and defends what he did with its cause.
  for (const m of next.officials ?? []) {
    const ministry = ministryOf(m);
    const hers = threats.get(m.name);
    if (!ministry || !hers?.length) continue;
    for (const t of hers) {
      if (t.kind === "inquiry") continue;
      const once = t.kind === "plot" || t.kind === "file";
      // The cause as far as he knows: what he did or stood for himself he knows; a rival's reasons he learns by the reach of those watching and his own sight.
      const known = !t.cause || OWN_DOING.includes(t.cause.kind) || learns(next, reach, sightOf(m), `tell:cause:${m.name}:${t.kind}`);
      const tell: Tell = {
        role: "target",
        by: m.name,
        about: m.name,
        what: t.what,
        why: known ? (t.why ?? "") : "",
        ...(known && t.cause ? { cause: t.cause } : {}),
        ...(t.by ? { doer: t.by } : {}),
        ...(t.ref ? { ref: t.ref } : {}),
        parts: { matter: t.kind as "case" | "file" | "plot", people: t.people, known },
      };
      if (!once || !heard(next, tell)) add(ministry, tell);
    }
    for (const f of secrets(m).slice(0, MAX_TELLS)) {
      const done = DONE[f.fate];
      if (!done) continue;
      add(ministry, { role: "doer", by: m.name, about: f.name, what: f.fate, why: f.why!, ...(f.cause ? { cause: f.cause } : {}), parts: { matter: "done", fate: f.fate, known: true } });
    }
  }

  // The ruler's danger: the security minister reports it at once, and with it the causes of what his service did on its own.
  const chief = (["intelligence", "interior"] as const).map((a) => ({ a, o: posts(next, a) })).find((x) => x.o && facts.speaks(x.a));
  const leader = leaderOf(next, next.player)?.name ?? next.countries[next.player]?.leader ?? "";
  if (chief?.o) {
    const threatened = plots.flatMap((p) => {
      const cab = p.cabinet;
      if (!cab || cab.target !== "leader" || cab.members.some((n) => samePerson(n, chief.o!.name))) return [];
      // A plot not yet uncovered reaches the security minister as far as his service's reach and his own sight carry (as engine/portfolio.ts hiddenPlots).
      return p.known || learns(next, reach, sightOf(chief.o), `tell:ruler:${p.id}`) ? [{ ref: p.id, members: cab.members, how: "afoot" as const }] : [];
    });
    // An attempt that struck and failed this turn is known to the service at once.
    const struck = facts.applied.flatMap((c) => (c.kind === "plot" && c.change === "foiled" && c.cabinet?.target === "leader" ? [{ ref: c.id, members: [] as string[], how: "failed" as const }] : []));
    for (const { ref, members, how } of [...threatened, ...struck]) {
      const cause: Cause = { kind: "seat" };
      const tell: Tell = {
        role: "ruler",
        by: chief.o.name,
        about: leader,
        what: how === "failed" ? "an attempt against you failed" : "a plot against you",
        why: causeEn(cause),
        cause,
        ref,
        ...(members.length ? { doer: `the plotters: ${members.join(", ")}` } : {}),
        parts: { matter: how, ...(members.length ? { people: members } : {}), known: true },
      };
      if (!heard(next, tell)) add(chief.a, tell);
    }
    if (out.some((o) => o.tell.role === "ruler")) {
      for (const f of secrets(chief.o).slice(0, MAX_TELLS)) {
        const done = DONE[f.fate];
        if (!done) continue;
        add(chief.a, { role: "ruler", by: chief.o.name, about: f.name, what: f.fate, why: f.why!, ...(f.cause ? { cause: f.cause } : {}), parts: { matter: "done", fate: f.fate, known: true } });
      }
    }
  }
  return out;
}

/** The briefs of the turn with the secrets in them: a minister who holds one reports, and never quietly. */
export function withTells(briefs: MinistryBrief[], told: { ministry: AdvisorId; tell: Tell }[]): MinistryBrief[] {
  if (!told.length) return briefs;
  const ministries = new Set(told.map((t) => t.ministry));
  const have = new Set(briefs.map((b) => b.ministry));
  const open = (b: MinistryBrief): MinistryBrief => {
    const rest = { ...b };
    delete rest.quiet;
    return { ...rest, tells: told.filter((t) => t.ministry === b.ministry).map((t) => t.tell) };
  };
  return [
    ...briefs.map((b) => (ministries.has(b.ministry) ? open(b) : b)),
    ...[...ministries].filter((m) => !have.has(m)).map((ministry) => open({ ministry, matter: "A secret the minister must tell the government.", directives: [] })),
  ];
}

/** The minister's prompt: what he must tell, why it comes out now, and the engine's own wording of it in the player's language. */
export function tellLines(state: object, tells: readonly Tell[] | undefined, locale: Locale): string[] {
  if (!tells?.length) return [];
  const WHY: Record<TellRole, string> = {
    target: "you are in danger yourself",
    ruler: "the ruler is in danger",
    doer: "you are accused or threatened for what you did, and you defend yourself with its cause",
  };
  return [
    "",
    "YOU MUST TELL THE GOVERNMENT NOW (a secret only you hold; it comes out because of the danger named):",
    ...tells.map((t) => `- ${WHY[t.role]}: about ${t.about} – ${t.what}${t.doer ? `, by ${t.doer}` : ""}${t.why ? `; the cause: ${t.why}` : "; you do not know the cause"}. The engine's own wording of it: «${voiceIn(state, t, locale)}»`),
    "Say it in your own words and manner, with its facts and its cause. Do not shade the cause into another, and do not say you do not know it unless the line says so.",
  ];
}

/** Whether the minister's own words already carry a tell: its wording, or the person it is about (for a target, those after him) named, as written or as the reader's language names them. */
const carried = (state: object, text: string, t: Tell, locale: Locale) => {
  const said = (name: string) => names(text, surnameStems(name)) || names(text, surnameStems(nameIn(state, name, locale)));
  return text.includes(voiceIn(state, t, locale)) || (t.role === "target" ? (t.parts.people ?? []).some(said) : said(t.about));
};

/**
 * The report with the secrets in it: a minister who did not say it leaves the player without the secret, so the engine's own
 * wording goes first. The report stays one paragraph.
 */
export function ensureTold(state: object, text: string, tells: readonly Tell[] | undefined, locale: Locale): string {
  const missing = (tells ?? []).filter((t) => !carried(state, text, t, locale));
  return missing.length ? `${missing.map((t) => voiceIn(state, t, locale)).join(" ")} ${text}`.trim() : text;
}
