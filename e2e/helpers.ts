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

/** The phone shell (src/engine/signals.ts): narrow, or on its side. */
export const isMobile = (page: Page) => {
  const v = page.viewportSize();
  return !!v && (v.width <= 760 || v.height <= 480);
};

/** Phones: opens "More", which holds the floors, the tools and the world. */
export async function openMore(page: Page) {
  const sheet = page.locator("dialog.more");
  if (!(await sheet.evaluate((d) => (d as HTMLDialogElement).open)))
    await page.locator(".botnav .more-btn").click();
  await expect(sheet).toBeVisible();
  return sheet;
}

export async function closeMore(page: Page) {
  await page.locator("dialog.more .more-x").click();
  await expect(page.locator("dialog.more")).toBeHidden();
}

/** Tools, in their order: feed, roll, forge, terminal, loot, tour. */
export async function tool(page: Page, n: number) {
  if (isMobile(page))
    await (await openMore(page)).locator(".more-tools button").nth(n).click();
  else await page.locator(".strip .tools button").nth(n).click();
}

/** To a floor as a visitor goes: 0 Roof, 1 Desk, 2 Dungeon, 3 Lab. */
export async function toFloor(page: Page, n: number) {
  if (isMobile(page)) {
    const names = ["roof", "desk", "dungeon", "lab"];
    await (
      await openMore(page)
    )
      .locator(`[data-floor="${names[n] ?? ""}"]`)
      .click();
  } else await page.locator(".lift button").nth(n).click();
}

/** Phones: her toys come out when she is tapped, or with this button. */
export async function albaToys(page: Page) {
  const open = page.locator("button.alba-toys");
  if ((await open.getAttribute("aria-expanded")) === "true") return;
  await open.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".toys")).toBeVisible();
}

/** The world meter; on phones in "More", which this opens. */
export async function worldMeter(page: Page) {
  return isMobile(page)
    ? (await openMore(page)).locator(".world")
    : page.locator(".strip .world");
}

/** The loot counter; on phones it is in "More" (its text is there closed). */
export const lootCount = (page: Page) =>
  page.locator(isMobile(page) ? ".more-tools b" : ".strip .tools b");

/** The window's tab titles, in order. */
export const tabTitles = (page: Page) =>
  page.locator(".frame .tab [role=tab]").allTextContents();

export const scene = (page: Page) =>
  page.locator(".os").getAttribute("data-scene");
