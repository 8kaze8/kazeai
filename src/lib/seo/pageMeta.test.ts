import { describe, expect, it } from "vitest";
import { pageMeta, pathsFromAlternates, samePathEverywhere } from "./pageMeta";

const base = { siteName: "KazeOS", description: "d" } as const;

describe("pageMeta", () => {
  it("canonical self, hreflang for every published language, x-default English", () => {
    const m = pageMeta({
      ...base,
      locale: "tr",
      paths: samePathEverywhere("/about"),
      title: "Hakkımda",
    });
    expect(m.alternates?.canonical).toBe("/tr/about");
    expect(m.alternates?.languages).toEqual({
      en: "/en/about",
      tr: "/tr/about",
      "x-default": "/en/about",
    });
    expect(m.openGraph).toMatchObject({
      locale: "tr_TR",
      alternateLocale: ["en_US"],
      url: "/tr/about",
      title: "Hakkımda · KazeOS",
    });
  });

  it("lists only the languages a post is published in", () => {
    const m = pageMeta({
      ...base,
      locale: "en",
      paths: pathsFromAlternates("/research", [
        { locale: "en", slug: "talking-to-basil" },
      ]),
      title: "Basil",
    });
    expect(m.alternates?.languages).toEqual({
      en: "/en/research/talking-to-basil",
      "x-default": "/en/research/talking-to-basil",
    });
    expect(m.openGraph).toMatchObject({ alternateLocale: [] });
    // No English version: x-default is the page itself, not a redirect.
    const turkish = pageMeta({
      ...base,
      locale: "tr",
      paths: pathsFromAlternates("/research", [
        { locale: "tr", slug: "basil-ile-konusmak" },
      ]),
    });
    expect(turkish.alternates?.languages).toEqual({
      tr: "/tr/research/basil-ile-konusmak",
      "x-default": "/tr/research/basil-ile-konusmak",
    });
  });

  it("uses per-language slugs and the root without a trailing slash", () => {
    const q = pageMeta({
      ...base,
      locale: "en",
      paths: pathsFromAlternates("/research", [
        { locale: "en", slug: "talking-to-basil" },
        { locale: "tr", slug: "basil-ile-konusmak" },
      ]),
    });
    expect(q.alternates?.languages).toMatchObject({
      tr: "/tr/research/basil-ile-konusmak",
      "x-default": "/en/research/talking-to-basil",
    });
    const home = pageMeta({
      ...base,
      locale: "en",
      paths: samePathEverywhere("/"),
      absoluteTitle: "KazeOS · Kadir Zeyrek (Kaze)",
    });
    expect(home.alternates?.canonical).toBe("/en");
    // The home page's x-default is the root, which negotiates the language.
    expect(home.alternates?.languages).toEqual({
      en: "/en",
      tr: "/tr",
      "x-default": "/",
    });
    expect(home.title).toEqual({ absolute: "KazeOS · Kadir Zeyrek (Kaze)" });
  });

  it("references the page's own OG image, a large card and its feed", () => {
    const m = pageMeta({
      ...base,
      locale: "tr",
      paths: pathsFromAlternates("/quests", [
        { locale: "en", slug: "leanbot" },
        { locale: "tr", slug: "leanbot" },
      ]),
      title: "LeanBot",
    });
    const image = {
      url: "/tr/og/quests/leanbot",
      width: 1200,
      height: 630,
      type: "image/png",
      alt: "LeanBot · KazeOS",
    };
    expect(m.openGraph?.images).toEqual([image]);
    expect(m.twitter).toMatchObject({
      card: "summary_large_image",
      title: "LeanBot · KazeOS",
      images: [image],
    });
    expect(m.alternates?.types).toEqual({
      "application/rss+xml": [
        { url: "/tr/research/feed.xml", title: "KazeOS" },
      ],
    });
    const home = pageMeta({ ...base, locale: "en", paths: { en: "/" } });
    expect(home.openGraph?.images).toMatchObject([{ url: "/en/og" }]);
  });

  it("links the markdown twin of a post or quest, in its own language", () => {
    const m = pageMeta({
      ...base,
      locale: "tr",
      paths: pathsFromAlternates("/research", [
        { locale: "en", slug: "talking-to-basil" },
        { locale: "tr", slug: "basil-ile-konusmak" },
      ]),
      title: "Basil",
      markdownTwin: true,
    });
    expect(m.alternates?.types).toMatchObject({
      "text/markdown": [
        {
          url: "/tr/research/basil-ile-konusmak/index.md",
          title: "Basil · KazeOS",
        },
      ],
    });
  });

  it("refuses a page that does not exist in its own language", () => {
    expect(() =>
      pageMeta({ ...base, locale: "tr", paths: { en: "/x" } }),
    ).toThrow();
  });
});
