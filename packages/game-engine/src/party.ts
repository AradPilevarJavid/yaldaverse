import { DEFAULT_SCORE_PER_CORRECT_ANSWER } from "@yaldaverse/shared";
import { EngineError, type EngineRound, type PartyState, type Standing } from "./types";

export type StartPartyInput = {
  teams: { id: string; name: string }[];
  rounds: EngineRound[];
  scorePerCorrect?: number;
};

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

  const scores: Record<string, number> = {};
  for (const team of teams) scores[team.id] = 0;

  return {
    phase: "question",
    rounds,
    roundIndex: 0,
    teams,
    scores,
    currentTeamIndex: 0,
    answers: {},
    scorePerCorrect,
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

export function submitPartyAnswer(
  state: PartyState,
  teamId: string,
  optionId: string,
): PartyState {
  if (state.phase !== "question") {
    throw new EngineError(`Cannot answer during phase "${state.phase}".`);
  }
  const team = currentTeam(state);
  if (team.id !== teamId) {
    throw new EngineError("It is not this team's turn.");
  }
  const round = currentRound(state);
  if (!round.options.some((option) => option.id === optionId)) {
    throw new EngineError("Selected option does not exist in this round.");
  }
  if (state.answers[teamId] !== undefined) {
    throw new EngineError("This team already answered this round.");
  }

  const isCorrect = optionId === round.correctOptionId;
  const answers = { ...state.answers, [teamId]: optionId };
  const scores = {
    ...state.scores,
    [teamId]: (state.scores[teamId] ?? 0) + (isCorrect ? state.scorePerCorrect : 0),
  };

  const nextTeamIndex = state.currentTeamIndex + 1;
  if (nextTeamIndex >= state.teams.length) {
    return {
      ...state,
      phase: "reveal",
      answers,
      scores,
      currentTeamIndex: 0,
    };
  }
  return {
    ...state,
    phase: "question",
    answers,
    scores,
    currentTeamIndex: nextTeamIndex,
  };
}

export function advanceParty(state: PartyState): PartyState {
  if (state.phase === "reveal") {
    return { ...state, phase: "scoreboard" };
  }
  if (state.phase === "scoreboard") {
    const nextIndex = state.roundIndex + 1;
    if (nextIndex >= state.rounds.length) {
      return { ...state, phase: "finished" };
    }
    return {
      ...state,
      phase: "question",
      roundIndex: nextIndex,
      answers: {},
      currentTeamIndex: 0,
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
