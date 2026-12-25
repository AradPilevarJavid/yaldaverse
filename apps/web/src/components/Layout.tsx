import { useEffect, useId, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useLocale } from "../locale";
import {
  readAnalyticsConsent,
  setTagManagerConsent,
  trackAnalyticsEvent,
  trackPageView,
} from "../lib/analytics";
import { isOnlineAvailable } from "../lib/online";
import { AnalyticsConsent } from "./AnalyticsConsent";
import { Icon } from "./Icon";

export function PomegranateMark({ size = 40 }: { size?: number }) {
  const gradientId = `yaldaverse-seed-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={gradientId} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#e0475d" />
          <stop offset="100%" stopColor="#8e1528" />
        </radialGradient>
      </defs>
      <path
        d="M32 16c-11 0-21 8-21 21 0 12 8 20 21 20s21-8 21-20c0-13-10-21-21-21Z"
        fill={`url(#${gradientId})`}
      />
      <path
        d="M32 16c-2.4-4.2-6-7-9.6-8.2 3.4 3 5.2 6 5.8 9M32 16c2.4-4.2 6-7 9.6-8.2-3.4 3-5.2 6-5.8 9M32 16c0-4.2 1-7.6 3-10.2 1 3.4 1 7.2 0 10.2"
        fill="none"
        stroke="#c9a35c"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <g fill="#fdf3e3" opacity="0.92">
        <circle cx="25" cy="31" r="2.2" />
        <circle cx="39" cy="31" r="2.2" />
        <circle cx="32" cy="38" r="2.2" />
        <circle cx="24" cy="43" r="2.2" />
        <circle cx="40" cy="43" r="2.2" />
        <circle cx="32" cy="24" r="2.2" />
      </g>
    </svg>
  );
}

export function Layout() {
  const { t, locale, toggleLocale } = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const previousPath = useRef(location.pathname);
  const previousLocale = useRef(locale);
  const menuToggleRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    setTagManagerConsent(readAnalyticsConsent()?.categories.analytics === true);
  }, []);

  useEffect(() => {
    if (previousPath.current !== location.pathname) {
      previousPath.current = location.pathname;
      document.getElementById("main-content")?.focus();
    }
    if (previousLocale.current !== locale) {
      previousLocale.current = locale;
      trackAnalyticsEvent({ event: "language_changed", language: locale });
    }
    setMenuOpen(false);
    const path = location.pathname.replace(/\/+$/, "") || "/";
    const sectionTitles: Record<string, string> = {
      "/party": t.nav.party,
      "/poetry": t.nav.poetry,
      "/persona": t.nav.persona,
      "/fal": t.nav.fal,
      "/online": t.nav.online,
      "/culture": t.culture.title,
      "/about": t.about.title,
      "/privacy": t.privacy.title,
      "/research": t.research.title,
    };
    document.title =
      path === "/"
        ? `${t.brand} · ${t.tagline}`
        : `${sectionTitles[path] ?? t.errors.notFoundTitle} · ${t.brand}`;
    trackPageView(location.pathname, locale);
  }, [location.pathname, locale, t]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuToggleRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const links: { to: string; label: string }[] = [
    { to: "/party", label: t.nav.party },
    { to: "/poetry", label: t.nav.poetry },
    { to: "/persona", label: t.nav.persona },
    { to: "/fal", label: t.nav.fal },
    ...(isOnlineAvailable() ? [{ to: "/online", label: t.nav.online }] : []),
    { to: "/culture", label: t.nav.culture },
  ];

  return (
    <div className="site">
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        {t.skipToContent}
      </a>
      <header className="site-header">
        <div className="container site-header__inner">
          <Link to="/" className="brand" aria-label={t.brand}>
            <PomegranateMark size={38} />
            <span className="brand__word">
              <span className="brand__fa" lang="fa" dir="rtl">
                یلداورس
              </span>
              <span className="brand__en">YALDAVERSE</span>
            </span>
          </Link>

          <div className="header-controls">
            <button
              type="button"
              className="lang-toggle"
              onClick={toggleLocale}
              aria-label={t.switchLanguageLabel}
            >
              {t.switchLanguage}
            </button>
            <button
              ref={menuToggleRef}
              type="button"
              className="menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="site-nav"
              aria-label={menuOpen ? t.common.closeMenu : t.common.openMenu}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <Icon name={menuOpen ? "close" : "menu"} size={22} />
            </button>
          </div>

          <nav
            id="site-nav"
            className={`site-nav${menuOpen ? " is-open" : ""}`}
            aria-label={t.nav.mainNavigation}
          >
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} onClick={() => setMenuOpen(false)}>
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main id="main-content" tabIndex={-1}>
        <div className="container">
          <Outlet />
        </div>
      </main>

      <footer className="site-footer">
        <div className="container site-footer__inner">
          <div className="site-footer__brand">
            <PomegranateMark size={28} />
            <p>{t.footer.builtFor}</p>
          </div>
          <nav aria-label={t.nav.footerNavigation}>
            <Link to="/culture">{t.nav.culture}</Link>
            <Link to="/about">{t.nav.about}</Link>
            <Link to="/privacy">{t.nav.privacy}</Link>
          </nav>
          <AnalyticsConsent />
        </div>
      </footer>
    </div>
  );
}
