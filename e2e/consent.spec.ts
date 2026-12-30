/**
 * The cookie banner and PostHog, with a made-up key and every request to
 * PostHog caught here. Two builds, told apart by the CSP header:
 *   npm run build                                     → "without a key"
 *   NEXT_PUBLIC_POSTHOG_KEY=phc_e2eFakeKey \
 *   NEXT_PUBLIC_POSTHOG_TEST=1 npm run build          → the rest
 */
import { gunzipSync } from "node:zlib";
import type { Page, Request } from "@playwright/test";
import {
  expect,
  isMobile,
  openMore,
  ready,
  settled,
  test,
  tool,
} from "./helpers";

const POST = "/en/research/ai-coding-agent-guardrails-hooks-code-review";
const banner = (page: Page) => page.locator(".consent");
const button = (page: Page, name: string) =>
  banner(page).getByRole("button", { name, exact: true });

interface Sent {
  event: string;
  properties: Record<string, unknown>;
}

function decode(r: Request): Sent[] {
  const raw = r.postDataBuffer();
  if (!raw) return [];
  let text = (raw[0] === 0x1f ? gunzipSync(raw) : raw).toString("utf8");
  if (text.startsWith("data="))
    text = Buffer.from(decodeURIComponent(text.slice(5)), "base64").toString(
      "utf8",
    );
  const body = JSON.parse(text) as Sent | Sent[] | { batch: Sent[] };
  return Array.isArray(body) ? body : "batch" in body ? body.batch : [body];
}

/** Catches PostHog traffic; `urls` is every request, `sent` its events. */
async function capture(page: Page) {
  const urls: string[] = [];
  const sent: Sent[] = [];
  await page.context().route(/posthog\.com/, async (route) => {
    urls.push(route.request().url());
    sent.push(...decode(route.request()));
    await route.fulfill({
      status: 200,
      headers: { "access-control-allow-origin": "*" },
      json: { status: 1 },
    });
  });
  const of = (event: string) =>
    sent.filter((e) => e.event === event).map((e) => e.properties);
  return { urls, sent, of };
}

/** Everything PostHog keeps on the device. */
const kept = (page: Page) =>
  page.evaluate(() =>
    [
      ...Object.keys(localStorage),
      ...Object.keys(sessionStorage),
      ...document.cookie.split(";").map((c) => c.trim().split("=")[0] ?? ""),
    ].filter((k) => /^(__)?ph_|posthog/.test(k)),
  );

/** Whether posthog-js itself was downloaded. */
function watchLibrary(page: Page) {
  const found: string[] = [];
  const pending: Promise<void>[] = [];
  page.on("response", (r) => {
    if (!/\/_next\/static\/.*\.js/.test(r.url())) return;
    pending.push(
      r
        .text()
        .then((t) => {
          if (t.includes("Events are being dropped because"))
            found.push(r.url());
        })
        .catch(() => undefined),
    );
  });
  return async () => {
    await Promise.all(pending);
    return found;
  };
}

let keyed = false;
test.beforeAll(async ({ request }) => {
  const csp = (await request.get("/en")).headers()["content-security-policy"];
  keyed = csp?.includes("https://eu.i.posthog.com") ?? false;
});

test("without a key: no banner, no PostHog, a plain Privacy link", async ({
  page,
}) => {
  test.skip(keyed, "build has a key");
  const { urls } = await capture(page);
  await page.goto("/en/about");
  await ready(page);
  const link = page.locator(".pane .prefs-link");
  await expect(link).toHaveText("Privacy");
  await page.waitForTimeout(1500);
  await expect(banner(page)).toHaveCount(0);
  expect(urls).toEqual([]);
  expect(await kept(page)).toEqual([]);
});

