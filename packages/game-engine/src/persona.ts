import { EngineError } from "./types";

export type PersonaQuestionInput = {
  id: string;
  options: { id: string; weights: Record<string, number> }[];
};

export type PersonaScore = {
  personaId: string;
  totals: Record<string, number>;
  /** Personas ordered from highest to lowest, with ties in declared order. */
  ranking: string[];
};

/**
 * Deterministic weighted persona scoring.
 *
 * Tie-breaking is explicit: when two personas have the same total, the one
 * listed earlier in `personaOrder` wins. `personaOrder` must list the quiz's
 * personas in their declared order.
 */
export function scorePersona(
  questions: readonly PersonaQuestionInput[],
  answers: Record<string, string>,
  personaOrder: readonly string[],
): PersonaScore {
  if (personaOrder.length === 0) {
    throw new EngineError("At least one persona is required.");
  }
  if (questions.length === 0) {
    throw new EngineError("At least one question is required.");
  }
  const totals: Record<string, number> = {};
  for (const id of personaOrder) totals[id] = 0;

  for (const question of questions) {
    const answerId = answers[question.id];
    if (answerId === undefined) {
      throw new EngineError(`Question "${question.id}" has no answer.`);
    }
    const option = question.options.find((candidate) => candidate.id === answerId);
    if (!option) {
      throw new EngineError(`Answer "${answerId}" is not an option for "${question.id}".`);
    }
    for (const [personaId, weight] of Object.entries(option.weights)) {
      if (!(personaId in totals)) {
        throw new EngineError(`Unknown persona "${personaId}" in weights.`);
      }
      if (!Number.isFinite(weight) || weight < 0) {
        throw new EngineError(`Invalid weight for "${personaId}".`);
      }
      totals[personaId] = (totals[personaId] ?? 0) + weight;
    }
  }

  const ranking = [...personaOrder].sort((a, b) => {
    const diff = (totals[b] ?? 0) - (totals[a] ?? 0);
    if (diff !== 0) return diff;
    return personaOrder.indexOf(a) - personaOrder.indexOf(b);
  });
  const winner = ranking[0];
  if (!winner) throw new EngineError("No persona could be selected.");
  return { personaId: winner, totals, ranking };
}
