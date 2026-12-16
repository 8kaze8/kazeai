/**
 * Casper (P-DEC-14): his constellation on the Roof (a real button, the
 * line it shows, the curio), Alba's quiet company, and the `casper`
 * command: the drawing, the line, a short while of listening, its alias,
 * reduced motion and Turkish. Desktop and phone.
 */
import type { Locator, Page } from "@playwright/test";
import { expect, recordToasts, scene, settled, test } from "./helpers";

const counter = (page: Page) => page.locator(".strip .tools b");
const stars = (page: Page) => page.locator(".casper-btn");
const caption = (page: Page) => page.locator(".casper-cap");
const input = (page: Page) => page.locator("#term-cmd");
const logP = (page: Page) => page.locator(".term-log > p");
const lastLine = (page: Page) => logP(page).last();

const REPLIES = [
  "Mrrp.",
  "Mm-hm.",
  "Mrrr?",
  "Mrrrow.",
  "…mrr.",
  "Mrrp? Mrr.",
  "Prrrrrr.",
];

test.beforeEach(() => test.setTimeout(90_000));

const savedLoot = (page: Page) =>
  page.evaluate(() => {
    const raw = localStorage.getItem("kazeos:game");
    const s = raw ? (JSON.parse(raw) as { state?: { loot?: string[] } }) : {};
    return s.state?.loot ?? [];
  });

async function toRoof(page: Page) {
  await page.locator(".lift button").first().click();
  await expect.poll(() => scene(page)).toBe("0");
  await expect(stars(page)).toBeVisible();
}

async function openTerminal(page: Page) {
  await page.locator(".strip .tools button").nth(3).click();
  await expect(input(page)).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(".term-log")).toContainText("KazeOS 2.0");
}

/** Types a line and waits until the terminal is idle again. */
async function type(page: Page, line: string) {
  await input(page).fill(line);
  await input(page).press("Enter");
  await expect(page.locator(".term.busy")).toHaveCount(0, {
    timeout: 15_000,
  });
}

const opacity = (loc: Locator) =>
  loc.evaluate((el) => Number(getComputedStyle(el).opacity));

type Box = { x: number; y: number; width: number; height: number };
const overlaps = (a: Box | null, b: Box | null) =>
  !!a &&
  !!b &&
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;

