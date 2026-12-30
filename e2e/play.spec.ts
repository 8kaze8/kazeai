/**
 * The play layer (P5): feeding, the D20's crits and pity, the bonus die,
 * Alba's toys, the boot walk and the motto letters, on desktop and mobile.
 *
 * Rolls are rigged from the test only: `Math.random` is swapped for one
 * synchronous click (the roll is drawn inside the click handler), then put
 * back. Nothing in the app can do this.
 */
import type { Page } from "@playwright/test";
import {
  expect,
  isMobile,
  openMore,
  record,
  recordToasts,
  settled,
  test,
  tool,
  toFloor,
  worldMeter,
  closeMore,
  albaToys,
} from "./helpers";

/** Clicks `sel` with `Math.random` returning `r` for that click only. */
async function rigged(page: Page, r: number, sel: string) {
  await page.evaluate(
    ([r, sel]) => {
      const el = document.querySelector<HTMLElement>(sel);
      if (!el) throw new Error(`no ${sel}`);
      const real = Math.random;
      Math.random = () => r;
      try {
        el.click();
      } finally {
        Math.random = real;
      }
    },
    [r, sel] as const,
  );
}
const NAT20 = 0.999;
const NAT1 = 0;
const ELEVEN = 0.5;
const ROLL = ".strip .tools button:nth-child(2)";
/**
 * Records every line the status line shows. It is shared (cat lines, world
 * tips, feeding), so a line may only stay up for a moment.
 */
async function recordStatus(page: Page) {
  await page.evaluate(() => {
    const el = document.querySelector(".side");
    if (!el) throw new Error("no status line");
    const said: string[] = [el.textContent ?? ""];
    (window as unknown as { __said: string[] }).__said = said;
    new MutationObserver(() => {
      if (said.at(-1) !== el.textContent) said.push(el.textContent ?? "");
    }).observe(el, { childList: true, characterData: true, subtree: true });
  });
  return () =>
    page.evaluate(() => (window as unknown as { __said: string[] }).__said);
}
/** Lines said since `from`, in order. */
const after = (said: string[], from: number) => said.slice(from);

/**
 * Freezes the world meter (Keep the world asleep) and puts the laser back: a new
 * kind of interaction would otherwise level the world up in the same task
 * and its tip would replace the cat's line at once (as in the prototype).
 */
