import { expect, test } from "@playwright/test";
import { finishPersonaQuiz, pngDimensions, switchToEnglish } from "./helpers";

test.describe("Your Yalda Persona", () => {
  test("completes the quiz and shows a persona result", async ({ page }) => {
    await page.goto("/persona");
    await switchToEnglish(page);
    await finishPersonaQuiz(page);
    await expect(page.locator('[data-testid="persona-title"]')).not.toBeEmpty();
    await expect(page.locator(".trait-list li")).toHaveCount(3);
    await expect(page.locator(".info-card--draft")).toContainText(/entertainment|quiz/i);
  });

  test("survives refresh and keeps answers that can be revised", async ({ page }) => {
    await page.goto("/persona");
    await switchToEnglish(page);
    await page.locator(".page__actions .cta").first().click();
    await page.locator('[data-testid^="persona-option-"]').first().click();
    await expect(page.locator('[data-testid="persona-progress"]')).toContainText("1 of 8");
    await page.locator('[data-testid="persona-next"]').click();
    await expect(page.locator('[data-testid="persona-progress"]')).toContainText("2 of 8");
    await page.locator('[data-testid^="persona-option-"]').nth(1).click();

    await page.reload();
    await expect(page.locator('[data-testid="persona-progress"]')).toContainText("2 of 8");
    const chosen = page.locator('[data-testid^="persona-option-"][aria-pressed="true"]');
    await expect(chosen).toHaveCount(1);

    // Go back and change the first answer.
    await page.getByRole("button", { name: /Previous/i }).click();
    await expect(page.locator('[data-testid="persona-progress"]')).toContainText("1 of 8");
    const options = page.locator('[data-testid^="persona-option-"]');
    const initialSelected = await options.first().getAttribute("aria-pressed");
    await options.last().click();
    await expect(options.last()).toHaveAttribute("aria-pressed", "true");
    if (initialSelected === "true") {
      await expect(options.first()).toHaveAttribute("aria-pressed", "false");
    }
  });

  test("same answers give the same persona after a restart", async ({ page }) => {
    await page.goto("/persona");
    await switchToEnglish(page);
    await finishPersonaQuiz(page);
    const first = await page.locator('[data-testid="persona-title"]').textContent();
    await page.getByRole("button", { name: /Restart|Take the quiz again/i }).click();
    await finishPersonaQuiz(page);
    await expect(page.locator('[data-testid="persona-title"]')).toHaveText(first ?? "");
  });
});

test.describe("Fal-e Hafez", () => {
  test("returns a poem with attribution and keeps it after refresh", async ({ page }) => {
    await page.goto("/fal");
    await switchToEnglish(page);
    await page.locator('[data-testid="fal-intention"]').click();
    await page.locator('[data-testid="fal-open"]').click();
    await expect(page.locator('[data-testid="fal-poem-text"]')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('[data-testid="fal-poem-text"]')).toHaveAttribute("lang", "fa");
    await expect(page.locator('[data-testid="fal-poem-text"]')).toHaveAttribute("dir", "rtl");
    await expect(page.locator('[data-testid="fal-source"]')).toContainText("حافظ");
    await expect(page.locator('[data-testid="fal-interpretation"]')).not.toBeEmpty();

    const poem = await page.locator('[data-testid="fal-poem-text"]').textContent();
    await page.reload();
    await expect(page.locator('[data-testid="fal-poem-text"]')).toHaveText(poem ?? "");

    // Another reading avoids an immediate repeat.
    await page.locator('[data-testid="fal-another"]').click();
    await page.locator('[data-testid="fal-intention"]').click();
    await page.locator('[data-testid="fal-open"]').click();
    await expect(page.locator('[data-testid="fal-poem-text"]')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('[data-testid="fal-poem-text"]')).not.toHaveText(poem ?? "");
  });
});

test.describe("share cards", () => {
  test("downloads portrait and square PNGs with the expected dimensions", async ({ page }) => {
    await page.goto("/persona");
    await switchToEnglish(page);
    await finishPersonaQuiz(page);
    await page.locator('[data-testid="persona-share"]').click();
    await expect(page.locator('[data-testid="share-preview"]')).toBeVisible();

    const portraitPromise = page.waitForEvent("download");
    await page.locator('[data-testid="share-download"]').click();
    const portrait = await portraitPromise;
    expect(portrait.suggestedFilename()).toContain("portrait");
    const portraitPath = await portrait.path();
    expect(portraitPath).toBeTruthy();
    const fs = await import("node:fs/promises");
    expect(pngDimensions(await fs.readFile(portraitPath!))).toEqual({ width: 1080, height: 1350 });

    await page.locator(".share-modal__formats .choice-pill").nth(1).click();
    await expect(page.locator('[data-testid="share-preview"]')).toBeVisible();
    await page.waitForTimeout(300);
    const squarePromise = page.waitForEvent("download");
    await page.locator('[data-testid="share-download"]').click();
    const square = await squarePromise;
    expect(square.suggestedFilename()).toContain("square");
    const squarePath = await square.path();
    expect(pngDimensions(await fs.readFile(squarePath!))).toEqual({ width: 1080, height: 1080 });
  });
});

