import { en } from "./text";
import { VOID_REASONS } from "./warWord";
import type { AppliedChange, GameState, MapRegion, RepublicChange } from "./types";

/**
 * New first, then standing (docs/master-and-engine-plan.md, idea 5): every request of a turn opens with what changed
 * when the last period closed – the engine's applied changes of the last turn (`ChronicleEntry.applied`): wars begun,
 * joined and ended, land taken, blocs, governments, coups, protests – so the master builds this period on the newest
 * situation and does not retell what lasts as news; the news it told is named by title, so a standing situation (talks or a
 * mediation under way, a warning repeated) is not told again. Everything else in the message is standing.
 */

/** Lines kept at most: the block is a pointer to the situation, the sections below carry the figures. */
const LINES = 14;
/** Provinces named on one line of land changing hands. */
const PLACES = 3;
/** The last period's news named by title, and the longest title kept: enough to know what was told, not to retell it. */
const NEWS = 8;
const TITLE = 100;

type Land = Extract<AppliedChange, { kind: "annex" | "occupy" | "liberate" | "contest" }>;

const LAND_VERB: Record<Land["kind"], string> = {
  occupy: "occupied",
  annex: "annexed",
  liberate: "freed",
  contest: "contested",
};

/** A union republic's step that changes the map or the union (engine/republics.ts); the centre's offers and reforms stay in UNIONS. */
const REPUBLIC_WORDS: Partial<Record<RepublicChange, string>> = {
  sovereignty: "declared its sovereignty",
  declared: "declared independence",
  withdrawn: "withdrew its declaration",
  released: "was let go",
  crackdown: "met the centre's crackdown",
  signed: "signed the union treaty",
  refused: "refused the union treaty",
  left: "left the union",
};

