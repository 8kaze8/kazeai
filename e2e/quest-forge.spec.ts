/**
 * The Creative Factory's demo (P-QF-02…14): pipeline, plug, library,
 * before/after, fatigue and platforms, on desktop and mobile.
 */
import type { Locator, Page } from "@playwright/test";
import { expect, ready, record, test } from "./helpers";

const URL = "/en/quests/creative-factory";

async function open(page: Page) {
  await page.goto(URL);
  await ready(page);
  const pane = page.locator("#pane-forge");
  await expect(pane.locator(".pipe button")).toHaveCount(6);
  return pane;
}

/**
 * Starts a step and pulls the plug 300 ms into its 1.3 s, inside the page:
 * the driver's own click latency under parallel load can exceed a step.
 */
async function runThenPull(pane: Locator, run: string) {
  await expect(pane.getByRole("button", { name: run })).toBeEnabled();
  await pane.evaluate(async (el, run) => {
    const btn = (t: string) =>
      [...el.querySelectorAll<HTMLButtonElement>(".row button")].find(
        (b) => b.textContent === t,
      );
    btn(run)?.click();
    await new Promise((r) => setTimeout(r, 300));
    btn("Pull the plug")?.click();
  }, run);
}

test("a stage shows its description without running; one step runs", async ({
  page,
}) => {
  const pane = await open(page);
  const log = pane.locator(".pipe-log");
  await expect(log).toHaveText("Ready. A toy model of the real thing.");
  const stages = pane.locator(".pipe button");
  await stages.nth(2).click();
  await expect(stages.nth(2)).toHaveAttribute("aria-pressed", "true");
  await expect(pane.locator(".pipe-say")).toContainText(
    "Brand rules and compliance",
  );
  await expect(log).toHaveText("Ready. A toy model of the real thing.");

  const said = await record(log);
  const plug = await record(
    pane.getByRole("button", { name: "Pull the plug" }),
    "disabled",
  );
  await pane.getByRole("button", { name: "Run step 1" }).click();
  await expect(stages.nth(0)).toHaveAttribute("aria-pressed", "true");
  await expect(log).toHaveText("✓ brief.md saved. Checkpoint 1 written.", {
    timeout: 8000,
  });
  // while it ran: its log line, and a plug you could pull
  expect(await said()).toEqual([
    "Ready. A toy model of the real thing.",
    "Step 1 of 6: brief…",
    "✓ brief.md saved. Checkpoint 1 written.",
  ]);
  expect(await plug()).toEqual(["true", "false", "true"]);
  await expect(stages.nth(0)).toHaveClass("ok");
  await expect(pane.getByRole("button", { name: "Run step 2" })).toBeEnabled();
  await expect(
    pane.getByRole("button", { name: "Pull the plug" }),
  ).toBeDisabled();
});

test("run the rest finishes the pipeline; start over brings a new brief", async ({
  page,
}) => {
  const pane = await open(page);
  const log = pane.locator(".pipe-log");
  const rest = pane.getByRole("button", { name: "Run the rest" });
  await rest.click();
  await expect(log).toHaveText("✓ report posted. Checkpoint 6 written.", {
    timeout: 15_000,
  });
  await expect(pane.locator(".pipe button.ok")).toHaveCount(6);
  await expect(rest).toBeHidden();
  const again = pane.getByRole("button", { name: "Start over" });
  await expect(again).toBeEnabled();
  await again.click();
  await expect(log).toHaveText("A new brief. Ready.");
  await expect(pane.locator(".pipe button.ok")).toHaveCount(0);
  await expect(pane.getByRole("button", { name: "Run step 1" })).toBeVisible();
  await expect(rest).toBeVisible();
});

test("pulling the plug resumes from the last checkpoint", async ({ page }) => {
  const pane = await open(page);
  const log = pane.locator(".pipe-log");
  const stages = pane.locator(".pipe button");
  // Every log line and walker state, in order: some only last about a
  // second, which a polling assertion can miss on a busy machine.
  await pane.evaluate((el) => {
    const h: string[] = [];
    (window as unknown as { __plug: string[] }).__plug = h;
    const line = el.querySelector(".pipe-log");
    const md = el.querySelector(".pipe-md .md");
    if (!line || !md) throw new Error("pipeline markup");
    new MutationObserver(() => {
      if (h.at(-1) !== line.textContent) h.push(line.textContent ?? "");
    }).observe(line, { childList: true, characterData: true, subtree: true });
    let down = false;
    new MutationObserver(() => {
      const now = md.classList.contains("md-down");
      if (now !== down) h.push(now ? "[down]" : "[up]");
      down = now;
    }).observe(md, { attributes: true, attributeFilter: ["class"] });
  });
  const history = () =>
    page.evaluate(() => (window as unknown as { __plug: string[] }).__plug);

  await runThenPull(pane, "Run step 1");
  await expect(stages.nth(0)).toHaveClass(/dead|run|ok/);
  await expect(log).toHaveText("✓ brief.md saved. Checkpoint 1 written.", {
    timeout: 8000,
  });
  await runThenPull(pane, "Run step 2");
  await expect(log).toHaveText("✓ creative rendered. Checkpoint 2 written.", {
    timeout: 8000,
  });
  await expect(stages.nth(1)).toHaveClass("ok");
  await expect(
    pane.getByRole("button", { name: "Pull the plug" }),
  ).toBeDisabled();
  const h = await history();
  // the walker lay down once per pull and got up again
  expect(h.filter((l) => l === "[down]")).toHaveLength(2);
  expect(h.filter((l) => l === "[up]")).toHaveLength(2);
  expect(h.filter((l) => !l.startsWith("["))).toEqual([
    "Step 1 of 6: brief…",
    "Process killed in step 1.",
    "Awake again. Nothing was lost.",
    "Step 1 of 6: brief…",
    "✓ brief.md saved. Checkpoint 1 written.",
    "Step 2 of 6: create…",
    "Process killed in step 2.",
    "Awake again. Checkpoint 1 found, so steps 1 to 1 are not repeated.",
    "Step 2 of 6: create…",
    "✓ creative rendered. Checkpoint 2 written.",
  ]);
});

