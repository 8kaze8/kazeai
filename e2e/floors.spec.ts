/**
 * The tower: lift buttons, the wheel, PageUp/PageDown, swipes on touch
 * screens (P-DEC-06), floor URLs, deep links landing where the content
 * lives, and the status line on every screen size (P-DEC-04).
 */
import {
  expect,
  isMobile,
  ready,
  scene,
  test,
  toFloor,
  openMore,
  closeMore,
} from "./helpers";

test("lift buttons move the camera and the URL follows the floor", async ({
  page,
}) => {
  await page.goto("/en");
  await ready(page);
  await toFloor(page, 2);
  await expect(page.locator(".os")).toHaveAttribute("data-scene", "2");
  await expect(page).toHaveURL(/\/en\/quests$/);
  if (isMobile(page)) {
    const sheet = await openMore(page);
    await expect(sheet.locator('[data-floor="dungeon"]')).toHaveAttribute(
      "aria-current",
      "true",
    );
    await closeMore(page);
  } else
    await expect(page.locator(".lift button").nth(2)).toHaveAttribute(
      "aria-current",
      "true",
    );
  await expect(page.locator("section.f2")).not.toHaveAttribute("inert");
  await expect(page.locator("section.f1")).toHaveAttribute("inert", "");
  await toFloor(page, 3);
  await expect(page).toHaveURL(/\/en\/research$/);
  await toFloor(page, 0);
  expect(await scene(page)).toBe("0");
  await expect(page).toHaveURL(/\/en$/);
});

test("PageDown / PageUp change floors when no window is open", async ({
  page,
}) => {
  test.skip(isMobile(page), "keyboard paging is a desktop path");
  await page.goto("/en");
  await ready(page);
  await page.keyboard.press("PageDown");
  await expect(page.locator(".os")).toHaveAttribute("data-scene", "2");
  await page.keyboard.press("PageUp");
  await page.keyboard.press("PageUp");
  await expect(page.locator(".os")).toHaveAttribute("data-scene", "0");
});

test("the wheel changes one floor at a time, not over a window", async ({
  page,
}) => {
  test.skip(isMobile(page), "no wheel on phones");
  await page.goto("/en");
  await ready(page);
  await page.mouse.move(700, 450);
  // Two notches in a row: the second falls inside the 1 s cooldown.
  await page.evaluate(() => {
    for (let i = 0; i < 2; i++)
      document
        .elementFromPoint(700, 450)
        ?.dispatchEvent(
          new WheelEvent("wheel", { deltaY: 120, bubbles: true }),
        );
  });
  await expect(page.locator(".os")).toHaveAttribute("data-scene", "2");
  await page.waitForTimeout(300);
  expect(await scene(page)).toBe("2");
  await page.waitForTimeout(1000);
  await page.mouse.wheel(0, -120);
  await expect(page.locator(".os")).toHaveAttribute("data-scene", "1");
  await page.goto("/en/about");
  await ready(page);
  const pane = await page.locator("#pane-about").boundingBox();
  await page.mouse.move((pane?.x ?? 0) + 50, (pane?.y ?? 0) + 50);
  await page.mouse.wheel(0, 200);
  await page.waitForTimeout(400);
  expect(await scene(page)).toBe("1");
});

test("a vertical swipe changes floors on touch screens", async ({ page }) => {
  test.skip(!isMobile(page), "touch");
  await page.goto("/en");
  await ready(page);
  const cdp = await page.context().newCDPSession(page);
  const swipe = async (from: number, to: number) => {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: 30, y: from }],
    });
    for (let i = 1; i <= 6; i++)
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: 30, y: from + ((to - from) * i) / 6 }],
      });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  };
  await swipe(600, 380); // finger up → one floor down
  await expect(page.locator(".os")).toHaveAttribute("data-scene", "2");
  await expect(page).toHaveURL(/\/en\/quests$/);
  // The Dungeon scrolls on phones: swiping down from its top goes back up.
  await swipe(300, 560);
  await expect(page.locator(".os")).toHaveAttribute("data-scene", "1");
});

test("deep links land where the content lives", async ({ page }) => {
  await page.goto("/en/quests/watchtower");
  await ready(page);
  expect(await scene(page)).toBe("2");
  await expect(page.locator(".frame")).toBeVisible();
  await page.goto("/tr/research/claude-code-hook-yapay-zeka-kod-inceleme");
  expect(await scene(page)).toBe("3");
  await page.goto("/en/cv");
  expect(await scene(page)).toBe("1");
});

test("the Quests link closes the window, goes down and focuses the first room", async ({
  page,
}) => {
  await page.goto("/en/about");
  await ready(page);
  const quests = page.locator(
    `${isMobile(page) ? ".botnav" : ".topbar nav"} a[data-nav="quests"]`,
  );
  await quests.click();
  await expect(page).toHaveURL(/\/en\/quests$/);
  await expect(page.locator(".frame")).toBeHidden();
  await expect(page.locator(".os")).toHaveAttribute("data-scene", "2");
  await expect(page.locator(".f2 .room .enter").first()).toBeFocused();
});

test("the status line is visible on every screen size (P-DEC-04)", async ({
  page,
}) => {
  await page.goto("/en");
  await ready(page);
  const side = page.locator(".side");
  await expect(side).toBeVisible();
  // The first line ("Letters are clickable. So is the moon.") gives way to
  // cat lines once the self-play laser wakes her, so any line will do here.
  await expect(side).toHaveText(/\S/);
  const box = await side.boundingBox();
  const vp = page.viewportSize();
  expect(box && vp && box.x >= 0 && box.x + box.width <= vp.width).toBe(true);
});