/** One line for each change that counts, land grouped by who took it from whom; nothing for the books' own figures. */
function changeLines(state: GameState, applied: AppliedChange[], regions: Record<string, MapRegion> | null): string[] {
  const name = (tag: string) => en(state.countries[tag]?.name) || tag;
  const place = (id: string) => regions?.[id]?.name ?? id;
  const party = (id: string) => state.politics?.parties.find((p) => p.id === id)?.name ?? id;
  const lines: string[] = [];
  const land = new Map<string, { kind: Land["kind"]; by: string; from: string; regions: string[] }>();
  for (const c of applied) {
    switch (c.kind) {
      case "war":
        // The sides as the engine began it: the attacker first (engine/annals.ts annalsOf reads them the same way).
        lines.push(`war began: ${en(c.name)}${c.sides && c.sides.length > 1 ? ` (${name(c.sides[0])} against ${c.sides.slice(1).map(name).join(", ")})` : ""}`);
        break;
      case "enter":
        lines.push(`${name(c.country)} entered ${en(c.name)} on the ${c.side === "attackers" ? "attackers'" : "defenders'"} side`);
        break;
      case "peace":
        lines.push(`${en(c.name)} ended${c.frozen ? ", frozen on the line held" : " in a peace"}`);
        break;
      case "truce":
        if (!c.prolonged) lines.push(`ceasefire in ${en(c.name)} until ${c.until}`);
        break;
      case "truce-ended":
        lines.push(`the ceasefire in ${en(c.name)} broke down`);
        break;
      case "word-void":
        lines.push(
          c.withdrawal === "unanswered"
            ? `the player's order to withdraw from ${en(c.name)} was not carried out: its troops stayed, and the war goes on`
            : c.withdrawal === "left"
              ? `the player's troops left the land it had ordered given back, and ${en(c.name)} goes on`
              : c.why === "over"
                ? `the player's order "${c.order}" came to nothing: it was out of ${en(c.name)} already`
                : `no peace was signed in ${en(c.name)}: it was no longer the one the player had agreed to${c.why ? ` (${VOID_REASONS[c.why]})` : ""}, and the war goes on`,
        );
        break;
      case "order-undone":
        lines.push(`the player's order "${c.order}" was not carried out${c.why === "part" ? " in the part that leaves land" : ""}: ${c.why === "unread" || c.why === "part" ? "its words did not tell what to do" : c.why === "refused" ? `${c.with ? name(c.with) : "the enemy"} did not agree` : "it needed the player's yes and had none"}`);
        break;
      case "no-government":
        lines.push(`no provisional government was set up in ${name(c.country)}: ${c.why === "returned" ? "its land went back to it, as the player had agreed" : "the act that gives that land up was not carried out, and the player's troops stay"}`);
        break;
      case "capitulation":
        lines.push(`${name(c.country)} capitulated${c.to ? ` to ${name(c.to)}` : ""}`);
        break;
      case "annex":
      case "occupy":
      case "liberate":
      case "contest": {
        const by = c.kind === "contest" ? c.by : c.to;
        const from = c.kind === "contest" ? c.holder : c.from;
        const key = `${c.kind}|${by}|${from}`;
        const group = land.get(key) ?? { kind: c.kind, by, from, regions: [] };
        group.regions.push(c.region);
        land.set(key, group);
        break;
      }
      case "alliance":
        lines.push(`bloc formed: ${en(c.name)}${c.members?.length ? ` (${c.members.map(name).join(", ")})` : ""}`);
        break;
      case "accession":
        lines.push(`${name(c.country)} joined ${en(c.name)}`);
        break;
      case "leave":
        lines.push(`${name(c.country)} left ${en(c.name)}`);
        break;
      case "alliance-ended":
        lines.push(`${en(c.name)} came to an end`);
        break;
      case "leader":
        lines.push(`${name(c.country)} has a new leader: ${c.leader.split(";")[0].trim()}`);
        break;
      case "vote":
        lines.push(`${name(c.country)} ${c.postponed ? "put off its vote" : c.kept ? "voted, and the government kept power" : "voted the government out"}`);
        break;
      case "election":
        lines.push(`the player's country voted: ${c.candidate ?? party(c.winner)} won${c.share ? ` (${Math.round(c.share)}%)` : ""}`);
        break;
      case "coup":
        lines.push(`a coup in ${name(c.country)} ${c.succeeded ? "took power" : "failed"}`);
        break;
      case "breakup":
        lines.push(`${name(c.country)} broke up into ${c.into.map(name).join(", ")}`);
        break;
      case "new-country":
        lines.push(`a new state: ${name(c.country)}`);
        break;
      case "provisional":
        lines.push(`${name(c.country)}: a provisional government ${c.change === "set-up" ? `set up under ${name(c.patron)}` : c.change}`);
        break;
      case "exile":
        lines.push(`the government of ${name(c.country)} went into exile${c.host ? ` in ${name(c.host)}` : ""}`);
        break;
      case "return":
        lines.push(`the government of ${name(c.country)} came home from exile`);
        break;
      case "protest":
        if (c.change === "new" || c.change === "won" || c.change === "dispersed" || c.change === "conceded") lines.push(`protest "${c.title}": ${c.change === "new" ? "began" : c.change}`);
        break;
      case "republic": {
        const word = REPUBLIC_WORDS[c.change];
        if (word) lines.push(`${name(c.country)} ${word} (${name(c.union)})`);
        break;
      }
      case "sanction":
        lines.push(c.change === "lifted" ? `${name(c.by)} lifted its sanctions on ${name(c.against)}` : `${name(c.by)} put ${c.change} sanctions on ${name(c.against)}`);
        break;
      case "overthrown":
        lines.push(`the player's government was overthrown (${c.how})`);
        break;
      default:
        break;
    }
  }
  const landLines = [...land.values()]
    .sort((a, b) => b.regions.length - a.regions.length)
    .map((g) => {
      const named = [...new Set(g.regions.map(place))].slice(0, PLACES).join(", ");
      const more = g.regions.length > PLACES ? `, ${g.regions.length} provinces in all` : "";
      return `${name(g.by)} ${LAND_VERB[g.kind]} land of ${name(g.from)}: ${named}${more}`;
    });
  return [...lines, ...landLines];
}

/**
 * The block that opens a turn's request: the last period's changes, then a word that the rest stands. Nothing on the
 * first turn, or when the last period changed nothing the engine keeps.
 */
export function describeLastPeriod(state: GameState, regions: Record<string, MapRegion> | null): string[] {
  const last = state.chronicle.at(-1);
  if (!last) return [];
  const lines = changeLines(state, last.applied ?? [], regions);
  // The news it told, by title: a mediation or a warning the world stages wrote last period is not this period's news
  // again (the world stages see the earlier periods only by their headlines).
  const titles = [...new Set((last.events ?? []).map((e) => e.title.replace(/\s+/g, " ").trim()).filter(Boolean))];
  if (!lines.length && !titles.length) return [];
  const shown = lines.slice(0, LINES);
  const told = titles.slice(0, NEWS).map((t) => (t.length > TITLE ? `${t.slice(0, TITLE - 1)}…` : t));
  return [
    "",
    `NEW SINCE THE LAST PERIOD (${last.from} to ${last.to}, already told in its news) – this period follows on from it; everything else below is standing, news only where this period changes it:`,
    ...shown.map((l) => `- ${l}`),
    ...(lines.length > shown.length ? [`- and ${lines.length - shown.length} more changes`] : []),
    ...(told.length ? [`- its news, told then and not news again – only a new step or an outcome of it is: ${told.join("; ")}`] : []),
  ];
}
