/**
 * The Watchtower (P-QW-02/03): the triage agent sorts the night into jobs,
 * and the dashboard race restarts at true speed.
 */
import { expect, ready, record, test } from "./helpers";

const URL = "/en/quests/watchtower";

test("the triage agent sorts 218 incidents into 16 jobs", async ({ page }) => {
  await page.goto(URL);
  await ready(page);
  const pane = page.locator("#pane-watch");
  const con = pane.locator(".lab .console");
  const btn = pane.getByRole("button", { name: "Send the triage agent" });
  await expect(con).toHaveText("218 unread. 06:58 in the morning.");
  await expect(pane.locator("canvas.curve")).toHaveAttribute(
    "aria-label",
    "218 incidents being sorted into 16 jobs",
  );
  const said = await record(con);
  const busy = await record(pane.locator(".lab .btn.main"), "disabled");
  await btn.click();
  await expect(con).toHaveText("16 jobs. Coffee is still warm.", {
    timeout: 8000,
  });
  expect(await said()).toEqual([
    "218 unread. 06:58 in the morning.",
    "Reading, grouping, removing duplicates…",
    "16 jobs. Coffee is still warm.",
  ]);
  expect(await busy()).toEqual(["false", "true", "false"]);
  const again = pane.getByRole("button", { name: "Have another night" });
  await expect(again).toBeEnabled();
  await again.click();
  await expect(con).toHaveText("218 unread. Again.");
  await expect(btn).toBeVisible();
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
  await pane.getByRole("button", { name: "Triage agent'ını gönder" }).click();
  await expect(pane.locator(".lab .console")).toHaveText(
    "16 iş. Kahve hâlâ sıcak.",
    { timeout: 1000 },
  );
});
