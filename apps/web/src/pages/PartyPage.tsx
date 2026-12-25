import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  charadePrompts,
  emojiRiddles,
  poetryPairs,
  riddles,
  trivia,
  wordPrompts,
} from "@yaldaverse/content";
import {
  advanceParty,
  buildPartyRounds,
  currentRound,
  currentTeam,
  expirePartyTurn,
  getStandings,
  isPromptKind,
  roundKindLabel,
  startPartyGame,
  submitPartyAnswer,
  validatePartyState,
  type PartyState,
} from "@yaldaverse/game-engine";
import { format } from "@yaldaverse/i18n";
import {
  MAX_TEAM_NAME_LENGTH,
  MAX_TEAMS,
  MIN_TEAMS,
  PARTY_CATEGORIES,
  PARTY_ROUND_CHOICES,
  PARTY_TIMER_CHOICES,
  type PartyCategory,
  type PromptOutcome,
  type ShareCardProps,
} from "@yaldaverse/shared";
import { usePhaseFocus } from "../hooks/usePhaseFocus";
import { useActivityState } from "../hooks/useActivityState";
import { useLocale } from "../locale";
import { Icon } from "../components/Icon";
import { trackAnalyticsEvent } from "../lib/analytics";
import { appBaseUrl, appRouteUrl } from "../lib/clipboard";
import { ShareCardModal } from "../components/ShareCardModal";

type CategoryKey = "modeAll" | "modeRiddle" | "modeTrivia" | "modePoetry" | "modeWord" | "modeCharades" | "modeEmoji";

const CATEGORY_LABELS: Record<PartyCategory, CategoryKey> = {
  all: "modeAll",
  riddle: "modeRiddle",
  trivia: "modeTrivia",
  poetry: "modePoetry",
  word: "modeWord",
  charades: "modeCharades",
  emoji: "modeEmoji",
};

type PartySession = PartyState & { awaitingHandoff?: boolean };

function validatePartySession(value: unknown): value is PartySession {
  if (!validatePartyState(value)) return false;
  const pending = (value as PartySession).awaitingHandoff;
  return pending === undefined || pending === false ||
    (pending === true && value.phase === "question" && value.turnDeadline === null);
}

function prepareHandoff(next: PartyState): PartySession {
  return next.phase === "question" ? { ...next, awaitingHandoff: true, turnDeadline: null } : next;
}

