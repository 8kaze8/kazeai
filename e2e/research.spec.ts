/**
 * The Research Lab (P7): the floor's filters and wall, the reading view,
 * the post directives, the reading road → Scholar's Bookmark, the
 * contents, and the post's languages. Runs against the published posts in
 * supabase/seed/posts.json (a normal build).
 */
import type { Page } from "@playwright/test";
import { expect, isMobile, ready, test, toFloor, lootCount } from "./helpers";

/** 7 chapters, 5 min, `:cmd[open workshop]` + `:cmd[whoami]`. */
const POST = "/en/research/ai-coding-agent-guardrails-hooks-code-review";
const POST_TR = "/tr/research/claude-code-hook-yapay-zeka-kod-inceleme";
/** The one with a six-row `:::chart`. */
const CHART_POST = "/en/research/hybrid-search-rag-production-lessons";
/** The one with `:alba[nobody is awake]{coat=tabby say="…"}`. */
const ALBA_POST = "/en/research/durable-workflows-ai-pipelines";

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
        : finished === total
          ? `Tezgâhta ${total} tane var, hepsi bitmiş.`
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
    const inAgents = await page
      .locator('.pile li[data-cat="AI Agents"]')
      .count();
    expect(inAgents).toBe(3);
    await expect(found).toHaveText(`3 of ${total} on the bench.`);
    await expect(page.locator(".pile li:not(.off)")).toHaveCount(3);
    await expect(page.locator(".pile li.off").first()).toHaveJSProperty(
      "inert",
      true,
    );
    // a tag combines with the category: no agents post is about n8n
    const build = page.locator('.index [data-tag="#N8N"]');
    // phones keep the tags behind one button
    if (isMobile(page)) {
      await expect(build).toBeHidden();
      await page.locator(".filt-btn").click();
      await expect(page.locator(".filt-btn")).toHaveAttribute(
        "aria-expanded",
        "true",
      );
    }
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
    const withBuild = await page.locator('.pile li[data-tags~="#N8N"]').count();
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
    await toFloor(page, 3);
    await labLive(page);
    const after = await page.evaluate(
      () => document.querySelector<HTMLCanvasElement>(".rl-wall")?.height,
    );
    expect(after).not.toBe(150);
  });

  test("a pile item opens its window", async ({ page }) => {
    await page.goto("/en/research");
    await ready(page);
    await page.locator(".pile a", { hasText: "Hybrid search RAG" }).click();
    await expect(page).toHaveURL(
      /\/en\/research\/hybrid-search-rag-production-lessons$/,
    );
    await expect(page.locator(".fr-body .pane h1")).toHaveText(
      "Hybrid search RAG: what a support bot and a building-code assistant taught me",
    );
  });
});

