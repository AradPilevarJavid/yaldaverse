export type Locale = "fa" | "en";

export type LocalizedText = Record<Locale, string>;

export type RoomPhase = "lobby" | "question" | "reveal" | "scoreboard" | "finished";

export type ChoiceKind = "riddle" | "trivia" | "poetry" | "emoji";
export type PromptKind = "word" | "charades";
export type GameKind = ChoiceKind | PromptKind;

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
  /** Optional short lines rendered under the result (for example a score table). */
  details?: string[];
  /** Source credit and review disclosure for attributed content. */
  sourceCredit?: string;
  contentNotice?: string;
  /** Decorative symbol used in place of an illustration when set. */
  emblem?: string;
};

export type ShareFormat = "portrait" | "square";

export const SHARE_DIMENSIONS: Record<ShareFormat, { width: number; height: number }> = {
  portrait: { width: 1080, height: 1350 },
  square: { width: 1080, height: 1080 },
};

export const DEFAULT_SCORE_PER_CORRECT_ANSWER = 10;
export const DEFAULT_POETRY_ROUND_COUNT = 5;
export const DEFAULT_PARTY_ROUND_COUNT = 3;
export const MIN_TEAMS = 2;
export const MAX_TEAMS = 6;
export const PARTY_ROUND_CHOICES = [3, 5, 10] as const;
export const POETRY_ROUND_CHOICES = [5, 10] as const;
export const PARTY_TIMER_CHOICES = [0, 30, 60] as const;
export const MAX_TEAM_NAME_LENGTH = 24;
export const SESSION_SCHEMA_VERSION = 1 as const;

/** Which party categories the host can choose. "all" is mixed mode. */
export type PartyCategory = "all" | "riddle" | "trivia" | "poetry" | "word" | "charades" | "emoji";

export const PARTY_CATEGORIES: readonly PartyCategory[] = [
  "all",
  "riddle",
  "trivia",
  "poetry",
  "word",
  "charades",
  "emoji",
];

export type PromptOutcome = "success" | "skip" | "fail";
export const PROMPT_OUTCOMES: readonly PromptOutcome[] = ["success", "skip", "fail"];

export * from "./protocol";
export * from "./research";