async function quietWorld(page: Page) {
  const world = await worldMeter(page);
  await world.locator("button[aria-pressed]").click();
  await expect(world.locator("button[aria-pressed]")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  if (isMobile(page)) {
    await closeMore(page);
    await albaToys(page);
  }
  await page.getByRole("button", { name: "Laser" }).click();
}

test.describe("feeding (P-FEED)", () => {
  test("the strip and the bowl feed her; she eats and says so", async ({
    page,
  }) => {
    test.slow();
    await page.goto("/en");
    await settled(page);
    const said = await recordStatus(page);
    const toasts = await recordToasts(page);
    const bowl = page.locator(".bowl");
    await expect(bowl).toBeVisible();
    await tool(page, 0);
    await expect(bowl).toHaveAttribute("data-fill", "4");
    await expect
      .poll(said, { timeout: 20_000 })
      .toEqual(
        expect.arrayContaining(["Alba heard that.", "Alba: “Acceptable.”"]),
      );
    const s1 = await said();
    expect(s1.indexOf("Alba heard that.")).toBeLessThan(
      s1.indexOf("Alba: “Acceptable.”"),
    );
    await expect(bowl).toHaveAttribute("data-fill", "0");
    await expect.poll(toasts).toContain("Licked-Clean Bowl");
    // feeding again from the bowl itself: the next line, in order
    const n = s1.length;
    await bowl.click();
    await expect
      .poll(async () => after(await said(), n), { timeout: 20_000 })
      .toEqual(
        expect.arrayContaining([
          "Alba heard that.",
          "Alba: “Same time in five minutes.”",
        ]),
      );
  });

  test("with a window open the bowl is served on its top edge", async ({
    page,
  }) => {
    await page.goto("/en/about");
    await settled(page);
    const frame = page.locator(".frame");
    await expect(frame).toBeVisible();
    await page.waitForTimeout(1000); // the paw-in
    await tool(page, 0);
    const bowl = page.locator(".bowl");
    await expect(bowl).toHaveAttribute("data-fill", "4");
    // a phone's window is the whole screen: it closes, and she eats at home
    if (isMobile(page)) {
      await expect(frame).toBeHidden();
      await expect(page).toHaveURL(/\/en$/);
      await expect(bowl).toBeInViewport();
      return;
    }
    await expect
      .poll(async () => {
        const b = await bowl.boundingBox();
        const f = await frame.boundingBox();
        if (!b || !f) return null;
        return {
          edge: Math.abs(b.y + b.height - f.y) < 8,
          at: Math.round(((b.x + b.width / 2 - f.x) / f.width) * 100),
        };
      })
      .toEqual({ edge: true, at: 68 });
  });

  test("the bowl stays on the Desk floor", async ({ page }) => {
    await page.goto("/en");
    await settled(page);
    const bowl = page.locator(".bowl");
    await expect(bowl).toBeVisible();
    await toFloor(page, 2);
    await expect(page.locator(".os")).toHaveAttribute("data-scene", "2");
    await expect(bowl).toBeHidden();
  });
});

test.describe("the D20 (P-DICE)", () => {
  test("natural 20 on the moon: hairball, eclipse, confetti", async ({
    page,
  }) => {
    await page.goto("/en");
    await settled(page);
    const toasts = await recordToasts(page);
    await rigged(page, NAT20, ".moon");
    const ecl = page.locator(".eclipse");
    await expect(ecl).toBeVisible();
    await expect(ecl).toContainText("Critical success");
    await expect(ecl).toContainText(
      "Natural 20. She is usually smaller than this.",
    );
    await expect(page.locator(".mooncap")).toHaveCount(0);
    await expect.poll(toasts).toContain("Golden Hairball");
    await expect(page.locator("#party")).toHaveCount(1, { timeout: 2000 });
    await ecl.click();
    await expect(ecl).toHaveCount(0);
  });

  test("natural 1: Oh no, the quake, the kernel panic and its exit", async ({
    page,
  }) => {
    await page.goto("/en");
    await settled(page);
    const toasts = await recordToasts(page);
    // on phones it is in "More", and focus comes back to that button
    const phone = isMobile(page);
    if (phone) await openMore(page);
    const sel = phone ? ".more-tools button:nth-child(2)" : ROLL;
    const roll = page.locator(phone ? ".more-btn" : ROLL);
    await page.locator(sel).focus();
    // the "Oh no." caption lives 600 ms: record what the page shows
    await page.evaluate(() => {
      const seen: string[] = [];
      (window as unknown as { __one: string[] }).__one = seen;
      new MutationObserver(() => {
        const cap = document.querySelector(".mooncap")?.textContent;
        if (cap && !seen.includes(cap)) seen.push(cap);
        if (
          document.querySelector(".f1 .hero.quake") &&
          !seen.includes("quake")
        )
          seen.push("quake");
      }).observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class"],
      });
    });
    await rigged(page, NAT1, sel);
    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as { __one: string[] }).__one),
      )
      .toEqual(expect.arrayContaining(["1Oh no.", "quake"]));
    await expect(page.locator(".mooncap")).toHaveCount(0, { timeout: 2000 });
    const panic = page.getByRole("alertdialog");
    await expect(panic).toBeVisible();
    await expect(panic).toHaveAttribute("aria-modal", "true");
    await expect(page.locator(".panic .btn")).toBeFocused();
    await expect.poll(toasts).toContain("The Reverted PR");
    await page.waitForTimeout(400);
    await page.keyboard.press("Shift");
    await expect(panic).toBeVisible();
    await page.keyboard.press("x");
    await expect(panic).toHaveCount(0);
    await expect(page.locator(".boot")).toBeVisible();
    await expect(page.locator(".boot")).toContainText("Alba is holding");
    await expect(roll).toBeFocused();
  });

  test("with a window open the popup die rolls; a 1 shoves it away", async ({
    page,
  }) => {
    await page.goto("/en/about");
    await settled(page);
    // the popup lives 0.9 s after a 1: record it as it goes
    await page.evaluate(() => {
      const seen: string[] = [];
      (window as unknown as { __pop: string[] }).__pop = seen;
      new MutationObserver(() => {
        const d = document.querySelector(".dice");
        const v = d
          ? `${d.className}|${d.querySelector(".tx")?.textContent}`
          : "";
        if (v && seen.at(-1) !== v) seen.push(v);
      }).observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        characterData: true,
      });
    });
    await rigged(page, NAT1, ROLL);
    await expect(page.getByRole("alertdialog")).toBeVisible();
    const pop = await page.evaluate(
      () => (window as unknown as { __pop: string[] }).__pop,
    );
    expect(pop).toContain("dice shoved|Oh no.");
  });

  test("pity: four ordinary rolls, then the fifth is a 1 or a 20", async ({
    page,
  }) => {
    await page.goto("/en/about");
    await settled(page);
    const pop = page.locator(".dice");
    for (let i = 0; i < 4; i++) {
      await rigged(page, ELEVEN, ROLL);
      await expect(pop.locator(".n")).toHaveText("11");
    }
    await rigged(page, ELEVEN, ROLL); // .5 again: the coin says 20
    await expect(pop.locator(".n")).toHaveText("20");
    await expect(page.locator(".eclipse")).toBeVisible();
  });

  test("the quest bonus die rolls, then rolls again (P-DICE-06)", async ({
    page,
  }) => {
    await page.goto("/en/quests/leanbot");
    await settled(page);
    const box = page.locator("#pane-leanbot .roll");
    const btn = box.locator("button");
    const cap = box.locator("p");
    await btn.scrollIntoViewIfNeeded();
    await expect(btn).toHaveText("Roll for a bonus note");
    await expect(cap).toHaveText(
      "Twenties are celebrated. Ones are remembered.",
    );
    await expect(cap).toHaveAttribute("aria-live", "polite");
    const said = await record(cap);
    const busy = await record(btn, "disabled");
    await rigged(page, ELEVEN, "#pane-leanbot .roll button");
    await expect(cap).toHaveText(
      "11. Creative DNA reads a whole video, hook to end card, and tags it on 14 layers.",
    );
    // in the air: "Rolling…" and no second throw
    expect(await said()).toEqual([
      "Twenties are celebrated. Ones are remembered.",
      "Rolling…",
      "11. Creative DNA reads a whole video, hook to end card, and tags it on 14 layers.",
    ]);
    expect(await busy()).toEqual(["false", "true", "false"]);
    await expect(btn).toHaveText("Roll again");
    await rigged(page, NAT20, "#pane-leanbot .roll button");
    await expect(cap).toHaveText(
      "20. Natural 20. You may now pet the cat. (You always could.)",
    );
    await expect(page.locator(".eclipse")).toBeVisible();
  });
});