test.describe("with a key", () => {
  test.beforeEach(() => {
    test.skip(!keyed, "build has no key");
    test.setTimeout(90_000);
  });

  test("no answer, then Reject: nothing loaded, sent or kept", async ({
    page,
  }) => {
    const { urls } = await capture(page);
    const library = watchLibrary(page);
    await page.goto("/tr");
    await ready(page);
    await expect(banner(page)).toBeVisible();
    await expect(banner(page)).toContainText("Vercel");
    await page.waitForTimeout(1500);
    expect(urls).toEqual([]);
    expect(await kept(page)).toEqual([]);

    const [no, yes] = await Promise.all([
      button(page, "Reddet").boundingBox(),
      button(page, "Kabul et").boundingBox(),
    ]);
    expect(no?.width).toBeCloseTo(yes?.width ?? 0, 0);
    expect(no?.height).toBe(yes?.height);
    expect(no?.y).toBe(yes?.y);

    await button(page, "Reddet").click();
    await expect(banner(page)).toHaveCount(0);
    await page.goto("/tr/contact");
    await ready(page);
    await page.waitForTimeout(1500);
    await expect(banner(page)).toHaveCount(0);
    expect(urls).toEqual([]);
    expect(await kept(page)).toEqual([]);
    expect(await library()).toEqual([]);
    const saved = await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("kazeos.consent") ?? "{}") as object,
    );
    expect(saved).toMatchObject({ v: 1, choice: "rejected" });
    expect(saved).toHaveProperty("at");
  });

  test("Accept: page views once each, leaving, and the six events", async ({
    page,
  }) => {
    const { urls, sent, of } = await capture(page);
    await page.goto("/en?email=a@b.co&utm_source=typedin#x", {
      referer: "https://www.google.com/search?q=searchwords",
    });
    await settled(page);
    await button(page, "Accept").click();
    await expect.poll(() => of("$pageview").length).toBe(1);
    expect(of("$pageview")[0]?.locale).toBe("en");

    // a client navigation: one more view
    await page
      .locator(
        '.topbar a[href="/en/cv"]:visible, .dock a[href="/en/cv"]:visible, a[href="/en/cv"]:visible',
      )
      .first()
      .click();
    await expect(page).toHaveURL(/\/en\/cv$/);
    await expect.poll(() => of("cv_opened").length).toBe(1);
    await expect.poll(() => of("$pageview").length).toBe(2);
    expect(of("$pageview").map((p) => p.$pathname)).toEqual(["/en", "/en/cv"]);

    // Playwright cannot see a beacon sent while the page really unloads, so
    // the page is told it is being left.
    await page.evaluate(() =>
      dispatchEvent(new PageTransitionEvent("pagehide")),
    );
    await expect.poll(() => of("$pageleave").length).toBe(1);
    expect(of("$pageleave")[0]?.$pathname).toBe("/en/cv");

    await page.goto("/en/contact");
    await ready(page);
    await page.evaluate(() =>
      addEventListener("click", (e) => {
        if ((e.target as Element).closest("a")) e.preventDefault();
      }),
    );
    for (const href of ["mailto:", "https://www.linkedin", "https://github"])
      await page.locator(`.pane a[href^="${href}"]`).first().click();
    await expect
      .poll(() => of("contact_clicked").map((p) => p.channel))
      .toEqual(["email", "linkedin", "github"]);

    await page.goto("/en/quests");
    await ready(page);
    await page.locator('a.enter[href="/en/quests/creative-dna"]').click();
    await expect
      .poll(() => of("project_link_clicked").map((p) => p.project))
      .toEqual(["dna"]);
    const dna = page.locator("#pane-dna");
    await dna.getByRole("button", { name: "Scan this ad" }).click();
    await dna.getByRole("button", { name: "Another ad" }).click();
    await expect
      .poll(() => of("project_demo_used").map((p) => p.demo))
      .toEqual(["dna"]);

    await page.goto(POST);
    await ready(page);
    await page.waitForTimeout(1000);
    expect(of("article_read")).toEqual([]);
    const pane = page.locator(".fr-body .pane:has(article.read)");
    for (const to of [1e6, 0, 1e6]) {
      await pane.evaluate((el, y) => el.scrollTo(0, y), to);
      await page.waitForTimeout(400);
    }
    await expect
      .poll(() => of("article_read").map((p) => p.slug))
      .toEqual(["ai-coding-agent-guardrails-hooks-code-review"]);

    // the playground, each twice
    await page.goto("/en");
    await settled(page);
    await tool(page, 0);
    await tool(page, 1);
    await expect.poll(() => of("playground_used").length).toBe(2);
    // a rolled 1 ends in the pretend crash: go on from a fresh page
    await page.goto("/en");
    await settled(page);
    await tool(page, 1);
    await page.waitForTimeout(4000);
    await page.goto("/en");
    await settled(page);
    await tool(page, 3);
    const input = page.locator("#term-cmd");
    await expect(input).toBeVisible({ timeout: 20_000 });
    for (const secret of ["echo topsecret", "whoami"]) {
      await input.fill(secret);
      await input.press("Enter");
      await page.waitForTimeout(500);
    }
    // on phones the terminal covers the strip
    await page.goto("/en");
    await settled(page);
    await tool(page, 2);
    const go = page.locator("#pane-adforge .forge .btn.main");
    await go.click();
    await expect(go).toHaveText("Forge another", { timeout: 10_000 });
    await page.goto("/en/inventory");
    await ready(page);
    await page.goto("/en");
    await settled(page);
    await tool(page, 5);
    await expect(page.locator(".tour")).toBeVisible();
    await page.waitForTimeout(4000);
    expect(
      of("playground_used")
        .map((p) => String(p.feature))
        .sort(),
    ).toEqual(["ad_forge", "alba", "dice", "loot", "terminal", "tour"]);

    // every loaded or navigated page was counted once, in order
    expect(of("$pageview").map((p) => p.$pathname)).toEqual([
      "/en",
      "/en/cv",
      "/en/contact",
      "/en/quests",
      "/en/quests/creative-dna",
      POST,
      "/en",
      "/en",
      "/en",
      "/en",
      "/en/inventory",
      "/en",
      "/en/about", // the tour's first stop opens it
    ]);

    // only the catalog, to one host, with the locale and nothing typed
    expect([...new Set(sent.map((e) => e.event))].sort()).toEqual([
      "$pageleave",
      "$pageview",
      "article_read",
      "contact_clicked",
      "cv_opened",
      "playground_used",
      "project_demo_used",
      "project_link_clicked",
    ]);
    for (const e of sent) expect(e.properties.locale).toBe("en");
    expect(new Set(urls.map((u) => new URL(u).origin))).toEqual(
      new Set(["https://eu.i.posthog.com"]),
    );
    expect(JSON.stringify(sent)).not.toMatch(
      /topsecret|whoami|typedin|searchwords|a@b\.co|a%40b/,
    );
  });

  test("a language switch sends the new locale", async ({ page }) => {
    const { of } = await capture(page);
    await page.goto("/en/about");
    await ready(page);
    await button(page, "Accept").click();
    await expect.poll(() => of("$pageview").length).toBe(1);
    await page.locator('.topbar a[hreflang="tr"]').first().click();
    await expect(page).toHaveURL(/\/tr\/about$/);
    await expect
      .poll(() => of("$pageview").map((p) => p.locale))
      .toEqual(["en", "tr"]);
  });

  test("withdrawing: stops at once, cleared, not loaded again", async ({
    page,
  }) => {
    const { urls, of } = await capture(page);
    const loaded = watchLibrary(page);
    await page.goto("/en/about");
    await ready(page);
    await button(page, "Accept").click();
    await expect.poll(() => of("$pageview").length).toBe(1);
    // proves that watchLibrary can see it, too
    expect(await loaded()).toHaveLength(1);
    expect((await kept(page)).length).toBeGreaterThan(0);

    await page.locator(".pane .prefs-link").click();
    await expect(banner(page)).toContainText("Right now: accepted.");
    await expect(page.locator("#consent-title")).toBeFocused();
    await button(page, "Reject").click();
    await expect(banner(page)).toHaveCount(0);
    const before = urls.length;
    expect(await kept(page)).toEqual([]);

    await page.locator('a[href="/en/contact"]:visible').first().click();
    await expect(page).toHaveURL(/contact$/);
    // on phones the open window covers the strip
    if (!isMobile(page)) await tool(page, 1);
    await page.waitForTimeout(5000);
    expect(urls.length).toBe(before);
    expect(await kept(page)).toEqual([]);

    const library = watchLibrary(page);
    await page.reload();
    await ready(page);
    await page.waitForTimeout(2000);
    await expect(banner(page)).toHaveCount(0);
    expect(urls.length).toBe(before);
    expect(await kept(page)).toEqual([]);
    expect(await library()).toEqual([]);
  });

  test("another version of the text asks again and clears up", async ({
    page,
  }) => {
    const { urls } = await capture(page);
    await page.addInitScript(() => {
      localStorage.setItem(
        "kazeos.consent",
        '{"v":0,"choice":"accepted","at":"2026-01-01T00:00:00.000Z"}',
      );
      localStorage.setItem("ph_phc_e2eFakeKey_posthog", "{}");
    });
    await page.goto("/en");
    await ready(page);
    await expect(banner(page)).toBeVisible();
    expect(urls).toEqual([]);
    expect(await kept(page)).toEqual([]);
  });

  test("the admin has no banner and no PostHog, even after a yes", async ({
    page,
  }) => {
    const { urls } = await capture(page);
    await page.addInitScript(() => {
      localStorage.setItem(
        "kazeos.consent",
        '{"v":1,"choice":"accepted","at":"2026-12-25T00:00:00.000Z"}',
      );
    });
    await page.goto("/admin/login");
    await page.waitForTimeout(2000);
    await expect(banner(page)).toHaveCount(0);
    expect(urls).toEqual([]);
    expect(await kept(page)).toEqual([]);
  });

  test("every page can reopen the banner; Escape keeps the answer", async ({
    page,
  }) => {
    await capture(page);
    await page.addInitScript(() => {
      localStorage.setItem(
        "kazeos.consent",
        '{"v":1,"choice":"rejected","at":"2026-12-25T00:00:00.000Z"}',
      );
    });
    for (const p of [
      "",
      "/roof",
      "/quests",
      "/research",
      "/about",
      "/start",
      "/privacy",
    ]) {
      const res = await page.goto(`/en${p}`);
      if (res?.status() === 404) continue;
      if (p !== "/start") await ready(page);
      // the open window's link, else the floor's or the plain page's; the
      // Desk and the Roof keep it in "More" on phones
      const inPane = page.locator(".pane .prefs-link:visible");
      const link = (await inPane.count())
        ? inPane.first()
        : isMobile(page) && (p === "" || p === "/roof")
          ? (await openMore(page)).locator(".prefs-link")
          : page.locator(".prefs-link:not([inert] *):visible").first();
      await link.scrollIntoViewIfNeeded();
      await link.click();
      await expect(banner(page), p).toContainText("Right now: rejected.");
      await page.keyboard.press("Escape");
      await expect(banner(page), p).toHaveCount(0);
    }
  });

  test("a phone's banner sits on the nav, or on the edge without one", async ({
    page,
  }) => {
    test.skip(!isMobile(page), "phones only");
    await capture(page);
    for (const p of ["/en", POST, "/en/start"]) {
      await page.goto(p);
      if (p !== "/en/start") await ready(page);
      await expect(banner(page)).toBeVisible();
      const gap = () =>
        page.evaluate(() => {
          const b = document.querySelector(".consent")?.getBoundingClientRect();
          const nav = document
            .querySelector(".botnav")
            ?.getBoundingClientRect();
          const floor = nav?.height ? nav.top : innerHeight;
          return Math.round(floor - (b?.bottom ?? 0));
        });
      await expect.poll(gap, p).toBe(0);
    }
  });

  test("the banner leaves the die and the main links free", async ({
    page,
  }) => {
    await capture(page);
    for (const l of ["en", "tr"]) {
      await page.goto(`/${l}`);
      await settled(page);
      await expect(banner(page)).toBeVisible();
      const covered = await page.evaluate(() => {
        const b = document.querySelector(".consent")?.getBoundingClientRect();
        if (!b) return ["no banner"];
        const sel =
          ".topbar a, .topbar button, .strip button, .botnav a, .botnav button, .start-link, .dock a, .moon";
        return [...document.querySelectorAll(sel)]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return (
              r.width > 0 &&
              r.left < b.right &&
              r.right > b.left &&
              r.top < b.bottom &&
              r.bottom > b.top
            );
          })
          .map((el) => el.className || el.textContent);
      });
      // on desktop the die is 450 px wide; its lower edge may touch
      expect(
        isMobile(page)
          ? covered
          : covered.filter((c) => !/moon/.test(String(c))),
      ).toEqual([]);
    }
  });
});
