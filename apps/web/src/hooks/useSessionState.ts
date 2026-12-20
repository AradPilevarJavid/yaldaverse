import { useEffect, useState } from "react";

/** Keeps state in sessionStorage so a refresh does not lose a game in progress. */
export function useSessionState<T>(
  key: string,
  isValid: (value: unknown) => value is T,
): [T | null, (next: T | null) => void] {
  const [value, setValue] = useState<T | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.sessionStorage.getItem(key);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      return isValid(parsed) ? parsed : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (value === null) {
        window.sessionStorage.removeItem(key);
      } else {
        window.sessionStorage.setItem(key, JSON.stringify(value));
      }
    } catch {
      // Storage can fail in private mode; play still works for this page load.
    }
  }, [key, value]);

  return [value, setValue];
}
