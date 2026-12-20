import { Link } from "react-router-dom";
import { useLocale } from "../locale";

const activities = [
  { key: "party", to: "/party", icon: "🎲", descriptionKey: "partyDescription" },
  { key: "poetry", to: "/poetry", icon: "📜", descriptionKey: "poetryDescription" },
  { key: "persona", to: "/persona", icon: "🍉", descriptionKey: "personaDescription" },
  { key: "fal", to: "/fal", icon: "🕯️", descriptionKey: "falDescription" },
] as const;

export function HomePage() {
  const { t } = useLocale();

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <span className="hero__eyebrow">🍷 {t.brand}</span>
        <h1 id="hero-title" className="hero__title">
          {t.home.heroTitle}
        </h1>
        <p className="hero__subtitle">{t.home.heroSubtitle}</p>
        <a className="cta" href="#activities">
          {t.home.start}
        </a>
      </section>

      <section id="activities" aria-labelledby="activities-title">
        <h2 id="activities-title" className="activities__heading">
          {t.home.activitiesHeading}
        </h2>
        <div className="activity-grid">
          {activities.map((activity) => (
            <Link key={activity.key} to={activity.to} className="activity-card">
              <span className="activity-card__icon" aria-hidden="true">
                {activity.icon}
              </span>
              <h3>{t.nav[activity.key]}</h3>
              <p>{t.home[activity.descriptionKey]}</p>
              <span className="activity-card__link">{t.home.play} ←</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
