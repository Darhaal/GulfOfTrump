"use client";

import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

/**
 * The game's hints, as Crusader Kings 3 has them (owner, 27 November 2026): a
 * hint opens when the pointer rests on its word, and locks once it has rested
 * there a moment longer – a small circle in the hint's corner fills meanwhile.
 * A locked hint can be entered, and a highlighted word inside it, rested on,
 * opens a hint of its own, so a chain of them can be followed down to what a
 * word means.
 *
 * - A hint that has not locked stays while the pointer is on its word or in
 *   the hint itself, and keeps filling its circle there; it closes as soon as
 *   the pointer leaves both (owner, 28 November).
 * - A locked one stays while the pointer is on its word, in it or in a hint
 *   opened inside it. Once the pointer leaves them all it waits about two
 *   seconds for the pointer to come back, the innermost first (owner, 28
 *   November) – but closes at once when the pointer went back up the chain or
 *   another hint opens elsewhere.
 * - A click locks at once; a tap on a touch screen, or Enter or Space, locks
 *   it until a tap or a press outside the chain, a second tap, or Escape.
 * - Keyboard focus on a word opens its hint while the focus stays in the chain.
 * - Tab goes from the word into an open hint with something to press in it – a
 *   source's link, a button – through it, and on from the word; Shift and Tab go
 *   back to the word. A hint of words alone is passed by: Enter goes into it. In
 *   a control, whose Enter is its own, Tab goes to the words too.
 * - Escape closes the innermost open hint and gives the focus back to its word; a dialog the hint is in waits for the next.
 * - Chains go no deeper than MAX_DEPTH; a word already explained further up
 *   the chain opens nothing again, so a loop of terms cannot open forever.
 * - A hint may ask for a longer rest before it opens (`delay`): a person's
 *   card on a portrait opens for a pointer resting on it, not for one
 *   passing over a row of them (owner, 2 December); the keyboard's focus
 *   waits as long.
 * - A word inside a control – a portrait on a minister's button – leaves the
 *   control its click, its tap and its focus (`withinControl`): the control's
 *   keyboard focus opens the hint, and on a touch screen a long press does.
 *
 * A hint is drawn fixed, in a portal, so a panel that scrolls or clips does
 * not cut it, and placed below its word – above when there is no room –
 * within the screen.
 */

/** How deep a chain of hints goes: a word inside the third hint is highlighted but opens nothing. */
export const MAX_DEPTH = 3;
/** Rest a moment before a hint opens, so a pointer passing over a row does not flash them all. */
const OPEN_MS = 150;
/** How long the pointer rests on a word, its hint open, before the hint locks. */
export const LOCK_MS = 700;
/** The lock circle's length (r = 5): globals.css's `tip-lock` draws it from empty to whole. */
const RING = 31.42;
/** How soon a hint that has not locked closes once the pointer leaves it and its word. */
const SLIP_MS = 100;
/** How soon a locked hint closes when the pointer goes back up its chain, to a hint or a word above it. */
const CLOSE_MS = 300;
/** How long a locked hint waits for the pointer that left its chain to come back. */
export const GRACE_MS = 2000;
/** The room kept between a hint and the screen's edge or its word. */
const EDGE = 8;
const GAP = 6;
/** How long a finger rests on a word inside a control before its hint opens: a tap is the control's. */
export const PRESS_MS = 500;
/** How far a finger may drift during that press, in pixels, before it counts as a scroll. */
const PRESS_SLOP = 10;
/** What counts as a control around a word: its click, tap and focus are the control's. */
const CONTROL = "button, a[href], summary, [role=button], [role=tab], [role=option], [role=menuitem], [role=radio], [role=checkbox]";

/**
 * How a hint is held: not locked; locked by resting on it or by a click, until
 * the pointer leaves the chain; locked by a tap or a key, until a press
 * outside it or Escape.
 */
type Lock = "none" | "hover" | "stay";

interface Chain {
  /** How many hints this element sits inside: 0 outside any. */
  depth: number;
  /** The ids of the hints it sits inside, the outermost first. */
  path: string[];
  /** The glossary terms those hints explain, so a term does not open itself again. */
  terms: string[];
  /**
   * A hint opened inside another tells it so, and the outer one stays while it
   * is open. When the inner one closes it says how long it already waited
   * (Infinity: it was closed, the outer one goes at once if nothing holds it)
   * and where the pointer went, so the outer one waits only the rest.
   */
  hold: (on: boolean, waited?: number, toward?: EventTarget | null) => void;
}

