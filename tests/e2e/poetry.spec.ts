import { expect, test } from "@playwright/test";
import { finishPoetryGame, switchToEnglish } from "./helpers";

test.describe("Hafez or AI", () => {
  test("completes five rounds and reveals sources only after answering", async ({ page }) => {
    await page.goto("/poetry");
    await switchToEnglish(page);
    await page.locator(".page__actions .cta").first().click();

    for (let round = 0; round < 5; round += 1) {
      await expect(page.locator('[data-testid="poem-option-0"]')).toBeVisible();
      await expect(page.locator('[data-testid="poetry-source"]')).toHaveCount(0);
      await expect(page.locator('[data-testid="poetry-reveal-title"]')).toHaveCount(0);
      await page.locator('[data-testid="poem-option-0"]').click();
      await expect(page.locator('[data-testid="poetry-reveal-title"]')).toBeVisible();
      await expect(page.locator('[data-testid="poetry-source"]')).toBeVisible();
      await expect(page.locator('[data-testid="poetry-authentic"]')).toHaveAttribute("lang", "fa");
      await page.locator('[data-testid="poetry-next"]').click();
    }
    await expect(page.locator('[data-testid="poetry-final-score"]')).toContainText("of 5");
    const recap = page.locator(".answer-list .answer-row");
    await expect(recap).toHaveCount(5);
  });

  test("a friend challenge link carries the same pairs and starts a fresh session", async ({ browser }) => {
    const context = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
    const page = await context.newPage();
    await page.goto("/poetry");
    await switchToEnglish(page);
    await page.locator(".page__actions .cta").first().click();
    await finishPoetryGame(page);

    await page.locator('[data-testid="poetry-share"]').click();
    await expect(page.locator('[data-testid="share-preview"]')).toBeVisible();
    // Copy the challenge link from the modal.
    await page.getByRole("button", { name: /Challenge me/i }).click();
    await expect(page.locator(".share-modal__status")).toContainText(/copied/i);
    const challengeUrl = await page.evaluate(() => navigator.clipboard.readText());
    expect(challengeUrl).toContain("/poetry?c=");
    expect(challengeUrl).not.toContain("correct");
    expect(challengeUrl).not.toContain("authentic");

    const friend = await context.newPage();
    await friend.goto(challengeUrl);
    await expect(friend.locator(".notice-banner")).toContainText(/challenge/i);
    await friend.locator(".notice-banner .cta").click();
    await expect(friend.locator('[data-testid="poem-option-0"]')).toBeVisible();
    // Same number of rounds as the shared session.
    await expect(friend.locator(".game-progress")).toContainText("1 of 5");
    await context.close();
  });

  test("invalid challenge links recover gracefully", async ({ page }) => {
    await page.goto("/poetry?c=not-a-valid-challenge!!!");
    await expect(page.locator(".notice-banner--error")).toBeVisible();
    await page.goto("/poetry?c=" + "x".repeat(600));
    await expect(page.locator(".notice-banner--error")).toBeVisible();
    // The player can still start a normal game.
    await page.locator(".page__actions .cta").first().click();
    await expect(page.locator('[data-testid="poem-option-0"]')).toBeVisible();
  });
});
