import { expect, test, type Page } from "@playwright/test";
import { switchToEnglish } from "./helpers";

const WIDTHS = [320, 360, 390, 430, 768, 1024, 1280, 1440];
const PUBLIC_ROUTES = [
  "/",
  "/party",
  "/poetry",
  "/persona",
  "/fal",
  "/online",
  "/culture",
  "/about",
  "/privacy",
  "/research",
  "/does-not-exist",
];

type LayoutAudit = {
  docOverflow: number;
  violations: string[];
  smallTargets: string[];
};

async function auditLayout(page: Page, width: number): Promise<LayoutAudit> {
  return page.evaluate((viewportWidth) => {
    const skip = (element: Element | null): boolean => {
      if (!element) return true;
      if (element.closest(".skip-link, .sr-only, script, style, noscript")) return true;
      const style = getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
        return true;
      }
      if (element.closest(".site-nav:not(.is-open)")) return true;
      return false;
    };
    const violations: string[] = [];
    const seen = new Set<string>();
    const add = (message: string) => {
      if (seen.has(message)) return;
      seen.add(message);
      if (violations.length < 25) violations.push(message);
    };
    for (const element of document.querySelectorAll("body *")) {
      if (skip(element)) continue;
      const rect = element.getBoundingClientRect();
      if (rect.width < 0.5 || rect.height < 0.5) continue;
      const label = `${element.tagName.toLowerCase()}.${String(element.className).slice(0, 50)}`;
      if (rect.left < -1 || rect.right > viewportWidth + 1) {
        add(
          `${label} extends outside viewport: left=${Math.round(rect.left)} right=${Math.round(rect.right)} width=${Math.round(rect.width)}`,
        );
      }
      const style = getComputedStyle(element);
      if (
        element.scrollWidth > element.clientWidth + 2 &&
        element.clientWidth > 0 &&
        style.overflowX === "visible" &&
        style.display !== "inline" &&
        !["SVG", "PATH", "CIRCLE", "RECT"].includes(element.tagName)
      ) {
        add(
          `${label} has internal overflow: scrollWidth=${element.scrollWidth} clientWidth=${element.clientWidth}`,
        );
      }
    }
    const smallTargets: string[] = [];
    const targetSeen = new Set<string>();
    if (viewportWidth <= 430) {
      for (const element of document.querySelectorAll(
        'button, a[href], input[type="text"], label.choice-pill',
      )) {
        if (skip(element)) continue;
        const rect = element.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1) continue;
        if (rect.width < 43.5 || rect.height < 43.5) {
          const message = `${element.tagName.toLowerCase()}.${String(element.className).slice(0, 40)} ${Math.round(rect.width)}x${Math.round(rect.height)}`;
          if (!targetSeen.has(message)) {
            targetSeen.add(message);
            smallTargets.push(message);
          }
        }
      }
    }
    return {
      docOverflow: document.documentElement.scrollWidth - window.innerWidth,
      violations,
      smallTargets,
    };
  }, width);
}

async function openShareModalFromFal(page: Page): Promise<void> {
  await page.locator('[data-testid="fal-intention"]').click();
  await page.locator('[data-testid="fal-open"]').click();
  await expect(page.locator('[data-testid="fal-poem-text"]')).toBeVisible({ timeout: 5000 });
  await page.locator('[data-testid="fal-share"]').click();
  await expect(page.locator('[data-testid="share-preview"]')).toBeVisible({ timeout: 5000 });
}

