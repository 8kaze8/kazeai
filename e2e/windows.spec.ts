/**
 * Window = route: opening, switching and closing tabs change the URL, Back
 * and Forward walk the tabs, app tabs have no URL of their own, the tab
 * limit is 5 (4 on phones), Esc closes and focus goes back to the opener,
 * the tab list is a roving tablist.
 */
import { expect, isMobile, ready, tabTitles, test } from "./helpers";
import type { Page } from "@playwright/test";

const nav = (page: Page, key: string) =>
  page.locator(
    `${isMobile(page) ? ".botnav" : ".topbar nav"} a[data-nav="${key}"]`,
  );
const frame = (page: Page) => page.locator(".frame");
const activeTab = (page: Page) =>
  page.locator('.frame [role=tab][aria-selected="true"]');

test.beforeEach(async ({ page }) => {
  await page.goto("/en");
  await ready(page);
});

test("opening, switching and Back/Forward keep the URL and the tabs in step", async ({
  page,
}) => {
  await nav(page, "about").click();
  await expect(page).toHaveURL(/\/en\/about$/);
  await expect(frame(page)).toBeVisible();
  await expect(activeTab(page)).toHaveAttribute("id", "tab-about");
  await expect(page.locator("#pane-about")).toBeFocused();
  await expect(nav(page, "about")).toHaveAttribute("aria-current", "true");

  await nav(page, "cv").click();
  await expect(page).toHaveURL(/\/en\/cv$/);
  expect(await page.locator(".frame .tab").count()).toBe(2);
  await expect(activeTab(page)).toHaveAttribute("id", "tab-cv");

  await page.locator("#tab-about").click();
  await expect(page).toHaveURL(/\/en\/about$/);
  await expect(activeTab(page)).toHaveAttribute("id", "tab-about");

  await page.goBack();
  await expect(page).toHaveURL(/\/en\/cv$/);
  await expect(activeTab(page)).toHaveAttribute("id", "tab-cv");
  await page.goBack();
  await expect(page).toHaveURL(/\/en\/about$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/en$/);
  await expect(frame(page)).toBeHidden();
  await page.goForward();
  await expect(page).toHaveURL(/\/en\/about$/);
  await expect(frame(page)).toBeVisible();
});

test("closing a tab shows its neighbour and updates the URL; × closes all", async ({
  page,
}) => {
  await nav(page, "about").click();
  await nav(page, "cv").click();
  await expect(page).toHaveURL(/\/en\/cv$/);
  // Close the active tab (mobile: P-DEC-05 keeps the × on the current tab).
  await page.locator(".frame .tab.on .tx").click();
  await expect(page).toHaveURL(/\/en\/about$/);
  expect(await tabTitles(page)).toEqual(["About"]);
  await page.locator(".fr-x").click();
  await expect(frame(page)).toBeHidden();
  await expect(page).toHaveURL(/\/en$/);
});

test("Esc closes the window and focus returns to the opener", async ({
  page,
}) => {
  const opener = nav(page, "contact");
  await opener.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/en\/contact$/);
  await expect(page.locator("#pane-contact")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(frame(page)).toBeHidden();
  await expect(page).toHaveURL(/\/en$/);
  await expect(opener).toBeFocused();
});

test("the tab list is a roving tablist (arrows wrap, Delete closes)", async ({
  page,
}) => {
  await nav(page, "about").click();
  await nav(page, "cv").click();
  await nav(page, "contact").click();
  await page.locator("#tab-contact").focus();
  await expect(page.locator("#tab-contact")).toHaveAttribute("tabindex", "0");
  await expect(page.locator("#tab-about")).toHaveAttribute("tabindex", "-1");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#tab-about")).toBeFocused();
  await expect(page).toHaveURL(/\/en\/about$/);
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("#tab-contact")).toBeFocused();
  await expect(page).toHaveURL(/\/en\/contact$/);
  await page.keyboard.press("Delete");
  expect(await tabTitles(page)).toEqual(["About", "Curriculum vitae"]);
  await expect(page).toHaveURL(/\/en\/cv$/);
});

