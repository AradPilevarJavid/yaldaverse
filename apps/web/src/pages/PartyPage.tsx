import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { poetryPairs, riddles, trivia } from "@yaldaverse/content";
import {
  advanceParty,
  buildPartyRounds,
  currentRound,
  currentTeam,
  getStandings,
  roundKindLabel,
  startPartyGame,
  submitPartyAnswer,
  type PartyState,
} from "@yaldaverse/game-engine";
import { format } from "@yaldaverse/i18n";
import type { LocalizedText } from "@yaldaverse/shared";
import { useSessionState } from "../hooks/useSessionState";
import { useLocale } from "../locale";

const MAX_TEAMS = 6;
const ROUND_CHOICES = [3, 5] as const;

function isPartyState(value: unknown): value is PartyState {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<PartyState>;
  return (
    Array.isArray(candidate.rounds) &&
    Array.isArray(candidate.teams) &&
    typeof candidate.roundIndex === "number" &&
    typeof candidate.scorePerCorrect === "number" &&
    typeof candidate.phase === "string"
  );
}

function textOf(value: LocalizedText, locale: "fa" | "en"): string {
  return value[locale];
}

export function PartyPage() {
  const { t, locale } = useLocale();
  const [state, setState] = useSessionState<PartyState>("yaldaverse.party.state", isPartyState);
  const [teamNames, setTeamNames] = useState<string[]>(["", ""]);
  const [roundCount, setRoundCount] = useState<number>(3);
  const [error, setError] = useState<string | null>(null);

  const validTeams = useMemo(
    () =>
      teamNames
        .map((name, index) => ({ id: `team-${index + 1}`, name: name.trim() }))
        .filter((team) => team.name.length > 0),
    [teamNames],
  );

  function handleStart() {
    setError(null);
    if (validTeams.length < 2) {
      setError(t.party.needTwoTeams);
      return;
    }
    try {
      const seed = Math.floor(Math.random() * 1_000_000_000);
      const rounds = buildPartyRounds({ riddles, trivia, pairs: poetryPairs }, roundCount, seed);
      setState(startPartyGame({ teams: validTeams, rounds }));
    } catch {
      setError(t.party.needTwoTeams);
    }
  }

  if (state === null) {
    return (
      <section className="page page--wide" aria-labelledby="party-setup-title">
        <span className="page__status">{t.nav.party}</span>
        <h1 id="party-setup-title" className="page__title">
          {t.party.setupTitle}
        </h1>
        <p className="page__description">{t.party.setupSubtitle}</p>

        <form
          className="setup-form"
          onSubmit={(event) => {
            event.preventDefault();
            handleStart();
          }}
        >
          <fieldset className="field">
            <legend>{t.party.teamsLabel}</legend>
            <div className="team-fields">
              {teamNames.map((name, index) => {
                const number = index + 1;
                return (
                  <div className="team-row" key={index}>
                    <label className="sr-only" htmlFor={`team-${index}`}>
                      {format(t.party.teamNameLabel, { number })}
                    </label>
                    <input
                      id={`team-${index}`}
                      type="text"
                      value={name}
                      maxLength={24}
                      placeholder={format(t.party.teamNamePlaceholder, { number })}
                      onChange={(event) => {
                        const next = [...teamNames];
                        next[index] = event.target.value;
                        setTeamNames(next);
                      }}
                    />
                    {teamNames.length > 2 && (
                      <button
                        type="button"
                        className="button-ghost"
                        aria-label={format(t.party.removeTeam, { number })}
                        onClick={() => setTeamNames(teamNames.filter((_, i) => i !== index))}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {teamNames.length < MAX_TEAMS && (
              <button
                type="button"
                className="button-ghost"
                onClick={() => setTeamNames([...teamNames, ""])}
              >
                + {t.party.addTeam}
              </button>
            )}
          </fieldset>

          <fieldset className="field">
            <legend>{t.party.roundCountLabel}</legend>
            <div className="choice-row">
              {ROUND_CHOICES.map((count) => (
                <label key={count} className={`choice-pill${roundCount === count ? " is-selected" : ""}`}>
                  <input
                    type="radio"
                    name="round-count"
                    value={count}
                    checked={roundCount === count}
                    onChange={() => setRoundCount(count)}
                  />
                  {format(t.party.roundCountValue, { count })}
                </label>
              ))}
            </div>
          </fieldset>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <div className="page__actions">
            <button type="submit" className="cta">
              {t.party.startGame}
            </button>
            <Link className="button-secondary" to="/">
              {t.common.backHome}
            </Link>
          </div>
        </form>
      </section>
    );
  }

  const round = currentRound(state);
  const totalRounds = state.rounds.length;
  const standings = getStandings(state);

  if (state.phase === "question") {
    const team = currentTeam(state);
    return (
      <section className="page page--wide game-screen" aria-labelledby="party-round-title">
        <div className="game-topline">
          <span className="game-progress">
            {format(t.party.progress, { current: state.roundIndex + 1, total: totalRounds })}
          </span>
          <span className="badge">{textOf(roundKindLabel(round.kind), locale)}</span>
        </div>
        <p className="turn-banner">{format(t.party.turnLabel, { team: team.name })}</p>
        <h1 id="party-round-title" className="page__title game-prompt">
          {textOf(round.prompt, locale)}
        </h1>
        <p className="page__description">{t.party.chooseAnswer}</p>
        <div className="option-grid" role="group" aria-label={t.party.chooseAnswer}>
          {round.options.map((option) => (
            <button
              key={option.id}
              type="button"
              className="option-button"
              onClick={() => {
                setState(submitPartyAnswer(state, team.id, option.id));
              }}
            >
              {textOf(option.text, locale)}
            </button>
          ))}
        </div>
        <p className="hint">{t.party.passHint}</p>
      </section>
    );
  }

  if (state.phase === "reveal") {
    const correctOption = round.options.find((option) => option.id === round.correctOptionId);
    return (
      <section className="page page--wide game-screen" aria-labelledby="party-reveal-title">
        <div className="game-topline">
          <span className="game-progress">
            {format(t.party.progress, { current: state.roundIndex + 1, total: totalRounds })}
          </span>
        </div>
        <h1 id="party-reveal-title" className="page__title">
          {t.party.revealTitle}
        </h1>
        <div className="reveal-card">
          <p className="reveal-label">{t.party.correctAnswerLabel}</p>
          <p className="reveal-answer">
            {correctOption ? textOf(correctOption.text, locale) : ""}
          </p>
          {round.explanation && (
            <>
              <p className="reveal-label">{t.party.explanationLabel}</p>
              <p>{textOf(round.explanation, locale)}</p>
            </>
          )}
          {round.attribution && (
            <>
              <p className="reveal-label">{t.party.sourceLabel}</p>
              <p className="source-text">
                {round.attribution.title} — {round.attribution.reference}
              </p>
            </>
          )}
        </div>

        <h2 className="section-title">{t.party.teamAnswersTitle}</h2>
        <ul className="answer-list">
          {state.teams.map((teamItem) => {
            const answerId = state.answers[teamItem.id];
            const answer = round.options.find((option) => option.id === answerId);
            const correct = answerId === round.correctOptionId;
            return (
              <li key={teamItem.id} className="answer-row">
                <span className="answer-row__team">{teamItem.name}</span>
                <span>{answer ? textOf(answer.text, locale) : "—"}</span>
                <span className={`answer-mark ${correct ? "is-correct" : "is-wrong"}`}>
                  {correct ? t.party.correctMark : t.party.wrongMark}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="page__actions">
          <button
            type="button"
            className="cta"
            onClick={() => {
              setState(advanceParty(state));
            }}
          >
            {t.party.showScoreboard}
          </button>
        </div>
      </section>
    );
  }

  if (state.phase === "scoreboard") {
    const isLast = state.roundIndex + 1 >= totalRounds;
    return (
      <section className="page page--wide game-screen" aria-labelledby="party-scoreboard-title">
        <div className="game-topline">
          <span className="game-progress">
            {format(t.party.progress, { current: state.roundIndex + 1, total: totalRounds })}
          </span>
        </div>
        <h1 id="party-scoreboard-title" className="page__title">
          {t.party.scoreboardTitle}
        </h1>
        <StandingsTable standings={standings} />
        <div className="page__actions">
          <button
            type="button"
            className="cta"
            onClick={() => {
              setState(advanceParty(state));
            }}
          >
            {isLast ? t.party.showFinalResults : t.party.nextRound}
          </button>
        </div>
      </section>
    );
  }

  const winners = standings.filter((row) => row.rank === 1);
  return (
    <section className="page page--wide game-screen" aria-labelledby="party-final-title">
      <h1 id="party-final-title" className="page__title">
        {t.party.finalTitle}
      </h1>
      <p className="winner-banner">
        {winners.length > 1
          ? `${t.party.tieLabel} ${winners.map((winner) => winner.name).join(" · ")}`
          : `${t.party.winnerLabel}: ${winners[0]?.name ?? ""}`}
      </p>
      <StandingsTable standings={standings} />
      <div className="page__actions">
        <button type="button" className="cta" onClick={() => setState(null)}>
          {t.party.playAgain}
        </button>
        <Link className="button-secondary" to="/">
          {t.common.backHome}
        </Link>
      </div>
    </section>
  );
}

function StandingsTable({ standings }: { standings: ReturnType<typeof getStandings> }) {
  return (
    <ol className="standings">
      {standings.map((row) => (
        <li key={row.teamId} className="standings__row">
          <span className="standings__rank">#{row.rank}</span>
          <span className="standings__name">{row.name}</span>
          <span className="standings__score">{row.score}</span>
        </li>
      ))}
    </ol>
  );
}
