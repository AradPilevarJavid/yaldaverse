import { Link } from "react-router-dom";
import { poetryPairs } from "@yaldaverse/content";
import {
  advancePoetry,
  answerPoetry,
  currentPoetryRound,
  isCorrectSelection,
  startPoetryGame,
  type PoetryState,
} from "@yaldaverse/game-engine";
import { format } from "@yaldaverse/i18n";
import type { LocalizedText } from "@yaldaverse/shared";
import { useSessionState } from "../hooks/useSessionState";
import { useLocale } from "../locale";

const ROUND_COUNT = 5;

function isPoetryState(value: unknown): value is PoetryState {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<PoetryState>;
  return (
    Array.isArray(candidate.rounds) &&
    Array.isArray(candidate.selections) &&
    typeof candidate.roundIndex === "number" &&
    typeof candidate.score === "number" &&
    typeof candidate.correctCount === "number" &&
    typeof candidate.phase === "string"
  );
}

function textOf(value: LocalizedText, locale: "fa" | "en"): string {
  return value[locale];
}

export function PoetryPage() {
  const { t, locale } = useLocale();
  const [state, setState] = useSessionState<PoetryState>(
    "yaldaverse.poetry.state",
    isPoetryState,
  );

  function start() {
    const seed = Math.floor(Math.random() * 1_000_000_000);
    setState(startPoetryGame({ pairs: poetryPairs, roundCount: ROUND_COUNT, seed }));
  }

  if (state === null) {
    return (
      <section className="page" aria-labelledby="poetry-intro-title">
        <span className="page__status">{t.nav.poetry}</span>
        <h1 id="poetry-intro-title" className="page__title">
          {t.poetry.introTitle}
        </h1>
        <p className="page__description">{t.poetry.introDescription}</p>
        <div className="page__actions">
          <button type="button" className="cta" onClick={start}>
            {t.poetry.start}
          </button>
          <Link className="button-secondary" to="/">
            {t.common.backHome}
          </Link>
        </div>
      </section>
    );
  }

  const round = currentPoetryRound(state);
  const totalRounds = state.rounds.length;

  if (state.phase === "question") {
    return (
      <section className="page page--wide game-screen" aria-labelledby="poetry-round-title">
        <div className="game-topline">
          <span className="game-progress">
            {format(t.poetry.roundLabel, { current: state.roundIndex + 1, total: totalRounds })}
          </span>
          <span className="score-chip">
            {format(t.poetry.scoreLabel, { score: state.score })}
          </span>
        </div>
        <h1 id="poetry-round-title" className="page__title game-prompt">
          {textOf(round.prompt, locale)}
        </h1>
        <div className="poem-grid" role="group" aria-label={t.poetry.chooseHint}>
          {round.options.map((option) => (
            <button
              key={option.id}
              type="button"
              className="poem-card"
              dir="rtl"
              lang="fa"
              onClick={() => {
                setState(answerPoetry(state, option.id));
              }}
            >
              {option.text.fa}
            </button>
          ))}
        </div>
      </section>
    );
  }

  if (state.phase === "reveal") {
    const correct = isCorrectSelection(state, state.roundIndex);
    const authenticText = round.options.find((option) => option.id === round.correctOptionId)?.text.fa;
    const generatedTexts = round.options
      .filter((option) => option.id !== round.correctOptionId)
      .map((option) => option.text.fa);

    return (
      <section className="page page--wide game-screen" aria-labelledby="poetry-reveal-title">
        <div className="game-topline">
          <span className="game-progress">
            {format(t.poetry.roundLabel, { current: state.roundIndex + 1, total: totalRounds })}
          </span>
          <span className="score-chip">
            {format(t.poetry.scoreLabel, { score: state.score })}
          </span>
        </div>
        <h1 id="poetry-reveal-title" className="page__title">
          {correct ? t.poetry.revealCorrect : t.poetry.revealWrong}
        </h1>

        <div className="reveal-card">
          <p className="reveal-label">{t.poetry.correctIsLabel}</p>
          <p className="poem-text" dir="rtl" lang="fa">
            {authenticText}
          </p>
          {round.attribution && (
            <>
              <p className="reveal-label">{t.poetry.attributionLabel}</p>
              <p className="source-text">
                {round.attribution.title} — {round.attribution.reference}
              </p>
            </>
          )}
          {round.explanation && (
            <>
              <p className="reveal-label">{t.poetry.explanationLabel}</p>
              <p>{textOf(round.explanation, locale)}</p>
            </>
          )}
          {generatedTexts.map((text) => (
            <div key={text} className="generated-note">
              <p className="reveal-label">{t.poetry.generatedLabel}</p>
              <p className="poem-text poem-text--muted" dir="rtl" lang="fa">
                {text}
              </p>
            </div>
          ))}
          {!correct && <p className="hint">{t.poetry.answerWrong}</p>}
        </div>

        <div className="page__actions">
          <button
            type="button"
            className="cta"
            onClick={() => {
              setState(advancePoetry(state));
            }}
          >
            {state.roundIndex + 1 >= totalRounds ? t.poetry.finish : t.poetry.nextRound}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="page page--wide game-screen" aria-labelledby="poetry-final-title">
      <h1 id="poetry-final-title" className="page__title">
        {t.poetry.finalTitle}
      </h1>
      <div className="final-score">
        <p className="final-score__main">
          {format(t.poetry.finalScore, {
            correct: state.correctCount,
            total: totalRounds,
          })}
        </p>
        <p className="final-score__points">
          {format(t.poetry.finalPoints, { score: state.score })}
        </p>
      </div>
      <h2 className="section-title">{t.poetry.recapTitle}</h2>
      <ol className="answer-list">
        {state.rounds.map((roundItem, index) => {
          const right = isCorrectSelection(state, index);
          const correctOption = roundItem.options.find(
            (option) => option.id === roundItem.correctOptionId,
          );
          return (
            <li key={roundItem.id} className="answer-row">
              <span className="answer-row__team">
                {format(t.poetry.roundLabel, { current: index + 1, total: totalRounds })}
              </span>
              <span className="recap-excerpt" dir="rtl" lang="fa">
                {correctOption?.text.fa.split("\n")[0]}
              </span>
              <span className={`answer-mark ${right ? "is-correct" : "is-wrong"}`}>
                {right ? t.party.correctMark : t.party.wrongMark}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="page__actions">
        <button type="button" className="cta" onClick={start}>
          {t.poetry.playAgain}
        </button>
        <Link className="button-secondary" to="/">
          {t.common.backHome}
        </Link>
      </div>
    </section>
  );
}
