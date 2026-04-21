"use client";

import { useEffect, useState } from "react";

/**
 * Mirrors `value` after it has been stable for `delayMs`.
 * Use for server-backed list filters so typing does not refetch on every keypress.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebounced((prev) => (Object.is(prev, value) ? prev : value));
    }, delayMs);
    return () => window.clearTimeout(id);
  }, [value, delayMs]);

  return debounced;
}