test.describe("toys (P-ALBA-18…25)", () => {
  test("Laser, Yarn and Nap are a pressed group; the laser is a red dot", async ({
    page,
  }) => {
    await page.goto("/en");
    await settled(page);
    const group = page.getByRole("group", { name: "Alba’s toy" });
    const btn = (n: string) => group.getByRole("button", { name: n });
    // on phones she naps until a toy is asked for
    if (isMobile(page)) {
      await expect(group).toBeHidden();
      await albaToys(page);
      await expect(btn("Nap")).toHaveAttribute("aria-pressed", "true");
      await btn("Laser").click();
    }
    await expect(btn("Laser")).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".os")).toHaveClass(/laser/);
    // the pointer over the open sky is a laser dot on the overlay
    const red = () =>
      page.locator("#fx").evaluate((c: HTMLCanvasElement) => {
        const d = c.getContext("2d")?.getImageData(0, 0, c.width, c.height);
        let n = 0;
        if (d)
          for (let i = 0; i < d.data.length; i += 4)
            if (d.data[i] === 255 && d.data[i + 1] === 90) n++;
        return n;
      });
    const vp = page.viewportSize() ?? { width: 390, height: 844 };
    await page.mouse.move(vp.width * 0.5, vp.height * 0.45);
    await page.mouse.move(vp.width * 0.5 + 20, vp.height * 0.45 + 10);
    await expect.poll(red).toBeGreaterThan(0);
    // over a quiet zone (the toys) the dot goes away
    const yarn = btn("Yarn");
    const yb = await yarn.boundingBox();
    if (!yb) throw new Error("no toys");
    await page.mouse.move(yb.x + 4, yb.y + 4);
    await expect.poll(red).toBe(0);

    await yarn.click();
    await expect(yarn).toHaveAttribute("aria-pressed", "true");
    await expect(btn("Laser")).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator(".os")).not.toHaveClass(/laser/);
    await btn("Nap").click();
    // on phones the toys go away with her nap, and come back on a tap
    if (isMobile(page)) {
      await expect(group).toBeHidden();
      await expect(page.locator("button.alba-toys")).toBeFocused();
      await albaToys(page);
    }
    await expect(btn("Nap")).toHaveAttribute("aria-pressed", "true");
    await btn("Laser").click();
    await expect(page.locator(".os")).toHaveClass(/laser/);
  });

  test("the yarn ball can be flicked, grabbed and thrown", async ({ page }) => {
    // On a phone she bats the ball around too often for a steady reading;
    // the code path is the same.
    test.skip(isMobile(page), "desktop only");
    await page.goto("/en");
    await settled(page);
    await page.getByRole("button", { name: "Yarn" }).click();
    /** Where the ball is (page px): its dark violet stripes on the overlay. */
    const ball = () =>
      page.locator("#fx").evaluate((c: HTMLCanvasElement) => {
        const d = c.getContext("2d")?.getImageData(0, 0, c.width, c.height);
        if (!d) return null;
        let n = 0;
        let sx = 0;
        let sy = 0;
        for (let i = 0; i < d.data.length; i += 4)
          if (
            d.data[i] === 111 &&
            d.data[i + 1] === 79 &&
            d.data[i + 2] === 192
          ) {
            const p = i / 4;
            sx += p % c.width;
            sy += Math.floor(p / c.width);
            n++;
          }
        return n ? { x: (sx / n) * 2, y: (sy / n) * 2 } : null;
      });
    // it drops near where the pointer was and rolls
    await expect.poll(ball).not.toBeNull();
    await page.waitForTimeout(2500);
    const rest = await ball();
    if (!rest) throw new Error("no ball");
    const vp = page.viewportSize() ?? { width: 390, height: 844 };
    // a click in empty sky flicks it toward the click (hard: ±700 px/s)
    const right = rest.x < vp.width / 2;
    const target = right ? rest.x + 300 : rest.x - 300;
    await page.mouse.click(target, Math.max(120, rest.y - 160));
    await expect
      .poll(async () => {
        const b = await ball();
        return !!b && (right ? b.x > rest.x + 40 : b.x < rest.x - 40);
      })
      .toBe(true);
    // grab it, carry it, let go: it flies on with the hand's speed
    await page.waitForTimeout(2500);
    // (it may still roll, or Alba may bat it away: press until it is in hand)
    let b0 = { x: 0, y: 0 };
    let dir = 1;
    await expect(async () => {
      await page.mouse.up();
      const b = await ball();
      if (!b) throw new Error("no ball");
      b0 = b;
      dir = b.x < vp.width / 2 ? 1 : -1;
      await page.mouse.move(b.x, b.y);
      await page.mouse.down();
      await page.mouse.move(b.x + dir * 60, b.y - 60);
      await page.waitForTimeout(100);
      const held = await ball();
      expect(
        held && Math.hypot(held.x - b.x - dir * 60, held.y - b.y + 60),
      ).toBeLessThan(20);
    }).toPass({ timeout: 15_000, intervals: [700] });
    for (let k = 1; k <= 8; k++)
      await page.mouse.move(b0.x + dir * k * 25, b0.y - k * 20);
    await page.mouse.up();
    await expect
      .poll(async () => {
        const b = await ball();
        return !!b && dir * (b.x - b0.x) > 150;
      })
      .toBe(true);
  });
});

