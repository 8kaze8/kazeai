/**
 * Fixes from the 20-persona audit: the frame loop stays single after the
 * forges (D-01), touch hints by input (D-08), reduced motion (D-03),
 * focus and tap targets (D-07, D-09), numbers and names in the page's
 * language (A-03, A-10), `man kaze` (B-27), the world meter's hints (E-04),
 * numbered results (B-16) and the talks heading (B-11).
 */
import type { Page } from "@playwright/test";
import {
  expect,
  isMobile,
  ready,
  settled,
  test,
  tool,
  worldMeter,
} from "./helpers";

const input = (page: Page) => page.locator("#term-cmd");
const lastLine = (page: Page) => page.locator(".term-log > p").last();

async function openTerminal(page: Page, path = "/en") {
  await page.goto(path);
  await ready(page);
  await tool(page, 3);
  await expect(input(page)).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(".term-log")).toContainText("KazeOS 2.0");
}

async function run(page: Page, cmd: string) {
  await input(page).fill(cmd);
  await input(page).press("Enter");
  await expect(page.locator(".term.busy")).toHaveCount(0, { timeout: 30_000 });
}

/** requestAnimationFrame calls per second, counted in the page. */
async function rafRate(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const w = window as unknown as { __raf: number };
        w.__raf = 0;
        setTimeout(() => resolve(w.__raf / 2), 2000);
      }),
  );
}

test.describe("D-01: one frame loop", () => {
  test.skip(({ isMobile }) => isMobile, "timing runs once, on desktop");
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __raf: number };
      w.__raf = 0;
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (f) => {
        w.__raf++;
        return raf(f);
      };
    });
  });

  test("Creative Factory: Run the rest leaves ~60 frames a second", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.goto("/en/quests/creative-factory");
    await ready(page);
    const pane = page.locator("#pane-forge");
    await pane.getByRole("button", { name: "Run the rest" }).click();
    await page.waitForTimeout(9000);
    expect(await rafRate(page)).toBeLessThan(75);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1000);
    expect(await rafRate(page)).toBeLessThan(75);
  });

  test("Ad Forge: Forge it leaves ~60 frames a second", async ({ page }) => {
    await page.goto("/en");
    await settled(page);
    await tool(page, 2);
    const pane = page.locator("#pane-adforge");
    await pane.locator(".forge .btn.main").click();
    await expect(pane.locator(".steplog")).toContainText("check:", {
      timeout: 15_000,
    });
    await page.waitForTimeout(1500);
    expect(await rafRate(page)).toBeLessThan(75);
  });
});

test.describe("D-08: the hint follows the input, not the width", () => {
  test.skip(({ isMobile }) => isMobile, "contexts are set up here");

  test("a phone in landscape says tap", async ({ browser }) => {
    test.setTimeout(60_000);
    const ctx = await browser.newContext({
      viewport: { width: 844, height: 390 },
      isMobile: true,
      hasTouch: true,
    });
    const page = await ctx.newPage();
    await openTerminal(page);
    await input(page).fill("love");
    await input(page).press("Enter");
    await expect(page.locator(".show-stop").first()).toContainText(
      "tap to close the drawing",
    );
    await ctx.close();
  });

  test("a narrow window with a mouse says any key", async ({ browser }) => {
    test.setTimeout(60_000);
    const ctx = await browser.newContext({
      viewport: { width: 700, height: 800 },
    });
    const page = await ctx.newPage();
    await openTerminal(page);
    await input(page).fill("donut");
    await input(page).press("Enter");
    await expect(page.locator(".show-stop").first()).toContainText(
      "any key, q or Ctrl+C to stop",
    );
    await ctx.close();
  });
});

test.describe("A-03 / A-10: the page's own words and numbers", () => {
  test("Turkish terminal: toy name and percent sign", async ({ page }) => {
    await openTerminal(page, "/tr");
    await run(page, "laser");
    await expect(lastLine(page)).toHaveText(
      "Oyuncak: lazer. Alba ilgileniyor.",
    );
    await run(page, "yarn");
    await expect(lastLine(page)).toHaveText("Oyuncak: yün. Alba ilgileniyor.");
    await run(page, "walk 50");
    await expect(page.locator(".term-log")).toContainText("🌋] %50");
    await expect(page.locator(".term-log")).not.toContainText("50%");
  });

  test("Turkish LeanBot: a decimal comma", async ({ page }) => {
    await page.goto("/tr/quests/leanbot");
    await ready(page);
    await expect(page.locator("#pane-leanbot .chat.fast .timer")).toHaveText(
      "3,0 sn",
    );
  });

  test("Turkish Ad Forge: the contrast ratio with a comma", async ({
    page,
  }) => {
    await page.goto("/tr");
    await settled(page);
    await tool(page, 2);
    const pane = page.locator("#pane-adforge");
    await pane.locator(".forge .btn.main").click();
    await expect(pane.locator(".steplog")).toHaveText(
      /^kontrol: kontrast \d+,\d:1 (geçti|kaldı), güvenli alan (geçti|kaldı)$/,
      { timeout: 15_000 },
    );
    await expect(pane.locator(".steplog")).toContainText("güvenli alan geçti");
  });

  test("English: the date and man kaze", async ({ page }) => {
    await openTerminal(page);
    await run(page, "man kaze");
    const log = page.locator(".term-log");
    await expect(log).toContainText("Kadir Zeyrek");
    await expect(log).not.toContainText("command not found");
  });
});

