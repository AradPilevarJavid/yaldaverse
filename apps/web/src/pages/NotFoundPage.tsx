import { Link } from "react-router-dom";
import { useLocale } from "../locale";

export function NotFoundPage() {
  const { t } = useLocale();
  return (
    <section className="page" aria-labelledby="notfound-title">
      <span className="page__eyebrow">404</span>
      <h1 id="notfound-title" className="page__title">
        {t.errors.notFoundTitle}
      </h1>
      <p className="page__description">{t.errors.notFoundBody}</p>
      <div className="page__actions">
        <Link className="cta" to="/">
          {t.common.backHome}
        </Link>
        <Link className="button-secondary" to="/party">
          {t.nav.party}
        </Link>
        <Link className="button-secondary" to="/poetry">
          {t.nav.poetry}
        </Link>
      </div>
    </section>
  );
}
