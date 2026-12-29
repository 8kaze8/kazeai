/**
 * The small games inside posts (`:::play`): every published post that has
 * one is played by keyboard on the desktop and by touch on the phone, and
 * reads as text without JavaScript. Runs against supabase/seed/posts.json.
 */
import posts from "../supabase/seed/posts.json" with { type: "json" };
import { expect, isMobile, ready, test } from "./helpers";

const played = posts
  .filter((p) => p.translations.en.bodyMd.includes(":::play{"))
  .flatMap((p) => [
    `/en/research/${p.translations.en.slug}`,
    `/tr/research/${p.translations.tr.slug}`,
  ]);

for (const url of played) {
  test(`${url}: the game plays to its end`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(url);
    await ready(page);
    const game = page.locator("article.read .play");
    await expect(game).toHaveCount(1);
    const mobile = isMobile(page);
    const press = async (b: ReturnType<typeof game.locator>) => {
      if (mobile) return b.tap();
      await b.focus();
      await page.keyboard.press("Enter");
    };

    const range = game.locator("input[type=range]");
    const list = game.locator(".play-list button");
    const bin = game.locator(".play-bins button").first();
    const n = await list.count();
    if (await range.count()) {
      await range.focus();
      await page.keyboard.press("End");
      await expect(game.locator('[data-mark="wrong"]')).toHaveCount(0);
    } else if (n > 0) {
      for (let round = 0; round < n; round++) {
        for (const b of await list.all()) {
          if ((await b.getAttribute("aria-disabled")) !== "true") {
            await press(b);
          }
        }
      }
      await expect(game.locator('[data-mark="right"]')).not.toHaveCount(0);
      await expect(game.locator(".play-say")).not.toBeEmpty();
    } else {
      for (let i = 0; i < 12; i++) {
        if ((await bin.getAttribute("aria-disabled")) === "true") break;
        await press(bin);
      }
      await expect(bin).toHaveAttribute("aria-disabled", "true");
    }

    const again = game.locator(".play-foot button").first();
    await press(again);
    await expect(again).toBeFocused();
    const text = game.locator(".play-text");
    await expect(text).toBeHidden();
    await press(game.locator(".play-foot button").last());
    await expect(text).toBeVisible();

    for (const b of await game.locator("button, input").all()) {
      expect((await b.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
    ).toBe(0);
    expect(errors).toEqual([]);
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the answers are there as text, the buttons are not", async ({
    page,
  }) => {
    await page.goto(played[0] ?? "");
    const game = page.locator("article.read .play").first();
    await expect(game.locator(".play-text")).toBeVisible();
    await expect(game.locator(".play-ui")).toBeHidden();
  });
});
