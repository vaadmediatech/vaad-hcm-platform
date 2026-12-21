import { useCallback, useEffect, useRef, useState } from "react";

interface ScrollOverflow {
  /** Content is hidden above the visible area. */
  above: boolean;
  /** Content is hidden below the visible area. */
  below: boolean;
}

/**
 * Tracks whether a scroll container has hidden content above or below,
 * so the UI can show edge fades / "more" cues. Re-measures on scroll,
 * on container resize and when its content changes size.
 */
export function useScrollOverflow<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [overflow, setOverflow] = useState<ScrollOverflow>({ above: false, below: false });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;

    const above = el.scrollTop > 1;
    const below = el.scrollTop + el.clientHeight < el.scrollHeight - 1;

    setOverflow((prev) =>
      prev.above === above && prev.below === below ? prev : { above, below }
    );
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    measure();
    el.addEventListener("scroll", measure, { passive: true });

    const observer = new ResizeObserver(measure);
    observer.observe(el);
    Array.from(el.children).forEach((child) => observer.observe(child));

    return () => {
      el.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, [measure]);

  return { ref, ...overflow, measure };
}
