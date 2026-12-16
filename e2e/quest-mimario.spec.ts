/**
 * Mimario (P-QMI-02/03/04): a question scans forty pages, the matches light
 * up, the page that applies is read; another question cancels the search.
 */
import { expect, ready, record, test } from "./helpers";

const RETRIEVE =
  "retrieve: looking for passages that mean the same thing, not just the same words";
const ANSWER =
  "answer: plain words, with the page number attached so you can check it";

test("asking the shelf runs the whole retrieval", async ({ page }) => {
  await page.goto("/en/quests/mimario");
  await ready(page);
  const pane = page.locator("#pane-mimario");
  const con = pane.locator(".console");
  await expect(pane.locator("canvas.book[role=img]")).toHaveAttribute(
    "aria-label",
    "Pages of a rule book being searched",
  );
  await expect(con).toHaveText("Forty pages, no index.");
  await expect(pane.locator(".lab .note")).toContainText(
    "The pages are drawings.",
  );

  await pane
    .getByRole("button", { name: "How wide is this corridor allowed to be?" })
    .click();
  await expect(con).toHaveText(
    [
      RETRIEVE,
      "found: pages 7, 18, 29",
      "read: page 18 applies to this question",
      ANSWER,
    ].join("\n"),
    { timeout: 8000 },
  );
});

test("another question cancels the running search", async ({ page }) => {
  await page.goto("/en/quests/mimario");
  await ready(page);
  const pane = page.locator("#pane-mimario");
  const con = pane.locator(".console");
  const said = await record(con);
  // the second question 300 ms into the first one's 1.4 s scan
  await pane.evaluate(async (el) => {
    const ask = (q: string) =>
      [...el.querySelectorAll("button")]
        .find((b) => b.textContent === q)
        ?.click();
    ask("How wide is this corridor allowed to be?");
    await new Promise((r) => setTimeout(r, 300));
    ask("Do I need a second staircase?");
  });
  await expect(con).toHaveText(
    [
      RETRIEVE,
      "found: pages 4, 23, 32",
      "read: page 23 applies to this question",
      ANSWER,
    ].join("\n"),
    { timeout: 8000 },
  );
  // nothing from the first search ever turned up
  await page.waitForTimeout(1500);
  expect((await said()).join("\n")).not.toContain("7, 18, 29");
});

test("reduced motion: the search is quick", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/quests/mimario");
  await ready(page);
  const pane = page.locator("#pane-mimario");
  await pane
    .getByRole("button", { name: "May the cat have a window?" })
    .click();
  await expect(pane.locator(".console")).toContainText(
    "read: page 13 applies to this question",
    { timeout: 5000 },
  );
});
