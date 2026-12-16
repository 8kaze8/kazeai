import { describe, expect, it } from "vitest";
import { pageMeta, pathsFromAlternates, samePathEverywhere } from "./pageMeta";

const base = { siteName: "KazeOS", description: "d" } as const;

describe("pageMeta", () => {
  it("canonical self, hreflang for every published language, x-default root", () => {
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
      "x-default": "/",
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
      "x-default": "/",
    });
    expect(m.openGraph).toMatchObject({ alternateLocale: [] });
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
    });
    const home = pageMeta({
      ...base,
      locale: "en",
      paths: samePathEverywhere("/"),
      absoluteTitle: "KazeOS · Kadir Zeyrek (Kaze)",
    });
    expect(home.alternates?.canonical).toBe("/en");
    expect(home.title).toEqual({ absolute: "KazeOS · Kadir Zeyrek (Kaze)" });
  });

  it("refuses a page that does not exist in its own language", () => {
    expect(() =>
      pageMeta({ ...base, locale: "tr", paths: { en: "/x" } }),
    ).toThrow();
  });
});
