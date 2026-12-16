import { describe, expect, it, vi } from "vitest";
import { buildSitemap, type SitemapInput } from "./sitemap";

const SITE = "https://kazeai.dev";
const at = "2026-12-15T00:00:00.000Z";

const pages: SitemapInput[] = [
  { locale: "en", group: "/", path: "/", lastModified: at },
  { locale: "tr", group: "/", path: "/", lastModified: at },
  { locale: "en", group: "/about", path: "/about", lastModified: null },
  { locale: "tr", group: "/about", path: "/about", lastModified: at },
  {
    locale: "en",
    group: "post:basil",
    path: "/research/talking-to-basil",
    lastModified: "2026-12-16T10:00:00.000Z",
  },
  {
    locale: "tr",
    group: "post:basil",
    path: "/research/basil-ile-konusmak",
    lastModified: at,
  },
  // Published in English only.
  {
    locale: "en",
    group: "post:solo",
    path: "/research/solo",
    lastModified: at,
  },
];

describe("buildSitemap", () => {
  const rows = buildSitemap(SITE, pages);
  const row = (url: string) => rows.find((r) => r.url === url);

  it("one row per published page per language, English first", () => {
    expect(rows.map((r) => r.url)).toEqual([
      "https://kazeai.dev/en",
      "https://kazeai.dev/en/about",
      "https://kazeai.dev/en/research/talking-to-basil",
      "https://kazeai.dev/en/research/solo",
      "https://kazeai.dev/tr",
      "https://kazeai.dev/tr/about",
      "https://kazeai.dev/tr/research/basil-ile-konusmak",
    ]);
  });

  it("alternates are the page in every published language + x-default", () => {
    const expected = {
      en: "https://kazeai.dev/en/research/talking-to-basil",
      tr: "https://kazeai.dev/tr/research/basil-ile-konusmak",
      "x-default": "https://kazeai.dev",
    };
    expect(row(expected.en)?.alternates?.languages).toEqual(expected);
    expect(row(expected.tr)?.alternates?.languages).toEqual(expected);
    expect(
      row("https://kazeai.dev/en/research/solo")?.alternates?.languages,
    ).toEqual({
      en: "https://kazeai.dev/en/research/solo",
      "x-default": "https://kazeai.dev",
    });
  });

  it("lastModified is the content's date, and absent when unknown", () => {
    expect(
      row("https://kazeai.dev/en/research/talking-to-basil"),
    ).toMatchObject({ lastModified: "2026-12-16T10:00:00.000Z" });
    expect(row("https://kazeai.dev/en/about")).not.toHaveProperty(
      "lastModified",
    );
    expect(row("https://kazeai.dev/tr/about")?.lastModified).toBe(at);
  });

  it("never uses the build time", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2031-05-05T05:05:05Z"));
    try {
      for (const r of buildSitemap(SITE, pages)) {
        expect(String(r.lastModified ?? "")).not.toContain("2031");
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it("refuses two pages of one group in one language", () => {
    expect(() =>
      buildSitemap(SITE, [pages[0]!, { ...pages[0]!, path: "/x" }]),
    ).toThrow();
  });
});
