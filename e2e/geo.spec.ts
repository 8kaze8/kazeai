/**
 * Agents' and answer engines' view of the site: the markdown twins of posts
 * and quests, /llms.txt, the byline and identity in the HTML and JSON-LD,
 * the article coming before the rooms, and content dates in the sitemap.
 * Expected values come from the seed.
 */
import posts from "../supabase/seed/posts.json" with { type: "json" };
import quests from "../supabase/seed/quests.json" with { type: "json" };
import { expect, test } from "./helpers";

const SITE = "https://kazeai.dev";
const ROLE = "Creative Technologist & MarTech AI Engineer";
/** Directive syntax the twins must have turned into plain markdown. */
const DIRECTIVE = /:cmd\[|:alba\[|:::chart|\]\{coat=/;

type L = "en" | "tr";
type T = {
  slug: string;
  title?: string;
  name?: string;
  publishedAt: string | null;
};
const tr = (row: { translations: object }, l: L) =>
  (row.translations as Record<string, T | undefined>)[l];
const live = (t: T | undefined): t is T =>
  !!t?.publishedAt && Date.parse(t.publishedAt) <= Date.now();

const articles = (l: L) =>
  posts
    .filter((p) => p.kind === "article" && p.status === "published")
    .map((p) => tr(p, l))
    .filter(live);
const publishedQuests = (l: L) =>
  quests
    .filter((q) => q.status === "published" && !q.isSecret)
    .map((q) => tr(q, l))
    .filter(live);

const post = articles("en")[0]!;
const postPath = `/en/research/${post.slug}`;
const trPost = articles("tr")[0]!;
const quest = publishedQuests("en")[0]!;

test.describe("agents", () => {
  test.skip(({ isMobile }) => isMobile, "HTTP checks run once");

  for (const [path, title] of [
    [postPath, post.title],
    [`/tr/research/${trPost.slug}`, trPost.title],
    [`/en/quests/${quest.slug}`, quest.name],
  ] as const) {
    test(`markdown twin of ${path}`, async ({ request }) => {
      const res = await request.get(`${path}/index.md`);
      expect(res.status()).toBe(200);
      expect(res.headers()["content-type"]).toBe(
        "text/markdown; charset=utf-8",
      );
      // The HTML page stays the canonical one for search engines.
      expect(res.headers()["link"]).toBe(`<${SITE}${path}>; rel="canonical"`);
      const md = await res.text();
      expect(md.startsWith(`# ${title}\n`)).toBe(true);
      expect(md).toContain(`Kadir Zeyrek (Kaze), ${ROLE}`);
      expect(md).toContain(`${SITE}${path}\n`);
      expect(md).not.toMatch(DIRECTIVE);
    });
  }

  test("markdown twins of unknown pages are 404s", async ({ request }) => {
    for (const path of [
      "/en/research/no-such-post/index.md",
      "/tr/quests/no-such-quest/index.md",
    ]) {
      expect((await request.get(path)).status()).toBe(404);
    }
  });

  test("llms.txt: who Kaze is, every quest and post as markdown", async ({
    request,
  }) => {
    const res = await request.get("/llms.txt");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("text/plain; charset=utf-8");
    const txt = await res.text();
    expect(txt.startsWith("# ")).toBe(true);
    expect(txt).toContain(ROLE);
    expect(txt).toContain("NativeMinds");
    expect(txt).toContain("kitUP");
    expect(txt).not.toMatch(/hire|AI Automation Developer/i);
    for (const q of publishedQuests("en")) {
      expect(txt).toContain(`](${SITE}/en/quests/${q.slug}/index.md)`);
    }
    for (const p of articles("en")) {
      expect(txt).toContain(`](${SITE}/en/research/${p.slug}/index.md)`);
    }
    for (const url of [
      `${SITE}/en/about`,
      `${SITE}/en/cv`,
      `${SITE}/en/contact`,
      `${SITE}/sitemap.xml`,
      `${SITE}/en/research/feed.xml`,
    ]) {
      expect(txt).toContain(`](${url})`);
    }
  });

  test("a post links its twin, names its author and leads with the article", async ({
    request,
  }) => {
    const html = await (await request.get(postPath)).text();
    expect(html).toMatch(
      new RegExp(
        `<link rel="alternate" type="text/markdown" href="${SITE}${postPath}/index.md"`,
      ),
    );
    // The visible byline links to About.
    expect(html).toMatch(
      /<span class="r-by">By <a[^>]*href="\/en\/about"[^>]*>Kadir Zeyrek<\/a><\/span>/,
    );
    // The article (its h1) comes before the rooms of the tower, inside <main>.
    const h1 = html.indexOf("<h1");
    expect(h1).toBeGreaterThan(html.indexOf("<main"));
    expect(h1).toBeLessThan(html.indexOf("</main>"));
    expect(h1).toBeLessThan(html.indexOf('class="room'));
    // The contents are real in-page links.
    expect(html).toMatch(
      /<nav class="toc"[^>]*><button[\s\S]*?<ol><li><a href="#/,
    );
  });

  test("Turkish posts say who wrote them", async ({ request }) => {
    const html = await (
      await request.get(`/tr/research/${trPost.slug}`)
    ).text();
    expect(html).toMatch(
      /<span class="r-by">Yazan: <a[^>]*href="\/tr\/about"[^>]*>Kadir Zeyrek<\/a><\/span>/,
    );
  });

  test("JSON-LD: Kaze's role, employer and fields; the post's author", async ({
    request,
  }) => {
    const html = await (await request.get(postPath)).text();
    const json =
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(
        html,
      )?.[1];
    const graph = (
      JSON.parse(json!) as { "@graph": Array<Record<string, unknown>> }
    )["@graph"];
    const person = graph.find((n) => n["@id"] === `${SITE}/#kaze`);
    expect(person).toMatchObject({
      jobTitle: ROLE,
      worksFor: { "@type": "Organization", name: "NativeMinds" },
      image: `${SITE}/en/og`,
    });
    expect(person?.knowsAbout).toContain("Model Context Protocol");
    const article = graph.find((n) => n["@type"] === "BlogPosting");
    expect(article).toMatchObject({
      author: { "@id": `${SITE}/#kaze`, name: "Kadir Zeyrek" },
    });
  });

  test("sitemap lastmod is a content date, not today unless content is", async ({
    request,
  }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    const days = [...xml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) =>
      m[1]!.slice(0, 10),
    );
    expect(days.length).toBeGreaterThan(0);
    const contentDays = new Set(
      [...posts, ...quests].flatMap((row) =>
        (["en", "tr"] as const).flatMap((l) => {
          const at = tr(row, l)?.publishedAt;
          return at ? [at.slice(0, 10)] : [];
        }),
      ),
    );
    const today = new Date().toISOString().slice(0, 10);
    for (const d of days) {
      expect(contentDays).toContain(d);
      if (d === today) expect(contentDays).toContain(today);
    }
  });
});
