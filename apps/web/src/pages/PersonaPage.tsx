import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { personaQuestions, personas } from "@yaldaverse/content";
import {
  decodeChallenge,
  encodePersonaChallenge,
  scorePersona,
  type PersonaChallenge,
} from "@yaldaverse/game-engine";
import { format } from "@yaldaverse/i18n";
import type { ShareCardProps } from "@yaldaverse/shared";
import { usePhaseFocus } from "../hooks/usePhaseFocus";
import { useActivityState } from "../hooks/useActivityState";
import { useLocale } from "../locale";
import { Icon, type IconName } from "../components/Icon";
import { trackAnalyticsEvent } from "../lib/analytics";
import { appBaseUrl, appRouteUrl, copyText } from "../lib/clipboard";
import { validatePersonaSession } from "../lib/validators";
import { ShareCardModal } from "../components/ShareCardModal";

type Notice =
  | { kind: "pending"; challenge: PersonaChallenge }
  | { kind: "error"; message: string }
  | null;

const PERSONA_ORDER = personas.map((persona) => persona.id);

const PERSONA_ICONS: Record<string, IconName> = {
  "midnight-philosopher": "moon",
  "pomegranate-professional": "pomegranate",
  "family-tech-support": "wrench",
  "yalda-storyteller": "book",
  "night-owl": "owl",
  "watermelon-strategist": "watermelon",
};

function personaIcon(id: string): IconName {
  return PERSONA_ICONS[id] ?? "sparkles";
}

