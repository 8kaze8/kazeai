/**
 * The paper pile beside the AI slop post (features/research/ui/PaperToss):
 * a toy, so what is checked is that it can be handled, and that it never
 * gets in the way of reading.
 */
import type { Page } from "@playwright/test";
import { expect, isMobile, test } from "./helpers";

const EN = "/en/research/ai-slop-where-i-draw-the-line";
const TR = "/tr/research/ai-slop-nedir-yapay-zeka-ile-cizgi";

const toy = (page: Page) => page.locator("[data-paper]");
const pile = (page: Page) => page.locator("[data-pile]");
const bin = (page: Page) => page.locator("[data-bin]");
const at = (page: Page, state: string) =>
  page.locator(`[data-page][data-at="${state}"]`);
const still = (page: Page) =>
  expect(toy(page)).not.toHaveAttribute("data-moving");

async function open(page: Page, url = EN) {
  await page.goto(url);
  await expect(at(page, "pile")).toHaveCount(16, { timeout: 15_000 });
}
/** Throws by tap or key fly true, and Alba stays away. */
const sure = (page: Page) =>
  page.evaluate(() => {
    Math.random = () => 0.5;
  });

async function centre(page: Page, selector: string) {
  const b = await page.locator(selector).first().boundingBox();
  if (!b) throw new Error(`${selector} is not on the page`);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

/** Grab what is there, pull it, and let go while the hand still moves. */
async function fling(page: Page, selector: string, dx: number, dy: number) {
  const { x, y } = await centre(page, selector);
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) {
    await page.mouse.move(x + (dx * i) / 6, y + (dy * i) / 6);
    await page.waitForTimeout(16);
  }
  await expect(at(page, "held")).toHaveCount(1);
  await page.mouse.up();
}

test("drag, throw, pick up again, put back", async ({
  page,
  consoleErrors,
}) => {
  await open(page);
  await sure(page);
  const away = isMobile(page) ? -30 : 30;
  await fling(page, "[data-pile]", away, -30);
  await expect(at(page, "pile")).toHaveCount(15);
  await still(page);
  await expect(at(page, "floor").or(at(page, "bin"))).toHaveCount(1);

  // Straight up and down: this one stays on the floor.
  if (await at(page, "bin").count()) await bin(page).click();
  await still(page);
  await expect(at(page, "floor")).toHaveCount(1);

  // The same page again, by hand.
  await fling(page, '[data-page][data-at="floor"]', away, -40);
  await still(page);
  await expect(at(page, "pile")).toHaveCount(15);
  await expect(at(page, "floor").or(at(page, "bin"))).toHaveCount(1);

  await page
    .getByRole("button", { name: "Put the pages back on the pile" })
    .click();
  await expect(at(page, "pile")).toHaveCount(16);
  await still(page);
  expect(consoleErrors).toEqual([]);
});

test("a tap throws; a page comes back out of the bin", async ({ page }) => {
  await open(page);
  await sure(page);
  await pile(page).click();
  await expect(at(page, "bin")).toHaveCount(1);
  await still(page);
  await bin(page).click();
  await expect(at(page, "floor")).toHaveCount(1);
  await expect(at(page, "bin")).toHaveCount(0);
});

test("the whole pile by keyboard, and back with one key", async ({ page }) => {
  await open(page);
  await sure(page);
  await pile(page).focus();
  for (let n = 15; n >= 0; n--) {
    await page.keyboard.press("Enter");
    await expect(at(page, "pile")).toHaveCount(n);
  }
  await still(page);
  await expect(pile(page)).toHaveAccessibleName(
    "Put the pages back on the pile",
  );
  await page.keyboard.press("Enter");
  await expect(at(page, "pile")).toHaveCount(16);
  await expect(pile(page)).toHaveAccessibleName("Throw a page (16 left)");
});

test("hidden with one tap, remembered, and shown again", async ({ page }) => {
  await open(page, TR);
  await page.getByRole("button", { name: "Kağıt destesini gizle" }).click();
  await expect(toy(page)).toHaveCount(0);
  await page.reload();
  const show = page.getByRole("button", { name: "Kağıt destesini göster" });
  await expect(show).toBeAttached({ timeout: 15_000 });
  await expect(toy(page)).toHaveCount(0);
  await show.click();
  await expect(toy(page)).toBeVisible();
  await expect(pile(page)).toBeFocused();
});

test("nothing moves until it is touched", async ({ page }) => {
  await open(page);
  const look = () => toy(page).evaluate((e) => e.innerHTML);
  const before = await look();
  await page.waitForTimeout(1500);
  expect(await look()).toBe(before);
  await expect(toy(page)).not.toHaveAttribute("data-moving");
});

test.describe("reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("a throw shows where it ended, without the flight", async ({ page }) => {
    await open(page);
    await sure(page);
    await pile(page).press("Enter");
    await expect(at(page, "bin")).toHaveCount(1);
    await expect(toy(page)).not.toHaveAttribute("data-moving");
    await bin(page).press("Enter");
    await expect(at(page, "floor")).toHaveCount(1);
    await fling(page, '[data-page][data-at="floor"]', 10, -30);
    await still(page);
    await expect(at(page, "pile")).toHaveCount(15);
  });
});