test.describe("reduced motion (D-03)", () => {
  test.use({ reducedMotion: "reduce" });
  test("no floating z while Alba sleeps", async ({ page }) => {
    await page.goto("/en");
    await settled(page);
    await page.waitForTimeout(5000);
    const moving = await page.evaluate(
      () =>
        document.getAnimations().filter((a) => {
          const t = (a.effect as KeyframeEffect | null)?.target;
          if (!(t instanceof Element) || !t.classList.contains("puff"))
            return false;
          const k = (a.effect as KeyframeEffect).getKeyframes();
          return new Set(k.map((f) => String(f.transform))).size > 1;
        }).length,
    );
    expect(moving).toBe(0);
    await expect(page.locator(".puff", { hasText: "z" })).toHaveCount(0);
  });
});

test.describe("focus and tap targets (D-07, D-09)", () => {
  test("a window opened from the keyboard shows where focus is", async ({
    page,
  }) => {
    test.skip(isMobile(page), "keyboard");
    await page.goto("/en");
    await ready(page);
    const about = page.locator('.topbar [data-nav="about"]').first();
    await about.focus();
    await page.keyboard.press("Enter");
    const pane = page.locator("#pane-about");
    await expect(pane).toBeFocused();
    expect(await pane.evaluate((e) => getComputedStyle(e).outlineStyle)).toBe(
      "solid",
    );
  });

  test("the tab's close button takes a 44 px tap", async ({ page }) => {
    test.skip(isMobile(page), "phones have the window's own close only");
    await page.goto("/en/about");
    await ready(page);
    const x = page.locator(".frame .tab.on .tx");
    const b = await x.boundingBox();
    if (!b) throw new Error("no close button");
    // 10 px left of the visible ×, and 1 px above the tab
    const hits = await page.evaluate(
      (p) =>
        [
          document.elementFromPoint(p.x - 10, p.y + p.h / 2),
          document.elementFromPoint(p.x + p.w / 2, p.y - 1),
        ]
          .map((e) => e?.closest(".tx") !== null)
          .join(","),
      { x: b.x, y: b.y, w: b.width, h: b.height },
    );
    expect(hits).toBe("true,true");
  });
});

test("a phone window has one close, 44 px, with its word on it", async ({
  page,
}) => {
  test.skip(!isMobile(page), "phones");
  await page.goto("/en/about");
  await ready(page);
  await expect(page.locator(".frame .tx:visible")).toHaveCount(0);
  const x = page.locator(".fr-x");
  await expect(x).toHaveText("Close");
  const b = await x.boundingBox();
  expect(Math.min(b?.width ?? 0, b?.height ?? 0)).toBeGreaterThanOrEqual(44);
  await x.click();
  await expect(page.locator(".frame")).toBeHidden();
});

test("the world meter says what it is and what its buttons do (E-04)", async ({
  page,
}) => {
  await page.goto("/en");
  await ready(page);
  const w = await worldMeter(page);
  await expect(w.locator(".w-label")).toHaveText("World:");
  await expect(
    w.getByRole("button", { name: "Wake the whole world" }),
  ).toHaveAccessibleDescription("Show every floor, toy and secret now");
  await expect(
    w.getByRole("button", { name: "Keep the world asleep" }),
  ).toHaveAttribute("title", "Stop the world from waking up as you play");
});

test("a quest with two results numbers them (B-16)", async ({ page }) => {
  await page.goto("/tr/inventory");
  await ready(page);
  const shelf = page.locator("#pane-inventory .bagx").first();
  await expect(shelf).toContainText("Sonuç 1/2: almak için aç");
  await expect(shelf).toContainText("Sonuç 2/2: almak için aç");
});

test("the CV lists talks under their own heading (B-11)", async ({ page }) => {
  await page.goto("/en/cv");
  await ready(page);
  const pane = page.locator("#pane-cv");
  const heads = await pane.locator("h2").allTextContents();
  const i = heads.indexOf("Talks");
  expect(i).toBeGreaterThan(-1);
  await expect(pane.locator("h2", { hasText: "Talks" })).toBeVisible();
});
