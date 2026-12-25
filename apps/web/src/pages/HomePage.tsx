import { useState } from "react";
import { Link } from "react-router-dom";
import { validatePartyState, validatePoetryState } from "@yaldaverse/game-engine";
import { Icon, type IconName } from "../components/Icon";
import { useLocale } from "../locale";
import { readEnvelope, STORAGE_KEYS } from "../lib/storage";
import { migrateFalSession, validateFalSession, validatePersonaSession } from "../lib/validators";
import { isOnlineAvailable } from "../lib/online";

type Activity = {
  key: "party" | "poetry" | "persona" | "fal";
  to: string;
  icon: IconName;
  descriptionKey: "partyDescription" | "poetryDescription" | "personaDescription" | "falDescription";
  accent: string;
};

const activities: Activity[] = [
  { key: "party", to: "/party", icon: "dice", descriptionKey: "partyDescription", accent: "card--party" },
  { key: "poetry", to: "/poetry", icon: "scroll", descriptionKey: "poetryDescription", accent: "card--poetry" },
  { key: "persona", to: "/persona", icon: "watermelon", descriptionKey: "personaDescription", accent: "card--persona" },
  { key: "fal", to: "/fal", icon: "candle", descriptionKey: "falDescription", accent: "card--fal" },
];

function detectSaved() {
  return {
    party:
      readEnvelope(STORAGE_KEYS.party, "party", validatePartyState, "session").state !== null,
    poetry:
      readEnvelope(STORAGE_KEYS.poetry, "poetry", validatePoetryState, "session").state !== null,
    persona:
      readEnvelope(STORAGE_KEYS.persona, "persona", validatePersonaSession, "session").state !== null,
    fal: readEnvelope(STORAGE_KEYS.fal, "fal", validateFalSession, "local", migrateFalSession).state !== null,
  };
}

