"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { GlossaryText, HistoryNotes } from "@/components/ui/Term";
import Tip from "@/components/ui/Tip";
import { bioNotesOf, bioOf } from "@/engine/bioRead";
import { personFor } from "@/engine/people";
import type { BioNote, GameState, Locale } from "@/engine/types";
import { loadNotes, type Notes } from "@/i18n/notes";
import { useI18n } from "@/i18n/useI18n";
import { loadWikiBios, WIKI_LICENCE, WIKIDATA_LICENCE, wikidataUrl, wikiUrl, type WikiBios } from "@/lib/wikiBios";

/**
 * A person's card on their portrait (owner, 2 December 2026): their name and
 * one or two paragraphs of their life. It opens for a pointer resting on the
 * portrait, not for one passing over a row of them, for the keyboard's focus
 * resting on it or on the control it sits in, for a tap, or for a long press
 * where a tap is the control's (components/ui/Tip.tsx); its marks open hints
 * of their own, as every hint's do.
 *
 * The biography comes from the sources the game gives (PersonBios), the first
 * that knows the person:
 * - the save's own, written for the game's start date, with the notes its
 *   marks open (engine/bios.ts);
 * - the Wikipedia lead of everyone in scripts/portraits/people.json, in the player's language (lib/wikiBios.ts), shown
 *   with a link to the article and the licence;
 * - the quotes' speakers' and the paintings' people's (i18n/notes.ts), by
 *   person id;
 * - the one line the cabinet keeps on a minister or a deputy.
 * A portrait no source knows asks the game master for its person's biography
 * when its card opens, where one is connected (BioAsk), and the card fills when
 * it comes; with none it stays a picture. The master is asked only once the
 * Wikipedia leads have come (or could not be had), so nobody they know is
 * written afresh.
 */

/** Who a portrait shows: their person id where the game knows them (public/data/people.json), their name as shown, the game's year. */
export interface Who {
  id?: string;
  name: string;
  year?: number;
}

/**
 * A biography for the card: its heading (the name, with the years where known), its text – paragraphs apart by a
 * blank line, marks as `[[id|words]]` – and the notes written with it, which its marks open.
 */
export interface PersonBio {
  title?: string;
  text: string;
  notes?: readonly BioNote[];
  /** Where the text is from, when it is another's: its name («Wikipedia») and the address of the article, shown under the text with the licence (Wikipedia's CC BY-SA unless it says another). */
  source?: { name: string; url: string; licence?: { name: string; url: string } };
  /** Whose it is by the save's name for them, when the game master wrote it: it can be written again. */
  saved?: string;
}

/** A source of biographies: the person's, or nothing when it does not know them. */
export type BioSource = (who: Who) => PersonBio | undefined;

/**
 * The game master's biography for a person no source knows (owner, 3 December): asked once per person and language
 * through the cabinet's own request (app/api/game/bio), kept in the save as the cabinet's are, and so read back by the
 * save's source.
 */
export interface BioAsk {
  ask: (name: string) => void;
  /** "loading" while it is written, "failed" when it did not come. */
  status: (name: string) => "loading" | "failed" | undefined;
  /**
   * False while a shared source that may know the person (the Wikipedia leads) has not come in or been given up on: a card
   * opened then waits, and asks the master only once it is true. Absent means true.
   */
  ready?: boolean;
  /** Called by a card that waits on `ready`, to bring that source in now instead of at its usual time. */
  prepare?: () => void;
}

/** How long the pointer or the focus rests on a portrait before its card opens (owner: resting opens it, passing over does not). */
export const BIO_OPEN_MS = 500;

/** How long after the game opens the quotes' biographies are fetched: out of the way of the map and the first panels. */
const NOTES_AFTER_MS = 2500;

/** The sources a portrait takes its card from; none outside the game, where portraits stay pictures. */
const Sources = createContext<readonly BioSource[] | null>(null);

/** Where a portrait no source knows asks for its person's biography; none without a game master. */
const Asker = createContext<BioAsk | null>(null);

/** The sources the portraits inside take their cards from, the first that knows a person winning, and where to ask when none does. */
export function PersonBios({ sources, ask = null, children }: { sources: readonly BioSource[]; ask?: BioAsk | null; children: ReactNode }) {
  return (
    <Sources.Provider value={sources}>
      <Asker.Provider value={ask}>{children}</Asker.Provider>
    </Sources.Provider>
  );
}

