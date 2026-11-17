"use client";

import { useEffect, useRef } from "react";

/**
 * A ref for an element and a call the first time enough of it is on screen
 * (`share` of it, 0.4 by default), never again for this mount. Used for the
 * demo's funnel: a block the visitor actually saw (lib/analytics.ts).
 */
export function useSeenOnce<T extends Element>(onSeen: () => void, share = 0.4) {
  const ref = useRef<T>(null);
  const seen = useRef(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || seen.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (seen.current || !entries.some((e) => e.isIntersecting)) return;
        seen.current = true;
        observer.disconnect();
        onSeen();
      },
      { threshold: share },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [onSeen, share]);
  return ref;
}