test.describe("the moon (P-MOON)", () => {
  test("a button with a name; an ordinary roll gets a caption", async ({
    page,
  }) => {
    await page.goto("/en");
    await settled(page);
    const moon = page.getByRole("button", {
      name: "Throw the moon. It is a twenty-sided die.",
    });
    await expect(moon).toBeVisible();
    // how long the caption stays, measured in the page
    await page.evaluate(() => {
      const w = window as unknown as { __cap: number[] };
      w.__cap = [];
      new MutationObserver(() => {
        const on = !!document.querySelector(".mooncap");
        if (on !== w.__cap.length % 2 > 0) w.__cap.push(performance.now());
      }).observe(document.body, { childList: true, subtree: true });
    });
    await rigged(page, ELEVEN, ".moon");
    const cap = page.locator(".mooncap[role=status]");
    await expect(cap).toHaveText(
      "11Creative DNA reads a whole video, hook to end card, and tags it on 14 layers.",
    );
    await expect(cap.locator("b")).toHaveText("11");
    await expect(cap).toHaveCount(0, { timeout: 10_000 });
    const [shown, gone] = await page.evaluate(
      () => (window as unknown as { __cap: number[] }).__cap,
    );
    // up for 5.2 s
    expect((gone ?? 0) - (shown ?? 0)).toBeGreaterThan(5000);
    expect((gone ?? 0) - (shown ?? 0)).toBeLessThan(6500);
  });

  test("phones: a small moon beside the motto, bigger on the Roof", async ({
    page,
  }) => {
    test.skip(!isMobile(page), "phone layout");
    await page.goto("/en");
    await settled(page);
    const box = await page.locator(".moon").boundingBox();
    if (!box) throw new Error("no moon");
    // half of --s: min(48vw, 25vh) = 187 px at 390×844
    expect(Math.round(box.width)).toBe(94);
    expect(box.x + box.width / 2).toBeGreaterThan(390 * 0.6);
    await toFloor(page, 0);
    await expect
      .poll(async () => (await page.locator(".moon").boundingBox())?.width)
      .toBeGreaterThan(187 * 1.4);
  });

  for (const [width, height] of [
    [360, 740],
    [390, 844],
    [430, 932],
  ] as const)
    for (const locale of ["tr", "en"])
      test(`phones: the resting die covers no text or link (${width}×${height} /${locale})`, async ({
        page,
      }) => {
        test.skip(!isMobile(page), "phone layout");
        await page.setViewportSize({ width, height });
        await page.goto(`/${locale}`);
        await settled(page);
        const seen = await page.evaluate(() => {
          const moon = document.querySelector(".moon");
          if (!moon) throw new Error("no moon");
          const die = moon.getBoundingClientRect();
          const hits = (r: DOMRect) =>
            r.width > 0 &&
            r.height > 0 &&
            r.left < die.right &&
            die.left < r.right &&
            r.top < die.bottom &&
            die.top < r.bottom;
          const covered: string[] = [];
          let checked = 0;
          const check = (name: string, rects: Iterable<DOMRect>) => {
            checked++;
            if ([...rects].some(hits)) covered.push(name);
          };
          for (const root of document.querySelectorAll(
            ".topbar, .lift, .hero, .side, .strip, .botnav",
          )) {
            // each line of text; the motto's letters are boxes of their own
            // (its font's line box is taller than the letters)
            const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
            for (let n = walk.nextNode(); n; n = walk.nextNode()) {
              const text = n.textContent?.trim();
              if (!text || n.parentElement?.closest(".motto")) continue;
              const range = document.createRange();
              range.selectNodeContents(n);
              check(text, range.getClientRects());
            }
            for (const el of root.querySelectorAll("a, button, .motto .word"))
              check(`<${el.tagName}> ${el.textContent}`, [
                el.getBoundingClientRect(),
              ]);
          }
          // the whole die is on screen and takes the tap at its centre
          const top = document.elementFromPoint(
            die.x + die.width / 2,
            die.y + die.height / 2,
          );
          return {
            covered,
            checked,
            width: die.width,
            inside:
              die.left >= 0 &&
              die.top >= 0 &&
              die.right <= innerWidth &&
              die.bottom <= innerHeight,
            tappable: moon.contains(top),
          };
        });
        expect(seen.covered).toEqual([]);
        expect(seen.checked).toBeGreaterThan(30);
        expect(seen.inside).toBe(true);
        expect(seen.width).toBeGreaterThan(80);
        expect(seen.tappable).toBe(true);
        // a real tap throws it
        await page.locator(".moon").click();
        await expect(page.locator(".moon.hop")).toHaveCount(1);
      });
});

