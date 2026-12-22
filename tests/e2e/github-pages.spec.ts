import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import {
  finishPersonaQuiz,
  finishPoetryGame,
  pngDimensions,
  playPartyRound,
  startParty,
  switchToEnglish,
} from "./helpers";

const appPath = "/yaldaverse/";
const previewPort = process.env.PLAYWRIGHT_PREVIEW_PORT || "4173";

test.describe("GitHub Pages production build", () => {
  test.skip(process.env.PLAYWRIGHT_GITHUB_PAGES !== "true", "requires the Pages production build");

  test("loads base-aware metadata, application assets, and local Persian fonts", async ({ page }) => {
    const failedRequests: string[] = [];
    const pageErrors: string[] = [];
    page.on("requestfailed", (request) => failedRequests.push(request.url()));
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.goto(appPath);
    await expect(page.locator("h1")).toContainText("یلدا");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://aradpilevarjavid.github.io/yaldaverse/",
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      "https://aradpilevarjavid.github.io/yaldaverse/og-image.jpg",
    );

    const appResources = await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .map((entry) => entry.name)
        .filter((name) => /\.(?:js|css|woff2?)(?:\?|$)/i.test(name)),
    );
    expect(appResources.some((url) => url.includes("/yaldaverse/assets/") && url.endsWith(".js"))).toBe(true);
    expect(appResources.some((url) => url.includes("/yaldaverse/assets/") && url.endsWith(".css"))).toBe(true);
    expect(appResources.some((url) => url.includes("/yaldaverse/assets/") && /\.woff2?(?:\?|$)/i.test(url))).toBe(true);
    expect(await page.evaluate(() => document.fonts.check('16px "Vazirmatn"'))).toBe(true);
    const staticAssetStatuses = await page.evaluate(async () => {
      const assets = [
        "icon.svg",
        "icon-maskable.svg",
        "manifest.webmanifest",
        "manifest.json",
        "og-image.jpg",
        "robots.txt",
        "sitemap.xml",
        "sw.js",
      ];
      return Promise.all(
        assets.map(async (asset) => {
          const response = await fetch(`/yaldaverse/${asset}`);
          return [asset, response.status] as const;
        }),
      );
    });
    expect(staticAssetStatuses.filter(([, status]) => status !== 200)).toEqual([]);
    expect(failedRequests).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("supports direct routes, refresh, query strings, and browser history", async ({ page }) => {
    const publicRoutes: [string, RegExp][] = [
      ["party", /Set up your Yalda game|بازی یلدایی/],
      ["poetry", /Hafez or AI|حافظ یا هوش/],
      ["persona", /persona|شخصیت/i],
      ["fal", /Fal|فال/],
      ["culture", /Yalda|یلدا/],
      ["about", /credits|اعتبار|Yaldaverse/i],
      ["privacy", /Privacy|حریم/],
      ["research", /research|پژوهش/i],
    ];

    for (const [route, heading] of publicRoutes) {
      await page.goto(`${appPath}#/${route}`);
      await expect(page.locator("main")).toContainText(heading);
      await page.reload();
      await expect(page.locator("main")).toContainText(heading);
    }

    await page.goto(`${appPath}#/online?room=ABC123`);
    await expect(page.locator("main")).toContainText(/not configured|تنظیم نشده/);
    await expect(page).toHaveURL(/#\/online\?room=ABC123$/);

    await page.goto(`${appPath}#/party`);
    await page.goBack();
    await expect(page).toHaveURL(/#\/online\?room=ABC123$/);
    await page.goForward();
    await expect(page.locator("main")).toContainText(/Set up your Yalda game|بازی یلدایی/);

    await page.goto(`${appPath}#/unknown-route`);
    await expect(page.locator("main")).toContainText(/not found|پیدا نشد/i);
  });

  test("keeps the language switch working on a hash route", async ({ page }) => {
    await page.goto(`${appPath}#/party`);
    await page.locator(".lang-toggle").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("h1")).toContainText(/Yalda game|party/i);
    await page.locator(".lang-toggle").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await expect(page.locator("h1")).toContainText(/بازی یلدایی/);
  });

  test("registers within the Pages scope and reloads core routes offline", async ({ page, context }) => {
    await page.goto(appPath);
    const registration = await page.evaluate(async () => {
      const current = await navigator.serviceWorker.ready;
      return {
        scope: current.scope,
        active: Boolean(current.active),
      };
    });
    expect(registration.scope).toBe(`http://127.0.0.1:${previewPort}/yaldaverse/`);
    expect(registration.active).toBe(true);

    await page.goto(`${appPath}#/fal`);
    await expect(page.locator("h1")).toBeVisible();
    await page.reload();
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator("h1")).toBeVisible();
    await page.getByTestId("fal-intention").click();
    await page.getByTestId("fal-open").click();
    const offlinePoem = page.getByTestId("fal-poem-text");
    await expect(offlinePoem).toBeVisible();
    expect((await offlinePoem.textContent())?.split("\n").length).toBeGreaterThan(2);
    await expect(page.getByTestId("fal-source").locator("a").first()).toHaveAttribute("href", /https:\/\/ganjoor.net\/hafez\/ghazal\/sh\d+/);
    const offlineStaticStatuses = await page.evaluate(async () => {
      const responses = await Promise.all([
        fetch("/yaldaverse/icon.svg"),
        fetch("/yaldaverse/manifest.webmanifest"),
      ]);
      return responses.map((response) => response.status);
    });
    expect(offlineStaticStatuses).toEqual([200, 200]);
    await page.goto(`${appPath}#/persona`);
    await expect(page.locator("h1")).toBeVisible();
    await context.setOffline(false);
    await page.goto("/unrelated-project/");
    expect(await page.evaluate(() => navigator.serviceWorker.controller)).toBeNull();
  });

  test("hides unavailable multiplayer entry points and refuses a direct room visit", async ({ page }) => {
    await page.goto(appPath);
    await expect(page.locator(".site-nav a[href*='online']")).toHaveCount(0);
    await expect(page.locator(".feature-panel--online")).toHaveCount(0);
    await page.goto(`${appPath}#/online`);
    await expect(page.locator("main")).toContainText(/not configured|تنظیم نشده/);
    await expect(page.locator('[data-testid="online-create"]')).toHaveCount(0);
  });

  test("completes local party and poetry games under the Pages base", async ({ page }) => {
    await page.goto(`${appPath}#/party`);
    await switchToEnglish(page);
    await startParty(page, ["Pages A", "Pages B"]);
    for (let round = 0; round < 3; round += 1) await playPartyRound(page);
    await expect(page.locator('[data-testid="party-winner"]')).toBeVisible();

    await page.goto(`${appPath}#/poetry`);
    await page.locator(".page__actions .cta").first().click();
    await finishPoetryGame(page);
    await expect(page.locator('[data-testid="poetry-final-score"]')).toContainText("of 5");
  });

  test("creates persona share cards and preserves a Fal result after refresh", async ({ page }) => {
    await page.goto(`${appPath}#/persona`);
    await switchToEnglish(page);
    await finishPersonaQuiz(page);
    await page.locator('[data-testid="persona-share"]').click();
    await expect(page.locator('[data-testid="share-preview"]')).toBeVisible();
    const downloadPromise = page.waitForEvent("download");
    await page.locator('[data-testid="share-download"]').click();
    const download = await downloadPromise;
    const downloadPath = await download.path();
    if (!downloadPath) throw new Error("The generated share card was not downloaded.");
    expect(pngDimensions(await readFile(downloadPath))).toEqual({ width: 1080, height: 1350 });
    await page.goto(`${appPath}#/fal`);
    await page.goto(`${appPath}#/fal`);
    await page.locator('[data-testid="fal-intention"]').click();
    await page.locator('[data-testid="fal-open"]').click();
    const poem = page.locator('[data-testid="fal-poem-text"]');
    await expect(poem).toBeVisible();
    const result = await poem.textContent();
    await page.reload();
    await expect(poem).toHaveText(result ?? "");
    await expect(page.locator('[data-testid="fal-source"]')).toContainText("حافظ");
  });

  test("opens a generated poetry challenge in a clean browser context", async ({ browser }) => {
    const context = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
    const page = await context.newPage();
    await page.goto(`${appPath}#/poetry`);
    await switchToEnglish(page);
    await page.locator(".page__actions .cta").first().click();
    await finishPoetryGame(page);
    await page.locator('[data-testid="poetry-share"]').click();
    await page.getByRole("button", { name: /Challenge me/i }).click();
    await expect(page.locator(".share-modal__status")).toContainText(/copied/i);
    const challengeUrl = await page.evaluate(() => navigator.clipboard.readText());
    expect(challengeUrl).toContain("/yaldaverse/#/poetry?c=");

    const friendContext = await browser.newContext();
    const friend = await friendContext.newPage();
    const challenge = new URL(challengeUrl);
    const localChallengeUrl = `${new URL(page.url()).origin}${challenge.pathname}${challenge.hash}`;
    await friend.goto(localChallengeUrl);
    await expect(friend.locator(".notice-banner")).toContainText(/challenge|چالش/i);
    await friend.locator(".notice-banner .cta").click();
    await expect(friend.locator('[data-testid="poem-option-0"]')).toBeVisible();
    await friendContext.close();
    await context.close();
  });

  test("stays within a narrow mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(`${appPath}#/party`);
    const widths = await page.evaluate(() => ({
      document: document.documentElement.scrollWidth,
      viewport: document.documentElement.clientWidth,
    }));
    expect(widths.document).toBeLessThanOrEqual(widths.viewport);
  });
});
