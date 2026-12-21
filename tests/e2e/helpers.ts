import { expect, type Page } from "@playwright/test";

export function pngDimensions(buffer: Buffer): { width: number; height: number } {
  // PNG signature is 8 bytes, then IHDR length (4) and type (4), then width/height.
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  return { width, height };
}

export async function switchToEnglish(page: Page): Promise<void> {
  await page.locator(".lang-toggle").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
}

export async function startParty(page: Page, teams: string[]): Promise<void> {
  for (let index = 0; index < teams.length; index += 1) {
    if (index >= 2) {
      await page.locator(".button-ghost").click();
    }
    await page.locator(`#team-${index}`).fill(teams[index]!);
  }
  await page.locator('form.setup-form button[type="submit"]').click();
  await expect(page.locator(".turn-banner")).toBeVisible();
}

export async function playPartyRound(page: Page): Promise<void> {
  // Each team gets one turn; click the first available option or success button.
  for (let turn = 0; turn < 12; turn += 1) {
    if (await page.locator('[data-testid="party-show-scoreboard"]').isVisible().catch(() => false)) {
      break;
    }
    const ready = page.getByTestId("party-ready");
    if (await ready.isVisible()) await ready.click();
    const option = page.locator(".option-grid .option-button").first();
    const success = page.locator(".host-actions .cta");
    if (await option.isVisible().catch(() => false)) {
      await option.click();
    } else if (await success.isVisible().catch(() => false)) {
      await success.click();
    }
    await page.waitForTimeout(60);
  }
  await expect(page.locator('[data-testid="party-show-scoreboard"]')).toBeVisible();
  await page.locator('[data-testid="party-show-scoreboard"]').click();
  await expect(page.locator('[data-testid="party-standings"]')).toBeVisible();
  await page.locator('[data-testid="party-next-round"]').click();
}

export async function finishPoetryGame(page: Page): Promise<void> {
  for (let round = 0; round < 5; round += 1) {
    await expect(page.locator('[data-testid="poem-option-0"]')).toBeVisible();
    await page.locator('[data-testid="poem-option-0"]').click();
    await expect(page.locator('[data-testid="poetry-next"]')).toBeVisible();
    await page.locator('[data-testid="poetry-next"]').click();
  }
  await expect(page.locator('[data-testid="poetry-final-title"]')).toBeVisible();
}

export async function finishPersonaQuiz(page: Page): Promise<void> {
  await page.locator(".page__actions .cta").first().click();
  for (let index = 0; index < 8; index += 1) {
    await page.locator('[data-testid^="persona-option-"]').first().click();
    const next = page.locator('[data-testid="persona-next"]');
    const finish = page.locator('[data-testid="persona-finish"]');
    if (await finish.isVisible()) {
      await finish.click();
      break;
    }
    await next.click();
  }
  await expect(page.locator('[data-testid="persona-title"]')).toBeVisible();
}
