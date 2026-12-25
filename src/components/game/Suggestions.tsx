"use client";

import { Loader2, Sparkles } from "lucide-react";
import { createContext, useContext, useRef, useState, type Dispatch, type SetStateAction } from "react";
import Dialog from "@/components/ui/Dialog";
import type { SuggestReply, SuggestRequest, TidyAs } from "@/engine/suggest";
import { useI18n } from "@/i18n/useI18n";

/** Asks the game master for lines to pick from (engine/suggest.ts); missing while no game master is connected. */
export type Suggest = (request: SuggestRequest) => Promise<SuggestReply>;

/** The same, for any field of the game page without threading it through every panel (GameClient provides it). */
export const SuggestContext = createContext<Suggest | undefined>(undefined);

/** A field of free prose the game master may tidy: what kind of text it holds, what it holds now, and its limit. */
export type TidyField = { as: TidyAs; text: string; max?: number };

/**
 * The spark of a field of free prose (voice/Dictation.tsx): the game master writes the player's text anew, the
 * same meaning and the same kind of text, and the versions come as chips under the field; the one picked takes
 * the text's place. The chips stay only while the text is the one they were written for, unlike the orders' own
 * (OrdersPanel): here the words may have been sent since, or the field show another's text, and the panels cut a text
 * at the field's limit. Nothing without a game master, or with the field empty.
 */
export function useTidy(field: TidyField | undefined, set: Dispatch<SetStateAction<string>>, limit?: number, disabled?: boolean) {
  const { t } = useI18n();
  const suggest = useContext(SuggestContext);
  const state = useSuggestions(suggest);
  const [askedFor, setAskedFor] = useState<string | null>(null);
  const max = field?.max ?? limit ?? 1000;
  const text = field?.text.trim() ?? "";
  if (!field || !suggest) return { spark: null, chips: null };
  const spark = text ? (
    <SuggestButton
      hint={t("tidy.hint")}
      asking={state.asking}
      disabled={disabled || text.length > max}
      onClick={() => {
        // The versions of an earlier text are not this one's, not even until the new ones come.
        state.clear();
        setAskedFor(field.text);
        void state.ask({ kind: "tidy", as: field.as, text, max });
      }}
    />
  ) : null;
  const chips =
    askedFor === field.text && (state.options || state.failed) ? (
      <div className="mt-1.5">
        <SuggestChips
          options={state.options}
          failed={state.failed}
          local={state.local}
          numbersChanged={state.numbersChanged}
          onPick={(line) => {
            set(line.slice(0, max));
            setAskedFor(null);
            state.clear();
          }}
        />
      </div>
    ) : null;
  return { spark, chips };
}

/** One request at a time: its lines, whether it is on its way, and a failure to say. */
export function useSuggestions(suggest: Suggest | undefined) {
  const [options, setOptions] = useState<string[] | null>(null);
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [local, setLocal] = useState(false);
  const [numbersChanged, setNumbersChanged] = useState(false);
  const turn = useRef(0);
  const ask = async (request: SuggestRequest) => {
    if (!suggest || asking) return;
    const n = ++turn.current;
    setAsking(true);
    setFailed(false);
    try {
      const got = await suggest(request);
      if (n === turn.current) {
        setOptions(got.options);
        setLocal(got.local === true);
        setNumbersChanged(got.numbersChanged === true);
      }
    } catch {
      if (n === turn.current) setFailed(true);
    } finally {
      if (n === turn.current) setAsking(false);
    }
  };
  const clear = () => {
    turn.current += 1;
    setOptions(null);
    setLocal(false);
    setNumbersChanged(false);
    setFailed(false);
    setAsking(false);
  };
  return { options, local, numbersChanged, asking, failed, ask, clear };
}

/** The button that asks: a small spark with its hint on hover, and a spinner while the game master writes. */
export function SuggestButton({ hint, asking, disabled, onClick, size = "h-4 w-4" }: { hint: string; asking: boolean; disabled?: boolean; onClick: () => void; size?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled || asking} title={hint} aria-label={hint} className="-m-1 shrink-0 rounded-lg p-1 text-accent transition-colors hover:bg-warm disabled:opacity-50">
      {asking ? <Loader2 className={`${size} animate-spin`} /> : <Sparkles className={size} />}
    </button>
  );
}

/**
 * An order already in the turn, drafted anew by the game master: the spark on its card asks, this shows the two
 * versions to pick; the one picked takes the order's place, its marks with it (engine/orderMeta.ts).
 */
export function TidyDialog({ order, state, onPick, onClose }: { order: string | null; state: ReturnType<typeof useSuggestions>; onPick: (line: string) => void; onClose: () => void }) {
  const { t } = useI18n();
  return (
    <Dialog open={Boolean(order)} onClose={onClose} title={t("orders.tidy.title")}>
      <div className="flex flex-col gap-3">
        <p className="rounded-xl bg-page p-3 text-sm font-medium leading-relaxed text-muted">{order}</p>
        {state.asking ? (
          <p className="flex items-center gap-2 text-xs font-bold text-muted">
            <Loader2 className="h-4 w-4 animate-spin text-accent" />
            {t("orders.tidy.writing")}
          </p>
        ) : (
          <SuggestChips options={state.options} failed={state.failed} local={state.local} numbersChanged={state.numbersChanged} onPick={onPick} />
        )}
      </div>
    </Dialog>
  );
}

/**
 * The lines to pick from, each a chip that puts itself in the box; a word when none came. Versions of the player's
 * own text that a model on their computer wrote carry a line under them: a small model changes a name or a number
 * now and then (Bakhmut written «Бачмач», 13 Dec 2026), and only a number changed in digits is caught
 * (engine/suggest.ts). When that left nothing, the word says so.
 */
export function SuggestChips({
  options,
  failed,
  local,
  numbersChanged,
  onPick,
}: {
  options: string[] | null;
  failed: boolean;
  local?: boolean;
  numbersChanged?: boolean;
  onPick: (line: string) => void;
}) {
  const { t } = useI18n();
  if (failed) return <p className="text-2xs font-medium text-muted">{t("suggest.failed")}</p>;
  if (!options) return null;
  if (!options.length) return <p className="text-2xs font-medium text-muted">{t(numbersChanged ? "suggest.numbers" : "suggest.none")}</p>;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button key={o} type="button" onClick={() => onPick(o)} className="rounded-xl border border-line bg-page px-2.5 py-1.5 text-left text-xs font-semibold leading-snug text-ink transition-colors hover:border-accent hover:text-accent">
            {o}
          </button>
        ))}
      </div>
      {local && <p className="text-2xs font-medium leading-snug text-muted">{t("tidy.local")}</p>}
    </div>
  );
}
