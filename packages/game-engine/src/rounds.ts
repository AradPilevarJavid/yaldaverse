import type { GameKind, LocalizedText, PartyCategory } from "@yaldaverse/shared";
import { createRng, shuffle, type Rng } from "./rng";
import {
  EngineError,
  type ChoiceRoundInput,
  type EngineRound,
  type PoetryPairInput,
  type PromptRoundInput,
} from "./types";

export const POETRY_PROMPT: LocalizedText = {
  fa: "کدام بیت از حافظ است؟",
  en: "Which excerpt is by Hafez?",
};

export const WORD_PROMPT: LocalizedText = {
  fa: "کلمه را بدون گفتن کلمات ممنوعه توضیح بده",
  en: "Describe the word without saying the forbidden words",
};

export const CHARADES_PROMPT: LocalizedText = {
  fa: "این نقش را بی‌صدا اجرا کن",
  en: "Act this out without speaking",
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
    ...(item.emoji ? { emoji: item.emoji } : {}),
  };
}

function promptToRound(item: PromptRoundInput): EngineRound {
  if (item.kind === "word") {
    return {
      id: item.id,
      kind: "word",
      prompt: WORD_PROMPT,
      options: [],
      target: item.target,
      forbidden: item.forbidden,
      difficulty: item.difficulty,
    };
  }
  return {
    id: item.id,
    kind: "charades",
    prompt: CHARADES_PROMPT,
    options: [],
    target: item.prompt,
    difficulty: item.difficulty,
  };
}

function pairToRound(pair: PoetryPairInput, authenticPosition: 0 | 1): EngineRound {
  const excerpt = (text: string): LocalizedText => ({ fa: text, en: text });
  const authenticOption = {
    id: authenticPosition === 0 ? "a" : "b",
    text: excerpt(pair.authentic.text),
  };
  const generatedOption = {
    id: authenticPosition === 0 ? "b" : "a",
    text: excerpt(pair.generated.text),
  };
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

/**
 * Positions for authentic excerpts. Uses independent coin flips (unbiased) and
 * re-rolls the rare all-same outcome so that every session with at least two
 * rounds shows both positions. No fixed count per position, so players cannot
 * infer the final answer from earlier rounds.
 */
export function balancedPositions(count: number, rng: Rng): (0 | 1)[] {
  if (count < 1) return [];
  if (count === 1) return [rng() < 0.5 ? 0 : 1];
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const positions = Array.from({ length: count }, (): 0 | 1 => (rng() < 0.5 ? 0 : 1));
    const hasZero = positions.includes(0);
    const hasOne = positions.includes(1);
    if (hasZero && hasOne) return positions;
  }
  const fallback = Array.from({ length: count }, (_, index): 0 | 1 =>
    index % 2 === 0 ? 0 : 1,
  );
  return shuffle(fallback, rng);
}

export function buildPoetryRounds(
  pairs: readonly PoetryPairInput[],
  roundCount: number,
  seed: number,
  options: { pairIds?: readonly string[] } = {},
): EngineRound[] {
  if (!Number.isInteger(roundCount) || roundCount < 1) {
    throw new EngineError("Round count must be a positive integer.");
  }
  if (pairs.length < roundCount) {
    throw new EngineError(`Not enough poetry pairs: need ${roundCount}, have ${pairs.length}.`);
  }
  const rng = createRng(seed);
  let chosen: PoetryPairInput[];
  if (options.pairIds) {
    if (options.pairIds.length !== roundCount) {
      throw new EngineError("Challenge pair list must match the round count.");
    }
    if (new Set(options.pairIds).size !== options.pairIds.length) {
      throw new EngineError("Challenge pair IDs must be unique.");
    }
    const byId = new Map(pairs.map((pair) => [pair.id, pair]));
    chosen = options.pairIds.map((id) => {
      const pair = byId.get(id);
      if (!pair) throw new EngineError(`Unknown poetry pair: ${id}`);
      return pair;
    });
    // A friend challenge uses the same pairs in a fresh order.
    chosen = shuffle(chosen, rng);
  } else {
    chosen = shuffle(pairs, rng).slice(0, roundCount);
  }
  const positions = balancedPositions(roundCount, rng);
  return chosen.map((pair, index) => pairToRound(pair, positions[index] ?? 0));
}

