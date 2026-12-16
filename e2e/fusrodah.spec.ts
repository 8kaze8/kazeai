/**
 * The Word Wall on the Roof and the hidden `fusrodah` (P-DEC-11): three
 * words, Alba's shout and its curio, the cooldown, the saved state, the
 * terminal's clean-up, reduced motion and Turkish. Desktop and phone.
 */
import type { Locator, Page } from "@playwright/test";
import {
  expect,
  isMobile,
  recordToasts,
  scene,
  settled,
  test,
} from "./helpers";

const counter = (page: Page) => page.locator(".strip .tools b");
const wall = (page: Page) => page.locator(".wordwall .ww-btn");
const hint = (page: Page) => page.locator(".wordwall .ww-hint");
const input = (page: Page) => page.locator("#term-cmd");
const logP = (page: Page) => page.locator(".term-log > p");

test.beforeEach(() => test.setTimeout(90_000));

/** The saved game (P-DEC-03 storage). */
const saved = (page: Page) =>
  page.evaluate(() => {
    const raw = localStorage.getItem("kazeos:game");
    const s = raw
      ? (JSON.parse(raw) as { state?: { loot?: string[]; words?: number } })
      : {};
    return { loot: s.state?.loot ?? [], words: s.state?.words ?? 0 };
  });

/** Records every speech bubble of a shout (each stays 1.5 s). */
async function recordBubbles(page: Page): Promise<() => Promise<string[]>> {
  await page.evaluate(() => {
    const seen: string[] = [];
    const w = window as unknown as { __bubbles: string[] };
    w.__bubbles = seen;
    const known = new WeakSet<Element>();
    new MutationObserver(() => {
      for (const b of document.querySelectorAll(".shout-bubble")) {
        if (known.has(b)) continue;
        known.add(b);
        seen.push(b.textContent ?? "");
      }
    }).observe(document.body, { childList: true, subtree: true });
  });
  return () =>
    page.evaluate(
      () => (window as unknown as { __bubbles: string[] }).__bubbles,
    );
}

/** Up to the Roof with the lift. */
async function toRoof(page: Page) {
  await page.locator(".lift button").first().click();
  await expect.poll(() => scene(page)).toBe("0");
  await expect(wall(page)).toBeVisible();
}

/**
 * Records, from now on, what the shout does to the Roof's sign and the
 * moon: the flying copy (seen, pieces, the furthest a piece got left/up),
 * the real heading hidden, the moon spinning, and any roll.
 */
async function recordBlast(page: Page) {
  await page.evaluate(() => {
    const r = {
      copy: false,
      pieces: 0,
      minX: 0,
      minY: 0,
      hidden: false,
      spun: false,
      hop: false,
      caption: false,
      overflow: 0,
    };
    (window as unknown as { __blast: typeof r }).__blast = r;
    const parse = (t: string) => {
      const m = /translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(t);
      return m ? [Number(m[1]), Number(m[2])] : [0, 0];
    };
    new MutationObserver((ms) => {
      const layer = document.querySelector(".shout-blast");
      if (layer) {
        r.copy = true;
        r.pieces = Math.max(r.pieces, layer.children.length);
        r.overflow = Math.max(
          r.overflow,
          document.documentElement.scrollWidth - innerWidth,
        );
      }
      for (const m of ms) {
        const t = m.target as HTMLElement;
        if (t.classList?.contains("shout-piece")) {
          const [x, y] = parse(t.style.transform);
          r.minX = Math.min(r.minX, x ?? 0);
          r.minY = Math.min(r.minY, y ?? 0);
        }
      }
      if (document.querySelector(".sign h2.shout-blown")) r.hidden = true;
      if (document.querySelector(".moon canvas.spinning")) r.spun = true;
      if (document.querySelector(".moon.hop")) r.hop = true;
      if (document.querySelector(".mooncap")) r.caption = true;
    }).observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "style"],
    });
  });
  return () =>
    page.evaluate(
      () =>
        (
          window as unknown as {
            __blast: {
              copy: boolean;
              pieces: number;
              minX: number;
              minY: number;
              hidden: boolean;
              spun: boolean;
              hop: boolean;
              caption: boolean;
              overflow: number;
            };
          }
        ).__blast,
    );
}

