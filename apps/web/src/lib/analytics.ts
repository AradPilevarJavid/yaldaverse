import type { ShareActivity, Locale } from "@yaldaverse/shared";

export const ANALYTICS_CONSENT_KEY = "yaldaverse.analytics-consent";
export const ANALYTICS_POLICY_VERSION = "2026-12-21";

const PRODUCTION_ORIGIN = "https://aradpilevarjavid.github.io";
const PRODUCTION_BASE_PATH = "/yaldaverse";

export type AnalyticsConsent = {
  policyVersion: typeof ANALYTICS_POLICY_VERSION;
  decidedAt: string;
  categories: {
    analytics: boolean;
    advertising: false;
  };
};

type PagePath =
  | "/"
  | "/party"
  | "/poetry"
  | "/persona"
  | "/fal"
  | "/online"
  | "/culture"
  | "/about"
  | "/privacy"
  | "/research"
  | "other";

type GameMode = "solo" | "local_party";
type ShareMethod = "native" | "copy_link" | "copy_challenge" | "download";

export type AnalyticsEvent =
  | { event: "page_view"; page_path: PagePath; language: Locale }
  | {
      event: "game_started" | "game_completed";
      game_id: "party" | "poetry" | "persona";
      game_mode: GameMode;
      language: Locale;
    }
  | {
      event: "fal_hafez_drawn";
      game_id: "fal";
      game_mode: "solo";
      language: Locale;
    }
  | {
      event: "share_clicked";
      game_id: ShareActivity;
      game_mode: GameMode;
      share_method: ShareMethod;
      language: Locale;
    }
  | { event: "language_changed"; language: Locale };

type ConsentMode = {
  analytics_storage: "granted" | "denied";
  ad_storage: "denied";
  ad_user_data: "denied";
  ad_personalization: "denied";
};

type DataLayerItem =
  | AnalyticsEvent
  | { "gtm.start": number; event: "gtm.js" }
  | ["consent", "update", ConsentMode]
  | IArguments;

declare global {
  interface Window {
    dataLayer?: DataLayerItem[];
    gtag?: (...args: unknown[]) => void;
    yaldaverseGtmConsent?: (allowed: boolean) => void;
  }
}

let lastPagePath: PagePath | null = null;

export function parseAnalyticsConsent(value: unknown): AnalyticsConsent | null {
  if (!isRecord(value)) return null;
  const record = value;
  const categories = record.categories;
  if (
    record.policyVersion !== ANALYTICS_POLICY_VERSION ||
    typeof record.decidedAt !== "string" ||
    Number.isNaN(Date.parse(record.decidedAt)) ||
    !isRecord(categories) ||
    typeof categories.analytics !== "boolean" ||
    categories.advertising !== false
  ) {
    return null;
  }
  return {
    policyVersion: ANALYTICS_POLICY_VERSION,
    decidedAt: record.decidedAt,
    categories: {
      analytics: categories.analytics,
      advertising: false,
    },
  };
}

export function readAnalyticsConsent(): AnalyticsConsent | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(ANALYTICS_CONSENT_KEY);
    if (!stored) return null;
    return parseAnalyticsConsent(JSON.parse(stored) as unknown);
  } catch {
    return null;
  }
}

export function saveAnalyticsConsent(analytics: boolean): boolean {
  if (typeof window === "undefined") return false;
  const consent: AnalyticsConsent = {
    policyVersion: ANALYTICS_POLICY_VERSION,
    decidedAt: new Date().toISOString(),
    categories: { analytics, advertising: false },
  };
  try {
    window.localStorage.setItem(ANALYTICS_CONSENT_KEY, JSON.stringify(consent));
    return true;
  } catch {
    return false;
  }
}

export function setTagManagerConsent(analytics: boolean): void {
  if (!isProductionAnalyticsOrigin()) return;
  window.yaldaverseGtmConsent?.(analytics);
}

export function trackAnalyticsEvent(event: AnalyticsEvent): boolean {
  if (!isProductionAnalyticsOrigin() || !readAnalyticsConsent()?.categories.analytics) {
    return false;
  }

  if (!window.dataLayer) return false;
  window.dataLayer.push(event);
  return true;
}

export function trackPageView(pathname: string, language: Locale): void {
  const pagePath = toPagePath(pathname);
  if (lastPagePath === pagePath) return;
  if (trackAnalyticsEvent({ event: "page_view", page_path: pagePath, language })) {
    lastPagePath = pagePath;
  }
}

export function gameModeFor(activity: ShareActivity): GameMode {
  return activity === "party" ? "local_party" : "solo";
}

function isProductionAnalyticsOrigin(): boolean {
  return (
    import.meta.env.PROD &&
    import.meta.env.MODE !== "test" &&
    typeof window !== "undefined" &&
    window.location.origin === PRODUCTION_ORIGIN &&
    !window.navigator.webdriver &&
    (window.location.pathname === PRODUCTION_BASE_PATH ||
      window.location.pathname.startsWith(`${PRODUCTION_BASE_PATH}/`))
  );
}

function toPagePath(pathname: string): PagePath {
  switch (pathname) {
    case "/":
    case "/party":
    case "/poetry":
    case "/persona":
    case "/fal":
    case "/online":
    case "/culture":
    case "/about":
    case "/privacy":
    case "/research":
      return pathname;
    default:
      return "other";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