test.describe("the constellation on the Roof", () => {
  test("a quiet button: lines on a closer look, his line, the curio once", async ({
    page,
  }) => {
    await page.goto("/en");
    await settled(page);
    const toasts = await recordToasts(page);
    await toRoof(page);
    await expect(counter(page)).toHaveText("0/27");

    const btn = page.getByRole("button", { name: "A cat among the stars" });
    await expect(btn).toBeVisible();
    const box = await btn.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    // just stars among stars until looked at
    const lines = btn.locator("path");
    expect(await opacity(lines)).toBe(0);
    await expect(caption(page)).toHaveText("");
    await expect(caption(page)).toHaveAttribute("role", "status");

    // keyboard: focusable, visibly, and the lines come in
    await btn.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(btn).toBeFocused();
    await expect
      .poll(() => btn.evaluate((el) => el.matches(":focus-visible")))
      .toBe(true);
    await expect.poll(() => opacity(lines)).toBeGreaterThan(0.5);
    await btn.blur();
    await expect.poll(() => opacity(lines)).toBe(0);

    // a press: the line, the curio, the counter
    await btn.click();
    await expect(caption(page)).toHaveText("Casper, my dear friend.");
    await expect.poll(() => opacity(caption(page))).toBe(1);
    await expect.poll(toasts).toContain("Casper's Star");
    await expect(counter(page)).toHaveText("1/27");
    expect(await savedLoot(page)).toEqual(["c10"]);

    // it covers nothing people need to read
    const cap = await caption(page).boundingBox();
    for (const sel of [".sign", ".wordwall"]) {
      const other = await page.locator(sel).boundingBox();
      expect(overlaps(cap, other), `caption vs ${sel}`).toBe(false);
      expect(overlaps(box, other), `stars vs ${sel}`).toBe(false);
    }
    const moon = await page.locator(".moon canvas").boundingBox();
    // the die fills the middle of its canvas
    const die = moon && {
      x: moon.x + moon.width * 0.2,
      y: moon.y + moon.height * 0.2,
      width: moon.width * 0.6,
      height: moon.height * 0.6,
    };
    expect(overlaps(cap, die), "caption vs the moon").toBe(false);
    expect(overlaps(box, die), "stars vs the moon").toBe(false);

    // a few seconds later it fades; pressing again grants nothing new
    await expect(caption(page)).toHaveText("", { timeout: 10_000 });
    await btn.click();
    await expect(caption(page)).toHaveText("Casper, my dear friend.");
    await expect(counter(page)).toHaveText("1/27");
    expect(await savedLoot(page)).toEqual(["c10"]);
  });

  test("hover brings the lines in (mouse only)", async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) <= 760, "phones have no hover");
    await page.goto("/en");
    await settled(page);
    await toRoof(page);
    const lines = stars(page).locator("path");
    expect(await opacity(lines)).toBe(0);
    await stars(page).hover();
    await expect.poll(() => opacity(lines)).toBeGreaterThan(0.5);
    // looking is not finding
    await expect(counter(page)).toHaveText("0/27");
  });

  test("the Loot window says where to look, and takes you to the Roof", async ({
    page,
  }) => {
    await page.goto("/en/inventory");
    await settled(page);
    const card = page.locator("#pane-inventory .bagx button", {
      hasText: "Look up on the roof",
    });
    await expect(card).toBeVisible();
    await card.click();
    await expect.poll(() => scene(page)).toBe("0");
    await expect(stars(page)).toBeVisible();
  });

  test("Turkish", async ({ page }) => {
    await page.goto("/tr");
    await settled(page);
    const toasts = await recordToasts(page);
    await toRoof(page);
    await page
      .getByRole("button", { name: "Yıldızların arasında bir kedi" })
      .click();
    await expect(caption(page)).toHaveText("Casper, canım arkadaşım.");
    await expect.poll(toasts).toContain("Casper'ın Yıldızı");
    await expect(counter(page)).toHaveText("1/27");
  });

  test("the Roof does not scroll sideways, caption shown", async ({ page }) => {
    for (const width of [360, 390, 1440]) {
      await page.setViewportSize({ width, height: width < 700 ? 780 : 900 });
      await page.goto("/tr");
      await settled(page);
      await toRoof(page);
      await stars(page).click();
      await expect(caption(page)).not.toHaveText("");
      const { sw, iw } = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        iw: innerWidth,
      }));
      expect(sw, `width ${width}`).toBe(iw);
      const c = await caption(page).boundingBox();
      expect(c?.x ?? -1, `caption at ${width}`).toBeGreaterThanOrEqual(0);
      expect(
        (c?.x ?? 0) + (c?.width ?? 0),
        `caption at ${width}`,
      ).toBeLessThanOrEqual(width);
    }
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("no fades, no twinkle: the line just appears; the drawing is instant", async ({
    page,
  }) => {
    await page.goto("/en");
    await settled(page);
    await toRoof(page);
    const twinkling = await stars(page).evaluate(
      (el) =>
        [...el.querySelectorAll("g")].filter(
          (g) => getComputedStyle(g).animationName !== "none",
        ).length,
    );
    expect(twinkling).toBe(0);
    await stars(page).click();
    await expect(caption(page)).toHaveText("Casper, my dear friend.");
    expect(
      await caption(page).evaluate((el) => getComputedStyle(el).opacity),
    ).toBe("1");
    // no fade (the site's reset leaves at most 1 ms)
    const fade = await stars(page)
      .locator("path")
      .evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration));
    expect(fade).toBeLessThan(0.01);

    await openTerminal(page);
    await input(page).fill("casper");
    await input(page).press("Enter");
    // drawn at once: the whole cat and his line without waiting
    await expect(page.locator(".term-log .casper-line")).toHaveText(
      "Casper, my dear friend.",
      { timeout: 2000 },
    );
  });
});

