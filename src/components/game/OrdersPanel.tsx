"use client";

import { Check, ChevronDown, Crosshair, History, Pencil, Pin, PinOff, Plus, Repeat, ScrollText, SlidersHorizontal, X } from "lucide-react";
import { useState, useSyncExternalStore, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { ui } from "@/components/ui/classes";
import Dictation from "@/components/voice/Dictation";
import { LONG_ORDERS, MAX_ORDERS } from "@/constants/app";
import { useI18n } from "@/i18n/useI18n";
import { isSendShortcut, sendModifier } from "@/lib/keys";
import { editOrder, ORDER_CHARS, takeBack } from "@/lib/orders";
import { firstPart, inPlaceOf, putIn, reworded } from "@/lib/typed";
import { SuggestButton, SuggestChips, TidyDialog, useSuggestions, type Suggest } from "./Suggestions";

interface OrdersPanelProps {
  orders: string[];
  /** Orders in force every turn until removed. */
  standing: string[];
  /** Last turn's orders, offered to repeat when nothing is written yet. */
  previous: string[];
  /** Nothing of the turn's orders may change now: a request to the game master is under way and would answer to the orders as they were. */
  disabled: boolean;
  /** The turn itself is being played: the box is closed too. While any other request runs the player may go on writing; the order is added once it is back. */
  locked?: boolean;
  /** Who gives the orders, for the box's hint: the government by default (engine/role.ts). */
  as?: "leader" | "opposition" | "minister" | "general";
  /** The game, so that what is written and not yet added outlives the panel being closed and opened. */
  draftKey?: string;
  onChange: (orders: string[]) => void;
  onStanding: (standing: string[]) => void;
  /** The special operations beside the orders (OperationsPanel), and how many run; none for the opposition. */
  operations?: ReactNode;
  operationsCount?: number;
  /** The written orders this turn offers, each added in one click (the tutorial's branching turns, engine/tutorial.ts). */
  choices?: string[];
  /** An order put into the box to edit and add, each time its number changes (the tutorial's suggestion). */
  fill?: { text: string; n: number } | null;
  /** The game master drafts what is written as an order should read (engine/suggest.ts); missing without one. */
  onSuggest?: Suggest;
  /** An order's marks on its card – entrusted, kept from, until (components/game/OrderModifiers.tsx). */
  badges?: (order: string) => ReactNode;
  /** Opens an order's settings: who carries it out, who must not know, how long it runs. */
  onConfigure?: (order: string) => void;
}

/** An order opened in its list: known by its words, as a turn that lands empties the draft and may take standing orders out before it. */
interface Opened {
  list: "draft" | "standing";
  index: number;
  order: string;
}
/** One open for editing, with its words as they are being written. */
interface Editing extends Opened {
  text: string;
}

/** The platform never changes while the page is open. */
const never = () => () => {};

/** An order opened for editing in place: Enter (or Ctrl+Enter) saves, Shift+Enter starts a line, Escape cancels. */
function OrderEditor({ text, set, locked, onSave, onCancel }: { text: string; set: Dispatch<SetStateAction<string>>; locked: boolean; onSave: () => void; onCancel: () => void }) {
  const { t } = useI18n();
  return (
    <div className="min-w-0 flex-1">
      <Dictation id="order-edit" set={set} max={ORDER_CHARS}>
        <textarea
          autoFocus
          value={text}
          maxLength={ORDER_CHARS}
          // About thirty characters a line in the panel's width; never fewer than two lines, nor more than six.
          rows={Math.min(6, Math.max(2, Math.ceil((text.length + 1) / 30)))}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              onCancel();
            } else if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              onSave();
            }
          }}
          aria-label={t("orders.edit")}
          className={`${ui.input} resize-none py-2 text-sm`}
        />
      </Dictation>
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className="text-2xs font-medium text-muted">{t("orders.editHint")}</span>
        <div className="ml-auto flex shrink-0 gap-1">
          <button type="button" onClick={onCancel} className="rounded-lg px-2 py-1 text-2xs font-bold text-muted hover:bg-page hover:text-ink">
            {t("orders.cancel")}
          </button>
          <button type="button" disabled={locked} onClick={onSave} className={`${ui.primary} px-3 py-1 text-2xs`}>
            {t("orders.save")}
          </button>
        </div>
      </div>
    </div>
  );
}

