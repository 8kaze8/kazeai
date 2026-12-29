import type { Page } from "@playwright/test";
import {
  GAME_COPY,
  OUTCOMES,
  WORK_IDS,
  WORKS,
} from "../src/features/research/model/withoutAi";
import { expect, test } from "./helpers";

/** The drawings in the creative-tech trends post, and its two commands. */
const POST = "/tr/research/creative-technology-trendleri-2026";

async function open(page: Page) {
  // The banner has its own spec; here it would only be in the way.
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
  expect(res?.status()).toBe(200);
}
const beside = (page: Page, id: string) =>
  page.locator(`figure [data-work=${id}]`);
const inRow = (page: Page, id: string) => page.locator(`li [data-work=${id}]`);

for (const width of [320, 390, 1100, 1280, 1440]) {
  test(`${width}px: no overflow, nothing on top of the text`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await open(page);
    await expect(beside(page, "film")).toBeEnabled();
    for (const d of await page.locator(".prose details").all())
      await d.locator("summary").click();
    for (const pulled of [false, true]) {
      if (pulled) for (const id of WORK_IDS) await beside(page, id).click();
      const r = await page.evaluate(() => {
        const pane = document.querySelector(".pane:has(article.read)")!;
        const clip = pane.getBoundingClientRect();
        const notes = [
          ...document.querySelectorAll(".prose figure:has([data-work])"),
        ];
        const hits: string[] = [];
        // Line by line: a paragraph's own box runs on under a float.
        const texts = [
          ...document.querySelectorAll(
            ".prose :is(p, h2, li, summary, td, th), article.read header, .fin, .toc",
          ),
        ].filter((e) => !e.closest("figure:has([data-work])"));
        const boxes = texts.flatMap((e) => {
          const range = document.createRange();
          range.selectNodeContents(e);
          return [...range.getClientRects()];
        });
        const details = [...document.querySelectorAll(".prose details")];
        boxes.push(...details.map((d) => d.getBoundingClientRect()));
        for (const n of notes) {
          const a = n.getBoundingClientRect();
          if (a.left < clip.left || a.right > clip.right) hits.push("outside");
          for (const b of boxes)
            if (
              a.left < b.right - 1 &&
              b.left < a.right - 1 &&
              a.top < b.bottom - 1 &&
              b.top < a.bottom - 1 &&
              // the contents stick to the window while the text scrolls
              getComputedStyle(n).float === "right"
            )
              hits.push(`${n.getAttribute("aria-label")} ${b.left},${b.top}`);
        }
        const small = [
          ...document.querySelectorAll(
            ".prose [data-work], .prose figure > button",
          ),
        ].filter((b) => b.getBoundingClientRect().height < 44).length;
        return {
          notes: notes.length,
          hits,
          small,
          page: document.documentElement.scrollWidth - innerWidth,
          pane: pane.scrollWidth - pane.clientWidth,
        };
      });
      expect(r).toEqual({ notes: 5, hits: [], small: 0, page: 0, pane: 0 });
    }
  });
}

test("a drag pulls the part off; a short one lets it spring back", async ({
  page,
}) => {
  await open(page);
  const film = beside(page, "film");
  await expect(film).toBeEnabled();
  await film.scrollIntoViewIfNeeded();
  const drag = async (dx: number) => {
    const b = (await film.boundingBox())!;
    const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y, { steps: 4 });
    await page.mouse.up();
  };
  await drag(14);
  await expect(film).toHaveAttribute("aria-pressed", "false");
  await drag(60);
  await expect(film).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(WORKS.film.left)).toBeVisible();
  // The last chapter shows it as it was left.
  await expect(inRow(page, "film")).toHaveAttribute("aria-pressed", "true");
  await expect(inRow(page, "phone")).toHaveAttribute("aria-pressed", "false");
});

test("Enter pulls it off and puts it back; Tab moves on", async ({ page }) => {
  await open(page);
  const robot = beside(page, "robot");
  await expect(robot).toBeEnabled();
  await robot.focus();
  await page.keyboard.press("Enter");
  await expect(robot).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Enter");
  await expect(robot).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Tab");
  await expect(robot).not.toBeFocused();
});

