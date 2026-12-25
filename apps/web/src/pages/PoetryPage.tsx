import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { poetryPairs } from "@yaldaverse/content";
import {
  advancePoetry,
  answerPoetry,
  currentPoetryRound,
  decodeChallenge,
  encodePoetryChallenge,
  isCorrectSelection,
  startPoetryGame,
  validatePoetryState,
  type PoetryChallenge,
} from "@yaldaverse/game-engine";
import { format } from "@yaldaverse/i18n";
import { POETRY_ROUND_CHOICES, type ShareCardProps } from "@yaldaverse/shared";
import { usePhaseFocus } from "../hooks/usePhaseFocus";
import { useActivityState } from "../hooks/useActivityState";
import { useLocale } from "../locale";
import { Icon } from "../components/Icon";
import { trackAnalyticsEvent } from "../lib/analytics";
import { appBaseUrl, appRouteUrl } from "../lib/clipboard";
import { ShareCardModal } from "../components/ShareCardModal";

type ChallengeNotice =
  | { kind: "pending"; challenge: PoetryChallenge }
  | { kind: "error"; message: string }
  | null;

export function PoetryPage() {
  const { t, locale } = useLocale();
  const { value: state, setValue: setState, recovered, dismissRecovered } = useActivityState(
    "poetry",
    validatePoetryState,
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const [notice, setNotice] = useState<ChallengeNotice>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const challengeParam = searchParams.get("c");

  usePhaseFocus(state ? `${state.phase}:${state.roundIndex}` : "intro");

  useEffect(() => {
    if (!challengeParam) return;
    const result = decodeChallenge(challengeParam);
    if (!result.ok) {
      const message =
        result.reason === "unsupported-version"
          ? t.poetry.challengeVersion
          : result.reason === "unsupported-activity"
            ? t.poetry.challengeActivity
            : result.reason === "too-large"
              ? t.poetry.challengeTooLarge
              : t.poetry.challengeInvalid;
      setNotice({ kind: "error", message });
    } else if (result.challenge.a === "poetry") {
      setNotice({ kind: "pending", challenge: result.challenge });
    } else {
      setNotice({ kind: "error", message: t.poetry.challengeActivity });
    }
    // Consume the parameter so a refresh does not repeat the prompt.
    setSearchParams({}, { replace: true });
  }, [challengeParam, setSearchParams, t.poetry]);

  const start = useCallback(
    (roundCount: number, challenge?: PoetryChallenge) => {
      setStartError(null);
      try {
        const seed = Math.floor(Math.random() * 1_000_000_000);
        const next = startPoetryGame({
          pairs: poetryPairs,
          roundCount: challenge ? challenge.r : roundCount,
          seed,
          ...(challenge ? { pairIds: challenge.p } : {}),
        });
        setState(next);
        setNotice(null);
        trackAnalyticsEvent({
          event: "game_started",
          game_id: "poetry",
          game_mode: "solo",
          language: locale,
        });
      } catch {
        setStartError(t.poetry.challengeUnknownPairs);
        setNotice(null);
      }
    },
    [locale, setState, t.poetry.challengeUnknownPairs],
  );

  const challengeUrl = useMemo(() => {
    if (!state) return undefined;
    try {
      const pairIds = state.rounds.map((round) => round.id.replace(/^poetry:/, ""));
      const encoded = encodePoetryChallenge({ pairIds, roundCount: state.rounds.length });
      return appRouteUrl("poetry", `c=${encoded}`);
    } catch {
      return undefined;
    }
  }, [state]);

  const shareCard: ShareCardProps | null = useMemo(() => {
    if (!state || state.phase !== "finished") return null;
    const total = state.rounds.length;
    return {
      activity: "poetry",
      title: t.poetry.shareTitle,
      result: format(t.poetry.finalScore, { correct: state.correctCount, total }),
      subtitle: format(t.poetry.finalPoints, { score: state.score }),
      emblem: "📜",
      locale,
      appUrl: appBaseUrl(),
    };
  }, [locale, state, t]);

  const noticeBanner = notice && (
    <div
      className={`notice-banner${notice.kind === "error" ? " notice-banner--error" : ""}`}
      role="status"
    >
      <p>{notice.kind === "error" ? notice.message : t.poetry.challengeReceived}</p>
      <div className="page__actions">
        {notice.kind === "pending" && (
          <>
            {state !== null && (
              <p className="notice-banner__warn">
                {t.poetry.challengeReplaceTitle} {t.poetry.challengeReplaceBody}
              </p>
            )}
            <button
              type="button"
              className="cta"
              onClick={() => start(notice.challenge.r, notice.challenge)}
            >
              {state !== null ? t.poetry.challengeReplaceConfirm : t.poetry.challengeStart}
            </button>
          </>
        )}
        <button type="button" className="button-secondary" onClick={() => setNotice(null)}>
          {t.poetry.dismissChallenge}
        </button>
      </div>
    </div>
  );

  if (state === null) {
    return (
      <section className="page page--wide" aria-labelledby="poetry-intro-title">
        <span className="page__eyebrow">{t.nav.poetry}</span>
        <h1 id="poetry-intro-title" className="page__title">
          {t.poetry.introTitle}
        </h1>
        <p className="page__description">{t.poetry.introDescription}</p>
        {locale === "en" && <p className="hint">{t.poetry.persianReading}</p>}
        <div className="info-card info-card--draft">
          <p>{t.poetry.draftNotice}</p>
        </div>
        {recovered && <p className="notice-banner" role="status">{t.common.storageRecovered} <button type="button" className="button-ghost" onClick={dismissRecovered}>{t.common.close}</button></p>}
        {noticeBanner}
        {startError && (
          <p className="form-error" role="alert">
            {startError}
          </p>
        )}
        <div className="page__actions">
          <button type="button" className="cta" onClick={() => start(POETRY_ROUND_CHOICES[0])}>
            {t.poetry.start}
          </button>
          <button type="button" className="button-secondary" onClick={() => start(POETRY_ROUND_CHOICES[1])}>
            {t.poetry.startTen}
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
  const progressLabel = format(t.poetry.roundLabel, {
    current: state.roundIndex + 1,
    total: totalRounds,
  });

  if (state.phase === "question") {
    return (
      <section className="page page--wide game-screen" aria-labelledby="poetry-round-title">
        <div className="game-topline">
          <span className="game-progress">{progressLabel}</span>
          <span className="score-chip">{format(t.poetry.scoreLabel, { score: state.score })}</span>
        </div>
        <h1 id="poetry-round-title" className="page__title game-prompt">
          {round.prompt[locale]}
        </h1>
        <div className="poem-grid" role="group" aria-label={t.poetry.chooseHint}>
          {round.options.map((option, index) => (
            <button
              key={option.id}
              type="button"
              className="poem-card"
              dir="rtl"
              lang="fa"
              data-testid={`poem-option-${index}`}
              onClick={() => {
                try {
                  setState(answerPoetry(state, option.id));
                } catch {
                  // Ignore a repeated click on an already answered round.
                }
              }}
            >
              {option.text.fa}
            </button>
          ))}
        </div>
        <p className="hint">{t.poetry.provenanceNote}</p>
        {noticeBanner}
        <button type="button" className="button-ghost" onClick={() => { if (window.confirm(t.common.restartConfirm)) setState(null); }}>{t.common.restartGame}</button>
      </section>
    );
  }

  if (state.phase === "reveal") {
    const correct = isCorrectSelection(state, state.roundIndex);
    const authenticOption = round.options.find((option) => option.id === round.correctOptionId);
    const generatedOption = round.options.find((option) => option.id !== round.correctOptionId);
    const pair = poetryPairs.find((item) => `poetry:${item.id}` === round.id);
    return (
      <section className="page page--wide game-screen" aria-labelledby="poetry-reveal-title">
        <div className="game-topline">
          <span className="game-progress">{progressLabel}</span>
          <span className="score-chip">{format(t.poetry.scoreLabel, { score: state.score })}</span>
        </div>
        <h1
          id="poetry-reveal-title"
          className="page__title"
          data-testid="poetry-reveal-title"
        >
          {correct ? (
            <>
              <Icon name="check" size={22} /> {t.poetry.revealCorrect}
            </>
          ) : (
            <>
              <Icon name="close" size={22} /> {t.poetry.revealWrong}
            </>
          )}
        </h1>

        <div className="reveal-card">
          <p className="reveal-label">{t.poetry.correctIsLabel}</p>
          <p className="poem-text" dir="rtl" lang="fa" data-testid="poetry-authentic">
            {authenticOption?.text.fa}
          </p>
          {round.attribution && (
            <>
              <p className="reveal-label">{t.poetry.attributionLabel}</p>
              <p className="source-text" data-testid="poetry-source">
                {round.attribution.title} — {round.attribution.reference}
              </p>
            </>
          )}
          {round.explanation && (
            <>
              <p className="reveal-label">{t.poetry.explanationLabel}</p>
              <p>{round.explanation[locale]}</p>
            </>
          )}
          {generatedOption && (
            <div className="generated-note">
              <p className="reveal-label">{t.poetry.generatedLabel}</p>
              <p className="poem-text poem-text--muted" dir="rtl" lang="fa">
                {generatedOption.text.fa}
              </p>
              {pair && (
                <p className="source-text">
                  {t.poetry.modelLabel}: {pair.generated.modelId} · {t.poetry.dateLabel}:{" "}
                  {pair.generated.generatedAt.slice(0, 16).replace("T", " ")}
                </p>
              )}
            </div>
          )}
          {!correct && <p className="hint">{t.poetry.answerWrong}</p>}
        </div>

        <div className="page__actions">
          <button
            type="button"
            className="cta"
            data-testid="poetry-next"
            onClick={() => {
              const next = advancePoetry(state);
              if (next.phase === "finished") {
                trackAnalyticsEvent({
                  event: "game_completed",
                  game_id: "poetry",
                  game_mode: "solo",
                  language: locale,
                });
              }
              setState(next);
            }}
          >
            {state.roundIndex + 1 >= totalRounds ? t.poetry.finish : t.poetry.nextRound}
          </button>
        </div>
        {noticeBanner}
        <button type="button" className="button-ghost" onClick={() => { if (window.confirm(t.common.restartConfirm)) setState(null); }}>{t.common.restartGame}</button>
      </section>
    );
  }

  return (
    <section className="page page--wide game-screen" aria-labelledby="poetry-final-title">
      <div className="game-topline">
        <span className="game-progress">{t.brand}</span>
      </div>
      <h1 id="poetry-final-title" className="page__title" data-testid="poetry-final-title">
        {t.poetry.finalTitle}
      </h1>
      {noticeBanner}
      <div className="final-score">
        <p className="final-score__main" data-testid="poetry-final-score">
          {format(t.poetry.finalScore, { correct: state.correctCount, total: totalRounds })}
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
                <Icon name={right ? "check" : "close"} size={15} /> {right ? t.party.correctMark : t.party.wrongMark}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="info-card info-card--draft">
        <p>{t.poetry.draftNotice}</p>
      </div>
      <div className="page__actions">
        <button
          type="button"
          className="cta"
          data-testid="poetry-share"
          onClick={() => setShareOpen(true)}
        >
          {t.common.share}
        </button>
        <button type="button" className="button-secondary" onClick={() => start(totalRounds)}>
          {t.poetry.playAgain}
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
          shareUrl={appRouteUrl("poetry")}
          challengeUrl={challengeUrl}
          challengeLabel={t.poetry.shareChallenge}
        />
      )}
    </section>
  );
}
