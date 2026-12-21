import { useState } from "react";
import { Link } from "react-router-dom";
import { useLocale } from "../locale";
import { clearLocalData } from "../lib/storage";

export function PrivacyPage() {
  const { t } = useLocale();
  const [cleared, setCleared] = useState(false);

  const sections: { title: string; body: string }[] = [
    { title: t.privacy.localTitle, body: t.privacy.localBody },
    { title: t.privacy.languageTitle, body: t.privacy.languageBody },
    { title: t.privacy.multiplayerTitle, body: t.privacy.multiplayerBody },
    { title: t.privacy.researchTitle, body: t.privacy.researchBody },
    { title: t.privacy.noTrackingTitle, body: t.privacy.noTrackingBody },
    { title: t.privacy.analyticsTitle, body: t.privacy.analyticsBody },
    { title: t.privacy.wishesTitle, body: t.privacy.wishesBody },
  ];

  return (
    <article className="page page--wide" aria-labelledby="privacy-title">
      <span className="page__eyebrow">{t.privacy.status}</span>
      <h1 id="privacy-title" className="page__title">
        {t.privacy.title}
      </h1>
      <p className="page__description">{t.privacy.intro}</p>

      <div className="culture-sections">
        {sections.map((section) => (
          <section key={section.title} className="info-card">
            <h2 className="info-card__title">{section.title}</h2>
            <p>{section.body}</p>
          </section>
        ))}
        <section className="info-card">
          <h2 className="info-card__title">{t.privacy.clearTitle}</h2>
          <p>{t.privacy.clearBody}</p>
          <div className="page__actions">
            <button
              type="button"
              className="button-secondary"
              onClick={() => {
                if (window.confirm(t.common.clearLocalDataConfirm)) {
                  clearLocalData();
                  setCleared(true);
                }
              }}
            >
              {t.common.clearLocalData}
            </button>
          </div>
          <p role="status" aria-live="polite" className="hint">
            {cleared ? t.common.cleared : ""}
          </p>
        </section>
      </div>

      <div className="page__actions">
        <Link className="button-secondary" to="/">
          {t.common.backHome}
        </Link>
      </div>
    </article>
  );
}