/** What each game's box holds, written and not yet added, and the order open for editing: kept while the page lives, so closing the panel or a request in flight loses nothing. */
const UNSENT = new Map<string, string>();
const REWRITTEN = new Map<string, Editing | null>();
/** A state that outlives the panel under the game's key, unless it is `empty`. */
function useKept<T>(kept: Map<string, T>, key: string | undefined, empty: T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => (key ? (kept.get(key) ?? empty) : empty));
  const set: Dispatch<SetStateAction<T>> = (next) =>
    setValue((before) => {
      const now = typeof next === "function" ? (next as (before: T) => T)(before) : next;
      if (key) {
        if (now === empty) kept.delete(key);
        else kept.set(key, now);
      }
      return now;
    });
  return [value, set];
}

/**
 * The player's orders for the coming turn, written in plain language. An
 * order can be pinned as standing policy ("keep asking the allies for aid")
 * and then goes into every turn until it is unpinned. Ctrl+Enter (Cmd+Enter
 * on a Mac) adds what is written; the turn's length is set over the map
 * (TurnLength). The government's special operations are a tab beside them.
 */
export default function OrdersPanel({ orders, standing, previous, disabled, locked = disabled, as = "leader", draftKey, onChange, onStanding, operations, operationsCount = 0, choices = [], fill = null, onSuggest, badges, onConfigure }: OrdersPanelProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<"orders" | "operations">("orders");
  // The server knows no platform; the hint names Ctrl until the browser says otherwise.
  const modifier = useSyncExternalStore(never, () => sendModifier(navigator.platform), () => "Ctrl");
  const [draft, setDraft] = useKept(UNSENT, draftKey, "");
  // The order as the game master would draft it: two versions to pick, the box keeps the player's until one is taken.
  // They are of the words it held at the click (`askedFor`), and stay when it is written on, with a line that says so,
  // until one is taken, the order is added or others are asked for.
  const tidy = useSuggestions(onSuggest);
  const [askedFor, setAskedFor] = useState<string | null>(null);
  // An order already in the turn, drafted anew: which one, and the game master's versions of it.
  const [tidying, setTidying] = useState<Opened | null>(null);
  const retidy = useSuggestions(onSuggest);
  // A suggestion put into the box once per number, while rendering, so it shows at once.
  const [filled, setFilled] = useState(0);
  if (fill && fill.n !== filled) {
    setFilled(fill.n);
    setDraft(fill.text);
    setTab("orders");
  }
  // The order open for editing, in the turn's draft or among the standing ones.
  const [editing, setEditing] = useKept<Editing | null>(REWRITTEN, draftKey, null);
  const edit = (opened: Opened) => setEditing({ ...opened, text: opened.order });
  const listOf = (list: Opened["list"]) => (list === "draft" ? orders : standing);
  /** Where an opened order stands now; -1 when the turn has taken it. */
  const placeOf = ({ list, index, order }: Opened) => (listOf(list)[index] === order ? index : listOf(list).indexOf(order));
  const editedAt = editing ? placeOf(editing) : -1;
  // Taken by a turn while it was being rewritten: the new words go into the box, for the next one.
  if (editing && editedAt < 0) {
    setEditing(null);
    const text = editing.text.trim();
    if (text && text !== editing.order) setDraft(putIn(text));
  }
  const [showLast, setShowLast] = useState(false);
  const full = orders.length + standing.length >= MAX_ORDERS;
  // Last turn's orders that are not standing already, to write again in one click.
  const repeatable = previous.filter((o) => !standing.includes(o) && !orders.includes(o));

  const add = () => {
    const [text, rest] = firstPart(draft.trim(), ORDER_CHARS);
    // While a request is under way the words wait in the box.
    if (!text || full || disabled) return;
    onChange([...orders, text]);
    // What one order cannot hold stays in the box.
    setDraft(rest);
    tidy.clear();
  };
  const save = ({ text, ...opened }: Editing) => {
    // The turn being played has the order as it was: the words wait in the editor.
    if (locked) return;
    const next = editOrder(listOf(opened.list), placeOf(opened), text);
    if (next) (opened.list === "draft" ? onChange : onStanding)(next);
    setEditing(null);
  };
  const isEditing = (list: Opened["list"], index: number) => editing?.list === list && editedAt === index;
  const editor = () => {
    if (!editing) return null;
    // While this order is the one open: words dictated for it may come once another is.
    const set: Dispatch<SetStateAction<string>> = (next) =>
      setEditing((now) => (now && now.list === editing.list && now.index === editing.index && now.order === editing.order ? { ...now, text: typeof next === "function" ? next(now.text) : next } : now));
    return <OrderEditor text={editing.text} set={set} locked={locked} onSave={() => save(editing)} onCancel={() => setEditing(null)} />;
  };
  const configureButton = (order: string, size: string) =>
    onConfigure ? (
      <button
        type="button"
        disabled={disabled}
        onClick={() => onConfigure(order)}
        className="-m-1 rounded-lg p-1 text-muted hover:bg-divider hover:text-ink"
        aria-label={t("orders.mods.open")}
        title={t("orders.mods.open")}
      >
        <SlidersHorizontal className={size} />
      </button>
    ) : null;
  // A spark on the card: the game master drafts the order anew, the player picks a version in the pop-up.
  const tidyButton = (list: Opened["list"], index: number, order: string, size: string) =>
    onSuggest ? (
      <SuggestButton
        hint={t("orders.tidy.hint")}
        size={size}
        asking={retidy.asking && tidying?.list === list && tidying.index === index}
        disabled={disabled}
        onClick={() => {
          setTidying({ list, index, order });
          void retidy.ask({ kind: "order", text: order });
        }}
      />
    ) : null;
  const editButton = (opened: Opened, size: string) => (
    <button
      type="button"
      disabled={disabled}
      onClick={() => edit(opened)}
      className="-m-1 rounded-lg p-1 text-muted hover:bg-divider hover:text-ink"
      aria-label={t("orders.edit")}
      title={t("orders.edit")}
    >
      <Pencil className={size} />
    </button>
  );

  const tabs = operations ? (
    <div className="grid grid-cols-2 gap-1 rounded-xl bg-page p-1" role="tablist">
      {(
        [
          { id: "orders", icon: ScrollText, label: t("orders.tab.orders") },
          { id: "operations", icon: Crosshair, label: `${t("orders.tab.operations")}${operationsCount ? ` · ${operationsCount}` : ""}` },
        ] as const
      ).map(({ id, icon: Icon, label }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={tab === id}
          onClick={() => setTab(id)}
          className={`${ui.segment} flex min-w-0 items-center justify-center gap-1.5 ${tab === id ? `${ui.segmentOn} bg-surface shadow-sm` : ui.segmentOff}`}
        >
          <Icon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{label}</span>
        </button>
      ))}
    </div>
  ) : null;

  if (operations && tab === "operations")
    return (
      <div className="flex flex-col gap-4">
        {tabs}
        {operations}
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      {tabs}
      <div data-tour="orders-input">
        <Dictation
          id="orders"
          set={setDraft}
          max={1000}
          disabled={locked || full}
          spark={onSuggest && draft.trim() && draft.length <= ORDER_CHARS && <SuggestButton hint={t("orders.tidy.hint")} asking={tidy.asking} disabled={disabled || full} onClick={() => { tidy.clear(); setAskedFor(draft); void tidy.ask({ kind: "order", text: draft }); }} />}
        >
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (!isSendShortcut({ key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, isComposing: e.nativeEvent.isComposing })) return;
              e.preventDefault();
              add();
            }}
            rows={3}
            maxLength={1000}
            disabled={locked || full}
            placeholder={t(as === "leader" ? "game.orders.placeholder" : (`game.orders.placeholder.${as}` as const))}
            className={`${ui.input} resize-none`}
          />
        </Dictation>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
          <span className="min-w-40 flex-1 text-2xs font-medium leading-snug text-muted">
            {full ? (
              t("game.orders.limit", { n: MAX_ORDERS })
            ) : orders.length + standing.length > LONG_ORDERS ? (
              // Past a dozen: every order is one more the game master answers, and the turn takes longer to write.
              t("game.orders.longer", { n: orders.length + standing.length, max: MAX_ORDERS })
            ) : (
              <>
                {t("game.orders.hint")}{" "}
                <kbd className="whitespace-nowrap rounded border border-line sheet px-1 py-px font-sans text-2xs font-bold text-ink">{modifier}+Enter</kbd>
              </>
            )}
          </span>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <button type="button" onClick={add} disabled={disabled || full || !draft.trim()} className={`${ui.secondary} shrink-0 px-3 py-2 text-xs`}>
              <Plus className="h-4 w-4" />
              {t("game.orders.add")}
            </button>
          </div>
        </div>
        {onSuggest && askedFor !== null && (tidy.options || tidy.failed) && (
          <div className="mt-2">
            <SuggestChips
              options={tidy.options}
              failed={tidy.failed}
              local={tidy.local}
              numbersChanged={tidy.numbersChanged}
              onPick={(line) => {
                setDraft(inPlaceOf(askedFor, line));
                tidy.clear();
              }}
            />
            {/* Under them: it comes while the player types, and may not move what they are about to press. */}
            {!tidy.failed && Boolean(tidy.options?.length) && reworded(askedFor, draft) && (
              <p className="mt-1.5 text-2xs font-medium leading-snug text-muted">{t("orders.tidy.earlier")}</p>
            )}
          </div>
        )}
      </div>

      {choices.length > 0 && (
        <section data-tour="orders-choices">
          <div className={`${ui.label} mb-1.5`}>{t("orders.choices")}</div>
          <p className="mb-2 text-2xs font-medium leading-snug text-muted">{t("orders.choicesNote")}</p>
          <div className="grid gap-1.5">
            {choices.map((text) => {
              const given = orders.includes(text);
              return (
                <button
                  key={text}
                  type="button"
                  disabled={disabled || full || given}
                  aria-pressed={given}
                  onClick={() => onChange([...orders, text])}
                  className={`${ui.secondary} w-full justify-start px-3 py-2 text-left text-xs`}
                >
                  {given ? <Check className="h-4 w-4 shrink-0" /> : <Plus className="h-4 w-4 shrink-0" />}
                  <span className="min-w-0 flex-1">{text}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {standing.length > 0 && (
        <section>
          <div className={`${ui.label} mb-1.5 flex items-center gap-1.5`}>
            <Pin className="h-3.5 w-3.5" />
            {t("orders.standing")}
          </div>
          <ul className="grid gap-1.5">
            {standing.map((order, i) => (
              <li key={order} className="flex items-start gap-2.5 rounded-xl bg-page px-3 py-2">
                <Pin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                {isEditing("standing", i) ? (
                  editor()
                ) : (
                  // The text the whole width; under it the order's marks and its small buttons.
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => edit({ list: "standing", index: i, order })}
                      title={t("orders.edit")}
                      className="whitespace-pre-wrap break-words text-left text-xs font-medium text-ink"
                    >
                      {order}
                    </button>
                    <div className="flex items-center gap-2">
                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">{badges?.(order)}</div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {configureButton(order, "h-3.5 w-3.5")}
                        {tidyButton("standing", i, order, "h-3.5 w-3.5")}
                        {editButton({ list: "standing", index: i, order }, "h-3.5 w-3.5")}
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => onStanding(standing.filter((o) => o !== order))}
                          className="-m-1 rounded-lg p-1 text-muted hover:bg-divider hover:text-ink"
                          aria-label={t("orders.unpin")}
                          title={t("orders.unpin")}
                        >
                          <PinOff className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-1.5 text-2xs font-medium text-muted">{t("orders.standingNote")}</p>
        </section>
      )}

      {orders.length === 0 && repeatable.length > 0 && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(repeatable.slice(0, Math.max(0, MAX_ORDERS - standing.length)))}
          className={`${ui.secondary} w-full px-3 py-2.5 text-xs`}
        >
          <Repeat className="h-4 w-4" />
          {t("orders.repeat", { n: repeatable.length })}
        </button>
      )}

      {orders.length === 0 ? (
        standing.length === 0 && <p className="rounded-xl border-2 border-dashed border-line px-4 py-6 text-center text-xs font-medium text-muted">{t("game.orders.empty")}</p>
      ) : (
        <ol className="grid gap-2">
          {orders.map((order, i) => (
            <li key={i} className="group flex items-start gap-3 rounded-xl border border-line sheet p-3">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-ink text-2xs font-black text-on-ink tabular-nums">{i + 1}</span>
              {isEditing("draft", i) ? (
                editor()
              ) : (
                // The text the whole width; under it the order's marks and its small buttons.
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => edit({ list: "draft", index: i, order })}
                    title={t("orders.edit")}
                    className="whitespace-pre-wrap break-words text-left text-sm font-medium text-ink"
                  >
                    {order}
                  </button>
                  <div className="flex items-center gap-2">
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">{badges?.(order)}</div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {configureButton(order, "h-4 w-4")}
                      {tidyButton("draft", i, order, "h-4 w-4")}
                      {editButton({ list: "draft", index: i, order }, "h-4 w-4")}
                      <button
                        type="button"
                        disabled={disabled || standing.includes(order)}
                        onClick={() => {
                          onStanding([...standing, order]);
                          onChange(orders.filter((_, j) => j !== i));
                        }}
                        className="-m-1 rounded-lg p-1 text-muted hover:bg-divider hover:text-accent"
                        aria-label={t("orders.pin")}
                        title={t("orders.pin")}
                      >
                        <Pin className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onChange(orders.filter((_, j) => j !== i))}
                        className="-m-1 rounded-lg p-1 text-muted hover:bg-red-50 hover:text-red-600"
                        aria-label={t("game.orders.remove")}
                        title={t("game.orders.remove")}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}

      {previous.length > 0 && (
        <section>
          <button type="button" onClick={() => setShowLast((v) => !v)} aria-expanded={showLast} className={`${ui.label} flex w-full items-center justify-between gap-2 hover:text-ink`}>
            <span className="flex items-center gap-1.5">
              <History className="h-3.5 w-3.5" />
              {t("orders.lastTurn", { n: previous.length })}
            </span>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showLast ? "rotate-180" : ""}`} />
          </button>
          {showLast && (
            <ul className="mt-1.5 grid gap-1.5">
              {previous.map((order) => {
                const back = takeBack(orders, standing, order, MAX_ORDERS);
                return (
                  <li key={order} className="rounded-xl bg-page px-3 py-2">
                    <p className="whitespace-pre-wrap break-words text-xs font-medium text-ink">{order}</p>
                    <button
                      type="button"
                      disabled={disabled || !back}
                      onClick={() => {
                        if (!back) return;
                        if (back.draft !== orders) onChange(back.draft);
                        edit({ list: "draft", index: back.index, order });
                      }}
                      className="mt-1 inline-flex items-center gap-1 text-2xs font-bold text-muted hover:text-ink disabled:opacity-50"
                    >
                      <Pencil className="h-3 w-3" />
                      {t("orders.reuse")}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
      <TidyDialog
        order={tidying?.order ?? null}
        state={retidy}
        onPick={(line) => {
          if (locked) return;
          // Taken by a turn since it was asked for: the version picked waits in the box, as an edit does.
          if (tidying && placeOf(tidying) < 0) setDraft(putIn(line));
          else if (tidying) {
            // Not by `save`, which closes the editor: another order may be open in it.
            const next = editOrder(listOf(tidying.list), placeOf(tidying), line);
            if (next) (tidying.list === "draft" ? onChange : onStanding)(next);
          }
          setTidying(null);
          retidy.clear();
        }}
        onClose={() => {
          setTidying(null);
          retidy.clear();
        }}
      />
    </div>
  );
}
