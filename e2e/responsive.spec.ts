/** No horizontal overflow anywhere, and the shell has no console errors. */
import { expect, ready, test } from "./helpers";

const PAGES = [
  "/en",
  "/tr",
  "/en/quests",
  "/en/research",
  "/en/about",
  "/tr/cv",
  "/en/contact",
  "/tr/archives",
  "/en/inventory",
  "/tr/quests/creative-factory",
  "/en/research/ai-coding-agent-guardrails-hooks-code-review",
  "/tr/research/claude-code-hook-yapay-zeka-kod-inceleme",
  "/tr/nope",
];

for (const path of PAGES) {
  test(`${path}: no horizontal overflow`, async ({ page }) => {
    await page.goto(path);
    await ready(page);
    const [vw, sw] = await page.evaluate(() => [
      innerWidth,
      document.documentElement.scrollWidth,
    ]);
    expect(sw).toBe(vw);
  });
}

test("roof, dungeon and lab fit too", async ({ page }) => {
  await page.goto("/en");
  await ready(page);
  for (const i of [0, 2, 3]) {
    await page.locator(".lift button").nth(i).click();
    await page.waitForTimeout(900);
    const [vw, sw] = await page.evaluate(() => [
      innerWidth,
      document.documentElement.scrollWidth,
    ]);
    expect(sw).toBe(vw);
  }
});

test("reduced motion: the boot walk is gone at once", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/en");
  await expect(page.locator(".md-boot")).toHaveCount(0, { timeout: 1500 });
  await ctx.close();
});