const ChainContext = createContext<Chain>({ depth: 0, path: [], terms: [], hold: () => {} });

/** Where an element sits among the hints: its depth and the terms already explained above it. */
export const useTipChain = () => useContext(ChainContext);

/** The open hints, innermost last: Escape closes only the top one. */
const openStack: string[] = [];

/** Locked hints waiting for the pointer to come back: a hint that opens elsewhere ends their wait. */
const waiting = new Map<string, () => void>();

/**
 * Whether the last input was a press of the pointer: the focus a click or a
 * tap brings holds no hint – the pointer does, so a clicked hint still closes
 * once the pointer leaves it. Focus from the keyboard holds it.
 */
let byPointer = false;
if (typeof document !== "undefined") {
  document.addEventListener("pointerdown", () => (byPointer = true), true);
  document.addEventListener("keydown", () => (byPointer = false), true);
}

/** What is pressed in a hint, and all that takes the keyboard's focus there: the words with hints of their own too. */
const PRESSED = "a[href], button:not([disabled])";
const STOPS = `${PRESSED}, [tabindex="0"]`;

/** Tab, with Shift or without, that nothing else has taken. */
const isTab = (e: Pick<globalThis.KeyboardEvent, "key" | "altKey" | "ctrlKey" | "metaKey" | "defaultPrevented">) => e.key === "Tab" && !e.altKey && !e.ctrlKey && !e.metaKey && !e.defaultPrevented;

type Tag = "span" | "button" | "div" | "li" | "td" | "dt" | "dd" | "p";

export interface TipProps extends Omit<HTMLAttributes<HTMLElement>, "content"> {
  /** What the hint says; a function is called only when it opens. */
  content: ReactNode | (() => ReactNode);
  /** The hint's heading. */
  label?: ReactNode;
  /** The glossary term the hint explains, so the chain does not open it again inside itself. */
  term?: string;
  /** The element the word is drawn as; a span by default, made focusable. */
  as?: Tag;
  /** A click locks the hint (the default); off for a control whose click does something else – it then just hides the hint. */
  pinnable?: boolean;
  /** No hint for now (a dropdown of the same control is open, a portrait's biography has not come); a word that is not a button is then no focus stop. */
  silent?: boolean;
  /** How long, in ms, the pointer or the keyboard's focus rests on the word before the hint opens; a short moment for the pointer and none for the focus by default. */
  delay?: number;
  /**
   * The word may sit inside a control (a button, a tab), found around it once drawn: there the word takes no focus of
   * its own, the control's keyboard focus opens the hint, a click or a tap goes to the control and hides the hint, and
   * a long press on a touch screen opens it without pressing the control. Outside one the word behaves as any.
   */
  withinControl?: boolean;
  /** A button's own type and disabled state, passed through. */
  type?: "button" | "submit";
  disabled?: boolean;
  children: ReactNode;
}

/** Where a hint reports that it shows or hides: a TipWatch around it, if any. */
const WatchContext = createContext<((id: string, open: boolean) => void) | null>(null);

/**
 * A part of the page that waits while it is read: told when the first hint
 * opened inside it shows and when the last one hides, nested hints included –
 * a reel or a rotating line stays on its picture meanwhile.
 */
export function TipWatch({ onChange, children }: { onChange: (open: boolean) => void; children: ReactNode }) {
  const open = useRef(new Set<string>());
  const report = useCallback(
    (id: string, on: boolean) => {
      const shown = open.current;
      const before = shown.size > 0;
      if (on) shown.add(id);
      else shown.delete(id);
      if (shown.size > 0 !== before) onChange(shown.size > 0);
    },
    [onChange],
  );
  return <WatchContext.Provider value={report}>{children}</WatchContext.Provider>;
}

const MARK = "pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 overflow-visible";

/**
 * The lock's mark in a hint's corner: a grey ring fills with orange while the
 * pointer rests on the word (owner, 27 November); once the hint locks, an
 * orange disc with a padlock in it (owner's choice of four, 28 November).
 */
