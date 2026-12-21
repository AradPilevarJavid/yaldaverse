import { Link } from "react-router-dom";
import {
  RESEARCH_ENABLED,
  SYNTHETIC_LABEL,
  summarizeResearch,
  syntheticResearchRecords,
  type Interval,
} from "@yaldaverse/shared";
import { useLocale } from "../locale";

function percent(interval: Interval): string {
  return `${Math.round(interval.estimate * 100)}% (${Math.round(interval.low * 100)}–${Math.round(
    interval.high * 100,
  )}%) · n=${interval.n}`;
}

export function ResearchPage() {
  const { t, locale } = useLocale();
  // Only synthetic records are ever used here. No collection code exists.
  const summary = summarizeResearch(syntheticResearchRecords());

  const groups: { label: string; values: Record<string, { judgments: number; accuracy: Interval }> }[] =
    [
      { label: t.research.perPair, values: summary.perPair },
      { label: t.research.perModel, values: summary.perModel },
      { label: t.research.perFamiliarity, values: summary.perFamiliarity },
    ];

  return (
    <article className="page page--wide" aria-labelledby="research-title">
      <span className="page__eyebrow">{t.research.status}</span>
      <h1 id="research-title" className="page__title">
        {t.research.title}
      </h1>
      <p className="page__description">{t.research.intro}</p>
      <div className="info-card info-card--draft" role="note">
        <p>
          <strong>{SYNTHETIC_LABEL}</strong>
        </p>
        <p>{t.research.syntheticNotice}</p>
        <p>{RESEARCH_ENABLED ? "" : t.research.disabledNotice}</p>
      </div>

      <section className="persona-detail-grid" aria-label={t.research.accuracy}>
        <div className="info-card">
          <h2 className="info-card__title">{t.research.judgments}</h2>
          <p>{summary.judgments}</p>
        </div>
        <div className="info-card">
          <h2 className="info-card__title">{t.research.participants}</h2>
          <p>{summary.uniqueParticipants}</p>
        </div>
        <div className="info-card">
          <h2 className="info-card__title">{t.research.accuracy}</h2>
          <p>
            {percent(summary.overall)} <span className="hint">({t.research.interval})</span>
          </p>
        </div>
        <div className="info-card">
          <h2 className="info-card__title">{t.research.datasetVersion}</h2>
          <p>{Object.keys(summary.perDatasetVersion).join(", ")}</p>
        </div>
      </section>

      {groups.map((group) => (
        <section key={group.label} className="info-card">
          <h2 className="info-card__title">{group.label}</h2>
          <ul className="trait-list">
            {Object.entries(group.values).map(([key, value]) => (
              <li key={key} dir="ltr">
                {key}: {percent(value.accuracy)}
              </li>
            ))}
          </ul>
        </section>
      ))}

      <div className="info-card info-card--draft">
        <p>{t.research.disclaimer}</p>
      </div>

      <div className="page__actions">
        <Link className="button-secondary" to={locale === "fa" ? "/about" : "/about"}>
          {t.nav.about}
        </Link>
        <Link className="button-secondary" to="/">
          {t.common.backHome}
        </Link>
      </div>
    </article>
  );
}
