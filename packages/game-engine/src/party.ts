import {
  DEFAULT_SCORE_PER_CORRECT_ANSWER,
  PROMPT_OUTCOMES,
  type PromptOutcome,
} from "@yaldaverse/shared";
import {
  EngineError,
  type EngineRound,
  type PartyState,
  type Standing,
} from "./types";
import { isPromptKind } from "./rounds";

export const EXPIRED_ANSWER = "__expired__";

export type StartPartyInput = {
  teams: { id: string; name: string }[];
  rounds: EngineRound[];
  scorePerCorrect?: number;
  /** Optional per-turn limit in milliseconds. 0 or omitted means untimed. */
  turnTimeMs?: number | null;
  /** Explicit current time used to compute the first deadline. Injected for determinism. */
  now?: number;
  /** Rotate the starting team each round for fairness. */
  rotateStart?: boolean;
};

function startIndexForRound(roundIndex: number, teamCount: number, rotateStart: boolean): number {
  if (!rotateStart) return 0;
  return roundIndex % teamCount;
}

function deadlineFor(turnTimeMs: number | null, now: number): number | null {
  if (turnTimeMs === null || turnTimeMs <= 0) return null;
  return now + turnTimeMs;
}

export function startPartyGame(input: StartPartyInput): PartyState {
  const { teams, rounds } = input;
  if (teams.length < 2) {
    throw new EngineError("At least two teams are required.");
  }
  const teamIds = teams.map((team) => team.id);
  if (new Set(teamIds).size !== teamIds.length) {
    throw new EngineError("Team IDs must be unique.");
  }
  for (const team of teams) {
    if (!team.id.trim() || !team.name.trim()) {
      throw new EngineError("Every team needs an ID and a name.");
    }
  }
  if (rounds.length < 1) {
    throw new EngineError("At least one round is required.");
  }
  const roundIds = rounds.map((round) => round.id);
  if (new Set(roundIds).size !== roundIds.length) {
    throw new EngineError("Round IDs must be unique.");
  }
  const scorePerCorrect = input.scorePerCorrect ?? DEFAULT_SCORE_PER_CORRECT_ANSWER;
  if (!Number.isFinite(scorePerCorrect) || scorePerCorrect < 0) {
    throw new EngineError("Score per correct answer must be a non-negative number.");
  }
  const rawTurnTime = input.turnTimeMs ?? null;
  if (rawTurnTime !== null && (!Number.isFinite(rawTurnTime) || rawTurnTime < 0)) {
    throw new EngineError("Turn time must be a non-negative number of milliseconds.");
  }
  const turnTimeMs = rawTurnTime === 0 ? null : rawTurnTime;
  const now = input.now ?? 0;

  const scores: Record<string, number> = {};
  for (const team of teams) scores[team.id] = 0;

  return {
    phase: "question",
    rounds,
    roundIndex: 0,
    teams,
    scores,
    currentTeamIndex: startIndexForRound(0, teams.length, input.rotateStart ?? false),
    answers: {},
    scorePerCorrect,
    turnTimeMs,
    turnDeadline: deadlineFor(turnTimeMs, now),
    rotateStart: input.rotateStart ?? false,
  };
}

export function currentRound(state: PartyState): EngineRound {
  const round = state.rounds[state.roundIndex];
  if (!round) throw new EngineError("Round index is out of range.");
  return round;
}

export function currentTeam(state: PartyState): { id: string; name: string } {
  const team = state.teams[state.currentTeamIndex];
  if (!team) throw new EngineError("Team index is out of range.");
  return team;
}

function isExpired(state: PartyState, now: number | undefined): boolean {
  if (state.turnDeadline === null || now === undefined) return false;
  if (!Number.isFinite(now)) return false;
  return now >= state.turnDeadline;
}