/** The biography a portrait's card shows: the first source's that knows the person, headed with the years where another source has them. */
export function usePersonBio({ id, name, year }: Who): PersonBio | undefined {
  const sources = useContext(Sources);
  return useMemo(() => {
    if (!sources || (!id && !name.trim())) return undefined;
    const found = sources.map((source) => source({ id, name, year })).filter((bio): bio is PersonBio => Boolean(bio?.text.trim()));
    const bio = found[0];
    if (!bio || bio.title) return bio;
    const title = found.find((b) => b.title)?.title;
    return title ? { ...bio, title } : bio;
  }, [sources, id, name, year]);
}

/** Whether a portrait has a card to open: a biography, or a game master to ask for one. */
export function useHasCard(who: Who, bio: PersonBio | undefined): boolean {
  const asker = useContext(Asker);
  const inGame = useContext(Sources) !== null;
  return Boolean(bio) || (inGame && asker !== null && who.name.trim() !== "");
}

/** The save's biographies, written for its start date (engine/bios.ts), by the person's name. */
export const savedBios =
  (state: Pick<GameState, "bios" | "bioNotes" | "date">, locale: Locale): BioSource =>
  ({ name }) => {
    const text = bioOf(state, name, locale);
    return text ? { text, notes: bioNotesOf(state, name, locale), saved: name } : undefined;
  };

/** The quotes' speakers' and the paintings' people's biographies (i18n/notes.ts), by person id – or by name in the game's year. */
export const noteBios =
  (notes: Notes): BioSource =>
  ({ id, name, year }) => {
    const key = id ?? (year === undefined ? undefined : personFor(name, year).id);
    const note = key ? notes[key] : undefined;
    return note ? { title: note[0], text: note[1] } : undefined;
  };

/** The Wikipedia leads (lib/wikiBios.ts), by person id – or by name in the game's year; `label` is how the player's language names Wikipedia. */
export const wikiBios =
  (bios: WikiBios, locale: Locale, label: string, dataLabel = "Wikidata"): BioSource =>
  ({ id, name, year }) => {
    const key = id ?? (year === undefined ? undefined : personFor(name, year).id);
    const entry = key ? bios[key] : undefined;
    if (!entry) return undefined;
    // A line built from Wikidata (no article anywhere) links the item and says its licence, not Wikipedia's.
    if (entry[2] === "wikidata") return { text: entry[0], source: { name: dataLabel, url: wikidataUrl(entry[1]), licence: WIKIDATA_LICENCE } };
    return { text: entry[0], source: { name: label, url: wikiUrl(entry[2] ?? locale, entry[1]) } };
  };

/** The one line the cabinet keeps on a minister or a deputy. */
export const officialBios =
  (state: Pick<GameState, "officials" | "deputies">): BioSource =>
  ({ name }) => {
    const line = state.officials?.find((o) => o.name === name)?.bio ?? state.deputies?.find((d) => d.name === name)?.bio;
    return line ? { text: line } : undefined;
  };

/** The quotes' and the paintings' biographies in the player's language, fetched a moment after the game opens; nothing until they come. */
export function useNoteBios(): BioSource | null {
  const { locale } = useI18n();
  const [loaded, setLoaded] = useState<{ locale: Locale; notes: Notes } | null>(null);
  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => {
      void loadNotes(locale).then((notes) => {
        if (live) setLoaded({ locale, notes });
      });
    }, NOTES_AFTER_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [locale]);
  const notes = loaded?.locale === locale ? loaded.notes : null;
  return useMemo(() => (notes ? noteBios(notes) : null), [notes]);
}

/** How long after the game opens the Wikipedia leads are fetched: after the quotes' biographies, out of the way of the map and the first panels. */
const WIKI_AFTER_MS = 4000;

/**
 * The Wikipedia leads in the player's language, fetched a moment after the game opens (or at once, by `load`, for a card that
 * waits on them): the source once they come, `settled` once they have come or could not be had, and nothing until then.
 */
