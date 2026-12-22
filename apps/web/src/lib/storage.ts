import { SESSION_SCHEMA_VERSION } from "@yaldaverse/shared";

export type ActivityId = "party" | "poetry" | "persona" | "fal";

export type StorageArea = "session" | "local";

export type Envelope<T> = {
  v: typeof SESSION_SCHEMA_VERSION;
  activity: ActivityId;
  contentVersion: string;
  savedAt: number;
  state: T;
};

export const STORAGE_KEYS: Record<ActivityId | "locale", string> = {
  party: "yaldaverse.party.state",
  poetry: "yaldaverse.poetry.state",
  persona: "yaldaverse.persona.state",
  fal: "yaldaverse.fal.state",
  locale: "yaldaverse.locale",
};

export const SESSION_CONTENT_VERSION = "1.0.0-draft";

function getStorage(area: StorageArea): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return area === "session" ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

export function writeEnvelope<T>(
  key: string,
  activity: ActivityId,
  state: T,
  area: StorageArea,
): void {
  const storage = getStorage(area);
  if (!storage) return;
  try {
    if (state === null || state === undefined) {
      storage.removeItem(key);
      return;
    }
    const envelope: Envelope<T> = {
      v: SESSION_SCHEMA_VERSION,
      activity,
      contentVersion: SESSION_CONTENT_VERSION,
      savedAt: Date.now(),
      state,
    };
    storage.setItem(key, JSON.stringify(envelope));
  } catch {
    // Storage can be full or disabled (private mode); play continues in memory.
  }
}

export type ReadResult<T> = { state: T | null; corrupted: boolean };

export function readEnvelope<T>(
  key: string,
  activity: ActivityId,
  validate: (state: unknown) => state is T,
  area: StorageArea,
  migrate?: (state: unknown) => unknown,
): ReadResult<T> {
  const storage = getStorage(area);
  if (!storage) return { state: null, corrupted: false };
  let raw: string | null;
  try {
    raw = storage.getItem(key);
  } catch {
    return { state: null, corrupted: false };
  }
  if (raw === null) return { state: null, corrupted: false };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      throw new Error("Invalid envelope.");
    }
    const envelope = parsed as Partial<Envelope<unknown>>;
    if (
      envelope.v !== SESSION_SCHEMA_VERSION ||
      envelope.activity !== activity ||
      envelope.contentVersion !== SESSION_CONTENT_VERSION ||
      typeof envelope.savedAt !== "number"
    ) {
      throw new Error("Incompatible envelope.");
    }
    const state = migrate ? migrate(envelope.state) : envelope.state;
    if (!validate(state)) throw new Error("Invalid state.");
    return { state, corrupted: false };
  } catch {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore storage failures.
    }
    return { state: null, corrupted: true };
  }
}

/** Remove every Yaldaverse key from both session and local storage. */
export function clearLocalData(): boolean {
  let cleared = false;
  for (const area of ["session", "local"] as const) {
    const storage = getStorage(area);
    if (!storage) continue;
    try {
      const keys = Object.keys(STORAGE_KEYS).map(
        (name) => STORAGE_KEYS[name as keyof typeof STORAGE_KEYS],
      );
      for (const key of keys) {
        if (storage.getItem(key) !== null) {
          storage.removeItem(key);
          cleared = true;
        }
      }
    } catch {
      // Ignore storage failures.
    }
  }
  return cleared;
}
