import type { GameKind, LocalizedText } from "@yaldaverse/shared";

export type EngineRound = {
  id: string;
  kind: GameKind;
  prompt: LocalizedText;
  options: { id: string; text: LocalizedText }[];
  correctOptionId: string;
  explanation?: LocalizedText;
  attribution?: { title: string; reference: string };
};

export type ChoiceRoundInput = {
  id: string;
  kind: "riddle" | "trivia";
  prompt: LocalizedText;
  options: { id: string; text: LocalizedText }[];
  answerOptionId: string;
  explanation?: LocalizedText;
};

export type PoetryPairInput = {
  id: string;
  authentic: {
    text: string;
    sourceTitle: string;
    sourceReference: string;
  };
  generated: { text: string };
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
  answers: Record<string, string>;
  scorePerCorrect: number;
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
