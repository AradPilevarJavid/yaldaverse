import { Component, type ErrorInfo, type ReactNode } from "react";
import { DEFAULT_LOCALE, getDictionary, isLocale } from "@yaldaverse/i18n";
import type { Locale } from "@yaldaverse/shared";
import { appRouteUrl } from "../lib/clipboard";

type Props = { children: ReactNode };
type State = { hasError: boolean; locale: Locale };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, locale: DEFAULT_LOCALE };

  static getDerivedStateFromError(): Partial<State> {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Keep the error available for debugging without showing a stack trace to users.
    console.error("Yaldaverse error boundary caught an error", error, info);
  }

  componentDidMount(): void {
    try {
      const stored = window.localStorage.getItem("yaldaverse.locale");
      if (isLocale(stored)) this.setState({ locale: stored });
    } catch {
      // Ignore storage failures.
    }
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    const t = getDictionary(this.state.locale);
    return (
      <div className="error-boundary" role="alert">
        <div className="error-boundary__card">
          <h1>{t.common.errorTitle}</h1>
          <p>{t.common.errorBody}</p>
          <div className="page__actions">
            <button type="button" className="cta" onClick={() => window.location.reload()}>
              {t.common.reload}
            </button>
            <a className="button-secondary" href={appRouteUrl("/")}>
              {t.common.backHome}
            </a>
          </div>
        </div>
      </div>
    );
  }
}
