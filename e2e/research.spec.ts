/**
 * The Research Lab (P7): the floor's filters and wall, the reading view,
 * the post directives, the reading road → Scholar's Bookmark, the
 * contents, and the post's languages.
 *
 * The finished post is a draft until Kaze approves it, so the reading-view
 * tests need a build that serves drafts:
 *   CONTENT_PREVIEW_DRAFTS=1 npm run build
 * Against a normal build they are skipped (the Lab tests still run).
 */
import type { Page } from "@playwright/test";
import { expect, isMobile, ready, test } from "./helpers";

const POST = "/en/research/i-hired-an-ai-to-design-my-portfolio";
const POST_TR = "/tr/research/portfolyomu-bir-yapay-zekaya-tasarlattim";

async function hasArticle(page: Page): Promise<boolean> {
  const res = await page.request.get(POST);
  return res.status() === 200;
}

const pane = (page: Page) => page.locator(".fr-body .pane:has(article.read)");

/** The Lab's filters and wall are loaded once the Lab is reached. */
async function labLive(page: Page) {
  await expect(page.locator(".rl-lab[data-live]")).toBeAttached({
    timeout: 15_000,
  });
}

/** Every speech puff Alba says from now on, in order. */
async function recordPuffs(page: Page) {
  await page.evaluate(() => {
    const said: string[] = [];
    Object.assign(window, { __puffs: said });
    new MutationObserver((list) => {
      for (const m of list) {
        m.addedNodes.forEach((n) => {
          if (n instanceof HTMLElement && n.classList.contains("puff")) {
            said.push(n.textContent ?? "");
          }
        });
      }
    }).observe(document.body, { childList: true, subtree: true });
  });
  return () =>
    page.evaluate(() => (window as unknown as { __puffs: string[] }).__puffs);
}

async function noOverflow(page: Page) {
  const [w, sw] = await page.evaluate(() => [
    innerWidth,
    document.documentElement.scrollWidth,
  ]);
  expect(sw).toBe(w);
}

