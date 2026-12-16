/**
 * The Summoning Circle (P-QM-02…06): call one server by click or keyboard,
 * or make a whole ad with all five while the Mordor bar walks.
 */
import { expect, ready, test } from "./helpers";

const URL = "/en/quests/summoning-circle";

test("call one server, by click and by keyboard", async ({ page }) => {
  await page.goto(URL);
  await ready(page);
  const pane = page.locator("#pane-mcp");
  const con = pane.locator(".console");
  await expect(con).toHaveText("Tap a server.");
  await expect(pane.locator(".circle [role=button]")).toHaveCount(5);

  await pane.getByRole("button", { name: "Call fal.ai" }).click();
  await expect(con).toContainText("“Images and video, please.”");
  await expect(con).toContainText(
    "fal.ai: generate_video → a cat, a moon, four seconds",
  );
  await expect(con).toContainText("✓ done");
  // the link stays faintly lit, the node turns cyan
  await expect(pane.locator("[data-links] path").first()).toHaveAttribute(
    "opacity",
    "0.25",
  );
  await expect(pane.locator("[data-links] path").nth(1)).toHaveAttribute(
    "opacity",
    "0",
  );

  const gemini = pane.getByRole("button", { name: "Call Gemini" });
  await gemini.focus();
  await page.keyboard.press("Enter");
  await expect(con).toContainText("“Reads what it sees, please.”");
  await expect(con).toContainText("✓ done");
  await gemini.focus();
  await page.keyboard.press(" ");
  await expect(con).toContainText("Gemini: read_creative");
});

test("make a whole ad: five servers, in order, one fifth each", async ({
  page,
}) => {
  await page.goto(URL);
  await ready(page);
  const pane = page.locator("#pane-mcp");
  const con = pane.locator(".console");
  const bar = pane.locator(".md[role=progressbar]");
  await expect(bar).toHaveAttribute("aria-label", "Servers called");
  // one sequence at a time: a server click 200 ms in is ignored
  await pane.evaluate(async (el) => {
    [...el.querySelectorAll("button")]
      .find((b) => b.textContent === "Make a whole ad")
      ?.click();
    await new Promise((r) => setTimeout(r, 200));
    el.querySelector('[aria-label="Call MiniMax"]')?.dispatchEvent(
      new MouseEvent("click", { bubbles: true }),
    );
  });
  await expect(con).toHaveText(
    [
      "“An ad for second breakfast. Make it dramatic.”",
      "Pixabay: search → “kitchen, night, empty bowl”",
      "fal.ai: generate_video → a cat, a moon, four seconds",
      "MiniMax: generate_clip → tail, slow swish",
      "ElevenLabs: speak → “The bowl was never full.”",
      "Gemini: read_creative → hook, pace, palette, talent",
      "✓ one ad, five servers, zero tabs",
    ].join("\n"),
    { timeout: 8000 },
  );
  await expect(bar).toHaveAttribute("aria-valuenow", "100", {
    timeout: 10_000,
  });
});

test("reduced motion and Turkish copy", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tr/quests/summoning-circle");
  await ready(page);
  const pane = page.locator("#pane-mcp");
  await pane.getByRole("button", { name: "Koca bir reklam yap" }).click();
  await expect(pane.locator(".console")).toContainText(
    "✓ bir reklam, beş server, sıfır sekme",
    { timeout: 2000 },
  );
});