test("tab limit: 5 on desktop, 4 on phones, the oldest goes", async ({
  page,
}) => {
  // Loot first: on phones the window covers the tool strip (prototype).
  await page.locator(".strip .tools button").nth(4).click();
  await expect(page).toHaveURL(/\/en\/inventory$/);
  await page
    .locator("#pane-inventory a", { hasText: "The Creative Factory" })
    .first() // two of its loot items link there
    .click();
  await expect(page).toHaveURL(/\/en\/quests\/creative-factory$/);
  await nav(page, "about").click();
  await nav(page, "cv").click();
  await expect(page).toHaveURL(/\/en\/cv$/);
  expect(await tabTitles(page)).toHaveLength(4);
  await nav(page, "contact").click(); // the 5th
  await expect(page).toHaveURL(/\/en\/contact$/);
  if (isMobile(page)) {
    expect(await tabTitles(page)).toEqual([
      "The Creative Factory",
      "About",
      "Curriculum vitae",
      "Contact",
    ]);
    return;
  }
  await page.locator("#tab-about").click();
  await page.locator("#pane-about a", { hasText: "Timeline archives" }).click();
  await expect(page).toHaveURL(/\/en\/archives$/);
  expect(await tabTitles(page)).toEqual([
    "The Creative Factory",
    "About",
    "Curriculum vitae",
    "Contact",
    "Timeline archives",
  ]);
});

test("app tabs have no URL: the floor's URL while they are in front", async ({
  page,
}) => {
  await page.locator(".strip .tools button").nth(3).click(); // Terminal
  await expect(activeTab(page)).toHaveAttribute("id", "tab-terminal");
  await expect(page).toHaveURL(/\/en$/);
  await nav(page, "about").click();
  await expect(page).toHaveURL(/\/en\/about$/);
  await page.locator("#tab-terminal").click();
  await expect(activeTab(page)).toHaveAttribute("id", "tab-terminal");
  await expect(page).toHaveURL(/\/en$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/en\/about$/);
  await expect(activeTab(page)).toHaveAttribute("id", "tab-about");
  expect(await tabTitles(page)).toEqual(["Terminal", "About"]);
});

test("the sealed door opens and its files open as tabs", async ({ page }) => {
  await page.goto("/en/quests");
  await ready(page);
  await page.locator('[data-room="friend"] .enter').click();
  await expect(activeTab(page)).toHaveAttribute("id", "tab-friend");
  await page.locator("#pane-friend input").fill("  Mellon! ");
  await page.keyboard.press("Enter");
  await expect(
    page.locator("#pane-friend h2", { hasText: "Well met." }),
  ).toBeFocused();
  await expect(page.locator(".toast")).toContainText("Alba’s Trust");
  await page
    .locator("#pane-friend button", { hasText: "alba.personnel" })
    .click();
  await expect(activeTab(page)).toHaveAttribute("id", "tab-alba");
  await page.locator("#tab-friend").click();
  await page
    .locator("#pane-friend a", { hasText: "a page that is not here" })
    .click();
  await expect(page).toHaveURL(/\/en\/404$/);
  await expect(page.locator("#pane-404 h1")).toHaveText(
    "404. You shall not pass.",
  );
});

test("reduced motion: no paw, the window just appears and goes", async ({
  browser,
}) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/en");
  await ready(page);
  await page.locator(".strip .tools button").nth(4).click();
  await expect(frame(page)).toBeVisible();
  await expect(page.locator(".frame .arm")).toHaveCount(0);
  await expect(frame(page)).not.toHaveClass(/paw-in/);
  await page.keyboard.press("Escape");
  await expect(frame(page)).toBeHidden({ timeout: 300 });
  await ctx.close();
});

test("with motion, Alba's paw pushes a new window in", async ({ page }) => {
  // The arm lives ~920 ms. Record it with an observer set up before the
  // click, so a slow test runner can't miss it (the assertion stays strict:
  // the arm and the paw-in class must appear, then the arm must go).
  await page.evaluate(() => {
    const seen = { arm: false, pawIn: false };
    Object.assign(window, { __paw: seen });
    new MutationObserver(() => {
      if (document.querySelector(".frame .arm")) seen.arm = true;
      if (document.querySelector(".frame.paw-in")) seen.pawIn = true;
    }).observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class"],
    });
  });
  await page.locator(".strip .tools button").nth(4).click();
  await expect(frame(page)).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { __paw: object }).__paw),
    )
    .toEqual({ arm: true, pawIn: true });
  await expect(page.locator(".frame .arm")).toHaveCount(0, { timeout: 3000 });
});