type PartyRoundsInput = {
  riddles: readonly ChoiceRoundInput[];
  trivia: readonly ChoiceRoundInput[];
  pairs: readonly PoetryPairInput[];
  emoji?: readonly ChoiceRoundInput[];
  words?: readonly PromptRoundInput[];
  charades?: readonly PromptRoundInput[];
};

type PoolItem =
  | { kind: "choice"; category: Exclude<PartyCategory, "all">; item: ChoiceRoundInput }
  | { kind: "prompt"; category: "word" | "charades"; item: PromptRoundInput }
  | { kind: "poetry"; category: "poetry"; item: PoetryPairInput };

const ALL_CATEGORIES: Exclude<PartyCategory, "all">[] = [
  "riddle",
  "trivia",
  "poetry",
  "word",
  "charades",
  "emoji",
];

export function buildPartyRounds(
  input: PartyRoundsInput,
  roundCount: number,
  seed: number,
  options: { categories?: readonly PartyCategory[] } = {},
): EngineRound[] {
  if (!Number.isInteger(roundCount) || roundCount < 1) {
    throw new EngineError("Round count must be a positive integer.");
  }
  const requested = options.categories && options.categories.length > 0 ? options.categories : ["all"];
  const categories = requested.includes("all") ? ALL_CATEGORIES : [...new Set(requested)];

  const rng = createRng(seed);
  const pools = new Map<Exclude<PartyCategory, "all">, PoolItem[]>();

  const addChoice = (
    category: "riddle" | "trivia" | "emoji",
    items: readonly ChoiceRoundInput[] | undefined,
  ): void => {
    if (!categories.includes(category)) return;
    pools.set(
      category,
      shuffle(items ?? [], rng).map((item) => ({ kind: "choice" as const, category, item })),
    );
  };
  addChoice("riddle", input.riddles);
  addChoice("trivia", input.trivia);
  addChoice("emoji", input.emoji);

  if (categories.includes("poetry")) {
    pools.set(
      "poetry",
      shuffle(input.pairs, rng).map((item) => ({ kind: "poetry" as const, category: "poetry", item })),
    );
  }
  const addPrompt = (category: "word" | "charades", items: readonly PromptRoundInput[] | undefined) => {
    if (!categories.includes(category)) return;
    pools.set(
      category,
      shuffle(items ?? [], rng).map((item) => ({ kind: "prompt" as const, category, item })),
    );
  };
  addPrompt("word", input.words);
  addPrompt("charades", input.charades);

  const nonEmptyPools = [...pools.entries()].filter(([, pool]) => pool.length > 0);
  const total = nonEmptyPools.reduce((sum, [, pool]) => sum + pool.length, 0);
  if (total < roundCount) {
    throw new EngineError(`Not enough rounds: need ${roundCount}, have ${total}.`);
  }

  const picked: PoolItem[] = [];
  const take = (pool: PoolItem[]): void => {
    const next = pool.shift();
    if (next) picked.push(next);
  };

  // Include every available category at least once when the round count allows it.
  if (roundCount >= nonEmptyPools.length) {
    for (const [, pool] of shuffle(nonEmptyPools, rng)) take(pool);
  }

  const rest = shuffle(
    nonEmptyPools.flatMap(([, pool]) => pool),
    rng,
  );
  while (picked.length < roundCount && rest.length > 0) {
    const next = rest.shift();
    if (next) picked.push(next);
  }

  const ordered = shuffle(picked, rng);
  const poetryCount = ordered.filter((entry) => entry.kind === "poetry").length;
  const positions = balancedPositions(poetryCount, rng);
  let poetryIndex = 0;

  return ordered.map((entry) => {
    if (entry.kind === "poetry") {
      const position = positions[poetryIndex] ?? 0;
      poetryIndex += 1;
      return pairToRound(entry.item, position);
    }
    if (entry.kind === "prompt") return promptToRound(entry.item);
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
    case "word":
      return { fa: "حدس کلمه", en: "Guess the Word" };
    case "charades":
      return { fa: "پانتومیم یلدا", en: "Yalda Charades" };
    case "emoji":
      return { fa: "چیستان ایموجی", en: "Emoji Riddle" };
  }
}

export function isPromptKind(kind: GameKind): boolean {
  return kind === "word" || kind === "charades";
}
