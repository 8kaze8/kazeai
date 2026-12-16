/**
 * The seven quests added in December 2026 (P-DEC-10): every room opens its
 * window in both languages with its facts, its loot and a working demo,
 * and nothing spills sideways on a phone.
 */
import { expect, ready, test } from "./helpers";

const ADDED = [
  {
    key: "catapult",
    slug: "cadapult",
    loot: "Siege Engine of Seventy Thousand",
  },
  { key: "scrying", slug: "scrying-pool", loot: "Seeing Stone" },
  { key: "babel", slug: "babel-gate", loot: "Tongue of Many Lands" },
  { key: "night", slug: "night-watch", loot: "Lantern of the Night Shift" },
  { key: "treasury", slug: "treasury", loot: "Ledger of the Phantom Coin" },
  {
    key: "workshop",
    slug: "artificers-workshop",
    loot: "Gauntlets of the Artificer",
  },
  { key: "guild", slug: "guild-hall", loot: "Seal of the Guild" },
] as const;

for (const q of ADDED) {
  test(`${q.key}: the room opens its window, loot and demo`, async ({
    page,
  }) => {
    await page.goto("/en/quests");
    await ready(page);
    const room = page.locator(`[data-room="${q.key}"]`);
    await expect(room.locator(".art")).toBeAttached();
    await room.locator(".enter").click();
    await expect(page).toHaveURL(new RegExp(`/en/quests/${q.slug}$`));
    const pane = page.locator(`#pane-${q.key}`);
    await expect(pane.locator("dl").first()).toBeVisible();
    await expect(page.locator(".toast")).toContainText(q.loot);
    // the demo loaded: a button of its own (not the bonus die's) to press
    const button = pane.locator(":not(.roll) > button:not([disabled])").first();
    await expect(button).toBeVisible({ timeout: 10_000 });
    await button.click();
    expect(
      await page.evaluate(() => {
        const d = document.documentElement;
        return d.scrollWidth - d.clientWidth;
      }),
    ).toBeLessThanOrEqual(0);
  });

  test(`${q.key}: the Turkish window is Turkish`, async ({ page }) => {
    await page.goto(`/tr/quests/${q.slug}`);
    await ready(page);
    const pane = page.locator(`#pane-${q.key}`);
    await expect(pane.locator("dl").first()).toBeVisible();
    await expect(pane.locator("dt").first()).toBeVisible();
    await expect(pane).toContainText(/Kayıtlarda|Kullanılanlar|NativeMinds\./);
  });
}
