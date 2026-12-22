import { createRng, shuffle } from "./rng";
import { EngineError } from "./types";

/**
 * Deterministic Fal selection. With a seed, the same poem is returned.
 * When `previousId` is given, the selection avoids an immediate repeat if any
 * other poem exists.
 */
export function selectFalPoem<T extends { id: string }>(
  poems: readonly T[],
  seed: number,
  previousId?: string | null,
): T {
  if (poems.length === 0) {
    throw new EngineError("No poems are available for Fal-e Hafez.");
  }
  const rng = createRng(seed);
  const ordered = shuffle(poems, rng);
  const fresh = ordered.find((poem) => poem.id !== previousId);
  const chosen = fresh ?? ordered[0];
  if (!chosen) throw new EngineError("No poem could be selected.");
  return chosen;
}

/** Draw from unseen poems, starting a new cycle only after exhausting the collection. */
export function drawFalPoem<T extends { id: string }>(
  poems: readonly T[],
  seed: number,
  history: readonly string[],
): { poem: T; history: string[] } {
  const currentIds = new Set(poems.map((poem) => poem.id));
  const seen = new Set(history.filter((id) => currentIds.has(id)));
  const remaining = poems.filter((poem) => !seen.has(poem.id));
  if (remaining.length > 0) {
    const poem = selectFalPoem(remaining, seed);
    return { poem, history: [...seen, poem.id] };
  }
  const poem = selectFalPoem(poems, seed, history.at(-1));
  return { poem, history: [poem.id] };
}
