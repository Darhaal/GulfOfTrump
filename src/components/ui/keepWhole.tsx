import { Fragment, type ReactNode } from "react";

/** Names that must not break at their hyphen: a line ending in «Ko-» reads as a typo. */
const WHOLE = /(Ko-fi)/;

/**
 * The text with each such name kept on one line (a nowrap span), so a narrow
 * column breaks before it rather than at its hyphen. The words themselves stay
 * as they are – search results, structured data and screen readers read the
 * same text, with no special hyphen a font may lack.
 */
export function keepWhole(text: string): ReactNode {
  const parts = text.split(WHOLE);
  if (parts.length === 1) return text;
  // split() with a group puts each match at an odd index.
  return parts.map((part, i) =>
    i % 2 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}
