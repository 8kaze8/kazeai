import { expect, test as base, type Page } from "@playwright/test";

/** Console errors and page errors, failing the test unless expected. */
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      page.on("console", (m) => {
        if (m.type() !== "error") return;
        // A 404 page's own document load is reported by the browser.
        if (/status of 404/.test(m.text())) return;
        errors.push(`console: ${m.text()}`);
      });
      await use(errors);
      expect(errors, "console errors").toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

/** Waits until the boot walk is gone and the shell is interactive. */
export async function ready(page: Page) {
  await expect(page.locator(".md-boot")).toHaveCount(0, { timeout: 6_000 });
  await expect(page.locator(".topbar")).toBeVisible();
}

export const isMobile = (page: Page) =>
  (page.viewportSize()?.width ?? 0) <= 760;

/** The window's tab titles, in order. */
export const tabTitles = (page: Page) =>
  page.locator(".frame .tab [role=tab]").allTextContents();

export const scene = (page: Page) =>
  page.locator(".os").getAttribute("data-scene");
