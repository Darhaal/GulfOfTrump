"use client";

import { Lightbulb, X } from "lucide-react";
import { Fragment, useMemo, type ReactNode } from "react";
import { Term, TERM_WORD } from "@/components/ui/Term";
import Tip from "@/components/ui/Tip";
import { officialTitle } from "@/engine/government";
import { personName } from "@/engine/people";
import type { ChronicleEntry, GameState } from "@/engine/types";
import { dateHistory, TOPICS, topicText, type TopicId } from "@/i18n/history";
import type { MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/useI18n";
import { gameMarker, newTopics, type MarkedPart, type Marker, type RulerName } from "@/lib/marks";
import { usePeopleReady } from "@/lib/people";
import { usePreference } from "@/lib/preferences";
import Portrait from "./Portrait";

/** How many of a country's rulers a text may name: the head and the two after them. */
const RULERS_PER_COUNTRY = 3;

/** The marker for this game's texts (lib/marks.ts): the date's who-is-who, the player's ministers, every country's rulers, the topics and terms. */
export function useGameMarker(state: Pick<GameState, "scenarioId" | "countries" | "officials">): Marker {
  const { t, text, locale } = useI18n();
  // The history's texts and the people's names may come after the first look: the marker is made again when they do.
  const peopleReady = usePeopleReady();
  const ready = `${dateHistory(state.scenarioId, locale)?.who.length ?? 0}|${peopleReady}`;
  return useMemo(() => {
    const rulers: RulerName[] = [];
    // The player's own government first: the story names its ministers by name.
    for (const o of state.officials ?? []) rulers.push({ id: `official:${o.name}`, name: text(o.name), role: officialTitle(o, text), portrait: o.portrait, gender: o.gender });
    for (const c of Object.values(state.countries)) {
      const r = c.rulers;
      if (!r) continue;
      const people = [r.people[r.lead], ...r.people.filter((_, i) => i !== r.lead)].filter(Boolean).slice(0, RULERS_PER_COUNTRY);
      for (const p of people) rulers.push({ id: p.id, name: text(personName(p, locale)), role: t("marks.ruler", { country: text(c.name) }), portrait: p.portrait, gender: p.gender });
    }
    return gameMarker(state.scenarioId, locale, rulers);
    // `t` and `text` change with the language, which is in the list; `ready` says what else came.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.scenarioId, state.countries, state.officials, locale, ready]);
}

/** One marked run: a glossary term, a topic of the history or a person, each opening its card. */
function MarkedRun({ part, plain }: { part: MarkedPart; plain?: (text: string) => ReactNode }) {
  const { locale } = useI18n();
  const mark = part.mark;
  if (!mark) return <>{plain ? plain(part.text) : part.text}</>;
  if (mark.kind === "term") return <Term id={mark.id}>{part.text}</Term>;
  if (mark.kind === "topic") {
    const [title, body] = topicText(mark.id, locale) ?? [mark.id, ""];
    return (
      <Tip label={title} className={TERM_WORD} content={() => <p>{body}</p>}>
        {part.text}
      </Tip>
    );
  }
  return (
    <Tip
      label={mark.name}
      className={TERM_WORD}
      content={() => (
        <div className="flex items-start gap-2.5">
          <Portrait portrait={mark.portrait} gender={mark.gender} name={mark.name} size="sm" />
          <div className="min-w-0">
            <p className="font-bold text-ink">{mark.role}</p>
            {mark.wants && <p className="mt-1 text-muted">{mark.wants}</p>}
          </div>
        </div>
      )}
    >
      {part.text}
    </Tip>
  );
}

/**
 * The game master's text with the names and terms it mentions marked: each opens a short card. `seen` is shared by
 * texts read together (a story's paragraphs), so each name is marked where it is first met. `plain` sets the text
 * between the marks (the paper typesets it and sets its figures in semi-bold).
 */
export function MarkedText({ text, marker, seen, plain }: { text: string; marker: Marker; seen?: Set<string>; plain?: (text: string) => ReactNode }) {
  return (
    <>
      {marker.parts(text, seen).map((p, i) => (
        <Fragment key={i}>
          <MarkedRun part={p} plain={plain} />
        </Fragment>
      ))}
    </>
  );
}

const KIND: Record<TopicId, (typeof TOPICS)[number]["kind"]> = Object.fromEntries(TOPICS.map((t) => [t.id, t.kind])) as Record<TopicId, (typeof TOPICS)[number]["kind"]>;

/**
 * What is new in a turn, explained: the first time an invention, an institution or a phenomenon comes up in the game,
 * a short card under the story (lib/marks.ts, `newTopics`). Off in Settings, or by the card's own button.
 */
export function NewTopics({ entry, chronicle }: { entry: ChronicleEntry; chronicle: readonly ChronicleEntry[] }) {
  const { t, locale } = useI18n();
  const [shown, setShown] = usePreference("topics");
  const ids = useMemo(() => newTopics(chronicle, locale).get(entry) ?? [], [chronicle, locale, entry]);
  if (shown === "off" || !ids.length) return null;
  return (
    <div className="grid gap-2">
      {ids.map((id) => {
        const [title, body] = topicText(id, locale) ?? [id, ""];
        return (
          <aside key={id} aria-label={title} className="rounded-xl border border-line bg-page p-3">
            <div className="flex items-start gap-2.5">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
              <div className="min-w-0 flex-1">
                <div className="text-2xs font-black uppercase tracking-widest text-muted">
                  {t("history.new")} · {t(`history.kind.${KIND[id]}` as MessageKey)}
                </div>
                <div className="mt-0.5 text-sm font-black text-ink">{title}</div>
                <p className="mt-1 text-xs font-medium leading-relaxed text-ink/90">{body}</p>
              </div>
              <button type="button" onClick={() => setShown("off")} title={t("history.new.hide")} aria-label={t("history.new.hide")} className="-m-1 shrink-0 rounded-md p-1 text-muted hover:text-ink">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </aside>
        );
      })}
    </div>
  );
}
