/**
 * Creative DNA (P-QD-02…05): scan a toy ad into ten tags with evidence
 * boxes, the heat map, and the cost slider.
 */
import { expect, isMobile, ready, test } from "./helpers";

const URL = "/en/quests/creative-dna";

test("scan, evidence, another ad and the cost slider", async ({ page }) => {
  await page.goto(URL);
  await ready(page);
  const pane = page.locator("#pane-dna");
  const tags = pane.locator(".tags");
  await expect(tags).toHaveText("No tags yet.");

  await pane.getByRole("button", { name: "Scan this ad" }).click();
  // Another ad is ignored while scanning
  await pane.getByRole("button", { name: "Another ad" }).click();
  await expect(tags.locator("button")).toHaveCount(10, { timeout: 5000 });
  await expect(tags.locator("button").first()).toContainText("Hook");
  await expect(tags.locator("button").nth(9)).toContainText("Button");

  const hl = pane.locator(".hl");
  await expect(hl).toBeHidden();
  const hook = tags.locator("button").first();
  await hook.click();
  await expect(hook).toHaveAttribute("aria-pressed", "true");
  await expect(hl).toBeVisible();
  const palette = tags.locator("button").nth(6);
  await palette.click();
  await expect(hook).toHaveAttribute("aria-pressed", "false");
  await expect(palette).toHaveAttribute("aria-pressed", "true");
  // the palette tag points at the whole ad
  await expect(hl).toHaveAttribute("style", /left: 0%; top: 0%/);
  await palette.click();
  await expect(palette).toHaveAttribute("aria-pressed", "false");
  await expect(hl).toBeHidden();

  await pane.getByRole("button", { name: "Another ad" }).click();
  await expect(tags).toHaveText("No tags yet.");

  const slider = pane.locator(".slide input[type=range]");
  await expect(pane.locator(".slide label")).toHaveText(
    "Videos to tag: 10,000",
  );
  await expect(pane.locator(".slide output")).toHaveText("≈ $1,000");
  await slider.fill("20000");
  await expect(pane.locator(".slide label")).toHaveText(
    "Videos to tag: 20,000",
  );
  await expect(pane.locator(".slide output")).toHaveText("≈ $2,000");
  await expect(pane.locator(".dots")).toHaveAttribute(
    "aria-label",
    "565 small squares, one for each tag in the taxonomy",
  );
});

test("the heat map glows under the pointer", async ({ page }) => {
  test.skip(isMobile(page), "pointer hover");
  await page.goto(URL);
  await ready(page);
  const dots = page.locator("#pane-dna .dots");
  await dots.scrollIntoViewIfNeeded();
  const white = () =>
    dots.evaluate((c: HTMLCanvasElement) => {
      const d = c.getContext("2d")?.getImageData(0, 0, c.width, c.height);
      let n = 0;
      if (d)
        for (let i = 0; i < d.data.length; i += 4)
          if (d.data[i] === 241 && d.data[i + 1] === 255) n++;
      return n;
    });
  expect(await white()).toBe(0);
  const box = await dots.boundingBox();
  if (!box) throw new Error("no heat map");
  const y = box.y + box.height / 2;
  let x = box.x + box.width / 2;
  // squares cool within ~16 frames, so keep the pointer moving while looking
  await expect
    .poll(async () => {
      await page.mouse.move((x += 6), y);
      return white();
    })
    .toBeGreaterThan(0);
  // and cools down again
  await expect.poll(white, { timeout: 5000 }).toBe(0);
});

test("reduced motion: the scan lands at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(URL);
  await ready(page);
  const pane = page.locator("#pane-dna");
  await pane.getByRole("button", { name: "Scan this ad" }).click();
  await expect(pane.locator(".tags button")).toHaveCount(10, {
    timeout: 1000,
  });
});

test("Turkish: the demo runs from Turkish copy", async ({ page }) => {
  await page.goto("/tr/quests/creative-dna");
  await ready(page);
  const pane = page.locator("#pane-dna");
  await pane.locator(".duo .btn.main").click();
  await expect(pane.locator(".tags button")).toHaveCount(10, {
    timeout: 5000,
  });
  await expect(pane.locator(".slide label")).toHaveText(
    "Etiketlenecek video: 10.000",
  );
  await expect(pane.locator(".slide output")).toHaveText("≈ 1.000 $");
});
