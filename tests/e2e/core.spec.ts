import { expect, test } from "@playwright/test";
import { switchToEnglish } from "./helpers";

test.describe("shell, navigation, resilience", () => {
  test("homepage loads in Persian with RTL layout", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("h1")).toContainText("یلدا");
    await expect(page.locator(".activity-card")).toHaveCount(4);
    await expect(page.locator('a[href="/fal"]').first()).toBeVisible();
    await expect(page.locator('a[href="/online"]').first()).toBeVisible();
    await expect(page.locator('a[href="/persona"]').first()).toBeVisible();
    await expect(page.locator('a[href="/culture"]').first()).toBeVisible();
  });

  test("language switches to English and persists after reload", async ({ page }) => {
    await page.goto("/");
    await switchToEnglish(page);
    await expect(page.locator("h1")).toContainText("Yalda gathering");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.locator("h1")).toContainText("Yalda gathering");
  });

  test("every navigation route works", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const routes: [string, RegExp][] = [
      ["/party", /Yalda game|Setup|بازی یلدایی/],
      ["/poetry", /Hafez or AI|حافظ یا هوش/],
      ["/persona", /persona|شخصیت/],
      ["/fal", /Fal|فال/],
      ["/online", /Online|آنلاین/],
      ["/culture", /Yalda|یلدا/],
      ["/about", /credits|اعتبار|Yaldaverse/],
      ["/privacy", /Privacy|حریم/],
      ["/research", /research|پژوهش/i],
    ];
    for (const [route, pattern] of routes) {
      await page.goto(route);
      await expect(page.locator("main")).toContainText(pattern);
      await expect(page.locator(".error-boundary")).toHaveCount(0);
    }
    await page.goto("/does-not-exist");
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator(".error-boundary")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("corrupted saved storage is handled without crashing", async ({ page }) => {
    await page.addInitScript(() => {
      const garbage = "{not valid json";
      sessionStorage.setItem("yaldaverse.party.state", garbage);
      sessionStorage.setItem("yaldaverse.poetry.state", JSON.stringify({ v: 99, state: {} }));
      sessionStorage.setItem("yaldaverse.persona.state", JSON.stringify({ v: 1, activity: "persona", contentVersion: "1.0.0-draft", savedAt: 1, state: { index: 999 } }));
      localStorage.setItem("yaldaverse.fal.state", JSON.stringify({ poemId: "missing-poem" }));
    });
    for (const route of ["/party", "/poetry", "/persona", "/fal"]) {
      await page.goto(route);
      await expect(page.locator(".error-boundary")).toHaveCount(0);
      await expect(page.locator("h1").first()).toBeVisible();
    }
    // Party reset back to its setup screen.
    await page.goto("/party");
    await expect(page.locator("form.setup-form")).toBeVisible();
  });

  test("keyboard-only navigation reaches the skip link and main content", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const focused = page.locator(":focus");
    await expect(focused).toHaveClass(/skip-link/);
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
  });

  test("reduced motion mode works", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/fal");
    await page.locator('[data-testid="fal-intention"]').click();
    await page.locator('[data-testid="fal-open"]').click();
    await expect(page.locator('[data-testid="fal-poem-text"]')).toBeVisible({ timeout: 4000 });
    await expect(page.locator('[data-testid="fal-source"]')).toBeVisible();
    await context.close();
  });

  test("offline reload works after the service worker caches the shell", async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.locator("h1")).toContainText("یلدا");
    const ready = await page.evaluate(async () => {
      if (!("serviceWorker" in navigator)) return false;
      const registration = await navigator.serviceWorker.ready;
      return Boolean(registration.active);
    });
    expect(ready).toBe(true);
    await page.reload();
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator("h1")).toContainText("یلدا");
    // Standalone activity still works offline.
    await page.goto("/fal");
    await expect(page.locator("h1")).toBeVisible();
    await context.setOffline(false);
    await context.close();
  });
});
