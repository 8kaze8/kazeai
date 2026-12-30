/**
 * The toys at the edge of the posts (features/research/toys): each can be
 * handled by mouse, finger and keyboard, comes to rest by itself, and never
 * gets in the way of reading, at every size and in both languages. The paper
 * pile has its own spec (paper-toss). Runs against supabase/seed/posts.json.
 */
import type { Page } from "@playwright/test";
import posts from "../supabase/seed/posts.json" with { type: "json" };
import { POST_TOYS } from "../src/features/research/toys/registry";
import { expect, isMobile, test } from "./helpers";

const toys = posts.flatMap((p) => {
  const id = (POST_TOYS as Record<string, string>)[p.translations.en.slug];
  if (!id || id === "paper") return [];
  return [
    {
      id,
      en: `/en/research/${p.translations.en.slug}`,
      tr: `/tr/research/${p.translations.tr.slug}`,
    },
  ];
});

const toy = (page: Page) => page.locator("[data-toy]");
const still = async (page: Page) => {
  // the one hop on open, then whatever was set going
  await expect(toy(page)).not.toHaveAttribute("data-nudge");
  await expect(toy(page)).not.toHaveAttribute("data-moving", {
    timeout: 14_000,
  });
};

async function open(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator("[data-toy][data-ready]")).toBeVisible({
    timeout: 15_000,
  });
}

/** The handles that can be used now, by id. */
const usable = (page: Page) =>
  page
    .locator("[data-handle]")
    .evaluateAll((els) =>
      (els as HTMLElement[])
        .filter((e) => !e.inert)
        .map((e) => e.dataset.handle ?? ""),
    );

