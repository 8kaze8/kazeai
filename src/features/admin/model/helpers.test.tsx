import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { postBaseSchema } from "@/content/post";
import { slugSchema } from "@/content/common";
import { tagSchema } from "@/content/post";
import { renderSimpleMarkdown } from "../ui/markdown/simpleMarkdown";
import { publishState } from "./entities";
import { mediaObjectName, postBaseForm, questTranslationForm } from "./schemas";
import { slugify, tagify } from "./text";

describe("slugify / tagify / media names", () => {
  it("makes valid slugs, Turkish included", () => {
    for (const title of [
      "İşte Yaratıcı Fabrika: Ölçü & Çizgi",
      "  The Creative Factory!  ",
      "a".repeat(200),
    ]) {
      const slug = slugify(title);
      expect(slugSchema.safeParse(slug).success, slug).toBe(true);
      expect(slug.length).toBeLessThanOrEqual(80);
    }
    expect(slugify("İşte Yaratıcı Fabrika")).toBe("iste-yaratici-fabrika");
  });

  it("makes valid tags", () => {
    expect(tagify("ai")).toBe("#AI");
    expect(tagify("#design 2")).toBe("#DESIGN2");
    expect(tagSchema.safeParse(tagify("ölçü")).success).toBe(true);
    expect(tagify("")).toBe("");
  });

  it("names uploads so they fit posts.cover_path", () => {
    const name = mediaObjectName(
      "../../etc/Passwd .PNG",
      "image/png",
      "AbC-123x",
    );
    expect(name).toBe("etc-passwd-abc123x.png");
    expect(postBaseSchema.shape.coverPath.safeParse(name).success).toBe(true);
    expect(mediaObjectName("....", "image/webp", "")).toBe("image-0.webp");
  });
});

describe("form schemas", () => {
  it("omit sortOrder but keep the cross-field rules", () => {
    expect(
      postBaseForm.safeParse({
        key: "x",
        kind: "article",
        status: "draft",
        dated: null,
        coverPath: null,
      }).success,
    ).toBe(false);
    expect(Object.keys(postBaseForm.shape)).not.toContain("sortOrder");
  });

  it("type the demo copy by demo key", () => {
    const base = {
      slug: "x",
      name: "X",
      location: "Y",
      summary: "Z",
      headlineMetric: "1",
      bodyMd: "Body",
      facts: null,
      builtWith: null,
      seoTitle: null,
      seoDescription: null,
      publishedAt: null,
    };
    expect(
      questTranslationForm("none").safeParse({ ...base, demoContent: {} })
        .success,
    ).toBe(true);
    expect(
      questTranslationForm("dna").safeParse({ ...base, demoContent: {} })
        .success,
    ).toBe(false);
  });

  it("publication states", () => {
    const now = Date.parse("2026-12-16T12:00:00Z");
    expect(publishState(undefined, now)).toBe("missing");
    expect(publishState(null, now)).toBe("draft");
    expect(publishState("2026-12-16T11:00:00Z", now)).toBe("live");
    expect(publishState("2026-12-17T00:00:00+00:00", now)).toBe("scheduled");
  });
});

describe("simple markdown preview", () => {
  const html = (md: string) =>
    renderToStaticMarkup(<>{renderSimpleMarkdown(md)}</>);

  it("never interprets HTML", () => {
    const out = html('<img src=x onerror="alert(1)"> **<b>hi</b>**');
    expect(out).not.toContain("<img");
    expect(out).not.toContain("<b>");
    expect(out).toContain("&lt;img");
    expect(out).toContain("<strong>&lt;b&gt;hi&lt;/b&gt;</strong>");
  });

  it("drops unsafe link targets", () => {
    const out = html("[x](javascript:alert(1)) [y](//evil.test) [z](/ok)");
    expect(out).not.toContain("javascript:");
    expect(out).not.toContain('href="//evil.test"');
    expect(out).toContain('href="/ok"');
  });

  it("renders the common blocks", () => {
    const out = html(
      "# Title\n\nPara *em* and `code`.\n\n- a\n- b\n\n1. one\n\n> quote\n\n```\nx < y\n```\n\n---",
    );
    expect(out).toContain("<h1");
    expect(out).toContain("<em>em</em>");
    expect(out).toContain("<code");
    expect(out).toMatch(/<ul[^>]*><li>a<\/li><li>b<\/li><\/ul>/);
    expect(out).toContain("<ol");
    expect(out).toContain("<blockquote");
    expect(out).toContain("x &lt; y");
    expect(out).toContain("<hr");
  });

  it("always terminates", () => {
    expect(() => html("#\n>\n-\n1.\n```")).not.toThrow();
  });
});