test("phones: the toys stack, canvas first (P-MOB-10/11/13)", async ({
  page,
}) => {
  test.skip(!isMobile(page), "phone layout");
  test.slow();
  const cols = (sel: string) =>
    page
      .locator(sel)
      .first()
      .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" "));
  await page.goto("/en/quests/creative-factory");
  await settled(page);
  const pane = page.locator("#pane-forge");
  await expect(pane.locator(".duo canvas")).toBeVisible();
  expect(await cols("#pane-forge .duo")).toHaveLength(1);
  const canvasY = (await pane.locator(".duo > canvas").boundingBox())?.y ?? 0;
  const stagesY = (await pane.locator(".duo .pipe").boundingBox())?.y ?? 0;
  expect(canvasY).toBeLessThan(stagesY);
  expect(await cols("#pane-forge .wall")).toHaveLength(4);
  expect(await cols("#pane-forge .swap")).toHaveLength(1);
  const home = await pane.locator(".homes canvas").first().boundingBox();
  expect(Math.round(home?.height ?? 0)).toBe(140);

  await page.goto("/en/quests/leanbot");
  await settled(page);
  expect(await cols("#pane-leanbot .chats")).toHaveLength(1);

  await rigged(page, ELEVEN, ROLL);
  await expect(page.locator(".dice canvas")).toHaveCSS("width", "104px");

  await page.goto("/en");
  await settled(page);
  await tool(page, 2);
  const forge = page.locator("#pane-adforge");
  await forge.locator(".forge .btn.main").click();
  await expect(forge.locator(".tags button")).toHaveCount(10, {
    timeout: 10_000,
  });
  const v = await forge.locator(".variants canvas").first().boundingBox();
  expect(Math.round(v?.height ?? 0)).toBe(120);
});

