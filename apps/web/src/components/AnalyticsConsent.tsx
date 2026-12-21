import { useState } from "react";
import { useLocation } from "react-router-dom";
import { useLocale } from "../locale";
import {
  readAnalyticsConsent,
  saveAnalyticsConsent,
  setTagManagerConsent,
  trackPageView,
} from "../lib/analytics";

export function AnalyticsConsent() {
  const { t, locale } = useLocale();
  const location = useLocation();
  const [consent, setConsent] = useState(readAnalyticsConsent);
  const [editing, setEditing] = useState(consent === null);
  const [saveFailed, setSaveFailed] = useState(false);

  function chooseAnalytics(allowed: boolean) {
    if (!saveAnalyticsConsent(allowed)) {
      setSaveFailed(true);
      return;
    }
    setSaveFailed(false);
    setTagManagerConsent(allowed);
    setConsent(readAnalyticsConsent());
    setEditing(false);
    if (allowed) trackPageView(location.pathname, locale);
  }

  return (
    <div className="analytics-consent-control">
      <button
        type="button"
        className="analytics-consent-settings"
        aria-expanded={editing}
        aria-controls="analytics-consent-panel"
        onClick={() => setEditing((open) => !open)}
      >
        {t.privacy.privacySettings}
      </button>
      {editing && (
        <section
          id="analytics-consent-panel"
          className="analytics-consent"
          aria-labelledby="analytics-consent-title"
          aria-describedby="analytics-consent-description"
        >
          <h2 id="analytics-consent-title">{t.privacy.consentTitle}</h2>
          <p id="analytics-consent-description">{t.privacy.consentNotice}</p>
          <div className="analytics-consent__actions">
            <button type="button" className="cta" onClick={() => chooseAnalytics(true)}>
              {t.privacy.allowAnalytics}
            </button>
            <button
              type="button"
              className="button-secondary"
              onClick={() => chooseAnalytics(false)}
            >
              {t.privacy.rejectAnalytics}
            </button>
          </div>
          {saveFailed && (
            <p className="analytics-consent__error" role="alert">
              {t.privacy.consentSaveFailed}
            </p>
          )}
        </section>
      )}
      {consent && (
        <span className="sr-only" role="status" aria-live="polite">
          {consent.categories.analytics
            ? t.privacy.allowAnalytics
            : t.privacy.rejectAnalytics}
        </span>
      )}
    </div>
  );
}
