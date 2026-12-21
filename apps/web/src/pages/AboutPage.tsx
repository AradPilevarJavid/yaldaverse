import { Link } from "react-router-dom";
import { useLocale } from "../locale";

export function AboutPage() {
  const { t } = useLocale();
  const sections: { title: string; body: string }[] = [
    { title: t.about.purposeTitle, body: t.about.purposeBody },
    { title: t.about.maintainerTitle, body: t.about.maintainerBody },
    { title: t.about.repoTitle, body: t.about.repoBody },
    { title: t.about.architectureTitle, body: t.about.architectureBody },
    { title: t.about.creditsTitle, body: t.about.creditsBody },
    { title: t.about.poetryTitle, body: t.about.poetryBody },
    { title: t.about.aiTitle, body: t.about.aiBody },
    { title: t.about.licenseTitle, body: t.about.licenseBody },
  ];
  return (
    <article className="page page--wide" aria-labelledby="about-title">
      <span className="page__eyebrow">{t.about.status}</span>
      <h1 id="about-title" className="page__title">
        {t.about.title}
      </h1>
      <div className="culture-sections">
        {sections.map((section) => (
          <section key={section.title} className="info-card">
            <h2 className="info-card__title">{section.title}</h2>
            <p>{section.body}</p>
          </section>
        ))}
      </div>
      <div className="page__actions">
        <a
          className="cta"
          href="https://github.com/AradPilevarJavid/yaldaverse"
          target="_blank"
          rel="noreferrer noopener"
        >
          GitHub
        </a>
        <Link className="button-secondary" to="/culture">
          {t.nav.culture}
        </Link>
        <Link className="button-secondary" to="/research">
          {t.research.title}
        </Link>
        <Link className="button-secondary" to="/">
          {t.common.backHome}
        </Link>
      </div>
    </article>
  );
}