test.describe("Alba's lines on the status line (P-ALBA-30)", () => {
  test("the hunt and a pet reach the status line", async ({ page }) => {
    test.slow();
    await page.goto("/en");
    await settled(page);
    await quietWorld(page);
    const said = await recordStatus(page);
    if (!isMobile(page)) {
      // the pointer is the laser: wiggle it on the floor beside her
      const vp = page.viewportSize() ?? { width: 1440, height: 900 };
      let k = 0;
      await expect
        .poll(
          async () => {
            const cv = await page.locator("#alba-layer canvas").boundingBox();
            if (cv) {
              const x = cv.x + cv.width / 2 - 170 + (k % 4) * 12;
              await page.mouse.move(
                Math.min(vp.width - 30, Math.max(30, x)),
                cv.y + cv.height * 0.85 - (k++ % 3) * 20,
                { steps: 4 },
              );
            }
            return said();
          },
          { timeout: 30_000, intervals: [300] },
        )
        .toEqual(
          expect.arrayContaining([
            expect.stringMatching(
              /^(One eye\. That is all you get for now\.|Physics is doing its best\.|She caught it\. She has no plan for this\.)$/,
            ),
          ]),
        );
      await page.mouse.move(vp.width / 2, 12); // the top bar: quiet
    }
    // a pet, wherever she is now: a spot on her that is not over the bowl
    // or another quiet zone (those swallow the press, as in the prototype)
    await expect
      .poll(
        async () => {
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
                [-26, -12],
                [26, -12],
              ] as const) {
                const px = x + dx * U;
                const py = feet + dy * U;
                const el = document.elementFromPoint(px, py);
                if (
                  el &&
                  !el.closest(
                    ".win,.topbar,.botnav,[data-quiet],button,a,input",
                  )
                )
                  return { x: px, y: py };
              }
              return null;
            });
          if (spot) await page.mouse.click(spot.x, spot.y);
          return said();
        },
        { timeout: 20_000, intervals: [2100] },
      )
      .toContain("Approved.");
  });
});