async function centre(page: Page, id: string) {
  const b = await page.locator(`[data-handle="${id}"]`).boundingBox();
  if (!b) throw new Error(`${id} is not on the page`);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

const look = (page: Page) =>
  page
    .locator("[data-stage]")
    .evaluate((c) => (c as HTMLCanvasElement).toDataURL());

/** Everything that could be wrong with the toy's place, or the page's. */
const faults = (page: Page) =>
  page.evaluate(() => {
    const rect = (s: string) =>
      document.querySelector(s)?.getBoundingClientRect();
    const meet = (a: DOMRect, b: DOMRect) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    const out: string[] = [];
    const t = rect("[data-toy]");
    const body = rect(".fr-body");
    const nav = rect(".botnav");
    if (!t || !body) return ["nothing there"];
    if (document.documentElement.scrollWidth > innerWidth)
      out.push("the page scrolls sideways");
    if (t.height) {
      if (meet(t, body)) out.push("toy over text");
      if (nav?.height && t.bottom > nav.top + 1) out.push("toy over menu");
      if (t.bottom > innerHeight + 1 || t.right > innerWidth + 1 || t.left < 0)
        out.push("toy off screen");
      const tools = ["[data-hide]", "[data-reset]"].map(rect);
      for (const el of document.querySelectorAll<HTMLElement>(
        "[data-toy] button",
      )) {
        const r = el.getBoundingClientRect();
        const id = el.dataset.handle;
        if (r.width < 43.99 || r.height < 43.99)
          out.push(`${id ?? "tool"} is ${r.width}x${r.height}`);
        if (!el.getAttribute("aria-label")) out.push(`${id} has no name`);
        if (!id || el.inert) continue;
        if (r.left < t.left - 1 || r.right > t.right + 1)
          out.push(`${id} outside the toy`);
        if (tools.some((b) => b && meet(r, b))) out.push(`${id} over a tool`);
      }
    }
    // The text around it: nothing wider than its column.
    const column = rect("article.read");
    for (const el of document.querySelectorAll("article.read *")) {
      const r = el.getBoundingClientRect();
      if (!r.width || !column || r.right <= body.right + 1) continue;
      let up = el.parentElement;
      while (up && !up.matches("article.read")) {
        if (/auto|scroll|hidden|clip/.test(getComputedStyle(up).overflowX))
          break;
        up = up.parentElement;
      }
      if (up?.matches("article.read"))
        out.push(`${el.tagName}.${el.className} is cut off`);
    }
    return [...new Set(out)];
  });

const reading = (page: Page) =>
  page.evaluate(() => {
    const rect = (s: string) =>
      document.querySelector(s)?.getBoundingClientRect();
    const body = rect(".fr-body");
    // what stays above the text: on a phone the road, else the contents bar
    const road = rect(innerWidth <= 760 ? ".rl-road" : ".toc-b");
    return body ? body.bottom - Math.max(body.top, road?.bottom ?? 0) : 0;
  });

const SIZES = {
  mobile: [
    [320, 568, 330],
    [360, 740, 440],
    [390, 844, 560],
    [430, 932, 600],
  ],
  desktop: [
    [768, 1024, 500],
    [1280, 800, 500],
    [1440, 900, 500],
  ],
} as const;

for (const { id, en, tr } of toys) {
  test(`${id}: beside the text at every size, never on it`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    for (const url of [en, tr]) {
      for (const [width, height, least] of SIZES[
        isMobile(page) ? "mobile" : "desktop"
      ]) {
        await page.setViewportSize({ width, height });
        await open(page, url);
        await expect
          .poll(() => faults(page), { message: `${url} ${width}x${height}` })
          .toEqual([]);
        // Further down the road stays at the top of the text.
        await page
          .locator(".pane:has(article.read)")
          .evaluate((e) => (e.scrollTop = 1600));
        await expect
          .poll(() => faults(page), { message: `${url} ${width} below` })
          .toEqual([]);
        expect(await reading(page)).toBeGreaterThanOrEqual(least);
      }
    }
  });

  test(`${id}: every part answers the hand, rests, and goes back`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await open(page, isMobile(page) ? tr : en);
    await still(page);
    const start = await look(page);
    // At rest nothing moves by itself.
    await page.waitForTimeout(700);
    expect(await look(page)).toBe(start);

    for (const part of await usable(page)) {
      if (!(await usable(page)).includes(part)) continue;
      const { x, y } = await centre(page, part);
      const before = await look(page);
      await page.mouse.move(x, y);
      await page.mouse.down();
      const to = x > page.viewportSize()!.width / 2 ? -50 : 50;
      for (let i = 1; i <= 6; i++) {
        await page.mouse.move(x + (to * i) / 6, y - 4 * i);
        await page.waitForTimeout(16);
      }
      await expect(toy(page), part).toHaveAttribute("data-held", "");
      expect(await look(page), part).not.toBe(before);
      await page.mouse.up();
      await expect(toy(page)).not.toHaveAttribute("data-held");
      await still(page);
      expect(await faults(page), `after ${part}`).toEqual([]);
    }
    const back = page.locator("[data-reset]");
    if (await back.isVisible()) await back.click();
    await still(page);
    await expect(back).toBeHidden();
    expect(await faults(page)).toEqual([]);
  });

  test(`${id}: by keyboard`, async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, en);
    const before = await look(page);
    const parts = await usable(page);
    for (const part of parts) {
      const b = page.locator(`[data-handle="${part}"]`);
      if (await b.evaluate((e) => (e as HTMLElement).inert)) continue;
      await b.focus();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Enter");
    }
    await expect.poll(() => look(page)).not.toBe(before);
    await still(page);
    // The focus is still inside, and seen.
    const ring = await page.evaluate(() => {
      const a = document.activeElement as HTMLElement;
      const s = getComputedStyle(a);
      return {
        inside: !!a.closest("[data-toy]"),
        ring: s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0,
      };
    });
    expect(ring).toEqual({ inside: true, ring: true });
  });

  test(`${id}: turned and resized in the hand`, async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, en);
    const [part = ""] = await usable(page);
    const { x, y } = await centre(page, part);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 20, y - 8, { steps: 4 });
    const was = page.viewportSize()!;
    // On its side a phone has no room: the text takes all of it.
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(toy(page)).toBeHidden();
    expect(await faults(page)).toEqual([]);
    await page
      .locator(".pane:has(article.read)")
      .evaluate((e) => (e.scrollTop = 1600));
    await expect.poll(() => reading(page)).toBeGreaterThanOrEqual(220);
    await page.mouse.up();
    await page.setViewportSize({ width: 320, height: 568 });
    await expect(toy(page)).toBeVisible();
    await still(page);
    await expect.poll(() => faults(page)).toEqual([]);
    await page.setViewportSize(was);
    await still(page);
    await expect.poll(() => faults(page)).toEqual([]);
    expect((await usable(page)).length).toBeGreaterThan(0);
  });

  test(`${id}: a finger plays, the page stays`, async ({ page }) => {
    test.skip(!isMobile(page), "touch");
    await open(page, tr);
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
    await page.waitForTimeout(800);
    const before = await top();
    const seen = await look(page);
    const [part = ""] = await usable(page);
    const { x, y } = await centre(page, part);
    await swipe(x, y, 10, -60);
    await expect.poll(() => look(page)).not.toBe(seen);
    await still(page);
    expect(await top()).toBe(before);
  });
}

