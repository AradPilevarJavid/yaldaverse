import { Link, NavLink, Outlet } from "react-router-dom";
import { useLocale } from "../locale";

function PomegranateMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path
        d="M24 12c-8 0-15 6-15 15 0 9 6 15 15 15s15-6 15-15c0-9-7-15-15-15Z"
        fill="#b3243c"
      />
      <path
        d="M24 12c-1.8-3.2-4.4-5.2-7-6 2.6 2.2 4 4.4 4.5 6.6M24 12c1.8-3.2 4.4-5.2 7-6-2.6 2.2-4 4.4-4.5 6.6"
        fill="#c9a35c"
      />
      <circle cx="19" cy="24" r="1.8" fill="#f8ecd9" />
      <circle cx="29" cy="24" r="1.8" fill="#f8ecd9" />
      <circle cx="24" cy="30" r="1.8" fill="#f8ecd9" />
      <circle cx="19" cy="33" r="1.8" fill="#f8ecd9" />
      <circle cx="29" cy="33" r="1.8" fill="#f8ecd9" />
    </svg>
  );
}

export function Layout() {
  const { t, toggleLocale } = useLocale();

  return (
    <div className="site">
      <header className="site-header">
        <div className="container site-header__inner">
          <Link to="/" className="brand">
            <PomegranateMark />
            <span>{t.brand}</span>
          </Link>
          <nav className="site-nav" aria-label={t.brand}>
            <NavLink to="/party">{t.nav.party}</NavLink>
            <NavLink to="/poetry">{t.nav.poetry}</NavLink>
            <NavLink to="/persona">{t.nav.persona}</NavLink>
            <NavLink to="/fal">{t.nav.fal}</NavLink>
            <button
              type="button"
              className="lang-toggle"
              onClick={toggleLocale}
              aria-label={t.switchLanguageLabel}
            >
              {t.switchLanguage}
            </button>
          </nav>
        </div>
      </header>

      <main>
        <div className="container">
          <Outlet />
        </div>
      </main>

      <footer className="site-footer">
        <div className="container site-footer__inner">
          <p>{t.footer.builtFor}</p>
          <nav aria-label={t.nav.about}>
            <Link to="/about">{t.nav.about}</Link>
            <Link to="/privacy">{t.nav.privacy}</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
