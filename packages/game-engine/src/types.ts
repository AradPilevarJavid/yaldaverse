import type { GameKind, LocalizedText, PromptOutcome } from "@yaldaverse/shared";

export type EngineOption = { id: string; text: LocalizedText };

export type EngineRound = {
  id: string;
  kind: GameKind;
  prompt: LocalizedText;
  /** Choice rounds have options. Prompt rounds have a target and no options. */
  options: EngineOption[];
  /** Present for choice rounds: the ID of the correct option. */
  correctOptionId?: string;
  /** Present for host-judged prompt rounds (word, charades). */
  target?: LocalizedText;
  forbidden?: LocalizedText[];
  difficulty?: "easy" | "medium" | "hard";
  explanation?: LocalizedText;
  attribution?: { title: string; reference: string };
  /** Optional emoji hint for emoji riddles. */
  emoji?: string;
};

export type ChoiceRoundInput = {
  id: string;
  kind: "riddle" | "trivia" | "emoji";
  prompt: LocalizedText;
  options: EngineOption[];
  answerOptionId: string;
  explanation?: LocalizedText;
  emoji?: string;
};

export type WordPromptInput = {
  id: string;
  kind: "word";
  target: LocalizedText;
  forbidden: LocalizedText[];
  difficulty: "easy" | "medium" | "hard";
};

export type CharadePromptInput = {
  id: string;
  kind: "charades";
  prompt: LocalizedText;
  difficulty: "easy" | "medium" | "hard";
};

export type PromptRoundInput = WordPromptInput | CharadePromptInput;

export type PoetryPairInput = {
  id: string;
  authentic: {
    text: string;
    sourceTitle: string;
    sourceReference: string;
  };
  generated: { text: string; modelId?: string };
  explanationFa?: string;
  explanationEn?: string;
};

export type PartyState = {
  phase: "question" | "reveal" | "scoreboard" | "finished";
  rounds: EngineRound[];
  roundIndex: number;
  teams: { id: string; name: string }[];
  scores: Record<string, number>;
  currentTeamIndex: number;
  /** Map of teamId -> optionId or `__expired__` or prompt outcome. */
  answers: Record<string, string>;
  scorePerCorrect: number;
  /** Optional per-turn time limit in milliseconds. 0 or null means untimed. */
  turnTimeMs: number | null;
  /** Explicit deadline (epoch ms) for the current team's turn, or null when untimed. */
  turnDeadline: number | null;
  /** When true, each round starts with the next team to improve fairness. */
  rotateStart: boolean;
};

export type PoetryState = {
  phase: "question" | "reveal" | "finished";
  rounds: EngineRound[];
  roundIndex: number;
  selections: (string | null)[];
  score: number;
  correctCount: number;
  scorePerCorrect: number;
};

export type Standing = {
  teamId: string;
  name: string;
  score: number;
  rank: number;
};

export class EngineError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EngineError";
  }
}

export type PromptOutcomeValue = PromptOutcome;