test("Fal restores legacy readings and persists a complete no-repeat cycle", async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/fal");
  await page.evaluate(() => localStorage.setItem("yaldaverse.fal.state", JSON.stringify({
    v: 1, activity: "fal", contentVersion: "1.0.0-draft", savedAt: Date.now(),
    state: { poemId: "fal-wine-and-love", previousId: "fal-yusuf-hope" },
  })));
  await page.reload();
  const poem = page.getByTestId("fal-poem-text");
  await expect(poem).toBeVisible();
  expect((await poem.textContent())?.split("\n").length).toBe(14);
  await expect(page.getByTestId("fal-source").locator("a").first()).toHaveAttribute("href", "https://ganjoor.net/hafez/ghazal/sh1");
  await switchToEnglish(page);
  await expect(page.getByText("AI-generated thematic reflection · human review pending.")).toBeVisible();

  const history = await page.evaluate(() => {
    const envelope = JSON.parse(localStorage.getItem("yaldaverse.fal.state")!);
    const history = Array.from({ length: 494 }, (_, i) => `ganjoor-${2130 + i}`);
    envelope.state = { poemId: history.at(-1), history };
    localStorage.setItem("yaldaverse.fal.state", JSON.stringify(envelope));
    return history;
  });
  await page.reload();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.getByTestId("fal-another").click();
  await page.getByTestId("fal-intention").click();
  await page.getByTestId("fal-open").click();
  await expect(page.getByTestId("fal-source").locator("a").first()).toHaveAttribute("href", "https://ganjoor.net/hafez/ghazal/sh495");
  await page.reload();
  await expect(poem).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("yaldaverse.fal.state")!).state);
  expect(saved.history).toEqual([...history, "ganjoor-2624"]);
  await page.getByTestId("fal-another").click();
  await page.getByTestId("fal-intention").click();
  await page.getByTestId("fal-open").click();
  await expect(poem).toBeVisible();
  const restarted = await page.evaluate(() => JSON.parse(localStorage.getItem("yaldaverse.fal.state")!).state);
  expect(restarted.history).toEqual([restarted.poemId]);
  expect(restarted.poemId).not.toBe("ganjoor-2624");
  await context.setOffline(false);
});