test("the library filters and finds more like an ad", async ({ page }) => {
  const pane = await open(page);
  const count = pane.locator(".lab .note[role=status]");
  const chip = (name: string) =>
    pane.locator(".lab .opt button", { hasText: name }).first();
  await expect(count).toHaveText("12 of 12");
  await chip("Question").click();
  await expect(chip("Question")).toHaveAttribute("aria-pressed", "true");
  await expect(count).toHaveText("3 of 12");
  await expect(pane.locator(".wall button.off")).toHaveCount(9);
  await chip("Talent first").click();
  await expect(count).toHaveText("1 of 12");
  await chip("Mid-leap").click();
  await expect(count).toHaveText(
    "0 of 12. Nobody has made that ad yet. That is also an answer.",
  );
  await chip("Mid-leap").click();
  await expect(chip("Mid-leap")).toHaveAttribute("aria-pressed", "false");
  await expect(count).toHaveText("1 of 12");

  // Toy ad 4 (The Box, secret hook, headline first): more like it.
  await pane.getByRole("button", { name: /^Toy ad 4:/ }).click();
  await expect(chip("Headline first")).toHaveAttribute("aria-pressed", "true");
  await expect(chip("Question")).toHaveAttribute("aria-pressed", "false");
  await expect(count).toHaveText("5 of 12");
});

test("before/after cards, fatigue and platforms", async ({ page }) => {
  test.slow();
  const pane = await open(page);
  const err = pane.locator(".swap button").first();
  await expect(err).toHaveAttribute("aria-pressed", "false");
  await expect(err).toContainText("Shaky");
  await expect(err).toContainText(
    "Before. Spring 2026. Toy dots, not the count.",
  );
  await err.click();
  await expect(err).toHaveAttribute("aria-pressed", "true");
  await expect(err).toContainText("Near-perfect");
  await expect(err).toContainText(
    "After. November 2026. Toy dots, not the count.",
  );
  const dash = pane.locator(".swap button").nth(1);
  await dash.click();
  await expect(dash).toContainText("0.7 s");
  await expect(dash).toContainText("After. Time for none.");

  const fat = pane.locator("[data-fat]");
  const slider = pane.locator(".lab input[type=range]");
  await expect(fat).toHaveText("Agent: fresh. Leave it alone.");
  await slider.fill("25");
  await expect(pane.locator("[data-day]")).toHaveText("25");
  await expect(fat).toHaveText(
    "Agent: this one is tired. Time for a new creative.",
  );
  await pane.getByRole("button", { name: "Swap in a new creative" }).click();
  await expect(fat).toHaveText("Agent: fresh. Leave it alone.");
  await slider.fill("10");
  await expect(fat).toHaveText(
    "Agent: past its best, still earning its place.",
  );

  const homes = pane.locator(".homes figure");
  await expect(homes).toHaveCount(3);
  await expect(pane.locator(".homes figure.off")).toHaveCount(0);
  const tiktok = pane.locator(".lab .opt button", { hasText: "TikTok" });
  await tiktok.click();
  await expect(tiktok).toHaveAttribute("aria-pressed", "false");
  await expect(homes.nth(1)).toHaveClass("off");
  await tiktok.click();
  await expect(pane.locator(".homes figure.off")).toHaveCount(0);
  const w = await pane
    .locator(".homes canvas")
    .nth(2)
    .evaluate((c: HTMLCanvasElement) => [c.width, c.height]);
  expect(w).toEqual([480, 270]);
});

test("reduced motion: the pipeline runs through at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const pane = await open(page);
  await pane.getByRole("button", { name: "Run the rest" }).click();
  await expect(pane.locator(".pipe-log")).toHaveText(
    "✓ report posted. Checkpoint 6 written.",
    { timeout: 4000 },
  );
});

test("the Turkish quest has the demo too", async ({ page }) => {
  await page.goto("/tr/quests/creative-factory");
  await ready(page);
  const pane = page.locator("#pane-forge");
  await expect(pane.locator(".pipe button")).toHaveCount(6);
  await expect(pane.locator(".wall button")).toHaveCount(12);
  await expect(pane.locator(".pipe-log")).not.toBeEmpty();
});