test.describe("the Lab floor", () => {
  test("the found line is counted from the data", async ({ page }) => {
    await page.goto("/en/research");
    await ready(page);
    const total = await page.locator(".pile li").count();
    const finished = await page.locator(".pile .bound").count();
    const words = ["none", "one"];
    const expected =
      finished === 0
        ? `${total} on the bench, none of them finished.`
        : finished === total
          ? `${total} on the bench, all of them finished.`
          : `${total} on the bench, ${words[finished] ?? finished} of them finished.`;
    await expect(page.locator(".f3 .found")).toHaveText(expected);
    await expect(page.locator(".f3 h1")).toHaveText("Research Lab");
    await noOverflow(page);
  });

  test("Turkish counts in Turkish", async ({ page }) => {
    await page.goto("/tr/research");
    await ready(page);
    const total = await page.locator(".pile li").count();
    const finished = await page.locator(".pile .bound").count();
    const expected =
      finished === 0
        ? `Tezgâhta ${total} tane var, hiçbiri bitmemiş.`
        : finished === 1
          ? `Tezgâhta ${total} tane var, biri bitmiş.`
          : `Tezgâhta ${total} tane var, ${finished} tanesi bitmiş.`;
    await expect(page.locator(".f3 .found")).toHaveText(expected);
  });

  test("filters by category and tag, empties and refills the bench", async ({
    page,
  }) => {
    await page.goto("/en/research");
    await ready(page);
    await labLive(page);
    const items = page.locator(".pile li");
    const total = await items.count();
    const found = page.locator(".f3 .found");
    const agents = page.locator('.by [data-cat="AI Agents"]');
    await agents.click();
    await expect(agents).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('.by [data-cat=""]')).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await expect(found).toHaveText(`1 of ${total} on the bench.`);
    await expect(page.locator(".pile li:not(.off)")).toHaveCount(1);
    await expect(page.locator(".pile li.off").first()).toHaveJSProperty(
      "inert",
      true,
    );
    // a tag combines with the category: nothing left
    const build = page.locator('.index [data-tag="#BUILD"]');
    await build.click();
    await expect(build).toHaveAttribute("aria-pressed", "true");
    await expect(found).toHaveText(`0 of ${total} on the bench.`);
    const none = page.locator(".none");
    await expect(none).toBeVisible();
    await expect(none).toContainText("The bench is empty. Alba did not do it.");
    await none.locator("button", { hasText: "Put everything back" }).click();
    await expect(none).toBeHidden();
    await expect(page.locator(".pile li:not(.off)")).toHaveCount(total);
    await expect(build).toHaveAttribute("aria-pressed", "false");
    // the same tag again clears it
    const withBuild = await page
      .locator('.pile li[data-tags~="#BUILD"]')
      .count();
    await build.click();
    await expect(page.locator(".pile li:not(.off)")).toHaveCount(withBuild);
    await build.click();
    await expect(page.locator(".pile li:not(.off)")).toHaveCount(total);
    await noOverflow(page);
  });

  test("the shelf wall is painted", async ({ page }) => {
    await page.goto("/en/research");
    await ready(page);
    await labLive(page);
    await expect
      .poll(() =>
        page.evaluate(() => {
          const c = document.querySelector<HTMLCanvasElement>(".rl-wall");
          const x = c?.getContext("2d");
          if (!c || !x || !c.width) return 0;
          const d = x.getImageData(0, 0, c.width, c.height).data;
          const seen = new Set<number>();
          for (let i = 0; i < d.length; i += 4 * 7) seen.add(d[i] ?? 0);
          return seen.size;
        }),
      )
      .toBeGreaterThan(3);
  });

  test("the wall is fetched only when the Lab is reached", async ({ page }) => {
    await page.goto("/en");
    await ready(page);
    await page.waitForTimeout(1200);
    // never painted: still the default 300×150 canvas
    const before = await page.evaluate(() => {
      const c = document.querySelector<HTMLCanvasElement>(".rl-wall");
      return [c?.width, c?.height];
    });
    expect(before).toEqual([300, 150]);
    await page.locator('.lift button[aria-label="Lab"]').click();
    await labLive(page);
    const after = await page.evaluate(
      () => document.querySelector<HTMLCanvasElement>(".rl-wall")?.height,
    );
    expect(after).not.toBe(150);
  });

  test("a pile item opens its window", async ({ page }) => {
    await page.goto("/en/research");
    await ready(page);
    await page.locator(".pile a", { hasText: "Hydro Lab" }).click();
    await expect(page).toHaveURL(/\/en\/research\/hydro-lab-v2$/);
    await expect(page.locator(".fr-body .pane h1")).toHaveText(
      "Hydro Lab v2.0: Switching to High-Pressure Aeroponics",
    );
  });
});