test("the last chapter: the rest come off there, in the post's own words", async ({
  page,
}) => {
  await open(page);
  await expect(inRow(page, "film")).toBeEnabled();
  for (const id of WORK_IDS) {
    await inRow(page, id).click();
    await expect(
      page.locator("li", { has: page.locator(`[data-work=${id}]`) }),
    ).toContainText(OUTCOMES[WORKS[id].outcome]);
  }
  for (const answer of Object.values(OUTCOMES))
    await expect(
      page.locator("summary").getByText(answer, { exact: true }),
    ).toBeVisible();
});

test("hidden with one tap, remembered, back from the end", async ({ page }) => {
  await open(page);
  await beside(page, "site").scrollIntoViewIfNeeded();
  const text = page.getByText("Yapay zekâya Blender ya da three.js");
  const hide = page.locator("figure", {
    has: page.locator("[data-work=site]"),
  });
  await hide.getByRole("button", { name: GAME_COPY.hide }).click();
  await expect(page.locator("[data-work]")).toHaveCount(0);
  await expect(text).toBeInViewport();
  await page.reload();
  const show = page.getByRole("button", { name: GAME_COPY.show });
  await expect(show).toHaveCount(1);
  await expect(page.locator("[data-work]")).toHaveCount(0);
  await show.click();
  await expect(page.locator("[data-work]")).toHaveCount(10);
  await expect(show).toHaveCount(0);
});

test("nothing moves until touched, nor under reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const film = beside(page, "film");
  await expect(film).toBeEnabled();
  const running = () =>
    film.evaluate((b) => b.getAnimations({ subtree: true }).length);
  expect(await running()).toBe(0);
  await film.click();
  await expect(film).toHaveAttribute("aria-pressed", "true");
  expect(await running()).toBe(0);
});

test("donut spins in the terminal", async ({ page }) => {
  await open(page);
  await page.locator('button.cmd[data-run="donut"]').click();
  await expect(page.locator(".show-stop").first()).toBeVisible({
    timeout: 20_000,
  });
});

test("open mcp opens the quest with the five servers", async ({ page }) => {
  await open(page);
  await page.locator('button.cmd[data-run="open mcp"]').click();
  await expect(page).toHaveURL(/\/tr\/quests\/summoning-circle$/, {
    timeout: 20_000,
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the post is whole and the drawings are plain pictures", async ({
    page,
  }) => {
    const res = await page.goto(POST);
    expect(res?.status()).toBe(200);
    await expect(page.locator(".prose h2")).toHaveCount(12);
    await expect(page.locator("[data-work]")).toHaveCount(10);
    await expect(page.locator("[data-work]:enabled")).toHaveCount(0);
    await expect(page.locator(".prose")).toContainText(
      "ikinci cümleye kalabilir",
    );
    await expect(page.locator(".prose")).not.toContainText(GAME_COPY.cueShort);
  });
});

for (const [width, height, least] of [
  [320, 568, 330],
  [390, 844, 560],
] as const) {
  test(`${width}×${height}: a drawing, its name and what is left fit under the chapter line`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    for (const id of WORK_IDS) {
      const art = beside(page, id);
      await expect(art).toBeEnabled();
      const note = page.locator(`figure:has([data-work=${id}])`);
      await note.evaluate((e) => e.scrollIntoView({ block: "start" }));
      await art.click();
      await expect(note.getByText(WORKS[id].left)).toBeVisible();
      // A click may scroll by itself (a retry): measure from the same place.
      await note.evaluate((e) => e.scrollIntoView({ block: "start" }));
      const room = await note.evaluate((e) => {
        const pane = e.closest(".pane")!.getBoundingClientRect();
        const line = document.querySelector(".toc")!.getBoundingClientRect();
        const [name, left] = e.querySelectorAll("p");
        return {
          area: pane.bottom - line.bottom,
          above:
            e.querySelector("button")!.getBoundingClientRect().top -
            line.bottom,
          named: !!name?.textContent,
          below: pane.bottom - left!.getBoundingClientRect().bottom,
        };
      });
      expect(room.area).toBeGreaterThanOrEqual(least);
      expect(room.above).toBeGreaterThanOrEqual(0);
      expect(room.named).toBe(true);
      expect(room.below).toBeGreaterThanOrEqual(0);
    }
    // One column at the end: no drawing is left over in a row.
    const lefts = await page
      .locator("li [data-work]")
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().left));
    expect(new Set(lefts.map(Math.round)).size).toBe(1);
  });
}
