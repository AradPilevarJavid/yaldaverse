import { expect, test } from "@playwright/test";

test.describe("mobile layout and navigation", () => {
  test("mobile navigation opens, navigates, and has no horizontal overflow", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    const overflowHome = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflowHome).toBeLessThanOrEqual(2);

    const toggle = page.locator(".menu-toggle");
    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#site-nav")).toBeVisible();
    await page.locator('#site-nav a[href="/party"]').click();
    await expect(page).toHaveURL(/\/party$/);
    await expect(page.locator("form.setup-form")).toBeVisible();

    const overflowParty = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflowParty).toBeLessThanOrEqual(2);
  });

  test("mobile pages stay within the viewport", async ({ page }) => {
    for (const route of ["/poetry", "/persona", "/fal", "/online", "/culture", "/about", "/privacy"]) {
      await page.goto(route);
      await expect(page.locator("h1").first()).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, route).toBeLessThanOrEqual(2);
    }
  });
});