function LockMark({ locked }: { locked: boolean }) {
  if (!locked)
    return (
      <svg aria-hidden viewBox="0 0 12 12" className={MARK}>
        <g transform="rotate(-90 6 6)">
          <circle cx="6" cy="6" r="5" fill="none" strokeWidth="2" className="stroke-ink/15" />
          <circle
            cx="6"
            cy="6"
            r="5"
            fill="none"
            strokeWidth="2"
            strokeDasharray={RING}
            className="stroke-accent"
            style={{ strokeDashoffset: RING, animation: `tip-lock ${LOCK_MS}ms linear forwards` }}
          />
        </g>
      </svg>
    );
  return (
    <svg aria-hidden viewBox="0 0 12 12" className={MARK} style={{ animation: "tip-ready 400ms ease-out" }}>
      <circle cx="6" cy="6" r="6" className="fill-accent" />
      <g transform="translate(6 6.2) scale(0.62) translate(-6 -6)">
        <path d="M3.9 5.4V4a2.1 2.1 0 0 1 4.2 0v1.4" fill="none" strokeWidth="1.4" strokeLinecap="round" className="stroke-page" />
        <rect x="2.4" y="5.2" width="7.2" height="5.6" rx="1.3" className="fill-page" />
        <circle cx="6" cy="7.9" r="0.9" className="fill-accent" />
      </g>
    </svg>
  );
}

