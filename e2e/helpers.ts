import {
  expect,
  test as base,
  type Locator,
  type Page,
} from "@playwright/test";

/**
 * Records every value `loc` shows from now on: its text, or (`"disabled"`)
 * whether it is disabled. Short-lived states (a "typing…" bubble, a step
 * that runs 1.3 s) can come and go between two polls on a busy machine;
 * the page records them as they happen. Returns a getter for the history.
 */
export async function record(
  loc: Locator,
  what: "text" | "disabled" = "text",
): Promise<() => Promise<string[]>> {
  await loc.evaluate((el, what) => {
    const read = () =>
      what === "text"
        ? (el.textContent ?? "")
        : String((el as HTMLButtonElement).disabled);
    const seen = [read()];
    (el as Element & { __seen?: string[] }).__seen = seen;
    new MutationObserver(() => {
      const v = read();
      if (seen.at(-1) !== v) seen.push(v);
    }).observe(el, {
      childList: true,
      characterData: true,
      subtree: true,
      attributes: true,
    });
  }, what);
  return () =>
    loc.evaluate((el) => (el as Element & { __seen?: string[] }).__seen ?? []);
}

/** Console errors and page errors, failing the test unless expected. */
export const test = base.extend<{ consoleErrors: string[]; noTour: void }>({
  /**
   * Alba offers her tour after 5 s idle on a floor. Specs that are not
   * about the tour start with it declined (only when nothing is saved yet,
   * so a spec that seeds its own save keeps it); tour specs opt out with
   * `test.use({ noTour: undefined })` and clear the key themselves.
   */
  noTour: [
    async ({ page }, use) => {
      await page.addInitScript(() => {
        if (localStorage.getItem("kazeos:game") === null)
          localStorage.setItem(
            "kazeos:game",
            JSON.stringify({ state: { tour: "declined" }, version: 1 }),
          );
      });
      await use();
    },
    { auto: true },
  ],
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

/**
 * Records every loot toast from now on (each stays 3.6 s, which a slow
 * run can miss). Returns a getter for their texts.
 */
export async function recordToasts(page: Page): Promise<() => Promise<string>> {
  await page.evaluate(() => {
    const seen: string[] = [];
    (window as unknown as { __toasts: string[] }).__toasts = seen;
    new MutationObserver(() => {
      for (const t of document.querySelectorAll(".toast")) {
        const v = t.textContent ?? "";
        if (v && !seen.includes(v)) seen.push(v);
      }
    }).observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  });
  return () =>
    page.evaluate(() =>
      (window as unknown as { __toasts: string[] }).__toasts.join(" | "),
    );
}

/** Waits until the boot walk is gone and the shell is interactive. */
export async function ready(page: Page) {
  // 4 s at most once the page runs; a loaded machine can take longer to
  // get the page running at all
  await expect(page.locator(".md-boot")).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator(".topbar")).toBeVisible();
}

/**
 * `ready`, plus the lazy engines this test touches: Alba (her canvas and
 * the toy overlay) and the moon die. On a busy machine they can arrive
 * seconds after the boot walk.
 */
export async function settled(page: Page) {
  await ready(page);
  await expect(page.locator("#alba-layer canvas")).toHaveCount(1, {
    timeout: 15_000,
  });
  await expect(page.locator("#fx")).toHaveCount(1);
  await expect(page.locator(".moon canvas")).toHaveCount(1, {
    timeout: 15_000,
  });
}

export const isMobile = (page: Page) =>
  (page.viewportSize()?.width ?? 0) <= 760;

/** The window's tab titles, in order. */
export const tabTitles = (page: Page) =>
  page.locator(".frame .tab [role=tab]").allTextContents();

export const scene = (page: Page) =>
  page.locator(".os").getAttribute("data-scene");