test.describe("the motto and the boot", () => {
  test("a kicked letter topples, flies and springs back into place", async ({
    page,
  }) => {
    await page.goto("/en");
    await settled(page);
    await quietWorld(page);
    const said = await recordStatus(page);
    const letter = page.locator(".f1 .motto .word").nth(3);
    // its transform, as it changes (in flight: set; locked again: "")
    await letter.evaluate((el) => {
      const seen: string[] = [];
      (el as Element & { __t?: string[] }).__t = seen;
      new MutationObserver(() => {
        const v = (el as HTMLElement).style.transform ? "moved" : "home";
        if (seen.at(-1) !== v) seen.push(v);
      }).observe(el, { attributes: true, attributeFilter: ["style"] });
    });
    await letter.click();
    await expect.poll(said).toContain("Load-bearing letter. Probably fine.");
    // ~1.7 s of free flight, then a damped spring home; the lock clears it.
    // (Alba running through the motto may knock it again meanwhile.)
    const flights = () =>
      letter.evaluate((el) => (el as Element & { __t?: string[] }).__t ?? []);
    await expect
      .poll(async () => (await flights()).at(-1), { timeout: 10_000 })
      .toBe("home");
    expect((await flights())[0]).toBe("moved");
  });

  test("the boot walk is real progress, and any key ends it", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const seen: string[] = [];
      (window as unknown as { __boot: string[] }).__boot = seen;
      new MutationObserver((recs) => {
        for (const r of recs) {
          const el = r.target as Element;
          if (r.attributeName === "aria-valuenow" && el.closest(".md-boot"))
            seen.push(el.getAttribute("aria-valuenow") ?? "");
        }
      }).observe(document, {
        attributes: true,
        subtree: true,
        attributeFilter: ["aria-valuenow"],
      });
    });
    await page.goto("/en");
    await expect(page.locator(".md-boot")).toHaveCount(0, { timeout: 4500 });
    const seen = await page.evaluate(
      () => (window as unknown as { __boot: string[] }).__boot,
    );
    expect(seen).toContain("80");
    expect(seen.at(-1)).toBe("100");

    await page.goto("/en/about");
    await expect(page.locator(".md-boot")).toBeVisible();
    await page.keyboard.press("a");
    await expect(page.locator(".md-boot")).toHaveCount(0, { timeout: 600 });
  });
});

test("a demo hidden mid-run (another tab in front) is usable again", async ({
  page,
}) => {
  test.slow();
  await page.goto("/en/quests/creative-factory");
  await settled(page);
  const pane = page.locator("#pane-forge");
  await expect(pane.locator(".pipe button")).toHaveCount(6);
  // start a step, then bring About to the front before it finishes
  await pane.evaluate((el) =>
    [...el.querySelectorAll<HTMLButtonElement>(".row button")]
      .find((b) => b.textContent === "Run step 1")
      ?.click(),
  );
  const about = page.locator(
    `${isMobile(page) ? ".botnav" : ".topbar nav"} a[data-nav="about"]`,
  );
  await about.click();
  await expect(page).toHaveURL(/\/en\/about$/);
  await page.locator("#tab-forge").click();
  await expect(page).toHaveURL(/\/en\/quests\/creative-factory$/);
  const main = pane.locator(".duo .row .btn.main");
  await expect(main).toBeEnabled({ timeout: 10_000 });
  await main.click();
  await expect(pane.locator(".pipe-log")).toHaveText(/^✓ .* written\.$/, {
    timeout: 10_000,
  });
});

test("quest windows and the Ad Forge never scroll sideways", async ({
  page,
}) => {
  test.slow();
  for (const slug of [
    "creative-factory",
    "creative-dna",
    "summoning-circle",
    "watchtower",
    "leanbot",
    "mimario",
    "social-media-agent",
    "medi-ai",
  ]) {
    await page.goto(`/tr/quests/${slug}`);
    await settled(page);
    const pane = page.locator(".frame .pane:not([hidden])").first();
    await expect(pane.locator("h2.h3").first()).toBeVisible();
    const over = await pane.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(over, slug).toBeLessThanOrEqual(0);
    const [vw, sw] = await page.evaluate(() => [
      innerWidth,
      document.documentElement.scrollWidth,
    ]);
    expect(sw, slug).toBe(vw);
  }
});
