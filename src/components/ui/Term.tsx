"use client";

import { createContext, Fragment, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Locale } from "@/engine/types";
import { glossary, inlineTitle, isTermId, termParts, type TermId } from "@/i18n/glossary";
import { isTopicId, topicText } from "@/i18n/history";
import { loadNotes, type Note, type Notes } from "@/i18n/notes";
import { useI18n } from "@/i18n/useI18n";
import Tip, { MAX_DEPTH, useTipChain, type TipProps } from "./Tip";

/** A word on a panel whose hint explains it: the dotted underline says there is one. */
export const TERM_WORD = "cursor-help underline decoration-dotted decoration-1 underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-accent/50 rounded-sm";
/** A word inside a hint that opens a hint of its own: in the accent, underlined. */
const NESTED = "cursor-help font-bold text-accent underline decoration-accent/50 decoration-1 underline-offset-2 outline-none hover:decoration-accent focus-visible:ring-2 focus-visible:ring-accent/50 rounded-sm";
/** A word that would open nothing more – the chain is as deep as it goes, or the word is explained above. */
const SPENT = "font-bold text-ink";

interface TermProps extends Omit<TipProps, "content" | "term" | "label" | "children"> {
  id: TermId;
  /** The words shown; the term's own name by default. */
  children?: ReactNode;
  /** More for the hint under the term's explanation: the figure behind it, what raises it here. */
  extra?: ReactNode;
  /** The hint's heading, when the panel names the figure otherwise than the glossary does. */
  label?: ReactNode;
}

/**
 * A glossary term: hovering, focusing or tapping it opens its explanation,
 * whose own highlighted terms open theirs (Tip). Outside a hint it is drawn
 * as the panel's word with a dotted underline; inside one, in the accent.
 */
export function Term({ id, children, extra, label, className, ...rest }: TermProps) {
  const { locale } = useI18n();
  const chain = useTipChain();
  const entry = glossary(id, locale);
  const shown = children ?? inlineTitle(entry.title);
  if (chain.depth >= MAX_DEPTH || chain.terms.includes(id)) return <span className={className ?? SPENT}>{shown}</span>;
  return (
    <Tip
      {...rest}
      term={id}
      label={label ?? entry.title}
      className={className ?? (chain.depth > 0 ? NESTED : TERM_WORD)}
      content={() => (
        <>
          <GlossaryText text={entry.text} />
          {extra && <div className="mt-1.5 border-t border-divider pt-1.5 text-muted">{extra}</div>}
        </>
      )}
    >
      {shown}
    </Tip>
  );
}

/** The notes and biographies the hints below may open (i18n/notes.ts), once fetched. */
const NotesContext = createContext<Notes | null>(null);

/**
 * Makes the notes and biographies openable from the hints inside it: fetches them when
 * it first mounts – inside a hint's content, so only once a hint opens – and
 * adds `extra` notes of its own (a biography's, written with it). Until they
 * come, a note's mark reads as its words.
 */
export function HistoryNotes({ extra, children }: { extra?: Notes; children: ReactNode }) {
  const { locale } = useI18n();
  const outer = useContext(NotesContext);
  const [loaded, setLoaded] = useState<{ locale: Locale; notes: Notes } | null>(null);
  useEffect(() => {
    if (outer) return;
    let live = true;
    void loadNotes(locale).then((notes) => {
      if (live) setLoaded({ locale, notes });
    });
    return () => {
      live = false;
    };
  }, [locale, outer]);
  const base = outer ?? (loaded?.locale === locale ? loaded.notes : null);
  const notes = useMemo(() => (base && extra ? { ...base, ...extra } : (base ?? extra ?? null)), [base, extra]);
  return <NotesContext.Provider value={notes}>{children}</NotesContext.Provider>;
}

/** A person, place or event from the history notes: drawn and chained like a glossary term. */
function NoteTerm({ id, note, children }: { id: string; note: Note; children?: ReactNode }) {
  const chain = useTipChain();
  const shown = children ?? note[0];
  if (chain.depth >= MAX_DEPTH || chain.terms.includes(id)) return <span className={SPENT}>{shown}</span>;
  return (
    <Tip term={id} label={note[0]} className={chain.depth > 0 ? NESTED : TERM_WORD} content={() => <GlossaryText text={note[1]} />}>
      {shown}
    </Tip>
  );
}

/** The text of a note, once the notes have come. */
function NoteText({ id }: { id: string }) {
  const note = useContext(NotesContext)?.[id];
  return note ? <GlossaryText text={note[1]} /> : <span className="text-muted">…</span>;
}

/**
 * A name whose hint is its history note – a quote's speaker and their
 * biography, whose marks open further hints. The notes load as it opens.
 */
export function NoteName({ id, children, className = "" }: { id: string; children: ReactNode; className?: string }) {
  return (
    <Tip
      term={id}
      label={children}
      className={`${TERM_WORD} ${className}`}
      content={() => (
        <HistoryNotes>
          <NoteText id={id} />
        </HistoryNotes>
      )}
    >
      {children}
    </Tip>
  );
}

/**
 * A text with its `[[term]]` and `[[term|words]]` marks drawn as terms that
 * open their hints – the glossary's, the history's topics, and inside
 * HistoryNotes the notes and biographies; an unknown mark is drawn as its words.
 */
export function GlossaryText({ text }: { text: string }) {
  const { locale } = useI18n();
  const notes = useContext(NotesContext);
  return (
    <>
      {termParts(text).map((p, i) =>
        p.id === undefined ? (
          <Fragment key={i}>{p.text}</Fragment>
        ) : isTermId(p.id) ? (
          <Term key={i} id={p.id}>
            {p.text}
          </Term>
        ) : isTopicId(p.id) ? (
          <NoteTerm key={i} id={p.id} note={topicText(p.id, locale)}>
            {p.text}
          </NoteTerm>
        ) : notes?.[p.id] ? (
          <NoteTerm key={i} id={p.id} note={notes[p.id]}>
            {p.text}
          </NoteTerm>
        ) : (
          <Fragment key={i}>{p.text ?? p.id}</Fragment>
        ),
      )}
    </>
  );
}

/**
 * A hint whose text is an interface string that may mark terms – the top
 * bar's figures, a budget line, a vote – on the element it explains.
 */
export function TextTip({ text, children, ...rest }: Omit<TipProps, "content"> & { text: string }) {
  return (
    <Tip {...rest} content={<GlossaryText text={text} />}>
      {children}
    </Tip>
  );
}
