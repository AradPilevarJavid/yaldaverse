import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { falDataset, falPoems } from "@yaldaverse/content";
import { drawFalPoem } from "@yaldaverse/game-engine";
import type { ShareCardProps } from "@yaldaverse/shared";
import { usePhaseFocus } from "../hooks/usePhaseFocus";
import { useActivityState } from "../hooks/useActivityState";
import { useLocale } from "../locale";
import { trackAnalyticsEvent } from "../lib/analytics";
import { appBaseUrl, appRouteUrl } from "../lib/clipboard";
import { migrateFalSession, validateFalSession } from "../lib/validators";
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
    migrateFalSession,
  );
  const [step, setStep] = useState<Step>(state ? "reveal" : "intention");
  const [shareOpen, setShareOpen] = useState(false);
  const timerRef = useRef<number | null>(null);

  usePhaseFocus(step);

  const clearPendingTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearPendingTimer, [clearPendingTimer]);

  const poem = useMemo(
    () => (state ? falPoems.find((item) => item.id === state.poemId) ?? null : null),
    [state],
  );

  const openBook = useCallback(() => {
    if (timerRef.current !== null) return;
    setStep("opening");
    const delay = prefersReducedMotion() ? 50 : 850;
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      const seed = Math.floor(Math.random() * 1_000_000_000);
      const draw = drawFalPoem(falPoems, seed, state?.history ?? []);
      setState({ poemId: draw.poem.id, history: draw.history });
      setStep("reveal");
      trackAnalyticsEvent({
        event: "fal_hafez_drawn",
        game_id: "fal",
        game_mode: "solo",
        language: locale,
      });
    }, delay);
  }, [locale, setState, state]);

  const anotherReading = useCallback(() => {
    clearPendingTimer();
    setStep("intention");
  }, [clearPendingTimer]);

  const shareCard: ShareCardProps | null = useMemo(() => {
    if (!poem) return null;
    const [firstLine, secondLine] = poem.text.split("\n");
    return {
      activity: "fal",
      title: t.fal.shareTitle,
      result: firstLine ?? poem.text,
      subtitle: secondLine,
      details: [locale === "fa" ? poem.interpretationFa : poem.interpretationEn],
      sourceCredit: `Ganjoor · ${poem.sourceUrl} · CC BY-NC-SA 4.0`,
      contentNotice: t.fal.draftNotice,
      emblem: "🕯️",
      locale,
      appUrl: appBaseUrl(),
    };
  }, [locale, poem, t.fal.shareTitle, t.fal.draftNotice]);

  if (step === "intention" || step === "book") {
    return (
      <section className="page fal-page" aria-labelledby="fal-title">
        <h1 id="fal-title" className="page__title">
          {t.fal.introTitle}
        </h1>
        {step === "intention" && <h2 className="fal-intention-title">{t.fal.silenceTitle}</h2>}
        <p className="page__description">
          {step === "intention" ? t.fal.silenceBody : t.fal.introDescription}
        </p>
        {recovered && (
          <p className="notice-banner" role="status">
            {t.common.storageRecovered} <button type="button" className="button-ghost" onClick={dismissRecovered}>{t.common.close}</button>
          </p>
        )}
        <div className="fal-ritual">
          {step === "book" ? (
            <button type="button" className="fal-book-button" data-testid="fal-open" onClick={openBook}>
              <BookCover />
              <span className="cta">{t.fal.openBook}</span>
            </button>
          ) : <BookCover />}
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
            <Link className="button-secondary" to="/">{t.common.backHome}</Link>
          </div>
        )}
        <p className="hint fal-reflection">{t.fal.reflectionNote}</p>
      </section>
    );
  }

  if (step === "opening") {
    return (
      <section className="page fal-page" aria-labelledby="fal-opening-title">
        <h1 id="fal-opening-title" className="page__title">
          {t.fal.opening}
        </h1>
        <div className="fal-ritual fal-ritual--opening"><BookCover /></div>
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
            <a href={poem.sourceUrl} target="_blank" rel="noreferrer">{poem.sourceTitle} — {poem.sourceReference}</a>
            <br />
            <a href={falDataset.provenance.repository} target="_blank" rel="noreferrer">{falDataset.provenance.attribution}</a> · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noreferrer">CC BY-NC-SA 4.0</a>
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
          shareUrl={appRouteUrl("fal")}
        />
      )}
    </section>
  );
}

function BookCover() {
  return (
    <span className="ritual-book" aria-hidden="true">
      <span className="ritual-book__pages" />
      <span className="ritual-book__cover">
        <span className="ritual-book__frame">
          <span className="ritual-book__title" lang="fa" dir="rtl">دیوان حافظ</span>
          <span className="ritual-book__ornament" />
        </span>
      </span>
    </span>
  );
}
