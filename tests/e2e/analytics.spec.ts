import { expect, test } from "@playwright/test";

test("keeps GTM disabled on a local production preview after consent", async ({ page }) => {
  const googleRequests: string[] = [];
  page.on("request", (request) => {
    if (/googletagmanager\.com|google-analytics\.com/.test(request.url())) {
      googleRequests.push(request.url());
    }
  });

  await page.goto("/");
  await page.getByRole("button", { name: "اجازهٔ تحلیل" }).click();
  await expect(
    page.getByRole("button", { name: "تنظیمات حریم خصوصی" }),
  ).toBeVisible();
  await expect(page.locator('script[src*="googletagmanager.com"]')).toHaveCount(0);
  expect(googleRequests).toEqual([]);
});
