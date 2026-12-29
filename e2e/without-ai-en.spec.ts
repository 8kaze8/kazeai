import { WORK_IDS, WORKS } from "../src/features/research/model/withoutAi";
import { gameText } from "../src/features/research/model/withoutAiText";
import { expect, test } from "./helpers";

/** The English twin of the creative-tech trends post: the game speaks
 *  English and the two commands run. The game itself: without-ai.spec.ts.
 *  A draft: needs a build with CONTENT_PREVIEW_DRAFTS=1. */
const POST = "/en/research/creative-tech-trends-2026";
const { copy, outcomes, works } = gameText("en");

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "kazeos.consent",
      JSON.stringify({
        v: 1,
        choice: "rejected",
        at: new Date().toISOString(),
      }),
    ),
  );
  const res = await page.goto(POST);
  test.skip(res?.status() === 404, "built without drafts");
});

test("the game is in English, beside the text and in the last chapter", async ({
  page,
}) => {
  for (const id of WORK_IDS) {
    const note = page.locator("figure", {
      has: page.locator(`[data-work=${id}]`),
    });
    const last = page.locator("li", {
      has: page.locator(`[data-work=${id}]`),
    });
    await expect(note).toContainText(works[id].name);
    await expect(note).toContainText(copy.cue);
    if (id === "phone") await expect(note).toContainText("HELLO");
    await expect(last).toContainText(copy.cueShort);
    await note.getByRole("button", { name: copy.pull }).click();
    await expect(note).toContainText(works[id].left);
    await expect(last).toContainText(outcomes[WORKS[id].outcome]);
  }
  for (const answer of Object.values(outcomes))
    await expect(
      page.locator("summary").getByText(answer, { exact: true }),
    ).toBeVisible();
});

test("a guess opens its answer", async ({ page }) => {
  await page.locator("summary", { hasText: "Karen's phone" }).click();
  await expect(page.getByText("Very close.")).toBeVisible();
});

test("both languages are one post", async ({ page }) => {
  await expect(
    page.locator('link[rel=alternate][hreflang="tr"]'),
  ).toHaveAttribute(
    "href",
    /\/tr\/research\/creative-technology-trendleri-2026$/,
  );
});

test("donut spins in the terminal", async ({ page }) => {
  await page.locator('button.cmd[data-run="donut"]').click();
  await expect(page.locator(".show-stop").first()).toBeVisible({
    timeout: 20_000,
  });
});

test("open mcp opens the quest with the five servers", async ({ page }) => {
  await page.locator('button.cmd[data-run="open mcp"]').click();
  await expect(page).toHaveURL(/\/en\/quests\/summoning-circle$/, {
    timeout: 20_000,
  });
});
