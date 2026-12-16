/** The EN/TR switch goes to the same page in the other language. */
import { expect, ready, test } from "./helpers";

test("switching language keeps the page (static route)", async ({ page }) => {
  await page.goto("/en/about");
  await ready(page);
  const tr = page.locator('.topbar .lang a[hreflang="tr"]');
  await expect(tr).toHaveAttribute("lang", "tr");
  await expect(tr).toHaveAttribute("href", "/tr/about");
  await tr.click();
  await expect(page).toHaveURL(/\/tr\/about$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "tr");
  await expect(page.locator("#pane-about h1")).toHaveText(
    "Product Brain, Developer Hands.",
  );
  await expect(page.locator(".topbar")).toContainText("Hakkımda");
});

test("switching language follows per-language slugs", async ({ page }) => {
  await page.goto("/en/research/talking-to-basil");
  await ready(page);
  const tr = page.locator('.topbar .lang a[hreflang="tr"]');
  await expect(tr).toHaveAttribute("href", "/tr/research/basil-ile-konusmak");
  await tr.click();
  await expect(page).toHaveURL(/\/tr\/research\/basil-ile-konusmak$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "tr");
  const en = page.locator('.topbar .lang a[hreflang="en"]');
  await expect(en).toHaveAttribute("href", "/en/research/talking-to-basil");
});
