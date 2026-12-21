import { expect, test, type Page } from "@playwright/test";

async function answerCurrentRound(page: Page): Promise<void> {
  const option = page.locator('[data-testid^="online-option-"]').first();
  await expect(option).toBeVisible();
  await option.click();
  // Either the answer is locked (waiting for others) or the round already revealed.
  await expect(page.locator(".notice-banner, .reveal-card").first()).toBeVisible();
}

test.describe("online multiplayer", () => {
  test("two browser contexts join one room and finish a remote game", async ({ browser }) => {
    const hostContext = await browser.newContext();
    const guestContext = await browser.newContext();
    const host = await hostContext.newPage();
    const guest = await guestContext.newPage();

    await host.goto("/online");
    await host.locator("#online-nickname").fill("HostPlayer");
    await host.locator('[data-testid="online-create"]').click();
    await expect(host.locator('[data-testid="online-room"]')).toBeVisible();
    const code = (await host.locator('[data-testid="online-room-code"]').textContent())!.trim();
    expect(code).toMatch(/^[A-Z0-9]{6}$/);

    await guest.goto(`/online?room=${code}`);
    await expect(guest.locator('[data-testid="online-code"]')).toHaveValue(code);
    await guest.locator("#online-nickname").fill("GuestPlayer");
    await guest.locator('[data-testid="online-join"]').click();
    await expect(guest.locator('[data-testid="online-room"]')).toBeVisible();

    await guest.locator('[data-testid="online-ready"]').click();
    await expect(host.locator(".player-row")).toHaveCount(2);
    await expect(host.locator('[data-testid="online-start"]')).toBeEnabled();
    await host.locator('[data-testid="online-start"]').click();

    await expect(host.locator('[data-testid^="online-option-"]').first()).toBeVisible();
    await expect(guest.locator('[data-testid^="online-option-"]').first()).toBeVisible();
    // While the round is open, no correct answer key leaks to the page.
    const html = await guest.content();
    expect(html).not.toContain("correctOptionId");

    for (let round = 0; round < 5; round += 1) {
      await answerCurrentRound(host);
      await answerCurrentRound(guest);
      await expect(host.locator('[data-testid="online-advance"]')).toBeVisible();
      await host.locator('[data-testid="online-advance"]').click();
    }

    await expect(host.locator('[data-testid="online-standings"]')).toBeVisible();
    await expect(host.locator('[data-testid="online-standings"] .standings__row')).toHaveCount(2);
    await expect(guest.locator('[data-testid="online-standings"]')).toBeVisible();

    // Rematch resets scores.
    await host.getByRole("button", { name: /Rematch|بازی دوباره/i }).click();
    await expect(host.locator('[data-testid^="online-option-"]').first()).toBeVisible();

    await hostContext.close();
    await guestContext.close();
  });

  test("a disconnected player resumes after refresh", async ({ browser }) => {
    const hostContext = await browser.newContext();
    const guestContext = await browser.newContext();
    const host = await hostContext.newPage();
    const guest = await guestContext.newPage();

    await host.goto("/online");
    await host.locator("#online-nickname").fill("HostResume");
    await host.locator('[data-testid="online-create"]').click();
    await expect(host.locator('[data-testid="online-room"]')).toBeVisible();
    const code = (await host.locator('[data-testid="online-room-code"]').textContent())!.trim();

    await guest.goto(`/online?room=${code}`);
    await guest.locator("#online-nickname").fill("GuestResume");
    await guest.locator('[data-testid="online-join"]').click();
    await expect(guest.locator('[data-testid="online-room"]')).toBeVisible();
    await guest.locator('[data-testid="online-ready"]').click();
    await host.locator('[data-testid="online-start"]').click();
    await expect(guest.locator('[data-testid^="online-option-"]').first()).toBeVisible();

    await guest.reload();
    // Session token in sessionStorage restores the same room and player.
    await expect(guest.locator('[data-testid="online-room"]')).toBeVisible();
    await expect(guest.locator('[data-testid="online-room-code"]')).toHaveText(code);
    await expect(guest.locator(".player-row")).toHaveCount(2);

    await hostContext.close();
    await guestContext.close();
  });

  test("a missing multiplayer server does not break local play", async ({ browser }) => {
    const context = await browser.newContext();
    await context.routeWebSocket(/8787/, (ws) => {
      ws.close();
    });
    const page = await context.newPage();
    await page.goto("/online");
    await page.locator("#online-nickname").fill("OfflinePlayer");
    await page.locator('[data-testid="online-create"]').click();
    await expect(page.locator('[data-testid="online-error"]')).toBeVisible();

    // Local shared-device play still works.
    await page.goto("/party");
    await page.locator("#team-0").fill("Local A");
    await page.locator("#team-1").fill("Local B");
    await page.locator('form.setup-form button[type="submit"]').click();
    await expect(page.locator(".turn-banner")).toBeVisible();
    await context.close();
  });
});
