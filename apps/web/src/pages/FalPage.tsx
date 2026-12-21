import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { falPoems } from "@yaldaverse/content";
import { selectFalPoem } from "@yaldaverse/game-engine";
import type { ShareCardProps } from "@yaldaverse/shared";
import { useActivityState } from "../hooks/useActivityState";
import { useLocale } from "../locale";
import { appBaseUrl } from "../lib/clipboard";
import { validateFalSession } from "../lib/validators";
import { ShareCardModal } from "../components/ShareCardModal";

type Step = "intention" | "book" | "opening" | "reveal";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function FalPage() {
  const { t, locale } = useLocale();
  const { value: state, setValue: setState, recovered, dismissRecovered } = useActivityState(
    "fal",
    validateFalSession,
    "local",
  );
  const [step, setStep] = useState<Step>(state ? "reveal" : "intention");
  const [previousId, setPreviousId] = useState<string | null>(state?.poemId ?? null);
  const [openingStarted, setOpeningStarted] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (recovered) dismissRecovered();
  }, [recovered, dismissRecovered]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const poem = useMemo(
    () => (state ? falPoems.find((item) => item.id === state.poemId) ?? null : null),
    [state],
  );

  const openBook = useCallback(() => {
    setOpeningStarted(false);
    setStep("opening");
    const delay = prefersReducedMotion() ? 50 : 850;
    timerRef.current = window.setTimeout(() => {
      const seed = Math.floor(Math.random() * 1_000_000_000);
      const selected = selectFalPoem(falPoems, seed, previousId);
      setState({ poemId: selected.id, previousId });
      setStep("reveal");
    }, delay);
  }, [previousId, setState]);

  const anotherReading = useCallback(() => {
    setPreviousId((current) => state?.poemId ?? current);
    setOpeningStarted(false);
    setStep("intention");
  }, [state]);

  const shareCard: ShareCardProps | null = useMemo(() => {
    if (!poem) return null;
    const [firstLine, secondLine] = poem.text.split("\n");
    return {
      activity: "fal",
      title: t.fal.shareTitle,
      result: firstLine ?? poem.text,
      subtitle: secondLine,
      details: [poem.interpretationFa === poem.interpretationEn ? poem.interpretationFa : poem.interpretationFa],
      emblem: "🕯️",
      locale,
      appUrl: appBaseUrl(),
    };
  }, [locale, poem, t.fal.shareTitle]);

  if (step === "intention" || step === "book") {
    return (
      <section className="page fal-page" aria-labelledby="fal-title">
        <span className="page__eyebrow">{t.nav.fal}</span>
        <h1 id="fal-title" className="page__title">
          {step === "intention" ? t.fal.silenceTitle : t.fal.introTitle}
        </h1>
        <p className="page__description">
          {step === "intention" ? t.fal.silenceBody : t.fal.introDescription}
        </p>
        {recovered && (
          <p className="notice-banner" role="status">
            {t.common.storageRecovered}
          </p>
        )}
        <div className="fal-book" aria-hidden="true">
          <svg viewBox="0 0 320 220" role="presentation" focusable="false">
            <defs>
              <linearGradient id="fal-page" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#5b1428" />
                <stop offset="100%" stopColor="#2c0914" />
              </linearGradient>
            </defs>
            <rect x="48" y="28" width="224" height="164" rx="10" fill="url(#fal-page)" stroke="#c9a35c" strokeWidth="3" />
            <path d="M160 28v164" stroke="#c9a35c" strokeWidth="2" strokeOpacity="0.7" />
            <path d="M70 60h70M70 84h62M70 108h70M70 132h50" stroke="#e6cf9a" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" />
            <path d="M180 60h70M180 84h58M180 108h70M180 132h44" stroke="#e6cf9a" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" />
            <circle cx="160" cy="110" r="14" fill="#b3243c" stroke="#c9a35c" strokeWidth="2.5" />
          </svg>
        </div>
        {step === "intention" ? (
          <div className="page__actions">
            <button
              type="button"
              className="cta"
              data-testid="fal-intention"
              onClick={() => setStep("book")}
            >
              {t.fal.makeIntention}
            </button>
            <Link className="button-secondary" to="/">
              {t.common.backHome}
            </Link>
          </div>
        ) : (
          <div className="page__actions">
            <button
              type="button"
              className="cta"
              data-testid="fal-open"
              onClick={openBook}
            >
              {t.fal.openBook}
            </button>
            <Link className="button-secondary" to="/">
              {t.common.backHome}
            </Link>
          </div>
        )}
        <div className="info-card">
          <p>{t.fal.reflectionNote}</p>
        </div>
      </section>
    );
  }

  if (step === "opening" && !poem) {
    return (
      <section className="page fal-page" aria-labelledby="fal-opening-title">
        <span className="page__eyebrow">{t.nav.fal}</span>
        <h1 id="fal-opening-title" className="page__title">
          {t.fal.opening}
        </h1>
        <div className="fal-book fal-book--opening" aria-hidden="true">
          <svg viewBox="0 0 320 220" role="presentation" focusable="false">
            <rect x="48" y="28" width="224" height="164" rx="10" fill="#5b1428" stroke="#c9a35c" strokeWidth="3" />
            <circle cx="160" cy="110" r="22" fill="none" stroke="#e6cf9a" strokeWidth="3" strokeDasharray="5 8" />
          </svg>
        </div>
        <p className="page__description" role="status" aria-live="polite">
          {t.fal.opening}
        </p>
      </section>
    );
  }

  if (!poem) {
    return (
      <section className="page fal-page" aria-labelledby="fal-empty-title">
        <h1 id="fal-empty-title" className="page__title">
          {t.fal.introTitle}
        </h1>
        <p className="page__description">{t.fal.introDescription}</p>
        <div className="page__actions">
          <button
            type="button"
            className="cta"
            onClick={() => {
              setState(null);
              setStep("intention");
            }}
          >
            {t.fal.makeIntention}
          </button>
          <Link className="button-secondary" to="/">
            {t.common.backHome}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="page page--wide fal-page fal-result" aria-labelledby="fal-poem-title">
      <span className="page__eyebrow">{t.nav.fal}</span>
      <h1 id="fal-poem-title" className="page__title">
        {t.fal.poemReady}
      </h1>
      <div className="fal-poem-card">
        <p className="poem-text fal-poem-text" dir="rtl" lang="fa" data-testid="fal-poem-text">
          {poem.text}
        </p>
        <div className="fal-attribution">
          <p className="reveal-label">{t.fal.sourceLabel}</p>
          <p className="source-text" data-testid="fal-source">
            {poem.sourceTitle} — {poem.sourceReference}
          </p>
        </div>
      </div>

      <div className="reveal-card">
        <p className="reveal-label">{t.fal.interpretationLabel}</p>
        <p data-testid="fal-interpretation">{locale === "fa" ? poem.interpretationFa : poem.interpretationEn}</p>
        <p className="hint">{t.fal.reflectionNote}</p>
      </div>

      <div className="info-card info-card--draft">
        <p>{t.fal.draftNotice}</p>
      </div>

      <div className="page__actions">
        <button
          type="button"
          className="cta"
          data-testid="fal-share"
          onClick={() => setShareOpen(true)}
        >
          {t.common.share}
        </button>
        <button
          type="button"
          className="button-secondary"
          data-testid="fal-another"
          onClick={anotherReading}
        >
          {t.fal.anotherReading}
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
          shareUrl={`${appBaseUrl()}/fal`}
        />
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {openingStarted ? "" : ""}
      </p>
    </section>
  );
}