/** Its box once the camera has stopped moving (two equal reads). */
async function restingBox(loc: Locator) {
  type Box = NonNullable<Awaited<ReturnType<Locator["boundingBox"]>>>;
  const last: { b: Box | null } = { b: null };
  await expect
    .poll(
      async () => {
        const b = await loc.boundingBox();
        const p = last.b;
        last.b = b;
        return (
          !!b && !!p && Math.abs(b.x - p.x) < 0.5 && Math.abs(b.y - p.y) < 0.5
        );
      },
      { intervals: [250] },
    )
    .toBe(true);
  return last.b as Box;
}

/** The saved pity counter: a roll changes it, a spin must not. */
const dry = (page: Page) =>
  page.evaluate(() => {
    const raw = localStorage.getItem("kazeos:game");
    return raw
      ? ((JSON.parse(raw) as { state?: { rollsSinceCrit?: number } }).state
          ?.rollsSinceCrit ?? 0)
      : 0;
  });

test.describe("the shout blows the Roof's sign away", () => {
  test("the words fly off and come back exactly; the moon spins, no roll", async ({
    page,
  }) => {
    await page.goto("/en");
    await settled(page);
    await toRoof(page);
    const heading = page.locator(".f0 .sign h2");
    await expect(heading).toHaveText("The moon is a D20.");
    const before = await restingBox(heading);
    const rolls = await dry(page);
    const blast = await recordBlast(page);
    for (let i = 0; i < 3; i++) await wall(page).click();

    // the copy flies: letters, words and buttons, towards the sign
    await expect
      .poll(async () => (await blast()).copy, { timeout: 10_000 })
      .toBe(true);
    await expect(page.locator(".shout-blast")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    // the real heading is still there for screen readers, text untouched
    await expect(heading).toHaveText("The moon is a D20.");
    await expect(page.locator(".shout-blast")).toHaveCount(0, {
      timeout: 8_000,
    });
    const r = await blast();
    expect(r.pieces).toBeGreaterThan(20);
    expect(r.hidden).toBe(true);
    // she faced the sign: left of her on a wide screen, above on a phone
    if (isMobile(page)) expect(r.minY).toBeLessThan(-60);
    else expect(r.minX).toBeLessThan(-60);
    expect(r.overflow).toBe(0);

    // back exactly as before
    await expect(heading).toBeVisible();
    await expect(heading).not.toHaveClass(/shout-blown/);
    await expect(page.locator(".sign .shout-blown")).toHaveCount(0);
    const after = await restingBox(heading);
    expect(Math.abs(after.x - before.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(1);
    expect(Math.abs(after.width - before.width)).toBeLessThanOrEqual(1);
    await expect(page.locator(".f0 .sign .btn")).toHaveCount(2);
    for (const b of await page.locator(".f0 .sign .btn").all())
      await expect(b).toBeVisible();

    // the moon spun, but it was not a roll: no hop, no number, no counter
    expect(r.spun).toBe(true);
    expect(r.hop).toBe(false);
    expect(r.caption).toBe(false);
    expect(await dry(page)).toBe(rolls);
    await expect(page.locator(".moon canvas.spinning")).toHaveCount(0);
    expect(await saved(page)).toEqual({ loot: ["c9"], words: 3 });
  });
});

test.describe("the Word Wall", () => {
  test("three words, the shout, the curio; the cooldown; saved across a reload", async ({
    page,
  }) => {
    await page.goto("/en");
    await settled(page);
    const toasts = await recordToasts(page);
    const bubbles = await recordBubbles(page);
    await toRoof(page);
    await expect(counter(page)).toHaveText("0/27");
    await expect(hint(page)).toHaveText(
      "Something is carved here. Alba seems interested.",
    );
    const read = page.getByRole("button", { name: "Read the wall" });
    await expect(read).toHaveAttribute("aria-describedby", /.+/);
    const box = await read.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);

    await read.click();
    await expect(page.locator(".ww-word")).toHaveText(["FUS Force"]);
    await expect(page.locator(".wordwall .sr")).toHaveText("FUS: Force");
    await expect(page.locator(".w-rune.on")).toHaveCount(1);
    const next = page.getByRole("button", { name: "Read the next word" });
    await next.click();
    await expect(page.locator(".ww-word")).toHaveText([
      "FUS Force",
      "RO Balance",
    ]);
    await next.click();
    await expect(page.locator(".ww-word")).toHaveText([
      "FUS Force",
      "RO Balance",
      "DAH Push",
    ]);
    await expect(page.locator(".w-rune.on")).toHaveCount(3);
    const again = page.getByRole("button", { name: "Shout again" });
    await expect(again).toBeVisible();

    // the shout: the bubble, the curio's toast, the counter
    await expect.poll(bubbles, { timeout: 10_000 }).toEqual(["FUS RO DAH!"]);
    await expect.poll(toasts).toContain("Thu'um of the Tabby");
    await expect(counter(page)).toHaveText("1/27");
    expect(await saved(page)).toEqual({ loot: ["c9"], words: 3 });

    // too soon: Alba needs a moment
    await again.click();
    await expect(hint(page)).toHaveText(
      "Alba needs a moment. Shouting is hard work.",
    );
    expect(await bubbles()).toHaveLength(1);
    await expect(hint(page)).toHaveText(
      "Something is carved here. Alba seems interested.",
      { timeout: 6000 },
    );

    // a reload keeps what she learned (the cooldown is per visit)
    await page.reload();
    await settled(page);
    const after = await recordBubbles(page);
    await toRoof(page);
    await expect(counter(page)).toHaveText("1/27");
    await expect(page.locator(".ww-word")).toHaveCount(3);
    await page.getByRole("button", { name: "Shout again" }).click();
    await expect.poll(after, { timeout: 10_000 }).toEqual(["FUS RO DAH!"]);
    await expect(counter(page)).toHaveText("1/27");
  });

  test("the Loot window says how to find it, and takes you to the Roof", async ({
    page,
  }) => {
    await page.goto("/en/inventory");
    await settled(page);
    const card = page.locator("#pane-inventory .bagx button", {
      hasText: "Learn the three words on the roof",
    });
    await expect(card).toBeVisible();
    await card.click();
    await expect.poll(() => scene(page)).toBe("0");
    await expect(wall(page)).toBeVisible();
  });
});

test.describe("fusrodah in the terminal", () => {
  test("blasts the log clean, shouts on the Roof, grants the curio once, then is listed", async ({
    page,
  }) => {
    await page.goto("/en");
    await settled(page);
    const toasts = await recordToasts(page);
    const bubbles = await recordBubbles(page);
    await toRoof(page);
    await page.locator(".strip .tools button").nth(3).click();
    await expect(input(page)).toBeVisible({ timeout: 20_000 });
    await expect(page.locator(".term-log")).toContainText("KazeOS 2.0");

    // not listed yet, and counted among the missing secrets
    await input(page).fill("/fus");
    await expect(page.locator("#term-pal")).not.toContainText("/fusrodah");
    await input(page).fill("");
    await input(page).fill("echo before");
    await input(page).press("Enter");
    await expect(logP(page)).not.toHaveCount(0);

    // record what the lines do while they fly
    await page.evaluate(() => {
      const w = window as unknown as { __flew: number };
      w.__flew = 0;
      const log = document.querySelector(".term-log");
      if (!log) return;
      new MutationObserver((ms) => {
        for (const m of ms)
          if (
            m.attributeName === "style" &&
            /translate\(\d/.test((m.target as HTMLElement).style.transform)
          )
            w.__flew++;
      }).observe(log, { attributes: true, subtree: true });
    });
    await input(page).fill("fus ro dah");
    await input(page).press("Enter");
    await expect(page.locator(".term.busy")).toHaveCount(0, {
      timeout: 15_000,
    });
    await expect(logP(page)).toHaveText(["FUS RO DAH! The terminal is clean."]);
    expect(
      await page.evaluate(
        () => (window as unknown as { __flew: number }).__flew,
      ),
    ).toBeGreaterThan(0);
    await expect.poll(bubbles, { timeout: 10_000 }).toEqual(["FUS RO DAH!"]);
    await expect.poll(toasts).toContain("Thu'um of the Tabby");
    await expect(counter(page)).toHaveText("1/27");
    expect(await saved(page)).toEqual({ loot: ["c9"], words: 3 });

    // found: now it is in the palette, runnable as /fusrodah
    await input(page).fill("/fus");
    await expect(page.locator("#term-pal")).toContainText("/fusrodah");
    await expect(page.locator("#term-pal")).toContainText(
      "Shout the screen clean",
    );
    await input(page).fill("/fusrodah");
    await input(page).press("Enter");
    await expect(page.locator(".term.busy")).toHaveCount(0, {
      timeout: 15_000,
    });
    await expect(logP(page)).toHaveText(["FUS RO DAH! The terminal is clean."]);
    await expect(counter(page)).toHaveText("1/27");
  });

  test("away from the Roof it only cleans up (and still grants the curio)", async ({
    page,
  }) => {
    await page.goto("/en");
    await settled(page);
    const bubbles = await recordBubbles(page);
    await page.locator(".strip .tools button").nth(3).click();
    await expect(input(page)).toBeVisible({ timeout: 20_000 });
    await input(page).fill("fusrodah");
    await input(page).press("Enter");
    await expect(logP(page)).toHaveText(
      ["FUS RO DAH! The terminal is clean."],
      {
        timeout: 15_000,
      },
    );
    await expect(counter(page)).toHaveText("1/27");
    await page.waitForTimeout(800);
    expect(await bubbles()).toEqual([]);
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("no wave, no shake: a flash, the words and the curio", async ({
    page,
  }) => {
    await page.goto("/en");
    await settled(page);
    const toasts = await recordToasts(page);
    const bubbles = await recordBubbles(page);
    await page.evaluate(() => {
      const w = window as unknown as { __seen: Set<string> };
      w.__seen = new Set();
      new MutationObserver(() => {
        for (const s of [
          ".shout-wave",
          ".shout-flash",
          ".tower.shout-shake",
          ".shout-blast",
          ".shout-blown",
          ".moon canvas.spinning",
        ])
          if (document.querySelector(s)) w.__seen.add(s);
      }).observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
      });
    });
    await toRoof(page);
    for (let i = 0; i < 3; i++) await wall(page).click();
    await expect.poll(bubbles).toEqual(["FUS RO DAH!"]);
    await expect.poll(toasts).toContain("Thu'um of the Tabby");
    await expect(page.locator(".shout-bubble.still")).toHaveCount(1);
    const seen = await page.evaluate(() => [
      ...(window as unknown as { __seen: Set<string> }).__seen,
    ]);
    expect(seen).toEqual([".shout-flash"]);

    // the terminal just clears
    await page.locator(".strip .tools button").nth(3).click();
    await expect(input(page)).toBeVisible({ timeout: 20_000 });
    await input(page).fill("fusrodah");
    await input(page).press("Enter");
    await expect(logP(page)).toHaveText(["FUS RO DAH! The terminal is clean."]);
  });
});

test("Turkish: the wall, the cooldown, the curio and the terminal", async ({
  page,
}) => {
  await page.goto("/tr");
  await settled(page);
  const toasts = await recordToasts(page);
  await toRoof(page);
  await expect(hint(page)).toHaveText(
    "Buraya bir şey kazınmış. Alba'nın ilgisini çekiyor.",
  );
  await page.getByRole("button", { name: "Duvarı oku" }).click();
  await expect(page.locator(".ww-word")).toHaveText(["FUS Güç"]);
  const next = page.getByRole("button", { name: "Sıradaki kelimeyi oku" });
  await next.click();
  await next.click();
  await expect(page.locator(".ww-word")).toHaveText([
    "FUS Güç",
    "RO Denge",
    "DAH İtiş",
  ]);
  await expect.poll(toasts).toContain("Tekirin Thu'um'u");
  await page.getByRole("button", { name: "Yine bağır" }).click();
  await expect(hint(page)).toHaveText(
    "Alba'nın biraz soluklanması lazım. Bağırmak zor iş.",
  );
  await page.locator(".strip .tools button").nth(3).click();
  await expect(input(page)).toBeVisible({ timeout: 20_000 });
  await input(page).fill("/fus");
  await expect(page.locator("#term-pal")).toContainText(
    "Ekranı bağırarak temizle",
  );
  await input(page).fill("fusrodah");
  await input(page).press("Enter");
  await expect(logP(page)).toHaveText(["FUS RO DAH! Terminal tertemiz."], {
    timeout: 15_000,
  });
});

test("the Roof does not scroll sideways with the wall on it", async ({
  page,
}) => {
  for (const width of [360, 390, 1024, 1440]) {
    await page.setViewportSize({ width, height: width < 700 ? 780 : 900 });
    await page.goto("/tr");
    await settled(page);
    await toRoof(page);
    const { sw, iw } = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      iw: innerWidth,
    }));
    expect(sw, `width ${width}`).toBe(iw);
    // the hint stays on screen
    const h = await hint(page).boundingBox();
    expect(
      (h?.x ?? 0) + (h?.width ?? 0),
      `hint at ${width}`,
    ).toBeLessThanOrEqual(width);
  }
});