export function PersonaPage() {
  const { t, locale } = useLocale();
  const { value: state, setValue: setState, recovered, dismissRecovered } = useActivityState(
    "persona",
    validatePersonaSession,
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const [notice, setNotice] = useState<Notice>(null);
  const [error, setError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState<string>("");
  const challengeParam = searchParams.get("c");

  usePhaseFocus(state ? `${state.finished}:${state.index}` : "intro");

  useEffect(() => {
    if (!challengeParam) return;
    const result = decodeChallenge(challengeParam);
    if (!result.ok) {
      setNotice({
        kind: "error",
        message:
          result.reason === "unsupported-version"
            ? t.poetry.challengeVersion
            : result.reason === "unsupported-activity"
              ? t.poetry.challengeActivity
              : result.reason === "too-large"
                ? t.poetry.challengeTooLarge
                : t.poetry.challengeInvalid,
      });
    } else if (result.challenge.a === "persona") {
      if (personas.some((persona) => persona.id === result.challenge.p)) {
        setNotice({ kind: "pending", challenge: result.challenge });
      } else {
        setNotice({ kind: "error", message: t.persona.challengePersonaUnknown });
      }
    } else {
      setNotice({ kind: "error", message: t.poetry.challengeActivity });
    }
    setSearchParams({}, { replace: true });
  }, [challengeParam, setSearchParams, t.poetry, t.persona.challengePersonaUnknown]);

  const startFresh = useCallback(() => {
    setError(null);
    setNotice(null);
    setState({ index: 0, answers: {}, finished: false });
    trackAnalyticsEvent({
      event: "game_started",
      game_id: "persona",
      game_mode: "solo",
      language: locale,
    });
  }, [locale, setState]);

  const result = useMemo(() => {
    if (!state || !state.finished) return null;
    if (Object.keys(state.answers).length !== personaQuestions.length) return null;
    try {
      const score = scorePersona(personaQuestions, state.answers, PERSONA_ORDER);
      return personas.find((persona) => persona.id === score.personaId) ?? null;
    } catch {
      return null;
    }
  }, [state]);

  const challengeUrl = useMemo(() => {
    if (!result) return "";
    try {
      return appRouteUrl("persona", `c=${encodePersonaChallenge(result.id)}`);
    } catch {
      return appRouteUrl("persona");
    }
  }, [result]);

  const shareCard: ShareCardProps | null = useMemo(() => {
    if (!result) return null;
    return {
      activity: "persona",
      title: t.persona.shareTitle,
      result: `${result.emblem} ${result.title[locale]}`,
      subtitle: result.role[locale],
      details: result.traits.map((trait) => `• ${trait[locale]}`),
      emblem: result.emblem,
      locale,
      appUrl: appBaseUrl(),
    };
  }, [locale, result, t.persona.shareTitle]);

  const noticeBanner = notice && (
    <div
      className={`notice-banner${notice.kind === "error" ? " notice-banner--error" : ""}`}
      role="status"
    >
      <p>
        {notice.kind === "error"
          ? notice.message
          : format(t.persona.challengeInvite, {
              persona:
                personas.find((persona) => persona.id === notice.challenge.p)?.title[locale] ?? "",
            })}
      </p>
      <div className="page__actions">
        {notice.kind === "pending" && (
          <button type="button" className="cta" onClick={() => {
            if (!state || window.confirm(t.common.restartConfirm)) startFresh();
          }}>
            {state ? t.common.restartGame : t.persona.start}
          </button>
        )}
        <button type="button" className="button-secondary" onClick={() => setNotice(null)}>
          {t.poetry.dismissChallenge}
        </button>
      </div>
    </div>
  );

  if (state === null) {
    return (
      <section className="page page--wide" aria-labelledby="persona-intro-title">
        <span className="page__eyebrow">{t.nav.persona}</span>
        <h1 id="persona-intro-title" className="page__title">
          {t.persona.introTitle}
        </h1>
        <p className="page__description">{t.persona.introDescription}</p>
        <div className="persona-row">
          {personas.map((persona) => (
            <span key={persona.id} className="persona-chip">
              <span aria-hidden="true">
                <Icon name={personaIcon(persona.id)} size={16} />
              </span>
              <span>{persona.title[locale]}</span>
            </span>
          ))}
        </div>
        {recovered && <p className="notice-banner" role="status">{t.common.storageRecovered} <button type="button" className="button-ghost" onClick={dismissRecovered}>{t.common.close}</button></p>}
        {noticeBanner}
        <div className="info-card">
          <p>{t.persona.disclaimer}</p>
        </div>
        <div className="page__actions">
          <button type="button" className="cta" onClick={startFresh}>
            {t.persona.start}
          </button>
          <Link className="button-secondary" to="/">
            {t.common.backHome}
          </Link>
        </div>
      </section>
    );
  }

  if (result) {
    return (
      <section className="page page--wide persona-result" aria-labelledby="persona-result-title">
        <span className="page__eyebrow">{t.persona.resultTitle}</span>
        <div className="persona-result__hero">
          <div className="persona-illustration" data-testid="persona-emblem" aria-hidden="true">
            <Icon name={personaIcon(result.id)} size={56} />
          </div>
          <p className="persona-result__intro">{t.persona.yourPersona}</p>
          <h1 id="persona-result-title" className="page__title" data-testid="persona-title">
            {result.title[locale]}
          </h1>
          <p className="page__description">{result.description[locale]}</p>
        </div>

        {noticeBanner}
        <div className="persona-detail-grid">
          <div className="info-card">
            <h2 className="info-card__title">{t.persona.roleLabel}</h2>
            <p>{result.role[locale]}</p>
          </div>
          <div className="info-card">
            <h2 className="info-card__title">{t.persona.traitsLabel}</h2>
            <ul className="trait-list">
              {result.traits.map((trait, index) => (
                <li key={index}>{trait[locale]}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="info-card info-card--draft">
          <p>{t.persona.disclaimer}</p>
        </div>

        <div className="page__actions">
          <button
            type="button"
            className="cta"
            data-testid="persona-share"
            onClick={() => setShareOpen(true)}
          >
            {t.common.share}
          </button>
          <button
            type="button"
            className="button-secondary"
            data-testid="persona-challenge"
            onClick={async () => {
              const ok = await copyText(challengeUrl);
              setCopied(ok ? t.persona.challengeCopied : t.share.copyFailed);
            }}
          >
            {t.persona.challengeFriend}
          </button>
          <button type="button" className="button-secondary" onClick={startFresh}>
            {t.persona.restart}
          </button>
          <button
            type="button"
            className="button-secondary"
            onClick={() => setState({ ...state, finished: false, index: 0 })}
          >
            {t.persona.editAnswers}
          </button>
          <Link className="button-secondary" to="/">
            {t.common.backHome}
          </Link>
        </div>
        <p role="status" aria-live="polite" className="hint">
          {copied}
        </p>
        {shareCard && (
          <ShareCardModal
            open={shareOpen}
            onClose={() => setShareOpen(false)}
            card={shareCard}
            shareUrl={appRouteUrl("persona")}
            challengeUrl={challengeUrl}
            challengeLabel={t.persona.challengeFriend}
          />
        )}
      </section>
    );
  }

  const question = personaQuestions[state.index] ?? personaQuestions[0]!;
  const total = personaQuestions.length;
  const selected = state.answers[question.id];
  const answeredCount = Object.keys(state.answers).length;
  const isLast = state.index === total - 1;

  return (
    <section className="page page--wide game-screen" aria-labelledby="persona-question-title">
      <div className="game-topline">
        <span className="game-progress" data-testid="persona-progress">
          {format(t.persona.questionOf, { current: state.index + 1, total })}
        </span>
        <span className="score-chip">
          {format(t.persona.progressLabel, { answered: answeredCount, total })}
        </span>
      </div>
      <div
        className="progress-bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={answeredCount}
        aria-label={format(t.persona.progressLabel, { answered: answeredCount, total })}
      >
        <span style={{ width: `${(answeredCount / total) * 100}%` }} />
      </div>
      {noticeBanner}
      <h1 id="persona-question-title" className="page__title game-prompt">
        {question.prompt[locale]}
      </h1>
      <p className="page__description">{t.persona.selectHint}</p>
      <div className="option-grid" role="group" aria-label={t.persona.selectHint}>
        {question.options.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`option-button${selected === option.id ? " is-selected" : ""}`}
            aria-pressed={selected === option.id}
            data-testid={`persona-option-${option.id}`}
            onClick={() => {
              setError(null);
              setState({
                ...state,
                answers: { ...state.answers, [question.id]: option.id },
              });
            }}
          >
            <span className={`option-dot${selected === option.id ? " is-selected" : ""}`} aria-hidden="true" />
            {option.text[locale]}
          </button>
        ))}
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="page__actions">
        <button
          type="button"
          className="button-secondary"
          disabled={state.index === 0}
          onClick={() => setState({ ...state, index: Math.max(0, state.index - 1) })}
        >
          {t.persona.previous}
        </button>
        {isLast ? (
          <button
            type="button"
            className="cta"
            data-testid="persona-finish"
            onClick={() => {
              if (Object.keys(state.answers).length !== total) {
                setError(t.persona.unanswered);
                return;
              }
              setState({ ...state, finished: true, index: total - 1 });
              trackAnalyticsEvent({
                event: "game_completed",
                game_id: "persona",
                game_mode: "solo",
                language: locale,
              });
            }}
          >
            {t.persona.finish}
          </button>
        ) : (
          <button
            type="button"
            className="cta"
            data-testid="persona-next"
            onClick={() => {
              if (!selected) {
                setError(t.persona.unanswered);
                return;
              }
              setState({ ...state, index: Math.min(total - 1, state.index + 1) });
            }}
          >
            {t.persona.next}
          </button>
        )}
      </div>
    </section>
  );
}