test.describe("Fal-e Hafez reading stability", () => {
  test("opening hides the previous poem and language switching keeps the same reading", async ({
    page,
  }) => {
    await page.goto("/fal");
    await switchToEnglish(page);
    await page.locator('[data-testid="fal-intention"]').click();
    await page.locator('[data-testid="fal-open"]').click();
    const poem = page.locator('[data-testid="fal-poem-text"]');
    const interpretation = page.locator('[data-testid="fal-interpretation"]');
    await expect(poem).toBeVisible({ timeout: 5000 });
    const firstPoem = await poem.textContent();

    await page.locator('[data-testid="fal-another"]').click();
    await page.locator('[data-testid="fal-intention"]').click();
    await page.locator('[data-testid="fal-open"]').click();

    // During the opening animation only the opening state is visible, never the old poem.
    await expect(page.locator("#fal-opening-title")).toBeVisible();
    await expect(poem).toHaveCount(0);
    await expect(page.locator("#fal-poem-title")).toHaveCount(0);

    await expect(poem).toBeVisible({ timeout: 5000 });
    const secondPoem = await poem.textContent();
    expect(secondPoem).not.toBe(firstPoem);
    const englishInterpretation = (await interpretation.textContent()) ?? "";
    expect(englishInterpretation).not.toBe("");

    await page.locator(".lang-toggle").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await expect(poem).toHaveText(secondPoem ?? "");
    const persianInterpretation = (await interpretation.textContent()) ?? "";
    expect(persianInterpretation).not.toBe(englishInterpretation);

    await page.locator(".lang-toggle").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(poem).toHaveText(secondPoem ?? "");
    await expect(interpretation).toHaveText(englishInterpretation);

    // The share card details use the interpretation for the selected language.
    await page.evaluate(() => {
      const target = window as Window & { __shareTexts?: string[] };
      target.__shareTexts = [];
      const original = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function patchedFillText(
        text: string,
        x: number,
        y: number,
        maxWidth?: number,
      ) {
        target.__shareTexts?.push(String(text));
        return maxWidth === undefined
          ? original.call(this, text, x, y)
          : original.call(this, text, x, y, maxWidth);
      };
    });
    await page.locator('[data-testid="fal-share"]').click();
    await expect(page.locator('[data-testid="share-preview"]')).toBeVisible();
    const drawnText = await page.evaluate(() => {
      const target = window as Window & { __shareTexts?: string[] };
      return (target.__shareTexts ?? []).join(" ").replace(/\s+/g, " ");
    });
    const englishPrefix = englishInterpretation.trim().split(/\s+/).slice(0, 4).join(" ");
    const persianPrefix = persianInterpretation.trim().split(/\s+/).slice(0, 4).join(" ");
    expect(drawnText).toContain(englishPrefix);
    expect(drawnText).not.toContain(persianPrefix);
  });

  test("rapid duplicate clicks select exactly one poem", async ({ page }) => {
    await page.goto("/fal");
    await page.locator('[data-testid="fal-intention"]').click();
    await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      const target = window as Window & { __falWrites?: string[] };
      target.__falWrites = [];
      Storage.prototype.setItem = function patchedSetItem(key: string, value: string) {
        if (key === "yaldaverse.fal.state") {
          try {
            const parsed = JSON.parse(value) as { state?: { poemId?: string } };
            if (parsed.state?.poemId) target.__falWrites?.push(parsed.state.poemId);
          } catch {
            // Ignore malformed values written by unrelated code.
          }
        }
        return original.call(this, key, value);
      };
    });
    await page.locator('[data-testid="fal-open"]').evaluate((element) => {
      const button = element as HTMLButtonElement;
      button.click();
      button.click();
      button.click();
    });
    await expect(page.locator('[data-testid="fal-poem-text"]')).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(300);
    const writes = await page.evaluate(
      () => (window as Window & { __falWrites?: string[] }).__falWrites ?? [],
    );
    expect(writes).toHaveLength(1);
    const stored = await page.evaluate(() => {
      const raw = localStorage.getItem("yaldaverse.fal.state");
      return raw ? (JSON.parse(raw) as { state?: { poemId?: string } }).state?.poemId : null;
    });
    expect(stored).toBe(writes[0]);
  });

  test("leaving the page clears a pending opening timer", async ({ page }) => {
    await page.goto("/fal");
    await page.locator('[data-testid="fal-intention"]').click();
    await page.evaluate(() => {
      const originalSet = window.setTimeout;
      const originalClear = window.clearTimeout;
      const target = window as Window & {
        __falTimers?: { id: number; delay?: number; cleared: boolean }[];
      };
      target.__falTimers = [];
      window.setTimeout = function patchedSetTimeout(
        handler: TimerHandler,
        timeout?: number,
        ...args: unknown[]
      ) {
        const id = originalSet(handler, timeout, ...args);
        target.__falTimers?.push({ id, delay: timeout, cleared: false });
        return id;
      } as typeof window.setTimeout;
      window.clearTimeout = function patchedClearTimeout(id?: number) {
        const record = target.__falTimers?.find((item) => item.id === id);
        if (record) record.cleared = true;
        return originalClear(id);
      };
    });
    await page.locator('[data-testid="fal-open"]').click();
    await expect(page.locator("#fal-opening-title")).toBeVisible();
    await page.locator('.site-nav a[href="/culture"]').click();
    await expect(page).toHaveURL(/\/culture$/);
    await page.waitForTimeout(1100);
    const result = await page.evaluate(() => {
      const target = window as Window & {
        __falTimers?: { id: number; delay?: number; cleared: boolean }[];
      };
      return {
        timers: target.__falTimers ?? [],
        saved: localStorage.getItem("yaldaverse.fal.state"),
      };
    });
    const openingTimer = result.timers.find((timer) => timer.delay === 850);
    expect(openingTimer).toBeTruthy();
    expect(openingTimer?.cleared).toBe(true);
    expect(result.saved).toBeNull();
  });

  test("reduced motion reveals one new poem per reading without showing the previous one", async ({
    browser,
  }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/fal");
    await page.locator('[data-testid="fal-intention"]').click();
    await page.locator('[data-testid="fal-open"]').click();
    const poem = page.locator('[data-testid="fal-poem-text"]');
    await expect(poem).toBeVisible({ timeout: 3000 });
    const firstPoem = await poem.textContent();

    await page.locator('[data-testid="fal-another"]').click();
    await page.locator('[data-testid="fal-intention"]').click();
    await page.locator('[data-testid="fal-open"]').click();
    await expect(poem).toHaveCount(0);
    await expect(poem).toBeVisible({ timeout: 3000 });
    await expect(poem).not.toHaveText(firstPoem ?? "");
    await context.close();
  });
});
