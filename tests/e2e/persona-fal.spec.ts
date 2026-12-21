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
