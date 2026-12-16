/**
 * Crawlers' view of the site (robots, sitemap, feeds, OG images, JSON-LD)
 * and the security headers, including a browser check that the static CSP
 * blocks nothing the pages need. Expected values come from the seed.
 */
import type { Page } from "@playwright/test";
import posts from "../supabase/seed/posts.json" with { type: "json" };
import quests from "../supabase/seed/quests.json" with { type: "json" };
import { expect, ready, test } from "./helpers";

const SITE = "https://kazeai.dev";
const quest = quests[0]!;
const questPath = (l: "en" | "tr") =>
  `/${l}/quests/${quest.translations[l].slug}`;
const sample = posts.find((p) => p.kind === "sample")!;
const postPath = `/en/research/${sample.translations.en.slug}`;

test.describe("crawlers", () => {
  test.skip(({ isMobile }) => isMobile, "HTTP checks run once");

  test("robots.txt: everything but the admin, AI bots named, sitemap", async ({
    request,
  }) => {
    const res = await request.get("/robots.txt");
    expect(res.status()).toBe(200);
    const txt = await res.text();
    expect(txt).toContain("User-Agent: *\nAllow: /\nDisallow: /admin");
    for (const bot of [
      "OAI-SearchBot",
      "ChatGPT-User",
      "Claude-SearchBot",
      "Claude-User",
      "PerplexityBot",
      "GPTBot",
      "ClaudeBot",
      "Google-Extended",
    ]) {
      expect(txt).toContain(`User-Agent: ${bot}\n`);
    }
    expect(txt).toContain(`Sitemap: ${SITE}/sitemap.xml`);
    expect(txt).not.toMatch(/Disallow: \/\s*$/m);
  });

  test("sitemap: every published page per language, with alternates", async ({
    request,
  }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const published = (l: "en" | "tr") => [
      ...quests
        .filter((q) => q.translations[l]?.publishedAt)
        .map((q) => `${SITE}/${l}/quests/${q.translations[l].slug}`),
      // Samples ("Coming soon") are noindex and not listed (E-01).
      ...posts.flatMap((p) => {
        if (p.kind === "sample") return [];
        const t = (
          p.translations as Record<
            string,
            { slug: string; publishedAt: string | null }
          >
        )[l];
        return t?.publishedAt ? [`${SITE}/${l}/research/${t.slug}`] : [];
      }),
    ];
    const sections = [
      "",
      "/quests",
      "/research",
      "/about",
      "/cv",
      "/contact",
      "/archives",
      "/inventory",
    ];
    const expected = (["en", "tr"] as const).flatMap((l) => [
      ...sections.map((s) => `${SITE}/${l}${s}`),
      ...published(l),
    ]);
    expect(new Set(locs)).toEqual(new Set(expected));
    expect(locs).toHaveLength(expected.length);
    // Never the 404, the admin or the dev harness.
    expect(xml).not.toMatch(/\/404<|\/admin|\/dev\//);
    for (const p of posts.filter((x) => x.kind === "sample"))
      expect(xml).not.toContain(`/research/${p.translations.en.slug}<`);
    // An unpublished translation is not listed.
    const draft = posts.find((p) => !p.translations.en.publishedAt);
    if (draft) expect(xml).not.toContain(draft.translations.en.slug);
    // hreflang pairs + x-default; dates are the content's, not the build's.
    expect(xml).toContain(
      `<xhtml:link rel="alternate" hreflang="tr" href="${SITE}${questPath("tr")}" />`,
    );
    expect(xml).toContain(
      `<xhtml:link rel="alternate" hreflang="x-default" href="${SITE}" />`,
    );
    const dates = [...xml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map(
      (m) => m[1],
    );
    expect(dates.length).toBeGreaterThan(0);
    const today = new Date().toISOString().slice(0, 10);
    const published15 = quest.translations.en.publishedAt.slice(0, 10);
    if (today !== published15) {
      for (const d of dates) expect(d).not.toContain(today);
    }
  });

  for (const l of ["en", "tr"] as const) {
    test(`RSS feed (${l}): RSS 2.0, its language, articles only`, async ({
      request,
    }) => {
      const res = await request.get(`/${l}/research/feed.xml`);
      expect(res.status()).toBe(200);
      expect(res.headers()["content-type"]).toBe(
        "application/rss+xml; charset=utf-8",
      );
      const xml = await res.text();
      expect(xml).toMatch(
        /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<rss version="2\.0"/,
      );
      expect(xml).toContain(`<language>${l}</language>`);
      expect(xml).toContain(`<link>${SITE}/${l}/research</link>`);
      expect(xml).toContain(
        `<atom:link href="${SITE}/${l}/research/feed.xml" rel="self"`,
      );
      // Samples are drafts on the pile, not posts.
      expect(xml).not.toContain(sample.translations.en.slug);
      const items = (xml.match(/<item>/g) ?? []).length;
      const articles = posts.filter(
        (p) =>
          p.kind === "article" &&
          (p.translations as Record<string, { publishedAt: string | null }>)[l]
            ?.publishedAt,
      ).length;
      expect(items).toBe(articles);
    });
  }

  test("a sample post stays on the site but out of search (E-01)", async ({
    request,
  }) => {
    for (const l of ["en", "tr"] as const) {
      const res = await request.get(
        `/${l}/research/${sample.translations[l].slug}`,
      );
      expect(res.status()).toBe(200);
      const html = await res.text();
      expect(html).toMatch(/<meta name="robots" content="noindex, follow"/);
    }
    // a finished page is indexable
    const about = await (await request.get("/en/about")).text();
    expect(about).not.toContain('name="robots"');
  });

  test("every page links its language's feed", async ({ request }) => {
    const html = await (await request.get("/tr/about")).text();
    expect(html).toContain(
      `<link rel="alternate" type="application/rss+xml" href="${SITE}/tr/research/feed.xml"`,
    );
  });

  for (const path of ["/en", "/tr/about", questPath("en"), postPath]) {
    test(`OG image of ${path}: referenced, 1200×630 PNG, small`, async ({
      request,
    }) => {
      const html = await (await request.get(path)).text();
      const og = /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1];
      const ogPath =
        path === "/en" ? "/en/og" : path.replace(/^\/(en|tr)/, "/$1/og");
      expect(og).toBe(`${SITE}${ogPath}`);
      expect(html).toContain(
        '<meta name="twitter:card" content="summary_large_image"/>',
      );
      const img = await request.get(ogPath);
      expect(img.status()).toBe(200);
      expect(img.headers()["content-type"]).toBe("image/png");
      const body = await img.body();
      expect(body.readUInt32BE(16)).toBe(1200);
      expect(body.readUInt32BE(20)).toBe(630);
      expect(body.length).toBeLessThan(120 * 1024);
    });
  }

  test("OG images of unknown pages are 404s", async ({ request }) => {
    expect((await request.get("/en/og/quests/no-such-quest")).status()).toBe(
      404,
    );
    expect((await request.get("/tr/og/nope")).status()).toBe(404);
  });

  test("JSON-LD: one @graph with Kaze, the site, the page and the quest", async ({
    request,
  }) => {
    const html = await (await request.get(questPath("tr"))).text();
    const blocks = [
      ...html.matchAll(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
      ),
    ].map(
      (m) => JSON.parse(m[1]!) as { "@graph": Array<Record<string, unknown>> },
    );
    expect(blocks).toHaveLength(1);
    const graph = blocks[0]!["@graph"];
    const byId = (id: string) => graph.find((n) => n["@id"] === id);
    const url = `${SITE}${questPath("tr")}`;
    expect(byId(`${SITE}/#kaze`)).toMatchObject({
      "@type": "Person",
      name: "Kadir Zeyrek",
      alternateName: "Kaze",
    });
    expect(byId(`${SITE}/#site`)).toMatchObject({ "@type": "WebSite" });
    expect(byId(`${url}#page`)).toMatchObject({
      "@type": "WebPage",
      inLanguage: "tr",
    });
    expect(byId(`${url}#breadcrumb`)).toMatchObject({
      "@type": "BreadcrumbList",
    });
    expect(byId(`${url}#quest`)).toMatchObject({
      "@type": "CreativeWork",
      name: quest.translations.tr.name,
      translationOfWork: { "@id": `${SITE}${questPath("en")}#quest` },
    });
    expect(graph.map((n) => n["@type"])).not.toContain("FAQPage");
  });

  test("security headers on the site and the admin", async ({ request }) => {
    const site = (await request.get("/en")).headers();
    expect(site["content-security-policy"]).toContain("default-src 'self'");
    expect(site["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(site["content-security-policy"]).toContain("object-src 'none'");
    expect(site["content-security-policy"]).not.toContain("unsafe-eval");
    expect(site["strict-transport-security"]).toContain("max-age=");
    expect(site["x-content-type-options"]).toBe("nosniff");
    expect(site["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(site["permissions-policy"]).toContain("camera=()");
    expect(site["cross-origin-opener-policy"]).toBe("same-origin");
    const admin = (await request.get("/admin/login")).headers();
    expect(admin["content-security-policy"]).toContain("default-src 'self'");
    expect(admin["content-security-policy"]).not.toContain(
      "vitals.vercel-insights",
    );
  });
});

/** Collects CSP violations reported by the page itself. */
async function watchCsp(page: Page) {
  const violations: string[] = [];
  page.on("console", (m) => {
    if (/Content Security Policy/i.test(m.text())) violations.push(m.text());
  });
  await page.addInitScript(() => {
    const w = window as unknown as { __csp: string[] };
    w.__csp = [];
    document.addEventListener("securitypolicyviolation", (e) => {
      w.__csp.push(`${e.violatedDirective} ${e.blockedURI}`);
    });
  });
  return async () => [
    ...violations,
    ...(await page.evaluate(
      () => (window as unknown as { __csp: string[] }).__csp,
    )),
  ];
}

for (const path of [
  "/en",
  questPath("en"),
  postPath,
  "/tr/about",
  "/en/no/such/page",
]) {
  test(`no CSP violations: ${path}`, async ({ page }) => {
    const violations = await watchCsp(page);
    await page.goto(path);
    await ready(page);
    // Let the idle work run (lazy engines, the sky, Alba).
    await page.waitForTimeout(1500);
    expect(await violations()).toEqual([]);
  });
}

test("no CSP violations: admin login", async ({ page }) => {
  const violations = await watchCsp(page);
  await page.goto("/admin/login");
  await expect(page.locator("form")).toBeVisible();
  await page.waitForTimeout(500);
  expect(await violations()).toEqual([]);
});
