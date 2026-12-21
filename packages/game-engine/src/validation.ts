import type { GameKind, PromptOutcome } from "@yaldaverse/shared";
import { PROMPT_OUTCOMES } from "@yaldaverse/shared";
import { EXPIRED_ANSWER } from "./party";
import type { EngineRound, PartyState, PoetryState } from "./types";

const GAME_KINDS: readonly GameKind[] = [
  "riddle",
  "trivia",
  "poetry",
  "word",
  "charades",
  "emoji",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isLocalizedText(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.fa === "string" &&
    value.fa.trim().length > 0 &&
    typeof value.en === "string" &&
    value.en.trim().length > 0
  );
}

function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isValidRound(value: unknown): value is EngineRound {
  if (!isRecord(value)) return false;
  if (typeof value.id !== "string" || value.id.trim().length === 0) return false;
  if (!GAME_KINDS.includes(value.kind as GameKind)) return false;
  if (!isLocalizedText(value.prompt)) return false;
  if (!Array.isArray(value.options)) return false;
  const optionIds = new Set<string>();
  for (const option of value.options) {
    if (!isRecord(option)) return false;
    if (typeof option.id !== "string" || option.id.length === 0) return false;
    if (optionIds.has(option.id)) return false;
    optionIds.add(option.id);
    if (!isLocalizedText(option.text)) return false;
  }
  const isPrompt = value.kind === "word" || value.kind === "charades";
  if (isPrompt) {
    if (!isLocalizedText(value.target)) return false;
    if (value.forbidden !== undefined) {
      if (!Array.isArray(value.forbidden)) return false;
      if (!value.forbidden.every(isLocalizedText)) return false;
    }
    return value.options.length === 0;
  }
  if (value.options.length < 2) return false;
  if (typeof value.correctOptionId !== "string" || !optionIds.has(value.correctOptionId)) {
    return false;
  }
  return true;
}

function isValidRoundList(value: unknown): value is EngineRound[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > 50) return false;
  const ids = new Set<string>();
  for (const round of value) {
    if (!isValidRound(round)) return false;
    if (ids.has(round.id)) return false;
    ids.add(round.id);
  }
  return true;
}

function isValidAnswerForRound(round: EngineRound, answer: unknown): boolean {
  if (typeof answer !== "string") return false;
  if (answer === EXPIRED_ANSWER) return true;
  if (round.kind === "word" || round.kind === "charades") {
    return PROMPT_OUTCOMES.includes(answer as PromptOutcome);
  }
  return round.options.some((option) => option.id === answer);
}

export function validatePartyState(value: unknown): value is PartyState {
  if (!isRecord(value)) return false;
  const { phase, rounds, roundIndex, teams, scores, currentTeamIndex, answers } = value;
  if (phase !== "question" && phase !== "reveal" && phase !== "scoreboard" && phase !== "finished") {
    return false;
  }
  if (!isValidRoundList(rounds)) return false;
  if (
    typeof roundIndex !== "number" ||
    !Number.isInteger(roundIndex) ||
    roundIndex < 0 ||
    roundIndex >= rounds.length
  ) {
    return false;
  }
  if (phase === "finished" && roundIndex !== rounds.length - 1) return false;
  if (!Array.isArray(teams) || teams.length < 2 || teams.length > 6) return false;
  const teamIds = new Set<string>();
  for (const team of teams) {
    if (!isRecord(team)) return false;
    if (typeof team.id !== "string" || team.id.trim().length === 0) return false;
    if (typeof team.name !== "string" || team.name.trim().length === 0) return false;
    if (teamIds.has(team.id)) return false;
    teamIds.add(team.id);
  }
  if (
    typeof currentTeamIndex !== "number" ||
    !Number.isInteger(currentTeamIndex) ||
    currentTeamIndex < 0 ||
    currentTeamIndex >= teams.length
  ) {
    return false;
  }
  if (!isRecord(scores)) return false;
  for (const team of teams) {
    const score = scores[team.id];
    if (!isFiniteNonNegative(score)) return false;
  }
  if (Object.keys(scores).some((key) => !teamIds.has(key))) return false;
  const scorePerCorrect = value.scorePerCorrect;
  if (!isFiniteNonNegative(scorePerCorrect)) return false;
  if (scorePerCorrect > 0) {
    for (const team of teams) {
      const score = scores[team.id] as number;
      if (!Number.isInteger(score / scorePerCorrect)) return false;
    }
  }
  if (!isRecord(answers)) return false;
  if (Object.keys(answers).some((key) => !teamIds.has(key))) return false;
  const round = rounds[roundIndex] as EngineRound;
  for (const answer of Object.values(answers)) {
    if (!isValidAnswerForRound(round, answer)) return false;
  }
  const answeredCount = Object.keys(answers).length;
  if (phase === "question") {
    const activeTeam = teams[currentTeamIndex] as { id: string };
    if (activeTeam.id in answers) return false;
    if (answeredCount >= teams.length) return false;
    if (phase === "question" && value.answers && roundIndex >= rounds.length) return false;
  } else if (phase === "reveal") {
    if (answeredCount !== teams.length) return false;
  }
  const turnTimeMs = value.turnTimeMs;
  if (turnTimeMs !== null && !isFiniteNonNegative(turnTimeMs)) return false;
  const turnDeadline = value.turnDeadline;
  if (turnDeadline !== null && (typeof turnDeadline !== "number" || !Number.isFinite(turnDeadline))) {
    return false;
  }
  if (typeof value.rotateStart !== "boolean") return false;
  return true;
}

export function validatePoetryState(value: unknown): value is PoetryState {
  if (!isRecord(value)) return false;
  const { phase, rounds, roundIndex, selections, score, correctCount } = value;
  if (phase !== "question" && phase !== "reveal" && phase !== "finished") return false;
  if (!isValidRoundList(rounds) || rounds.length > 20) return false;
  for (const round of rounds) {
    if (round.kind !== "poetry") return false;
    if (round.options.length !== 2) return false;
  }
  if (
    typeof roundIndex !== "number" ||
    !Number.isInteger(roundIndex) ||
    roundIndex < 0 ||
    roundIndex >= rounds.length
  ) {
    return false;
  }
  if (phase === "finished" && roundIndex !== rounds.length - 1) return false;
  if (!Array.isArray(selections) || selections.length !== rounds.length) return false;
  for (let index = 0; index < rounds.length; index += 1) {
    const selection = selections[index];
    const round = rounds[index] as EngineRound;
    if (selection === null) continue;
    if (typeof selection !== "string") return false;
    if (!round.options.some((option) => option.id === selection)) return false;
  }
  const activeSelection = selections[roundIndex];
  if (phase === "question" && activeSelection !== null) return false;
  if (phase === "reveal" && activeSelection === null) return false;
  if (phase === "finished" && selections.some((selection) => selection === null)) return false;
  if (!isFiniteNonNegative(score)) return false;
  if (!isFiniteNonNegative(correctCount) || !Number.isInteger(correctCount)) return false;
  if (correctCount > rounds.length) return false;
  if (!isFiniteNonNegative(value.scorePerCorrect)) return false;
  if (score !== correctCount * (value.scorePerCorrect as number)) return false;
  let actualCorrect = 0;
  for (let index = 0; index < rounds.length; index += 1) {
    const selection = selections[index];
    const round = rounds[index] as EngineRound;
    if (selection !== null && selection === round.correctOptionId) actualCorrect += 1;
  }
  if (actualCorrect !== correctCount) return false;
  return true;
}
