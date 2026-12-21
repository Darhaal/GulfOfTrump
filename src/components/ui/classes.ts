/**
 * Class recipes from the Darhaal design system (the tokens Darhaal Games uses, in globals.css), so
 * every screen draws its cards, buttons and labels the same way. Cards,
 * rows and buttons are sheets of paper (`sheet`, globals.css) with warm ink
 * lines; nothing here names a grey of its own.
 */
export const ui = {
  card: "sheet rounded-2xl border border-line shadow-sm",
  row: "group sheet border border-line rounded-2xl hover:shadow-lg hover:shadow-shade/10 hover:border-accent/25 transition-all duration-300",
  label: "text-2xs font-black text-muted uppercase tracking-widest",
  primary:
    "inline-flex items-center justify-center gap-2 bg-ink text-on-ink rounded-xl font-black uppercase tracking-wide shadow-sm hover:bg-ink/85 hover:shadow-lg transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none",
  secondary:
    "inline-flex items-center justify-center gap-2 sheet border border-line rounded-xl font-bold text-ink hover:border-accent/35 hover:shadow-sm transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none",
  iconButton: "group grid place-items-center p-2.5 sheet border border-line rounded-xl hover:border-accent/35 hover:shadow-sm transition-all",
  destructive:
    "inline-flex items-center justify-center gap-2 bg-surface border border-line text-muted rounded-xl shadow-sm hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition-colors",
  input:
    "w-full bg-page/70 border border-line focus:bg-surface focus:border-ink rounded-xl py-3 px-4 font-medium text-ink outline-none transition-all placeholder:text-faded text-sm",
  chip: "bg-page px-2 py-1 rounded-md text-xs font-medium",
  /** A one-shot action once it has gone through (DoneButton): a green tick and a short word; the shape is the button's own. */
  done: "inline-flex items-center border border-emerald-100 bg-emerald-50 font-black text-emerald-700 disabled:cursor-default",
  segment: "py-2 px-3 rounded-lg text-xs font-bold transition-all",
  segmentOn: "bg-divider text-ink",
  segmentOff: "text-muted hover:bg-divider/60 hover:text-ink",
} as const;
