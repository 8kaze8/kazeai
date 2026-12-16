/**
 * The Ad Forge (P-AD-01…19) and "Put it on the moon" (P-AD-17, P-MOON-08),
 * on desktop and mobile.
 */
import type { Locator, Page } from "@playwright/test";
import {
  expect,
  isMobile,
  record,
  recordToasts,
  settled,
  test,
} from "./helpers";

async function openForge(page: Page): Promise<Locator> {
  await page.goto("/en");
  await settled(page);
  await page.locator(".strip .tools button").nth(2).click();
  const pane = page.locator("#pane-adforge");
  await expect(pane.locator("h2").first()).toHaveText("Ad Forge");
  return pane;
}

const size = (c: Locator) =>
  c.evaluate((el: HTMLCanvasElement) => `${el.width}x${el.height}`);

test("pick, forge, read the tags, other homes, another take, PNG", async ({
  page,
}) => {
  const pane = await openForge(page);
  await expect(pane.locator(".lead").first()).toHaveText(
    "Pick three things. A tiny pipeline draws the ad in front of you, checks it, and tags it. No AI is called: it is all code and one cat.",
  );
  const pick = (name: string) =>
    pane.locator(".forge button", { hasText: name }).first();
  const bench = pane.locator(".bench canvas");
  const log = pane.locator(".steplog");
  const go = pane.locator(".forge .btn.main");

  // pickers (P-AD-03/04/06)
  await expect(pane.locator(".picks button")).toHaveText([
    "The Red Dot",
    "Endless Yarn",
    "Second Breakfast",
    "The Box",
  ]);
  await expect(pick("The Red Dot")).toHaveAttribute("aria-pressed", "true");
  const preview = pane.locator(".forge fieldset .meta");
  await expect(preview).toHaveText("“Bored at 3 a.m.?”");
  await pick("Secret").click();
  await expect(preview).toHaveText("“You will never catch it.”");
  await pick("Endless Yarn").click();
  await expect(preview).toHaveText("“It was always about the sofa.”");
  await pick("The Red Dot").click();
  await expect(log).toHaveText("The bench is empty.");
  await expect(bench).toHaveAttribute("aria-label", "Your ad appears here");
  await expect.poll(() => size(bench)).toBe("540x676");
  await pick("9:16").click();
  await expect.poll(() => size(bench)).toBe("540x960");
  await pick("4:5").click();
  await expect.poll(() => size(bench)).toBe("540x676");

  // forge it (P-AD-09/11/12/18)
  await expect(go).toHaveText("Forge it");
  const steps = await record(log);
  const toasts = await recordToasts(page);
  await go.click();
  await expect(go).toBeDisabled();
  await expect(log).toHaveText(
    /^check: contrast \d+\.\d:1 (pass|fail), safe area (pass|fail)$/,
    { timeout: 8000 },
  );
  await expect(go).toHaveText("Forge another", { timeout: 4000 });
  // the six steps, in order (P-AD-09)
  const lines = (await steps()).slice(1);
  expect(lines).toHaveLength(6);
  expect(lines[0]).toMatch(/^backdrop: \w+, palette “\w+”$/);
  expect(lines[1]).toBe("product: The Red Dot");
  expect(lines[2]).toMatch(/^talent: one cat, [a-z-]+$/);
  expect(lines.slice(3, 5)).toEqual(["copy: typing…", "button, brand line"]);
  await expect(go).toBeEnabled();
  await expect(pane.locator(".forge-md [role=progressbar]")).toHaveAttribute(
    "aria-valuenow",
    "100",
  );
  await expect(bench).toHaveAttribute(
    "aria-label",
    "Generated ad for The Red Dot. Headline: You will never catch it.",
  );
  await expect.poll(toasts).toContain("Your First Creative");
  await expect(page.locator(".strip .tools b")).toHaveText("1/26");

  // Creative DNA (P-AD-13)
  const tags = pane.locator(".tags button");
  await expect(tags).toHaveCount(10);
  await expect(tags.locator("small")).toHaveText([
    "Hook",
    "Words",
    "Layout",
    "Product",
    "Talent",
    "Pose",
    "Palette",
    "Backdrop",
    "Contrast",
    "Button",
  ]);
  await expect(tags.nth(0).locator("b")).toHaveText("Secret");
  await expect(tags.nth(1).locator("b")).toHaveText("5 in the headline");
  await expect(tags.nth(9).locator("b")).toHaveText("Pounce now");
  const hl = pane.locator(".sheetx .hl");
  await expect(hl).toBeHidden();
  await tags.nth(0).click();
  await expect(tags.nth(0)).toHaveAttribute("aria-pressed", "true");
  await expect(hl).toBeVisible();
  await tags.nth(0).click();
  await expect(tags.nth(0)).toHaveAttribute("aria-pressed", "false");
  await expect(hl).toBeHidden();

  // other homes (P-AD-14) and a format switch after forging (P-AD-06)
  const variants = pane.locator(".variants button");
  await expect(variants).toHaveText([
    "4:5 Feed",
    "9:16 Reels · TikTok",
    "1:1 Square",
  ]);
  await expect(variants.nth(0)).toHaveAttribute("aria-pressed", "true");
  await expect
    .poll(() => size(variants.nth(2).locator("canvas")))
    .toBe("270x270");
  await variants.nth(2).click();
  await expect.poll(() => size(bench)).toBe("540x540");
  await expect(variants.nth(2)).toHaveAttribute("aria-pressed", "true");
  await expect(pick("1:1")).toHaveAttribute("aria-pressed", "true");
  await pick("9:16").click();
  await expect.poll(() => size(bench)).toBe("540x960");

  // Download PNG (P-AD-16)
  const [dl] = await Promise.all([
    page.waitForEvent("download"),
    pane.getByRole("button", { name: "Download PNG" }).click(),
  ]);
  expect(dl.suggestedFilename()).toBe("ad-forge-laser-9x16.png");

  // Another take (P-AD-15): same product and hook, a new forge
  await pane.getByRole("button", { name: "Another take" }).click();
  await expect(go).toBeDisabled();
  await expect(go).toBeEnabled({ timeout: 8000 });
  await expect(bench).toHaveAttribute(
    "aria-label",
    "Generated ad for The Red Dot. Headline: You will never catch it.",
  );

  // single column on phones (P-AD-19)
  const cols = await pane
    .locator(".forge")
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" "));
  expect(cols.length).toBe(isMobile(page) ? 1 : 2);
  const [vw, sw] = await page.evaluate(() => [
    innerWidth,
    document.documentElement.scrollWidth,
  ]);
  expect(sw).toBe(vw);
  const inner = await pane.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(inner).toBeLessThanOrEqual(0);
});

