/**
 * LeanBot (P-QL-02/03): the same question to a human queue and to LeanBot,
 * both timers at true speed.
 */
import { expect, ready, test } from "./helpers";

test("both chats get the question; LeanBot answers in three seconds", async ({
  page,
}) => {
  await page.goto("/en/quests/leanbot");
  await ready(page);
  const pane = page.locator("#pane-leanbot");
  const slow = pane.locator(".chat:not(.fast)");
  const fast = pane.locator(".chat.fast");
  await expect(slow.locator(".timer")).toHaveText("12:00:00");
  await expect(fast.locator(".timer")).toHaveText("3.0 s");
  await expect(pane.locator("[role=status]")).toHaveText(
    "Both timers run at true speed. Bring a book for the left one.",
  );

  await pane.getByRole("button", { name: "Where is my order?" }).click();
  await expect(slow.locator(".bub.me")).toHaveText("Where is my order?");
  await expect(fast.locator(".bub.me")).toHaveText("Where is my order?");
  await expect(slow.locator(".timer")).toHaveText(/^\d\d:\d\d:\d\d left$/);
  await expect(fast.locator(".timer")).toHaveText(/^[0-3]\.\d s$/);
  await expect(fast.locator(".bub:not(.me)")).toHaveCount(0);

  // the left one counts down, second by second
  await expect(slow.locator(".timer")).toHaveText(/^11:59:[0-5]\d left$/, {
    timeout: 12_000,
  });

  await expect(fast.locator(".timer")).toHaveText("answered", {
    timeout: 5000,
  });
  await expect(fast.locator(".bub:not(.me)")).toHaveText(
    "On its way. I checked the carrier, and here is the tracking link.",
  );
  await expect(pane.locator("[role=status]")).toHaveText(
    "Right: answered. Left: you are welcome to wait.",
  );
  await expect(slow.locator(".bub")).toHaveCount(1);

  // asking again starts both conversations over
  await pane.getByRole("button", { name: "Can I return it?" }).click();
  await expect(fast.locator(".bub")).toHaveCount(1);
  await expect(fast.locator(".bub.me")).toHaveText("Can I return it?");
  await expect(fast.locator(".timer")).toHaveText(/^[0-3]\.\d s$/);
  await expect(slow.locator(".timer")).toHaveText(/^1[12]:\d\d:\d\d left$/);
  await expect(fast.locator(".bub:not(.me)")).toHaveText(
    "Yes. I have started the return and sent you the label.",
    { timeout: 5000 },
  );
});

test("Turkish LeanBot loads", async ({ page }) => {
  await page.goto("/tr/quests/leanbot");
  await ready(page);
  const pane = page.locator("#pane-leanbot");
  await expect(pane.locator(".chat.fast .timer")).toHaveText("3,0 sn");
  await pane.getByRole("button", { name: "Kedi bedeni var mı?" }).click();
  await expect(pane.locator(".chat.fast .bub:not(.me)")).toHaveText(
    "Kutuda geliyor. Tecrübemize göre bu, kedi bedeni demek.",
    { timeout: 5000 },
  );
});