test.describe("the reading view", () => {
  test("header, contents, minutes left and one h1", async ({ page }) => {
    await page.goto(POST);
    await ready(page);
    const p = pane(page);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(p.locator("h1")).toHaveText(
      "Guardrails for AI coding agents: nine hooks, one AI reviewer, 2,200+ merged PRs",
    );
    await expect(p.locator(".r-meta")).toContainText("16 December 2026");
    await expect(p.locator(".r-meta")).toContainText("5 min read");
    await expect(p.locator(".toc li a")).toHaveCount(7);
    await expect(p.locator(".prose section[data-sec] > h2")).toHaveCount(7);
    await expect(p.locator(".toc .left").first()).toContainText("min left");
    await expect(page.locator(".rl-road [role=progressbar]")).toHaveAttribute(
      "aria-valuetext",
      /5 min left to Mordor/,
    );
    // the contents jump to a chapter and focus its heading
    const chapter = "Nine hooks that block, and only humans unblock";
    if (isMobile(page)) {
      await p.locator(".toc-b").click();
      await expect(p.locator(".toc-b")).toHaveAttribute(
        "aria-expanded",
        "true",
      );
      await expect(p.locator(".toc ol")).toBeVisible();
    }
    await p.locator(".toc li a", { hasText: chapter }).click();
    await expect(page.locator(":focus")).toHaveText(chapter);
    await expect(p.locator(".toc li a", { hasText: chapter })).toHaveAttribute(
      "aria-current",
      "true",
    );
    if (isMobile(page)) {
      await expect(p.locator(".toc-b")).toHaveAttribute(
        "aria-expanded",
        "false",
      );
      await expect(p.locator(".toc-b .now")).toHaveText(chapter);
    }
    await expect(p.locator(".toc .left").first()).not.toHaveText("5 min left");
    await noOverflow(page);
  });

  test("a chart's table switches to bars", async ({ page }) => {
    await page.goto(CHART_POST);
    await ready(page);
    const fig = pane(page).locator("figure.tbl");
    await expect(fig).toHaveCount(1);
    await expect(fig.locator("table")).toBeVisible();
    await expect(fig.locator("table tbody tr")).toHaveCount(6);
    await expect(fig.locator(".bars")).toBeHidden();
    await fig.locator("button", { hasText: "Bars" }).click();
    await expect(fig.locator("button", { hasText: "Bars" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(fig.locator("table")).toBeHidden();
    await expect(fig.locator(".bars > div")).toHaveCount(6);
    await expect(fig.locator(".bars")).toContainText(
      "RRF score contribution by rank, k = 60, × 1000",
    );
    await fig.locator("button", { hasText: "Table" }).click();
    await expect(fig.locator("table")).toBeVisible();
  });

  test("commands run in the terminal; open goes to the quest", async ({
    page,
  }) => {
    await page.goto(POST);
    await ready(page);
    const cmds = pane(page).locator("button.cmd");
    await expect(cmds).toHaveCount(2);
    for (const c of await cmds.all()) {
      await expect(c).toHaveAttribute("title", "Run it in the terminal");
    }
    await pane(page).locator('button.cmd[data-run="open workshop"]').click();
    await expect(page.locator("#tab-terminal")).toBeVisible();
    await expect(page.locator(".term-log")).toContainText(
      "open workshopOpening workshop…",
      { timeout: 15_000 },
    );
    await expect(page).toHaveURL(/\/en\/quests\/artificers-workshop$/);
    await expect(page.locator(".frame")).toBeVisible();
  });

  test("a command from a post really runs, with a way back", async ({
    page,
  }) => {
    await page.goto(POST);
    await ready(page);
    await pane(page).locator('button.cmd[data-run="whoami"]').click();
    await expect(page.locator("#tab-terminal")).toBeVisible();
    // the terminal loads, then runs what the post handed it
    const log = page.locator(".term-log");
    await expect(log).toContainText("Sent from the Research Lab.", {
      timeout: 15_000,
    });
    await expect(log).toContainText("You: a guest with good taste."); // ran
    // and the way back is the post's own (locale-less → current locale) URL
    const back = log.locator("a, button", { hasText: "Back to the post" });
    await back.click();
    await expect(page).toHaveURL(new RegExp(`${POST}$`));
  });

  test("Alba answers the phrase about her", async ({ page }) => {
    await page.goto(ALBA_POST);
    await ready(page);
    const tabby = pane(page).locator('.coat[data-coat="tabby"]');
    await expect(tabby).toHaveCount(1);
    await expect(tabby).toHaveText("nobody is awake");
    await expect(tabby).toHaveAttribute("role", "button");
    await expect(page.locator("#alba-layer")).toBeAttached(); // she is here
    const puffs = await recordPuffs(page);
    // centred: the sticky road and contents must not cover it
    await tabby.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await tabby.click();
    await expect
      .poll(puffs, { timeout: 8000 })
      .toContain("I am. I saw everything.");
    // the keyboard works too
    const before = (await puffs()).length;
    await tabby.focus();
    await page.keyboard.press("Enter");
    await expect
      .poll(async () => (await puffs()).slice(before))
      .toContain("I am. I saw everything.");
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
      await expect(lootCount(page)).toHaveText("1/27");
    }
    await expect(p.locator(".toc li .seen")).toHaveCount(7);
  });

  test("tags filter the Lab; links, neighbours and sharing", async ({
    page,
    context,
    browserName,
  }) => {
    await page.goto(POST);
    await ready(page);
    const p = pane(page);
    const prev = p.locator(".around a:not(.nx)");
    await expect(prev).toContainText("Previous on the pile");
    await expect(prev).toContainText("AI agents for marketing");
    const next = p.locator(".around .nx");
    await expect(next).toHaveText(
      /^Next on the pileStoryboard to video: how I build AI video ad pipelines$/,
    );
    if (browserName === "chromium") {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await p.locator(".share button", { hasText: "Copy the link" }).click();
      await expect(p.locator(".share [role=status]")).toHaveText(
        "Link copied.",
      );
      expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(
        new RegExp(`${POST}$`),
      );
    }
    await p.locator(".rl-tags a", { hasText: "#CODE" }).click();
    await expect(page).toHaveURL(/\/en\/research$/);
    await expect(page.locator('.index [data-tag="#CODE"]')).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const total = await page.locator(".pile li").count();
    await expect(page.locator(".f3 .found")).toHaveText(
      `3 of ${total} on the bench.`,
    );
    await expect(page.locator(".pile li:not(.off)")).toHaveCount(3);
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
      "Claude Code nedir, nasıl güvenli kullanılır? Dokuz hook, bir AI reviewer, 2.200+ PR",
    );
    await expect(p.locator(".r-meta")).toContainText("16 Aralık 2026");
    await expect(p.locator(".r-meta")).toContainText("4 dk okuma");
    await expect(p.locator(".toc .left").first()).toContainText("dk kaldı");
    await expect(p.locator(".toc li a")).toHaveCount(7);
    await expect(p.locator("button.cmd")).toHaveCount(2);
    await noOverflow(page);
  });

  test("the Turkish Alba phrase speaks Turkish", async ({ page }) => {
    await page.goto("/tr/research/yapay-zeka-pipeline-durable-workflow");
    await ready(page);
    const tabby = pane(page).locator('.coat[data-coat="tabby"]');
    await expect(tabby).toHaveText("kimse uyanık değilken");
    await expect(page.locator("#alba-layer")).toBeAttached();
    const puffs = await recordPuffs(page);
    await tabby.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await tabby.click();
    await expect
      .poll(puffs, { timeout: 8000 })
      .toContain("Ben uyanığım. Her şeyi gördüm.");
  });
});

for (const [width, height, least] of [
  [320, 568, 330],
  [390, 844, 560],
] as const) {
  test(`phone ${width}×${height}: a post has the whole screen, and one way out`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/en/research/what-is-mcp-model-context-protocol");
    const pane = page.locator(".pane:has(article.read)");
    const alba = page.locator("#alba-layer canvas");
    await expect(pane).toBeVisible();
    await ready(page);
    await expect(page.locator(".botnav")).toBeHidden();
    await expect(page.locator(".topbar")).not.toBeInViewport();
    await expect(alba).toBeHidden();
    // once it has come up
    await expect
      .poll(async () => {
        const f = await page.locator(".frame.read").boundingBox();
        return f && [f.y, f.y + f.height];
      })
      .toEqual([0, height]);

    // One progress: the road, with the minutes; the contents are closed.
    await expect(page.locator(".toc .left:visible")).toHaveCount(0);
    await expect(page.locator(".toc ol")).toBeHidden();

    await pane.evaluate((e) => (e.scrollTop = 1500));
    await expect(page.locator(".rl-road")).toBeInViewport();
    const area = () =>
      pane.evaluate(
        (e) =>
          e.getBoundingClientRect().bottom -
          e.querySelector(".rl-road")!.getBoundingClientRect().bottom,
      );
    await expect.poll(area).toBeGreaterThanOrEqual(least);

    // Focus never lands under the road.
    const link = pane.locator(".prose a").first();
    await link.focus();
    await expect(link).toBeInViewport();
    const under = await link.evaluate(
      (e) =>
        document.querySelector(".rl-road")!.getBoundingClientRect().bottom -
        e.getBoundingClientRect().top,
    );
    expect(under).toBeLessThanOrEqual(0);

    // Closed from the middle of the text: the list, and the menu is back.
    await expect(page.locator(".frame .tx:visible")).toHaveCount(0);
    await page.locator(".fr-x").click();
    await expect(page.locator(".frame.read")).toHaveCount(0);
    await expect(page.locator(".botnav")).toBeVisible();
    await expect(page).toHaveURL(/\/en\/research$/);
  });
}
