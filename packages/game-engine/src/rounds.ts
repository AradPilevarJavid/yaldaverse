import type { GameKind, LocalizedText } from "@yaldaverse/shared";
import { createRng, shuffle, type Rng } from "./rng";
import {
  EngineError,
  type ChoiceRoundInput,
  type EngineRound,
  type PoetryPairInput,
} from "./types";

export const POETRY_PROMPT: LocalizedText = {
  fa: "کدام بیت از حافظ است؟",
  en: "Which excerpt is by Hafez?",
};

function choiceToRound(item: ChoiceRoundInput, rng: Rng): EngineRound {
  const options = shuffle(item.options, rng).map((option) => ({
    id: option.id,
    text: option.text,
  }));
  return {
    id: item.id,
    kind: item.kind,
    prompt: item.prompt,
    options,
    correctOptionId: item.answerOptionId,
    ...(item.explanation ? { explanation: item.explanation } : {}),
  };
}

function pairToRound(pair: PoetryPairInput, authenticPosition: 0 | 1): EngineRound {
  const excerpt = (text: string): LocalizedText => ({ fa: text, en: text });
  const authenticOption = { id: authenticPosition === 0 ? "a" : "b", text: excerpt(pair.authentic.text) };
  const generatedOption = { id: authenticPosition === 0 ? "b" : "a", text: excerpt(pair.generated.text) };
  const options =
    authenticPosition === 0
      ? [authenticOption, generatedOption]
      : [generatedOption, authenticOption];
  const correct = authenticOption;
  const explanation =
    pair.explanationFa || pair.explanationEn
      ? {
          fa: pair.explanationFa ?? pair.explanationEn ?? "",
          en: pair.explanationEn ?? pair.explanationFa ?? "",
        }
      : undefined;
  return {
    id: `poetry:${pair.id}`,
    kind: "poetry",
    prompt: POETRY_PROMPT,
    options,
    correctOptionId: correct.id,
    ...(explanation ? { explanation } : {}),
    attribution: {
      title: pair.authentic.sourceTitle,
      reference: pair.authentic.sourceReference,
    },
  };
}

/** Positions for authentic excerpts: balanced across both slots and shuffled. */
export function balancedPositions(count: number, rng: Rng): (0 | 1)[] {
  if (count < 1) return [];
  const first = Math.ceil(count / 2);
  const positions: (0 | 1)[] = [
    ...Array.from({ length: first }, () => 0 as const),
    ...Array.from({ length: count - first }, () => 1 as const),
  ];
  return shuffle(positions, rng);
}

export function buildPoetryRounds(
  pairs: readonly PoetryPairInput[],
  roundCount: number,
  seed: number,
): EngineRound[] {
  if (!Number.isInteger(roundCount) || roundCount < 1) {
    throw new EngineError("Round count must be a positive integer.");
  }
  if (pairs.length < roundCount) {
    throw new EngineError(`Not enough poetry pairs: need ${roundCount}, have ${pairs.length}.`);
  }
  const rng = createRng(seed);
  const chosen = shuffle(pairs, rng).slice(0, roundCount);
  const positions = balancedPositions(roundCount, rng);
  return chosen.map((pair, index) => pairToRound(pair, positions[index] ?? 0));
}

type PartyRoundsInput = {
  riddles: readonly ChoiceRoundInput[];
  trivia: readonly ChoiceRoundInput[];
  pairs: readonly PoetryPairInput[];
};

export function buildPartyRounds(
  input: PartyRoundsInput,
  roundCount: number,
  seed: number,
): EngineRound[] {
  if (!Number.isInteger(roundCount) || roundCount < 1) {
    throw new EngineError("Round count must be a positive integer.");
  }
  const total = input.riddles.length + input.trivia.length + input.pairs.length;
  if (total < roundCount) {
    throw new EngineError(`Not enough rounds: need ${roundCount}, have ${total}.`);
  }
  const rng = createRng(seed);

  type PoolItem =
    | { kind: "riddle"; item: ChoiceRoundInput }
    | { kind: "trivia"; item: ChoiceRoundInput }
    | { kind: "poetry"; item: PoetryPairInput };

  const riddlePool: PoolItem[] = shuffle(input.riddles, rng).map((item) => ({
    kind: "riddle" as const,
    item,
  }));
  const triviaPool: PoolItem[] = shuffle(input.trivia, rng).map((item) => ({
    kind: "trivia" as const,
    item,
  }));
  const poetryPool: PoolItem[] = shuffle(input.pairs, rng).map((item) => ({
    kind: "poetry" as const,
    item,
  }));

  const picked: PoolItem[] = [];
  const take = (pool: PoolItem[]): void => {
    const next = pool.shift();
    if (next) picked.push(next);
  };

  // With three rounds or more, include all three round types at least once.
  if (roundCount >= 3) {
    take(riddlePool);
    take(triviaPool);
    take(poetryPool);
  }

  const rest: PoolItem[] = shuffle([...riddlePool, ...triviaPool, ...poetryPool], rng);
  while (picked.length < roundCount && rest.length > 0) {
    const next = rest.shift();
    if (next) picked.push(next);
  }

  const ordered = shuffle(picked, rng);
  const positions = balancedPositions(roundCount, rng);
  let poetryIndex = 0;

  return ordered.map((entry) => {
    if (entry.kind === "poetry") {
      const position = positions[poetryIndex] ?? 0;
      poetryIndex += 1;
      return pairToRound(entry.item, position);
    }
    return choiceToRound(entry.item, rng);
  });
}

export function roundKindLabel(kind: GameKind): LocalizedText {
  switch (kind) {
    case "riddle":
      return { fa: "معمای فارسی", en: "Persian Riddle" };
    case "trivia":
      return { fa: "دانستنی‌های یلدا", en: "Yalda Trivia" };
    case "poetry":
      return { fa: "حافظ یا هوش مصنوعی؟", en: "Hafez or AI?" };
  }
}
