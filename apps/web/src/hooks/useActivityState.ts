import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";
import {
  readEnvelope,
  writeEnvelope,
  type ActivityId,
  type StorageArea,
} from "../lib/storage";

export type ActivityStateHandle<T> = {
  value: T | null;
  setValue: Dispatch<SetStateAction<T | null>>;
  /** True when old or corrupt saved data was detected and cleared. */
  recovered: boolean;
  dismissRecovered: () => void;
};

/**
 * Versioned, fully validated session persistence.
 * A corrupt or incompatible envelope is removed instead of crashing the page.
 */
export function useActivityState<T>(
  activity: ActivityId,
  validate: (state: unknown) => state is T,
  area: StorageArea = "session",
  migrate?: (state: unknown) => unknown,
): ActivityStateHandle<T> {
  const key = `yaldaverse.${activity}.state`;
  const [initial] = useState(() => readEnvelope<T>(key, activity, validate, area, migrate));
  const [value, setValue] = useState<T | null>(initial.state);
  const [recovered, setRecovered] = useState(initial.corrupted);

  useEffect(() => {
    writeEnvelope(key, activity, value, area);
  }, [key, activity, value, area]);

  const dismissRecovered = useCallback(() => setRecovered(false), []);

  return { value, setValue, recovered, dismissRecovered };
}

export function useSessionState<T>(
  activity: ActivityId,
  validate: (state: unknown) => state is T,
): [T | null, (next: T | null) => void] {
  const handle = useActivityState(activity, validate, "session");
  return [handle.value, handle.setValue];
}
