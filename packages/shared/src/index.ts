export type Locale = "fa" | "en";

export type LocalizedText = Record<Locale, string>;

export type RoomPhase = "lobby" | "question" | "reveal" | "scoreboard" | "finished";

export type GameKind = "riddle" | "trivia" | "poetry";

export type RoundPrompt = {
  id: string;
  kind: GameKind;
  prompt: string;
  options: { id: string; text: string }[];
};

export type RoundAnswer = {
  roundId: string;
  playerId: string;
  optionId: string;
};

export type GameState = {
  phase: RoomPhase;
  roundIndex: number;
  scores: Record<string, number>;
};

export type TeamConfig = {
  id: string;
  name: string;
};

export type ShareActivity = "party" | "poetry" | "persona" | "fal";

export type ShareCardProps = {
  activity: ShareActivity;
  title: string;
  result: string;
  subtitle?: string;
  locale: Locale;
  appUrl: string;
};

export const DEFAULT_SCORE_PER_CORRECT_ANSWER = 10;
export const DEFAULT_POETRY_ROUND_COUNT = 5;
export const DEFAULT_PARTY_ROUND_COUNT = 3;