export function PartyPage() {
  const { t, locale } = useLocale();
  const { value: state, setValue: setState, recovered, dismissRecovered } = useActivityState(
    "party",
    validatePartySession,
  );
  const [teamNames, setTeamNames] = useState<string[]>(["", ""]);
  const [roundCount, setRoundCount] = useState<number>(3);
  const [category, setCategory] = useState<PartyCategory>("all");
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [invalidTeam, setInvalidTeam] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [anonymize, setAnonymize] = useState(false);
  const [now, setNow] = useState<number>(() => Date.now());

  const handleStart = useCallback(() => {
    setError(null);
    setInvalidTeam(null);
    const trimmed = teamNames.map((name, index) => name.trim() || format(t.party.defaultTeam, { number: index + 1 }));
    function showTeamError(index: number, message: string) {
      setError(message);
      setInvalidTeam(index);
      document.getElementById(`team-${index}`)?.focus();
    }
    if (trimmed.some((name) => name.length > MAX_TEAM_NAME_LENGTH)) {
      showTeamError(trimmed.findIndex((name) => name.length > MAX_TEAM_NAME_LENGTH), t.party.nameTooLong);
      return;
    }
    if (trimmed.some((name) => name.length === 0) || trimmed.length < MIN_TEAMS) {
      setError(t.party.needTwoTeams);
      return;
    }
    const lowered = trimmed.map((name) => name.toLocaleLowerCase(locale === "fa" ? "fa" : "en"));
    if (new Set(lowered).size !== lowered.length) {
      showTeamError(lowered.findIndex((name, index) => lowered.indexOf(name) !== index), t.party.duplicateTeamNames);
      return;
    }
    try {
      const seed = Math.floor(Math.random() * 1_000_000_000);
      const rounds = buildPartyRounds(
        {
          riddles,
          trivia,
          pairs: poetryPairs,
          emoji: emojiRiddles,
          words: wordPrompts,
          charades: charadePrompts,
        },
        roundCount,
        seed,
        { categories: [category] },
      );
      const teams = trimmed.map((name, index) => ({ id: `team-${index + 1}`, name }));
      setState(
        startPartyGame({
          teams,
          rounds,
          turnTimeMs: timerSeconds > 0 ? timerSeconds * 1000 : null,
          now: Date.now(),
          rotateStart: true,
        }),
      );
      trackAnalyticsEvent({
        event: "game_started",
        game_id: "party",
        game_mode: "local_party",
        language: locale,
      });
    } catch {
      setError(t.party.notEnoughContent);
    }
  }, [category, locale, roundCount, setState, t, teamNames, timerSeconds]);

  // Countdown driven by explicit deadlines so background tabs stay accurate.
  useEffect(() => {
    if (state?.phase !== "question" || state.turnDeadline === null) return;
    const tick = () => setNow(Date.now());
    tick();
    const interval = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (state.turnDeadline !== null && current >= state.turnDeadline) {
        setState((latest) => {
          if (!latest || latest !== state) return latest;
          return prepareHandoff(expirePartyTurn(latest, current));
        });
      }
    }, 250);
    const onVisible = () => tick();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [state, setState]);

  usePhaseFocus(state ? `${state.phase}:${state.roundIndex}:${state.currentTeamIndex}:${state.awaitingHandoff ?? false}` : "setup");

  const resetGame = () => {
    if (window.confirm(t.common.restartConfirm)) setState(null);
  };

  const standingRows = useMemo(() => (state ? getStandings(state) : []), [state]);

  const shareCard: ShareCardProps | null = useMemo(() => {
    if (!state || state.phase !== "finished") return null;
    const displayedRows = standingRows.map((row, index) => ({
      ...row,
      name: anonymize ? format(t.share.teamFallback, { number: index + 1 }) : row.name,
    }));
    const winners = displayedRows.filter((row) => row.rank === 1);
    const names = winners.map((winner) => winner.name).join(" · ");
    const resolution =
      winners.length > 1 ? format(t.party.shareTie, { names }) : format(t.party.shareWinners, { names });
    const details = displayedRows.map((row) => `#${row.rank} ${row.name} — ${row.score}`);
    return {
      activity: "party",
      title: t.party.shareTitle,
      result: resolution,
      subtitle: t.party.shareSubtitle,
      details,
      emblem: "🍉",
      locale,
      appUrl: appBaseUrl(),
    };
  }, [anonymize, locale, standingRows, state, t]);

  if (state === null) {
    return (
      <section className="page page--wide" aria-labelledby="party-setup-title">
        <h1 id="party-setup-title" className="page__title">
          {t.party.setupTitle}
        </h1>
        <p className="page__description">{t.party.quickStart}</p>

        {recovered && (
          <p className="notice-banner" role="status">
            {t.common.storageRecovered}{" "}
            <button type="button" className="button-ghost" onClick={dismissRecovered}>{t.common.close}</button>
          </p>
        )}
        <form
          className="setup-form"
          onSubmit={(event) => {
            event.preventDefault();
            handleStart();
          }}
        >
          <fieldset className="field">
            <legend>{t.party.teamsLabel}</legend>
            {error && <p id="team-error" className="form-error" role="alert">{error}</p>}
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
                      aria-invalid={invalidTeam === index || undefined}
                      aria-describedby={invalidTeam === index ? "team-error" : undefined}
                      maxLength={MAX_TEAM_NAME_LENGTH + 8}
                      placeholder={format(t.party.teamNamePlaceholder, { number })}
                      onChange={(event) => {
                        const next = [...teamNames];
                        next[index] = event.target.value;
                        setTeamNames(next);
                        setInvalidTeam(null);
                        setError(null);
                      }}
                    />
                    {teamNames.length > MIN_TEAMS && (
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={format(t.party.removeTeam, { number })}
                        onClick={() => setTeamNames(teamNames.filter((_, i) => i !== index))}
                      >
                        <Icon name="close" size={18} />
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

          <details className="disclosure party-settings">
            <summary>
              {t.party.settings}
              <span className="settings-summary">
                {format(t.party.roundCountValue, { count: roundCount })} · {t.party[CATEGORY_LABELS[category]]} · {timerSeconds === 0 ? t.party.timerOff : timerSeconds === 30 ? t.party.timer30 : t.party.timer60}
              </span>
            </summary>
            <fieldset className="field">
              <legend>{t.party.roundCountLabel}</legend>
              <div className="choice-row">
                {PARTY_ROUND_CHOICES.map((count) => (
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
              {roundCount === 10 && <p className="hint">{t.party.tenRoundsHint}</p>}
            </fieldset>

            <fieldset className="field">
              <legend>{t.party.modeLabel}</legend>
              <div className="choice-row">
                {PARTY_CATEGORIES.map((item) => (
                  <label key={item} className={`choice-pill${category === item ? " is-selected" : ""}`}>
                    <input
                      type="radio"
                      name="category"
                      value={item}
                      checked={category === item}
                      onChange={() => setCategory(item)}
                    />
                    {t.party[CATEGORY_LABELS[item]]}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="field">
              <legend>{t.party.timerLabel}</legend>
              <div className="choice-row">
                {PARTY_TIMER_CHOICES.map((seconds) => (
                  <label key={seconds} className={`choice-pill${timerSeconds === seconds ? " is-selected" : ""}`}>
                    <input
                      type="radio"
                      name="timer"
                      value={seconds}
                      checked={timerSeconds === seconds}
                      onChange={() => setTimerSeconds(seconds)}
                    />
                    {seconds === 0
                      ? t.party.timerOff
                      : seconds === 30
                        ? t.party.timer30
                        : t.party.timer60}
                  </label>
                ))}
              </div>
              {timerSeconds > 0 && <p className="hint">{t.party.timerNote}</p>}
            </fieldset>

          </details>
          <div className="page__actions">
            <button type="submit" className="cta">
              {t.party.startGame}
            </button>
            <Link className="button-secondary" to="/">
              {t.common.backHome}
            </Link>
          </div>
        </form>
        <details className="disclosure">
          <summary>{t.party.instructionsTitle}</summary>
          <ol className="instruction-list">
            <li>{t.party.instruction1}</li>
            <li>{t.party.instruction2}</li>
            <li>{t.party.instruction3}</li>
          </ol>
        </details>

      </section>
    );
  }

  const round = currentRound(state);
  const totalRounds = state.rounds.length;
  const progressLabel = format(t.party.progress, { current: state.roundIndex + 1, total: totalRounds });

  function safeSubmit(teamId: string, answer: string) {
    const submittedAt = Date.now();
    setState((latest) => {
      if (!latest || latest !== state || latest.awaitingHandoff) return latest;
      try {
        return prepareHandoff(submitPartyAnswer(latest, teamId, answer, submittedAt));
      } catch {
        return latest;
      }
    });
  }

  if (state.awaitingHandoff && state.phase === "question") {
    return (
      <section className="page page--wide game-screen handoff" aria-labelledby="party-handoff-title">
        <p className="game-progress">{progressLabel}</p>
        <h1 id="party-handoff-title" className="page__title">{t.party.readyTitle}</h1>
        <p className="turn-banner" role="status">{format(t.party.turnLabel, { team: currentTeam(state).name })}</p>
        <p>{t.party.readyBody}</p>
        <button className="cta" type="button" data-testid="party-ready" onClick={() => {
          const start = Date.now();
          setNow(start);
          setState({ ...state, awaitingHandoff: false, turnDeadline: state.turnTimeMs === null ? null : start + state.turnTimeMs });
        }}>{t.party.readyAction}</button>
        <button className="button-secondary" type="button" onClick={resetGame}>{t.common.restartGame}</button>
      </section>
    );
  }

  if (state.phase === "question") {
    const team = currentTeam(state);
    const remainingSeconds =
      state.turnDeadline === null ? null : Math.max(0, Math.ceil((state.turnDeadline - now) / 1000));
    const promptRound = isPromptKind(round.kind);
    return (
      <section className="page page--wide game-screen" aria-labelledby="party-round-title">
        <div className="game-topline">
          <span className="game-progress">{progressLabel}</span>
          <span className="badge">{roundKindLabel(round.kind)[locale]}</span>
          {remainingSeconds !== null && (
            <span
              className={`timer-chip${remainingSeconds <= 5 ? " timer-chip--urgent" : ""}`}
              role="timer"
              aria-label={format(t.party.timeLeft, { seconds: remainingSeconds })}
              data-testid="party-timer"
            >
              <Icon name="timer" size={18} /> {remainingSeconds}
            </span>
          )}
        </div>
        <p className="turn-banner">{format(t.party.turnLabel, { team: team.name })}</p>
        <h1 id="party-round-title" className="page__title game-prompt">
          {round.prompt[locale]}
        </h1>

        {round.kind === "emoji" && (
          <p className="emoji-clue">
            <span className="sr-only">{t.party.emojiClueLabel}: </span>
            {round.emoji}
          </p>
        )}

        {promptRound ? (
          <div className="host-prompt-card">
            <p className="hint">{t.party.hostPrompt}</p>
            <p className="reveal-label">
              {round.kind === "word" ? t.party.targetLabel : t.party.charadeTargetLabel}
            </p>
            <p className="target-word">{round.target?.[locale]}</p>
            {round.forbidden && round.forbidden.length > 0 && (
              <>
                <p className="reveal-label">{t.party.forbiddenLabel}</p>
                <ul className="forbidden-list">
                  {round.forbidden.map((word, index) => (
                    <li key={index}>{word[locale]}</li>
                  ))}
                </ul>
              </>
            )}
            <p className="hint">{t.party.hostHint}</p>
            <div className="host-actions" role="group" aria-label={t.party.hostHint}>
              <button type="button" className="cta" onClick={() => safeSubmit(team.id, "success")}>
                <Icon name="check" size={18} /> {t.party.success}
              </button>
              <button
                type="button"
                className="button-secondary"
                onClick={() => safeSubmit(team.id, "skip")}
              >
                <Icon name="skip" size={18} /> {t.party.skip}
              </button>
              <button
                type="button"
                className="button-secondary"
                onClick={() => safeSubmit(team.id, "fail")}
              >
                <Icon name="close" size={18} /> {t.party.fail}
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="page__description">{t.party.chooseAnswer}</p>
            <div className="option-grid" role="group" aria-label={t.party.chooseAnswer}>
              {round.options.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className="option-button"
                  onClick={() => safeSubmit(team.id, option.id)}
                >
                  {option.text[locale]}
                </button>
              ))}
            </div>
          </>
        )}
        <p className="hint">{t.party.passHint}</p>
        <details className="disclosure">
          <summary>{t.party.instructionsTitle}</summary>
          <ol className="instruction-list">
            <li>{t.party.instruction1}</li>
            <li>{t.party.instruction2}</li>
            <li>{t.party.instruction3}</li>
          </ol>
        </details>

        <button className="button-ghost" type="button" onClick={resetGame}>{t.common.restartGame}</button>
      </section>
    );
  }

  if (state.phase === "reveal") {
    const promptRound = isPromptKind(round.kind);
    const correctOption = round.options.find((option) => option.id === round.correctOptionId);
    return (
      <section className="page page--wide game-screen" aria-labelledby="party-reveal-title">
        <div className="game-topline">
          <span className="game-progress">{progressLabel}</span>
          <span className="badge">{roundKindLabel(round.kind)[locale]}</span>
        </div>
        <h1 id="party-reveal-title" className="page__title">
          {t.party.revealTitle}
        </h1>
        <div className="reveal-card">
          {promptRound ? (
            <>
              <p className="reveal-label">{t.party.targetLabel}</p>
              <p className="reveal-answer">{round.target?.[locale]}</p>
            </>
          ) : (
            <>
              <p className="reveal-label">{t.party.correctAnswerLabel}</p>
              <p className="reveal-answer">{correctOption?.text[locale] ?? ""}</p>
            </>
          )}
          {round.explanation && (
            <>
              <p className="reveal-label">{t.party.explanationLabel}</p>
              <p>{round.explanation[locale]}</p>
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
            const isExpired = answerId === "__expired__";
            const isPrompt = promptRound;
            const correct = isPrompt
              ? answerId === "success"
              : answerId === round.correctOptionId;
            let label: string;
            if (isExpired) label = "—";
            else if (isPrompt) {
              label =
                answerId === "success"
                  ? t.party.success
                  : answerId === "skip"
                    ? t.party.skip
                    : t.party.fail;
            } else {
              label = answer ? answer.text[locale] : "—";
            }
            const mark = isExpired
              ? t.party.expiredMark
              : answerId === "skip"
                ? t.party.skippedMark
                : correct
                  ? t.party.correctMark
                  : t.party.wrongMark;
            return (
              <li key={teamItem.id} className="answer-row">
                <span className="answer-row__team">{teamItem.name}</span>
                <span>{label}</span>
                <span className={`answer-mark ${correct ? "is-correct" : "is-wrong"}`}>
                  <Icon name={correct ? "check" : "close"} size={15} /> {mark}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="page__actions">
          <button
            type="button"
            className="cta"
            onClick={() => setState(advanceParty(state))}
            data-testid="party-show-scoreboard"
          >
            {t.party.showScoreboard}
          </button>
        </div>
        <button className="button-ghost" type="button" onClick={resetGame}>{t.common.restartGame}</button>
      </section>
    );
  }

  if (state.phase === "scoreboard") {
    const isLast = state.roundIndex + 1 >= totalRounds;
    return (
      <section className="page page--wide game-screen" aria-labelledby="party-scoreboard-title">
        <div className="game-topline">
          <span className="game-progress">{progressLabel}</span>
        </div>
        <h1 id="party-scoreboard-title" className="page__title">
          {t.party.scoreboardTitle}
        </h1>
        <StandingsTable standings={standingRows} />
        <div className="page__actions">
          <button
            type="button"
            className="cta"
            onClick={() => {
              const next = prepareHandoff(advanceParty(state, Date.now()));
              if (next.phase === "finished") {
                trackAnalyticsEvent({
                  event: "game_completed",
                  game_id: "party",
                  game_mode: "local_party",
                  language: locale,
                });
              }
              setState(next);
            }}
            data-testid="party-next-round"
          >
            {isLast ? t.party.showFinalResults : t.party.nextRound}
          </button>
        </div>
        <button className="button-ghost" type="button" onClick={resetGame}>{t.common.restartGame}</button>
      </section>
    );
  }

  const winners = standingRows.filter((row) => row.rank === 1);
  return (
    <section className="page page--wide game-screen" aria-labelledby="party-final-title">
      <div className="game-topline">
        <span className="game-progress">{t.party.finalTitle}</span>
      </div>
      <h1 id="party-final-title" className="page__title">
        {t.party.finalTitle}
      </h1>
      <p className="winner-banner" data-testid="party-winner">
        {winners.length > 1
          ? `${t.party.tieLabel} ${winners.map((winner) => winner.name).join(" · ")}`
          : `${t.party.winnerLabel}: ${winners[0]?.name ?? ""}`}
      </p>
      <StandingsTable standings={standingRows} />
      <div className="page__actions">
        <button type="button" className="cta" onClick={() => setShareOpen(true)}>
          {t.common.share}
        </button>
        <button type="button" className="button-secondary" onClick={() => setState(null)}>
          {t.party.playAgain}
        </button>
        <Link className="button-secondary" to="/">
          {t.common.backHome}
        </Link>
      </div>
      {shareCard && (
        <ShareCardModal
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          card={shareCard}
          shareUrl={appRouteUrl("party")}
          anonymize={{ enabled: anonymize, onToggle: () => setAnonymize((value) => !value) }}
        />
      )}
    </section>
  );
}

function StandingsTable({ standings }: { standings: ReturnType<typeof getStandings> }) {
  return (
    <ol className="standings" data-testid="party-standings">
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

export type { PromptOutcome };