export function HomePage() {
  const { t } = useLocale();
  const [saved] = useState(detectSaved);

  const continueLinks: { show: boolean; to: string; label: string }[] = [
    { show: saved.party, to: "/party", label: t.home.continueParty },
    { show: saved.poetry, to: "/poetry", label: t.home.continuePoetry },
    { show: saved.persona, to: "/persona", label: t.home.continuePersona },
    { show: saved.fal, to: "/fal", label: t.home.continueFal },
  ];
  const hasSaved = continueLinks.some((item) => item.show);

  return (
    <div className="home">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__scene" aria-hidden="true">
          <svg viewBox="0 0 600 360" role="presentation" focusable="false">
            <defs>
              <radialGradient id="hero-glow" cx="50%" cy="45%" r="55%">
                <stop offset="0%" stopColor="#c9a35c" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#c9a35c" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="300" cy="170" r="170" fill="url(#hero-glow)" />
            <g fill="#fdf3e3" opacity="0.75">
              <circle cx="70" cy="60" r="2" />
              <circle cx="140" cy="30" r="1.5" />
              <circle cx="520" cy="55" r="2" />
              <circle cx="480" cy="110" r="1.5" />
              <circle cx="560" cy="190" r="1.8" />
              <circle cx="45" cy="180" r="1.4" />
            </g>
            <g fill="none" stroke="#c9a35c" strokeOpacity="0.35">
              <circle cx="300" cy="175" r="140" strokeDasharray="2 10" />
              <circle cx="300" cy="175" r="120" strokeDasharray="1 14" />
            </g>
            <g transform="translate(210 95)">
              <path
                d="M70 20c-30 0-58 22-58 60 0 36 24 58 58 58s58-22 58-58c0-38-28-60-58-60Z"
                fill="#b3243c"
                stroke="#c9a35c"
                strokeWidth="3"
              />
              <path
                d="M70 20c-6-12-16-20-26-23 9 8 14 16 16 24M70 20c6-12 16-20 26-23-9 8-14 16-16 24"
                fill="none"
                stroke="#c9a35c"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <g fill="#fdf3e3" opacity="0.9">
                <circle cx="50" cy="62" r="6" />
                <circle cx="90" cy="62" r="6" />
                <circle cx="70" cy="84" r="6" />
                <circle cx="46" cy="96" r="6" />
                <circle cx="94" cy="96" r="6" />
                <circle cx="70" cy="42" r="6" />
                <circle cx="70" cy="112" r="5" />
              </g>
            </g>
            <g transform="translate(430 230)">
              <rect x="0" y="26" width="34" height="78" rx="6" fill="#5b1428" stroke="#c9a35c" strokeWidth="2.5" />
              <rect x="13" y="8" width="8" height="20" fill="#c9a35c" />
              <path d="M17 8c-8-12 2-22 8-8 6-14 16-4 8 8Z" fill="#ffd67a" />
            </g>
            <g transform="translate(120 240)">
              <path d="M0 50c0-26 22-42 46-42s46 16 46 42c0 14-10 22-22 22H22C10 72 0 64 0 50Z" fill="#4b0f21" stroke="#c9a35c" strokeWidth="2.5" />
              <path d="M22 32c10-10 38-10 48 0" fill="none" stroke="#c9a35c" strokeWidth="2" strokeDasharray="3 5" />
            </g>
          </svg>
        </div>
        <div className="hero__copy">
          <h1 id="hero-title" className="hero__title">{t.home.heroTitle}</h1>
          <p className="hero__subtitle">{t.home.heroSubtitle}</p>
          <p className="hero__note">{t.home.noAccount}</p>
        </div>
      </section>

      {hasSaved && (
        <section className="continue-panel" aria-labelledby="continue-title">
          <h2 id="continue-title" className="section-heading">
            {t.home.continueTitle}
          </h2>
          <div className="continue-panel__links">
            {continueLinks
              .filter((item) => item.show)
              .map((item) => (
                <Link key={item.to} to={item.to} className="button-secondary">
                  {item.label}
                </Link>
              ))}
          </div>
        </section>
      )}

      <section id="activities" aria-labelledby="activities-title" className="home__section">
        <h2 id="activities-title" className="section-heading">
          {t.home.activitiesHeading}
        </h2>
        <div className="activity-grid">
          {activities.map((activity) => (
            <Link key={activity.key} to={activity.to} className={`activity-card ${activity.accent}`}>
              <div className="activity-card__heading">
                <span className="activity-card__emblem" aria-hidden="true">
                  <Icon name={activity.icon} size={28} />
                </span>
                <h3>{t.nav[activity.key]}</h3>
                <span className="activity-card__link" aria-hidden="true">
                  <Icon name="arrow" size={18} className="icon--directional" />
                </span>
              </div>
              <p>{t.home[activity.descriptionKey]}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="duo-grid home__section">
        {isOnlineAvailable() && (
          <article className="feature-panel feature-panel--online">
            <span className="feature-panel__emblem" aria-hidden="true">
              <Icon name="globe" size={30} />
            </span>
            <h2>{t.home.onlineTitle}</h2>
            <p>{t.home.onlineDescription}</p>
            <Link className="button-secondary" to="/online">
              {t.home.onlineOpen}
            </Link>
          </article>
        )}
        <article className="feature-panel feature-panel--culture">
          <span className="feature-panel__emblem" aria-hidden="true">
            <Icon name="mirror" size={30} />
          </span>
          <h2>{t.home.cultureTitle}</h2>
          <p>{t.home.cultureDescription}</p>
          <Link className="button-secondary" to="/culture">
            {t.home.cultureLink}
          </Link>
        </article>
      </section>

      <section className="home__footer-links" aria-label={t.nav.footerNavigation}>
        <Link to="/about">{t.nav.about}</Link>
        <Link to="/privacy">{t.nav.privacy}</Link>
        <Link to="/fal" className="home__fal-quick">
          <Icon name="candle" size={18} /> {t.nav.fal}
        </Link>
      </section>
    </div>
  );
}
