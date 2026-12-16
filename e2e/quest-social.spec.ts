/**
 * Social Media Agent (P-QS-02/03/04): a toy Telegram chat with a content
 * crew. One command at a time, "typing…", then the agent; seven bubbles max.
 */
import { expect, ready, record, test } from "./helpers";

test("the content crew answers every command", async ({ page }) => {
  await page.goto("/en/quests/social-media-agent");
  await ready(page);
  const pane = page.locator("#pane-social");
  const log = pane.locator(".chat .log");
  const bubs = log.locator(".bub");
  const cmd = (c: string) => pane.locator(`.opt button[data-c="${c}"]`);
  const last = bubs.last();

  await expect(bubs).toHaveCount(1);
  await expect(bubs.first()).toHaveText("What are we posting today?");
  await expect(pane.locator(".chat h3")).toHaveText("Content crew");
  await expect(
    pane.getByText("A toy chat. Its only client is a cat."),
  ).toHaveClass("meta");

  // a draft before any idea writes for the first idea
  const chat = await record(log);
  await cmd("/draft").click();
  await expect(log.locator(".bub.me").last()).toHaveText("/draft");
  await expect(last).toHaveText(
    "Writing agent: “It was like that when I got here. A thread.”",
  );
  // the agent was typing first
  expect((await chat()).some((t) => t.endsWith("typing…"))).toBe(true);

  await cmd("/idea").click();
  await expect(last).toHaveText(
    "Idea agent: “Things I pushed off a table this week.” Eleven slides.",
  );
  await cmd("/idea").click();
  await expect(last).toHaveText(
    "Idea agent: “A day in the life.” Sixteen hours of it are a nap.",
  );
  await cmd("/draft").click();
  await expect(last).toHaveText(
    "Writing agent: “08:00 nap. 12:00 bigger nap. Consistency is everything.”",
  );

  await cmd("/image").click();
  const img = log.locator(".bub canvas[role=img]");
  await expect(img).toHaveCount(1);
  await expect(img).toHaveAttribute("aria-label", "A generated post image");
  await expect
    .poll(() => img.evaluate((c: HTMLCanvasElement) => c.width))
    .toBe(270);

  await cmd("/schedule").click();
  await expect(last).toHaveText(
    "Scheduling agent: Approved by you. Booked for 03:00. The audience is awake. So is she.",
  );
  // 1 + 5 × 2 = 11 bubbles were sent; only the last seven stay
  await expect(bubs).toHaveCount(7);
  await expect(log.getByText("What are we posting today?")).toHaveCount(0);
});

test("one command at a time", async ({ page }) => {
  await page.goto("/en/quests/social-media-agent");
  await ready(page);
  const pane = page.locator("#pane-social");
  const log = pane.locator(".chat .log");
  await expect(log.locator(".bub")).toHaveCount(1);
  await pane.locator('.opt button[data-c="/idea"]').click();
  // a second command while the first one is still typing is ignored
  await pane.locator('.opt button[data-c="/schedule"]').dispatchEvent("click");
  await expect(log.locator(".bub").last()).toHaveText(/^Idea agent: /);
  await page.waitForTimeout(900);
  await expect(log.locator(".bub.me")).toHaveCount(1);
  await expect(log.locator(".bub")).toHaveCount(3);
});

test("Turkish chat draws its post image", async ({ page }) => {
  await page.goto("/tr/quests/social-media-agent");
  await ready(page);
  const pane = page.locator("#pane-social");
  await expect(pane.locator(".chat .log .bub").first()).toHaveText(
    "Bugün ne paylaşıyoruz?",
  );
  await pane.locator('.opt button[data-c="/image"]').click();
  await expect(pane.locator(".chat .log .bub canvas[role=img]")).toHaveCount(1);
});
