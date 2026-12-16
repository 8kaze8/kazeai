/**
 * Progress lives in the browser (P-DEC-03): loot, world level and the door
 * survive a reload; "Reset progress" forgets them.
 */
import { expect, ready, test } from "./helpers";

test("loot and the world level persist across reloads and reset clears them", async ({
  page,
}) => {
  await page.goto("/en/quests/watchtower");
  await ready(page);
  const counter = page.locator(".strip .tools b");
  await expect(counter).toHaveText("2/18"); // Boots of Haste + Ward
  await expect(page.locator(".toast")).toContainText("Boots of Haste");
  const pip = page.locator(".world .pips i.on").first();
  await expect(pip).toBeAttached({ timeout: 5000 });

  await page.reload();
  await ready(page);
  await expect(counter).toHaveText("2/18");
  await expect(page.locator(".world .pips i.on").first()).toBeAttached();

  await page.goto("/en/inventory");
  await ready(page);
  await expect(page.locator("#pane-inventory .lead")).toContainText("2 of 18");
  await expect(page.locator("#pane-inventory .bagx .got")).toHaveCount(2);
  await page.locator(".reset button", { hasText: "Reset progress" }).click();
  await page
    .locator(".reset button", { hasText: "Yes, forget everything" })
    .click();
  await expect(page.locator(".reset [role=status]")).toHaveText(
    "Progress reset. The world is asleep again.",
  );
  await expect(counter).toHaveText("0/18");
  await expect(page.locator("#pane-inventory .bagx .got")).toHaveCount(0);
  await expect(page.locator(".world .pips i.on")).toHaveCount(0);

  await page.reload();
  await ready(page);
  await expect(counter).toHaveText("0/18");
  await expect(page.locator("#pane-inventory .bagx .got")).toHaveCount(0);
});

test("the sealed door stays open after a reload", async ({ page }) => {
  await page.goto("/en/quests");
  await ready(page);
  await page.locator('[data-room="friend"] .enter').click();
  await page
    .locator("#pane-friend button", { hasText: "Just push the door" })
    .click();
  await expect(page.locator("#pane-friend h2")).toHaveText("Well met.");
  await page.reload();
  await ready(page);
  await page.locator('[data-room="friend"] .enter').click();
  await expect(page.locator("#pane-friend h2")).toHaveText("Well met.");
});