test.describe("casper in the terminal", () => {
  test("listed; draws him; listens to a few lines; Enter lets him rest", async ({
    page,
  }) => {
    await page.goto("/en");
    await settled(page);
    const toasts = await recordToasts(page);
    await openTerminal(page);

    // a public command: in help (play) and in the palette
    await type(page, "help");
    const play = page.locator(".term-log .hp").nth(2);
    await expect(play.locator("> span.hot")).toHaveText("play");
    await expect(play.locator("button", { hasText: /^casper$/ })).toHaveCount(
      1,
    );
    await input(page).fill("/cas");
    await expect(page.locator("#term-pal")).toContainText("/casper");
    await expect(page.locator("#term-pal")).toContainText("A dear friend");
    await input(page).fill("");

    await type(page, "casper");
    const art = page.locator(".term-log .casper-art");
    await expect(art).toHaveCount(1);
    await expect(art).toHaveAttribute("role", "img");
    await expect(art.locator(".c-blue")).toHaveText("(o)");
    await expect(art.locator(".c-amber")).toHaveText("(o)");
    await expect(art.locator(".c-pink")).toHaveText("v");
    expect((await art.textContent())?.split("\n").length).toBeGreaterThan(10);
    await expect(page.locator(".term-log .casper-line")).toHaveText(
      "Casper, my dear friend.",
    );
    await expect(lastLine(page)).toHaveText(
      "Casper is listening. (Press Enter on an empty line to let him rest.)",
    );
    await expect.poll(toasts).toContain("Casper's Star");
    await expect(counter(page)).toHaveText("1/27");

    // he answers what you type, never twice the same in a row
    const say = page.locator(".term-log .casper-say");
    await type(page, "I miss you");
    await expect(say).toHaveCount(1);
    await type(page, "you were a good listener");
    await expect(say).toHaveCount(2);
    const [a, b] = await say.allTextContents();
    for (const r of [a, b])
      expect(REPLIES.map((x) => `Casper: ${x}`)).toContain(r);
    expect(a).not.toBe(b);
    // the typed words are plain, not commands
    await expect(page.locator(".term-log .in").last()).toContainText(
      "you were a good listener",
    );
    await expect(page.locator(".term-log .in .y-bad")).toHaveCount(0);

    // a /command still runs while he listens
    await type(page, "/whoami");
    await expect(page.locator(".term-log")).toContainText(
      "Product Brain, Developer Hands.",
    );
    await type(page, "help");
    await expect(say).toHaveCount(3);

    // an empty line lets him rest; afterwards commands are commands
    await type(page, "");
    await expect(lastLine(page)).toHaveText("Casper curls up.");
    await type(page, "echo still here");
    await expect(lastLine(page)).toHaveText("still here");
    await expect(say).toHaveCount(3);
    await expect(counter(page)).toHaveText("1/27");
  });

  test("dearfriend and dear friend are his other names; six lines at most", async ({
    page,
  }) => {
    await page.goto("/en");
    await settled(page);
    await openTerminal(page);
    await type(page, "dearfriend");
    await expect(page.locator(".term-log .casper-line")).toHaveCount(1);
    const say = page.locator(".term-log .casper-say");
    for (let i = 0; i < 6; i++) await type(page, `line ${i}`);
    await expect(say).toHaveCount(6);
    await expect(lastLine(page)).toHaveText("Casper curls up.");
    await type(page, "dear friend");
    await expect(page.locator(".term-log .casper-line")).toHaveCount(2);
    await type(page, "exit");
    await expect(lastLine(page)).toHaveText("Casper curls up.");
    await expect(page.locator(".frame")).toBeVisible();
  });

  test("Turkish", async ({ page }) => {
    await page.goto("/tr");
    await settled(page);
    await openTerminal(page);
    await input(page).fill("/cas");
    await expect(page.locator("#term-pal")).toContainText("Canım arkadaşım");
    await input(page).fill("");
    await type(page, "casper");
    await expect(page.locator(".term-log .casper-line")).toHaveText(
      "Casper, canım arkadaşım.",
    );
    await expect(lastLine(page)).toHaveText(
      "Casper seni dinliyor. (Dinlensin istersen boş satırda Enter'a bas.)",
    );
    await type(page, "seni özledim");
    await expect(page.locator(".term-log .casper-say")).toHaveText(
      /^Casper: (Mırr\.|Hı-hı\.|Mırrr\?|Miyav\.|…mırr\.|Mırr\? Mırr\.|Mırrrrrr\.)$/,
    );
    await type(page, "");
    await expect(lastLine(page)).toHaveText("Casper kıvrılıp yatıyor.");
  });

  test("no sideways scroll with the drawing in the log", async ({ page }) => {
    for (const width of [360, 390, 1440]) {
      await page.setViewportSize({ width, height: width < 700 ? 780 : 900 });
      await page.goto("/en");
      await settled(page);
      await openTerminal(page);
      await type(page, "casper");
      await expect(page.locator(".term-log .casper-line")).toHaveCount(1);
      const { sw, iw } = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        iw: innerWidth,
      }));
      expect(sw, `width ${width}`).toBe(iw);
    }
  });
});