/** What the toy's box, and each of its buttons, lie on; and the sizes. */
const room = (page: Page) =>
  page.evaluate(() => {
    const box = (s: string) =>
      document.querySelector(s)?.getBoundingClientRect();
    const t = box("[data-paper]");
    const body = box(".fr-body");
    const road = box(innerWidth <= 760 ? ".rl-road" : ".toc-b");
    const nav = box(".botnav");
    if (!t || !body) return null;
    const small = [
      ...document.querySelectorAll<HTMLElement>("[data-paper] button"),
    ]
      .map((b) => [b.offsetWidth, b.offsetHeight])
      .filter(([w = 0, h = 0]) => w < 44 || h < 44);
    return {
      small,
      overText:
        Math.min(t.right, body.right) - Math.max(t.left, body.left) > 1 &&
        Math.min(t.bottom, body.bottom) - Math.max(t.top, body.top) > 1,
      overNav: !!nav?.height && t.bottom > nav.top + 1,
      inView: t.bottom <= innerHeight && t.right <= innerWidth && t.left >= 0,
      reading: body.bottom - Math.max(body.top, road?.bottom ?? 0),
      overflow: document.documentElement.scrollWidth - innerWidth,
    };
  });

test("beside the text at every size, never on it", async ({ page }) => {
  const sizes = isMobile(page)
    ? ([
        [390, 844, 560],
        [320, 568, 330],
      ] as const)
    : ([
        [1440, 900, 500],
        [1280, 800, 500],
        [1024, 768, 400],
      ] as const);
  for (const url of [EN, TR])
    for (const [width, height, least] of sizes) {
      await page.setViewportSize({ width, height });
      await open(page, url);
      for (const top of [0, 1200]) {
        await page
          .locator(".pane:has(article.read)")
          .evaluate((e, y) => (e.scrollTop = y), top);
        await expect
          .poll(() => room(page), { message: `${url} ${width} at ${top}` })
          .toMatchObject({
            small: [],
            overText: false,
            overNav: false,
            inView: true,
            overflow: 0,
          });
      }
      expect((await room(page))?.reading).toBeGreaterThanOrEqual(least);
    }
});

test("a phone held sideways: the text has all of it", async ({ page }) => {
  const was = page.viewportSize()!;
  await open(page);
  const read = async (url: string) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto(url);
    await expect(page.locator("[data-toy]")).toBeAttached({ timeout: 15_000 });
    await expect(page.locator("[data-toy]")).toBeHidden();
    await page
      .locator(".pane:has(article.read)")
      .evaluate((e) => (e.scrollTop = 1600));
    // What is in view of the text, without the road.
    return page.evaluate(() => {
      const rect = (s: string) =>
        document.querySelector(s)?.getBoundingClientRect();
      const body = rect(".fr-body");
      return body
        ? body.bottom - Math.max(body.top, rect(".rl-road")?.bottom ?? 0)
        : 0;
    });
  };
  const other = await read("/en/research/ai-agents-for-marketing");
  expect(other).toBeGreaterThanOrEqual(220);
  for (const url of [EN, TR])
    expect(Math.abs((await read(url)) - other)).toBeLessThanOrEqual(2);
  // Upright again, the pile is back and can be used.
  await page.setViewportSize(was);
  await expect(toy(page)).toBeVisible();
  await page.locator("[data-pile]").press("Enter");
  await expect(at(page, "pile")).toHaveCount(15);
});

test("shares the screen with the cookie banner, a phone waits", async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() => {
    const s = document.createElement("section");
    s.className = "consent";
    s.style.height = "200px";
    document.body.append(s);
  });
  if (isMobile(page)) await expect(toy(page)).toBeHidden();
  else
    for (const width of [1280, 1024, 768]) {
      await page.setViewportSize({ width, height: 800 });
      await expect(toy(page)).toBeVisible();
      await expect
        .poll(async () => {
          const a = await toy(page).boundingBox();
          const b = await page.locator(".consent").boundingBox();
          if (!a || !b) return "missing";
          const apart =
            a.x >= b.x + b.width ||
            b.x >= a.x + a.width ||
            a.y >= b.y + b.height ||
            b.y >= a.y + a.height;
          return apart ? "apart" : "overlap";
        })
        .toBe("apart");
    }
  await page.evaluate(() => document.querySelector(".consent")?.remove());
  await expect(toy(page)).toBeVisible();
});

test("a finger scrolls the text and throws the page", async ({ page }) => {
  test.skip(!isMobile(page), "touch");
  await open(page);
  const cdp = await page.context().newCDPSession(page);
  const swipe = async (x: number, y: number, dx: number, dy: number) => {
    const send = (type: "touchStart" | "touchMove" | "touchEnd", k: number) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints:
          type === "touchEnd" ? [] : [{ x: x + dx * k, y: y + dy * k }],
      });
    await send("touchStart", 0);
    for (let i = 1; i <= 8; i++) {
      await send("touchMove", i / 8);
      await page.waitForTimeout(16);
    }
    await send("touchEnd", 1);
  };
  const pane = page.locator(".pane:has(article.read)");
  const top = () => pane.evaluate((e) => e.scrollTop);

  await swipe(180, 600, 0, -260);
  await expect.poll(top).toBeGreaterThan(100);
  await expect(at(page, "pile")).toHaveCount(16);

  await page.waitForTimeout(800);
  const before = await top();
  const { x, y } = await centre(page, "[data-pile]");
  await swipe(x, y, -60, -70);
  await expect(at(page, "pile")).toHaveCount(15);
  await still(page);
  expect(await top()).toBe(before);
});
