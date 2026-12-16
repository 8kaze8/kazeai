/**
 * The Watchtower (P-DEC-10): the Sentinel runs its rules with its
 * safeguards, and the dashboard race restarts at true speed (P-QW-03).
 */
import { expect, ready, test } from "./helpers";

const URL = "/en/quests/watchtower";

test("the Sentinel reads, decides, logs, acts, and the safeguards hold", async ({
  page,
}) => {
  await page.goto(URL);
  await ready(page);
  const pane = page.locator("#pane-watch");
  const status = pane.locator(".console[role=status]");
  await expect(status).toHaveText("Eight sets live. Nothing read yet.");
  await pane.getByRole("button", { name: "Run the Sentinel" }).click();
  await expect(status).toHaveText(/^09:15 run logged\. Paused: \d+\.$/, {
    timeout: 10_000,
  });
  // the winner a naive rule would pause stays live
  await expect(pane.locator("tr", { hasText: "Set F" })).toContainText(
    "Protected",
  );
  await pane.getByRole("button", { name: "Shadow mode" }).click();
  await pane.getByRole("button", { name: "Run the Sentinel" }).click();
  await expect(status).toContainText("Nothing changed.", { timeout: 10_000 });
  await pane.getByRole("button", { name: "Kill-switch" }).click();
  await pane.getByRole("button", { name: "Run the Sentinel" }).click();
  await expect(status).toContainText("the kill-switch is on", {
    timeout: 10_000,
  });
});

test("race them: both bars restart", async ({ page }) => {
  await page.goto(URL);
  await ready(page);
  const pane = page.locator("#pane-watch");
  const bars = pane.locator(".race i");
  await expect(bars).toHaveCount(2);
  await expect(pane.locator(".race output")).toHaveText(["9 s", "0.7 s"]);
  await pane.getByRole("button", { name: "Race them" }).click();
  await expect(pane.locator(".race i.go")).toHaveCount(2);
  const p = await bars
    .first()
    .evaluate((b) => (b as HTMLElement).style.getPropertyValue("--p"));
  expect(p).toBe("1");
  await pane.getByRole("button", { name: "Race them" }).click();
  await expect(pane.locator(".race i.go")).toHaveCount(2);
});

test("reduced motion and Turkish copy", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tr/quests/watchtower");
  await ready(page);
  const pane = page.locator("#pane-watch");
  await pane.getByRole("button", { name: "Nöbetçiyi çalıştır" }).click();
  await expect(pane.locator(".console[role=status]")).toContainText(
    "turu kaydedildi",
    { timeout: 3000 },
  );
  await expect(pane.locator("tr", { hasText: "F" }).last()).toBeVisible();
});