const hint = (page: Page) => page.locator("[data-hint]");

for (const { id, en, tr } of toys)
  test(`${id}: says what to do, in both languages, until it is touched`, async ({
    page,
  }) => {
    const said: string[] = [];
    for (const url of [en, tr]) {
      await open(page, url);
      await expect(hint(page)).toBeVisible();
      said.push(await hint(page).innerText());
      // beside the pieces and the text, never on them
      const over = await page.evaluate(() => {
        const h = document
          .querySelector("[data-hint]")!
          .getBoundingClientRect();
        return [
          ...document.querySelectorAll<HTMLElement>(
            "[data-toy] button, .fr-body",
          ),
        ]
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return (
              !e.inert &&
              Math.min(h.right, r.right) - Math.max(h.left, r.left) > 1 &&
              Math.min(h.bottom, r.bottom) - Math.max(h.top, r.top) > 1
            );
          })
          .map((e) => e.dataset.handle ?? e.className);
      });
      expect(over).toEqual([]);
      const size = () =>
        toy(page).evaluate((e) => [e.clientWidth, e.clientHeight].join());
      const was = await size();
      const [part = ""] = await usable(page);
      const { x, y } = await centre(page, part);
      await page.mouse.click(x, y);
      await expect(hint(page)).toHaveCount(0);
      expect(await size()).toBe(was);
    }
    expect(said[0]).not.toBe(said[1]);
  });

test("one hop on open, none with reduced motion", async ({ browser }) => {
  const rests: string[] = [];
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    const ctx = await browser.newContext({ reducedMotion });
    const page = await ctx.newPage();
    // Watched from inside, every frame from the first: on a busy machine a
    // look from out here can come after the hop.
    await page.addInitScript(() => {
      const seen: string[] = [];
      Object.assign(window, { seen });
      const watch = () => {
        const c = document.querySelector<HTMLCanvasElement>(
          "[data-toy][data-ready] [data-stage]",
        );
        const now = c?.toDataURL();
        if (now && now !== seen.at(-1)) seen.push(now);
        requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    });
    await page.goto(toys[0]?.en ?? "");
    await expect(page.locator("[data-toy][data-ready]")).toBeVisible({
      timeout: 15_000,
    });
    await page.waitForTimeout(1500);
    await expect(page.locator("[data-toy][data-nudge]")).toHaveCount(0);
    const seen = await page.evaluate(
      () => (window as unknown as { seen: string[] }).seen,
    );
    if (reducedMotion === "reduce") expect(seen).toHaveLength(1);
    else expect(seen.length).toBeGreaterThan(2);
    // up and back: it ends as it began
    expect(seen.at(-1)).toBe(seen[0]);
    rests.push(seen.at(-1) ?? "");
    await ctx.close();
  }
  // and that is where the toy lies when nothing moves
  expect(rests[0]).toBe(rests[1]);
});

test("hidden once, hidden beside every post, and shown again", async ({
  page,
}) => {
  const [a, b] = toys;
  await open(page, a?.tr ?? "");
  await page.locator("[data-hide]").click();
  await expect(toy(page)).toHaveCount(0);
  await page.goto(b?.tr ?? "");
  const show = page.locator("article.read").getByRole("button", {
    name: "göster",
  });
  await expect(show.last()).toBeAttached({ timeout: 15_000 });
  await expect(toy(page)).toHaveCount(0);
  await show.last().click();
  await expect(toy(page)).toBeVisible();
});

test("shares the screen with the cookie banner, a phone waits", async ({
  page,
}) => {
  await open(page, toys[0]?.en ?? "");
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

test.describe("reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("an act shows how it ended, without the way there", async ({ page }) => {
    test.setTimeout(120_000);
    for (const { en } of toys) {
      await open(page, en);
      const before = await look(page);
      for (const part of await usable(page)) {
        const b = page.locator(`[data-handle="${part}"]`);
        if (await b.evaluate((e) => (e as HTMLElement).inert)) continue;
        await b.press("ArrowRight");
        await b.press("Enter");
        await expect(toy(page)).not.toHaveAttribute("data-moving");
        if ((await look(page)) !== before) break;
      }
      expect(await faults(page), en).toEqual([]);
    }
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the posts read to their last line", async ({ page }) => {
    for (const { en, tr } of toys)
      for (const url of [en, tr]) {
        await page.goto(url);
        await expect(page.locator("article.read h1")).toBeVisible();
        await expect(
          page.locator("article.read p:not(:empty)").last(),
        ).toBeVisible();
        await expect(page.locator("article.read .play")).toHaveCount(0);
      }
  });
});
