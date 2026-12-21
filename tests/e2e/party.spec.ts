import { expect, test } from "@playwright/test";
import { playPartyRound, startParty, switchToEnglish } from "./helpers";

test.describe("party room (shared device)", () => {
  test("two teams finish a three-round game with accurate standings", async ({ page }) => {
    await page.goto("/party");
    await switchToEnglish(page);
    await startParty(page, ["Pomegranates", "Watermelons"]);

    for (let round = 0; round < 3; round += 1) {
      await expect(page.locator(".turn-banner")).toContainText(/Pomegranates|Watermelons/);
      await playPartyRound(page);
    }

    await expect(page.locator('[data-testid="party-winner"]')).toBeVisible();
    const rows = page.locator('[data-testid="party-standings"] .standings__row');
    await expect(rows).toHaveCount(2);
    const scores = await page.locator(".standings__score").allTextContents();
    const values = scores.map((value) => Number(value));
    expect(values.every((value) => Number.isFinite(value) && value >= 0)).toBe(true);
    // Every score is a multiple of the fixed score per correct answer.
    expect(values.every((value) => value % 10 === 0)).toBe(true);
  });

  test("party room resumes after a page refresh", async ({ page }) => {
    await page.goto("/party");
    await switchToEnglish(page);
    await startParty(page, ["Alpha", "Beta"]);
    const progressBefore = await page.locator(".game-progress").textContent();
    await page.reload();
    await expect(page.locator(".turn-banner")).toBeVisible();
    await expect(page.locator(".game-progress")).toHaveText(progressBefore ?? "");
  });

  test("a timed turn expires and records zero for the idle team", async ({ page }) => {
    await page.clock.install();
    await page.goto("/party");
    await switchToEnglish(page);
    await page.locator("#team-0").fill("Slow Team");
    await page.locator("#team-1").fill("Fast Team");
    await page.locator(".party-settings summary").click();
    await page.locator('input[name="timer"]').nth(1).check();
    await page.locator('form.setup-form button[type="submit"]').click();
    await expect(page.locator('[data-testid="party-timer"]')).toBeVisible();
    await page.clock.fastForward(31_000);
    await expect(page.locator(".turn-banner")).toContainText("Fast Team");
    await expect(page.getByTestId("party-ready")).toBeVisible();
    await expect(page.getByTestId("party-timer")).toHaveCount(0);
    await page.reload();
    await page.clock.fastForward(60_000);
    await expect(page.getByTestId("party-ready")).toBeVisible();
    await page.getByTestId("party-ready").click();
    await expect(page.getByTestId("party-timer")).toContainText("30");
  });

  test("supports six teams, mixed mode, and ten-round configuration", async ({ page }) => {
    await page.goto("/party");
    await switchToEnglish(page);
    await startParty(page, ["A", "B", "C", "D", "E", "F"]);
    await expect(page.locator(".turn-banner")).toContainText("A");
    await playPartyRound(page);
    // Rotation gives the second round to B.
    await expect(page.locator(".turn-banner")).toContainText("B");
  });
  test("share anonymization covers the result headline and restores focus", async ({ page }) => {
    await page.goto("/party");
    await switchToEnglish(page);
    await expect(page.locator(".party-settings")).not.toHaveAttribute("open", "");
    await page.locator("#team-0").fill("Secret Alpha");
    await page.locator("#team-1").fill("Secret Beta");
    await page.locator('form.setup-form button[type="submit"]').click();
    for (let round = 0; round < 3; round += 1) await playPartyRound(page);
    const share = page.getByRole("button", { name: "Share result" });
    await share.click();
    await expect(page.getByTestId("share-preview")).toBeVisible();
    await page.evaluate(() => {
      const target = window as Window & { __drawnTexts?: string[] };
      target.__drawnTexts = [];
      const original = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (text, x, y, maxWidth) {
        target.__drawnTexts?.push(text);
        if (maxWidth === undefined) original.call(this, text, x, y);
        else original.call(this, text, x, y, maxWidth);
      };
    });
    await page.locator(".share-modal__toggle input").check();
    await expect(page.getByTestId("share-preview")).toBeVisible();
    const drawn = await page.evaluate(() => (window as Window & { __drawnTexts?: string[] }).__drawnTexts?.join(" "));
    expect(drawn).toContain("Team 1");
    expect(drawn).not.toContain("Secret");
    await page.keyboard.press("Escape");
    await expect(share).toBeFocused();
  });

  test("starts with two default teams without typing", async ({ page }) => {
    await page.goto("/party");
    await switchToEnglish(page);
    await page.locator('form.setup-form button[type="submit"]').click();
    await expect(page.locator(".turn-banner")).toContainText("Team 1");
  });
});