test.describe("reduced motion", () => {
  // the forge is instant and the moon draws one still frame
  test.use({ reducedMotion: "reduce" });

  test("Put it on the moon: Roof, a skinned D20 and the status line", async ({
    page,
  }) => {
    const pane = await openForge(page);
    const moon = page.locator(".moon canvas");
    const pixels = () => moon.evaluate((c: HTMLCanvasElement) => c.toDataURL());
    const bare = await pixels();
    const go = pane.locator(".forge .btn.main");
    await go.click();
    // P-RM-11: the six steps complete at once
    await expect(go).toHaveText("Forge another", { timeout: 1500 });
    await expect(pane.locator(".tags button")).toHaveCount(10);
    const said = await record(page.locator(".side"));
    await pane.getByRole("button", { name: "Put it on the moon" }).click();
    await expect(page.locator(".frame")).toBeHidden();
    await expect(page.locator(".os")).toHaveAttribute("data-scene", "0");
    // world tips may follow on the same line
    await expect.poll(said).toContain("Your ad is on the moon.");
    await expect.poll(pixels).not.toBe(bare);
  });
});

test("the Roof's second button opens the Ad Forge (P-AD-02)", async ({
  page,
}) => {
  await page.goto("/en");
  await settled(page);
  await page.locator(".lift button").first().click();
  await expect(page.locator(".os")).toHaveAttribute("data-scene", "0");
  await page.getByRole("button", { name: "Project an ad on it" }).click();
  await expect(page.locator("#pane-adforge h2").first()).toHaveText("Ad Forge");
});

test("the Creative Factory's buttons and the Loot curio open it too", async ({
  page,
}) => {
  await page.goto("/en/quests/creative-factory");
  await settled(page);
  const row = page.locator("#pane-forge .facts + .row");
  await expect(row.locator(".btn")).toHaveText([
    "Make your own ad",
    "The C‘ad’apult",
    "Creative DNA",
    "The Babel Gate",
  ]);
  await expect(row.locator("a", { hasText: "Creative DNA" })).toHaveAttribute(
    "href",
    "/en/quests/creative-dna",
  );
  await row.getByRole("button", { name: "Make your own ad" }).click();
  await expect(page.locator("#pane-adforge h2").first()).toHaveText("Ad Forge");
  await page.goto("/en/inventory");
  await settled(page);
  await page
    .locator("#pane-inventory .bagx button", { hasText: "Use the Ad Forge" })
    .click();
  await expect(page.locator("#pane-adforge h2").first()).toHaveText("Ad Forge");
});

test("Turkish Ad Forge forges with Turkish words", async ({ page }) => {
  await page.goto("/tr");
  await settled(page);
  await page.locator(".strip .tools button").nth(2).click();
  const pane = page.locator("#pane-adforge");
  await expect(pane.locator(".forge fieldset .meta")).toHaveText(
    "“Gece 3'te canın mı sıkıldı?”",
  );
  await pane.locator(".forge .btn.main").click();
  await expect(pane.locator(".steplog")).toHaveText(
    /^kontrol: kontrast \d+,\d:1 (geçti|kaldı), güvenli alan (geçti|kaldı)$/,
    { timeout: 8000 },
  );
  await expect(pane.locator(".tags button small").first()).toHaveText("Hook");
  await expect(pane.locator(".tags button small").nth(1)).toHaveText("Kelime");
});