test.describe("responsive layout regressions", () => {
  test("every public route fits all target widths in both languages", async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto("/");
    for (const locale of ["fa", "en"] as const) {
      await page.evaluate((nextLocale) => {
        localStorage.setItem("yaldaverse.locale", nextLocale);
      }, locale);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        for (const route of PUBLIC_ROUTES) {
          await page.goto(route, { waitUntil: "domcontentloaded" });
          await page.waitForSelector("main h1, main .error-boundary", { timeout: 8000 });
          const result = await auditLayout(page, width);
          expect(result.docOverflow, `${locale} ${width} ${route} document overflow`).toBeLessThanOrEqual(2);
          expect(result.violations, `${locale} ${width} ${route} bounds`).toEqual([]);
          expect(result.smallTargets, `${locale} ${width} ${route} touch targets`).toEqual([]);
        }
      }
    }
  });

  test("culture sections align icons with headings and keep paragraphs full width", async ({
    page,
  }) => {
    await page.goto("/culture");
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    const inspect = async (locale: "fa" | "en") =>
      page.evaluate((currentLocale) => {
        const rtl = currentLocale === "fa";
        return [...document.querySelectorAll(".culture-section")].map((section) => {
          const sectionRect = section.getBoundingClientRect();
          const emblem = section.querySelector(".culture-section__emblem")?.getBoundingClientRect();
          const body = section.querySelector(".culture-section__body");
          const bodyRect = body?.getBoundingClientRect();
          const heading = body?.querySelector("h2")?.getBoundingClientRect();
          const paragraphs = [...(body?.querySelectorAll("p") ?? [])].map((paragraph) =>
            paragraph.getBoundingClientRect(),
          );
          return {
            section: { left: sectionRect.left, right: sectionRect.right, width: sectionRect.width },
            emblem: emblem ? { left: emblem.left, right: emblem.right, top: emblem.top, bottom: emblem.bottom } : null,
            body: bodyRect
              ? { left: bodyRect.left, right: bodyRect.right, top: bodyRect.top, width: bodyRect.width }
              : null,
            heading: heading
              ? { left: heading.left, right: heading.right, top: heading.top, width: heading.width }
              : null,
            paragraphs: paragraphs.map((rect) => ({
              left: rect.left,
              right: rect.right,
              top: rect.top,
              width: rect.width,
            })),
            rtl,
          };
        });
      }, locale);

    const desktop = await inspect("fa");
    expect(desktop.length).toBeGreaterThan(0);
    for (const [index, section] of desktop.entries()) {
      expect(section.body, `fa desktop section ${index} body`).not.toBeNull();
      expect(section.emblem, `fa desktop section ${index} emblem`).not.toBeNull();
      expect(section.heading, `fa desktop section ${index} heading`).not.toBeNull();
      const emblem = section.emblem!;
      const body = section.body!;
      const heading = section.heading!;
      expect(Math.abs(emblem.top - heading.top), `fa icon/heading row ${index}`).toBeLessThanOrEqual(4);
      expect(emblem.left, `fa icon sits at inline start ${index}`).toBeGreaterThanOrEqual(body.right - 2);
      for (const paragraph of section.paragraphs) {
        expect(paragraph.width, `fa paragraph reading width ${index}`).toBeGreaterThan(section.section.width * 0.5);
        expect(paragraph.left).toBeGreaterThanOrEqual(body.left - 1);
        expect(paragraph.right).toBeLessThanOrEqual(body.right + 1);
        expect(paragraph.top).toBeGreaterThanOrEqual(heading.top);
      }
    }

    await switchToEnglish(page);
    const english = await inspect("en");
    for (const [index, section] of english.entries()) {
      expect(section.body, `en desktop section ${index} body`).not.toBeNull();
      expect(section.emblem, `en desktop section ${index} emblem`).not.toBeNull();
      expect(section.heading, `en desktop section ${index} heading`).not.toBeNull();
      const emblem = section.emblem!;
      const body = section.body!;
      const heading = section.heading!;
      expect(Math.abs(emblem.top - heading.top), `en icon/heading row ${index}`).toBeLessThanOrEqual(4);
      expect(emblem.right, `en icon sits at inline start ${index}`).toBeLessThanOrEqual(body.left + 2);
      for (const paragraph of section.paragraphs) {
        expect(paragraph.width, `en paragraph reading width ${index}`).toBeGreaterThan(section.section.width * 0.5);
        expect(paragraph.left).toBeGreaterThanOrEqual(body.left - 1);
        expect(paragraph.right).toBeLessThanOrEqual(body.right + 1);
        expect(paragraph.top).toBeGreaterThanOrEqual(heading.top);
      }
    }

    await page.setViewportSize({ width: 390, height: 900 });
    for (const section of await inspect("en")) {
      expect(section.emblem!.bottom, "mobile icon stacks above body").toBeLessThanOrEqual(section.body!.top + 2);
      for (const paragraph of section.paragraphs) {
        expect(paragraph.width, "mobile paragraph width").toBeGreaterThan(section.section.width * 0.6);
      }
    }
  });

  test("long source URL wraps inside its card at narrow widths", async ({ page }) => {
    for (const locale of ["fa", "en"] as const) {
      for (const width of [320, 360]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto("/");
        await page.evaluate((nextLocale) => {
          localStorage.setItem("yaldaverse.locale", nextLocale);
        }, locale);
        await page.goto("/about");
        await page.waitForSelector(".info-card p");
        const bounds = await page.evaluate(() => {
          const paragraph = [...document.querySelectorAll(".info-card p")].find((item) =>
            item.textContent?.includes("github.com"),
          );
          const card = paragraph?.closest(".info-card");
          if (!paragraph || !card) return null;
          const paragraphRect = paragraph.getBoundingClientRect();
          const cardRect = card.getBoundingClientRect();
          return {
            paragraphLeft: paragraphRect.left,
            paragraphRight: paragraphRect.right,
            paragraphWidth: paragraphRect.width,
            cardLeft: cardRect.left,
            cardRight: cardRect.right,
            cardWidth: cardRect.width,
          };
        });
        expect(bounds, `${locale} ${width} about URL`).not.toBeNull();
        expect(bounds!.paragraphLeft).toBeGreaterThanOrEqual(bounds!.cardLeft - 1);
        expect(bounds!.paragraphRight).toBeLessThanOrEqual(bounds!.cardRight + 1);
        expect(bounds!.paragraphWidth).toBeLessThanOrEqual(bounds!.cardWidth);
      }
    }
  });

  test("share preview dialog fits a narrow viewport", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/fal");
    await openShareModalFromFal(page);
    const result = await auditLayout(page, 320);
    expect(result.docOverflow).toBeLessThanOrEqual(2);
    expect(result.violations).toEqual([]);
    const bounds = await page.evaluate(() => {
      const modal = document.querySelector(".modal")?.getBoundingClientRect();
      const preview = document.querySelector('[data-testid="share-preview"]')?.getBoundingClientRect();
      const close = document.querySelector(".modal .icon-button")?.getBoundingClientRect();
      return modal && preview && close
        ? {
            modalLeft: modal.left,
            modalRight: modal.right,
            modalTop: modal.top,
            modalBottom: modal.bottom,
            previewWidth: preview.width,
            closeTop: close.top,
            closeLeft: close.left,
            closeRight: close.right,
            closeBottom: close.bottom,
          }
        : null;
    });
    expect(bounds).not.toBeNull();
    expect(bounds!.modalLeft).toBeGreaterThanOrEqual(-1);
    expect(bounds!.modalRight).toBeLessThanOrEqual(321);
    expect(bounds!.modalTop).toBeGreaterThanOrEqual(-1);
    expect(bounds!.modalBottom).toBeLessThanOrEqual(641);
    expect(bounds!.closeRight).toBeLessThanOrEqual(321);
    expect(bounds!.closeLeft).toBeGreaterThanOrEqual(0);
  });

  test("party scoreboard and results fit a 320px Persian screen with long names", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto("/party");
    await page.locator("#team-0").fill("تیم انار و هندوانهٔ یلدا");
    await page.locator("#team-1").fill("تیم مهمانان دورهمی یلدا");
    await page.locator('form.setup-form button[type="submit"]').click();
    await expect(page.locator(".turn-banner")).toBeVisible();

    for (let round = 0; round < 3; round += 1) {
      for (let step = 0; step < 20; step += 1) {
        if (await page.locator('[data-testid="party-show-scoreboard"]').isVisible().catch(() => false)) {
          break;
        }
        const ready = page.getByTestId("party-ready");
        if (await ready.isVisible()) await ready.click();
        const option = page.locator(".option-grid .option-button").first();
        const success = page.locator(".host-actions .cta");
        const skip = page.locator(".host-actions .button-secondary").first();
        if (await option.isVisible().catch(() => false)) await option.click();
        else if (await success.isVisible().catch(() => false)) await success.click();
        else if (await skip.isVisible().catch(() => false)) await skip.click();
        await page.waitForTimeout(40);
      }
      await page.locator('[data-testid="party-show-scoreboard"]').click();
      await expect(page.locator('[data-testid="party-standings"]')).toBeVisible();
      const audit = await auditLayout(page, 320);
      expect(audit.docOverflow, `party scoreboard round ${round} overflow`).toBeLessThanOrEqual(2);
      expect(audit.violations, `party scoreboard round ${round} bounds`).toEqual([]);
      await page.locator('[data-testid="party-next-round"]').click();
    }
    await expect(page.locator('[data-testid="party-winner"]')).toBeVisible();
    const finalAudit = await auditLayout(page, 320);
    expect(finalAudit.docOverflow).toBeLessThanOrEqual(2);
    expect(finalAudit.violations).toEqual([]);
  });
});
