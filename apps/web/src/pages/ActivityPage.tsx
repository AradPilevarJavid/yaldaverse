import { Link } from "react-router-dom";
import { useLocale } from "../locale";

type ActivityKey = "party" | "poetry" | "persona" | "fal" | "about" | "privacy";

export function ActivityPage({ page }: { page: ActivityKey }) {
  const { t } = useLocale();
  const content = t.pages[page];

  return (
    <section className="page" aria-labelledby="page-title">
      <span className="page__status">{content.status}</span>
      <h1 id="page-title" className="page__title">
        {content.title}
      </h1>
      <p className="page__description">{content.description}</p>
      <div className="page__actions">
        <Link className="button-secondary" to="/">
          {t.common.backHome}
        </Link>
      </div>
    </section>
  );
}
