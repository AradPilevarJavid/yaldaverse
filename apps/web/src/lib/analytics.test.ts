import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ANALYTICS_POLICY_VERSION,
  parseAnalyticsConsent,
  trackAnalyticsEvent,
  trackPageView,
} from "./analytics";

const acceptedConsent = {
  policyVersion: ANALYTICS_POLICY_VERSION,
  decidedAt: "2026-12-21T00:00:00.000Z",
  categories: { analytics: true, advertising: false },
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("analytics consent", () => {
  it("accepts only the current, well-formed consent record", () => {
    expect(parseAnalyticsConsent(acceptedConsent)).toEqual(acceptedConsent);
    expect(
      parseAnalyticsConsent({
        ...acceptedConsent,
        categories: { analytics: true, advertising: true },
      }),
    ).toBeNull();
    expect(
      parseAnalyticsConsent({ ...acceptedConsent, policyVersion: "old-policy" }),
    ).toBeNull();
  });
});

describe("analytics events", () => {
  it("does not send events in automated test mode, even with stored consent", () => {
    const dataLayer: unknown[] = [];
    vi.stubEnv("PROD", true);
    vi.stubEnv("MODE", "test");
    vi.stubGlobal("window", {
      location: {
        origin: "https://aradpilevarjavid.github.io",
        pathname: "/yaldaverse/",
      },
      navigator: { webdriver: false },
      localStorage: { getItem: () => JSON.stringify(acceptedConsent) },
      dataLayer,
      yaldaverseGtmConsent: vi.fn(),
    });

    expect(
      trackAnalyticsEvent({
        event: "game_started",
        game_id: "party",
        game_mode: "local_party",
        language: "fa",
      }),
    ).toBe(false);
    expect(dataLayer).toEqual([]);
  });

  it("does not send events from a local production preview", () => {
    const dataLayer: unknown[] = [];
    vi.stubEnv("PROD", true);
    vi.stubEnv("MODE", "production");
    vi.stubGlobal("window", {
      location: { origin: "http://127.0.0.1:4173", pathname: "/" },
      navigator: { webdriver: false },
      localStorage: { getItem: () => JSON.stringify(acceptedConsent) },
      dataLayer,
      yaldaverseGtmConsent: vi.fn(),
    });

    expect(
      trackAnalyticsEvent({
        event: "game_started",
        game_id: "party",
        game_mode: "local_party",
        language: "fa",
      }),
    ).toBe(false);
    expect(dataLayer).toEqual([]);
  });

  it("tracks one safe page view per route without query-string data", () => {
    const dataLayer: unknown[] = [];
    vi.stubEnv("PROD", true);
    vi.stubEnv("MODE", "production");
    vi.stubGlobal("window", {
      location: {
        origin: "https://aradpilevarjavid.github.io",
        pathname: "/yaldaverse/",
      },
      navigator: { webdriver: false },
      localStorage: { getItem: () => JSON.stringify(acceptedConsent) },
      dataLayer,
      yaldaverseGtmConsent: vi.fn(),
    });

    trackPageView("/", "fa");
    trackPageView("/", "en");
    trackPageView("/party", "en");

    expect(dataLayer).toEqual([
      { event: "page_view", page_path: "/", language: "fa" },
      { event: "page_view", page_path: "/party", language: "en" },
    ]);
  });
});