test.describe("the reading view", () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!(await hasArticle(page)), "needs CONTENT_PREVIEW_DRAFTS=1");
  });

  test("header, contents, minutes left and one h1", async ({ page }) => {
    await page.goto(POST);
    await ready(page);
    const p = pane(page);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(p.locator("h1")).toHaveText(
      "I Hired an AI to Design My Portfolio. Then I Argued with It.",
    );
    await expect(p.locator(".r-meta")).toContainText("15 December 2026");
    await expect(p.locator(".r-meta")).toContainText("7 min read");
    await expect(p.locator(".toc li button")).toHaveCount(8);
    await expect(p.locator(".prose section[data-sec] > h2")).toHaveCount(8);
    await expect(p.locator(".toc .left").first()).toContainText("min left");
    await expect(page.locator(".rl-road [role=progressbar]")).toHaveAttribute(
      "aria-valuetext",
      /7 min left to Mordor/,
    );
    // the contents jump to a chapter and focus its heading
    const chapter = "Third argument: I was wrong about mobile";
    if (isMobile(page)) {
      await p.locator(".toc-b").click();
      await expect(p.locator(".toc-b")).toHaveAttribute(
        "aria-expanded",
        "true",
      );
      await expect(p.locator(".toc ol")).toBeVisible();
    }
    await p.locator(".toc li button", { hasText: chapter }).click();
    await expect(page.locator(":focus")).toHaveText(chapter);
    await expect(
      p.locator(".toc li button", { hasText: chapter }),
    ).toHaveAttribute("aria-current", "true");
    if (isMobile(page)) {
      await expect(p.locator(".toc-b")).toHaveAttribute(
        "aria-expanded",
        "false",
      );
      await expect(p.locator(".toc-b .now")).toHaveText(chapter);
    }
    await expect(p.locator(".toc .left").first()).not.toHaveText("7 min left");
    await noOverflow(page);
  });

  test("the bundle table switches to bars", async ({ page }) => {
    await page.goto(POST);
    await ready(page);
    const fig = pane(page).locator("figure.tbl");
    await expect(fig.locator("table")).toBeVisible();
    await expect(fig.locator(".bars")).toBeHidden();
    await fig.locator("button", { hasText: "Bars" }).click();
    await expect(fig.locator("button", { hasText: "Bars" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(fig.locator("table")).toBeHidden();
    await expect(fig.locator(".bars > div")).toHaveCount(6);
    await expect(fig.locator(".bars")).toContainText(
      "gzip size in KB, linear scale",
    );
    await fig.locator("button", { hasText: "Table" }).click();
    await expect(fig.locator("table")).toBeVisible();
  });

  test("commands run in the terminal; sl goes to the Desk", async ({
    page,
  }) => {
    await page.goto(POST);
    await ready(page);
    const cmds = pane(page).locator("button.cmd");
    await expect(cmds).toHaveCount(12);
    await expect(cmds.first()).toHaveAttribute(
      "title",
      "Run it in the terminal",
    );
    await pane(page).locator('button.cmd[data-run="sl"]').click();
    await expect(page.locator("#tab-terminal")).toBeVisible();
    await expect(page.locator(".os")).toHaveAttribute("data-scene", "1");
  });

  test("a command from a post really runs, with a way back", async ({
    page,
  }) => {
    await page.goto(POST);
    await ready(page);
    await pane(page).locator('button.cmd[data-run="neofetch"]').click();
    await expect(page.locator("#tab-terminal")).toBeVisible();
    // the terminal loads, then runs what the post handed it
    const log = page.locator(".term-log");
    await expect(log).toContainText("Sent from the Research Lab.", {
      timeout: 15_000,
    });
    await expect(log).toContainText("KazeOS 2.0"); // neofetch ran
    // and the way back is the post's own (locale-less → current locale) URL
    const back = log.locator("a, button", { hasText: "Back to the post" });
    await back.click();
    await expect(page).toHaveURL(new RegExp(`${POST}$`));
  });

  test("Alba has an opinion about her coat", async ({ page }) => {
    await page.goto(POST);
    await ready(page);
    const black = pane(page).locator('.coat[data-coat="black"]');
    await expect(black).toHaveText('"a black cat."');
    await expect(black).toHaveAttribute("role", "button");
    await expect(page.locator("#alba-layer")).toBeAttached(); // she is here
    const puffs = await recordPuffs(page);
    // centred: the sticky road and contents must not cover it
    await black.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await black.click();
    await expect
      .poll(puffs, { timeout: 8000 })
      .toEqual(expect.arrayContaining(["who is that?", "No."]));
    const said = await puffs();
    expect(said.indexOf("who is that?")).toBeLessThan(said.indexOf("No."));
    const tabby = pane(page).locator('.coat[data-coat="tabby"]');
    await tabby.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await tabby.focus();
    await page.keyboard.press("Enter");
    await expect.poll(puffs).toContain("Correct.");
  });

  test("skipping to the end is by eagle and does not count", async ({
    page,
  }) => {
    await page.goto(POST);
    await ready(page);
    await pane(page).evaluate((el) => (el.scrollTop = el.scrollHeight));
    await expect(page.locator(".rl-road [role=progressbar]")).toHaveAttribute(
      "aria-valuetext",
      /By eagle\. Doesn’t count\./,
    );
    await expect(pane(page).locator(".sch")).not.toHaveClass(/got/);
    await expect(pane(page).locator(".sch p")).toContainText(
      "Alba saw you skip.",
    );
    const loot = await page.evaluate(() => localStorage.getItem("kazeos:game"));
    expect(loot ?? "").not.toContain("c8");
  });

  test("reading every chapter reaches Mordor and grants the Scholar's Bookmark", async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await page.goto(POST);
    await ready(page);
    const p = pane(page);
    // read: one screen at a time, long enough for the 450 ms checks
    for (;;) {
      const atEnd = await p.evaluate((el) => {
        el.scrollTop += el.clientHeight * 0.5;
        return el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
      });
      await page.waitForTimeout(1200);
      if (atEnd) break;
    }
    await expect(p.locator(".sch")).toHaveClass(/got/);
    await expect(p.locator(".sch p")).toContainText(
      "You read every chapter. The bookmark is in your bag.",
    );
    await expect(page.locator(".rl-road [role=progressbar]")).toHaveAttribute(
      "aria-valuetext",
      /You made it to Mordor/,
    );
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("kazeos:game")))
      .toContain('"c8"');
    if (!isMobile(page)) {
      await expect(page.locator(".strip .tools b")).toHaveText("1/18");
    }
    await expect(p.locator(".toc li .seen")).toHaveCount(8);
  });

  test("tags filter the Lab; links, neighbours and sharing", async ({
    page,
    context,
    browserName,
  }) => {
    await page.goto(POST);
    await ready(page);
    const p = pane(page);
    const next = p.locator(".around .nx");
    await expect(next).toContainText("Next on the pile, draft");
    await expect(next).toContainText("Talking to Basil");
    if (browserName === "chromium") {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await p.locator(".share button", { hasText: "Copy the link" }).click();
      await expect(p.locator(".share [role=status]")).toHaveText(
        "Link copied.",
      );
      expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(
        /\/en\/research\/i-hired-an-ai-to-design-my-portfolio$/,
      );
    }
    await p.locator("header .rl-tags a", { hasText: "#DESIGN" }).click();
    await expect(page).toHaveURL(/\/en\/research$/);
    await expect(page.locator('.index [data-tag="#DESIGN"]')).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const total = await page.locator(".pile li").count();
    await expect(page.locator(".f3 .found")).toHaveText(
      `2 of ${total} on the bench.`,
    );
  });

  test("the sample view leads to the finished one", async ({ page }) => {
    await page.goto("/en/research/talking-to-basil");
    await ready(page);
    await page
      .locator(".unbound a", { hasText: "Read a finished one" })
      .click();
    await expect(page).toHaveURL(new RegExp(`${POST}$`));
    await expect(pane(page).locator("h1")).toContainText("I Hired an AI");
  });

  test("both languages link to each other", async ({ page }) => {
    const html = await (await page.request.get(POST)).text();
    expect(html).toContain(`hrefLang="tr" href="https://kazeai.dev${POST_TR}"`);
    await page.goto(POST);
    await ready(page);
    const tr = page.locator('.topbar .lang a[hreflang="tr"]');
    await expect(tr).toHaveAttribute("href", POST_TR);
    await tr.click();
    await expect(page).toHaveURL(new RegExp(`${POST_TR}$`));
    await expect(page.locator("html")).toHaveAttribute("lang", "tr");
    const p = pane(page);
    await expect(p.locator("h1")).toHaveText(
      "Portfolyomu Bir Yapay Zekâya Tasarlattım. Sonra Onunla Tartıştım.",
    );
    await expect(p.locator(".r-meta")).toContainText("15 Aralık 2026");
    await expect(p.locator(".toc .left").first()).toContainText("dk kaldı");
    await expect(p.locator("button.cmd")).toHaveCount(12);
    await expect(p.locator('.coat[data-coat="black"]')).toHaveText(
      '"siyah bir kedi"',
    );
    await noOverflow(page);
  });
});
