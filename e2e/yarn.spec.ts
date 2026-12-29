/**
 * The yarn beside a post (features/research/ui/EdgeYarn). Its post is a
 * draft, so this runs on a CONTENT_PREVIEW_DRAFTS=1 build and skips otherwise.
 */
import type { Page } from "@playwright/test";
import { expect, isMobile, test } from "./helpers";

const POST = "/tr/research/creative-technology-trendleri-2026";

const yarn = (page: Page) => page.locator("[data-yarn]");
const ball = (page: Page) => page.getByRole("button", { name: "Yumakla oyna" });

async function open(page: Page) {
  const res = await page.goto(POST);
  test.skip(res?.status() !== 200, "needs CONTENT_PREVIEW_DRAFTS=1");
  await expect(yarn(page)).toBeAttached({ timeout: 15_000 });
}

/** The pane scrolled so far down the text, 0…1; a moment to be read. */
async function readTo(page: Page, part: number) {
  await page.locator(".pane:has(article.read)").evaluate((pane, p) => {
    const prose = pane.querySelector(".prose");
    if (!prose) return;
    const r = prose.getBoundingClientRect();
    const top = r.top - pane.getBoundingClientRect().top + pane.scrollTop;
    pane.scrollTop = top + (r.height + 60) * p - pane.clientHeight;
  }, part);
}

const picture = (page: Page) =>
  yarn(page)
    .locator("canvas")
    .evaluate((c) => (c instanceof HTMLCanvasElement ? c.toDataURL() : ""));

/** Lines of the article the yarn's box touches. */
const covered = (page: Page) =>
  page.evaluate(() => {
    const y = document.querySelector("[data-yarn]")?.getBoundingClientRect();
    const article = document.querySelector("article.read");
    if (!y || !article) return ["missing"];
    const out: string[] = [];
    const walk = document.createTreeWalker(article, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement;
      if (!n.textContent?.trim() || !el?.checkVisibility()) continue;
      if (el.closest("[data-yarn], .toc")) continue;
      const r = document.createRange();
      r.selectNodeContents(n);
      for (const q of r.getClientRects()) {
        if (
          q.left < y.right &&
          q.right > y.left &&
          q.top < y.bottom &&
          q.bottom > y.top
        )
          out.push(n.textContent.trim().slice(0, 40));
      }
    }
    return out;
  });

test("the yarn covers no text and moves none", async ({ page }) => {
  await open(page);
  const top = () =>
    page.evaluate(() => {
      const y = (s: string) =>
        document.querySelector(s)?.getBoundingClientRect().top ?? 0;
      return [y(".r-title"), y(".prose"), y(".fin")];
    });
  const withIt = await top();
  await yarn(page).evaluate((el) => (el.style.display = "none"));
  expect(await top()).toEqual(withIt);
  await yarn(page).evaluate((el) => (el.style.display = ""));
  for (let p = 0; p <= 1; p += 0.1) {
    await readTo(page, p);
    await page.waitForTimeout(80);
    expect(await covered(page)).toEqual([]);
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBe(0);
});

test("reading lets the thread out; Alba has the ball at the end", async ({
  page,
}) => {
  await open(page);
  const start = await picture(page);
  for (let p = 0.05; p < 1; p += 0.08) {
    await readTo(page, p);
    await page.waitForTimeout(1000);
  }
  await readTo(page, 1);
  await page.waitForTimeout(1200);
  await expect(yarn(page)).toBeInViewport();
  const end = await picture(page);
  expect(end).not.toBe(start);
  // still until touched
  await page.waitForTimeout(500);
  expect(await picture(page)).toBe(end);
});

/** Does `act` move the picture? Every frame counts: a hop passes its start. */
async function moves(page: Page, act: () => Promise<void>) {
  const seen = yarn(page)
    .locator("canvas")
    .evaluate(
      (c) =>
        new Promise<number>((done) => {
          if (!(c instanceof HTMLCanvasElement)) return done(0);
          const all = new Set<string>();
          const end = performance.now() + 2000;
          const look = () => {
            all.add(c.toDataURL());
            if (performance.now() < end) requestAnimationFrame(look);
            else done(all.size);
          };
          look();
        }),
    );
  await act();
  return seen;
}

test("a tap, a key and a pull each play briefly, then it rests", async ({
  page,
}) => {
  await open(page);
  await readTo(page, 0.35);
  await ball(page).scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  expect(await moves(page, async () => {})).toBe(1);

  const tap = () => (isMobile(page) ? ball(page).tap() : ball(page).click());
  expect(await moves(page, tap)).toBeGreaterThan(5);
  expect(await moves(page, async () => {})).toBe(1);

  const pull = async () => {
    const box = await ball(page).boundingBox();
    if (!box) throw new Error("no ball");
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 30, y + 30, { steps: 5 });
    await page.mouse.up();
  };
  expect(await moves(page, pull)).toBeGreaterThan(5);
  expect(await moves(page, async () => {})).toBe(1);

  await ball(page).focus();
  expect(await moves(page, () => page.keyboard.press("Enter"))).toBeGreaterThan(
    5,
  );
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Yumağı gizle" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  expect(
    await page.evaluate(() => !document.activeElement?.closest("[data-yarn]")),
  ).toBe(true);
});

test("one tap hides it, a reload remembers, and it comes back", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Yumağı gizle" }).click();
  await expect(yarn(page)).toHaveCount(0);
  const show = page.getByRole("button", { name: "Yumağı göster" });
  await expect(show).toBeFocused();
  await page.reload();
  await expect(show).toBeAttached({ timeout: 15_000 });
  await expect(yarn(page)).toHaveCount(0);
  await show.click();
  await expect(yarn(page)).toBeAttached();
  await page.reload();
  await expect(yarn(page)).toBeAttached({ timeout: 15_000 });
});

test("reduced motion: a tap changes the picture once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await ball(page).scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const rest = await picture(page);
  await ball(page).click();
  const after = await picture(page);
  expect(after).not.toBe(rest);
  await page.waitForTimeout(300);
  expect(await picture(page)).toBe(after);
});

test("no other post has it", async ({ page }) => {
  await page.goto("/tr/research/claude-code-hook-yapay-zeka-kod-inceleme");
  await expect(page.locator("article.read")).toBeAttached();
  await page.waitForLoadState("networkidle");
  await expect(yarn(page)).toHaveCount(0);
});
