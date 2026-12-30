/**
 * The rest of the shell: the world meter's buttons, the hobbit clock, the
 * window's drag/eyes/paw meter, the quest bonus die, the CV print view, the
 * Lab deep link skipping the boot walk and the hidden-tab title.
 */
import {
  expect,
  isMobile,
  openMore,
  ready,
  test,
  worldMeter,
  closeMore,
} from "./helpers";

test("Wake the whole world / Keep the world asleep (P-WORLD-05/06)", async ({
  page,
}) => {
  await page.goto("/en");
  await ready(page);
  const world = await worldMeter(page);
  await world.locator("button", { hasText: "Wake the whole world" }).click();
  await expect(world.locator(".st")).toHaveText("Wide awake");
  await expect(world.locator(".pips i.on")).toHaveCount(5);
  await expect(
    world.locator("button", { hasText: "Wake the whole world" }),
  ).toBeHidden();
  const calm = world.locator("button[aria-pressed]");
  await expect(calm).toBeFocused();
  await expect(page.locator(".f1 .side")).toHaveText(
    "Wide awake. Every torch is lit.",
  );
  await expect(page.locator(".f2 .room.lit")).toHaveCount(16);
  await calm.click();
  await expect(calm).toHaveAttribute("aria-pressed", "true");
  await expect(calm).toHaveText("Let it wake up");
  await expect(world.locator(".st")).toHaveText("The world is asleep");
  await expect(page.locator(".toys button[aria-pressed=true]")).toHaveText(
    "Nap",
  );
  await expect(page.locator(".f2 .room.lit")).toHaveCount(0);
  await calm.click();
  await expect(calm).toHaveText("Keep the world asleep");
  await expect(page.locator(".toys button[aria-pressed=true]")).toHaveText(
    // a phone leaves her asleep until she is tapped
    isMobile(page) ? "Nap" : "Laser",
  );
});

test("the clock shows HH:MM and switches to hobbit time", async ({ page }) => {
  await page.goto("/en");
  await ready(page);
  const clock = isMobile(page)
    ? (await openMore(page)).locator(".clock")
    : page.locator(".topbar .clock");
  await expect(clock).toHaveAttribute(
    "aria-label",
    "Clock. Switch to hobbit time",
  );
  await expect(clock).toHaveText(/^\d\d:\d\d$/);
  await clock.click();
  await expect(clock).toHaveText(
    /^(asleep, obviously|breakfast|second breakfast|elevenses|luncheon|afternoon tea|dinner|supper|one last snack)$/,
  );
});

test("the window drags by its bar, stays on screen, and the eyes follow", async ({
  page,
}) => {
  test.skip(isMobile(page), "no dragging on phones");
  await page.goto("/en/about");
  await ready(page);
  const frame = page.locator(".frame");
  const before = await frame.boundingBox();
  const eyes = await page.locator(".frame .eyes").boundingBox();
  await page.mouse.move(eyes!.x + 6, eyes!.y + 6);
  await page.mouse.down();
  await page.mouse.move(eyes!.x - 300, eyes!.y + 110, { steps: 8 });
  await page.mouse.up();
  const after = await frame.boundingBox();
  expect(Math.round(after!.x - before!.x)).toBeLessThan(-250);
  expect(Math.round(after!.y - before!.y)).toBeGreaterThan(80);
  // far off screen: clamped (≥ 120 px stay visible, top ≥ 74)
  await page.mouse.move(after!.x + 400, after!.y + 20);
  await page.mouse.down();
  await page.mouse.move(-3000, -3000, { steps: 4 });
  await page.mouse.up();
  const clamped = await frame.boundingBox();
  expect(Math.round(clamped!.x + clamped!.width)).toBe(120);
  expect(Math.round(clamped!.y)).toBe(74);
  await page.mouse.move(1400, 880);
  const ex = await frame.evaluate((f) => f.style.getPropertyValue("--ex"));
  expect(Number(ex)).toBeGreaterThan(0.5);
});

test("the paw prints follow the reading position", async ({ page }) => {
  await page.goto("/en/cv");
  await ready(page);
  const paws = page.locator(".frame .fr-paws .od-icon.on");
  const pane = page.locator("#pane-cv");
  await pane.evaluate((p) => (p.scrollTop = 0));
  await expect(paws).toHaveCount(0);
  await pane.evaluate(
    (p) => (p.scrollTop = (p.scrollHeight - p.clientHeight) / 2),
  );
  await expect(paws).toHaveCount(7);
  await pane.evaluate((p) => (p.scrollTop = p.scrollHeight));
  await expect(paws).toHaveCount(14);
});

test("the quest bonus die rolls a note", async ({ page }) => {
  await page.goto("/en/quests/leanbot");
  await ready(page);
  const roll = page.locator("#pane-leanbot .roll");
  await expect(roll.locator("p")).toHaveText(
    "Twenties are celebrated. Ones are remembered.",
  );
  await roll.locator("button").click();
  await expect(roll.locator("button")).toHaveText("Roll again", {
    timeout: 4000,
  });
  await expect(roll.locator("p")).toHaveText(/^\d{1,2}\. .+/);
});

test("printing the CV shows only the CV (P-VIEW-09)", async ({ page }) => {
  test.skip(isMobile(page), "print layout is the same");
  await page.goto("/en/cv");
  await ready(page);
  await page.evaluate(() => {
    window.print = () => {};
  });
  await page.locator("#pane-cv button", { hasText: "Print this page" }).click();
  await page.emulateMedia({ media: "print" });
  await page.evaluate(() =>
    document.querySelector(".os")?.classList.add("print-cv"),
  );
  await expect(page.locator(".topbar")).toBeHidden();
  await expect(page.locator(".strip")).toBeHidden();
  await expect(page.locator(".frame .fr-top")).toBeHidden();
  for (const el of await page.locator("#pane-cv .noprint").all())
    await expect(el).toBeHidden();
  await expect(page.locator("#pane-cv h1")).toBeVisible();
  const color = await page
    .locator("#pane-cv h1")
    .evaluate((h) => getComputedStyle(h).color);
  expect(color).toBe("rgb(17, 17, 17)");
});

test("a deep link into the Lab skips the boot walk (P-BOOT-06)", async ({
  page,
}) => {
  await page.goto("/en/research/ai-coding-agent-guardrails-hooks-code-review");
  await expect(page.locator(".md-boot")).toHaveCount(0);
  await page.goto("/en/about");
  await expect(page.locator(".md-boot")).toHaveCount(1);
});

test("the tab title changes while the tab is hidden (P-BOOT-12)", async ({
  page,
}) => {
  await page.goto("/en");
  await ready(page);
  const title = await page.title();
  expect(title).toBe(
    "Kadir Zeyrek · Creative Technologist & MarTech AI Engineer",
  );
  // Headless tabs never become hidden: emulate the visibility change.
  const setHidden = (hidden: boolean) =>
    page.evaluate((h) => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        get: () => h,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
  await setHidden(true);
  expect(await page.evaluate(() => document.title)).toBe(
    "Alba is judging your other tabs",
  );
  await setHidden(false);
  expect(await page.evaluate(() => document.title)).toBe(title);
});
