import { describe, expect, it } from "vitest";
import { buildRss, escapeXml, rfc822 } from "./rss";

describe("escapeXml", () => {
  it("escapes the five markup characters", () => {
    expect(escapeXml(`<a href="x">Tom & Jerry's</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&apos;s&lt;/a&gt;",
    );
  });

  it("drops characters XML 1.0 forbids, keeps tabs, newlines and emoji", () => {
    const bad = `a${String.fromCharCode(0)}b${String.fromCharCode(0x1b)}c${String.fromCharCode(0xd800)}d${String.fromCharCode(0xfffe)}`;
    expect(escapeXml(bad)).toBe("abcd");
    expect(escapeXml("a\tb\nc 🐈 Çağrı")).toBe("a\tb\nc 🐈 Çağrı");
  });

  it("does not double-escape", () => {
    expect(escapeXml("&amp;")).toBe("&amp;amp;");
  });
});

describe("buildRss", () => {
  const xml = buildRss({
    title: "KazeOS · Research Lab",
    description: "Drafts & <string>",
    link: "https://kazeai.dev/en/research",
    self: "https://kazeai.dev/en/research/feed.xml",
    language: "en",
    items: [
      {
        title: "Older",
        link: "https://kazeai.dev/en/research/older",
        description: "1",
        published: "2026-11-01",
        categories: [],
      },
      {
        title: 'I "hired" an AI </title><script>',
        link: "https://kazeai.dev/en/research/new?a=1&b=2",
        description: "Then I argued <b>with it</b>.",
        published: "2026-12-15T09:30:00Z",
        categories: ["Creative Technology", "AI"],
      },
    ],
  });

  it("is an RSS 2.0 document with a self link", () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n')).toBe(
      true,
    );
    expect(xml).toContain('<rss version="2.0" xmlns:atom=');
    expect(xml).toContain(
      '<atom:link href="https://kazeai.dev/en/research/feed.xml" rel="self" type="application/rss+xml"/>',
    );
    expect(xml).toContain("<language>en</language>");
    expect(xml.trimEnd().endsWith("</channel>\n</rss>")).toBe(true);
  });

  it("escapes every value, so content cannot break the markup", () => {
    expect(xml).toContain(
      "<title>I &quot;hired&quot; an AI &lt;/title&gt;&lt;script&gt;</title>",
    );
    expect(xml).toContain("https://kazeai.dev/en/research/new?a=1&amp;b=2");
    expect(xml).toContain(
      "<description>Drafts &amp; &lt;string&gt;</description>",
    );
    expect(xml).not.toContain("<script>");
    expect(xml).not.toContain("<b>");
  });

  it("newest first, RFC 822 dates, lastBuildDate = newest post", () => {
    expect(xml.indexOf("hired")).toBeLessThan(xml.indexOf("Older"));
    expect(xml).toContain("<pubDate>Tue, 15 Dec 2026 09:30:00 GMT</pubDate>");
    expect(xml).toContain(
      "<lastBuildDate>Tue, 15 Dec 2026 09:30:00 GMT</lastBuildDate>",
    );
    expect(rfc822("2026-11-01")).toBe("Sun, 01 Nov 2026 00:00:00 GMT");
    expect(xml).toContain("<category>Creative Technology</category>");
    expect(xml).toContain('<guid isPermaLink="true">');
  });

  it("an empty Lab is still a valid feed, without a build date", () => {
    const empty = buildRss({
      title: "t",
      description: "d",
      link: "l",
      self: "s",
      language: "tr",
      items: [],
    });
    expect(empty).not.toContain("<item>");
    expect(empty).not.toContain("lastBuildDate");
    expect(empty).toContain("<channel>");
  });
});
