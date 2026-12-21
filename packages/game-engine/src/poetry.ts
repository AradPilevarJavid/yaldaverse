import {
  DEFAULT_POETRY_ROUND_COUNT,
  DEFAULT_SCORE_PER_CORRECT_ANSWER,
} from "@yaldaverse/shared";
import { buildPoetryRounds } from "./rounds";
import { EngineError, type EngineRound, type PoetryPairInput, type PoetryState } from "./types";

export type StartPoetryInput = {
  pairs: readonly PoetryPairInput[];
  roundCount?: number;
  seed?: number;
  scorePerCorrect?: number;
  /** For friend challenges: the exact pair IDs to use, presented in a fresh order. */
  pairIds?: readonly string[];
};

export function startPoetryGame(input: StartPoetryInput): PoetryState {
  const roundCount = input.roundCount ?? DEFAULT_POETRY_ROUND_COUNT;
  const seed = input.seed ?? 1;
  const scorePerCorrect = input.scorePerCorrect ?? DEFAULT_SCORE_PER_CORRECT_ANSWER;
  if (!Number.isFinite(scorePerCorrect) || scorePerCorrect < 0) {
    throw new EngineError("Score per correct answer must be a non-negative number.");
  }
  const rounds = buildPoetryRounds(
    input.pairs,
    roundCount,
    seed,
    input.pairIds ? { pairIds: input.pairIds } : {},
  );
  return {
    phase: "question",
    rounds,
    roundIndex: 0,
    selections: rounds.map(() => null),
    score: 0,
    correctCount: 0,
    scorePerCorrect,
  };
}

export function currentPoetryRound(state: PoetryState): EngineRound {
  const round = state.rounds[state.roundIndex];
  if (!round) throw new EngineError("Round index is out of range.");
  return round;
}

export function answerPoetry(state: PoetryState, optionId: string): PoetryState {
  if (state.phase !== "question") {
    throw new EngineError(`Cannot answer during phase "${state.phase}".`);
  }
  if (state.selections[state.roundIndex] !== null) {
    throw new EngineError("This round already has an answer.");
  }
  const round = currentPoetryRound(state);
  if (!round.options.some((option) => option.id === optionId)) {
    throw new EngineError("Selected option does not exist in this round.");
  }
  const isCorrect = optionId === round.correctOptionId;
  const selections = [...state.selections];
  selections[state.roundIndex] = optionId;
  return {
    ...state,
    phase: "reveal",
    selections,
    score: state.score + (isCorrect ? state.scorePerCorrect : 0),
    correctCount: state.correctCount + (isCorrect ? 1 : 0),
  };
}

export function advancePoetry(state: PoetryState): PoetryState {
  if (state.phase !== "reveal") {
    throw new EngineError(`Cannot advance during phase "${state.phase}".`);
  }
  const nextIndex = state.roundIndex + 1;
  if (nextIndex >= state.rounds.length) {
    return { ...state, phase: "finished" };
  }
  return { ...state, phase: "question", roundIndex: nextIndex };
}

export function isCorrectSelection(state: PoetryState, roundIndex: number): boolean {
  const round = state.rounds[roundIndex];
  const selection = state.selections[roundIndex];
  if (!round || selection === null || selection === undefined) return false;
  return selection === round.correctOptionId;
}