test("Alba's hiss (three quick clicks) is over in 2.5 s", async ({ page }) => {
  await page.goto("/en");
  await settled(page);
  // a quiet world and the laser: nothing else to chase
  const world = page.locator(isMobile(page) ? ".hero .world" : ".strip .world");
  await world.locator("button[aria-pressed]").click();
  await expect(world.locator("button[aria-pressed]")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Laser" }).click();
  await page.locator("#alba-layer canvas").evaluate((c) => {
    const w = window as unknown as { __aura: number[] };
    w.__aura = [];
    let on = false;
    new MutationObserver(() => {
      const now = c.classList.contains("alba-aura");
      if (now !== on) w.__aura.push(performance.now());
      on = now;
    }).observe(c, { attributes: true, attributeFilter: ["class"] });
  });
  const aura = () =>
    page.evaluate(() => (window as unknown as { __aura: number[] }).__aura);
  // three quick clicks on her, wherever she is (not on a quiet zone)
  await expect
    .poll(
      async () => {
        if ((await aura()).length) return true;
        const spot = await page
          .locator("#alba-layer canvas")
          .evaluate((c: HTMLCanvasElement) => {
            const r = c.getBoundingClientRect();
            const U = r.width / 230;
            const x = r.left + r.width / 2;
            const feet = r.top + 144 * U;
            for (const [dx, dy] of [
              [0, -20],
              [-18, -24],
              [18, -24],
              [0, -34],
            ] as const) {
              const px = x + dx * U;
              const py = feet + dy * U;
              const el = document.elementFromPoint(px, py);
              if (
                el &&
                !el.closest(".win,.topbar,.botnav,[data-quiet],button,a,input")
              )
                return { x: px, y: py };
            }
            return null;
          });
        if (spot)
          for (let i = 0; i < 3; i++) await page.mouse.click(spot.x, spot.y);
        return (await aura()).length > 0;
      },
      { timeout: 20_000, intervals: [2600] },
    )
    .toBe(true);
  await expect
    .poll(async () => (await aura()).length, { timeout: 5_000 })
    .toBe(2);
  const [on = 0, off = 0] = await aura();
  expect(off - on).toBeGreaterThan(2_000);
  expect(off - on).toBeLessThanOrEqual(3_000);
});
