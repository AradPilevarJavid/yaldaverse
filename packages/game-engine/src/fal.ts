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
