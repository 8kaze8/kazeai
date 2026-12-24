/**
 * Every route, server-rendered: one h1 with the right text, the right
 * <html lang>, canonical + hreflang, real 404s with a localized body, the
 * CV redirect and the v1 redirects. Expected text comes from the seed
 * (CONTENT_SOURCE=seed locally).
 */
import blocks from "../supabase/seed/blocks.json" with { type: "json" };
import posts from "../supabase/seed/posts.json" with { type: "json" };
import profile from "../supabase/seed/profile.json" with { type: "json" };
import quests from "../supabase/seed/quests.json" with { type: "json" };
import { expect, test } from "./helpers";

type L = "en" | "tr";
const LOCALES: L[] = ["en", "tr"];

/** [path, expected h1] per locale. */
function routes(l: L): Array<[string, string]> {
  const b = blocks as unknown as Record<
    string,
    Record<L, Record<string, unknown>>
  >;
  const view = (k: string, f = "heading") => String(b[k]?.[l]?.[f]);
  const chrome = b["os.chrome"]?.[l] as {
    floors: { dungeon: { section: string } };
  };
  const out: Array<[string, string]> = [
    [`/${l}`, profile.translations[l].motto],
    [`/${l}/quests`, chrome.floors.dungeon.section],
    [`/${l}/research`, view("lab.copy")],
    [`/${l}/about`, view("view.about")],
    [`/${l}/cv`, profile.translations[l].name],
    [`/${l}/contact`, view("view.contact")],
    [`/${l}/archives`, view("view.archives")],
    [`/${l}/inventory`, view("loot.copy", "title")],
  ];
  for (const q of quests) {
    const t = q.translations[l];
    if (t?.publishedAt) out.push([`/${l}/quests/${t.slug}`, t.name]);
  }
  for (const p of posts) {
    const t = (
      p.translations as Record<
        string,
        { slug: string; title: string; publishedAt: string | null }
      >
    )[l];
    if (t?.publishedAt) out.push([`/${l}/research/${t.slug}`, t.title]);
  }
  return out;
}

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

test.describe("server-rendered routes", () => {
  test.skip(
    () => test.info().project.name !== "desktop",
    "HTTP checks run once",
  );

  for (const l of LOCALES) {
    for (const [path, h1] of routes(l)) {
      test(`${path} → one h1 "${h1}", lang ${l}`, async ({ request }) => {
        const res = await request.get(path);
        expect(res.status()).toBe(200);
        const html = await res.text();
        expect(html).toMatch(new RegExp(`<html lang="${l}"`));
        const found = [...html.matchAll(/<h1([^>]*)>(.*?)<\/h1>/gs)];
        expect(found).toHaveLength(1);
        const [, attrs = "", inner = ""] = found[0] ?? [];
        const label = /aria-label="([^"]*)"/.exec(attrs)?.[1];
        expect(text(label ?? inner)).toBe(h1);
        expect(html).toContain(
          `<link rel="canonical" href="https://kazeai.dev${path}"`,
        );
        // The home page: the root; any other page: its English version.
        const en = /hrefLang="en" href="([^"]+)"/.exec(html)?.[1];
        const xDefault =
          path === `/${l}`
            ? "https://kazeai.dev"
            : (en ?? `https://kazeai.dev${path}`);
        expect(html).toContain(`hrefLang="x-default" href="${xDefault}"`);
      });
    }

    test(`/${l} links its own /start in the server HTML`, async ({
      request,
    }) => {
      const html = await (await request.get(`/${l}`)).text();
      expect(html).toMatch(new RegExp(`<a [^>]*href="/${l}/start"`));
      expect((await request.get(`/${l}/start`)).status()).toBe(200);
    });
  }

  test("a post links only the languages it is published in", async ({
    request,
  }) => {
    const html = await (
      await request.get(
        "/en/research/ai-coding-agent-guardrails-hooks-code-review",
      )
    ).text();
    expect(html).toContain(
      'hrefLang="tr" href="https://kazeai.dev/tr/research/claude-code-hook-yapay-zeka-kod-inceleme"',
    );
    expect(html).toContain('<meta property="og:locale" content="en_US"');
    expect(html).toContain(
      '<meta property="og:locale:alternate" content="tr_TR"',
    );
  });

  for (const [path, l] of [
    ["/en/quests/no-such-quest", "en"],
    ["/tr/quests/no-such-quest", "tr"],
    ["/en/research/no-such-post", "en"],
    ["/tr/research/no-such-post", "tr"],
    ["/en/no/such/page", "en"],
    ["/tr/404", "tr"],
  ] as const) {
    test(`${path} → 404 with the localized window in the HTML`, async ({
      request,
    }) => {
      const res = await request.get(path);
      expect(res.status()).toBe(404);
      const html = await res.text();
      expect(html).not.toContain('id="__next_error__"');
      expect(html).toMatch(new RegExp(`<html lang="${l}"`));
      const nf = (
        blocks as unknown as Record<
          string,
          Record<L, { heading: string; lead: string }>
        >
      ).notFound?.[l];
      expect(text(/<h1[^>]*>(.*?)<\/h1>/s.exec(html)?.[1] ?? "")).toBe(
        nf?.heading,
      );
      expect(text(html)).toContain(text(nf?.lead ?? ""));
      expect(html).toContain('<meta name="robots" content="noindex"');
    });
  }

  test("/cv.pdf redirects (307) to the CV in Storage", async ({ request }) => {
    const res = await request.get("/cv.pdf", { maxRedirects: 0 });
    expect(res.status()).toBe(307);
    expect(res.headers().location).toMatch(
      /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/documents\/cv\.pdf$/,
    );
  });

  for (const [from, to] of [
    ["/projects", "/en/quests"],
    ["/skills", "/en/about"],
    ["/timeline", "/en/archives"],
    ["/about", "/en/research"],
    ["/research", "/en/research"],
    ["/research/42", "/en/research"],
    ["/contact", "/en/contact"],
  ] as const) {
    test(`v1 ${from} → 308 ${to}`, async ({ request }) => {
      const res = await request.get(from, { maxRedirects: 0 });
      expect(res.status()).toBe(308);
      expect(new URL(res.headers().location ?? "", "http://x").pathname).toBe(
        to,
      );
    });
  }
});
