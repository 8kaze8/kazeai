import { describe, expect, it } from "vitest";
import {
  breadcrumbNode,
  jsonLdGraph,
  personName,
  personNode,
  postNode,
  questNode,
  serializeJsonLd,
  webPageNode,
  websiteNode,
} from "./jsonld";

const SITE = "https://kazeai.dev";
const profile = {
  name: "Kadir Zeyrek (Kaze)",
  shortName: "Kaze",
  role: "Creative Technologist & MarTech AI Engineer",
  tagline: "AI pipelines.",
};
const links = [
  { kind: "email", url: "mailto:hey@kazeai.dev" },
  { kind: "profile", url: "https://www.linkedin.com/in/kadir-zeyrek" },
  { kind: "profile", url: "https://github.com/8kaze8" },
  { kind: "document", url: "/cv.pdf" },
] as const;

describe("JSON-LD nodes", () => {
  it("Person: stable id, name without the nickname, facts from data only", () => {
    expect(personName(profile)).toBe("Kadir Zeyrek");
    expect(personName({ name: "Kaze", shortName: "Kaze" })).toBe("Kaze");
    expect(personNode(SITE, profile, links)).toEqual({
      "@type": "Person",
      "@id": "https://kazeai.dev/#kaze",
      name: "Kadir Zeyrek",
      alternateName: "Kaze",
      url: "https://kazeai.dev/",
      jobTitle: profile.role,
      description: profile.tagline,
      email: "hey@kazeai.dev",
      sameAs: [
        "https://www.linkedin.com/in/kadir-zeyrek",
        "https://github.com/8kaze8",
      ],
    });
  });

  it("Person: employer, fields and image when the caller passes them", () => {
    const node = personNode(SITE, profile, links, {
      worksFor: "NativeMinds",
      knowsAbout: ["Agentic AI", "Model Context Protocol"],
      image: "https://kazeai.dev/en/og",
    });
    expect(node).toMatchObject({
      jobTitle: "Creative Technologist & MarTech AI Engineer",
      worksFor: { "@type": "Organization", name: "NativeMinds" },
      knowsAbout: ["Agentic AI", "Model Context Protocol"],
      image: "https://kazeai.dev/en/og",
      sameAs: [
        "https://www.linkedin.com/in/kadir-zeyrek",
        "https://github.com/8kaze8",
      ],
    });
  });

  it("WebSite: /#site, every language, authored by the Person", () => {
    expect(websiteNode(`${SITE}/`, "KazeOS", ["en", "tr"])).toMatchObject({
      "@id": "https://kazeai.dev/#site",
      inLanguage: ["en", "tr"],
      publisher: { "@id": "https://kazeai.dev/#kaze" },
    });
  });

  it("WebPage + BreadcrumbList ids hang off the page URL", () => {
    const page = webPageNode({
      site: SITE,
      locale: "tr",
      path: "/about",
      type: "ProfilePage",
      name: "Hakkımda · KazeOS",
      description: "d",
      dateModified: "2026-12-15T00:00:00.000Z",
      aboutKaze: true,
      mainEntity: "https://kazeai.dev/#kaze",
    });
    expect(page).toMatchObject({
      "@type": "ProfilePage",
      "@id": "https://kazeai.dev/tr/about#page",
      url: "https://kazeai.dev/tr/about",
      inLanguage: "tr",
      isPartOf: { "@id": "https://kazeai.dev/#site" },
      breadcrumb: { "@id": "https://kazeai.dev/tr/about#breadcrumb" },
      about: { "@id": "https://kazeai.dev/#kaze" },
      mainEntity: { "@id": "https://kazeai.dev/#kaze" },
      primaryImageOfPage: { url: "https://kazeai.dev/tr/og/about" },
      dateModified: "2026-12-15T00:00:00.000Z",
    });
    expect(page).not.toHaveProperty("datePublished");

    const crumbs = breadcrumbNode(SITE, "en", "/quests/leanbot", "Desk", [
      { name: "Quests", path: "/quests" },
      { name: "LeanBot", path: "/quests/leanbot" },
    ]);
    expect(crumbs["@id"]).toBe(
      "https://kazeai.dev/en/quests/leanbot#breadcrumb",
    );
    expect(crumbs.itemListElement).toEqual([
      {
        "@type": "ListItem",
        position: 1,
        name: "Desk",
        item: "https://kazeai.dev/en",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Quests",
        item: "https://kazeai.dev/en/quests",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "LeanBot",
        item: "https://kazeai.dev/en/quests/leanbot",
      },
    ]);
  });

  const translations = [
    { locale: "en", path: "/research/talking-to-basil" },
    { locale: "tr", path: "/research/basil-ile-konusmak" },
  ] as const;
  const post = {
    slug: "talking-to-basil",
    title: "Talking to Basil",
    subtitle: null,
    category: "AI",
    tags: ["#AI", "#GPT"],
    dated: "2026-12-10",
  };

  it("BlogPosting: language, dates, and the original links its translations", () => {
    const en = postNode({
      site: SITE,
      post: { ...post, locale: "en" },
      description: "d",
      translations,
      dateModified: "2026-12-12T08:00:00.000Z",
      author: { name: "Kadir Zeyrek", url: "https://kazeai.dev/en/about" },
    });
    expect(en).toMatchObject({
      "@type": "BlogPosting",
      "@id": "https://kazeai.dev/en/research/talking-to-basil#post",
      headline: "Talking to Basil",
      inLanguage: "en",
      datePublished: "2026-12-10",
      dateModified: "2026-12-12T08:00:00.000Z",
      author: {
        "@type": "Person",
        "@id": "https://kazeai.dev/#kaze",
        name: "Kadir Zeyrek",
        url: "https://kazeai.dev/en/about",
      },
      mainEntityOfPage: {
        "@id": "https://kazeai.dev/en/research/talking-to-basil#page",
      },
      keywords: "AI, GPT",
      workTranslation: [
        { "@id": "https://kazeai.dev/tr/research/basil-ile-konusmak#post" },
      ],
    });
    expect(en).not.toHaveProperty("translationOfWork");

    const tr = postNode({
      site: SITE,
      post: { ...post, slug: "basil-ile-konusmak", locale: "tr" },
      description: "d",
      translations,
      // Older than the printed date: never "modified before published".
      dateModified: "2026-12-01T00:00:00.000Z",
    });
    expect(tr).toMatchObject({
      inLanguage: "tr",
      dateModified: "2026-12-10",
      translationOfWork: {
        "@id": "https://kazeai.dev/en/research/talking-to-basil#post",
      },
    });
    expect(tr).not.toHaveProperty("workTranslation");
  });

  it("a translation without an English original claims no relation", () => {
    const tr = postNode({
      site: SITE,
      post: { ...post, locale: "tr" },
      description: "d",
      translations: [{ locale: "tr", path: "/research/talking-to-basil" }],
    });
    expect(tr).not.toHaveProperty("translationOfWork");
    expect(tr).not.toHaveProperty("workTranslation");
  });

  it("CreativeWork for a quest, with its built-with chips as keywords", () => {
    const q = questNode({
      site: SITE,
      quest: {
        locale: "en",
        slug: "leanbot",
        name: "LeanBot",
        summary: "Support.",
        builtWith: { heading: "Built with", items: ["n8n", "OpenAI"] },
      },
      translations: [
        { locale: "en", path: "/quests/leanbot" },
        { locale: "tr", path: "/quests/leanbot" },
      ],
      datePublished: "2026-12-15T00:00:00.000Z",
    });
    expect(q).toMatchObject({
      "@type": "CreativeWork",
      "@id": "https://kazeai.dev/en/quests/leanbot#quest",
      creator: { "@id": "https://kazeai.dev/#kaze" },
      keywords: "n8n, OpenAI",
      image: "https://kazeai.dev/en/og/quests/leanbot",
      workTranslation: [
        { "@id": "https://kazeai.dev/tr/quests/leanbot#quest" },
      ],
    });
  });
});

describe("serializeJsonLd", () => {
  const evil = "</script><script>alert(1)</script> & <!-- \u2028\u2029";
  const graph = jsonLdGraph([
    { "@type": "WebPage", name: evil, description: "a > b" },
  ]);

  it("cannot close the script element or open a comment", () => {
    const out = serializeJsonLd(graph);
    expect(out).not.toMatch(/[<>&\u2028\u2029]/);
    expect(out).toContain("\\u003c/script\\u003e");
    expect(out).toContain("\\u0026");
  });

  it("round-trips through JSON.parse unchanged", () => {
    expect(JSON.parse(serializeJsonLd(graph))).toEqual(graph);
    expect(graph["@context"]).toBe("https://schema.org");
  });
});