export default function Tip({ content, label, term, as = "span", pinnable = true, silent = false, delay, withinControl = false, children, className, ...rest }: TipProps) {
  const chain = useContext(ChainContext);
  const id = useId();
  const tipId = `tip-${id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [open, setOpenState] = useState(false);
  // A silenced hint (its control's dropdown is open) is not drawn.
  const visible = open && !silent;
  const watch = useContext(WatchContext);
  useEffect(() => {
    watch?.(tipId, visible);
  }, [watch, tipId, visible]);
  useEffect(() => () => watch?.(tipId, false), [watch, tipId]);
  const [lock, setLockState] = useState<Lock>("none");
  // The pointer rests on the word and the lock's line is filling.
  const [resting, setResting] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const popup = useRef<HTMLDivElement | null>(null);
  // What keeps the hint open besides a lock that stays: the pointer on the word or in the hint, the focus in either, hints opened inside it.
  const sources = useRef({ trigger: false, popup: false, focus: false, children: 0 });
  const timers = useRef<{ open?: ReturnType<typeof setTimeout>; close?: ReturnType<typeof setTimeout>; lock?: ReturnType<typeof setTimeout>; press?: ReturnType<typeof setTimeout> }>({});
  // The control the word sits in, when it may sit in one (withinControl): its click, tap and focus are the control's.
  const [host, setHost] = useState<HTMLElement | null>(null);
  // Where a finger came down on the word inside a control, and whether its long press opened the hint: the tap that ends it is not the control's.
  const press = useRef({ x: 0, y: 0, opened: false });
  // A click on a control whose click does something else hides the hint until the pointer leaves it.
  const muted = useRef(false);
  // The focus is being given back to the word (giveBack): that opens no hint.
  const givingBack = useRef(false);
  // The kind of the last press on the word: a tap locks for good, a click until the pointer leaves.
  const pressed = useRef<string>("mouse");
  // The state, read by timers and handlers between renders.
  const openRef = useRef(false);
  const lockRef = useRef<Lock>("none");
  const setOpen = useCallback((on: boolean) => {
    openRef.current = on;
    setOpenState(on);
  }, []);
  const setLock = useCallback((to: Lock) => {
    lockRef.current = to;
    setLockState(to);
  }, []);

  // Where the pointer went when it last left the word, the hint or a hint inside it.
  const toward = useRef<EventTarget | null>(null);
  // How long this hint waited before it closed on its own, told to the hint above it; Infinity when something closed it.
  const spent = useRef(Infinity);

  const clear = useCallback(
    (which: "open" | "close" | "lock" | "press") => {
      const timer = timers.current[which];
      if (timer) clearTimeout(timer);
      timers.current[which] = undefined;
      if (which === "lock") setResting(false);
      if (which === "close") waiting.delete(tipId);
    },
    [tipId],
  );
  // The pointer on the word or in the hint keeps it, locked or not (owner, 28 November); so do the focus and hints opened inside it.
  const active = () => {
    const s = sources.current;
    return s.trigger || s.popup || s.focus || s.children > 0;
  };
  /** Whether the pointer went back up the chain: into a hint above this one, or onto the word of one. */
  const chainPath = chain.path;
  const upChain = useCallback(
    (node: EventTarget | null) => {
      if (!(node instanceof Element) || chainPath.length === 0) return false;
      const layer = node.closest("[data-tip-path]")?.getAttribute("data-tip-path")?.split(" ") ?? [];
      const word = node.closest("[data-tip-word]")?.getAttribute("data-tip-word");
      return chainPath.some((id) => id === word || layer.includes(id));
    },
    [chainPath],
  );
  /** Hides the hint and forgets its lock; what the pointer and the focus are on stays known. */
  const hide = useCallback(() => {
    clear("open");
    clear("close");
    clear("lock");
    setLock("none");
    setOpen(false);
  }, [clear, setLock, setOpen]);
  const close = useCallback(() => {
    sources.current = { trigger: false, popup: false, focus: false, children: 0 };
    hide();
  }, [hide]);
  /**
   * Keeps the hint or lets it close by what holds it now. Let go, it waits: a
   * moment if it has not locked, a little longer if the pointer went back up
   * the chain, about two seconds if it left the chain. `waited` is the part of
   * that wait a hint inside this one has already spent; Infinity closes at once.
   * The lock's count runs on meanwhile and is dropped only when the hint closes.
   */
  const sync = useCallback(
    (waited = 0) => {
      if (lockRef.current === "stay" || active()) {
        clear("close");
        return;
      }
      clear("open");
      if (timers.current.close) return;
      const wait = lockRef.current === "none" ? SLIP_MS : upChain(toward.current) ? CLOSE_MS : GRACE_MS;
      const left = Math.max(0, wait - waited);
      const end = () => {
        clear("close");
        if (lockRef.current === "stay" || active()) return;
        spent.current = waited + left;
        hide();
      };
      if (left === 0) {
        end();
        return;
      }
      timers.current.close = setTimeout(end, left);
      // A hint opening elsewhere ends a long wait at once, so two hints are never shown apart.
      if (left > CLOSE_MS)
        waiting.set(tipId, () => {
          clear("close");
          if (lockRef.current !== "stay" && !active()) hide();
        });
    },
    [clear, hide, tipId, upChain],
  );
  /** Starts the lock's count while the pointer rests on the word of an open hint or in the hint itself. */
  const startLock = () => {
    const s = sources.current;
    if (lockRef.current !== "none" || timers.current.lock || !(s.trigger || s.popup) || !openRef.current) return;
    setResting(true);
    timers.current.lock = setTimeout(() => {
      timers.current.lock = undefined;
      setResting(false);
      if ((sources.current.trigger || sources.current.popup) && openRef.current && lockRef.current === "none") setLock("hover");
    }, LOCK_MS);
  };
  const show = (delay: number) => {
    if (silent || muted.current) return;
    clear("close");
    if (openRef.current) {
      startLock();
      return;
    }
    if (delay <= 0) {
      clear("open");
      setOpen(true);
    } else if (!timers.current.open) {
      timers.current.open = setTimeout(() => {
        timers.current.open = undefined;
        if (!active()) return;
        setOpen(true);
        startLock();
      }, delay);
    }
  };
  /** Locks the hint open at once: by a click until the pointer leaves the chain, by a tap or a key until a press outside it. */
  const lockNow = (to: Exclude<Lock, "none">) => {
    clear("close");
    clear("lock");
    setLock(to);
    setOpen(true);
  };

  /** Gives the focus back to the word, or to the control around it, and leaves the hint as it is, open or closed. */
  const giveBack = useCallback(() => {
    givingBack.current = true;
    (host ?? trigger.current)?.focus();
    givingBack.current = false;
  }, [host]);
  const stops = () => [...(popup.current?.querySelectorAll<HTMLElement>(STOPS) ?? [])];
  /** Tab on the word goes into its open hint: where there is something to press in it, or, in a control, anything at all. */
  const tabIn = (e: Pick<globalThis.KeyboardEvent, "key" | "shiftKey" | "altKey" | "ctrlKey" | "metaKey" | "defaultPrevented" | "preventDefault">) => {
    if (!isTab(e) || e.shiftKey || document.activeElement !== (host ?? trigger.current)) return;
    const all = stops();
    if (!all.length || !(host || all.some((el) => el.matches(PRESSED)))) return;
    e.preventDefault();
    all[0].focus();
  };
  /** Tab past the hint's last stop leaves it, closed, and goes on from the word; Shift and Tab before its first go back to the word. */
  const tabOut = (e: KeyboardEvent) => {
    if (!isTab(e)) return;
    const all = stops();
    const at = document.activeElement;
    if (e.shiftKey && at === all[0]) {
      e.preventDefault();
      giveBack();
    } else if (!e.shiftKey && at === all.at(-1)) {
      // The browser then moves on from the word, which has the focus by now; a hint around it does the same if the word is its last stop.
      giveBack();
      close();
    }
  };

  // The hint above this one stays while this one is open; when this one closes, the one above waits only what is left of its own wait.
  // A hint that opens ends the wait of locked hints the pointer left elsewhere.
  const parentHold = chain.hold;
  useEffect(() => {
    if (!open) return;
    parentHold(true);
    openStack.push(tipId);
    for (const [id, end] of [...waiting]) if (id !== tipId && !chainPath.includes(id)) end();
    return () => {
      const at = openStack.lastIndexOf(tipId);
      if (at >= 0) openStack.splice(at, 1);
      parentHold(false, spent.current, toward.current);
      spent.current = Infinity;
    };
  }, [open, parentHold, tipId, chainPath]);

  // Timers do not outlive the word.
  useEffect(
    () => () => {
      for (const timer of Object.values(timers.current)) if (timer) clearTimeout(timer);
      waiting.delete(tipId);
    },
    [tipId],
  );

  // Escape closes the innermost hint; a press or a tap outside the chain closes this one.
  useEffect(() => {
    if (!open) return;
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || openStack.at(-1) !== tipId) return;
      // This press is the hint's: a dialog around it (ui/Dialog.tsx) listens on the window, after the document.
      e.stopPropagation();
      const focusInside = popup.current?.contains(document.activeElement);
      close();
      if (focusInside) giveBack();
    };
    const away = (e: globalThis.PointerEvent) => {
      const target = e.target as Element | null;
      if (!target || trigger.current?.contains(target)) return;
      const layer = target.closest?.("[data-tip-path]");
      if (layer && layer.getAttribute("data-tip-path")!.split(" ").includes(tipId)) return;
      close();
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", away);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", away);
    };
  }, [open, tipId, close, giveBack]);
  // What had the focus in the hint is gone from it – the button that had a biography written again, once it came: the word takes it, and the hint stays.
  useEffect(() => {
    if (visible && sources.current.focus && document.activeElement === document.body) giveBack();
  });

  // The control around a word that may sit in one, once both are drawn.
  useLayoutEffect(() => {
    setHost(withinControl ? (trigger.current?.parentElement?.closest<HTMLElement>(CONTROL) ?? null) : null);
  }, [withinControl]);
  // Inside a control its keyboard focus opens the hint, after the same rest, and the control is described by it while it shows.
  const hostFocus = useEffectEvent((on: boolean, to: EventTarget | null) => {
    if (on) {
      if (byPointer || givingBack.current) return;
      sources.current.focus = true;
      show(delay ?? 0);
      return;
    }
    if (within(to, popup.current)) return;
    sources.current.focus = false;
    sync();
  });
  const hostTab = useEffectEvent((e: globalThis.KeyboardEvent) => tabIn(e));
  useEffect(() => {
    if (!host) return;
    const focus = () => hostFocus(true, null);
    const blur = (e: globalThis.FocusEvent) => hostFocus(false, e.relatedTarget);
    const tab = (e: globalThis.KeyboardEvent) => hostTab(e);
    host.addEventListener("focus", focus);
    host.addEventListener("blur", blur);
    host.addEventListener("keydown", tab);
    return () => {
      host.removeEventListener("focus", focus);
      host.removeEventListener("blur", blur);
      host.removeEventListener("keydown", tab);
    };
  }, [host]);
  // The control's own browser tooltip (its title) waits meanwhile, so the two do not cover each other.
  useEffect(() => {
    if (!host || !visible) return;
    const own = host.getAttribute("aria-describedby");
    host.setAttribute("aria-describedby", own ? `${own} ${tipId}` : tipId);
    const title = host.getAttribute("title");
    if (title !== null) host.removeAttribute("title");
    return () => {
      const left = (host.getAttribute("aria-describedby") ?? "").split(" ").filter((id) => id && id !== tipId);
      if (left.length) host.setAttribute("aria-describedby", left.join(" "));
      else host.removeAttribute("aria-describedby");
      if (title !== null) host.setAttribute("title", title);
    };
  }, [host, visible, tipId]);

  // Below the word, or above it when there is no room below; never past the screen's edges. Follows the word as the
  // page scrolls, and the hint as it grows: a biography comes after the hint opens (Term.tsx, HistoryNotes), and
  // placed for its "…" it ran past the screen's edge (owner, 1 December). Taller than the screen, it scrolls.
  const place = useCallback(() => {
    const t = trigger.current?.getBoundingClientRect();
    const p = popup.current;
    if (!t || !p) return;
    const w = p.offsetWidth;
    const h = p.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const below = t.bottom + GAP;
    const above = t.top - GAP - h;
    const top = below + h <= vh - EDGE || above < EDGE ? Math.max(EDGE, Math.min(below, vh - EDGE - h)) : above;
    const left = Math.max(EDGE, Math.min(t.left, vw - EDGE - w));
    setPos((old) => (old && old.left === left && old.top === top ? old : { left, top }));
  }, []);
  useLayoutEffect(() => {
    if (!visible) return;
    place();
    const again = () => place();
    window.addEventListener("resize", again);
    window.addEventListener("scroll", again, true);
    const grows = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(again);
    if (popup.current) grows?.observe(popup.current);
    return () => {
      window.removeEventListener("resize", again);
      window.removeEventListener("scroll", again, true);
      grows?.disconnect();
    };
  }, [visible, place]);

  // What hints inside this one tell it.
  const hold = useCallback(
    (on: boolean, waited = Infinity, node: EventTarget | null = null) => {
      sources.current.children = Math.max(0, sources.current.children + (on ? 1 : -1));
      if (on) {
        sync();
        return;
      }
      // A hint inside that closed on its own spent part of the wait already: this one waits only the rest.
      toward.current = node;
      sync(waited);
    },
    [sync],
  );
  const inner = useMemo<Chain>(
    () => ({ depth: chain.depth + 1, path: [...chain.path, tipId], terms: term ? [...chain.terms, term] : chain.terms, hold }),
    [chain.depth, chain.path, chain.terms, tipId, term, hold],
  );

  const mouse = (e: PointerEvent) => e.pointerType !== "touch";
  const focusInside = () => requestAnimationFrame(() => stops()[0]?.focus());
  const within = (node: EventTarget | null, ...roots: (Element | null)[]) => node instanceof Node && roots.some((r) => r?.contains(node));

  const triggerProps = {
    ...rest,
    ref: (el: HTMLElement | null) => {
      trigger.current = el;
    },
    className,
    "data-tip-word": tipId,
    // Inside a control the control takes the focus, and its focus opens the hint; a silent word is no stop of its own.
    tabIndex: as === "button" || host || silent ? rest.tabIndex : (rest.tabIndex ?? 0),
    type: as === "button" ? (rest.type ?? "button") : undefined,
    "aria-describedby": visible && !host ? tipId : rest["aria-describedby"],
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      rest.onPointerDown?.(e);
      pressed.current = e.pointerType;
      press.current.opened = false;
      clear("press");
      // A finger resting on a word inside a control opens its hint; a tap stays the control's.
      if (!host || e.pointerType !== "touch" || silent) return;
      press.current.x = e.clientX;
      press.current.y = e.clientY;
      timers.current.press = setTimeout(() => {
        timers.current.press = undefined;
        press.current.opened = true;
        lockNow("stay");
      }, PRESS_MS);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      rest.onPointerMove?.(e);
      if (timers.current.press && Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > PRESS_SLOP) clear("press");
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      rest.onPointerUp?.(e);
      clear("press");
    },
    onPointerCancel: (e: PointerEvent<HTMLElement>) => {
      rest.onPointerCancel?.(e);
      clear("press");
    },
    // The long press's own menu (save the picture, copy) gives way to the hint.
    onContextMenu: (e: MouseEvent<HTMLElement>) => {
      rest.onContextMenu?.(e);
      if (timers.current.press || press.current.opened) e.preventDefault();
    },
    onPointerEnter: (e: PointerEvent<HTMLElement>) => {
      rest.onPointerEnter?.(e);
      if (!mouse(e)) return;
      sources.current.trigger = true;
      show(delay ?? OPEN_MS);
    },
    onPointerLeave: (e: PointerEvent<HTMLElement>) => {
      rest.onPointerLeave?.(e);
      muted.current = false;
      if (!mouse(e)) return;
      sources.current.trigger = false;
      toward.current = e.relatedTarget;
      sync();
    },
    onFocus: (e: FocusEvent<HTMLElement>) => {
      rest.onFocus?.(e);
      if (byPointer || givingBack.current) return;
      sources.current.focus = true;
      show(delay ?? 0);
    },
    onBlur: (e: FocusEvent<HTMLElement>) => {
      rest.onBlur?.(e);
      if (within(e.relatedTarget, popup.current)) return;
      sources.current.focus = false;
      sync();
    },
    onClick: (e: MouseEvent<HTMLElement>) => {
      // The tap that ends a long press, or one on a hint a long press opened, is not the control's.
      if (host && (press.current.opened || (pressed.current === "touch" && lockRef.current === "stay"))) {
        e.preventDefault();
        e.stopPropagation();
        if (!press.current.opened) close();
        press.current.opened = false;
        pressed.current = "mouse";
        return;
      }
      rest.onClick?.(e);
      if (silent) return;
      if (!pinnable || host) {
        muted.current = true;
        close();
        return;
      }
      // A press of Enter or Space on a button (no pointer) and a tap lock for good; a click until the pointer leaves.
      const byKey = e.detail === 0;
      const byTap = !byKey && pressed.current === "touch";
      pressed.current = "mouse";
      if (lockRef.current !== "none" && (byTap || !byKey)) {
        close();
        return;
      }
      lockNow(byKey || byTap ? "stay" : "hover");
      // A key takes the focus into the hint, to its first stop.
      if (byKey) focusInside();
    },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      rest.onKeyDown?.(e);
      tabIn(e);
      if (e.defaultPrevented || silent || !pinnable) return;
      // Enter or Space on a word that is not a button locks its hint and takes the focus into it, to its first stop.
      if (as !== "button" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        lockNow("stay");
        focusInside();
      }
    },
  };

  const body = typeof content === "function" ? (visible ? content() : null) : content;
  const layer =
    visible && typeof document !== "undefined"
      ? createPortal(
          <ChainContext.Provider value={inner}>
            <div
              ref={popup}
              id={tipId}
              role="tooltip"
              data-tip-path={inner.path.join(" ")}
              data-tip-depth={inner.depth}
              data-tip-lock={lock}
              onPointerEnter={(e) => {
                if (!mouse(e)) return;
                sources.current.popup = true;
                sync();
                // The pointer that came into a hint before it locked keeps filling its circle (owner, 28 November).
                startLock();
              }}
              onPointerLeave={(e) => {
                if (!mouse(e)) return;
                sources.current.popup = false;
                toward.current = e.relatedTarget;
                sync();
              }}
              onFocus={() => {
                if (byPointer) return;
                sources.current.focus = true;
                sync();
              }}
              onBlur={(e) => {
                if (within(e.relatedTarget, popup.current, host ?? trigger.current)) return;
                // The window lost the focus, not the hint – a source opened in a new tab: what had it here has it again on coming back.
                if (popup.current?.contains(document.activeElement)) return;
                sources.current.focus = false;
                sync();
              }}
              // The hint is inside the word's control, or its card, for React alone: a press in it, by a key or the pointer, is not a press on that.
              onKeyDown={(e) => {
                tabOut(e);
                if (e.key === "Enter" || e.key === " ") e.stopPropagation();
              }}
              onClick={(e) => e.stopPropagation()}
              className="fixed z-[70] max-h-[calc(100dvh-16px)] w-max max-w-[min(20rem,calc(100vw-16px))] overflow-y-auto overscroll-contain rounded-xl border border-line sheet p-3 pr-8 text-left normal-case tracking-normal shadow-lg shadow-shade/15"
              style={pos ? { left: pos.left, top: pos.top } : { left: 0, top: 0, visibility: "hidden" }}
            >
              {label && <div className="mb-1 text-xs font-black leading-snug text-ink">{label}</div>}
              <div className="text-xs font-medium leading-snug text-ink">{body}</div>
              {(resting || lock !== "none") && <LockMark locked={lock !== "none"} />}
            </div>
          </ChainContext.Provider>,
          document.body,
        )
      : null;

  return (
    <>
      {createElement(as, triggerProps, children)}
      {layer}
    </>
  );
}
