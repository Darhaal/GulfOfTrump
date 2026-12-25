"use client";

import { Banknote, Briefcase, Check, ClipboardList, Crosshair, Eye, Factory, FlaskConical, Globe, IdCard, Landmark, Loader2, type LucideIcon, MessageCircle, Plus, Rocket, RotateCw, Send, Shield, ShieldHalf, UserRound, UserRoundPen, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import ChatScroll from "@/components/ui/ChatScroll";
import Dialog from "@/components/ui/Dialog";
import { ui } from "@/components/ui/classes";
import DoneButton from "@/components/ui/DoneButton";
import Dictation from "@/components/voice/Dictation";
import SpeakButton from "@/components/voice/SpeakButton";
import { ADVISORS, forNew, MAX_DIRECTIVES, type AdvisorId } from "@/engine/advisors";
import { formatDate } from "@/engine/calendar";
import { ADVISOR_POST, type Candidate, officialAt, officialTitle, postTitle } from "@/engine/government";
import { agendaOf } from "@/engine/interests";
import { factionOf, factionsOf } from "@/engine/intrigue";
import { adviceWith, answerTexts, cabinetSlips } from "@/engine/otherTexts";
import { leaderOf, leaderOfficial } from "@/engine/people";
import { bioKey, bioNotesOf, bioOf } from "@/engine/bios";
import { reportsDue } from "@/engine/reports";
import { cabinetAdvisors } from "@/engine/space";
import AppointmentDialog, { Pips, Traits } from "./AppointmentDialog";
import CabinetFactions, { FactionBadge, MinisterMarks, MinisterMoves } from "./CabinetFactions";
import { factionName } from "./changes";
import LanguageNotice, { CabinetLanguage } from "./LanguageNotice";
import LeaderCard, { Bio } from "./LeaderCard";
import DraftedOrders, { ordersFull } from "./DraftedOrders";
import RenameOrder from "./RenameOrder";
import type { Suggest } from "./Suggestions";
import Portrait, { ARCH } from "./Portrait";
import ProposalCard from "./ProposalCard";
import MinistryPeople from "./MinistryPeople";
import { RoutineToggle } from "./MinisterRoutine";
import { governs } from "@/engine/figures";
import MinistryShape from "./MinistryShape";
import { isNewMinistry, ministryColour, ministryIcon, ministryOpen, ministryTitle, newMinistry, openMinistries, postClosed, setMinistryIcon, shortMinistryName, withSpaceHead } from "@/engine/ministries";
import { IconPicker, MINISTRY_ICON_SET } from "./ministryIcons";
import { useTurnLock, type GameChange } from "./turnLock";
import { OFFICIAL_POSTS, type Directive, type DirectiveStatus, type GameState, type MinisterStance, type Official, type OfficialPost, type Operation } from "@/engine/types";
import type { MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/useI18n";
import { afterSent } from "@/lib/typed";

const surname = (name: string) => name.trim().split(/\s+/).at(-1) ?? name;

const POST_ICONS: Record<OfficialPost, LucideIcon> = { head: Landmark, government: Landmark, chief: UserRound, military: Shield, finance: Banknote, industry: Factory, foreign: Globe, interior: ShieldHalf, intelligence: Eye, science: FlaskConical, bank: Banknote, space: Rocket, ...forNew(Briefcase), ...forNew(Briefcase) };

/** A ministry's icon by its name, a click away from another (components/game/ministryIcons.tsx): the interface's, changed at once. */
function MinistryIconButton({ state, advisor, disabled, onChange }: { state: GameState; advisor: AdvisorId; disabled: boolean; onChange: (next: GameState) => void }) {
  const { t, text } = useI18n();
  const locked = useTurnLock();
  const [open, setOpen] = useState(false);
  const Icon = MINISTRY_ICON_SET[ministryIcon(state, advisor)];
  return (
    <>
      <button type="button" disabled={disabled || locked} onClick={() => setOpen(true)} title={t("ministry.icon.change")} aria-label={t("ministry.icon.change")} className="shrink-0 rounded-md p-1 text-muted transition-colors hover:bg-page hover:text-ink disabled:opacity-50">
        <Icon className="h-3.5 w-3.5" style={{ color: ministryColour(state, advisor) }} />
      </button>
      <Dialog open={open && !locked} onClose={() => setOpen(false)} title={t("ministry.icon.title", { ministry: text(ministryTitle(state, advisor)) })}>
        <IconPicker
          value={ministryIcon(state, advisor)}
          label={t("ministry.icon")}
          onPick={(icon) => {
            onChange(setMinistryIcon(state, advisor, icon));
            setOpen(false);
          }}
        />
      </Dialog>
    </>
  );
}

/** The minister a post speaks through in the cabinet, if any. */
const ADVISOR_OF: Partial<Record<OfficialPost, AdvisorId>> = Object.fromEntries(ADVISORS.map((a) => [ADVISOR_POST[a], a]));

interface CabinetPanelProps {
  state: GameState;
  /** Names from the game master for a rename by order (engine/suggest.ts); missing without one. */
  onSuggest?: Suggest;
  /** Add an order a minister drafted to the turn's orders. */
  onAddOrder: (order: string) => void;
  /** Apply the proposal (a research split, a budget) in message `at` of a minister's conversation. */
  onApply: (advisor: AdvisorId, at: number) => void;
  busy:{ chars: number; advisor: AdvisorId } | null;
  /** Any request under way: the setup of the government, candidates, a minister's answer. */
  anyBusy: { kind: string; chars: number; advisor?: AdvisorId; deputy?: string } | null;
  /** The ministry's deputies (MinistryPeople): naming them, a word in private, the plots' new state. */
  onSetupDeputies: (advisor: AdvisorId) => void;
  onAskDeputy: (advisor: AdvisorId, deputy: string, question: string) => Promise<boolean>;
  onChange: (next: GameChange) => void;
  disabled: boolean;
  onAsk: (advisor: AdvisorId, question: string, context?: string) => Promise<boolean>;
  onDirectives: (directives: Directive[]) => void;
  /** Ask the game master who the people of the government are. */
  onSetup: () => void;
  onFind: (post: OfficialPost, wishes: string) => Promise<Candidate[] | null>;
  onAppoint: (post: OfficialPost, person: Omit<Official, "post" | "since" | "title">, note: string) => void;
  /** Open on this minister with the question ready to send (from a protest abroad, say). */
  prefill?: { advisor: AdvisorId; question: string };
  /** The ministers' reports on the last turn still being written, or failed. */
  reporting: Partial<Record<AdvisorId, ReportStatus>>;
  /** Ask a minister for their view of the last turn: one that has not come, or a quiet one's; missing when it cannot be asked now. */
  onRequestReport?: (ministry: AdvisorId) => void;
  /** Biographies being asked for, by person and language (`<key>:<locale>`). */
  bioStatus?: Record<string, "loading" | "failed">;
  /** Ask for a person's short biography; it lands in the save when it comes. */
  onRequestBio?: (name: string) => void;
  /** Ask for a person's own way of speaking (engine/speech.ts) once the player starts a question to them; it lands in the save when it comes. */
  onRequestSpeech?: (name: string) => void;
}

/** A minister's view of the last turn while it is being given, or after it failed to come. */
export interface ReportStatus {
  turn: number;
  status: "writing" | "failed";
  chars: number;
}

export const STANCE_TONE: Record<MinisterStance, string> = {
  loyal: "border border-line text-muted",
  uneasy: "bg-amber-50 text-amber-700",
  opposed: "bg-red-50 text-red-700",
  resigning: "bg-red-50 text-red-700 ring-1 ring-red-300",
};

export function StanceChip({ stance }: { stance: MinisterStance }) {
  const { t } = useI18n();
  return <span className={`rounded-md px-1.5 py-0.5 text-2xs font-black uppercase tracking-wider ${STANCE_TONE[stance]}`}>{t(`cabinet.stance.${stance}` as MessageKey)}</span>;
}

/** What became of each directive, as a report or a brief gives it. */
export function DirectiveList({ directives }: { directives: DirectiveStatus[] }) {
  const { t } = useI18n();
  if (!directives.length) return null;
  return (
    <ul className="mt-2 grid gap-1">
      {directives.map((d) => (
        <li key={d.id} className="text-xs font-medium text-muted">
          <span className={`mr-1.5 rounded px-1.5 py-0.5 text-2xs font-black uppercase tracking-wider ${d.status === "done" ? "bg-emerald-50 text-emerald-700" : d.status === "failed" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>
            {t(`cabinet.status.${d.status}` as MessageKey)}
          </span>
          {d.text ? `${d.text} – ` : ""}
          {d.note}
        </li>
      ))}
    </ul>
  );
}

type View = "talk" | "tasks" | "people" | "about";

const SECRECY_TONE: Record<Operation["secrecy"], string> = { open: "bg-page text-muted", covert: "bg-amber-50 text-amber-700", deniable: "bg-red-50 text-red-700" };

/**
 * The cabinet: its ministers (the people) and its eight ministries. Talk to
 * a minister (answers and advice in character; how they are asked may please
 * or offend them; the orders stay the player's own) and give the ministry standing
 * directives. The general staff, the interior ministry and intelligence plan
 * special operations in the conversation — a coup or protests abroad,
 * sabotage, a raid — and the operation they draft starts once approved.
 * After every turn the ministers with most to say give their view, a
 * paragraph each, as it comes; a quiet one can be asked. "About" shows who
 * they are – a short biography, their interests and their mood – and the
 * leader's card has a biography too, both written once when first seen.
 * The ministers' list shows the cabinet's factions and what intelligence
 * reports of their plots, each minister's faction and where their loyalty
 * is heading, and the moves the government can make on them (CabinetFactions).
 */
export default function CabinetPanel({ state, onSuggest, busy, anyBusy, disabled, onAsk, onAddOrder, onApply, onDirectives, onSetup, onFind, onAppoint, prefill, reporting, onRequestReport, onSetupDeputies, onAskDeputy, onChange, bioStatus, onRequestBio, onRequestSpeech }: CabinetPanelProps) {
  const { t, text, locale } = useI18n();
  const locked = useTurnLock();
  const [section, setSection] = useState<"ministries" | "ministers">("ministries");
  const [replacing, setReplacing] = useState<OfficialPost | null>(null);
  const [picked, setAdvisor] = useState<AdvisorId>(prefill?.advisor ?? "chief");
  // A ministry closed since it was picked gives way to the chief of staff.
  const advisor: AdvisorId = ministryOpen(state, picked) ? picked : "chief";
  const [view, setView] = useState<View>("talk");
  const [question, setQuestion] = useState(prefill?.question ?? "");
  const [task, setTask] = useState("");
  // The post's new name being written, when the government renames it.
  const thread = state.advice?.[advisor] ?? [];
  const personOf = (id: AdvisorId) => officialAt(state, ADVISOR_POST[id]);
  const person = personOf(advisor);
  // Shown in the reader's language: a name kept as given is spelled from the game's map (engine/givenNames.ts).
  const title = person ? text(person.name) : text(ministryTitle(state, advisor));
  // Who said a line: a minister of the government, past or present, with their sex where the game knows it.
  const speakerOf = (name: string) => ({ name, gender: (state.officials ?? []).find((o) => o.name === name)?.gender ?? (person?.name === name ? person.gender : undefined) });
  const directives = state.directives ?? [];
  const mine = directives.filter((d) => d.ministry === advisor);
  const directivesFull = directives.length >= MAX_DIRECTIVES;
  const report = [...state.chronicle].reverse().map((e) => ({ date: e.to, report: (e.reports ?? []).find((r) => r.ministry === advisor) })).find((x) => x.report);
  // The last turn's report this minister still owes, and the brief it will be written from.
  const last = state.chronicle.at(-1);
  const owed = last && reportsDue(last).includes(advisor) ? last.briefs?.find((b) => b.ministry === advisor) : undefined;
  // A quiet minister of the last turn, who gives their view only when asked.
  const quiet = last?.briefs?.find((b) => b.ministry === advisor && b.quiet && !(last.reports ?? []).some((r) => r.ministry === advisor));
  const writing = reporting[advisor]?.status === "writing" ? reporting[advisor] : undefined;

  const ask = async (value = question) => {
    const q = value.trim();
    // One request at a time: the question waits in its box.
    if (!q || anyBusy) return;
    if (await onAsk(advisor, q)) setQuestion(afterSent(q));
  };
  // The first id of this turn that no standing directive has.
  const nextId = () => {
    let n = directives.length + 1;
    while (directives.some((d) => d.id === `d${state.turn}-${n}`)) n++;
    return `d${state.turn}-${n}`;
  };
  const addDirective = (d: Omit<Directive, "id" | "since" | "ministry">) => onDirectives([...directives, { ...d, id: nextId(), ministry: advisor, since: state.date }]);

  const views: { id: View; label: string; icon: LucideIcon }[] = [
    { id: "talk", label: t("cabinet.tab.talk"), icon: MessageCircle },
    { id: "tasks", label: `${t("cabinet.tab.tasks")}${mine.length ? ` · ${mine.length}` : ""}`, icon: ClipboardList },
    { id: "people", label: t("deputies.tab"), icon: Users },
    { id: "about", label: t("cabinet.tab.about"), icon: IdCard },
  ];
  const current = view;
  const approved = (o: Operation) => directives.some((d) => d.operation?.name === o.name && d.ministry === advisor);

  const officials = state.officials ?? [];
  // The player's own leader has the card above the ministries, not a place among the ministers.
  const own = leaderOfficial(state);
  const setupBusy = anyBusy?.kind === "politics";
  // The cabinet's factions as its people stand now (engine/intrigue.ts); its moves are the engine's, so they wait only for a request under way.
  const factions = factionsOf(state);
  const personFaction = person ? factionOf(factions, person.name) : undefined;

  // Biographies: the leader's when the cabinet opens, a minister's when their tab does.
  const leader = leaderOf(state, state.player);
  const leaderBio = leader ? bioOf(state, leader.name, locale) : undefined;
  const personBio = person ? bioOf(state, person.name, locale) : undefined;
  // The cabinet's own texts in another language: one line says so, for the biographies in view as well.
  const slips = cabinetSlips(state, locale);
  const biosShown = section === "ministers" && officials.length > 0 ? [] : [...new Set([leader?.name, view === "about" ? person?.name : undefined].filter((name) => name !== undefined))];
  const bioLoading = (name: string) => bioStatus?.[`${bioKey(state, name)}:${locale}`] === "loading";
  useEffect(() => {
    if (leader && !leaderBio) onRequestBio?.(leader.name);
  }, [leader, leaderBio, onRequestBio]);
  useEffect(() => {
    if (view === "about" && person && !personBio) onRequestBio?.(person.name);
  }, [view, person, personBio, onRequestBio]);
  // The minister's own way of speaking, asked for while the player writes them their first question.
  const asking = question.trim().length > 0;
  useEffect(() => {
    if (asking && person) onRequestSpeech?.(person.name);
  }, [asking, person, onRequestSpeech]);

  const people = (
    <div className="flex flex-col gap-3">
      <CabinetFactions state={state} factions={factions} disabled={Boolean(anyBusy)} onChange={onChange} />
      {officials.length > 0 && (
        <ul className="grid gap-2">
          {OFFICIAL_POSTS.map((post) => {
            const o = officials.find((x) => x.post === post);
            const Icon = POST_ICONS[post];
            const minister = ADVISOR_OF[post];
            // A closed ministry, or a new one's place left empty, has no post to show.
            if ((!o && (post === "head" || post === "government" || postClosed(state, post))) || own?.post === post) return null;
            return (
              <li key={post} className="grid gap-1.5 rounded-xl border border-line sheet p-3">
                <div className="flex items-start gap-2">
                  {o ? <Portrait portrait={o.portrait} gender={o.gender} name={o.name} size="md" /> : <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted" />}
                  <div className="min-w-0 flex-1">
                    <div className="text-2xs font-black uppercase tracking-wider text-muted">{text(postTitle(state, post, locale))}</div>
                    <div className="text-sm font-black text-ink">{o ? text(o.name) : t("gov.vacant")}</div>
                    {o?.bio && <div className="text-xs font-medium text-muted">{o.bio}</div>}
                  </div>
                </div>
                {o && (
                  <>
                    <Traits traits={o.traits} />
                    <div className="relative flex flex-wrap items-center gap-3">
                      <Pips value={o.competence} label={t("gov.competence")} />
                      <span className="inline-flex items-center gap-1.5">
                        <Pips value={o.loyalty} label={t("gov.loyalty")} />
                        {minister && <MinisterMarks state={state} person={o} factions={factions} />}
                      </span>
                      {o.faction && <span className="text-2xs font-bold text-muted">{text(o.faction)}</span>}
                      <span className="text-2xs font-medium tabular-nums text-muted">{t("gov.since", { date: formatDate(o.since, locale) })}</span>
                      {o.mood && <StanceChip stance={o.mood.stance} />}
                    </div>
                    {o.interests && (
                      <div className="text-2xs font-medium text-muted">
                        {t("cabinet.interests")}: {agendaOf(o).map((a) => text(a.label)).join(" · ")}
                      </div>
                    )}
                  </>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {minister && o && (
                    <button
                      type="button"
                      onClick={() => {
                        setAdvisor(minister);
                        setView("talk");
                        setSection("ministries");
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-2xs font-black uppercase tracking-wider text-muted transition-colors hover:border-accent/30 hover:text-ink"
                    >
                      <MessageCircle className="h-3 w-3" />
                      {t("gov.talk")}
                    </button>
                  )}
                  {post !== "head" && (
                    <button
                      type="button"
                      onClick={() => setReplacing(post)}
                      className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-2xs font-black uppercase tracking-wider text-muted transition-colors hover:border-accent/30 hover:text-ink"
                    >
                      <UserRoundPen className="h-3 w-3" />
                      {o ? t("gov.replace") : t("gov.appoint")}
                    </button>
                  )}
                  {minister && o && <MinisterMoves state={state} person={o} disabled={Boolean(anyBusy)} onChange={onChange} onOrder={onAddOrder} />}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-page p-1">
        {officials.length === 0 ? (
          // While nobody is named, the ministers' button names them.
          <button type="button" onClick={onSetup} disabled={disabled || Boolean(anyBusy)} className={`${ui.primary} min-w-0 rounded-lg px-2 py-2 text-2xs! normal-case! tracking-normal!`}>
            {setupBusy && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />}
            <span className="truncate">{setupBusy ? t("gov.loading") : t("gov.setup")}</span>
            {setupBusy && anyBusy && anyBusy.chars > 0 && <span className="tabular-nums">· {anyBusy.chars}</span>}
          </button>
        ) : (
          <button type="button" onClick={() => setSection("ministers")} className={`rounded-lg px-2 py-2 text-xs font-bold transition-all ${section === "ministers" ? `${ui.segmentOn} bg-surface shadow-sm` : ui.segmentOff}`}>
            {t("cabinet.section.ministers")}
          </button>
        )}
        <button type="button" onClick={() => setSection("ministries")} className={`rounded-lg px-2 py-2 text-xs font-bold transition-all ${section === "ministries" ? `${ui.segmentOn} bg-surface shadow-sm` : ui.segmentOff}`}>
          {t("cabinet.section.ministries")}
        </button>
      </div>

      {/* Over both sections: the ministers' lines are read in each. While it stands, the biographies below leave theirs to it. */}
      {slips && <CabinetLanguage state={state} bios={biosShown} />}

      <AppointmentDialog state={state} post={replacing} busy={anyBusy} disabled={disabled} onClose={() => setReplacing(null)} onFind={onFind} onAppoint={onAppoint} onAsk={onAsk} />

      {section === "ministers" && officials.length > 0 ? (
        people
      ) : (
      <>
      <LeaderCard state={state} bio={leaderBio} bioNotes={leader ? bioNotesOf(state, leader.name, locale) : undefined} bioLoading={leader ? bioLoading(leader.name) : false} bioToldAbove={slips} onChange={onChange} />

      <div className="grid grid-cols-4 gap-2">
        {/* The head of the space programme only while the government runs one (engine/space.ts); the ministries closed and created (engine/ministries.ts). */}
        {cabinetAdvisors(state, withSpaceHead(openMinistries(state))).map((id) => {
          const Icon = MINISTRY_ICON_SET[ministryIcon(state, id)];
          const on = id === advisor;
          const p = personOf(id);
          const count = directives.filter((d) => d.ministry === id).length;
          // The minister's faction, marked on the tile when it is restive or disloyal.
          const camp = p ? factionOf(factions, p.name) : undefined;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setAdvisor(id);
              }}
              aria-pressed={on}
              title={p ? `${text(p.name)} · ${officialTitle(p, text)}${camp ? ` · ${factionName(camp.id, t)}` : ""}` : text(ministryTitle(state, id))}
              className="group flex min-w-0 flex-col items-center gap-1"
            >
              {/* A quiet tile on the paper: the portrait or the ministry's ink icon, a thin line, a soft accent ring when chosen. */}
              <span
                className={`relative grid h-20 w-16 place-items-center ${ARCH} border border-line/60 bg-page text-muted transition-all ${on ? "text-ink ring-1 ring-accent/60 ring-offset-2 ring-offset-page" : "opacity-85 group-hover:text-ink group-hover:opacity-100"}`}
              >
                {p ? <Portrait portrait={p.portrait} gender={p.gender} name={p.name} size="card" className="border-0" /> : <Icon className="h-5 w-5" style={{ color: ministryColour(state, id) }} />}
                {/* The ministry's badge: its icon, in the ministry's own colour when the player gave it one. */}
                <span className="absolute -bottom-1 -right-1 grid h-4.5 w-4.5 place-items-center rounded-full border border-line sheet text-muted" style={ministryColour(state, id) ? { background: ministryColour(state, id), color: "var(--on-ink)" } : undefined}>
                  <Icon className="h-2.5 w-2.5" />
                </span>
                {count > 0 && <span className="absolute -top-1 -right-1 min-w-4 rounded-full bg-accent px-1 text-center text-[9px] font-black leading-4 text-on-ink">{count}</span>}
                {reporting[id]?.status === "writing" && <span className="absolute -top-1 -left-1 h-3 w-3 animate-pulse rounded-full border-2 border-page bg-accent" aria-hidden />}
                {camp && camp.temper !== "loyal" && <span className={`absolute -bottom-1 -left-1 h-2.5 w-2.5 rounded-full border-2 border-page ${camp.temper === "disloyal" ? "bg-red-600" : "bg-amber-500"}`} aria-hidden />}
              </span>
              <span className={`w-full truncate text-center text-2xs font-bold ${on ? "text-ink" : "text-muted"}`}>{p ? surname(text(p.name)) : isNewMinistry(id) ? shortMinistryName(text(ministryTitle(state, id))) : t(`post.${ADVISOR_POST[id]}` as MessageKey)}</span>
            </button>
          );
        })}
      </div>

      <MinistryShape state={state} advisor={advisor} disabled={disabled || Boolean(anyBusy)} onChange={onChange} onPick={setAdvisor} onSuggest={onSuggest} onAsk={onAsk} asking={busy?.advisor ?? null} />

      {owed ? (
        <section className="rounded-2xl bg-page p-3.5">
          <div className={`${ui.label} mb-1.5`}>{t("cabinet.report", { date: formatDate(last!.to, locale) })}</div>
          {writing ? (
            <p className="flex items-center gap-2 text-xs font-medium text-muted">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {t("cabinet.report.writing", { title })}
              {writing.chars > 0 && <span className="tabular-nums">· {writing.chars}</span>}
            </p>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted">{t("cabinet.report.missing")}</p>
              <button type="button" disabled={!onRequestReport} onClick={() => onRequestReport?.(advisor)} className={`${ui.secondary} shrink-0 px-3 py-1.5 text-2xs`}>
                <RotateCw className="h-3.5 w-3.5" />
                {t("cabinet.report.request")}
              </button>
            </div>
          )}
          <DirectiveList directives={owed.directives} />
        </section>
      ) : (
        <>
          {quiet && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line px-3.5 py-2.5">
              {writing ? (
                <p className="flex items-center gap-2 text-xs font-medium text-muted">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {t("cabinet.report.writing", { title })}
                </p>
              ) : (
                <>
                  <p className="min-w-0 flex-1 text-xs font-medium text-muted">{t("cabinet.report.quiet")}</p>
                  <button type="button" disabled={!onRequestReport} onClick={() => onRequestReport?.(advisor)} className={`${ui.secondary} shrink-0 px-3 py-1.5 text-2xs`}>
                    <MessageCircle className="h-3.5 w-3.5" />
                    {t("cabinet.report.request")}
                  </button>
                </>
              )}
            </div>
          )}
          {report?.report && (
            <section className="rounded-2xl bg-page p-3.5">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className={ui.label}>{t("cabinet.report", { date: formatDate(report.date, locale) })}</span>
                <span className="flex items-center gap-2">
                  {report.report.stance && <StanceChip stance={report.report.stance} />}
                  <SpeakButton id={`cabinet-report-${advisor}-${report.date}`} text={report.report.text} who={speakerOf(report.report.by ?? person?.name ?? title)} className="-my-1" />
                </span>
              </div>
              <blockquote className="text-sm font-medium leading-relaxed text-ink">{t("report.quote", { text: report.report.text })}</blockquote>
              <DirectiveList directives={report.report.directives} />
            </section>
          )}
        </>
      )}

      {/* The minister's own post as the country called it (the ministry's name while it is vacant), the full name under it, wrapped rather than cut. */}
      <div className="grid gap-0.5 px-0.5">
        {/* A pencil writes an order: the post is renamed by the next game master, its holder kept (officials "retitled"). */}
        <span className="flex flex-wrap items-start gap-x-1.5">
          <span className="min-w-0 flex-1 text-sm font-black leading-snug text-ink">{text(postTitle(state, ADVISOR_POST[advisor], locale))}</span>
          {person && <RenameOrder key={`post-${advisor}`} what="post" current={postTitle(state, ADVISOR_POST[advisor], locale)} onOrder={onAddOrder} onSuggest={onSuggest} disabled={disabled} full={ordersFull(state)} />}
        </span>
        {person && <span className="text-xs font-bold leading-snug text-muted">{text(person.name)}</span>}
        {/* The ministry's own name, which an order may change too (engine/acts.ts), and its icon, the player's to choose. */}
        <span className="flex flex-wrap items-start gap-x-1.5">
          <span className="min-w-0 flex-1 text-2xs font-bold leading-snug text-muted">{text(ministryTitle(state, advisor))}</span>
          <MinistryIconButton key={`icon-${advisor}`} state={state} advisor={advisor} disabled={disabled} onChange={onChange} />
          <RenameOrder key={`ministry-${advisor}`} what="ministry" current={text(ministryTitle(state, advisor))} onOrder={onAddOrder} onSuggest={onSuggest} disabled={disabled} full={ordersFull(state)} />
        </span>
        {/* A ministry the government created: its portfolio, in the player's own words. */}
        {newMinistry(state, advisor)?.portfolio && <span className="text-2xs font-medium leading-snug text-muted">{t("ministry.portfolioOf", { portfolio: newMinistry(state, advisor)!.portfolio })}</span>}
      </div>
      <div className="grid grid-cols-4 gap-1 rounded-xl bg-page p-1">
        {views.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" onClick={() => setView(id)} className={`flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1.5 text-2xs font-bold leading-tight transition-all ${current === id ? `${ui.segmentOn} bg-surface shadow-sm` : ui.segmentOff}`}>
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span className="max-w-full truncate">{label}</span>
          </button>
        ))}
      </div>

      {current === "talk" && (
        <>
          <ChatScroll watch={`${advisor}-${thread.length}-${busy?.advisor === advisor}`}>
            {thread.map((m, i) => (
              <div
                key={i}
                className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm ${
                  m.from === "player" ? "ml-auto rounded-br-md bg-ink text-on-ink" : "rounded-bl-md border border-line sheet text-ink"
                }`}
              >
                <div className={`mb-1 flex items-center gap-2 text-2xs font-black uppercase tracking-widest ${m.from === "player" ? "text-on-ink/60" : "text-muted"}`}>
                  {m.from === "player" ? t("diplomacy.you") : (m.by ?? title)}
                  <span className="font-medium normal-case tracking-normal tabular-nums">{m.date}</span>
                  {m.from !== "player" && <SpeakButton id={`cabinet-${advisor}-${i}`} text={m.text} who={speakerOf(m.by ?? title)} className="-my-1 ml-auto" />}
                </div>
                <p className="whitespace-pre-wrap break-words font-medium leading-relaxed">{m.text}</p>
                {m.from === "advisor" && m.orders && m.orders.length > 0 && <DraftedOrders orders={m.orders} state={state} disabled={disabled || Boolean(anyBusy)} onAdd={onAddOrder} />}
                {m.from === "advisor" && (m.proposal || m.budget) && <ProposalCard state={state} advisor={advisor} message={m} disabled={Boolean(anyBusy)} onApply={() => onApply(advisor, i)} />}
                {m.operation && (
                  <div className="mt-2.5 rounded-xl border border-line bg-page p-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-2xs font-black uppercase tracking-widest text-muted">
                          <Crosshair className="h-3 w-3" />
                          {t("op.proposed")}
                        </div>
                        <div className="mt-0.5 text-sm font-black text-ink">«{m.operation.name}»</div>
                      </div>
                      <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-2xs font-black uppercase tracking-wider ${SECRECY_TONE[m.operation.secrecy]}`}>{t(`op.secrecy.${m.operation.secrecy}` as MessageKey)}</span>
                    </div>
                    <dl className="mt-1.5 grid gap-1 text-xs">
                      {(["target", "goal", "means", "timing"] as const).map((k) =>
                        m.operation![k] ? (
                          <div key={k}>
                            <dt className="inline font-black text-muted">{t(`op.${k}` as MessageKey)}: </dt>
                            <dd className="inline font-medium text-ink">{m.operation![k]}</dd>
                          </div>
                        ) : null,
                      )}
                    </dl>
                    {approved(m.operation) ? (
                      <span className="mt-2 inline-flex items-center gap-1 text-2xs font-black uppercase tracking-wider text-emerald-700">
                        <Check className="h-3 w-3" />
                        {t("op.approved")}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={disabled || locked || directivesFull}
                        onClick={() => addDirective({ text: t("op.text", { name: m.operation!.name, goal: m.operation!.goal }), operation: m.operation })}
                        className={`${ui.primary} mt-2 px-3 py-2 text-2xs`}
                      >
                        <Crosshair className="h-3.5 w-3.5" />
                        {t("op.approve")}
                      </button>
                    )}
                    {directivesFull && !approved(m.operation) && <p className="mt-1 text-2xs font-medium text-muted">{t("cabinet.tasks.limit", { n: MAX_DIRECTIVES })}</p>}
                  </div>
                )}
              </div>
            ))}
            {busy?.advisor === advisor && (
              <div className="flex items-center gap-2 text-xs font-medium text-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {t("cabinet.thinking", { title })} {busy.chars > 0 && <span className="tabular-nums">· {busy.chars}</span>}
              </div>
            )}
          </ChatScroll>
          {!busy && <LanguageNotice id={`answer:${advisor}:${thread.length}`} what="answer" texts={answerTexts(state, thread)} to={{ onto: (s, each) => adviceWith(s, advisor, each) }} />}
          <div data-tour="cabinet-ask">
            <Dictation id={`cabinet-${advisor}`} set={setQuestion} max={2000} disabled={disabled || Boolean(busy)} tidy={{ as: "question", text: question }}>
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault();
                    void ask();
                  }
                }}
                rows={3}
                maxLength={2000}
                disabled={disabled || Boolean(busy)}
                placeholder={t("cabinet.placeholder", { title })}
                className={`${ui.input} resize-none`}
              />
            </Dictation>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-2xs font-medium text-muted">{t("cabinet.note")}</span>
              <button type="button" onClick={() => void ask()} disabled={disabled || Boolean(anyBusy) || !question.trim()} className={`${ui.primary} shrink-0 px-4 py-2 text-xs`}>
                <Send className="h-3.5 w-3.5" />
                {t("cabinet.ask")}
              </button>
            </div>
          </div>
        </>
      )}

      {current === "people" && (
        <MinistryPeople
          key={advisor}
          state={state}
          advisor={advisor}
          disabled={disabled}
          anyBusy={anyBusy}
          onSetup={onSetupDeputies}
          onAsk={onAskDeputy}
          onChange={onChange}
        />
      )}

      {current === "about" &&
        (person ? (
          <div className="rounded-xl bg-page p-3">
            <div className="text-sm font-black text-ink">{text(person.name)}</div>
            <div className="text-xs font-medium text-muted">{text(person.title)}</div>
            <Bio name={slips ? undefined : person.name} text={personBio} notes={bioNotesOf(state, person.name, locale)} loading={bioLoading(person.name)} />
            {person.traits.length > 0 && (
              <div className="mt-1.5">
                <Traits traits={person.traits} />
              </div>
            )}
            <div className="mt-1.5 flex flex-wrap gap-3">
              <Pips value={person.competence} label={t("gov.competence")} />
              <Pips value={person.loyalty} label={t("gov.loyalty")} />
              {person.faction && <span className="text-2xs font-bold text-muted">{text(person.faction)}</span>}
            </div>
            {person.interests && (
              <div className="mt-2 grid gap-1.5 border-t border-divider pt-2">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="mr-0.5 text-2xs font-black uppercase tracking-wider text-muted">{t("cabinet.interests")}</span>
                  {agendaOf(person).map((a) => (
                    <span key={a.en} className="rounded-md sheet px-1.5 py-0.5 text-2xs font-bold text-ink">
                      {text(a.label)}
                    </span>
                  ))}
                </div>
                <div className="relative flex flex-wrap items-center gap-3">
                  <Pips value={person.interests.ambition} label={t("cabinet.ambition")} />
                  {person.interests.party && <span className="text-2xs font-bold text-muted">{t("cabinet.party", { party: person.interests.party })}</span>}
                  {person.mood && <StanceChip stance={person.mood.stance} />}
                  {personFaction && <FactionBadge faction={personFaction} state={state} />}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-page p-3">
            <div className="min-w-0">
              <div className="text-sm font-black text-ink">{text(ministryTitle(state, advisor))}</div>
              <div className="text-xs font-medium text-muted">{t("gov.vacant")}</div>
            </div>
            {officials.length > 0 && (
              <button type="button" onClick={() => setReplacing(ADVISOR_POST[advisor])} className={`${ui.secondary} shrink-0 px-3 py-1.5 text-2xs`}>
                <UserRoundPen className="h-3.5 w-3.5" />
                {t("gov.appoint")}
              </button>
            )}
          </div>
        ))}

      {current === "tasks" && (
        <>
          {/* Whether the minister does his ministry's routine on his own or only on the government's orders (engine/ministers.ts). */}
          {governs(state) && person && <RoutineToggle state={state} ministry={advisor} disabled={disabled} onChange={onChange} />}
          {mine.length === 0 ? (
            <p className="text-xs font-medium text-muted">{t("cabinet.tasks.empty")}</p>
          ) : (
            <ul className="grid gap-1.5">
              {mine.map((d) => (
                <li key={d.id} className="flex items-start gap-2 rounded-xl border border-line sheet px-3 py-2">
                  {d.operation ? <Crosshair className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" /> : <ClipboardList className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" />}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-ink">{d.text}</p>
                    {d.operation && (
                      <p className="mt-0.5 text-2xs font-medium text-muted">
                        {[d.operation.target, d.operation.means, d.operation.timing, t(`op.secrecy.${d.operation.secrecy}` as MessageKey)].filter(Boolean).join(" · ")}
                      </p>
                    )}
                    <p className="mt-0.5 text-2xs font-medium tabular-nums text-muted">{formatDate(d.since, locale)}</p>
                  </div>
                  <button
                    type="button"
                    disabled={disabled || locked}
                    onClick={() => onDirectives(directives.filter((x) => x.id !== d.id))}
                    title={t("cabinet.tasks.withdraw")}
                    aria-label={t("cabinet.tasks.withdraw")}
                    className="-m-1 rounded-lg p-1 text-muted hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div>
            <Dictation id={`task-${advisor}`} set={setTask} max={500} disabled={disabled || directivesFull} tidy={{ as: "task", text: task }}>
              <textarea value={task} onChange={(e) => setTask(e.target.value)} rows={2} maxLength={500} disabled={disabled || directivesFull} placeholder={t("cabinet.tasks.placeholder")} className={`${ui.input} resize-none`} />
            </Dictation>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-2xs font-medium text-muted">{directivesFull ? t("cabinet.tasks.limit", { n: MAX_DIRECTIVES }) : ""}</span>
              {/* A moment of "assigned" once the task is in the list below, as every action says it went through. */}
              <DoneButton
                label={t("cabinet.tasks.add")}
                icon={Plus}
                doneLabel={t("done.assigned")}
                disabled={disabled || locked || directivesFull || !task.trim()}
                onAct={() => {
                  addDirective({ text: task.trim() });
                  setTask("");
                }}
                className={`${ui.secondary} shrink-0 px-3 py-2 text-xs`}
                doneClassName={`${ui.done} shrink-0 gap-1 rounded-xl px-3 py-2 text-xs`}
              />
            </div>
          </div>
        </>
      )}

      </>
      )}
    </div>
  );
}