export function useWikiBios(): { source: BioSource | null; settled: boolean; load: () => void } {
  const { locale, t } = useI18n();
  const [loaded, setLoaded] = useState<{ locale: Locale; bios: WikiBios | null } | null>(null);
  const started = useRef<Locale | null>(null);
  const load = useCallback(() => {
    if (started.current === locale) return;
    started.current = locale;
    void loadWikiBios(locale).then((bios) => setLoaded({ locale, bios }));
  }, [locale]);
  useEffect(() => {
    const timer = setTimeout(load, WIKI_AFTER_MS);
    return () => clearTimeout(timer);
  }, [load]);
  const settled = loaded?.locale === locale;
  const bios = settled ? loaded.bios : null;
  const label = t("bio.wikipedia");
  const dataLabel = t("bio.wikidata");
  const source = useMemo(() => (bios ? wikiBios(bios, locale, label, dataLabel) : null), [bios, locale, label, dataLabel]);
  return useMemo(() => ({ source, settled, load }), [source, settled, load]);
}

/**
 * What a game says under a biography its game master wrote, as the game gives it: that it came out in another language,
 * with a way to have it written again (LanguageNotice.tsx). The site's pages draw these cards too and carry none of it.
 */
export const BioLine = createContext<((bio: { name: string; text: string; notes?: readonly BioNote[] }) => ReactNode) | null>(null);

/** A biography's paragraphs, its marks opening their hints and the notes written with it; a text that is another's, its source and licence under it. */
export function BioText({ bio }: { bio: PersonBio }) {
  const line = useContext(BioLine);
  const extra = useMemo(() => (bio.notes?.length ? Object.fromEntries(bio.notes.map((n) => [n.id, [n.title, n.text] as const])) : undefined), [bio.notes]);
  return (
    <HistoryNotes extra={extra}>
      {bio.text
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p, i) => (
          <p key={i} className={i > 0 ? "mt-1.5" : undefined}>
            <GlossaryText text={p} />
          </p>
        ))}
      {bio.saved && line?.({ name: bio.saved, text: bio.text, notes: bio.notes })}
      {bio.source && (
        <p className="mt-1.5 text-2xs font-medium text-muted">
          <a href={bio.source.url} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted underline-offset-2 hover:text-accent">
            {bio.source.name}
          </a>{" · "}
          <a href={(bio.source.licence ?? WIKI_LICENCE).url} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted underline-offset-2 hover:text-accent">
            {(bio.source.licence ?? WIKI_LICENCE).name}
          </a>
        </p>
      )}
    </HistoryNotes>
  );
}

/**
 * A card opened before its biography: the game master asked for it, writing it, or saying it did not come. While the
 * Wikipedia leads have not come it only waits (the pulse lines, no word of writing), for they may know the person.
 */
function BioAsked({ name, asker }: { name: string; asker: BioAsk }) {
  const { t } = useI18n();
  const { ask, status, ready = true, prepare } = asker;
  // Asked as the card opens – a rest on the portrait, its focus, a tap or a long press – never for a pointer passing over,
  // and never before the leads are in: the card then fills from them, or asks.
  useEffect(() => {
    if (ready) ask(name);
    else prepare?.();
  }, [ask, name, ready, prepare]);
  if (ready && status(name) === "failed") return <p>{t("bio.failed")}</p>;
  return (
    <div role="status" className="grid gap-1.5">
      {ready && <p>{t("bio.writing")}</p>}
      <span aria-hidden className="h-2 w-44 max-w-full animate-pulse rounded bg-line" />
      <span aria-hidden className="h-2 w-28 max-w-full animate-pulse rounded bg-line" />
    </div>
  );
}

/**
 * A portrait with its person's card. The card's word is always drawn inside the game, silent while no source knows
 * the person and no game master can be asked, so a biography that comes later does not draw the picture again;
 * outside the game the portrait is just itself.
 */
export function BioCard({ who, bio, className = "", children }: { who: Who; bio: PersonBio | undefined; className?: string; children: ReactNode }) {
  const inGame = useContext(Sources) !== null;
  const asker = useContext(Asker);
  const card = useHasCard(who, bio);
  if (!inGame) return <>{children}</>;
  return (
    <Tip
      term={who.id}
      label={bio?.title ?? who.name}
      delay={BIO_OPEN_MS}
      withinControl
      silent={!card}
      className={`inline-flex shrink-0 select-none outline-none [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-accent/50 ${card ? "cursor-help" : ""} ${className}`}
      content={() => (bio ? <BioText bio={bio} /> : card && asker ? <BioAsked name={who.name} asker={asker} /> : null)}
    >
      {children}
    </Tip>
  );
}
