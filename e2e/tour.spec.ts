/**
 * Alba's tour offer is made once per visitor: on the first visit only.
 * Ignoring it (or leaving) counts as an answer, so a reload never asks again.
 */
import { expect, ready, test } from "./helpers";

// This spec is about the offer: no pre-declined save.
test.use({
  noTour: async ({ page }, run) => {
    void page;
    await run();
  },
});

test("the tour is offered on the first visit only, even if ignored", async ({
  page,
}) => {
  await page.goto("/en");
  await ready(page);
  const offer = page.locator('.tour[data-phase="offer"]');
  await expect(offer).toBeVisible({ timeout: 15_000 });
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem("kazeos:game") ?? "{}").state?.tour,
  );
  expect(saved).toBe("declined");

  await page.reload();
  await ready(page);
  await page.waitForTimeout(8_000);
  await expect(offer).toHaveCount(0);
});