function finishTurn(
  state: PartyState,
  teamId: string,
  recordedAnswer: string,
  correct: boolean,
  now: number | undefined,
): PartyState {
  const answers = { ...state.answers, [teamId]: recordedAnswer };
  const scores = {
    ...state.scores,
    [teamId]: (state.scores[teamId] ?? 0) + (correct ? state.scorePerCorrect : 0),
  };
  if (Object.keys(answers).length >= state.teams.length) {
    return {
      ...state,
      phase: "reveal",
      answers,
      scores,
      currentTeamIndex: startIndexForRound(
        state.roundIndex,
        state.teams.length,
        state.rotateStart,
      ),
      turnDeadline: null,
    };
  }
  return {
    ...state,
    phase: "question",
    answers,
    scores,
    currentTeamIndex: (state.currentTeamIndex + 1) % state.teams.length,
    turnDeadline: deadlineFor(state.turnTimeMs, now ?? 0),
  };
}

/**
 * Submit a team's choice for a choice round, or a host outcome for a prompt
 * round (word / charades). Repeated or out-of-turn submissions are rejected.
 * When `now` is given and the turn deadline has passed, the turn is recorded
 * as expired with zero points instead of accepting the late answer.
 */
export function submitPartyAnswer(
  state: PartyState,
  teamId: string,
  answer: string,
  now?: number,
): PartyState {
  if (state.phase !== "question") {
    throw new EngineError(`Cannot answer during phase "${state.phase}".`);
  }
  const team = currentTeam(state);
  if (team.id !== teamId) {
    throw new EngineError("It is not this team's turn.");
  }
  if (state.answers[teamId] !== undefined) {
    throw new EngineError("This team already answered this round.");
  }
  const round = currentRound(state);
  if (isPromptKind(round.kind)) {
    if (!PROMPT_OUTCOMES.includes(answer as PromptOutcome)) {
      throw new EngineError("Prompt outcome must be success, skip, or fail.");
    }
    if (isExpired(state, now)) {
      return finishTurn(state, teamId, EXPIRED_ANSWER, false, now);
    }
    return finishTurn(state, teamId, answer, answer === "success", now);
  }
  if (!round.options.some((option) => option.id === answer)) {
    throw new EngineError("Selected option does not exist in this round.");
  }
  if (isExpired(state, now)) {
    return finishTurn(state, teamId, EXPIRED_ANSWER, false, now);
  }
  const isCorrect = answer === round.correctOptionId;
  return finishTurn(state, teamId, answer, isCorrect, now);
}

/** Expire the current team's turn if its deadline has passed. No-op otherwise. */
export function expirePartyTurn(state: PartyState, now: number): PartyState {
  if (state.phase !== "question" || state.turnDeadline === null) return state;
  if (!Number.isFinite(now) || now < state.turnDeadline) return state;
  const team = currentTeam(state);
  return finishTurn(state, team.id, EXPIRED_ANSWER, false, now);
}

export function advanceParty(state: PartyState, now?: number): PartyState {
  if (state.phase === "reveal") {
    return { ...state, phase: "scoreboard" };
  }
  if (state.phase === "scoreboard") {
    const nextIndex = state.roundIndex + 1;
    if (nextIndex >= state.rounds.length) {
      return { ...state, phase: "finished", turnDeadline: null };
    }
    return {
      ...state,
      phase: "question",
      roundIndex: nextIndex,
      answers: {},
      currentTeamIndex: startIndexForRound(nextIndex, state.teams.length, state.rotateStart),
      turnDeadline: deadlineFor(state.turnTimeMs, now ?? 0),
    };
  }
  throw new EngineError(`Cannot advance during phase "${state.phase}".`);
}

export function getStandings(state: PartyState): Standing[] {
  const sorted = [...state.teams].sort((a, b) => {
    const diff = (state.scores[b.id] ?? 0) - (state.scores[a.id] ?? 0);
    if (diff !== 0) return diff;
    return state.teams.indexOf(a) - state.teams.indexOf(b);
  });
  return sorted.map((team) => {
    const score = state.scores[team.id] ?? 0;
    const higher = sorted.filter((other) => (state.scores[other.id] ?? 0) > score).length;
    return { teamId: team.id, name: team.name, score, rank: higher + 1 };
  });
}
