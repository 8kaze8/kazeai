/**
 * Medi AI (P-QME-02/03): one slider through a 48-hour ideathon; the sky
 * and the caption follow the hour, "Play the 48 hours" runs it.
 */
import type { Page } from "@playwright/test";
import { expect, ready, test } from "./helpers";

const label = (page: Page) => page.locator("#pane-medi label[for=medi-hr]");

test("the slider sets the hour, the sky and the caption", async ({ page }) => {
  await page.goto("/en/quests/medi-ai");
  await ready(page);
  const pane = page.locator("#pane-medi");
  const say = pane.locator(".lab [role=status]");
  await expect(pane.locator("canvas.sky48[role=img]")).toBeVisible();
  await expect(label(page)).toHaveText("Hour 0 of 48");
  await expect(say).toHaveText(
    "Hour 0. A theme, a team and a very clean whiteboard.",
  );
  const sky = () =>
    pane
      .locator("canvas.sky48")
      .evaluate((c: HTMLCanvasElement) =>
        Array.from(
          c.getContext("2d")?.getImageData(2, 2, 1, 1).data ?? [],
        ).join(","),
      );
  const day = await sky();

  await pane.locator("#medi-hr").fill("28");
  await expect(label(page)).toHaveText("Hour 28 of 48");
  await expect(label(page).locator("b")).toHaveText("28");
  await expect(say).toHaveText(
    "Somebody says “what if we pivot”. Nobody makes eye contact.",
  );
  // hour 28 is 13:00 on day two; hour 15 is midnight
  await pane.locator("#medi-hr").fill("15");
  await expect(say).toHaveText("First version of the idea. It does too much.");
  expect(await sky()).not.toBe(day);
  expect(await sky()).toBe("13,28,28,255");
});

test("Play the 48 hours runs at 240 ms an hour", async ({ page }) => {
  await page.goto("/en/quests/medi-ai");
  await ready(page);
  const pane = page.locator("#pane-medi");
  await pane.locator("#medi-hr").fill("30");
  // measured in the page: 1.2 s of playback from hour 0 is about 5 hours
  const h = await pane.evaluate(async (el) => {
    [...el.querySelectorAll("button")]
      .find((b) => b.textContent === "Play the 48 hours")
      ?.click();
    await new Promise((r) => setTimeout(r, 1200));
    return Number(el.querySelector("label[for=medi-hr] b")?.textContent);
  });
  expect(h).toBeGreaterThanOrEqual(2);
  expect(h).toBeLessThanOrEqual(6);
  // moving the slider stops the playback
  await pane.locator("#medi-hr").fill("40");
  await page.waitForTimeout(600);
  await expect(label(page)).toHaveText("Hour 40 of 48");
});

test("reduced motion: the 48 hours play fast to hour 48", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/quests/medi-ai");
  await ready(page);
  const pane = page.locator("#pane-medi");
  await pane.getByRole("button", { name: "Play the 48 hours" }).click();
  await expect(label(page)).toHaveText("Hour 48 of 48", { timeout: 4000 });
  await expect(pane.locator(".lab [role=status]")).toHaveText(
    "Hour 48. Hands off the keyboard.",
  );
});

test("Turkish slider label", async ({ page }) => {
  await page.goto("/tr/quests/medi-ai");
  await ready(page);
  await expect(label(page)).toHaveText("Saat 0 / 48");
  await page.locator("#pane-medi #medi-hr").fill("6");
  await expect(page.locator("#pane-medi .lab [role=status]")).toHaveText(
    "Beyaz tahta artık temiz değil.",
  );
});
